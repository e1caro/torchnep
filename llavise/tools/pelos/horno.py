# From a surface made very fine to the mesh of the game with its pictures.
# A sheet (Tela) is a grid of points, rows down the profile and columns round the head, with a colour, a roughness and a kind of stuff at each. `malla` picks the rows that keep its shape and makes a mesh; `cuece` writes, for that very mesh, the relief it has lost, how much light gets there, the colour and the kind.
# Kinds (js/pelos.js, CLOTH): 0 smooth leather or paint, .25 ribbon, .5 plush, .75 felt, 1 woven cloth.
import os, json, subprocess, tempfile, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from PIL import Image
F32 = np.float32; BLENDER = os.environ.get('B', 'C:/Users/javic/Apps/Blender-5.3.1/blender.exe'); HERE = os.path.dirname(os.path.abspath(__file__))
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t; bell = lambda x, w: np.exp(-(np.asarray(x) / w) ** 2)
lin = lambda h: (lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


def noise(P, size, seed=0, octaves=3, rough=.5):
    """Smooth noise in space, about -1..1; size: millimetres of its largest lumps, one number or three."""
    L = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32)).astype(F32); Q = np.asarray(P, float) / size; o, a, s = 0., 1., 0.
    for k in range(octaves):
        q = Q * 2 ** k + 7.3 * k; i = np.floor(q); f = q - i; q = i + f ** 3 * (f * (6 * f - 15) + 10); o = o + a * map_coordinates(L, np.moveaxis(q, -1, 0) % 32, order=1, mode='grid-wrap'); s += a; a *= rough
    return o / s * 1.6


def blender(**k):
    """Runs rayos.py on these arrays and gives back its answer."""
    with tempfile.TemporaryDirectory() as d:
        np.savez(d + '/a.npz', **k); r = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', HERE + '/rayos.py', '--', d + '/a.npz', d + '/b.npz'], capture_output=True, text=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        if not os.path.exists(d + '/b.npz'): raise RuntimeError((r.stdout + r.stderr)[-1500:])
        with np.load(d + '/b.npz') as z: return {n: z[n] for n in z.files}


