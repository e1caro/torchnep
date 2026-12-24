package core

import (
	"context"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"syscall"
	"time"

	"golang.org/x/net/html"
	"golang.org/x/net/html/charset"
)

// Looking things up: Milop asks a search engine, Wikipedia, the news and the European Central Bank itself, with no
// account and no company in between. What goes out is the words looked for, nothing about who asks.

const agent = "Milop/1 (asistente personal)"

// newWeb is the way out for pages somebody else chose: it never gets to this device nor to this home.
func newWeb(inside bool) *http.Client {
	d := &net.Dialer{Timeout: 8 * time.Second}
	if !inside {
		d.Control = func(_, addr string, _ syscall.RawConn) error {
			host, _, err := net.SplitHostPort(addr)
			if ip := net.ParseIP(host); err != nil || ip == nil || !ip.IsGlobalUnicast() || ip.IsPrivate() || tailnet.Contains(ip) {
				return errors.New("esa dirección no es de internet")
			}
			return nil
		}
	}
	return &http.Client{Timeout: 20 * time.Second, Transport: &http.Transport{DialContext: d.DialContext, ForceAttemptHTTP2: true, TLSHandshakeTimeout: 8 * time.Second, IdleConnTimeout: 30 * time.Second},
		CheckRedirect: func(r *http.Request, via []*http.Request) error {
			if len(via) > 6 || r.URL.Scheme != "https" && r.URL.Scheme != "http" {
				return errors.New("la página da demasiadas vueltas")
			}
			return nil
		}}
}

// page brings a page from outside, in UTF-8 and without more of it than can be read.
func (n *Node) page(ctx context.Context, link string) (body, kind, last string, err error) {
	u, err := url.Parse(link)
	if err != nil || u.Scheme != "https" && u.Scheme != "http" || u.Host == "" {
		return "", "", "", errors.New("esa dirección no vale")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
	if err != nil {
		return "", "", "", errors.New("esa dirección no vale")
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; "+agent+")")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9,en;q=0.5")
	res, err := n.web.Do(req)
	if err != nil {
		return "", "", "", errors.New("no he podido abrir " + u.Hostname())
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return "", "", "", fmt.Errorf("%s responde %d", u.Hostname(), res.StatusCode)
	}
	kind = res.Header.Get("Content-Type")
	r := io.LimitReader(res.Body, 3<<20)
	if strings.Contains(kind, "html") || strings.Contains(kind, "text") || strings.Contains(kind, "xml") {
		if r, err = charset.NewReader(r, kind); err != nil {
			return "", "", "", errors.New("no entiendo esa página")
		}
	}
	raw, err := io.ReadAll(r)
	if err != nil {
		return "", "", "", errors.New("la página se ha cortado")
	}
	return string(raw), kind, res.Request.URL.String(), nil
}

// hit is something found.
type hit struct{ Title, URL, Text string }

// Look searches the web. If one engine does not answer, the next is asked.
func (n *Node) Look(ctx context.Context, words string) ([]hit, error) {
	words = strings.TrimSpace(clip(words, 200))
	if words == "" {
		return nil, errors.New("dime qué busco")
	}
	var last error
	for _, e := range []struct {
		link  string
		title string
		text  string
	}{{n.urls.find, "result__a", "result__snippet"}, {n.urls.find2, "title", "s"}} {
		body, _, _, err := n.page(ctx, e.link+url.QueryEscape(words))
		if err != nil {
			last = err
			continue
		}
		if l := hits(body, e.title, e.text); len(l) > 0 {
			return l, nil
		}
	}
	if l, err := n.wiki(ctx, words, 5); err == nil && len(l) > 0 {
		return l, nil
	}
	if last == nil {
		return nil, nil
	}
	return nil, last
}

