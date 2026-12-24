package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"sync/atomic"
	"time"

	"github.com/e1caro/torchnep/milop/browser"
	"github.com/e1caro/torchnep/milop/core"
)

// view is the window of the errands on the phone: a page inside the app (Web.java), out of sight until the person has
// something to do in it. Their accounts in the shops stay in it, as in any browser.
type view struct{ gone atomic.Bool }

func window(ctx context.Context) (core.Browser, error) {
	v := &view{}
	if _, err := v.java(ctx, "start", nil); err != nil {
		return nil, err
	}
	return &browser.Window{Driver: v}, nil
}

func (v *view) java(ctx context.Context, what string, args core.Doc) (string, error) {
	ctx, stop := context.WithTimeout(ctx, 40*time.Second)
	defer stop()
	return java(ctx, "web:"+what, args)
}

func (v *view) Run(ctx context.Context, js string) (json.RawMessage, error) {
	raw, err := v.java(ctx, "run", core.Doc{"js": "(()=>{try{return {v:" + js + "}}catch(e){return {e:String(e)}}})()"})
	if err != nil {
		return nil, err
	}
	var r struct {
		V json.RawMessage
		E string
	}
	if err := json.Unmarshal([]byte(raw), &r); err != nil {
		return nil, errors.New("la página no responde")
	}
	if r.E != "" {
		return nil, errors.New("la página ha fallado: " + r.E)
	}
	return r.V, nil
}

func (v *view) Aside(context.Context, string) []json.RawMessage { return nil } // Android does not let into those

func (v *view) Go(ctx context.Context, link string) error {
	_, err := v.java(ctx, "go", core.Doc{"url": link})
	return err
}

func (v *view) Tap(ctx context.Context, x, y float64) error {
	_, err := v.java(ctx, "tap", core.Doc{"x": x, "y": y, "size": browser.Script("size"), "poke": browser.Script("poke", x, y)})
	return err
}

func (v *view) Type(ctx context.Context, text string) error {
	_, err := v.Run(ctx, browser.Script("type", text))
	return err
}

func (v *view) Enter(ctx context.Context) error {
	_, err := v.Run(ctx, browser.Script("enter"))
	return err
}

func (v *view) Shot(ctx context.Context) ([]byte, error) {
	s, err := v.java(ctx, "shot", nil)
	if err != nil {
		return nil, err
	}
	return base64.StdEncoding.DecodeString(s)
}

func (v *view) Show(ctx context.Context) { _, _ = v.java(ctx, "show", nil) }

func (v *view) Busy() bool {
	s, _ := v.java(context.Background(), "busy", nil)
	return s == "si"
}

func (v *view) Said() (string, bool) {
	raw, err := v.java(context.Background(), "said", nil)
	var r struct {
		Text  string
		Asked bool
	}
	if err != nil || json.Unmarshal([]byte(raw), &r) != nil {
		return "", false
	}
	return r.Text, r.Asked
}

func (v *view) Accept(text string) {
	_, _ = v.java(context.Background(), "accept", core.Doc{"text": text})
}

func (v *view) Gone() bool {
	if v.gone.Load() {
		return true
	}
	s, err := v.java(context.Background(), "gone", nil)
	if err == nil && s == "si" {
		v.gone.Store(true)
	}
	return v.gone.Load()
}

func (v *view) Close() {
	if !v.gone.Swap(true) {
		_, _ = v.java(context.Background(), "close", nil)
	}
}
