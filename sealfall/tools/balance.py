"""Sealfall balance on a large sample: computer against computer duels over every Sealbearer pairing, both seats, in parallel browsers.

Usage: python balance.py N [WORKERS] [JS] [CREWS]
  N        duels per pairing and seat in each worker
  WORKERS  parallel browsers (default 6)
  JS       optional code run in the page first (to try a change without editing the game); "" for none
  CREWS    optional list such as cinder,tide2 to play only those Sealbearers against each other (2 = the second one of a clan)
Needs the game served on http://localhost:8795 (preview server "sealfall") and Microsoft Edge.
Prints win share per Sealbearer with its error, the pairing table and the first-seat win share.
--help prints this text.
"""
import sys, json, subprocess, math
from pathlib import Path

URL = "http://localhost:8795/?balance=1"
JS = """async([n,a,b])=>{const r=await __sim(n,a,b);return [r.wins[a]||0,r.turns,r.error||'']}"""


def worker(n, pre, only):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pg = b.new_page()
        for k in range(30):
            try:
                pg.goto(URL)
                break
            except Exception:
                pg.wait_for_timeout(700 + 300 * k)
        pg.wait_for_timeout(800)
        if pre:
            pg.evaluate(pre)
        fs = pg.evaluate("Object.keys(DECKS)")
        if only:
            fs = [f for f in fs if f in only.split(",")]
        for a in fs:
            for c in fs:
                if a == c:
                    continue
                w, t, e = pg.evaluate(JS, [n, a, c])
                print(json.dumps([a, c, w, n, t, e]), flush=True)
        b.close()


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    if sys.argv[1] == "--worker":
        worker(int(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else "", sys.argv[4] if len(sys.argv) > 4 else "")
        return
    n = int(sys.argv[1])
    k = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    pre = sys.argv[3] if len(sys.argv) > 3 else ""
    only = sys.argv[4] if len(sys.argv) > 4 else ""
    m = len(only.split(",")) if only else 12
    sys.path.insert(0, str(Path.home() / "ClaudeHub"))
    from jobtrack import Job
    procs = [subprocess.Popen([sys.executable, __file__, "--worker", str(n), pre, only], stdout=subprocess.PIPE, text=True) for _ in range(k)]
    seat = {}
    turns = []
    errs = 0
    import threading, queue
    q = queue.Queue()

    def pump(pr):
        for ln in pr.stdout:
            q.put(ln)
        q.put(None)

    for pr in procs:
        threading.Thread(target=pump, args=(pr,), daemon=True).start()
    live = k
    done = 0
    with Job("sealfall-balance", total=m * (m - 1) * k, project="Sealfall", show=False) as job:
        while live:
            ln = q.get()
            if ln is None:
                live -= 1
                continue
            a, c, w, m, t, e = json.loads(ln)
            s = seat.setdefault((a, c), [0, 0])
            s[0] += w
            s[1] += m
            turns.append(t)
            errs += bool(e)
            done += 1
            job.step(done)
    fs = sorted({a for a, _ in seat}, key=lambda f: [x for x, _ in seat].index(f))
    tot = {f: [0, 0] for f in fs}
    print("games", sum(v[1] for v in seat.values()), "turns %.1f" % (sum(turns) / len(turns)), "errors", errs)
    print("pairing table: row crew's win % against column crew (both seats)")
    print(" " * 8 + "".join("%8s" % f for f in fs))
    for a in fs:
        row = "%-8s" % a
        for c in fs:
            if a == c:
                row += "%8s" % "-"
                continue
            w = seat[(a, c)][0] + seat[(c, a)][1] - seat[(c, a)][0]
            g = seat[(a, c)][1] + seat[(c, a)][1]
            tot[a][0] += w
            tot[a][1] += g
            row += "%8.1f" % (100 * w / g)
        print(row)
    print("win share per Sealbearer")
    for f in fs:
        w, g = tot[f]
        pr = w / g
        print("  %-8s %5.1f %% +- %.1f  (%d duels)" % (f, 100 * pr, 100 * math.sqrt(pr * (1 - pr) / g), g))
    w0 = sum(v[0] for v in seat.values())
    g0 = sum(v[1] for v in seat.values())
    print("first seat wins %.1f %%" % (100 * w0 / g0))


main()
