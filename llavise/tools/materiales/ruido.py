# Periodic noise and the small image kit that the surfaces are carved with (numpy + scipy). Arrays are [row, column], row 0 is v = 0,
# and everything wraps, so what comes out tiles by construction.
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy.special import erf


class Campo:
    """One tile: N pixels, W metres."""

    def __init__(s, N, W, seed):
        s.N, s.W, s.seed, s.k = N, W, seed, 0
        f = np.fft.fftfreq(N, 1 / N); s.fx = np.fft.rfftfreq(N, 1 / N)[None, :]; s.fy = f[:, None]
        a = (np.arange(N) + 0.5) / N * W; s.x, s.y = np.meshgrid(a, a); s.x = s.x.astype(np.float32); s.y = s.y.astype(np.float32)
        s.rng = np.random.default_rng(seed)

    def fbm(s, lo, hi, beta=1.0, ax=1.0, ay=1.0, seed=None):
        """Gaussian field, mean 0 and deviation 1, with features between lo and hi copies per METRE; amplitude falls as k^-beta.
        ax, ay < 1 stretch it along that axis (0.1: ten times longer)."""
        s.k += 1; r = np.random.default_rng(seed if seed is not None else s.seed * 1000 + s.k)
        k = np.sqrt((s.fx / ax) ** 2 + (s.fy / ay) ** 2) / s.W
        w = np.where(k > 0, 1.0 / np.maximum(k, 1e-6) ** (beta + 1), 0) * (1 / (1 + (lo / np.maximum(k, 1e-6)) ** 6)) * np.exp(-(k / hi) ** 2)
        F = np.fft.rfft2(r.standard_normal((s.N, s.N)).astype(np.float32)) * w; F[0, 0] = 0
        g = np.fft.irfft2(F, s=(s.N, s.N)).astype(np.float32); return g / g.std()

    def u(s, *a, **k):
        """The same, spread evenly over 0..1."""
        return (0.5 + 0.5 * erf(s.fbm(*a, **k) / 1.41421)).astype(np.float32)

    def blur(s, a, metres):
        return ndi.gaussian_filter(a, metres / s.W * s.N, mode='wrap')

    def warp(s, a, dx, dy, order=1):
        """Reads a at a place moved by dx, dy metres."""
        q = s.N / s.W; j, i = np.mgrid[0:s.N, 0:s.N].astype(np.float32)
        return ndi.map_coordinates(a, [j + dy * q, i + dx * q], order=order, mode='grid-wrap')

    def worley(s, per_m, seed=1, jitter=1.0, sx=1.0, sy=1.0, wx=0, wy=0):
        """Distances (metres) to the nearest and second nearest seed, and the number of the nearest. sx, sy stretch the cells."""
        n = max(1, int(round(per_m * s.W))); r = np.random.default_rng(seed); g = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + 0.5 + (r.random((n * n, 2)) - 0.5) * jitter) / n * s.W
        P = np.concatenate([g + np.array([a, b]) * s.W for a in (-1, 0, 1) for b in (-1, 0, 1)]); I = np.tile(np.arange(n * n), 9); keep = (P > -s.W * 0.3).all(1) & (P < s.W * 1.3).all(1); P, I = P[keep], I[keep]
        c = np.array([1 / sx, 1 / sy]); q = np.stack([(s.x + wx) , (s.y + wy)], -1).reshape(-1, 2)
        q = np.mod(q, s.W); d, i = cKDTree(P * c).query(q * c, k=2, workers=-1)
        return d[:, 0].reshape(s.N, s.N).astype(np.float32), d[:, 1].reshape(s.N, s.N).astype(np.float32), I[i[:, 0]].reshape(s.N, s.N), n * n

    def edt(s, mask):
        """Metres from every pixel inside the mask to its edge, across the seam too."""
        p = min(s.N // 2, 256); m = np.pad(mask, p, mode='wrap'); return ndi.distance_transform_edt(m)[p:-p, p:-p].astype(np.float32) * s.W / s.N


def sst(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def rgb(*c):
    return np.array(c, np.float32)


def mix(a, b, m):
    """a and b are colours or pictures of colours, m a mask."""
    m = m[..., None] if np.ndim(m) == 2 else m; return a * (1 - m) + b * m


def paso(v, lo, hi):
    return np.clip((v - lo) / (hi - lo), 0, 1)


def normales(H, px):
    """Tangent space normals of a height field: +x right, +y up (three.js), 0..255."""
    dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * px); dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * px); q = 1 / np.sqrt(dx * dx + dy * dy + 1)
    return np.stack([-dx * q, -dy * q, q], -1) * 127 + 128


def hiladas(C, rows, cortes, junta, radio, ondas=0.003, jitter_h=0.08):
    """Courses of stones: rows of roughly the same height, each cut where cortes(k, rng) says (widths in metres, scaled to fit).
    Returns the signed distance to the edge of the stone (metres, > 0 inside, corners rounded by radio), the number of the stone, and
    the place inside it from -1 to 1 in both directions."""
    r = C.rng; W = C.W; h = 1 + (r.random(rows) - 0.5) * 2 * jitter_h; h *= W / h.sum(); y0 = np.concatenate([[0], np.cumsum(h)])
    wx, wy = (C.fbm(3, 26, 0.8) * ondas for _ in range(2)); fx, fy = (C.fbm(40, 200, 0.6) * ondas * 0.28 for _ in range(2)); X = np.mod(C.x + wx + fx, W); Y = np.mod(C.y + wy + fy, W)
    row = np.clip(np.searchsorted(y0, Y.ravel(), 'right') - 1, 0, rows - 1).reshape(Y.shape); D = np.zeros_like(X); ID = np.zeros(X.shape, np.int32); S = np.zeros_like(X); T = np.zeros_like(X); base = 0
    for k in range(rows):
        w = np.asarray(cortes(k, r), float); w *= W / w.sum(); x0 = np.concatenate([[0], np.cumsum(w)]); off = r.random() * W; m = row == k; xx = np.mod(X[m] - off, W); c = np.clip(np.searchsorted(x0, xx, 'right') - 1, 0, len(w) - 1)
        hw = w[c] / 2 - junta / 2; hh = h[k] / 2 - junta / 2; px = xx - (x0[c] + w[c] / 2); py = Y[m] - (y0[k] + h[k] / 2); R = np.minimum(radio, 0.45 * np.minimum(hw, hh))
        qx = np.abs(px) - hw + R; qy = np.abs(py) - hh + R; D[m] = -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - R); ID[m] = base + c; S[m] = px / hw; T[m] = py / hh; base += len(w)
    return D.astype(np.float32), ID, S.astype(np.float32), T.astype(np.float32), base
