"""Sealfall icon: draws the logo (a gold star that glows a little, two rings around it, each ring one stroke of an ink brush, the inner one turning the other way) at every size.

The logo stands alone: no tile behind it and no outline. A ring is drawn like a real stroke: many bristles side by side, wet and full where
the brush lands, dry and broken where it leaves. Small sizes get fewer, fuller bristles, so the rings stay clear at 16 px.

Writes:
    sealfall/icons/icon.svg, mark.svg (lighter, for the seals), stamp.svg (one colour, for the wax), icon-192.png, icon-512.png, favicon.png      logo on a clear background
    sealfall/icons/apple-touch-icon.png, icon-maskable-512.png           logo on ivory (these two cannot be clear)
    android-sealfall/app/src/main/res/mipmap-*/ic_launcher*.png           logo on a clear background
    android-sealfall/app/src/main/res/drawable-nodpi/ic_launcher_*.png    ivory back, logo, one-colour logo
    sealfall-pc/sealfall_v2.ico                                           the PC program's icon, 16 to 256 px
    sealfall/tools/icon-check.png                                         the logo on light and dark, to look at

usage:
    python sealfall/tools/make_icon.py
    python sealfall/tools/make_icon.py --help
"""
import argparse
import math
import random
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RED = (226, 62, 34)
DEEP = (176, 34, 26)
GOLD = (250, 170, 20)
LIGHT = (255, 228, 128)
IVORY = (244, 234, 214)
NIGHT = (13, 18, 22)

RINGS = (
    dict(r=0.415, w=0.105, start=-38, sweep=338, seed=21, colour=RED),
    dict(r=0.268, w=0.062, start=152, sweep=-332, seed=8, colour=DEEP),
)
STAR_TALL, STAR_WIDE, STAR_WAIST = 0.205, 0.15, 0.036
GLOW = 0.235


def smooth(rng, n, knots):
    p = [rng.uniform(-1, 1) for _ in range(knots + 2)]
    out = []
    for i in range(n):
        x = i / max(1, n - 1) * knots
        k = int(x)
        f = (x - k) ** 2 * (3 - 2 * (x - k))
        out.append(p[k] * (1 - f) + p[k + 1] * f)
    return out


@lru_cache(None)
def stroke(which, level):
    """one ring as closed shapes in 0..1; level 2 all bristles, 1 fewer, 0 a plain full stroke for the smallest sizes"""
    g = RINGS[which]
    rng = random.Random(g["seed"])
    lanes, n = (17, 9, 1)[2 - level], 150
    width = g["w"] * (1, 1.1, 1.32)[2 - level]
    sweep = math.radians(g["sweep"] - math.copysign((0, 4, 14)[2 - level], g["sweep"]))
    a0 = math.radians(g["start"])
    drift, press = smooth(rng, n, 6), smooth(rng, n, 7)

    def at(t, lane):
        i = min(n - 1, int(t * (n - 1)))
        swell = 0.62 + 0.38 * math.sin(min(1, t * 5.5) * math.pi / 2)
        thin = 1 - 0.42 * max(0, (t - 0.45) / 0.55) ** 1.3
        half = width / 2 * swell * thin * (1 + 0.1 * press[i])
        r = g["r"] - 0.018 * t + 0.006 * drift[i] + lane * half
        a = a0 + t * sweep
        return 0.5 + r * math.cos(a), 0.5 + r * math.sin(a)

    out = []
    for k in range(lanes):
        lo, hi = -1 + 2 * k / lanes, -1 + 2 * (k + 1) / lanes
        mid = (lo + hi) / 2
        first = 0.016 * (mid * mid) * 2 + rng.uniform(0, 0.008) * (lanes > 1)
        last = 1.0 if lanes == 1 else 0.9 + 0.1 * rng.random() - 0.1 * abs(mid) * rng.random()
        parts = [(first, last)]
        if lanes > 1:
            dry = rng.uniform(0.56, 0.84)
            cut = dry + rng.uniform(0.03, 0.12)
            if rng.random() < 0.62 and cut < last - 0.03:
                parts = [(first, dry), (cut, last)]
        for p, q in parts:
            m = max(8, int((q - p) * 130))
            ts = [p + (q - p) * i / m for i in range(m + 1)]
            over = 0.035 if lanes > 1 else 0
            left, right = [], []
            for t in ts:
                near_a, near_b = (t - p) * 34, (q - t) * (11 if lanes > 1 else 9)
                f = min(1, 0.25 + near_a if p > 0.1 else 0.6 + near_a, 0.04 + near_b)
                left.append(at(t, mid + (lo - over - mid) * f))
                right.append(at(t, mid + (hi + over - mid) * f))
            out.append(left + right[::-1])
    return out


