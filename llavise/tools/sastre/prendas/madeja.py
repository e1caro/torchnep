"""Madeja, of Almohad Isbiliya, about 1200, patched with what has dropped from Above since. Four layers, each a garment of its own:
camisa: the sweatshirt of a volunteer of 1992, a size too big, washed until it is grey; its print is laid on by the game (estampa).
pantalon: wide drawers of raw linen, drawn in at waist and ankle.
tunica: a long aljuba of indigo wool, open in front. Straight front and back; from the waist down wedges at the sides and behind, so much cloth that the sash catches it in pleats and they fall as folds to the hem. Wide sleeves that hang. Lined with madder red. A braid along every edge, bands of Kufic letters in worn gold silk at the hem and on the upper arm, as the tiraz workshops did ("al-yumn", good fortune, over and over), and four patches: awning, denim, a flounce with dots, a blanket.
lazo: a long sash of madder wool, three turns laid in pleats, tied at her left hip with a bow, two ends with a fringe."""
import numpy as np, siglo17, tinte
from scipy.spatial import cKDTree
from saco import *
from siglo17 import tj, TELAS
from tinte import rgb, nubes, ruido, galon, bordado, remiendo, esquinas, orilla
from tinte import encima as sobre_

TELAS['aljuba'] = dict(peso=.40, ku=1300, kv=1500, ks=150, b=(4.2e-5, 6.0e-5), mu=.5, g=.0018)     # worsted wool, soft from years of wear, and heavy
TELAS['felpa'] = dict(peso=.30, ku=700, kv=800, ks=220, b=(4.5e-5, 4.5e-5), mu=.5, g=.0018)     # sweatshirt
TELAS['zaragüelles'] = dict(peso=.24, ku=1000, kv=1300, ks=110, b=(3.6e-5, 7.0e-5), mu=.45, g=.0014)     # raw linen, heavy and soft: few long folds
TELAS['ceñidor'] = dict(peso=.22, ku=900, kv=1100, ks=60, b=(1.3e-5, 2.2e-5), mu=.55, g=.0014)     # loosely woven wool of the sash
CINTURA, RAJA = 1.045, .50     # heights of the sash and of the top of the slits


def a_mujer(P):
    """from the places of the man that talle() is written for to those of the woman's body"""
    P = np.array(P, float); y = P[..., 1]; al = [0, .80, .895, 1.05, 1.12, 1.305, 1.43, 1.47, 1.521, 1.56]; P[..., 0] *= np.interp(y, [.9, 1.1, 1.3, 1.45, 1.55], [.98, .90, .84, .82, .84]); P[..., 2] += np.interp(y, [.95, 1.2, 1.45], [0, -.020, -.040]); P[..., 1] = np.interp(y, al, [0, .82, .923, 1.06, 1.13, 1.255, 1.372, 1.412, 1.455, 1.490]); return P


