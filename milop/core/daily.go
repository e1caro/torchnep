package core

import (
	"context"
	"errors"
	"fmt"
	"math"
	"math/rand/v2"
	"regexp"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Orders of every day that do not need a model: putting an appointment off, what comes next, how long until Christmas,
// taking back the last thing, and answering a greeting.

const (
	drop  = `(?:quita|quitame|borra|borrame|elimina|cancela|anula|suprime)`
	moves = `(?:cambia|cambiame|mueve|mueveme|pasa|pasame|retrasa|retrasame|adelanta|adelantame|aplaza|pospon|reprograma)`
)

var (
	reShift   = regexp.MustCompile(`^(.+?) (` + numWord + `|media) (minutos?|min|horas?|dias?|semanas?)( y media)?$`)
	reLead    = regexp.MustCompile(`^(?:la hora de(?:l)? |la fecha de(?:l)? )?(?:el |la |los |las |lo de(?:l)? |mi |mis )?(?:cita (?:de(?:l)? |con (?:el |la )?|en (?:el |la )?)|recordatorio (?:de(?:l)? )?|tarea (?:de(?:l)? )?)?`)
	reLeaveB  = regexp.MustCompile(` (?:al|a|para|de|del|en|hasta|por)$`)
	reMine    = regexp.MustCompile(` mi cumple(?:anos)?\b`)
	reNextOne = regexp.MustCompile(`^(?:mi |la )?(?:proxima|siguiente) (?:cita|reunion)$`)
	reCloser  = regexp.MustCompile(`^(?:adelanta)`)
	reAbout   = regexp.MustCompile(`^(?:tengo (?:algo|algun|alguna|planes|cita|citas|hueco|libre)|estoy (?:libre|ocupad[oa])|hay algo|` + moves + `|` + drop + `|(?:necesito|puedo|podria|debo|deberia) |he |ya |que |lanza|tira|traduce|deshaz)\b`)
)

// feasts are the days that have a name.
var feasts = map[string]string{"nochebuena": "12-24", "navidad": "12-25", "navidades": "12-25", "nochevieja": "12-31", "fin de ano": "12-31", "ano nuevo": "01-01", "reyes": "01-06", "reyes magos": "01-06", "dia de reyes": "01-06",
	"noche de reyes": "01-05", "san valentin": "02-14", "dia del padre": "03-19", "san juan": "06-23", "halloween": "10-31", "todos los santos": "11-01", "primavera": "03-20", "verano": "06-21", "otono": "09-22", "invierno": "12-21"}

// firstDaily are the ones that the others would take for something else.
func firstDaily() {
	on(please+moves+` (.+)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		return n.moveRule(m[1], reCloser.MatchString(plain(strings.TrimSpace(in.Text))))
	})
	on(please+add+`(?:(?: en (?:el calendario|la agenda|mi agenda|mi calendario)| al calendario| a (?:la agenda|mi agenda|mi calendario))[ ,:]*(?:que )?)(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.eventRule(m[1]) })
	on(please+add+` (.+?) (?:al calendario|a (?:la agenda|mi agenda|mi calendario))(.*)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return n.eventRule(m[1] + " " + m[2])
	})
	on(`(?:tengo (?:algo|planes|alguna cita|alguna reunion|citas?|algun plan)|estoy (?:libre|ocupad[oa])|tengo (?:libre|un hueco|hueco)|(?:que )?hay algo)(?: (?:en la agenda|en el calendario|apuntado))?(?: (?:para|de|en))?( .+)?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.agendaRule(ctx, strings.TrimSpace(m[1]))
	})
	on(`(?:(?:cual|cuando) es |dime |que |y )?(?:mi |la )?(?:proxima|siguiente) (?:cita|reunion|evento|cosa)(?: (?:que tengo|de la agenda|tengo))?|(?:que (?:es lo (?:siguiente|proximo)|tengo (?:ahora|despues|luego)|me toca(?: ahora)?|viene ahora))(?: que tengo)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("agenda", "%s", n.sayNext())
	})
	on(`(?:cuando|a que hora|que dia) (?:es|son|tengo|empieza|toca|cae|era|hay|sera) (?:el |la |los |las |mi |lo de(?:l)? )?(.+?)(?: (?:hoy|este ano))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if d, name := n.feast(m[1]); d != "" {
			return say("agenda", "%s es el %s.", capital(name), n.longDay(d))
		}
		if reMine.MatchString(plain(in.Text)) { // and nobody else's
			d := best(n.S.List("events", func(d Doc) bool {
				return regexp.MustCompile(`^(?:mi )?cumple(?:anos)?$`).MatchString(plain(d.Str("title")))
			}), "title", "cumpleanos")
			if d == nil && n.thinks() {
				return nil, nil
			} else if d == nil {
				return say("agenda", "No lo tengo apuntado.")
			}
			return say("agenda", "%s: %s.", d.Str("title"), n.eventWhen(n.nextLike(d.Str("title"))))
		}
		if d := n.nextLike(m[1]); d != nil {
			return say("agenda", "%s: %s.", d.Str("title"), n.eventWhen(d))
		}
		if d := best(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") && d.Str("date") != "" }), "text", m[1]); d != nil {
			return say("tareas", "%s: %s.", d.Str("text"), sayWhen(d.Str("date"), d.Str("time"), n.clock()))
		}
		if w, left, ok := parseWhen(m[1], n.clock()); ok && w.Said && len(left) < 3 && w.Time == "" {
			return say("", "Es %s.", n.longDay(w.Date))
		}
		return nil, nil
	})
	on(`(?:cuanto|cuantos dias|cuantas semanas|que) (?:falta|faltan|queda|quedan) (?:para|hasta) (?:el |la |los |las |que (?:sea|llegue|lleguen) (?:el |la |los |las )?)?(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.untilRule(m[1]) })
	on(please+`(?:apunta|apuntame|anota|anotame|anade|registra|mete|pon) (?:un |el |una )?(?:gasto|pago)(?: de)? (\d+(?:[.,]\d{1,2})?) ?(?:e|euros?|eur)?(?: (?:en|de|por|para) (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return n.spendRule(m[1], m[2])
	})
	on(`(?:cuanto (?:he gastado|llevo gastado|gaste|me he gastado|hemos gastado|llevamos gastado|se me ha ido))(?: (hoy|ayer|esta semana|este mes|el mes pasado|este ano))?(?: (?:en|de) (.+?))?(?: (hoy|ayer|esta semana|este mes|el mes pasado|este ano))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("gastos", "%s", n.saySpendIn(plain(m[1]+m[3]), m[2]))
	})
	on(`(?:ya )?he (comprado|cogido|traido) (?:ya )?(.+?)(?: por (\d+(?:[.,]\d{1,2})?) ?(?:e|euros?|eur)?)?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.boughtRule(m[2], m[3]) })
	on(`(?:ya )?(?:he|hemos) (?:ya )?([a-z]+(?:ado|ido)|hecho|puesto|escrito|visto|abierto|dicho|devuelto|roto) (?:ya )?(.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if plain(m[1]) == "gastado" || plain(m[1]) == "pagado" && regexp.MustCompile(`^(?:de )?\d`).MatchString(m[2]) {
			return nil, nil // money
		}
		open := n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") })
		for _, inf := range infinitives(plain(m[1])) {
			if d := best(open, "text", inf+" "+m[2]); d != nil {
				return doneRule(n, ctx, []string{"", d.Str("text")}, in)
			}
		}
		return nil, nil
	})
	on(please+`(?:vacia|limpia|borra|quita|elimina|tacha)(?: toda| todo(?: lo de)?)? (?:la |mi )?lista(?: de (?:la )?compras?)?|`+please+`(?:vacia|limpia) la compra`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		l := n.toBuy()
		if len(l) == 0 {
			return say("compra", "La lista de la compra ya está vacía.")
		}
		for _, d := range l {
			if _, err := n.S.Put("buy", d.ID(), Doc{"done": true}); err != nil {
				return nil, err
			}
		}
		n.canUndo("La lista de la compra vuelve a estar como estaba.", func() error {
			for _, d := range l {
				if _, err := n.S.Put("buy", d.ID(), Doc{"done": false}); err != nil {
					return err
				}
			}
			return nil
		})
		return say("compra", "He tachado todo lo de la lista, %s. Si ha sido sin querer, di «deshaz».", count(len(l), "cosa", "cosas"))
	})
	on(please+`(?:deshaz|deshacer|deshazlo|borralo|quitalo|cancelalo|anulalo)(?: (?:lo ultimo|eso|lo anterior|el ultimo|la ultima|lo de antes|ese cambio))?|(?:no,? )?eso no(?: era)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) { return n.undoRule() })
	on(please+drop+` (?:la |el |mi |ese |esa )?(?:tarea|recordatorio|pendiente)s? (?:de(?:l)? (?:la |el )?|que dice |para )?(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.dropTask(m[1]) })
	on(`(?:que |mis |los |dime (?:mis |los |que )?|ver (?:mis |los )?|lee(?:me)? (?:mis |los )?)?recordatorios(?: tengo| hay| puestos| pendientes)*(?: para hoy| hoy)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("tareas", "%s", n.sayTasks())
	})

	// Birthdays come back every year.
	on(please+`(?:(?:recuerdame|recuerda|avisame|apunta|apuntame|anota|anade|pon|guarda)(?: de)?(?: que)? )?(?:(el|mi) cumple(?:anos)?(?: (?:de(?:l)? (.+?)))?(?: (?:es|cae))?|([a-z?]+(?: [a-z?]+)?) cumple(?: (?:los )?\d+)?(?: anos)?) ((?:es )?(?:el |en )?\d.*)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		w, left, ok := parseWhen(m[4], n.clock())
		if !ok || left != "" || strings.ContainsAny(in.Text, "?") {
			return nil, nil
		}
		title := "Cumpleaños de " + capital(m[2]+m[3])
		if plain(m[1]) == "mi" {
			title = "Mi cumpleaños"
		} else if m[2]+m[3] == "" {
			return nil, nil
		}
		w.Repeat, w.Time, w.End = "ano", "", ""
		if d := best(n.S.List("events", func(d Doc) bool { return plain(d.Str("title")) == plain(title) }), "title", title); d != nil { // it was another day
			if _, err := n.S.Put("events", d.ID(), Doc{"date": w.Date, "endDate": nil, "repeat": "ano"}); err != nil {
				return nil, err
			}
		} else if _, err := n.AddEvent(title, w, ""); err != nil {
			return nil, err
		}
		return say("agenda", "En la agenda: %s, %s, cada año.", title, sayWhen(w.Date, "", n.clock()))
	})
	on(`(?:que |los |proximos |los proximos |cuales son los (?:proximos )?)cumpleanos(?: hay| tengo| vienen)*(?: pronto| este mes)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		var p []string
		for _, d := range n.upcoming(366) {
			if strings.Contains(plain(d.Str("title")), "cumple") && len(p) < 6 {
				p = append(p, "- "+d.Str("title")+", "+n.eventWhen(d))
			}
		}
		if len(p) == 0 {
			return say("agenda", "No hay ningún cumpleaños apuntado. Dímelo así: «el cumpleaños de Irene es el 3 de mayo».")
		}
		return say("agenda", "Próximos cumpleaños:\n%s", strings.Join(p, "\n"))
	})
	on(please+add+` (\d+(?:[.,]\d{1,2})?) ?(?:e|euros?|eur) (?:en|de|por) (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.spendRule(m[1], m[2]) })
	on(`(?:que tengo pendiente|que me queda|que queda|que falta)(?: (?:de|para|por hacer))* hoy|(?:resume|resumeme|dime) (?:el|mi) dia`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		return say("hoy", "%s", n.Briefing(ctx))
	})

	// Shopping, said in other ways.
	on(please+add+` (?:a|en) (?:mi |la )(?:lista(?: de (?:la )?compras?)?|compra)[ ,:]+(.+)`, buyRule)
	on(`(?:necesito|necesitamos|quiero|quisiera|hace falta|falta|faltaria) comprar (.+)`, buyRule)
	on(`(?:(?:nos hemos|me he|estamos|estoy) (?:quedado )?sin|no (?:nos |me )?queda(?:n)?(?: mas)?|se (?:me |nos )?(?:ha|han) (?:acabado|terminado|gastado)|(?:nos |me )?faltan?|(?:nos |me )?hacen? falta) (?:el |la |los |las )?([a-z?]+(?: [a-z?]+)?)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if n.thinks() || reNotFood.MatchString(plain(m[1])) {
			return nil, nil
		}
		return buyRule(n, ctx, m, in)
	})
	on(`(?:que (?:me |nos )?(?:falta|queda) (?:por|que) comprar|que (?:tengo|tenemos|hay) que comprar|que (?:me |nos )?falta en casa|mi lista de la compra)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("compra", "%s", n.sayBuy())
	})
	on(please+`(?:marca|pon|tacha) (.+?) como (comprad|hech|terminad|acabad|completad)[oa]s?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if plain(m[2]) == "comprad" {
			return n.boughtRule(m[1], "")
		}
		return doneRule(n, ctx, m, in)
	})
	on(`ya (?:tengo|tenemos|hay) (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.boughtRule(m[1], "") })

	// Tasks and plans, said in other ways.
	on(`tareas? (?:hecha|terminada|completada)s?[ ,:]+(.+)`, doneRule)
	on(`(?:dime |lee |leeme |ensename )?(?:la |mi )?lista de (?:tareas|pendientes|cosas (?:que|por) hacer)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("tareas", "%s", n.sayTasks())
	})
	on(`que (?:hago|hacemos|toca|tenemos|me toca) (hoy|manana|pasado manana|esta (?:tarde|noche|semana)|este finde|este fin de semana|el (?:`+dayWord+`))`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.agendaRule(ctx, m[1])
	})
	on(`(.+?),? (?:recuerdame|avisame|recuerda|acuerdate de)(?: de)?(?: que)?(?: (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if _, left, ok := parseWhen(m[1], n.clock()); !ok || left != "" {
			return nil, nil // "dile a Ana que me avise"
		}
		return n.taskRule(m[2] + " " + m[1])
	})
	on(`(?:(.+?),? )?(?:tengo|tenemos|hay) que (.+)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		_, left, first := parseWhen(m[1], n.clock())
		_, _, then := parseWhen(m[2], n.clock())
		if strings.ContainsAny(in.Text, "?") || !first && !then && strings.HasPrefix(plain(m[2]), "comprar ") || m[1] != "" && (!first || left != "") || !first && !then && n.thinks() {
			return nil, nil
		}
		return n.taskRule(m[2] + " " + m[1])
	})
	on(`(.*?)(?:tengo|hemos quedado|he quedado|quedo|quedamos) (.+)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		text := m[1] + m[2]
		w, left, ok := parseWhen(text, n.clock())
		if before, rest, any := parseWhen(m[1], n.clock()); strings.ContainsAny(in.Text, "?") || !ok || !w.Said && w.Time == "" || m[1] != "" && (!any || rest != "" || before.Date == "") {
			return nil, nil
		}
		if strings.Contains(plain(in.Text), "qued") {
			text = "Quedada " + text
		} else if len(left) < 3 || strings.HasPrefix(plain(left), "que ") {
			return nil, nil
		}
		return n.eventRule(strings.TrimSpace(reOneOf.ReplaceAllString(text, "$1")))
	})

	// Timers.
	on(please+`(?:para|quita|cancela|borra|deten|apaga|elimina) (?:el |los |mi |mis )?(?:temporizador(?:es)?|cuenta atras)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		l := n.running()
		for _, d := range l {
			if err := n.S.Delete("timers", d.ID()); err != nil {
				return nil, err
			}
		}
		if len(l) == 0 {
			return say("", "No hay ningún temporizador en marcha.")
		}
		return say("", "%s.", map[bool]string{true: "Temporizador parado", false: "Temporizadores parados"}[len(l) == 1])
	})
	on(`(?:cuanto (?:tiempo )?(?:le |me |nos )?(?:queda|falta) (?:al|del|en el|para el|de|para que (?:acabe|suene) el) temporizador|como va el temporizador)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		var p []string
		for _, d := range n.running() {
			s := sayDuration(time.Duration(d.Num("end")-float64(n.now().UnixMilli())) * time.Millisecond)
			if d.Str("label") != "" {
				s += " (" + d.Str("label") + ")"
			}
			p = append(p, s)
		}
		if len(p) == 0 {
			return say("", "No hay ningún temporizador en marcha.")
		}
		return say("", "Quedan %s.", joinY(p))
	})

	// What it looks like, and what it has just said.
	on(please+`(?:(?:pon|cambia|usa|activa)(?:me)? )?(?:el |al |a )?(?:(?:tema|aspecto|modo|estilo) (?:a |de |al )?)?(laguna|aurora|mercurio|nube|brasa|tinta|oscuro|claro|de noche|de dia)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		k := plain(m[1])
		if !strings.Contains(plain(in.Text), " ") {
			return nil, nil // the word alone may be anything
		}
		k = strings.NewReplacer("oscuro", "laguna", "de noche", "laguna", "claro", "nube", "de dia", "nube").Replace(k)
		return n.wear(k)
	})
	on(please+`cambia(?:r)? (?:el|de) (?:tema|aspecto|estilo)|otro tema`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		now := max(0, slices.Index(themes, n.Setting("look").Str("mode")))
		return n.wear(themes[(now+1)%len(themes)])
	})
	on(`(?:repite|repitelo|repitemelo|otra vez|que has dicho|como has dicho|no te he (?:oido|entendido))`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		var last Doc
		for _, d := range n.S.List("chat", func(d Doc) bool { return d.Str("role") == "milop" }) {
			if last == nil || d.Num("ts") > last.Num("ts") {
				last = d
			}
		}
		if last == nil {
			return say("", "Todavía no he dicho nada.")
		}
		return say("", "%s", last.Str("text"))
	})
	on(`(?:cuanta (?:memoria|ram)|cuanto (?:espacio|disco)|que (?:temperatura|procesador)) (?:me )?(?:queda|hay|tiene|tengo|libre)?(?: libre)?(?: (?:en |de )?(?:el |del |al |mi )?(?:pc|ordenador|disco|portatil))?`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		return say("equipo", "%s", n.sayStatus(ctx))
	})
	on(`(?:cuanto es |cual es |calcula )?(?:la )?raiz(?: cuadrada)? de (\d+(?:[.,]\d+)?)`, func(_ *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("", "%s", sayNumber(math.Sqrt(amount(m[1]))))
	})

	// Notes.
	on(please+`(?:(?:toma|apunta|apuntame|anota|anotame|crea|creame|anade|haz|hazme|pon|escribe|guarda) (?:una |esta )?nota|nueva nota)(?: de que| que diga| que dice| que| de|:)? (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.noteRule(m[1]) })
	on(`(?:que |mis |las |dime (?:mis |las |que )?|ver (?:mis |las )?|lee(?:me)? (?:mis |las )?|ensename (?:mis |las )?|cuales son mis )?(?:ultimas )?notas(?: tengo| hay| apuntadas| guardadas)*`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("notas", "%s", n.sayNotes(""))
	})
	on(please+`(?:busca|buscame|mira|dime|ensename|lee|leeme) (?:en |entre )?(?:mis |las |la |mi )?(?:notas?)(?: (?:sobre|de(?:l)?|que (?:hable|hablen|diga|digan) de(?:l)?|donde (?:pone|ponga)|con))? (.+)|que (?:apunte|anote|tengo apuntado|tengo anotado) (?:de(?:l)?|sobre) (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("notas", "%s", n.sayNotes(m[1]+m[2]))
	})

	// The computer.
	const machine = `(?:el |mi |del |al |a mi |de mi )?(?:pc|ordenador|portatil|equipo|sobremesa|torre)`
	on(please+`(?:sube|baja|pon|ponme|deja|ajusta)(?:lo|r)? (?:el )?(?:volumen|sonido)(?: del? (?:pc|ordenador|movil|telefono))? (?:al?|hasta el|en(?: el)?) (?:(\d{1,3}) ?(?:%|por ?ciento)?|(maximo|tope|minimo|cero|medio|mitad|la mitad))(?: (?:en|de)(?:l)? (.+))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		level := map[string]int{"maximo": 100, "tope": 100, "minimo": 10, "medio": 50, "mitad": 50, "la mitad": 50}[plain(m[2])]
		if m[1] != "" {
			level, _ = strconv.Atoi(m[1])
		}
		if level > 100 {
			return nil, errors.New("el volumen va de 0 a 100")
		}
		msg, err := n.Control(ctx, n.theDevice(in, m[3]), "volume", Doc{"level": float64(level)})
		if err != nil {
			return nil, err
		}
		return say("", "%s.", strings.TrimRight(msg, "."))
	})
	on(please+`(?:silencia|enmudece|calla|quita(?:le)? el (?:sonido|volumen) a|pon en silencio|quita el sonido)(?: `+machine+`)?`, func(n *Node, ctx context.Context, _ []string, in askIn) (*reply, error) {
		return n.controlRule(ctx, "mute", "")
	})
	on(please+`(?:haz|hazme|saca|toma|captura)(?: una)? (?:captura(?: de (?:la )?pantalla)?|foto (?:de|a) la pantalla|(?:la )?pantalla|pantallazo)(?: de(?:l)? (.+))?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.controlRule(ctx, "shot", m[1])
	})
	on(please+`(?:cancela|para|deten|anula) (?:el apagado|el reinicio)(?: de(?:l)? (.+))?|no (?:apagues|reinicies) `+machine+`()`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.controlRule(ctx, "abort", strings.TrimSpace(regexp.MustCompile(`^`+machine+` ?`).ReplaceAllString(plain(m[1]), "")))
	})
	on(please+`(apaga|reinicia)(?:r)? `+machine+` ((?:en |dentro de |a la|a las |cuando ).+)`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.offAt(plain(m[1]), m[2])
	})

	// Chance.
	on(please+`(?:tira|lanza|echa) (?:una |la )?(?:moneda|a cara o cruz|cara o cruz)(?: al aire)?|cara o cruz`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("", "Ha salido %s.", []string{"cara", "cruz"}[rand.IntN(2)])
	})
	on(please+`(?:tira|lanza|echa) (?:(un|el|los|unos|dos|tres|cuatro|cinco|seis|[1-9]) )?dados?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		k, sum, l := max(1, number(plain(m[1]))), 0, []string{}
		if w := plain(m[1]); w == "los" || w == "unos" {
			k = 2
		}
		for range k {
			v := 1 + rand.IntN(6)
			sum += v
			l = append(l, strconv.Itoa(v))
		}
		if k == 1 {
			return say("", "Ha salido un %s.", l[0])
		}
		return say("", "Han salido %s: %d en total.", joinY(l), sum)
	})
	on(please+`(?:dime|dame|di|elige|piensa|saca) (?:un )?numero (?:al azar |aleatorio |cualquiera )?(?:del?|entre(?: el)?) (\d{1,9}) (?:al?|y(?: el)?) (\d{1,9})`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		return say("", "El %d.", min(a, b)+rand.IntN(max(a, b)-min(a, b)+1))
	})
}

var (
	themes    = []string{"laguna", "aurora", "mercurio", "nube", "brasa", "tinta"}
	reNotFood = regexp.MustCompile(`^(?:poco|mucho|nada|tiempo|dinero|ganas|para|por|que|un|una|dos|tres|cinco|diez|\d|bateria|gasolina|palabras|aire|internet|luz|wifi|cobertura|energia|fuerzas|ideas)\b`)
	reOneOf   = regexp.MustCompile(`^((?:(?i:hoy|mañana|pasado mañana|el [\p{L}]+|a las? [\d:]+)[ ,]+)*)(?i:un|una|el|la) `)
)

var (
	reWholeMonth = regexp.MustCompile(`^(?:el |en |para )*(?:(este mes)|(?:mes que viene|proximo mes))$`)
	reDays       = regexp.MustCompile(`\b(?:todos los|cada|los) ((?:` + dayWord + `)s?(?:(?:, | y | e |, y )(?:los )?(?:` + dayWord + `)s?)+)\b`)
	reOneDay     = regexp.MustCompile(dayWord)
	reNoVerb     = regexp.MustCompile(`^(?:lugar|hogar|bar|mar|azucar|mujer|taller|alquiler|ayer|par|collar|caracter|lider|super|hiper|chofer|cualquier|primer|tercer|familiar|ajuar|altar|pilar|celular|escaner|poster|alfiler|elixir|telar|polar|lunar)\b`)
	reToDo       = regexp.MustCompile(`^[a-z]{2,}(?:ar|er|ir)(?:l[aeo]s?|me|nos)? [a-z0-9?]`)
)

// eachDay makes of "los lunes y miércoles a las 7" one sentence for each day.
func eachDay(text string) (out []string) {
	m := reDays.FindStringSubmatchIndex(plain(text))
	if m == nil {
		return nil
	}
	r := []rune(text)
	for _, d := range reOneDay.FindAllString(plain(text)[m[2]:m[3]], -1) {
		out = append(out, string(r[:m[0]])+"cada "+d+string(r[m[1]:]))
	}
	return out
}

func (n *Node) wear(look string) (*reply, error) {
	was := n.Setting("look")
	if _, err := n.S.Put("settings", "look", Doc{"mode": look}); err != nil {
		return nil, err
	}
	n.canUndo("Vuelve el aspecto de antes.", func() error {
		_, err := n.S.Put("settings", "look", Doc{"mode": was.Str("mode")})
		return err
	})
	return say("", "Aspecto %s puesto.", capital(look))
}

// running are the timers that have not rung yet.
func (n *Node) running() []Doc {
	now := float64(n.now().UnixMilli())
	return n.S.List("timers", func(d Doc) bool { return d.Num("end") > now })
}

// lastDaily are the ones that come after all the others have passed.
func lastDaily() {
	on(please+`(?:compra|comprame|anade|anademe|agrega|mete) (.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if _, _, dated := parseWhen(m[1], n.clock()); dated || n.thinks() {
			return nil, nil
		}
		return buyRule(n, ctx, m, in)
	})
	on(`(?:ya )?he (?:terminado|acabado|hecho|completado) (.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if r, err := doneRule(n, ctx, m, in); r != nil || err != nil || n.thinks() {
			return r, err
		}
		return say("tareas", "No veo «%s» entre tus tareas.", m[1])
	})
	on(`que (?:dice|ha dicho|cuenta|quiere|me ha dicho|queria) ([a-z?]+(?: [a-z?]+)?)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if n.thinks() || len(n.recentMsgs(false, "", m[1], false, 1)) == 0 {
			return nil, nil
		}
		return say("bandeja", "%s", n.sayMessages("", m[1]))
	})
	on(`(?:callate|calla|silencio|para|shh+)`, func(*Node, context.Context, []string, askIn) (*reply, error) { return say("", "Vale.") })
	on(please+drop+` (?:la |el |los |las |mi |lo de(?:l)? )?(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if r, err := n.dropEvent(m[1]); err != nil || len(r.Props) > 0 {
			return r, err
		}
		if r, err := n.dropTask(m[1]); err != nil || len(r.Props) > 0 {
			return r, err
		}
		return nil, nil
	})
	on(`(?:(?:necesito|hace falta|me hace falta|cojo|me llevo|llevo|hay que (?:llevar|coger)|tengo que (?:llevar|coger)|me pongo) (?:el |un |la |una )?(?:paraguas|abrigo|chaqueta|chubasquero))(?: (hoy|manana|pasado manana|el (?:`+dayWord+`)))?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.weatherRule(ctx, m[1], "")
	})
	on(please+`(?:que (?:dice|pone|pide|cuenta)|lee|leeme|abre|resume|resumeme|de que va) (?:el |mi )?(?:ultimo )?(?:correo|e-?mail|mail)(?: que me ha (?:mandado|enviado|escrito))?(?: de(?:l)? (?:la |el )?(.+)| (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if n.thinks() || len(n.S.List("accounts", nil)) == 0 && len(n.recentMsgs(true, "", "", false, 1)) == 0 {
			return nil, nil // the model tells it better
		}
		l := n.recentMsgs(true, "", m[1]+m[2], false, 1)
		if len(l) == 0 {
			return say("bandeja", "No encuentro correos de %s.", strings.TrimSpace(m[1]+m[2]))
		}
		d := l[0]
		from := d.Str("fromName")
		if from == "" {
			from = d.Str("from")
		}
		return say("bandeja", "%s, %s: %s.\n%s", from, n.sayAgo(d.Num("ts")), d.Str("subject"), clip(strings.TrimSpace(d.Str("text")), 700))
	})
	on(please+`(?:resume|resumeme|ponme al dia (?:con|de)) (?:los |mis |el |lo de(?:l)? )?(mensajes|whatsapps?|wasaps?|telegram|correos?|grupo)(?: de(?:l)? (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if n.thinks() {
			return nil, nil
		}
		what, who := plain(m[1]), m[2]
		if strings.HasPrefix(what, "correo") {
			return say("bandeja", "%s", n.sayMail(who))
		}
		if w := plain(who); w == "whatsapp" || w == "telegram" {
			who = ""
		}
		return say("bandeja", "%s", n.sayMessages("", who))
	})
	on(please+`(?:escribe|escribele|manda|mandale|envia|enviale) (?:un |otro )?(?:correo|e-?mail|mail) a (.+?)(?: (?:diciendo(?:le)?(?: que)?|que diga(?: que)?|que) |: ?|, )(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		if n.thinks() {
			return nil, nil
		}
		text := capital(strings.TrimSpace(m[2]))
		subject := clip(text, 60)
		return n.writeMail(m[1], subject, text+".")
	})
	on(please+`(?:responde|respondele|contesta|contestale|escribe|escribele|manda|mandale|envia|enviale)(?: (?:un |una )?(?:mensaje|whatsapp|wasap|telegram|sms))? a ([a-z? ]{2,40})`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("bandeja", "¿Qué le digo? Dímelo todo junto: «dile a %s que llego tarde».", strings.TrimSpace(m[1]))
	})
	on(please+`((?:enciende|encender|apaga|apagar|sube|subir|baja|bajar|abre|abrir|cierra|cerrar|pon|poner|activa|desactiva|ajusta) .*\b`+things+`\b.*)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		if n.hasHouse() {
			return nil, nil
		}
		return noHouse()
	})

	// Good manners.
	on(`(?:hola|buenas|hey|ey|saludos)(?: (?:milop|que tal|de nuevo|otra vez|buenas))*`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		who := ""
		if s := n.Setting("me").Str("name"); s != "" {
			who = ", " + s
		}
		return say("", "Hola%s. ¿Qué necesitas?", who)
	})
	on(`(?:muchas|mil|(?:muchas |mil |ok |vale |perfecto )?gracias(?: milop| guapo| guapa| crack| por todo)*)`, func(*Node, context.Context, []string, askIn) (*reply, error) { return say("", "De nada.") })
	on(`(?:adios|hasta (?:luego|manana|pronto)|chao|nos vemos)(?: milop)?`, func(*Node, context.Context, []string, askIn) (*reply, error) { return say("", "Hasta luego.") })
	on(`(?:como estas|que tal(?: estas| te va)?|como te va|todo bien)(?: hoy)?`, func(*Node, context.Context, []string, askIn) (*reply, error) {
		return say("", "Muy bien, y listo para lo que haga falta.")
	})
	on(`(?:quien eres|que eres|como te llamas|cual es tu nombre|eres (?:un robot|una ia|humano))`, func(*Node, context.Context, []string, askIn) (*reply, error) {
		return say("", "Soy Milop, tu asistente. Funciono dentro de tus dispositivos y lo tuyo no sale de ellos. Di «ayuda» para ver qué puedo hacer.")
	})
	on(`(?:perdona|perdon|nada(?: nada)?|dejalo|da igual|no importa|olvidalo|vale|ok|de acuerdo|perfecto|genial|estupendo)`, func(*Node, context.Context, []string, askIn) (*reply, error) { return say("", "Vale.") })
	on(`(?:no|no,? gracias|si|claro|adelante|hazlo|confirmo)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		if strings.HasPrefix(strings.TrimLeft(plain(in.Text), " ¡"), "no") {
			return say("", "Vale.")
		} else if n.thinks() {
			return nil, nil // it may be the answer to what it asked
		}
		return say("", "No hay nada esperando un sí. ¿Qué necesitas?")
	})
	on(please+`(?:cuentame|dime|cuenta|di|sabes)(?: (?:un|otro|algun)) chiste|otro(?: chiste)?|hazme reir`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("", "%s", jokes[rand.IntN(len(jokes))])
	})
}

var jokes = []string{
	"¿Qué le dice un semáforo a otro? No me mires, que me estoy cambiando.",
	"¿Qué hace una abeja en el gimnasio? Zumba.",
	"¿Cuál es el colmo de un electricista? Que su mujer se llame Luz y sus hijos le sigan la corriente.",
	"—Doctor, veo elefantes azules por todas partes. —¿Ha visto ya a un psicólogo? —No, solo elefantes azules.",
	"¿Qué le dice una iguana a su hermana gemela? Somos iguanitas.",
	"¿Por qué el libro de matemáticas está triste? Porque tiene muchos problemas.",
	"—Camarero, este filete tiene muchos nervios. —Normal, es la primera vez que se lo comen.",
	"¿Cómo se despiden los químicos? Ácido un placer.",
	"¿Qué hace un perro con un taladro? Taladrando.",
	"¿Cuál es el café más peligroso del mundo? El ex-preso.",
	"Era un hombre tan despistado que fue a su propia fiesta sorpresa y se quedó sin saberlo.",
	"¿Qué le dice el cero al ocho? Bonito cinturón.",
	"—¿Cuál es tu plato favorito? —El hondo, porque cabe más comida.",
	"¿Dónde cuelga Superman su capa? En la superpercha.",
}

func noHouse() (*reply, error) {
	return say("ajustes", "Para manejar las cosas de casa, conecta antes Home Assistant en Ajustes.")
}

// thinks says whether there is a model at hand, here or in another device.
func (n *Node) thinks() bool { return n.brain.ready() != "" || len(n.heads()) > 0 }

// ---- the last thing done, for when it was not what was meant ----

type undo struct {
	said string
	do   func() error
	at   time.Time
}

func (n *Node) canUndo(said string, do func() error) {
	n.undoMu.Lock()
	defer n.undoMu.Unlock()
	n.undone = &undo{said, do, time.Now()}
}

var undoable = map[string]string{"events": "title", "tasks": "text", "notes": "text", "buy": "text", "money": "text", "facts": "text"}

// watching runs an order and keeps what it writes down, so that it can be taken back.
func (n *Node) watching(f func() (*reply, error)) (*reply, error) {
	n.undoMu.Lock()
	was := n.undone
	n.undoMu.Unlock()
	from := float64(n.now().UnixMilli())
	var made []Change
	stop := n.S.Listen(func(ch []Change) {
		n.undoMu.Lock()
		defer n.undoMu.Unlock()
		for _, c := range ch {
			if undoable[c.Col] != "" && !c.Remote && c.Doc != nil && !c.Doc.Bool("done") && max(c.Doc.Num("created"), c.Doc.Num("added")) >= from {
				made = append(made, c)
			}
		}
	})
	r, err := f()
	stop()
	n.undoMu.Lock()
	defer n.undoMu.Unlock()
	if len(made) > 0 && len(made) <= 20 && n.undone == was {
		var names []string
		for _, c := range made {
			names = append(names, c.Doc.Str(undoable[c.Col]))
		}
		n.undone = &undo{"Quitado: " + joinY(names) + ".", func() error {
			for _, c := range made {
				if err := n.S.Delete(c.Col, c.ID); err != nil {
					return err
				}
			}
			return nil
		}, time.Now()}
	}
	return r, err
}

func (n *Node) undoRule() (*reply, error) {
	n.undoMu.Lock()
	u := n.undone
	n.undone = nil
	n.undoMu.Unlock()
	if u == nil || time.Since(u.at) > time.Hour {
		return say("", "No hay nada reciente que deshacer.")
	}
	if err := u.do(); err != nil {
		return nil, err
	}
	return say("", "%s", u.said)
}

// ---- agenda ----

// moveRule puts an appointment, or a reminder, on another day or at another hour.
func (n *Node) moveRule(text string, sooner bool) (*reply, error) {
	low := plain(text)
	var by time.Duration
	days := 0
	w, left, ok := parseWhen(text, n.clock())
	if m := reShift.FindStringSubmatchIndex(low); m != nil && !ok { // "retrasa el dentista media hora"
		r := []rune(text)
		k, unit := number(low[m[4]:m[5]]), low[m[6]:m[7]]
		switch {
		case strings.HasPrefix(unit, "min"):
			by = time.Duration(k) * time.Minute
		case strings.HasPrefix(unit, "h"):
			by = time.Duration(k) * time.Hour
			if low[m[4]:m[5]] == "media" {
				by = 30 * time.Minute
			}
			if m[8] >= 0 {
				by += 30 * time.Minute
			}
		case strings.HasPrefix(unit, "dia"):
			days = k
		default:
			days = 7 * k
		}
		if sooner {
			by, days = -by, -days
		}
		left, ok = string(r[m[2]:m[3]]), true
	}
	if !ok {
		return nil, nil
	}
	name := trimTitle(left)
	for reLeaveB.MatchString(plain(name)) {
		name = strings.TrimSpace(name[:strings.LastIndex(name, " ")])
	}
	if r := []rune(name); len(r) > 0 {
		name = strings.TrimSpace(string(r[reLead.FindStringIndex(plain(name))[1]:]))
	}
	if name == "" || strings.HasPrefix(plain(name), "por ") { // "pasa por el banco"
		return nil, nil
	}
	col, field, from, at := "events", "title", "date", "start"
	d := n.nextLike(name)
	if d == nil {
		col, field, at = "tasks", "text", "time"
		if d = best(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }), "text", name); d == nil {
			if n.thinks() {
				return nil, nil
			}
			return say("agenda", "No encuentro «%s» en la agenda.", name)
		}
	}
	if col == "events" && d.Str("src") != "milop" {
		return say("agenda", "«%s» viene de otro calendario: cámbiala allí y aquí se verá sola.", d.Str(field))
	}
	was := Doc{from: d[from], at: d[at], "end": d["end"], "endDate": d["endDate"], "repeat": d["repeat"]}
	date, clock := d.Str(from), d.Str(at)
	if by != 0 || days != 0 {
		if clock == "" && by != 0 {
			return say("agenda", "«%s» no tiene hora. Dime a qué hora la pongo.", d.Str(field))
		}
		hhmm := clock
		if hhmm == "" {
			hhmm = "12:00"
		}
		t, err := time.ParseInLocation(dayFmt+" 15:04", date+" "+hhmm, n.loc)
		if err != nil {
			return nil, nil
		}
		t = t.Add(by).AddDate(0, 0, days)
		date = t.Format(dayFmt)
		if clock != "" {
			clock = t.Format("15:04")
		}
	} else {
		if w.Said || date == "" {
			date = w.Date
		}
		if w.Time != "" {
			clock = w.Time
		}
	}
	f := Doc{from: date, at: clock}
	if w.Repeat != "" {
		f["repeat"] = w.Repeat
	}
	if col == "events" {
		f["end"], f["endDate"] = w.End, nil
		if a, err1 := time.Parse(dayFmt, d.Str("date")); w.Until != "" {
			f["endDate"] = w.Until
		} else if b, err2 := time.Parse(dayFmt, d.Str("endDate")); err1 == nil && err2 == nil {
			if to, err := time.Parse(dayFmt, date); err == nil {
				f["endDate"] = to.Add(b.Sub(a)).Format(dayFmt)
			}
		}
		if a, err1 := time.Parse("15:04", clock); w.End == "" && err1 == nil { // it lasts what it did
			long := time.Hour
			if b, err2 := time.Parse("15:04", d.Str("start")); err2 == nil {
				if c, err3 := time.Parse("15:04", d.Str("end")); err3 == nil && c.After(b) {
					long = c.Sub(b)
				}
			}
			if end := a.Add(long); end.Day() == a.Day() {
				f["end"] = end.Format("15:04")
			} else {
				f["end"] = "23:59"
			}
		}
	}
	if _, err := n.S.Put(col, d.ID(), f); err != nil {
		return nil, err
	}
	n.canUndo("«"+d.Str(field)+"» vuelve a estar como estaba.", func() error { _, err := n.S.Put(col, d.ID(), was); return err })
	return say(map[string]string{"events": "agenda", "tasks": "tareas"}[col], "Cambiado: %s, %s.", d.Str(field), sayWhen(date, clock, n.clock()))
}

// nextLike is the next appointment called so.
func (n *Node) nextLike(name string) Doc {
	l := n.upcoming(400)
	return best(l, "title", name)
}

// upcoming are the appointments still to come, each one once, with the day of its next time.
func (n *Node) upcoming(days int) []Doc {
	now := n.clock()
	today, clock := n.today(), now.Format("15:04")
	seen := map[string]bool{}
	var out []Doc
	for _, d := range n.S.List("events", func(d Doc) bool { return d.Str("repeat") != "" || max(d.Str("date"), d.Str("endDate")) >= today }) {
		if d.Str("repeat") == "" {
			if d.Str("date") == today && d.Str("start") != "" && max(d.Str("end"), d.Str("start")) < clock {
				continue
			}
			d["on"] = max(d.Str("date"), today)
			out = append(out, d)
			continue
		}
		for i := range days {
			day := now.AddDate(0, 0, i).Format(dayFmt)
			if !seen[d.ID()] && happens(d, day, n.loc) && !(i == 0 && d.Str("start") != "" && max(d.Str("end"), d.Str("start")) < clock) {
				seen[d.ID()] = true
				d["on"] = day
				out = append(out, d)
				break
			}
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		return out[i].Str("on")+out[i].Str("start") < out[j].Str("on")+out[j].Str("start")
	})
	return out
}

func (n *Node) eventWhen(d Doc) string {
	s := sayWhen(d.Str("on"), d.Str("start"), n.clock())
	if d.Str("place") != "" {
		s += " en " + d.Str("place")
	}
	return s
}

func (n *Node) sayNext() string {
	l := n.upcoming(60)
	for _, d := range l {
		if d.Str("start") == "" || d.Str("on") == n.today() && d.Str("start") < n.clock().Format("15:04") {
			continue // all day, or already on
		}
		return "Lo siguiente es " + d.Str("title") + ", " + n.eventWhen(d) + "."
	}
	if len(l) > 0 {
		return "Lo siguiente es " + l[0].Str("title") + ", " + n.eventWhen(l[0]) + "."
	}
	return "No tienes nada más en la agenda."
}

// feast is the next time of a day with a name of its own.
func (n *Node) feast(name string) (date, as string) {
	as = strings.TrimSpace(name)
	for _, p := range []string{"la ", "el ", "los ", "dia de "} {
		if md := feasts[plain(as)]; md != "" {
			break
		} else if strings.HasPrefix(plain(as), p) {
			as = as[len(p):]
		}
	}
	md := feasts[plain(as)]
	if md == "" {
		return "", ""
	}
	y := n.clock().Year()
	if date = fmt.Sprintf("%d-%s", y, md); date < n.today() {
		date = fmt.Sprintf("%d-%s", y+1, md)
	}
	return date, as
}

// longDay is a date in full: "jueves, 31 de diciembre".
func (n *Node) longDay(date string) string {
	t, err := time.ParseInLocation(dayFmt, date, n.loc)
	if err != nil {
		return date
	}
	s := fmt.Sprintf("%s, %d de %s", weekdays[t.Weekday()], t.Day(), months[t.Month()-1])
	if t.Year() != n.clock().Year() {
		s += fmt.Sprintf(" de %d", t.Year())
	}
	return s
}

func (n *Node) untilRule(what string) (*reply, error) {
	if reNextOne.MatchString(plain(what)) {
		return say("agenda", "%s", n.sayNext())
	}
	date, name := n.feast(what)
	clock := ""
	if date == "" {
		if d := n.nextLike(what); d != nil {
			date, clock, name = d.Str("on"), d.Str("start"), d.Str("title")
		} else if w, left, ok := parseWhen(what, n.clock()); ok && len(left) < 3 {
			date, clock, name = w.Date, w.Time, strings.TrimSpace(what)
		}
	}
	if date == "" {
		return nil, nil
	}
	today, _ := time.ParseInLocation(dayFmt, n.today(), n.loc)
	t, err := time.ParseInLocation(dayFmt, date, n.loc)
	if err != nil {
		return nil, nil
	}
	days := int(t.Sub(today).Hours()/24 + .5)
	if days == 0 && clock != "" {
		if at, err := time.ParseInLocation(dayFmt+" 15:04", date+" "+clock, n.loc); err == nil && at.After(n.clock()) {
			return say("agenda", "Faltan %s: %s, hoy a las %s.", sayDuration(at.Sub(n.clock()).Truncate(time.Minute)+time.Minute), name, clock)
		}
	}
	switch days {
	case 0:
		return say("agenda", "Es hoy.")
	case 1:
		return say("agenda", "Falta un día: es mañana, %s.", n.longDay(date))
	}
	return say("agenda", "Faltan %d días: es el %s.", days, n.longDay(date))
}

// ---- tasks, shopping, notes and money ----

func (n *Node) dropTask(what string) (*reply, error) {
	_, left, ok := parseWhen(what, n.clock())
	if !ok || left == "" {
		left = what
	}
	d := best(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }), "text", strings.TrimSpace(left))
	if d == nil {
		return say("tareas", "No encuentro esa tarea.")
	}
	p, err := n.propose("delete", "Borrar la tarea", d.Str("text"), Doc{"col": "tasks", "id": d.ID()})
	if err != nil {
		return nil, err
	}
	return &reply{Text: fmt.Sprintf("¿Borro la tarea «%s»?", d.Str("text")), Props: []string{p.ID()}, View: "tareas", By: "milop"}, nil
}

// infinitives turns "llamado" into "llamar", and "recogido" into what it may come from.
func infinitives(w string) []string {
	if s := map[string]string{"hecho": "hacer", "puesto": "poner", "escrito": "escribir", "visto": "ver", "abierto": "abrir", "dicho": "decir", "devuelto": "devolver", "roto": "romper", "ido": "ir"}[w]; s != "" {
		return []string{s}
	}
	if s, ok := strings.CutSuffix(w, "ado"); ok {
		return []string{s + "ar"}
	}
	s := strings.TrimSuffix(w, "ido")
	return []string{s + "er", s + "ir"}
}

func (n *Node) boughtRule(what, price string) (*reply, error) {
	var done []string
	items := reItems.Split(what, -1)
	for _, it := range items {
		it = strings.TrimSpace(it)
		if r := []rune(it); len(r) > 0 {
			it = string(r[len(regexp.MustCompile(`^(?:el |la |los |las |un |una |unos |unas |ya )?`).FindString(plain(it))):])
		}
		d := best(n.toBuy(), "text", it)
		if d == nil {
			continue
		}
		v := 0.0
		if len(items) == 1 && price != "" {
			v = amount(price)
		}
		if err := n.Bought(d.ID(), v); err != nil {
			return nil, err
		}
		done = append(done, d.Str("text"))
	}
	if len(done) == 0 {
		return nil, nil
	}
	return say("compra", "Tachado de la lista: %s.", joinY(done))
}

func (n *Node) noteRule(text string) (*reply, error) {
	text = strings.TrimRight(strings.TrimSpace(text), ".")
	if text == "" {
		return nil, nil
	}
	if _, err := n.S.Add("notes", Doc{"text": capital(text), "created": n.now().UnixMilli()}); err != nil {
		return nil, err
	}
	return say("notas", "Apuntado: %s.", capital(text))
}

func (n *Node) sayNotes(about string) string {
	var l []Doc
	if about = strings.TrimSpace(about); about == "" {
		l = n.S.List("notes", nil)
		sort.SliceStable(l, func(i, j int) bool { return l[i].Num("created") > l[j].Num("created") })
	} else {
		about = strings.TrimSpace(string([]rune(about)[len(regexp.MustCompile(`^(?:el |la |los |las )?`).FindString(plain(about))):]))
		for _, d := range n.Search(about, 200) {
			if d.Str("col") == "notes" {
				l = append(l, d)
			}
		}
	}
	if len(l) == 0 {
		if about != "" {
			return "No tengo ninguna nota sobre " + about + "."
		}
		return "Todavía no hay notas."
	}
	var b strings.Builder
	b.WriteString("En tus notas:")
	for i, d := range l {
		if i == 8 {
			fmt.Fprintf(&b, "\n- y %d más", len(l)-i)
			break
		}
		s := strings.TrimSpace(d.Str("title"))
		if t := strings.TrimSpace(d.Str("text")); s == "" {
			s = t
		} else if t != "" {
			s += ": " + t
		}
		b.WriteString("\n- " + clip(strings.Join(strings.Fields(s), " "), 160))
	}
	return b.String()
}

func (n *Node) spendRule(much, what string) (*reply, error) {
	what = strings.TrimSpace(what)
	if r := []rune(what); len(r) > 0 {
		what = string(r[len(regexp.MustCompile(`^(?:el |la |los |las )?`).FindString(plain(what))):])
	}
	if what == "" {
		what = "Gasto"
	}
	v := amount(much)
	d, err := n.AddSpend(v, what)
	if err != nil {
		return nil, err
	}
	return say("gastos", "Apuntado: %s en %s.", euros(v), d.Str("text"))
}

// saySpendIn is what has been spent in some time, and on something.
func (n *Node) saySpendIn(when, on string) string {
	now := n.clock()
	from, to, as := now.Format("2006-01")+"-01", "9999", "Este mes"
	switch when {
	case "hoy":
		from, as = n.today(), "Hoy"
	case "ayer":
		from = now.AddDate(0, 0, -1).Format(dayFmt)
		to, as = from, "Ayer"
	case "esta semana":
		from, as = now.AddDate(0, 0, -(int(now.Weekday())+6)%7).Format(dayFmt), "Esta semana"
	case "este ano":
		from, as = now.Format("2006")+"-01-01", "Este año"
	case "el mes pasado":
		first := time.Date(now.Year(), now.Month(), 1, 12, 0, 0, 0, now.Location())
		from, to, as = first.AddDate(0, -1, 0).Format(dayFmt), first.AddDate(0, 0, -1).Format(dayFmt), "El mes pasado"
	}
	if on == "" && when == "" || on == "" && when == "este mes" {
		return n.saySpend()
	}
	on = strings.TrimSpace(on)
	if r := []rune(on); len(r) > 0 {
		on = string(r[len(regexp.MustCompile(`^(?:el |la |los |las )?`).FindString(plain(on))):])
	}
	want, cat, total := strings.TrimSuffix(plain(on), "s"), "", 0.0
	if on != "" {
		for _, c := range categories {
			if strings.TrimSuffix(plain(c.name), "s") == want {
				cat = c.name
			}
		}
	}
	for _, d := range n.S.List("money", func(d Doc) bool { return d.Str("date") >= from && d.Str("date") <= to }) {
		if on == "" || cat != "" && d.Str("cat") == cat || strings.Contains(plain(d.Str("text")), want) || strings.TrimSuffix(plain(d.Str("cat")), "s") == want {
			total += d.Num("amount")
		}
	}
	if on != "" {
		on = " en " + on
	}
	if total == 0 {
		return as + " no has apuntado gastos" + on + "."
	}
	return as + map[bool]string{true: " gastaste ", false: " llevas gastados "}[when == "ayer" || when == "el mes pasado"] + euros(total) + on + "."
}

// offAt turns the computer off later on.
func (n *Node) offAt(verb, when string) (*reply, error) {
	w, left, ok := parseWhen(when, n.clock())
	if !ok || w.Time == "" || len(left) > 2 {
		return nil, nil
	}
	at, err := time.ParseInLocation(dayFmt+" 15:04", w.Date+" "+w.Time, n.loc)
	if err != nil {
		return nil, nil
	}
	in := at.Sub(n.clock())
	if in < 0 {
		in += 24 * time.Hour
	}
	if in > 24*time.Hour {
		return nil, errors.New("solo puedo dejarlo preparado para las próximas 24 horas")
	}
	d, err := n.pc("")
	if err != nil {
		return nil, err
	}
	act := map[string]string{"apaga": "shutdown", "reinicia": "restart"}[verb]
	p, err := n.propose("control", actionNames[act]+" "+d.Str("name"), "A las "+at.Format("15:04")+". Para echarte atrás, di «cancela el apagado».", Doc{"device": d.ID(), "action": act, "in": max(60, math.Floor(in.Seconds()))})
	if err != nil {
		return nil, err
	}
	return &reply{Text: "¿" + actionNames[act] + " " + d.Str("name") + " a las " + at.Format("15:04") + "?", Props: []string{p.ID()}, View: "equipo", By: "milop"}, nil
}
