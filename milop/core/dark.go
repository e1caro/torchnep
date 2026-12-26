package core

import (
	"context"
	"errors"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

// Every is the device to name when an order is for all the computers.
const Every = "*"

// screens turns the screens and the lights of the computers off, or on again. They all get the order at once, and
// the ones that are off or away are left out.
func (n *Node) screens(ctx context.Context, action string) (string, error) {
	ctx, stop := context.WithTimeout(ctx, 20*time.Second)
	defer stop()
	var on []Doc
	for _, d := range n.Devices() {
		if d.Str("kind") == "pc" {
			on = append(on, d) // also the ones not heard of lately: the phone may have just woken up
		}
	}
	if len(on) == 0 {
		return "", errors.New("no hay ningún ordenador emparejado")
	}
	slices.SortFunc(on, func(a, b Doc) int { return strings.Compare(a.Str("name"), b.Str("name")) })
	said, fault := make([]string, len(on)), make([]error, len(on))
	var wg sync.WaitGroup
	for i, d := range on {
		wg.Add(1)
		go func() {
			defer wg.Done()
			said[i], fault[i] = n.Control(ctx, d.ID(), action, Doc{})
		}()
	}
	wg.Wait()
	names := map[string][]string{} // the ones that say the same are named together
	var order, wrong []string
	reached := 0
	for i, d := range on {
		if fault[i] != nil && d.ID() != n.ID && !d.Bool("online") {
			continue
		}
		reached++
		if fault[i] != nil {
			wrong = append(wrong, capital(strings.TrimPrefix(fault[i].Error(), d.Str("name")+": "))+" ("+d.Str("name")+").")
			continue
		}
		if names[said[i]] == nil {
			order = append(order, said[i])
		}
		names[said[i]] = append(names[said[i]], d.Str("name"))
	}
	if reached == 0 {
		return "", errors.New("no hay ningún ordenador encendido ahora mismo")
	}
	if len(order) == 0 {
		return "", errors.New(strings.TrimSuffix(strings.Join(wrong, " "), "."))
	}
	var out []string
	for _, s := range order {
		if reached == 1 {
			out = append(out, s+".")
		} else {
			out = append(out, joinY(names[s])+": "+small(s)+".")
		}
	}
	return strings.Join(append(out, wrong...), " "), nil
}

func small(s string) string {
	if s == "" {
		return s
	}
	r := []rune(s)
	return strings.ToLower(string(r[:1])) + string(r[1:])
}

var (
	reScreen = regexp.MustCompile(`\b(?:pantallas?|monitor(?:es)?)\b`)
	reOfPC   = regexp.MustCompile(`\b(?:pcs?|ordenador(?:es)?|portatil(?:es)?|sobremesa|torre|equipos?|teclados?|raton(?:es)?|rgb)\b`)
	rePhone  = regexp.MustCompile(`\b(?:movil|telefono|tele|television|televisor)\b`)
	reOnePC  = regexp.MustCompile(`\b(?:portatil|sobremesa|torre)\b`)
	reOne    = regexp.MustCompile(`^(?:la |el |esta |este )?(?:pantalla|monitor)(?: (?:del?|de este|de mi) (?:pc|ordenador|equipo))?$|\best[ea] (?:pc|ordenador|equipo|pantalla|monitor)\b`)
)

func screenRules() {
	on(please+`(apaga|quita|desactiva|enciende|pon|activa)(?:r|me)? ((?:(?:todas |ambas |todos |ambos )?(?:las |la |los |el |esta |este )?(?:dos )?)(?:pantallas?|monitor(?:es)?|luces|luz|rgb|iluminacion)\b.*)`, func(n *Node, ctx context.Context, m []string, in askIn) (*reply, error) {
		what := plain(m[2])
		if rePhone.MatchString(what) || !reScreen.MatchString(what) && !reOfPC.MatchString(what) {
			return nil, nil // the lights of the house
		}
		action := "dark"
		switch plain(m[1]) {
		case "enciende", "pon", "activa":
			action = "bright"
		}
		return n.screenRule(ctx, action, n.whichPC(what, in))
	})
}

// whichPC is the computer whose screens are meant, or nothing when it is all of them.
func (n *Node) whichPC(what string, in askIn) string {
	for _, d := range n.Devices() {
		if name := plain(d.Str("name")); d.Str("kind") == "pc" && name != "" && strings.Contains(" "+what+" ", " "+name+" ") {
			return d.Str("name")
		}
	}
	if w := reOnePC.FindString(what); w != "" {
		return w
	}
	if reOne.MatchString(what) { // said in front of it
		if in.Device == "" {
			in.Device = n.ID
		}
		if d := n.S.Get("devices", in.Device); d != nil && d.Str("kind") == "pc" {
			return d.Str("name")
		}
	}
	return ""
}

func (n *Node) screenRule(ctx context.Context, action, name string) (*reply, error) {
	if name == "" {
		msg, err := n.screens(ctx, action)
		if err != nil {
			return nil, err
		}
		return say("equipo", "%s", msg)
	}
	d, err := n.pc(name)
	if err != nil {
		return nil, err
	}
	msg, err := n.Control(ctx, d.ID(), action, Doc{})
	if err != nil {
		return nil, err
	}
	return say("equipo", "%s: %s.", d.Str("name"), small(msg))
}
