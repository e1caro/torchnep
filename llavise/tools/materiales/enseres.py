# The things of the street, sculpted twice from the same drawing: fine (displaced, painted point by point) and light (what the game draws),
# the fine one baked on the light one, all in one sheet.   blender -b --factory-startup -P enseres.py -- outDir [size=2048] [samples=48] [only=a,b]
# Metres, Y up, front +Z, as in the game. Writes enseres_{col,nor,ras,luz}.npy and enseres.json (the light meshes); enseres.mjs packs them.
import bpy, sys, os, math, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from malla import Malla, limpia
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; N = int(a[1]) if len(a) > 1 else 2048; spp = int(a[2]) if len(a) > 2 else 48; only = a[3].split(',') if len(a) > 3 else None; os.makedirs(out, exist_ok=True)
PI = math.pi; V = lambda *q: np.array(q, float); rgb = V; sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, m: a + (b - a) * np.asarray(m)[..., None]
_P = np.random.default_rng(9).permutation(4096); _G = np.random.default_rng(8).normal(size=(4096, 3)); _G /= np.linalg.norm(_G, axis=1, keepdims=True)


def ruido(p, f):
    """Gradient noise in space, about -1..1."""
    q = p * f + 37.1; i = np.floor(q).astype(np.int64); u = q - i; w = u * u * u * (u * (u * 6 - 15) + 10); s = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): h = _P[(i[..., 0] + dx + _P[(i[..., 1] + dy + _P[(i[..., 2] + dz) & 4095]) & 4095]) & 4095]; s = s + (_G[h] * (u - V(dx, dy, dz))).sum(-1) * np.where(dx, w[..., 0], 1 - w[..., 0]) * np.where(dy, w[..., 1], 1 - w[..., 1]) * np.where(dz, w[..., 2], 1 - w[..., 2])
    return s * 1.6


def fbm(p, f, o=4, g=0.55): return sum(ruido(p, f * 2 ** k) * g ** k for k in range(o))


class Pieza(Malla):
    """hi: the fine one. Every grid is an island of the sheet, its uv in metres times s.k; s.T places what comes next."""

    def __init__(s, hi, k=1.0): super().__init__(); s.hi, s.k, s.UV, s.T, s.V = hi, k, [], np.eye(4), []; s.tinta = V(1, 1, 1)

    def grid(s, co, col, rough=0.6, metal=0.0, wrap=False):
        co = np.asarray(co, float); h, w = co.shape[:2]; co = co @ s.T[:3, :3].T + s.T[:3, 3]; q = np.concatenate([co, co[:, :1]], 1) if wrap else co; du = np.linalg.norm(np.diff(q, axis=1), axis=2).max(0); dv = np.linalg.norm(np.diff(q, axis=0), axis=2).max(1); U = np.concatenate([[0], np.cumsum(np.full(len(du), du.mean()))]) * s.k; W = np.concatenate([[0], np.cumsum(np.maximum(dv, 1e-5))]) * s.k
        i, j = np.meshgrid(np.arange(h - 1), np.arange(len(du)), indexing='ij'); u = np.stack([np.stack([U[j], W[i]], -1), np.stack([U[j + 1], W[i]], -1), np.stack([U[j + 1], W[i + 1]], -1), np.stack([U[j], W[i + 1]], -1)], 2).reshape(-1, 2); s.UV.append(u + len(s.UV) * V(50, 0)); s.V.append(np.broadcast_to(s.tinta, (h * w, 3))); super().grid(co, col, rough, metal, wrap)

    def pinta(s, co, tono, disp=None):
        """Colour, roughness and metal of a stuff at the places co (before s.T)."""
        return tono(co, disp if disp is not None else np.zeros(co.shape[:2]))

    def rev(s, prof, tono, k=(16, 96), disp=None, paso=0.004, arc=(0, 2 * PI), flat=False, seed=0.0):
        """A turned body; prof [(radius, height)] from the foot, over the lip and in. disp(angle, along, radius, height) pushes the fine one out."""
        q = np.asarray(prof, float); full = arc[1] - arc[0] > 6.28
        if s.hi:
            L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); n = max(3, int(L[-1] / paso)); t = np.linspace(0, L[-1], n); q2 = np.stack([np.interp(t, L, q[:, 0]), np.interp(t, L, q[:, 1])], -1); K = max(1, int(round(0.004 / paso)))
            for _ in range(K): q2[1:-1] = (q2[:-2] + 2 * q2[1:-1] + q2[2:]) / 4
        else: q2 = q; t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        n = k[1] if s.hi else k[0]; g = arc[0] + np.arange(n if full else n + 1) / n * (arc[1] - arc[0]); tx = np.gradient(q2, axis=0); nr = np.stack([tx[:, 1], -tx[:, 0]], -1); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-9; G = np.broadcast_to(g, (len(q2), len(g))); D = np.zeros(G.shape)
        if s.hi and disp: D = disp(G, t[:, None], q2[:, :1], q2[:, 1:])
        R = q2[:, :1] + D * nr[:, :1]; Y = q2[:, 1:] + D * nr[:, 1:]; co = np.stack([R * np.sin(G), np.broadcast_to(Y, G.shape), R * np.cos(G)], -1); c, r, m = s.pinta(co + seed, tono, D); s.grid(co, c, r, m, wrap=full)

    def tubo(s, pts, r, tono, k=(6, 20), disp=None, sub=6, seed=0.0, cap=True):
        p = np.asarray(pts, float); R = np.broadcast_to(np.asarray(r, float), (len(p),)); 
        if s.hi and sub > 1:
            t = np.linspace(0, len(p) - 1, (len(p) - 1) * sub + 1); i = np.clip(t.astype(int), 0, len(p) - 2); f = (t - i)[:, None]; P = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]; p = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); R = np.interp(t, np.arange(len(R)), R)
        if cap: p = np.concatenate([p[:1], p, p[-1:]]); R = np.concatenate([[1e-4], R, [1e-4]])
        n = k[1] if s.hi else k[0]; t = np.gradient(p, axis=0); t[0], t[-1] = t[1], t[-2]; t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; up = V(0, 1, 0) if abs(t[0, 1]) < 0.9 else V(1, 0, 0); g = np.arange(n) / n * 2 * PI; o = []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for i in range(len(p)): x = np.cross(up, t[i]); x /= np.linalg.norm(x) + 1e-9; y = np.cross(t[i], x); up = y; e = disp(g, L[i]) if s.hi and disp else 0; o.append(p[i] + ((R[i] + e * (R[i] > 1e-3)) * np.cos(g))[:, None] * x + ((R[i] + e * (R[i] > 1e-3)) * np.sin(g))[:, None] * y)
        co = np.stack(o); c, r_, m = s.pinta(co + seed, tono); s.grid(co, c, r_, m, wrap=True)

    def caja(s, a, b, tono, bev=0.003, skip='', seed=0.0):
        """A box from corner a to corner b; the fine one with worn edges."""
        a, b = np.asarray(a, float), np.asarray(b, float); c, h = (a + b) / 2, (b - a) / 2
        for ax in range(3):
            for sg in (-1, 1):
                if 'xyz'[ax] + '-+'[sg > 0] in skip: continue
                u, v = (ax + 1) % 3, (ax + 2) % 3
                if s.hi: e = min(bev, h.min() * 0.8); f = lambda H: np.unique(np.concatenate([np.linspace(-H, -H + e, 4), np.linspace(-H + e, H - e, max(2, int(H / 0.004))), np.linspace(H - e, H, 4)])); gu, gv = f(h[u]), f(h[v])
                else: gu, gv = V(-h[u], h[u]), V(-h[v], h[v]); e = 0
                U, W = np.meshgrid(gu, gv); co = np.zeros((*U.shape, 3)); co[..., u], co[..., v], co[..., ax] = U, W, sg * h[ax]
                if e: # round the edges
                    inn = np.clip(co, -(h - e), h - e); d = co - inn; co = inn + d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9) * e
                co = co + c; co = co if sg > 0 else co[:, ::-1]; q, r, m = s.pinta(co + seed, tono); s.grid(co, q, r, m)

    def objeto(s, name):
        o = super().objeto(name); l = o.data.uv_layers.new(name='uv'); u = np.concatenate(s.UV).astype(np.float32); l.data.foreach_set('uv', u.ravel()); o['tinta'] = 1; o.data.attributes.new('tin', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([np.concatenate(s.V), np.ones((s.n, 1))], 1).astype(np.float32).ravel()); return o


