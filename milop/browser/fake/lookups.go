package fake

import (
	"encoding/json"
	"net/http"
	"strings"
)

type doc = map[string]any

// Lookups are the places Milop looks things up in, with a little of what each one answers: a page of results, an
// article, the encyclopaedia, the headlines, the rates of the day and the map of a neighbourhood of Seville.
func Lookups() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/fuera/html/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=UTF-8")
		_, _ = w.Write([]byte(`<div class="result result--ad"><a class="result__a" href="https://duckduckgo.com/y.js?ad_domain=x">Anuncio</a><a class="result__snippet">Compra</a></div>
<div class="result"><h2><a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=http%3A%2F%2F` + r.Host + `%2Ffuera%2Fvino&amp;rut=1">Quitar manchas de <b>vino</b></a></h2><a class="result__snippet" href="x">Sal y agua fría, <b>cuanto antes</b>.</a></div>
<div class="result"><a class="result__a" href="https://otra.example/">Otra</a><a class="result__snippet">Más</a></div>`))
	})
	mux.HandleFunc("/fuera/vino", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=ISO-8859-1")
		_, _ = w.Write([]byte("<html><head><title>Vino</title><style>p{}</style></head><body><nav>Inicio Tienda</nav><div class='cookie-banner cookies'>Aceptar</div><main><h1>C\xf3mo quitarlo</h1><p>Echa <b>sal</b> y agua fr\xeda. " + strings.Repeat("Frota con cuidado. ", 30) + "</p><ul><li>Uno<li>Dos</ul></main><footer>Aviso legal</footer></body></html>"))
	})
	mux.HandleFunc("/fuera/w/api.php", func(w http.ResponseWriter, r *http.Request) {
		if !strings.Contains(r.Header.Get("User-Agent"), "Milop") {
			w.WriteHeader(403)
		}
		_, _ = w.Write([]byte(`{"query":{"pages":[{"index":2,"title":"Otro","extract":"No"},{"index":1,"title":"Marie Curie","fullurl":"https://es.wikipedia.org/wiki/Marie_Curie","extract":"Maria Salomea Skłodowska-Curie fue una física y química."}]}}`))
	})
	mux.HandleFunc("/fuera/rss", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/xml")
		_, _ = w.Write([]byte(`<?xml version="1.0" encoding="UTF-8"?><rss><channel><title>x</title><item><title>Llega el frío - El Diario</title><link>https://news.example/1</link><pubDate>Thu, 24 Dec 2026 08:15:00 GMT</pubDate><source url="https://d.example">El Diario</source></item></channel></rss>`))
	})
	mux.HandleFunc("/fuera/ecb", func(w http.ResponseWriter, _ *http.Request) {
		s := `<Cube time='2026-12-23'><Cube currency='USD' rate='1.2500'/><Cube currency='GBP' rate='0.8000'/>`
		for _, c := range []string{"JPY", "CHF", "CNY", "MXN", "SEK", "NOK", "DKK", "PLN", "BRL", "TRY"} {
			s += `<Cube currency='` + c + `' rate='2'/>`
		}
		_, _ = w.Write([]byte(s + "</Cube>"))
	})
	mux.HandleFunc("/fuera/search", func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		var l []doc
		switch {
		case q.Get("q") == "[amenity=pharmacy]" && q.Get("bounded") == "1":
			l = []doc{
				{"name": "Farmacia Lejos", "lat": "37.4200", "lon": "-5.9900", "extratags": doc{"opening_hours": "24/7"}, "address": doc{"road": "Calle Larga", "city": "Sevilla"}},
				{"name": "", "lat": "37.3895", "lon": "-5.9900", "display_name": "Farmacia Sol, Calle Sol", "extratags": doc{"opening_hours": "Mo-Fr 09:30-14:00,17:00-20:30; Sa 10:00-14:00", "phone": "+34 954 000 111"}, "address": doc{"road": "Calle Sol", "house_number": "3", "city": "Sevilla"}},
				{"name": "Farmacia Luna", "lat": "37.3890", "lon": "-5.9900", "extratags": doc{"opening_hours": "Mo-Fr 17:00-20:30"}, "address": doc{"road": "Calle Luna"}}}
		case strings.HasPrefix(strings.ToLower(q.Get("q")), "casa lola"):
			l = []doc{{"name": "Casa Lola", "lat": "37.39", "lon": "-5.99", "extratags": doc{"phone": "+34 954 123 456; +34 600", "website": "https://casalola.example", "opening_hours": "Tu-Su 13:00-16:00,20:30-00:30"}, "address": doc{"road": "Calle Mayor", "city": "Sevilla"}}}
		}
		raw, _ := json.Marshal(l)
		_, _ = w.Write(raw)
	})
	mux.HandleFunc("/fuera/v1/search", func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"results":[{"name":"Tokio","country":"Japón","latitude":35.7,"longitude":139.7,"timezone":"Asia/Tokyo"}]}`))
	})
	return mux
}
