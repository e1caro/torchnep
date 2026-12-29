"""What La Paqui wears of the lost property, sewn, pinned and strapped on her jacket: single gloves laid like tiles from the hem up, no two alike; four stopped watches on each arm; six pairs of spectacles on chains; a stopped clock for a brooch; three labels.
    python prendas/perdidos.py <body.npz> <folder of drapes> <folder out>          after `paqui.chaqueta`; then mete.mjs, as with any garment
Class `cinta` with no looseness: gloves bend with the cloth they lie on, hard things move whole with the place where they are fixed. Lighter levels are drawn simpler, never merged."""
import sys, os, json; sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__))), os.path.dirname(os.path.abspath(__file__))]
import numpy as np; from PIL import Image, ImageDraw, ImageFont; from scipy.ndimage import distance_transform_edt, gaussian_filter
from cuerpo import Cuerpo, cerca; from hace import Fina; import paqui as Q; from patron import dentro, tri
from adornos import base

TELAS = [dict(tela='cuero', color='8a2a26', brillo=.42), dict(tela='cuero', color='1f1c1e', brillo=.40), dict(tela='cuero', color='8f5c36', brillo=.50), dict(tela='tricot', color='2f4468'), dict(tela='tricot', color='cbbf9e'), dict(tela='tricot', color='b2527a'), dict(tela='tricot', color='3f6a48'), dict(tela='tricot', color='b8862e'), dict(tela='cuero', color='e2b02c', relieve=.06, brillo=.24), dict(tela='saten', color='d9d2c4'), dict(tela='lona', color='85888c'),
    dict(tela='cuero', color='c99a45', relieve=.06, metal=.92, brillo=.30), dict(tela='cuero', color='2a1c18', relieve=.5, brillo=.38), dict(tela='cuero', color='efe9da', relieve=.04, brillo=.35), dict(tela='cuero', color='6f8290', relieve=.02, metal=.35, brillo=.08), dict(tela='cuero', color='a03048', relieve=.04, brillo=.28)]
ORO, NEGRO, BLANCO, CRISTAL, ROJO = 11, 12, 13, 14, 15
# ---- the gloves: outline of a right hand seen from its back, x in half palms (thumb to the right), y from the cuff (0) to the tip of the middle finger (1)
MANO = [(-1.00, .44), (-1.03, .60), (-1.06, .755), (-.98, .80), (-.82, .81), (-.71, .775), (-.62, .625), (-.62, .885), (-.53, .940), (-.33, .945), (-.22, .895), (-.115, .625), (-.08, .945), (.03, .995), (.26, 1.), (.36, .945), (.41, .625), (.52, .885), (.62, .930), (.84, .920), (.95, .865), (1.00, .60), (1.06, .555), (1.32, .70), (1.45, .735), (1.60, .695), (1.58, .60), (1.30, .435), (.96, .315)]
MANOPLA = [(-1.02, .42), (-1.08, .62), (-1.02, .80), (-.78, .93), (-.30, .99), (.25, 1.), (.72, .93), (.98, .78), (1.03, .56), (1.12, .545), (1.36, .67), (1.50, .70), (1.62, .655), (1.60, .57), (1.32, .42), (.96, .31)]
DEDOS = [((1, 7), (-.86, .72)), ((6, 12), (-.41, .80)), ((11, 17), (.14, .84)), ((16, 22), (.74, .78)), ((22, 29), (1.30, .60))]   # which points of the outline each finger is, and its ridge
PALMA = [0, 1, 6, 11, 16, 21, 22, 28]; CENTRO = [(0, .07), (-.42, .15), (.42, .15), (0, .29), (-.5, .42), (.5, .42), (0, .52)]
puno = lambda a, m, c=.22: ([(m * 1.0, c), (a, 0)], [(-a, 0), (-m * 1.0, c)])
# kind: hand, half width at the cuff and at the wrist, height of the wrist, length and half palm in metres, places in TELAS
CLASES = dict(piel=(MANO, .84, .72, .22, .215, .0445, (0, 1, 2)), punto=(MANO, .80, .78, .24, .205, .0450, (3, 4, 5, 6, 7)), manopla=(MANOPLA, .82, .80, .24, .200, .0470, (3, 4, 5, 6, 7)), fregar=(MANO, 1.06, .86, .27, .250, .0470, (8,)), noche=(MANO, .98, .70, .30, .275, .0415, (9,)), trabajo=(MANO, 1.16, .84, .25, .235, .0490, (10, 2)))
NOMBRES = list(CLASES); CX, CY = 256, 512; ANCHO, ALTO = 1024, 1024; UX = (-1.30, 1.80); UY = (-.03, 1.03)
sm = lambda t, w=.03: 1 / (1 + np.exp(np.clip(-t / w, -60, 60)))


def contorno(c, i):
    """outline of one kind at level i"""
    M, a, m, h, _, _, _ = CLASES[c]; d, z = puno(a, m, h)
    if i == 0: return np.array(z[:1] + [(z[0][0] * .5 + z[1][0] * .5, h * .5)] + z[1:] + M + d[:1] + [(d[0][0] * .5 + d[1][0] * .5, h * .5)] + d[1:])
    G = [(-1.02, .50), (-1.00, .80), (-.10, .985), (.45, .97), (.98, .86), (1.05, .56), (1.50, .72), (1.58, .60), (.96, .32)] if i == 1 else [(-1.0, .78), (.2, 1.), (1.15, .72)]
    return np.array(z[:1 if i == 2 else 2] + G + d[0 if i == 1 else 1:])


