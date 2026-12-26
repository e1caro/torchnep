package core

import (
	"context"
	"crypto"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"path"
	"strings"
	"sync"
	"time"
)

// Alexa speaks to Milop through a private skill. Amazon's servers call an address that leads, through a tunnel, to
// this door on the person's own computer. Everything that is not a signed, recent request of that one skill is
// turned away, as Amazon requires and as anything open to the internet needs.

func (n *Node) serveAlexa() error {
	l, err := net.Listen("tcp4", fmt.Sprintf("127.0.0.1:%d", n.opt.AlexaPort))
	if err != nil {
		return err
	}
	a := &alexa{n: n, certs: map[string]*x509.Certificate{}, late: map[string]chan *reply{}}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /alexa", a.handle)
	n.serve(l, mux, 30*time.Second)
	return nil
}

type alexa struct {
	n     *Node
	mu    sync.Mutex
	certs map[string]*x509.Certificate
	late  map[string]chan *reply // answers still being thought, by session
	roots *x509.CertPool         // tests
	fetch func(ctx context.Context, link string) ([]byte, error)
}

type alexaIn struct {
	Session struct {
		New         bool
		SessionID   string `json:"sessionId"`
		Attributes  Doc
		Application struct {
			ID string `json:"applicationId"`
		}
	}
	Context struct {
		System struct {
			Application struct {
				ID string `json:"applicationId"`
			}
		}
	}
	Request struct {
		Type      string
		Timestamp time.Time
		Intent    struct {
			Name  string
			Slots map[string]struct{ Value string }
		}
	}
}

func (a *alexa) handle(w http.ResponseWriter, r *http.Request) {
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<18))
	if err != nil {
		http.Error(w, "too big", http.StatusRequestEntityTooLarge)
		return
	}
	if err := a.check(r.Context(), r.Header, raw); err != nil {
		http.Error(w, "not from Alexa", http.StatusBadRequest)
		return
	}
	var in alexaIn
	if json.Unmarshal(raw, &in) != nil {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	if d := a.n.now().Sub(in.Request.Timestamp); d > 150*time.Second || d < -150*time.Second {
		http.Error(w, "too old", http.StatusBadRequest)
		return
	}
	id := in.Context.System.Application.ID
	if id == "" {
		id = in.Session.Application.ID
	}
	if want := a.n.Setting("alexa").Str("skill"); want == "" || id != want {
		http.Error(w, "another skill", http.StatusBadRequest)
		return
	}
	writeJSON(w, a.answer(in))
}

// check makes sure that Amazon signed the request.
func (a *alexa) check(ctx context.Context, h http.Header, body []byte) error {
	link := h.Get("SignatureCertChainUrl")
	sig, err := base64.StdEncoding.DecodeString(h.Get("Signature-256"))
	if err != nil || len(sig) == 0 {
		return errors.New("no signature")
	}
	if err := certAddress(link, a.n.urls.certHost); err != nil {
		return err
	}
	cert, err := a.certificate(ctx, link)
	if err != nil {
		return err
	}
	key, ok := cert.PublicKey.(*rsa.PublicKey)
	if !ok {
		return errors.New("odd key")
	}
	sum := sha256.Sum256(body)
	return rsa.VerifyPKCS1v15(key, crypto.SHA256, sum[:], sig)
}

func certAddress(link, host string) error {
	u, err := url.Parse(link)
	if err != nil {
		return err
	}
	if !strings.EqualFold(u.Scheme, "https") || !strings.EqualFold(u.Hostname(), host) || (u.Port() != "" && u.Port() != "443") || u.User != nil || !strings.HasPrefix(path.Clean(u.Path), "/echo.api/") {
		return errors.New("the certificate is not at Amazon's address")
	}
	return nil
}

