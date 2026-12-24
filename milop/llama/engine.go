// Package llama is the language model Milop brings for whoever has none: it downloads llama.cpp and a model that suits
// the device, runs it as a program apart that only listens to this same device, and stops it when nobody asks for a
// while, so that the memory is free again.
package llama

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/pull"
)

// Options say where it runs.
type Options struct {
	Dir          string  // for what it downloads
	Program      string  // the engine, when it is already here; else it is downloaded
	Card, Memory float64 // memory of the graphics card and of the device, in bytes
	Phone        bool
	Changed      func() // something of Info has changed
	Quiet        func(*exec.Cmd)
	Costly       func() bool  // the network is paid by the byte
	Fix          func() error // puts in what the system lacks to run it, where that can be done
}

type Engine struct {
	opt Options

	mu    sync.Mutex
	set   kept
	pull  core.Doc
	halt  context.CancelFunc // of the download
	fault string
	paid  bool // to be downloaded even so
	lacks bool // the system lacks something it needs
	run   *running
	used  time.Time
	shut  bool
}

type kept struct {
	On   bool   `json:"on"`
	Kind string `json:"kind"`
	Eyes bool   `json:"eyes"`
	Want string `json:"want,omitempty"` // what was being downloaded when Milop was closed
	Look bool   `json:"look,omitempty"` // ...with its eyes
}

type running struct {
	cmd   *exec.Cmd
	base  string
	key   string
	ready chan struct{} // closed when it answers, or when it has ended
	over  chan struct{} // closed when it has ended
	err   error
	tail  *tail
}

// New opens it. It starts nothing until somebody asks.
func New(o Options) *Engine {
	e := &Engine{opt: o}
	if raw, err := os.ReadFile(e.file()); err == nil {
		_ = json.Unmarshal(raw, &e.set)
	}
	go e.idle()
	return e
}

func (e *Engine) file() string { return filepath.Join(e.opt.Dir, "ajustes.json") }

func (e *Engine) save() {
	if raw, err := json.Marshal(e.set); err == nil {
		_ = os.MkdirAll(e.opt.Dir, 0o700)
		_ = os.WriteFile(e.file(), raw, 0o600)
	}
}

func (e *Engine) can() bool {
	if e.opt.Program != "" {
		_, err := os.Stat(e.opt.Program)
		return err == nil
	}
	return runtime.GOARCH == "amd64" && (runtime.GOOS == "windows" || runtime.GOOS == "linux")
}

// Model is the one that is here and turned on.
func (e *Engine) Model() string {
	e.mu.Lock()
	defer e.mu.Unlock()
	return e.model()
}

func (e *Engine) model() string {
	k := kindOf(e.set.Kind)
	if !e.set.On || k == nil || !e.can() {
		return ""
	}
	if l, _, _ := e.missing(k, false); len(l) > 0 {
		return ""
	}
	return k.Name
}

// Sees says whether it understands pictures.
func (e *Engine) Sees() bool {
	e.mu.Lock()
	defer e.mu.Unlock()
	return e.model() != "" && e.sees()
}

func (e *Engine) sees() bool {
	k := kindOf(e.set.Kind)
	return k != nil && e.set.Eyes && k.eyes.Have(e.opt.Dir)
}

func (e *Engine) Info() core.Doc {
	e.mu.Lock()
	defer e.mu.Unlock()
	best := e.suits()
	var kinds []core.Doc
	for i := range Kinds {
		k := &Kinds[i]
		if e.opt.Phone && k.ID == "grande" {
			continue
		}
		why := k.Why
		if e.opt.Phone {
			why = map[string]string{"media": "Entiende mejor, pero tarda más en contestar. Para móviles con 12 GB de memoria.", "ligera": "Para móviles con 6 GB de memoria o más. Se equivoca más que la de un ordenador."}[k.ID]
		}
		_, left, begun := e.missing(k, false)
		_, all, _ := e.missing(k, true)
		kinds = append(kinds, core.Doc{"id": k.ID, "name": k.Name, "why": why, "left": left, "eyes": all - left, "begun": begun, "best": k.ID == best, "slow": e.opt.Phone && k.ID != "ligera" || e.opt.Card < k.Card*(1<<30) && e.opt.Memory < k.Memory*(1<<30)})
	}
	state := "parada"
	if e.run != nil {
		state = "arrancando"
		select {
		case <-e.run.ready:
			state = "en marcha"
		default:
		}
	}
	return core.Doc{"can": e.can(), "on": e.set.On, "kind": e.set.Kind, "sees": e.sees(), "best": best, "kinds": kinds, "state": state, "pull": e.pull, "error": e.fault, "fix": e.lacks && e.opt.Fix != nil}
}