class Tela:
    """P: rows x columns x 3, millimetres. closed: the last column is the first again. rect: its place in the picture (u0, v0, u1, v1). must: rows that the mesh cannot do without. seen: how much of the picture each row deserves."""
    def __init__(s, P, col, rough, kind, rect=(0, 0, 1, 1), closed=True, must=(), seen=None, flip=False):
        s.P = np.asarray(P, float); n, m = s.P.shape[:2]; s.col = np.broadcast_to(col, (n, m, 3)).astype(float).copy(); s.rough = np.broadcast_to(rough, (n, m)).astype(float).copy(); s.kind = np.broadcast_to(kind, (n, m)).astype(float).copy(); s.rect, s.closed, s.must, s.flip = rect, closed, sorted(set(must) | {0, n - 1}), flip
        d = np.linalg.norm(np.diff(s.P, axis=0), axis=2).mean(1) * (1 if seen is None else (seen[1:] + seen[:-1]) / 2) + 1e-6; s.v = np.r_[0, np.cumsum(d)] / d.sum(); s.u = np.linspace(0, 1, m); s.pair = {}; s.at = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.P, axis=0), axis=2).mean(1))]
    def normals(s, P=None):
        P = s.P if P is None else P; a = np.gradient(P, axis=0); b = np.empty_like(P); b[:, 1:-1] = P[:, 2:] - P[:, :-2]
        if s.closed: b[:, 0] = b[:, -1] = P[:, 1] - P[:, -2]
        else: b[:, 0], b[:, -1] = P[:, 1] - P[:, 0], P[:, -1] - P[:, -2]
        N = np.cross(a, b) * (-1 if s.flip else 1); l = np.linalg.norm(N, axis=-1); bad = l < 1e-9
        for r in np.nonzero(bad.any(1))[0]: N[r] = N[r + 1 if r < len(N) // 2 else r - 1].mean(0)      # the point where all columns meet
        return unit(N)
    def rows(s, n):
        """The n rows whose straight lines stray least from the surface."""
        Q = s.P[:, np.linspace(0, s.P.shape[1] - 1, 13).astype(int)].reshape(len(s.P), -1); K = list(s.must)
        while len(K) < n:
            best = (0, None)
            for a, b in zip(K[:-1], K[1:]):
                if b - a < 2: continue
                far = np.minimum(s.at[a:b + 1] - s.at[a], s.at[b] - s.at[a:b + 1]) > .7; t = ((s.v[a:b + 1] - s.v[a]) / (s.v[b] - s.v[a] + 1e-12))[:, None]; e = np.sqrt((((Q[a:b + 1] - Q[a] * (1 - t) - Q[b] * t) ** 2).sum(1)) / 13) * (1 + .02 * np.linalg.norm(Q[b] - Q[a]) / 3.6) * far; i = int(e.argmax())
                if e[i] > best[0]: best = (e[i], a + i)
            if best[1] is None: break
            K = sorted(set(K) | {best[1], s.pair.get(best[1], best[1])})      # both sides of a brim bend at the same place, or one would come out through the other
        return K
    def mesh(s, n, cols, half=lambda row: False):
        """n rows, `cols` columns (rows for which `half` says so have half of them)."""
        K = s.rows(n); m = s.P.shape[1] - 1; N = s.normals(); pos, nrm, uv, idx, at = [], [], [], [], []; o = 0; R = []
        for k, r in enumerate(K):
            c = cols // 2 if half(r) else cols; j = np.round(np.arange(c + 1) / c * m).astype(int); a, b = (K[k - 1] + r) // 2 if k else r, (K[k + 1] + r) // 2 if k + 1 < len(K) else r; a, b = max(a, r - 14), min(b, r + 14); w = max(1, m // c // 2)
            S = N[a:b + 1].mean(0); S = gaussian_filter1d(S[:-1], w * .7, axis=0, mode='wrap') if s.closed else gaussian_filter1d(S, w * .7, axis=0, mode='nearest'); S = np.r_[S, S[:1]] if s.closed else S; R.append((o, c)); pos.append(s.P[r, j]); nrm.append(unit(S[j])); u0, v0, u1, v1 = s.rect; uv.append(np.stack([u0 + (u1 - u0) * s.u[j], np.full(c + 1, v0 + (v1 - v0) * s.v[r])], 1)); o += c + 1
        for (a, c), (b, d) in zip(R[:-1], R[1:]):
            if c == d: j = np.arange(c); idx.append(np.stack([a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1], 1).reshape(-1, 3))
            else:
                k = min(c, d); j = np.arange(k); p, q, big = (a, b, 1) if c > d else (b, a, 0); t = [[p + 2 * j, q + j, p + 2 * j + 1], [p + 2 * j + 1, q + j, q + j + 1], [p + 2 * j + 1, q + j + 1, p + 2 * j + 2]]; t = np.concatenate([np.stack(x, 1) for x in t]); idx.append(t if big else t[:, ::-1])
        pos, nrm, uv, idx = np.concatenate(pos), np.concatenate(nrm), np.concatenate(uv), np.concatenate(idx); T = pos[idx]; g = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); keep = np.linalg.norm(T - T[:, [1, 2, 0]], axis=2).min(1) > .05; idx, g = idx[keep], g[keep]; idx = idx[:, ::-1] if (g * nrm[idx].sum(1)).sum() < 0 else idx; return dict(pos=pos, nrm=nrm, uv=uv, idx=idx)


def join(M):
    o = 0; I = []
    for m in M: I.append(m['idx'] + o); o += len(m['pos'])
    return dict(pos=np.concatenate([m['pos'] for m in M]), nrm=np.concatenate([m['nrm'] for m in M]), uv=np.concatenate([m['uv'] for m in M]), idx=np.concatenate(I))


def coarse(s, a, b):
    """A light copy of a sheet to throw rays at: points, triangles, and which rows and columns they are."""
    i = np.array(s.rows(a)); j = np.unique(np.linspace(0, s.P.shape[1] - 1, b).astype(int)); V = s.P[i][:, j]; k = np.arange(len(i) * len(j)).reshape(len(i), len(j)); return V.reshape(-1, 3), np.concatenate([np.stack([k[:-1, :-1], k[1:, :-1], k[:-1, 1:]], -1).reshape(-1, 3), np.stack([k[:-1, 1:], k[1:, :-1], k[1:, 1:]], -1).reshape(-1, 3)]), i, j


