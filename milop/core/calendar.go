package core

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/teambition/rrule-go"
)

// Appointments come from three places: made in Milop, read from the phone's own calendar (which already holds the
// person's Google, Samsung or other calendars), and read from calendar addresses (iCal links).

func shortHash(parts ...string) string {
	h := sha256.Sum256([]byte(strings.Join(parts, "\x00")))
	return hex.EncodeToString(h[:])[:20]
}

// replaceEvents makes the events of a source exactly the given ones.
func (n *Node) replaceEvents(src string, evs map[string]Doc) error {
	for _, d := range n.S.List("events", func(d Doc) bool { return d.Str("src") == src }) {
		if _, still := evs[d.ID()]; !still {
			if err := n.S.Delete("events", d.ID()); err != nil {
				return err
			}
		}
	}
	for id, d := range evs {
		d["src"] = src
		if _, err := n.S.Put("events", id, d); err != nil {
			return err
		}
	}
	return nil
}

// PhoneEvent is an appointment as the phone's calendar gives it, one for each time it happens.
type PhoneEvent struct {
	ID     int64  `json:"id"`
	Begin  int64  `json:"begin"`
	End    int64  `json:"end"`
	AllDay bool   `json:"allDay"`
	Title  string `json:"title"`
	Place  string `json:"place"`
	Cal    string `json:"cal"`
	Color  string `json:"color"`
}

func (n *Node) SetPhoneEvents(evs []PhoneEvent) error {
	mine := map[string]bool{} // the ones Milop itself wrote there
	for _, d := range n.S.List("events", func(d Doc) bool { return d.Str("src") == "milop" && d.Str("ph") != "" }) {
		mine[d.Str("ph")] = true
	}
	out := map[string]Doc{}
	for _, e := range evs {
		ph := fmt.Sprint(e.ID)
		if mine[ph] {
			continue
		}
		loc := n.loc
		if e.AllDay {
			loc = time.UTC // whole days are kept from midnight to midnight UTC
		}
		a, b := time.UnixMilli(e.Begin).In(loc), time.UnixMilli(e.End).In(loc)
		title := e.Title
		if title == "" {
			title = "(Sin título)"
		}
		d := span(a, b, e.AllDay)
		d["title"], d["place"], d["cal"], d["color"], d["ph"] = title, e.Place, e.Cal, e.Color, ph
		out["p-"+shortHash(ph, fmt.Sprint(e.Begin))] = d
	}
	return n.replaceEvents("movil", out)
}

func span(a, b time.Time, allDay bool) Doc {
	d := Doc{"date": a.Format(dayFmt), "start": "", "end": "", "endDate": nil}
	if b.Before(a) {
		b = a
	}
	last := b
	if b.After(a) {
		last = b.Add(-time.Second) // until midnight is not the next day
	}
	if last.Format(dayFmt) != a.Format(dayFmt) {
		d["endDate"] = last.Format(dayFmt)
	}
	if !allDay {
		d["start"], d["end"] = a.Format("15:04"), b.Format("15:04")
	}
	return d
}

// ---- iCal links ----

func (n *Node) calendarLoop() {
	for {
		for _, d := range n.S.List("calendars", nil) {
			_ = n.ReadCalendar(n.ctx, d)
		}
		if !n.wait(30 * time.Minute) {
			return
		}
	}
}

func (n *Node) ReadCalendar(ctx context.Context, cal Doc) error {
	link := strings.Replace(cal.Str("url"), "webcal://", "https://", 1)
	if !strings.HasPrefix(link, "https://") && !strings.HasPrefix(link, "http://127.0.0.1") {
		return errors.New("la dirección del calendario tiene que empezar por https://")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
	if err != nil {
		return errors.New("esa dirección no es válida")
	}
	res, err := n.http.Do(req)
	if err != nil {
		return errors.New("no se puede leer ese calendario ahora")
	}
	defer res.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(res.Body, 20<<20))
	if err != nil || res.StatusCode != http.StatusOK || !strings.Contains(string(raw), "BEGIN:VCALENDAR") {
		return errors.New("en esa dirección no hay ningún calendario")
	}
	now := n.clock()
	evs := map[string]Doc{}
	for _, d := range parseICS(string(raw), n.loc, now.AddDate(0, 0, -31), now.AddDate(1, 0, 0)) {
		d["cal"], d["color"] = cal.Str("name"), cal.Str("color")
		id := "i-" + shortHash(cal.ID(), d.Str("uid"), d.Str("date"), d.Str("start"))
		delete(d, "uid")
		evs[id] = d
	}
	return n.replaceEvents("ics:"+cal.ID(), evs)
}

type icsProp struct {
	name   string
	params map[string]string
	value  string
}

func icsLines(text string) []icsProp {
	text = strings.NewReplacer("\r\n ", "", "\r\n\t", "", "\n ", "", "\n\t", "", "\r\n", "\n").Replace(text)
	var out []icsProp
	for _, l := range strings.Split(text, "\n") {
		quoted, colon := false, -1
		for i, r := range l {
			if r == '"' {
				quoted = !quoted
			} else if r == ':' && !quoted {
				colon = i
				break
			}
		}
		if colon < 0 {
			continue
		}
		ps := strings.Split(l[:colon], ";")
		p := icsProp{name: strings.ToUpper(ps[0]), value: strings.TrimRight(l[colon+1:], "\r"), params: map[string]string{}}
		for _, x := range ps[1:] {
			if k, v, ok := strings.Cut(x, "="); ok {
				p.params[strings.ToUpper(k)] = strings.Trim(v, `"`)
			}
		}
		out = append(out, p)
	}
	return out
}