func (e *Engine) tell() {
	if e.opt.Changed != nil {
		go e.opt.Changed()
	}
}

// Do is what the interface asks for.
func (e *Engine) Do(_ context.Context, in core.Doc) error {
	e.mu.Lock()
	defer e.mu.Unlock()
	defer e.tell()
	switch in.Str("do") {
	case "install":
		if !e.can() {
			return errors.New("este dispositivo no puede llevar la IA dentro")
		}
		k := kindOf(in.Str("kind"))
		if k == nil {
			return errors.New("no conozco ese modelo")
		}
		e.paid = in.Bool("paid")
		e.install(k, in.Bool("eyes"))
		return nil
	case "paid":
		e.paid = true
		return nil
	case "halt":
		e.set.Want = ""
		e.save()
		if e.halt != nil {
			e.halt()
		}
		return nil
	case "off":
		e.set.On = false
		e.save()
		e.stop()
		return nil
	case "remove":
		if e.halt != nil {
			e.halt()
		}
		e.set, e.fault, e.pull = kept{}, "", nil
		e.save()
		e.stop()
		var err error
		if e.opt.Program == "" {
			err = motor().Drop(e.opt.Dir)
		}
		for _, k := range append([]Kind{tiny}, Kinds...) {
			if x := errors.Join(k.brain.Drop(e.opt.Dir), k.eyes.Drop(e.opt.Dir)); x != nil {
				err = errors.New("no se ha podido borrar todo: cierra Milop y prueba otra vez")
			}
		}
		return err
	case "fix":
		if e.opt.Fix == nil {
			return errors.New("aquí no hace falta")
		}
		e.fault, e.lacks = "", false
		return e.opt.Fix()
	}
	return errors.New("no sé hacer eso")
}

// Resume goes on with what was being downloaded when Milop was closed.
func (e *Engine) Resume() {
	e.mu.Lock()
	defer e.mu.Unlock()
	if k := kindOf(e.set.Want); k != nil && e.can() {
		e.install(k, e.set.Look)
	}
}

func (e *Engine) install(k *Kind, eyes bool) {
	if e.halt != nil {
		return
	}
	l, _, _ := e.missing(k, eyes)
	ctx, stop := context.WithCancel(context.Background())
	e.halt, e.fault, e.set.Want, e.set.Look = stop, "", k.ID, eyes
	e.save()
	e.pull = pull.Progress{Name: "Preparando", Open: -1}.Doc()
	hold := func() string {
		e.mu.Lock()
		paid := e.paid
		e.mu.Unlock()
		if e.opt.Costly == nil || paid || !e.opt.Costly() {
			return ""
		}
		return "Estás con datos móviles. Sigo cuando haya wifi."
	}
	go func() {
		err := pull.Fetch(ctx, e.opt.Dir, l, hold, func(p pull.Progress) {
			e.mu.Lock()
			defer e.mu.Unlock()
			e.pull = p.Doc()
			e.tell()
		})
		stop()
		e.mu.Lock()
		defer e.mu.Unlock()
		e.halt, e.pull = nil, nil
		if e.shut {
			return
		}
		e.set.Want, e.set.Look = "", false
		if err != nil {
			e.save()
			if !errors.Is(err, pull.ErrStopped) {
				e.pull = core.Doc{"error": err.Error()}
			}
		} else {
			e.stop()
			e.set = kept{On: true, Kind: k.ID, Eyes: eyes || e.set.Eyes && k.eyes.Have(e.opt.Dir)}
			e.save()
			for i := range Kinds { // another one, whole or begun, takes room for nothing
				if x := &Kinds[i]; x.ID != k.ID {
					_, _ = x.brain.Drop(e.opt.Dir), x.eyes.Drop(e.opt.Dir)
				}
			}
		}
		e.tell()
	}()
}

