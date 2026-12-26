package core

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// The orders Milop understands by itself, without any model: they work on the phone away from home, with every
// computer off, and at once. What they do not cover goes to the local model.

type reply struct {
	Text  string   `json:"text"`
	Props []string `json:"props,omitempty"` // proposals waiting for a yes
	View  string   `json:"view,omitempty"`  // the part of Milop it is about
	By    string   `json:"by,omitempty"`    // "milop" (these rules) or the name of the model
	Cards []Doc    `json:"cards,omitempty"` // places and pages, to be opened
}

type rule struct {
	re *regexp.Regexp
	do func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error)
}

func say(view, format string, a ...any) (*reply, error) {
	return &reply{Text: fmt.Sprintf(format, a...), View: view, By: "milop"}, nil
}

const please = `(?:me )?(?:puedes |podrias |quiero que |necesito que )?(?:me )?`

var (
	reCall   = regexp.MustCompile(`^(?:(?:oye|hola|ok|vale|eh)[ ,]+)?(?:(?:milop|milo|milob|milot|milok|mi lop)[ ,:.!]+)?`)
	rePolite = regexp.MustCompile(`(?:[ ,.;]*(?:por favor|gracias|(?:y )?(?:que )?no (?:se me (?:olvide|pase)|(?:lo|la) olvides|me dejes olvidarlo|dejes que se me (?:olvide|pase))))+[ .!]*$`)
	reItems  = regexp.MustCompile(`\s*,\s*|\s+y\s+|\s+e\s+`)
)

var rules []rule

func on(pattern string, do func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error)) {
	rules = append(rules, rule{regexp.MustCompile(`^` + pattern + `[ .!?]*$`), do})
}

// reShelf are the orders to buy that without hands are still of some use to the model or the list.
var reShelf = regexp.MustCompile(`^(?:compra|comprame|encarga|encargame|pideme|cogeme|sacame) `)

const add = `(?:anade|anademe|agrega|pon|ponme|apunta|apuntame|anota|anotame|mete|incluye|suma)`

