package core

import "time"

// Demo fills an empty Milop with invented things, for the pictures and the checks of the interface.
func (n *Node) Demo() {
	if len(n.S.List("events", nil)) > 0 { // it was already filled in
		return
	}
	day := func(k int) string { return n.now().In(n.loc).AddDate(0, 0, k).Format("2006-01-02") }
	at := func(mins int) float64 {
		return float64(n.now().Add(-time.Duration(mins) * time.Minute).UnixMilli())
	}
	add := func(col string, l ...Doc) {
		for i, d := range l {
			if d["created"] == nil {
				d["created"] = at(600 - i)
			}
			_, _ = n.S.Add(col, d)
		}
	}
	put := func(id string, d Doc) { _, _ = n.S.Put("settings", id, d) }
	put("me", Doc{"name": "Marina"})
	put("start", Doc{"hidden": false})
	add("events",
		Doc{"title": "Reunión de equipo", "date": day(0), "start": "09:30", "end": "10:15", "src": "milop"},
		Doc{"title": "Comida con Tomás", "date": day(0), "start": "14:00", "end": "15:30", "place": "Casa Lola", "src": "milop", "color": "#256b4f"},
		Doc{"title": "Fisio", "date": day(0), "start": "18:30", "end": "19:15", "src": "movil", "cal": "Personal", "color": "#7a3b52"},
		Doc{"title": "Cine", "date": day(0), "start": "22:00", "end": "23:50", "src": "milop", "color": "#4b4a8c"},
		Doc{"title": "Clase de inglés", "date": day(1), "start": "19:00", "end": "20:00", "repeat": "semana", "src": "milop", "color": "#8a5a14"},
		Doc{"title": "Revisión del coche", "date": day(1), "start": "08:15", "end": "09:00", "src": "movil", "cal": "Personal", "color": "#7a3b52"},
		Doc{"title": "Cumpleaños de Irene", "date": day(3), "repeat": "ano", "src": "milop", "color": "#a8432f"},
		Doc{"title": "Entrega del informe", "date": day(4), "start": "12:00", "end": "12:30", "src": "ics:t", "cal": "Trabajo", "color": "#1d5c7a"},
		Doc{"title": "Puente en Cádiz", "date": day(6), "endDate": day(9), "src": "milop", "color": "#256b4f"},
	)
	add("tasks",
		Doc{"text": "Pagar el recibo de la luz", "date": day(-1), "prio": true},
		Doc{"text": "Mandar las fotos a la abuela", "date": day(0), "time": "17:00"},
		Doc{"text": "Regar las plantas", "date": day(0), "repeat": "semana"},
		Doc{"text": "Sacar la basura", "date": day(0), "time": "21:30", "repeat": "dia"},
		Doc{"text": "Pedir cita para el DNI", "date": day(2), "time": "10:00"},
		Doc{"text": "Buscar vuelos para marzo"},
	)
	add("buy", Doc{"text": "Leche", "qty": 2, "added": at(90)}, Doc{"text": "Pan de molde", "qty": 1, "added": at(80)}, Doc{"text": "Pilas AA", "qty": 1, "shop": "Amazon", "added": at(70)}, Doc{"text": "Café", "qty": 1, "every": 30, "price": 4.35, "added": at(60)},
		Doc{"text": "Detergente", "qty": 1, "done": true, "last": day(-9), "added": at(9000)})
	add("notes", Doc{"title": "Regalos", "text": "Irene: libro de acuarelas\nTomás: entradas para el concierto", "color": "#f8d3ca", "pin": true}, Doc{"text": "La llave del trastero está en el cajón de la entrada.", "color": "#ffe3a3"}, Doc{"title": "Receta de Lola", "text": "400 g de garbanzos\nEspinacas\nComino y pimentón\nPan frito y ajo, majado al final", "color": "#d4ecd9"})
	for i, h := range []string{"Leer 20 minutos", "Caminar", "Sin móvil en la cama"} {
		id := []string{"leer", "andar", "cama"}[i]
		_, _ = n.S.Put("habits", id, Doc{"name": h, "created": at(100 - i)})
		for k := range 7 {
			if (k+i)%(4-i) != 1 {
				_, _ = n.S.Put("habitlog", id+"~"+day(-k), Doc{"done": true})
			}
		}
	}
	for i, m := range []struct {
		v    float64
		t, c string
	}{{54.2, "Mercado", "Supermercado"}, {12.5, "Gasolina", "Transporte"}, {31, "Cena con Irene", "Restaurantes"}, {9.99, "Música", "Suscripciones"}, {23.4, "Farmacia", "Salud"}} {
		add("money", Doc{"amount": m.v, "text": m.t, "cat": m.c, "date": day(-i)})
	}
	add("msgs",
		Doc{"kind": "chat", "app": "whatsapp", "chat": "Irene", "from": "Irene", "text": "¿Al final vienes el sábado?", "ts": at(14), "read": false},
		Doc{"kind": "chat", "app": "whatsapp", "chat": "Irene", "from": "Irene", "text": "Traigo yo el postre", "ts": at(12), "read": false},
		Doc{"kind": "chat", "app": "whatsapp", "chat": "Piso", "from": "Tomás", "text": "Ha llegado el paquete", "ts": at(95), "read": false},
		Doc{"kind": "chat", "app": "telegram", "chat": "Club de lectura", "from": "Nuria", "text": "El martes hablamos del capítulo 4", "ts": at(1500), "read": true},
		Doc{"kind": "mail", "from": "nuria@example.org", "fromName": "Nuria Vidal", "subject": "Presupuesto de la cocina", "text": "Hola, Marina:\n\nTe adjunto el presupuesto con los cambios que hablamos. La encimera sube un poco, pero el plazo se queda en tres semanas.\n\n¿Me confirmas antes del viernes?\n\nUn saludo,\nNuria", "files": []any{"presupuesto.pdf"}, "ts": at(48), "read": false},
		Doc{"kind": "mail", "from": "biblioteca@example.org", "fromName": "Biblioteca municipal", "subject": "Tu préstamo vence el lunes", "text": "Tienes hasta el lunes para devolver «El faro del fin del mundo».", "ts": at(400), "read": true},
		Doc{"kind": "mail", "from": "no-reply@example.net", "fromName": "Paquetería", "subject": "Tu pedido llega mañana", "text": "Lo dejamos en tu puerta entre las 10 y las 14.", "auto": true, "why": "entrega", "ts": at(420), "read": true},
		Doc{"kind": "mail", "from": "ofertas@example.com", "fromName": "Tienda", "subject": "Solo hoy", "text": "Descuentos", "list": true, "auto": true, "bulk": true, "ts": at(300), "read": false},
	)
	add("chat", Doc{"role": "user", "text": "¿Qué tengo mañana?", "ts": at(6)}, Doc{"role": "milop", "text": "Mañana tienes la revisión del coche a las 8:15 y clase de inglés a las 19:00.", "ts": at(5)},
		Doc{"role": "user", "text": "Dile a Irene que sí, que llego a las nueve", "ts": at(3)})
	if p, err := n.propose("message", "WhatsApp a Irene", "", Doc{"app": "whatsapp", "chat": "Irene", "text": "Sí, llego a las nueve"}); err == nil {
		add("chat", Doc{"role": "milop", "text": "Lo tengo escrito. Revísalo y lo envío.", "props": []any{p.ID()}, "ts": at(2)})
	}
}
