"""Puts a narrow piece back over the one it should lie on. A flap of 4 or 5 cm sewn into a seam (a wing, a pocket flap) is, in the coarse first fall, nearly all too near its seam for the cloth to feel what is under it, and part of it may end below.
  python encima.py <drape .npz> <piece, as its name begins> <pieces under it, the same way,...> [stand-off at the edge, mm]
Only the flap moves: its seam stays, its lengths stay those of the pattern. Run it before draping what goes over it."""
import sys, numpy as np
from cuerpo import cerca, normales


def encima(f, que, bajo, alto=.0055):
    z = dict(np.load(f)); X, T = z['X'].astype(float), z['T']; noms = [str(n) for n in z['piezas']]; tot = []
    for l in ('_i', '_d'):
        a = T[np.isin(z['pz'], [i for i, n in enumerate(noms) if n.startswith(que) and n.endswith(l)])]; m = T[np.isin(z['pz'], [i for i, n in enumerate(noms) if n.startswith(tuple(bajo)) and n.endswith(l)])]; ta = z['TV'][np.isin(z['pz'], [i for i, n in enumerate(noms) if n.startswith(que) and n.endswith(l)])]
        otros = np.unique(T[~np.isin(z['pz'], [i for i, n in enumerate(noms) if n.startswith(que)])]); v = np.unique(a); fijo = np.isin(v, otros); de = {p: i for i, p in enumerate(v)}; E = np.vstack([a[:, [0, 1]], a[:, [1, 2]], a[:, [2, 0]]]); L = np.concatenate([np.linalg.norm(z['V'][ta[:, i]] - z['V'][ta[:, j]], axis=1) for i, j in ((0, 1), (1, 2), (2, 0))]); E = np.vectorize(de.get)(E); P = X[v].copy(); N = normales(X, m); eje = X[np.unique(m)].mean(0)
        d = np.full(len(v), np.inf); d[fijo] = 0   # how far each point is from the seam, along the cloth
        for _ in range(60): np.minimum.at(d, E[:, 0], d[E[:, 1]] + L); np.minimum.at(d, E[:, 1], d[E[:, 0]] + L)
        h0 = .0012 + (alto - .0012) * np.clip(d / max(d.max(), 1e-6), 0, 1); g = np.zeros(len(v)); np.add.at(g, E[:, 0], 1); np.add.at(g, E[:, 1], 1)
        def alza(P): t, w, _ = cerca(P, X, m); q = (X[m[t]] * w[..., None]).sum(1); n = (N[m[t]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); return q, n, ((P - q) * n).sum(1)
        q, n, h = alza(P); J = v[fijo]; u, s_, vt = np.linalg.svd(X[np.unique(m)] - eje, full_matrices=False); r = q - eje; r -= (r @ vt[0])[:, None] * vt[0]; sg = np.sign((n * r).sum(1).mean()); antes = int((h[~fijo] * sg < 0).sum())
        for k in range(240):
            c = P[E[:, 1]] - P[E[:, 0]]; ln = np.linalg.norm(c, axis=1); c *= ((ln - L) / np.maximum(ln, 1e-9) * .5)[:, None]; D = np.zeros_like(P); np.add.at(D, E[:, 0], c); np.add.at(D, E[:, 1], -c); M = np.zeros_like(P); np.add.at(M, E[:, 0], P[E[:, 1]]); np.add.at(M, E[:, 1], P[E[:, 0]]); M = M / g[:, None] - P; D = D / g[:, None] * 1.6 + M * (.10 if k < 160 else .03); D[fijo] = 0; P += D
            if k % 3 == 0 or k > 225: q, n, h = alza(P); h = h * sg; n = n * sg; P += n * (np.maximum(h0 - h, 0) * ~fijo)[:, None]
        q, n, h = alza(P); ln = np.linalg.norm(P[E[:, 1]] - P[E[:, 0]], axis=1) / L; X[v] = P; tot.append(f'{que}{l}: {antes} of {(~fijo).sum()} points were under, now {int((h[~fijo] * sg < 0).sum())}; lengths kept 1/50/99 % {np.percentile(ln, [1, 50, 99]).round(3)}')
    z['X'] = X.astype(z['X'].dtype); np.savez(f, **z); print('   ' + '\n   '.join(tot))


if __name__ == '__main__': encima(sys.argv[1], sys.argv[2], sys.argv[3].split(','), float(sys.argv[4]) / 1000 if len(sys.argv) > 4 else .0055)
