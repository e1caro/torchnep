# What is painted flat in retablo.py: the crimson hanging behind it and the Calvary at the back of the Burial.   python retablo_telas.py <out folder>
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G
O = sys.argv[1]; rng = np.random.default_rng(5)
n = lambda h, w, s: (lambda a: (a - a.min()) / (a.max() - a.min()))(sum(G(rng.random((h, w)), s / 2 ** k, mode='wrap') * (s / 2 ** k) for k in range(4)))
# the hanging: a damask of big pomegranates, tone on tone, with folds
W, H = 1056, 1356; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
for j in range(-1, 9):
    for i in range(-1, 7):
        x, y = i * 176 + (j % 2) * 88, j * 160
        for k, q in enumerate((74, 54, 32, 14)): d.ellipse([x - q * .7, y - q, x + q * .7, y + q], fill=(150, 40, 190, 60)[k])
        for s in (-1, 1): d.arc([x + s * 44 - 60, y + 10, x + s * 44 + 60, y + 170], 180 if s > 0 else 270, 270 if s > 0 else 360, fill=150, width=11)
m = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), float) / 255; yy, xx = np.mgrid[0:H, 0:W]
f = .72 + .28 * np.sin(xx / W * 2 * math.pi * 11 + 1.2 * np.sin(yy / H * 3)); c = np.array([.085, .012, .011]) * (1 - m[..., None] * .35) + np.array([.20, .10, .03]) * (m[..., None] * .55)
Image.fromarray((np.clip(c * f[..., None], 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(O + '/pano.png')
# the Calvary: a torn evening sky, the hill with three crosses, the city far below
W, H = 900, 1190; yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1); q = n(H, W, 90); q2 = n(H, W, 26)
t = np.clip(yy * 1.25, 0, 1)[..., None]; sky = (1 - t) * np.array([.045, .060, .105]) + t * np.array([.62, .33, .13]); k = np.clip((q * .7 + q2 * .3 - .42) * 3.4, 0, 1)[..., None]
sky = sky * (1 - k * .8) + k * .8 * np.array([.16, .13, .13]) * (.6 + 1.2 * q2[..., None]); sky += np.exp(-((xx - .5) ** 2 / .02 + (yy - .55) ** 2 / .02))[..., None] * np.array([.55, .34, .14]) * .7
im = Image.fromarray((np.clip(sky, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
for i in range(46): x = rng.uniform(0, W * .42) if i % 2 else rng.uniform(W * .66, W); h = rng.uniform(14, 58); d.rectangle([x, 760 - h, x + rng.uniform(10, 34), 800], fill=(96, 70, 52)); i % 5 or d.polygon([(x, 760 - h), (x + 9, 720 - h), (x + 18, 760 - h)], fill=(84, 60, 48))
d.polygon([(0, 800), (180, 770), (330, 690), (450, 640), (590, 684), (720, 760), (W, 790), (W, H), (0, H)], fill=(58, 40, 26)); d.polygon([(0, 900), (260, 840), (520, 800), (W, 880), (W, H), (0, H)], fill=(38, 26, 18))
def cross(x, y, h, c, ti=0):
    w = h * .045; a = lambda u, v: (x + u + v * ti, y - v); d.polygon([a(-w, 0), a(w, 0), a(w, h), a(-w, h)], fill=c); d.polygon([a(-h * .27, h * .74), a(h * .27, h * .74), a(h * .27, h * .74 + 2 * w), a(-h * .27, h * .74 + 2 * w)], fill=c)
cross(450, 652, 420, (46, 28, 16)); cross(268, 730, 330, (40, 26, 18), -.05); cross(634, 716, 330, (40, 26, 18), .05)
d.line([(330, 330), (380, 366), (450, 300), (520, 366), (572, 330), (566, 560), (548, 420), (520, 392), (450, 344), (380, 392), (352, 420), (336, 540)], fill=(214, 200, 170), width=15, joint='curve')         # the empty sheet over the arms
d.line([(400, 1180), (430, 660)], fill=(90, 60, 32), width=7); d.line([(470, 1180), (462, 660)], fill=(90, 60, 32), width=7)
for i in range(13): y = 1170 - i * 40; d.line([(400 + (1180 - y) * .058, y), (470 - (1180 - y) * .015, y)], fill=(90, 60, 32), width=6)
im.filter(ImageFilter.GaussianBlur(1.6)).save(O + '/calvario.png')
