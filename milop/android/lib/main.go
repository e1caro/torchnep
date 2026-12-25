// The core of Milop as a library for the phone (libmilop.so). jni.c passes what Java says to Call, in JSON both ways,
// and Wait hands Java what happens: a notice to show, something to do on the phone, a change that the widgets show.
package main

/*
#include <stdlib.h>
*/
import "C"

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"
	_ "time/tzdata"
	"unsafe"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/llama"
	"github.com/e1caro/torchnep/milop/ui"
	"github.com/e1caro/torchnep/milop/voice"
)

func main() {}

var (
	mu    sync.Mutex
	node  *core.Node
	ia    *llama.Engine
	ear   *voice.Pocket
	phone struct { // how the phone is
		sync.Mutex
		addrs   []string
		battery float64
	}
	events = make(chan core.Doc, 256)
	askMu  sync.Mutex
	asked  = map[string]chan answer{}
)

type answer struct {
	Text  string `json:"text"`
	Error string `json:"error"`
}

func emit(d core.Doc) {
	select {
	case events <- d:
	default: // nobody is listening
	}
}

//export MilopWait
func MilopWait() *C.char { return out(<-events, nil) }

//export MilopFree
func MilopFree(p *C.char) { C.free(unsafe.Pointer(p)) }

//export MilopCall
func MilopCall(op, in *C.char) *C.char {
	raw := []byte(C.GoString(in))
	name := C.GoString(op)
	if name == "start" {
		return out(start(raw))
	}
	mu.Lock()
	n := node
	mu.Unlock()
	if n == nil {
		return out(nil, errors.New("Milop todavía no ha arrancado"))
	}
	return out(call(n, name, raw))
}

func out(v any, err error) *C.char {
	if err != nil {
		v = core.Doc{"error": err.Error()}
	}
	raw, err := json.Marshal(v)
	if err != nil {
		raw = []byte(`{"error":"respuesta mal formada"}`)
	}
	return C.CString(string(raw))
}

func start(raw []byte) (any, error) {
	var in struct {
		Dir, Key, Name, Zone, Tmp string
		Lib                       string // the folder of the programs that came in the app; "" when the phone is too old for them
		Own                       string // the same for the libraries of the voice, which older phones can use too
		Finder                    string // for the tests
		Addrs                     []string
		Demo                      bool
	}
	if err := json.Unmarshal(raw, &in); err != nil {
		return nil, err
	}
	phone.Lock()
	phone.addrs, phone.battery = in.Addrs, -1
	phone.Unlock()
	mu.Lock()
	defer mu.Unlock()
	if node != nil {
		return core.Doc{"url": node.URL()}, nil
	}
	key, err := base64.StdEncoding.DecodeString(in.Key)
	if err != nil || len(key) != 32 {
		return nil, errors.New("la llave de los datos no vale")
	}
	loc, err := time.LoadLocation(in.Zone) // Go does not know the phone's own
	if err != nil {
		loc = time.UTC
	}
	time.Local = loc
	_ = os.Setenv("TMPDIR", in.Tmp)
	n, err := core.Open(core.Options{Dir: in.Dir, Key: key, Name: in.Name, Kind: "movil", OS: "android", UIPort: 47800, LANPort: 47801, AlexaPort: -1, UI: ui.FS, Loc: loc, Finder: in.Finder,
		Platform: core.Platform{
			Notify: func(x core.Notice) {
				emit(core.Doc{"type": "notice", "id": x.ID, "title": x.Title, "body": x.Body, "view": x.View, "ring": x.Ring})
			},
			Control: control,
			Browser: window,
			Addrs:   func() []string { phone.Lock(); defer phone.Unlock(); return phone.addrs },
			Stats: func() core.Doc {
				phone.Lock()
				defer phone.Unlock()
				if phone.battery < 0 {
					return core.Doc{}
				}
				return core.Doc{"battery": phone.battery}
			},
		}})
	if err != nil {
		return nil, err
	}
	n.S.Listen(func(ch []core.Change) {
		for _, c := range ch { // while there is an errand, Android is told that the app is busy
			if d := c.Doc; c.Col == "props" && d != nil && d.Str("kind") == "web" && d.Str("device") == n.ID {
				emit(core.Doc{"type": "errand", "state": d.Str("state"), "title": d.Str("title"), "detail": d.Str("detail"), "ask": d.Str("ask")})
			}
		}
		for _, c := range ch {
			if c.Col != "" && c.Col[0] != '_' && c.Col != "chat" && c.Col != "props" && c.Col != "devices" && c.Col != "clips" {
				emit(core.Doc{"type": "changed"})
				return
			}
		}
	})
	told := coming("Descargando la voz")
	was := false
	ear = voice.NewPocket(voice.PocketOptions{Dir: filepath.Join(in.Dir, "voz"), Lib: in.Own, Costly: costly, Tell: func(i core.Doc) {
		n.Emit("voice", i)
		told(i["pull"])
		if now := i.Bool("ready"); now != was {
			was = now
			emit(core.Doc{"type": "ear", "ready": now})
		}
	}})
	n.SetVoice(ear)
	was = ear.Info().Bool("ready")
	emit(core.Doc{"type": "ear", "ready": was})
	ear.Resume()
	if in.Lib != "" {
		told := coming("Descargando la IA")
		ia = llama.New(llama.Options{Dir: filepath.Join(in.Dir, "ia"), Program: filepath.Join(in.Lib, "libllama-server.so"), Memory: memory(), Phone: true, Costly: costly, Changed: func() {
			n.EngineChanged()
			mu.Lock()
			defer mu.Unlock()
			told(ia.Info()["pull"])
		}})
		n.SetEngine(ia)
		ia.Resume()
	}
	if in.Demo {
		n.Demo()
	}
	node = n
	return core.Doc{"url": n.URL()}, nil
}

