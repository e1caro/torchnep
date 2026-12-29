"""Walks and runs from the figures of a gait laboratory: every joint above the hips is written as a curve over the cycle (phase 0 = left heel lands), the feet stay those of gait.py.
What makes a walk look alive is here and nowhere else: the pelvis turns with the leading leg and drops on the side that swings, the ribs turn against it, the arm goes farther back
than forward and the elbow opens behind, the head stays still over all of it. Angles in radians. References: Winter, Biomechanics and Motor Control of Human Movement;
Novacheck 1998 (running); Meyns 2013 (arm swing)."""
from rig import *
import gait
# py pelvis turn  pr pelvis drop  pt pelvis tip  ty ribs turn against it  lean  arm: a0 middle, a1 half swing, e0 elbow behind, e1 what it closes ahead, out away from the ribs, inn how far the hand crosses  lag of the arm behind the leg  cl shoulder blade
B = dict(py=.095, pr=.07, pt=.018, ty=.085, lean=.035, a0=-.07, a1=.36, e0=.2, e1=.24, out=.13, inn=.1, lag=.02, cl=.05, nod=.012, fist=.34, sway=.021)
H = lambda **k: {**B, **k}
HABIT = {
  'amble':  H(py=.05, pr=.045, ty=.04, lean=.02, a0=-.03, a1=.15, e0=.2, e1=.1),
  'walk':   H(),
  'brisk':  H(py=.12, pr=.075, ty=.13, lean=.055, a0=-.1, a1=.42, e0=.34, e1=.36, fist=.48),
  'quick':  H(py=.115, pr=.085, ty=.13, lean=.05, a0=-.1, a1=.35, e0=.3, e1=.3, fist=.45),
  'jog':    H(py=.12, pr=.085, pt=.03, ty=.22, lean=.19, a0=-.42, a1=.56, e0=1.5, e1=.28, out=.36, inn=.5, lag=.0, cl=.1, nod=.018, fist=.78, sway=.016),
  'run':    H(py=.14, pr=.085, pt=.035, ty=.29, lean=.29, a0=-.44, a1=.78, e0=1.48, e1=.46, out=.38, inn=.5, lag=-.01, cl=.13, nod=.02, fist=.85, sway=.013),
  'sprint': H(py=.16, pr=.08, pt=.035, ty=.33, lean=.4, a0=-.4, a1=.98, e0=1.42, e1=.66, out=.36, inn=.44, lag=-.015, cl=.15, nod=.02, fist=.7, sway=.01),
  'sneak':  H(py=.07, pr=.03, ty=.05, lean=.34, a0=.28, a1=.16, e0=.95, e1=.15, out=.3, inn=.15, fist=.25, sway=.034),
  'turn':   H(py=0, pr=.02, ty=.0, lean=.02, a0=-.03, a1=.06, e0=.2, e1=.05),
  'old':    H(py=.045, pr=.03, ty=.03, lean=.1, a0=.05, a1=.1, e0=.62, e1=.06, out=.2, sway=.034),
  'march':  H(py=.07, pr=.04, ty=.07, lean=-.01, a0=-.05, a1=.5, e0=.12, e1=.12, out=.16, fist=.9, sway=.012),
  'heavy':  H(py=.07, pr=.05, ty=.08, lean=-.05, a0=-.1, a1=.3, e0=.35, e1=.2, out=.34, inn=.0, sway=.05),
  'tired':  H(py=.06, pr=.045, ty=.04, lean=.1, a0=.0, a1=.18, e0=.14, e1=.12, fist=.25, sway=.03),
  'strut':  H(py=.13, pr=.13, ty=.11, lean=-.04, a0=-.1, a1=.4, e0=.22, e1=.3, out=.17, sway=.034),
}
# what changes in the feet of gait.py: legs that open less in front (over-reaching made her sit into every step), a pelvis that rides higher and vaults over the straight leg
FEET = {
  'walk': dict(drop=.006, bob=.02, zc=-.03, w=.062, off=.98, lift=.05), 'amble': dict(drop=.0, zc=-.015, off=1.0), 'brisk': dict(drop=.01, bob=.024, zc=-.05, w=.05, off=1.02, strike=.3),
  'quick': dict(drop=.008, bob=.023, zc=-.045, w=.048, off=1.0, strike=.31), 'jog': dict(drop=.014, bob=.036, zc=-.15, strike=.06, lift=.17, w=.045), 'run': dict(drop=.018, bob=.04, zc=-.2, strike=-.02, lift=.29, w=.035),
  'sprint': dict(drop=.022, bob=.04, zc=-.24, strike=-.1, lift=.37, w=.03), 'march': dict(zc=-.03, drop=.006), 'strut': dict(zc=-.03, w=.03), 'heavy': dict(zc=-.02), 'tired': dict(zc=-.02),
}
def make(r, mean, name, N=32):
    g = {**gait.GAITS[name], **FEET.get(name, {})}; h = HABIT[name]; g['sway'] = h['sway']; F = {s: gait.footpath(r, g, s) for s in 'LR'}; D = g['duty']; run = min(1, g['run']); C = lambda ph, k=1: cos(TAU * k * ph)
    def body(ph, y):
        p = Pose(r)
        for i, m in mean.items():
            n = r.joints[i]
            if 'Finger' in n or 'Hand' in n or 'Clavicle' in n: p.q[i] = m
        st = C(ph - D / 2); tw = C(ph - .02); p.p = A(g['sway'] * st, y, 0)
        dr = C(ph - (.2 if not run else .16)); roll = h['pr'] * dr + g['roll'] * C(ph - .12) * .5
        p.turn('Pelvis', h['pt'] * C(ph - .06, 2) + .25 * h['lean'], -h['py'] * tw, roll)
        # ribs: against the pelvis, upright over it, bent a little after each landing
        up = h['ty'] * C(ph - .02 - .02 * (1 - run)); p.turn('Spine', .28 * h['lean'], .3 * (h['py'] * tw + up), -.55 * roll); p.turn('Spine1', .27 * h['lean'] + .012 * C(ph - .12, 2), .35 * (h['py'] * tw + up), -.4 * roll); p.turn('Spine2', .2 * h['lean'], .35 * (h['py'] * tw + up), -.2 * roll)
        if g['limp']: p.spine(0, 0, .05 * g['limp'] / .12 * max(0, -st))
        if g['hunch']: p.turn('Spine2', g['hunch'] * .55); p.turn('Neck', g['hunch'] * .45)
        # the head looks where she is going, and stays level
        L = h['lean'] + g['hunch'] * .9; p.turn('Neck', -.35 * L + h['nod'] * C(ph - .1, 2), -.45 * up, .06 * roll); p.turn('Head', -.55 * L + g['chin'], -.5 * up, .08 * roll + g['tilt'])
        for s, o in (('L', 0), ('R', .5)):
            a = -C(ph + o - h['lag']); q = 1 if s == 'L' else -1; e = -C(ph + o - h['lag'] - .05); sw = h['a0'] + h['a1'] * (a + .1 * C(ph + o - h['lag'] - .1, 2))   # farther back than forward, and it lingers at each end
            p.turn(f'{s} Clavicle', 0, -q * h['cl'] * a, q * .02 * run)
            fore = h['e0'] + h['e1'] * (.5 + .5 * e) ** 1.35; arm(p, s, sw, fore, h['out'] + .03 * (.5 - .5 * a), h['inn'] * (.35 + .65 * (.5 + .5 * a)))
            p.fist(s, h['fist'], 1 if h['fist'] > .5 else .6); p.turn(f'{s} Hand', .05 * C(ph + o - h['lag'] - .12) * (1 - .6 * run), 0, 0)
        return p
    M = 64; top = []
    for j in range(M):
        ph = j / M; p = body(ph, r.restY); lim = 9
        for s, o in (('L', 0), ('R', .5)):
            (a, _, c) = F[s](ph + o); t = p.pos(f'{s} Thigh'); q = 1 if s == 'L' else -1; hor = hypot(t[0] - q * g['w'], t[2] - a[1])
            if c: lim = min(lim, a[0] + math.sqrt(max(.01, (.992 * r.leg) ** 2 - hor * hor)) - (t[1] - r.restY))
        top.append(lim)
    top = np.array(top); ph = np.arange(M) / M; low = D / 2 if g['run'] else .045; nom = r.restY - g['drop'] - g['bob'] * np.cos(2 * TAU * (ph - low)); y = np.minimum(nom, top)
    for _ in range(80): s = np.fft.rfft(y); s[7:] = 0; y = np.minimum(np.fft.irfft(s, M), top)
    s = np.fft.rfft(y); s[7:] = 0; y = np.fft.irfft(s, M); y -= max(0, (y - top).max()); sp = np.fft.rfft(y) / M; Y = lambda x: float(sp[0].real + 2 * sum((sp[k] * np.exp(2j * pi * k * x)).real for k in range(1, 7))); out = []
    for j in range(N + 1):
        ph = j / N; p = body(ph, Y(ph))
        for s, o in (('L', 0), ('R', .5)):
            a, toe, c = F[s](ph + o); q = 1 if s == 'L' else -1; t = p.pos(f'{s} Thigh'); d = A(q * g['w'], a[0], a[1]) - t; l = np.linalg.norm(d) / r.leg; e = l if l < .988 else .988 + .008 * (1 - math.exp(-(l - .988) / .008)); d = t + d * e / l
            p.foot(s, q * d[0], d[1], d[2], a[2], g['out'], toe=toe * (1 if c else .8), kx=.04)
        out.append(p)
    out[-1] = out[0].copy(); return out, dict(v=g['v'], T=g['T'], S=round(g['v'] * g['T'], 4), duty=D)
