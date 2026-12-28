"""One command per garment:  python drapea.py <body.npz> <pattern file>.<garment> <folder> [h fine in mm] [walk]
Cuts it, sews it round the body in the rest pose of the skeleton and lets it fall: coarse, then finer twice. What the pattern lists under `capas` is taken from the same folder as worn before.
Writes <folder>/<garment>.npz: fine drape (X), triangles over welded points (T), flat pattern (V, TV, W), pieces, names, colour."""
import importlib, json, os, sys, time, numpy as np
A = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [A, A + '/prendas']
from cuerpo import Cuerpo; from patron import pasa; import warp as wp; from cose import Cose, TELAS


def sujeta(G, M, S, X, C):
    """what holds the garment: neck rings, waists, points"""
    for f in G.meta.get('sujeto', []): i, P, k = f(G, M, X, C); S.sujeta(i, P, k)


def drapea(C, G, prev, h=6.5, anda=False, mira=1):
    et = G.meta.get('etapas') or [dict(h=.022), dict(h=.011), dict(h=h / 1000)]; x = None; t0 = time.time(); fino = G.meta.get('fino', {})
    quita = G.meta.get('quita')   # limbs this garment must not catch on
    def deja(X, T): return T if not quita else T[C.pesos(X[T].mean(1))[0][:, [i for i, n in enumerate(C.nombres) if any(q in n for q in quita)]].sum(1) < .5]
    capas = [(C.X, deja(C.X, C.F), .0015)] + [(p['X'], deja(p['X'], p['T']), G.meta.get('sobre', .0025), .025) for p in prev] + [(*b(C), .001) for b in G.meta.get('bultos', [])]
    for k, e in enumerate(et):
        M = G.malla(e['h']); X = M['X'] if x is None else pasa(M0, x, M); M['X'] = X; tela = [p.tela for p in G.p.values()]
        S = Cose(M, tela, capas, goma=G.meta['goma'](G, M) if 'goma' in G.meta else None, pliegue=G.meta.get('pliegue'), muelles=G.meta['muelles'](G, M, X) if 'muelles' in G.meta else None, comp=G.meta.get('comp', .35)); sujeta(G, M, S, X, C); kb = S.kb.numpy(); print(f"{G.n}  h {e['h'] * 1000:.1f} mm  {len(X)} points {len(M['T'])} triangles", flush=True); kf = G.meta.get('kf', 30.)
        if k == 0:   # the first fall is of a stiffer cloth: the folds form wide, and only then break up as its own cloth would
            S.kb.assign(kb * G.meta.get('rigor', 25.))
            if len(capas) > 1: S.corre(30, am=.7, g=1., tope=.004, cg=60, kf=kf, kc=6e4)
            pr = G.meta.get('propio0', False); to = G.meta.get('tope0', .004) if pr else .02; S.corre(60, am=.85, g=3., tope=min(to, .015), cg=80, kf=kf, propio=pr); S.corre(G.meta.get('cae', 120), am=.985, g=9.8, tope=to, cg=80, kf=kf, propio=pr); S.corre(100, am=.98, g=9.8, tope=.012, cg=80, kf=kf, propio=True, mide=100); S.kb.assign(kb * G.meta.get('rigor', 25.) ** .5); S.corre(60, am=.98, g=9.8, tope=.008, cg=80, kf=kf, propio=True); S.kb.assign(kb); S.corre(40, am=.95, g=9.8, tope=.006, cg=80, kf=kf, propio=True)
            if anda: pasea(C, S, kf)
        else:
            S.corre(20, am=.6, g=9.8, tope=.003, cg=60, kf=kf); S.corre(160 if k == 1 else 170, am=.985, g=9.8, tope=.006 if k == 1 else .004, cg=100, kf=kf, propio=True, mide=80); S.corre(40, am=.8, g=9.8, tope=.003, cg=120, kf=kf, propio=True)
        x = S.x(); M0 = M; a, b = S.tension(); print(f'   {time.time() - t0:.1f} s  stretch weft', np.percentile(a, [1, 50, 99]).round(3), 'thread', np.percentile(b, [1, 50, 99]).round(3), flush=True)
    return x, M


def pasea(C, S, kf):
    """a few steps on the spot, so that the folds are those of somebody who has moved, and back to standing"""
    q = C.M.copy(); X0 = C.X.copy(); n = len(C.anda)
    for i in list(range(0, n, 2)) + [None]: S.mueve(X0 if i is None else C.piel(C.V0, C.W, en_sitio(C.anda[i], q)), 0); S.corre(12 if i is not None else 40, dt=1 / 60, am=.985, tope=.03, cg=70, kf=kf, propio=True)
    S.corre(120, am=.985, tope=.02, cg=80, kf=kf, propio=True, mide=120)


def en_sitio(M, q): return M


if __name__ == '__main__':
    cuerpo, que, d = sys.argv[1:4]; h = float(sys.argv[4]) if len(sys.argv) > 4 else 6.5; C = Cuerpo(cuerpo, 'reposo'); mod, fn = que.split('.'); G = getattr(importlib.import_module(mod), fn)(C); prev = [dict(np.load(f'{d}/{n}.npz', allow_pickle=False)) for n in G.meta.get('capas', [])]; x, M = drapea(C, G, prev, h, 'anda' in sys.argv)
    N = [(n, e) for n, e in M['I']]; np.savez(f'{d}/{G.n}.npz', X=x, T=M['T'], V=M['V'], TV=M['TV'], W=M['W'], pz=M['pz'], piezas=np.array(list(G.p)), of=np.array(list(M['of'].values())), color=np.array(G.meta.get('color', (.5, .5, .5))), tela=np.array([p.tela for p in G.p.values()]), bordes=np.array(['.'.join(k) for k in N]), bi=np.concatenate([M['I'][k] for k in N]), bn=np.array([len(M['I'][k]) for k in N])); print('saved', G.n)
