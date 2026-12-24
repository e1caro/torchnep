package voice

import (
	"archive/tar"
	"archive/zip"
	"compress/bzip2"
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
	"runtime"
	"strings"
	"time"
)

// What is downloaded, once, when the voice is turned on. Each file is pinned by its hash: neither a change at its
// origin nor one on the way can get in.
//
//   - the library: sherpa-onnx, Apache-2.0. 1.13.8 is the last version that can read Spanish aloud by itself.
//   - silero VAD, MIT: tells speech from noise.
//   - what writes down: NVIDIA Parakeet TDT 0.6B v3, or for small computers the Spanish FastConformer; both CC BY 4.0.
//   - what speaks: Piper's voice «sharvard», a man and a woman, CC BY 3.0, with espeak-ng (GPLv3) for the pronunciation.
type part struct {
	name, url, sum string
	size           int64
	to             string // the folder, or the file, it ends up in
	take           func(name string) string
}

const models = "https://github.com/k2-fsa/sherpa-onnx/releases/download/"

func base(names ...string) func(string) string {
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

var ears = map[string]part{
	"buena": {"Lo que entiende el español", models + "asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2", "a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1", 488251891, "buena",
		base("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt", "bpe.vocab")},
	"ligera": {"Lo que entiende el español", models + "asr-models/sherpa-onnx-nemo-fast-conformer-transducer-es-1424-int8.tar.bz2", "d6d29ffd560c366da1b177b71e79d8733a9a9910dd1ace282d9bfae94e056210", 107246685, "ligera",
		base("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt")},
}

func parts(kind string) []part {
	lib := part{"El motor de la voz", "https://files.pythonhosted.org/packages/b6/ca/e27c1fb5c54b181d4a5450f3d5c789d9da02eb42dc9b20cfdab5dda4c864/sherpa_onnx_core-1.13.8-py3-none-manylinux2014_x86_64.whl", "4da90acf435373d7b2ba9cc0be806e7e274d28f63f5780880b5dea6721626e36", 10642497, "motor",
		base("libonnxruntime.so", "libsherpa-onnx-c-api.so")}
	if runtime.GOOS == "windows" {
		lib = part{lib.name, "https://files.pythonhosted.org/packages/94/38/64356ad97f68fffcf01fe7545407ad18a2ea86c1ffae5b0950f7fac73638/sherpa_onnx_core-1.13.8-py3-none-win_amd64.whl", "5579e80196d516e6dae23c8f629292ce3142ab8869925d32b94612fd86f93733", 16903581, "motor",
			base("onnxruntime.dll", "sherpa-onnx-c-api.dll")}
	}
	return []part{lib,
		{"Lo que distingue la voz", models + "asr-models/silero_vad.onnx", "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6", 643854, "silero_vad.onnx", nil},
		{"Su voz", models + "tts-models/vits-piper-es_ES-sharvard-medium.tar.bz2", "b30a7a83df0518f0ee1c7039506648cade99f1f9b498fc49ed2ced2e2536bb5a", 80318184, "habla", func(n string) string {
			if i := strings.Index(n, "espeak-ng-data/"); i >= 0 {
				return n[i:]
			}
			if strings.HasSuffix(n, ".onnx") {
				return "voz.onnx"
			}
			return base("tokens.txt", "MODEL_CARD")(n)
		}},
		ears[kind]}
}

func exists(p string) bool { _, err := os.Stat(p); return err == nil }

// mark is left beside what is complete, so that a part cut short is not taken for good.
func (p part) mark(dir string) string { return filepath.Join(dir, p.to+".bien") }

func (p part) have(dir string) bool {
	raw, err := os.ReadFile(p.mark(dir))
	return err == nil && string(raw) == p.sum && exists(filepath.Join(dir, p.to))
}

func missing(dir, kind string) (l []part, size int64) {
	for _, p := range parts(kind) {
		if !p.have(dir) {
			l = append(l, p)
			size += p.size
		}
	}
	return l, size
}

// get downloads and unpacks one part. A download that is cut goes on from where it was.
func (p part) get(ctx context.Context, dir string, tell func(done int64)) error {
	file := filepath.Join(dir, p.to+".baja")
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
	to := filepath.Join(dir, p.to)
	if p.take == nil {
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
	return os.WriteFile(p.mark(dir), []byte(p.sum), 0o600)
}

var client = &http.Client{Transport: &http.Transport{Proxy: http.ProxyFromEnvironment, ResponseHeaderTimeout: 30 * time.Second, TLSHandshakeTimeout: 20 * time.Second}}

func (p part) download(ctx context.Context, file string, tell func(int64)) error {
	f, err := os.OpenFile(file, os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	at, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return err
	}
	if at >= p.size {
		return nil // whole, or wrong: the hash tells
	}
	ctx, stop := context.WithCancel(ctx)
	defer stop()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, p.url, nil)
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
	for at < p.size {
		n, err := res.Body.Read(buf)
		if n > 0 {
			idle.Reset(40 * time.Second)
			if _, err := f.Write(buf[:n]); err != nil {
				return errors.New("no queda sitio en el disco")
			}
			at += int64(n)
			tell(at)
		}
		if err != nil && at < p.size {
			return errors.New("se ha cortado la conexión")
		}
	}
	return nil
}

func (p part) check(file string) error {
	f, err := os.Open(file)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return err
	}
	if hex.EncodeToString(h.Sum(nil)) != p.sum {
		return errors.New("lo descargado no es lo que tenía que ser, y se ha tirado")
	}
	return nil
}

func (p part) unpack(ctx context.Context, file, to string) error {
	put := func(name string, r io.Reader) error {
		name = p.take(name)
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
	if strings.HasSuffix(p.url, ".whl") {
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
	for t := tar.NewReader(bzip2.NewReader(f)); ; {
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
		if h.Typeflag != tar.TypeReg {
			continue
		}
		if err := put(h.Name, t); err != nil {
			return err
		}
	}
}
