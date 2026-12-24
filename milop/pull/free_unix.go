//go:build !windows

package pull

import (
	"path/filepath"
	"syscall"
)

// Free is the room there is where dir is, or will be; 0 when it is not known.
func Free(dir string) float64 {
	for {
		var s syscall.Statfs_t
		if syscall.Statfs(dir, &s) == nil {
			return float64(s.Bavail) * float64(s.Bsize)
		}
		up := filepath.Dir(dir)
		if up == dir {
			return 0
		}
		dir = up
	}
}

func awake() func() { return func() {} }
