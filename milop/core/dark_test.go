package core

import (
	"context"
	"errors"
	"strings"
	"sync"
	"testing"
)

// The screens and the lights of all the computers go off with one order, from any device.
func TestScreensOff(t *testing.T) {
	a, b, c := newTestNode(t, "Torre", "pc"), newTestNode(t, "Portátil", "pc"), newTestNode(t, "Móvil", "movil")
	pair(t, a, b)
	pair(t, a, c)
	for _, x := range []*Node{b, c, b} {
		if err := a.SyncWith(context.Background(), x.ID); err != nil {
			t.Fatal(err)
		}
	}
	for _, x := range []*Node{b, c} {
		for _, y := range []*Node{a, b, c} {
			if x != y {
				x.peer(y.ID).good = y.loopback()
			}
		}
	}
	var mu sync.Mutex
	did := map[string]string{}
	broken := ""
	for _, n := range []*Node{a, b, c} {
		n.opt.Platform.Control = func(action string, _ Doc) (string, error) {
			mu.Lock()
			defer mu.Unlock()
			if n.Name() == broken {
				return "", errors.New("la pantalla no responde")
			}
			did[n.Name()] += action + " "
			return map[string]string{"dark": "Pantallas y luces apagadas", "bright": "Pantallas y luces encendidas"}[action], nil
		}
	}
	for _, x := range []struct {
		from       *Node
		said, want string
		torre, por string
	}{
		{c, "Apaga las pantallas", "Portátil y Torre: pantallas y luces apagadas.", "dark ", "dark "},
		{c, "enciende las pantallas y las luces", "Portátil y Torre: pantallas y luces encendidas.", "bright ", "bright "},
		{c, "Apaga todas las pantallas y las luces de los ordenadores", "Portátil y Torre: pantallas y luces apagadas.", "dark ", "dark "},
		{c, "apaga las luces del PC", "Portátil y Torre: pantallas y luces apagadas.", "dark ", "dark "},
		{c, "apaga la pantalla", "Portátil y Torre: pantallas y luces apagadas.", "dark ", "dark "},
		{c, "¿Puedes apagar la pantalla del portátil?", "Portátil: pantallas y luces apagadas.", "", "dark "},
		{c, "enciende los monitores de la torre", "Torre: pantallas y luces encendidas.", "bright ", ""},
		{a, "apaga la pantalla", "Torre: pantallas y luces apagadas.", "dark ", ""},
		{a, "apaga las dos pantallas", "Portátil y Torre: pantallas y luces apagadas.", "dark ", "dark "},
	} {
		clear(did)
		r, err := x.from.Ask(context.Background(), x.said, false)
		if err != nil {
			t.Fatalf("%s: %v", x.said, err)
		}
		if got := r.Str("text"); got != x.want || did["Torre"] != x.torre || did["Portátil"] != x.por || did["Móvil"] != "" {
			t.Errorf("%s: %q, and they did %v", x.said, got, did)
		}
	}
	if s, err := c.Control(context.Background(), Every, "dark", Doc{}); err != nil || !strings.HasPrefix(s, "Portátil y Torre") {
		t.Errorf("the button: %q %v", s, err)
	}
	if _, err := c.Control(context.Background(), Every, "shutdown", Doc{}); err == nil {
		t.Error("all of them can be turned off at once")
	}
	broken = "Torre"
	if s, err := c.Control(context.Background(), Every, "dark", Doc{}); err != nil || s != "Portátil: pantallas y luces apagadas. La pantalla no responde (Torre)." {
		t.Errorf("with one that cannot: %q %v", s, err)
	}
	broken = ""
	b.Close()
	if s, err := c.Control(context.Background(), Every, "dark", Doc{}); err != nil || !strings.Contains(s, "antallas y luces apagadas") || strings.Contains(s, "Portátil y") {
		t.Errorf("with one that is away: %q %v", s, err)
	}
	// The lights of the house are not those of the computers.
	clear(did)
	for _, s := range []string{"apaga las luces", "apaga la luz del salón", "enciende la luz de la cocina", "apaga la pantalla de la tele"} {
		_, _ = c.Ask(context.Background(), s, false)
	}
	if len(did) > 0 {
		t.Errorf("the lights of the house: %v", did)
	}
}
