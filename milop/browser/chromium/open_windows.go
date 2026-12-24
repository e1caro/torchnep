package chromium

import (
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"

	"golang.org/x/sys/windows"
)

func find() string {
	if p := os.Getenv("MILOP_NAVEGADOR"); p != "" {
		return p
	}
	// Edge comes with Windows; whoever has Chrome most likely uses it.
	for _, rest := range []string{`Google\Chrome\Application\chrome.exe`, `Microsoft\Edge\Application\msedge.exe`, `BraveSoftware\Brave-Browser\Application\brave.exe`} {
		for _, v := range []string{"ProgramFiles", "ProgramFiles(x86)", "LocalAppData"} {
			if p := filepath.Join(os.Getenv(v), rest); os.Getenv(v) != "" {
				if _, err := os.Stat(p); err == nil {
					return p
				}
			}
		}
	}
	return ""
}

// launch starts it with the two ends of the talk as handles it inherits, whose numbers it is told.
func (w *Window) launch(exe string, args []string) (io.Reader, error) {
	r1, w1, err := os.Pipe()
	if err != nil {
		return nil, err
	}
	r2, w2, err := os.Pipe()
	if err != nil {
		return nil, err
	}
	theirs := []syscall.Handle{syscall.Handle(r1.Fd()), syscall.Handle(w2.Fd())}
	for _, h := range theirs {
		if err := windows.SetHandleInformation(windows.Handle(h), windows.HANDLE_FLAG_INHERIT, windows.HANDLE_FLAG_INHERIT); err != nil {
			return nil, err
		}
	}
	args = append([]string{fmt.Sprintf("--remote-debugging-io-pipes=%d,%d", theirs[0], theirs[1])}, args...)
	w.cmd, w.in = exec.Command(exe, args...), w1
	w.cmd.SysProcAttr = &syscall.SysProcAttr{AdditionalInheritedHandles: theirs}
	err = w.cmd.Start()
	_, _ = r1.Close(), w2.Close()
	return r2, err
}
