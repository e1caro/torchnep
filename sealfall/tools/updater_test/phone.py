"""phone.py - updates the Android app on an emulated phone (used by .github/workflows/android-sealfall-update.yml; needs websocket-client).

usage: python3 phone.py prepare     pack an old copy of the game for the app (game 1, 41 files differ) and the new one into /tmp/site
       python3 phone.py idle        only leaves the app open for two minutes, to know what the emulator itself can bear
       python3 phone.py run         install /tmp/old.apk, serve the new game over a line that breaks once, check that the update arrives
"""
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
WWW = ROOT / "android-sealfall/app/src/main/assets/www"
SITE, SHOTS = Path("/tmp/site"), Path("/tmp/shots")
APP = "io.github.e1caro.sealfall"
LINE = {"n": 15, "asked": 0, "wait": .2}
BAD = []


def sh(*a, check=True):
    try:
        return subprocess.run(a, check=check, capture_output=True, text=True, timeout=90).stdout
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        if a[0] == "adb":
            alive()
        raise


def alive():
    """The emulator program sometimes stops by itself, also when the app only stays open; that says nothing about the app."""
    if not any("qemu-system" in l for l in subprocess.run(["ps", "-eo", "comm"], capture_output=True, text=True).stdout.splitlines()):
        print("THE EMULATOR IS GONE, this try says nothing", flush=True)
        os._exit(75)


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
    (WWW / "sw.js").write_text(re.sub(r"sealfall-v\d+", "sealfall-v1", (WWW / "sw.js").read_text(encoding="utf-8")), encoding="utf-8")
    for f in sorted((WWW / "art").glob("c_*.jpg"))[:39]:
        f.write_bytes(f.read_bytes() + b"old")
    lists(WWW, 1000)
    lists(SITE, 2000)


class Line(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(SITE), **k)

    def do_GET(self):
        if "files.txt" not in self.path:
            LINE["asked"] += 1
            time.sleep(LINE["wait"])
            if LINE["n"] <= 0:
                self.connection.close()
                return
            LINE["n"] -= 1
        super().do_GET()

    def log_message(self, *a):
        pass


def shot(name):
    """Only at the end or after a fault: taking a picture often stops the emulator program."""
    SHOTS.mkdir(exist_ok=True)
    (SHOTS / f"{name}.png").write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=60).stdout)


def inside(path):
    return sh("adb", "shell", "run-as", APP, "ls", path, check=False).split()


def wait(what, test, seconds):
    end = time.time() + seconds
    while time.time() < end:
        alive()
        if test():
            print("ok  ", what, flush=True)
            return
        time.sleep(1)
    shot("failed")
    print(sh("adb", "logcat", "-d", "-t", "300", check=False)[-9000:])
    raise SystemExit("FAIL " + what)


def start():
    sh("adb", "shell", "am", "start", "-n", f"{APP}/.MainActivity")


def page():
    """The page on screen, reached through the debugging socket of the web view."""
    pid = sh("adb", "shell", "pidof", APP, check=False).strip()
    if not pid:
        return None
    sh("adb", "forward", "tcp:9222", f"localabstract:webview_devtools_remote_{pid}", check=False)
    try:
        return next((t for t in json.load(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=4)) if "appassets" in t["url"]), None)
    except Exception:
        return None


def js(code):
    """The value of a line of script in the page, None when there is no page yet."""
    import websocket
    t = page()
    if not t:
        return None
    try:
        s = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=8, suppress_origin=True)
        s.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"expression": code, "returnByValue": True}}))
        while True:
            m = json.loads(s.recv())
            if m.get("id") == 1:
                s.close()
                return m["result"]["result"].get("value")
    except Exception:
        return None


def number():
    t = page()
    m = t and re.search(r"/v(\d+)/", t["url"])
    return int(m.group(1)) if m else 0


def ours():
    return APP in "".join(x for x in sh("adb", "shell", "dumpsys", "activity", "activities", check=False).splitlines() if "ResumedActivity" in x)


def say(what, good):
    if not good:
        alive()
    print("ok  " if good else "FAIL", what, flush=True)
    if not good:
        BAD.append(what)


