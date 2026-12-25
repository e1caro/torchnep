"""Things to wear that need no painting: eight waxes, seven inks, five card edges, five boosters and nine kinds of small things that fly out of a broken seal.

Everything starts from the ink files that are already in sealfall/ui, or is drawn as a small ink sprite.

usage:
    python make_x_cosmetics.py                 makes everything
    python make_x_cosmetics.py wax ink         only these (wax ink edge pack brk)
    python make_x_cosmetics.py --sheet DIR     also writes one contact sheet for each kind into DIR
    python make_x_cosmetics.py --help

writes into sealfall/ui
    wax_CLAN_X.webp waxp_CLAN_X.webp waxx_CLAN_X.webp    X: honey moss plum bone copper frost marble ash
    arrow_X.webp arrowhead_X.webp splat1..4_X.webp       X: black gold sea moss violet chalk char
    edge1..3_X.webp                                      X: gilt copper frost vine char
    pack_paper_X.webp pack_d/t/l/r_X.webp pack_mini_X.webp pack_mini2_X.webp   X: sail bake night map moss
    brk_X.webp                                           X: petal feather spark snow coin moth leaf foam cog, six drawings side by side
"""
import argparse
import math
import random
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

UI = Path(__file__).resolve().parent.parent / "ui"
CLANS = ("cinder", "grove", "tide", "dusk", "storm", "stone")
INK = (38, 26, 18)
CREAM = (248, 239, 219)

WAX = {
    "honey": ((0, (44, 16, 0)), (.30, (104, 46, 2)), (.55, (184, 98, 8)), (.75, (236, 156, 34)), (1, (255, 236, 170))),
    "moss": ((0, (18, 26, 8)), (.30, (44, 60, 20)), (.55, (92, 112, 46)), (.75, (142, 158, 88)), (1, (230, 234, 190))),
    "plum": ((0, (28, 6, 26)), (.30, (68, 18, 58)), (.55, (118, 40, 98)), (.75, (166, 88, 144)), (1, (244, 212, 234))),
    "bone": ((0, (70, 56, 40)), (.30, (138, 118, 90)), (.55, (206, 190, 158)), (.75, (232, 222, 196)), (1, (255, 252, 240))),
    "copper": ((0, (48, 16, 6)), (.30, (112, 44, 20)), (.55, (182, 88, 48)), (.75, (222, 138, 92)), (1, (255, 226, 196))),
    "frost": ((0, (34, 58, 78)), (.30, (92, 128, 150)), (.55, (164, 196, 210)), (.75, (210, 230, 238)), (1, (255, 255, 255))),
    "ash": ((0, (22, 20, 20)), (.30, (56, 53, 51)), (.55, (104, 99, 95)), (.75, (148, 142, 136)), (1, (228, 224, 218))),
    "black": ((0, (6, 6, 9)), (.30, (20, 20, 25)), (.55, (45, 44, 52)), (.75, (92, 90, 102)), (1, (214, 210, 222))),
    "red": ((0, (52, 4, 4)), (.30, (112, 14, 12)), (.55, (176, 34, 24)), (.75, (216, 74, 52)), (1, (255, 206, 184))),
    "gold": ((0, (92, 52, 6)), (.30, (164, 104, 20)), (.55, (222, 164, 58)), (.75, (246, 206, 112)), (1, (255, 244, 200))),
}
WAXES = ("honey", "moss", "plum", "bone", "copper", "frost", "marble", "ash")
INKS = {
    "black": ((14, 11, 10), (58, 50, 46)),
    "gold": ((128, 78, 10), (244, 204, 104)),
    "sea": ((10, 44, 66), (48, 124, 150)),
    "moss": ((32, 46, 14), (98, 126, 54)),
    "violet": ((46, 26, 66), (118, 88, 142)),
    "chalk": ((206, 200, 188), (255, 253, 246)),
    "char": ((26, 25, 25), (92, 88, 86)),
}
EDGES = ("gilt", "copper", "frost", "vine", "char")
PACKS = {
    "sail": ((236, 226, 202), (22, 70, 98), (96, 160, 180)),
    "bake": ((246, 232, 206), (92, 50, 22), (190, 126, 74)),
    "night": ((52, 46, 52), (118, 72, 10), (240, 196, 92)),
    "map": ((226, 204, 160), (44, 62, 30), (128, 146, 82)),
    "moss": ((150, 158, 118), (92, 34, 18), (196, 104, 60)),
}
SPRITES = ("petal", "feather", "spark", "snow", "coin", "moth", "leaf", "foam", "cog")


def seed_of(*a):
    return zlib.crc32("/".join(map(str, a)).encode())


def load(name):
    return np.asarray(Image.open(UI / f"{name}.webp").convert("RGBA"), np.float32) / 255


def save(rgb, al, name, q=82):
    a = np.dstack([np.clip(rgb, 0, 1), np.clip(al, 0, 1)]) * 255
    f = UI / f"{name}.webp"
    Image.fromarray(a.round().astype(np.uint8), "RGBA").save(f, quality=q, alpha_quality=88, method=6)
    return f.stat().st_size


def lum(a):
    return a[..., :3].max(-1) * .7 + a[..., :3].mean(-1) * .3


def ramp(t, steps):
    xs, cs = zip(*steps)
    return np.stack([np.interp(t, xs, [c[k] for c in cs]) for k in range(3)], -1) / 255


