// Milop for the computers: the whole assistant in one program.
//
// Started normally it stays by the clock (reminders, mail, sync with the other devices, the door for Alexa) and
// opens its window, which is a second run of this same program (--ventana): closing the window frees its memory and
// leaves the assistant working. On Windows the first run installs it for this user, without asking for administrator
// rights (install_windows.go).
//
// Nothing here needs an account or a server: the data is in the user's own folder, encrypted, and goes to the
// person's other devices directly.
package main

import (
	"bytes"
	"context"
	"crypto/rand"
	_ "embed"
	"errors"
	"flag"
	"fmt"
	"log"
	"net"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	_ "time/tzdata"

	"fyne.io/systray"
	"github.com/atotto/clipboard"

	"github.com/e1caro/torchnep/milop/browser"
	"github.com/e1caro/torchnep/milop/browser/chromium"
	"github.com/e1caro/torchnep/milop/core"
	"github.com/e1caro/torchnep/milop/llama"
	"github.com/e1caro/torchnep/milop/ui"
	"github.com/e1caro/torchnep/milop/voice"
)

type program struct {
	node *core.Node
	box  *voice.Box
	ia   *llama.Engine
	dir  string
	quit chan struct{}
	seen bool // whether the window may be opened (not in tests)
}

func main() {
	var (
		window    = flag.Bool("ventana", false, "solo la ventana (lo usa el propio programa)")
		hidden    = flag.Bool("oculto", false, "arrancar sin abrir la ventana")
		headless  = flag.Bool("sin-ventana", false, "no usar ventana ni icono: escribe la dirección de la interfaz")
		hears     = flag.Bool("voz", false, "solo el oído y la voz (lo usa el propio programa)")
		uninstall = flag.Bool("desinstalar", false, "quitar Milop de este ordenador")
		_         = flag.Bool("instalar", false, "instalar sin preguntar")
		_         = flag.Bool("sin-preguntar", false, "quitar sin preguntar, dejando los datos")
		portable  = flag.Bool("portable", false, "no instalar, solo usar")
		demo      = flag.Bool("demo", false, "llenarlo con cosas inventadas (para las pruebas)")
		dir       = flag.String("datos", "", "carpeta de los datos")
		port      = flag.Int("puerto", 47800, "puerto de la interfaz en este ordenador")
		lan       = flag.Int("puerto-red", 47801, "puerto para tus otros dispositivos")
		alexa     = flag.Int("puerto-alexa", 47802, "puerto para Alexa en este ordenador (-1: ninguno)")
	)
	flag.Parse()
	if *window {
		runWindow(os.Getenv("MILOP_URL"), os.Getenv("MILOP_DATOS"))
		return
	}
	if *hears {
		voice.Engine(os.Stdin, os.Stdout)
		return
	}
	if *uninstall {
		doUninstall()
		return
	}
	custom := *dir != ""
	if !custom {
		if !*portable && !*headless && install() { // the installed copy carries on
			return
		}
		*dir = dataDir()
	}
	if err := os.MkdirAll(*dir, 0o700); err != nil {
		fail("No puedo usar la carpeta de datos", err)
	}
	if !custom && !first() { // it is running already: that one shows its window
		return
	}
	if !*headless {
		keepLog(*dir)
	}
	key, err := deviceKey(*dir)
	if err != nil {
		fail("No puedo abrir la llave de tus datos", err)
	}
	nightDir = *dir
	go morning()
	p := &program{dir: *dir, quit: make(chan struct{}), seen: !*headless}
	host, _ := os.Hostname()
	p.node, err = core.Open(core.Options{
		Dir: *dir, Key: key, Name: friendly(host), Kind: "pc", OS: osName, UIPort: *port, LANPort: *lan, AlexaPort: *alexa, UI: ui.FS,
		Finder:   os.Getenv("MILOP_BUSCADOR"), // for the tests
		Platform: core.Platform{Notify: p.notify, Control: p.control, Stats: stats, MAC: mac, Quit: p.stop, Browser: hands(*dir)},
	})
	if err != nil {
		fail("Milop no ha podido abrir tus datos", err)
	}
	mem := stats()
	p.ia = llama.New(llama.Options{Dir: filepath.Join(*dir, "ia"), Card: mem.Num("vramTotal") * (1 << 20), Memory: mem.Num("memTotal") * (1 << 20), Changed: p.node.EngineChanged, Quiet: quiet, Fix: fixRuntime})
	p.node.SetEngine(p.ia)
	p.ia.Resume()
	p.box = voice.New(filepath.Join(*dir, "voz"), stats().Num("memTotal")*(1<<20), p.node, engine, p.show)
	p.node.SetVoice(p.box)
	p.node.S.Listen(func(l []core.Change) {
		for _, c := range l {
			if c.Col == "settings" && c.ID == "look" {
				go dressWindow(p.look())
			}
		}
	})
	if *demo && custom {
		p.node.Demo()
		time.AfterFunc(7*time.Second, func() {
			p.notify(core.Notice{ID: "demo", Title: "Comida con Tomás", Body: "Hoy a las 14:00, en Casa Lola", View: "agenda"})
		})
	}
	end := make(chan os.Signal, 1)
	signal.Notify(end, os.Interrupt, syscall.SIGTERM)
	go func() {
		select {
		case <-end:
		case <-p.quit:
		}
		if *headless {
			p.box.Close()
			p.ia.Close()
			p.node.CloseWindow()
			p.node.Close()
			os.Exit(0)
		}
		systray.Quit()
	}()
	if *headless {
		fmt.Println(p.node.URL())
		select {}
	}
	onAgain(p.show)
	onQuitAsked(p.stop)
	hotkey(func() {
		p.box.Key()
		p.show()
	}, p.node.SetKeys)
	if !*hidden {
		go p.show()
	}
	systray.Run(p.tray, nil)
	closeWindow()
	p.box.Close()
	p.ia.Close()
	p.node.CloseWindow()
	p.node.Close()
}

