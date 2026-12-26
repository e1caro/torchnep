package main

import (
	"bytes"
	_ "embed"
	"encoding/xml"
	"errors"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"

	"git.sr.ht/~jackmordaunt/go-toast/v2/wintoast"
	"golang.org/x/sys/windows"

	"github.com/e1caro/torchnep/milop/core"
)

const osName = "windows"

//go:embed winres/tray.ico
var trayIcon []byte

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	dwmapi   = windows.NewLazySystemDLL("dwmapi.dll")
	powrprof = windows.NewLazySystemDLL("powrprof.dll")
)

func home() string { return os.Getenv("USERPROFILE") }

func dataDir() string { return filepath.Join(os.Getenv("LOCALAPPDATA"), "Milop") }

func text16(s string) *uint16 {
	p, _ := windows.UTF16PtrFromString(strings.ReplaceAll(s, "\x00", ""))
	return p
}

func say(title, text string) {
	_, _ = windows.MessageBox(0, text16(text), text16(title), windows.MB_OK|windows.MB_ICONINFORMATION|windows.MB_SETFOREGROUND)
}

func yes(title, text string) bool {
	r, _ := windows.MessageBox(0, text16(text), text16(title), windows.MB_YESNO|windows.MB_ICONQUESTION|windows.MB_SETFOREGROUND)
	return r == 6
}

// quiet keeps a console from flashing up for the small tools Milop asks things of.
func quiet(c *exec.Cmd) {
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: windows.CREATE_NO_WINDOW}
}

// ---- the key of the data, locked by Windows to this user of this computer ----

func seal(key []byte) ([]byte, error) { return protect(key, true) }

func unseal(raw []byte) ([]byte, error) { return protect(raw, false) }

func protect(in []byte, lock bool) ([]byte, error) {
	if len(in) == 0 {
		return nil, errors.New("la llave está vacía")
	}
	var out windows.DataBlob
	src := windows.DataBlob{Size: uint32(len(in)), Data: &in[0]}
	var err error
	if lock {
		err = windows.CryptProtectData(&src, text16("Milop"), nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &out)
	} else {
		err = windows.CryptUnprotectData(&src, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &out)
	}
	if err != nil {
		return nil, err
	}
	defer func() { _, _ = windows.LocalFree(windows.Handle(unsafe.Pointer(out.Data))) }()
	return bytes.Clone(unsafe.Slice(out.Data, out.Size)), nil
}

// ---- one at a time ----

const (
	evShow = `Local\MilopMostrar`
	evQuit = `Local\MilopSalir`
)

var showEvent, quitEvent windows.Handle

func first() bool {
	h, err := windows.CreateEvent(nil, 0, 0, text16(evShow))
	if errors.Is(err, windows.ERROR_ALREADY_EXISTS) {
		_ = windows.SetEvent(h)
		return false
	}
	showEvent = h
	quitEvent, _ = windows.CreateEvent(nil, 0, 0, text16(evQuit))
	return true
}

// onAgain runs show when Milop is opened while it is already running, and leaves when a newer version asks.
func onAgain(show func()) {
	go func() {
		for {
			if r, _ := windows.WaitForSingleObject(showEvent, windows.INFINITE); r != windows.WAIT_OBJECT_0 {
				return
			}
			show()
		}
	}()
}

func onQuitAsked(stop func()) {
	go func() {
		if r, _ := windows.WaitForSingleObject(quitEvent, windows.INFINITE); r == windows.WAIT_OBJECT_0 {
			stop()
		}
	}()
}

// askQuit closes the Milop that is running and waits for it to be gone.
func askQuit() {
	h, err := windows.OpenEvent(windows.EVENT_MODIFY_STATE, false, text16(evQuit))
	if err != nil {
		return
	}
	_ = windows.SetEvent(h)
	_ = windows.CloseHandle(h)
	for range 80 {
		h, err := windows.OpenEvent(windows.EVENT_MODIFY_STATE, false, text16(evQuit))
		if err != nil {
			return
		}
		_ = windows.CloseHandle(h)
		time.Sleep(150 * time.Millisecond)
	}
}

