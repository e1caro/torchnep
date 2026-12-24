package core

import (
	"fmt"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
)

const dayFmt = "2006-01-02"

var (
	weekdays = []string{"domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"}
	months   = []string{"enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"}
)

// plain writes text in lower case without accents, one byte for each letter, so a position in it is the same
// position in the runes of the original.
func plain(s string) string {
	b := make([]byte, 0, len(s))
	for _, r := range s {
		switch r {
		case 'á', 'à', 'ä', 'â', 'Á', 'À':
			r = 'a'
		case 'é', 'è', 'ë', 'ê', 'É', 'È':
			r = 'e'
		case 'í', 'ì', 'ï', 'î', 'Í', 'Ì':
			r = 'i'
		case 'ó', 'ò', 'ö', 'ô', 'Ó', 'Ò':
			r = 'o'
		case 'ú', 'ù', 'ü', 'û', 'Ú', 'Ù', 'Ü':
			r = 'u'
		case 'ñ', 'Ñ':
			r = 'n'
		case 'ç', 'Ç':
			r = 'c'
		case '€':
			r = 'E'
		}
		if r >= 'A' && r <= 'Z' && r != 'E' {
			r += 32
		} else if r == 'E' {
			r = 'e'
		}
		if r > 126 {
			r = '?'
		}
		b = append(b, byte(r))
	}
	return string(b)
}

// When is a moment as people say it. Date is always set when anything was understood; Time may be missing.
type When struct {
	Date   string // 2026-12-24
	Time   string // 18:30 or ""
	End    string // 19:30 or ""
	Repeat string // "", dia, laborables, semana, mes, ano
	Said   bool   // a day was named, not just an hour
	Until  string // the last day, when it is several
}

var numbers = map[string]int{"un": 1, "una": 1, "uno": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5, "seis": 6, "siete": 7, "ocho": 8, "nueve": 9, "diez": 10,
	"once": 11, "doce": 12, "trece": 13, "catorce": 14, "quince": 15, "veinte": 20, "veinticinco": 25, "treinta": 30, "cuarenta": 40, "cuarenta y cinco": 45, "cincuenta": 50, "sesenta": 60, "noventa": 90}

const numWord = `\d{1,3}|cuarenta y cinco|veinticinco|cuarenta|cincuenta|sesenta|noventa|treinta|veinte|quince|catorce|trece|doce|once|diez|nueve|ocho|siete|seis|cinco|cuatro|tres|dos|una|uno|un`

func number(s string) int {
	if n, err := strconv.Atoi(s); err == nil {
		return n
	}
	return numbers[s]
}

const (
	dayWord   = `lunes|martes|miercoles|jueves|viernes|sabado|domingo`
	monthWord = `enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre`
	partOfDay = `(?: de la (manana|tarde|noche|madrugada)| del (mediodia)|\s?(am|pm|a\.m\.|p\.m\.))?`
	clockText = `(\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:[:.](\d{2})|\s?h(?:oras)?\b| y (media|cuarto|diez|veinte|cinco|veinticinco)| menos (cuarto|diez|veinte|cinco|veinticinco))?` + partOfDay
)

