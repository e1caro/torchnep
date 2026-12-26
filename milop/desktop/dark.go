package main

import (
	"errors"
	"log"
	"slices"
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
		} else if r.what != "" && !slices.Contains(did, r.what) {
			did = append(did, r.what)
		}
	}
	if len(did) == 0 && !again {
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
	text := capital(strings.Join(did, " y ")) + " apagadas"
	if len(wrong) > 0 {
		text += ". " + strings.Join(wrong, ". ")
	}
	return text, nil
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
	if lightsLeftOff() {
		lightsOn(lights())
	}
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
