# Everything that grows, modelled leaf by leaf and seen from the front: the leaf sheet of js/props.js, 4 x 4 cells in the order of LEAF.
#   blender -b --factory-startup -P hojas.py -- outDir [cell=512] [only=0,5]
# writes outDir/hojas_NN.npz (colour, cover, normal) for each cell; hoja_atlas.py joins them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, math
from malla import Malla, limpia, camara, pase, srgb
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; S = int(a[1]) if len(a) > 1 else 512; only = [int(x) for x in a[2].split(',')] if len(a) > 2 else [*range(16), *range(20, 27)]; os.makedirs(out, exist_ok=True); PI = math.pi; V = lambda *q: np.array(q, float)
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


def geranio_hoja(M, p, n, R, r, k=None, f=None, m=1, tipo=None):
    """A round leaf of geranium: seven soft lobes with a toothed edge, veins that leave the stalk and fork, the skin puffed between them, and a dark ring. m: how fine; tipo 0 young, 1 full, 2 old, with a dry edge."""
    d, x, y = base(n, V(0.05, 1, 0.1)); f = r.random() * 6.28 if f is None else f; tipo = [0, 1, 1, 1, 1, 1, 0, 1, 1, 2, 1, 1][int(r.integers(12))] if tipo is None else tipo; K = 84 * m; g = (np.arange(K) / K * 2 * PI)[None]; t = np.linspace(0.0, 1, 9 * m)[:, None]; w = np.mod(g + PI, 2 * PI) - PI; ph = r.random() * 6
    lob = 0.945 + 0.055 * np.cos(7 * g + PI) + 0.030 * np.abs(np.sin(17.5 * g)) ** 0.7 + 0.03 * np.sin(2 * g + ph) - 0.80 * np.exp(-np.abs(w / 0.10) ** 1.5); v7 = 2 * PI / 7; da = np.mod(g, v7) - v7 / 2      # from the vein of the lobe
    vein = lambda e, wd: np.exp(-((e * np.maximum(t, 0.12)) / (wd * (1.15 - 0.75 * t))) ** 2); fork = np.maximum(t - 0.38, 0) * 0.62; ve = np.clip(vein(da, 0.030) + 0.8 * (t > 0.38) * (vein(da - fork, 0.020) + vein(da + fork, 0.020)) + 0.5 * (t > 0.66) * (vein(da - fork * 0.3 - 0.28 * np.maximum(t - 0.66, 0), 0.014) + vein(da + fork * 0.3 + 0.28 * np.maximum(t - 0.66, 0), 0.014)), 0, 1)
    q = R * t * (1 + (lob - 1) * t ** 1.5); z = R * (0.20 * t ** 1.7 + 0.055 * np.cos(7 * g + PI) * t ** 2 + 0.05 * np.sin(2 * g + ph) * t ** 2 + 0.05 * np.sin(5 * g + ph * 2) * t ** 5 + 0.022 * (1 - ve) * np.sin(PI * np.clip(t, 0, 1)) ** 0.5); co = p + (q * np.cos(g + f))[..., None] * x + (q * np.sin(g + f))[..., None] * y + z[..., None] * d
    c0 = [V(92, 136, 48), V(62, 108, 40), V(80, 112, 38)][tipo] * r.uniform(0.9, 1.1); ring = np.exp(-((t - 0.60 - 0.05 * np.cos(7 * g + PI)) / 0.10) ** 2) * ([0.35, 0.75, 0.6][tipo] * r.uniform(0.7, 1.15)); mot = np.sin(g * 9 + t * 11 + ph) * np.sin(g * 4 - t * 17 + ph * 3); c = c0 * (0.92 + 0.10 * t + 0.05 * mot)[..., None]
    c = c + (V(66, 58, 30) - c) * (ring * 0.62)[..., None]; c = c + (V(140, 170, 84) - c) * (ve * [0.34, 0.36, 0.34][tipo])[..., None]; edge = np.clip((t - 0.90) / 0.10, 0, 1); c = c + ([V(122, 156, 66), V(94, 134, 54), V(144, 106, 46)][tipo] - c) * (edge * [0.5, 0.4, 0.75][tipo])[..., None]
    if tipo == 2: c = c + (V(176, 158, 66) - c) * (np.clip(np.sin(3 * g + ph) * t - 0.25, 0, 1) * 0.8)[..., None]
    M.grid(co, c, 0.6, wrap=True)


