package core

import (
	"context"
	"fmt"
	"strings"
	"time"
)

// Reminders are worked out from the records on each device by itself, so they sound even when it is alone.

type due struct {
	at time.Time
	n  Notice
}

const lateBy = 20 * time.Minute // a device that was asleep still tells what came due in this time

func (n *Node) lead() time.Duration {
	if m, ok := n.Setting("reminders")["lead"].(float64); ok && m >= 0 && m <= 1440 {
		return time.Duration(m) * time.Minute
	}
	return 15 * time.Minute
}

// dues lists what has to be told between two moments.
func (n *Node) dues(from, to time.Time) []due {
	var out []due
	put := func(at time.Time, x Notice) {
		if !at.Before(from) && at.Before(to) {
			x.ID += "@" + at.Format("0102-1504")
			out = append(out, due{at, x})
		}
	}
	at := func(date, clock string) (time.Time, bool) {
		t, err := time.ParseInLocation(dayFmt+" 15:04", date+" "+clock, n.loc)
		return t, err == nil
	}
	for _, d := range n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") && d.Str("time") != "" && d.Str("date") != "" }) {
		if t, ok := at(d.Str("date"), d.Str("time")); ok {
			put(t, Notice{ID: "t-" + d.ID(), Title: d.Str("text"), Body: "Recordatorio de las " + d.Str("time"), View: "tareas"})
		}
	}
	lead := n.lead()
	for day := from.AddDate(0, 0, -1); !day.After(to.AddDate(0, 0, 2)); day = day.AddDate(0, 0, 1) {
		date := day.In(n.loc).Format(dayFmt)
		for _, d := range n.EventsOn(date) {
			if d.Str("start") == "" || d.Str("endDate") != "" && d.Str("date") != date {
				continue
			}
			if t, ok := at(date, d.Str("start")); ok {
				body := "Empieza a las " + d.Str("start")
				if d.Str("place") != "" {
					body += " en " + d.Str("place")
				}
				put(t.Add(-lead), Notice{ID: "e-" + d.ID(), Title: d.Str("title"), Body: body, View: "agenda"})
			}
		}
		if b := n.Setting("briefing"); b.Bool("on") && b.Str("time") != "" {
			if t, ok := at(date, b.Str("time")); ok {
				put(t, Notice{ID: "briefing", Title: "Tu día", View: "hoy"})
			}
		}
	}
	for _, d := range n.S.List("alarms", nil) {
		for day := from.AddDate(0, 0, -1); !day.After(to.AddDate(0, 0, 1)); day = day.AddDate(0, 0, 1) {
			date := day.In(n.loc).Format(dayFmt)
			if t, ok := at(date, d.Str("time")); ok && n.alarmOn(d, date) {
				label := d.Str("label")
				if label == "" {
					label = "Alarma"
				}
				// It is the phone that wakes people up; a computer sounds only when there is none.
				put(t, Notice{ID: "a-" + d.ID(), Title: label, Body: "Son las " + d.Str("time"), View: "hoy", Ring: n.opt.Kind == "movil" || n.phoneOf("") == ""})
			}
		}
	}
	for _, d := range n.S.List("timers", nil) {
		label := d.Str("label")
		if label == "" {
			label = "Temporizador"
		}
		put(time.UnixMilli(int64(d.Num("end"))).In(n.loc), Notice{ID: "c-" + d.ID(), Title: label, Body: "Se ha acabado el tiempo (" + sayDuration(time.Duration(d.Num("secs"))*time.Second) + ")", View: "hoy", Ring: true})
	}
	return out
}

// Tick tells what has come due and has not been told on this device yet.
func (n *Node) Tick() {
	now := n.clock()
	for _, d := range n.dues(now.Add(-lateBy), now.Add(time.Second)) {
		if n.S.Get("_told", d.n.ID) != nil {
			continue
		}
		_, _ = n.S.Put("_told", d.n.ID, Doc{"ts": now.UnixMilli()})
		if strings.HasPrefix(d.n.ID, "briefing") {
			ctx, stop := context.WithTimeout(n.ctx, 15*time.Second)
			d.n.Body = n.Briefing(ctx)
			stop()
		}
		n.notify(d.n)
	}
	old := float64(now.Add(-48 * time.Hour).UnixMilli())
	if l := n.S.List("_told", func(d Doc) bool { return d.Num("ts") < old }); len(l) > 200 {
		n.S.Forget("_told", func(d Doc) bool { return d.Num("ts") < old })
	}
	for _, d := range n.S.List("timers", func(d Doc) bool { return d.Num("end") < float64(now.Add(-time.Hour).UnixMilli()) }) {
		_ = n.S.Delete("timers", d.ID())
	}
	gone := now.Add(-time.Hour).Format(dayFmt + " 15:04")
	for _, d := range n.S.List("alarms", func(d Doc) bool { return d.Str("repeat") == "" && d.Str("date")+" "+d.Str("time") < gone }) {
		_ = n.S.Delete("alarms", d.ID())
	}
	n.refill(now)
}

// NextWake answers when this device should look again at the latest: the phone sets an alarm for it.
func (n *Node) NextWake() time.Time {
	now := n.clock()
	next := now.Add(24 * time.Hour)
	for _, d := range n.dues(now.Add(time.Second), next) {
		if d.at.Before(next) {
			next = d.at
		}
	}
	return next
}

// refill puts what is bought every so many days back on the shopping list.
func (n *Node) refill(now time.Time) {
	for _, d := range n.S.List("buy", func(d Doc) bool { return d.Bool("done") && d.Num("every") > 0 && d.Str("last") != "" }) {
		t, err := time.ParseInLocation(dayFmt, d.Str("last"), n.loc)
		if err != nil || now.Before(t.AddDate(0, 0, int(d.Num("every")))) {
			continue
		}
		_, _ = n.S.Put("buy", d.ID(), Doc{"done": false, "added": now.UnixMilli()})
		n.notify(Notice{ID: "b-" + d.ID(), Title: "Toca comprar " + d.Str("text"), Body: fmt.Sprintf("Lo compras cada %.0f días. Ya está en la lista.", d.Num("every")), View: "compra"})
	}
}

func (n *Node) reminderLoop() {
	for {
		n.Tick()
		// On the minute, or sooner when a timer runs out before.
		wait := time.Until(time.Now().Truncate(time.Minute).Add(time.Minute))
		if next := n.NextWake(); next.Sub(n.clock()) < wait {
			wait = max(200*time.Millisecond, next.Sub(n.clock()))
		}
		if !n.wait(wait) {
			return
		}
	}
}
