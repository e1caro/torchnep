package core

import (
	"context"
	"strings"
	"testing"
)

func TestAloud(t *testing.T) {
	for in, want := range map[string]string{
		"Mañana:\n- 08:15 Revisión del coche\n- 19:00 Clase de inglés": "Mañana. a las 8 y cuarto Revisión del coche. a las 7 de la tarde Clase de inglés",
		"Te aviso hoy a las 20:00.":                                    "Te aviso hoy a las 8 de la tarde.",
		"Reunión, hasta las 13:30.":                                    "Reunión, hasta la una y media de la tarde.",
		"Has gastado 54,20 € en total, 9 € ayer.":                      "Has gastado 54 euros con 20 en total, 9 euros ayer.",
		"Ahora hay 14° y 60 % de lluvia ☔":                             "Ahora hay 14 grados y 60 por ciento de lluvia ",
		"Mira https://example.com/x?y=1 y **esto**":                    "Mira un enlace y esto",
		"Comida a las 12:45":                                           "Comida a las 12 y 45 del mediodía",
	} {
		if got := Aloud(in); got != want {
			t.Errorf("%q\n got %q\nwant %q", in, got, want)
		}
	}
}

func TestHear(t *testing.T) {
	n := newTestNode(t, "a", "pc")
	n.Demo()
	ctx := context.Background()
	h, err := n.Hear(ctx, "Escribe a Guirene que llego tarde.")
	if err != nil || !h.More || h.Say != "Mensaje para Irene: «Llego tarde». ¿Lo envío?" {
		t.Fatalf("a name heard wrong: %+v %v", h, err)
	}
	if h, _ = n.Hear(ctx, "No, déjalo."); h.More || h.Say == "" || n.asked != "" {
		t.Fatalf("a no: %+v", h)
	}
	for _, d := range n.S.List("props", nil) {
		if strings.HasPrefix(d.Str("title"), "Mensaje a") && d.Str("state") != "cancelado" {
			t.Fatalf("still there: %v", d)
		}
	}
	h, _ = n.Hear(ctx, "Escribe a Irene que llego tarde")
	if h, err = n.Hear(ctx, "¿qué tengo mañana?"); err != nil || !strings.Contains(h.Say, "08:15") {
		t.Fatalf("something else instead of an answer: %+v %v", h, err)
	}
	if h, _ = n.Hear(ctx, "Sí."); strings.Contains(h.Say, "nviado") {
		t.Fatalf("a yes to nothing sends: %+v", h)
	}
	if h, _ = n.Hear(ctx, "Cállate."); h.Say != "" {
		t.Fatalf("told to be quiet, it says %q", h.Say)
	}
	if h, _ = n.Hear(ctx, "Acuérdame mañana a las ocho sacar la basura."); !strings.Contains(h.Say, "acar la basura") || strings.Contains(h.Say, "cuérdame") {
		t.Fatalf("reminder: %q", h.Say)
	}
}
