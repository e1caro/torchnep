"""sealfall_server.py - accounts, friends and online duels for the Sealfall card game.

Standard library only. Players sign up with a name and a password, add friends by name,
challenge a friend who is online, and the server passes the moves of the duel between the
two phones. It keeps every duel's move list, so a player who drops out can come back.
It stamps every move with its time and keeps the turn clock: when both phones say whose
decision it is and until when, and no move comes, the server passes for that player; three
passes in a row lose the duel. Players can also wait in a queue for a random rival. A duel is
one game or a best of 3 ("bo": 3, for game version 3 and later); in a best of 3 each player
brings a side deck of up to 12 cards and the swaps between games are moves like any other.

usage:
    python sealfall_server.py --data DATA_FOLDER [--host 127.0.0.1] [--port 8796] [--away 120]
                              [--grace 6] [--grace-long 25]
    python sealfall_server.py --help

Addresses:
    GET  /api/health            {"ok": true}
    POST /api/signup            {"name", "pass"} -> {"token", "name"}
    POST /api/login             {"name", "pass"} -> {"token", "name"}
    GET  /ws                    WebSocket, first message {"t": "hello", "token"}
"""
import argparse
import asyncio
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import struct
import time
from pathlib import Path

VERSION = 5
CLANS = {c + n for c in ("cinder", "grove", "tide", "dusk", "storm", "stone") for n in ("", "2", "3", "4")}
NAME_RE = re.compile(r"^[A-Za-z0-9_]{3,16}$")
CARD_RE = re.compile(r"^[a-z0-9_]{1,24}$")
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
MAX_FRAME = 16384
MAX_FRIENDS = 100
AWAY_LIMIT = 120
REPORT_LIMIT = 45
INVITE_LIMIT = 90
IDLE_LIMIT = 75
GRACE = 6
GRACE_LONG = 25
MAX_PASSES = 3
MAX_DUE = 200000
CORS = ("Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Headers: content-type\r\n"
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Max-Age: 86400\r\n")


def now():
    return int(time.time())


def now_ms():
    return int(time.time() * 1000)


def hash_password(password, salt):
    if hasattr(hashlib, "scrypt"):
        return "scrypt", hashlib.scrypt(password.encode(), salt=salt, n=2 ** 14, r=8, p=1, dklen=32)
    return "pbkdf2", hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 300000)


def check_password(password, salt, algo, stored):
    if algo == "scrypt":
        got = hashlib.scrypt(password.encode(), salt=salt, n=2 ** 14, r=8, p=1, dklen=32)
    else:
        got = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 300000)
    return hmac.compare_digest(got, stored)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class Limiter:
    def __init__(self):
        self.hits = {}

    def allow(self, key, count, seconds):
        t = time.time()
        row = [x for x in self.hits.get(key, []) if t - x < seconds]
        if len(row) >= count:
            self.hits[key] = row
            return False
        row.append(t)
        self.hits[key] = row
        if len(self.hits) > 20000:
            self.hits = {k: v for k, v in self.hits.items() if v and t - v[-1] < 3600}
        return True


