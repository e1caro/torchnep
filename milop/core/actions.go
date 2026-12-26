package core

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"
)

// What Milop can do, shared by the spoken orders, the local model, Alexa and the interface.

// ---- agenda ----

func (n *Node) AddEvent(title string, w When, place string) (Doc, error) {
	if strings.TrimSpace(title) == "" {
		return nil, errors.New("falta el título de la cita")
	}
	if w.Date == "" {
		w.Date = n.today()
	}
	end := w.End
	if end == "" && w.Time != "" {
		if t, err := time.Parse("15:04", w.Time); err == nil {
			end = t.Add(time.Hour).Format("15:04")
			if end < w.Time {
				end = "23:59"
			}
		}
	}
	d := Doc{"title": capital(title), "date": w.Date, "start": w.Time, "end": end, "place": place, "repeat": w.Repeat, "src": "milop", "created": n.now().UnixMilli()}
	if w.Until != "" {
		d["endDate"] = w.Until
	}
	return n.S.Add("events", d)
}

// EventsOn lists what happens on a day, the all-day ones first. Repeating Milop events are worked out here.
func (n *Node) EventsOn(date string) []Doc {
	out := n.S.List("events", func(d Doc) bool { return happens(d, date, n.loc) })
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Str("start") != out[j].Str("start") {
			return out[i].Str("start") < out[j].Str("start")
		}
		return out[i].Str("title") < out[j].Str("title")
	})
	return out
}

func happens(d Doc, date string, loc *time.Location) bool {
	from, to := d.Str("date"), d.Str("endDate")
	if to == "" {
		to = from
	}
	if date >= from && date <= to {
		return true
	}
	if d.Str("repeat") == "" || date < from {
		return false
	}
	a, err1 := time.ParseInLocation(dayFmt, from, loc)
	b, err2 := time.ParseInLocation(dayFmt, date, loc)
	if err1 != nil || err2 != nil {
		return false
	}
	switch d.Str("repeat") {
	case "dia":
		return true
	case "laborables":
		return b.Weekday() != time.Saturday && b.Weekday() != time.Sunday
	case "semana":
		return a.Weekday() == b.Weekday()
	case "mes":
		last := time.Date(b.Year(), b.Month()+1, 0, 0, 0, 0, 0, loc).Day()
		return b.Day() == min(a.Day(), last)
	case "ano":
		return a.Day() == b.Day() && a.Month() == b.Month()
	}
	return false
}

func eventLine(d Doc) string {
	s := d.Str("title")
	if d.Str("start") != "" {
		s = d.Str("start") + " " + s
	}
	if d.Str("place") != "" {
		s += " (" + d.Str("place") + ")"
	}
	return s
}

func (n *Node) sayAgenda(from, to string) string {
	var b strings.Builder
	now := n.clock()
	total := 0
	t, err := time.ParseInLocation(dayFmt, from, n.loc)
	if err != nil {
		return "No entiendo esa fecha."
	}
	for i := 0; i < 62; i++ {
		day := t.AddDate(0, 0, i).Format(dayFmt)
		if day > to {
			break
		}
		ev := n.EventsOn(day)
		ts := n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") && d.Str("date") == day })
		if len(ev)+len(ts) == 0 {
			continue
		}
		total += len(ev) + len(ts)
		fmt.Fprintf(&b, "%s:\n", capital(sayDay(day, now)))
		for _, e := range ev {
			fmt.Fprintf(&b, "- %s\n", eventLine(e))
		}
		for _, x := range sortTasks(ts) {
			fmt.Fprintf(&b, "- Tarea: %s\n", taskLine(x))
		}
	}
	if total == 0 {
		if from == to {
			return "No tienes nada apuntado para " + sayDay(from, now) + "."
		}
		return "No tienes nada apuntado en esos días."
	}
	return strings.TrimSpace(b.String())
}

// ---- tasks ----

func (n *Node) AddTask(text string, w When) (Doc, error) {
	if strings.TrimSpace(text) == "" {
		return nil, errors.New("falta el texto de la tarea")
	}
	return n.S.Add("tasks", Doc{"text": capital(text), "date": w.Date, "time": w.Time, "repeat": w.Repeat, "done": false, "created": n.now().UnixMilli()})
}

