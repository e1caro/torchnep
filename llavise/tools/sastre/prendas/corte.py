"""Cutting on the stand: the seams are drawn on the body of the person, the cloth between them is laid flat, and that is the pattern.
So a doublet, a frock coat or a waistcoat fits each body by its own cut and nothing is stretched. Fullness (gathers, ease, length to spare) is added to the flat piece afterwards.

  H = Horma(C)                                 the stand: the body smoothed, with or without its arms
  L = H.linea([(x, y, z), ...], d)             a line through points, laid on the stand, d metres off the skin
  p = Parche(abajo, der, arriba, izq, ...)     cloth between four sides, each a list of (name, line); anticlockwise seen from outside
  p.pieza(G, name, cloth)                      flat pattern + where it waits round the body -> G.pieza
"""
import hashlib, os, tempfile
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu
import cuerpo
from cuerpo import normales, vecinos
from patron import curva, donde, espejo, largo

def recuerda(f):
    """the same question gets the same answer from disk: a garment is cut again for its drape, its light mesh and every joined file, and nothing in it has changed"""
    d = os.path.join(tempfile.gettempdir(), 'llavise_corte')
    def g(*a):
        h = hashlib.blake2b(f.__name__.encode(), digest_size=16)
        for x in a: x = np.asarray(x); h.update(f'{x.dtype}{x.shape}'.encode()); h.update(np.ascontiguousarray(x).tobytes())
        q = os.path.join(d, h.hexdigest() + '.npz')
        try:
            with np.load(q) as z: return tuple(z[f'arr_{i}'] for i in range(len(z.files)))
        except Exception: pass
        r = f(*a); os.makedirs(d, exist_ok=True); t = f'{q[:-4]}_{os.getpid()}.npz'
        try: np.savez(t, *r); os.replace(t, q)
        except OSError: pass
        return r
    return g


cerca = recuerda(cuerpo.cerca)

BRAZO = ('UpperArm', 'Forearm', 'Hand', 'Finger')


def pasos(P, n, w=None):
    """n equal steps along a line in any number of dimensions"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + 1) if w is None else np.asarray(w) * s[-1]; return np.stack([np.interp(t, s, P[:, k]) for k in range(P.shape[1])], 1)


def tramo(P, a, b):
    """part of a line between two shares of its length"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = s / s[-1]; k = (s > min(a, b) + 1e-6) & (s < max(a, b) - 1e-6); t = np.r_[min(a, b), s[k], max(a, b)]; Q = np.stack([np.interp(t, s, P[:, i]) for i in range(P.shape[1])], 1); return Q if b > a else Q[::-1]


def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


@recuerda
def alisa(X, F, g, veces):
    """the body without its small shapes, not shrunk; g: 1 where it stays as it is"""
    K = vecinos(F, len(X)); X = X.copy()
    for _ in range(veces): X += .5 * (1 - g) * (K @ X - X); X -= .51 * (1 - g) * (K @ X - X)
    return X,


@recuerda
def suaves(X, F):
    K = vecinos(F, len(X)); N = normales(X, F)
    for _ in range(12): N = K @ N
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12),


