"""El Penas, the beggar of ch04 who took leave of people at the gate of the great plague (1649) and goes on doing it: the black ropilla of that year, gone the colour of ash, with six mourning bands tied on each sleeve, one for each wave of it, the last ones still black; the handkerchief he waved with, tucked between two buttons; breeches with a patch, wool stockings with a darn, a small tired collar.
Order of the drape: medias, calzon, ropilla, valona. Files: penas (stockings, breeches, collar), penas_ropilla."""
import numpy as np, siglo17, adornos as ad; from patron import *; from corte import *; from hace import suave
from encarna import pon_en, u_
from tinte import nubes, rgb, remiendo, esquinas
from scipy.spatial import cKDTree

E = {**siglo17.BASE, 'n': 'penas', 'con_capa': False, 'pano': ('lana', '3d3833'), 'manga': ('lana', '3a3531'), 'boton': ('cuero', '17120f'), 'media': ('punto', '4a4540'), 'lino': ('lino', 'cbc0a5'), 'rico': False, 'encaje': False, 'botones': 12, 'faltan': (2, 9), 'r_boton': .0078, 'lado': 0,
     'falda': 1.12, 'vuelo': .74, 'valona': .066, 'tela_ropa': 'gastado', 'tela_manga': 'gastado_m', 'manga_r': 1.16}
CENIZA, VERDIN, SOL, POLVO = rgb('403a35'), rgb('413e31'), rgb('625849'), rgb('7a6f5e')
LUTO = [rgb(q) for q in ('1d1712', '16120f', '110e0d', '0d0b0c', '0a090b', '070709')]      # the bands, from the shoulder down: the first have gone brown
BANDAS, ANCHO = (.088, .130, .172, .214, .325, .367), .0265      # where along the arm, how wide: four above the elbow, two below
RASO, LINO, CUERO = (.12, .03), (.14, .07), (.03, .015)      # samples in the picture: crape, linen, leather


def crespon_alto(ny, nx): x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); return .25 * np.sin(y * 60 + 2 * np.sin(x * 30)), np.full((ny, nx), 1.)
def crespon_color(ny, nx): c = np.zeros((ny, nx, 4)); c[..., :3] = rgb('151316'); return c
def lino_alto(ny, nx): x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); return 1.2 * np.sin(x * 13 + 2 * y) + .6 * np.sin(x * 31 + y * 9), np.full((ny, nx), 1.)
def lino_color(ny, nx):
    x, y = np.meshgrid(np.linspace(0, LINO[0], nx), np.linspace(0, LINO[1], ny)); P = np.c_[x.ravel(), y.ravel()]; f = nubes(P, (.03, .03), 5); d = np.minimum(np.minimum(P[:, 0], LINO[0] - P[:, 0]), np.minimum(P[:, 1], LINO[1] - P[:, 1])); c = rgb('e6dfcd') * (1 + .05 * f)[:, None]; m = .16 * suave(.2, .9, f); c = c * (1 - m)[:, None] + rgb('a08a66') * m[:, None]; c = c * (1 - .16 * np.exp(-((d - .008) / .0012) ** 2))[:, None]; return np.c_[np.clip(c, 0, 1), np.zeros(len(P))].reshape(ny, nx, 4)
def cuero_alto(ny, nx): return np.zeros((ny, nx)), np.ones((ny, nx))
def cuero_color(ny, nx): c = np.zeros((ny, nx, 4)); c[..., :3] = rgb('1a1410'); c[..., 3] = .35; return c


class Brazo:
    """how far along the arm, metres from the armhole; by places in space, or by those of the pattern once it is draped"""
    def __init__(s, C):
        M = siglo17.manga_(C, siglo17.talle(C, Horma(C)), E['manga_r']); e = np.asarray(M.e, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]; s.u = np.linspace(0, l[-1], 500); s.e = np.stack([np.interp(s.u, l, e[:, j]) for j in range(3)], 1); s.a = cKDTree(s.e); s.C = C; s.m = {}; s.l = l[-1]
    def en(s, X): return s.u[s.a.query(np.abs(X) * [1, 0, 0] + X * [0, 1, 1])[1]]
    def __call__(s, k, P):
        if not s.m:
            from scipy.interpolate import LinearNDInterpolator as L, NearestNDInterpolator as N; q = np.load(f'{s.C.sale}/penas_ropilla.npz')
            for i, n in enumerate(q['piezas']):
                if str(n).startswith('manga'): o, c = q['of'][i]; V, y = q['V'][o:o + c], s.en(q['X'][q['W'][o:o + c]]); s.m[str(n)] = L(V, y), N(V, y)
        a, b = s.m[k]; y = a(P); return np.where(np.isfinite(y), y, b(P))


