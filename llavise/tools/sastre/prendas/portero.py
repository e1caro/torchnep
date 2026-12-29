"""The gatekeeper of ch03: "here since Philip the Fourth". He sits on the ground with what each age left him: a sweatshirt of today with its hood up under the old felt hat, corduroy trousers with a patch on the knee, and over his shoulders a tartan travelling rug, its fringe half gone.
Order of the drape: pantalon, sudadera, manta."""
import numpy as np, calle, siglo17, adornos as ad; from patron import *; from corte import Horma; from bloques import *; from hace import suave
from calle import u_, pas, raya, mez, rodillera
from tinte import nubes, rgb

E = dict(n='portero', corte='pana', aire=(.016, .018), tapado=.075, debajo=['portero_pantalon'], holgura=.135, parches={'del_i': rodillera('vaquero', .47, .112, .125, .08, semilla=5), 'del_d': rodillera('manta', .50, .070, .064, -.14, .012, semilla=8)}, ajado=.62,
         tela=dict(tela='sarga', color='4a3c2e', arruga=.4), puno=dict(tela='punto', color='444340', arruga=.2))
TIZNE, PANA_, GASTO = rgb('2c241d'), rgb('46382b'), rgb('6d5a45')
GRIS, SUCIO, CLARO = rgb('4d4c49'), rgb('2f2820'), rgb('66645f')


def pana(k, P, X, N, d):
    """brown corduroy: its ribs drawn, bald on the knees and the seat, black with the street at the hem"""
    f, g = nubes(P, (.09, .13), 3), nubes(P, (.020, .028), 8); r = .5 + .5 * np.cos(P[:, 0] / .0042 * 2 * np.pi); calva = np.clip(.85 * raya(X[:, 1] - .505, .085) * suave(.1, .8, N[:, 2]) + .7 * raya(X[:, 1] - .86, .08) * suave(.2, .8, -N[:, 2]) + .35 * suave(.25, .9, f), 0, 1); c = PANA_ * (1 + .10 * f + .06 * g)[:, None]; c = c * (1 - .34 * (1 - r) * (1 - .75 * calva))[:, None]; c = mez(c, GASTO, .55 * calva * (.75 + .25 * g)); m = .70 * suave(.16, .0, d['sube']) * (.6 + .4 * g); c = mez(c, TIZNE, m); c = mez(c, GASTO, .35 * np.minimum(d['fuera'], d['entre']).__lt__(.004)); return c, 0 * f


def felpa(G, k, P, X, N):
    f, g = nubes(P, (.10, .14), 5), nubes(P, (.016, .020), 9); c = GRIS * (1 + .07 * f + .05 * g)[:, None]; c = mez(c, CLARO, .45 * suave(.35, .95, N[:, 1])); z = .32 * suave(.15, .9, f)
    if k[:5] == 'manga': z = np.maximum(z, .62 * suave(.16, .0, np.linalg.norm(X - X[np.abs(X[:, 0]).argmax()], axis=1)) * (.6 + .4 * g) if k[:9] == 'manga_pun' else .40 * suave(.9, .2, f) * .4)
    elif k[:4] == 'capu': d = G.filo[k].query(P)[0]; z = np.maximum(z, .50 * np.exp(-d / .020) * (.65 + .35 * g))
    else:
        z = np.maximum(z, .50 * suave(G.y0 + .10, G.y0, P[:, 1]) * (.6 + .4 * g))
        if k[:3] == 'del': e, s, y = G.bolsa(P); z = np.maximum(z, .60 * np.exp(-np.abs(s) / .016) * (y > .05) * (e < .02) * (.6 + .4 * g)); q = np.hypot((P[:, 0] - .055) / .030, (P[:, 1] - 1.245) / .042) + .22 * g; z = np.maximum(z, .42 * suave(1.05, .85, q)); q = np.hypot((P[:, 0] + .070) / .022, (P[:, 1] - 1.150) / .017) + .25 * g; z = np.maximum(z, .38 * suave(1.05, .85, q))
    return np.clip(mez(c, SUCIO, z), 0, 1), 0 * f


def pantalon(C): return calle.pantalon(C, {**E, 'tinta': pana})
def sudadera(C):
    G = calle.sudadera(C, {**E, 'tela': dict(tela='punto', color='4d4c49', arruga=.35), 'tinta': felpa}); G.meta.update(tapada=['portero_manta'], cortada=True, margen=lambda B: .050 + .40 * suave(1.055, 1.005, B['X'][:, 1]) * np.array([k[:3] in ('del', 'esp') for k in B['p']])); return G      # what the rug covers is left out: when he sits, his arms come forward and it would show through


# ---- the rug
MANTA = dict(peso=.50, ku=900, kv=1000, ks=150, b=(1.3e-4, 1.4e-4), mu=.6, g=.0034)
ANCHO, LARGO, R0 = .760, .760, .205      # half its width, how far it hangs behind, the hollow for the neck (metres from the middle of its upper edge)
HILOS = [(.052, '4f5540'), (.007, '2b2723'), (.007, '4f5540'), (.007, '2b2723'), (.052, '4f5540'), (.022, '2b2723'), (.004, 'a07f3e'), (.022, '2b2723'), (.018, '5e4a37'), (.022, '2b2723')]      # the threads of the rug, moss green, black and tobacco: how wide, which wool


