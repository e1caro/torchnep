"""The body a garment is cut for: mesh at rest with its weights, the skeleton, and the poses the game puts it in.

  python cuerpo.py hazlo <body .npz V,F> <pose .json> <arrays of a part with weights> <out .npz>     body + smoothed skin weights + poses in one file
"""
import json, sys, numpy as np
from scipy.spatial import cKDTree, ConvexHull
from scipy.sparse import coo_matrix, diags


def vecinos(F, n):
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; return diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A


def normales(X, F):
    a, b, c = X[F[:, 0]], X[F[:, 1]], X[F[:, 2]]; n = np.cross(b - a, c - a); N = np.zeros_like(X)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def cerca(P, V, F, k=12):
    """nearest point on a mesh: triangle and weights"""
    C = V[F].mean(1); I = cKDTree(C).query(P, k=k)[1]; best = np.full(len(P), 1e9); T = np.zeros(len(P), int); W = np.zeros((len(P), 3))
    for j in range(k):
        t = I[:, j]; a, b, c = V[F[t, 0]], V[F[t, 1]], V[F[t, 2]]; w = bari(P, a, b, c); q = a * w[:, :1] + b * w[:, 1:2] + c * w[:, 2:]; d = np.linalg.norm(q - P, axis=1); m = d < best; best[m] = d[m]; T[m] = t[m]; W[m] = w[m]
    return T, W, best


def bari(P, a, b, c):
    """closest point of each triangle, as weights"""
    ab, ac, ap = b - a, c - a, P - a; dot = lambda x, y: (x * y).sum(1); d1, d2 = dot(ab, ap), dot(ac, ap); bp = P - b; d3, d4 = dot(ab, bp), dot(ac, bp); cp = P - c; d5, d6 = dot(ab, cp), dot(ac, cp); vc, vb, va = d1 * d4 - d3 * d2, d5 * d2 - d1 * d6, d3 * d6 - d5 * d4; e = 1e-20
    s = va + vb + vc; v, w = vb / (s + e), vc / (s + e); R = np.stack([1 - v - w, v, w], 1)
    m = (va <= 0) & (d4 - d3 >= 0) & (d5 - d6 >= 0); t = (d4 - d3) / (d4 - d3 + d5 - d6 + e); R[m] = np.stack([0 * t, 1 - t, t], 1)[m]
    m = (vb <= 0) & (d2 >= 0) & (d6 <= 0); t = d2 / (d2 - d6 + e); R[m] = np.stack([1 - t, 0 * t, t], 1)[m]
    m = (vc <= 0) & (d1 >= 0) & (d3 <= 0); t = d1 / (d1 - d3 + e); R[m] = np.stack([1 - t, t, 0 * t], 1)[m]
    R[(d1 <= 0) & (d2 <= 0)] = [1, 0, 0]; R[(d3 >= 0) & (d4 <= d3)] = [0, 1, 0]; R[(d6 >= 0) & (d5 <= d6)] = [0, 0, 1]; return R


