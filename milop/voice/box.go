package voice

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"slices"
	"sync"
	"time"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/pull"
)

// Box is the voice as the rest of Milop sees it: turned on or off, listening, speaking. It downloads what is needed
// and starts the engine, which is another run of this program.
type Box struct {
	dir   string
	node  *core.Node
	start func() *exec.Cmd // the program, as an engine
	show  func()           // brings the window up

	mu     sync.Mutex
	set    kept
	state  string
	fault  string
	mics   [][2]string
	pull   core.Doc
	halt   context.CancelFunc // of the download
	in     io.WriteCloser
	cmd    *exec.Cmd
	over   chan struct{} // closed when that one has ended
	ready  bool
	queue  []Order // what was asked for while it was starting
	fails  int
	used   time.Time
	lesson []string // what was heard while it learns its name; nil when it is not learning
	turn   int
	closed bool
}

// kept is what this computer remembers of how it is spoken to.
type kept struct {
	On    bool     `json:"on"`
	Kind  string   `json:"kind"`
	Wake  bool     `json:"wake"`
	Speak bool     `json:"speak"`
	Voice string   `json:"voice"`
	Mic   string   `json:"mic"`
	Names []string `json:"names"`
	Want  string   `json:"want,omitempty"` // what was being downloaded when Milop was closed
}

var voices = [][2]string{{"mujer", "De mujer"}, {"hombre", "De hombre"}}

// New opens it. memory is what the computer has, in bytes: with little, the small one is proposed.
func New(dir string, memory float64, node *core.Node, start func() *exec.Cmd, show func()) *Box {
	b := &Box{dir: dir, node: node, start: start, show: show, state: "ready", set: kept{Kind: "buena", Wake: true, Speak: true, Voice: "mujer"}}
	if memory > 0 && memory < 11e9 {
		b.set.Kind = "ligera"
	}
	if raw, err := os.ReadFile(b.file()); err == nil {
		_ = json.Unmarshal(raw, &b.set)
	}
	if _, ok := ears[b.set.Kind]; !ok {
		b.set.Kind = "buena"
	}
	b.mu.Lock()
	if _, ok := ears[b.set.Want]; ok && can() { // it goes on from where it was
		b.set.Kind = b.set.Want
		b.install()
	} else if b.usable() && b.set.Wake {
		b.launch()
	}
	b.mu.Unlock()
	go b.idle()
	return b
}

func (b *Box) file() string { return filepath.Join(b.dir, "ajustes.json") }

func (b *Box) save() {
	if raw, err := json.Marshal(b.set); err == nil {
		_ = os.MkdirAll(b.dir, 0o700)
		_ = os.WriteFile(b.file(), raw, 0o600)
	}
}

func can() bool {
	return runtime.GOARCH == "amd64" && (runtime.GOOS == "windows" || runtime.GOOS == "linux")
}

// usable: everything is here and it is turned on.
func (b *Box) usable() bool {
	l, _, _ := missing(b.dir, b.set.Kind)
	return can() && b.set.On && len(l) == 0
}

func (b *Box) Info() core.Doc {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.info()
}

func (b *Box) info() core.Doc {
	d := core.Doc{"can": can(), "ready": b.usable(), "awake": b.ready, "state": b.state, "wake": b.set.Wake, "speak": b.set.Speak, "voice": b.set.Voice, "voices": voices, "mic": b.set.Mic, "mics": b.mics, "kind": b.set.Kind, "error": b.fault, "pull": b.pull, "taught": len(b.set.Names) > 0, "lesson": nil}
	sizes, begun := core.Doc{}, core.Doc{}
	for k := range ears {
		_, sizes[k], begun[k] = missing(b.dir, k)
	}
	d["sizes"], d["begun"] = sizes, begun
	if b.lesson != nil {
		d["lesson"] = len(b.lesson)
	}
	if can() && !hasSound() {
		d["error"] = "Falta un programa para grabar y reproducir: instala pulseaudio-utils o alsa-utils."
	}
	return d
}

func (b *Box) tell() { b.node.Emit("voice", b.info()) }