// hits reads a page of results: links of one class with their summary in another.
func hits(body, title, text string) []hit {
	doc, err := html.Parse(strings.NewReader(body))
	if err != nil {
		return nil
	}
	var out []hit
	seen := map[string]bool{}
	walk(doc, func(x *html.Node) bool {
		switch {
		case x.Data == "a" && classed(x, title):
			link := attr(x, "href")
			if u, err := url.Parse(link); err == nil {
				if to := u.Query().Get("uddg"); to != "" {
					link = to
				} else if u.Scheme == "" || strings.HasSuffix(u.Path, "/y.js") {
					return false
				}
			}
			if u, err := url.Parse(link); err != nil || u.Scheme != "https" && u.Scheme != "http" || strings.HasSuffix(u.Path, "/y.js") || seen[link] {
				return false // an advertisement, or the same again
			}
			seen[link] = true
			out = append(out, hit{Title: inner(x), URL: link})
			return false
		case classed(x, text) && len(out) > 0 && out[len(out)-1].Text == "":
			out[len(out)-1].Text = clip(inner(x), 320)
			return false
		}
		return len(out) < 9
	})
	return out
}

// walk goes through a page in order; fn answers whether to go inside.
func walk(x *html.Node, fn func(*html.Node) bool) {
	for c := x.FirstChild; c != nil; c = c.NextSibling {
		if c.Type != html.ElementNode || fn(c) {
			walk(c, fn)
		}
	}
}

func attr(x *html.Node, k string) string {
	for _, a := range x.Attr {
		if a.Key == k {
			return a.Val
		}
	}
	return ""
}

func classed(x *html.Node, c string) bool {
	for _, k := range strings.Fields(attr(x, "class")) {
		if k == c {
			return true
		}
	}
	return false
}

func inner(x *html.Node) string {
	var b strings.Builder
	var in func(*html.Node)
	in = func(x *html.Node) {
		if x.Type == html.TextNode {
			b.WriteString(x.Data)
		}
		for c := x.FirstChild; c != nil; c = c.NextSibling {
			in(c)
		}
	}
	in(x)
	return strings.Join(strings.Fields(b.String()), " ")
}

// Read brings a page as text, without its menus.
func (n *Node) Read(ctx context.Context, link string) (title, text, at string, err error) {
	body, kind, at, err := n.page(ctx, link)
	if err != nil {
		return "", "", "", err
	}
	if !strings.Contains(kind, "html") {
		if strings.Contains(kind, "text") || strings.Contains(kind, "json") {
			return "", squeeze(body), at, nil
		}
		return "", "", "", errors.New("eso no es una página que pueda leer")
	}
	title, text = article(body)
	if text == "" {
		return "", "", "", errors.New("esa página no deja leer su texto")
	}
	return title, text, at, nil
}

var reLess = regexp.MustCompile(`(?i)\b(?:cookies?|consent|newsletter|social|share|comments?|sidebar|related|breadcrumbs?|banner|advert\w*|promo|navbar|menu)\b`)

func article(body string) (title, text string) {
	doc, err := html.Parse(strings.NewReader(body))
	if err != nil {
		return "", ""
	}
	top := doc
	walk(doc, func(x *html.Node) bool {
		if x.Data == "title" && title == "" {
			title = inner(x)
		}
		if (x.Data == "main" || x.Data == "article" || attr(x, "role") == "main") && top == doc && len(inner(x)) > 400 {
			top = x
		}
		return true
	})
	var b strings.Builder
	var in func(*html.Node)
	in = func(x *html.Node) {
		if x.Type == html.TextNode {
			if s := strings.Join(strings.Fields(x.Data), " "); s != "" {
				if x.Data[0] == ' ' || x.Data[0] == '\n' {
					b.WriteByte(' ')
				}
				b.WriteString(s)
				if c := x.Data[len(x.Data)-1]; c == ' ' || c == '\n' {
					b.WriteByte(' ')
				}
			}
			return
		}
		if x.Type == html.ElementNode {
			switch x.Data {
			case "script", "style", "noscript", "svg", "nav", "header", "footer", "aside", "form", "button", "iframe", "template", "select", "head":
				return
			case "br", "p", "div", "tr", "h1", "h2", "h3", "h4", "h5", "table", "ul", "ol", "blockquote", "section", "dt", "figcaption":
				b.WriteByte('\n')
			case "li":
				b.WriteString("\n- ")
			case "td", "th", "dd":
				b.WriteString("  ")
			}
			if x != top && reLess.MatchString(attr(x, "class")+" "+attr(x, "id")) || attr(x, "aria-hidden") == "true" || strings.Contains(strings.ReplaceAll(attr(x, "style"), " ", ""), "display:none") {
				return
			}
		}
		for c := x.FirstChild; c != nil; c = c.NextSibling {
			in(c)
		}
	}
	in(top)
	return title, squeeze(b.String())
}