class Store:
    def __init__(self, folder):
        Path(folder).mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(str(Path(folder) / "sealfall.db"), isolation_level=None)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, lname TEXT UNIQUE, salt BLOB,
                algo TEXT, hash BLOB, wins INTEGER DEFAULT 0, losses INTEGER DEFAULT 0, created INTEGER);
            CREATE TABLE IF NOT EXISTS tokens(h TEXT PRIMARY KEY, uid INTEGER, created INTEGER);
            CREATE TABLE IF NOT EXISTS friends(a INTEGER, b INTEGER, state INTEGER, PRIMARY KEY(a, b));
            CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, a INTEGER, b INTEGER, cfg TEXT, log TEXT,
                state TEXT, winner INTEGER, created INTEGER, updated INTEGER);
        """)

    def one(self, sql, *args):
        return self.db.execute(sql, args).fetchone()

    def all(self, sql, *args):
        return self.db.execute(sql, args).fetchall()

    def run(self, sql, *args):
        return self.db.execute(sql, args)

    def user(self, uid):
        r = self.one("SELECT id, name, wins, losses FROM users WHERE id=?", uid)
        return r and {"id": r[0], "name": r[1], "wins": r[2], "losses": r[3]}

    def user_by_name(self, name):
        r = self.one("SELECT id FROM users WHERE lname=?", str(name).lower())
        return r and self.user(r[0])

    def link(self, a, b):
        r = self.one("SELECT a, b, state FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)", a, b, b, a)
        return r and {"a": r[0], "b": r[1], "state": r[2]}

    def links(self, uid):
        return self.all("SELECT a, b, state FROM friends WHERE a=? OR b=?", uid, uid)


class Conn:
    def __init__(self, reader, writer, ip):
        self.reader, self.writer, self.ip = reader, writer, ip
        self.uid = None
        self.v = 1
        self.open = True
        self.budget = 60.0
        self.stamp = time.time()

    def send(self, obj):
        if not self.open:
            return
        data = json.dumps(obj, separators=(",", ":")).encode()
        n = len(data)
        head = bytes([0x81, n]) if n < 126 else (struct.pack("!BBH", 0x81, 126, n) if n < 65536 else struct.pack("!BBQ", 0x81, 127, n))
        try:
            self.writer.write(head + data)
            if self.writer.transport.get_write_buffer_size() > 1 << 20:
                self.close()
        except Exception:
            self.close()

    def close(self):
        if self.open:
            self.open = False
            try:
                self.writer.write(bytes([0x88, 0]))
                self.writer.close()
            except Exception:
                pass

    def spend(self):
        t = time.time()
        self.budget = min(60.0, self.budget + (t - self.stamp) * 15)
        self.stamp = t
        self.budget -= 1
        return self.budget >= 0


class Match:
    def __init__(self, mid, uids, cfg, log=None):
        self.id, self.uids, self.cfg, self.log = mid, uids, cfg, log or []
        self.reports = {}
        self.timers = {}
        self.hints = {}
        self.passes = [0, 0]
        self.vers = {}


class Server:
    def __init__(self, folder):
        self.st = Store(folder)
        self.limit = Limiter()
        self.conns = {}
        self.matches = {}
        self.playing = {}
        self.invites = {}
        self.queue = {}
        for mid, a, b, cfg, log in self.st.all("SELECT id, a, b, cfg, log FROM matches WHERE state='live'"):
            m = Match(mid, [a, b], json.loads(cfg), json.loads(log))
            self.matches[mid] = m
            self.playing[a] = self.playing[b] = mid

    def start_timers(self):
        for m in self.matches.values():
            for uid in m.uids:
                self.watch_away(m, uid)

    def seat(self, m, uid):
        return m.uids.index(uid)

    def online(self, uid):
        c = self.conns.get(uid)
        return bool(c and c.open)

    def to(self, uid, obj):
        c = self.conns.get(uid)
        if c:
            c.send(obj)

    def friend_list(self, uid):
        out = []
        for a, b, state in self.st.links(uid):
            other = self.st.user(b if a == uid else a)
            if not other:
                continue
            kind = "friend" if state == 1 else ("out" if a == uid else "in")
            row = {"name": other["name"], "st": kind}
            if kind == "friend":
                row.update(on=self.online(other["id"]), busy=other["id"] in self.playing, wins=other["wins"], losses=other["losses"])
            out.append(row)
        order = {"in": 0, "friend": 1, "out": 2}
        out.sort(key=lambda r: (order[r["st"]], not r.get("on", False), r["name"].lower()))
        return out

    def push_me(self, uid):
        u = self.st.user(uid)
        if u:
            self.to(uid, {"t": "me", "name": u["name"], "wins": u["wins"], "losses": u["losses"], "match": self.playing.get(uid), "now": now_ms(), "v": VERSION})

    def push_friends(self, uid):
        if self.online(uid):
            self.to(uid, {"t": "friends", "list": self.friend_list(uid)})

    def push_around(self, uid):
        self.push_friends(uid)
        for a, b, state in self.st.links(uid):
            if state == 1:
                self.push_friends(b if a == uid else a)

    def signup(self, body, ip):
        name, password = str(body.get("name", "")).strip(), str(body.get("pass", ""))
        if not NAME_RE.match(name):
            return 400, {"error": "A name has 3 to 16 letters, digits or _ ."}
        if not 8 <= len(password) <= 72:
            return 400, {"error": "A password has 8 characters or more."}
        if self.st.one("SELECT 1 FROM users WHERE lname=?", name.lower()):
            return 409, {"error": "That name is taken."}
        if not self.limit.allow(("signup", ip), 6, 3600):
            return 429, {"error": "Too many new accounts from this connection. Try again later."}
        salt = os.urandom(16)
        algo, digest = hash_password(password, salt)
        try:
            cur = self.st.run("INSERT INTO users(name, lname, salt, algo, hash, created) VALUES(?,?,?,?,?,?)",
                              name, name.lower(), salt, algo, digest, now())
        except sqlite3.IntegrityError:
            return 409, {"error": "That name is taken."}
        return 200, {"token": self.new_token(cur.lastrowid), "name": name}

    def login(self, body, ip):
        name, password = str(body.get("name", "")).strip(), str(body.get("pass", ""))
        if not self.limit.allow(("login", ip), 30, 600) or not self.limit.allow(("loginname", name.lower()), 12, 600):
            return 429, {"error": "Too many tries. Wait ten minutes."}
        r = self.st.one("SELECT id, name, salt, algo, hash FROM users WHERE lname=?", name.lower())
        if not r or len(password) > 72 or not check_password(password, r[2], r[3], r[4]):
            return 403, {"error": "Wrong name or password."}
        return 200, {"token": self.new_token(r[0]), "name": r[1]}

    def new_token(self, uid):
        token = secrets.token_urlsafe(32)
        self.st.run("INSERT INTO tokens(h, uid, created) VALUES(?,?,?)", token_hash(token), uid, now())
        old = self.st.all("SELECT h FROM tokens WHERE uid=? ORDER BY created DESC LIMIT -1 OFFSET 5", uid)
        for (h,) in old:
            self.st.run("DELETE FROM tokens WHERE h=?", h)
        return token

    def hello(self, conn, msg):
        r = self.st.one("SELECT uid FROM tokens WHERE h=?", token_hash(str(msg.get("token", ""))))
        if not r or not self.st.user(r[0]):
            conn.send({"t": "bye", "why": "signin"})
            conn.close()
            return
        uid = r[0]
        v = msg.get("v") if isinstance(msg.get("v"), int) else 1
        live = self.matches.get(self.playing.get(uid))
        if live and live.cfg.get("set") == 2 and v < 4:
            conn.send({"t": "bye", "why": "replaced"})
            conn.close()
            return
        old = self.conns.get(uid)
        if old and old is not conn:
            old.uid = None
            old.send({"t": "bye", "why": "replaced"})
            old.close()
        conn.uid = uid
        conn.v = v
        conn.token = token_hash(str(msg.get("token", "")))
        self.conns[uid] = conn
        self.push_me(uid)
        conn.send({"t": "friends", "list": self.friend_list(uid)})
        mid = self.playing.get(uid)
        if mid:
            m = self.matches[mid]
            timer = m.timers.pop(uid, None)
            if timer:
                timer.cancel()
            m.vers[uid] = conn.v
            conn.send(self.match_msg(m, uid))
            self.to(m.uids[1 - self.seat(m, uid)], {"t": "rival", "id": m.id, "on": True})
            if not self.online(m.uids[1 - self.seat(m, uid)]):
                conn.send({"t": "rival", "id": m.id, "on": False})
        for inv in self.invites.values():
            if inv["to"] == uid:
                conn.send({"t": "invite", "id": inv["id"], "from": self.st.user(inv["from"])["name"], "bo": inv["bo"]})
        self.push_around(uid)

    def gone(self, conn):
        uid = conn.uid
        if uid is None or self.conns.get(uid) is not conn:
            return
        del self.conns[uid]
        self.drop_invites(uid, "left")
        self.queue.pop(uid, None)
        mid = self.playing.get(uid)
        if mid:
            m = self.matches[mid]
            self.to(m.uids[1 - self.seat(m, uid)], {"t": "rival", "id": m.id, "on": False})
            self.watch_away(m, uid)
        self.push_around(uid)

    def watch_away(self, m, uid):
        if uid in m.timers or self.online(uid):
            return
        m.timers[uid] = asyncio.get_running_loop().call_later(AWAY_LIMIT, self.away_over, m.id, uid)

    def away_over(self, mid, uid):
        m = self.matches.get(mid)
        if not m or self.online(uid):
            return
        other = m.uids[1 - self.seat(m, uid)]
        if self.online(other):
            self.finish(m, self.seat(m, other), "forfeit")
        else:
            self.finish(m, None, "void")

    def finish(self, m, winner, why):
        if m.id not in self.matches:
            return
        del self.matches[m.id]
        for t in m.timers.values():
            t.cancel()
        for uid in m.uids:
            self.playing.pop(uid, None)
        self.st.run("UPDATE matches SET state=?, winner=?, log=?, updated=? WHERE id=?",
                    why, winner, json.dumps(m.log, separators=(",", ":")), now(), m.id)
        if winner is not None:
            self.st.run("UPDATE users SET wins=wins+1 WHERE id=?", m.uids[winner])
            self.st.run("UPDATE users SET losses=losses+1 WHERE id=?", m.uids[1 - winner])
        for uid in m.uids:
            self.to(uid, {"t": "ended", "id": m.id, "why": why, "winner": winner})
            self.push_me(uid)
        for uid in m.uids:
            self.push_around(uid)

    def drop_invites(self, uid, why):
        for iid, inv in list(self.invites.items()):
            if uid in (inv["from"], inv["to"]):
                self.end_invite(iid, why)

    def end_invite(self, iid, why):
        inv = self.invites.pop(iid, None)
        if not inv:
            return
        inv["timer"].cancel()
        for uid in (inv["from"], inv["to"]):
            self.to(uid, {"t": "invite_end", "id": iid, "why": why})

    def deck_ok(self, deck):
        return deck is None or (isinstance(deck, list) and len(deck) == 30 and all(isinstance(c, str) and CARD_RE.match(c) for c in deck))

    def side_ok(self, side):
        return side is None or (isinstance(side, list) and len(side) <= 12 and all(isinstance(c, str) and CARD_RE.match(c) for c in side))

    def plays_ok(self, msg):
        return msg.get("f") in CLANS and self.deck_ok(msg.get("deck")) and self.side_ok(msg.get("side"))

    @staticmethod
    def second_set(msg):
        """True when a deck uses The Twelfth Wave; games older than hello v4 do not know those cards."""
        return msg.get("set") == 2 or str(msg.get("f", "")).endswith("4")

    @staticmethod
    def looks(msg):
        """What a player shows the rival: cos, the three words that every game knows (card back, wax and table), and wear, a list of up to 12 things with ids like n_vael that newer games send as well. Each is None when it is missing or malformed."""
        c, w = msg.get("cos"), msg.get("wear")
        return {"cos": c if isinstance(c, list) and len(c) == 3 and all(isinstance(x, str) and re.fullmatch(r"[a-z]{0,12}", x) for x in c) else None,
                "wear": w if isinstance(w, list) and 0 < len(w) <= 12 and all(isinstance(x, str) and re.fullmatch(r"[a-z]_[a-z0-9_]{1,20}", x) for x in w) else None}

    def fits(self, conn, x):
        return not x["new"] or conn.v >= 4

    def handle(self, conn, msg):
        t = msg.get("t")
        if t == "ping":
            return conn.send({"t": "pong", "now": now_ms()})
        if t == "hello":
            return self.hello(conn, msg)
        uid = conn.uid
        if uid is None:
            return conn.send({"t": "bye", "why": "signin"})
        me = self.st.user(uid)
        fn = getattr(self, "on_" + str(t), None)
        if fn and t in ("add", "answer", "unfriend", "challenge", "cancel", "reply", "move", "quit", "void", "result", "logout", "delete", "queue", "unqueue", "sync", "at"):
            fn(conn, uid, me, msg)

    def on_add(self, conn, uid, me, msg):
        other = self.st.user_by_name(msg.get("name", ""))
        if not other:
            return conn.send({"t": "err", "text": "No player has that name."})
        if other["id"] == uid:
            return conn.send({"t": "err", "text": "That is your own name."})
        link = self.st.link(uid, other["id"])
        if link and link["state"] == 1:
            return conn.send({"t": "err", "text": f"{other['name']} is already your friend."})
        if link and link["a"] == uid:
            return conn.send({"t": "err", "text": f"You already asked {other['name']}."})
        if len(self.st.links(uid)) >= MAX_FRIENDS:
            return conn.send({"t": "err", "text": "Your friends list is full."})
        if link:
            self.st.run("UPDATE friends SET state=1 WHERE a=? AND b=?", link["a"], link["b"])
            conn.send({"t": "note", "text": f"{other['name']} is now your friend"})
        else:
            if not self.limit.allow(("add", uid), 20, 3600):
                return conn.send({"t": "err", "text": "Too many requests. Try again later."})
            self.st.run("INSERT INTO friends(a, b, state) VALUES(?,?,0)", uid, other["id"])
            conn.send({"t": "note", "text": f"Request sent to {other['name']}"})
            self.to(other["id"], {"t": "note", "text": f"{me['name']} wants to be your friend"})
        self.push_friends(uid)
        self.push_friends(other["id"])

    def on_answer(self, conn, uid, me, msg):
        other = self.st.user_by_name(msg.get("name", ""))
        link = other and self.st.link(uid, other["id"])
        if not link or link["state"] != 0 or link["b"] != uid:
            return self.push_friends(uid)
        if msg.get("yes"):
            self.st.run("UPDATE friends SET state=1 WHERE a=? AND b=?", link["a"], link["b"])
            self.to(other["id"], {"t": "note", "text": f"{me['name']} is now your friend"})
        else:
            self.st.run("DELETE FROM friends WHERE a=? AND b=?", link["a"], link["b"])
        self.push_friends(uid)
        self.push_friends(other["id"])

    def on_unfriend(self, conn, uid, me, msg):
        other = self.st.user_by_name(msg.get("name", ""))
        link = other and self.st.link(uid, other["id"])
        if link:
            self.st.run("DELETE FROM friends WHERE a=? AND b=?", link["a"], link["b"])
            self.push_friends(other["id"])
        self.push_friends(uid)

    def on_challenge(self, conn, uid, me, msg):
        other = self.st.user_by_name(msg.get("name", ""))
        link = other and self.st.link(uid, other["id"])
        if not link or link["state"] != 1:
            return conn.send({"t": "err", "text": "You can only challenge a friend."})
        if not self.plays_ok(msg):
            return conn.send({"t": "err", "text": "That deck cannot be used."})
        if uid in self.playing:
            return conn.send({"t": "err", "text": "You are in a duel."})
        if not self.online(other["id"]):
            return conn.send({"t": "err", "text": f"{other['name']} is not online."})
        if other["id"] in self.playing:
            return conn.send({"t": "err", "text": f"{other['name']} is in a duel."})
        if any(inv["to"] == other["id"] for inv in self.invites.values()):
            return conn.send({"t": "err", "text": f"{other['name']} is answering another challenge."})
        bo = self.format_of(conn, msg)
        if bo == 3 and self.conns[other["id"]].v < 3:
            return conn.send({"t": "err", "text": f"{other['name']} needs the newest game version for a best of 3."})
        if self.second_set(msg) and self.conns[other["id"]].v < 4:
            return conn.send({"t": "err", "text": f"{other['name']} needs the newest game version for these cards."})
        self.drop_invites(uid, "cancelled")
        self.queue.pop(uid, None)
        iid = secrets.token_hex(8)
        timer = asyncio.get_running_loop().call_later(INVITE_LIMIT, self.end_invite, iid, "expired")
        self.invites[iid] = {"id": iid, "from": uid, "to": other["id"], "f": msg["f"], "deck": msg.get("deck"), "side": msg.get("side"), "bo": bo, "new": self.second_set(msg), "cos": self.looks(msg), "timer": timer}
        conn.send({"t": "waiting", "id": iid, "name": other["name"]})
        self.to(other["id"], {"t": "invite", "id": iid, "from": me["name"], "bo": bo})

    def on_cancel(self, conn, uid, me, msg):
        for iid, inv in list(self.invites.items()):
            if inv["from"] == uid:
                self.end_invite(iid, "cancelled")

    def on_reply(self, conn, uid, me, msg):
        inv = self.invites.get(str(msg.get("id", "")))
        if not inv or inv["to"] != uid:
            return
        if not msg.get("yes"):
            return self.end_invite(inv["id"], "busy" if msg.get("busy") else "declined")
        if not self.plays_ok(msg):
            return self.end_invite(inv["id"], "declined")
        a, b = inv["from"], inv["to"]
        if a in self.playing or b in self.playing or not self.online(a):
            return self.end_invite(inv["id"], "expired")
        if inv["bo"] == 3 and conn.v < 3 or not self.fits(conn, inv):
            return self.end_invite(inv["id"], "declined")
        if self.second_set(msg) and self.conns[a].v < 4:
            conn.send({"t": "err", "text": f"{self.st.user(a)['name']} needs the newest game version for these cards."})
            self.to(a, {"t": "err", "text": f"{me['name']} plays cards your game does not have yet. Update the game."})
            return self.end_invite(inv["id"], "declined")
        self.invites.pop(inv["id"])
        inv["timer"].cancel()
        self.make_match([(a, inv["f"], inv["deck"], inv["side"], inv["cos"]), (b, msg["f"], msg.get("deck"), msg.get("side"), self.looks(msg))], inv["bo"], inv["new"] or self.second_set(msg))

    def format_of(self, conn, msg):
        return 3 if conn.v >= 3 and msg.get("bo") == 3 else 1

    def make_match(self, sides, bo=1, new=False):
        if secrets.randbelow(2):
            sides.reverse()
        cfg = {"seed": secrets.randbelow(2 ** 31 - 1) + 1, "f": [s[1] for s in sides], "decks": [s[2] for s in sides],
               "names": [self.st.user(s[0])["name"] for s in sides], "t0": now_ms()}
        if new:
            cfg["set"] = 2
        for k in ("cos", "wear"):
            if any(s[4][k] for s in sides):
                cfg[k] = [s[4][k] for s in sides]
        if bo == 3:
            cfg["bo"] = 3
            cfg["sides"] = [s[3] for s in sides]
        m = Match(secrets.token_hex(8), [s[0] for s in sides], cfg)
        self.matches[m.id] = m
        self.st.run("INSERT INTO matches(id, a, b, cfg, log, state, created, updated) VALUES(?,?,?,?,?,?,?,?)",
                    m.id, m.uids[0], m.uids[1], json.dumps(cfg, separators=(",", ":")), "[]", "live", now(), now())
        for u in m.uids:
            self.playing[u] = m.id
            self.queue.pop(u, None)
            self.drop_invites(u, "cancelled")
            m.vers[u] = self.conns[u].v if u in self.conns else 1
            self.to(u, self.match_msg(m, u))
        for u in m.uids:
            self.push_around(u)

    def match_msg(self, m, uid, reset=False):
        msg = {"t": "match", "id": m.id, "cfg": m.cfg, "me": self.seat(m, uid), "log": m.log, "now": now_ms()}
        if reset:
            msg["reset"] = True
        return msg

    def on_queue(self, conn, uid, me, msg):
        if not self.plays_ok(msg):
            return conn.send({"t": "err", "text": "That deck cannot be used."})
        if uid in self.playing:
            return conn.send({"t": "err", "text": "You are in a duel."})
        self.drop_invites(uid, "cancelled")
        self.queue.pop(uid, None)
        bo = self.format_of(conn, msg)
        for other, q in list(self.queue.items()):
            if not self.online(other) or other in self.playing:
                del self.queue[other]
            elif q["bo"] == bo and self.fits(conn, q) and (not self.second_set(msg) or self.conns[other].v >= 4):
                del self.queue[other]
                return self.make_match([(other, q["f"], q["deck"], q["side"], q["cos"]), (uid, msg["f"], msg.get("deck"), msg.get("side"), self.looks(msg))], bo, q["new"] or self.second_set(msg))
        self.queue[uid] = {"f": msg["f"], "deck": msg.get("deck"), "side": msg.get("side"), "bo": bo, "new": self.second_set(msg), "cos": self.looks(msg)}
        conn.send({"t": "queued", "on": True})

    def on_unqueue(self, conn, uid, me, msg):
        self.queue.pop(uid, None)
        conn.send({"t": "queued", "on": False})

    def on_sync(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        if m:
            conn.send(self.match_msg(m, uid, reset=True))

    def on_at(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        seq, s, due = msg.get("seq"), msg.get("s"), msg.get("due")
        if not m or seq != len(m.log) or s not in (0, 1) or not isinstance(due, int) or due > now_ms() + MAX_DUE:
            return
        m.hints[uid] = (seq, s, due)
        self.arm_clock(m)

    def arm_clock(self, m):
        seq = len(m.log)
        said = {u: h for u, h in m.hints.items() if h[0] == seq}
        if not said or any(m.vers.get(u, 1) < 2 for u in m.uids):
            return
        if len(set(said.values())) > 1:
            return self.finish(m, None, "void")
        _, s, due = next(iter(said.values()))
        if len(said) < 2 and m.uids[s] in said:
            return
        old = m.timers.pop("clock", None)
        if old:
            old.cancel()
        wait = max(0, due - now_ms()) / 1000 + (GRACE if len(said) == 2 else GRACE_LONG)
        m.timers["clock"] = asyncio.get_running_loop().call_later(wait, self.clock_over, m.id, seq, s)

    def clock_over(self, mid, seq, s):
        m = self.matches.get(mid)
        if not m or len(m.log) != seq:
            return
        m.timers.pop("clock", None)
        self.add_move(m, {"f": 1, "s": s}, tell_mover=True)
        self.count_pass(m, s, True)

    def add_move(self, m, move, tell_mover):
        seq = len(m.log)
        move["ts"] = now_ms()
        m.log.append(move)
        timer = m.timers.pop("clock", None)
        if timer:
            timer.cancel()
        self.st.run("UPDATE matches SET log=?, updated=? WHERE id=?", json.dumps(m.log, separators=(",", ":")), now(), m.id)
        self.to(m.uids[1 - move["s"]], {"t": "move", "id": m.id, "seq": seq, "m": move})
        self.to(m.uids[move["s"]], {"t": "move", "id": m.id, "seq": seq, "m": move} if tell_mover else {"t": "ack", "id": m.id, "seq": seq, "ts": move["ts"]})

    def count_pass(self, m, s, passed):
        m.passes[s] = m.passes[s] + 1 if passed else 0
        if m.passes[s] >= MAX_PASSES:
            self.finish(m, 1 - s, "timeout")

    def my_match(self, uid, msg):
        m = self.matches.get(self.playing.get(uid, ""))
        return m if m and m.id == msg.get("id") else None

    def on_move(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        seq, move = msg.get("seq"), msg.get("m")
        if not m or not isinstance(seq, int) or not isinstance(move, dict) or len(m.log) >= 4000:
            return
        if seq > len(m.log):
            return conn.send({"t": "resync", "id": m.id, "n": len(m.log)})
        if seq < len(m.log):
            if m.log[seq].get("f") and m.log[seq].get("s") == self.seat(m, uid):
                conn.send(self.match_msg(m, uid, reset=True))
            return
        move["s"] = self.seat(m, uid)
        move.pop("f", None)
        self.add_move(m, move, tell_mover=False)
        self.count_pass(m, move["s"], bool(move.get("auto")))

    def on_quit(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        if m:
            self.finish(m, 1 - self.seat(m, uid), "quit")

    def on_void(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        if m:
            self.finish(m, None, "void")

    def on_result(self, conn, uid, me, msg):
        m = self.my_match(uid, msg)
        w = msg.get("winner")
        if not m or w not in (0, 1):
            return
        m.reports[uid] = w
        if len(m.reports) == 2:
            a, b = m.reports.values()
            return self.finish(m, a if a == b else None, "done" if a == b else "void")
        if "report" not in m.timers:
            m.timers["report"] = asyncio.get_running_loop().call_later(REPORT_LIMIT, self.report_over, m.id)

    def report_over(self, mid):
        m = self.matches.get(mid)
        if m and len(m.reports) < 2:
            self.finish(m, None, "void")

    def on_logout(self, conn, uid, me, msg):
        self.st.run("DELETE FROM tokens WHERE h=?", getattr(conn, "token", ""))
        conn.send({"t": "bye", "why": "out"})
        conn.close()

    def on_delete(self, conn, uid, me, msg):
        r = self.st.one("SELECT salt, algo, hash FROM users WHERE id=?", uid)
        if not self.limit.allow(("delete", uid), 8, 600) or not r or not check_password(str(msg.get("pass", ""))[:72], r[0], r[1], r[2]):
            return conn.send({"t": "err", "text": "Wrong password."})
        m = self.matches.get(self.playing.get(uid, ""))
        if m:
            self.finish(m, 1 - self.seat(m, uid), "quit")
        self.drop_invites(uid, "cancelled")
        self.queue.pop(uid, None)
        friends = [b if a == uid else a for a, b, _ in self.st.links(uid)]
        self.st.run("DELETE FROM friends WHERE a=? OR b=?", uid, uid)
        self.st.run("DELETE FROM tokens WHERE uid=?", uid)
        self.st.run("DELETE FROM users WHERE id=?", uid)
        conn.send({"t": "bye", "why": "deleted"})
        conn.uid = None
        self.conns.pop(uid, None)
        conn.close()
        for f in friends:
            self.push_friends(f)


async def read_frame(reader):
    head = await reader.readexactly(2)
    fin, op, masked, n = head[0] & 0x80, head[0] & 0x0F, head[1] & 0x80, head[1] & 0x7F
    if n == 126:
        n = struct.unpack("!H", await reader.readexactly(2))[0]
    elif n == 127:
        n = struct.unpack("!Q", await reader.readexactly(8))[0]
    if n > MAX_FRAME or not masked:
        raise ValueError("frame")
    key = await reader.readexactly(4)
    data = bytearray(await reader.readexactly(n))
    for i in range(n):
        data[i] ^= key[i & 3]
    return fin, op, bytes(data)


async def websocket(server, conn, headers):
    key = headers.get("sec-websocket-key", "")
    accept = base64.b64encode(hashlib.sha1((key + WS_GUID).encode()).digest()).decode()
    conn.writer.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                       f"Sec-WebSocket-Accept: {accept}\r\n\r\n").encode())
    parts = b""
    try:
        while conn.open:
            fin, op, data = await asyncio.wait_for(read_frame(conn.reader), IDLE_LIMIT)
            if op == 8:
                break
            if op == 9:
                conn.writer.write(bytes([0x8A, len(data)]) + data if len(data) < 126 else bytes([0x8A, 0]))
                continue
            if op not in (0, 1):
                continue
            parts += data
            if len(parts) > MAX_FRAME:
                break
            if not fin:
                continue
            text, parts = parts, b""
            if not conn.spend():
                break
            try:
                msg = json.loads(text)
            except ValueError:
                break
            if isinstance(msg, dict):
                server.handle(conn, msg)
    except (asyncio.IncompleteReadError, asyncio.TimeoutError, ConnectionError, ValueError, OSError):
        pass
    finally:
        server.gone(conn)
        conn.close()


def reply(writer, status, obj):
    body = b"" if status == 204 else json.dumps(obj).encode()
    text = {200: "OK", 204: "No Content", 400: "Bad Request", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 413: "Too Large", 429: "Too Many Requests"}.get(status, "Error")
    writer.write((f"HTTP/1.1 {status} {text}\r\nContent-Type: application/json\r\nContent-Length: {len(body)}\r\n"
                  f"Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n{CORS}Connection: close\r\n\r\n").encode() + body)


async def client(server, reader, writer):
    try:
        raw = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 15)
        lines = raw.decode("latin-1").split("\r\n")
        method, path = lines[0].split(" ")[:2]
        headers = {k.strip().lower(): v.strip() for k, v in (line.split(":", 1) for line in lines[1:] if ":" in line)}
        peer = writer.get_extra_info("peername")
        ip = headers.get("x-forwarded-for", "").split(",")[-1].strip() or (peer[0] if peer else "?")
        path = path.split("?")[0]
        if method == "GET" and path == "/ws" and headers.get("upgrade", "").lower() == "websocket":
            if not server.limit.allow(("ws", ip), 120, 60):
                reply(writer, 429, {"error": "Too many connections."})
            else:
                return await websocket(server, Conn(reader, writer, ip), headers)
        elif method == "OPTIONS":
            reply(writer, 204, {})
        elif method == "GET" and path == "/api/health":
            reply(writer, 200, {"ok": True, "v": VERSION, "online": len(server.conns), "duels": len(server.matches)})
        elif method == "POST" and path in ("/api/signup", "/api/login"):
            n = int(headers.get("content-length", "0") or 0)
            if n > 2048:
                reply(writer, 413, {"error": "Too large."})
            else:
                try:
                    body = json.loads(await asyncio.wait_for(reader.readexactly(n), 15))
                except ValueError:
                    body = None
                if not isinstance(body, dict):
                    reply(writer, 400, {"error": "Bad request."})
                else:
                    fn = server.signup if path == "/api/signup" else server.login
                    status, obj = fn(body, ip)
                    reply(writer, status, obj)
        else:
            reply(writer, 404, {"error": "Not found."})
        await writer.drain()
    except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError, ConnectionError, ValueError, OSError):
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass


async def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", required=True, help="folder for the database")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8796)
    ap.add_argument("--away", type=int, default=AWAY_LIMIT, help="seconds a player may be gone from a duel before losing it")
    ap.add_argument("--grace", type=float, default=GRACE, help="seconds after a clock runs out before the server passes for the player")
    ap.add_argument("--grace-long", type=float, default=GRACE_LONG, help="the same when only the waiting phone has reported the clock")
    a = ap.parse_args()
    globals()["AWAY_LIMIT"] = a.away
    globals()["GRACE"] = a.grace
    globals()["GRACE_LONG"] = a.grace_long
    server = Server(a.data)
    server.start_timers()
    srv = await asyncio.start_server(lambda r, w: client(server, r, w), a.host, a.port, limit=8192)
    print(f"Sealfall server on http://{a.host}:{a.port}", flush=True)
    async with srv:
        await srv.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
