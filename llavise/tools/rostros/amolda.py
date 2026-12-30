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
    n = 'espe' if sex else 'ortiz'; g = glb(f"{os.environ.get('CUERPOS', os.path.expanduser('~/Apps/llavise-tools/out/cuerpos/base'))}/{n}.glb")['cuerpo_debajo']; P = g['POSITION'].astype(float); return P, normals(P, g['indices'])


@__import__('functools').lru_cache(None)
def ring(sex):
    """The edge where head and body meet, the same for all of one sex: points of the common mesh (their numbers in malla.npz), where each lies on the body (metres), its normal, and the weights of the body there (in the order of rigs.json)."""
    z = np.load(TALLER + '/malla.npz'); i = np.flatnonzero(z['t'] > 0); a, b, t = z['a'][i], z['b'][i], z['t'][i][:, None]; I = Ict(); o = Hoy('espe' if sex else 'ortiz').o; p = ((I.mean[a] * (1 - t) + I.mean[b] * t) - [0, 36.0158, 79.823]) * (1. if sex else 1.02)
    B, N = body(sex); q = p / 1000 + o
    n = 'espe' if sex else 'ortiz'; g = glb(f"{os.environ.get('CUERPOS', os.path.expanduser('~/Apps/llavise-tools/out/cuerpos/base'))}/{n}.glb")['cuerpo_debajo']; T = g['indices']; J = rigs()['f']['joints']; W = np.zeros((len(B), 80)); m = np.array([J.index(x) if x in J else 0 for x in g['joints']]); np.add.at(W, (np.arange(len(B))[:, None], m[g['JOINTS_0'].astype(int)]), g['WEIGHTS_0'])
    c, f, w = nearest(B, T, q); return i, c, unit((N[T[f]] * w[..., None]).sum(1)), (W[T[f]] * w[..., None]).sum(1)


unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def nearest(V, T, q, k=24):
    """Nearest point of a mesh: where, which triangle, its three shares."""
    t = cKDTree(V[T].mean(1)); j = t.query(q, k=k)[1]; A, B, C = (V[T[j]][:, :, i] for i in range(3)); p = q[:, None]; ab, ac, ap = B - A, C - A, p - A; d = lambda x, y: (x * y).sum(-1); d00, d01, d11, d20, d21 = d(ab, ab), d(ab, ac), d(ac, ac), d(ap, ab), d(ap, ac); D = np.maximum(d00 * d11 - d01 * d01, 1e-20); v, w = (d11 * d20 - d01 * d21) / D, (d00 * d21 - d01 * d20) / D
    inside = (v >= 0) & (w >= 0) & (v + w <= 1); cand = [np.stack([1 - v - w, v, w], -1)]
    s = np.clip(d20 / np.maximum(d00, 1e-20), 0, 1); cand.append(np.stack([1 - s, s, 0 * s], -1)); s = np.clip(d21 / np.maximum(d11, 1e-20), 0, 1); cand.append(np.stack([1 - s, 0 * s, s], -1)); bc = C - B; s = np.clip(d(p - B, bc) / np.maximum(d(bc, bc), 1e-20), 0, 1); cand.append(np.stack([0 * s, 1 - s, s], -1))
    S = np.stack(cand, 2); P = S[..., :1] * A[:, :, None] + S[..., 1:2] * B[:, :, None] + S[..., 2:] * C[:, :, None]; e = np.linalg.norm(P - p[:, :, None], axis=-1); e[:, :, 0] = np.where(inside, e[:, :, 0], 1e9); r = np.arange(len(q)); f = e.reshape(len(q), -1).argmin(1); a, b = f // 4, f % 4; return P[r, a, b], j[r, a], S[r, a, b]


