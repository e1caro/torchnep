# From today's mesh to the dense one: curved subdivision, the relief of its normal map turned into real shape, more carving on top (talla_*.py), and new maps baked for the reduced mesh.
import sys, os, time, subprocess
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.sparse import coo_matrix, diags, eye
from scipy.sparse.linalg import cg, spsolve
from malla import *

def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def subdivide(p, k):
    """Every triangle becomes k x k on a curved patch (PN triangles). Watertight: what lies on an edge depends only on that edge. Keeps for each new vertex the three old ones and their shares."""
    w, fi = weld(p.pos); n = len(fi); P = p.pos[fi]; N = np.zeros((n, 3)); np.add.at(N, w, p.nrm); c = np.bincount(w, minlength=n); l = np.linalg.norm(N, axis=1); N /= l[:, None] + 1e-12; soft = st(.72, .93, l / c)       # hard edges stay hard
    F = p.idx; F = F[(w[F[:, 0]] != w[F[:, 1]]) & (w[F[:, 1]] != w[F[:, 2]]) & (w[F[:, 2]] != w[F[:, 0]])]; m = len(F)
    ij = np.array([(i, j) for i in range(k + 1) for j in range(k + 1 - i)]); B = np.column_stack([k - ij.sum(1), ij[:, 0], ij[:, 1]]); nb = len(B); at = {(i, j): q for q, (i, j) in enumerate(map(tuple, ij))}; T = []
    for i in range(k):
        for j in range(k - i):
            T.append((at[i, j], at[i + 1, j], at[i, j + 1]))
            if i + j < k - 1: T.append((at[i + 1, j], at[i + 1, j + 1], at[i, j + 1]))
    T = np.array(T)
    def keys(V):                                                                               # one name for each place: corner, edge or inside
        K = np.zeros((m, nb, 4), np.int64)
        for q, b in enumerate(B):
            z = np.nonzero(b)[0]
            if len(z) == 1: K[:, q] = np.stack([V[:, z[0]], V[:, z[0]], np.zeros(m), np.zeros(m)], -1)
            elif len(z) == 2: a, c = V[:, z[0]], V[:, z[1]]; s = a < c; K[:, q] = np.stack([np.where(s, a, c), np.where(s, c, a), np.where(s, b[z[0]], b[z[1]]), np.zeros(m)], -1)
            else: K[:, q] = np.stack([np.full(m, -1), np.arange(m), np.full(m, q), np.full(m, 1)], -1)
        _, first, inv = np.unique(K.reshape(-1, 4), axis=0, return_index=True, return_inverse=True); return first, inv.ravel()
    fv, iv = keys(F); fp, ip = keys(w[F]); own = np.repeat(np.arange(m), nb); sh = np.tile(B / k, (m, 1)); G = iv.reshape(m, nb)[:, T].reshape(-1, 3)
    # the patch: linear part and what the normals add
    def curve(X, tri, b):
        q = w[F[tri]]; V = [X[q[:, i]] for i in range(3)]; nn = [N[q[:, i]] for i in range(3)]; s = [soft[q[:, i]] for i in range(3)]; o = sum(V[i] * b[:, i:i + 1] for i in range(3)); cen = 0; E = {}
        for i in range(3):
            for j in range(3):
                if i != j: d = V[j] - V[i]; E[i, j] = -(d * nn[i]).sum(1, keepdims=True) * nn[i] / 3 * s[i][:, None]                                       # how far the control point next to i leaves the chord
        for i in range(3):
            for j in range(3):
                if i != j: o = o + 3 * (b[:, i] ** 2 * b[:, j])[:, None] * E[i, j]
        cen = sum(E.values()) / 4; return o + 6 * (b[:, 0] * b[:, 1] * b[:, 2])[:, None] * cen
    d = Part(); d.idx = G; d.src = F[own[fv]]; d.share = sh[fv]; pid = ip[fv]; d.pid = pid; d.P = curve(P, own[fp], sh[fp]); d.pos = d.P[pid]; mix_ = lambda a: sum(a[d.src[:, i]] * d.share[:, i:i + 1] for i in range(3)); d.uv = mix_(p.uv); q = mix_(p.nrm); d.nrm = q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-12)
    d.morph = {a: curve(v[fi], own[fp], sh[fp]) for a, v in p.morph.items()}; d.col = mix_(p.col) if p.col is not None else None
    # weights: shares of the old ones, on the welded points, so that nothing opens along a seam
    nj = int(p.J.max()) + 1; D = coo_matrix((p.W.ravel(), (np.repeat(np.arange(len(p.pos)), 4), p.J.ravel())), (len(p.pos), nj)).tocsr(); S = coo_matrix((d.share.ravel(), (np.repeat(np.arange(len(d.pos)), 3), d.src.ravel())), (len(d.pos), len(p.pos))).tocsr(); A = coo_matrix((np.ones(len(pid)), (pid, np.arange(len(pid)))), (len(d.P), len(pid))).tocsr(); cnt = np.bincount(pid)[:, None]; d.w = np.asarray((A @ (S @ D)).todense()) / cnt; d.F = pid[G]; ok = (d.F[:, 0] != d.F[:, 1]) & (d.F[:, 1] != d.F[:, 2]) & (d.F[:, 0] != d.F[:, 2]); d.idx, d.F = d.idx[ok], d.F[ok]; d.tri = np.repeat(np.arange(m), len(T))[ok]; d.low = F; d.corner = iv.reshape(m, nb)[:, [at[0, 0], at[k, 0], at[0, k]]]; return d

