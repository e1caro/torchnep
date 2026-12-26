package core

import (
	"bytes"
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/mail"
	"net/smtp"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/emersion/go-imap"
	"github.com/emersion/go-imap/client"
	"github.com/emersion/go-imap/commands"
	"github.com/emersion/go-imap/responses"
	"github.com/emersion/go-message"
	_ "github.com/emersion/go-message/charset"
	gomail "github.com/emersion/go-message/mail"
	"golang.org/x/net/html"
)

// Mail is read straight from the person's provider (IMAP) and sent straight through it (SMTP). Each device can do it
// by itself; the phone leaves it to a computer while one is in reach, to spare the battery.

type mailer struct {
	n    *Node
	mu   sync.Mutex // one connection at a time for each device
	errs sync.Map   // account id -> last trouble
	kick chan struct{}
	tls  *tls.Config // tests
}

func newMailer(n *Node) *mailer { return &mailer{n: n, kick: make(chan struct{}, 1)} }

const (
	mailDays  = 21
	mailMax   = 250
	mailTextN = 20000
)

type provider struct{ imap, smtp string }

var providers = map[string]provider{
	"gmail.com":      {"imap.gmail.com:993", "smtp.gmail.com:465"},
	"googlemail.com": {"imap.gmail.com:993", "smtp.gmail.com:465"},
	"yahoo.es":       {"imap.mail.yahoo.com:993", "smtp.mail.yahoo.com:465"},
	"yahoo.com":      {"imap.mail.yahoo.com:993", "smtp.mail.yahoo.com:465"},
	"icloud.com":     {"imap.mail.me.com:993", "smtp.mail.me.com:587"},
	"me.com":         {"imap.mail.me.com:993", "smtp.mail.me.com:587"},
	"gmx.es":         {"imap.gmx.com:993", "smtp.gmx.com:587"},
	"gmx.com":        {"imap.gmx.com:993", "smtp.gmx.com:587"},
	"zoho.com":       {"imap.zoho.com:993", "smtp.zoho.com:465"},
}

var microsoft = map[string]bool{"outlook.com": true, "outlook.es": true, "hotmail.com": true, "hotmail.es": true, "live.com": true, "msn.com": true}

// AddAccount tries the account before keeping it.
func (m *mailer) AddAccount(ctx context.Context, d Doc) (Doc, error) {
	addr := strings.TrimSpace(d.Str("addr"))
	if _, err := mail.ParseAddress(addr); err != nil || !strings.Contains(addr, "@") {
		return nil, errors.New("esa dirección de correo no es válida")
	}
	dom := strings.ToLower(addr[strings.LastIndex(addr, "@")+1:])
	in, out := strings.TrimSpace(d.Str("imap")), strings.TrimSpace(d.Str("smtp"))
	if in == "" {
		if microsoft[dom] {
			return nil, errors.New("Microsoft ya no deja entrar en Outlook y Hotmail con contraseña desde otros programas. Reenvía ese correo a una cuenta de Gmail y añade la de Gmail aquí")
		}
		p, ok := providers[dom]
		if !ok {
			p = provider{"imap." + dom + ":993", "smtp." + dom + ":465"}
		}
		in, out = p.imap, p.smtp
	}
	if !strings.Contains(in, ":") {
		in += ":993"
	}
	if out != "" && !strings.Contains(out, ":") {
		out += ":465"
	}
	user := strings.TrimSpace(d.Str("user"))
	if user == "" {
		user = addr
	}
	pass := d.Str("pass")
	if in == "imap.gmail.com:993" {
		pass = strings.ReplaceAll(pass, " ", "") // Google shows app passwords in four groups
	}
	acc := Doc{"addr": addr, "user": user, "pass": pass, "imap": in, "smtp": out, "name": d.Str("name")}
	m.mu.Lock()
	c, err := m.dial(acc)
	if err == nil {
		_ = c.Logout()
	}
	m.mu.Unlock()
	if err != nil {
		return nil, err
	}
	id := "a-" + shortHash(strings.ToLower(addr))
	if _, err := m.n.S.Put("accounts", id, acc); err != nil {
		return nil, err
	}
	m.Now()
	return public(Change{Col: "accounts", Doc: acc}).Doc, nil
}

