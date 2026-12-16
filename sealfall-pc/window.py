"""Sealfall's own window on the PC: the game page in a program window, with no Windows title bar.

The page fills the whole window. The minimise, maximise and close buttons are drawn by the page, top right,
in the game's own colours. Drag the top strip to move the window, double-click it to maximise; the edges resize it and it snaps like any other window. F11
switches full screen. Links that leave the game open in the program Windows uses for them.

The window keeps its own storage (saved duels, collection, sign-in) apart from any browser, and tells the
page it is the PC program (the words "SealfallPC/1" in its browser name), so the page shows its PC layout.

usage:
    pythonw Sealfall.pyw                      the normal way to open the game (this file is used by it)
    python window.py URL                      open another address in the same window (for tests)
    python window.py --help
"""
import argparse
import sys
from pathlib import Path

from PySide6.QtCore import QEvent, Qt, QUrl
from PySide6.QtGui import QColor, QDesktopServices, QIcon
from PySide6.QtNetwork import QLocalServer, QLocalSocket
from PySide6.QtWebEngineCore import (QWebEnginePage, QWebEnginePermission, QWebEngineProfile, QWebEngineScript,
                                     QWebEngineSettings)
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QApplication, QMainWindow

ICON = Path(__file__).resolve().parent / "sealfall_v2.ico"
NAME = "Sealfall"
APP_ID = "Sealfall.Desktop"
HOME = "https://e1caro.github.io/torchnep/sealfall/"
LOOK = {"dark": ("#2a2018", 0x0018202A, 0x0018202A, 1), "light": ("#f3e9d2", 0x00D2E9F3, 0x009CBDCD, 0)}
OFFLINE = """<!doctype html><meta charset="utf-8"><title>Sealfall</title><style>html,body{height:100%;margin:0}
body{display:grid;place-items:center;background:#2a2018;color:#f3e9d2;font:17px/1.5 "Segoe UI",system-ui,sans-serif;text-align:center}
a{display:inline-block;margin-top:18px;padding:10px 26px;border:1px solid #cdbd9c;border-radius:6px;color:#f3e9d2;text-decoration:none}
a:hover{background:rgba(243,233,210,.14)}div{max-width:420px;padding:24px}:root{--appwin-ink:#f3e9d2}</style>
<body data-drag><div><h2>Sealfall cannot reach the game</h2><p>The first start needs the internet. After that the game also opens without it.</p>
<a href="HOME">Try again</a></div>"""
SAY = "\u0001appwin:"
KIT_JS = r"""
(() => {
  if (window.__appwin) return;
  window.__appwin = true;
  const say = m => console.log("\u0001appwin:" + m);
  const ICON = {
    min: '<svg viewBox="0 0 10 10"><path d="M0 5.5h10"/></svg>',
    max: '<svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9"/></svg>',
    back: '<svg viewBox="0 0 10 10"><rect x=".5" y="2.5" width="7" height="7"/><path d="M2.5 2.5V.5h7v7h-2"/></svg>',
    close: '<svg viewBox="0 0 10 10"><path d="M.5 .5l9 9M9.5 .5l-9 9"/></svg>'
  };
  const css = document.createElement("style");
  css.textContent = `
    :root { --appwin-h: 36px; --appwin-w: 138px; }
    #appwin { position: fixed; top: 0; right: 0; height: var(--appwin-h); display: flex; z-index: 2147483647; }
    #appwin button { all: unset; box-sizing: border-box; width: 46px; height: 100%; display: grid; place-items: center;
      color: var(--appwin-ink, inherit); cursor: default; transition: background-color .1s linear; }
    #appwin button:hover { background: var(--appwin-hover, rgba(128, 128, 128, .2)); }
    #appwin button:active { background: var(--appwin-press, rgba(128, 128, 128, .3)); }
    #appwin button.close:hover { background: #c42b1c; color: #fff; }
    #appwin button.close:active { background: #b22a1b; color: #fff; }
    #appwin svg { width: 10px; height: 10px; fill: none; stroke: currentColor; stroke-width: 1; shape-rendering: crispEdges; }
    #appwin button:focus-visible { outline: 1px solid currentColor; outline-offset: -3px; }
  `;
  const bar = document.createElement("div");
  bar.id = "appwin";
  bar.innerHTML = `<button type="button" class="min" aria-label="Minimise">${ICON.min}</button>` +
    `<button type="button" class="max" aria-label="Maximise">${ICON.max}</button>` +
    `<button type="button" class="close" aria-label="Close">${ICON.close}</button>`;
  bar.addEventListener("mousedown", e => e.stopPropagation());
  bar.querySelector(".min").onclick = () => say("min");
  bar.querySelector(".max").onclick = () => say("max");
  bar.querySelector(".close").onclick = () => say("close");
  window.__appwinState = big => {
    const b = bar.querySelector(".max");
    b.innerHTML = big ? ICON.back : ICON.max;
    b.setAttribute("aria-label", big ? "Restore" : "Maximise");
    document.documentElement.classList.toggle("appwin-max", !!big);
  };
  const add = () => {
    (document.head || document.documentElement).appendChild(css);
    document.body.appendChild(bar);
    document.documentElement.classList.add("appwin");
    say("ready");
  };
  const wait = () => document.body ? add() : setTimeout(wait, 15);
  wait();
  let last = 0, lx = 0, ly = 0;
  document.addEventListener("mousedown", e => {
    if (e.button !== 0) return;
    const t = e.target;
    if (!(t instanceof Element) || !t.closest("[data-drag]")) return;
    if (t.closest("a, button, input, select, textarea, label, summary, [contenteditable], [data-nodrag]")) return;
    e.preventDefault();
    const now = performance.now(), twice = now - last < 450 && Math.abs(e.screenX - lx) < 6 && Math.abs(e.screenY - ly) < 6;
    last = twice ? 0 : now; lx = e.screenX; ly = e.screenY;
    say(twice ? "max" : "move");
  }, true);
})();
"""


