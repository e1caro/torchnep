"""Sewing patterns: flat pieces in metres, sewn at the edges, laid round a posed body ready to be draped by cose.py.

A piece (Pieza) is a closed outline made of named edges. x runs across the cloth (weft), y along the thread (warp).
A garment (Prenda) holds pieces, the seams between their edges, what is held (waist, neck, buttons) and what goes on top (hems, stitches).
`malla(h)` cuts every piece into triangles about h metres wide; the two sides of a seam always get the same number of points, so they are welded
into one, and a longer edge sewn to a shorter one comes out gathered or eased, as with real cloth.
"""
import numpy as np
from scipy.spatial import Delaunay, cKDTree


def cruz(a, b): return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


def curva(P, n=24):
    """smooth line through the points (centripetal Catmull-Rom)"""
    P = np.asarray(P, float)
    if len(P) == 2: return P
    E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(E) - 2):
        p0, p1, p2, p3 = E[i - 1:i + 3]; t = [0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)): t.append(t[-1] + max(np.linalg.norm(b - a), 1e-9) ** .5)
        u = np.linspace(t[1], t[2], n, endpoint=False)[:, None]
        A1 = (t[1] - u) / (t[1] - t[0]) * p0 + (u - t[0]) / (t[1] - t[0]) * p1; A2 = (t[2] - u) / (t[2] - t[1]) * p1 + (u - t[1]) / (t[2] - t[1]) * p2; A3 = (t[3] - u) / (t[3] - t[2]) * p2 + (u - t[2]) / (t[3] - t[2]) * p3
        B1 = (t[2] - u) / (t[2] - t[0]) * A1 + (u - t[0]) / (t[2] - t[0]) * A2; B2 = (t[3] - u) / (t[3] - t[1]) * A2 + (u - t[1]) / (t[3] - t[1]) * A3
        out.append((t[2] - u) / (t[2] - t[1]) * B1 + (u - t[1]) / (t[2] - t[1]) * B2)
    return np.vstack(out + [P[-1:]])


def largo(P): return np.linalg.norm(np.diff(P, axis=0), axis=1).sum()


