package core

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"
)

// What the phone brings and asks for: the messages that arrive as notifications, and what its widgets show.

// ChatMsg is a message as a notification of WhatsApp, Telegram and the like gives it.
type ChatMsg struct {
	App   string `json:"app"`
	Chat  string `json:"chat"`
	Group bool   `json:"group"`
	From  string `json:"from"`
	Text  string `json:"text"`
	TS    int64  `json:"ts"`
	Out   bool   `json:"out"`
	Key   string `json:"key"`
}

// isMe says that a name is not a name, but how WhatsApp and others sign what is written by whoever has the phone.
func isMe(name string) bool {
	switch strings.ToLower(strings.TrimSpace(name)) {
	case "you", "tú":
		return true
	}
	return false
}

func chatID(app, chat, from string, ts int64, text string) string {
	return "w" + shortHash(app, chat, from, fmt.Sprint(ts), text)
}

// sent says that a message of one's own is already there: Milop notes down the ones that it sends.
func (n *Node) sent(app, text string, ts float64, in func(chat string) bool) bool {
	return len(n.S.List("msgs", func(d Doc) bool {
		return d.Bool("out") && d.Str("app") == app && d.Str("text") == text && in(d.Str("chat")) && abs(d.Num("ts")-ts) < 5*60e3
	})) > 0
}

// mendChats puts right what the versions before 1.32 kept wrong: they took "You" for the name of somebody, with a
// conversation of its own where the messages of the others were copied too.
func (n *Node) mendChats() {
	own := Doc{"from": "", "out": true, "read": true}
	for _, d := range n.S.List("msgs", func(d Doc) bool {
		return d.Str("kind") == "chat" && !d.Bool("out") && isMe(d.Str("from")) && !isMe(d.Str("chat"))
	}) {
		if n.sent(d.Str("app"), d.Str("text"), d.Num("ts"), func(chat string) bool { return chat == d.Str("chat") }) {
			_ = n.S.Delete("msgs", d.ID())
		} else {
			_, _ = n.S.Put("msgs", d.ID(), own)
		}
	}
	for _, d := range n.S.List("msgs", func(d Doc) bool { return d.Str("kind") == "chat" && isMe(d.Str("chat")) }) {
		from := d.Str("from")
		if !d.Bool("out") && from != "" && !isMe(from) { // of somebody else: it goes to their conversation
			id := chatID(d.Str("app"), from, from, int64(d.Num("ts")), d.Str("text"))
			if n.S.Get("msgs", id) == nil {
				if _, err := n.S.Put("msgs", id, Doc{"kind": "chat", "app": d.Str("app"), "chat": from, "group": false, "from": from, "text": d.Str("text"), "ts": d.Num("ts"), "out": false, "read": d.Bool("read"), "key": d.Str("key")}); err != nil {
					continue
				}
			}
			_ = n.S.Delete("msgs", d.ID())
		} else if n.sent(d.Str("app"), d.Str("text"), d.Num("ts"), func(chat string) bool { return !isMe(chat) }) {
			_ = n.S.Delete("msgs", d.ID())
		} else if !d.Bool("out") { // to whom it was, nobody knows any more
			_, _ = n.S.Put("msgs", d.ID(), own)
		}
	}
}

// DropChat takes a conversation away from Milop, in all the devices. In its own app it stays.
func (n *Node) DropChat(app, chat string) error {
	for _, d := range n.S.List("msgs", func(d Doc) bool {
		return d.Str("kind") == "chat" && d.Str("app") == app && d.Str("chat") == chat
	}) {
		if err := n.S.Delete("msgs", d.ID()); err != nil {
			return err
		}
	}
	return nil
}

// AddChat keeps new messages. The same one comes again with every notification of its conversation, so what is
// already here is left as it is, read or not.
func (n *Node) AddChat(l []ChatMsg) int {
	fresh := 0
	for _, m := range l {
		m.Text = strings.TrimSpace(m.Text)
		if m.Text == "" || m.Chat == "" || m.App == "" || isMe(m.Chat) {
			continue
		}
		if isMe(m.From) {
			m.From, m.Out = "", true
		}
		if m.Out && n.sent(m.App, m.Text, float64(m.TS), func(chat string) bool { return chat == m.Chat }) {
			continue
		}
		id := chatID(m.App, m.Chat, m.From, m.TS, m.Text)
		if n.S.Get("msgs", id) != nil {
			continue
		}
		if _, err := n.S.Put("msgs", id, Doc{"kind": "chat", "app": m.App, "chat": clip(m.Chat, 200), "group": m.Group, "from": clip(m.From, 200), "text": clip(m.Text, 8000), "ts": m.TS, "out": m.Out, "read": m.Out, "key": m.Key}); err == nil && !m.Out {
			fresh++
		}
	}
	return fresh
}