# ───────── stuffs: place, push -> colour, roughness, metal ─────────
def hierro(p, d): r = sst(0.55, 0.95, fbm(p, 24, 5, 0.65)); c = mix(rgb(50, 49, 49), rgb(66, 63, 60), 0.5 + 0.5 * fbm(p, 60, 3)); return mix(c, rgb(104, 62, 38), r * 0.7), 0.50 + 0.3 * r, 0.0
def bronce(p, d): w = 0.5 + 0.5 * fbm(p, 30, 4); return mix(rgb(96, 70, 38), rgb(172, 132, 72), w), 0.42 - 0.12 * w, 0.92
def barro(p, d, col=(182, 104, 66)):
    c = mix(rgb(*col) * 0.90, rgb(*col) * 1.10, 0.5 + 0.7 * fbm(p, 9, 4)); c = c * (1 + 0.07 * fbm(p * V(1, 3, 1), 70, 3))[..., None]; lime = sst(0.30, 0.95, fbm(p, 7, 6, 0.62) + 0.55 * sst(0.16, 0.0, p[..., 1] % 50) - 0.05); c = mix(c, rgb(206, 190, 170), lime * 0.5); mos = sst(0.6, 1.0, fbm(p + 9, 11, 5, 0.6) + 0.35 * sst(0.10, 0.0, p[..., 1] % 50)); return mix(c, rgb(78, 82, 50), mos * 0.5), 0.88, 0.0
def marmol(p, d):
    v = np.exp(-(fbm(p, 2.4, 5, 0.6) / 0.05) ** 2) * 0.5 + np.exp(-(fbm(p + 5, 5, 4, 0.6) / 0.04) ** 2) * 0.25; c = mix(rgb(224, 219, 208), rgb(206, 200, 189), 0.5 + 0.5 * fbm(p, 3, 4)); c = mix(c, rgb(150, 150, 152), v * 0.7); st = sst(0.1, 0.7, fbm(p * V(1, 0.25, 1), 9, 5, 0.6)); return mix(c, rgb(150, 134, 100), st * 0.35), 0.36 + 0.2 * st, 0.0
def roble(p, d): g = fbm(p * V(1, 0.05, 1), 160, 4, 0.7); c = mix(rgb(98, 68, 42), rgb(148, 108, 70), np.clip(0.5 + 0.5 * g + 0.25 * fbm(p, 5, 3), 0, 1)); w = sst(0.2, 0.75, fbm(p * V(1, 0.3, 1), 6, 5, 0.6)); return mix(c, rgb(52, 32, 26), w * 0.6), 0.66, 0.0
def pintada(p, d): g = fbm(p * V(1, 0.15, 1), 90, 4, 0.7); ch = sst(0.62, 0.8, fbm(p, 30, 5, 0.66) + 0.25 * sst(0.10, 0.0, p[..., 1] % 50)); return mix(np.broadcast_to(rgb(226, 224, 216), p.shape) * (1 + 0.05 * g)[..., None], rgb(150, 118, 86), ch), 0.40 + 0.35 * ch, 0.0
def enea(p, d): return mix(rgb(150, 116, 62), rgb(222, 190, 126), np.clip(0.55 + 0.6 * fbm(p * V(1, 1, 1), 60, 3) + d * 160, 0, 1)), 0.78, 0.0
def soga(p, d): return mix(rgb(128, 100, 62), rgb(204, 176, 124), np.clip(0.5 + d * 220 + 0.3 * fbm(p, 80, 3), 0, 1)), 0.85, 0.0
def cera(p, d): return np.broadcast_to(rgb(238, 226, 196), p.shape), 0.5, 0.0
curva = lambda pts, n: (lambda P, t: np.stack([np.interp(t, np.arange(len(P)), P[:, k]) for k in range(P.shape[1])], -1) if len(P) < 3 else _cr(P, t))(np.asarray(pts, float), np.linspace(0, len(pts) - 1, n))
def _cr(p, t): i = np.clip(t.astype(int), 0, len(p) - 2); f = (t - i)[:, None]; P = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def rot(ax, g, at=(0, 0, 0)): c, s = math.cos(g), math.sin(g); T = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; T[i, i] = T[j, j] = c; T[i, j] = -s; T[j, i] = s; T[:3, 3] = at; return T


