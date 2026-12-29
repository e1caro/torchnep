"""El Chiflo, knife grinder's apprentice of 1975, short and round: striped trousers, tight down to the knee and from there wide as a bell, with loops for a broad belt; over them, tucked in, the long-sleeved T-shirt of a tour of that year, gone grey, with sleeves and neck of a darker cloth, and the two straps that carry the whetstone.
Order of the drape: pantalon, camiseta (tucked in: it is cut where the belt hides it)."""
import numpy as np, siglo19; from patron import *; from bloques import *; import adornos as ad; from hace import suave
from remedios import elastico
from scipy.spatial import cKDTree

NIVELES = [(.0150, .036), (.036, .08), (.07, .16)]
SARGA = dict(peso=.30, ku=1500, kv=1700, ks=230, b=(4.5e-5, 6.5e-5), mu=.4, g=.0016)     # cotton twill
PUNTO = dict(peso=.19, ku=420, kv=480, ks=70, b=(1.0e-5, 1.1e-5), mu=.25, g=.0012)       # thin knitted cotton
CINTO = .996     # height of the middle of the belt
SOL, NOCHE, TINTA = 'c08a34', '4b4744', '8f8a80'


def fijos(y1, y0):
    """the weights of the body; what the belt holds, from the height y0 on towards the belt, goes with the hips alone: trousers, T-shirt and leather stay together there"""
    def f(G, F, C):
        from hace import pesos_cuerpo; W = pesos_cuerpo(G, F, C); t = suave(y1, y0, F.X[:, 1]); no = [i for i, q in enumerate(C.nombres) if any(z in q for z in ('Arm', 'arm', 'Hand', 'Finger'))]; t = t * (1 - suave(0, .30, W[:, no].sum(1))); W = W * (1 - t)[:, None]; W[:, next(i for i, q in enumerate(C.nombres) if q.endswith('Pelvis'))] += t; return W
    return f


def pantalon(C):
    """each leg follows thigh and calf to the knee; below it the cloth is cut on the bias on both sides and opens to a hem of sixty centimetres that covers the shoe"""
    G = Prenda('chiflo_pantalon'); y1, y0, yr = 1.018, .042, .742; an = lambda y: .007 + .006 * suave(.98, .80, y) + .058 * suave(.56, .06, y) ** 1.15
    pz = siglo19.piernas(C, y1, y0, yr, an, nu=26, nv=62); siglo19.cose_piernas(G, pz, SARGA); G.vista = pz
    for n, p in pz.items(): print('  ', p.informe(n))
    q, L, _ = C.anillo(y1, False, .007); s = np.linspace(0, L[-1], 1200); R = np.c_[np.interp(s, L, q[:, 0]), np.interp(s, L, q[:, 1])]; rueda = cKDTree(R); mide = 2 * sum(largo(G.p[f'{n}_i'].borde('cintura')) for n in pz); print('   waist: body', round(L[-1], 3), 'cloth', round(mide, 3))
    def cintura(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); j = rueda.query(M['X'][i][:, [0, 2]])[1]; return i, np.c_[R[j, 0], np.full(len(i), y1), R[j, 1]], .8     # the belt draws it in, close to the body
    def goma(G, M): y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[:, 0] = np.interp(y, [y1 - .075, y1 - .045], [1, min(1, L[-1] / mide)]); return o
    cos = {k: [cKDTree(reparte(G.p[k].borde(e), 260)) for e in ('fuera', 'tiro')] for k in G.p}
    def relieve(G, k, P):
        f, t = [q.query(P)[0] for q in cos[k]]; h = -.0006 * np.exp(-(f / .0016) ** 2) - .0006 * np.exp(-(t / .0016) ** 2); y = P[:, 1]
        b = np.asarray(G.p[k].borde('bajo'), float); yb = np.interp(P[:, 0], *b[np.argsort(b[:, 0])].T); h -= .0004 * np.exp(-((y - yb - .026) / .0011) ** 2)       # the stitching of the hem
        if k[:3] == 'del':      # pocket cut aslant from the belt to the side seam; the fly
            c = np.asarray(G.p[k].borde('cintura'), float); f0 = np.asarray(G.p[k].borde('fuera'), float); top = f0[f0[:, 1].argmax()]; q = c[np.abs(np.linalg.norm(c - top, axis=1) - .050).argmin()]; r = np.array([np.interp(top[1] - .155, *f0[np.argsort(f0[:, 1])][:, ::-1].T), top[1] - .155]); d = (r - q) / np.linalg.norm(r - q); nn = np.array([-d[1], d[0]]); s = (P - q) @ d; e = (P - q) @ nn * np.sign((top - q) @ nn); L = np.linalg.norm(r - q); m = suave(-.002, .002, s) * suave(L + .002, L - .002, s)
            h += m * (.0011 * suave(.0008, -.0008, e) * suave(-.020, -.004, e) - .0004 * np.exp(-((e + .006) / .0010) ** 2) - .0010 * np.exp(-((e - .0012) / .0012) ** 2))
            if k == 'del_i': h -= .0005 * np.exp(-((t - .034) / .0011) ** 2) * suave(.10, .12, y - y1 + .30)
        return h
    G.meta = dict(capas=[], color=(.25, .08, .06), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: np.full(len(P), -1.), cortada=True, niveles=[(.0165, .034), (.040, .080), (.075, .16)], etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], goma=goma, pesos=fijos(.930, .985), clase='', orden=1,
        telas=[dict(tela='sarga', color='8c3a2c', rayas=dict(paso=.078, c=[['752c23', .30], ['1f1918', .39], ['cfb888', .70], ['1f1918', .79], ['a85f2e', .89], ['1f1918', 1.]]))]); return G


