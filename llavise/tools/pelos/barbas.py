# Moustaches, beards and sideburns, a lock at a time, combed on each one's own face.   blender -b --factory-startup -P barbas.py -- <unpacked heads> <out> luz|densa name,name...
# The light set has few wide locks, the dense one many narrow ones; the shape is the same because both follow the same guides. Lengths in millimetres, places on the skin as (sideways from the middle, down) on the picture of the head.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piel import *
src, out, level, names = sys.argv[sys.argv.index('--') + 1:][:4]; FINE = level == 'densa'; BOX = (.25, .05, .75, .55)
mix = lambda a, b, t: a + (b - a) * t


class Beard(Locks):
    def __init__(s, head, col, grey=0, seed=3, spread=.16):
        super().__init__(head, seed); s.col = [lin(c) for c in (col if isinstance(col, (list, tuple)) else [col])]; s.grey = grey; s.spread = spread; s.dots = []; s.extra = []; s.paint = 0; s.roll = .2; s.swing = []
    def tone(s, uv=None):
        c = s.col[s.r.integers(len(s.col))]; w = np.array([.235, .212, .178]) * (.35 + .65 * min(1, c.mean() * 5)); c = (c * .5 + w if s.r.random() < s.grey else c) if FINE else c * (1 - .55 * s.grey) + w * s.grey
        if s.paint and uv is not None: c = c * (1 - s.paint) + s.h.tint(*uv) * s.paint
        return c * np.exp(s.r.normal(0, s.spread * (1 if FINE else .55)))
    def guide(s, on, free=(), n=60, side=1):
        """A line that starts on the skin, (sideways, down, how far off it), and goes on in the air, (out, up, forward) at a time. Gives points and the way it faces."""
        P, N = [], []
        for du, v, l in on: p, m, _ = s.h.at(.5 + side * du, v); P.append(p + m * l); N.append(m)
        for d in free: P.append(P[-1] + np.array([side * d[0], d[1], d[2]])); N.append(N[-1])
        G = curve(P, n); w = np.linspace(0, 1, len(N)); NG = np.stack([np.interp(np.linspace(0, 1, n), w, np.array(N)[:, k]) for k in range(3)], 1); return G, unit(NG)
    def body(s, G, NG, a, b, roots, n, w, rows, reach=(.6, 1), join=8, wild=.0, top=.75, cells=('grueso', 'ondas', 'medio'), depth0=0, wax=0, ends=True, ao0=.38, droop=0, arch=1.0, loose=0, start=None, core=(3, 4, .02, .86), shade=1.0):
        """A body of hair round a guide G: half as high as a(t), standing out b(t); every lock is born at a root on the skin and joins it, keeping its place in the bundle."""
        r = s.r; m = len(G); T = unit(np.gradient(G, axis=0)); N = unit(NG - T * (NG * T).sum(1, keepdims=True)); B = np.cross(T, N); tt = np.linspace(0, 1, m); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=1))]; at = lambda X, t: np.stack([np.interp(t, tt, X[:, k]) for k in range(3)], -1)
        if core: s.core(G, N, B, a, b, *core, depth=depth0 - .5, shade=shade)
        born = [roots(r, (i + .5) / n) for i in range(n)]; first = np.array([np.argmin(np.linalg.norm(G - s.h.at(*q)[0], axis=1)[:max(2, int(m * top))]) / (m - 1) for q in born]); rank = np.argsort(np.argsort(first + r.random(n) * .02)) / max(1, n - 1)      # like tiles: what is born first lies over what is born further on
        for i in range(n):
            u, v = born[i]; X, nx, wh = s.h.at(u, v); s.dots.append((u, v)); k0 = first[i]; h = np.clip((X - at(G, k0)) @ at(B, k0) / max(a(k0), .5), -1, 1); lay = .6 * (1 - rank[i]) + .4 * r.random() ** .7; long = r.random() < .45
            t1 = min(1, k0 + (1 - k0) * (r.uniform(.9, 1) if long else r.uniform(*reach))); t1 = max(t1, min(1, k0 + 9 / L[-1])); t = np.linspace(k0, t1, rows); far = np.linalg.norm(X - at(G, k0) - at(B, k0) * h * a(k0)); g = np.clip((np.interp(t, tt, L) - k0 * L[-1]) / max(join, far * 2.2), 0, 1); g = g * g * (3 - 2 * g); hh = h * (1 - .25 * lay) + r.normal(0, .10); hh = hh * (1 - wax * ramp(.4, 1, t)); A = np.array([a(x) for x in t]); D = np.array([b(x) for x in t]); out_ = lay * np.sqrt(np.clip(1 - .8 * hh ** 2, 0, 1)) * arch
            Q = at(G, t) + at(B, t) * (hh * A)[:, None] + at(N, t) * (out_ * D)[:, None]; Q += at(B, t) * (loose * lay * np.sin(t * 9 + r.random() * 6.3) * ramp(k0 + .1, 1, t))[:, None]; Q = (X - nx * .5) * (1 - g)[:, None] + Q * g[:, None]
            for q in range(1, rows):                       # nothing goes into the skin
                p, mm, _, d = s.h.near(Q[q]); fl = min(.35 + lay * .8, .2 + q * .3)
                if d < fl: Q[q] = p + mm * fl
            f = unit(at(N, t) * np.sqrt(np.clip(1 - hh ** 2 * .75, .15, 1))[:, None] + at(B, t) * hh[:, None] * .9) if np.ndim(hh) else unit(at(N, t) * np.sqrt(max(.15, 1 - hh ** 2 * .75)) + at(B, t) * hh * .9); f = unit(f * g[:, None] + nx * (1 - g)[:, None]); fc = unit(f + np.cross(at(T, t), f) * r.normal(0, s.roll * .5))
            cell = 'punta' if t1 > .93 and ends else cells[r.integers(len(cells))]; ww = w * r.uniform(.75, 1.25); s.add(Q, fc, ww, cell, s.tone((u, v)) * shade, wh, ao=(ao0 + (1 - ao0) * lay) * np.interp(np.linspace(0, 1, rows), [0, .3, 1], [.8, .97, 1.05]), fade=(0, .2), taper=(.5, 1, .28) if cell != 'punta' else (.55, 1, .3), depth=depth0 + lay, v=(0, 1), curl=.28)
        if wild: # a few hairs that would not be combed
            for i in range(int(wild)):
                u, v = roots(r, r.random()); X, nx, wh = s.h.at(u, v); k0 = np.argmin(np.linalg.norm(G - X, axis=1)[:max(2, int(m * top))]) / (m - 1); t1 = min(1, k0 + (1 - k0) * r.uniform(.35, .95)); t = np.linspace(k0, t1, rows); h = r.uniform(-1, 1); g = np.clip((t - k0) * L[-1] / join, 0, 1); e = np.linspace(0, 1, rows); Q = at(G, t) + at(B, t) * (h * np.array([a(x) for x in t]) * (1.05 + .5 * e))[:, None] + at(N, t) * (np.array([b(x) for x in t]) * (.9 + .5 * e * r.random()) + .5)[:, None]; Q = X * (1 - g)[:, None] + Q * g[:, None]; s.add(Q, unit(at(N, t) + at(B, t) * h * .5), w * r.uniform(1, 1.6), 'pelos', s.tone((u, v)), wh, fade=(0, .25), depth=depth0 + 2 + r.random(), curl=.2)
    def core(s, G, N, B, a, b, cols, rows, t0, t1, depth=-.5, cell='ondas', ao=.62, shade=1.0):
        """What is under the locks of a body: one combed sheet along its guide, so that the skin does not show between them."""
        cols, rows = (cols + 2, rows * 2) if FINE else (cols, rows); t = np.linspace(t0, t1, rows); tt = np.linspace(0, 1, len(G)); at = lambda X: np.stack([np.interp(t, tt, X[:, k]) for k in range(3)], -1); A, D = np.array([a(x) for x in t]), np.array([b(x) for x in t]); X, NN, R = [], [], []
        for h in np.linspace(-1, 1, cols):
            Q = at(G) + at(B) * (h * A * .82)[:, None] + at(N) * (D * .55 * np.sqrt(1 - .9 * h * h))[:, None]
            for i in range(rows):
                p, m, _, d = s.h.near(Q[i])
                if d < .3: Q[i] = p + m * .3
            X.append(Q); NN.append(unit(at(N) * np.sqrt(1 - .75 * h * h) + at(B) * h * .9)); R.append(s.h.near(Q[0])[2])
        c = s.tone() * shade; T = unit(np.gradient(at(G), axis=0)); q = np.linspace(.05, .95, cols); e = np.linspace(0, 1, rows)
        for k in range(cols - 1): s.L.append(dict(P=np.stack([X[k], X[k + 1]], 1), N=np.stack([NN[k], NN[k + 1]], 1), T=T, cell=cell, v=(.03, .97), col=c, ao=np.full(rows, ao), a=ramp(-.02, .22, e), root=R[k], roots=(R[k], R[k + 1]), depth=depth + k * 1e-4, flip=False, bone=0, pull=.6, across=(q[k], q[k + 1])))
    def grow(s, region, n, w, rows, L, want, lift, d0=None, cells=('mata', 'mata2', 'corto'), ao=(.5, 1), turn=.25, grav=0, depth=lambda uv, k: k, dark=.6, fade=(0, .2), curl=.4, flat=None, dots=True):
        """Hair that simply grows: region(r, k) gives the root, L(uv) its length, want(x, s, uv) where it is going, lift(uv, layer, s) how far off the skin."""
        r = s.r
        for i in range(n):
            uv = region(r, (i + .5) / n); X, nx, wh = s.h.at(*uv); s.dots.append(uv) if dots else None; lay = r.random(); l = L(uv) * r.uniform(.72, 1.15); W = lambda x, t: want(x, t, uv); d = unit((W(X, 0) if d0 is None else d0(X, uv)) + nx * .35 + r.normal(0, .12, 3)); tw = r.normal(0, .18); Q, N = s.lie(X, nx, lambda x, t: (lambda v: v + np.cross(nx, v) * tw)(W(x, t)), l, lambda t: lift(uv, lay, t)) if flat or flat is None and l < 17 else s.fall(X, nx, d, W, l, lambda t: lift(uv, lay, t), turn=turn, grav=grav); k = np.linspace(0, len(Q) - 1, rows); Q = np.stack([np.interp(k, np.arange(len(Q)), Q[:, j]) for j in range(3)], 1); N = unit(np.stack([np.interp(k, np.arange(len(N)), N[:, j]) for j in range(3)], 1)); T = unit(np.gradient(Q, axis=0)); N = unit(N + np.cross(T, N) * r.normal(0, s.roll))
            s.add(Q, N, w * r.uniform(.75, 1.3), cells[r.integers(len(cells))], s.tone(uv), wh, ao=mix(ao[0], ao[1], lay) * np.interp(np.linspace(0, 1, rows), [0, .35, 1], [dark, (1 + dark) / 2 + .15, 1.05 if dark < 1 else 1]), taper=(.85, 1, .6), depth=depth(uv, lay), fade=fade, curl=curl)
    def plait(s, top, way, width, bone, turns=5, links=3, L=75, tie=(.93,)):
        """Three strands that cross, hanging from `top` along `way`. width: at the top, the middle and the end. It hangs from `links` bones of its own, `bone` the first."""
        n = int(turns * 9) + 1 if FINE else 9; k = pick(6, 4); t = np.linspace(0, 1, n); way = np.asarray(way, float); C = top + way * t[:, None]; r = np.interp(t, [0, .5, .92, .95, 1], [width[0], width[1], width[2], width[2] * .55, width[2] * .75]); ln = np.linalg.norm(way); o = [s.h.near(top)[2]] * 3
        for i in range(links): s.swing.append(dict(at=[float(x) for x in top + way * i / links], len=ln / links, parent=-1 if i == 0 else len(s.swing) - 1))
        if not FINE:                                           # one half pipe with the picture of a plait on it
            T = unit(np.gradient(C, axis=0)); c = s.tone(); bn = np.minimum(bone + np.clip(t * links - .5, 0, links - 1), bone + links - 1); ph = np.linspace(-1, 1, k) * np.pi * .56; rr = np.interp(t, [0, .5, 1], width) * 1.02; ring = [C + np.stack([np.sin(a) * rr, 0 * rr, (np.cos(a) * .8 - .25) * rr], 1) for a in ph]; rn = [np.tile([np.sin(a), 0, np.cos(a)], (n, 1)) for a in ph]; q = np.linspace(0, 1, k)
            for j in range(k - 1): s.L.append(dict(P=np.stack([ring[j], ring[j + 1]], 1), N=np.stack([rn[j], rn[j + 1]], 1), T=T, cell='trenza', v=(0, 1), col=c, ao=np.tile([.45 if j == 0 else 1., .45 if j == k - 2 else 1.], (n, 1)), a=np.ones(n), root=o[0], depth=-3, flip=False, bone=bn, pull=0, across=(q[j], q[j + 1])))
            return
        for q in range(3):
            f = lambda t: np.stack([np.interp(t, np.linspace(0, 1, n), r) * .62 * np.sin(2 * np.pi * (turns * t + q / 3)), 0 * t, np.interp(t, np.linspace(0, 1, n), r) * .36 * np.sin(4 * np.pi * (turns * t + q / 3))], 1); X = C + f(t); T = unit(np.gradient(X, axis=0)); face = unit(np.array([0, 0, 1.]) - T * T[:, 2:3]); side = np.cross(T, face); fat = r[:, None] * np.array([.50, .46]); ring = []; rn = []; ra = []
            for a in np.linspace(-1, 1, k): e = a * np.pi * (.92 if FINE else .60); p = side * np.sin(e) * fat[:, :1] + face * np.cos(e) * fat[:, 1:]; ring.append(X + p); rn.append(unit(side * np.sin(e) / fat[:, :1] + face * np.cos(e) / fat[:, 1:])); ra.append(np.clip(.45 + .55 * (f(t)[:, 2] + p[:, 2]) / (r * .75), .22, 1.05))
            c = s.tone(); bn = np.minimum(bone + np.clip(t * links - .5, 0, links - 1), bone + links - 1)
            for j in range(k - 1): s.L.append(dict(P=np.stack([ring[j], ring[j + 1]], 1), N=np.stack([rn[j], rn[j + 1]], 1), T=T, cell='grueso', v=(0, 1), col=c, ao=np.stack([ra[j], ra[j + 1]], 1), a=np.ones(n), root=o[q], depth=-3, flip=False, bone=bn, pull=0, across=(j / (k - 1), (j + 1) / (k - 1)), along=t * turns * .9 + q * .37))
    def mantle(s, line, L, thick, want, aim, cols, rows, cell='ondas', reps=5, ao=(.8, 1), depth=-1, shift=0, tips=(.05, 1), bulge=0, side=0, hug=False):
        """A sheet of combed hair, from a line on the skin (sideways, down) to wherever each of its strands is going: the body of a big beard, on which loose locks are laid. aim(q): where strand q (-1 at one ear, 1 at the other) ends, or nothing."""
        line = np.array(line, float); full = line * [side, 1] if side else np.array([(-a, v) for a, v in line[::-1]] + [tuple(x) for x in line[1 if line[0, 0] == 0 else 0:]]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(full, axis=0), axis=1))]; q = np.linspace(-1, 1, cols); a = (q + 1) / 2 * d[-1]; G, R, NN = [], [], []
        for k in range(cols):
            uv = np.array([np.interp(a[k], d, full[:, 0]) + .5, np.interp(a[k], d, full[:, 1])]); X, nx, wh = s.h.at(*uv); s.dots.append(tuple(uv)); lf = lambda t: .4 + thick(q[k]) * ramp(0, .7, t); Q, _ = s.lie(X, nx, lambda x, t: want(x, t, uv), L(q[k]), lf, 24) if hug else s.fall(X, nx, unit(want(X, 0, uv) + nx * .5), lambda x, t: want(x, t, uv), L(q[k]), lf); T = aim(q[k]) if aim else None
            if T is not None: T = np.asarray(T, float); m = Q[-1] * .45 + T * .55 + np.array([0, 0, bulge]); Q = curve([Q[0], Q[6], Q[12], Q[18], m, T], 40)
            Q = curve(Q[:: max(1, len(Q) // 10)] if T is None else Q[::4].tolist() + [Q[-1]], rows)
            for i in range(1, rows):
                p, mm, _, dd = s.h.near(Q[i]); fl = min(.4 + i * .5, thick(q[k]) * .6)
                if dd < fl: Q[i] = p + mm * fl
            G.append(Q); R.append(wh)
        G = np.array(G); du = np.gradient(G, axis=0); dv = np.gradient(G, axis=1); N = unit(np.cross(dv, du)); f = np.sign((N * (G - np.array([0, -70, 20.]))).sum(-1).mean()); N = N * f; T = unit(dv); c = s.tone(); t = np.linspace(0, 1, rows); u = (np.arange(cols) / (cols - 1) * reps + shift); tri = lambda x: .06 + .88 * np.abs((x % 2) - 1)
        for k in range(cols - 1): s.L.append(dict(P=np.stack([G[k], G[k + 1]], 1), N=np.stack([N[k], N[k + 1]], 1), T=unit(T[k] + T[k + 1]), cell=cell, v=tips, col=c, ao=np.stack([mix(ao[0], ao[1], ramp(0, .5, t))] * 2, 1), a=ramp(-.05, .16, t), root=R[k], roots=(R[k], R[k + 1]), depth=depth + k * 1e-4, flip=False, bone=0, pull=.6, across=(tri(u[k]), tri(u[k + 1]))))
    def stubble(s, poly, k=1.0, soft=.006): s.extra.append((np.array(poly, float), k, soft))
    def under(s, poly, k=.9, soft=.007):
        """The skin darkens under a whole patch, on both sides."""
        for q in (1, -1): s.stubble([(q * a, v) for a, v in poly], k, soft)
    def skin(s, size=256, dot=.0045, gain=1.0, reach=10, dark=.75):
        """What is painted on the skin under it: how thick the shaven hair is, and how much light is lost."""
        g = (np.arange(size) + .5) / size; U, V = np.meshgrid(BOX[0] + (BOX[2] - BOX[0]) * g, BOX[1] + (BOX[3] - BOX[1]) * g); R = np.zeros((size, size)); n = len(s.dots)
        for u, v in s.dots: R += np.exp(-((U - u) ** 2 + (V - v) ** 2) / (2 * dot ** 2))
        R = np.clip(R / (np.percentile(R[R > .05], 60) if (R > .05).any() else 1) * gain, 0, 1) if n else R
        for p, k, soft in s.extra: R = np.maximum(R, k * inside(p + [.5, 0], U, V, soft))
        A = s.arrays(); m = 96; a = shade(s.h, (A['pos'], A['idx']), BOX, size=m, rays=28, reach=reach, strength=dark); x = np.clip((np.arange(size) + .5) / size * m - .5, 0, m - 1.001); i = x.astype(int); f = x - i; a = (a[i] * (1 - f)[:, None] + a[i + 1] * f[:, None]); a = a[:, i] * (1 - f) + a[:, i + 1] * f; return np.stack([R, a, np.zeros_like(R)], -1)


def inside(p, U, V, soft):
    """1 inside the polygon p, fading over `soft` at its edge."""
    d = np.full(U.shape, 9.); c = np.zeros(U.shape, bool); n = len(p)
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]; e = b - a; t = np.clip(((U - a[0]) * e[0] + (V - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); d = np.minimum(d, np.hypot(U - a[0] - t * e[0], V - a[1] - t * e[1])); c ^= ((a[1] > V) != (b[1] > V)) & (U < (b[0] - a[0]) * (V - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    return ramp(-soft, soft, np.where(c, d, -d))


prof = lambda *k: (lambda t: np.interp(t, k[0::2], k[1::2]))
both = lambda P: [(.5 + s * a, b) for s, P_ in ((1, P), (-1, P[::-1])) for a, b in P_]


def lip(side, gap=.003, end=.047, top=0, low=0):
    """Roots of a moustache: the strip between the nose and the red of the lip, and on past the corner of the mouth."""
    def f(r, k): p = r.random() ** .85; du = mix(gap, end, p); t, b = .3695 - top + .0155 * p ** 2.5, .3850 + low + .0140 * p ** 1.4; return .5 + side * du, mix(t, b, r.random())
    return f


def patch(P, side=0):
    """Roots anywhere inside a patch told by its outline (sideways, down). side 0: on both sides of the face by turns."""
    P = np.array(P, float); lo, hi = P.min(0), P.max(0)
    def f(r, k):
        for _ in range(300):
            q = lo + (hi - lo) * r.random(2)
            if inside(P, np.array(q[0]), np.array(q[1]), 1e-6) > .5: break
        f.n += 1; return .5 + q[0] * (side or (1 if f.n % 2 else -1)), q[1]
    f.n = 0; return f


up_lip = lambda uv: uv[1] < .4035 or abs(uv[0] - .5) > .058       # a moustache follows the upper lip and the cheeks, never the mouth that opens under it
pick = lambda dense, light: dense if FINE else light


def moustache(b, on, free, a, d, n, w, rows, wax=0, reach=(.5, 1), shorts=(44, 7), L=7, wild=(8, 1), top=.6, end=.047, low=0, down=.35, loose=0, cells=('grueso', 'ondas', 'medio'), arch=1):
    """Both halves. on, free: the line it follows (guide); a, d: half its height and how far it stands out, along that line."""
    b.holds = up_lip
    for s in (1, -1):
        G, N = b.guide(on, free, side=s); T = unit(np.gradient(G, axis=0)); R = lip(s, end=end, low=low)
        def want(x, t, uv): i = min(np.argmin(((G - x) ** 2).sum(1)), 40); return unit(T[i] + np.array([0, -down - .5 * (uv[1] < .378), 0]))
        b.grow(R, pick(*shorts), pick(2.2, 4.4), 3, lambda uv: L, want, lambda uv, l, t: -.1 + (.5 + 1.6 * l) * t ** .8, flat=True, cells=('corto', 'mata2', 'raiz', 'corto') if FINE else ('mata2', 'corto'), depth=lambda uv, l: -1 + l * .3, ao=(.55, .85))
        b.body(G, N, prof(*a), prof(*d), R, pick(*n), pick(*w), pick(*rows), reach=reach, wax=wax, top=top, wild=pick(*wild), loose=loose, cells=cells, arch=arch)


def goatee(b, on, free, a, d, half, n, w, rows, v=(.444, .484), soul=.25, wax=.4, reach=(.5, 1), top=.7, wild=(20, 2), shorts=(40, 6), L=8, join=9, loose=0):
    """A beard on the chin alone, with the tuft under the lip."""
    G, N = b.guide(on, free); R = lambda r, k: (.5 + r.uniform(-1, 1) * .006, r.uniform(.4235, .440)) if r.random() < soul else (.5 + np.clip(r.normal(0, .5), -1, 1) * half, r.uniform(*v))
    b.grow(R, pick(*shorts), pick(2.4, 4.6), 3, lambda uv: L, lambda x, t, uv: unit(np.array([-.35 * np.sign(uv[0] - .5) * min(1, abs(uv[0] - .5) * 60), -1, .15])), lambda uv, l, t: -.1 + (.6 + 2 * l) * t ** .8, flat=True, cells=('corto', 'mata2', 'raiz') if FINE else ('mata2', 'corto'), depth=lambda uv, l: -1 + l * .3, ao=(.5, .85))
    b.body(G, N, prof(*a), prof(*d), R, pick(*n), pick(*w), pick(*rows), reach=reach, wax=wax, top=top, wild=pick(*wild), join=join, loose=loose)


FULL = [(0, .447), (.03, .443), (.052, .432), (.062, .408), (.10, .408), (.135, .390), (.160, .355), (.175, .315), (.197, .315), (.205, .36), (.206, .42), (.196, .455), (.165, .488), (.12, .508), (.06, .525), (0, .532)]


def beard(b, L, thick, n, w, rows, poly=FULL, want=None, cells=('mata', 'mata2', 'corto'), ao=(.42, 1), turn=.25, soul=(14, 3), depth0=0, fade=(0, .18), coat=None):
    """A beard that follows the jaw. L(uv): how long; thick(uv): how far its outside is from the skin. Laid like tiles: the lower ones first."""
    def W(x, t, uv): s = np.sign(uv[0] - .5); f = ramp(.02, .10, abs(uv[0] - .5)); return unit(np.array([-.15 * s * (1 - f) + s * .02, -1, .30 * f + .12 - .2 * (uv[1] > .49)]))
    if coat: b.under(poly, coat[3]); b.grow(patch(poly), pick(*coat[0]), pick(*coat[1]), 3, coat[2], want or W, lambda uv, l, t: -.15 + min(2.6, thick(uv) * .5) * (.25 + .75 * l) * t ** .8, cells=('vello',), flat=True, dots=False, depth=lambda uv, l: depth0 - 2 + l, ao=(.95, 1), dark=1, curl=.05, turn=.15, fade=(0, .15))
    b.grow(patch(poly), pick(*n), pick(*w), pick(*rows), L, want or W, lambda uv, l, t: .3 + thick(uv) * (.2 + .8 * l) * ramp(0, .75, t), cells=cells, depth=lambda uv, l: depth0 + l + (1 - uv[1]) * 1.5, ao=ao, turn=turn, fade=fade, dots=not coat)
    b.grow(patch([(0, .4235), (.010, .4235), (.013, .435), (0, .445)]), pick(*soul), pick(2.4, 5), pick(4, 3), lambda uv: 9, lambda x, t, uv: np.array([0, -1, .25]), lambda uv, l, t: .3 + 2 * l * t, depth=lambda uv, l: depth0 + 2 + l)


def burns(b, poly, L, thick, n, w, rows, fwd=.25, cells=('mata', 'mata2', 'corto'), curly=0, coat=((90, 26), (5.5, 9))):
    """Whiskers in front of the ears."""
    b.roll = .08
    def W(x, t, uv): return unit(np.array([0, -1, fwd]) + curly * np.array([0, .4 * np.sin(t * 7 + uv[0] * 900), .6 * np.sin(t * 6 + uv[1] * 700)]))
    P = np.array(poly); v0, v1 = P[:, 1].min(), P[:, 1].max(); G = lambda v: sorted(P[i, 0] + (P[(i + 1) % len(P), 0] - P[i, 0]) * (v - P[i, 1]) / (P[(i + 1) % len(P), 1] - P[i, 1]) for i in range(len(P)) if (P[i, 1] > v) != (P[(i + 1) % len(P), 1] > v))
    for s in (1, -1):                                          # sheets laid like tiles, the lowest first
        for i, f in enumerate((.62, .40, .20, .03) if FINE else (.55, .28, .03)):
            v = v0 + (v1 - v0) * f; g = G(v); a, c = g[0] + .002, g[-1] - .002; l = max(L((.5 + a, v)) * 2, (v1 - v0) * (520 if FINE else 600) * pick(.25, .27) * 1.9)
            b.mantle([(a, v + .004), ((a + c) / 2, v - .002), (c, v + .002)], lambda q: l * (1 - .22 * q * q + .08 * np.sin(q * 9 + i)), lambda q: (thick((.5 + a, v)) * .55 + .3 * i) * (1 - .45 * q * q), W, None, pick(9, 5), pick(8, 5), cell=('ondas', 'medio', 'ondas', 'grueso')[i], reps=2, ao=(.6, .95), depth=-2 + i, shift=.37 * i, side=s, hug=True)
    b.under(poly, .95); b.grow(patch(poly), pick(*coat[0]), pick(*coat[1]), 3, lambda uv: L(uv) * .7, W, lambda uv, l, t: -.15 + (.6 + 1.4 * l) * t ** .8, cells=('vello',), flat=True, dots=False, depth=lambda uv, l: l - 3, ao=(.8, 1), dark=.9, curl=.1, fade=(0, .1))
    b.grow(patch(poly), pick(*n), pick(*w), pick(*rows), L, W, lambda uv, l, t: .3 + thick(uv) * (.15 + .85 * l) * ramp(0, .6, t), cells=cells, depth=lambda uv, l: l + (1 - uv[1]) * 2, ao=(.6, 1), dark=.8, curl=.25)


WHO = {}
def who(f): WHO[f.__name__] = f; return f


@who
def donjuan():                                                    # waxed, and up in two points; a goatee as sharp as his tongue
    b = Beard(Head(src, 'h_donjuan'), [0x3a2416, 0x2c1b10, 0x4a3020], seed=5)
    moustache(b, [(.003, .379, .8), (.018, .3795, 1.6), (.034, .3865, 1.8), (.050, .3945, 1.8)], [(7, .5, -4), (7, 3.5, -4), (6, 7, -2), (3, 8, 0), (.5, 6, 1)], (0, 3.4, .15, 5, .38, 4.2, .6, 2.2, .8, 1.1, 1, .3), (0, .9, .15, 2.4, .4, 2.7, .6, 2.0, .8, 1.1, 1, .3), (62, 10), (2.3, 4.6), (9, 6), wax=.75, reach=(.45, .95), top=.5)
    goatee(b, [(0, .428, .3), (0, .438, 1.4), (0, .455, 2.4), (0, .472, 3.2)], [(0, -8, .5), (0, -8, -.5), (0, -6, 0)], (0, 2.4, .2, 4, .42, 9, .65, 5.4, .85, 2.2, 1, .5), (0, .8, .25, 2.4, .5, 5, .75, 3.6, 1, .5), .021, (60, 19), (2.5, 3.8), (8, 5), wax=.5)
    return b


@who
def murillo():                                                    # the small one of the self-portraits, and a tuft under the lip
    b = Beard(Head(src, 'h_murillo'), [0x3e2a1c, 0x322014, 0x523826], seed=7)
    moustache(b, [(.003, .3795, .7), (.018, .3805, 1.4), (.034, .3885, 1.5), (.049, .3965, 1.5)], [(5, -1, -4), (5, 1, -4), (3, 2.5, -2)], (0, 2.8, .2, 4.0, .5, 3.4, .75, 1.9, 1, .3), (0, .8, .2, 2.0, .5, 2.0, .8, 1.1, 1, .3), (50, 9), (2.1, 4.4), (8, 6), wax=.35, reach=(.4, .9), L=6)
    goatee(b, [(0, .426, .3), (0, .436, 1.3), (0, .452, 2.4), (0, .468, 2.8)], [(0, -5, .3), (0, -4, 0)], (0, 2.6, .25, 3.4, .55, 8, .8, 5, 1, 1), (0, .8, .3, 2, .6, 3.4, 1, .6), .017, (44, 15), (2.3, 3.5), (7, 5), v=(.448, .476), soul=.4, wax=.2)
    return b


@who
def valdesleal():                                                 # hangs, and nobody has combed it for days
    b = Beard(Head(src, 'h_valdesleal'), [0x5c4433, 0x46342a, 0x74593f], grey=.12, seed=11, spread=.24)
    moustache(b, [(.003, .379, .8), (.018, .381, 1.8), (.036, .391, 2.0), (.054, .404, 2.0), (.064, .420, 2.0)], [(1.5, -7, 1), (0, -7, 1), (-1, -5, 0)], (0, 3.2, .2, 5.4, .5, 5, .75, 3.6, 1, .8), (0, 1, .2, 2.8, .5, 3, .8, 2.2, 1, .5), (62, 10), (2.4, 4.8), (9, 6), reach=(.4, 1), low=.002, loose=.7, wild=(18, 2), cells=('ondas', 'medio', 'grueso'))
    goatee(b, [(0, .427, .3), (0, .438, 1.6), (0, .455, 3), (0, .474, 4.2)], [(0, -11, 1), (.8, -11, 0), (-.5, -9, -1), (0, -7, 0)], (0, 3, .2, 5, .4, 12, .65, 9.5, .85, 5, 1, 1.4), (0, 1, .25, 3, .5, 7, .8, 5, 1, 1), .027, (80, 24), (2.6, 3.8), (9, 6), v=(.442, .490), soul=.2, wax=.15, loose=1.4, wild=(18, 2), reach=(.45, 1))
    return b


@who
def aguador():                                                    # short and grizzled, of one who shaves on Sundays
    b = Beard(Head(src, 'h_aguador'), [0x7d6a55, 0x5c4c3e, 0x9c8a70], grey=.22, seed=13, spread=.10); b.paint = .8
    beard(b, lambda uv: 10 + 6 * (abs(uv[0] - .5) < .06) - 3 * (abs(uv[0] - .5) > .15), lambda uv: 2.6 + 3 * (1 - ramp(.02, .09, abs(uv[0] - .5))), (40, 0), (3.0, 6), (4, 3), cells=('claro', 'pelos'), soul=(14, 0), coat=((230, 70), (6, 9), lambda uv: 9 + 4 * (abs(uv[0] - .5) < .06), .35))
    b.paint = .2; b.spread = .24
    moustache(b, [(.003, .378, .8), (.018, .380, 1.8), (.036, .391, 2.0), (.054, .405, 1.8), (.062, .418, 1.6)], [(0, -4, 0), (-.5, -4, 0)], (0, 3.6, .2, 5.6, .6, 5, 1, 2.0), (0, 1, .2, 2.8, .6, 2.6, 1, 1), (56, 10), (2.4, 4.8), (7, 5), reach=(.35, .9), low=.002, loose=.6, wild=(14, 2), cells=('ondas', 'medio'))
    return b


@who
def manara():                                                     # a gentleman of Calatrava: combed outwards, and a long point on the chin
    b = Beard(Head(src, 'h_manara'), [0x8f8475, 0x73685c, 0xaca08f], grey=.25, seed=17)
    moustache(b, [(.003, .379, .8), (.018, .380, 1.6), (.035, .3885, 1.8), (.051, .399, 1.8)], [(6, -4, -4), (6, -3, -5), (5, 0, -3), (2, 2, -1)], (0, 3, .2, 4.6, .5, 4, .75, 2.2, 1, .4), (0, .9, .2, 2.4, .5, 2.6, .8, 1.5, 1, .3), (56, 10), (2.3, 4.6), (9, 6), wax=.45, reach=(.45, .95))
    goatee(b, [(0, .427, .3), (0, .438, 1.5), (0, .455, 2.6), (0, .473, 3.6)], [(0, -11, 1), (0, -12, 0), (0, -11, -1), (0, -8, -.5)], (0, 2.5, .2, 4, .38, 9.5, .58, 6.6, .8, 2.6, 1, .25), (0, .9, .25, 2.6, .5, 6, .8, 2.6, 1, .3), .023, (84, 24), (2.2, 3.4), (10, 6), wax=.3, wild=(26, 2), loose=.8, reach=(.4, 1))
    return b


@who
def amolao():                                                     # a hand and a half from tip to tip, honed like his razors
    b = Beard(Head(src, 'h_amolao'), [0x2c211c, 0x1f1714, 0x3a2c25], seed=19); b.stubble([(-.075, .385), (.075, .385), (.12, .42), (.14, .47), (.08, .52), (-.08, .52), (-.14, .47), (-.12, .42)], .16, .03)
    moustache(b, [(.003, .378, 1), (.018, .379, 2.4), (.034, .386, 3), (.050, .394, 3)], [(12, -2, -5), (15, 0, -6), (15, 5, -6), (12, 11, -3), (4, 12, 1), (-4, 8, 3), (-6, 2, 2)], (0, 4, .1, 6.4, .3, 6, .5, 4, .7, 2.2, .88, 1.0, 1, .35), (0, 1.4, .1, 4.4, .3, 5, .5, 3.6, .7, 2.1, .88, 1.0, 1, .35), (54, 11), (3, 5.2), (13, 9), wax=.85, reach=(.35, .9), top=.3, L=8, wild=(6, 1), low=.001)
    burns(b, [(.172, .27), (.196, .285), (.200, .33), (.200, .39), (.185, .425), (.168, .415), (.176, .36), (.172, .31)], lambda uv: 12, lambda uv: 3.0, (60, 10), (3, 7), (5, 3), cells=('mata', 'corto', 'claro'), coat=((80, 26), (5, 9)))
    return b


@who
def ortiz():                                                      # thick, trimmed straight over the lip: thirty years of service
    b = Beard(Head(src, 'h_ortiz'), [0x40332c, 0x322823, 0x54453c], grey=.10, seed=23, spread=.2)
    moustache(b, [(.003, .377, 1), (.018, .378, 2.6), (.035, .386, 3), (.053, .397, 2.6)], [(4, -5, -3), (2, -5, -1)], (0, 5, .2, 6.6, .6, 5.6, .85, 3.6, 1, 1.4), (0, 1.8, .2, 4.4, .6, 4.4, .85, 2.8, 1, .9), (86, 12), (2.5, 5.2), (7, 5), reach=(.3, .85), top=.8, low=.002, wild=(12, 1), L=9, down=.7)
    return b


@who
def sereno():                                                     # of walrus: it has frozen many nights
    b = Beard(Head(src, 'h_grey'), [0x8a8173, 0x6e665a, 0x9a9182], grey=.2, seed=29, spread=.10); b.paint = .75
    beard(b, lambda uv: 8, lambda uv: 2.0, (30, 0), (3.0, 6), (3, 3), cells=('claro', 'pelos'), coat=((230, 70), (6, 9), lambda uv: 8.5, .35)); b.paint = 0; b.spread = .16
    moustache(b, [(.003, .376, 1.2), (.018, .378, 3.4), (.036, .388, 4), (.055, .403, 3.6), (.066, .421, 3.2)], [(1.5, -7, .5), (.5, -7, .5), (-.5, -5, 0)], (0, 5.4, .2, 8, .6, 7, .85, 4.6, 1, 1.4), (0, 1.6, .2, 4.4, .6, 5.0, .85, 3.4, 1, 1), (80, 14), (2.7, 5.6), (9, 6), reach=(.35, .95), top=.75, low=.003, wild=(4, 0), L=11, down=.9, loose=.6, cells=('ondas', 'grueso', 'medio'))
    return b


@who
def irving():                                                     # the whiskers of a romantic, brushed forwards
    b = Beard(Head(src, 'h_irving'), [0x2b1d14, 0x20160f, 0x3b291c], seed=31, spread=.2)
    burns(b, [(.165, .27), (.196, .29), (.200, .335), (.206, .375), (.206, .425), (.185, .452), (.150, .450), (.136, .428), (.150, .400), (.166, .365), (.170, .32)], lambda uv: 13 + 8 * ramp(.36, .43, uv[1]), lambda uv: 3.4 + 4.5 * ramp(.35, .43, uv[1]), (150, 26), (3.2, 7.5), (6, 4), fwd=.28, cells=('mata', 'ondas', 'claro', 'medio'), curly=.4, coat=((130, 34), (6, 10)))
    return b


@who
def chiflo():                                                     # two short brushes, and the thin moustache of a singer of coplas
    b = Beard(Head(src, 'h_chiflo'), [0x2a211d, 0x201917, 0x3a2f2a], seed=37)
    burns(b, [(.165, .235), (.190, .27), (.205, .30), (.208, .35), (.206, .385), (.176, .392), (.180, .35), (.172, .30)], lambda uv: 11, lambda uv: 3.0, (70, 12), (3, 7), (5, 3), cells=('mata', 'corto', 'claro'), coat=((90, 28), (5, 9)))
    moustache(b, [(.006, .3845, .5), (.02, .3850, .9), (.036, .391, 1.0), (.052, .399, 1.0)], [(3, -2, -2), (2, -1, -1)], (0, 1.2, .25, 2.0, .7, 1.7, 1, .4), (0, .6, .3, 1.1, .7, 1.0, 1, .3), (34, 7), (1.7, 3.4), (7, 5), wax=.3, shorts=(10, 2), L=4, reach=(.4, .9), wild=(3, 0))
    return b


CHEEK = [(0, .446), (.025, .4445), (.046, .438), (.060, .420), (.072, .408), (.10, .407), (.135, .389), (.160, .354), (.176, .312), (.194, .306)]      # where a full beard begins, from the chin to the ear
LOW = [(0, .485), (.05, .480), (.10, .462), (.15, .430), (.180, .385), (.200, .340)]                                              # and where what covers the edge of the jaw does
JAW = [(0, .446), (.03, .443), (.05, .435), (.062, .410), (.10, .407), (.135, .389), (.160, .354), (.176, .312), (.198, .312), (.205, .36), (.206, .42), (.196, .455), (.170, .497), (.13, .525), (.06, .545), (0, .548)]
def flow(x, t, uv): u = abs(uv[0] - .5); f = ramp(.03, .11, u) * (1 - .85 * ramp(.125, .175, u)); return unit(np.array([-np.sign(uv[0] - .5) * .32 * f, -1, .34 * f + .12 * (1 - ramp(.12, .18, u))]))
fall_ = lambda q, a, b: a + b * ramp(.55, .95, abs(q))          # the strands from beside the ear have the whole jaw to come down


@who
def maese():                                                      # white, and combed in two points
    b = Beard(Head(src, 'h_maese'), [0x8d8576, 0x7b7365, 0x9d9585], seed=41, spread=.08); b.paint = .1; b.roll = .1
    tip = lambda s, w=0: np.array([s * (25 + w), -174, 142.])
    def aim(q, k=1.0):
        s = 1 if q > 0 else -1; m = abs(q)
        if m > .66: return None
        if m < .10: return [q * 95, -136 + 60 * m, 112]
        w = (m - .38) / .28; return tip(s) * k + np.array([s * w * 7 * k, 15 * abs(w) ** 1.5, -7 * abs(w)]) + (1 - k) * np.array([s * 26, -128, 104])
    b.mantle(LOW, lambda q: 34 - 10 * ramp(.6, 1, abs(q)), lambda q: 4 + 2 * (1 - abs(q)), lambda x, t, uv: np.array([0, -1, .05]), None, pick(30, 15), pick(8, 5), cell='grueso', reps=pick(11, 7), ao=(.45, .75), depth=-6)
    for i, (th, ao, k) in enumerate(((5, .62, 1.0), (10, 1, .93))):
        b.mantle(CHEEK, lambda q: fall_(q, 32, 22), lambda q: th * (.55 + .45 * (abs(q) < .7)), flow, lambda q: aim(q, k), pick(42, 22), pick(10, 7), cell=('grueso', 'ondas')[i], reps=pick(13, 7), ao=(ao * .7, ao), depth=-4 + i, shift=.4 * i)
    for s in (1, -1):
        G, N = b.guide([(.022, .450, 5), (.027, .466, 10)], [(1, -13, 5), (1, -14, 10), (0, -14, 13), (-1, -13, 12), (-1.5, -8, 7)], side=s)
        b.body(G, N, prof(0, 10, .25, 16, .5, 13, .75, 7, 1, .8), prof(0, 5, .3, 9, .6, 8, .8, 5, 1, .8), patch([(0, .446), (.03, .443), (.07, .432), (.10, .445), (.10, .475), (.05, .49), (0, .49)], s), pick(38, 8), pick(3.4, 6), pick(9, 7), reach=(.5, 1), wax=.35, top=.3, join=16, wild=pick(10, 2), loose=1.0, cells=('ondas', 'medio', 'claro'), depth0=2, ao0=.7, core=None)
    beard(b, lambda uv: 20 + 16 * ramp(.33, .43, uv[1]), lambda uv: 6 + 6 * ramp(.36, .47, uv[1]), (64, 12), (3.4, 7), (7, 4), coat=((110, 30), (6, 10), lambda uv: 12, .95), want=flow, cells=('ondas', 'medio', 'claro'), depth0=2, poly=JAW)
    moustache(b, [(.003, .377, 1.2), (.018, .379, 3), (.036, .389, 3.6), (.055, .404, 4.2), (.066, .423, 6)], [(2, -9, 2), (1.5, -10, 2), (.5, -9, 1)], (0, 4.6, .2, 7, .5, 6.6, .8, 4, 1, .9), (0, 1.8, .2, 4.4, .5, 4.8, .8, 3, 1, .7), (64, 13), (3, 5.4), (9, 7), wax=.3, reach=(.4, 1), top=.65, low=.003, L=10, down=.7, wild=(12, 1), cells=('ondas', 'grueso', 'medio'))
    return b


@who
def candao():                                                     # three plaits, with a padlock on each
    b = Beard(Head(src, 'h_candao'), [0x8b8272, 0x746c5e, 0x9a9180, 0x665e52], seed=43, spread=.10); b.paint = .12; b.roll = .1; at = [(-27, -122, 88), (0, -126, 99), (27, -122, 88)]
    for q, P in enumerate(at): b.plait(np.array(P, float), np.array([(q - 1) * 5, -205, 6.]), (12.5, 11, 8.5), 1 + q * 3, turns=4.5)
    def aim(q, k=1.0):
        m = abs(q); s = 1 if q > 0 else -1
        if m > .82: return None
        c, w = (np.array(at[1], float), q / .20) if m < .20 else (np.array(at[1 + s], float), s * (m - .51) / .31); return c + np.array([w * 8.5, -5 - 3 * (1 - abs(w)), 8 * np.sqrt(max(0, 1 - w * w)) - 1]) * k
    b.mantle(LOW, lambda q: 34 - 10 * ramp(.6, 1, abs(q)), lambda q: 4 + 2 * (1 - abs(q)), lambda x, t, uv: np.array([0, -1, .05]), None, pick(30, 15), pick(8, 5), cell='grueso', reps=pick(11, 7), ao=(.45, .75), depth=-6)
    for i, (th, ao) in enumerate(((4, .6), (9, 1))):
        b.mantle(CHEEK, lambda q: fall_(q, 28, 24), lambda q: th * (.55 + .45 * (abs(q) < .7)), flow, aim, pick(42, 22), pick(10, 7), cell=('grueso', 'ondas')[i], reps=pick(13, 7), ao=(ao * .7, ao), depth=-4 + i, shift=.4 * i, tips=(.05, .7), bulge=3)
    beard(b, lambda uv: 18 + 14 * ramp(.33, .43, uv[1]), lambda uv: 5 + 6 * ramp(.36, .47, uv[1]), (64, 12), (3.4, 7), (7, 4), coat=((110, 30), (6, 10), lambda uv: 12, .95), want=flow, cells=('ondas', 'medio', 'claro'), depth0=2, poly=JAW)
    moustache(b, [(.003, .377, 1.2), (.018, .379, 3), (.036, .389, 3.6), (.054, .402, 3.8), (.066, .418, 4.6)], [(4, -6, 0), (4, -4, -1), (3, 0, -1), (1, 3, 0)], (0, 4.6, .2, 7.2, .5, 6.6, .8, 3.6, 1, .8), (0, 1.8, .2, 4.6, .5, 4.8, .8, 2.8, 1, .7), (64, 13), (3, 5.4), (9, 7), wax=.4, reach=(.4, 1), top=.65, low=.003, L=10, down=.7, wild=(10, 1), cells=('ondas', 'grueso', 'medio'))
    return b


os.makedirs(out, exist_ok=True)
for n in names.split(',') if names != 'todos' else WHO:
    b = WHO[n](); A = b.arrays(); save(out, n + '.pelo', A, head=b.h.name, **(dict(swing=b.swing) if b.swing else {})); S = b.skin(); (np.clip(S, 0, 1) * 255 + .5).astype(np.uint8).tofile(f'{out}/{n}.pelo/piel.bin'); json.dump(dict(box=BOX, size=S.shape[0], col=[float(x) for x in np.mean(b.col, 0) * (1 - b.grey) + .6 * b.grey]), open(f'{out}/{n}.pelo/piel.json', 'w'))
