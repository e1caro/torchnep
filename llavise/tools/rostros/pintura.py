"""Step 5: skin. Colour without light, relief, roughness, all on the common picture, so that whatever is said once (a wrinkle, a brow, a freckled nose) falls in the same place on every face.
Places are given on the middle face of ICT, in mm from the point between the eyes: x to the person's left, y up.
    python -B pintura.py names... [size]    -> <workshop>/piel/<name>/: c.png colour, h.npy relief in mm, g.png roughness, s.npz masks"""
import sys
from PIL import ImageDraw
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
from acaba import Persona, unit
from comun import *
from lienzo import *
from malla import EC
from piel_foto import lin, srgb
from gente import GENTE

S = 2048
A3 = lambda *v: np.array(v, F32)


def ears(M, use):
    """Which points of the middle head belong to an ear, 0 to 1: what stands out of the side of the head as it would run without one, and the hollow in the middle."""
    from scipy.interpolate import RBFInterpolator
    from scipy.spatial import Delaunay
    o = np.zeros(len(M)); u = np.zeros(len(M), bool); u[use] = 1
    for sg in (1, -1):
        P = M * [sg, 1, 1]; x, y, z = P.T; wide = u & (z > -150) & (z < 5) & (y > -100) & (y < 75) & (x > 40); box = wide & (z > -125) & (z < -22) & (y > -72) & (y < 42); q = np.flatnonzero(wide & ~box); q = q[np.unique(P[q].round(2), axis=0, return_index=True)[1]]
        i = np.flatnonzero(box); d = x[i] - RBFInterpolator(P[q][:, 1:], x[q], smoothing=5, neighbors=80)(P[i][:, 1:]); c = np.c_[np.arctan2(x[i], z[i] + 62) * 70, y[i]]; hull = Delaunay(c[d > 2.2]); o[i] = np.maximum(step(1., 2.4, d), (hull.find_simplex(c) >= 0) & (c[:, 0] < 119))
    return o


