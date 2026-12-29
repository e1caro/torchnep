"""Encarna, the neighbour of ch01: "I am in my gown and curlers in the middle of the street". The quilted nylon gown of every winter morning: pink, stitched in diamonds with a rosebud in each, wide below, to the middle of the calf; round satin collar, edges bound in satin, covered buttons, two patch pockets with two clothes pegs on one, satin cuffs, and a satin belt tied in a bow. Under it, her striped flannel pyjamas.
Order of the drape: pijama, bata."""
import numpy as np, siglo19, adornos as ad; from patron import *; from bloques import *; from hace import pesos_falda, solapa, suave
from abuela import caja, C_nuca
from chiflo import fijos
from tinte import nubes, rgb
from scipy.spatial import cKDTree, ConvexHull

NIVELES = [(.0150, .034), (.036, .08), (.07, .16)]
GUATA = dict(peso=.36, ku=1500, kv=1600, ks=300, b=(2.0e-4, 2.4e-4), mu=.35, g=.0050)      # nylon, wadding and lining stitched together: light, thick, no small folds
FRANELA = dict(peso=.20, ku=900, kv=1000, ks=150, b=(2.6e-5, 3.2e-5), mu=.4, g=.0014)
PUNO_ = dict(peso=.30, ku=1500, kv=1600, ks=300, b=(1.6e-4, 1.6e-4), mu=.35, g=.0022)
ROMBO = (.066, .084)                    # a diamond of the quilting: width, height
CUELLO = .064                           # the turned-down collar: how wide
BOL = (.165, .905, .072, .086, .030)    # patch pocket: middle, half width, half height, round of its lower corners
PUNO = .046                             # the satin cuff
ROSA, SATEN, CLARO = rgb('d68c98'), rgb('9c3852'), rgb('dcaab0')
u_ = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
pas = lambda q, a=.0007: 1 / (1 + np.exp(np.clip(q / a, -50, 50)))      # 1 where q < 0


def acolcha(P):
    """the quilting: how high the wadding stands (0 on the stitches, 1 in the middle of a diamond), and the place inside the diamond with the number of it"""
    a, b = P[:, 0] / ROMBO[0], P[:, 1] / ROMBO[1]; s = np.abs(np.sin(np.pi * (a + b)) * np.sin(np.pi * (a - b))); i, j = np.floor(a + b), np.floor(a - b); c = np.c_[(i + j + 1) / 2 * ROMBO[0], (i - j) / 2 * ROMBO[1]]; return ((np.sqrt(s * s + .0036) - .06) / .942) ** .75, P - c, (i * 7 + j * 13).astype(int)


def capullo(q, n):
    """a printed rosebud with two leaves round q = 0; some look left and some right: its share of the colour, and the colour"""
    x, y = q[:, 0] * np.where(n % 2, 1, -1), q[:, 1] - .001; g = .45; x, y = x * np.cos(g) - y * np.sin(g), x * np.sin(g) + y * np.cos(g); r, t = np.hypot(x, y - .003), np.arctan2(x, y - .003); flor = suave(.0088, .0078, r * (1 + .06 * np.cos(5 * t))); vuelta = .5 + .5 * np.sin(t * 1.0 + r / .0088 * 9.); c = rgb('b03457') * (1 - vuelta)[:, None] + rgb('d77f96') * vuelta[:, None]; m = flor
    hoja = lambda a: suave(1.05, .85, np.hypot(((x * np.cos(a) - (y + .0065) * np.sin(a)) - .0088) / .0085, (x * np.sin(a) + (y + .0065) * np.cos(a)) / .0034)); h = np.maximum(hoja(.35), hoja(np.pi - .35)) * (1 - flor); tallo = suave(.0011, .0006, np.abs(x)) * (y < -.004) * (y > -.017) * (1 - flor); v = np.maximum(h, tallo); return np.maximum(m, v), np.where((v > m)[:, None], rgb('5d8261'), c)


