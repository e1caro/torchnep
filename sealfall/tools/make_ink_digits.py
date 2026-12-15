"""Draw the numbers of Sealfall as ink: every digit written with a broad pen nib held at one angle (thick down strokes,
hairline up strokes, angled cuts where the pen lifts, small balls of ink on some ends), built into a small font,
fonts/SealfallInk.woff2, with only 0-9 + - × /.
Letters are not in it, so the page falls back to the text font for them.

usage: python make_ink_digits.py                 writes ../fonts/SealfallInk.woff2
       python make_ink_digits.py --look FILE     also draws all the signs into the picture FILE
       python make_ink_digits.py --help          prints this text

Every stroke comes from a fixed random seed, so a new run gives the same font. Change the strokes here, never the font.
"""
import math
import random
import sys
from pathlib import Path

from make_ink_ui import along, curve, noise

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "fonts" / "SealfallInk.woff2"
EM, CAP, SLANT, K = 1000, 700, .13, 7.0
NIB, W, HAIR = math.radians(35), 14.5, 2.4

GLYPHS = {
    "zero": ("0", 56, [[(31, 2), (15, 10), (6, 40), (9, 75), (22, 97), (38, 96), (49, 70), (50, 32), (42, 8), (30, 2), (22, 5)]], []),
    "one": ("1", 42, [[(11, 23), (22, 13), (33, 2)], [(33, 2), (31, 50), (29, 94), (33, 98.5), (40, 97)]], []),
    "two": ("2", 56, [[(13, 30), (8, 22), (14, 8), (30, 1.5), (45, 8), (47, 26), (38, 46), (20, 70), (6, 96)], [(6, 96), (22, 91), (38, 95), (54, 91)]], []),
    "three": ("3", 54, [[(13, 19), (9, 12), (24, 3), (40, 5), (46, 20), (38, 36), (22, 45)], [(22, 45), (37, 47), (48, 61), (48, 81), (36, 95), (18, 97), (6, 87), (9, 80)]], []),
    "four": ("4", 56, [[(37, 2), (20, 36), (4, 66), (30, 65.5), (56, 64)], [(42, 33), (41, 66), (39.5, 98)]], []),
    "five": ("5", 54, [[(51, 3.5), (34, 4.5), (18, 5)], [(18, 5), (15, 25), (12, 44)], [(12, 44), (28, 36), (45, 44), (51, 64), (45, 86), (29, 97), (13, 95), (6, 86), (9, 79)]], []),
    "six": ("6", 55, [[(43, 15), (47, 8), (34, 2), (17, 10), (7, 40), (8, 74), (20, 95), (37, 96), (49, 80), (48, 60), (36, 49), (20, 51), (9, 64)]], []),
    "seven": ("7", 53, [[(6, 9), (22, 3), (52, 4)], [(52, 4), (36, 46), (23, 98)]], []),
    "eight": ("8", 55, [[(28, 46), (13, 31), (14, 11), (30, 3), (44, 12), (42, 31), (28, 46)], [(28, 46), (46, 62), (48, 85), (32, 97), (12, 92), (8, 72), (28, 46)]], []),
    "nine": ("9", 55, [[(47, 34), (36, 48), (18, 48), (7, 32), (11, 11), (27, 3), (44, 10), (49, 34), (44, 64), (32, 88), (12, 97), (8, 90)]], []),
    "plus": ("+", 50, [[(6, 58), (27, 57), (47, 56)], [(26, 36), (26.5, 58), (27, 80)]], []),
    "hyphen": ("-", 44, [[(6, 57), (22, 56), (38, 55.5)]], []),
    "minus": ("\u2212", 50, [[(6, 57), (27, 56), (47, 55.5)]], []),
    "multiply": ("\u00d7", 50, [[(10, 39), (27, 57), (44, 76)], [(44, 39), (27, 57.5), (10, 76)]], []),
    "slash": ("/", 44, [[(40, 2), (24, 50), (7, 98)]], []),
}


