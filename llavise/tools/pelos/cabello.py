# Heads of hair for the common mesh of heads (tools/rostros).   python cabello.py <heads as numbers: caras/sal> <out> luz|densa name,name...       (the ordinary Python: numpy, scipy)
# As it is on a real head: every lock is born on the scalp, runs where the comb sent it, falls by its own weight, and lies on those that were born below it; so the volume comes by itself. Then neighbours gather in tufts, the scissors cut, and each lock
# becomes a ribbon with a clump of real strands on it (haces.py). Below everything, a dark sheet of short hair on the skin; over everything, single hairs, and short ones along the hairline.
# Millimetres from the centre of the head (js/pelos.js HEAD): x to the person's left, y up, z out of the face. Point i of the mesh is the same place on every head, so hairline and partings are said once, on Espe's: `place` carries them to the others.
import sys, os, json, numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D]
from celdas import HACES as CELLS
F32 = np.float32; HC = dict(f=[0, 1.615, .012], m=[0, 1.685, .035]); WHO = {}
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t; dot = lambda a, b: (a * b).sum(-1, keepdims=True)
lin = lambda h: (lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255)
# The hairline on Espe's head: turn about a line 70 mm behind the eyes (0 the face, 180 the nape), and how high above the eyes.
LINE = np.array([(0, 66), (20, 66), (34, 58), (48, 43), (57, 26), (67, 9), (74, -9), (78, -26), (81, -24), (84, -4), (88, 6), (94, 10), (107, 4), (112, -20), (118, -46), (125, -61), (150, -72), (180, -76)], float)