def altura(C, nombre):
    """how high each place of the pattern came to lie on the drape"""
    m = {}
    def f(k, P):
        if not m:
            from scipy.interpolate import LinearNDInterpolator as L, NearestNDInterpolator as N; q = np.load(f'{C.sale}/{nombre}.npz')
            for i, n in enumerate(q['piezas']): o, c = q['of'][i]; V, y = q['V'][o:o + c], q['X'][q['W'][o:o + c], 1]; m[str(n)] = L(V, y), N(V, y)
        a, b = m[k]; y = a(P); return np.where(np.isfinite(y), y, b(P))
    return f


def cosas(G, F, i, alto):
    """the broad belt with its brass plate, in the loops of the trousers, and the two straps of the whetstone"""
    T = ['del_i', 'del_d', 'esp_i', 'esp_d']; P = F.X[np.unique(F.T[np.concatenate([F.de[k] for k in T])])]; P = P[np.abs(P[:, 1] - CINTO) < .027]; c = np.array([0, .040]); d = P[:, [0, 2]] - c; an, r = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1); h = .025
    a = np.linspace(-np.pi, np.pi, 361); dif = np.abs((an[None] - a[:, None] + np.pi) % (2 * np.pi) - np.pi); R = np.array([r[q < .07].max() for q in dif]) + .0035
    for _ in range(14): R = np.maximum(R, np.r_[R[1:], R[1]] * .5 + np.r_[R[-2], R[:-1]] * .5)      # leather pulled tight goes straight over the hollows
    en = lambda t: np.interp((t + np.pi) % (2 * np.pi) - np.pi, a, R); pt = lambda t, y, o: np.c_[np.sin(t) * (en(t) + o), y * np.ones(len(t)) if np.ndim(y) == 0 else y, np.cos(t) * (en(t) + o) + c[1]]; nor = lambda t: np.c_[np.sin(t), 0 * t, np.cos(t)]; up = np.array([0, 1., 0]); o = []
    m = (49, 25, 13)[i]; t = np.linspace(-np.pi, np.pi, m); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pt(t, 0., 0), axis=0), axis=1))]; f = nor(t)
    filas = [(-h, -.003, -up), (-h, .0040, f - .5 * up), (h, .0040, f + .5 * up), (h, -.003, up + 0 * f)] if i == 0 else [(-h, .0035, f - .25 * up), (h, .0035, f + .25 * up)]; X = np.vstack([pt(t, CINTO + y, z) for y, z, _ in filas]); N = np.vstack([np.broadcast_to(q, f.shape) for *_, q in filas]); o.append(ad.pon(F, X, N, ad.malla_de(X.reshape(len(filas), m, 3)), 2, np.c_[np.tile(L, len(filas)), X[:, 1]], junto=np.tile(pt(t, CINTO, -.003), (len(filas), 1)), piezas=T))
    if i < 2:
        for g in (.34, -.34, 1.15, -1.15, 2.45, -2.45):      # loops
            w = .0075 / en(np.array([g]))[0]; t = np.array([g - w, g + w]); f = nor(t); filas = [(-h - .010, .0012, f - up), (-h - .003, .0062, f - .3 * up), (h + .003, .0062, f + .3 * up), (h + .010, .0012, f + up)]; X = np.vstack([pt(t, CINTO + y, z) for y, z, _ in filas]); N = np.vstack([q for *_, q in filas]); o.append(ad.pon(F, X, N, ad.malla_de(X.reshape(4, 2, 3)), 4, np.c_[X[:, 0], X[:, 1]], junto=np.repeat(pt(np.array([g]), CINTO, -.003), 8, 0), piezas=T))
    n, an_, al = (24, 12, 6)[i], .046, .033; q = np.arange(n) / n * 2 * np.pi; sup = lambda v: np.sign(v) * np.abs(v) ** .62; bx, by = sup(np.cos(q)) * an_, sup(np.sin(q)) * al       # the plate: a rounded square that follows the belly, with a raised rim
    ani = [(1., .0042, .25, 1.), (.97, .0105, .8, .5), (.86, .0110, 1., -.35), (.78, .0082, 1., -.2)] if i == 0 else [(1., .0045, .5, .8), (.88, .0105, 1., .2)] if i == 1 else [(1., .0085, 1., .2)]; X, N = [], []
    for e, z, nf, nr in ani: t = bx * e / en(np.zeros(1))[0]; X.append(pt(t, CINTO + by * e, z)); rd = np.c_[np.cos(t) * bx / an_, by / al, -np.sin(t) * bx / an_]; N.append(nor(t) * nf + rd * nr)
    z = ani[-1][1]; X.append(pt(np.zeros(1), CINTO, z + .0012)); N.append(np.array([[0, 0, 1.]])); X, N = np.vstack(X), np.vstack(N); k = len(ani); j = np.arange(n); g = (j + 1) % n; tr = np.vstack([np.vstack([np.c_[j, g, g + n], np.c_[j, g + n, j + n]]) + n * b for b in range(k - 1)] + [np.c_[j + n * (k - 1), g + n * (k - 1), np.full(n, n * k)]]); o.append(ad.pon(F, X, N, tr, 3, X[:, :2], junto=np.repeat(pt(np.zeros(1), CINTO, -.003), len(X), 0), piezas=T))
    S = F.X[np.unique(F.T[np.concatenate([F.de[k] for k in T])])]
    def toca(x, y, l): q = S[(np.abs(S[:, 0] - x) < .012) & (np.abs(S[:, 1] - y) < .012) & (S[:, 2] * l > .02 * l)]; return (x, y, float((q[:, 2] * l).max() * l + .005 * l))
    for m in (1, -1): o += ad.correa(F, i, T + [f'manga_{s}' for s in 'id'], [(m * x, y, z) for x, y, z in (toca(m * .158, 1.022, 1) * np.r_[m, 1, 1], (.158, 1.15, .225), (.152, 1.30, .190), (.142, 1.43, .120), (.132, 1.525, .0), (.124, 1.44, -.125), (.118, 1.25, -.165), toca(m * .114, 1.022, -1) * np.r_[m, 1, 1])], sube=.0030, ancho=.036, grueso=.0038, zona=5, hebilla=.13, zh=3, tramos=(34, 16, 7))
    return o


