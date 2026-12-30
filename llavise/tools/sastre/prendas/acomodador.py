"""The usher of the summer cinema (ch08b), 1960s: the maroon jacket of the house, short and fitted, crossed in front with two rows of gilt buttons; peaked lapels edged with gold cord, gold braid along the shoulders and twice round the cuffs; a white shirt with narrow tucks, its collar turned down; black trousers with a maroon stripe. The bow tie is the game's.
Order of the drape: pantalon, pechera, levita, solapas. Files: acomodador_pantalon, acomodador_chaqueta (jacket, lapels and shirt front)."""
import numpy as np, siglo17, siglo19, sastreria, calle, adornos as ad; from patron import *; from corte import suave; from siglo17 import tj
from calle import u_, pas, raya, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

GRANA, ROCE, HONDO, ORO, ORO2, BLANCO = rgb('5a1518'), rgb('8a4542'), rgb('381012'), rgb('c59a43'), rgb('7d5a22'), rgb('e6e0d2')
BAJO, ESC = .935, 1.255      # hem, and where the lapels begin
E = dict(n='acomodador', aparte=.0135, escote=ESC, ruedo=BAJO, corte=dict(hombro=.200, axila=1.298), entalla=.045, pano=('pano', '5a1518'), cuello=('pano', '5a1518'), lino=('lino', 'e6e0d2'), solapa=.082, corona=.060, nuca_w=.030, muesca=.50, muesca_y=1.415, pico=.007, lorzas=1)
GALON = [(.030, .0062), (.049, .0062)]      # the two rings of braid on a cuff: how far from its edge, half width
CRUZA, BOT = .062, .0098
HO = .036, .0245      # the braid on a shoulder: how far before the seam its middle lies, half width


def negro(k, P, X, N, m):
    """black cloth, a maroon braid down the side seam"""
    f, g = nubes(P, (.08, .12), 4), nubes(P, (.018, .026), 9); c = rgb('191719') * (1 + .10 * f + .06 * g)[:, None]; w = .35 * suave(.05, .0, m['sube']) * (.5 + .5 * g); c = mez(c, rgb('544a40'), np.clip(w, 0, 1)); z = pas(m['fuera'] - .0095, .0005); t = .80 + .20 * np.sin(P[:, 1] / .0022 * 2 * np.pi); return mez(c, GRANA * 1.05 * t[:, None], z), .45 * z


def pantalon(C):
    G = calle.pantalon(C, {**E, 'corte': 'chino', 'aire': (.013, .020), 'recto': .60, 'estrecha': .06, 'largo': .010, 'tapado': .063, 'tela': dict(tela='sarga', color='191719', arruga=.2), 'tinta': negro})
    G.meta['encima'] = lambda k, P: -.006 * suave(.118, .082, G.baja(k, P)); return G      # drawn in where the jacket covers it: the light meshes are coarse, and its seat came out through the hem


def pechera(C): return sastreria.camisa(C, E)


def levita(C):
    G = Prenda('acomodador_levita'); L, V, H = sastreria.cuerpo(C, G, E, 'levita', [(0, .083), (.12, .086), (.30, .078), (.50, .069), (.75, .057), (.92, .048), (1, .046)], fin=.950, veces=1.045); G.cose('del_i.centro', 'del_d.centro'); de = V['de']; G.x0 = x0 = siglo19.lineaP(de)
    for n, p in V.items(): print('  ', p.informe(n))
    cy = de.Y[de.i][:, 0, 1]; y0, y1 = cy.min(), cy.max(); G.y0, G.y1 = y0, y1; ys = np.linspace(y0 + .048, y1 - .016, 4); G.botonera = [(f'del_{s}', (m * (x0(y) + CRUZA - .018 + .004 * i), y), BOT) for s, m in (('i', 1), ('d', -1)) for i, y in enumerate(ys)]; print('   front', round(y1 - y0, 3), 'buttons', np.round(ys, 3))
    G.pu = {k: cKDTree(reparte(G.p[k].borde('puno'), 300)) for k in G.p if k.startswith('manga')}; G.ho = {k: cKDTree(reparte(G.p[k].borde('hombro'), 300)) for k in G.p if k[:3] in ('del', 'esp')}; G.ba = {k: cKDTree(reparte(G.p[k].borde('bajo'), 500)) for k in G.ho}; G.co = {k: cKDTree(np.vstack([reparte(G.p[k].borde(e), 400) for e in ('costado', 'sisa_a', 'sisa_b')])) for k in G.ho}
    r1 = siglo17.cierre(x0, [], solapa=CRUZA); m1 = lambda k: 1 if k[-1] == 'i' else -1
    G.bol = lambda k, P: (lambda u, y: np.hypot(np.maximum(np.abs(u - .118) - .058, 0), np.maximum(np.abs(y - .072 - .12 * (u - .118)) - .0085, 0)))(P[:, 0] * m1(k) - x0(P[:, 1]), P[:, 1] - y0)
    def relieve(G, k, P):
        h = np.zeros(len(P))
        if k in G.pu:
            d = G.pu[k].query(P)[0]; h -= .0005 * raya(d - .0065, .0009)
            for a, w in GALON: e = np.abs(d - a) - w; h += .0012 * pas(e, .0005) - .0006 * raya(e - .0009, .0008)
            return h
        h += -.0005 * raya(G.ba[k].query(P)[0] - .0075, .0009) - .0007 * raya(G.co[k].query(P)[0], .0014); e = np.abs(G.ho[k].query(P)[0] * (1 if k[:3] == 'del' else -1) - HO[0]) - HO[1]; h += .0014 * pas(e, .0005) - .0007 * raya(e - .0009, .0008)
        if k[:3] == 'del': b = G.bol(k, P); h += r1(P, m1(k)) + .0013 * pas(b - .0005, .0005) - .0008 * raya(b - .0016, .0010); h -= .0010 * np.max([np.exp(-(((P[:, 0] - q[1][0]) / .010) ** 2 + ((P[:, 1] - q[1][1]) / .010) ** 2)) for q in G.botonera if q[0] == k], 0)
        return h
    def nuca(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'esp_{s}', 'cuello']] for s in 'id'])); return i, X[i], .6      # the collar holds it there
    G.meta = dict(sujeto=[nuca], capas=['acomodador_pantalon', 'acomodador_pechera'], color=(.12, .035, .05), dobladillo=['bajo', 'puno'], propio0=True, tope0=.007, cae=200, relieve=relieve, etapas=[dict(h=.017), dict(h=.011), dict(h=.0078)], clase='', orden=2, pesos=calle.fijos(1.05, .95), telas=[tj(E['pano'])], niveles=[(.0145, .026), (.036, .066), (.072, .15)]); return G


