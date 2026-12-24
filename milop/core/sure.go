package core

import (
	"context"
	"fmt"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode"
)

// Much of an errand needs no thinking: the day, the hour and how many are in what the person asked, their details are
// known, and after the basket comes the till. Doing that here is quicker than asking the model, and it is right: a small
// one says that it has put four people when it has not, and makes up a telephone number.

// trip is what is known of an errand while it lasts.
type trip struct {
	n         *Node
	what      string            // as it was asked
	said      string            // all the person has said about it, in plain words
	data      map[string]string // their details, and what they have answered
	day, hour string
	people    int

	buys, books, many bool

	basket  bool            // something has been put in it
	paid    string          // the total agreed to
	agreed  bool            // the person has said yes to the last button
	before  string          // the page when it was pressed
	done    map[string]bool // each thing done here is done once: if it does not take, the model sees to it
	queue   []*step         // what goes before anything else
	written []string        // what has been filled in since the last button, which there is no need to fill in again
	ticked  []string        // what has been accepted because the page demands it
	picked  bool            // the hour is chosen
	slot    string          // ...and this is the one that was pressed, in the words of the page
	turns   int             // times the window has been left to the person to sign in
	claims  int             // times the model has said it was done when it was not
}

var (
	reShops   = regexp.MustCompile(`\b(?:compra\w*|comprame|pide|pideme|pedir\w*|encarga\w*|consigue\w*)\b`)
	reNoTill  = regexp.MustCompile(`\b(?:cesta|carrito|carro|sin (?:comprar|pagar|pedir)|no (?:lo |la |los |las )?(?:compr\w+|pagu\w+|pid\w+))\b`)
	reSeveral = regexp.MustCompile(` (?:y|e) |;|\bvari[ao]s\b|\blista\b`)
	reHowMany = regexp.MustCompile(`\b(?:para|somos|seremos|seriamos|vamos|iremos|de) (\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b(?: (\w+))?`)
	reParty   = regexp.MustCompile(`\b(?:personas?|comensales?|asistentes?|invitados?|pax|people|guests?|adultos?|party size|cuantos sois)\b`)
	reFree    = regexp.MustCompile(`^(?:ver|buscar|consultar|comprobar|mostrar) (?:las |la )?(?:horas?|horarios?|mesas?|disponibilidad|huecos)\b`)
	reWay     = regexp.MustCompile(`^(?:reservar?|reservas|reservar? (?:una |tu )?mesa|reservar? online|pedir cita|cita previa)$`)
	reAdd     = regexp.MustCompile(`^(?:anadir|anade|agregar|agrega|meter|poner|echar|add)(?:$|\b.*\b(?:cesta|carrito|carro|bolsa|cart|basket|bag)\b)`)
	reBasket  = regexp.MustCompile(`^(?:ver |ir (?:a|al) )?(?:la |el |mi |tu |shopping )?(?:cesta|carrito|carro|bolsa|cart|basket|bag)\b[ \d()]*$`)
	reExtra   = regexp.MustCompile(`\b(?:seguros?|garantia|proteccion|proteger|protege|suscri\w+|prueba gratis|prueba gratuita|prime|premium|financia\w*|donativo|propina)\b`)
	reAds     = regexp.MustCompile(`\b(?:ofertas|novedades|publicidad|promocion\w*|newsletter|boletin|comercial\w*|marketing)\b`)
	reRefuse  = regexp.MustCompile(`^(?:no\b|sin |ahora no|rechaz|continuar sin|quitar|eliminar)`)
	reTerms   = regexp.MustCompile(`\b(?:privacidad|condiciones|terminos|aviso legal|politica|proteccion de datos|normas|cancelacion|privacy|terms)\b`)
	reGuest   = regexp.MustCompile(`\b(?:invitad[oa]|guest|sin (?:registr\w+|cuenta|identificar\w*))\b`)
	reSettled = regexp.MustCompile(`\b(?:pedido|reserva|compra|cita|order|booking)\b[^.\n]{0,40}\b(?:confirmad[oa]|realizad[oa]|recibid[oa]|completad[oa]|confirmed|received|complete)\b|\bgracias por (?:tu|su) (?:compra|pedido|reserva)\b|\b(?:hemos recibido|se ha realizado|se ha confirmado) (?:tu|su|el|la)\b|\blocalizador\b|\bnumero de (?:pedido|reserva)\b`)
	reClaims  = regexp.MustCompile(`\b(?:comprad[oa]s?|reservad[oa]s?|pedid[oa]s?|confirmad[oa]s?|encargad[oa]s?|reserva hecha|he hecho)\b`)
	reDashed  = regexp.MustCompile(`^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$`)
	reNumber  = regexp.MustCompile(`\d+`)
	reSlot    = regexp.MustCompile(`^(?:a las |mesa a las |las )?([01]?\d|2[0-3])[:.h]([0-5]\d) ?(?:h|horas)?\b.{0,24}$`)
	// What nobody but the person knows, and a model would make up.
	reOwn = regexp.MustCompile(`\b(?:dni|nie|nif|cif|pasaporte|documento de identidad|fecha de nacimiento|matricula|(?:numero|n) de (?:socio|cliente|expediente|poliza|tarjeta sanitaria|pedido|reserva|cuenta|abonado)|tarjeta sanitaria|poliza|localizador|cups)\b`)
)

