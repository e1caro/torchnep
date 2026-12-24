package core

import (
	"bytes"
	"context"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"errors"
	"io"
	"math/big"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/emersion/go-imap/backend/memory"
	"github.com/emersion/go-imap/server"
	gomail "github.com/emersion/go-message/mail"
	"github.com/emersion/go-sasl"
	"github.com/emersion/go-smtp"
)

func testCert(t *testing.T, name string, ca *x509.Certificate, caKey *rsa.PrivateKey) (*x509.Certificate, *rsa.PrivateKey) {
	t.Helper()
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	x := &x509.Certificate{SerialNumber: big.NewInt(time.Now().UnixNano()), Subject: pkix.Name{CommonName: name}, NotBefore: time.Now().Add(-time.Hour), NotAfter: time.Now().Add(24 * time.Hour), DNSNames: []string{name}, IPAddresses: []net.IP{net.IPv4(127, 0, 0, 1)}, KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth}}
	parent, pk := ca, caKey
	if ca == nil {
		x.IsCA, x.BasicConstraintsValid, x.KeyUsage = true, true, x509.KeyUsageCertSign
		parent, pk = x, key
	}
	der, err := x509.CreateCertificate(rand.Reader, x, parent, &key.PublicKey, pk)
	if err != nil {
		t.Fatal(err)
	}
	c, _ := x509.ParseCertificate(der)
	return c, key
}

// ---- mail ----

type smtpBox struct {
	mu   sync.Mutex
	mail []string
}
type smtpSession struct{ b *smtpBox }

func (b *smtpBox) NewSession(*smtp.Conn) (smtp.Session, error) { return &smtpSession{b}, nil }
func (*smtpSession) Mail(string, *smtp.MailOptions) error      { return nil }
func (s *smtpSession) Rcpt(to string, _ *smtp.RcptOptions) error {
	s.b.mu.Lock()
	defer s.b.mu.Unlock()
	s.b.mail = append(s.b.mail, "to:"+to)
	return nil
}
func (s *smtpSession) Data(r io.Reader) error {
	raw, err := io.ReadAll(r)
	s.b.mu.Lock()
	defer s.b.mu.Unlock()
	s.b.mail = append(s.b.mail, string(raw))
	return err
}
func (*smtpSession) AuthMechanisms() []string { return []string{sasl.Plain} }
func (*smtpSession) Auth(string) (sasl.Server, error) {
	return sasl.NewPlainServer(func(_, user, pass string) error {
		if user != "username" || pass != "password" {
			return errors.New("no")
		}
		return nil
	}), nil
}
func (*smtpSession) Reset()        {}
func (*smtpSession) Logout() error { return nil }

const newsletter = "From: =?utf-8?q?Tienda_Ma=C3=B1ana?= <promo@tienda.example>\r\nTo: yo@example.org\r\nSubject: =?utf-8?b?wqFSZWJhamFzIQ==?=\r\nDate: %DATE%\r\nMessage-ID: <promo-1@tienda.example>\r\nList-Unsubscribe: <https://tienda.example/baja>\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=iso-8859-1\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n<html><head><style>p{color:red}</style></head><body><p>Hasta ma=F1ana</p><img src=3D\"https://tienda.example/pixel.gif\"><ul><li>Uno<li>Dos</ul><script>x()</script></body></html>\r\n"
const letter = "From: Ana <ana@example.org>\r\nTo: yo@example.org\r\nSubject: Cena\r\nDate: %DATE%\r\nMessage-ID: <cena-1@example.org>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=b\r\n\r\n--b\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n¿Cenamos el viernes?\r\n--b\r\nContent-Type: application/pdf\r\nContent-Disposition: attachment; filename=\"menu.pdf\"\r\n\r\nxxxx\r\n--b--\r\n"

