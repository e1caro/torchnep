"""The patterns that repeat on the cloth of the crowd: python dibujos.py <assets/ropa>     letrero.webp, a woven band of letters (none that says anything: the weavers of the north copied them without reading); also for the phone"""
import sys, numpy as np
from PIL import Image, ImageDraw


def letrero(w=1200, h=300, s=5):
    """tall strokes with their tips cut askew, joined along the foot, some that turn back; a line and a row of beads above and below"""
    r = np.random.default_rng(11); im = Image.new('RGB', (w, h), '#eadba8'); d = ImageDraw.Draw(im); az = '#26306e'; oro = '#8a5a26'; b = h * .22; t = h * .058
    for y in (.045, .955): d.rectangle([0, h * y - h * .018, w, h * y + h * .018], fill=az)
    for y in (.105, .895):
        for i in range(60): x = (i + .5) * w / 60; d.ellipse([x - h * .017, h * y - h * .017, x + h * .017, h * y + h * .017], fill=oro)
    pie = h * .74; x = w * .010; n = 0
    while x < w * .965:
        k = [.30, .52, .42, .54, .24, .54, .46, .20][n % 8]; top = pie - h * k; d.polygon([(x, pie), (x, top + t * .6), (x + t, top - t * .4), (x + t, pie)], fill=az); q = r.random()
        if k > .5 and q < .75: d.polygon([(x, top + t * .6), (x + t * 2.6, top - t * .9), (x + t * 2.6, top + t * .3), (x + t, top + t * 1.2)], fill=az)
        if k < .35: d.rectangle([x, top, x + t * 2.6, top + t * .9], fill=az); d.rectangle([x + t * 1.8, top, x + t * 2.6, pie], fill=az)
        if q > .55: d.polygon([(x + t * .2, pie), (x + t * 1.1, pie), (x - t * .8, pie + h * .11), (x - t * 1.9, pie + h * .11)], fill=az)
        if n % 5 == 2: c = (x + t * 2.4, pie - h * .40); d.polygon([(c[0], c[1] - t * .8), (c[0] + t * .8, c[1]), (c[0], c[1] + t * .8), (c[0] - t * .8, c[1])], fill=oro)
        x += t * [2.5, 2.2, 2.9, 2.2, 3.6, 2.3, 2.6, 3.7][n % 8]; n += 1
    d.rectangle([w * .010, pie - t * .45, w * .985, pie + t * .45], fill=az); a = np.asarray(im, float); hilo = 1 + .05 * np.sin(np.arange(h) * 2 * np.pi / 5)[:, None, None] + .05 * r.standard_normal((h, w, 1)); return Image.fromarray((a * hilo).clip(0, 255).astype(np.uint8))


if __name__ == '__main__':
    o = sys.argv[1]
    for n, f, t in (('letrero', letrero, (512, 128)),): im = f(); im.resize(t, Image.LANCZOS).save(f'{o}/{n}.webp', quality=84, method=6); im.resize((t[0] // 2, t[1] // 2), Image.LANCZOS).save(f'{o}/movil/{n}.webp', quality=80, method=6)
