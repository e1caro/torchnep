package core

import (
	"context"
	"regexp"
	"testing"
	"time"
)

// What people say every day, one thing after another, with nobody to think: no model, no house, no phone.
func TestEveryDay(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	now := testNow // a Thursday, the 24th of December of 2026, at 11:15
	n.now = func() time.Time { return now }
	_, _ = n.S.Put("settings", "me", Doc{"name": "Marina"})
	_, _ = n.AddEvent("Cumpleaños de Irene", When{Date: "2020-12-27", Repeat: "ano"}, "")
	_, _ = n.AddEvent("Fisio", When{Date: "2026-12-24", Time: "18:30"}, "")
	_, _ = n.S.Add("events", Doc{"title": "Oculista", "date": "2026-12-30", "start": "09:00", "end": "09:30", "src": "movil"})
	for _, c := range [][2]string{
		{"hola", `^Hola, Marina`},
		{"muchas gracias", `^De nada`},
		{"¿tengo algo el 28 de diciembre?", `^No tienes nada apuntado para el lunes`},
		{"tengo algo el 28 de diciembre", `^No tienes nada`},
		{"¿cuál es mi próxima cita?", `Fisio, hoy a las 18:30`},
		{"cuándo es el cumpleaños de Irene", `^Cumpleaños de Irene: el domingo`},
		{"¿A qué hora es el fisio?", `^Fisio: hoy a las 18:30`},
		// Putting off is not writing down again.
		{"apunta dentista el martes a las 5 de la tarde", `^En la agenda: Dentista, el martes a las 17:00`},
		{"cambia el dentista al miércoles a las 6", `^Cambiado: Dentista, el miércoles a las 18:00`},
		{"retrasa el dentista media hora", `^Cambiado: Dentista, el miércoles a las 18:30`},
		{"adelanta la cita del dentista 2 días", `^Cambiado: Dentista, el lunes a las 18:30`},
		{"pasa el dentista a las 10 de la mañana", `^Cambiado: Dentista, el lunes a las 10:00`},
		{"deshaz", `«Dentista» vuelve a estar`},
		{"qué tengo el lunes", `^El lunes:\n- 18:30 Dentista$`},
		{"mueve la reunión de zorros al viernes", `^No encuentro «reunión de zorros»`},
		{"mueve el oculista al viernes", `viene de otro calendario`},
		{"añade al calendario cena con Laura el sábado a las 9 de la noche en Casa Paco", `^En la agenda: Cena con Laura, el sábado a las 21:00 en Casa Paco`},
		{"borra la cena con Laura", `^¿Borro «Cena con Laura»`},
		{"cancela el dentista", `^¿Borro «Dentista»`},
		{"manda un mensaje a Ana", `^¿Qué le digo\?`}, // and not a yes to that
		{"qué tengo el lunes", `Dentista`},
		{"cancela el dentista", `^¿Borro «Dentista»`},
		{"claro que no", `^Cancelado`},
		{"cancela el dentista", `^¿Borro «Dentista»`},
		{"vale, bórralo", `^Borrado`},
		{"qué tengo el lunes", `^No tienes nada`},
		// Tasks.
		{"avísame dentro de una hora", `^Te lo recuerdo hoy a las 12:15: Aviso`},
		{"recuérdame a las 10 de la mañana llamar al banco", `^Te lo recuerdo mañana a las 10:00: Llamar al banco`},
		{"¿qué recordatorios tengo?", `Llamar al banco`},
		{"ya he llamado al banco", `^Hecho: Llamar al banco`},
		{"recuérdame sacar la basura", `^Tarea apuntada`},
		{"borra la tarea de sacar la basura", `^¿Borro la tarea «Sacar la basura»`},
		{"sí", `^Borrado`},
		// Shopping.
		{"añade café, pan y pilas a la compra", `Café, Pan y Pilas`},
		{"he comprado el café y las pilas", `^Tachado de la lista: Café y Pilas`},
		{"vacía la lista de la compra", `^He tachado todo`},
		{"deshaz", `como estaba`},
		{"qué hay en la lista de la compra", `^En la lista de la compra: Pan\.$`},
		{"añade tomates a la compra", `Tomates`},
		{"deshazlo", `^Quitado: Tomates`},
		// Days.
		{"¿cuánto falta para nochevieja?", `^Faltan 7 días: es el jueves, 31 de diciembre\.$`},
		{"cuántos días quedan para Reyes", `^Faltan 13 días`},
		{"cuánto falta para el fisio", `^Faltan 7 horas y 15 minutos: Fisio`},
		{"qué día cae el 1 de mayo", `^Es sábado, 1 de mayo de 2027`},
		// Money and notes.
		{"apunta un gasto de 12,50 en el supermercado", `^Apuntado: 12,50 € en Supermercado`},
		{"he gastado 30 euros en gasolina", `^Apuntado: 30,00 € en Gasolina`},
		{"cuánto he gastado hoy", `^Hoy llevas gastados 42,50 €`},
		{"cuánto gasté en gasolina", `30,00 € en gasolina`},
		{"apunta una nota: la clave del garaje está en el cajón", `^Apuntado: La clave del garaje está en el cajón`},
		{"busca mis notas sobre el garaje", `La clave del garaje`},
		{"qué notas tengo", `La clave del garaje`},
		// The same things, said in other ways.
		{"apunta en la lista de la compra tomates y cebollas", `^En la lista de la compra: Tomates y Cebollas`},
		{"necesito comprar leche", `^En la lista de la compra: Leche`},
		{"nos hemos quedado sin café", `^En la lista de la compra: Café`},
		{"añade arroz", `^En la lista de la compra: Arroz`},
		{"marca la leche como comprada", `^Tachado de la lista: Leche`},
		{"¿qué me falta por comprar?", `Arroz`},
		{"mañana a las 9 tengo médico", `^En la agenda: Médico, mañana a las 9:00`},
		{"tengo una reunión con Pablo el lunes a las 10", `^En la agenda: Reunión con Pablo, el lunes a las 10:00`},
		{"he quedado con Ana mañana a las 8 de la tarde", `^En la agenda: Quedada con Ana, mañana a las 20:00`},
		{"mañana tengo que llamar al taller", `^Tarea para mañana: Llamar al taller`},
		{"a las 6 recuérdame recoger a los niños", `^Te lo recuerdo hoy a las 18:00: Recoger a los niños`},
		{"recuérdame cada día a las 9 tomar la pastilla", `mañana a las 9:00, cada día: Tomar la pastilla`},
		{"dime la lista de tareas", `Llamar al taller`},
		{"alarma en 20 minutos", `^Alarma puesta: hoy a las 11:3`},
		{"cuánto queda del temporizador", `^No hay ningún temporizador`},
		{"pon un temporizador de 10 minutos", `^Temporizador de 10 minutos`},
		{"¿cuánto le queda al temporizador?", `^Quedan 9 minutos y 59 segundos`},
		{"para el temporizador", `^Temporizador parado`},
		{"repite", `^Temporizador parado`},
		{"pon el tema Aurora", `^Aspecto Aurora puesto`},
		{"cambia el tema", `^Aspecto Mercurio puesto`},
		{"deshaz", `^Vuelve el aspecto de antes`},
		{"¿cuándo es mi cumpleaños?", `^No lo tengo apuntado`},
		{"cuánto es la raíz cuadrada de 144", `^12$`},
		{"el cumpleaños de Laura es el 3 de marzo", `^En la agenda: Cumpleaños de Laura, el miércoles 3 de marzo de 2027, cada año\.$`},
		{"mi cumpleaños es el 5 de mayo", `^En la agenda: Mi cumpleaños, el miércoles 5 de mayo de 2027, cada año`},
		{"¿cuándo es mi cumpleaños?", `^Mi cumpleaños: el miércoles 5 de mayo de 2027`},
		{"recuérdame el cumpleaños de Laura el 4 de marzo", `4 de marzo de 2027, cada año`},
		{"¿qué cumpleaños hay?", `^Próximos cumpleaños:\n- Cumpleaños de Irene, el domingo\n- Cumpleaños de Laura, el jueves 4 de marzo de 2027\n- Mi`},
		{"apunta 20 euros de parking", `^Apuntado: 20,00 € en Parking`},
		{"añade gimnasio los lunes y miércoles a las 7 de la tarde", `^En la agenda: Gimnasio, el lunes a las 19:00, cada semana y el miércoles a las 19:00, cada semana`},
		{"apunta llamar a la gestoría", `^Tarea apuntada: Llamar a la gestoría`},
		{"apunta la matrícula del coche: 1234 ABC", `^Apuntado: La matrícula del coche`},
		{"qué tengo el mes que viene", `(?s)^El lunes 4 de enero de 2027:.*27 de enero`},
		{"vacaciones del 10 al 20 de enero", `^En la agenda: Vacaciones, el domingo 10 de enero de 2027 hasta el miércoles 20 de enero de 2027`},
		{"¿tengo algo el 15 de enero?", `Vacaciones`},
		{"mueve las vacaciones al 12 de enero", `^Cambiado: Vacaciones, el martes 12 de enero de 2027`},
		{"¿tengo algo el 22 de enero?", `Vacaciones`},
		{"sacar al perro a las 8 de la tarde", `^Te lo recuerdo hoy a las 20:00: Sacar al perro`},
		{"recuerda que soy alérgico a las nueces", `^Vale, lo recordaré`},
		{"a qué soy alérgico", `soy alérgico a las nueces`},
		{"recuerda que he aparcado en la calle Feria", `^Vale, lo recordaré`},
		{"¿dónde he aparcado?", `calle Feria`},
		// The rest.
		{"enciende la luz del salón", `Home Assistant`},
		{"abre la ventana del salón", `Home Assistant`},
		{"tira un dado", `^Ha salido un [1-6]\.$`},
		{"lanza una moneda", `^Ha salido (cara|cruz)`},
		{"dime un número del 3 al 4", `^El [34]\.$`},
		{"sí", `^No hay nada esperando un sí`},
		{"apaga el ordenador en 30 minutos", `^¿Apagar Torre a las 11:4[56]\?`},
		{"no", `^Cancelado`},
	} {
		now = now.Add(time.Second)
		r, err := n.brain.ask(context.Background(), askIn{Text: c[0], Log: true}, true)
		if err != nil {
			t.Fatal(err)
		}
		if !regexp.MustCompile(c[1]).MatchString(r.Text) {
			t.Errorf("%q\n got %q\nwant %q", c[0], r.Text, c[1])
		}
	}
}

