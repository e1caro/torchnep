package core

import (
	"errors"
	"regexp"
	"slices"
	"strings"
)

// Which mail is worth being shown. What a person writes always is. Of what the machines of companies send, only what
// one would miss: a payment, a delivery, an appointment, the security of an account. The rest is kept apart, in
// "Automáticos". Everything is decided here, with what the mail says of itself: nothing leaves the device.

// senders is the setting with what its owner has said of an address: "show" or "hide". It wins over everything.
const senders = "senders"

var (
	// The part before the @ of who does not read the answers.
	reMachine = regexp.MustCompile(`^(?:.*[._+-])?(?:no[._-]?reply|do[._-]?not[._-]?reply|no[._-]?respond(?:er|as)|no[._-]?contest(?:ar|es)|notices?|notif(?:y|ications?|icacion(?:es)?)|newsletters?|boletin(?:es)?|news|noticias|mailer(?:-daemon)?|mailing|marketing|promo(?:s|cion(?:es)?|tions?)?|ofertas?|offers?|deals|alertas?|alerts?|avisos?|automated|comunicacion(?:es)?|updates?|bounces?)\d*(?:[._+-].*)?$`)
	// Networks and portals: their notices are many, and only those of money or security matter.
	reSocial   = regexp.MustCompile(`(?:^|\.)(?:linkedin|facebook|facebookmail|instagram|twitter|x|tiktok|pinterest|youtube|quora|reddit|redditmail|snapchat|twitch|discord|strava|nextdoor|medium|substack|infojobs|glassdoor|indeed)\.\w+$`)
	reOfficial = regexp.MustCompile(`(?:^|\.)(?:gob\.es|gov|gov\.\w\w|seg-social\.es|agenciatributaria\.\w+|dgt\.es|juntadeandalucia\.es|gencat\.cat|euskadi\.eus|xunta\.gal|gva\.es|comunidad\.madrid|madrid\.org|carm\.es|jcyl\.es|jccm\.es)$`)
	reCode     = regexp.MustCompile(`codigo de (?:verificacion|seguridad|acceso|confirmacion|un solo uso)|(?:verification|security|login|sign-?in|confirmation|one-?time) (?:code|password|passcode)|\b\d{4,8} (?:es tu|es su|is your)\b|\botp\b`)
	rePromo    = regexp.MustCompile(`entrega especial|special delivery|import charges|duties|(?:cargos?|gastos) de importacion|\bfavou?rit|\bfaves\b|new (?:arrivals|items)|just landed|recien llegad|lo nuevo|limited[- ]time|tiempo limitado|marked (?:it )?(?:all )?down|\bseleccion(?:es)?\b|\btop ventas|mas vendid|best ?sellers?|\d ?%|descuent|\bofertas?\b|\brebaja|\bgratis\b|\bfree\b|\bregal[oa]s?\b|\bcupon|\bcoupon|\bpromo|\bsale\b|\bdeals?\b|black friday|cyber monday|\boutlet\b|\bahorr|\bsave (?:up|big|\d)|ultim[ao]s? (?:horas?|dias?|oportunidad|plazas|unidades)|last chance|no te l[oa]s? pierdas|no te pierdas|don.?t miss|\bnovedades\b|what.?s new|\bnewsletter|\bboletin|\bsorteo|\bconcurso|\bgana\b|\bwin an?\b|tus puntos|your points|recomend|recommend|para ti$|algo para ti|elegidos? para ti|for you$|te puede interesar|\bdescubre|\bdiscover\b|\bencuesta|\bsurvey|\bopin(?:a|as|ion)\b|\bvalora|\brate your|(?:leave|write) a review|review your (?:purchase|order|stay)|te ha parecido|\b(?:como|que tal) (?:te )?(?:ha ido|fue|ha sido|valor|puntu|calific)|(?:tu|your) (?:experiencia|experience)|how (?:was|did)\b|\bcuentanos|\bconsejos\b|\btips\b|\bideas\b|\breserva (?:ya|ahora|hoy|antes|con)\b|\bbook now|a la venta|precios? (?:minimo|especial|bajo|increible)|desde (?:solo )?\d+(?:[.,]\d+)? ?(?:€|euros)|sin intereses|\bsuscribete|\bcarrito|\byour cart\b|echamos de menos|miss you|\bfeliz\b|\bfelices\b|\bhappy (?:birthday|holidays|new year)|\bwebinar`)
	reMatters  = []struct {
		why string
		re  *regexp.Regexp
	}{
		{"seguridad", regexp.MustCompile(`\bcodigo\b|\bcode\b|\bverific|\bverify\b|\bverification|contrasena|\bpassword|inici(?:o|ado|ar) (?:de )?sesion|\bsign(?:ed)?[- ]in\b|\blog(?:ged)?[- ]?in\b|nuevo (?:acceso|dispositivo)|new device|\bseguridad\b|\bsecurity\b|sospechos|suspicious|inusual|unusual|autenticacion|authentication`)},
		{"pago", regexp.MustCompile(`\bfactura|\binvoice|\brecibos?\b|\breceipt|\bpagos?\b|\bpayment|\bcobro|\bcargo\b|\bcharged?\b|\btransferencia|\bdomiciliacion|\breembols|\brefund|\bdevolucion|\bimpag|\bdeuda|\bnomina|\bpayslip|\bbizum\b|\bextracto\b|\bbilling\b`)},
		{"entrega", regexp.MustCompile(`\b(?:tu|su|your) (?:ultimo |ultima )?(?:pedido|order|paquete|package|parcel|envio|shipment|compra|purchase)\b|^(?:pedido|ordered)\b|\bpedido (?:n\b|num|#|\d{4}|enviado|confirmado|recibido|realizado|entregado)|\border (?:#|no\b|num|\d{4}|confirm|has|is|was)|\bconfirmacion (?:de|del) (?:tu |su )?(?:pedido|compra)|\b(?:en camino|en reparto|on its way|out for delivery)\b|^(?:enviado|entregado|shipped|delivered|dispatched)(?: ?:|$)|\b(?:sido|fue|esta|been|was|is|has) (?:enviado|entregado|shipped|delivered|dispatched)\b|\b(?:paquete|parcel|package)\b|\bentrega|\bdelivery\b|\btracking\b|\bdisputa|\bdispute\b|\breclamacion|punto de recogida|list[oa] para recoger|ready for (?:pickup|collection)|\baduana`)},
		{"cita", regexp.MustCompile(`\bcitas?\b|\breservas?\b|\bbooking|\breservation|\bappointment|\bcheck-?in\b|\bembarque|\bboarding|\bvuelos?\b|\bflight|\bbilletes?\b|\btickets?\b|\bentradas?\b|\bitinera|\bcancelad|\bcancell?ed|\baplazad|\bmatricula|\bexamen|\bentrevista|\binterview|\binvitacion:|\binvitation:|\breunion\b|\bmeeting\b|\bconsulta medica`)},
		{"tramite", regexp.MustCompile(`notificacion electronica|\bhacienda\b|agencia tributaria|seguridad social|\bdgt\b|\bdehu\b|\bitv\b|\bmultas?\b|\bsancion|\bdni\b|certificado digital|\bdeclaracion de la renta|\bbecas?\b|\bexpediente|\b(?:tu|su|your) (?:solicitud|application)|\bcontrato|\bcontract\b|\bpoliza|\bfirma(?:r)? |\bdocusign\b|\bsignature request`)},
		{"plazo", regexp.MustCompile(`\bvenc(?:e|en|ido|ida|imiento)\b|\bcaduc|\bexpir|\bsuspen(?:sion|dida|dido|ded|sion)\b|accion (?:necesaria|requerida)|action (?:required|needed)|requiere (?:tu |su )?(?:atencion|accion)|\burgente\b|problema con (?:tu|su)|problem with your|ultimo aviso|final notice|importante sobre (?:tu|su)|important (?:information )?about your|\bprestamo\b|\bcorte (?:de|del) (?:suministro|agua|luz)`)},
		{"devuelto", regexp.MustCompile(`undeliver|delivery status notification|delivery (?:has )?failed|returned mail|mail delivery|no se (?:ha podido|pudo) entregar|correo devuelto`)},
	}
)

