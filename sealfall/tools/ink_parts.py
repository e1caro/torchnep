"""Draw the painted parts of the Sealfall screens: brush strokes, lines, splashes and pressed wax seals.

usage: python ink_parts.py                 draws every part into ../ui
       python ink_parts.py --only wax,b1   draws only the parts whose name starts with these words
       python ink_parts.py --out FOLDER    draws into another folder
       python ink_parts.py --sheet FILE    also saves one picture with all the parts side by side
       python ink_parts.py --help

A stroke is a bundle of bristles: every bristle has its own ink and runs dry at its own place, so the end of a stroke breaks into
hairs and paper shows through. A seal is a small landscape of wax with a stamp pressed into it, lit from the top left; its pieces are
cut from the same wax, so they fit when they lie together. Every part comes from a fixed seed: a new run gives the same drawing.
Names: b1..b6 button strokes, u1..u4 underlines, band and line and slash for big moments, splat1..4, arrow and arrowhead,
wax_CLAN (whole seal) and waxp_CLAN (six pieces in a row), drop, dropx and dropo (aether ready, spent, spent on dark ground), blot (behind the numbers),
edge1..3 (hand-inked card edges), night (the dark wash behind big moments), paper (seamless sheet of vellum), fade (the brushed edge
where a painting ends and the sheet begins), slip and slipw (a torn note, tall and wide), pack_mini (the small parcel, put together from the
pack_* pieces and icons/stamp.svg), frame_c (big_frame in pale gold, for the dark screens). The ending _r is vermilion, _k is ink, _c is cream,
_g is gold.
"""
import argparse
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

SS = 3
UI = Path(__file__).resolve().parent.parent / "ui"
TINT = {"g": ((0xF6, 0xC9, 0x5E), (0xB4, 0x74, 0x14)), "r": ((0xC2, 0x43, 0x2B), (0x86, 0x1D, 0x12)), "k": ((0x4A, 0x3B, 0x30), (0x1C, 0x14, 0x10)), "c": ((0xFB, 0xF4, 0xE4), (0xEF, 0xE2, 0xC6))}
WAX = {"cinder": (0x9C, 0x20, 0x15), "grove": (0x33, 0x62, 0x2E), "tide": (0x20, 0x4E, 0x7E), "dusk": (0x57, 0x3C, 0x84), "storm": (0xA2, 0x74, 0x1A), "stone": (0x5E, 0x4C, 0x3E)}
PAPER = (0xF3, 0xE8, 0xCF)
MARK = {
    "cinder": "M12 1.2C12.6 5.4 18.2 8.4 18.2 14.2C18.2 18.8 15.4 22.4 12 22.4C8.4 22.4 5.6 19.2 5.6 15C5.6 11.8 7.6 10.2 8.2 7.8C9.6 9 10.2 10.4 10.2 11.8C11.8 9.4 11.6 5 12 1.2ZM12 20.6C13.6 20.6 14.8 19.4 14.8 17.8C14.8 16.2 13.4 15 12.2 13.4C11.2 15.2 9.4 16 9.4 18C9.4 19.6 10.6 20.6 12 20.6Z",
    "grove": "M21 2.6C11 2.4 3.6 7.2 3.6 14.4C3.6 16.8 4.5 18.8 5.8 20.2C7.8 14.6 11.6 10.6 16.6 7.8C12.4 11.6 9.4 15.6 8 21.4C8.9 21.8 9.8 22 10.8 22C18.4 22 21.4 13 21 2.6Z",
    "tide": "M1.6 20.4C1.4 10.4 7.4 3.6 14 3.6C18.6 3.6 21.8 6.4 22.4 10C20.8 8.4 18.4 7.8 16.6 8.6C14.2 9.8 14.4 12.8 16.6 13.6C18.2 14.2 19.8 13.6 20.8 12.6C20.6 17 16.8 20.4 11.6 20.4Z",
    "dusk": "M15.8 2C9 2.8 4.2 7.4 4.2 13C4.2 18.2 8.4 22.4 13.6 22.4C16.8 22.4 19.6 20.8 21.2 18.4C14.6 19.4 10.4 15.6 10.4 10.8C10.4 7.2 12.4 4 15.8 2Z",
    "storm": "M15 1.2L4.6 13.4L10.8 13.4L8.2 22.8L19.8 9.4L13.2 9.4Z",
    "stone": "M1 20.6L8.8 5L12.6 12.2L15 8.4L23 20.6ZM8.8 9L6.8 13L8.4 12.2L9.6 13.8L10.8 12.6Z",
}


def rng_of(name):
    return np.random.default_rng(sum((i + 7) * ord(c) for i, c in enumerate(name)) * 7919 % (2 ** 31))


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def field(rng, y, x, fy, fx, octaves=1):
    out, amp, tot = 0, 1.0, 0
    for _ in range(octaves):
        g = rng.random((int(np.ceil(fy)) + 4, int(np.ceil(fx)) + 4))
        out = out + amp * map_coordinates(g, [np.clip(y, 0, 1) * fy + 1, np.clip(x, 0, 1) * fx + 1], order=1, mode="nearest")
        tot += amp
        amp *= 0.5
        fy, fx = fy * 2.03, fx * 2.03
    return out / tot


