package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"

	_ "embed"

	"github.com/e1caro/torchnep/milop/core"
)

const osName = "linux"

//go:embed winres/icon.png
var trayIcon []byte

var lock *os.File

func home() string { h, _ := os.UserHomeDir(); return h }

func dataDir() string {
	if d := os.Getenv("XDG_DATA_HOME"); d != "" {
		return filepath.Join(d, "milop")
	}
	return filepath.Join(home(), ".local", "share", "milop")
}

func quiet(*exec.Cmd) {}

var fixRuntime func() error // nothing is lacking here

func seal(key []byte) ([]byte, error)   { return key, nil } // the file is for this user only
func unseal(raw []byte) ([]byte, error) { return raw, nil }

func say(title, text string) {
	fmt.Fprintln(os.Stderr, title+": "+text)
	_ = exec.Command("notify-send", "--", title, text).Run()
}

func first() bool {
	_ = os.MkdirAll(dataDir(), 0o700)
	f, err := os.OpenFile(filepath.Join(dataDir(), "abierto"), os.O_CREATE|os.O_RDWR, 0o600)
	if err != nil {
		return true
	}
	if syscall.Flock(int(f.Fd()), syscall.LOCK_EX|syscall.LOCK_NB) != nil {
		say("Milop", "Ya está abierto: búscalo en el icono junto al reloj.")
		return false
	}
	lock = f
	return true
}

func onAgain(func())              {}
func onQuitAsked(func())          {}
func hotkey(func(), func(string)) {}

// install leaves Milop in the menu and starting with the session, from wherever the file is.
func install() bool {
	exe, err := os.Executable()
	if err != nil {
		return false
	}
	entry := func(args string) string {
		return "[Desktop Entry]\nType=Application\nName=Milop\nComment=Tu asistente\nExec=\"" + exe + "\"" + args + "\nIcon=" + filepath.Join(dataDir(), "icon.png") + "\nTerminal=false\nCategories=Utility;\n"
	}
	_ = os.MkdirAll(dataDir(), 0o700)
	_ = os.WriteFile(filepath.Join(dataDir(), "icon.png"), trayIcon, 0o600)
	for path, text := range map[string]string{filepath.Join(home(), ".local/share/applications/milop.desktop"): entry(""), filepath.Join(home(), ".config/autostart/milop.desktop"): entry(" --oculto")} {
		if have, err := os.ReadFile(path); err == nil && string(have) == text {
			continue
		}
		if os.MkdirAll(filepath.Dir(path), 0o755) == nil {
			_ = os.WriteFile(path, []byte(text), 0o644)
		}
	}
	return false
}

func doUninstall() {
	_ = os.Remove(filepath.Join(home(), ".local/share/applications/milop.desktop"))
	_ = os.Remove(filepath.Join(home(), ".config/autostart/milop.desktop"))
	fmt.Println("Milop ya no está en el menú ni arranca solo. Tus datos siguen en " + dataDir() + ": bórralos si no los quieres.")
}

func toast(n core.Notice, _ func(string)) error {
	if n.Ring {
		return exec.Command("notify-send", "-a", "Milop", "-u", "critical", "-h", "string:sound-name:alarm-clock-elapsed", "--", n.Title, n.Body).Run()
	}
	return exec.Command("notify-send", "-a", "Milop", "--", n.Title, n.Body).Run()
}

func openURL(u string) error {
	if exec.Command("xdg-open", u).Start() != nil {
		return errors.New("no encuentro ningún navegador")
	}
	return nil
}

// startApps are the programs of the menu.
func startApps() ([]core.App, error) {
	var out []core.App
	for _, dir := range []string{filepath.Join(home(), ".local/share/applications"), "/usr/local/share/applications", "/usr/share/applications", "/var/lib/flatpak/exports/share/applications", "/var/lib/snapd/desktop/applications"} {
		files, _ := filepath.Glob(filepath.Join(dir, "*.desktop"))
		for _, f := range files {
			raw, err := os.ReadFile(f)
			if err != nil || strings.Contains(string(raw), "\nNoDisplay=true") {
				continue
			}
			name := ""
			for _, l := range strings.Split(string(raw), "\n") {
				if strings.HasPrefix(l, "Name[es]=") || name == "" && strings.HasPrefix(l, "Name=") {
					_, name, _ = strings.Cut(l, "=")
				}
			}
			out = append(out, core.App{Name: name, ID: strings.TrimSuffix(filepath.Base(f), ".desktop")})
		}
	}
	return out, nil
}

