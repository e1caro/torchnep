// Package pull downloads the large things Milop uses, once: the voice, the engine of the language models and the models.
// Each file is pinned by its size and its hash: neither a change at its origin nor one on the way can get in.
package pull

import (
	"archive/tar"
	"archive/zip"
	"bufio"
	"compress/bzip2"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

// Part is one thing to download.
type Part struct {
	Name, URL, Sum string
	Size           int64
	To             string                   // the folder, or the file, it ends up in
	Take           func(name string) string // of a package, where each file goes; "" leaves it out. Without it, it is a file as it is.
	Loose          []Part                   // instead of a package, the files of the folder one by one
	Else           []Part                   // the same from other places, for when the first one has changed or does not answer
	Was            []string                 // the hashes of earlier versions that are still good where they are
}

// New is the same in one line.
func New(name, url, sum string, size int64, to string, take func(string) string) Part {
	return Part{Name: name, URL: url, Sum: sum, Size: size, To: to, Take: take}
}

// Folder is a part made of loose files.
func Folder(files ...Part) Part {
	p := Part{Loose: files}
	h := sha256.New()
	for _, x := range files {
		p.Size += x.Size
		_, _ = io.WriteString(h, x.To+x.Sum)
	}
	p.Sum = hex.EncodeToString(h.Sum(nil))
	return p
}

// Or adds another place to get it from.
func (p Part) Or(q Part) Part {
	q.Name, q.To = p.Name, p.To
	p.Else = append(slices.Clone(p.Else), q)
	return p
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
	return err == nil && slices.Contains(p.sums(), string(raw)) && exists(filepath.Join(dir, p.To))
}

func (p Part) sums() []string {
	l := append([]string{p.Sum}, p.Was...)
	for _, q := range p.Else {
		l = append(l, q.sums()...)
	}
	return l
}

// rest is where what has come so far is kept. Each place has its own: they are not the same bytes.
func (p Part) rest(dir string, k int) string {
	if k > 0 {
		return filepath.Join(dir, fmt.Sprintf("%s.baja%d", p.To, k+1))
	}
	return filepath.Join(dir, p.To+".baja")
}

func (p Part) places() []Part { return append([]Part{p}, p.Else...) }

// got is how much of it has come already, from that place.
func (p Part) got(dir string, k int) (n int64) {
	from := p.rest(dir, k)
	if len(p.Loose) == 0 {
		if st, err := os.Stat(from); err == nil {
			n = min(st.Size(), p.Size)
		}
		return n
	}
	for _, x := range p.Loose {
		if x.Have(from) {
			n += x.Size
		} else {
			n += x.got(from, 0)
		}
	}
	return n
}

// Left is how much there is still to come, and Begun whether there is something already.
func (p Part) Left(dir string) int64 {
	if p.Have(dir) {
		return 0
	}
	left := p.Size
	for k, q := range p.places() {
		if n := q.got(dir, k); n > 0 {
			left = min(left, q.Size-n)
		}
	}
	return left
}

func (p Part) Begun(dir string) bool {
	for k, q := range p.places() {
		if q.got(dir, k) > 0 {
			return !p.Have(dir)
		}
	}
	return false
}

// Progress is how it goes, for whoever is waiting.
type Progress struct {
	Name       string // what is coming
	Doing      string // what it is at, when it is not simply coming
	Got, Total int64
	Open       int // how much of what has come is checked or opened, of 100; -1 while it is still coming
	Secs       int // what is left, more or less; 0 when it is not known
}

// Doc is the same as the interface gets it.
func (p Progress) Doc() map[string]any {
	return map[string]any{"name": p.Name, "doing": p.Doing, "got": p.Got, "total": p.Total, "open": p.Open, "secs": p.Secs}
}

// ErrStopped is what comes of being told to stop.
var ErrStopped = errors.New("se ha parado")

// errChanged: what is there is not what Milop knows, so that place is of no use.
var errChanged = errors.New("lo que hay ahora en la página de descarga no es lo que Milop conoce. Hace falta una versión más nueva de Milop")

// final is an error that trying again does not mend.
type final struct{ error }

func (f final) Unwrap() error { return f.error }

// Fetch brings the parts, one after another, and goes on until they are here: a connection that comes and goes only
// makes it wait. It gives up when it is told to, when there is no room, or when no place has what it looks for.
//
// hold says why it has to wait now, such as that every byte costs money; "" or nil when it does not.
func Fetch(ctx context.Context, dir string, l []Part, hold func() string, tell func(Progress)) error {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	t := &teller{out: tell, hold: hold}
	for _, p := range l {
		t.now.Total += p.Size
	}
	if err := room(dir, l); err != nil {
		return err
	}
	var before int64
	for _, p := range l {
		t.now.Name, t.part = p.Name, p.Size
		err := p.get(ctx, dir, before, t)
		if err != nil {
			log.Printf("download: %s: %v", p.To, err)
			return err
		}
		before += t.part
	}
	return nil
}

// room says so when it does not fit, before bringing anything.
func room(dir string, l []Part) error {
	var need int64
	for _, p := range l {
		need += p.Left(dir)
		if p.Take != nil { // for a while there are both the package and what it holds
			need += p.Size * 3 / 2
		}
	}
	if need += 200 << 20; need == 200<<20 {
		return nil
	}
	if have := Free(dir); have > 0 && have < float64(need) {
		return fmt.Errorf("no cabe: hacen falta %s GB libres y hay %s", gigas(float64(need)), gigas(have))
	}
	return nil
}

func gigas(n float64) string { return strings.Replace(fmt.Sprintf("%.1f", n/1e9), ".", ",", 1) }

// teller passes the progress on, not too often.
type teller struct {
	out   func(Progress)
	hold  func() string
	now   Progress
	part  int64 // the size of this one from where it comes in the end
	last  time.Time
	was   Progress
	marks []mark
}

type mark struct {
	at  time.Time
	got int64
}

func (t *teller) say(got int64, doing string, open int) {
	at := time.Now()
	t.now.Got, t.now.Doing, t.now.Open = got, doing, open
	if doing != "" {
		t.marks = nil
	} else if len(t.marks) == 0 || at.Sub(t.marks[len(t.marks)-1].at) > 500*time.Millisecond {
		if t.marks = append(t.marks, mark{at, got}); len(t.marks) > 40 {
			t.marks = t.marks[1:]
		}
	}
	t.now.Secs = 0
	if len(t.marks) > 5 {
		if d, n := at.Sub(t.marks[0].at).Seconds(), float64(got-t.marks[0].got); n > 0 {
			t.now.Secs = int(float64(t.now.Total-got)/(n/d)) + 1
		}
	}
	if at.Sub(t.last) > 400*time.Millisecond || t.now.Doing != t.was.Doing || t.now.Name != t.was.Name {
		t.last, t.was = at, t.now
		t.out(t.now)
	}
}

// pause is how long it waits after so many failures in a row.
var pause = func(n int) time.Duration { return min(time.Second<<min(n, 5), 30*time.Second) }

func (p Part) get(ctx context.Context, dir string, before int64, t *teller) error {
	places := p.places()
	bad, k, fails, said := make([]error, len(places)), 0, 0, ""
	for {
		q := places[k]
		t.now.Total += q.Size - t.part // the same thing does not take up the same everywhere
		t.part = q.Size
		had := q.got(dir, k)
		for t.hold != nil && ctx.Err() == nil {
			why := t.hold()
			if why == "" {
				break
			}
			t.say(before+had, why, -1)
			select {
			case <-ctx.Done():
			case <-time.After(pause(1)):
			}
		}
		err := q.bring(ctx, dir, k, before, t)
		if err == nil {
			return q.keep(filepath.Join(dir, p.To), p.rest(dir, k), p.mark(dir), ctx, before, t)
		}
		if ctx.Err() != nil {
			return ErrStopped
		}
		if s := err.Error(); s != said { // each thing once
			said = s
			log.Printf("download: %s, from %s: %v", p.To, q.host(), err)
		}
		if errors.As(err, new(final)) {
			if !errors.Is(err, errChanged) {
				return err
			}
			bad[k], fails = err, 0
		} else if fails++; q.got(dir, k) > had {
			fails = 1
		}
		if bad[k] != nil || fails%4 == 0 { // the next place, if there is one that may still do
			for n := 1; n <= len(places); n++ {
				if x := (k + n) % len(places); bad[x] == nil {
					k = x
					break
				}
			}
			if bad[k] != nil {
				return bad[0]
			}
		}
		if fails > 0 {
			why := upper(err.Error())
			if !strings.HasSuffix(why, "?") {
				why += "."
			}
			t.say(before+places[k].got(dir, k), why+" Sigo en cuanto se pueda.", -1)
			select {
			case <-ctx.Done():
			case <-time.After(pause(fails - 1)):
			}
		}
	}
}

func upper(s string) string {
	r := []rune(s)
	return strings.ToUpper(string(r[:1])) + string(r[1:])
}

func (p Part) host() string {
	if len(p.Loose) > 0 {
		return p.Loose[0].host()
	}
	u, err := url.Parse(p.URL)
	if err != nil {
		return ""
	}
	return u.Host
}

// bring has it whole and checked in its .baja.
func (p Part) bring(ctx context.Context, dir string, k int, before int64, t *teller) error {
	file := p.rest(dir, k)
	if len(p.Loose) == 0 {
		fresh := !exists(file)
		if err := p.download(ctx, file, func(n int64) { t.say(before+n, "", -1) }); err != nil {
			return err
		}
		err := p.check(ctx, file, func(per int) { t.say(before+p.Size, "Comprobándolo", per) })
		if err != nil && ctx.Err() == nil {
			_ = remove(file)
			if fresh {
				return final{errChanged}
			}
			return errors.New("lo que había a medias no valía") // from the beginning, once
		}
		return err
	}
	if err := os.MkdirAll(file, 0o700); err != nil {
		return err
	}
	for _, x := range p.Loose {
		if !x.Have(file) {
			if err := x.bring(ctx, file, 0, before, t); err != nil {
				return err
			}
			if err := move(x.rest(file, 0), filepath.Join(file, x.To)); err != nil {
				return err
			}
			if err := os.WriteFile(x.mark(file), []byte(x.Sum), 0o600); err != nil {
				return err
			}
		}
		before += x.Size
	}
	return nil
}

// keep puts what has come in its place, and marks it as good.
func (p Part) keep(to, from, good string, ctx context.Context, before int64, t *teller) error {
	switch {
	case p.Take != nil:
		if err := remove(to); err != nil {
			return errors.New("no se puede cambiar lo que había: cierra Milop y prueba otra vez")
		}
		if err := p.unpack(ctx, from, to, func(per int) { t.say(before+p.Size, "Abriéndolo", per) }); err != nil {
			if ctx.Err() != nil {
				return ErrStopped
			}
			return err
		}
		_ = remove(from)
	default:
		for _, x := range p.Loose {
			_ = os.Remove(x.mark(from))
		}
		if err := remove(to); err != nil {
			return errors.New("no se puede cambiar lo que había: cierra Milop y prueba otra vez")
		}
		if err := move(from, to); err != nil {
			return err
		}
	}
	for k := range 4 { // what is left from other places
		if x := (Part{To: strings.TrimSuffix(filepath.Base(good), ".bien")}).rest(filepath.Dir(good), k); x != from {
			_ = remove(x)
		}
	}
	return os.WriteFile(good, []byte(p.Sum), 0o600)
}

// again tries for some seconds: on Windows the antivirus holds for a moment what has just been written.
func again(what func() error) (err error) {
	for n := range 12 {
		if err = what(); err == nil || errors.Is(err, os.ErrNotExist) {
			return err
		}
		time.Sleep(time.Duration(n+1) * 60 * time.Millisecond)
	}
	return err
}

func move(from, to string) error { return again(func() error { return os.Rename(from, to) }) }
func remove(p string) error      { return again(func() error { return os.RemoveAll(p) }) }

var client = &http.Client{Transport: &http.Transport{Proxy: http.ProxyFromEnvironment, ForceAttemptHTTP2: true, ResponseHeaderTimeout: 30 * time.Second, TLSHandshakeTimeout: 20 * time.Second, IdleConnTimeout: 20 * time.Second}}

var quiet = 25 * time.Second // a connection that gives nothing for so long is not worth waiting for

func (p Part) download(ctx context.Context, file string, tell func(int64)) error {
	f, err := os.OpenFile(file, os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return final{err}
	}
	defer func() { _ = f.Close() }()
	at, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return final{err}
	}
	if at >= p.Size {
		return nil // whole, or wrong: the hash tells
	}
	ctx, stop := context.WithCancel(ctx)
	defer stop()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, p.URL, nil)
	if err != nil {
		return final{err}
	}
	req.Header.Set("Accept-Encoding", "identity") // as it is: its size is looked at
	if at > 0 {
		req.Header.Set("Range", fmt.Sprintf("bytes=%d-", at))
	}
	res, err := client.Do(req)
	if err != nil {
		return errors.New("no llego a la página de descarga: ¿hay internet?")
	}
	defer func() { _ = res.Body.Close() }()
	// What it says it has must be what is looked for: if not, not a byte of it is of use.
	switch res.StatusCode {
	case http.StatusPartialContent:
		var from, to, all int64
		if _, err := fmt.Sscanf(res.Header.Get("Content-Range"), "bytes %d-%d/%d", &from, &to, &all); err != nil || from != at {
			return errors.New("la página de descarga no contesta bien")
		}
		if all != p.Size {
			_ = f.Truncate(0)
			return final{errChanged}
		}
	case http.StatusOK:
		if n := res.ContentLength; n != p.Size {
			if strings.HasPrefix(res.Header.Get("Content-Type"), "text/html") { // the page of a hotel, for one
				return errors.New("esta red no deja pasar la descarga: ¿falta entrar en la wifi?")
			}
			if n >= 0 {
				return final{errChanged}
			}
		}
		if at, err = 0, f.Truncate(0); err == nil {
			_, err = f.Seek(0, io.SeekStart)
		}
		if err != nil {
			return final{err}
		}
	case http.StatusNotFound, http.StatusGone, http.StatusRequestedRangeNotSatisfiable:
		_ = f.Truncate(0)
		return final{errChanged}
	default:
		return fmt.Errorf("la página de descarga contesta %d", res.StatusCode)
	}
	idle := time.AfterFunc(quiet, stop)
	defer idle.Stop()
	defer awake()()
	buf := make([]byte, 1<<18)
	for at < p.Size {
		n, err := res.Body.Read(buf)
		if n > 0 {
			idle.Reset(quiet)
			if _, err := f.Write(buf[:min(int64(n), p.Size-at)]); err != nil {
				if have := Free(filepath.Dir(file)); have > 0 && have < 1<<24 {
					return final{errors.New("no queda sitio en el disco")}
				}
				return final{err}
			}
			at += int64(n)
			tell(min(at, p.Size))
		}
		if err != nil && at < p.Size {
			return errors.New("se ha cortado la conexión")
		}
	}
	return nil
}

