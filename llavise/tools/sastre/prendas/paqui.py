"""La Paqui, who keeps what the city loses: jacket of 1986 with pads as wide as a door, one row of gilt buttons and wide lapels; satin blouse tied in a bow; narrow skirt to the knee. On the jacket, sewn by her, the single gloves nobody came back for (guantes.py), and what else she wears of the lost property (perdidos.py).
Order of the drape: blusa and falda on the type `paqui`, chaqueta on `paqui_h`, the same body with the pads on."""
import numpy as np; from patron import *; from bloques import *; import adornos as ad; from hace import pesos_falda, suave
from scipy.spatial import cKDTree

NIVELES = [(.0145, .034), (.036, .08), (.07, .16)]
PANO = dict(peso=.42, ku=1700, kv=1900, ks=260, b=(6.5e-5, 8e-5), mu=.4, g=.0018)       # jacket cloth with its canvas
FORRADO = dict(peso=.60, ku=2400, kv=2600, ks=700, b=(2.6e-4, 3.0e-4), mu=.4, g=.0026)   # lapels and collar: cloth, canvas, cloth
RELOJES = np.array([.352, .405, .458, .511])   # her four watches on each arm, along the sleeve from the shoulder: their straps hold the cloth in


def blusa(C):
    """only what the jacket lets see is kept: the breast and the band of the neck, with its bow"""
    G = Prenda('paqui_blusa')
    tronco(G, C, 'seda', bajo=1.035, pecho=C.talle(1.21) + .10, cadera=C.talle(1.035) + .025, cintura=C.talle(1.10) + .08, y_cintura=1.10, hombro=.105, caida=.030, holgura=.014, cuello=.064)
    tirilla(G, C, dict(peso=.22, ku=1500, kv=1500, ks=200, b=(3e-5, 3e-5), mu=.35, g=.0014), alto=.040)
    def oculta(k, P): return np.maximum(np.abs(P[:, 0]) - .125, 1.09 - P[:, 1]) if k[:3] == 'del' else G.med['yb'] - .05 - P[:, 1] if k[:3] == 'esp' else np.full(len(P), -1.)
    G.meta = dict(oculta=oculta, cortada=True, capas=[], color=(.60, .54, .42), dobladillo=[], sin_costura=['del_i.centro', 'del_d.centro', 'cuello.fin', 'cuello.ini'], relieve=lambda G, k, P: plancha(P[:, 0]) - .0006 * np.exp(-((np.abs(P[:, 0]) - .016) / .0012) ** 2) if k[:3] == 'del' else np.zeros(len(P)), piel=.004, niveles=NIVELES, dens=lambda n: lambda P: np.full(len(P), .8),
        etapas=[dict(h=.018), dict(h=.011), dict(h=.0075)], clase='', orden=0, adornos=lambda G, F, i: ad.lazo(F, i, 'del_i', (.0006, G.med['yc'] - .002), [(.0006, y) for y in np.linspace(G.med['yc'] - .004, 1.20, 9)], ala=.066, ancho=.046, cae=.62), telas=[dict(tela='saten', color='ddd0b2')]); return G


def falda(C):
    C = vestida(C, 'paqui_blusa'); G = Prenda('paqui_falda'); y = 1.055; al = .036; t = lambda v, m: (v, C.talle(v) + m); W = C.talle(y) + .012
    ab = falda_tubo(G, C, 'sarga', [(y - al / 2, W + .02), t(1.0, .035), t(.91, .04), t(.83, .055), (.66, C.talle(.86) + .02), (.455, C.talle(.86) - .055)]); pretina(G, C, 'cuello', y, al, W, None, ab, reparto=[.26, .24, .24, .26])
    G.meta = dict(oculta=lambda k, P: P[:, 1] - .86, cortada=True, capas=['paqui_blusa'], color=(.030, .024, .034), dobladillo=['ruedo'], sujeto=[lambda G, M, X, C: cintura(G, M)], piel=.005, niveles=NIVELES, dens=lambda n: lambda P: np.interp(P[:, 1], [.46, .50, .75], [.75, .9, 1.]), etapas=[dict(h=.018), dict(h=.011), dict(h=.0075)], clase='falda', orden=1, telas=[dict(tela='sarga', color='3a2c40')], pesos=pesos_falda(.98, .80), suelto=lambda B, C: .6 * suave(.70, .46, B['X'][:, 1])); return G


def cintura(G, M):
    """the waistband sits where it is fastened"""
    i = np.unique(np.concatenate([M['W'][M['of'][k][0]:sum(M['of'][k])] for k in G.p if k.startswith('pretina')])); return i, M['X'][i], .05


