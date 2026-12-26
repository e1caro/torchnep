package main

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

// Devices that answer as the real ones do, and break if they are told anything else.

type fakeHID struct {
	t      *testing.T
	kind   string
	sent   []string
	mem    []byte // the memory of the keyboard, the report of the mouse
	reply  []byte
	broken bool
}

func (f *fakeHID) close() {}

func (f *fakeHID) write(b []byte) error {
	if f.broken {
		return errors.New("unplugged")
	}
	f.sent = append(f.sent, fmt.Sprintf("% x", bytes.TrimRight(b, "\x00")))
	switch f.kind {
	case "teclado":
		if len(b) != 64 || b[0] != 4 {
			f.t.Fatalf("not for the keyboard: % x", b)
		}
		sum := 0
		for _, x := range b[3:] {
			sum += int(x)
		}
		if int(b[1])|int(b[2])<<8 != sum {
			f.t.Fatalf("the sum is wrong: % x", b)
		}
		f.reply = make([]byte, 64)
		copy(f.reply, b[:8])
		at, n := int(b[5])|int(b[6])<<8, int(b[4])
		switch b[3] {
		case 5:
			copy(f.reply[8:], f.mem[at:at+n])
		case 6:
			if at != 1 || n != 1 || b[8] > 10 {
				f.t.Fatalf("it writes where the keys are: % x", b)
			}
			copy(f.mem[at:], b[8:8+n])
		}
	case "placa":
		if len(b) != 65 {
			f.t.Fatalf("%d bytes for the board", len(b))
		}
	default:
		f.t.Fatalf("a report for the %s: % x", f.kind, b)
	}
	return nil
}

func (f *fakeHID) read(time.Duration) ([]byte, error) { return f.reply, nil }

func (f *fakeHID) feature(id byte, size int) ([]byte, error) {
	if f.broken {
		return nil, errors.New("unplugged")
	}
	if f.kind == "raton" && (id != 4 || size != 59) || f.kind == "portatil" && (id != 1 || size != 64) {
		f.t.Fatalf("report %d of %d", id, size)
	}
	if f.kind == "raton" {
		return bytes.Clone(f.mem), nil
	}
	return make([]byte, size), nil
}

func (f *fakeHID) setFeature(b []byte) error {
	if f.broken {
		return errors.New("unplugged")
	}
	f.sent = append(f.sent, fmt.Sprintf("% x", bytes.TrimRight(b, "\x00")))
	if f.kind == "raton" {
		f.mem = bytes.Clone(b)
	} else if len(b) != 64 {
		f.t.Fatalf("%d bytes for the laptop", len(b))
	}
	return nil
}

func fakes(t *testing.T) (map[string]*fakeHID, []found) {
	nightDir = t.TempDir()
	lit.was = nil
	devices, all := map[string]*fakeHID{}, []found{}
	for _, l := range lamps {
		f := &fakeHID{t: t, kind: l.name}
		switch l.name {
		case "raton":
			f.mem = make([]byte, 59)
			for i := range f.mem {
				f.mem[i] = byte(i + 100)
			}
			f.mem[0], f.mem[21] = 4, 0x21
		case "teclado":
			f.mem = []byte("\x01\x07 what each key does, and no hand of ours")
		}
		devices[l.name] = f
		all = append(all, found{l, func() (port, error) { return f, nil }})
	}
	return devices, all
}

type fakeScreens struct{ on *atomic.Bool }

func (s fakeScreens) off() (func(), string, error) {
	s.on.Store(false)
	return func() { s.on.Store(true) }, "pantallas", nil
}