# ───────── the pieces ─────────
def farol(M):      # head of the lantern: 0..0.875 high, the glass (M.vidrio, drawn by the game) goes from 0.125 to 0.5, 0.108 to 0.186 from the axis
    Q = math.sqrt(2)
    M.rev([(0.012, -0.02), (0.05, 0.0), (0.046, 0.03), (0.03, 0.05), (0.05, 0.07), (0.075, 0.085)], hierro, (10, 48))
    for i in range(4): # tray, panes' frames, roof: one side at a time
        M.T = rot('y', i * PI / 2); M.caja((-0.13, 0.095, 0.098), (0.13, 0.13, 0.128), hierro, skip='z-'); M.grid(np.array([[[-0.03, 0.080, 0.03], [0.03, 0.080, 0.03]], [[-0.12, 0.098, 0.12], [0.12, 0.098, 0.12]]])[::-1, ::-1], *hierro(np.zeros((2, 2, 3)), 0))
        bar = lambda x0, y0, z0, x1, y1, z1, w, cap=False: M.tubo([(x0, y0, z0), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1, y1, z1)], w, hierro, (4, 16), cap=cap)
        at = lambda y: 0.108 + (y - 0.125) / 0.375 * 0.078 + 0.003
        for x in (-1, 1): bar(x * at(0.125), 0.125, at(0.125), x * at(0.5), 0.5, at(0.5), 0.0095) if x > 0 else None
        bar(-at(0.41), 0.41, at(0.41), at(0.41), 0.41, at(0.41), 0.006); bar(0, 0.13, at(0.13), 0, 0.41, at(0.41), 0.0045)
        for x in (-1, 1): bar(0, 0.41, at(0.41), x * at(0.495) * 0.55, 0.495, at(0.495), 0.004)
        M.caja((-0.212, 0.492, 0.17), (0.212, 0.532, 0.212), hierro, 0.005, skip='z-')
        n = 24 if M.hi else 5; t = np.linspace(0, 1, n); prof = curva([(0.212, 0.532), (0.165, 0.565), (0.125, 0.615), (0.095, 0.675), (0.080, 0.70)], n); w = 40 if M.hi else 2; u = np.linspace(-1, 1, w); co = np.stack([prof[:, :1] * u[None], np.repeat(prof[:, 1:], w, 1), np.repeat(prof[:, :1], w, 1)], -1)
        if M.hi: seam = np.exp(-((1 - np.abs(u)) / 0.05) ** 2) * 0.004 + 0.0015 * np.exp(-(u / 0.03) ** 2); co[..., 1] += seam; co[..., 2] += seam
        M.grid(co, *hierro(co + i, 0)); M.caja((-0.088, 0.70, 0.06), (0.088, 0.722, 0.088), hierro, 0.003, skip='z-')
        g = PI / 4; M.T = rot('y', i * PI / 2 + PI / 4); M.rev([(0.017, 0.53), (0.013, 0.545), (0.020, 0.56), (0.011, 0.575), (0.008, 0.60), (0.0, 0.635)], hierro, (5, 24)) if False else None
        M.T = M.T @ np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0.283], [0, 0, 0, 1.0]]); M.rev([(0.016, 0.528), (0.012, 0.545), (0.021, 0.562), (0.012, 0.58), (0.006, 0.605), (0.0, 0.64)], hierro, (5, 24))
    M.T = np.eye(4)
    for i in range(10): # crown of leaves
        M.T = rot('y', i * PI / 5); h, w = (12, 9) if M.hi else (3, 2); t = np.linspace(0, 1, h)[:, None]; u = np.linspace(-1, 1, w)[None]; wd = 0.026 * (1 - t ** 2.2) ; co = np.stack([u * wd, 0.722 + 0.070 * np.sin(t * 1.5) * np.ones_like(u), 0.070 + 0.034 * t ** 2 - (0.004 * u ** 2)], -1); M.grid(co, *hierro(co + i, 0)); M.grid(co[:, ::-1] - V(0, 0, 0.002), *hierro(co + i, 0))
    M.T = np.eye(4); M.rev([(0.062, 0.70), (0.055, 0.745), (0.030, 0.775), (0.018, 0.79), (0.026, 0.808), (0.017, 0.825), (0.008, 0.845), (0.0, 0.88)], hierro, (8, 40)); M.rev([(0.028, 0.128), (0.016, 0.14), (0.014, 0.165), (0.024, 0.175)], bronce, (6, 32)); M.rev([(0.011, 0.17), (0.0105, 0.25), (0.0, 0.254)], cera, (6, 24))


def brazo(M):      # bracket of a wall lantern: plate at z 0, the lantern stands on (0, 0.09, 0.5)
    M.caja((-0.045, -0.36, 0), (0.045, 0.14, 0.012), hierro, 0.004, skip='z-'); [M.rev([(0.013, 0), (0.012, 0.005), (0.0, 0.010)], hierro, (6, 24)) for y in (-0.31, -0.10, 0.09) if not setattr(M, 'T', rot('x', PI / 2, (0, y, 0.012)))]; M.T = np.eye(4); z = lambda q: [(0, y, x) for x, y in q]; cr = lambda q, n: curva(z(q), n)
    M.tubo(cr([(0.0, 0.06), (0.15, 0.072), (0.33, 0.060), (0.5, 0.055)], 7), 0.013, hierro, (6, 20)); M.tubo(cr([(0.01, -0.31), (0.16, -0.285), (0.29, -0.19), (0.355, -0.06), (0.32, 0.025), (0.24, 0.03), (0.205, -0.035), (0.245, -0.085), (0.285, -0.055)], 19), np.linspace(0.013, 0.007, 19), hierro, (6, 20)); M.tubo(cr([(0.01, -0.15), (0.085, -0.17), (0.145, -0.11), (0.125, -0.035), (0.065, -0.03), (0.05, -0.075), (0.085, -0.095)], 14), np.linspace(0.009, 0.005, 14), hierro, (5, 18)); M.tubo(cr([(0.36, 0.055), (0.42, 0.02), (0.47, -0.03), (0.435, -0.06), (0.405, -0.035)], 9), np.linspace(0.008, 0.005, 9), hierro, (5, 18))
    M.T = rot('y', 0, (0, 0, 0.5)); M.rev([(0.0, -0.045), (0.016, -0.03), (0.010, -0.012), (0.024, 0.0), (0.030, 0.03), (0.022, 0.06), (0.040, 0.082), (0.044, 0.09)], hierro, (8, 40)); M.T = np.eye(4)
    for y0, x in ((-0.24, 0.06), (0.06, 0.12)): M.caja((-0.017, y0 - 0.017, x), (0.017, y0 + 0.017, x + 0.014), hierro, 0.003) if y0 > 0 else None


