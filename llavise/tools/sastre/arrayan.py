"""The print on El Chiflo's T-shirt: the tour of 1975 of a band that never was, Arrayán (myrtle). Letters that swell to fill an arch, as the posters of those years did, over a sun with an eight-pointed star in it, and a sprig of myrtle to each side. Two inks and the yellow, cracked and washed out.
  python -I arrayan.py <folder: assets/ropa> [preview.png]      writes arrayan.webp and movil/arrayan.webp"""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
N, F = 1024, 3; S = N * F; rng = np.random.default_rng(75); CREMA, OCRE, GRANA = (222, 206, 164), (200, 138, 48), (124, 36, 34)
rgb = np.zeros((S, S, 3), np.float32); ink = np.zeros((S, S), np.float32); y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
def pinta(m, c): rgb[m > .3] = c; np.maximum(ink, m, out=ink)
def quita(m): ink[m] = 0
# letters: each one stretched between the arch above and the bow below
FU = ImageFont.truetype('C:/Windows/Fonts/georgiab.ttf', 900)
def letras(t, x0, x1, arriba, abajo, c, junto=.004):
    G = []
    for ch in t: im = Image.new('L', (1600, 1600), 0); ImageDraw.Draw(im).text((250, 250), ch, font=FU, fill=255, stroke_width=26); G.append(np.asarray(im.crop(im.getbbox()), np.float32) / 255)
    an = np.array([g.shape[1] / g.shape[0] if ch not in 'Á' else g.shape[1] / g.shape[0] * 1.25 for ch, g in zip(t, G)]); an = np.clip(an, .55, 1.15); an = an / an.sum() * (x1 - x0 - junto * (len(t) - 1)); p = x0; M = np.zeros((S, S), np.float32)
    for g, w in zip(G, an):
        k = (x >= p) & (x < p + w); u = (x[k] - p) / w; a, b = arriba(x[k]), abajo(x[k]); v = (y[k] - a) / (b - a); ok = (v >= 0) & (v < 1); q = np.zeros(k.sum(), np.float32); q[ok] = g[(v[ok] * g.shape[0]).astype(int), np.minimum((u[ok] * g.shape[1]).astype(int), g.shape[1] - 1)]; M[k] = q; p += w + junto
    pinta(M, c)
letras('ARRAYÁN', .03, .97, lambda q: .050 + .150 * np.abs(2 * q - 1) ** 1.8, lambda q: .405 - .055 * np.cos(np.pi * (q - .5)) ** 2 - .0 * q, CREMA)
# sun: disc, ring and tongues of fire
cx, cy, R = .5, .622, .136; dx, dy = x - cx, y - cy; r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
pinta(((r < R)).astype(np.float32), OCRE); f = (a / (2 * np.pi) * 24) % 1; l = np.where((np.floor(a / (2 * np.pi) * 24) % 2) == 0, .062, .036); t = (r - R - .012) / l; pinta(((t > 0) & (t < 1) & (np.abs(f - .5 - .16 * np.sin(t * 3.1)) < .34 * (1 - t))).astype(np.float32), OCRE)
# the star of two squares, a round eye in it
q = lambda g, h: np.maximum(np.abs(dx * np.cos(g) + dy * np.sin(g)), np.abs(-dx * np.sin(g) + dy * np.cos(g))) < h
st = q(0, .078) | q(np.pi / 4, .078); pinta(st.astype(np.float32), GRANA); quita(((q(0, .062) | q(np.pi / 4, .062)) & ~(q(0, .055) | q(np.pi / 4, .055)))); pinta((r < .026).astype(np.float32), CREMA)
# myrtle: a stem and pairs of leaves
for s in (1, -1):
    L = Image.new('L', (S, S), 0); D = ImageDraw.Draw(L); tt = np.linspace(0, 1, 60); px, py = .5 + s * (.245 + .150 * np.sin(tt * 1.9)), .800 - .330 * tt; D.line([(a_ * S, b_ * S) for a_, b_ in zip(px, py)], 255, int(.006 * S), 'curve')
    for j in range(6, 58, 8):
        for e in (1, -1):
            g = np.arctan2(py[j] - py[j - 2], px[j] - px[j - 2]) + e * .85; la, wa = .058 * (1 - .3 * j / 60), .017; w = np.linspace(0, 1, 24); sp = np.sin(w * np.pi) ** .8 * wa; ex, ey = np.cos(g), np.sin(g); P = [(px[j] + ex * la * u - ey * k, py[j] + ey * la * u + ex * k) for u, k in zip(w, sp)] + [(px[j] + ex * la * u + ey * k, py[j] + ey * la * u - ex * k) for u, k in zip(w[::-1], sp[::-1])]; D.polygon([(m * S, n * S) for m, n in P], 255)
    pinta(np.asarray(L, np.float32) / 255, CREMA)
letras('GIRA', .235, .475, lambda q: .865 + 0 * q, lambda q: .950 + 0 * q, CREMA, .010); letras('1975', .525, .765, lambda q: .865 + 0 * q, lambda q: .950 + 0 * q, CREMA, .010)
al = ink[..., None]; q = np.dstack([rgb * al, al * 255]).reshape(N, F, N, F, 4).mean((1, 3)); K = q[..., 3] / 255; C = q[..., :3] / np.maximum(K, 1e-4)[..., None]
def ruido(e, sx=1., sy=1.): n = rng.normal(size=(max(2, int(N / e / sy)) + 2, max(2, int(N / e / sx)) + 2)).astype(np.float32); return np.asarray(Image.fromarray(n).resize((N, N), Image.BICUBIC))
g = C.mean(-1, keepdims=True); C = (g + (C - g) * .86) * .90 + 12; big = ruido(170) * .6 + ruido(70) * .4; fino = ruido(5, 1, .6) * .55 + ruido(2.2) * .45; c1 = np.abs(ruido(30, .8, 1.3) + .35 * ruido(9)); c2 = np.abs(ruido(42, 1.6, .7) + .35 * ruido(8)); w = .022 + .036 * np.clip(big + .2, 0, 1.4)
K = K * (1 - .9 * np.clip(1 - np.minimum(c1, c2 * 1.15) / w, 0, 1)) * np.clip(1.02 - .22 * np.clip(big, 0, 2), .55, 1) * np.where(fino > 1.35 - .5 * np.clip(big, 0, 1.4), .2, 1)
o = Image.fromarray(np.dstack([C.clip(0, 255), K.clip(0, 1) * 255]).astype(np.uint8), 'RGBA')
for n, s in (('arrayan.webp', 512), ('movil/arrayan.webp', 256)): f = os.path.join(sys.argv[1], n); o.resize((s, s), Image.LANCZOS).save(f, quality=82, alpha_quality=80, method=6); print(n, os.path.getsize(f))
if len(sys.argv) > 2: t = Image.new('RGBA', (N, N), (100, 98, 92, 255)); t.alpha_composite(o); t.convert('RGB').save(sys.argv[2])
