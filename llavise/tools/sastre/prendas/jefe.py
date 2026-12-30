"""The stationmaster of ch10c, in the uniform of a railway of about 1860: a frock coat of dark blue cloth closed to the neck with one row of domed brass buttons, its front edge piped in red, a standing collar with gold braid and a finger of the shirt's white over it, two gold braids on each cuff, the skirt to above the knee with two buttons behind; trousers of the same cloth with a red piping down the side. The cap, the flag and the rag are of the chapter.
Order of the drape: pantalon, levita. Files: jefe (trousers), jefe_abrigo (coat)."""
import numpy as np, siglo17, siglo19, calle, adornos as ad; from patron import *; from corte import Horma, Parche, suave, cae_recto; from siglo17 import tj
from calle import pas, raya, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

AZUL, ROCE, HOLLIN, ORO, VIVO, HILO = rgb('1d2639'), rgb('56617a'), rgb('14151a'), rgb('b98d3a'), rgb('8e1f1c'), rgb('e6e0d1')
CORTE = dict(pico=1.046, lado=1.060, atras=1.072, hombro=.184, axila=1.296)
E = dict(n='jefe', aparte=.0125, escote=1.487, faldon=.47, pano=('pano', '1d2639'), boton=('pano', '1d2639'), cuello=.047)
GALON = ((.058, .0060), (.080, .0060))      # braids of the cuff: how far up from the hem of the sleeve, half width
VI = .0016       # half width of the red piping


def azul(P, N, junto):
    f, g, h = nubes(P, (.08, .13), 5), nubes(P, (.016, .028), 9), nubes(P, (.003, .005), 12); c = AZUL * (1 + .08 * f + .06 * g + .06 * h)[:, None]; return mez(c, ROCE, (.10 * suave(.1, .9, N[:, 1]) + .22 * raya(junto - .001, .0028)) * (.7 + .5 * g)), f, g, h


def tela_pant(k, P, X, N, m):
    c, f, g, h = azul(P, N, np.full(len(P), .05)); ro = np.exp(-((X[:, 1] - .50) / .06) ** 2) * suave(0, .05, X[:, 2]); c = mez(c, ROCE, .22 * ro * (.7 + .5 * g)); c = mez(c, HOLLIN, .45 * suave(.10, .0, m['sube']) * (.5 + .5 * g)); z = pas(m['fuera'] - VI, .0004); return np.clip(mez(c, VIVO, z), 0, 1), 0 * f


def pantalon(C):
    G = calle.pantalon(C, {**E, 'corte': 'chino', 'aire': (.013, .019), 'recto': .60, 'estrecha': .07, 'largo': .012, 'tapado': .090, 'tela': dict(tela='sarga', color='1d2639', arruga=.2), 'tinta': tela_pant}); G.meta['encima'] = lambda k, P: -.006 * suave(.150, .110, G.baja(k, P)); return G


