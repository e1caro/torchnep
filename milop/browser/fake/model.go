package fake

import (
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// move is one step the stand-in takes when it sees something in what it is given.
type move struct{ sees, do, on, text string }

var moves = []move{
	// Buying a coffee maker.
	{"Pedido 40771 confirmado", "terminar", "", "Comprada la cafetera italiana de 6 tazas. Llega el sábado."},
	{"Revisa tu pedido", "pulsar", "botón «Realizar pedido»", "Una cafetera italiana de aluminio de 6 tazas, para calle Betis 12, con la Visa acabada en 1234"},
	{"Identifícate para seguir", "turno_usuario", "", "Entra en tu cuenta de CasaTodo"},
	{"Seguro de 2 años por", "pulsar", "botón «No, gracias»", ""},
	{"Tu cesta\n", "pulsar", "botón «Tramitar pedido»", ""},
	{"Envío 4,99 €. Recíbelo", "pulsar", "botón «Añadir a la cesta»", ""},
	{"Productos\n", "pulsar", "enlace «Cafetera italiana de aluminio", ""},
	// Booking a table.
	{"Localizador LOLA-77", "terminar", "", "Mesa reservada en Casa Lola para 4, a las 21:00."},
	{"«He leído la política de privacidad» \\(marcada\\)", "pulsar", "botón «Confirmar reserva»", "Mesa para 4 a las 21:00, a nombre de Marina Soler"},
	{"campo «Correo electrónico» = ", "pulsar", "casilla «He leído", ""},
	{"campo «Teléfono» = ", "escribir", "campo «Correo electrónico»", "{correo}"},
	{"campo «Nombre» = ", "escribir", "campo «Teléfono»", "{telefono}"},
	{"campo «Nombre» \\(vacío\\)", "escribir", "campo «Nombre»", "{nombre_completo}"},
	{"contestó: «a las 9»", "pulsar", "botón «21:00»", ""},
	{"Horas libres", "preguntar", "", "a las 21:30 no hay mesa. ¿A las 21:00 o a las 22:15?"},
	{"La página dijo: «Elige un día»", "escribir", "campo «Día» \\(vacío\\)", "DIA"},
	{"= \"4 personas\"", "pulsar", "botón «Ver horas»", ""},
	{"Reserva tu mesa\n", "elegir", "lista «Personas»", "4"},
	{"Cocina andaluza en Triana", "pulsar", "enlace «Reservar»", ""},
	{"Encargo del usuario: [^\n]*Lola.*Resultados de", "pulsar", "enlace «Casa Lola", ""},
	{"Resultados de", "pulsar", "enlace «CasaTodo", ""},
}

// Model answers like Ollama. Each step is the first of the moves whose text is in what it is given and whose thing is
// in the page.
func Model(log func(string)) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/tags", func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"models":[{"name":"prueba:1b","size":1000}]}`))
	})
	mux.HandleFunc("/api/chat", func(w http.ResponseWriter, r *http.Request) {
		var in struct {
			Messages []struct{ Content string }
			Format   any
		}
		_ = json.NewDecoder(r.Body).Decode(&in)
		answer := func(text string) {
			_ = json.NewEncoder(w).Encode(map[string]any{"message": map[string]any{"role": "assistant", "content": text}, "done": true})
		}
		all := ""
		if len(in.Messages) > 0 {
			all = in.Messages[len(in.Messages)-1].Content
		}
		at := strings.Index(all, "La página que ves")
		if in.Format == nil || at < 0 {
			answer("Solo sé hacer encargos.")
			return
		}
		page := all[at:]
		s := map[string]any{"veo": "nada", "accion": "no_puedo", "n": 0, "texto": "no sé seguir: " + page}
		for _, m := range moves {
			if !regexp.MustCompile(`(?s)` + m.sees).MatchString(all) {
				continue
			}
			n := 0
			if m.on != "" {
				at := regexp.MustCompile(`\[(\d+)\] ` + m.on).FindStringSubmatch(page)
				if at == nil {
					continue
				}
				n, _ = strconv.Atoi(at[1])
			}
			text := m.text
			if text == "DIA" {
				text = time.Now().AddDate(0, 0, 3).Format("2006-01-02")
			}
			s = map[string]any{"veo": "estoy en ello", "accion": m.do, "n": n, "texto": text}
			break
		}
		log(fmt.Sprint(s["accion"], " ", s["n"], " ", s["texto"]))
		raw, _ := json.Marshal(s)
		answer(string(raw))
	})
	return mux
}