// hotkey opens the window from any program, with the first of these keys that no other program has taken. It tells which.
func hotkey(show func(), told func(string)) {
	go func() {
		runtime.LockOSThread()
		const alt, ctrl, shift, noRepeat, space = 0x1, 0x2, 0x4, 0x4000, 0x20
		got := ""
		for _, k := range []struct {
			name      string
			with, key uintptr
		}{{"Ctrl + Alt + Espacio", ctrl | alt, space}, {"Ctrl + Alt + M", ctrl | alt, 'M'}, {"Ctrl + Alt + Mayús + Espacio", ctrl | alt | shift, space}} {
			r, _, err := user32.NewProc("RegisterHotKey").Call(0, 1, k.with|noRepeat, k.key)
			if r != 0 {
				got = k.name
				break
			}
			log.Printf("%s is taken: %v", k.name, err)
		}
		if got == "" {
			return
		}
		told(got)
		var msg struct {
			Window  windows.Handle
			Message uint32
			W, L    uintptr
			Time    uint32
			X, Y    int32
			_       uint32
		}
		get := user32.NewProc("GetMessageW")
		for {
			if r, _, _ := get.Call(uintptr(unsafe.Pointer(&msg)), 0, 0, 0); int32(r) <= 0 {
				return
			}
			if msg.Message == 0x0312 {
				show()
			}
		}
	}()
}

// ---- notifications ----

const appID = "Milop.Asistente"

var toastOnce sync.Once
var toastClick func(string)

func esc(s string) string {
	var b strings.Builder
	_ = xml.EscapeText(&b, []byte(s))
	return b.String()
}