def cose_letras(borde, h0, uni, margen=.03, dos=True):
    """outlines of a band of lettering along an edge of the pattern: borde, points from left to right as seen from outside; h0: how far above it the band begins; uni: size of the unit, metres"""
    b = np.asarray(borde, float); b = pasos(b, 60); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(b, axis=0), axis=1))]; t = np.gradient(b, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; n *= np.sign(n[:, 1].mean())
    en = lambda s, h: np.stack([np.interp(s, l, b[:, i]) + np.interp(s, l, n[:, i]) * h for i in (0, 1)], -1); caja = lambda s0, h_0, s1, h1: en(np.array([s0, s1, s1, s0]), np.array([h_0, h_0, h1, h1]))
    # al-yumn from right to left: alif; lam, ya and mim on one line; the nun goes below it and turns up. x to the right, in units
    A = [(13, 0, 14, 7), (11, 0, 12, 7), (1.9, 0, 12, 1), (8.6, 1, 9.6, 3.2), (4.6, 1, 5.5, 3.2), (6.6, 1, 7.5, 3.2), (4.6, 2.5, 7.5, 3.4), (1.9, 0, 2.9, 3.0), (1.9, -2.2, 2.9, 0), (-.8, -2.2, 2.9, -1.3), (-.8, -2.2, .1, .2)]; largo_, paso = 14.8, 18.4
    o = []; L_ = l[-1]; k = max(1, int((L_ - 2 * margen + (paso - largo_) * uni) / (paso * uni))); p = L_ / 2 - (k * paso - (paso - largo_)) / 2 * uni + .8 * uni; base = h0 + 3.6 * uni
    for i in range(k):
        x = p + i * paso * uni; o += [caja(x + a * uni, base + b_ * uni, x + c * uni, base + d * uni) for a, b_, c, d in A]
        if i < k - 1: x += (14 + paso - .8) / 2 * uni; r = 1.05 * uni; h = base + 3.2 * uni; o.append(en(np.array([x, x + r, x, x - r]), np.array([h - r, h, h + r, h])))
    s = np.linspace(0, L_, max(3, int(L_ / .035))); fr = lambda h1, h2: np.vstack([en(s, h1), en(s[::-1], h2)]); o.append(fr(h0, h0 + .8 * uni))
    if dos: o.append(fr(base + 8.2 * uni, base + 9.0 * uni))
    return o


def bajo_tunica(margen, n='madeja_c_tunica', cuello=.030):
    """for `oculta`: what lies under the robe and further than margen from its edges never shows and could only come through"""
    f = []
    def g(X):
        if not f: from remata import bajo; f.append(bajo(n, margen, .16, cuello=(1.40, cuello)))
        return f[0](X)
    return g


def filo_(y): return np.interp(y, [.10, .95, 1.045, 1.18, 1.30, 1.38, 1.475], [.092, .082, .080, .094, .097, .088, .060])     # how far from the middle each front edge is


def c_tunica(C):
    G = Prenda('madeja_c_tunica'); H = Horma(C); R = saco(C, lambda y: .021 + .010 * suave(1.40, 1.22, y) - .004 * suave(1.12, 1.05, y), bajo=.185, cadera=CINTURA, nu=42, H=H, frente=filo_, cae=pliegues(H, borde=filo_, medio=.12), axila=1.262, hombro=.215, a=a_mujer)
    M = R.manga([(0, .086), (.2, .092), (.5, .100), (.8, .110), (1, .115)], fin=.915, d=.013); R.hojas(M, 1.07)
    for p in (R.del_, R.esp): p.deforma(lambda u, v, x, y: (x, y + .022 * suave(-.06, .06, y - y0_(p))))     # a little length to spare over the sash
    R.del_.deforma(lambda u, v, x, y: (x + .17 * np.maximum(y0_(R.del_) - y, 0), y))     # below the sash the front edge is cut away towards the side: cut straight, the two fronts swing in and cross at the hem
    for p, q in ((R.del_, 'der'), (R.esp, 'izq')): # slits at the sides from the hem to the knee
        (nm, m), *z = p.b[q]; assert nm == 'costado'; k0 = int(round((RAJA - .185) / (CINTURA - .185) * (p.nv - 30))); p.b[q] = [('raja', k0), (nm, m - k0)] + z
    R.monta(G, 'aljuba', 'aljuba', delante='abierto'); J = C.J
    for l in 'id': p = G.p[f'del_{l}']; p.b = [('filo' if n == 'centro' else n, q) for n, q in p.b]
    for n in ('del_i', 'esp_i', 'del_d', 'esp_d'): # the two halves of her do not hang the same; at the slits the front goes in behind the back, so that the two never cross
        ra = np.array(dict(G.p[n].b)['raja']); ra = G.p[n].pone(np.array([ra[0] + (ra[-1] - ra[0]) * t for t in np.linspace(0, 1, 60)]))
        def pone(P, f=G.p[n].pone, n=n, ra=ra):
            X = f(P); a = np.arctan2(X[:, 0], X[:, 2]); r = X * [1, 0, 1]; r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-6); o = .012 * np.sin(5.3 * a + .8) * suave(1.0, .45, X[:, 1]) * suave(.05, .25, np.abs(a)) * suave(.05, .25, np.pi - np.abs(a)) if n[-1] == 'd' else 0
            d = cKDTree(ra).query(X)[0]; return X + r * (o + (-.014 if n[0] == 'd' else .014) * np.exp(-(d / .07) ** 2) * suave(RAJA + .02, RAJA - .10, X[:, 1]))[:, None]
        G.p[n].pone = pone
    def borde(p, e): b = dict((n, np.array(q)) for n, q in G.p[p].b)[e]; return b if b[0, 0] < b[-1, 0] else b[::-1]
    dib = {k: dict(galon=[np.asarray(q, float).tolist() for n, q in p.b if n in ('filo', 'cuello', 'bajo', 'raja')], letras=[]) for k, p in G.p.items()}
    for l in 'id':
        for p in ('del', 'esp'): dib[f'{p}_{l}']['letras'] += [np.asarray(q).tolist() for q in cose_letras(borde(f'{p}_{l}', 'bajo'), .021, .0058, .016)]
        k = f'manga_{l}'; b = borde(k, 'puno'); y = b[:, 1].mean() + .335; lados = [np.array(e) for n, e in G.p[k].b if n.startswith('cos')]; x = sorted(np.interp(y, *(e[np.argsort(e[:, 1])].T[::-1])) for e in lados); dib[k]['letras'] += [np.asarray(q).tolist() for q in cose_letras([[x[0], y], [x[1], y]], 0, .0038, .010)]
        for k in (f'manga_{l}', f'mangab_{l}'): dib[k]['puno'] = borde(k, 'puno').tolist()
    # four scraps of what falls from Above
    def pon(k, pat, X3, tipo, w, h, giro, sem, tl): m = 1 if k.endswith('_i') else -1; c = pat.plano([np.asarray(X3, float) * [m, 1, 1]])[0] * [m, 1]; P = esquinas(c, w, h, giro, .09, sem); dib[k]['remiendos'] = dib[k].get('remiendos', []) + [dict(P=P, tipo=tipo, giro=giro)]; G.parches.append((k, P, tl))
    G.parches = []; codo = J['R_Forearm']
    pon('del_i', R.del_, (.165, .560, .20), 'toldo', .125, .150, .14, 1, 2); pon('del_d', R.del_, (-.155, .345, .22), 'lunares', .105, .092, -.22, 2, 4); pon('esp_d', R.esp, (-.150, .620, -.20), 'manta', .120, .105, .10, 3, 0); pon('manga_d', R.so, (codo[0], codo[1] + .05, codo[2] - .055), 'vaquero', .100, .125, .08, 4, 3)
    G.llaves = []; g = np.random.default_rng(12)     # the keys that weigh on her hem, sewn on one by one
    for k, us in (('del_i', (.10, .22, .50, .86)), ('esp_i', (.14, .40, .52, .82)), ('esp_d', (.12, .46, .60, .90)), ('del_d', (.16, .44, .56, .84))):
        b = borde(k, 'bajo'); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(b, axis=0), axis=1))]; c = np.mean([q for _, e in G.p[k].b for q in e], 0)
        for u in us: P = np.array([np.interp(u * L[-1], L, b[:, i]) for i in (0, 1)]); G.llaves.append((k, (P + (c - P) / np.linalg.norm(c - P) * .005).tolist(), float(g.choice([.85, 1.05, 1.3])), int(g.choice([5, 5, 6])), float(g.uniform(-.7, .7))))
    def goma(G, M): c = M['X'][M['T']].mean(1); y = c[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); z = ~np.char.startswith(n, 'manga') & (np.abs(y - CINTURA) < .030); o[z, 0] = np.where(c[z, 2] < 0, 1 - .27 * suave(.025, .065, np.abs(c[z, 0])), .76); return o   # the sash; in the middle of the back the cloth is not gathered: gathered there, it rolls over itself all the way down
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'del_{l}', 'filo']] for l in 'id'])); i = i[np.abs(X[i, 1] - CINTURA) < .035]; return i, X[i], .5     # the sash holds the two fronts where they are
    def pesos(G, F, C): # panels with the leg of their side; what hangs of a sleeve goes in with the arm only as far as there is room
        from hace import primero; from bloques import axila
        W = siglo17.pesos_abierto(1.00, .86, 1.00, .84, **{'del': .92, 'esp': .35})(G, F, C); n = np.array([str(x) for x in F.nom])[np.array([F.pz[t] for t in primero(F)])]; return axila(W, F.X, C, np.char.find(n, 'manga') >= 0)
    def suelto(B, C): # skirt from the sash down; of the sleeve, what hangs under the arm
        X = B['X']; p = B['p'].astype(str); o = suave(1.005, .80, X[:, 1]); m = np.char.find(p, 'manga') >= 0; o[m] = 0
        for s in 'LR': a, b = J[f'{s}_Forearm'], J[f'{s}_Hand']; z = m & (X[:, 0] * a[0] > 0); d = b - a; t = ((X[z] - a) @ d) / (d @ d); h = a[1] + t * d[1] - X[z, 1]; o[z] = .65 * suave(-.35, .45, t) * suave(.012, .115, h)
        return o
    def mueve(k, X): # what hangs of the bell under the forearm is taken up by half: with the arm down it reached through the skirt to the open front
        if not k.startswith('manga'): return X
        a, b = (J[f"{'L' if X[:, 0].mean() * J['L_Hand'][0] > 0 else 'R'}_{n}"] for n in ('Forearm', 'Hand')); d = b - a; t = ((X - a) @ d) / (d @ d); h = a[1] + t * d[1] - X[:, 1]; return X + np.array([0, 1., 0]) * (.5 * np.maximum(h - .055, 0) * suave(.05, .55, t))[:, None]
    G.meta = dict(mueve=mueve, capas=['madeja_c_pantalon', 'madeja_c_camisa'], color=(.05, .07, .20), dobladillo=['bajo', 'puno', 'filo', 'cuello', 'raja'], sujeto=[sujeto], propio0=True, tope0=.008, cae=300, rigor=14., goma=goma, sobre=.0035, relieve=lambda G, k, P: dibuja(k, dib.get(k, {}), P)[2], etapas=[dict(h=.018), dict(h=.012), dict(h=.0075)], clase='falda', orden=2, pesos=pesos, suelto=suelto,
        tinte='madeja.tinte_tunica', dibujo=dict(dib, _codos=[J['L_Forearm'].tolist(), J['R_Forearm'].tolist()]), mas=dict(forro=1, peso=3, choques=[[f'Bip01 {l} Thigh', J[f'{l}_Thigh'].tolist(), J[f'{l}_Calf'].tolist(), .110] for l in 'LR'] + [[f'Bip01 {l} Calf', J[f'{l}_Calf'].tolist(), J[f'{l}_Foot'].tolist(), .094] for l in 'LR']), telas=[tj(('lana', '20232c')), tj(('lana', '561f1c')), tj(('lona', '6d7a5c')), tj(('vaquero', '5b7391')), tj(('lona', '8c2a26')), dict(tela='pano', color='a07c40', metal=.7, brillo=.42), dict(tela='pano', color='4a4845', metal=.7, brillo=.55)], niveles=[(.0180, .028), (.042, .062), (.085, .120)]); G.dib = dib; return G


