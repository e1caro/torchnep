package voice

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"os"
	"path/filepath"
	"slices"
	"sync"
	"time"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/pull"
)

// Pocket is the voice on the phone. Only the ear is Milop's own: the answers are read by the phone's voice. The library
// comes inside the app, which is the only place Android takes programs from; what it knows of Spanish is downloaded.
// Java has the microphone, and passes on what it hears.
type Pocket struct {
	opt PocketOptions

	mu    sync.Mutex
	set   pocketSet
	pull  core.Doc
	fault string
	halt  context.CancelFunc
	paid  bool // with mobile data too

	ear  sync.Mutex // the four that follow, and whoever is being heard
	lib  *sherpa
	gate *gate
	mind *ear
	take *take
	gone *time.Timer
}

type PocketOptions struct {
	Dir    string            // where what is downloaded goes
	Lib    string            // the folder of the libraries of the app
	Costly func() bool       // the network is paid by the byte
	Tell   func(ev core.Doc) // something of what Info says has changed
}

type pocketSet struct {
	Want    bool `json:"want,omitempty"` // it was being downloaded when Milop was closed
	Android bool `json:"android"`        // the person prefers the ear of the phone
}

const (
	pocketKind = "ligera"
	pocketRest = 3 * time.Minute // without being used, its memory goes
)

func NewPocket(o PocketOptions) *Pocket {
	p := &Pocket{opt: o}
	if raw, err := os.ReadFile(p.file()); err == nil {
		_ = json.Unmarshal(raw, &p.set)
	}
	return p
}

// Resume goes on with a download that was left halfway.
func (p *Pocket) Resume() {
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.set.Want && p.can() {
		p.install()
	}
}

func (p *Pocket) file() string { return filepath.Join(p.opt.Dir, "ajustes.json") }

func (p *Pocket) save() {
	if raw, err := json.Marshal(p.set); err == nil {
		_ = os.MkdirAll(p.opt.Dir, 0o700)
		_ = os.WriteFile(p.file(), raw, 0o600)
	}
}

func (p *Pocket) can() bool {
	return p.opt.Lib != "" && exists(filepath.Join(p.opt.Lib, "libsherpa-onnx-c-api.so"))
}

func pocketParts() []pull.Part { return []pull.Part{vad, ears[pocketKind]} }

func (p *Pocket) missing() (l []pull.Part, size int64, begun bool) {
	for _, x := range pocketParts() {
		if !x.Have(p.opt.Dir) {
			l = append(l, x)
			size += x.Left(p.opt.Dir)
			begun = begun || x.Begun(p.opt.Dir)
		}
	}
	return l, size, begun
}

func (p *Pocket) Info() core.Doc {
	p.mu.Lock()
	defer p.mu.Unlock()
	return p.info()
}

func (p *Pocket) info() core.Doc {
	l, size, begun := p.missing()
	return core.Doc{"can": p.can(), "ready": p.can() && len(l) == 0, "android": p.set.Android, "kind": pocketKind, "sizes": core.Doc{pocketKind: size}, "begun": core.Doc{pocketKind: begun}, "pull": p.pull, "error": p.fault}
}

func (p *Pocket) tell() {
	if p.opt.Tell != nil {
		p.opt.Tell(p.info())
	}
}