def neck(P, k, y0=-112, y1=-185):
    """A thinner or thicker neck, about its own middle at every height. P: points of skin."""
    n = (P[:, 1] < y0 + 12) & (P[:, 1] > -235); d = np.zeros_like(P); ys = np.arange(-230, -90, 10); c = []
    for y in ys: q = P[n & (np.abs(P[:, 1] - y) < 9) & (np.abs(P[:, 0]) < 60)]; c.append(q[:, 2].mean() if len(q) else -70)
    m = np.interp(P[:, 1], ys, c); w = step(y0 + 12, y0 - 16, P[:, 1] + .45 * np.clip(-P[:, 2] - 20, 0, 60)) * step(y1 - 25, y1 + 12, P[:, 1]) * step(95, 65, np.abs(P[:, 0])); d[:, 0] = P[:, 0] * (k - 1) * w; d[:, 2] = (P[:, 2] - m) * (k - 1) * w; return P + d


def bust(I, X, h, thin=1., soft=34., rounds=6):
    """Neck and breast go where the neck of today went, for the clothes are cut round it; what is further out lies just under the body's own surface."""
    n = 11248; T = I.tris('face', 'head'); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); w = 1 / np.maximum(np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1), .5); A = sp.coo_matrix((np.r_[w, w], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A
    ar = np.zeros(n); a = np.linalg.norm(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]), axis=1) / 6
    for k in range(3): np.add.at(ar, T[:, k], a)
    B = L.T @ sp.diags(1 / np.maximum(ar, .05)) @ L; P0 = X[:n]; P, N = h.pos, h.nrm / np.linalg.norm(h.nrm, axis=1, keepdims=True); hair = np.asarray(Image.open(h.dir + '/head_r.png').convert('RGB').resize((512, 512)))[..., 0]; u, v = np.clip(h.uv.T * 511, 0, 511).astype(int)
    k = h.skin & (P[:, 1] < -108) & ((hair[v, u] < 90) | (P[:, 1] < -150)); Q1, N1 = neck(P[k], thin), N[k]; t1 = cKDTree(Q1); X = X.copy(); X[:n] = neck(X[:n], thin); P0 = X[:n]; b, bn = body(h.fem); Q2 = (b - h.o) * 1000 - 1.5 * bn; k = (Q2[:, 1] < -140) & (Q2[:, 1] > -420); Q2, N2 = Q2[k], bn[k]; t2 = cKDTree(Q2)
    chin = X[I.lm[8]]; free = step(-92, -135, P0[:, 1] + .35 * np.minimum(0, P0[:, 2] + 60) * 0 - (chin[1] + 100)); d = np.zeros((n, 3))      # the jaw does not move
    z = np.load(TALLER + '/malla.npz'); ri, rc = ring(h.fem)[:2]; m0 = len(ri); G = sp.csr_matrix((np.r_[1 - z['t'][ri], z['t'][ri]], (np.r_[np.arange(m0), np.arange(m0)], np.r_[z['a'][ri], z['b'][ri]])), (m0, n)); rt = (rc - h.o) * 1000 - G @ P0; GG = 300. * (G.T @ G); gt = 300. * (G.T @ rt)      # the edge lies on the body
    for it in range(rounds):
        Y = P0 + d; M = normals(Y, T); s, j = t1.query(Y, k=8); ok = np.einsum('ijk,ik->ij', N1[j], M) > .3; s = np.where(ok, s, 1e3); b = np.argmin(s, 1); r = np.arange(n); g1 = s[r, b] < 16; c, m = Q1[j[r, b]], N1[j[r, b]]
        s2, j2 = t2.query(Y); g2 = ~g1 & (Y[:, 1] < -165); c = np.where(g2[:, None], Q2[j2], c); m = np.where(g2[:, None], N2[j2], m); W = ar * free * (g1 * 1. + g2 * .6); t = np.einsum('ij,ij->i', m, c - P0)
        R = sp.bmat([[sp.diags(W * m[:, a] * m[:, q]) for q in range(3)] for a in range(3)]); H = sp.block_diag([soft ** 2 * B] * 3) + R + sp.diags(np.tile((1 - free) ** 2 * 300 + .004, 3)) + sp.block_diag([GG] * 3); d = factorized(H.tocsc())(np.concatenate([W * m[:, a] * t + gt[:, a] for a in range(3)])).reshape(3, n).T
    out = X.copy(); out[:n] += d; return out
