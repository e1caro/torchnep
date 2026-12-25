package voice

import (
	"context"
	"math"
	"os"
	"testing"
	"time"

	"github.com/e1caro/torchnep/milop/core"
)

// sound is a hum as loud as v, in the form the microphone of the phone gives it.
func sound(seconds, v float64) []byte {
	b := make([]byte, 0, int(seconds*rate)*2)
	for i := range int(seconds * rate) {
		x := int16(v * 32767 * math.Sin(float64(i)/5))
		b = append(b, byte(x), byte(x>>8))
	}
	return b
}

func TestTake(t *testing.T) {
	quiet := 0
	n := func(says string) (*Pocket, *int) { // the voice is what is loud, until .65 s without it
		wrote := 0
		quiet = 0
		on := false
		return &Pocket{take: &take{hears: func(x []float32) bool {
			if loudness(x) > .1 {
				on, quiet = true, 0
			} else if quiet += len(x); quiet > rate*65/100 {
				on = false
			}
			return on
		}, write: func(x []float32) string { wrote++; time.Sleep(time.Millisecond); return says }}}, &wrote
	}
	// put gives it a tenth of a second at a time, as the phone does, and tells how it ended and after how much.
	put := func(p *Pocket, l ...[]byte) (core.Doc, float64) {
		var d core.Doc
		secs := 0.
		for _, b := range l {
			for len(b) > 0 {
				k := min(len(b), 3200)
				var err error
				if d, err = p.Hear(b[:k]); err != nil {
					t.Fatal(err)
				}
				b = b[k:]
				if secs += .1; d.Bool("done") {
					return d, secs
				}
			}
		}
		return d, secs
	}

	p, wrote := n("apunta leche")
	d, secs := put(p, sound(1, .001), sound(2, .5), sound(3, .001))
	if !d.Bool("done") || d.Str("text") != "apunta leche" || d.Bool("deaf") || secs < 3.5 || secs > 4 {
		t.Fatalf("something said: %v after %.1f s", d, secs)
	}
	if *wrote < 2 || *wrote > 6 {
		t.Fatalf("written down %d times", *wrote)
	}
	p.Shut()
	if _, err := p.Hear(sound(.1, 0)); err == nil {
		t.Fatal("it is not listening any more")
	}
	p, _ = n("x")
	if d, secs = put(p, sound(20, .001)); !d.Bool("done") || d.Str("text") != "" || d.Bool("deaf") || secs > 8.3 {
		t.Fatalf("nobody speaks: %v after %.1f s", d, secs)
	}
	p, _ = n("x")
	if d, secs = put(p, sound(20, 0)); !d.Bool("deaf") || secs > 2.3 {
		t.Fatalf("a microphone that is off: %v after %.1f s", d, secs)
	}
	p, _ = n("") // a bang on the door
	if d, _ = put(p, sound(.3, .5), sound(3, .001)); d.Bool("done") {
		t.Fatalf("noise is not an order: %v", d)
	}
	p, _ = n("no para")
	if d, secs = put(p, sound(60, .5)); !d.Bool("done") || secs > 26 {
		t.Fatalf("somebody who does not stop: %v after %.1f s", d, secs)
	}
}

func TestPocket(t *testing.T) {
	dir := t.TempDir()
	told := 0
	p := NewPocket(PocketOptions{Dir: dir, Lib: t.TempDir(), Tell: func(core.Doc) { told++ }})
	if i := p.Info(); i.Bool("can") || i.Bool("ready") || i["sizes"].(core.Doc)[pocketKind].(int64) < 100e6 {
		t.Fatalf("without its libraries: %v", i)
	}
	if p.Do(context.Background(), core.Doc{"do": "install"}) == nil || p.Open() == nil {
		t.Fatal("it cannot be used here")
	}
	if err := p.Do(context.Background(), core.Doc{"do": "android"}); err != nil || told == 0 {
		t.Fatal(err, told)
	}
	if i := NewPocket(PocketOptions{Dir: dir}).Info(); !i.Bool("android") {
		t.Fatalf("what was chosen is kept: %v", i)
	}
}

// With MILOP_VOZ, a folder with the libraries and what is downloaded, and MILOP_DICHO, something said: for real.
func TestPocketForReal(t *testing.T) {
	dir, said := os.Getenv("MILOP_VOZ"), os.Getenv("MILOP_DICHO")
	if dir == "" || said == "" {
		t.Skip("no voice here")
	}
	raw, err := os.ReadFile(said)
	if err != nil {
		t.Fatal(err)
	}
	p := NewPocket(PocketOptions{Dir: dir, Lib: dir + "/motor"})
	for range 2 { // the second time after its memory went
		if err := p.Open(); err != nil {
			t.Fatal(err)
		}
		at := time.Now()
		var d core.Doc
		for b := append(raw, sound(2, .001)...); len(b) > 0 && !d.Bool("done"); b = b[min(len(b), 3200):] {
			if d, err = p.Hear(b[:min(len(b), 3200)]); err != nil {
				t.Fatal(err)
			}
		}
		t.Logf("%v in %v", d, time.Since(at))
		if !d.Bool("done") || d.Str("text") == "" {
			t.Fatal("it has not understood")
		}
		p.Shut()
		p.rest()
	}
}
