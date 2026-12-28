# Hair in locks.  python pelo.py <carved heads> name,name...     run after caras.py; writes the part "hair" of each head anew
# A lock is a ribbon that follows a combed line over the shell of the head, with a picture of real strands on it. Combing lines are given in millimetres, as caras.py measures.
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
F32 = np.float32; FEM = 'espe madeja remedios paqui encarna seno vieja'.split()


class Shell:
    """How far the head and its old hair reach in every direction: a sphere above the ears, a column under them."""
    Y0, Z0, NT = 20, -66, 180
    def __init__(s, P, tri, soft=1.3):
        rng = np.random.default_rng(0); A, B, C = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; ar = np.linalg.norm(np.cross(B - A, C - A), axis=1); i = rng.choice(len(tri), 900000, p=ar / ar.sum()); u, v = rng.random((2, len(i))); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; Q = A[i] + (B[i] - A[i]) * u[:, None] + (C[i] - A[i]) * v[:, None]
        t, h, r = s.co(Q); s.NV = int(h.max() / 2) + 3; G = np.zeros((s.NV, s.NT)); np.maximum.at(G, ((h / 2).astype(int).clip(0, s.NV - 1), (t / 2).astype(int) % s.NT), r); hole = G <= 0; ix = distance_transform_edt(np.tile(hole, 3), return_distances=False, return_indices=True); G = np.tile(G, 3)[tuple(ix)]; s.G = gaussian_filter(G, soft, mode='nearest')[:, s.NT:2 * s.NT]; s.G[0] = s.G[0].mean()
    def co(s, Q):
        x, y, z = Q[..., 0], Q[..., 1] - s.Y0, Q[..., 2] - s.Z0; t = np.degrees(np.arctan2(x, z)) % 360; rh = np.hypot(x, z); up = y > 0
        return t, np.where(up, np.degrees(np.arctan2(rh, np.where(up, y, 1))), 90 - y), np.where(up, np.hypot(rh, y), rh)
    def at(s, t, h, lift=0):
        a = (t / 2 - .5) % s.NT; b = np.clip(h / 2 - .5, 0, s.NV - 1.001); i, j = b.astype(int), a.astype(int); fb, fa = b - i, a - j; j1 = (j + 1) % s.NT; R = (s.G[i, j] * (1 - fa) + s.G[i, j1] * fa) * (1 - fb) + (s.G[i + 1, j] * (1 - fa) + s.G[i + 1, j1] * fa) * fb + lift
        T = np.radians(t); e = np.radians(np.minimum(h, 90)); rh = R * np.where(h < 90, np.sin(e), 1); y = np.where(h < 90, R * np.cos(e), 90 - h); return np.stack([np.sin(T) * rh, y + s.Y0, np.cos(T) * rh + s.Z0], -1)
    def on(s, Q, lift=0): t, h, _ = s.co(Q); return s.at(t, h, lift)
    def normal(s, Q):
        t, h, _ = s.co(Q); a, b, c, d = s.at(t + 3, h), s.at(t - 3, h), s.at(t, h + 3), s.at(t, np.maximum(h - 3, .5)); n = np.cross(a - b, d - c); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9; o = np.stack([Q[..., 0], np.maximum(Q[..., 1] - s.Y0, 0), Q[..., 2] - s.Z0], -1); return n * np.sign((n * o).sum(-1, keepdims=True) + 1e-9)


