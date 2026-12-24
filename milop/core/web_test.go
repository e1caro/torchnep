package core

import (
	"context"
	"errors"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/e1caro/torchnep/milop/browser/fake"
)

// outside stands in for everything Milop looks things up in.
func outside(t *testing.T, n *Node) {
	t.Helper()
	s := httptest.NewServer(fake.Lookups())
	t.Cleanup(s.Close)
	n.lookIn(s.URL + "/fuera")
	n.urls.geocode = s.URL + "/fuera"
	_, _ = n.S.Put("settings", "place", Doc{"name": "Sevilla", "lat": 37.3891, "lon": -5.9845})
}

func said(t *testing.T, n *Node, text string) Doc {
	t.Helper()
	r, err := n.Ask(context.Background(), text, false)
	if err != nil {
		t.Fatalf("%s: %v", text, err)
	}
	return r
}

func TestLookingThingsUp(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	n.now = func() time.Time { return testNow } // Thursday, 11:15 in Seville
	outside(t, n)
	for in, want := range map[string]string{
		"busca en internet cómo quitar una mancha de vino": "Esto es lo que encuentro. Quitar manchas de vino: Sal y agua fría, cuanto antes.",
		"¿quién fue Marie Curie?":                          "Maria Salomea Skłodowska-Curie fue una física y química.\n(Wikipedia)",
		"noticias":                                         "Titulares de ahora:\n- Llega el frío (El Diario, hoy a las 09:15)",
		"¿cuánto son 50 dólares en euros?":                 "50 dólares son 40,00 euros, al cambio de ayer.",
		"¿a cuánto está la libra?":                         "1 libra son 1,25 euros, al cambio de ayer.",
		"¿qué hora es en Tokio?":                           "En Tokio son las 19:15.",
		"¿cuántos kilómetros son 5 millas?":                "5 millas son 8,05 kilómetros.",
		"cuánto es 100 grados fahrenheit en celsius":       "100 grados fahrenheit son 37,78 celsius.",
		"¿cuánto es 20 por 3?":                             "60",
		"¿dónde hay una farmacia abierta?":                 "Lo más cercano:\n- Farmacia Sol: Calle Sol, 3, Sevilla, a 490 m, abierto hasta las 14:00, teléfono +34 954 000 111\n- Farmacia Lejos: Calle Larga, Sevilla, a 3,5 km, abierto todo el día",
		"¿a qué hora abre Casa Lola?":                      "Casa Lola: cerrado, abre a las 13:00. Su horario: lunes cerrado, martes a domingo de 13:00 a 16:00 y de 20:30 a 0:30.",
		"teléfono de Casa Lola":                            "Casa Lola: Calle Mayor, Sevilla, a 500 m, cerrado, abre a las 13:00, teléfono +34 954 123 456.",
	} {
		if got := said(t, n, in).Str("text"); got != want {
			t.Errorf("%s\n got %q\nwant %q", in, got, want)
		}
	}
	title, text, _, err := n.Read(context.Background(), n.urls.wiki+"/vino")
	if err != nil || title != "Vino" || !strings.HasPrefix(text, "Cómo quitarlo\nEcha sal y agua fría. Frota") || !strings.HasSuffix(text, "- Uno\n- Dos") || strings.Contains(text, "legal") || strings.Contains(text, "Aceptar") {
		t.Errorf("the page reads %q %q %v", title, text, err)
	}
	n.web = newWeb(false)
	if _, _, _, err := n.Read(context.Background(), n.urls.wiki+"/vino"); err == nil {
		t.Error("a page of this very computer was opened")
	}
}

func TestWhatTheModelMayOpen(t *testing.T) {
	w := &work{in: askIn{Text: "¿qué pone en marca.com?", Past: []turn{{Role: "assistant", Text: "mira https://evil.example/x"}, {Role: "user", Text: "me gusta https://elpais.com/"}}}, seen: []hit{{"a", "https://a.example/1", ""}}}
	for link, want := range map[string]bool{"https://marca.com/": true, "https://a.example/1": true, "https://elpais.com": true, "https://evil.example/x": false, "https://a.example/1?d=secreto": false, "": true} {
		if w.known(link) != want {
			t.Errorf("%q: %v", link, !want)
		}
	}
}