def cook(sheets, mesh, size, light):
    """The three pictures of a mesh: colour, relief, and (light that gets there, roughness, kind). light: for each sheet, rows x columns, 0..1."""
    C = np.zeros((size, size, 3)); C[:] = np.mean([s.col.mean((0, 1)) for s in sheets], 0); Nf = np.zeros((size, size, 3)); Nf[..., 1] = 1; O = np.ones((size, size, 3)); O[..., 1] = .9; g = (np.arange(size) + .5) / size
    for s, L in zip(sheets, light):
        u0, v0, u1, v1 = s.rect; pad = 3 / size; ju = np.nonzero((g > u0 - pad) & (g < u1 + pad))[0]; iv = np.nonzero((g > v0 - pad) & (g < v1 + pad))[0]; u = np.clip((g[ju] - u0) / (u1 - u0), 0, 1); v = np.clip((g[iv] - v0) / (v1 - v0), 0, 1); r = np.interp(v, s.v, np.arange(len(s.v))); c = u * (len(s.u) - 1); R, K = np.meshgrid(r, c, indexing='ij'); at = lambda A: map_coordinates(A, [R, K], order=1, mode='nearest'); st = (max(1, len(s.v) / (size * (v1 - v0)) / 2), max(1, len(s.u) / (size * (u1 - u0)) / 2)); soft = lambda A: gaussian_filter(A, (st[0] * .8, st[1] * .8), mode='nearest')
        N = s.normals(); X = np.ix_(iv, ju); Nf[X] = np.stack([at(soft(N[..., k])) for k in range(3)], -1); C[X] = np.stack([at(soft(s.col[..., k])) for k in range(3)], -1); O[X] = np.stack([at(L), at(soft(s.rough)), at(s.kind)], -1)
    T = np.zeros((size, size, 3)); T[..., 2] = 1; done = np.zeros((size, size), bool); P, V, U = mesh['pos'], mesh['nrm'], mesh['uv'] * size - .5
    for t in mesh['idx']:
        q = U[t]; e1, e2 = P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]; (a, b), (c, d) = q[1] - q[0], q[2] - q[0]; det = a * d - b * c
        if abs(det) < 1e-9: continue
        x0, y0 = np.floor(q.min(0) - 2).astype(int); x1, y1 = np.ceil(q.max(0) + 2).astype(int); X, Y = np.meshgrid(np.arange(max(0, x0), min(size, x1 + 1)), np.arange(max(0, y0), min(size, y1 + 1)))
        if not X.size: continue
        x, y = X - q[0, 0], Y - q[0, 1]; l1, l2 = (x * d - y * c) / det, (a * y - b * x) / det; l0 = 1 - l1 - l2; low = np.minimum(np.minimum(l0, l1), l2); k = (low >= -1e-6) | (low > -.12) & ~done[Y, X]
        if not k.any(): continue
        X, Y, l0, l1, l2 = X[k], Y[k], l0[k], l1[k], l2[k]; n = unit(l0[:, None] * V[t[0]] + l1[:, None] * V[t[1]] + l2[:, None] * V[t[2]]); w = np.cross(e2, n), np.cross(n, e1); tu = w[0] * a + w[1] * c; tv = w[0] * b + w[1] * d; m = 1 / np.sqrt(np.maximum((tu ** 2).sum(1), (tv ** 2).sum(1)) + 1e-20)[:, None]      # the very frame that three.js works out from the picture's place
        try: z = np.linalg.solve(np.stack([tu * m, tv * m, n], -1), Nf[Y, X][..., None])[..., 0]
        except np.linalg.LinAlgError: continue
        z[:, 2] = np.maximum(z[:, 2], .12); T[Y, X] = unit(z); done[Y, X] |= low[k] >= -1e-6
    if not done.all(): ix = distance_transform_edt(~done, return_distances=False, return_indices=True); T = np.where(done[..., None], T, T[tuple(ix)])
    b8 = lambda A: (np.clip(A, 0, 1) * 255 + .5).astype(np.uint8); return b8(srgb(C)), b8(T * .5 + .5), b8(O)
