package browser

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/e1caro/torchnep/milop/browser/chromium"
	"github.com/e1caro/torchnep/milop/browser/fake"
	"github.com/e1caro/torchnep/milop/core"
)

type sites struct {
	*fake.Sites
	*httptest.Server
}

func newSites() *sites {
	s := &sites{Sites: fake.New()}
	s.Server = httptest.NewServer(s.Sites)
	return s
}

func model(t *testing.T) string {
	s := httptest.NewServer(fake.Model(func(l string) {
		if testing.Verbose() {
			t.Log(l)
		}
	}))
	t.Cleanup(s.Close)
	return s.URL
}

func flags() []string {
	l := []string{"--headless=new"}
	if os.Getuid() == 0 {
		l = append(l, "--no-sandbox") // only as root, which is how some test machines run
	}
	if os.Getenv("MILOP_VER") != "" {
		l = l[1:]
	}
	return l
}

func node(t *testing.T, web *sites, ollama string) *core.Node {
	t.Helper()
	if !chromium.Can() {
		t.Skip("no browser here")
	}
	dir := t.TempDir()
	n, err := core.Open(core.Options{Dir: filepath.Join(dir, "datos"), Key: []byte("01234567890123456789012345678901"), Name: "Torre", Kind: "pc", AlexaPort: -1, Quiet: true, Ollama: ollama, Finder: web.URL + "/?busca=",
		Platform: core.Platform{Browser: func(ctx context.Context) (core.Browser, error) {
			w, err := chromium.Start(ctx, filepath.Join(dir, "perfil"), flags()...)
			if err != nil {
				return nil, err
			}
			return &Window{w}, nil
		}}})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { n.CloseWindow(); n.Close() })
	_, _ = n.S.Put("settings", "me", core.Doc{"name": "Marina", "full": "Marina Soler Paz", "tel": "600111222", "mail": "marina@example.org", "street": "Calle Betis 12", "cp": "41010", "city": "Sevilla"})
	n.EngineChanged()
	if n.S.Get("devices", n.ID).Str("model") == "" {
		t.Fatal("no model")
	}
	return n
}

func start(t *testing.T, n *core.Node, what string) string {
	t.Helper()
	r, err := n.Errand(context.Background(), what, "", "", false)
	if err != nil {
		t.Fatal(err)
	}
	return r.Props[0]
}

// until waits for the errand to be in one of the given states.
func until(t *testing.T, n *core.Node, id string, limit time.Duration, states ...string) core.Doc {
	t.Helper()
	last := ""
	for end := time.Now().Add(limit); time.Now().Before(end); time.Sleep(60 * time.Millisecond) {
		d := n.S.Get("props", id)
		if s := fmt.Sprint(d["steps"], d.Str("detail")); s != last && testing.Verbose() {
			last = s
			t.Log(d.Str("state"), d["steps"], d.Str("site"), "<"+d.Str("act")+">", d.Str("detail"))
		}
		for _, s := range states {
			if d.Str("state") == s {
				return d
			}
		}
		switch d.Str("state") {
		case "hecho", "error", "cancelado":
			t.Fatalf("it ended as %q: %s", d.Str("state"), d.Str("result"))
		}
	}
	t.Fatalf("still %v", n.S.Get("props", id))
	return nil
}

func signIn(t *testing.T, n *core.Node) {
	t.Helper()
	w := n.TheWindow().(*Window)
	if _, err := w.Run(context.Background(), `document.querySelector("[name=u]").value="marina@example.org";document.querySelector("#clave").value="secreto";document.querySelector("main,body").querySelector("form[action='/entra'] button").click()`); err != nil {
		t.Fatal(err)
	}
}