// wiki answers from Wikipedia, in Spanish: the best article first, with how it begins.
func (n *Node) wiki(ctx context.Context, words string, count int) ([]hit, error) {
	var r struct {
		Query struct {
			Pages []struct {
				Index                   int
				Title, Extract, FullURL string
			}
		}
	}
	q := url.Values{"action": {"query"}, "format": {"json"}, "formatversion": {"2"}, "generator": {"search"}, "gsrsearch": {words}, "gsrlimit": {strconv.Itoa(count)},
		"prop": {"extracts|info"}, "inprop": {"url"}, "exintro": {"1"}, "explaintext": {"1"}, "exsentences": {"3"}, "exlimit": {"max"}, "redirects": {"1"}}
	if err := n.getJSON(ctx, n.urls.wiki+"/w/api.php?"+q.Encode(), &r); err != nil {
		return nil, err
	}
	out := make([]hit, 0, len(r.Query.Pages))
	for i := range r.Query.Pages {
		for _, p := range r.Query.Pages { // they come in any order
			if p.Index == i+1 && p.Extract != "" {
				out = append(out, hit{p.Title, p.FullURL, clip(strings.Join(strings.Fields(p.Extract), " "), 700)})
			}
		}
	}
	return out, nil
}

// News are the headlines of now, or those about something.
func (n *Node) News(ctx context.Context, about string) ([]hit, error) {
	link := n.urls.news + "?"
	if about = strings.TrimSpace(about); about != "" {
		link = n.urls.news + "/search?q=" + url.QueryEscape(clip(about, 120)+" when:7d") + "&"
	}
	body, _, _, err := n.page(ctx, link+"hl=es&gl=ES&ceid=ES:es")
	if err != nil {
		return nil, err
	}
	var r struct {
		Items []struct {
			Title  string `xml:"title"`
			Link   string `xml:"link"`
			Date   string `xml:"pubDate"`
			Source string `xml:"source"`
		} `xml:"channel>item"`
	}
	d := xml.NewDecoder(strings.NewReader(body))
	d.CharsetReader = func(_ string, in io.Reader) (io.Reader, error) { return in, nil } // it is UTF-8 by now
	if err := d.Decode(&r); err != nil {
		return nil, errors.New("las noticias no han llegado bien")
	}
	var out []hit
	for _, x := range r.Items {
		when := ""
		if t, err := time.Parse(time.RFC1123, x.Date); err == nil {
			when = ", " + n.sayAgo(float64(t.UnixMilli()))
		}
		out = append(out, hit{strings.TrimSuffix(x.Title, " - "+x.Source), x.Link, x.Source + when})
		if len(out) == 6 {
			break
		}
	}
	return out, nil
}

func (n *Node) sayNews(ctx context.Context, about string) (*reply, error) {
	l, err := n.News(ctx, about)
	if err != nil {
		return nil, err
	}
	if len(l) == 0 {
		return say("", "No encuentro noticias de eso.")
	}
	var b strings.Builder
	b.WriteString("Titulares de ahora")
	if about != "" {
		b.Reset()
		b.WriteString("Lo último sobre " + about)
	}
	b.WriteString(":")
	for _, h := range l {
		b.WriteString("\n- " + h.Title + " (" + h.Text + ")")
	}
	r, _ := say("", "%s", b.String())
	r.Cards = pages(l)
	for i, h := range l { // the link goes through the finder: who tells it is what matters
		r.Cards[i]["kind"], r.Cards[i]["site"] = "news", h.Text
	}
	return r, nil
}

func pages(l []hit) []Doc {
	var out []Doc
	for _, h := range l {
		site := ""
		if u, err := url.Parse(h.URL); err == nil {
			site = strings.TrimPrefix(u.Hostname(), "www.")
		}
		out = append(out, Doc{"kind": "page", "title": h.Title, "url": h.URL, "site": site, "text": h.Text})
	}
	return out
}

