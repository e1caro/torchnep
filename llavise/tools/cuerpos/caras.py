# Small faults of the painted faces, put right in the dense set: hair paint on the ears, a pale rim round the hair, specks under the eyes, hair on the nape below the haircut.
from denso import *
from scipy.ndimage import gaussian_filter as blur, median_filter
Y = np.array([.3, .59, .11])
def soft(a, s): return np.dstack([blur(a[..., i], s) for i in range(a.shape[2])])
def fill(c, good, s):
    """Each pixel, from the good ones around it."""
    A, W = c.mean((0, 1)) * 0, 0
    for k, q in ((1, 1), (3, .02), (9, .0004)): A = A + q * soft(c * good[..., None], s * k); W = W + q * blur(good.astype(float), s * k)      # near ones first, far ones where there are none
    return A / (W[..., None] + 1e-7)
def ears(S):
    v, u = np.mgrid[0:S, 0:S] / S; o = np.zeros((S, S))
    for x in (.238, .762): o = np.maximum(o, 1 - st(.85, 1.12, np.sqrt(((u - x) / .05) ** 2 + ((v - .352) / .072) ** 2)))
    return o
def clean(name, c, p):
    """name: h_maese...; c: its colours, S x S x 3, 0..255; p: the piece they are painted on"""
    if name not in ('h_maese', 'h_tieso', 'h_nino', 'h_espe'): return c
    S = c.shape[0]; c = c.astype(float); lum = c @ Y; sat = (c[..., 0] - c[..., 2]) / (lum + 8); v, u = np.mgrid[0:S, 0:S] / S; face = v < .7
    if name in ('h_maese', 'h_tieso'):                                                           # the ear of a head that has it bare, in the tone of this skin
        q = 'orig/h_nino/head_c.png'; e = np.asarray(Image.open(q).convert('RGB').resize((S, S), Image.LANCZOS)).astype(float); skin = (sat > .42) & (lum > 70) & face & (abs(u - .5) < .3) & (v > .2) & (v < .5); m = ears(S); a = c[skin].mean(0); b = e[skin].mean(0); e = np.clip(e * (a / b), 0, 255); k = m; c = c * (1 - k[..., None]) + e * k[..., None]
    if name == 'h_tieso':                                                                        # grey hair with a white outline: the outline takes the grey of the hair behind it
        lum = c @ Y; sat = (c[..., 0] - c[..., 2]) / (lum + 8); hair = (sat < .30) & face & (v < .47) & (ears(S) < .3); inside = hair & (blur(hair.astype(float), S / 130) > .93); base = fill(c, inside, S / 60); near = blur(inside.astype(float), S / 60) > .02; t = st(1.15, 1.7, (lum + 6) / (base @ Y + 6)) * hair * near * (1 - st(.90, .99, blur(hair.astype(float), S / 90))); t = blur(t, S / 1600)[..., None]; c = c * (1 - t) + base * (.55 + .45 * np.clip(lum / (blur(lum, S / 200) + 1), .5, 1.6))[..., None] * t
    if name == 'h_nino':
        w = slice(int(.25 * S), int(.42 * S)), slice(int(.33 * S), int(.67 * S)); q = c[w]; med = np.dstack([median_filter(q[..., i], size=int(S / 120) | 1) for i in range(3)]); red = lambda a: (a[..., 0] - a[..., 1]) / (a @ Y + 8); k = np.clip(blur(st(.05, .12, red(med) - red(q)), S / 1200) * 1.8, 0, 1) * st(.253, .27, v[w]) * (1 - st(.40, .415, v[w])) * (1 - ((abs(u[w] - .5) < .022) & (v[w] > .345))); c[w] = q * (1 - k[..., None]) + med * k[..., None]
    if name == 'h_espe':
        tri, bar = raster(p.uv, p.idx, S, .75); on = np.nonzero(tri >= 0)[0]; f = p.idx[tri[on]]; b = np.column_stack([1 - bar[on].sum(1), bar[on]]); P = sum(p.pos[f[:, i]] * b[:, i:i + 1] for i in range(3)); y = np.full(S * S, 9.); z = np.zeros(S * S); y[on] = P[:, 1]; z[on] = P[:, 2]; y, z = y.reshape(S, S), z.reshape(S, S); skin = (lum > 75) & (sat > .4) & face & (y < 9); tone = fill(c, skin & (v > .45), S / 50); rng = np.random.default_rng(3); n = blur(rng.normal(size=(S, S)), (S / 90, S / 700)); n = n / n.std(); k = (1 - st(NAPE - .006, NAPE + .006, y + n * .0035)) * (1 - st(-.040, -.010, z + n * .003)); k = k[..., None] * (1 - st(75, 110, lum))[..., None]; c = c * (1 - k) + tone * k * (.93 + .05 * n.clip(-1.5, 1.5) / 1.5)[..., None]
    return np.clip(c, 0, 255)
NAPE = 1.513                                                                                     # the head has the volume of the bob down to here; under it, bare neck
