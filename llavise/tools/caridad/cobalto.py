# Fires the clay scenes of azulejos.py as painted tiles: cobalt washes and a brush line on white tin glaze, a border of leaves, and the joints between tiles of 13.6 cm.
#   python cobalto.py <folder with the scenes>
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates, median_filter, zoom
I = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'caridad')
SIZE = {'caridad': (2.26, 3.66), 'fe': (1.51, 2.76), 'esperanza': (1.51, 2.76), 'sanjorge': (1.9, 3.0), 'santiago': (1.9, 3.0), **{k: (1.86, 2.66) for k in ('jose', 'moises', 'jonas', 'abraham', 'sanson', 'david')}}
RAMP = np.array([[14, 24, 78], [26, 48, 128], [58, 92, 172], [128, 160, 208], [196, 210, 224], [226, 230, 224]]) / 255.
noise = lambda h, w, s, r: (lambda a: (a - a.mean()) / a.std())(G(r.random((h, w)), s))


def border(w, h, b):
    """A band of white leaves on blue, thinner lines of yellow inside and out. Returns the ink (0 white .. 1 darkest) and where the yellow goes."""
    k = 3; im, ye = Image.new('L', (w * k, h * k), 0), Image.new('L', (w * k, h * k), 0); d, y = ImageDraw.Draw(im), ImageDraw.Draw(ye); W, H, B = w * k, h * k, b * k
    d.rectangle([0, 0, W, H], fill=190); d.rectangle([B, B, W - B, H - B], fill=0)
    def run(L, put):
        n = max(2, round(L / (B * 1.5))); s = L / n
        for i in range(n):
            c = (i + .5) * s; q = 1 if i % 2 else -1; pts = [put(c + t * s / 2, B / 2 + q * math.sin((t + 1) * math.pi / 2) * B * .20 - q * B * .10) for t in np.linspace(-1, 1, 14)]; d.line(pts, fill=20, width=int(B * .07))
            for t, e in ((-.45, 1), (.1, -1), (.5, 1)):
                x, z = c + t * s / 2, B / 2 + q * e * B * .20; r = B * .15; p = [put(x + math.cos(a) * r * 1.35, z + math.sin(a) * r * .75) for a in np.linspace(0, 6.28, 14)]; d.polygon(p, fill=26); d.line([put(x - r, z), put(x + r, z)], fill=150, width=max(1, int(B * .025)))
            p = [put(c + math.cos(a) * B * .10, B / 2 - q * B * .22 + math.sin(a) * B * .10) for a in np.linspace(0, 6.28, 12)]; y.polygon(p, fill=255); d.polygon(p, fill=0)
    run(W, lambda a, c: (a, c)); run(W, lambda a, c: (a, H - c)); run(H - 2 * B, lambda a, c: (c, a + B)); run(H - 2 * B, lambda a, c: (W - c, a + B))
    for q in (int(B * .05), int(B * .96)): y.rectangle([q, q, W - q, H - q], outline=255, width=int(B * .07)); d.rectangle([q, q, W - q, H - q], outline=0, width=int(B * .07))
    f = lambda m: np.asarray(m.resize((w, h), Image.LANCZOS), float) / 255
    return f(im), f(ye)


for s, (n, (wm, hm)) in enumerate(SIZE.items()):
    f = f'{I}/{n}.png'
    if not os.path.exists(f): continue
    r = np.random.default_rng(s + 1); px = 232; w, h = round(wm * px), round(hm * px); im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS); L = np.asarray(im, float) @ [.3, .59, .11] / 255
    wob = [noise(h, w, 9, r) * 1.1, noise(h, w, 9, r) * 1.1]; yy, xx = np.mgrid[0:h, 0:w]; L = map_coordinates(L, [yy + wob[0], xx + wob[1]], order=1, mode='nearest')          # the hand is not a ruler
    m = median_filter(L, 5); t = np.clip((m - .16) / .70, 0, 1) ** .88; q = 5.; step = np.floor(t * q + .5 + noise(h, w, 5, r) * .16) / q; wash = np.clip(G(step, .8) * .62 + t * .38, 0, 1)
    wash = np.clip(wash + noise(h, w, 2.2, r) * .018 + noise(h, w, 22, r) * .022, 0, 1); a, b = G(L, 1.0), G(L, 2.4); line = np.clip((b - a - .010) * 17, 0, 1); a, b = G(L, 1.8), G(L, 4.2); line = np.maximum(line, np.clip((b - a - .030) * 11, 0, 1) * .8)
    hat = (np.sin((xx * .8 + yy) * .72 + noise(h, w, 14, r) * 1.3) > .25) & (t < .50) & (t > .12); ink = 1 - wash; ink = np.maximum(ink, line * .92); ink = np.clip(ink + G(hat.astype(float), .6) * .13, 0, 1)
    e = round(.136 * px * .92); bi, ye = border(w, h, e); inside = np.zeros((h, w)); inside[e:h - e, e:w - e] = 1; ink = ink * inside + bi * (1 - inside); ink = np.clip(ink + (1 - inside) * noise(h, w, 3, r) * .05, 0, 1)
    c = np.stack([np.interp(1 - ink, np.linspace(0, 1, len(RAMP)), RAMP[:, k]) for k in range(3)], -1); c = c * (1 - ye[..., None] * .92) + np.array([.80, .56, .13]) * ye[..., None] * .92
    nx, ny = round(wm / .136), round(hm / .136); tx, ty = xx / w * nx, yy / h * ny; ix, iy = np.minimum(tx.astype(int), nx - 1), np.minimum(ty.astype(int), ny - 1); v = 1 + r.normal(0, .035, (ny, nx)); hue = r.normal(0, .012, (ny, nx, 3)); c = c * v[iy, ix][..., None] + hue[iy, ix]
    dx, dy = np.minimum(tx % 1, 1 - tx % 1) * w / nx, np.minimum(ty % 1, 1 - ty % 1) * h / ny; d = np.minimum(dx, dy) + noise(h, w, 2, r) * .22; j = np.clip(1.25 - d, 0, 1); soft = np.exp(-(np.maximum(d, 0) / 2.6) ** 2); c = c * (1 - soft[..., None] * .10); c = c * (1 - j[..., None] * .8) + np.array([.42, .37, .30]) * j[..., None] * .8
    ch = (noise(h, w, 2.6, r) > 2.9) & (d < 7); c = np.where(G(ch.astype(float), .7)[..., None] > .4, np.array([.62, .46, .34]), c)
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{O}/azulejo_{n}.webp', quality=80, method=6); print(n, w, h, os.path.getsize(f'{O}/azulejo_{n}.webp'))
for n, sz in (('nicho1', (384, 730)), ('nicho2', (384, 730))): Image.open(f'{I}/{n}.png').convert('RGB').resize(sz, 3).save(f'{O}/{n}.webp', quality=84, method=6)
d = np.asarray(Image.open(f'{I}/cupula.png').convert('RGB'), float); h, w = d.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype(float); k = np.cos((1 - yy / h) * .45 * math.pi)      # the field narrows towards the lantern: flattened out, it fills its picture
Image.fromarray(np.stack([map_coordinates(d[..., i], [yy, w / 2 + (xx - w / 2) * k], order=1, mode='nearest') for i in range(3)], -1).astype(np.uint8)).resize((420, 766), 3).save(f'{O}/cupula.webp', quality=84, method=6)
