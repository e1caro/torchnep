"""phone.py - updates the Android app on an emulated phone (used by .github/workflows/android-sealfall-update.yml).

usage: python3 phone.py prepare     pack an old copy of the game for the app (game 1, 40 files differ) and the new one into /tmp/site
       python3 phone.py run         install /tmp/old.apk, serve the new game over a line that breaks once, check that the update arrives
"""
import http.server
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
WWW = ROOT / "android-sealfall/app/src/main/assets/www"
SITE, SHOTS = Path("/tmp/site"), Path("/tmp/shots")
APP = "io.github.e1caro.sealfall"
LEFT = {"n": 15, "asked": 0}


def sh(*a, check=True):
    return subprocess.run(a, check=check, capture_output=True, text=True).stdout


def lists(folder, when):
    sh(sys.executable, str(ROOT / "sealfall/tools/make_files_list.py"), str(folder), str(when))


def prepare():
    skip = shutil.ignore_patterns("tools", "README.md", "*.ogg", "*_wide.jpg", "get.html")
    for d in (WWW, SITE):
        shutil.rmtree(d, ignore_errors=True)
        shutil.copytree(ROOT / "sealfall", d, ignore=skip)
    page = (WWW / "index.html").read_text(encoding="utf-8")
    new = re.sub(r"const BUILD=\d+", "const BUILD=1", page)
    assert new != page, "the page has no number"
    (WWW / "index.html").write_text(new, encoding="utf-8")
    for f in sorted((WWW / "art").glob("c_*.jpg"))[:39]:
        f.write_bytes(f.read_bytes() + b"old")
    lists(WWW, 1000)
    lists(SITE, 2000)


class Line(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(SITE), **k)

    def do_GET(self):
        if "files.txt" not in self.path:
            LEFT["asked"] += 1
            time.sleep(.2)
            if LEFT["n"] <= 0:
                self.connection.close()
                return
            LEFT["n"] -= 1
        super().do_GET()

    def log_message(self, *a):
        pass


def shot(name):
    SHOTS.mkdir(exist_ok=True)
    (SHOTS / f"{name}.png").write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)


def inside(path):
    return sh("adb", "shell", "run-as", APP, "ls", path, check=False).split()


def wait(what, test, seconds):
    end = time.time() + seconds
    while time.time() < end:
        if test():
            print("ok  ", what, flush=True)
            return
        time.sleep(1)
    shot("failed")
    print(sh("adb", "logcat", "-d", "-t", "300", check=False)[-9000:])
    raise SystemExit("FAIL " + what)


def start():
    sh("adb", "shell", "am", "start", "-n", f"{APP}/.MainActivity")


def number():
    """The game number that the page on screen says, read from the web view through its debugging socket."""
    pid = sh("adb", "shell", "pidof", APP, check=False).strip()
    if not pid:
        return 0
    sh("adb", "forward", "tcp:9222", f"localabstract:webview_devtools_remote_{pid}", check=False)
    import json
    import urllib.request
    try:
        return next((int(re.search(r"/v(\d+)/", t["url"]).group(1)) for t in json.load(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=4)) if "/v" in t["url"]), 0)
    except Exception:
        return 0


def run():
    s = http.server.ThreadingHTTPServer(("0.0.0.0", 8000), Line)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    sh("adb", "install", "-r", "/tmp/old.apk")
    start()
    wait("the packed game opens", lambda: number() == 1000, 90)
    wait("the line breaks after 15 files", lambda: LEFT["n"] == 0, 90)
    shot("1_broken")
    sh("adb", "shell", "am", "force-stop", APP)
    kept = len(inside("no_backup/game/files"))
    print("ok  " if kept >= 10 else "FAIL", kept, "files are kept after the break", flush=True)
    LEFT.update(n=10 ** 6, asked=0)
    start()
    wait("the rest arrives", lambda: "now.txt" in inside("no_backup/game"), 120)
    time.sleep(3)
    shot("2_ready")
    print("ok  " if LEFT["asked"] <= 41 - kept else "FAIL", LEFT["asked"], "more files were asked", flush=True)
    good = kept >= 10 and LEFT["asked"] <= 41 - kept and number() == 1000
    sh("adb", "shell", "input", "keyevent", "KEYCODE_HOME")
    time.sleep(3)
    start()
    wait("coming back to the app shows the new game", lambda: number() == 2000, 40)
    time.sleep(6)
    shot("3_new")
    sh("adb", "shell", "am", "force-stop", APP)
    s.shutdown()
    start()
    wait("it is still the new game without the server", lambda: number() == 2000, 40)
    time.sleep(6)
    shot("4_offline")
    if not good:
        raise SystemExit(1)


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("prepare", "run"):
        print(__doc__)
        sys.exit(0)
    SHOTS.mkdir(exist_ok=True)
    {"prepare": prepare, "run": run}[sys.argv[1]]()
