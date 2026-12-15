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


def frame(w, h, seed, line=2.6, pad=6, over=4, fill=None, second=True, colour=INK):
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
        body += f"<path d='{pen(s, line, r)}' fill='{colour}'/>"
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


def seal_mark():
    """the broken seal of the game, cut with a brush: two halves of two rings and a spark"""
    r = random.Random(5)
    body = ""
    for side, colour in ((0, "#c23b22"), (1, "#8f2417")):
        dx, dy = (-3, -2) if side == 0 else (3, 5)
        a0 = math.radians(120 if side == 0 else -60)
        for R, w in ((33, 11.5), (18.5, 6.5)):
            p = [(50 + dx + R * math.cos(a0 + math.radians(6 + i * 168 / 40)), 50 + dy + R * math.sin(a0 + math.radians(6 + i * 168 / 40))) for i in range(41)]
            body += f"<path d='{pen(p, w, r, .5, (.75, .45), 99)}' fill='{colour}'/>"
            body += f"<path d='{pen([(50 + dx + (x - 50 - dx) * (1 + w / 2 / R), 50 + dy + (y - 50 - dy) * (1 + w / 2 / R)) for x, y in p], 1.1, r, .5, (.3, .1), 99)}' fill='{INK}'/>"
    star = [(50 + (15 if i % 2 == 0 else 3.6) * (1.25 if i in (0, 4) else 1) * math.sin(i * math.pi / 4), 51.5 - (15 if i % 2 == 0 else 3.6) * (1.25 if i in (0, 4) else 1) * math.cos(i * math.pi / 4)) for i in range(8)]
    body += f"<path d='{fmt(star)}' fill='#d9a12c' stroke='{INK}' stroke-width='1.3' stroke-linejoin='round'/>"
    return uri(100, 100, body)


def mark_file():
    """the same sign as a file for the start screen, the booster and the card back"""
    from urllib.parse import unquote
    return unquote(seal_mark()[len('url("data:image/svg+xml,'):-2]).replace(" preserveAspectRatio='none'", "")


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
        "kc": frame(160, 60, 6, 2.2, 5, 3, PAPER, False),
        "kp": frame(220, 120, 9, 2.2, 6, 4, "#fbf4e2", True),
        "ko": ring(96, 2),
        "kn": ring(64, 7, CREAM, False, INK, 3),
        "kr": blot(64, 4, RED, "#6f1d10"),
        "kk": blot(64, 9, "#2a2019", "#120c09"),
        "ku": rule(160, 3),
        "kt": tear(5),
        "ks": seal_mark(),
    }
    out = ":root{" + ";".join(f"--{k}:{x}" for k, x in v.items()) + "}\n"
    out += RULES.strip() + "\n"
    return out


RULES = """
.btn{clip-path:none;background:none;border-radius:0;box-shadow:none;color:#fff6e4;text-shadow:0 0 .5cqw rgba(80,18,8,.8);transition:scale .16s cubic-bezier(.3,1.5,.5,1),rotate .16s ease-out}
.btn::before{inset:-.5cqw -.7cqw;clip-path:none;background:none;border-style:solid;border-color:transparent;border-width:2.4cqw 7cqw 2.4cqw 3cqw;border-image:var(--kb) 20 60 20 26 fill/2.4cqw 7cqw 2.4cqw 3cqw stretch}
.btn:nth-of-type(even)::before{border-image-source:var(--kb2)}
.btn::after{display:none}
.btn.ghost{background:none;color:var(--ink);text-shadow:none}
.btn.ghost::before{background:none;border-width:2.6cqw 3.4cqw;border-image:var(--kg) 22 28 fill/2.6cqw 3.4cqw stretch}
.btn.ghost:nth-of-type(even)::before{border-image-source:var(--kg2)}
.btn:active{scale:.96;rotate:-.4deg;filter:none}
.btn:not(.ghost):active::before{filter:brightness(.82)}
.btn.ghost:active::before{filter:brightness(.93)}
.sheet>.btn.ghost{background:none;box-shadow:none}
.iconbtn{clip-path:none;background:none;width:10.4cqw;height:10.4cqw;min-width:0;padding:0;transition:scale .16s cubic-bezier(.3,1.5,.5,1),rotate .3s cubic-bezier(.3,1.2,.4,1)}
.iconbtn::before{clip-path:none;inset:0;background:var(--ko) center/100% 100% no-repeat}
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
html.pcw .ov>.sheet:has(.camp){max-width:min(176cqw,92%)}
html.pcw .camp{display:grid;grid-template-columns:1fr 1fr;gap:1.8cqw 2.6cqw}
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
    (PAGE.parent / "icons" / "mark.svg").write_text(mark_file(), encoding="utf-8")
    print(f"frames {len(css()) // 1024} kB, icons {len(icons()) // 1024} kB, page {len(s) // 1024} kB")
