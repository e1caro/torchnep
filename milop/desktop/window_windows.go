package main

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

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

func openWindow(url, dir string) {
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
	c.Env = append(os.Environ(), "MILOP_URL="+url, "MILOP_DATOS="+dir)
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
	at.W, at.H = max(at.W, 420), max(at.H, 520)
	state := options.Normal
	if at.Max {
		state = options.Maximised
	}
	// The first page only leads to the interface, which Milop serves itself.
	page := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, `<!doctype html><title>Milop</title><style>body{margin:0;background:#e4ebf1}@media(prefers-color-scheme:dark){body{background:#0a1a2c}}</style><meta http-equiv="refresh" content="0;url=`+strings.ReplaceAll(to, `"`, "")+`">`)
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
		Title: "Milop", Width: at.W, Height: at.H, MinWidth: 420, MinHeight: 520, WindowStartState: state,
		BackgroundColour: &options.RGBA{R: 228, G: 235, B: 241, A: 255},
		AssetServer:      &assetserver.Options{Handler: page},
		Windows: &windows.Options{Theme: windows.SystemDefault, WebviewUserDataPath: filepath.Join(dir, "WebView2"), Messages: es, IsZoomControlEnabled: true,
			CustomTheme: &windows.ThemeSettings{LightModeTitleBar: windows.RGB(228, 235, 241), LightModeTitleText: windows.RGB(16, 36, 62), DarkModeTitleBar: windows.RGB(10, 26, 44), DarkModeTitleText: windows.RGB(233, 241, 248)}},
		OnStartup: func(ctx context.Context) {
			if at.X != 0 || at.Y != 0 {
				wr.WindowSetPosition(ctx, at.X, at.Y)
			}
			go func() {
				in := bufio.NewScanner(os.Stdin)
				for in.Scan() {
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
