"""One generator, many walks. Every cycle starts as the left heel lands (phase 0) and the right lands at 0.5, so any two can be mixed by phase.
The feet are authored first: while a foot carries weight, the heel, then the sole, then the ball is a fixed point of the ground going back at the speed of the walk.
The pelvis is then set as high as the straighter leg allows. Pelvis, trunk and arms come from Gait Motion's BVH (gm.py makes one per kind of walk, bvh.py carries it over), mixed
with the captured walk for the walks (`mix` is Gait Motion's share), scaled, plus the character's own habits."""
from rig import *
N = 32
# v speed (m/s on the skeleton) T seconds per cycle  duty share of the cycle a foot is down  strike/off heel and toe angle  lift of the ankle  w half the width between feet  out toes  drop knees bent  bob
# sway hips to the side  hip/arm/trunk how much of the captured motion  lean  hunch  chin  elbow  apart arms from the ribs  limp  tilt
BASE = dict(v=1.3, T=.97, duty=.6, strike=.3, off=1.02, heelOff=.4, lift=.055, w=.075, out=.1, zc=.0, drop=.012, bob=.018, sway=.022, hip=1, arm=1, trunk=1, lean=0, hunch=0, chin=0, elbow=0, apart=0, limp=0, tilt=0, roll=0, run=0, gm='walk', mix=.55, fist=.35, shuffle=0)
G = lambda **k: {**BASE, **k}
GAITS = {
  'amble':  G(gm='amble', v=.55, T=1.3, duty=.68, strike=.16, off=.55, lift=.035, bob=.009, sway=.03, hip=.6, arm=.45, trunk=.7),
  'walk':   G(),
  'brisk':  G(gm='brisk', v=1.9, T=.8,  duty=.56, strike=.34, off=1.0, lift=.07, w=.065, bob=.024, hip=1.15, arm=1.25, elbow=.1, lean=.03),
  'jog':    G(gm='jog', v=3.0, T=.67, duty=.35, strike=.08, off=.95, heelOff=.42, lift=.14, w=.055, out=.06, zc=-.03, drop=.045, bob=.032, sway=.012, lean=.03, mix=1, run=.75, fist=.8),
  'run':    G(gm='run', v=5.0, T=.57, duty=.26, strike=.03, off=1.05, heelOff=.4, lift=.25, w=.045, out=.04, zc=-.05, drop=.05, bob=.036, sway=.008, lean=.07, mix=1, run=1, fist=.85),
  'sprint': G(gm='sprint', v=6.8, T=.5, duty=.22, strike=-.05, off=1.1, heelOff=.35, lift=.33, w=.04, out=.02, zc=-.06, drop=.05, bob=.034, sway=.006, lean=.12, mix=1, run=1.2, fist=.7),
  'sneak':  G(v=1.1, T=1.05, duty=.64, strike=-.12, off=.6, heelOff=.55, lift=.11, w=.09, out=.16, drop=.12, bob=.01, sway=.035, hip=.7, arm=.35, elbow=.95, apart=.16, lean=.34, hunch=.14, chin=-.3, fist=.2),
  'turn':   G(v=0, T=.95, duty=.62, strike=.02, off=.35, lift=.05, w=.09, out=.12, bob=.008, sway=.028, hip=.3, arm=.25, trunk=.4),
  'old':    G(gm='old', v=.72, T=1.12, duty=.72, strike=.02, off=.3, heelOff=.7, lift=.026, w=.1, out=.2, drop=.05, bob=.006, sway=.034, hip=.5, arm=.3, trunk=.6, elbow=.6, lean=.07, hunch=.16, chin=-.12, limp=.12, tilt=.05, shuffle=1),
  'march':  G(gm='march', v=1.4, T=.95, duty=.59, strike=.36, off=.8, lift=.075, w=.07, out=.14, bob=.02, sway=.012, hip=.7, arm=1.15, trunk=.45, lean=-.05, chin=.03, apart=.06, fist=.9),
  'quick':  G(gm='quick', v=1.7, T=.78, duty=.57, strike=.36, off=.95, lift=.065, w=.055, out=.05, bob=.021, sway=.018, hip=1.15, arm=1.15, elbow=.25, lean=.04, chin=-.03, fist=.45),
  'heavy':  G(gm='heavy', v=1.1, T=1.08, duty=.63, strike=.24, off=.6, lift=.04, w=.115, out=.26, drop=.02, bob=.014, sway=.052, hip=.8, arm=.8, trunk=1.2, apart=.17, lean=-.06, roll=.05),
  'tired':  G(gm='tired', v=.92, T=1.15, duty=.65, strike=.12, off=.55, lift=.022, w=.085, out=.14, drop=.03, bob=.02, sway=.032, hip=.8, arm=.7, lean=.09, hunch=.2, chin=.16, tilt=.05, fist=.25),
  'strut':  G(gm='strut', v=1.25, T=.98, duty=.6, strike=.28, off=.95, lift=.06, w=.035, out=.08, bob=.02, sway=.045, hip=1.9, arm=1.15, trunk=1.3, lean=-.06, chin=-.05, roll=.075, elbow=.15),
}
MALE = FEMALE = list(GAITS)
def herm(a, b, ma, mb, t): t2, t3 = t * t, t * t * t; return a * (2*t3 - 3*t2 + 1) + ma * (t3 - 2*t2 + t) + b * (3*t2 - 2*t3) + mb * (t3 - t2)