func TestLightsOffAndOn(t *testing.T) {
	d, all := fakes(t)
	mouse := bytes.Clone(d["raton"].mem)
	var on, touch atomic.Bool
	on.Store(true)
	all0 := append([]darkness{fakeScreens{&on}}, asDarkness(all)...)
	touched := func(stop func() bool) { waitFor(time.Millisecond, touch.Load, stop) }
	said, err := goDark(all0, touched)
	if err != nil || said != "Pantallas y luces apagadas" || on.Load() || !isDark() {
		t.Fatalf("%q %v, screens %v", said, err, on.Load())
	}
	for name, want := range map[string]string{
		"placa":    "ec 35|ec 35 01|ec 35 02|ec 35 03",
		"portatil": "02 01 ff ff ff ff|02 02 00 2c 01 00 00 0f 01 01 00 00 00 00 64",
		"teclado":  "04 01 00 01|04 25 00 05 20|04 08 00 06 01 01|04 25 00 05 20|04 02 00 02",
	} {
		if got := strings.Join(d[name].sent, "|"); got != want {
			t.Errorf("%s off:\n got %s\nwant %s", name, got, want)
		}
	}
	if d["teclado"].mem[1] != 0 || d["raton"].mem[21] != 0 {
		t.Error("the keyboard or the mouse is still lit")
	}
	if _, err := goDark(all0, touched); err != nil { // asked for twice, it does not forget how they were
		t.Fatal(err)
	}
	for _, f := range d {
		f.sent = nil
	}
	touch.Store(true)
	for i := 0; isDark() && i < 500; i++ {
		time.Sleep(2 * time.Millisecond)
	}
	if isDark() || !on.Load() {
		t.Fatal("somebody touched it and it is still dark")
	}
	if d["teclado"].mem[1] != 7 || string(d["teclado"].mem[2:]) != " what each key does, and no hand of ours" {
		t.Errorf("the keyboard is not as it was: %q", d["teclado"].mem)
	}
	if !bytes.Equal(d["raton"].mem, mouse) {
		t.Errorf("the mouse is not as it was:\n% x\n% x", d["raton"].mem, mouse)
	}
	if got := strings.Join(d["placa"].sent, "|"); got != "ec 35 00 00 00 05|ec 35 01 00 00 05|ec 35 02 00 00 05|ec 35 03 00 00 05" {
		t.Error("the board on: " + got)
	}
	if got := strings.Join(d["portatil"].sent, "|"); got != "02 b0" {
		t.Error("the laptop on: " + got)
	}
	if _, err := os.Stat(litFile()); err == nil {
		t.Error("the file of what was off is still there")
	}
}

// The ones that were off before stay off when somebody touches the computer: it was not Milop.
func TestLightsThatWereOff(t *testing.T) {
	d, all := fakes(t)
	d["teclado"].mem[1], d["raton"].mem[21] = 0, 0
	lightsLeftOff(func() []found { t.Error("it looks for lights when it starts"); return all })
	if said, err := goDark(asDarkness(all), nil); err != nil || said != "Luces apagadas" {
		t.Errorf("%q %v", said, err)
	}
	if raw, _ := os.ReadFile(litFile()); string(raw) != `{"placa":0,"portatil":0}` {
		t.Errorf("kept: %s", raw)
	}
	night.Lock()
	wakeUp()
	night.Unlock()
	if d["teclado"].mem[1] != 0 || d["raton"].mem[21] != 0 {
		t.Error("it has turned on a light that it had not turned off")
	}
}

func TestPanel(t *testing.T) {
	nightDir = t.TempDir()
	at := 60
	p := panel{func() (int, error) { return at, nil }, func(n int) error {
		if raw, _ := os.ReadFile(levelFile()); n == 0 && len(raw) == 0 {
			t.Error("it is lowered before the level is kept")
		}
		at = n
		return nil
	}}
	p.undim()
	if at != 60 {
		t.Error("it moves when it starts")
	}
	p.dim()
	p.dim() // twice, it still knows
	if at != 0 {
		t.Error(at)
	}
	if p.undim(); at != 60 {
		t.Errorf("it comes back at %d", at)
	}
	at = 0 // somebody else lowered it: it never comes back at 0
	p.dim()
	if p.undim(); at != 100 {
		t.Errorf("from 0 it comes back at %d", at)
	}
	at = 0
	if p.light(); at != 100 {
		t.Errorf("asked for, it is at %d", at)
	}
	at = 30
	if p.light(); at != 30 {
		t.Error("it moves a panel that was fine")
	}
}