def y0_(p):
    """height on the flat pattern of the place that goes under the sash"""
    if not hasattr(p, 'y0'): p.y0 = float(p.Y[np.abs(p.P.reshape(-1, 3)[:, 1] - CINTURA).argmin(), 1])
    return p.y0


def dibuja(k, d, P):
    """what is sewn on the robe at these places of piece k: mask, colour, relief, and how much of it is gold"""
    c = []; cero = np.zeros(len(P)); oro = cero
    if 'puno' in d: # the cuff turned back: the lining shows, with a braid at its edge
        q, t = orilla(d['puno'], P, .09); m = suave(.0555, .0545, q); n = nubes(P, (.05, .03), 41); c.append((m, rgb('6f2721') * (1 + .20 * n)[:, None], .0016 * m)); g, co, h = galon([], P); u = (q - .045) / .010; g = suave(-.05, .05, u) * suave(1.05, .95, u); s = np.sin((t + np.abs(u - .5) * .014) / .0085 * 2 * np.pi); c.append((g, np.where((s > .1)[:, None], tinte.GRANZA * .75, tinte.OCRE), g * (.0009 + .0002 * s)))
    for i, r in enumerate(d.get('remiendos', [])): c.append(remiendo((k, i), r, P))
    if d.get('letras'): m, co, h = bordado((k, 'letras'), [np.asarray(q) for q in d['letras']], P); c.append((m, co, h)); oro = m
    if d.get('galon'): c.append(galon(d['galon'], P))
    return (*(sobre_(c) if c else (cero, np.zeros((len(P), 3)), cero)), oro)