def reparte(P, n, peso=None):
    """n equal steps along a line (or steps in proportion to 1/peso)"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + 1)
    return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]


def dentro(P, poly):
    """points inside a polygon"""
    x, y = P[:, 0], P[:, 1]; X, Y = poly[:, 0], poly[:, 1]; X2, Y2 = np.roll(X, -1), np.roll(Y, -1); r = np.zeros(len(P), bool)
    for a, b, c, d in zip(X, Y, X2, Y2):
        if b == d: continue
        r ^= ((b > y) != (d > y)) & (x < (c - a) * (y - b) / (d - b) + a)
    return r


class Pieza:
    """bordes: [(name, [p0, p1, ...]), ...] each edge starts where the one before ends; three or more points make a curve.
    pone: function (P n×2) -> n×3, where the piece waits round the body before it is sewn"""
    def __init__(s, nombre, bordes, pone, tela='pano', b=0, espejo=None, **k):
        s.n = nombre; s.b = [(n, curva(p)) for n, p in bordes]; s.pone = pone; s.tela = tela; s.zona = b; s.k = k
        for (n, a), (m, c) in zip(s.b, s.b[1:] + s.b[:1]): assert np.linalg.norm(a[-1] - c[0]) < 1e-6, f'{nombre}: {n} does not meet {m} {a[-1]} {c[0]}'
        s.poly = np.vstack([p[:-1] for _, p in s.b]); s.area = .5 * np.sum(s.poly[:, 0] * np.roll(s.poly[:, 1], -1) - np.roll(s.poly[:, 0], -1) * s.poly[:, 1])

    def borde(s, n): return dict(s.b)[n]

    def malla(s, h, cuenta, dens=None):
        """triangles; h may be (across, along); dens(P) -> factor on the spacing. cuenta: segments per edge"""
        hx, hy = (h, h) if np.isscalar(h) else h; S = np.array([1 / hx, 1 / hy]); B, idx = [], {}; k = 0
        for n, p in s.b:
            q = reparte(p, cuenta[n]) if dens is None else densa(p, cuenta[n], dens); idx[n] = [k + i for i in range(cuenta[n] + 1)]; B.append(q[:-1]); k += cuenta[n]
        B = np.vstack(B); idx[s.b[-1][0]][-1] = 0; poly = B * S
        lo, hi = poly.min(0), poly.max(0); r3 = 3 ** .5 / 2
        ny = int((hi[1] - lo[1]) / r3) + 2; nx = int(hi[0] - lo[0]) + 3; g = np.array([[i + .5 * (j % 2), j * r3] for j in range(ny) for i in range(nx)]) + lo - [.25, .2]
        if dens is not None: # graded: keep more points where the factor is small
            fin = max(1, int(np.ceil(1 / np.min(dens(B))))); g = np.array([[i + .5 * (j % 2), j * r3] for j in range(ny * fin) for i in range(nx * fin)]) / fin + lo - [.2, .2]
            g = g[dentro(g, poly)]; g = poisson(g, lambda P: dens(P / S), len(B))
        g = g[dentro(g, poly)]
        seg = np.vstack([poly + (np.roll(poly, -1, 0) - poly) * t for t in (0, .25, .5, .75)]); d = cKDTree(seg).query(g)[0]; g = g[d > .62 * (1 if dens is None else dens(g / S))]
        P = np.vstack([poly, g]); m = len(poly)
        for it in range(6):
            T = tri(P, poly)
            if it == 5: break
            N = np.zeros((len(P), 2)); c = np.zeros(len(P))
            for a, b in ((0, 1), (1, 2), (2, 0)):
                for i, j in ((a, b), (b, a)): np.add.at(N, T[:, i], P[T[:, j]]); np.add.at(c, T[:, i], 1)
            Q = N / np.maximum(c, 1)[:, None]; P[m:] = P[m:] + .6 * (Q[m:] - P[m:])
        return P / S, T, idx


def densa(p, n, dens):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; w = 1 / dens(p); W = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2 * np.diff(s))]; t = np.interp(np.linspace(0, W[-1], n + 1), W, s)
    return np.c_[np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])]


def poisson(g, dens, seed):
    """thin a fine grid until neighbours are dens apart"""
    r = dens(g); o = np.random.default_rng(seed).permutation(len(g)); o = o[np.argsort(np.round(r[o], 2), kind='stable')]; T = cKDTree(g); viva = np.ones(len(g), bool); toma = np.zeros(len(g), bool)
    for i in o:
        if not viva[i]: continue
        toma[i] = True; viva[T.query_ball_point(g[i], .86 * r[i])] = False
    return g[toma]


def tri(P, poly):
    T = Delaunay(P).simplices; c = P[T].mean(1); T = T[dentro(c, poly)]; a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; A = cruz(b - a, c - a); T[A < 0] = T[A < 0][:, ::-1]; return T[np.abs(A) > 1e-7]


def de(h, n):
    """spacing for a piece: a number, (across, along), or {piece or '*': either}"""
    if isinstance(h, dict): h = h.get(n, h['*'])
    return (h, h) if np.isscalar(h) else h


class Prenda:
    def __init__(s, nombre): s.n = nombre; s.p = {}; s.c = []; s.fijo = []; s.goma = []; s.boton = []; s.remate = []; s.meta = {}
    def pieza(s, *a, **k): p = Pieza(*a, **k); s.p[p.n] = p; return p

    def cose(s, a, b, inv=None):
        """sews edge 'piece.edge' to another. inv: True if they run opposite ways (None: the way that is nearer in space)"""
        s.c.append((a.split('.'), b.split('.'), inv))

    def sujeta(s, borde, k=1., hacia=None):
        """holds an edge where hacia(P3) says (or where it starts)"""
        s.fijo.append((borde.split('.'), k, hacia))

    def cuentas(s, h, dens=None):
        n = {}
        for p in s.p.values():
            hx, hy = de(h, p.n)
            for e, q in p.b:
                d = np.diff(q, axis=0) / [hx, hy]; l = np.linalg.norm(d, axis=1)
                if dens: l = l / dens(p.n)((q[1:] + q[:-1]) / 2)
                n[p.n, e] = max(1, int(np.ceil(l.sum() - .25)))
        for _ in range(8):
            for a, b, _i in s.c: a, b = tuple(a), tuple(b); n[a] = n[b] = max(n[a], n[b])
        return n

    def malla(s, h, dens=None):
        """welded mesh of the whole garment. X start in space, T triangles over welded points, U the pattern place of each corner, pz piece of each triangle"""
        C = s.cuentas(h, dens); V, T, I, pz, off = [], [], {}, [], 0; Pn = {}
        for i, (n, p) in enumerate(s.p.items()):
            v, t, idx = p.malla(de(h, n), {e: C[n, e] for e, _ in p.b}, dens(n) if dens else None); V.append(v); T.append(t + off); pz += [i] * len(t); Pn[n] = (off, v)
            for e, L in idx.items(): I[n, e] = np.array(L) + off
            off += len(v)
        V = np.vstack(V); T = np.vstack(T); pz = np.array(pz); X = np.zeros((len(V), 3))
        for n, (o, v) in Pn.items(): X[o:o + len(v)] = s.p[n].pone(v)
        par = np.arange(len(V))
        def raiz(i):
            while par[i] != i: par[i] = par[par[i]]; i = par[i]
            return i
        cost = []
        for a, b, inv in s.c:
            A, B = I[tuple(a)], I[tuple(b)]
            if inv is None: inv = np.linalg.norm(X[A] - X[B[::-1]], axis=1).sum() < np.linalg.norm(X[A] - X[B], axis=1).sum()
            if inv: B = B[::-1]
            cost.append((A, B))
            for i, j in zip(A, B):
                i, j = raiz(i), raiz(j)
                if i != j: par[max(i, j)] = min(i, j)
        R = np.array([raiz(i) for i in range(len(V))]); u, W = np.unique(R, return_inverse=True); W = W.ravel(); m = len(u); XX = np.zeros((m, 3)); c = np.bincount(W, minlength=m)
        for k in range(3): XX[:, k] = np.bincount(W, X[:, k], m) / c
        M = dict(X=XX, T=W[T], U=V[T], V=V, W=W, TV=T, pz=pz, I=I, costuras=cost, of={n: (o, len(v)) for n, (o, v) in Pn.items()}); return M


def pasa(M0, x0, M1):
    """carry a shape from one cut of the garment to a finer one, piece by piece in the flat pattern"""
    n = len(M1['X']); S = np.zeros((n, 3)); c = np.zeros(n)
    for k, (o, m) in M1['of'].items():
        o0, m0 = M0['of'][k]; t0 = M0['TV'][(M0['TV'] >= o0).all(1) & (M0['TV'] < o0 + m0).all(1)]; P = M0['V']; i, w = donde(P, t0, M1['V'][o:o + m]); xx = x0[M0['W']]
        q = (xx[t0[i]] * w[..., None]).sum(1); j = M1['W'][o:o + m]; np.add.at(S, j, q); np.add.at(c, j, 1)
    return S / c[:, None]


def donde(P, T, Q, k=10):
    """for each Q: a triangle of T that holds it (or the nearest) and its weights"""
    C = P[T].mean(1); D, I = cKDTree(C).query(Q, k=min(k, len(T))); I = I.reshape(len(Q), -1); a, b, c = P[T[I, 0]], P[T[I, 1]], P[T[I, 2]]; q = Q[:, None]
    d = cruz(b - a, c - a); w1 = cruz(q - a, c - a) / d; w2 = cruz(b - a, q - a) / d; W = np.stack([1 - w1 - w2, w1, w2], -1); m = W.min(-1); best = m.argmax(1); r = np.arange(len(Q)); w = np.clip(W[r, best], -.6, 1.6); return I[r, best], w / w.sum(1, keepdims=True)


# ---- where the pieces wait round the body
def anillo(cuerpo, y, brazos=False, d=.02):
    """closed convex outline of the body at a height, pushed out by d: points and length along it, starting in front and going to the person's left"""
    return cuerpo.anillo(y, brazos, d)


