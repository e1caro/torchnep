"""Small pictures of the shop that need no painting: the coin, and the wax of every clan in gold, black and sea glass.

usage:
    python sealfall/tools/make_shop_ui.py            writes sealfall/ui/coin.webp and wax*_CLAN_gold/_black/_sea.webp
    python sealfall/tools/make_shop_ui.py --help
"""
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

UI = Path(__file__).resolve().parent.parent / "ui"
CLANS = ("cinder", "grove", "tide", "dusk", "storm", "stone")
RAMP = {
    "gold": ((0, (52, 28, 4)), (.30, (112, 66, 12)), (.55, (186, 126, 34)), (.75, (224, 172, 70)), (1, (255, 238, 178))),
    "black": ((0, (6, 6, 9)), (.30, (20, 20, 25)), (.55, (45, 44, 52)), (.75, (92, 90, 102)), (1, (214, 210, 222))),
    "sea": ((0, (4, 30, 34)), (.30, (14, 74, 76)), (.55, (44, 134, 128)), (.75, (112, 186, 174)), (1, (226, 250, 240))),
}


def blob(rng, r, n=90, rough=.018):
    ph = [rng.uniform(0, 6.28) for _ in range(5)]
    out = []
    for i in range(n):
        a = i / n * math.tau
        k = 1 + sum(rough * math.sin(a * (j + 2) + ph[j]) / (1 + j * .5) for j in range(5))
        out.append((r * k * math.cos(a), r * k * math.sin(a)))
    return out


def coin(size=96, s=8):
    rng = random.Random(4)
    n = size * s
    at = lambda pts, dx=0, dy=0: [(n / 2 + (x + dx) * n, n / 2 + (y + dy) * n) for x, y in pts]
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon(at(blob(rng, .475)), fill=(43, 26, 12, 255))
    d.polygon(at(blob(rng, .412), -.012, -.016), fill=(196, 134, 40, 255))
    d.polygon(at(blob(rng, .392), -.026, -.034), fill=(232, 182, 78, 255))
    glow = Image.new("L", (n, n), 0)
    ImageDraw.Draw(glow).polygon(at([(x * .55, y * .42) for x, y in blob(rng, .40)], -.12, -.16), fill=120)
    lit = Image.new("RGBA", (n, n), (255, 236, 176, 255))
    lit.putalpha(glow.filter(ImageFilter.GaussianBlur(n * .05)))
    im = Image.alpha_composite(im, lit)
    d = ImageDraw.Draw(im)
    star = []
    for i in range(8):
        a = i / 8 * math.tau - math.pi / 2 + rng.uniform(-.05, .05)
        r = (.285 if i % 2 == 0 else .088) * rng.uniform(.94, 1.06)
        star.append((r * math.cos(a), r * math.sin(a)))
    d.polygon(at(star, -.008, -.01), fill=(62, 36, 12, 255))
    im.resize((size, size), Image.LANCZOS).save(UI / "coin.webp", quality=92, method=6)


def wax():
    size = 0
    for clan in CLANS:
        base = np.asarray(Image.open(UI / f"wax_{clan}.webp").convert("RGBA"), np.float32) / 255
        lum = lambda a: a[..., :3].max(-1) * .7 + a[..., :3].mean(-1) * .3
        lo, mid, hi = np.percentile(lum(base)[base[..., 3] > .95], (2, 50, 99.6))
        for kind in ("wax", "waxx", "waxp"):
            a = np.asarray(Image.open(UI / f"{kind}_{clan}.webp").convert("RGBA"), np.float32) / 255
            t = np.interp(lum(a), (0, lo, mid, hi, 1), (0, .16, .55, .96, 1))
            for name, ramp in RAMP.items():
                xs, cs = zip(*ramp)
                rgb = np.stack([np.interp(t, xs, [c[k] for c in cs]) for k in range(3)], -1)
                out = Image.fromarray(np.dstack([rgb, a[..., 3] * 255]).round().astype(np.uint8), "RGBA")
                f = UI / f"{kind}_{clan}_{name}.webp"
                out.save(f, quality=80, alpha_quality=88, method=6)
                size += f.stat().st_size
    print(f"{size // 1024} KB of wax")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(__doc__)
    else:
        coin()
        wax()
