"""test_server.py - checks the Sealfall online server on this PC with throwaway accounts.

Starts sealfall_server.py on a free local port with an empty data folder, then walks through
sign-up, sign-in, friends, a challenge, a duel with a drop-out, the two-minute rule (shortened),
a server restart in the middle of a duel, the rival queue, the turn clock, a best of 3, sign-out and account removal.

usage:
    python test_server.py
    python test_server.py --help
"""
import json
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

from websockets.sync.client import connect

if len(sys.argv) > 1:
    print(__doc__)
    sys.exit(0)
sys.path.insert(0, r"C:\Users\javic\ClaudeHub")
try:
    from jobtrack import Job
except ImportError:
    Job = None

HERE = Path(__file__).resolve().parent
sock = socket.socket()
sock.bind(("127.0.0.1", 0))
PORT = sock.getsockname()[1]
sock.close()
BASE = f"http://127.0.0.1:{PORT}"
DATA = tempfile.mkdtemp(prefix="sealfall_test_")
fails = []
checks = 0


def check(what, ok):
    global checks
    checks += 1
    if not ok:
        fails.append(what)
        print("FAIL", what)


def start():
    p = subprocess.Popen([sys.executable, str(HERE / "sealfall_server.py"), "--data", DATA, "--port", str(PORT), "--away", "2", "--grace", "0.5", "--grace-long", "1.5"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    for _ in range(50):
        try:
            urllib.request.urlopen(BASE + "/api/health", timeout=1)
            return p
        except OSError:
            time.sleep(0.1)
    raise SystemExit("server did not start: " + p.stderr.read().decode()[-400:])


def post(path, body):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


class Player:
    def __init__(self, token):
        self.token = token
        self.open()

    def open(self, v=2):
        self.ws = connect(f"ws://127.0.0.1:{PORT}/ws").__enter__()
        self.say(t="hello", token=self.token, v=v)

    def say(self, **m):
        self.ws.send(json.dumps(m))

    def get(self, kind, wait=3.0):
        end = time.time() + wait
        while time.time() < end:
            try:
                m = json.loads(self.ws.recv(timeout=max(0.05, end - time.time())))
            except TimeoutError:
                break
            except Exception:
                return None
            if m.get("t") == kind:
                return m
        return None

    def close(self):
        self.ws.close()


job = Job("sealfall-server-test", 10, project="Sealfall") if Job else None


def step(n, phase):
    if job:
        job.step(n, phase=phase)


srv = start()
try:
    step(1, "accounts")
    pw = {n: secrets.token_urlsafe(12) for n in ("Ana_t", "Ben_t", "Cleo_t")}
    tok = {}
    for n in pw:
        s, r = post("/api/signup", {"name": n, "pass": pw[n]})
        check(f"signup {n}", s == 200 and r.get("name") == n and len(r.get("token", "")) > 20)
        tok[n] = r.get("token")
    check("same name refused", post("/api/signup", {"name": "ana_T", "pass": pw["Ana_t"]})[0] == 409)
    check("short password refused", post("/api/signup", {"name": "Dora_t", "pass": "short"})[0] == 400)
    check("bad name refused", post("/api/signup", {"name": "a b<c>", "pass": pw["Ana_t"]})[0] == 400)
    check("wrong password refused", post("/api/login", {"name": "Ana_t", "pass": "x" * 12})[0] == 403)
    s, r = post("/api/login", {"name": "ana_t", "pass": pw["Ana_t"]})
    check("login", s == 200 and r.get("name") == "Ana_t")
    tok["Ana_t"] = r.get("token")

    step(2, "friends")
    a, b, c = Player(tok["Ana_t"]), Player(tok["Ben_t"]), Player(tok["Cleo_t"])
    me = a.get("me")
    check("hello gives my record", me and me["name"] == "Ana_t" and me["wins"] == 0 and me["match"] is None)
    bad = Player("not-a-token")
    check("bad token refused", (bad.get("bye") or {}).get("why") == "signin")
    a.say(t="add", name="nobody_here")
    check("unknown friend name", "No player" in (a.get("err") or {}).get("text", ""))
    a.say(t="add", name="ben_t")
    fl = b.get("friends")
    while fl and not fl["list"]:
        fl = b.get("friends")
    check("request arrives", fl and fl["list"][0] == {"name": "Ana_t", "st": "in"})
    c.say(t="challenge", name="Ana_t", f="cinder", deck=None)
    check("stranger cannot challenge", "only challenge a friend" in (c.get("err") or {}).get("text", ""))
    b.say(t="answer", name="Ana_t", yes=True)
    fl = a.get("friends")
    while fl and not any(r["st"] == "friend" for r in fl["list"]):
        fl = a.get("friends")
    check("friends after yes", fl and fl["list"][0]["name"] == "Ben_t" and fl["list"][0]["on"] is True and fl["list"][0]["busy"] is False)

    step(3, "challenge")
    a.say(t="challenge", name="Ben_t", f="cinder", deck=["x"] * 29)
    check("bad deck refused", "cannot be used" in (a.get("err") or {}).get("text", ""))
    a.say(t="challenge", name="Ben_t", f="cinder", deck=None)
    inv = b.get("invite")
    check("invite arrives", inv and inv["from"] == "Ana_t")
    check("challenger waits", (a.get("waiting") or {}).get("name") == "Ben_t")
    b.say(t="reply", id=inv["id"], yes=False)
    check("decline reaches challenger", (a.get("invite_end") or {}).get("why") == "declined")
    a.say(t="challenge", name="Ben_t", f="cinder", deck=None)
    inv = b.get("invite")
    b.say(t="reply", id=inv["id"], yes=True, f="tide", deck=None)
    ma, mb = a.get("match"), b.get("match")
    check("both get the duel", ma and mb and ma["id"] == mb["id"] and {ma["me"], mb["me"]} == {0, 1})
    cfg = ma["cfg"]
    check("duel setup", cfg["names"][ma["me"]] == "Ana_t" and cfg["f"][ma["me"]] == "cinder" and cfg["f"][mb["me"]] == "tide" and cfg["seed"] > 0)
    c.say(t="add", name="Ana_t")
    a.say(t="answer", name="Cleo_t", yes=True)
    time.sleep(0.2)
    c.say(t="challenge", name="Ana_t", f="dusk", deck=None)
    check("busy player cannot be challenged", "in a duel" in (c.get("err") or {}).get("text", ""))

    step(4, "moves and drop-out")
    mid = ma["id"]
    a.say(t="move", id=mid, seq=0, m={"k": "mull", "v": False, "h": 1, "s": 9})
    mv = b.get("move")
    check("move relayed with the sender's seat", mv and mv["seq"] == 0 and mv["m"]["s"] == ma["me"] and mv["m"]["k"] == "mull")
    a.say(t="move", id=mid, seq=0, m={"k": "mull", "v": True, "h": 1})
    check("repeat move ignored", b.get("move", 0.4) is None)
    b.say(t="move", id=mid, seq=5, m={"k": "act", "v": {}, "h": 1})
    check("gap asks for resend", (b.get("resync") or {}).get("n") == 1)
    c.say(t="move", id=mid, seq=1, m={"k": "act", "v": {}, "h": 1})
    check("outsider cannot move", a.get("move", 0.4) is None)
    b.close()
    check("rival sees the drop-out", (a.get("rival") or {}).get("on") is False)
    b.open()
    back = b.get("match")
    check("return gets the move list", back and back["id"] == mid and len(back["log"]) == 1 and back["me"] == mb["me"])
    check("rival sees the return", (a.get("rival") or {}).get("on") is True)

    step(5, "results")
    a.say(t="result", id=mid, winner=ma["me"])
    b.say(t="result", id=mid, winner=ma["me"])
    ea, eb = a.get("ended"), b.get("ended")
    check("duel closed for both", ea and eb and ea["why"] == "done" and ea["winner"] == ma["me"])
    me = a.get("me")
    check("win counted", me and me["wins"] == 1 and me["losses"] == 0 and me["match"] is None)
    me = b.get("me")
    check("loss counted", me and me["wins"] == 0 and me["losses"] == 1)

    def duel():
        a.say(t="challenge", name="Ben_t", f="grove", deck=None)
        i = b.get("invite")
        b.say(t="reply", id=i["id"], yes=True, f="stone", deck=None)
        return a.get("match"), b.get("match")

    ma, mb = duel()
    a.say(t="quit", id=ma["id"])
    e = b.get("ended")
    check("give up makes the other win", e and e["why"] == "quit" and e["winner"] == mb["me"])
    ma, mb = duel()
    a.say(t="result", id=ma["id"], winner=0)
    b.say(t="result", id=ma["id"], winner=1)
    e = a.get("ended")
    check("different results give no winner", e and e["why"] == "void" and e["winner"] is None)

    step(6, "away rule")
    ma, mb = duel()
    b.close()
    e = a.get("ended", 5)
    check("gone too long loses", e and e["why"] == "forfeit" and e["winner"] == ma["me"])
    b.open()
    me = b.get("me")
    check("no duel left after forfeit", me and me["match"] is None and me["losses"] == 2)

    step(7, "server restart in a duel")
    ma, mb = duel()
    a.say(t="move", id=ma["id"], seq=0, m={"k": "mull", "v": False, "h": 7})
    b.get("move")
    srv.terminate()
    srv.wait(5)
    a.close()
    b.close()
    srv = start()
    a.open()
    b.open()
    ra, rb = a.get("match"), b.get("match")
    check("duel survives a restart", ra and rb and ra["id"] == ma["id"] and len(ra["log"]) == 1 and ra["log"][0]["h"] == 7)
    a.say(t="void", id=ma["id"])
    check("closed without a winner", (b.get("ended") or {}).get("why") == "void")

    step(8, "rival queue and turn clock")
    c.open()
    c.get("friends")
    a.say(t="queue", f="cinder", deck=None)
    check("first in the queue waits", (a.get("queued") or {}).get("on") is True)
    a.say(t="unqueue")
    check("leaving the queue", (a.get("queued") or {}).get("on") is False)
    c.say(t="queue", f="dusk", deck=["x"] * 3)
    check("queue refuses a bad deck", "cannot be used" in (c.get("err") or {}).get("text", ""))
    c.say(t="queue", f="dusk", deck=None)
    c.get("queued")
    b.say(t="queue", f="tide", deck=None)
    mb, mc = b.get("match"), c.get("match")
    check("two players in the queue are paired", bool(mb and mc and mb["id"] == mc["id"] and mb["cfg"].get("t0") and mb.get("now")))
    mid, sb, sc = mb["id"], mb["me"], mc["me"]
    b.say(t="move", id=mid, seq=0, m={"k": "mull", "v": False, "h": 1, "f": 1})
    ack, mv = b.get("ack"), c.get("move")
    check("mover gets the move time", bool(ack and mv and ack["seq"] == 0 and ack["ts"] == mv["m"]["ts"] and "f" not in mv["m"]))
    due = mv["m"]["ts"] + 300
    b.say(t="at", id=mid, seq=1, s=sc, due=due)
    c.say(t="at", id=mid, seq=1, s=sc, due=due)
    fb, fc = b.get("move", 4), c.get("move", 4)
    check("server passes for a silent player", bool(fb and fc and fb["m"].get("f") == 1 and fb["m"]["s"] == sc and fb["seq"] == 1 and fc["seq"] == 1))
    c.say(t="move", id=mid, seq=1, m={"k": "act", "v": {"a": "end"}, "h": 1})
    r = c.get("match")
    check("a late move gets the real list back", bool(r and r.get("reset") is True and len(r["log"]) == 2))
    b.say(t="at", id=mid, seq=2, s=sb, due=fb["m"]["ts"] + 100)
    check("decider's own report starts no server clock", c.get("move", 2.5) is None)
    b.say(t="move", id=mid, seq=2, m={"k": "act", "v": {"a": "end"}, "h": 1})
    c.get("move")
    b.say(t="at", id=mid, seq=3, s=sc, due=b.get("ack")["ts"] + 100)
    f2 = c.get("move", 4)
    check("waiting player's report alone passes later", bool(f2 and f2["m"].get("f") == 1 and f2["seq"] == 3))
    b.get("move")
    c.say(t="move", id=mid, seq=4, m={"k": "act", "v": {"a": "end"}, "h": 1, "auto": 1})
    e = b.get("ended", 4)
    check("three passes in a row lose the duel", bool(e and e["why"] == "timeout" and e["winner"] == sb))
    c.get("ended")
    b.say(t="queue", f="tide", deck=None)
    b.get("queued")
    c.say(t="queue", f="dusk", deck=None)
    mb, mc = b.get("match"), c.get("match")
    b.say(t="at", id=mb["id"], seq=0, s=0, due=mb["now"] + 1000)
    c.say(t="at", id=mb["id"], seq=0, s=1, due=mb["now"] + 1000)
    check("phones that disagree about the clock end without a winner", (b.get("ended") or {}).get("why") == "void")
    c.get("ended")
    c.close()
    c.open(v=1)
    c.get("friends")
    b.say(t="queue", f="tide", deck=None)
    b.get("queued")
    c.say(t="queue", f="dusk", deck=None)
    mb, mc = b.get("match"), c.get("match")
    b.say(t="at", id=mb["id"], seq=0, s=0, due=mb["now"] + 100)
    c.say(t="at", id=mb["id"], seq=0, s=0, due=mb["now"] + 100)
    check("no server clock against an older game version", b.get("move", 2.5) is None)
    b.say(t="void", id=mb["id"])
    c.get("ended")
    c.close()

    step(9, "best of 3")
    side = ["t_fry"] * 2
    b.close()
    b.open(v=3)
    b.get("friends")
    c.open(v=3)
    c.get("friends")
    b.say(t="queue", f="tide", deck=None, side=["x y"], bo=3)
    check("queue refuses a bad side deck", "cannot be used" in (b.get("err") or {}).get("text", ""))
    b.say(t="queue", f="tide", deck=None, side=["t_fry"] * 13, bo=3)
    check("queue refuses a side deck of 13", "cannot be used" in (b.get("err") or {}).get("text", ""))
    b.say(t="queue", f="tide", deck=None, side=side, bo=3)
    b.get("queued")
    c.say(t="queue", f="dusk", deck=None, bo=1)
    check("one game and best of 3 are not paired", (c.get("queued") or {}).get("on") is True)
    c.say(t="unqueue")
    c.get("queued")
    c.say(t="queue", f="dusk", deck=None, side=None, bo=3)
    mb, mc = b.get("match"), c.get("match")
    check("two best of 3 players are paired with their side decks", bool(mb and mc and mb["id"] == mc["id"] and mb["cfg"].get("bo") == 3 and mb["cfg"]["sides"][mb["me"]] == side and mb["cfg"]["sides"][mc["me"]] is None))
    b.say(t="void", id=mb["id"])
    b.get("ended")
    c.get("ended")
    c.close()
    c.open(v=2)
    c.get("friends")
    b.say(t="queue", f="tide", deck=None)
    b.get("queued")
    c.say(t="queue", f="dusk", deck=None, bo=3)
    mb, mc = b.get("match"), c.get("match")
    check("an older game version still plays one game", bool(mb and mc and "bo" not in mb["cfg"]))
    b.say(t="void", id=mb["id"])
    b.get("ended")
    c.get("ended")
    c.close()

    step(10, "the second set")
    b.close()
    b.open(v=4)
    b.get("friends")
    c.open(v=3)
    c.get("friends")
    b.say(t="queue", f="grove4", deck=None, set=2)
    check("a new leader can queue", (b.get("queued") or {}).get("on") is True)
    c.say(t="queue", f="dusk", deck=None)
    check("an older game is not paired with the new cards", (c.get("queued") or {}).get("on") is True)
    c.say(t="unqueue")
    c.get("queued")
    c.close()
    c.open(v=4)
    c.get("friends")
    c.say(t="queue", f="dusk", deck=None, cos=["wave", "gold", ""])
    mb, mc = b.get("match"), c.get("match")
    check("two new games are paired", bool(mb and mc and mb["cfg"]["f"][mb["me"]] == "grove4"))
    check("the rival sees the bought card back", bool(mb and mb["cfg"].get("cos", [0, 0])[1 - mb["me"]] == ["wave", "gold", ""]))
    check("a game that sends no longer list makes none", bool(mb and "wear" not in mb["cfg"]))
    b.close()
    b.open(v=3)
    check("an older game cannot take over a duel with new cards", (b.get("bye") or {}).get("why") == "replaced")
    b.close()
    b.open(v=4)
    check("the duel goes on in the new game", (b.get("match") or {}).get("id") == mb["id"])
    b.get("friends")
    b.say(t="void", id=mb["id"])
    b.get("ended")
    c.get("ended")
    worn = ["b_dusk", "k_moth", "s_gold", "e_char", "n_dun_cinder"]
    b.say(t="queue", f="grove", deck=None, cos=["dusk", "", ""], wear=worn)
    b.get("queued")
    c.say(t="queue", f="dusk", deck=None, cos=["wave", "gold", ""])
    mb, mc = b.get("match"), c.get("match")
    check("the longer list of things worn reaches the rival", bool(mc and mc["cfg"].get("wear", [0, 0])[1 - mc["me"]] == worn))
    check("beside the three words of before", bool(mc and mc["cfg"].get("cos", [0, 0])[1 - mc["me"]] == ["dusk", "", ""]))
    check("whoever sends no list has an empty place", bool(mb and mb["cfg"]["wear"][1 - mb["me"]] is None))
    b.say(t="void", id=mb["id"])
    b.get("ended")
    c.get("ended")
    for name, bad in (("words that are no ids", ["b_dusk", "<b>x</b>"]), ("a list that is too long", ["n_vael"] * 13), ("a word in place of a list", "b_dusk"), ("numbers", [1, 2])):
        b.say(t="queue", f="grove", deck=None, wear=bad)
        b.get("queued")
        c.say(t="queue", f="dusk", deck=None)
        mb, mc = b.get("match"), c.get("match")
        check(f"{name}: left out, the duel starts", bool(mc and "wear" not in mc["cfg"]))
        b.say(t="void", id=mb["id"])
        b.get("ended")
        c.get("ended")
    c.close()

    step(11, "sign-out and removal")
    c.open()
    c.get("friends")
    c.say(t="logout")
    check("sign-out", (c.get("bye") or {}).get("why") == "out")
    c.open()
    check("old token dead after sign-out", (c.get("bye") or {}).get("why") == "signin")
    a.say(t="delete", **{"pass": "wrong-password"})
    check("removal needs the password", "Wrong password" in (a.get("err") or {}).get("text", ""))
    a.say(t="delete", **{"pass": pw["Ana_t"]})
    check("account removed", (a.get("bye") or {}).get("why") == "deleted")
    fl = b.get("friends")
    while fl and any(r["name"] == "Ana_t" for r in fl["list"]):
        fl = b.get("friends")
    check("removed account leaves the friends list", fl is not None)
    check("removed account cannot sign in", post("/api/login", {"name": "Ana_t", "pass": pw["Ana_t"]})[0] == 403)
    with urllib.request.urlopen(BASE + "/api/health") as r:
        check("health", json.loads(r.read())["ok"] is True)
finally:
    srv.terminate()
    if job:
        job.done(failed=bool(fails))
print(f"{checks - len(fails)} of {checks} checks passed")
sys.exit(1 if fails else 0)
