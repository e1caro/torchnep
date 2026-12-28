# Everything that grows, modelled leaf by leaf and seen from the front: the leaf sheet of js/props.js, 4 x 4 cells in the order of LEAF.
#   blender -b --factory-startup -P hojas.py -- outDir [cell=512] [only=0,5]
# writes outDir/hojas_NN.npz (colour, cover, normal) for each cell; hoja_atlas.py joins them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, math
from malla import Malla, limpia, camara, pase, srgb
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; S = int(a[1]) if len(a) > 1 else 512; only = [int(x) for x in a[2].split(',')] if len(a) > 2 else range(16); os.makedirs(out, exist_ok=True); PI = math.pi; V = lambda *q: np.array(q, float)
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)


def base(d, up):
    d = unit(d); x = np.cross(d, up); x = unit(x) if np.linalg.norm(x) > 1e-3 else unit(np.cross(d, V(1, 0, 0))); return d, x, np.cross(x, d)


def hoja(M, p, d, up, L, W, r, dark, light, rib, fold=0.35, curl=0.5, shape=(0.75, 0.9), wave=0.03, nerve=9, rough=0.4, twist=0.0):
    """One leaf from p along d, its upper side towards up."""
    d, x, n = base(d, up); h, w = 15, 9; t = np.linspace(0, 1, h)[:, None]; s = np.linspace(-1, 1, w)[None]; k = t ** shape[0] * (1 - t) ** shape[1]; k = k / k.max(); wide = W / 2 * k; ang = curl * t; ph = r.random() * 6.28
    fwd = np.where(np.abs(curl) > 1e-3, np.sin(ang) / max(abs(curl), 1e-3) * np.sign(curl), t) * L; dn = -(1 - np.cos(ang)) / max(abs(curl), 1e-3) * L; z = dn + np.abs(s) * wide * fold + wave * W * np.sin(t * 9 + s * 2 + ph) * np.abs(s); tw = twist * t; X = s * wide * np.cos(tw); z = z + s * wide * np.sin(tw)
    co = p + fwd[..., None] * d + X[..., None] * x + z[..., None] * n; q = np.abs(s) ** 0.9; ner = 0.5 + 0.5 * np.cos((t * nerve - np.abs(s) * 1.7) * 2 * PI); c = dark + (light - dark) * np.clip(0.25 + 0.35 * r.random() + 0.35 * (1 - q) + 0.12 * ner + 0 * t, 0, 1)[..., None]; rb = np.exp(-(s / 0.13) ** 2) * (1 - t * 0.6); c = c + (rib - c) * (rb * 0.75)[..., None]; c = c * (0.86 + 0.28 * r.random()); M.grid(co, c, rough)


VERDES = [(V(38, 74, 26), V(86, 128, 46), V(146, 168, 84)), (V(28, 60, 24), V(62, 100, 40), V(118, 144, 72)), (V(18, 40, 20), V(38, 66, 30), V(74, 98, 50))]


def ramita(M, p, d, r, n, col, L=0.088, tip=1.0, step=0.021):
    """A twig of orange: leaves by turns, the young ones at the tip paler and smaller."""
    d = unit(d); pts = [p.copy()]; ph = r.random() * 6.28; q = p.copy()
    for i in range(n): d = unit(d + V(r.normal() * 0.07, r.normal() * 0.07 - 0.012, r.normal() * 0.05)); q = q + d * step; pts.append(q.copy())
    M.tubo(pts, np.linspace(0.0032, 0.0014, len(pts)), V(82, 88, 48), 5)
    for i in range(1, n + 1):
        a = ph + i * 2.4; _, x, y = base(d, V(0, 0, 1)); side = math.cos(a) * x + math.sin(a) * y; young = i / n; dd = unit(d * (0.45 + 0.5 * young ** 3) + side * (1 - 0.35 * young) + V(0, -0.10, 0.12)); up = unit(V(0, 0.35, 1) + side * -0.3 + r.normal(size=3) * 0.28); c = col
        if r.random() < 0.045: c = (V(84, 92, 34), V(134, 136, 58), V(170, 164, 96))
        l = L * (1.05 - 0.35 * young ** 2) * r.uniform(0.8, 1.12); hoja(M, pts[i], dd, up, l, l * r.uniform(0.42, 0.52), r, c[0] * (1 + 0.22 * young), c[1] * (1 + 0.22 * young), c[2], 0.30 * r.uniform(0.4, 1.3), r.uniform(0.2, 0.9))
    return q