# ---- satin: samples in the picture, on which bindings, belt, buttons and collar lie
RASO, LISO, PINZA = (.24, .06), (.47, .068), (.03, .015)


def raso_alto(ny, nx): x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); return (np.sin(y * 16 + 1.6 * np.sin(x * 11)) + .5 * np.sin(y * 37 + x * 9)) * .55, np.full((ny, nx), 1.)
def raso_color(ny, nx): c = np.zeros((ny, nx, 4)); c[..., :3] = SATEN; c[..., 3] = .50; return c


def ribete(ny, nx):
    """distance to the bound edge of the collar: its outer edge and its two ends"""
    x, y = np.meshgrid((np.arange(nx) + .5) / nx * LISO[0], (np.arange(ny) + .5) / ny * LISO[1]); y = y * CUELLO / LISO[1]; R = .030; e = np.minimum(x, LISO[0] - x); a, b = R - e, y - (CUELLO - R); return np.where((a > 0) & (b > 0), R - np.hypot(a, b), np.minimum(e, CUELLO - y)), x, y
def cuello_alto(ny, nx): d, x, y = ribete(ny, nx); z = .0011 * suave(.0092, .0082, d) - .0006 * np.exp(-((d - .0097) / .0009) ** 2) + .00016 * np.sin(x * 160 + 3 * np.sin(y * 60)); return z * nx / LISO[0], 1 - .25 * np.exp(-((d - .0100) / .0014) ** 2)
def cuello_color(ny, nx): d, x, y = ribete(ny, nx); m = suave(.0095, .0088, d)[..., None]; c = np.zeros((ny, nx, 4)); c[..., :3] = CLARO * (1 - m) + SATEN * m; c[..., 3] = .28 + .20 * m[..., 0]; return c
def pinza_color(ny, nx): c = np.zeros((ny, nx, 4)); m = nx // 2; c[:, :m, :3] = rgb('3f7fa8'); c[:, m:, :3] = rgb('d3b04a'); c[..., 3] = .25; return c


def pon_en(L, n, muestra, x0=0., x1=1.):
    """parts that take the picture of the sample n, from x0 to x1 of its width"""
    for e in L: q = np.asarray(e['uv1'], float); q = (q - q.min(0)) / np.maximum(np.ptp(q, 0), 1e-6); a = np.ptp(np.asarray(e['uv1'], float), 0); q = q if a[0] >= a[1] else q[:, ::-1]; e.update(V0=np.c_[(x0 + (.06 + .88 * q[:, 0]) * (x1 - x0)) * muestra[0], (.08 + .84 * q[:, 1]) * muestra[1]], p0=n, fuera=0)
    return L