// ---- running it ----

// Open answers where it is, after starting it if it was not running.
func (e *Engine) Open(ctx context.Context) (string, string, error) {
	e.mu.Lock()
	if e.model() == "" {
		e.mu.Unlock()
		return "", "", errors.New("la IA de este dispositivo no está activada")
	}
	e.used = time.Now()
	r := e.run
	if r == nil {
		var err error
		if r, err = e.start(); err != nil {
			e.mu.Unlock()
			return "", "", err
		}
		e.tell()
	}
	e.mu.Unlock()
	select {
	case <-r.ready:
	case <-ctx.Done():
		return "", "", errors.New("la IA está arrancando: prueba en un momento")
	}
	if r.err != nil {
		return "", "", r.err
	}
	return r.base, r.key, nil
}

func (e *Engine) start() (*running, error) {
	k := kindOf(e.set.Kind)
	port, err := freePort()
	if err != nil {
		return nil, err
	}
	secret := make([]byte, 24)
	_, _ = rand.Read(secret)
	r := &running{base: "http://127.0.0.1:" + strconv.Itoa(port), key: hex.EncodeToString(secret), ready: make(chan struct{}), over: make(chan struct{}), tail: &tail{}}
	room := "12288"
	if e.opt.Phone {
		room = "8192"
	}
	args := []string{"--model", filepath.Join(e.opt.Dir, k.brain.To), "--host", "127.0.0.1", "--port", strconv.Itoa(port), "--ctx-size", room, "--parallel", "1", "--jinja", "--no-ui", "--offline"}
	if e.sees() {
		args = append(args, "--mmproj", filepath.Join(e.opt.Dir, k.eyes.To))
		if e.opt.Phone { // each piece of a picture is a word more to read
			args = append(args, "--image-max-tokens", "640")
		}
	}
	if e.opt.Phone { // the fast half of its processors: with the slow ones too, it is slower
		args = append(args, "--threads", strconv.Itoa(max(2, min(4, runtime.NumCPU()/2))), "--batch-size", "256", "--cache-ram", "256")
	}
	program := e.program()
	r.cmd = exec.Command(program, args...)
	r.cmd.Dir = filepath.Dir(program)
	r.cmd.Env = append(os.Environ(), "LLAMA_API_KEY="+r.key)
	if runtime.GOOS != "windows" {
		r.cmd.Env = append(r.cmd.Env, "LD_LIBRARY_PATH="+filepath.Dir(program))
	}
	r.cmd.Stdout, r.cmd.Stderr = r.tail, r.tail
	if e.opt.Quiet != nil {
		e.opt.Quiet(r.cmd)
	}
	if err := launch(r.cmd, r.over); err != nil {
		log.Println("ia:", err)
		return nil, errors.New("no he podido arrancar la IA")
	}
	e.run = r
	go e.follow(r)
	return r, nil
}

// follow waits until it answers, and tells what happened when it ends.
func (e *Engine) follow(r *running) {
	began := time.Now()
	up := false
	for !up {
		select {
		case <-r.over:
			e.ended(r, false)
			return
		case <-time.After(150 * time.Millisecond):
		}
		if time.Since(began) > 4*time.Minute {
			_ = r.cmd.Process.Kill()
			continue
		}
		ctx, stop := context.WithTimeout(context.Background(), 2*time.Second)
		req, _ := http.NewRequestWithContext(ctx, http.MethodGet, r.base+"/health", nil)
		if res, err := client.Do(req); err == nil {
			_, _ = io.Copy(io.Discard, res.Body)
			_ = res.Body.Close()
			up = res.StatusCode == http.StatusOK
		}
		stop()
	}
	log.Printf("ia: ready in %.1f s", time.Since(began).Seconds())
	e.mu.Lock()
	e.used, e.fault = time.Now(), ""
	close(r.ready)
	e.mu.Unlock()
	e.tell()
	<-r.over
	e.ended(r, true)
}

