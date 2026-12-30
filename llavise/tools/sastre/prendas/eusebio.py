"""Eusebio, about 75, of the ward in ch08b: his good jacket put on over the pyjamas. Jacket of the 1970s, brown grey checked wool, two horn buttons, worn thin at the elbows and at the edges; pyjamas of pale blue striped flannel piped in navy, their collar lying out over the coat's, their cuffs showing.
Order of the drape: pantalon, pechera, levita, solapas. Files: eusebio_pantalon, eusebio_chaqueta (jacket, lapels and pyjama front)."""
import numpy as np, siglo17, siglo19, sastreria, calle, adornos as ad; from patron import *; from corte import suave; from siglo17 import tj
from hace import asoma, pesos_falda
from calle import pas, raya, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

LANA, CLARA, HONDA, TEJA, CELESTE, AZUL, BLANCO = rgb('453c31'), rgb('7d705d'), rgb('241f19'), rgb('7a4a30'), rgb('b3c2d4'), rgb('536b8f'), rgb('dfe3e6')
BAJO, ESC, ABRE = .822, 1.205, 1.052      # hem, where the lapels begin, where the fronts part
E = dict(n='eusebio', aparte=.0165, escote=ESC, ruedo=BAJO, abre_bajo=(ABRE, .088), corte=dict(hombro=.191, axila=1.292), entalla=.015, pano=('espiga', '453c31'), cuello=('espiga', '453c31'), lino=('sarga', 'b3c2d4'), solapa=.074, corona=.054, nuca_w=.032, muesca=.42, muesca_y=1.400, pit=1.452, tira=.022, punta=.032, abre=.026, faldon=.868, faldon_w=.080, suelta=1, sobre_camisa=.0118, apoya=.0095)
CARTERA, PECHO = (.142, .985, .074, .024), (.120, 1.262, .049, .0105)      # flap of a pocket and welt at the breast (person's left): middle x, y, half width, half height


def lista(x):
    """how much of a stripe there is at x across the flannel: a broad one, and a hair line in the middle of the ground"""
    t = x / .0170 % 1; return suave(0, .07, t) * suave(.33, .26, t), suave(.60, .645, t) * suave(.72, .675, t)


def franela(P, f):
    a, b = lista(P[:, 0]); c = CELESTE * (1 + .06 * f)[:, None]; return mez(mez(c, AZUL, .92 * a), BLANCO, .8 * b)


def pantalon(C):
    def tinta(k, P, X, N, m): f, g = nubes(P, (.05, .07), 4), nubes(P, (.012, .018), 9); c = franela(P, f); return mez(c, rgb('77756f'), np.clip(.45 * suave(.045, 0, m['sube']) * (.5 + .5 * g), 0, 1)), 0 * f
    G = calle.pantalon(C, {**E, 'corte': 'chino', 'aire': (.017, .027), 'recto': .56, 'estrecha': .05, 'largo': .022, 'tapado': .128, 'hilo': 'chaleco', 'tela': dict(tela='sarga', color='b3c2d4', arruga=.3), 'tinta': tinta}); s = G.sube
    G.meta['relieve'] = lambda G, k, P: -.0005 * raya(s(k, P) - .026, .0010) + .0004 * pas(s(k, P) - .025); a = G.meta['encima']; G.meta['encima'] = lambda k, P: a(k, P) - .007 * suave(.245, .195, G.baja(k, P)); return G


def pechera(C):
    G = sastreria.camisa(C, E)
    def mueve(k, X): X = X.copy(); X[:, 2] += (.0085 * suave(.985, .905, X[:, 1]) * suave(.085, .055, np.abs(X[:, 0])) if k[:3] == 'del' else 0); return X      # it hangs over the trousers, not under them
    G.meta['mueve'] = mueve; return G


def cuelga(G, F, C):
    """the skirt of the jacket goes with the hips, and for the most part with the thighs: a step does not come out through its hem"""
    return .82 * pesos_falda(1.02, .90)(G, F, C) + .18 * calle.fijos(1.02, .90)(G, F, C)