def drops(a, rng, spots):
    h, w = a.shape
    for x, y, r in spots:
        r = max(r, 0.9)
        x0, x1, y0, y1 = int(max(0, x - 2 * r)), int(min(w, x + 2 * r + 2)), int(max(0, y - 2 * r)), int(min(h, y + 2 * r + 2))
        if x1 <= x0 or y1 <= y0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        ang = np.arctan2(yy - y, xx - x)
        rr = r * (1 + 0.07 * np.sin(ang * 2 + rng.random() * 6) + 0.04 * np.sin(ang * 3 + rng.random() * 6))
        d = np.hypot(xx - x, (yy - y) * (1 + 0.22 * rng.random()))
        a[y0:y1, x0:x1] = np.maximum(a[y0:y1, x0:x1], 1 - step(rr - 1.2, rr + 0.6, d))


def stroke(name, W, H, mid, half, dry=(1.25, 0.15), start=0.03, end=0.97, rag=0.10, startrag=0.014, bristle=30, spray=16, both=False, slant=0.0):
    rng = rng_of(name)
    w, h = W * SS, H * SS
    x = (np.arange(w) + 0.5) / w
    y = (np.arange(h) + 0.5) / h
    yc = PchipInterpolator(np.linspace(0, 1, len(mid)), mid)(x)
    hw = PchipInterpolator(np.linspace(0, 1, len(half)), half)(x)
    T = np.broadcast_to(x, (h, w))
    U = (y[:, None] - yc[None]) / np.maximum(hw[None], 1e-3)
    U = U * (1 + 0.10 * (field(rng, np.where(U > 0, 0.9, 0.1), T, 2, 9) - 0.5) + 0.05 * (field(rng, np.where(U > 0, 0.9, 0.1), T, 2, 70) - 0.5))
    V = np.clip(U * 0.5 + 0.5, 0, 1)
    broad = field(rng, V, T, bristle * 0.35, 2.2)
    hair = field(rng, V, T, bristle * 1.7, 3.4, 2)
    grain = gaussian_filter(rng.random((h, w)), 0.9)
    grain = (grain - grain.mean()) / grain.std()
    load = dry[0] + (dry[1] - dry[0]) * T ** 1.7
    if both:
        load = dry[1] + (dry[0] - dry[1]) * np.clip(1 - np.abs(T - 0.5) * 2, 0, 1) ** 0.6
    ink = load + 0.95 * (broad - 0.5) + 0.85 * (hair - 0.5) + 0.07 * grain - 0.30 * np.abs(U) ** 6
    a = step(0.12, 0.34, ink)
    a *= 1 - step(0.90, 1.0, np.abs(U) + 0.10 * (hair - 0.5))
    r1 = field(rng, V, np.zeros_like(V), bristle * 1.2, 1, 2)
    r2 = field(rng, V, np.ones_like(V), bristle * 1.2, 1, 2)
    e1 = end - rag * 1.9 * np.abs(r1 - 0.42) - 0.02 * np.abs(U) ** 2
    lump = field(rng, V, np.zeros_like(V), 3.2, 1)
    s1 = start + (startrag if not both else rag) * 1.9 * np.abs(r2 - 0.42) + slant * U + 0.030 * (lump - 0.5)
    s1 = s1 + (0.055 * hw[None] * h / w * 3.2 + 0.012) * (1 - np.sqrt(np.clip(1 - np.clip(np.abs(U), 0, 1) ** 2.4, 0, 1)))
    a *= (1 - step(e1 - 0.004, e1 + 0.006, T)) * step(s1 - 0.004, s1 + 0.004, T)
    spots = []
    for _ in range(spray):
        t = end - abs(rng.normal(0, 0.10)) + 0.03 if rng.random() < 0.6 else rng.random()
        side = rng.choice([-1, 1])
        yy = np.interp(t, x, yc) + side * np.interp(t, x, hw) * (1.05 + rng.exponential(0.35))
        spots.append((np.clip(t, 0.01, 0.99) * w, np.clip(yy, 0.03, 0.97) * h, SS * min(3.4, 0.45 + rng.exponential(0.65)) * H / 110))
    drops(a, rng, spots)
    dens = np.clip(0.30 + 0.55 * broad + 0.35 * (hair - 0.5) + 0.35 * step(0.70, 0.97, np.abs(U)) + 0.22 * (1 - step(start, start + 0.16, T)) - 0.25 * (1 - step(0.2, 0.75, ink)), 0, 1)
    return a, dens