var (
	reIn       = regexp.MustCompile(`\b(?:dentro de|en) (` + numWord + `|media)\s?(minutos?|min|horas?|h|dias?|semanas?|mes(?:es)?)\b( y media)?`)
	reRange    = regexp.MustCompile(`\b(?:de|desde las|entre las) ` + clockText + ` (?:a|hasta las|y las) (?:las )?` + clockText + `\b`)
	reAt       = regexp.MustCompile(`\b(?:a la|a las|sobre las|para las|hacia las) ` + clockText)
	reClock    = regexp.MustCompile(`\b(\d{1,2}):(\d{2})\b`)
	reNoon     = regexp.MustCompile(`\b(?:al mediodia|a mediodia|a medianoche)\b`)
	rePart     = regexp.MustCompile(`\b(?:por|a|en) la (manana|tarde|noche)\b|\besta (manana|tarde|noche)\b`)
	reDayAfter = regexp.MustCompile(`\bpasado manana\b`)
	reTomorrow = regexp.MustCompile(`\bmanana\b`)
	reToday    = regexp.MustCompile(`\bhoy\b`)
	reTonight  = regexp.MustCompile(`\besta (?:noche|tarde|manana)\b`)
	reDMY      = regexp.MustCompile(`\b(?:el |del |para el )?(?:dia )?(\d{1,2})/(\d{1,2})(?:/(\d{2,4}))?\b`)
	reISO      = regexp.MustCompile(`\b(\d{4})-(\d{2})-(\d{2})\b`)
	reSpan     = regexp.MustCompile(`\b(?:del?|desde el|desde) (\d{1,2})(?: de (` + monthWord + `))? (?:al?|hasta el) (\d{1,2}) de (` + monthWord + `)(?: (?:de |del )?(\d{4}))?\b`)
	reDayMonth = regexp.MustCompile(`\b(?:el |del |para el )?(?:(?:` + dayWord + `),? )?(?:dia )?(\d{1,2}|uno|primero) de (` + monthWord + `)(?: (?:de |del )?(\d{4}))?\b`)
	reDayNum   = regexp.MustCompile(`\b(?:el|para el) (?:dia )?(\d{1,2})\b`)
	reWeekday  = regexp.MustCompile(`\b(?:(?:el|este|para el|del) )?(?:(proximo) )?(` + dayWord + `)( que viene| proximo| de la semana que viene| de la proxima semana)?\b`)
	reNextWeek = regexp.MustCompile(`\b(?:la semana que viene|la proxima semana)\b`)
	reNextMon  = regexp.MustCompile(`\b(?:el mes que viene|el proximo mes)\b`)
	reEvery    = regexp.MustCompile(`\b(?:todos los dias|cada dia|a diario|diariamente)\b`)
	reWork     = regexp.MustCompile(`\b(?:de lunes a viernes|los dias laborables|cada dia laborable|entre semana)\b`)
	reEachWD   = regexp.MustCompile(`\b(?:todos los|cada|los) (` + dayWord + `)s?\b`)
	reWeekly   = regexp.MustCompile(`\b(?:todas las semanas|cada semana|semanalmente)\b`)
	reMonthly  = regexp.MustCompile(`\b(?:todos los meses|cada mes|mensualmente)\b`)
	reYearly   = regexp.MustCompile(`\b(?:todos los anos|cada ano|anualmente)\b`)
)

func toClock(h, colon, plus, minus, part, noon, ampm string) (hour, min int, ok bool) {
	hour = number(h)
	word := func(w string) int {
		switch w {
		case "media":
			return 30
		case "cuarto":
			return 15
		}
		return number(w)
	}
	if colon != "" {
		min, _ = strconv.Atoi(colon)
	} else if plus != "" {
		min = word(plus)
	}
	if hour > 24 || min > 59 {
		return 0, 0, false
	}
	p := part + noon + strings.ReplaceAll(ampm, ".", "")
	switch p {
	case "tarde", "pm":
		if hour < 12 {
			hour += 12
		}
	case "noche":
		if hour == 12 {
			hour = 24
		} else if hour >= 6 && hour < 12 {
			hour += 12
		}
	case "manana", "madrugada", "am":
		if hour == 12 {
			hour = 0
		}
	case "":
		// "a las 5" said without more is the afternoon; "a las 9", the morning.
		if hour >= 1 && hour <= 7 && len(h) < 2 || hour >= 1 && hour <= 7 && numbers[h] > 0 {
			hour += 12
		}
	}
	if minus != "" {
		hour--
		min = 60 - word(minus)
	}
	if hour >= 24 {
		hour -= 24
	}
	if hour < 0 {
		hour += 24
	}
	return hour, min, true
}