def farola(M):     # cast column of the street lamps, 0..3.33 high
    fl = lambda g, t, r, y: np.where((y > 0.80) & (y < 2.5), -0.006 * np.abs(np.sin(g * 6)) ** 0.7 * sst(0.80, 0.86, y) * sst(2.5, 2.44, y), 0) + np.where((y > 0.20) & (y < 0.5), 0.010 * np.maximum(0, np.cos(g * 8)) ** 2 * np.sin((y - 0.2) / 0.3 * PI) ** 0.5, 0) + np.where((y > 0.535) & (y < 0.63), 0.006 * np.abs(np.cos(g * 10)), 0) + np.where((y > 2.60) & (y < 2.72), 0.006 * np.abs(np.cos(g * 6)), 0)
    M.rev([(0.205, 0), (0.205, 0.10), (0.195, 0.115), (0.178, 0.125), (0.160, 0.165), (0.146, 0.22), (0.128, 0.36), (0.126, 0.49), (0.142, 0.52), (0.158, 0.55), (0.158, 0.60), (0.142, 0.635), (0.112, 0.655), (0.094, 0.70), (0.088, 0.76), (0.096, 0.78), (0.085, 0.80), (0.079, 0.86), (0.058, 2.48), (0.070, 2.50), (0.070, 2.53), (0.056, 2.55), (0.060, 2.60), (0.088, 2.65), (0.088, 2.69), (0.062, 2.74), (0.044, 2.80), (0.036, 3.0), (0.038, 3.15), (0.062, 3.18), (0.070, 3.21), (0.052, 3.25), (0.036, 3.29), (0.036, 3.33)], hierro, (16, 192), fl, 0.005)


def barril(M):     # butt used as a table, 0.88 high, 0.315 at the belly
    r = lambda y: 0.25 + 0.065 * np.sin(PI * y / 0.88); st = 22; rs = np.random.default_rng(4); w = np.concatenate([[0], np.cumsum(rs.uniform(0.75, 1.25, st))]); w = w / w[-1] * 2 * PI; tone = rs.uniform(-1, 1, st)
    ix = lambda g: np.clip(np.searchsorted(w, np.mod(g, 2 * PI), 'right') - 1, 0, st - 1)
    def d(g, t, R, y): i = ix(g); e = np.minimum(np.mod(g, 2 * PI) - w[i], w[i + 1] - np.mod(g, 2 * PI)) * R; return -0.0045 * np.exp(-(e / 0.0028) ** 2) + 0.0012 * tone[i] + 0.0012 * np.minimum(e / 0.03, 1)
    def tono(p, q): g = np.arctan2(p[..., 0], p[..., 2]); c, ro, m = roble(p + tone[ix(g)][..., None] * 3, q); c = c * (1 + 0.16 * tone[ix(g)])[..., None]; return mix(c, rgb(28, 18, 14), sst(-0.001, -0.004, q) * 0.9), ro, m
    Y = np.linspace(0, 0.88, 9); M.rev([(r(y), y) for y in Y], tono, (20, 330), d, 0.006); M.rev([(r(0.88), 0.88), (r(0.88) - 0.022, 0.882), (r(0.88) - 0.028, 0.855)], roble, (20, 120))
    n = 160 if M.hi else 3; R0 = r(0.88) - 0.02; u = np.linspace(-1, 1, n); X, Z = np.meshgrid(u * R0, -u * R0) if M.hi else (None, None)
    def tapa(p, q): b = np.floor((p[..., 0] + 1) / 0.082); e = np.abs((p[..., 0] + 1) / 0.082 - b - 0.5) * 2; c, ro, m = roble(p[..., [0, 2, 1]] + b[..., None] * 1.7, q); wet = np.exp(-((np.hypot(p[..., 0] - 0.06, p[..., 2] + 0.04) - 0.055) / 0.006) ** 2) * 0.5; return mix(c * (0.95 + 0.12 * np.sin(b * 4.1))[..., None], rgb(26, 17, 13), np.maximum(sst(0.94, 0.99, e), wet * 0.6)), ro, m
    k = 24 if M.hi else 1; g = np.arange(96 if M.hi else 20) / (96 if M.hi else 20) * 2 * PI; rr = np.linspace(R0, 1e-4, 60 if M.hi else 2); co = np.stack([rr[:, None] * np.sin(g), np.full((len(rr), len(g)), 0.857), rr[:, None] * np.cos(g)], -1)
    if M.hi: b = (co[..., 0] + 1) / 0.082; e = np.abs(b - np.floor(b) - 0.5) * 2; co[..., 1] -= 0.004 * sst(0.93, 1, e)
    M.grid(co, *tapa(co, 0), wrap=True)
    for y in (0.03, 0.20, 0.60, 0.78): # hoops, riveted
        h = 0.052; nv = lambda g, t, R, yy: 0.0045 * sum(np.exp(-(((np.mod(g - 0.4 + PI, 2 * PI) - PI) * R - dx) ** 2 + (yy - y - dy) ** 2) / 0.007 ** 2) for dx, dy in ((-0.014, h / 2), (0.014, h / 2))) + 0.0006 * np.sin(g * 9); M.rev([(r(y) + 0.0005, y - 0.001), (r(y) + 0.005, y), (r(y + h / 2) + 0.0055, y + h / 2), (r(y + h) + 0.005, y + h), (r(y + h) + 0.0005, y + h + 0.001)], hierro, (20, 220), nv, 0.004)
    M.T = rot('x', PI / 2, (0, 0.44, 0.311)); M.rev([(0.027, 0), (0.024, 0.024), (0.018, 0.027), (0.0, 0.027)], roble, (8, 32)); M.T = np.eye(4)


