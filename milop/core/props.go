package core

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"
)

// A proposal is something Milop would do in the person's name, waiting for their yes: sending a mail or a message,
// opening a cart, turning a computer off. Nothing of the kind is ever done straight from an order, because the
// local model can misunderstand, and because it reads mail and messages written by strangers.

const propLife = 30 * time.Minute

func (n *Node) propose(kind, title, detail string, payload Doc) (Doc, error) {
	return n.S.Add("props", Doc{"kind": kind, "title": title, "detail": detail, "payload": payload, "state": "pendiente", "created": n.now().UnixMilli()})
}

// Confirm carries out a proposal, or drops it.
func (n *Node) Confirm(ctx context.Context, id string, yes bool, changes Doc) (string, error) {
	d := n.S.Get("props", id)
	if d == nil {
		return "", errors.New("eso ya no existe")
	}
	if d.Str("state") != "pendiente" {
		return "", errors.New("eso ya está resuelto")
	}
	if d.Str("kind") == "web" {
		return n.AnswerErrand(ctx, id, map[bool]string{true: "yes", false: "no"}[yes], "")
	}
	if !yes {
		_, err := n.S.Put("props", id, Doc{"state": "cancelado"})
		return "Cancelado.", err
	}
	if float64(n.now().UnixMilli())-d.Num("created") > float64(propLife.Milliseconds()) {
		_, _ = n.S.Put("props", id, Doc{"state": "caducado"})
		return "", errors.New("ha pasado más de media hora: pídemelo otra vez")
	}
	p, _ := d["payload"].(map[string]any)
	pay := Doc(p)
	for k, v := range changes { // the person may correct the text before sending
		if k == "text" || k == "subject" {
			pay[k] = v
		}
	}
	if _, err := n.S.Put("props", id, Doc{"state": "haciendo"}); err != nil {
		return "", err
	}
	msg, err := n.perform(ctx, d.Str("kind"), pay)
	if err != nil {
		_, _ = n.S.Put("props", id, Doc{"state": "error", "result": err.Error()})
		return "", err
	}
	_, err = n.S.Put("props", id, Doc{"state": "hecho", "result": msg})
	return msg, err
}

func (n *Node) perform(ctx context.Context, kind string, p Doc) (string, error) {
	switch kind {
	case "mail":
		if err := n.mail.send(ctx, p); err != nil {
			return "", err
		}
		return "Correo enviado.", nil
	case "reply", "message":
		return n.sendMessage(p)
	case "control":
		return n.Control(ctx, p.Str("device"), p.Str("action"), p)
	case "call":
		return n.onPhone(ctx, askIn{}, "call", p)
	case "fact":
		return "Lo recordaré.", n.learn(p.Str("text"))
	case "house":
		said, ok, err := n.house(ctx, p.Str("text"), true)
		if err == nil && !ok {
			err = errors.New(clip("Home Assistant no lo ha entendido. "+said, 200))
		}
		return said, err
	case "delete":
		return "Borrado.", n.Remove(p.Str("col"), p.Str("id"))
	case "cart":
		return "Abre los enlaces para terminar el pago.", nil
	}
	return "", fmt.Errorf("no sé hacer %q", kind)
}

// phone answers the device that holds the messages of the phone.
func (n *Node) phone() string {
	for _, d := range n.Devices() {
		if d.Str("kind") == "movil" {
			return d.ID()
		}
	}
	return ""
}

// sendMessage asks the phone to answer a conversation. A job is a shared record: the phone sees it as soon as the
// two are in touch, does it and writes down how it went.
func (n *Node) sendMessage(p Doc) (string, error) {
	ph := n.phone()
	if ph == "" {
		return "", errors.New("para enviar mensajes hace falta el móvil con Milop emparejado")
	}
	if strings.TrimSpace(p.Str("text")) == "" {
		return "", errors.New("el mensaje está vacío")
	}
	job, err := n.S.Add("jobs", Doc{"do": "message", "device": ph, "state": "pendiente", "created": n.now().UnixMilli(), "app": p.Str("app"), "chat": p.Str("chat"), "key": p.Str("key"), "text": p.Str("text")})
	if err != nil {
		return "", err
	}
	// Give the phone a moment, to be able to say whether it went out.
	for range 60 {
		time.Sleep(200 * time.Millisecond)
		j := n.S.Get("jobs", job.ID())
		switch j.Str("state") {
		case "hecho":
			return j.Str("result"), nil
		case "error":
			return "", errors.New(j.Str("result"))
		}
	}
	return "Se enviará en cuanto el móvil se conecte.", nil
}

