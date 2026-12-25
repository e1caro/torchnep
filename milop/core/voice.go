package core

import (
	"context"
	"regexp"
	"strconv"
	"strings"
	"unicode"
)

// Voice is what a computer hears and speaks with. The core only passes on what is said on both sides; the work is
// done by package voice, on the phone too, if the person wants it: Android has its own.
type Voice interface {
	Info() Doc
	Do(ctx context.Context, in Doc) error
}

func (n *Node) SetVoice(v Voice) {
	n.mu.Lock()
	n.voice = v
	n.mu.Unlock()
}

func (n *Node) theVoice() Voice {
	n.mu.Lock()
	defer n.mu.Unlock()
	return n.voice
}

// Emit tells the windows that are open.
func (n *Node) Emit(kind string, v any) { n.events.send(kind, v) }

// Heard is the answer to something said to this computer.
type Heard struct {
	Say  string
	More bool // it is a question: what comes next is the answer to it
	Look bool // part of the answer is to be seen or pressed in the window
}

const yes = `si|vale|claro|adelante|hazlo|hazla|envialo|enviaselo|envia|mandalo|mandaselo|manda|de acuerdo|ok|okey|okay|perfecto|correcto|exacto|eso es|asi es|esta bien|por supuesto|dale|venga|confirmo|confirmalo|confirmado|acepto|pagalo|compralo|reservalo|borralo|borrala|apagalo|llamalo|llamala`

var (
	// The whole of it has to be a yes: "manda un mensaje a Ana" or "vale, ¿qué tengo mañana?" are something else, and
	// what waits may be a payment. For a no it is enough that it begins like one.
	reYes  = regexp.MustCompile(`^(?:` + yes + `)(?:[ ,.]+(?:` + yes + `|que si|por favor|gracias|milop|ya|todo|ahora|confirma|quiero|puedes|bien|muy bien|sigue|paga|compra|reserva|borra|apaga|llama|(?:el|la) (?:pago|compra|reserva|mensaje|correo|cita|encargo|pedido|tarea)))*$`)
	reNo   = regexp.MustCompile(`^(?:no\b.*|(?:claro |mejor |que )+(?:que )?no\b.*|ni hablar|(?:cancela|cancelalo|cancelala|dejalo|olvidalo|nada|para)(?:[ ,.]+(?:eso|esto|todo|ya|mejor|gracias|no|nada|dejalo|por favor|milop|(?:el|la) (?:pago|compra|reserva|mensaje|correo|encargo|pedido)))*)$`)
	reHush = regexp.MustCompile(`^(?:nada|callate|calla|para|silencio|dejalo|olvidalo|da igual)$`)
)

// Hear is an order said aloud. What needs a yes is asked, and the next thing said may be that yes.
func (n *Node) Hear(ctx context.Context, text string) (Heard, error) {
	text = strings.TrimRight(text, " .,;:") // the full stop is of who wrote it down, not of who said it
	low := strings.Trim(plain(text), " .,;:!¡?¿")
	n.mu.Lock()
	asked := n.asked
	n.asked = ""
	n.mu.Unlock()
	if asked != "" && len(strings.Fields(low)) <= 5 {
		if yes, no := reYes.MatchString(low), reNo.MatchString(low); yes || no {
			msg, err := n.Confirm(ctx, asked, yes && !no, nil)
			return Heard{Say: msg}, err
		}
	}
	if d := n.lastProp(); d != nil && d.Str("kind") == "web" && low != "" {
		r, err := n.brain.ask(ctx, askIn{Text: text, Voice: true, Log: true, Stream: "voz"}, true)
		if err != nil {
			return Heard{}, err
		}
		return Heard{Say: r.Text}, nil
	}
	if low == "" || reHush.MatchString(low) {
		return Heard{}, nil
	}
	r, err := n.brain.ask(ctx, askIn{Text: text, Voice: true, Log: true, Stream: "voz"}, true)
	if err != nil {
		return Heard{}, err
	}
	out := Heard{Say: r.Text, More: strings.HasSuffix(strings.TrimSpace(r.Text), "?")}
	for _, id := range r.Props {
		d := n.S.Get("props", id)
		switch d.Str("kind") {
		case "", "web": // an errand says by itself when it needs something
		case "cart":
			out.Look = true
		default:
			if d.Str("kind") == "mail" {
				out.Say = "Tengo listo el correo: " + d.Str("title") + ". Dice: " + textOf(d) + ". ¿Lo envío?"
			} else if !strings.Contains(out.Say, "?") {
				out.Say += " ¿Lo hago?"
			}
			out.More = true
			n.mu.Lock()
			n.asked = id
			n.mu.Unlock()
			return out, nil
		}
	}
	return out, nil
}