def tinte_tunica(k, d, D, P, X, N, ao):
    """indigo that has been dyed often and worn long: nearly navy in the folds, faded where it is rubbed (shoulders, elbows, edges, the crests of the folds) and at the hem"""
    osc, med, cla = rgb('0f1116'), rgb('20232c'), rgb('4d5157'); n = nubes(P, (.10, .16), 1); v = ruido(P, (.007, .30), 5); g = nubes(P, (.018, .022), 9)
    f = .55 * suave(1.34, 1.44, X[:, 1]) * suave(.10, .75, N[:, 1]); f = f + .45 * suave(.50, .12, X[:, 1]) + .55 * max_(X, D['_codos'])
    for q in d.get('galon', []): e, _ = orilla(q, P, .06); f = np.maximum(f, .42 * suave(.050, .010, e))
    f = np.clip(f * (.75 + .5 * n) + .55 * (ao - .72) + .16 * n + .09 * v + .07 * g + .16, 0, 1)[:, None]; c = np.where(f < .5, osc + (med - osc) * f * 2, med + (cla - med) * (f * 2 - 1)); m, co, h, oro = dibuja(k, d, P); c = c * (1 - m)[:, None] + co * (1 - .35 * (1 - ao))[:, None] * m[:, None]
    ti = suave(.20, .12, X[:, 1]) * .35; c = c * (1 - ti)[:, None] + rgb('5a5145') * ti[:, None]; return c * (.80 + .20 * suave(.35, .85, ao))[:, None], oro


def max_(X, cc): return np.maximum.reduce([suave(.105, .030, np.linalg.norm(X - (np.asarray(c) + [0, .01, -.045]), axis=1)) for c in cc])


