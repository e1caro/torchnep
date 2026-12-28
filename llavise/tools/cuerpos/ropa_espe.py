# Espe's clothes, painted again: a jacket of waxed cotton without burnt folds, a black jersey that closes the neck, work trousers and ribbed wool socks.   python ropa_espe.py <arrays in> <arrays out>
import shutil, sys
from scipy.ndimage import gaussian_filter as G, grey_closing, binary_dilation, median_filter
from PIL import Image
from malla import *
src, dst = sys.argv[1:3]; p = load(src, 'body'); C = np.asarray(Image.open(src + '/body_c.png').convert('RGB')).astype(F32); NM = np.asarray(Image.open(src + '/body_n.png').convert('RGB')).astype(F32); S = C.shape[0]; tri, bar = raster(p.uv, p.idx, S, .75); on = tri >= 0; at = np.nonzero(on)[0]; P = np.zeros((S * S, 3), F32); P[at] = mixv(p.pos, p.idx, tri[at], bar[at]); on = on.reshape(S, S); P = P.reshape(S, S, 3); x, y, z = P[..., 0], P[..., 1], P[..., 2]
yy, xx = np.mgrid[:S, :S]; u, v = (xx + .5) / S, (yy + .5) / S; r, g, b = C[..., 0], C[..., 1], C[..., 2]; hi, lo = C.max(-1), C.min(-1); L = C @ np.array([.3, .59, .11], F32); sat = (hi - lo) / np.maximum(hi, 1)
rng = np.random.default_rng(5); st = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1)); lab = np.vectorize(lambda i: i)
def noise(scale, seed):                                                                          # soft noise in space, not on the picture: no seams
    R = np.random.default_rng(seed).random((32, 32, 32)).astype(F32); q = P * scale; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for c in (0, 1):
            for e in (0, 1): o = o + R[(i[..., 0] + a) % 32, (i[..., 1] + c) % 32, (i[..., 2] + e) % 32] * np.abs(1 - a - f[..., 0]) * np.abs(1 - c - f[..., 1]) * np.abs(1 - e - f[..., 2])
    return o
def solid(m, s=2.2): return st(.42, .58, G(m.astype(F32), s) / np.maximum(G(on.astype(F32), s), .05))    # a class of pixels with its stairs smoothed away
isl = islands(len(p.pos), p.idx)[p.idx[:, 0]]; I = np.full(S * S, -1); I[at] = isl[tri[at]]; I = I.reshape(S, S)
ochre = (r > g * 1.2) & (g > b * 2.2) & (r > 70); leg = ((u < .304) | (u > .697)) & (v > .56) & on; sock = leg & (v > .8575); hand = abs(x) > .555; shoe = on & ((y < .13) & ~sock | (u > .187) & (u < .331) & (v < .273)); shoe |= on & (((v > .527) & (v < .552) & (u < .2)) | ((u > .9) & (v > .527) & (v < .542)) | ((u > .716) & (u < .755) & (v > .114) & (v < .21)))
share = {i: ochre[I == i].mean() for i in np.unique(I) if i >= 0}; jacket = np.isin(I, [i for i, s in share.items() if s > .25]) & ~leg & ~hand & ~shoe; chart = lambda *r: np.isin(I, [i for i in share if (lambda q: q[0] > r[0] and q[1] > r[1] and q[2] < r[2] and q[3] < r[3])((u[I == i].min(), v[I == i].min(), u[I == i].max(), v[I == i].max()))])      # the charts that fit in a rectangle of the picture
jersey = chart(.36, .75, .64, .82) | chart(.45, .465, .55, .53) | chart(.37, 0, .63, .07); lapel = chart(.42, .34, .58, .47); jacket &= ~jersey
out = C.copy(); put = lambda m, c: out.__setitem__(slice(None), out * (1 - m[..., None]) + np.asarray(c, F32) * m[..., None])
fine = L / np.maximum(G(L, 5), 6); fine = np.clip(fine, .55, 1.35); w1, w2, w3 = noise(9, 1), noise(34, 2), noise(140, 3)
# ---- the jacket
lime = jacket & (g > r * .98) & (g > b * 1.6) & (g > 90); white = jacket & (sat < .3) & (L > 95); band = solid(lime | white, 2.5); wh = solid(white, 2.5) * band
thin = grey_closing(L, 11) - L; box = (abs(u - .5) < .009) & (v > .52) | ((abs(u - .5) > .055) & (abs(u - .5) < .115) & (v > .55) & (v < .66)) | lapel       # zips and pockets keep their paint; black smears do not
dark = solid((thin > 24) & (L < 75) & box, .8); metal = jacket & (sat < .35) & (L > 60) & box & ~white; keep = np.clip(np.maximum(dark, solid(binary_dilation(metal & binary_dilation(thin > 24, iterations=3), iterations=2) & box, .8)), 0, 1) * (1 - band)
from scipy.ndimage import label
q, n = label(dark > .5); size = np.bincount(q.ravel()); dark = dark * G((size[q] > 260).astype(F32), .8); dark[q == 0] = 0; keep = np.where(lapel | (abs(u - .5) < .009), keep, np.clip(G(dark, 1.0), 0, .8)) * (1 - band)
smear = G((jacket & (L < 48) & ~box).astype(F32), 2.5); fine = fine * (1 - np.clip(smear * 6, 0, 1)) + np.clip(smear * 6, 0, 1)
base = np.array([186, 124, 38], F32); worn = np.array([206, 152, 74], F32); deep = np.array([150, 94, 26], F32); t = st(.35, .8, w1 * .6 + w2 * .4)[..., None]; o = base * (1 - .45 * t) + deep * .45 * t; k = st(.55, .85, w2 * .5 + w3 * .5)[..., None]; o = o * (1 - .22 * k) + worn * .22 * k; o = o * (fine ** .75)[..., None] * (.96 + .08 * w3[..., None])
grime = st(.10, .0, abs(y - .93) + .0) * .25 + st(.50, .56, abs(x)) * .22; o = o * (1 - grime[..., None] * np.array([.55, .62, .7]))    # cuffs and hem, where hands and bench touch
J = jacket.astype(F32) * (1 - keep); put(J, o); tape = np.array([188, 190, 192], F32) * (np.clip(L / np.maximum(G(L, 6), 6), .7, 1.2) ** .8)[..., None]; limec = np.array([176, 196, 36], F32) * (fine ** .5)[..., None]; put(band * jacket, limec); put(wh * jacket, tape)
# ---- the jersey: everything else that shows inside the neck
jer = solid(jersey, 1.0) * jersey; dress = np.array([25, 27, 32], F32) * (.9 + .2 * w3[..., None]) * (fine ** .6)[..., None]; put(jer * on, dress)
# ---- the trousers
tr = leg & ~sock; canvas = np.array([52, 57, 68], F32); fade = np.array([82, 86, 94], F32); knee = np.exp(-((y - .50) / .10) ** 2) * st(-.01, .05, z) * .5 + np.exp(-((y - .82) / .09) ** 2) * st(0, -.06, z) * .3; k = np.clip(knee * (.5 + w2) + .22 * st(.5, .85, w1), 0, .75)[..., None]; o = (canvas * (1 - k) + fade * k) * (fine ** .8)[..., None] * (.93 + .14 * w3[..., None]); o = o * (1 - .35 * st(.47, .42, y)[..., None] * w1[..., None]); put(tr.astype(F32), o)
# ---- the socks: stripes at the heights where they were, wool in ribs
for s in (1, -1):
    m = sock & (x * s > 0); col = (sat > .4) & m; ang = np.zeros_like(x); c0 = np.median(x[m]), np.median(z[m]); ang = np.arctan2(x - c0[0], z - c0[1]); rib = .5 + .5 * np.cos(ang * 44); f = solid(col, 3.0); hue = np.array([18, 104, 62], F32) if (g[col] > r[col]).mean() > .5 else np.array([158, 26, 34], F32); wool = np.array([206, 200, 186], F32); o = (wool * (1 - f[..., None]) + hue * f[..., None]) * (.70 + .34 * rib[..., None]) * (.92 + .16 * w3[..., None]); o *= (1 - .35 * st(.2, .13, y))[..., None]; put(m.astype(F32), o)
