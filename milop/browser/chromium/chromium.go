// Package chromium is the window of the errands on a computer: one of the browser it already has, with a profile of its
// own where the person is signed in to their shops, driven through the pipe Chromium has for it. No port is opened, so
// no other program can take the wheel.
package chromium

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os/exec"
	"strings"
	"sync"
	"time"

	"github.com/e1caro/torchnep/milop/core"
)

// Can says whether there is a browser to work with.
func Can() bool { return find() != "" }

type Window struct {
	cmd  *exec.Cmd
	in   io.WriteCloser
	gone chan struct{}

	mu    sync.Mutex
	next  int
	wait  map[int]chan answer
	tabs  []tab             // pages that are open, the last one used at the end
	below map[string]string // frames of other sites: session → session of its page
	said  string            // what a page said in a box of its own
	asked bool
	yes   string // the one question that is answered yes
	busy  bool   // a page is on its way
}

type tab struct{ target, session string }

type answer struct {
	Result json.RawMessage
	Error  *struct{ Message string }
}

type message struct {
	ID        int             `json:"id"`
	Method    string          `json:"method"`
	SessionID string          `json:"sessionId"`
	Params    json.RawMessage `json:"params"`
	answer
}

// Start opens the window. dir is where its profile lives.
func Start(ctx context.Context, dir string, extra ...string) (*Window, error) {
	exe := find()
	if exe == "" {
		return nil, errors.New("no encuentro Edge, Chrome ni otro navegador que pueda manejar")
	}
	args := append([]string{"--user-data-dir=" + dir, "--remote-debugging-pipe", "--no-first-run", "--no-default-browser-check", "--hide-crash-restore-bubble", "--window-size=1180,860"}, extra...)
	w := &Window{gone: make(chan struct{}), wait: map[int]chan answer{}, below: map[string]string{}}
	out, err := w.launch(exe, append(args, "about:blank"))
	if err != nil {
		return nil, fmt.Errorf("no se ha podido abrir el navegador: %w", err)
	}
	go func() { _ = w.cmd.Wait(); close(w.gone) }()
	go w.listen(out)
	ctx, stop := context.WithTimeout(ctx, 30*time.Second)
	defer stop()
	if _, err := w.call(ctx, "", "Target.setDiscoverTargets", core.Doc{"discover": true}); err != nil {
		w.Close()
		return nil, fmt.Errorf("el navegador no responde: %w", err)
	}
	for w.page() == "" {
		select {
		case <-ctx.Done():
			w.Close()
			return nil, errors.New("el navegador no ha llegado a abrirse")
		case <-w.gone:
			return nil, errors.New("el navegador se ha cerrado. Si tienes abierta otra ventana de encargos, ciérrala")
		case <-time.After(50 * time.Millisecond):
		}
	}
	return w, nil
}

// Close shuts the window the good way, so that the browser keeps the sessions of the shops.
func (w *Window) Close() {
	ctx, stop := context.WithTimeout(context.Background(), 4*time.Second)
	defer stop()
	_, _ = w.call(ctx, "", "Browser.close", nil)
	select {
	case <-w.gone:
	case <-ctx.Done():
		_ = w.cmd.Process.Kill()
	}
}

func (w *Window) Gone() bool {
	select {
	case <-w.gone:
		return true
	default:
		return false
	}
}

func (w *Window) page() string {
	w.mu.Lock()
	defer w.mu.Unlock()
	if len(w.tabs) == 0 {
		return ""
	}
	return w.tabs[len(w.tabs)-1].session
}

func (w *Window) listen(out io.Reader) {
	r := newReader(out)
	for {
		raw, err := r.next()
		if err != nil {
			return
		}
		var m message
		if json.Unmarshal(raw, &m) != nil {
			continue
		}
		if m.ID > 0 {
			w.mu.Lock()
			c := w.wait[m.ID]
			delete(w.wait, m.ID)
			w.mu.Unlock()
			if c != nil {
				c <- m.answer
			}
			continue
		}
		w.event(m)
	}
}