// handleJobs does what other devices left for this one.
func (n *Node) handleJobs(ch []Change) {
	for _, c := range ch {
		if c.Col != "jobs" || c.Doc == nil || c.Doc.Str("device") != n.ID || c.Doc.Str("state") != "pendiente" {
			continue
		}
		j := c.Doc
		go func() {
			if float64(n.now().UnixMilli())-j.Num("created") > float64((2 * time.Hour).Milliseconds()) {
				_, _ = n.S.Put("jobs", j.ID(), Doc{"state": "error", "result": "ha pasado demasiado tiempo y no se ha enviado"})
				return
			}
			_, _ = n.S.Put("jobs", j.ID(), Doc{"state": "haciendo"})
			if n.opt.Platform.Control == nil {
				_, _ = n.S.Put("jobs", j.ID(), Doc{"state": "error", "result": "este dispositivo no puede hacerlo"})
				return
			}
			msg, err := n.opt.Platform.Control("job:"+j.Str("do"), j)
			if err != nil {
				_, _ = n.S.Put("jobs", j.ID(), Doc{"state": "error", "result": err.Error()})
				return
			}
			_, _ = n.S.Put("jobs", j.ID(), Doc{"state": "hecho", "result": msg})
			if j.Str("do") == "message" && strings.HasPrefix(msg, "Enviado") {
				_, _ = n.S.Add("msgs", Doc{"kind": "chat", "app": j.Str("app"), "chat": j.Str("chat"), "text": j.Str("text"), "ts": n.now().UnixMilli(), "out": true, "read": true})
				n.MarkChat(j.Str("app"), j.Str("chat"))
			}
		}()
	}
}

func (n *Node) MarkChat(app, chat string) {
	for _, d := range n.S.List("msgs", func(d Doc) bool {
		return !d.Bool("read") && d.Str("kind") != "mail" && d.Str("app") == app && d.Str("chat") == chat
	}) {
		_, _ = n.S.Put("msgs", d.ID(), Doc{"read": true})
	}
}

// ---- shops ----

type Shop struct {
	Name string `json:"name"`
	URL  string `json:"url"` // the search page, with %s where the words go
}

var defaultShops = []Shop{
	{"Amazon", "https://www.amazon.es/s?k=%s"},
	{"Mercadona", "https://tienda.mercadona.es/search-results?query=%s"},
	{"Carrefour", "https://www.carrefour.es/?q=%s"},
	{"PcComponentes", "https://www.pccomponentes.com/search/?query=%s"},
	{"MediaMarkt", "https://www.mediamarkt.es/es/search.html?query=%s"},
	{"El Corte Inglés", "https://www.elcorteingles.es/search/?s=%s"},
	{"Decathlon", "https://www.decathlon.es/es/search?Ntt=%s"},
	{"Idealo (comparar precios)", "https://www.idealo.es/resultados.html?q=%s"},
}

func (n *Node) Shops() []Shop {
	var out []Shop
	if l, ok := n.Setting("shops")["list"].([]any); ok {
		for _, x := range l {
			m, _ := x.(map[string]any)
			s := Shop{Doc(m).Str("name"), Doc(m).Str("url")}
			if s.Name != "" && strings.HasPrefix(s.URL, "https://") {
				out = append(out, s)
			}
		}
	}
	if len(out) == 0 {
		return defaultShops
	}
	return out
}

func (n *Node) shop(name string) (Shop, bool) {
	want := plain(strings.TrimSpace(name))
	if want == "" {
		return Shop{}, false
	}
	for _, s := range n.Shops() {
		if strings.HasPrefix(plain(s.Name), want) || strings.Contains(want, plain(s.Name)) {
			return s, true
		}
	}
	return Shop{}, false
}

