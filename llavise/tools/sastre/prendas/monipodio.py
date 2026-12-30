"""Monipodio as the book has him (Rinconete y Cortadillo, 1613): in his shirt, open in front down to the belt; very wide linen breeches, long to the ankle (zaraguelles); a cloak of baize nearly to the feet, thrown back off both arms. The hair of the chest, the belt, the baldric with the broad short sword and the hat are the game's.
Order of the drape: zarag, saya, capa, valona. Files: monipodio (breeches), monipodio_camisa (shirt and its falling collar), monipodio_capa."""
import numpy as np, siglo17, siglo19, hermano; from saco import *; from hace import suave, asoma, pesos_falda
from siglo17 import tj, pliega
from calle import raya, pas, mez
from tinte import nubes, rgb
from scipy.spatial import cKDTree

E = {**siglo17.BASE, 'n': 'monipodio', 'pano': ('lino', 'c9bd9c'), 'lino': ('lino', 'c9bd9c'), 'capa': ('pano', '6b3a29'), 'rico': False, 'encaje': False, 'valona': .066, 'junta': .135, 'capa_de': .86, 'capa_a': 2 * np.pi - .86, 'capa_l': 1.24, 'capa_corte': 2.7, 'tela_capa': 'bayeta', 'capa_sobre': ['monipodio_zarag', 'monipodio_saya']}
siglo17.TELAS['lienzo'] = dict(peso=.26, ku=1000, kv=1100, ks=110, b=(7e-6, 9e-6), mu=.40, g=.0016)      # house linen, washed many times
siglo17.TELAS['bayeta'] = dict(peso=.36, ku=1300, kv=1500, ks=190, b=(6e-5, 8e-5), mu=.5, g=.0024)           # baize: thin loose wool with a nap
CINTO, FONDO, ALTO, MEDIO = 1.020, 1.190, 1.600, .060      # the belt; the end and the top of the opening, and half its width at the neck
LINO, CRUDO, SUCIO, SUDOR, VINO, TIERRA = rgb('cbbf9f'), rgb('afa285'), rgb('9d8b67'), rgb('a58a55'), rgb('7a4a3c'), rgb('75624a')
BAYETA, RAIDA, SOL = rgb('6b3a29'), rgb('8d6249'), rgb('7d5039')
abre = lambda y: np.where(np.asarray(y) > FONDO, MEDIO * (1 - np.clip((ALTO - np.asarray(y)) / (ALTO - FONDO), 0, 1) ** 1.7), 0.)      # the same line as the skin that the game draws in it


