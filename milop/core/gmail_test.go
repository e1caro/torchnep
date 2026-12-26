package core

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"fmt"
	"strings"
	"testing"
	"time"

	"github.com/emersion/go-imap/backend/memory"
	"github.com/emersion/go-imap/responses"
	"github.com/emersion/go-imap/server"
)

// gmail is what Gmail adds to a mail server: one can search as in its page.
type gmail struct {
	asked string
	ids   []uint32
}

func (g *gmail) Capabilities(server.Conn) []string { return []string{"X-GM-EXT-1"} }
func (g *gmail) Command(name string) server.HandlerFactory {
	if name != "SEARCH" {
		return nil
	}
	return func() server.Handler { return &gmailSearched{g: g} }
}

type gmailSearched struct {
	server.Search
	g   *gmail
	raw bool
}

func (s *gmailSearched) Parse(f []any) error {
	if len(f) == 2 && fmt.Sprint(f[0]) == "X-GM-RAW" {
		s.raw, s.g.asked = true, fmt.Sprint(f[1])
		return nil
	}
	return s.Search.Parse(f)
}

func (s *gmailSearched) UidHandle(c server.Conn) error {
	if s.raw {
		return c.WriteResp(&responses.Search{Ids: s.g.ids})
	}
	return s.Search.UidHandle(c)
}

func TestGmail(t *testing.T) {
	cert, key := testCert(t, "localhost", nil, nil)
	pool := x509.NewCertPool()
	pool.AddCert(cert)
	be := memory.New()
	u, _ := be.Login(nil, "username", "password")
	inbox, _ := u.GetMailbox("INBOX")
	write := func(id, from, subject string) {
		at := time.Now().Add(-time.Hour)
		m := "From: " + from + "\r\nTo: yo@example.org\r\nSubject: " + subject + "\r\nDate: " + at.Format(time.RFC1123Z) + "\r\nMessage-ID: <" + id + "@example.org>\r\nContent-Type: text/plain\r\n\r\nHola\r\n"
		if err := inbox.CreateMessage(nil, at, bytes.NewBufferString(m)); err != nil {
			t.Fatal(err)
		}
	}
	// The mailbox comes with one letter of its own, with the number 6.
	write("a", "Tienda <hola@tienda.example>", "Ya es primavera") // 7
	write("b", "Tienda <hola@tienda.example>", "Tu pedido 80412 ha sido enviado")
	write("c", "Ana <ana@example.org>", "Cena")
	l, err := tls.Listen("tcp", "127.0.0.1:0", &tls.Config{Certificates: []tls.Certificate{{Certificate: [][]byte{cert.Raw}, PrivateKey: key}}})
	if err != nil {
		t.Fatal(err)
	}
	g := &gmail{}
	is := server.New(be)
	is.AllowInsecureAuth = true
	is.Enable(g)
	go is.Serve(l)
	defer is.Close()

	n := newTestNode(t, "Torre", "pc")
	n.mail.tls = &tls.Config{RootCAs: pool, ServerName: "localhost"}
	if _, err := n.mail.AddAccount(context.Background(), Doc{"addr": "yo@example.org", "user": "username", "pass": "password", "imap": l.Addr().String(), "smtp": "127.0.0.1:1"}); err != nil {
		t.Fatal(err)
	}
	hidden := func() (out []string) {
		n.mail.FetchAll()
		if d := n.mail.Troubles(); len(d) > 0 {
			t.Fatal(d)
		}
		for _, d := range n.recentMsgs(true, "", "", false, 20) {
			if d.Bool("bulk") {
				out = append(out, d.Str("subject"))
			}
		}
		return
	}
	if h := hidden(); len(h) != 0 {
		t.Fatal("before Gmail says anything:", h)
	}
	if !strings.Contains(g.asked, "category:promotions") {
		t.Fatalf("asked %q", g.asked)
	}
	// Now it says that both of the shop are advertising: of one that was already here it is learnt too.
	g.ids = []uint32{7, 8}
	write("d", "Otra <hola@otra.example>", "Cosas") // 10
	g.ids = append(g.ids, 10)
	if h := hidden(); len(h) != 2 || strings.Contains(strings.Join(h, " "), "pedido") || strings.Contains(strings.Join(h, " "), "Cena") {
		t.Fatal(h)
	}
}