def mata(M, r, k, R=0.285, n=50, seedz=0):
    """A tuft: twigs that leave the middle towards the eye and outwards, and break the edge of the card."""
    for s in range(n):
        a = s * 2.39996 + r.random() * 0.5; q = math.sqrt((s + 0.5) / n); rad = q ** 1.25 * R * 0.62; p = V(math.cos(a) * rad, math.sin(a) * rad, -0.05 - q * 0.07 + r.random() * 0.05); d = V(math.cos(a) * (0.35 + q), math.sin(a) * (0.35 + q), 0.9 - 0.7 * q) + r.normal(size=3) * 0.22; kk = k if r.random() < 0.7 else min(2, k + 1) if r.random() < 0.6 else max(0, k - 1); ln = int(4 + 6 * r.random() * (1 if q < 0.8 else 0.9)); e = p + unit(d) * ln * 0.021
        if math.hypot(e[0], e[1]) > R * 0.80: ln = max(3, int(ln * 0.6))
        ramita(M, p, d, r, ln, VERDES[kk])


def esfera(M, p, R, col, rough=0.45, k=30, bump=0.0, r=None):
    t = np.linspace(0.02, PI - 0.02, k)[:, None]; g = np.linspace(0, 2 * PI, k * 2 + 1)[None, :-1]; n = np.stack([np.sin(t) * np.cos(g), np.cos(t) * np.ones_like(g), np.sin(t) * np.sin(g)], -1); b = 1 + (bump * np.random.default_rng(3).standard_normal(n.shape[:2]) if bump else 0); c = np.broadcast_to(col, n.shape) * (0.94 + 0.06 * n[..., 1:2]); M.grid(p + n * (R * b)[..., None] if bump else p + n * R, c, rough, wrap=True)


def flor5(M, p, n, R, col, eye, r, k=5, cup=0.3, w=0.75, nerve=None):
    d, x, y = base(n, V(0.1, 1, 0.2)); f = r.random() * 6.28
    for i in range(k): a = f + i * 2 * PI / k; dd = math.cos(a) * x + math.sin(a) * y + d * cup; hoja(M, p, dd, d, R, R * w, r, col * 0.82, col, nerve if nerve is not None else col * 1.05, 0.12, -0.35, (0.8, 0.35), 0.05, 3, 0.55)
    esfera(M, p + d * R * 0.12, R * 0.13, eye, 0.7, 5)


def geranio_hoja(M, p, n, R, r, k=None):
    """A round leaf with its dark ring and scalloped edge."""
    d, x, y = base(n, V(0.05, 1, 0.1)); f = r.random() * 6.28; g = np.linspace(0, 2 * PI, 57)[None, :-1]; t = np.array([0.03, 0.25, 0.45, 0.6, 0.75, 0.9, 1.0])[:, None]; lob = 1 + 0.07 * np.cos(7 * g) + 0.025 * np.cos(21 * g) - 0.55 * np.exp(-((np.mod(g + PI, 2 * PI) - PI) / 0.22) ** 2); q = R * t * (1 + (lob - 1) * t); z = R * (0.22 * t ** 2 + 0.05 * np.cos(7 * g) * t ** 2 + 0.04 * np.sin(3 * g + f) * t); co = p + (q * np.cos(g + f))[..., None] * x + (q * np.sin(g + f))[..., None] * y + z[..., None] * d
    a = r.random(); c0 = V(58, 104, 38) * (1 - a) + V(92, 138, 58) * a; ring = np.exp(-((t - 0.58) / 0.13) ** 2) * (0.4 + 0.3 * r.random()); ve = np.exp(-((np.mod(g * 7 / (2 * PI) + 0.5, 1) - 0.5) / 0.07) ** 2) * (1 - t * 0.3); c = c0 * (0.9 + 0.2 * t[..., None]) * np.ones((1, g.shape[1], 1)); c = c * (1 - ring[..., None] * 0.55) + V(52, 44, 26) * ring[..., None] * 0.35; c = c + (V(150, 176, 104) - c) * (ve * 0.35)[..., None]; M.grid(co, c, 0.6, wrap=True)