def noise(shape, cell, seed, octaves=3):
    """soft noise from 0 to 1; cell is (across, down) or one number, in pixels"""
    rng = np.random.default_rng(seed)
    h, w = shape
    cx, cy = cell if isinstance(cell, tuple) else (cell, cell)
    out, tot = np.zeros(shape, np.float32), 0
    for k in range(octaves):
        gw, gh = max(2, round(w / cx * 2 ** k) + 2), max(2, round(h / cy * 2 ** k) + 2)
        g = Image.fromarray(rng.random((gh, gw)).astype(np.float32))
        out += np.asarray(g.resize((w, h), Image.BICUBIC)) / 2 ** k
        tot += 1 / 2 ** k
    out /= tot
    lo, hi = np.percentile(out, (1, 99))
    return np.clip((out - lo) / (hi - lo + 1e-6), 0, 1)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def comb(shape, r):
    """1 on the walls between six-sided cells of radius r, 0 inside them"""
    y, x = np.mgrid[:shape[0], :shape[1]].astype(np.float32)
    w, h = r * 3 ** .5, r * 3
    d = []
    for ox, oy in ((0, 0), (w / 2, h / 2)):
        px, py = np.abs((x - ox + w / 2) % w - w / 2), np.abs((y - oy + h / 2) % h - h / 2)
        d.append(np.maximum(px, px * .5 + py * 3 ** .5 / 2) / (w / 2))
    return step(.80, .95, np.minimum(*d))


def make_wax():
    size = 0
    for clan in CLANS:
        base = load(f"wax_{clan}")
        lo, mid, hi = np.percentile(lum(base)[base[..., 3] > .95], (2, 50, 99.6))
        for kind in ("wax", "waxx", "waxp"):
            a = load(f"{kind}_{clan}")
            t = np.interp(lum(a), (0, lo, mid, hi, 1), (0, .16, .55, .96, 1)).astype(np.float32)
            sh = t.shape
            for x in WAXES:
                sd = seed_of(x, clan, kind)
                if x == "marble":
                    v = np.abs(noise(sh, 58, sd, 4) - .5) * 2
                    m = step(.20, .34, v + .10 * noise(sh, 12, sd + 1, 2) - .05)[..., None]
                    rgb = ramp(t, WAX["black"]) * (1 - m) + ramp(np.clip(t * 1.04, 0, 1), WAX["red"]) * m
                elif x == "ash":
                    fleck = step(.80, .86, noise(sh, 9, sd, 2))[..., None]
                    rgb = ramp(t, WAX["ash"]) * (1 - fleck) + ramp(np.clip(t + .16, 0, 1), WAX["gold"]) * fleck
                elif x == "frost":
                    needle = step(.70, .92, np.maximum(noise(sh, (34, 5), sd, 2), noise(sh, (5, 30), sd + 1, 2)))
                    rgb = ramp(np.clip(t + .22 * needle - .03, 0, 1), WAX["frost"])
                elif x == "honey":
                    rgb = ramp(np.clip(t + .13 * comb(sh, max(sh[0] / 15, 4)) - .03, 0, 1), WAX["honey"])
                elif x == "bone":
                    grain = noise(sh, (4, 26), sd, 2)
                    rgb = ramp(np.clip(t - .12 * step(.62, .9, grain), 0, 1), WAX["bone"])
                else:
                    rgb = ramp(np.clip(t + .05 * (noise(sh, 30, sd) - .5), 0, 1), WAX[x])
                size += save(rgb, a[..., 3], f"{kind}_{clan}_{x}", 80)
    return size


def rimmed(rgb, al, tone, grow, soft, k):
    """a thin pale (or dark) rim under the ink, so that it can be read on every table"""
    im = Image.fromarray((al * 255).astype(np.uint8))
    halo = np.asarray(im.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(soft)), np.float32) / 255 * k
    out = al + halo * (1 - al)
    c = (rgb * al[..., None] + np.array(tone, np.float32) / 255 * (halo * (1 - al))[..., None]) / np.maximum(out, 1e-4)[..., None]
    return c, out


def make_ink():
    size = 0
    for part in ("arrow", "arrowhead", "splat1", "splat2", "splat3", "splat4"):
        a = load(part + "_r")
        al = a[..., 3]
        v = lum(a)
        lo, hi = np.percentile(v[al > .6], (3, 97))
        t = np.clip((v - lo) / (hi - lo + 1e-6), 0, 1)
        line = part == "arrow"
        for x, (dark, light) in INKS.items():
            sd = seed_of(x, part)
            d, l = np.array(dark, np.float32) / 255, np.array(light, np.float32) / 255
            u, b = t.copy(), al.copy()
            run = noise(al.shape, (150, 2.4) if line else (22, 22), sd, 3)
            if x == "gold":
                leaf = noise(al.shape, (30, 14) if line else 26, sd + 1, 4)
                u = np.clip(.18 + .5 * leaf + .4 * step(.55, .75, leaf) * run, 0, 1)
                b = b * (1 - .85 * step(.90, .97, noise(al.shape, 9, sd + 2, 2)))
            elif x in ("chalk", "char"):
                grain = noise(al.shape, 3.2, sd + 3, 2)
                b = b * step(.16, .42, .62 * grain + .55 * run + .10)
                u = np.clip(.35 + .6 * run + .2 * (grain - .5), 0, 1)
            else:
                u = np.clip(.65 * t + .45 * run - .05, 0, 1)
            rgb = d + (l - d) * u[..., None]
            if x == "chalk":
                rgb, b = rimmed(rgb, b, (52, 42, 34), 5, 1.6, .5)
            else:
                rgb, b = rimmed(rgb, b, CREAM, 5, 1.1, .80 if x in ("black", "char", "violet", "sea") else .6)
            size += save(rgb, b, f"{part}_{x}")
    return size


