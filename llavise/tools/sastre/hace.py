"""Drape -> what the game loads.   python hace.py <body.npz> <pattern file>.<garment> <folder of drapes> <folder out> [picture size]
The light mesh is cut from the same pattern as the drape, so every point of it, and every point of its picture, knows its exact place on the fine cloth: nothing is projected and nothing can miss.
Writes <out>/<garment>/: arrays of each level, n.png (normals), ao.png, meta.json. mete.mjs packs them. Format: handoff/personajes/ROPA.md"""
import importlib, json, os, sys, time, numpy as np
A = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [A, A + '/prendas']
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter
from cuerpo import Cuerpo, cerca, normales, vecinos
from patron import donde, largo, dentro as _dentro

LIP = .010   # the hem is turned in this much


def alisa(X, T, n=4):
    """takes out what the solver leaves at the size of its own triangles, without shrinking"""
    K = vecinos(T, len(X)); X = X.copy()
    for _ in range(n): X += .5 * (K @ X - X); X -= .52 * (K @ X - X)
    return X


def fuera(X, C, d=.003, veces=3):
    """nothing of the garment inside the body"""
    X = X.copy()
    for _ in range(veces):
        t, w, _d = cerca(X, C.X, C.F); f = (C.X[C.F[t]] * w[..., None]).sum(1); n = (C.N[C.F[t]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); s = ((X - f) * n).sum(1); k = (s < (d if _ else 3 * d)) & (_d < .03); X[k] += n[k] * (d - s[k] if _ else d + np.maximum(s[k], 0) * 2 / 3 - s[k])[:, None]   # first pass: what lay between 0 and 3 d goes to d..3 d, so that two layers keep their order
    return X


def tapa(X, T, W, capas, d=.0025, veces=6):
    """a wide triangle can cut through a bent elbow although its corners lie outside: its middle and the middles of its sides are looked at too, and its corners go out as far as they lack. capas: what must stay inside, [(points, triangles, normals)]; W: which points are one"""
    X = X.copy(); b = np.array([[.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1, 1, 1]]) / [[1], [1], [1], [3]]; n = W.max() + 1; T = T[(W[T][:, 0] != W[T][:, 1]) & (W[T][:, 1] != W[T][:, 2]) & (W[T][:, 0] != W[T][:, 2])]
    for _ in range(veces):
        S = np.zeros((n, 3)); m = np.zeros(n)
        for Y, t, Q in capas:
            for c in b:
                p = (X[T] * c[:, None]).sum(1); a, w, dd = cerca(p, Y, t); f = (Y[t[a]] * w[..., None]).sum(1); q = (Q[t[a]] * w[..., None]).sum(1); q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-20); s = ((p - f) * q).sum(1); k = np.flatnonzero((s < d) & (dd < .03))
                for j in range(3):
                    v = W[T[k, j]]; g = (d - s[k]) * (c[j] > 0); o = np.argsort(g); r = g[o] > m[v[o]]; m[v[o][r]] = g[o][r]; S[v[o][r]] = q[k][o][r] * g[o][r][:, None]
        if m.max() < 2e-4: break
        X += S[W]
    return X


def oclusion(X, N, T, X2, T2, rayos=128, lejos=.22):
    """shade of the folds at each point: share of the open sky over it, near things count more. The garment and the body cast it, not what is worn on top (it moves)"""
    import warp as wp
    global _k
    if '_k' not in globals():
        @wp.kernel
        def _k(m: wp.uint64, x: wp.array(dtype=wp.vec3), n: wp.array(dtype=wp.vec3), R: int, L: float, o: wp.array(dtype=float)):
            i = wp.tid(); s = wp.rand_init(7, i); a = float(0.); nn = n[i]
            for j in range(R):
                d = wp.normalize(nn + wp.sample_unit_sphere_surface(s) * .999); q = wp.mesh_query_ray(m, x[i] + nn * .0012 + d * .0008, d, L)
                if q.result: a += 1. - q.t / L
            o[i] = 1. - a / float(R)
        globals()['_k'] = _k
    P = np.vstack([X, X2]).astype(np.float32); I = np.vstack([T, T2 + len(X)]).astype(np.int32).ravel(); d = 'cuda:0'; m = wp.Mesh(points=wp.array(P, dtype=wp.vec3, device=d), indices=wp.array(I, dtype=wp.int32, device=d)); o = wp.zeros(len(X), dtype=float, device=d)
    wp.launch(_k, dim=len(X), inputs=[m.id, wp.array(X.astype(np.float32), dtype=wp.vec3, device=d), wp.array(N.astype(np.float32), dtype=wp.vec3, device=d), rayos, lejos, o], device=d); return o.numpy().astype(float)