def motivo(c):
    """relief of one kind, in metres, over its cell of the picture"""
    M, a, m, h_, L, p, _ = CLASES[c]; dx, dy = (UX[1] - UX[0]) * p / CX, (UY[1] - UY[0]) * L / CY; x = UX[0] + (np.arange(CX) + .5) / CX * (UX[1] - UX[0]); y = UY[0] + (np.arange(CY) + .5) / CY * (UY[1] - UY[0]); x, y = np.meshgrid(x, y); q = contorno(c, 0); mas = dentro(np.c_[x.ravel(), y.ravel()], q).reshape(x.shape); d = distance_transform_edt(mas, sampling=(dy, dx)); r = .0095; h = r * np.sqrt(np.clip(1 - (1 - np.minimum(d / r, 1)) ** 2, 0, 1)) * .8; g = np.random.default_rng(len(c)); X, Y = x * p, y * L
    linea = lambda x0, y0, x1, y1: (lambda t: np.hypot(X - (x0 + t * (x1 - x0)) * p, Y - (y0 + t * (y1 - y0)) * L))(np.clip(((X / p - x0) * (x1 - x0) * p * p + (Y / L - y0) * (y1 - y0) * L * L) / ((x1 - x0) ** 2 * p * p + (y1 - y0) ** 2 * L * L), 0, 1)); hundido = lambda D, a_, w: -a_ * np.exp(-(D / w) ** 2); arr = gaussian_filter(g.normal(size=x.shape), (7, 16)); arr /= arr.std(); h = h + .00055 * arr * (d > .002)
    if c == 'piel':
        for x0 in (-.52, -.02, .48): D = linea(x0, .36, x0 * .92, .60); h += .0011 * np.exp(-(D / .0011) ** 2) - .0006 * np.exp(-((D - .0026) / .0012) ** 2)
        h += hundido(np.abs(Y - .012 * 1.), .0006, .0009) + .0009 * sm(.011 - Y, .0008) - .0014 * np.exp(-((Y - h_ * L) / .006) ** 2) * (.7 + .3 * np.cos(X * 700)); D = np.hypot(X - .30 * p, Y - .11 * L); h += .0022 * np.sqrt(np.clip(1 - (D / .0052) ** 2, 0, 1)); h += hundido(np.abs(X), .0008, .0008) * (Y < .16 * L)
    if c in ('punto', 'manopla'): k = sm((h_ - .015) * L - Y, .0012); h += k * .0011 * np.cos(X / .0052 * 2 * np.pi) - .0010 * np.exp(-((Y - (h_ - .015) * L) / .002) ** 2)
    if c == 'manopla':   # a star knitted on its back
        u, v = X, Y - .56 * L; R, t = np.hypot(u, v), np.arctan2(u, v); e = np.minimum(np.abs((t % (np.pi / 4)) - np.pi / 8), 9) * R; h += .0014 * sm(.0035 - np.abs(R * np.sin((t + np.pi / 8) % (np.pi / 4) - np.pi / 8)), .0006) * sm(.021 - R, .0008) + .0014 * sm(.0022 - np.abs(R - .013), .0005) * (np.cos(t * 8) < .2)
    if c == 'fregar':
        h += .0024 * np.exp(-((Y - .004) / .0032) ** 2) + .0009 * arr * np.exp(-((Y - h_ * L) / .03) ** 2); k = sm(Y - .66 * L, .004); h += k * .0008 * sm(np.cos((X + Y) / .0052 * 2 * np.pi) * np.cos((X - Y) / .0052 * 2 * np.pi), .15)
    if c == 'noche':
        w = np.exp(-((Y - .20 * L) / (.16 * L)) ** 2); h += w * .0016 * np.sin(Y / .013 * 2 * np.pi + 5 * np.sin(X / .05) + arr * .7) + hundido(np.abs(Y - .008), .0005, .0009)
        for yb in (.27, .31, .35): D = np.hypot(X - .25 * p, Y - yb * L); h += .0024 * np.sqrt(np.clip(1 - (D / .0034) ** 2, 0, 1))
    if c == 'trabajo':
        for yy, w_ in ((.03, .0008), (.045, .0008), (.235, .0010), (.255, .0010)): h += hundido(np.abs(Y - yy * L), .0007, w_)
        h += .0014 * sm(.055 * L - np.abs(Y - .475 * L), .0008) * (d > .003) + hundido(np.abs(np.abs(Y - .475 * L) - .045 * L), .0007, .0008) + sum(hundido(linea(x0, .54, x0, .62), .0008, .001) for x0 in (-.55, -.08, .44))
    return np.where(mas, h, 0), mas, dx, dy


