"""Blanco White, who had been a priest and left: the black of that trade cut as an English frock coat of about 1830, buttoned nearly to the neck with one row of buttons covered in the same cloth, narrow collar and small lapels, long skirt; white neckcloth wound twice; black trousers. All of it gone green in the rain of England: most where the rain falls, least under the seams.
Order of the drape: pantalon, pechera, levita, solapas. Files: blanco (trousers and shirt front), blanco_abrigo (coat and its collar)."""
import numpy as np, siglo17, siglo19, sastreria, calle, adornos as ad; from patron import *; from corte import Horma, Parche, suave, cae_recto; from siglo17 import tj
from calle import pas, raya, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

NEGRO, VERDE, MUSGO, ROCE, BARRO, HILO = rgb('17181a'), rgb('29352a'), rgb('3f4a38'), rgb('5f6557'), rgb('5a5040'), rgb('e9e3d3')
CORTE = dict(pico=1.058, lado=1.074, atras=1.086, hombro=.188, axila=1.300)
E = dict(n='blanco', aparte=.0125, escote=1.372, faldon=.60, corte=CORTE, pano=('pano', '1b211c'), cuello=('pano', '1b211c'), boton=('pano', '1a1f1b'), pant=('sarga', '20241f'), lino=('lino', 'e9e3d3'), pierna=.017, solapa=.056, corona=.058, nuca_w=.044, muesca=.40, muesca_y=1.440, hueco=.010, tira=.060, pie_cuello=.036, tapado=.97)
E['cuello_de'] = lambda C, H: siglo19.busto(C, E, H, E['aparte'], **CORTE)
PUNO = .082      # height of the turned cuff


def pantalon(C):
    """siglo19.pantalon, narrower from the knee to the hem"""
    G = siglo19.pantalon(C, E); pz = G.vista; N = Prenda('blanco_pantalon')
    for p in pz.values(): p.deforma(lambda u, v, x, y: (x * (1 - .17 * suave(.52, .10, v)), y))
    siglo19.cose_piernas(N, pz, 'pantalon'); N.vista, N.meta = pz, G.meta; return N


def pechera(C): return siglo19.pechera(C, E)