var (
	reAgain = regexp.MustCompile(`^(?:re|rv|fw|fwd|enc) ?:`)
	// What stands before the name of a site when it sends to everybody: advertising, or anything.
	reAdSite   = regexp.MustCompile(`^(?:new-?arrivals?|deals?|offers?|ofertas?|promos?|promotions?|promociones|marketing|mktg?|selections?|picks|newsletters?|boletin(?:es)?|edm|sale|rebajas|coupons?|cupones|discounts?|descuentos)\d*$`)
	reBulkSite = regexp.MustCompile(`^(?:e?-?mails?|e|em|mc|mkt|info|news|notices?|notify|notifications?|notificaciones|mailing|mailer|crm|send|comms|comunicacion(?:es)?|members?|accounts?|service|reply|updates?|clientes?|customers?)\d*$`)

	freeMail = words("gmail googlemail hotmail outlook live msn yahoo ymail icloud me mac aol proton protonmail pm gmx mail telefonica movistar orange ono terra ya zoho tutanota tuta fastmail hey yandex")
	shops    = words("aliexpress alibaba amazon temu shein ebay miravia zalando asos zara hm mango pullandbear bershka stradivarius primark decathlon ikea leroymerlin mediamarkt pccomponentes elcorteingles carrefour lidl aldi wallapop vinted etsy privalia booking airbnb expedia trivago edreams skyscanner ryanair vueling iberia renfe blablacar uber cabify glovoapp glovo justeat just-eat deliveroo netflix spotify hbomax disneyplus primevideo steampowered epicgames playstation nintendo riotgames roblox paypal klarna duolingo canva santander bancosantander bbva caixabank bancsabadell bankinter openbank ing unicajabanco kutxabank abanca ibercaja imagin revolut n26")

	// What only stands at the foot of what is sent to everybody.
	footers = []string{"unsubscribe", "cancelar suscripcion", "cancelar la suscripcion", "cancelar tu suscripcion", "cancelar su suscripcion", "anular suscripcion", "anular la suscripcion", "darte de baja", "date de baja", "manage preferences", "manage your preferences", "email preferences", "gestionar preferencias", "gestiona tus preferencias", "view in browser", "view in your browser", "view this email in", "ver en el navegador", "ver en tu navegador", "ver este correo en", "ver este email en", "no respondas a este", "no responda a este", "do not reply to this", "this is an automated", "correo automatico", "mensaje automatico", "generado automaticamente", "enviado automaticamente"}
)