// Do is what the interface asks for.
func (p *Pocket) Do(_ context.Context, in core.Doc) error {
	if in.Str("do") == "remove" {
		p.rest()
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	defer p.tell()
	switch in.Str("do") {
	case "install", "paid":
		if !p.can() {
			return errors.New("este móvil es demasiado antiguo para eso: usa la voz de Android")
		}
		p.paid = p.paid || in.Str("do") == "paid"
		p.set.Android = false
		p.install()
	case "halt":
		p.set.Want = false
		p.save()
		if p.halt != nil {
			p.halt()
		}
	case "android":
		p.set.Android = true
		p.save()
	case "remove":
		if p.halt != nil {
			p.halt()
		}
		p.set, p.pull, p.fault = pocketSet{}, nil, ""
		p.save()
		var err error
		for _, x := range pocketParts() {
			err = errors.Join(err, x.Drop(p.opt.Dir))
		}
		return err
	default:
		return errors.New("eso no lo sé hacer")
	}
	return nil
}

func (p *Pocket) install() {
	if p.halt != nil {
		return
	}
	l, _, _ := p.missing()
	ctx, stop := context.WithCancel(context.Background())
	p.halt, p.fault, p.set.Want = stop, "", true
	p.save()
	p.pull = pull.Progress{Name: "Preparando", Open: -1}.Doc()
	hold := func() string {
		p.mu.Lock()
		paid := p.paid
		p.mu.Unlock()
		if p.opt.Costly == nil || paid || !p.opt.Costly() {
			return ""
		}
		return "Estás con datos móviles. Sigo cuando haya wifi."
	}
	go func() {
		err := pull.Fetch(ctx, p.opt.Dir, l, hold, func(x pull.Progress) {
			p.mu.Lock()
			defer p.mu.Unlock()
			p.pull = x.Doc()
			p.tell()
		})
		stop()
		p.mu.Lock()
		defer p.mu.Unlock()
		p.halt, p.pull, p.paid, p.set.Want = nil, nil, false, false
		p.save()
		if err != nil && !errors.Is(err, pull.ErrStopped) {
			p.pull = core.Doc{"error": err.Error()}
		}
		p.tell()
	}()
}

// ---- listening ----

// Open gets ready to hear one thing. It takes a moment the first time: whatever is said meanwhile has to be kept and passed on later.
func (p *Pocket) Open() error {
	if i := p.Info(); !i.Bool("ready") {
		return errors.New("primero hay que descargar la voz, en Ajustes")
	}
	p.ear.Lock()
	defer p.ear.Unlock()
	if p.gone != nil {
		p.gone.Stop()
	}
	if p.lib == nil {
		s, err := load(p.opt.Lib)
		if err != nil {
			return err
		}
		p.lib = s
	}
	var err error
	if p.gate == nil {
		if p.gate, err = p.lib.gate(filepath.Join(p.opt.Dir, vad.To)); err != nil {
			return err
		}
	}
	if p.mind == nil {
		if p.mind, err = p.lib.ear(filepath.Join(p.opt.Dir, pocketKind)); err != nil {
			return err
		}
	}
	p.gate.reset()
	mind := p.mind
	p.take = &take{hears: p.gate.hears, write: func(x []float32) string { return mind.text(x, "") }}
	return nil
}

// Hear takes a little more sound (16 kHz, 16 bits) and tells how loud it is, what is understood so far and whether that is all.
func (p *Pocket) Hear(pcm []byte) (core.Doc, error) {
	p.ear.Lock()
	defer p.ear.Unlock()
	if p.take == nil {
		return nil, errors.New("no estaba escuchando")
	}
	p.take.hear(floats(pcm))
	return core.Doc{"level": p.take.level, "text": p.take.said(), "done": p.take.done, "deaf": p.take.done && p.take.top == 0}, nil
}

// Shut stops listening. Its memory goes a while later, in case there is more to say.
func (p *Pocket) Shut() {
	p.ear.Lock()
	defer p.ear.Unlock()
	if p.take == nil {
		return
	}
	p.take.quiet()
	p.take = nil
	if p.gone != nil {
		p.gone.Stop()
	}
	p.gone = time.AfterFunc(pocketRest, p.rest)
}

func (p *Pocket) rest() {
	p.ear.Lock()
	defer p.ear.Unlock()
	if p.take != nil || p.lib == nil {
		return
	}
	if p.gate != nil {
		p.lib.destroyVAD(p.gate.h)
	}
	if p.mind != nil {
		p.lib.destroyRecognizer(p.mind.h)
	}
	p.gate, p.mind, p.lib.keep = nil, nil, nil
}

// take is one thing said: from the first word to the silence after the last.
type take struct {
	hears func([]float32) bool // is someone speaking?
	write func([]float32) string

	left, pre, seg []float32
	speaking       bool
	heard          int // samples in all
	idle           int // samples since someone last spoke
	tried          int
	loud, level    float64
	top            float32 // the loudest: a microphone that is off gives nothing at all
	done           bool

	pen  sync.WaitGroup // what is being written down
	mu   sync.Mutex
	text string
	busy bool
}

const (
	takeWaits = 8 * rate  // for the first word
	takeLasts = 25 * rate // the longest it can be
	takeDeaf  = 2 * rate  // this long without a sound of any kind is not silence
)

func (t *take) said() string {
	t.mu.Lock()
	defer t.mu.Unlock()
	return t.text
}

func (t *take) quiet() { t.pen.Wait() }

func (t *take) hear(x []float32) {
	t.left = append(t.left, x...)
	for len(t.left) >= frame && !t.done {
		t.look(t.left[:frame])
		t.left = t.left[frame:]
	}
}

func (t *take) look(x []float32) {
	for _, v := range x {
		t.top = max(t.top, v, -v)
	}
	l := loudness(x)
	t.loud = max(t.loud*.997, l, .02)
	t.level = math.Round(100*math.Pow(min(1, max(0, l-.004)/t.loud), .8)) / 100
	t.heard += len(x)
	if t.top == 0 && t.heard > takeDeaf {
		t.done = true
		return
	}
	on := t.hears(x)
	switch {
	case on && !t.speaking:
		t.speaking, t.tried = true, 0
		t.seg = append(slices.Clone(t.pre), x...)
	case t.speaking:
		t.seg = append(t.seg, x...)
	default:
		t.idle += len(x)
	}
	if t.pre = append(t.pre, x...); len(t.pre) > rate/2 {
		t.pre = slices.Clone(t.pre[len(t.pre)-rate/2:])
	}
	switch {
	case t.speaking && (!on || len(t.seg) > takeLasts):
		t.pen.Wait()
		s := t.write(t.seg)
		t.speaking, t.seg = false, nil
		t.mu.Lock()
		t.text = s
		t.mu.Unlock()
		if said(s) {
			t.done = true
		}
	case t.speaking && len(t.seg) > (t.tried+2)*rate/2: // what is understood so far, twice a second at most
		t.tried = len(t.seg) / (rate / 2)
		t.mu.Lock()
		free := !t.busy
		t.busy = true
		t.mu.Unlock()
		if !free {
			return
		}
		so := slices.Clone(t.seg)
		t.pen.Add(1)
		go func() {
			defer t.pen.Done()
			s := t.write(so)
			t.mu.Lock()
			t.text, t.busy = s, false
			t.mu.Unlock()
		}()
	case !t.speaking && t.idle > takeWaits:
		t.done = true
	}
}
