"""The Brothers of the house of Charity (ch08b), lay brothers of about 1670 who bury the dead and feed whoever arrives: a black habit buttoned from the neck to the cord, gathered by it into deep folds, narrow sleeves with a finger of linen at the wrist; a plain falling collar; and the long black cloak, open in front, from the shoulders to the ankle.
Order of the drape: habito, capa, valona. Files: hermano (habit and collar), hermano_capa. The cord with its knots and the badge are the game's."""
import numpy as np, siglo17, adornos as ad; from saco import *; from hace import suave, asoma, pesos_falda
from tinte import nubes, rgb
from scipy.spatial import cKDTree

E = {**siglo17.BASE, 'n': 'hermano', 'pano': ('pano', '171310'), 'capa': ('pano', '14100e'), 'lino': ('lino', 'ddd5c2'), 'rico': False, 'encaje': False, 'valona': .064, 'junta': .010, 'atada': True, 'capa_de': .54, 'capa_a': 2 * np.pi - .54, 'capa_l': 1.32, 'capa_corte': 3.5, 'tela_capa': 'capa_pano'}
siglo17.TELAS['estamena'] = dict(peso=.44, ku=1500, kv=1700, ks=230, b=(8e-5, 1.0e-4), mu=.5, g=.0024)      # worsted, softer than a friar's sackcloth
CORDON, PASO, R_BOTON = 1.030, .0330, .0062
NEGRO, PARDO, POLVO, VIVO = rgb('171310'), rgb('271e16'), rgb('62533f'), rgb('2c2621')
raya = lambda d, a=.0011: np.exp(-(d / a) ** 2)
pas = lambda d, a=.0008: 1 / (1 + np.exp(np.clip(d / a, -40, 40)))


def paño(P, X, N, k=1., bajo=.10):
    """black wool that is brushed every day and has seen many: brown where the sun gets it, dust at the hem"""
    f, g, h = nubes(P, (.10, .16), 3), nubes(P, (.020, .034), 8), nubes(P, (.0035, .010), 11); c = NEGRO * (1 + .10 * f + .07 * g + .05 * h)[:, None]; m = .55 * suave(.15, .9, N[:, 1]) * (.75 + .4 * g) * k; c = c * (1 - m)[:, None] + PARDO * m[:, None]; m = .26 * suave(bajo + .17, bajo, X[:, 1]) ** 1.3 * (.8 + .25 * g + .15 * h); return c * (1 - m)[:, None] + POLVO * m[:, None]