def ajada(P, X, N, k=1.):
    """black wool forty Augusts later: grey-green where it was folded away, bleached on top, dusty below"""
    f, g = nubes(P, (.10, .15), 3), nubes(P, (.022, .030), 8); c = CENIZA * (1 + .10 * f + .05 * g)[:, None]; m = .75 * suave(0, .8, f); c = c * (1 - m)[:, None] + VERDIN * m[:, None]; m = .62 * suave(.25, .85, N[:, 1]) * (.7 + .4 * g) * k; c = c * (1 - m)[:, None] + SOL * m[:, None]; m = .40 * suave(.98, .84, X[:, 1]) * (.45 + .6 * g) * k; return c * (1 - m)[:, None] + POLVO * m[:, None]


def panuelo(F, i, G, k):
    """the handkerchief he waved with, tucked into the waist: a square taken by its middle, so that two corners hang, one lower than the other, over the little skirt k"""
    b = np.asarray(G.p[k].borde('alto'), float); c, e = b[len(b) // 2], u_(b[-1] - b[0]); e = e * np.sign(e[0]); nx, ny = [(27, 13), (11, 6), (5, 3)][i]; u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); w = .049 * (.24 + .76 * suave(0, .75, v)); pico = np.interp(u, [-1, -.45, .05, .55, 1], [.55, 1., .64, .84, .50]); baja = .148 * v * (1 + (pico - 1) * suave(.1, 1, v)); x = u * w + .010 * v * v
    V = c + e * x[..., None] - np.array([-e[1], e[0]]) * (baja - .004)[..., None]; V = V.reshape(-1, 2); X, N = [q for q in ad.base(F, k, V)[:2]]; h = (.0035, .0060, .0105)[i] + (.0050 * np.sin(u * 8.4 + .5) * suave(0, .3, v) * (1., .8, .0)[i] + .0058 * np.exp(-((v - .12) / .11) ** 2) + .0035 * v).ravel(); h = np.maximum(h, .0026 + .003 * i); P = (X + N * h[:, None]).reshape(ny, nx, 3)
    for _ in range((3, 1, 0)[i]): P[1:-1, 1:-1] = .5 * P[1:-1, 1:-1] + .125 * (P[2:, 1:-1] + P[:-2, 1:-1] + P[1:-1, 2:] + P[1:-1, :-2])
    from cuerpo import normales; T = ad.malla_de(P); Q = P.reshape(-1, 3); n = normales(Q, T); n = n if (n * N).sum() > 0 else -n; uv = np.stack([(u + 1) / 2 * .14, v * .07], -1).reshape(-1, 2); return pon_en([ad.pon(F, Q, n, T, 3, uv, piezas=[k])], 'lino_', LINO)


def atadura(F, i, k, V, giro=0., largo_=(.060, .044), ancho=.016):
    """the knot of a band on the outside of the arm, with its two ends of crape lying on the sleeve"""
    if i > 1: return []
    X, N, U, W = [q[0] for q in ad.base(F, k, V)]; n = u_(N); y = u_(W); x = np.cross(y, n); o = []; m, q = [(10, 5), (6, 3)][i]; t = np.arange(m) / m * 2 * np.pi; f = np.linspace(-1, 1, q) * np.pi / 2 * .995; tt, ff = np.meshgrid(t, f, indexing='ij'); aire = (.0030, .0055)[i]; g = np.cos(ff) ** .6
    P = X + n * aire + (g * np.cos(tt))[..., None] * x * .0062 * (1 + .25 * np.abs(np.sin(ff)))[..., None] + (g * np.sin(tt))[..., None] * n * .0048 + np.sin(ff)[..., None] * y * .0135; a = np.arange(m)[:, None] * q + np.arange(q - 1); b = (np.arange(m)[:, None] + 1) % m * q + np.arange(q - 1); T = np.vstack([np.c_[a.ravel(), b.ravel(), b.ravel() + 1], np.c_[a.ravel(), b.ravel() + 1, a.ravel() + 1]]); Q = P.reshape(-1, 3); o.append(ad.pon(F, Q, u_(Q - X - n * aire), T, 2, np.c_[tt.ravel() * .006, ff.ravel() * .006], junto=np.tile(X, (len(Q), 1)), piezas=[k]))
    for s, l in ((1, largo_[0]), (-1, largo_[1])):
        ns, w = [(8, np.array([-.5, 0, .5])), (4, np.array([-.5, .5]))][i]; v = np.linspace(0, 1, ns); S, Z = np.meshgrid(v, w, indexing='ij'); a = giro + s * (.55 - .35 * S); an = ancho * (.40 + .60 * suave(0, .4, S)); lar = l * S + (S == 1) * .006 * Z * 2 * s; q = np.stack([V[0] + np.sin(a) * lar + np.cos(a) * Z * an, V[1] - np.cos(a) * lar + np.sin(a) * Z * an], -1).reshape(-1, 2)
        Xq, Nq = ad.base(F, k, q)[:2]; h = aire * .7 + (.0052 * np.sin(np.pi * np.minimum(S * 1.4, 1)) + .0012 * np.sin(S * 7 + s) * Z * 2 + .0012 * S).ravel(); P = Xq + Nq * h[:, None]; o.append(ad.pon(F, P, Nq, ad.malla_de(P.reshape(ns, len(w), 3)), 2, np.stack([S * l, Z * ancho], -1).reshape(-1, 2), junto=Xq, piezas=[k]))
    return pon_en(o, 'crespon_', RASO)


def medias(C): return siglo17.medias(C, E)


def calzon(C): return siglo17.calzon(C, E)


def ropilla(C):
    G = siglo17.ropilla(C, E); B = Brazo(C); print('   sleeve', round(B.l, 3)); re0 = G.meta['relieve']; banda = lambda k, P: [(np.abs(B(k, P) - a) - ANCHO / 2, b) for a, b in zip(BANDAS, LUTO)]
    def goma(G, M):      # each band is tied over the sleeve, which puffs out between them
        X = M['X'][M['T']].mean(1); n = np.array(list(G.p))[M['pz']]; m = np.char.startswith(n, 'manga'); u = B.en(X); o = np.ones((len(X), 2)); r = np.min([np.abs(u - a) for a in BANDAS], 0); o[m, 0] = np.where(r < ANCHO / 2, .87, 1.)[m]; return o
    parche = {'ftal2_d': dict(P=esquinas(np.asarray(G.p['ftal2_d'].poly).mean(0) + [0, -.012], .060, .066, -.12, semilla=5), tipo='vaquero')}
    def relieve(G, k, P):
        h = re0(G, k, P)
        if k in parche: m, _, a = remiendo(k, parche[k], P); h = h * (1 - m) + a
        if k[:5] == 'manga':
            for d, _ in banda(k, P): m = suave(.0006, -.0006, d); h = h * (1 - m) + .0016 * m + .0004 * np.exp(-((d + .0022) / .0008) ** 2) * m
        return h
    def tinta(k, P, X, N):
        c = ajada(P, X, N); s = np.zeros(len(P))
        for e in dict(ftal=('filo_d', 'filo_t', 'bajo'), ala_=('filo',), cuel=('alto',)).get(k[:4], ()): d, t = siglo17.cerca(dict(G.p[k].b)[e], P); m = .55 * np.exp(-(d / .0022) ** 2) * (.6 + .4 * np.sin(t * 400 + 3 * np.sin(t * 90))); c = c * (1 - m)[:, None] + rgb('83765f') * m[:, None]      # the edges are worn to the thread
        if k in parche: m, q, _ = remiendo(k, parche[k], P); c = c * (1 - m)[:, None] + (q * .62 + .02) * m[:, None]
        if k[:5] == 'manga':
            for d, b in banda(k, P): m = suave(.0007, -.0007, d + .0009 * nubes(P, (.006, .02), 12)); c = c * (1 - .35 * np.exp(-(np.maximum(d, 0) / .003) ** 2))[:, None]; q = b * (1.12 + .10 * np.sin(P[:, 1] / .0021 * 2 * np.pi))[:, None]; c = c * (1 - m)[:, None] + q * m[:, None]; s = np.maximum(s, .12 * m)
        return np.clip(c, 0, 1), s
    u0 = {}
    def cosas(G, F, i):
        o = pon_en([q for j, b in enumerate(G.botones) if j not in E['faltan'] for q in ad.boton(F, i, 'del_i', b, r=E['r_boton'], alto=.0046, zona=4, lados=(12, 6, 0), d=.0008 + .002 * i)], 'cuero_', CUERO)
        for k in ('manga_i', 'manga_d'):
            if k not in u0: p = np.asarray(G.p[k].poly, float); x = p[:, 0].mean(); ys = np.linspace(p[:, 1].min(), p[:, 1].max(), 400); V = np.c_[np.full(400, x), ys]; V = V[dentro(V, p)]; a = B(k, V); u0[k] = [V[np.abs(a - q).argmin()] for q in BANDAS]
            for j, v in enumerate(u0[k]):
                if i == 0 or j % 2: o += atadura(F, i, k, v + np.array([(-1) ** j * .010, 0]), (.25, -.2, .1, -.3, .2, -.1)[j])
        return o + panuelo(F, i, G, 'ftal2_i')
    G.meta.update(goma=goma, relieve=relieve, tinta=tinta, adornos=cosas, cortada=True, muestras={'crespon_': (*RASO, crespon_alto), 'lino_': (*LINO, lino_alto), 'cuero_': (*CUERO, cuero_alto)}, tintas={'crespon_': crespon_color, 'lino_': lino_color, 'cuero_': cuero_color},
        telas=[siglo17.tj(E['pano']), siglo17.tj(E['manga']), dict(tela='pano', color='151316', arruga=.3, relieve=.5), dict(tela='lino', color='e6dfcd', arruga=.3), dict(tela='cuero', color='1a1410', brillo=.5)], niveles=[(.0135, .026), (.034, .066), (.072, .15)])
    return G


def valona(C): return siglo17.valona(C, E)


def penas(C):
    G = siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.valona); q = np.asarray(G.p['b_del_i'].poly, float); p1 = dict(P=esquinas((q[:, 0].mean() + .010, q[:, 1].min() + .115), .074, .082, .08, semilla=9), tipo='manta'); re0 = G.meta['relieve']; md = np.asarray(G.p['a_media_d'].poly, float); hoyo = np.array([md[:, 0].mean() + .012, md[:, 1].min() + .235])
    def relieve(_, k, P):
        h = re0(_, k, P)
        if k == 'b_del_i': m, _, a = remiendo(k, p1, P); h = h * (1 - m) + a
        return h
    def tinta(k, P, X, N):
        if k[0] == 'c': f = nubes(P, (.03, .04), 4); m = np.clip(.30 * suave(.0, .8, f) + .25 * suave(1.50, 1.545, X[:, 1]), 0, .6); return np.clip(rgb('cdc2a8') * (1 - m)[:, None] + rgb('8a7857') * m[:, None], 0, 1), 0 * m      # the neck of the collar is the dirtiest
        if k[0] == 'a':
            f = nubes(P, (.03, .05), 6); c = rgb('4b4640') * (1 + .10 * f)[:, None]; m = .5 * suave(.20, .10, X[:, 1]) * (.6 + .4 * f); c = c * (1 - m)[:, None] + POLVO * .8 * m[:, None]
            if k == 'a_media_d': q = P - hoyo; m = suave(.021, .017, np.abs(q[:, 0]) * (1 + 4 * q[:, 1])) * suave(.024, .020, np.abs(q[:, 1]) + .003 * np.sin(q[:, 0] * 900)); z = .5 + .5 * np.sign(np.sin(q[:, 0] / .0034 * np.pi) * np.sin(q[:, 1] / .0034 * np.pi)); c = c * (1 - .92 * m)[:, None] + (rgb('9a7440') * (1 - z)[:, None] + rgb('6f5230') * z[:, None]) * (.92 * m)[:, None]      # darned with the wool there was
            return np.clip(c, 0, 1), 0 * f
        c = ajada(P, X, N, .8); m = .5 * np.exp(-((X[:, 1] - .50) / .05) ** 2) * suave(.1, .8, N[:, 2]); c = c * (1 - m)[:, None] + POLVO * .85 * m[:, None]
        if k == 'b_del_i': m, q, _ = remiendo(k, p1, P); c = c * (1 - m)[:, None] + (q * .66 + .02) * m[:, None]
        return np.clip(c, 0, 1), 0 * m
    G.meta.update(relieve=relieve, tinta=tinta); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
