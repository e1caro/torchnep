"""Icon of the second set, The Twelfth Wave: one big brush wave that curls over the gold star of the Sealfall logo, and the sea under it. Same bristle strokes as make_icon.py.

Writes:
    sealfall/icons/stamp2.svg                 one colour, for the blue wax of the second booster
    sealfall/ui/set_1.webp, set_2.webp        both set icons in colour, for the small cards
    sealfall/ui/pack_mini2.webp               the small blue booster with this icon in its wax
    sealfall/ui/setm_1.webp, setm_2.webp      both as plain shapes, tinted by the page on the big card

usage:
    python sealfall/tools/make_wave_icon.py
    python sealfall/tools/make_wave_icon.py --check OUT.png      only draws the icon in several sizes, to look at
"""
import argparse
import math
import random
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import make_icon as M

BLUE = (22, 104, 150)
NIGHT = (18, 58, 98)
STROKES = (
    dict(pts=[(.985, .80), (.80, .905), (.56, .925), (.315, .855), (.145, .69), (.105, .47), (.20, .255), (.40, .115), (.62, .105), (.785, .215), (.815, .36)], w=.150, seed=5, colour=BLUE),
    dict(pts=[(.955, .615), (.835, .725), (.655, .765), (.465, .715), (.325, .585), (.295, .43), (.37, .30), (.49, .245)], w=.075, seed=12, colour=NIGHT),
    dict(pts=[(.735, .135), (.86, .165), (.935, .25), (.945, .335)], w=.055, seed=30, colour=BLUE),
    dict(pts=[(.63, .20), (.70, .255), (.715, .325), (.695, .385)], w=.045, seed=33, colour=BLUE),
)
STAR, GROW = (.565, .485), .80


def curve(pts, n=240):
    p = (np.array([pts[0], *pts, pts[-1]], float) - .5) * .95 + .5
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, 40, endpoint=False):
            a, b, c, d = p[i - 1:i + 3]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.array(out + [p[-1]])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(out, axis=0).T))]
    u = np.linspace(0, s[-1], n)
    return np.c_[np.interp(u, s, out[:, 0]), np.interp(u, s, out[:, 1])]


@lru_cache(None)
def stroke(which, level):
    g = STROKES[which]
    rng = random.Random(g["seed"])
    line = curve(g["pts"])
    n = len(line)
    tan = np.gradient(line, axis=0)
    nor = np.c_[-tan[:, 1], tan[:, 0]] / np.hypot(*tan.T)[:, None]
    lanes = (15, 8, 1)[2 - level]
    width = g["w"] * (1, 1.12, 1.35)[2 - level]
    press = M.smooth(rng, n, 6)

    def at(t, lane):
        i = min(n - 1, int(t * (n - 1)))
        swell = .3 + .7 * math.sin(min(1, t * 3.2) * math.pi / 2)
        thin = 1 - .5 * max(0, (t - .5) / .5) ** 1.4
        x, y = line[i] + nor[i] * lane * width / 2 * swell * thin * (1 + .1 * press[i])
        return float(x), float(y)

    out = []
    for k in range(lanes):
        lo, hi = -1 + 2 * k / lanes, -1 + 2 * (k + 1) / lanes
        mid = (lo + hi) / 2
        first = .03 * mid * mid + rng.uniform(0, .012) * (lanes > 1)
        last = 1.0 if lanes == 1 else .9 + .1 * rng.random() - .1 * abs(mid) * rng.random()
        parts = [(first, last)]
        if lanes > 1 and rng.random() < .6:
            dry = rng.uniform(.6, .84)
            cut = dry + rng.uniform(.03, .1)
            if cut < last - .03:
                parts = [(first, dry), (cut, last)]
        for p, q in parts:
            m = max(8, int((q - p) * 130))
            over = .035 if lanes > 1 else 0
            left, right = [], []
            for i in range(m + 1):
                t = p + (q - p) * i / m
                f = min(1, .25 + (t - p) * 30, .04 + (q - t) * 10)
                left.append(at(t, mid + (lo - over - mid) * f))
                right.append(at(t, mid + (hi + over - mid) * f))
            out.append(left + right[::-1])
    return out


