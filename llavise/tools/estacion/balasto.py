# python balasto.py outDir     balasto.webp, balasto_n.webp: the crushed stone of the track beds, 1.6 m of it, seamless. Every stone is a lump cut by a few planes, thrown in layers.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
out = sys.argv[1]; N = 1536; r = np.random.default_rng(7); H = np.full((N, N), -1.0); C = np.zeros((N, N, 3)); k = N / 1.6
base = np.array([[.30, .285, .27], [.36, .33, .30], [.22, .215, .215], [.42, .385, .34], [.27, .235, .205], [.33, .325, .325]])
for lay in range(5):
    n = int(N * N / (0.034 * k) ** 2 / 1.5)
    for _ in range(n):
        R = r.uniform(0.018, 0.034) * k; cx, cy = r.uniform(0, N, 2); w = int(R * 1.5); yy, xx = np.mgrid[-w:w + 1, -w:w + 1] / R
        h = np.full(xx.shape, 1.0) * r.uniform(0.35, 0.6)
        for a in np.sort(r.uniform(0, 2 * np.pi, r.integers(5, 8))):                # the sides
            s = r.uniform(1.0, 3.2); h = np.minimum(h, (r.uniform(.72, 1.0) - (xx * np.cos(a) + yy * np.sin(a))) * s)
        a, s = r.uniform(0, 6.28), r.uniform(0, .38); h = np.minimum(h, .42 + (xx * np.cos(a) + yy * np.sin(a)) * s)      # a broken top
        z = lay * 0.16 + h * 0.8; iy, ix = np.ix_((np.arange(-w, w + 1) + int(cy)) % N, (np.arange(-w, w + 1) + int(cx)) % N); m = (h > 0) & (z > H[iy, ix]); H[iy, ix] = np.where(m, z, H[iy, ix])
        c = base[r.integers(6)] * r.uniform(.75, 1.2); C[iy, ix] = np.where(m[..., None], c, C[iy, ix])
f = lambda s, q: ndi.gaussian_filter(np.random.default_rng(q).standard_normal((N, N)), s, mode='wrap'); u = lambda a: a / a.std()
H = np.maximum(H, 0); G = ndi.gaussian_filter(H, 1.0, mode='wrap') + 0.012 * u(f(1.3, 1)); L = np.clip((ndi.gaussian_filter(H, 14, mode='wrap') - H) * -1.6 + .62, .16, 1)[..., None]
grime = np.clip(.5 + .22 * u(f(60, 3)) + .1 * u(f(9, 4)), 0, 1)[..., None]; C = C * (1 + .07 * u(f(1.6, 2))[..., None]) * (.55 + .6 * L) * (.72 + .34 * grime) + np.array([.05, .028, .012]) * np.clip(u(f(30, 6)) - .6, 0, 1.4)[..., None]
S = 1024; dn = lambda a, s: np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).resize((s, s), Image.LANCZOS)); Image.fromarray(dn(np.clip(C, 0, 1) * 1.05, S)).save(f'{out}/balasto.webp', quality=78, method=6)
gx = (np.roll(G, -1, 1) - np.roll(G, 1, 1)) * 9; gy = (np.roll(G, -1, 0) - np.roll(G, 1, 0)) * 9; v = np.stack([-gx, gy, np.ones_like(gx)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); Image.fromarray(dn(v * .5 + .5, S)).save(f'{out}/balasto_n.webp', quality=80, method=6)