func (m *mailer) RemoveAccount(id string) error {
	for _, d := range m.n.S.List("msgs", func(d Doc) bool { return d.Str("acct") == id }) {
		if err := m.n.S.Delete("msgs", d.ID()); err != nil {
			return err
		}
	}
	_, _ = m.n.S.Put("accounts", id, Doc{"pass": nil})
	return m.n.S.Delete("accounts", id)
}

func (m *mailer) dial(acc Doc) (*client.Client, error) {
	host, port, err := net.SplitHostPort(acc.Str("imap"))
	if err != nil {
		return nil, errors.New("el servidor de correo no está bien escrito")
	}
	d := &net.Dialer{Timeout: 15 * time.Second}
	conf := &tls.Config{ServerName: host}
	if m.tls != nil {
		conf = m.tls
	}
	var c *client.Client
	if port == "143" {
		c, err = client.DialWithDialer(d, acc.Str("imap"))
		if err == nil {
			err = c.StartTLS(conf)
		}
	} else {
		c, err = client.DialWithDialerTLS(d, acc.Str("imap"), conf)
	}
	if err != nil {
		return nil, errors.New("no se puede conectar con " + host)
	}
	c.Timeout = 60 * time.Second
	c.ErrorLog = log.New(io.Discard, "", 0)
	if err := c.Login(acc.Str("user"), acc.Str("pass")); err != nil {
		_ = c.Terminate()
		if host == "imap.gmail.com" {
			return nil, errors.New("Gmail no acepta esa contraseña. Hace falta una «contraseña de aplicación», no la normal: se crea en myaccount.google.com/apppasswords")
		}
		return nil, errors.New("el servidor no acepta el usuario o la contraseña")
	}
	return c, nil
}

// Now asks for a look at the mail right away.
func (m *mailer) Now() {
	select {
	case m.kick <- struct{}{}:
	default:
	}
}

func (m *mailer) loop() {
	every := 3 * time.Minute
	if m.n.opt.Kind == "movil" {
		every = 15 * time.Minute
	}
	if !m.n.wait(2 * time.Second) {
		return
	}
	force := false
	for {
		if force || m.n.opt.Kind != "movil" || !m.pcAround() {
			m.FetchAll()
		}
		t := time.NewTimer(every)
		select {
		case <-m.n.ctx.Done():
			t.Stop()
			return
		case <-t.C:
			force = false
		case <-m.kick:
			t.Stop()
			force = true
		}
	}
}

func (m *mailer) pcAround() bool {
	for _, d := range m.n.Devices() {
		if d.Str("kind") == "pc" && d.Bool("online") && d.ID() != m.n.ID {
			return true
		}
	}
	return false
}

func (m *mailer) FetchAll() {
	for _, acc := range m.n.S.List("accounts", nil) {
		err := m.fetch(acc)
		if err != nil {
			m.errs.Store(acc.ID(), err.Error())
		} else {
			m.errs.Delete(acc.ID())
		}
		m.n.events.send("mail", m.Troubles())
	}
}

func (m *mailer) Troubles() Doc {
	d := Doc{}
	m.errs.Range(func(k, v any) bool { d[k.(string)] = v; return true })
	return d
}

