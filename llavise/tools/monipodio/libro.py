"""The open page of Monipodio's book of orders, in Rinconete's hand:  python libro.py <out folder> [preview.png]   (1024 x 714, both pages)
It is what the scene reads aloud (story/ch10b.ink, memoria), with a small drawing by each order for the one who cannot read."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as G
out = sys.argv[1]; S = 2; W, H = 1024 * S, 714 * S; F = 'C:/Windows/Fonts/Gabriola.ttf'; f = lambda s: ImageFont.truetype(F, int(s * S)); R = np.random.default_rng(1613)
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); INK = 255
def ln(x, y, t, s, a='la', k=INK):   # a hand is never quite on the line
    q = Image.new('L', (W, int(s * 2.4 * S)), 0); ImageDraw.Draw(q).text((x * S if a == 'la' else x * S, int(s * .5 * S)), t, font=f(s), fill=k, anchor=a); q = q.rotate(R.normal(0, .28), resample=Image.BICUBIC, center=(x * S, s * S)); im.paste(Image.fromarray(np.maximum(np.asarray(q), np.asarray(im.crop((0, int((y - s * .5) * S), W, int((y - s * .5) * S) + q.size[1]))))), (0, int((y - s * .5) * S)))
def st(pts, w=3): d.line([(x * S, y * S) for x, y in pts], fill=INK, width=int(w * S), joint='curve')
def arc(x, y, r, a, b, w=3): d.arc(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), a, b, fill=INK, width=int(w * S))
ln(256, 34, 'Memoria', 64, 'ma'); ln(256, 112, 'de los trabajos desta semana', 30, 'ma'); st([(90, 166), (180, 162), (256, 169), (340, 161), (424, 166)], 2)
def scissors(x, y): arc(x - 9, y + 22, 8, 0, 360); arc(x + 9, y + 22, 8, 0, 360); st([(x - 5, y + 15), (x + 11, y - 22)]); st([(x + 5, y + 15), (x - 11, y - 22)])
def horns(x, y): st([(x - 26, y - 20), (x - 25, y - 4), (x - 14, y + 8), (x, y + 11), (x + 14, y + 8), (x + 25, y - 4), (x + 26, y - 20)], 5); st([(x, y + 11), (x, y + 24)], 4)
def wheel(x, y): arc(x, y, 22, 0, 360, 4); arc(x, y, 5, 0, 360, 3); [st([(x + 5 * np.cos(a), y + 5 * np.sin(a)), (x + 21 * np.cos(a), y + 21 * np.sin(a))], 2) for a in np.arange(6) * np.pi / 3]
def purse(x, y): arc(x, y + 6, 18, -60, 240, 4); st([(x - 9, y - 9), (x + 9, y - 9)], 3); st([(x - 8, y - 10), (x - 14, y - 20)], 3); st([(x + 8, y - 10), (x + 14, y - 20)], 3)
def moon(x, y): arc(x, y, 20, 50, 310, 4); arc(x + 9, y, 15, 75, 285, 3)
def item(x, y, draw, L, mark): draw(x + 22, y + 34); [ln(x + 62, y + i * 30, t, 31) for i, t in enumerate(L)]; ln(x + 404, y + (len(L) - 1) * 30, mark, 30, 'ra')
item(44, 186, scissors, ['A un sastre de calle Francos,', 'un susto de ocho reales.'], 'Dado.'); item(44, 300, horns, ['A un casero, cuernos', 'clavados en la puerta.'], 'Pendiente.'); item(44, 414, purse, ['Una bolsa, a un indiano que', 'no la echó en falta.'], 'Devuelta.'); item(44, 528, moon, ['Una noche de sueño, a quien', 'subió el alquiler.'], 'Dada.')
ln(768, 40, 'Novicios', 46, 'ma'); st([(620, 104), (700, 100), (790, 107), (916, 101)], 2)
item(556, 130, wheel, ['Dos, tío y sobrino, con una rueda.', 'Hurto de una conversación.'], ''); ln(768, 214, 'Expulsados', 58, 'ma'); st([(634, 288), (780, 279), (906, 286)], 3)
ln(618, 318, 'Cobraron: dos reales. Uno cada uno.', 30); ln(618, 372, 'Lo que se debe a santa Lucía', 34); [ln(618, 416 + i * 32, t, 29) for i, t in enumerate(['velas, sesenta y una', 'velas que pidió la Pipota: sesenta y dos', 'lejía, la de siempre', 'periódicos, de balde'])]; ln(768, 566, 'naufragio por las ánimas', 34, 'ma', 235); st([(664, 603), (872, 597)], 3); ln(768, 606, 'sufragio', 30, 'ma')
a = G(np.asarray(im, float) / 255, .9); y, x = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1)
def noise(b, s): r = np.random.default_rng(s); q = np.hypot(np.fft.fftfreq(H)[:, None] * H, np.fft.rfftfreq(W)[None] * W); q[0, 0] = 1; n = np.fft.irfft2(q ** (-b / 2) * np.exp(2j * np.pi * r.random(q.shape)), s=(H, W)); return n / n.std()
P = np.array([228, 208, 162.])[None, None] * (1 + .035 * noise(2.2, 1) + .02 * noise(.8, 2))[..., None]; e = np.minimum.reduce([x, 1 - x, y, 1 - y]); k = np.clip(.5 * np.exp(-e / .03) + .16 * noise(3, 3) - .06, 0, 1)[..., None] * .6; P = P * (1 - k) + np.array([150, 108, 60]) * k; P *= (1 - .55 * np.exp(-(abs(x - .5) / .018) ** 1.2))[..., None]
ink = (a * (.80 + .16 * noise(1.4, 4)).clip(.45, 1))[..., None]; P = P * (1 - ink) + np.array([50, 28, 20]) * ink; o = Image.fromarray(np.clip(P, 0, 255).astype(np.uint8)).resize((1024, 714), Image.LANCZOS); o.save(f'{out}/libro.webp', quality=82, method=6); len(sys.argv) > 2 and o.save(sys.argv[2])
