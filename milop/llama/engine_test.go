package llama

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/pull"
)

// This same test program stands in for llama-server.
func TestMain(m *testing.M) {
	if mode := os.Getenv("HACE_DE_MOTOR"); mode != "" {
		if mode == "falla" {
			_, _ = os.Stderr.WriteString("llama_model_load: failed to allocate buffer\n")
			os.Exit(1)
		}
		at := ""
		for i, a := range os.Args {
			if a == "--port" {
				at = "127.0.0.1:" + os.Args[i+1]
			}
		}
		began := time.Now()
		http.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
			if time.Since(began) < 300*time.Millisecond {
				w.WriteHeader(503)
			}
		})
		http.HandleFunc("/slots", func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, `[{"is_processing":false}]`) })
		http.HandleFunc("/v1/chat/completions", func(w http.ResponseWriter, r *http.Request) {
			if r.Header.Get("Authorization") != "Bearer "+os.Getenv("LLAMA_API_KEY") {
				w.WriteHeader(401)
				return
			}
			var in struct {
				Messages []struct{ Content any }
				Tools    []any
			}
			_ = json.NewDecoder(r.Body).Decode(&in)
			for _, x := range []string{"Claro: ", "dos palabras."} {
				raw, _ := json.Marshal(core.Doc{"choices": []core.Doc{{"delta": core.Doc{"content": x}}}})
				_, _ = io.WriteString(w, "data: "+string(raw)+"\n\n")
			}
			_, _ = io.WriteString(w, "data: [DONE]\n\n")
		})
		_ = http.ListenAndServe(at, nil)
		return
	}
	os.Exit(m.Run())
}

func ready(t *testing.T, mode string) *Engine {
	t.Helper()
	dir := t.TempDir()
	exe, _ := os.Executable()
	e := New(Options{Dir: dir, Program: exe, Memory: 16 << 30, Quiet: func(c *exec.Cmd) { c.Env = append(c.Env, "HACE_DE_MOTOR="+mode) }})
	k := kindOf("ligera")
	for name, text := range map[string]string{k.brain.To: "x", k.brain.To + ".bien": k.brain.Sum} {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	e.set = kept{On: true, Kind: "ligera"}
	t.Cleanup(e.Close)
	return e
}

func TestItRunsAndAnswers(t *testing.T) {
	e := ready(t, "bien")
	n, err := core.Open(core.Options{Dir: t.TempDir(), Key: []byte("01234567890123456789012345678901"), Name: "Torre", Kind: "pc", AlexaPort: -1, Quiet: true, Ollama: "http://127.0.0.1:1"})
	if err != nil {
		t.Fatal(err)
	}
	defer n.Close()
	n.SetEngine(e)
	r, err := n.Ask(context.Background(), "cuéntame algo en dos palabras", false)
	if err != nil || r.Str("text") != "Claro: dos palabras." {
		t.Errorf("it says %q %v", r.Str("text"), err)
	}
	if i := e.Info(); i.Str("state") != "en marcha" || i.Str("best") != "media" {
		t.Errorf("%v", i)
	}
	p := e.run.cmd.Process
	if err := e.Do(context.Background(), core.Doc{"do": "off"}); err != nil || e.Model() != "" {
		t.Errorf("turned off: %v, %q", err, e.Model())
	}
	time.Sleep(200 * time.Millisecond)
	if p.Signal(os.Signal(os.Interrupt)) == nil {
		t.Error("it is still running")
	}
}

func TestItGoesWhenNobodyAsks(t *testing.T) {
	e := ready(t, "bien")
	if !e.Due().IsZero() {
		t.Error("due without running")
	}
	if _, _, err := e.Open(context.Background()); err != nil {
		t.Fatal(err)
	}
	in := func() time.Duration { return time.Until(e.Due()).Round(time.Minute) }
	if e.Look(); e.run == nil || in() != 20*time.Minute {
		t.Errorf("just used, to look at in %v", in())
	}
	e.opt.Phone = true
	e.mu.Lock()
	e.used = time.Now().Add(-5 * time.Minute)
	e.mu.Unlock()
	if in() != time.Minute {
		t.Errorf("late, to look at in %v", in())
	}
	if e.Look(); !e.Due().IsZero() {
		t.Error("it is still there")
	}
}

// Closed half way, it goes on by itself the next time, and with the network paid by the byte it waits until it is told.
func TestDownloadGoesOn(t *testing.T) {
	b, slow := bytes.Repeat([]byte("modelo "), 100), true
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if slow {
			w.Header().Set("Content-Length", strconv.Itoa(len(b)))
			_, _ = w.Write(b[:200])
			w.(http.Flusher).Flush()
			<-r.Context().Done()
			return
		}
		http.ServeContent(w, r, "x.gguf", time.Time{}, bytes.NewReader(b))
	}))
	defer s.Close()
	sum := sha256.Sum256(b)
	was := Kinds
	defer func() { Kinds = was }()
	Kinds = []Kind{{ID: "chica", Name: "Chica", brain: pull.New("La IA", s.URL+"/x.gguf", hex.EncodeToString(sum[:]), int64(len(b)), "chica.gguf", nil)}}
	exe, _ := os.Executable()
	var paid atomic.Bool
	opt := Options{Dir: t.TempDir(), Program: exe, Memory: 16 << 30, Costly: paid.Load}
	until := func(e *Engine, what string, f func(core.Doc) bool) {
		t.Helper()
		for end := time.Now().Add(10 * time.Second); !f(e.Info()); time.Sleep(10 * time.Millisecond) {
			if time.Now().After(end) {
				t.Fatalf("%s: %v", what, e.Info())
			}
		}
	}
	e := New(opt)
	if err := e.Do(context.Background(), core.Doc{"do": "install", "kind": "chica"}); err != nil {
		t.Fatal(err)
	}
	until(e, "a part of it comes", func(d core.Doc) bool { return d["kinds"].([]core.Doc)[0]["left"] == int64(500) })
	e.Close()
	slow = false
	paid.Store(true)
	e = New(opt)
	defer e.Close()
	e.Resume()
	until(e, "it waits", func(d core.Doc) bool {
		p, _ := d["pull"].(core.Doc)
		return strings.Contains(p.Str("doing"), "datos móviles")
	})
	if err := e.Do(context.Background(), core.Doc{"do": "paid"}); err != nil {
		t.Fatal(err)
	}
	until(e, "it is here", func(d core.Doc) bool { return e.Model() == "Chica" && d["pull"].(core.Doc) == nil })
}