def ring(shape, wob):
    """distance in pixels from the rounded border of a card, wavy by wob"""
    h, w = shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = 23
    qx, qy = np.abs(x - (w - 1) / 2) - (w / 2 - r), np.abs(y - (h - 1) / 2) - (h / 2 - r)
    d = -(np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r)
    return d + wob


def pen(d, pts, w, fill, seed, wob=.3):
    """a pen line as overlapping dots, thick in the middle"""
    rng = random.Random(seed)
    n = len(pts)
    ph = rng.uniform(0, 6)
    for i, (x, y) in enumerate(pts):
        k = i / max(1, n - 1)
        r = w * (.35 + .65 * math.sin(math.pi * min(1, k * 1.25 + .12)) ** .6) * (1 + wob * .5 * math.sin(k * 11 + ph)) / 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def curve(pts, n=26, closed=False):
    p = list(pts)
    p = [p[-1]] + p + p[:2] if closed else [p[0]] + p + [p[-1]]
    out = []
    for a, b, c, e in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t ** 3) for k in (0, 1)))
    return out if closed else out + [p[-2]]


def needles(sh, S, sd):
    """ice crystals that grow inwards from the four sides, short at the lower left where the numbers stand"""
    h, w = sh
    im = Image.new("RGBA", (w * S, h * S), (120, 158, 182, 0))
    dr = ImageDraw.Draw(im)
    rng = random.Random(sd)

    def spike(x, y, a, long, wide, tone):
        ca, sa = math.cos(a), math.sin(a)
        q = [((x + u * ca - v * sa) * S, (y + u * sa + v * ca) * S) for u, v in ((-3, -wide), (long * .5, -wide * .55), (long, 0), (long * .5, wide * .55), (-3, wide))]
        dr.polygon(q, fill=tone + (255,))
        dr.line([q[0], q[1], q[2]], fill=(58, 96, 122, 255), width=max(1, round(S * .6)))

    tones = ((150, 186, 206), (186, 212, 226), (120, 162, 188), (222, 236, 243))
    for side in range(4):
        long = (w, h)[side % 2]
        at = 12
        while at < long - 12:
            x, y, a = ((at, 6, math.pi / 2), (w - 6, at, math.pi), (at, h - 6, -math.pi / 2), (6, at, 0))[side]
            low = side == 2 and x < 130 or side == 3 and y > h - 120
            far = rng.uniform(5, 10) if low else rng.choice((rng.uniform(7, 13), rng.uniform(12, 23)))
            a += rng.uniform(-.34, .34)
            if far > 13:
                for k in (.45, .68):
                    for t in (-.95, .95):
                        spike(x + far * k * math.cos(a), y + far * k * math.sin(a), a + t, far * .34, .9, rng.choice(tones))
            spike(x, y, a, far, rng.uniform(1.6, 2.7), rng.choice(tones))
            at += rng.uniform(5, 11)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255