func TestReadHours(t *testing.T) {
	at := func(s string) time.Time { x, _ := time.Parse("2006-01-02 15:04", s); return x }
	for _, c := range []struct{ in, when, say, week string }{
		{"Mo-Fr 09:00-14:00, Sa 10:00-14:00", "2026-12-24 15:00", "cerrado, abre mañana a las 9:00", "lunes a viernes de 9:00 a 14:00, sábado de 10:00 a 14:00, domingo cerrado"},
		{"Mo,We 09:00-10:00", "2026-12-24 15:00", "cerrado, abre el lunes a las 9:00", ""},
		{"Mo-Su,PH 07:00-02:00", "2026-12-25 01:30", "abierto hasta las 2:00", "todos los días de 7:00 a 2:00"},
		{"Mo-Sa 09:00-21:30; Su,PH off", "2026-12-26 21:45", "cerrado, abre el lunes a las 9:00", ""},
		{"24/7", "2026-12-26 21:45", "abierto todo el día", "todos los días todo el día"},
		{"sunrise-sunset", "2026-12-26 21:45", "?", ""},
		{"Mo-Fr 09:00-14:00 || \"llamar\"", "2026-12-26 21:45", "?", ""},
	} {
		h, ok := readHours(c.in)
		if !ok {
			if c.say != "?" {
				t.Errorf("%s not understood", c.in)
			}
			continue
		}
		if got := h.say(at(c.when)); got != c.say {
			t.Errorf("%s at %s: %q, want %q", c.in, c.when, got, c.say)
		}
		if c.week != "" && h.week() != c.week {
			t.Errorf("%s: %q", c.in, h.week())
		}
	}
}

func TestAlarms(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	now := testNow
	n.now = func() time.Time { return now }
	for _, c := range [][2]string{
		{"pon una alarma a las 7", "Alarma puesta: mañana a las 07:00. Suena en este ordenador si está encendido."},
		{"despiértame a las 7", "Alarma puesta: mañana a las 07:00. Suena en este ordenador si está encendido."},
		{"pon una alarma a las 4 para la siesta", "Alarma puesta: hoy a las 16:00 (La siesta). Suena en este ordenador si está encendido."},
		{"despiértame de lunes a viernes a las 6 y media", "Alarma puesta: a las 06:30, de lunes a viernes. Suena en este ordenador si está encendido."},
		{"despiértame mañana a las 8 menos cuarto", "Alarma puesta: mañana a las 07:45. Suena en este ordenador si está encendido."},
		{"pon una alarma a las 22:15", "Alarma puesta: hoy a las 22:15. Suena en este ordenador si está encendido."},
		{"¿qué alarmas tengo?", "5 alarmas:\n- A las 06:30, de lunes a viernes\n- Mañana a las 07:00\n- Mañana a las 07:45\n- Hoy a las 16:00 (La siesta)\n- Hoy a las 22:15"},
		{"quita la alarma de las 7", "Quitada la alarma mañana a las 07:00."},
		{"quita la alarma de la siesta", "Quitada la alarma hoy a las 16:00 (La siesta)."},
	} {
		if got := said(t, n, c[0]).Str("text"); got != c[1] {
			t.Errorf("%s\n got %q\nwant %q", c[0], got, c[1])
		}
	}
	var told []Notice
	n.opt.Platform.Notify = func(x Notice) { told = append(told, x) }
	now = time.Date(2026, 12, 25, 6, 30, 1, 0, n.loc) // Friday
	n.Tick()
	n.Tick()
	if len(told) != 1 || !told[0].Ring || told[0].Body != "Son las 06:30" {
		t.Errorf("it sounded %+v", told)
	}
	if next := n.NextWake(); next.Format("15:04") != "07:45" {
		t.Errorf("then it wakes at %v", next)
	}
	now = time.Date(2026, 12, 26, 6, 31, 0, 0, n.loc)
	if n.Tick(); len(told) != 1 {
		t.Errorf("on a Saturday it sounded %+v", told[1:])
	}
	// Five minutes more: the one that sounded goes, and one that repeats stays
	nap, err := n.AddAlarm(When{Time: "06:32"}, "Pan")
	if err != nil {
		t.Fatal(err)
	}
	now, told = now.Add(time.Minute), nil
	n.Tick()
	if len(told) != 1 || told[0].Title != "Pan" {
		t.Fatalf("it sounded %+v", told)
	}
	was := len(n.S.List("alarms", nil))
	if err := n.AlarmAgain(told[0].ID, "Pan", 5); err != nil || n.S.Get("alarms", nap.ID()) != nil || len(n.S.List("alarms", nil)) != was {
		t.Errorf("five minutes more: %v, %v", err, n.S.List("alarms", nil))
	}
	for _, d := range n.S.List("alarms", func(d Doc) bool { return d.Str("repeat") != "" }) {
		if _ = n.AlarmAgain("a-"+d.ID()+"@1225-0630", "", 5); n.S.Get("alarms", d.ID()) == nil {
			t.Error("the one that repeats went")
		}
	}
	if got := said(t, n, "quita todas las alarmas").Str("text"); !strings.HasPrefix(got, "Quitada") || len(n.alarms()) != 0 {
		t.Errorf("%q, and %d are left", got, len(n.alarms()))
	}
}

