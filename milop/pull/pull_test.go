package pull

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func init() { pause = func(int) time.Duration { return time.Millisecond } }

func sum(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }

// packed is a package with a library, a link to it, a link to somewhere else and something that is not wanted.
func packed(text string) []byte {
	var b bytes.Buffer
	z := gzip.NewWriter(&b)
	w := tar.NewWriter(z)
	for _, f := range []struct{ name, text, link string }{{"x/libuno.so.1.2", text, ""}, {"x/libuno.so.1", "", "libuno.so.1.2"}, {"x/libmala.so", "", "../../../etc/passwd"}, {"x/leeme", "nada", ""}} {
		h := &tar.Header{Name: f.name, Size: int64(len(f.text)), Mode: 0o755, Typeflag: tar.TypeReg}
		if f.link != "" {
			h.Typeflag, h.Linkname = tar.TypeSymlink, f.link
		}
		_ = w.WriteHeader(h)
		_, _ = w.Write([]byte(f.text))
	}
	_, _ = w.Close(), z.Close()
	return b.Bytes()
}

func libs(n string) string {
	if n = filepath.Base(n); strings.Contains(n, ".so") {
		return n
	}
	return ""
}

// site is a place to download from that does with each request what the test wants, and after that behaves.
func site(t *testing.T, b []byte, odd ...http.HandlerFunc) (string, *atomic.Int32) {
	var n atomic.Int32
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if k := int(n.Add(1)) - 1; k < len(odd) {
			odd[k](w, r)
			return
		}
		http.ServeContent(w, r, "x.tar.gz", time.Time{}, bytes.NewReader(b))
	}))
	t.Cleanup(s.Close)
	return s.URL + "/x.tar.gz", &n
}

func fetch(dir string, p ...Part) (said []Progress, err error) {
	ctx, stop := context.WithTimeout(context.Background(), 20*time.Second)
	defer stop()
	err = Fetch(ctx, dir, p, nil, func(x Progress) { said = append(said, x) })
	return said, err
}

func TestFetch(t *testing.T) {
	b := packed("una biblioteca")
	url, _ := site(t, b)
	dir := t.TempDir()
	p := New("Algo", url, sum(b), int64(len(b)), "algo", libs)
	if p.Left(dir) != p.Size || p.Begun(dir) {
		t.Error("before beginning")
	}
	if _, err := fetch(dir, p); err != nil || !p.Have(dir) || p.Left(dir) != 0 {
		t.Fatal(err)
	}
	if raw, err := os.ReadFile(filepath.Join(dir, "algo", "libuno.so.1")); err != nil || string(raw) != "una biblioteca" {
		t.Errorf("%q %v", raw, err)
	}
	for _, no := range []string{"algo/leeme", "algo/libmala.so", "algo.baja"} {
		if _, err := os.Lstat(filepath.Join(dir, no)); err == nil {
			t.Errorf("%s should not be there", no)
		}
	}
	q := p
	if q.Sum = strings.Repeat("0", 64); q.Have(dir) {
		t.Error("another version is taken for this one")
	}
	if q.Was = []string{p.Sum}; !q.Have(dir) {
		t.Error("the version before is good too")
	}
	if err := p.Drop(dir); err != nil || p.Have(dir) {
		t.Error("it is still there")
	}
}

// A connection that breaks all the time, and answers that are not the file, only make it slower.
func TestBadConnection(t *testing.T) {
	b := packed(strings.Repeat("una biblioteca muy larga ", 200))
	piece := len(b) / 12
	var odd []http.HandlerFunc
	for k := range 11 { // eleven cuts: each one brings a bit
		odd = append(odd, func(w http.ResponseWriter, r *http.Request) {
			if got := r.Header.Get("Range"); k > 0 && got != fmt.Sprintf("bytes=%d-", k*piece) {
				t.Errorf("it asks for %q", got)
			}
			w.Header().Set("Content-Length", fmt.Sprint(len(b)-k*piece))
			if k > 0 {
				w.Header().Set("Content-Range", fmt.Sprintf("bytes %d-%d/%d", k*piece, len(b)-1, len(b)))
				w.WriteHeader(206)
			}
			_, _ = w.Write(b[k*piece : (k+1)*piece])
		})
	}
	hotel := func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte("<h1>Bienvenido a la wifi del hotel</h1>"))
	}
	odd = append(odd, hotel, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(503) }, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Range", fmt.Sprintf("bytes 0-%d/%d", len(b)-1, len(b))) // not from where it was asked
		w.WriteHeader(206)
		_, _ = w.Write(b)
	})
	url, n := site(t, b, odd...)
	dir := t.TempDir()
	said, err := fetch(dir, New("Algo", url, sum(b), int64(len(b)), "algo", libs))
	if err != nil || int(n.Load()) != len(odd)+1 {
		t.Fatalf("%v, after %d requests", err, n.Load())
	}
	all := fmt.Sprint(said)
	for _, want := range []string{"Se ha cortado la conexión. Sigo en cuanto se pueda.", "¿falta entrar en la wifi? Sigo", "contesta 503"} {
		if !strings.Contains(all, want) {
			t.Errorf("it does not say %q: %s", want, all)
		}
	}
	for k := 1; k < len(said); k++ {
		if said[k].Got < said[k-1].Got {
			t.Errorf("it goes back: %v", said[k-1:k+1])
		}
	}
}