def leave(d, m):
    """The old triangles where m says so (pieces that were modelled finely by hand): no new points there."""
    ok = ~m[d.tri]; i = np.nonzero(m)[0]; d.idx = np.vstack([d.idx[ok], d.corner[i]]); d.tri = np.r_[d.tri[ok], i]; d.F = d.pid[d.idx]

def room(d, N, r=.012, k=28):
    """How far each point is from another layer of cloth, above or below it, or from the other side of a hem."""
    from scipy.spatial import cKDTree
    use = np.unique(d.F); P = d.P[use]; D, I = cKDTree(P).query(P, k=k, distance_upper_bound=r, workers=-1); I = np.where(I == len(P), 0, I); v = P[I] - P[:, None]; h = np.abs((v * N[use][:, None]).sum(-1)); D = np.where(np.isfinite(D), D, 1); g = np.where(h > .5 * D, D, 1.0); g[:, 0] = 1; g = g.min(1)
    for _ in range(3): g = np.minimum(g, (g[I] + D).min(1))                                      # the rim of a hem has nothing above or below it, but what is next to it does
    o = np.ones(len(d.P)); o[use] = g; return o

def edges(F, n):
    E = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); return u, c

def smooth_weights(d, rig, names, rounds=6):
    """Shares of the bones eased where the body folds most: armpits, groin, between the legs of a skirt."""
    E, c = edges(d.F, len(d.P)); n = len(d.P); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; g = np.zeros(n)
    for b, r in names: g = np.maximum(g, np.exp(-(((d.P - rig[b]) / r) ** 2).sum(1)))
    g = g[:, None] * .7
    for _ in range(rounds): d.w = d.w * (1 - g) + (A @ d.w) * g

def sample(img, uv):
    """Bilinear, with the picture repeated beyond its edges."""
    H, W = img.shape[:2]; x, y = uv[:, 0] * W - .5, uv[:, 1] * H - .5; return np.stack([map_coordinates(img[..., i], [y, x], order=1, mode='grid-wrap') for i in range(img.shape[2])], -1)

