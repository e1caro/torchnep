"""The print on Madeja's sweatshirt: a homage of our own to the volunteers' shirts of the 1992 Expo, not a copy of its emblem. A ball of coloured tiles, a keyhole at its pole, letters of round strokes; faded and cracked by thirty years of washing.   python -I expo92.py <out folder> [preview.png]"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N, F = 1024, 3; S = N * F; rng = np.random.default_rng(92)
TINTA = [(196, 44, 40), (226, 116, 34), (238, 188, 48), (74, 150, 78), (36, 132, 158), (42, 84, 158), (116, 66, 140)]; AZUL = (34, 66, 128)
rgb = np.zeros((S, S, 3), np.float32); ink = np.zeros((S, S), np.float32)
# the ball: tiles between parallels and meridians, its pole turned to the one who looks
cx, cy, R = .5, .365, .315; y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S; X, Y = (x - cx) / R, -(y - cy) / R; r2 = X * X + Y * Y; Z = np.sqrt(np.clip(1 - r2, 0, 1)); disc = r2 < 1
a = np.array([.36, .44, .0]); a[2] = np.sqrt(1 - a @ a); u = np.cross([0, 1, 0], a); u /= np.linalg.norm(u); v = np.cross(a, u)
P = np.stack([X, Y, Z], -1); th = np.arccos(np.clip(P @ a, -1, 1)); ph = np.arctan2(P @ v, P @ u); edges = np.array([.30, .56, .84, 1.14, 1.46, 1.80, 2.2, 3.2]); band = np.digitize(th, edges); gap = .020
for b in range(1, len(edges)):
    lo, hi = edges[b - 1] + gap, edges[b] - gap; n = [0, 8, 12, 16, 18, 18, 16, 12][b]; w = 2 * np.pi / n; f = (ph / w + .5 * (b % 2)) % n; k = np.floor(f).astype(int); d = np.minimum(f - k, 1 - (f - k)) * w * np.sin(np.clip(th, .05, 3.1)); m = disc & (th > lo) & (th < hi) & (d > gap)
    for q in range(n): c = TINTA[(q + b * 2) % 7] if b % 2 else TINTA[(b + 1 + (q % 2) * 3) % 7]; t = m & (k == q); rgb[t] = c; ink[t] = 1
pole = disc & (th < edges[0] - gap); rgb[pole] = AZUL; ink[pole] = 1
px, py = P @ u, P @ v; hole = (np.hypot(px, py - .055) < .072) | ((py < .06) & (py > -.17) & (np.abs(px) < .026 + (.06 - py) * .16)); ink[hole & (P @ a > 0)] = 0
sh = np.clip(.80 + .34 * (P @ np.array([-.45, .55, .70])), .62, 1.08)[..., None]; rgb *= np.where(disc[..., None], sh, 1)     # printed shade, as the screens of those years did it
# the letters: strokes with round ends
L = Image.new('L', (S, S), 0); D = ImageDraw.Draw(L)
def traza(pts, w): p = [(a * S, b * S) for a, b in pts]; D.line(p, 255, round(w * S), 'curve'); [D.ellipse((a - w * S / 2, b - w * S / 2, a + w * S / 2, b + w * S / 2), 255) for a, b in p]
def arco(cx, cy, rx, ry, a0, a1, n=40): t = np.radians(np.linspace(a0, a1, n)); return list(zip(cx + rx * np.cos(t), cy + ry * np.sin(t)))
def letra(c, x, y, w, h, g):
    m = y + h / 2; r = h / 4
    if c == 'E': traza([(x + w, y), *arco(x + w * .5, m, w * .5, h / 2, 270, 90), (x + w, y + h)], g); traza([(x + .02 * w, m), (x + w * .86, m)], g)
    elif c == 'X': traza([(x, y), (x + w, y + h)], g); traza([(x + w, y), (x, y + h)], g)
    elif c == 'P': traza([(x, y + h), (x, y), *arco(x + w * .55, y + h * .29, w * .45, h * .29, 270, 450), (x, y + h * .58)], g)
    elif c == 'O': traza(arco(x + w / 2, m, w / 2, h / 2, 0, 360, 80), g)
    elif c == '9': traza(arco(x + w / 2, y + h * .30, w / 2, h * .30, 0, 360, 60), g); traza([(x + w, y + h * .30), *arco(x + w * .30, y + h * .42, w * .70, h * .58, 0, 80)], g)
    elif c == '2': traza([*arco(x + w / 2, y + h * .30, w / 2, h * .30, 190, 385), (x + w * .02, y + h), (x + w, y + h)], g)
    elif c == "'": traza([(x + w * .6, y), (x + w * .25, y + h * .20)], g)
    elif c == 'S': traza([*arco(x + w / 2, y + r, w / 2, r, 330, 90)[::1], *arco(x + w / 2, y + 3 * r, w / 2, r, 270, 510)] if 0 else [*[(p, q) for p, q in arco(x + w / 2, y + r, w / 2, r, -25, -270)], *arco(x + w / 2, y + 3 * r, w / 2, r, -90, 155)], g)
    elif c == 'V': traza([(x, y), (x + w / 2, y + h), (x + w, y)], g)
    elif c == 'I': traza([(x + w / 2, y), (x + w / 2, y + h)], g)
    elif c == 'L': traza([(x, y), (x, y + h), (x + w, y + h)], g)
    elif c == 'A': traza([(x, y + h), (x + w / 2, y), (x + w, y + h)], g); traza([(x + w * .2, y + h * .68), (x + w * .8, y + h * .68)], g)
    elif c == 'U': traza([(x, y), (x, y + h * .6), *arco(x + w / 2, y + h * .6, w / 2, h * .4, 180, 0), (x + w, y)], g)
    elif c == 'N': traza([(x, y + h), (x, y), (x + w, y + h), (x + w, y)], g)
    elif c == 'T': traza([(x, y), (x + w, y)], g); traza([(x + w / 2, y), (x + w / 2, y + h)], g)
    elif c == 'R': letra('P', x, y, w, h, g); traza([(x + w * .5, y + h * .58), (x + w, y + h)], g)
ANCHO = {'I': .18, "'": .30, 'X': .92, 'O': 1.06, 'E': .84}
def palabra(t, y, h, g, sep, x0=None, x1=None):
    ws = [ANCHO.get(c, .80) * h * .92 for c in t]; T = sum(ws); s = sep if x0 is None else (x1 - x0 - T) / (len(t) - 1); x = (1 - T - s * (len(t) - 1)) / 2
    for c, w in zip(t, ws): letra(c, x, y, w, h, g); x += w + s
palabra("EXPO'92", .735, .112, .0250, .030); let = np.asarray(L, np.float32) / 255; rgb[let > .3] = AZUL; ink = np.maximum(ink, let)
D.rectangle((0, 0, S, S), 0); palabra('SEVILLA', .895, .038, .0088, 0, .20, .80); let = np.asarray(L, np.float32) / 255; rgb[let > .3] = TINTA[0]; ink = np.maximum(ink, let)
D.rectangle((0, 0, S, S), 0); palabra('VOLUNTARIOS', .957, .024, .0058, 0, .20, .80); let = np.asarray(L, np.float32) / 255; rgb[let > .3] = AZUL; ink = np.maximum(ink, let)
im = Image.fromarray((np.dstack([rgb, ink * 255])).clip(0, 255).astype(np.uint8), 'RGBA')
q = np.asarray(im, np.float32); al = q[..., 3:] / 255; q = np.dstack([q[..., :3] * al, al * 255]).reshape(N, F, N, F, 4).mean((1, 3)); al = np.maximum(q[..., 3:] / 255, 1e-4); C, K = q[..., :3] / al, q[..., 3] / 255
# thirty years of washing: paler, thinner where the cloth folds, cracked across the ribs of the knit
def ruido(e, sx=1., sy=1.): n = rng.normal(size=(max(2, int(N / e / sy)) + 2, max(2, int(N / e / sx)) + 2)).astype(np.float32); return np.asarray(Image.fromarray(n).resize((N, N), Image.BICUBIC))
g = C.mean(-1, keepdims=True); C = (g + (C - g) * .80) * .93 + 16; big = ruido(190) * .6 + ruido(80) * .4; fino = ruido(5, 1, .6) * .55 + ruido(2.2) * .45
c1 = np.abs(ruido(34, .8, 1.3) + .35 * ruido(9)); c2 = np.abs(ruido(46, 1.6, .7) + .35 * ruido(8)); grieta = np.minimum(c1, c2 * 1.15); w = .020 + .030 * np.clip(big + .2, 0, 1.4)
K = K * (1 - .92 * np.clip(1 - grieta / w, 0, 1)) * np.clip(1.06 - .20 * np.clip(big, 0, 2), .6, 1) * np.where(fino > 1.45 - .45 * np.clip(big, 0, 1.4), .25, 1) * (.93 + .07 * np.sin(np.arange(N)[:, None] / N * 21 / .16 * 2 * np.pi))
A = np.dstack([C.clip(0, 255), K.clip(0, 1) * 255]).astype(np.uint8); o = Image.fromarray(A, 'RGBA')
for n, s in (('expo92.webp', 768), ('movil/expo92.webp', 256)): import os; f = os.path.join(sys.argv[1], n); os.makedirs(os.path.dirname(f), exist_ok=True); o.resize((s, s), Image.LANCZOS).save(f, quality=82, alpha_quality=80, method=6); print(n, os.path.getsize(f))
if len(sys.argv) > 2: t = Image.new('RGBA', (N, N), (205, 202, 192, 255)); t.alpha_composite(o); t.convert('RGB').save(sys.argv[2])
