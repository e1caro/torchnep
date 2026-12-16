"""Draw the buttons, frames and icons of Sealfall as ink: wobbly pen lines, brush washes and brush-cut icons, written into index.html as SVG.

usage: python make_ink_ui.py            rewrites the marked parts of ../index.html (inkui and inkicons)
       python make_ink_ui.py --help     prints this text

Every shape comes from a fixed random seed, so a new run gives the same drawing. Change a seed or a size here, never the SVG in index.html.
"""
import math, random, re, sys
from pathlib import Path

INK, RED, PAPER, CREAM = "#241b15", "#a8341f", "#fbf5e6", "#faf4e6"
PAGE = Path(__file__).resolve().parent.parent / "index.html"


def noise(rng, n, size, knots=0):
    """smooth random numbers, n long, about -size to size"""
    k = knots or max(3, n // 5)
    p = [rng.uniform(-1, 1) for _ in range(k + 2)]
    out = []
    for i in range(n):
        x = i / max(1, n - 1) * k
        a = int(x)
        f = x - a
        f = f * f * (3 - 2 * f)
        out.append((p[a] * (1 - f) + p[a + 1] * f) * size)
    return out


def fmt(pts):
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"


def along(pts, step):
    """points every `step` on a broken line"""
    out = [pts[0]]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        out += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(1, n + 1)]
    return out


def curve(pts, n=10):
    """a smooth line through the points"""
    if len(pts) < 3:
        return pts
    q = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for i in range(n):
            t = i / n
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def pen(pts, w, rng, wob=.5, taper=(.35, .25), step=6):
    """one stroke of a pen or brush as a closed shape: thick in the middle, thinner at the ends"""
    p = along(pts, step)
    n = len(p)
    off, wid = noise(rng, n, wob), noise(rng, n, .28)
    left, right = [], []
    for i, (x, y) in enumerate(p):
        x0, y0 = p[max(0, i - 1)]
        x1, y1 = p[min(n - 1, i + 1)]
        d = math.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = -(y1 - y0) / d, (x1 - x0) / d
        t = i / max(1, n - 1)
        edge = min(1, taper[0] + t * 8, taper[1] + (1 - t) * 8)
        h = w / 2 * edge * (1 + wid[i])
        left.append((x + nx * (off[i] + h), y + ny * (off[i] + h)))
        right.append((x + nx * (off[i] - h), y + ny * (off[i] - h)))
    return fmt(left + right[::-1])


def uri(w, h, body):
    s = f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}' preserveAspectRatio='none'>{body}</svg>"
    return 'url("data:image/svg+xml,' + s.replace("#", "%23").replace("<", "%3C").replace(">", "%3E") + '")'


def frame(w, h, seed, line=2.6, pad=6, over=4, fill=None, second=True, colour=INK, wob=.5):
    """a box drawn by hand: four strokes that run a little past the corners, a wash inside that does not meet the line everywhere"""
    r = random.Random(seed)
    a, b, c, d = pad, pad, w - pad, h - pad
    j = lambda: r.uniform(-1.1, 1.1)
    body = ""
    if fill:
        e = [(a + 1, b + 1), (c - 1, b + 1), (c - 1, d - 1), (a + 1, d - 1), (a + 1, b + 1)]
        p = along(e, 8)
        nx, ny = noise(r, len(p), 1.1), noise(r, len(p), 1.1)
        body += f"<path d='{fmt([(x + u, y + v) for (x, y), u, v in zip(p, nx, ny)])}' fill='{fill}'/>"
    strokes = [((a - over, b + j()), (c + over * .6, b + j())), ((c + j(), b - over * .7), (c + j(), d + over)), ((c + over, d + j()), (a - over * .6, d + j())), ((a + j(), d + over * .7), (a + j(), b - over))]
    for s in strokes:
        body += f"<path d='{pen(s, line, r, wob)}' fill='{colour}'/>"
    if second:
        g = 5
        for s in [((a + g + 8, d - g), (c - g - 2, d - g + j())), ((c - g, b + g + 4), (c - g + j(), d - g - 1))]:
            body += f"<path d='{pen(s, .9, r, .3)}' fill='{colour}' opacity='.5'/>"
    return uri(w, h, body)


def wash(w, h, seed, colour, dark, streak, line=None):
    """a brush stroke from left to right: wet start, dry ragged end, darker pooled edge"""
    r = random.Random(seed)
    t, b = 5, h - 5
    n = 46
    up, lo = noise(r, n, 1.8), noise(r, n, 1.8)
    top = [(8 + (w - 22) * i / (n - 1), t + up[i]) for i in range(n)]
    bot = [(6 + (w - 20) * i / (n - 1), b + lo[i]) for i in range(n)]
    end = []
    m = 17
    for i in range(m):
        y = t + (b - t) * (i + .5) / m
        end.append((w - 6 - r.uniform(0, 13) * (1 if i % 2 else .25), y + r.uniform(-.8, .8)))
    start = [(4 + abs(i - 4) * .7 + r.uniform(-1, 1), b - (b - t) * (i + .5) / 9) for i in range(9)]
    shape = top + end + bot[::-1] + start
    body = f"<path d='{fmt(shape)}' fill='{colour}' stroke='{dark}' stroke-width='1.3' stroke-linejoin='round'/>"
    for i in range(7):
        y = r.uniform(t + 6, b - 6)
        x = r.uniform(w - 50, w - 24)
        body += f"<path d='{pen(((x, y), (w - 8, y + r.uniform(-1.5, 1.5))), r.uniform(.8, 2), r, .4, (.05, .9))}' fill='{streak}' opacity='.5'/>"
    body += f"<path d='{pen(((14, b - 4), (w * .6, b - 3)), 3.4, r, .8, (.1, .05))}' fill='{dark}' opacity='.35'/>"
    if line:
        for s in [((1, t + 3), (w - 12, t + 1.5)), ((9, b - .5), (w - 2, b - 2.5))]:
            body += f"<path d='{pen(s, 1.5, r, .8)}' fill='{line}'/>"
    return uri(w, h, body)


def ring(size, seed, fill=PAPER, ticks=True, colour=INK, line=3.2):
    """a circle drawn in one go: the end runs past the beginning, with the short marks of a magic circle"""
    r = random.Random(seed)
    c = size / 2
    R = c - 6
    n = 90
    off = noise(r, n + 9, 1.3, 5)
    body = f"<circle cx='{c}' cy='{c + .6}' r='{R - .5}' fill='{fill}'/>" if fill else ""
    a0 = r.uniform(0, 6.28)
    p = [(c + (R + off[i] - i / n * 1.6) * math.cos(a0 + i / n * 6.283), c + (R + off[i] - i / n * 1.6) * math.sin(a0 + i / n * 6.283)) for i in range(n + 9)]
    body += f"<path d='{pen(p, line, r, .2, step=99)}' fill='{colour}'/>"
    if ticks:
        q = [(c + (R - 7) * math.cos(i / 60 * 6.283), c + (R - 7) * math.sin(i / 60 * 6.283)) for i in range(61)]
        body += f"<path d='{pen(q, .9, r, .4, step=99)}' fill='{colour}' opacity='.6'/>"
        for i in range(24):
            a = i / 24 * 6.283 + .07
            k = 6 if i % 6 == 0 else 3.4
            body += f"<path d='M{c + (R - 7) * math.cos(a):.1f} {c + (R - 7) * math.sin(a):.1f}L{c + (R - 7 + k) * math.cos(a):.1f} {c + (R - 7 + k) * math.sin(a):.1f}' stroke='{colour}' stroke-width='1' opacity='.65'/>"
    return uri(size, size, body)