func (m *mailer) fetch(acc Doc) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	c, err := m.dial(acc)
	if err != nil {
		return err
	}
	defer c.Logout()
	box, err := c.Select("INBOX", true)
	if err != nil {
		return errors.New("no se puede abrir la bandeja de entrada")
	}
	if box.Messages == 0 {
		return m.gone(acc.ID(), nil)
	}
	crit := imap.NewSearchCriteria()
	crit.Since = m.n.now().AddDate(0, 0, -mailDays)
	uids, err := c.UidSearch(crit)
	if err != nil {
		return errors.New("el servidor de correo no contesta bien")
	}
	sort.Slice(uids, func(i, j int) bool { return uids[i] > uids[j] })
	if len(uids) > mailMax {
		uids = uids[:mailMax]
	}
	here := map[string]bool{}
	if len(uids) == 0 {
		return m.gone(acc.ID(), here)
	}
	massive := sorted(c)
	// First only who, what and whether it was read; then the text of the new ones.
	set := new(imap.SeqSet)
	set.AddNum(uids...)
	heads := make(chan *imap.Message, 50)
	done := make(chan error, 1)
	go func() {
		done <- c.UidFetch(set, []imap.FetchItem{imap.FetchUid, imap.FetchFlags, imap.FetchEnvelope, imap.FetchInternalDate}, heads)
	}()
	fresh := new(imap.SeqSet)
	ids := map[uint32]string{}
	for h := range heads {
		if h.Envelope == nil {
			continue
		}
		key := h.Envelope.MessageId
		if key == "" {
			key = fmt.Sprint(box.UidValidity, h.Uid)
		}
		id := "m-" + shortHash(acc.ID(), key)
		here[id] = true
		seen := false
		for _, f := range h.Flags {
			if f == imap.SeenFlag {
				seen = true
			}
		}
		if have := m.n.S.Get("msgs", id); have != nil {
			f := Doc{"uid": h.Uid}
			if seen {
				f["read"] = true
			}
			if massive[h.Uid] && !have.Bool("list") {
				have["list"], f["list"] = true, true
				for k, v := range m.n.sift(have) {
					f[k] = v
				}
			}
			_, _ = m.n.S.Put("msgs", id, f)
			continue
		}
		ids[h.Uid] = id
		fresh.AddNum(h.Uid)
	}
	if err := <-done; err != nil {
		return errors.New("el servidor de correo ha cortado la conexión")
	}
	if !fresh.Empty() {
		first := len(m.n.S.List("msgs", func(d Doc) bool { return d.Str("acct") == acc.ID() })) == 0
		sect := &imap.BodySectionName{Peek: true, Partial: []int{0, 400000}}
		msgs := make(chan *imap.Message, 10)
		go func() {
			done <- c.UidFetch(fresh, []imap.FetchItem{imap.FetchUid, imap.FetchFlags, imap.FetchInternalDate, sect.FetchItem()}, msgs)
		}()
		var tell []Doc
		for x := range msgs {
			d := Doc{}
			for _, lit := range x.Body {
				d = readMail(lit)
			}
			d["kind"], d["app"], d["acct"], d["uid"] = "mail", "mail", acc.ID(), x.Uid
			d["read"] = false
			for _, f := range x.Flags {
				if f == imap.SeenFlag {
					d["read"] = true
				}
			}
			if d.Num("ts") == 0 {
				d["ts"] = x.InternalDate.UnixMilli()
			}
			id := ids[x.Uid]
			if id == "" {
				continue
			}
			if massive[x.Uid] {
				d["list"] = true
			}
			for k, v := range m.n.sift(d) {
				d[k] = v
			}
			if _, err := m.n.S.Put("msgs", id, d); err != nil {
				return err
			}
			if !d.Bool("read") && !d.Bool("bulk") {
				d["id"] = id
				tell = append(tell, d)
			}
		}
		if err := <-done; err != nil {
			return errors.New("el servidor de correo ha cortado la conexión")
		}
		if !first && m.n.Setting("notices")["mail"] != false {
			for i, d := range tell {
				if i == 4 {
					break
				}
				from := d.Str("fromName")
				if from == "" {
					from = d.Str("from")
				}
				m.n.notify(Notice{ID: d.ID(), Title: from, Body: d.Str("subject"), View: "bandeja"})
			}
		}
	}
	return m.gone(acc.ID(), here)
}

// sorted asks Gmail, which already tells advertising and the notices of social networks from the rest, for what it has
// put there. Any other provider is not asked. What matters among it is shown all the same: that is for sift to say.
func sorted(c *client.Client) map[uint32]bool {
	out := map[uint32]bool{}
	if yes, err := c.Support("X-GM-EXT-1"); err != nil || !yes {
		return out
	}
	var found responses.Search
	st, err := c.Execute(&commands.Uid{Cmd: gmailSearch("{category:promotions category:social} newer_than:60d")}, &found)
	if err == nil {
		err = st.Err()
	}
	if err != nil {
		log.Println("mail: Gmail does not say what is advertising:", err)
		return out
	}
	for _, id := range found.Ids {
		out[id] = true
	}
	return out
}

type gmailSearch string

func (s gmailSearch) Command() *imap.Command {
	return &imap.Command{Name: "SEARCH", Arguments: []any{imap.RawString("X-GM-RAW"), string(s)}}
}

// gone drops mail that is no longer in the inbox: archived or deleted elsewhere.
func (m *mailer) gone(acct string, here map[string]bool) error {
	for _, d := range m.n.S.List("msgs", func(d Doc) bool {
		return d.Str("kind") == "mail" && d.Str("acct") == acct && !d.Bool("out") && !here[d.ID()]
	}) {
		if err := m.n.S.Delete("msgs", d.ID()); err != nil {
			return err
		}
	}
	return nil
}