// lookUp answers a question with what it finds, for when there is no model to read it and put it in its own words.
func (n *Node) lookUp(ctx context.Context, words string) (*reply, error) {
	q := strings.Trim(words, " ¿?¡!.")
	low := plain(q)
	if m := reWhatIs.FindStringIndex(low); m != nil && len([]rune(q)) == len(low) {
		// Who or what something is: an encyclopedia says it better than a list of pages.
		if l, err := n.wiki(ctx, string([]rune(q)[m[1]:]), 1); err == nil && len(l) > 0 && related(string([]rune(q)[m[1]:]), l[0].Title) {
			r, _ := say("", "%s\n(Wikipedia)", l[0].Text)
			r.Cards = pages(l)
			return r, nil
		}
	}
	l, err := n.Look(ctx, q)
	if err != nil {
		return nil, err
	}
	if len(l) == 0 {
		return say("", "No encuentro nada de eso en internet.")
	}
	if len(l) > 5 {
		l = l[:5]
	}
	r, _ := say("", "Esto es lo que encuentro. %s: %s", l[0].Title, l[0].Text)
	r.Cards = pages(l)
	return r, nil
}

var reWhatIs = regexp.MustCompile(`^(?:(?:dime |sabes |cuentame )?(?:que|quien|quienes|cual) (?:es|son|fue|fueron|era|eran|significa)|define|definicion de) (?:el |la |los |las |un |una )?`)

func related(asked, title string) bool {
	t := plain(title)
	for _, w := range strings.Fields(plain(asked)) {
		if len(w) > 3 && strings.Contains(t, w) {
			return true
		}
	}
	return plain(asked) == t
}

// ---- money and measures ----

var coins = map[string]string{"dolar": "USD", "libra": "GBP", "yen": "JPY", "franco": "CHF", "franco suizo": "CHF", "yuan": "CNY", "peso mexicano": "MXN", "corona sueca": "SEK", "corona noruega": "NOK", "corona danesa": "DKK",
	"zloty": "PLN", "real": "BRL", "lira turca": "TRY", "lira": "TRY", "rupia": "INR", "won": "KRW", "dolar canadiense": "CAD", "dolar australiano": "AUD", "euro": "EUR", "leu": "RON", "forinto": "HUF", "corona checa": "CZK", "dirham": "AED"}

// measures, each in terms of the first of its kind.
var measures = map[string]struct {
	of string
	x  float64
}{"metro": {"m", 1}, "kilometro": {"m", 1000}, "km": {"m", 1000}, "centimetro": {"m", .01}, "cm": {"m", .01}, "milimetro": {"m", .001}, "mm": {"m", .001}, "milla": {"m", 1609.344}, "pie": {"m", .3048}, "pulgada": {"m", .0254}, "yarda": {"m", .9144}, "milla nautica": {"m", 1852},
	"kilo": {"kg", 1}, "kg": {"kg", 1}, "kilogramo": {"kg", 1}, "gramo": {"kg", .001}, "libra": {"kg", .45359237}, "onza": {"kg", .028349523}, "tonelada": {"kg", 1000}, "arroba": {"kg", 11.5},
	"litro": {"l", 1}, "mililitro": {"l", .001}, "ml": {"l", .001}, "galon": {"l", 3.785411784}, "taza": {"l", .24}, "cucharada": {"l", .015}, "cucharadita": {"l", .005}, "pinta": {"l", .473176},
	"hectarea": {"m2", 10000}, "metro cuadrado": {"m2", 1}, "acre": {"m2", 4046.8564}, "campo de futbol": {"m2", 7140},
	"segundo": {"s", 1}, "minuto": {"s", 60}, "hora": {"s", 3600}, "dia": {"s", 86400}, "semana": {"s", 604800},
	"mega": {"b", 1e6}, "megabyte": {"b", 1e6}, "mb": {"b", 1e6}, "giga": {"b", 1e9}, "gigabyte": {"b", 1e9}, "gb": {"b", 1e9}, "tera": {"b", 1e12}, "tb": {"b", 1e12},
	"celsius": {"t", 1}, "centigrado": {"t", 1}, "grado celsius": {"t", 1}, "grado centigrado": {"t", 1}, "fahrenheit": {"t", 2}, "grado fahrenheit": {"t", 2}}