def levita(C):
    G = Prenda('eusebio_levita'); L, V, H = sastreria.cuerpo(C, G, E, 'levita', [(0, .083), (.12, .085), (.30, .078), (.50, .070), (.75, .061), (.92, .053), (1, .051)], fin=.945, veces=1.05); G.cose('del_i.centro', 'del_d.centro'); de = V['de']; G.x0 = x0 = siglo19.lineaP(de)
    for n, p in V.items(): print('  ', p.informe(n))
    G.sitio = lambda x, y: de.plano(H.linea([(x, y - .001, .13), (x, y + .001, .13)], E['aparte'], 2)[:1])[0]; m1 = lambda k: 1 if k[-1] == 'i' else -1; G.ya = G.sitio(0, ABRE)[1]; yb = [G.sitio(0, y)[1] for y in (1.072, 1.172)]; G.botonera = [('del_i', (x0(y) - .0 + .002, y), .0112) for y in yb]
    def caja(k, P, c, giro=0.): q = P * [m1(k), 1] - G.sitio(*c[:2]); return np.maximum(np.abs(q[:, 0]) - c[2], np.abs(q[:, 1] - giro * q[:, 0]) - c[3]), q[:, 1] - giro * q[:, 0]
    G.caja = caja; A = lambda k, es: cKDTree(np.vstack([reparte(G.p[k].borde(e), 500) for e in es if any(e == b for b, _ in G.p[k].b)])); G.pu = {k: A(k, ('puno',)) for k in G.p if k.startswith('manga')}; G.ba = {k: A(k, ('bajo', 'canto')) for k in G.p if k[:3] in ('del', 'esp')}; G.co = {k: A(k, ('costado', 'sisa_a', 'sisa_b', 'hombro')) for k in G.ba}; r1 = siglo17.cierre(x0, G.botonera and [q[1] for q in G.botonera], solapa=.019, grueso=.0017)
    def relieve(G, k, P):
        if k in G.pu: return -.0005 * raya(G.pu[k].query(P)[0] - .0075, .0010)
        h = -.0005 * raya(G.ba[k].query(P)[0] - .0070, .0010) - .0008 * raya(G.co[k].query(P)[0], .0015)
        if k[:3] == 'del':
            h += r1(P * 1., m1(k)) * suave(-.004, .006, P[:, 1] - G.ya)
            d, y = caja(k, P, CARTERA, .06); h += .0017 * pas(d, .0006) * suave(CARTERA[3] + .001, CARTERA[3] - .012, y) - .0010 * raya(d - .0012, .0012) - .0005 * raya(d + .0050, .0009) - .0014 * raya(y - CARTERA[3], .0012) * (d < .001) * 1.
            if k == 'del_i': d, y = caja(k, P, PECHO, .10); h += .0015 * pas(d, .0006) - .0011 * raya(d - .0012, .0011) - .0018 * raya(y - PECHO[3] - .0012, .0011) * (d < .002)
        return h
    def nuca(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'esp_{s}', 'cuello']] for s in 'id'])); return i, X[i], .6      # the collar holds it there
    def mueve(k, X): d = X * [1, 0, 1]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; return X + d * (.0075 * suave(.93, .85, X[:, 1]) if k[:3] in ('del', 'esp') else 0 * X[:, 1])[:, None]      # its skirt stands a little off the hips
    G.meta = dict(mueve=mueve, sujeto=[nuca], capas=['eusebio_pantalon', 'eusebio_pechera'], color=(.12, .10, .08), dobladillo=['bajo', 'puno', 'canto'], propio0=True, tope0=.007, cae=200, relieve=relieve, etapas=[dict(h=.017), dict(h=.011), dict(h=.0078)], clase='', orden=2, pesos=cuelga, telas=[tj(E['pano'])]); return G


def solapas(C): return sastreria.solapas(C, E, levita)


def cuadros(P):
    """the check of the wool, by the metre of the pattern: bands of fine lines both ways, and a thin russet line over them"""
    x, y = P[:, 0] + .012, P[:, 1]; b = lambda t: suave(.0, .06, t / .058 % 1) * suave(.52, .46, t / .058 % 1); l = lambda t: .5 + .5 * np.sin(t / .0058 * 2 * np.pi); o = lambda t: raya((t / .116 % 1 - .63) * .116, .0013); return .5 * b(x) * l(x) + .5 * b(y) * l(y) + .30 * b(x) * b(y), np.maximum(o(x), o(y))