def curve(P, n):
    """n points at even steps along a smooth line through P."""
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** .5)]; T = np.zeros_like(P); T[1:-1] = (P[2:] - P[:-2]) / (d[2:] - d[:-2])[:, None]; T[0], T[-1] = (P[1] - P[0]) / d[1], (P[-1] - P[-2]) / (d[-1] - d[-2]); u = np.linspace(0, d[-1], 160); i = np.clip(np.searchsorted(d, u) - 1, 0, len(P) - 2); h = d[i + 1] - d[i]; t = ((u - d[i]) / h)[:, None]; h = h[:, None]
    C = (2 * t ** 3 - 3 * t ** 2 + 1) * P[i] + (t ** 3 - 2 * t ** 2 + t) * h * T[i] + (-2 * t ** 3 + 3 * t ** 2) * P[i + 1] + (t ** 3 - t ** 2) * h * T[i + 1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; w = np.linspace(0, l[-1], n); return np.stack([np.interp(w, l, C[:, k]) for k in range(3)], 1)


def atlas(path, col, light, seed=1, S=1024, wave=0, grey=0):
    """Eight locks side by side, root above: four thick, two loose, two of a few hairs."""
    K = 3; N = S * K; A = Image.new('L', (N, N)); T = Image.new('L', (N, N), 90); a, t = ImageDraw.Draw(A), ImageDraw.Draw(T); r = np.random.default_rng(seed); W = N / 8
    for c in range(8):
        n = [460, 420, 400, 360, 170, 130, 34, 16][c]; half = W * [.44, .43, .42, .42, .42, .40, .40, .36][c]; cl = r.uniform(-1, 1, 9)
        for k in range(n):
            q = r.normal(0, .42) if c < 4 else r.uniform(-1, 1); q = np.clip(q, -1, 1); tip = cl[np.argmin(np.abs(cl - q))]; L = 1 - (abs(q) ** 2 * .30 + r.random() ** 2 * (.34 if c < 4 else .5)); y = np.linspace((r.random() ** 1.5) * (.075 if c < 4 else .13), L, 26); pull = np.clip((y - .45) / .55, 0, 1) ** 1.6 * .72; x = q * (1 - pull) + tip * pull * .85 + wave * np.sin(y * 13 + c) * .12 + .022 * np.sin(y * r.uniform(4, 11) + r.random() * 6) + r.normal(0, .01); X = (c + .5) * W + np.clip(x, -1.04, 1.04) * half; Y = y * N; g = int(np.clip(r.normal(118, 34), 40, 235)); g = 250 if r.random() < grey else g; w = r.uniform(1.5, 3.6 if c < 4 else 2.8)
            for i in range(25): f = 1 - max(0, (i - 17) / 8); a.line([(X[i], Y[i]), (X[i + 1], Y[i + 1])], fill=int(255 * (.35 + .65 * f)), width=max(1, int(round(w * (.45 + .55 * f))))); t.line([(X[i], Y[i]), (X[i + 1], Y[i + 1])], fill=g, width=max(2, int(round(w + 1))))
    A = np.asarray(A.resize((S, S), Image.BOX), F32) / 255; T = np.asarray(T.resize((S, S), Image.BOX), F32) / 255; y = np.linspace(0, 1, S)[:, None]; A = np.clip(A * 1.15, 0, 1); A[:, ::S // 8] = 0; m = np.clip((T - .16) / .75, 0, 1)[..., None]; C = np.array(col) * (.45 + 1.1 * m) + (np.array(light) - np.array(col)) * (m ** 2.2 * (.35 + .65 * y[..., None])); C = np.where(T[..., None] > .93, .74 * np.ones(3), C) if grey else C; C *= (.72 + .28 * np.clip(y / .22, 0, 1))[..., None]
    hole = A < .04; ix = distance_transform_edt(hole, return_distances=False, return_indices=True); C = C[tuple(ix)]; Image.fromarray(np.uint8(np.clip(np.dstack([C, A]), 0, 1) * 255 + .5), 'RGBA').save(path, compress_level=3)


class Hair:
    def __init__(s, src, name, soft=1.3, seed=7, old=True):
        s.dir = f'{src}/h_{name}'; s.name = name; s.fem = name in FEM; s.eye = np.array([0, 1.612, .029] if s.fem else [0, 1.686, .094]); s.k = 1000 if s.fem else 920; s.rng = np.random.default_rng(seed); s.meta = json.load(open(s.dir + '/meta.json')); s.V, s.N, s.U, s.I = [], [], [], []; s.n = 0
        P, I, J, W, o = [], [], [], [], 0
        # where there is old hair to lie on, neck and chest do not push the new hair out
        for p in s.meta:
            if p == 'beard' or (p == 'hair' and (not old or s.meta[p].get('locks'))): continue
            v = (s.rd(p + '_pos').reshape(-1, 3) - s.eye) * s.k; t = s.rd(p + '_idx', np.uint32).reshape(-1, 3); t = t if p == 'hair' or 'hair' not in s.meta else t[v[t][:, :, 1].min(1) > -105]; P.append(v); I.append(t + o); J.append(s.rd(p + '_joints').reshape(-1, 4)); W.append(s.rd(p + '_weights').reshape(-1, 4)); o += len(v)
        s.P, s.J, s.W = map(np.concatenate, (P, J, W)); s.shell = Shell(s.P, np.concatenate(I), soft); s.tree = cKDTree(s.P)
    def rd(s, k, t=F32): return np.fromfile(f'{s.dir}/{k}.bin', t)

    def lock(s, L, w, col, lift=(.4, 2.5), flare=0, wave=(0, 1, 0), rows=8, twist=0, taper=.55, round_=.16, free=None, ball=None):
        """L: combing line. w: width. col: which of the eight pictures. lift: how far off the shell at the root and at the tip."""
        r = s.rng; C = curve(L, rows); norm = s.shell.normal if ball is None else (lambda q: (q - ball) / np.linalg.norm(q - ball, axis=-1, keepdims=True)); u = np.linspace(0, 1, rows); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); n0 = norm(C); B = np.cross(T, n0); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9; ph = r.random() * 6.3; off = wave[0] * np.sin(u * wave[1] * 6.283 + ph) * (.25 + .75 * u); C = C + B * off[:, None]
        l = lift[0] + (lift[1] - lift[0]) * u + flare * np.clip((u - .72) / .28, 0, 1) ** 2 + wave[2] * np.sin(u * wave[1] * 6.283 + ph + 1.6) * (.2 + .8 * u); Q = C if ball is not None else s.shell.on(C, 0) if free is None else C * free[:, None] + s.shell.on(C, 0) * (1 - free[:, None]); Q = Q + norm(Q) * l[:, None]
        T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); n = norm(Q); n -= T * (n * T).sum(1, keepdims=True); n /= np.linalg.norm(n, axis=1, keepdims=True); B = np.cross(T, n); tw = np.radians(twist) * (.4 + .6 * u) + np.radians(r.normal(0, 7)); B = B * np.cos(tw)[:, None] + n * np.sin(tw)[:, None]; hw = w / 2 * (.72 + .28 * np.clip(u / .18, 0, 1)) * (1 - (1 - taper) * u ** 2.2); E = B * hw[:, None]; M = Q + n * (w * round_ * np.sin(np.pi * np.clip(u * .8 + .12, 0, 1)))[:, None]
        V = np.stack([Q - E, M, Q + E], 1).reshape(-1, 3); nb = np.cross(B, T); nb *= np.sign((nb * n).sum(1, keepdims=True)); N = np.stack([n * .78 + nb * .3 - B * .30, n * .78 + nb * .3, n * .78 + nb * .3 + B * .30], 1).reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True); fl = r.random() < .5; e = .012; x = np.array([col / 8 + e, col / 8 + .0625, (col + 1) / 8 - e]); x = x[::-1] if fl else x; UV = np.stack([np.tile(x, rows), np.repeat(.004 + u * .985, 3)], 1)
        i = np.arange(rows - 1)[:, None] * 3; q = np.concatenate([i + [0, 1, 4], i + [0, 4, 3], i + [1, 2, 5], i + [1, 5, 4]]); s.V.append(V); s.N.append(N); s.U.append(UV); s.I.append(q + s.n); s.n += len(V); return s

    def comb(s, G, n, w=(9, 15), cols=(0, 1, 2, 3), lift=(.5, 2.5), layers=3, cut=(.9, 1.02), spread=.35, ends=(0, 1), root=.10, **k):
        """n locks between neighbouring combing lines G, laid from the innermost to the outermost."""
        r = s.rng; G = np.stack([curve(g, 24) for g in G]); m = len(G) - 1; order = np.arange(n); lay = order * layers // n
        for i in range(n):
            t = np.clip(((i * .6180339 + r.normal(0, .01)) % 1) * (ends[1] - ends[0]) + ends[0], 0, 1) * m; a = min(int(t), m - 1); f = t - a; L = G[a] * (1 - f) + G[a + 1] * f; c = r.uniform(*cut); L = curve(L, 40); L = L[int(r.random() ** 2 * root * 40):max(6, int(40 * min(c, 1)))]; d = r.normal(0, spread, 3) * 3; L = L + d * np.linspace(.3, 1.6, len(L))[:, None]; b = lay[i] / max(1, layers - 1); s.lock(L, r.uniform(*w), int(r.choice(cols)), (lift[0] + b * 1.3 + r.random() * .5, lift[1] * (.35 + .65 * b) + r.normal(0, .5)), **k)
        return s

    def bun(s, c, r, n=40, w=(9, 13), flat=.8, turns=.55):
        """A knot of hair: locks wound round a ball."""
        g = s.rng; c = np.array(c, float)
        for i in range(n):
            a0 = g.random() * 6.283; e0 = np.arcsin(g.uniform(-.9, .9)); tilt = g.normal(0, .35); a = a0 + np.linspace(0, turns * 6.283, 14); e = e0 + tilt * np.sin(np.linspace(0, 3.1, 14)); R = r * (1 + g.uniform(-.06, .08)); P = np.stack([np.cos(a) * np.cos(e) * R, np.sin(a) * np.cos(e) * R, np.sin(e) * R * flat], 1) + c; s.lock(P, g.uniform(*w), int(g.integers(0, 4)), (0, 1.0), rows=10, taper=.8, ball=c)
        for i in range(6): a = g.random() * 6.283; P = c + np.stack([np.cos(a + np.linspace(0, .9, 6)) * r * np.linspace(1, 1.3, 6), np.sin(a + np.linspace(0, .9, 6)) * r * np.linspace(1, 1.3, 6), np.linspace(0, -6, 6)], 1); s.lock(P, 7, 7, (0, 1), rows=6, ball=c)
        return s

    def save(s, col, light, wave=0, grey=0, seed=1):
        V, N, U, I = map(np.concatenate, (s.V, s.N, s.U, s.I)); f = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); bad = (f * N[I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]; d, j = s.tree.query(V, k=3); w = 1 / (d + 1.0); w /= w.sum(1, keepdims=True); J, W = np.zeros((len(V), 4), F32), np.zeros((len(V), 4), F32)
        for i in range(len(V)):
            D = {}
            for a, b in zip(j[i], w[i]):
                for q, z in zip(s.J[a], s.W[a]):
                    if z > 0: D[q] = D.get(q, 0) + z * b
            T = sorted(D.items(), key=lambda x: -x[1])[:4]; tot = sum(z for _, z in T); J[i, :len(T)] = [q for q, _ in T]; W[i, :len(T)] = [z / tot for _, z in T]
        for f in os.listdir(s.dir):
            if f.startswith('hair_'): os.remove(f'{s.dir}/{f}')
        w = lambda k, a: a.tofile(f'{s.dir}/hair_{k}.bin'); w('pos', (V / s.k + s.eye).astype(F32)); w('nrm', N.astype(F32)); w('uv', U.astype(F32)); w('idx', I.astype(np.uint32)); w('joints', J); w('weights', W); atlas(s.dir + '/hair_c.png', col, light, seed, wave=wave, grey=grey); s.meta['hair'] = {'morphs': [], 'tex': ['c'], 'color': 0, 'locks': True}; json.dump(s.meta, open(s.dir + '/meta.json', 'w')); print('HAIR', s.name, len(I), 'tris', len(s.V), 'locks', flush=True)


M = lambda G: [[(-x, y, z) for x, y, z in g] for g in G]


def espe(h):
    """A bob she cuts herself, with the kitchen scissors, parted on her right; the long side falls over one eye when she bends to a lock."""
    L = [[(-20, 72, 24), (6, 74, 38), (38, 52, 32), (62, 16, 12), (73, -26, -6), (73, -64, -10), (66, -92, -8)], [(-20, 92, 2), (20, 98, 8), (62, 62, -4), (84, 12, -24), (88, -40, -32), (80, -92, -30)], [(-16, 110, -40), (30, 108, -40), (76, 70, -50), (93, 10, -66), (94, -48, -70), (84, -102, -62)], [(-10, 117, -88), (30, 112, -95), (72, 72, -108), (88, 10, -118), (87, -50, -116), (77, -108, -100)], [(-2, 110, -125), (20, 95, -150), (40, 50, -175), (50, 0, -180), (47, -60, -168), (40, -112, -140)], [(-2, 108, -128), (0, 90, -160), (0, 45, -188), (0, -5, -190), (0, -62, -175), (0, -114, -145)]]
    R = [[(-21, 72, 24), (-42, 60, 22), (-62, 30, 6), (-75, -6, -14), (-78, -44, -22), (-71, -86, -18)], [(-21, 92, 2), (-50, 78, 2), (-76, 36, -18), (-86, -10, -34), (-87, -50, -40), (-79, -94, -34)], [(-18, 110, -40), (-52, 92, -42), (-84, 48, -60), (-94, 0, -72), (-93, -52, -74), (-83, -102, -64)], [(-12, 117, -88), (-46, 98, -98), (-78, 52, -116), (-88, 0, -122), (-86, -54, -118), (-76, -108, -100)], [(-4, 110, -125), (-24, 92, -150), (-42, 46, -175), (-50, -4, -180), (-47, -62, -168), (-40, -112, -140)], L[-1]]
    for G in (L, R): h.comb(G, 105, (12, 19), lift=(.6, 3.6), layers=4, cut=(.90, 1.0), flare=2.2, wave=(1.3, .8, .6), rows=8, root=.03); h.comb(G, 26, (9, 14), (4, 5), (2.2, 5.5), 2, (.8, 1.0), .9, flare=4, wave=(2.6, 1.0, 1.4), rows=8)
    h.comb(L[:3], 34, (9, 14), (0, 1, 2, 4), (1.2, 4.5), 3, (.72, .98), .8, flare=3, wave=(2.0, .7, 1.0), ends=(0, .55), root=.03); h.comb(L, 14, (10, 16), (6, 7), (3, 8), 2, (.8, 1), 1.4, flare=6, wave=(4, 1.2, 2)); h.comb(R, 12, (10, 16), (6, 7), (3, 8), 2, (.8, 1), 1.4, flare=6, wave=(4, 1.2, 2))
    h.save((.170, .122, .098), (.43, .295, .20))


def madeja(h):
    """Never cut since the doors were shut. Parted in the middle and left alone."""
    L = [[(1, 67, 30), (24, 67, 30), (50, 51, 14), (70, 24, -14), (81, -14, -44), (88, -66, -80), (92, -124, -124), (92, -200, -166), (88, -276, -186), (82, -332, -190)], [(1, 84, 14), (34, 82, 12), (66, 52, -10), (83, 10, -42), (91, -48, -82), (99, -112, -122), (104, -194, -166), (102, -276, -190), (94, -346, -196)], [(1, 106, -20), (42, 98, -26), (78, 54, -48), (92, 0, -78), (100, -66, -98), (112, -140, -112), (120, -220, -120), (112, -300, -124), (100, -356, -124)], [(1, 117, -66), (42, 106, -78), (74, 60, -108), (84, 0, -134), (88, -70, -150), (94, -146, -166), (96, -226, -176), (88, -304, -180), (78, -358, -178)], [(1, 112, -108), (30, 96, -134), (48, 48, -168), (52, -8, -184), (54, -76, -194), (56, -150, -208), (56, -230, -220), (50, -306, -226), (44, -360, -222)], [(0, 108, -120), (0, 90, -150), (0, 44, -186), (0, -12, -200), (0, -80, -210), (0, -154, -224), (0, -232, -238), (0, -308, -244), (0, -362, -238)]]
    for G in (L, M(L)): h.comb(G, 105, (14, 23), lift=(.5, 4.0), layers=4, cut=(.86, 1.0), wave=(3.0, 1.6, 1.4), rows=12, flare=1, root=.012); h.comb(G, 30, (11, 17), (4, 5), (1.8, 6), 2, (.6, .97), .9, wave=(5, 2.0, 2.4), rows=12, root=.03); h.comb(G, 14, (12, 18), (6, 7), (2.5, 9), 2, (.7, 1), 1.5, wave=(7, 2.0, 4), rows=12, root=.05)
    h.comb([L[0], L[1]], 14, (9, 13), (0, 1, 4), (.8, 3.4), 2, (.9, 1), .5, wave=(2.6, 1.7, 1.2), rows=12, ends=(0, .5), root=.012); h.comb(M([L[0], L[1]]), 14, (9, 13), (0, 1, 4), (.8, 3.4), 2, (.9, 1), .5, wave=(2.6, 1.7, 1.2), rows=12, ends=(0, .5), root=.012); h.save((.130, .104, .104), (.34, .265, .245), seed=2)


def seno(h):
    """Drawn back so tight that it teaches, and pinned."""
    L = [[(0, 69, 30), (0, 108, -8), (0, 118, -70), (0, 92, -140), (0, 40, -180), (0, -4, -188)], [(30, 65, 24), (44, 94, -20), (46, 98, -80), (34, 74, -142), (16, 28, -178), (4, -8, -187)], [(56, 46, 2), (70, 66, -44), (70, 62, -98), (48, 40, -150), (20, 10, -180), (6, -14, -187)], [(70, 16, -20), (80, 26, -60), (78, 22, -106), (54, 8, -156), (22, -8, -180), (7, -20, -186)], [(72, -30, -84), (74, -20, -108), (62, -20, -142), (40, -24, -166), (18, -26, -180), (6, -26, -184)], [(48, -72, -120), (42, -58, -140), (30, -44, -160), (14, -34, -176), (6, -30, -182), (2, -28, -184)]]
    for G in (L, M(L)): h.comb(G, 80, (11, 17), lift=(.3, 2.0), layers=3, cut=(.97, 1), spread=.25, wave=(.8, 1.0, .3), rows=8, taper=.8, root=.06); h.comb(G, 14, (7, 11), (5, 6), (1.0, 4), 2, (.6, .95), 1.0, wave=(2.5, 1.2, 1.5), rows=8, root=.2)
    h.bun((0, -22, -204), 31).save((.175, .145, .130), (.46, .41, .37), grey=.05, seed=3)


def tieso(h):
    """Long behind, as in the portrait of a grandfather he owes money to; brushed over the ears with water."""
    L = [[(-26, 70, 30), (0, 82, 26), (40, 74, 14), (68, 44, -16), (84, 4, -46), (84, -34, -74), (76, -66, -96)], [(-26, 92, 0), (12, 104, -6), (56, 84, -26), (84, 40, -54), (94, -6, -80), (88, -48, -100), (76, -80, -114)], [(-22, 108, -40), (20, 112, -52), (64, 84, -76), (88, 36, -100), (92, -14, -118), (82, -58, -130), (70, -88, -134)], [(-14, 108, -90), (20, 100, -106), (52, 70, -132), (66, 22, -150), (66, -30, -158), (60, -70, -158), (52, -96, -154)], [(-4, 100, -118), (8, 84, -142), (20, 50, -166), (26, 6, -176), (28, -40, -174), (26, -78, -168), (24, -100, -160)]]
    R = [[(-27, 70, 30), (-46, 62, 20), (-68, 36, -10), (-82, 2, -40), (-86, -28, -66), (-80, -56, -88), (-74, -76, -100)], [(-27, 92, 0), (-54, 82, -10), (-80, 46, -38), (-93, 4, -66), (-90, -38, -92), (-82, -68, -108), (-74, -88, -116)], [(-23, 108, -40), (-54, 92, -56), (-82, 48, -84), (-92, 0, -108), (-86, -46, -124), (-76, -76, -132), (-68, -94, -134)], [(-15, 108, -90), (-36, 90, -110), (-58, 52, -138), (-66, 4, -152), (-64, -42, -158), (-56, -78, -156), (-50, -98, -152)], L[-1]]
    for G in (L, R): h.comb(G, 80, (12, 18), lift=(.6, 3.2), layers=4, cut=(.88, 1), flare=2.5, wave=(2.2, 1.0, .9), rows=8); h.comb(G, 20, (9, 14), (4, 5, 6), (2.0, 6), 2, (.7, 1), 1.0, flare=5, wave=(4, 1.2, 2), rows=8)
    h.save((.34, .33, .32), (.70, .68, .65), grey=.12, seed=4)


OLD = {'seno': False}
if __name__ == '__main__':
    src, names = sys.argv[1:3]
    for n in names.split(','): globals()[n](Hair(src, n, old=OLD.get(n, True)))