def floron(M, p, n, R, col, r, m=1, f=None):
    """A flower of geranium: five broad petals, the two upper ones narrower and veined, a pale throat, orange stamens."""
    d, x, y = base(n, V(0.1, 1, 0.2)); f = r.random() * 6.28 if f is None else f; h, w = 9 * m, 7 * m
    for i in range(5):
        a = f + i * 2 * PI / 5 + r.normal() * 0.05; up = i in (0, 1); t = np.sin(np.linspace(0, PI / 2, h))[:, None]; s = np.linspace(-1, 1, w)[None]; k = np.clip(t, 0, 1) ** 0.95 * np.clip(1 - t, 0, 1) ** 0.33; k = k / k.max(); wide = R * (0.42 if up else 0.50) * r.uniform(0.94, 1.06) * k; L = R * r.uniform(0.93, 1.05) * (1.04 if up else 1); ph = r.random() * 6
        e = d * 1.0; dd = math.cos(a) * x + math.sin(a) * y; lat = -math.sin(a) * x + math.cos(a) * y; notch = 1 - 0.07 * np.exp(-(s / 0.25) ** 2) * t ** 4; fwd = L * t * notch; z = R * (0.30 * np.sin(t * 1.5) - 0.20 * t ** 3 + 0.05 * np.sin(3 * s + ph) * t ** 2 - 0.09 * s ** 2 * t + 0.012 * (i % 2) + (0.035 if up else 0)); co = p + fwd[..., None] * dd + (s * wide)[..., None] * lat + z[..., None] * e
        ve = sum(np.exp(-((s - q * (0.4 + 0.6 * t)) / 0.07) ** 2) for q in (-0.55, -0.2, 0.2, 0.55)) * np.clip(1 - t * 1.05, 0, 1); c = col * (0.80 + 0.26 * t + 0.05 * np.sin(4 * s + ph))[..., None]; c = c + (np.minimum(col * 0.5 + 105, 245) - c) * (np.exp(-(t / 0.13) ** 2) * 0.8)[..., None]; c = c + (col * 0.55 - c) * (ve * (0.62 if up else 0.28))[..., None]; M.grid(co, np.clip(c, 0, 255), 0.6)
    for i in range(6): a = i * 2.4; q = p + (math.cos(a) * x + math.sin(a) * y) * R * 0.055 + d * R * (0.20 + 0.03 * (i % 3)); M.tubo([p, q], R * 0.012, col * 0.8 + 30, 4); esfera(M, q, R * 0.030, V(206, 92, 40), 0.7, 4)


def cabezuela(M, p, n, r, cols, R=0.040):
    """A head of geranium: some eighteen flowers on their own small stalks, open to all sides, and the buds that hang under them."""
    d, x, y = base(n, V(0, 1, 0.1)); m = 18; col = cols[int(r.integers(len(cols)))]; o = p - d * R * 0.9
    for i in range(m): z = 1 - (i + 0.5) / m * 1.25; q = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996 + r.normal() * 0.15; v = unit(d * z + x * q * math.cos(a) + y * q * math.sin(a)); c = p + v * R * r.uniform(0.74, 0.98); M.tubo([o, c], R * 0.018, V(150, 110, 70), 4); floron(M, c, unit(v + r.normal(size=3) * 0.18), R * r.uniform(0.38, 0.47), col * r.uniform(0.84, 1.10), r)
    for i in range(5): a = i * 1.3 + r.random(); v = unit(x * math.cos(a) + y * math.sin(a) - d * 0.35); c = p + v * R * r.uniform(0.75, 1.0); M.tubo([o, c], R * 0.016, V(116, 132, 66), 4); esfera(M, c, R * r.uniform(0.07, 0.11), (col + V(110, 130, 60)) / 2, 0.6, 6)


def geranio(M, r, R, cols, nl=66, nh=8, hang=0.0):
    for i in range(nl): a = i * 2.39996; q = math.sqrt((i + 0.5) / nl); p = V(math.cos(a) * q * R, math.sin(a) * q * R, -0.03 - 0.09 * q + r.random() * 0.05); n = unit(V(math.cos(a) * q * 0.7, math.sin(a) * q * 0.7 + 0.25, 1) + r.normal(size=3) * 0.28); geranio_hoja(M, p, n, r.uniform(0.026, 0.045), r)
    for i in range(nh): a = i * 2.39996 + 0.7; q = math.sqrt((i + 0.4) / max(nh, 1)); p = V(math.cos(a) * q * R * 0.82, math.sin(a) * q * R * 0.82, 0.05 + r.random() * 0.03); n = unit(V(math.cos(a) * q * 0.5, math.sin(a) * q * 0.5 + 0.2, 1)); M.tubo([p * V(0.6, 0.6, 0) + V(0, 0, -0.05), p], 0.0025, V(96, 122, 60), 5); cabezuela(M, p, n, r, cols, r.uniform(0.038, 0.050))