def cuadro(o):
    """one picture for all: six gloves of 256 x 512, and in the last quarter the dial of a watch, a big dial, a label and flat ground"""
    N = np.zeros((ALTO, ANCHO, 3)); N[..., 2] = 1; A = np.ones((ALTO, ANCHO))
    def pon(h, dx, dy, s, m=None, ink=None):
        if m is not None: j = distance_transform_edt(~m, return_indices=True)[1]; h = np.where(m, h, h[j[0], j[1]])
        h = gaussian_filter(h, .8); a, b = -np.gradient(h, axis=1) / dx, np.gradient(h, axis=0) / dy; q = np.stack([a, b, np.ones_like(a)], -1); N[s] = q / np.linalg.norm(q, axis=-1, keepdims=True); A[s] = np.clip(1 - 260 * np.clip(gaussian_filter(h, 6) - h, 0, 1), .35, 1) * (1 if ink is None else ink)
    for i, c in enumerate(NOMBRES): h, m, dx, dy = motivo(c); y, x = divmod(i, 4); pon(h, dx, dy, (slice(y * CY, (y + 1) * CY), slice(x * CX, (x + 1) * CX)), m)
    g = (np.arange(256) + .5) / 128 - 1; x, y = np.meshgrid(g, g); R, t = np.hypot(x, y), np.arctan2(x, -y)
    for n, (cx, cy, gordo) in enumerate(((512, 512, 1.), (768, 512, .7))):   # dials: the marks are sunk and dark
        k = (np.cos(t * 12) > .93 - .10 * n) * (R > .66 - .06 * n) * (R < .86) + (np.cos(t * 60) > .9) * (R > .89) * (R < .95); k = gaussian_filter(k.astype(float), .9); pon(-.0004 * k + .0003 * sm(.40 - R, .03), .00015, .00015, (slice(cy, cy + 256), slice(cx, cx + 256)), None, 1 - .93 * np.clip(k * 1.3, 0, 1))
    im = Image.new('L', (256, 128), 0); w = ImageDraw.Draw(im); from matplotlib import font_manager as fm; fu = fm.findfont(fm.FontProperties(family='DejaVu Sans Mono', weight='bold')); f = lambda z: ImageFont.truetype(fu, z)
    w.rectangle((8, 8, 247, 119), outline=255, width=3); w.text((128, 40), 'PERDIDO', font=f(38), fill=255, anchor='mm'); w.text((128, 84), 'SIN DUEÑO', font=f(34), fill=255, anchor='mm'); k = gaussian_filter(np.asarray(im) / 255., .6); g = np.random.default_rng(4); ar = gaussian_filter(g.normal(size=k.shape), 14); pon(-.0005 * k + .0009 * ar / ar.std() * .3, .0002, .0002, (slice(768, 896), slice(512, 768)), None, 1 - .92 * k)
    os.makedirs(o, exist_ok=True); Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(o + '/n.png'); Image.fromarray((A * 255 + .5).astype(np.uint8)).save(o + '/ao.png')


AL = (.003, .005, .014)   # what the light meshes of the jacket stand off its drape (two garments below)
LISO = np.array([900., 900.]) / 1024; un = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)


class Tela:
    """the outside of the jacket: nearest place, way out, and weights"""
    def __init__(s, F, W, piezas, sube): t = np.concatenate([F.de[k] for k in piezas]); s.T = F.T[t]; s.N = F.N; s.X = F.X + F.N * sube; s.W = W; s.b = s.X[np.unique(s.T)]
    def __call__(s, P): h, w, d = cerca(P, s.X, s.T); return (s.X[s.T[h]] * w[..., None]).sum(1), un((s.N[s.T[h]] * w[..., None]).sum(1))
    def pesos(s, P): h, w, _ = cerca(P, s.X, s.T); return (s.W[s.T[h]] * w[..., None]).sum(1)
    def anillo(s, y):
        """the way round at a height, from the front centre to the person's left"""
        q = s.b[np.abs(s.b[:, 1] - y) < .006]; c = np.array([0, y, (q[:, 2].min() + q[:, 2].max()) / 2]); a = np.arctan2(q[:, 0], q[:, 2] - c[2]) % (2 * np.pi); g = np.linspace(0, 2 * np.pi, 145); r = np.hypot(q[:, 0], q[:, 2] - c[2]); R = np.array([r[np.abs((a - z + np.pi) % (2 * np.pi) - np.pi) < .05].max(initial=0) for z in g]); R = np.where(R > 0, R, np.interp(g, g[R > 0], R[R > 0])); P = np.c_[np.sin(g) * R, np.full(145, y), np.cos(g) * R + c[2]]; return P, np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]


def guantes(S, y_hem, semilla=8):
    """where each is sewn by its cuff: rows from the hem up, the higher over the lower"""
    g = np.random.default_rng(semilla); o = []; usado = set(); antes = []
    for f, y in enumerate((.935, 1.020, 1.105, 1.190, 1.275, 1.355)):
        P, L = S.anillo(y); n = int(L[-1] / .0800); x0 = (.070, .074, .074, .080, .150, .40)[f]; l = np.linspace(x0, L[-1] - x0, n - (1 if f < 4 else 3) if f < 5 else 4); fila = []
        for j, q in enumerate(l):
            p = np.array([np.interp(q, L, P[:, k]) for k in range(3)]); lado = abs(p[0]) / np.abs(P[:, 0]).max()
            if f >= 3 and lado > .93: continue   # under the arm
            veta = {z for w, z in fila + antes if np.linalg.norm(w - p) < .18}
            for _ in range(60):
                c = NOMBRES[g.choice(6, p=[.29, .27, .15, .06, .10, .13])]; z = int(g.choice(CLASES[c][6])); m = int(g.choice([-1, 1]))
                if z not in veta and (c, z, m) not in usado or _ > 45 and z not in veta: break
            usado.add((c, z, m)); fila.append((p, z)); e = float(g.uniform(.93, 1.05)); o.append(dict(c=c, z=z, m=m, p=p + [0, g.normal() * (.006 if f < 4 else .011), 0], giro=float(g.normal() * .13), e=e, f=f, par=j % 2, dobla=float(g.normal() * .10), al=float(g.uniform(.4, 1.3))))
        antes = fila
    return o