def cabezuela(M, p, n, r, cols, R=0.040):
    """A head of geranium: florets over half a ball."""
    d, x, y = base(n, V(0, 1, 0.1)); m = 24
    for i in range(m): z = 1 - i / m * 1.15; q = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996; v = unit(d * z + x * q * math.cos(a) + y * q * math.sin(a)); flor5(M, p + v * R * r.uniform(0.85, 1.1), v + r.normal(size=3) * 0.15, 0.0185, cols[int(r.integers(len(cols)))] * r.uniform(0.85, 1.08), V(250, 230, 200), r, 5, 0.22, 0.86)


def geranio(M, r, R, cols, nl=66, nh=8, hang=0.0):
    for i in range(nl): a = i * 2.39996; q = math.sqrt((i + 0.5) / nl); p = V(math.cos(a) * q * R, math.sin(a) * q * R, -0.03 - 0.09 * q + r.random() * 0.05); n = unit(V(math.cos(a) * q * 0.7, math.sin(a) * q * 0.7 + 0.25, 1) + r.normal(size=3) * 0.28); geranio_hoja(M, p, n, r.uniform(0.026, 0.045), r)
    for i in range(nh): a = i * 2.39996 + 0.7; q = math.sqrt((i + 0.4) / max(nh, 1)); p = V(math.cos(a) * q * R * 0.82, math.sin(a) * q * R * 0.82, 0.05 + r.random() * 0.03); n = unit(V(math.cos(a) * q * 0.5, math.sin(a) * q * 0.5 + 0.2, 1)); M.tubo([p * V(0.6, 0.6, 0) + V(0, 0, -0.05), p], 0.0025, V(96, 122, 60), 5); cabezuela(M, p, n, r, cols, r.uniform(0.032, 0.045))


def bugan(M, r, R, n, leaves, cols):
    for i in range(leaves): a = i * 2.39996 + 1; q = math.sqrt((i + 0.5) / leaves); p = V(math.cos(a) * q * R, math.sin(a) * q * R, -0.05 + r.random() * 0.05); l = r.uniform(0.045, 0.07); hoja(M, p, V(math.cos(a) + r.normal() * 0.7, math.sin(a) + r.normal() * 0.7, 0.2), V(0, 0.3, 1) + r.normal(size=3) * 0.3, l, l * 0.62, r, *VERDES[int(r.integers(0, 2))], 0.2, 0.4)
    for i in range(n):
        a = i * 2.39996; q = math.sqrt((i + 0.5) / n); p = V(math.cos(a) * q * R, math.sin(a) * q * R, 0.02 + r.random() * 0.07 * (1 - q)); nn = unit(V(math.cos(a) * q * 0.8, math.sin(a) * q * 0.8, 1) + r.normal(size=3) * 0.35); d, x, y = base(nn, V(0, 1, 0.1)); f = r.random() * 6.28; c = cols[int(r.integers(len(cols)))] * r.uniform(0.85, 1.1)
        for k in range(3): g = f + k * 2 * PI / 3; dd = (math.cos(g) * x + math.sin(g) * y) * 0.9 + d * 0.55; l = r.uniform(0.030, 0.040); hoja(M, p, dd, d, l, l * 0.86, r, c * 0.80, c, c * 0.62, 0.25, -0.5, (0.5, 0.75), 0.05, 6, 0.75)
        flor5(M, p + d * 0.014, d, 0.006, V(248, 240, 214), V(240, 220, 150), r)


MAG = [V(196, 36, 120), V(176, 26, 108), V(214, 62, 142)]; ROJO = [V(196, 30, 32), V(214, 44, 40), V(172, 22, 30)]; ROSA = [V(226, 110, 150), V(236, 146, 176), V(212, 84, 130)]