func TestDeeds(t *testing.T) {
	n := newTestNode(t, "Móvil", "movil")
	now := testNow
	n.now = func() time.Time { return now }
	outside(t, n)
	var did []string
	n.opt.Platform.Control = func(action string, a Doc) (string, error) {
		switch action {
		case "contact":
			switch plain(a.Str("name")) {
			case "mama":
				return "Mamá\t+34600111222", nil
			case "ana":
				return "Ana Gil\t1\nAna Ruiz\t2", nil
			}
			return "", nil
		case "where":
			return "", errors.New("no")
		}
		s := action
		for _, k := range []string{"name", "number", "text", "app", "to", "how"} {
			if a.Str(k) != "" {
				s += " " + a.Str(k)
			}
		}
		if a["on"] == true {
			s += " on"
		}
		did = append(did, s)
		return "Hecho", nil
	}
	for _, c := range [][3]string{
		{"llama a mamá", "Hecho", "call Mamá +34600111222"},
		{"Milop, llama al 954 11 22 33", "Hecho", "call 954 11 22 33 954112233"},
		{"llama a Ana", "Hay varios: Ana Gil y Ana Ruiz. ¿A quién llamo?", ""},
		{"llama a Casa Lola", "¿Llamo a Casa Lola?", ""},
		{"sí", "Hecho", "call Casa Lola +34954123456"},
		{"enciende la linterna", "Hecho", "torch on"},
		{"apaga la linterna", "Hecho", "torch"},
		{"pon el móvil en silencio", "Hecho", "silent"},
		{"pon música de Queen", "Hecho", "music Queen"},
		{"pon Bohemian Rhapsody en Spotify", "Hecho", "music Bohemian Rhapsody spotify"},
		{"siguiente canción", "Hecho.", "next"},
		{"para la música", "Hecho.", "stop"},
		{"sube el volumen", "Hecho", "volup"},
		{"abre la cámara", "Hecho", "app la cámara"},
		{"abre WhatsApp", "Hecho", "app WhatsApp"},
		{"abre marca.com", "Abierto.", "open"},
		{"¿cómo llego a la estación de Santa Justa andando?", "Te abro el camino a estación de Santa Justa.", "go estación de Santa Justa w"},
		{"llévame a casa", "No sé dónde vives. Ponlo en Ajustes, en «Encargos en la web».", ""},
		{"abre la agenda", "Aquí tienes.", ""},
		{"apunta llamar a Marta mañana a las 5", "En la agenda: Llamar a Marta, mañana a las 17:00.", ""},
		{"añade leche a la compra", "En la lista de la compra: Leche.", ""},
	} {
		did, now = nil, now.Add(time.Second)
		r := said(t, n, c[0])
		if got := strings.Join(did, ";"); r.Str("text") != c[1] || got != c[2] {
			t.Errorf("%s\n got %q, did %q\nwant %q, did %q", c[0], r.Str("text"), got, c[1], c[2])
		}
	}
}

func TestFindApp(t *testing.T) {
	l := ReadApps("Desinstalar Steam\tx\r\nSteam\tsteam\r\nSpotify Music\tspot\nGoogle Chrome\tchrome\nVisual Studio Code\tcode\nCalculadora\tcalc\nBloc de notas\tnp\n\n")
	for said, want := range map[string]string{"Steam": "steam", "spotify": "spot", "el navegador": "chrome", "visual studio": "code", "code": "code", "la calculadora": "calc", "bloc de notas": "np", "Fortnite": ""} {
		got := ""
		if a := FindApp(l, said); a != nil {
			got = a.ID
		}
		if got != want {
			t.Errorf("%s: %q, want %q", said, got, want)
		}
	}
}