class Page(QWebEnginePage):
    def __init__(self, profile, home, parent, said=None):
        super().__init__(profile, parent)
        self.home = home
        self.said = said
        self.permissionRequested.connect(self.answer)
        if said:
            kit = QWebEngineScript()
            kit.setName("appwin")
            kit.setSourceCode(KIT_JS)
            kit.setInjectionPoint(QWebEngineScript.InjectionPoint.DocumentCreation)
            kit.setWorldId(QWebEngineScript.ScriptWorldId.MainWorld)
            kit.setRunsOnSubFrames(False)
            self.scripts().insert(kit)

    def javaScriptConsoleMessage(self, level, message, line, source):
        if self.said and message.startswith(SAY) and self.ours(self.url()):
            self.said(message[len(SAY):])

    def ours(self, url):
        return url.host() == self.home.host() and url.port() == self.home.port()

    def answer(self, asked):
        if self.ours(asked.origin()) and asked.permissionType() == QWebEnginePermission.PermissionType.ClipboardReadWrite:
            asked.grant()
        else:
            asked.deny()

    def acceptNavigationRequest(self, url, kind, main_frame):
        if self.ours(url):
            return True
        if url.scheme() in ("http", "https", "file"):
            QDesktopServices.openUrl(url)
        return False

    def createWindow(self, kind):
        return Outside(self.profile(), self)


class Outside(QWebEnginePage):
    """A page asked for in a new window: what it would show opens outside the program."""

    def acceptNavigationRequest(self, url, kind, main_frame):
        QDesktopServices.openUrl(url)
        self.deleteLater()
        return False


