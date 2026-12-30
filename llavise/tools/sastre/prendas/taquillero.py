"""The ticket clerk of the station (ch10c), about 1860: a shirt with a standing collar and a small black bow, its sleeves narrow at the forearm (the black guards that he wears there go over them), a brown waistcoat with horn buttons and the chain of a watch, back of black satinet with its strap, and grey trousers gone shiny at the seat. The visor, the guards and the stamps are of the chapter.
Order of the drape: pantalon, cuerpo, chaleco. Files: taquillero (trousers), taquillero_camisa, taquillero_chaleco."""
import numpy as np, siglo17, siglo19, calle, gente, adornos as ad; from saco import *; from corte import suave, cae_recto; from siglo17 import tj, pespunte, cerca
from calle import pas, raya, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

E = dict(n='taquillero', pant=('sarga', '45464c'), lino=('lino', 'ddd6c6'), chaleco=('pano', '53402f'), pierna=.018, tapado=.0, cuello=.042)
MANGUITO = .030, .238      # the sateen guards: from here to here, up from the hem of the sleeve
BAJO = .905      # hem of the shirt; the flat pieces count their heights from it
GRIS, BRILLO, HILO, SUDADO, PARDO, ROCE, FORRO, SEDA, TINTA_, SARGA = rgb('45464c'), rgb('6a6b70'), rgb('ddd6c6'), rgb('b9a988'), rgb('53402f'), rgb('86705a'), rgb('211e1f'), rgb('151316'), rgb('262a3c'), rgb('1b1a22')


def gris(k, P, X, N, m):
    """grey twill, shiny at the seat and the knees of so much sitting"""
    f, g, h = nubes(P, (.08, .13), 5), nubes(P, (.016, .026), 9), nubes(P, (.003, .005), 12); c = GRIS * (1 + .08 * f + .06 * g + .05 * h)[:, None]; ro = np.exp(-((X[:, 1] - .50) / .06) ** 2) * suave(0, .05, X[:, 2]); as_ = np.exp(-((X[:, 1] - .84) / .10) ** 2) * suave(0, -.06, X[:, 2]); q = np.maximum(.30 * ro, .42 * as_) * (.7 + .4 * g); c = mez(c, BRILLO, q); c = mez(c, BRILLO * .8, .35 * suave(.05, .0, m['sube']) * (.5 + .5 * g)); return np.clip(c * (1 - .20 * raya(m['fuera'] - .001, .002))[:, None], 0, 1), .10 * q


def pantalon(C):
    G = calle.pantalon(C, {**E, 'corte': 'chino', 'aire': (.013, .019), 'recto': .60, 'estrecha': .075, 'largo': .012, 'tapado': .034, 'tela': dict(tela='sarga', color='45464c', arruga=.2), 'tinta': gris}); G.meta['encima'] = lambda k, P: -.005 * suave(.100, .066, G.baja(k, P)); return G      # drawn in where the waistcoat lies over it