func TestItCannotStart(t *testing.T) {
	e := ready(t, "falla")
	_, _, err := e.Open(context.Background())
	if err == nil || !strings.Contains(err.Error(), "no queda memoria") {
		t.Errorf("%v", err)
	}
	if e.Info().Str("error") == "" || e.run != nil {
		t.Error("it does not tell")
	}
}

func TestSuits(t *testing.T) {
	for _, c := range []struct {
		card, memory float64
		want         string
	}{{12, 32, "grande"}, {8, 16, "grande"}, {6, 16, "media"}, {0, 16, "media"}, {0, 7.6, "ligera"}, {0, 3.7, ""}, {2, 8, "ligera"}} {
		if got := Suits(c.card*(1<<30), c.memory*(1<<30)); got != c.want {
			t.Errorf("%v GB and %v GB: %q, want %q", c.card, c.memory, got, c.want)
		}
	}
}

// TestForReal downloads the engine and a model and talks with it: MILOP_PRUEBA_IA=1 for the smallest, or the kind. What
// the smallest says is not looked at: it is there to see that it all runs.
func TestForReal(t *testing.T) {
	if os.Getenv("MILOP_PRUEBA_IA") == "" {
		t.Skip("without MILOP_PRUEBA_IA")
	}
	kind := os.Getenv("MILOP_PRUEBA_IA")
	if kind == "1" {
		kind = tiny.ID
	}
	e := New(Options{Dir: t.TempDir(), Memory: 16 << 30})
	defer e.Close()
	if err := e.Do(context.Background(), core.Doc{"do": "install", "kind": kind, "eyes": true}); err != nil {
		t.Fatal(err)
	}
	for end := time.Now().Add(15 * time.Minute); e.Model() == ""; time.Sleep(time.Second) {
		if p, _ := e.Info()["pull"].(core.Doc); p.Str("error") != "" || time.Now().After(end) {
			t.Fatalf("the download: %v", p)
		}
	}
	n, err := core.Open(core.Options{Dir: t.TempDir(), Key: []byte("01234567890123456789012345678901"), Name: "Torre", Kind: "pc", AlexaPort: -1, Quiet: true, Ollama: "http://127.0.0.1:1"})
	if err != nil {
		t.Fatal(err)
	}
	defer n.Close()
	n.SetEngine(e)
	pic, err := os.ReadFile("testdata/tique.jpg")
	if err != nil {
		t.Fatal(err)
	}
	b64 := base64.StdEncoding.EncodeToString
	ticket := []any{map[string]any{"name": "tique.jpg", "images": []any{b64(pic)}}}
	deal := []any{map[string]any{"name": "contrato.txt", "data": b64([]byte("CONTRATO DE ALQUILER\n\nPrimera. La renta es de 735 euros al mes, que se pagan del 1 al 5.\nSegunda. El contrato dura hasta el 30 de junio de 2028.\nTercera. Para irse antes hay que avisar con dos meses.\n"))}}
	for _, c := range []struct {
		q     string
		files []any
		want  string
	}{
		{"Hola, ¿qué eres?", nil, "Milop"},
		{"Escribe una frase corta para felicitar la Navidad a mi tía.", nil, ""},
		{"¿Cuánto es el total?", ticket, "8,50"},
		{"¿Cuánto pago al mes y con cuánto tiempo tengo que avisar si me voy?", deal, "735"},
		{"Tengo que llevar el coche al taller el martes que viene a las diez, no dejes que se me pase", nil, ""},
	} {
		began := time.Now()
		r, err := n.AskWith(context.Background(), c.q, c.files, false)
		if err != nil || r.Str("text") == "" {
			t.Fatalf("%s: %v %v %v", c.q, r, err, e.Info())
		}
		t.Logf("%s (%.1f s)\n%s", c.q, time.Since(began).Seconds(), r.Str("text"))
		if kind != tiny.ID && !strings.Contains(strings.ReplaceAll(r.Str("text"), "8.50", "8,50"), c.want) {
			t.Errorf("without %q", c.want)
		}
	}
	if l := append(n.S.List("tasks", nil), n.S.List("events", nil)...); kind != tiny.ID && len(l) != 1 {
		t.Errorf("what it was asked to note: %v", l)
	} else {
		t.Log(l)
	}
}