func abs(v float64) float64 {
	if v < 0 {
		return -v
	}
	return v
}

// Widget gathers what the widgets show, for the day and the month looked at.
func (n *Node) Widget(sel, month string) Doc {
	now, today := n.clock(), n.today()
	day, err := time.ParseInLocation(dayFmt, sel, n.loc)
	if err != nil || sel < today && month == "" {
		sel, day = today, now
	}
	m, err := time.ParseInLocation("2006-01", month, n.loc)
	if err != nil {
		m = time.Date(day.Year(), day.Month(), 1, 0, 0, 0, 0, n.loc)
	}
	open := sortTasks(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }))
	byDay := map[string][]Doc{}
	for _, t := range open {
		byDay[t.Str("date")] = append(byDay[t.Str("date")], t)
	}
	// One day of the strip or the month: what is on it, in short.
	cell := func(t time.Time) Doc {
		date := t.Format(dayFmt)
		items := []Doc{}
		for _, e := range n.EventsOn(date) {
			items = append(items, Doc{"t": e.Str("title"), "c": e.Str("color")})
		}
		for _, x := range byDay[date] {
			items = append(items, Doc{"t": x.Str("text"), "c": "task"})
		}
		return Doc{"date": date, "n": t.Day(), "wd": string([]rune(weekdays[t.Weekday()])[:3]), "today": date == today, "sel": date == sel, "out": t.Month() != m.Month(), "items": items}
	}
	out := Doc{"today": today, "sel": sel, "month": m.Format("2006-01"), "monthName": capital(months[m.Month()-1]) + " " + fmt.Sprint(m.Year()),
		"title": capital(weekdays[now.Weekday()]) + " " + fmt.Sprint(now.Day()), "sub": months[now.Month()-1], "now": now.Hour()*60 + now.Minute(), "look": "laguna"}
	if d := n.S.Get("settings", "look"); d != nil && d.Str("mode") != "" {
		out["look"] = d.Str("mode")
	}
	var week, cells []Doc
	for i := range 7 {
		week = append(week, cell(now.AddDate(0, 0, i)))
	}
	first := m.AddDate(0, 0, -(int(m.Weekday())+6)%7)
	for i := range 42 {
		t := first.AddDate(0, 0, i)
		if i == 35 && t.Month() != m.Month() {
			break
		}
		cells = append(cells, cell(t))
	}
	out["week"], out["cells"] = week, cells

	// The band with the hours of today.
	marks := []Doc{}
	for _, e := range n.EventsOn(today) {
		if e.Str("start") != "" {
			marks = append(marks, Doc{"at": minutes(e.Str("start")), "t": e.Str("start"), "c": e.Str("color")})
		}
	}
	for _, t := range byDay[today] {
		if t.Str("time") != "" {
			marks = append(marks, Doc{"at": minutes(t.Str("time")), "t": t.Str("time"), "c": "task"})
		}
	}
	out["marks"] = marks
	if p, set := n.home(); set {
		if w := n.S.Get("_weather", fmt.Sprintf("%.2f,%.2f", p.Lat, p.Lon)); w != nil && float64(now.UnixMilli())-w.Num("at") < 12*3600*1000 {
			out["temp"], out["sky"], out["code"] = fmt.Sprintf("%.0f°", w.Num("temp")), w.Str("text"), w.Num("code")
			days, _ := w["days"].([]any)
			for _, x := range days {
				if d, ok := x.(map[string]any); ok && Doc(d).Str("date") == today {
					out["min"], out["max"] = fmt.Sprintf("%.0f°", Doc(d).Num("min")), fmt.Sprintf("%.0f°", Doc(d).Num("max"))
					out["up"], out["down"] = minutes(Doc(d).Str("sunrise")), minutes(Doc(d).Str("sunset"))
				}
			}
		}
	}

	rows := []Doc{}
	head := func(s string) { rows = append(rows, Doc{"k": "head", "text": s}) }
	event := func(e Doc, date string) {
		r := Doc{"k": "event", "id": e.ID(), "time": e.Str("start"), "text": e.Str("title"), "c": e.Str("color")}
		var sub []string
		if e.Str("end") != "" && e.Str("start") != "" {
			sub = append(sub, "Hasta las "+e.Str("end"))
		} else if e.Str("start") == "" {
			sub = append(sub, "Todo el día")
		}
		if e.Str("place") != "" {
			sub = append(sub, e.Str("place"))
		}
		r["sub"] = strings.Join(sub, ", ")
		if date == today && e.Str("start") != "" && e.Str("endDate") == "" {
			clock := now.Format("15:04")
			end := e.Str("end")
			if end == "" {
				end = e.Str("start")
			}
			r["past"] = end < clock
			r["now"] = e.Str("start") <= clock && clock < end
		}
		rows = append(rows, r)
	}
	task := func(t Doc) {
		sub := ""
		if d := t.Str("date"); d != "" && d < today {
			sub = "Se quedó atrás: " + sayDay(d, now)
		} else if r := sayRepeat(t.Str("repeat")); r != "" {
			sub = capital(r)
		}
		rows = append(rows, Doc{"k": "task", "id": t.ID(), "time": t.Str("time"), "text": t.Str("text"), "sub": sub, "late": t.Str("date") < today && t.Str("date") != "", "prio": t.Bool("prio")})
	}
	list := func(date string) int {
		evs, ts := n.EventsOn(date), byDay[date]
		if date == today {
			for _, t := range open {
				if d := t.Str("date"); d != "" && d < today {
					task(t)
				}
			}
		}
		type item struct {
			at string
			fn func()
		}
		var l []item
		for _, e := range evs {
			l = append(l, item{e.Str("start"), func() { event(e, date) }})
		}
		for _, t := range ts {
			at := t.Str("time")
			if at == "" {
				at = "~"
			}
			l = append(l, item{at, func() { task(t) }})
		}
		sort.SliceStable(l, func(i, j int) bool { return l[i].at < l[j].at })
		for _, x := range l {
			x.fn()
		}
		return len(l)
	}
	if sel != today {
		head(capital(sayDay(sel, now)))
	}
	before := len(rows)
	list(sel)
	if len(rows) == before {
		rows = append(rows, Doc{"k": "none", "text": "Nada apuntado."})
	}
	if sel == today {
		tom := now.AddDate(0, 0, 1).Format(dayFmt)
		if len(n.EventsOn(tom))+len(byDay[tom]) > 0 {
			head("Mañana")
			list(tom)
		}
		if l := byDay[""]; len(l) > 0 {
			head("Sin fecha")
			for _, t := range l[:min(6, len(l))] {
				task(t)
			}
		}
	}
	out["rows"] = rows
	buy := []Doc{}
	for _, b := range n.toBuy() {
		s := b.Str("text")
		if b.Num("qty") > 1 {
			s += fmt.Sprintf(" ×%.0f", b.Num("qty"))
		}
		buy = append(buy, Doc{"k": "buy", "id": b.ID(), "text": s})
	}
	out["buy"] = buy

	// Who has written and is waiting: one line for each, newest first.
	type who struct {
		name, text, app, id string
		ts                  float64
		count               int
	}
	seen := map[string]*who{}
	for _, d := range n.S.List("msgs", func(d Doc) bool { return !d.Bool("read") && !d.Bool("bulk") && !d.Bool("out") }) {
		k, w := d.Str("app")+"|"+d.Str("chat"), who{name: d.Str("chat"), text: d.Str("text"), app: d.Str("app"), id: d.Str("app") + "|" + d.Str("chat"), ts: d.Num("ts")}
		if d.Str("kind") == "mail" {
			k, w = d.ID(), who{name: d.Str("fromName"), text: d.Str("subject"), app: "mail", id: d.ID(), ts: d.Num("ts")}
			if w.name == "" {
				w.name = d.Str("from")
			}
		} else if f := d.Str("from"); f != "" && f != d.Str("chat") {
			w.text = f + ": " + w.text
		}
		if old := seen[k]; old == nil {
			w.count = 1
			seen[k] = &w
		} else {
			old.count++
			if w.ts > old.ts {
				w.count = old.count
				*old = w
			}
		}
	}
	var people []*who
	for _, w := range seen {
		people = append(people, w)
	}
	sort.Slice(people, func(i, j int) bool { return people[i].ts > people[j].ts })
	inbox := []Doc{}
	for _, w := range people {
		if len(inbox) == 8 {
			break
		}
		inbox = append(inbox, Doc{"k": "msg", "id": w.id, "time": n.clockOf(w.ts), "text": w.name, "sub": clip(strings.ReplaceAll(w.text, "\n", " "), 120), "app": w.app, "count": w.count})
	}
	out["inbox"], out["unread"] = inbox, len(people)
	out["due"] = len(byDay[today])
	for d, l := range byDay {
		if d != "" && d < today {
			out["due"] = out["due"].(int) + len(l)
		}
	}
	// What comes next today, for the bar.
	clock := now.Format("15:04")
	for _, e := range n.EventsOn(today) {
		if e.Str("start") >= clock {
			out["next"] = e.Str("start") + " " + e.Str("title")
			break
		}
	}
	return out
}

