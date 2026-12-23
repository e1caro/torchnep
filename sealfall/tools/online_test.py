"""online_test.py - two players on this PC play Sealfall online through the real server code.

Starts sealfall-server/sealfall_server.py on a free local port with an empty data folder and
throwaway accounts, opens two phone-sized browser windows on the game (http://localhost:8795,
the "sealfall" preview server must be running) and drives the real screens: new account, add a
friend, accept, challenge, accept, then random legal moves until the duel ends. On the way one
player loses the connection, the other reloads the page, and later duels test giving up, the
away rule, the rival queue, the turn clock (shortened to a twentieth) and a best of 3 with side decks. Screenshots go to the folder given.

usage:
    python online_test.py SHOTS_FOLDER
    python online_test.py --help
"""
import json
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

if len(sys.argv) != 2 or sys.argv[1] in ("-h", "--help"):
    print(__doc__)
    sys.exit(0)
sys.path.insert(0, str(Path.home() / "ClaudeHub"))
try:
    from jobtrack import Job
except ImportError:
    Job = None

SHOTS = Path(sys.argv[1])
SHOTS.mkdir(parents=True, exist_ok=True)
SERVER = Path(__file__).resolve().parents[2] / "sealfall-server" / "sealfall_server.py"
sock = socket.socket()
sock.bind(("127.0.0.1", 0))
PORT = sock.getsockname()[1]
sock.close()
API = f"http://localhost:{PORT}"
PAGE = f"http://localhost:8795/?server={API}&clock=0.05"
fails = []
checks = 0


def check(what, ok, extra=""):
    global checks
    checks += 1
    print(("ok   " if ok else "FAIL ") + what + (f"  {extra}" if extra and not ok else ""))
    if not ok:
        fails.append(what)


BOT = """
(fast)=>{
  let s=Date.now()%100000;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
  window.__fast=fast;clearInterval(window.__bot);
  window.__bot=setInterval(()=>{
    if(!NET||duelOver())return;
    if(SW){if(!SW.done&&!window.__holdswap){const a=Object.keys(SW.side),d=Object.keys(SW.deck);swapTap('side:'+a[Math.floor(rnd()*a.length)]);swapTap('deck:'+d[Math.floor(rnd()*d.length)]);swapEnd();}return;}
    if(window.__fast&&!NET.replay)FAST=true;
    if(typeof modalResolve==='function'&&!modalEl.hidden&&modalEl.textContent.includes('opening hand')){const r=modalResolve;modalResolve=null;modalEl.hidden=true;r(rnd()<.3?'redo':'keep');return;}
    const p=G.players[NET.me],o=G.players[1-NET.me];
    if(UI.mode==='target'&&UI.resolve){const c=UI.cands;if(UI.optional&&rnd()<.2)UI.resolve(null);else UI.resolve(findUnit(c[Math.floor(rnd()*c.length)]).u);return;}
    if(UI.mode==='defend'&&UI.resolve){
      const B=UI.def.B,a=p.hand.findIndex(c=>canAmbush(p,c));
      if(a>=0&&p.field.length<MAXFIELD&&rnd()<.6){tapDefend('h:'+a);return;}
      for(const u of p.field)if(canCover(u,B)&&rnd()<.4)tapDefend('u:'+u.uid);
      UI.resolve();return;}
    if(UI.mode==='idle'&&UI.netAct){
      const plays=p.hand.map((c,i)=>i).filter(i=>!playable(p,p.hand[i])),atks=G.n>1?[p.champ,...p.field].filter(u=>canAttack(p,u)):[],r=rnd();
      if(plays.length&&r<.5){UI.netAct({a:'play',i:plays[Math.floor(rnd()*plays.length)]});return;}
      if(atks.length&&r<.92){const a=atks[Math.floor(rnd()*atks.length)],ts=[o.champ,...o.field.filter(u=>u.spent)];UI.netAct({a:'attack',u:a.uid,t:ts[Math.floor(rnd()*ts.length)].uid});return;}
      UI.netAct({a:'end'});}
  },fast?5:60);
}
"""
STATE = ("()=>({net:!!NET,over:!!G&&duelOver(),ser:G&&G.ser?G.ser.w:null,sw:SW?{done:SW.done,pid:SW.pid}:null,g:!!G,winner:G?G.winner:null,me:NET?NET.me:null,moves:NET?NET.log.length:-1,turns:G?G.n:0,"
         "up:ON.up,wait:ON.wait,token:!!ON.token,title:!titleEl.hidden,modal:modalEl.hidden?'':modalEl.textContent.slice(0,90),"
         "queue:ON.queue,clock:NET&&NET.clock?{seat:NET.clock.seat,kind:NET.clock.kind,due:NET.clock.due}:null,clk:(document.querySelector('.clk')||{}).textContent||'',forced:NET?NET.log.filter(e=>e.f).length:0,autos:NET?NET.log.filter(e=>e.auto).length:0,"
         "rec:ON.me?[ON.me.wins,ON.me.losses]:null,friends:ON.friends.map(f=>f.name+':'+f.st+':'+(f.on?1:0)+(f.busy?'b':'')),err:ON.err})")