func TestMail(t *testing.T) {
	cert, key := testCert(t, "localhost", nil, nil)
	pool := x509.NewCertPool()
	pool.AddCert(cert)
	conf := &tls.Config{Certificates: []tls.Certificate{{Certificate: [][]byte{cert.Raw}, PrivateKey: key}}}
	be := memory.New()
	u, _ := be.Login(nil, "username", "password")
	inbox, _ := u.GetMailbox("INBOX")
	date := time.Now().Add(-time.Hour).Format(time.RFC1123Z)
	for _, m := range []string{newsletter, letter} {
		if err := inbox.CreateMessage(nil, time.Now().Add(-time.Hour), bytes.NewBufferString(strings.Replace(m, "%DATE%", date, 1))); err != nil {
			t.Fatal(err)
		}
	}
	l, err := tls.Listen("tcp", "127.0.0.1:0", conf)
	if err != nil {
		t.Fatal(err)
	}
	is := server.New(be)
	is.AllowInsecureAuth = true
	go is.Serve(l)
	defer is.Close()

	n := newTestNode(t, "Torre", "pc")
	n.mail.tls = &tls.Config{RootCAs: pool, ServerName: "localhost"}
	ctx := context.Background()
	acc := Doc{"addr": "yo@example.org", "name": "Yo", "user": "username", "pass": "mala", "imap": l.Addr().String(), "smtp": "127.0.0.1:1"}
	if _, err := n.mail.AddAccount(ctx, acc); err == nil {
		t.Fatal("kept an account with a wrong password")
	}
	acc["pass"] = "password"
	if d, err := n.mail.AddAccount(ctx, acc); err != nil || d.Str("pass") != "" {
		t.Fatal(d, err)
	}
	n.mail.FetchAll()
	if d := n.mail.Troubles(); len(d) > 0 {
		t.Fatal(d)
	}
	promo, cena := n.recentMsgs(true, "", "tienda", false, 1), n.recentMsgs(true, "", "ana", false, 1)
	if len(promo) != 1 || len(cena) != 1 {
		t.Fatal(promo, cena)
	}
	if d := promo[0]; d.Str("fromName") != "Tienda Mañana" || d.Str("subject") != "¡Rebajas!" || !d.Bool("bulk") || d.Str("text") != "Hasta mañana\n\n- Uno\n- Dos" {
		t.Fatalf("%q", d)
	}
	if d := cena[0]; d.Str("text") != "¿Cenamos el viernes?" || d.Bool("bulk") || d.Bool("read") || d["files"].([]any)[0] != "menu.pdf" {
		t.Fatalf("%q", d)
	}
	if s := n.sayMail(""); !strings.Contains(s, "Ana") || strings.Contains(s, "Rebajas") {
		t.Fatal(s)
	}
	if err := n.mail.Mark(cena[0].ID(), "read"); err != nil {
		t.Fatal(err)
	}
	n.mail.FetchAll()
	if !n.S.Get("msgs", cena[0].ID()).Bool("read") {
		t.Fatal("read here, unread again after the next look")
	}

	// An answer: prepared, corrected and only then sent.
	box := &smtpBox{}
	sl, _ := tls.Listen("tcp", "127.0.0.1:0", conf)
	ss := smtp.NewServer(box)
	ss.Domain, ss.AllowInsecureAuth = "localhost", true
	go ss.Serve(sl)
	defer ss.Close()
	r, err := n.writeMail("Ana", "Re: Cena", "Vale")
	if err != nil || len(r.Props) != 1 {
		t.Fatal(err)
	}
	id := n.S.List("accounts", nil)[0].ID()
	if _, err := n.Confirm(ctx, r.Props[0], true, nil); err == nil {
		t.Fatal("sent through a server that is not there")
	}
	_, _ = n.S.Put("accounts", id, Doc{"smtp": sl.Addr().String()})
	r, _ = n.writeMail("Ana", "Re: Cena", "Vale")
	_, err = n.Confirm(ctx, r.Props[0], true, Doc{"text": "Vale, a las nueve. ¡Qué ganas!"})
	if err != nil {
		t.Fatal(err)
	}
	box.mu.Lock()
	defer box.mu.Unlock()
	if len(box.mail) != 2 || box.mail[0] != "to:ana@example.org" {
		t.Fatalf("sent: %q", box.mail)
	}
	sent, err := gomail.CreateReader(strings.NewReader(box.mail[1]))
	if err != nil {
		t.Fatal(err)
	}
	subject, _ := sent.Header.Subject()
	from, _ := sent.Header.AddressList("From")
	part, err := sent.NextPart()
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(part.Body)
	if subject != "Re: Cena" || from[0].Address != "yo@example.org" || strings.TrimSpace(string(body)) != "Vale, a las nueve. ¡Qué ganas!" {
		t.Fatalf("%q from %v: %q", subject, from, body)
	}
}

