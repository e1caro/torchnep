"""Weaver of the silk and wool looms, about 1650: a sayo of coarse wool to above the knee, with half sleeves; under it the long sleeves of a shirt of raw linen, bound at the wrist, and its small flat collar; breeches and stockings of undyed wool. The leather belt draws it in at the waist.
One file for all of them: the game changes the colour of the wool"""
import numpy as np, siglo17
from saco import *

E = {**siglo17.BASE, 'n': 'tejedor', 'pano': ('lana', '5b4a38'), 'boton': ('cuero', '2a1d14'), 'media': ('punto', '8a7f6c'), 'lino': ('lino', 'd2c8ac'), 'rico': False, 'encaje': False, 'lado': 0, 'vuelo': .75, 'valona': .058, 'atada': True, 'junta': .003}
siglo17.TELAS['sayal'] = dict(peso=.48, ku=1500, kv=1700, ks=240, b=(1.3e-4, 1.6e-4), mu=.55, g=.0024)     # coarse fulled wool
siglo17.TELAS['camisa'] = dict(peso=.20, ku=900, kv=1000, ks=90, b=(1.4e-5, 1.8e-5), mu=.45, g=.0013)     # raw linen


def medias(C): return siglo17.medias(C, E)
def calzon(C): G = siglo17.calzon(C, {**E, 'vuelo': .30}); G.meta['oculta'] = lambda k, X: X[:, 1] - .635; from remata import enjuta; G.meta['mueve'] = enjuta(C, .098, .565, .625); return G     # narrow for its day, or it would come through the skirt of the sayo at every step; what never shows is left out


def sayo(C):
    G = Prenda('tejedor_sayo'); R = saco(C, lambda y: .012 + .022 * suave(1.46, 1.24, y), bajo=.585, abre=.13, H=Horma(C, llena=cae_recto(C, 1.20)), axila=1.290, hombro=.204); no = R.no
    M = R.manga([(0, .080), (.2, .076), (.5, .068), (.8, .062), (.94, .056), (1, .052)], fin=.945); so, ba = R.hojas(M, 1.07)
    M2 = R.manga([(0, .086), (.4, .085), (1, .082)], fin=.46, d=.014); s2 = M2.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); b2 = M2.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
    for p in (s2, b2): n = p.normal(); s = np.sign((n * (p.X - M2.e[len(M2.e) // 2])).sum(1).mean()); v = np.mgrid[0:p.nv + 1, 0:p.nu + 1][0].ravel() / p.nv; w = np.minimum(v, 1 - v) if 0 else np.linalg.norm(p.X - np.vstack([R.L['sisa_d'], R.L['sisa_e']]).mean(0), axis=1); p.X = p.X + n * s * (.010 * np.clip((w - .05) / .06, 0, 1))[:, None]
    R.v.update(media=s2, mediab=b2); R.monta(G, 'sayal', 'camisa')
    for l, m in (('i', 1), ('d', -1)):
        s2.pieza(G, f'media_{l}', 'sayal', m); b2.pieza(G, f'mediab_{l}', 'sayal', m)
        for a, b in (('media.copa_d', 'del.sisa_a'), ('media.copa_e', 'esp.sisa_a'), ('mediab.copa_d', 'del.sisa_b'), ('mediab.copa_e', 'esp.sisa_b'), ('media.cos_d', 'mediab.cos_d'), ('media.cos_t', 'mediab.cos_t')): (p, e), (q, f) = a.split('.'), b.split('.'); G.cose(f'{p}_{l}.{e}', f'{q}_{l}.{f}')
    def goma(G, M): # the belt, and the band of the shirt at the wrist
        y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; m = np.char.startswith(n, 'manga'); cu = np.char.startswith(n, 'del') | np.char.startswith(n, 'esp'); v = M['V'][M['TV']].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[cu & (np.abs(y - 1.02) < .022), 0] = .80
        o[siglo17.banda(G, M, .022) & m, 0] = .60
        return o
    from hace import pesos_falda; from scipy.spatial import cKDTree
    eje = np.asarray(M.e, float); lar = np.r_[0, np.cumsum(np.linalg.norm(np.diff(eje, axis=0), axis=1))]; u = np.linspace(0, lar[-1], 400); arbol = cKDTree(np.stack([np.interp(u, lar, eje[:, j]) for j in range(3)], 1)); en = lambda X: u[arbol.query(X)[1]]     # how far along the arm
    fin = float(en(np.asarray(M2.e, float)[-1:])[0])
    def oculta(k, X): return fin - .120 - en(X * [1 if k.endswith('_i') else -1, 1, 1]) if k.startswith('manga') else np.full(len(X), -1.)     # the shirt sleeve inside the half sleeve
    def mueve(k, X):     # and as far as the half sleeve reaches it lies closer to the arm, or it looks out behind when the arm goes back
        if not k.startswith('manga'): return X
        m = np.array([1 if k.endswith('_i') else -1, 1, 1]); Y = X * m; t = en(Y); e = np.stack([np.interp(t, lar, eje[:, j]) for j in range(3)], 1); d = Y - e; r = np.linalg.norm(d, axis=1); s = r - .8 * np.maximum(r - .056, 0) * suave(fin + .045, fin - .015, t); return (e + d * (s / np.maximum(r, 1e-6))[:, None]) * m
    G.meta = dict(mueve=mueve, capas=['tejedor_calzon'], color=(.20, .24, .33), dobladillo=['bajo', 'puno'], propio0=True, tope0=.007, cae=200, goma=goma, etapas=[dict(h=.016), dict(h=.011), dict(h=.0075)], clase='falda', orden=2, oculta=oculta, capa=lambda k, X: suave(fin - .18, fin - .11, en(X * [1 if k.endswith('_i') else -1, 1, 1])) if k.startswith('media') else np.zeros(len(X)), pesos=pesos_falda(.98, .84), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'm') >= 0, 0, suave(.97, .76, B['X'][:, 1])),
        telas=[siglo17.tj(('lana', '4a5a7a')), siglo17.tj(E['lino'])], zona=lambda B: np.char.startswith(B['p'].astype(str), 'manga').astype(int), niveles=[(.017, .026), (.042, .060), (.085, .110)]); return G


def valona(C): G = siglo17.valona(C, E); G.meta['capas'] = ['tejedor_sayo']; return G


def saya(C):
    from remata import une
    return une('tejedor_saya', [sayo(C)])


def tejedor(C): return siglo17.persona(C, E, siglo17.medias, lambda C, E: calzon(C), lambda C, E: valona(C))


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
