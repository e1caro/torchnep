"""The shortest whole garment, to copy from: a gathered skirt of six gores. LEEME.md explains it."""
import numpy as np; from patron import *; from hace import pesos_falda, suave


def falda(C):
    """six panels alike, half as wide again as the waist and gathered into it, flared to the hem"""
    n = 6; G = Prenda('ejemplo_falda'); y1, y0 = C.J['Spine'][1] + .03, .32   # waist and hem
    a, b = C.talle(y1) * 1.5 / (2 * n), .165   # half width of a panel at the waist and at the hem
    borde = [('cintura', [(-a, y1), (a, y1)]), ('izq', [(a, y1), (b, y0 + .008)]), ('bajo', [(b, y0 + .008), (0, y0), (-b, y0 + .008)]), ('der', [(-b, y0 + .008), (-a, y1)])]
    R = Ronda(C, y1, d=.02, techo=y1)
    for k in range(n): R.mete(G.pieza(f'p{k}', borde, None, 'lana'))
    R.pon()
    for k in range(n): G.cose(f'p{k}.izq', f'p{(k + 1) % n}.der')
    def sujeto(G, M, X, C):   # the waist is held 4 mm off the body, each point at its share of the way round
        q, L, _ = C.anillo(y1, False, .004); I, P = [], []
        for k in range(n): i = M['I'][f'p{k}', 'cintura']; t = (k / n + M['V'][i][:, 0] / (2 * a * n)) % 1 * L[-1]; I.append(M['W'][i]); P.append(np.c_[np.interp(t, L, q[:, 0]), np.full(len(i), y1), np.interp(t, L, q[:, 1])])
        return np.concatenate(I), np.vstack(P), 1.
    G.meta = dict(capas=[], color=(.05, .07, .16), dobladillo=['bajo'], sujeto=[sujeto], propio0=True, tope0=.009, clase='falda', orden=0, telas=[dict(tela='lana', color='2c3350')],
        pesos=pesos_falda(y1 - .02, y1 - .15), suelto=lambda B, C: suave(y1 - .02, y1 - .20, B['X'][:, 1])); return G
