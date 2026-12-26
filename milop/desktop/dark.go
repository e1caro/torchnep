package main

import (
	"errors"
	"log"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
)

// The screens and the lights of this computer, off until somebody asks for them or touches it. The computer goes on
// working in the meantime.

// darkness is what turns something off and gives back how to leave it as it was.
type darkness interface {
	off() (back func(), what string, err error)
}

var nightDir string // where the level of the panel is kept meanwhile

// partly is what was done only in part, as it is told.
type partly string

func (p partly) Error() string { return string(p) }

var night struct {
	sync.Mutex
	on    bool
	turn  int // so that the watch of one night does not end the next
	backs []func()
}

func isDark() bool {
	night.Lock()
	defer night.Unlock()
	return night.on
}

// goDark turns it all off at once. touched comes back when somebody has touched the computer.
func goDark(all []darkness, touched func(stop func() bool)) (string, error) {
	night.Lock()
	defer night.Unlock()
	again := night.on
	night.backs = nil // asked for twice, it is done twice, and undone once
	var did, wrong []string
	half := false
	type one struct {
		back func()
		what string
		err  error
	}
	res := make([]one, len(all))
	var wg sync.WaitGroup
	for i, d := range all {
		wg.Add(1)
		go func() {
			defer wg.Done()
			res[i].back, res[i].what, res[i].err = d.off()
		}()
	}
	wg.Wait()
	for _, r := range res {
		if r.back != nil {
			night.backs = append(night.backs, r.back)
		}
		if r.err != nil {
			wrong = append(wrong, capital(r.err.Error()))
			var p partly
			half = half || errors.As(r.err, &p)
		} else if r.what != "" && !slices.Contains(did, r.what) {
			did = append(did, r.what)
		}
	}
	if len(did) == 0 && !again && !half {
		wakeUp()
		if len(wrong) == 0 {
			return "", errors.New("este ordenador no me deja apagar la pantalla")
		}
		return "", errors.New(strings.Join(wrong, ". "))
	}
	night.on = true
	night.turn++
	turn := night.turn
	if touched != nil {
		go func() {
			mine := func() bool { night.Lock(); defer night.Unlock(); return !night.on || night.turn != turn }
			touched(mine)
			night.Lock()
			defer night.Unlock()
			if night.on && night.turn == turn {
				log.Println("dark: somebody is here")
				wakeUp()
			}
		}()
	}
	if len(did) > 0 {
		wrong = append([]string{capital(strings.Join(did, " y ")) + " apagadas"}, wrong...)
	}
	return strings.Join(wrong, ". "), nil
}

// goBright turns it all on, also what was not turned off by Milop. all says whether there are lights that obey.
func goBright(all func() bool) (string, error) {
	night.Lock()
	defer night.Unlock()
	wakeUp()
	if all() {
		return "Pantallas y luces encendidas", nil
	}
	return "Pantallas encendidas", nil
}

// wakeUp leaves everything as it was. The lock is held.
func wakeUp() {
	for i := len(night.backs) - 1; i >= 0; i-- {
		night.backs[i]()
	}
	night.backs, night.on = nil, false
}

func report(err error) {
	if err != nil {
		log.Println("dark:", err)
	}
}

// morning leaves the computer as it was, were Milop closed in the dark.
func morning() {
	undim()
	lightsLeftOff(lights)
}

func capital(s string) string {
	if s == "" {
		return s
	}
	r := []rune(s)
	return strings.ToUpper(string(r[:1])) + string(r[1:])
}

// waitFor looks every so often until it is so, or until stop says that nobody cares any more.
func waitFor(every time.Duration, so func() bool, stop func() bool) {
	for !stop() && !so() {
		time.Sleep(every)
	}
}

// ---- the light of the panel of a laptop ----

// panel is the light of the screen of a laptop, from 0 to 100. The level it had is kept in a file before it is
// lowered: were Milop closed in the dark, it gives it back when it starts again. It never gives back a 0.
type panel struct {
	level func() (int, error)
	set   func(int) error
}

func levelFile() string { return filepath.Join(nightDir, "brillo") }

func (p panel) dim() {
	had, err := p.level()
	if err != nil {
		return // a screen of its own, with no panel that can be dimmed
	}
	if had <= 0 {
		if _, err := os.Stat(levelFile()); err == nil {
			return // it is already kept
		}
		had = 100
	}
	if err := os.WriteFile(levelFile(), []byte(strconv.Itoa(had)), 0o600); err != nil {
		report(err)
		return
	}
	report(p.set(0))
}

func (p panel) undim() {
	raw, err := os.ReadFile(levelFile())
	if err != nil {
		return
	}
	n, err := strconv.Atoi(strings.TrimSpace(string(raw)))
	if err != nil || n <= 0 || n > 100 {
		n = 100
	}
	if err := p.set(n); err != nil {
		report(err)
		return
	}
	_ = os.Remove(levelFile())
}

// light is for when somebody asks for the screens and the panel is at 0, whoever left it so.
func (p panel) light() {
	if n, err := p.level(); err == nil && n == 0 {
		report(p.set(100))
	}
}
