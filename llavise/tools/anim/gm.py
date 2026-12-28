"""Walks from Gait Motion (na-bey/gait-motion, MIT, kept unchanged in gait_motion/ with its licence): one BVH and one CSV of knees and ground contact per kind of walk.
  python -I gm.py <newOutDir>
Its own knobs are the key tables (thigh, knee, foot), the length of the cycle and how much of the jog is in the upper and the lower body; those are what is turned here."""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gait_motion')); from pathlib import Path
import generate as g
from gait import Timing
W0 = list(g.WALK)
def table(thigh=1, knee=1, foot=1): return [(p, a * thigh, 5 + (k - 5) * knee, f * foot) for p, a, k, f in W0]
#          frames per cycle, jog in the upper body, jog in the lower body, walk table
KINDS = {'amble': (39, 0, 0, table(.62, .8, .6)), 'walk': (30, .06, 0, W0), 'brisk': (24, .3, 0, table(1.12, 1.05, 1.1)), 'jog': (20, .8, 1, W0), 'run': (17, 1.05, 1, W0), 'sprint': (15, 1.3, 1, W0),
         'old': (34, 0, 0, table(.45, .75, .35)), 'march': (28, .15, 0, table(1.05, .9, 1)), 'quick': (24, .42, 0, table(1.05, 1.05, 1)), 'heavy': (33, 0, 0, table(.85, .9, .8)), 'tired': (35, 0, 0, table(.7, .85, .6)), 'strut': (30, .1, 0, table(1.05, 1.05, 1))}
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=False); info = {}
for name, (n, up, lo, walk) in KINDS.items():
    d = out / name; d.mkdir(); g.WALK = walk; g.LENGTH['mix'] = n; g.timing = lambda f, n=n, up=up, lo=lo: Timing(f / n, up, lo); g.export(d, 'mix'); (d / 'mix.bvh').rename(out / f'{name}.bvh'); (d / 'mix.csv').rename(out / f'{name}.csv'); d.rmdir()
    rows = [r.split(',') for r in (out / f'{name}.csv').read_text().split()[1:]]; down = [i for i in range(n) if float(rows[i][6]) < .02]; info[name] = dict(frames=n, knee=[float(r[4]) for r in rows], down=[i / n for i in down], duty=round(len(down) / n, 3))
(out / 'info.json').write_text(json.dumps(info)); print({k: (v['frames'], v['duty'], round(max(v['knee']))) for k, v in info.items()})
