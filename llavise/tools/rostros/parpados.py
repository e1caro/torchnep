# python parpados.py <photographed.png> <painted.png> <out.png>       a colour map made from a picture of somebody with the eyes open has that eye printed on the upper lid (lashes, white, glint), and grey shade on the sides of the nose.
# The lids come from the painted map of the same head (piel/<name>/color.png of this chain), in the tone the photographed skin has round them; the nose keeps its photographed detail and gets the light of the painted one. Any size; the rest stays as it was to the bit.
# parpados.png says where, on the common picture: red the upper lid, green the sides of the nose. Made from the mesh: what goes down more than a millimetre when the eye shuts.
import sys, numpy as np; from pathlib import Path; from PIL import Image; from scipy.ndimage import gaussian_filter
BOX = (.12, .06, .60, .40)      # of the picture: all it touches lies in here


def soft(a, w, s):
    """The mean of a round each point, of the places that count (w) only."""
    k = gaussian_filter(w, s) + 1e-6; return np.stack([gaussian_filter(a[..., c] * w, s) for c in range(3)], -1) / k[..., None]


def clean(photo, painted, nose=.9):
    N = photo.width; b = tuple(round(x * N) for x in BOX); lin = lambda im: (np.asarray(im.convert('RGB'), np.float32) / 255) ** 2.2
    M = np.asarray(Image.open(Path(__file__).with_name('parpados.png')).resize((N, N), Image.BICUBIC).crop(b), np.float32) / 255; lid, side = M[..., 0], M[..., 1]
    P, Q = lin(photo.crop(b)), lin(painted.convert('RGB').resize((N, N), Image.LANCZOS).crop(b)); k = N / 2048
    out = (lid < .02) & (side < .02); lum = lambda a: a @ np.float32([.3, .6, .1]); dark = lum(P) < .45 * lum(soft(P, np.ones_like(lid), 60 * k)); far = (out & ~dark).astype(np.float32); near = (gaussian_filter(lid, 26 * k) > .03) * far      # brows and lashes do not say what the tone of the skin is
    pink = Q[..., 0] / (Q[..., 1] + 1e-4); slit = np.clip((pink - np.median(pink[out]) * 1.18) / .25, 0, 1)      # the hollow behind the lids is no skin
    R = soft(P, near, 24 * k) / np.maximum(soft(Q, near * (slit < .1), 24 * k), 1e-3); L = np.clip(Q * np.clip(R, .4, 2.2), 0, 1); w = np.clip(lid * 1.5, 0, 1)[..., None]; A = P * (1 - w) + L * w
    one = np.ones_like(lid); f = soft(Q, one, 12 * k) * soft(P, far, 90 * k) / soft(Q, far, 90 * k) / np.maximum(soft(P, one, 12 * k), 1e-3); A = A * (1 + (np.clip(f, .85, 3) - 1) * nose * side[..., None])
    o = photo.convert('RGB').copy(); o.paste(Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)), b[:2]); return o


if __name__ == '__main__': clean(Image.open(sys.argv[1]), Image.open(sys.argv[2])).save(sys.argv[3])