// parseWhen finds the moment in what was said and answers it with the text left over.
func parseWhen(text string, now time.Time) (When, string, bool) {
	runes := []rune(text)
	low := []byte(plain(text))
	var w When
	found := false
	cut := func(a, b int) {
		for i := a; i < b; i++ {
			low[i] = 0
		}
	}
	find := func(re *regexp.Regexp) []string {
		m := re.FindSubmatchIndex(low)
		if m == nil {
			return nil
		}
		out := make([]string, len(m)/2)
		for i := range out {
			if m[2*i] >= 0 {
				out[i] = string(low[m[2*i]:m[2*i+1]])
			}
		}
		cut(m[0], m[1])
		found = true
		return out
	}
	day := time.Date(now.Year(), now.Month(), now.Day(), 12, 0, 0, 0, now.Location())
	date := day
	setDate := func(t time.Time) { date, w.Said = t, true }
	toWeekday := func(name string, skipToday bool) time.Time {
		for i, d := range weekdays {
			if plain(d) == name {
				ahead := (i - int(day.Weekday()) + 7) % 7
				if ahead == 0 && skipToday {
					ahead = 7
				}
				return day.AddDate(0, 0, ahead)
			}
		}
		return day
	}

	// How often.
	if find(reEvery) != nil {
		w.Repeat = "dia"
	} else if find(reWork) != nil {
		w.Repeat = "laborables"
		for date.Weekday() == time.Saturday || date.Weekday() == time.Sunday {
			date = date.AddDate(0, 0, 1)
		}
	} else if m := find(reEachWD); m != nil {
		w.Repeat = "semana"
		setDate(toWeekday(m[1], false))
	} else if find(reWeekly) != nil {
		w.Repeat = "semana"
	} else if find(reMonthly) != nil {
		w.Repeat = "mes"
	} else if find(reYearly) != nil {
		w.Repeat = "ano"
	}

	// In a while.
	hour, min, clock, exact := 0, 0, false, false // exact: it was said whether in the morning or at night
	if m := find(reIn); m != nil {
		n := number(m[1])
		unit := m[2]
		half := m[3] != ""
		switch {
		case strings.HasPrefix(unit, "min"):
			t := now.Add(time.Duration(n) * time.Minute)
			setDate(t)
			hour, min, clock = t.Hour(), t.Minute(), true
		case strings.HasPrefix(unit, "h"):
			d := time.Duration(n) * time.Hour
			if m[1] == "media" {
				d = 30 * time.Minute
			}
			if half {
				d += 30 * time.Minute
			}
			t := now.Add(d)
			setDate(t)
			hour, min, clock = t.Hour(), t.Minute(), true
		case strings.HasPrefix(unit, "dia"):
			setDate(day.AddDate(0, 0, n))
		case strings.HasPrefix(unit, "semana"):
			setDate(day.AddDate(0, 0, 7*n))
		default:
			setDate(day.AddDate(0, n, 0))
		}
	}

	// The hour.
	if !clock {
		if m := find(reRange); m != nil {
			h1, m1, ok1 := toClock(m[1], m[2], m[3], m[4], m[5], m[6], m[7])
			h2, m2, ok2 := toClock(m[8], m[9], m[10], m[11], m[12], m[13], m[14])
			if ok1 && ok2 {
				if h2 >= 12 && h1 < 12 && h1+12 < h2 && m[5]+m[6]+m[7] == "" && m[12] != "" {
					h1 += 12 // "de 5 a 7 de la tarde"
				}
				hour, min, clock = h1, m1, true
				w.End = fmt.Sprintf("%02d:%02d", h2, m2)
			}
		} else if m := find(reAt); m != nil {
			hour, min, clock = toClock(m[1], m[2], m[3], m[4], m[5], m[6], m[7])
			exact = m[5]+m[6]+m[7] != ""
		} else if m := find(reClock); m != nil {
			hour, _ = strconv.Atoi(m[1])
			min, _ = strconv.Atoi(m[2])
			clock = hour < 24 && min < 60
		} else if m := find(reNoon); m != nil {
			clock = true
			hour = 14
			if strings.Contains(m[0], "medianoche") {
				hour = 0
				setDate(day.AddDate(0, 0, 1))
			}
		}
	}
	part := ""
	if m := reTonight.FindString(string(low)); m != "" {
		setDate(day)
	}
	if m := find(rePart); m != nil {
		part = m[1] + m[2]
	}

	// The day.
	if m := find(reISO); m != nil {
		if t, err := time.ParseInLocation(dayFmt, m[0], now.Location()); err == nil {
			setDate(t.Add(12 * time.Hour))
		}
	} else if m := find(reSpan); m != nil { // "del 10 al 20 de enero"
		on := func(name string) time.Month {
			if name == "setiembre" {
				return time.September
			}
			return time.Month(slices.Index(months[:], name) + 1)
		}
		first, last := number(m[1]), number(m[3])
		y, to := now.Year(), on(m[4])
		from := to
		if m[2] != "" {
			from = on(m[2])
		}
		if m[5] != "" {
			y, _ = strconv.Atoi(m[5])
		} else if time.Date(y, to, last, 12, 0, 0, 0, now.Location()).Before(day) {
			y++
		}
		w.Until = time.Date(y, to, last, 12, 0, 0, 0, now.Location()).Format(dayFmt)
		if from > to {
			y--
		}
		if setDate(time.Date(y, from, first, 12, 0, 0, 0, now.Location())); date.Format(dayFmt) >= w.Until {
			w.Until = ""
		}
	} else if m := find(reDayMonth); m != nil {
		d := number(m[1])
		if m[1] == "primero" {
			d = 1
		}
		mon := 0
		for i, name := range months {
			if name == m[2] || (m[2] == "setiembre" && i == 8) {
				mon = i + 1
			}
		}
		y := now.Year()
		if m[3] != "" {
			y, _ = strconv.Atoi(m[3])
		}
		t := time.Date(y, time.Month(mon), d, 12, 0, 0, 0, now.Location())
		if m[3] == "" && t.Before(day) {
			t = time.Date(y+1, time.Month(mon), d, 12, 0, 0, 0, now.Location())
		}
		setDate(t)
	} else if m := find(reDMY); m != nil {
		d, _ := strconv.Atoi(m[1])
		mon, _ := strconv.Atoi(m[2])
		y := now.Year()
		if m[3] != "" {
			y, _ = strconv.Atoi(m[3])
			if y < 100 {
				y += 2000
			}
		}
		if mon >= 1 && mon <= 12 && d >= 1 && d <= 31 {
			t := time.Date(y, time.Month(mon), d, 12, 0, 0, 0, now.Location())
			if m[3] == "" && t.Before(day) {
				t = t.AddDate(1, 0, 0)
			}
			setDate(t)
		}
	} else if find(reDayAfter) != nil {
		setDate(day.AddDate(0, 0, 2))
	} else if m := find(reWeekday); m != nil {
		t := toWeekday(m[2], true)
		if strings.Contains(m[3], "semana") {
			// The one in next calendar week.
			monday := day.AddDate(0, 0, -(int(day.Weekday())+6)%7+7)
			for t = monday; plain(weekdays[t.Weekday()]) != m[2]; {
				t = t.AddDate(0, 0, 1)
			}
		}
		setDate(t)
	} else if find(reTomorrow) != nil {
		setDate(day.AddDate(0, 0, 1))
	} else if find(reToday) != nil {
		setDate(day)
	} else if find(reNextWeek) != nil {
		setDate(day.AddDate(0, 0, -(int(day.Weekday())+6)%7+7))
	} else if find(reNextMon) != nil {
		setDate(time.Date(now.Year(), now.Month()+1, 1, 12, 0, 0, 0, now.Location()))
	} else if m := find(reDayNum); m != nil {
		d, _ := strconv.Atoi(m[1])
		if d >= 1 && d <= 31 {
			t := time.Date(now.Year(), now.Month(), d, 12, 0, 0, 0, now.Location())
			if t.Before(day) {
				t = t.AddDate(0, 1, 0)
			}
			setDate(t)
		}
	}
	if !found {
		return When{}, text, false
	}
	if clock {
		switch part { // "mañana por la tarde a las 6"
		case "tarde", "noche":
			if hour < 12 && hour > 0 {
				hour += 12
			}
		case "manana":
			if hour > 12 && hour < 20 {
				hour -= 12
			}
		}
		// An hour already gone, with no day named, is later today or tomorrow.
		if !w.Said {
			t := time.Date(date.Year(), date.Month(), date.Day(), hour, min, 0, 0, now.Location())
			if !t.After(now) && w.Repeat != "" { // today's has gone by
				if next, err := time.ParseInLocation(dayFmt, nextDate(date.Format(dayFmt), w.Repeat, now.Location()), now.Location()); err == nil {
					date = next
				}
			} else if !t.After(now) {
				if hour < 12 && now.Before(t.Add(12*time.Hour)) && part == "" && !exact && hour >= 8 && hour < 12 && now.Hour() >= 12 {
					hour += 12
				} else {
					date = date.AddDate(0, 0, 1)
				}
			}
		}
		w.Time = fmt.Sprintf("%02d:%02d", hour, min)
	} else if part != "" {
		w.Time = map[string]string{"manana": "09:00", "tarde": "17:00", "noche": "21:00"}[part]
	}
	w.Date = date.Format(dayFmt)

	// What is left of the text, without the holes.
	var left strings.Builder
	for i, r := range runes {
		if i < len(low) && low[i] != 0 {
			left.WriteRune(r)
		} else {
			left.WriteRune(' ')
		}
	}
	return w, trimTitle(left.String()), true
}

