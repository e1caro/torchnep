# python raya.py <map.png> <out.png> [dark=1] [grey=0] [thin=1]      painted hair that begins hair by hair: the edge of the painted scalp was a coast with bays, and in a photographed map a hard one.
# The hair of the picture is what is darker than skin and hangs together with the top of it (and the nape, which lies apart); over some 6 mm it gets thinner towards the skin, each hair by itself. dark: factor on its tone, grey: how many white ones, thin: how wide the edge.
import sys, numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as g, label
from parpados import soft


def rank(a): b = (a - a.mean()) / a.std(); return np.clip(.5 + b / 3.4, 0, 1)      # near enough an even spread


def hairline(photo, dark=1., grey=0., thin=1., seed=5, white=False):
    N = photo.width; k = N / 2048; A = (np.asarray(photo.convert('RGB'), np.float32) / 255) ** 2.2; O = A.copy(); r = np.random.default_rng(seed)
    for x0, x1, y1 in ((0, .72, .36), (.765, .965, .235)):
        b = (slice(0, int(y1 * N)), slice(int(x0 * N), int(x1 * N))); a = A[b]; l = g(a @ np.float32([.3, .6, .1]), 3 * k); H, W = l.shape; mid = np.median(l[int(.55 * H):int(.8 * H), int(.35 * W):int(.65 * W)]) if x0 == 0 else np.median(l[int(.85 * H):, int(.3 * W):int(.7 * W)])
        h = l < .66 * mid if not white else (g(a[..., 0] - a[..., 2], 3 * k) / g(a[..., 0], 3 * k) < .32); L, n = label(h); keep = np.unique(L[:int(12 * k) + (int(40 * k) if x0 else 0)]); h = (np.isin(L, keep[keep > 0])).astype(np.float32); s = 11 * k * thin; c = g(h, s); core = (g(h, 5 * k) > .97).astype(np.float32); bare = (g(h, 5 * k) < .02).astype(np.float32)
        hair = lambda sx, sy: rank(g(r.standard_normal((H, W)).astype(np.float32), (sy * k, sx * k))); n1, n2, n3 = hair(.62, 11), hair(.66, 15), hair(.62, 22); d = np.clip((c - .10) / .66, 0, 1); al = np.clip((d - n1) / .22 + .5 * (d > .0), 0, 1) * np.clip(d / .05, 0, 1); al = np.maximum(al, np.clip((c - .80) / .1, 0, 1))[..., None]
        tone = soft(a, core, 30 * k) * dark; strand = np.exp(.85 * (n2 - .5))[..., None] * tone; w = np.clip((n3 - (1 - grey)) / .25, 0, 1)[..., None]; strand = strand * (1 - w) + (np.float32([.27, .255, .235]) * (.7 + .6 * n2[..., None])) * w; skin = soft(a, bare, 14 * k) * np.exp(.10 * (hair(1.6, 1.6) - .5))[..., None]
        q = np.clip(c / .05, 0, 1)[..., None]; bare3 = bare[..., None]; strand = strand if dark != 1 or grey else a * core[..., None] + strand * (1 - core[..., None]); base = a * bare3 + skin * (1 - bare3); O[b] = a * (1 - q) + (base * (1 - al) + strand * al) * q
    return Image.fromarray((np.clip(O, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8))


if __name__ == '__main__': kv = dict(x.split('=') for x in sys.argv[3:]); hairline(Image.open(sys.argv[1]), **{k: float(v) for k, v in kv.items()}).save(sys.argv[2])
