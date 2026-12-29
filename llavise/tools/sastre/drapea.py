"""One command per garment:  python drapea.py <body.npz> <pattern file>.<garment> <folder> [h fine in mm] [walk]
Cuts it, sews it round the body in the rest pose of the skeleton and lets it fall: coarse, then finer twice. What the pattern lists under `capas` is taken from the same folder as worn before.
Writes <folder>/<garment>.npz: fine drape (X), triangles over welded points (T), flat pattern (V, TV, W), pieces, names, colour."""
import importlib, json, os, sys, time, numpy as np
A = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [A, A + '/prendas']
from cuerpo import Cuerpo, cerca, normales; from patron import pasa; from scipy.spatial import cKDTree; import warp as wp; from cose import Cose, TELAS


def sujeta(G, M, S, X, C, pon=False):
    """what holds the garment: neck rings, waists, points"""
    for f in G.meta.get('sujeto', []):
        i, P, k = f(G, M, X, C); S.sujeta(i, P, k)
        if pon: X = X.copy(); X[i] = P; S.pon(X)


def drapea(C, G, prev, h=6.5, anda=False, mira=1):
    et = G.meta.get('etapas') or [dict(h=.022), dict(h=.011), dict(h=h / 1000)]; x = None; t0 = time.time(); fino = G.meta.get('fino', {})
    quita = G.meta.get('quita')   # limbs this garment must not catch on
    def deja(X, T): return T if not quita else T[C.pesos(X[T].mean(1))[0][:, [i for i, n in enumerate(C.nombres) if any(q in n for q in quita)]].sum(1) < .5]
    capas = [(C.X, deja(C.X, C.F), .0015)] + [(p['X'], deja(p['X'], p['T']), G.meta.get('sobre', .0025), .025) for p in prev] + [(*b(C), .001) for b in G.meta.get('bultos', [])]
    for k, e in enumerate(et):
        M = G.malla(e['h']); X = M['X'] if x is None else pasa(M0, x, M); M['X'] = X
        if 'vuelca' in G.meta: n_ = list(G.p); z = np.isin(M['pz'], [n_.index(p) for p, _ in G.meta['vuelca']]); a = np.zeros((len(X), 2), bool); a[M['T'][~z].ravel(), 0] = True; a[M['T'][z].ravel(), 1] = True; M['hoja'] = np.where(a.all(1), -1, a[:, 1])
        tela = [p.tela for p in G.p.values()]
        S = Cose(M, tela, capas, goma=G.meta['goma'](G, M) if 'goma' in G.meta else None, pliegue=G.meta.get('pliegue'), muelles=G.meta['muelles'](G, M, X) if 'muelles' in G.meta else None, comp=G.meta.get('comp', .35)); sujeta(G, M, S, X, C, k == 0 and G.meta.get('clava', False)); kb = S.kb.numpy()
        if 'vuelca' in G.meta: z = np.isin(S.E[:, :2], np.concatenate([M['W'][M['I'][p, b]] for p, bs in G.meta['vuelca'] for b in bs])).all(1); kb = np.where(z, .02 * kb, kb); S.kb.assign(kb)   # the seam of a collar gives like a hinge until it is turned down and pressed
        print(f"{G.n}  h {e['h'] * 1000:.1f} mm  {len(X)} points {len(M['T'])} triangles", flush=True); kf = G.meta.get('kf', 30.)
        if k == 0:   # the first fall is of a stiffer cloth: the folds form wide, and only then break up as its own cloth would
            S.kb.assign(kb * G.meta.get('rigor', 25.))
            if len(capas) > 1: S.corre(30, am=.7, g=1., tope=.004, cg=60, kf=kf, kc=6e4)
            pr = G.meta.get('propio0', False); to = G.meta.get('tope0', .004) if pr else .02; S.corre(60, am=.85, g=3., tope=min(to, .015), cg=80, kf=kf, propio=pr); S.corre(G.meta.get('cae', 120), am=.985, g=9.8, tope=to, cg=80, kf=kf, propio=pr); S.corre(100, am=.98, g=9.8, tope=.012, cg=80, kf=kf, propio=True, mide=100); S.kb.assign(kb * G.meta.get('rigor', 25.) ** .5); S.corre(60, am=.98, g=9.8, tope=.008, cg=80, kf=kf, propio=True); S.kb.assign(kb); S.corre(40, am=.95, g=9.8, tope=.006, cg=80, kf=kf, propio=True)
            if anda: pasea(C, S, kf)
        else:
            if k > 1 and 'vuelca' in G.meta: S.plancha(X, z)
            S.corre(20, am=.6, g=9.8, tope=.003, cg=60, kf=kf, propio='vuelca' in G.meta)
            if k == 1 and 'vuelca' in G.meta: # collars and lapels start turned up; they are turned down once the garment hangs, and a hand keeps them there while the cloth settles
                S.corre(40, am=.9, g=9.8, tope=.004, cg=80, kf=kf, propio=True); Y = vuelca(G, M, S.x(), C, G.meta['vuelca']); S.pon(Y); S.plancha(Y, z); f0 = S.fijo.numpy(); i = np.flatnonzero(M['hoja'] == 1); S.sujeta(i, Y[i], .3); S.corre(60, am=.7, g=9.8, tope=.003, cg=80, kf=kf, propio=True); S.fijo.assign(f0)
            S.corre(160 if k == 1 else 170, am=.985, g=9.8, tope=.006 if k == 1 else .004, cg=100, kf=kf, propio=True, mide=80); S.corre(40, am=.8, g=9.8, tope=.003, cg=120, kf=kf, propio=True)
        x = S.x(); M0 = M; a, b = S.tension(); print(f'   {time.time() - t0:.1f} s  stretch weft', np.percentile(a, [1, 50, 99]).round(3), 'thread', np.percentile(b, [1, 50, 99]).round(3), flush=True)
    return x, M