func (a *alexa) certificate(ctx context.Context, link string) (*x509.Certificate, error) {
	now := a.n.now()
	a.mu.Lock()
	c := a.certs[link]
	a.mu.Unlock()
	if c != nil && now.Before(c.NotAfter) {
		return c, nil
	}
	fetch := a.fetch
	if fetch == nil {
		fetch = func(ctx context.Context, link string) ([]byte, error) {
			ctx, stop := context.WithTimeout(ctx, 5*time.Second)
			defer stop()
			req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
			if err != nil {
				return nil, err
			}
			res, err := a.n.http.Do(req)
			if err != nil {
				return nil, err
			}
			defer res.Body.Close()
			if res.StatusCode != http.StatusOK {
				return nil, errors.New(res.Status)
			}
			return io.ReadAll(io.LimitReader(res.Body, 1<<17))
		}
	}
	raw, err := fetch(ctx, link)
	if err != nil {
		return nil, err
	}
	var leaf *x509.Certificate
	mid := x509.NewCertPool()
	for {
		var b *pem.Block
		if b, raw = pem.Decode(raw); b == nil {
			break
		}
		x, err := x509.ParseCertificate(b.Bytes)
		if err != nil {
			return nil, err
		}
		if leaf == nil {
			leaf = x
		} else {
			mid.AddCert(x)
		}
	}
	if leaf == nil {
		return nil, errors.New("no certificate")
	}
	if _, err := leaf.Verify(x509.VerifyOptions{DNSName: "echo-api.amazon.com", Intermediates: mid, Roots: a.roots, CurrentTime: now}); err != nil {
		return nil, err
	}
	a.mu.Lock()
	a.certs[link] = leaf
	a.mu.Unlock()
	return leaf, nil
}

func speech(text string, more bool, attrs Doc) Doc {
	res := Doc{"outputSpeech": Doc{"type": "PlainText", "text": spoken(text)}, "shouldEndSession": !more}
	if more {
		res["reprompt"] = Doc{"outputSpeech": Doc{"type": "PlainText", "text": "¿Algo más?"}}
	}
	if attrs == nil {
		attrs = Doc{}
	}
	return Doc{"version": "1.0", "sessionAttributes": attrs, "response": res}
}

// spoken makes a written answer fit to be read aloud.
func spoken(s string) string {
	s = strings.NewReplacer("**", "", "`", "", "#", "", "«", "", "»", "", "\n- ", ". ", "\n", ". ", ":. ", ": ").Replace("\n" + s)
	s = strings.TrimLeft(s, ". ")
	for strings.Contains(s, "..") {
		s = strings.ReplaceAll(s, "..", ".")
	}
	s = strings.ReplaceAll(s, ".. ", ". ")
	return clip(s, 5000)
}

const thinkTime = 6500 * time.Millisecond // Alexa gives up after eight seconds

func (a *alexa) answer(in alexaIn) Doc {
	n := a.n
	sid := in.Session.SessionID
	attrs := in.Session.Attributes
	switch in.Request.Type {
	case "LaunchRequest":
		return speech("Hola, soy Milop. ¿Qué necesitas?", true, nil)
	case "SessionEndedRequest":
		return Doc{"version": "1.0", "response": Doc{}}
	case "IntentRequest":
	default:
		return Doc{"version": "1.0", "response": Doc{}}
	}
	more := !in.Session.New // "Alexa, pregunta a mi milop..." wants one answer; "abre mi milop" starts a talk
	name := in.Request.Intent.Name
	switch name {
	case "AMAZON.StopIntent", "AMAZON.CancelIntent", "AMAZON.NavigateHomeIntent":
		return speech("Hasta luego.", false, nil)
	case "AMAZON.HelpIntent":
		return speech("Puedes decir: qué tengo hoy, añade leche a la lista de la compra, recuérdame mañana a las nueve llamar al dentista, tengo mensajes, o suspende el ordenador. ¿Qué necesitas?", true, nil)
	case "AMAZON.YesIntent", "AMAZON.NoIntent":
		id := attrs.Str("prop")
		if id == "" {
			return speech("¿Qué necesitas?", true, nil)
		}
		ctx, stop := context.WithTimeout(n.ctx, 7*time.Second)
		defer stop()
		msg, err := n.Confirm(ctx, id, name == "AMAZON.YesIntent", nil)
		if err != nil {
			msg = "No he podido: " + err.Error()
		}
		return speech(msg, false, nil)
	case "SigueIntent":
		a.mu.Lock()
		ch := a.late[sid]
		a.mu.Unlock()
		if ch == nil {
			return speech("No tengo nada pendiente. ¿Qué necesitas?", true, nil)
		}
		return a.wait(sid, ch, more)
	}
	text := ""
	for _, c := range carriers {
		if c.intent == name {
			text = strings.TrimSpace(c.means + " " + in.Request.Intent.Slots["texto"].Value)
		}
	}
	if text == "" {
		return speech("No te he entendido. Prueba con otras palabras.", true, nil)
	}
	ch := make(chan *reply, 1)
	a.mu.Lock()
	a.late[sid] = ch
	a.mu.Unlock()
	go func() {
		ctx, stop := context.WithTimeout(n.ctx, 90*time.Second)
		defer stop()
		r, err := n.brain.ask(ctx, askIn{Text: text, Voice: true, Log: true}, true)
		if err != nil {
			r = &reply{Text: "No he podido: " + err.Error()}
		}
		ch <- r
		time.AfterFunc(10*time.Minute, func() {
			a.mu.Lock()
			if a.late[sid] == ch {
				delete(a.late, sid)
			}
			a.mu.Unlock()
		})
	}()
	return a.wait(sid, ch, more)
}

