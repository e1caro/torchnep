"""The picture of a head as a map of its surface: which point of the face is under each pixel. Shared by all heads, made once.
    L = Lienzo(2048): L.id (which triangle, -1 none), L.w shares; L.of(values at the points of the whole mesh) -> picture; L.spread(picture)"""
from scipy import ndimage as nd
from comun import *


class Lienzo:
    def __init__(s, S=2048):
        s.S = S; f = f'{TALLER}/lienzo_{S}.npz'; z = np.load(TALLER + '/malla.npz'); parts = ('face', 'head', 'mouth', 'gums', 'teeth', 'caruncula'); s.T = np.concatenate([z['fina_' + k] for k in parts]); s.kind = np.concatenate([np.full(len(z['fina_' + k]), i) for i, k in enumerate(parts)]); s.uv = z['fuv']
        if os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(TALLER + '/malla.npz'): q = np.load(f); s.id, s.w = q['id'].astype(int), q['w'].astype(F32)
        else:
            s.id = np.full((S, S), -1, np.int32); s.w = np.zeros((S, S, 3), F32); Q = s.uv[s.T] * S - .5
            for i, q in enumerate(Q):
                x0, y0 = np.maximum(np.floor(q.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int), S - 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
                if abs(D) < 1e-9 or x1 < x0 or y1 < y0: continue
                X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / D; c = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / D; k = (b >= -1e-4) & (c >= -1e-4) & (b + c <= 1.0001); s.id[Y[k], X[k]] = i; s.w[Y[k], X[k]] = np.stack([1 - b - c, b, c], -1)[k]
            np.savez(f, id=s.id, w=s.w)
        s.on = s.id >= 0; s.near = nd.distance_transform_edt(~s.on, return_distances=False, return_indices=True); s.zone = np.where(s.on, s.kind[np.maximum(s.id, 0)], -1)

    def of(s, v): v = np.asarray(v, F32); q = v[s.T[np.maximum(s.id, 0)]]; return (q * (s.w if v.ndim == 1 else s.w[..., None])).sum(2)
    def spread(s, im): return im[tuple(s.near)]

    def slope(s, P, N):
        """How the surface runs over the picture: ∂P/∂u, ∂P/∂v (mm per unit of uv), smooth, from the points and the triangles."""
        t, q = P[s.T], s.uv[s.T]; e1, e2, a, b = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0], q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; D = a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]; D = np.where(np.abs(D) < 1e-12, 1e-12, D)[:, None]; U, V = (e1 * b[:, 1:] - e2 * a[:, 1:]) / D, (e2 * a[:, :1] - e1 * b[:, :1]) / D; o = []
        for G in (U, V):
            g, w = np.zeros_like(P), np.zeros(len(P)); ar = np.abs(D[:, 0])
            for k in range(3): np.add.at(g, s.T[:, k], G * ar[:, None]); np.add.at(w, s.T[:, k], ar)
            g /= np.maximum(w, 1e-20)[:, None]; o.append(g - N * (g * N).sum(1, keepdims=True))
        return s.of(o[0]), s.of(o[1])


def blur(im, r, mask=None):
    """Gaussian blur that does not see what is outside the mask. r in pixels."""
    f = lambda x: nd.gaussian_filter(x, r) if x.ndim == 2 else np.stack([nd.gaussian_filter(x[..., k], r) for k in range(x.shape[2])], -1)
    if r > 12: k = int(r // 6); f0 = f; f = lambda x: up(nd.gaussian_filter(down(x, k), (r / k,) * 2 + (0,) * (x.ndim - 2)), k, x.shape)
    if mask is None: return f(im)
    m = mask.astype(F32); w = f(m); return f(im * (m if im.ndim == 2 else m[..., None])) / np.maximum(w if im.ndim == 2 else w[..., None], 1e-4)


def down(x, k): h, w = x.shape[0] // k * k, x.shape[1] // k * k; return x[:h, :w].reshape(h // k, k, w // k, k, *x.shape[2:]).mean((1, 3))
def up(x, k, shape): return nd.zoom(x, (shape[0] / x.shape[0], shape[1] / x.shape[1]) + (1,) * (x.ndim - 2), order=1, mode='nearest', grid_mode=True)