def silla(M):      # low chair of painted wood and rush, seat at 0.46; what is painted is left white, the game tints it
    P = pintada; w, d = 0.19, 0.18; M.tinta = V(0, 0, 0)       # tinta 0 = take the tint
    def pata(x, z, y0, y1, r, lean=0.0): # a turned leg
        n = 9; Y = np.linspace(0, 1, n); q = [(r * (0.78 + 0.22 * min(1, 6 * min(t, 1 - t) + 0.2)) * (1.12 if abs(t - 0.5) < 0.07 and y1 - y0 < 0.5 else 1), t * (y1 - y0)) for t in Y]; M.T = rot('x', -lean, (x, y0, z)); M.rev([(0.0, 0)] + q + [(0.0, y1 - y0 + 0.006)], P, (7, 40), lambda g, t, R, y: 0.0016 * (np.cos(y * 2 * PI / 0.022) > 0.2) * (np.abs(y - (y1 - y0) * 0.78) < 0.034)); M.T = np.eye(4)
    for s in (-1, 1): pata(s * w, d, 0, 0.485, 0.019); pata(s * w * 0.95, -d - 0.01, 0, 0.46, 0.019); pata(s * w * 0.95, -d - 0.01, 0.45, 0.965, 0.018, 0.14)
    for y in (0.20, 0.32):
        for s in (-1, 1): M.tubo([(s * w, y, d), (s * w * 0.975, y, 0), (s * w * 0.95, y, -d)], (0.009, 0.0115, 0.009), P, (5, 22), cap=False)
        M.tubo([(-w, y + 0.03, d), (0, y + 0.03, d), (w, y + 0.03, d)], (0.009, 0.012, 0.009), P, (5, 22), cap=False)
    M.tubo([(-w, 0.24, -d - 0.01), (0, 0.24, -d - 0.01), (w, 0.24, -d - 0.01)], 0.010, P, (5, 22), cap=False)
    for y, h in ((0.60, 0.05), (0.715, 0.05), (0.855, 0.095)): # slats of the back, bowed, the top one with its crest
        n, m = (60, 16) if M.hi else (6, 2); u = np.linspace(-1, 1, n)[None]; v = np.linspace(0, 1, m)[:, None]; top = h * (1 + (0.28 * np.cos(u * PI / 2) if h > 0.06 else 0.12 * np.cos(u * PI / 2))); zz = -d - 0.01 - (y - 0.45) * 0.141 - 0.018 * np.cos(u * PI / 2); Y = y - h / 2 + v * top; f = np.stack([np.broadcast_to(u * w * 0.93, Y.shape), Y, np.broadcast_to(zz, Y.shape) - (Y - y) * 0.141], -1)
        def dib(p, q): # flowers painted by hand on the top slat
            c, r, m_ = P(p, q)
            if h > 0.06:
                for fx, fy, R, col in ((0, 0.012, 0.024, (206, 60, 52)), (-0.075, 0.004, 0.017, (232, 178, 60)), (0.075, 0.004, 0.017, (232, 178, 60)), (-0.125, 0.0, 0.010, (240, 236, 226)), (0.125, 0.0, 0.010, (240, 236, 226))): X, YY = p[..., 0] - fx, p[..., 1] - y - fy; a_ = np.arctan2(YY, X); rr = np.hypot(X, YY); c = mix(c, rgb(*col), rr < R * (0.72 + 0.28 * np.cos(5 * a_))); c = mix(c, rgb(250, 236, 170), rr < R * 0.26)
            return c, r, m_
        T = V(0, 0, 0.007); M.tinta = V(0, 0, 0) if h < 0.06 else V(0, 0, 0); M.grid(f + T, *dib(f, 0)); M.grid(f[:, ::-1] - T, *P(f, 0)); e = np.stack([f[-1] + T, f[-1] - T]); M.grid(e, *P(e, 0)); e = np.stack([f[0] - T, f[0] + T]); M.grid(e, *P(e, 0))
    M.tinta = V(1, 1, 1); n = 150 if M.hi else 5; u = np.linspace(-1, 1, n); X, Z = np.meshgrid(u * 0.208, -u * 0.203); q = np.maximum(np.abs(X / 0.208), np.abs(Z / 0.203)); y = 0.468 - 0.020 * (1 - q ** 2) - 0.022 * sst(0.9, 1.0, q) ** 2; k = 0
    if M.hi: side = np.abs(X / 0.208) > np.abs(Z / 0.203); st = np.where(side, Z, X); k = 0.0026 * np.abs(np.cos(st * PI / 0.0085)) - 0.003 * np.exp(-((np.abs(X / 0.208) - np.abs(Z / 0.203)) / 0.03) ** 2)
    co = np.stack([X, y + k, Z], -1); M.grid(co, *enea(co, k if M.hi else np.zeros_like(X))); s_ = np.linspace(-1, 1, 40 if M.hi else 2)
    for i in range(4): M.T = rot('y', i * PI / 2); L, D = (0.203, 0.208) if i % 2 else (0.208, 0.203); v = np.linspace(0, 1, 10 if M.hi else 2)[:, None]; co = np.stack([np.broadcast_to(s_ * L, (len(v), len(s_))), np.broadcast_to(0.424 + v * 0.024, (len(v), len(s_))), np.full((len(v), len(s_)), D)], -1); M.grid(co, *enea(co, np.zeros(co.shape[:2])))
    M.T = np.eye(4)


