"""Fur sewn on a garment: collar, facings, cuffs. It lies on the drape itself: a pad with rounded edges, strokes of hair in the picture, and locks that lie over one another and break the outline.
  P = Piel({'del': f, 'esp': g}, hacia=...)     f(G, piece, places) -> metres inside the fur, above 0 where there is fur; the pad is thinnest at 0
  G.meta: relieve=P.relieve, extras=P.capas, muestras=P.muestra, oculta=lambda k, V: P.dentro(G, k, V) - .02, telas=[cloth, *P.telas(first place)]
The locks take their hair from a sample of its own in the picture, bigger than life, so that single strands are seen. Locks have three browns (zonas): the pad takes the first, darkest where the locks part."""
import numpy as np
from patron import *


def ruido(P, c, s=0):
    """smooth noise, cells of c metres, -1 to 1"""
    q = P / c + [s * 17.3, s * 9.1]; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); h = lambda a, b: ((np.sin((i[:, 0] + a) * 127.1 + (i[:, 1] + b) * 311.7 + s * 74.7) * 43758.5453) % 1) * 2 - 1
    return (h(0, 0) * (1 - f[:, 0]) + h(1, 0) * f[:, 0]) * (1 - f[:, 1]) + (h(0, 1) * (1 - f[:, 0]) + h(1, 1) * f[:, 0]) * f[:, 1]


def corta(V, T, s, c, quita=True):
    """triangles split along the line s = c; quita: only the part above it stays"""
    h = s[T] > c; n = h.sum(1); E, L, A, B = {}, [], [], []
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in E: E[k] = len(V) + len(L); L.append(V[k[0]] + (V[k[1]] - V[k[0]]) * np.clip((c - s[k[0]]) / (s[k[1]] - s[k[0]]), .02, .98))
        return E[k]
    for t, g, q in zip(T, h, n):
        if q in (0, 3): continue
        i = int(np.flatnonzero(g == (q == 1))[0]); a, b, d = (int(t[(i + j) % 3]) for j in range(3)); x, y = m(a, b), m(a, d); solo, dos = [(a, x, y)], [(x, b, d), (x, d, y)]; A += solo if q == 1 else dos; B += dos if q == 1 else solo
    T = np.vstack([T[n == 3]] + ([np.array(A, int)] if A else []) + ([] if quita else [T[n == 0]] + ([np.array(B, int)] if B else []))); return (np.vstack([V] + ([np.array(L)] if L else [])), T)


def mechon(ny, nx):
    """the sample: hair running down, single strands and bundles; its height in pixels and its shade"""
    from scipy.ndimage import gaussian_filter as gf, map_coordinates
    rg = np.random.default_rng(1); f = lambda sy, sx: (lambda z: z / z.std())(gf(rg.normal(size=(ny, nx)), (sy, sx), mode='wrap')); z = f(60, .75) + 1.3 * f(75, 2.0) + 1.2 * f(90, 5.0); y, x = np.mgrid[0:ny, 0:nx].astype(float); z = map_coordinates(z, [y, x + gf(rg.normal(size=(ny, nx)), 45, mode='wrap') * 45 * 9], order=1, mode='wrap'); z /= z.std(); return z * .40, np.clip(.86 + .13 * z, .5, 1.)


