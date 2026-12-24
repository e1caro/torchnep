package core

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"regexp"
	"sort"
	"strings"
	"time"
)

// What Milop does with the phone and the computers besides keeping their records: calling, opening apps, music, the
// torch, taking the person somewhere, alarms.

// phoneOf is the phone an order is for: the one it is given to, else the one there is.
func (n *Node) phoneOf(device string) string {
	if device == "" {
		device = n.ID
	}
	first := ""
	for _, d := range n.Devices() {
		if d.Str("kind") != "movil" {
			continue
		}
		if d.ID() == device {
			return device
		}
		if first == "" || d.Bool("online") && d.ID() != n.ID {
			first = d.ID()
		}
	}
	return first
}

var errNoPhone = errors.New("para eso hace falta el móvil con Milop emparejado")

// onPhone has the phone do something now. It is not left for later: a call or a torch an hour after makes no sense.
func (n *Node) onPhone(ctx context.Context, in askIn, action string, args Doc) (string, error) {
	ph := n.phoneOf(in.Device)
	if ph == "" {
		return "", errNoPhone
	}
	msg, err := n.Control(ctx, ph, action, args)
	if errors.Is(err, errOffline) {
		return "", errors.New("ahora no llego al móvil")
	}
	return msg, err
}

// theDevice is where something is opened: the one that was named, or the one that was asked.
func (n *Node) theDevice(in askIn, named string) string {
	at := in.Device
	if at == "" {
		at = n.ID
	}
	d := n.S.Get("devices", at)
	switch named = plain(named); {
	case named == "":
		if d == nil { // asked from somewhere with no screen, like Alexa
			return n.ID
		}
		return at
	case strings.Contains(named, "movil") || strings.Contains(named, "telefono"):
		return n.phoneOf(at)
	}
	if d != nil && d.Str("kind") == "pc" {
		return at
	}
	if d, err := n.pc(""); err == nil {
		return d.ID()
	}
	return ""
}

// callRule calls somebody of the contacts, or a place of the map after asking.
func (n *Node) callRule(ctx context.Context, who string, in askIn, sure bool) (*reply, error) {
	who = strings.TrimSpace(who)
	if number := digits(who); len(number) >= 3 && len(number) >= len(strings.ReplaceAll(who, " ", ""))-1 {
		if !sure {
			return n.askCall(who, number)
		}
		msg, err := n.onPhone(ctx, in, "call", Doc{"number": number, "name": who})
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	}
	said, err := n.onPhone(ctx, in, "contact", Doc{"name": who})
	if err != nil && (errors.Is(err, errNoPhone) || strings.Contains(err.Error(), "ahora no llego")) {
		return nil, err
	}
	if err == nil && said != "" {
		l := strings.Split(said, "\n")
		if len(l) > 1 {
			var names []string
			for _, x := range l {
				name, _, _ := strings.Cut(x, "\t")
				names = append(names, name)
			}
			return say("", "Hay varios: %s. ¿A quién llamo?", joinY(names))
		}
		name, number, _ := strings.Cut(l[0], "\t")
		if !sure {
			return n.askCall(name, number)
		}
		msg, err := n.onPhone(ctx, in, "call", Doc{"number": number, "name": name})
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	}
	if d, e := n.theSite(ctx, who, in.Device); e == nil && d != nil && d.Str("tel") != "" && related(who, d.Str("title")) {
		r, err := n.askCall(d.Str("title"), d.Str("tel"))
		if err == nil {
			r.Cards = []Doc{d}
		}
		return r, err
	}
	if err != nil {
		return nil, err
	}
	return say("", "No encuentro a %s en tus contactos.", capital(who))
}

func (n *Node) askCall(name, number string) (*reply, error) {
	p, err := n.propose("call", "Llamar a "+name, number, Doc{"number": digits(number), "name": name})
	if err != nil {
		return nil, err
	}
	return &reply{Text: "¿Llamo a " + name + "?", Props: []string{p.ID()}, By: "milop"}, nil
}

func digits(s string) string {
	return strings.Map(func(r rune) rune {
		if r >= '0' && r <= '9' || r == '+' || r == '*' || r == '#' {
			return r
		}
		return -1
	}, s)
}

