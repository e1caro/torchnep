"""Habit of a Franciscan, coarse brown wool, on whoever found it: a tunic cut like a T, straight and very wide, sleeves that open towards the hand, no collar; over it the short round cape with its hood, which hangs down the back. The rope with its three knots is a trimming of the game"""
import numpy as np, siglo17, siglo19, mujeres
from saco import *

E = dict(n='fraile', pano=('lana', '6a4c30'), debajo='habito', lisa=True, vuelo_capa=4.3, largo_capa=.255)
siglo17.TELAS['sayal2'] = dict(peso=.52, ku=1500, kv=1700, ks=230, b=(1.1e-4, 1.4e-4), mu=.55, g=.0026)     # coarse fulled wool, softer than the weaver's


def habito(C):
    G = Prenda('fraile_habito'); R = saco(C, lambda y: .018 + .026 * suave(1.44, 1.20, y), bajo=.085, abre=.105, cadera=.95, nu=34, H=Horma(C, llena=cae_recto(C, 1.18)), axila=1.265, hombro=.214); M = R.manga([(0, .092), (.2, .098), (.5, .100), (.8, .104), (1, .110)], fin=.945, d=.012); R.hojas(M, 1.03); R.monta(G, 'sayal2', 'sayal2')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - 1.03) < .018), 0] = .78; return o   # the rope
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.32, .22, .13), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=240, goma=goma, relieve=mujeres.puntadas('bajo', 'puno'), etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=1, pesos=pesos_falda(1.00, .86), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, suave(1.16, 1.02, B['X'][:, 1]) * 0, suave(1.00, .78, B['X'][:, 1])), telas=[siglo17.tj(E['pano'])], niveles=[(.019, .028), (.048, .068), (.095, .130)]); return G


def esclavina(C): return siglo19.esclavina(C, E)


def capucha(C):
    """the hood, let down: it stands a little round the neck, turns over and hangs behind in a point, with the folds of cloth that has room"""
    G = Prenda('fraile_capucha'); H = Horma(C); L = siglo17.talle(C, H); B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), 160); nu, nv = 44, 20; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; f = np.linspace(.02, 1, nu + 1); B = np.stack([np.interp(f, l / l[-1], B[:, k]) for k in range(3)], 1); B[-1, 0] = 0; up = np.array([0, 1., 0]); r = B - [0, 0, -.012]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True)
    w = .055 + .055 * suave(.10, .55, f) + .185 * suave(.62, 1, f) ** 1.3; st = .026 + .022 * suave(.2, .8, f); filas = [B + r * .012, B + r * .016 + up * (st * .5)[:, None], B + r * .021 + up * st[:, None], B + r * .030 + up * (st * 1.15)[:, None], B + r * .042 + up * (st * .95)[:, None]]; p = filas[-1]; k = nv; t = r * .55 - up * .84
    for i in range(k): q = H.pega(p + t * (w / k)[:, None], .046 + .016 * np.sin(np.pi * min(1, i / k * 1.1))); q[-1, 0] = 0; d = q - p; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; t = .4 * t + .6 * d; t /= np.linalg.norm(t, axis=1, keepdims=True); p = q; filas.append(p)
    P = np.stack(filas)[::-1]; v = Parche([('filo', P[0])], [('nuca', P[:, -1])], [('cuello', P[-1])], [('frente', P[:, 0])], nu, len(P) - 1, puntos=P).hilo('medio'); v.deforma(lambda u, w_, x, y: (x * (1 + .10 * u), y * 1.06)); print('  ', v.informe('hood')); G.vista = dict(v=v)
    for s, m in (('i', 1), ('d', -1)): v.pieza(G, f'capucha_{s}', 'sayal2', m)
    G.cose('capucha_i.nuca', 'capucha_d.nuca'); G.cose('capucha_i.frente', 'capucha_d.frente')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'capucha_{s}', 'cuello']] for s in 'id'])); return i, X[i], 1.
    G.meta = dict(capas=['fraile_habito', 'fraile_esclavina'], color=(.32, .22, .13), dobladillo=[], sujeto=[sujeto], sobre=.005, propio0=True, tope0=.010, cae=200, relieve=mujeres.puntadas('filo'), etapas=[dict(h=.014), dict(h=.010), dict(h=.0075)], telas=[siglo17.tj(E['pano'])], capa=1); return G


def fraile(C):
    from remata import une
    return une('fraile', [habito(C)])


def capa(C):
    from remata import une
    return une('fraile_capa', [esclavina(C), capucha(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
