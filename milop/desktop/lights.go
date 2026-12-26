package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// The lights of the computer: the board and its fans, the keyboard, the mouse. Each maker has its own language and
// here are the ones that are known for certain, each for exactly its device. Nothing is ever written in the memory
// that a device keeps for when it starts, except where it has no other way.

// port is a HID device that is open.
type port interface {
	write(b []byte) error                      // an output report
	read(wait time.Duration) ([]byte, error)   // an input report
	feature(id byte, size int) ([]byte, error) // reads a feature report
	setFeature(b []byte) error                 // writes one
	close()
}

// lamp is a device with lights, and how it is told to turn them off or on.
type lamp struct {
	name        string // for the file and for the log
	of          string // what it is, to say it
	vid, pid    uint16
	page, usage uint16
	out, feat   int // the sizes of its reports: with them it is told from its other faces
	set         func(p port, on bool, had int) (was int, err error)
	asks        bool // it is left alone until its owner says yes
}

var lamps = []lamp{
	{"placa", "de la placa", 0x0b05, 0x19af, 0xff72, 0xa1, 65, 0, asusBoard, false},
	{"raton", "del ratón", 0x258a, 0x1007, 0xff00, 1, 0, 59, smallMouse, false},
	{"teclado", "del teclado", 0x04b4, 0x1007, 0xff1c, 0x92, 64, 0, smallKeyboard, false},
	// Nobody has tried it with Milop, and there is a report of a keyboard of the same family broken by a bad packet.
	{"portatil", "del teclado", 0x1462, 0x1603, 0x00ff, 1, 64, 64, msiKeyboard, true},
}

// allowed are the lamps that Milop may touch in this computer. The yes is an empty file in its folder, "luz-portatil",
// and it is only for this computer.
func allowed() []lamp {
	var l []lamp
	for _, x := range lamps {
		if x.asks {
			if _, err := os.Stat(filepath.Join(nightDir, "luz-"+x.name)); err != nil {
				continue
			}
		}
		l = append(l, x)
	}
	return l
}

func pad(size int, b ...byte) []byte { return append(b, make([]byte, size-len(b))...) }

// asusBoard: the effect of each of the four channels of an ASUS board. 0 is off; 5, its rainbow, is what it has when
// nobody has chosen anything, and what there was cannot be asked. Without the order that saves it, it is forgotten
// when the computer is turned off.
func asusBoard(p port, on bool, _ int) (int, error) {
	mode := byte(0)
	if on {
		mode = 5
	}
	for channel := range byte(4) {
		if err := p.write(pad(65, 0xec, 0x35, channel, 0, 0, mode)); err != nil {
			return 0, err
		}
	}
	return 0, nil
}

// smallMouse: all its settings come and go in one report. Only the byte of the light is changed, and only when it is
// one of the two that are known.
func smallMouse(p port, on bool, _ int) (int, error) {
	const at, shining = 21, 0x21
	b, err := p.feature(4, 59)
	if err != nil {
		return 0, err
	}
	if len(b) != 59 || b[0] != 4 || b[at] != 0 && b[at] != shining {
		return 0, fmt.Errorf("it is not the mouse that is known: %d bytes, % x", len(b), b[:min(len(b), at+1)])
	}
	want := byte(0)
	if on {
		want = shining
	}
	if b[at] == want {
		return 0, nil
	}
	b[at] = want
	return 0, p.setFeature(b)
}

