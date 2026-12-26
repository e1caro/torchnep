// Package voice is how one talks with Milop on a computer: it hears its name or the press of a button, writes down
// what is said, and says the answer. All of it is done in the computer itself, by a second run of the program
// (Engine), so that a fault of the libraries it needs does not take Milop along, and their memory is freed when the
// voice is turned off. Box is the side of it in the main program.
//
// Nothing of what is heard is kept: sound only exists in memory, for as long as it takes to write it down.
package voice

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"log"
	"math"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"
)

const (
	rate  = 16000
	frame = 512 // samples looked at each time: 32 ms
)

// Order goes to the engine, a line of JSON each.
type Order struct {
	Do    string   `json:"do"` // listen, stop, say, done, learn, set
	Text  string   `json:"text,omitempty"`
	More  bool     `json:"more,omitempty"`  // listen again afterwards
	Sound bool     `json:"sound,omitempty"` // a short sound, for who is not looking at the window
	Set   *Setting `json:"set,omitempty"`
}

// Setting is what can change while it runs.
type Setting struct {
	Dir   string   `json:"dir"`
	Kind  string   `json:"kind"`
	Wake  bool     `json:"wake"`
	Names []string `json:"names"` // how the name comes out when this person says it
	Words []string `json:"words"` // names of people it may hear
	Mic   string   `json:"mic"`
	Voice int      `json:"voice"`
}

// Event comes from it.
type Event struct {
	Ev    string      `json:"ev"` // ready, state, level, heard, lesson, error
	State string      `json:"state,omitempty"`
	Text  string      `json:"text,omitempty"`
	By    string      `json:"by,omitempty"`
	Level float64     `json:"level,omitempty"`
	Mics  [][2]string `json:"mics,omitempty"`
}

type job struct {
	gen  int
	last bool // what was being said has ended
	x    []float32
}

type written struct {
	job
	text string
}

type engine struct {
	set   Setting
	ear   *ear
	gate  *gate
	mouth *mouth

	mu  sync.Mutex
	out *json.Encoder

	frames  chan []float32
	mics    context.CancelFunc
	micErr  chan error
	micSaid string // the last trouble with it that was written down
	micAt   time.Time
	written chan written
	next    *job
	writing bool

	mode  string // idle, listening, learning, busy, speaking
	by    string
	until time.Time
	deaf  time.Time
	gen   int

	speaking bool // someone is
	seg      []float32
	pre      []float32
	tried    int
	floor    float64
	loud     float64
	beat     int

	stopTalk context.CancelFunc
	talked   chan int
	talk     int
	more     bool
}

// Engine runs until in closes.
func Engine(in io.Reader, out io.Writer) {
	e := &engine{out: json.NewEncoder(out), frames: make(chan []float32, 400), written: make(chan written, 4), talked: make(chan int, 4), micErr: make(chan error, 2), mode: "idle", loud: .03}
	orders := make(chan Order)
	go func() {
		defer close(orders)
		sc := bufio.NewScanner(in)
		sc.Buffer(nil, 1<<20)
		for sc.Scan() {
			var o Order
			if json.Unmarshal(sc.Bytes(), &o) == nil {
				orders <- o
			}
		}
	}()
	first, ok := <-orders
	if !ok || first.Set == nil {
		return
	}
	e.set = *first.Set
	if err := e.open(); err != nil {
		e.send(Event{Ev: "error", Text: err.Error()})
		return
	}
	e.send(Event{Ev: "ready", Mics: microphones()})
	e.microphone()
	tick := time.NewTicker(100 * time.Millisecond)
	defer tick.Stop()
	for {
		select {
		case o, ok := <-orders:
			if !ok {
				return
			}
			e.order(o)
		case x := <-e.frames:
			e.micSaid = ""
			e.hear(x)
		case w := <-e.written:
			e.writing = false
			if e.next != nil {
				j := *e.next
				e.next = nil
				e.write(j)
			}
			if w.gen == e.gen {
				e.read(w)
			}
		case err := <-e.micErr:
			if err.Error() != e.micSaid { // it tries again every few seconds: a computer without one would fill the log
				log.Println("voice: microphone:", err)
				e.micSaid = err.Error()
			}
			e.mics = nil
			e.micAt = time.Now().Add(4 * time.Second)
			e.send(Event{Ev: "error", Text: "No puedo usar el micrófono: " + err.Error() + "."})
			if e.mode == "listening" || e.mode == "learning" {
				e.rest()
			}
		case k := <-e.talked:
			if k == e.talk && e.mode == "speaking" {
				e.stopTalk = nil
				e.deaf = time.Now().Add(350 * time.Millisecond) // the end of its own voice in the room
				e.after(e.more)
			}
		case <-tick.C:
			e.tick()
		}
	}
}

