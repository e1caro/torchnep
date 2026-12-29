"""python mira.py <drape.npz>   numbers that tell a good drape from a bad one"""
import sys, numpy as np
q = np.load(sys.argv[1]); X, T, V, TV = q['X'], q['T'], q['V'], q['TV']; r = np.concatenate([np.linalg.norm(X[T[:, a]] - X[T[:, b]], axis=1) / np.linalg.norm(V[TV[:, a]] - V[TV[:, b]], axis=1) for a, b in ((0, 1), (1, 2), (2, 0))])
u, c = np.unique(np.floor(X / .04).astype(int), axis=0, return_counts=True); p = np.percentile(r, [1, 50, 99]); bola = c.max() / np.median(c); mal = []
if bola > 12: mal.append('a ball of cloth: something pulls it to one place')
if not .97 < p[1] < 1.03: mal.append('the whole cloth is stretched or squeezed')
if p[2] > 1.15: mal.append('part of it is stretched: too tight, or caught')
if not np.isfinite(X).all(): mal.append('it blew up')
print(f"{sys.argv[1].split('/')[-1]:24s} {len(X)} points, y {X[:, 1].min():.2f} to {X[:, 1].max():.2f}; length kept 1/50/99 %: {p[0]:.3f} {p[1]:.3f} {p[2]:.3f}; fullest 4 cm cell {bola:.1f} times the middle one ->", '; '.join(mal) or 'numbers fine, now look at the picture')