def c_camisa(C):
    """no sleeves: they would never be seen inside those of the robe. Its hem shows under the sash, over the drawers"""
    G = Prenda('madeja_c_camisa'); R = saco(C, lambda y: .015 + .014 * suave(1.36, 1.15, y), bajo=.875, abre=-.02, cadera=.950, nu=30, no=(.30, .34), H=Horma(C), axila=1.300, hombro=.195, cuello=(.078, 1.540), pit=1.470, nuca=1.530, a=a_mujer)
    # the front in one piece, as they are cut: both halves of the stand joined at the middle
    D = R.del_; nu, nv = D.nu, D.nv; P = np.concatenate([(D.P * [-1, 1, 1])[:, ::-1][:, :-1], D.P], 1); P[:, nu, 0] = 0; F = Parche([('bajo', P[0])], [('x', P[:, -1])], [('x', P[-1])], [('x', P[:, 0])], 2 * nu, nv, puntos=P); der, arr = D.b['der'], D.b['arriba']; F.b = dict(abajo=[('bajo', 2 * nu)], der=[(f'{n}_i', m) for n, m in der], izq=[(f'{n}_d', m) for n, m in der], arriba=[(f'{n}_d', m) for n, m in arr[::-1]] + [(f'{n}_i', m) for n, m in arr]); F.hilo('medio'); sitio = F.plano([[0, 1.262, .12]])[0]
    for p in (F, R.esp): p.deforma(lambda u, v, x, y: (x * 1.045, y * 1.065))
    sitio = sitio * [1.045, 1.065]; print('  ', F.informe('front'), ' print at', sitio.round(3)); F.pieza(G, 'del', 'felpa'); G.vista = dict(del_=F, esp=R.esp)
    for l, m in (('i', 1), ('d', -1)): R.esp.pieza(G, f'esp_{l}', 'felpa', m); G.cose(f'del.costado_{l}', f'esp_{l}.costado'); G.cose(f'del.hombro_{l}', f'esp_{l}.hombro')
    G.cose('esp_i.centro', 'esp_d.centro')
    def goma(G, M): v = M['V'][M['TV']].mean(1)[:, 1]; b = min(q[1] for n, e in G.p['del'].b for q in e); o = np.ones((len(v), 2)); o[v < b + .050, 0] = .80; y = M['X'][M['T']].mean(1)[:, 1]; o[np.abs(y - CINTURA) < .030, 0] = .80; return o
    def relieve(G, k, P): # ribs at the hem and round the neck; behind there is no seam
        b = dict(G.p[k].b); h = 0
        for e, a in [('bajo', .048)] + [(e, .024) for e in b if e.startswith('cuello')]: d, t = cerca_(np.asarray(b[e]), P); h = h + .0006 * np.sin(t / .0042 * 2 * np.pi) * suave(a + .001, a - .001, d) - .0008 * np.exp(-((d - a) / .0011) ** 2)
        if k[:3] == 'esp': from bloques import plancha; h = h + plancha(cerca_(np.asarray(b['centro']), P)[0])
        return h
    f = bajo_tunica(.024); G.meta = dict(capas=['madeja_c_pantalon'], color=(.62, .61, .57), dobladillo=[], cae=160, sobre=.003, goma=goma, relieve=relieve, propio0=True, tope0=.007, etapas=[dict(h=.018), dict(h=.012), dict(h=.0075)], telas=[tj(('punto', '938f84')), tj(('punto', '938f83'))], zona=lambda B: (np.char.find(B['p'].astype(str), 'del') >= 0).astype(int), oculta=lambda k, X: f(X), cortada=True, orden=1, clase='fija', niveles=[(.0145, .022), (.038, .056), (.080, .120)],
        mas=dict(movil=640, estampa=dict(img='expo92.webp', x=round(float(sitio[0]), 4), y=round(float(sitio[1]), 4), lado=.190, zona=1))); return G


cerca_ = siglo17.cerca


def bajo_el_borde(X):
    """the drawers drawn in where the hem of the shirt lies over them, so that they never come through it"""
    m = X[:, 1] > .88; c = X[m][:, [0, 2]].mean(0); d = (X - [c[0], 0, c[1]]) * [1, 0, 1]; return X - d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6) * (.012 * suave(.890, .925, X[:, 1]))[:, None]