def paint(a, dens, tint):
    lo, hi = (np.array(c, float) for c in TINT[tint])
    rgb = lo + (hi - lo) * dens[..., None]
    im = Image.fromarray(np.dstack([rgb, np.clip(a, 0, 1) * 255]).round().astype(np.uint8), "RGBA")
    w, h = im.size
    pre = np.asarray(im, float)
    pre[..., :3] *= pre[..., 3:] / 255
    chans = [Image.fromarray(pre[..., i].astype(np.float32)).resize((w // SS, h // SS), Image.LANCZOS) for i in range(4)]
    arr = np.dstack([np.asarray(c) for c in chans])
    al = np.clip(arr[..., 3:], 0, 255)
    out = np.where(al > 0.5, arr[..., :3] * 255 / np.maximum(al, 0.5), hi)
    return Image.fromarray(np.dstack([np.clip(out, 0, 255), al]).round().astype(np.uint8), "RGBA")


def splat(name, S, arms, core):
    rng = rng_of(name)
    n = S * SS
    yy, xx = np.mgrid[0:n, 0:n]
    dx, dy = (xx - n / 2) / (n / 2), (yy - n / 2) / (n / 2)
    main = rng.random() * 2 * np.pi
    m = np.zeros((n, n))
    for k in range(9):
        th, off = main + rng.normal(0, 1.3) if k % 3 else rng.random() * 6.283, core * (0.62 * rng.random() if k else 0)
        r = core * (0.80 if k == 0 else 0.30 + 0.30 * rng.random())
        m += np.clip(1 - np.hypot(dx - off * np.cos(th), dy - off * np.sin(th)) / (r * 1.45), 0, 1) ** 2
    ang = np.arctan2(dy, dx)
    m *= 1 + 0.10 * np.sin(ang * 7 + rng.random() * 6) + 0.07 * np.sin(ang * 12 + rng.random() * 6) + 0.05 * np.sin(ang * 19 + rng.random() * 6)
    a = step(0.118, 0.136, m)
    for _ in range(arms):
        th = main + rng.normal(0, 0.75) if rng.random() < 0.62 else rng.random() * 6.283
        near, far = core * (0.55 + 0.35 * rng.random()), core + (0.90 - core) * rng.random() ** 1.3
        ddx, ddy = np.cos(th), np.sin(th)
        t = np.clip((dx * ddx + dy * ddy - near) / max(far - near, 0.04), 0, 1)
        across = np.hypot(dx - ddx * (near + t * (far - near)), dy - ddy * (near + t * (far - near)))
        root = 0.010 + 0.040 * rng.random()
        thick = root * (1 - t) ** 1.6 + (0.004 + 0.014 * rng.random()) * np.exp(-((t - 0.97) / 0.10) ** 2)
        if rng.random() < 0.55:
            thick = thick * step(0.40, 0.62, t) * 0.8 + root * 0.9 * (1 - step(0.0, 0.34, t))
        a = np.maximum(a, 1 - step(thick - 0.004, thick + 0.003, across))
    spots = []
    for _ in range(arms * 2):
        th = main + rng.normal(0, 0.9) if rng.random() < 0.6 else rng.random() * 6.283
        q = core * 1.15 + (0.93 - core * 1.15) * rng.random()
        spots.append((n / 2 * (1 + np.cos(th) * q), n / 2 * (1 + np.sin(th) * q), n / 2 * min(0.040, 0.003 + rng.exponential(0.009)) * (1.3 - q)))
    drops(a, rng, spots)
    inside = distance_transform_edt(a > 0.5) / n
    dens = np.clip(0.62 + 0.55 * (field(rng, yy / n, xx / n, 5, 5, 3) - 0.5) + 0.35 * np.exp(-inside / 0.010) - 0.15 * step(0.05, 0.16, inside), 0, 1)
    return a, dens


def arrowhead(name, W, H):
    rng = rng_of(name)
    w, h = W * SS, H * SS
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx / w, yy / h
    out, dens = np.zeros((h, w)), np.zeros((h, w))
    for k, (p, q, wide) in enumerate((((0.16, 0.10), (0.90, 0.52), 0.115), ((0.10, 0.88), (0.90, 0.48), 0.105))):
        d = np.array(q) - np.array(p)
        L = np.hypot(*d)
        t = ((x - p[0]) * d[0] + (y - p[1]) * d[1]) / L ** 2
        u = (-(x - p[0]) * d[1] + (y - p[1]) * d[0]) / L + (0.05 if k else -0.05) * np.sin(np.clip(t, 0, 1) * np.pi)
        half = wide * np.interp(np.clip(t, 0, 1), (0, 0.2, 0.6, 0.9, 1), (0.35, 0.8, 1.0, 0.85, 0.55))
        V = np.clip(u / half * 0.5 + 0.5, 0, 1)
        hair = field(rng, V, np.clip(t, 0, 1), 22, 3, 2)
        a = 1 - step(0.86, 1.0, np.abs(u / half) + 0.12 * (hair - 0.5))
        a *= step(0.0, 0.06, t + 0.16 * (hair - 0.5)) * (1 - step(0.98, 1.05, t + 0.10 * np.abs(u / half)))
        a *= step(0.10, 0.30, 0.42 + 0.75 * np.clip(t, 0, 1) + 0.9 * (hair - 0.5))
        out = np.maximum(out, a)
        dens = np.maximum(dens, a * np.clip(0.40 + 0.6 * hair, 0, 1))
    return out, dens


def curves(d, k):
    toks = re.findall(r"[MLCZ]|-?\d*\.?\d+", d)
    paths, cur, i, cmd = [], [], 0, ""
    while i < len(toks):
        if toks[i] in "MLCZ":
            cmd = toks[i]
            i += 1
            if cmd == "Z":
                paths.append(cur)
                cur = []
            continue
        if cmd in "ML":
            cur.append((float(toks[i]) * k, float(toks[i + 1]) * k))
            i += 2
        else:
            p = [cur[-1]] + [(float(toks[i + j]) * k, float(toks[i + j + 1]) * k) for j in (0, 2, 4)]
            for t in np.linspace(0, 1, 18)[1:]:
                b = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
                cur.append(tuple(sum(c * q[j] for c, q in zip(b, p)) for j in (0, 1)))
            i += 6
    return paths


def emblem(clan, n, size):
    m = np.zeros((n, n), bool)
    for path in curves(MARK[clan], n * size / 24):
        im = Image.new("L", (n, n), 0)
        o = n * (1 - size) / 2
        ImageDraw.Draw(im).polygon([(x + o, y + o) for x, y in path], fill=255)
        m ^= np.asarray(im) > 127
    return m.astype(float)


def wax(clan, S=168, pieces=6):
    rng = rng_of("wax" + clan)
    n = S * SS
    yy, xx = np.mgrid[0:n, 0:n]
    dx, dy = (xx - n / 2) / (n / 2), (yy - n / 2) / (n / 2)
    ang, rad = np.arctan2(dy, dx), np.hypot(dx, dy)
    R = np.full_like(ang, 0.80)
    for k, amp in ((2, 0.030), (3, 0.030), (5, 0.022), (8, 0.010), (13, 0.005)):
        R += amp * np.sin(k * ang + rng.random() * 6.283)
    for _ in range(3):
        c = rng.random() * 6.283
        R += (0.03 + 0.05 * rng.random()) * np.exp(-((np.angle(np.exp(1j * (ang - c)))) / (0.16 + 0.12 * rng.random())) ** 2)
    q = rad / R
    press = 0.60 * (1 + 0.02 * np.sin(2 * ang + 1))
    height = 0.62 * np.sqrt(np.clip(1 - np.clip((q - 0.80) / 0.20, 0, 1) ** 2, 0, 1))
    height -= 0.30 * (1 - step(press - 0.045, press + 0.045, rad))
    height += 0.10 * np.exp(-((rad - press - 0.10) / 0.06) ** 2)
    ring = np.abs(rad - press * 0.86)
    height += 0.055 * (1 - step(0.012, 0.030, ring))
    em = gaussian_filter(emblem(clan, n, 0.40), 2.2)
    height += 0.17 * step(0.25, 0.75, em)
    height += 0.07 * (field(rng, yy / n, xx / n, 5, 5, 2) - 0.5) + 0.030 * (gaussian_filter(rng.random((n, n)), 2.2) - 0.5) * 3
    hs = gaussian_filter(height, 1.8)
    gy, gx = np.gradient(hs * n * 0.21)
    nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    nx, ny = -gx * nz, -gy * nz
    L = np.array((-0.52, -0.66, 0.62))
    L = L / np.linalg.norm(L)
    dif = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    hv = L + np.array((0, 0, 1))
    hv = hv / np.linalg.norm(hv)
    sp = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1)
    ao = np.clip(1 + 2.6 * (hs - gaussian_filter(hs, 9 * SS / 3)), 0.55, 1.18)
    base = np.array(WAX[clan], float) / 255
    lum = (0.26 + 0.92 * dif) * ao * (0.94 + 0.12 * field(rng, yy / n, xx / n, 6, 6, 2))
    rgb = base[None, None] * lum[..., None] + (base * 0.5 + 0.12)[None, None] * (np.clip(1 - nz, 0, 1) * 0.35)[..., None]
    rgb += (0.42 * sp ** 38 + 0.13 * sp ** 9)[..., None] * (0.55 + 0.45 * base)[None, None]
    alpha = 1 - step(0.985, 1.005, q)
    rgb *= (1 - 0.50 * step(0.93, 1.0, q) * (0.35 + 0.65 * step(-0.2, 0.9, dx * 0.6 + dy * 0.8)))[..., None]
    pts = np.array([(0.42 * np.cos(t) + 0.10 * rng.normal(), 0.42 * np.sin(t) + 0.10 * rng.normal()) for t in np.linspace(0, 6.283, pieces, endpoint=False) + rng.random()])
    pts[0] *= 0.25
    jx = dx + 0.10 * (field(rng, yy / n, xx / n, 9, 9, 3) - 0.5)
    jy = dy + 0.10 * (field(rng, yy / n, xx / n, 9, 9, 3) - 0.5)
    dist = np.stack([np.hypot(jx - a, jy - b) for a, b in pts])
    near = dist.argmin(0)
    shadow = gaussian_filter(np.roll(alpha, (int(2.4 * SS), int(1.2 * SS)), (0, 1)), 2.6 * SS) * 0.50
    whole = shrink(rgb, alpha, shadow)
    cells = []
    for k in range(pieces):
        m = near == k
        inside = distance_transform_edt(m)
        edge = np.exp(-inside / (1.5 * SS)) * (q < 0.96)
        c = rgb * (1 + 0.55 * edge[..., None]) + 0.10 * edge[..., None]
        al = alpha * gaussian_filter((inside > 0.7 * SS / 3).astype(float), 0.7)
        cells.append(shrink(c, al, None))
    row = Image.new("RGBA", (S * pieces, S), (0, 0, 0, 0))
    for k, c in enumerate(cells):
        row.paste(c, (k * S, 0))
    return whole, row


def outline(name, S, shape):
    rng = rng_of(name)
    n = S * SS
    yy, xx = np.mgrid[0:n, 0:n]
    dx, dy = (xx - n / 2) / (n / 2), (yy - n / 2) / (n / 2)
    ang = np.arctan2(dy, dx)
    wob = sum(a * np.sin(k * ang + rng.random() * 6.283) for k, a in ((2, 0.020), (3, 0.018), (5, 0.012), (9, 0.006)))
    if shape == "drop":
        t = np.clip((dy + 0.92) / 1.0, 0, 1)
        half = np.where(dy < 0.14, 0.60 * np.sin(t * np.pi / 2 * 0.98) ** 1.75, np.sqrt(np.clip(0.60 ** 2 - (dy - 0.22) ** 2, 0, 1)))
        lower = np.hypot(dx, dy - 0.24) - 0.62
        upper = np.abs(dx) - half
        d = np.where(dy < 0.10, upper * 0.8, np.minimum(lower, upper * 0.8)) + wob * 0.6
        d = np.maximum(d, np.maximum(-0.88 - dy, dy - 0.90))
    else:
        d = np.hypot(dx, dy * 1.04) - 0.70 + wob * 2.4 + 0.05 * (field(rng, yy / n, xx / n, 7, 7, 3) - 0.5)
    return rng, n, yy, xx, dx, dy, d


def drop(name, S, full):
    rng, n, yy, xx, dx, dy, d = outline("drop", S, "drop")
    inside = np.clip(-d, 0, 1)
    cloud = field(rng, yy / n, xx / n, 4, 4, 3)
    if full:
        a = 1 - step(-0.012, 0.012, d)
        tone = np.clip(0.30 + 0.75 * np.exp(-inside / 0.05) + 0.55 * (cloud - 0.4) + 0.30 * step(-0.2, 0.9, dy), 0, 1)
        lo, hi = np.array((0x3A, 0x9A, 0x90), float), np.array((0x0F, 0x4A, 0x48), float)
        rgb = lo + (hi - lo) * tone[..., None]
        shine = np.exp(-(((dx + 0.24) / 0.10) ** 2 + ((dy - 0.02) / 0.22) ** 2)) * 0.75
        rgb = rgb + (np.array((0xF2, 0xFB, 0xF4), float) - rgb) * shine[..., None]
        al = a * 0.98
    else:
        ring = np.exp(-((inside - 0.030) / 0.030) ** 2) * (d < 0.02)
        pale = name == "dropo"
        al = np.clip((1.15 if pale else 0.80) * ring * (0.65 + 0.7 * cloud) + (0.10 if pale else 0.16) * (d < 0) * (0.5 + cloud), 0, 1) * (1 - step(-0.004, 0.014, d))
        rgb = np.broadcast_to(np.array((0xBF, 0xDD, 0xD2) if pale else (0x3A, 0x5A, 0x54), float), (n, n, 3))
    return shrink(rgb / 255, al, None)


def blot(name, S, tint):
    rng, n, yy, xx, dx, dy, d = outline(name, S, "blot")
    a = 1 - step(-0.014, 0.014, d)
    spots = [(n / 2 * (1 + np.cos(t) * q), n / 2 * (1 + np.sin(t) * q), n * r) for t, q, r in ((rng.random() * 6.283, 0.80 + 0.12 * rng.random(), 0.008 + 0.018 * rng.random()) for _ in range(7))]
    drops(a, rng, spots)
    dens = np.clip(0.55 + 0.6 * (field(rng, yy / n, xx / n, 4, 4, 3) - 0.5) + 0.4 * np.exp(-np.clip(-d, 0, 1) / 0.05), 0, 1)
    return paint(a, dens, tint)


def edge(name, W=360, H=504):
    rng = rng_of(name)
    w, h = W * 2, H * 2
    yy, xx = np.mgrid[0:h, 0:w]
    r = 30.0
    qx, qy = np.abs(xx - w / 2) - (w / 2 - 9 - r), np.abs(yy - h / 2) - (h / 2 - 9 - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    d = d + 7 * (field(rng, yy / h, xx / w, 5, 4, 2) - 0.5) + 2.2 * (field(rng, yy / h, xx / w, 60, 44) - 0.5)
    thick = 2.2 + 4.2 * field(rng, yy / h, xx / w, 4, 3, 2) ** 2
    line = 1 - step(thick - 0.9, thick + 0.9, np.abs(d))
    hair = field(rng, yy / h, xx / w, 110, 80, 2)
    line = line * step(0.16, 0.34, 0.62 * field(rng, yy / h, xx / w, 6, 5) + 0.62 * hair)
    out = np.dstack([np.full((h, w), c, float) for c in (0x22, 0x18, 0x12)] + [np.clip(line, 0, 1) * 255])
    return Image.fromarray(out.round().astype(np.uint8), "RGBA").resize((W, H), Image.LANCZOS)


def wrap_noise(rng, n, scale, aspect=1.0):
    f = np.fft.fft2(rng.standard_normal((n, n)))
    ky, kx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n), indexing="ij")
    g = np.real(np.fft.ifft2(f * np.exp(-2 * (np.pi * scale) ** 2 * (kx ** 2 * aspect ** 2 + ky ** 2))))
    return (g - g.mean()) / g.std()


def paper(name, n=512):
    rng = rng_of(name)
    v = 0.7 * wrap_noise(rng, n, 46) + 0.4 * wrap_noise(rng, n, 14) + 0.7 * wrap_noise(rng, n, 1.1) + 0.45 * wrap_noise(rng, n, 1.0, 9) + 0.35 * wrap_noise(rng, n, 1.0, 0.12)
    yy, xx = np.mgrid[0:n, 0:n]
    fib = np.zeros((n, n))
    for _ in range(150):
        x, y, th, L = rng.random() * n, rng.random() * n, rng.random() * np.pi, 6 + 22 * rng.random()
        bend = rng.normal(0, 0.05)
        for t in np.linspace(0, 1, int(L * 2)):
            a = th + bend * t * L * 0.3
            fib[int(y + np.sin(a) * t * L) % n, int(x + np.cos(a) * t * L) % n] += rng.choice([-1, 1]) * 0.0 + 0.8
    v = v / v.std() - 1.1 * gaussian_filter(fib, 0.6, mode="wrap")
    base = np.array(PAPER, float)
    warm = wrap_noise(rng, n, 60)
    rgb = base + v[..., None] * np.array((1.9, 2.1, 2.7)) + warm[..., None] * np.array((0.5, 0.1, -1.0))
    return Image.fromarray(np.clip(rgb, 0, 255).round().astype(np.uint8), "RGB")


def slip(name, W, H, unit):
    rng = rng_of(name)
    w, h = W * 2, H * 2
    yy, xx = np.mgrid[0:h, 0:w]
    y, x = yy / h, xx / w
    u = unit * 2
    fy, fx = h / u, w / u
    tear = 0.30 * u * (field(rng, y, x, fy * 0.7, fx * 0.7, 2) - 0.5) + 0.17 * u * (field(rng, y, x, fy * 3.2, fx * 3.2, 2) - 0.5) + 0.06 * u * (field(rng, y, x, fy * 11, fx * 11) - 0.5)
    gap, r = 0.30 * u, 0.22 * u
    qx, qy = np.abs(xx - w / 2) - (w / 2 - gap - r), np.abs(yy - h / 2) - (h / 2 - gap - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r + tear
    body = 1 - step(-1.4, 1.4, d)
    inner = 1 - step(-1.4, 1.4, d + 0.06 * u + 0.10 * u * field(rng, y, x, fy * 2.4, fx * 2.4, 2))
    shade = gaussian_filter(np.roll(body, int(0.10 * u), 0), 0.15 * u)
    grain = gaussian_filter(rng.standard_normal((h, w)), 1.2)
    base = np.array(PAPER, float) + 1.7 * (grain / grain.std())[..., None]
    rim = np.array((0xFD, 0xF9, 0xEE), float)
    rgb = base * inner[..., None] + rim * (1 - inner[..., None])
    rgb = rgb - 22 * (np.exp(-np.clip(-d, 0, None) / (0.42 * u)) * inner)[..., None] * np.array((0.55, 0.75, 1.0))
    al = body + 0.55 * shade * (1 - body)
    out = np.where(body[..., None] > 0.02, rgb, np.array((0x1A, 0x0E, 0x06), float))
    pre = out * al[..., None]
    chans = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32)).resize((W, H), Image.LANCZOS)) for i in range(3)]
    a = np.clip(np.asarray(Image.fromarray(al.astype(np.float32)).resize((W, H), Image.LANCZOS)), 0, 1)
    c = np.dstack(chans) / np.maximum(a, 1 / 255)[..., None]
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), a * 255]).round().astype(np.uint8), "RGBA")