def bugan(M, r, R, n, leaves, cols):
    for i in range(leaves): a = i * 2.39996 + 1; q = math.sqrt((i + 0.5) / leaves); p = V(math.cos(a) * q * R, math.sin(a) * q * R, -0.05 + r.random() * 0.05); l = r.uniform(0.045, 0.07); hoja(M, p, V(math.cos(a) + r.normal() * 0.7, math.sin(a) + r.normal() * 0.7, 0.2), V(0, 0.3, 1) + r.normal(size=3) * 0.3, l, l * 0.62, r, *VERDES[int(r.integers(0, 2))], 0.2, 0.4)
    for i in range(n):
        a = i * 2.39996; q = math.sqrt((i + 0.5) / n); p = V(math.cos(a) * q * R, math.sin(a) * q * R, 0.02 + r.random() * 0.07 * (1 - q)); nn = unit(V(math.cos(a) * q * 0.8, math.sin(a) * q * 0.8, 1) + r.normal(size=3) * 0.35); d, x, y = base(nn, V(0, 1, 0.1)); f = r.random() * 6.28; c = cols[int(r.integers(len(cols)))] * r.uniform(0.85, 1.1)
        for k in range(3): g = f + k * 2 * PI / 3; dd = (math.cos(g) * x + math.sin(g) * y) * 0.9 + d * 0.55; l = r.uniform(0.030, 0.040); hoja(M, p, dd, d, l, l * 0.86, r, c * 0.80, c, c * 0.62, 0.25, -0.5, (0.5, 0.75), 0.05, 6, 0.75)
        flor5(M, p + d * 0.014, d, 0.006, V(248, 240, 214), V(240, 220, 150), r)


MAG = [V(196, 36, 120), V(176, 26, 108), V(214, 62, 142)]; ROJO = [V(172, 14, 18), V(190, 24, 24), V(150, 10, 20)]; ROSA = [V(214, 74, 124), V(226, 122, 158), V(196, 52, 106)]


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
    elif i == 5: geranio(M, r, 0.225, ROJO, 78, 9)
    elif i == 8: geranio(M, r, 0.225, ROSA, 78, 9)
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
    # single things, seen large; hoja_atlas.py lays them over the sprigs of their cell, with a clear ring round them, for the plants made leaf by leaf (js/fino.js)
    elif i in (20, 21, 22): geranio_hoja(M, V(0, 0, 0), V(0, 0, 1), 0.27, r, f=PI / 2, m=5, tipo=i - 20)
    elif i in (23, 24): floron(M, V(0, 0, 0), V(0, 0, 1), 0.27, ROJO[i - 23], r, 5, PI / 2 - PI / 5)
    elif i in (25, 26): floron(M, V(0, 0, 0), V(0, 0, 1), 0.27, ROSA[i - 25], r, 5, PI / 2 - PI / 5)
    return M


for i in only:
    sc = limpia(64); o = celda(i).objeto('h'); W = 0.6; camara(W, W); K = S * 2; t = f'{out}/_{i}.exr'; col = pase([o], 'col', K, K, 32, t); nor = pase([o], 'nor', K, K, 32, t); luz = pase([o], 'luz', K, K, 128, t); A = col[..., 3]; m = np.maximum(A, 1e-3)[..., None]; c = col[..., :3] / m; L = np.clip((luz[..., :3] / m).mean(-1) / np.maximum(c.mean(-1), 0.01), 0, 1.3)
    c = c * (0.42 + 0.58 * np.clip(L / 0.9, 0, 1))[..., None]; dn = lambda q: q.reshape(S, 2, S, 2, -1).mean((1, 3)); al = dn(A[..., None])[..., 0]; C = dn(c * A[..., None]) / np.maximum(al, 1e-3)[..., None]; N = dn((nor[..., :3] / m * 2 - 1) * A[..., None]); N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-3); np.savez(f'{out}/hojas_{i:02d}.npz', C=(srgb(C) * 255).astype(np.uint8), A=(al * 255).astype(np.uint8), N=np.clip(N * 127 + 128, 0, 255).astype(np.uint8)); print('HOJA', i, 'cover', round(float((al > 0.4).mean()), 2), flush=True)