class Window(QMainWindow):
    def __init__(self, url):
        super().__init__()
        self.setWindowTitle(NAME)
        self.setWindowIcon(QIcon(str(ICON)))
        self.resize(1500, 900)
        self.setMinimumSize(420, 560)
        self.setStyleSheet(f"background: {LOOK['dark'][0]};")
        self.url = url
        self.before_full = False
        self.profile = QWebEngineProfile("Sealfall", self)
        self.profile.setPersistentCookiesPolicy(QWebEngineProfile.PersistentCookiesPolicy.ForcePersistentCookies)
        self.profile.setHttpUserAgent(self.profile.httpUserAgent() + " SealfallPC/1")
        self.view = QWebEngineView(self)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)
        page = Page(self.profile, QUrl(url), self.view, self.act)
        page.setBackgroundColor(QColor(LOOK["dark"][0]))
        page.settings().setAttribute(QWebEngineSettings.WebAttribute.JavascriptCanAccessClipboard, True)
        page.settings().setAttribute(QWebEngineSettings.WebAttribute.PlaybackRequiresUserGesture, False)
        page.loadFinished.connect(self.loaded)
        self.view.setPage(page)
        self.setCentralWidget(self.view)
        self.view.load(QUrl(url))

    def loaded(self, ok):
        if not ok and self.view.url().toString() != "about:blank" and not self.view.page().property("offline"):
            self.view.page().setProperty("offline", True)
            self.view.setHtml(OFFLINE.replace("HOME", self.url), QUrl(self.url))
        elif ok:
            self.view.page().setProperty("offline", False)

    def full(self):
        if self.isFullScreen():
            self.showMaximized() if self.before_full else self.showNormal()
        else:
            self.before_full = self.isMaximized()
            self.showFullScreen()

    def act(self, what):
        if what == "min":
            self.showMinimized()
        elif what == "max":
            self.showNormal() if self.isMaximized() else self.showMaximized()
        elif what == "close":
            self.close()
        elif what == "move" and self.windowHandle():
            self.windowHandle().startSystemMove()
        elif what == "full":
            self.full()
        elif what == "ready":
            self.tell_state()

    def tell_state(self):
        self.view.page().runJavaScript(f"window.__appwinState && window.__appwinState({str(self.isMaximized()).lower()})")

    def shutdown(self):
        page = self.view.page()
        self.view.setPage(None)
        page.deleteLater()
        QApplication.processEvents()
        self.profile.deleteLater()
        QApplication.processEvents()

    def wake(self):
        if self.isMinimized():
            self.showNormal()
        self.raise_()
        self.activateWindow()

    def changeEvent(self, e):
        if e.type() == QEvent.Type.WindowStateChange:
            self.tell_state()
        super().changeEvent(e)

    def nativeEvent(self, kind, message):
        if sys.platform == "win32":
            done, result = frameless_event(self, bytes(kind), message)
            if done:
                return True, result
        return super().nativeEvent(kind, message)


def own_taskbar_button():
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)


def frameless_event(window, kind, message):
    import ctypes
    from ctypes import wintypes
    if kind != b"windows_generic_MSG":
        return False, 0
    msg = wintypes.MSG.from_address(int(message))
    user = ctypes.windll.user32
    if msg.message == 0x0083 and msg.wParam:
        if user.IsZoomed(msg.hWnd):
            pad = frame(msg.hWnd)
            r = wintypes.RECT.from_address(msg.lParam)
            r.left += pad
            r.top += pad
            r.right -= pad
            r.bottom -= pad
        return True, 0
    if msg.message == 0x0084:
        if user.IsZoomed(msg.hWnd):
            return True, 1
        x = ctypes.c_short(msg.lParam & 0xFFFF).value
        y = ctypes.c_short((msg.lParam >> 16) & 0xFFFF).value
        r = wintypes.RECT()
        user.GetWindowRect(msg.hWnd, ctypes.byref(r))
        pad = frame(msg.hWnd)
        left, right = x < r.left + pad, x >= r.right - pad
        top, bottom = y < r.top + pad, y >= r.bottom - pad
        hit = {(True, False, True, False): 13, (False, True, True, False): 14, (True, False, False, True): 16,
               (False, True, False, True): 17, (True, False, False, False): 10, (False, True, False, False): 11,
               (False, False, True, False): 12, (False, False, False, True): 15}.get((left, right, top, bottom), 1)
        return True, hit
    return False, 0