func openApp(id string) error {
	if exec.Command("gtk-launch", id).Start() != nil {
		return errors.New("no he podido abrirlo")
	}
	return nil
}

func try(done string, cmds ...string) (string, error) {
	for _, c := range cmds {
		f := strings.Fields(c)
		if exec.Command(f[0], f[1:]...).Run() == nil {
			return done, nil
		}
	}
	return "", errors.New("este ordenador no me deja hacerlo")
}

func osControl(action string, args core.Doc) (string, error) {
	mins := strconv.Itoa(max(1, int(args.Num("in")+59)/60))
	soon := " en un minuto"
	if mins != "1" {
		soon = " en " + mins + " minutos"
	}
	switch action {
	case "dark":
		return goDark([]darkness{screens{}}, untilTouched)
	case "bright":
		return goBright(func() bool { wakeScreens(); return false })
	case "lock":
		return try("Bloqueado", "loginctl lock-session", "xdg-screensaver lock")
	case "sleep":
		return try("Suspendido", "systemctl suspend")
	case "shutdown":
		return try("Se apagará"+soon, "shutdown -h +"+mins)
	case "restart":
		return try("Se reiniciará"+soon, "shutdown -r +"+mins)
	case "abort":
		return try("Cancelado", "shutdown -c")
	case "volup":
		return try("Volumen subido", "wpctl set-volume @DEFAULT_AUDIO_SINK@ 6%+", "pactl set-sink-volume @DEFAULT_SINK@ +6%")
	case "voldown":
		return try("Volumen bajado", "wpctl set-volume @DEFAULT_AUDIO_SINK@ 6%-", "pactl set-sink-volume @DEFAULT_SINK@ -6%")
	case "volume":
		v := strconv.Itoa(min(100, max(0, int(args.Num("level"))))) + "%"
		return try("Volumen al "+strings.TrimSuffix(v, "%")+" %", "wpctl set-volume @DEFAULT_AUDIO_SINK@ "+v, "pactl set-sink-volume @DEFAULT_SINK@ "+v)
	case "shot":
		home, _ := os.UserHomeDir()
		f := filepath.Join(home, "captura-"+time.Now().Format("2006-01-02-150405")+".png")
		return try("Captura guardada en "+f, "gnome-screenshot -f "+f, "spectacle -b -n -o "+f, "grim "+f, "scrot "+f)
	case "mute":
		return try("Hecho", "wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle", "pactl set-sink-mute @DEFAULT_SINK@ toggle")
	case "play":
		return try("Hecho", "playerctl play-pause")
	case "stop":
		return try("Hecho", "playerctl pause")
	case "next":
		return try("Hecho", "playerctl next")
	case "prev":
		return try("Hecho", "playerctl previous")
	case "ollama":
		return "", errors.New("en Linux se instala con la orden que da su página")
	}
	return "", errors.New("este ordenador no puede hacerlo")
}

// ---- the window: a browser one without its bars, or a tab ----

func runWindow(string, string) {}
func windowOpen() bool         { return true }
func closeWindow()             {}
func dressWindow(string)       {}

func openWindow(url, dir, _ string) {
	for _, b := range []string{"google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"} {
		if path, err := exec.LookPath(b); err == nil {
			c := exec.Command(path, "--app="+url, "--user-data-dir="+filepath.Join(dir, "ventana"), "--no-first-run", "--no-default-browser-check", "--class=Milop")
			if c.Start() == nil {
				go func() { _ = c.Wait() }()
				return
			}
		}
	}
	_ = openURL(url)
}

// ---- the screens, off and on ----

const mutter = "busctl --user set-property org.gnome.Mutter.DisplayConfig /org/gnome/Mutter/DisplayConfig org.gnome.Mutter.DisplayConfig PowerSaveMode i "

type screens struct{}

func (screens) off() (func(), string, error) {
	_, err := try("", mutter+"3", "kscreen-doctor --dpms off", "xset dpms force off")
	if err != nil {
		return nil, "", errors.New("este ordenador no me deja apagar la pantalla")
	}
	return wakeScreens, "pantallas", nil
}

func wakeScreens() {
	_, _ = try("", mutter+"0", "kscreen-doctor --dpms on", "xset dpms force on")
}

// untilTouched comes back when the screens are on again. Only X tells.
func untilTouched(stop func() bool) {
	time.Sleep(2 * time.Second)
	waitFor(2*time.Second, func() bool {
		out, _ := exec.Command("xset", "q").Output()
		return strings.Contains(string(out), "Monitor is On")
	}, stop)
}

func undim() {}

func lights() []found { return nil } // for now, only on Windows