def tiende(S, a, giro, largo_, ancho, y_hem, K=9, J=3):
    """the ground a glove lies on: a grid walked down the cloth from where it is sewn, and past the hem straight down. Rows from the cuff to the fingers, columns across; way out at each point"""
    ds = largo_ / K; dx = ancho / J; p, n = S(a[None]); p, n = p[0], n[0]; ab = np.array([0, -1., 0]); d = un(ab - n * (ab @ n)); b = np.cross(d, n); b *= np.sign(b @ np.cross(n, [0, 1., 0]) * -1) or 1; d = d * np.cos(giro) + b * np.sin(giro); G = np.zeros((K + 1, 2 * J + 1, 3)); M = np.zeros_like(G); r = np.cross(n, d); r *= np.sign(r @ np.cross([0, 1., 0], n)) or 1
    for k in range(K + 1):
        if k:
            t = un(d - n * (d @ n)); q = p + t * ds
            if q[1] > y_hem + .004: (p, n) = [z[0] for z in S(q[None])]
            else: d = un(d + ab * .5); G[k:] = G[k - 1] + (d * ds)[None] * (np.arange(1, K + 2 - k)[:, None, None]); M[k:] = M[k - 1]; break
        r = un(r - n * (r @ n)); G[k, J], M[k, J] = p, n
        for s in (1, -1):
            q, m, w = p, n, r * s
            for j in range(1, J + 1): w = un(w - m * (w @ m)); (q, m) = [z[0] for z in S((q + w * dx)[None])]; G[k, J + s * j], M[k, J + s * j] = q, m
    return G, un(M)


def guante(S, g, i, y_hem, suelo, puesto):
    """one glove: places, normals, picture places, cloth places, triangles"""
    M, a, m, h, L, p, _ = CLASES[g['c']]; L, p = L * g['e'], p * g['e']; q = contorno(g['c'], i); n0 = len(q)
    if i == 0 and g['c'] != 'manopla': D = np.array(CENTRO + [z for _, z in DEDOS]); q = np.vstack([q, D])
    elif i == 0: D = np.array([(0, .07), (-.45, .16), (.45, .16), (0, .30), (-.5, .45), (.5, .45), (0, .58), (-.5, .76), (.35, .78), (1.28, .575)]); q = np.vstack([q, D])
    elif i == 1: q = np.vstack([q, [(0, .30), (0, .68)]])
    if i == 0 and g['c'] != 'manopla':   # palm and cuff, then a fan for each finger
        e = np.r_[0:3, [3 + z for z in PALMA], 3 + len(M):n0, n0:n0 + len(CENTRO)]; m0 = len(e) - len(CENTRO); T = [e[tri(q[e] * [p, L], q[e[:m0]] * [p, L])]]
        for z, ((a0, a1), _) in enumerate(DEDOS): k = 3 + np.arange(a0, a1); T.append(np.c_[k, np.roll(k, -1), np.full(len(k), n0 + len(CENTRO) + z)])
        T = np.vstack(T)
    else: T = tri(q * [p, L], q[:n0] * [p, L])
    u, v = q[:, 0].copy(), q[:, 1]; G, N = suelo; K, J = G.shape[0] - 1, G.shape[1] // 2; W = (UX[1] + .1) * p; x = g['m'] * (u * p + g['dobla'] * np.clip(v - .55, 0, 1) ** 2 * L); s, t = np.clip(v * K, 0, K - 1e-6), np.clip((x / W + 1) * J, 0, 2 * J - 1e-6); a_, b_ = s.astype(int), t.astype(int); fs, ft = (s - a_)[:, None], (t - b_)[:, None]; en = lambda Z: Z[a_, b_] * (1 - fs) * (1 - ft) + Z[a_ + 1, b_] * fs * (1 - ft) + Z[a_, b_ + 1] * (1 - fs) * ft + Z[a_ + 1, b_ + 1] * fs * ft; P, Nn = en(G), un(en(N))
    alto = np.where(np.arange(len(q)) < n0, .0012, .0075) * (1, .8, .6)[i]; alto = np.where((np.arange(len(q)) >= n0) & (v < .1), .003, alto); z = AL[i] + (.0022, .0035, .0060)[i] + alto + (.0050 + .002 * g['par']) * np.clip(v * 1.7 - .35, 0, 1) * (1 if g['f'] else .5) + .006 * g['al'] * np.clip(v - .6, 0, 1) ** 1.4 / .28 + .0022 * g['par']; z = apila(P, Nn, z, T, puesto); X = P + Nn * z[:, None]; puesto[1] = np.vstack([puesto[1], T + len(puesto[0])]); puesto[0] = np.vstack([puesto[0], X]); puesto[2] = np.vstack([puesto[2], P]); puesto[3] = np.vstack([puesto[3], Nn]); puesto[4] = np.r_[puesto[4], z]
    f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where(((f * Nn[T].sum(1)).sum(1) < 0)[:, None], T[:, ::-1], T); f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); V = np.zeros_like(X); [np.add.at(V, T[:, k], f) for k in range(3)]; V = un(un(V) + .5 * Nn); y, xx = divmod(NOMBRES.index(g['c']), 4); U = np.c_[(xx + (u - UX[0]) / (UX[1] - UX[0])) * CX / ANCHO, (y + (v - UY[0]) / (UY[1] - UY[0])) * CY / ALTO]
    ao = np.where(np.arange(len(q)) < n0, .80, 1.) * np.where(v < .02, .8, 1); return X, V, U, np.c_[u * p, -v * L], T, ao, S.pesos(P)