def cuerpo(C):
    G = Prenda('taquillero_cuerpo'); H = Horma(C, llena=cae_recto(C, 1.20)); G.yb = BAJO; R = saco(C, lambda y: .009 + .007 * suave(1.45, 1.28, y), bajo=BAJO, cadera=.950, abre=.02, H=H, axila=1.284, hombro=.200)
    M = R.manga([(0, .084), (.18, .090), (.36, .082), (.50, .060), (.62, .050), (.80, .047), (.93, .044), (1, .040)], fin=.962, d=.009); R.hojas(M, 1.055); R.monta(G, 'camisa' if 'camisa' in siglo17.TELAS else 'lienzo', 'camisa' if 'camisa' in siglo17.TELAS else 'lienzo'); G.vista['cu'] = siglo19.tirilla(G, C, R.L, E['cuello'], 'camisa', inclina=.008)
    G.co = {k: {e: cKDTree(reparte(G.p[k].borde(e), 400)) for e, _ in G.p[k].b} for k in G.p}; x0 = siglo19.lineaP(R.del_); r1 = siglo17.cierre(x0, [], solapa=.016)
    def goma(G, M_): n = np.array(list(G.p))[M_['pz']]; o = np.ones((len(M_['T']), 2)); o[siglo17.banda(G, M_, .036) & np.char.startswith(n, 'manga'), 0] = .80; return o
    lejos = lambda k, P, *e: np.min([G.co[k][q].query(P)[0] for q in e if q in G.co[k]] or [np.full(len(P), 9.)], 0)
    def relieve(G, k, P):
        if k[:6] == 'cuello': return .0010 * pas(.0060 - lejos(k, P, 'a_d', 'a_e'), .0005) * 0 + .0011 * pas(np.abs(lejos(k, P, 'a_d', 'a_e') - .0190) - .0115, .0006) - .0005 * raya(lejos(k, P, 'alto') - .0040, .0008)
        h = -.0005 * raya(lejos(k, P, 'costado', 'hombro', 'sisa_a', 'sisa_b', 'copa_d', 'copa_e', 'cos_t', 'cos_d'), .0014); p = lejos(k, P, 'puno'); h += .0010 * pas(p - .036, .0006) - .0006 * raya(p - .0378, .0011) - .0004 * raya(p - .0032, .0008); u = P[:, 0]; q = p - MANGUITO[0]; w = MANGUITO[1] - p; e = np.minimum(q, w); d_ = (k[:5] == 'manga') * pas(-e, .0006); h = h * (1 - d_) + d_ * (.0016 + .0009 * raya(e - .006, .0040) + .0011 * np.cos(u / .0052 * 2 * np.pi + 2.2 * np.sin(u / .019 * 2 * np.pi)) * np.exp(-np.clip(e - .006, 0, 1) / .022) * suave(.002, .009, e)); return h + (r1(P, 1 if k[-1] == 'i' else -1) if k[:4] == 'del_' else 0)
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.07, .11), 5), nubes(P, (.016, .026), 9), nubes(P, (.003, .005), 12); c = HILO * (1 + .030 * f + .030 * g + .025 * h)[:, None]
        if k[:6] == 'cuello': b = pas(np.abs(lejos(k, P, 'a_d', 'a_e') - .0190) - .0115, .0005); c = mez(c, SUDADO, .22 * suave(.012, 0, lejos(k, P, 'alto'))); return np.clip(mez(c, SEDA, b), 0, 1), .55 * b
        p = lejos(k, P, 'puno'); c = mez(c, SUDADO, .26 * suave(.030, 0, p) * (.7 + .5 * g) + .10 * suave(.1, .9, f)); b = (k[:5] == 'manga') * pas(np.maximum(MANGUITO[0] - p, p - MANGUITO[1]), .0005); c = mez(c, SARGA * (1 + .12 * f + .08 * g)[:, None], b); return np.clip(c, 0, 1), .30 * b      # the black guards are part of the sleeve
    def lazo(G_, F, i, pre='a_'):
        q = np.asarray(dict(G.p['cuello_i'].b)['frente'], float); a = np.asarray(dict(G.p['cuello_i'].b)['a_d'], float); o = np.array(sorted(map(tuple, q), key=lambda v: np.min(np.linalg.norm(a - v, axis=1)))); l = np.linalg.norm(o - o[0], axis=1); c = np.array([np.interp(.0190, l, o[:, j]) for j in (0, 1)]); L = ad.lazo(F, i, pre + 'cuello_i', tuple(c), [tuple(c), tuple(o[0])], ala=.052, ancho=.036, cola=(.01, .01), zona=1, cae=.06, gordo=.45); return [L[0], L[1], L[-1]] + ([z for y in (1.395 - BAJO, 1.350 - BAJO) for z in ad.boton(F, i, pre + 'del_i', (x0(np.array([y]))[0] + .001, y), r=.0048, alto=.0020, zona=2, lados=(9, 6, 0), d=.0010)] if i == 0 else [])
    G.meta = dict(capas=[], color=(.72, .69, .62), dobladillo=['puno'], propio0=True, tope0=.007, cae=200, goma=goma, relieve=relieve, tinta=tinta, adornos=lazo, etapas=[dict(h=.016), dict(h=.0105), dict(h=.0072)], clase='', orden=0, telas=[tj(E['lino']), dict(tela='saten', color='151316', metal=.01, brillo=.45), dict(tela='cuero', color='d8d0be', relieve=.05, metal=.02, brillo=.4)], niveles=[(.0145, .024), (.036, .056), (.075, .115)], cortada=True, tapada=['taquillero_chaleco'], margen=lambda B: np.where(np.char.startswith(B['p'].astype(str), 'del') | np.char.startswith(B['p'].astype(str), 'esp'), .034, 9.), oculta=lambda k, P: np.full(len(P), -1.) if k[:3] in ('man', 'cue') else 1.06 - BAJO - P[:, 1]); return G


def camisa(C):
    from remata import une
    a = cuerpo(C); G = une('taquillero_camisa', [a], manda=0); m = a.meta; G.meta.update(tinta=lambda k, P, X, N: m['tinta'](k[2:], P, X, N), oculta=lambda k, P: m['oculta'](k[2:], P), adornos=m['adornos'], telas=m['telas'], niveles=m['niveles'], cortada=True, tapada=m['tapada'], margen=lambda B: np.where(np.char.startswith(B['p'].astype(str), 'a_del') | np.char.startswith(B['p'].astype(str), 'a_esp'), .034, 9.)); return G