// coming tells Android that the app is busy with a download, as with an errand.
func coming(title string) func(any) {
	last, lastDoing := -1, ""
	return func(pull any) {
		p, _ := pull.(core.Doc)
		per := -1
		if t, _ := p["total"].(int64); t > 0 {
			g, _ := p["got"].(int64)
			per = int(100 * g / t)
		}
		doing := p.Str("doing")
		if per == last && doing == lastDoing {
			return
		}
		last, lastDoing = per, doing
		if open, _ := p["open"].(int); open >= 0 {
			doing = "" // it goes on, and what it is at does not matter here
		}
		emit(core.Doc{"type": "pull", "title": title, "per": per, "wait": doing})
	}
}

// costly: the phone is on mobile data, or on a wifi that counts them.
func costly() bool {
	s, err := control("metered", nil)
	return err != nil || s == "si" // when it does not answer, it is better to wait
}

// memory is what the phone has, in bytes.
func memory() float64 {
	raw, _ := os.ReadFile("/proc/meminfo")
	var kb float64
	_, _ = fmt.Sscanf(string(raw), "MemTotal: %f kB", &kb)
	return kb * 1024
}

// control has Java do something and waits for what came of it.
func control(action string, args core.Doc) (string, error) {
	ctx, stop := context.WithTimeout(context.Background(), 20*time.Second)
	defer stop()
	return java(ctx, action, args)
}

func java(ctx context.Context, action string, args core.Doc) (string, error) {
	id := core.NewID(12)
	c := make(chan answer, 1)
	askMu.Lock()
	asked[id] = c
	askMu.Unlock()
	defer func() { askMu.Lock(); delete(asked, id); askMu.Unlock() }()
	emit(core.Doc{"type": "do", "call": id, "action": action, "args": args})
	select {
	case a := <-c:
		if a.Error != "" {
			return "", errors.New(a.Error)
		}
		return a.Text, nil
	case <-ctx.Done():
		return "", errors.New("el móvil no ha contestado")
	}
}