def altura(P, N, X, T, lejos=.09):
    """how high over each place P, along its N, the triangles T stand (-1: none there)"""
    o = np.full(len(P), -1.); 
    if not len(T): return o
    a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; m = (a + b + c) / 3
    for i in range(len(P)):
        k = np.flatnonzero(np.abs(m - P[i]).max(1) < lejos)
        if not len(k): continue
        e, f, s = b[k] - a[k], c[k] - a[k], P[i] - a[k]; h = np.cross(N[i], f); d = (e * h).sum(1); d = np.where(np.abs(d) < 1e-14, 1e-14, d); u = (s * h).sum(1) / d; q = np.cross(s, e); v = (q @ N[i]) / d; t = (f * q).sum(1) / d; z = t[(u > -1e-6) & (v > -1e-6) & (u + v < 1 + 1e-6) & (t > -.004) & (t < .06)]; o[i] = z.max() if len(z) else -1.
    return o


def apila(P, N, z, T, puesto, hueco=.0028):
    """lifts one glove over those already sewn: its points over their faces, and its faces over their points"""
    X, F, Pp, Np, zp = puesto; z = z.copy()
    if not len(F): return z
    h = altura(P, N, X, F); z = np.maximum(z, np.where(h > -1, h + hueco, z)); c = P.mean(0); k = np.flatnonzero(np.linalg.norm(Pp - c, axis=1) < .22)
    for _ in range(5):
        Y = P + N * z[:, None]; a, b, d = Y[T[:, 0]], Y[T[:, 1]], Y[T[:, 2]]; sube = np.zeros(len(P)); hay = False
        for i in k:
            e, f, s = b - a, d - a, Pp[i] - a; q = np.cross(Np[i], f); g = (e * q).sum(1); g = np.where(np.abs(g) < 1e-14, 1e-14, g); u = (s * q).sum(1) / g; r = np.cross(s, e); v = (r @ Np[i]) / g; t = (f * r).sum(1) / g; m = np.flatnonzero((u > 0) & (v > 0) & (u + v < 1) & (t > -.01) & (t < zp[i] + hueco * .8))
            for j in m: np.maximum.at(sube, T[j], zp[i] + hueco - t[j]); hay = True
        z += sube
        if not hay: break
    for _ in range(2):   # no single point stands up alone
        s_, n_ = np.zeros(len(z)), np.zeros(len(z)); [(np.add.at(s_, T[:, a_], z[T[:, b_]]), np.add.at(n_, T[:, a_], 1)) for a_ in range(3) for b_ in range(3) if a_ != b_]; z = np.maximum(z, s_ / np.maximum(n_, 1) - .003)
    return z


class Pieza:
    """puts one thing together out of rings and faces, all joined"""
    def __init__(s): s.X, s.N, s.U, s.M, s.T, s.Z = [], [], [], [], [], []; s.n = 0
    def pon(s, X, N, T, z, U=None, M=None): X = np.asarray(X, float); k = len(X); f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); N = np.broadcast_to(N, X.shape); T = np.where(((f * N[T].sum(1)).sum(1) < 0)[:, None], T[:, ::-1], T); s.X.append(X); s.N.append(un(N)); s.U.append(np.tile(LISO, (k, 1)) if U is None else U); s.M.append(X[:, :2] if M is None else M); s.T.append(T + s.n); s.Z.append(np.full(k, z)); s.n += k; return s
    def ata(s, a, b): s.T.append(np.array([[a, b, b + 1]]))   # a sliver between two parts, so that they are one piece
    def da(s): return np.vstack(s.X), np.vstack(s.N), np.vstack(s.U), np.vstack(s.M), np.vstack(s.T), np.concatenate(s.Z)


faja = lambda n, cierra=True: (lambda k, j: np.vstack([np.c_[k, j, j + n], np.c_[k, j + n, k + n]]))(np.arange(n if cierra else n - 1), (np.arange(n if cierra else n - 1) + 1) % n)
abanico = lambda n: np.c_[np.arange(n), (np.arange(n) + 1) % n, np.full(n, n)]