func (e *engine) open() error {
	s, err := load(filepath.Join(e.set.Dir, "motor"))
	if err != nil {
		return err
	}
	if e.gate, err = s.gate(filepath.Join(e.set.Dir, "silero_vad.onnx")); err != nil {
		return err
	}
	if e.ear, err = s.ear(filepath.Join(e.set.Dir, e.set.Kind)); err != nil {
		return err
	}
	e.mouth, err = s.mouth(filepath.Join(e.set.Dir, "habla"))
	return err
}

func (e *engine) send(v Event) {
	e.mu.Lock()
	defer e.mu.Unlock()
	_ = e.out.Encode(v)
}

func (e *engine) state(s, text string) { e.send(Event{Ev: "state", State: s, Text: text, By: e.by}) }

// microphone has it open only while there is something to listen for.
func (e *engine) microphone() {
	want := e.set.Wake || e.mode == "listening" || e.mode == "learning"
	switch {
	case want && e.mics == nil && time.Now().After(e.micAt):
		ctx, stop := context.WithCancel(context.Background())
		e.mics = stop
		go func() {
			if err := capture(ctx, e.set.Mic, func(x []float32) {
				select {
				case e.frames <- x:
				default: // too far behind: what is lost is lost
				}
			}); err != nil && ctx.Err() == nil {
				e.micErr <- err
			}
		}()
	case !want && e.mics != nil:
		e.mics()
		e.mics = nil
		e.forget()
	}
}

// forget drops what was being heard.
func (e *engine) forget() {
	e.gen++
	e.next = nil
	e.speaking, e.seg, e.pre, e.tried = false, nil, nil, 0
	e.gate.reset()
	for {
		select {
		case <-e.frames:
		default:
			return
		}
	}
}

func (e *engine) hush() {
	e.talk++
	if e.stopTalk != nil {
		e.stopTalk()
		e.stopTalk = nil
	}
}

func (e *engine) rest() {
	e.mode, e.by = "idle", ""
	e.state("ready", "")
	e.microphone()
}

func (e *engine) listen(by string, d time.Duration, sound bool) {
	e.mode, e.by, e.until = "listening", by, time.Now().Add(d)
	e.microphone()
	if sound {
		e.deaf = time.Now().Add(260 * time.Millisecond)
		go blip()
	}
	e.state("listening", "")
}

func (e *engine) after(more bool) {
	if more {
		e.forget()
		e.listen("question", 9*time.Second, true)
		return
	}
	e.rest()
}

func (e *engine) order(o Order) {
	switch o.Do {
	case "set":
		if o.Set == nil {
			return
		}
		mic := o.Set.Mic != e.set.Mic
		e.set = *o.Set
		if mic && e.mics != nil {
			e.mics()
			e.mics = nil
		}
		e.microphone()
	case "listen":
		e.hush()
		e.forget()
		e.micAt = time.Time{}
		e.listen("button", 9*time.Second, o.Sound)
	case "learn":
		e.hush()
		e.forget()
		e.mode, e.by, e.until, e.micAt = "learning", "", time.Now().Add(30*time.Second), time.Time{}
		e.microphone()
		e.state("listening", "")
	case "stop":
		e.hush()
		e.forget()
		e.rest()
	case "say":
		e.hush()
		e.forget()
		ctx, stop := context.WithCancel(context.Background())
		e.stopTalk, e.mode, e.more = stop, "speaking", o.More
		k := e.talk
		e.state("speaking", "")
		go func() {
			if err := e.speak(ctx, o.Text); err != nil && ctx.Err() == nil {
				log.Println("voice: speaking:", err)
				e.send(Event{Ev: "error", Text: "No puedo hablar: " + err.Error() + "."})
			}
			e.talked <- k
		}()
	case "done":
		if e.mode == "busy" {
			e.after(o.More)
		}
	}
}