def chaqueta(C):
    from remata import une
    a, b, c = levita(C), solapas(C), pechera(C); G = une('eusebio_chaqueta', [a, b, c], manda=0); fi = b.filo; bo = {k: cKDTree(np.vstack([reparte(c.p[k].borde(e), 300) for e in ('filo', 'punta')])) for k in ('vuelta_i', 'vuelta_d')}
    def tinta(k, P, X, N):
        f, g, h = nubes(P, (.09, .13), 5), nubes(P, (.018, .026), 9), nubes(P, (.004, .006), 12); n, q = k[0], k[2:]; b_ = 0 * f
        if n == 'c':
            z = franela(P, f)
            if q in bo: z = mez(z, rgb('2c3c5e'), pas(bo[q].query(P)[0] - .0034, .0005))      # piped
            elif q[:3] == 'del': u = P[:, 0] * (1 if q[-1] == 'i' else -1) - c.x0(P[:, 1]); z = mez(z, rgb('2c3c5e'), raya((u if q[-1] == 'i' else -u) + .0140, .0021))
            return np.clip(z, 0, 1), b_
        w, o = cuadros(P); z = LANA * (.90 + .09 * f + .06 * g + .06 * h)[:, None]; z = mez(z, CLARA, .42 * w); z = mez(z, TEJA, .55 * o); m = .16 * suave(.2, .95, N[:, 1]) * (.7 + .4 * g)
        if n == 'b':
            if q in fi: m = np.maximum(m, .28 * raya(fi[q].query(P)[0] - .001, .0030) * (.7 + .5 * g))
        elif q in a.pu: d = a.pu[q].query(P)[0]; m = np.maximum(m, .50 * raya(d - .001, .0035) * (.7 + .5 * g)); codo = (np.exp(-((X[:, 1] - C.J['L_Forearm'][1]) / .050) ** 2) * suave(.012, -.02, X[:, 2] - C.J['L_Forearm'][2])); z = mez(z, rgb('8c8172'), np.clip(.26 * codo * (.8 + .3 * g + .5 * h), 0, 1))      # the elbows, worn to the thread
        else:
            m = np.maximum(m, .38 * raya(a.ba[q].query(P)[0] - .001, .0032) * (.7 + .5 * g))
            if q[:3] == 'del':
                d, y = a.caja(q, P, CARTERA, .06); m = np.maximum(m, .34 * raya(d, .0024)); z = z * (1 - .45 * raya(d - .0026, .0016))[:, None]
                if q == 'del_i': d, y = a.caja(q, P, PECHO, .10); m = np.maximum(m, .34 * raya(d, .0022)); z = z * (1 - .50 * raya(d - .0024, .0015))[:, None]
                if q == 'del_d': u = P[:, 0] + a.x0(P[:, 1]); z = z * (1 - .5 * raya(u - .0190 - .0018, .0017) * suave(-.002, .004, P[:, 1] - a.ya))[:, None]
        return np.clip(mez(z, CLARA * 1.1, np.clip(m, 0, 1)), 0, 1), b_
    def cosas(G, F, i):
        L = [q for k, p, r in a.botonera for q in ad.boton(F, i, 'a_' + k, p, r=r, alto=.0030, zona=2, lados=(16, 9, 6), d=.0016 + .003 * i)]
        if i: return L
        for s in 'id':
            p = np.asarray(a.p[f'manga_{s}'].borde('puno'), float); e = p[np.argmin(np.abs(p[:, 0]))]; q = p[p[:, 0].argmax() if s == 'i' else p[:, 0].argmin()]; t = (p.mean(0) - q); t /= np.linalg.norm(t) + 1e-9; L += [z for j in range(3) for z in ad.boton(F, i, f'a_manga_{s}', q + t * .016 + np.array([0, .030 + .0165 * j]), r=.0070, alto=.0032, zona=2, lados=(11, 7, 0), d=.0012)]
        L += [z for y in (1.395, 1.285, .955) for z in ad.boton(F, i, 'c_del_i', c.vista['p'].plano([[.001, y, .12]])[0], r=.0060, alto=.0022, zona=3, lados=(11, 7, 0), d=.0014)]; return L
    G.meta['telas'] = [tj(E['pano']), tj(E['lino']), dict(tela='cuero', color='3a2a1c', relieve=.05, metal=.04, brillo=.33), dict(tela='cuero', color='d8dce0', relieve=.05, metal=.04, brillo=.35), dict(tela='sarga', color='9fb1c7', metal=.02, brillo=.9)]
    G.meta.update(tinta=tinta, adornos=cosas, extras=lambda G, F, i, M, X: [asoma(F, G, M, [f'a_{m}_{s}.puno'], dentro=.022, fuera=.014, hueco=.0035, zona=4, aparta=.0015) for s in 'id' for m in ('manga', 'mangab')] if i < 2 else [], niveles=[(.0145, .026), (.036, .066), (.072, .15)]); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
