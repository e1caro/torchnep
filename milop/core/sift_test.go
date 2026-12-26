package core

import "testing"

func TestSift(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	type mail struct {
		from, subject string
		list          bool
		shown         bool
		why           string
	}
	for _, x := range []mail{
		// People, whatever they write.
		{"ana@example.org", "Cena", false, true, ""},
		{"ana@example.org", "¡Oferta! Vendo la bici con un 50 %", false, true, ""},
		{"info@fontaneria.example", "Presupuesto", false, true, ""},
		// Machines, with something one would miss.
		{"no-reply@shop.example", "Tu pedido n.º 4012 está en camino", true, true, "entrega"},
		{"auto-confirm@amazon.example", "Pedido: «Cafetera italiana»", true, true, "entrega"},
		{"envios@correos.example", "Tu paquete está en reparto", true, true, "entrega"},
		{"shipment-tracking@amazon.example", "Your package was delivered!", true, true, "entrega"},
		{"facturas@luz.example", "Ya tienes tu factura de diciembre", true, true, "pago"},
		{"noreply@bank.example", "Has recibido una transferencia", false, true, "pago"},
		{"noreply@bank.example", "Recibo devuelto", false, true, "pago"},
		{"no-reply@accounts.google.com", "Alerta de seguridad", false, true, "seguridad"},
		{"no-reply@accounts.google.com", "Se ha iniciado sesión en un dispositivo nuevo", false, true, "seguridad"},
		{"noreply@app.example", "483920 es tu código", false, true, "seguridad"},
		{"noreply@app.example", "Your verification code for the free trial", true, true, "seguridad"},
		{"citas@salud.example", "Recordatorio de su cita del lunes", true, true, "cita"},
		{"noreply@booking.example", "Your booking is confirmed", true, true, "cita"},
		{"no-reply@airline.example", "Tarjeta de embarque: Sevilla a Roma", true, true, "cita"},
		{"notificaciones@correo.gob.es", "Tiene un nuevo aviso", false, true, "tramite"},
		{"no-reply@seguros.example", "Tu póliza vence en enero", true, true, "tramite"},
		{"no-reply@web.example", "El dominio caduca en 7 días", true, true, "plazo"},
		{"mailer-daemon@example.org", "Undelivered Mail Returned to Sender", false, true, "devuelto"},
		// Companies that hide it: no mark in the mail, and each time another address.
		{"am-fresh-things31@newarrival.amazon.com", "Lo que buscabas, más cerca", false, false, ""},
		{"am-brief-word12@mail.amazon.com", "Something for you to see", false, false, ""},
		{"am-brief-word12@mail.amazon.com", "Shipped from nearby, no import charges", false, false, ""},
		{"am-daily-best04@deals.amazon.com", "Order 3+ and save", false, false, ""},
		{"am-daily-best04@selections.amazon.com", "Una entrega para ti", false, false, ""},
		{"am-daily-best04@mail.amazon.com", "Una entrega especial", false, false, ""},
		{"transaction@notice.amazon.com", "Pedido 81234567: listo para recoger", false, true, "entrega"},
		{"transaction@notice.amazon.com", "Order 81234567: your package has arrived", false, true, "entrega"},
		{"transaction@amazon.co.uk", "Shipped: \"Coffee maker\"", false, true, "entrega"},
		// Machines, with nothing that matters.
		{"ofertas@shop.example", "Rebajas: hasta -50 % en todo", true, false, ""},
		{"hola@ropa.example", "Novedades de invierno", true, false, ""},
		{"noreply@shop.example", "Envío gratis en tu pedido, solo hoy", true, false, ""},
		{"noreply@shop.example", "¿Qué te ha parecido tu compra?", true, false, ""},
		{"noreply@shop.example", "Te has dejado algo en el carrito", true, false, ""},
		{"news@paper.example", "Las noticias de la mañana", true, false, ""},
		{"viajes@agencia.example", "Reserva ya: vuelos desde 19 €", true, false, ""},
		{"no-reply@conciertos.example", "Entradas a la venta el viernes", true, false, ""},
		{"notifications@linkedin.com", "Tienes una nueva invitación", true, false, ""},
		{"messages-noreply@linkedin.com", "Tu solicitud ha sido vista", true, false, ""},
		{"friends@facebookmail.com", "Luis ha publicado una foto", true, false, ""},
		{"no-reply@app.example", "Hemos cambiado nuestra política de privacidad", true, false, ""},
		{"no-reply@bank.example", "Feliz Navidad de parte de todo el equipo", false, false, ""},
	} {
		d := n.sift(Doc{"from": x.from, "subject": x.subject, "list": x.list})
		if d.Bool("bulk") == x.shown || d.Str("why") != x.why {
			t.Errorf("%s, «%s»: shown %v (%q)", x.from, x.subject, !d.Bool("bulk"), d.Str("why"))
		}
	}
	// In a list where people talk, what answers one is somebody's; and an invitation is an appointment.
	if d := n.sift(Doc{"from": "luis@example.org", "subject": "Re: el sábado", "list": true, "reply": true}); d.Bool("bulk") || d.Bool("auto") {
		t.Error(d)
	}
	// Who works for a company is somebody. What a company signs is not, nor what says so at its foot.
	for _, x := range []struct {
		name, from, subject, text string
		shown                     bool
	}{
		{"Ana García", "ana.garcia@amazon.com", "La entrevista", "Hola:", true},
		{"García Abogados", "info@garcia.example", "Su consulta", "Buenos días:", true},
		{"Ana García", "ana@mail.garcia.example", "Hola", "", true},
		{"Muebles Roble", "hola@email.roble.example", "Ya es primavera", "", false},
		{"Roble", "Roble@mail.mueblesroble.example", "1% de reembolso en tus compras", "", false},
		{"Santander", "santander@bancosantander.es", "Has recibido una transferencia", "", true},
		{"El Corte Inglés", "tienda@mc.elcorteingles.es", "LUIS, ¿Cómo ha ido la entrega de tu pedido?", "", false},
		{"El Corte Inglés", "tienda@mc.elcorteingles.es", "Tu pedido está en reparto", "", true},
		{"Club", "hola@club.example", "Ya es primavera", "Ven a vernos.\n\nSi no quieres más correos, puedes darte de baja aquí.", false},
		{"Luis", "luis@gmail.com", "Mira esto", "Ver en el navegador\nDarte de baja", true},
		{"Luis", "luis@empresa.example", "RV: Primavera", "Ver en el navegador", true},
	} {
		if d := n.sift(Doc{"fromName": x.name, "from": x.from, "subject": x.subject, "text": x.text}); d.Bool("bulk") == x.shown {
			t.Errorf("%s, «%s»: %v", x.from, x.subject, d)
		}
	}
	if d := n.sift(Doc{"from": "noreply@cal.example", "subject": "Hola", "invite": true}); d.Str("why") != "cita" {
		t.Error(d)
	}
	if d := n.sift(Doc{"from": "noreply@app.example", "subject": "Hola", "text": "Tu código de verificación es 1234"}); d.Str("why") != "seguridad" {
		t.Error(d)
	}
}