func (e *engine) tick() {
	if !e.until.IsZero() && time.Now().After(e.until) && !e.speaking && !e.writing {
		switch e.mode {
		case "listening", "learning", "busy":
			e.until = time.Time{}
			e.forget()
			e.rest()
		}
	}
	e.microphone()
}

// tries are the lengths, in samples, at which what is being said is looked at for the name, so that the sphere
// lights up while the order is still being said.
var tries = []int{rate * 11 / 10, rate * 17 / 10, rate * 25 / 10}

func (e *engine) hear(x []float32) {
	if e.mode == "speaking" || e.mode == "busy" || time.Now().Before(e.deaf) {
		if e.speaking || len(e.pre) > 0 {
			e.speaking, e.seg, e.pre = false, nil, nil
			e.gate.reset()
		}
		return
	}
	on := e.gate.hears(x)
	if e.mode != "idle" {
		e.measure(x)
	}
	switch {
	case on && !e.speaking:
		e.speaking, e.tried = true, 0
		e.seg = append(append(make([]float32, 0, rate*6), e.pre...), x...)
		e.gen++
	case e.speaking:
		e.seg = append(e.seg, x...)
	}
	if e.pre = append(e.pre, x...); len(e.pre) > rate/2 {
		e.pre = append([]float32(nil), e.pre[len(e.pre)-rate/2:]...)
	}
	if !e.speaking {
		return
	}
	if !on || len(e.seg) > 25*rate {
		e.speaking = false
		if e.mode != "idle" || len(e.seg) < rate*33/10 {
			e.write(job{e.gen, true, e.seg})
		}
		e.seg = nil
		return
	}
	switch e.mode {
	case "idle":
		if e.tried < len(tries) && len(e.seg) > tries[e.tried] {
			e.tried++
			e.write(job{e.gen, false, slices.Clone(e.seg)})
		}
	case "listening":
		if len(e.seg) > (e.tried+2)*rate/2 {
			e.tried = len(e.seg) / (rate / 2)
			if !e.writing {
				e.write(job{e.gen, false, slices.Clone(e.seg)})
			}
		}
	}
}

// measure tells how loud it is, against how loud it has been.
func (e *engine) measure(x []float32) {
	l := loudness(x)
	e.loud = max(e.loud*.997, l, .02)
	if e.beat++; e.beat%2 == 0 {
		e.send(Event{Ev: "level", Level: math.Round(100*math.Pow(min(1, max(0, l-.004)/e.loud), .8)) / 100})
	}
}

func loudness(x []float32) float64 {
	t := 0.0
	for _, v := range x {
		t += float64(v) * float64(v)
	}
	return math.Sqrt(t / float64(max(1, len(x))))
}

func (e *engine) write(j job) {
	if e.writing {
		if j.last || e.next == nil {
			e.next = &j
		}
		return
	}
	e.writing = true
	words := strings.Join(append([]string{"Milop"}, e.set.Words...), "/")
	go func() { e.written <- written{j, e.ear.text(j.x, words)} }()
}

// read decides what to do with what has just been written down.
func (e *engine) read(w written) {
	rest, name := find(w.text, e.set.Names, e.mode == "listening" && e.by == "name")
	switch e.mode {
	case "learning":
		if w.last {
			e.until = time.Now().Add(30 * time.Second)
			e.send(Event{Ev: "lesson", Text: lesson(w.text)})
		}
	case "idle":
		switch {
		case !e.set.Wake || !name:
		case e.speaking && !w.last:
			e.mode, e.by, e.until = "listening", "name", time.Now().Add(9*time.Second)
			e.state("listening", rest)
		case said(rest):
			e.by = "name"
			e.heard(rest)
		default:
			e.listen("name", 8*time.Second, true)
		}
	case "listening":
		text := w.text
		if name {
			text = rest
		}
		switch {
		case !w.last:
			e.state("listening", text)
		case said(text):
			e.heard(text)
		case name: // only the name: now comes the order
			e.listen("name", 8*time.Second, true)
		}
	}
}

func said(s string) bool { return len(split(s)) > 0 }

func (e *engine) heard(text string) {
	e.mode, e.until = "busy", time.Now().Add(170*time.Second)
	e.send(Event{Ev: "heard", Text: text, By: e.by})
}