class Cuerpo:
    def __init__(s, npz, pose='quieto', i=0):
        d = np.load(npz, allow_pickle=False); s.V0, s.F, s.W, s.rest, s.par = d['V'], d['F'], d['W'].astype(float), d['rest'], d['par']; s.nombres = [str(x) for x in d['names']]; s.quieto, s.anda = d['quieto'], d['anda']; s.pon((s.quieto if pose == 'quieto' else s.anda)[i] if pose != 'reposo' else np.tile(np.eye(4), (len(s.rest), 1, 1)))
    def pon(s, M): s.M = M; s.X = s.piel(s.V0, s.W, M); s.N = normales(s.X, s.F); s.J = {n.replace('Bip01_', ''): (M[i] @ s.rest[i])[:3, 3] for i, n in enumerate(s.nombres)}; s._a = {}; return s
    @staticmethod
    def piel(V, W, M): return np.einsum('ij,jkl,il->ik', W, M[:, :3], np.c_[V, np.ones(len(V))])
    def desnuda(s, X, W):
        """back from the pose to rest, with the same weights"""
        A = np.einsum('ij,jkl->ikl', W, s.M); return np.linalg.solve(A, np.c_[X, np.ones(len(X))][..., None])[:, :3, 0]
    def pesos(s, P, solo=None):
        T, w, d = cerca(P, s.X, s.F); return (s.W[s.F[T]] * w[..., None]).sum(1), d
    def grupo(s, *k): return s.W[:, [i for i, n in enumerate(s.nombres) if any(q in n for q in k)]].sum(1)
    def corte(s, y, brazos=False):
        """points where the body is cut by a height (without arms unless asked)"""
        if not hasattr(s, '_br') or s._br[0] is not s.X: s._br = (s.X, s.grupo('UpperArm', 'Forearm', 'Hand', 'Finger'))
        X, F = s.X, s.F
        if not brazos: F = F[(s._br[1][F] < .5).all(1)]
        F = F[(X[F, 1].min(1) <= y) & (X[F, 1].max(1) >= y)]; out = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            p, q = X[F[:, a]], X[F[:, b]]; m = (p[:, 1] - y) * (q[:, 1] - y) < 0; t = (y - p[m, 1]) / (q[m, 1] - p[m, 1]); out.append(p[m] + (q[m] - p[m]) * t[:, None])
        return np.vstack(out)[:, [0, 2]]
    def anillo(s, y, brazos=False, d=.02):
        """convex outline at a height, pushed out by d, from the front (angle 0) to the person's left: points, length along it, angle"""
        k = (round(float(y), 3), bool(brazos), d)
        if k in s._a: return s._a[k]
        P = s.corte(min(max(y, .03), s.X[:, 1].max() - .02), brazos); c = np.array([0, s.J['Spine2'][2] if y > 1 else s.J['Pelvis'][2]]); H = P[ConvexHull(P).vertices]; a = np.linspace(0, 2 * np.pi, 721); u = np.c_[np.sin(a), np.cos(a)]; h = (u @ (H - c).T).max(1) + d
        dh = np.gradient(h, a); q = c + h[:, None] * u + dh[:, None] * np.c_[np.cos(a), -np.sin(a)]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; g = np.unwrap(np.arctan2(q[:, 0] - c[0], q[:, 1] - c[1])); g -= g[0]; s._a[k] = (q, L, np.maximum.accumulate(g + 1e-9 * np.arange(len(g)))); return s._a[k]
    def talle(s, y, brazos=False): return s.anillo(y, brazos, 0.)[1][-1]


def HN(P): return P['rest'][P['names'].index('Bip01_Neck')][13]


def hazlo(npz, pose, piezas, out):
    d = np.load(npz); V, F = d['V'].astype(float), d['F']; P = json.load(open(pose)); n = len(P['names']); m = lambda L: np.array(L).reshape(*np.shape(L)[:-1], 4, 4).swapaxes(-1, -2); A, B = [], []
    for q in piezas.split(','):
        r = lambda k, t=np.float32: np.fromfile(f'{q}_{k}.bin', t); a = r('pos').reshape(-1, 3); j = r('joints').reshape(-1, 4).astype(int); w = r('weights').reshape(-1, 4); W = np.zeros((len(a), n)); np.add.at(W, (np.arange(len(a))[:, None], j), w); A.append(a); B.append(W)
    A, B = np.vstack(A), np.vstack(B); D, I = cKDTree(A).query(V, k=6); w = 1 / (D + .004) ** 2; w /= w.sum(1, keepdims=True); W = (B[I] * w[..., None]).sum(1); L = vecinos(F, len(V))
    for _ in range(12): W = .5 * W + .5 * (L @ W)
    # the pockets and lumps of what the donors wore are ironed out; hands, feet and head stay
    K = vecinos(F, len(V)); g = W[:, [i for i, q in enumerate(P['names']) if any(z in q for z in ('Hand', 'Finger', 'Foot', 'Toe', 'Head'))]].sum(1); g = 1 - np.clip(g * 2, 0, 1); X = V.copy()
    for _ in range(25): X = X + (.5 * g)[:, None] * (K @ X - X); X = X - (.52 * g)[:, None] * (K @ X - X)
    q = np.clip(1 - np.linalg.norm((X - [0, HN(P), -.05]) / [.12, .075, .10], axis=1), 0, 1) ** .5
    for _ in range(60): X = X + (.5 * q)[:, None] * (K @ X - X)
    W[W < .004] = 0; W /= W.sum(1, keepdims=True); np.savez_compressed(out, V=X, F=F, W=W.astype(np.float32), rest=m(P['rest']), par=np.array(P['parent']), names=np.array(P['names']), quieto=m(P['quieto']), anda=m(P['anda']), escala=np.array(P['scale'])); c = Cuerpo(out); print(out, len(V), 'height', X[:, 1].max().round(3), 'hands', c.J['L_Hand'].round(3), c.J['R_Hand'].round(3), 'girth chest/waist/hip', *[round(c.talle(y), 3) for y in (1.32, 1.1, .95)])


if __name__ == '__main__': hazlo(*sys.argv[2:])