def blot(size, seed, colour, dark):
    """one round drop of ink or wax with an uneven edge"""
    r = random.Random(seed)
    c = size / 2
    n = 48
    off = noise(r, n, 2.2, 7)
    off[-3:] = [off[-3] * .7 + off[0] * .3, off[-2] * .4 + off[0] * .6, off[0]]
    p = [(c + (c - 6 + off[i]) * math.cos(i / n * 6.283), c + (c - 6 + off[i]) * math.sin(i / n * 6.283)) for i in range(n)]
    return uri(size, size, f"<path d='{fmt(p)}' fill='{colour}' stroke='{dark}' stroke-width='2'/>")


def rule(w, seed, colour=INK):
    r = random.Random(seed)
    return uri(w, 8, f"<path d='{pen(((2, 4), (w - 3, 3.6)), 2.6, r, .7, (.2, .05))}' fill='{colour}'/>")


def tear(seed):
    """the long paper strip between the two players, torn along the top and the bottom"""
    r = random.Random(seed)
    w, h = 900, 100
    up, lo = noise(r, 120, 2), noise(r, 120, 2)
    top = [(w * i / 119, 5 + up[i] + r.uniform(-.7, .7)) for i in range(120)]
    bot = [(w * i / 119, h - 5 + lo[i] + r.uniform(-.7, .7)) for i in range(120)]
    body = f"<path d='{fmt(top + bot[::-1])}' fill='#f8f0dd'/>"
    for pts, g in ((top, 5), (bot, -5)):
        body += f"<path d='{pen(pts, 1.8, r, .2, (1, 1), 99)}' fill='{INK}'/><path d='{pen([(x, y + g) for x, y in pts], .8, r, .6, (1, 1), 99)}' fill='{INK}' opacity='.45'/>"
    return uri(w, h, body)