def footpath(r, g, side):
    """phase of this foot (0 as it lands) -> ankle (y, z), pitch, toe bend, in contact"""
    lim = 1 - g['limp'] * (side == 'R'); D = g['duty']; run = g['v'] * D * g['T']; heel, ball = r.heel, r.ball; ps, po = g['strike'], g['off'] * lim; h0 = g['heelOff']
    def stance(k):
        p = -ps * (1 - smooth(-.02, .2, k)) + po * smooth(h0, 1.12, k) ** 1.15 / smooth(h0, 1.12, 1) ** 1.15
        piv = heel if p < 0 else ball; c = qv(eul(p, 0, 0), A(0, r.an, -piv)); return A(c[1], g['zc'] + run * (.5 - k) + piv + c[2] + r.footZ * .3, p)
    e = 1e-3; Tsw = 1 - D; a, b = stance(1), stance(0); va, vb = (a - stance(1 - e)) / e / D * Tsw, (stance(e) - b) / e / D * Tsw
    def f(ph):
        ph %= 1
        if ph <= D: k = ph / D; s = stance(k); return s, -max(0, s[2]), True
        t = (ph - D) / Tsw; o = np.array([herm(a[i], b[i], va[i], vb[i], t) for i in range(3)]); lift = g['lift'] * lim * (sin(pi * t ** .72) ** 1.7 if not g['run'] else sin(pi * min(1, t * 1.12)) ** 1.5 * (1.25 - .5 * t)); o[0] += lift
        lo = r.an + max(0, sin(o[2])) * ball * .85; o[0] = max(o[0], mix(o[0], lo, .9 * sin(pi * t)) if o[0] < lo else o[0]); return o, -max(0, a[2]) * (1 - smooth(0, .3, t)), False
    return f

def trunk(r, clips, src='walk'):
    """The captured walk without its legs: the mean pose, and what each joint does about it over the cycle, smoothed to four harmonics so that it closes."""
    d = clips.c[src]['dur']; M = 48; P = [clips.pose(src, i / M * d) for i in range(M)]; z = [p.pos('L Foot')[2] - p.p[2] for p in P]; vz = [(z[(i + 1) % M] - z[i]) for i in range(M)]; k = int(np.argmax(z)); P = P[k:] + P[:k]; mean, wave = {}, {}
    for i in r.body:
        n = r.joints[i]
        if any(x in n for x in ('Thigh', 'Calf', 'Foot', 'Toe')): continue
        q = [p.q[i] for p in P]; m = q[0]
        for _ in range(3): m = qm(m, qexp(np.mean([qlog(qm(qi(m), x)) for x in q], 0)))
        F = np.fft.rfft(np.array([qlog(qm(qi(m), x)) for x in q]), axis=0); F[5:] = 0; F[0] = 0; mean[i] = m; wave[i] = F[:5] / M
    return mean, wave
def wave_at(F, ph): return np.real(sum(F[h] * np.exp(2j * pi * h * ph) * 2 for h in range(1, 5)))

def blend(r, cap, own, k):
    """Part captured, part Gait Motion. What the BVH has no bone for (fingers) and how the hands and shoulders are set stay as captured."""
    m0, w0 = cap; m1, w1, has = own; mean, wave = {}, {}
    for i in m0:
        n = r.joints[i].replace('Bip01 ', ''); q = k if n in has or n[2:] in ('Hand',) and n in has else 0; f = 0 if 'Hand' in n or 'Clavicle' in n or n == 'Pelvis' and k < 1 else q; mean[i] = slerp(m0[i], m1[i], f) if i in m1 else m0[i]; wave[i] = w0[i] * (1 - q) + (w1[i] * q if i in w1 else 0)
    return mean, wave