def redondea(e, i, R=.030, CUELLO=CUELLO, LISO=LISO, nombre='cuello_', pule=14):
    """the collar of hace.solapa with its two front corners cut round, and its place in the picture (sample `nombre`, LISO metres). CUELLO: how wide it is"""
    W = [[.0, .0005, .007, .017, .027, CUELLO, CUELLO], [.0, .0005, .017, CUELLO], [.0005, CUELLO]][min(i, 2)]; r = len(W); X = e['X'].reshape(r, -1, 3).copy(); w = np.array(W)[:, None]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[0], axis=0), axis=1))]; tot = s[-1]; S = np.broadcast_to(np.minimum(s, tot - s), X.shape[:2]); a, b = np.maximum(R - S, 0), np.maximum(w - (CUELLO - R), 0) * np.ones_like(S); h = np.hypot(a, b); f = np.where(h > 1e-9, np.maximum(a, b) / np.maximum(h, 1e-9), 1.); da, db = a * (1 - f), b * (1 - f)
    par = np.flatnonzero(np.linalg.norm(np.diff(X[-1], axis=0), axis=1) < 1e-7)      # where two pieces join, two points in one place
    for _ in range((pule, pule // 3, 0)[min(i, 2)]): Y = X.copy(); X[1:, 1:-1] = .5 * Y[1:, 1:-1] + .25 * (Y[1:, 2:] + Y[1:, :-2]); X[1:, par] = X[1:, par + 1] = (Y[1:, par] + Y[1:, par + 1] + Y[1:, par - 1] + Y[1:, par + 2]) / 4      # the edge runs round over the shoulder seam without a corner, and so has to stand a little higher there
    es = u_(np.gradient(X, axis=1)) * np.where(s < tot / 2, 1, -1)[None, :, None]; ew = u_(X[-2 if r > 2 else -1] - X[0])[None].copy(); es[:, par] = es[:, par + 1] = u_(es[:, par] + es[:, par + 1]); ew[:, par] = ew[:, par + 1] = u_(ew[:, par] + ew[:, par + 1]); X += es * da[..., None] - ew * db[..., None]; up = u_(np.cross(es, ew)); up *= np.sign(up[..., 1:2] + 1e-9); X[1:] += (up * (.0030 * w / CUELLO * np.exp(-(np.abs(s[:, None] - s[par][None]).min(1) / .020) ** 2))[..., None])[1:]; sg = np.where(s < tot / 2, 1, -1); s2 = (s[None] + sg * da) / tot * LISO[0]; w2 = (w * np.ones_like(S) - db) / CUELLO * LISO[1]; e.update(X=X.reshape(-1, 3), V0=np.stack([np.clip(s2, .0006, LISO[0] - .0006), np.clip(w2, .0004, LISO[1] - .0004)], -1).reshape(-1, 2), p0=nombre); return e


def cinto(F, i, G, y, alto=.034):
    """the belt: pulled tight, so it goes straight over every hollow; it follows the height y of the pattern"""
    ps = ['del_i', 'esp_i', 'esp_d', 'del_d']; Q = []
    for k in ps:
        p = G.p[k].poly; q = reparte(np.vstack([p, p[:1]]), 900); m = np.abs(q[:, 1] - y) < .01; q = q[m]; m = slice(None); xs = np.linspace(q[:, 0].min() + .004, q[:, 0].max() - .004, 24)
        for h in (-.5, 0, .5): V = np.c_[xs, np.full(24, y + h * alto)]; V = V[dentro(V, p)]; Q.append(np.c_[F(k, V, F.X)[0], np.full(len(V), h)])
    Q = np.vstack(Q); c = Q[:, [0, 2]].mean(0); a = np.arctan2(Q[:, 0] - c[0], Q[:, 2] - c[1]); o = lambda a: np.stack([np.ones_like(a), np.cos(a), np.sin(a), np.cos(2 * a), np.sin(2 * a)], 1); al = np.linalg.lstsq(o(a[Q[:, 3] == 0]), Q[Q[:, 3] == 0, 1], rcond=None)[0]; H = Q[:, [0, 2]]; H = H[ConvexHull(H).vertices]; H = np.vstack([H, H[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=1))]; m = (56, 26, 12)[i]; f = np.linspace(0, l[-1], 721); P = np.c_[np.interp(f, l, H[:, 0]), np.interp(f, l, H[:, 1])][:-1]
    for _ in range(60): P = .5 * P + .25 * (np.roll(P, 1, 0) + np.roll(P, -1, 0))
    t = np.arange(m + 1) * 720 // m % 720; d = np.roll(P, -3, 0) - np.roll(P, 3, 0); n = np.c_[d[:, 1], -d[:, 0]]; n = u_(n * np.sign(((P - c) * n).sum(1))[:, None])[t]; P = P[t]; yy = o(np.arctan2(P[:, 0] - c[0], P[:, 1] - c[1])) @ al; aire = (.0022, .0115, .019)[i]; perf = [(-.50, -.004, -1.2), (-.47, .0022, -.55), (0, .0042, 0), (.47, .0022, .55), (.50, -.004, 1.2)] if i == 0 else [(-.5, .001, -.5), (.5, .001, .5)]; X, N, U = [], [], []; L = np.linspace(0, l[-1], m + 1)
    for h, e, z in perf: q = P + n * (aire + e); X.append(np.c_[q[:, 0], yy + h * alto, q[:, 1]]); N.append(u_(np.c_[n[:, 0], np.full(m + 1, z), n[:, 1]])); U.append(np.c_[L, np.full(m + 1, h * alto)])
    X = np.array(X); return pon_en([ad.pon(F, X.reshape(-1, 3), np.vstack(N), ad.malla_de(X), 1, np.vstack(U), junto=np.vstack([X[len(perf) // 2]] * len(perf)), piezas=ps)], 'raso_', RASO)


ORDEN = ['del_i.cuello', 'esp_i.cuello', 'esp_d.cuello', 'del_d.cuello']


def pinzas(F, i, k, m):
    """two clothes pegs clipped on the edge of a pocket"""
    if i > 1: return []
    o = []; cx, cy, w, h, _ = BOL
    for j, (x, g) in enumerate(((-.026, .10), (-.006, -.06))):
        X0, N0, U, W = [q[0] for q in ad.base(F, k, (m * (cx + x), cy + h - .012))]; n, y = u_(N0), u_(W + U * g); x_ = np.cross(y, n); B = []
        for z, (l0, l1), a in ((.0070, (-.024, .040), .0050), (.0128, (-.024, .040), .0050)) if i == 0 else ((.0118, (-.020, .040), .0050),):      # its two halves, wider apart above
            ab = .0014 * (1 if z > .01 else -1) * (i == 0); q = np.array([[sx, sy, sz] for sy in (0, 1) for sx in (-1, 1) for sz in (-1, 1)], float); P = X0 + x_ * (q[:, :1] * a) + y * (l0 + (l1 - l0) * q[:, 1:2]) + n * (z + (ab * q[:, 1:2]) + q[:, 2:] * (.0026 if i == 0 else .0058)); B.append(P)
        for P in B:
            C = P.mean(0); ca = [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)]; X = np.vstack([P[list(f)] for f in ca]); N = np.vstack([np.tile(u_(P[list(f)].mean(0) - C), (4, 1)) for f in ca]); e = np.arange(6) * 4; T = np.vstack([np.c_[e, e + 1, e + 2], np.c_[e, e + 2, e + 3]]); o += pon_en([ad.pon(F, X, N, T, 2, junto=np.tile(X0, (24, 1)), piezas=[k])], 'pinza_', PINZA, .5 * j, .5 + .5 * j)
    return o


class Cerco:
    """the line round the foot of the neck on which a collar seam lies: low on the nape, high at the sides, down to the front. Stiff cloth does not find it by itself: it stands behind the nape like a board. en(k, s): the place for each part of the neck line (s from the middle to the shoulder), and how much the binding draws it in"""
    def __init__(s, C, G, nuca, lado, frente, aire=.011, hombro=1.62):
        a = np.linspace(0, np.pi, 181); y = np.where(a < hombro, nuca + (lado - nuca) * np.sin(np.clip(a / hombro, 0, 1) * np.pi / 2) ** 2, frente + (lado - frente) * np.cos(np.clip((a - hombro) / (np.pi - hombro), 0, 1) * np.pi / 2) ** 1.5); c = -.070; r = []
        for t, h in zip(a, y): P = C.corte(h); d = np.c_[P[:, 0], P[:, 1] - c]; g = np.abs((np.arctan2(np.abs(d[:, 0]), -d[:, 1]) - t)); r.append(np.linalg.norm(d, axis=1)[g < max(.12, g.min() + .02)].max())
        r = np.array(r) + aire; w = np.exp(-.5 * (np.arange(-14, 15) / 6.) ** 2); w /= w.sum(); r = np.convolve(np.r_[r[14:0:-1], r, r[-2:-16:-1]], w, 'valid'); s.P = np.c_[r * np.sin(a), y, c - r * np.cos(a)]; k = np.searchsorted(a, hombro); s.t = [s.P[:k + 1], s.P[k:][::-1]]; s.G = G; s.r = {}
        for n, L in (('esp', s.t[0]), ('del', s.t[1])): s.r[n] = largo(L) / largo(G.p[n + '_i'].borde('cuello')); print('   neck line', n, 'cloth', round(largo(G.p[n + '_i'].borde('cuello')), 3), 'neck', round(largo(L), 3))
    def __call__(s, k=.5, partes=('esp', 'del')):
        def f(G, M, X, _):
            I, Q = [], []
            for n in partes:
                L = s.t[0 if n == 'esp' else 1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
                for m in 'id': e = M['I'][f'{n}_{m}', 'cuello']; v = np.abs(M['V'][e]); v = v[::-1] if v[0, 0] > v[-1, 0] else v; e = e[::-1] if np.abs(M['V'][e[0], 0]) > np.abs(M['V'][e[-1], 0]) else e; q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=1))]; q = q / q[-1] * l[-1]; w = M['W'][e]; x = np.stack([np.interp(q, l, L[:, j]) for j in range(3)], 1); x[:, 0] *= np.where(X[w][len(w) // 2, 0] < 0, -1, 1); I.append(w); Q.append(x)
            I, j = np.unique(np.concatenate(I), return_index=True); return I, np.vstack(Q)[j], k
        return f


def fila_densa(G, F, bordes, paso):
    """for hace.solapa: the neck line with points at even, short steps, so that the outer edge of a round collar is round"""
    V, I, o = [], {}, 0
    for b in bordes: k, e = b.split('.'); L = np.asarray(G.p[k].borde(e), float); q = np.asarray(reparte(L, max(4, int(round(largo(L) / paso)) + 1))); V.append(q); I[k, e] = np.arange(len(q)) + o; o += len(q)
    return dict(V=np.vstack(V), I=I)


def pijama(C):
    G = Prenda('encarna_pijama'); y1, y0, yr = 1.040, .046, .715; an = lambda y: .010 + .014 * suave(1.0, .80, y) + .018 * suave(.36, .16, y)      # down to the slippers: the hem painted on the body ends there too
    pz = siglo19.piernas(C, y1, y0, yr, an, nu=26, nv=60, recto=.52); siglo19.cose_piernas(G, pz, FRANELA); G.vista = pz
    q, L, _ = C.anillo(y1, False, .006); s = np.linspace(0, L[-1], 1200); R = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]; rueda = cKDTree(R); mide = 2 * sum(largo(G.p[f'{n}_i'].borde('cintura')) for n in pz)
    def cintura(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); j = rueda.query(M['X'][i][:, [0, 2]])[1]; return i, np.c_[R[j, 0], np.full(len(i), y1), R[j, 1]], .8
    def goma(G, M): y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[:, 0] = np.interp(y, [y1 - y0 - .06, y1 - y0 - .03], [1, min(1, L[-1] / mide)]); return o
    ba = {k: np.asarray(G.p[k].borde('bajo'), float) for k in G.p}; ba = {k: b[np.argsort(b[:, 0])] for k, b in ba.items()}; sube = lambda k, P: P[:, 1] - np.interp(P[:, 0], *ba[k].T)
    def relieve(G, k, P): return -.0004 * np.exp(-((sube(k, P) - .024) / .0011) ** 2)
    def tinta(k, P, X, N):
        x = P[:, 0] / .0165 % 1; f = nubes(P, (.03, .04), 4); c = rgb('b9c0c9') * (1 + .05 * f)[:, None]; m = suave(0, .06, x) * suave(.42, .36, x); c = c * (1 - m)[:, None] + rgb('62728c') * m[:, None]; m = suave(.66, .70, x) * suave(.78, .74, x); c = c * (1 - m)[:, None] + rgb('a34a68') * m[:, None]; b = .40 * suave(.05, 0, sube(k, P)) * (.5 + .5 * f); return np.clip(c * (1 - b)[:, None] + rgb('6d675f') * b[:, None], 0, 1), 0 * x
    G.meta = dict(capas=[], color=(.45, .48, .55), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, tinta=tinta, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: sube(k, P) - .37, cortada=True, niveles=NIVELES, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], goma=goma, pesos=fijos(.930, .985), clase='', orden=1, telas=[dict(tela='sarga', color='9aa6b6', arruga=.2)], tapa=['Thigh', 'Calf']); return G


def bata(C):
    G = Prenda('encarna_bata'); V = vestida(C, 'encarna_pijama'); t = C.talle; y0 = .290; yb = 1.125; cx, cy, bw, bh, br = BOL
    tronco(G, V, GUATA, bajo=y0, pecho=t(1.21) + .165, cintura=t(yb) + .150, y_cintura=yb, cadera=t(.92) + .200, hombro=.112, caida=.044, cuello=.082, hoyo=1.392, nuca=C_nuca(C) - .042, holgura=.014, sisa=1.268, arco=.6, y_ref=.95, atras=-.012)
    manga(G, V, GUATA, ancho=.430, boca=.276, facil=1.0, largo_=.612, puno=.204, alto=PUNO, tela_puno=PUNO_)
    yc = G.med['yc']; esc = {k: cKDTree(reparte(G.p[k].borde('cuello'), 300)) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}; lap = .030; bo = [yc - .070, yc - .070 - (yc - .070 - yb) * .52, yb - .105, yb - .215, yb - .325, yb - .435]; print('   neck in front', round(float(yc), 3), 'buttons', np.round(bo, 3))
    filo = {k: cKDTree(reparte(np.vstack([q.poly, q.poly[:1]]), 1600)) for k, q in G.p.items()}      # the wadding is thin where two pieces are sewn: swelling each on its own would open the seam
    bolsillo = lambda P: caja(np.abs(P[:, 0]) - cx, P[:, 1] - cy, bw, bh, br)
    def lisa(k, P):      # where the cloth is not quilted, or pressed flat: under collar and belt, on the front edge, the cuffs, the hem and the top of the pockets
        x, y = P[:, 0], P[:, 1]
        if k[:9] == 'manga_pun': return np.ones(len(P))
        if k[:5] == 'manga': return np.zeros(len(P))
        m = np.maximum(suave(CUELLO + .006, CUELLO - .010, esc[k].query(P)[0]), np.exp(-((y - yb) / .026) ** 4)); m = np.maximum(m, suave(.022, .012, y - y0)); 
        if k[:3] == 'del': d = bolsillo(P); m = np.maximum(m, suave(lap + .008, lap - .002, x) * suave(-lap - .02, -lap, x)); m = np.maximum(m, np.exp(-(d / .006) ** 2)); m = np.maximum(m, (d < 0) * suave(cy + bh - .024, cy + bh - .012, y))
        return m
    def puntos(k, P):      # the pocket is quilted by itself: its diamonds do not meet those of the front
        if k[:3] != 'del': return P
        return np.where((bolsillo(P) < 0)[:, None], P + [0, ROMBO[1] * .37], P)
    vivo = lambda k, P: (np.full(len(P), float(k[:9] == 'manga_pun')) if k[:5] == 'manga' else np.maximum.reduce([pas(P[:, 1] - y0 - .013)] + ([pas(P[:, 0] - lap) * pas(lap - .012 - P[:, 0]), pas(bolsillo(P)) * pas(cy + bh - .014 - P[:, 1])] if k[:3] == 'del' else [])))      # satin
    def relieve(G, k, P):
        x, y = P[:, 0], P[:, 1]; s, _, _ = acolcha(puntos(k, P)); h = .0052 * s * (1 - lisa(k, P))
        if k[:9] == 'manga_pun': return -.0004 * (np.exp(-((y + PUNO - .007) / .0010) ** 2) + np.exp(-((y + .007) / .0010) ** 2))
        if k[:5] == 'manga': return h
        h += .0012 * pas(y - y0 - .013) - .0006 * np.exp(-((y - y0 - .0145) / .0012) ** 2)
        if k[:3] == 'del':
            h += plancha(x) + .0026 * pas(x - lap) * pas(-.050 - x, .008) - .0010 * np.exp(-((x - lap - .0020) / .0017) ** 2) - .0005 * np.exp(-((x - lap + .0125) / .0010) ** 2); d = bolsillo(P); h += .0030 * pas(d) - .0011 * np.exp(-((d - .0022) / .0019) ** 2) + pas(d) * (.0008 * pas(cy + bh - .014 - y) - .0005 * np.exp(-((y - cy - bh + .0150) / .0011) ** 2))
        return h
    def gasto(k, P):
        s, _, _ = acolcha(puntos(k, P)); o = 1 - .34 * (1 - lisa(k, P)) * np.exp(-s / .16)
        if k[:5] == 'manga': return o
        d = esc[k].query(P)[0]; o *= 1 - .45 * np.exp(-np.maximum(d - CUELLO, 0) / .008) * (d >= CUELLO); o *= 1 - .40 * np.exp(-np.maximum(np.abs(P[:, 1] - yb) - .017, 0) / .007)
        if k[:3] == 'del': e = bolsillo(P); o *= 1 - .35 * np.exp(-np.maximum(e, 0) / .004) * (e > 0); o *= 1 - .35 * np.exp(-np.maximum(P[:, 0] - lap, 0) / .004) * (P[:, 0] > lap)
        return o
    def encima(k, P):      # the wadding, and what she carries in her pockets
        s, _, _ = acolcha(puntos(k, P)); h = .0034 * s * (1 - lisa(k, P)) * suave(.002, .020, filo[k].query(P)[0])
        if k[:3] == 'del': u, v = (np.abs(P[:, 0]) - cx) / bw, (P[:, 1] - cy) / bh; h = h + .0075 * np.clip(1 - u ** 2, 0, 1) * np.clip(1 - v ** 2, 0, 1) * (1 - .3 * v)
        return h
    def tinta(k, P, X, N):
        s, q, n = acolcha(puntos(k, P)); li = lisa(k, P); b, f = nubes(P, (.10, .14), 5), nubes(P, (.018, .022), 8); c = ROSA * (1 + .045 * b)[:, None] * np.array([1., .985, .97]) ** (1.3 * suave(.1, .9, b))[:, None]; mez = lambda c, q, m: c * (1 - m)[:, None] + q * m[:, None]
        m, fl = capullo(q, n); ce = P - q; en = lisa(k, ce) < .3
        if k[:3] == 'del': en &= (np.abs(ce[:, 0] - lap) > .013) & ((np.abs(bolsillo(ce)) > .010) | (bolsillo(P) < 0) & (bolsillo(ce) < 0)) & ((bolsillo(ce) < 0) == (bolsillo(P) < 0))
        c = mez(c, fl, m * .92 * en); c = mez(c, rgb('94566c'), .46 * np.exp(-s / .14) * (1 - li)); c = c * (1 + .05 * (s - .5) * (1 - li))[:, None]; v = vivo(k, P); sed = .17 + .33 * v; c = mez(c, SATEN * (1 + .06 * f)[:, None], v)
        if k[:5] == 'manga': z = (k[:9] == 'manga_pun') * .30 * suave(-PUNO + .014, -PUNO, P[:, 1]) * (.5 + .5 * f)      # rubbed at the wrist, stained at the hem
        else:
            z = .22 * suave(y0 + .07, y0, P[:, 1]) * (.5 + .5 * f)
            if k[:3] == 'del': e = bolsillo(P); z = np.maximum(z, .20 * np.exp(-((P[:, 1] - cy - bh) / .018) ** 2) * (np.abs(e) < .05) * (.5 + .5 * f)); r = np.hypot(P[:, 0] - .118, P[:, 1] - 1.215); an = np.arctan2(P[:, 0] - .118, P[:, 1] - 1.215); z = np.maximum(z, (k == 'del_i') * (.30 * suave(.017, .012, r * (1 + .12 * np.sin(3 * an + 1))) + .14 * np.exp(-((r * (1 + .12 * np.sin(3 * an + 1)) - .0155) / .0014) ** 2)))      # coffee
        return np.clip(mez(c, rgb('7f5a4c'), z), 0, 1), sed * (1 - z)
    def cosas(G, F, i):
        o = pon_en([q for b in bo for q in ad.boton(F, i, 'del_i', (.0105, b), r=.0125, alto=.0052, zona=1, lados=(16, 8, 5), d=.0026 + .0065 * i, plano=True)], 'raso_', RASO)
        la = ad.lazo(F, i, 'del_i', (.012, yb), [(.012, yb - z) for z in (.0, .05, .12, .20, .30, .36)], ala=.084, ancho=.050, cola=(.250, .295), zona=1, cae=.42, gordo=1.)
        for e in la: e['X'] = e['X'] + u_(np.asarray(e['N'], float).mean(0) * [1, 0, 1]) * (.0065, .0150, .023)[i]
        return o + cinto(F, i, G, yb) + pon_en(la, 'raso_', RASO) + pinzas(F, i, 'del_d', -1)
    cerco = Cerco(C, G, 1.447, 1.480, 1.398)
    def cinta_cuello(G, M):
        U = M['U'].mean(1); n = np.array(list(G.p))[M['pz']]; o = np.ones(len(U))
        for k, t_ in esc.items(): m = n == k; o[m] = np.interp(t_.query(U[m])[0], [.004, .034], [np.clip(cerco.r[k[:3]], .84, 1.02) if k[:3] == 'esp' else .97, 1.])
        return o
    G.meta = dict(capas=['encarna_pijama'], alza=(0, 0, .002), sujeto=[cerco(.6, ('esp',))], color=(.62, .40, .46), encima=encima, relieve=relieve, gasto=gasto, tinta=tinta, adornos=cosas, extras=lambda G, F, i, M, X: [redondea(solapa(F, G, fila_densa(G, F, ORDEN, (.0085, .017, .034)[i]), ORDEN, CUELLO, .0062, .0, niv=i), i)],
        muestras={'raso_': (*RASO, raso_alto), 'cuello_': (*LISO, cuello_alto), 'pinza_': (*PINZA, lambda ny, nx: (np.zeros((ny, nx)), np.ones((ny, nx))))}, tintas={'raso_': raso_color, 'cuello_': cuello_color, 'pinza_': pinza_color}, piel=.007, dobladillo=['bajo', 'filo'], sin_costura=['del_i.centro', 'del_d.centro'], propio0=True, tope0=.010, cae=220,
        goma=lambda G, M: np.c_[cinta_cuello(G, M) * np.interp(np.abs(M['U'].mean(1)[:, 1] - yb) + 9 * np.char.startswith(np.array(list(G.p))[M['pz']], 'manga'), [.014, .024], [(t(yb) + .040) / (t(yb) + .150), 1.]), np.ones(len(M['T']))], etapas=[dict(h=.020), dict(h=.012), dict(h=.0085)], niveles=NIVELES, dens=lambda n: (lambda P: np.full(len(P), .7)) if n[:9] == 'manga_pun' else (lambda P: np.full(len(P), .85)) if n[:5] == 'manga' else (lambda P: np.interp(P[:, 1], [y0, y0 + .06, .70, 1.25, 1.38, 1.44], [.8, 1., 1., .9, .7, .52])),
        clase='falda', orden=2, pesos=pesos_falda(1.02, .86), suelto=lambda B, C: .8 * suave(.84, .40, B['X'][:, 1]) * np.array([k[:3] in ('del', 'esp') for k in B['p']]), telas=[dict(tela='lona', color='d9a0ae', relieve=.45, arruga=.25), dict(tela='lona', color='a34a68', relieve=.4, arruga=.2), dict(tela='cuero', color='3f7fa8', relieve=.03, brillo=.45)], zona=lambda B: np.zeros(len(B['p'])), tapa=['Forearm', 'UpperArm', 'Clavicle', 'Spine', 'Neck', 'Head', 'Pelvis']); return G
