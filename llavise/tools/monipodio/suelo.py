"""The brick floor of Monipodio's courtyard: two pictures that repeat and one that does not.

  python suelo.py <out folder> [size]

  suelo_c.webp   colour of a herringbone of worn, scrubbed bricks, 2.24 m a side (8 x 16 bricks of 28 x 14 cm), dry
  suelo_h.webp   normal x, normal y in r and g, height in b (0 the mortar, 1 the highest brick): where the water stays
  suelo_m.webp   the whole floor, 8.4 x 7.6 m, once: r how wet, g the strokes of the mop, b how worn or stained
Everything is drawn here with numpy; nothing is taken from a photograph."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt, map_coordinates

out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
R = np.random.default_rng(1613); U = 16                     # the picture is 16 x 16 units of 14 cm
W = lambda a, s: G(a, s, mode='wrap')

def noise(n, beta, seed, lo=1, hi=1e9):
    """Noise that repeats, with power 1/f^beta between lo and hi waves a side."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:, None] * n, np.fft.rfftfreq(n)[None] * n); f[0, 0] = 1
    a = f ** (-beta / 2) * ((f >= lo) & (f <= hi)); a[0, 0] = 0
    x = np.fft.irfft2(a * np.exp(2j * np.pi * r.random(f.shape)), s=(n, n)); return x / x.std()

# ---- which brick each point belongs to, and where in it. A herringbone of 2 x 1 bricks: along each row of units the pattern H H V V shifts by one.
y, x = np.mgrid[0:N, 0:N] / N * U
wob = 0.035; xw = x + wob * noise(N, 3, 1, 2, 40); yw = y + wob * noise(N, 3, 2, 2, 40)     # nobody laid it with a laser
i, j = np.floor(xw).astype(int), np.floor(yw).astype(int); k = (i - j) % 4
# k 0,1: a brick lying along x that starts at the unit with k = 0; k 2,3: along y: starts (top) at k = 3
hor = k < 2; bx = np.where(hor, i - k, i); by = np.where(hor, j, j - (3 - k))
u = np.where(hor, xw - bx, yw - by); v = np.where(hor, yw - by, xw - bx)                      # u 0..2 along the brick, v 0..1 across
bid = (bx % U) + U * (by % U); T = lambda f: f[bid]
n = U * U
gap = 0.021 + 0.017 * T(R.random(n)); du = np.minimum(u, 2 - u) - gap; dv = np.minimum(v, 1 - v) - gap
d = np.minimum(du, dv) + 0.0085 * noise(N, 2.9, 3, 10, 300)                                   # to the brick's edge, in units
cor = np.hypot(np.maximum(0.1 - du, 0), np.maximum(0.1 - dv, 0)); d = np.where((du < 0.1) & (dv < 0.1), 0.1 - cor + 0.008 * noise(N, 2.9, 4, 10, 300), d)
brick = np.clip(d / 0.018, 0, 1); brick = brick * brick * (3 - 2 * brick)
# ---- height, metres: a worn cushion, a lean of its own, hollows where people and pails have been, pores
cush = 1 - np.exp(-np.maximum(d, 0) / 0.085)
lean = (T(R.normal(0, 1, n)) * (u - 1) * 0.6 + T(R.normal(0, 1, n)) * (v - .5)) * 0.0011
h = 0.0062 * cush + lean + T(R.normal(0, 0.0007, n)) + 0.00042 * noise(N, 2.6, 5, 6, 200) + 0.00012 * noise(N, 1.2, 6, 80, 900)
worn = T(R.random(n)) < 0.3; h -= worn * 0.0013 * np.exp(-(((u - 1 - T(R.normal(0, .3, n))) / .7) ** 2 + ((v - .5 - T(R.normal(0, .12, n))) / .36) ** 2))
chips = noise(N, 2.4, 7, 20, 300); ch = np.clip((chips - 2.05) * 2, 0, 1) * np.clip(1 - np.maximum(d, 0) / 0.2, 0, 1); h -= 0.0022 * ch
pores = np.clip(noise(N, 0.6, 8, 150, 700) - 2.7, 0, 1); h -= 0.0006 * W(pores, 0.7)
mort = -0.0008 + 0.00035 * noise(N, 1.6, 9, 40, 900)
H = h * brick + mort * (1 - brick)
px = 0.14 * U / N; gy, gx = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * px), (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * px)
nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nx, ny = -gx * nz, gy * nz                           # y of the picture runs down, v of the texture up
lo, hi = np.percentile(H, 0.3), np.percentile(H, 99.7); H01 = np.clip((H - lo) / (hi - lo), 0, 1)
ao = np.clip(1 + (H - W(H, N / 160)) * 90, 0.35, 1.05) * np.clip(1 + (H - W(H, N / 500)) * 120, 0.6, 1.04)
# ---- colour, sRGB 0..1. Red ochre: 'parecia que vertia carmin de lo mas fino'
pal = np.array([[148, 58, 42], [160, 66, 46], [136, 48, 38], [170, 78, 54], [122, 42, 36], [152, 52, 36], [178, 92, 64], [110, 40, 38]]) / 255
pick = R.choice(8, n, p=[.2, .2, .17, .12, .1, .13, .04, .04]); col = pal[pick][bid] * (1 + T(R.normal(0, .05, n)))[..., None]
fire = np.clip((noise(N, 2.8, 10, 3, 60) + T(R.normal(0, .8, n))) * .5, -1, 1); col *= (1 + .10 * fire)[..., None]
core = np.exp(-np.maximum(d, 0) / 0.12); col *= (1 - .16 * core)[..., None]                    # the edges took more fire
grain = noise(N, .7, 11, 100, 1000); col *= (1 + .035 * grain)[..., None]
spk = noise(N, .9, 12, 60, 420); col = np.where((spk > 2.9)[..., None], col * .55 + .02, col); col = np.where((spk < -3.1)[..., None], col * .6 + np.array([.36, .27, .2]) * .5, col)   # grit, crumbs of lime
rub = np.clip(cush * 1.1 - .55 + .22 * noise(N, 2, 13, 4, 80), 0, 1); col = col * (1 - .16 * rub[..., None]) + np.array([196, 104, 76]) / 255 * .16 * rub[..., None]
mc = np.array([150, 118, 96]) / 255 * (1 + .07 * noise(N, 1.4, 14, 20, 900) + .05 * noise(N, 2.4, 15, 2, 20))[..., None]; mc = mc * (1 - .38) + np.array([120, 52, 40]) / 255 * .38
C = col * brick[..., None] + mc * (1 - brick[..., None]); C *= (.35 + .65 * ao)[..., None]
C = np.clip(C, 0, 1)
im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
im(C).save(f'{out}/suelo_c.webp', quality=82, method=6)
im(np.dstack([nx * .5 + .5, ny * .5 + .5, H01])).save(f'{out}/suelo_h.webp', quality=88, method=6)

