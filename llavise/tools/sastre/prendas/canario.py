"""The man of the canary, thrown out of the town of below "for whistling a carol" (ch05b, by night: its blue light turns khaki to grey and green to teal, so the dyes are warmer than they should look): a jumper of bottle green wool with its elbows mended, a canvas waistcoat with many pockets and a corduroy collar over it, and old jeans.
Order of the drape: pantalon, jersey, chaleco."""
import numpy as np, calle, siglo17, adornos as ad; from patron import *; from bloques import *; from hace import suave
from calle import u_, pas, raya, mez, Bolsillo, denim, pana_cuello
from tinte import nubes, rgb

E = dict(n='canario', debajo=['canario_pantalon'])
VERDE, VERDE2 = rgb('2e3a27'), rgb('48573f')
CAQUI, SOL, MUGRE = rgb('8c6f45'), rgb('a68c63'), rgb('40321f')
CU = .066


def pantalon(C): return calle.pantalon(C, {**E, 'corte': 'vaquero', 'aire': (.012, .017), 'tapado': .065, 'tela': dict(tela='vaquero', color='3c4a63', arruga=.4), 'tinta': denim('292e3b', '6e737d', .74, mugre=.42)})


def lana(G, k, P, X, N):
    """green wool, paler where it is rubbed; a darn on the left elbow in the wrong green, and another on the right"""
    f, g = nubes(P, (.09, .13), 5), nubes(P, (.010, .014), 9); c = VERDE * (1 + .10 * f + .08 * g)[:, None]; m = .30 * suave(.35, .95, N[:, 1])
    if k[:9] == 'manga_pun' or k == 'cuello': r = .5 + .5 * G.onda(P[:, 0]); c = c * (.62 + .38 * r)[:, None]; m = .45 * suave(-.048, -.064, P[:, 1]) * (.6 + .4 * g) if k != 'cuello' else 0 * f
    elif k[:5] == 'manga':
        q = (P - [(.052 if k == 'manga_i' else -.052), G.ym * .52]) / [.036, .046]; r = np.maximum(np.abs(q[:, 0]), np.abs(q[:, 1])) + .06 * g; z = suave(1.03, .97, r); w = np.where(np.floor(P[:, 0] / .0055) % 2 == np.floor(P[:, 1] / .0055) % 2, 1., .72); c = mez(c, rgb('44593a' if k == 'manga_i' else '4a4f57') * w[:, None], z)
    else: r = .5 + .5 * G.onda(P[:, 0]); b = pas(P[:, 1] - G.y0 - G.rib, .0012); c = c * (1 - .38 * b * (1 - r))[:, None]; m = np.maximum(m, .35 * suave(G.y0 + .05, G.y0, P[:, 1]) * (.6 + .4 * g))
    return np.clip(mez(c, VERDE2, np.clip(m, 0, 1)), 0, 1), 0 * f


def jersey(C): return calle.jersey(C, {**E, 'tapada': ['canario_chaleco'], 'margen': .080, 'tela': dict(tela='tricot', color='33422c', arruga=.2), 'puno': dict(tela='punto', color='2f3c2a', arruga=.2), 'tinta': lana})


BOLSILLOS = [Bolsillo((.128, 1.352), .056, .118, .042, fuelle=.009, pico=.006, lleno=.7), Bolsillo((.158, 1.118), .074, .176, .052, fuelle=.013, lleno=.9)]


def lona(G, k, P, X, N):
    """khaki canvas bleached by the sun on the shoulders and rubbed pale on every edge, dirty at the mouths of the pockets and at the hem; the tape of the zip and its teeth"""
    f, g, j = nubes(P, (.10, .14), 6), nubes(P, (.018, .024), 9), nubes(P, (.05, .05), 12); y = P[:, 1]; c = CAQUI * (1 + .06 * f + .04 * g)[:, None]; m = .55 * suave(.15, .95, N[:, 1]) + .16 * suave(.1, .9, f); a, l = G.sis[k].query(P)[0], G.lado[k].query(P)[0]; m = np.maximum(m, .55 * raya(a - .001, .003)); m = np.maximum(m, .45 * raya(l - .004, .0030)); m = np.maximum(m, .5 * raya(y - G.y0, .0035)); z = .50 * suave(G.y0 + .055, G.y0, y) * (.55 + .45 * g); z = np.maximum(z, .28 * suave(.35, 1.0, -f))
    if k[:3] == 'del':
        Q = G.m1(k, P)
        for b in G.B: m = np.maximum(m, .60 * b.roce(Q)); z = np.maximum(z, .52 * b.mano(Q) * (.6 + .4 * g))
        r = np.hypot((P[:, 0] + .175) / .026, (y - 1.215) / .034) + .20 * j; z = np.maximum(z, (k == 'del_d') * (.40 * suave(1.0, .86, r) + .16 * raya(r - .97, .06)))
    c = mez(c, SOL, np.clip(m, 0, .9)); c = mez(c, MUGRE, np.clip(z, 0, .8)); s = 0 * f
    if k[:3] == 'del':
        d = G.cen[k].query(P)[0]; c = mez(c, rgb('3b3428'), pas(d - .0125, .0005)); w = pas(d - .0048, .0004); c = mez(c, rgb('b59a5e') * (.45 + .55 * suave(-.5, .6, np.sin(y / calle.CREMA * 2 * np.pi)))[:, None], w); s = np.maximum(s, .75 * w)
    return np.clip(c, 0, 1), s


def cosas(G, F, i):
    """a snap on each flap"""
    o = []
    for k, m in (('del_i', 1), ('del_d', -1)):
        for b in G.B: o += ad.boton(F, i, k, (m * b.c[0], b.c[1] - b.t + .013), r=.0064, alto=.0024, zona=2, lados=(12, 6, 0), d=.0010 + .0042 * i, plano=True)
    return o


def chaleco(C): a, c = pana_cuello(CU, '2d2620'); return calle.chaleco(C, {**E, 'debajo': ['canario_pantalon', 'canario_jersey'], 'bolsillos': BOLSILLOS, 'cuello': CU, 'cuello_muestras': (a, c), 'cosas': cosas, 'tela': dict(tela='lona', color='8c6f45', arruga=.45), 'tinta': lona})


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
