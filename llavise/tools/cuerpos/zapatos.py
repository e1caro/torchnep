# Flat shoes on a last: an upper lofted through cross-sections from the toe to the opening, a rubber sole that lies on y = 0, laces. Space of a shoe: s forward from the ankle, y up, x to the outside. Metres.
import numpy as np
from scipy.interpolate import CubicSpline, RegularGridInterpolator
from scipy.ndimage import gaussian_filter
from malla import *

# rings: top point (s, y), bottom point (s, y), half width, way of the middle line
BOTA = [((.2140, .0290), (.2140, .0278), .0010, -.0060), ((.2136, .0420), (.2138, .0235), .0140, -.0060), ((.2085, .0575), (.2110, .0225), .0255, -.0060), ((.1980, .0690), (.2020, .0220), .0370, -.0055), ((.1810, .0765), (.1840, .0220), .0445, -.0040), ((.1580, .0785), (.1600, .0220), .0485, -.0015), ((.1320, .0815), (.1330, .0220), .0500, .0010),
        ((.1050, .0900), (.1040, .0220), .0465, .0025), ((.0810, .1030), (.0720, .0220), .0410, .0030), ((.0640, .1170), (.0350, .0220), .0385, .0020), ((.0545, .1310), (-.0050, .0220), .0385, .0005), ((.0505, .1440), (-.0560, .0215), .0385, 0), ((.0490, .1560), (-.0660, .0375), .0390, 0), ((.0490, .1670), (-.0645, .0750), .0398, 0),
        ((.0495, .1780), (-.0590, .1120), .0410, 0), ((.0508, .1885), (-.0570, .1470), .0428, 0), ((.0525, .1985), (-.0585, .1800), .0452, 0), ((.0540, .2070), (-.0600, .2080), .0468, 0), ((.0500, .2115), (-.0565, .2125), .0432, 0), ((.0450, .2050), (-.0520, .2060), .0390, 0), ((.0430, .1880), (-.0500, .1890), .0375, 0)]
BAJO = [((.2114, .0225), (.2114, .0213), .0010, -.0060), ((.2110, .0350), (.2112, .0172), .0140, -.0060), ((.2060, .0490), (.2085, .0165), .0250, -.0060), ((.1960, .0580), (.1995, .0160), .0360, -.0055), ((.1790, .0640), (.1820, .0160), .0430, -.0040), ((.1570, .0670), (.1590, .0160), .0465, -.0015), ((.1310, .0705), (.1320, .0160), .0480, .0010),
        ((.1060, .0780), (.1040, .0165), .0445, .0025), ((.0880, .0870), (.0720, .0180), .0405, .0030), ((.0780, .0945), (.0350, .0200), .0395, .0020), ((.0730, .0990), (-.0050, .0215), .0400, .0005), ((.0705, .1015), (-.0565, .0205), .0402, 0), ((.0700, .1030), (-.0665, .0350), .0405, 0), ((.0690, .1045), (-.0672, .0540), .0405, 0),
        ((.0670, .1058), (-.0628, .0750), .0395, 0), ((.0640, .1080), (-.0570, .0870), .0375, 0), ((.0600, .1060), (-.0532, .0860), .0345, 0), ((.0570, .0950), (-.0520, .0750), .0335, 0)]
# the shapes: sole heights at the front and the heel, how far the sole stands out, the arch behind the heel
KINDS = {
    'bota': dict(rings=BOTA, top=.0245, topH=.0245, welt=.0048, gap=(.004, .060, .0100), facing=(6.2, 15.6), spring=.010),
    'zapato': dict(rings=BAJO, top=.0180, topH=.0235, welt=.0034, gap=(.002, .062, .0095), facing=(6.1, 11.2), spring=.008),
    'zapatilla': dict(rings=BAJO, top=.0180, topH=.0235, welt=.0022, gap=None, facing=None, spring=.006),
    'comodo': dict(rings=BAJO, top=.0165, topH=.0250, welt=.0016, gap=(-.004, .066, .0125), facing=None, spring=.007),
}

