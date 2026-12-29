# Heads of hair for the common mesh of heads (tools/rostros).   python cabello.py <heads as numbers: caras/sal> <out> luz|densa name,name...       (the ordinary Python: numpy, scipy)
# As it is on a real head: every lock is born on the scalp, runs where the comb sent it, falls by its own weight, and lies on those that were born below it; so the volume comes by itself. Then neighbours gather in tufts, the scissors cut, and each lock
# becomes a ribbon with a clump of real strands on it (haces.py). Below everything, a dark sheet of short hair on the skin; over everything, single hairs, and short ones along the hairline.
# Millimetres from the centre of the head (js/pelos.js HEAD): x to the person's left, y up, z out of the face. Point i of the mesh is the same place on every head, so hairline and partings are said once, on Espe's: `place` carries them to the others.
import sys, os, json, numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D]
from celdas import HACES as CELLS, RIZOS
F32 = np.float32; FACE = 'jaw aa ee oh uu pp smileL smileR frownL frownR mouthL mouthR press puff sneerL sneerR'.split(); HC = dict(f=[0, 1.615, .012], m=[0, 1.685, .035]); WHO = {}
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t; dot = lambda a, b: (a * b).sum(-1, keepdims=True)
lin = lambda h: (lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255)
# The hairline on Espe's head: turn about a line 70 mm behind the eyes (0 the face, 180 the nape), and how high above the eyes.
LINE = np.array([(0, 57), (20, 57), (34, 54), (48, 41), (57, 23), (67, 8), (74, 3), (78, 2), (81, 4), (84, 7), (88, 9), (94, 11), (107, 4), (112, -20), (118, -46), (125, -61), (150, -72), (180, -76)], float)


