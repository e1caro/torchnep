# python parpados.py <photographed.png> <painted.png> <out.png>       a colour map made from a picture of somebody with the eyes open has that eye printed on the upper lid (lashes, white, glint), and grey shade on the sides of the nose.
# The lids come from the painted map of the same head (piel/<name>/color.png of this chain), in the tone the photographed skin has round them; the nose keeps its photographed detail and gets the light of the painted one. Any size; the rest stays as it was to the bit.
# parpados.png says where, on the common picture: red the upper lid, green the sides of the nose, blue the brow (dark patches, where the picture had a hat or a fringe and the painted skin was left, come up to the tone round them). Made from the mesh: what goes down more than a millimetre when the eye shuts.
import sys, numpy as np; from pathlib import Path; from PIL import Image; from scipy.ndimage import gaussian_filter
BOX = (.04, .0, .69, .40)      # of the picture: all it touches lies in here


def soft(a, w, s):
    """The mean of a round each point, of the places that count (w) only."""
    k = gaussian_filter(w, s) + 1e-6; return np.stack([gaussian_filter(a[..., c] * w, s) for c in range(3)], -1) / k[..., None]


def clean(photo, painted, nose=.9):
    N = photo.width; b = tuple(round(x * N) for x in BOX); lin = lambda im: (np.asarray(im.convert('RGB'), np.float32) / 255) ** 2.2
    M = np.asarray(Image.open(Path(__file__).with_name('parpados.png')).resize((N, N), Image.BICUBIC).crop(b), np.float32) / 255; lid, side, brow = M[..., 0], M[..., 1], M[..., 2]
    P, Q = lin(photo.crop(b)), lin(painted.convert('RGB').resize((N, N), Image.LANCZOS).crop(b)); k = N / 2048
    out = (lid < .02) & (side < .02); lum = lambda a: a @ np.float32([.3, .6, .1]); dark = lum(P) < .45 * lum(soft(P, np.ones_like(lid), 60 * k)); far = (out & ~dark).astype(np.float32); near = (gaussian_filter(lid, 26 * k) > .03) * far      # brows and lashes do not say what the tone of the skin is
    pink = Q[..., 0] / (Q[..., 1] + 1e-4); slit = np.clip((pink - np.median(pink[out]) * 1.18) / .25, 0, 1)      # the hollow behind the lids is no skin
    R = soft(P, near, 24 * k) / np.maximum(soft(Q, near * (slit < .1), 24 * k), 1e-3); L = np.clip(Q * np.clip(R, .4, 2.2), 0, 1); w = np.clip(lid * 1.5, 0, 1)[..., None]; A = P * (1 - w) + L * w
    one = np.ones_like(lid); f = soft(Q, one, 12 * k) * soft(P, far, 90 * k) / soft(Q, far, 90 * k) / np.maximum(soft(P, one, 12 * k), 1e-3); A = A * (1 + (np.clip(f, .85, 3) - 1) * nose * side[..., None])
    near5 = lambda a: gaussian_filter(a, (5 * k, 5 * k, 0)); bald = gaussian_filter((lum(gaussian_filter(Q, (3 * k, 3 * k, 0))) > .55 * np.median(lum(Q)[out])).astype(np.float32), 5 * k) ** 3
    for _ in range(2):
        q = lum(A) / np.maximum(lum(Q), 1e-3); t = brow * bald * (gaussian_filter((np.abs(q - 1) < .06).astype(np.float32), 5 * k) < .3) * (q > .6)      # where the picture did reach the skin
        if t.mean() < 2e-3: break
        T = soft(Q, t, 45 * k); f = np.where(T > .02, near5(Q) * soft(A, t, 45 * k) / np.maximum(T, .02) / np.maximum(near5(A), 1e-3), 1); A = A * (1 + (np.clip(f, 1, 3) - 1) * (brow * bald * np.clip((lum(f) - 1.03) / .06, 0, 1))[..., None])
    o = photo.convert('RGB').copy(); o.paste(Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)), b[:2]); return o


if __name__ == '__main__': clean(Image.open(sys.argv[1]), Image.open(sys.argv[2])).save(sys.argv[3])