def solapas(C): return sastreria.solapas(C, E, levita)


def chaqueta(C):
    from remata import une
    a, b, c = levita(C), solapas(C), pechera(C); G = une('acomodador_chaqueta', [a, b, c], manda=0); fi = b.filo
    trenza = lambda s, t: .74 + .26 * np.sin((s + np.abs(t) * .8) / .0036 * 2 * np.pi)      # plaited braid: s along it, t across
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.09, .13), 5), nubes(P, (.018, .026), 9), nubes(P, (.004, .006), 12); n, q = k[0], k[2:]; b_ = 0 * f
        if n == 'c': m = np.clip(.10 * suave(0, .9, f), 0, 1); return np.clip(mez(BLANCO * np.ones((len(P), 1)), rgb('b3a688'), m), 0, 1), b_
        c = GRANA * (1 + .09 * f + .05 * g + .04 * h)[:, None]; m = .22 * suave(.2, .95, N[:, 1]) * (.7 + .4 * g)
        if n == 'b':
            if q in fi: d = fi[q].query(P)[0]; o = pas(d - .0036, .0004); c = mez(c, ROCE, m); s = P.sum(1); c = mez(c, ORO * (.70 + .30 * np.sin(s / .0030 * 2 * np.pi))[:, None], o); b_ = .7 * o
            return np.clip(c, 0, 1), b_
        if q in a.pu:
            d = a.pu[q].query(P)[0]; c = mez(c, ROCE, np.maximum(m * .6, .45 * raya(d - .001, .0028)))
            for y, w in GALON: o = pas(np.abs(d - y) - w, .0004); c = mez(c, ORO * trenza(P[:, 0], d - y)[:, None], o); b_ = np.maximum(b_, .7 * o)
            return np.clip(c, 0, 1), b_
        m = np.maximum(m, .35 * raya(a.ba[q].query(P)[0] - .001, .003)); d = np.abs(a.ho[q].query(P)[0] * (1 if q[:3] == 'del' else -1) - HO[0]); o = pas(d - HO[1], .0004); v = pas(np.abs(d - .0090) - .0020, .0004); i = int(np.ptp(np.asarray(a.p[q].borde('hombro'))[:, 0]) > 0) - 1; c = mez(c, ROCE, m)
        if q[:3] == 'del': w = a.bol(q, P); c = mez(c, ROCE, .30 * raya(w, .0022)); c = c * (1 - .30 * raya(w - .0022, .0018))[:, None]
        if q == 'del_d': u = np.abs(P[:, 0] + a.x0(P[:, 1])) - CRUZA; c = c * (1 - .55 * raya(u - .0016, .0016))[:, None]; c = mez(c, ROCE, .35 * raya(u + .0012, .0016))
        c = mez(c, ORO * trenza(P[:, i], d)[:, None], o); c = mez(c, GRANA * .9 * np.ones((len(P), 1)), o * v); return np.clip(c, 0, 1), .7 * o * (1 - v)
    def cosas(G, F, i):
        L = [q for k, p, r in a.botonera for q in ad.boton(F, i, 'a_' + k, p, r=r, alto=.0056, zona=ZO, lados=(14, 8, 5), d=.0012 + .0035 * i)]; k = 'c_del_i'
        return L + ([q for y in (1.385, 1.335) for q in ad.boton(F, i, k, c.vista['p'].plano([[0.0005, y, .12]])[0], r=.0048, alto=.0020, zona=3, lados=(9, 6, 0), d=.0010)] if i == 0 else [])
    G.meta['telas'] = [tj(E['pano']), tj(E['lino']), dict(tela='cuero', color='c79a4a', relieve=.05, metal=.9, brillo=.34), dict(tela='cuero', color='141315', relieve=.05, metal=.04, brillo=.3)]; ZO = 2; G.meta.update(tinta=tinta, adornos=cosas, niveles=[(.0145, .026), (.036, .066), (.072, .15)]); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