def make_edge():
    size = 0
    S = 3
    for n in (1, 2, 3):
        base = load(f"edge{n}")
        ink = base[..., 3]
        sh = ink.shape
        h, w = sh
        for x in EDGES:
            sd = seed_of(x, n)
            d = ring(sh, 1.6 * (noise(sh, 60, sd, 2) - .5))
            inkrgb = np.broadcast_to(np.array(INK, np.float32) / 255, sh + (3,))
            if x in ("gilt", "copper"):
                band = step(2, 4, d) * (1 - step(12.5, 14.5, d + 2.4 * (noise(sh, 16, sd + 1) - .5)))
                leaf = np.clip(.16 + .62 * noise(sh, (46, 22), sd + 2, 4) + .30 * step(.6, .85, noise(sh, 40, sd + 3, 2)), 0, 1)
                rgb = ramp(leaf, WAX["gold" if x == "gilt" else "copper"])
                band *= 1 - .8 * step(.90, .96, noise(sh, 11, sd + 4, 2))
                line = np.exp(-((d - 14.6) / 1.15) ** 2) * .92
            elif x == "frost":
                teeth = noise(sh, 9, sd + 1, 3)
                band = step(1.5, 3, d) * (1 - step(8.5, 11.5, d + 5 * (teeth - .5)))
                ice = needles(sh, S, sd)
                rgb = ramp(np.clip(.30 + .42 * noise(sh, (18, 26), sd + 2, 3) + .3 * step(.78, .95, noise(sh, 7, sd + 3, 2)), 0, 1), WAX["frost"])
                m = ice[..., 3:]
                rgb = rgb * (1 - m) + ice[..., :3] * m
                band = np.maximum(band, ice[..., 3] * step(1.5, 3, d))
                line = np.zeros(sh, np.float32)
            elif x == "char":
                burn = d + 9 * (noise(sh, 22, sd + 1, 4) - .5)
                band = 1 - step(9, 13, burn)
                rgb = np.broadcast_to(np.array((22, 16, 13), np.float32) / 255, sh + (3,)) * (.7 + .7 * noise(sh, 5, sd + 2, 2)[..., None])
                glow = np.exp(-((burn - 13) / 2.6) ** 2)
                hot = step(.45, .8, noise(sh, 34, sd + 3, 3))
                brown = np.exp(-(np.maximum(burn - 12, 0) / 5) ** 2) * .55
                tone = np.array((120, 66, 28), np.float32) / 255 * (1 - hot[..., None]) + np.array((226, 96, 30), np.float32) / 255 * hot[..., None]
                al = np.maximum(band, np.maximum(brown * (1 - band), glow * .8 * (.35 + .65 * hot)))
                m = np.clip(band / np.maximum(al, 1e-4), 0, 1)[..., None]
                al *= step(0, 1.2, d)
                size += save(rgb * m + tone * (1 - m), al, f"edge{n}_{x}", 86)
                continue
            if x == "vine":
                im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
                dr = ImageDraw.Draw(im)
                rng = random.Random(sd)
                m = 9.5
                r = 17
                path = []
                L = [((r + m, m), (w - r - m, m)), ((w - m, r + m), (w - m, h - r - m)), ((w - r - m, h - m), (r + m, h - m)), ((m, h - r - m), (m, r + m))]
                for i, (p, q) in enumerate(L):
                    k = max(2, int(math.dist(p, q) / 2))
                    path += [(p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k) for j in range(k + 1)]
                    cx, cy = ((w - r - m, r + m), (w - r - m, h - r - m), (r + m, h - r - m), (r + m, r + m))[i]
                    a0 = (-90, 0, 90, 180)[i]
                    path += [(cx + r * math.cos(math.radians(a0 + j * 5)), cy + r * math.sin(math.radians(a0 + j * 5))) for j in range(1, 18)]
                ph = rng.uniform(0, 6)
                wav, N = [], len(path)
                for i, (px, py) in enumerate(path):
                    ax, ay = path[(i + 1) % N]
                    bx, by = path[i - 1]
                    tl = math.hypot(ax - bx, ay - by) or 1
                    nx, ny = -(ay - by) / tl, (ax - bx) / tl
                    o = 2.6 * math.sin(i * math.tau * round(N / 34) / N + ph)
                    wav.append((px + nx * o, py + ny * o, nx, ny))
                for i in range(0, N):
                    px, py, *_ = wav[i]
                    rr = 1.5 * S * (1 + .25 * math.sin(i * .21 + ph))
                    dr.ellipse((px * S - rr, py * S - rr, px * S + rr, py * S + rr), fill=INK + (255,))
                gap = 9
                i = rng.randrange(gap)
                side = 1
                while i < N:
                    px, py, nx, ny = wav[i]
                    side = -side
                    left, bottom, top = px < 26, py > h - 26, py < 26
                    long = 11 if (left or bottom or (top and px < 150)) else 17 if side > 0 else 9
                    if side < 0:
                        long = 8.5
                    a = math.atan2(ny * side, nx * side) + rng.uniform(-.25, .25) - .75 * side
                    ca, sa = math.cos(a), math.sin(a)
                    wd = long * .30
                    leafp = curve([(0, 0), (long * .35, -wd), (long * .75, -wd * .7), (long, 0), (long * .7, wd * .8), (long * .3, wd)], 8, True)
                    q = [((px + u * ca - v * sa) * S, (py + u * sa + v * ca) * S) for u, v in leafp]
                    g = rng.uniform(.85, 1.15)
                    dr.polygon(q, fill=tuple(int(min(255, c * g)) for c in (86, 118, 56)) + (255,))
                    dr.line(q + [q[0]], fill=INK + (255,), width=int(S * .95), joint="curve")
                    dr.line([(px * S, py * S), ((px + long * .75 * ca) * S, (py + long * .75 * sa) * S)], fill=INK + (200,), width=max(1, int(S * .6)))
                    i += gap + rng.randrange(6)
                arr = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
                al = np.maximum(arr[..., 3], ink * .85)
                m = np.clip(arr[..., 3] / np.maximum(al, 1e-4), 0, 1)[..., None]
                size += save(arr[..., :3] * m + inkrgb * (1 - m), al * step(0, 1.2, d), f"edge{n}_{x}", 86)
                continue
            dark = np.clip(ink + line * (1 - ink), 0, 1)
            al = band + dark * (1 - band)
            al = np.maximum(al, dark)
            rgb = rgb * (1 - dark[..., None]) + inkrgb * dark[..., None]
            size += save(rgb, al * step(0, 1.2, d), f"edge{n}_{x}", 86)
    return size