def cuello(G, R, alto=.036, entra=.013):
    """a low standing collar on the neckline of the bag R, leaning in to the neck; the linen one falls from it"""
    L = R.L; m = cuenta([('a', L['cuello_d']), ('b', L['cuello_e'])], 24); B = np.vstack([pasos(L['cuello_d'], m[0]), pasos(L['cuello_e'][::-1], m[1])[1:]]); r = B - np.array([0, 0, -.004]); r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); P = np.stack([B + np.array([0, 1., 0]) * z * alto - r * z * entra for z in np.linspace(0, 1, 6)])
    cu = Parche([('a_d', pasos(L['cuello_d'], m[0])), ('a_e', pasos(L['cuello_e'][::-1], m[1]))], [('nuca', P[:, -1])], [('alto', P[-1])], [('frente', P[:, 0])], 24, 5, puntos=P).hilo('medio')
    for s, m in (('i', 1), ('d', -1)): cu.pieza(G, f'cuello_{s}', 'cuello', m); G.cose(f'cuello_{s}.a_d', f'del_{s}.cuello'); G.cose(f'cuello_{s}.a_e', f'esp_{s}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('cuello_i.frente', 'cuello_d.frente')


def habito(C):
    G = Prenda('hermano_habito'); H = Horma(C); R = saco(C, lambda y: .013 + .021 * suave(1.44, 1.14, y), bajo=.072, cadera=CORDON - .02, nu=40, H=H, cae=pliegues(H, ondas=8.5, hondo=.031, abre=.090, delante=(.32, .85), medio=.30), axila=1.282, hombro=.205)
    M = R.manga([(0, .087), (.2, .085), (.5, .075), (.8, .062), (1, .054)], fin=.985, d=.009); R.hojas(M, 1.035); R.monta(G, 'estamena', 'estamena'); cuello(G, R); print('   cloth at the hem', round(2 * sum(largo(G.p[k].borde('bajo')) for k in ('del_i', 'esp_i')), 2), 'm')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - CORDON) < .018), 0] = .76; return o   # the cord
    G.cen = {k: cKDTree(reparte(G.p[k].borde('centro'), 900)) for k in ('del_i', 'del_d')}; G.pu = {k: cKDTree(reparte(G.p[k].borde('puno'), 200)) for k in G.p if k.startswith('manga')}
    c = np.asarray(G.p['del_i'].borde('centro'), float); c = c[np.argsort(c[:, 1])]; G.alto = c[-1, 1]; G.eje = lambda y: np.interp(y, c[:, 1], c[:, 0]); s = np.sign(np.asarray(G.p['del_i'].poly)[:, 0].mean() - c[:, 0].mean()); ys = np.arange(G.alto - .012, CORDON + .030, -PASO); G.botonera = [('del_i', (G.eje(y) + s * .0006, y), R_BOTON) for y in ys]
    def relieve(G, k, P):
        h = np.zeros(len(P))
        if k in G.cen: d = G.cen[k].query(P)[0]; a = suave(CORDON - .20, CORDON - .10, P[:, 1]); h += a * (.0011 * pas(d - .0135) - .0006 * raya(d - .0120) - .0007 * raya(d - .0150, .0012)) * (k == 'del_i') - .0009 * raya(d, .0013) * (k == 'del_d')      # his left front laps over the other as far as the cord; a line of stitches
        if k in G.cen: 
            for y in ys: q = np.abs(P[:, 1] - y); h -= .0008 * (raya(q - .0010, .0007)) * pas(np.abs(d - .0045) - .0042, .0005) * (k == 'del_i')      # buttonholes
        if k in G.pu: d = G.pu[k].query(P)[0]; h += .0008 * pas(d - .030) - .0006 * raya(d - .0275) - .0005 * raya(d - .0315, .0012)
        return h
    G.meta = dict(capas=[], color=(.05, .04, .035), dobladillo=['bajo', 'puno', 'alto'], propio0=True, tope0=.009, cae=240, rigor=8., goma=goma, relieve=relieve, sin_costura=['del_i.centro', 'del_d.centro', 'cuello_i.frente', 'cuello_d.frente'], etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=1, pesos=pesos_falda(1.00, .86), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, 0, suave(1.00, .78, B['X'][:, 1])),
        telas=[siglo17.tj(E['pano'])], niveles=[(.0175, .027), (.044, .066), (.090, .130)]); return G


def pesos(G, F, C, baja=.576, junto=.40):
    """the cloak is cut with the arms held out, and what hangs under an arm hangs as far out as the arm. Tied to the back it stays out there like a wing when the arm comes down; tied to the arm it crosses over to the other leg.
    So each point under an arm gets just as much of the arm as brings it to the side: baja: how far the arm comes down (rad), junto: what is left of the way out"""
    from hace import vecinos
    W = siglo17.pesos_capa(G, F, C); n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; X = F.X
    for l in 'LR':
        a, b, m = [C.J[f'{l}_{q}'] for q in ('UpperArm', 'Forearm', 'Hand')]; g = np.sign(a[0]); x = X[:, 0] * g; d = np.array([a, b, m + (m - b)]) * [g, 1, 1]; u, v = x - d[0, 0], X[:, 1] - a[1]
        bajo = suave(.02, .24, np.interp(x, d[:, 0], d[:, 1]) - X[:, 1]) * suave(-.02, .06, u); gira = d[0, 0] + u * np.cos(baja) + v * np.sin(baja); q = d[0, 0] + np.minimum(u, .08 + junto * (u - .08)); k = np.clip((x - q) / np.maximum(x - gira, .02), 0, .9); W[:, n[f'{l}_UpperArm']] = W[:, n[f'{l}_UpperArm']] * (1 - bajo) + k * bajo
    W[:, n['Spine2']] = 0; r = 1 - W.sum(1); k = suave(1.27, 1.04, X[:, 1]); W[:, n['Spine2']] = r * (1 - k); W[:, n['Pelvis']] = r * k      # at the cord it goes with the hips, or the cord comes through when he straightens his back
    K = vecinos(F.T, len(X))
    for _ in range(20): W = .4 * W + .6 * (K @ W)
    return W


