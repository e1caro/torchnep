package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

// How the screens go off. Where the computer sleeps in the old way, Windows turns them off and nothing else changes.
// In a computer with modern standby, the screen off is the beginning of the sleep, and what was running would stop:
// there a black window covers the screens, with the light of the panel at its lowest.

var kernel32 = windows.NewLazySystemDLL("kernel32.dll")

// screenOffSleeps says that this computer goes to sleep when its screen goes off (modern standby).
func screenOffSleeps() bool {
	if os.Getenv("MILOP_TAPAR") != "" { // for the tests
		return true
	}
	var caps [96]byte // SYSTEM_POWER_CAPABILITIES; the 21st is AoAc
	if r, _, _ := powrprof.NewProc("GetPwrCapabilities").Call(uintptr(unsafe.Pointer(&caps[0]))); r == 0 {
		return true // the careful way
	}
	return caps[20] != 0
}

type screens struct{}

func (screens) off() (func(), string, error) {
	c := curtains()
	if c.window == 0 {
		return nil, "", errors.New("Windows no me deja apagar la pantalla")
	}
	cover := screenOffSleeps()
	var mu sync.Mutex
	over := false
	// The click that asks for it is still going on, and the hand on the mouse would turn them on again.
	t := time.AfterFunc(1200*time.Millisecond, func() {
		mu.Lock()
		defer mu.Unlock()
		if over {
			return
		}
		if cover {
			c.post(msgCover)
			backlight.dim()
		} else {
			c.post(msgOff)
		}
	})
	back := func() {
		mu.Lock()
		defer mu.Unlock()
		over = true
		t.Stop()
		if cover {
			c.post(msgUncover)
			undim()
		} else {
			wakeScreens()
		}
	}
	if cover && locked() {
		return back, "", partly("la pantalla está bloqueada y ahí no puedo taparla: solo le bajo el brillo al mínimo")
	}
	return back, "pantallas", nil
}

// wakeScreens turns the screens on as a hand on the mouse does.
func wakeScreens() {
	_, _, _ = kernel32.NewProc("SetThreadExecutionState").Call(0x3) // the system and the screen are needed
	move := user32.NewProc("mouse_event")
	_, _, _ = move.Call(1, 1, 0, 0, 0)
	_, _, _ = move.Call(1, ^uintptr(0), 0, 0, 0)
}

func lastInput() uint32 {
	in := struct{ size, tick uint32 }{size: 8}
	_, _, _ = user32.NewProc("GetLastInputInfo").Call(uintptr(unsafe.Pointer(&in)))
	return in.tick
}

// untilTouched comes back when somebody uses the mouse or the keyboard, or the screens are on for whatever reason.
func untilTouched(stop func() bool) {
	time.Sleep(2500 * time.Millisecond)
	was, wasOff := lastInput(), false
	waitFor(200*time.Millisecond, func() bool {
		switch screenState.Load() {
		case 0:
			wasOff = true
		case 1:
			if wasOff {
				return true
			}
		}
		return lastInput() != was
	}, stop)
}

// screenState is what Windows says of the screens: 0 off, 1 on, 2 dimmed.
var screenState atomic.Int32

// ---- the black window, which also is told how the screens are ----

const (
	msgCover   = 0x8001
	msgUncover = 0x8002
	msgOff     = 0x8003
)

type curtain struct{ window uintptr }

func (c curtain) post(msg uintptr) {
	_, _, _ = user32.NewProc("PostMessageW").Call(c.window, msg, 0, 0)
}

