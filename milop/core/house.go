package core

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

// The lights, the heating and the rest of a connected home, through the Home Assistant of the person: a free program that
// runs at home and understands orders in Spanish by itself. A phone that is away asks a computer that is at home.

var houseClient = &http.Client{Timeout: 12 * time.Second, Transport: &http.Transport{DialContext: (&net.Dialer{Timeout: 4 * time.Second}).DialContext, TLSHandshakeTimeout: 5 * time.Second},
	CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }} // the key goes nowhere else

func (n *Node) hasHouse() bool {
	h := n.Setting("house")
	return h.Str("url") != "" && h.Str("token") != ""
}

func houseCall(ctx context.Context, base, token, path string, in, out any) error {
	how, body := http.MethodGet, io.Reader(nil)
	if in != nil {
		raw, err := json.Marshal(in)
		if err != nil {
			return err
		}
		how, body = http.MethodPost, bytes.NewReader(raw)
	}
	req, err := http.NewRequestWithContext(ctx, how, base+path, body)
	if err != nil {
		return errors.New("esa dirección no vale")
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	res, err := houseClient.Do(req)
	if err != nil {
		return errNoHouse
	}
	defer func() { _ = res.Body.Close() }()
	switch {
	case res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden:
		return errors.New("Home Assistant no acepta el código de acceso")
	case res.StatusCode != http.StatusOK:
		return errors.New("Home Assistant ha contestado " + res.Status)
	}
	if json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(out) != nil {
		return errors.New("en esa dirección no está Home Assistant")
	}
	return nil
}

var errNoHouse = errors.New("no llego a Home Assistant: comprueba que está encendido y en la misma red")

// SetHouse tries the address and the key, and keeps them when they work.
func (n *Node) SetHouse(ctx context.Context, link, token string) (string, error) {
	if link = strings.TrimRight(strings.TrimSpace(link), "/"); link == "" {
		_, err := n.S.Put("settings", "house", Doc{"url": "", "token": "", "name": ""})
		return "", err
	}
	if !strings.Contains(link, "://") {
		link = "http://" + link
	}
	u, err := url.Parse(link)
	if err != nil || u.Host == "" || u.Scheme != "http" && u.Scheme != "https" {
		return "", errors.New("esa dirección no vale. Suele ser http://homeassistant.local:8123")
	}
	link = u.Scheme + "://" + u.Host
	if token = strings.TrimSpace(token); token == "" {
		if h := n.Setting("house"); h.Str("url") == link { // only the same house gets the key that is kept
			token = h.Str("token")
		}
	}
	if token == "" {
		return "", errors.New("falta el código de acceso")
	}
	var c struct {
		Name    string `json:"location_name"`
		Version string
	}
	if err := houseCall(ctx, link, token, "/api/config", nil, &c); err != nil {
		return "", err
	}
	if c.Version == "" {
		return "", errors.New("en esa dirección no está Home Assistant")
	}
	_, err = n.S.Put("settings", "house", Doc{"url": link, "token": token, "name": c.Name})
	return c.Name, err
}

// house passes an order on. understood is false when Home Assistant does not know what is meant.
func (n *Node) house(ctx context.Context, text string, forward bool) (said string, understood bool, err error) {
	h := n.Setting("house")
	if !n.hasHouse() {
		return "", false, errors.New("la casa no está conectada: se hace en Ajustes, en «Casa»")
	}
	var out struct {
		Response struct {
			Type   string `json:"response_type"`
			Speech struct{ Plain struct{ Speech string } }
			Data   struct{ Code string }
		}
	}
	err = houseCall(ctx, h.Str("url"), h.Str("token"), "/api/conversation/process", Doc{"text": text, "language": "es"}, &out)
	if errors.Is(err, errNoHouse) && forward {
		for _, d := range n.Devices() {
			if d.ID() == n.ID || !d.Bool("online") || d.Str("kind") != "pc" {
				continue
			}
			var r Doc
			if n.call(ctx, d.ID(), "house", Doc{"text": text}, &r) == nil {
				return r.Str("text"), r.Bool("ok"), nil
			}
		}
	}
	if err != nil {
		return "", false, err
	}
	said = strings.TrimSpace(out.Response.Speech.Plain.Speech)
	if out.Response.Type == "error" {
		return said, false, nil
	}
	if said == "" {
		said = "Hecho."
	}
	return said, true, nil
}

const things = `(?:luz|luces|lamparas?|bombillas?|foco|focos|calefaccion|termostato|aire(?: acondicionado)?|persianas?|estores?|cortinas?|toldos?|enchufes?|ventilador(?:es)?|tele|television|televisor|cafetera|robot|aspirador|aspiradora|ventanas?|escena|riego|radiador(?:es)?|caldera|estufa|deshumidificador|humidificador|puertas?|garaje|portal|verja|cerradura|alarma de casa)`

var (
	reThings = regexp.MustCompile(`\b` + things + `\b`)
	// What lets somebody in is always confirmed: an order can be misheard, or come from what a stranger wrote.
	reWayIn = regexp.MustCompile(`\b(?:puertas?|garaje|portal|verja|cerraduras?|cerrojo|alarma|desbloquea|candado|cancela|ventanas?)\b`)
	reShut  = regexp.MustCompile(`^(?:cierra|bloquea|echa|activa)\b`)
	reOpens = regexp.MustCompile(`\b(?:abr\w+|desbloque\w+|desactiv\w+|quit\w+|apag\w+)\b`)
)

// wayIn says whether an order may let somebody in. Closing does not.
func wayIn(text string) bool {
	low := plain(strings.TrimSpace(text))
	return reWayIn.MatchString(low) && (!reShut.MatchString(low) || reOpens.MatchString(low))
}

func (n *Node) askHouse(text string) (*reply, error) {
	if text = strings.TrimSpace(text); text == "" {
		return nil, nil
	}
	if !n.hasHouse() {
		return nil, errors.New("la casa no está conectada")
	}
	d, err := n.propose("house", capital(text), "En casa, con Home Assistant.", Doc{"text": text})
	if err != nil {
		return nil, err
	}
	return &reply{Text: "¿Lo hago? " + capital(text) + ".", Props: []string{d.ID()}, By: "milop"}, nil
}

func (n *Node) houseRule(ctx context.Context, text string) (*reply, error) {
	if !n.hasHouse() {
		return nil, nil
	}
	text = strings.TrimSpace(text)
	if wayIn(text) {
		return n.askHouse(text)
	}
	said, ok, err := n.house(ctx, text, true)
	if err != nil {
		return nil, err
	}
	if !ok {
		if n.brain.ready() != "" || len(n.heads()) > 0 {
			return nil, nil // the model may put it in other words
		}
		if said == "" {
			said = "Home Assistant no ha entendido eso."
		}
	}
	return say("", "%s", said)
}

func houseRules() {
	order := func(n *Node, ctx context.Context, m []string, _ askIn) (*reply, error) { return n.houseRule(ctx, m[1]) }
	on(please+`((?:enciende|encender|apaga|apagar|sube|subir|baja|bajar|abre|abrir|cierra|cerrar|pon|poner|activa|desactiva|ajusta|quita|desbloquea|bloquea|para) .*\b`+things+`\b.*)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if strings.Contains(plain(m[1]), "linterna") || strings.Contains(plain(m[1]), "la compra") || strings.Contains(plain(m[1]), "la lista") {
			return nil, nil
		}
		return order(n, ctx, m, in)
	})
	on(`((?:que|cuanta|cual es la) (?:temperatura|humedad) (?:hay |hace |tiene |de |del |en )+(?:el |la |mi )?(?:salon|cocina|dormitorio|habitacion|cuarto|bano|casa|pasillo|despacho|estudio|comedor|garaje|terraza|entrada)\b.*)`, order)
	on(`((?:estan?|hay|he dejado) .*\b(?:encendid|apagad|abiert|cerrad)[oa]s?\b.*)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		if !reThings.MatchString(plain(m[1])) {
			return nil, nil
		}
		return order(n, ctx, m, in)
	})
}