def fade(name, W=720, H=640):
    rng = rng_of(name)
    h, w = H * 2, W * 2
    yy, xx = np.mgrid[0:h, 0:w]
    y, x = yy / (h * 0.66), xx / w
    big = field(rng, y, x, 2.2, 3.4, 3)
    mid = field(rng, y, x, 7, 12, 3)
    hair = field(rng, np.clip(y + 0.05 * (big - 0.5), 0, 1), x, 90, 3.2, 2)
    level = y + 0.34 * (big - 0.5) + 0.10 * (mid - 0.5) + 0.13 * (hair - 0.5)
    al = 0.62 * step(0.16, 0.62, level) + 0.38 * step(0.44, 0.56, level)
    al = np.maximum(al, step(0.62, 0.92, y)) * step(0.0, 0.10, y) * (1 - step(1.24, 1.50, y))
    al = np.asarray(Image.fromarray((al * 255).astype(np.float32)).resize((W, H), Image.LANCZOS))
    return Image.fromarray(np.dstack([np.full((H, W), c, float) for c in PAPER] + [np.clip(al, 0, 255)]).round().astype(np.uint8), "RGBA")


def fade_side(name, W=900, H=720):
    rng = rng_of(name)
    h, w = H * 2, W * 2
    yy, xx = np.mgrid[0:h, 0:w]
    y, x = yy / h, xx / w
    big = field(rng, y, np.zeros_like(x), 3.1, 1, 2)
    mid = field(rng, y, x, 17, 2.4, 2)
    hair = field(rng, y, x, 170, 2.6, 2)
    level = x - 0.15 - 0.17 * (big - 0.5) - 0.16 * (mid - 0.5) - 0.20 * (hair - 0.5)
    al = 0.80 * step(-0.035, 0.045, level) + 0.20 * step(0.02, 0.22, level)
    al = al * step(0.0, 0.05, x)
    al = np.asarray(Image.fromarray((al * 255).astype(np.float32)).resize((W, H), Image.LANCZOS))
    return Image.fromarray(np.dstack([np.zeros((H, W, 3)), np.clip(al, 0, 255)]).round().astype(np.uint8), "RGBA")


