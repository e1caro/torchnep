"""Command Room's own window: the page in a program window, with a bare top bar.

The top bar keeps only the minimise, maximise and close buttons, in the colour of the work area (black in the
dark theme, white in the light one, following the theme button). It opens dark until the theme button says otherwise. Its name is painted in the bar's own colour and
its small icon is an empty one; the taskbar keeps the name and the icon. Links that open a new window (a report)
open in the program Windows uses for them.

Needs PySide6 with Qt WebEngine. Without it, `python -m commandroom --open` uses Edge or Chrome in app mode.

usage:
    pythonw -m commandroom.window URL
    python -m commandroom.window --help
"""
import argparse
import os
import sys
from pathlib import Path

from PySide6.QtCore import Qt, QTimer, QUrl
from PySide6.QtGui import QColor, QDesktopServices, QIcon
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEnginePermission, QWebEngineProfile, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QApplication, QMainWindow

ICON = Path(__file__).resolve().parent / "ui" / "icon.ico"
NAME = "Command Room"
APP_ID = "CommandRoom.Desktop"
LOOK = {"dark": ("#000000", 0x00000000, 0x00322F2F, 1), "light": ("#ffffff", 0x00FFFFFF, 0x00EAE5E5, 0)}


class Page(QWebEnginePage):
    def __init__(self, profile, home, parent):
        super().__init__(profile, parent)
        self.home = home
        self.permissionRequested.connect(self.answer)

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
        self.resize(1500, 950)
        self.setMinimumSize(760, 520)
        self.theme = None
        self.setStyleSheet(f"background: {LOOK['dark'][0]};")
        self.profile = QWebEngineProfile("CommandRoom", self)
        self.view = QWebEngineView(self)
        page = Page(self.profile, QUrl(url), self.view)
        page.setBackgroundColor(QColor(LOOK["dark"][0]))
        page.settings().setAttribute(QWebEngineSettings.WebAttribute.JavascriptCanAccessClipboard, True)
        self.view.setPage(page)
        self.setCentralWidget(self.view)
        self.view.load(QUrl(url))
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.follow_theme)
        self.timer.start(700)

    def follow_theme(self):
        self.view.page().runJavaScript("document.documentElement.dataset.theme || ''", 0, self.set_theme)

    def set_theme(self, theme):
        if theme in LOOK and theme != self.theme:
            self.theme = theme
            self.setStyleSheet(f"background: {LOOK[theme][0]};")
            self.view.page().setBackgroundColor(QColor(LOOK[theme][0]))
            bare_bar(int(self.winId()), theme)


def own_taskbar_button():
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)


def bare_bar(hwnd, theme="dark"):
    """Paint the top bar in the work area's colour, hide its name and its small icon (Windows 11)."""
    if sys.platform != "win32":
        return
    import ctypes
    from ctypes import wintypes
    user, dwm = ctypes.windll.user32, ctypes.windll.dwmapi
    _, bar, border, dark = LOOK[theme]
    h = wintypes.HWND(hwnd)
    for attr, value in ((20, dark), (35, bar), (36, bar), (34, border)):
        v = ctypes.c_int(value)
        dwm.DwmSetWindowAttribute(h, attr, ctypes.byref(v), ctypes.sizeof(v))
    user.CreateIcon.restype = wintypes.HANDLE
    user.CreateIcon.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_int, ctypes.c_ubyte, ctypes.c_ubyte,
                                ctypes.c_char_p, ctypes.c_char_p]
    user.LoadImageW.restype = wintypes.HANDLE
    user.LoadImageW.argtypes = [wintypes.HANDLE, wintypes.LPCWSTR, wintypes.UINT, ctypes.c_int, ctypes.c_int, wintypes.UINT]
    user.SendMessageW.argtypes = [wintypes.HWND, wintypes.UINT, ctypes.c_void_p, ctypes.c_void_p]
    side = user.GetSystemMetrics(49)
    row = ((side + 15) // 16) * 2
    empty = user.CreateIcon(None, side, side, 1, 1, b"\xff" * (row * side), b"\x00" * (row * side))
    big = user.LoadImageW(None, str(ICON), 1, 48, 48, 0x10)
    user.SendMessageW(h, 0x80, 0, empty)
    user.SendMessageW(h, 0x80, 1, big)


def run(url):
    own_taskbar_button()
    os.environ["QTWEBENGINE_CHROMIUM_FLAGS"] = (os.environ.get("QTWEBENGINE_CHROMIUM_FLAGS", "") + " --force-dark-mode").strip()
    app = QApplication.instance() or QApplication(sys.argv[:1])
    app.setApplicationName(NAME)
    app.setWindowIcon(QIcon(str(ICON)))
    app.styleHints().setColorScheme(Qt.ColorScheme.Dark)
    w = Window(url)
    room = app.primaryScreen().availableGeometry()
    w.resize(min(1500, int(room.width() * 0.94)), min(950, int(room.height() * 0.94)))
    w.move(room.x() + (room.width() - w.width()) // 2, room.y() + (room.height() - w.height()) // 2)
    w.show()
    bare_bar(int(w.winId()), "dark")
    return app.exec()


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m commandroom.window", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url")
    return run(ap.parse_args(argv).url)


if __name__ == "__main__":
    sys.exit(main())
