package voice

import (
	"context"
	"math"
	"strings"
	"time"
)

// speaker is a way out for sound: 16-bit samples, one channel.
type speaker interface {
	write([]int16) error
	close(now bool) // now: without waiting for what is left
}

const step = 50 * time.Millisecond

// speak says a text sentence by sentence, each prepared while the one before is heard, and tells how loud it goes at
// each moment, for the sphere to move with it.
func (e *engine) speak(ctx context.Context, text string) error {
	type piece struct {
		x    []float32
		rate int
	}
	ready := make(chan piece, 2)
	go func() {
		defer close(ready)
		for _, s := range sentences(text) {
			x, r := e.mouth.say(s, e.set.Voice)
			if len(x) == 0 {
				continue
			}
			select {
			case ready <- piece{x, r}:
			case <-ctx.Done():
				return
			}
		}
	}()
	defer func() { // nobody is left writing to it
		for range ready {
		}
	}()
	var out speaker
	var at time.Time
	const ahead = 250 * time.Millisecond
	for p := range ready {
		if out == nil {
			var err error
			if out, err = play(p.rate); err != nil {
				return err
			}
			defer func() { out.close(ctx.Err() != nil) }()
		}
		if at.Before(time.Now()) {
			at = time.Now().Add(80 * time.Millisecond)
		}
		n := p.rate * int(step) / int(time.Second)
		for i := 0; i < len(p.x); i += n {
			x := p.x[i:min(i+n, len(p.x))]
			if d := time.Until(at) - ahead; d > 0 {
				select {
				case <-ctx.Done():
				case <-time.After(d):
				}
			}
			if ctx.Err() != nil {
				return nil
			}
			if err := out.write(pcm(x)); err != nil {
				return err
			}
			l := math.Round(100*math.Pow(min(1, loudness(x)/.2), .75)) / 100
			time.AfterFunc(time.Until(at), func() {
				if ctx.Err() == nil {
					e.send(Event{Ev: "level", Level: l})
				}
			})
			at = at.Add(time.Duration(len(x)) * time.Second / time.Duration(p.rate))
		}
	}
	select {
	case <-ctx.Done():
	case <-time.After(time.Until(at)):
	}
	return nil
}

func pcm(x []float32) []int16 {
	y := make([]int16, len(x))
	for i, v := range x {
		y[i] = int16(32000 * max(-1, min(1, v)))
	}
	return y
}

// sentences cuts a text where one would breathe.
func sentences(s string) []string {
	var out []string
	from := 0
	r := []rune(s)
	for i, c := range r {
		end := i+1 == len(r) || r[i+1] == ' '
		if (strings.ContainsRune(".!?…", c) && end && i-from > 12) || (strings.ContainsRune(";:,", c) && end && i-from > 160) {
			out = append(out, strings.TrimSpace(string(r[from:i+1])))
			from = i + 1
		}
	}
	return append(out, strings.TrimSpace(string(r[from:])))
}

// blip is the sound of «I am listening».
func blip() {
	const r = 22050
	x := make([]float32, r*22/100)
	for i := range x {
		t := float64(i) / r
		f, a := 587.33, math.Sin(math.Pi*min(1, t/.11))
		if t > .1 {
			f, a = 880, math.Sin(math.Pi*min(1, (t-.1)/.12))
		}
		x[i] = float32(.13 * a * math.Sin(2*math.Pi*f*t))
	}
	if out, err := play(r); err == nil {
		_ = out.write(pcm(x))
		time.Sleep(230 * time.Millisecond)
		out.close(false)
	}
}
