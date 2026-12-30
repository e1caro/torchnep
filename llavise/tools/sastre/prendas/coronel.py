"""Doña María Coronel, who founded Santa Inés: the habit of a Poor Clare of the fourteenth century. Ash-brown wool to the ground, wide sleeves, a rope for a belt; white linen round the neck and on the shoulders; and the black veil she has let down over her face, as far as the chin.
Three garments: the habit and its linen are one file, the veil is another (it goes with the head)"""
import numpy as np, siglo17, siglo19, fraila, mujeres
from saco import *
from madeja import a_mujer
import gente                                      # its cloths: `chal`

E = {**fraila.E, 'n': 'coronel', 'pano': ('lana', '5f554b'), 'largo_capa': .185, 'vuelo_capa': 3.9}
LINO, VELO = ('lino', 'ddd5c4'), ('lana', '1a171b')
siglo17.TELAS['velo'] = dict(peso=.17, ku=700, kv=800, ks=45, b=(8.0e-6, 9.0e-6), mu=.4, g=.0010)       # thin black wool, almost a crape
siglo17.TELAS['toca'] = dict(peso=.20, ku=1700, kv=1900, ks=170, b=(3.0e-5, 3.6e-5), mu=.45, g=.0010)      # washed linen, many times
CORONILLA = np.array([0, 1.750, -.042]); RC = .112         # the top of the head with the linen cap on it, and how round it is
CARA, NUCA, LADO = .405, .520, .365                       # how far the veil comes down from there: before the face, behind, at the sides


def habito(C):
    G = fraila.fraile.habito(C, E); return G


def toca(C):
    """the linen: a round piece on the shoulders, closed in front, that comes up close round the neck"""
    G = siglo19.esclavina(C, {**E, 'pano': LINO, 'debajo': 'habito'}); G.n = 'coronel_toca'; G.meta.update(color=(.78, .74, .66), relieve=mujeres.puntadas('bajo'), etapas=[dict(h=.016), dict(h=.011), dict(h=.0075)]); G.p['capa'].tela = 'toca' if hasattr(G.p['capa'], 'tela') else getattr(G.p['capa'], 'tela', None); return G


def radio(a):
    """the veil laid flat, seen from the crown: a, the angle from the face"""
    c = np.cos(a); return LADO + (CARA - LADO) * suave(.25, .95, c) + (NUCA - LADO) * suave(-.10, -.90, c)


def velo(C):
    """fine black wool: a round crown the size of a palm and, gathered to it, the veil itself, a little wider below than above and closed by a seam behind. Hung so it falls close and straight, in folds; before the face there are fewest"""
    G = Prenda('coronel_pano'); rc, A, top = .095, 2.1, .64; r0 = top / A; w = np.linspace(-np.pi, np.pi, 97); R = r0 + radio(w) - rc; pol = lambda r, a: np.c_[r * np.sin(a), -r * np.cos(a)]     # the face is down in the pattern
    def cae(d, w, k):
        d1 = RC * 1.25; f = np.minimum(d, d1) / RC; e = np.maximum(d - d1, 0); r = RC * np.sin(f) + e * .12 + k * suave(0, .22, d - rc) * .024 * (.35 + .65 * suave(.7, 1.3, np.abs(w))) * np.cos(9 * w); y = -RC * (1 - np.cos(f)) - e * .98; return CORONILLA + np.c_[r * np.sin(w), y, r * np.cos(w) * 1.12]
    G.pieza('copa', [('borde', pol(rc, w))], lambda P: cae(np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], -P[:, 1]), 0), 'velo')
    t = w / np.pi * A / 2; G.pieza('velo', [('alto', pol(r0, t)), ('fin', [pol(r0, t[-1:])[0], pol(R[-1], t[-1:])[0]]), ('bajo', pol(R[:, None][:, 0], t)[::-1]), ('principio', [pol(R[0], t[:1])[0], pol(r0, t[:1])[0]])], lambda P: cae(np.hypot(P[:, 0], P[:, 1]) - r0 + rc, np.arctan2(P[:, 0], -P[:, 1]) / (A / 2) * np.pi, 1), 'velo')
    G.cose('copa.borde', 'velo.alto', inv=False); G.cose('velo.principio', 'velo.fin')
    def sujeto(G, M, X, C): i = np.unique(M['W'][np.hypot(M['V'][:, 0], M['V'][:, 1]) < .040]); return i, X[i], 1.       # pinned to the cap on the crown
    def pesos(G, F, C):
        """it turns with the head as far as the chin; what lies on the back and the shoulders stays with them"""
        k = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; W = np.zeros((len(F.X), len(C.nombres))); t = suave(1.40, 1.56, F.X[:, 1]); t = np.maximum(t, suave(.02, .07, F.X[:, 2])); W[:, k['Head']] = t; W[:, k['Spine2']] = 1 - t; return W
    G.meta = dict(capas=['coronel_habito', 'coronel_toca'], color=(.05, .045, .05), dobladillo=['bajo'], sujeto=[sujeto], sobre=.006, propio0=True, tope0=.010, cae=260, rigor=2., etapas=[dict(h=.016), dict(h=.011), dict(h=.0080)], relieve=mujeres.puntadas('bajo'), clase='capa', orden=4, pesos=pesos,
        telas=[siglo17.tj(VELO)], niveles=[(.012, .018), (.024, .036), (.060, .090)], suelto=lambda B, C: suave(1.63, 1.44, B['X'][:, 1])); return G


def coronel(C):
    from remata import une
    return une('coronel', [habito(C), toca(C)], manda=0)


def puesto(C):
    from remata import une
    return une('coronel_velo', [velo(C)])


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