# ---- the floor as a whole, 8.4 x 7.6 m: 1024 x 928
w, hh = 1024, 928; yy, xx = np.mgrid[0:hh, 0:w]; X, Y = xx / w * 8.4, yy / hh * 7.6; pad = lambda s, b, lo=1, hi=1e9: noise(1024, b, s, lo, hi)[:hh, :w]
e = np.minimum(np.minimum(X, 8.4 - X), np.minimum(Y, 7.6 - Y)) + .09 * pad(20, 2.4, 2, 90)
wet = np.clip(e / .16, 0, 1) ** .8                                                              # it stops, with a drawn edge, before the paper
dry = np.clip((pad(21, 3.2, 2, 30) - 1.35) * 1.3, 0, 1); wet *= 1 - .55 * dry
# the mop: arcs a metre and a half wide, one over another, walking backwards from the north to the south
mop = np.full((hh, w), .5); film = np.full((hh, w), .5)
for q in range(64):
    row, c = divmod(q, 8); cx = .4 + c * 1.1 + R.normal(0, .25) + (row % 2) * .5; cy = -.3 + row * .98 + R.normal(0, .2); th = R.normal(0, .5); ra = R.uniform(.95, 1.5)
    dx, dy = X - cx, Y - cy; px_, py_ = dx * np.cos(th) - dy * np.sin(th), dx * np.sin(th) + dy * np.cos(th); r = np.hypot(px_, py_ * R.uniform(.9, 1.15)); a = np.arctan2(px_, py_)
    m = np.exp(-(((r - ra) / .27) ** 4)) * np.clip((R.uniform(.7, 1.2) - abs(a)) * 2.2, 0, 1); s = np.interp(r * 80 + a * 4, np.arange(400), G(np.random.default_rng(q).normal(0, 1, 400), 1.1)); mop = mop * (1 - m) + m * (.5 + .26 * s); film = film * (1 - .8 * m) + m * .8 * R.uniform(.1, 1)
puddle = np.clip((pad(22, 3.4, 2, 40) + .25 * pad(23, 2.6, 8, 90) - .62) * 1.9, 0, 1) * np.clip(e / .5, 0, 1); wet = np.clip(wet * (.62 + .12 * film) + .4 * puddle, 0, 1)
stain = np.clip(.5 + .17 * pad(24, 2.8, 2, 80) + .1 * pad(25, 1.8, 10, 300), 0, 1)
im(np.dstack([wet, mop, stain])).save(f'{out}/suelo_m.webp', quality=86, method=6)
if len(sys.argv) > 3: im(C[:900, :900]).save(sys.argv[3] + '_c.png'); im(np.dstack([H01] * 3)[:900, :900]).save(sys.argv[3] + '_h.png'); im(np.dstack([wet, mop, stain])).save(sys.argv[3] + '_m.png')