func call(n *core.Node, op string, raw []byte) (any, error) {
	var in core.Doc
	if op != "chat" && op != "calendar" && len(raw) > 0 {
		if err := json.Unmarshal(raw, &in); err != nil {
			return nil, err
		}
	}
	ok := core.Doc{"ok": true}
	switch op {
	case "url":
		return core.Doc{"url": n.URL()}, nil
	case "answer":
		askMu.Lock()
		c := asked[in.Str("call")]
		askMu.Unlock()
		if c != nil {
			select {
			case c <- answer{in.Str("text"), in.Str("error")}:
			default:
			}
		}
		return ok, nil
	case "phone":
		l := []string{}
		if x, _ := in["addrs"].([]any); x != nil {
			for _, a := range x {
				if s, _ := a.(string); s != "" {
					l = append(l, s)
				}
			}
		}
		phone.Lock()
		phone.addrs, phone.battery = l, in.Num("battery")
		phone.Unlock()
		n.Kick()
		return ok, nil
	case "widget":
		return n.Widget(in.Str("day"), in.Str("month")), nil
	case "next":
		at := n.NextWake()
		if ia != nil {
			if due := ia.Due(); !due.IsZero() && due.Before(at) {
				at = due
			}
		}
		return core.Doc{"at": at.UnixMilli()}, nil
	case "tick":
		n.Tick()
		if ia != nil {
			ia.Look()
		}
		return ok, nil
	case "sync":
		n.RefreshWeather()
		return core.Doc{"reached": n.SyncNow()}, nil
	case "task":
		return ok, n.SetTask(in.Str("id"), in.Bool("done"))
	case "snooze":
		return ok, n.Snooze(in.Str("id"), int(in.Num("min")))
	case "pull-stop":
		_ = ear.Do(context.Background(), core.Doc{"do": "halt"})
		if ia != nil {
			return ok, ia.Do(context.Background(), core.Doc{"do": "halt"})
		}
		return ok, nil
	case "ear-open":
		return ok, ear.Open()
	case "hear":
		pcm, err := base64.StdEncoding.DecodeString(in.Str("pcm"))
		if err != nil {
			return nil, err
		}
		return ear.Hear(pcm)
	case "ear-shut":
		ear.Shut()
		return ok, nil
	case "warm":
		go n.Warm()
		return ok, nil
	case "again":
		return ok, n.AlarmAgain(in.Str("id"), in.Str("label"), int(in.Num("min")))
	case "bought":
		return ok, n.Bought(in.Str("id"), 0)
	case "read":
		n.MarkChat(in.Str("app"), in.Str("chat"))
		return ok, nil
	case "ask":
		return n.Ask(context.Background(), in.Str("text"), in.Bool("voice"))
	case "quick":
		return n.Quick(in.Str("kind"), in.Str("text"), in.Str("date"))
	case "confirm":
		ctx, stop := context.WithTimeout(context.Background(), time.Minute)
		defer stop()
		msg, err := n.Confirm(ctx, in.Str("id"), in.Bool("yes"), nil)
		return core.Doc{"text": msg}, err
	case "errand": // from the window of the errands, or about the one said
		if id := in.Str("id"); id != "" {
			msg, err := n.AnswerErrand(context.Background(), id, in.Str("do"), "")
			return core.Doc{"text": msg}, err
		}
		if in.Str("do") == "state" {
			d := n.Current()
			if d == nil {
				return core.Doc{}, nil
			}
			return core.Doc{"id": d.ID(), "state": d.Str("state"), "ask": d.Str("ask"), "title": d.Str("title")}, nil
		}
		d := n.Current()
		if d == nil {
			return nil, errors.New("ese encargo ya ha terminado")
		}
		msg, err := n.AnswerErrand(context.Background(), d.ID(), in.Str("do"), "")
		return core.Doc{"text": msg}, err
	case "prop":
		return n.S.Get("props", in.Str("id")), nil
	case "show":
		n.Show(in.Str("view"), in.Str("arg"))
		return ok, nil
	case "chat":
		var l []core.ChatMsg
		if err := json.Unmarshal(raw, &l); err != nil {
			return nil, err
		}
		return core.Doc{"new": n.AddChat(l)}, nil
	case "calendar":
		var l []core.PhoneEvent
		if err := json.Unmarshal(raw, &l); err != nil {
			return nil, err
		}
		return ok, n.SetPhoneEvents(l)
	}
	return nil, errors.New("no conozco " + op)
}
