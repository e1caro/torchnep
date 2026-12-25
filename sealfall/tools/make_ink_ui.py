"""Draw the small signs of Sealfall with a brush and write them into index.html as SVG symbols.

usage: python make_ink_ui.py            rewrites the part between inkicons:start and inkicons:end in ../index.html
       python make_ink_ui.py --help     prints this text

Every shape comes from a fixed random seed, so a new run gives the same drawing. New signs go at the end of the list: the ones before them keep their shape.
The painted parts (strokes, paper, wax, blots) are drawn by ink_parts.py.
"""
import math, random, sys
from pathlib import Path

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


def icons():
    """the small signs, drawn with a brush on a 24 x 24 field; `currentColor` so every place keeps its own colour"""
    r = random.Random(11)
    S = lambda pts, w=2.8, t=(.5, .25): f'<path d="{pen(curve(pts), w, r, .12, t, 1)}"/>'
    L = lambda pts, w=2.8, t=(.5, .25): f'<path d="{pen(pts, w, r, .12, t, 1)}"/>'
    F = lambda pts: f'<path d="{fmt(curve(pts + [pts[0]], 6))}"/>'
    P = lambda pts: f'<path d="{fmt([(x + r.uniform(-.2, .2), y + r.uniform(-.2, .2)) for x, y in along(pts + [pts[0]], 2)])}"/>'
    circle = lambda x, y, R, w, a=0, sweep=385: f'<path d="{pen([(x + R * math.cos(math.radians(a + i * sweep / 40)), y + R * math.sin(math.radians(a + i * sweep / 40))) for i in range(41)], w, r, .1, (.5, .2), 99)}"/>'
    tower = [(4.2, 2.4), (7.6, 2.3), (7.700, 4.8), (10.1, 4.7), (10.2, 2.3), (13.8, 2.2), (13.9, 4.700), (16.3, 4.8), (16.4, 2.3), (19.9, 2.4), (19.7, 8.700), (17.700, 10.4), (17.9, 17.9), (20.2, 22.1), (4, 22.2), (6.2, 18), (6.4, 10.5), (4.4, 8.8)]
    plate = [(8.7, 1.9), (9.3, 3.700), (10.5, 4.8), (12, 5.200), (13.6, 4.8), (14.8, 3.6), (15.4, 1.8), (18.3, 2.5), (21.2, 4.3), (20.6, 6.3), (20.3, 8.4), (20.6, 10.6), (21.3, 12.4), (20.3, 14.6), (18.9, 16.4), (18.5, 17.700), (19.3, 19.6), (20.2, 21.4), (16.2, 22.6), (12, 23), (7.8, 22.6), (3.9, 21.5), (4.8, 19.6), (5.6, 17.8), (5.2, 16.4), (3.8, 14.7), (2.8, 12.5), (3.5, 10.600), (3.8, 8.4), (3.5, 6.4), (2.9, 4.4), (5.8, 2.600)]
    shield = [(12, 1.6), (20.2, 4.6), (19.8, 12), (17, 18), (12, 22.6), (7, 18), (4.2, 12), (3.800, 4.6)]
    shield = along(shield + [shield[0]], 2)
    d = {
        "guard": f'<path fill-rule="evenodd" d="{fmt(tower)}{fmt([(10, 22), (10, 16.8), (10.700, 15.300), (12, 14.7), (13.4, 15.2), (14.1, 16.700), (14.2, 22)])}"/>',
        "armor": f'<path fill-rule="evenodd" d="{fmt(plate)}{fmt([(11.2, 7.3), (12.9, 7.2), (12.700, 15.8), (11.4, 15.700)])}{fmt([(6.3, 17), (9, 17.8), (12, 18.1), (15.1, 17.8), (17.8, 16.900), (18, 18.4), (15.2, 19.4), (12, 19.700), (8.9, 19.4), (6.1, 18.5)])}"/>',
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
        "gear": L([(3, 6), (21, 5.7)], 2.2) + F([(8.6, 2.6), (11.6, 5.8), (8.4, 9.2), (5.4, 6)]) + L([(3.2, 12.2), (20.800, 12)], 2.2) + F([(15.6, 8.700), (18.700, 12), (15.4, 15.4), (12.4, 12.2)]) + L([(3, 18.4), (21, 18)], 2.2) + F([(9.6, 14.8), (12.600, 18.2), (9.4, 21.6), (6.4, 18.2)]),
        "back": L([(16, 3.4), (7.2, 12), (15.6, 20.800)], 3.4, (.35, .3)),
        "find": circle(10, 10, 6.6, 2.5, 60, 385) + L([(14.8, 14.8), (21.4, 21.6)], 3.6, (.5, .5)),
        "close": L([(4.4, 4.8), (19.800, 19.4)], 3.2) + L([(19.4, 4.4), (4.8, 19.800)], 3),
        "sword": P([(21.8, 1.8), (21.2, 5.8), (11, 16.2), (7.8, 13), (17.800, 2.6)]) + L([(4.4, 12.2), (11.800, 19.4)], 2.4, (.6, .6)) + L([(7.2, 16.8), (2.6, 21.4)], 3, (.7, .7)),
        "cover": f'<path fill-rule="evenodd" d="{fmt(shield)}{fmt([(12, 4.2), (17.700, 6.2), (17.4, 11.8), (15.2, 16.4), (12, 19.4)])}"/>',
        "hour": L([(4.6, 2.8), (19.4, 2.600)], 2.6, (.7, .7)) + L([(4.6, 21.3), (19.4, 21.2)], 2.6, (.7, .7)) + P([(6.4, 4), (17.6, 4), (16.800, 8.4), (13, 12), (16.8, 15.6), (17.6, 20), (6.4, 20), (7.2, 15.6), (11, 12), (7.2, 8.4)]),
        "check": S([(3.4, 12.8), (9, 19.4), (21, 4.4)], 3.6, (.4, .3)),
        "crest": F([(1.6, 20.6), (3.6, 12.4), (8.2, 5.6), (14.6, 3), (20.4, 5.2), (22.6, 10.4), (20.6, 13.6), (17.4, 13), (18.8, 10.4), (17, 8), (13.6, 8.4), (11.4, 12), (12.6, 16.8), (16.8, 19.4), (22.2, 20.6)]),
        "brave": L([(5, 1.8), (5.4, 22.4)], 2.4, (.7, .5)) + P([(6.6, 3), (21.6, 4.2), (17.4, 8.6), (21, 13.4), (6.8, 13.8)]),
    }
    return "\n".join(f'  <symbol id="i-{k}" viewBox="0 0 24 24"><g fill="currentColor">{v}</g></symbol>' for k, v in d.items())


def put(text, start, end, body):
    a, b = text.index(start) + len(start), text.index(end)
    return text[:a] + "\n" + body.rstrip("\n") + "\n" + text[b:]


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(__doc__)
        sys.exit(0)
    s = PAGE.read_bytes().decode("utf-8")
    s = put(s, "<!-- inkicons:start -->", "<!-- inkicons:end -->", icons())
    PAGE.write_bytes(s.encode("utf-8"))
    print(f"icons {len(icons()) // 1024} kB, page {len(s) // 1024} kB")