def capa(C, E=E, tinte=None):
    """the pattern of siglo17.ferreruelo, even on both sides, with the front corners cut round: each radius a little shorter towards the front edges"""
    G = Prenda(E['n'] + '_capa'); H = Horma(C); B = siglo17.contorno(siglo17.talle(C, H)); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); w = np.linspace(E['capa_de'], E['capa_a'], 81); q = np.stack([np.interp(w, ang, B[:, k]) for k in range(3)], 1); r = np.c_[np.sin(w), 0 * w, np.cos(w)]; N = q + r * .015 + [0, -.003, 0]; N = .5 * (N + N[::-1] * [-1, 1, 1]); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; A = E['capa_corte']; r0 = ln[-1] / A; la = E['capa_l']
    corto = lambda t: 1 - .030 * suave(.9, .1, np.minimum(t, A - t)) - .045 * np.clip(1 - np.minimum(t, A - t) / .075, 0, 1) ** 2; ra = r0 + la; P_ = lambda R, t: (R * np.sin(t - A / 2), -R * np.cos(t - A / 2)); t = np.r_[np.linspace(0, .14, 12), np.linspace(.2, A - .2, 31), np.linspace(A - .14, A, 12)]; k = np.sqrt(2.56 * A / 2 * (ra ** 2 - r0 ** 2) / .00036 / 10000)
    e = [('bajo', [P_(r0 + la * corto(x), x) for x in t]), ('fin', [P_(r0 + la * corto(A), A), P_(r0, A)]), ('cuello', [P_(r0, x) for x in np.linspace(A, 0, 17)]), ('frente', [P_(r0, 0), P_(r0 + la * corto(0), 0)])]
    def pon(P): R = np.hypot(*P.T); t = np.arctan2(P[:, 0], -P[:, 1]) + A / 2; n = np.stack([np.interp(np.clip(t / A, 0, 1) * ln[-1], ln, N[:, j]) for j in range(3)], 1); a = np.pi + t - A / 2; s = R - r0; return n + np.c_[np.sin(a), 0 * a, np.cos(a)] * (s * .95)[:, None] - np.array([0, 1., 0]) * (s * .31)[:, None]
    G.pieza('capa', e, pon, E['tela_capa'])
    def sujeto(G, M, X, C): i = M['W'][M['I']['capa', 'cuello']]; return i, pon(M['V'][M['I']['capa', 'cuello']]), 1.
    def encima(k_, P): R = np.hypot(*P.T) - r0; t = np.abs(np.arctan2(P[:, 0], -P[:, 1])); return .022 * np.exp(-((R - .52) / .12) ** 2) * suave(1.5, .7, t) + .006 * suave(.05, .12, R) * suave(.52, .36, R)      # over the cord at his back, over the sleeves
    G.meta = dict(capas=E.get('capa_sobre', ['hermano_habito']), color=(.04, .035, .03), dobladillo=['bajo', 'fin', 'frente'], sujeto=[sujeto], sobre=.008, propio0=True, tope0=.012, cae=260, etapas=[dict(h=.020), dict(h=.011), dict(h=.0075)], clase='capa', orden=2, telas=[siglo17.tj(E['capa'])], pesos=pesos, niveles=[(.018 * k, .020 * k), (.045 * k, .050 * k), (.090 * k ** .5, .100 * k ** .5)], suelto=lambda B, C: suave(.13, .42, np.hypot(B['V'][:, 0], B['V'][:, 1]) - r0), encima=encima,
        tinta=lambda k, P, X, N: (np.clip((tinte or (lambda *a: paño(*a, 1.15, .13)))(P, X, N), 0, 1), np.zeros(len(P))))
    b = {e: cKDTree(reparte(G.p['capa'].borde(e), 900)) for e in ('bajo', 'fin', 'frente')}
    def relieve(G, k, P): d = np.min([t.query(P)[0] for t in b.values()], 0); return .0007 * pas(d - .020) - .0006 * raya(d - .0185) - .0005 * raya(d - .0215, .0012)
    G.meta.update(relieve=relieve, tapada=[E['n'] + '_valona'], margen=.014, cortada=True, dens=lambda k: lambda P: .62 + .38 * suave(r0 + .05, r0 + .20, np.hypot(*P.T))); return G


