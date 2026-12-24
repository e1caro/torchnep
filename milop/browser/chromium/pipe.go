package chromium

import (
	"bufio"
	"bytes"
	"io"
)

// Messages come one after another, each closed by a zero.
type reader struct{ b *bufio.Reader }

func newReader(r io.Reader) *reader { return &reader{bufio.NewReaderSize(r, 1<<16)} }

func (r *reader) next() ([]byte, error) {
	raw, err := r.b.ReadBytes(0)
	return bytes.TrimRight(raw, "\x00"), err
}