def tiesto(M):     # flower pot of clay, 0.48 high, 0.30 at the lip
    an = lambda g, t, R, y: 0.0016 * np.sin(y * 2 * PI / 0.017 + 0.6 * np.sin(g)) * (y < 0.39) + 0.004 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 6, 3) + 0.004 * np.cos(g * 26) * np.exp(-((y - 0.443) / 0.018) ** 2) * (R > 0.28)
    M.rev([(0.0, 0.0), (0.185, 0), (0.20, 0.008), (0.205, 0.028), (0.196, 0.042), (0.176, 0.048), (0.170, 0.06), (0.182, 0.11), (0.212, 0.20), (0.238, 0.30), (0.250, 0.375), (0.252, 0.398), (0.274, 0.405), (0.294, 0.42), (0.301, 0.445), (0.294, 0.47), (0.274, 0.482), (0.255, 0.476), (0.248, 0.45), (0.244, 0.42)], barro, (20, 200), an, 0.004)
    g = np.arange(64 if M.hi else 12) / (64 if M.hi else 12) * 2 * PI; rr = np.linspace(0.247, 1e-4, 40 if M.hi else 2)[:, None]; co = np.stack([rr * np.sin(g), np.full((len(rr), len(g)), 0.435), rr * np.cos(g)], -1); h = fbm(co, 30, 4) * 0.012 if M.hi else 0; co[..., 1] += h; c = mix(rgb(48, 34, 24), rgb(84, 62, 44), 0.5 + 0.5 * fbm(co, 60, 3)); M.grid(co, c, 0.95, wrap=True)


def tinaja(M):     # great jar, 1.36 high
    an = lambda g, t, R, y: 0.0045 * np.sin(y * 2 * PI / 0.055 + 0.9 * np.sin(g + 1)) * (y < 1.2) + 0.012 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 2.6, 4) + 0.006 * np.sin(g * 34 + y * 40) * np.exp(-((y - 0.98) / 0.012) ** 2)
    M.rev([(0.0, 0.0), (0.19, 0.0), (0.21, 0.02), (0.235, 0.08), (0.33, 0.24), (0.41, 0.42), (0.455, 0.60), (0.468, 0.76), (0.452, 0.92), (0.40, 1.07), (0.33, 1.17), (0.275, 1.225), (0.250, 1.26), (0.256, 1.29), (0.29, 1.31), (0.308, 1.335), (0.300, 1.36), (0.27, 1.362), (0.235, 1.34), (0.212, 1.27), (0.215, 1.18)], lambda p, d: barro(p, d, (172, 100, 66)), (24, 260), an, 0.006); g = np.arange(12) / 12 * 2 * PI; co = np.stack([np.outer([0.22, 1e-4], np.sin(g)), np.full((2, 12), 1.19), np.outer([0.22, 1e-4], np.cos(g))], -1); M.grid(co, rgb(26, 20, 16), 0.95, wrap=True)
    tw = lambda g, t, R, y: 0.004 * np.sin(g * 60 + np.arctan2(y - 1.245, R - 0.262)); M.rev([(0.262 + 0.017 * math.cos(b), 1.245 + 0.017 * math.sin(b)) for b in np.linspace(-PI * 0.75, PI * 0.75, 6)], soga, (24, 480), tw, 0.003)


def cantaro(M):    # water jug, 0.475 high
    an = lambda g, t, R, y: 0.0013 * np.sin(y * 2 * PI / 0.016 + 0.7 * np.sin(g)) + 0.003 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 8, 3); t = lambda p, d: barro(p, d, (196, 128, 84))
    M.rev([(0.0, 0), (0.080, 0), (0.088, 0.008), (0.090, 0.022), (0.112, 0.06), (0.145, 0.12), (0.163, 0.185), (0.164, 0.235), (0.146, 0.295), (0.108, 0.345), (0.072, 0.375), (0.056, 0.40), (0.053, 0.43), (0.060, 0.455), (0.076, 0.470), (0.077, 0.478), (0.066, 0.480), (0.052, 0.462), (0.043, 0.43), (0.043, 0.39)], t, (18, 160), an, 0.003); M.grid(np.stack([np.outer([0.046, 1e-4], np.sin(np.arange(8) * PI / 4)), np.full((2, 8), 0.395), np.outer([0.046, 1e-4], np.cos(np.arange(8) * PI / 4))], -1), rgb(26, 20, 16), 0.95, wrap=True)
    M.tubo(curva([(0, 0.435, 0.050), (0, 0.452, 0.095), (0, 0.42, 0.142), (0, 0.35, 0.160), (0, 0.27, 0.146)], 8), (0.017, 0.015, 0.014, 0.014, 0.014, 0.015, 0.017, 0.022), t, (7, 30), lambda g, l: 0.0012 * np.cos(g * 4))


def cesto(M):      # basket of cane, 0.28 high
    we = lambda g, t, R, y: 0.0045 * np.cos(g * 22 + PI * np.floor(y / 0.0125)) * np.abs(np.sin(y * PI / 0.0125)) ** 0.5 + 0.001; M.rev([(0.0, 0.004), (0.155, 0.0), (0.175, 0.012), (0.205, 0.07), (0.225, 0.14), (0.238, 0.215), (0.243, 0.25)], enea, (18, 352), we, 0.0022); M.rev([(0.236, 0.25), (0.226, 0.21), (0.212, 0.14), (0.19, 0.06)], enea, (18, 352), we, 0.0022)
    tw = lambda g, t, R, y: 0.0035 * np.sin(g * 44 + 2 * np.arctan2(y - 0.262, R - 0.242)); M.rev([(0.242 + 0.014 * math.cos(b), 0.262 + 0.014 * math.sin(b)) for b in np.linspace(-PI * 0.7, PI * 1.1, 7)], soga, (18, 400), tw, 0.002)
    for s in (-1, 1): M.tubo(curva([(s * 0.236, 0.21, -0.085), (s * 0.262, 0.315, -0.06), (s * 0.272, 0.352, 0), (s * 0.262, 0.315, 0.06), (s * 0.236, 0.21, 0.085)], 9), 0.0115, soga, (6, 28), lambda g, l: 0.0028 * np.sin(g * 3 + l * 330), 12)


def pino(p, d): g = fbm(p * V(0.06, 1, 1), 120, 4, 0.7); k = np.exp(-(np.hypot((np.mod(p[..., 0] * 7.3 + np.floor(p[..., 1] * 9) * 0.37, 1) - 0.5) / 7.3, (np.mod(p[..., 1] * 9, 1) - 0.5) / 9) / 0.007) ** 2) * (np.sin(np.floor(p[..., 1] * 9) * 5.1) > 0.2); c = mix(rgb(150, 112, 68), rgb(206, 170, 116), np.clip(0.5 + 0.5 * g + 0.25 * fbm(p, 4, 3), 0, 1)); w = sst(0.15, 0.8, fbm(p, 5, 5, 0.62)); return mix(mix(c, rgb(104, 84, 60), w * 0.55), rgb(70, 40, 22), k * 0.8), 0.76, 0.0


