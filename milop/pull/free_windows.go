package pull

import (
	"path/filepath"
	"time"

	"golang.org/x/sys/windows"
)

// Free is the room there is where dir is, or will be; 0 when it is not known.
func Free(dir string) float64 {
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

var setThreadExecutionState = windows.NewLazySystemDLL("kernel32.dll").NewProc("SetThreadExecutionState")

// awake keeps the computer from going to sleep by itself while something comes, until what it answers is called.
func awake() func() {
	t, over := time.NewTicker(30*time.Second), make(chan struct{})
	go func() {
		for {
			_, _, _ = setThreadExecutionState.Call(1) // ES_SYSTEM_REQUIRED: the clock of the sleep starts again
			select {
			case <-t.C:
			case <-over:
				t.Stop()
				return
			}
		}
	}()
	return func() { close(over) }
}
