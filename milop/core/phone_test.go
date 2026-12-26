package core

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestPhone(t *testing.T) {
	n := newTestNode(t, "movil", "movil")
	n.now = func() time.Time { return testNow } // whatever the day and the hour it is run
	at := testNow.UnixMilli()
	l := []ChatMsg{{App: "whatsapp", Chat: "Ana", From: "Ana", Text: "Hola", TS: at}, {App: "whatsapp", Chat: "Piso", Group: true, From: "Luis", Text: "¿Quién baja?", TS: at + 1}}
	if n.AddChat(l) != 2 || n.AddChat(l) != 0 {
		t.Fatal("a message is kept once")
	}
	n.MarkChat("whatsapp", "Ana")
	n.AddChat(append(l, ChatMsg{App: "whatsapp", Chat: "Piso", Group: true, From: "Luis", Text: "Ya voy yo", TS: at + 2}))
	w := n.Widget("", "")
	in := w["inbox"].([]Doc)
	if len(in) != 1 || in[0]["sub"] != "Luis: Ya voy yo" || in[0]["count"] != 2 {
		t.Fatalf("waiting: %v", in)
	}
	_, _ = n.S.Add("msgs", Doc{"kind": "chat", "app": "whatsapp", "chat": "Ana", "text": "Voy", "ts": at, "out": true, "read": true})
	n.AddChat([]ChatMsg{{App: "whatsapp", Chat: "Ana", Text: "Voy", TS: at + 900, Out: true}})
	if k := len(n.S.List("msgs", func(d Doc) bool { return d.Bool("out") })); k != 1 {
		t.Fatalf("what Milop sent is there %d times", k)
	}
	n.Demo()
	w = n.Widget("", "")
	var kinds []string
	for _, r := range w["rows"].([]Doc) {
		kinds = append(kinds, r.Str("k")+":"+r.Str("text"))
	}
	got := strings.Join(kinds, " ")
	if !strings.HasPrefix(got, "task:Pagar el recibo de la luz event:Reunión de equipo event:Comida con Tomás task:Mandar") || !strings.Contains(got, "head:Mañana event:Revisión del coche") || !strings.Contains(got, "head:Sin fecha task:Buscar vuelos") {
		t.Fatal(got)
	}
	if len(w["week"].([]Doc)) != 7 || len(w["marks"].([]Doc)) != 6 || w["next"] == nil {
		t.Fatalf("%v %v", w["marks"], w["next"])
	}
	for month, cells := range map[string]int{"2026-12": 35, "2026-08": 42, "2027-02": 35, "nada": 35} {
		if c := n.Widget("", month)["cells"].([]Doc); len(c) != cells || c[0]["wd"] != "lun" {
			t.Errorf("%s: %d cells from %v", month, len(c), c[0]["wd"])
		}
	}
	if w := n.Widget("2026-12-25", ""); w["rows"].([]Doc)[0]["text"] != "Mañana" {
		t.Fatalf("another day: %v", w["rows"])
	}
}

// WhatsApp signs what one writes oneself as "You".
func TestYou(t *testing.T) {
	n := newTestNode(t, "movil", "movil")
	n.now = func() time.Time { return testNow }
	at := testNow.UnixMilli()
	bad := func(chat, from, text string, ts int64, read bool) {
		_, _ = n.S.Put("msgs", chatID("whatsapp", chat, from, ts, text), Doc{"kind": "chat", "app": "whatsapp", "chat": chat, "from": from, "text": text, "ts": ts, "out": false, "read": read})
	}
	bad("Ana", "Ana", "Hola", at, true)
	bad("You", "Ana", "Hola", at, false) // copied
	bad("You", "Ana", "¿Estás?", at+1, false)
	bad("You", "You", "Sí", at+2, false)
	bad("Ana", "You", "Sí", at+2, false) // the same, when Ana wrote again
	bad("Piso", "Tú", "Bajo yo", at+3, false)
	bad("You", "You", "Nadie sabe a quién", at+4, false)
	_, _ = n.S.Add("msgs", Doc{"kind": "chat", "app": "whatsapp", "chat": "Luis", "text": "Voy", "ts": at + 5, "out": true, "read": true})
	bad("Luis", "You", "Voy", at+900, false) // Milop had sent it
	for range 2 {
		n.mendChats()
		var got []string
		for _, d := range n.S.List("msgs", nil) {
			got = append(got, fmt.Sprintf("%s|%s|%s|%v|%v", d.Str("chat"), d.Str("from"), d.Str("text"), d.Bool("out"), d.Bool("read")))
		}
		slices.Sort(got)
		want := "Ana|Ana|Hola|false|true\nAna|Ana|¿Estás?|false|false\nAna||Sí|true|true\nLuis||Voy|true|true\nPiso||Bajo yo|true|true\nYou||Nadie sabe a quién|true|true"
		if s := strings.Join(got, "\n"); s != want {
			t.Fatalf("mended:\n%s", s)
		}
	}
	if k := n.AddChat([]ChatMsg{{App: "whatsapp", Chat: "Ana", From: "Ana", Text: "¿Estás?", TS: at + 1}, {App: "whatsapp", Chat: "Ana", From: "You", Text: "Sí", TS: at + 2}, {App: "whatsapp", Chat: "You", From: "You", Text: "Otra", TS: at + 6}}); k != 0 || len(n.S.List("msgs", nil)) != 6 {
		t.Errorf("%d new, %d in all", k, len(n.S.List("msgs", nil)))
	}
	if err := n.DropChat("whatsapp", "You"); err != nil || len(n.S.List("msgs", nil)) != 5 {
		t.Error("the conversation is still there", err)
	}
}