func TestSender(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	put := func(id string, d Doc) {
		d["kind"] = "mail"
		_, _ = n.S.Put("msgs", id, d)
	}
	hidden := func(id string) bool { return n.S.Get("msgs", id).Bool("bulk") }
	// As the versions before kept them.
	put("a", Doc{"from": "hola@ropa.example", "subject": "Novedades", "bulk": true})
	put("b", Doc{"from": "facturas@luz.example", "subject": "Tu factura", "bulk": true})
	put("c", Doc{"from": "noreply@shop.example", "subject": "Hola otra vez", "bulk": false})
	put("d", Doc{"from": "Ana@example.org", "subject": "Cena", "bulk": false})
	for range 2 {
		n.siftAll("")
		if !hidden("a") || hidden("b") || !hidden("c") || hidden("d") {
			t.Fatal("the mail that was here is not sorted out")
		}
	}
	if err := n.Sender("Hola@ropa.example", "show"); err != nil || hidden("a") || !hidden("c") {
		t.Error("what one wants to see", err)
	}
	if err := n.Sender("ana@example.org", "hide"); err != nil || !hidden("d") {
		t.Error("what one does not", err)
	}
	if n.siftAll(""); hidden("a") || !hidden("d") {
		t.Error("it is forgotten")
	}
	if n.Sender("", "show") == nil || n.Sender("a@b", "quizá") == nil {
		t.Error("it takes anything")
	}
}
