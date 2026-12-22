"""Sealfall bot training: tunes the numbers of the computer player's judgement (W in index.html) by self-play with an evolution strategy (CMA-ES).

Usage: python train_bot.py OUT_JSON GENERATIONS [WORKERS] [OLD_HTML]
  OUT_JSON     where the best numbers are kept (written every generation, so it can be stopped at any time; if it exists the training goes on from it)
  GENERATIONS  rounds of 28 candidates, 1200 duels each
  WORKERS      parallel browsers (default 14)
  OLD_HTML     an earlier index.html whose computer player joins the opponents
Opponents: the hand-set numbers, the old player and the best versions found so far.
Needs the game served on http://localhost:8795 (preview server "sealfall") and Microsoft Edge. Shows a progress bar in Command Room.
--help prints this text.
"""
import json, os, queue, sys, threading, time
import numpy as np
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arena

PAIRS = 100
POP = 28


def main():
    if len(sys.argv) < 3 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    out, gens = sys.argv[1], int(sys.argv[2])
    k = int(sys.argv[3]) if len(sys.argv) > 3 else 14
    old = arena.old_code(sys.argv[4]) if len(sys.argv) > 4 else None
    sys.path.insert(0, str(Path.home() / "ClaudeHub"))
    from jobtrack import Job
    jobs, res, base = queue.Queue(), {}, {}
    ready = threading.Event()

    def worker():
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b, pg = arena.page(p, old)
            if not base:
                base.update(pg.evaluate("()=>({...W0})"))
            ready.set()
            while True:
                j = jobs.get()
                if j is None:
                    break
                key, A, B, n, seed = j
                try:
                    r = pg.evaluate("([A,B,n,s])=>__arena(A,B,n,s)", [A, B, n, seed])
                except Exception as e:
                    r = [0, 1, 0, [str(e)[:200]]]
                res[key] = r
                jobs.task_done()
            b.close()

    th = [threading.Thread(target=worker, daemon=True) for _ in range(k)]
    for t in th:
        t.start()
    ready.wait()
    time.sleep(2)
    names = list(base)
    x0 = np.array([base[n] for n in names], float)
    sc = np.maximum(0.35 * np.abs(x0), 0.5)
    for n in ("hold", "fear", "late"):
        sc[names.index(n)] = 0.3
    hall = [{"w": {}, "lv": 2}] + ([{"old": 1}] if old else [])
    d = len(names)
    m = np.zeros(d)
    if os.path.exists(out):
        w = json.load(open(out))["w"]
        m = (np.array([w.get(n, base[n]) for n in names]) - x0) / sc
        hall.append({"w": w})
    sig, C, pc, ps = 0.45, np.eye(d), np.zeros(d), np.zeros(d)
    mu = POP // 2
    wt = np.log(mu + 0.5) - np.log(np.arange(1, mu + 1))
    wt /= wt.sum()
    me = 1 / (wt ** 2).sum()
    cs = (me + 2) / (d + me + 5)
    ds = 1 + cs + 2 * max(0, np.sqrt((me - 1) / (d + 1)) - 1)
    cc = (4 + me / d) / (d + 4 + 2 * me / d)
    c1 = 2 / ((d + 1.3) ** 2 + me)
    cm = min(1 - c1, 2 * (me - 2 + 1 / me) / ((d + 2) ** 2 + me))
    chi = np.sqrt(d) * (1 - 1 / (4 * d) + 1 / (21 * d * d))
    rng = np.random.default_rng(7)
    as_w = lambda v: {n: round(float(x0[i] + sc[i] * v[i]), 3) for i, n in enumerate(names)}

    def play(specs, pairs, seed):
        res.clear()
        for i, a in enumerate(specs):
            for j, h in enumerate(hall[-5:] if len(hall) > 5 else hall):
                jobs.put(((i, j), a, h, pairs, seed + 31 * j))
        jobs.join()
        nh = min(5, len(hall))
        for r in res.values():
            if r[3]:
                print("error", r[3][:1], flush=True)
        return np.array([np.mean([res[(i, j)][0] / res[(i, j)][1] for j in range(nh)]) for i in range(len(specs))])

    best = -1
    with Job("sealfall-bot-training", total=gens, project="Sealfall", show=False) as job:
        for g in range(gens):
            D, B = np.linalg.eigh((C + C.T) / 2)
            D = np.sqrt(np.maximum(D, 1e-12))
            z = rng.standard_normal((POP, d))
            y = z * D @ B.T
            f = play([{"w": as_w(m + sig * v)} for v in y], PAIRS * 6 // min(5, len(hall)), 10_000 * (g + 1))
            o = np.argsort(-f)[:mu]
            yw = wt @ y[o]
            m = m + sig * yw
            ps = (1 - cs) * ps + np.sqrt(cs * (2 - cs) * me) * (B @ ((B.T @ yw) / D))
            hs = np.linalg.norm(ps) / np.sqrt(1 - (1 - cs) ** (2 * (g + 1))) < (1.4 + 2 / (d + 1)) * chi
            pc = (1 - cc) * pc + hs * np.sqrt(cc * (2 - cc) * me) * yw
            C = (1 - c1 - cm) * C + c1 * (np.outer(pc, pc) + (1 - hs) * cc * (2 - cc) * C) + cm * (y[o].T * wt) @ y[o]
            sig *= np.exp((cs / ds) * (np.linalg.norm(ps) / chi - 1))
            line = "gen %3d  pop best %.1f mean %.1f  sigma %.3f  hall %d" % (g + 1, 100 * f.max(), 100 * f.mean(), sig, len(hall))
            if (g + 1) % 10 == 0 or g == gens - 1:
                w = as_w(m)
                q = []
                for h in hall:
                    keep = hall[:]
                    hall[:] = [h]
                    q.append(play([{"w": w}], 1500, 777_000 + g)[0])
                    hall[:] = keep
                line += "  mean vector vs hall: " + " ".join("%.1f" % (100 * v) for v in q)
                json.dump({"w": w, "gen": g + 1, "vs": [round(float(v), 4) for v in q]}, open(out, "w"), indent=1)
                if q[-1] > 0.52:
                    hall.append({"w": w})
            print(line, flush=True)
            job.step(g + 1)
    for _ in th:
        jobs.put(None)


if __name__ == "__main__":
    main()
