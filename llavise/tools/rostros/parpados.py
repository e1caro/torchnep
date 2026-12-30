# python parpados.py <photographed.png> <painted.png> <out.png> [row]       a colour map made from a picture of somebody with the eyes open has that eye printed on the upper lid (lashes, white, glint), and grey shade on the sides of the nose.
# The lids come from the painted map of the same head (piel/<name>/color.png of this chain), in the tone the photographed skin has round them; the nose keeps its photographed detail and gets the light of the painted one. Any size; the rest stays as it was to the bit.
# row (0..1 of the height, by eye): the brow above it is made anew from the skin below, for pictures that left holes with an outline there.
# parpados.png says where, on the common picture: red the upper lid, green the sides of the nose, blue the brow (dark patches, where the picture had a hat or a fringe and the painted skin was left, come up to the tone round them). Made from the mesh: what goes down more than a millimetre when the eye shuts.
import sys, numpy as np; from pathlib import Path; from PIL import Image; from scipy.ndimage import gaussian_filter
BOX = (.04, .0, .69, .40)      # of the picture: all it touches lies in here


def soft(a, w, s):
    """The mean of a round each point, of the places that count (w) only."""
    k = gaussian_filter(w, s) + 1e-6; return np.stack([gaussian_filter(a[..., c] * w, s) for c in range(3)], -1) / k[..., None]


def forehead(A, Q, brow, y0, k):
    """Above row y0 the brow made anew, up to the painted hair: the tone runs on from the photographed skin below, with its pores turned over."""
    g = gaussian_filter; lum = lambda a: a @ np.float32([.3, .6, .1]); Y = np.arange(len(A), dtype=np.float32)[:, None]; q = g(Q, (3 * k, 3 * k, 0)); rb = q[..., 0] / (q[..., 2] + 1e-3); low = (brow > .5) & (Y > y0 + 4 * k) & (Y < y0 + 90 * k)
    m, v = np.median(lum(q)[low]), np.median(rb[low]); skin = np.clip((lum(q) / m - .5) / .25, 0, 1) * np.clip(((rb - 1) / (v - 1) - .45) / .3, 0, 1); skin = g(skin, 2 * k); W = skin * np.clip(brow * 1.6, 0, 1) * np.clip((y0 + 8 * k - Y) / (16 * k), 0, 1)
    r = lum(soft(A, skin, 9 * k)) / np.maximum(lum(soft(Q, skin, 30 * k)), 1e-3); f = np.clip(np.median(r[low]) / np.maximum(r, 1e-3), .6, 1) ** .85; A = A * (1 + (f - 1) * skin * np.clip(brow * 1.6, 0, 1))[..., None]      # the band of light the photograph has under the hair
    good = (low & (lum(A) > .6 * np.median(lum(A)[low]))).astype(np.float32); n = good.sum(0); h = np.flatnonzero(n > 20 * k); X = np.arange(A.shape[1]); row = np.stack([gaussian_filter(np.interp(X, h, (A[..., c] * good).sum(0)[h] / n[h]), 45 * k, mode='nearest') for c in range(3)], -1)
    own = soft(Q, skin, 10 * k); u = .6 * np.clip((y0 - Y) / (110 * k), 0, 1)[..., None]; side = np.clip((np.abs(X - X[h].mean()) / (.5 * np.ptp(h)) - .7) / .4, 0, .75)[None, :, None]; u = u + (1 - u) * side; tone = row[None] * (1 - u) + own * u      # higher up and at the temples the painted skin has more and more to say
    l = np.log(A + 1e-3); d = (l - np.log(soft(A, good, 10 * k) + 1e-3)) * good[..., None]; n = int(84 * k); r = np.abs((Y[:, 0] - y0 - 4 * k) % (2 * n) - n); m = np.clip(y0 + 4 * k + n - r, 0, len(A) - 1).astype(int); pore = np.clip(d[m], -.35, .3)
    return A * (1 - W[..., None]) + tone * np.exp(.65 * pore) * W[..., None]