// goRule shows the way to a place.
func (n *Node) goRule(ctx context.Context, to string, in askIn) (*reply, error) {
	to = strings.TrimSpace(to)
	how := ""
	low := plain(to)
	for k, v := range map[string]string{" andando": "w", " a pie": "w", " caminando": "w", " en bici": "b", " en coche": "d", " en transporte publico": "r", " en metro": "r", " en autobus": "r", " en bus": "r"} {
		if strings.HasSuffix(low, k) {
			how, to = v, strings.TrimSpace(string([]rune(to)[:len([]rune(to))-len(k)]))
		}
	}
	name := to
	me := n.Setting("me")
	if w := plain(to); w == "casa" || w == "mi casa" {
		if me.Str("street") == "" {
			return say("ajustes", "No sé dónde vives. Ponlo en Ajustes, en «Encargos en la web».")
		}
		to = strings.TrimSpace(me.Str("street") + ", " + me.Str("cp") + " " + me.Str("city"))
		name = "casa"
	} else if d := best(n.S.List("events", func(d Doc) bool { return d.Str("place") != "" && d.Str("date") >= n.today() }), "title", to); d != nil {
		to, name = d.Str("place"), d.Str("title") // «llévame a la cita con el dentista»
	}
	link := "https://www.google.com/maps/dir/?api=1&destination=" + url.QueryEscape(to)
	if m := map[string]string{"w": "walking", "b": "bicycling", "d": "driving", "r": "transit"}[how]; m != "" {
		link += "&travelmode=" + m
	}
	at := n.theDevice(in, "")
	args, action := Doc{"url": link}, "open"
	if d := n.S.Get("devices", at); d != nil && d.Str("kind") == "movil" {
		action, args = "go", Doc{"to": to, "how": how, "url": link}
	}
	if _, err := n.Control(ctx, at, action, args); err != nil {
		return nil, err
	}
	return say("", "Te abro el camino a %s.", name)
}

// appRule opens a program, an app or one of the parts of Milop.
func (n *Node) appRule(ctx context.Context, name, where string, in askIn) (*reply, error) {
	name = strings.TrimSpace(name)
	low := plain(name)
	if v := map[string]string{"agenda": "agenda", "calendario": "agenda", "tareas": "tareas", "lista de la compra": "compra", "compra": "compra", "notas": "notas", "gastos": "gastos", "ajustes": "ajustes", "mensajes": "bandeja", "correo": "bandeja", "bandeja": "bandeja", "habitos": "habitos"}[strings.TrimPrefix(strings.TrimPrefix(strings.TrimPrefix(low, "la "), "el "), "los ")]; v != "" && where == "" {
		n.Show(v, "")
		return say(v, "Aquí tienes.")
	}
	at := n.theDevice(in, where)
	if at == "" {
		return nil, errNoPhone
	}
	if reSite.MatchString(low) {
		if !strings.Contains(name, "://") {
			name = "https://" + name
		}
		if _, err := n.Control(ctx, at, "open", Doc{"url": name}); err != nil {
			return nil, err
		}
		return say("", "Abierto.")
	}
	msg, err := n.Control(ctx, at, "app", Doc{"name": name})
	if err != nil {
		return nil, err
	}
	return say("", "%s", msg)
}

// App is something installed on a device.
type App struct{ Name, ID string }

// ReadApps reads a list with a name and what opens it on every line.
func ReadApps(s string) []App {
	var out []App
	for _, l := range strings.Split(strings.ReplaceAll(s, "\r", ""), "\n") {
		if name, id, ok := strings.Cut(l, "\t"); ok && name != "" && id != "" {
			out = append(out, App{strings.TrimSpace(name), strings.TrimSpace(id)})
		}
	}
	return out
}

// what people call some programs, and what these call themselves.
var appNames = map[string][]string{"navegador": {"google chrome", "firefox", "microsoft edge", "brave"}, "chrome": {"google chrome"}, "correo": {"outlook", "thunderbird", "correo"}, "word": {"word"}, "explorador": {"explorador de archivos", "file explorer", "files"},
	"explorador de archivos": {"explorador de archivos", "file explorer", "files"}, "calculadora": {"calculadora", "calculator"}, "bloc de notas": {"bloc de notas", "notepad"}, "configuracion": {"configuracion", "settings"}, "camara": {"camara", "camera"}, "fotos": {"fotos", "photos"},
	"terminal": {"terminal", "simbolo del sistema", "command prompt"}, "musica": {"spotify", "youtube music", "reproductor multimedia"}, "paint": {"paint"}, "tienda": {"microsoft store"}}

