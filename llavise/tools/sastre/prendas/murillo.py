"""Murillo, painter, stout and in his working clothes: brown breeches and stockings, over them a wide smock of raw linen down to the knee, sleeves gathered into a band at the wrist, held at the waist by a cord; a plain falling collar; dabs of paint where he wipes his hands"""
import numpy as np, siglo17
from saco import *

E = {**siglo17.BASE, 'n': 'murillo', 'pano': ('lana', '4a3528'), 'boton': ('cuero', '2a1d14'), 'media': ('punto', '6a5a48'), 'lino': ('lino', 'eee8da'), 'rico': False, 'encaje': False, 'lado': 0, 'vuelo': .8, 'valona': .092, 'atada': True}
siglo17.TELAS['blusa'] = dict(peso=.22, ku=900, kv=1000, ks=90, b=(1.6e-5, 2.0e-5), mu=.45, g=.0014)     # washed linen
PINTURA = ['7a2a1c', 'c9a24a', '2d4a6e', '3c5a34', '5a3420']


def medias(C): return siglo17.medias(C, E)
def calzon(C): return siglo17.calzon(C, E)


def mancha(rg, r):
    """a dab of paint: a round blot with an uneven edge, longer one way"""
    n = 18; a = np.arange(n) * 2 * np.pi / n; q = r * (1 + sum(rg.uniform(.05, .16) * np.cos(k * a + rg.uniform(0, 6.28)) for k in (2, 3, 5))); g = rg.uniform(0, np.pi); l = rg.choice([1.2, 1.5, 2.6]); P = np.c_[np.cos(a) * q * l, np.sin(a) * q / l ** .7]; return P @ np.array([[np.cos(g), np.sin(g)], [-np.sin(g), np.cos(g)]])


def blusa(C):
    G = Prenda('murillo_blusa'); R = saco(C, lambda y: .012 + .036 * suave(1.47, 1.22, y), bajo=.50, abre=.08, H=Horma(C, llena=cae_recto(C, 1.22)), axila=1.285, hombro=.205); M = R.manga([(0, .086), (.2, .098), (.5, .094), (.8, .082), (.94, .074), (1, .070)], fin=.925); R.hojas(M, 1.10); R.monta(G, 'blusa', 'blusa')
    def goma(G, M): # the cord at the waist and the band at the wrist draw the cloth in
        y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; m = np.char.startswith(n, 'manga'); o = np.ones((len(y), 2)); o[~m & (np.abs(y - 1.03) < .016), 0] = .80
        o[siglo17.banda(G, M, .026), 0] = .52
        return o
    from hace import pesos_falda
    rg = np.random.default_rng(7); G.parches = []
    for k in range(17): # on the front, more of them low and to the right, where the hand goes
        p = 'del_d' if rg.random() < .65 else 'del_i'; m = 1 if p == 'del_i' else -1; ex = R.del_.Y; x0, y0 = ex.min(0); x1, y1 = ex.max(0); c = np.array([m * (x0 + (x1 - x0) * rg.uniform(.22, .62)), y0 + (y1 - y0) * rg.uniform(.22, .66)]); G.parches.append((p, mancha(rg, rg.choice([.0032, .0045, .008, .011])) + c, 1 + int(rg.integers(5))))
    for p, m in (('del_i', 1), ('del_d', -1)): # the two strings that tie the collar at the throat: they hang over the smock and end in a small tassel
        c = dict(G.p['del_i'].b)['centro'][0][1]; q = pasos(np.array([[.0045, c - .001], [.0095, c - .046], [.0070 + .004 * (m > 0), c - .100], [.0140 - .003 * (m > 0), c - .142 - .012 * (m > 0)]]), 26); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); l = np.linspace(0, 1, len(q)); a = (.0013 + .0030 * suave(.86, .93, l))[:, None]; k = np.c_[-t[:, 1], t[:, 0]]; G.parches.append((p, np.vstack([q + k * a, (q - k * a)[::-1]]) * [m, 1], 6))
    G.puestos, G.tela_boton = [('del_i', [.0035, dict(G.p['del_i'].b)['centro'][0][1] - .003], .0055)], 6     # the knot
    G.meta = dict(capas=['murillo_calzon'], piel=.0075, color=(.72, .66, .52), dobladillo=['bajo', 'puno'], propio0=True, tope0=.008, cae=200, goma=goma, etapas=[dict(h=.016), dict(h=.011), dict(h=.0075)], clase='falda', orden=2, pesos=pesos_falda(.98, .84), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, 0, suave(1.00, .80, B['X'][:, 1])), telas=[siglo17.tj(('lino', 'd9cdb0'))] + [siglo17.tj(('lino', c)) for c in PINTURA] + [siglo17.tj(('lino', 'f0ebde'))], niveles=[(.017, .026), (.042, .060), (.085, .110)]); return G


def valona(C): G = siglo17.valona(C, E); G.meta['capas'] = ['murillo_blusa']; return G


def bata(C):
    """the smock as a file of its own: it swings"""
    from remata import une
    return une('murillo_bata', [blusa(C)])


def murillo(C): return siglo17.persona(C, E, siglo17.medias, siglo17.calzon, siglo17.valona)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