def esfera(o, c, u, w, n, r, alto, lados, celda, hora, caja=ORO, i=0, bisel=.80):
    """case and dial: c centre, u right, w up, n out. celda: corner of the picture of its dial"""
    a = np.arange(lados) / lados * 2 * np.pi; R = np.sin(a)[:, None] * u + np.cos(a)[:, None] * w; k = o.n
    if i == 0:
        o.pon(np.vstack([c + R * r, c + R * r + n * alto * .75]), np.vstack([R, R]), faja(lados), caja); o.pon(np.vstack([c + R * r + n * alto * .75, c + R * r * bisel + n * alto]), np.vstack([R + n * .6, n - R * .2 + 0 * R]), faja(lados), caja)
    z = alto * (.86 if i == 0 else 1); rr = r * (bisel if i == 0 else 1); q = np.c_[np.sin(a), -np.cos(a)] * .97; o.pon(np.vstack([c + R * rr + n * z, [c + n * z]]), n, abanico(lados), BLANCO, (np.asarray(celda) + 128 + 128 * np.vstack([q, [[0, 0]]])) / 1024)
    if i < 2:
        for g, l, an in ((hora * np.pi / 6, .56, .095), ((hora * 7.3) % 12 * np.pi / 6, .86, .070)): d = np.sin(g) * u + np.cos(g) * w; e = np.cross(n, d); o.pon([c + n * z, c + d * rr * l * .2 + e * rr * an + n * (z + r * .03), c + d * rr * l + n * (z + r * .03), c + d * rr * l * .2 - e * rr * an + n * (z + r * .03)], n, np.array([[0, 1, 2], [0, 2, 3]]), NEGRO)
    if i == 0 and r > .03:
        for t in range(12): g = t * np.pi / 6; d = np.sin(g) * u + np.cos(g) * w; e = np.cross(n, d) * (.030 if t % 3 else .055) * rr; o.pon([c + d * rr * .66 - e + n * (z + .0004), c + d * rr * .66 + e + n * (z + .0004), c + d * rr * .86 + e + n * (z + .0004), c + d * rr * .86 - e + n * (z + .0004)], n, np.array([[0, 1, 2], [0, 2, 3]]), NEGRO); o.ata(k, o.n - 4)
    return k