def flat(photo, painted, k=.75):
    """The light of the photograph taken out: its broad tones (over 2 mm) go to those of the painted map, which knows no light, pores and lines stay. Bright brow and nose ridge, grey sides of the nose with an outline, pale cheeks cut off along an edge: the game lights those itself, twice looked like paint."""
    N = photo.width; e = N / 2048; b = (0, 0, round(.72 * N), round(.72 * N)); lin = lambda im: (np.asarray(im.convert('RGB'), np.float32) / 255) ** 2.2; P, Q = lin(photo.crop(b)), lin(painted.convert('RGB').resize((N, N), Image.LANCZOS).crop(b)); lum = lambda a: a @ np.float32([.3, .6, .1]); g = gaussian_filter
    one = np.ones(P.shape[:2], np.float32); skin = lambda A: (lum(A) > .5 * lum(soft(A, one, 50 * e))) & (lum(A) > .25 * np.median(lum(Q))); red = Q[..., 0] / (Q[..., 1] + 1e-4); w = (g((skin(P) & skin(Q) & (red < 1.35 * np.median(red))).astype(np.float32), 2 * e) > .85).astype(np.float32)      # no brows, no lips
    p0, q0 = (np.median(x[w > .5], 0) for x in (P, Q)); a, c = soft(P, w, 16 * e) / p0, soft(Q, w, 16 * e) / q0; r = c / np.maximum(a, 1e-3); l = (lum(c) / np.maximum(lum(a), 1e-3))[..., None]; f = np.clip(l * (r / np.maximum(l, 1e-3)) ** .5, .6, 2.5) ** k
    m = g(w, 5 * e) * np.clip(g(w, 16 * e) / .35, 0, 1); A = P * (1 + (f - 1) * m[..., None]); side = np.asarray(Image.open(Path(__file__).with_name('parpados.png')).resize((N, N), Image.BICUBIC).crop(b), np.float32)[..., 1] / 255; side = g(np.clip(side * 1.4, 0, 1), 4 * e) * m
    S = g(A, (3 * e, 3 * e, 0)); rb = lambda a: a[..., 0] / (a[..., 2] + 1e-3); ro = rb(soft(Q, w, 16 * e)); ro = np.maximum(ro * np.median(rb(S)[w > .5]) / np.median(ro[w > .5]), 1.25); s = np.clip(ro * S[..., 2] - S[..., 0], 0, None) / (ro - 1) / np.maximum(lum(S), 1e-3)      # how much of it is white: skin under a lamp
    s = np.clip((s - .16) / .22, 0, 1) * np.clip((lum(S) / np.maximum(lum(soft(A, w, 45 * e)), 1e-3) - 1.02) / .12, 0, 1) * w; s = g(np.clip(g(s, 4 * e) * 1.6, 0, 1), 2 * e); T = soft(A, w * (1 - s) ** 3 + 1e-5, 20 * e); d = np.log(lum(A) + 1e-3) - g(np.log(lum(A) + 1e-3), 6 * e); A = A * (1 - s[..., None]) + T * np.exp(.5 * np.clip(d, -.5, .3))[..., None] * s[..., None]      # the glare of a wet nose, brow, cheek is no colour either
    h = np.clip(lum(soft(Q, w, 7 * e)) / np.maximum(lum(soft(A, w, 7 * e)), 1e-3) / np.median(lum(Q)[w > .5]) * np.median(lum(A)[w > .5]), .7, 2) ** .75; A = A * (1 + (h - 1) * side)[..., None]      # finer on the sides of the nose, against the outline
    o = photo.convert('RGB').copy(); o.paste(Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)), b[:2]); return o


def remade(photo, painted, y0):
    """forehead() on a whole picture. y0: row, 0..1 of the height."""
    N = photo.width; b = tuple(round(x * N) for x in BOX); lin = lambda im: (np.asarray(im.convert('RGB').resize((N, N), Image.LANCZOS).crop(b), np.float32) / 255) ** 2.2; M = np.asarray(Image.open(Path(__file__).with_name('parpados.png')).resize((N, N), Image.BICUBIC).crop(b), np.float32) / 255
    A = forehead(lin(photo), lin(painted), M[..., 2], y0 * N - b[1], N / 2048); o = photo.convert('RGB').copy(); o.paste(Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)), b[:2]); return o


