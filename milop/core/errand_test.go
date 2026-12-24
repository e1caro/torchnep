package core

import (
	"context"
	"testing"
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