// smallKeyboard: the level of the light, from 0 to 10, is one byte of the same memory where it keeps what each key
// does. That byte is the only one that is written.
func smallKeyboard(p port, on bool, had int) (int, error) {
	const full = 10
	ask := func(order, size, at byte, data ...byte) ([]byte, error) {
		b := pad(64, append([]byte{4, 0, 0, order, size, at, 0, 0}, data...)...)
		sum := 0
		for _, x := range b[3:] {
			sum += int(x)
		}
		b[1], b[2] = byte(sum), byte(sum>>8)
		if err := p.write(b); err != nil {
			return nil, err
		}
		return p.read(2 * time.Second)
	}
	level := func() int {
		r, err := ask(5, 32, 0)
		if err != nil || len(r) < 10 || r[0] != 4 || r[3] != 5 || r[9] > full {
			return -1
		}
		return int(r[9])
	}
	want := byte(0)
	if on {
		if want = full; had > 0 && had < full {
			want = byte(had)
		}
	}
	if _, err := ask(1, 0, 0); err != nil {
		return 0, err
	}
	was := level()
	_, err := ask(6, 1, 1, want)
	if now := level(); err == nil && now >= 0 && now != int(want) {
		err = fmt.Errorf("the level is %d and not %d", now, want)
	}
	if _, end := ask(2, 0, 0); err == nil {
		err = end
	}
	return max(was, 0), err
}

// msiKeyboard: the lights of the keyboard of an MSI laptop. All its keys are chosen, and they get the effect 0, which
// is none; 0xB0 brings back the one it has saved.
func msiKeyboard(p port, on bool, _ int) (int, error) {
	send := func(b ...byte) error {
		if err := p.setFeature(pad(64, b...)); err != nil {
			return err
		}
		_, _ = p.feature(1, 64) // its answer: it is ready for the next
		return nil
	}
	if on {
		return 0, send(2, 0xb0)
	}
	if err := send(2, 1, 0xff, 0xff, 0xff, 0xff); err != nil {
		return 0, err
	}
	return 0, send(2, 2, 0, 0x2c, 1, 0, 0, 15, 1, 1, 0, 0, 0, 0, 100, 0, 0, 0)
}

// ---- all of them ----

// lit is what is kept while they are off: the ones Milop turned off, and how they were.
var lit struct {
	sync.Mutex
	was map[string]int
}

func litFile() string { return filepath.Join(nightDir, "luces") }

func keepLit() {
	if len(lit.was) == 0 {
		_ = os.Remove(litFile())
		return
	}
	raw, _ := json.Marshal(lit.was)
	_ = os.WriteFile(litFile(), raw, 0o600)
}

// lightsLeftOff says that Milop was closed in the dark, and takes up what it knew.
func lightsLeftOff() bool {
	raw, err := os.ReadFile(litFile())
	if err != nil {
		return false
	}
	lit.Lock()
	defer lit.Unlock()
	lit.was = map[string]int{}
	_ = json.Unmarshal(raw, &lit.was)
	return true
}

// found is a lamp that this computer has.
type found struct {
	lamp
	open func() (port, error)
}

func (f found) turn(on bool) error {
	p, err := f.open()
	if err != nil {
		return fmt.Errorf("%s: %w", f.name, err)
	}
	defer p.close()
	lit.Lock()
	had := lit.was[f.name]
	lit.Unlock()
	was, err := f.set(p, on, had)
	if err != nil {
		return fmt.Errorf("%s: %w", f.name, err)
	}
	lit.Lock()
	defer lit.Unlock()
	if on {
		delete(lit.was, f.name)
	} else {
		if lit.was == nil {
			lit.was = map[string]int{}
		}
		lit.was[f.name] = max(was, had) // already off: what was known is still what it had
	}
	keepLit()
	return nil
}

func (f found) off() (func(), string, error) {
	back := func() { report(f.turn(true)) }
	if err := f.turn(false); err != nil {
		report(err)
		return back, "", errors.New("las luces " + f.of + " no responden")
	}
	return back, "luces", nil
}

// lightsOn turns them all on, also the ones that somebody else turned off.
func lightsOn(all []found) {
	var wg sync.WaitGroup
	for _, f := range all {
		wg.Add(1)
		go func() { defer wg.Done(); report(f.turn(true)) }()
	}
	wg.Wait()
}

func asDarkness(all []found) []darkness {
	var l []darkness
	for _, f := range all {
		l = append(l, f)
	}
	return l
}