def frame(hwnd):
    import ctypes
    user = ctypes.windll.user32
    try:
        dpi = user.GetDpiForWindow(hwnd)
        return user.GetSystemMetricsForDpi(32, dpi) + user.GetSystemMetricsForDpi(92, dpi)
    except AttributeError:
        return user.GetSystemMetrics(32) + user.GetSystemMetrics(92)


def keep_shadow(hwnd):
    import ctypes
    from ctypes import wintypes

    class MARGINS(ctypes.Structure):
        _fields_ = [("l", ctypes.c_int), ("r", ctypes.c_int), ("t", ctypes.c_int), ("b", ctypes.c_int)]
    h = wintypes.HWND(hwnd)
    ctypes.windll.dwmapi.DwmExtendFrameIntoClientArea(h, ctypes.byref(MARGINS(0, 0, 1, 0)))
    ctypes.windll.user32.SetWindowPos(h, None, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0004 | 0x0010 | 0x0020)


def bare_bar(hwnd, theme="dark"):
    """Dark or light window edge and menus, the real icon, and the shadow of a window without a title bar."""
    if sys.platform != "win32":
        return
    import ctypes
    from ctypes import wintypes
    user, dwm = ctypes.windll.user32, ctypes.windll.dwmapi
    _, bar, border, dark = LOOK[theme]
    h = wintypes.HWND(hwnd)
    for attr, value in ((20, dark), (34, border)):
        v = ctypes.c_int(value)
        dwm.DwmSetWindowAttribute(h, attr, ctypes.byref(v), ctypes.sizeof(v))
    user.LoadImageW.restype = wintypes.HANDLE
    user.LoadImageW.argtypes = [wintypes.HANDLE, wintypes.LPCWSTR, wintypes.UINT, ctypes.c_int, ctypes.c_int, wintypes.UINT]
    user.SendMessageW.argtypes = [wintypes.HWND, wintypes.UINT, ctypes.c_void_p, ctypes.c_void_p]
    side = user.GetSystemMetrics(49)
    small = user.LoadImageW(None, str(ICON), 1, side, side, 0x10)
    big = user.LoadImageW(None, str(ICON), 1, 48, 48, 0x10)
    user.SendMessageW(h, 0x80, 0, small)
    user.SendMessageW(h, 0x80, 1, big)
    keep_shadow(hwnd)


def first_copy(key):
    probe = QLocalSocket()
    probe.connectToServer(key)
    if probe.waitForConnected(400):
        probe.write(b"show")
        probe.flush()
        probe.waitForBytesWritten(400)
        probe.disconnectFromServer()
        return None
    QLocalServer.removeServer(key)
    server = QLocalServer()
    server.listen(key)
    return server


def run(url):
    own_taskbar_button()
    app = QApplication.instance() or QApplication(sys.argv[:1])
    app.setApplicationName(NAME)
    server = first_copy(f"{APP_ID}.{Path.home().name}")
    if server is None:
        return 0
    app.setWindowIcon(QIcon(str(ICON)))
    w = Window(url)
    room = app.primaryScreen().availableGeometry()
    high = min(1040, int(room.height() * 0.93))
    w.resize(min(int(high * 1.68), int(room.width() * 0.95)), high)
    w.move(room.x() + (room.width() - w.width()) // 2, room.y() + (room.height() - w.height()) // 2)
    w.show()
    bare_bar(int(w.winId()), "dark")
    server.newConnection.connect(lambda: (server.nextPendingConnection(), w.wake()))
    code = app.exec()
    w.shutdown()
    server.close()
    return code


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python window.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url", nargs="?", default=HOME)
    return run(ap.parse_args(argv).url)


if __name__ == "__main__":
    sys.exit(main())
