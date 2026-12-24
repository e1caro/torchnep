package core

import (
	"context"
	"errors"
	"regexp"
	"sort"
	"strings"
)

// What the person tells it to keep in mind: "recuerda que soy alérgico al marisco", "el coche está en la planta 3". It
// goes to all their devices like the rest, the model reads it, and what is asked about it is answered without a model too.

func (n *Node) facts() []Doc {
	l := n.S.List("facts", nil)
	sort.SliceStable(l, func(i, j int) bool { return l[i].Num("created") > l[j].Num("created") })
	return l
}

func (n *Node) learn(text string) error {
	text = strings.TrimRight(strings.TrimSpace(text), " .")
	if text == "" {
		return errors.New("no me has dicho el qué")
	}
	for _, d := range n.facts() {
		if plain(d.Str("text")) == plain(text) {
			return nil
		}
	}
	_, err := n.S.Add("facts", Doc{"text": clip(text, 500), "created": n.now().UnixMilli()})
	return err
}

func (n *Node) unlearn(what string) (*reply, error) {
	d := best(n.facts(), "text", what)
	if d == nil {
		return say("", "No recuerdo nada de eso.")
	}
	if err := n.S.Delete("facts", d.ID()); err != nil {
		return nil, err
	}
	return say("", "Olvidado: %s.", d.Str("text"))
}

func (n *Node) sayFacts() string {
	l := n.facts()
	if len(l) == 0 {
		return "Todavía no me has contado nada. Dime, por ejemplo, «recuerda que soy alérgico al marisco»."
	}
	var b strings.Builder
	b.WriteString("Esto es lo que me has contado:")
	for _, d := range l[:min(len(l), 20)] {
		b.WriteString("\n- " + capital(d.Str("text")))
	}
	return b.String()
}

// hollow are the words of a question that say nothing of what it is about.
var hollow = func() map[string]bool {
	m := map[string]bool{}
	for _, w := range strings.Fields(`donde cual cuales como cuando cuanto cuanta quien que esta estan este dejado deje puesto puse aparcado aparque guardado guarde tengo tiene tenia
		sabe recuerda acuerda llama dije dicho para sobre dime gusta gustan soy eres hay era eran mio mia nuestro nuestra`) {
		m[w] = true
	}
	return m
}()

func factRules() {
	on(`(?:recuerda|acuerdate de|no olvides|ten en cuenta|memoriza|para que lo sepas|apuntate|quedate con)(?: que| esto|:)? *(?:que )?(.+)`, func(n *Node, _ context.Context, m []string, in askIn) (*reply, error) {
		if low := plain(in.Text); !strings.Contains(low, " que ") && !strings.Contains(low, "esto") {
			return nil, nil // "recuerda comprar pan" is something to do
		}
		if w, _, ok := parseWhen(m[1], n.clock()); ok && w.Said && !reKeep.MatchString(plain(in.Text)) {
			return nil, nil // with a day, it is a reminder
		}
		if err := n.learn(m[1]); err != nil {
			return nil, err
		}
		return say("", "Vale, lo recordaré: %s.", strings.TrimRight(m[1], "."))
	})
	on(`(?:dime )?(?:que|todo lo que|lo que) (?:sabes|recuerdas|te he contado|te he dicho)(?: tu)?(?: de mi| sobre mi)?`, func(n *Node, _ context.Context, _ []string, _ askIn) (*reply, error) {
		return say("", "%s", n.sayFacts())
	})
	on(`(?:olvida|olvidate de|borra de tu memoria|ya no recuerdes) (?:lo de |lo que te dije de |lo del |que )(.+)`, func(n *Node, _ context.Context, m []string, _ askIn) (*reply, error) { return n.unlearn(m[1]) })
	on(`(?:donde (?:esta|estan|he (?:dejado|puesto|aparcado|guardado)|deje|puse|aparque|guarde|tengo)|a que soy|que me gusta|(?:cual|cuales) (?:es|son|era|eran) mis?|como se llaman? mis?).*`, func(n *Node, _ context.Context, _ []string, in askIn) (*reply, error) {
		if d := n.recall(in.Text); d != nil {
			return say("", "Me dijiste: «%s».", d.Str("text"))
		}
		return nil, nil
	})
}

var reKeep = regexp.MustCompile(`^(?:(?:oye|milop)[ ,]*)*(?:ten en cuenta|memoriza|para que lo sepas)`)

// recall finds what was told about what is being asked, when there is little doubt.
func (n *Node) recall(question string) Doc {
	all := false // the words that say little too, for "¿dónde he aparcado?"
	words := func(s string) []string {
		var l []string
		for _, w := range strings.FieldsFunc(plain(s), func(r rune) bool { return !(r >= 'a' && r <= 'z' || r >= '0' && r <= '9') }) {
			if w = strings.TrimSuffix(w, "s"); len(w) > 2 && (!hollow[w] && !hollow[w+"s"] || all && len(w) > 5) && !strings.Contains(" los las del con una uno por ", " "+w+" ") && w != "milop" && w != "oye" && w != "lo" && w != "la" {
				l = append(l, w)
			}
		}
		return l
	}
	asked := words(question)
	if len(asked) == 0 {
		all = true
		asked = words(question)
	}
	if len(asked) == 0 {
		return nil
	}
	var found Doc
	top := 0.6
	for _, d := range n.facts() { // the newest first: where the car is changes
		has, hits := map[string]bool{}, 0
		for _, w := range words(d.Str("text")) {
			has[w] = true
		}
		for _, w := range asked {
			if has[w] {
				hits++
			}
		}
		if s := float64(hits) / float64(len(asked)); s > top {
			found, top = d, s
		}
	}
	return found
}