out[~on] = 0; out = spread(np.clip(out, 0, 255), on)                                             # gaps between the charts hold the colour of their edge
# ---- relief: the socks lose their plastic creases and gain ribs; the jacket's folds stay, softer where they were only shine
a, bb = np.nonzero(sock); q = a * S + bb; T, B, n = frames(p.pos, p.nrm, p.uv, p.idx, tri[q], bar[q]); s = NM[a, bb] / 127.5 - 1; s[:, 1] *= -1; s[:, :2] *= .28
for sg in (1, -1):
    i = np.nonzero(P[a, bb, 0] * sg > 0)[0]; X = P[a[i], bb[i]]; c0 = np.median(X[:, 0]), np.median(X[:, 2]); d = np.column_stack([X[:, 0] - c0[0], np.zeros(len(i)), X[:, 2] - c0[1]]); R = np.linalg.norm(d, axis=1) + 1e-6; an = np.arctan2(d[:, 0], d[:, 2]); tn = np.column_stack([d[:, 2], np.zeros(len(i)), -d[:, 0]]) / R[:, None]; sl = -.0009 * 44 * np.sin(an * 44) / R; g3 = tn * sl[:, None]; s[i, 0] -= (g3 * T[i]).sum(1); s[i, 1] -= (g3 * B[i]).sum(1)
s /= np.linalg.norm(s, axis=1, keepdims=True); s[:, 1] *= -1; N2 = NM.copy(); N2[a, bb] = s * 127.5 + 128; j = (jacket & ~hand); d = N2[j] / 127.5 - 1; low = np.stack([G(N2[..., i] / 127.5 - 1, 14) for i in range(2)], -1)[j]; d[:, :2] -= low * .35; d /= np.linalg.norm(d, axis=1, keepdims=True); N2[j] = d * 127.5 + 128
if dst != src:
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(src):
        if not f.endswith('.png'): shutil.copy(f'{src}/{f}', f'{dst}/{f}')
Image.fromarray(np.uint8(out + .5)).save(dst + '/body_c.png'); Image.fromarray(np.uint8(np.clip(N2, 0, 255))).save(dst + '/body_n.png'); print('painted', dst)