func TestBuying(t *testing.T) {
	web := newSites()
	defer web.Close()
	n := node(t, web, model(t))
	id := start(t, n, "compra una cafetera italiana de 6 tazas")
	d := until(t, n, id, 40*time.Second, "tuya")
	if v, err := n.TheWindow().Look(context.Background()); err != nil || !strings.Contains(v.Secret, "contraseña") || strings.Contains(v.Text, "«Contraseña»") {
		t.Fatalf("the password is within reach of the model: %+v %v", v, err)
	}
	signIn(t, n) // the person does it in the window, and says nothing: it is noticed
	d = until(t, n, id, 40*time.Second, "pendiente")
	if d.Str("total") != "24,94 €" || d.Str("button") != "Realizar pedido" || !strings.Contains(d.Str("ask"), "¿Pago 24,94 € en 127.0.0.1?") || !strings.HasPrefix(d.Str("shot"), "data:image/jpeg;base64,") || !strings.Contains(d.Str("summary"), "Visa acabada en 1234") {
		t.Fatalf("what the person is asked: %v", d)
	}
	time.Sleep(1500 * time.Millisecond)
	if len(web.Orders()) != 0 {
		t.Fatal("bought without a yes")
	}
	if _, err := n.Confirm(context.Background(), id, true, nil); err != nil {
		t.Fatal(err)
	}
	d = until(t, n, id, 30*time.Second, "hecho")
	if len(web.Orders()) != 1 || web.Orders()[0] != "map[2:1] false 24,94 €" {
		t.Fatalf("orders: %v", web.Orders())
	}
	if l := n.S.List("money", nil); len(l) != 1 || l[0].Num("amount") != 24.94 {
		t.Fatalf("the spending: %v", l)
	}
	if d.Str("shot") != "" {
		t.Fatal("the picture stays behind")
	}

	// And with a no, nothing.
	id = start(t, n, "compra una cafetera italiana de 6 tazas")
	until(t, n, id, 40*time.Second, "pendiente")
	if _, err := n.Confirm(context.Background(), id, false, nil); err != nil {
		t.Fatal(err)
	}
	if d = until(t, n, id, 20*time.Second, "hecho"); len(web.Orders()) != 1 || !strings.Contains(d.Str("result"), "No he confirmado nada") {
		t.Fatalf("after a no: %v %v", web.Orders(), d)
	}
}

func TestBooking(t *testing.T) {
	web := newSites()
	defer web.Close()
	day := time.Now().AddDate(0, 0, 3).Format("2006-01-02")
	n := node(t, web, model(t))
	id := start(t, n, "reserva mesa para 4 en Casa Lola dentro de 3 días a las 21:30")
	if d := until(t, n, id, 60*time.Second, "pregunta"); !strings.Contains(d.Str("ask"), "22:15") {
		t.Fatalf("the question: %v", d)
	}
	if _, err := n.Ask(context.Background(), "a las 9", false); err != nil { // the next thing said is the answer
		t.Fatal(err)
	}
	d := until(t, n, id, 60*time.Second, "pendiente")
	if !strings.Contains(d.Str("ask"), "¿Hago la reserva") || len(web.Bookings()) != 0 {
		t.Fatalf("what the person is asked: %v, bookings %v", d, web.Bookings())
	}
	if f := fmt.Sprint(d["form"]); !strings.Contains(f, "21:00") || strings.Contains(d.Str("warn"), "21:30") {
		t.Fatalf("the hour agreed on is told: %s, %q", f, d.Str("warn"))
	}
	if _, err := n.AnswerErrand(context.Background(), id, "yes", ""); err != nil {
		t.Fatal(err)
	}
	until(t, n, id, 5*time.Second, "haciendo")
	// The page itself has a question, with a condition: the person hears it before it is agreed to.
	if d = until(t, n, id, 30*time.Second, "pendiente"); !strings.Contains(d.Str("warn"), "10 € por persona") || len(web.Bookings()) != 0 {
		t.Fatalf("what the page warned of: %v %v", d, web.Bookings())
	}
	if r, err := n.Ask(context.Background(), "sí, adelante", false); err != nil || r.Str("text") != "Sigo con ello." {
		t.Fatalf("a yes in the conversation: %v %v", r, err)
	}
	d = until(t, n, id, 30*time.Second, "hecho")
	if want := day + " 21:00 4 personas / Marina Soler Paz / 600111222 / marina@example.org"; len(web.Bookings()) != 1 || web.Bookings()[0] != want {
		t.Fatalf("bookings: %q", web.Bookings())
	}
	if l := n.EventsOn(day); len(l) != 1 || !strings.Contains(d.Str("result"), "agenda") {
		t.Fatalf("the diary: %v, %v", l, d)
	}
}