// hands opens the window for the errands on the web, with a profile of its own. nil when there is no browser for it.
func hands(dir string) func(context.Context) (core.Browser, error) {
	if !chromium.Can() {
		return nil
	}
	return func(ctx context.Context) (core.Browser, error) {
		w, err := chromium.Start(ctx, filepath.Join(dir, "navegador"))
		if err != nil {
			return nil, err
		}
		return &browser.Window{Driver: w}, nil
	}
}

// engine is this same program run for its voice alone.
func engine() *exec.Cmd {
	exe, _ := os.Executable()
	c := exec.Command(exe, "--voz")
	quiet(c)
	return c
}

func (p *program) stop() {
	select {
	case <-p.quit:
	default:
		close(p.quit)
	}
}

func (p *program) show() { openWindow(p.node.URL(), p.dir, p.look()) }

// look is the one chosen in the interface.
func (p *program) look() string {
	if d := p.node.S.Get("settings", "look"); d != nil {
		return d.Str("mode")
	}
	return ""
}

func (p *program) tray() {
	systray.SetIcon(trayIcon)
	systray.SetTooltip("Milop")
	systray.SetOnTapped(p.show)
	open := systray.AddMenuItem("Abrir Milop", "")
	sum := systray.AddMenuItem("Resumen de hoy", "")
	systray.AddSeparator()
	quit := systray.AddMenuItem("Cerrar del todo", "Sin avisos ni Alexa hasta que lo abras otra vez")
	go func() {
		for {
			select {
			case <-open.ClickedCh:
				p.show()
			case <-sum.ClickedCh:
				p.notify(core.Notice{ID: "resumen", Title: "Hoy", Body: p.node.Briefing(context.Background()), View: "hoy"})
			case <-quit.ClickedCh:
				p.stop()
				return
			case <-p.quit:
				return
			}
		}
	}()
}

