"""Draw the small parts of the Sealfall duel table: the linen ribbon that holds the seals, broken wax, the crack, the gold edge of a card that can act, and the small card back.

usage: python ink_table.py                 draws every part into ../ui
       python ink_table.py --only rib,gilt draws only the parts whose name starts with these words
       python ink_table.py --out FOLDER    draws into another folder
       python ink_table.py --sheet FILE    also saves one picture with the parts on a dark ground
       python ink_table.py --help

rib is one piece of ribbon from a seal to the next one (the page repeats it), ribt is the torn end after the last whole seal,
waxx_CLAN are the pieces left where a seal broke, crack lies over a seal that is about to break, gilt1..3 follow the lines of edge1..3
(see ink_parts.py), back_s is ui/back.jpg made small with worn corners. Fixed seeds: a new run gives the same drawing.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, rotate, shift
from scipy.spatial import cKDTree

import ink_parts as P
from ink_lib import noise, smooth

UI = Path(__file__).resolve().parent.parent / "ui"
LINEN = np.array((0xE2, 0xCF, 0xA6), float) / 255
INK = np.array((0x1E, 0x15, 0x0F), float) / 255


def image(rgb, a):
    return Image.fromarray((np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)]) * 255).round().astype(np.uint8), "RGBA")


def smaller(im, k):
    a = np.asarray(im).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    w, h = im.width // k, im.height // k
    r = np.dstack([np.asarray(Image.fromarray(a[..., c]).resize((w, h), Image.LANCZOS)) for c in range(4)])
    al = np.clip(r[..., 3:], 0, 1)
    return image(np.where(al > 0.002, r[..., :3] / np.maximum(al, 0.002), 0), al[..., 0])


def linen(length, height, seed):
    v = np.linspace(-1, 1, height)[:, None]
    warp = noise(height, length, 5, seed, 2, (0.35, 14))
    weft = noise(height, length, 4, seed + 1, 2, (9, 0.4))
    age = noise(height, length, 90, seed + 2, 3)
    k = 0.90 + 0.16 * (warp - 0.5) + 0.10 * (weft - 0.5) + 0.20 * (age - 0.5)
    hem = np.exp(-((np.abs(v) - 0.70) / 0.05) ** 2) * (0.55 + 0.45 * np.sign(np.sin(np.arange(length)[None] / 3.6)))
    c = LINEN * k[..., None]
    return c * (1 - 0.34 * hem[..., None] * np.array((0.7, 0.9, 1.0)))


def band(cv, pts, thick, tex, s0, seed, torn=False):
    H, W = cv.shape[:2]
    pts = np.asarray(pts, float)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))])
    ss = np.linspace(0, s[-1], int(s[-1] * 2))
    px, py = np.interp(ss, s, pts[:, 0]), np.interp(ss, s, pts[:, 1])
    tx, ty = np.gradient(px), np.gradient(py)
    ln = np.hypot(tx, ty)
    tx, ty = tx / ln, ty / ln
    Y, X = np.mgrid[0:H, 0:W].astype(float)
    ix = cKDTree(np.stack([px, py], 1)).query(np.stack([X.ravel(), Y.ravel()], 1))[1].reshape(H, W)
    t = (X - px[ix]) * -ty[ix] + (Y - py[ix]) * tx[ix]
    al = (X - px[ix]) * tx[ix] + (Y - py[ix]) * ty[ix]
    S, L = ss[ix], s[-1]
    v = t / (thick / 2)
    th, tw = tex.shape[:2]
    col = tex[np.clip((v * 0.5 + 0.5) * (th - 1), 0, th - 1).astype(int), (S + s0).astype(int) % tw]
    A = smooth(1.02, 0.92, np.abs(v)) * smooth(1.6, 0.2, np.abs(al))
    pinch = np.exp(-S / (thick * 0.55)) + (0 if torn else np.exp(-(L - S) / (thick * 0.55)))
    fold = 0.5 + 0.5 * np.cos(v * 8 + np.sin(S / thick * 1.3) * 1.4)
    k = (1 - 0.46 * pinch * fold) * (1.04 - 0.15 * v)
    if torn:
        rng = np.random.default_rng(seed)
        jag = np.interp(v, np.linspace(-1, 1, 15), rng.uniform(-1, 1, 15)) * thick * 0.30
        cut = L - thick * 0.5 + jag + (noise(H, W, thick * 0.14, seed, 2, (3, 0.5)) - 0.5) * thick * 0.6
        A = A * smooth(1.2, -1.2, S + al - cut)
        k = k * (1 - 0.35 * smooth(thick * 0.8, 0, cut - S))
    col = col * k[..., None]
    edge = smooth(0.84, 0.98, np.abs(v))[..., None]
    col = col * (1 - 0.80 * edge) + INK * 0.80 * edge
    b = cv[..., 3:]
    a = A[..., None]
    o = a + b * (1 - a)
    cv[..., :3] = (col * a + cv[..., :3] * b * (1 - a)) / np.maximum(o, 1e-4)
    cv[..., 3:] = o
    return cv


def shade(cv, dy, blur, k):
    a = cv[..., 3]
    s = gaussian_filter(np.roll(a, dy, 0), blur) * k
    o = a + s * (1 - a)
    rgb = (cv[..., :3] * a[..., None] + np.array((0.05, 0.03, 0.02)) * (s * (1 - a))[..., None]) / np.maximum(o, 1e-4)[..., None]
    return image(rgb, o)


def rib():
    k, w, h, th = 2, 150, 60, 21
    cv = np.zeros((h * k, w * k, 4))
    tex = linen(1200, 60, 3)
    for u0 in (-1, 0, 1):
        u = np.linspace(0, 1, 60)
        band(cv, [((u0 + x) * w * k, (20 + 9 * 4 * x * (1 - x)) * k) for x in u], th * k, tex, 40, 5)
    return shade(cv, 5, 4, 0.55)


def ribt():
    k, w, h, th = 2, 120, 92, 21
    cv = np.zeros((h * k, w * k, 4))
    u = np.linspace(0, 1, 60)
    band(cv, [((18 + 22 * x) * k, (20 + 48 * x ** 1.3) * k) for x in u], th * k, linen(900, 60, 8) * 0.80, 15, 12, True)
    band(cv, [((0 + 74 * x + 6 * np.sin(x * 3.1)) * k, (20 + 40 * x ** 2.1 - 7 * np.sin(x * 3.14)) * k) for x in u], th * k, linen(900, 60, 3), 130, 21, True)
    return shade(cv, 5, 4, 0.55)


def waxx(clan):
    S = 168
    rng = P.rng_of("waxx" + clan)
    row = np.asarray(P.wax(clan)[1]).astype(float) / 255
    out = np.zeros((S, S, 4))
    order = rng.permutation(6)[:4]
    for j, i in enumerate(order):
        c = row[:, i * S:(i + 1) * S].copy()
        a = c[..., 3]
        yy, xx = np.mgrid[0:S, 0:S]
        cx, cy = (xx * a).sum() / a.sum(), (yy * a).sum() / a.sum()
        c[..., :3] *= a[..., None]
        c = shift(c, (S / 2 - cy, S / 2 - cx, 0), order=1)
        c = rotate(c, rng.uniform(-70, 70), reshape=False, order=1)
        k = 0.62 + 0.14 * rng.random()
        n = int(S * k)
        c = np.dstack([np.asarray(Image.fromarray(c[..., q].astype(np.float32)).resize((n, n), Image.LANCZOS)) for q in range(4)])
        x, y = int(S * (0.20 + 0.20 * j) - n / 2 + rng.normal(0, 4)), int(S * (0.62 + 0.10 * rng.random()) - n / 2)
        lay = np.zeros((S, S, 4))
        a0, b0, a1, b1 = max(0, y), max(0, x), min(S, y + n), min(S, x + n)
        lay[a0:a1, b0:b1] = c[a0 - y:a1 - y, b0 - x:b1 - x]
        la = np.clip(lay[..., 3], 0, 1)
        sh = gaussian_filter(np.roll(la, 5, 0), 3) * 0.6
        out = out * (1 - sh[..., None]) + np.dstack([np.zeros((S, S, 3)), sh])
        out = lay * 1.0 + out * (1 - la[..., None])
    al = np.clip(out[..., 3], 0, 1)
    return image(out[..., :3] / np.maximum(al, 1e-3)[..., None] * 0.86, al)


def crack():
    S, k = 168, 4
    n = S * k
    rng = P.rng_of("crackline")
    im = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(im)

    def walk(x, y, a, L, w, depth):
        tot, pts = L, [(x, y)]
        while L > 0:
            st = rng.uniform(16, 40)
            a2 = a + rng.normal(0, 0.55)
            x2, y2 = x + st * np.cos(a2), y + st * np.sin(a2)
            t0, t1 = max(2.0, w * (L / tot) ** 0.7), max(1.5, w * (max(0, L - st) / tot) ** 0.7)
            nx, ny = -np.sin(a2) / 2, np.cos(a2) / 2
            d.polygon([(x + nx * t0, y + ny * t0), (x2 + nx * t1, y2 + ny * t1), (x2 - nx * t1, y2 - ny * t1), (x - nx * t0, y - ny * t0)], fill=255)
            d.ellipse((x2 - t1 / 2, y2 - t1 / 2, x2 + t1 / 2, y2 + t1 / 2), fill=255)
            if depth and rng.random() < 0.40:
                walk(x2, y2, a2 + rng.choice([-1, 1]) * rng.uniform(0.6, 1.1), L * 0.45, w * 0.55, depth - 1)
            x, y, L = x2, y2, L - st
            pts.append((x, y))
        return pts

    main = walk(n * 0.60, n * 0.13, 1.85, n * 0.40, 15, 1)
    x, y = main[-1]
    walk(x, y, 2.55, n * 0.32, 11, 1)
    walk(x, y, 0.95, n * 0.34, 10, 1)
    m = np.asarray(im).astype(float) / 255
    lit = np.clip(np.roll(m, (5, 5), (0, 1)) - m, 0, 1)
    a = np.clip(m + lit * 0.7, 0, 1)
    rgb = (np.array((0.09, 0.03, 0.02)) * m[..., None] + np.array((1.0, 0.86, 0.74)) * (lit * 0.7)[..., None]) / np.maximum(a, 1e-3)[..., None]
    return smaller(image(rgb, a), k)


def gilt(i, W=360, H=504):
    line = np.asarray(P.edge(f"edge{i}").resize((W * 2, H * 2), Image.LANCZOS)).astype(float)[..., 3] / 255
    near = distance_transform_edt(line < 0.35)
    g = noise(H * 2, W * 2, 60, 70 + i, 4)
    wide = 5.0 + 5.0 * g
    core = 1 - smooth(wide - 1.5, wide + 1.0, near)
    rim = 1 - smooth(wide + 1.5, wide + 5.0, near)
    glow = np.exp(-near / 22.0) * 0.62
    yy, xx = np.mgrid[0:H * 2, 0:W * 2]
    s = np.clip(0.5 + 0.5 * np.sin((xx + yy) / 110.0 + 5 * g), 0, 1)
    lo, hi = np.array((0xB6, 0x7C, 0x16), float) / 255, np.array((0xFF, 0xE4, 0x98), float) / 255
    gold = lo + (hi - lo) * s[..., None]
    a = np.maximum(np.maximum(core, rim * 0.92), glow)
    rgb = gold * core[..., None] + (1 - core[..., None]) * (np.array((0.32, 0.17, 0.04)) * rim[..., None] + np.array((0.98, 0.74, 0.26)) * (1 - rim[..., None]))
    return smaller(image(rgb, a), 2)


def back_s():
    im = Image.open(UI / "back.jpg").convert("RGB").resize((480, 672), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255
    H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    qx, qy = np.abs(xx - W / 2) - (W / 2 - 34), np.abs(yy - H / 2) - (H / 2 - 34)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - 31
    d = d + 3.5 * (noise(H, W, 26, 9, 3) - 0.5)
    al = smooth(1.2, -1.2, d)
    worn = np.exp(-np.clip(-d, 0, None) / 3.2)[..., None]
    return smaller(image(a * (1 - worn * 0.75) + np.array((0.93, 0.86, 0.70)) * worn * 0.75, al), 2)


PARTS = {"rib": rib, "ribt": ribt, "crack": crack, "back_s": back_s, **{f"gilt{i}": (lambda i=i: gilt(i)) for i in (1, 2, 3)}, **{f"waxx_{c}": (lambda c=c: waxx(c)) for c in P.WAX}}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="")
    ap.add_argument("--out", default=str(UI))
    ap.add_argument("--sheet", default="")
    a = ap.parse_args()
    out, want, made = Path(a.out), [w for w in a.only.split(",") if w], []
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in PARTS.items():
        if want and not any(name == w or name.startswith(w) and w not in PARTS for w in want):
            continue
        im = fn()
        im.save(out / f"{name}.webp", quality=88, alpha_quality=90, method=6)
        made.append((name, im))
    if a.sheet and made:
        W, x, y, line = 1500, 0, 0, 0
        sh = Image.new("RGB", (W, 1500), (38, 46, 54))
        for n, im in made:
            if x + im.width > W:
                x, y, line = 0, y + line + 10, 0
            sh.paste(im, (x, y), im)
            x, line = x + im.width + 12, max(line, im.height)
        sh.crop((0, 0, W, y + line)).save(a.sheet, quality=90)
    print(len(made), "parts,", round(sum((out / f"{n}.webp").stat().st_size for n, _ in made) / 1024), "KB")


if __name__ == "__main__":
    main()