// ---- Alexa ----

func TestAlexa(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	ca, caKey := testCert(t, "root.example", nil, nil)
	leaf, key := testCert(t, "echo-api.amazon.com", ca, caKey)
	other, otherKey := testCert(t, "evil.example", ca, caKey)
	roots := x509.NewCertPool()
	roots.AddCert(ca)
	file := func(c *x509.Certificate) []byte {
		return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: c.Raw})
	}
	a := &alexa{n: n, certs: map[string]*x509.Certificate{}, late: map[string]chan *reply{}, roots: roots}
	a.fetch = func(_ context.Context, link string) ([]byte, error) {
		if strings.Contains(link, "other") {
			return file(other), nil
		}
		return file(leaf), nil
	}
	const good = "https://s3.amazonaws.com/echo.api/echo-api-cert.pem"
	const skill = "amzn1.ask.skill.prueba"
	_, _ = n.S.Put("settings", "alexa", Doc{"skill": skill})
	ask := func(link string, k *rsa.PrivateKey, app string, at time.Time, intent, text string, attrs Doc, spoil bool) (int, Doc) {
		body, _ := json.Marshal(Doc{"session": Doc{"new": false, "sessionId": "s1", "attributes": attrs, "application": Doc{"applicationId": app}},
			"request": Doc{"type": "IntentRequest", "timestamp": at.UTC().Format(time.RFC3339), "intent": Doc{"name": intent, "slots": Doc{"texto": Doc{"value": text}}}}})
		sum := sha256.Sum256(body)
		sig, _ := rsa.SignPKCS1v15(rand.Reader, k, crypto.SHA256, sum[:])
		if spoil {
			body = append(body, ' ')
		}
		r := httptest.NewRequest("POST", "/alexa", bytes.NewReader(body))
		r.Header.Set("SignatureCertChainUrl", link)
		r.Header.Set("Signature-256", base64.StdEncoding.EncodeToString(sig))
		w := httptest.NewRecorder()
		a.handle(w, r)
		var d Doc
		_ = json.Unmarshal(w.Body.Bytes(), &d)
		return w.Code, d
	}
	now := time.Now()
	for what, code := range map[string]int{
		"a changed body":           first(ask(good, key, skill, now, "ResumenIntent", "", nil, true)),
		"another key":              first(ask(good, otherKey, skill, now, "ResumenIntent", "", nil, false)),
		"a certificate for others": first(ask("https://s3.amazonaws.com/echo.api/other.pem", otherKey, skill, now, "ResumenIntent", "", nil, false)),
		"a certificate elsewhere":  first(ask("https://evil.example/echo.api/x.pem", key, skill, now, "ResumenIntent", "", nil, false)),
		"a path that climbs":       first(ask("https://s3.amazonaws.com/echo.api/../x/x.pem", key, skill, now, "ResumenIntent", "", nil, false)),
		"another skill":            first(ask(good, key, "amzn1.ask.skill.otra", now, "ResumenIntent", "", nil, false)),
		"an old request":           first(ask(good, key, skill, now.Add(-10*time.Minute), "ResumenIntent", "", nil, false)),
	} {
		if code != 400 {
			t.Errorf("answered %s: %d", what, code)
		}
	}
	says := func(d Doc) string {
		r, _ := d["response"].(map[string]any)
		o, _ := r["outputSpeech"].(map[string]any)
		s, _ := o["text"].(string)
		return s
	}
	code, d := ask(good, key, skill, now, "AnadeIntent", "leche a la lista de la compra", nil, false)
	if code != 200 || says(d) != "En la lista de la compra: Leche." {
		t.Fatal(code, d)
	}
	// Something that needs a yes: asked for, and done only then.
	_, d = ask(good, key, skill, now, "DileIntent", "Ana que ya voy", nil, false)
	attrs, _ := d["sessionAttributes"].(map[string]any)
	if says(d) != "Mensaje para Ana: Ya voy. ¿Lo envío?" || attrs["prop"] == nil {
		t.Fatal(d)
	}
	_, d = ask(good, key, skill, now, "AMAZON.NoIntent", "", attrs, false)
	if says(d) != "Cancelado." || n.S.Get("props", attrs["prop"].(string)).Str("state") != "cancelado" {
		t.Fatal(d)
	}
}