def celda(i):
    r = np.random.default_rng(100 + i); M = Malla()
    if i == 0: mata(M, r, 0)
    elif i == 1: mata(M, r, 1)
    elif i == 9: mata(M, r, 2)
    elif i == 2:      # the inside of the crown: leaves to every edge
        for _ in range(420): p = V(r.uniform(-.34, .34), r.uniform(-.34, .34), -0.2 + r.random() * 0.16); l = r.uniform(0.07, 0.1); hoja(M, p, V(*r.normal(size=2), 0.1), V(0, 0.2, 1) + r.normal(size=3) * 0.4, l, l * 0.48, r, *VERDES[2])
        M.grid(np.array([[[-.5, -.5, -.3], [.5, -.5, -.3]], [[-.5, .5, -.3], [.5, .5, -.3]]]), V(12, 22, 12))
    elif i == 3:
        mata(M, r, 0)
        for _ in range(26): a, q = r.random() * 6.28, math.sqrt(r.random()) * 0.2; flor5(M, V(math.cos(a) * q, math.sin(a) * q, 0.05 + 0.05 * r.random()), V(math.cos(a) * q * 3, math.sin(a) * q * 3, 1) + r.normal(size=3) * 0.3, r.uniform(0.018, 0.024), V(246, 242, 228), V(232, 190, 80), r, 5, 0.3, 0.45)
    elif i == 12:
        mata(M, r, 0)
        for x, y in ((-0.105, 0.03), (0.075, 0.10), (0.05, -0.115)): esfera(M, V(x, y, 0.055), 0.037, V(236, 122, 22), 0.5, 40, 0.004); esfera(M, V(x, y + 0.036, 0.06), 0.005, V(90, 110, 50), 0.7, 6); [ramita(M, V(x, y + 0.03, 0.05), V(math.cos(g), 0.6, 0.6), r, 3, VERDES[0]) for g in (0.4, 2.6)]
    elif i == 4: bugan(M, r, 0.235, 96, 60, MAG)
    elif i == 11: bugan(M, r, 0.24, 26, 130, MAG)
    elif i == 5: geranio(M, r, 0.225, ROJO, 66, 14)
    elif i == 8: geranio(M, r, 0.225, ROSA, 66, 14)
    elif i == 10: geranio(M, r, 0.24, ROJO, 96, 0)
    elif i == 13:     # ivy-leaved geranium that hangs
        for s in range(16): a = r.uniform(-0.2, 0.2); pts = [V(a, 0.24, r.uniform(-0.06, 0.02))]; [pts.append(pts[-1] + V(r.normal() * 0.010, -0.030, r.normal() * 0.006)) for _ in range(int(r.integers(9, 16)))]; M.tubo(pts, 0.0022, V(104, 116, 60), 5); [geranio_hoja(M, p + V(r.normal() * 0.02, 0, 0.01), unit(V(r.normal() * 0.5, 0.2, 1)), r.uniform(0.016, 0.028), r) for p in pts for _ in range(2)]; [cabezuela(M, pts[int(j)] + V(r.normal() * 0.02, 0, 0.03), unit(V(r.normal() * 0.4, 0, 1)), r, ROSA if s % 3 else ROJO, 0.022) for j in r.integers(2, len(pts), 2)]
    elif i == 14:     # aspidistra, the leaf of every patio
        for s in range(22): a = r.uniform(-0.75, 0.75); l = r.uniform(0.34, 0.5); hoja(M, V(r.uniform(-0.05, 0.05), -0.29, r.uniform(-0.05, 0.05)), V(math.sin(a), math.cos(a), r.uniform(-0.1, 0.3)), V(0, -0.2, 1) + r.normal(size=3) * 0.3, l, 0.075, r, V(26, 62, 28), V(58, 104, 44), V(112, 142, 74), 0.3, r.uniform(0.3, 1.1), (0.6, 0.8), 0.03, 0)
    elif i == 15:     # fern of the patio
        for s in range(20):
            a = r.uniform(-1.5, 1.5); d = V(math.sin(a), math.cos(a) * 0.8, 0.35); p = V(0, -0.12, 0); pts = [p]; c = VERDES[0] if s % 2 else VERDES[1]
            for k in range(17): d = unit(d + V(0, -0.075, -0.02)); pts.append(pts[-1] + d * 0.019)
            M.tubo(pts, np.linspace(0.0022, 0.0008, len(pts)), V(110, 120, 60), 5)
            for k in range(2, 17):
                for sg in (-1, 1): t = unit(pts[k] - pts[k - 1]); x = unit(np.cross(t, V(0, 0, 1))); l = 0.05 * math.sin(PI * min(1, k / 17 * 0.85 + 0.12)); hoja(M, pts[k], x * sg + t * 0.35, V(0, 0.1, 1), l, 0.013, r, *c, 0.1, 0.5, (0.4, 0.6), 0.0, 0)
    elif i == 6:      # frond of palm, stalk at the foot of the card
        R = 0.3; pts = [V(0, -R + k / 40 * 1.93 * R, 0.0) for k in range(41)]; M.tubo(pts, np.linspace(0.009, 0.002, 41), V(158, 150, 84), 7)
        for k in range(3, 41):
            for sg in (-1, 1):
                t = k / 40; l = R * 0.98 * math.sin(PI * min(1, 0.16 + t * 0.62)) ** 0.8 * (1 - 0.25 * t); e = 0.62 + t * 0.55; hoja(M, pts[k] + V(0, r.normal() * 0.002, 0), V(sg * math.cos(e), math.sin(e), 0.12 + r.normal() * 0.05), V(sg * -0.5, 0, 1), l * r.uniform(0.92, 1.0), 0.0135, r, V(52, 82, 36), V(104, 132, 66), V(150, 164, 96), 0.7, 0.35, (0.25, 0.7), 0.0, 0, 0.5)
    elif i == 7:      # fringe of a shawl: ivory above, black below, knotted
        for half in range(2):
            y0 = 0.3 - half * 0.3; c = V(28, 26, 32) if half else V(236, 226, 200)
            for k in range(44): x = -0.297 + k * 0.0138; q = x + (0.0069 if k % 2 else -0.0069); M.tubo([V(x, y0, 0), V(q, y0 - 0.052, 0.002), V(q + r.normal() * 0.003, y0 - 0.15, 0), V(q + r.normal() * 0.006, y0 - r.uniform(0.24, 0.285), 0)], [0.0034, 0.0042, 0.0034, 0.0026], c * r.uniform(0.8, 1.05), 6, 0.8); esfera(M, V(q, y0 - 0.052, 0.002), 0.0055, c, 0.8, 6)
    return M


