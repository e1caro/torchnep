"""Draws the Inkline icons: a blue broad-nib flourish on white, made with the same swept-nib model as the app."""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "icons")
BLUE = (0, 102, 204, 255)


def icon(size, pad=0.0):
    k = 4  # supersample
    n = size * k
    im = Image.new("RGBA", (n, n), (255, 255, 255, 255))
    d = ImageDraw.Draw(im)
    s = n * (1 - 2 * pad)
    o = n * pad
    # baseline guide
    y_base = o + s * 0.80
    d.line([(o + s * 0.14, y_base), (o + s * 0.86, y_base)], fill=(0, 102, 204, 70), width=max(1, int(s * 0.012)))
    # an "l"-like loop stroke written with a 40 degree broad nib
    pts = []
    for i in range(400):
        u = i / 399
        x = o + s * (0.18 + 0.64 * u)
        y = o + s * (0.50 - 0.20 * math.sin(u * math.pi * 2))
        pts.append((x, y))
    a = math.radians(40)
    w = s * 0.13
    ux, uy = math.cos(a) * w / 2, -math.sin(a) * w / 2
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d.polygon([(x0 - ux, y0 - uy), (x0 + ux, y0 + uy), (x1 + ux, y1 + uy), (x1 - ux, y1 - uy)], fill=BLUE)
    for x, y in pts:
        r = s * 0.006
        d.ellipse([x - r, y - r, x + r, y + r], fill=BLUE)
    return im.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    icon(512).save(OUT / "icon-512.png")
    icon(192).save(OUT / "icon-192.png")
    icon(512, pad=0.1).save(OUT / "icon-maskable-512.png")
    icon(180).convert("RGB").save(OUT / "apple-touch-icon.png")
    icon(64).save(OUT / "favicon.png")
    print("icons written to", OUT)
