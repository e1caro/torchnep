"""Hand-knitted wool as a repeating tile, computed (nothing scanned, nothing downloaded): columns of V stitches made of plied yarn, with fuzz and small unevenness.
  python prendas/tricot.py <assets/ropa/telas>     writes tricot.webp and its line in telas.json. Same channels as the others: R, G = normal (y up), B = height"""
import json, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

N, NX, NY, PX, PY = 512, 14, 18, .0062, .0048   # pixels, stitches across and along, size of a stitch (m)


def hazlo():
    S = 2; n = N * S; rng = np.random.default_rng(5); y, x = np.mgrid[0:n, 0:n] / n; H = np.zeros((n, n)); f = gaussian_filter(rng.normal(size=(n, n)), n / 14, mode='wrap'); f /= f.std(); g = gaussian_filter(rng.normal(size=(n, n)), n / 14, mode='wrap'); g /= g.std(); X, Y = x * NX + .045 * f, y * NY + .06 * g
    for lado in (-1, 1):   # each stitch: two legs that lean to its middle; every leg is an oval of yarn over the one above
        for fila in (-1, 0, 1):
            c = np.floor(X); u = X - c - .5 - lado * .235; r = np.floor(Y) + fila; v = Y - r - .5; k = lado * .60; q = v + k * u * 1.0; a = np.arctan(1.25) * lado; p1, p2 = u * np.cos(a * .42) + v * .62 * np.sin(a * .42), -u * np.sin(a * .42) + v * .62 * np.cos(a * .42)
            d = (p1 / .235) ** 2 + (p2 / .56) ** 2; h = np.sqrt(np.clip(1 - d, 0, 1)); t = p2 * 9. + p1 * 5.5 * lado; h = h * (1 + .16 * np.sin(2 * np.pi * t)) * (1 - .30 * p2 / .56 * 1.0); H = np.maximum(H, h)
    pel = gaussian_filter(rng.normal(size=(n, n)), (1.2, 3.2), mode='wrap') + gaussian_filter(rng.normal(size=(n, n)), (3.2, 1.2), mode='wrap'); H = gaussian_filter(H, 2.2, mode='wrap') + .085 * pel / pel.std() * (.4 + .6 * H); H = H.reshape(N, S, N, S).mean((1, 3)); z = H * .0011; W, L = NX * PX, NY * PY
    dx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * W / N); dy = (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / (2 * L / N); nrm = np.stack([-dx, dy, np.ones_like(z)], -1); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True); b = (H - H.min()) / np.ptp(H); return np.dstack([(nrm[..., :2] * .5 + .5) * 255, b * 255]).clip(0, 255).round().astype(np.uint8), (W, L)


if __name__ == '__main__':
    d = sys.argv[1]; I, m = hazlo(); Image.fromarray(I).save(d + '/tricot.webp', quality=88, method=6); J = json.load(open(d + '/telas.json', encoding='utf8')); e = dict(J['punto']); e.update(mide=[round(m[0], 4), round(m[1], 4)]); e.update(de='calculado', i=J.get('tricot', {}).get('i', len(J))); J['tricot'] = e; print(J['tricot'], J['punto'])
    if len(sys.argv) > 2: Image.fromarray(np.tile(I, (2, 2, 1))).save(sys.argv[2])
    else: json.dump(J, open(d + '/telas.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