def torso(cuerpo, a0=0., brazos=False, d=.025, ymax=None, x0=0., dy=0.):
    """flat piece rolled round the trunk: x is the way along the outline from the angle a0 (0 front, pi back), y the height"""
    def f(P):
        out = np.zeros((len(P), 3)); Y = P[:, 1] + dy; yy = np.minimum(Y, ymax if ymax is not None else 9); ys = np.linspace(yy.min() - 1e-3, yy.max() + 1e-3, max(2, int((yy.max() - yy.min()) / .02) + 2)); A = [cuerpo.anillo(y, brazos, d) for y in ys]
        G = []
        for q, L, ang in A:
            s0 = np.interp(a0 % (2 * np.pi), ang, L); G.append((q, L, s0))
        i = np.clip(np.searchsorted(ys, yy) - 1, 0, len(ys) - 2); t = (yy - ys[i]) / (ys[i + 1] - ys[i])
        def at(j):
            r = np.zeros((len(P), 2))
            for k in np.unique(j):
                m = j == k; q, L, s0 = G[k]; s = (s0 + P[m, 0] - x0) % L[-1]; r[m] = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]
            return r
        q = at(i) * (1 - t)[:, None] + at(i + 1) * t[:, None]; out[:, 0] = q[:, 0]; out[:, 1] = Y; out[:, 2] = q[:, 1]; return out
    return f


