"""Step 2: from a likely face to this very person. The fit of ajusta.py is a face that scans could give; here it bends, as thick rubber would, towards the head of today:
its long nose, its jaw, its mouth come over, its old creases and flat places do not."""
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import factorized
from scipy.spatial import cKDTree
from PIL import Image
from ajusta import fit, place, marks_today, skin_of
from comun import *


def bend(I, X, h, soft=40., reach=9., most=7., rounds=5, marks=1., where=None):
    """X (V,3) mm -> bent. soft: how stiff the rubber is (more = only the broad shape). most: no point goes further than this."""
    n = 11248; T = I.tris('face', 'head'); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); L0 = np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1); w = 1 / np.maximum(L0, .5)
    A = sp.coo_matrix((np.r_[w, w], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A; ar = np.zeros(n); a = np.linalg.norm(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]), axis=1) / 6
    for k in range(3): np.add.at(ar, T[:, k], a)
    Mi = sp.diags(1 / np.maximum(ar, .05)); B = L.T @ Mi @ L                                                                      # bending, whatever the size of the mesh
    Q, Nq = skin_of(h); tree = cKDTree(Q); P0 = X[:n]; ey = np.array([X[a:b].mean(0) for a, b in ((21451, 22221), (23021, 23791))]); near = np.min([np.linalg.norm((P0 - e) * [1, 1.25, 1], axis=1) for e in ey], 0); hold = 1 - step(15.5, 27, near)      # the eyes stay as they are, lids and all
    ear = (np.abs(P0[:, 0]) > 62) & (P0[:, 2] < -30); back = (P0[:, 1] < -118) | (P0[:, 1] > 75) | (P0[:, 2] < -75); d = np.zeros((n, 3)); lm = marks_today(h); fix = {30: 1.2, 48: 1., 54: 1., 62: 1., 8: .7} if marks else {}; li = [I.lm[k] for k in fix]
    like = np.ones(n)
    for c, r, v in where or (): like += (v - 1) * np.exp(-(((P0 - np.array(c) * np.where(P0[:, :1] < 0, [-1, 1, 1], [1, 1, 1])) / np.array(r)) ** 2).sum(1))      # places that keep to the likely face
    like = np.maximum(like, 0)
    for it in range(rounds):
        Y = P0 + d; N = normals(Y, T); dist, j = tree.query(Y, k=8); ok = np.einsum('ijk,ik->ij', Nq[j], N) > .5; dd = np.where(ok, dist, 1e3); b = np.argmin(dd, 1); r = np.arange(n); g = (dd[r, b] < reach) & ~ear & ~back; c, m = Q[j[r, b]], Nq[j[r, b]]
        W = ar * g * (1 - hold) * like / (1 + (dd[r, b] / 5) ** 2); t = np.einsum('ij,ij->i', m, c - P0)
        R = sp.bmat([[sp.diags(W * m[:, a] * m[:, b2]) for b2 in range(3)] for a in range(3)]); H = sp.block_diag([soft ** 2 * B] * 3) + R + sp.diags(np.tile(hold * 400. + .002 + back * ar * .15 + ear * ar * .02, 3)); y = np.concatenate([W * m[:, a] * t for a in range(3)])
        if marks:
            for k, i in zip(fix, li):
                for a in range(3): v = marks * fix[k] * 60; H = H + sp.coo_matrix(([v], ([i + a * n], [i + a * n])), (3 * n, 3 * n)); y[i + a * n] += v * (lm[k][a] - P0[i, a])
        d = factorized(H.tocsc())(y).reshape(3, n).T; l = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(1, most * np.tanh(l / most) / np.maximum(l, 1e-9))
    return X + follow(I, X, d)