// FindApp picks the one that was asked for: by its name, by how it begins, or by a word of it.
func FindApp(l []App, said string) *App {
	want := strings.TrimSpace(reArticle.ReplaceAllString(plain(said), ""))
	names := append([]string{want}, appNames[want]...)
	for _, fits := range []func(have, want string) bool{
		func(h, w string) bool { return h == w },
		strings.HasPrefix,
		func(h, w string) bool { return strings.Contains(" "+h+" ", " "+w+" ") },
		func(h, w string) bool {
			return len(w) > 3 && strings.Contains(strings.ReplaceAll(h, " ", ""), strings.ReplaceAll(w, " ", ""))
		},
	} {
		for _, w := range names {
			for i := range l {
				if h := plain(l[i].Name); w != "" && fits(h, w) && !strings.HasPrefix(h, "uninstall") && !strings.HasPrefix(h, "desinstalar") {
					return &l[i]
				}
			}
		}
	}
	return nil
}

var reArticle = regexp.MustCompile(`^(?:el|la|los|las|mi) `)

var reSite = regexp.MustCompile(`^(?:https?://)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|es|org|net|eu|info|io|tv|cat|gal|eus|app|dev|gob\.es)(?:/\S*)?$`)

// musicRule plays something, or moves within what is already playing.
func (n *Node) musicRule(ctx context.Context, what, app string, in askIn) (*reply, error) {
	at := n.theDevice(in, "")
	d := n.S.Get("devices", at)
	if d == nil {
		return nil, errNoPhone
	}
	app = plain(strings.TrimSpace(app))
	if d.Str("kind") == "movil" {
		msg, err := n.Control(ctx, at, "music", Doc{"text": what, "app": app})
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	}
	link := "https://music.youtube.com/search?q=" + url.QueryEscape(what)
	name := "YouTube Music"
	if strings.Contains(app, "spotify") {
		link, name = "https://open.spotify.com/search/"+url.PathEscape(what), "Spotify"
	} else if strings.Contains(app, "youtube") && !strings.Contains(app, "music") {
		link, name = "https://www.youtube.com/results?search_query="+url.QueryEscape(what), "YouTube"
	}
	if _, err := n.Control(ctx, at, "open", Doc{"url": link}); err != nil {
		return nil, err
	}
	return say("", "Te abro %s en %s.", what, name)
}

// ---- alarms ----

// AddAlarm sets one for the next time it is that hour, or for a day, or for every so many.
func (n *Node) AddAlarm(w When, label string) (Doc, error) {
	if w.Time == "" {
		return nil, errors.New("dime a qué hora")
	}
	now := n.clock()
	date := w.Date
	if date == "" || !w.Said && w.Repeat == "" {
		date = n.today()
		if w.Time <= now.Format("15:04") {
			date = now.AddDate(0, 0, 1).Format(dayFmt)
		}
	}
	for _, d := range n.S.List("alarms", nil) { // the same one again is not two
		if d.Str("time") == w.Time && d.Str("repeat") == w.Repeat && (w.Repeat != "" || d.Str("date") == date) {
			return d, nil
		}
	}
	return n.S.Add("alarms", Doc{"date": date, "time": w.Time, "repeat": w.Repeat, "label": capital(strings.TrimSpace(label)), "created": n.now().UnixMilli()})
}

// AlarmAgain is the five minutes more. The one that has sounded, by the id of its notice, goes unless it repeats.
func (n *Node) AlarmAgain(notice, label string, mins int) error {
	if id, ok := strings.CutPrefix(notice, "a-"); ok {
		id, _, _ = strings.Cut(id, "@") // the time it was for
		if d := n.S.Get("alarms", id); d != nil && d.Str("repeat") == "" {
			_ = n.S.Delete("alarms", id)
		}
	}
	t := n.clock().Add(time.Duration(mins) * time.Minute)
	if label == "Alarma" {
		label = ""
	}
	_, err := n.AddAlarm(When{Date: t.Format(dayFmt), Time: t.Format("15:04"), Said: true}, label)
	return err
}

// alarmOn says whether an alarm sounds on a day.
func (n *Node) alarmOn(d Doc, date string) bool {
	if d.Str("date") == date {
		return true
	}
	return d.Str("repeat") != "" && date > d.Str("date") && happens(Doc{"date": d.Str("date"), "repeat": d.Str("repeat")}, date, n.loc)
}

// alarms are the ones still to sound.
func (n *Node) alarms() []Doc {
	now := n.clock().Format(dayFmt + " 15:04")
	l := n.S.List("alarms", func(d Doc) bool { return d.Str("repeat") != "" || d.Str("date")+" "+d.Str("time") > now })
	sort.SliceStable(l, func(i, j int) bool { return l[i].Str("time") < l[j].Str("time") })
	return l
}

