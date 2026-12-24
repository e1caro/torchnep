package voice

import (
	"path/filepath"

	"golang.org/x/sys/windows"
)

func openLibrary(dir string) (uintptr, error) {
	// Windows has an onnxruntime.dll of its own, an older one: ours goes first, by its full path.
	if _, err := windows.LoadLibraryEx(filepath.Join(dir, "onnxruntime.dll"), 0, windows.LOAD_WITH_ALTERED_SEARCH_PATH); err != nil {
		return 0, err
	}
	h, err := windows.LoadLibraryEx(filepath.Join(dir, "sherpa-onnx-c-api.dll"), 0, windows.LOAD_WITH_ALTERED_SEARCH_PATH)
	return uintptr(h), err
}
