"""La Remedios, widow since the fifties: black wool dress buttoned to the waist, small turned-down collar, long sleeves gathered into cuffs, skirt gathered to a waistband, to the middle of the calf; over it a wool shawl with fringe. Body type: remedios."""
import numpy as np; from patron import *; from bloques import *; import adornos as ad; from hace import pesos_falda

NEGRO = (.020, .019, .021)
DOBLE = dict(peso=.5, ku=1800, kv=2000, ks=300, b=(8e-5, 1.0e-4), mu=.4, g=.0022)   # wool, lining and wool


def vestido(C):
    G = Prenda('remedios_vestido'); y = 1.075; al = .032; W = C.talle(y) + .035; q = .26
    tronco(G, C, 'lana', bajo=y + al / 2, pecho=C.talle(1.21) + .13, cadera=W + .10, y_cintura=y, hombro=.112, caida=.030, holgura=.022, sisa=1.282)
    manga(G, C, 'lana', ancho=.44, boca=.30, facil=1.035, largo_=.605, puno=.236, alto=.052)
    cuello_bebe(G, C, DOBLE, ancho=.062, vuelo=.79)
    ab = falda(G, C, 'lana', y - al / 2, .335, W * 1.42, 2.20, lado=q)
    pretina(G, C, 'cuello', y, al, W, ['del_i.bajo', 'esp_i.bajo', 'esp_d.bajo', 'del_d.bajo'], ab, reparto=[q, .5 - q, .5 - q, q])
    G.meta = dict(capas=[], color=NEGRO, pliegue=dobla_en(G, ('cuello',)), encima=cuello_encima(G), piel=.0055, dobladillo=['ruedo', 'filo', 'canto', 'pd', 'pi'], relieve=lambda G, k, P: tapeta(G, k, P, y + .055, G.med['hoyo'] + G.med['ef'] * .8 - .035, 6), propio0=True, tope0=.009, cae=200, etapas=[dict(h=.016), dict(h=.010), dict(h=.007)], niveles=NIVELES, dens=lambda n: (lambda P: np.full(len(P), .5)) if n == 'cuello' else (lambda P: np.interp(P[:, 1], [-.36, -.28, -.20, -.12, 0, .08], [1, .7, .7, 1, .8, .6])) if n[:7] in ('manga_i', 'manga_d') else (lambda P: np.interp(P[:, 1], [1.05, 1.10, 1.35, 1.46], [1, .9, .8, .45])), clase='falda', orden=0, telas=[dict(tela='lana', color='2a282d')], pesos=pesos_falda(y - .03, y - .16), suelto=suelta(y - al / 2, y - .22)); return G


NIVELES = [(.0145, .034), (.036, .08), (.07, .16)]

LANA2 = dict(peso=.36, ku=900, kv=1000, ks=60, b=(2.6e-5, 2.6e-5), mu=.6, g=.0024)   # knitted wool shawl: heavy, soft, gives on the bias


def manton(C):
    """black wool shawl cut to sit on the shoulders: part of a ring with a point at the back and two in front, held by a brooch on the chest"""
    G = Prenda('remedios_manton'); K = Casco(C, .034); ang = 4.05; a = K.girth(0) / ang; f = ang / (2 * np.pi); G.med = dict(a=a, f=f)
    q = lambda t, l: ((a + l) * np.sin(t * f), -(a + l) * np.cos(t * f)); g = np.radians; T = g(177)
    dentro = lambda t: np.interp(abs(t), g([0, 60, 105, 150, 177]), [0, .002, .018, .088, .155]); r = lambda A: [q(*x) for x in A]
    fuera_ = [(g(0), .60), (g(24), .505), (g(55), .43), (g(90), .385), (g(120), .41), (g(145), .48), (g(156), .525)]; F = [(T, .155), (g(173), .33), (g(162), .535)]
    b = [('dentro', [q(t, dentro(t)) for t in np.linspace(-T, T, 25)]), ('frente_d', r(F)), ('orilla_d', r([F[-1]] + fuera_[::-1])), ('orilla_i', r([(-t, l) for t, l in fuera_ + [F[-1]]])), ('frente_i', r([(-t, l) for t, l in F[::-1]]))]
    G.pieza('manton', b, lambda P: K.at(np.arctan2(P[:, 0], -P[:, 1]) / f, np.hypot(P[:, 0], P[:, 1]) - a), LANA2)
    def broche(G, M, X):   # the two fronts held together on the chest
        i, j = M['I']['manton', 'frente_d'], M['I']['manton', 'frente_i'][::-1]; n = max(2, int(len(i) * .08)); i, j = M['W'][i[:n]], M['W'][j[:n]]; return np.c_[i, j], np.full(n, .003), np.full(n, 8.)
    def nuca(G, M, X, C): i = M['I']['manton', 'dentro']; v = M['V'][i]; k = np.abs(v[:, 0]) < .06; i = np.unique(M['W'][i[k]]); return i, X[i] + [0, -.004, .006], .3
    G.meta = dict(capas=['remedios_vestido'], color=(.026, .025, .027), dobladillo=['dentro', 'frente_d', 'frente_i', 'orilla_d', 'orilla_i'], sobre=.003, muelles=broche, sujeto=[nuca], quita=('Forearm', 'Hand', 'Finger'), propio0=True, tope0=.009, cae=220, etapas=[dict(h=.016), dict(h=.010), dict(h=.007)], goma=lambda G, M: np.repeat(np.interp(np.hypot(*M['U'].mean(1).T) - a - np.interp(np.abs(np.arctan2(M['U'].mean(1)[:, 0], -M['U'].mean(1)[:, 1])) / f, g([0, 60, 105, 150, 177]), [0, .002, .018, .088, .155]), [0, .012, .035], [.92, .94, 1.])[:, None], 2, 1), niveles=NIVELES, dens=lambda n: lambda P: np.interp(np.hypot(P[:, 0], P[:, 1]) - a, [0, .05, .16], [.5, .6, 1.]), clase='esclavina', orden=1, telas=[dict(tela='punto', color='322f30'), dict(tela='cuero', color='8f8a80')], adornos=lambda G, F, i: ad.fleco(G, F, i, 'manton', ['orilla_d', 'orilla_i']) + ad.boton(F, i, 'manton', q(T - g(1.2), .166), .0145, .005, 1, (14, 8, 4), .78, .002), suelto=lambda B, C: np.clip((np.hypot(B['V'][:, 0], B['V'][:, 1]) - a - .16) / .24, 0, 1) ** 1.5); return G
