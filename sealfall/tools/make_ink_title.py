"""Write the hand-lettered Sealfall title as SVG: three directions, each one built from pen strokes
(a flat nib held at one angle, or a pointed pen that swells on the down strokes) and saved as filled outlines only.

usage: python make_title.py              writes title_a.svg, title_b.svg, title_c.svg and title_a.png ... next to this file
       python make_title.py --sheet      also writes sheet.png: the three titles in place on the phone title screen
                                         (needs the game running at http://localhost:8795/)
       python make_title.py --pc         also writes sheet_pc.png, the same on the PC screen
       python make_title.py --help       prints this text

A: slanted flat-nib hand like the ink digits, tall red f whose tail underlines "Seal".
B: pointed-pen script in two inks, "Seal" dark and "fall" red, looped f.
C: upright round hand, dark f standing in a red brush ring like the emblem.
Every stroke comes from a fixed random seed, so a new run gives the same files. Change the strokes here, never the SVG.
"""
import base64
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
INK, RED, DARK, PAPER, GOLD = "#241b15", "#a8341f", "#6f1d10", "#fbf5e6", "#b07f22"
GAME = "http://localhost:8795/"


def spline(pts, n=14):
    if len(pts) < 3:
        return list(pts)
    q = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def along(pts, step):
    out, rest = [pts[0]], step
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d = math.hypot(x1 - x0, y1 - y0)
        pos = rest
        while pos <= d:
            out.append((x0 + (x1 - x0) * pos / d, y0 + (y1 - y0) * pos / d))
            pos += step
        rest = pos - d
    return out


def noise(rng, n, size, every=18):
    k = max(3, n // every)
    p = [rng.uniform(-1, 1) for _ in range(k + 2)]
    out = []
    for i in range(n):
        x = i / max(1, n - 1) * k
        a = int(x)
        f = x - a
        f = f * f * (3 - 2 * f)
        out.append((p[a] * (1 - f) + p[a + 1] * f) * size)
    return out


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


class Pen:
    def __init__(self, kind, w, hair, angle=35, slant=0.0, rough=.22):
        self.kind, self.w, self.hair, self.slant, self.rough = kind, w, hair, slant, rough
        a = math.radians(angle)
        self.u = (math.cos(a), -math.sin(a))
        d = math.hypot(slant, 1)
        self.down = (-slant / d, 1 / d)

    def stroke(self, pts, rng, w=1.0, t0=0, t1=0, e0=0.0, e1=0.0, hair=1.0, press=None, flat=0.0):
        p = along(spline([(x - y * self.slant, y) for x, y in pts]), 1.0)
        n = len(p)
        nl, nr = noise(rng, n, self.rough), noise(rng, n, self.rough)
        left, right = [], []
        for i, (x, y) in enumerate(p):
            x0, y0 = p[max(0, i - 3)]
            x1, y1 = p[min(n - 1, i + 3)]
            d = math.hypot(x1 - x0, y1 - y0) or 1
            dx, dy = (x1 - x0) / d, (y1 - y0) / d
            nx, ny = -dy, dx
            m = w
            if t0:
                m *= e0 + (1 - e0) * ease(i / t0)
            if t1:
                m *= e1 + (1 - e1) * ease((n - 1 - i) / t1)
            if press:
                m *= press(i / max(1, n - 1))
            h = self.hair * hair / 2
            if self.kind == "flat":
                c = nx * self.u[0] + ny * self.u[1]
                g = math.tanh(c / .24) * self.w / 2 * m
                ox, oy = nx * h + self.u[0] * g, ny * h + self.u[1] * g
            else:
                c = max(0.0, dx * self.down[0] + dy * self.down[1])
                g = h * (1 if not (t0 or t1) else max(.55, min(1, m / w * 3))) + self.w / 2 * m * (c ** 1.6 * (1 - flat) + flat)
                ox, oy = nx * g, ny * g
            left.append((x + ox + nx * nl[i], y + oy + ny * nl[i]))
            right.append((x - ox + nx * nr[i], y - oy + ny * nr[i]))
        return left, right


def dot(x, y, r, rng, squash=1.0, turn=0.0, lumps=.06):
    k = 40
    wob = noise(rng, k, lumps, every=6)
    wob = [v + (wob[0] - wob[-1]) * i / (k - 1) for i, v in enumerate(wob)]
    out = []
    for i in range(k):
        a = i / k * math.tau
        px, py = math.cos(a) * r * (1 + wob[i]), math.sin(a) * r * squash * (1 + wob[i])
        out.append((x + px * math.cos(turn) - py * math.sin(turn), y + px * math.sin(turn) + py * math.cos(turn)))
    return out


def star(x, y, r, waist=.34):
    out = []
    for i in range(4):
        a = i * math.tau / 4 - math.tau / 4
        b = a + math.tau / 8
        out += [(x + r * math.cos(a), y + r * math.sin(a)), (x + r * waist * math.cos(b), y + r * waist * math.sin(b))]
    return out


PX, BLUR, GRAIN = 4, 2.2, .16
CASES = {1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 0), (1, 2)], 6: [(0, 2)], 7: [(3, 2)], 8: [(2, 3)],
         9: [(0, 2)], 10: [(0, 1), (2, 3)], 11: [(1, 2)], 12: [(1, 3)], 13: [(0, 1)], 14: [(3, 0)]}


