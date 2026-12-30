# python cara.py game.glb espe pinta/head out.webp [amount]     the new skin of a face: the colour it had, the detail of the picture; what the hair hides, from the other cheek
import sys, numpy as np, io; sys.path.insert(0, '.'); import glb
from PIL import Image
from scipy import ndimage as nd
src, who, pin, out = sys.argv[1:5]; N = 2048; u = lambda f: np.fromfile(f, np.uint16).reshape(N, N, 4).astype(np.float32) / 65535
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055); G = lambda a, s: nd.gaussian_filter(a, (s, s) + (0,) * (a.ndim - 2))
old0 = glb.pictures(src)[who + '_color'].convert('RGB'); old = lin(np.asarray(old0.resize((N, N), Image.LANCZOS), np.float32) / 255); new, raw, pos = u(pin + '_new.u16'), u(pin + '_raw.u16'), u(pin + '_pos.u16')
lab, n = nd.label(pos[..., 3] > 0.5); size = np.bincount(lab.ravel()); size[0] = 0; isle = nd.binary_fill_holes(lab == size.argmax()); xs = np.where(isle.any(0))[0]
w = np.clip(new[..., 3] * 4 / 0.06, 0, 1) * isle; new, raw = new[..., :3], raw[..., :3]
# skin only: what is far from the colour of the skin (a lock, a strap, the edge of an earring) does not count
hue = lambda c: c / (c.sum(-1, keepdims=True) + 1e-6); core = (w > 0.9) & (nd.distance_transform_edt(isle) > 60); h0 = np.median(hue(new)[core], 0); L = new @ np.float32([0.2126, 0.7152, 0.0722]); far = np.abs(hue(new) - h0).sum(-1); old_l = old @ np.float32([0.2126, 0.7152, 0.0722]); brow = old_l < 0.6 * G(old_l, 40)
bad = ((far > 0.24) | (L < 0.09)) & ~nd.binary_dilation(brow, iterations=14); yy, xx = np.mgrid[0:N, 0:N]; rows = np.where(isle.any(1))[0]; top, bot = rows[0], rows[-1]; mid = (xs[0] + xs[-1]) / 2; inner = (np.abs(xx - mid) < 0.23 * (xs[-1] - xs[0])) & (yy > top + 0.1 * (bot - top)); bad &= ~inner
dark = raw @ np.float32([0.2126, 0.7152, 0.0722]); dark = dark < 0.45 * np.median(dark[core]); bad |= dark & ~nd.binary_dilation(brow, iterations=14) & ~inner; bad = nd.binary_dilation(nd.binary_opening(bad, iterations=2), iterations=9); w = w * (1 - G(bad.astype(np.float32), 5)) ** 2 * (~bad); w = np.minimum(w, np.clip(nd.distance_transform_edt(w > 0.02) / 18, 0, 1))
mir = lambda a: a[:, np.clip(np.round(2 * mid - np.arange(N)).astype(int), 0, N - 1)]
Y = np.float32([0.2126, 0.7152, 0.0722])
def fit(new, raw, w):      # our own picture over our own colour is the light there was: the new picture is freed of it point by point, a little more than all of it, for its shadows are deeper
    W = w[..., None]; g = lambda a, s: G(a * w, s) / (G(w, s) + 1e-5); sh = g(raw @ Y, 6) / np.maximum(g(old @ Y, 6), 1e-3); sh = np.clip(sh / np.median(sh[core]), 0.3, 2.2); a = new / sh[..., None] ** 1.22; a *= np.median(old[core] @ Y) / np.median(a[core] @ Y)
    l = a @ Y; m = g(l, 30); big = g(l, 130); a = a * (np.maximum(big, 1e-3) / np.maximum(m, 1e-3))[..., None] ** 0.45      # what is left of light and shade in patches
    d = G(W * 1.0, 60) + 1e-5; tint = (G(old * W, 60) / d) / np.maximum(G(a * W, 60) / d, 1e-3); a = a * tint ** 0.62; a *= 1.1; bk = G(nd.binary_dilation(brow, iterations=3).astype(np.float32) * inner, 3)[..., None] * 0.6; a = a * (1 - bk) + np.minimum(a, old * 1.1) * bk
    l = a @ Y; r = l / np.maximum(g(l, 22), 1e-3); soft = np.where(r > 1.1, 1.1 + (r - 1.1) * 0.35, np.where(r < 0.8, 0.8 - (0.8 - r) * 0.75, r)); return a * (soft / np.maximum(r, 1e-3))[..., None]
a = fit(new, raw, w); W = w[..., None]; b, wb = mir(a), mir(w)[..., None] * isle[..., None]; k = (1 - W) * wb; have = W + k; fresh = (a * W + b * k) / np.maximum(have, 1e-4)
have = have * np.clip(nd.distance_transform_edt(isle) / 24, 0, 1)[..., None]; cu = np.clip((yy - 1050) / 80, 0, 1) * np.clip((xx - 350) / 90, 0, 1) * np.clip((1135 - xx) / 90, 0, 1); have = have * (1 - cu * cu * (3 - 2 * cu))[..., None];      # the throat keeps our own skin: from the front only shade falls there
g2 = np.median((fresh / np.maximum(old, 1e-3))[core], 0); t2 = ((g2 @ Y) / g2) ** 0.75; fresh = fresh * t2; g2 = g2 * t2; base = old * (1 + (g2 - 1) * nd.binary_dilation(isle, iterations=8)[..., None] * 0.9); c = base * (1 - have) + fresh * have;
# painted lips, eyelids and cheeks: our own colour, with the light and dark of the picture on it
ho = np.median(hue(old)[core], 0); paint = np.clip((np.abs(G(hue(old), 2) - ho).sum(-1) - 0.10) / 0.10, 0, 1) * isle; paint = G(paint, 3)[..., None]; lc = c @ Y; det = np.clip(lc / np.maximum(G(lc, 14), 1e-3), 0.72, 1.25)[..., None]; c = c * (1 - paint) + old * det * paint; print('covered', round(float(have[isle].mean()), 3), 'gain', g2.round(3))
im = Image.fromarray((srgb(c).clip(0, 1) * 255 + 0.5).astype(np.uint8)); import parpados; im = parpados.clean(im, old0)      # the lids without the open eye of the picture, the nose and the brow without its shade
im.save(out, quality=92); im.resize((1200, 1200), Image.LANCZOS).save('cara.jpg', quality=90)