def watch():
    """Prints every ten seconds what the emulator and the app use."""
    while True:
        host = [l for l in sh("ps", "-eo", "rss,comm", "--sort=-rss", check=False).splitlines()[1:4]]
        app = [l.strip() for l in sh("adb", "shell", "dumpsys", "meminfo", APP, check=False).splitlines() if "TOTAL PSS" in l]
        print("     ", time.strftime("%M:%S"), "host", host, "free", sh("free", "-m", check=False).splitlines()[1].split()[-1], "app", app, flush=True)
        time.sleep(10)


def install():
    threading.Thread(target=watch, daemon=True).start()
    sh("adb", "shell", "settings", "put", "secure", "immersive_mode_confirmations", "confirmed")
    sh("adb", "install", "-r", "/tmp/old.apk")


def idle():
    install()
    start()
    wait("the packed game opens", lambda: number() == 1000 and js("BUILD") == 1, 90)
    for k in range(12):
        time.sleep(10)
        say(f"alive after {10 * k + 10} s", js("BUILD") == 1)
    shot("idle")
    if BAD:
        raise SystemExit(f"{len(BAD)} failed")


def run():
    s = http.server.ThreadingHTTPServer(("0.0.0.0", 8000), Line)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    install()
    start()
    wait("the packed game opens", lambda: number() == 1000 and js("BUILD") == 1, 90)
    js("COLL.coins=1234;COLL.own.z_newer=2;RAW;LOST['sealfall.coll.v1']={own:{z_newer:2}};storeColl()")
    time.sleep(20)  # the web view writes its storage to disk some seconds later
    wait("the line breaks after 15 files", lambda: LINE["n"] == 0, 90)
    sh("adb", "shell", "am", "force-stop", APP)
    kept = len(inside("no_backup/game/files"))
    say(f"{kept} files are kept after the break", kept >= 10)

    LINE.update(n=10 ** 6, asked=0, wait=2)
    start()
    wait("it goes on", lambda: LINE["asked"] >= 3 and (js("NEWV.p") or 0) > 0, 60)
    say("the coins were saved before the break", js("COLL.coins") == 1234)
    js("coachEl.hidden=true;closeSheet()")
    for _ in range(4):
        if not ours():
            break
        sh("adb", "shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(1.5)
    say("Back leaves the app while files come", not ours())
    start()
    wait("opened again: the old game, and it says how far the new one is", lambda: number() == 1000 and 0 < (js("NEWV.p") or 0), 30)
    wait("the page that was opened again hears that it is ready", lambda: js("NEWV.p") == 100, 120)
    say("the game does not change under the player", number() == 1000 and js("BUILD") == 1)
    say(f"{LINE['asked']} more files were asked", LINE["asked"] <= 41 - kept)
    say("the list is saved", "now.txt" in inside("no_backup/game"))
    time.sleep(2)
    js("coachEl.hidden=true;closeSheet();document.querySelector('.newv').click()")
    wait("a touch on the line opens the new game", lambda: number() == 2000 and (js("BUILD") or 0) > 1, 40)
    say("coins and cards are still there", js("COLL.coins+' '+JSON.parse(localStorage['sealfall.coll.v1']).own.z_newer") == "1234 2")
    say("nothing more to fetch", not js("NEWV.p"))
    time.sleep(4)
    sh("adb", "shell", "am", "force-stop", APP)
    s.shutdown()
    s.server_close()
    start()
    wait("it is still the new game without the server", lambda: number() == 2000 and (js("BUILD") or 0) > 1, 40)
    say("pictures come from the phone", js("performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400).length") == 0)
    time.sleep(4)
    shot("5_offline")
    print(sh("adb", "logcat", "-d", "-s", "AndroidRuntime:E", check=False)[-3000:])
    if BAD:
        raise SystemExit(f"{len(BAD)} failed")


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("prepare", "run", "idle"):
        print(__doc__)
        sys.exit(0)
    SHOTS.mkdir(exist_ok=True)
    {"prepare": prepare, "run": run, "idle": idle}[sys.argv[1]]()