// readMail takes what matters out of a message.
func readMail(r io.Reader) Doc {
	d := Doc{}
	mr, err := gomail.CreateReader(r)
	if mr == nil {
		return Doc{"subject": "(No se puede leer)", "text": fmt.Sprint(err)}
	}
	h := mr.Header
	if l, err := h.AddressList("From"); err == nil && len(l) > 0 {
		d["from"], d["fromName"] = l[0].Address, l[0].Name
	} else if from, _ := h.Text("From"); from != "" {
		d["from"] = from
	}
	if l, err := h.AddressList("To"); err == nil {
		var to []string
		for _, a := range l {
			to = append(to, a.Address)
		}
		d["to"] = strings.Join(to, ", ")
	}
	if l, err := h.AddressList("Reply-To"); err == nil && len(l) > 0 {
		d["replyTo"] = l[0].Address
	}
	d["subject"], _ = h.Subject()
	if d.Str("subject") == "" {
		d["subject"] = "(Sin asunto)"
	}
	if t, err := h.Date(); err == nil && !t.IsZero() {
		d["ts"] = float64(t.UnixMilli())
	}
	if id, err := h.MessageID(); err == nil {
		d["msgid"] = id
	}
	prec := strings.ToLower(h.Get("Precedence"))
	made := strings.ToLower(h.Get("Auto-Submitted"))
	if h.Get("List-Unsubscribe") != "" || h.Get("List-Id") != "" || h.Get("Feedback-ID") != "" || prec == "bulk" || prec == "list" || prec == "junk" || strings.HasPrefix(made, "auto-generated") {
		d["list"] = true
	}
	if h.Get("In-Reply-To") != "" || h.Get("References") != "" {
		d["reply"] = true
	}
	var text, rich string
	files := []string{}
	for {
		p, err := mr.NextPart()
		if err != nil && !(message.IsUnknownCharset(err) || message.IsUnknownEncoding(err)) {
			break // the end, or a message cut short
		}
		switch ph := p.Header.(type) {
		case *gomail.InlineHeader:
			kind, _, _ := ph.ContentType()
			raw, _ := io.ReadAll(io.LimitReader(p.Body, 1<<20))
			if kind == "text/calendar" {
				d["invite"] = true
			} else if kind == "text/html" && rich == "" {
				rich = string(raw)
			} else if strings.HasPrefix(kind, "text/") && text == "" {
				text = string(raw)
			}
		case *gomail.AttachmentHeader:
			if name, _ := ph.Filename(); name != "" {
				files = append(files, name)
			}
		}
	}
	if strings.TrimSpace(text) == "" && rich != "" {
		text = htmlText(rich)
	}
	d["text"] = clip(squeeze(text), mailTextN)
	if len(files) > 0 {
		d["files"] = files
	}
	return d
}

func squeeze(s string) string {
	var out []string
	blank := 0
	for _, l := range strings.Split(strings.ReplaceAll(s, "\r", ""), "\n") {
		l = strings.TrimSpace(strings.Map(func(r rune) rune {
			switch r {
			case '\u200b', '\u200c', '\u200d', '\u034f', '\u00ad', '\ufeff':
				return -1 // filler that newsletters hide in the preview
			case '\u00a0', '\t':
				return ' '
			}
			return r
		}, l))
		if l == "" {
			if blank++; blank > 1 {
				continue
			}
		} else {
			blank = 0
		}
		out = append(out, l)
	}
	return strings.TrimSpace(strings.Join(out, "\n"))
}

// htmlText turns a web-style message into plain text. Nothing in it is ever shown as a page or fetched, so the
// pictures that tell a sender their mail was opened never load.
func htmlText(s string) string {
	z := html.NewTokenizer(strings.NewReader(s))
	var b strings.Builder
	skip := 0
	for {
		switch z.Next() {
		case html.ErrorToken:
			return b.String()
		case html.TextToken:
			if skip == 0 {
				b.WriteString(strings.Join(strings.FieldsFunc(string(z.Text()), func(r rune) bool { return r == '\n' || r == '\r' || r == '\t' }), " "))
			}
		case html.StartTagToken, html.SelfClosingTagToken:
			name, _ := z.TagName()
			switch string(name) {
			case "style", "script", "head", "title":
				skip++
			case "br", "p", "div", "tr", "h1", "h2", "h3", "h4", "table", "ul", "ol", "blockquote":
				b.WriteByte('\n')
			case "li":
				b.WriteString("\n- ")
			case "td":
				b.WriteByte(' ')
			}
		case html.EndTagToken:
			name, _ := z.TagName()
			switch string(name) {
			case "style", "script", "head", "title":
				skip = max(0, skip-1)
			case "p", "div", "h1", "h2", "h3", "h4", "table":
				b.WriteByte('\n')
			}
		}
	}
}