def star(grow=1.0):
    return [(STAR[0] + (x - .5) * GROW * grow, STAR[1] + (y - .5) * GROW * grow) for x, y in M.star_points()]


def draw(size, level=None, mono=None):
    level = level if level is not None else 2 if size >= 120 else 1 if size >= 40 else 0
    n = max(size * 6, 1536)
    im = Image.new("RGBA", (n, n), (*(mono or BLUE), 0))
    d = ImageDraw.Draw(im)
    for k, g in enumerate(STROKES):
        for pts in stroke(k, level):
            d.polygon([(x * n, y * n) for x, y in pts], fill=(*(mono or g["colour"]), 255))
    d.polygon([(x * n, y * n) for x, y in star((1.25, 1.12, 1)[level])], fill=(*(mono or M.GOLD), 255))
    return im.resize((size, size), Image.LANCZOS)


def svg_text(colour):
    path = lambda polys: "".join("M" + "L".join(f"{x * 100:.1f} {y * 100:.1f}" for x, y in pts) + "Z" for pts in polys)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="{colour}">'
            + "".join(f'<path d="{path(stroke(k, 1))}"/>' for k in range(len(STROKES))) + f'<path d="{path([star()])}"/></g></svg>\n')


def pack_mini(ui, height=240):
    """The small blue booster, put together like pack_mini in ink_parts.py."""
    k = 2 * height / 846
    im = Image.new("RGBA", (int(516 * k), 2 * height), (0, 0, 0, 0))
    for name, x, y, w, h, turn in (("pack_paper", 0, 0, 516, 846, 0), ("pack_d2", 225, 423, 71, 418, 0), ("pack_t2", 225, 7, 71, 416, 180),
                                   ("pack_l2", 96.5, 292.5, 73, 254, 90), ("pack_r2", 349.5, 293.5, 73, 252, -90), ("pack_wax2", 140, 301, 239, 243, 0)):
        p = Image.open(ui / f"{name}.webp").convert("RGBA").resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS).rotate(-turn, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(p, (int((x + w / 2) * k - p.width / 2), int((y + h / 2) * k - p.height / 2)))
    mark = draw(int(146 * k), 1, (240, 181, 69))
    im.alpha_composite(mark, (int(259.5 * k - mark.width / 2), int(422.5 * k - mark.height / 2)))
    return im.resize((im.width // 2, height), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check")
    a = ap.parse_args()
    if a.check:
        sheet = Image.new("RGB", (1260, 1000), (239, 228, 203))
        ImageDraw.Draw(sheet).rectangle((0, 500, 1260, 1000), fill=(35, 30, 26))
        for row in (0, 500):
            x = 10
            for f in (draw, M.draw):
                for s in (400, 96, 48, 24):
                    sheet.paste(im := f(s), (x, row + 40), im)
                    x += s + 12
        return sheet.save(a.check)
    web = Path(__file__).resolve().parents[1]
    (web / "icons" / "stamp2.svg").write_text(svg_text("#f0b545"), encoding="utf-8", newline="\n")
    pack_mini(web / "ui").save(web / "ui" / "pack_mini2.webp", quality=90, method=6)
    for k, f in ((1, lambda **o: M.draw(128)), (2, lambda **o: draw(128, 1))):
        im = f()
        edge = Image.new("RGBA", im.size, (250, 244, 230, 0))
        small = im.resize((112, 112), Image.LANCZOS)
        im = Image.new("RGBA", im.size, (0, 0, 0, 0))
        im.paste(small, (8, 8))
        edge.putalpha(im.getchannel("A").point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.4)))
        im = Image.alpha_composite(edge, im)
        im.save(web / "ui" / f"set_{k}.webp", quality=90, method=6)
        plain = Image.new("RGBA", im.size, (0, 0, 0, 0))
        shape = (M.draw(128, mono=True) if k == 1 else draw(128, 1, (0, 0, 0))).getchannel("A")
        plain.putalpha(shape)
        plain.save(web / "ui" / f"setm_{k}.webp", quality=90, method=6)


if __name__ == "__main__":
    main()
