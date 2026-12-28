# The chisel: warps a head in space, carves folds and pores into its skin as a height in millimetres, and paints it.
# Everything is said in canonical millimetres: the origin is midway between the eyes, x to the person's left, y up, z out of the face.
# A man is scaled by 0.92 first, so one set of numbers fits every head: eyes (±32, 0), wings of the nose (±16, -34), mouth (±24, -61), chin (0, -100), ears (±76, -28, -78).
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

FEM = 'espe madeja remedios paqui encarna seno vieja tejedora'.split()
F32 = np.float32


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def spline(P, n=22):
    P = np.array(P, float)
    if len(P) < 3: return np.linspace(P[0], P[-1], max(2, n // 2))
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []; m = max(2, n // (len(P) - 1))
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, m, endpoint=False):
            a, b, c, d = Q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack([out, P[-1]])


class Head:
    def __init__(s, src, name, seed=1):
        s.name, s.dir = name, f'{src}/h_{name}'; s.meta = json.load(open(s.dir + '/meta.json')); s.fem = name in FEM; s.rng = np.random.default_rng(seed)
        s.eye = np.array([0, 1.612, .029] if s.fem else [0, 1.686, .094]); s.k = 1000 * (1 if s.fem else .92)
        rd = lambda k, t=F32: np.fromfile(f'{s.dir}/{k}.bin', t)
        s.parts = {p: dict(pos=s.mm(rd(p + '_pos').reshape(-1, 3)), nrm=rd(p + '_nrm').reshape(-1, 3), uv=rd(p + '_uv').reshape(-1, 2), idx=rd(p + '_idx', np.uint32).reshape(-1, 3).astype(int), morph={m: rd(f'{p}_m_{m}').reshape(-1, 3) * s.k for m in v['morphs']}) for p, v in s.meta.items()}
        h = s.h = s.parts['head']; s.P0 = h['pos'].copy(); u, v = h['uv'].T
        s.ball = (u > .20) & (u < .352) & (v > .843) & (np.linalg.norm((np.abs(s.P0) - [31, 0, 0]) , axis=1) < 24)                                  # the eyeballs, both on one patch of the picture
        s.mouth = ~s.ball & (u < .235) & (v > .60 + .75 * np.maximum(0, u - .13)); s.skin = ~(s.ball | s.mouth)
        s.ops, s.eyeS, s.ballS, s.eyeR, s.eyeT, s.mix = [], [1, 1], 1, [0, 0], [np.zeros(3), np.zeros(3)], {}
        # what is in front, looking at the face: a table of depths to lay a line of (x, y) on the skin
        k = s.skin; s.front = cKDTree(s.P0[k][s.P0[k][:, 2] > -45][:, :2]); s.frontP = s.P0[k][s.P0[k][:, 2] > -45]

    def mm(s, p): return ((p - s.eye) * s.k).astype(np.float64)
    def m(s, q): return (q / s.k + s.eye).astype(F32)

    def lay(s, P):
        """(x, y) -> the point of the skin in front of it; points already given with z stay."""
        P = np.array(P, float)
        if P.shape[1] == 3: return P
        d, i = s.front.query(P, k=10); w = np.exp(-(d / 2.2) ** 2) + 1e-9; z = s.frontP[i][:, :, 2]; near = z > z.max(1, keepdims=True) - 9; w = w * near
        return np.column_stack([P, (z * w).sum(1) / w.sum(1)])

    # ------------------------------------------------------------ the big shapes
    def push(s, c, r, d, sym=True):
        """A soft push d (mm) round c with reach r. sym: the other side too, mirrored."""
        s.ops.append((np.array(c, float), np.array(r, float) * np.ones(3), np.array(d, float), sym)); return s

    def nose(s, bump=0, drop=0, out=0, tip=0, wide=0, bridge=0, crook=0):
        """bump: the hump of the bridge; drop: how far the tip falls; out: how far it stands out; tip: its width; wide: the wings; bridge: width between the eyes."""
        s.push((0, -13, 31), (8.5, 11, 15), (0, 0, bump)).push((0, -31, 38), (15, 13, 21), (0, -drop, out)).push((0, -26, 38), (14, 15, 20), (crook, 0, 0), False)
        return s.push((7, -34, 42), (7, 9, 12), (tip, 0, 0)).push((16, -34, 29), (8, 8, 13), (wide, .15 * wide, .1 * wide)).push((11, -9, 25), (6, 12, 11), (bridge, 0, 0))

    def field(s, q):
        out = np.zeros_like(q); fade = step(-150, -112, q[:, 1])
        for c, r, d, sym in s.ops:
            for sg in ((1, -1) if sym else (1,)):
                m = np.array([sg, 1, 1]); out += np.exp(-(((q - c * m) / r) ** 2).sum(1))[:, None] * d * m
        return out * fade[:, None]

    def warp(s, q):
        """Moves points. Near an eye everything goes as one piece with the eyeball, so that lids still close on it."""
        d = s.field(q); out = q + d
        for i, sg in enumerate((1, -1)):
            c = np.array([[sg * s.ex, 0, 0.]]); T = s.field(c)[0] + s.eyeT[i]; e = q - c; near = 1 - step(13.5, 25, np.linalg.norm(e * [1, 1.15, .9], axis=1)); a = np.radians(s.eyeR[i]) * sg
            R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); rigid = (e * s.eyeS[i]) @ R.T + c + T; out += (rigid - out) * near[:, None]
        return out

    def shape(s):
        h = s.h; b = s.ball; s.ex = float(np.abs(h['pos'][b][:, 0]).mean()); s.ez = [h['pos'][b & (h['pos'][:, 0] * sg > 0)].mean(0) for sg in (1, -1)]
        for p in s.parts.values():
            q = p['pos'].copy()
            for k, w in s.mix.items():
                if k in p['morph']: q += p['morph'][k] * w
            new = s.warp(q)
            if p is h:
                for i, sg in enumerate((1, -1)):                                      # the ball itself: moved, turned and scaled as a solid
                    o = b & (h['pos'][:, 0] * sg > 0); c = np.array([sg * s.ex, 0, 0.]); T = s.field(c[None])[0] + s.eyeT[i]; new[o] = (h['pos'][o] - c) * s.eyeS[i] * s.ballS + c + T; h.setdefault('eyeMove', []).append(T)
            for k, v in p['morph'].items():
                rest = 1 - (s.mix.get(k, 0) if k.startswith('blink') else 0); v[:] = s.warp(q + v * rest) - s.warp(q)
                if p is h: v[b] = 0
            p['new'] = new
        return s

    # ------------------------------------------------------------ the picture: which bit of skin is each pixel
    def open(s, S=2048):
        s.S = S; h = s.h; uv = h['uv'] * S - .5; s.tri = np.full((S, S), -1, np.int32); s.bar = np.zeros((S, S, 3), F32)
        for t, (a, b, c) in enumerate(h['idx']):
            A, B, C = uv[a], uv[b], uv[c]; x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, S - 1), min(y1, S - 1)
            if x1 < x0 or y1 < y0: continue
            D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
            if abs(D) < 1e-9: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); v = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / D; w = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / D; u = 1 - v - w; e = 1.2 / max(np.sqrt(abs(D)), 1); k = (u > -e) & (v > -e) & (w > -e)
            sl = (slice(y0, y1 + 1), slice(x0, x1 + 1)); inside = (u >= 0) & (v >= 0) & (w >= 0); put = k & (inside | (s.tri[sl] < 0)); s.tri[sl][put] = t; s.bar[sl][put] = np.stack([u, v, w], -1)[put]
        s.on = s.tri >= 0; k = np.array([s.skin[i].all() for i in h['idx']]); s.sk = s.on & k[np.maximum(s.tri, 0)]; s.yx = np.nonzero(s.sk); s.T = s.tri[s.yx]; s.B = s.bar[s.yx].astype(np.float64)
        s.Q = s.tex(s.P0); s.N = s.tex(h['nrm']); s.N /= np.linalg.norm(s.N, axis=1, keepdims=True) + 1e-9; s.H = np.zeros(len(s.Q)); s.near = cKDTree(s.Q[::3])
        return s

    def tex(s, a):
        """A value of each vertex, spread over the pixels of the skin."""
        i = s.h['idx'][s.T]; B = s.B
        return a[i[:, 0]] * (B[:, 0:1] if a.ndim > 1 else B[:, 0]) + a[i[:, 1]] * (B[:, 1:2] if a.ndim > 1 else B[:, 1]) + a[i[:, 2]] * (B[:, 2:3] if a.ndim > 1 else B[:, 2])

    # ------------------------------------------------------------ carving
    def line(s, P, d, w, lip=.35, bulge=0, bw=4, taper=.6, sym=False, jit=.5, along=None):
        """A crease along P, d deep and w wide, with raised edges; bulge: how much the skin swells on the outer side, like a cheek over its fold. d < 0 raises a cord instead."""
        for sg in ((1, -1) if sym else (1,)):
            Q = np.array(P, float); Q[:, 0] *= sg
            if jit: Q[:, :2] += s.rng.normal(0, jit, (len(Q), 2))
            C = s.lay(spline(Q)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); R = max(w * 4.5, bw * 2.6 if bulge else 0); lo, hi = C.min(0) - R, C.max(0) + R; k = np.nonzero(((s.Q > lo) & (s.Q < hi)).all(1))[0]
            if not len(k): continue
            q = s.Q[k]; best = np.full(len(k), 1e9); soft = np.zeros((3, len(k)))
            for i in range(len(C) - 1):
                e = C[i + 1] - C[i]; g = q - C[i]; t = np.clip(g @ e / (e @ e + 1e-9), 0, 1); f = g - t[:, None] * e; D = (f * f).sum(1); best = np.minimum(best, D); D = np.exp(-np.minimum(D, 600) / 5) + 1e-60; soft += D * np.stack([np.ones(len(k)), L[i] + t * (L[i + 1] - L[i]), (e[0] * g[:, 1] - e[1] * g[:, 0]) / (np.hypot(e[0], e[1]) + 1e-9) * sg])   # place along the crease and side of it, blended between its pieces, so that nothing jumps where it bends
            at, side = soft[1] / soft[0], soft[2] / soft[0]; D = np.sqrt(best); u = at / L[-1]; tp = np.clip(np.minimum(u, 1 - u) * 2 / max(taper, 1e-3), 0, 1) ** .7; wob = 1 + .22 * np.sin(at / 5.3 + s.rng.random() * 6) * np.sin(at / 3.4 + s.rng.random() * 6); t = D / (w * (.75 + .25 * tp)); g = -d * np.exp(-t * t) + abs(d) * lip * np.exp(-((t - 2.0) / 1.0) ** 2)
            if bulge: g += bulge * np.exp(-((side - bw * 1.15) / bw) ** 2) * np.exp(-np.maximum(D - np.abs(side), 0) / 3)
            s.H[k] += g * tp * wob
        return s

    def swell(s, c, r, a, sym=True):
        for sg in ((1, -1) if sym else (1,)):
            C = s.lay([np.array(c, float)[:2] * [sg, 1]])[0] if len(c) == 2 else np.array(c, float) * [sg, 1, 1]; s.H += a * np.exp(-(((s.Q - C) / r) ** 2).sum(1))
        return s

    def noise(s, f, seed=0, q=None):
        q = s.Q if q is None else q; r = np.random.default_rng(seed); o = np.zeros(len(q))
        for _ in range(16): k = r.normal(size=3); k *= f * r.uniform(.5, 1.6) / np.linalg.norm(k); o += np.sin(q @ k + r.random() * 6.3)
        return o / 4

    def cells(s, size, stretch=(1, 1, 1), seed=0, k=2):
        q = s.Q * np.array(stretch) / size; r = np.random.default_rng(seed); pick = q[r.integers(0, len(q), int(len(q) * 1.0))]; key = np.floor(pick).astype(int); _, i = np.unique(key @ np.array([1, 7919, 104729]), return_index=True); pts = pick[i] + r.normal(0, .22, (len(i), 3)); return cKDTree(pts).query(q, k=k, workers=-1)[0]

    def grain(s, amt, pores=.05):
        """The small creases that cross the skin, and pores. amt grows with age."""
        x, y, z = s.Q.T; ax = np.abs(x); d = s.cells(2.0, (1, 1, 1), 3); net = 1 - step(0, .30, d[:, 1] - d[:, 0]); d = s.cells(2.6, (.55, 1.9, 1), 4); fore = 1 - step(0, .30, d[:, 1] - d[:, 0]); d = s.cells(1.7, (1.5, .75, 1), 5); side = 1 - step(0, .32, d[:, 1] - d[:, 0]); d = s.cells(.95, seed=6, k=1)[:, None]
        wf = step(18, 26, y) * step(72, 60, y); we = np.exp(-(((ax - 32) / 20) ** 2) - ((y + 8) / 13) ** 2); lips = s.lips(); po = (1 - step(.10, .34, d[:, 0])) * (.35 + np.exp(-(((ax - 14) / 20) ** 2) - ((y + 28) / 16) ** 2) * 1.2 + .4 * np.exp(-((y - 35) / 18) ** 2)) * (1 - we) * (1 - lips)
        s.H -= amt * ((net * (1 - wf) * (1 - .4 * we) + fore * wf + side * we * 1.1) * (1 - lips)) * (.7 + .5 * s.noise(.12, 8)); s.H -= pores * np.clip(po, 0, 1.4)
        v = 1 - step(0, .35, (lambda e: e[:, 1] - e[:, 0])(s.cells(1.5, (2.0, .5, 1), 9))); s.H -= .14 * v * lips; return s

    def skin_patch(s, c, r, k=1.0, src=((44, -34), (12, 12, 20))):
        """Skin of the cheek laid over a flaw of the picture; hair stays."""
        for sg in (1, -1):
            w = s.blob((sg * src[0][0], src[0][1]), src[1]); tone = (s.C * w[:, None]).sum(0) / w.sum(); q = np.array([c[0] * sg, c[1], c[2]]); m = np.clip(1.6 * np.exp(-(((s.Q - q) / r) ** 4).sum(1)), 0, 1) * k; v = 1 + .05 * s.noise(.5, 3) + .04 * s.noise(2.2, 5); s.C += (tone * v[:, None] - s.C) * m[:, None]; s.R[:, 0] *= 1 - m
        return s

    def lips(s):
        x, y, z = s.Q.T; ax = np.abs(x); m = s.mouthY; return step(1.12, .86, np.sqrt((ax / 25.5) ** 2 + ((y - m) / np.where(y > m, 7.0 * (1 - .45 * step(8, 25, ax)), 9.5 * (1 - .35 * step(8, 25, ax)))) ** 2)) * (z > 8)

    # ------------------------------------------------------------ out: vertices take the broad part of the carving, the normal map the rest
    def settle(s, reach=2.6):
        h = s.h; h['H'] = np.zeros(len(h['pos'])); T = cKDTree(s.Q); i = np.nonzero(s.skin)[0]; g = T.query_ball_point(s.P0[i], reach, workers=-1); h['H'][i] = [s.H[j].mean() if j else 0 for j in g]; edge = step(-150, -118, h['pos'][:, 1]); h['H'] *= edge
        old, new = s.smooth(h['pos']), None; q = h['new']; q += s.smooth(q) * h['H'][:, None]; new = s.smooth(q); ax = np.cross(old, new); c = (old * new).sum(1)[:, None]; n = h['nrm']; r = n * c + np.cross(ax, n) + ax * (ax * n).sum(1)[:, None] / (1 + c); r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9; h['nout'] = np.where(s.ball[:, None], n, r); s.rest = s.H * s.tex(edge) - s.tex(h['H']); return s

    def smooth(s, p):
        h = s.h; k = np.unique(np.round(s.P0, 2), axis=0, return_inverse=True)[1].ravel(); i = h['idx']; f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); o = np.zeros((k.max() + 1, 3))
        for j in range(3): np.add.at(o, k[i[:, j]], f)
        o = o[k]; return o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-12)

    def full(s, v, fill=True):
        """Pixels of the skin -> a picture, with the outside filled from the nearest skin."""
        o = np.zeros((s.S, s.S) + v.shape[1:], F32); o[s.yx] = v
        if fill:
            if not hasattr(s, 'nn'): s.nn = distance_transform_edt(~s.sk, return_distances=False, return_indices=True)
            o = o[tuple(s.nn)]
        return o

    def normals(s, keep=1.0):
        """The old normal map with the carving added to it."""
        h = s.h; i = h['idx']; p, uv = h['new'], h['uv']; e1, e2 = p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]; a, b = uv[i[:, 1]] - uv[i[:, 0]], uv[i[:, 2]] - uv[i[:, 0]]; D = a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]; D = np.where(np.abs(D) < 1e-12, 1e-12, D)[:, None]
        U = np.linalg.norm((e1 * b[:, 1:] - e2 * a[:, 1:]) / D, axis=1) / s.S; V = np.linalg.norm((e2 * a[:, :1] - e1 * b[:, :1]) / D, axis=1) / s.S; H = s.full(s.rest); gu, gv = np.gradient(H, axis=1), np.gradient(H, axis=0); lim = lambda t: np.clip(t, .04, 3)
        su, sv = gu[s.yx] / lim(U[s.T]), gv[s.yx] / lim(V[s.T]); im = np.asarray(Image.open(s.dir + '/head_n.png').convert('RGB').resize((s.S, s.S), Image.LANCZOS), F32) / 127.5 - 1; n = im[s.yx]; z = np.maximum(n[:, 2], .2); x, y = n[:, 0] / z * keep - su, n[:, 1] / z * keep + sv; l = np.sqrt(x * x + y * y + 1); im = im.copy(); im[s.yx] = np.stack([x / l, y / l, 1 / l], 1); return Image.fromarray(np.uint8(np.clip(im * 127.5 + 127.5, 0, 255)))

    # ------------------------------------------------------------ paint
    def colour(s):
        s.im = np.asarray(Image.open(s.dir + '/head_c.png').convert('RGB').resize((s.S, s.S), Image.LANCZOS), F32) / 255; s.C = s.im[s.yx].copy(); r = np.asarray(Image.open(s.dir + '/head_r.png').convert('RGB').resize((s.S, s.S), Image.BILINEAR), F32) / 255; s.R = r[s.yx].copy(); s.R[:, 1] = np.clip(s.R[:, 1] + .30 * (s.blob((30, -12), (17, 8, 14)) + s.blob((-30, -12), (17, 8, 14))), 0, 1); s.hair = s.R[:, 0]; return s

    def tint(s, k, mul):
        s.C *= 1 + (np.array(mul) - 1) * (np.asarray(k) * (1 - .9 * s.hair))[:, None]; return s

    def lay_on(s, k, col):
        k = np.clip(k, 0, 1)[:, None]; s.C += (np.array(col) - s.C) * k; return s

    def shade(s, k=1.0):
        """Dirt and blood in the folds, light on what stands out."""
        H = s.full(s.H); c = s.H - gaussian_filter(H, 9)[s.yx]; w = s.H - gaussian_filter(H, 26)[s.yx]; low = np.clip(-c / .45, 0, 1) * .34 + np.clip(-w / 1.1, 0, 1.2) * .5; up = np.clip(c / .5, 0, 1); s.cav = low; sk = 1 - s.hair; return s.tint(k * low * sk, (.66, .52, .47)).tint(k * up * .5 * sk, (1.10, 1.09, 1.07))

    def blob(s, c, r): p = s.lay([c])[0]; return np.exp(-(((s.Q - p) / r) ** 2).sum(1))

    def spots(s, n, size, col, k, area=lambda x, y, z: np.ones_like(x), seed=4):
        r = np.random.default_rng(seed); w = area(*s.Q.T) * (s.Q[:, 2] > -60) * (s.Q[:, 1] > -104) * (1 - s.hair); w = np.maximum(w, 0); i = r.choice(len(w), n, p=w / w.sum()); o = np.zeros(len(w)); T = s.near
        for j in i:
            a = size * r.lognormal(0, .45); b = np.array(s.near.query_ball_point(s.Q[j], a * 2.2)) * 3
            for d in (0, 1, 2):
                q = np.minimum(b + d, len(w) - 1)
                if len(q): o[q] = np.maximum(o[q], np.exp(-(np.linalg.norm(s.Q[q] - s.Q[j], axis=1) / a) ** 4) * r.uniform(.5, 1))
        return s.lay_on(o * k, col)

    def strands(s, L, col, width=.16, alpha=.85, rise=.10, dark=.3):
        """Hairs drawn on the skin, each a list of (x, y) or (x, y, z) in millimetres."""
        k = 2; S = s.S * k; im = Image.new('L', (S, S)); g = ImageDraw.Draw(im); y, x = s.yx; r = s.rng; tone = Image.new('L', (S, S), 128); gt = ImageDraw.Draw(tone); Q = np.vstack([s.lay(p) for p in L]); D, I = s.near.query(Q); I = np.minimum(I * 3, len(x) - 1); n = 0
        res = 1 / max(.05, np.median(np.linalg.norm(np.diff(s.Q[(np.abs(s.Q[:, 0]) < 40) & (np.abs(s.Q[:, 1]) < 30)], axis=0), axis=1)))
        for p in L:
            i = I[n:n + len(p)]; n += len(p); P = [(x[j] * k + k / 2, y[j] * k + k / 2) for j in i]
            if max(abs(P[a][0] - P[a + 1][0]) + abs(P[a][1] - P[a + 1][1]) for a in range(len(P) - 1)) > S * .02: continue
            t = int(r.integers(70, 200)); m = len(P)
            for a in range(m - 1): W = max(1, round(width * res * k * (1.25 - .9 * a / m))); g.line([P[a], P[a + 1]], fill=int(255 * alpha), width=W); gt.line([P[a], P[a + 1]], fill=t, width=W)
        A = np.asarray(im.resize((s.S, s.S), Image.BOX), F32)[s.yx] / 255; tn = np.asarray(tone.resize((s.S, s.S), Image.BOX), F32)[s.yx] / 128; s.C += (np.array(col) * (1 + dark * (tn - 1))[:, None] - s.C) * A[:, None]; s.H += rise * A; s.R[:, 0] = np.maximum(s.R[:, 0], A * .55); return s

    def brow(s, P, n, l=7, thick=4.2, col=(.05, .035, .03), sides=(1, -1), up=.9, **k):
        """An eyebrow from the inner end to the outer: hairs that stand up near the nose and lie down towards the temple, those above combed down and those below combed up."""
        r = s.rng; L = []
        for sg in sides:
            C = spline(P, 40); d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)
            for _ in range(n):
                u = r.beta(1.15, 1.25); i = int(u * (len(C) - 1)); prof = (.55 + .45 * np.sin(np.pi * min(1, u * 1.5 + .12))) * (1 - .55 * step(.6, 1, u)); off = r.normal(0, .36) * thick * prof; T = d[i]; N = np.array([-T[1], T[0]]); a = up * (1 - step(0, .5, u)) * 1.25 + .28 - .55 * np.clip(off / thick, -.8, .8) + r.normal(0, .13); v = T * np.cos(a) + N * np.sin(a); p = C[i] + N * off; ln = l * r.uniform(.6, 1.1) * (.75 + .35 * np.sin(np.pi * u)); bend = r.normal(.0, .10) - .12
                pts = [p]
                for _ in range(5): pts.append(pts[-1] + v * ln / 5); c, q = np.cos(bend), np.sin(bend); v = np.array([v[0] * c - v[1] * q, v[0] * q + v[1] * c])
                L.append([(x * sg, y) for x, y in pts])
        return s.strands(L, col, **k)

    def iris(s, col, ring=.35, milk=0, red=.0, size=1.0):
        """A new eye in the corner of the picture where both eyeballs look."""
        S = s.S; cx, cy, R = .2645 * S, .9305 * S, .0205 * S * size; n = int(R * 4.2); y0, x0 = int(cy) - n, int(cx) - n; k = 4; X, Y = np.meshgrid((np.arange(2 * n * k) + .5) / k + x0 - cx - .5, (np.arange(2 * n * k) + .5) / k + y0 - cy - .5); r = np.hypot(X, Y) / R; a = np.arctan2(Y, X); g = np.random.default_rng(3)
        fib = np.zeros_like(r)
        for f in (17, 29, 43, 61, 88, 121): fib += np.sin(a * f + g.random() * 6 + 2.2 * np.sin(r * g.uniform(2, 6) + g.random() * 6)) / 3.2
        col = np.array(col); inner = np.exp(-((r - .52) / .13) ** 2); C = np.ones(r.shape + (3,)) * col; C *= (1 + .38 * fib * step(.3, .5, r) + .55 * inner)[..., None]; C *= (1 - .78 * step(.80, 1.0, r) * (1 - .3 * fib))[..., None]; pup = step(.40 + .012 * fib, .34, r); C *= (1 - .97 * pup)[..., None]
        vein = np.zeros_like(r)
        for _ in range(26):
            a0 = g.uniform(-np.pi, np.pi); w = a0 + .10 * np.sin(r * g.uniform(3, 7) + g.random() * 6) + .05 * np.sin(r * 11 + g.random() * 6); vein = np.maximum(vein, np.exp(-(np.angle(np.exp(1j * (a - w))) * r / .028) ** 2) * step(g.uniform(1.3, 2.0), 3.0, r))
        W = np.ones(r.shape + (3,)) * [.80, .765, .73]; W *= 1 - (vein * (.35 + red))[..., None] * [.12, .62, .60]; W *= 1 - (step(1.5, 3.6, r) * (.3 + .5 * red))[..., None] * [.25, .55, .58]; e = step(.95, 1.10, r)[..., None]; C = C * (1 - e) + W * e; C = C * (1 - ring * np.exp(-((r - 1.02) / .07) ** 2))[..., None]
        if milk: C = C * (1 - milk * step(1.15, .8, r)[..., None]) + np.array([.60, .66, .70]) * (.85 + .1 * fib)[..., None] * milk * step(1.15, .8, r)[..., None]
        C = np.clip(C, 0, 1).reshape(2 * n, k, 2 * n, k, 3).mean((1, 3)); f = step(4.1, 3.3, np.hypot(*np.meshgrid(np.arange(2 * n) - n, np.arange(2 * n) - n)) / R)[..., None]; h = min(2 * n, S - y0); sl = (slice(y0, y0 + h), slice(x0, x0 + 2 * n)); s.im = s.im.copy(); s.im[sl] = s.im[sl] * (1 - f[:h]) + C[:h] * f[:h]; return s

    def save(s, out, keep=1.0):
        d = f'{out}/h_{s.name}'; os.makedirs(d, exist_ok=True); s.settle(); im = s.im.copy(); im[s.yx] = np.clip(s.C, 0, 1); im = np.where((s.sk | (s.on & ~s.sk))[..., None], im, s.im); Image.fromarray(np.uint8(np.clip(im, 0, 1) * 255 + .5)).save(d + '/head_c.png', compress_level=3); s.normals(keep).save(d + '/head_n.png', compress_level=3)
        R = np.asarray(Image.open(s.dir + '/head_r.png').convert('RGB').resize((s.S, s.S), Image.BILINEAR), F32) / 255; R = R.copy(); R[s.yx] = np.clip(s.R, 0, 1); Image.fromarray(np.uint8(R * 255)).resize((512, 512), Image.LANCZOS).save(d + '/head_r.png')
        for p, v in s.parts.items():
            s.m(v['new']).tofile(f'{d}/{p}_pos.bin'); v.get('nout', v['nrm']).astype(F32).tofile(f'{d}/{p}_nrm.bin'); v['uv'].astype(F32).tofile(f'{d}/{p}_uv.bin'); v['idx'].astype(np.uint32).tofile(f'{d}/{p}_idx.bin'); [open(f'{d}/{p}_{k}.bin', 'wb').write(open(f'{s.dir}/{p}_{k}.bin', 'rb').read()) for k in ('joints', 'weights') + (('col',) if s.meta[p]['color'] else ())]
            for m, a in v['morph'].items(): (a / s.k).astype(F32).tofile(f'{d}/{p}_m_{m}.bin')
            for t in s.meta[p]['tex']:
                if p != 'head' and not os.path.exists(f'{d}/{p}_{t}.png'): Image.open(f'{s.dir}/{p}_{t}.png').save(f'{d}/{p}_{t}.png', compress_level=1)
        json.dump(s.meta, open(d + '/meta.json', 'w')); json.dump({'sex': 'f' if s.fem else 'm', 'L': (s.h['eyeMove'][0] / s.k).tolist(), 'R': (s.h['eyeMove'][1] / s.k).tolist()}, open(d + '/eyes.json', 'w')); np.save(d + '/height.npy', s.full(s.H, False).astype(np.float16)); return s