def chaqueta(C):
    G = Prenda('paqui_chaqueta'); V = vestida(C, 'paqui_blusa', 'paqui_falda'); y0 = .775; ro = 1.185
    tronco(G, V, PANO, bajo=y0, pecho=V.talle(1.21) + .15, cintura=V.talle(1.09) + .115, y_cintura=1.09, cadera=V.talle(.86) + .13, hombro=.150, caida=.010, cuello=.074, holgura=.010, hoyo=ro, quiebre=.075, abierto=True, abrocha=.26, cruce=0., d=.030, redondo=.035)
    solapa(G, V, FORRADO, ancho=.112, gorja=.046, baja=2., de_pie=True); cuello_solapa(G, V, FORRADO, ancho=.060, vuelo=.74, gorja=.046, pico=.022, inclina=1.15, d=.012)
    manga(G, V, PANO, ancho=.405, boca=.222, largo_=.590, facil=1.06, codo=.97, r=.062)
    H = G.med['H']; yr = H - RELOJES
    def goma(G, M):   # the straps
        n = np.array([k.startswith('manga') for k in G.p])[M['pz']]; y = M['U'].mean(1)[:, 1]; o = np.ones((len(y), 2)); d = np.abs(y[:, None] - yr).min(1); o[:, 0] = np.where(n, 1 - .17 * np.exp(-(d / .010) ** 4), 1); return o
    bo = np.array([ro - .020, ro - .110, ro - .200]); bol = [(.150, .925)]
    def relieve(G, k, P):
        h = np.zeros(len(P)); x, y = P[:, 0] * (1 if k[-1] == 'i' else -1), P[:, 1]
        if k[:3] == 'del':
            u = P[:, 0]; v = np.clip((y - (ro - .27)) / .02, 0, 1) * np.clip((ro - y) / .01, 0, 1); h += v * (plancha(u) + .0016 * np.exp(-np.maximum(.021 - u, 0) / .012) / (1 + np.exp(np.clip((u - .021) / .0006, -50, 50))) - .0003 * np.exp(-((u - .014) / .0011) ** 2))   # the right front laps over the left one and its edge falls 2 cm past the middle
            for cx, cy in bol:   # pocket flaps
                a, b = x - cx, y - cy - (x - cx) * .10; t = np.maximum(np.abs(a) - .066, np.maximum(-b - .046, b)); h += .0017 / (1 + np.exp(np.clip(t / .0007, -50, 50))) - .0005 * np.exp(-((t + .006) / .0011) ** 2) - .0010 * np.exp(-((b - .003) / .0014) ** 2) * (np.abs(a) < .070)
        if k[:6] == 'solapa': h += -.0005 * np.exp(-((cKDTree(reparte(G.p[k].borde('canto'), 300)).query(P)[0] - .007) / .0012) ** 2)
        return h
    def boton_(G, F, i):
        o = [ad.boton(F, i, 'del_d', (.0005, y), r=.0135, alto=.0065, zona=1, lados=(14, 8, 5), d=.0022)[0] for y in bo]; yb = G.p['manga_i'].borde('boca')[:, 1].max()
        return o + ([ad.boton(F, i, f'manga_{s}', (-m * .035, yb + .022 + .021 * j), r=.0080, alto=.004, zona=1, lados=(9, 6, 0), d=.001)[0] for s, m in LADOS for j in range(3)] if i < 2 else [])
    G.meta = dict(capas=['paqui_blusa', 'paqui_falda'], alza=(.0015, .0025, .007), sobre=.0038, color=(.055, .20, .23), vuelca=[('solapa_i', ['quiebre']), ('solapa_d', ['quiebre']), ('cuello', ['i1', 'i2', 'd2', 'd1'])], goma=goma, encima=solapa_encima(G), dobladillo=['bajo', 'centro', 'canto', 'boca', 'muesca', 'pico_d', 'pico_i'], sin_costura=['del_i.abrocha', 'del_d.abrocha'], relieve=relieve, adornos=boton_, propio0=True, tope0=.009, cae=200, etapas=[dict(h=.017), dict(h=.0105), dict(h=.0072)], niveles=NIVELES,
        dens=lambda n: (lambda P: np.full(len(P), .62)) if n[:6] in ('cuello', 'solapa') else (lambda P: np.where(np.abs(P[:, 1][:, None] - yr).min(1) < .022, .55, .85)) if n[:5] == 'manga' else (lambda P: np.interp(P[:, 1], [.78, .84, 1.25, 1.44], [.8, 1., .9, .7])), clase='', orden=2, telas=[dict(tela='espiga', color='1f727c'), dict(tela='cuero', color='c79a4a', relieve=.10, metal=.9, brillo=.30)], pesos=pesos_falda(1.0, .86), suelto=lambda B, C: .35 * suave(.95, .78, B['X'][:, 1]) * np.array([not k.startswith(('manga', 'cuello', 'solapa')) for k in B['p']])); return G
