package core

import (
	"testing"
	"time"
)

func madrid(t *testing.T) *time.Location {
	t.Helper()
	l, err := time.LoadLocation("Europe/Madrid")
	if err != nil {
		t.Fatal(err)
	}
	return l
}

func TestParseWhen(t *testing.T) {
	now := time.Date(2026, 12, 24, 10, 15, 0, 0, madrid(t)) // a Thursday
	for _, c := range []struct{ in, date, clock, end, repeat, left string }{
		{"llamar al dentista mañana a las 9", "2026-12-25", "09:00", "", "", "llamar al dentista"},
		{"cena con Ana el viernes a las 9 y media de la noche", "2026-12-25", "21:30", "", "", "cena con Ana"},
		{"pasado mañana comprar regalos", "2026-12-26", "", "", "", "comprar regalos"},
		{"reunión el 7 de enero de 10 a 11:30", "2027-01-07", "10:00", "11:30", "", "reunión"},
		{"en 20 minutos sacar la pizza", "2026-12-24", "10:35", "", "", "sacar la pizza"},
		{"dentro de una hora y media llamar a mamá", "2026-12-24", "11:45", "", "", "llamar a mamá"},
		{"tomar la pastilla todos los días a las 8", "2026-12-24", "08:00", "", "dia", "tomar la pastilla"},
		{"sacar la basura cada martes a las 10 de la noche", "2026-12-29", "22:00", "", "semana", "sacar la basura"},
		{"ir al médico a las 5", "2026-12-24", "17:00", "", "", "ir al médico"},
		{"ir al médico a las cinco menos cuarto de la tarde", "2026-12-24", "16:45", "", "", "ir al médico"},
		{"partido el lunes que viene a las 20:45", "2026-12-28", "20:45", "", "", "partido"},
		{"entregar el informe 15/01", "2027-01-15", "", "", "", "entregar el informe"},
		{"mañana por la tarde a las 6 gimnasio", "2026-12-25", "18:00", "", "", "gimnasio"},
		{"esta noche ver la peli", "2026-12-24", "21:00", "", "", "ver la peli"},
		{"pagar el alquiler el día 1 cada mes", "2027-01-01", "", "", "mes", "pagar el alquiler"},
		{"clase de 5 a 7 de la tarde el jueves", "2026-12-31", "17:00", "19:00", "", "clase"},
		{"desayuno a las 9", "2026-12-25", "09:00", "", "", "desayuno"},
	} {
		w, left, ok := parseWhen(c.in, now)
		if !ok || w.Date != c.date || w.Time != c.clock || w.End != c.end || w.Repeat != c.repeat || left != c.left {
			t.Errorf("%q: got %+v left %q", c.in, w, left)
		}
	}
	for _, in := range []string{"comprar leche", "llamar a Marta", "la lista de la compra"} {
		if w, _, ok := parseWhen(in, now); ok {
			t.Errorf("%q has no date, got %+v", in, w)
		}
	}
}

func TestSayAndNext(t *testing.T) {
	now := time.Date(2026, 12, 24, 10, 15, 0, 0, madrid(t))
	for date, want := range map[string]string{"2026-12-24": "hoy", "2026-12-25": "mañana", "2026-12-23": "ayer", "2026-12-28": "el lunes", "2027-01-07": "el jueves 7 de enero de 2027"} {
		if got := sayDay(date, now); got != want {
			t.Errorf("%s: %q, want %q", date, got, want)
		}
	}
	for _, c := range [][3]string{{"2026-01-31", "mes", "2026-02-28"}, {"2026-12-25", "laborables", "2026-12-28"}, {"2026-12-24", "semana", "2026-12-31"}, {"2026-10-24", "dia", "2026-10-25"}, {"2026-10-25", "dia", "2026-10-26"}} {
		if got := nextDate(c[0], c[1], madrid(t)); got != c[2] {
			t.Errorf("after %s every %s: %s, want %s", c[0], c[1], got, c[2])
		}
	}
}
