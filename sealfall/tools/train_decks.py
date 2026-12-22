"""Sealfall deck training: improves the twelve starter decks for the computer players by trying card swaps and keeping what wins more.

Usage: python train_decks.py OUT_JSON ROUNDS [GUESTS] [FROM_JSON]
  OUT_JSON   where the decks are kept: {"cinder": {"deck": [[card, copies], ...], "win": share}, ...}
  ROUNDS     swaps tried per deck (about 1 s each; the twelve decks are trained side by side)
  GUESTS     how many cards of other clans a deck may hold (default 0, the rules allow 6)
  FROM_JSON  decks to start from instead of the starter decks; they also join the opponents
Each try plays the changed and the kept deck on the same 240 duels against all decks, and a second time on 480 others before it is accepted.
Needs the game served on http://localhost:8795 (preview server "sealfall") and Microsoft Edge. Shows a progress bar in Command Room.
--help prints this text.
"""
import json, os, random, sys, threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arena

JS = """async([key,deck,foes,n,seed])=>{const K=Object.keys(DECKS),rnd=seeded(seed);let w=0;
for(let i=0;i<n;i++){const o=K[i%12],f=foes[o],l=f[i%f.length],seat=i&1;FAST=true;RNG=seeded(1+(rnd()*1e9|0));newGame(seat?o:key,seat?key:o,false,true,seat?l:deck,seat?deck:l);for(const p of G.players)p.lv=3;await setup();await runGame();if(G.winner===seat)w++;}
FAST=false;RNG=Math.random;G=null;return w/n;}"""


def main():
    if len(sys.argv) < 3 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    out, rounds = sys.argv[1], int(sys.argv[2])
    guests = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    start = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}
    sys.path.insert(0, str(Path.home() / "ClaudeHub"))
    from jobtrack import Job
    res, done, lock = {}, [0], threading.Lock()
    keys = [c + n for c in ("cinder", "grove", "tide", "dusk", "storm", "stone") for n in ("", "2")]
    with Job("sealfall-bot-decks", total=rounds * 12, project="Sealfall", show=False) as job:

        def train(key):
            from playwright.sync_api import sync_playwright
            rnd = random.Random(key)
            with sync_playwright() as p:
                b, pg = arena.page(p)
                info = pg.evaluate("()=>({cards:Object.values(CARDS).filter(c=>c.type!=='champ').map(c=>[c.id,c.faction]),decks:Object.fromEntries(Object.keys(DECKS).map(k=>[k,spread(DECKS[k])]))})")
                clan = key.replace("2", "")
                pool = {c: f for c, f in info["cards"]}
                own = [c for c in pool if pool[c] == clan]
                other = [c for c in pool if pool[c] != clan]
                spread = lambda l: [c for c, n in l for _ in range(n)]
                foes = {k: [info["decks"][k]] + ([spread(start[k]["deck"])] if k in start else []) for k in keys}
                cur = spread(start[key]["deck"]) if key in start else info["decks"][key][:]
                play = lambda d, n, s: pg.evaluate(JS, [key, d, foes, n, s])
                kept = 0
                for r in range(rounds):
                    d = cur[:]
                    for _ in range(rnd.choice((1, 1, 2, 3))):
                        i = rnd.randrange(30)
                        g = sum(pool[c] != clan for j, c in enumerate(d) if j != i)
                        c = rnd.choice(other if guests and g < guests and rnd.random() < 0.35 else own)
                        if d.count(c) - (d[i] == c) < 4:
                            d[i] = c
                    if sorted(d) != sorted(cur) and play(d, 240, r * 13 + 5) > play(cur, 240, r * 13 + 5) + 0.015:
                        if play(d, 480, r * 13 + 6) > play(cur, 480, r * 13 + 6) + 0.005:
                            cur = d
                            kept += 1
                    with lock:
                        done[0] += 1
                        job.step(done[0])
                w0, w1 = play(foes[key][0], 2400, 99), play(cur, 2400, 99)
                b.close()
            order = sorted(set(cur), key=cur.index)
            with lock:
                res[key] = {"deck": [[c, cur.count(c)] for c in order], "win": round(w1, 4), "starter": round(w0, 4)}
                json.dump(res, open(out, "w"), indent=0)
                print("%-8s starter %.1f  trained %.1f  (%d swaps kept)" % (key, 100 * w0, 100 * w1, kept), flush=True)

        with ThreadPoolExecutor(12) as ex:
            list(ex.map(train, keys))


if __name__ == "__main__":
    main()