def cosas(F, G, S, S2, i, y_hem, puesto):
    """watches, clock, spectacles and labels at level i"""
    encima = lambda P, n: float(max(0, altura(np.atleast_2d(P), np.broadcast_to(n, np.atleast_2d(P).shape), puesto[0], puesto[1]).max()))   # how high the gloves stand there
    o = []; g = np.random.default_rng(3); H = G.med['H']; ar = np.array([0, 1., 0]); eje = lambda n: (lambda u: (u, np.cross(n, u)))(un(np.cross(ar, n)))
    for s, m in (('i', 1), ('d', -1)):
        k = f'manga_{s}'; b = dict(G.p[k].b); lin = np.vstack([b['dentro_t'], b['boca']]) if m > 0 else np.vstack([b['dentro_t'], b['boca']])
        for j, r in enumerate(Q.RELOJES):
            y = H - r; wa = np.abs(np.interp(y, *np.array(sorted(map(tuple, np.asarray(b['dentro_t'])[:, ::-1]))).T)); n = (18, 9, 5)[i]; x0 = m * (-.006 + .012 * ((j * 7) % 3 - 1)); x = (x0 + np.arange(n) * 2 * wa / n + wa) % (2 * wa) - wa; X, N, u, w = base(F, k, np.c_[x, np.full(n, y)]); X = X + N * (AL[i] + .0052); tono = [NEGRO, 2, ORO, NEGRO, 0, 1, NEGRO, ORO][j + (4 if m < 0 else 0)]; p = Pieza(); an = .0088; p.pon(np.vstack([X - w * an, X + w * an]), np.vstack([N - w * .15, N + w * .15]), faja(n), tono, None, np.vstack([np.c_[x, np.zeros(n)], np.c_[x, np.full(n, 2 * an)]]))
            X0, N0, u0, w0 = [q[0] for q in base(F, k, (x0, y))]; u0, w0 = u0 * 1., w0 * 1.; f = p.n; esfera(p, X0 + N0 * (AL[i] + .0054), u0, w0, N0, .0165 + .0022 * ((j + (m > 0)) % 3), .0062, (12, 7, 4)[i], (512, 512), 1 + (j * 5 + 3 * (m > 0)) % 12, ORO if j % 2 else NEGRO, i); p.ata(0, f); o.append((p.da(), X0))
    # the clock she wears as a brooch
    c, n = [q[0] for q in S2(np.array([[.150, 1.372, .3]]))]; u, w = eje(n); p = Pieza(); esfera(p, c + n * .003, u, w, n, .034, .011, (20, 12, 6)[i], (768, 512), 4, ORO, i, .84); o.append((p.da(), c + [0, .036, 0]))
    # six pairs of spectacles on chains
    LUG = [(-.062, 1.300, NEGRO), (.066, 1.282, ORO), (-.104, 1.236, ROJO), (.108, 1.216, 2), (-.056, 1.176, ORO), (.058, 1.158, NEGRO)]
    for j, (x, y, tono) in enumerate(LUG):
        lado = np.sign(x); c, n = [q[0] for q in S2(np.array([[x, y, .3]]))]; n = un(n * [1, .4, 1]); u, w = eje(n); giro = (j * 37 % 11 - 5) * .035; u, w = u * np.cos(giro) + w * np.sin(giro), w * np.cos(giro) - u * np.sin(giro); c = c + n * (.0105 + .0015 * (j % 3) + encima([c + u * a_ + w * b_ for a_ in (-.045, -.026, 0, .026, .045) for b_ in (-.018, 0, .018)], n)); p = Pieza(); L_ = (12, 8, 4)[i]; a = np.arange(L_) / L_ * 2 * np.pi; r = .0200 if i < 2 else .0235; gordo = .0034 if i < 2 else 0
        ojo = lambda z, rr, nn: c + u * z * .0262 + (np.sin(a)[:, None] * u + np.cos(a)[:, None] * w * (1 if tono != 2 else .86)) * rr + n * nn; P = [ojo(z, r + gordo, .0018 if i < 2 else 0) for z in (1, -1)]; h = L_ // 4; puente = [P[0][3 * h], P[1][h]]   # the inner side of each ring
        for z, o_ in zip((1, -1), P):
            R = np.sin(a)[:, None] * u + np.cos(a)[:, None] * w; p.pon(np.vstack([ojo(z, r, 0), [c + u * z * .0262 + n * .0012]]), n + .25 * np.vstack([R, 0 * n]), abanico(L_), CRISTAL)
            if i < 2: p.pon(np.vstack([o_, ojo(z, r, 0)]), np.vstack([n * .8 + R, n - R * .5]), faja(L_), tono)
        p.pon([puente[1], puente[0], puente[0] + w * .0036, puente[1] + w * .0036], n, np.array([[0, 1, 2], [0, 2, 3]]), tono)
        fin = puente[0] + w * .0036; q = np.array([[lado * (.088 + .004 * j), 1.462, .06], [lado * (.092 + .004 * j), 1.43, .3], [(lado * .098 + x) / 2, (1.41 + y) / 2, .3], fin]); tt = np.linspace(0, 1, (11, 6, 3)[i]); q = np.stack([np.interp(tt, [0, .13, .56, 1], q[:, k]) for k in range(3)], 1); s3, n3 = S2(q[:-1]); q[:-1] = s3 + n3 * (.0050 + .004 * tt[:-1, None] ** 2 + np.array([encima(a_, b_) for a_, b_ in zip(s3, n3)])[:, None]); t3 = un(np.gradient(q, axis=0)); nn = np.vstack([n3, n]); e = un(np.cross(t3, nn)); gr = (.0010, .0014, .0020)[i]; m_ = len(q); p.pon(np.vstack([q - e * gr - nn * gr, q, q + e * gr - nn * gr]), np.vstack([nn - e, nn, nn + e]), np.vstack([faja(m_, False), faja(m_, False) + m_]), ORO, None, np.vstack([np.c_[np.full(m_, .002 * z), -tt * .3] for z in range(3)]))
        o.append((p.da(), q[0]))
    for m, l in ((1, 'L'), (-1, 'R')):   # the cuffs of her blouse, two fingers longer than the jacket's
        a_, b_ = F.C.J[l + '_Forearm'], F.C.J[l + '_Hand']; d = un(b_ - a_); X = F.X[(F.X[:, 0] * m > .4)]; t = (X - b_) @ d; tm = t.max(); X = X[t > tm - .022]; t = (X - b_) @ d; c = (X.max(0) + X.min(0)) / 2; u, w = eje(d); q = np.c_[(X - c) @ u, (X - c) @ w]; an = np.arctan2(q[:, 1], q[:, 0]); L_ = (20, 10, 6)[i]; g = np.arange(L_) / L_ * 2 * np.pi; r = np.array([np.linalg.norm(q[np.abs((an - z + np.pi) % (2 * np.pi) - np.pi) < .35], axis=1).mean() if (np.abs((an - z + np.pi) % (2 * np.pi) - np.pi) < .35).any() else np.nan for z in g]); k_ = np.isfinite(r); r = np.interp(g, np.r_[g[k_] - 2 * np.pi, g[k_], g[k_] + 2 * np.pi], np.tile(r[k_], 3)); print(f'   {l} cuff ends {tm * 1000:.0f} mm below the wrist, radius {r.mean() * 1000:.0f} mm')
        r = np.minimum(r * .90, r - .004 ); e = np.cos(g)[:, None] * u + np.sin(g)[:, None] * w; fila = [(-.022, .97), (.004, .98), (.013, .985), (.0135, .93), (-.004, .90)][:: (1, 1, 2)[i]]; p = Pieza(); R = np.vstack([c + d * (z + (tm - (c - b_) @ d)) + e * (r * k_)[:, None] for z, k_ in fila]); T = np.vstack([np.vstack([np.c_[j_ * L_ + np.arange(L_), j_ * L_ + (np.arange(L_) + 1) % L_, (j_ + 1) * L_ + (np.arange(L_) + 1) % L_], np.c_[j_ * L_ + np.arange(L_), (j_ + 1) * L_ + (np.arange(L_) + 1) % L_, (j_ + 1) * L_ + np.arange(L_)]]) for j_ in range(len(fila) - 1)]); N = np.vstack([e * (1 if h_ < len(fila) / 2 else -1) + d * .2 for h_ in range(len(fila))]); f_ = np.cross(R[T[0, 1]] - R[T[0, 0]], R[T[0, 2]] - R[T[0, 0]]); T = T if f_ @ N[T[0, 0]] > 0 else T[:, ::-1]; p.pon(R, N, T, BLANCO); o.append((p.da(), X[t.argmax()]))
    for j, (x, y) in enumerate(((-.115, 1.075), (.128, 1.012), (-.150, .965))):   # labels on a string
        c, n = [q[0] for q in S(np.array([[x, y, .4]]))]; n = un(n * [1, .3, 1]); u, w = eje(n); gi = (-.10, .14, .06)[j]; u, w = u * np.cos(gi) + w * np.sin(gi), w * np.cos(gi) - u * np.sin(gi); c0 = c; c = c + n * (.0045 + encima([c - w * h_ + u * a_ for h_ in (0, .022, .038, .053) for a_ in (-.031, -.015, 0, .015, .031)], n)); p = Pieza(); a, b = .031, .0155; e = c - w * (.022 + b); q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]); uv = (np.array([512, 768]) + (q * [1, -1] * .5 + .5) * [256, 128]) / 1024
        q = np.vstack([q, [[0, 1]]]); uv = np.vstack([uv, (uv[2] + uv[3]) / 2]); p.pon(e + u * q[:, :1] * a + w * q[:, 1:] * b, n, np.array([[0, 1, 4], [1, 2, 4], [0, 4, 3]]), BLANCO, uv)
        if i < 2: p.pon([e + w * b, c - u * .0012, c + u * .0012], n, np.array([[0, 1, 2]]), NEGRO)
        o.append((p.da(), c0))
    return o