def sweep(pts, rng, w=None, hair=None, step=.8):
    """the shape a flat nib leaves along the line: cut where the line runs along the nib, plus a hairline under it all"""
    w, hair = w or W, hair or HAIR
    p = along(curve([(x + rng.uniform(-.25, .25), y + rng.uniform(-.25, .25)) for x, y in pts], 12), step)
    u = (w / 2 * math.cos(NIB), -w / 2 * math.sin(NIB))
    cross = lambda i: (p[min(i + 1, len(p) - 1)][0] - p[max(i - 1, 0)][0]) * u[1] - (p[min(i + 1, len(p) - 1)][1] - p[max(i - 1, 0)][1]) * u[0]
    out, part = [], [0]
    for i in range(1, len(p)):
        if cross(i) * cross(i - 1) < 0:
            part.append(i)
    part.append(len(p) - 1)
    for a, b in zip(part, part[1:]):
        seg = p[a:b + 1]
        if len(seg) > 1:
            out.append([(x + u[0], y + u[1]) for x, y in seg] + [(x - u[0], y - u[1]) for x, y in seg[::-1]])
    left, right = [], []
    trim = max(1, int(hair / step))
    for i, (x, y) in enumerate(p[trim:len(p) - trim], trim):
        x0, y0 = p[max(0, i - 1)]
        x1, y1 = p[min(len(p) - 1, i + 1)]
        d = math.hypot(x1 - x0, y1 - y0) or 1
        left.append((x - (y1 - y0) / d * hair / 2, y + (x1 - x0) / d * hair / 2))
        right.append((x + (y1 - y0) / d * hair / 2, y - (x1 - x0) / d * hair / 2))
    out.append(left + right[::-1])
    return out


def ball(x, y, r):
    return [(x + r * math.cos(k / 20 * math.tau), y + r * math.sin(k / 20 * math.tau)) for k in range(20)]


def area(poly):
    return sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1])) / 2


def outlines(name, strokes, seed, balls=()):
    """the strokes of one glyph in font units, all wound the same way so overlapping strokes add up"""
    rng = random.Random(seed)
    shapes = [q for s in strokes for q in sweep(s, rng)] + [ball(*b) for b in balls]
    out = []
    for s in shapes:
        poly = [(round(x * K + 40 + (CAP - y * K) * SLANT), round(CAP - y * K)) for x, y in s]
        poly = [q for i, q in enumerate(poly) if q != poly[i - 1]]
        if len(poly) < 3 or abs(area(poly)) < 4:
            continue
        if area(poly) > 0:
            poly = poly[::-1]
        out.append(poly)
    return out


def build():
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    order = [".notdef", "space"] + list(GLYPHS)
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({0x20: "space", **{ord(c): g for g, (c, _, _, _) in GLYPHS.items()}})
    glyphs, metrics = {}, {}
    pen = TTGlyphPen(None)
    pen.moveTo((60, 0)); pen.lineTo((60, CAP)); pen.lineTo((400, CAP)); pen.lineTo((400, 0)); pen.closePath()
    glyphs[".notdef"], metrics[".notdef"] = pen.glyph(), (460, 60)
    glyphs["space"], metrics["space"] = TTGlyphPen(None).glyph(), (260, 0)
    for i, (g, (_, w, strokes, balls)) in enumerate(GLYPHS.items()):
        pen = TTGlyphPen(None)
        polys = outlines(g, strokes, 900 + i, balls)
        for poly in polys:
            pen.moveTo(poly[0])
            for q in poly[1:]:
                pen.lineTo(q)
            pen.closePath()
        glyphs[g] = pen.glyph()
        metrics[g] = (round(w * K + 90), min(x for q in polys for x, _ in q))
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-250)
    fb.setupNameTable({"familyName": "Sealfall Ink", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=950, usWinDescent=280, sCapHeight=CAP, sxHeight=500)
    fb.setupPost()
    fb.font.flavor = "woff2"
    fb.save(str(OUT))
    return OUT.stat().st_size


def preview(path):
    """the built font itself, drawn by FreeType as a browser would, big and at card size"""
    import io
    from fontTools.ttLib import TTFont
    from PIL import Image, ImageDraw, ImageFont
    f = TTFont(str(OUT))
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    img = Image.new("RGB", (1400, 330), (248, 241, 224))
    d = ImageDraw.Draw(img)
    d.text((20, 10), "0123456789+-\u2212\u00d7/", font=ImageFont.truetype(io.BytesIO(buf.getvalue()), 200), fill=(36, 27, 21))
    d.text((20, 250), "10  4  +2  \u00d73  7/9  2", font=ImageFont.truetype(io.BytesIO(buf.getvalue()), 44), fill=(36, 27, 21))
    d.text((620, 262), "10  4  +2  \u00d73  7/9  2", font=ImageFont.truetype(io.BytesIO(buf.getvalue()), 22), fill=(36, 27, 21))
    img.save(path)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] != "--look" or len(sys.argv) == 2:
        print(__doc__)
        sys.exit(0)
    print(f"{OUT.name} {build() // 1024 + 1} kB")
    if len(sys.argv) > 2:
        preview(sys.argv[2])