// SetTask marks a task done or not. One that repeats leaves its next turn behind.
func (n *Node) SetTask(id string, done bool) error {
	d := n.S.Get("tasks", id)
	if d == nil {
		return errors.New("esa tarea ya no existe")
	}
	if d.Bool("done") == done {
		return nil
	}
	f := Doc{"done": done, "doneAt": n.now().UnixMilli()}
	if !done {
		f["doneAt"] = nil
	}
	if done && d.Str("repeat") != "" && d.Str("next") == "" {
		date := d.Str("date")
		if date == "" {
			date = n.today()
		}
		next := nextDate(date, d.Str("repeat"), n.loc)
		for next != "" && next <= n.today() {
			next = nextDate(next, d.Str("repeat"), n.loc)
		}
		// The next one's id follows from this one's, so two devices ticking the same task make one, not two.
		nid := strings.SplitN(id, "~", 2)[0] + "~" + strings.ReplaceAll(next, "-", "")
		f["next"] = nid
		c := Doc{}
		for _, k := range []string{"text", "time", "repeat", "prio", "list", "notes"} {
			c[k] = d[k]
		}
		c["date"], c["done"], c["created"] = next, false, n.now().UnixMilli()
		if _, err := n.S.Put("tasks", nid, c); err != nil {
			return err
		}
	}
	if !done && d.Str("next") != "" {
		if nx := n.S.Get("tasks", d.Str("next")); nx != nil && !nx.Bool("done") {
			_ = n.S.Delete("tasks", d.Str("next"))
		}
		f["next"] = nil
	}
	_, err := n.S.Put("tasks", id, f)
	return err
}

func sortTasks(ts []Doc) []Doc {
	key := func(d Doc) string {
		date := d.Str("date")
		if date == "" {
			date = "9999"
		}
		t := d.Str("time")
		if t == "" {
			t = "99"
		}
		return date + t
	}
	sort.SliceStable(ts, func(i, j int) bool {
		if a, b := key(ts[i]), key(ts[j]); a != b {
			return a < b
		}
		return ts[i].Num("created") < ts[j].Num("created")
	})
	return ts
}

func taskLine(d Doc) string {
	s := d.Str("text")
	if d.Str("time") != "" {
		s += " a las " + strings.TrimPrefix(d.Str("time"), "0")
	}
	return s
}

func (n *Node) sayTasks() string {
	ts := sortTasks(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }))
	if len(ts) == 0 {
		return "No tienes tareas pendientes."
	}
	now, today := n.clock(), n.today()
	var b strings.Builder
	fmt.Fprintf(&b, "Tienes %s:\n", count(len(ts), "tarea pendiente", "tareas pendientes"))
	for i, d := range ts {
		if i == 20 {
			fmt.Fprintf(&b, "- y %d más", len(ts)-i)
			break
		}
		s := d.Str("text")
		if d.Str("date") != "" {
			if d.Str("date") < today {
				s += " (atrasada, era para " + sayDay(d.Str("date"), now) + ")"
			} else {
				s += ", " + sayWhen(d.Str("date"), d.Str("time"), now)
			}
		}
		fmt.Fprintf(&b, "- %s\n", s)
	}
	return strings.TrimSpace(b.String())
}

func count(n int, one, many string) string {
	if n == 1 {
		return "1 " + one
	}
	return fmt.Sprintf("%d %s", n, many)
}