def chaleco(C):
    """buttoned with six, open in a V; two welted pockets on each side, and two small points in front; the back of lining, with its strap"""
    G = Prenda('taquillero_chaleco'); K = {'escote': 1.335}; L, V, H = siglo19.cuerpo_ceñido(C, G, K, 'chaleco', .016, [], mangas=False, pico=.952, lado=.985, atras=.992, hombro=.150, axila=1.262); de = V['de']; x0 = siglo19.lineaP(de); cy = de.Y[de.i][:, 0]; ys = np.interp(np.linspace(.09, .95, 6), np.linspace(0, 1, len(cy)), cy[:, 1]); B_ = [(x0(y), y) for y in ys]; G.cose('del_i.centro', 'del_d.centro'); r1 = siglo17.cierre(x0, B_, solapa=.015); G.co = {k: {e: cKDTree(reparte(G.p[k].borde(e), 400)) for e, _ in G.p[k].b} for k in G.p}; yb = cy[:, 1].min()
    for q, p in V.items(): print('  ', p.informe(q))
    BO = ((yb + .100, .100, .044), (yb + .285, .090, .036)); lejos = lambda k, P, *e: np.min([G.co[k][q].query(P)[0] for q in e if q in G.co[k]] or [np.full(len(P), 9.)], 0)
    def bol(k, P): m = 1 if k[-1] == 'i' else -1; o = []; [o.append((lambda u: np.maximum(np.abs(u - c) - w, np.abs(P[:, 1] - y - .10 * (u - c)) - .0085))(P[:, 0] * m - x0(np.full(len(P), y)))) for y, c, w in BO]; return np.min(o, 0)
    def relieve(G, k, P):
        d = lejos(k, P, 'talle', 'sisa_a', 'sisa_b', 'cuello'); h = -.0005 * raya(d - .0055, .0009) - .0006 * raya(lejos(k, P, 'costado', 'hombro'), .0014)
        if k[:4] == 'del_': b = bol(k, P); return h + r1(P, 1 if k[-1] == 'i' else -1) + .0012 * pas(b, .0006) - .0007 * raya(b - .0016, .0010)
        y = P[:, 1] - np.asarray(dict(G.p[k].b)['talle'])[:, 1].min(); return h + .0013 * pas(np.abs(y - .085) - .0115, .0006) - .0005 * raya(np.abs(y - .085) - .0130, .0010)
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.08, .12), 5), nubes(P, (.016, .028), 9), nubes(P, (.003, .005), 12)
        if k[:3] == 'esp': return np.clip(FORRO * (1 + .10 * f + .06 * g)[:, None], 0, 1), .42 + 0 * f
        c = PARDO * (1 + .08 * f + .07 * g + .08 * h)[:, None]; b = bol(k, P); m = np.maximum.reduce([.42 * raya(lejos(k, P, 'talle', 'sisa_a', 'sisa_b', 'cuello') - .001, .0032), .34 * raya(b, .0024), .16 * suave(.1, .9, N[:, 1])]) * (.7 + .5 * g); c = mez(c, ROCE, m); c = mez(c, TINTA_, .60 * suave(.0085, .0045, np.hypot(P[:, 0] - (x0(np.array([BO[1][0]]))[0] + .112), (P[:, 1] - BO[1][0] - .022) * .8) + .003 * g) * (k[-1] == 'i')); return np.clip(c * (1 - .35 * raya(b - .0020, .0016))[:, None], 0, 1), 0 * f      # a spot of ink over the pocket where he keeps the pen
    def cosas(G, F, i):
        L = [q for k, p in [('del_i', b) for b in B_] for q in ad.boton(F, i, k, p, r=.0074, alto=.0030, zona=1, lados=(12, 7, 5), d=.0012 + .003 * i)]; y0, y1 = BO[0][0] + .010, B_[2][1]; t = np.linspace(0, 1, 25); xa, xb = x0(np.array([y1]))[0] + .004, x0(np.array([y0]))[0] + .070; V_ = np.c_[xa + (xb - xa) * t, y1 + (y0 - y1) * t - .034 * np.sin(np.pi * t)]; X, N = ad.base(F, 'del_i', V_)[:2]; N = N / np.linalg.norm(N, axis=1, keepdims=True); X = X + N * (.0040 + .0012 * i)
        if i < 2: L.append(gente.cordel(F, i, X, r=.0022 + .0006 * i, zona=2, lados=(6, 4, 3)))
        return L
    G.meta = dict(capas=['taquillero_pantalon', 'taquillero_cuerpo'], color=(.09, .055, .035), dobladillo=['talle', 'sisa_a', 'sisa_b', 'cuello'], propio0=True, tope0=.006, cae=140, relieve=relieve, tinta=tinta, adornos=cosas, sobre=.0030, etapas=[dict(h=.015), dict(h=.010), dict(h=.0072)], clase='fija', orden=1, telas=[tj(E['chaleco']), dict(tela='cuero', color='2c2119', relieve=.05, metal=.02, brillo=.42), dict(tela='metal', color='b08a3c')], niveles=[(.0145, .024), (.036, .056), (.075, .115)]); return G


def taquillero(C):
    from remata import une
    a = pantalon(C); G = une('taquillero', [a]); G.meta['tinta'] = lambda k, P, X, N: a.meta['tinta'](k[2:], P, X, N); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