def make(r, clips, name, base=None):
    g = GAITS[name]; mean, wave = base or trunk(r, clips); I = r.id; F = {s: footpath(r, g, s) for s in 'LR'}; D = g['duty']; out = []; ys = []; hy = r.wp[I['L Thigh']][1] - r.restY
    def body(ph, y):
        p = Pose(r); tw = cos(TAU * (ph - .04)); st = cos(TAU * (ph - D / 2)); run = min(1, g['run'])
        for i, m in mean.items():
            n = r.joints[i]; arm = any(x in n for x in ('Arm', 'Forearm', 'Hand', 'Clav')); k = (g['hip'] if 'Pelvis' in n else g['arm'] if arm else 0 if 'Finger' in n else g['trunk']); p.q[i] = qm(m, qexp(wave_at(wave[i], ph) * k))
        p.p = A(g['sway'] * st, y, 0); p.turn('Pelvis', .04 * run, -.05 * (g['v'] > 0) * tw, g['roll'] * cos(TAU * (ph - .12)))
        p.spine(g['lean'] + (.02 * cos(2 * TAU * (ph - .1)) if run else 0), .1 * run * tw, -g['roll'] * .8 * cos(TAU * (ph - .12)))
        if g['limp']: p.spine(0, 0, .05 * g['limp'] / .12 * max(0, -st))
        if g['hunch']: p.turn('Spine2', g['hunch'] * .55); p.turn('Neck', g['hunch'] * .45)
        p.turn('Neck', -(g['lean'] + g['hunch']) * .3); p.turn('Head', g['chin'] - (g['lean'] + g['hunch'] * .8) * .5, -.05 * run * tw, g['tilt'])
        for s in 'LR':
                q = 1 if s == 'L' else -1
                if g['lean'] > .04 or g['hunch']: p.turn(f'{s} UpperArm', -(g['lean'] + g['hunch'] * .6) * .95)   # arms hang from a bent back, they do not follow it
                if g['elbow']: p.turn(f'{s} Forearm', -g['elbow']); p.turn(f'{s} UpperArm', g['elbow'] * .3)
                if g['apart']: p.turn(f'{s} UpperArm', 0, 0, q * g['apart'])
        for s in 'LR': p.fist(s, g['fist'], 1 if g['fist'] > .5 else .5)
        return p
    # how high the pelvis may be: the leg that reaches farthest stays a little bent (a straight leg is where knees snap)
    M = 64; top = []
    for j in range(M):
        ph = j / M; p = body(ph, r.restY); lim = 9
        for s, o in (('L', 0), ('R', .5)):
            (a, _, c) = F[s](ph + o); h = p.pos(f'{s} Thigh'); q = 1 if s == 'L' else -1; hor = hypot(h[0] - q * g['w'], h[2] - a[1]); k = .989
            if not c: continue
            lim = min(lim, a[0] + math.sqrt(max(.01, (k * r.leg) ** 2 - hor * hor)) - (h[1] - r.restY))
        top.append(lim)
    top = np.array(top); ph = np.arange(M) / M; low = D / 2 if g['run'] else .04; nom = r.restY - g['drop'] - g['bob'] * np.cos(2 * TAU * (ph - low)); y = np.minimum(nom, top)
    for _ in range(60):   # smooth from below: a pelvis that never asks for more leg than there is
        s = np.fft.rfft(y); s[5:] = 0; y = np.minimum(np.fft.irfft(s, M), top)
    s = np.fft.rfft(y); s[5:] = 0; y = np.fft.irfft(s, M); y -= max(0, (y - top).max()); sp = np.fft.rfft(y) / M; Y = lambda x: float(sp[0].real + 2 * sum((sp[h] * np.exp(2j * pi * h * x)).real for h in range(1, 5)))
    for j in range(N + 1):
        ph = j / N; p = body(ph, Y(ph)); 
        for s, o in (('L', 0), ('R', .5)): 
            a, toe, c = F[s](ph + o); q = 1 if s == 'L' else -1; h = p.pos(f'{s} Thigh'); d = A(q * g['w'], a[0], a[1]) - h; l = np.linalg.norm(d) / r.leg; e = l if l < .985 else .985 + .009 * (1 - math.exp(-(l - .985) / .009)); d = h + d * e / l   # a leg in the air never snaps straight
            p.foot(s, q * d[0], d[1], d[2], a[2], g['out'], toe=toe * (1 if c else .8), kx=.04)
        out.append(p)
    out[-1] = out[0].copy(); return out, dict(v=g['v'], T=g['T'], S=round(g['v'] * g['T'], 4), duty=D)
