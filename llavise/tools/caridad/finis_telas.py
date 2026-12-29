# The cloths of finis.py: the brocade of the chasuble, the cape of Calatrava and the light round the hand.   python finis_telas.py <out folder>
import sys, math
import numpy as np
from PIL import Image as PI_, ImageDraw
OUT = sys.argv[1]


def brocade(path, w, h, base, fig, band):
    im = PI_.new('RGB', (w, h), base); d = ImageDraw.Draw(im)
    for j in range(-1, h // 90 + 1):                                            # pomegranates in rows, each half a step aside
        for i in range(-1, w // 110 + 2):
            x, y = i * 110 + (j % 2) * 55, j * 90 + 45
            for k in range(3):
                q = 40 - k * 13; d.ellipse([x - q * .62, y - q, x + q * .62, y + q], outline=fig, width=4)
            for s in (-1, 1):
                d.arc([x + s * 10 - 40, y - 5, x + s * 10 + 40, y + 78], 200 if s < 0 else 280, 260 if s < 0 else 340, fill=fig, width=5)
            d.line([x, y + 40, x, y + 90], fill=fig, width=5)
    c, bw = band; d.rectangle([w / 2 - bw, 0, w / 2 + bw, h], fill=c)
    for y in range(30, h, 120):
        d.ellipse([w / 2 - bw * .62, y, w / 2 + bw * .62, y + 90], outline=(222, 176, 84), width=7); d.ellipse([w / 2 - bw * .3, y + 26, w / 2 + bw * .3, y + 64], fill=(200, 150, 70))
    for s in (-1, 1):
        d.line([w / 2 + s * bw, 0, w / 2 + s * bw, h], fill=(230, 186, 90), width=9)
    im.save(path); return path


def cape(path):                                                                 # the white cape of Calatrava with its red cross, four lilies head to foot
    im = PI_.new('RGB', (1000, 1000), (214, 204, 182)); d = ImageDraw.Draw(im); x, y, ink_ = 690, 250, (150, 18, 16)
    for a in range(4):
        c, n = round(math.cos(a * math.pi / 2)), round(math.sin(a * math.pi / 2)); T = lambda p, q: (x + p * c - q * n, y + p * n + q * c)
        d.polygon([T(-13, 0), T(-10, -70), T(10, -70), T(13, 0)], fill=ink_); d.polygon([T(-10, -62), T(-24, -88), T(0, -124), T(24, -88), T(10, -62)], fill=ink_)
        for q in (-1, 1):
            e = T(q * 34, -108); d.line([T(q * 6, -58), T(q * 34, -70), T(q * 46, -96), e], fill=ink_, width=15, joint='curve'); d.ellipse([e[0] - 11, e[1] - 11, e[0] + 11, e[1] + 11], fill=ink_)
    im.save(path); return path


brocade(OUT + '/casulla.png', 1100, 1100, (150, 84, 26), (206, 140, 52), ((92, 20, 14), 105))
cape(OUT + '/capa.png')
y, x = np.mgrid[-1:1:256j, -1:1:256j]; r = np.hypot(x * 1.05, y); k = np.clip(1 - r, 0, 1) ** 2.2 * (1 + .25 * np.sin(np.arctan2(y, x) * 11 + 1) * np.clip(r * 2, 0, 1))
PI_.fromarray((np.clip(np.stack([k ** .55, k ** .95 * .80, k ** 1.7 * .50], -1), 0, 1) * 255).astype(np.uint8)).save(OUT + '/gloria.png')
