# Arrays of a part (from saca.mjs), the skeleton at rest, and small mesh tools.
import json, os
import numpy as np
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import connected_components
F32 = np.float32
HERE = os.path.dirname(os.path.abspath(__file__)).replace(os.sep, '/')
PEOPLE = os.path.normpath(HERE + '/../../assets/people')

class Part: pass

def load(d, key):
    p = Part(); rd = lambda k, t=F32: np.fromfile(f'{d}/{key}_{k}.bin', t); p.key = key
    p.pos = rd('pos').reshape(-1, 3).astype(float); p.nrm = rd('nrm').reshape(-1, 3).astype(float); p.nrm /= np.linalg.norm(p.nrm, axis=1, keepdims=True) + 1e-12
    p.uv = rd('uv').reshape(-1, 2).astype(float); p.idx = rd('idx', np.uint32).reshape(-1, 3).astype(np.int64); p.J = rd('joints').reshape(-1, 4).astype(int); p.W = rd('weights').reshape(-1, 4).astype(float); p.W /= p.W.sum(1, keepdims=True)
    m = json.load(open(d + '/meta.json'))[key]; p.meta = m; p.morph = {k: rd('m_' + k).reshape(-1, 3).astype(float) for k in m['morphs']}; p.col = rd('col').reshape(-1, m['color']).astype(float) if m['color'] else None
    return p

def save(p, d, key, tex, extra=None):
    os.makedirs(d, exist_ok=True); w = lambda k, a, t=F32: np.asarray(a, t).tofile(f'{d}/{key}_{k}.bin')
    w('pos', p.pos); w('nrm', p.nrm); w('uv', p.uv); w('idx', p.idx, np.uint32); w('joints', p.J); w('weights', p.W)
    for k, v in p.morph.items(): w('m_' + k, v)
    if p.col is not None: w('col', p.col)
    f = d + '/meta.json'; M = json.load(open(f)) if os.path.exists(f) else {}; M[key] = dict(morphs=list(p.morph), color=0 if p.col is None else p.col.shape[1], tex=tex, **(extra or {})); json.dump(M, open(f, 'w'))

def quat(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])

class Rig:
    def __init__(s, sex, head=None):
        R = json.load(open(PEOPLE + '/rigs.json')); r = R[sex]; s.names = [n.replace('Bip01 ', '') for n in r['joints']]; s.id = {n: i for i, n in enumerate(s.names)}; s.parent = r['parent']; n = len(s.names); s.R = [None] * n; s.P = np.zeros((n, 3)); s.t = r['t']; s.q = r['q']
        face = {k.replace('Bip01 ', ''): v for k, v in (R['heads'].get(head) or {}).items()}
        def go(i):
            t = np.array(face.get(s.names[i], r['t'][i]), float); q = quat(r['q'][i]); p = s.parent[i]
            if p >= 0:
                if s.R[p] is None: go(p)
                s.P[i] = s.R[p] @ t + s.P[p]; s.R[i] = s.R[p] @ q
            else: s.P[i] = t; s.R[i] = q
        for i in range(n):
            if s.R[i] is None: go(i)
    def __getitem__(s, k): return s.P[s.id[k]]

def weld(pos, eps=2e-5):
    """Which point each vertex is, without the splits of the picture's seams."""
    k = np.round(pos / eps).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return inv.ravel(), i

def islands(n, F):
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]]]); g = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)); return connected_components(g, directed=False)[1]

def fnormals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return n

def vnormals(P, F, n=None):
    """Angle-weighted normals of the points."""
    fn = fnormals(P, F); l = np.linalg.norm(fn, axis=1, keepdims=True); u = fn / (l + 1e-20); N = np.zeros_like(P)
    for k in range(3):
        a = P[F[:, (k + 1) % 3]] - P[F[:, k]]; b = P[F[:, (k + 2) % 3]] - P[F[:, k]]; c = (a * b).sum(1) / (np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1) + 1e-20); w = np.arccos(np.clip(c, -1, 1))[:, None]
        for j in range(3): N[:, j] += np.bincount(F[:, k], (u * w)[:, j], len(P))
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20)