// best picks the record whose text fits what was said: the same text, one inside the other, or most words shared.
func best(list []Doc, field, said string) Doc {
	want := plain(strings.TrimSpace(said))
	if want == "" {
		return nil
	}
	words := func(s string) map[string]bool {
		m := map[string]bool{}
		for _, w := range strings.FieldsFunc(s, func(r rune) bool { return !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9') }) {
			if len(w) > 2 {
				m[w] = true
			}
		}
		return m
	}
	ww := words(want)
	var top Doc
	score := 0.0
	for _, d := range list {
		have := plain(d.Str(field))
		if have == "" {
			continue
		}
		s := 0.0
		switch {
		case have == want:
			s = 10
		case strings.Contains(have, want) || strings.Contains(want, have):
			s = 5
		default:
			hw := words(have)
			hit := 0
			for w := range ww {
				if hw[w] {
					hit++
				}
			}
			if len(ww) > 0 && float64(hit)/float64(len(ww)) >= 0.6 {
				s = float64(hit) / float64(len(ww))
			}
		}
		if s > score {
			top, score = d, s
		}
	}
	return top
}

// ---- shopping ----

func (n *Node) AddBuy(items []string) ([]string, error) {
	var done []string
	open := n.S.List("buy", nil)
	for i, it := range items {
		it = capital(strings.TrimSpace(it))
		if it == "" {
			continue
		}
		same := false
		for _, d := range open {
			if plain(d.Str("text")) == plain(it) {
				same = true
				if d.Bool("done") { // bought before: back on the list, with its link and shop
					if _, err := n.S.Put("buy", d.ID(), Doc{"done": false, "added": n.now().UnixMilli() + int64(i)}); err != nil {
						return done, err
					}
				}
			}
		}
		if !same {
			if _, err := n.S.Add("buy", Doc{"text": it, "qty": 1, "done": false, "added": n.now().UnixMilli() + int64(i)}); err != nil {
				return done, err
			}
		}
		done = append(done, it)
	}
	return done, nil
}

func (n *Node) toBuy() []Doc {
	l := n.S.List("buy", func(d Doc) bool { return !d.Bool("done") })
	sort.SliceStable(l, func(i, j int) bool { return l[i].Num("added") < l[j].Num("added") })
	return l
}

func (n *Node) sayBuy() string {
	l := n.toBuy()
	if len(l) == 0 {
		return "La lista de la compra está vacía."
	}
	var names []string
	for _, d := range l {
		s := d.Str("text")
		if q := d.Num("qty"); q > 1 {
			s += fmt.Sprintf(" (%g)", q)
		}
		names = append(names, s)
	}
	return "En la lista de la compra: " + joinY(names) + "."
}

func joinY(l []string) string {
	switch len(l) {
	case 0:
		return ""
	case 1:
		return l[0]
	}
	return strings.Join(l[:len(l)-1], ", ") + " y " + l[len(l)-1]
}

// ---- messages and mail ----

func (n *Node) recentMsgs(mail bool, app, who string, unread bool, limit int) []Doc {
	who, app = plain(who), plain(app)
	l := n.S.List("msgs", func(d Doc) bool {
		if (d.Str("kind") == "mail") != mail {
			return false
		}
		if unread && (d.Bool("read") || d.Bool("out")) {
			return false
		}
		if app != "" && !strings.Contains(plain(d.Str("app")), app) && !strings.Contains(plain(d.Str("kind")), app) {
			return false
		}
		return mentions(plain(d.Str("chat")+" "+d.Str("from")+" "+d.Str("fromName")+" "+d.Str("subject")), who)
	})
	sort.SliceStable(l, func(i, j int) bool { return l[i].Num("ts") > l[j].Num("ts") })
	if len(l) > limit {
		l = l[:limit]
	}
	return l
}

// mentions answers whether every word of who begins a word of the text: "ana" is in "Ana García", not in "mañana".
func mentions(text, who string) bool {
	word := func(r rune) bool { return !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9') }
	have := strings.FieldsFunc(text, word)
	for _, w := range strings.FieldsFunc(who, word) {
		found := false
		for _, h := range have {
			found = found || strings.HasPrefix(h, w)
		}
		if !found {
			return false
		}
	}
	return true
}

func (n *Node) sayAgo(ms float64) string {
	t := time.UnixMilli(int64(ms)).In(n.loc)
	return sayDay(t.Format(dayFmt), n.clock()) + " a las " + t.Format("15:04")
}

func (n *Node) sayMail(who string) string {
	l := n.recentMsgs(true, "", who, who == "", 200)
	var people, bulk []Doc
	for _, d := range l {
		if d.Bool("bulk") {
			bulk = append(bulk, d)
		} else {
			people = append(people, d)
		}
	}
	if len(n.S.List("accounts", nil)) == 0 {
		return "Todavía no hay ninguna cuenta de correo. Añádela en Ajustes, Correo."
	}
	if len(l) == 0 {
		if who != "" {
			return "No encuentro correos de " + who + "."
		}
		return "No tienes correos sin leer."
	}
	apart := ""
	if len(bulk) == 1 {
		apart = " He apartado uno automático."
	} else if len(bulk) > 1 {
		apart = fmt.Sprintf(" He apartado %d automáticos.", len(bulk))
	}
	if who == "" && len(people) == 0 {
		return "No tienes correos importantes sin leer." + apart
	}
	var b strings.Builder
	if who == "" {
		fmt.Fprintf(&b, "Tienes %s.%s\n", count(len(people), "correo sin leer", "correos sin leer"), apart)
	} else {
		people = l
	}
	for i, d := range people {
		if i == 6 {
			break
		}
		from := d.Str("fromName")
		if from == "" {
			from = d.Str("from")
		}
		fmt.Fprintf(&b, "- %s, %s: %s\n", from, n.sayAgo(d.Num("ts")), d.Str("subject"))
	}
	return strings.TrimSpace(b.String())
}

func (n *Node) sayMessages(app, who string) string {
	l := n.recentMsgs(false, app, who, who == "", 60)
	if len(l) == 0 {
		if who != "" {
			return "No tengo mensajes de " + who + "."
		}
		if app != "" {
			return "No tienes mensajes nuevos de " + capital(app) + "."
		}
		return "No tienes mensajes nuevos."
	}
	// By conversation, latest first.
	var order []string
	by := map[string][]Doc{}
	for _, d := range l {
		k := d.Str("app") + "|" + d.Str("chat")
		if by[k] == nil {
			order = append(order, k)
		}
		by[k] = append(by[k], d)
	}
	var b strings.Builder
	for i, k := range order {
		if i == 6 {
			fmt.Fprintf(&b, "Y %s más.", count(len(order)-i, "conversación", "conversaciones"))
			break
		}
		g := by[k]
		fmt.Fprintf(&b, "%s (%s):\n", g[0].Str("chat"), appName(g[0].Str("app")))
		for j := min(len(g), 4) - 1; j >= 0; j-- {
			from := ""
			if g[j].Bool("out") {
				from = "Tú: "
			} else if g[j].Str("from") != "" && g[j].Str("from") != g[j].Str("chat") {
				from = g[j].Str("from") + ": "
			}
			fmt.Fprintf(&b, "- %s%s\n", from, clip(g[j].Str("text"), 240))
		}
	}
	return strings.TrimSpace(b.String())
}

func clip(s string, n int) string {
	r := []rune(strings.TrimSpace(s))
	if len(r) <= n {
		return string(r)
	}
	return strings.TrimSpace(string(r[:n])) + "…"
}

func appName(id string) string {
	names := map[string]string{"whatsapp": "WhatsApp", "telegram": "Telegram", "sms": "SMS", "instagram": "Instagram", "messenger": "Messenger", "signal": "Signal", "discord": "Discord", "slack": "Slack", "teams": "Teams", "mail": "Correo"}
	if s := names[id]; s != "" {
		return s
	}
	return capital(id)
}

// ---- money ----

func (n *Node) AddSpend(amount float64, text string) (Doc, error) {
	if amount <= 0 || amount > 1e7 {
		return nil, errors.New("falta el importe")
	}
	return n.S.Add("money", Doc{"amount": amount, "text": capital(text), "cat": category(text), "date": n.today(), "created": n.now().UnixMilli()})
}

var categories = []struct {
	name  string
	words []string
}{
	{"Comida", []string{"super", "mercadona", "carrefour", "lidl", "aldi", "compra", "comida", "pan", "fruta", "carne", "pescado"}},
	{"Restaurantes", []string{"restaurante", "bar", "cena", "cafe", "desayuno", "tapas", "cerveza", "copas", "pizza", "menu", "almuerzo"}},
	{"Transporte", []string{"gasolina", "taxi", "uber", "cabify", "bus", "metro", "tren", "renfe", "parking", "peaje", "vuelo", "avion"}},
	{"Casa", []string{"alquiler", "luz", "agua", "gas", "internet", "hipoteca", "comunidad", "ikea", "mueble"}},
	{"Ocio", []string{"cine", "juego", "netflix", "spotify", "concierto", "libro", "gimnasio", "steam"}},
	{"Salud", []string{"farmacia", "medico", "dentista", "optica"}},
	{"Ropa", []string{"ropa", "zapato", "zara", "camiseta", "pantalon"}},
}

func category(text string) string {
	low := plain(text)
	for _, c := range categories {
		for _, w := range c.words {
			for _, have := range strings.Fields(low) {
				if have == w || len(w) > 4 && strings.HasPrefix(have, w) {
					return c.name
				}
			}
		}
	}
	return "Otros"
}

func euros(x float64) string { return strings.Replace(fmt.Sprintf("%.2f €", x), ".", ",", 1) }

func (n *Node) saySpend() string {
	month := n.today()[:7]
	total := 0.0
	by := map[string]float64{}
	for _, d := range n.S.List("money", func(d Doc) bool { return strings.HasPrefix(d.Str("date"), month) }) {
		total += d.Num("amount")
		by[d.Str("cat")] += d.Num("amount")
	}
	if total == 0 {
		return "Este mes no has apuntado gastos."
	}
	var cats []string
	for c := range by {
		cats = append(cats, c)
	}
	sort.Slice(cats, func(i, j int) bool { return by[cats[i]] > by[cats[j]] })
	var parts []string
	for _, c := range cats {
		parts = append(parts, c+" "+euros(by[c]))
	}
	return "Este mes llevas gastados " + euros(total) + ": " + joinY(parts) + "."
}

// ---- timers ----

func (n *Node) AddTimer(d time.Duration, label string) (Doc, error) {
	if d < time.Second || d > 24*time.Hour {
		return nil, errors.New("un temporizador dura entre un segundo y un día")
	}
	return n.S.Add("timers", Doc{"label": capital(label), "end": n.now().Add(d).UnixMilli(), "secs": int(d.Seconds())})
}

func sayDuration(d time.Duration) string {
	var p []string
	if h := int(d.Hours()); h > 0 {
		p = append(p, count(h, "hora", "horas"))
	}
	if m := int(d.Minutes()) % 60; m > 0 {
		p = append(p, count(m, "minuto", "minutos"))
	}
	if s := int(d.Seconds()) % 60; s > 0 {
		p = append(p, count(s, "segundo", "segundos"))
	}
	return joinY(p)
}

// ---- the day at a glance ----

func (n *Node) Briefing(ctx context.Context) string {
	now := n.clock()
	hi := "Buenos días"
	if h := now.Hour(); h >= 21 || h < 6 {
		hi = "Buenas noches"
	} else if h >= 14 {
		hi = "Buenas tardes"
	}
	var b strings.Builder
	fmt.Fprintf(&b, "%s. Es %s, %d de %s.", hi, weekdays[now.Weekday()], now.Day(), months[now.Month()-1])
	if w := n.weatherLine(ctx, 0); w != "" {
		b.WriteString(" " + w)
	}
	today := n.today()
	hhmm := now.Format("15:04")
	var ev []string
	for _, e := range n.EventsOn(today) {
		last := e.Str("end")
		if last == "" {
			last = e.Str("start")
		}
		if last == "" || last >= hhmm {
			ev = append(ev, eventLine(e))
		}
	}
	if len(ev) == 0 {
		b.WriteString("\nNo te queda ninguna cita hoy.")
	} else {
		b.WriteString("\nHoy: " + joinY(ev) + ".")
	}
	ts := sortTasks(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") && d.Str("date") != "" && d.Str("date") <= today }))
	if len(ts) > 0 {
		var l []string
		for i, t := range ts {
			if i == 5 {
				l = append(l, fmt.Sprintf("%d más", len(ts)-i))
				break
			}
			l = append(l, taskLine(t))
		}
		b.WriteString("\nTareas: " + joinY(l) + ".")
	}
	mail, msgs := 0, map[string]bool{}
	for _, d := range n.S.List("msgs", func(d Doc) bool { return !d.Bool("read") && !d.Bool("out") }) {
		if d.Str("kind") == "mail" {
			if !d.Bool("bulk") {
				mail++
			}
		} else {
			msgs[d.Str("app")+d.Str("chat")] = true
		}
	}
	var in []string
	if mail > 0 {
		in = append(in, count(mail, "correo sin leer", "correos sin leer"))
	}
	if len(msgs) > 0 {
		in = append(in, count(len(msgs), "conversación con mensajes nuevos", "conversaciones con mensajes nuevos"))
	}
	if len(in) > 0 {
		b.WriteString("\nTienes " + joinY(in) + ".")
	}
	if l := n.toBuy(); len(l) > 0 {
		b.WriteString("\nEn la lista de la compra hay " + count(len(l), "cosa", "cosas") + ".")
	}
	return b.String()
}

// Search looks through everything.
func (n *Node) Search(text string, limit int) []Doc {
	want := strings.Fields(plain(text))
	if len(want) == 0 {
		return nil
	}
	fields := map[string][]string{"events": {"title", "place"}, "tasks": {"text", "notes"}, "notes": {"title", "text"}, "buy": {"text", "shop"}, "msgs": {"chat", "from", "fromName", "subject", "text"}, "money": {"text", "cat"}}
	var out []Doc
	for col, fs := range fields {
		for _, d := range n.S.List(col, nil) {
			var b strings.Builder
			for _, f := range fs {
				b.WriteString(plain(d.Str(f)) + " ")
			}
			hay := b.String()
			all := true
			for _, w := range want {
				if !strings.Contains(hay, w) {
					all = false
					break
				}
			}
			if all {
				d["col"] = col
				out = append(out, d)
			}
		}
	}
	when := func(d Doc) float64 { return max(d.Num("ts"), d.Num("created"), d.Num("added")) }
	sort.SliceStable(out, func(i, j int) bool { return when(out[i]) > when(out[j]) })
	if len(out) > limit {
		out = out[:limit]
	}
	return out
}