def star_points(grow=1.0):
    tips = [(0, -STAR_TALL), (STAR_WIDE, 0), (0, STAR_TALL), (-STAR_WIDE, 0)]
    pts = []
    for (x0, y0), (x1, y1) in zip(tips, tips[1:] + tips[:1]):
        cx, cy = (x0 + x1) / abs(x0 + x1) * STAR_WAIST * 0.55, (y0 + y1) / abs(y0 + y1) * STAR_WAIST * 0.55
        for i in range(16):
            t = i / 16
            pts.append((0.5 + grow * ((1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1), 0.5 + grow * ((1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1)))
    return pts


def shape_mask(n, polys):
    im = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(im)
    for pts in polys:
        d.polygon([(x * n, y * n) for x, y in pts], fill=255)
    return np.array(im) > 0


@lru_cache(None)
def bounds():
    pts = [p for k in range(len(RINGS)) for poly in stroke(k, 2) for p in poly]
    far = max(max(abs(x - 0.5), abs(y - 0.5)) for x, y in pts)
    return 0.5 - far, 0.5 - far, 2 * far


def draw(size, fill=1.0, back=None, mono=False):
    inner = max(1, round(size * fill))
    level = 2 if inner >= 90 else 1 if inner >= 40 else 0
    n = max(inner * 6, 1536)
    rgba = np.zeros((n, n, 4), dtype=np.uint8)
    for k, g in enumerate(RINGS):
        m = shape_mask(n, stroke(k, level))
        rgba[m, :3] = (0, 0, 0) if mono else g["colour"]
        rgba[m, 3] = 255
    layer = Image.fromarray(rgba, "RGBA")
    ys, xs = np.mgrid[0:n, 0:n]
    r = np.hypot((xs + 0.5) / n - 0.5, (ys + 0.5) / n - 0.5)
    if not mono:
        glow = np.zeros((n, n, 4), dtype=np.uint8)
        glow[..., :3] = (255, 200, 84)
        glow[..., 3] = (np.clip(1 - r / GLOW, 0, 1) ** 1.6 * 205).astype(np.uint8)
        layer = Image.alpha_composite(Image.fromarray(glow, "RGBA"), layer)
    star = np.zeros((n, n, 4), dtype=np.uint8)
    f = np.clip(1 - r / (STAR_TALL * 0.62), 0, 1)[..., None]
    star[..., :3] = 0 if mono else (np.array(GOLD) * (1 - f) + np.array(LIGHT) * f).astype(np.uint8)
    star[..., 3] = shape_mask(n, [star_points((1.12, 1.04, 1)[level])]) * 255
    layer = Image.alpha_composite(layer, Image.fromarray(star, "RGBA"))
    bx, by, side = bounds()
    logo = layer.crop((round(bx * n), round(by * n), round((bx + side) * n), round((by + side) * n))).resize((inner, inner), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (*back, 255) if back else (0, 0, 0, 0))
    at = (size - inner) // 2
    canvas.alpha_composite(logo, (at, at))
    return canvas


def svg_text(level=2, stamp=None):
    """stamp: one colour for the whole logo, as pressed in wax"""
    hexa = lambda c: "#%02x%02x%02x" % c
    path = lambda polys: "".join("M" + "L".join(f"{x * 100:.1f} {y * 100:.1f}" for x, y in pts) + "Z" for pts in polys)
    bx, by, side = bounds()
    halo = f'<circle cx="50" cy="50" r="{GLOW * 100:.1f}" fill="url(#g)"/>' if not stamp else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{bx * 100:.2f} {by * 100:.2f} {side * 100:.2f} {side * 100:.2f}"><defs>'
        f'<radialGradient id="g"><stop offset="0" stop-color="#ffc854" stop-opacity=".8"/><stop offset=".45" stop-color="#ffc854" stop-opacity=".31"/><stop offset="1" stop-color="#ffc854" stop-opacity="0"/></radialGradient>'
        f'<radialGradient id="s" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="{STAR_TALL * 62:.1f}"><stop offset="0" stop-color="{hexa(LIGHT)}"/><stop offset="1" stop-color="{hexa(GOLD)}"/></radialGradient></defs>'
        + halo
        + "".join(f'<path fill="{stamp or hexa(g["colour"])}" d="{path(stroke(k, level))}"/>' for k, g in enumerate(RINGS))
        + f'<path fill="{stamp or 'url(#s)'}" d="{path([star_points()])}"/></svg>\n'
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.parse_args()
    root = Path(__file__).resolve().parents[2]
    web = root / "sealfall" / "icons"
    res = root / "android-sealfall" / "app" / "src" / "main" / "res"
    web.mkdir(parents=True, exist_ok=True)

    (web / "icon.svg").write_text(svg_text(), encoding="utf-8", newline="\n")
    (web / "mark.svg").write_text(svg_text(1), encoding="utf-8", newline="\n")
    (web / "stamp.svg").write_text(svg_text(1, "#f0b545"), encoding="utf-8", newline="\n")
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("favicon.png", 64)):
        draw(size, 0.96).save(web / name)
    draw(180, 0.72, IVORY).convert("RGB").save(web / "apple-touch-icon.png")
    draw(512, 0.6, IVORY).convert("RGB").save(web / "icon-maskable-512.png")

    for folder, size in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        for name in ("ic_launcher.png", "ic_launcher_round.png"):
            draw(size, 0.96).save(res / f"mipmap-{folder}" / name)
    Image.new("RGB", (432, 432), IVORY).save(res / "drawable-nodpi" / "ic_launcher_background.png")
    draw(432, 0.56).save(res / "drawable-nodpi" / "ic_launcher_foreground.png")
    draw(432, 0.56, mono=True).save(res / "drawable-nodpi" / "ic_launcher_monochrome.png")

    pc = root / "sealfall-pc"
    if pc.is_dir():
        sizes = (16, 20, 24, 32, 40, 48, 64, 128, 256)
        draw(256, 0.96).save(pc / "sealfall_v2.ico", sizes=[(s, s) for s in sizes], append_images=[draw(s, 0.96) for s in sizes[:-1]])

    sheet = Image.new("RGB", (900, 520), (255, 255, 255))
    ImageDraw.Draw(sheet).rectangle((450, 0, 900, 520), fill=NIGHT)
    for col, back in enumerate(((255, 255, 255), NIGHT)):
        x = col * 450
        big = draw(300, 0.96, back)
        sheet.paste(big.convert("RGB"), (x + 20, 20))
        for i, size in enumerate((96, 64, 48, 32)):
            sheet.paste(draw(size, 0.96, back).convert("RGB"), (x + 330, 20 + sum((96, 64, 48, 32)[:i]) + 16 * i))
        sheet.paste(draw(150, 0.6, IVORY).convert("RGB"), (x + 20, 350))
    sheet.save(Path(__file__).resolve().parent / "icon-check.png")
    print("icons written:", web, "and", res)


if __name__ == "__main__":
    main()