class Horma:
    def __init__(s, C, sin=BRAZO, veces=70, llena=None):
        s.C = C; X = alisa(C.X, C.F, np.clip(C.grupo('Head', 'Hand', 'Finger', 'Foot', 'Toe') * 2, 0, 1)[:, None], veces)[0]
        if llena: X = llena(X)
        s.X = X; s.F = C.F if not sin else C.F[(C.grupo(*sin)[C.F] < .5).all(1)]; s.N = suaves(X, C.F)[0]

    def pega(s, P, d):
        """nearest place of the stand, d off it"""
        t, w, _ = cerca(P, s.X, s.F, 16); f = (s.X[s.F[t]] * w[..., None]).sum(1); n = (s.N[s.F[t]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); return P + n * (d - ((P - f) * n).sum(1))[:, None]   # along the normal only, so that points never fall together

    def linea(s, pts, d, n=40, suelta=False):
        P = pasos(curva(np.asarray(pts, float)), n)
        if suelta: return P
        for _ in range(4):
            P = s.pega(P, d if np.ndim(d) == 0 else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(d)), d))
            for _k in range(max(6, n // 3)): P[1:-1] += .5 * ((P[:-2] + P[2:]) / 2 - P[1:-1])
            P = pasos(P, n)
        return P

    def aparta(s, P, d):
        """pushed out until nothing is nearer than d"""
        t, w, _ = cerca(P, s.X, s.F, 16); f = (s.X[s.F[t]] * w[..., None]).sum(1); n = (s.N[s.F[t]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); h = ((P - f) * n).sum(1); return P + n * np.maximum(d - h, 0)[:, None]


def cae_recto(C, desde=1.34, z0=-.005):
    """for Horma(llena=...): under the fullest place of each side the stand goes straight down, as loose cloth does; never in again"""
    g = C.grupo(*BRAZO) < .5
    def f(X):
        X = X.copy(); k = np.flatnonzero(g & (X[:, 1] < desde) & (X[:, 1] > .25)); r = np.hypot(X[k, 0], X[k, 2] - z0); a = np.arctan2(X[k, 0], X[k, 2] - z0); na, ny = 48, 56; ia = np.round((a + np.pi) / (2 * np.pi) * na).astype(int) % na; iy = np.clip(((desde - X[k, 1]) / (desde - .25) * ny).astype(int), 0, ny - 1); R = np.zeros((ny, na)); np.maximum.at(R, (iy, ia), r)
        for _ in range(3): R = np.maximum(R, .5 * (np.roll(R, 1, 1) + np.roll(R, -1, 1)))
        R = np.maximum.accumulate(R, 0)
        for _ in range(4): R = .5 * R + .25 * (np.roll(R, 1, 1) + np.roll(R, -1, 1)); R[1:-1] = .5 * R[1:-1] + .25 * (R[2:] + R[:-2])
        fa = (a + np.pi) / (2 * np.pi) * na; fy = np.clip((desde - X[k, 1]) / (desde - .25) * ny - .5, 0, ny - 1.001); i0, j0 = np.floor(fa).astype(int), np.floor(fy).astype(int); u, v = fa - i0, fy - j0; i0 %= na; i1 = (i0 + 1) % na; q = (R[j0, i0] * (1 - u) + R[j0, i1] * u) * (1 - v) + (R[j0 + 1, i0] * (1 - u) + R[j0 + 1, i1] * u) * v; t = suave(desde, desde - .10, X[k, 1]); e = 1 + t * np.maximum(q / np.maximum(r, 1e-6) - 1, 0); X[k, 0] *= e; X[k, 2] = z0 + (X[k, 2] - z0) * e; return X
    return f


@recuerda
def aplana(X, T, Y, veces=80):
    """lays a piece of surface flat with the least stretch (as rigid as possible, from the start Y): flat points, worst and middle stretch"""
    a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; e = b - a; l = np.linalg.norm(e, axis=1); e /= l[:, None]; f = c - a; px = (f * e).sum(1); py = np.linalg.norm(f - px[:, None] * e, axis=1); R = np.stack([np.zeros((len(T), 2)), np.c_[l, 0 * l], np.c_[px, py]], 1)
    ct = np.zeros((len(T), 3))   # of the angle facing each edge 01, 12, 20
    for k, (i, j, o) in enumerate(((0, 1, 2), (1, 2, 0), (2, 0, 1))): u, v = R[:, i] - R[:, o], R[:, j] - R[:, o]; ct[:, k] = np.clip((u * v).sum(1) / np.maximum(np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]), 1e-12), .02, 20)
    n = len(X); I = np.concatenate([T[:, i] for i in (0, 1, 2)]); J = np.concatenate([T[:, i] for i in (1, 2, 0)]); W = np.concatenate([ct[:, k] for k in range(3)]); A = coo_matrix((np.r_[-W, -W, W, W], (np.r_[I, J, I, J], np.r_[J, I, I, J])), (n, n)).tocsc(); A = A + coo_matrix(([1e-6], ([0], [0])), (n, n)).tocsc(); S = splu(A); Y = Y.copy()
    for _ in range(veces):
        M = np.zeros((len(T), 2, 2))
        for k, (i, j) in enumerate(((0, 1), (1, 2), (2, 0))): M += ct[:, k, None, None] * np.einsum('ij,ik->ijk', Y[T[:, i]] - Y[T[:, j]], R[:, i] - R[:, j])
        U, _s, Vt = np.linalg.svd(M); D = np.sign(np.linalg.det(U @ Vt)); U[:, :, 1] *= D[:, None]; L = U @ Vt; B = np.zeros((n, 2))
        for k, (i, j) in enumerate(((0, 1), (1, 2), (2, 0))): q = ct[:, k, None] * np.einsum('ijk,ik->ij', L, R[:, i] - R[:, j]); np.add.at(B, T[:, i], q); np.add.at(B, T[:, j], -q)
        Y = np.stack([S.solve(B[:, k]) for k in (0, 1)], 1)
    r = np.concatenate([np.linalg.norm(Y[T[:, i]] - Y[T[:, j]], axis=1) / np.linalg.norm(X[T[:, i]] - X[T[:, j]], axis=1) for i, j in ((0, 1), (1, 2), (2, 0))]); return Y, r


class Parche:
    """abajo and arriba run from the left side to the right one, izq and der from below to above (seen from outside the body, thread upwards)"""
    def __init__(s, abajo, der, arriba, izq, nu=26, nv=34, d=None, H=None, relaja=25, puntos=None, plano=True):
        s.b = {}; s.nu, s.nv = nu, nv; A, D, R, Z = [s.lado(q, n, k) for q, n, k in ((abajo, nu, 'abajo'), (der, nv, 'der'), (arriba, nu, 'arriba'), (izq, nv, 'izq'))]
        if puntos is None:
            u, v = np.linspace(0, 1, nu + 1)[None, :, None], np.linspace(0, 1, nv + 1)[:, None, None]; P = (1 - v) * A[None] + v * R[None] + (1 - u) * Z[:, None] + u * D[:, None] - ((1 - u) * (1 - v) * A[0] + u * (1 - v) * A[-1] + (1 - u) * v * R[0] + u * v * R[-1]); P[0], P[-1], P[:, 0], P[:, -1] = A, R, Z, D
            for k in range(relaja if H else 0): q = P[1:-1, 1:-1]; m = (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 4; m = q + .7 * (m - q); P[1:-1, 1:-1] = H.pega(m.reshape(-1, 3), d).reshape(m.shape)
        else: P = puntos
        s.P = P
        if not plano: return
        i = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1); a, b, c, e = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); alt = ((np.arange(nv)[:, None] + np.arange(nu)[None]) % 2).ravel() == 0; s.T = np.vstack([np.c_[a, b, c][alt], np.c_[a, c, e][alt], np.c_[a, b, e][~alt], np.c_[b, c, e][~alt]]); s.X = P.reshape(-1, 3)
        x = np.c_[np.zeros(nv + 1), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)]; x -= x[:, nu // 2:nu // 2 + 1]; y = np.vstack([np.zeros(nu + 1), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)]); y -= y[nv // 2:nv // 2 + 1]; s.Y, s.r = aplana(s.X, s.T, np.c_[x.ravel(), y.ravel()]); s.i = i

    def lado(s, q, n, k):
        """one side made of named lines: how many steps each gets, and all its points"""
        l = np.array([np.linalg.norm(np.diff(p, axis=0), axis=1).sum() for _, p in q]); m = np.maximum(1, np.round(l / l.sum() * n)).astype(int); m[np.argmax(m)] += n - m.sum(); s.b[k] = [(nm, int(c)) for (nm, _), c in zip(q, m)]; P = [pasos(p, c) for (_, p), c in zip(q, m)]; return np.vstack([P[0]] + [p[1:] for p in P[1:]])

    def hilo(s, a='izq', giro=0.):
        """turns the piece so that the thread runs along a side ('izq', 'der') or down the middle ('medio')"""
        k = {'izq': s.i[:, 0], 'der': s.i[:, -1], 'medio': s.i[:, s.nu // 2]}[a]; d = s.Y[k[-1]] - s.Y[k[0]]; t = np.arctan2(d[0], d[1]) + giro; c, z = np.cos(t), np.sin(t); s.Y = s.Y @ np.array([[c, z], [-z, c]]); s.Y -= s.Y[k[0]]; return s

    def deforma(s, f):
        """f(u 0..1, v 0..1, x, y) -> new x, y of the flat piece: fullness, length to spare"""
        v, u = np.mgrid[0:s.nv + 1, 0:s.nu + 1]; s.Y = np.stack(f(u.ravel() / s.nu, v.ravel() / s.nv, s.Y[:, 0], s.Y[:, 1]), 1); return s

    def mueve(s, f):
        """f(u, v, X) -> new place in space where it waits: folds begun, layers apart"""
        v, u = np.mgrid[0:s.nv + 1, 0:s.nu + 1]; s.X = f(u.ravel() / s.nu, v.ravel() / s.nv, s.X); return s

    def normal(s):
        n = normales(s.X, s.T); return n

    def bordes(s, k=7):
        o = []
        for lado, idx, inv in (('abajo', s.i[0], 0), ('der', s.i[:, -1], 0), ('arriba', s.i[-1], 1), ('izq', s.i[:, 0], 1)):
            L, a = [], 0
            for n, m in s.b[lado]: L.append((n, s.Y[idx[a:a + m + 1]])); a += m
            for n, p in (L[::-1] if inv else L): p = p[::-1] if inv else p; q = pasos(p, k); f = np.abs((p - p[0]) @ np.array([-(p[-1] - p[0])[1], (p[-1] - p[0])[0]])) / max(np.linalg.norm(p[-1] - p[0]) ** 2, 1e-9); o.append((n, [tuple(p[0]), tuple(p[-1])] if f.max() < .004 else [tuple(z) for z in np.vstack([p[:1], q[1:-1], p[-1:]])]))
        return o

    def pieza(s, G, nombre, tela, lado=1, **k):
        """lado -1: the same piece for the person's right side"""
        Y, T, X = s.Y, s.T, s.X
        def pon(P): i, w = donde(Y, T, P * [lado, 1]); w = w / w.sum(1, keepdims=True); return (X[T[i]] * w[..., None]).sum(1) * [lado, 1, 1]
        b = s.bordes(); return G.pieza(nombre, b if lado > 0 else espejo(b), pon, tela, **k)

    def plano(s, P):
        """places of space (as it was cut) -> places on the flat pattern"""
        t, w, _ = cerca(np.asarray(P, float), s.P.reshape(-1, 3), s.T, 16); return (s.Y[s.T[t]] * w[..., None]).sum(1)

    def informe(s, n): a = np.percentile(s.r, [0, 50, 100]); return f'{n}: laid flat keeps {a[0]:.3f} to {a[2]:.3f} of its lengths'


def cuenta(q, n):
    """how Parche shares n steps among the lines of a side"""
    l = np.array([largo(np.asarray(p)) for _, p in q]); m = np.maximum(1, np.round(l / l.sum() * n)).astype(int); m[np.argmax(m)] += n - m.sum(); return m


def busca(M, n, Q):
    """the welded point of piece n nearest to each place Q of its pattern"""
    from scipy.spatial import cKDTree
    o, m = M['of'][n]; return M['W'][o + cKDTree(M['V'][o:o + m]).query(Q)[1]]


class Manga:
    """A sleeve as a surface round the arm: s = 0 at the armhole, 1 at the wrist; f = 0 at the point of the shoulder, .25 in front, .5 under the arm, .75 behind. sd, se: the armhole from the point of the shoulder down to under the arm, in front and behind.
    radios: [(share of the way, radius)], the sleeve's own, not the arm's"""
    def __init__(s, C, sd, se, radios, fin=.985, H=None, d=.008, entra=.17, aplasta=1.):
        s.sd, s.se, s.d, s.H, s.entra = sd, se, d, H, entra; J = C.J; e = eje(J, 'L', 80); c0 = np.vstack([sd, se]).mean(0); q = pasos(curva([c0, (c0 + J['L_Forearm']) / 2 * [1, 1, 1] + [.004, .006, 0], J['L_Forearm'], (J['L_Forearm'] + J['L_Hand']) / 2, J['L_Hand']]), 120); s.e = tramo(q, 0, fin); s.l = largo(s.e); s.rad = np.array(radios, float); s.k = aplasta
    def aro(s, f):
        """on the armhole"""
        f = np.asarray(f) % 1.; o = np.zeros((len(f), 3))
        for k, x in enumerate(f): L, t = (s.sd, x * 2) if x <= .5 else (s.se, (1 - x) * 2); w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; o[k] = [np.interp(t * w[-1], w, L[:, i]) for i in range(3)]
        return o
    def __call__(s, f, t):
        """points for shares round f (n) at shares along t (m): m x n x 3"""
        f, t = np.asarray(f, float), np.asarray(t, float); w = np.linspace(0, 1, len(s.e)); g = lambda x: np.stack([np.interp(x, w, s.e[:, k]) for k in range(3)], 1); c = g(t); a = g(np.minimum(t + .06, 1)) - g(np.maximum(t - .06, 0)); a /= np.linalg.norm(a, axis=1, keepdims=True); r = np.array([.72, .69, 0]) - (a @ [.72, .69, 0])[:, None] * a; r /= np.linalg.norm(r, axis=1, keepdims=True); z = np.cross(a, r); z *= np.sign(z[:, 2:]); R = np.interp(t, s.rad[:, 0], s.rad[:, 1])[:, None, None]; th = 2 * np.pi * f[None, :, None]
        P = c[:, None] + R * (np.cos(th) * r[:, None] + s.k * np.sin(th) * z[:, None]); b = suave(0, s.entra, t)[:, None, None] ** .8; P = s.aro(f)[None] * (1 - b) + P * b
        if s.H is not None: m = t > 1e-6; P[m] = s.H.aparta(P[m].reshape(-1, 3), s.d).reshape(P[m].shape)
        return P
    def hoja(s, tramos, nv=40, nu=26, puno='puno', lados=('cos_d', 'cos_t')):
        """a piece of it: tramos = [(name of the edge at the armhole, f at its start, f at its end)] from the front backwards (f falling)"""
        L = [(n, s.aro(np.linspace(a, b, 30))) for n, a, b in tramos]; m = cuenta(L, nu); f = np.concatenate([np.linspace(a, b, k + 1)[0 if i == 0 else 1:] for i, ((n, a, b), k) in enumerate(zip(tramos, m))]); P = s(f, 1 - np.linspace(0, 1, nv + 1)); P[-1] = s.aro(f); return Parche([(puno, P[0])], [(lados[1], P[:, -1])], L, [(lados[0], P[:, 0])], nu, nv, puntos=P)


def eje(J, S, n=60):
    """middle line of an arm from the shoulder to the wrist, smooth at the elbow"""
    h, c, u = J[S + '_UpperArm'], J[S + '_Forearm'], J[S + '_Hand']; return pasos(curva([h, (h + c) / 2, c, (c + u) / 2, u]), n)


# ---- bodies of our own, from the common one
PIERNA = np.array([  # height, centre x, half width, front z, back z: a man's leg in stockings
    (.560, .104, .066, .084, -.060), (.500, .108, .058, .076, -.052), (.450, .109, .0545, .064, -.054), (.400, .110, .0555, .054, -.066), (.350, .111, .0560, .045, -.073), (.300, .112, .0520, .037, -.069), (.250, .1135, .0445, .030, -.058),
    (.200, .115, .0375, .025, -.050), (.160, .116, .0335, .023, -.047), (.130, .1165, .0330, .024, -.048), (.105, .117, .0365, .030, -.053), (.080, .117, .0380, .040, -.056), (.040, .117, .0380, .055, -.056)])


def anillo_pierna(y, a, d=0.):
    """the left leg at height y, a: angle from the front (0) towards the outside (pi/2)"""
    k = np.argsort(PIERNA[:, 0]); from scipy.interpolate import PchipInterpolator as I
    cx, w, f, b = [I(PIERNA[k, 0], PIERNA[k, i])(np.clip(y, .04, .56)) for i in (1, 2, 3, 4)]; s, c = np.sin(a), np.cos(a); p = 2.25; h = (f - b) / 2 + d; q = (np.abs(s) ** p + np.abs(c) ** p) ** (-1 / p); med = .004 * np.exp(-((y - np.where(s < 0, .335, .375)) / .05) ** 2); return np.stack([cx + s * q * (w + d + med), y + 0 * s, (f + b) / 2 + c * q * h], -1)


def piernas(X, W, nombres):
    """legs of the common body (they were taken from men in trousers) made into legs"""
    X = X.copy(); g = W[:, [i for i, n in enumerate(nombres) if any(q in n for q in ('Thigh', 'Calf', 'Foot'))]].sum(1); y = X[:, 1]; k = np.flatnonzero((g > .5) & (y < .57) & (y > .075)); P = X[k] * [1, 1, 1]; m = np.sign(P[:, 0]); P[:, 0] *= m; c = anillo_pierna(P[:, 1], 0 * m + np.pi / 2); f = anillo_pierna(P[:, 1], 0 * m); a = np.arctan2(P[:, 0] - np.interp(P[:, 1], PIERNA[::-1, 0], PIERNA[::-1, 1]), P[:, 2] - c[:, 2]); Q = anillo_pierna(P[:, 1], a); t = (suave(.56, .49, P[:, 1]) * suave(.078, .105, P[:, 1]))[:, None]; P = P * (1 - t) + Q * t; P[:, 0] *= m; X[k] = P; return X


def barriga(X, W, nombres, sale=.075, y0=1.06):
    """a stout man: belly, flanks and chest filled out; legs as in piernas"""
    X = piernas(X, W, nombres); g = W[:, [i for i, n in enumerate(nombres) if any(q in n for q in ('Pelvis', 'Spine', 'Thigh', 'Clavicle'))]].sum(1); y = X[:, 1]; b = np.exp(-((y - y0) / np.where(y > y0, .175, .105)) ** 2) * g * suave(.76, .86, y); f = X[:, 2] - .01; a = np.arctan2(X[:, 0], f)
    d = b * sale * np.where(np.cos(a) > 0, .42 + .58 * np.clip(np.cos(a), 0, 1) ** 1.5, .42 - .12 * -np.cos(a)); r = np.hypot(X[:, 0], f) + 1e-9; X[:, 0] += X[:, 0] / r * d; X[:, 2] += f / r * d; return X


def brazos_abajo(C, g=34.):
    """the same body with its arms lowered g degrees, as people stand in the game: what sits on the shoulder is cut there and taken back to rest with C2.desnuda"""
    import copy
    D = copy.copy(C); M = np.tile(np.eye(4), (len(C.nombres), 1, 1)); nom = [n.replace('Bip01_', '') for n in C.nombres]
    for l, m in (('L', -1), ('R', 1)):
        i = nom.index(l + '_UpperArm'); a = np.radians(g) * m; R = np.eye(4); R[:2, :2] = [[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]; c = C.rest[i][:3, 3]; R[:3, 3] = c - R[:3, :3] @ c; baja = {i}
        for j in range(len(nom)):   # the bone and all that hangs from it
            k = j
            while k >= 0 and k not in baja and C.par[k] != k: k = int(C.par[k])
            if k in baja: baja.add(j)
        for j in baja: M[j] = R
    return D.pon(M)


def cuerpo_nuevo(de, a, f=piernas):
    d = dict(np.load(de, allow_pickle=False)); d['V'] = f(d['V'].astype(float), d['W'].astype(float), [str(x) for x in d['names']]); np.savez_compressed(a, **d)


if __name__ == '__main__':
    import sys; cuerpo_nuevo(*sys.argv[1:3], *([globals()[sys.argv[3]]] if len(sys.argv) > 3 else []))   # in.npz out.npz [barriga]