def levita(C):
    G = Prenda('jefe_levita'); L, V, H = siglo19.cuerpo_ceñido(C, G, E, 'levita', E['aparte'], [(0, .080), (.12, .084), (.30, .076), (.50, .066), (.75, .056), (.90, .049), (1, .047)], **CORTE)
    HF = Horma(C, llena=cae_recto(C, .98)); la = E['faldon']; nv = 24; Fd = siglo19.faldon(HF, L['talle_d'], la, np.linspace(.08, .17, 23), .015, 22, nv, True); Fe = siglo19.faldon(HF, L['talle_e'], la + .012, np.linspace(.26, .17, 19), .015, 18, nv, True); m = (Fd[:, -1] + Fe[:, -1]) / 2; m[-1] = Fd[-1, -1]; Fd[:, -1] = Fe[:, -1] = m; k1 = k2 = nv - 4
    fd = Parche([('bajo', Fd[0])], [('lado', Fd[:, -1])], [('alto', Fd[-1])], [('filo', Fd[:k1 + 1, 0]), ('junta', Fd[k1:, 0])], 22, nv, puntos=Fd).hilo('izq'); Q = Fe[:, ::-1]; fe = Parche([('bajo', Q[0])], [('raja', Q[:k2 + 1, -1]), ('junta', Q[k2:, -1])], [('alto', Q[-1])], [('lado', Q[:, 0])], 18, nv, puntos=Q).hilo('der'); V.update(fd=fd, fe=fe)
    for s, q in (('i', 1), ('d', -1)): fd.pieza(G, f'fdel_{s}', 'levita', q); fe.pieza(G, f'fesp_{s}', 'levita', q); G.cose(f'fdel_{s}.alto', f'del_{s}.talle'); G.cose(f'fesp_{s}.alto', f'esp_{s}.talle'); G.cose(f'fdel_{s}.lado', f'fesp_{s}.lado')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('fdel_i.junta', 'fdel_d.junta'); G.cose('fesp_i.junta', 'fesp_d.junta'); V['cu'] = siglo19.tirilla(G, C, L, E['cuello'], 'cuello', inclina=.009)
    for n, p in V.items(): print('  ', p.informe(n))
    de = V['de']; G.x0 = x0 = siglo19.lineaP(de); G.xf = xf = siglo19.lineaP(fd); cy = de.Y[de.i][:, 0, 1]; ys = np.linspace(cy.min() + .014, cy.max() - .022, 8); G.botonera = [('del_i', (x0(y) + .001, y), .0092) for y in ys]; m1 = lambda k: 1 if k[-1] == 'i' else -1; SO = .019; r1 = siglo17.cierre(x0, [q[1] for q in G.botonera], solapa=SO); r2 = siglo17.cierre(xf, [], solapa=SO); A = lambda k, es: cKDTree(np.vstack([reparte(G.p[k].borde(e), 500) for e in es if any(e == b for b, _ in G.p[k].b)] or [[[9., 9.]]]))
    G.libre = {k: A(k, ('bajo', 'filo', 'raja')) for k in G.p if k[:4] in ('fdel', 'fesp')}; G.junto = {k: A(k, ('costado', 'sisa_a', 'sisa_b', 'hombro', 'talle', 'lado', 'cos_t', 'cos_d', 'copa_d', 'copa_e') + (('alto',) if k[0] == 'f' else ())) for k in G.p}; G.pu = {k: A(k, ('puno',)) for k in G.p if k.startswith('manga')}; G.cu = {k: (A(k, ('a_d', 'a_e')), A(k, ('alto',)), A(k, ('frente',))) for k in G.p if k[:6] == 'cuello'}; yj = float(fd.Y[fd.i][k1, 0, 1]); G.x_ = lambda k, P: (P[:, 0] * m1(k) - (xf if k[0] == 'f' else x0)(P[:, 1])) * m1(k) + SO      # 0 on the edge of the left front, that lies over the right one
    def relieve(G, k, P):
        if k in G.cu: a, b, c = [t.query(P)[0] for t in G.cu[k]]; return .0011 * pas(np.abs(b - .0145) - .0055, .0005) - .0014 * pas(b - .0050, .0006) * pas(.0075 - b, .0006) - .0007 * raya(c, .0012)
        h = -.0009 * raya(G.junto[k].query(P)[0], .0014)
        if k in G.pu:
            d = G.pu[k].query(P)[0]; h -= .0005 * raya(d - .0055, .0009)
            for y, w in GALON: e = np.abs(d - y) - w; h += .0011 * pas(e, .0005) - .0006 * raya(e - .0009, .0008)
            return h
        if k in G.libre: h = h - .0005 * raya(G.libre[k].query(P)[0] - .0060, .0009) + (r2(P, m1(k)) * suave(-.004, .006, P[:, 1] - yj) if k[:4] == 'fdel' else 0)
        if k[:4] == 'del_': h = h + r1(P, m1(k)) + .0008 * raya(G.x_(k, P), VI)
        return h
    es = V['es'].Y[V['es'].i]; G.traseros = [(f'esp_{s}', (m * (es[0, -1, 0] - .034), es[0, -1, 1] + .012), .0098) for s, m in (('i', 1), ('d', -1))]
    trenza = lambda s, t: .74 + .26 * np.sin((s + np.abs(t) * .8) / .0036 * 2 * np.pi)
    def tinta(k, P, X, N):
        c, f, g, h = azul(P, N, G.junto[k].query(P)[0]); z = 0 * f
        if k in G.cu:
            a, b, q = [t.query(P)[0] for t in G.cu[k]]; o = pas(np.abs(b - .0145) - .0055, .0004); c = mez(c, ORO * trenza(P[:, 0], b - .0145)[:, None], o); w = pas(b - .0056, .0005); return np.clip(mez(c, HILO * (1 - .30 * raya(b - .0058, .0012))[:, None], w), 0, 1), .7 * o
        if k in G.pu:
            d = G.pu[k].query(P)[0]; c = mez(c, ROCE, .40 * raya(d - .001, .0030) * (.7 + .5 * g))
            for y, w in GALON: o = pas(np.abs(d - y) - w, .0004); c = mez(c, ORO * trenza(P[:, 0], d - y)[:, None], o); z = np.maximum(z, .7 * o)
            return np.clip(c, 0, 1), z
        if k in G.libre: c = mez(c, ROCE, .36 * raya(G.libre[k].query(P)[0] - .001, .0030) * (.7 + .5 * g)); y0 = X[:, 1].min(); c = mez(c, HOLLIN, .35 * suave(y0 + .16, y0, X[:, 1] + .03 * f) * (.5 + .5 * g))
        if k[:4] in ('del_', 'fdel'):
            v = pas(np.abs(G.x_(k, P)) - VI, .0003) * (suave(-.004, .002, P[:, 1] - yj) if k[0] == 'f' else 1); v = np.maximum(v, pas(G.libre[k].query(P)[0] - 2 * VI, .0003) * (P[:, 1] < yj) * (np.abs(P[:, 0] - m1(k) * xf(P[:, 1])) < .012)) if k == 'fdel_i' else v; c = c * (1 - .45 * raya(G.x_(k, P) + 2.2 * VI, .0016))[:, None]; c = mez(c, VIVO, v)
        return np.clip(c, 0, 1), z
    G.meta = dict(capas=['jefe_pantalon'], color=(.03, .04, .07), dobladillo=['bajo', 'filo', 'raja', 'puno'], propio0=True, tope0=.007, cae=220, relieve=relieve, tinta=tinta, etapas=[dict(h=.018), dict(h=.0115), dict(h=.0080)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.01, .85, .93, .78, fdel=.88, fesp=.60), suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'f'), suave(1.04, .74, B['X'][:, 1]), 0), telas=[tj(E['pano']), dict(tela='cuero', color='c79a4a', relieve=.05, metal=.9, brillo=.34)], niveles=[(.017, .024), (.042, .060), (.088, .115)]); return G


def jefe(C):
    from remata import une
    a = pantalon(C); G = une('jefe', [a]); G.meta['tinta'] = lambda k, P, X, N: a.meta['tinta'](k[2:], P, X, N); return G


def abrigo(C):
    from remata import une
    a = levita(C); G = une('jefe_abrigo', [a], manda=0); G.meta.update(tinta=lambda k, P, X, N: a.meta['tinta'](k[2:], P, X, N), adornos=lambda G, F, i: [q for k, p, r in a.botonera + a.traseros for q in ad.boton(F, i, 'a_' + k, p, r=r, alto=.0052, zona=1, lados=(14, 8, 5), d=.0012 + .003 * i)], telas=a.meta['telas']); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
