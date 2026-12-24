package voice

import (
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"io"
	"os/exec"
	"strconv"
)

// On Linux the sound goes through the small programs every desktop has.

func pick(l [][]string) []string {
	for _, c := range l {
		if _, err := exec.LookPath(c[0]); err == nil {
			return c
		}
	}
	return nil
}

func recorder() []string {
	return pick([][]string{{"parec", "--raw", "--format=s16le", "--rate=16000", "--channels=1", "--latency-msec=30"}, {"arecord", "-q", "-t", "raw", "-f", "S16_LE", "-r", "16000", "-c", "1"}, {"pw-record", "--raw", "--format", "s16", "--rate", "16000", "--channels", "1", "-"}})
}

func player(rate string) []string {
	return pick([][]string{{"paplay", "--raw", "--format=s16le", "--rate=" + rate, "--channels=1", "--latency-msec=120"}, {"aplay", "-q", "-t", "raw", "-f", "S16_LE", "-r", rate, "-c", "1"}, {"pw-play", "--raw", "--format", "s16", "--rate", rate, "--channels", "1", "-"}})
}

func hasSound() bool {
	return fakeMic != "" || recorder() != nil && player("22050") != nil
}

func microphones() [][2]string { return nil }

func capture(ctx context.Context, _ string, give func([]float32)) error {
	if fakeMic != "" {
		return fakeCapture(ctx, give)
	}
	c := recorder()
	if c == nil {
		return errors.New("falta un programa para grabar (parec o arecord)")
	}
	cmd := exec.CommandContext(ctx, c[0], c[1:]...)
	var why bytes.Buffer
	cmd.Stderr = &why
	out, err := cmd.StdoutPipe()
	if err != nil {
		return err
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	raw := make([]byte, 2*frame)
	for {
		if _, err := io.ReadFull(out, raw); err != nil {
			_ = cmd.Wait()
			if why.Len() > 0 {
				return errors.New(string(bytes.TrimSpace(why.Bytes()[:min(why.Len(), 200)])))
			}
			return errors.New("se ha cortado")
		}
		give(floats(raw))
	}
}

type pipe struct {
	cmd *exec.Cmd
	in  io.WriteCloser
}

func play(rate int) (speaker, error) {
	if fakeSpeaker != "" {
		return fakePlay()
	}
	c := player(strconv.Itoa(rate))
	if c == nil {
		return nil, errors.New("falta un programa para reproducir (paplay o aplay)")
	}
	cmd := exec.Command(c[0], c[1:]...)
	in, err := cmd.StdinPipe()
	if err != nil {
		return nil, err
	}
	return pipe{cmd, in}, cmd.Start()
}

func (p pipe) write(x []int16) error { return binary.Write(p.in, binary.LittleEndian, x) }

func (p pipe) close(now bool) {
	if now {
		_ = p.cmd.Process.Kill()
	}
	_ = p.in.Close()
	_ = p.cmd.Wait()
}