func (n *Node) clockOf(ms float64) string {
	t := time.UnixMilli(int64(ms)).In(n.loc)
	if t.Format(dayFmt) == n.today() {
		return t.Format("15:04")
	}
	return string([]rune(weekdays[t.Weekday()])[:3])
}

func minutes(clock string) int {
	t, err := time.Parse("15:04", clock)
	if err != nil {
		return 0
	}
	return t.Hour()*60 + t.Minute()
}

// Ask is an order from outside the pages: the widgets and the voice of the phone.
func (n *Node) Ask(ctx context.Context, text string, voice bool) (Doc, error) {
	return n.AskWith(ctx, text, nil, voice)
}

// AskWith is the same about some files, as the interface sends them.
func (n *Node) AskWith(ctx context.Context, text string, files []any, voice bool) (Doc, error) {
	l, err := takePapers(files)
	if err != nil {
		return nil, err
	}
	r, err := n.brain.ask(ctx, askIn{Text: text, Voice: voice, Log: true, Files: l}, true)
	if err != nil {
		return nil, err
	}
	return Doc{"text": r.Text, "props": r.Props, "view": r.View, "cards": r.Cards}, nil
}

// RefreshWeather gets the forecast when the one at hand is old, for the widgets.
func (n *Node) RefreshWeather() {
	if p, set := n.home(); set {
		ctx, stop := context.WithTimeout(n.ctx, 15*time.Second)
		defer stop()
		_, _ = n.Forecast(ctx, p)
	}
}

