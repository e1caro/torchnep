"""Photographs of skin come over from the heads of today (Microsoft Rocketbox, MIT) to the common picture: the common mesh is laid on the old head as closely as it goes, and each pixel asks the old head for its colour.
    python -B piel_foto.py names...    -> <workshop>/foto/<name>.npz: c (S,S,3) linear colour, ok (S,S) how far it can be trusted (0 where the old head had hair, or its eye)"""
import sys
from scipy.spatial import cKDTree
from ajusta import fit, place
from amolda import bend, nearest
from comun import *
from lienzo import *

ORIG = os.environ.get('ORIG', os.path.expanduser('~/Apps/llavise-tools/esculpir/orig')); S = 2048
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)


def bilin(im, u, v):
    h, w = im.shape[:2]; x, y = np.clip(u * w - .5, 0, w - 1.001), np.clip(v * h - .5, 0, h - 1.001); a, b = x.astype(int), y.astype(int); f, g = (x - a)[:, None], (y - b)[:, None]; return im[b, a] * (1 - f) * (1 - g) + im[b, a + 1] * f * (1 - g) + im[b + 1, a] * (1 - f) * g + im[b + 1, a + 1] * f * g


def lay(I, name):
    root = ORIG if os.path.isdir(f'{ORIG}/h_{name}') else None; h = Hoy(name, root); f = fit(I, h, 1.5, say=False); X = place(I, f)
    for soft, most in ((60, 9.), (22, 14.)): X = bend(I, X, h, soft=soft, reach=14., most=most)
    return h, X


def photo(I, L, name):
    h, X = lay(I, name); z = np.load(TALLER + '/malla.npz'); t = z['ft'][:, None]; P = X[z['fa']] * (1 - t) + X[z['fb']] * t; y, x = np.nonzero(L.zone == 0); q = L.of(P)[y, x]; T = h.tri[h.skin[h.tri].all(1)]; c, j, w = [], [], []
    for a in range(0, len(q), 200000): r = nearest(h.pos, T, q[a:a + 200000], k=10); c.append(r[0]); j.append(r[1]); w.append(r[2])
    c, j, w = map(np.concatenate, (c, j, w)); uv = (h.uv[T[j]] * w[..., None]).sum(1); im = lin(np.asarray(Image.open(h.dir + '/head_c.png').convert('RGB')) / 255.).astype(F32); col = np.zeros((S, S, 3), F32); col[y, x] = bilin(im, uv[:, 0], uv[:, 1]); d = np.zeros((S, S), F32); d[y, x] = np.linalg.norm(c - q, axis=1)
    lum = col @ np.array([.2126, .7152, .0722], F32); on = L.zone == 0; ref = np.median(lum[on & (d < 2)]); s = blur(lum, 5, on); red = blur(col[..., 0] / np.maximum(col[..., 2], 1e-3), 6, on); ok = on & (d < 6) & (s > .42 * ref); ok = nd.binary_erosion(nd.binary_opening(ok, iterations=3), iterations=9)
    print(name, 'mean', col[on & ok].mean(0).round(3), 'covers', round(ok.sum() / on.sum(), 2), 'gap', d[on].mean().round(2)); return col, ok, d


if __name__ == '__main__':
    I = Ict(); L = Lienzo(S); os.makedirs(TALLER + '/foto', exist_ok=True)
    for n in sys.argv[1].split(','): c, ok, d = photo(I, L, n); np.savez_compressed(f'{TALLER}/foto/{n}.npz', c=c.astype(np.float16), ok=ok)