// People are the names this device is likely to hear: those of who writes to its owner.
func (n *Node) People() []string {
	seen, out := map[string]bool{}, []string{}
	l := n.S.List("msgs", func(d Doc) bool { return !d.Bool("bulk") })
	for i := len(l) - 1; i >= 0 && len(out) < 30; i-- {
		who := l[i].Str("fromName")
		if who == "" {
			who = l[i].Str("chat")
		}
		f := strings.Fields(who)
		if len(f) == 0 || len([]rune(f[0])) < 4 || seen[f[0]] || strings.IndexFunc(f[0], func(r rune) bool { return !unicode.IsLetter(r) }) >= 0 {
			continue
		}
		seen[f[0]] = true
		out = append(out, f[0])
	}
	return out
}

var (
	reSayClock = regexp.MustCompile(`(?i)(^|[ ,(\n])((?:a )?las? )?(\d{1,2}):(\d\d)\b`)
	reEuros    = regexp.MustCompile(`(\d+)(?:,(\d\d?))? ?€`)
	reLinks    = regexp.MustCompile(`https?://\S+`)
	reDegree   = regexp.MustCompile(`(-?\d+) ?°C?`)
)

// sayHour says 18:30 as «las 6 y media de la tarde». before is the «a las» that was already there, if any.
func sayHour(before string, h, min int) string {
	part := ""
	switch {
	case h == 0:
		part = " de la noche"
	case h < 6:
		part = " de la madrugada"
	case h == 12:
		part = " del mediodía"
	case h > 20:
		part = " de la noche"
	case h > 12:
		part = " de la tarde"
	}
	if h = h % 12; h == 0 {
		h = 12
	}
	the, hour := "las ", strconv.Itoa(h)
	if h == 1 {
		the, hour = "la ", "una"
	}
	if low := strings.ToLower(before); low == "" || strings.HasPrefix(low, "a") {
		the = "a " + the
	}
	if before != "" && before[0] < 'a' {
		the = capital(the)
	}
	switch min {
	case 0:
	case 15:
		hour += " y cuarto"
	case 30:
		hour += " y media"
	default:
		hour += " y " + strconv.Itoa(min)
	}
	return the + hour + part
}

// closest is the person whose name is nearest to one that was heard wrong; the name itself when none is near.
func (n *Node) closest(who string) string {
	w, out, at := plain(who), who, 0
	for _, p := range n.People() {
		q := plain(p)
		if d := distance(w, q); d <= (len(q)+1)/3 && (at == 0 || d < at) {
			out, at = p, d
		}
	}
	return out
}

// distance is how many letters have to change to make b of a.
func distance(a, b string) int {
	row := make([]int, len(b)+1)
	for j := range row {
		row[j] = j
	}
	for i := range len(a) {
		diag := row[0]
		row[0] = i + 1
		for j := range len(b) {
			up := row[j+1]
			cost := diag
			if a[i] != b[j] {
				cost++
			}
			row[j+1] = min(cost, up+1, row[j]+1)
			diag = up
		}
	}
	return row[len(b)]
}

// Aloud makes a written answer sound as one would say it.
func Aloud(s string) string {
	s = strings.NewReplacer(":\n- ", ".\n", "\n- ", ".\n").Replace(s) // each thing of a list, a sentence
	s = reLinks.ReplaceAllString(spoken(s), "un enlace")
	s = reSayClock.ReplaceAllStringFunc(s, func(m string) string {
		p := reSayClock.FindStringSubmatch(m)
		h, _ := strconv.Atoi(p[3])
		min, _ := strconv.Atoi(p[4])
		if h > 23 || min > 59 {
			return m
		}
		return p[1] + sayHour(p[2], h, min)
	})
	s = reEuros.ReplaceAllStringFunc(s, func(m string) string {
		p := reEuros.FindStringSubmatch(m)
		if c, _ := strconv.Atoi((p[2] + "0")[:min(2, len(p[2])+1)]); p[2] != "" && c > 0 {
			return p[1] + " euros con " + strconv.Itoa(c)
		}
		return p[1] + " euros"
	})
	s = reDegree.ReplaceAllString(s, "$1 grados")
	s = strings.NewReplacer(" %", " por ciento", "%", " por ciento", " km/h", " kilómetros por hora", " h ", " horas ", " min.", " minutos.", "WhatsApp", "guásap", "Wifi", "güifi").Replace(s)
	return strings.Map(func(r rune) rune {
		if unicode.Is(unicode.So, r) || unicode.Is(unicode.Sk, r) || r == 0xFE0F || r == 0x200D || r == '*' || r == '_' {
			return -1
		}
		return r
	}, s)
}