// What is there is not what it was: it says so at once, without bringing it, and looks elsewhere.
func TestChanged(t *testing.T) {
	b, other := packed("una biblioteca"), packed("otra cosa bien distinta, y más larga")
	was, n := site(t, other)
	p := New("Algo", was, sum(b), int64(len(b)), "algo", libs)
	dir := t.TempDir()
	if _, err := fetch(dir, p); !errors.Is(err, errChanged) || n.Load() != 1 {
		t.Errorf("%v, after %d requests", err, n.Load())
	}
	// The same size and something else inside: only the hash tells.
	p.Size = int64(len(other))
	if _, err := fetch(dir, p); !errors.Is(err, errChanged) || p.Have(dir) || p.Begun(dir) {
		t.Errorf("%v: something else was taken for good", err)
	}
	// From another place, file by file.
	one, two := []byte("uno"), []byte("dos dos")
	u1, _ := site(t, one, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(500) })
	u2, _ := site(t, two)
	p = p.Or(Folder(New("", u1, sum(one), 3, "uno.txt", nil), New("", u2, sum(two), 7, "dos.txt", nil)))
	said, err := fetch(dir, p)
	if err != nil || !p.Have(dir) {
		t.Fatal(err)
	}
	if last := said[len(said)-1]; last.Total != 10 {
		t.Errorf("the total is not the one of that place: %v", last)
	}
	raw, _ := os.ReadFile(filepath.Join(dir, "algo", "dos.txt"))
	if l, _ := os.ReadDir(filepath.Join(dir, "algo")); string(raw) != "dos dos" || len(l) != 2 {
		t.Errorf("%q %v", raw, l)
	}
	if l, _ := os.ReadDir(dir); len(l) != 2 {
		t.Errorf("something is left over: %v", l)
	}
}

// What was half way and is not good is brought again from the beginning, once.
func TestHalfWay(t *testing.T) {
	b := packed("una biblioteca")
	url, n := site(t, b)
	p := New("Algo", url, sum(b), int64(len(b)), "algo", libs)
	dir := t.TempDir()
	_ = os.WriteFile(filepath.Join(dir, "algo.baja"), []byte("<html>otra página</html>"), 0o600)
	if left := p.Left(dir); left != p.Size-25 || !p.Begun(dir) {
		t.Errorf("left %d of %d", left, p.Size)
	}
	if _, err := fetch(dir, p); err != nil || n.Load() != 2 {
		t.Errorf("%v, after %d requests", err, n.Load())
	}
}

func TestStopAndGoOn(t *testing.T) {
	b := packed(strings.Repeat("larga ", 100))
	open := make(chan struct{})
	url, _ := site(t, b, func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Length", fmt.Sprint(len(b)))
		_, _ = w.Write(b[:50])
		w.(http.Flusher).Flush()
		close(open)
		<-r.Context().Done()
	})
	p := New("Algo", url, sum(b), int64(len(b)), "algo", libs)
	dir := t.TempDir()
	ctx, stop := context.WithCancel(context.Background())
	go func() { <-open; time.Sleep(100 * time.Millisecond); stop() }()
	if err := Fetch(ctx, dir, []Part{p}, nil, func(Progress) {}); !errors.Is(err, ErrStopped) || p.Left(dir) != p.Size-50 {
		t.Fatalf("%v, left %d of %d", err, p.Left(dir), p.Size)
	}
	// With the network paid by the byte it waits, and then goes on from where it was.
	waits, said := 3, ""
	hold := func() string { waits--; return map[bool]string{true: "Espero a la wifi."}[waits > 0] }
	if err := Fetch(context.Background(), dir, []Part{p}, hold, func(x Progress) { said += x.Doing }); err != nil || !p.Have(dir) || !strings.Contains(said, "Espero a la wifi.") {
		t.Errorf("%v %q", err, said)
	}
}

func TestNoRoom(t *testing.T) {
	p := New("Algo", "http://127.0.0.1:1/x", "", 1<<60, "algo", nil)
	if _, err := fetch(t.TempDir(), p); err == nil || !strings.Contains(err.Error(), "no cabe") {
		t.Errorf("%v", err)
	}
}