class Shoe:
    def __init__(s, kind):
        K = s.K = KINDS[kind]; s.kind = kind; R = K['rings']; s.n = len(R) - 1; k = np.arange(-1, s.n); s.T = CubicSpline(k, [r[0] for r in R]); s.B = CubicSpline(k, [r[1] for r in R]); s.W = CubicSpline(k, [r[2] for r in R]); s.xo = CubicSpline(k, [r[3] for r in R])
        # where along the foot each ring stops: rings are spaced by the length walked over the top and the back
        v = np.linspace(-1, s.n - 1, 900); m = (s.T(v) + s.B(v)) / 2; d = np.linalg.norm(np.diff(s.T(v), axis=0), axis=1) + np.linalg.norm(np.diff(s.B(v), axis=0), axis=1); L = np.concatenate([[0], np.cumsum(d)]); s.v2r = lambda t: np.interp(t, L / L[-1], v); s.r2v = lambda r: np.interp(r, v, L / L[-1])
        A = np.linspace(0, 1, 401); C = np.linspace(0, 1, 241); P = s.raw(*np.meshgrid(A, C)); a = np.concatenate([np.zeros((len(C), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); a = a / np.maximum(a[:, -1:], 1e-9); s.u2a = RegularGridInterpolator((C, A), np.stack([np.interp(A, q, A) for q in a]))
    def raw(s, a, t):
        """a: round the ring, 0..1 from the inner side of the sole over the top to the outer side; t: along, 0..1."""
        r = s.v2r(t); T, B = s.T(r), s.B(r); W = np.maximum(s.W(r), .002); up = T - B; heel = np.clip((r - 8.4) / 1.5, 0, 1); heel = heel * heel * (3 - 2 * heel); tip = np.clip(1 - r / 1.6, 0, 1)
        hide = .17 * (1 - heel) * np.clip(r / 1.6, 0, 1); th = np.pi * (hide + a * (2 - 2 * hide)); sn, c = np.sin(th), -np.cos(th); lo = c < 0; nl = 4.2 * (1 - heel) + 2.25 * heel - 1.8 * tip; nu = 2.15 + .1 * heel; n = np.where(lo, nl, nu); x = W * np.sign(sn) * abs(sn) ** (2 / n); h = np.sign(c) * abs(c) ** (2 / n); cf = .36 * (1 - heel) + .5 * heel + .1 * tip; h = np.where(lo, h * cf, h * (1 - cf)); C = B + up * cf[..., None]
        p = C + up * h[..., None]; sp = np.maximum(0, (p[..., 0] - .145) / .068); return np.stack([p[..., 0], p[..., 1] + s.K['spring'] * sp ** 2, -(x) + s.xo(r)], -1)    # s, y, x
    def surf(s, u, v):
        a = s.u2a(np.stack([np.clip(v, 0, 1), np.clip(u, 0, 1)], -1)); return s.raw(a, v)
    def outline(s, m):
        """The edge of the upper on the sole, seen from above: m points, denser where the shape turns."""
        if not hasattr(s, 'edge'):
            U, V = np.meshgrid(np.linspace(0, 1, 201), np.linspace(0, 1, 401)); P = s.surf(U, V).reshape(-1, 3); P = P[P[:, 1] < s.K['topH'] + .020 + s.K['spring'] * np.maximum(0, (P[:, 0] - .145) / .068) ** 2]; lo, hi = P[:, 0].min(), P[:, 0].max(); c = np.array([(lo + hi) / 2, 0]); E = []
            phi = np.linspace(0, 2 * np.pi, 361)[:-1]; ss = (lo + hi) / 2 + (hi - lo) / 2 * np.cos(phi); 
            for f, q in zip(phi, ss):
                k = abs(P[:, 0] - q) < .0022; x = P[k, 2]; E.append((q, (x.max() if np.sin(f) > 0 else x.min()) if len(x) else 0))
            E = np.array(E); mid = (np.interp(E[:, 0], *np.array(sorted([(q, (P[abs(P[:, 0] - q) < .003, 2].max() + P[abs(P[:, 0] - q) < .003, 2].min()) / 2) for q in np.linspace(lo + .001, hi - .001, 40)])).T)); w = abs(np.sin(phi)) ** .9; E[:, 1] = np.where(w < .12, mid + (E[:, 1] - mid) * w / .12, E[:, 1])
            for j in range(2): E[:, j] = np.fft.irfft(np.fft.rfft(E[:, j]) * np.exp(-(np.arange(181) / 26.) ** 2), 360)
            s.edge = E
        E = np.vstack([s.edge, s.edge[:1]]); d = np.linalg.norm(np.diff(E, axis=0), axis=1); t = np.unwrap(np.arctan2(*np.diff(np.vstack([E, E[1:2]]), axis=0).T[::-1])); bend = abs(np.diff(t)); w = d / d.sum() + .9 * bend / bend.sum()
        if s.K['gap']: 
            for g in s.K['gap'][:1]: w += .10 * np.exp(-((E[:-1, 0] - g) / .004) ** 2) / 3
        L = np.concatenate([[0], np.cumsum(w)]); L /= L[-1]; at = np.linspace(0, 1, m, endpoint=False); i = np.interp(at, L, np.arange(361)); o = np.column_stack([np.interp(i, np.arange(361), E[:, 0]), np.interp(i, np.arange(361), E[:, 1])]); o1 = np.column_stack([np.interp(i + .5, np.arange(361), E[:, 0]), np.interp(i + .5, np.arange(361), E[:, 1])]); o0 = np.column_stack([np.interp(np.maximum(i - .5, 0), np.arange(361), E[:, 0]), np.interp(np.maximum(i - .5, 0), np.arange(361), E[:, 1])])
        t = o1 - o0; t /= np.linalg.norm(t, axis=1, keepdims=True); return o, np.column_stack([t[:, 1], -t[:, 0]]) * np.sign((t[:, 1:] * (o[:, :1] - .07) - t[:, :1] * o[:, 1:]).sum())

    def top(s, q):
        """Height of the upper side of the sole at a distance q forward."""
        K = s.K; h = np.clip((.10 - q) / .12, 0, 1); h = h * h * (3 - 2 * h); return K['top'] + (K['topH'] - K['top']) * h + K['spring'] * np.maximum(0, (q - .145) / .068) ** 2
    def low(s, q):
        K = s.K; y = K['spring'] * np.maximum(0, (q - .145) / .068) ** 2
        if K['gap']: a, b, h = K['gap']; y = y + h * np.clip((q - a) / .0035, 0, 1) * np.clip((b - q) / .022, 0, 1) ** .8
        return y
    def sole(s, m, dense):
        """The wall of the sole as rows of points round the shoe, from the top inwards to the tread. Gives points and rows."""
        o, nr = s.outline(m); w = s.K['welt']; H = s.top(o[:, 0]); L = s.low(o[:, 0]); g = H - L
        rows = [(-.013, 1, 0), (w, 1, 0), (w + .0008, .90, 0), (w - .0008, .80, 0), (w + .0004, .70, 0), (w - .0002, .12, 0), (w - .0022, 0, 0), (-.012, 0, 1)] if dense else [(-.013, 1, 0), (w, 1, 0), (w - .0002, .10, 0), (w - .003, 0, 0)]
        return np.stack([np.column_stack([o[:, 0] + nr[:, 0] * r[0], L + g * r[1], o[:, 1] + nr[:, 1] * r[0]]) for r in rows]), o

def grid(nu, nv): i = np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1); a = i.ravel(); return np.concatenate([np.column_stack([a, a + 1, a + nu + 1]), np.column_stack([a, a + nu + 1, a + nu])])

def tube(P, N, r, k, flat=1.0, cap=True):
    """A cord along P, lying on a surface with normals N."""
    t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; b = np.cross(t, N); b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-12; n = np.cross(b, t); a = np.arange(k) / k * 2 * np.pi; r = np.broadcast_to(r, len(P))[:, None, None]; Q = P[:, None] + r * (np.cos(a)[None, :, None] * b[:, None] + flat * np.sin(a)[None, :, None] * n[:, None]); m = len(P); F = []
    for i in range(m - 1):
        for j in range(k): a0, a1 = i * k + j, i * k + (j + 1) % k; F += [(a0, a1, a1 + k), (a0, a1 + k, a0 + k)]
    if cap:
        for j in range(1, k - 1): F += [(0, j + 1, j), ((m - 1) * k, (m - 1) * k + j, (m - 1) * k + j + 1)]
    return Q.reshape(-1, 3), np.array(F)[:, ::-1]

# ------------------------------------------------------------ the picture of an upper: heights in metres and colours
def noise(shape, cell, seed=0, oct=1):
    r = np.random.default_rng(seed); o = np.zeros(shape); a = 1
    for k in range(oct):
        c = max(cell / 2 ** k, 1); g = r.normal(size=(int(shape[0] / c) + 4, int(shape[1] / c) + 4)); from scipy.ndimage import zoom
        z = zoom(g, c, order=3)[:shape[0], :shape[1]] if c > 1 else r.normal(size=shape); o += a * z[:shape[0], :shape[1]]; a *= .55
    return o / 1.3

_G = {}
def noise3(P, cell, seed=0, oct=1):
    from scipy.ndimage import map_coordinates
    o = 0; a = 1
    for k in range(oct):
        g = _G.setdefault(seed + 31 * k, np.random.default_rng(seed + 31 * k).normal(size=(48, 48, 48))); o = o + a * map_coordinates(g, [(P[..., i] / (cell / 2 ** k) + 7.3 * i + 40).ravel() for i in range(3)], order=2, mode='grid-wrap').reshape(P.shape[:-1]); a *= .55
    return o / 1.05

def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Paint:
    def __init__(s, shoe, w, h, dense):
        """w: pixels round the ring, h: along. Rows go from the toe (0) to the opening."""
        s.S = shoe; s.dense = dense; s.w, s.h = w, h; U, V = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); s.U, s.V = U, V; s.P = shoe.surf(U, V); s.s, s.y, s.x = s.P[..., 0], s.P[..., 1], s.P[..., 2]; s.r = shoe.v2r(V)
        du = np.linalg.norm(np.diff(s.P, axis=1), axis=2); s.L = du.sum(1, keepdims=True) * w / (w - 1); s.q = (U - .5) * s.L; dv = np.linalg.norm(np.diff(s.P, axis=0), axis=2).mean(1); s.m = np.concatenate([[0], np.cumsum(dv)])[:, None] * np.ones((1, w)); s.back = np.minimum(U, 1 - U) * s.L; s.pu, s.pv = float(du[h // 4:].mean()), float(dv.mean())
        s.H = np.zeros((h, w)); s.C = np.zeros((h, w, 3)); s.R = np.ones((h, w)); s.worn = np.zeros((h, w))
    def dist(s, mask):
        from scipy.ndimage import distance_transform_edt as e; return e(mask, sampling=(s.pv, s.pu)) - e(~mask, sampling=(s.pv, s.pu))
    def seam(s, mask, up, rows=(.0017, .0036), pitch=.0032, thread=(150, 118, 74), edge=.0006, tint=1.0):
        """A layer of leather laid over what is under it, with its rows of stitches."""
        d = s.dist(mask); s.H += up * st(-edge, edge, d); s.C *= 1 - .42 * np.exp(-((d + .0007) / .0008) ** 2)[..., None]; s.worn += .5 * np.exp(-((d - .0006) / .0007) ** 2); gy, gx = np.gradient(gaussian_filter(d, 1.5)); gy /= s.pv; gx /= s.pu; l = np.hypot(gx, gy) + 1e-9; ph = (-gy / l * s.q + gx / l * s.m) / pitch; f = ph - np.floor(ph)
        for r in rows:
            b = np.exp(-((d - r) / .00055) ** 2); on = st(.08, .2, f) * st(.92, .8, f); s.H += b * (-.00035 + .0005 * on); s.C = s.C * (1 - (b * .35)[..., None]) ; k = (np.exp(-((d - r) / .00042) ** 2) * on * .85)[..., None]; s.C = s.C * (1 - k) + np.array(thread) * k
        return d
    def finish(s, light=(150, 116, 84), dust=(128, 112, 90), dusty=1.0, wear=1.0, seed=0):
        n = noise3(s.P, .030, seed + 3, 4); fine = noise3(s.P, .003, seed + 4, 2); h = s.H - gaussian_filter(s.H, (.004 / s.pv, .004 / s.pu)); s.C *= np.clip(1 + h * 260, .45, 1.25)[..., None]
        toe = st(.150, .200, s.s) * st(.085, .045, s.y) ; heel = st(-.045, -.062, s.s) * st(.09, .04, s.y); w = np.clip(wear * ((toe * .75 + heel * .5) * st(-.1, 1.1, n + .35 * fine) + .55 * np.clip(s.worn, 0, 1) * st(-.8, .8, n)), 0, .8); s.C = s.C * (1 - w[..., None]) + np.array(light) * w[..., None]
        d = np.clip(dusty * st(.058, .024, s.y - .02 * np.maximum(0, s.s - .15)) * (.35 + .3 * n), 0, .6); s.C = s.C * (1 - d[..., None]) + np.array(dust) * d[..., None]; s.C *= (1 + .05 * n + .035 * fine)[..., None]; return s
    def normals(s, k=1.0):
        P = s.P.copy(); gu = np.gradient(P, axis=1); gv = np.gradient(P, axis=0); N = np.cross(gu, gv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12; c = P - np.array([.05, .06, 0]); N *= np.sign((N * c).sum()); s.N0 = N; P = P + N * (s.H * k)[..., None]; s.Pd = P; gu = np.gradient(P, axis=1); gv = np.gradient(P, axis=0); M = np.cross(gu, gv); M /= np.linalg.norm(M, axis=2, keepdims=True) + 1e-12; M *= np.sign((M * N).sum(2, keepdims=True)); return M

def laces(p):
    """Eyelets (q, m) up both sides, and the way the lace goes: list of ((q, m) from, to)."""
    a, b = p.S.K['facing']; n = 7 if b > 13 else 4; R = np.linspace(a + .75, b - .75, n); half = lambda r: .0085 + .0045 * (r - a) / (b - a); m = np.interp(p.S.r2v(R), p.V[:, 0], p.m[:, 0]); E = [(half(r) + .0068, y) for r, y in zip(R, m)]; W = []
    for i in range(n - 1): W += [((-E[i][0], E[i][1]), (E[i + 1][0], E[i + 1][1])), ((E[i][0], E[i][1]), (-E[i + 1][0], E[i + 1][1]))]
    W = [((-E[0][0], E[0][1]), (E[0][0], E[0][1]))] + W; return E, W, half

def leather(p, base, seed=0, cap=True, boot=True, lace=(172, 134, 66), metal=(150, 138, 104), light=(150, 116, 84), wear=1.0):
    q, s, y = p.q, p.s, p.y; aq = abs(q); p.C[:] = base; sh = (p.h, p.w); n = noise3(p.P, 0.0600, seed, 4); p.H += .0005 * n + .00010 * noise3(p.P, 0.0050, seed + 1, 2)
    a, b = p.S.K['facing']; half = .0085 + .0045 * (p.r - a) / (b - a); top = p.r > a
    for k, (c, d, w) in enumerate([(.142, .0011, .0032), (.130, .0014, .0036), (.1175, .0010, .0032)]):                    # where the foot bends
        at = c + .0032 * noise((1, p.w), 40, seed + 20 + k)[0][None] - .010 * (aq / .05) ** 2; e = s - at; p.H += (-d * np.exp(-(e / (w * .45)) ** 2) + .55 * d * np.exp(-((abs(e) - w) / (w * .7)) ** 2)) * st(.050, .022, aq) * (p.r < 7.5)
    if cap: p.seam((s > .163 - .012 * (aq / .06) ** 2) & (p.r < 5), .0008, light and (.0017, .0036))
    Q = (s < .100 - .058 * st(.004, .085, aq) ** .9) | (p.r > 8.6); p.seam(Q, .0011)
    p.seam((s < -.010 + .22 * (.08 - y)) & (y < .080 if boot else y < .058), .0008)
    if boot:
        p.seam((p.back < .0115) & (p.r > 11.3), .0007, (.0017,)); R = p.r; roll = lambda c, w: np.sqrt(np.clip(1 - ((R - c) / w) ** 2, 0, 1)); up = st(.018, .026, aq); p.H += .0034 * up * (roll(14.75, .62) + roll(15.95, .60)) * (R < 16.6); p.C *= 1 - .35 * (np.exp(-((R - 14.1) / .1) ** 2) + np.exp(-((R - 15.36) / .1) ** 2))[..., None] * up[..., None]
        for c, d in ((9.6, .0012), (10.6, .0010), (11.7, .0008)):                                                              # folds at the ankle
            e = R - c - .18 * np.sin(q * 90 + c); p.H += (-d * np.exp(-(e / .14) ** 2) + .6 * d * np.exp(-((abs(e) - .3) / .22) ** 2)) * st(.016, .03, aq) * st(.075, .05, aq)
    op = top & (aq < half); d = p.seam(~op, .0024, (.0022,), edge=.0009); p.C[op] *= .72; p.H += np.where(op, .0010 * np.cos(np.clip(q / .013, -1, 1) * 1.4) + .0003 * noise3(p.P, 0.0160, seed + 6, 2), 0)
    E, W, _ = laces(p); m = p.m
    if not p.dense or True:
        ks = 1.0
        for i, ((q0, m0), (q1, m1)) in enumerate(W):
            e = np.array([q1 - q0, m1 - m0]); l2 = e @ e; t = np.clip(((q - q0) * e[0] + (m - m0) * e[1]) / l2, 0, 1); D = np.hypot(q - q0 - t * e[0], m - m0 - t * e[1]); near = (D < .0055) & top; r = .0021
            sh2 = np.exp(-np.maximum(D - r, 0) / .0012) * near; p.C *= 1 - .55 * sh2[..., None] * (D > r)[..., None]
            on = (D < r) & top; br = .5 + .5 * np.sin((t * np.sqrt(l2) / .0011 + np.sign(D) * 0 + (q - q0) / .0016) * np.pi); p.C[on] = (np.array(lace) * (.62 + .38 * np.sqrt(np.clip(1 - (D / r) ** 2, 0, 1)) * (.75 + .25 * br))[..., None])[on]
            if not p.dense: base_h = gaussian_filter(p.H, 3); p.H = np.where(on, np.maximum(p.H, 0) * .3 + .0012 + .0022 * np.sqrt(np.clip(1 - (D / r) ** 2, 0, 1)) + .0002 * br + .0005 * (i % 2), p.H)
    for q0, m0 in E:
        for sg in (1, -1):
            D = np.hypot(q - sg * q0, m - m0); p.H += .0009 * np.exp(-((D - .0030) / .0010) ** 2) - .0008 * st(.0021, .0014, D); k = st(.0042, .0037, D)[..., None]; hole = st(.0020, .0016, D)[..., None]; p.C = p.C * (1 - k) + np.array(metal) * (.8 + .25 * st(.0024, .0034, D))[..., None] * k; p.C = p.C * (1 - .75 * hole)
    p.finish(light, wear=wear, seed=seed); return p

def slipper(p, seed=0, A=(112, 34, 38), B=(38, 40, 66), light=(214, 200, 170)):
    """A felt house slipper in checks, bound in fleece."""
    q, m = p.q, p.m; sh = (p.h, p.w); f = lambda x, c, w: st(w, w * .75, abs(((x / c) % 1) - .5)) ; a, b = f(q, .034, .22), f(m, .034, .22); p.C[:] = A; p.C += (np.array(B, float) - A) * (.5 * a + .5 * b)[..., None]
    for x, c, col, k in ((q, .034, light, .5), (m, .034, light, .5)): g = st(.035, .02, abs(((x / c) % 1) - .04)); p.C = p.C * (1 - k * g[..., None]) + np.array(col) * (k * g)[..., None]
    p.C *= (.86 + .12 * noise3(p.P, 0.0020, seed) * .6 + .10 * noise3(p.P, 0.0400, seed + 1, 3))[..., None]; p.H += .0009 * noise3(p.P, 0.0460, seed + 2, 4) + .00022 * noise3(p.P, 0.0025, seed + 3)
    for c, d in ((.138, .0016), (.122, .0013)): e = p.s - c + .010 * (abs(q) / .05) ** 2; p.H += (-d * np.exp(-(e / .002) ** 2) + .5 * d * np.exp(-((abs(e) - .004) / .003) ** 2)) * st(.05, .025, abs(q)) * (p.r < 7.5)
    k = p.r > 13.15; d = p.dist(k); g = st(-.0004, .0006, d); p.H += .0030 * g * np.sqrt(np.clip(1 - ((p.r - 14.3) / 1.3) ** 2, 0, 1)) + .0008 * g * noise3(p.P, 0.0050, seed + 5, 2); w = np.array([206, 196, 176]) * (.82 + .16 * noise3(p.P, 0.0040, seed + 6, 2))[..., None]; p.C = p.C * (1 - g[..., None]) + w * g[..., None]; p.C *= 1 - .4 * np.exp(-((d + .001) / .0012) ** 2)[..., None]
    p.finish((190, 170, 150), dusty=.8, wear=.12, seed=seed); return p

def loafer(p, base, seed=0, strap=True, light=(120, 104, 92), wear=.6):
    """A plain closed shoe with an apron seam."""
    q, s, y = p.q, p.s, p.y; aq = abs(q); sh = (p.h, p.w); p.C[:] = base; p.H += .0005 * noise3(p.P, 0.0600, seed, 4) + .00007 * noise3(p.P, 0.0040, seed + 1, 2)
    for k, (c, d) in enumerate([(.140, .0010), (.127, .0012)]): e = s - c - .003 * noise((1, p.w), 40, seed + 9 + k)[0][None] + .010 * (aq / .05) ** 2; p.H += (-d * np.exp(-(e / .0015) ** 2) + .5 * d * np.exp(-((abs(e) - .0033) / .0024) ** 2)) * st(.045, .02, aq) * (p.r < 7.5)
    ap = (aq < .030 * np.sqrt(np.clip((.186 - s) / .05, 0, 1))) & (p.r < 9.2) & (s > .07); d = p.dist(ap); p.H += .0016 * np.exp(-(d / .0016) ** 2); e = np.exp(-((d) / .0007) ** 2); p.C *= 1 - .3 * e[..., None]
    if strap: p.seam((abs(s - .088) < .011) & (p.r < 9.2) & (y > .045), .0013, (.0016,), thread=tuple(np.array(base) * 1.6))
    p.seam((s < -.022 + .2 * (.07 - y)), .0006, (.0016,), thread=tuple(np.array(base) * 1.6)); d = p.dist(p.r > 13.2); p.H += .0012 * np.exp(-((d - .001) / .0016) ** 2)
    p.finish(light, wear=wear, dusty=.6, seed=seed); return p

def solepic(w, h, base=(34, 31, 29), welt=(96, 72, 46), thread=(196, 164, 108), dust=(120, 106, 86), seed=5, lug=True):
    """The wall of a sole (rows from the welt down) and, under it, the tread. Colours and heights; w goes once round (about 0.62 m)."""
    U = (np.arange(w) + .5) / w * .62; V = (np.arange(h) + .5) / h; U, V = np.meshgrid(U, V); C = np.zeros((h, w, 3)) + base; H = np.zeros((h, w)); n = noise((h, w), 20, seed, 3)
    k = V < .30; C[k] = welt; f = (U / .0052) % 1; b = np.exp(-((V - .16) / .05) ** 2) * st(.1, .25, f) * st(.9, .75, f); C = C * (1 - .85 * b[..., None]) + np.array(thread) * .85 * b[..., None]; H += .0006 * b
    H -= .0010 * np.exp(-((V - .36) / .04) ** 2); C *= 1 - .5 * np.exp(-((V - .36) / .04) ** 2)[..., None]
    if lug: g = np.exp(-(((U / .0105) % 1 - .5) / .13) ** 2) * st(.62, .68, V); H -= .0016 * g; C *= 1 - .55 * g[..., None]
    d = np.clip(st(.45, 1.0, V) * (.45 + .3 * n) + .12 * n, 0, .65)[..., None]; C = C * (1 - d) + np.array(dust) * d; C *= (1 + .06 * n)[..., None]; return C, H

def treadpic(w, h, seed=8):
    """Seen from below: x across (0..1), y from heel to toe."""
    X, Y = np.meshgrid((np.arange(w) + .5) / w * .105, (np.arange(h) + .5) / h * .29); n = noise((h, w), 12, seed, 3); g = np.maximum(st(.32, .22, abs((Y / .013 + .35 * abs(X - .052) / .013) % 1 - .5) * 2 - 0), 0); H = -.0022 * g; C = np.zeros((h, w, 3)) + (52, 47, 42); C *= (1 - .5 * g)[..., None]; d = np.clip(.35 + .25 * n, 0, .6)[..., None]; C = C * (1 - d) + np.array((112, 99, 80)) * d; return C, H