def levita(C):
    G = Prenda('blanco_levita'); L, V, H = siglo19.cuerpo_ceñido(C, G, E, 'levita', E['aparte'], [(0, .079), (.12, .085), (.30, .078), (.50, .067), (.75, .056), (.90, .048), (1, .046)], **CORTE)
    HF = Horma(C, llena=cae_recto(C, .98)); la = E['faldon']; nv = 28; Fd = siglo19.faldon(HF, L['talle_d'], la, np.linspace(.09, .21, 23), .015, 22, nv, True); Fe = siglo19.faldon(HF, L['talle_e'], la + .012, np.linspace(.30, .21, 19), .015, 18, nv, True); m = (Fd[:, -1] + Fe[:, -1]) / 2; m[-1] = Fd[-1, -1]; Fd[:, -1] = Fe[:, -1] = m; k1, k2 = nv - 5, nv - 5
    fd = Parche([('bajo', Fd[0])], [('lado', Fd[:, -1])], [('alto', Fd[-1])], [('filo', Fd[:k1 + 1, 0]), ('junta', Fd[k1:, 0])], 22, nv, puntos=Fd).hilo('izq'); Q = Fe[:, ::-1]; fe = Parche([('bajo', Q[0])], [('raja', Q[:k2 + 1, -1]), ('junta', Q[k2:, -1])], [('alto', Q[-1])], [('lado', Q[:, 0])], 18, nv, puntos=Q).hilo('der'); V.update(fd=fd, fe=fe)
    for s, q in (('i', 1), ('d', -1)): fd.pieza(G, f'fdel_{s}', 'levita', q); fe.pieza(G, f'fesp_{s}', 'levita', q); G.cose(f'fdel_{s}.alto', f'del_{s}.talle'); G.cose(f'fesp_{s}.alto', f'esp_{s}.talle'); G.cose(f'fdel_{s}.lado', f'fesp_{s}.lado')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('fdel_i.junta', 'fdel_d.junta'); G.cose('fesp_i.junta', 'fesp_d.junta')
    for n, p in V.items(): print('  ', p.informe(n))
    de = V['de']; G.x0 = x0 = siglo19.lineaP(de); G.xf = xf = siglo19.lineaP(fd); cy = de.Y[de.i][:, 0, 1]; ys = np.linspace(cy.min() + .012, cy.max() - .014, 7); G.botonera = [('del_i', (x0(y) + .001, y), .0088) for y in ys]; m1 = lambda k: 1 if k[-1] == 'i' else -1; r1 = siglo17.cierre(x0, [q[1] for q in G.botonera], solapa=.017); r2 = siglo17.cierre(xf, [], solapa=.017); A = lambda k, es: cKDTree(np.vstack([reparte(G.p[k].borde(e), 500) for e in es if any(e == b for b, _ in G.p[k].b)] or [[[9., 9.]]]))
    G.libre = {k: A(k, ('bajo', 'filo', 'raja')) for k in G.p if k[:4] in ('fdel', 'fesp')}; G.junto = {k: A(k, ('costado', 'sisa_a', 'sisa_b', 'hombro', 'talle', 'alto', 'lado', 'cos_t', 'cos_d', 'copa_d', 'copa_e')) for k in G.p}; G.pu = {k: A(k, ('puno',)) for k in G.p if k.startswith('manga')}; yj = float(fd.Y[fd.i][k1, 0, 1])
    def relieve(G, k, P):
        h = -.0009 * raya(G.junto[k].query(P)[0], .0014)
        if k in G.pu: d = G.pu[k].query(P)[0]; return h - .0005 * raya(d - .0055, .0009) + .0013 * pas(d - PUNO, .0006) - .0010 * raya(d - PUNO - .0013, .0012) - .0005 * raya(d - PUNO + .0050, .0008)
        if k in G.libre: h = h - .0005 * raya(G.libre[k].query(P)[0] - .0060, .0009) + (r2(P, m1(k)) * suave(-.004, .006, P[:, 1] - yj) if k[:4] == 'fdel' else 0)
        if k[:4] == 'del_': h = h + r1(P, m1(k))
        return h
    es = V['es'].Y[V['es'].i]; G.traseros = [(f'esp_{s}', (m * (es[0, -1, 0] - .034), es[0, -1, 1] + .012), .0100) for s, m in (('i', 1), ('d', -1))]
    G.meta = dict(capas=['blanco_pantalon', 'blanco_pechera'], color=(.05, .06, .05), dobladillo=['bajo', 'filo', 'raja', 'puno'], propio0=True, tope0=.007, cae=220, relieve=relieve, etapas=[dict(h=.018), dict(h=.0115), dict(h=.0080)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.02, .86, .93, .78, fdel=.88, fesp=.60), suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'f'), suave(1.05, .74, B['X'][:, 1]), 0), telas=[tj(E['pano']), tj(E['boton'])], niveles=[(.017, .024), (.042, .060), (.088, .115)]); return G


def solapas(C): return sastreria.solapas(C, E, levita)


def lluvia(P, X, N, junto):
    """the black of the cloth, and how far the rain has turned it"""
    f, g, h = nubes(P, (.07, .13), 5), nubes(P, (.014, .050), 9), nubes(P, (.004, .006), 12); v = np.clip(.42 + .26 * f + .16 * g + .34 * suave(.05, .80, N[:, 1]) - .10 * suave(1.0, .6, X[:, 1]), 0, 1); v = v * (.35 + .65 * suave(.001, .012, junto)); c = mez(NEGRO * np.ones((len(P), 1)), VERDE, v); c = mez(c, MUSGO, .55 * suave(.62, .95, v)); return c * (1 + .06 * h)[:, None], f, g, h


def barro(c, X, f, g, y0, alto):
    """the mud of the road, dried and brushed off as well as one can"""
    s = np.clip(suave(y0 + alto, y0, X[:, 1] + .03 * f) * (.55 + .45 * g), 0, 1); return mez(c, BARRO, .42 * s)