func icsTime(p icsProp, loc *time.Location) (time.Time, bool, error) {
	v := strings.TrimSpace(p.value)
	if p.params["VALUE"] == "DATE" || len(v) == 8 {
		t, err := time.ParseInLocation("20060102", v, loc)
		return t, true, err
	}
	if strings.HasSuffix(v, "Z") {
		t, err := time.Parse("20060102T150405Z", v)
		return t.In(loc), false, err
	}
	in := loc
	if z := p.params["TZID"]; z != "" {
		if l, err := time.LoadLocation(z); err == nil {
			in = l
		}
	}
	t, err := time.ParseInLocation("20060102T150405", v, in)
	return t, false, err
}

var icsText = strings.NewReplacer(`\n`, "\n", `\N`, "\n", `\,`, ",", `\;`, ";", `\\`, `\`)

// parseICS answers every time an event of the calendar happens between two moments.
func parseICS(text string, loc *time.Location, from, to time.Time) []Doc {
	type event struct {
		uid, title, place, rule, status string
		start, end                      time.Time
		allDay                          bool
		out                             map[int64]bool // days left out of the series
		rdates                          []time.Time
		recur                           time.Time // this one stands in for that day of the series
		dur                             time.Duration
	}
	var all []*event
	var e *event
	depth := 0
	for _, p := range icsLines(text) {
		switch p.name {
		case "BEGIN":
			if p.value == "VEVENT" {
				e = &event{out: map[int64]bool{}}
				depth = 0
			} else if e != nil {
				depth++ // an alarm inside the event
			}
			continue
		case "END":
			if p.value == "VEVENT" && e != nil {
				if !e.start.IsZero() {
					all = append(all, e)
				}
				e = nil
			} else if e != nil {
				depth--
			}
			continue
		}
		if e == nil || depth > 0 {
			continue
		}
		switch p.name {
		case "UID":
			e.uid = p.value
		case "SUMMARY":
			e.title = icsText.Replace(p.value)
		case "LOCATION":
			e.place = icsText.Replace(p.value)
		case "STATUS":
			e.status = p.value
		case "RRULE":
			e.rule = p.value
		case "DTSTART":
			e.start, e.allDay, _ = icsTime(p, loc)
		case "DTEND":
			e.end, _, _ = icsTime(p, loc)
		case "DURATION":
			e.dur = icsDuration(p.value)
		case "RECURRENCE-ID":
			e.recur, _, _ = icsTime(p, loc)
		case "EXDATE", "RDATE":
			for _, v := range strings.Split(p.value, ",") {
				if t, _, err := icsTime(icsProp{params: p.params, value: v}, loc); err == nil {
					if p.name == "EXDATE" {
						e.out[t.Unix()] = true
					} else {
						e.rdates = append(e.rdates, t)
					}
				}
			}
		}
	}
	moved := map[string]map[int64]bool{}
	for _, e := range all {
		if !e.recur.IsZero() {
			if moved[e.uid] == nil {
				moved[e.uid] = map[int64]bool{}
			}
			moved[e.uid][e.recur.Unix()] = true
		}
	}
	var out []Doc
	for _, e := range all {
		if e.status == "CANCELLED" {
			continue
		}
		length := e.dur
		if !e.end.IsZero() {
			length = e.end.Sub(e.start)
		} else if length == 0 && e.allDay {
			length = 24 * time.Hour
		}
		days := 0
		if e.allDay {
			days = int((length + 12*time.Hour) / (24 * time.Hour)) // a day may have 23 or 25 hours
		}
		starts := []time.Time{e.start}
		if e.rule != "" && e.recur.IsZero() {
			if opt, err := rrule.StrToROption(e.rule); err == nil {
				opt.Dtstart = e.start
				if r, err := rrule.NewRRule(*opt); err == nil {
					starts = r.Between(from.Add(-length), to, true)
				}
			}
		}
		starts = append(starts, e.rdates...)
		for _, s := range starts {
			if e.recur.IsZero() && (e.out[s.Unix()] || moved[e.uid][s.Unix()]) {
				continue
			}
			f := s.Add(length)
			if e.allDay {
				f = s.AddDate(0, 0, max(1, days))
			}
			if f.Before(from) || s.After(to) {
				continue
			}
			d := span(s.In(loc), f.In(loc), e.allDay)
			title := e.title
			if title == "" {
				title = "(Sin título)"
			}
			d["title"], d["place"], d["uid"] = title, e.place, e.uid
			out = append(out, d)
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		return out[i].Str("date")+out[i].Str("start") < out[j].Str("date")+out[j].Str("start")
	})
	return out
}

func icsDuration(s string) time.Duration {
	var d time.Duration
	num := 0
	timed := false
	for _, r := range s {
		switch {
		case r >= '0' && r <= '9':
			num = num*10 + int(r-'0')
			continue
		case r == 'T':
			timed = true
		case r == 'W':
			d += time.Duration(num) * 7 * 24 * time.Hour
		case r == 'D':
			d += time.Duration(num) * 24 * time.Hour
		case r == 'H':
			d += time.Duration(num) * time.Hour
		case r == 'M' && timed:
			d += time.Duration(num) * time.Minute
		case r == 'S':
			d += time.Duration(num) * time.Second
		}
		num = 0
	}
	return d
}