var (
	reSpaces  = regexp.MustCompile(`\s+`)
	reDangle  = regexp.MustCompile(`(?i)\s+(?:a|al|el|la|las|para|de|del|en|por|que|y|,|sobre)$`)
	reLeading = regexp.MustCompile(`(?i)^(?:que tengo que|que hay que|tengo que|que|de que|de|para que|para|:|,|-|a las|y)\s+`)
	reNoSpace = regexp.MustCompile(`\s+([,.;:])`)
)

// trimTitle tidies what is left of a sentence after taking out its date.
func trimTitle(s string) string {
	s = strings.TrimSpace(reSpaces.ReplaceAllString(s, " "))
	s = reNoSpace.ReplaceAllString(s, "$1")
	for {
		t := strings.Trim(s, " ,;:.-")
		t = reDangle.ReplaceAllString(t, "")
		t = reLeading.ReplaceAllString(t, "")
		if t == s {
			return s
		}
		s = t
	}
}

func capital(s string) string {
	for i, r := range s {
		if i == 0 {
			return strings.ToUpper(string(r)) + s[len(string(r)):]
		}
	}
	return s
}

// sayDay writes a date the way one would say it today.
func sayDay(date string, now time.Time) string {
	t, err := time.ParseInLocation(dayFmt, date, now.Location())
	if err != nil {
		return date
	}
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	diff := int(t.Add(2*time.Hour).Sub(today).Hours() / 24)
	switch {
	case t.Before(today) && diff >= -1 && t.Format(dayFmt) == today.AddDate(0, 0, -1).Format(dayFmt):
		return "ayer"
	case diff == 0 && !t.Before(today):
		return "hoy"
	case diff == 1:
		return "mañana"
	case diff > 1 && diff < 7:
		return "el " + weekdays[t.Weekday()]
	}
	s := fmt.Sprintf("el %s %d de %s", weekdays[t.Weekday()], t.Day(), months[t.Month()-1])
	if t.Year() != now.Year() {
		s += fmt.Sprintf(" de %d", t.Year())
	}
	return s
}