def rrect(x0, y0, x1, y1, rad, n=9):
    """points round a box with round corners, clockwise from the top right corner"""
    out = []
    for cx, cy, a0 in ((x1 - rad, y0 + rad, -90), (x1 - rad, y1 - rad, 0), (x0 + rad, y1 - rad, 90), (x0 + rad, y0 + rad, 180)):
        out += [(cx + rad * math.cos(math.radians(a0 + 90 * i / n)), cy + rad * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return out


def loop(r, x0, y0, x1, y1, rad, w, wob=.5, over=.05):
    """a round-cornered box drawn in one stroke that starts anywhere and runs a little past its beginning"""
    p = along(rrect(x0, y0, x1, y1, rad) + [rrect(x0, y0, x1, y1, rad)[0]], 5)[:-1]
    k = r.randrange(len(p))
    p = p[k:] + p[:k]
    return pen(p + p[:max(2, int(len(p) * over))], w, r, wob, (.3, .3), 5)


def flourish(r, k=1.0):
    """one corner on a 120 x 120 field, top left: a brush stroke round the corner, a pen spiral, a thin second line, a red dab"""
    main = curve([(9, 116), (8.5, 66), (9, 30), (14, 16), (27, 9.5), (64, 8.5), (116, 9)], 8)
    b = f"<path d='{pen(main, 4.4 * k, r, .45, (.06, .06), 3)}' fill='{INK}'/>"
    sp = [(40 + (25 - 20 * i / 79) * math.cos(math.radians(222 + 450 * i / 79)), 40 + (25 - 20 * i / 79) * math.sin(math.radians(222 + 450 * i / 79))) for i in range(80)]
    b += f"<path d='{pen(sp, 3.6 * k, r, .25, (.9, .05), 2)}' fill='{INK}'/>"
    b += f"<circle cx='{40 + r.uniform(-1, 1):.1f}' cy='{40 + r.uniform(-1, 1):.1f}' r='{2.6 * k:.1f}' fill='{RED}'/>"
    for s in (((20, 98), (19, 74), (20, 66)), ((66, 20), (74, 19), (98, 20))):
        b += f"<path d='{pen(curve(list(s), 6), 1.3 * k, r, .35, (.2, .2), 3)}' fill='{INK}' opacity='.55'/>"
    b += f"<path d='{pen([(1, 15), (15, 1)], 8 * k, r, .3, (.04, .04), 2)}' fill='{RED}' stroke='#6f1d10' stroke-width='.9'/>"
    for _ in range(3):
        x, y = main[r.randrange(14, len(main) - 8)]
        b += f"<circle cx='{x + r.uniform(5, 10):.1f}' cy='{y + r.uniform(5, 10):.1f}' r='{r.uniform(.7, 1.6) * k:.1f}' fill='{INK}' opacity='.8'/>"
    return b


def hrule(seed):
    """the line under a title on a 300 x 26 field: two brush strokes that thin out to the ends and a red dab between them"""
    r = random.Random(seed)
    b = ""
    for side in (-1, 1):
        q = [(150 + side * x, 13 + y) for x, y in ((14, 0), (60, -.6), (110, .4), (140, 1.2))]
        b += f"<path d='{pen(curve(q, 8), 3, r, .35, (.9, .04), 2)}' fill='{INK}'/>"
    lz = [(150, 4), (159, 13), (150, 22), (141, 13)]
    b += f"<path d='{fmt(curve(lz + lz[:1], 5))}' fill='{RED}' stroke='#6f1d10' stroke-width='1.1'/>"
    return uri(300, 26, b)


def bigcorner(r):
    """a corner of the big card frame with the corner point at 0 0: the brush corner and a spiral that curls off it outwards"""
    main = curve([(0, 150), (-.5, 60), (0, 22), (4, 8), (12, 2), (30, -.5), (70, 0), (150, -.5)], 8)
    b = f"<path d='{pen(main, 4.6, r, .45, (.06, .06), 3)}' fill='{INK}'/>"
    sp = [(-9 + (16 - 12.5 * i / 79) * math.cos(math.radians(45 + 470 * i / 79)), -9 + (16 - 12.5 * i / 79) * math.sin(math.radians(45 + 470 * i / 79))) for i in range(80)]
    b += f"<path d='{pen(sp, 3.6, r, .2, (.9, .05), 2)}' fill='{INK}'/>"
    b += f"<circle cx='{-9 + r.uniform(-.6, .6):.1f}' cy='{-9 + r.uniform(-.6, .6):.1f}' r='3.2' fill='{RED}' stroke='#6f1d10' stroke-width='.8'/>"
    for s in (((13, 118), (12.5, 60), (13, 26)), ((26, 13), (60, 12.5), (118, 13))):
        b += f"<path d='{pen(curve(list(s), 6), 1.2, r, .35, (.2, .2), 3)}' fill='{INK}' opacity='.5'/>"
    for _ in range(2):
        b += f"<circle cx='{r.uniform(-22, -4):.1f}' cy='{r.uniform(8, 30):.1f}' r='{r.uniform(.8, 1.6):.1f}' fill='{INK}' opacity='.8'/>"
    return b


def corner(seed, turn):
    """the corner flourish turned to one corner of a box: 0 top left, 1 top right, 2 bottom left, 3 bottom right"""
    m = ("1 0 0 1 0 0", "-1 0 0 1 120 0", "1 0 0 -1 0 120", "-1 0 0 -1 120 120")[turn]
    return uri(120, 120, f"<g transform='matrix({m})'>{flourish(random.Random(seed))}</g>")


def crest_body(r, k=1.0):
    """a red dab of ink on a 240 x 64 field with a brush swash curling out to each side"""
    b = ""
    for side in (-1, 1):
        q = [(120 + side * x, y) for x, y in ((14, 33), (40, 31.5), (70, 28), (96, 24), (108, 27), (107, 34), (100, 33))]
        b += f"<path d='{pen(curve(q, 8), 3.2 * k, r, .3, (.9, .06), 2)}' fill='{INK}'/>"
        q = [(120 + side * x, y) for x, y in ((20, 39), (48, 39.5), (74, 37))]
        b += f"<path d='{pen(curve(q, 6), 1.1 * k, r, .3, (.2, .2), 2)}' fill='{INK}' opacity='.55'/>"
        b += f"<circle cx='{120 + side * 116:.1f}' cy='{r.uniform(29, 33):.1f}' r='{1.6 * k:.1f}' fill='{INK}'/>"
    s = min(k, 1.35)
    lz = [(120 + r.uniform(-1, 1), 32 - 15 * s), (120 + 13 * s, 32 + r.uniform(-1, 1)), (120 + r.uniform(-1, 1), 32 + 15 * s), (120 - 13 * s, 32 + r.uniform(-1, 1))]
    b += f"<path d='{fmt(curve(lz + lz[:1], 5))}' fill='{RED}' stroke='#6f1d10' stroke-width='1.4' stroke-linejoin='round'/>"
    b += f"<path d='{pen([(115, 32 - 9 * s), (119, 32 - 12 * s)], 1.8, r, .1)}' fill='{CREAM}' opacity='.55'/>"
    return b


def crest(seed, down=False, k=1.0):
    b = crest_body(random.Random(seed), k)
    return uri(240, 64, f"<g transform='matrix(1 0 0 -1 0 64)'>{b}</g>" if down else b)


def cardface(seed, art=True):
    """the edge of a small card on a 500 x 700 field: a brush line round the card and a pen line round the picture"""
    r = random.Random(seed)
    b = f"<path d='{loop(r, 3.5, 3.5, 496.5, 696.5, 34, 7, .7)}' fill='{INK}'/>"
    if art:
        b += f"<path d='{loop(r, 14, 14, 486, 686, 25, 4.6, .45)}' fill='{INK}'/>"
    else:
        b += f"<path d='{loop(r, 12, 12, 488, 688, 26, 2.4, .4)}' fill='{CREAM}' opacity='.85'/>"
    return uri(500, 700, b)


def bigframe(seed):
    """the frame round a big card on a 520 x 864 field (the card itself from 60 to 460 and 60 to 804): its inked edge,
    a brush frame outside with four corner flourishes and a red crest at the top and the bottom"""
    r = random.Random(seed)
    W, H = 520, 864
    b = f"<path d='{loop(r, 58.5, 58.5, 461.5, 805.5, 31, 3.4, .4)}' fill='{INK}'/>"
    a, t, c, d = 28, 28, W - 28, H - 28
    j = lambda: r.uniform(-1.2, 1.2)
    lines = [((a + 120, t + j()), (W / 2 - 98, t + j())), ((W / 2 + 98, t + j()), (c - 120, t + j())), ((c + j(), t + 120), (c + j(), d - 120)),
             ((c - 120, d + j()), (W / 2 + 98, d + j())), ((W / 2 - 98, d + j()), (a + 120, d + j())), ((a + j(), d - 120), (a + j(), t + 120))]
    for s in lines:
        b += f"<path d='{pen(s, 4.2, r, .7, (.2, .2), 6)}' fill='{INK}'/>"
    for s in (((a + 13, t + 110), (a + 13, d - 110)), ((c - 13, t + 110), (c - 13, d - 110))):
        b += f"<path d='{pen(s, 1.2, r, .5, (.2, .2), 6)}' fill='{INK}' opacity='.5'/>"
    for x, y, sx, sy in ((a, t, 1, 1), (c, t, -1, 1), (a, d, 1, -1), (c, d, -1, -1)):
        b += f"<g transform='matrix({sx} 0 0 {sy} {x} {y})'>{bigcorner(r)}</g>"
    b += f"<g transform='translate({W / 2 - 120} {t - 33})'>{crest_body(r)}</g>"
    b += f"<g transform='matrix(1 0 0 -1 {W / 2 - 120} {d + 33})'>{crest_body(r)}</g>"
    return uri(W, H, b)


def band(seed, w, h, inset, rad, line):
    """a mask: one wide brush stroke round a box, painted later in the colour of the clan or the rarity"""
    r = random.Random(seed)
    return uri(w, h, f"<path d='{loop(r, inset, inset, w - inset, h - inset, rad, line, .9, .08)}' fill='black'/>")


def logo_parts():
    """the emblem split in three layers for the title animation: outer brush ring, inner brush ring, star with its glow"""
    import re
    s = (Path(__file__).resolve().parent.parent / "icons" / "icon.svg").read_text(encoding="utf-8").replace('"', "'")
    head = s[:s.index(">") + 1]
    defs = re.search(r"<defs>.*?</defs>", s, re.S).group(0)
    glow = re.search(r"<circle[^>]*/>", s).group(0)
    ring1, ring2, star = re.findall(r"<path [^>]*/>", s)[:3]
    wrap = lambda body: 'url("data:image/svg+xml,' + (head + body + "</svg>").replace("#", "%23").replace("<", "%3C").replace(">", "%3E") + '")'
    return wrap(ring1), wrap(ring2), wrap(defs + glow + star)


def icons():
    """the small signs, drawn with a brush on a 24 x 24 field; `currentColor` so every place keeps its own colour"""
    r = random.Random(11)
    S = lambda pts, w=2.8, t=(.5, .25): f'<path d="{pen(curve(pts), w, r, .12, t, 1)}"/>'
    L = lambda pts, w=2.8, t=(.5, .25): f'<path d="{pen(pts, w, r, .12, t, 1)}"/>'
    F = lambda pts: f'<path d="{fmt(curve(pts + [pts[0]], 6))}"/>'
    P = lambda pts: f'<path d="{fmt([(x + r.uniform(-.2, .2), y + r.uniform(-.2, .2)) for x, y in along(pts + [pts[0]], 2)])}"/>'
    circle = lambda x, y, R, w, a=0, sweep=385: f'<path d="{pen([(x + R * math.cos(math.radians(a + i * sweep / 40)), y + R * math.sin(math.radians(a + i * sweep / 40))) for i in range(41)], w, r, .1, (.5, .2), 99)}"/>'
    shield = [(12, 1.6), (20.2, 4.6), (19.8, 12), (17, 18), (12, 22.6), (7, 18), (4.2, 12), (3.800, 4.6)]
    shield = along(shield + [shield[0]], 2)
    d = {
        "guard": f'<path d="{fmt(shield)}"/>',
        "armor": f'<path fill-rule="evenodd" d="{fmt(shield)}{fmt([(11.1, 6), (12.9, 6), (12.8, 9.2), (16.4, 9.3), (16.300, 11), (12.8, 11), (12.700, 18), (11.3, 18), (11.2, 11), (7.700, 11), (7.6, 9.3), (11.2, 9.2)])}"/>',
        "dash": L([(3.6, 4.4), (11, 12), (3.8, 19.8)], 3.3) + L([(12, 4.4), (19.8, 12), (12.2, 19.8)], 3.3),
        "cleave": S([(3.4, 21), (8, 13), (13.4, 3)], 3.6, (.15, .6)) + S([(10.6, 21), (15.4, 13), (20.8, 3)], 3.6, (.15, .6)),
        "stalk": S([(1.4, 12.4), (6, 7.2), (12, 5.6), (18, 7.2), (22.800, 12.4)], 2.2) + S([(2, 12.6), (6.6, 17), (12, 18.3), (17.4, 17), (22, 12.600)], 1.7) + F([(12, 8.2), (15.6, 12), (12, 15.8), (8.4, 12)]),
        "volt": P([(14.2, 1.2), (4, 13.6), (10, 13.2), (8, 22.8), (20.2, 9.200), (13.6, 9.800)]),
        "deck": L([(7.6, 3), (18.200, 2.8), (20.4, 4.4), (20.3, 18)], 1.8) + P([(3.8, 6.2), (17, 5.9), (17.2, 21.8), (4, 22)]),
        "used": L([(4.6, 5.8), (16.4, 3), (20, 18.6), (8.2, 21.4), (4.4, 5)], 1.7) + S([(8.4, 8.4), (12, 12.4), (16, 16.600)], 2) + S([(15, 7.800), (12, 12.4), (9.6, 17)], 2),
        "ambush": f'<path fill-rule="evenodd" d="{fmt(along([(12, 1.2), (22.6, 12), (12.2, 22.8), (1.400, 12.2), (12, 1.2)], 2.5))}{fmt([(10.700, 6), (13.4, 5.800), (12.8, 14.2), (11.4, 14.2)])}{fmt([(12, 15.5), (13.6, 17), (12, 18.700), (10.4, 17)])}"/>',
        "menu": L([(3, 6.2), (21, 5.700)], 2.8) + L([(3.4, 12), (20.6, 12.200)], 2.6) + L([(3, 18.2), (21, 17.800)], 2.8),
        "blaze": F([(12.6, 1.6), (14, 6), (17.6, 10), (18.200, 15), (15.6, 20.4), (12, 22), (8, 20.2), (5.800, 15.600), (7, 11), (8.700, 9), (9.2, 11.4), (10.6, 12.4), (10.700, 7)]),
        "grow": S([(12.2, 22.6), (11.8, 17), (12.2, 11.5)], 2.3) + F([(11.800, 14.2), (6.8, 12.8), (3.2, 5.8), (9, 7), (11.6, 10)]) + F([(12.4, 11.4), (14, 6.4), (20.8, 3), (19.800, 8.4), (15.6, 11.4)]),
        "echo": F([(12, 9), (15, 12), (12, 15), (9, 12)]) + circle(12, 12, 6.4, 2, 200) + circle(12, 12, 10.2, 1.4, 60),
        "grave": f'<path fill-rule="evenodd" d="{fmt([(4.8, 22.2), (4.9, 10.2), (6.4, 5.800), (9.4, 3.4), (12.2, 2.800), (15, 3.6), (17.8, 6), (19.2, 10), (19.3, 22)])}{fmt([(11.1, 7), (12.9, 7), (12.9, 9.600), (15.600, 9.5), (15.5, 11.4), (12.9, 11.4), (13, 17.2), (11, 17.2), (11.1, 11.4), (8.5, 11.4), (8.4, 9.6), (11.1, 9.600)])}"/>',
        "crown": P([(3.2, 18), (1.4, 7), (7, 11.8), (12, 3), (17, 11.8), (22.6, 7), (20.8, 18)]) + L([(3.6, 20.800), (20.4, 20.6)], 2),
        "note": L([(9.8, 18), (9.700, 4.800)], 1.9) + L([(20.2, 15.400), (20.1, 2.600)], 1.9) + L([(9.2, 5.6), (20.800, 2.8)], 3.4, (1, 1)) + F([(10.6, 18), (7.6, 21), (3.6, 20.4), (4.4, 17.2), (7.8, 16)]) + F([(21, 15.4), (18, 18.4), (14, 17.800), (14.800, 14.600), (18.200, 13.4)]),
    }
    return "\n".join(f'  <symbol id="i-{k}" viewBox="0 0 24 24"><g fill="currentColor">{v}</g></symbol>' for k, v in d.items())


def css():
    v = {
        "kb": wash(260, 76, 3, RED, "#6f1d10", "#f3dfc0", INK),
        "kb2": wash(260, 76, 14, RED, "#6f1d10", "#f3dfc0", INK),
        "kd": wash(200, 60, 8, "#2a2019", "#120c09", "#b9a88a"),
        "kg": frame(260, 76, 4, 2.8, fill=PAPER),
        "kg2": frame(260, 76, 23, 2.8, fill=PAPER),
        "kc": frame(160, 60, 6, 2.2, 5, 3, PAPER, False, wob=.8),
        "kp": frame(220, 120, 9, 2.2, 6, 4, "#fbf4e2", True, wob=.8),
        "ko": ring(96, 2),
        "kn": ring(64, 7, CREAM, False, INK, 3),
        "kr": blot(64, 4, RED, "#6f1d10"),
        "kk": blot(64, 9, "#2a2019", "#120c09"),
        "ku": rule(160, 3),
        "kt": tear(5),
        "ks": "url(icons/mark.svg)",
        "c1": corner(31, 0), "c2": corner(32, 1), "c3": corner(33, 2), "c4": corner(34, 3),
        "cr": crest(41), "cr2": crest(42, True),
        "kx1": crest(43, k=1.8), "kx2": crest(44, True, 1.8),
        "kq": cardface(51), "kqa": cardface(52, False),
        "kbig": bigframe(61), "kbm": band(62, 520, 864, 44, 44, 7.5),
        "kh": hrule(81),
        **dict(zip(("lr1", "lr2", "lst"), logo_parts())),
        "kqm": band(63, 560, 760, 16, 50, 14),
        "ksh": frame(400, 400, 71, 3.4, 14, 9, None, True, wob=.9),
    }
    out = ":root{" + ";".join(f"--{k}:{x}" for k, x in v.items()) + "}\n"
    out += RULES.strip() + "\n"
    return out


RULES = """
@property --a1{syntax:'<angle>';inherits:false;initial-value:360deg}
@property --a2{syntax:'<angle>';inherits:false;initial-value:360deg}
.screen .markw{filter:none}
.screen .mark{padding:0}
.screen .mark i{position:absolute;inset:0;background:center/100% 100% no-repeat}
.screen .mark .r1{background-image:var(--lr1);-webkit-mask:conic-gradient(from 62deg,#000 var(--a1),transparent 0);mask:conic-gradient(from 62deg,#000 var(--a1),transparent 0);animation:draw1 1.3s cubic-bezier(.45,.05,.4,1) calc(var(--in,0s) + 1.45s) 1 backwards,orbit 26s linear calc(var(--in,0s) + 3.9s) infinite,bob 3.4s ease-in-out calc(var(--in,0s) + 5.6s) infinite}
.screen .mark .r2{background-image:var(--lr2);-webkit-mask:conic-gradient(from 246deg,transparent calc(360deg - var(--a2)),#000 0);mask:conic-gradient(from 246deg,transparent calc(360deg - var(--a2)),#000 0);animation:draw2 1.1s cubic-bezier(.45,.05,.4,1) calc(var(--in,0s) + .35s) 1 backwards,orbit 20s linear calc(var(--in,0s) + 3.9s) infinite reverse,bob 3.4s ease-in-out calc(var(--in,0s) + 3.9s) infinite}
.screen .mark .st{background-image:var(--lst);animation:pop .95s linear calc(var(--in,0s) + 2.75s) 1 backwards,twinkle 4.3s ease-in-out calc(var(--in,0s) + 3.75s) infinite}
@keyframes draw1{from{--a1:0deg}to{--a1:360deg}}
@keyframes draw2{from{--a2:0deg}to{--a2:360deg}}
@keyframes pop{0%{opacity:0;scale:.15;animation-timing-function:cubic-bezier(.2,.8,.4,1)}55%{opacity:1;scale:1.2;animation-timing-function:ease-in-out}80%{scale:.94;animation-timing-function:ease-in-out}100%{opacity:1;scale:1}}
@keyframes orbit{0%{rotate:0deg;animation-timing-function:ease-in-out}25%{rotate:90deg;animation-timing-function:ease-in-out}50%{rotate:180deg;animation-timing-function:ease-in-out}75%{rotate:270deg;animation-timing-function:ease-in-out}100%{rotate:360deg}}
@keyframes bob{0%,100%{scale:1}50%{scale:1.035}}
@keyframes twinkle{0%,100%{filter:brightness(1)}17%{filter:brightness(1.18)}29%{filter:brightness(.96)}46%{filter:brightness(1.24)}58%{filter:brightness(1.02)}71%{filter:brightness(1.14)}86%{filter:brightness(.98)}}
.screen .markw .glow{position:absolute;inset:-22%;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,216,130,.9) 0,rgba(247,186,92,.38) 32%,rgba(247,186,92,0) 68%);opacity:.34;animation:glow 4.6s ease-out var(--in,0s) 1 backwards,flicker 5.3s ease-in-out calc(var(--in,0s) + 4.6s) infinite}
@keyframes glow{0%,46%{opacity:0;scale:.5}56%{opacity:1;scale:1.12}100%{opacity:.34;scale:1}}
@keyframes flicker{0%,100%{opacity:.34;scale:1}12%{opacity:.52;scale:1.04}23%{opacity:.29}37%{opacity:.6;scale:1.06}49%{opacity:.36;scale:1}61%{opacity:.5;scale:1.03}74%{opacity:.27}86%{opacity:.56;scale:1.05}}
.screen .markw::before{content:'';position:absolute;inset:-30%;pointer-events:none;background:radial-gradient(circle at 50% 4%,#241b15 0 1.1%,transparent 1.6%),radial-gradient(circle at 92% 30%,#241b15 0 .9%,transparent 1.4%),radial-gradient(circle at 85% 82%,#a8341f 0 1%,transparent 1.5%),radial-gradient(circle at 40% 97%,#241b15 0 .8%,transparent 1.3%),radial-gradient(circle at 6% 68%,#241b15 0 1%,transparent 1.5%),radial-gradient(circle at 14% 16%,#b07f22 0 1%,transparent 1.5%);opacity:0;animation:motes 1.7s cubic-bezier(.5,0,.8,.4) var(--in,0s) 1 backwards}
@keyframes motes{0%{opacity:0;scale:1.25;rotate:-40deg}25%{opacity:1}100%{opacity:0;scale:.35;rotate:30deg}}
.screen .markw::after{content:'';position:absolute;inset:-4%;border-radius:50%;pointer-events:none;border:.5cqw solid rgba(176,127,34,.75);opacity:0;animation:wave 4.2s linear var(--in,0s) 1 backwards}
@keyframes wave{0%,62%{opacity:0;scale:.92}63%{opacity:.85;scale:.92;animation-timing-function:cubic-bezier(.2,.7,.3,1)}100%{opacity:0;scale:1.55}}
.screen .markw[data-act]{cursor:pointer;-webkit-tap-highlight-color:transparent}
.screen .markw.tap .mark{animation:logospin 1.1s cubic-bezier(.2,.75,.25,1)}
.screen .markw.tap .glow{animation:logoglow 1.1s ease-out}
.screen .markw.tap::before{animation:logomotes 1s cubic-bezier(.2,.7,.3,1)}
.screen .markw.tap::after{animation:logowave .9s cubic-bezier(.2,.7,.3,1)}
@keyframes logospin{0%{rotate:0deg;scale:1}18%{rotate:-14deg;scale:.88}100%{rotate:360deg;scale:1}}
@keyframes logoglow{0%{opacity:.34;scale:1}25%{opacity:1;scale:1.25}100%{opacity:.34;scale:1}}
@keyframes logomotes{0%{opacity:0;scale:.4;rotate:-20deg}20%{opacity:1}100%{opacity:0;scale:1.3;rotate:25deg}}
@keyframes logowave{0%{opacity:.85;scale:.9}100%{opacity:0;scale:1.7}}
html.still .screen .markw.tap .mark,html.still .screen .markw.tap::before{animation:none}
html.still .screen .mark i,html.still .screen .markw::before,html.still .screen .markw::after,html.still .screen .markw .glow{animation:none}
.screen h1{line-height:0}
.screen h1::after{display:none}
.screen h1 img{display:block;width:min(84cqw,46cqh);height:auto;aspect-ratio:612/283;filter:drop-shadow(0 0 .9cqw #f7efdc) drop-shadow(0 0 .35cqw #f7efdc)}
html.pcw .screen h1 img{width:min(40cqw,50cqh)}
.tfit.home .markw{width:min(31cqw,15cqh);height:min(31cqw,15cqh)}
html.pcw .tfit.home .markw{width:min(40cqw,19cqh);height:min(40cqw,19cqh)}
html.pcw .screen h1 img{width:min(32vw,44vh)}
html.pcw .tfit.home{justify-content:space-between;padding:1vh 0 2.5vh;gap:0}
html.pcw .tfit.home .go{gap:2.2vh}
html.pcw .tfit.home .go .btn{width:min(32vw,54vh)}
@keyframes sky{from{transform:scale(1)}to{transform:scale(1.05)}}
.card{box-shadow:0 calc(var(--u)*.25) calc(var(--u)*.6) rgba(70,48,24,.3)}
.card .art{box-shadow:none}
.card::after{box-shadow:none;background:var(--kx1) center calc(var(--u)*-.12)/calc(var(--u)*4.4) auto no-repeat,var(--kx2) center calc(100% + var(--u)*.12)/calc(var(--u)*4.4) auto no-repeat,var(--kq) center/100% 100% no-repeat}
.card.t-rite::after{background:var(--kq) center/100% 100% no-repeat}
.card.isalt:not(.big)::after{box-shadow:none;background:var(--kx1) center calc(var(--u)*-.12)/calc(var(--u)*4.4) auto no-repeat,var(--kx2) center calc(100% + var(--u)*.12)/calc(var(--u)*4.4) auto no-repeat,var(--kqa) center/100% 100% no-repeat}
.card.big,.card.big.t-champ{box-shadow:0 calc(var(--u)*.8) calc(var(--u)*2) rgba(70,48,24,.35)}
.card.big.isalt{box-shadow:0 calc(var(--u)*.8) calc(var(--u)*2.4) rgba(30,18,8,.6)!important}
.card.big::after{inset:calc(var(--u)*-1.5);box-shadow:none;background:var(--kbig) center/100% 100% no-repeat}
.card.big::before{content:'';position:absolute;inset:calc(var(--u)*-1.5);pointer-events:none;background:var(--fc);-webkit-mask:var(--kbm) center/100% 100% no-repeat;mask:var(--kbm) center/100% 100% no-repeat}
.card.big::before{opacity:.72}
.card.big.t-champ::before{background:#b07f22}
.sheet h2::after{background:var(--kh) center/auto 100% no-repeat}
.card.big.isalt::before{background:#d9b45e}
.pkc .card{overflow:visible;box-shadow:0 calc(var(--u)*.25) calc(var(--u)*.6) rgba(70,48,24,.3)}
.pkc .card::before{content:'';position:absolute;inset:calc(var(--u)*-.6);pointer-events:none;background:var(--rc);-webkit-mask:var(--kqm) center/100% 100% no-repeat;mask:var(--kqm) center/100% 100% no-repeat}
.card .df{background:var(--kc) center/100% 100% no-repeat;box-shadow:none;border-radius:0}
.sheet{border:0 solid transparent;border-radius:0;border-image:var(--ksh) 46/3.2cqw/0 stretch}
.btn{clip-path:none;background:none;border-radius:0;box-shadow:none;color:#fff6e4;text-shadow:0 0 .5cqw rgba(80,18,8,.8);transition:scale .16s cubic-bezier(.3,1.5,.5,1),rotate .16s ease-out}
.btn::before{inset:-1.2cqw -3cqw;clip-path:none;border:0;background:linear-gradient(170deg,#cf5236,#a3321d 60%,#8a2816);-webkit-mask:url(ui/brush_fill.webp) center/100% 100% no-repeat;mask:url(ui/brush_fill.webp) center/100% 100% no-repeat}
.btn:nth-of-type(even)::before{scale:-1 1}
.btn::after{display:block;inset:-1.2cqw -3cqw;border:0;background:linear-gradient(100deg,transparent 30%,rgba(255,236,200,.28) 46%,transparent 60%) -120% 0/250% 100% no-repeat;-webkit-mask:url(ui/brush_fill.webp) center/100% 100% no-repeat;mask:url(ui/brush_fill.webp) center/100% 100% no-repeat;transition:background-position 0s}
.tfit .go .btn::before,.tfit .go .btn:not(.ghost)::after{animation:bwipe .55s cubic-bezier(.6,.05,.3,1) both}
.tfit .go .btn:nth-of-type(2)::before,.tfit .go .btn:nth-of-type(2)::after{animation-delay:.09s}.tfit .go .btn:nth-of-type(3)::before,.tfit .go .btn:nth-of-type(3)::after{animation-delay:.18s}.tfit .go .btn:nth-of-type(n+4)::before,.tfit .go .btn:nth-of-type(n+4)::after{animation-delay:.27s}
@keyframes bwipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
@media(hover:hover){.btn:hover{rotate:-1deg;scale:1.03}.btn:not(.ghost):hover::after{background-position:220% 0;transition:background-position .7s ease-out}.btn.ghost:hover::after{clip-path:inset(0 0 0 0)}}
.btn.ghost{background:rgba(250,244,230,.84);color:var(--ink);text-shadow:none}
.btn.ghost::before{inset:-1.1cqw -1.6cqw;background:var(--ink);-webkit-mask:url(ui/brush_frame.webp) center/100% 100% no-repeat;mask:url(ui/brush_frame.webp) center/100% 100% no-repeat}
.btn.ghost::after{inset:-1.1cqw -1.6cqw;background:#b8432a;opacity:.18;-webkit-mask:url(ui/brush_fill.webp) center/94% 78% no-repeat;mask:url(ui/brush_fill.webp) center/94% 78% no-repeat;clip-path:inset(0 100% 0 0);animation:none;transition:clip-path .45s cubic-bezier(.6,.05,.3,1)}
.btn.ghost:active::after{clip-path:inset(0 0 0 0)}
.btn.ghost:nth-of-type(even)::before{scale:-1 1}
.btn:active{scale:.96;rotate:-.4deg;filter:none}
.btn:not(.ghost):active::before{filter:brightness(.82)}
.btn.ghost:active::before{filter:brightness(.93)}
.sheet>.btn.ghost{background:none;box-shadow:none}
.iconbtn{clip-path:none;background:none;width:10.4cqw;height:10.4cqw;min-width:0;padding:0;transition:scale .16s cubic-bezier(.3,1.5,.5,1),rotate .3s cubic-bezier(.3,1.2,.4,1)}
.iconbtn::before{clip-path:none;inset:-.4cqw;background:var(--ink);-webkit-mask:url(ui/brush_circle.webp) center/100% 100% no-repeat;mask:url(ui/brush_circle.webp) center/100% 100% no-repeat}
.iconbtn:nth-of-type(even)::before{rotate:140deg}
.iconbtn.lvlbtn::before{-webkit-mask:none;mask:none;rotate:none}
.chip::before,.sbtn::before,.seg::before,.hud .who::before,.state::before,.chap::before,.iconbtn.lvlbtn::before{border:1.8cqw solid transparent;border-image:url(ui/chip_frame.webp) 22% 7% fill/1.8cqw stretch;background:rgba(251,245,230,.9) padding-box}
.chip.on::before,.seg button.on::before{border:0;border-image:none;inset:-.9cqw -1.8cqw;background:url(ui/brush_fill.webp) center/100% 100% no-repeat}
.seg button.on:nth-of-type(even)::before,.chip.on:nth-of-type(even)::before{scale:-1 1}
.dname{border-width:1.8cqw;border-image:url(ui/chip_frame.webp) 22% 7% fill/1.8cqw stretch}
.sheet{border-image:url(ui/panel_frame.webp) 9%/3.4cqw/0 stretch;background:var(--panel)}
.acts2{background:var(--panel);border-image:url(ui/panel_frame.webp) 0 9% 9% fill/0 3.4cqw 3.4cqw/0 stretch}
.aebox::before,.stage::before{border:2.2cqw solid transparent;border-image:url(ui/panel_frame.webp) 9% fill/2.2cqw stretch;background:rgba(251,245,230,.9) padding-box}
.sheet h2::after{background:url(ui/rule.webp) center/100% 100% no-repeat}
.links button{background:url(ui/rule.webp) center 100%/100% 1.4cqw no-repeat,rgba(248,240,221,.82)}
.lvlbtn b,.chap i.now{background:url(ui/dot_red.webp) center/100% 100% no-repeat}
.chap i.ok{background:url(ui/dot.webp) center/100% 100% no-repeat}
.iconbtn svg{width:4.8cqw;height:4.8cqw}
.iconbtn:active{scale:.94;rotate:8deg}
.iconbtn.lvlbtn{width:auto;height:9.4cqw;padding:0 3cqw}
.iconbtn.lvlbtn::before{inset:-.2cqw;background:none;border:solid transparent;border-width:2cqw;border-image:var(--kc) 18 fill/2cqw stretch}
.iconbtn.lvlbtn:active{rotate:-1deg}
.lvlbtn b{background:var(--kr) center/100% 100% no-repeat;border-radius:0;min-width:6cqw;height:6cqw}
.chip,.sbtn{position:relative;isolation:isolate;background:none;border-color:transparent;border-radius:0}
.chip::before,.sbtn::before,.seg::before,.hud .who::before,.aebox::before,.state::before,.seg button.on::before{content:'';position:absolute;inset:-1.5px;z-index:-1;clip-path:none;background:none;border:solid transparent;border-width:2cqw;border-image:var(--kc) 18 fill/2cqw stretch}
.chip.on{background:none;border-color:transparent;color:#fbf3e0}
.chip.on::before,.seg button.on::before{border-width:1.8cqw 4cqw 1.8cqw 2.2cqw;border-image:var(--kd) 16 44 16 22 fill/1.8cqw 4cqw 1.8cqw 2.2cqw stretch}
.chip:active,.sbtn:active{scale:.96}
.chip,.sbtn{transition:scale .14s ease-out,color .14s}
.sbtn.new{border-color:transparent;color:var(--fc)}
.sbtn.new::before{opacity:.75}
.seg{position:relative;isolation:isolate;background:none;border-color:transparent;border-radius:0}
.seg button{position:relative;isolation:isolate;border-radius:0;transition:color .14s}
.seg button.on{background:none;color:#fbf3e0}
.seg button.on::before{inset:0}
.hud .who,.aebox,.state{position:relative;isolation:isolate;clip-path:none;background:none;border-color:transparent;border-radius:0}
.aebox::before{border-image:var(--kp) 20 fill/2cqw stretch}
.aebox::after{display:none}
.step button{border:0;background:var(--kn) center/100% 100% no-repeat;transition:scale .14s ease-out}
.step button:active{scale:.9}
.links button{background:var(--ku) center 100%/100% 1.5cqw no-repeat,rgba(248,240,221,.82);border:0;border-radius:0;padding:1.6cqw 1.6cqw 2cqw}
.mid{background:none;border-color:transparent;box-shadow:none;filter:drop-shadow(0 .8cqw 1.2cqw rgba(60,40,20,.22))}
.mid::after{content:'';position:absolute;inset:-1cqw 0;z-index:-1;border:solid transparent;border-width:2.4cqw 0;border-image:var(--kt) 20 0 fill/2.4cqw 0 stretch}
.mid{isolation:isolate}
.mid::before{width:4.4cqw;background:#a8341f;box-shadow:none;filter:drop-shadow(.5px 0 0 var(--ink)) drop-shadow(0 .5px 0 var(--ink))}
.chap{position:relative;isolation:isolate;background:none;box-shadow:none;padding:1.8cqw 2.8cqw}
.chap::before{content:'';position:absolute;inset:-1px;z-index:-1;border:solid transparent;border-width:2cqw;border-image:var(--kc) 18 fill/2cqw stretch}
.chap::after{content:'';position:absolute;left:1.5cqw;top:1.9cqw;bottom:1.9cqw;width:1.1cqw;background:var(--fc);border-radius:40% 60% 50% 50%/8% 6% 10% 7%;opacity:.9}
.chap i{clip-path:none;width:8.2cqw;height:8.2cqw;background:var(--kn) center/100% 100% no-repeat}
.chap i.ok{background:var(--kk) center/100% 100% no-repeat}
.chap i.now{background:var(--kr) center/100% 100% no-repeat}
.lbl.wax{position:relative;isolation:isolate;background:none;box-shadow:none;border-radius:0;padding:1cqw 2.8cqw}
.lbl.wax::before{content:'';position:absolute;inset:-.3cqw;z-index:-1;border:solid transparent;border-width:1.4cqw 3cqw 1.4cqw 1.8cqw;border-image:var(--kb) 20 60 20 26 fill/1.4cqw 3cqw 1.4cqw 1.8cqw stretch}
.lvl span:not(.lvp){background:rgba(43,33,24,.14);border-radius:1cqw .4cqw .9cqw .5cqw;box-shadow:0 0 0 1px rgba(43,33,24,.55)}
.lvl span:not(.lvp) i{background:#a8341f;border-radius:inherit}
.pile .back{background:var(--ks) center/64% no-repeat,var(--kn) center/104% no-repeat;box-shadow:none;filter:drop-shadow(0 .4cqw .5cqw rgba(70,48,24,.3));border-radius:50%}
.pile .back::before,.pile .back::after{display:none}
.card .cost{clip-path:none;background:var(--kn) center/100% 100% no-repeat}
.card .cost::before{display:none}
.card .cost.cheap::after{content:'';position:absolute;inset:14%;border-radius:50%;box-shadow:inset 0 0 0 calc(var(--u)*.14) var(--good)}
.card .crown{background:var(--kn) center/100% 100% no-repeat;border-color:transparent}
.dname{background:none;border:solid transparent;border-width:2cqw;border-radius:0;border-image:var(--kc) 18 fill/2cqw stretch;padding:1cqw 1.6cqw;outline-offset:0}
.stage{position:relative;isolation:isolate;background:none;box-shadow:none;padding:2.6cqw 3.4cqw}
.stage::before{content:'';position:absolute;inset:-1px;z-index:-1;border:solid transparent;border-width:2.2cqw;border-image:var(--kp) 20 fill/2.2cqw stretch}
.stage .lvl .lvp{background:none;box-shadow:none;height:auto;width:auto;overflow:visible;flex:none}
.stage .lvl .lvp i{width:1.9cqw;height:1.9cqw;border-radius:0;background:none}
.stage .lvl .lvp i.on{background:currentColor}
.card.dim{filter:saturate(.45) contrast(.62) brightness(1.2)}
.back,.pkback{background:url(icons/mark.svg) 50% 47.4%/41% no-repeat,url(ui/back.jpg) center/100% 100% no-repeat,#0d0b0a;box-shadow:0 0 0 1px #0d0b0a,0 .4cqw 1cqw rgba(70,48,24,.3)}
.pile .back{background:var(--ks) center/66% no-repeat,var(--kn) center/104% no-repeat;box-shadow:none}
.pkback{border-radius:1cqw}
.pkback.cur{box-shadow:0 0 0 .5cqw var(--hot)}
.pk{--q:calc(46cqw/516);position:relative;overflow:visible;clip-path:none;width:46cqw;aspect-ratio:516/846;background:none;box-shadow:none;border-radius:0;perspective:170cqw;display:block}
.pk i,.pk u,.pk b,.pk .back{position:absolute;display:block}
.pk .sh{inset:1.5%;border-radius:2cqw;box-shadow:0 2.4cqw 5cqw rgba(60,40,20,.4)}
.pk .bed{inset:0;background:url(ui/pack_paper.webp) center/100% 100% no-repeat;filter:brightness(.78) sepia(.25)}
.pk .back{--w:38cqw;left:50%;top:50%;margin:calc(var(--w)*-.7) 0 0 calc(var(--w)*-.5)}
.pk .leaf{top:0;width:50%;height:100%;transform-style:preserve-3d}
.pk .leaf.a{left:0;width:50.2%;transform-origin:0 50%}
.pk .leaf.b{left:49.8%;width:50.2%;transform-origin:100% 50%}
.pk .leaf b{inset:0;-webkit-backface-visibility:hidden;backface-visibility:hidden;background:url(ui/pack_paper.webp) 0 0/200% 100% no-repeat}
.pk .leaf.b b{background-position-x:100%}
.pk .leaf b+b{transform:rotateY(180deg);background-position-x:100%;filter:brightness(.88) sepia(.12)}
.pk .leaf.b b+b{background-position-x:0}
.pk .rb{transform-style:preserve-3d;--sg:calc(var(--len)/12)}
.pk .rb u{left:0;bottom:100%;width:100%;height:var(--sg);transform-origin:50% 100%;transform-style:preserve-3d}
.pk .rb u::before{content:'';position:absolute;left:0;right:0;top:-.4px;bottom:-34%;background:var(--im) 0 calc(var(--sg)*(var(--k) - 11))/100% var(--len) no-repeat}
.pk .rb>u::before{bottom:0}
.pk .rb>u{bottom:0}
.pk .rb.d{--im:url(ui/pack_d.webp);--len:calc(var(--q)*418);left:calc(var(--q)*225);top:calc(var(--q)*423);width:calc(var(--q)*71);height:var(--len)}
.pk .rb.t{--im:url(ui/pack_t.webp);--len:calc(var(--q)*416);left:calc(var(--q)*225);top:calc(var(--q)*7);width:calc(var(--q)*71);height:var(--len);transform:rotate(180deg)}
.pk .rb.l{--im:url(ui/pack_l.webp);--len:calc(var(--q)*254);left:calc(var(--q)*96.5);top:calc(var(--q)*292.5);width:calc(var(--q)*73);height:var(--len);transform:rotate(90deg)}
.pk .rb.r{--im:url(ui/pack_r.webp);--len:calc(var(--q)*252);left:calc(var(--q)*349.5);top:calc(var(--q)*293.5);width:calc(var(--q)*73);height:var(--len);transform:rotate(-90deg)}
.pk .wax{left:calc(var(--q)*140);top:calc(var(--q)*301);width:calc(var(--q)*239);height:calc(var(--q)*243);background:url(icons/stamp.svg) center/58% no-repeat,url(ui/pack_wax.webp) center/100% 100% no-repeat;filter:drop-shadow(0 .5cqw .5cqw rgba(30,10,8,.5))}
.pkname{text-align:center;font:800 7cqw/1 var(--title);margin:0}
.pkname small{display:block;margin-top:1.4cqw;font:600 3.3cqw/1 var(--num);letter-spacing:.16em;text-transform:uppercase;color:var(--hot);text-align:center}
html.pcw .ov>.sheet:has(.camp){max-width:min(176cqw,92%)}
html.pcw .camp{display:grid;grid-template-columns:1fr 1fr;gap:1.8cqw 2.6cqw}
.card::after{background:var(--kx1) center calc(var(--u)*-.12)/calc(var(--u)*4.4) auto no-repeat,var(--kx2) center calc(100% + var(--u)*.12)/calc(var(--u)*4.4) auto no-repeat,url(ui/card_frame.webp) center/100% 100% no-repeat}
.card.t-rite::after{background:url(ui/card_frame.webp) center/100% 100% no-repeat}
.card.isalt:not(.big)::after{background:var(--kx1) center calc(var(--u)*-.12)/calc(var(--u)*4.4) auto no-repeat,var(--kx2) center calc(100% + var(--u)*.12)/calc(var(--u)*4.4) auto no-repeat,url(ui/card_edge.webp) center/100% 100% no-repeat}
.card::after{z-index:1}
.card .cost,.card .tags,.card .pw,.card .crown,.card .nm,.card .ty,.card .rt,.card .tx,.card .live{z-index:2}
.card.big::after{background:url(ui/big_frame.webp) center/100% 100% no-repeat}
.card .cost,.card .crown,.step button,.chap i{background:url(ui/ring_thin.webp) center/100% 100% no-repeat,radial-gradient(closest-side,#faf4e6 84%,transparent 87%)}
.chap i.ok{background:url(ui/dot.webp) center/100% 100% no-repeat}.chap i.now,.lvlbtn b{background:url(ui/dot_red.webp) center/100% 100% no-repeat}
.pile .back{background:var(--ks) center/64% no-repeat,url(ui/ring_thin.webp) center/100% 100% no-repeat,radial-gradient(closest-side,#faf4e6 84%,transparent 87%)}
"""


def put(text, start, end, body):
    a, b = text.index(start) + len(start), text.index(end)
    return text[:a] + "\n" + body.rstrip("\n") + "\n" + text[b:]


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(__doc__)
        sys.exit(0)
    s = PAGE.read_bytes().decode("utf-8")
    if "/* inkui:start */" not in s:
        s = s.replace("</style>", "/* inkui:start */\n/* inkui:end */\n</style>", 1)
        first = s.index('  <symbol id="i-guard"')
        last = s.index("</defs></svg>", first)
        s = s[:first] + "<!-- inkicons:start -->\n<!-- inkicons:end -->\n" + s[last:]
    s = put(s, "/* inkui:start */", "/* inkui:end */", css())
    s = put(s, "<!-- inkicons:start -->", "<!-- inkicons:end -->", icons())
    PAGE.write_bytes(s.encode("utf-8"))
    print(f"frames {len(css()) // 1024} kB, icons {len(icons()) // 1024} kB, page {len(s) // 1024} kB")
