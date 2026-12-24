package voice

import (
	"regexp"
	"strings"
	"unicode"
)

// What is written down for «Milop» changes with who says it. These are the ways it comes out that are not also a
// common way to begin a sentence, as «mi loco» or «me lo» are; a person whose name for it comes out otherwise can
// teach it (Box.learn).
var (
	reName = regexp.MustCompile(`^(?:[mnbv]i|mil)l{1,2}(?:o|ou|ow)(?:p|pp|b|v|w|t|k|c|ck|d|g|u)?(?:o|a|e|os|as|es)?$|^mirop[oae]?s?$|^mi?lop[oae]?$`)
	reLop  = regexp.MustCompile(`^(?:lop|lob|lopo|lopa|lope|lock|lok|lot|lov|loop)$`)
	before = map[string]bool{"oye": true, "hola": true, "eh": true, "ok": true, "okay": true, "okey": true, "vale": true, "hey": true, "ey": true, "hoy": true, "buenas": true, "bueno": true, "perdona": true, "y": true, "en": true}
	never  = map[string]bool{"me lo": true, "no": true, "si": true, "ni lo": true, "mi": true, "lo": true, "me": true, "que": true, "y": true, "a": true, "hola": true, "mira": true, "bueno": true, "vale": true}
)

type word struct {
	low      string
	from, to int // where it is in the text
}

func split(s string) []word {
	var out []word
	at := -1
	add := func(to int) {
		if at >= 0 {
			out = append(out, word{flat(s[at:to]), at, to})
			at = -1
		}
	}
	for i, r := range s {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			if at < 0 {
				at = i
			}
		} else {
			add(i)
		}
	}
	add(len(s))
	return out
}

var accents = strings.NewReplacer("á", "a", "é", "e", "í", "i", "ó", "o", "ú", "u", "ü", "u")

func flat(s string) string { return accents.Replace(strings.ToLower(s)) }

// called tells whether text calls Milop, and what comes after its name.
func called(text string, learnt []string) (rest string, ok bool) { return find(text, learnt, false) }

// find looks for the name at the beginning, or, when it is known to have been said, anywhere near it.
func find(text string, learnt []string, sure bool) (rest string, ok bool) {
	w := split(text)
	for i := 0; i < len(w) && i < 4; i++ {
		n := 0
		switch {
		case taught(w[i:], learnt) > 0:
			n = taught(w[i:], learnt)
		case reName.MatchString(w[i].low):
			n = 1
		case i+1 < len(w) && (w[i].low == "mi" || w[i].low == "ni" || w[i].low == "mil" || w[i].low == "vi") && reLop.MatchString(w[i+1].low):
			n = 2
		}
		if n > 0 {
			rest = strings.TrimLeftFunc(text[w[i+n-1].to:], func(r rune) bool { return unicode.IsSpace(r) || strings.ContainsRune(",.:;!?…-", r) })
			return rest, true
		}
		if !sure && !before[w[i].low] {
			break
		}
	}
	return "", false
}

func taught(w []word, learnt []string) int {
	for _, l := range learnt {
		f := strings.Fields(l)
		if len(f) == 0 || len(f) > len(w) {
			continue
		}
		same := true
		for i := range f {
			same = same && w[i].low == f[i]
		}
		if same {
			return len(f)
		}
	}
	return 0
}

// lesson is what is to be remembered of a try at the name; "" when it cannot be told from ordinary talk.
func lesson(text string) string {
	w := split(text)
	for len(w) > 1 && before[w[0].low] {
		w = w[1:]
	}
	if len(w) == 0 || len(w) > 3 {
		return ""
	}
	l := make([]string, len(w))
	for i := range w {
		l[i] = w[i].low
	}
	if s := strings.Join(l, " "); !never[s] && len(s) > 2 {
		return s
	}
	return ""
}