func first(c int, _ Doc) int { return c }

func TestAlexaModel(t *testing.T) {
	var m struct {
		InteractionModel struct {
			LanguageModel struct {
				InvocationName string
				Intents        []struct {
					Name    string
					Samples []string
				}
			}
		}
	}
	if err := json.Unmarshal(AlexaModel(), &m); err != nil {
		t.Fatal(err)
	}
	names, samples := map[string]bool{}, map[string]string{}
	for _, i := range m.InteractionModel.LanguageModel.Intents {
		if names[i.Name] {
			t.Error("twice the intent", i.Name)
		}
		names[i.Name] = true
		for _, s := range i.Samples {
			if samples[s] != "" {
				t.Errorf("%q belongs to %s and %s", s, samples[s], i.Name)
			}
			samples[s] = i.Name
			if s == "{texto}" {
				t.Error("a sample with nothing but the free part is not allowed:", i.Name)
			}
		}
	}
	n := newTestNode(t, "Torre", "pc")
	for _, c := range carriers { // every fixed sentence is an order Milop knows by itself
		if strings.Contains(c.says[0], "{texto}") || c.intent == "EncenderIntent" {
			continue
		}
		if r, err := n.byRules(context.Background(), askIn{Text: c.means}); r == nil && err == nil {
			t.Errorf("%s: %q means nothing", c.intent, c.means)
		}
	}
}

// ---- the local model ----

// A stand-in for Ollama that calls tools the way a model does.
func TestModelUsesTools(t *testing.T) {
	n := newTestNode(t, "Torre", "pc")
	var asked []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/tags" {
			io.WriteString(w, `{"models":[{"name":"qwen3.5:4b","size":3000000000},{"name":"nomic-embed-text:latest","size":1},{"name":"big:cloud","size":9}]}`)
			return
		}
		var in struct {
			Model    string
			Messages []chatMsg
			Tools    []any
		}
		_ = json.NewDecoder(r.Body).Decode(&in)
		if len(in.Messages) == 0 { // what the model can do
			io.WriteString(w, `{}`)
			return
		}
		last := in.Messages[len(in.Messages)-1]
		asked = append(asked, last.Role+": "+last.Content)
		if last.Role == "user" {
			io.WriteString(w, `{"message":{"role":"assistant","content":"","tool_calls":[{"function":{"name":"crear_cita","arguments":{"titulo":"cena con Ana","cuando":"el viernes a las 9 de la noche"}}},{"function":{"name":"enviar_mensaje","arguments":{"para":"Ana","texto":"Cena el viernes"}}}]},"done":false}`+"\n"+`{"message":{"content":""},"done":true}`)
			return
		}
		io.WriteString(w, `{"message":{"role":"assistant","content":"Apuntado, "}}`+"\n"+`{"message":{"content":"y el mensaje espera tu visto bueno."},"done":true}`)
	}))
	defer srv.Close()
	n.urls.ollama = srv.URL
	n.brain.look()
	if n.brain.ready() != "qwen3.5:4b" || len(n.brain.info()["models"].([]Doc)) != 1 {
		t.Fatal(n.brain.info())
	}
	// Asked from the phone, which has no model.
	ph := newTestNode(t, "Móvil", "movil")
	pair(t, n, ph)
	_ = ph.SyncWith(context.Background(), n.ID)
	r, err := ph.brain.ask(context.Background(), askIn{Text: "queda con Ana para cenar el viernes por la noche y avísala", Log: true}, true)
	if err != nil || r.Text != "Apuntado, y el mensaje espera tu visto bueno." || len(r.Props) != 1 || r.By != "qwen3.5:4b" {
		t.Fatal(r, err)
	}
	if ev := ph.S.List("events", nil); len(ev) != 1 || ev[0].Str("start") != "21:00" {
		t.Fatal(ev)
	}
	if p := ph.S.Get("props", r.Props[0]); p.Str("state") != "pendiente" {
		t.Fatal(p)
	}
	if len(ph.S.List("chat", nil)) != 2 {
		t.Fatal("the conversation was not kept")
	}
	if len(asked) != 2 || !strings.HasPrefix(asked[1], "tool: ") {
		t.Fatal(asked)
	}
}
