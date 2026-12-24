package main

/*
#cgo LDFLAGS: -llog
#include <android/log.h>
#include <stdlib.h>
static void note(const char *s) { __android_log_write(ANDROID_LOG_INFO, "Milop", s); }
*/
import "C"

import (
	"log"
	"unsafe"
)

// logcat is where the log of the core goes on the phone.
type logcat struct{}

func (logcat) Write(p []byte) (int, error) {
	s := C.CString(string(p))
	C.note(s)
	C.free(unsafe.Pointer(s))
	return len(p), nil
}

func init() {
	log.SetFlags(0)
	log.SetOutput(logcat{})
}
