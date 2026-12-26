package core

import (
	"errors"
	"regexp"
	"strings"
)

// Which mail is worth being shown. What a person writes always is. Of what the machines of companies send, only what
// one would miss: a payment, a delivery, an appointment, the security of an account. The rest is kept apart, in
// "Automáticos". Everything is decided here, with what the mail says of itself: nothing leaves the device.

// senders is the setting with what its owner has said of an address: "show" or "hide". It wins over everything.
const senders = "senders"

var (
	// The part before the @ of who does not read the answers.
	reMachine = regexp.MustCompile(`^(?:.*[._+-])?(?:no[._-]?reply|do[._-]?not[._-]?reply|no[._-]?respond(?:er|as)|no[._-]?contest(?:ar|es)|notif(?:y|ications?|icacion(?:es)?)|newsletters?|boletin(?:es)?|news|noticias|mailer(?:-daemon)?|mailing|marketing|promo(?:s|cion(?:es)?|tions?)?|ofertas?|offers?|deals|alertas?|alerts?|avisos?|automated|comunicacion(?:es)?|updates?|bounces?)(?:[._+-].*)?$`)
	// Networks and portals: their notices are many, and only those of money or security matter.
	reSocial   = regexp.MustCompile(`(?:^|\.)(?:linkedin|facebook|facebookmail|instagram|twitter|x|tiktok|pinterest|youtube|quora|reddit|redditmail|snapchat|twitch|discord|strava|nextdoor|medium|substack|infojobs|glassdoor|indeed)\.\w+$`)
	reOfficial = regexp.MustCompile(`(?:^|\.)(?:gob\.es|gov|gov\.\w\w|seg-social\.es|agenciatributaria\.\w+|dgt\.es|juntadeandalucia\.es|gencat\.cat|euskadi\.eus|xunta\.gal|gva\.es|comunidad\.madrid|madrid\.org|carm\.es|jcyl\.es|jccm\.es)$`)
	reCode     = regexp.MustCompile(`codigo de (?:verificacion|seguridad|acceso|confirmacion|un solo uso)|(?:verification|security|login|sign-?in|confirmation|one-?time) (?:code|password|passcode)|\b\d{4,8} (?:es tu|es su|is your)\b|\botp\b`)
	rePromo    = regexp.MustCompile(`\d ?%|descuent|\bofertas?\b|\brebaja|\bgratis\b|\bfree\b|\bregal[oa]s?\b|\bcupon|\bcoupon|\bpromo|\bsale\b|\bdeals?\b|black friday|cyber monday|\boutlet\b|\bahorr|\bsave (?:up|big|\d)|ultim[ao]s? (?:horas?|dias?|oportunidad|plazas|unidades)|last chance|no te l[oa]s? pierdas|no te pierdas|don.?t miss|\bnovedades\b|what.?s new|\bnewsletter|\bboletin|\bsorteo|\bconcurso|\bgana\b|\bwin an?\b|tus puntos|your points|recomend|recommend|para ti$|algo para ti|elegidos? para ti|for you$|te puede interesar|\bdescubre|\bdiscover\b|\bencuesta|\bsurvey|\bopin(?:a|as|ion)\b|\bvalora|\brate your|(?:leave|write) a review|review your (?:purchase|order|stay)|te ha parecido|how (?:was|did)\b|\bcuentanos|\bconsejos\b|\btips\b|\bideas\b|\breserva (?:ya|ahora|hoy|antes|con)\b|\bbook now|a la venta|precios? (?:minimo|especial|bajo|increible)|desde (?:solo )?\d+(?:[.,]\d+)? ?(?:€|euros)|sin intereses|\bsuscribete|\bcarrito|\byour cart\b|echamos de menos|miss you|\bfeliz\b|\bfelices\b|\bhappy (?:birthday|holidays|new year)|\bwebinar`)
	reMatters  = []struct {
		why string
		re  *regexp.Regexp
	}{
		{"seguridad", regexp.MustCompile(`\bcodigo\b|\bcode\b|\bverific|\bverify\b|\bverification|contrasena|\bpassword|inici(?:o|ado|ar) (?:de )?sesion|\bsign(?:ed)?[- ]in\b|\blog(?:ged)?[- ]?in\b|nuevo (?:acceso|dispositivo)|new device|\bseguridad\b|\bsecurity\b|sospechos|suspicious|inusual|unusual|autenticacion|authentication`)},
		{"pago", regexp.MustCompile(`\bfactura|\binvoice|\brecibos?\b|\breceipt|\bpagos?\b|\bpayment|\bcobro|\bcargo\b|\bcharged?\b|\btransferencia|\bdomiciliacion|\breembols|\brefund|\bdevolucion|\bimpag|\bdeuda|\bnomina|\bpayslip|\bbizum\b|\bextracto\b|\bbilling\b`)},
		{"entrega", regexp.MustCompile(`\b(?:tu|su|your) (?:ultimo |ultima )?(?:pedido|order|paquete|package|parcel|envio|shipment|compra|purchase)\b|^(?:pedido|ordered)\b|\bpedido (?:n|#|\d|enviado|confirmado|recibido|realizado)|\border (?:#|no\b|\d|confirm)|\bconfirmacion (?:de|del) (?:tu |su )?(?:pedido|compra)|\b(?:enviado|en camino|en reparto|on its way|out for delivery|shipped|delivered|dispatched)\b|\bentrega|\bdelivery\b|\btracking\b|punto de recogida|list[oa] para recoger|ready for (?:pickup|collection)|\baduana`)},
		{"cita", regexp.MustCompile(`\bcitas?\b|\breservas?\b|\bbooking|\breservation|\bappointment|\bcheck-?in\b|\bembarque|\bboarding|\bvuelos?\b|\bflight|\bbilletes?\b|\btickets?\b|\bentradas?\b|\bitinera|\bcancelad|\bcancell?ed|\baplazad|\bmatricula|\bexamen|\bentrevista|\binterview|\binvitacion:|\binvitation:|\breunion\b|\bmeeting\b|\bconsulta medica`)},
		{"tramite", regexp.MustCompile(`notificacion electronica|\bhacienda\b|agencia tributaria|seguridad social|\bdgt\b|\bdehu\b|\bitv\b|\bmultas?\b|\bsancion|\bdni\b|certificado digital|\bdeclaracion de la renta|\bbecas?\b|\bexpediente|\b(?:tu|su|your) (?:solicitud|application)|\bcontrato|\bcontract\b|\bpoliza|\bfirma(?:r)? |\bdocusign\b|\bsignature request`)},
		{"plazo", regexp.MustCompile(`\bvenc(?:e|en|ido|ida|imiento)\b|\bcaduc|\bexpir|\bsuspen(?:sion|dida|dido|ded|sion)\b|accion (?:necesaria|requerida)|action (?:required|needed)|requiere (?:tu |su )?(?:atencion|accion)|\burgente\b|problema con (?:tu|su)|problem with your|ultimo aviso|final notice|importante sobre (?:tu|su)|important (?:information )?about your|\bprestamo\b|\bcorte (?:de|del) (?:suministro|agua|luz)`)},
		{"devuelto", regexp.MustCompile(`undeliver|delivery status notification|delivery (?:has )?failed|returned mail|mail delivery|no se (?:ha podido|pudo) entregar|correo devuelto`)},
	}
)

// sift says of a mail whether a machine sent it (auto), whether it is kept apart (bulk), and why it is shown if a
// machine sent it and it is (why).
func (n *Node) sift(d Doc) Doc {
	from := strings.ToLower(strings.TrimSpace(d.Str("from")))
	name, domain, _ := strings.Cut(from, "@")
	machine := reMachine.MatchString(plain(name))
	// A mailing list where people talk, or a shop that answers what one asked: somebody wrote that.
	auto := machine || d.Bool("list") && !d.Bool("reply")
	why := ""
	if auto {
		why = matters(plain(d.Str("subject")), plain(clip(d.Str("text"), 400)), domain)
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

func matters(subject, text, domain string) string {
	if reCode.MatchString(subject) || reCode.MatchString(text) {
		return "seguridad"
	}
	if rePromo.MatchString(subject) {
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