func (a *alexa) wait(sid string, ch chan *reply, more bool) Doc {
	select {
	case r := <-ch:
		a.mu.Lock()
		if a.late[sid] == ch {
			delete(a.late, sid)
		}
		a.mu.Unlock()
		if len(r.Props) > 0 {
			id := r.Props[0]
			d := a.n.S.Get("props", id)
			switch d.Str("kind") {
			case "cart":
				return speech("Te lo dejo preparado en Milop, para que lo pagues tú desde el móvil o el ordenador.", more, nil)
			case "mail":
				return speech("Tengo listo el correo: "+d.Str("title")+". Dice: "+textOf(d)+". ¿Lo envío?", true, Doc{"prop": id})
			}
			q := r.Text
			if !strings.Contains(q, "?") {
				q += " ¿Lo hago?"
			}
			return speech(q, true, Doc{"prop": id})
		}
		return speech(r.Text, more, nil)
	case <-time.After(thinkTime):
		return speech("Lo estoy pensando. Dime «sigue» en unos segundos.", true, nil)
	}
}

func textOf(d Doc) string {
	p, _ := d["payload"].(map[string]any)
	return clip(Doc(p).Str("text"), 700)
}

// carrier: Alexa does not hand over the sentence, only the part after some fixed words, so each way to begin one is
// an intent of its own and the beginning is put back here. After that it is an order like any other.
type carrier struct {
	intent string
	means  string
	says   []string // "{texto}" marks the free part
}