def zarag(C):
    """two pieces to each leg, half as wide again as the leg they hang on, folded in at the waist and loose at the ankle"""
    G = Prenda('monipodio_zarag'); nu, nv = 30, 62; pz = siglo19.piernas(C, 1.010, .098, .720, lambda y: .010 + .020 * suave(1.0, .80, y) + .012 * suave(.62, .12, y), nu=nu, nv=nv - 1, recto=.70); v = np.linspace(0, 1, nv); an = 1.66 - .14 * suave(.80, 1, v)
    for p in pz.values():
        Q = p.X.reshape(nv, nu + 1, 3); W = pliega(Q, 7, an, .6); W[:, 0], W[:, -1] = Q[:, 0], Q[:, -1]; W[..., 0] = np.maximum(W[..., 0], np.minimum(Q[..., 0], .005)); c0 = np.repeat(p.Y[p.i][:, nu // 2, 0], nu + 1); p.deforma(lambda u, w, x, y: (c0 + (x - c0) * np.repeat(an, nu + 1), y)); p.X = W.reshape(-1, 3)
    siglo19.cose_piernas(G, pz, 'lienzo'); G.vista = pz; print('   hem of a leg', round(sum(largo(G.p[f'{n}_i'].borde('bajo')) for n in pz), 2), 'm')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, X[i], .9
    G.co = {k: {e: cKDTree(reparte(G.p[k].borde(e), 300)) for e in ('fuera', 'entre', 'bajo')} for k in G.p}
    def relieve(G, k, P): f, n, b = [G.co[k][e].query(P)[0] for e in ('fuera', 'entre', 'bajo')]; return -.0006 * raya(f, .0015) - .0004 * raya(f - .0060, .0009) - .0006 * raya(n, .0015) + .0006 * pas(b - .016) - .0005 * raya(b - .0150, .0010)
    G.meta = dict(capas=[], color=(.30, .26, .18), dobladillo=['bajo'], propio0=True, tope0=.007, cae=200, sujeto=[sujeto], etapas=[dict(h=.017), dict(h=.0115), dict(h=.0078)], mueve=__import__('remata').enjuta(C, .112, .76, .86), oculta=lambda k, X: X[:, 1] - .915, relieve=relieve, telas=[tj(E['pano'])], niveles=[(.015, .024), (.038, .056), (.080, .110)]); return G


def saya(C):
    G = Prenda('monipodio_saya'); H = Horma(C, llena=cae_recto(C, 1.20)); R = saco(C, lambda y: .013 + .027 * suave(1.47, 1.22, y), bajo=.665, cadera=.935, abre=.13, frente=lambda y: abre(y), H=H, axila=1.278, hombro=.212, pit=1.494)
    b = R.del_.b['izq']; n = sum(m for _, m in b); y = R.del_.P[:, 0, 1]; k0 = int(np.argmax(y >= FONDO)); R.del_.b['izq'] = [('centro', k0), ('abre', n - k0)]
    M = R.manga([(0, .092), (.2, .100), (.5, .096), (.78, .084), (.93, .064), (1, .052)], fin=.965, d=.009); R.hojas(M, 1.06); R.monta(G, 'camisa' if 'camisa' in siglo17.TELAS else 'lienzo', 'lienzo')
    def goma(G, M_):
        y = M_['X'][M_['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M_['pz']]; o = np.ones((len(y), 2)); m = np.char.startswith(n, 'manga'); o[~m & (np.abs(y - CINTO) < .022), 0] = .74; o[siglo17.banda(G, M_, .024) & m, 0] = .54; return o      # the belt and the bands of the wrists
    G.co = {k: {e: cKDTree(reparte(G.p[k].borde(e), 400)) for e, _ in G.p[k].b} for k in G.p}
    def relieve(G, k, P):
        d = lambda *e: np.min([G.co[k][q].query(P)[0] for q in e if q in G.co[k]] or [np.full(len(P), 9.)], 0); h = -.0006 * raya(d('costado', 'hombro', 'sisa_a', 'sisa_b', 'copa_d', 'copa_e', 'cos_t', 'cos_d'), .0014) - .0004 * raya(d('sisa_a', 'sisa_b', 'hombro') - .0065, .0009)
        a, b, p = d('abre'), d('bajo'), d('puno'); return h + .0009 * pas(a - .011, .0006) - .0005 * raya(a - .0098, .0009) + .0006 * pas(b - .014) - .0005 * raya(b - .013, .0010) + .0011 * pas(p - .024, .0006) - .0006 * raya(p - .0260, .0011) - .0004 * raya(p - .0030, .0009)
    G.meta = dict(capas=['monipodio_zarag'], color=(.42, .37, .26), dobladillo=['bajo', 'puno', 'abre'], propio0=True, tope0=.008, cae=220, goma=goma, relieve=relieve, etapas=[dict(h=.017), dict(h=.0115), dict(h=.0078)], orden=1, pesos=pesos_falda(.99, .80), telas=[tj(E['pano'])], niveles=[(.016, .024), (.040, .058), (.085, .120)]); return G


def nap(P, X, N):
    """baize: a red brown that the sun has eaten on the shoulders and the folds, bald at the edges, earth at the hem"""
    f, g, h = nubes(P, (.10, .16), 3), nubes(P, (.018, .030), 8), nubes(P, (.0030, .0045), 11); c = BAYETA * (1 + .13 * f + .10 * g + .10 * h)[:, None]; c = mez(c, SOL, .62 * suave(.05, .85, N[:, 1]) * (.8 + .3 * g)); c = mez(c, RAIDA, .24 * suave(.45, .95, g + .3 * h)); return mez(c, TIERRA, .50 * suave(.40, .14, X[:, 1] + .04 * f) ** 1.4 * (.75 + .4 * g))


def capa(C):
    G = hermano.capa(C, E, nap); m = G.meta; m['sombra'] = None; m.pop('sombra'); o = m['encima']; r0 = min(np.hypot(*np.asarray(p.borde(e)).T).min() for p in G.p.values() for e, _ in p.b)
    m['encima'] = lambda k, P: o(k, P) * .55 + .017 * np.exp(-((np.hypot(*P.T) - r0 - .50) / .15) ** 2) * np.exp(-((np.abs(np.arctan2(P[:, 0], -P[:, 1])) - 1.40) / .55) ** 2); return G      # wide over the elbows: with an arm forward they came through


def valona(C):
    """the collar of the shirt: soft, without a stand, open; it falls over the cloak"""
    G = Prenda('monipodio_valona'); H = Horma(C); L = talle(C, H, pit=1.494); B = siglo17.contorno(L); nu, nv = 72, 14; ju, w = E['junta'], E['valona']; f = np.linspace(ju, 1 - ju, nu + 1); B = pasos(B, 160, f); r = B - [0, 0, -.012]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); up = np.array([0, 1., 0]); u = np.linspace(0, 1, nu + 1); e = np.minimum(u, 1 - u); alto = .012 + .012 * suave(.10, .45, e)      # a finger of stand behind, almost none in front
    filas = [B + r * .001 + up * (alto * .6)[:, None], B + r * .004 + up * alto[:, None], B + r * .010 + up * (alto * .8)[:, None]]; k = 11; p, t = filas[-1], r.copy(); hol = .0165 + .006 * suave(.02, .16, e); esq = 1 + .22 * np.exp(-(e / .10) ** 2)
    for i in range(k): q = H.pega(p + t * (w / k * esq)[:, None], hol + .004 * np.exp(-(i / 2.5) ** 2)); q = .5 * (q + q[::-1] * [-1, 1, 1]); t = q - p; [t.__setitem__(slice(1, -1), .5 * t[1:-1] + .25 * (t[2:] + t[:-2])) for _ in range(3)]; t[[0, -1]] = t[[1, -2]]; t /= np.linalg.norm(t, axis=1, keepdims=True); p = q; filas.append(p)
    F = np.stack(filas); P = np.stack([pasos(F[:, j], nv) for j in range(nu + 1)], 1)[::-1].copy(); v = Parche([('bajo', P[0])], [('fin', P[:, -1])], [('cuello', P[-1])], [('ini', P[:, 0])], nu, nv, puntos=P).hilo('medio'); print('  ', v.informe('collar')); v.pieza(G, 'valona', 'camisa' if 'camisa' in siglo17.TELAS else 'lienzo'); G.vista = dict(valona=v)
    def sujeto(G, M, X, C): i = np.unique(M['W'][M['I']['valona', 'cuello']]); return i, X[i], 1.
    t_ = cKDTree(reparte(G.p['valona'].borde('cuello'), 600)); G.dob = lambda P: t_.query(P)[0]; G.co = cKDTree(np.vstack([reparte(G.p['valona'].borde(e), 500) for e in ('bajo', 'ini', 'fin')]))
    def relieve(G, k, P): d = G.co.query(P)[0]; return .0006 * pas(d - .009, .0006) - .0005 * raya(d - .0080, .0009)
    G.meta = dict(capas=['monipodio_saya', 'monipodio_capa'], color=(.80, .76, .68), dobladillo=[], sujeto=[sujeto], sobre=.0025, etapas=[dict(h=.014), dict(h=.009), dict(h=.0055)], telas=[tj(E['lino'])], capa=1, relieve=relieve, dens=lambda k: lambda P: np.full(len(P), .60)); return G


def trapo(P, X, N, k=1., base=LINO):
    """linen of the house: washed, never white; what a man's days leave on it"""
    f, g, h = nubes(P, (.07, .11), 5), nubes(P, (.016, .026), 9), nubes(P, (.003, .005), 12); c = base * (1 + .05 * f + .05 * g + .035 * h)[:, None]; return mez(c, SUCIO, np.clip(k * (.20 + .30 * suave(.1, .9, f + .5 * g)), 0, 1)), f, g, h


def monipodio(C):
    from remata import une
    a = zarag(C); G = une('monipodio', [a])
    def tinta(k, P, X, N):
        c, f, g, h = trapo(P, X, N, 1.1, CRUDO); q = k[2:]; b = a.co[q]['bajo'].query(P)[0]; ro = np.exp(-((X[:, 1] - .52) / .07) ** 2) * suave(-.02, .06, X[:, 2]); c = mez(c, TIERRA, .30 * ro * (.7 + .5 * g)); c = mez(c, TIERRA, .62 * suave(.36, .07, X[:, 1] + .05 * f) ** 1.3 * (.7 + .45 * g)); return np.clip(mez(c, TIERRA * .8, .45 * raya(b - .001, .004)), 0, 1), 0 * f
    G.meta['tinta'] = tinta; return G


def camisa(C):
    from remata import une
    h, v = saya(C), valona(C); G = une('monipodio_camisa', [h, v], manda=0); J = C.J['L_UpperArm']
    def tinta(k, P, X, N):
        c, f, g, _ = trapo(P, X, N); q = k[2:]
        if k[0] == 'b': m = .42 * suave(.022, .0, v.dob(P)) + .18 * suave(0, .8, f); return np.clip(mez(c, SUDOR, np.clip(m, 0, 1)), 0, 1), 0 * f
        o = h.co[q]; d = lambda *e: np.min([o[z].query(P)[0] for z in e if z in o] or [np.full(len(P), 9.)], 0); m = .34 * np.exp(-(np.linalg.norm((np.abs(X) * [1, 1, 0] + X * [0, 0, 1] - [.175, 1.290, -.01]) / [.075, .085, .10], axis=1)) ** 2) * (.8 + .4 * g) + .30 * suave(.05, 0, d('cuello')) + .34 * suave(.030, 0, d('puno')) * (.7 + .5 * g) + .20 * suave(.03, 0, d('abre')); c = mez(c, SUDOR, np.clip(m, 0, 1)); m = .34 * np.exp(-((X[:, 1] - CINTO) / .020) ** 2) * (not q.startswith('manga')); c = mez(c, TIERRA, m)
        return np.clip(mez(c, TIERRA, .18 * suave(.86, .76, X[:, 1])), 0, 1), 0 * f
    import os, sys; A = sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ.get('SALE', '')
    def real(k, P): z = np.load(A + '/monipodio_saya.npz'); ns = [str(n) for n in z['piezas']]; t = z['pz'] == ns.index(k[2:]); return z['X'][z['T'][t].ravel()[cKDTree(z['V'][z['TV'][t].ravel()]).query(P)[1]]]
    def oculta(k, P):
        if k[2:5] not in ('del', 'esp'): return np.full(len(P), -1.)
        X = real(k, P); return 1.42 - X[:, 1] if k[2:5] == 'esp' else np.minimum(1.38 - X[:, 1], .035 + .027 * suave(1.32, 1.27, X[:, 1]) - X[:, 2])      # the cloak never leaves his back: with an arm forward it sank there into the shirt
    def encima(k, P):      # the collar a little up; the tail of the shirt drawn in at the sides and behind as far as the breeches let it, or it comes through the cloak at the hip
        if k[0] == 'b': return .0026 * suave(.012, .034, v.dob(P))
        if k[2:5] not in ('del', 'esp'): return np.zeros(len(P))
        X = real(k, P); hueco = cKDTree(np.load(A + '/monipodio_zarag.npz')['X']).query(X)[0]
        return -np.clip(hueco - .004, 0, .026) * suave(.98, .90, X[:, 1]) * np.maximum(suave(.09, .15, np.abs(X[:, 0])), suave(.02, -.04, X[:, 2]))
    G.meta.update(tinta=tinta, cortada=True, tapada=['monipodio_valona'], margen=lambda B: np.where(np.char.startswith(B['p'].astype(str), 'b_'), 9., .017), encima=encima, oculta=oculta); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