var curtains = sync.OnceValue(func() curtain {
	screenState.Store(1)
	made := make(chan uintptr)
	go func() {
		runtime.LockOSThread()
		call := func(name string, a ...uintptr) uintptr { r, _, _ := user32.NewProc(name).Call(a...); return r }
		show := func(on bool) {
			const top, noActivate, showIt, hideIt = ^uintptr(0), 0x10, 0x40, 0x80
			w := call("FindWindowW", uintptr(unsafe.Pointer(text16("MilopNoche"))), 0)
			if !on {
				call("SetWindowPos", w, 0, 0, 0, 0, 0, hideIt|noActivate|0x7) // where it is, as large as it is
				return
			}
			call("SetWindowPos", w, top, call("GetSystemMetrics", 76), call("GetSystemMetrics", 77), call("GetSystemMetrics", 78), call("GetSystemMetrics", 79), showIt|noActivate)
			var at [2]int32
			call("GetCursorPos", uintptr(unsafe.Pointer(&at[0])))
			call("SetCursorPos", uintptr(at[0]), uintptr(at[1])) // so that it is asked which cursor goes there: none
		}
		proc := windows.NewCallback(func(w, msg, wp, lp uintptr) uintptr {
			switch msg {
			case msgCover:
				show(true)
				return 0
			case msgUncover:
				show(false)
				return 0
			case msgOff:
				return call("DefWindowProcW", w, 0x0112, 0xF170, 2) // WM_SYSCOMMAND, SC_MONITORPOWER, off
			case 0x20: // WM_SETCURSOR: none over it
				call("SetCursor", 0)
				return 1
			case 0x218: // WM_POWERBROADCAST
				if wp == 0x8013 && lp != 0 {
					s := *(**struct { // Windows' own memory, alive during the message
						what windows.GUID
						size uint32
						data uint32
					})(unsafe.Pointer(&lp))
					if s.what == displayState {
						screenState.Store(int32(s.data & 0xff))
					}
				}
				return 1
			}
			return call("DefWindowProcW", w, msg, wp, lp)
		})
		class := struct {
			size, style       uint32
			proc              uintptr
			extra, more       int32
			instance          windows.Handle
			icon, cursor, ink uintptr
			menu, name        *uint16
			small             uintptr
		}{proc: proc, name: text16("MilopNoche")}
		class.size = uint32(unsafe.Sizeof(class))
		if gdi := windows.NewLazySystemDLL("gdi32.dll"); gdi.Load() == nil {
			class.ink, _, _ = gdi.NewProc("GetStockObject").Call(4) // black
		}
		if call("RegisterClassExW", uintptr(unsafe.Pointer(&class))) == 0 {
			made <- 0
			return
		}
		const topmost, tool, noActivate, popup = 0x8, 0x80, 0x08000000, 0x80000000
		w := call("CreateWindowExW", topmost|tool|noActivate, uintptr(unsafe.Pointer(class.name)), 0, popup, 0, 0, 1, 1, 0, 0, 0, 0)
		if w != 0 {
			call("RegisterPowerSettingNotification", w, uintptr(unsafe.Pointer(&displayState)), 0)
		}
		made <- w
		var msg [64]byte
		for int32(call("GetMessageW", uintptr(unsafe.Pointer(&msg[0])), 0, 0, 0)) > 0 {
			call("TranslateMessage", uintptr(unsafe.Pointer(&msg[0])))
			call("DispatchMessageW", uintptr(unsafe.Pointer(&msg[0])))
		}
	}()
	return curtain{<-made}
})

var displayState = windows.GUID{Data1: 0x6fe69556, Data2: 0x704a, Data3: 0x47a0, Data4: [8]byte{0x8f, 0x24, 0xc2, 0x8d, 0x93, 0x6f, 0xda, 0x47}} // GUID_CONSOLE_DISPLAY_STATE

// ---- the light of the panel of a laptop ----

func onPanel(script string) (string, error) {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command", "$ErrorActionPreference='Stop'; "+script)
	quiet(c)
	raw, err := c.Output()
	return strings.TrimSpace(string(raw)), err
}

var backlight = panel{
	level: func() (int, error) {
		s, err := onPanel("[int](Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -First 1).CurrentBrightness")
		if err != nil {
			return 0, err
		}
		return strconv.Atoi(s)
	},
	set: func(n int) error {
		_, err := onPanel("Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{Timeout=[uint32]0;Brightness=[byte]" + strconv.Itoa(n) + "} | Out-Null")
		return err
	},
}

func undim() { backlight.undim() }

// locked says that Windows shows its lock screen, which no window can cover.
func locked() bool {
	var info *[32]byte // WTSINFOEXW: the level, and from the 8th byte the session, its state and its flags
	var size uint32
	wts := windows.NewLazySystemDLL("wtsapi32.dll")
	const current, sessionInfoEx = 0xffffffff, 25
	if r, _, _ := wts.NewProc("WTSQuerySessionInformationW").Call(0, current, sessionInfoEx, uintptr(unsafe.Pointer(&info)), uintptr(unsafe.Pointer(&size))); r == 0 || info == nil {
		return false
	}
	defer func() { _, _, _ = wts.NewProc("WTSFreeMemory").Call(uintptr(unsafe.Pointer(info))) }()
	return size >= 20 && info[0] == 1 && *(*int32)(unsafe.Pointer(&info[16])) == 0
}