def blanco(C):
    from remata import une
    a, b = pantalon(C), pechera(C); G = une('blanco', [a, b]); co = {k: cKDTree(np.vstack([reparte(a.p[k].borde(e), 300) for e in ('fuera', 'entre')])) for k in a.p}
    def tinta(k, P, X, N):
        if k[0] == 'b': f = nubes(P, (.05, .07), 5); return np.clip(mez(HILO * np.ones((len(P), 1)), rgb('b9ab8a'), np.clip(.14 + .16 * f, 0, 1)), 0, 1), 0 * f
        c, f, g, h = lluvia(P, X, N, co[k[2:]].query(P)[0]); ro = np.exp(-((X[:, 1] - .50) / .06) ** 2) * suave(0, .05, X[:, 2]); return np.clip(barro(mez(c, ROCE, .22 * ro * (.7 + .5 * g)), X, f, g, .07, .16), 0, 1), 0 * f
    import os, sys; o = G.meta.get('oculta'); z = np.load((sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']) + '/blanco.npz'); ns = [str(n) for n in z['piezas']]
    def oculta(k, P):      # of the shirt front only what the opening of the coat shows, and two fingers more: with few triangles the rest came through the breast of the coat
        if not k.startswith('b_del'): return o(k, P) if o else np.full(len(P), -1.)
        t = z['pz'] == ns.index(k); v, x = z['TV'][t].ravel(), z['T'][t].ravel(); d, j = cKDTree(z['V'][v]).query(P, 1); X = z['X'][x[j]]; y = X[:, 1]; return np.maximum(np.abs(X[:, 0]) - .020 - .075 * np.clip((y - E['escote']) / .128, 0, 1.6), E['escote'] - .022 - y)
    G.meta.update(tinta=tinta, oculta=oculta); return G


def abrigo(C):
    from remata import une
    a, b = levita(C), solapas(C); G = une('blanco_abrigo', [a, b], manda=0); fi = b.filo; J = C.J['L_Forearm']
    def tinta(k, P, X, N):
        n, q = k[0], k[2:]; junto = a.junto[q].query(P)[0] if n == 'a' else np.full(len(P), .05); c, f, g, h = lluvia(P, X, N, junto); m = 0 * f
        if n == 'b': m = .42 * raya(fi[q].query(P)[0] - .001, .0030) * (.7 + .5 * g) if q in fi else m
        elif q in a.pu:
            d = a.pu[q].query(P)[0]; m = np.maximum(.50 * raya(d - .001, .0034), .30 * raya(d - PUNO + .001, .0026)) * (.7 + .5 * g); c = c * (1 - .45 * raya(d - PUNO - .0020, .0016))[:, None]; codo = np.exp(-((X[:, 1] - J[1]) / .055) ** 2) * suave(.012, -.02, X[:, 2] - J[2]); m = np.maximum(m, .22 * codo * (.7 + .4 * h))
        else:
            if q in a.libre: m = .44 * raya(a.libre[q].query(P)[0] - .001, .0032) * (.7 + .5 * g); c = barro(c, X, f, g, 1.07 - E['faldon'], .17)
            x0, sg = (a.xf if q[:4] == 'fdel' else a.x0), (1 if q[-1] == 'i' else -1)
            if q[:4] == 'del_': u = P[:, 0] * sg - x0(P[:, 1]); m = np.maximum(m, (.36 * raya(u + .0160, .0024) if sg < 0 else 0 * u) * (.7 + .5 * g))
        return np.clip(mez(c, ROCE, np.clip(m, 0, 1)), 0, 1), 0 * f
    def cosas(G, F, i): return [q for k, p, r in a.botonera + a.traseros for q in ad.boton(F, i, 'a_' + k, p, r=r, alto=.0048, zona=1, lados=(12, 8, 5), d=.0014 + .003 * i)]
    G.meta['telas'] = [tj(E['pano']), dict(tela='pano', color='20271f', metal=.02, brillo=.82)]; G.meta.update(tinta=tinta, adornos=cosas); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
