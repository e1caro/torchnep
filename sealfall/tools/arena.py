"""Sealfall arena: one computer player against another over many duels, with clans and seats swapped fairly, in parallel browsers.

Usage: python arena.py A B N [WORKERS] [OLD_HTML]
  A, B      players as JSON: {"lv":3} a level (1 Novice .. 5 Legend), {"w":{"face":5}} changed numbers, {"old":1} the player found in OLD_HTML
  N         pairs of duels per worker; in a pair both players get each side once
  WORKERS   parallel browsers (default 8)
  OLD_HTML  an earlier index.html whose computer player is used for {"old":1}
Needs the game served on http://localhost:8795 (preview server "sealfall") and Microsoft Edge.
Prints the win share of A with its error, duels per second and the average number of turns.
--help prints this text.
"""
import json, math, re, sys, time
from concurrent.futures import ThreadPoolExecutor

SETUP = """()=>{const T0=aiTurn,D0=aiDefend;
window.__spec=(p,s)=>{p.lv=s.lv||3;delete p.w;p.old=!!s.old;if(s.w)p.w={...LEVELS[p.lv].w,...s.w};};
if(window.oldTurn){aiTurn=p=>p.old?oldTurn(p):T0(p);aiDefend=(d,B)=>d.old?oldDefend(d,B):D0(d,B);}
window.__errs=[];window.__dreamErr=e=>__errs.push(String(e&&e.stack||e).slice(0,300));
window.__match=async(A,B,ka,kb,seed,seat)=>{FAST=true;RNG=seeded(seed);newGame(seat?kb:ka,seat?ka:kb,false,true);__spec(G.players[seat],A);__spec(G.players[1-seat],B);await setup();await runGame();const r=[G.winner===seat?1:0,G.n];FAST=false;RNG=Math.random;G=null;return r;};
window.__arena=async(A,B,n,seed)=>{const K=Object.keys(DECKS),rnd=seeded(seed);let w=0,g=0,t=0;for(let i=0;i<n;i++){const a=K[rnd()*K.length|0];let b=K[rnd()*K.length|0];const s=1+(rnd()*1e9|0),seat=rnd()<.5?0:1;for(const x of [0,1]){const r=await __match(A,B,x?b:a,x?a:b,s,x?1-seat:seat);w+=r[0];t+=r[1];g++;}}return [w,g,t,__errs.splice(0,3)];};0}"""


def old_code(path):
    s = open(path, encoding="utf-8").read().replace("\r\n", "\n")
    out = []
    for a in ("function aiPickPlay(p){", "function aiBestAttack(p){", "async function aiTurn(p){", "function aiDefend(dp,B){"):
        i = s.index(a)
        out.append(s[i:s.index("\n}\n", i) + 3])
    t = "\n".join(out)
    for a, b in (("aiPickPlay", "oldPick"), ("aiBestAttack", "oldAttack"), ("aiTurn", "oldTurn"), ("aiDefend", "oldDefend")):
        t = re.sub(r"\b%s\b" % a, b, t)
    return t


def page(p, old=None):
    b = p.chromium.launch(channel="msedge")
    pg = b.new_context(service_workers="block").new_page()
    pg.set_default_timeout(0)
    for k in range(20):
        try:
            pg.goto("http://localhost:8795/?arena=1")
            break
        except Exception:
            pg.wait_for_timeout(500 + 200 * k)
    pg.wait_for_timeout(900)
    if old:
        pg.add_script_tag(content=old)
    pg.evaluate(SETUP)
    return b, pg


def run(a):
    from playwright.sync_api import sync_playwright
    A, B, n, seed, old = a
    with sync_playwright() as p:
        b, pg = page(p, old)
        r = pg.evaluate("([A,B,n,s])=>__arena(A,B,n,s)", [A, B, n, seed])
        b.close()
        return r


def main():
    if len(sys.argv) < 4 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    A, B, n = json.loads(sys.argv[1]), json.loads(sys.argv[2]), int(sys.argv[3])
    k = int(sys.argv[4]) if len(sys.argv) > 4 else 8
    old = old_code(sys.argv[5]) if len(sys.argv) > 5 else None
    t = time.time()
    with ThreadPoolExecutor(k) as ex:
        rs = list(ex.map(run, [(A, B, n, 1000 + 77 * i, old) for i in range(k)]))
    w, g, tt = (sum(r[i] for r in rs) for i in range(3))
    q = w / g
    print("%s vs %s: %.1f %% +- %.1f  (%d duels, %.1f turns, %.0f duels/s)" % (sys.argv[1], sys.argv[2], 100 * q, 100 * math.sqrt(q * (1 - q) / g), g, tt / g, g / (time.time() - t)))
    for e in [e for r in rs for e in r[3]][:3]:
        print("error", e)


if __name__ == "__main__":
    main()