def vuelca(G, M, X, C, lista, aire=.006):
    """turns pieces down over the seam that joins them to the rest: each strip of the collar swings round the seam, outwards, until it is about to touch the cloth below. lista: [(piece, [its sewn edges, one after another])]"""
    X = X.copy(); n = list(G.p); suyo = np.isin(M['pz'], [n.index(p) for p, _ in lista]); T = M['T'][~suyo]; N = normales(X, T); X0 = X.copy(); c = C.J['Neck']; A = np.radians(np.arange(50, 166, 5.))
    for p, bs in lista:
        o, m = M['of'][p]; v, w = M['V'][o:o + m], M['W'][o:o + m]; i = np.concatenate([M['I'][p, b][k > 0:] for k, b in enumerate(bs)]); e, Q = M['V'][i], X0[M['W'][i]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]; f = lambda l, Y: np.stack([np.interp(l, L, Y[:, k]) for k in range(Y.shape[1])], 1); d = np.linspace(0, L[-1], 600); D, j = cKDTree(f(d, e)).query(v); l = d[j]
        P = f(l, Q); t = f(np.minimum(l + .01, L[-1]), Q) - f(np.maximum(l - .01, 0), Q); t /= np.linalg.norm(t, axis=1, keepdims=True); r = X0[w] - P; q = np.cross(t, r); a = (t * r).sum(1, keepdims=True) * t; s = np.sign((q * ((P - c) * [1, 0, 1])).sum(1).mean()); gira = lambda g: P + a + (r - a) * np.cos(g)[:, None] + s * q * np.sin(g)[:, None]
        tope = np.full(m, A[-1]); k = np.flatnonzero(D > .010)
        for g in A[::-1]:
            y = gira(np.full(m, g))[k]; h, b, _ = cerca(y, X0, T); z = ((y - (X0[T[h]] * b[..., None]).sum(1)) * (N[T[h]] * b[..., None]).sum(1)).sum(1) < aire
            tope[k[z]] = g - np.radians(5)
        u = np.linspace(0, L[-1], 25); g = np.array([tope[np.abs(l - x) < .02].min(initial=A[-1]) for x in u]); g = np.convolve(np.pad(g, 2, 'edge'), np.ones(5) / 5, 'valid'); z = D > 1e-4; X[w[z]] = gira(np.interp(l, u, g))[z]; print(f'   {p} turned down by', np.degrees(g).round()[::4], flush=True)
    return X


def pasea(C, S, kf):
    """a few steps on the spot, so that the folds are those of somebody who has moved, and back to standing"""
    q = C.M.copy(); X0 = C.X.copy(); n = len(C.anda)
    for i in list(range(0, n, 2)) + [None]: S.mueve(X0 if i is None else C.piel(C.V0, C.W, en_sitio(C.anda[i], q)), 0); S.corre(12 if i is not None else 40, dt=1 / 60, am=.985, tope=.03, cg=70, kf=kf, propio=True)
    S.corre(120, am=.985, tope=.02, cg=80, kf=kf, propio=True, mide=120)


def en_sitio(M, q): return M


if __name__ == '__main__':
    cuerpo, que, d = sys.argv[1:4]; h = float(sys.argv[4]) if len(sys.argv) > 4 else 6.5; C = Cuerpo(cuerpo, 'reposo'); mod, fn = que.split('.'); G = getattr(importlib.import_module(mod), fn)(C); prev = [dict(np.load(f'{d}/{n}.npz', allow_pickle=False)) for n in G.meta.get('capas', [])]; C.debajo = np.vstack([C.X[:0]] + [p['X'] for p in prev]); C.puesto = dict(zip(G.meta.get('capas', []), prev)); x, M = drapea(C, G, prev, h, 'anda' in sys.argv)
    N = [(n, e) for n, e in M['I']]; np.savez(f'{d}/{G.n}.npz', X=x, T=M['T'], V=M['V'], TV=M['TV'], W=M['W'], pz=M['pz'], piezas=np.array(list(G.p)), of=np.array(list(M['of'].values())), color=np.array(G.meta.get('color', (.5, .5, .5))), tela=np.array([p.tela for p in G.p.values()]), bordes=np.array(['.'.join(k) for k in N]), bi=np.concatenate([M['I'][k] for k in N]), bn=np.array([len(M['I'][k]) for k in N])); print('saved', G.n)