for i in only:
    sc = limpia(64); o = celda(i).objeto('h'); W = 0.6; camara(W, W); K = S * 2; t = f'{out}/_{i}.exr'; col = pase([o], 'col', K, K, 32, t); nor = pase([o], 'nor', K, K, 32, t); luz = pase([o], 'luz', K, K, 128, t); A = col[..., 3]; m = np.maximum(A, 1e-3)[..., None]; c = col[..., :3] / m; L = np.clip((luz[..., :3] / m).mean(-1) / np.maximum(c.mean(-1), 0.01), 0, 1.3)
    c = c * (0.42 + 0.58 * np.clip(L / 0.9, 0, 1))[..., None]; dn = lambda q: q.reshape(S, 2, S, 2, -1).mean((1, 3)); al = dn(A[..., None])[..., 0]; C = dn(c * A[..., None]) / np.maximum(al, 1e-3)[..., None]; N = dn((nor[..., :3] / m * 2 - 1) * A[..., None]); N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-3); np.savez(f'{out}/hojas_{i:02d}.npz', C=(srgb(C) * 255).astype(np.uint8), A=(al * 255).astype(np.uint8), N=np.clip(N * 127 + 128, 0, 255).astype(np.uint8)); print('HOJA', i, 'cover', round(float((al > 0.4).mean()), 2), flush=True)