// What waits for a yes may be a payment: only a yes is a yes.
func TestYesAndNo(t *testing.T) {
	for _, s := range []string{"si", "vale", "si, adelante", "si, envialo", "venga, hazlo ya", "si por favor", "claro que si", "de acuerdo, confirmo el pago", "ok", "si, compralo", "manda", "envialo"} {
		if !reYes.MatchString(s) || reNo.MatchString(s) {
			t.Errorf("%q is a yes", s)
		}
	}
	for _, s := range []string{"no", "no, gracias", "mejor no", "claro que no", "que no", "cancela", "cancela el pago", "dejalo", "nada, dejalo", "no lo envies todavia"} {
		if reYes.MatchString(s) || !reNo.MatchString(s) {
			t.Errorf("%q is a no", s)
		}
	}
	for _, s := range []string{"manda un mensaje a ana", "envia un correo", "vale, que tengo manana", "si llueve avisame", "cancela el dentista", "para la musica", "claro, llueve", "vale pero mas barato", "nada de carne", "compra pan"} {
		if reYes.MatchString(s) || reNo.MatchString(s) {
			t.Errorf("%q is something else", s)
		}
	}
}

// A message goes to who was named: not to the group where they last wrote, nor through another app than the one said.
func TestWhoGetsIt(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	n.now = func() time.Time { return testNow }
	put := func(id, app, chat, from string, group bool, ts int) {
		_, _ = n.S.Put("msgs", id, Doc{"kind": "chat", "app": app, "chat": chat, "from": from, "group": group, "text": "x", "ts": ts, "key": "k" + id})
	}
	put("1", "whatsapp", "Piso", "Tomás Ruiz", true, 30)
	put("2", "whatsapp", "Irene", "Irene", false, 10)
	put("3", "telegram", "Irene", "Irene", false, 20)
	put("4", "whatsapp", "Piso", "Irene", true, 40)
	for _, c := range [][4]string{
		{"dile a Tomás que llego tarde", "Tomás Ruiz", "whatsapp", ""},
		{"manda un sms a Tomás: llego tarde", "Tomás Ruiz", "sms", ""},
		{"dile a Irene que sí", "Irene", "telegram", "k3"},
		{"manda un whatsapp a Irene diciendo que sí", "Irene", "whatsapp", "k2"},
		{"manda un sms a Irene: sí", "Irene", "sms", ""},
		{"escribe a Piso: ya está", "Piso", "whatsapp", "k4"},
		{"dile a Marta que hola", "Marta", "whatsapp", ""},
	} {
		r, err := n.byRules(context.Background(), askIn{Text: c[0]})
		if err != nil || r == nil || len(r.Props) != 1 {
			t.Errorf("%q: %v %v", c[0], r, err)
			continue
		}
		raw, _ := n.S.Get("props", r.Props[0])["payload"].(map[string]any)
		p := Doc(raw)
		if p.Str("chat") != c[1] || p.Str("app") != c[2] || p.Str("key") != c[3] {
			t.Errorf("%q goes to %q, %q, %q; not %v", c[0], p.Str("chat"), p.Str("app"), p.Str("key"), c[1:])
		}
	}
}