var client = &http.Client{Transport: &http.Transport{Proxy: nil}}

func (e *Engine) ended(r *running, was bool) {
	e.mu.Lock()
	defer e.mu.Unlock()
	mine := e.run == r
	if mine {
		e.run = nil
	}
	if !was {
		r.err = errors.New("la IA no ha arrancado")
		if mine { // it was not told to stop
			log.Println("ia ended:", r.cmd.ProcessState, r.tail)
			e.fault = "La IA no ha podido arrancar en este dispositivo."
			if e.lacks = lacks(r.cmd.ProcessState); e.lacks {
				e.fault = "A este Windows le falta una pieza de Microsoft (Visual C++) para usar la IA."
			} else if s := r.tail.String(); strings.Contains(s, "failed to allocate") || strings.Contains(s, "out of memory") || strings.Contains(s, "OutOfDeviceMemory") {
				e.fault = "No queda memoria para la IA. Cierra otros programas, o elige una más pequeña."
			}
			r.err = errors.New(strings.ToLower(e.fault[:1]) + strings.TrimSuffix(e.fault[1:], "."))
		}
		close(r.ready)
	} else if mine {
		log.Println("ia ended by itself:", r.cmd.ProcessState, r.tail)
	}
	e.tell()
}

func (e *Engine) stop() {
	if e.run != nil {
		_ = e.run.cmd.Process.Kill()
		e.run = nil
	}
}

// rest is how long it stays with nobody asking. The next question waits for it to start again: some seconds.
func (e *Engine) rest() time.Duration {
	if e.opt.Phone {
		return 4 * time.Minute
	}
	return 20 * time.Minute
}

func (e *Engine) idle() {
	for range time.Tick(20 * time.Second) {
		if e.Look() {
			return
		}
	}
}

// Look stops it if nobody has asked for a while, and says whether it is closed for good. A phone that has put Milop
// away also stops its clocks, and calls this at the time that Due says.
func (e *Engine) Look() bool {
	e.mu.Lock()
	defer e.mu.Unlock()
	// By the hour of the day (Round): the other clock stops while a phone sleeps.
	if !e.shut && e.run != nil && time.Now().Round(0).Sub(e.used.Round(0)) > e.rest() && !e.busy() {
		log.Println("ia: put away")
		e.stop()
		e.tell()
	}
	return e.shut
}

// Due is when to Look again; zero when it is not running.
func (e *Engine) Due() time.Time {
	e.mu.Lock()
	defer e.mu.Unlock()
	if e.run == nil {
		return time.Time{}
	}
	at := e.used.Round(0).Add(e.rest() + 2*time.Second)
	if now := time.Now().Round(0); at.Before(now) {
		at = now.Add(time.Minute) // it is in the middle of an answer
	}
	return at
}

// busy asks the engine whether it is in the middle of an answer.
func (e *Engine) busy() bool {
	ctx, stop := context.WithTimeout(context.Background(), time.Second)
	defer stop()
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, e.run.base+"/slots", nil)
	req.Header.Set("Authorization", "Bearer "+e.run.key)
	res, err := client.Do(req)
	if err != nil {
		return false
	}
	defer func() { _ = res.Body.Close() }()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	return bytes.Contains(raw, []byte(`"is_processing":true`))
}

func (e *Engine) Close() {
	e.mu.Lock()
	defer e.mu.Unlock()
	e.shut = true
	if e.halt != nil {
		e.halt()
	}
	e.stop()
}

func freePort() (int, error) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return 0, err
	}
	defer func() { _ = l.Close() }()
	return l.Addr().(*net.TCPAddr).Port, nil
}

// tail keeps the last things it said, for when it fails.
type tail struct {
	mu sync.Mutex
	b  []byte
}

func (t *tail) Write(p []byte) (int, error) {
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.b = append(t.b, p...); len(t.b) > 6000 {
		t.b = append([]byte(nil), t.b[len(t.b)-3000:]...)
	}
	return len(p), nil
}

func (t *tail) String() string {
	t.mu.Lock()
	defer t.mu.Unlock()
	return string(t.b)
}
