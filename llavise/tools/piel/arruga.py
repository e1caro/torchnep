"""What cloth shows from two metres away, where its threads are too small to see: creases and uneven yarn.
python tools/piel/arruga.py   writes assets/ropa/telas/arruga.webp (R, G normal; B height) and arruga_r.webp (yarn), one tile of 0.46 m, for the last layer of the pile of js/ropa.js.
Drawn from numbers alone, no picture behind it."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d

N, SIDE, DEPTH = 512, 0.46, 0.0042   # texels, metres, metres from the bottom of a crease to its ridge
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'ropa', 'telas')
rng = np.random.default_rng(1905)


def noise(x, y, per):
    """smooth random hills that repeat after `per` squares; x, y in tiles"""
    a = rng.uniform(0, 2 * np.pi, (per, per)); gx, gy = np.cos(a), np.sin(a); x, y = x * per, y * per
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; f = lambda t: t * t * t * (t * (t * 6 - 15) + 10); fu, fv = f(u), f(v)
    d = lambda p, q: gx[(j + q) % per, (i + p) % per] * (u - p) + gy[(j + q) % per, (i + p) % per] * (v - q)
    return (d(0, 0) * (1 - fu) + d(1, 0) * fu) * (1 - fv) + (d(0, 1) * (1 - fu) + d(1, 1) * fu) * fv


t = (np.arange(N) + 0.5) / N; X, Y = np.meshgrid(t, t)
wx, wy = X + 0.045 * noise(X, Y, 5) + 0.02 * noise(X, Y, 11), Y + 0.045 * noise(X, Y, 5) + 0.02 * noise(X, Y, 11)
# a crease is a ridge: sharp on top, wide below. Large ones first; small ones only live on the flanks of the large
h = np.zeros((N, N)); w = np.ones((N, N))
for per, amp, sharp in ((3, 1.0, 2.2), (6, 0.62, 2.0), (11, 0.34, 1.8), (21, 0.13, 1.5)):
    r = np.clip(1 - np.abs(noise(wx, wy, per)) * 2.1, 0, 1) ** sharp; h += amp * r * w; w = 0.35 + 0.65 * np.clip(r * 1.3, 0, 1)
h += 0.35 * noise(X, Y, 4); h = gaussian_filter(h, 1.1, mode='wrap'); lo, hi = np.percentile(h, (0.5, 99.5)); h = np.clip((h - lo) / (hi - lo), 0, 1)
k = DEPTH / (SIDE / N); dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * k
n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)   # rows go down, the normal's y goes up
Image.fromarray(np.round(np.dstack([n[..., :2] * 0.5 + 0.5, h]) * 255).astype('uint8')).save(os.path.join(OUT, 'arruga.webp'), quality=90, method=6)


def yarn(axis):
    """each thread thick and thin along its length: long along the thread, one texel across"""
    a = rng.standard_normal((N, N)); s = sum(q * gaussian_filter1d(a if q == 1 else rng.standard_normal((N, N)), L, axis=axis, mode='wrap') * np.sqrt(L) for q, L in ((1, 7), (0.9, 22))); return s / s.std()


s = 0.62 * yarn(1) + 0.62 * yarn(0) + 0.35 * rng.standard_normal((N, N)); s += 0.5 * noise(X, Y, 9) / 0.25; s = (s - s.mean()) / s.std()
Image.fromarray(np.round(np.clip(0.5 + 0.17 * s, 0, 1) * 255).astype('uint8')).save(os.path.join(OUT, 'arruga_r.webp'), quality=80, method=6)
print('slope of the creases, median and 95 %%: %.2f %.2f' % tuple(np.percentile(np.hypot(dx, dy), (50, 95))))