func sayWhen(date, clock string, now time.Time) string {
	if date == "" {
		return ""
	}
	s := sayDay(date, now)
	if clock != "" {
		h, m, _ := strings.Cut(clock, ":")
		if h == "01" {
			s += " a la 1:" + m
		} else {
			s += " a las " + strings.TrimPrefix(h, "0") + ":" + m
		}
	}
	return s
}

// nextDate answers when something that repeats comes round again after date.
func nextDate(date, repeat string, loc *time.Location) string {
	t, err := time.ParseInLocation(dayFmt, date, loc)
	if err != nil {
		return ""
	}
	t = t.Add(12 * time.Hour)
	switch repeat {
	case "dia":
		t = t.AddDate(0, 0, 1)
	case "laborables":
		for t = t.AddDate(0, 0, 1); t.Weekday() == time.Saturday || t.Weekday() == time.Sunday; {
			t = t.AddDate(0, 0, 1)
		}
	case "semana":
		t = t.AddDate(0, 0, 7)
	case "mes":
		d := t.Day()
		first := time.Date(t.Year(), t.Month()+1, 1, 12, 0, 0, 0, loc)
		last := first.AddDate(0, 1, -1).Day()
		t = first.AddDate(0, 0, min(d, last)-1)
	case "ano":
		t = t.AddDate(1, 0, 0)
	default:
		return ""
	}
	return t.Format(dayFmt)
}

func (n *Node) today() string    { return n.now().In(n.loc).Format(dayFmt) }
func (n *Node) clock() time.Time { return n.now().In(n.loc) }