def raster(uv, F, S, pad=0.0):
    """Which triangle covers each pixel of an S x S picture, and where in it. Works on groups of triangles of alike size."""
    tri = np.full(S * S, -1, np.int32); bar = np.zeros((S * S, 2), F32); q = uv[F] * S - .5; lo = np.maximum(np.floor(q.min(1) - pad), 0).astype(int); hi = np.minimum(np.ceil(q.max(1) + pad), S - 1).astype(int); size = (hi - lo).max(1) + 1; ok = (hi >= lo).all(1)
    e1 = q[:, 1] - q[:, 0]; e2 = q[:, 2] - q[:, 0]; D = e1[:, 0] * e2[:, 1] - e2[:, 0] * e1[:, 1]; ok &= abs(D) > 1e-9; b = 4
    while True:
        k = np.nonzero(ok & (size <= b) & (size > b // 2 if b > 4 else True))[0]; g = np.stack(np.meshgrid(np.arange(b), np.arange(b)), -1).reshape(-1, 2)
        for c in range(0, len(k), max(1, 6000000 // (b * b))):
            i = k[c:c + max(1, 6000000 // (b * b))]; X = lo[i][:, None] + g[None]; r = X - q[i, 0][:, None]; v = (r[..., 0] * e2[i, 1][:, None] - e2[i, 0][:, None] * r[..., 1]) / D[i][:, None]; w = (e1[i, 0][:, None] * r[..., 1] - r[..., 0] * e1[i, 1][:, None]) / D[i][:, None]; e = pad / np.sqrt(abs(D[i]))[:, None]
            m = (v >= -e) & (w >= -e) & (v + w <= 1 + e) & (X[..., 0] < S) & (X[..., 1] < S); a, j = np.nonzero(m); at = X[a, j, 1] * S + X[a, j, 0]; inner = (v[a, j] >= 0) & (w[a, j] >= 0) & (v[a, j] + w[a, j] <= 1)
            for sel in ([~inner & (tri[at] < 0), inner] if pad else [inner]): tri[at[sel]] = i[a[sel]]; bar[at[sel]] = np.stack([v[a, j][sel], w[a, j][sel]], -1)
        if b > S: break
        b *= 2
    return tri, bar

def mixv(a, F, tri, bar):
    """A value of each vertex, at pixels."""
    f = F[tri]; v, w = bar[:, :1], bar[:, 1:]; A = a if a.ndim > 1 else a[:, None]; r = A[f[:, 0]] * (1 - v - w) + A[f[:, 1]] * v + A[f[:, 2]] * w; return r if a.ndim > 1 else r[:, 0]

def frames(P, N, uv, F, tri, bar):
    """The tangent frame three.js uses at each pixel when a mesh brings no tangents: the ways u and v grow, laid on the surface."""
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; d1, d2 = uv[F[:, 1]] - uv[F[:, 0]], uv[F[:, 2]] - uv[F[:, 0]]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(abs(det) < 1e-14, 1e-14, det); fn = np.cross(e1, e2); A2 = (fn * fn).sum(1)[:, None] + 1e-30
    gu = np.cross(e2, fn) * d1[:, :1] + np.cross(fn, e1) * d2[:, :1]; gv = np.cross(e2, fn) * d1[:, 1:] + np.cross(fn, e1) * d2[:, 1:]; gu, gv = gu / A2, gv / A2          # gradients of u and v over the face
    n = mixv(N, F, tri, bar); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-20; T, B = gu[tri], gv[tri]; T = T - n * (T * n).sum(1, keepdims=True); B = B - n * (B * n).sum(1, keepdims=True); k = np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)))[:, None] + 1e-20; return T / k, B / k, n

def encode(want, T, B, n):
    """Object-space normals -> what the picture must hold (x, y, z)."""
    M = np.stack([T, B, n], -1); d = np.linalg.det(M); bad = abs(d) < .02; M[bad] = np.eye(3); s = np.linalg.solve(M, want[..., None])[..., 0]; s[bad] = [0, 0, 1]; z = np.maximum(s[:, 2:], .08); s = np.concatenate([s[:, :2], z], 1); return s / np.linalg.norm(s, axis=1, keepdims=True)

def spread(img, on, r=16):
    """The colours of the charts run out over the gaps between them."""
    from scipy.ndimage import distance_transform_edt
    d, i = distance_transform_edt(~on, return_indices=True); o = img[i[0], i[1]]; return o