func init() {
	firstDaily()
	screenRules()
	houseRules()
	factRules()
	// Shopping.
	on(please+add+` (.+?) (?:a|en) (?:mi |la )(?:lista(?: de (?:la )?compras?)?|compra)`, buyRule)
	on(please+`(?:a la compra|a la lista(?: de la compra)?)[ ,:]+(.+)`, buyRule)
	on(`(?:hay que|tenemos que|tengo que) comprar (.+)`, buyRule)
	on(`(?:que (?:hay|tengo|queda) (?:en|que) (?:la lista(?: de la compra)?|comprar)|(?:dime |lee |leeme |ensename |muestrame )?(?:la )?lista de la compra|que (?:hay|falta) (?:que|por) comprar)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("compra", "%s", n.sayBuy())
	})
	on(please+`(?:compra|comprar|comprame|pide|pideme|busca|buscame) (.+?) en (amazon|mercadona|carrefour|pc ?componentes|media ?markt|el corte ingles|decathlon|idealo)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		shop := strings.ReplaceAll(plain(m[2]), "pc componentes", "pccomponentes")
		if s, ok := n.shop(shop); ok && n.hands(in.Device) != "" {
			return n.Errand(ctx, "compra "+m[1]+" en "+s.Name, s.search(m[1]), in.Device, in.Voice)
		}
		return n.buyNow(m[1], shop)
	})
	on(please+`(?:haz|hacer|hacemos|haces|termina|tramita) la compra(?: en (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return n.buyNow("", m[1])
	})
	on(please+`(?:quita|borra|tacha|elimina) (.+?) de la (?:lista(?: de la compra)?|compra)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		d := best(n.toBuy(), "text", m[1])
		if d == nil {
			return say("compra", "No veo «%s» en la lista de la compra.", m[1])
		}
		if err := n.Bought(d.ID(), 0); err != nil {
			return nil, err
		}
		return say("compra", "Tachado de la lista: %s.", d.Str("text"))
	})

	// Errands on the web.
	on(`(?:`+please+`)?((?:comprame|compra|pideme|encargame|encarga|cogeme|sacame) (?:un|una|unos|unas|el|la|los|las|\d+|dos|tres|cuatro) .+|(?:reserva|reservame|reservar|pide|pideme|pedir|coge|cogeme|consigue|consigueme|busca y reserva|saca|sacame) (?:una |un |unas |unos |la |el |las |los |\d+ |dos |tres |cuatro |cinco |seis )?(?:mesa|hora (?:en|con|para el|para la)|cita|cita previa|habitacion|hotel|entradas?|billetes?|vuelos?|taxi|pizzas?|comida|cena|restaurante|pista|plaza|clase)\b.*)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if n.hands(in.Device) == "" {
			if reShelf.MatchString(plain(m[1])) {
				return nil, nil
			}
			return nil, errNoHands
		}
		return n.Errand(ctx, m[1], "", in.Device, in.Voice)
	})
	on(please+`(?:para|cancela|deja|deten|anula|olvida) (?:el |ese |mi )?encargo`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		d := n.Current()
		if d == nil {
			return say("", "No tengo ningún encargo entre manos.")
		}
		msg, err := n.AnswerErrand(ctx, d.ID(), "stop", "")
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	})
	on(`(?:como va|que tal va|por donde vas con|como llevas) (?:el |mi |ese )?encargo`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		r, err := say("", "%s", n.sayErrand())
		if d := n.Current(); d != nil {
			r.Props = []string{d.ID()}
		}
		return r, err
	})

	// Alarms.
	on(please+`(?:(?:pon|pone|ponme|crea|programa|activa|quiero) (?:una |un |la |el |otra )?)?(?:alarma|despertador)( .+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.alarmRule(m[1], "") })
	on(please+`(?:despiertame|levantame|despiertes|levantes) (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.alarmRule(m[1], "") })
	on(`(?:que |mis |las |ver (?:mis |las )?|dime (?:mis |las )?)?alarmas(?: tengo| hay)?(?: puestas)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("hoy", "%s", n.sayAlarms())
	})
	on(please+`(?:quita|borra|cancela|desactiva|elimina|apaga) ((?:la |las |mi |mis |todas las )?(?:alarmas?|despertador)(?: .+)?)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		what := m[1]
		if reAlarms.MatchString(plain(what)) {
			what = "todas"
		}
		what = strings.TrimSpace(reAlarm.ReplaceAllString(what, ""))
		if strings.HasPrefix(plain(what), "la") && rePlainHour.MatchString("a "+plain(what)) {
			what = "a " + what
		}
		return n.dropAlarm(what)
	})

	// Timers, before the reminders that also say "en 10 minutos".
	on(please+`(?:pon|pone|ponme|con|inicia|crea|activa|programa)?\s?(?:un |el )?(?:temporizador|timer|cuenta atras|cronometro) (?:de |en |para (?:dentro de )?)?(`+numWord+`|media) ?(segundos?|minutos?|min|horas?)( y media)?(?: (?:para|de|llamado) (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		v := time.Duration(number(plain(m[1])))
		u := time.Minute
		if strings.HasPrefix(m[2], "s") {
			u = time.Second
		} else if strings.HasPrefix(m[2], "h") {
			u = time.Hour
		}
		d := v * u
		if plain(m[1]) == "media" {
			d = u / 2
		} else if m[3] != "" {
			d += u / 2
		}
		if _, err := n.AddTimer(d, m[4]); err != nil {
			return nil, err
		}
		return say("hoy", "Temporizador de %s en marcha.", sayDuration(d))
	})

	// Reminders and tasks.
	on(please+`(?:recuerdame|recuerda|acuerdame|avisame|recordarme|avisarme|recuerdes|avises)(?: que| de que| de)? (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.taskRule(m[1]) })
	on(please+add+` (?:una |un )?(?:tarea|recordatorio|pendiente)s?(?: nueva| nuevo)?(?: de| para| que diga|:)? (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.taskRule(m[1]) })
	on(`(?:crea|crear|crees|nueva|nuevo) (?:una |un )?(?:tarea|recordatorio)(?: de| para|:)? (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.taskRule(m[1]) })
	on(please+add+` (.+?) (?:a|en) (?:mis |las |la lista de )?(?:tareas|pendientes)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.taskRule(m[1]) })
	on(`tengo que (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.taskRule(m[1]) })
	on(`(?:que |cuales son (?:mis )?|dime (?:mis )?|lee (?:mis )?|ver (?:mis )?)?(?:tareas|pendientes|tareas pendientes)(?: tengo| hay| me quedan)?(?: pendientes)?(?: hoy| para hoy)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("tareas", "%s", n.sayTasks())
	})
	on(`que (?:tengo|me queda) (?:pendiente|por hacer|que hacer)(?: hoy)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("tareas", "%s", n.sayTasks())
	})
	on(please+`(?:marca|completa|tacha|termina|da por hecha?)(?: como hecha?)? (?:la tarea )?(?:de )?(.+?)(?: como (?:hecha?|completada?|terminada?))?`, doneRule)
	on(`(?:ya )?he (?:hecho|terminado|acabado|completado)(?: ya)?(?: la tarea)?(?: de)? (.+)`, doneRule)

	// Agenda.
	on(please+`(?:crea|crear|crees|agenda|agendame|programa|`+add+`) (?:una |un |el |la )?((?:cita|reunion|evento|quedada|comida|cena|clase|partido|viaje|cumpleanos|visita)\b.*)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.eventRule(m[1]) })
	on(please+add+` (.+?) (?:a|en) (?:el calendario|la agenda|mi agenda|mi calendario)(.*)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return n.eventRule(m[1] + " " + m[2])
	})
	on(`(?:que (?:tengo|hay|citas tengo|planes tengo|me espera)|mi agenda|(?:dime |leeme )?(?:la |mi )?agenda|citas)(?: (?:en la agenda|en el calendario|apuntado|programado))?(?: (?:de|para|del|en))?( .+)?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.agendaRule(ctx, strings.TrimSpace(m[1]))
	})
	on(`(?:buenos dias|buenas tardes|buenas noches|(?:dame |hazme )?(?:un |el |mi )?resumen(?: del dia| de hoy| diario)?|como (?:va|esta|viene) (?:el|mi) dia|que tal (?:el|mi) dia|ponme al dia)`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		return say("hoy", "%s", n.Briefing(ctx))
	})

	on(please+`(?:cancela|borra|elimina|quita|anula) (?:la |el |mi )?((?:cita|reunion|evento|quedada|comida|cena|clase|partido|viaje|visita)\b.*)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return n.dropEvent(m[1])
	})

	// Messages and mail.
	on(please+`(?:responde|respondele|contesta|contestale|escribe|escribele|manda|mandale|envia|enviale|dile)(?: (?:un |una )?(mensaje|whatsapp|wasap|telegram|sms))?(?: (?:por|en) (whatsapp|telegram|sms|instagram|signal))? a ([a-z0-9? ]+?)(?: (?:por|en) (whatsapp|telegram|sms|instagram|signal))?(?: que | diciendo(?:le)?(?: que)? |: ?|, )(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		app := plain(m[2] + m[4])
		if k := plain(m[1]); app == "" && k != "mensaje" {
			app = strings.Replace(k, "wasap", "whatsapp", 1)
		}
		return n.writeTo(app, m[3], m[5])
	})
	on(please+`(?:(?:que|tengo|hay|lee|leeme|dime|ver|mira|revisa|ensename) )?(?:algun |los |mis |el |nuevos? )*(?:correos?|e-?mails?|bandeja de entrada)(?: nuevos?| sin leer| tengo| hay)*(?: de (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("bandeja", "%s", n.sayMail(m[1]))
	})
	on(please+`(?:(?:que|tengo|hay|lee|leeme|dime|ver|mira|revisa|ensename) )?(?:algun |los |mis |el |nuevos? )*(mensajes?|whatsapps?|wasaps?|telegram|sms)(?: nuevos?| sin leer| tengo| hay)*(?: de (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		app := strings.TrimSuffix(strings.ReplaceAll(plain(m[1]), "wasap", "whatsapp"), "s")
		if strings.HasPrefix(app, "mensaje") {
			app = ""
		}
		if plain(m[1]) == "sms" {
			app = "sms"
		}
		who := m[2]
		if w := plain(who); w == "whatsapp" || w == "telegram" {
			app, who = w, ""
		}
		return say("bandeja", "%s", n.sayMessages(app, who))
	})
	on(`(?:que )?(?:me )?(?:ha|han) (?:dicho|escrito|mandado|enviado|puesto) (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		return say("bandeja", "%s", n.sayMessages("", m[1]))
	})

	// The phone.
	on(please+`(?:llama|llamale|telefonea|marca)(?: por telefono)? (?:a la |a los |a las |al numero |al |a |el |el numero )?(.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		return n.callRule(ctx, m[1], in, true)
	})
	on(please+`(enciende|pon|activa|apaga|quita|desactiva) la linterna(?: del (?:movil|telefono))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		w := plain(m[1])
		msg, err := n.onPhone(ctx, in, "torch", Doc{"on": w == "enciende" || w == "pon" || w == "activa"})
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	})
	on(please+`(?:haz sonar|haz que suene|busca|buscame|encuentra|localiza|donde (?:esta|he dejado|he puesto)) (?:el |mi )?(?:movil|telefono)`, func(n *Node, ctx context.Context, _ []string, in askIn) (*reply, error) {
		if _, err := n.onPhone(ctx, askIn{}, "ring", Doc{}); err != nil {
			return nil, err
		}
		return say("", "Lo estoy haciendo sonar.")
	})
	on(please+`(?:(?:pon|ponme|deja) (?:el |mi )?(?:movil|telefono) (?:en|con) (silencio|vibracion|modo silencio|sonido)|(silencia) (?:el |mi )?(?:movil|telefono)|(quita) el silencio(?: del (?:movil|telefono))?)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		act := "silent"
		if plain(m[1]) == "sonido" || m[3] != "" {
			act = "sound"
		}
		msg, err := n.onPhone(ctx, in, act, Doc{})
		if err != nil {
			return nil, err
		}
		return say("", "%s", msg)
	})
	on(`(?:cuanta |que |como (?:va|esta) (?:de )?(?:la )?)?bateria(?: (?:le queda|tiene|hay|queda|me queda|tengo))?(?: (?:a|al|el|en el|del|de))?(?: (?:mi |el )?(?:movil|telefono))?`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		for _, d := range n.StatusAll(ctx) {
			if b, ok := d["battery"].(float64); ok && d.Str("kind") == "movil" {
				return say("equipo", "Al móvil le queda un %.0f %% de batería.", b)
			}
		}
		return say("", "Ahora no llego al móvil para mirarlo.")
	})

	// Music.
	on(please+`(?:(pausa|para|deten|quita|reanuda|continua|sigue con|vuelve a poner) (?:la )?(?:musica|cancion|reproduccion|video)|(?:pon |pasa a |salta a |ponme |pasa )?(?:la )?(siguiente|anterior|proxima) cancion|(?:pon |ponme |pasa a )?(?:la )?cancion (siguiente|anterior)|(salta|pasa|cambia)(?: de)? (?:esta |la )?cancion)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		act := "play"
		switch w := plain(m[1] + m[2] + m[3] + m[4]); w {
		case "siguiente", "proxima", "salta", "pasa", "cambia":
			act = "next"
		case "anterior":
			act = "prev"
		case "pausa", "para", "deten", "quita":
			act = "stop"
		}
		msg, err := n.Control(ctx, n.theDevice(in, ""), act, Doc{})
		if err != nil {
			return nil, err
		}
		return say("", "%s.", strings.TrimRight(msg, "."))
	})
	on(please+`(?:pon|ponme|reproduce|reproduceme|toca|escuchar|quiero (?:escuchar|oir)) (?:(?:algo de )?musica(?: de(?:l| la| los| las)?)?|la cancion(?: de)?|canciones de(?:l| la| los| las)?|algo de|el disco(?: de)?|la lista|el podcast(?: de)?) (.+?)(?: en (spotify|youtube music|youtube|tidal|deezer|amazon music))?`, playRule)
	on(please+`(?:pon|ponme|reproduce|busca) (.+?) en (spotify|youtube music|youtube|tidal|deezer|amazon music)`, playRule)
	on(please+`(?:reproduce|reproduceme) (.+)()`, playRule)
	on(please+`(?:pon|ponme) (?:algo de )?(musica)()`, playRule)
	on(please+`(?:pon|ponme) (?:un poco de )?(jazz|rock|pop|flamenco|musica clasica|clasica|salsa|reggaeton|regueton|techno|tecno|house|blues|rap|trap|hip hop|soul|funk|metal|punk|indie|bachata|merengue|cumbia|rumba|opera|villancicos|lofi|lo-fi|bossa nova|reggae|country)()`, playRule)

	// The way there, and places.
	on(please+`(?:como (?:llego|voy|ir|llegar|puedo ir|puedo llegar|se va|se llega)|llevame|guiame|navega|(?:dame |dime )?(?:la ruta|el camino|indicaciones)|ruta)(?: para ir)? (?:hasta el |hasta la |hasta |a la |a los |a las |al |a )(.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		return n.goRule(ctx, m[1], in)
	})
	on(please+`(?:(?:donde (?:hay|queda|tengo|encuentro|esta)|busca|buscame|encuentra|encuentrame|dime|hay) )?(?:algun |alguna |un |una |el |la |los |las )?([a-z?]+(?: de [a-z]+| [a-z]+)??)( mas cercan[oa]s?| cercan[oa]s?| cerca(?: de (?:mi|aqui|casa))?| por aqui(?: cerca)?| en mi (?:zona|barrio))?( (?:que este |que esten |de )?(?:abiert[oa]s?|guardia)(?: ahora)?)?( mas cercan[oa]s?| cerca(?: de (?:mi|aqui|casa))?| por aqui(?: cerca)?)?(?: en ([a-z? ]+))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if kind, _ := trade(m[1]); kind == "" || m[2]+m[3]+m[4]+m[5] == "" && !reWhere2.MatchString(plain(in.Text)) {
			return nil, nil
		}
		l, err := n.Sites(ctx, m[1], m[5], in.Device)
		if err != nil {
			return nil, err
		}
		what := "ninguna " + m[1]
		if m[3] != "" { // those that are known to be shut are of no use now
			var on []Doc
			for _, d := range l {
				if d["open"] != false {
					on = append(on, d)
				}
			}
			l = on
			what += " abierta"
		}
		return n.saySites(l, what+" cerca", true), nil
	})
	on(please+`(?:(?:cual es|dime|dame|busca|buscame|necesito|que) )?(?:el )?(?:telefono|numero)(?: de telefono)?(?: tiene)? (?:de la |de los |de |del |el |la )?(.+)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if said, err := n.onPhone(ctx, in, "contact", Doc{"name": m[1]}); err == nil && said != "" {
			return say("", "%s.", strings.ReplaceAll(strings.ReplaceAll(said, "\t", ": "), "\n", ". "))
		}
		d, err := n.theSite(ctx, m[1], in.Device)
		if err != nil {
			return nil, err
		}
		if d == nil || d.Str("tel") == "" {
			return nil, nil
		}
		return n.saySites([]Doc{d}, "", false), nil
	})
	on(please+`(?:a que hora (?:abre|cierra)n?|cuando (?:abre|cierra)n?|(?:que |dime el |cual es el )?horario (?:tiene|de)|hasta que hora (?:abre|esta abierto)|esta(?:n)? abiert[oa]s?)(?: hoy| ahora)? (?:el |la |los |las )?(.+?)(?: hoy| ahora)?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		d, err := n.theSite(ctx, m[1], in.Device)
		if err != nil {
			return nil, err
		}
		if d == nil || d.Str("hours") == "" {
			return nil, nil
		}
		r, _ := say("", "%s: %s. Su horario: %s.", d.Str("title"), d.Str("now"), d.Str("hours"))
		r.Cards = []Doc{d}
		return r, nil
	})

	// The world outside.
	on(`(?:que (?:noticias hay|ha pasado|dicen las noticias|pasa en el mundo)|(?:dime |leeme |cuentame |ensename |ver |pon |ponme )?(?:las |los )?(?:ultimas )?(?:noticias|titulares))(?: de hoy| hoy| de ahora)?(?: (?:de|sobre|del|acerca de|en) (.+))?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.sayNews(ctx, m[1])
	})
	on(please+`(?:(?:busca|buscame|mira|mirame|consulta|investiga) (?:en (?:internet|google|la web|la red) (?:que |si |sobre )?(.+)|(.+?) en (?:internet|google|la web|la red))|googlea (.+))`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		if n.brain.ready() != "" || len(n.heads()) > 0 {
			return nil, nil // the model reads what it finds, which is better than a list
		}
		return n.lookUp(ctx, m[1]+m[2]+m[3])
	})
	on(`(?:(?:a )?cuanto (?:es|son|seria|serian|esta|estan)|convierte|pasa|pasame)? ?(\d[\d.,]*|un|una) ([a-z ]+?) (?:en|a|son en) ([a-z ]+)`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.convert(ctx, amount(m[1]), m[2], m[3])
	})
	on(`(?:cuantos|cuantas) ([a-z ]+?) (?:son|hay en|tiene|tienen|es|seria|serian) (\d[\d.,]*|un|una) ([a-z ]+)`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.convert(ctx, amount(m[2]), m[3], m[1])
	})
	on(please+`(?:a (?:cuanto|como) (?:esta|va)|cuanto vale) (?:hoy )?(?:el |la )?(.+?)(?: hoy)?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		switch coins[one(m[1])] {
		case "":
			return nil, nil
		case "EUR":
			return n.convert(ctx, 1, m[1], "dólar")
		}
		return n.convert(ctx, 1, m[1], "euro")
	})

	// Notes.
	on(please+`(?:toma nota|apunta|apuntame|anota|anotame|nueva nota|crea una nota|nota)(?: de que| que| de|:)? (.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		// "Apunta dentista el lunes a las 5" is a plan, not a note.
		if w, _, ok := parseWhen(m[1], n.clock()); ok && w.Said && (w.Time != "" || w.Until != "") {
			return n.eventRule(m[1])
		}
		if low := plain(m[1]); reToDo.MatchString(low) && !reNoVerb.MatchString(low) {
			return n.taskRule(m[1])
		}
		if _, err := n.S.Add("notes", Doc{"text": capital(m[1]), "created": n.now().UnixMilli()}); err != nil {
			return nil, err
		}
		return say("notas", "Apuntado: %s.", capital(strings.TrimRight(m[1], ".")))
	})

	// Money.
	on(please+`(?:he |me he )?(?:gastado|pagado|gaste|pague|apunta un gasto de|anota un gasto de|gasto de) (?:de )?(\d+(?:[.,]\d{1,2})?) ?(?:e|euros?|eur)?(?: (?:en|de|por|para) (.+))?`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		v, err := strconv.ParseFloat(strings.Replace(m[1], ",", ".", 1), 64)
		if err != nil {
			return nil, err
		}
		what := m[2]
		if what == "" {
			what = "Gasto"
		}
		d, err := n.AddSpend(v, what)
		if err != nil {
			return nil, err
		}
		return say("gastos", "Apuntado: %s en %s.", euros(v), d.Str("text"))
	})
	on(`(?:cuanto (?:he gastado|llevo gastado|gasto)|(?:mis |los )?gastos)(?: (?:este|del|de este) mes)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("gastos", "%s", n.saySpend())
	})

	// Weather.
	on(`(?:que tiempo (?:hace|hara|va a hacer|tenemos|hay)|(?:va a llover|llovera|hace frio|hara frio|hace calor|hara calor)|(?:como esta |dime )?(?:el |la )?(?:tiempo|prevision|temperatura))(?: (?:para|de))?(?: (hoy|manana|pasado manana|el (?:`+dayWord+`)))?(?: en (.+?))?(?: (hoy|manana|pasado manana))?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		return n.weatherRule(ctx, m[1]+m[3], m[2])
	})

	// Programs and apps.
	on(please+`(?:abre|abreme|inicia|lanza|ejecuta|arranca) (?:la (?:app|aplicacion|pagina)(?: de)? |el programa |la web(?: de)? )?(.+?)(?: en (?:el |mi )?(movil|telefono|pc|ordenador|portatil|sobremesa))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if reThings.MatchString(plain(m[1])) && !n.hasHouse() {
			return noHouse()
		}
		return n.appRule(ctx, m[1], m[2], in)
	})

	// The computers.
	on(please+`(bloquea|suspende|duerme|apaga|reinicia|enciende|despierta)(?:r)? (?:el |mi )?(?:pc|ordenador|portatil|equipo|sobremesa|torre)(?: (.+))?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		act := map[string]string{"bloquea": "lock", "suspende": "sleep", "duerme": "sleep", "apaga": "shutdown", "reinicia": "restart", "enciende": "wake", "despierta": "wake"}[plain(m[1])]
		return n.controlRule(ctx, act, m[2])
	})
	on(please+`(sube|baja|quita|silencia|pon)(?:r)? (?:el )?(?:volumen|sonido)(?: del (?:pc|ordenador))?(?: (.+))?`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		act := map[string]string{"sube": "volup", "baja": "voldown", "quita": "mute", "silencia": "mute", "pon": "mute"}[plain(m[1])]
		if d := n.S.Get("devices", n.theDevice(in, m[2])); d != nil && d.Str("kind") == "movil" && !strings.Contains(plain(in.Text), "pc") && !strings.Contains(plain(in.Text), "ordenador") {
			msg, err := n.Control(ctx, d.ID(), act, Doc{})
			if err != nil {
				return nil, err
			}
			return say("", "%s", msg)
		}
		return n.controlRule(ctx, act, m[2])
	})
	on(`(?:como (?:va|van|esta|estan) (?:el |mi |los )?(?:pc|ordenador|ordenadores|equipos?|grafica|gpu)|(?:estado|temperatura) (?:del pc|del ordenador|de la grafica|de la gpu))`, func(n *Node, ctx context.Context, _ []string, _ askIn) (*reply, error) {
		return say("equipo", "%s", n.sayStatus(ctx))
	})

	// Sums.
	on(`(?:cuanto (?:es|son|da|sale|hace)|calcula|calculame|dime cuanto (?:es|son))? ?((?:el )?[0-9(].*)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
		v, err := calculate(inSigns(strings.TrimRight(plain(m[1]), " .!?")))
		if err != nil {
			return nil, nil
		}
		return say("", "%s", sayNumber(v))
	})

	// Odds and ends.
	on(please+`(?:que hora es|dime la hora|la hora)(?: ahora)? en (.+?)(?: ahora)?`, func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) {
		l, err := n.FindPlaces(ctx, m[1])
		if err != nil {
			return nil, errors.New("no he podido mirar qué hora es allí")
		}
		if len(l) > 0 {
			if z, err := time.LoadLocation(l[0].Str("zone")); err == nil && l[0].Str("zone") != "" {
				t := n.now().In(z)
				day := ""
				if t.Format(dayFmt) != n.today() {
					day = " del " + sayDay(t.Format(dayFmt), n.clock())
					day = strings.Replace(strings.Replace(day, "del el ", "del ", 1), "del mañana", "de mañana", 1)
					day = strings.Replace(day, "del ayer", "de ayer", 1)
				}
				verb := "son las"
				if t.Hour() == 1 {
					verb = "es la"
				}
				return say("", "En %s %s %s%s.", l[0].Str("name"), verb, t.Format("15:04"), day)
			}
		}
		return say("", "No sé dónde está %s.", m[1])
	})
	on(`(?:que hora es|dime la hora|la hora)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("", "Son las %s.", n.clock().Format("15:04"))
	})
	on(`(?:que (?:dia|fecha) es(?: hoy)?|a que estamos(?: hoy)?)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		t := n.clock()
		return say("", "Hoy es %s, %d de %s de %d.", weekdays[t.Weekday()], t.Day(), months[t.Month()-1], t.Year())
	})
	on(`(?:ayuda|que (?:puedes|sabes) hacer|como funcionas|help)`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("", "%s", helpText)
	})
	lastDaily()
}

var (
	reAlarm  = regexp.MustCompile(`(?i)(?:las? |mis? |todas las )?(?:alarmas?|despertador)(?: de)?`)
	reAlarms = regexp.MustCompile(`^(?:todas )?(?:las |mis )alarmas$|^alarmas$`)
	reWhere2 = regexp.MustCompile(`\bdonde\b|\bbusca(?:me)?\b|\bencuentra(?:me)?\b|\bhay\b`)
)

func amount(s string) float64 {
	if v := numbers[plain(s)]; v > 0 {
		return float64(v)
	}
	s = strings.TrimRight(s, ".,")
	if strings.Contains(s, ",") {
		s = strings.Replace(strings.ReplaceAll(s, ".", ""), ",", ".", 1)
	} else if i := strings.LastIndex(s, "."); i > 0 && len(s)-i == 4 {
		s = strings.ReplaceAll(s, ".", "")
	}
	v, _ := strconv.ParseFloat(s, 64)
	return v
}

func playRule(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
	return n.musicRule(ctx, m[1], m[2], in)
}

var (
	signs = strings.NewReplacer(" multiplicado por ", "*", " dividido entre ", "/", " dividido por ", "/", " por ciento ", "% ", " por ", "*", " x ", "*", " entre ", "/", " mas ", "+", " menos ", "-", " al cuadrado", "^2", " al cubo", "^3", " elevado a ", "^", "€", "", " euros", "", "la raiz de ", "0.5^")
	reOf  = regexp.MustCompile(`% (?:de|sobre) `)
	reDot = regexp.MustCompile(`(\d)\.(\d{3})(\D|$)`)
)

// inSigns turns "el 21% de 1.350" into "21%*1350".
func inSigns(s string) string {
	s = strings.TrimPrefix(s, "el ")
	if strings.HasSuffix(s, " por ciento") {
		s += " "
	}
	s = reOf.ReplaceAllString(signs.Replace(s), "%*")
	return reDot.ReplaceAllString(s, "$1$2$3")
}

func sayNumber(v float64) string {
	s := strconv.FormatFloat(v, 'f', 6, 64)
	s = strings.TrimRight(strings.TrimRight(s, "0"), ".")
	return strings.Replace(s, ".", ",", 1)
}

// Two orders in one breath: "apunta cinta en la compra y dime qué tengo mañana".
var reAnd = regexp.MustCompile(`(?:,| y| y luego| y despues| y tambien) (?:dime (?:que|si|la|el|mi|como|cuanto)|recuerdame|avisame|(?:anade|apunta|crea|borra|quita|pon|manda|escribe|enciende|apaga|suspende|bloquea) )`)
var reLetter = regexp.MustCompile(`^` + please + `(?:responde|contesta|escribe|manda|envia|dile|apunta que|anota que|toma nota)`)

func splitOrders(text string) []string {
	r := []rune(text)
	low := plain(text)
	if len(low) != len(r) || reLetter.MatchString(low[reCall.FindStringIndex(strings.TrimLeft(low, "¿¡ "))[1]:]) {
		return []string{text} // what a message says is not ours to cut
	}
	var out []string
	from := 0
	for _, m := range reAnd.FindAllStringIndex(low, 4) {
		cut := m[0]
		out = append(out, strings.TrimSpace(string(r[from:cut])))
		rest := strings.TrimLeft(low[cut:], ",")
		skip := len(low[cut:]) - len(rest)
		for _, w := range []string{" y luego ", " y despues ", " y tambien ", " y ", " "} {
			if strings.HasPrefix(rest, w) {
				skip += len(w)
				break
			}
		}
		from = cut + skip
	}
	out = append(out, strings.TrimSpace(string(r[from:])))
	for _, s := range out {
		if len(strings.Fields(s)) < 2 {
			return []string{text}
		}
	}
	return out
}

// severally does several orders one after another.
func (n *Node) severally(ctx context.Context, parts []string, in askIn) *reply {
	all := &reply{By: "milop"}
	var said []string
	for _, p := range parts {
		in.Text = p
		r, err := n.byRules(ctx, in)
		switch {
		case err != nil:
			said = append(said, "No he podido: "+err.Error()+".")
		case r == nil:
			said = append(said, "Esto no lo he entendido: «"+p+"».")
		default:
			said = append(said, r.Text)
			all.Props, all.Cards = append(all.Props, r.Props...), append(all.Cards, r.Cards...)
			all.View = r.View
		}
	}
	all.Text = strings.Join(said, "\n")
	return all
}

const helpText = `Puedes pedirme, por ejemplo:
- «Recuérdame mañana a las 9 llamar al dentista»
- «Crea una reunión el jueves de 10 a 11»
- «¿Qué tengo mañana?» o «Resumen»
- «Añade leche y pan a la lista de la compra»
- «Compra pilas en Amazon»
- «Reserva mesa para 4 el sábado a las 9 en Casa Lola»
- «¿Cómo va el encargo?» o «Para el encargo»
- «¿Tengo correos?» o «¿Qué me ha escrito Ana?»
- «Responde a Ana que llego en 10 minutos»
- «He gastado 12,50 en gasolina»
- «Pon un temporizador de 10 minutos» o «Despiértame mañana a las 7»
- «Llama a Ana», «Enciende la linterna» o «¿Dónde está mi móvil?»
- «Pon música de Queen en Spotify» o «Abre la cámara»
- «¿Dónde hay una farmacia abierta?» o «¿Cómo llego a la estación?»
- «¿A qué hora cierra Casa Lola?» o «¿Cuánto son 50 dólares en euros?»
- «Noticias» o «Busca en internet cómo quitar una mancha de vino»
- «Recuerda que el coche está en la planta 3» y luego «¿Dónde está el coche?»
- «Enciende la luz del salón», si conectas Home Assistant en Ajustes
- «Apaga las pantallas» o «Enciende las pantallas»: las de todos los ordenadores, con sus luces
- «Suspende el PC», «Pon el volumen al 30» o «Haz una captura de pantalla»
- «Cambia el dentista al miércoles a las 6» o «¿Cuánto falta para Navidad?»
- «Deshaz», si he apuntado algo que no era
Con la IA descargada puedes preguntarme además lo que quieras, con tus palabras, y darme fotos y documentos para que los lea.`

func buyRule(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
	names, err := n.AddBuy(reItems.Split(m[1], -1))
	if err != nil {
		return nil, err
	}
	if len(names) == 0 {
		return nil, nil
	}
	return say("compra", "En la lista de la compra: %s.", joinY(names))
}

func (n *Node) taskRule(text string) (*reply, error) {
	w, left, ok := parseWhen(text, n.clock())
	if !ok {
		left = trimTitle(text)
	} else if left == "" && w.Time != "" {
		left = "Aviso"
	}
	d, err := n.AddTask(left, w)
	if err != nil {
		return nil, err
	}
	if w.Date == "" {
		return say("tareas", "Tarea apuntada: %s.", d.Str("text"))
	}
	s := sayWhen(w.Date, w.Time, n.clock())
	if r := sayRepeat(w.Repeat); r != "" {
		s += ", " + r
	}
	if w.Time != "" {
		return say("tareas", "Te lo recuerdo %s: %s.", s, d.Str("text"))
	}
	return say("tareas", "Tarea para %s: %s.", s, d.Str("text"))
}

func sayRepeat(r string) string {
	return map[string]string{"dia": "cada día", "laborables": "de lunes a viernes", "semana": "cada semana", "mes": "cada mes", "ano": "cada año"}[r]
}

func (n *Node) eventRule(text string) (*reply, error) {
	if l := eachDay(text); len(l) > 1 { // "gimnasio los lunes y miércoles": one of each
		var out *reply
		var said []string
		for _, x := range l {
			r, err := n.eventRule(x)
			if err != nil || r == nil {
				return r, err
			}
			out, said = r, append(said, strings.TrimSuffix(r.Text, "."))
		}
		for i := range said[1:] {
			_, said[i+1], _ = strings.Cut(said[i+1], ", ")
		}
		return say(out.View, "%s.", joinY(said))
	}
	place := ""
	w, left, ok := parseWhen(text, n.clock())
	if !ok || left == "" {
		return nil, nil // not clear enough: let the model have a go
	}
	if i := strings.LastIndex(plain(left), " en "); i > 0 {
		r := []rune(left)
		place = strings.TrimSpace(string(r[i+4:]))
		left = strings.TrimSpace(string(r[:i]))
	}
	d, err := n.AddEvent(left, w, place)
	if err != nil {
		return nil, err
	}
	s := sayWhen(w.Date, w.Time, n.clock())
	if w.Until != "" {
		s += " hasta " + sayDay(w.Until, n.clock())
	}
	if r := sayRepeat(w.Repeat); r != "" {
		s += ", " + r
	}
	if place != "" {
		s += " en " + place
	}
	return say("agenda", "En la agenda: %s, %s.", d.Str("title"), s)
}

// dropEvent asks before taking something out of the agenda.
func (n *Node) dropEvent(text string) (*reply, error) {
	w, left, ok := parseWhen(text, n.clock())
	today := n.today()
	d := best(n.S.List("events", func(d Doc) bool {
		if ok && w.Said {
			return happens(d, w.Date, n.loc)
		}
		return d.Str("date") >= today || d.Str("repeat") != ""
	}), "title", strings.TrimSpace(left))
	if d == nil {
		return say("agenda", "No encuentro esa cita en la agenda.")
	}
	p, err := n.propose("delete", "Borrar de la agenda", d.Str("title")+", "+sayWhen(d.Str("date"), d.Str("start"), n.clock()), Doc{"col": "events", "id": d.ID()})
	if err != nil {
		return nil, err
	}
	return &reply{Text: fmt.Sprintf("¿Borro «%s», %s?", d.Str("title"), sayWhen(d.Str("date"), d.Str("start"), n.clock())), Props: []string{p.ID()}, View: "agenda", By: "milop"}, nil
}

var reThisWeek = regexp.MustCompile(`\b(?:esta semana|la semana)\b`)

func (n *Node) agendaRule(ctx context.Context, text string) (*reply, error) {
	low := plain(text)
	now := n.clock()
	if low == "" || low == "hoy" {
		return say("hoy", "%s", n.sayAgenda(n.today(), n.today()))
	}
	if reNextWeek.MatchString(low) {
		mon := now.AddDate(0, 0, -(int(now.Weekday())+6)%7+7)
		return say("agenda", "%s", n.sayAgenda(mon.Format(dayFmt), mon.AddDate(0, 0, 6).Format(dayFmt)))
	}
	if reThisWeek.MatchString(low) {
		sun := now.AddDate(0, 0, (7-int(now.Weekday()))%7)
		return say("agenda", "%s", n.sayAgenda(n.today(), sun.Format(dayFmt)))
	}
	if strings.Contains(low, "fin de semana") || strings.Contains(low, "finde") {
		sat := now.AddDate(0, 0, (6-int(now.Weekday())+7)%7)
		return say("agenda", "%s", n.sayAgenda(sat.Format(dayFmt), sat.AddDate(0, 0, 1).Format(dayFmt)))
	}
	if m := reWholeMonth.FindStringSubmatch(low); m != nil {
		from := now
		if m[1] == "" {
			from = time.Date(now.Year(), now.Month()+1, 1, 12, 0, 0, 0, now.Location())
		}
		last := time.Date(from.Year(), from.Month()+1, 0, 12, 0, 0, 0, now.Location())
		return say("agenda", "%s", n.sayAgenda(from.Format(dayFmt), last.Format(dayFmt)))
	}
	w, left, ok := parseWhen(text, now)
	if !ok || len(left) > 3 {
		return nil, nil
	}
	return say("agenda", "%s", n.sayAgenda(w.Date, w.Date))
}

func doneRule(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) {
	d := best(n.S.List("tasks", func(d Doc) bool { return !d.Bool("done") }), "text", m[1])
	if d == nil {
		return nil, nil
	}
	if err := n.SetTask(d.ID(), true); err != nil {
		return nil, err
	}
	return say("tareas", "Hecho: %s.", d.Str("text"))
}

func (n *Node) buyNow(what, shop string) (*reply, error) {
	var items []Doc
	if what == "" {
		items = n.toBuy()
		if len(items) == 0 {
			return say("compra", "La lista de la compra está vacía.")
		}
	} else {
		// Something bought before keeps its link.
		if d := best(n.S.List("buy", nil), "text", what); d != nil && plain(d.Str("text")) == plain(what) {
			items = []Doc{d}
		} else {
			items = []Doc{{"text": capital(what), "qty": 1.0}}
		}
	}
	links := n.Cart(items, shop)
	var names []string
	for _, l := range links {
		names = append(names, l.Label)
	}
	title := "Comprar " + strings.ToLower(items[0].Str("text")[:1]) + items[0].Str("text")[1:]
	if len(items) > 1 {
		title = "Comprar " + count(len(items), "cosa", "cosas")
	}
	p, err := n.propose("cart", title, strings.Join(names, "\n"), Doc{"links": links})
	if err != nil {
		return nil, err
	}
	return &reply{Text: "Te lo dejo preparado. Ábrelo y termina tú el pago.", Props: []string{p.ID()}, View: "compra", By: "milop"}, nil
}

// writeTo prepares a message to someone, answering their conversation when there is one.
func (n *Node) writeTo(app, who, text string) (*reply, error) {
	who = strings.TrimSpace(who)
	key, by := "", app
	if len(n.recentMsgs(false, "", who, false, 1)) == 0 {
		who = n.closest(who)
	}
	chat := capital(who)
	for _, d := range n.recentMsgs(false, "", who, false, 400) {
		if d.Bool("group") && !mentions(plain(d.Str("chat")), plain(who)) { // written by them, but in front of others
			if chat == capital(who) && !d.Bool("out") {
				chat = d.Str("from")
			}
			continue
		}
		if by != "" && d.Str("app") != by { // not the app asked for, but the name is the same
			if chat == capital(who) {
				chat = d.Str("chat")
			}
			continue
		}
		chat, app, key = d.Str("chat"), d.Str("app"), d.Str("key")
		break
	}
	if app == "" {
		app = "whatsapp"
	}
	p, err := n.propose("message", "Mensaje a "+chat+" por "+appName(app), capital(text), Doc{"app": app, "chat": chat, "key": key, "text": capital(text)})
	if err != nil {
		return nil, err
	}
	return &reply{Text: fmt.Sprintf("Mensaje para %s: «%s». ¿Lo envío?", chat, capital(text)), Props: []string{p.ID()}, View: "bandeja", By: "milop"}, nil
}

// byRules tries the orders one after another. It answers nil when none fits.
func (n *Node) byRules(ctx context.Context, in askIn) (*reply, error) {
	runes := []rune(strings.TrimSpace(strings.Trim(in.Text, "¿¡ ")))
	if len(runes) == 0 || len(runes) > 400 {
		return nil, nil
	}
	low := plain(string(runes))
	from := reCall.FindStringIndex(low)[1]
	to := len(low)
	if m := rePolite.FindStringIndex(low); m != nil && m[0] > from {
		to = m[0]
	}
	low, runes = low[from:to], runes[from:to]
	for len(runes) > 0 && (runes[0] == '¿' || runes[0] == '¡' || runes[0] == ' ') {
		low, runes = low[1:], runes[1:]
	}
	if !reLetter.MatchString(low) { // how a message to somebody ends is theirs
		k := len(strings.TrimRight(low, " ?!"))
		low, runes = low[:k], runes[:k]
	}
	for _, r := range rules {
		at := r.re.FindStringSubmatchIndex(low)
		if at == nil {
			continue
		}
		m := make([]string, len(at)/2)
		for i := range m {
			if at[2*i] >= 0 {
				m[i] = string(runes[at[2*i]:at[2*i+1]])
			}
		}
		out, err := r.do(n, ctx, m, in)
		if err != nil || out != nil {
			return out, err
		}
	}
	return nil, nil
}