def mini(x, second):
    """the small booster, put together like pack_mini in ink_parts.py; the wax with its sign comes from the small booster that is there"""
    H = 240
    k = 2 * H / 846
    im = Image.new("RGBA", (int(516 * k), 2 * H), (0, 0, 0, 0))
    for name, px, py, w, h, turn in ((f"pack_paper_{x}", 0, 0, 516, 846, 0), (f"pack_d_{x}", 225, 423, 71, 418, 0), (f"pack_t_{x}", 225, 7, 71, 416, 180),
                                     (f"pack_l_{x}", 96.5, 292.5, 73, 254, 90), (f"pack_r_{x}", 349.5, 293.5, 73, 252, -90)):
        p = Image.open(UI / f"{name}.webp").convert("RGBA").resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS).rotate(-turn, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(p, (int((px + w / 2) * k - p.width / 2), int((py + h / 2) * k - p.height / 2)))
    im = im.resize((im.width // 2, H), Image.LANCZOS)
    old = Image.open(UI / f"pack_mini{'2' if second else ''}.webp").convert("RGBA")
    wax = Image.open(UI / f"pack_wax{'2' if second else ''}.webp").convert("RGBA").getchannel("A")
    q = old.width / 516
    m = Image.new("L", (old.width * 4, old.height * 4), 0)
    m.paste(wax.resize((round(239 * q * 4), round(243 * q * 4)), Image.LANCZOS), (round(140 * q * 4), round(301 * q * 4)))
    old.putalpha(m.resize(old.size, Image.LANCZOS))
    im.alpha_composite(old)
    im.save(UI / f"pack_mini{'2' if second else ''}_{x}.webp", quality=90, method=6)


def paper(x, tone, al, v):
    """the pattern of one paper, drawn now; a painted paper of ink_x_cosmetics.py takes its place"""
    sh = al.shape
    h, w = sh
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    sd = seed_of("paper", x)
    base = np.array(tone, np.float32) / 255 * (.93 + .14 * noise(sh, 90, sd, 4))[..., None]
    wob = 5 * (noise(sh, 120, sd + 1) - .5)

    def lay(mask, rgb):
        nonlocal base
        base = base * (1 - mask[..., None]) + np.array(rgb, np.float32) / 255 * mask[..., None]

    if x == "sail":
        weave = .5 + .25 * np.sin(xx * 1.9) + .25 * np.sin(yy * 1.9)
        base = base * (.93 + .09 * weave[..., None])
        for sx in (.17, .84):
            c = xx - w * sx - wob
            lay(np.exp(-(c / 1.3) ** 2) * .5, (92, 74, 52))
            lay(np.exp(-((np.abs(c) - 7) / 1.6) ** 2) * step(-.1, .25, np.sin(yy * .42)) * .8, (30, 84, 112))
    elif x == "bake":
        s = np.sin((xx + yy * .55 + wob * 2) / 31 * math.tau)
        lay(step(.80, .93, s) * .72 * (.65 + .35 * noise(sh, (8, 60), sd + 2)), (176, 62, 40))
        lay(step(-.66, -.62, -np.abs(s - .52) - .60) * .4, (176, 62, 40))
        lay(step(.78, .95, noise(sh, 36, sd + 3, 4)) * .5, (255, 252, 244))
    elif x == "night":
        base = base * (.75 + .5 * noise(sh, (60, 14), sd + 2, 4)[..., None])
        rng = random.Random(sd)
        im = Image.new("L", (w * 2, h * 2), 0)
        d = ImageDraw.Draw(im)
        for _ in range(110):
            cx, cy, r = rng.uniform(0, w * 2), rng.uniform(0, h * 2), rng.choice((2, 2, 3, 3, 5, 9))
            d.polygon([(cx + (r if i % 2 == 0 else r * .36) * math.cos(i * math.pi / 4 + .2), cy + (r if i % 2 == 0 else r * .36) * math.sin(i * math.pi / 4 + .2)) for i in range(8)], fill=rng.randrange(150, 255))
        lay(np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 * .9, (238, 200, 110))
    elif x == "map":
        hill = noise(sh, 210, sd + 2, 3)
        for k in range(1, 10):
            lay(np.exp(-((hill - k / 10) / .0055) ** 2) * (.62 if k % 3 else .85), (104, 70, 38))
        sea = 1 - step(.18, .205, hill)
        lay(sea * .5, (104, 146, 150))
        river = np.abs(xx - w * (.30 + .10 * np.sin(yy / 95)) - 30 * (noise(sh, 160, sd + 5) - .5))
        lay((1 - step(2.2, 4, river)) * .75, (62, 112, 124))
        road = np.abs(yy - h * (.70 + .05 * np.sin(xx / 60)) - 26 * (noise(sh, 170, sd + 6) - .5))
        lay((1 - step(1.6, 2.8, road)) * step(-.1, .1, np.sin(xx / 5.2)) * .9, (164, 44, 28))
    elif x == "moss":
        base = base * (.88 + .22 * noise(sh, 7, sd + 2, 3)[..., None])
        rng = random.Random(sd)
        im = Image.new("L", (w * 2, h * 2), 0)
        d = ImageDraw.Draw(im)
        for _ in range(46):
            cx, cy, a, n = rng.uniform(0, w * 2), rng.uniform(0, h * 2), rng.uniform(0, 6.28), rng.randrange(5, 9)
            for i in range(n):
                px, py = cx + i * 11 * math.cos(a + i * .05), cy + i * 11 * math.sin(a + i * .05)
                for s in (-1, 1):
                    b = a + s * 1.0
                    ln = 17 * (1 - i / n) + 6
                    d.line([(px, py), (px + ln * math.cos(b), py + ln * math.sin(b))], fill=170, width=4)
            d.line([(cx, cy), (cx + n * 11 * math.cos(a), cy + n * 11 * math.sin(a))], fill=190, width=3)
        lay(np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 * .9, (58, 74, 38))
    shade = np.clip(v / np.percentile(v[al > .9], 70), 0, 1.06)
    return base * (shade ** (.8 if x == "night" else 1.25))[..., None]


def make_pack():
    size = 0
    a = load("pack_paper")
    for x, (tone, dark, light) in PACKS.items():
        painted = UI / f"pack_paint_{x}.webp"
        if painted.exists():
            p = np.asarray(Image.open(painted).convert("RGB").resize((a.shape[1], a.shape[0]), Image.LANCZOS), np.float32) / 255
            v = lum(a)
            rgb = p * np.clip(v / np.percentile(v[a[..., 3] > .9], 70), 0, 1.05)[..., None]
        else:
            rgb = paper(x, tone, a[..., 3], lum(a))
        size += save(rgb, a[..., 3], f"pack_paper_{x}", 82)
        d, l = np.array(dark, np.float32) / 255, np.array(light, np.float32) / 255
        for part in "dtlr":
            r = load(f"pack_{part}")
            v = lum(r)
            lo, hi = np.percentile(v[r[..., 3] > .9], (4, 97))
            t = np.clip((v - lo) / (hi - lo + 1e-6), 0, 1)
            rgb = np.where((t < .5)[..., None], d * .16 + (d - d * .16) * (t * 2)[..., None], d + (l - d) * ((t - .5) * 2)[..., None])
            size += save(rgb, r[..., 3], f"pack_{part}_{x}", 86)
        for second in (False, True):
            mini(x, second)
            size += (UI / f"pack_mini{'2' if second else ''}_{x}.webp").stat().st_size
    return size


S = 4
F = 168


class Sprite:
    """one small drawing of 168 pixels, made four times larger: a flat colour, a wash of shadow and light, ink lines"""

    def __init__(self, *key):
        self.rng = random.Random(seed_of(*key))
        self.im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def at(self, pts, a=0, dx=0, dy=0, sx=1, sy=1):
        ca, sa = math.cos(a), math.sin(a)
        return [((84 + dx + (x * sx) * ca - (y * sy) * sa) * S, (84 + dy + (x * sx) * sa + (y * sy) * ca) * S) for x, y in pts]

    def shape(self, pts, fill, shadow=.30, light=(-.5, -.8), line=3.0, ink=INK):
        m = Image.new("L", self.im.size, 0)
        ImageDraw.Draw(m).polygon(pts, fill=255)
        al = np.asarray(m, np.float32) / 255
        h = al.shape[0]
        yy, xx = np.mgrid[0:h, 0:h].astype(np.float32)
        px, py = [p[0] for p in pts], [p[1] for p in pts]
        cx, cy, r = sum(px) / len(px), sum(py) / len(py), max(max(px) - min(px), max(py) - min(py)) / 2 + 1
        g = ((xx - cx) * light[0] + (yy - cy) * light[1]) / r
        n = noise((h // 8, h // 8), 6, self.rng.randrange(1 << 30), 2)
        n = np.asarray(Image.fromarray(n).resize((h, h), Image.BICUBIC))
        t = np.clip(g + .5 * (n - .5), -1, 1)
        c = np.array(fill, np.float32)
        rgb = c * (1 + shadow * np.minimum(t, 0)[..., None] * 1.5) + (255 - c) * (np.maximum(t, 0) * .42)[..., None]
        lay = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8), "RGBA")
        self.im.alpha_composite(lay)
        self.d = ImageDraw.Draw(self.im)
        if line:
            self.stroke(pts + pts[:1], line, ink)

    def stroke(self, pts, w, ink=INK, a=255):
        ph, n = self.rng.uniform(0, 6), len(pts)
        for i, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            r = w * S * (.62 + .38 * math.sin(i / n * 9 + ph)) / 2
            k = max(1, int(math.hypot(x1 - x0, y1 - y0) / 3))
            for j in range(k):
                x, y = x0 + (x1 - x0) * j / k, y0 + (y1 - y0) * j / k
                self.d.ellipse((x - r, y - r, x + r, y + r), fill=ink + (a,))

    def done(self):
        return self.im.resize((F, F), Image.LANCZOS)


def petal(i):
    s = Sprite("petal", i)
    a = i * 1.05 + .3
    c = ((206, 84, 84), (222, 120, 112), (188, 62, 70), (232, 150, 136), (206, 84, 84), (242, 196, 180))[i]
    w = (30, 26, 34, 22, 28, 30)[i]
    p = curve([(-46, 4), (-20, -w), (22, -w * .92), (46, -10), (40, 4), (47, 12), (18, w * .9), (-22, w * .7)], 14, True)
    s.shape(s.at(p, a), c, .34)
    for v in (-.36, 0, .34):
        s.stroke(s.at(curve([(-40, 4), (-6, v * w * .9), (30, v * w * 1.3)], 12), a), 1.1, INK, 150)
    return s.done()


def feather(i):
    s = Sprite("feather", i)
    a = -.9 + i * .37
    c = ((246, 240, 226), (92, 84, 88), (240, 226, 196), (150, 128, 104), (250, 246, 238), (120, 130, 144))[i]
    L, w = (62, 58, 64, 50, 56, 60)[i], (15, 14, 17, 13, 18, 14)[i]
    top = [(-L * .55, -w * .5), (-L * .1, -w), (L * .5, -w * .85), (L, 0)]
    bot = [(L * .55, w * .7), (L * .30, w * .9), (L * .24, w * .55), (0, w), (-L * .5, w * .6)]
    p = curve(top + bot + [(-L * .72, 0)], 10, True)
    s.shape(s.at(p, a), c, .3, line=2.6)
    for k in range(11):
        x = -L * .5 + k * L * .13
        for sg in (-1, 1):
            s.stroke(s.at([(x, 0), (x + 9, sg * w * .72)], a), .9, INK, 130)
    s.stroke(s.at(curve([(-L * 1.12, 3), (-L * .5, 0), (L * .9, 0)], 12), a), 2.4)
    return s.done()


def spark(i):
    s = Sprite("spark", i)
    a = i * 1.1
    L = (52, 44, 58, 40, 50, 46)[i]
    for k, (c, z) in enumerate((((196, 52, 18), 1), ((244, 134, 32), .74), ((255, 226, 128), .44))):
        w = 17 * z
        p = curve([(-L * z, 0), (-L * .3 * z, -w * .8), (L * .15 * z, -w), (L * .52 * z, -w * .35), (L * .95 * z, -5 * z), (L * .5 * z, w * .55), (0, w), (-L * .4 * z, w * .5)], 12, True)
        s.shape(s.at(p, a, 0, 0), c, .12, line=2.2 if k == 0 else 0, ink=(92, 22, 8))
    for k in range(3):
        b, r = a + 2.2 + k * 1.1 + i, 50 + 8 * k
        x, y, q = 84 + r * math.cos(b), 84 + r * math.sin(b), 4.5 - k * .8
        s.d.ellipse([v * S for v in (x - q, y - q, x + q, y + q)], fill=(250, 170, 60, 255))
    return s.done()


def snow(i):
    s = Sprite("snow", i)
    a0, L = i * .33, (46, 38, 50, 34, 44, 40)[i]
    for w, c in ((9.5, (56, 82, 104)), (5.6, (250, 253, 255))):
        for k in range(6):
            a = a0 + k * math.pi / 3
            s.stroke(s.at(curve([(3, 0), (L * .5, 1.4), (L, 0)], 8), a), w * .9, c)
            for r, b in ((.52, 14 if i % 2 else 11), (.78, 8)):
                for sg in (-1, 1):
                    s.stroke(s.at([(L * r, 0), (L * r + b * .62, sg * b)], a), w * .72, c)
    return s.done()


def coin(i):
    n = F * S
    c = Image.open(UI / "coin.webp").convert("RGBA").resize((104 * S, 104 * S), Image.LANCZOS)
    k = (1, .72, .34, .9, .52, .18)[i]
    thick = int(9 * S * math.sqrt(1 - k * k))
    face = c.resize((104 * S, max(2, int(104 * S * k))), Image.LANCZOS)
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    x, y = (n - face.width) // 2, (n - face.height - thick) // 2
    rim = Image.new("RGBA", face.size, (96, 56, 14, 255))
    rim.putalpha(face.getchannel("A"))
    for t in range(thick, 0, -1):
        out.alpha_composite(rim, (x, y + t))
    out.alpha_composite(face, (x, y))
    return out.rotate((-14, 32, -40, 68, 12, -24)[i], resample=Image.BICUBIC).resize((F, F), Image.LANCZOS)


def moth(i):
    s = Sprite("moth", i)
    o = (1, .74, .44, .9, .60, .30)[i]
    a = (-.2, .3, -.5, .6, 0, .25)[i]
    c = ((196, 172, 140), (172, 150, 158), (206, 186, 150), (150, 132, 142), (188, 164, 130), (176, 154, 150))[i]
    for sg in (-1, 1):
        low = curve([(3 * sg, 4), (30 * sg * o, 8), (38 * sg * o, 30), (20 * sg * o, 44), (6 * sg, 24)], 12, True)
        s.shape(s.at(low, a), tuple(int(v * .86) for v in c), .3, line=2.4)
        up = curve([(3 * sg, -8), (26 * sg * o, -40), (56 * sg * o, -42), (62 * sg * o, -22), (40 * sg * o, 4), (6 * sg, 6)], 12, True)
        s.shape(s.at(up, a), c, .3, line=2.6)
        s.shape(s.at(curve([(34 * sg * o, -28), (43 * sg * o, -25), (41 * sg * o, -16), (32 * sg * o, -18)], 8, True), a), (70, 48, 52), .1, line=0)
        for v in (-32, -22, -10):
            s.stroke(s.at(curve([(6 * sg, -2), (24 * sg * o, v * .7), (50 * sg * o, v)], 8), a), 1, INK, 140)
        s.stroke(s.at(curve([(2 * sg, -20), (9 * sg, -36), (18 * sg, -42)], 8), a), 1.6)
    s.shape(s.at(curve([(0, -24), (7, -12), (6, 10), (0, 30), (-6, 10), (-7, -12)], 12, True), a), (112, 88, 76), .3, line=2.4)
    return s.done()


def leaf(i):
    s = Sprite("leaf", i)
    a = i * 1.05 - .4
    c = ((190, 92, 34), (212, 150, 46), (156, 50, 30), (128, 112, 44), (202, 118, 40), (172, 68, 34))[i]
    if i % 2 == 0:
        half = [(50, 0), (36, -9), (39, -22), (20, -20), (15, -36), (0, -25), (-13, -31), (-20, -18), (-34, -15), (-38, -3)]
        p = curve(half + [(x, -y * .92) for x, y in half[:0:-1]], 6, True)
        veins = ((-10, 28, -28), (-10, 28, 26), (6, 34, -17), (6, 34, 16))
    else:
        half = [(54, 0), (30, -16), (4, -24), (-22, -19), (-40, -4)]
        p = curve(half + [(x, -y) for x, y in half[:0:-1]], 10, True)
        veins = ((-24, -6, -17), (-24, -6, 17), (-6, 14, -18), (-6, 14, 18), (12, 30, -11), (12, 30, 11))
    s.shape(s.at(p, a), c, .36)
    s.stroke(s.at(curve([(-62, 8), (-38, 0), (0, 0), (44, 0)], 12), a), 2.4)
    for x0, x1, y1 in veins:
        s.stroke(s.at([(x0, 0), (x1, y1)], a), 1.2, INK, 170)
    return s.done()


def foam(i):
    s = Sprite("foam", i)
    rng = s.rng
    n = (5, 7, 4, 6, 5, 3)[i]
    blobs = [(0, 0, 21)] + [((r := rng.uniform(22, 38)) * math.cos(b := k / n * 6.28 + rng.uniform(-.3, .3)), r * math.sin(b) * .8, rng.uniform(9, 19)) for k in range(n)]
    blobs.sort(key=lambda b: b[1])
    for x, y, r in blobs:
        ph = rng.uniform(0, 6)
        p = [(x + r * (1 + .07 * math.sin(3 * t / 40 * 6.28 + ph)) * math.cos(t / 40 * 6.28), y + r * .94 * math.sin(t / 40 * 6.28)) for t in range(40)]
        s.shape(s.at(p), (226, 240, 242), .34, line=2.2, ink=(30, 66, 84))
        s.stroke(s.at([(x + r * .62 * math.cos(t), y + r * .62 * math.sin(t)) for t in (3.6, 3.9, 4.2, 4.5)]), 1.8, (255, 255, 255))
    for k in range(4):
        b, r = rng.uniform(0, 6.28), rng.uniform(56, 68)
        s.shape(s.at([(r * math.cos(b) + 4 * math.cos(t), r * math.sin(b) + 4 * math.sin(t)) for t in (0, .8, 1.6, 2.4, 3.2, 4, 4.8, 5.6)]), (206, 230, 236), .2, line=1.6, ink=(30, 66, 84))
    return s.done()


def cog(i):
    s = Sprite("cog", i)
    teeth, R, k = (9, 11, 8, 12, 10, 7)[i], (46, 50, 38, 52, 44, 34)[i], (1, .82, 1, .62, .9, .74)[i]
    c = ((196, 142, 54), (176, 112, 52), (210, 164, 78), (186, 132, 52), (164, 98, 50), (206, 154, 66))[i]
    a, p = i * .5, []
    for t in range(teeth):
        for u, r in ((-.26, .80), (-.19, 1), (.19, 1), (.26, .80)):
            b = (t + u) / teeth * math.tau
            p.append((R * r * math.cos(b), R * r * math.sin(b)))
    s.shape([(x, y + 5 * S * (1.2 - k)) for x, y in s.at(p, a, sy=k)], tuple(int(v * .5) for v in c), .1, line=2.4)
    s.shape(s.at(p, a, sy=k), c, .38, line=2.6)
    n = 5
    for t in range(n):
        b0, b1 = (t + .16) / n * math.tau, (t + .84) / n * math.tau
        arc = [(R * .60 * math.cos(b0 + (b1 - b0) * j / 8), R * .60 * math.sin(b0 + (b1 - b0) * j / 8)) for j in range(9)] + [(R * .30 * math.cos(b1 + (b0 - b1) * j / 6), R * .30 * math.sin(b1 + (b0 - b1) * j / 6)) for j in range(7)]
        q = s.at(arc, a, sy=k)
        m = Image.new("L", s.im.size, 0)
        ImageDraw.Draw(m).polygon(q, fill=255)
        al = np.asarray(s.im.getchannel("A")).copy()
        al[np.asarray(m) > 127] = 0
        s.im.putalpha(Image.fromarray(al))
        s.d = ImageDraw.Draw(s.im)
        s.stroke(q + q[:1], 1.7)
    s.shape(s.at([(R * .12 * math.cos(t / 14 * math.tau), R * .12 * math.sin(t / 14 * math.tau)) for t in range(14)], a, sy=k), (60, 38, 18), .1, line=1.4)
    return s.done()


def make_brk():
    size = 0
    for x in SPRITES:
        out = Image.new("RGBA", (F * 6, F), (0, 0, 0, 0))
        for i in range(6):
            out.alpha_composite(globals()[x](i), (F * i, 0))
        out = out.resize((F * 4, F * 4 // 6), Image.LANCZOS)
        f = UI / f"brk_{x}.webp"
        out.save(f, quality=86, alpha_quality=90, method=6)
        size += f.stat().st_size
    return size


SHOW = {
    "wax": lambda: [[f"{k}_{c}_{x}" for k, c in (("wax", "cinder"), ("wax", "tide"), ("waxp", "grove"), ("waxx", "stone"))] for x in WAXES],
    "ink": lambda: [[f"{k}_{x}" for k in ("arrow", "arrowhead", "splat1", "splat2", "splat3", "splat4")] for x in INKS],
    "edge": lambda: [[f"edge{n}_{x}" for n in (1, 2, 3) for x in EDGES]],
    "pack": lambda: [[f"pack_{k}_{x}" for x in PACKS for k in ("paper", "mini", "mini2", "d", "l")]],
    "brk": lambda: [[f"brk_{x}"] for x in SPRITES],
}


def sheet(kind, out):
    rows, h = SHOW[kind](), {"wax": 120, "ink": 80, "edge": 500, "pack": 420, "brk": 112}[kind]
    ims = [[(im := Image.open(UI / f"{n}.webp").convert("RGBA")).resize((round(im.width * h / im.height), h), Image.LANCZOS) for n in r] for r in rows]
    W = max(sum(i.width + 8 for i in r) for r in ims)
    c = Image.new("RGBA", (W * 2 if W < 900 else W, (h + 8) * len(rows)), (239, 228, 203, 255))
    ImageDraw.Draw(c).rectangle((W if W < 900 else W // 2, 0, c.width, c.height), fill=(36, 28, 24, 255))
    for y, r in enumerate(ims):
        for x0 in ((0, W) if W < 900 else (0,)):
            x = x0
            for i in r:
                c.alpha_composite(i, (x, y * (h + 8)))
                x += i.width + 8
    c.convert("RGB").save(Path(out) / f"cosmetics_{kind}.png")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("kinds", nargs="*", default=[])
    ap.add_argument("--sheet")
    a = ap.parse_args()
    for k in a.kinds or list(SHOW):
        print(k, globals()["make_" + k]() // 1024, "KB")
        if a.sheet:
            sheet(k, a.sheet)
