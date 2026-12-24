package chromium

import (
	"io"
	"os"
	"os/exec"
)

func find() string {
	if p := os.Getenv("MILOP_NAVEGADOR"); p != "" {
		return p
	}
	for _, b := range []string{"google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"} {
		if p, err := exec.LookPath(b); err == nil {
			return p
		}
	}
	return ""
}

// launch starts it with the two ends of the talk as files 3 and 4, where Chromium expects them.
func (w *Window) launch(exe string, args []string) (io.Reader, error) {
	r1, w1, err := os.Pipe()
	if err != nil {
		return nil, err
	}
	r2, w2, err := os.Pipe()
	if err != nil {
		return nil, err
	}
	w.cmd, w.in = exec.Command(exe, args...), w1
	w.cmd.ExtraFiles = []*os.File{r1, w2}
	err = w.cmd.Start()
	_, _ = r1.Close(), w2.Close()
	return r2, err
}