def c_pantalon(C):
    """wide drawers of raw linen: each leg a front and a back, gathered on a string at the waist and at the ankle"""
    G = Prenda('madeja_c_pantalon'); H = Horma(C, sin=()); X = C.X; g = C.grupo('Hand', 'Finger', 'Forearm') < .3; ys = np.linspace(.135, 1.000, 60); ro = .752   # where the legs part: low, as these drawers were cut, so that the front goes straight across
    caja = np.array([[X[k, 0].min(), X[k, 0].max(), X[k, 2].min(), X[k, 2].max()] for y in ys for k in [np.flatnonzero((np.abs(X[:, 1] - max(y, .16)) < .014) & (X[:, 0] > 0) & g)]]); caja[ys > ro + .01, 0] = .0
    for _ in range(3): caja[1:-1] = .5 * caja[1:-1] + .25 * (caja[2:] + caja[:-2])
    nu = 24; u = np.linspace(0, 1, nu + 1); an = .021 * suave(1.0, .90, ys) * suave(.12, .24, ys) + .009; P = {}
    for n, sg in (('del', 1), ('tra', -1)):
        Q = np.zeros((60, nu + 1, 3))
        for i, y in enumerate(ys):
            x0, x1, z0, z1 = caja[i]; e = an[i]; t = suave(ro - .004, ro + .095, y); w = u * np.pi / 2 * (2 - t); c = (x0 + x1) / 2; rx = (x1 - x0) / 2 + e; dentro_ = max(c - rx, .004); a = (c + rx - dentro_) / 2; cz = (z0 + z1) / 2; rz = (z1 - z0) / 2 + e
            pierna = np.c_[dentro_ + a - a * np.cos(u * np.pi), np.full(nu + 1, y), cz + sg * rz * np.sin(u * np.pi) ** .8]; tronco = np.c_[(x1 + e) * np.sin(u * np.pi / 2), np.full(nu + 1, y), cz + sg * rz * np.cos(u * np.pi / 2) ** .8]; Q[i] = pierna * (1 - t) + tronco * t
            if t > .999: Q[i, 0, 0] = 0
        P[n] = Q
    m = (P['del'][:, -1] + P['tra'][:, -1]) / 2; P['del'][:, -1] = P['tra'][:, -1] = m; k = int(np.searchsorted(ys, ro)); m = (P['del'][:k + 1, 0] + P['tra'][:k + 1, 0]) / 2; P['del'][:k + 1, 0] = P['tra'][:k + 1, 0] = m
    for n in P: # the fork seam stays in the middle; the inside is smoothed and kept off the body
        q = P[n]; e = pasos(H.aparta(q[k:, 0], .009), len(q) - k - 1); e[1:, 0] = np.where(e[1:, 1] > ro + .02, 0, e[1:, 0] * .5); e[0] = q[k, 0]; q[k:, 0] = e
        for _ in range(60): s = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4; q[1:-1, 1:-1] = H.aparta(s.reshape(-1, 3), np.interp(s[..., 1].ravel(), ys, an)).reshape(s.shape)
    pz = {}
    for n in P:
        q = P[n] if n == 'del' else P[n][:, ::-1]; lad = [('entre', q[:k + 1, 0 if n == 'del' else -1]), ('tiro', q[k:, 0 if n == 'del' else -1])]; fu = [('fuera', q[:, -1 if n == 'del' else 0])]; p = Parche([('bajo', q[0])], fu if n == 'del' else lad, [('cintura', q[-1])], lad if n == 'del' else fu, nu, 59, puntos=q).hilo('medio'); p.deforma(lambda u, v, x, y: (x * (1.10 + .14 * suave(.12, 0, v)), y * 1.012)); pz[n] = p; print('  ', p.informe(n))
    for s, m in (('i', 1), ('d', -1)):
        for n in pz: pz[n].pieza(G, f'{n}_{s}', 'zaragüelles', m)
        G.cose(f'del_{s}.fuera', f'tra_{s}.fuera'); G.cose(f'del_{s}.entre', f'tra_{s}.entre')
    for n in pz: G.cose(f'{n}_i.tiro', f'{n}_d.tiro')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[y > .982, 0] = .74; o[y < .160, 0] = .46; return o
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, X[i], .6
    G.vista = pz; G.meta = dict(capas=[], color=(.62, .57, .44), dobladillo=['bajo'], cae=220, goma=goma, sujeto=[sujeto], propio0=True, tope0=.007, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], telas=[dict(tj(('lino', 'b0a487')), arruga=.22)], relieve=lambda G, k, P: planc(cerca_(np.asarray(dict(G.p[k].b)['tiro']), P)[0])); from bloques import plancha as planc; from remata import enjuta; f = bajo_tunica(0); en = enjuta(C, .092, .34, .56); G.meta.update(clase='fija', orden=0, mas=dict(movil=512), mueve=lambda k, X: bajo_el_borde(X + (en(k, X) - X) * suave(.025, .085, np.abs(X[:, 0]))[:, None]), cortada=True, niveles=[(.0195, .032), (.044, .066), (.090, .130)], oculta=lambda k, X: np.maximum(X[:, 1] - .936, f(X) - np.where(X[:, 1] < .54, 9., .17 if k[:3] == 'tra' else np.interp(X[:, 1], [.72, .80, .92], [.60, .19, .080])))); return G     # the front stays whole from the hip down: the open robe shows it at every step; its top is under the sweatshirt


CABOS = dict(cabo_a=.31, cabo_b=.245)     # the two ends of the sash, without the fringe: to the middle of the thigh