def arm(p, s, up_, fore, out, inn):
    """Upper arm by its swing from straight down and its angle from the ribs, then the forearm by the bend of the elbow, turning in across the body by inn. The elbow points back and a little out."""
    g = 1 if s == 'L' else -1; L = p.r.limb['arm' + s]; a = p.pos(L['A']); u = unit(A(g * sin(out), -cos(up_) * cos(out), sin(up_) * cos(out))); f = up_ + fore; e = unit(A(-g * sin(inn) * min(1, fore), -cos(f), sin(f))); m = a + u * L['la']; w = m + e * L['lb']; p.ik('arm' + s, w, (m - (a + w) / 2) + A(g * .012, -.01, -.02), 1, .9995)
if __name__ == '__main__':   # python marcha.py <data> <outdir> [names]: writes moves_f/m.json with the gaits rebuilt, measured
    import sys, measure; data, out = sys.argv[1:3]; names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(gait.GAITS); os.makedirs(out, exist_ok=True); R = {}
    for sex in 'fm':
        r = Rig(sex); mean, _ = gait.trunk(r, Clips(r, data)); J, Mt = {}, {}
        for n in names:
            P, m = make(r, mean, n); Mt[n] = dict(kind='gait', **m); R.setdefault(sex, {})[n] = measure.check(r, P, Mt[n], 30); J[n] = dict(t=[i / (len(P) - 1) for i in range(len(P))], q={r.joints[i]: [round(float(x), 6) for p in P for x in p.q[i]] for i in r.body}, p=[round(float(x), 6) for p in P for x in p.p])
        json.dump(dict(meta=Mt, clips=J), open(f'{out}/gaits_{sex}.json', 'w'))
    measure.show(R)