def clean(photo, painted, nose=.9, brow_from=0, light=.75):
    N = photo.width; b = tuple(round(x * N) for x in BOX); lin = lambda im: (np.asarray(im.convert('RGB'), np.float32) / 255) ** 2.2
    M = np.asarray(Image.open(Path(__file__).with_name('parpados.png')).resize((N, N), Image.BICUBIC).crop(b), np.float32) / 255; lid, side, brow = M[..., 0], M[..., 1], M[..., 2]
    P, Q = lin(photo.crop(b)), lin(painted.convert('RGB').resize((N, N), Image.LANCZOS).crop(b)); k = N / 2048
    out = (lid < .02) & (side < .02); lum = lambda a: a @ np.float32([.3, .6, .1]); dark = lum(P) < .45 * lum(soft(P, np.ones_like(lid), 60 * k)); far = (out & ~dark).astype(np.float32); near = (gaussian_filter(lid, 26 * k) > .03) * far      # brows and lashes do not say what the tone of the skin is
    pink = Q[..., 0] / (Q[..., 1] + 1e-4); slit = np.clip((pink - np.median(pink[out]) * 1.18) / .25, 0, 1)      # the hollow behind the lids is no skin
    R = soft(P, near, 24 * k) / np.maximum(soft(Q, near * (slit < .1), 24 * k), 1e-3); L = np.clip(Q * np.clip(R, .4, 2.2), 0, 1); w = np.clip(lid * 1.5, 0, 1)[..., None]; rb = gaussian_filter(P[..., 0], 4 * k) / (gaussian_filter(P[..., 2], 4 * k) + 1e-3); far2 = far * (rb > .85 * np.median(rb[out])) * (lum(P) > .8 * lum(soft(P, np.ones_like(lid), 60 * k))); own = np.clip(soft(P, far2 * (gaussian_filter(lid, 40 * k) > .02), 30 * k) / np.maximum(soft(L, lid * (slit < .1) + 1e-4, 14 * k), 1e-3), .7, 1.8) ** .75; L = L * (1 + (own - 1) * (1 - slit)[..., None]); A = P * (1 - w) + L * w      # no eye shadow: more than half way to the skin round it
    one = np.ones_like(lid); f = soft(Q, one, 12 * k) * soft(P, far, 90 * k) / soft(Q, far, 90 * k) / np.maximum(soft(P, one, 12 * k), 1e-3); A = A * (1 + (np.clip(f, .85, 3) - 1) * nose * side[..., None])
    near5 = lambda a: gaussian_filter(a, (5 * k, 5 * k, 0)); bald = gaussian_filter((lum(gaussian_filter(Q, (3 * k, 3 * k, 0))) > .55 * np.median(lum(Q)[out])).astype(np.float32), 5 * k) ** 3
    for _ in range(2):
        q = lum(A) / np.maximum(lum(Q), 1e-3); t = brow * bald * (gaussian_filter((np.abs(q - 1) < .06).astype(np.float32), 5 * k) < .3) * (q > .6)      # where the picture did reach the skin
        if t.mean() < 2e-3: break
        T = soft(Q, t, 45 * k); f = np.where(T > .02, near5(Q) * soft(A, t, 45 * k) / np.maximum(T, .02) / np.maximum(near5(A), 1e-3), 1); A = A * (1 + (np.clip(f, 1, 3) - 1) * (brow * bald * np.clip((lum(f) - 1.03) / .06, 0, 1))[..., None])
    o = photo.convert('RGB').copy(); o.paste(Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)), b[:2]); o = flat(o, painted, light) if light else o; return remade(o, painted, brow_from) if brow_from else o


if __name__ == '__main__': clean(Image.open(sys.argv[1]), Image.open(sys.argv[2]), brow_from=float(sys.argv[4]) if len(sys.argv) > 4 else 0).save(sys.argv[3])