def caja(M):       # orange crate 0.56 x 0.39 x 0.42, scaled by the game to each size
    w, h, d = 0.28, 0.39, 0.21; rs = np.random.default_rng(5)
    if M.hi:
        for ax in (0, 1):
            for sg in (-1, 1):
                for j in range(3): # three boards a side, not two alike
                    y0 = j * h / 3 + 0.003 + rs.uniform(0, 0.003); y1 = (j + 1) * h / 3 - 0.003 - rs.uniform(0, 0.003); o = rs.uniform(-0.0015, 0.0015); L = (w, d)[ax]; T = (d, w)[ax]; M.T = rot('y', (0 if sg > 0 else PI) if ax == 0 else sg * PI / 2); M.caja((-L + 0.001, y0, T - 0.013), (L - 0.001, y1, T - 0.003 + o), pino, 0.0025, seed=j * 1.7 + ax * 3 + sg)
                M.T = np.eye(4)
        M.caja((-w + 0.01, 0.012, -d + 0.01), (w - 0.01, 0.02, d - 0.01), lambda p, q: (np.broadcast_to(rgb(30, 22, 16), p.shape), 0.9, 0.0))
        for j in range(3): M.caja((-w + 0.008, h - 0.012, -d + 0.008 + j * 0.135), (w - 0.008, h - 0.002, -d + 0.134 + j * 0.135), pino, 0.0025, seed=9 + j)
    else: M.caja((-w + 0.002, 0.003, -d + 0.004), (w - 0.002, h - 0.002, d - 0.004), pino)
    for sg in (-1, 1): # battens, nailed
        M.T = rot('y', 0 if sg > 0 else PI)
        for x in (-w + 0.004, w - 0.054): M.caja((x, 0.0, d - 0.004), (x + 0.05, h, d + 0.009), lambda p, q: pino(p[..., [1, 0, 2]], q), 0.003, skip='z-', seed=sg + x)
        if M.hi:
            for x in (-w + 0.029, w - 0.029):
                for j in range(3):
                    for dy in (-0.03, 0.03): M.T = rot('y', 0 if sg > 0 else PI) @ rot('x', PI / 2, (x + 0.006 * (dy > 0), (j + 0.5) * h / 3 + dy, d + 0.0085)); M.rev([(0.004, 0), (0.0036, 0.0012), (0.0, 0.0016)], hierro, (6, 12), paso=0.001)
        M.T = rot('y', sg * PI / 2); M.tubo(curva([(-0.075, h * 0.72, w - 0.006), (-0.062, h * 0.66, w + 0.012), (0, h * 0.56, w + 0.018), (0.062, h * 0.66, w + 0.012), (0.075, h * 0.72, w - 0.006)], 9), 0.0085, soga, (5, 26), lambda g, l: 0.0022 * np.sin(g * 3 + l * 420), 14)
    M.T = np.eye(4)


def mesa(M):       # cafe table: marble top 0.45, brass rim, cast foot
    M.rev([(0.0, 0.713), (0.42, 0.713), (0.435, 0.718)], marmol, (28, 160)); M.rev([(0.435, 0.716), (0.454, 0.717), (0.4555, 0.728), (0.454, 0.7395), (0.447, 0.7445)], bronce, (28, 240), None, 0.002); g = np.arange(240 if M.hi else 28) / (240 if M.hi else 28) * 2 * PI; rr = np.linspace(0.448, 1e-4, 200 if M.hi else 2)[:, None]; co = np.stack([rr * np.sin(g), np.full((len(rr), len(g)), 0.746), rr * np.cos(g)], -1); c, r, m = marmol(co * 2.2, 0); ring = sum(np.exp(-((np.hypot(co[..., 0] - x, co[..., 2] - z) - 0.036) / 0.0025) ** 2) for x, z in ((0.16, 0.1), (-0.12, 0.2), (-0.05, -0.21))); c = mix(c, rgb(120, 84, 52), np.clip(ring, 0, 1) * 0.35); M.grid(co, c, r, m, wrap=True)
    fl = lambda g, t, R, y: 0.0035 * np.abs(np.cos(g * 6)) * ((y > 0.40) & (y < 0.60)) + 0.005 * np.abs(np.cos(g * 5)) * ((y > 0.09) & (y < 0.20))
    M.rev([(0.0, 0.075), (0.030, 0.08), (0.050, 0.10), (0.056, 0.14), (0.044, 0.185), (0.028, 0.21), (0.024, 0.29), (0.036, 0.315), (0.042, 0.335), (0.034, 0.36), (0.022, 0.38), (0.021, 0.60), (0.030, 0.62), (0.028, 0.64), (0.050, 0.67), (0.11, 0.70), (0.12, 0.713)], hierro, (12, 120), fl, 0.003)
    for i in range(3):
        M.T = rot('y', i * 2 * PI / 3); q = lambda l, n: curva([(0, y, z) for z, y in l], n); M.tubo(q([(0.03, 0.20), (0.10, 0.205), (0.175, 0.16), (0.215, 0.085), (0.26, 0.03), (0.315, 0.022)], 11), np.linspace(0.017, 0.014, 11), hierro, (6, 22)); M.tubo(q([(0.045, 0.10), (0.10, 0.09), (0.145, 0.115), (0.135, 0.155), (0.105, 0.15), (0.108, 0.128)], 10), np.linspace(0.010, 0.006, 10), hierro, (5, 18)); M.T = rot('y', i * 2 * PI / 3, (0, 0, 0)) @ rot('x', 0, (0, 0, 0.318)); M.rev([(0.027, 0.0), (0.027, 0.008), (0.018, 0.022), (0.0, 0.034)], hierro, (8, 30))
    M.T = np.eye(4)


