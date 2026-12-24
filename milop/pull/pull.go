// Package pull downloads the large things Milop uses, once: the voice, the engine of the language models and the models.
// Each file is pinned by its size and its hash: neither a change at its origin nor one on the way can get in.
package pull

import (
	"archive/tar"
	"archive/zip"
	"compress/bzip2"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"
)

// Part is one thing to download.
type Part struct {
	Name, URL, Sum string
	Size           int64
	To             string                   // the folder, or the file, it ends up in
	Take           func(name string) string // of a package, where each file goes; "" leaves it out. Without it, it is a file as it is.
}

// New is the same in one line.
func New(name, url, sum string, size int64, to string, take func(string) string) Part {
	return Part{Name: name, URL: url, Sum: sum, Size: size, To: to, Take: take}
}

// Only takes the files called so, wherever they are in the package.
func Only(names ...string) func(string) string {
	return func(n string) string {
		b := path.Base(n)
		for _, x := range names {
			if b == x {
				return b
			}
		}
		return ""
	}
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

// mark is left beside what is complete, so that a part cut short is not taken for good.
func (p Part) mark(dir string) string { return filepath.Join(dir, p.To+".bien") }

func (p Part) Have(dir string) bool {
	raw, err := os.ReadFile(p.mark(dir))
	return err == nil && string(raw) == p.Sum && exists(filepath.Join(dir, p.To))
}

// Get downloads and unpacks one part. A download that is cut goes on from where it was.
func (p Part) Get(ctx context.Context, dir string, tell func(done int64)) error {
	file := filepath.Join(dir, p.To+".baja")
	for try := 0; ; try++ {
		err := p.download(ctx, file, tell)
		if err == nil {
			break
		}
		if ctx.Err() != nil {
			return errors.New("se ha parado")
		}
		if try == 6 {
			return err
		}
		select {
		case <-ctx.Done():
		case <-time.After(time.Duration(try+1) * 1500 * time.Millisecond):
		}
	}
	if err := p.check(file); err != nil {
		_ = os.Remove(file)
		return err
	}
	to := filepath.Join(dir, p.To)
	if p.Take == nil {
		if err := os.Rename(file, to); err != nil {
			return err
		}
	} else {
		if err := os.RemoveAll(to); err != nil {
			return errors.New("no se puede cambiar lo que había: cierra Milop y prueba otra vez")
		}
		if err := p.unpack(ctx, file, to); err != nil {
			return err
		}
		_ = os.Remove(file)
	}
	return os.WriteFile(p.mark(dir), []byte(p.Sum), 0o600)
}

var client = &http.Client{Transport: &http.Transport{Proxy: http.ProxyFromEnvironment, ResponseHeaderTimeout: 30 * time.Second, TLSHandshakeTimeout: 20 * time.Second}}

func (p Part) download(ctx context.Context, file string, tell func(int64)) error {
	f, err := os.OpenFile(file, os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	at, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return err
	}
	if at >= p.Size {
		return nil // whole, or wrong: the hash tells
	}
	ctx, stop := context.WithCancel(ctx)
	defer stop()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, p.URL, nil)
	if err != nil {
		return err
	}
	if at > 0 {
		req.Header.Set("Range", fmt.Sprintf("bytes=%d-", at))
	}
	res, err := client.Do(req)
	if err != nil {
		return errors.New("no hay conexión con la página de descarga")
	}
	defer func() { _ = res.Body.Close() }()
	switch res.StatusCode {
	case http.StatusPartialContent:
	case http.StatusOK:
		if at, err = 0, f.Truncate(0); err == nil {
			_, err = f.Seek(0, io.SeekStart)
		}
		if err != nil {
			return err
		}
	default:
		return fmt.Errorf("la página de descarga contesta %d", res.StatusCode)
	}
	idle := time.AfterFunc(40*time.Second, stop) // a connection that gives nothing is not worth waiting for
	defer idle.Stop()
	buf := make([]byte, 1<<18)
	for at < p.Size {
		n, err := res.Body.Read(buf)
		if n > 0 {
			idle.Reset(40 * time.Second)
			if _, err := f.Write(buf[:n]); err != nil {
				return errors.New("no queda sitio en el disco")
			}
			at += int64(n)
			tell(at)
		}
		if err != nil && at < p.Size {
			return errors.New("se ha cortado la conexión")
		}
	}
	return nil
}

func (p Part) check(file string) error {
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return err
	}
	if hex.EncodeToString(h.Sum(nil)) != p.Sum {
		return errors.New("lo descargado no es lo que tenía que ser, y se ha tirado")
	}
	return nil
}

func (p Part) unpack(ctx context.Context, file, to string) error {
	put := func(name string, r io.Reader) error {
		name = p.Take(name)
		if name == "" || strings.HasSuffix(name, "/") {
			return nil
		}
		if !filepath.IsLocal(name) {
			return errors.New("lo descargado no vale")
		}
		dst := filepath.Join(to, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(dst), 0o700); err != nil {
			return err
		}
		f, err := os.OpenFile(dst, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o700)
		if err != nil {
			return err
		}
		_, err = io.Copy(f, r)
		if e := f.Close(); err == nil {
			err = e
		}
		return err
	}
	if strings.HasSuffix(p.URL, ".whl") || strings.HasSuffix(p.URL, ".zip") {
		z, err := zip.OpenReader(file)
		if err != nil {
			return err
		}
		defer func() { _ = z.Close() }()
		for _, x := range z.File {
			if x.FileInfo().IsDir() || strings.Contains(x.Name, ".data/") { // the same files again
				continue
			}
			r, err := x.Open()
			if err != nil {
				return err
			}
			err = put(x.Name, r)
			_ = r.Close()
			if err != nil {
				return err
			}
		}
		return nil
	}
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	var plain io.Reader = bzip2.NewReader(f)
	if strings.HasSuffix(p.URL, ".gz") {
		if plain, err = gzip.NewReader(f); err != nil {
			return errors.New("lo descargado no vale")
		}
	}
	for t := tar.NewReader(plain); ; {
		h, err := t.Next()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		if ctx.Err() != nil {
			return errors.New("se ha parado")
		}
		if h.Typeflag == tar.TypeSymlink { // the short names of a library, beside it
			if name := p.Take(h.Name); name != "" && filepath.IsLocal(name) && path.Base(h.Linkname) == h.Linkname {
				if err := os.MkdirAll(to, 0o700); err != nil {
					return err
				}
				if err := os.Symlink(h.Linkname, filepath.Join(to, filepath.FromSlash(name))); err != nil {
					return err
				}
			}
			continue
		}
		if h.Typeflag != tar.TypeReg {
			continue
		}
		if err := put(h.Name, t); err != nil {
			return err
		}
	}
}

// Drop takes away what was downloaded, and what is left of a download.
func (p Part) Drop(dir string) error {
	var err error
	for _, end := range []string{".bien", ".baja", ""} {
		if e := os.RemoveAll(filepath.Join(dir, p.To+end)); e != nil {
			err = errors.New("no se ha podido borrar todo: cierra Milop y prueba otra vez")
		}
	}
	return err
}
