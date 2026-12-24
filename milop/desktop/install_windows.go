package main

import (
	"bytes"
	_ "embed"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"slices"
	"strings"
	"syscall"
	"time"

	"github.com/go-ole/go-ole"
	"github.com/go-ole/go-ole/oleutil"
	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"

	"github.com/e1caro/torchnep/milop/core"
)

//go:embed winres/icon.png
var iconPNG []byte

const (
	runKey       = `Software\Microsoft\Windows\CurrentVersion\Run`
	uninstallKey = `Software\Microsoft\Windows\CurrentVersion\Uninstall\Milop`
)

func installed() string {
	return filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "Milop", "Milop.exe")
}

func openKey(path string) (registry.Key, error) {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, path, registry.SET_VALUE)
	return k, err
}

func shortcuts() []string {
	return []string{filepath.Join(os.Getenv("APPDATA"), `Microsoft\Windows\Start Menu\Programs\Milop.lnk`), filepath.Join(known(windows.FOLDERID_Desktop, filepath.Join(home(), "Desktop")), "Milop.lnk")}
}

// known finds a folder where it really is: OneDrive moves the desktop.
func known(id *windows.KNOWNFOLDERID, otherwise string) string {
	if p, err := windows.KnownFolderPath(id, 0); err == nil {
		return p
	}
	return otherwise
}

// install puts Milop in this user's programs the first time, or a newer version over the old one. It answers true when
// the installed copy has taken over and this run is over.
func install() bool {
	exe, err := os.Executable()
	if err != nil {
		return false
	}
	to := installed()
	if strings.EqualFold(filepath.Clean(exe), to) {
		return false
	}
	mine, err := os.ReadFile(exe)
	if err != nil {
		return false
	}
	have, _ := os.ReadFile(to)
	auto := slices.Contains(os.Args[1:], "--instalar") || slices.Contains(os.Args[1:], "-instalar")
	if !bytes.Equal(have, mine) {
		q := "¿Instalar Milop en este ordenador?\n\nSe instala solo para tu usuario, sin permisos de administrador, y arranca con Windows para poder avisarte. Tus datos se quedan aquí, cifrados."
		if len(have) > 0 {
			q = "¿Actualizar Milop a la versión " + core.Version + "?\n\nTus datos no cambian."
		}
		if !auto && !yes("Milop", q) {
			return true
		}
		askQuit()
		if err := replace(to, mine); err != nil {
			say("Milop", "No se ha podido instalar: "+err.Error())
			return true
		}
	}
	if err := register(to, len(mine)); err != nil {
		log.Println("install:", err)
	}
	// Windows keeps the icons it has drawn: this makes it draw them again.
	_, _, _ = windows.NewLazySystemDLL("shell32.dll").NewProc("SHChangeNotify").Call(0x08000000, 0, 0, 0)
	c := exec.Command(to)
	c.Dir = filepath.Dir(to)
	if err := c.Start(); err != nil {
		say("Milop", "Está instalado, pero no se ha podido abrir: "+err.Error())
	}
	return true
}

func replace(to string, data []byte) error {
	if err := os.MkdirAll(filepath.Dir(to), 0o755); err != nil {
		return err
	}
	tmp := to + ".nuevo"
	if err := os.WriteFile(tmp, data, 0o755); err != nil {
		return err
	}
	var err error
	for range 20 { // the old one may still be closing
		if err = os.Rename(tmp, to); err == nil {
			return nil
		}
		time.Sleep(300 * time.Millisecond)
	}
	_ = os.Remove(tmp)
	return err
}

func register(exe string, size int) error {
	var errs []string
	for _, l := range shortcuts() {
		if err := shortcut(l, exe); err != nil {
			errs = append(errs, err.Error())
		}
	}
	if k, err := openKey(runKey); err == nil {
		_ = k.SetStringValue("Milop", `"`+exe+`" --oculto`)
		_ = k.Close()
	}
	if k, err := openKey(uninstallKey); err == nil {
		for n, v := range map[string]string{"DisplayName": "Milop", "DisplayVersion": core.Version, "DisplayIcon": exe, "InstallLocation": filepath.Dir(exe), "UninstallString": `"` + exe + `" --desinstalar`, "Publisher": "Milop"} {
			_ = k.SetStringValue(n, v)
		}
		_ = k.SetDWordValue("NoModify", 1)
		_ = k.SetDWordValue("NoRepair", 1)
		_ = k.SetDWordValue("EstimatedSize", uint32(size/1024))
		_ = k.Close()
	}
	if len(errs) > 0 {
		return fmt.Errorf("shortcuts: %s", strings.Join(errs, "; "))
	}
	return nil
}

func shortcut(link, exe string) error {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if err := ole.CoInitializeEx(0, ole.COINIT_APARTMENTTHREADED); err == nil {
		defer ole.CoUninitialize()
	}
	u, err := oleutil.CreateObject("WScript.Shell")
	if err != nil {
		return err
	}
	defer u.Release()
	sh, err := u.QueryInterface(ole.IID_IDispatch)
	if err != nil {
		return err
	}
	defer sh.Release()
	v, err := oleutil.CallMethod(sh, "CreateShortcut", link)
	if err != nil {
		return err
	}
	l := v.ToIDispatch()
	defer l.Release()
	for n, s := range map[string]string{"TargetPath": exe, "WorkingDirectory": filepath.Dir(exe), "IconLocation": exe + ",0", "Description": "Tu asistente"} {
		if _, err := oleutil.PutProperty(l, n, s); err != nil {
			return err
		}
	}
	_, err = oleutil.CallMethod(l, "Save")
	return err
}

func doUninstall() {
	auto := slices.Contains(os.Args[1:], "--sin-preguntar")
	if !auto && !yes("Milop", "¿Quitar Milop de este ordenador?\n\nDejará de avisarte y de sincronizar con tus otros dispositivos.") {
		return
	}
	askQuit()
	for _, l := range shortcuts() {
		_ = os.Remove(l)
	}
	if k, err := openKey(runKey); err == nil {
		_ = k.DeleteValue("Milop")
		_ = k.Close()
	}
	_ = registry.DeleteKey(registry.CURRENT_USER, uninstallKey)
	_ = registry.DeleteKey(registry.CURRENT_USER, `Software\Classes\AppUserModelId\`+appID)
	if !auto && yes("Milop", "¿Borrar también tus datos de este ordenador?\n\nSi tienes Milop en otro dispositivo, allí no se borra nada.") {
		if err := os.RemoveAll(dataDir()); err != nil {
			say("Milop", "Algo de "+dataDir()+" no se ha podido borrar. Bórralo a mano.")
		}
	}
	// A program cannot delete itself while it runs: this waits two seconds and does.
	dir := filepath.Dir(installed())
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "cmd.exe"))
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: windows.CREATE_NO_WINDOW, CmdLine: `cmd.exe /d /c ping -n 3 127.0.0.1 >nul & del /q "` + installed() + `" & rmdir "` + dir + `"`}
	c.Dir = os.TempDir()
	_ = c.Start()
	if !auto {
		say("Milop", "Milop ya no está en este ordenador.")
	}
}
