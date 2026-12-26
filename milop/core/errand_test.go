package core

import (
	"context"
	"strings"
	"testing"
	"time"
)

func TestFinalButtons(t *testing.T) {
	empty, form := &View{}, &View{Filled: 2}
	pay := &View{Pay: true, Total: "24,94 €"}
	for _, c := range []struct {
		v       *View
		kind    string
		name    string
		touched bool
		want    bool
	}{
		{empty, "botón", "Comprar ahora", false, true},
		{empty, "botón", "Compra ahora con 1 clic", false, true},
		{empty, "botón", "Pagar 24,94 €", false, true},
		{empty, "enlace", "Realizar pedido", false, true},
		{empty, "botón", "Buy now", false, true},
		{empty, "botón", "Suscribirme", false, true},
		{empty, "botón", "Cancelar reserva", false, true},
		{form, "botón", "Confirmar reserva", true, true},
		{form, "botón", "Reservar", true, true},
		{form, "botón", "Enviar", false, true},
		{form, "botón", "Solicitar cita", true, true},
		{pay, "botón", "Continuar", false, true},
		{pay, "botón", "Finalizar", false, true},
		{pay, "botón", "", false, true}, // who knows what it does
		{pay, "botón", "Comprar", false, true},
		{pay, "botón", "Finalitzar comanda", false, true},
		{pay, "botón", "Recoger en tienda", false, false},
		{empty, "botón", "Añadir a la cesta", false, false},
		{empty, "botón", "Comprar", false, false}, // in most shops it puts it in the basket, and there the total is asked
		{empty, "botón", "Tramitar pedido", false, false},
		{empty, "enlace", "Reservar", false, false},
		{empty, "enlace", "Métodos de pago", false, false},
		{empty, "botón", "Ver horas", false, false},
		{pay, "botón", "Aplicar cupón", false, false},
		{pay, "enlace", "Cambiar", false, false},
		{pay, "casilla", "Confirmo que soy mayor de edad", false, false},
	} {
		if got := final(c.v, &Thing{Kind: c.kind, Name: c.name}, c.touched); got != c.want {
			t.Errorf("%s «%s» with %d filled in, total %q: %v", c.kind, c.name, c.v.Filled, c.v.Total, got)
		}
	}
}

func TestErrandWithoutHands(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	if n.hands("") != "" {
		t.Fatal("hands out of nowhere")
	}
	for in, want := range map[string]string{
		"reserva mesa para 4 el sábado a las 9 en Casa Lola": "No he podido: " + errNoHands.Error() + ".",
		"¿cómo va el encargo?":                               "No tengo ningún encargo entre manos.",
		"para el encargo":                                    "No tengo ningún encargo entre manos.",
		"compra pilas en Amazon":                             "Te lo dejo preparado. Ábrelo y termina tú el pago.",
	} {
		r, err := n.Ask(context.Background(), in, false)
		if err != nil || r.Str("text") != want {
			t.Errorf("%s → %q, %v", in, r.Str("text"), err)
		}
	}
}

func TestOursIsNotTheWeb(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	for link, want := range map[string]bool{"http://127.0.0.1:47800/": true, "http://192.168.1.1/": true, "http://10.0.0.3": true, "http://router.local/": true, "http://localhost/x": true, "http://[::1]/": true, "http://nas/": true,
		"https://www.amazon.es/dp/1": false, "https://casalola.es": false, "about:blank": false} {
		if n.ours(link) != want {
			t.Errorf("%s: %v", link, !want)
		}
	}
}

func TestMoney(t *testing.T) {
	for in, want := range map[string]float64{"24,94 €": 24.94, "1.234,50 €": 1234.5, "1.200 €": 1200, "12.50 €": 12.5, "3 €": 3} {
		if got := money(in); got != want {
			t.Errorf("%s: %v", in, got)
		}
	}
}

func TestStepActs(t *testing.T) {
	v := &View{Below: true, Things: []Thing{{N: 1, Kind: "lista", Name: "Personas"}, {N: 2, Kind: "botón", Name: "Añadir «ya»\n a la cesta"}, {N: 3, Kind: "campo", Name: "Día", Date: true}, {N: 4, Kind: "botón", Name: "Seguir", Off: true}, {N: 5, Kind: "campo", Name: "Buscar", Search: true}, {N: 6, Kind: "enlace"}}}
	got := strings.Join(acts(v, []string{"abrir", "pulsar «» [6]"}), "\n")
	want := "elegir «Personas» [1]\npulsar «Añadir ya a la cesta» [2]\nescribir «Día» [3]\nescribir_y_buscar «Buscar» [5]\nescribir «Buscar» [5]\nbajar\nvolver\nbuscar_en_internet\npreguntar\nturno_usuario\nterminar\nno_puedo"
	if got != want {
		t.Errorf("%s", got)
	}
	if p := reAct.FindStringSubmatch("pulsar «Añadir ya a la cesta» [2]"); p == nil || p[1] != "pulsar" || p[2] != "2" {
		t.Error(p)
	}
	data := map[string]string{"nombre_completo": "Marina Soler", "telefono": "600"}
	for q, want := range map[string]string{"¿Me dices tu nombre completo y tu teléfono?": "{nombre_completo}, {telefono}", "¿Cuál es tu dirección de envío?": "", "¿A las 21:00 o a las 22:15?": "", "¿Qué nombre le pongo a la dirección?": ""} {
		if got := saidAlready(q, data); got != want {
			t.Errorf("%s: %q", q, got)
		}
	}
}