class Skull:
    def __init__(s, src, name, h=3.):
        rd = lambda f, t: np.fromfile(f'{src}/{f}.bin', t); J = json.load(open(f'{src}/{name}.json')); s.name = name; s.fem = J['fem']; s.c = np.array(HC['f' if s.fem else 'm']); s.P = (rd(name + '.p', F32).reshape(-1, 3).astype(float) - s.c) * 1000; s.N = unit(rd(name + '.n', F32).reshape(-1, 3).astype(float)); s.uv = rd('comun.uv', F32).reshape(-1, 2).astype(float); T = rd('comun.lod0', np.uint32).reshape(-1, 3).astype(int)
        e = json.load(open(f'{src}/espe.json')); s.C = (rd('espe.p', F32).reshape(-1, 3).astype(float) - np.mean(e['eyes'], 0)) * 1000; s.eyes = (np.mean(J['eyes'], 0) - s.c) * 1000; u, v = s.uv.T; ok = (u < .72) & (v < .72) | (u > .725) & (v < .275); s.F = T[ok[T].all(1)]; s.J = J
        r = np.random.default_rng(1); X = s.P[s.F]; a = np.linalg.norm(np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]), axis=1); k = r.choice(len(a), 240000, p=a / a.sum()); b = r.dirichlet((1, 1, 1), len(k)); s.k, s.b = k, b; g = lambda A: (A[s.F[k]] * b[..., None]).sum(1); q = json.load(open(f'{src}/comun.json')); s.moves = dict(zip(q['names'], rd('comun.d', np.int16).reshape(len(q['names']), -1, 3) * q['step'])); s.S, s.SN, s.SC, s.SU = g(s.P), unit(g(s.N)), g(s.C), g(s.uv); s.tree = cKDTree(s.S); s.treeC = cKDTree(s.SC)
        s.h = h; s.lo = np.array([-186., -240, -230]); n = (np.array([372., 400, 370]) / h).astype(int) + 1; G = np.stack(np.meshgrid(*[np.arange(m) * h for m in n], indexing='ij'), -1).reshape(-1, 3) + s.lo; d, i = s.tree.query(G, k=5, workers=-1); q = ((G[:, None] - s.S[i]) * s.SN[i]).sum(-1).mean(1); s.D = gaussian_filter((np.sign(q) * d[:, 0]).reshape(n), .8); s.G = np.stack(np.gradient(gaussian_filter(s.D, 1.1), h), -1); s.M = np.stack(np.gradient(gaussian_filter(s.D, 4.5), h), -1)
        a = s.turn(s.SC); s.sd = s.SC[:, 1] - np.interp(a, *LINE.T); s.sd[(s.SC[:, 2] > -94) & (s.SC[:, 1] < -6)] = -50      # how far above the hairline each sampled point lies
    def move(s, p, name):
        """How far (mm) an expression takes the skin next to each p."""
        i = s.tree.query(p)[1]; return (s.moves[name][s.F[s.k[i]]] * s.b[i][..., None]).sum(1)
    def turn(s, C): return np.degrees(np.arctan2(np.abs(C[:, 0]), C[:, 2] + 70))
    def at(s, A, p): q = ((p - s.lo) / s.h).T; return map_coordinates(A, q, order=1, mode='nearest')
    def far(s, p): return s.at(s.D, p)
    def out(s, p, soft=False): A = s.M if soft else s.G; return unit(np.stack([s.at(A[..., k], p) for k in range(3)], -1))      # soft: of the head without its ears and hollows, for the light
    def inward(s, p):
        """The way off the hairline, into the hair."""
        if not hasattr(s, 'SG'): s.SG = gaussian_grad(s)
        return s.SG[s.tree.query(p)[1]]
    def above(s, p): return s.sd[s.tree.query(p)[1]]      # how far above the hairline the skin under p is
    def place(s, C): d, i = s.treeC.query(np.asarray(C, float), k=4); w = 1 / (d + .3); return (s.S[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    def roots(s, n, want, r):
        """n places of the scalp, evenly spread. want(sd, C, P): how much each place is wanted."""
        w = np.maximum(0, want(s.sd, s.SC, s.S)) ; i = r.choice(len(w), min((w > 0).sum(), n * 14), p=w / w.sum(), replace=False); p = s.S[i]; W = w[i] / w[i].max(); R = np.sqrt(9e4 / n); keep = []
        for _ in range(30):      # a net that opens until n fit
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


def gaussian_grad(k, h=4.):
    """How the distance to the hairline grows, at every sample of the head."""
    f = lambda p: k.sd[k.tree.query(p, k=6)[1]].mean(1); return np.stack([f(k.S + e) - f(k.S - e) for e in np.eye(3) * h], 1) / (2 * h)


class Hair:
    def __init__(s, src, name, col, seed=3, body=.10, sat=120, rise=1.2, hug=.55, ds=4.):
        """col: colours of the locks. body: how much the hair lifts for each mm it has run, up to `sat`; rise: how much at once at the root; hug: how close it keeps to the head while it lies on it."""
        s.k = Skull(src, name); s.r = np.random.default_rng(seed); s.col = np.array([lin(c) for c in col]); s.body, s.sat, s.rise, s.hug, s.ds = body, sat, rise, hug, ds; s.L = []; s.swing = []; s.morphs = {}; s.extra = {}; s.ears = s.k.place([(78, -26, -78), (-78, -26, -78)]); s.press = None; s.rests = []; s.bulk = lambda p: 0 * p[:, 0]; s.free = -20.; s.part = None; s.n = 0; s.cells = CELLS; s.picture = 1; s.lift = (12, 90)
    # ------------------------------------------------ growing
    def grow(s, p, comb, t0=None, extra=0, stop=None, length=None, K=130, press=True, over=None, dive=30, vol=0):
        """Lines from the places p. comb(p, t, l, i): where it wants to go. extra: lift besides that of its length (number, or f(l, i)). stop(p, i) or length: where the scissors cut. over(p): how far each stands clear of what is worn (0 under it). dive: how many mm it takes to come out of the skin. vol: how much of `bulk` it takes."""
        n = len(p); i = np.arange(n); P = np.empty((n, K, 3)); P[:, 0] = p; m = np.full(n, K); live = np.ones(n, bool); t = comb(p, None, np.zeros(n), i) if t0 is None else t0; t = unit(t); l = np.zeros(n); ds = s.ds if length is None else np.minimum(s.ds, length / 6); ds = np.broadcast_to(ds, n)
        for q in range(1, K):
            T = unit(comb(p, t, l, i)); k = np.clip(ds / 14, 0, .6)[:, None]; t = unit(t * (1 - k) + T * k); l = l + ds; x = p + ds[:, None] * t; f, g = s.k.far(x), s.k.out(x); e = extra(l, i) if callable(extra) else extra; need = -1.2 + (s.rise + 1.4) * ramp(0, dive, l) + s.body * s.sat * (1 - np.exp(-l / s.sat)) + e * ramp(*s.lift, l) + vol * s.bulk(x) * ramp(0, 20, l); hug = s.hug * ramp(s.free, s.free + 40, x[:, 1]) * ramp(-.25, .05, g[:, 1])
            if s.press and press: free = need; need, hold = s.press(x, need); o = over(x) if over else 0; need, hold = mix(need, free + 6 * (o > 0), o), hold * (1 - o); need = s.under(x, need); hug = np.maximum(hug, hold)
            x = x + g * np.where(f < need, need - f, -hug * (f - need) * np.clip(ds / 4, 0, 1))[:, None]; t = unit(x - p); p = np.where(live[:, None], x, p); P[:, q] = p; done = (stop(x, i) if stop else np.zeros(n, bool)) | (l >= length if length is not None else False); m[live & done] = q + 1; live &= ~done
            if not live.any(): break
        return P, np.maximum(m, 3)
    def parted(s, C, wander=1.9):
        """A comb for hair that falls to both sides of a line C (places on Espe's head): away from it, then down."""
        A = s.k.place(C); w = np.linspace(0, len(A) - 1, 60); A = np.stack([gaussian_filter1d(np.interp(w, np.arange(len(A)), A[:, k]), 3, mode='nearest') for k in range(3)], 1); u = np.linspace(0, 1, 60); B = np.cross(unit(np.gradient(A, axis=0)), s.k.out(A)); A = A + B * (wander * (.55 * np.sin(u * 9.5 + .6) + .3 * np.sin(u * 23 + 2) + .15 * np.sin(u * 41)))[:, None]; A = A - s.k.out(A) * s.k.far(A)[:, None]; s.part = A; T = cKDTree(A)
        def away(p): d = p - A[T.query(p)[1]]; g = s.k.out(p); return unit(d - g * dot(g, d)), g
        return away
    # ------------------------------------------------ after growing
    def tuft(s, Q, centres, close=.5, start=.15, spread=26, keep=2.0, r=None):
        """Neighbours gather: each line leans to that of its tuft, more towards the tips. Gives the lines, and how far beside its tuft's middle each point stands (-1..1)."""
        r = r or s.r; n, m = Q.shape[:2]; c = r.choice(n, min(centres, n), replace=False); X = Q[:, [int(m * .35), int(m * .7), m - 1]].reshape(n, -1) / np.sqrt(3); d, j = cKDTree(X[c]).query(X); j = c[j]; u = np.linspace(0, 1, m); k = close * ramp(start, .95, u)[None, :, None] * np.exp(-(d / spread) ** 2)[:, None, None]; off = Q[j] - Q; l = np.linalg.norm(off, axis=-1, keepdims=True); O = Q + off * k * np.clip((l - keep) / np.maximum(l, 1e-6), 0, 1); T = unit(np.gradient(O, axis=1)); B = np.cross(T, s.out(O)); s.beside = np.clip(-dot(O[j] - O, B)[..., 0] / 7, -1, 1) * np.exp(-(d / spread) ** 2)[:, None]; return O
    def settle(s, Q, soon=.09):
        """After all that pulling: back over the skin, and under what is worn."""
        q = Q.reshape(-1, 3); f, g = s.k.far(q), s.k.out(q); u = np.tile(np.linspace(0, 1, Q.shape[1]), len(Q)); least = -1.2 + 1.8 * ramp(0, soon, u); d = np.maximum(0, least - f)
        if s.press: need, hold = s.press(q, f); d = d + (need - f) * (hold > 0) * (need < f)
        if s.rests: h = f + d; d = d + s.under(q, h) - h
        return (q + g * d[:, None]).reshape(Q.shape)
    def rest(s, a, b, lift, r=8., soft=9.):
        """Something lies on the hair from a to b: under it no lock stands higher than lift."""
        s.rests.append((np.array(a, float), np.array(b, float), lift, r, soft))
    def under(s, p, need):
        for a, b, lift, r, soft in s.rests: d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); q = (p - a - t[:, None] * d); q[:, 0] *= .35; k = ramp(r + soft, r, np.linalg.norm(q, axis=1)) * (p[:, 0] * a[0] > 0); need = need * (1 - k) + np.minimum(need, lift) * k
        return need
    def round_ears(s, p, low, axes, k=3.):
        """A push that keeps hair off the ears. low: for left and right, how much of the ear's height is covered from above (mm); axes: half length and half height of what stays bare."""
        e = s.ears[(p[:, 0] < 0) * 1]; c = e[:, 1] - np.where(p[:, 0] > 0, *low); a, b = axes; z, y = (p[:, 2] - e[:, 2]) / a, (p[:, 1] - c) / b; q = np.hypot(z, y) + 1e-6; w = np.clip((1.3 - q) * 4, 0, 1) * k * (np.abs(p[:, 0]) > 45); return np.stack([0 * z, y / q * w, z / q * w], 1)
    def out(s, Q):
        """Outwards at each point: the head's own, and level where the hair hangs free."""
        q = Q.reshape(-1, 3); g = s.k.out(q, True); z = s.k.eyes[2] - 70; h = unit(np.c_[q[:, 0], np.full(len(q), 6.), q[:, 2] - z]); w = (ramp(s.free + 25, s.free - 45, q[:, 1]) * ramp(2, 9, s.k.far(q)))[:, None]; return unit(g * (1 - w) + h * w).reshape(Q.shape)
    def wave(s, Q, amp, long=60, own=.35):
        """Locks are never straight: a slow swing that neighbours share, and a little of each one's own."""
        L = np.linalg.norm(np.diff(Q, axis=1), axis=2).sum(1); u = np.linspace(0, 1, Q.shape[1]); T = unit(np.gradient(Q, axis=1)); B = np.cross(T, s.out(Q)); p = Q[:, :1] / 34; ph = 2.1 * np.sin(p[..., 0] * 1.7 + p[..., 2]) + 1.9 * np.sin(p[..., 2] * 1.3 - p[..., 1]); l = u * L[:, None]; r = s.r; a = r.normal(0, 1, (len(Q), 1)); b = r.uniform(0, 6.3, (len(Q), 1)); w = np.sin(l / long * 6.28 + ph) + own * a * np.sin(l / long * 9 + b); return Q + B * (amp * w * ramp(8, 60, l))[..., None]
    # ------------------------------------------------ ribbons
    def tone(s, n, spread=None): spread = spread or (.06 if FINE else .03); return mix(s.col.mean(0), s.col[s.r.integers(len(s.col), size=n)], .7 if FINE else .35) * np.exp(s.r.normal(0, spread, n))[:, None]
    def ribbons(s, Q, w, cells, rows=11, depth=0, col=None, taper=(.72, 1, .8), roll=.07, curl=.16, beside=None, v=(0, 1), fade=9, mid=False, ends=None, far=0, tilt=.26, turn=0, root=.80, long=1, loose=False, face=False, cana=None, wear=None, coil=None):
        """Lines -> ribbons. w: (narrowest, widest); beside: where in its tuft each point stands, which turns its light; fade: over how many mm the root comes out of the skin; long: which of them stay when seen from afar (1 all, .5 half...); cana: share of white hairs, at the root and at the tip of each; wear: (from where, how much is left at the tip): the hairs of a lock end one by one; coil: width of a cell of the picture of curls in eighths: each lock takes as many turns as its length needs."""
        n, m = Q.shape[:2]; r = s.r; col = s.tone(n) if col is None else col; w = r.uniform(*w, n); N0 = s.out(Q); T0 = unit(np.gradient(Q, axis=1)); L = np.linalg.norm(np.diff(Q, axis=1), axis=2); cum = np.c_[np.zeros(n), np.cumsum(L, 1)]
        for i in range(n):
            bend = np.linalg.norm(np.gradient(T0[i], axis=0), axis=1) + .32 / m; c = np.r_[0, np.cumsum((bend[1:] + bend[:-1]) / 2)]; x = np.interp(np.linspace(0, c[-1], rows), c, np.arange(m)); g = lambda A: np.stack([np.interp(x, np.arange(m), A[i, :, k]) for k in range(A.shape[2])], 1); P, T, N = g(Q), unit(g(T0)), g(N0); l = np.interp(x, np.arange(m), cum[i]); u = l / l[-1]
            v_ = v if coil is None else (1 - min(1, l[-1] * coil / (8 * w[i] * .94)), 1)
            for _ in range(3):      # a straight piece between two rows cuts through a round head: its ends go out until it clears the skin
                e = np.maximum(0, (.4 if FINE else 1.) - s.k.far((P[1:] + P[:-1]) / 2)) * (l[1:] > 6); e = np.maximum(np.r_[e, 0], np.r_[0, e]); e[0] = 0; P = P + s.out(P) * e[:, None]
            N = unit(N - T * dot(N, T)); B = np.cross(T, N); a = turn + r.normal(0, roll) + (0 if beside is None else tilt * np.interp(x, np.arange(m), beside[i])); N = unit(N + B * np.reshape(a, (-1, 1))); B = np.cross(T, N); hw = (w[i] / 2 * np.interp(u, [0, .3, 1], taper))[:, None]; V = [P - B * hw, P + B * hw]; M = [unit(N - B * curl), unit(N + B * curl)]
            if mid: V.insert(1, P + N * hw * .24); M.insert(1, N)
            s.L.append(dict(P=np.stack(V, 1), N=np.stack(M, 1), T=T, cell=cells[r.integers(len(cells))], v=v_[0] + (v_[1] - v_[0]) * u, u=u, l=l + far, col=col[i], a=(np.clip(l / fade, 0, 1) if fade else np.ones(rows)) * (1 if wear is None else mix(1, wear[1], np.clip((u - wear[0]) / (1 - wear[0]), 0, 1))), depth=depth + .5 * r.random() + s.k.far(P).mean() * .2, flip=r.random() < .5 and coil is None, root=root if np.isscalar(root) else root[i], keep=r.random() / max(long, 1e-6), row=rows, loose=loose, born=Q[i, 0] if face else None, cana=None if cana is None else np.clip(mix(cana[0][i], cana[1][i], u), 0, 1)))
    def spirals(s, Q, w, radius, pitch, col=None, cell='cinta', depth=9, per=6.5, long=.3, tight=.75, soft=.45, root=.7, dark=.5):
        """Curls that are wound in space: each line of Q is the axis of one. radius, pitch, w: from, to, in mm; per: pieces in one turn; tight: how much of the radius is left at the tip; soft: how much of the light is that of the whole head; dark: light left on the half of the turn that looks inwards."""
        n, m = Q.shape[:2]; r = s.r; col = s.tone(n) if col is None else col; L = np.linalg.norm(np.diff(Q, axis=1), axis=2); cum = np.c_[np.zeros(n), np.cumsum(L, 1)]
        for i in range(n):
            R, h, wi, tot = r.uniform(*radius), r.uniform(*pitch), r.uniform(*w), cum[i, -1]; rows = max(4, int(round(tot / h * per)) + 1); l = np.linspace(0, tot, rows); x = np.interp(l, cum[i], np.arange(m)); g = lambda A: np.stack([np.interp(x, np.arange(m), A[:, k]) for k in range(3)], 1); X = g(Q[i]); T = unit(np.gradient(X, axis=0)); O = s.out(X); N = unit(O - T * dot(O, T)); B = np.cross(T, N); u = l / tot; hand = r.choice([-1, 1]); f = hand * (6.283 * l / h + .5 * np.sin(u * r.uniform(4, 8) + r.random() * 6.3)) + r.random() * 6.283; Rr = R * np.interp(u, [0, min(.5, 8 / tot), .7, 1], [.15, 1, 1, tight]) * (1 + .12 * np.sin(u * 9 + r.random() * 6.3)); C, S = np.cos(f)[:, None], np.sin(f)[:, None]; W = N * C + B * S; P = X + W * Rr[:, None]; t = unit(np.gradient(P, axis=0)); lay = unit(np.cross(W, t)); hw = (wi / 2 * np.interp(u, [0, .15, .8, 1], [.7, 1, .9, .45]))[:, None]; n0 = unit(mix(W, O, soft)); lit = mix(dark, 1, .5 + .5 * C[:, 0]); e = np.maximum(0, .6 - s.k.far(P))[:, None]; P = P + O * e
            s.L.append(dict(P=np.stack([P - lay * hw, P + lay * hw], 1), N=np.stack([unit(n0 - lay * .3), unit(n0 + lay * .3)], 1), T=t, cell=cell, v=u * r.uniform(.8, 1), u=u, l=l, col=col[i], a=np.clip(l / 3, 0, 1), depth=depth + .5 * r.random(), flip=r.random() < .5, root=root, keep=r.random() / max(long, 1e-6), row=rows, lit=lit))
    def plait(s, C, out_, r, turns, chain, cell='denso', per=9, k=5, depth=8, wide=.62, thick=.36):
        """Three strands that cross. C: its axis, many points; out_: which way it looks at each; r: half its width at each; chain: first and last of the bones it hangs from, spread evenly along it."""
        m = len(C); t = np.linspace(0, 1, m); g = lambda A, x: np.stack([np.interp(x, t, A[:, c]) for c in range(3)], -1); L = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); T0 = unit(np.gradient(C, axis=0)); S0 = np.cross(T0, out_); N = chain[1] - chain[0] + 1
        for q in range(3):
            cuts = np.r_[0, (np.arange(-1, turns + 2) + .375 - q / 3) / turns, 1]; cuts = np.unique(cuts[(cuts >= 0) & (cuts <= 1)]); c = s.tone(1, .03)[0]      # each piece ends where the strand is under the other two
            for a, b in zip(cuts[:-1], cuts[1:]):
                n = max(3, int(round((b - a) * turns * per)) + 1); u = np.linspace(a, b, n); f = 2 * np.pi * (turns * u + q / 3); R = np.interp(u, t, r); X = lambda u, f, R: g(C, u) + g(S0, u) * (R * wide * np.sin(f))[:, None] + g(out_, u) * (R * thick * np.sin(2 * f))[:, None]; e = 1e-3; Tn = unit(X(u + e, f + 2 * np.pi * turns * e, R) - X(u - e, f - 2 * np.pi * turns * e, R)); P = X(u, f, R); O = g(out_, u); F = unit(O - Tn * dot(O, Tn)); B = np.cross(Tn, F); w = np.linspace(-1, 1, k) * np.pi * .60; V = np.stack([P + B * (np.sin(x) * R * .52)[:, None] + F * (np.cos(x) * R * .46)[:, None] for x in w], 1); M = np.stack([unit(B * np.sin(x) + F * np.cos(x)) for x in w], 1); hi = np.stack([thick * np.sin(2 * f) + .46 * np.cos(x) for x in w], 1)
                s.L.append(dict(P=V, N=M, T=Tn, cell=cell, v=np.linspace(.10, .88, n), u=u * 0, l=np.full(n, 99.), col=c, a=np.ones(n), depth=depth, flip=False, root=1, keep=0, row=n, loose=True, across=tuple(np.linspace(.04, .96, k)), lat=np.clip(.32 + .72 * (hi + .25) / .95, .2, 1.05), bone=chain[0] + u * N, chain=chain))
    def tail(s, P0, way, n, w, length, spread, bone, chain, cells=('punta', 'mechon'), rows=5, depth=9):
        """The brush of loose ends under a tie."""
        r = s.r; v = np.linspace(0, 1, rows); W = unit(np.asarray(way, float)); A = unit(np.cross(W, [0, 0, 1.])); B = np.cross(W, A)
        for _ in range(n): a = r.random() * 6.283; R = A * np.cos(a) + B * np.sin(a); L = r.uniform(*length); q = r.uniform(.4, 1) * spread; P = P0 + W * (v * L)[:, None] + R * (3 + q * np.sin(v * 2.6) ** 1.0)[:, None]; T = unit(np.gradient(P, axis=0)); N = unit(np.tile(R, (rows, 1)) - T * dot(np.tile(R, (rows, 1)), T)); S = np.cross(T, N); h = r.uniform(*w) / 2 * np.interp(v, [0, .4, 1], [.7, 1, .8]); s.L.append(dict(P=np.stack([P - S * h[:, None], P + S * h[:, None]], 1), N=np.stack([unit(N - S * .5), unit(N + S * .5)], 1), T=T, cell=cells[r.integers(len(cells))], v=.35 + .64 * v, u=v, l=v * L, col=s.tone(1)[0], a=np.ones(rows), depth=depth + r.random(), flip=r.random() < .5, root=.7, keep=r.random(), row=rows, loose=True, bone=np.full(rows, float(bone)), chain=chain))
    def sheet(s, Q, reps=9, rows=12, cell='casco', col=None, depth=-20, edge=(1, 1), closed=False, off=.0, shade=.55, cana=None, wear=None, tile=0):
        """Neighbouring lines sewn into one cloth: the short hair and the shade that hide the skin. edge: how many lines the first and the last side take to come out."""
        n, m = Q.shape[:2]; k = np.round(np.linspace(0, m - 1, rows)).astype(int); X = Q[:, k]; N = s.out(X); T = unit(np.gradient(X, axis=1)); c = np.mean(s.col, 0) * shade if col is None else col; L = np.linalg.norm(np.diff(Q, axis=1), axis=2).sum(1); q = np.linspace(0, reps, n); tri = lambda x: .06 + .88 * np.abs(x % 2 - 1); a = np.minimum(ramp(-.5, edge[0], np.arange(n)), ramp(-.5, edge[1], np.arange(n)[::-1])); u = np.linspace(0, 1, rows)
        if tile:      # a picture that goes on where it ends: each repeat is a piece of its own
            for i in range(n - 1):
                nv = max(1, int(round((L[i] + L[i + 1]) / 2 / tile))); se = max(1, int(np.ceil((rows - 1) / nv))); ph = s.r.uniform(.2, .8)      # the seams of two neighbours are never at one height
                for q_ in range(nv + 1): v0_, v1_ = max(0, q_ - ph) / nv, min(nv, q_ + 1 - ph) / nv; se_ = se if 0 < q_ < nv else max(1, (se + 1) // 2); w_ = np.linspace(v0_, v1_, se_ + 1); v_ = w_ * nv + ph - q_; x_ = w_ * (m - 1); g = lambda A: np.stack([np.interp(x_, np.arange(m), A[:, c]) for c in range(3)], 1); E = [g(Q[i]), g(Q[i + 1])]; No = [s.out(e) for e in E]; f_ = 1 if wear is None else mix(1, wear[1], np.clip((w_ - wear[0]) / (1 - wear[0]), 0, 1)); s.L.append(dict(P=np.stack(E, 1), N=np.stack(No, 1), T=unit(np.gradient(E[0] + E[1], axis=0)), cell=cell, v=.012 + .976 * v_, u=w_, l=w_ * L[i], col=c, a=np.outer(np.ones(se_ + 1) * f_, [a[i], a[i + 1]]), cana=None if cana is None else np.full(se_ + 1, cana[i]), depth=depth + i * 1e-4, flip=False, across=(tri(q[i]), tri(q[i + 1])), root=1, keep=0, row=se_ + 1))
            return
        for i in range(n - 1): s.L.append(dict(P=np.stack([X[i], X[i + 1]], 1), N=np.stack([N[i], N[i + 1]], 1), T=unit(T[i] + T[i + 1]), cell=cell, v=np.linspace(.03, .97, rows), u=u, l=u * L[i], col=c, a=np.stack([a[i] * np.ones(rows), a[i + 1] * np.ones(rows)], 1) * (1 if wear is None else mix(1, wear[1], np.clip((u - wear[0]) / (1 - wear[0]), 0, 1))[:, None]), cana=None if cana is None else np.full(rows, cana[i]), depth=depth + i * 1e-4, flip=False, across=(tri(q[i]), tri(q[i + 1])), root=1, keep=0, row=rows))
    # ------------------------------------------------ numbers for the game
    def shade(s, reach=11., k=.05, least=None):
        """How much light gets to each point through the hair that lies over it."""
        least = least or (.58 if FINE else .8); X = np.concatenate([l['P'].mean(1) for l in s.L]); W = np.concatenate([np.full(len(l['P']), np.linalg.norm(l['P'][len(l['P']) // 2, -1] - l['P'][len(l['P']) // 2, 0]) * l['l'][-1] / len(l['P']) if l['cell'][:7] != 'sueltos' else 0) for l in s.L]); N = np.concatenate([l['N'].mean(1) for l in s.L]); t = cKDTree(X); O = np.zeros(len(X))
        for i, b in enumerate(t.query_ball_point(X, reach)): d = X[b] - X[i]; r = np.linalg.norm(d, axis=1) + .6; c = (d @ N[i]) / r; O[i] = (W[b] * np.maximum(0, c - .12) * (1 - r / (reach + 1))).sum() / 100
        A = least + (1 - least) * np.exp(-k * 10 * O); A = mix(A, np.array([A[b].mean() for b in t.query_ball_point(X, 12)]), .5 if FINE else .85); j = 0      # neighbours share it: no lock stands out as a dark patch
        for l in s.L: n = len(l['P']); l['ao'] = gaussian_filter1d(A[j:j + n], 1.0, mode='nearest') * l.get('lit', 1); j += n
    def arrays(s, lods=((1, 1), (.42, 2), (.22, 4))):
        """lods: for each level, how many of the ribbons, and of how many rows one."""
        s.shade(); Ls = sorted(s.L, key=lambda l: l['depth']); P, N, T, U, C, o, I = [], [], [], [], [], 0, [[] for _ in lods]
        for l in Ls:
            q = l['P']; n, a = q.shape[:2]; u0, v0, u1, v1 = np.array(s.cells[l['cell']]) / 8; w = u1 - u0
            if l.get('across'): us = [u0 + w * x for x in l['across']]
            else: us = np.linspace(u0 + w * .02, u1 - w * .02, a); us = us[::-1] if l['flip'] else us
            V = v0 + (v1 - v0) * (l['v'] * .994 + .003); g = np.cross(q[:-1, -1] - q[:-1, 0], q[1:].mean(1) - q[:-1].mean(1)); face = (g * l['N'][:-1].mean(1)).sum() >= 0; tint = (l['root'] + (1 - l['root']) * (1 - np.exp(-l['l'] / 30)) + .16 * l['u'] ** 3)[:, None] * l['ao'][:, None]; al = np.broadcast_to(l['a'].reshape(n, -1), (n, a))
            P.append(q.reshape(-1, 3)); N.append(l['N'].reshape(-1, 3)); T.append(np.repeat(l['T'], a, 0)); U.append(np.stack([np.tile(us, n), np.repeat(V, a)], 1)); C.append(np.c_[np.repeat(l['col'] * tint, a, 0) * (np.reshape(l['lat'], (-1, 1)) if 'lat' in l else 1), al.reshape(-1)])
            for lv, (keep, step) in enumerate(lods):
                if l['keep'] > keep: continue
                k = np.unique(np.round(np.linspace(0, n - 1, max(3 if n > 3 else 2, int(np.ceil((n - 1) / step)) + 1))).astype(int)); cs = [0, a - 1] if lv else range(a); cs = list(cs)
                for x, y in zip(cs[:-1], cs[1:]): p, r_ = o + k[:-1] * a, o + k[1:] * a; f = np.stack([p + x, p + y, r_ + x, p + y, r_ + y, r_ + x], 1).reshape(-1, 3); I[lv].append(f if face else f[:, ::-1])
            o += n * a
        if any(l.get('born') is not None for l in Ls):      # what grows on the face goes where the skin at its root goes
            c = [l['P'].shape[0] * l['P'].shape[1] for l in Ls]; B = np.repeat([l['born'] if l.get('born') is not None else np.zeros(3) for l in Ls], c, 0); on = np.repeat([l.get('born') is not None for l in Ls], c); s.morphs = {n: s.k.move(B, n) * on[:, None] for n in FACE}
        s.cana = np.concatenate([np.repeat(l['cana'] if l.get('cana') is not None else np.zeros(len(l['P'])), l['P'].shape[1]) for l in Ls]) if any(l.get('cana') is not None for l in Ls) else None; J = {}
        if any('bone' in l for l in Ls):      # what hangs from a chain of bones: where on it each row is, and how much it follows
            c = [l['P'].shape[1] for l in Ls]; b = np.concatenate([np.repeat(l.get('bone', np.zeros(len(l['P']))), a) for l, a in zip(Ls, c)]); f = np.concatenate([np.repeat(l.get('follow', np.ones(len(l['P'])) * ('bone' in l)), a) for l, a in zip(Ls, c)]); lo = np.concatenate([np.full(len(l['P']) * a, l.get('chain', (0, 0))[0]) for l, a in zip(Ls, c)]); hi = np.concatenate([np.full(len(l['P']) * a, l.get('chain', (0, 0))[1]) for l, a in zip(Ls, c)]); i = np.clip(np.floor(b), lo, hi); q = b - i; w0 = .5 * ramp(.25, 0, q) * (i > lo); w2 = .5 * ramp(.75, 1, q) * (i < hi)
            J = dict(joint=np.stack([0 * i, np.where(i > lo, i, i + 1), i + 1, np.minimum(i + 1, hi) + 1], 1).astype(np.uint8), weight=np.stack([1 - f, f * w0, f * (1 - w0 - w2), f * w2], 1).astype(F32))
        I = [np.concatenate(i) for i in I]; at = np.r_[0, np.cumsum([len(i) * 3 for i in I])]; s.lods = [[int(at[i]), len(I[i]) * 3, [0, .0034, .0080][i]] for i in range(len(I))]; return dict(pos=np.concatenate(P), nrm=np.concatenate(N), tan=np.concatenate(T), uv=np.concatenate(U), col=np.concatenate(C), idx=np.concatenate(I), **J)
    def hang(s, A, pivots, y0, y1, most=.85, stiff=7, drag=.16):
        """The tips swing from bones round the head: (degrees from the face, how high, how far from the middle, how long, how much)."""
        Z = s.k.eyes[2] - 70; s.swing = [dict(at=[float(np.sin(np.radians(a)) * r), float(y), float(np.cos(np.radians(a)) * r + Z)], len=float(l), parent=-1, lim=lim, stiff=stiff, drag=drag, out=[float(np.sin(np.radians(a))), 0., float(np.cos(np.radians(a)))]) for a, y, r, l, lim in pivots]; t = np.degrees(np.arctan2(A['pos'][:, 0], A['pos'][:, 2] - Z)) % 360; ang = np.array([p[0] % 360 for p in pivots]); o = np.argsort(ang); g = ang[o]; k = np.searchsorted(g, t) % len(g); j = (k - 1) % len(g); f = ramp(0, 1, ((t - g[j]) % 360) / ((g[k] - g[j]) % 360 + 1e-9)); w = ramp(y0, y1, A['pos'][:, 1]) * most
        A['joint'] = np.stack([0 * t, o[j] + 1, o[k] + 1, 0 * t], 1).astype(np.uint8); A['weight'] = np.stack([1 - w, w * (1 - f), w * f, 0 * t], 1).astype(F32)
    def save(s, name, A, **meta):
        d = f'{out}/{name}'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]
        for k in ('pos', 'nrm', 'tan', 'uv', 'col'): A[k].astype(F32).tofile(f'{d}/{k}.bin')
        A['idx'].astype(np.uint32).tofile(f'{d}/idx.bin'); s.cana is not None and s.cana.astype(F32).tofile(f'{d}/cana.bin')
        if 'joint' in A: A['joint'].tofile(f'{d}/joint.bin'); A['weight'].tofile(f'{d}/weight.bin')
        if hasattr(s, 'skinpic'): s.skinpic[0].tofile(f'{d}/piel.bin'); json.dump(s.skinpic[1], open(f'{d}/piel.json', 'w'))
        [v.astype(F32).tofile(f'{d}/m_{n}.bin') for n, v in s.morphs.items()]; json.dump(dict(morphs=list(s.morphs), haces=s.picture, rostro=1, tris=s.lods[0][1] // 3, points=len(A['pos']), lods=s.lods, swing=s.swing, **s.extra, **meta), open(f'{d}/meta.json', 'w')); print(f'{level} {name}: ' + ' / '.join(str(l[1] // 3) for l in s.lods) + f' triangles, {len(A["pos"])} points, {len(s.L)} ribbons')
    def paint(s, size=512, cover=.85, reach=22, strength=.75, soft=(-7, 5), bare=(.35, .2, .13), line=(1.0, .8), full=.68, stubble=None, tint=None):
        """The skin under it, over the whole picture of the head: red, hairs that come out of it; green, how much light the hair above lets through; blue, the skin of the parting, line: half width in mm where it begins, and how much."""
        # on the picture the inside of the mouth lies between two pieces of the scalp: its edge takes their colour, or the skull opens along that seam
        k = s.k; g = (np.arange(size) + .5) / size; V, U = np.meshgrid(g, g, indexing='ij'); X = np.c_[U.ravel(), V.ravel()]; d, i = cKDTree(k.SU).query(X); mo = (k.SU[:, 0] > .72) & (np.abs(k.SC[:, 0]) < 32) & (k.SC[:, 1] < -50) & (k.SC[:, 2] > -85) & (k.sd < -40); e = np.flatnonzero(~mo); q, j = cKDTree(k.SU[e]).query(X); m = mo[i] & (q < 8 / size); i[m] = e[j[m]]; n = 8400; r = np.random.default_rng(5); j = r.choice(len(k.S), n, replace=False); P, N = k.S[j], k.SN[j]; B = [l for l in s.L if l['depth'] > -10 and l['cell'][:7] != 'sueltos' and not l.get('loose')]; X = np.concatenate([l['P'].mean(1) for l in B]); W = np.concatenate([np.full(len(l['P']), np.linalg.norm(l['P'][len(l['P']) // 2, -1] - l['P'][len(l['P']) // 2, 0]) * l['l'][-1] / len(l['P'])) for l in B]); O = np.zeros(n)
        for a, b in enumerate(cKDTree(X).query_ball_point(P + N, reach)):
            if b: q = X[b] - P[a] - N[a]; e = np.linalg.norm(q, axis=1) + .5; O[a] = (W[b] * np.maximum(0, (q @ N[a]) / e) / (e ** 2 + W[b] / np.pi) * (1 - e / (reach + 1))).sum() / np.pi
        dd, jj = cKDTree(P).query(k.S, k=6); w = 1 / (dd + 1); G = 1 - strength * (1 - np.exp(-1.2 * (O[jj] * w).sum(1) / w.sum(1))); q = k.S; no = np.sin(q[:, 0] * .9) * np.sin(q[:, 1] * .8 + 1) + np.sin(q[:, 2] * .7 + q[:, 0] * .4); C = cover * ramp(*soft, k.sd + 1.6 * no); C[k.sd < -30] = 0; C = C if stubble is None else np.maximum(C, stubble); Z = 0 * C
        if s.part is not None: e, j = cKDTree(s.part).query(k.S); t = j / (len(s.part) - 1); Z = line[1] * np.exp(-(e / (line[0] * mix(1, .55, t))) ** 2) * ramp(1, .78, t) * (.8 + .2 * no / 2) * ramp(-1, 3, k.sd)
        im = np.stack([C[i], G[i], Z[i]], -1).reshape(size, size, 3); im = np.stack([gaussian_filter(im[..., c], .7) for c in range(3)], -1); s.skinpic = (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), dict(box=[0, 0, 1, 1], size=size, col=[float(x) for x in (s.col.mean(0) if tint is None else tint) * (.36 if full < .7 else .62)], bare=bare, full=full)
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
    """A bob she cuts herself, with the kitchen scissors, parted on her right. The long side is combed back and tucked behind the ear where she keeps the pencil; on the other a lock has got loose. Flat under the band of the lamp. Dark brown, warm where the sun goes through."""
    s = Hair(src, 'espe', [0x382920, 0x30231d, 0x423127, 0x35271f], seed=7, body=.075, rise=.5); r = s.r; k = s.k; ey, ez = k.eyes[1], k.eyes[2]; Z = ez - 70; away = s.parted([(-17, 47, 6), (-18, 57, 3), (-19, 68, -4), (-20, 84, -17), (-19, 97, -44), (-13, 102, -76), (-6, 97, -106)]); A = s.part; T0 = cKDTree(A); pick = lambda a, b: a if FINE else b
    s.strap(ey + 57, .1, 38, off=6.5, wide=13, press=4.8, soft=13); s.bulk = lambda p: 7 * ramp(ey + 66, ey + 88, p[:, 1]) + 5 * ramp(ey + 40, ey + 20, p[:, 1]) * ramp(95, 125, turn(p)) + 2.5 * ramp(ey + 44, ey + 30, p[:, 1]) * (p[:, 0] < -40); y0 = ey + 1.5; side = [max((q for q in k.S[(np.abs(k.S[:, 1] - y0) < 8) & (k.S[:, 2] > u) & (k.S[:, 2] < v)]), key=lambda q: q[0]) for u, v in ((-110, -92), (-16, 2))]; s.rest([side[0][0], y0 - 5, side[0][2] - 8], [side[1][0], y0 + 5, side[1][2]], pick(4.5, 1.5), pick(8, 24), pick(9, 14)); turn = lambda p: np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - Z)); cut = lambda p: -103 - 5 * ramp(140, 80, turn(p)); tang = lambda g, v: v - g * dot(g, v); E = s.ears
    def combed(own, lead=None):      # own: a number 0..1 of each lock, where it goes behind the ear; lead: which way it leaves the parting
        def comb(p, t, l, i):
            d, g = away(p); q = ramp(11, 5, l)[:, None] if lead is not None else 0; d = unit(tang(g, d * (1 - q) + lead[i] * q)) if lead is not None else d; sg = np.sign(p[:, 0]); left = sg > 0; e = E[(p[:, 0] < 0) * 1]; o = own[i]; down = np.array([0, -1., 0]) + g * np.maximum(0, g[:, 1:2]); a = turn(p); far = T0.query(p)[0]
            w = ramp(ey + 88, ey + 30, p[:, 1])[:, None]; T = d * (1 - w) + down * (w * 1.3 + .12)                                     # behind: down from the parting
            goal = np.stack([e[:, 0] * .86, e[:, 1] + np.where(left, 29, 21) + 26 * o, e[:, 2] - 20 - 16 * o], 1); q = ramp(-6, 14, p[:, 2] - goal[:, 2])[:, None]; F = unit(tang(g, goal - p)); m = ramp(8, 52, far)[:, None]; F = unit(d * (1 - m) * [1, 1, .6] + F * m + [0, 0, -.35] * (1 - m)); T = mix(T, F, q)      # in front: back, over the ear, to where it is tucked
            u = np.clip((2.5 - k.above(p)) / 5, 0, 1.4 + 2 * ramp(60, 45, a)) * ramp(84, 70, a) * ramp(ey + 5, ey + 25, p[:, 1]); T = T + u[:, None] * tang(g, np.array([0, 1., -.5])); T = T + s.round_ears(p, (0, 13), (19, 31))
            b = ramp(ez - 60, ez - 84, p[:, 2]) * ramp(ey + 6, ey - 26, p[:, 1]) * ramp(20, 62, np.abs(p[:, 0])); T = T + np.stack([sg * b * (.46 - .95 * ramp(-52, -98, p[:, 1])), 0 * b, .10 * b], 1); b = (ramp(-66, -100, p[:, 1]) * ramp(ez - 60, ez - 84, p[:, 2]))[:, None]; return T + b * (-.30 * g * [.3, 0, 1])
        return comb
    ends = lambda n, s0, s1: (lambda e: lambda p, i: p[:, 1] < cut(p) + e[i])(np.maximum(r.normal(s0, s1, n), -5)); ear = lambda C: (np.abs(C[:, 0]) > 50) & (C[:, 2] > -88) & (C[:, 1] < 7); inside = lambda sd, C, P: ((sd > 1.5) & ~ear(C)) * 1.; high = lambda sd, C, P: inside(sd, C, P) * np.exp(-T0.query(P)[0] / 46); near = lambda sd, C, P: inside(sd, C, P) * np.exp(-T0.query(P)[0] / 16)
    # the sheet on the skin: round the parting, from the forehead on one side to the forehead on the other
    m = pick(46, 24); sd = np.cross(unit(np.gradient(A, axis=0)), k.out(A)); sd *= np.sign(sd[:, :1].mean()); A0 = int(np.argmax(k.above(A) > 1.5)); w = np.linspace(A0, len(A) - 1, m).astype(int); fan = np.radians(np.linspace(0, 180, pick(17, 9))[1:-1]); back = unit(np.gradient(A, axis=0)[-1]); e = .5; ring = np.r_[A[w] + sd[w] * e, A[-1] + e * (np.cos(fan)[:, None] * sd[-1] + np.sin(fan)[:, None] * back), A[w[::-1]] - sd[w[::-1]] * e]; b, ri = s.body, s.rise; s.body, s.rise = .010, .1; Q, mm = s.grow(ring, combed(np.full(len(ring), .4)), stop=lambda p, i: k.above(p) < 1); Q, _ = resample(Q, mm, 40); s.sheet(Q, reps=pick(20, 10), rows=pick(14, 9), edge=(2, 2), shade=pick(.55, .95)); s.body, s.rise = b, ri
    def layer(n, want, w, cells, rows, extra, tufts, close, amp, e=(0, 3), depth=0, over=None, dive=30, vol=1., root=.8, dark=1, **o):
        lead = None
        if want is None:      # both sides of the parting, each lock born on the line or a little beyond it, so that they lie over it
            z = np.repeat([1., -1.], n // 2); q = np.concatenate([np.clip(np.linspace(A0 - 2, len(A), n // 2) + r.normal(0, .5, n // 2), A0 - 1, len(A) - 1).round().astype(int)] * 2); want = A[q] + sd[q] * (z * r.uniform(-1.3, .9, len(z)))[:, None]; lead = sd[q] * z[:, None] + r.normal(0, .12, (len(z), 3))
        p = want if isinstance(want, np.ndarray) else k.roots(n, want, r)[0]
        n = len(p); x = r.uniform(*extra, n); Q, mm = s.grow(p, combed(r.random(n), lead), extra=lambda l, i: x[i], stop=ends(n, *e), over=over, dive=dive, vol=vol * r.uniform(.75, 1.15, n)); Q, L = resample(Q, mm, 48); Q = s.wave(Q, amp); Q = s.tuft(Q, tufts, close) if tufts else Q; Q = Q if over else s.settle(Q, .003 * dive); e = Q[:, :1] * 1; Q = gaussian_filter1d(Q, 1.7, axis=1, mode='nearest'); Q = Q if over else gaussian_filter1d(s.settle(Q, .003 * dive), .8, axis=1, mode='nearest'); Q[:, :1] = e; q = Q.reshape(-1, 3); t = unit(np.diff(Q, axis=1)); ok = ~((turn(q) < 56) & (k.above(q) < -4) & (q[:, 1] > ey)).reshape(Q.shape[:2]).any(1) & ((t[:, 1:] * t[:, :-1]).sum(-1).min(1) > (.95 if cells[0][:7] == 'sueltos' else .3)); n = ok.sum(); Q = Q[ok]; s.beside = s.beside[ok] if tufts else None; root = mix(root, 1.04, ramp(5, 14, T0.query(Q[:, 0])[0]) * ramp(4, 10, k.above(Q[:, 0]))); # none over the forehead
        s.ribbons(Q, w, cells, rows=rows, depth=depth, beside=s.beside if tufts else None, root=root, col=s.tone(len(Q)) * dark, **o)
    layer(pick(170, 46), inside, pick((13, 18), (24, 32)), ('denso', 'denso2'), pick(10, 7), (-.5, 1), pick(40, 10), .25, .8, depth=0, root=.5, vol=.35)
    layer(pick(170, 34), None, pick((8, 13), (17, 24)), ('denso2', 'mechon'), pick(13, 8), (0, 2), pick(30, 7), .4, 1.2, e=(0, 4), depth=3, fade=1., dive=2.5)      # those that make the parting
    layer(pick(70, 10), lambda sd, C, P: ((sd > -2) & (sd < 15) & (np.abs(C[:, 0]) < 44) & (C[:, 2] > -34)) * 1., pick((6, 10), (13, 18)), ('denso2', 'mechon', 'ralo'), pick(12, 8), (-.5, 1), pick(16, 4), .3, .8, e=(0, 5), depth=2.5, fade=1.5, dive=4)      # over the forehead, from the very hairline
    layer(pick(170, 24), high, pick((10, 15), (18, 26)), ('denso', 'denso2', 'mechon'), pick(12, 8), (0, 2.5), pick(38, 10), .5, 1.4, depth=2)
    layer(pick(120, 16), near, pick((7, 11), (12, 18)), ('mechon', 'mechon2', 'punta'), pick(13, 8), (.5, 4), pick(26, 7), .6, 2.0, e=(3, 7), depth=4)
    layer(pick(150, 18), lambda sd, C, P: ((sd > -.5) & (sd < 11) & (C[:, 2] > -88) & (C[:, 1] > 9)) * 1., pick((6, 10), (12, 16)), ('mechon', 'ralo', 'denso2'), pick(9, 6), (-1, .8), pick(24, 6), .3, .8, e=(-2, 8), depth=1, fade=3, dive=6)      # and the edge round the face
    layer(pick(90, 18), lambda sd, C, P: ((sd > 1) & (sd < 34) & (np.abs(C[:, 0]) > 40) & (C[:, 2] > -84) & (C[:, 1] > 8)) * 1., pick((9, 14), (14, 19)), ('denso', 'denso2', 'mechon'), pick(10, 7), (-.5, 1.5), pick(20, 6), .35, .8, e=(0, 5), depth=1.5)      # the temples, combed back over the ears
    a = np.radians(r.uniform(-20, 200, pick(44, 8))); q = A[-1] + (sd[-1] * np.cos(a)[:, None] + back * np.sin(a)[:, None]) * r.uniform(.2, 7, len(a))[:, None] - back * r.uniform(0, 12, len(a))[:, None]; layer(0, q, pick((8, 13), (14, 20)), ('denso2', 'mechon', 'denso'), pick(12, 8), (0, 2), pick(12, 3), .3, 1.2, e=(0, 4), depth=3.5, fade=2.5, dive=5)      # where the parting ends, on the crown
    layer(pick(50, 7), near, pick((8, 13), (14, 20)), ('ralo',), pick(13, 8), (1, 4.5), 0, 0, 2.6, e=(2, 9), depth=6, long=.3)
    layer(pick(34, 5), near, pick((9, 16), (14, 22)), ('sueltos', 'sueltos2'), pick(14, 8), (.5, 3), 0, 0, 3, e=(0, 14), depth=8, roll=.4, long=.05)
    layer(pick(26, 4), lambda sd, C, P: ((sd > 20) & (C[:, 2] < -84) & (C[:, 1] > 66)) * 1., pick((5, 9), (9, 13)), ('ralo', 'punta', 'sueltos'), pick(16, 9), (0, 2), 0, 0, 2.5, e=(0, 9), depth=9, over=lambda p: ramp(ez - 84, ez - 100, p[:, 2]), long=.2, dark=pick(.62, .9))      # some got over the band, at the back
    # the lock that got loose in front of her right ear
    c = k.place([(-66, 21, -50)])[0]; p = k.roots(pick(26, 5), lambda sd, C, P: (np.linalg.norm(P - c, axis=1) < 7) * 1., r)[0]; n = len(p); cutl = np.sort(r.uniform(-104, -38, n)); own = r.normal(0, .05, (n, 3))
    def loose(p, t, l, i): g = k.out(p); return tang(g, np.array([0, -1., .10]) + np.array([0, 0, 1.]) * (.32 * np.sin(l / 30 + .2))[:, None] + own[i]) + g * (.15 * np.cos(l / 26))[:, None]
    Q, mm = s.grow(p, loose, stop=lambda p, i: p[:, 1] < cutl[i], extra=1., press=False, dive=6); Q, _ = resample(Q, mm, 40); mid = np.sort(Q[:, :, :], 0)[n // 2] if n > 2 else Q[-1]; u = np.linspace(0, 1, 40)[None, :, None]; j = Q[-1]; t = np.linalg.norm(Q[:, -1:] - Q[:, :1], axis=2)[..., None] / np.linalg.norm(j[-1] - j[0]); at = (np.clip(t * u, 0, 1)[..., 0] * 39); J = np.stack([np.interp(at, np.arange(40), j[:, q]) for q in range(3)], -1); Q = Q + (J - Q) * (.72 * ramp(.0, .55, u)); s.ribbons(Q, pick((2.2, 5), (6, 9)), ('punta', 'sueltos', 'mechon2', 'sueltos2'), rows=pick(12, 8), depth=7, taper=(.9, 1, .35), fade=2, long=.6, loose=True)
    # short hairs along the hairline, which never grew long: more at her right temple, and before the ears
    want = lambda sd, C, P: ((sd > np.where(C[:, 1] < 16, 1.5, -2.5)) & (sd < 5) & (C[:, 2] > -52)) * (1 + 1.6 * (C[:, 0] < -30)); p, N, C, q = k.roots(pick(150, 16), want, r); n = len(p); a = r.normal(0, .35, n); L = r.uniform(12, 30, n) * np.where(C[:, 0] < -30, 1.25, 1) * np.where(C[:, 1] < 14, .7, 1); base = combed(r.random(n))
    def baby(p, t, l, i): g = k.out(p); T = unit(tang(g, base(p, t, l, i) * np.where(C[i, 1:2] < 14, .25, 1) + np.array([0, -1., -.25]) * np.where(C[i, 1:2] < 14, 1., 0))); return T + np.cross(T, g) * a[i][:, None] + g * .10
    Q, mm = s.grow(p, baby, length=L, press=False); Q, _ = resample(Q, mm, 16); s.ribbons(Q, pick((5, 9), (9, 14)), ('corto',), rows=pick(5, 4), depth=9, root=.75, fade=2, roll=.25, long=.1)
    n = pick(54, 6); q = r.integers(A0, len(A), n); z = r.choice([-1., 1.], n); p = A[q] + sd[q] * (z * r.uniform(-1.5, 1.5, n))[:, None]; go = sd[q] * z[:, None] + r.normal(0, .45, (n, 3)); Q, mm = s.grow(p, lambda p, t, l, i: (lambda g: tang(g, go[i]) + .16 * g)(k.out(p)), length=r.uniform(7, 17, n), press=False, dive=2); Q, _ = resample(Q, mm, 12); s.ribbons(Q, pick((3, 6), (6, 9)), ('corto',), rows=pick(4, 3), depth=9, root=.8, fade=1, roll=.25, long=.1, col=s.tone(len(Q)) * .7)      # short ones across the parting
    B = s.arrays(); s.hang(B, [(40, 0, 70, 80, .26), (95, 0, 78, 90, .30), (150, 10, 86, 100, .32), (210, 10, 86, 100, .32), (265, 0, 78, 90, .30), (320, 0, 70, 80, .30)], -4, -92); s.paint(cover=1, soft=(-5, 10), bare=(.105, .058, .036), line=(1.0, .8), full=.97); s.save('espe.pelo', B)


@who
def ortiz():
    """What is left to a man of sixty under a hat: short hair round a bald crown, grey at the temples, sideburns cut level; and the moustache of thirty years of service, thick and trimmed straight over the lip."""
    s = Hair(src, 'ortiz', [0x3a3430, 0x332e2a, 0x423b36], seed=23, body=.10, rise=.6, hug=.8); r = s.r; k = s.k; pick = lambda a, b: a if FINE else b; tang = lambda g, v: v - g * dot(g, v); lerp = lambda x, *q: np.interp(x, *np.array(q, float).T); hat = np.fromfile(f'{out}/../densa/ortiz.gorro/pos.bin', F32).reshape(-1, 3); hat = cKDTree(hat[np.hypot(hat[:, 0], hat[:, 2] + 40) < 140] - [0, 15, 0]); WHITE = 5.      # he wears it 15 mm lower than it was made (people.js)
    low = [(0, 200), (52, 200), (57, 74), (61, 46), (65, 22), (70, 4), (74, -14), (83, -19), (84.5, 4), (88, 9), (94, 12), (107, 6), (112, -20), (118, -46), (125, -60), (150, -71), (180, -75)]; top = [(0, 40), (60, 62), (90, 64), (130, 54), (180, 46)]; a = k.turn(k.SC); y = k.SC[:, 1]; k.sd = np.minimum(y - lerp(a, *low), lerp(a, *top) - y); k.sd[(k.SC[:, 2] > -94) & (y < -5) & (a > 83.5)] = -50
    c, z = np.cos(-.42), np.sin(-.42); under = lambda P: (P[:, 1] - 66) * c + (P[:, 2] + 30) * z      # how far over the edge of the hat's band
    def hair(n, w, cells, long, extra, depth, rows, v, **o):
        p, N, C, q = k.roots(n, lambda sd, C, P: ((sd > pick(-1, 5)) & (under(P) < pick(-11, -17))) * (1 + 1.5 * (sd < 5)), r); n = len(p); a = k.turn(C); L = long * r.uniform(.7, 1.25, n) * mix(.45, 1, ramp(0, 34, k.above(p))); back = ramp(100, 140, a)[:, None]; burn = (ramp(16, 0, C[:, 1]) * (a < 84))[:, None]; own = r.normal(0, .12, (n, 3)); go = mix(mix(np.array([0, -.62, -.8]), np.array([0, -1., -.1]), back), np.array([0, -1., -.12]), burn)
        Q, m = s.grow(p, lambda p, t, l, i: (lambda g: tang(g, go[i] + own[i]) + .22 * g)(k.out(p)), length=L, extra=r.uniform(*extra, n), dive=3); Q, _ = resample(Q, m, 12); ok = hat.query(Q.reshape(-1, 3))[0].reshape(Q.shape[:2]).min(1) > 3.5; Q, a = Q[ok], a[ok]; g = np.clip(.30 + .32 * ramp(125, 80, a) + r.normal(0, .07, len(Q)), 0, 1); s.ribbons(Q, w, cells, rows=rows, depth=depth, v=v, fade=2, roll=.12, taper=(.9, 1, .7), root=.95, cana=(g, g + .06), **o)      # none through the brim
    # a coat of short hair over the whole horseshoe, from under the band down to the hairline
    m = pick(121, 40); an = np.interp(np.linspace(0, 1, m), [0, .5, 1], [59, 180, 301]); sg = np.where(an > 180, -1, 1); an = np.where(an > 180, 360 - an, an); ok = np.flatnonzero(under(k.S) < -7); S0, C0, A0 = k.S[ok], k.SC[ok], k.turn(k.SC[ok]); ring = np.stack([S0[np.argmin(((A0 - b) / 2) ** 2 + np.maximum(0, lerp(b, *top) - C0[:, 1]) ** 2 / 9 + np.maximum(0, C0[:, 1] - lerp(b, *top)) ** 2 + 1e5 * (C0[:, 0] * g < -2))] for b, g in zip(an, sg)]); ring = gaussian_filter1d(ring, .8, axis=0, mode='nearest')
    low_at = lambda p: (lambda i: k.SC[i][:, 1] - lerp(k.turn(k.SC[i]), *low))(k.tree.query(p)[1]); b, ri = s.body, s.rise; s.body, s.rise = 0, pick(.5, 1.1); Q, mm = s.grow(ring, lambda p, t, l, i: (lambda g: tang(g, np.array([0, -1., -.16])))(k.out(p)), stop=lambda p, i: low_at(p) < 1, dive=2, press=False); s.body, s.rise = b, ri; Q, _ = resample(Q, mm, 60); hit = hat.query(Q.reshape(-1, 3))[0].reshape(Q.shape[:2]) < 5; hit[:, 35:] = False; i0 = np.where(hit.any(1), 60 - np.argmax(hit[:, ::-1], 1), 0); i0 = np.ceil(gaussian_filter1d(np.maximum.reduce([np.roll(i0, j) for j in (-1, 0, 1)]).astype(float), 1.0)).astype(int); Q = np.stack([[np.interp(np.linspace(z, 59, 40), np.arange(60), q[:, c]) for c in range(3)] for q, z in zip(Q, i0)]).transpose(0, 2, 1); g = .28 + .30 * ramp(125, 80, an); s.sheet(Q, reps=(m - 1) / pick(4, 1), rows=pick(9, 5), cell='rapado', edge=(2, 2), shade=1, cana=g, wear=(.72, .1), tile=30)
    hair(pick(800, 60), pick((6, 9), (12, 17)), ('denso', 'denso2'), pick(12, 16), (-.2, .4), 0, 3, pick((.30, .72), (.25, .72)), wear=(.35, .12))
    hair(pick(800, 50), pick((3.5, 6), (8, 12)), ('mechon', 'denso2', 'ralo'), pick(11, 14), (.1, .9), 2, 3, pick((.30, .75), (.25, .75)), wear=(.3, .10)); hair(pick(200, 10), pick((3, 6), (7, 10)), ('corto', 'ralo'), 10, (.4, 1.6), 4, 3, (.3, 1))
    # the moustache
    nose = [(0, -43.5), (8, -43), (16, -44.5), (24, -50), (31, -57), (36, -63)]; lip = [(0, -52.5), (8, -53), (16, -55), (24, -59), (31, -65), (36, -71)]; C = k.SC; ax = np.abs(C[:, 0]); face = (k.SU[:, 0] < .72) & (k.SU[:, 1] < .72) & (C[:, 2] > 4); up, dn = lerp(ax, *nose), lerp(ax, *lip); T = (up - C[:, 1]) / (up - dn); inn = face & (ax < 35.5) & (T > 0) & (T < 1); s.body, s.rise, s.hug = 0, 0, .3; drop = k.place([(0, -52.5, 34)])[0, 1] + 52.5
    def tache(n, w, cells, t0, t1, thick, depth, rows, v, reach, long):
        p, N, C, q = k.roots(n, lambda sd, C, P: inn * (T > t0) * (T < t1) * (1 + pick(-.35, .8) * ramp(20, 35, ax)) * np.where(ax < 1.2, .3, 1), r); n = len(p); x = np.abs(C[:, 0]); sg = np.sign(C[:, 0]); at = (lerp(x, *nose) - C[:, 1]) / (lerp(x, *nose) - lerp(x, *lip)); an = np.radians(lerp(x, (0, 8), (6, 22), (16, 40), (26, 50), (36, 34)) + r.normal(0, 8, n)); go = np.stack([sg * np.sin(an), -np.cos(an), 0 * an], 1); end = lerp(x, *lip) + drop - reach * lerp(x, (0, .8), (14, 1), (26, 1.5), (36, 2.2)) + r.normal(0, .7, n); L = np.clip((p[:, 1] - end) / np.cos(an) * lerp(x, (0, 1), (36, .9)), 4, 17); h = thick * lerp(x, (0, .75), (7, 1), (20, .9), (36, .4)) * (1 - .55 * at) * r.uniform(.7, 1.1, n)
        def comb(p, t, l, i): g = k.out(p, True); return tang(g, go[i]) + g * (.55 * (1 - np.clip(l / L[i] * 1.7, 0, 1.5)))[:, None]
        Q, m = s.grow(p, comb, length=L, dive=1.5); u = np.minimum(np.arange(Q.shape[1])[None] / (m[:, None] - 1), 1); g = k.out(Q[:, 0], True); Q = Q + g[:, None] * (h[:, None] * np.sin(np.clip(u * 1.9, 0, np.pi / 2)) * (1 - .25 * u))[..., None]; Q, _ = resample(Q, m, 14); s.ribbons(Q, w, cells, rows=rows, depth=depth, v=v, fade=.8, roll=.35, taper=(.9, 1, .55), root=.8, cana=(np.clip(.08 + .10 * ramp(16, 34, x) + r.normal(0, .04, n), 0, 1), np.clip(.34 + .16 * ramp(16, 34, x) + r.normal(0, .06, n), 0, 1)), long=long, face=True)
    tache(pick(150, 34), pick((3.5, 5.5), (12, 15)), ('denso', 'denso2'), 0, 1, 2.2, 10, pick(4, 3), pick((.62, 1), (.35, .93)), pick(2.6, 3.2), .8); tache(pick(170, 26), pick((2.6, 4.6), (9, 12)), pick(('mechon', 'mechon2', 'punta'), ('denso2', 'mechon')), 0, .75, 4.4, 12, pick(5, 3), pick((.55, 1), (.45, 1)), 3.2, .5); tache(pick(90, 6), pick((2, 4), (5, 7)), ('punta', 'ralo', 'corto'), 0, .6, 5.6, 14, pick(5, 3), (.5, 1), 3.6, .2)
    B = s.arrays(); s.paint(cover=.95, soft=(-4, 6), full=.88, stubble=pick(.72, .97) * inn * ramp(0, .25, T) * ramp(36, 28, ax), tint=s.col.mean(0) * (1 + WHITE * .42) * pick(.95, 1.15)); s.save('ortiz.pelo', B)      # the scalp has the mean colour of the hair: a gap is not a hole


@who
def paqui():
    """A permanent wave, done in 1987 and never regretted: mahogany, as wide as her shoulders, short curls over the forehead, swept back from the ears so that the odd earrings are seen. The curls are in the picture (haces.py rizos); each ribbon is the middle of one."""
    s = Hair(src, 'paqui', [0x3b2219, 0x2d1a13, 0x4b2b1c, 0x573320], seed=31, body=.05, rise=1.5, hug=.5, ds=4.5); s.cells, s.picture = RIZOS, 2; r = s.r; k = s.k; ey, ez = k.eyes[1], k.eyes[2]; Z = ez - 70; pick = lambda a, b: a if FINE else b; tang = lambda g, v: v - g * dot(g, v); away = s.parted([(14, 62, 2), (13, 82, -16), (10, 96, -44), (4, 101, -76), (0, 95, -108)]); s.part = None; s.free = -34.
    s.lift = (0, 22); turn = lambda p: np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - Z)); big = lambda p: 1 + .25 * ramp(ey + 60, ey, p[:, 1]) * ramp(60, 100, turn(p)) - .35 * ramp(75, 45, turn(p)) * ramp(ey + 88, ey + 55, p[:, 1]) + .75 * ramp(ey - 5, ey - 65, p[:, 1]) * ramp(165, 125, turn(p))      # wider at the sides than above, close over the forehead
    cut = lambda p: (lambda a: mix(mix(ey + 37., ey - 6, ramp(52, 78, a)), -118., ramp(88, 108, a)))(turn(p)); ear = lambda C: (np.abs(C[:, 0]) > 50) & (C[:, 2] > -88) & (C[:, 1] < 7); inside = lambda sd, C, P: ((sd > 1) & ~ear(C)) * 1.
    def comb(own):
        def f(p, t, l, i):
            d, g = away(p); a = turn(p); w = ramp(ey + 92, ey + 28, p[:, 1])[:, None]; down = np.array([0, -1., 0]) + g * np.maximum(0, g[:, 1:2]); T = d * (1 - w) + down * (w * 1.1 + .1); back = (ramp(112, 84, a) * ramp(38, 62, a) * ramp(ey + 66, ey + 10, p[:, 1]))[:, None]; T = T + back * tang(g, np.array([0, .25, -1.])) * 1.7; T = T + s.round_ears(p, (6, 6), (24, 24), 1.5)
            h = unit(np.c_[p[:, 0], 0 * p[:, 0], p[:, 2] - Z]); return T + own[i] + h * (.32 * ramp(ey + 20, ey - 30, p[:, 1]) * ramp(175, 130, a))[:, None] - h * (.6 * ramp(ey - 45, ey - 95, p[:, 1]))[:, None]      # full at the ears, in again at the neck
        return f
    def layer(n, want, w, cells, extra, rows, depth, length, e=(0, 9), stray=.2, dark=1, amp=3, fade=5, cutter=None, roll=.35, cross=0, power=.8, **o):
        """length: from, to. extra: how far out the tips get. cross: how many of the locks get a second ribbon across the first, so that a curl is seen from every side."""
        p, N, C, q = k.roots(n, want, r); n = len(p); x = r.uniform(*extra, n); ends = r.normal(*e, n); L = r.uniform(*length, n); c = cutter or cut; dv = min(12, length[0] * .3)
        Q, m = s.grow(p, comb(r.normal(0, stray, (n, 3))), extra=lambda l, i: x[i] * big(p[i]) * np.clip(l / L[i], .02, 1) ** power, stop=lambda p, i: p[:, 1] < c(p) + ends[i], length=L, dive=dv); Q, L = resample(Q, m, 40); Q = s.wave(Q, amp, long=46, own=.9); Q = gaussian_filter1d(Q, 1.0, axis=1, mode='nearest'); ok = L > 15; Q = Q[ok]; col = s.tone(len(Q), .05) * .5 + s.col.mean(0) * .5; a = r.uniform(-.5, .5) if not cross else 0
        kw = dict(rows=rows, depth=depth, curl=.55, taper=(.75, 1, .85), fade=fade, coil=1.5, root=.6, **o); s.ribbons(Q, w, cells, col=col * dark, roll=roll, turn=a, **kw); y = r.random(len(Q)) < cross; y.any() and s.ribbons(Q[y], w, cells, col=col[y] * dark, roll=roll, turn=1.45, **kw)
    # the coat of small curls that lies under all of it
    A = s.part = k.place([(14, 62, 2), (13, 82, -16), (10, 96, -44), (4, 101, -76), (0, 95, -108)]); A = np.stack([np.interp(np.linspace(0, len(A) - 1, 60), np.arange(len(A)), A[:, c]) for c in range(3)], 1); s.part = None; m = pick(34, 18); sd = np.cross(unit(np.gradient(A, axis=0)), k.out(A)); sd *= np.sign(sd[:, :1].mean()); w = np.linspace(int(np.argmax(k.above(A) > 1)), 59, m).astype(int); fan = np.radians(np.linspace(0, 180, pick(17, 11))[1:-1]); back = unit(np.gradient(A, axis=0)[-1]); ring = np.r_[A[w] + sd[w] * .5, A[-1] + .5 * (np.cos(fan)[:, None] * sd[-1] + np.sin(fan)[:, None] * back), A[w[::-1]] - sd[w[::-1]] * .5]; n = len(ring); lift = pick(7, 11); cut0 = lambda p: (lambda a: mix(mix(ey + 44., ey + 8, ramp(50, 74, a)), pick(-98., -76.), ramp(98, 120, a)))(turn(p))
    Q, mm = s.grow(ring, comb(np.zeros((n, 3))), extra=lambda l, i: lift * big(ring[i]) * mix(.6, 1, ramp(0, 60, l)), stop=lambda p, i: p[:, 1] < cut0(p), dive=6); Q, _ = resample(Q, mm, 60); Q[:, :, :] = gaussian_filter1d(Q, .8, axis=0, mode='nearest'); s.sheet(Q, reps=(n - 1) / 2, rows=pick(13, 8), cell='rizado', edge=(2, 2), shade=.8, tile=60, wear=(.62, .0))
    def axes(n, want, extra, length, e, stray, amp=3, power=.8, cutter=None):
        p, N, C, q = k.roots(n, want, r); n = len(p); x = r.uniform(*extra, n); ends = r.normal(*e, n); L = r.uniform(*length, n); c = cutter or cut
        Q, m = s.grow(p, comb(r.normal(0, stray, (n, 3))), extra=lambda l, i: x[i] * big(p[i]) * np.clip(l / L[i], .02, 1) ** power, stop=lambda p, i: p[:, 1] < c(p) + ends[i], length=L, dive=min(12, length[0] * .3)); Q, L = resample(Q, m, 40); Q = s.wave(Q, amp, long=46, own=.9); Q = gaussian_filter1d(Q, 1.0, axis=1, mode='nearest'); return Q[L > 15]
    temple = lambda sd, C, P: ((sd > -1) & (sd < 20) & (k.turn(C) > 50) & (k.turn(C) < 87) & (C[:, 1] < 44)) * 1.; curls = ('muelle', 'muelle2'); fr = lambda sd, C, P: ((sd > -1) & (sd < 22) & (np.abs(C[:, 0]) < 52) & (C[:, 2] > -34)) * 1.; edge = lambda sd, C, P: ((sd > -2) & (sd < 6) & (C[:, 1] > -60)) * 1.
    top = lambda sd, C, P: ((cKDTree(A).query(P)[0] < 30) & (sd > 8)) * 1.
    layer(pick(230, 46), inside, pick((18, 26), (30, 40)), curls + ('espuma',), (14, 30), pick(7, 5), 2, (60, 130), dark=.85)
    layer(pick(210, 78), inside, pick((15, 21), (22, 29)), curls, (26, 46), pick(7, 5), 4, (55, 110), e=(4, 12), stray=.32, cross=pick(.5, .2)); layer(pick(46, 16), top, pick((14, 20), (22, 28)), curls, (20, 36), pick(7, 5), 5, (36, 66), stray=1.1, cross=.5)      # the last ones stand up at the crown, each its own way
    layer(pick(60, 8), inside, pick((18, 26), (28, 36)), ('espuma', 'sueltos'), (38, 54), pick(7, 5), 6, (60, 110), e=(8, 14), stray=.4, roll=1.2, long=.2)
    if FINE: s.spirals(axes(150, inside, (26, 48), (60, 118), (4, 12), .32), (5, 8), (4.5, 7.5), (15, 23)); s.spirals(axes(36, top, (18, 36), (36, 70), (0, 5), 1.1), (4.5, 7), (4.5, 7), (14, 20)); s.spirals(axes(34, fr, (10, 22), (28, 46), (0, 5), .5, 1.5, cutter=lambda p: 0 * p[:, 0] + ey + 33), (3, 5), (3, 5), (11, 16))
    layer(pick(44, 14), fr, pick((11, 16), (17, 24)), curls, (10, 24), pick(6, 5), 5, (26, 46), stray=.5, amp=1.5, e=(0, 5), fade=2, cross=pick(.4, 0), roll=pick(.35, .15))
    layer(pick(80, 16), temple, pick((11, 17), (19, 26)), curls, (5, 17), pick(6, 5), 4.5, (28, 52), stray=.35, amp=1.5, e=(0, 5), fade=2, cross=pick(.3, 0), roll=.2, cutter=lambda p: 0 * p[:, 0] + ey - 20)      # over the temples, where the rest is combed away
    layer(pick(100, 14), edge, pick((8, 13), (14, 20)), ('anillo', 'anillo2'), (3, 9), pick(4, 3), 7, (15, 24), stray=.6, amp=.5, fade=1.5, roll=.6, cutter=lambda p: 0 * p[:, 0] - 200., long=.3)
    B = s.arrays(); s.hang(B, [(70, -5, 90, 100, .22), (115, 0, 100, 100, .26), (160, 5, 100, 105, .28), (200, 5, 100, 105, .28), (245, 0, 100, 100, .26), (290, -5, 90, 100, .22)], 10, -110, most=.7); s.paint(cover=1, soft=(-4, 8), full=.97, tint=s.col.mean(0) * .8); s.save('paqui.pelo', B)


@who
def donjuan():
    """Dark waves down to the lace, out from under the hat; a moustache waxed into two points; and on the chin a third."""
    s = Hair(src, 'donjuan', [0x4a3121, 0x382419, 0x5e402a], seed=41, body=.05, rise=1.2, hug=.6, ds=4.5); s.cells, s.picture = RIZOS, 2; r = s.r; k = s.k; pick = lambda a, b: a if FINE else b; tang = lambda g, v: v - g * dot(g, v); lerp = lambda x, *q: np.interp(x, *np.array(q, float).T); s.lift = (0, 26); s.free = -70.
    H = np.fromfile(f'{out}/../densa/donjuan.gorro/pos.bin', F32).reshape(-1, 3).astype(float); az = lambda p: np.degrees(np.arctan2(p[:, 0], p[:, 2] + 35)); In = H[(np.hypot(H[:, 0], H[:, 2] + 35) < 118) & (H[:, 1] < 100)]; g_ = np.arange(-180, 181, 10); yb = np.array([In[np.abs((az(In) - b + 180) % 360 - 180) < 8, 1].min() for b in g_]); band = lambda p: np.interp(az(p), g_, yb); hat = cKDTree(H)      # where the band of the hat ends
    flat = lambda p: np.hypot(p[:, 0], p[:, 2] + 35); lace = lambda p: p[:, 1] < -73 - (flat(p) - 62) / 1.5      # the collar it falls on
    def comb(own):
        def f(p, t, l, i):
            g = k.out(p); a = k.turn(p); h = unit(np.c_[p[:, 0], 0 * a, p[:, 2] + 35]); T = np.array([0, -1., 0]) + np.array([0, 0, -1.]) * (.75 * ramp(115, 80, a) * ramp(-30, 30, p[:, 1]))[:, None]; return tang(g, T) + own[i] + h * (.22 * ramp(20, -30, p[:, 1]) + .42 * ramp(-36, -66, p[:, 1]) * ramp(-100, -84, p[:, 1]))[:, None] - np.array([0, 1., 0]) * (.8 * ramp(-78, -96, p[:, 1]))[:, None]      # back over the ear, down, and out again where the lace lifts it
        return f
    low = lambda p: lerp(np.abs(az(p)), (0, -44), (62, -52), (84, -90), (105, -122), (180, -124)); scalp = lambda sd, C, P: ((sd > 1) & (P[:, 1] < band(P) + 3) & (k.turn(C) > 62)) * (1 + 1.2 * (P[:, 1] > band(P) - 16))
    def axes(n, extra, length, stray, amp, e=(6, 9), want=scalp):
        p, N, C, q = k.roots(n, want, r); n = len(p); x = r.uniform(*extra, n); ends = r.normal(*e, n); L = r.uniform(*length, n)
        Q, m = s.grow(p, comb(r.normal(0, stray, (n, 3)) * [1, .4, 1]), extra=lambda l, i: x[i] * np.clip(l / 90, .02, 1) ** .8, stop=lambda p, i: (p[:, 1] < low(p) + ends[i]) | lace(p) & (p[:, 1] < -80), length=L, dive=8); Q, L = resample(Q, m, 44); Q = s.wave(Q, amp, long=64, own=.8); Q = gaussian_filter1d(Q, 1.2, axis=1, mode='nearest'); d = hat.query(Q.reshape(-1, 3))[0].reshape(Q.shape[:2]); return Q[(L > 24) & (d.min(1) > pick(1.6, .8))]
    def layer(n, w, cells, extra, rows, depth, length, stray=.14, amp=4, dark=1, roll=.3, cross=0, **o): Q = axes(n, extra, length, stray, amp); col = s.tone(len(Q), .06) * dark; kw = dict(rows=rows, depth=depth, curl=.5, taper=(.7, 1, .8), fade=5, coil=1.5, root=.6, roll=roll, **o); s.ribbons(Q, w, cells, col=col, **kw); y = r.random(len(Q)) < cross; y.any() and s.ribbons(Q[y], w, cells, col=col[y], turn=1.4, **kw)
    m = pick(38, 19); an = np.linspace(66, 294, m); an = np.where(an > 180, an - 360, an); S0 = k.S; A0 = az(S0); ring = np.stack([S0[np.argmin(((A0 - b + 180) % 360 - 180) ** 2 / 4 + (S0[:, 1] - np.interp(b, g_, yb) - 1) ** 2)] for b in an]); ring = gaussian_filter1d(ring, .8, axis=0, mode='nearest')      # the shade under it all
    Q, mm = s.grow(ring, comb(np.zeros((m, 3))), extra=lambda l, i: pick(4, 9) * np.clip(l / 60, 0, 1), stop=lambda p, i: p[:, 1] < low(p) + lerp(np.abs(an), (62, 34), (110, 46), (180, 40)), dive=6); Q, _ = resample(Q, mm, 50); s.sheet(Q, reps=(m - 1) / 2, rows=pick(11, 7), cell='rizado', edge=(2, 2), shade=.7, tile=60, wear=(.5, 0))
    layer(pick(100, 34), pick((20, 27), (32, 40)), ('onda',), pick((3, 13), (5, 15)), pick(10, 7), 1, (120, 190), dark=.8); layer(pick(120, 48), pick((15, 21), (24, 31)), ('onda', 'muelle2'), (13, 27), pick(10, 7), 3, (110, 185), stray=.2, cross=pick(.3, .15))
    if FINE: s.spirals(axes(84, (14, 29), (105, 185), .2, 4), (6, 9.5), (6, 9), (24, 36), dark=.55, depth=5, per=8)
    layer(pick(34, 5), pick((16, 24), (26, 32)), ('sueltos', 'espuma'), (22, 34), pick(9, 6), 7, (90, 165), stray=.28, roll=1.1, long=.2)
    # ---- the face
    front = lambda x, y: (lambda i: k.S[i[k.SC[i, 2] > k.SC[i, 2].max() - 2.5]].mean(0))(np.flatnonzero(np.hypot(k.SC[:, 0] - x, k.SC[:, 1] - y) < 1.8)); straight = ('cinta',)      # darker than the hair, as his brows
    s.body, s.rise = 0, 0
    for sg in (1, -1):
        G = np.array([front(sg * x, y) for x, y in [(.2, -48.6), (9, -49.2), (18, -52), (27, -57), (35, -57.5), (42, -51), (46, -41), (46.5, -32)]]); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=1))]; u /= u[-1]; w = np.linspace(0, 1, 60); G = gaussian_filter1d(np.stack([np.interp(w, u, G[:, c]) for c in range(3)], 1), 3, axis=0, mode='nearest'); O = gaussian_filter1d(k.out(G, True), 3, axis=0, mode='nearest'); O = unit(O); G = G + O * (np.maximum(0, .2 - k.far(G)) + lerp(w, (0, 0), (.35, .4), (.55, 2.2), (.75, 5), (1, 9)))[:, None]; T = unit(np.gradient(G, axis=0)); U = np.cross(O, T) * sg; hh = lerp(w, (0, 3.6), (.12, 5), (.3, 5), (.5, 3.4), (.7, 1.8), (.88, .9), (1, .2)); de = lerp(w, (0, 1.6), (.12, 3.2), (.3, 4.2), (.5, 3.2), (.7, 1.8), (.88, .9), (1, .2))
        n = pick(120, 20); t0 = r.random(n) ** 1.2 * .56 * (r.random(n) > .28); t1 = np.where(r.random(n) < pick(.5, .75), r.uniform(.93, 1, n), np.clip(t0 + r.uniform(.3, .55, n), 0, 1)); q = r.uniform(-1, 1, n); z = np.sqrt(1 - q * q) * r.uniform(.15, 1, n); M = 24; v = np.linspace(0, 1, M); tt = t0[:, None] + (t1 - t0)[:, None] * v; at = lambda A: np.stack([np.interp(tt, w, A[:, c]) for c in range(3)], -1); up = np.clip((tt - t0[:, None]) / .12, 0, 1); up = up * (2 - up)
        Q = at(G) + at(U) * (q[:, None] * np.interp(tt, w, hh) + (1 - up) * 1.6)[..., None] + at(O) * (z[:, None] * np.interp(tt, w, de) * up - .3 * (1 - up))[..., None]; e = np.maximum(0, .25 - k.far(Q.reshape(-1, 3))).reshape(Q.shape[:2]); Q = Q + at(O) * (e * (up > .3))[..., None]; Q = Q + at(U) * (.25 * np.sin(tt * 30 + q[:, None] * 9) * (1 - tt))[..., None]
        s.ribbons(Q, pick((1.5, 3), (4.5, 6.5)), straight, col=s.tone(len(Q)) * .5, rows=pick(9, 7), depth=12, v=(.25, .99), fade=1, taper=(.9, 1, .3), roll=.2, curl=.5, beside=-sg * np.repeat(q[:, None], M, 1), tilt=.8, root=.75, face=True, long=.7)
    C = k.SC; ax = np.abs(C[:, 0]); under = (k.SU[:, 0] < .72) & (k.SU[:, 1] < .72) & (ax < 9.5) & (C[:, 1] < -44.5) & (C[:, 1] > -50) & (C[:, 2] > 20); p, N, c, q = k.roots(pick(60, 9), lambda sd, C, P: under * 1., r); n = len(p); g = k.out(p, True); sg = np.where(np.abs(c[:, 0]) < 1.5, r.choice([-1, 1], n), np.sign(c[:, 0])); d = unit(np.stack([sg * r.uniform(.5, 1.3, n), -1 + 0 * sg, 0 * sg], 1)); v = np.linspace(0, 1, 12)[None, :, None]; Q = p[:, None] + (d * r.uniform(5, 8, (n, 1)))[:, None] * v + g[:, None] * (r.uniform(1.2, 2.6, (n, 1))[:, None] * np.sin(v * 2.4)); s.ribbons(Q, pick((1.4, 2.6), (4, 6)), straight, col=s.tone(len(Q)) * .5, rows=pick(4, 3), depth=11.5, v=(.45, .99), fade=.8, taper=(.9, 1, .4), roll=.3, curl=.5, root=.75, face=True, long=.5)      # and what grows under the nose, so that the two halves are one
    skin = (k.SU[:, 0] < .72) & (k.SU[:, 1] < .72); soul = skin & (np.hypot(ax / 5.5, (C[:, 1] + 77) / 5) < 1) & (C[:, 2] > 12); chin = skin & (np.hypot(ax / 10.5, (C[:, 1] + 89) / 8) < 1) & (C[:, 2] > 10); tip = front(0, -94) + [0, -28, 13]; top = front(0, -84)
    for n, want, end in ((pick(46, 14), soul, None), (pick(170, 36), chin, tip)):
        p, N, c, q = k.roots(n, lambda sd, C, P: want * 1., r); n = len(p); g = k.out(p, True); v = np.linspace(0, 1, 16)[None, :, None]; f = r.uniform(.72, 1, n)[:, None]
        if end is None: p2 = p * [.45, 1, 1] + [0, -13, 1.5] + r.normal(0, .5, (n, 3)); p1 = p + g * r.uniform(1.5, 3.2, (n, 1)) + [0, -4, 0]
        else: axis = mix(top, end, np.clip((top[1] - p[:, 1:2]) / (top[1] - end[1]) + .55, .5, 1) * f); p2 = axis + r.normal(0, 1, (n, 3)) * (1.15 - f) * 2.2; p1 = p + g * r.uniform(3, 6, (n, 1)) + [0, -6, 0] - p * [.15, 0, 0]
        Q = p[:, None] * (1 - v) ** 2 + p1[:, None] * 2 * v * (1 - v) + p2[:, None] * v ** 2; e = np.maximum(0, .3 - k.far(Q.reshape(-1, 3))).reshape(Q.shape[:2]); e[:, :2] = 0; Q = Q + k.out(Q.reshape(-1, 3), True).reshape(Q.shape) * e[..., None]
        s.ribbons(Q, pick((1.6, 3.2), (4.5, 6.5)), straight, col=s.tone(len(Q)) * .5, rows=pick(7, 5), depth=11, v=(.3, .99), fade=1, taper=(.9, 1, .35), roll=.2, curl=.5, root=.75, face=True, long=.6)
    bare = skin & (C[:, 1] < -45) & (C[:, 1] > -53) & (ax < 27) & (C[:, 2] > 8)
    B = s.arrays(); s.hang(B, [(82, -8, 92, 100, .22), (120, -4, 96, 100, .26), (160, -2, 96, 100, .28), (200, -2, 96, 100, .28), (240, -4, 96, 100, .26), (278, -8, 92, 100, .22)], 6, -105, most=.6); s.paint(cover=1, soft=(-4, 8), full=.95, tint=s.col.mean(0) * .8, stubble=pick(.6, .92) * np.maximum.reduce([bare * ramp(27, 21, ax), soul * 1., chin * 1.])); s.save('donjuan.pelo', B)


@who
def madeja():
    """Black, parted in the middle, over the tops of the ears to the nape; from there a plait down to her knees. The red wool on it is wound by people.js."""
    s = Hair(src, 'madeja', [0x1b171d, 0x131015, 0x262028], seed=53, body=.035, rise=1.3, hug=.7, ds=4.); r = s.r; k = s.k; ey, ez = k.eyes[1], k.eyes[2]; pick = lambda a, b: a if FINE else b; tang = lambda g, v: v - g * dot(g, v)
    away = s.parted([(0, 50, 22), (0, 60, 18), (0, 72, 9.5), (0, 85, -5.7), (0, 97, -44), (0, 102, -76), (0, 95, -108)], wander=.9); A = s.part; tie = np.array([0, -106., -140.]); s.free = -40.
    def comb(own):
        def f(p, t, l, i): d, g = away(p); a = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - ez + 70)); q = ramp(20, 62, a)[:, None]; w = ramp(ey + 84, ey + 26, p[:, 1])[:, None] * q; v = unit(tie - p); c = tang(g, d * (1 - w) * 1.1 + (v + np.array([0, -.25, 0])) * (w + .12 * q)) + own[i]; h = unit(tang(g, k.inward(p))); lo = (ramp(15, 2, k.above(p)) * ramp(88, 68, a) * ramp(2, 18, p[:, 1]))[:, None]; return c + h * np.maximum(0, .5 * lo - dot(c, h)) * lo      # off the forehead, never back over the hairline, round the side, and from there to the nape
        return f
    def lines(p, own, extra, dive=26): Q, m = s.grow(p, comb(own), extra=extra, stop=lambda p, i: (np.linalg.norm(p - tie, axis=1) < 24) | (p[:, 1] < tie[1] + 6), dive=dive, K=110); Q, L = resample(Q, m, 46); return Q, L
    def gather(Q, how=.55): u = np.linspace(0, 1, Q.shape[1]); n = len(Q); a = np.arctan2(Q[:, 24, 0] / 60, (Q[:, 24, 1] + 40) / 60); e = tie + np.stack([np.sin(a) * 12, -7 - 0 * a, -15 + np.cos(a) * 9], 1) + r.normal(0, 1, (n, 3)) * [2, 3, 2]; return Q + (e - Q[:, -1])[:, None] * (ramp(how, 1, u) ** 1.3)[None, :, None]
    # what hides the skin: round the parting, forehead to forehead
    m = pick(44, 24); sd = np.cross(unit(np.gradient(A, axis=0)), k.out(A)); sd *= np.sign(sd[:, :1].mean()); w = np.linspace(int(np.argmax(k.above(A) > 1.5)), len(A) - 1, m).astype(int); fan = np.radians(np.linspace(0, 180, pick(13, 7))[1:-1]); back = unit(np.gradient(A, axis=0)[-1]); e = .5; ring = np.r_[A[w] + sd[w] * e, A[-1] + e * (np.cos(fan)[:, None] * sd[-1] + np.sin(fan)[:, None] * back), A[w[::-1]] - sd[w[::-1]] * e]; b, ri = s.body, s.rise; s.body, s.rise = .008, .1; Q, mm = s.grow(ring, comb(np.zeros((len(ring), 3))), stop=lambda p, i: k.above(p) < 1); Q, _ = resample(Q, mm, 40); s.sheet(Q, reps=pick(20, 10), rows=pick(14, 9), edge=(2, 2), shade=pick(.55, .9)); 
    for sg in (1, -1):      # and another from the edge of the forehead, each side
        e = np.flatnonzero((np.abs(k.sd - 1.6) < .5) & (k.SC[:, 0] * sg > 0) & (k.turn(k.SC) < 78) & (k.SC[:, 1] > 8)); t = k.turn(k.SC[e]); m = pick(24, 12); ring = np.stack([k.S[e[np.argsort(np.abs(t - x))[:5]]].mean(0) for x in np.linspace(1, 77, m)]); ring = gaussian_filter1d(ring, 1, axis=0, mode='nearest'); Q, mm = s.grow(ring, comb(np.zeros((m, 3))), extra=lambda l, i: .6 + 0 * l, stop=lambda p, i: p[:, 1] < tie[1] + 20); Q, _ = resample(Q, mm, 40); s.sheet(Q[:: sg], reps=pick(10, 5), rows=pick(12, 8), edge=(0, 0), shade=pick(.6, .85))
    s.body, s.rise = b, ri
    grow = lambda sd, C, P: ((sd > 1.5) & ~((np.abs(C[:, 0]) > 50) & (C[:, 1] < 6) & (C[:, 2] > -88))) * (1 + 1.6 * np.exp(-(cKDTree(A).query(P)[0] / 14) ** 2))
    def layer(n, w, cells, extra, rows, depth, stray, amp=1.6, dark=1, want=grow, **o):
        p, N, C, q = k.roots(n, want, r); n = len(p); x = r.uniform(*extra, n); own = r.normal(0, stray, (n, 3)); Q, L = lines(p, own, lambda l, i: x[i]); Q = s.wave(Q, amp, long=90, own=.5); Q = gather(gaussian_filter1d(Q, 1.2, axis=1, mode='nearest')); Q = Q[L > 40]; s.ribbons(Q, w, cells, rows=rows, depth=depth, col=s.tone(len(Q)) * dark, taper=(.75, 1, .5), root=.8, **o)
    layer(pick(170, 46), pick((13, 19), (26, 34)), ('denso', 'denso2'), pick((0, 3), (1, 4)), pick(13, 9), 0, .04, dark=.85); layer(pick(230, 46), pick((8, 14), (18, 25)), ('denso', 'denso2', 'mechon'), pick((2, 6), (3, 7)), pick(13, 9), 2, .07)
    layer(pick(120, 12), pick((5, 9), (12, 17)), ('mechon', 'mechon2', 'ralo'), pick((4, 8), (2, 5)), pick(13, 8), 4, .10, amp=2.4, long=.4, roll=.12); layer(pick(46, 3), pick((8, 14), (14, 18)), ('sueltos', 'sueltos2'), pick((6, 12), (4, 6)), pick(11, 8), 6, pick(.14, .08), amp=pick(3.5, 2), long=.2, roll=pick(.5, .15))
    front = lambda sd, C, P: ((sd > .5) & (sd < 15) & (k.turn(C) < 80) & (k.turn(C) > 9)) * 1.; layer(pick(190, 26), pick((4, 8), (13, 18)), ('mechon', 'mechon2', 'denso'), pick((.3, 3), (.5, 3)), pick(13, 9), 3, .05, want=front, fade=pick(9, 8))      # the strip between the forehead and the first of those
    # short ones along the hairline
    p, N, C, q = k.roots(pick(260, 26), lambda sd, C, P: ((sd > -1.5) & (sd < 5) & (C[:, 2] > -80)) * 1., r); n = len(p); a = np.clip(r.normal(0, .3, (n, 1)), -.5, .5); base = comb(np.zeros((n, 3)))
    def baby(p, t, l, i): g = k.out(p); T = unit(tang(g, base(p, t, l, i))); return T + np.cross(T, g) * a[i] + g * .10
    Q, m_ = s.grow(p, baby, length=r.uniform(12, 26, n), dive=5); Q, _ = resample(Q, m_, 12); s.ribbons(Q, pick((2.5, 5), (7, 11)), ('corto',), rows=pick(4, 3), depth=5, fade=5, roll=.3, long=.2, col=s.tone(n) * 1.1)
    # the plait: along her back, outside the coat (how far that reaches: pelos/perfil.mjs of the work folder)
    BACK = np.array([(-90, 128), (-100, 128), (-150, 150), (-200, 176), (-250, 187), (-300, 183), (-350, 176), (-400, 171), (-500, 163), (-600, 168), (-700, 175), (-800, 184), (-900, 191), (-1000, 198), (-1150, 208)], float)[::-1]; y = np.linspace(-108, -1000, 240); rr = np.interp(-y, [108, 150, 400, 960, 985, 1000], [17, 21, 19, 12.5, 9, 8]); z = -np.interp(y, *BACK.T) - rr * .55 - 7; z[0:20] = np.interp(np.arange(20), [0, 19], [tie[2] - 8, z[19]]); C = np.stack([0 * y, y, gaussian_filter1d(z, 9, mode='nearest')], 1); T = unit(np.gradient(C, axis=0)); O = unit(np.array([0, 0, -1.]) - T * -T[:, 2:3]); NL = 8
    s.swing = [dict(at=[float(x) for x in C[int(i / NL * 239)]], len=112., parent=i - 1, lim=.45 if i else .5, stiff=2 if not i else 1, drag=.05, out=[0., 0., -1.]) for i in range(NL)]; s.plait(C, O, rr, 15, (0, NL - 1), per=pick(9, 5), k=pick(5, 3)); s.tail(C[-1], T[-1], pick(30, 7), pick((5, 9), (12, 17)), (70, 105), 13, NL - .4, (0, NL - 1), rows=pick(6, 4))
    # two locks that never stay behind the ear
    for q, sg in enumerate((1, -1)):
        n = pick(9, 2); p = k.roots(n, lambda sd, C, P: ((sd > 3) & (sd < 9) & (k.turn(C) > 62) & (k.turn(C) < 74) & (C[:, 1] > 22) & (C[:, 1] < 44) & (C[:, 0] * sg > 0)) * 1., r)[0]; n = len(p); own = r.normal(0, .05, (n, 3)); fall = lambda p, t, l, i: (lambda g: tang(g, np.array([.05 * sg, -1., .10])) + own[i] + g * (.10 * np.cos(l / 34))[:, None])(k.out(p)); Q, m_ = s.grow(p, fall, extra=lambda l, i: 5 + 0 * l, length=r.uniform(110, 160, n), dive=14, K=80); Q, _ = resample(Q, m_, 40); u = np.linspace(0, 1, 40)[None, :, None]; mid = Q.mean(0, keepdims=True); Q = mix(Q, mid + (Q - mid) * .45, ramp(.1, .6, u)); j = len(s.L); s.ribbons(Q, pick((2.5, 5), (6, 8)), ('mechon', 'punta', 'ralo'), rows=pick(12, 9), depth=7, taper=(.7, 1, .7), roll=.35, curl=.4, loose=True)
        for l in s.L[j:]: l['bone'] = np.full(l['row'], float(NL + q)); l['chain'] = (NL + q, NL + q); l['follow'] = ramp(8, 90, l['l'])
        s.swing.append(dict(at=[float(x) for x in Q[:, 6].mean(0)], len=110., parent=-1, lim=.35, stiff=3, drag=.12, out=[float(sg), 0., 0.]))
    B = s.arrays(); s.paint(cover=1, soft=(-4, 7), full=.95, line=(.9, .75), tint=s.col.mean(0) * .9); s.save('madeja.pelo', B, k=2.3)      # k: it hangs over a metre, more than the steps of the file reach


if __name__ == '__main__':
    src, out, level, names = sys.argv[1:5]; FINE = level == 'densa'
    for n in names.split(',') if names != 'todos' else WHO: WHO[n]()