// sift says of a mail whether a machine sent it (auto), whether it is kept apart (bulk), and why it is shown if a
// machine sent it and it is (why).
func (n *Node) sift(d Doc) Doc {
	from := strings.ToLower(strings.TrimSpace(d.Str("from")))
	name, domain, _ := strings.Cut(from, "@")
	subject := plain(d.Str("subject"))
	// A mailing list where people talk, or a shop that answers what one asked: somebody wrote that.
	auto := reMachine.MatchString(plain(name)) || !d.Bool("reply") && !reAgain.MatchString(subject) && (d.Bool("list") || company(d, name, domain))
	why := ""
	if auto {
		why = matters(subject, plain(clip(d.Str("text"), 400)), domain)
		if d.Bool("invite") {
			why = "cita"
		}
	}
	bulk := auto && why == ""
	switch n.Setting(senders)[from] {
	case "show":
		bulk = false
	case "hide":
		bulk = true
	}
	return Doc{"auto": auto, "bulk": bulk, "why": why}
}

// company says whether a mail that carries no mark of being sent by a machine is nevertheless what a company sends to
// everybody. Some leave the marks out, and write each time from another address.
func company(d Doc, name, domain string) bool {
	subs, brand := site(domain)
	if freeMail[brand] {
		return false
	}
	text := plain(d.Str("text"))
	for _, s := range footers {
		if strings.Contains(text, s) {
			return true
		}
	}
	// "Ana García", from ana.garcia@: that is somebody, wherever they work.
	who := strings.FieldsFunc(plain(d.Str("fromName")), func(r rune) bool { return !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9') })
	for _, w := range who {
		if len(w) > 2 && !strings.Contains(brand, w) && strings.Contains(plain(name), w) {
			return false
		}
	}
	if shops[brand] {
		return true
	}
	signed := strings.Join(who, "")
	return min(len(brand), len(signed)) > 3 && (strings.Contains(signed, brand) || strings.Contains(brand, signed)) && slices.ContainsFunc(subs, func(s string) bool { return reAdSite.MatchString(s) || reBulkSite.MatchString(s) })
}

// site parts "news.shop.co.uk" into what stands before the name of the site ("news") and that name ("shop").
func site(domain string) ([]string, string) {
	l := strings.Split(domain, ".")
	n := len(l) - 2
	if n > 0 && len(l[n+1]) == 2 && slices.Contains([]string{"com", "co", "org", "net", "edu", "ac", "gob", "gov"}, l[n]) {
		n--
	}
	if n < 0 {
		return nil, domain
	}
	return l[:n], l[n]
}

func words(s string) map[string]bool {
	m := map[string]bool{}
	for _, w := range strings.Fields(s) {
		m[w] = true
	}
	return m
}

func matters(subject, text, domain string) string {
	if reCode.MatchString(subject) || reCode.MatchString(text) {
		return "seguridad"
	}
	subs, _ := site(domain)
	if rePromo.MatchString(subject) || slices.ContainsFunc(subs, func(s string) bool { return reAdSite.MatchString(s) }) {
		return ""
	}
	social := reSocial.MatchString(domain)
	for _, x := range reMatters {
		if x.re.MatchString(subject) && (!social || x.why == "seguridad" || x.why == "pago") {
			return x.why
		}
	}
	if reOfficial.MatchString(domain) {
		return "tramite"
	}
	return ""
}

// siftAll does it again with the mail that is already here: of one address, or of all of them.
func (n *Node) siftAll(from string) {
	for _, d := range n.S.List("msgs", func(d Doc) bool {
		return d.Str("kind") == "mail" && (from == "" || strings.EqualFold(strings.TrimSpace(d.Str("from")), from))
	}) {
		if _, done := d["auto"]; !done && d.Bool("bulk") { // of a version before 1.33, that only knew this
			d["list"] = true
			_, _ = n.S.Put("msgs", d.ID(), Doc{"list": true})
		}
		_, _ = n.S.Put("msgs", d.ID(), n.sift(d))
	}
}

// Sender keeps what its owner says of the address of a mail: to show what comes from it always, or never.
func (n *Node) Sender(from, what string) error {
	from = strings.ToLower(strings.TrimSpace(from))
	if from == "" || what != "show" && what != "hide" {
		return errors.New("falta la dirección, o qué hacer con ella")
	}
	if _, err := n.S.Put("settings", senders, Doc{from: what}); err != nil {
		return err
	}
	n.siftAll(from)
	return nil
}