def pinta(P, T, R):
    """which triangle covers each pixel, and its weights. P in pixels (x right, y down)"""
    q = P[T]; lo = np.floor(q.min(1) - .5).astype(int); hi = np.ceil(q.max(1) + .5).astype(int); s = (hi - lo).max(1) + 1; I = np.full((R, R), -1, np.int32); W = np.zeros((R, R, 3), np.float32); M = np.full((R, R), -9., np.float32)
    for a in (4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 256, 512, 1024, 4096):
        k = np.flatnonzero((s <= a) & (I is not None) & (s > pinta.antes)); pinta.antes = a
        for c in np.array_split(k, max(1, len(k) * a * a // 6_000_000 + 1)):
            if not len(c): continue
            g = np.stack(np.meshgrid(np.arange(a), np.arange(a)), -1).reshape(-1, 2); xy = lo[c][:, None] + g[None]; p = xy + .5; A_, B, C_ = q[c, 0][:, None], q[c, 1][:, None], q[c, 2][:, None]; cr = lambda u, v: u[..., 0] * v[..., 1] - u[..., 1] * v[..., 0]; d = cr(B - A_, C_ - A_); w1 = cr(p - A_, C_ - A_) / d; w2 = cr(B - A_, p - A_) / d; w = np.stack([1 - w1 - w2, w1, w2], -1); mn = w.min(-1); ok = (mn > -.35 / np.maximum(1, s[c][:, None] * .5)) & (xy >= 0).all(-1) & (xy < R).all(-1); i, j = np.nonzero(ok); x, y = xy[i, j, 0], xy[i, j, 1]; v = mn[i, j]; o = np.argsort(v, kind='stable'); x, y, v, i, j = x[o], y[o], v[o], i[o], j[o]; z = v > M[y, x]; x, y, v, i, j = x[z], y[z], v[z], i[z], j[z]; I[y, x] = c[i]; W[y, x] = w[i, j]; M[y, x] = v
    pinta.antes = 0; return I, W
pinta.antes = 0


class Hoja:
    """the picture: every piece with its hems, all at one scale, laid without overlap"""
    def __init__(s, G, R, marg=6, celda=8):
        s.R = R; P = {}
        for n, p in G.p.items(): e = LIP + .002 if any(k in G.meta.get('dobladillo', []) for k, _ in p.b) else 0; P[n] = (p.poly.min(0) - e, p.poly.max(0) + e, p.poly, e)
        s.P = P; lo, hi = 50., 6000.
        for _ in range(18):
            m = (lo + hi) / 2; r = s.cabe(P, m, R, marg, celda); (lo, hi) = (m, hi) if r else (lo, m)
            if r: s.S, s.L = m, r
        s.libre(); s.uso = sum(abs(p.area) for p in G.p.values()) * s.S ** 2 / R ** 2
    @staticmethod
    def cabe(P, m, R, marg, c):
        n = R // c; libre = np.ones((n, n), bool); L = {}; from scipy.signal import fftconvolve
        for k in sorted(P, key=lambda k: -np.prod(P[k][1] - P[k][0])):
            a, b, poly, e = P[k]; best = None
            for g in (0, 1):   # as cut, or a quarter turn
                t = (b - a)[::-1] if g else b - a; w, h = (np.ceil((t * m + 2 * marg) / c)).astype(int)
                if w > n or h > n: continue
                yy, xx = np.mgrid[0:h, 0:w]; q = (np.c_[xx.ravel(), yy.ravel()] + .5) * c - marg; q = q / m; q = np.c_[a[0] + q[:, 1], a[1] + q[:, 0]] if g else np.c_[a[0] + q[:, 0], b[1] - q[:, 1]]
                from patron import dentro, reparte
                pp = np.vstack([poly, poly[:1]]); pp = reparte(pp, max(8, int(largo(pp) / .01))); M = (dentro(q, poly) | (cKDTree(pp).query(q)[0] < e + (marg + c * .75) / m)).reshape(h, w)
                C = fftconvolve((~libre).astype(np.float32), M[::-1, ::-1].astype(np.float32), mode='valid') if h < n or w < n else np.array([[(~libre & M).sum()]]); ys, xs = np.nonzero(C < .5)
                if len(ys): i = np.argmin(ys * 1. + h + xs * .02 + (w * .0)); v = ys[i] + h + xs[i] * .02
                if len(ys) and (best is None or v < best[0]): best = (v, ys[i], xs[i], g, M, h, w)
            if best is None: return None
            _, y, x, g, M, h, w = best; libre[y:y + h, x:x + w] &= ~M; L[k] = (x * c + marg, y * c + marg, g, a, b)
        return L
    def libre(s):
        """a flat place of the picture for what is added on top: buttons, fringe, a strip of shirt"""
        m = np.ones((s.R // 8, s.R // 8), bool); yy, xx = np.mgrid[0:s.R // 8, 0:s.R // 8]; q = (np.c_[xx.ravel(), yy.ravel()] + .5) * 8; d = np.full(len(q), 1e9)
        for k, p in s.P.items(): d = np.minimum(d, np.where(_dentro(q, s(k, p[2])), 0, cKDTree(s(k, np.vstack([p[2], p[2][:1]]))).query(q)[0]))
        s.vacio = q[np.where((np.abs(q - s.R / 2) < s.R / 2 - 20).all(1), d, 0).argmax()]
    def __call__(s, n, V):
        """pattern -> pixels"""
        x, y, g, a, b = s.L[n]; return np.c_[x + (V[:, 1] - a[1]) * s.S, y + (V[:, 0] - a[0]) * s.S] if g else np.c_[x + (V[:, 0] - a[0]) * s.S, y + (b[1] - V[:, 1]) * s.S]


class Fina:
    """the drape, asked by place on the pattern"""
    def __init__(s, q, C, G, debajo=()):
        s.q = q; s.debajo = [(X, T, normales(X, T)) for X, T in [(C.X, C.F)] + list(debajo)]; s.T, s.TV, s.V, s.W, s.pz = q['T'], q['TV'], q['V'], q['W'], q['pz']; s.nom = [str(x) for x in q['piezas']]; s.X = alisa(fuera(q['X'], C, G.meta.get('piel', .003)), s.T); s.N = normales(s.X, s.T); s.de = {n: np.flatnonzero(s.pz == i) for i, n in enumerate(s.nom)}; s.Tu, s.Tv = s.hilos()
    def hilos(s):
        """which way the weft and the thread run at each point of each piece, as long as they are stretched there"""
        a, b = s.V[s.TV[:, 1]] - s.V[s.TV[:, 0]], s.V[s.TV[:, 2]] - s.V[s.TV[:, 0]]; d = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; p, q = s.X[s.T[:, 1]] - s.X[s.T[:, 0]], s.X[s.T[:, 2]] - s.X[s.T[:, 0]]; u, v = p * b[:, 1:] - q * a[:, 1:], q * a[:, :1] - p * b[:, :1]; o = []
        for f in (u, v): g = np.zeros((len(s.V), 3)); [np.add.at(g, s.TV[:, k], f * np.sign(d)[:, None]) for k in range(3)]; o.append(g / np.maximum(np.bincount(s.TV.ravel(), np.repeat(np.abs(d), 3), len(s.V)), 1e-12)[:, None])
        return o
    def __call__(s, n, P, *campos):
        t = s.de[n]; i, w = donde(s.V, s.TV[t], P); return [(f[(s.TV if f is s.Tu or f is s.Tv else s.T)[t[i]]] * (w[..., None] if f.ndim > 1 else w)).sum(1) for f in campos]


def nivel(G, F, h, dens=None, niv=0):
    """one level: the pattern cut again with triangles as wide as h, laid on the drape, hems turned in. Points are split where the picture is cut"""
    M = G.malla(h, dens); n = len(M['V']); X = np.zeros((n, 3)); piel = G.meta.get('dobladillo', []); pn = np.empty(n, object)
    for k, (o, m) in M['of'].items(): X[o:o + m] = F(k, M['V'][o:o + m], F.X)[0]; pn[o:o + m] = k
    c = np.bincount(M['W']); Xw = np.stack([np.bincount(M['W'], X[:, i]) for i in range(3)], 1) / c[:, None]; Nw = normales(Xw, M['T']); X, N, V, T = Xw[M['W']], Nw[M['W']], M['V'], M['TV']; W = M['W'].copy(); lab = np.zeros(n, bool); XX, NN, VV, TT, PP, LL, WW, base = [X], [N], [V], [T], [pn], [lab], [W], n
    for k, p in G.p.items(): # the hem: down to the edge, round it, and 1 cm up inside
        for e, _ in p.b:
            if e not in piel: continue
            i = M['I'][k, e]; v = V[i]; d = np.gradient(v, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.sign(p.area); out = np.c_[d[:, 1], -d[:, 0]] * s; x1, n1 = F(k, v - out * LIP, F.X, F.N); n1 /= np.linalg.norm(n1, axis=1, keepdims=True); m = len(i)
            XX += [X[i], x1 - n1 * .0028]; NN += [-N[i], -n1]; VV += [v, v + out * LIP]; PP += [np.array([k] * 2 * m, object)]; LL += [np.ones(2 * m, bool)]; WW += [W[i], W[i]]; a = base + np.arange(m - 1); b = a + m; t = np.vstack([np.c_[a, a + 1, b + 1], np.c_[a, b + 1, b]]); TT.append(t[:, ::-1] if s > 0 else t); base += 2 * m
    B = dict(X=np.vstack(XX), N=np.vstack(NN), V=np.vstack(VV), T=np.vstack(TT), p=np.concatenate(PP), lip=np.concatenate(LL), W=np.concatenate(WW)); m = len(B['V']); B['uv1'], B['zona'], B['nT'], B['nV'] = B['V'].copy(), G.meta['zona'](B) if 'zona' in G.meta else np.zeros(m), len(B['T']), m
    for k in set(B['p'][np.linalg.norm(B['N'], axis=1) < .5]): q = (B['p'] == k) & (np.linalg.norm(B['N'], axis=1) < .5); n1 = F(k, B['V'][q], F.N)[0]; B['N'][q] = n1 / np.maximum(np.linalg.norm(n1, axis=1, keepdims=True), 1e-9)     # two triangles back to back at a seam leave no normal: that of the fine cloth
    # wide triangles cut corners: what is worn over other garments is lifted more, the further the level and the more layers are below; and what lies on another piece of the same garment (collar, lapel, pocket: G.meta['encima'](piece, places) in metres) too
    up = G.meta.get('alza', (.0015, .0045, .014))[min(niv, 2)] * len(G.meta.get('capas', [])); alza = lambda k, P: up + (G.meta['encima'](k, P) * (1, 1.8, 3.5)[min(niv, 2)] if 'encima' in G.meta else np.zeros(len(P)))
    for k in G.p: q = B['p'] == k; B['X'][q] += B['N'][q] * (np.where(B['lip'][q], -1, 1) * alza(k, B['V'][q]))[:, None]
    if niv: B['X'] = tapa(B['X'], B['T'], B['W'], F.debajo[:1])
    for e in [q for q in (G.meta['extras'](G, F, niv, M, X) if 'extras' in G.meta else []) + (G.meta['adornos'](G, F, niv) if 'adornos' in G.meta else []) if len(q['T'])]: # what is laid on top: V is the place of the pattern that carries each point
        pp = np.array(e['p'], object) if len(np.shape(e['p'])) else np.array([e['p']] * len(e['X']), object); e['X'] = e['X'].copy()
        for k in set(pp): q = pp == k; n1 = F(k, e['V'][q], F.N)[0]; e['X'][q] += n1 / np.linalg.norm(n1, axis=1, keepdims=True) * alza(k, e['V'][q])[:, None]
        mg = e.get('fuera', .003)   # how far outside the body and what is worn below
        if mg:
            for Y, t, Q in F.debajo:
                for _ in range(2): a, w, dd = cerca(e['X'], Y, t); f = (Y[t[a]] * w[..., None]).sum(1); n1 = (Q[t[a]] * w[..., None]).sum(1); s = ((e['X'] - f) * n1).sum(1); z = (s < mg) & (dd < .05); e['X'][z] += n1[z] * (mg - s[z])[:, None]
        m = len(B['X']); k = len(e['X']); B['T'] = np.vstack([B['T'], e['T'] + m]); B['W'] = np.r_[B['W'], B['W'].max() + 1 + np.arange(k)]; B['lip'] = np.r_[B['lip'], np.zeros(k, bool)]; B['p'] = np.r_[B['p'], np.array(e['p'], object) if len(np.shape(e['p'])) else np.array([e['p']] * k, object)]; B['zona'] = np.r_[B['zona'], np.full(k, e.get('zona', 0))]
        for q in ('X', 'N', 'V'): B[q] = np.vstack([B[q], e[q]])
        B['uv1'] = np.vstack([B['uv1'], e.get('uv1', e['V'])])
    return B


def une(L):
    """several small meshes as one"""
    o = {}; b = 0
    for e in L: e['T'] = e['T'] + b; b += len(e['X'])
    for q in ('X', 'N', 'V', 'T', 'uv1'): o[q] = np.vstack([e[q] for e in L])
    return o


def botones(F, pieza, P, r=.006, alto=.0042, zona=0, lados=8):
    """small domes at the points P of a piece"""
    x, n, u = F(pieza, P, F.X, F.N, F.Tu); n /= np.linalg.norm(n, axis=1, keepdims=True); u -= n * (u * n).sum(1, keepdims=True); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(n, u); a = np.arange(lados) * 2 * np.pi / lados; L = []
    for i in range(len(P)):
        X, N, Q = [], [], []
        for q, z in ((1, -.12), (.78, .68)): d = np.cos(a)[:, None] * u[i] + np.sin(a)[:, None] * v[i]; X.append(x[i] + d * r * q + n[i] * alto * z); m = d * (.95 if q == 1 else .6) + n[i] * (.35 if q == 1 else .8); N.append(m / np.linalg.norm(m, axis=1, keepdims=True)); Q.append(P[i] + np.c_[np.cos(a), np.sin(a)] * r * q)
        X.append(x[i][None] + n[i] * alto); N.append(n[i][None]); Q.append(P[i][None]); k = np.arange(lados); j = (k + 1) % lados; T = np.vstack([np.c_[k, j, j + lados], np.c_[k, j + lados, k + lados], np.c_[k + lados, j + lados, np.full(lados, 2 * lados)]]); L.append(dict(X=np.vstack(X), N=np.vstack(N), uv1=np.vstack(Q), V=np.repeat(P[i][None], 2 * lados + 1, 0), T=T))
    return dict(une(L), p=pieza, zona=zona)


def asoma(F, G, M, bordes, dentro=.022, fuera=.010, hueco=.0035, zona=1, cae=0., aparta=0.):
    """a strip of what is worn below, showing past an edge: the shirt at the cuff, the band inside a collar. bordes: 'piece.edge' one after another"""
    L = []
    for b in bordes:
        k, e = b.split('.'); i = M['I'][k, e]; v = M['V'][i]; d = np.gradient(v, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.sign(G.p[k].area); out = np.c_[d[:, 1], -d[:, 0]] * s; w = v - out * dentro; x0, n0 = F(k, w, F.X, F.N); x1, n1, tu, tv = F(k, v, F.X, F.N, F.Tu, F.Tv); q = tu * out[:, :1] + tv * out[:, 1:]; q /= np.linalg.norm(q, axis=1, keepdims=True); n0, n1 = [z / np.linalg.norm(z, axis=1, keepdims=True) for z in (n0, n1)]; m = len(i); a = np.arange(m - 1)
        X = np.vstack([x0 - n0 * hueco, x1 - n1 * hueco, x1 - n1 * (hueco + cae) + q * fuera, x1 - n1 * (hueco + .0022 + cae) + q * fuera, x1 - n1 * (hueco + .0022)]); N = np.vstack([n0, n1, n1 * .8 + q * .6, -n1 * .8 + q * .6, -n1]); uv = np.vstack([w, v, v + out * fuera, v + out * (fuera + .002), v + out * (2 * fuera)]); T = np.vstack([t for r in range(4) for t in (np.c_[a, a + 1, a + 1 + m] + r * m, np.c_[a, a + 1 + m, a + m] + r * m)]); T = T[:, ::-1] if s > 0 else T; L.append(dict(X=X, N=N / np.linalg.norm(N, axis=1, keepdims=True), uv1=uv, V=np.tile(v, (5, 1)), T=T)); L[-1]['pp'] = np.array([k] * 5 * m, object)
    pp = np.concatenate([e.pop('pp') for e in L]); return dict(une(L), p=pp, zona=zona, fuera=aparta)


def solapa(F, G, M, bordes, ancho=.036, alto=.004, pico=.35, niv=0, zona=0):
    """a small collar turned down flat over the garment: it is laid on the finished cloth, following it at a height, so it neither springs up nor sinks in. bordes: the neck line, 'piece.edge' one after another from one end to the other (the collar goes from there into the pieces); pico: how much the ends open into points"""
    W = [(0, -.001), (.0005, alto * 1.7), (.007, alto * 1.9), (.017, alto * 1.35), (.027, alto * 1.1), (1, alto), (1, .0004)]; W = [W[i] for i in ([0, 1, 2, 3, 4, 5, 6], [0, 1, 3, 5], [1, 5])[min(niv, 2)]]; C_ = []
    for b in bordes:
        k, e = b.split('.'); v = M['V'][M['I'][k, e]]; d = np.gradient(v, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.sign(G.p[k].area); den = -np.c_[d[:, 1], -d[:, 0]] * s; C_.append([k, v, den, F(k, v, F.X)[0]])
    if len(C_) > 1 and min(np.linalg.norm(C_[0][3][0] - C_[1][3][j]) for j in (0, -1)) < min(np.linalg.norm(C_[0][3][-1] - C_[1][3][j]) for j in (0, -1)): C_[0] = [C_[0][0]] + [a[::-1] for a in C_[0][1:]]
    for a, b in zip(C_, C_[1:]):
        if np.linalg.norm(b[3][0] - a[3][-1]) > np.linalg.norm(b[3][-1] - a[3][-1]): b[1:] = [q[::-1] for q in b[1:]]
    lar = [largo(c[1]) for c in C_]; tot = sum(lar); L = np.concatenate([o + np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[1], axis=0), axis=1))] for o, c in zip(np.r_[0, np.cumsum(lar)], C_)]); pp = np.concatenate([[c[0]] * len(c[1]) for c in C_]).astype(object); v = np.vstack([c[1] for c in C_]); den = np.vstack([c[2] for c in C_]); lon = np.concatenate([[q] * len(c[1]) for q, c in enumerate(C_)])
    x0 = np.vstack([c[3] for c in C_]); lado = np.zeros_like(v)
    for q in range(len(C_)): m = lon == q; lado[m] = np.gradient(v[m], axis=0); lado[m] /= np.linalg.norm(lado[m], axis=1, keepdims=True)
    ab = np.clip(1 - L / .03, 0, 1) - np.clip(1 - (tot - L) / .03, 0, 1); X, V, Nn = [], [], []
    for w, h in W:
        w = min(w, ancho) if w < 1 else ancho; P = v + den * w + lado * (ab * (pico * w + .0015))[:, None]; x = np.zeros_like(x0); n = np.zeros_like(x0)
        for k in set(pp): m = pp == k; x[m], n[m] = F(k, P[m], F.X, F.N)
        for j in np.flatnonzero(lon[1:] != lon[:-1]): x[j] = x[j + 1] = (x[j] + x[j + 1]) / 2; n[j] = n[j + 1] = n[j] + n[j + 1]
        n /= np.linalg.norm(n, axis=1, keepdims=True); X.append(x + n * h); V.append(P); Nn.append(n)
    m, r = len(L), len(W); a = np.arange(m - 1); a = a[lon[1:] == lon[:-1]]; T = np.vstack([t for q in range(r - 1) for t in (np.c_[a, a + 1, a + 1 + m] + q * m, np.c_[a, a + 1 + m, a + m] + q * m)]); X = np.vstack(X); cara = np.vstack(Nn); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]])
    if (g * cara[T[:, 0]]).sum() < 0: T, g = T[:, ::-1], -g   # the right side looks away from the garment
    N = np.zeros_like(X); [np.add.at(N, T[:, k], g) for k in range(3)]
    for j in np.flatnonzero(lon[1:] != lon[:-1]):
        for q in range(r): N[q * m + j] = N[q * m + j + 1] = N[q * m + j] + N[q * m + j + 1]
    return dict(X=X, N=N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-20), V=np.vstack(V), uv1=np.vstack(V), T=T, p=np.tile(pp, r), zona=zona, fuera=False)