func (w *Window) event(m message) {
	var p struct {
		SessionID, TargetID, FrameID, Type, Message string
		TargetInfo                                  struct{ TargetID, Type string }
	}
	_ = json.Unmarshal(m.Params, &p)
	switch m.Method {
	case "Target.targetCreated": // a page opened by another is the one to look at from now on
		if p.TargetInfo.Type == "page" {
			go func() {
				ctx, stop := context.WithTimeout(context.Background(), 10*time.Second)
				defer stop()
				raw, err := w.call(ctx, "", "Target.attachToTarget", core.Doc{"targetId": p.TargetInfo.TargetID, "flatten": true})
				var s struct{ SessionID string }
				if err != nil || json.Unmarshal(raw, &s) != nil {
					return
				}
				_, _ = w.call(ctx, s.SessionID, "Page.enable", nil)
				_, _ = w.call(ctx, s.SessionID, "Target.setAutoAttach", core.Doc{"autoAttach": true, "waitForDebuggerOnStart": false, "flatten": true})
				w.mu.Lock()
				w.tabs = append(w.tabs, tab{p.TargetInfo.TargetID, s.SessionID})
				w.mu.Unlock()
			}()
		}
	case "Page.frameStartedLoading", "Page.frameStoppedLoading": // of the page itself, whose frame has the name of its target
		w.mu.Lock()
		if len(w.tabs) > 0 && w.tabs[len(w.tabs)-1].target == p.FrameID {
			w.busy = m.Method == "Page.frameStartedLoading"
		}
		w.mu.Unlock()
	case "Target.targetDestroyed":
		w.mu.Lock()
		for i, t := range w.tabs {
			if t.target == p.TargetID {
				w.tabs = append(w.tabs[:i:i], w.tabs[i+1:]...)
				break
			}
		}
		w.mu.Unlock()
	case "Target.attachedToTarget":
		if p.TargetInfo.Type == "iframe" && m.SessionID != "" {
			w.mu.Lock()
			w.below[p.SessionID] = m.SessionID
			w.mu.Unlock()
		}
	case "Target.detachedFromTarget":
		w.mu.Lock()
		delete(w.below, p.SessionID)
		w.mu.Unlock()
	case "Page.javascriptDialogOpening":
		// A notice is closed; a question is answered no, unless it is the one the person has agreed to.
		notice := p.Type == "alert" || p.Type == "beforeunload"
		w.mu.Lock()
		agreed := p.Type == "confirm" && w.yes != "" && w.yes == p.Message
		if !agreed && p.Type != "beforeunload" {
			w.said, w.asked = p.Message, !notice
		}
		w.mu.Unlock()
		go func() {
			ctx, stop := context.WithTimeout(context.Background(), 5*time.Second)
			defer stop()
			_, _ = w.call(ctx, m.SessionID, "Page.handleJavaScriptDialog", core.Doc{"accept": notice || agreed})
		}()
	}
}

func (w *Window) call(ctx context.Context, session, method string, params any) (json.RawMessage, error) {
	if params == nil {
		params = core.Doc{}
	}
	c := make(chan answer, 1)
	w.mu.Lock()
	w.next++
	id := w.next
	w.wait[id] = c
	m := core.Doc{"id": id, "method": method, "params": params}
	if session != "" {
		m["sessionId"] = session
	}
	raw, err := json.Marshal(m)
	if err == nil {
		_, err = w.in.Write(append(raw, 0))
	}
	w.mu.Unlock()
	if err != nil {
		return nil, errors.New("la ventana del navegador se ha cerrado")
	}
	select {
	case a := <-c:
		if a.Error != nil {
			return nil, errors.New(a.Error.Message)
		}
		return a.Result, nil
	case <-w.gone:
		return nil, errors.New("la ventana del navegador se ha cerrado")
	case <-ctx.Done():
		w.mu.Lock()
		delete(w.wait, id)
		w.mu.Unlock()
		return nil, errors.New("la página no responde")
	}
}

func (w *Window) Run(ctx context.Context, js string) (json.RawMessage, error) {
	s := w.page()
	if s == "" {
		return nil, errors.New("la ventana del navegador se ha cerrado")
	}
	return w.eval(ctx, s, js)
}

func (w *Window) Aside(ctx context.Context, js string) []json.RawMessage {
	s := w.page()
	w.mu.Lock()
	var all []string
	for f, of := range w.below {
		if of == s {
			all = append(all, f)
		}
	}
	w.mu.Unlock()
	var out []json.RawMessage
	for _, f := range all {
		short, stop := context.WithTimeout(ctx, 2*time.Second)
		if raw, err := w.eval(short, f, js); err == nil {
			out = append(out, raw)
		}
		stop()
	}
	return out
}

