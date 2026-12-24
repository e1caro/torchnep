// Package browser is the pair of hands Milop has on the web. What it sees and touches of a page is the same on every
// device (page.js); the window itself is a driver: the browser of the computer (package chromium) or, on the phone, a
// page inside the app.
package browser

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/e1caro/torchnep/milop/core"
)

//go:embed page.js
var pageJS string

// Driver is a window with a page in it.
type Driver interface {
	Run(ctx context.Context, js string) (json.RawMessage, error) // in the page that is in front
	Aside(ctx context.Context, js string) []json.RawMessage      // in the frames that page has from other sites
	Go(ctx context.Context, link string) error
	Tap(ctx context.Context, x, y float64) error
	Type(ctx context.Context, text string) error // in what has the focus, in place of what is selected
	Enter(ctx context.Context) error
	Shot(ctx context.Context) ([]byte, error) // a small JPEG
	Show(ctx context.Context)
	Busy() bool                      // a page is on its way
	Said() (text string, asked bool) // what the page said in a box of its own since the last time; asked: it was a question
	Accept(text string)              // the only question that is answered yes, once
	Gone() bool
	Close()
}

// Window is what the errands use.
type Window struct{ Driver }

var _ core.Browser = (*Window)(nil)

// Script is what to run in the page for one of the things page.js knows.
func Script(what string, args ...any) string {
	raw, _ := json.Marshal(args)
	if args == nil {
		raw = []byte("[]")
	}
	return "(" + pageJS + ")()." + what + "(..." + string(raw) + ")"
}

// do runs something of page.js in the page and reads what it answers.
func (w *Window) do(ctx context.Context, what string, out any, args ...any) error {
	ctx, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	raw, err := w.Run(ctx, Script(what, args...))
	if err != nil || out == nil || len(raw) == 0 {
		return err
	}
	return json.Unmarshal(raw, out)
}

func (w *Window) Open(ctx context.Context, link string) error {
	if !strings.Contains(link, "://") {
		link = "https://" + link
	}
	if !strings.HasPrefix(link, "https://") && !strings.HasPrefix(link, "http://") {
		return errors.New("solo se abren páginas web")
	}
	if err := w.Go(ctx, link); err != nil {
		return err
	}
	w.settle(ctx)
	return nil
}

// settle waits until the page stops changing, up to some seconds.
func (w *Window) settle(ctx context.Context) {
	last, same := "", 0
	for range 48 {
		select {
		case <-ctx.Done():
			return
		case <-time.After(250 * time.Millisecond):
		}
		var now string
		if w.do(ctx, "pulse", &now) != nil {
			same = 0
			continue
		}
		if now == last {
			// Quiet and with all of it here; or quiet long enough while it still brings pictures and the like. With the
			// page whole and something on its way, that is the next page, and it is worth waiting for.
			same++
			if ready, busy := !strings.HasPrefix(now, "loading"), w.Busy(); same >= 2 && ready && !busy || same >= 8 && !ready || same >= 36 {
				return
			}
		} else {
			same = 0
		}
		last = now
	}
}

func (w *Window) Look(ctx context.Context) (*core.View, error) {
	// Notices about cookies go first, in the page and in the frames it has from others: always the least it allows.
	for range 2 {
		var gone bool
		_ = w.do(ctx, "cookies", &gone)
		for _, raw := range w.Aside(ctx, Script("cookies")) {
			gone = gone || string(raw) == "true"
		}
		if !gone {
			break
		}
		w.settle(ctx)
	}
	v := &core.View{}
	if err := w.do(ctx, "look", v); err != nil {
		return nil, err
	}
	v.Said, v.Asked = w.Said()
	return v, nil
}

type spot struct {
	X, Y  float64
	Open  string // a frame from another site: the address to go to
	Clear bool   // nothing is on top of it
}

func (w *Window) spot(ctx context.Context, n int) (*spot, error) {
	var p *spot
	if err := w.do(ctx, "spot", &p, n); err != nil {
		return nil, err
	}
	if p == nil {
		return nil, fmt.Errorf("ya no está el %d: la página ha cambiado", n)
	}
	return p, nil
}

func (w *Window) Press(ctx context.Context, n int, accept string) error {
	w.Accept(accept)
	defer w.Accept("")
	p, err := w.spot(ctx, n)
	if err != nil {
		return err
	}
	if p.Open != "" {
		return w.Open(ctx, p.Open)
	}
	began := time.Now()
	if p.Clear {
		_ = w.do(ctx, "arm", nil, n)
		err = w.Tap(ctx, p.X, p.Y)
		// Until the page has had it, and with it the question it may ask: on a slow phone that is not at once.
		hit := false
		for err == nil && !hit && ctx.Err() == nil && time.Since(began) < 5*time.Second {
			if e := w.do(ctx, "hit", &hit); e != nil || !hit {
				time.Sleep(120 * time.Millisecond)
			}
		}
		if err == nil && !hit && ctx.Err() == nil {
			var did bool
			if err = w.do(ctx, "strike", &did, n); did {
				log.Print("errands: the page did not feel the finger, pressed without it")
			}
		}
	} else {
		err = w.do(ctx, "click", nil, n)
	}
	w.settle(ctx)
	return err
}

func (w *Window) Write(ctx context.Context, n int, text string, enter bool) error {
	if _, err := w.spot(ctx, n); err != nil {
		return err
	}
	var direct bool // dates and the like take their value as it is, not key by key
	if err := w.do(ctx, "focus", &direct, n, text); err != nil {
		return err
	}
	if !direct {
		if err := w.Type(ctx, text); err != nil {
			return err
		}
	}
	if enter {
		if err := w.Enter(ctx); err != nil {
			return err
		}
	}
	w.settle(ctx)
	return nil
}

func (w *Window) Choose(ctx context.Context, n int, option string) error {
	var ok bool
	if err := w.do(ctx, "choose", &ok, n, option); err != nil {
		return err
	}
	if !ok {
		return errors.New("esa opción no está en la lista")
	}
	w.settle(ctx)
	return nil
}

func (w *Window) Move(ctx context.Context, how string) error {
	if how != "atras" {
		return w.do(ctx, "scroll", nil, how)
	}
	if err := w.do(ctx, "back", nil); err != nil {
		return err
	}
	w.settle(ctx)
	return nil
}