def follow(I, X, d):
    """What lies under the skin goes where the skin goes: d for the 11,248 points of the skin -> d for all."""
    out = np.zeros_like(X); n = len(d); out[:n] = d; face = np.arange(9409); t = cKDTree(X[face])
    for k in ('mouth', 'sockL', 'sockR'): a, b = I.R[k]; s, j = t.query(X[a:b], k=12); w = np.exp(-(s / 6) ** 2) + 1e-6 / (1 + s ** 2); out[a:b] = (d[face][j] * w[..., None]).sum(1) / w.sum(1)[:, None]
    lips = X[I.lm[[48, 51, 54, 57]]].mean(0); f = face[np.linalg.norm((X[face] - lips) * [1, 1, .6], axis=1) < 34]; up = f[X[f][:, 1] > lips[1]]; lo = f[X[f][:, 1] < lips[1] - 6]
    U, D = np.array([d[q].mean(0) for q in (up, lo)]); T = np.r_[17039:19247]; B = np.r_[19247:21451]; out[T] = U; out[B] = D; g = np.arange(14062, 17039); s = np.clip((X[g][:, 1] - (X[T][:, 1].min() + X[B][:, 1].max()) / 2) / 8 + .5, 0, 1)[:, None]; out[g] = U * s + D * (1 - s)      # teeth and gums keep their form: the two jaws move whole
    for k in ('eyeL', 'wetL', 'blendL', 'occL', 'lashL', 'eyeR', 'wetR', 'blendR', 'occR', 'lashR'): a, b = I.R[k]; ey = X[slice(*I.R['eye' + k[-1]])].mean(0); j = np.argsort(np.linalg.norm(X[face] - ey - [0, 0, 14], axis=1))[:60]; out[a:b] = d[face][j].mean(0) if 'lash' not in k else 0
    for k in ('lashL', 'lashR'): a, b = I.R[k]; s, j = t.query(X[a:b], k=6); w = 1 / (s + .3); out[a:b] = (d[face][j] * w[..., None]).sum(1) / w.sum(1)[:, None]
    return out


@__import__('functools').lru_cache(None)
def body(sex):
    """The body under the clothes (cuerpos): points in metres and normals. The same for all of one sex."""
    n = 'espe' if sex else 'ortiz'; g = glb(f"{os.environ.get('CUERPOS', 'C:/Users/javic/Apps/llavise-tools/out/cuerpos/base')}/{n}.glb")['cuerpo_debajo']; P = g['POSITION'].astype(float); return P, normals(P, g['indices'])


def bust(I, X, h, soft=34., rounds=6):
    """Neck and breast go where the neck of today went, for the clothes are cut round it; what is further out lies just under the body's own surface."""
    n = 11248; T = I.tris('face', 'head'); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); w = 1 / np.maximum(np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1), .5); A = sp.coo_matrix((np.r_[w, w], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A
    ar = np.zeros(n); a = np.linalg.norm(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]), axis=1) / 6
    for k in range(3): np.add.at(ar, T[:, k], a)
    B = L.T @ sp.diags(1 / np.maximum(ar, .05)) @ L; P0 = X[:n]; P, N = h.pos, h.nrm / np.linalg.norm(h.nrm, axis=1, keepdims=True); hair = np.asarray(Image.open(h.dir + '/head_r.png').convert('RGB').resize((512, 512)))[..., 0]; u, v = np.clip(h.uv.T * 511, 0, 511).astype(int)
    k = h.skin & (P[:, 1] < -108) & ((hair[v, u] < 90) | (P[:, 1] < -150)); t1 = cKDTree(P[k]); Q1, N1 = P[k], N[k]; b, bn = body(h.fem); Q2 = (b - h.o) * 1000 - 4 * bn; k = (Q2[:, 1] < -140) & (Q2[:, 1] > -420); Q2, N2 = Q2[k], bn[k]; t2 = cKDTree(Q2)
    chin = X[I.lm[8]]; free = step(-92, -135, P0[:, 1] + .35 * np.minimum(0, P0[:, 2] + 60) * 0 - (chin[1] + 100)); d = np.zeros((n, 3))      # the jaw does not move
    for it in range(rounds):
        Y = P0 + d; M = normals(Y, T); s, j = t1.query(Y, k=8); ok = np.einsum('ijk,ik->ij', N1[j], M) > .3; s = np.where(ok, s, 1e3); b = np.argmin(s, 1); r = np.arange(n); g1 = s[r, b] < 16; c, m = Q1[j[r, b]], N1[j[r, b]]
        s2, j2 = t2.query(Y); g2 = ~g1 & (Y[:, 1] < -165); c = np.where(g2[:, None], Q2[j2], c); m = np.where(g2[:, None], N2[j2], m); W = ar * free * (g1 * 1. + g2 * .6); t = np.einsum('ij,ij->i', m, c - P0)
        R = sp.bmat([[sp.diags(W * m[:, a] * m[:, q]) for q in range(3)] for a in range(3)]); H = sp.block_diag([soft ** 2 * B] * 3) + R + sp.diags(np.tile((1 - free) ** 2 * 300 + .004, 3)); d = factorized(H.tocsc())(np.concatenate([W * m[:, a] * t for a in range(3)])).reshape(3, n).T
    out = X.copy(); out[:n] += d; return out