def state(pg):
    return pg.evaluate(STATE)


def wait(pg, fn, seconds=15):
    end = time.time() + seconds
    while time.time() < end:
        s = state(pg)
        if fn(s):
            return s
        pg.wait_for_timeout(120)
    return state(pg)


def click(pg, sel):
    pg.locator(sel).first.click()
    pg.wait_for_timeout(250)


job = Job("sealfall-online-test", 12, project="Sealfall") if Job else None


def step(n, phase):
    print("--", phase)
    if job:
        job.step(n, phase=phase)


data = tempfile.mkdtemp(prefix="sealfall_online_")
srv = subprocess.Popen([sys.executable, str(SERVER), "--data", data, "--port", str(PORT), "--away", "4", "--grace", "1", "--grace-long", "3"], stdout=subprocess.DEVNULL)
for _ in range(60):
    try:
        urllib.request.urlopen(API + "/api/health", timeout=1)
        break
    except OSError:
        time.sleep(0.1)
names = ["Ana_" + secrets.token_hex(2), "Ben_" + secrets.token_hex(2)]
pw = [secrets.token_urlsafe(10), secrets.token_urlsafe(10)]
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pages = []
        for i in range(2):
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            pg = ctx.new_page()
            pg.on("pageerror", lambda e, i=i: errs.append(f"page {i}: {str(e)[:200]} {(e.stack or "")[:900]}"))
            pg.goto(PAGE)
            pg.wait_for_timeout(900)
            pages.append(pg)
        A, B = pages

        step(1, "accounts")
        for i, pg in enumerate(pages):
            if i == 0:
                pg.screenshot(path=str(SHOTS / "1_title_online.png"))
            click(pg, '[data-act="homeonline"]')
            pg.wait_for_timeout(450)
            if i == 0:
                click(pg, '[data-act="osign"][data-v="login"]')
                check("empty form gives a plain error", "A name has 3 to 16" in state(pg)["err"])
            pg.fill('[data-in="oname"]', names[i])
            pg.fill('[data-in="opass"]', pw[i])
            if i == 0:
                pg.screenshot(path=str(SHOTS / "2_sign_in.png"))
            click(pg, '[data-act="osign"][data-v="signup"]')
            s = wait(pg, lambda s: s["up"])
            check(f"player {i + 1} has an account and is connected", s["token"] and s["up"], json.dumps(s)[:300])
        A.screenshot(path=str(SHOTS / "3_no_friends.png"))

        step(2, "friends")
        A.fill('[data-in="oadd"]', "nobody_here_x")
        click(A, '[data-act="oadd"]')
        check("unknown name gives a plain error", "No player has that name" in wait(A, lambda s: s["err"])["err"])
        A.fill('[data-in="oadd"]', names[1])
        A.keyboard.press("Enter")
        s = wait(B, lambda s: any(":in:" in f for f in s["friends"]))
        check("friend request reaches the other player", s["friends"] == [f"{names[0]}:in:0"], str(s["friends"]))
        B.screenshot(path=str(SHOTS / "4_request.png"))
        click(B, '[data-act="oyes"]')
        s = wait(A, lambda s: any(":friend:1" in f for f in s["friends"]))
        check("both are friends and online", s["friends"] == [f"{names[1]}:friend:1"], str(s["friends"]))
        A.screenshot(path=str(SHOTS / "5_friends.png"))

        step(3, "challenge")
        click(B, '[data-act="back"]')
        click(A, '[data-act="ochal"]')
        s = wait(A, lambda s: s["wait"])
        check("challenger waits", s["wait"] == names[1])
        A.screenshot(path=str(SHOTS / "6_waiting.png"))
        B.wait_for_selector(".invcard", timeout=5000)
        B.wait_for_timeout(700)
        B.screenshot(path=str(SHOTS / "7_invite.png"))
        click(B, '[data-act="ino"]')
        s = wait(A, lambda s: not s["wait"])
        check("decline is shown to the challenger", "not now" in s["err"], s["err"])
        click(A, '[data-act="ochal"]')
        B.wait_for_selector(".invcard", timeout=5000)
        click(B, '[data-act="iyes"]')
        sa = wait(A, lambda s: s["net"] and "opening hand" in s["modal"], 20)
        sb = wait(B, lambda s: s["net"])
        check("both are in the same duel", sa["net"] and sb["net"] and {sa["me"], sb["me"]} == {0, 1}, json.dumps([sa, sb])[:400])
        A.screenshot(path=str(SHOTS / "8_opening_hand.png"))

        step(4, "duel with a lost connection and a reload")
        A.evaluate(BOT, False)
        B.evaluate(BOT, False)
        wait(A, lambda s: s["turns"] >= 2, 60)
        A.wait_for_timeout(1500)
        A.screenshot(path=str(SHOTS / "9_duel_a.png"))
        B.screenshot(path=str(SHOTS / "9_duel_b.png"))
        A.evaluate(BOT, True)
        B.evaluate(BOT, True)
        wait(A, lambda s: s["moves"] >= 12 or s["over"], 60)
        A.evaluate("()=>ON.ws.close()")
        s = wait(A, lambda s: s["up"], 20)
        check("lost connection comes back by itself", s["up"] and s["net"], json.dumps(s)[:300])
        wait(B, lambda s: s["moves"] >= 18 or s["over"], 60)
        before = state(B)
        if not before["over"]:
            B.reload()
            B.wait_for_timeout(1200)
            s = wait(B, lambda s: s["net"] and s["moves"] >= before["moves"], 30)
            check("reload returns to the duel", s["net"] and s["moves"] >= before["moves"], json.dumps(s)[:300])
            B.evaluate(BOT, True)
        sa = wait(A, lambda s: s["over"] or not s["net"], 150)
        sb = wait(B, lambda s: s["over"] or not s["net"], 30)
        check("duel ends with the same winner on both", sa["over"] and sb["over"] and sa["winner"] == sb["winner"] and sa["winner"] in (0, 1), json.dumps([sa, sb])[:500])
        print("     end states", json.dumps({k: [sa[k], sb[k]] for k in ("winner", "me", "moves", "turns", "net", "modal")})[:400])
        winner_page, loser_page = (A, B) if sa["winner"] == sa["me"] else (B, A)
        winner_page.evaluate("()=>{FAST=false;clearInterval(window.__bot);}")
        loser_page.evaluate("()=>{FAST=false;clearInterval(window.__bot);}")
        winner_page.wait_for_selector('#modal [data-m]', timeout=15000)
        winner_page.wait_for_timeout(600)
        winner_page.screenshot(path=str(SHOTS / "10_victory.png"))
        loser_page.wait_for_selector('#modal [data-m]', timeout=15000)
        loser_page.screenshot(path=str(SHOTS / "10_defeat.png"))
        check("winner sees Victory, loser sees Defeat", "Victory" in state(winner_page)["modal"] and "Defeat" in state(loser_page)["modal"])
        s = wait(winner_page, lambda s: s["rec"] == [1, 0])
        check("record counts the win", s["rec"] == [1, 0], str(s["rec"]))
        s = wait(loser_page, lambda s: s["rec"] == [0, 1])
        check("record counts the loss", s["rec"] == [0, 1], str(s["rec"]))
        for pg in pages:
            click(pg, '#modal [data-m]')
            wait(pg, lambda s: s["title"] and not s["g"])

        def new_duel(stop_at=0):
            for pg in pages:
                pg.evaluate("()=>{closeSheet();renderTitle();}")
                pg.wait_for_timeout(350)
            click(A, '[data-act="homeonline"]')
            A.wait_for_selector('[data-act="ochal"]', timeout=8000)
            click(A, '[data-act="ochal"]')
            B.wait_for_selector(".invcard", timeout=8000)
            click(B, '[data-act="iyes"]')
            wait(A, lambda s: s["net"])
            wait(B, lambda s: s["net"])
            for pg in pages:
                pg.evaluate(BOT, True)
                if stop_at:
                    pg.evaluate("n=>{const t=setInterval(()=>{if(!G||G.over||G.n>=n){clearInterval(t);clearInterval(window.__bot);FAST=false;if(G)render();}},15);}", stop_at)

        step(5, "giving up")
        new_duel(6)
        wait(A, lambda s: s["turns"] >= 6, 60)
        A.evaluate("()=>{clearInterval(window.__bot);FAST=false;openMenu();}")
        A.wait_for_timeout(300)
        A.screenshot(path=str(SHOTS / "11_menu.png"))
        click(A, '[data-act="quit"]')
        B.evaluate("()=>{FAST=false;}")
        B.wait_for_selector('#modal [data-m]', timeout=10000)
        B.wait_for_timeout(500)
        B.screenshot(path=str(SHOTS / "12_rival_gave_up.png"))
        check("the other player is told and wins", "gave up" in state(B)["modal"] and "Victory" in state(B)["modal"], state(B)["modal"])
        click(B, '#modal [data-m]')
        s = wait(A, lambda s: s["title"] and not s["g"])
        check("the one who gave up is back on the main screen", s["title"] and not s["net"])

        step(6, "away rule")
        new_duel(3)
        wait(A, lambda s: s["turns"] >= 3, 60)
        B.evaluate("()=>{clearInterval(window.__bot);ON.held=true;ON.ws.close();}")
        A.evaluate("()=>{clearInterval(window.__bot);FAST=false;render();}")
        A.wait_for_timeout(2600)
        A.screenshot(path=str(SHOTS / "13_rival_away.png"))
        A.wait_for_selector('#modal [data-m]', timeout=12000)
        check("a player who stays away loses", "was away" in state(A)["modal"], state(A)["modal"])
        A.screenshot(path=str(SHOTS / "14_away_win.png"))
        click(A, '#modal [data-m]')
        B.evaluate("()=>{ON.held=false;onConnect();}")
        B.wait_for_selector('#modal [data-m]', timeout=12000)
        check("the one who was away is told", "ended while you were away" in state(B)["modal"], state(B)["modal"])
        click(B, '#modal [data-m]')

        step(7, "find a rival")
        for pg in pages:
            pg.evaluate("()=>{closeSheet();renderTitle();}")
            pg.wait_for_timeout(350)
        click(A, '[data-act="homeonline"]')
        A.wait_for_selector('[data-act="oqueue"]:not([disabled])', timeout=8000)
        click(A, '[data-act="oqueue"]')
        s = wait(A, lambda s: s["queue"])
        check("first player waits in the queue", s["queue"] and not s["net"])
        A.screenshot(path=str(SHOTS / "17_looking.png"))
        click(A, '[data-act="ounqueue"]')
        check("leaving the queue", not wait(A, lambda s: not s["queue"])["queue"])
        click(A, '[data-act="oqueue"]')
        wait(A, lambda s: s["queue"])
        click(A, '[data-act="back"]')
        A.wait_for_timeout(300)
        A.screenshot(path=str(SHOTS / "18_looking_title.png"))
        click(B, '[data-act="homeonline"]')
        B.wait_for_selector('[data-act="oqueue"]:not([disabled])', timeout=8000)
        click(B, '[data-act="oqueue"]')
        sa = wait(A, lambda s: s["net"])
        sb = wait(B, lambda s: s["net"])
        check("two players who look are paired", sa["net"] and sb["net"] and {sa["me"], sb["me"]} == {0, 1}, json.dumps([sa, sb])[:300])

        step(8, "turn clock")
        s = wait(A, lambda s: s["clock"] and s["clock"]["due"] and s["clk"], 10)
        check("countdown shows in the opening hand", bool(s["clk"]) and s["clock"]["kind"] == "mull", json.dumps(s)[:300])
        A.screenshot(path=str(SHOTS / "19_clock_opening.png"))
        sa = wait(A, lambda s: s["turns"] >= 1 and s["clock"] and s["clock"]["kind"] == "act", 20)
        check("opening hands are kept by themselves when nobody answers", sa["turns"] >= 1 and sa["autos"] >= 2, json.dumps(sa)[:300])
        A.wait_for_timeout(1200)
        A.screenshot(path=str(SHOTS / "20_clock_turn.png"))
        check("countdown shows on the board", bool(state(A)["clk"]), json.dumps(state(A))[:200])
        A.wait_for_selector('#modal [data-m]', timeout=40000)
        B.wait_for_selector('#modal [data-m]', timeout=10000)
        ma, mb = state(A)["modal"], state(B)["modal"]
        check("three run-outs in a row lose the duel", ("clock run out" in ma) and ("clock run out" in mb) and (("Victory" in ma) != ("Victory" in mb)), ma + " | " + mb)
        (A if "Victory" not in ma else B).screenshot(path=str(SHOTS / "21_clock_loss.png"))
        for pg in pages:
            click(pg, '#modal [data-m]')
            wait(pg, lambda s: s["title"] and not s["g"])

        step(9, "frozen phone and late move")
        new_duel(2)
        wait(A, lambda s: s["turns"] >= 2, 60)
        for pg in pages:
            pg.evaluate("()=>{clearInterval(window.__bot);FAST=false;render();}")
        dec = wait(A, lambda s: s["clock"] and s["clock"]["kind"] == "act" and s["clock"]["due"], 30)
        frozen, other = (A, B) if dec["clock"]["seat"] == dec["me"] else (B, A)
        frozen.evaluate("()=>{clearInterval(NET.tick);}")
        s = wait(other, lambda s: s["forced"] >= 1, 30)
        check("server passes for a phone that does nothing", s["forced"] >= 1, json.dumps(s)[:300])
        s = wait(frozen, lambda s: s["forced"] >= 1, 10)
        check("the frozen phone follows the pass", s["forced"] >= 1 and s["net"], json.dumps(s)[:300])
        frozen.evaluate("()=>{NET.tick=setInterval(netTick,250);}")
        for pg in pages:
            pg.evaluate(BOT, True)
        dec = wait(A, lambda s: s["over"] or s["clock"] and s["clock"]["kind"] == "act" and s["clock"]["due"] and s["moves"] >= 20, 60)
        for _ in range(3):
            if dec["clock"]:
                break
            for pg in pages:
                click(pg, '#modal [data-m]')
                wait(pg, lambda s: s["title"] and not s["g"])
            new_duel()
            dec = wait(A, lambda s: s["over"] or s["clock"] and s["clock"]["kind"] == "act" and s["clock"]["due"] and s["moves"] >= 12, 60)
        late, other = (A, B) if dec["clock"]["seat"] == dec["me"] else (B, A)
        for pg in pages:
            pg.evaluate("()=>{clearInterval(window.__bot);FAST=false;}")
        s0 = wait(late, lambda s: s["clock"] and s["clock"]["kind"] == "act" and s["clock"]["seat"] == s["me"], 20)
        if s0["clock"] and s0["clock"]["seat"] == s0["me"]:
            late.evaluate("()=>{clearInterval(NET.tick);const tx=NET.tx,send=tx.send;tx.send=()=>{tx.send=send;};UI.netAct({a:'end'});}")
            s = wait(late, lambda s: s["forced"] > s0["forced"] and s["net"], 30)
            so = wait(other, lambda s: s["forced"] > s0["forced"], 10)
            check("a move that arrives too late is replaced by the pass on both phones", s["net"] and so["net"] and s["forced"] == so["forced"] and s["moves"] == so["moves"], json.dumps([s, so])[:500])
        else:
            check("a move that arrives too late is replaced by the pass on both phones", False, "decider changed before the test could act: " + json.dumps(s0)[:200])
        for pg in pages:
            pg.evaluate(BOT, True)
        sa = wait(A, lambda s: s["over"] or not s["net"], 150)
        sb = wait(B, lambda s: s["over"] or not s["net"], 30)
        check("the duel still ends with the same winner on both", sa["over"] and sb["over"] and sa["winner"] == sb["winner"], json.dumps([sa, sb])[:400])
        for pg in pages:
            pg.evaluate("()=>{FAST=false;clearInterval(window.__bot);}")
            pg.wait_for_selector('#modal [data-m]', timeout=15000)
            click(pg, '#modal [data-m]')
            wait(pg, lambda s: s["title"] and not s["g"])

        step(10, "best of 3")
        for pg in pages:
            pg.evaluate("()=>{closeSheet();PREF.bo=1;renderTitle();}")
            pg.wait_for_timeout(350)
        click(A, '[data-act="homeonline"]')
        A.wait_for_selector('[data-act="ochal"]', timeout=8000)
        click(A, '[data-act="bo"][data-v="3"]')
        click(A, '[data-act="ochal"]')
        B.wait_for_selector(".invcard", timeout=8000)
        B.wait_for_timeout(500)
        check("the challenge says best of 3", "best of 3" in B.locator(".invcard").first.text_content())
        B.screenshot(path=str(SHOTS / "22_invite_bo3.png"))
        click(B, '[data-act="iyes"]')
        for pg in pages:
            s = wait(pg, lambda s: s["net"] and s["ser"])
            check("the duel is a best of 3", s["ser"] == [0, 0], json.dumps(s)[:200])
            pg.evaluate("()=>{window.__holdswap=true;}")
            pg.evaluate(BOT, True)
        sa = wait(A, lambda s: s["sw"], 120)
        sb = wait(B, lambda s: s["sw"], 30)
        check("both see the swap screen at the same time", bool(sa["sw"] and sb["sw"] and not sa["sw"]["done"] and not sb["sw"]["done"]) and sa["ser"] == sb["ser"], json.dumps([sa, sb])[:400])
        first, second = (A, B) if sa["me"] == 0 else (B, A)
        for pg in pages:
            pg.evaluate("()=>{FAST=false;swapDraw();}")
        s = wait(first, lambda s: s["clk"], 5)
        check("countdown shows on the swap screen", bool(s["clk"]), json.dumps(s)[:300])
        first.wait_for_timeout(400)
        first.screenshot(path=str(SHOTS / "23_swap_online.png"))
        second.locator(".swg.side .swc").first.click()
        second.locator(".swg.deck .swc").last.click()
        second.locator('[data-act="swok"]').click()
        second.wait_for_timeout(600)
        second.screenshot(path=str(SHOTS / "24_swap_waiting.png"))
        check("the one who is ready waits", state(second)["sw"] == {"done": True, "pid": 1})
        s = wait(first, lambda s: not s["sw"], 25)
        check("the swap clock running out keeps the deck and starts game 2", not s["sw"] and s["net"] and not s["over"], json.dumps(s)[:300])
        decks = [pg.evaluate("()=>JSON.stringify([G.ser.decks,G.ser.sides])") for pg in pages]
        check("both phones hold the same decks", decks[0] == decks[1] and all(len(d) == 30 for d in json.loads(decks[0])[0]))
        for pg in pages:
            pg.evaluate("()=>{window.__holdswap=false;}")
            pg.evaluate(BOT, True)
        before = state(second)
        second.reload()
        second.wait_for_timeout(1200)
        s = wait(second, lambda s: s["net"] and s["moves"] >= before["moves"], 30)
        check("reload returns to game 2 of the match", s["net"] and sum(s["ser"] or [0]) >= 1, json.dumps(s)[:300])
        second.evaluate(BOT, True)
        sa = wait(A, lambda s: s["over"] or not s["net"], 200)
        sb = wait(B, lambda s: s["over"] or not s["net"], 30)
        check("the match ends 2-0 or 2-1, the same on both", sa["over"] and sb["over"] and sa["ser"] == sb["ser"] and max(sa["ser"]) == 2 and sa["winner"] == sb["winner"], json.dumps([sa, sb])[:500])
        for pg in pages:
            pg.evaluate("()=>{FAST=false;clearInterval(window.__bot);}")
            pg.wait_for_selector('#modal [data-m]', timeout=15000)
        A.wait_for_timeout(500)
        A.screenshot(path=str(SHOTS / "25_match_end.png"))
        for pg in pages:
            click(pg, '#modal [data-m]')
            wait(pg, lambda s: s["title"] and not s["g"])
            pg.evaluate("()=>{PREF.bo=1;storeDecks();}")

        step(11, "second device")
        ctx = b.new_context(viewport={"width": 390, "height": 844})
        C = ctx.new_page()
        C.goto(PAGE)
        C.wait_for_timeout(800)
        click(C, '[data-act="homeonline"]')
        C.wait_for_timeout(450)
        C.fill('[data-in="oname"]', names[0])
        C.fill('[data-in="opass"]', "wrong-" + pw[0])
        click(C, '[data-act="osign"][data-v="login"]')
        check("wrong password is refused", "Wrong name or password" in wait(C, lambda s: s["err"])["err"])
        C.fill('[data-in="opass"]', pw[0])
        C.keyboard.press("Enter")
        s = wait(C, lambda s: s["up"])
        check("sign-in on a second device", s["up"])
        A.evaluate("()=>{openOnline();}")
        A.wait_for_selector('[data-act="ohere"]', timeout=8000)
        A.screenshot(path=str(SHOTS / "15_other_device.png"))
        check("first device steps aside", True)

        step(12, "sign-out and removal")
        click(C, '[data-act="oout"]')
        check("sign-out", not state(C)["token"])
        B.evaluate("()=>{openOnline();}")
        click(B, '[data-act="oview"][data-v="del"]')
        B.screenshot(path=str(SHOTS / "16_delete.png"))
        B.fill('[data-in="odelpass"]', pw[1])
        click(B, '[data-act="odel"]')
        s = wait(B, lambda s: not s["token"])
        check("account removed", not s["token"])
        click(A, '[data-act="ohere"]')
        s = wait(A, lambda s: s["up"] and not s["friends"])
        check("removed friend leaves the list", s["up"] and s["friends"] == [], str(s["friends"]))

        step(12, "page errors")
        check("no page errors", not errs, "; ".join(errs[:4]))
        b.close()
finally:
    srv.terminate()
    if job:
        job.done(failed=bool(fails))
print(f"{checks - len(fails)} of {checks} checks passed")
sys.exit(1 if fails else 0)
