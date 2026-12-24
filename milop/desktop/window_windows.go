package main

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	wr "github.com/wailsapp/wails/v2/pkg/runtime"
)

// The window is this same program run again. What ties the two together is a pipe: a line in it brings the window to
// the front, and when it closes, because Milop has gone, the window goes too.

var win struct {
	sync.Mutex
	cmd  *exec.Cmd
	pipe io.WriteCloser
}

func openWindow(url, dir, look string) {
	win.Lock()
	defer win.Unlock()
	if win.pipe != nil {
		if _, err := io.WriteString(win.pipe, "ver\n"); err == nil {
			return
		}
	}
	exe, err := os.Executable()
	if err != nil {
		return
	}
	c := exec.Command(exe, "--ventana")
	c.Env = append(os.Environ(), "MILOP_URL="+url, "MILOP_DATOS="+dir, "MILOP_ASPECTO="+look)
	in, err := c.StdinPipe()
	if err != nil {
		return
	}
	if err := c.Start(); err != nil {
		log.Println("window:", err)
		return
	}
	win.cmd, win.pipe = c, in
	go func() {
		_ = c.Wait()
		win.Lock()
		if win.cmd == c {
			win.cmd, win.pipe = nil, nil
		}
		win.Unlock()
	}()
}

// dressWindow gives the edge of the window the colour of the look that has just been chosen.
func dressWindow(look string) {
	win.Lock()
	defer win.Unlock()
	if win.pipe != nil {
		_, _ = io.WriteString(win.pipe, "aspecto "+look+"\n")
	}
}

func windowOpen() bool {
	win.Lock()
	defer win.Unlock()
	return win.pipe != nil
}

func closeWindow() {
	win.Lock()
	c, p := win.cmd, win.pipe
	win.Unlock()
	if p == nil {
		return
	}
	_ = p.Close()
	for range 20 {
		if !windowOpen() {
			return
		}
		time.Sleep(100 * time.Millisecond)
	}
	_ = c.Process.Kill()
}

// frame is the colour of the window behind the page, and of the line around it, for each look.
type frame struct {
	back uint32 // 0xrrggbb
	dark bool
}

func frameOf(look string) frame {
	switch look {
	case "aurora":
		return frame{0x0d0c30, true}
	case "mercurio":
		return frame{0x0f1114, true}
	case "nube":
		return frame{0xdbe9fb, false}
	case "brasa":
		return frame{0x220d13, true}
	case "tinta":
		return frame{0xeff0f3, false}
	}
	return frame{0x06263b, true}
}

// bgr is a colour as Windows wants it.
func bgr(c uint32) int32 { return int32(c&0xff<<16 | c&0xff00 | c>>16) }

// put changes the frame of the window of this process.
func (f frame) put() {
	each := syscall.NewCallback(func(w, _ uintptr) uintptr {
		var pid uint32
		_, _, _ = user32.NewProc("GetWindowThreadProcessId").Call(w, uintptr(unsafe.Pointer(&pid)))
		if pid != uint32(os.Getpid()) {
			return 1
		}
		set := func(what uintptr, v int32) {
			_, _, _ = dwmapi.NewProc("DwmSetWindowAttribute").Call(w, what, uintptr(unsafe.Pointer(&v)), 4)
		}
		dark := int32(0)
		if f.dark {
			dark = 1
		}
		set(20, dark) // immersive dark mode; the colours exist from Windows 11 on
		set(34, bgr(f.back))
		return 1
	})
	_, _, _ = user32.NewProc("EnumWindows").Call(each, 0)
}

// room is the size of the screen without the taskbar, in the units of the library, which do not depend on its scale.
func room() (w, h int) {
	var r struct{ Left, Top, Right, Bottom int32 }
	dpi, _, _ := user32.NewProc("GetDpiForSystem").Call()
	if ok, _, _ := user32.NewProc("SystemParametersInfoW").Call(0x30, 0, uintptr(unsafe.Pointer(&r)), 0); ok == 0 || dpi == 0 {
		return 1360, 860
	}
	return int(r.Right-r.Left) * 96 / int(dpi), int(r.Bottom-r.Top) * 96 / int(dpi)
}

type place struct {
	W, H, X, Y int
	Max        bool
}