def band(name, W=720, H=480):
    """mask of a picture laid down with a wide brush: dry bristles at both ends, a slightly uneven edge above and below"""
    rng = rng_of(name)
    h, w = H * 2, W * 2
    yy, xx = np.mgrid[0:h, 0:w]
    y, x = yy / h, xx / w
    al = np.ones((h, w))
    for side in (x, 1 - x):
        big = field(rng, y, np.zeros_like(x), 3.4, 1, 2)
        mid = field(rng, y, x, 15, 2.4, 2)
        hair = field(rng, y, x, 120, 2.4, 2)
        al *= step(-0.03, 0.04, side - 0.055 - 0.09 * (big - 0.5) - 0.10 * (mid - 0.5) - 0.13 * (hair - 0.5)) * step(0, 0.012, side)
    for side in (y, 1 - y):
        run = field(rng, np.zeros_like(y), x, 1, 5, 3)
        hair = field(rng, y, x, 60, 9, 2)
        al *= step(-0.014, 0.014, side - 0.045 - 0.055 * (run - 0.5) - 0.05 * (hair - 0.5)) * step(0, 0.01, side)
    al = np.asarray(Image.fromarray((al * 255).astype(np.float32)).resize((W, H), Image.LANCZOS))
    return Image.fromarray(np.dstack([np.zeros((H, W, 3)), np.clip(al, 0, 255)]).round().astype(np.uint8), "RGBA")