def relief(d, p, nm, scale, blur, reach=.05, cap=.012, gain=1.0, keep=None, own=0.0):
    """Moves the points along their normals until the surface looks the way the normal map says. reach: waves longer than this are left alone. Returns heights."""
    im = np.stack([gaussian_filter(nm[..., i], blur, mode='wrap') for i in range(3)], -1) / 127.5 - 1; T, B, n = frames(p.pos, p.nrm, p.uv, d.low, np.zeros(1, int), np.zeros((1, 2))) if False else (None,) * 3
    # the frame of the low mesh at each new vertex; a vertex belongs to several low triangles: the first one will do
    first = np.zeros(len(d.pos), int); first[d.idx.ravel()] = np.repeat(d.tri, 3); f = d.low[first]; bar = np.zeros((len(d.pos), 2)); q = d.src
    for a in range(3):
        for b in range(1, 3): bar[:, b - 1] += np.where(q[:, a] == f[:, b], d.share[:, a], 0)
    T, B, n = frames(p.pos, p.nrm, p.uv, d.low, first, bar); s = sample(im, d.uv); s[:, 0] *= scale * gain; s[:, 1] *= -scale * gain; t = T * s[:, :1] + B * s[:, 1:2] + n * s[:, 2:]; t /= np.linalg.norm(t, axis=1, keepdims=True); m = len(d.P); t0 = np.zeros((m, 3)); N = np.zeros((m, 3))
    for j in range(3): t0[:, j] = np.bincount(d.pid, t[:, j], m); N[:, j] = np.bincount(d.pid, d.nrm[:, j], m)
    t0 /= np.linalg.norm(t0, axis=1, keepdims=True) + 1e-12; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; d.N = N; d.want = t0
    # the turn from the surface's own normal to the wanted one is laid on the curved surface, not on the flat faces, so that the facets of the low mesh leave no trace
    G = vnormals(d.P, d.F); ax = t0 - N; tg = G + ax - G * (ax * G).sum(1, keepdims=True); tg = tg * (1 - own) + t0 * own; tg /= np.linalg.norm(tg, axis=1, keepdims=True); E, c = edges(d.F, m); e = d.P[E[:, 1]] - d.P[E[:, 0]]; L = np.linalg.norm(e, axis=1) + 1e-9; g0 = G[E[:, 0]] + G[E[:, 1]]; g0 /= np.linalg.norm(g0, axis=1, keepdims=True) + 1e-12; a = tg[E[:, 0]] + tg[E[:, 1]]; a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-12
    slope = -((a * e).sum(1) - (g0 * e).sum(1)) / L / np.maximum((a * g0).sum(1), .35); slope = np.clip(slope, -1.4, 1.4); r = np.arange(len(E)); D = coo_matrix((np.r_[-np.ones(len(E)), np.ones(len(E))], (np.r_[r, r], np.r_[E[:, 0], E[:, 1]])), (len(E), m)).tocsr(); near = np.bincount(E.ravel(), np.r_[L, L], m) / np.maximum(np.bincount(E.ravel(), minlength=m), 1); lam = 2 * (near / reach) ** 2 + 1e-9    # each edge asks for its difference in height, each point for little height
    if keep is not None: lam = lam * (1 + 400 * keep)
    lam[E[c == 1].ravel()] *= 30; A = (D.T @ D + diags(lam)).tocsr(); h, info = cg(A, D.T @ (slope * L), rtol=1e-4, maxiter=1500, M=diags(1 / A.diagonal())); d.tg = tg; gap = room(d, G); lim = np.minimum(cap, .3 * gap) * st(.0015, .009, gap) + 1e-7; h = lim * np.tanh(h / lim); A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (m, m)).tocsr(); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; tight = .6 * (lim < cap * .9)
    for _ in range(4): h = h * (1 - tight) + (A @ h) * tight
    d.G = G; return h

def build_lods(d, targets, tmp, extra=None, lock=None, wn=.012, wu=.02):
    """Reduces the mesh with tools/cuerpos/reduce.mjs; every level uses vertices of the dense one."""
    os.makedirs(tmp, exist_ok=True); np.asarray(d.pos, F32).tofile(tmp + '/pos.bin'); a = np.column_stack([d.nrm * wn, d.uv * wu] + ([extra] if extra is not None else [])); np.asarray(a, F32).tofile(tmp + '/att.bin'); np.asarray(d.idx, np.uint32).tofile(tmp + '/idx.bin')
    if lock is not None: np.asarray(lock, np.uint8).tofile(tmp + '/lock.bin')
    elif os.path.exists(tmp + '/lock.bin'): os.remove(tmp + '/lock.bin')
    r = subprocess.run(['node', os.environ.get('REDUCE', 'C:/Users/javic/Apps/llavise-tools/cuerpos/reduce.mjs'), tmp, str(a.shape[1]), ','.join(map(str, targets))], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    L = json.loads(r.stdout.strip().splitlines()[-1]); return [np.fromfile(f'{tmp}/lod{i}.bin', np.uint32).reshape(-1, 3).astype(np.int64) for i in range(len(L))], L

def between(a, b, v):
    """Turns v by the turn that takes a to b."""
    c = (a * b).sum(1, keepdims=True); x = np.cross(a, b); return v * c + np.cross(x, v) + x * (x * v).sum(1, keepdims=True) / np.maximum(1 + c, .05)

def top4(w):
    o = np.argsort(-w, axis=1)[:, :4]; v = np.take_along_axis(w, o, 1); v[v < .004] = 0; v /= np.maximum(v.sum(1, keepdims=True), 1e-9); return o, v