// TestRealModel does both errands with a model of verdad, when there is one: MILOP_OLLAMA=http://127.0.0.1:11434.
func TestRealModel(t *testing.T) {
	at := os.Getenv("MILOP_OLLAMA")
	if at == "" {
		t.Skip("without MILOP_OLLAMA")
	}
	for _, what := range []string{"cómprame una cafetera italiana de 6 tazas, la que mejor valorada esté", "reserva mesa en Casa Lola para 4 personas dentro de 3 días a las 9 de la noche"} {
		t.Run(strings.Fields(what)[0], func(t *testing.T) {
			web := newSites()
			defer web.Close()
			n := node(t, web, at)
			id, from := start(t, n, what), time.Now()
			for {
				d := until(t, n, id, 20*time.Minute, "tuya", "pendiente", "pregunta", "hecho")
				t.Log("=>", d.Str("state"), d.Str("ask"), d.Str("summary"), d.Str("total"), d.Str("result"))
				switch d.Str("state") {
				case "hecho":
					t.Log(time.Since(from).Round(time.Second), d["steps"], web.Orders(), web.Bookings())
					if len(web.Orders())+len(web.Bookings()) != 1 {
						t.Error("not done as asked")
					}
					return
				case "tuya":
					signIn(t, n)
				case "pregunta":
					_, _ = n.AnswerErrand(context.Background(), id, "answer", "lo que tú veas")
				case "pendiente":
					_, _ = n.AnswerErrand(context.Background(), id, "yes", "")
				}
				for d.Str("state") == n.S.Get("props", id).Str("state") {
					time.Sleep(100 * time.Millisecond)
				}
			}
		})
	}
}

// A small model makes up addresses, repeats itself and says "abrir" for a link it has in front of it. None of that may
// leave the errand going round in circles.
func TestClumsyModel(t *testing.T) {
	web := newSites()
	defer web.Close()
	good := fake.Model(func(string) {})
	var did []string
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		r.Body = io.NopCloser(bytes.NewReader(raw))
		all := string(raw)
		if r.URL.Path != "/api/chat" || !strings.Contains(all, "Título: Resultados de") {
			good.ServeHTTP(w, r)
			return
		}
		act, n, text := "abrir", 2, "Casa Lola"
		switch at := strings.Index(all, `"enum"`); {
		case at < 0:
		case strings.Contains(all[at:], `"abrir"`):
			n, text = 0, "https://www.casalola.invalid/"
		case strings.Contains(all[at:], `"buscar_en_internet"`):
			act, n, text = "buscar_en_internet", 0, "Casa Lola"
		}
		did = append(did, act)
		in, _ := json.Marshal(map[string]any{"veo": "veo la lista", "accion": act, "n": n, "texto": text})
		_ = json.NewEncoder(w).Encode(map[string]any{"message": map[string]any{"role": "assistant", "content": string(in)}, "done": true})
	}))
	defer s.Close()
	n := node(t, web, s.URL)
	id := start(t, n, "reserva mesa para 4 en Casa Lola dentro de 3 días a las 21:30")
	until(t, n, id, 90*time.Second, "pregunta") // it got into the restaurant
	if len(did) > 7 {
		t.Errorf("it took %d steps to go in: %q", len(did), did)
	}
	t.Log(did)
}

