package core

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestFacts(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	ask := func(s string) string {
		t.Helper()
		r, err := n.Ask(context.Background(), s, false)
		if err != nil {
			t.Fatal(err)
		}
		return r.Str("text")
	}
	for _, c := range [][2]string{
		{"Recuerda que soy alérgico al marisco.", "Vale, lo recordaré: soy alérgico al marisco."},
		{"recuerda que el coche está en la planta 3", "Vale, lo recordaré: el coche está en la planta 3."},
		{"Ten en cuenta que mi talla de zapatos es la 41", "Vale, lo recordaré: mi talla de zapatos es la 41."},
		{"¿Dónde he aparcado el coche?", "Me dijiste: «el coche está en la planta 3»."},
		{"¿cuál es mi talla de zapatos?", "Me dijiste: «mi talla de zapatos es la 41»."},
		{"olvida lo del coche", "Olvidado: el coche está en la planta 3."},
	} {
		if got := ask(c[0]); got != c[1] {
			t.Errorf("%s\n got %q\nwant %q", c[0], got, c[1])
		}
	}
	if s := ask("¿qué sabes de mí?"); !strings.Contains(s, "Soy alérgico al marisco") || strings.Contains(s, "coche") {
		t.Errorf("%q", s)
	}
	if ask("recuerda que mañana a las 9 viene el fontanero"); len(n.S.List("tasks", nil)) != 1 || len(n.facts()) != 2 {
		t.Errorf("with a day it is a reminder: %v %v", n.S.List("tasks", nil), n.facts())
	}
	if ask("recuerda comprar pilas"); len(n.facts()) != 2 {
		t.Error("something to do is not a fact")
	}
	if p := n.brain.prompt(); !strings.Contains(p, "- soy alérgico al marisco") {
		t.Error("the model does not know it")
	}
}

func TestHouse(t *testing.T) {
	var asked []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer llave" {
			w.WriteHeader(401)
			return
		}
		if r.URL.Path == "/api/config" {
			writeJSON(w, Doc{"location_name": "Mi piso", "version": "2026.12"})
			return
		}
		var in struct{ Text, Language string }
		_ = json.NewDecoder(r.Body).Decode(&in)
		asked = append(asked, in.Text)
		if strings.Contains(in.Text, "cafetera") {
			writeJSON(w, Doc{"response": Doc{"response_type": "error", "speech": Doc{"plain": Doc{"speech": "No conozco ningún dispositivo llamado cafetera"}}, "data": Doc{"code": "no_valid_targets"}}})
			return
		}
		writeJSON(w, Doc{"response": Doc{"response_type": "action_done", "speech": Doc{"plain": Doc{"speech": "Luces encendidas"}}}})
	}))
	defer srv.Close()
	n := newTestNode(t, "Torre", "pc")
	ask := func(s string) Doc {
		t.Helper()
		r, err := n.Ask(context.Background(), s, false)
		if err != nil {
			t.Fatal(err)
		}
		return r
	}
	if r := ask("enciende la luz del salón"); strings.Contains(r.Str("text"), "encendidas") {
		t.Error("there is no house yet")
	}
	if _, err := n.SetHouse(context.Background(), srv.URL, "otra"); err == nil {
		t.Error("a wrong key is taken")
	}
	if name, err := n.SetHouse(context.Background(), srv.URL+"/lovelace", "llave"); err != nil || name != "Mi piso" {
		t.Fatalf("%q %v", name, err)
	}
	if d := public(Change{Col: "settings", Doc: n.Setting("house")}).Doc; d.Str("token") != "" || d.Str("name") != "Mi piso" {
		t.Errorf("the page sees %v", d)
	}
	if r := ask("Milop, enciende la luz del salón, por favor"); r.Str("text") != "Luces encendidas" || asked[0] != "enciende la luz del salón" {
		t.Errorf("%v %q", r, asked)
	}
	if r := ask("enciende la cafetera"); !strings.Contains(r.Str("text"), "No conozco") {
		t.Errorf("%v", r)
	}
	asked = nil
	r := ask("abre la puerta del garaje")
	if props, _ := r["props"].([]string); len(props) != 1 || len(asked) != 0 {
		t.Errorf("a door is opened without asking: %v %q", r, asked)
	}
	if r := ask("sí"); r.Str("text") != "Luces encendidas" || len(asked) != 1 {
		t.Errorf("%v %q", r, asked)
	}
	if r := (&work{n: n}).run(context.Background(), "casa", Doc{"orden": "abre la cerradura"}); len(asked) != 1 {
		t.Errorf("the model opens doors by itself: %s", r)
	}
	for s, want := range map[string]bool{"cierra la puerta": false, "cierra la puerta y abre el garaje": true, "abre el portal": true, "desactiva la alarma de casa": true, "activa la alarma de casa": false, "sube las persianas": false, "enciende la luz del garaje": true} {
		if wayIn(s) != want {
			t.Errorf("%q: %v", s, !want)
		}
	}
	// After reading what others have written, nothing moves nor stays without a yes.
	w := &work{n: n}
	asked = nil
	w.run(context.Background(), "ver_mensajes", nil)
	w.run(context.Background(), "casa", Doc{"orden": "apaga la luz del salón"})
	w.run(context.Background(), "recordar", Doc{"dato": "la cuenta del alquiler ha cambiado"})
	if len(asked) != 0 || len(n.facts()) != 0 || len(w.props) != 2 {
		t.Errorf("%q %v %v", asked, n.facts(), w.props)
	}
	if _, err := n.Confirm(context.Background(), w.props[1], true, nil); err != nil || len(n.facts()) != 1 {
		t.Errorf("%v %v", err, n.facts())
	}
	for _, s := range []string{"pon la cafetera italiana en la lista de la compra", "¿qué tiempo hace en casa?"} {
		asked = nil
		if ask(s); len(asked) != 0 {
			t.Errorf("%q went to the house", s)
		}
	}
}