def fuente(M):     # patio fountain of marble: basin of 1.26, cup and jet
    ga = lambda g, t, R, y: 0.022 * np.abs(np.cos(g * 16)) ** 0.8 * sst(0.10, 0.17, y) * sst(0.40, 0.33, y) * (R > 1.1) + 0.0012 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 14, 4)
    M.rev([(1.33, 0), (1.33, 0.075), (1.315, 0.10), (1.21, 0.105), (1.175, 0.13), (1.155, 0.20), (1.175, 0.29), (1.215, 0.355), (1.26, 0.385), (1.272, 0.41), (1.268, 0.44), (1.245, 0.455), (1.13, 0.455), (1.10, 0.435), (1.075, 0.36), (1.03, 0.29), (0.85, 0.235), (0.55, 0.205), (0.17, 0.20)], marmol, (40, 640), ga, 0.008)
    gb = lambda g, t, R, y: np.where((y > 0.70) & (y < 0.865), 0.016 * np.abs(np.cos(g * 9)) ** 0.8 * np.sin(np.clip((y - 0.70) / 0.165, 0, 1) * PI) ** 0.6 * (R > 0.09), 0) + np.where((y > 0.27) & (y < 0.60), 0.006 * np.abs(np.cos(g * 6)), 0) * (R < 0.2)
    M.rev([(0.20, 0.20), (0.195, 0.235), (0.165, 0.25), (0.135, 0.29), (0.105, 0.36), (0.085, 0.46), (0.080, 0.54), (0.092, 0.585), (0.112, 0.605), (0.108, 0.63), (0.078, 0.655), (0.075, 0.685), (0.14, 0.70), (0.26, 0.745), (0.37, 0.805), (0.43, 0.86), (0.452, 0.872), (0.45, 0.89), (0.425, 0.894), (0.385, 0.875), (0.28, 0.825), (0.14, 0.80), (0.075, 0.80)], marmol, (28, 360), gb, 0.004); M.rev([(0.075, 0.80), (0.062, 0.83), (0.048, 0.88), (0.046, 0.94), (0.062, 0.985), (0.070, 1.01), (0.055, 1.035), (0.032, 1.05), (0.026, 1.075), (0.0, 1.085)], marmol, (12, 90), lambda g, t, R, y: 0.006 * np.abs(np.cos(g * 5)) * (y > 0.95), 0.003)


# density in the sheet (pixels are shared out by it): small things seen from near get more
PIEZAS = dict(farol=(farol, 2.2), brazo=(brazo, 1.5), farola=(farola, 0.62), barril=(barril, 0.95), silla=(silla, 1.15), tiesto=(tiesto, 1.0), tinaja=(tinaja, 0.5), cantaro=(cantaro, 1.3), cesto=(cesto, 1.3), fuente=(fuente, 0.42), caja=(caja, 0.85), mesa=(mesa, 0.8))
sc = limpia(spp); sc.cycles.use_denoising = False; names = [n for n in PIEZAS if not only or n in only]; LO, HI = {}, {}
for n in names:
    f, k = PIEZAS[n]
    for hi in (False, True): M = Pieza(hi, k); f(M); o = M.objeto(n + ('_hi' if hi else '')); (HI if hi else LO)[n] = o; print('PIEZA', n, 'fine' if hi else 'light', len(o.data.polygons), flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in LO.values(): o.select_set(True)
bpy.context.view_layer.objects.active = LO[names[0]]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=0.005, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')


def mat(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    if kind in ('col', 'ras'): a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = kind; e = t.nodes.new('ShaderNodeEmission'); t.links.new(a.outputs['Color'], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
    else: b = t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(b.outputs[0], o.inputs[0])
    return m


T = {}; sc.render.bake.use_selected_to_active = True; sc.render.bake.margin = 8; sc.render.bake.margin_type = 'EXTEND'; ims = {k: bpy.data.images.new(k, N, N, float_buffer=True) for k in ('col', 'nor', 'ras', 'luz')}; [setattr(i.colorspace_settings, 'name', 'Non-Color') for i in ims.values()]; tgt = bpy.data.materials.new('tgt'); tgt.use_nodes = True; nodo = tgt.node_tree.nodes.new('ShaderNodeTexImage'); tgt.node_tree.nodes.active = nodo; mats = {k: mat(k) for k in ims}
for o in LO.values(): o.data.materials.append(tgt)
w = sc.world; w.light_settings.distance = 0.35
for kind, ty, sp in (('col', 'EMIT', 4), ('ras', 'EMIT', 4), ('nor', 'NORMAL', 16), ('luz', 'AO', spp * 4)):
    nodo.image = ims[kind]; sc.cycles.samples = sp; sc.render.bake.use_clear = True
    for j, n in enumerate(names):
        for o in (*LO.values(), *HI.values()): o.hide_render = True; o.select_set(False)
        L, F = LO[n], HI[n]; L.hide_render = F.hide_render = False; F.data.materials.clear(); F.data.materials.append(mats[kind]); F.select_set(True); L.select_set(True); bpy.context.view_layer.objects.active = L; k = {'farola': 0.02, 'fuente': 0.05, 'tinaja': 0.03, 'barril': 0.012, 'tiesto': 0.014, 'caja': 0.014, 'mesa': 0.01}.get(n, 0.006); sc.render.bake.cage_extrusion = k; sc.render.bake.max_ray_distance = k * 2.4; bpy.ops.object.bake(type=ty); sc.render.bake.use_clear = False
    p = np.empty(N * N * 4, np.float32); ims[kind].pixels.foreach_get(p); np.save(f'{out}/enseres_{kind}.npy', p.reshape(N, N, 4)[..., :3].astype(np.float16)); print('HORNO', kind, flush=True)
J = {}
for n, o in LO.items():
    me = o.data; q = len(me.loops); vi = np.empty(q, np.int32); me.loops.foreach_get('vertex_index', vi); P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); nn = np.empty(q * 3, np.float32); me.corner_normals.foreach_get('vector', nn); u = np.empty(q * 2, np.float32); me.uv_layers['uv'].data.foreach_get('uv', u); t = np.empty(len(me.vertices) * 4, np.float32); me.attributes['tin'].data.foreach_get('color', t); P = P.reshape(-1, 3)[vi]; f = np.arange(q).reshape(-1, 4); tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); a = P[tri]; ok = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-9; J[n] = dict(p=P.round(5).ravel().tolist(), n=nn.round(4).tolist(), u=u.round(5).tolist(), c=t.reshape(-1, 4)[vi, 0].astype(int).tolist(), i=tri[ok].ravel().tolist()); print('LIGERA', n, int(ok.sum()), 'triangles')
json.dump(J, open(f'{out}/enseres.json', 'w'))