def trace(f, level=.5):
    b = f > level
    idx = b[:-1, :-1] * 1 + b[:-1, 1:] * 2 + b[1:, 1:] * 4 + b[1:, :-1] * 8
    link = {}
    for i, j in zip(*np.nonzero((idx > 0) & (idx < 15))):
        keys = ((0, i, j), (1, i, j + 1), (0, i + 1, j), (1, i, j))
        for a, c in CASES[int(idx[i, j])]:
            link.setdefault(keys[a], []).append(keys[c])
            link.setdefault(keys[c], []).append(keys[a])

    def point(key):
        k, i, j = key
        i2, j2 = (i, j + 1) if k == 0 else (i + 1, j)
        t = (level - f[i, j]) / (f[i2, j2] - f[i, j])
        return (j + (j2 - j) * t, i + (i2 - i) * t)

    loops, seen = [], set()
    for start in link:
        if start in seen:
            continue
        loop, prev, at = [], None, start
        while at not in seen:
            seen.add(at)
            loop.append(point(at))
            nxt = [k for k in link[at] if k != prev and k not in seen]
            if not nxt:
                break
            prev, at = at, nxt[0]
        if len(loop) > 8:
            loops.append(loop)
    return loops


def thin(poly, eps=.1):
    poly = poly + [poly[0]]
    keep = [False] * len(poly)
    keep[0] = keep[-1] = keep[len(poly) // 2] = True
    stack = [(0, len(poly) // 2), (len(poly) // 2, len(poly) - 1)]
    while stack:
        a, b = stack.pop()
        (x0, y0), (x1, y1) = poly[a], poly[b]
        d = math.hypot(x1 - x0, y1 - y0) or 1e-9
        best, at = 0, None
        for i in range(a + 1, b):
            v = abs((poly[i][0] - x0) * (y1 - y0) - (poly[i][1] - y0) * (x1 - x0)) / d
            if v > best:
                best, at = v, i
        if at is not None and best > eps:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [q for q, k in zip(poly[:-1], keep) if k]


def num(v):
    s = f"{v:.1f}"
    if s.endswith(".0"):
        s = s[:-2]
    if s.startswith("0."):
        s = s[1:]
    if s.startswith("-0."):
        s = "-" + s[2:]
    return "0" if s in ("-0", "") else s


def path(poly):
    r = [(round(x, 1), round(y, 1)) for x, y in thin(poly)]
    r = [q for i, q in enumerate(r) if q != r[i - 1]]
    out = "M" + num(r[0][0]) + " " + num(r[0][1]) + "l"
    first = True
    for (x0, y0), (x1, y1) in zip(r, r[1:]):
        for v in (x1 - x0, y1 - y0):
            s = num(v)
            out += s if first or s.startswith("-") else " " + s
            first = False
    return out + "z"


def svg(layers, seed, pad=3):
    """every colour is drawn as a picture of its pen strokes, softened a little so the ink pools in the joins, then traced back to outlines"""
    pts = [q for shapes in layers.values() for shape in shapes for side in shape for q in side]
    x0, y0 = min(x for x, _ in pts) - pad, min(y for _, y in pts) - pad
    x1, y1 = max(x for x, _ in pts) + pad, max(y for _, y in pts) + pad
    w, h = math.ceil((x1 - x0) * PX), math.ceil((y1 - y0) * PX)
    rs = np.random.RandomState(seed)
    body = ""
    for colour, shapes in layers.items():
        im = Image.new("L", (w, h), 0)
        draw = ImageDraw.Draw(im)
        for shape in shapes:
            if len(shape) == 1:
                draw.polygon([((x - x0) * PX, (y - y0) * PX) for x, y in shape[0]], fill=255)
                continue
            left, right = [[((x - x0) * PX, (y - y0) * PX) for x, y in side] for side in shape]
            for i in range(len(left) - 1):
                draw.polygon([left[i], left[i + 1], right[i + 1], right[i]], fill=255)
        f = np.asarray(im.filter(ImageFilter.GaussianBlur(BLUR)), dtype=float) / 255
        grain = Image.fromarray((rs.rand(h // 20 + 2, w // 20 + 2) * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
        f = f + (np.asarray(grain, dtype=float) / 255 - .5) * 2 * GRAIN * (f > .02)
        f[0, :] = f[-1, :] = f[:, 0] = f[:, -1] = 0
        d = "".join(path([(x / PX, y / PX) for x, y in loop]) for loop in trace(f) if len(loop) > 24)
        body += f'<path fill="{colour}" fill-rule="evenodd" d="{d}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w / PX:.0f} {h / PX:.0f}">{body}</svg>'


def shift(strokes, dx, dy=0, k=1.0):
    return [dict(s, p=[(x * k + dx, y * k + dy) for x, y in s["p"]]) for s in strokes]


def write(pen, strokes, seed, layers=None):
    rng = random.Random(seed)
    layers = {} if layers is None else layers
    for s in strokes:
        opts = {k: v for k, v in s.items() if k not in ("p", "c")}
        layers.setdefault(s.get("c", INK), []).append(pen.stroke(s["p"], rng, **opts))
    return layers


def word(glyphs, text, gaps=None):
    out, x = [], 0
    for i, ch in enumerate(text):
        strokes, adv = glyphs[ch]
        out += shift(strokes, x)
        x += adv + (gaps[i] if gaps else 0)
    return out


def tint(strokes, colour):
    return [dict(s, c=colour) for s in strokes]


def title_a():
    pen = Pen("flat", 19, 4.2, angle=35, slant=.13)
    tick = dict(p=[(7, -155), (20, -168)])
    ell = [(20, -168), (20, -40), (22, -14), (30, -2), (41, -3), (54, -20)]
    g = {
        "S": ([dict(p=[(80, -130), (71, -148), (50, -157), (28, -149), (18, -126), (26, -103), (47, -84), (68, -63), (76, -38), (67, -14), (45, -1), (21, -6), (7, -25)])], 90),
        "e": ([dict(p=[(9, -46), (30, -50), (48, -62), (51, -80), (42, -95), (28, -97), (13, -82), (7, -55), (9, -28), (19, -8), (34, -1), (50, -8), (64, -26)], t1=18, e1=.15)], 63),
        "a": ([dict(p=[(55, -84), (43, -97), (27, -96), (11, -76), (6, -45), (10, -16), (22, -2), (35, -8), (48, -30), (56, -62)]),
               dict(p=[(57, -99), (56, -50), (56, -20), (61, -5), (70, -2), (83, -18)], t1=18, e1=.15)], 73),
        "l": ([dict(p=ell, t1=18, e1=.15), tick], 46),
        "L": ([dict(p=ell[:3] + [(32, -2), (46, -3), (66, -14), (90, -30), (112, -35), (128, -27)], t1=50, e1=0), tick], 46),
        "f": (tint([dict(p=[(88, -172), (76, -190), (58, -193), (44, -176), (39, -140), (38, -60), (38, 0), (35, 34), (24, 56), (2, 66), (-40, 62), (-100, 50), (-170, 44), (-235, 48), (-275, 58)], w=1.15, t1=170),
                    dict(p=[(22, -97), (46, -100), (80, -102)], w=1.1)], RED), 72),
    }
    return write(pen, word(g, "SealfalL"), 11)


def title_b():
    pen = Pen("point", 15, 4.4, slant=.3, rough=.18)
    ell = [(0, -30), (16, -48), (34, -90), (48, -135), (52, -165), (44, -182), (30, -174), (24, -145), (22, -100), (22, -30), (27, -10), (38, -2), (52, -10), (66, -32)]
    g = {
        "S": ([dict(p=[(80, -132), (72, -152), (54, -161), (36, -152), (30, -128), (42, -100), (58, -72), (64, -44), (56, -18), (38, -3), (17, -6), (5, -24)], w=1.15, flat=.3)], 84),
        "e": ([dict(p=[(0, -30), (26, -44), (52, -68), (58, -88), (48, -101), (31, -94), (20, -66), (20, -30), (29, -9), (44, -3), (60, -14), (76, -32)])], 70),
        "a": ([dict(p=[(56, -88), (44, -99), (26, -94), (12, -66), (10, -30), (20, -6), (34, -5), (48, -28), (58, -70), (62, -96)]),
               dict(p=[(62, -98), (60, -40), (62, -16), (70, -4), (82, -8), (98, -32)])], 94),
        "l": ([dict(p=ell)], 62),
        "L": ([dict(p=ell[:-1] + [(70, -30), (104, -46), (140, -40), (168, -16), (158, 8), (120, 18), (40, 20), (-50, 24), (-130, 32)], t1=110)], 62),
        "f": ([dict(p=[(0, -30), (16, -48), (36, -95), (52, -150), (58, -195), (50, -216), (36, -206), (28, -170), (26, -100), (26, 0), (26, 60), (30, 92), (40, 104), (50, 96), (52, 72), (44, 38), (32, 8), (30, 0), (38, -9), (56, -18), (80, -32)], w=1.3)], 76),
    }
    seal = word(g, "Seal")
    fall = tint(shift(word(g, "falL"), 84 + 70 + 94 + 62), RED)
    layers = write(pen, seal + fall, 21)
    rng = random.Random(22)
    layers[INK] += [(dot(80 + 132 * .3, -130, 7.5, rng),), (dot(6 + 25 * .3, -26, 7.5, rng),)]
    return layers


def title_c():
    pen = Pen("flat", 16, 4.2, angle=22, slant=.03)
    g = {
        "S": ([dict(p=[(72, -106), (62, -124), (44, -130), (26, -123), (18, -104), (27, -84), (48, -68), (66, -50), (70, -30), (60, -9), (40, -1), (20, -7), (8, -26)])], 86),
        "E": ([dict(p=[(22, -128), (22, -2)]), dict(p=[(12, -126), (44, -128), (70, -125)]), dict(p=[(22, -67), (42, -68), (60, -67)]), dict(p=[(12, -3), (44, -3), (66, -5), (74, -15)])], 86),
        "A": ([dict(p=[(10, -2), (32, -66), (53, -131)], w=.5), dict(p=[(52, -133), (74, -66), (96, -2)]), dict(p=[(30, -45), (54, -46), (80, -45)]), dict(p=[(-2, -2), (24, -2)]), dict(p=[(84, -2), (107, -2)])], 112),
        "L": ([dict(p=[(22, -128), (22, -2)]), dict(p=[(8, -126), (36, -126)]), dict(p=[(12, -3), (44, -3), (68, -5), (76, -16)])], 84),
        "Z": ([dict(p=[(22, -128), (22, -2)]), dict(p=[(8, -126), (36, -126)]), dict(p=[(12, -3), (44, -3), (80, -5), (120, -2), (150, 6), (168, 0)], t1=50)], 84),
        "F": (tint([dict(p=[(26, -168), (26, -60), (26, 24), (23, 62)], w=1.15, t1=50), dict(p=[(8, -164), (50, -169), (100, -168), (170, -160), (240, -152), (290, -156), (316, -166)], t1=120), dict(p=[(26, -78), (52, -79), (74, -78)])], RED), 84),
    }
    g["S"] = (shift(g["S"][0], -6, 0, 1.14), 90)
    g["F"] = (shift(g["F"][0], 0, 0, 1.0), 84)
    return write(pen, word(g, "SEALFALZ", [0, -8, -12, 10, -26, -8, 0, 0]), 31)


TITLES = {"a": title_a, "b": title_b, "c": title_c}
SEEDS = {"a": 1, "b": 2, "c": 3}


def shoot(jobs):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        for job in jobs:
            job(b)
        b.close()


def uri(name):
    return "data:image/svg+xml;base64," + base64.b64encode((HERE / f"title_{name}.svg").read_bytes()).decode()


def big(name):
    def job(b):
        pg = b.new_page(viewport={"width": 1100, "height": 700})
        src = uri(name)
        pg.set_content(f"<body style='margin:0;background:#f3e9d2'><div id=s style='padding:40px 50px;display:inline-block'>"
                       f"<img src='{src}' style='width:1000px;display:block'><img src='{src}' style='width:230px;display:block;margin-top:40px'></div></body>")
        pg.wait_for_timeout(300)
        pg.locator("#s").screenshot(path=str(HERE / f"title_{name}.png"))
        pg.close()
    return job


def placed(name, pc, out):
    def job(b):
        pg = b.new_page(viewport={"width": 1440, "height": 900} if pc else {"width": 390, "height": 844}, device_scale_factor=1 if pc else 2)
        pg.goto(GAME + ("?pc" if pc else ""))
        pg.wait_for_timeout(1500)
        pg.evaluate("""([src, pc]) => {
            const h = [...document.querySelectorAll('#title .head h1')].find(e => e.offsetParent) || document.querySelector('#title .head h1');
            const w = pc ? h.getBoundingClientRect().width * 1.05 : h.parentElement.getBoundingClientRect().width * .85;
            h.innerHTML = '<img src="' + src + '" style="display:block;margin:0 auto;width:' + w + 'px">';
            h.style.lineHeight = '0';
            const st = document.createElement('style'); st.textContent = '#title .head h1::after{display:none!important}'; document.head.appendChild(st);
        }""", [uri(name), pc])
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(out))
        pg.close()
    return job


def sheet(pc):
    from PIL import Image, ImageDraw, ImageFont
    names = list(TITLES)
    tmp = [HERE / f"_place_{n}.png" for n in names]
    shoot([placed(n, pc, t) for n, t in zip(names, tmp)])
    shots = [Image.open(t).convert("RGB") for t in tmp]
    if pc:
        shots = [s.crop((320, 60, 1120, 700)) for s in shots]
    else:
        shots = [s.crop((0, 0, s.width, 1300)) for s in shots]
    w, h = shots[0].size
    out = Image.new("RGB", (w * len(shots) + 20 * (len(shots) - 1), h + 70), "#241b15")
    draw = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("arialbd.ttf", 44)
    except OSError:
        font = ImageFont.load_default()
    for i, (n, s) in enumerate(zip(names, shots)):
        out.paste(s, (i * (w + 20), 70))
        draw.text((i * (w + 20) + w / 2, 35), n.upper(), fill="#fbf5e6", font=font, anchor="mm")
    out.save(HERE / ("sheet_pc.png" if pc else "sheet.png"))
    for t in tmp:
        t.unlink()


def main():
    if "--help" in sys.argv or "-h" in sys.argv:
        print(__doc__)
        return
    only = [a for a in sys.argv[1:] if a in TITLES] or list(TITLES)
    for name in only:
        text = svg(TITLES[name](), SEEDS[name])
        (HERE / f"title_{name}.svg").write_text(text, encoding="utf-8")
        print(f"title_{name}.svg {len(text) / 1000:.1f} kB")
    shoot([big(n) for n in only])
    if "--sheet" in sys.argv:
        sheet(False)
    if "--pc" in sys.argv:
        sheet(True)


if __name__ == "__main__":
    main()