// toast shows a Windows notification. The library's way out through PowerShell when that fails is not used: the
// text comes from messages other people write.
func toast(n core.Notice, click func(view string)) error {
	toastClick = click
	toastOnce.Do(func() {
		icon := filepath.Join(dataDir(), "icon.png")
		_ = os.MkdirAll(dataDir(), 0o700)
		_ = os.WriteFile(icon, iconPNG, 0o600)
		if err := wintoast.SetAppData(wintoast.AppData{AppID: appID, GUID: "{6B0A5C7E-3C1D-4E58-9B7A-2F1E0D9C8A41}", IconPath: icon}); err != nil {
			log.Println("notifications:", err)
		}
		if k, err := openKey(`Software\Classes\AppUserModelId\` + appID); err == nil {
			_ = k.SetStringValue("DisplayName", "Milop")
			_ = k.Close()
		}
		wintoast.SetActivationCallback(func(_, args string, _ []wintoast.UserData) {
			if f := toastClick; f != nil {
				go f(strings.TrimPrefix(args, "ver:"))
			}
		})
	})
	kind, sound := "", ""
	if n.Ring { // it stays and sounds until somebody stops it
		kind = ` scenario="alarm"`
		sound = `<actions><action activationType="foreground" content="Parar" arguments="ver:"/></actions><audio src="ms-winsoundevent:Notification.Looping.Alarm" loop="true"/>`
	}
	body := `<toast activationType="foreground"` + kind + ` launch="ver:` + esc(n.View) + `"><visual><binding template="ToastGeneric"><text>` + esc(n.Title) + `</text><text>` + esc(n.Body) + `</text></binding></visual>` + sound + `</toast>`
	return wintoast.Push(appID, body)
}

// ---- doing things ----

func openURL(u string) error {
	if err := windows.ShellExecute(0, text16("open"), text16(u), nil, nil, windows.SW_SHOWNORMAL); err != nil {
		return errors.New("no se ha podido abrir")
	}
	return nil
}

func key(vk uintptr) {
	k := user32.NewProc("keybd_event")
	_, _, _ = k.Call(vk, 0, 0, 0)
	_, _, _ = k.Call(vk, 0, 2, 0)
}

// fixRuntime puts in Microsoft's Visual C++ libraries, which most computers have already.
func fixRuntime() error {
	c := exec.Command("winget", "install", "--exact", "--id", "Microsoft.VCRedist.2015+.x64", "--accept-source-agreements", "--accept-package-agreements")
	c.SysProcAttr = &syscall.SysProcAttr{CreationFlags: windows.CREATE_NEW_CONSOLE}
	if err := c.Start(); err != nil {
		return openURL("https://aka.ms/vs/17/release/vc_redist.x64.exe")
	}
	go func() { _ = c.Wait() }()
	return nil
}

// startApps are the programs of the Start menu, with the name Windows gives them to be opened.
func startApps() ([]core.App, error) {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command",
		"[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-StartApps | ForEach-Object { $_.Name + [char]9 + $_.AppID }")
	quiet(c)
	raw, err := c.Output()
	if err != nil {
		return nil, errors.New("Windows no me ha dicho qué programas hay")
	}
	return core.ReadApps(string(raw)), nil
}

func openApp(id string) error {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "explorer.exe"), `shell:AppsFolder\`+id)
	if err := c.Start(); err != nil {
		return errors.New("Windows no lo ha abierto")
	}
	go func() { _ = c.Wait() }()
	return nil
}

func osControl(action string, args core.Doc) (string, error) {
	run := func(done string, name string, args ...string) (string, error) {
		c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", name), args...)
		quiet(c)
		if err := c.Run(); err != nil {
			return "", errors.New("Windows no me ha dejado hacerlo")
		}
		return done, nil
	}
	const note = "Lo ha pedido Milop. Para cancelarlo, di «cancela el apagado» o usa Milop en otro dispositivo."
	secs := "60"
	if s := args.Num("in"); s > 60 {
		secs = strconv.Itoa(int(s))
	}
	soon := func(what string) string {
		if secs == "60" {
			return what + " en un minuto"
		}
		return what + " a las " + time.Now().Add(time.Duration(args.Num("in"))*time.Second).Format("15:04")
	}
	switch action {
	case "dark":
		return goDark(append([]darkness{screens{}}, asDarkness(lights())...), untilTouched)
	case "bright":
		return goBright(func() bool {
			wakeScreens()
			backlight.light()
			all := lights()
			lightsOn(all)
			return len(all) > 0
		})
	case "lock":
		if r, _, _ := user32.NewProc("LockWorkStation").Call(); r == 0 {
			return "", errors.New("Windows no me ha dejado bloquearlo")
		}
		return "Bloqueado", nil
	case "sleep":
		time.AfterFunc(1500*time.Millisecond, func() { _, _, _ = powrprof.NewProc("SetSuspendState").Call(0, 0, 0) })
		return "Se suspende ahora", nil
	case "shutdown":
		return run(soon("Se apagará"), "shutdown.exe", "/s", "/t", secs, "/c", note)
	case "restart":
		return run(soon("Se reiniciará"), "shutdown.exe", "/r", "/t", secs, "/c", note)
	case "abort":
		return run("Cancelado", "shutdown.exe", "/a")
	case "volup", "voldown":
		vk := uintptr(0xAF)
		if action == "voldown" {
			vk = 0xAE
		}
		for range 5 { // two points each
			key(vk)
		}
		if action == "voldown" {
			return "Volumen bajado", nil
		}
		return "Volumen subido", nil
	case "volume": // down to nothing and up again: there is no key for a level
		level := min(100, max(0, int(args.Num("level"))))
		for range 50 {
			key(0xAE)
		}
		for range (level + 1) / 2 {
			key(0xAF)
		}
		return "Volumen al " + strconv.Itoa((level+1)/2*2) + " %", nil
	case "shot": // Windows key and Print Screen
		k := user32.NewProc("keybd_event")
		for _, x := range [][2]uintptr{{0x5B, 1}, {0x2C, 1}, {0x2C, 3}, {0x5B, 3}} { // 1: an extended key, 2: it is let go
			_, _, _ = k.Call(x[0], 0, x[1], 0)
		}
		return "Captura guardada en Imágenes, en la carpeta de capturas de pantalla", nil
	case "mute":
		key(0xAD)
		return "Hecho", nil
	case "play":
		key(0xB3)
		return "Hecho", nil
	case "next":
		key(0xB0)
		return "Hecho", nil
	case "prev":
		key(0xB1)
		return "Hecho", nil
	case "stop":
		key(0xB3) // the key to pause: the one to stop forgets where it was
		return "Hecho", nil
	case "ollama":
		c := exec.Command("winget", "install", "--exact", "--id", "Ollama.Ollama", "--accept-source-agreements", "--accept-package-agreements")
		c.SysProcAttr = &syscall.SysProcAttr{CreationFlags: windows.CREATE_NEW_CONSOLE}
		if err := c.Start(); err != nil {
			return "Descárgalo de su página e instálalo", openURL("https://ollama.com/download")
		}
		go func() { _ = c.Wait() }()
		return "Se está instalando en otra ventana. Cuando acabe, elige aquí un modelo.", nil
	}
	return "", errors.New("este ordenador no puede hacerlo")
}
