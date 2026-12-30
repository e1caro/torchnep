"""The patterns that repeat on the cloth of the crowd: python dibujos.py <assets/ropa>     letrero.webp, a woven band of letters (none that says anything: the weavers of the north copied them without reading); rosas.webp and flores.webp, printed flowers with nothing behind them, so that the cloth under them keeps the dye of whoever wears it; also for the phone"""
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


def flor(d, x, y, r, c, g, petalos, w):
    """a flower as a block prints it: flat inks, petals with their edge darker, a heart; drawn again past the edges of the tile, so that it repeats"""
    a0 = g.random() * 6.28; claro, medio, hondo = c
    for ox in (-w, 0, w):
        for oy in (-w, 0, w):
            X, Y = x + ox, y + oy
            if not (-2 * r < X < w + 2 * r and -2 * r < Y < w + 2 * r): continue
            for n, R, q, t in ((petalos, .62, .50, hondo), (petalos, .60, .43, medio), (petalos, .36, .36, hondo), (petalos, .34, .30, claro)):
                for k in range(n): a = a0 + k * 6.2832 / n + (.5 if R < .5 else 0); u, v = X + np.cos(a) * r * R, Y + np.sin(a) * r * R; d.ellipse([u - r * q, v - r * q, u + r * q, v + r * q], fill=t)
            d.ellipse([X - r * .17, Y - r * .17, X + r * .17, Y + r * .17], fill=hondo); d.ellipse([X - r * .09, Y - r * .11, X + r * .07, Y + r * .05], fill='#e8c86a')


def hoja(d, x, y, a, l, c, w):
    e = np.array([np.cos(a), np.sin(a)]); n = np.array([-e[1], e[0]]); t = np.linspace(0, 1, 12)[:, None]; b = np.sin(t * 3.1416).clip(0) ** .8 * l * .24
    for ox in (-w, 0, w):
        for oy in (-w, 0, w): o = np.array([x + ox, y + oy]) + e * l * t; d.polygon([tuple(p) for p in np.vstack([o + n * b, (o - n * b)[::-1]])], fill=c[0]); d.line([tuple(p) for p in o], fill=c[1], width=max(2, int(l * .05)))


def ramo(tintas, hojas, r, n, petalos, semilla, w=1024):
    """flowers thrown over the tile, never one on another: big ones first, small ones where there is room"""
    g = np.random.default_rng(semilla); im = Image.new('RGBA', (w, w), tuple(int(tintas[0][1][i:i + 2], 16) for i in (1, 3, 5)) + (0,)); d = ImageDraw.Draw(im); L = []; lejos = lambda a: abs((a + w / 2) % w - w / 2)
    for k, q in enumerate(np.linspace(1., .42, n)):
        for _ in range(400):
            x, y = g.random(2) * w; R = r * q * w
            if all(np.hypot(lejos(x - a), lejos(y - b)) > (R + c) * 1.28 for a, b, c, _ in L): L.append((x, y, R, k)); break
    for x, y, R, k in L:
        for h in range(3 if R > r * w * .6 else 2): a = g.random() * 6.28; hoja(d, x + np.cos(a) * R * .75, y + np.sin(a) * R * .75, a, R * (1.05 + .3 * g.random()), hojas[k % len(hojas)], w)
    for x, y, R, k in L: flor(d, x, y, R, tintas[k % len(tintas)], g, petalos, w)
    a = np.asarray(im, float).copy(); a[..., :3] *= 1 + .05 * g.standard_normal((w, w, 1)); return Image.fromarray(a.clip(0, 255).astype(np.uint8))


rosas = lambda: ramo([('#d8606a', '#b8323c', '#7c1a28'), ('#e0a48c', '#c26a58', '#8a3a34'), ('#eec46a', '#c8922e', '#8a5a1c')], [('#5c6a3a', '#3c4826'), ('#46583a', '#2c3a24')], .105, 17, 7, 4)
flores = lambda: ramo([('#a8c0d8', '#5a7fa8', '#2f4a70'), ('#e8b0a8', '#c8605c', '#8c2f34'), ('#ecd08a', '#cc9a3a', '#8a621e')], [('#6a8058', '#4a5c3c')], .060, 34, 5, 9)


if __name__ == '__main__':
    o = sys.argv[1]
    for n, f, t in (('letrero', letrero, (512, 128)), ('rosas', rosas, (512, 512)), ('flores', flores, (512, 512))): im = f(); im.resize(t, Image.LANCZOS).save(f'{o}/{n}.webp', quality=84, method=6); im.resize((t[0] // 2, t[1] // 2), Image.LANCZOS).save(f'{o}/movil/{n}.webp', quality=80, method=6)
