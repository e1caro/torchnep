package voice

import "testing"

// What the two recognisers wrote down when synthetic voices called it, and what people say that is not a call.
func TestCalled(t *testing.T) {
	for text, want := range map[string]string{
		"Milop, ¿qué tengo mañana?": "¿qué tengo mañana?", "Oye Milop, añade leche.": "añade leche.", "Oye mi lop añade leche": "añade leche", "Hoy Milop añade leche": "añade leche",
		"Mi Lop pone un temporizador": "pone un temporizador", "Milo tengo mensajes": "tengo mensajes", "Milob bloquea": "bloquea", "Millow recuérdame": "recuérdame", "Milopo, pon": "pon",
		"Milopos que tengo": "que tengo", "ni Lop, tengo mensajes": "tengo mensajes", "Hoy en Milop, añade leche": "añade leche", "Milop.": "", "Milopa.": "", "Vilop tengo": "tengo", "Milock, tengo": "tengo",
	} {
		if rest, ok := called(text, nil); !ok || rest != want {
			t.Errorf("%q: %q %v", text, rest, ok)
		}
	}
	for _, text := range []string{"Mi loco hermano viene luego.", "Me lo dijo ayer", "Mi lobo es muy bonito.", "Miro la tele", "Mil euros", "Ni lo sueñes", "Mañana comemos", "Hola, ¿qué tal?", "Le dije a Milop que no", ""} {
		if rest, ok := called(text, nil); ok {
			t.Errorf("%q taken for a call: %q", text, rest)
		}
	}
	if rest, ok := called("Mi loco, ¿qué tengo?", []string{"mi loco"}); !ok || rest != "¿qué tengo?" {
		t.Error("what it was taught")
	}
	if rest, ok := find("Hoy era Milop añade pan", nil, true); !ok || rest != "añade pan" {
		t.Error("a name that is known to be there")
	}
	for text, want := range map[string]string{"Mi loco.": "mi loco", "Oye, Milot": "milot", "Me lo": "", "sí": "", "esto es otra cosa distinta": ""} {
		if got := lesson(text); got != want {
			t.Errorf("lesson %q: %q", text, got)
		}
	}
}
