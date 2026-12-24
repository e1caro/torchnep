package llama

import (
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Everything in this group ends when Milop does, however it ends.
var group = sync.OnceValue(func() windows.Handle {
	h, err := windows.CreateJobObject(nil, nil)
	if err != nil {
		return 0
	}
	x := windows.JOBOBJECT_EXTENDED_LIMIT_INFORMATION{BasicLimitInformation: windows.JOBOBJECT_BASIC_LIMIT_INFORMATION{LimitFlags: windows.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE}}
	_, _ = windows.SetInformationJobObject(h, windows.JobObjectExtendedLimitInformation, uintptr(unsafe.Pointer(&x)), uint32(unsafe.Sizeof(x)))
	return h
})

func launch(c *exec.Cmd, over chan struct{}) error {
	if err := c.Start(); err != nil {
		return err
	}
	if p, err := windows.OpenProcess(windows.PROCESS_SET_QUOTA|windows.PROCESS_TERMINATE, false, uint32(c.Process.Pid)); err == nil {
		_ = windows.AssignProcessToJobObject(group(), p)
		_ = windows.CloseHandle(p)
	}
	go func() {
		_ = c.Wait()
		close(over)
	}()
	return nil
}

// lacks: it ended because a library of the system is not there.
func lacks(s *os.ProcessState) bool {
	return s != nil && uint32(s.ExitCode()) == uint32(windows.STATUS_DLL_NOT_FOUND)
}

func free(dir string) float64 {
	for {
		p, err := windows.UTF16PtrFromString(dir)
		var n uint64
		if err == nil && windows.GetDiskFreeSpaceEx(p, &n, nil, nil) == nil {
			return float64(n)
		}
		up := filepath.Dir(dir)
		if up == dir {
			return 0
		}
		dir = up
	}
}