def night(name, W=540, H=960):
    rng = rng_of(name)
    yy, xx = np.mgrid[0:H, 0:W]
    y, x = yy / H, xx / W
    sweep = field(rng, np.clip(y + 0.10 * np.sin(x * 3), 0, 1), x, 46, 2.4, 2)
    cloud = field(rng, y, x, 5, 3, 4)
    rim = np.clip(np.hypot((x - 0.5) * 1.5, (y - 0.42) * 1.25), 0, 1)
    al = np.clip(0.80 + 0.16 * (cloud - 0.5) + 0.12 * (sweep - 0.5) + 0.16 * rim ** 2, 0, 0.97)
    base = np.array((0x1C, 0x14, 0x0F), float) + (np.array((0x35, 0x27, 0x1E), float) - np.array((0x1C, 0x14, 0x0F), float)) * np.clip(1.1 * (cloud - 0.42) + 0.5 * (sweep - 0.5), 0, 1)[..., None]
    return Image.fromarray(np.dstack([base, al * 255]).round().astype(np.uint8), "RGBA")


def shrink(rgb, alpha, shadow):
    n = alpha.shape[0]
    al = alpha if shadow is None else alpha + shadow * (1 - alpha)
    pre = np.clip(rgb, 0, 1) * alpha[..., None]
    chans = [Image.fromarray((pre[..., i] * 255).astype(np.float32)).resize((n // SS, n // SS), Image.LANCZOS) for i in range(3)]
    a = np.clip(np.asarray(Image.fromarray((al * 255).astype(np.float32)).resize((n // SS, n // SS), Image.LANCZOS)), 0, 255)
    c = np.dstack([np.asarray(k) for k in chans]) * 255 / np.maximum(a, 1)[..., None]
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), a]).round().astype(np.uint8), "RGBA")


def pack_mini(H=240):
    k = 2 * H / 846
    W = int(516 * k)
    im = Image.new("RGBA", (W, 2 * H), (0, 0, 0, 0))

    def put(name, x, y, w, h, turn=0):
        p = Image.open(UI / f"{name}.webp").convert("RGBA").resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
        p = p.rotate(-turn, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(p, (int((x + w / 2) * k - p.width / 2), int((y + h / 2) * k - p.height / 2)))

    put("pack_paper", 0, 0, 516, 846)
    put("pack_d", 225, 423, 71, 418)
    put("pack_t", 225, 7, 71, 416, 180)
    put("pack_l", 96.5, 292.5, 73, 254, 90)
    put("pack_r", 349.5, 293.5, 73, 252, -90)
    put("pack_wax", 140, 301, 239, 243)
    n = int(140 * k) * 4
    mark = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    for m in re.finditer(r'<path ([^>]*)>', (UI.parent / "icons" / "stamp.svg").read_text(encoding="utf-8")):
        fill, d = re.search(r'fill="(#[0-9a-f]{6})"', m.group(1)), re.search(r' d="([^"]*)"', m.group(1))
        if fill and d:
            for path in curves(d.group(1), 1):
                if len(path) > 2:
                    ImageDraw.Draw(mark).polygon([((x - 3.77) / 92.46 * n, (y - 3.77) / 92.46 * n) for x, y in path], fill=fill.group(1))
    mark = mark.resize((n // 4, n // 4), Image.LANCZOS)
    im.alpha_composite(mark, (int(259.5 * k - n / 8), int(422.5 * k - n / 8)))
    return im.resize((W // 2, H), Image.LANCZOS)


def frame_c():
    a = np.asarray(Image.open(UI / "big_frame.webp").convert("RGBA")).astype(float)
    lum = a[..., :3].mean(-1)
    lum = np.clip((lum - np.percentile(lum[a[..., 3] > 120], 2)) / 60, 0, 1)
    rng = rng_of("frame_c")
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    k = np.clip(0.35 + 0.55 * field(rng, yy / h, xx / w, 9, 5, 3) + 0.25 * lum, 0, 1)[..., None]
    rgb = np.array((0xC6, 0x9A, 0x4E), float) + (np.array((0xFA, 0xEE, 0xCE), float) - np.array((0xC6, 0x9A, 0x4E), float)) * k
    return Image.fromarray(np.dstack([rgb, a[..., 3]]).round().astype(np.uint8), "RGBA")


PARTS = {
    "b1": lambda n: stroke(n, 640, 150, (0.56, 0.47, 0.44, 0.50), (0.27, 0.31, 0.30, 0.22), (1.30, 0.32), rag=0.10, slant=0.010),
    "b2": lambda n: stroke(n, 640, 150, (0.42, 0.52, 0.56, 0.46), (0.20, 0.30, 0.31, 0.25), (1.15, 0.24), rag=0.12, bristle=38, slant=-0.014),
    "b3": lambda n: stroke(n, 640, 150, (0.50, 0.50, 0.47, 0.42), (0.30, 0.27, 0.29, 0.17), (1.40, 0.10), rag=0.17, bristle=26, slant=0.016),
    "b4": lambda n: stroke(n, 640, 150, (0.60, 0.48, 0.45, 0.55), (0.16, 0.28, 0.31, 0.27), (1.10, 0.42), rag=0.08, bristle=44, slant=0.006),
    "b5": lambda n: stroke(n, 640, 150, (0.45, 0.45, 0.53, 0.55), (0.29, 0.32, 0.26, 0.20), (1.22, 0.16), rag=0.14, bristle=22, slant=-0.010),
    "b6": lambda n: stroke(n, 640, 150, (0.52, 0.55, 0.50, 0.44), (0.24, 0.27, 0.32, 0.22), (1.35, 0.26), rag=0.12, bristle=33, slant=0.020),
    "u1": lambda n: stroke(n, 420, 44, (0.60, 0.46, 0.48, 0.40), (0.10, 0.22, 0.19, 0.05), (1.45, 0.25), rag=0.16, bristle=9, spray=3),
    "u2": lambda n: stroke(n, 420, 44, (0.40, 0.54, 0.52, 0.60), (0.20, 0.17, 0.23, 0.06), (1.30, 0.35), rag=0.14, bristle=8, spray=2),
    "u3": lambda n: stroke(n, 420, 44, (0.50, 0.42, 0.55, 0.45), (0.07, 0.24, 0.16, 0.10), (1.50, 0.15), rag=0.22, bristle=10, spray=4),
    "u4": lambda n: stroke(n, 420, 44, (0.55, 0.52, 0.44, 0.52), (0.22, 0.14, 0.18, 0.05), (1.35, 0.30), rag=0.12, bristle=7, spray=2),
    "band": lambda n: stroke(n, 1100, 300, (0.52, 0.49, 0.50, 0.48), (0.34, 0.40, 0.39, 0.33), (1.20, 0.30), start=0.015, end=0.985, rag=0.09, startrag=0.06, bristle=70, spray=26),
    "line": lambda n: stroke(n, 1200, 90, (0.52, 0.46, 0.53, 0.49, 0.51), (0.14, 0.26, 0.20, 0.27, 0.12), (1.10, 0.32), start=0.01, end=0.99, rag=0.10, startrag=0.06, bristle=16, spray=14),
    "slash": lambda n: stroke(n, 900, 170, (0.66, 0.52, 0.45, 0.40), (0.02, 0.26, 0.30, 0.02), (1.30, 0.10), start=0.01, end=0.99, rag=0.12, bristle=34, spray=30),
    "arrow": lambda n: stroke(n, 640, 80, (0.50, 0.50, 0.50, 0.50), (0.06, 0.16, 0.24, 0.30), (1.15, 0.75), start=0.01, end=1.05, rag=0.03, bristle=20, spray=0),
    "arrowhead": lambda n: arrowhead(n, 150, 150),
    "splat1": lambda n: splat(n, 300, 16, 0.34),
    "splat2": lambda n: splat(n, 300, 22, 0.24),
    "splat3": lambda n: splat(n, 300, 12, 0.40),
    "splat4": lambda n: splat(n, 220, 10, 0.30),
}
COLOURS = {"arrow": "r", "arrowhead": "r", "slash": "rk", "band": "k", "line": "krg", "splat2": "rkg"}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="")
    ap.add_argument("--out", default=str(UI))
    ap.add_argument("--sheet", default="")
    a = ap.parse_args()
    out, want, made = Path(a.out), [w for w in a.only.split(",") if w], []
    out.mkdir(parents=True, exist_ok=True)
    hit = lambda n: not want or any(n.startswith(w) for w in want)
    for name, fn in PARTS.items():
        if hit(name):
            al, dens = fn(name)
            for c in COLOURS.get(name, "rkc" if name[0] == "u" else "rk"):
                im = paint(al, dens, c)
                im.save(out / f"{name}_{c}.webp", quality=82, alpha_quality=90, method=6)
                made.append((f"{name}_{c}", im))
    whole_parts = {"drop": lambda: drop("drop", 120, True), "dropx": lambda: drop("dropx", 120, False), "dropo": lambda: drop("dropo", 120, False), "blot_k": lambda: blot("blot1", 120, "k"), "blot_r": lambda: blot("blot2", 120, "r"), "blot_c": lambda: blot("blot3", 120, "c"),
                   "edge1": lambda: edge("edge1"), "edge2": lambda: edge("edge2"), "edge3": lambda: edge("edge3"), "night": lambda: night("night"),
                   "paper": lambda: paper("paper"), "fade": lambda: fade("fade"), "sidefade": lambda: fade_side("sidefade"), "band1": lambda: band("band1"), "band2": lambda: band("band2"), "band3": lambda: band("band3"), "slip": lambda: slip("slip", 760, 860, 66), "slipw": lambda: slip("slipw", 840, 400, 66), "pack_mini": pack_mini, "frame_c": frame_c}
    for name, fn in whole_parts.items():
        if hit(name):
            im = fn()
            im.save(out / f"{name}.webp", quality={"night": 80, "paper": 93, "fade": 80}.get(name, 88), alpha_quality=90, method=6)
            made.append((name, im))
    for clan in WAX:
        if hit("wax_" + clan) or hit("waxp_" + clan):
            whole, row = wax(clan)
            whole.save(out / f"wax_{clan}.webp", quality=90, method=6)
            row.save(out / f"waxp_{clan}.webp", quality=88, method=6)
            made += [(f"wax_{clan}", whole), (f"waxp_{clan}", row)]
    if a.sheet and made:
        x = y = line = 0
        W = 1900
        spots = []
        for n, im in made:
            if x + im.width > W:
                x, y, line = 0, y + line + 8, 0
            spots.append((n, im, x, y))
            x, line = x + im.width + 12, max(line, im.height)
        sh = Image.new("RGB", (W, y + line), (228, 211, 176))
        for n, im, x, y in spots:
            sh.paste(im, (x, y), im)
        sh.save(a.sheet, quality=90)
    print(len(made), "parts,", round(sum((out / f"{n}.webp").stat().st_size for n, _ in made) / 1024), "KB")


if __name__ == "__main__":
    main()