def c_lazo(C):
    """the sash: three turns, each laid in two pleats and a little askew; at her left hip the knot, a bow and the two ends"""
    G = Prenda('madeja_c_lazo'); y0, al, h = CINTURA, .044, .066; q, L, g = C.anillo(y0, False, .030); t = L[-1]; u0 = np.interp(.80, g, L); cz = C.J['Spine2'][2]; G.med = {}; rng = np.random.default_rng(5)
    if hasattr(C, 'debajo') and len(C.debajo): # on the robe as it hangs, not on the skin
        X = C.debajo; X = X[(np.abs(X[:, 1] - y0) < .05) & (np.abs(X[:, 0]) < .26)]; a = np.arctan2(X[:, 0], X[:, 2] - cz); r = np.hypot(X[:, 0], X[:, 2] - cz); A = np.linspace(-np.pi, np.pi, 73); ra = np.array([np.percentile(r[np.abs((a - x + np.pi) % (2 * np.pi) - np.pi) < .12], 88) if (np.abs((a - x + np.pi) % (2 * np.pi) - np.pi) < .12).any() else np.nan for x in A]); ra = np.interp(A, A[~np.isnan(ra)], ra[~np.isnan(ra)])
        for _ in range(4): ra = .5 * ra + .25 * (np.roll(ra, 1) + np.roll(ra, -1))
        gg = np.linspace(0, 2 * np.pi, 361); rr = np.interp((gg + np.pi) % (2 * np.pi) - np.pi, A, ra) + .006; q = np.c_[np.sin(gg) * rr, cz + np.cos(gg) * rr]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; g = gg; t = L[-1]; u0 = np.interp(.80, g, L)
    en = lambda a: np.c_[np.interp(a % t, L, q[:, 0]), np.interp(a % t, L, q[:, 1])]
    for i in range(3):
        def pon(P, i=i):
            a = P[:, 0] + u0 + .06 * i; f = P[:, 1] / h; z = np.abs((f * 2) % 1. - .5) * 2; N = en(a); d = N - [0, cz]; d /= np.linalg.norm(d, axis=1, keepdims=True); an = a / t * 2 * np.pi; N = N + d * (z * .009 + .0035 * i)[:, None]; return np.c_[N[:, 0], y0 + (1 - i) * .026 + .007 * np.sin(an + 2.1 * i) + (f - .5) * al, N[:, 1]]
        G.pieza(f'vuelta{i}', [('bajo', [(0, 0), (t, 0)]), ('fin', [(t, 0), (t, h)]), ('alto', [(t, h), (0, h)]), ('ini', [(0, h), (0, 0)])], pon, 'ceñidor'); G.cose(f'vuelta{i}.ini', f'vuelta{i}.fin')
    kn = en(np.array([u0]))[0]; k = np.array([kn[0], y0 - .004, kn[1]]); d = np.array([k[0], 0, k[2] - cz]); d /= np.linalg.norm(d); k = k + d * .016; e = np.array([d[2], 0, -d[0]]); up = np.array([0, 1., 0])   # knot: place, outwards, sideways (towards her back)
    if e @ [0, 0, 1] > 0: e = -e
    def cabo(gx, giro, sal, fr):
        def pon(P): s = -P[:, 1]; f = np.clip(s / .10, 0, 1); w = .55 + .38 * f; z = np.cos(P[:, 0] / .088 * 2 * np.pi * 1.5 + fr) * (.003 + .004 * f); return k + e * (gx + P[:, 0] * w + s * giro)[:, None] + d * (sal + .012 + z + .05 * np.clip(s, 0, .35))[:, None] + up * (-.010 - s * .985)[:, None]
        return pon
    for n_, gx, gi, sal, fr in (('cabo_a', -.026, -.06, .008, 0.), ('cabo_b', .030, .14, -.006, 1.)): l = CABOS[n_]; b, c = .027, .043; G.pieza(n_, [('alto', [(b, 0), (-b, 0)]), ('izq', [(-b, 0), (-c, -l)]), ('bajo', [(-c, -l), (c, -l)]), ('der', [(c, -l), (b, 0)])], cabo(gx, gi, sal, fr), 'ceñidor')     # two narrow tails side by side, each caught at its own place under the knot: wide and one over the other they look like an apron
    def bucle(m, largo_, cae_, sal): # out from the knot and back over itself
        def pon(P): s = P[:, 0] / largo_; a = np.pi * s; w = .32 + .68 * np.sin(a) ** .8; x = np.sin(a) ** .85 * largo_ * .43; z = np.cos(P[:, 1] / .10 * 2 * np.pi * 2) * .004; return k + e * (m * (.012 + x))[:, None] + d * (sal + .006 + .032 * (1 - np.cos(a)) / 2 + z + .010 * np.sin(a))[:, None] + up * (P[:, 1] * w - cae_ * np.sin(a) ** 2 + .004)[:, None]
        return pon
    for n_, m, l, c_, sal in (('bucle_a', -1, .180, .026, .010), ('bucle_b', 1, .165, .036, .004)): b = .037; G.pieza(n_, [('bajo', [(0, -b), (l, -b)]), ('fin', [(l, -b), (l, b)]), ('alto', [(l, b), (0, b)]), ('ini', [(0, b), (0, -b)])], bucle(m, l, c_, sal), 'ceñidor')
    def nudo(P): a = np.radians(15 + P[:, 1] / .045 * 80); r = .027; return k + e * (P[:, 0] * (.42 + .22 * np.cos(a)) + .006 * np.sin(a))[:, None] + d * (.020 + r * np.cos(a) + .004 * np.cos(P[:, 0] / .10 * 2 * np.pi * 2.5))[:, None] + up * (r * 1.05 * np.sin(a) - .002)[:, None]
    G.pieza('nudo', [('bajo', [(-.05, -.045), (.05, -.045)]), ('der', [(.05, -.045), (.05, .045)]), ('alto', [(.05, .045), (-.05, .045)]), ('izq', [(-.05, .045), (-.05, -.045)])], nudo, 'ceñidor')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][n]] for n in (('cabo_a', 'alto'), ('cabo_b', 'alto'), ('nudo', 'alto'), ('nudo', 'bajo'), ('bucle_a', 'ini'), ('bucle_a', 'fin'), ('bucle_b', 'ini'), ('bucle_b', 'fin'))])); return i, X[i], 3.
    def muelles(G, M, X): # stitches that keep the pleats of each turn at their height
        from scipy.spatial import cKDTree; a, b, r = [], [], []
        for i in range(3):
            m0 = M['pz'] == i; v = M['V'][M['TV'][m0]].reshape(-1, 2); w = M['T'][m0].ravel(); w, j = np.unique(w, return_index=True); v = v[j]; K = cKDTree(v)
            for f in range(2): m = np.flatnonzero(np.abs(v[:, 1] - f * h / 2) < h * .11); dd, o = K.query(v[m] + [0, h / 2]); z = dd < h * .125; a.append(w[m[z]]); b.append(w[o[z]]); r.append(np.full(z.sum(), al / 2))
        a, b, r = map(np.concatenate, (a, b, r)); return np.c_[a, b], r, np.full(len(a), 6. if len(X) > 9000 else 12.)
    def bulto(C): from scipy.spatial import ConvexHull; a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 25)[:-1], np.linspace(0, np.pi, 13)[1:-1]); S = np.c_[(np.cos(a) * np.sin(b)).ravel(), np.cos(b).ravel(), (np.sin(a) * np.sin(b)).ravel()]; T = ConvexHull(S).simplices.copy(); nn = np.cross(S[T[:, 1]] - S[T[:, 0]], S[T[:, 2]] - S[T[:, 0]]); m = (nn * S[T].mean(1)).sum(1) < 0; T[m] = T[m][:, ::-1]; return k + (S[:, :1] * .017) * e + (S[:, 1:2] * .021) * up + (S[:, 2:] * .011) * d + d * .022, T
    piez = lambda B: np.array([s[2:] if s[1:2] == '_' else s for s in B['p'].astype(str)])
    def suelto(B, C): p = piez(B); X = B['X']; o = np.zeros(len(p)); m = np.char.startswith(p, 'cabo'); o[m] = suave(y0 - .035, y0 - .17, X[m, 1]); m = np.char.startswith(p, 'bucle'); o[m] = .55 * suave(.035, .085, np.abs((X[m] - k) @ e)); return o
    G.lado = (k, d, e); G.flecos = [(n, [(-.0425, -l + .001), (.0425, -l + .001)], .045, 0) for n, l in CABOS.items()]
    def relieve(G, k, P): return .00022 * np.sin(P[:, 1] / .0036 * 2 * np.pi) * (1 if k[:5] in ('vuelt', 'bucle') else 0) + .00022 * np.sin(P[:, 0] / .0036 * 2 * np.pi) * (k[:4] == 'cabo') + (.0009 * suave(.006, .004, np.abs((-P[:, 1]) % .030 - .015)) * suave(.13, .10, np.abs(P[:, 1] + CABOS[k])) if k[:4] == 'cabo' else 0)     # the rib of the weave; thicker bands near the ends
    G.meta = dict(capas=['madeja_c_camisa', 'madeja_c_tunica'], color=(.30, .06, .06), dobladillo=[], sobre=.003, sujeto=[sujeto], muelles=muelles, bultos=[bulto], propio0=True, rigor=2., tope0=.006, quita=('Forearm', 'Hand', 'Finger'), etapas=[dict(h=.012), dict(h=.008), dict(h=.0052)], clase='cinta', orden=3, mas=dict(peso=2, movil=768), telas=[tj(('lana', '7c2521'))], niveles=[{'*': (.0145, .0145), **{f'vuelta{i}': (.026, .0095) for i in range(3)}}, {'*': (.028, .028), **{f'vuelta{i}': (.05, .020) for i in range(3)}}, {'*': (.06, .06), **{f'vuelta{i}': (.10, .06) for i in range(3)}}], suelto=suelto, relieve=relieve, pesos=__import__('ortiz').pesos_faja, goma=lambda G, M: np.c_[np.where(M['pz'] < 3, .97, 1.), np.ones(len(M['pz']))]); return G


def solo(que):
    def f(C): from remata import une; return une(f'madeja_{que}', [globals()[f'c_{que}'](C)])
    return f


camisa, pantalon, tunica, lazo = (solo(q) for q in ('camisa', 'pantalon', 'tunica', 'lazo'))


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
