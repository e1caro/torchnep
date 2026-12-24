package voice

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"testing"
	"time"

	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/pull"
)

// Closed half way, as when it is updated, it goes on by itself the next time. Told to stop, it does not.
func TestDownloadGoesOn(t *testing.T) {
	if !can() {
		t.Skip("there is no voice here")
	}
	var b bytes.Buffer
	z := gzip.NewWriter(&b)
	w := tar.NewWriter(z)
	_ = w.WriteHeader(&tar.Header{Name: "x/tokens.txt", Size: 4, Mode: 0o644, Typeflag: tar.TypeReg})
	_, _ = w.Write([]byte("hola"))
	_, _ = w.Close(), z.Close()
	slow := true
	s := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		if slow {
			rw.Header().Set("Content-Length", "0")
			if r.Header.Get("Range") == "" {
				rw.Header().Set("Content-Length", strconv.Itoa(b.Len()))
				_, _ = rw.Write(b.Bytes()[:20])
				rw.(http.Flusher).Flush()
			}
			<-r.Context().Done()
			return
		}
		http.ServeContent(rw, r, "x.gz", time.Time{}, bytes.NewReader(b.Bytes()))
	}))
	defer s.Close()
	sum := sha256.Sum256(b.Bytes())
	wasEars, wasCommon := ears, common
	defer func() { ears, common = wasEars, wasCommon }()
	common = func() []pull.Part { return nil }
	ears = map[string]pull.Part{
		"buena":  pull.New("Oído", s.URL+"/x.gz", hex.EncodeToString(sum[:]), int64(b.Len()), "buena", pull.Only("tokens.txt")),
		"ligera": pull.New("Oído", s.URL+"/y.gz", hex.EncodeToString(sum[:]), int64(b.Len()), "ligera", pull.Only("tokens.txt")),
	}
	n, err := core.Open(core.Options{Dir: t.TempDir(), Key: []byte("01234567890123456789012345678901"), Name: "Torre", Kind: "pc", AlexaPort: -1, Quiet: true, Ollama: "http://127.0.0.1:1"})
	if err != nil {
		t.Fatal(err)
	}
	defer n.Close()
	dir := filepath.Join(t.TempDir(), "voz")
	exe, _ := os.Executable()
	open := func() *Box {
		return New(dir, 32e9, n, func() *exec.Cmd { return exec.Command(exe, "-test.list=^$") }, func() {})
	}
	until := func(what string, f func(core.Doc) bool) {
		t.Helper()
		for end := time.Now().Add(10 * time.Second); ; time.Sleep(10 * time.Millisecond) {
			b := box.Info()
			if f(b) {
				return
			}
			if time.Now().After(end) {
				t.Fatalf("%s: %v", what, b)
			}
		}
	}
	left := func(d core.Doc) int64 { x, _ := d["sizes"].(core.Doc)["buena"].(int64); return x }
	half := func(d core.Doc) bool { return left(d) == int64(b.Len()-20) }

	box = open()
	if err := box.Do(context.Background(), core.Doc{"do": "install", "kind": "buena"}); err != nil {
		t.Fatal(err)
	}
	until("half of it comes", half)
	box.Close()
	box = open()
	until("it goes on by itself", func(d core.Doc) bool { return d["pull"].(core.Doc) != nil })
	if err := box.Do(context.Background(), core.Doc{"do": "halt"}); err != nil {
		t.Fatal(err)
	}
	until("it stops", func(d core.Doc) bool {
		return d["pull"].(core.Doc) == nil && half(d) && d["begun"].(core.Doc).Bool("buena")
	})
	box.Close()
	box = open()
	time.Sleep(50 * time.Millisecond)
	if d := box.Info(); d["pull"].(core.Doc) != nil {
		t.Errorf("it had been told to stop: %v", d)
	}
	slow = false
	if err := box.Do(context.Background(), core.Doc{"do": "install", "kind": "buena"}); err != nil {
		t.Fatal(err)
	}
	until("it is ready", func(d core.Doc) bool { return d.Bool("ready") && d["pull"].(core.Doc) == nil && left(d) == 0 })
	box.Close()
}

var box *Box