def tubo(linea, radio, ref, largo0=0., giro=0., ancho=None):
    """piece rolled round a limb: linea points of its axis, y of the pattern runs along it from the top (0) downwards (negative y), x round it; ref: the side x = 0 looks to"""
    L = np.asarray(linea, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    def f(P):
        t = -P[:, 1] + largo0; c = np.stack([np.interp(t, s, L[:, k]) for k in range(3)], -1); d0 = (L[1] - L[0]) / s[1]; c = c + d0 * np.minimum(t, 0)[:, None]; e = 1.5e-2
        a = np.stack([np.interp(np.clip(t + e, e, s[-1]), s, L[:, k]) - np.interp(np.clip(t - e, 0, s[-1] - e), s, L[:, k]) for k in range(3)], -1); a /= np.linalg.norm(a, axis=1, keepdims=True); over = np.maximum(t - s[-1], 0); c = c + a * over[:, None]
        r = np.asarray(ref, float); X = r - (a @ r)[:, None] * a; X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(X, a); R = radio(t) if callable(radio) else np.full(len(P), radio); W = R if ancho is None else ancho(P[:, 1]) / (2 * np.pi); th = P[:, 0] / W + giro
        return c + R[:, None] * (np.cos(th)[:, None] * X + np.sin(th)[:, None] * Y)
    return f


class Ronda:
    """Pieces that stand side by side round the trunk, in order from the front centre to the person's left. Each takes, at every height, the arc its width asks for,
    on a ring as long as all of them together: a skirt waits as a cone, a bodice as a tube. Above `sisa` (the armhole) the pieces stay upright."""
    def __init__(s, C, sisa, d=.02, techo=1.3, brazos=False, suelo=0., dy=0.): s.dy = dy; s.C, s.sisa, s.d, s.techo, s.br, s.suelo = C, sisa, d, techo, brazos, suelo; s.L = []
    def mete(s, P): s.L.append(P); return s
    def ancho(s, poly, y):
        a, b = poly, np.roll(poly, -1, 0); lo, hi = np.full(len(y), 9.), np.full(len(y), -9.)
        for p, q in zip(a, b):
            m = (np.minimum(p[1], q[1]) - 1e-9 <= y) & (y <= np.maximum(p[1], q[1]) + 1e-9); t = np.clip((y - p[1]) / (q[1] - p[1] if abs(q[1] - p[1]) > 1e-9 else 1e-9), 0, 1); x = p[0] + t * (q[0] - p[0]); lo = np.where(m, np.minimum(lo, x), lo); hi = np.where(m, np.maximum(hi, x), hi)
        return lo, hi
    def pon(s):
        """gives each piece its place"""
        ys = np.linspace(min(p.poly[:, 1].min() for p in s.L), s.sisa, 80); E = [s.ancho(p.poly, np.clip(ys, p.poly[:, 1].min() + 1e-4, p.poly[:, 1].max())) for p in s.L]; W = np.array([h - l for l, h in E]); A = np.vstack([0 * W[:1], np.cumsum(W, 0)]); tot = A[-1]; cero = s.k0 if hasattr(s, 'k0') else 0
        G = []
        for y, t in zip(ys, tot):
            q, L, ang = s.C.anillo(max(min(y, s.techo), s.suelo) + s.dy, s.br, s.d); d = s.d + max(0., (t - L[-1]) / (2 * np.pi)); q, L, ang = s.C.anillo(max(min(y, s.techo), s.suelo) + s.dy, s.br, round(d, 4)); G.append((q, L))
        for i, p in enumerate(s.L):
            def f(P, i=i):
                y = np.clip(P[:, 1], ys[0], ys[-1]); u = (P[:, 0] - np.interp(y, ys, E[i][0]) + np.interp(y, ys, A[i]) - np.interp(y, ys, s.cero(ys, E, A))) / np.interp(y, ys, tot); k = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2); t = (y - ys[k]) / (ys[k + 1] - ys[k]); out = np.zeros((len(P), 3))
                for m, w in ((k, 1 - t), (k + 1, t)):
                    for j in np.unique(m): z = m == j; q, L = G[j]; a = (u[z] % 1.) * L[-1]; out[z, 0] += w[z] * np.interp(a, L, q[:, 0]); out[z, 2] += w[z] * np.interp(a, L, q[:, 1])
                out[:, 1] = P[:, 1] + s.dy; return out
            p.pone = f
    def cero(s, ys, E, A):
        """the way along the ring where the front centre is: x = 0 of the first piece"""
        return A[0] - E[0][0]