func TestTrip(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	n.now = func() time.Time { return testNow } // the Thursday before
	b := n.newTrip("reserva mesa en Casa Lola para 4 personas el sábado a las 9 de la noche")
	if b.people != 4 || b.day != "2026-12-26" || b.hour != "21:00" || !b.books || b.buys {
		t.Fatalf("%+v", b)
	}
	if b.heard("mejor a las 10, y somos cinco"); b.hour != "22:00" || b.people != 5 || b.day != "2026-12-26" {
		t.Errorf("%s %d %s", b.hour, b.people, b.day)
	}
	for in, want := range map[string]int{"reserva hotel en Cádiz para 3 noches": 0, "reserva mesa para dos": 2, "reserva cita en el dentista para 2 de enero": 0, "resérvame una mesa de 6": 6} {
		if got := n.newTrip(in).people; got != want {
			t.Errorf("%s: %d", in, got)
		}
	}
	for in, want := range map[string]bool{"compra una cafetera": true, "mete una cafetera en la cesta": false, "mira cuánto cuesta una cafetera, no la compres": false} {
		if n.newTrip(in).buys != want {
			t.Errorf("%s: %v", in, !want)
		}
	}
	// What it is told and what the page has must agree.
	b = n.newTrip("reserva mesa en Casa Lola para 4 el sábado a las 21:00")
	form := &View{Things: []Thing{{N: 1, Kind: "lista", Name: "Personas", Val: "2 personas"}, {N: 2, Kind: "campo", Name: "Día", Date: true, Val: "2026-12-26"}}}
	if s := b.honest(form, "Mesa para 4 a las 21:00"); s != "" {
		t.Errorf("four in what it says and two in the page: %q", s)
	}
	form.Things[0].Val = "4 personas"
	if s := b.honest(form, "Mesa para 4 a las 21:00"); s == "" || b.honest(form, "Mesa para 4 por 35 €") != "" {
		t.Error("the figures")
	}
	if l := b.form(form); len(l) != 2 || l[1].Str("value") != "sábado, 26 de diciembre" {
		t.Errorf("%v", l)
	}
	// The hour that was chosen with a button is told too, and that it is another one.
	b.chose(&Thing{Kind: "botón", Name: "Ver horas"})
	if b.chose(&Thing{Kind: "botón", Name: "22:15 h"}); b.other() != "La hora elegida son las 22:15, no las 21:00." {
		t.Errorf("%q", b.other())
	}
	if l := b.form(form); len(l) != 3 || l[2].Str("name") != "Hora" || l[2].Str("value") != "22:15" {
		t.Errorf("%v", l)
	}
	b.chose(&Thing{Kind: "botón", Name: "Confirmar 4 personas"})
	if b.heard("vale, esa"); b.slot != "22:15" {
		t.Errorf("%q", b.slot)
	}
	if b.heard("no, a las 21:30"); b.slot != "" || b.other() != "" {
		t.Errorf("%q", b.other())
	}
	b.chose(&Thing{Kind: "botón", Name: "22:15"})
	form.Things = append(form.Things, Thing{N: 3, Kind: "lista", Name: "Hora", Val: "22:15"})
	if l := b.form(form); len(l) != 3 || l[2].Str("value") != "22:15" {
		t.Errorf("twice the same: %v", l)
	}
	for in, want := range map[string]string{"21:00": "21:00", "9.30": "09:30", "a las 20h30": "20:30", "14:00 - Terraza": "14:00", "24,94 €": "", "12 personas": "", "955 000 111": ""} {
		if got := slotIn(in); got != want {
			t.Errorf("%s: %q", in, got)
		}
	}
	// An insurance, adverts and a second one of the same are not within reach.
	c := n.newTrip("compra una cafetera")
	c.basket = true
	v := &View{Things: []Thing{{N: 1, Kind: "botón", Name: "Añadir seguro"}, {N: 2, Kind: "botón", Name: "Continuar sin seguro"}, {N: 3, Kind: "casilla", Name: "Quiero recibir ofertas"}, {N: 4, Kind: "botón", Name: "Añadir a la cesta"}, {N: 5, Kind: "botón", Name: "Buscar", Idle: true}, {N: 6, Kind: "casilla", Name: "Acepto las condiciones", Need: true}}}
	if got := strings.Join(acts(v, append(c.not(v), "volver", "preguntar", "turno_usuario", "terminar", "no_puedo")), "\n"); got != "pulsar «Continuar sin seguro» [2]\npulsar «Acepto las condiciones» [6]" {
		t.Error(got)
	}
	if s := tidy("telefono", "sí, el 600 111 222"); s != "600111222" {
		t.Error(s)
	}
}