// Do is what the interface asks for.
func (b *Box) Do(_ context.Context, in core.Doc) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	switch in.Str("do") {
	case "install":
		if !can() {
			return errors.New("la voz necesita un ordenador de 64 bits con Windows o Linux")
		}
		if _, ok := ears[in.Str("kind")]; ok {
			b.set.Kind = in.Str("kind")
		}
		b.install()
		return nil
	case "halt":
		b.set.Want = ""
		b.save()
		if b.halt != nil {
			b.halt()
		}
		return nil
	case "remove":
		if b.halt != nil {
			b.halt()
		}
		b.set.On, b.set.Names, b.set.Want, b.fault, b.pull = false, nil, "", "", nil
		b.save()
		b.kill()
		var err error
		for k := range ears { // only what it downloaded itself
			for _, p := range parts(k) {
				if e := p.Drop(b.dir); e != nil {
					err = e
				}
			}
		}
		b.tell()
		return err
	case "set":
		if v, ok := in["wake"].(bool); ok {
			b.set.Wake = v
		}
		if v, ok := in["speak"].(bool); ok {
			b.set.Speak = v
		}
		if v := in.Str("voice"); v != "" && slices.ContainsFunc(voices, func(x [2]string) bool { return x[0] == v }) {
			b.set.Voice = v
		}
		if v, ok := in["mic"].(string); ok {
			b.set.Mic = v
		}
		b.fault = ""
		b.save()
		b.order(Order{Do: "set", Set: b.setting()}, b.set.Wake)
		b.tell()
		return nil
	}
	if !b.usable() {
		return errors.New("primero hay que activar la voz, en Ajustes")
	}
	switch in.Str("do") {
	case "listen":
		b.listen(in.Bool("sound"))
	case "stop":
		b.turn++
		b.lesson = nil
		b.order(Order{Do: "stop"}, false)
	case "say":
		b.turn++
		if in.Bool("more") && !b.set.Speak {
			return nil
		}
		b.order(Order{Do: "say", Text: in.Str("text"), More: in.Bool("more")}, true)
	case "learn":
		b.turn++
		b.lesson, b.set.Names = []string{}, nil
		b.order(Order{Do: "learn"}, true)
		b.tell()
	default:
		return errors.New("eso no lo sé hacer")
	}
	return nil
}

func (b *Box) listen(sound bool) {
	b.turn++
	b.fault = ""
	if !b.ready { // starting takes a moment
		b.state = "thinking"
		b.node.Emit("voice", core.Doc{"state": "thinking"})
	}
	b.order(Order{Do: "listen", Sound: sound}, true)
}

// Key is the keyboard shortcut: it listens, or stops what is going on. False when the voice is not on.
func (b *Box) Key() bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	if !b.usable() {
		return false
	}
	if b.state == "ready" {
		b.listen(true)
	} else {
		b.turn++
		b.order(Order{Do: "stop"}, false)
	}
	return true
}

func (b *Box) Close() {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.closed = true
	if b.halt != nil {
		b.halt()
	}
	b.kill()
}

// ---- the download ----

func (b *Box) install() {
	if b.halt != nil {
		return
	}
	l, _, _ := missing(b.dir, b.set.Kind)
	ctx, stop := context.WithCancel(context.Background())
	b.halt, b.fault, b.set.Want = stop, "", b.set.Kind
	b.save()
	b.pull = pull.Progress{Name: "Preparando", Open: -1}.Doc()
	b.tell()
	go func() {
		err := pull.Fetch(ctx, b.dir, l, nil, func(p pull.Progress) {
			b.mu.Lock()
			defer b.mu.Unlock()
			b.pull = p.Doc()
			b.tell()
		})
		stop()
		b.mu.Lock()
		defer b.mu.Unlock()
		b.halt, b.pull = nil, nil
		if b.closed {
			return
		}
		b.set.Want = ""
		if err != nil {
			b.save()
			if !errors.Is(err, pull.ErrStopped) {
				b.pull = core.Doc{"error": err.Error()}
			}
			b.tell()
			return
		}
		b.set.On, b.fails = true, 0
		b.save()
		for k, p := range ears { // what was begun and left for another
			if k != b.set.Kind && !p.Have(b.dir) {
				_ = p.Drop(b.dir)
			}
		}
		b.kill()
		b.launch()
		b.tell()
	}()
}

// ---- the engine ----

func (b *Box) setting() *Setting {
	v := 1 // sharvard: 0 is the man
	if b.set.Voice == "hombre" {
		v = 0
	}
	return &Setting{Dir: b.dir, Kind: b.set.Kind, Wake: b.set.Wake, Names: b.set.Names, Words: b.node.People(), Mic: b.set.Mic, Voice: v}
}

// order passes one on, starting the engine if it is needed and not running.
func (b *Box) order(o Order, start bool) {
	b.used = time.Now()
	switch {
	case b.in != nil && b.ready:
		b.put(o)
	case b.in != nil:
		if o.Do != "set" {
			b.queue = []Order{o}
		}
	case start && b.usable():
		b.launch()
		if o.Do != "set" {
			b.queue = []Order{o}
		}
	}
}

func (b *Box) put(o Order) {
	raw, err := json.Marshal(o)
	if err == nil {
		_, err = b.in.Write(append(raw, '\n'))
	}
	if err != nil {
		log.Println("voice:", err)
	}
}