def valona(C):
    G = siglo17.valona(C, E); t = cKDTree(reparte(G.p['valona'].borde('cuello'), 600)); G.dob = lambda P: t.query(P)[0]
    def sujeto(G, M, X, C):      # the fold leans in to the sides of the neck
        i = np.unique(np.concatenate([M['W'][M['I']['valona', e]] for e in ('cuello', 'ini', 'fin')])); a = np.unique(M['W'][M['I']['valona', 'cuello']]); Y = X.copy(); Y[a, 0] *= 1 - .11 * suave(.015, .055, np.abs(X[a, 0])); return i, Y[i], 1.
    def goma(G, M): o = np.ones((len(M['T']), 2)); d = G.dob(M['V'][M['TV']].mean(1)); o[:, 0] = 1 - .045 * suave(.022, 0, d); return o
    G.meta.update(sujeto=[sujeto], goma=goma, capas=['hermano_habito', 'hermano_capa'], dens=lambda k: lambda P: np.full(len(P), .60)); return G


def hermano(C):
    from remata import une, recoge
    h, v = habito(C), valona(C); h.meta['mueve'] = recoge(C, .25, .064, .07); G = une('hermano', [h, v], manda=0)
    def tinta(k, P, X, N):
        if k[0] == 'b': f = nubes(P, (.03, .04), 4); m = np.clip(.20 * suave(0, .8, f) + .20 * suave(1.515, 1.550, X[:, 1]), 0, .5); return np.clip(rgb('ddd5c2') * (1 - m)[:, None] + rgb('a08f70') * m[:, None], 0, 1), 0 * m
        c = paño(P, X, N, .8, .08); m = .30 * suave(CORDON + .05, CORDON + .012, np.abs(X[:, 1] - CORDON) + CORDON) * (not k.startswith('a_manga')); c = c * (1 - m)[:, None] + VIVO * m[:, None]
        if k[2:] in h.pu: d = h.pu[k[2:]].query(P)[0]; m = .55 * np.exp(-(d / .0030) ** 2); c = c * (1 - m)[:, None] + PARDO * 1.25 * m[:, None]
        return np.clip(c, 0, 1), np.zeros(len(P))
    G.meta.update(tinta=tinta, cortada=True, tapada=['hermano_valona'], margen=lambda B: np.where(np.char.startswith(B['p'].astype(str), 'b_'), 9., .017), encima=lambda k, P: .0024 * suave(.012, .034, v.dob(P)) if k[0] == 'b' else np.zeros(len(P)), adornos=lambda G, F, i: [q for k, p, r in h.botonera for q in ad.boton(F, i, 'a_' + k, p, r=r, alto=.0044, zona=0, lados=(9, 6, 0), d=.0009 + .0035 * i)],
        extras=lambda G, F, i, M, X: [asoma(F, G, M, [f'a_{m}_{s}.puno'], dentro=.022, fuera=.0085, hueco=.003, zona=1, aparta=.0015) for s in 'id' for m in ('manga', 'mangab')] if i < 2 else [])
    return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
