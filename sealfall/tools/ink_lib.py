"""ink_lib.py - helpers to paint with numpy: noise, paper, washes, ink maps.

usage: imported by ink_lands.py, ink_leaders.py and ink_table.py (nothing to run here)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

if __name__ == "__main__" and (len(sys.argv) > 1 and sys.argv[1] in ("-h", "--help")):
    print(__doc__)
    sys.exit(0)


def noise(h, w, scale, seed, octaves=4, stretch=(1.0, 1.0)):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        sy = max(1.0, scale * stretch[0] / 2 ** o)
        sx = max(1.0, scale * stretch[1] / 2 ** o)
        gh, gw = int(h / sy) + 4, int(w / sx) + 4
        g = rng.random((gh, gw)).astype(np.float32)
        yy = np.linspace(0.5, 0.5 + h / sy, h, dtype=np.float32)
        xx = np.linspace(0.5, 0.5 + w / sx, w, dtype=np.float32)
        Y, X = np.meshgrid(yy, xx, indexing="ij")
        out += amp * ndi.map_coordinates(g, [Y, X], order=3, mode="reflect")
        tot += amp
        amp *= 0.5
    out /= tot
    lo, hi = np.percentile(out, [0.5, 99.5])
    return np.clip((out - lo) / (hi - lo), 0, 1)


def grain(h, w, seed, s=0.7):
    rng = np.random.default_rng(seed)
    g = ndi.gaussian_filter(rng.normal(size=(h, w)).astype(np.float32), s)
    return g / g.std()


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hexc(s):
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def load(p, mode="RGB"):
    return np.asarray(Image.open(p).convert(mode)).astype(np.float32) / 255


def save(a, p, q=86):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    if p.endswith(".webp"):
        im.save(p, quality=q, method=6)
    elif p.endswith(".jpg"):
        im.save(p, quality=q, subsampling=0, optimize=True)
    else:
        im.save(p)
    return im


def resize(a, w, h):
    out = []
    a3 = a if a.ndim == 3 else a[..., None]
    for c in range(a3.shape[2]):
        out.append(np.asarray(Image.fromarray(a3[..., c].astype(np.float32), "F").resize((w, h), Image.LANCZOS)))
    r = np.stack(out, -1)
    return r if a.ndim == 3 else r[..., 0]


def ink_map(src):
    paper = np.percentile(src.reshape(-1, 3), 97, axis=0)
    return np.clip(src / paper, 0, 1.03)


def blank_mask(T, th=0.93):
    L = ndi.gaussian_filter(lum(T), 1.2)
    b = L > th
    lab, n = ndi.label(b)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    edge = edge[edge > 0]
    m = np.isin(lab, edge)
    return m


def grad(L, stops):
    xs = [s[0] for s in stops]
    cs = np.stack([hexc(s[1]) for s in stops])
    return np.stack([np.interp(L, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)
