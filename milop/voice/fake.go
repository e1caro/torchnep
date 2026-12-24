package voice

import (
	"context"
	"encoding/binary"
	"math"
	"os"
	"time"
)

// A computer that builds and tests has no microphone nor speakers. With these two variables the sound comes from the
// files left in a folder one after another (oye.s16, 16 kHz) and goes to another file.
var (
	fakeMic     = os.Getenv("MILOP_PRUEBA_MICRO")
	fakeSpeaker = os.Getenv("MILOP_PRUEBA_ALTAVOZ")
)

func fakeCapture(ctx context.Context, give func([]float32)) error {
	var left []byte
	for t := time.NewTicker(time.Second * frame / rate); ; {
		select {
		case <-ctx.Done():
			return nil
		case <-t.C:
		}
		if len(left) == 0 {
			if raw, err := os.ReadFile(fakeMic); err == nil && os.Remove(fakeMic) == nil {
				left = raw
			}
		}
		n := min(len(left), 2*frame)
		x := floats(left[:n])
		for len(x) < frame {
			x = append(x, float32(.0015*math.Sin(float64(len(x)*7919%97))))
		}
		left = left[n:]
		give(x)
	}
}

type fakeOut struct{ f *os.File }

func fakePlay() (speaker, error) {
	f, err := os.OpenFile(fakeSpeaker, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	return fakeOut{f}, err
}

func (o fakeOut) write(x []int16) error { return binary.Write(o.f, binary.LittleEndian, x) }
func (o fakeOut) close(bool)            { _ = o.f.Close() }

func floats(raw []byte) []float32 {
	x := make([]float32, len(raw)/2)
	for i := range x {
		x[i] = float32(int16(binary.LittleEndian.Uint16(raw[2*i:]))) / 32768
	}
	return x
}