def fleco(F, G, borde, n, largo_=.08, ancho=.8, zona=0, semilla=3):
    """fringe: n threads that hang from an open edge, each a narrow strip that narrows and strays a little"""
    k, e = borde.split('.'); from patron import reparte; v = reparte(G.p[k].borde(e), n); g = np.random.default_rng(semilla); c = (v[1:] + v[:-1]) / 2; s = np.sign(G.p[k].area); x, nn, tu, tv = F(k, c, F.X, F.N, F.Tu, F.Tv); d = np.gradient(v, axis=0)[:-1]; d /= np.linalg.norm(d, axis=1, keepdims=True); out = np.c_[d[:, 1], -d[:, 0]] * s; q = tu * out[:, :1] + tv * out[:, 1:]; q /= np.linalg.norm(q, axis=1, keepdims=True); q = q * .5 + np.array([0, -.5, 0]); q /= np.linalg.norm(q, axis=1, keepdims=True); l = tu * d[:, :1] + tv * d[:, 1:]; l *= largo(v) / n / 2 * ancho; L = []
    for i in range(n):
        z = g.normal(size=3) * .006; X, N = [], []
        for t, w in ((-.04, 1), (.35, .9), (.7, .75), (1, .35)): p = x[i] + q[i] * largo_ * t * (1 + .06 * z[0] / .006 * t) + z * t * t; X += [p - l[i] * w, p + l[i] * w]; N += [nn[i], nn[i]]
        a = np.arange(3) * 2; T = np.vstack([np.c_[a, a + 1, a + 3], np.c_[a, a + 3, a + 2]]); T = T[:, ::-1] if s > 0 else T; X = np.array(X); L.append(dict(X=X, N=np.array(N) / np.linalg.norm(nn[i]), V=np.repeat(c[i][None], 8, 0), uv1=c[i] + np.array([[j % 2 * .003, -(j // 2) * .027] for j in range(8)]), T=T))
    return dict(une(L), p=k, zona=zona)


def costuras(G, h_, S):
    """relief sewn into the cloth, in metres, as a function of the place on the piece: seams sink, hems carry a stitched line. Gives points of each kind of line"""
    L = {k: [] for k in G.p}; dob = G.meta.get('dobladillo', []); cos = {tuple(x) for a, b, _ in G.c for x in (a, b)}
    for k, p in G.p.items():
        for e, q in p.b: L[k].append((q, 'nada' if f'{k}.{e}' in G.meta.get('sin_costura', []) else 'cose' if (k, e) in cos else 'dobla' if e in dob else 'canto', e))
    return L


def relieve(G, k, P, L):
    """height at the pattern points P of piece k"""
    from patron import reparte
    h = np.zeros(len(P))
    for q, tipo, e in L[k]:
        r = reparte(q, max(4, int(largo(q) / .0008))); s = np.linspace(0, largo(q), len(r)); D, i = cKDTree(r).query(P, distance_upper_bound=.02); m = np.isfinite(D); d, t = D[m], s[i[m]]; z = np.zeros(m.sum())
        punt = lambda c, paso=.0032, a=.00035: a * np.exp(-((d - c) / .0007) ** 2) * np.clip(np.sin(t / paso * 2 * np.pi) * 1.6 + .5, 0, 1) - a * 1.3 * np.exp(-((d - c) / .0016) ** 2)
        if tipo == 'cose': z -= .00055 * np.exp(-(d / .0019) ** 2); z += .0003 * np.exp(-((d - .006) / .004) ** 2)
        elif tipo == 'dobla': z += .0005 / (1 + np.exp((d - LIP) / .0006)); z += punt(LIP - .0015)
        h[m] += z
    if 'relieve' in G.meta: h += G.meta['relieve'](G, k, P)
    return h


def cuece(G, F, B, H, C, ao):
    """picture of the fine cloth as seen from the light mesh"""
    R = H.R; uv = np.zeros((len(B['V']), 2))
    for k in G.p: m = B['p'] == k; uv[m] = H(k, B['V'][m])
    B['px'] = uv; B['px'][B['nV']:] = H.vacio; I, w = pinta(uv, B['T'][:B['nT']], R); y, x = np.nonzero(I >= 0); t = B['T'][I[y, x]]; w = w[y, x].astype(float); f = lambda a: (a[t] * w[..., None]).sum(1); V, Nl = f(B['V']), f(B['N']); Nl /= np.linalg.norm(Nl, axis=1, keepdims=True); pp, lip = B['p'][t[:, 0]], B['lip'][t[:, 1]] & B['lip'][t[:, 2]] & B['lip'][t[:, 0]]
    # the axes three.js builds from the picture's coordinates, triangle by triangle: x to the right of the picture, y up
    a, b = B['X'][t[:, 1]] - B['X'][t[:, 0]], B['X'][t[:, 2]] - B['X'][t[:, 0]]; ua, ub = (uv[t[:, 1]] - uv[t[:, 0]]) * [1, -1], (uv[t[:, 2]] - uv[t[:, 0]]) * [1, -1]; q1, q0 = np.cross(b, Nl), np.cross(Nl, a); Tx, Ty = q1 * ua[:, :1] + q0 * ub[:, :1], q1 * ua[:, 1:] + q0 * ub[:, 1:]; det = np.maximum((Tx * Tx).sum(1), (Ty * Ty).sum(1)); s = 1 / np.sqrt(np.maximum(det, 1e-30)); Tx, Ty = Tx * s[:, None], Ty * s[:, None]
    Lz = costuras(G, None, H.S); n_ = np.zeros((len(V), 3)); o_ = np.ones(len(V)); e = 1 / H.S
    for k in G.p:
        m = np.flatnonzero(pp == k)
        if not len(m): continue
        P = V[m]; L = lip[m]; dn = np.zeros((len(m), 2))
        for c in (0, 1): d = np.zeros(2); d[c] = e * .5; dn[:, c] = (relieve(G, k, P + d, Lz) - relieve(G, k, P - d, Lz)) / e
        nf, of, xu, xv = F(k, P, F.N, ao, F.Tu, F.Tv); nf /= np.linalg.norm(nf, axis=1, keepdims=True); nf = nf - dn[:, :1] * xu - dn[:, 1:] * xv; nf[L] = Nl[m][L]; of[L] *= .75; of = of * (G.meta['gasto'](k, P) if 'gasto' in G.meta else 1); n_[m] = nf / np.linalg.norm(nf, axis=1, keepdims=True); o_[m] = of
    K = np.stack([Tx, Ty, Nl], 2); v = np.linalg.solve(K + np.eye(3) * 1e-9, n_[..., None])[..., 0]; v[:, 2] = np.maximum(v[:, 2], .12); v /= np.linalg.norm(v, axis=1, keepdims=True); IN = np.zeros((R, R, 3)); IN[..., 2] = 1; IO = np.ones((R, R)); IN[y, x] = v; IO[y, x] = o_; lleno = I >= 0
    j = distance_transform_edt(~lleno, return_indices=True); m = (j[0] > 0) & (j[0] < 10); k = j[1][:, m]; IN[m], IO[m] = IN[k[0], k[1]], IO[k[0], k[1]]   # the edge spreads 10 points outwards, for the smaller copies of the picture; the rest stays flat and weighs nothing
    back = (K @ v[..., None])[..., 0]; back /= np.linalg.norm(back, axis=1, keepdims=True); print('   picture: light and fine normals apart, median/99 %', np.degrees(np.arccos(np.clip((Nl * n_).sum(1), -1, 1)))[~lip].__array__().round(1).tolist() and np.percentile(np.degrees(np.arccos(np.clip((Nl * n_).sum(1), -1, 1)))[~lip], [50, 99]).round(1), 'deg; after the picture', np.percentile(np.degrees(np.arccos(np.clip((back * n_).sum(1), -1, 1)))[~lip], [50, 99]).round(2), flush=True); return IN, IO


def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def pesos(G, F, C, B):
    """bones that hold each point, as if the cloth were stuck to the body; four at most"""
    f = G.meta['pesos'] if 'pesos' in G.meta else pesos_cuerpo; W = f(G, F, C); nw = B['W'].max() + 1; o = np.zeros((len(B['V']), W.shape[1]))
    for k in G.p: m = B['p'] == k; o[m] = F(k, B['V'][m], W)[0]
    o = np.maximum(o, 0); S = np.zeros((nw, o.shape[1])); np.add.at(S, B['W'], o); o = (S / np.bincount(B['W'], minlength=nw)[:, None])[B['W']]; I = np.argsort(-o, 1)[:, :4]; w = np.take_along_axis(o, I, 1); w /= w.sum(1, keepdims=True); return I, w


def pesos_cuerpo(G, F, C, veces=30):
    W = C.pesos(F.X)[0]; n = {q: i for i, q in enumerate(C.nombres)}
    for i, q in enumerate(C.nombres):   # what is close to a hand or to the chin belongs to the sleeve and to the collar
        for a, b in (('Hand', 'Forearm'), ('Finger', 'Forearm')):
            if a in q: s = 'L' if '_L_' in q else 'R'; W[:, n[f'Bip01_{s}_{b}']] += W[:, i]; W[:, i] = 0
        if 'Head' in q or 'Eye' in q or 'Jaw' in q: W[:, n['Bip01_Neck']] += W[:, i]; W[:, i] = 0
    K = vecinos(F.T, len(F.X))
    for _ in range(veces): W = .4 * W + .6 * (K @ W)
    return W


def pesos_falda(y1, y0):
    """above y1 the body's own; from there to y0 it passes to a skirt: pelvis, thighs and calves, left and right melting into each other across the middle"""
    def f(G, F, C):
        W = pesos_cuerpo(G, F, C); X = F.X; n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; tr = np.isin(np.array(F.nom)[np.array([F.pz[t] for t in primero(F)])], [k for k in G.p if not k.startswith(('manga', 'cuello'))]); y = X[:, 1]; ro = C.J['L_Calf'][1]; ca = C.J['L_Thigh'][1]; pel = 1 - .93 * suave(ca + .08, ca - .16, y); pan = suave(ro + .14, ro - .16, y); l = suave(-.11, .11, X[:, 0]); S = np.zeros_like(W); S[:, n['Pelvis']] = pel
        for s, q in (('L', l), ('R', 1 - l)): S[:, n[f'{s}_Thigh']] += (1 - pel) * (1 - .8 * pan) * q; S[:, n[f'{s}_Calf']] += (1 - pel) * .8 * pan * q
        t = (suave(y1, y0, y) * tr)[:, None]; return W * (1 - t) + S * t
    return f


def primero(F):
    """for each welded point, one triangle that has it"""
    o = np.zeros(len(F.X), int); o[F.T.ravel()] = np.repeat(np.arange(len(F.T)), 3); return o


if __name__ == '__main__':
    cuerpo, que, d, out = sys.argv[1:5]; R = int(sys.argv[5]) if len(sys.argv) > 5 else 2048; t0 = time.time(); C = Cuerpo(cuerpo, 'reposo'); mod, fn = que.split('.'); G = getattr(importlib.import_module(mod), fn)(C); q = np.load(f'{d}/{G.n}.npz'); F = Fina(q, C, G, [(z['X'], z['T']) for z in (np.load(f'{d}/{n}.npz') for n in G.meta.get('capas', []))]); o = f'{out}/{G.n}'; os.makedirs(o, exist_ok=True)
    ao = oclusion(F.X, F.N, F.T, C.X, C.F); K = vecinos(F.T, len(ao)); ao = .22 + .78 * (K @ ao)   # the cloth throws some light back into its own folds
    print(f'{G.n}: shade {ao.min():.2f}..{ao.max():.2f} mean {ao.mean():.2f}  {time.time() - t0:.0f} s', flush=True); H = Hoja(G, R); print(f'   picture {R}: {1000 / H.S:.2f} mm per point, {H.uso * 100:.0f} % used  {time.time() - t0:.0f} s', flush=True)
    meta = dict(nombre=G.n, clase=G.meta.get('clase', 'fija'), orden=G.meta.get('orden', 0), telas=G.meta.get('telas'), huesos=[n for n in C.nombres], rest=C.rest.swapaxes(1, 2).reshape(len(C.rest), 16).tolist(), padre=C.par.tolist(), niveles=[], mm=1000 / H.S)
    for i, h in enumerate(G.meta.get('niveles', [(.018, .042), (.038, .085), (.075, .17)])):
        B = nivel(G, F, h, G.meta.get('dens'), i)
        if i == 0: IN, IO = cuece(G, F, B, H, C, ao); Image.fromarray(((IN * .5 + .5) * 255 + .5).clip(0, 255).astype(np.uint8)).save(o + '/n.png'); Image.fromarray((IO * 255 + .5).clip(0, 255).astype(np.uint8)).save(o + '/ao.png')
        else: B['px'] = np.zeros((len(B['V']), 2)); [B['px'].__setitem__(B['p'] == k, H(k, B['V'][B['p'] == k])) for k in G.p]; B['px'][B['nV']:] = H.vacio
        J, w = pesos(G, F, C, B); aa = np.zeros(len(B['V']))
        for k in G.p: m = B['p'] == k; aa[m] = F(k, B['V'][m], ao)[0] * (G.meta['gasto'](k, B['V'][m]) if 'gasto' in G.meta else 1)
        suelto = G.meta['suelto'](B, C) if 'suelto' in G.meta else np.zeros(len(B['V'])); zona = B['zona']; col = np.c_[np.clip(suelto, 0, 1) * 255, np.clip(aa, 0, 1) * 255, zona * 16 + 8, np.full(len(aa), 255)].round().astype(np.uint8); w8 = np.floor(w * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1)
        for n, a in (('pos', B['X'].astype(np.float32)), ('nor', B['N'].astype(np.float32)), ('uv0', (B['px'] / R).astype(np.float32)), ('uv1', B['uv1'].astype(np.float32)), ('col', col), ('jo', J.astype(np.uint8)), ('we', w8.astype(np.uint8)), ('idx', B['T'].astype(np.uint32))): a.tofile(f'{o}/{i}_{n}.bin')
        meta['niveles'].append(dict(puntos=len(B['V']), triangulos=len(B['T']))); print(f"   level {i}: {len(B['V'])} points {len(B['T'])} triangles", flush=True)
    json.dump(meta, open(o + '/meta.json', 'w')); print(f'   {time.time() - t0:.0f} s')