// counted tells how far it has read, of 100.
type counted struct {
	r    io.Reader
	ctx  context.Context
	n    int64
	size int64
	tell func(int)
}

func (c *counted) Read(b []byte) (int, error) {
	if c.ctx.Err() != nil {
		return 0, ErrStopped
	}
	n, err := c.r.Read(b)
	c.n += int64(n)
	c.tell(int(100 * c.n / max(1, c.size)))
	return n, err
}

func (p Part) check(ctx context.Context, file string, tell func(int)) error {
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	h := sha256.New()
	if _, err := io.CopyBuffer(h, struct{ io.Reader }{&counted{f, ctx, 0, p.Size, tell}}, make([]byte, 1<<20)); err != nil {
		return err
	}
	if hex.EncodeToString(h.Sum(nil)) != p.Sum {
		return errChanged
	}
	return nil
}

func (p Part) unpack(ctx context.Context, file, to string, tell func(int)) error {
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
		for k, x := range z.File {
			tell(100 * k / len(z.File))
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
	in := bufio.NewReaderSize(&counted{f, ctx, 0, p.Size, tell}, 1<<18)
	var plain io.Reader = bzip2.NewReader(in)
	if strings.HasSuffix(p.URL, ".gz") {
		if plain, err = gzip.NewReader(in); err != nil {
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
	for _, end := range []string{".bien", ".baja", ".baja2", ".baja3", ".baja4", ""} {
		if e := remove(filepath.Join(dir, p.To+end)); e != nil {
			err = errors.New("no se ha podido borrar todo: cierra Milop y prueba otra vez")
		}
	}
	return err
}