class Skull:
    def __init__(s, src, name, h=3.):
        rd = lambda f, t: np.fromfile(f'{src}/{f}.bin', t); J = json.load(open(f'{src}/{name}.json')); s.name = name; s.fem = J['fem']; s.c = np.array(HC['f' if s.fem else 'm']); s.P = (rd(name + '.p', F32).reshape(-1, 3).astype(float) - s.c) * 1000; s.N = unit(rd(name + '.n', F32).reshape(-1, 3).astype(float)); s.uv = rd('comun.uv', F32).reshape(-1, 2).astype(float); T = rd('comun.lod0', np.uint32).reshape(-1, 3).astype(int)
        e = json.load(open(f'{src}/espe.json')); s.C = (rd('espe.p', F32).reshape(-1, 3).astype(float) - np.mean(e['eyes'], 0)) * 1000; s.eyes = (np.mean(J['eyes'], 0) - s.c) * 1000; u, v = s.uv.T; ok = (u < .72) & (v < .72) | (u > .725) & (v < .275); s.F = T[ok[T].all(1)]; s.J = J
        r = np.random.default_rng(1); X = s.P[s.F]; a = np.linalg.norm(np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]), axis=1); k = r.choice(len(a), 240000, p=a / a.sum()); b = r.dirichlet((1, 1, 1), len(k)); s.k, s.b = k, b; g = lambda A: (A[s.F[k]] * b[..., None]).sum(1); s.S, s.SN, s.SC = g(s.P), unit(g(s.N)), g(s.C); s.tree = cKDTree(s.S); s.treeC = cKDTree(s.SC)
        s.h = h; s.lo = np.array([-186., -240, -230]); n = (np.array([372., 400, 370]) / h).astype(int) + 1; G = np.stack(np.meshgrid(*[np.arange(m) * h for m in n], indexing='ij'), -1).reshape(-1, 3) + s.lo; d, i = s.tree.query(G, k=5, workers=-1); q = ((G[:, None] - s.S[i]) * s.SN[i]).sum(-1).mean(1); s.D = gaussian_filter((np.sign(q) * d[:, 0]).reshape(n), .8); s.G = np.stack(np.gradient(gaussian_filter(s.D, 1.1), h), -1); s.M = np.stack(np.gradient(gaussian_filter(s.D, 4.5), h), -1)
        a = s.turn(s.SC); s.sd = s.SC[:, 1] - np.interp(a, *LINE.T)      # how far above the hairline each sampled point lies
    def turn(s, C): return np.degrees(np.arctan2(np.abs(C[:, 0]), C[:, 2] + 70))
    def at(s, A, p): q = ((p - s.lo) / s.h).T; return map_coordinates(A, q, order=1, mode='nearest')
    def far(s, p): return s.at(s.D, p)
    def out(s, p, soft=False): A = s.M if soft else s.G; return unit(np.stack([s.at(A[..., k], p) for k in range(3)], -1))      # soft: of the head without its ears and hollows, for the light
    def above(s, p): return s.sd[s.tree.query(p)[1]]      # how far above the hairline the skin under p is
    def place(s, C): d, i = s.treeC.query(np.asarray(C, float), k=4); w = 1 / (d + .3); return (s.S[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    def roots(s, n, want, r):
        """n places of the scalp, evenly spread. want(sd, C, P): how much each place is wanted."""
        w = np.maximum(0, want(s.sd, s.SC, s.S)) ; i = r.choice(len(w), min(len(w), n * 14), p=w / w.sum(), replace=False); p = s.S[i]; W = w[i] / w[i].max(); R = np.sqrt(9e4 / n); keep = []
        for _ in range(16):      # a net that opens until n fit
            keep = []; t = cKDTree(p); dead = np.zeros(len(p), bool)
            for j in range(len(p)):
                if dead[j]: continue
                keep.append(j); dead[t.query_ball_point(p[j], R / np.sqrt(max(W[j], .08)))] = True
                if len(keep) >= n: break
            if len(keep) >= n: break
            R *= .86
        k = i[np.array(keep)]; return s.S[k], s.SN[k], s.SC[k], s.sd[k]


def resample(Q, m, n):
    """Lines of m[i] points each -> n points each, evenly."""
    O = np.empty((len(Q), n, 3)); L = np.empty(len(Q))
    for i, (q, k) in enumerate(zip(Q, m)): q = q[:k]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; L[i] = l[-1]; w = np.linspace(0, l[-1], n); O[i] = np.stack([np.interp(w, l, q[:, c]) for c in range(3)], 1)
    return O, L


class Hair:
    def __init__(s, src, name, col, seed=3, body=.10, sat=120, rise=1.2, hug=.55, ds=4.):
        """col: colours of the locks. body: how much the hair lifts for each mm it has run, up to `sat`; rise: how much at once at the root; hug: how close it keeps to the head while it lies on it."""
        s.k = Skull(src, name); s.r = np.random.default_rng(seed); s.col = np.array([lin(c) for c in col]); s.body, s.sat, s.rise, s.hug, s.ds = body, sat, rise, hug, ds; s.L = []; s.swing = []; s.extra = {}; s.press = None; s.free = -20.; s.part = None; s.n = 0
    # ------------------------------------------------ growing
    def grow(s, p, comb, t0=None, extra=0, stop=None, length=None, K=130, press=True):
        """Lines from the places p. comb(p, t, l, i): where it wants to go. extra: lift besides that of its length (number, or f(l, i)). stop(p, i) or length: where the scissors cut."""
        n = len(p); i = np.arange(n); P = np.empty((n, K, 3)); P[:, 0] = p; m = np.full(n, K); live = np.ones(n, bool); t = comb(p, None, np.zeros(n), i) if t0 is None else t0; t = unit(t); l = np.zeros(n); ds = s.ds if length is None else np.minimum(s.ds, length / 6); ds = np.broadcast_to(ds, n)
        for q in range(1, K):
            T = unit(comb(p, t, l, i)); k = np.clip(ds / 14, 0, .6)[:, None]; t = unit(t * (1 - k) + T * k); l = l + ds; x = p + ds[:, None] * t; f, g = s.k.far(x), s.k.out(x); e = extra(l, i) if callable(extra) else extra; need = -1.2 + (s.rise + 1.4) * ramp(0, 30, l) + s.body * s.sat * (1 - np.exp(-l / s.sat)) + e * ramp(0, 45, l); hug = s.hug * ramp(s.free, s.free + 40, x[:, 1]) * ramp(-.25, .05, g[:, 1])
            if s.press and press: need, hold = s.press(x, need); hug = np.maximum(hug, hold)
            x = x + g * np.where(f < need, need - f, -hug * (f - need) * np.clip(ds / 4, 0, 1))[:, None]; t = unit(x - p); p = np.where(live[:, None], x, p); P[:, q] = p; done = (stop(x, i) if stop else np.zeros(n, bool)) | (l >= length if length is not None else False); m[live & done] = q + 1; live &= ~done
            if not live.any(): break
        return P, np.maximum(m, 3)
    def parted(s, C, side=None):
        """A comb for hair that falls to both sides of a line C (places on Espe's head): away from it, then down."""
        A = s.k.place(C); w = np.linspace(0, len(A) - 1, 60); s.part = A = np.stack([gaussian_filter1d(np.interp(w, np.arange(len(A)), A[:, k]), 3, mode='nearest') for k in range(3)], 1); T = cKDTree(A)
        def away(p): d = p - A[T.query(p)[1]]; g = s.k.out(p); return unit(d - g * dot(g, d)), g
        return away
    # ------------------------------------------------ after growing
    def tuft(s, Q, centres, close=.5, start=.15, spread=26, keep=2.0, r=None):
        """Neighbours gather: each line leans to that of its tuft, more towards the tips. Gives the lines, and how far beside its tuft's middle each point stands (-1..1)."""
        r = r or s.r; n, m = Q.shape[:2]; c = r.choice(n, min(centres, n), replace=False); X = Q[:, [int(m * .35), int(m * .7), m - 1]].reshape(n, -1) / np.sqrt(3); d, j = cKDTree(X[c]).query(X); j = c[j]; u = np.linspace(0, 1, m); k = close * ramp(start, .95, u)[None, :, None] * np.exp(-(d / spread) ** 2)[:, None, None]; off = Q[j] - Q; l = np.linalg.norm(off, axis=-1, keepdims=True); O = Q + off * k * np.clip((l - keep) / np.maximum(l, 1e-6), 0, 1); T = unit(np.gradient(O, axis=1)); B = np.cross(T, s.out(O)); s.beside = np.clip(-dot(O[j] - O, B)[..., 0] / 7, -1, 1) * np.exp(-(d / spread) ** 2)[:, None]; return O
    def settle(s, Q):
        """After all that pulling: back over the skin, and under what is worn."""
        q = Q.reshape(-1, 3); f, g = s.k.far(q), s.k.out(q); u = np.tile(np.linspace(0, 1, Q.shape[1]), len(Q)); least = -1.2 + 1.8 * ramp(0, .09, u); d = np.maximum(0, least - f)
        if s.press: need, hold = s.press(q, f); d = d + (need - f) * (hold > 0) * (need < f)
        return (q + g * d[:, None]).reshape(Q.shape)
    def out(s, Q):
        """Outwards at each point: the head's own, and level where the hair hangs free."""
        q = Q.reshape(-1, 3); g = s.k.out(q, True); z = s.k.eyes[2] - 70; h = unit(np.c_[q[:, 0], np.full(len(q), 6.), q[:, 2] - z]); w = (ramp(s.free + 25, s.free - 45, q[:, 1]) * ramp(2, 9, s.k.far(q)))[:, None]; return unit(g * (1 - w) + h * w).reshape(Q.shape)
    def wave(s, Q, amp, long=60, own=.35):
        """Locks are never straight: a slow swing that neighbours share, and a little of each one's own."""
        L = np.linalg.norm(np.diff(Q, axis=1), axis=2).sum(1); u = np.linspace(0, 1, Q.shape[1]); T = unit(np.gradient(Q, axis=1)); B = np.cross(T, s.out(Q)); p = Q[:, :1] / 34; ph = 2.1 * np.sin(p[..., 0] * 1.7 + p[..., 2]) + 1.9 * np.sin(p[..., 2] * 1.3 - p[..., 1]); l = u * L[:, None]; r = s.r; a = r.normal(0, 1, (len(Q), 1)); b = r.uniform(0, 6.3, (len(Q), 1)); w = np.sin(l / long * 6.28 + ph) + own * a * np.sin(l / long * 9 + b); return Q + B * (amp * w * ramp(8, 60, l))[..., None]
    # ------------------------------------------------ ribbons
    def tone(s, n, spread=.10): return s.col[s.r.integers(len(s.col), size=n)] * np.exp(s.r.normal(0, spread, n))[:, None]
    def ribbons(s, Q, w, cells, rows=11, depth=0, col=None, taper=(.72, 1, .8), roll=.07, curl=.16, beside=None, v=(0, 1), fade=9, mid=False, ends=None, far=0, tilt=.26, root=.80, long=1):
        """Lines -> ribbons. w: (narrowest, widest); beside: where in its tuft each point stands, which turns its light; fade: over how many mm the root comes out of the skin; long: which of them stay when seen from afar (1 all, .5 half...)."""
        n, m = Q.shape[:2]; r = s.r; col = s.tone(n) if col is None else col; w = r.uniform(*w, n); N0 = s.out(Q); T0 = unit(np.gradient(Q, axis=1)); L = np.linalg.norm(np.diff(Q, axis=1), axis=2); cum = np.c_[np.zeros(n), np.cumsum(L, 1)]
        for i in range(n):
            bend = np.linalg.norm(np.gradient(T0[i], axis=0), axis=1) + .32 / m; c = np.r_[0, np.cumsum((bend[1:] + bend[:-1]) / 2)]; x = np.interp(np.linspace(0, c[-1], rows), c, np.arange(m)); g = lambda A: np.stack([np.interp(x, np.arange(m), A[i, :, k]) for k in range(A.shape[2])], 1); P, T, N = g(Q), unit(g(T0)), g(N0); l = np.interp(x, np.arange(m), cum[i]); u = l / l[-1]
            N = unit(N - T * dot(N, T)); B = np.cross(T, N); a = r.normal(0, roll) + (0 if beside is None else tilt * np.interp(x, np.arange(m), beside[i])); N = unit(N + B * np.reshape(a, (-1, 1))); B = np.cross(T, N); hw = (w[i] / 2 * np.interp(u, [0, .3, 1], taper))[:, None]; V = [P - B * hw, P + B * hw]; M = [unit(N - B * curl), unit(N + B * curl)]
            if mid: V.insert(1, P + N * hw * .24); M.insert(1, N)
            s.L.append(dict(P=np.stack(V, 1), N=np.stack(M, 1), T=T, cell=cells[r.integers(len(cells))], v=v[0] + (v[1] - v[0]) * u, u=u, l=l + far, col=col[i], a=np.clip(l / fade, 0, 1) if fade else np.ones(rows), depth=depth + .5 * r.random() + s.k.far(P).mean() * .2, flip=r.random() < .5, root=root, keep=r.random() / max(long, 1e-6), row=rows))
    def sheet(s, Q, reps=9, rows=12, cell='casco', col=None, depth=-20, edge=(1, 1), closed=False, off=.0, shade=.55):
        """Neighbouring lines sewn into one cloth: the short hair and the shade that hide the skin. edge: how many lines the first and the last side take to come out."""
        n, m = Q.shape[:2]; k = np.round(np.linspace(0, m - 1, rows)).astype(int); X = Q[:, k]; N = s.out(X); T = unit(np.gradient(X, axis=1)); c = np.mean(s.col, 0) * shade if col is None else col; L = np.linalg.norm(np.diff(Q, axis=1), axis=2).sum(1); q = np.linspace(0, reps, n); tri = lambda x: .06 + .88 * np.abs(x % 2 - 1); a = np.minimum(ramp(-.5, edge[0], np.arange(n)), ramp(-.5, edge[1], np.arange(n)[::-1])); u = np.linspace(0, 1, rows)
        for i in range(n - 1): s.L.append(dict(P=np.stack([X[i], X[i + 1]], 1), N=np.stack([N[i], N[i + 1]], 1), T=unit(T[i] + T[i + 1]), cell=cell, v=np.linspace(.03, .97, rows), u=u, l=u * L[i], col=c, a=np.stack([a[i] * np.ones(rows), a[i + 1] * np.ones(rows)], 1), depth=depth + i * 1e-4, flip=False, across=(tri(q[i]), tri(q[i + 1])), root=1, keep=0, row=rows))
    # ------------------------------------------------ numbers for the game
    def shade(s, reach=11., k=.05, least=.46):
        """How much light gets to each point through the hair that lies over it."""
        X = np.concatenate([l['P'].mean(1) for l in s.L]); W = np.concatenate([np.full(len(l['P']), np.linalg.norm(l['P'][len(l['P']) // 2, -1] - l['P'][len(l['P']) // 2, 0]) * l['l'][-1] / len(l['P']) if l['cell'][:7] != 'sueltos' else 0) for l in s.L]); N = np.concatenate([l['N'].mean(1) for l in s.L]); t = cKDTree(X); O = np.zeros(len(X))
        for i, b in enumerate(t.query_ball_point(X, reach)): d = X[b] - X[i]; r = np.linalg.norm(d, axis=1) + .6; c = (d @ N[i]) / r; O[i] = (W[b] * np.maximum(0, c - .12) * (1 - r / (reach + 1))).sum() / 100
        A = least + (1 - least) * np.exp(-k * 10 * O); j = 0
        for l in s.L: n = len(l['P']); l['ao'] = gaussian_filter1d(A[j:j + n], 1.0, mode='nearest'); j += n
    def arrays(s, lods=((1, 1), (.42, 2), (.22, 4))):
        """lods: for each level, how many of the ribbons, and of how many rows one."""
        s.shade(); Ls = sorted(s.L, key=lambda l: l['depth']); P, N, T, U, C, o, I = [], [], [], [], [], 0, [[] for _ in lods]
        for l in Ls:
            q = l['P']; n, a = q.shape[:2]; u0, v0, u1, v1 = np.array(CELLS[l['cell']]) / 8; w = u1 - u0
            if l.get('across'): us = [u0 + w * x for x in l['across']]
            else: us = np.linspace(u0 + w * .02, u1 - w * .02, a); us = us[::-1] if l['flip'] else us
            V = v0 + (v1 - v0) * (l['v'] * .994 + .003); g = np.cross(q[:-1, -1] - q[:-1, 0], q[1:].mean(1) - q[:-1].mean(1)); face = (g * l['N'][:-1].mean(1)).sum() >= 0; tint = (l['root'] + (1 - l['root']) * (1 - np.exp(-l['l'] / 30)) + .16 * l['u'] ** 3)[:, None] * l['ao'][:, None]; al = np.broadcast_to(l['a'].reshape(n, -1), (n, a))
            P.append(q.reshape(-1, 3)); N.append(l['N'].reshape(-1, 3)); T.append(np.repeat(l['T'], a, 0)); U.append(np.stack([np.tile(us, n), np.repeat(V, a)], 1)); C.append(np.c_[np.repeat(l['col'] * tint, a, 0), al.reshape(-1)])
            for lv, (keep, step) in enumerate(lods):
                if l['keep'] > keep: continue
                k = np.unique(np.round(np.linspace(0, n - 1, max(3 if n > 3 else 2, int(np.ceil((n - 1) / step)) + 1))).astype(int)); cs = [0, a - 1] if lv else range(a); cs = list(cs)
                for x, y in zip(cs[:-1], cs[1:]): p, r_ = o + k[:-1] * a, o + k[1:] * a; f = np.stack([p + x, p + y, r_ + x, p + y, r_ + y, r_ + x], 1).reshape(-1, 3); I[lv].append(f if face else f[:, ::-1])
            o += n * a
        I = [np.concatenate(i) for i in I]; at = np.r_[0, np.cumsum([len(i) * 3 for i in I])]; s.lods = [[int(at[i]), len(I[i]) * 3, [0, .0034, .0080][i]] for i in range(len(I))]; return dict(pos=np.concatenate(P), nrm=np.concatenate(N), tan=np.concatenate(T), uv=np.concatenate(U), col=np.concatenate(C), idx=np.concatenate(I))
    def hang(s, A, pivots, y0, y1, most=.85, stiff=7, drag=.16):
        """The tips swing from bones round the head: (degrees from the face, how high, how far from the middle, how long, how much)."""
        Z = s.k.eyes[2] - 70; s.swing = [dict(at=[float(np.sin(np.radians(a)) * r), float(y), float(np.cos(np.radians(a)) * r + Z)], len=float(l), parent=-1, lim=lim, stiff=stiff, drag=drag, out=[float(np.sin(np.radians(a))), 0., float(np.cos(np.radians(a)))]) for a, y, r, l, lim in pivots]; t = np.degrees(np.arctan2(A['pos'][:, 0], A['pos'][:, 2] - Z)) % 360; ang = np.array([p[0] % 360 for p in pivots]); o = np.argsort(ang); g = ang[o]; k = np.searchsorted(g, t) % len(g); j = (k - 1) % len(g); f = ramp(0, 1, ((t - g[j]) % 360) / ((g[k] - g[j]) % 360 + 1e-9)); w = ramp(y0, y1, A['pos'][:, 1]) * most
        A['joint'] = np.stack([0 * t, o[j] + 1, o[k] + 1, 0 * t], 1).astype(np.uint8); A['weight'] = np.stack([1 - w, w * (1 - f), w * f, 0 * t], 1).astype(F32)
    def save(s, name, A, **meta):
        d = f'{out}/{name}'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]
        for k in ('pos', 'nrm', 'tan', 'uv', 'col'): A[k].astype(F32).tofile(f'{d}/{k}.bin')
        A['idx'].astype(np.uint32).tofile(f'{d}/idx.bin')
        if 'joint' in A: A['joint'].tofile(f'{d}/joint.bin'); A['weight'].tofile(f'{d}/weight.bin')
        json.dump(dict(morphs=[], haces=1, rostro=1, tris=s.lods[0][1] // 3, points=len(A['pos']), lods=s.lods, swing=s.swing, **s.extra, **meta), open(f'{d}/meta.json', 'w')); print(f'{level} {name}: ' + ' / '.join(str(l[1] // 3) for l in s.lods) + f' triangles, {len(A["pos"])} points, {len(s.L)} ribbons')
    def strap(s, y0, tilt, z0, off=7.0, wide=15, press=4.4, soft=24, n=72):
        """What is worn tight round the head: the hair goes under it. Gives the line it follows (`ring`: place, and outwards times 100)."""
        plane = lambda Q: (Q[..., 1] - y0 - tilt * (Q[..., 2] - z0)) / np.hypot(1, tilt)
        def f(Q, need): d = np.abs(plane(Q)); g = ramp(wide + soft, wide - 3, d); return need * (1 - g) + np.minimum(need, press) * g + 1.2 * np.exp(-((d - wide - 12) / 9) ** 2) * ramp(3, 7, need), g * .8
        s.press = f; a = np.arange(n) / n * 2 * np.pi; Z = s.k.eyes[2] - 70; R = np.full(n, 60.)
        X = lambda R: (lambda x, z: np.stack([x, y0 + tilt * (z - z0), z], 1))(np.sin(a) * R, np.cos(a) * R + Z)
        for _ in range(60): R += np.clip(off - s.k.far(X(R)), -6, 6) * .7
        R = gaussian_filter1d(R, 1.6, mode='wrap'); P = X(R); N = gaussian_filter1d(s.k.out(P), 2.5, axis=0, mode='wrap'); N = unit(N); s.extra['ring'] = [[round(float(x), 2) for x in np.r_[p, q * 100]] for p, q in zip(P, N)]


def who(f): WHO[f.__name__] = f; return f


@who
def espe():
    """A bob she cuts herself, with the kitchen scissors, parted on her right; the long side falls towards the eye. Dark brown, warm where the sun goes through."""
    s = Hair(src, 'espe', [0x4a3123, 0x40291d, 0x573a28, 0x452e22], seed=7, body=.085, rise=.5); r = s.r; k = s.k; ey, ez = k.eyes[1], k.eyes[2]; Z = ez - 70; away = s.parted([(-19, 66, -2), (-20, 84, -17), (-19, 97, -44), (-13, 102, -76), (-6, 97, -106)]); s.strap(ey + 66, .2, Z + 20)
    turn = lambda p: np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - Z)); cut = lambda p: -101 - 7 * ramp(120, 50, turn(p))
    def comb(p, t, l, i):
        d, g = away(p); a = turn(p); sg = np.sign(p[:, 0]); left = sg > 0; down = np.array([0, -1., 0]) + g * np.maximum(0, g[:, 1:2]); w = ramp(ey + 88, ey + 26, p[:, 1])[:, None]; T = d * (1 - w) + down * (w * 1.3 + .12); T[:, 2] -= np.where(left, .22, .62) * ramp(75, 40, a) * ramp(ey + 20, ey + 60, p[:, 1])
        f = ramp(4, 16, k.far(p) - .1 * l) * ramp(ey + 10, ey - 30, p[:, 1]); T = T * (1 - f[:, None]) + np.array([0, -1., 0]) * f[:, None]; low = np.where(left, 47, 56) + 5 * ramp(ey - 10, ey - 70, p[:, 1]); q = np.clip((low - a) / 9, -.0, 1.6) * ramp(ey + 62, ey + 40, p[:, 1]); T += np.c_[np.cos(np.radians(a)) * sg, 0 * a, -np.sin(np.radians(a))] * q[:, None]
        e = ramp(-58, -100, p[:, 1])[:, None]; T += e * (-.42 * g * [1, 0, 1]); return T
    ends = lambda n, s0, s1: (lambda e: lambda p, i: p[:, 1] < cut(p) + e[i])(r.normal(s0, s1, n)); pick = lambda a, b: a if FINE else b
    inside = lambda sd, C, P: (sd > 1.5) * 1.; high = lambda sd, C, P: (sd > 1.5) * np.exp(-cKDTree(s.part).query(P)[0] / 46)
    # the sheet on the skin: round the parting, from the forehead on one side to the forehead on the other
    A = s.part; m = pick(46, 24); sd = np.cross(unit(np.gradient(A, axis=0)), k.out(A)); sd *= np.sign(sd[:, :1].mean()); w = np.linspace(0, len(A) - 1, m).astype(int); fan = np.radians(np.linspace(0, 180, pick(17, 9))[1:-1]); back = unit(np.gradient(A, axis=0)[-1]); e = 1.1; ring = np.r_[A[w] + sd[w] * e, A[-1] + e * (np.cos(fan)[:, None] * sd[-1] + np.sin(fan)[:, None] * back), A[w[::-1]] - sd[w[::-1]] * e]; b, sat, ri = s.body, s.sat, s.rise; s.body, s.rise = .012, .2; Q, mm = s.grow(ring, comb, stop=lambda p, i: k.above(p) < 1); Q, _ = resample(Q, mm, 40); s.sheet(Q, reps=pick(20, 10), rows=pick(14, 9), edge=(2, 2)); s.body, s.rise = b, ri
    def layer(n, want, w, cells, rows, extra, tufts, close, amp, e=(0, 3), depth=0, **o):
        p = k.roots(n, want, r)[0] if want is not None else np.concatenate([A[q] + sd[q] * z * r.uniform(.6, 2.6, n // 2)[:, None] for z in (1, -1) for q in [np.clip(np.linspace(-1, len(A), n // 2) + r.normal(0, .5, n // 2), 0, len(A) - 1).round().astype(int)]]); n = len(p); x = r.uniform(*extra, n); Q, mm = s.grow(p, comb, extra=lambda l, i: x[i], stop=ends(n, *e)); Q, L = resample(Q, mm, 48); Q = s.wave(Q, amp); Q = s.settle(s.tuft(Q, tufts, close) if tufts else Q); b = s.beside if tufts else None; s.ribbons(Q, w, cells, rows=rows, depth=depth, beside=b, **o)
    layer(pick(150, 26), inside, pick((14, 19), (24, 32)), ('denso', 'denso2'), pick(14, 8), (-.5, 1), pick(40, 10), .25, 1.0, depth=0, root=.5)
    layer(pick(170, 24), high, pick((10, 15), (18, 26)), ('denso', 'denso2', 'mechon'), pick(17, 9), (0, 2.5), pick(38, 10), .5, 1.8, depth=2)
    layer(pick(120, 16), high, pick((7, 11), (12, 18)), ('mechon', 'mechon2', 'punta'), pick(17, 9), (1, 4.5), pick(26, 7), .6, 2.4, e=(3, 7), depth=4)
    layer(pick(90, 12), None, pick((9, 14), (15, 20)), ('denso2', 'mechon'), pick(17, 9), (0, 2.5), pick(24, 6), .4, 1.6, e=(0, 4), depth=3)      # those that make the parting
    layer(pick(80, 10), lambda sd, C, P: ((sd > .5) & (sd < 13) & (C[:, 2] > -50)) * 1., pick((6, 10), (12, 16)), ('mechon', 'mechon2', 'ralo', 'punta'), pick(15, 8), (-.5, 2), pick(12, 4), .45, 1.6, e=(-2, 8), depth=1)      # and the edge round the face
    layer(pick(60, 8), high, pick((8, 13), (14, 20)), ('ralo',), pick(16, 8), (2, 6), 0, 0, 3.2, e=(2, 9), depth=6, long=.3)
    layer(pick(46, 6), high, pick((9, 16), (14, 22)), ('sueltos', 'sueltos2'), pick(14, 8), (3, 9), 0, 0, 5, e=(0, 14), depth=8, roll=.4, long=.05)
    # short hairs along the hairline, which never grew long: more at her right temple
    want = lambda sd, C, P: ((sd > -2.5) & (sd < 5) & (C[:, 2] > -66)) * (1 + 1.6 * (C[:, 0] < -30)); p, N, C, q = k.roots(pick(120, 14), want, r); n = len(p); a = r.normal(0, .35, n); L = r.uniform(12, 34, n) * np.where(C[:, 0] < -30, 1.25, 1)
    def baby(p, t, l, i): T = comb(p, t, l, i); g = k.out(p); T = unit(T - g * dot(g, T)); B = np.cross(T, g); return T + B * a[i][:, None] + g * .10
    Q, mm = s.grow(p, baby, length=L, press=False); Q, _ = resample(Q, mm, 16); s.ribbons(Q, pick((5, 9), (9, 14)), ('corto',), rows=pick(5, 4), depth=9, root=.75, fade=2, roll=.25, long=.1)
    A = s.arrays(); s.hang(A, [(40, 20, 74, 100, .30), (95, 20, 84, 105, .32), (150, 20, 88, 110, .32), (210, 20, 88, 110, .32), (265, 20, 84, 105, .32), (320, 20, 74, 100, .30)], 26, -86); s.save('espe.pelo', A)


if __name__ == '__main__':
    src, out, level, names = sys.argv[1:5]; FINE = level == 'densa'
    for n in names.split(',') if names != 'todos' else WHO: WHO[n]()