func (w *Window) eval(ctx context.Context, session, js string) (json.RawMessage, error) {
	res, err := w.call(ctx, session, "Runtime.evaluate", core.Doc{"expression": js, "returnByValue": true, "awaitPromise": true, "userGesture": true})
	if err != nil {
		return nil, err
	}
	var r struct {
		Result struct {
			Value json.RawMessage
		}
		ExceptionDetails *struct {
			Exception struct{ Description string }
		}
	}
	if err := json.Unmarshal(res, &r); err != nil {
		return nil, err
	}
	if r.ExceptionDetails != nil {
		return nil, errors.New("la página ha fallado: " + strings.SplitN(r.ExceptionDetails.Exception.Description, "\n", 2)[0])
	}
	return r.Result.Value, nil
}

func (w *Window) Said() (string, bool) {
	w.mu.Lock()
	defer w.mu.Unlock()
	s, asked := w.said, w.asked
	w.said, w.asked = "", false
	return s, asked
}

func (w *Window) Busy() bool {
	w.mu.Lock()
	defer w.mu.Unlock()
	return w.busy
}

func (w *Window) Accept(text string) {
	w.mu.Lock()
	defer w.mu.Unlock()
	w.yes = text
}

func (w *Window) Go(ctx context.Context, link string) error {
	s := w.page()
	if s == "" {
		if _, err := w.call(ctx, "", "Target.createTarget", core.Doc{"url": "about:blank"}); err != nil {
			return err
		}
		for range 40 {
			if s = w.page(); s != "" {
				break
			}
			time.Sleep(50 * time.Millisecond)
		}
	}
	ctx, stop := context.WithTimeout(ctx, 30*time.Second)
	defer stop()
	raw, err := w.call(ctx, s, "Page.navigate", core.Doc{"url": link})
	if err != nil {
		return err
	}
	var r struct{ ErrorText string }
	_ = json.Unmarshal(raw, &r)
	if r.ErrorText != "" && r.ErrorText != "net::ERR_ABORTED" {
		return fmt.Errorf("esa página no abre (%s)", r.ErrorText)
	}
	return nil
}

func (w *Window) Type(ctx context.Context, text string) error {
	_, err := w.call(ctx, w.page(), "Input.insertText", core.Doc{"text": text})
	return err
}

func (w *Window) Enter(ctx context.Context) error {
	for _, k := range []string{"keyDown", "keyUp"} {
		d := core.Doc{"type": k, "key": "Enter", "code": "Enter", "windowsVirtualKeyCode": 13}
		if k == "keyDown" {
			d["text"] = "\r"
		}
		if _, err := w.call(ctx, w.page(), "Input.dispatchKeyEvent", d); err != nil {
			return err
		}
	}
	return nil
}

func (w *Window) Tap(ctx context.Context, x, y float64) error {
	for _, k := range []string{"mouseMoved", "mousePressed", "mouseReleased"} {
		d := core.Doc{"type": k, "x": x, "y": y}
		if k != "mouseMoved" {
			d["button"], d["clickCount"] = "left", 1
		}
		if _, err := w.call(ctx, w.page(), "Input.dispatchMouseEvent", d); err != nil {
			return err
		}
	}
	return nil
}

// Shot is a small picture of what the window shows.
func (w *Window) Shot(ctx context.Context) ([]byte, error) {
	ctx, stop := context.WithTimeout(ctx, 8*time.Second)
	defer stop()
	raw, err := w.call(ctx, w.page(), "Page.captureScreenshot", core.Doc{"format": "jpeg", "quality": 55, "optimizeForSpeed": true, "clip": core.Doc{"x": 0, "y": 0, "width": 1160, "height": 760, "scale": 0.62}})
	if err != nil {
		return nil, err
	}
	var r struct{ Data []byte }
	return r.Data, json.Unmarshal(raw, &r)
}

// Show brings the window to the person.
func (w *Window) Show(ctx context.Context) {
	w.mu.Lock()
	t := tab{}
	if len(w.tabs) > 0 {
		t = w.tabs[len(w.tabs)-1]
	}
	w.mu.Unlock()
	raw, err := w.call(ctx, "", "Browser.getWindowForTarget", core.Doc{"targetId": t.target})
	var r struct{ WindowID int }
	if err == nil && json.Unmarshal(raw, &r) == nil {
		for _, s := range []string{"minimized", "normal"} { // from minimised, a window does come to the front
			_, _ = w.call(ctx, "", "Browser.setWindowBounds", core.Doc{"windowId": r.WindowID, "bounds": core.Doc{"windowState": s}})
		}
	}
	_, _ = w.call(ctx, t.session, "Page.bringToFront", nil)
}