func (b *Box) launch() {
	c := b.start()
	in, err := c.StdinPipe()
	if err != nil {
		return
	}
	out, err := c.StdoutPipe()
	if err != nil {
		return
	}
	c.Stderr = log.Writer()
	if err := c.Start(); err != nil {
		b.fault = "No se ha podido arrancar la voz: " + err.Error() + "."
		return
	}
	over := make(chan struct{})
	b.cmd, b.in, b.over, b.ready, b.queue, b.used = c, in, over, false, nil, time.Now()
	b.put(Order{Do: "set", Set: b.setting()})
	go func() {
		sc := bufio.NewScanner(out)
		sc.Buffer(nil, 1<<20)
		for sc.Scan() {
			var e Event
			if json.Unmarshal(sc.Bytes(), &e) == nil && e.Ev != "" {
				b.hear(c, e)
			}
		}
		_ = c.Wait()
		close(over)
		b.gone(c)
	}()
}

func (b *Box) kill() {
	if b.cmd == nil {
		return
	}
	c, in, over := b.cmd, b.in, b.over
	b.cmd, b.in, b.ready, b.queue, b.lesson, b.state = nil, nil, false, nil, nil, "ready"
	b.turn++
	_ = in.Close()
	b.mu.Unlock() // its last words need the lock
	select {
	case <-over:
	case <-time.After(2 * time.Second):
		_ = c.Process.Kill()
		<-over
	}
	b.mu.Lock()
	b.node.Emit("voice", core.Doc{"state": "ready"})
}

// gone starts it again when it has stopped by itself, unless it keeps doing so.
func (b *Box) gone(c *exec.Cmd) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.cmd != c {
		return
	}
	lasted := time.Since(b.used)
	b.cmd, b.in, b.ready, b.lesson, b.state = nil, nil, false, nil, "ready"
	b.node.Emit("voice", core.Doc{"state": "ready"})
	if lasted > 5*time.Minute {
		b.fails = 0
	}
	if b.fails++; b.fails > 3 {
		if b.fault == "" {
			b.fault = "La voz se cierra sola. Quítala y actívala otra vez."
		}
		b.tell()
		return
	}
	if b.set.Wake {
		time.AfterFunc(time.Duration(b.fails)*2*time.Second, func() {
			b.mu.Lock()
			defer b.mu.Unlock()
			if b.cmd == nil && b.usable() && b.set.Wake && !b.closed {
				b.launch()
			}
		})
	}
}

// idle closes the engine when nothing needs it: it takes up memory.
func (b *Box) idle() {
	for range time.Tick(time.Minute) {
		b.mu.Lock()
		if b.closed {
			b.mu.Unlock()
			return
		}
		if b.cmd != nil && !b.set.Wake && b.state == "ready" && time.Since(b.used) > 10*time.Minute {
			b.kill()
		}
		b.mu.Unlock()
	}
}

func (b *Box) hear(c *exec.Cmd, e Event) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.cmd != c {
		return
	}
	switch e.Ev {
	case "ready":
		b.ready, b.mics = true, e.Mics
		b.put(Order{Do: "set", Set: b.setting()})
		for _, o := range b.queue {
			b.put(o)
		}
		b.queue = nil
		b.tell()
	case "state":
		b.state = e.State
		if e.State == "listening" {
			go b.node.Warm()
			b.fault = ""
		}
		if e.State == "ready" {
			b.lesson = nil
			b.used = time.Now()
		}
		b.node.Emit("voice", core.Doc{"state": e.State, "text": e.Text, "by": e.By})
	case "level":
		b.node.Emit("level", e.Level)
	case "error":
		if e.Text != b.fault {
			log.Println("voice:", e.Text)
		}
		b.fault = e.Text
		b.tell()
	case "lesson":
		if b.lesson == nil {
			return
		}
		if e.Text != "" {
			b.lesson = append(b.lesson, e.Text)
		}
		if len(b.lesson) >= 3 {
			for _, s := range b.lesson {
				if _, ok := called(s, b.set.Names); !ok {
					b.set.Names = append(b.set.Names, s)
				}
			}
			b.set.Names = append(b.set.Names, "milop")
			b.lesson = nil
			b.save()
			b.put(Order{Do: "stop"})
			b.put(Order{Do: "set", Set: b.setting()})
		}
		b.tell()
	case "heard":
		b.turn++
		b.state = "thinking"
		b.node.Emit("voice", core.Doc{"state": "thinking", "text": e.Text, "by": e.By})
		go b.answer(b.turn, e.Text)
	}
}

func (b *Box) answer(turn int, text string) {
	ctx, stop := context.WithTimeout(context.Background(), 160*time.Second)
	defer stop()
	h, err := b.node.Hear(ctx, text)
	if err != nil {
		h = core.Heard{Say: "No he podido: " + err.Error() + "."}
	}
	if h.Look && b.show != nil {
		b.show()
	}
	b.mu.Lock()
	defer b.mu.Unlock()
	if turn != b.turn || b.in == nil { // stopped meanwhile, or told something else
		return
	}
	if h.Say == "" || !b.set.Speak {
		b.put(Order{Do: "done", More: h.More})
		return
	}
	b.put(Order{Do: "say", Text: core.Aloud(h.Say), More: h.More})
}