if __name__ == '__main__':
    cuerpo, d, out = sys.argv[1:4]; C = Cuerpo(cuerpo, 'reposo'); C.sale = d; G = Q.chaqueta(C); q = np.load(f'{d}/paqui_chaqueta.npz'); F = Fina(q, C, G); F.C = C; W = np.maximum(G.meta['pesos'](G, F, C), 0); cuerpo_ = ['del_i', 'del_d', 'esp_i', 'esp_d']; S = Tela(F, W, cuerpo_, 0.); S3 = [(Tela(F, W, cuerpo_, z), Tela(F, W, cuerpo_ + ['solapa_i', 'solapa_d'], z + .003)) for z in AL]; o = f'{out}/paqui_perdidos'; cuadro(o); yh = float(F.X[np.unique(F.T[F.de['esp_i']])][:, 1].min()) + .010
    gs = guantes(S, yh); suelos = [tiende(S, g['p'], g['giro'], CLASES[g['c']][4] * g['e'], (UX[1] + .1) * CLASES[g['c']][5] * g['e'], yh) for g in gs]; meta = dict(nombre='paqui_perdidos', clase='cinta', orden=3, telas=TELAS, tapa=['Pelvis', 'Spine', 'Neck', 'Clavicle', 'UpperArm', 'Forearm', 'Thigh', 'Calf', 'Foot', 'Toe'], huesos=list(C.nombres), rest=C.rest.swapaxes(1, 2).reshape(len(C.rest), 16).tolist(), padre=C.par.tolist(), niveles=[], mm=.12)
    for i in range(3):
        A = {k: [] for k in ('pos', 'nor', 'uv0', 'uv1', 'col', 'jo', 'we', 'idx')}; b = 0; L = []
        puesto = [np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0)]
        for g, s in zip(gs, suelos): X, N, U, M, T, ao, w = guante(S, g, i, yh, s, puesto); L.append((X, N, U, M + g['p'][0] * 3.1, T, np.full(len(X), g['z']), ao, w))
        L += [(*z[:3], z[3], z[4], z[5], np.ones(len(z[0])), p) for z, p in cosas(F, G, *S3[i], i, yh, puesto)]
        for X, N, U, M, T, z, ao, p in L:   # gloves go with the cloth under each of their points; hard things whole, with the place they are fixed at
            m = len(X); w = p if np.ndim(p) == 2 else np.repeat(S3[i][1].pesos(p[None]) if abs(p[0]) < .3 else W[[np.linalg.norm(F.X - p, axis=1).argmin()]], m, 0); j = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, j, 1); w8 = np.floor(w4 / w4.sum(1, keepdims=True) * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1)
            for k, v in (('pos', X), ('nor', N), ('uv0', U), ('uv1', M), ('col', np.c_[np.zeros(m), ao * 255, z * 16 + 8, np.full(m, 255)]), ('jo', j), ('we', w8), ('idx', T + b)): A[k].append(v)
            b += m
        for k, ty in (('pos', np.float32), ('nor', np.float32), ('uv0', np.float32), ('uv1', np.float32), ('col', np.uint8), ('jo', np.uint8), ('we', np.uint8), ('idx', np.uint32)): np.vstack(A[k]).astype(ty).tofile(f'{o}/{i}_{k}.bin')
        nt = sum(len(t) for t in A['idx']); meta['niveles'].append(dict(puntos=b, triangulos=nt)); print(f'   level {i}: {len(gs)} gloves, {len(L) - len(gs)} other things, {b} points {nt} triangles')
    json.dump(meta, open(o + '/meta.json', 'w'))