// SyncNow is one round with the other devices.
func (n *Node) SyncNow() int {
	ctx, stop := context.WithTimeout(n.ctx, 20*time.Second)
	defer stop()
	return n.SyncAll(ctx)
}

// Snooze puts a reminder off. One that repeats keeps its hour, so it gets another for this time only.
func (n *Node) Snooze(id string, mins int) error {
	d := n.S.Get("tasks", id)
	if d == nil {
		return errGone
	}
	t := n.clock().Add(time.Duration(mins) * time.Minute)
	f := Doc{"date": t.Format(dayFmt), "time": t.Format("15:04")}
	if d.Str("repeat") != "" {
		f["text"], f["done"], f["created"] = d.Str("text"), false, n.now().UnixMilli()
		id = NewID(12)
	}
	_, err := n.S.Put("tasks", id, f)
	return err
}

// Quick keeps something written in a hurry: a task (the usual), an appointment, something to buy or an expense.
func (n *Node) Quick(kind, text, date string) (any, error) {
	text = strings.TrimSpace(text)
	if text == "" {
		return nil, errors.New("no has escrito nada")
	}
	switch kind {
	case "buy":
		_, err := n.AddBuy(reItems.Split(text, -1))
		return Doc{"ok": true}, err
	case "event":
		w, left, _ := parseWhen(text, n.clock())
		if w.Date == "" || !w.Said && date != "" {
			w.Date = date
		}
		return n.AddEvent(left, w, "")
	case "spend":
		r, err := n.byRules(n.ctx, askIn{Text: "he gastado " + text})
		if r == nil && err == nil {
			err = errors.New("escribe el importe y en qué, por ejemplo: 12,50 en gasolina")
		}
		return r, err
	}
	w, left, found := parseWhen(text, n.clock())
	if !found {
		left = trimTitle(text)
	}
	return n.AddTask(left, w)
}