// Mark tells the provider that a mail was read, or takes it out of the inbox.
func (m *mailer) Mark(id, what string) error {
	d := m.n.S.Get("msgs", id)
	if d == nil {
		return nil
	}
	acc := m.n.S.Get("accounts", d.Str("acct"))
	if what == "read" || what == "unread" {
		if _, err := m.n.S.Put("msgs", id, Doc{"read": what == "read"}); err != nil {
			return err
		}
	}
	if acc == nil {
		return nil
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	c, err := m.dial(acc)
	if err != nil {
		return err
	}
	defer c.Logout()
	if _, err := c.Select("INBOX", false); err != nil {
		return errors.New("no se puede abrir la bandeja de entrada")
	}
	// Numbers in a mailbox can change; make sure it is the same message.
	set := new(imap.SeqSet)
	if mid := d.Str("msgid"); mid != "" {
		crit := imap.NewSearchCriteria()
		crit.Header.Add("Message-Id", mid)
		if l, err := c.UidSearch(crit); err == nil && len(l) > 0 {
			set.AddNum(l...)
		}
	}
	if set.Empty() {
		if d.Str("msgid") != "" {
			return errors.New("ese correo ya no está en la bandeja de entrada")
		}
		set.AddNum(uint32(d.Num("uid")))
	}
	switch what {
	case "read":
		return c.UidStore(set, imap.FormatFlagsOp(imap.AddFlags, true), []any{imap.SeenFlag}, nil)
	case "unread":
		return c.UidStore(set, imap.FormatFlagsOp(imap.RemoveFlags, true), []any{imap.SeenFlag}, nil)
	case "archive", "trash":
		to := m.folder(c, what)
		if to == "" {
			return errors.New("esa cuenta no tiene carpeta para eso")
		}
		if err := c.UidMove(set, to); err != nil {
			return errors.New("el servidor no ha podido moverlo")
		}
		return m.n.S.Delete("msgs", id)
	}
	return errors.New("no conozco esa acción")
}

func (m *mailer) folder(c *client.Client, what string) string {
	want := map[string][]string{"archive": {`\Archive`, `\All`}, "trash": {`\Trash`}}[what]
	names := map[string][]string{"archive": {"archive", "archivo", "archivados"}, "trash": {"trash", "papelera", "deleted items", "elementos eliminados"}}[what]
	boxes := make(chan *imap.MailboxInfo, 50)
	done := make(chan error, 1)
	go func() { done <- c.List("", "*", boxes) }()
	byAttr, byName := map[string]string{}, ""
	for b := range boxes {
		for _, a := range b.Attributes {
			byAttr[a] = b.Name
		}
		for _, x := range names {
			if strings.EqualFold(b.Name, x) || strings.HasSuffix(strings.ToLower(b.Name), b.Delimiter+x) {
				byName = b.Name
			}
		}
	}
	<-done
	for _, a := range want {
		if byAttr[a] != "" {
			return byAttr[a]
		}
	}
	return byName
}

// writeMail prepares a mail for the person to look over.
func (n *Node) writeMail(to, subject, text string) (*reply, error) {
	accs := n.S.List("accounts", nil)
	if len(accs) == 0 {
		return nil, errors.New("no hay ninguna cuenta de correo configurada")
	}
	acct, ref := accs[0].ID(), ""
	if !strings.Contains(to, "@") {
		l := n.recentMsgs(true, "", to, false, 1)
		if len(l) == 0 {
			return nil, fmt.Errorf("no sé la dirección de %s", to)
		}
		to, acct, ref = l[0].Str("from"), l[0].Str("acct"), l[0].Str("msgid")
	}
	if _, err := mail.ParseAddress(to); err != nil {
		return nil, fmt.Errorf("«%s» no es una dirección de correo", to)
	}
	if strings.TrimSpace(text) == "" {
		return nil, errors.New("el correo está vacío")
	}
	p, err := n.propose("mail", "Correo para "+to, subject, Doc{"to": to, "subject": subject, "text": text, "acct": acct, "ref": ref})
	if err != nil {
		return nil, err
	}
	return &reply{Text: "Te he preparado el correo para " + to + ". Revísalo antes de enviarlo.", Props: []string{p.ID()}, View: "bandeja", By: "milop"}, nil
}

func (m *mailer) send(ctx context.Context, p Doc) error {
	acc := m.n.S.Get("accounts", p.Str("acct"))
	if acc == nil {
		return errors.New("esa cuenta de correo ya no está")
	}
	to, err := mail.ParseAddress(p.Str("to"))
	if err != nil {
		return errors.New("la dirección no es válida")
	}
	if strings.TrimSpace(p.Str("text")) == "" {
		return errors.New("el correo está vacío")
	}
	var h gomail.Header
	h.SetDate(m.n.now())
	h.SetAddressList("From", []*gomail.Address{{Name: acc.Str("name"), Address: acc.Str("addr")}})
	h.SetAddressList("To", []*gomail.Address{{Name: to.Name, Address: to.Address}})
	h.SetSubject(p.Str("subject"))
	dom := acc.Str("addr")[strings.LastIndex(acc.Str("addr"), "@")+1:]
	h.SetMessageID(NewID(24) + "@" + dom)
	if ref := p.Str("ref"); ref != "" {
		h.SetMsgIDList("In-Reply-To", []string{ref})
		h.SetMsgIDList("References", []string{ref})
	}
	h.SetContentType("text/plain", map[string]string{"charset": "utf-8"})
	var b bytes.Buffer
	w, err := gomail.CreateSingleInlineWriter(&b, h)
	if err != nil {
		return err
	}
	_, _ = io.WriteString(w, strings.ReplaceAll(strings.ReplaceAll(p.Str("text"), "\r\n", "\n"), "\n", "\r\n"))
	if err := w.Close(); err != nil {
		return err
	}
	if err := m.deliver(ctx, acc, to.Address, b.Bytes()); err != nil {
		return err
	}
	if addr := strings.ToLower(to.Address); m.n.Setting(senders)[addr] == nil {
		_ = m.n.Sender(addr, "show") // one wants the answer
	}
	if id := p.Str("answers"); id != "" {
		_ = m.Mark(id, "read")
	}
	return nil
}

func (m *mailer) deliver(ctx context.Context, acc Doc, to string, raw []byte) error {
	host, port, err := net.SplitHostPort(acc.Str("smtp"))
	if err != nil {
		return errors.New("el servidor para enviar correo no está bien escrito")
	}
	conf := &tls.Config{ServerName: host}
	if m.tls != nil {
		conf = m.tls
	}
	d := &net.Dialer{Timeout: 15 * time.Second}
	conn, err := d.DialContext(ctx, "tcp", acc.Str("smtp"))
	if err != nil {
		return errors.New("no se puede conectar con " + host)
	}
	_ = conn.SetDeadline(time.Now().Add(90 * time.Second))
	if port == "465" || m.tls != nil {
		conn = tls.Client(conn, conf)
	}
	c, err := smtp.NewClient(conn, host)
	if err != nil {
		conn.Close()
		return errors.New("no se puede conectar con " + host)
	}
	defer c.Close()
	if port != "465" && m.tls == nil {
		if err := c.StartTLS(conf); err != nil { // never the password in the clear
			return errors.New("el servidor no ofrece una conexión segura")
		}
	}
	if err := c.Auth(smtp.PlainAuth("", acc.Str("user"), acc.Str("pass"), host)); err != nil {
		return errors.New("el servidor no acepta el usuario o la contraseña para enviar")
	}
	if err := c.Mail(acc.Str("addr")); err != nil {
		return errors.New("el servidor no deja enviar desde esa dirección")
	}
	if err := c.Rcpt(to); err != nil {
		return errors.New("el servidor rechaza la dirección " + to)
	}
	w, err := c.Data()
	if err == nil {
		_, err = w.Write(raw)
		if e := w.Close(); err == nil {
			err = e
		}
	}
	if err != nil {
		return errors.New("el servidor no ha aceptado el correo")
	}
	return c.Quit()
}