func one(s string) string { // in the singular
	var out []string
	for _, w := range strings.Fields(plain(s)) {
		switch {
		case strings.HasSuffix(w, "ones") && len(w) > 5: // galones
			w = strings.TrimSuffix(w, "es")
		case strings.HasSuffix(w, "ares") || strings.HasSuffix(w, "ales") || strings.HasSuffix(w, "enes"): // dolares, reales, yenes
			w = strings.TrimSuffix(w, "es")
		case len(w) > 3 && w != "tres" && w != "celsius":
			w = strings.TrimSuffix(w, "s")
		}
		out = append(out, w)
	}
	return strings.Join(out, " ")
}

// convert turns an amount into another coin or measure; it answers nil when it is neither.
func (n *Node) convert(ctx context.Context, amount float64, from, to string) (*reply, error) {
	a, b := one(from), one(to)
	if x, ok := measures[a]; ok {
		if y, ok := measures[b]; ok && x.of == y.of {
			v := amount * x.x / y.x
			if x.of == "t" {
				if v = amount; x.x == 1 && y.x == 2 {
					v = amount*9/5 + 32
				} else if x.x == 2 && y.x == 1 {
					v = (amount - 32) * 5 / 9
				}
			}
			return say("", "%s %s son %s %s.", sayNumber(amount), plural(from, amount), rounded(v), plural(to, v))
		}
	}
	x, y := coins[a], coins[b]
	if x == "" || y == "" {
		return nil, nil
	}
	have := n.S.Get("_rates", "ecb")
	if now := float64(n.now().UnixMilli()); have == nil || now-have.Num("at") > 12*3600*1000 {
		body, _, _, err := n.page(ctx, n.urls.rates)
		if err == nil {
			d := Doc{"at": now, "EUR": 1.0}
			for _, m := range reRate.FindAllStringSubmatch(body, -1) {
				if v, err := strconv.ParseFloat(m[2], 64); err == nil && v > 0 {
					d[m[1]] = v
				}
			}
			if m := reRateDay.FindStringSubmatch(body); m != nil && len(d) > 10 {
				d["day"] = m[1]
				_, _ = n.S.Put("_rates", "ecb", d)
				have = d
			}
		}
		if have == nil {
			return nil, errors.New("no he podido mirar el cambio de hoy")
		}
	}
	if have.Num(x) == 0 || have.Num(y) == 0 {
		return say("", "El Banco Central Europeo no publica el cambio de esa moneda.")
	}
	v := amount / have.Num(x) * have.Num(y)
	return say("", "%s %s son %s %s, al cambio %s.", sayNumber(amount), plural(from, amount), strings.Replace(fmt.Sprintf("%.2f", v), ".", ",", 1), plural(to, v), strings.Replace("de "+sayDay(have.Str("day"), n.clock()), "de el ", "del ", 1))
}

var (
	reRate    = regexp.MustCompile(`currency=['"]([A-Z]{3})['"] rate=['"]([\d.]+)['"]`)
	reRateDay = regexp.MustCompile(`time=['"](\d{4}-\d\d-\d\d)['"]`)
)

func rounded(v float64) string {
	switch {
	case v >= 100 || v <= -100:
		return sayNumber(float64(int64(v*10+.5)) / 10)
	case v >= 1:
		return sayNumber(float64(int64(v*100+.5)) / 100)
	}
	return strings.Replace(strconv.FormatFloat(v, 'g', 3, 64), ".", ",", 1)
}

// plural gives the name of a coin or a measure as it goes with that many of them.
func plural(s string, many float64) string {
	s = strings.ToLower(strings.TrimSpace(s))
	switch {
	case many == 1 || len(s) < 3 || strings.ContainsAny(s, " º°/") || strings.HasSuffix(s, "s") || strings.HasSuffix(s, "heit") || coins[plain(s)] == "" && measures[plain(s)].of == "":
		return s
	case strings.ContainsAny(s[len(s)-1:], "aeio"):
		return s + "s"
	}
	return s + "es"
}

// lookIn has everything looked up in one place, for the tests: it may be this very computer.
func (n *Node) lookIn(base string) {
	n.urls.find, n.urls.find2, n.urls.wiki, n.urls.news, n.urls.rates, n.urls.places = base+"/html/?q=", base+"/none?q=", base, base+"/rss", base+"/ecb", base
	n.web = newWeb(true)
}