func (p *program) notify(n core.Notice) {
	if !p.seen {
		return
	}
	if err := toast(n, func(view string) {
		p.show()
		go func() { // the window may still be opening
			for range 6 {
				time.Sleep(700 * time.Millisecond)
				p.node.Show(view, "")
				if windowOpen() {
					return
				}
			}
		}()
	}); err != nil {
		log.Println("notification:", err)
	}
}

func (p *program) control(action string, args core.Doc) (string, error) {
	switch action {
	case "open":
		return "Abierto", openURL(args.Str("url"))
	case "clip":
		text := args.Str("text")
		if err := clipboard.WriteAll(text); err != nil {
			return "", errors.New("no he podido copiarlo")
		}
		t := strings.TrimSpace(text)
		if strings.HasPrefix(t, "https://") && !strings.ContainsAny(t, " \n\t") {
			_ = openURL(t)
			return "Enviado y abierto", nil
		}
		p.notify(core.Notice{ID: "clip", Title: "Texto copiado", Body: "Ya puedes pegarlo aquí.", View: "hoy"})
		return "Enviado: ya se puede pegar allí", nil
	}
	if action == "app" {
		l, err := startApps()
		if err != nil {
			return "", err
		}
		a := core.FindApp(l, args.Str("name"))
		if a == nil {
			return "", errors.New("no encuentro " + args.Str("name") + " entre los programas de este ordenador")
		}
		return "Abriendo " + a.Name + ".", openApp(a.ID)
	}
	return osControl(action, args)
}

// deviceKey is what the data file is encrypted with. It is random and kept apart from the data, locked to this
// user of this computer where the system can do that.
func deviceKey(dir string) ([]byte, error) {
	path := filepath.Join(dir, "llave")
	if raw, err := os.ReadFile(path); err == nil {
		return unseal(raw)
	} else if !os.IsNotExist(err) {
		return nil, err
	}
	key := make([]byte, 32)
	_, _ = rand.Read(key)
	raw, err := seal(key)
	if err != nil {
		return nil, err
	}
	return key, os.WriteFile(path, raw, 0o600)
}

// keepLog leaves what goes wrong in a file, started again when it has grown.
func keepLog(dir string) {
	path := filepath.Join(dir, "milop.log")
	if st, err := os.Stat(path); err == nil && st.Size() > 1<<20 {
		_ = os.Remove(path)
	}
	if f, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600); err == nil {
		log.SetOutput(f)
	}
}

func fail(what string, err error) {
	log.Println(what+":", err)
	say("Milop", what+": "+err.Error()+".")
	os.Exit(1)
}

// friendly turns DESKTOP-4F2K into something one would say.
func friendly(host string) string {
	low := strings.ToLower(host)
	switch {
	case host == "" || strings.HasPrefix(low, "desktop-") || strings.HasPrefix(low, "win-"):
		return "Ordenador"
	case strings.HasPrefix(low, "laptop-"):
		return "Portátil"
	}
	return strings.TrimSuffix(host, ".local")
}

// mac is the network card other devices can wake this computer by.
func mac() string {
	ifs, _ := net.Interfaces()
	for _, i := range ifs {
		if i.Flags&net.FlagUp == 0 || i.Flags&net.FlagLoopback != 0 || len(i.HardwareAddr) != 6 || bytes.Equal(i.HardwareAddr, make([]byte, 6)) {
			continue
		}
		low := strings.ToLower(i.Name)
		if strings.HasPrefix(low, "vethernet") || strings.HasPrefix(low, "docker") || strings.HasPrefix(low, "br-") || strings.HasPrefix(low, "veth") || strings.Contains(low, "virtual") || strings.Contains(low, "vmware") {
			continue
		}
		as, _ := i.Addrs()
		for _, a := range as {
			if in, ok := a.(*net.IPNet); ok && in.IP.IsPrivate() && in.IP.To4() != nil {
				return i.HardwareAddr.String()
			}
		}
	}
	return ""
}