def espejo(bordes): return [(n, [(-x, y) for x, y in p]) for n, p in bordes]


def copa(sd, st, ancho, facil=1.05):
    """the cap of a sleeve for an armhole whose front measures sd and back st: height and place of the crown found so that front and back are both `facil` times their side of the armhole. Front at x < 0. Gives height, front curve, back curve"""
    w = ancho / 2
    def curvas(H, e): a, b = w + e, w - e; return curva([(-w, 0), (-w + a * .28, H * .16), (-w + a * .53, H * .52), (-w + a * .78, H * .88), (e, H)]), curva([(e, H), (e + b * .26, H * .9), (e + b * .55, H * .55), (e + b * .78, H * .2), (w, 0)])
    lo, hi = .01, .35; e = 0.
    for _ in range(40):
        H = (lo + hi) / 2; a, b = -w * .7, w * .7
        for _k in range(30):
            e = (a + b) / 2; d, t = curvas(H, e)
            if largo(d) / sd > largo(t) / st: b = e
            else: a = e
        if largo(d) + largo(t) > facil * (sd + st): hi = H
        else: lo = H
    return H, d, t


def parte(P, l):
    """cut a line at a length"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; l = min(max(l, 1e-4), s[-1] - 1e-4); q = np.array([np.interp(l, s, P[:, 0]), np.interp(l, s, P[:, 1])]); k = np.searchsorted(s, l); return np.vstack([P[:k], q]), np.vstack([q, P[k:]])


def cono(C, cuello, r0, total, a0=0., pend=.93, cae=.37, y0=None, z0=None, x0=None):
    """a cape cut as part of a ring (x = r sin t, y = -r cos t in the flat, measured from the centre back) waits as a wide cone over the shoulders. total: angle of the whole cape"""
    c = np.array(cuello, float)
    def f(P):
        r = np.hypot(P[:, 0], P[:, 1]); t = np.arctan2(P[:, 0], -P[:, 1]); a = np.pi + a0 + t * (2 * np.pi / total); q = r0 * total / (2 * np.pi) + (r - r0) * pend; return np.c_[c[0] + np.sin(a) * q, c[1] - (r - r0) * cae, c[2] + np.cos(a) * q]
    return f