class Piel:
    def __init__(s, partes, grueso=.012, largo=(.033, .036, .055), ancho=(.0235, .036, .075), paso=(.0130, .024, .056), zonas=(1, 2, 3), fuerza=.0014, borde=.020, semilla=5, abre=.40):
        s.partes, s.g, s.l, s.a, s.p, s.z, s.f, s.b, s.s, s.o = partes, grueso, largo, ancho, paso, zonas, fuerza, borde, semilla, abre; s.muestra = dict(pelo=(.36, .40, mechon))

    def tiene(s, k): return next((f for q, f in s.partes.items() if k.startswith(q)), None)
    def dentro(s, G, k, P): f = s.tiene(k); return f(G, k, P) if f and len(P) else np.full(len(P), -1.)

    def hacia(s, G, k, P, e=.004):
        """which way the hair lies on the pattern: down, and outwards near the edges"""
        d = np.stack([s.dentro(G, k, P + v) - s.dentro(G, k, P - v) for v in np.eye(2) * e], 1) / (2 * e); w = np.exp(-(np.maximum(s.dentro(G, k, P), 0) / .035) ** 2)[:, None] * s.o; v = np.array([0, -1.]) * (1 - w) - d * w; v += .16 * np.stack([ruido(P, .05, 1), ruido(P, .05, 2) * .4], 1); return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)

    def relieve(s, G, k, P):
        h = np.zeros(len(P))
        if not s.tiene(k): return h
        d = s.dentro(G, k, P); m = np.flatnonzero(d > -.012)
        if not len(m): return h
        Q = P[m]; v = s.hacia(G, k, Q); o = np.zeros(len(m))
        for t in np.linspace(-.014, .014, 15): o += ruido(Q + v * t * 1.6, .0031, 3) + .8 * ruido(Q + v * t * 2, .0065, 4)   # noise drawn out along the hair
        h[m] = np.clip(o / 15 * 2.6, -1, 1) * s.f * np.clip((d[m] + .012) / .012, 0, 1); return h

    def alto(s, d): q = np.clip(d / s.b, 0, 1); return .0026 + (s.g - .0026) * np.sqrt(np.maximum(1 - (1 - q) ** 2, 0))   # a little even at the edge, over the thickness of the cloth

    def base(s, F, k, V):
        x, n, u, w = F(k, V, F.X, F.N, F.Tu, F.Tv); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return x, n, u, w

    def capas(s, G, F, i, M, X):
        """hace.py's extras: the pad and the locks"""
        rg = np.random.default_rng(s.s); out = []
        for k in [k for k in G.p if s.tiene(k)]:
            o, m = M['of'][k]; V = M['V'][o:o + m]; T = M['TV']; T = T[((T >= o) & (T < o + m)).all(1)] - o; d = s.dentro(G, k, V)
            if (d > 0).sum() < 3: continue
            V, T = corta(V, T, d, 0.)
            for c in ((.30, .8), (.5,), ())[i]: V, T = corta(V, T, s.dentro(G, k, V), s.b * c, False)
            u, inv = np.unique(T, return_inverse=True); V, T = V[u], inv.reshape(-1, 3); x, n, xu, xv = s.base(F, k, V); d = np.maximum(s.dentro(G, k, V), 0); e = .002; g = np.stack([s.alto(np.maximum(s.dentro(G, k, V + v), 0)) - s.alto(np.maximum(s.dentro(G, k, V - v), 0)) for v in np.eye(2) * e], 1) / (2 * e); g = np.clip(g, -1.4, 1.4)
            N = n - g[:, :1] * xu - g[:, 1:] * xv; N /= np.linalg.norm(N, axis=1, keepdims=True); out.append(dict(X=x + n * s.alto(d)[:, None], N=N, V=V, T=T, p=k, zona=s.z[0 if i == 0 else 1], fuera=0, luz=np.full(len(V), .62 if i == 0 else .80)))
            # the locks
            a, b = V.min(0), V.max(0); p = s.p[i]; q = np.stack(np.meshgrid(np.arange(a[0], b[0] + p, p), np.arange(a[1], b[1] + p, p)), -1); q[1::2, :, 0] += p / 2; q = q.reshape(-1, 2) + rg.uniform(-.42, .42, (q.size // 2, 2)) * p; q = q[dentro(q, np.vstack([np.asarray(e)[:-1] for _, e in G.p[k].b]))]; d = s.dentro(G, k, q); z = (d > .001) & (d < (9, .026, .034)[i]); q = q[z]; d = d[z]   # far off only the edges have locks: in the middle so few and so large ones are dry leaves, and the picture of the pad does better. Inside the piece: past its edge the distance grows again
            if not len(q): continue
            v = s.hacia(G, k, q); r = rg.normal(0, .07, len(q)) + .18 * ruido(q, .055, 7); v = np.stack([v[:, 0] * np.cos(r) - v[:, 1] * np.sin(r), v[:, 0] * np.sin(r) + v[:, 1] * np.cos(r)], 1); x, n, xu, xv = s.base(F, k, q); D = v[:, :1] * xu + v[:, 1:] * xv; D -= n * (D * n).sum(1, keepdims=True); D /= np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9); S = np.cross(n, D); nq = len(q); l = (s.l[i] * rg.uniform(.75, 1.25, nq))[:, None]; w = (s.a[i] * rg.uniform(.75, 1.25, nq))[:, None]; h = s.alto(d)[:, None]; z = rg.uniform(0, 1, (nq, 1)); giro = rg.normal(0, .10, (nq, 1)); ab = np.array([0, -1., 0])
            h0 = np.maximum(s.alto(np.maximum(s.dentro(G, k, q + v * l), 0))[:, None], .35 * h); hondo = .0019 + .0016 * (d[:, None] < .012); pt = lambda t, u, up: x + n * ((h * (1 - t) + h0 * t) + up) + D * l * t + S * (giro * l * t ** 2 + w * u) + ab * (.14 * l * t ** 2)
            # near: a comb of four fine tips on one root, that hardly rises, so that only its edge breaks the line; far: one tip. (along, across, up, how far it bends down, shade)
            if i < 2: k_ = 4 - i; f_ = rg.uniform(-.09, .09, (k_, nq, 1)); g_ = rg.uniform(.70, 1.12, (k_, nq, 1)); e_ = np.linspace(-.5, .5, k_ + 1); pts = [(0., e * .8, -hondo, .05, .70) for e in e_] + [(g_[c], (e_[c] + e_[c + 1]) / 2 * 1.12 + f_[c], .0020 + .0034 * z * g_[c], .22, 1.) for c in range(k_)]; tri = [[c, c + 1, k_ + 1 + c] for c in range(k_)]
            else: pts = [(0., -.5, -.002, .05, .74), (0., .5, -.002, .05, .74), (1., -.05, .002 + .004 * z, .25, 1.)]; tri = [[0, 1, 2]]
            Y, NN, VV, V0, LU = [], [], [], [], []; mx, my, _ = s.muestra['pelo']; k0 = 2.6; cx = rg.uniform(.04, mx - .04, nq); cy = rg.uniform(.75, 1., nq) * my
            # the locks take nearly the light of the pad: lit each on its own they are leaves
            for t, u, up, inc, lu in pts: Y.append(pt(t, u, up)); m_ = n + D * inc * .45 + S * u * .22; NN.append(m_ / np.linalg.norm(m_, axis=1, keepdims=True)); VV.append(q + v * l * t + np.c_[-v[:, 1], v[:, 0]] * w * u); V0.append(np.c_[cx + (w * u)[:, 0] * k0 * (1 if i == 0 else .8), np.maximum(cy - (l * t)[:, 0] * k0 * (1 if i == 0 else .8), .004)]); LU.append(np.full(nq, lu))
            c = len(Y); id_ = np.arange(nq)[:, None] * c; T = np.vstack([id_ + np.array(t) for t in tri]); Y, NN, VV, V0 = [np.stack(z_, 1).reshape(nq * c, -1) for z_ in (Y, NN, VV, V0)]; LU = np.stack(LU, 1).ravel()
            f = np.cross(Y[T[:, 1]] - Y[T[:, 0]], Y[T[:, 2]] - Y[T[:, 0]]); mal = (f * NN[T[:, 0]]).sum(1) < 0; T[mal] = T[mal][:, ::-1]; out.append(dict(X=Y, N=NN, V=np.repeat(q, c, 0), uv1=VV, V0=V0, p0='pelo', T=T, p=k, zona=s.z[1] if i else np.repeat(np.array(s.z)[np.clip(np.round(1 + .9 * ruido(q, .06, 11) + rg.normal(0, .35, nq)), 0, 2).astype(int)], c), fuera=0, luz=LU))
        return out