def camiseta(C):
    G = Prenda('chiflo_camiseta'); V = vestida(C, 'chiflo_pantalon'); t = C.talle; y0 = .955
    tronco(G, V, PUNTO, bajo=y0, pecho=t(1.22) + .035, cintura=t(1.08) - .015, y_cintura=1.08, cadera=t(.98) - .02, hombro=.134, caida=.078, cuello=.086, hoyo=1.482, holgura=-.004, arco=.3, atras=-.006, techo=1.30, sisa=1.282, y_ref=1.25)
    manga(G, V, PUNTO, ancho=.430, boca=.268, facil=1.02, largo_=.600, puno=.222, alto=.045); tirilla(G, V, PUNTO, alto=.018, cierra=.95, inclina=1.0); med = G.med; yc, ye = med['yc'], med['yb']
    esc = cKDTree(reparte(G.p['del_i'].borde('cuello'), 200)); esce = cKDTree((lambda q: np.vstack([q, q * [-1, 1]]))(reparte(G.p['esp_d'].borde('cuello'), 120))); onda = lambda s, p=.0042: np.cos(2 * np.pi * s / p)
    def relieve(G, k, P):
        if k[:9] == 'manga_pun' or k == 'cuello': return .00045 * onda(P[:, 0])
        if k[:3] == 'del': d = esc.query(np.c_[np.abs(P[:, 0]), P[:, 1]])[0]; return -.00035 * np.exp(-((d - .006) / .0010) ** 2)
        if k[:3] == 'esp': d = esce.query(P)[0]; return -.00035 * np.exp(-((d - .006) / .0010) ** 2)
        return np.zeros(len(P))
    alto = altura(C, 'chiflo_camiseta')
    G.meta = dict(capas=['chiflo_pantalon'], alza=(.0015, .0020, .004), color=(.12, .12, .13), dobladillo=['filo', 'canto'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro', 'cuello.fin', 'cuello.ini'], relieve=relieve, sujeto=[al_talle(V, y0 + .012, .3, .004)], oculta=lambda k, P: (CINTO - .014) - alto(k, P) if k[:3] in ('del', 'esp') else np.full(len(P), -1.), cortada=True, piel=.004, niveles=NIVELES, etapas=[dict(h=.018), dict(h=.011), dict(h=.0080)], clase='', pesos=fijos(1.110, 1.025), orden=2,
        adornos=lambda G, F, i: cosas(G, F, i, alto), estampa=dict(img='arrayan.webp', x=0, y=round(float(1.292 + med['ef'] * .75), 4), lado=.272, zona=0),
        telas=[dict(tela='punto', color='77756f'), dict(tela='punto', color='3a3b42'), dict(tela='cuero', color='3b2215', relieve=.7, brillo=.46), dict(tela='cuero', color='b98a35', relieve=.05, metal=.9, brillo=.34), dict(tela='sarga', color='4a2019'), dict(tela='cuero', color='5b3a22', relieve=.9, brillo=.62)], zona=lambda B: np.array([1. if k.startswith(('manga', 'cuello')) else 0. for k in B['p']])); return G