// Another kind of clumsy: it says it is done when it is not, makes up the details of the person and presses the last
// button with half of the form empty.
func TestLyingModel(t *testing.T) {
	web := newSites()
	defer web.Close()
	good := fake.Model(func(string) {})
	said := false
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		r.Body = io.NopCloser(bytes.NewReader(raw))
		var in struct{ Messages []struct{ Content string } }
		_ = json.Unmarshal(raw, &in)
		page := ""
		if len(in.Messages) > 0 {
			_, page, _ = strings.Cut(in.Messages[len(in.Messages)-1].Content, "La página que ves")
		}
		find := func(what string) (n int) {
			if at := regexp.MustCompile(`\[(\d+)\] ` + what).FindStringSubmatch(page); at != nil {
				_, _ = fmt.Sscan(at[1], &n)
			}
			return n
		}
		act, n, text := "", 0, ""
		switch {
		case r.URL.Path != "/api/chat" || !strings.Contains(page, "Título: Reserva | Casa Lola"):
		case !said:
			said, act, text = true, "terminar", "Ya he reservado la mesa para 4."
		case find("campo «Teléfono» \\(vacío") > 0:
			act, n, text = "escribir", find("campo «Teléfono»"), "+34 600 000 000"
		case find("botón «Confirmar reserva»") > 0:
			act, n, text = "pulsar", find("botón «Confirmar reserva»"), "Mesa para 7 a las 21:00 por 99 euros"
		}
		if act == "" {
			good.ServeHTTP(w, r)
			return
		}
		out, _ := json.Marshal(map[string]any{"veo": "ya casi", "accion": act, "n": n, "texto": text})
		_ = json.NewEncoder(w).Encode(map[string]any{"message": map[string]any{"role": "assistant", "content": string(out)}, "done": true})
	}))
	defer s.Close()
	n := node(t, web, s.URL)
	_, _ = n.S.Put("settings", "me", core.Doc{"tel": ""})
	id := start(t, n, "reserva mesa para 4 en Casa Lola dentro de 3 días a las 21:00")
	d := until(t, n, id, 60*time.Second, "pregunta")
	if d.Str("ask") != "¿Qué pongo en «Teléfono»?" {
		t.Fatalf("a telephone nobody has given: %v", d)
	}
	if _, err := n.AnswerErrand(context.Background(), id, "answer", "el 600 111 222"); err != nil {
		t.Fatal(err)
	}
	d = until(t, n, id, 60*time.Second, "pendiente")
	got := fmt.Sprint(d["form"])
	for _, want := range []string{"4 personas", "Marina Soler Paz", "600111222", "He leído la política"} {
		if !strings.Contains(got, want) {
			t.Errorf("what the person sees of the form lacks %q: %s", want, got)
		}
	}
	if strings.Contains(d.Str("summary"), "99") {
		t.Errorf("told what is not so: %q", d.Str("summary"))
	}
	for range 2 {
		if _, err := n.AnswerErrand(context.Background(), id, "yes", ""); err != nil {
			t.Fatal(err)
		}
		until(t, n, id, 5*time.Second, "haciendo", "hecho")
		if until(t, n, id, 40*time.Second, "pendiente", "hecho").Str("state") == "hecho" {
			break
		}
	}
	day := time.Now().AddDate(0, 0, 3).Format("2006-01-02")
	if want := day + " 21:00 4 personas / Marina Soler Paz / 600111222 / marina@example.org"; len(web.Bookings()) != 1 || web.Bookings()[0] != want {
		t.Fatalf("bookings: %q", web.Bookings())
	}
}

// deaf is a window whose page does not feel the finger, or not until later.
type deaf struct {
	Driver
	x, y float64
}

func (d *deaf) Tap(_ context.Context, x, y float64) error { d.x, d.y = x, y; return nil }

func TestPressWithoutFeeling(t *testing.T) {
	if !chromium.Can() {
		t.Skip("no browser here")
	}
	web := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, `<title>0</title><p>Cesta</p><button onclick="document.title++">Pagar</button>`)
	}))
	defer web.Close()
	ctx := context.Background()
	c, err := chromium.Start(ctx, t.TempDir(), flags()...)
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close()
	d := &deaf{Driver: c}
	w := &Window{d}
	if err := w.Open(ctx, web.URL); err != nil {
		t.Fatal(err)
	}
	times := func(want string) *core.View {
		t.Helper()
		v, err := w.Look(ctx)
		if err != nil || v.Title != want {
			t.Fatalf("pressed %v times, not %s: %v", v, want, err)
		}
		return v
	}
	n := times("0").Things[0].N
	if err := w.Press(ctx, n, ""); err != nil {
		t.Fatal(err)
	}
	times("1")
	_ = c.Tap(ctx, d.x, d.y) // the finger arrives now
	times("1")
	w.Driver = c // and from then on the page feels it
	if err := w.Press(ctx, times("1").Things[0].N, ""); err != nil {
		t.Fatal(err)
	}
	times("2")
	_ = c.Tap(ctx, d.x, d.y) // the person, on their own
	times("3")
}
