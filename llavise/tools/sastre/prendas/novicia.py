"""The novice of Santa Inés, the daughter of Maese Pérez: over the habit of the house (coronel.py) and the linen wimple that shuts in her face (js/tocados.js, `toca`), the white veil of fine wool of those who have not professed yet, open before the face and falling to the breast and half way down the back"""
import numpy as np, siglo17, mujeres
from saco import *
from coronel import CORONILLA, RC

BLANCO = ('lana', 'ddd8ca'); ABRE = 1.02                  # half the opening before the face, in radians round the crown
LADO, NUCA = .465, .620                                  # how far it comes down from the crown: beside the face, behind
CENTRO = np.array([0, 1.615, .012])                       # the middle of the head, as js/people.js has it (hc)
AROS = [(.117, .004), (.108, .042), (.09, .073), (.06, .0935), (.03, .102), (0, .1055), (-.04, .107), (-.08, .107), (-.11, .113), (-.145, .132), (-.178, .157), (-.2, .166)]        # the wimple: height over that, radius


def toca(C):
    """the wimple as something for the veil to lie on, shut in front"""
    n = 48; a = np.arange(n) / n * 2 * np.pi; y, r = np.array(AROS).T; q0 = .008; X = np.concatenate([CENTRO + np.c_[(q + q0) * .94 * np.sin(a), np.full(n, v + .012), -.018 + (q + q0) * np.cos(a) * np.where(np.cos(a) > 0, 1.08, 1.08 + .42 * suave(0, .5, -np.cos(a)) * suave(-.17, -.08, v))] for v, q in zip(y, r)] + [CENTRO[None] + [[0, y[0] + .013, -.018]]]); F = []
    for j in range(len(y) - 1):
        for i in range(n): p, q, s, t = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n; F += [(p, s, q), (q, s, t)]
    F += [(len(X) - 1, i, (i + 1) % n) for i in range(n)]; return X, np.array(F)


def velo(C):
    """a round crown and, gathered to it from one temple round the back to the other, the veil in one piece: no seam behind"""
    G = Prenda('novicia_pano'); rc, A, top = .092, 2.35, .66; r0 = top / A; w = np.linspace(-np.pi, np.pi, 97); u = np.linspace(ABRE, 2 * np.pi - ABRE, 81); pol = lambda r, a: np.c_[r * np.sin(a), -r * np.cos(a)]
    largo = lambda a: LADO + (NUCA - LADO) * suave(.35, -.75, np.cos(a)); t = (u - np.pi) / np.pi * A / 2; R = r0 + largo(u) - rc                # u: round the crown from the face; t: the same in the pattern, the middle of the back at 0
    def cae(d, a, k):
        rr = RC * 1.05; d1 = rr * 1.25; f = np.minimum(d, d1) / rr; e = np.maximum(d - d1, 0); r = rr * np.sin(f) + e * .10 + k * suave(0, .22, d - rc) * .024 * np.cos(9 * a); return CORONILLA + [0, .012, .008] + np.c_[r * np.sin(a), -rr * (1 - np.cos(f)) - e * .97, r * np.cos(a) * 1.12]
    b = pol(rc, w); i0, i1 = np.searchsorted(w, [-ABRE, ABRE]); G.pieza('copa', [('atras', pol(rc, u)), ('frente', pol(rc, np.linspace(-ABRE, ABRE, 25)))], lambda P: cae(np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], -P[:, 1]), 0), 'velo')
    q = lambda r, a: np.c_[-r * np.sin(a), r * np.cos(a)]          # in the pattern the back is up, seen from outside
    G.pieza('velo', [('alto', q(r0, t)), ('fin', [q(r0, t[-1:])[0], q(R[-1], t[-1:])[0]]), ('bajo', q(R, t)[::-1]), ('principio', [q(R[0], t[:1])[0], q(r0, t[:1])[0]])], lambda P: cae(np.hypot(P[:, 0], P[:, 1]) - r0 + rc, np.arctan2(-P[:, 0], P[:, 1]) / (A / 2) * np.pi + np.pi, 1), 'velo')
    G.cose('copa.atras', 'velo.alto', inv=False)
    def sujeto(G, M, X, C):
        """pinned to the wimple on the crown and along the front edge, from temple to temple"""
        V = M['V']; copa = np.arange(len(V)) < M['of']['copa'][1]; d = np.hypot(V[:, 0], V[:, 1]); i = np.unique(M['W'][copa & ((d < .040) | (d > rc - .012) & (np.abs(np.arctan2(V[:, 0], -V[:, 1])) < ABRE + .06))]); return i, X[i], 1.
    def pesos(G, F, C):
        k = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; W = np.zeros((len(F.X), len(C.nombres))); t = suave(1.42, 1.57, F.X[:, 1]); W[:, k['Head']] = t; W[:, k['Spine2']] = 1 - t; return W
    G.meta = dict(capas=['coronel_habito', 'coronel_toca'], bultos=[toca], color=(.80, .78, .73), dobladillo=['bajo', 'fin', 'principio', 'frente'], sujeto=[sujeto], sobre=.004, propio0=True, tope0=.010, cae=260, rigor=2., etapas=[dict(h=.016), dict(h=.011), dict(h=.0080)], relieve=mujeres.puntadas('bajo'), clase='capa', orden=4, pesos=pesos,
        telas=[siglo17.tj(BLANCO)], niveles=[(.012, .018), (.024, .036), (.060, .090)], suelto=lambda B, C: suave(1.60, 1.42, B['X'][:, 1])); return G


def novicia(C):
    from remata import une
    return une('novicia_velo', [velo(C)])


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