class Cuadro:
    """The canvas: where each pixel is on the middle face, and brushes."""
    def __init__(s, S=2048):
        s.S = S; s.L = L = Lienzo(S); I = s.I = Ict(); z = np.load(TALLER + '/malla.npz'); M = I.mean - [0, 36.0158, 79.823]; t = z['ft'][:, None]; s.M = M[z['fa']] * (1 - t) + M[z['fb']] * t; s.uv = z['fuv']; T = np.concatenate([z['fina_face'], z['fina_head']]); s.N = normals(s.M, T); s.X = L.of(s.M); s.face = L.zone == 0; s.skin = (L.zone == 0) | (L.zone == 1); n = L.of(s.N); s.n = n
        m = np.unique(z['fina_face']); ey = [M[a:b].mean(0) for a, b in ((21451, 22221), (23021, 23791))]; r = np.min([np.linalg.norm(s.M[m] - e, axis=1) for e in ey], 0); lips = np.linalg.norm((s.M[m] - [0, -70, 20]) * [.6, 1, .9], axis=1)
        k = (s.N[m][:, 2] > .02) & ~((r < 16.2)) & (s.M[m][:, 1] > -150); front = m[k]; keep = visible(s.M, z['fina_face'], front); s.front = LinearNDInterpolator(s.M[front[keep]][:, :2], s.uv[front[keep]] * S - .5)
        k = (s.M[m][:, 1] > -200) & (np.abs(s.M[m][:, 0]) > 20) | (s.M[m][:, 1] < -112); q = m[k]; q = q[visible(s.M, z['fina_face'], q, True)]; s.side = LinearNDInterpolator(cyl(s.M[q]), s.uv[q] * S - .5)
        s.oreja = L.of(ears(s.M, np.unique(T))); s.oreja = np.clip(nd.gaussian_filter(np.where(s.skin, s.oreja, 0), 3) * 1.3, 0, 1)
        s.px = np.linalg.norm(L.slope(s.M, s.N)[0], axis=2) / S                                # mm to a pixel
        lm = lambda *k: spline(M[I.lm[list(k)]][:, :2], 14); up, lo = lm(48, 49, 50, 51, 52, 53, 54), lm(54, 55, 56, 57, 58, 59, 48); s.lipline = np.concatenate([up, lo]); s.lips = s.poly(s.lipline, .55) * (np.abs(s.X[..., 1] + 70) < 20) * (s.X[..., 2] > 8)
        iu, il = I.lm[[61, 62, 63]], I.lm[[65, 66, 67]]; s.eyes = np.array([[31.16, 0, 0], [-31.16, 0, 0]]); d = np.min([np.linalg.norm(s.X - e, axis=2) for e in s.eyes], 0); s.ball = d

    def uvs(s, p, side=False):
        p = np.atleast_2d(np.asarray(p, float)); return (s.side if side else s.front)(p)

    def poly(s, pts, soft):
        """Inside of a closed line on the face, soft by so many mm at its edge."""
        q = s.uvs(pts); q = q[np.isfinite(q).all(1)]; k = 2; im = Image.new('L', (s.S * k, s.S * k)); ImageDraw.Draw(im).polygon([tuple(x) for x in (q + .5) * k], fill=255); a = np.asarray(im.resize((s.S, s.S), Image.BOX), F32) / 255; return np.clip(nd.gaussian_filter(a, soft / .19), 0, 1)

    def blob(s, c, r, sym=True):
        f = lambda c: np.exp(-(((s.X - A3(*c)) / A3(*r)) ** 2).sum(2)); o = f(c); return np.maximum(o, f((-c[0], *c[1:]))) if sym and c[0] else o

    def line(s, pts, side=False, reach=9., taper=(.25, .35)):
        """Distance (mm) of every pixel near a curve, how strong the line is there (it tapers), and which pixels."""
        c = spline(np.asarray(pts, float), 24); q = s.uvs(c, side); k = np.isfinite(q).all(1); q = q[k]
        if len(q) < 4: return None
        q = dense(q); u = np.linspace(0, 1, len(q)); a, b = np.floor(q.min(0) - 60).astype(int), np.ceil(q.max(0) + 60).astype(int); a = np.maximum(a, 0); b = np.minimum(b, s.S - 1); Y, X = np.mgrid[a[1]:b[1], a[0]:b[0]]; d, j = cKDTree(q).query(np.c_[X.ravel(), Y.ravel()], distance_upper_bound=90); j = np.minimum(j, len(q) - 1); sl = (slice(a[1], b[1]), slice(a[0], b[0])); d = d.reshape(X.shape) * s.px[sl]; t = u[j].reshape(X.shape); w = step(0, taper[0], t) * step(1, 1 - taper[1], t); return sl, np.where(np.isfinite(d), d, 99.), w

    def hairs(s, roots, tips, bend, width, alpha, side=False, layers=5, seed=0):
        """Strokes from root to tip (points of the face), thinner towards the tip. -> alpha picture."""
        r = np.random.default_rng(seed); a, c = s.uvs(roots, side), s.uvs(tips, side); k = np.isfinite(a).all(1) & np.isfinite(c).all(1) & (np.linalg.norm(a - c, axis=1) < 160); a, c, bend = a[k], c[k], np.broadcast_to(bend, len(k))[k]; al = np.broadcast_to(alpha, len(k))[k]; o = np.zeros((s.S, s.S), F32)
        if not len(a): return o
        lo = np.maximum(np.floor(np.minimum(a.min(0), c.min(0)) - 8).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(a.max(0), c.max(0)) + 8).astype(int), s.S); K = 3; w, h = (hi - lo) * K; e = c - a; m = (a + c) / 2 + np.c_[-e[:, 1], e[:, 0]] * bend[:, None]; t = np.linspace(0, 1, 6)[:, None, None]; q = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t ** 2 * c; q = (q - lo + .5) * K; lay = r.integers(0, layers, len(a)); acc = np.zeros((h, w), F32)
        for l in range(layers):
            im = Image.new('L', (int(w), int(h))); D = ImageDraw.Draw(im)
            for i in np.flatnonzero(lay == l):
                for z in range(5): D.line([tuple(q[z, i]), tuple(q[z + 1, i])], fill=int(255 * al[i] * (1 - .16 * z)), width=max(1, round(width * K * (1 - .13 * z))))
            acc = 1 - (1 - acc) * (1 - np.asarray(im, F32) / 255)
        o[lo[1]:hi[1], lo[0]:hi[0]] = acc.reshape(h // K, K, w // K, K).mean((1, 3)); return o

    def noise(s, r, seed):
        """Cloudy noise, about 1 in size, blobs of r mm."""
        g = np.random.default_rng(seed); k = max(1, int(r / .19 / 4)); a = g.standard_normal((s.S // k + 1, s.S // k + 1)).astype(F32); a = nd.gaussian_filter(a, r / .19 / k / 2); a = nd.zoom(a, k, order=1)[:s.S, :s.S] if k > 1 else a[:s.S, :s.S]; return (a - a.mean()) / a.std()

    def spots(s, n, size, dens, seed, side=True, spread=.45):
        """Round spots, n of them, where dens (S,S) says. -> strength picture."""
        g = np.random.default_rng(seed); p = (dens * s.face / s.px.clip(.05) ** -2 if False else dens * s.face * s.px ** 2).ravel(); p = p / p.sum(); at = g.choice(p.size, n, p=p); o = np.zeros((s.S, s.S), F32)
        for i in at:
            y, x = divmod(int(i), s.S); r = size * np.exp(g.normal() * spread) / max(s.px[y, x], .08); R = int(3 * r + 2); a, b, c, d = max(y - R, 0), min(y + R + 1, s.S), max(x - R, 0), min(x + R + 1, s.S); Y, X = np.mgrid[a:b, c:d]; q = g.uniform(.75, 1.3); h = g.uniform(0, 3.14); u, v = (X - x) * np.cos(h) + (Y - y) * np.sin(h), -(X - x) * np.sin(h) + (Y - y) * np.cos(h); m = g.uniform(.45, 1) * np.exp(-((u / r / q) ** 2 + (v / r * q) ** 2) ** 1.5); o[a:b, c:d] = np.maximum(o[a:b, c:d], m)
        return o


def cyl(p): p = np.atleast_2d(p); return np.c_[np.arctan2(p[:, 0], p[:, 2] + 62) * 70, p[:, 1]]


def visible(P, T, idx, side=False):
    """Of these points, those not behind another part of the skin (seen from in front, or from the axis of the neck outwards)."""
    q = np.c_[cyl(P), np.hypot(P[:, 0], P[:, 2] + 62)] if side else P; c = q[T].mean(1); t = cKDTree(c[:, :2]); d, j = t.query(q[idx][:, :2], k=12); return ~((c[j][..., 2] > q[idx][:, 2:3] + 3.5) & (d < 1.6)).any(1)


def spline(p, n):
    p = np.asarray(p, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; o = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q[:-3], q[1:-2], q[2:-1], q[3:])]; return np.concatenate(o + [p[-1:]])


def dense(q):
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; x = np.arange(0, l[-1], .7); return np.c_[np.interp(x, l, q[:, 0]), np.interp(x, l, q[:, 1])]


def folds(C, g, seed):
    """The lines of a face: g['arrugas'] says how deep each family goes (mm), 0 to about 1. -> relief in mm."""
    r = np.random.default_rng(seed); H = np.zeros((C.S, C.S), F32); a = g['arrugas']; J = lambda p, k: [(x + r.normal() * k, y + r.normal() * k) for x, y in p]
    def cut(pts, deep, wide, side=False, lip=.35, both=True, jit=.5, taper=(.25, .35)):
        if deep <= 0: return
        for sg in ((1, -1) if both else (1,)):
            p = [(x * sg, y) for x, y in J(pts, jit)]; q = C.line(p, side, taper=taper)
            if q is None: continue
            sl, d, w = q; k = deep * r.uniform(.8, 1.2); H[sl] += k * w * (-np.exp(-(d / wide) ** 2) + lip * np.exp(-((d - 2.2 * wide) / (1.5 * wide)) ** 2))
    f = a.get('frente', 0)
    for i, y in enumerate((35, 43, 52, 61, 70)):
        k = f * (1, .95, .8, .55, .3)[i]; w = r.uniform(24, 40); n = 9; xs = np.linspace(-w, w, n); ph = r.uniform(0, 6); p = [(x, y - 3.2 * np.exp(-(x / 13) ** 2) + 2.2 * (abs(x) / 30) ** 2 * -1 + .9 * np.sin(x / 7 + ph)) for x in xs]; cut(p, k, r.uniform(.8, 1.15), both=False, jit=.5, taper=(.3, .3))
        for _ in range(3 if f > .2 else 1): c = r.uniform(-30, 30); l = r.uniform(7, 16); cut([(c - l, y + r.uniform(3, 6)), (c, y + r.uniform(3, 6)), (c + l, y + r.uniform(3, 6))], k * .4, .6, both=False)
    e = a.get('entrecejo', 0); cut([(6.5, 14), (7.5, 22), (9.5, 31), (10, 36)], e, .95); cut([(3, 15), (3.5, 22), (3, 29)], e * .35, .7); cut([(-8, 7.5), (0, 6), (8, 7.5)], e * .7, .9, both=False); cut([(-7, 2.5), (0, 1.5), (7, 2.5)], e * .4, .7, both=False)
    p = a.get('patas', 0)
    for i in range(7): t = np.radians(42 - 16 * i + r.uniform(-4, 4)); l = r.uniform(11, 21); x0, y0 = 50 + r.uniform(-1, 2), -1 - i * 1.1; cut([(x0, y0), (x0 + l * .5 * np.cos(t), y0 + l * .5 * np.sin(t) + .6), (x0 + l * np.cos(t), y0 + l * np.sin(t) - .8)], p * r.uniform(.5, 1), r.uniform(.5, .8), jit=.3)
    o, b = a.get('ojera', 0), a.get('ojera_w', 1); cut([(17, -8), (23, -12.5), (31, -14.5), (40, -11.5), (46, -7)], o, 1.0 * b, lip=.5 / b); cut([(16, -9), (21, -17), (29, -22.5), (38, -22)], o * .75, 1.8 * b, lip=.4 / b)
    for i in range(6): x = r.uniform(18, 42); cut([(x, -8 - r.uniform(0, 4)), (x + 4, -10 - r.uniform(0, 5)), (x + 9, -9.5 - r.uniform(0, 5))], (o * .22 + .012), .45, jit=.3)
    n = a.get('naso', 0); cut([(15.5, -40), (20.5, -46), (26, -55), (30, -65), (31, -74)], n, 1.5, lip=.55, taper=(.2, .45)); cut([(17, -41), (22, -48), (28, -58)], n * .3, .7)
    b = a.get('boca', 0); cut([(26, -73), (29, -79), (29.5, -87), (27, -95)], b, 1.2, lip=.5); cut([(-15, -89), (-7, -87), (0, -86.5), (7, -87), (15, -89)], b * .8 + .06, 1.8, both=False, lip=.3)
    for i in range(15): x = r.uniform(-21, 21); y = -58.5 - abs(x) * .32; cut([(x, y - 1), (x * 1.03, y + 2.5), (x * 1.05, y + r.uniform(3, 6))], a.get('labio', 0) * r.uniform(.5, 1), .45, both=False, jit=.2, taper=(.3, .6))
    m = a.get('mejilla', 0); cut([(42, -36), (45, -48), (45, -62), (41, -76)], m, 1.3); cut([(49, -40), (53, -54), (52, -70)], m * .6, 1.0); cut([(37, -44), (38, -54), (36, -64)], m * .45, .9)
    for i in range(int(14 * m / .3)): x, y = r.uniform(36, 60), r.uniform(-70, -20); t = r.normal(-1.1, .35); cut([(x, y), (x + 5 * np.cos(t), y + 5 * np.sin(t)), (x + 10 * np.cos(t), y + 10 * np.sin(t) + 1)], m * .3, .5)
    c = a.get('cuello', 0)
    for y, k in ((-128, .7), (-141, 1.), (-156, .8), (-168, .5)): xs = np.linspace(-62, 62, 11); cut([(x, y + 5 * np.cos(x / 40) * -1 + r.normal() * 1.2) for x in xs], c * k, 1.3, side=True, both=False, lip=.4)
    return H


def paint(name, C, P=None, say=True):
    g = GENTE[name]; seed = g['seed'] * 101; s = g['piel']; P = P or Persona(name, C.I); L, X = C.L, C.X; rnd = np.random.default_rng(seed); on = C.face; x, y, zc = X[..., 0], X[..., 1], X[..., 2]; ax = np.abs(x)
    # what the photographs give: pores, small marks, the way colour wanders; never their light
    hi = np.ones((C.S, C.S, 3), F32); mid = np.ones_like(hi); got = np.zeros((C.S, C.S), F32)
    for d in s['foto']:
        z = np.load(f'{TALLER}/foto/{d}.npz'); c = z['c'].astype(F32); ok = z['ok'] & on; b = blur(c, 14, ok); h1 = np.clip(c / np.maximum(b, 1e-3), .55, 1.5); b2 = blur(c, 95, ok); m1 = np.clip(b / np.maximum(b2, 1e-3), .6, 1.6); l = m1 @ A3(.2126, .7152, .0722); m1 = (m1 / l[..., None]) ** .8 * (l ** .22)[..., None]; w = np.clip((nd.distance_transform_edt(ok) - 16) / 40, 0, 1).astype(F32) * (1 - got); hi += (h1 - 1) * w[..., None]; mid += (m1 - 1) * w[..., None]; got += w
    grey = hi @ A3(.2126, .7152, .0722); k = 1 - got; n1 = C.noise(.45, seed + 1); hi += (k * .035 * n1)[..., None]; keep = s.get('grano', 1.); near = 1 - np.minimum(step(17.5, 21, C.ball) + step(0, 5, y), step(17, 26, C.ball) * step(8, 3, y) + step(4, 10, y))      # not round the eyes: the old lids are elsewhere
    lipz = np.clip(C.lips, 0, 1); soft = (1 - .96 * np.maximum(near, step(.1, .8, blur(lipz, 5)))); band = np.exp(-((ax - 32) / 27) ** 6 - ((y - 19.5) / 9.5) ** 4) * (zc > -20); hi = 1 + (np.where(hi < 1, hi, 1 + (hi - 1) * .6) - 1) * (keep * soft * (1 - .9 * band))[..., None]; mid = 1 + (mid - 1) * (1 - .6 * band)[..., None];      # their brows stay behind
    mid = 1 + (mid - 1) * (soft * (1 - .9 * C.blob((0, -52, 30), (16, 8, 14))))[..., None]      # nor the shade under their noses
    col = np.ones_like(hi) * A3(*s['tono']); col *= mid * hi; tint = lambda m, c: col.__imul__(1 + (A3(*c) - 1) * np.clip(m, 0, 1.5)[..., None]); lay = lambda m, c: col.__iadd__((A3(*c) - col) * np.clip(m, 0, 1)[..., None])
    B = C.blob; r = s['rojo']; red = (1.05, .80, .76)
    tint((.9 * B((0, -36, 48), (13, 12, 18)) + .7 * B((12, -42, 32), (6, 6, 12)) + .62 * B((37, -27, 16), (19, 14, 22)) + .4 * B((0, -98, 25), (15, 9, 16)) + .25 * B((0, 45, 25), (40, 22, 30))) * r * (1 + .25 * C.noise(4, seed + 2)), red); ear = (ax > 71) * step(-20, -40, zc) * (y > -45); C.ear = blur(ear.astype(F32), 6); tint(C.ear * .9 * r, (1.04, .76, .72))
    lid = np.exp(-((np.abs(ax - 31) / 19) ** 4)) * step(-7, 0, y) * step(19, 9, y) * (zc > -5); tint(lid * .45, s.get('parpado', (.97, .87, .85))); under = np.exp(-((ax - 27) / 14) ** 2 - ((y + 12.5) / 6.5) ** 2) * (zc > 0); tint(under * s['ojeras'], (.80, .72, .80)); tint(B((13, -5, 14), (6, 8, 12)) * .6 * s['ojeras'], (.80, .72, .78))
    tint(B((0, 40, 25), (50, 25, 40)) * .5, (1.0, 1.0, .95)); tint(step(-112, -135, y) * s.get('cuello', .5), (1.02, .99, .95)); tint(B((56, 25, -8), (14, 18, 18)) * .35, (.95, .96, 1.01))
    tint(np.clip(.5 + .5 * C.noise(7, seed + 3), 0, 1.4), 1 + (A3(1.02, .95, .92) - 1) * s.get('manchado', 1.)); tint(np.clip(.4 + .6 * C.noise(3, seed + 4), 0, 1.4) * .8, 1 + (A3(.97, .945, .90) - 1) * s.get('manchado', 1.)); tint(np.clip(C.noise(1.1, seed + 5), 0, 2) * .5, (1.015, .955, .945))
    v = np.abs(C.noise(5, seed + 6)); tint(np.exp(-(v / .05) ** 2) * (B((0, -34, 40), (17, 9, 20)) + .7 * B((34, -26, 16), (14, 9, 20))) * s.get('venas', 0), (1.05, .66, .66))      # broken veins
    if s.get('sol'): tint(s['sol'] * (B((0, -20, 40), (40, 26, 40)) + .7 * B((0, 50, 25), (45, 22, 40)) + .5 * step(-135, -165, y)), (1.02, .84, .78)); tint(C.spots(60, 1.5, B((45, 20, 10), (40, 40, 40)) + .4 * step(20, 60, y), seed + 7) * s['sol'], (.66, .52, .44))
    if s.get('pecas'): n, k = s['pecas']; f = C.spots(n, .42, (B((25, -22, 25), (24, 13, 40)) + .8 * B((0, -20, 40), (16, 12, 30)) + .12) * (C.ball > 17), seed + 8); lay(f * k, np.array(s['tono']) * A3(.56, .42, .34)); f2 = C.spots(n // 2, .28, (B((30, -20, 25), (34, 22, 40)) + .15) * (C.ball > 17), seed + 9); lay(f2 * k * .7, np.array(s['tono']) * A3(.62, .5, .42))
    H = np.zeros((C.S, C.S), F32); lun = C.spots(s.get('lunares', 6), .62, (zc > -30) * (C.ball > 18) * (lipz < .1) * 1., seed + 10, spread=.3)
    for a, b, r, *h in s.get('marcas', ()): q = np.exp(-((C.X[..., 0] - a) ** 2 + (C.X[..., 1] - b) ** 2) / r ** 2) ** 1.5 * (C.X[..., 2] > 0) * C.face; lun = np.maximum(lun, q); H += q * (h[0] if h else 0)      # moles that belong to somebody, some of them raised (mm)
    lay(lun * .8, (.085, .042, .028)); H += lun * .12
    if s.get('viruelas'): n, k = s['viruelas']; pit = C.spots(n, .85, (B((38, -30, 14), (18, 18, 24)) + .5 * B((0, 40, 25), (35, 14, 30)) + .35 * B((40, -70, 8), (16, 16, 26))) * (C.ball > 21) * (lipz < .05), seed + 13, spread=.35); H -= pit * k; tint(pit * .5, (.93, .84, .80))      # pocks
    # lips
    q = C.noise(.55, seed + 11); along = np.exp(-((x / 24) ** 4)); ang = np.interp(ax, [0, 26], [0, 26]); lines = lipcracks(C, seed + 12); lc = np.array(s['labios'], F32); full = lipz * (1 - .35 * step(-6, 0, np.abs(y + 70) * -1 - 0) * 0); lay(full * s.get('labio_k', .78), lc); tint(lipz * lines * .55, (.76, .70, .70)); tint(lipz * np.clip(q, 0, 2) * .3, (1.08, 1.04, 1.04)); tint(np.exp(-((y + 70 + .012 * x * x * .0) / 1.6) ** 2) * lipz * .8, (.72, .55, .55)); rim = np.clip(blur(lipz, 7) * (1 - lipz) * 3, 0, 1); tint(rim * .35, (1.05, 1.04, 1.03))
    m = s.get('pintada')      # who paints: lids, cheeks, line of the eye, lipstick a little beyond the lip
    if m:
        e = np.exp(-((ax - 32) / 16) ** 4) * step(-1, 2.5, y) * step(m.get('hasta', 15), 8, y) * (zc > -8) * (.86 + .14 * C.noise(.5, seed + 71)); c, k = m['parpado']; lay(e * k, c); c, k = m['colorete']; r0 = B((47, -30, 6), (17, 10, 26)); tint(r0 * k, c)
        out = step(.10, .34, blur(lipz, m.get('fuera', 5))) * step(9, 12, zc + 0 * x); lay(out * (1 - lipz) * m.get('carmin', .8), np.array(s['labios'], F32) * 1.06); rag = C.ball; lay(step(18.5, 17.7, rag) * step(16.7, 17.1, rag) * (step(-1.5, 1, y) + .55 * step(1, -1.5, y) * step(26, 42, ax)) * m.get('raya', .7), (.018, .013, .013))
    # hidden or wet places
    d = C.ball; wet = step(17.2, 16.0, d); tint(step(18.6, 16.6, d) * .8, (1.02, .76, .74)); lay(wet * .8, (.50, .235, .20)); nost = B((6.5, -44, 30), (4.6, 4.2, 8)) * step(.2, -.6, C.n[..., 1]) + step(35, 25, zc) * B((6, -40, 24), (6, 8, 10)); tint(nost, (.62, .36, .32)); inn = (np.abs(y + 70) < 9) * step(12, 6, zc) * (ax < 24) * 1.; lay(inn, (.28, .10, .09))
    # beard, shaven
    if s.get('barba'): beard(C, col, H, s['barba'], seed + 20, lay, tint, lipz)
    # brows
    e = s['cejas']; sh, st, wh = brows(C, e, seed + 30); lay(sh * e.get('sombra', .35), np.array(s['tono']) * A3(.42, .36, .32)); lay(st, e['color']); st = np.maximum(st, wh); H += .10 * st + .05 * sh
    if e.get('canas'): lay(wh * .9, e['canas'][1])
    # scars
    for c in s.get('cicatrices', ()):
        q = C.line(c['p'], c.get('lado', False), taper=(.2, .2))
        if q: sl, dd, w = q; k = w * np.exp(-(dd / c['w']) ** 2); H[sl] += -c['h'] * k + .4 * c['h'] * w * np.exp(-((dd - 1.8 * c['w']) / c['w']) ** 2); col[sl] += (np.array(s['tono'], F32) * A3(1.12, 1.0, .98) - col[sl]) * (k * .75)[..., None]
    # relief
    F = folds(C, g, seed + 40); H += F; g1 = np.log(np.clip(grey, .6, 1.5)); fine = np.clip(g1 - blur(g1, 7), -.25, .2) * soft; H += fine * s.get('poro', .16); pore = C.spots(9000, .17, (B((0, -30, 45), (15, 14, 25)) * 1.6 + B((26, -22, 25), (17, 15, 25)) + .5 * B((0, 30, 25), (40, 25, 30)) + .4 * B((0, -98, 25), (18, 10, 20)) + .06) * (C.ball > 19) * (lipz < .05), seed + 50, spread=.25); H -= pore * s.get('poros', .05); tint(pore * .5, (.88, .84, .82)); H += .012 * C.noise(.5, seed + 51) * (1 - lipz) + .03 * C.noise(1.6, seed + 52) * s.get('basto', .4) * (1 - near) - .09 * lines * lipz * s.get('labio_h', 1.)
    if g['arrugas'].get('cuello'): H += .05 * g['arrugas']['cuello'] * C.noise(1.3, seed + 53) * step(-110, -140, y)
    tint(np.clip(-F / .5, 0, 1) * .5, (.86, .74, .72))      # the bottom of a fold is redder: skin on skin
    # the head behind: scalp and nape
    back = L.zone == 1; n2, n3 = C.noise(1.2, seed + 60), C.noise(5, seed + 61); col = np.where(back[..., None], np.array(s['tono'], F32) * A3(1.02, .98, .94) * (1 + .02 * n2 + .03 * n3)[..., None], col); rough = .53 - .11 * B((0, -30, 45), (17, 18, 30)) - .06 * B((0, 45, 25), (45, 25, 40)) - .03 * B((0, -98, 25), (18, 12, 20)) + .03 * step(.2, 1, B((45, -40, 8), (24, 25, 40))) - .10 * lid - .17 * lipz + s.get('seco', 0) * (1 - lipz) + .025 * C.noise(2.5, seed + 62) - .05 * C.ear; rough = np.where(wet > .5, .2, rough); rough += (.86 - rough) * np.clip(st * 1.2 + sh * .3, 0, 1)
    if s.get('pelo'): H += scalp(C, col, s['pelo'], seed + 70, rough)
    inside(C, col, rough, s, seed + 80); eye(C, col, rough, s, seed + 90)
    return np.clip(col, .003, .95), H * C.skin, np.clip(rough, .08, .95), dict(lips=lipz, cejas=st)


def lipcracks(C, seed):
    """Fine lines that run across the lips, from the parting outwards."""
    g = np.random.default_rng(seed); x, y, z = np.moveaxis(C.X, 2, 0); n = np.zeros((C.S, C.S), F32); u = x * (1 + .012 * np.abs(y + 70)) + .45 * C.noise(8, seed); t = np.arange(-30, 30, .02)
    for sz, k in ((.8, .6), (1.7, .5)): s = nd.gaussian_filter1d(g.standard_normal(len(t)), sz / .02 / 5); s /= s.std(); n += k * np.exp(-(np.interp(u, t, s) / .33) ** 2)
    return np.clip(n * (.75 + .3 * C.noise(3, seed + 1)), 0, 1)


def brows(C, e, seed):
    """e: linea (points x,y of the middle of one brow from the nose outwards), alto mm, n hairs, largo mm, color, mella (a gap: x0, x1, side), canas (share of grey hairs, their colour), fino 0..1 (outer end thins out). -> soft shade, dark hairs, grey hairs"""
    g = np.random.default_rng(seed); R, T, A = [], [], []; fi = e.get('fino', 0)
    for sg in (1, -1):
        c = spline(np.array(e['linea'], float) + [0, e.get('desigual', 0) * (sg > 0)], 40); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; l /= l[-1]; n = e['n']; u = g.beta(1.05, 1.25 + .45 * fi, n); m = np.c_[np.interp(u, l, c[:, 0]), np.interp(u, l, c[:, 1])]; tan = np.c_[np.interp(u, l[:-1], np.diff(c[:, 0])), np.interp(u, l[:-1], np.diff(c[:, 1]))]; tan /= np.linalg.norm(tan, axis=1, keepdims=True); nor = np.c_[-tan[:, 1], tan[:, 0]]; h = e['alto'] * np.interp(u, [0, .1, .35, .7, 1], [.75, 1, 1, .62 - .16 * fi, .18 - .10 * fi]); v = np.clip(g.normal(0, .42, n), -1, 1); root = m + nor * (v * h / 2)[:, None]
        up = np.interp(u, [0, .12, .3, .6, 1], [1.35, .95, .5, .18, -.05]) - .45 * v * np.interp(u, [0, .3, 1], [.3, 1, 1]) + g.normal(0, .16, n); le = e['largo'] * np.interp(u, [0, .2, .7, 1], [.75, 1, .95, .6]) * g.uniform(.65, 1.15, n); d = tan * np.cos(up)[:, None] + nor * np.sin(up)[:, None]; tip = root + d * le[:, None]; al = g.uniform(.5, 1., n) * np.interp(u, [0, .16, .55, .9, 1], [e.get('dentro', .55), 1, 1, 1 - .45 * fi, .7 - .35 * fi])
        if e.get('mella') and e['mella'][2] == sg: k = (m[:, 0] > e['mella'][0]) & (m[:, 0] < e['mella'][1]) & (g.uniform(size=n) < .93); al = np.where(k, 0, al)
        root[:, 0] *= sg; tip[:, 0] *= sg; k = al > 0; R.append(root[k]); T.append(tip[k]); A.append(al[k] * np.where(sg > 0, 1, 1))
        if sg > 0: nr = k.sum()
    R, T, A = map(np.concatenate, (R, T, A)); b = np.where(R[:, 0] > 0, 1, -1) * -.09; w, a = e.get('grueso', .8), A * e.get('fuerza', .9); gr = g.uniform(size=len(A)) < e['canas'][0] if e.get('canas') else np.zeros(len(A), bool)
    st = C.hairs(R[~gr], T[~gr], b[~gr], w, a[~gr], seed=seed, layers=8); wh = C.hairs(R[gr], T[gr], b[gr], w * 1.05, a[gr], seed=seed + 7, layers=8) if gr.any() else st * 0
    return np.clip(nd.gaussian_filter(np.maximum(st, wh * .5), 6) * 1.5, 0, 1), st, wh


def beard(C, col, H, b, seed, lay, tint, lipz):
    """b: color, k how thick, largo mm of the stubble, n hairs, filo: only along the jaw, so many mm above its edge."""
    g = np.random.default_rng(seed); x, y, z = np.moveaxis(C.X, 2, 0); ax = np.abs(x); up = np.interp(ax, [0, 14, 24, 34, 48, 60, 70, 80], [-50.5, -49, -55, -64, -58, -42, -14, 0]); D = step(0, -7, y - up) * step(-146, -122, y - .10 * ax) * step(-7, 7, z - np.interp(y, [-95, -60, -36, -20], [-56, -58, -45, -38])) * (1 - C.oreja) * (1 - np.clip(lipz * 1.5, 0, 1)) * (1 - .55 * np.exp(-((ax - 9) / 7) ** 2 - ((y + 83) / 4) ** 2)); D = D * (step(b['filo'] + 3, b['filo'] - 3, y - np.interp(ax, [0, 18, 38, 54, 66, 74], [-108, -106, -95, -74, -44, -8]) + 1.2 * C.noise(3, seed + 12)) if b.get('filo') else 1); D = blur(D.astype(F32), 6) * C.face; C.barba = D
    if b.get('bigote'):      # a moustache of its own over the shaven skin: height mm, half width, how thick
        t, wd, k = b['bigote']; low = np.interp(ax, [0, 2, 12, wd], [-55.6, -55.8, -57.9, -61.4]) + .15 * C.noise(1.5, seed + 9); q = step(0, .8, y - low) * step(t * np.interp(ax, [0, 6, wd], [.8, 1., .45]), t * np.interp(ax, [0, 6, wd], [.8, 1., .45]) - 1., y - low) * step(1.2, 2.2, ax) * step(wd, wd - 3, ax) * C.face * (z > 0); m = 5200; pr = (q * C.px ** 2).ravel(); pr /= pr.sum(); yy, xx = np.divmod(g.choice(pr.size, m, p=pr), C.S); P = np.c_[xx, yy].astype(float); X0 = C.X[yy, xx, 0]; l = 2.1 * g.uniform(.6, 1.2, m) / np.maximum(C.px[yy, xx], .08); an = np.pi / 2 - np.sign(X0) * np.interp(np.abs(X0), [0, 6, wd], [1.2, 1.3, 1.36]) + g.normal(0, .09, m); tip = P + np.c_[np.cos(an), np.sin(an)] * l[:, None]; old = C.front; C.front = lambda v: v; w = C.hairs(P, tip, 0., .75, g.uniform(.5, 1, m) * k, layers=6, seed=seed + 8); C.front = old; lay(blur(q, 3) * .5, np.array(b['color']) * 3); lay(w, b['color']); H += .02 * w
    lay(D * b['k'] * .42, b['fondo']); n = b['n']; p = (D * C.px ** 2).ravel(); p /= p.sum(); at = g.choice(p.size, n, p=p); yy, xx = np.divmod(at, C.S); P = np.c_[xx, yy].astype(float); q = C.X[yy, xx]; l = b['largo'] * g.uniform(.4, 1.3, n) / np.maximum(C.px[yy, xx], .08); a = np.pi / 2 + .5 * np.tanh(q[:, 0] / 20) * (q[:, 1] < -75) * -1 + g.normal(0, .35, n); tip = P + np.c_[np.cos(a), np.sin(a)] * l[:, None]
    old = C.front; C.front = lambda v: v; s = C.hairs(P, tip, 0., b.get('grueso', .8), g.uniform(.35, .95, n) * b.get('fuerza', .75), layers=6, seed=seed); C.front = old; w = g.uniform(size=1); lay(s, b['color']); H += .06 * s; can = C.spots(int(n * .12), .16, D, seed + 1); lay(can * .5, b.get('canas', (.5, .48, .45)))


def border(C, p):
    """Where hair grows: a closed line on the side of the head laid flat (mm round the axis of the neck from the middle of the face, height): brow, temple, sideburn, over the ear and behind it, nape. -> that length for each pixel; how far inside (mm)."""
    x, y, z = np.moveaxis(C.X, 2, 0); s = np.arctan2(np.abs(x), z + 62) * 70; t, w = p.get('patilla', (-20, 8)); k = p.get('nuca', -94); M = C.M[C.M[:, 1] > 0]; M = M[M[:, 2] > -62]; F = []
    for a, b in zip(*p['linea']):
        if b > 8: q = M[np.argmin((np.abs(M[:, 0]) - a) ** 2 + (M[:, 1] - b) ** 2)]; F.append((np.arctan2(abs(q[0]), q[2] + 62) * 70, b))
    P = np.array(F + [(83, 2), (96 - w, -8), (97 - w * .9, t + 5), (97.5 - w * .4, t - 1), (99, t + 2), (101, -6), (110, 1), (124, 2), (134, -2), (140, -11), (145, -24), (149, -38), (154, -53), (163, -67), (175, k + 13), (192, k + 4), (225, k), (300, k), (300, 190), (-10, 190), (-10, F[0][1])])
    g = np.meshgrid(np.arange(-10, 301, .5), np.arange(-160, 191, .5)); im = Image.new('L', (g[0].shape[1], g[0].shape[0])); ImageDraw.Draw(im).polygon([((a + 10) * 2, (b + 160) * 2) for a, b in P], fill=1); a = np.asarray(im) > 0; D = (nd.distance_transform_edt(a) - nd.distance_transform_edt(~a)) / 2; return s, nd.map_coordinates(nd.gaussian_filter(D, 2).astype(F32), [(y + 160) * 2, (s + 10) * 2], order=1, mode='nearest')


def edge(C, s, d, m, y, seed, p):
    """Single hairs along that line, fewer and fewer outwards, each with its own length, lying the way hair grows there."""
    g = np.random.default_rng(seed); D = (step(-3, 9, d) ** 1.6 * step(20, 11, d) * m * C.skin * (1 - C.oreja) * C.px ** 2).ravel(); n = int(p.get('pelos', 7000)); at = g.choice(D.size, n, p=D / D.sum()); yy, xx = np.divmod(at, C.S); S, Y = s[yy, xx], y[yy, xx]
    J = [np.gradient(q)[k][yy, xx] for q in (s, y) for k in (1, 0)]; det = J[0] * J[3] - J[1] * J[2]; ok = np.abs(det) > 1e-4; det = np.where(ok, det, 1)      # from mm on the head to pixels
    side, low = step(38, 62, S), step(10, -6, Y); back = step(104, 124, S); a = np.radians(90 - 75 * side * (1 - low) - 165 * side * low * (1 - back) - 178 * low * back) + g.normal(0, .22, n); l = g.gamma(3., 1.5, n).clip(1.2, 11) * (1 - .45 * side * low * (1 - back)); ds, dy = np.cos(a) * l, np.sin(a) * l
    u, v = (ds * J[3] - dy * J[1]) / det, (dy * J[0] - ds * J[2]) / det; P = np.c_[xx, yy].astype(float); T = P + np.c_[u, v]; ok &= np.hypot(u, v) < 90; old = C.front; C.front = lambda q: q; o = C.hairs(P[ok], T[ok], g.normal(0, .12, ok.sum()), .62, g.uniform(.15, .7, ok.sum()), layers=7, seed=seed); C.front = old; return o


def scalp(C, col, p, seed, rough):
    """Hair painted on the head where there is none in locks, or under it. p: color, linea (height of the hairline in front), k."""
    L = C.L; x, y, z = np.moveaxis(C.X, 2, 0); ax = np.abs(x); n = C.noise(4, seed) * 3; s, d = border(C, p); d = d + n * .45 + C.noise(1.3, seed + 5) * .8; m = np.ones_like(d)
    if p.get('calva'): m *= 1 - p['calva'] * step(78, 50, ax + .8 * n) * step(38, 52, y) * step(-125, -100, z)
    g = np.random.default_rng(seed + 1); w = g.standard_normal((C.S, C.S)).astype(F32); far = step(.28, .55, C.px); N1 = lambda q: (lambda a: a / a.std())(nd.gaussian_filter(w, q)); f, f2, lk = N1((9, .8)) * (1 - far) + N1((2.6, .5)) * far, N1((.8, 11)) * (1 - far) + N1((.5, 3)) * far, N1((14, 3)) * (1 - far); sd = np.clip(step(55, 66, ax) * step(-10, 20, y) * (L.zone == 0), 0, 1) * p.get('atras', 0); f = f * (1 - sd) + f2 * sd + .2 * lk; c = np.array(p['color'], F32) * (1 + .35 * f)[..., None]; gr = nd.gaussian_filter(np.random.default_rng(seed + 2).standard_normal((C.S, C.S)).astype(F32), (6, .8)); gr = np.where(sd > .5, np.roll(f2, 777, 0), gr / gr.std()); c += (A3(.20, .19, .175) - c) * (step(.75, 1.6, gr) * p.get('canas', 0))[..., None]; cu = .5 + .5 * np.tanh(.9 * f); k = (step(1 - 1.45 * m - .2, 1 - 1.45 * m + .25, cu * .98 + .01) * step(0, .12, m)); cover = step(-1, p.get('ralo', 11) + (6 - p.get('ralo', 11)) * step(62, 80, s) * step(120, 104, s) * step(16, 4, y), d) ** 1.4 * (1 - .18 * (1 - np.tanh(f)) * step(14, 5, d)) * C.skin * (1 - C.oreja); k = (k * cover * p.get('k', .85))[..., None]; col += (np.clip(c, .004, .9) - col) * k; rough += (.72 - rough) * k[..., 0]
    st = edge(C, s, d, m, y, seed + 9, p) * C.skin * (1 - C.oreja); col += (np.array(p['color'], F32) * .9 - col) * st[..., None]; rough += (.72 - rough) * st; return m * f * k[..., 0] * p.get('bulto', .05) + .03 * st


def inside(C, col, rough, s, seed):
    L = C.L; z = L.zone; x, y, d = np.moveaxis(C.X, 2, 0); n, n2 = C.noise(.8, seed), C.noise(3, seed + 1); m = z == 2; col[m] = (A3(.30, .085, .075) * (1 + .1 * n2)[..., None])[m]; rough[m] = .3; m = z == 3; deep = step(-15, 25, d); col[m] = (A3(.44, .15, .135) * (.55 + .5 * deep)[..., None] * (1 + .06 * n + .07 * n2)[..., None])[m]; rough[m] = .24
    m = z == 4; t = s.get('dientes', (.66, .57, .43)); up = y > -70; root = np.where(up, step(-66, -58, y), step(-76, -84, y)); c = A3(*t) * (1 + .05 * n2)[..., None] * (1 + (A3(.93, .78, .60) - 1) * root[..., None]) * (.6 + .4 * step(-12, 18, d))[..., None]; col[m] = c[m]; rough[m] = .2; m = z == 5; col[m] = A3(.52, .22, .19) * (1 + .1 * n)[m][:, None]; rough[m] = .16


def eye(C, col, rough, s, seed):
    """Both eyes share it: white with its veins and its pink corners, iris with fibres, pupil. The rest of the square has the colour of the white."""
    S = C.S; a, b = (int(.7265 * S), int(.99 * S)), (int(.279 * S), int(.4685 * S)); Y, X = np.mgrid[b[0]:b[1], a[0]:a[1]]; u, v = ((X + .5) / S - EC[0]) / EC[2], ((Y + .5) / S - EC[1]) / EC[2]; r = np.hypot(u, v); t = np.arctan2(v, u); g = np.random.default_rng(seed); sl = (slice(*b), slice(*a)); mm = np.where(r < .5, r * 12, 6 + (r - .5) * 40)
    n = lambda q, k: C.noise(q, seed + k)[sl]; w = A3(.60, .555, .50) * (1 + .03 * n(3, 1))[..., None]; w = w * (1 + (A3(1.0, .74, .68) - 1) * (step(8, 17, mm) * s.get('ojo_rojo', .5))[..., None]) * (1 + (A3(1.0, .93, .80) - 1) * .6 * step(7, 14, mm)[..., None])
    vein = np.zeros(r.shape, F32)
    for i in range(46):      # veins creep in from the corners
        th = g.choice([0, np.pi]) + g.normal(0, .55); rr = 1.05; p = []; stop = g.uniform(.56, .8)
        while rr > stop: p.append((np.cos(th) * rr, np.sin(th) * rr)); th += g.normal(0, .055); rr -= .02
        p = (np.array(p) * EC[2] + EC[:2]) * S - [a[0], b[0]]; im = Image.new('L', (r.shape[1] * 2, r.shape[0] * 2)); ImageDraw.Draw(im).line([tuple(q * 2) for q in p], fill=int(g.uniform(60, 170)), width=int(g.choice([1, 1, 2, 3]))); vein = np.maximum(vein, np.asarray(im.resize(r.shape[::-1], Image.BOX), F32) / 255)
    w += (A3(.45, .10, .08) - w) * (vein * s.get('ojo_rojo', .5) * 1.1).clip(0, .8)[..., None]; ir = np.array(s['iris'], F32); q = np.linspace(-np.pi, np.pi, 2049)[:-1]; fib = np.zeros_like(r, F32)
    for sz, k in ((2.2, .5), (5, .5), (14, .4)): e = nd.gaussian_filter1d(g.standard_normal(2048), sz, mode='wrap'); e /= e.std(); fib += k * np.interp(t + .10 * np.sin(r * 30 + 3 * np.interp(t, q, e)), q, e)
    c = ir * np.clip(1 + .42 * fib, .25, 2.2)[..., None]; col_ring = np.exp(-((r - .235 - .012 * fib) / .045) ** 2); c = c * (1 + .7 * col_ring)[..., None] * (1 + (A3(1.25, 1.0, .7) - 1) * step(.36, .2, r)[..., None]); c *= (1 - .72 * step(.37, .5, r))[..., None]; c *= (1 - .97 * step(.18, .155, r + .004 * fib))[..., None]; k = step(.525, .475, r)[..., None]
    if s.get('velo'): m = s['velo'] * (1 - .55 * step(.30, .48, r)) * (.93 + .07 * n(.6, 3)); c = c + (A3(.40, .43, .43) - c) * m[..., None]      # cataracts: milk over iris and pupil
    o = w * (1 - k) + c * k; o *= (1 - .35 * np.exp(-((r - .515) / .03) ** 2))[..., None]; col[sl] = o; rough[sl] = np.where(r < .56, .05, .14)


if __name__ == '__main__':
    C = Cuadro(S)
    for n in sys.argv[1].split(','):
        c, H, ro, m = paint(n, C); d = f'{TALLER}/piel/{n}'; os.makedirs(d, exist_ok=True); on = C.L.on.copy(); on[int(.279 * S):int(.4685 * S), int(.7265 * S):int(.99 * S)] = True; near = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); c, ro, H = c[tuple(near)], ro[tuple(near)], H[tuple(near)]
        Image.fromarray((srgb(c) * 255 + .5).clip(0, 255).astype(np.uint8)).save(d + '/c.png'); np.save(d + '/h.npy', H.astype(F32)); Image.fromarray((ro * 255).astype(np.uint8)).save(d + '/g.png'); ck = C.blob((40, -35, 12), (9, 9, 15)) > .5; print(n, 'cheek', c[ck].mean(0).round(3), 'relief', H.min().round(2), H.max().round(2))
