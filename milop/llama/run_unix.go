//go:build !windows

package llama

import (
	"os"
	"os/exec"
	"runtime"
	"syscall"
)

// launch starts it so that it does not outlive Milop: the system ends it with the thread that started it, which waits.
func launch(c *exec.Cmd, over chan struct{}) error {
	c.SysProcAttr = &syscall.SysProcAttr{Pdeathsig: syscall.SIGKILL}
	began := make(chan error)
	go func() {
		runtime.LockOSThread()
		defer runtime.UnlockOSThread()
		err := c.Start()
		began <- err
		if err == nil {
			_ = c.Wait()
			close(over)
		}
	}()
	return <-began
}

func lacks(*os.ProcessState) bool { return false }

func free(dir string) float64 {
	var s syscall.Statfs_t
	for ; ; dir = dir[:max(1, lastSlash(dir))] {
		if syscall.Statfs(dir, &s) == nil {
			return float64(s.Bavail) * float64(s.Bsize)
		}
		if len(dir) < 2 {
			return 0
		}
	}
}

func lastSlash(s string) int {
	for i := len(s) - 1; i >= 0; i-- {
		if s[i] == '/' {
			return i
		}
	}
	return 0
}