var carriers = []carrier{
	{"ResumenIntent", "resumen", []string{"resumen", "dame el resumen", "mi resumen", "resumen del día", "cómo va el día", "buenos días", "ponme al día"}},
	{"AgendaIntent", "qué tengo hoy", []string{"mi agenda", "la agenda de hoy", "qué tengo hoy", "qué hay hoy"}},
	{"MananaIntent", "qué tengo mañana", []string{"qué tengo mañana", "la agenda de mañana", "qué hay mañana"}},
	{"SemanaIntent", "qué tengo esta semana", []string{"qué tengo esta semana", "la agenda de la semana"}},
	{"TareasIntent", "tareas pendientes", []string{"mis tareas", "tareas pendientes", "qué tengo pendiente", "qué tareas tengo"}},
	{"CompraIntent", "lista de la compra", []string{"la lista de la compra", "lee la lista de la compra", "qué hay que comprar", "qué hay en la lista"}},
	{"CorreoIntent", "tengo correos", []string{"tengo correos", "mis correos", "lee mis correos", "correos nuevos", "hay correo"}},
	{"MensajesIntent", "tengo mensajes", []string{"tengo mensajes", "mis mensajes", "lee mis mensajes", "mensajes nuevos", "lee los whatsapps", "tengo whatsapps"}},
	{"TiempoIntent", "qué tiempo hace", []string{"qué tiempo hace", "el tiempo", "va a llover"}},
	{"EstadoIntent", "cómo va el pc", []string{"cómo va el ordenador", "estado del ordenador", "cómo está la gráfica"}},
	{"BloquearIntent", "bloquea el pc", []string{"bloquea el ordenador", "bloquea el pc"}},
	{"SuspenderIntent", "suspende el pc", []string{"suspende el ordenador", "duerme el ordenador", "suspende el pc"}},
	{"ApagarIntent", "apaga el pc", []string{"apaga el ordenador", "apaga el pc"}},
	{"EncenderIntent", "enciende el pc", []string{"enciende el ordenador", "despierta el ordenador", "enciende el pc"}},
	{"PantallasFueraIntent", "apaga las pantallas", []string{"apaga las pantallas", "apaga las pantallas y las luces", "apaga las luces del ordenador", "apaga los monitores"}},
	{"PantallasIntent", "enciende las pantallas", []string{"enciende las pantallas", "enciende las pantallas y las luces", "enciende las luces del ordenador", "enciende los monitores"}},
	{"GastosIntent", "cuánto he gastado", []string{"cuánto he gastado", "mis gastos", "gastos del mes"}},
	{"AnadeIntent", "añade", []string{"añade {texto}", "agrega {texto}", "mete {texto}"}},
	{"CompraDeIntent", "a la lista de la compra", []string{"añade a la compra {texto}", "añade a la lista de la compra {texto}", "apunta en la lista de la compra {texto}", "hay que comprar {texto}"}},
	{"ApuntaIntent", "apunta", []string{"apunta {texto}", "anota {texto}", "toma nota de {texto}"}},
	{"PonIntent", "pon", []string{"pon {texto}", "ponme {texto}"}},
	{"CreaIntent", "crea", []string{"crea {texto}", "programa {texto}", "agenda {texto}"}},
	{"RecuerdaIntent", "recuérdame", []string{"recuérdame {texto}", "recuérdame que {texto}", "avísame de {texto}", "que me recuerde {texto}"}},
	{"HechoIntent", "he hecho", []string{"he hecho {texto}", "he terminado {texto}", "marca como hecho {texto}"}},
	{"DileIntent", "dile a", []string{"dile a {texto}", "responde a {texto}", "escribe a {texto}", "manda un mensaje a {texto}"}},
	{"EscritoIntent", "qué me ha escrito", []string{"qué me ha escrito {texto}", "qué dice {texto}", "mensajes de {texto}"}},
	{"CorreoDeIntent", "correos de", []string{"correos de {texto}", "lee el correo de {texto}"}},
	{"GastadoIntent", "he gastado", []string{"he gastado {texto}", "apunta un gasto de {texto}"}},
	{"QueIntent", "qué", []string{"qué {texto}"}},
	{"ComoIntent", "cómo", []string{"cómo {texto}"}},
	{"CuandoIntent", "cuándo", []string{"cuándo {texto}"}},
	{"CuantoIntent", "cuánto", []string{"cuánto {texto}", "cuánta {texto}", "cuántos {texto}", "cuántas {texto}"}},
	{"QuienIntent", "quién", []string{"quién {texto}"}},
	{"DondeIntent", "dónde", []string{"dónde {texto}"}},
	{"PorQueIntent", "por qué", []string{"por qué {texto}"}},
	{"CualIntent", "cuál", []string{"cuál {texto}", "cuáles {texto}"}},
	{"DimeIntent", "dime", []string{"dime {texto}", "cuéntame {texto}", "explícame {texto}"}},
	{"BuscaIntent", "busca", []string{"busca {texto}", "encuentra {texto}"}},
	{"PreguntaIntent", "", []string{"pregunta {texto}", "una pregunta {texto}", "oye {texto}"}},
}

// AlexaModel is the voice model to paste into the skill (es-ES).
func AlexaModel() []byte {
	intents := []Doc{}
	for _, name := range []string{"AMAZON.CancelIntent", "AMAZON.HelpIntent", "AMAZON.StopIntent", "AMAZON.NavigateHomeIntent", "AMAZON.FallbackIntent", "AMAZON.YesIntent", "AMAZON.NoIntent"} {
		intents = append(intents, Doc{"name": name, "samples": []string{}})
	}
	intents = append(intents, Doc{"name": "SigueIntent", "slots": []Doc{}, "samples": []string{"sigue", "ya", "continúa", "sigue por favor"}})
	for _, c := range carriers {
		slots := []Doc{}
		if strings.Contains(c.says[0], "{texto}") {
			slots = append(slots, Doc{"name": "texto", "type": "AMAZON.SearchQuery"})
		}
		intents = append(intents, Doc{"name": c.intent, "slots": slots, "samples": c.says})
	}
	raw, _ := json.MarshalIndent(Doc{"interactionModel": Doc{"languageModel": Doc{"invocationName": "mi milop", "intents": intents, "types": []Doc{}}}}, "", "  ")
	return raw
}