func (n *Node) alarmLine(d Doc) string {
	s := "a las " + d.Str("time")
	if r := sayRepeat(d.Str("repeat")); r != "" {
		if d.Str("repeat") == "semana" {
			t, _ := time.ParseInLocation(dayFmt, d.Str("date"), n.loc)
			r = "cada " + weekdays[t.Weekday()]
		}
		s += ", " + r
	} else {
		s = sayDay(d.Str("date"), n.clock()) + " " + s
	}
	if d.Str("label") != "" {
		s += " (" + d.Str("label") + ")"
	}
	return s
}

func (n *Node) sayAlarms() string {
	l := n.alarms()
	if len(l) == 0 {
		return "No hay ninguna alarma puesta."
	}
	var p []string
	for _, d := range l {
		p = append(p, "- "+capital(n.alarmLine(d)))
	}
	return count(len(l), "alarma", "alarmas") + ":\n" + strings.Join(p, "\n")
}

func (n *Node) alarmRule(text, label string) (*reply, error) {
	w, left, ok := parseWhen(text, n.clock())
	if !ok || w.Time == "" {
		return say("", "¿A qué hora la pongo?")
	}
	if m := rePlainHour.FindStringSubmatch(plain(text)); m != nil && !reDayPart.MatchString(plain(text)) && number(m[1]) < 13 {
		n.whichHalf(&w)
	}
	if label == "" {
		label = reFor.ReplaceAllString(left, "")
	}
	d, err := n.AddAlarm(w, label)
	if err != nil {
		return nil, err
	}
	where := ""
	if n.phoneOf("") == "" {
		where = " Suena en este ordenador si está encendido."
	}
	return say("hoy", "Alarma puesta: %s.%s", n.alarmLine(d), where)
}

// whichHalf settles what "a las 7" means for an alarm: whoever says it at noon means seven in the morning, and whoever
// says "a las 4" at three, this very afternoon.
func (n *Node) whichHalf(w *When) {
	h, m := number(strings.TrimPrefix(w.Time[:2], "0")), w.Time[2:]
	am, pm := h%12, h%12+12
	at := func(h int) string { return fmt.Sprintf("%02d%s", h, m) }
	w.Time = at(am)
	if w.Said || w.Repeat != "" {
		if am < 5 {
			w.Time = at(pm)
		}
		return
	}
	now := n.clock()
	if left := pm*60 + minutes("00"+m) - now.Hour()*60 - now.Minute(); left > 0 && left <= 5*60 || am == 0 {
		w.Time = at(pm)
	}
}

var (
	rePlainHour = regexp.MustCompile(`\ba las? (` + numWord + `)\b`)
	reDayPart   = regexp.MustCompile(`\b(?:de la (?:manana|tarde|noche|madrugada)|del mediodia|[ap]\.?m\.?)(?:\b|$)`)
	reFor       = regexp.MustCompile(`^(?i:para|de|que diga|llamada?|con el nombre(?: de)?)\s+`)
)

// dropAlarm takes away the one that was named, or all.
func (n *Node) dropAlarm(text string) (*reply, error) {
	l := n.alarms()
	if len(l) == 0 {
		return say("", "No hay ninguna alarma puesta.")
	}
	low := plain(text)
	var gone []Doc
	if strings.Contains(low, "todas") || len(l) == 1 && strings.TrimSpace(low) == "" {
		gone = l
	} else if w, _, ok := parseWhen(text, n.clock()); ok && w.Time != "" {
		for _, d := range l {
			if d.Str("time") == w.Time || rePlainHour.MatchString(low) && !reDayPart.MatchString(low) && d.Str("time")[2:] == w.Time[2:] && (number(w.Time[:2])+12)%24 == number(strings.TrimPrefix(d.Str("time")[:2], "0")) {
				gone = append(gone, d)
			}
		}
	} else if d := best(l, "label", text); d != nil {
		gone = []Doc{d}
	}
	if len(gone) == 0 {
		return say("", "¿Cuál quito? %s", n.sayAlarms())
	}
	for _, d := range gone {
		if err := n.S.Delete("alarms", d.ID()); err != nil {
			return nil, err
		}
	}
	if len(gone) > 1 {
		return say("", "Quitadas %s.", count(len(gone), "alarma", "alarmas"))
	}
	return say("", "Quitada la alarma %s.", n.alarmLine(gone[0]))
}