def cuadros(x, y):
    """threads across and along, in a twill"""
    s = np.r_[0, np.cumsum([a for a, _ in HILOS])]; K = np.array([rgb(c) for _, c in HILOS]); q = lambda v: K[np.clip(np.searchsorted(s, v % s[-1], 'right') - 1, 0, len(K) - 1)]; w = .5 + .5 * np.sign(np.sin((x + y) / .0036 * 2 * np.pi)); w = .5 + (w - .5) * .55; return q(x) * w[:, None] + q(y) * (1 - w)[:, None]


def manta(C):
    G = Prenda('portero_manta'); V = vestida(C, 'portero_sudadera'); K = Casco(V, .020, abajo=.70); R = .230
    a = np.linspace(-np.pi / 2, np.pi / 2, 25); e = [('orilla', [(-ANCHO + R, -LARGO), (ANCHO - R, -LARGO)]), ('punta_d', [(ANCHO - R + R * np.sin(t), -LARGO + R - R * np.cos(t)) for t in np.linspace(0, np.pi / 2, 9)]), ('fin_d', [(ANCHO, -LARGO + R), (ANCHO, .012)]), ('canto_d', [(ANCHO, .012), (.45, .004), (R0, 0)]), ('cuello', [(R0 * np.sin(t), -R0 * np.cos(t)) for t in a[::-1]]), ('canto_i', [(-R0, 0), (-.45, .004), (-ANCHO, .012)]), ('fin_i', [(-ANCHO, .012), (-ANCHO, -LARGO + R)]), ('punta_i', [(-ANCHO + R - R * np.cos(t), -LARGO + R - R * np.sin(t)) for t in np.linspace(0, np.pi / 2, 9)])]
    ls = np.linspace(0, .8, 81); gi = np.array([K.girth(l) for l in ls]); print('   girth', [round(float(np.interp(l, ls, gi)), 2) for l in (0, .1, .2, .3, .45)])
    def pon(P): r = np.hypot(P[:, 0], P[:, 1]); t = np.arctan2(P[:, 0], -P[:, 1]); l = np.maximum(r - R0, 0); k = np.minimum(2 * np.pi * r / np.interp(l, ls, gi), 2.78 / (np.pi / 2)); return K.at(t * k, l)
    G.pieza('manta', e, pon, MANTA)
    H = Horma(V, sin=(), veces=6)
    def sujeto(G, M, X, _): i = M['W'][M['I']['manta', 'cuello']]; return i, H.pega(X[i] - [0, .012, 0], .011), 1.      # its middle lies on the shoulders, round the foot of the hood
    def gasto(k, P): return np.ones(len(P))
    def tinta(k, P, X, N):
        f, g = nubes(P, (.12, .16), 4), nubes(P, (.018, .022), 9); c = cuadros(P[:, 0] + .0022 * nubes(P, (.30, .11), 12), P[:, 1] + .0022 * nubes(P, (.11, .30), 13)) * (1 + .08 * f + .05 * g)[:, None]; m = .34 * suave(.1, .85, f) + .25 * suave(.4, 1, N[:, 1]); c = mez(c, rgb('6a6552'), np.clip(m, 0, .5)); m = .55 * suave(-LARGO + .10, -LARGO, P[:, 1]) * (.55 + .45 * g); return np.clip(mez(c, rgb('3a3027'), m), 0, 1), 0 * f
    def orilla_(P): return np.minimum(np.minimum(ANCHO - np.abs(P[:, 0]), P[:, 1] + LARGO), np.where(np.abs(P[:, 0]) > R0, .012 - P[:, 1], np.hypot(P[:, 0], P[:, 1]) - R0))
    G.meta = dict(capas=['portero_pantalon', 'portero_sudadera'], color=(.22, .18, .14), dobladillo=['orilla', 'canto_d', 'canto_i', 'cuello', 'punta_i', 'punta_d'], sujeto=[sujeto], sobre=.006, propio0=True, tope0=.012, cae=260, etapas=[dict(h=.020), dict(h=.012), dict(h=.008)], clase='esclavina', orden=3, pesos=siglo17.pesos_capa, niveles=[(.018, .022), (.045, .055), (.090, .110)], suelto=lambda B, C: suave(.10, .34, np.hypot(B['V'][:, 0], B['V'][:, 1]) - R0), tinta=tinta,
        relieve=lambda G, k, P: -.0005 * raya(orilla_(P) - .010, .0016) + .0005 * pas(orilla_(P) - .010, .001), adornos=lambda G, F, i: ad.fleco(G, F, i, 'manta', ['fin_d', 'fin_i'], largo_=.058, paso=(.0085, .017, .036), ancho=(.0058, .0110, .026)), telas=[dict(tela='lana', color='4a4a3a', arruga=.3)]); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
