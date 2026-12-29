"""El Chiflo, knife grinder's apprentice of 1975, short and round: striped trousers, tight down to the knee and from there wide as a bell, with loops for a broad belt; over them, tucked in, the long-sleeved T-shirt of a tour of that year, gone grey, with sleeves and neck of a darker cloth, and the two straps that carry the whetstone.
Order of the drape: pantalon, camiseta (tucked in: it is cut where the belt hides it)."""
import numpy as np, siglo19; from patron import *; from bloques import *; import adornos as ad; from hace import suave
from remedios import elastico
from scipy.spatial import cKDTree

NIVELES = [(.0150, .036), (.036, .08), (.07, .16)]
SARGA = dict(peso=.30, ku=1500, kv=1700, ks=230, b=(4.5e-5, 6.5e-5), mu=.4, g=.0016)     # cotton twill
PUNTO = dict(peso=.19, ku=420, kv=480, ks=70, b=(1.0e-5, 1.1e-5), mu=.25, g=.0012)       # thin knitted cotton
CINTO = .985     # height of the middle of the belt
SOL, NOCHE, TINTA = 'c08a34', '4b4744', '8f8a80'


def pantalon(C):
    """each leg follows thigh and calf to the knee; below it the cloth is cut on the bias on both sides and opens to a hem of sixty centimetres that covers the shoe"""
    G = Prenda('chiflo_pantalon'); y1, y0, yr = 1.018, .042, .742; an = lambda y: .007 + .006 * suave(.98, .80, y) + .058 * suave(.56, .06, y) ** 1.15
    pz = siglo19.piernas(C, y1, y0, yr, an, nu=26, nv=62); siglo19.cose_piernas(G, pz, SARGA); G.vista = pz
    for n, p in pz.items(): print('  ', p.informe(n))
    def cintura(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, M['X'][i], .8
    cos = {k: [cKDTree(reparte(G.p[k].borde(e), 260)) for e in ('fuera', 'tiro')] for k in G.p}
    def relieve(G, k, P):
        f, t = [q.query(P)[0] for q in cos[k]]; h = -.0006 * np.exp(-(f / .0016) ** 2) - .0006 * np.exp(-(t / .0016) ** 2); y = P[:, 1]
        b = np.asarray(G.p[k].borde('bajo'), float); yb = np.interp(P[:, 0], *b[np.argsort(b[:, 0])].T); h -= .0004 * np.exp(-((y - yb - .026) / .0011) ** 2)       # the stitching of the hem
        if k[:3] == 'del':      # pocket cut aslant from the belt to the side seam; the fly
            c = np.asarray(G.p[k].borde('cintura'), float); f0 = np.asarray(G.p[k].borde('fuera'), float); top = f0[f0[:, 1].argmax()]; q = c[np.abs(np.linalg.norm(c - top, axis=1) - .050).argmin()]; r = np.array([np.interp(top[1] - .155, *f0[np.argsort(f0[:, 1])][:, ::-1].T), top[1] - .155]); d = (r - q) / np.linalg.norm(r - q); nn = np.array([-d[1], d[0]]); s = (P - q) @ d; e = (P - q) @ nn * np.sign((top - q) @ nn); L = np.linalg.norm(r - q); m = suave(-.002, .002, s) * suave(L + .002, L - .002, s)
            h += m * (.0011 * suave(.0008, -.0008, e) * suave(-.020, -.004, e) - .0004 * np.exp(-((e + .006) / .0010) ** 2) - .0010 * np.exp(-((e - .0012) / .0012) ** 2))
            if k == 'del_i': h -= .0005 * np.exp(-((t - .034) / .0011) ** 2) * suave(.10, .12, y - y1 + .30)
        return h
    G.meta = dict(capas=[], color=(.25, .08, .06), dobladillo=['bajo'], cae=200, sujeto=[cintura], relieve=relieve, piel=.004, propio0=True, tope0=.007, oculta=lambda k, P: np.full(len(P), -1.), cortada=True, niveles=[(.0165, .034), (.040, .080), (.075, .16)], etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], clase='', orden=0,
        telas=[dict(tela='sarga', color='8c3a2c', rayas=dict(paso=.078, c=[['7d2b21', .30], ['1d1716', .40], ['d8c08c', .70], ['1d1716', .80], ['b0622c', .90], ['1d1716', 1.]]))]); return G


def altura(C, nombre):
    """how high each place of the pattern came to lie on the drape"""
    m = {}
    def f(k, P):
        if not m:
            from scipy.interpolate import LinearNDInterpolator as L, NearestNDInterpolator as N; q = np.load(f'{C.sale}/{nombre}.npz')
            for i, n in enumerate(q['piezas']): o, c = q['of'][i]; V, y = q['V'][o:o + c], q['X'][q['W'][o:o + c], 1]; m[str(n)] = L(V, y), N(V, y)
        a, b = m[k]; y = a(P); return np.where(np.isfinite(y), y, b(P))
    return f


def camiseta(C):
    G = Prenda('chiflo_camiseta'); V = vestida(C, 'chiflo_pantalon'); t = C.talle; y0 = .955
    tronco(G, V, PUNTO, bajo=y0, pecho=t(1.22) + .035, cintura=t(1.08) - .015, y_cintura=1.08, cadera=t(.98) - .02, hombro=.142, caida=.040, cuello=.078, holgura=-.004, arco=.3, atras=-.006, techo=1.30, sisa=1.282, y_ref=1.25)
    manga(G, V, PUNTO, ancho=.415, boca=.232, facil=1.02, largo_=.622, puno=.190, alto=.045); tirilla(G, V, PUNTO, alto=.020, cierra=.93, inclina=1.0); med = G.med; yc, ye = med['yc'], med['yb']
    esc = cKDTree(reparte(G.p['del_i'].borde('cuello'), 200)); esce = cKDTree((lambda q: np.vstack([q, q * [-1, 1]]))(reparte(G.p['esp_d'].borde('cuello'), 120))); onda = lambda s, p=.0042: np.cos(2 * np.pi * s / p)
    def relieve(G, k, P):
        if k[:9] == 'manga_pun' or k == 'cuello': return .00045 * onda(P[:, 0])
        if k[:3] == 'del': d = esc.query(np.c_[np.abs(P[:, 0]), P[:, 1]])[0]; return plancha(P[:, 0]) - .00035 * np.exp(-((d - .006) / .0010) ** 2)
        if k[:3] == 'esp': d = esce.query(P)[0]; return plancha(P[:, 0]) - .00035 * np.exp(-((d - .006) / .0010) ** 2)
        return np.zeros(len(P))
    alto = altura(C, 'chiflo_camiseta')
    G.meta = dict(capas=['chiflo_pantalon'], alza=(.0015, .0020, .004), color=(.12, .12, .13), dobladillo=['filo', 'canto'], sin_costura=['del_i.centro', 'del_d.centro', 'esp_i.centro', 'esp_d.centro', 'cuello.fin', 'cuello.ini'], relieve=relieve, sujeto=[al_talle(V, y0 + .012, .3, .004)], oculta=lambda k, P: (CINTO - .012) - alto(k, P) if k[:3] in ('del', 'esp') else np.full(len(P), -1.), cortada=True, piel=.004, niveles=NIVELES, etapas=[dict(h=.018), dict(h=.011), dict(h=.0080)], clase='', orden=1,
        telas=[dict(tela='punto', color='77756f'), dict(tela='punto', color='3a3b42')], zona=lambda B: np.array([1. if k.startswith(('manga', 'cuello')) else 0. for k in B['p']])); return G