type lockedScreen struct{}

func (lockedScreen) off() (func(), string, error) { return func() {}, "", partly("está bloqueada") }

// With the lock screen in front it says what it could not do, and what it could is not undone.
func TestLocked(t *testing.T) {
	_, all := fakes(t)
	if said, err := goDark([]darkness{lockedScreen{}}, nil); err != nil || said != "Está bloqueada" || !isDark() {
		t.Errorf("%q %v", said, err)
	}
	if said, err := goDark(append(asDarkness(all), lockedScreen{}), nil); err != nil || said != "Luces apagadas. Está bloqueada" {
		t.Errorf("%q %v", said, err)
	}
	_, _ = goBright(func() bool { return true })
}

// What somebody else turned off comes back too when it is asked for, with all its light.
func TestLightsOnFromNothing(t *testing.T) {
	d, all := fakes(t)
	d["teclado"].mem[1], d["raton"].mem[21] = 0, 0
	if said, _ := goBright(func() bool { lightsOn(all); return len(all) > 0 }); said != "Pantallas y luces encendidas" {
		t.Error(said)
	}
	if d["teclado"].mem[1] != 10 || d["raton"].mem[21] != 0x21 {
		t.Errorf("keyboard %d, mouse %x", d["teclado"].mem[1], d["raton"].mem[21])
	}
	if said, _ := goBright(func() bool { return false }); said != "Pantallas encendidas" {
		t.Error(said)
	}
}

// The keyboard of the laptop is not touched until its owner says yes.
func TestLightsThatAsk(t *testing.T) {
	nightDir = t.TempDir()
	names := func() string {
		s := ""
		for _, l := range allowed() {
			s += l.name + " "
		}
		return s
	}
	if got := names(); got != "placa raton teclado " {
		t.Error(got)
	}
	if err := os.WriteFile(filepath.Join(nightDir, "luz-portatil"), nil, 0o600); err != nil {
		t.Fatal(err)
	}
	if got := names(); got != "placa raton teclado portatil " {
		t.Error(got)
	}
}

func TestLightsAreCareful(t *testing.T) {
	d, all := fakes(t)
	d["raton"].mem[21] = 0x55 // another mouse with the same numbers
	was := bytes.Clone(d["raton"].mem)
	d["placa"].broken = true
	var on atomic.Bool
	said, err := goDark(append([]darkness{fakeScreens{&on}}, asDarkness(all)...), nil)
	if err != nil || !strings.HasPrefix(said, "Pantallas y luces apagadas. ") || !strings.Contains(said, "Las luces de la placa no responden") || !strings.Contains(said, "Las luces del ratón no responden") {
		t.Errorf("%q %v", said, err)
	}
	if !bytes.Equal(d["raton"].mem, was) || len(d["raton"].sent) > 0 {
		t.Error("it has written in a mouse that it does not know")
	}
	// Closed in the dark: when it starts again it knows how they were.
	lit.was = nil
	d["placa"].broken = false
	for _, f := range d {
		f.sent = nil
	}
	lightsLeftOff(func() []found { return all })
	if d["teclado"].mem[1] != 7 {
		t.Errorf("the keyboard comes back at %d", d["teclado"].mem[1])
	}
	if len(d["placa"].sent) > 0 || len(d["portatil"].sent) != 1 {
		t.Error("it turns on what it had not turned off")
	}
	_, _ = goBright(func() bool { return true })
	// Nothing obeys: it says so, and it is not dark.
	for _, f := range d {
		f.broken = true
	}
	if said, err := goDark(asDarkness(all), nil); err == nil || isDark() {
		t.Errorf("%q", said)
	}
}