var countWords = []string{"cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"}

func (n *Node) newTrip(what string) *trip {
	low := plain(what)
	t := &trip{n: n, what: what, said: low, data: n.myData(), done: map[string]bool{}}
	t.books = reBooked.MatchString(low)
	t.buys = !t.books && reShops.MatchString(low) && !reNoTill.MatchString(low)
	t.many = reSeveral.MatchString(low)
	if at, _, ok := parseWhen(what, n.clock()); ok {
		t.day, t.hour = at.Date, at.Time
	}
	t.count(low)
	return t
}

func (t *trip) count(low string) {
	if !t.books {
		return
	}
	for _, m := range reHowMany.FindAllStringSubmatch(low, -1) {
		if slices.Contains([]string{"noches", "noche", "dias", "dia", "horas", "hora", "de", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre", "semanas", "meses", "euros", "estrellas", "minutos"}, m[2]) {
			continue
		}
		if k, err := strconv.Atoi(m[1]); err == nil {
			t.people = k
		} else {
			t.people = slices.Index(countWords, m[1])
		}
		return
	}
}

// heard takes in what the person answers: it may change the day, the hour or how many they are.
func (t *trip) heard(text string) {
	low, day, hour, people := plain(text), t.day, t.hour, t.people
	defer func() {
		if t.day != day || t.hour != hour || t.people != people {
			t.slot = "" // what was chosen was for something else
		}
	}()
	t.said += "\n" + low
	if at, _, ok := parseWhen(text, t.n.clock()); ok {
		if at.Date != "" && (at.Time == "" || regexp.MustCompile(`\b(?:hoy|manana|pasado|lunes|martes|miercoles|jueves|viernes|sabado|domingo|dia|\d+ de)\b`).MatchString(low)) {
			t.day = at.Date
		}
		if at.Time != "" {
			// «A las 9», when the talk was of dinner, is at night.
			if h, _ := strconv.Atoi(at.Time[:2]); h < 12 && t.hour >= "12" && !strings.Contains(low, "manana") {
				at.Time = fmt.Sprintf("%02d%s", h+12, at.Time[2:])
			}
			t.hour = at.Time
		}
	}
	t.count(low)
}

// once says whether something is still to be done on this page, and takes it as done.
func (t *trip) once(v *View, what string) bool {
	at, _, _ := strings.Cut(v.URL, "#")
	if key := at + " " + what; !t.done[key] {
		t.done[key] = true
		return true
	}
	return false
}

// sure is the next step when there is no doubt about it, nil when the model has to think.
func (t *trip) sure(v *View, touched bool) *step {
	if len(t.queue) > 0 {
		s := t.queue[0]
		t.queue = t.queue[1:]
		if x := v.same(s.on); x != nil {
			s.N = x.N
			return s
		}
		t.queue = nil // the page is another one
	}
	if strings.HasPrefix(v.URL, t.n.urls.search) {
		return nil
	}
	if s := t.asked(v); s != nil {
		return s
	}
	if touched && !strings.Contains(v.Secret, "contraseña") {
		if s := t.details(v, func(x *Thing) bool { return true }); s != nil {
			return s
		}
	}
	if s := t.till(v); s != nil {
		return s
	}
	return t.last(v, touched)
}

// last goes for the button that closes it when all is in place and there is only one: pressing it asks the person first.
func (t *trip) last(v *View, touched bool) *step {
	switch {
	case t.agreed || v.Secret != "":
		return nil
	case t.buys && t.basket && !t.many && v.Pay && v.Total != "":
	case t.books && touched && t.picked && t.ready(v):
	default:
		return nil
	}
	var b *Thing
	for i := range v.Things {
		x := &v.Things[i]
		name := plain(x.Name)
		if x.Kind != "botón" || x.Off || !reFinal.MatchString(name) || reHarm.MatchString(name) || regexp.MustCompile(`\b(?:cancelar|anular|eliminar|borrar|suscri\w*|subscribe)\b`).MatchString(name) {
			continue
		}
		if b != nil || t.buys && regexp.MustCompile(`\b(?:compra\w* (?:ya|ahora)|buy|clic)\b`).MatchString(name) {
			return nil // which one is for the model to say
		}
		b = x
	}
	if b == nil {
		return nil
	}
	if queue, left := t.missing(v, b, &step{See: "Está todo puesto."}); len(left) > 0 {
		return nil
	} else if len(queue) > 0 {
		t.queue = queue[1:]
		s := queue[0]
		s.N = s.on.N
		return s
	}
	if !t.once(v, "botón final "+b.Name) {
		return nil
	}
	return &step{See: "Está todo puesto.", Do: "pulsar", N: b.N}
}

var reTells = regexp.MustCompile(`€|\d{1,2}:\d\d|\b(?:envio|entrega|recibe\w*|llega\w*|direccion|calle|visa|mastercard|amex|paypal|bizum|acabada en|terminada en|personas|comensales|mesa|cobra\w*|cancela\w*|reembols\w*|devolu\w*)\b`)

// tells are the lines of a page that say what one is agreeing to: what, how much, where to and with what it is paid.
func tells(v *View) string {
	var l []string
	for _, s := range strings.Split(v.Text, "\n") {
		s = strings.TrimSpace(s)
		if s == "" || strings.HasPrefix(s, "[") || strings.HasPrefix(s, "(") || len(s) > 160 || !reTells.MatchString(plain(s)) || slices.Contains(l, s) || slices.ContainsFunc(v.Things, func(x Thing) bool { return x.Name == s }) { // the name of a field alone says nothing
			continue
		}
		if l = append(l, s); len(l) == 8 {
			break
		}
	}
	return strings.Join(l, "\n")
}

// same is a thing of an earlier look as it is now: the numbers may have moved.
func (v *View) same(old *Thing) *Thing {
	if old == nil {
		return nil
	}
	if x := v.thing(old.N); x != nil && x.Name == old.Name && x.Kind == old.Kind {
		return x
	}
	for i := range v.Things {
		if x := &v.Things[i]; x.Name == old.Name && x.Kind == old.Kind {
			return x
		}
	}
	return nil
}

// asked fills in the day, the hour and how many they are.
func (t *trip) asked(v *View) *step {
	if !t.books {
		return nil
	}
	days := 0
	for i := range v.Things {
		if v.Things[i].Date {
			days++
		}
	}
	for i := range v.Things {
		x := &v.Things[i]
		if x.Off {
			continue
		}
		name := plain(x.Name)
		switch {
		case x.Date && days == 1 && t.day != "" && x.Val != t.day:
			if t.once(v, "día "+t.day) {
				return &step{See: "Pongo el día.", Do: "escribir", N: x.N, Text: t.day}
			}
		case x.Kind == "lista" && t.people > 0 && reParty.MatchString(name):
			if o := option(x, func(s string) bool { return leading(s) == t.people }); o != "" && o != x.Val && t.once(v, fmt.Sprint("personas ", t.people)) {
				return &step{See: "Pongo cuántos sois.", Do: "elegir", N: x.N, Text: o}
			}
		case x.Kind == "campo" && t.people > 0 && reParty.MatchString(name) && x.Data == "" && !x.Search:
			if leading(x.Val) != t.people && t.once(v, fmt.Sprint("personas ", t.people)) {
				return &step{See: "Pongo cuántos sois.", Do: "escribir", N: x.N, Text: strconv.Itoa(t.people)}
			}
		case x.Kind == "lista" && t.hour != "":
			if o := option(x, t.isHour); o != "" && o != x.Val && t.once(v, "hora "+t.hour) {
				t.picked = true
				return &step{See: "Pongo la hora.", Do: "elegir", N: x.N, Text: o}
			}
		case (x.Kind == "botón" || x.Kind == "opción" || x.Kind == "enlace") && !x.On && t.hour != "" && t.isHour(x.Name) && t.ready(v):
			if t.once(v, "hora "+t.day+t.hour) {
				t.picked = true
				return &step{See: "A las " + strings.TrimPrefix(t.hour, "0") + " hay sitio.", Do: "pulsar", N: x.N}
			}
		}
	}
	// With that filled in, what is free; and before, from the front page of the place, where one books.
	for i := range v.Things {
		x := &v.Things[i]
		// Asking again for the hours once one is chosen could let it go.
		if name := plain(x.Name); !x.Off && (t.slot == "" || t.slot != t.hour) && (x.Kind == "botón" && days == 1 && t.day != "" && reFree.MatchString(name) || x.Kind == "enlace" && days == 0 && reWay.MatchString(name)) && t.ready(v) && t.once(v, name+t.day+t.hour+strconv.Itoa(t.people)) {
			return &step{See: "Voy a ver qué hay libre.", Do: "pulsar", N: x.N}
		}
	}
	return nil
}

// ready says whether the day and how many they are do not contradict what was asked, where the page shows them.
func (t *trip) ready(v *View) bool {
	for i := range v.Things {
		x := &v.Things[i]
		if x.Date && t.day != "" && x.Val != "" && x.Val != t.day && t.dates(v) == 1 || x.Kind == "lista" && t.people > 0 && reParty.MatchString(plain(x.Name)) && leading(x.Val) != t.people {
			return false
		}
	}
	return true
}

func (t *trip) dates(v *View) int {
	k := 0
	for i := range v.Things {
		if v.Things[i].Date {
			k++
		}
	}
	return k
}

func (t *trip) isHour(s string) bool {
	s = strings.TrimPrefix(plain(strings.TrimSpace(s)), "a las ")
	s = strings.TrimSpace(strings.TrimRight(strings.TrimRight(s, " ."), "h"))
	return s != "" && (s == t.hour || "0"+s == t.hour || strings.Replace(s, ".", ":", 1) == t.hour)
}

func option(x *Thing, is func(string) bool) string {
	for _, o := range x.Opts {
		if o != "" && is(o) {
			return o
		}
	}
	return ""
}

// leading is the number something opens with: 4 in «4 personas» or «Mesa para 4».
func leading(s string) int {
	if k, err := strconv.Atoi(reNumber.FindString(s)); err == nil {
		return k
	}
	return -1
}

// details fills in what is known of the person. A form asks for two of them at least: one alone is mostly an address to
// send adverts to.
func (t *trip) details(v *View, which func(*Thing) bool) *step {
	kinds := map[int]map[string]bool{}
	for i := range v.Things {
		if x := &v.Things[i]; x.Data != "" {
			if kinds[x.Form] == nil {
				kinds[x.Form] = map[string]bool{}
			}
			kinds[x.Form][x.Data] = true
		}
	}
	for i := range v.Things {
		x := &v.Things[i]
		if x.Off || x.Data == "" || x.Val != "" || t.data[x.Data] == "" || len(kinds[x.Form]) < 2 && !x.Need || !which(x) || !t.once(v, "dato "+x.Data+" "+x.Name) {
			continue
		}
		return &step{See: "Pongo tus datos.", Do: "escribir", N: x.N, Text: "{" + x.Data + "}"}
	}
	return nil
}

// till goes from the basket to where it is paid.
func (t *trip) till(v *View) *step {
	if !t.buys || !t.basket || t.agreed {
		return nil
	}
	if strings.Contains(v.Secret, "contraseña") && t.turns < 2 {
		for i := range v.Things {
			if reGuest.MatchString(plain(v.Things[i].Name)) {
				return nil
			}
		}
		t.turns++
		return &step{See: "Hay que entrar en tu cuenta.", Do: "turno_usuario", Text: "Entra en tu cuenta de " + v.host() + " en la ventana."}
	}
	if t.many {
		return nil // there may be more to put in: the model knows
	}
	for _, re := range []*regexp.Regexp{regexp.MustCompile(`^(?:tramitar|(?:ir|pasar) (?:a|por) (?:la )?caja|checkout|proceed)`), reAhead, reBasket} {
		for i := range v.Things {
			x := &v.Things[i]
			name := plain(x.Name)
			if x.Off || x.Kind != "botón" && x.Kind != "enlace" || !re.MatchString(name) || re == reBasket && t.done["en la cesta"] {
				continue
			}
			if !t.once(v, "caja "+name) {
				continue
			}
			if re == reBasket {
				t.done["en la cesta"] = true
			}
			return &step{See: "Ya está en la cesta. Voy a pagar.", Do: "pulsar", N: x.N}
		}
	}
	return nil
}

// pressed takes note of what a button has done.
func (t *trip) pressed(x *Thing, changed bool) {
	t.written = nil
	if changed && reAdd.MatchString(plain(x.Name)) {
		t.basket = true
	}
}

// not are the actions that have no place now.
func (t *trip) not(v *View) []string {
	l := slices.Clone(t.written)
	for i := range v.Things {
		x := &v.Things[i]
		name := plain(x.Name)
		switch {
		case x.Idle,
			t.basket && !t.many && reAdd.MatchString(name),
			reExtra.MatchString(name) && !reRefuse.MatchString(name) && x.Kind != "enlace" && !reExtra.MatchString(t.said),
			x.Kind == "casilla" && !x.On && !x.Need && (reAds.MatchString(name) && !reTerms.MatchString(name)):
			l = append(l, x.act("pulsar"))
		}
	}
	if t.basket && !t.many {
		l = append(l, "buscar_en_internet", "abrir")
		for i := range v.Things {
			if x := &v.Things[i]; x.Search {
				l = append(l, x.act("escribir_y_buscar"), x.act("escribir"))
			}
		}
	}
	return l
}

// only are the actions left when what comes next is known: with the thing done, to tell it.
func (t *trip) only(v *View) []string {
	if t.agreed && v.URL+v.Text != t.before && reSettled.MatchString(plain(v.Text)) {
		return []string{"terminar"}
	}
	return nil
}

// first what is missing: before a button that sends a form, what the page demands. What Milop knows it fills in, what it
// does not know it asks, and what is left it says.
func (t *trip) missing(v *View, b *Thing, s *step) (queue []*step, left []string) {
	for i := range v.Things {
		x := &v.Things[i]
		if !x.Need || x.Off || x.Form != b.Form || x.Search {
			continue
		}
		switch {
		case x.Data != "" && t.once(v, "falta "+x.Data+" "+x.Name):
			queue = append(queue, &step{See: "Pongo tus datos.", Do: "escribir", Text: "{" + x.Data + "}", on: x})
		case x.Kind == "casilla" && !x.On && x.Data == "" && reTerms.MatchString(plain(x.Name)) && t.once(v, "falta "+x.Name):
			t.ticked = append(t.ticked, x.Name)
			queue = append(queue, &step{See: "Marco lo que la página obliga a aceptar.", Do: "pulsar", on: x})
		default:
			left = append(left, "«"+x.Name+"»")
		}
	}
	if len(left) == 0 && len(queue) > 0 {
		queue = append(queue, &step{See: s.See, Do: "pulsar", Text: s.Text, on: b})
	}
	return queue, left
}

// write settles what goes in a field. The details of the person are never made up: they are the ones they have given or,
// when there is none, the ones they answer now.
func (t *trip) write(ctx context.Context, id string, v *View, x *Thing, text string) (string, string, error) {
	for k, val := range t.data {
		text = strings.ReplaceAll(text, "{"+k+"}", val)
	}
	kind := x.Data
	if kind == "" && !x.Search && reOwn.MatchString(plain(x.Name)) {
		kind = "campo " + plain(x.Name)
	}
	if kind == "" {
		if strings.ContainsAny(text, "{}") {
			return "", "No hay ningún dato con ese nombre. Pregúntaselo al usuario.", nil
		}
		if x.Search || x.Date {
			return text, "", nil
		}
		for _, k := range reNumber.FindAllString(text, -1) {
			if len(k) > 4 && !strings.Contains(t.said, k) && !strings.Contains(v.Text, k) && !t.has(k) {
				return "", "Ese número no te lo ha dado nadie. Pregúntaselo al usuario.", nil
			}
		}
		return text, "", nil
	}
	if low := plain(strings.TrimSpace(text)); len(low) > 1 && !strings.Contains(low, "{") && (t.has(text) || strings.Contains(t.said, low)) {
		return text, "", nil
	}
	if t.data[kind] == "" {
		a, err := t.n.askErrand(ctx, id, "pregunta", "¿Qué pongo en «"+strings.TrimRight(x.Name, " *:")+"»?", "")
		if err != nil {
			return "", "", err
		}
		t.heard(a.text)
		t.data[kind] = tidy(kind, a.text)
	}
	return t.data[kind], "", nil
}

func (t *trip) has(text string) bool {
	low := plain(strings.TrimSpace(text))
	for _, v := range t.data {
		if plain(v) == low {
			return true
		}
	}
	return false
}

// tidy takes the telephone or the address out of the sentence it comes in.
func tidy(kind, text string) string {
	switch kind {
	case "telefono":
		if s := regexp.MustCompile(`\+?\d[\d .-]{7,}\d`).FindString(text); s != "" {
			return strings.NewReplacer(" ", "", ".", "", "-", "").Replace(s)
		}
	case "correo":
		if s := regexp.MustCompile(`[^\s,;<>]+@[^\s,;<>]+\.\w+`).FindString(text); s != "" {
			return s
		}
	}
	return strings.TrimSpace(text)
}

// form is what the page has in its fields when the person is asked: what is really there, not what the model says.
func (t *trip) form(v *View) []Doc {
	var l []Doc
	at, seen := 0, t.slot == "" // the hour goes after the day
	for i := range v.Things {
		x := &v.Things[i]
		name, val := strings.TrimRight(x.Name, " *:"), x.Val
		switch {
		case x.Search || name == "" || len(l) == 12:
			continue
		case x.Date && reDay.MatchString(val):
			val = spanishDay(val)
		case x.Kind == "campo" || x.Kind == "lista":
		case (x.Kind == "casilla" || x.Kind == "opción") && x.On:
			val = "sí"
		default:
			continue
		}
		if val != "" {
			l = append(l, Doc{"name": clip(name, 60), "value": clip(val, 90)})
			seen = seen || slotIn(val) == t.slot
			if x.Date {
				at = len(l)
			}
		}
	}
	// An hour that was a button leaves no field behind, and it is what the person looks at first.
	if !seen {
		l = slices.Insert(l, at, Doc{"name": "Hora", "value": t.slot})
	}
	return l
}

// slotIn is the hour that a button or a choice stands for, if it does.
func slotIn(name string) string {
	if m := reSlot.FindStringSubmatch(plain(strings.TrimSpace(name))); m != nil {
		return fmt.Sprintf("%02s:%s", m[1], m[2])
	}
	return ""
}

// chose keeps the hour that was chosen with a button. Looking at the hours again leaves none chosen.
func (t *trip) chose(x *Thing) {
	if !t.books {
		return
	}
	if s := slotIn(x.Name); s != "" {
		t.slot = s
	} else if reFree.MatchString(plain(x.Name)) {
		t.slot = ""
	}
}

// other says so when the hour chosen on the page is not the one the person said last.
func (t *trip) other() string {
	if t.slot == "" || t.hour == "" || t.slot == t.hour {
		return ""
	}
	return "La hora elegida son las " + t.slot + ", no las " + t.hour + "."
}

func spanishDay(date string) string {
	if d, err := time.Parse(dayFmt, date); err == nil {
		return fmt.Sprintf("%s, %d de %s", weekdays[d.Weekday()], d.Day(), months[d.Month()-1])
	}
	return date
}

// honest is what the model says to the person before the last button, if its figures are in the page or in what they said.
func (t *trip) honest(v *View, text string) string {
	all := map[string]bool{}
	in := v.Text + " " + v.Total + " " + t.said + " " + t.day + " " + t.hour
	for i := range v.Things {
		in += " " + v.Things[i].Val
	}
	for _, d := range t.data {
		in += " " + d
	}
	for _, k := range reNumber.FindAllString(in, -1) {
		all[strings.TrimLeft(k, "0")] = true
	}
	for _, k := range reNumber.FindAllString(text, -1) {
		if !all[strings.TrimLeft(k, "0")] {
			return ""
		}
	}
	if t.books && t.people > 0 { // «4 personas» with 2 in the form
		for i := range v.Things {
			if x := &v.Things[i]; reParty.MatchString(plain(x.Name)) && leading(x.Val) > 0 && leading(x.Val) != t.people {
				return ""
			}
		}
	}
	return strings.TrimFunc(text, unicode.IsSpace)
}