func (s Shop) search(text string) string {
	return strings.Replace(s.URL, "%s", url.QueryEscape(text), 1)
}

// asin finds the product number in the address of an Amazon product.
func asin(link string) string {
	u, err := url.Parse(link)
	if err != nil || !strings.Contains(u.Hostname(), "amazon.") {
		return ""
	}
	parts := strings.Split(u.Path, "/")
	for i, p := range parts {
		if (p == "dp" || p == "product" || p == "d") && i+1 < len(parts) && len(parts[i+1]) == 10 {
			ok := true
			for _, r := range parts[i+1] {
				if !(r >= 'A' && r <= 'Z' || r >= '0' && r <= '9') {
					ok = false
				}
			}
			if ok {
				return parts[i+1]
			}
		}
	}
	return ""
}

type cartLink struct {
	Label string   `json:"label"`
	URL   string   `json:"url"`
	Items []string `json:"items"`
}

// Cart works out what to open to buy the given items: one Amazon link that puts every known product in the basket
// at once, the page of each product saved from another shop, and a search for the rest. Paying is up to the person.
func (n *Node) Cart(items []Doc, shopName string) []cartLink {
	var out []cartLink
	q := url.Values{}
	var inCart []string
	fallback, chosen := n.shop(shopName)
	if !chosen {
		fallback = n.Shops()[0]
	}
	host := "www.amazon.es"
	for _, d := range items {
		link := d.Str("link")
		qty := max(1, int(d.Num("qty")))
		if a := asin(link); a != "" && (!chosen || plain(fallback.Name) == "amazon") {
			k := len(inCart) + 1
			q.Set(fmt.Sprintf("ASIN.%d", k), a)
			q.Set(fmt.Sprintf("Quantity.%d", k), fmt.Sprint(qty))
			inCart = append(inCart, d.Str("text"))
			if u, err := url.Parse(link); err == nil {
				host = u.Hostname()
			}
			continue
		}
		if strings.HasPrefix(link, "https://") && !chosen {
			out = append(out, cartLink{"Abrir " + d.Str("text"), link, []string{d.Str("text")}})
			continue
		}
		s := fallback
		if own, ok := n.shop(d.Str("shop")); ok && !chosen {
			s = own
		}
		out = append(out, cartLink{"Buscar " + d.Str("text") + " en " + s.Name, s.search(d.Str("text")), []string{d.Str("text")}})
	}
	if len(inCart) > 0 {
		out = append([]cartLink{{"Poner " + count(len(inCart), "producto", "productos") + " en la cesta de Amazon", "https://" + host + "/gp/aws/cart/add.html?" + q.Encode(), inCart}}, out...)
	}
	return out
}

// Bought ticks something off the shopping list and, with a price, writes down the spending.
func (n *Node) Bought(id string, price float64) error {
	d := n.S.Get("buy", id)
	if d == nil {
		return errors.New("eso ya no está en la lista")
	}
	f := Doc{"done": true, "last": n.today()}
	if price > 0 {
		f["price"] = price
		text := d.Str("text")
		cat := category(text)
		if cat == "Otros" {
			cat = "Compras"
		}
		if _, err := n.S.Add("money", Doc{"amount": price, "text": text, "cat": cat, "date": n.today(), "created": n.now().UnixMilli()}); err != nil {
			return err
		}
	}
	_, err := n.S.Put("buy", id, f)
	return err
}

// Remove deletes a record. An appointment that lives in the phone's calendar is taken out there.
func (n *Node) Remove(col, id string) error {
	if col == "events" {
		if d := n.S.Get(col, id); d != nil && d.Str("ph") != "" {
			if ph := n.phone(); ph != "" {
				_, _ = n.S.Add("jobs", Doc{"do": "undate", "device": ph, "state": "pendiente", "created": n.now().UnixMilli(), "ph": d.Str("ph")})
			}
		}
	}
	return n.S.Delete(col, id)
}