func runWindow(to, dir string) {
	u, err := url.Parse(to)
	if err != nil || u.Hostname() != "127.0.0.1" || dir == "" {
		say("Milop", "Abre Milop desde su icono.")
		return
	}
	file := filepath.Join(dir, "ventana.json")
	at := place{W: 1360, H: 860}
	if raw, err := os.ReadFile(file); err == nil {
		_ = json.Unmarshal(raw, &at)
	}
	// Never larger than the screen, nor out of it: the buttons and the place to move it by are at the top.
	w, h := room()
	if at.W >= w && at.H >= h { // a small screen is filled the way of Windows, and there is a smaller size to go back to
		at.Max, at.W, at.H = true, w*85/100, h*85/100
	}
	at.W, at.H = max(min(at.W, w), 420), max(min(at.H, h), 520)
	at.X, at.Y = min(max(at.X, 200-at.W), w-200), min(max(at.Y, 0), h-80)
	state := options.Normal
	if at.Max {
		state = options.Maximised
	}
	look := frameOf(os.Getenv("MILOP_ASPECTO"))
	theme := windows.Light
	if look.dark {
		theme = windows.Dark
	}
	// The first page only leads to the interface, which Milop serves itself.
	page := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, `<!doctype html><title>Milop</title><style>body{margin:0;background:`+fmt.Sprintf("#%06x", look.back)+`}</style><meta http-equiv="refresh" content="0;url=`+strings.ReplaceAll(to, `"`, "")+`">`)
	})
	es := &windows.Messages{
		InstallationRequired: "Milop necesita WebView2, un componente de Microsoft. Pulsa Aceptar para instalarlo; tarda un poco.",
		UpdateRequired:       "Hay que actualizar WebView2, un componente de Microsoft. Pulsa Aceptar para hacerlo; tarda un poco.",
		MissingRequirements:  "Falta un componente", Webview2NotInstalled: "WebView2 no está instalado", Error: "Error",
		FailedToInstall: "No se ha podido instalar. Prueba otra vez.", DownloadPage: "Milop necesita WebView2. Pulsa Aceptar para abrir la página de descarga.",
		PressOKToInstall: "Pulsa Aceptar para instalarlo.", ContactAdmin: "Milop necesita WebView2. Pídeselo a quien administre este ordenador.",
		InvalidFixedWebview2: "La versión de WebView2 no vale.", WebView2ProcessCrash: "La ventana de Milop ha fallado. Ciérrala y ábrela otra vez.",
	}
	err = wails.Run(&options.App{
		// No bar at the top: the page draws the three buttons and moves the window (ui/window.js), and so may speak to it.
		Frameless: true, BindingsAllowedOrigins: u.Scheme + "://" + u.Host,
		Title: "Milop", Width: at.W, Height: at.H, MinWidth: 420, MinHeight: 520, WindowStartState: state,
		BackgroundColour: &options.RGBA{R: uint8(look.back >> 16), G: uint8(look.back >> 8), B: uint8(look.back), A: 255},
		AssetServer:      &assetserver.Options{Handler: page},
		Windows:          &windows.Options{Theme: theme, WebviewUserDataPath: filepath.Join(dir, "WebView2"), Messages: es, IsZoomControlEnabled: true},
		OnStartup: func(ctx context.Context) {
			look.put()
			if at.X != 0 || at.Y != 0 {
				wr.WindowSetPosition(ctx, at.X, at.Y)
			}
			go func() {
				in := bufio.NewScanner(os.Stdin)
				for in.Scan() {
					if look, ok := strings.CutPrefix(in.Text(), "aspecto "); ok {
						frameOf(look).put()
						continue
					}
					wr.WindowUnminimise(ctx)
					wr.WindowShow(ctx)
					wr.WindowSetAlwaysOnTop(ctx, true) // Windows does not let a program step in front by itself
					wr.WindowSetAlwaysOnTop(ctx, false)
				}
				wr.Quit(ctx)
			}()
		},
		OnBeforeClose: func(ctx context.Context) bool {
			p := at
			p.Max = wr.WindowIsMaximised(ctx)
			if !p.Max && !wr.WindowIsMinimised(ctx) {
				p.W, p.H = wr.WindowGetSize(ctx)
				p.X, p.Y = wr.WindowGetPosition(ctx)
			}
			if raw, err := json.Marshal(p); err == nil {
				_ = os.WriteFile(file, raw, 0o600)
			}
			return false
		},
	})
	if err != nil {
		say("Milop", "No se ha podido abrir la ventana: "+err.Error())
	}
}
