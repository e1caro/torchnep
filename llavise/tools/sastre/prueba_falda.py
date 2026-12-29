"""The trial garment: a cassock skirt in four gores, same cloth and body for every solver.  python prueba_falda.py <body.npz> <out.npz> [h]"""
import sys, time, numpy as np; from patron import *; from cuerpo import Cuerpo
C = Cuerpo(sys.argv[1]); h = float(sys.argv[3]) if len(sys.argv) > 3 else .012; G = Prenda('falda'); y0, y1 = 1.03, .10; t = C.talle(y0) + .05; n = 4; a, b = t / n, 2.9 / n
R = (y0 - y1)
for i in range(n):
    f = lambda P, i=i: torso(C, 2 * np.pi * i / n, d=.03)(np.c_[P[:, 0] * (np.interp(P[:, 1], [y1, y0], [.42, 1.])), P[:, 1]])
    G.pieza(f'g{i}', [('cintura', [(-a / 2, y0), (a / 2, y0)]), ('d', [(a / 2, y0), (b / 2, y1)]), ('bajo', [(b / 2, y1), (0, y1 - .03), (-b / 2, y1)]), ('i', [(-b / 2, y1), (-a / 2, y0)])], f)
for i in range(n): G.cose(f'g{i}.d', f'g{(i + 1) % n}.i', True)
def casco(P): # where the waist is held
    q, L, ang = C.anillo(y0, False, .008); A = np.arctan2(P[:, 0] - 0, P[:, 2] - C.J['Pelvis'][2]) % (2 * np.pi); return np.c_[np.interp(A, ang, q[:, 0]), np.full(len(P), y0), np.interp(A, ang, q[:, 1])]
if __name__ == '__main__':
    from cose import Cose
    x = None; M0 = None
    for k, hh in enumerate((.022, h)):
        M = G.malla(hh); X = M['X'] if x is None else pasa(M0, x, M); M['X'] = X; S = Cose(M, ['pano'] * n, [(C.X, C.F, .002)]); w = np.unique(np.concatenate([M['W'][M['I'][f'g{i}', 'cintura']] for i in range(n)])); S.sujeta(w, casco(X[w])); t0 = time.time(); print('h', hh, len(X), 'points', len(M['T']), 'triangles')
        S.corre(40 if k == 0 else 20, dt=1 / 60, am=.9, kf=20., tope=.02 if k == 0 else .006, cg=60); S.corre(160 if k == 0 else 140, dt=1 / 60, am=.985, propio=True, tope=.012 if k == 0 else .005, cg=80, mide=70); x = S.x(); M0 = M; a, b = S.tension(); print('   %.1f s' % (time.time() - t0), 'stretch weft', np.percentile(a, [1, 50, 99]).round(3), 'thread', np.percentile(b, [1, 50, 99]).round(3))
    np.savez(sys.argv[2], cuerpo_X=C.X, cuerpo_T=C.F, falda_X=x, falda_T=M['T'], falda_c=[.45, .02, .03])
