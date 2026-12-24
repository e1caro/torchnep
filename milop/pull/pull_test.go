package pull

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
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestGet(t *testing.T) {
	var b bytes.Buffer
	z := gzip.NewWriter(&b)
	w := tar.NewWriter(z)
	for _, f := range []struct {
		name, text, link string
	}{{"x/libuno.so.1.2", "una biblioteca", ""}, {"x/libuno.so.1", "", "libuno.so.1.2"}, {"x/libmala.so", "", "../../../etc/passwd"}, {"x/leeme", "nada", ""}} {
		h := &tar.Header{Name: f.name, Size: int64(len(f.text)), Mode: 0o755, Typeflag: tar.TypeReg}
		if f.link != "" {
			h.Typeflag, h.Linkname = tar.TypeSymlink, f.link
		}
		_ = w.WriteHeader(h)
		_, _ = w.Write([]byte(f.text))
	}
	_, _ = w.Close(), z.Close()
	cut := true
	s := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		if cut { // the connection breaks half way: it goes on from there
			cut = false
			rw.Header().Set("Content-Length", "9999")
			_, _ = rw.Write(b.Bytes()[:40])
			return
		}
		http.ServeContent(rw, r, "x.tar.gz", time.Time{}, bytes.NewReader(b.Bytes()))
	}))
	defer s.Close()
	sum := sha256.Sum256(b.Bytes())
	dir := t.TempDir()
	p := New("Algo", s.URL+"/x.tar.gz", hex.EncodeToString(sum[:]), int64(b.Len()), "algo", func(n string) string {
		if n = filepath.Base(n); strings.Contains(n, ".so") {
			return n
		}
		return ""
	})
	if err := p.Get(context.Background(), dir, func(int64) {}); err != nil || !p.Have(dir) {
		t.Fatal(err)
	}
	if raw, err := os.ReadFile(filepath.Join(dir, "algo", "libuno.so.1")); err != nil || string(raw) != "una biblioteca" {
		t.Errorf("%q %v", raw, err)
	}
	for _, no := range []string{"leeme", "libmala.so"} {
		if _, err := os.Lstat(filepath.Join(dir, "algo", no)); err == nil {
			t.Errorf("%s should not be there", no)
		}
	}
	p.Sum = strings.Repeat("0", 64)
	if p.Have(dir) {
		t.Error("another version is taken for this one")
	}
	if err := p.Get(context.Background(), dir, func(int64) {}); err == nil {
		t.Error("something else was taken for good")
	}
}
