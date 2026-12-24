package core

import (
	"context"
	"errors"
	"fmt"
	"math"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Shops, restaurants, chemists and the like, from OpenStreetMap: where they are, their telephone and when they open.
// What goes out is what is looked for and around where, at most to the hundred metres.

// trades are what people call the kinds of places, and what the map calls them.
var trades = map[string]string{
	"farmacia": "amenity=pharmacy", "gasolinera": "amenity=fuel", "cajero": "amenity=atm", "cajero automatico": "amenity=atm", "banco": "amenity=bank", "supermercado": "shop=supermarket", "restaurante": "amenity=restaurant",
	"bar": "amenity=bar", "cafeteria": "amenity=cafe", "cafe": "amenity=cafe", "hospital": "amenity=hospital", "centro de salud": "amenity=clinic", "clinica": "amenity=clinic", "medico": "amenity=doctors", "dentista": "amenity=dentist",
	"veterinario": "amenity=veterinary", "parking": "amenity=parking", "aparcamiento": "amenity=parking", "hotel": "tourism=hotel", "panaderia": "shop=bakery", "peluqueria": "shop=hairdresser", "ferreteria": "shop=hardware",
	"libreria": "shop=books", "gimnasio": "leisure=fitness_centre", "correo": "amenity=post_office", "oficina de correo": "amenity=post_office", "policia": "amenity=police", "comisaria": "amenity=police", "parque": "leisure=park",
	"taller": "shop=car_repair", "taller mecanico": "shop=car_repair", "cine": "amenity=cinema", "teatro": "amenity=theatre", "estacion de tren": "railway=station", "cargador": "amenity=charging_station", "cargador de coche": "amenity=charging_station",
	"punto de carga": "amenity=charging_station", "electrolinera": "amenity=charging_station", "floristeria": "shop=florist", "zapateria": "shop=shoes", "estanco": "shop=tobacco", "itv": "amenity=vehicle_inspection", "biblioteca": "amenity=library",
	"colegio": "amenity=school", "optica": "shop=optician", "tintoreria": "shop=dry_cleaning", "lavanderia": "shop=laundry", "carniceria": "shop=butcher", "pescaderia": "shop=seafood", "fruteria": "shop=greengrocer", "papeleria": "shop=stationery",
	"heladeria": "amenity=ice_cream", "pizzeria": "amenity=restaurant", "hamburgueseria": "amenity=fast_food", "museo": "tourism=museum", "piscina": "leisure=sports_centre", "fuente": "amenity=drinking_water", "bano publico": "amenity=toilets", "aseo": "amenity=toilets",
	"taxi": "amenity=taxi", "parada de taxi": "amenity=taxi", "centro comercial": "shop=mall", "tienda de animales": "shop=pet", "tienda de informatica": "shop=computer", "bazar": "shop=variety_store", "playa": "natural=beach", "ayuntamiento": "amenity=townhall", "iglesia": "amenity=place_of_worship"}

// cuisines are the kinds of restaurant, as the map calls them.
var cuisines = map[string]string{"italiano": "italian", "chino": "chinese", "japones": "japanese", "mexicano": "mexican", "indio": "indian", "turco": "turkish", "asiatico": "asian", "tailandes": "thai", "griego": "greek", "arabe": "arab", "marroqui": "moroccan",
	"peruano": "peruvian", "argentino": "argentinian", "coreano": "korean", "vietnamita": "vietnamese", "frances": "french", "americano": "american", "vegetariano": "vegetarian", "vegano": "vegan", "espanol": "spanish", "de sushi": "sushi", "de tapas": "tapas", "de pescado": "fish", "de marisco": "seafood", "de carne": "steak"}

// trade is what a kind of place is called on the map, and for a restaurant, what they cook.
func trade(what string) (kind, food string) {
	w := one(what)
	if kind = trades[w]; kind != "" {
		return kind, ""
	}
	if a, b, ok := strings.Cut(w, " "); ok && trades[a] == "amenity=restaurant" {
		for k, food := range cuisines {
			if one(k) == b {
				return trades[a], food
			}
		}
	}
	return "", ""
}

type osm struct {
	Name, Type  string
	Lat, Lon    string
	DisplayName string            `json:"display_name"`
	Extra       map[string]string `json:"extratags"`
	Address     map[string]string `json:"address"`
}

// Sites finds places of a kind or by their name, the nearest first.
func (n *Node) Sites(ctx context.Context, what, near, device string) ([]Doc, error) {
	what = strings.TrimSpace(clip(what, 120))
	if what == "" {
		return nil, errors.New("dime qué sitio busco")
	}
	c, ok, err := n.around(ctx, near, device)
	if err != nil {
		return nil, err
	}
	kind, food := trade(what)
	q := url.Values{"format": {"jsonv2"}, "extratags": {"1"}, "addressdetails": {"1"}, "accept-language": {"es"}, "limit": {"12"}, "q": {what}}
	tries := []float64{0}
	if kind != "" {
		if !ok {
			return nil, errors.New("dime en qué ciudad, o pon la tuya en Ajustes")
		}
		q.Set("q", "["+kind+"]")
		q.Set("bounded", "1")
		q.Set("limit", "40")
		tries = []float64{.02, .1, .4} // in degrees: some 2, 10 and 40 km
	} else if ok {
		tries = []float64{.25, 0}
	} else if near != "" {
		q.Set("q", what+", "+near)
	}
	var found []Doc
	for _, box := range tries {
		if box > 0 {
			wide := box / math.Max(.2, math.Cos(c.Lat*math.Pi/180))
			q.Set("viewbox", fmt.Sprintf("%.4f,%.4f,%.4f,%.4f", c.Lon-wide, c.Lat+box, c.Lon+wide, c.Lat-box))
		} else {
			q.Del("viewbox")
		}
		var l []osm
		if err := n.getJSON(ctx, n.urls.places+"/search?"+q.Encode(), &l); err != nil {
			return nil, err
		}
		for _, x := range l {
			if food != "" && !strings.Contains(x.Extra["cuisine"]+x.Extra["diet:"+food], food) && x.Extra["diet:"+food] != "yes" {
				continue
			}
			if d := n.site(x, c, ok, kind != ""); d != nil {
				found = append(found, d)
			}
		}
		if kind == "" && len(found) > 0 || len(found) > 2 {
			break
		}
		if box > 0 && box < .4 && kind != "" {
			found = nil // a wider look brings the same ones and more
		}
	}
	if ok && kind != "" {
		// One that is shut is worth as much as one that is open a good walk further.
		far := func(d Doc) float64 {
			if d.Str("now") != "" && !d.Bool("open") {
				return d.Num("far") + 1500
			}
			return d.Num("far")
		}
		sort.SliceStable(found, func(i, j int) bool { return far(found[i]) < far(found[j]) })
	}
	if len(found) > 8 {
		found = found[:8]
	}
	return found, nil
}

func (n *Node) site(x osm, c place, near, nameless bool) Doc {
	lat, err1 := strconv.ParseFloat(x.Lat, 64)
	lon, err2 := strconv.ParseFloat(x.Lon, 64)
	name := x.Name
	if name == "" && nameless {
		if name = first2(x.Extra, "operator", "brand"); name == "" {
			name, _, _ = strings.Cut(x.DisplayName, ",")
		}
	}
	if err1 != nil || err2 != nil || name == "" {
		return nil
	}
	d := Doc{"kind": "site", "title": name, "lat": lat, "lon": lon}
	street := first2(x.Address, "road", "pedestrian", "square", "footway")
	if h := x.Address["house_number"]; h != "" && street != "" {
		street += ", " + h
	}
	town := first2(x.Address, "city", "town", "village", "municipality")
	if d["address"] = strings.Trim(street+", "+town, ", "); d.Str("address") == "" {
		d["address"] = clip(x.DisplayName, 120)
	}
	if t := first2(x.Extra, "phone", "contact:phone", "contact:mobile"); t != "" {
		t, _, _ = strings.Cut(t, ";")
		d["tel"] = strings.TrimSpace(t)
	}
	if w := first2(x.Extra, "website", "contact:website", "url"); strings.HasPrefix(w, "http://") || strings.HasPrefix(w, "https://") {
		d["url"] = w
	}
	if h := x.Extra["opening_hours"]; h != "" {
		if o, ok := readHours(h); ok {
			d["hours"], d["open"], d["now"] = o.week(), o.open(n.clock()), o.say(n.clock())
		}
	}
	if near {
		d["far"] = metres(c.Lat, c.Lon, lat, lon)
	}
	return d
}

func first2(m map[string]string, keys ...string) string {
	for _, k := range keys {
		if m[k] != "" {
			return m[k]
		}
	}
	return ""
}

func metres(a, b, c, d float64) float64 { // in metres
	const r = math.Pi / 180
	h := math.Pow(math.Sin((c-a)*r/2), 2) + math.Cos(a*r)*math.Cos(c*r)*math.Pow(math.Sin((d-b)*r/2), 2)
	return math.Round(2 * 6371000 * math.Asin(math.Sqrt(h)))
}

func sayFar(m float64) string {
	if m < 950 {
		return fmt.Sprintf("a %.0f m", math.Max(10, math.Round(m/10)*10))
	}
	return "a " + strings.Replace(fmt.Sprintf("%.1f km", m/1000), ".", ",", 1)
}

// around is where to look: the place that was named, where the phone is, or the person's town.
func (n *Node) around(ctx context.Context, near, device string) (place, bool, error) {
	if near = strings.TrimSpace(near); near != "" && !reHere.MatchString(plain(near)) {
		l, err := n.FindPlaces(ctx, near)
		if err != nil {
			return place{}, false, err
		}
		if len(l) == 0 {
			return place{}, false, nil // a neighbourhood, perhaps: the map may know it
		}
		return place{l[0].Str("name"), l[0].Num("lat"), l[0].Num("lon")}, true, nil
	}
	if ph := n.phoneOf(device); ph != "" && n.Setting("me")["where"] != false {
		c, stop := context.WithTimeout(ctx, 4*time.Second)
		defer stop()
		if s, err := n.Control(c, ph, "where", Doc{}); err == nil {
			if a, b, ok := strings.Cut(s, ","); ok {
				lat, e1 := strconv.ParseFloat(a, 64)
				lon, e2 := strconv.ParseFloat(b, 64)
				if e1 == nil && e2 == nil {
					return place{"donde estás", math.Round(lat*1000) / 1000, math.Round(lon*1000) / 1000}, true, nil
				}
			}
		}
	}
	p, ok := n.home()
	return p, ok, nil
}

var reHere = regexp.MustCompile(`^(?:aqui|cerca|cerca de (?:aqui|mi|casa)|por aqui|mi zona|mi barrio|donde estoy)$`)

func (n *Node) saySites(l []Doc, what string, nearest bool) *reply {
	r := &reply{By: "milop"}
	if len(l) == 0 {
		r.Text = "No encuentro " + what + " en el mapa."
		return r
	}
	var b strings.Builder
	if len(l) == 1 {
		b.WriteString(l[0].Str("title") + siteLine(l[0]) + ".")
	} else {
		b.WriteString("Lo más cercano:")
		if _, ok := l[0]["far"]; !ok || !nearest {
			b.Reset()
			b.WriteString("He encontrado:")
		}
		for i, d := range l {
			if i == 4 {
				break
			}
			b.WriteString("\n- " + d.Str("title") + siteLine(d))
		}
	}
	r.Text, r.Cards = b.String(), l
	return r
}

func siteLine(d Doc) string {
	var p []string
	if a := d.Str("address"); a != "" {
		p = append(p, a)
	}
	if f, ok := d["far"].(float64); ok && f < 100000 {
		p = append(p, sayFar(f))
	}
	if s := d.Str("now"); s != "" {
		p = append(p, s)
	}
	if t := d.Str("tel"); t != "" {
		p = append(p, "teléfono "+t)
	}
	if len(p) == 0 {
		return ""
	}
	return ": " + strings.Join(p, ", ")
}

// theSite is the one place somebody means by a name.
func (n *Node) theSite(ctx context.Context, what, device string) (Doc, error) {
	near := ""
	if i := strings.LastIndex(plain(what), " en "); i > 0 && len(plain(what)) == len([]rune(what)) {
		r := []rune(what)
		what, near = strings.TrimSpace(string(r[:i])), strings.TrimSpace(string(r[i+4:]))
	}
	l, err := n.Sites(ctx, what, near, device)
	if err != nil {
		return nil, err
	}
	if len(l) == 0 {
		return nil, nil
	}
	if d := best(l, "title", what); d != nil {
		return d, nil
	}
	return l[0], nil
}

// ---- when they open ----

// hours are the spells a place is open, for each day from Monday, in minutes.
type hours [7][][2]int

var (
	osmDays = map[string]int{"Mo": 0, "Tu": 1, "We": 2, "Th": 3, "Fr": 4, "Sa": 5, "Su": 6}
	reRule  = regexp.MustCompile(`^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,? ?)*)(.*)$`)
	reSpell = regexp.MustCompile(`^(\d{1,2}):(\d\d)-(\d{1,2}):(\d\d)\+?$`)
	reSplit = regexp.MustCompile(`, *(Mo|Tu|We|Th|Fr|Sa|Su|PH)`)
)

// readHours understands the usual ways opening hours are written on the map, and answers false for the rest: better
// not to say than to send somebody to a closed door.
func readHours(s string) (h hours, ok bool) {
	s = strings.TrimSpace(s)
	if s == "24/7" {
		for d := range h {
			h[d] = [][2]int{{0, 1440}}
		}
		return h, true
	}
	// "Mo-Fr 09:00-14:00, Sa 10:00-14:00" is two rules; "Mo,We 09:00" is one.
	for _, m := range reSplit.FindAllStringSubmatchIndex(s, -1) {
		if c := s[m[0]-1]; c >= '0' && c <= '9' || c == 'f' {
			s = s[:m[0]] + ";" + s[m[0]+1:]
		}
	}
	for _, rule := range strings.Split(s, ";") {
		if rule = strings.TrimSpace(rule); rule == "" {
			continue
		}
		m := reRule.FindStringSubmatch(rule)
		var days []int
		holidays := false
		for _, d := range strings.FieldsFunc(m[1], func(r rune) bool { return r == ',' || r == ' ' }) {
			if d == "PH" || d == "SH" {
				holidays = true
				continue
			}
			a, b, span := strings.Cut(d, "-")
			if !span {
				b = a
			}
			for k := osmDays[a]; ; k = (k + 1) % 7 {
				days = append(days, k)
				if k == osmDays[b] {
					break
				}
			}
		}
		if len(days) == 0 {
			if holidays {
				continue
			}
			days = []int{0, 1, 2, 3, 4, 5, 6}
		}
		var spells [][2]int
		if t := strings.TrimSpace(m[2]); t != "off" && t != "closed" {
			for _, x := range strings.Split(t, ",") {
				p := reSpell.FindStringSubmatch(strings.TrimSpace(x))
				if p == nil {
					return hours{}, false
				}
				n := func(s string) int { v, _ := strconv.Atoi(s); return v }
				a, b := n(p[1])*60+n(p[2]), n(p[3])*60+n(p[4])
				if b <= a {
					b += 1440 // into the small hours
				}
				if a >= 1440 || b > 2880 {
					return hours{}, false
				}
				spells = append(spells, [2]int{a, b})
			}
		}
		for _, d := range days {
			h[d] = spells
		}
		ok = true
	}
	return h, ok
}

func (h hours) at(t time.Time) (until int, ok bool) {
	d, m := (int(t.Weekday())+6)%7, t.Hour()*60+t.Minute()
	for _, s := range h[(d+6)%7] {
		if m+1440 < s[1] {
			return s[1] - 1440, true
		}
	}
	for _, s := range h[d] {
		if m >= s[0] && m < s[1] {
			return s[1], true
		}
	}
	return 0, false
}

func (h hours) open(t time.Time) bool { _, ok := h.at(t); return ok }

func hhmm(m int) string { return fmt.Sprintf("%d:%02d", m/60%24, m%60) }

// say tells whether it is open, until when, or when it opens next.
func (h hours) say(t time.Time) string {
	if until, ok := h.at(t); ok {
		if until == 1440 && len(h[(int(t.Weekday())+7)%7]) > 0 && h[(int(t.Weekday())+7)%7][0][0] == 0 {
			return "abierto todo el día"
		}
		return "abierto hasta las " + hhmm(until)
	}
	m := t.Hour()*60 + t.Minute()
	for k := range 8 {
		for _, s := range h[(int(t.Weekday())+6+k)%7] {
			if k > 0 || s[0] > m {
				when := ""
				if k == 1 {
					when = " mañana"
				} else if k > 1 {
					when = " el " + weekdays[(int(t.Weekday())+k)%7]
				}
				return "cerrado, abre" + when + " a las " + hhmm(s[0])
			}
		}
	}
	return "cerrado"
}

// week says all of it: "lunes a viernes de 9:00 a 14:00 y de 17:00 a 20:00, sábado de 10:00 a 14:00".
func (h hours) week() string {
	var out []string
	for d := 0; d < 7; {
		e := d
		for e < 6 && fmt.Sprint(h[e+1]) == fmt.Sprint(h[d]) {
			e++
		}
		name := weekdays[(d+1)%7]
		if e == d+1 {
			name += " y " + weekdays[(e+1)%7]
		} else if e > d {
			name += " a " + weekdays[(e+1)%7]
		}
		if d == 0 && e == 6 {
			name = "todos los días"
		}
		var s []string
		for _, x := range h[d] {
			if x[0] == 0 && x[1] == 1440 {
				s = append(s, "todo el día")
			} else {
				s = append(s, "de "+hhmm(x[0])+" a "+hhmm(x[1]))
			}
		}
		if len(s) == 0 {
			s = []string{"cerrado"}
		}
		out = append(out, name+" "+joinY(s))
		d = e + 1
	}
	return strings.Join(out, ", ")
}
