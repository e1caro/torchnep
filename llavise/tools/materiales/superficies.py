# The surfaces of the streets, carved as relief in metres and coloured from it.
#   python superficies.py NAME[,NAME] outDir [N=2048]     step 1: outDir/NAME.npz (colour without light, height, roughness, metal)
# (bytes, but for the height in metres), then luz.py (Blender) adds how much sky every point sees, and empaqueta.py writes the maps of the game. See LEEME.md.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from ruido import Campo, sst, rgb, mix, paso, hiladas

METROS = dict(puertas=4.0, cal=3, albero=2.6, almagra=2.6, yeso=1.6, ladrillo=1.2, piedra=2.4, piedraHumeda=2.4, adoquin=3.2, losa=2.4, tierra=1.5, madera=1.12, maderaClara=.96, hierro=.4, bronce=.6, marmol=1.6, chino=1.2, teja=1.2)


def por(ID, n, C, *shape):
    """A random number (or several) for every stone, spread over its pixels."""
    return C.rng.random((n, *shape)).astype(np.float32)[ID]


# ───────── walls ─────────
def _enlucido(C, coats=1.0):
    """A wall floated by hand and limewashed many times: slow waves of the float, sand, the strokes of the brush, drips."""
    a = C.u(0.5, 1.4, 1); wav = C.fbm(0.8, 5, 1.4) * 0.0016 + C.fbm(5, 22, 1.1) * 0.00055
    h1 = C.fbm(24, 260, 0.35, ax=0.06); h2 = C.fbm(24, 260, 0.35, ay=0.06); dirm = sst(0.35, 0.65, C.u(1.2, 3.5, 1)); brush = h1 * dirm + h2 * (1 - dirm)
    sand = C.fbm(150, 420, 0.1); lumps = np.maximum(C.fbm(30, 160, 0.5) - 2.3, 0) * 0.0004
    H = wav + brush * 0.00007 * coats + sand * 0.00006 + lumps
    F1, F2, _, _ = C.worley(2.3, C.seed + 5, wx=C.fbm(2, 40, 0.9) * 0.022, wy=C.fbm(2, 40, 0.9) * 0.022); crack = np.exp(-((F2 - F1) / 0.0011) ** 2) * sst(0.62, 0.8, C.u(0.7, 3, 1)); H -= crack * 0.0007
    return H, a, brush, crack


def _saltado(C, area, deep):
    """Where the skin of lime has come off: a mask, and the height of its lip."""
    f = C.fbm(1.6, 9, 0.75) + 0.30 * C.fbm(14, 90, 0.35); t = np.quantile(f, 1 - area); m = sst(t, t + 0.035, f); small = C.fbm(16, 80, 0.4); ts = np.quantile(small, 0.9988); m = np.maximum(m, sst(ts, ts + 0.12, small))
    e = C.edt(m > 0.5); o = C.edt(m <= 0.5); lip = np.exp(-(o / 0.006) ** 2) * (m <= 0.5) * deep * 0.35   # the paint curls up beside the wound
    return m, lip, e, o


def cal(N, seed=7):
    C = Campo(N, METROS['cal'], seed); H, a, brush, crack = _enlucido(C); m, lip, e, o = _saltado(C, 0.010, 0.0012); m2 = m * sst(0.004, 0.02, e + C.fbm(20, 90, 0.5) * 0.004); under = C.fbm(8, 120, 0.4)
    H = H + lip - m * 0.0011 - m2 * (0.0012 + under * 0.0003)
    st = C.u(2.2, 26, 0.7, ay=0.09); col = mix(rgb(238, 232, 220), rgb(226, 216, 197), a); col = mix(col, rgb(216, 201, 172), sst(0.66, 1.0, st) * 0.42); col = mix(col, rgb(244, 240, 231), sst(0.5, 1.0, C.u(1.5, 14, 0.9, ay=0.6)) * 0.4); col *= (1 + brush * 0.008)[..., None]
    col = mix(col, rgb(150, 138, 120), crack * 0.6); col = mix(col, rgb(196, 183, 160), np.exp(-(o / 0.012) ** 2) * (m < 0.5) * 0.35)
    old = mix(rgb(210, 182, 136), rgb(216, 202, 176), sst(-0.8, 0.4, under)); deepc = mix(rgb(186, 172, 150), rgb(160, 146, 126), C.u(10, 80, 0.5)); col = mix(col, old, m); col = mix(col, deepc, m2)
    R = 0.86 + brush * 0.012 - 0.05 * sst(0.6, 0.95, C.u(1.5, 9, 1)) + m * 0.07; return dict(C=col, H=H, R=R, m=m)


def _pintada(N, name, seed, base, pale, deepc_, dirt):
    C = Campo(N, METROS[name], seed); H, a, brush, crack = _enlucido(C, 1.5); m, lip, e, o = _saltado(C, 0.012, 0.001); m2 = m * sst(0.006, 0.03, e + C.fbm(20, 90, 0.5) * 0.006); under = C.fbm(8, 120, 0.4)
    H = H + lip - m * 0.0009 - m2 * (0.0014 + under * 0.0003)
    st = C.u(2, 30, 0.7, ay=0.08); w = C.u(1.1, 14, 0.85); col = mix(base, pale, sst(0.35, 1.0, w) * 0.75); col = mix(col, deepc_, sst(0.55, 1, C.u(0.8, 7, 1)) * 0.6); col = mix(col, pale * 1.03, sst(0.8, 1, st) * 0.5); col = mix(col, dirt, sst(0.86, 1.0, C.u(2, 26, 0.7, ay=0.1)) * 0.35)
    col *= (1 + brush * 0.018)[..., None]; thin = sst(1.2, 2.2, C.fbm(24, 260, 0.3, ax=0.15) + 0.5 * C.fbm(2, 9)); col = mix(col, rgb(228, 212, 186), thin * 0.22)   # where the brush ran dry
    col = mix(col, dirt, crack * 0.6); wh = mix(rgb(226, 214, 192), rgb(212, 198, 172), C.u(6, 60, 0.5)); col = mix(col, wh, np.maximum(m, np.exp(-(o / 0.004) ** 2) * 0.4)); col = mix(col, mix(rgb(184, 168, 144), rgb(160, 144, 122), C.u(10, 80, 0.5)), m2)
    return dict(C=col, H=H, R=0.83 + brush * 0.015 + m * 0.09, m=m)


def albero(N): return _pintada(N, 'albero', 11, rgb(214, 160, 74), rgb(226, 184, 112), rgb(200, 140, 54), rgb(142, 104, 60))
def almagra(N): return _pintada(N, 'almagra', 11, rgb(146, 58, 42), rgb(170, 86, 66), rgb(124, 44, 34), rgb(84, 40, 32))


def yeso(N):
    C = Campo(N, METROS['yeso'], 17); H, a, brush, crack = _enlucido(C, 0.6); st = C.u(2, 24, 0.8, ay=0.1); col = mix(rgb(196, 184, 162), rgb(180, 166, 142), a); col = mix(col, rgb(158, 142, 118), sst(0.6, 1, st) * 0.45); col = mix(col, rgb(206, 196, 178), sst(0.6, 0.95, C.u(2, 12, 1)) * 0.6); col = mix(col, rgb(120, 106, 86), crack * 0.7)
    return dict(C=col * (1 + brush * 0.008)[..., None], H=H, R=0.82 + brush * 0.012)


# ───────── brick and stone ─────────
def ladrillo(N):
    W = METROS['ladrillo']; C = Campo(N, W, 3); rows = 22
    D, ID, S, T, n = hiladas(C, rows, lambda k, r: r.normal(1, 0.045, 4), 0.0125, 0.006, 0.0022, 0.05); lump = C.fbm(12, 60, 0.7); fine = C.fbm(90, 420, 0.2)
    D = D - np.maximum(C.fbm(18, 90, 0.5) - 1.25, 0) * 0.006   # chipped arrises
    h0 = (por(ID, n, C) - 0.55) * 0.006; tx = (por(ID, n, C) - 0.5) * 0.0035; ty = (por(ID, n, C) - 0.5) * 0.0022; sick = por(ID, n, C) > 0.93; pit = np.maximum(C.fbm(60, 240, 0.4) - 1.7, 0)
    st = h0 + tx * S + ty * T + lump * 0.0007 + fine * 0.00016 - pit * 0.0009 - sick * (0.005 + 0.0018 * np.abs(C.fbm(20, 90, 0.6))) + 0.0045 * (1 - np.exp(-np.maximum(D, 0) / 0.0028)) - 0.0045
    mort = -0.0035 + C.fbm(14, 70, 0.7) * 0.0008 + fine * 0.00035 - 0.004 * sst(0.7, 0.92, C.u(3, 16, 0.8)); smear = sst(0.72, 0.9, C.u(8, 60, 0.7)) * (D < 0.007)
    k = sst(-0.0006, 0.0012, D) * (1 - smear * 0.85); H = mort * (1 - k) + st * k
    pal = np.array([[164, 94, 64], [178, 108, 74], [190, 124, 86], [150, 82, 58], [198, 140, 102], [126, 72, 56], [172, 112, 84]], np.float32); q = C.rng.choice(len(pal), n, p=[.2, .2, .17, .15, .12, .06, .1]); col = pal[q][ID] * (0.93 + 0.14 * por(ID, n, C))[..., None]
    col = mix(col, col * rgb(0.72, 0.68, 0.70), sst(0.55, 1, C.u(8, 50, 0.7)) * 0.55); col = mix(col, rgb(206, 170, 134), sst(1.1, 2, fine + 0.6 * lump) * 0.35); col = mix(col, rgb(84, 52, 44), sst(0.8, 2.2, pit) * 0.6); col = mix(col, rgb(214, 198, 172), sst(0.66, 0.95, C.u(4, 40, 0.8)) * 0.42)   # lime that has washed over
    mc = mix(rgb(206, 190, 162), rgb(176, 158, 130), C.u(6, 60, 0.6)); mc = mix(mc, rgb(140, 120, 96), sst(1, 2, C.fbm(140, 420, 0.1)) * 0.6); mc = mix(mc, rgb(112, 98, 80), sst(0.75, 0.95, C.u(2, 12, 0.9)) * 0.45); col = mix(mc, col, k)
    return dict(C=col, H=H, R=0.86 + 0.05 * (1 - k) - 0.05 * lump.clip(-1, 1) * k)


def _sillares(N):
    W = METROS['piedra']; C = Campo(N, W, 19); D, ID, S, T, n = hiladas(C, 6, lambda k, r: r.uniform(0.62, 1.05, 3 if r.random() < 0.6 else 4), 0.009, 0.012, 0.0032, 0.07)
    wear = C.u(1.2, 8, 0.9); D = D - sst(0.55, 1, wear) * 0.007 - np.maximum(C.fbm(10, 60, 0.6) - 1.35, 0) * 0.012; bed = C.fbm(6, 90, 0.7, ax=0.10); lump = C.fbm(4, 26, 1.0)
    hon = sst(0.80, 0.93, C.u(1.1, 14, 0.75)); F1, F2, _, _ = C.worley(38, 5, 1.0, sx=1.35, wx=C.fbm(10, 60, 0.7) * 0.006, wy=C.fbm(10, 60, 0.7) * 0.006); cell = sst(0.0125, 0.003, F1) * sst(0.45, 0.7, por(np.zeros_like(ID), 1, C) * 0 + C.u(10, 40, 0.6) + 0.12)
    pits = np.maximum(C.fbm(30, 150, 0.4) - 1.75, 0); fine = C.fbm(120, 420, 0.15); h0 = (por(ID, n, C) - 0.5) * 0.006
    st = h0 + lump * 0.0012 + bed * 0.0007 - hon * cell * 0.011 - pits * 0.0026 + fine * 0.00022 - 0.009 * np.exp(-np.maximum(D, 0) / 0.006) - hon * 0.002
    mort = -0.0075 + C.fbm(10, 80, 0.7) * 0.001 - 0.007 * sst(0.55, 0.85, C.u(2, 9, 0.9)); k = sst(-0.001, 0.002, D); H = mort * (1 - k) + st * k
    pal = np.array([[204, 182, 144], [194, 170, 130], [212, 194, 160], [186, 166, 134], [198, 172, 126], [178, 160, 134]], np.float32); col = pal[C.rng.integers(0, 6, n)][ID] * (0.95 + 0.1 * por(ID, n, C))[..., None]
    col = mix(col, rgb(176, 140, 92), sst(0.5, 1, C.u(3, 60, 0.7, ax=0.16)) * 0.4); col = mix(col, rgb(224, 208, 178), sst(0.6, 1, C.u(3, 30, 0.8)) * 0.45); col = mix(col, rgb(112, 96, 76), np.clip(hon * cell + pits * 0.9, 0, 1) * 0.6)
    crust = sst(0.62, 0.95, C.u(1.2, 14, 0.8, ay=0.45)); col = mix(col, rgb(116, 106, 92), crust * 0.48); lich = sst(0.86, 0.95, C.u(6, 60, 0.6)) * sst(0.5, 0.8, C.u(0.9, 4, 1)); col = mix(col, rgb(168, 160, 128), lich * 0.6); col *= (1 + fine * 0.02)[..., None]
    mc = mix(rgb(202, 188, 162), rgb(140, 124, 102), sst(0.4, 0.9, C.u(3, 26, 0.8))); col = mix(mc, col, k); return C, D, k, col, H, crust


def piedra(N):
    C, D, k, col, H, crust = _sillares(N); return dict(C=col, H=H, R=0.80 + 0.08 * crust + 0.05 * (1 - k))


def piedraHumeda(N):
    C, D, k, col, H, crust = _sillares(N); wet = C.u(0.9, 10, 0.9, ay=0.5); g = col.mean(-1, keepdims=True); col = (col * 0.55 + g * 0.45) * rgb(0.50, 0.56, 0.47); alg = sst(0.35, 0.85, C.u(2, 40, 0.7, ay=0.5)); col = mix(col, rgb(64, 74, 46), alg * 0.5); col = mix(col, rgb(150, 146, 124), sst(0.88, 0.99, C.u(2, 30, 0.7, ay=0.2)) * 0.5)
    H = H + alg * np.maximum(C.fbm(40, 200, 0.4), 0) * 0.0009; return dict(C=col, H=H, R=0.26 + 0.42 * wet + 0.15 * alg)


def adoquin(N):
    W = METROS['adoquin']; C = Campo(N, W, 29); D, ID, S, T, n = hiladas(C, 26, lambda k, r: r.uniform(0.15, 0.25, int(r.integers(15, 19))), 0.0135, 0.024, 0.0042, 0.10)
    D = D - np.maximum(C.fbm(14, 70, 0.6) - 1.3, 0) * 0.008; h0 = (por(ID, n, C) - 0.6) * 0.010; tx = (por(ID, n, C) - 0.5) * 0.012; ty = (por(ID, n, C) - 0.5) * 0.009; rude = por(ID, n, C); lump = C.fbm(10, 45, 1.0); mid = C.fbm(45, 170, 0.6); fine = C.fbm(180, 600, 0.1)
    dome = 0.015 * (1 - (1 - np.clip(D / 0.046, 0, 1)) ** 2.6); st = -0.015 + dome + h0 + tx * S + ty * T + lump * (0.0006 + 0.0012 * rude) + mid * (0.0002 + 0.00035 * rude) + fine * 0.00010
    moss = sst(0.80, 0.95, C.u(0.6, 6, 0.8)); mort = -0.0155 + C.fbm(20, 130, 0.5) * 0.0011 + moss * (0.003 + 0.0014 * C.fbm(60, 260, 0.3)); k = sst(0, 0.0022, D); H = np.where(D > 0, np.maximum(st, mort), mort); k = k * (st > mort - 0.0004)
    pal = np.array([[142, 137, 129], [126, 123, 119], [152, 143, 129], [116, 115, 117], [146, 131, 117], [134, 134, 135], [160, 153, 142]], np.float32); col = pal[C.rng.choice(7, n, p=[.24, .2, .14, .12, .1, .12, .08])][ID] * (0.92 + 0.16 * por(ID, n, C))[..., None]
    bio = sst(0.9, 1.7, C.fbm(260, 620, 0.0)); fel = sst(0.9, 1.8, C.fbm(200, 620, 0.0)); col = mix(col, rgb(52, 50, 50), bio * 0.55); col = mix(col, rgb(206, 198, 184), fel * 0.42); worn = sst(0.012, 0.05, D) * sst(-0.8, 1.2, lump); col = mix(col, col * 1.10 + 6, worn * 0.8)
    col = mix(col, rgb(88, 78, 66), sst(0.022, 0.0, D) * 0.55); col = mix(col, rgb(84, 76, 66), sst(0.6, 1, C.u(1, 9, 0.9)) * 0.34)
    mc = mix(rgb(112, 98, 78), rgb(70, 60, 48), C.u(5, 60, 0.6)); mc = mix(mc, rgb(158, 142, 116), sst(1.0, 2, C.fbm(160, 500, 0.1)) * 0.5); mc = mix(mc, rgb(84, 92, 44), moss * sst(-0.6, 0.6, C.fbm(20, 160, 0.5)) * 0.8); col = mix(mc, col, k)
    R = np.where(k > 0.5, 0.60 - 0.18 * worn + 0.10 * rude + bio * 0.05, 0.95); return dict(C=col, H=H, R=R)


def losa(N):
    W = METROS['losa']; C = Campo(N, W, 31); D, ID, S, T, n = hiladas(C, 4, lambda k, r: r.uniform(0.62, 1.0, 3), 0.008, 0.010, 0.0022, 0.05)
    D = D - np.maximum(C.fbm(8, 60, 0.6) - 1.45, 0) * 0.012; F1, F2, _, _ = C.worley(1.7, 77, wx=C.fbm(2, 60, 0.9) * 0.02, wy=C.fbm(2, 60, 0.9) * 0.02); broke = por(ID, n, C) > 0.66; crack = np.exp(-((F2 - F1) / 0.0022) ** 2) * broke
    h0 = (por(ID, n, C) - 0.5) * 0.005; tx = (por(ID, n, C) - 0.5) * 0.004; ty = (por(ID, n, C) - 0.5) * 0.003; low = C.fbm(1.5, 9, 1.1); mid = C.fbm(24, 120, 0.6); fine = C.fbm(160, 420, 0.1); pit = np.maximum(C.fbm(50, 220, 0.3) - 1.9, 0)
    st = h0 + tx * S + ty * T + low * 0.0011 + mid * 0.00025 + fine * 0.00013 - pit * 0.0011 - 0.006 * np.exp(-np.maximum(D, 0) / 0.0045) - crack * 0.004; mort = -0.0075 + C.fbm(20, 130, 0.5) * 0.0009; k = sst(0, 0.0022, D); H = mort * (1 - k) + st * k
    pal = np.array([[186, 172, 148], [174, 161, 140], [192, 180, 158], [166, 157, 142], [182, 165, 136], [170, 163, 152]], np.float32); col = pal[C.rng.integers(0, 6, n)][ID] * (0.95 + 0.1 * por(ID, n, C))[..., None]
    col = mix(col, rgb(206, 196, 176), sst(0.55, 1, C.u(1.4, 16, 0.85)) * 0.4); col = mix(col, rgb(132, 118, 98), sst(0.62, 1, C.u(1.2, 22, 0.8)) * 0.40); col = mix(col, rgb(96, 88, 78), sst(1.0, 2, C.fbm(170, 420, 0.0)) * 0.28); col = mix(col, rgb(216, 206, 190), sst(1.1, 2, C.fbm(170, 420, 0.0)) * 0.3)
    f, _, _, _ = C.worley(4.2, 91); col = mix(col, rgb(92, 86, 80), sst(0.015, 0.010, f + C.fbm(20, 80, 0.5) * 0.0016) * (C.u(0.8, 3, 1) > 0.6) * 0.45)   # old gum and drips
    col = mix(col, rgb(98, 84, 66), np.clip(sst(0.016, 0, D) * 0.45 + crack * 0.8 + pit * 0.6, 0, 1)); mc = mix(rgb(112, 98, 78), rgb(72, 62, 50), C.u(6, 60, 0.6)); col = mix(mc, col, k)
    return dict(C=col, H=H, R=np.where(k > 0.5, 0.62 - 0.12 * sst(-0.6, 1.4, low) + mid * 0.012, 0.94))


def tierra(N):
    C = Campo(N, METROS['tierra'], 37); a = C.fbm(1.5, 14, 1.0); g = C.fbm(140, 420, 0.1); F1, F2, I, n = C.worley(46, 3); big = C.rng.random(n)[I]; peb = sst(0.0062, 0.0030, F1 + C.fbm(60, 200, 0.4) * 0.0006) * (big > 0.80); H = a * 0.003 + C.fbm(14, 80, 0.7) * 0.0009 + g * 0.00035 + peb * 0.0026
    col = mix(rgb(202, 158, 92), rgb(180, 132, 70), C.u(1.5, 18, 0.9)); col = mix(col, rgb(222, 188, 130), sst(0.8, 2, g) * 0.45); col = mix(col, rgb(132, 96, 56), sst(0.9, 2, C.fbm(120, 420, 0.1)) * 0.4); col = mix(col, mix(rgb(190, 170, 138), rgb(128, 110, 88), C.rng.random(n).astype(np.float32)[I]), peb * 0.8); return dict(C=col, H=H, R=0.94 - 0.1 * peb)


def _geo(N, name):
    g = np.load(f'{sys.argv[2]}/{name}_geo.npy'); q = g.shape[0] // N; idn = np.rint(g[::q, ::q, 1]).astype(int); g = g.reshape(N, q, N, q, 5).mean((1, 3)); return g[..., 0], idn, g[..., 2], g[..., 3], g[..., 4]


def teja(N):   # tejas.py has modelled them; here they get their clay, their lichen and forty years of rain
    C = Campo(N, METROS['teja'], 17); H, ID, S, T, L = _geo(N, 'teja'); n = ID.max() + 1; cob = ID & 1; fine = C.fbm(120, 700, 0.2); lump = C.fbm(12, 90, 0.7)
    pal = np.array([[168, 108, 78], [180, 124, 92], [156, 98, 72], [190, 144, 112], [140, 88, 68], [172, 130, 104]], np.float32); col = pal[C.rng.integers(0, 6, n)][ID] * (0.90 + 0.2 * por(ID, n, C))[..., None]; col = mix(col, rgb(216, 172, 132), sst(0.5, 1, C.u(6, 60, 0.6, ay=0.3)) * 0.4); col = mix(col, rgb(120, 82, 64), sst(0.5, 1, C.u(4, 60, 0.7, ay=0.2)) * 0.45)
    dark = sst(0.45, 1, C.u(2, 26, 0.8, ay=0.4)) * (0.35 + 0.65 * sst(0.15, 0.9, T)); col = mix(col, rgb(84, 72, 62), dark * np.where(cob, 0.42, 0.66)); lm = C.u(1.0, 5, 0.9); F1, _, I, k = C.worley(52, 9, wx=C.fbm(20, 160, 0.6) * 0.004, wy=C.fbm(20, 160, 0.6) * 0.004); rad = (C.rng.random(k).astype(np.float32) ** 2.4)[I] * 0.0135; li = sst(0.0014, -0.0006, F1 - rad * sst(0.35, 0.75, lm)) * (cob | (C.u(3, 20) > 0.7)); kind = C.rng.random(k)[I]
    lc = np.where((kind < 0.45)[..., None], rgb(178, 176, 150), np.where((kind < 0.8)[..., None], rgb(196, 152, 60), rgb(120, 122, 100))); ring = 0.8 + 0.2 * sst(0.6, 1.0, F1 / np.maximum(rad, 1e-4)); col = mix(col, lc * ring[..., None], li * 0.62); moss = sst(0.72, 0.95, C.u(3, 60, 0.6)) * (1 - cob) * sst(0.3, 0.7, C.u(0.9, 5, 1)); col = mix(col, rgb(82, 86, 46), moss * 0.7)
    col = mix(col, rgb(52, 42, 36), (ID == 0) * 1.0); H = H + (li * 0.0006 + fine * 0.00018 + lump * 0.0004 + moss * 0.0016 * np.maximum(fine + 1, 0)) * (ID > 0); return dict(C=col, H=H, R=0.86 + 0.06 * li, A=L)


def chino(N):   # river pebbles set on edge by hand: dark ones, white ones, sand between
    C = Campo(N, METROS['chino'], 41); H, ID, S, T, L = _geo(N, 'chino'); n = ID.max() + 1; fine = C.fbm(200, 800, 0.1); pal = np.array([[142, 130, 112], [168, 154, 132], [112, 106, 98], [186, 174, 154], [132, 112, 90], [96, 92, 90], [158, 136, 108]], np.float32); col = pal[C.rng.integers(0, 7, n)][ID] * (0.9 + 0.2 * por(ID, n, C))[..., None] * (1 + fine * 0.03)[..., None]
    vein = np.exp(-(C.fbm(24, 90, 0.8) / 0.07) ** 2) * (por(ID, n, C) > 0.7); col = mix(col, rgb(206, 198, 182), vein * 0.6); col = mix(col, rgb(96, 84, 66), sst(0.62, 0.92, T) * 0.5); sand = mix(rgb(146, 126, 96), rgb(104, 90, 68), C.u(6, 80, 0.6)); sand = mix(sand, rgb(88, 92, 50), sst(0.74, 0.92, C.u(0.9, 12, 0.8)) * 0.6); p = (ID > 0) * 1.0; col = mix(sand, col, p); return dict(C=col, H=H + (1 - p) * fine * 0.0005, R=np.where(p > 0, 0.48 + 0.1 * sst(0.5, 0.9, T), 0.95), A=L)


# ───────── wood, metal, marble ─────────
def _tablas(N, name, seed, dark, mid, light, grey, age, rough, planks=8):
    W = METROS[name]; C = Campo(N, W, seed); w = W / planks; i = np.floor(C.x / w).astype(int); ID = i; n = planks; lx = C.x - (i + 0.5) * w; D = w / 2 - np.abs(lx + C.fbm(1.5, 12, 1, ay=0.5) * 0.0006); D = D - np.maximum(C.fbm(5, 60, 0.5, ay=0.4) - 1.5, 0) * 0.004
    off = por(ID, n, C); cx = (off - 0.5) * 0.22; dep = 0.012 + 0.05 * por(ID, n, C); sh = C.rng.integers(0, N, n); low = C.fbm(0.9, 5, 1.2, ay=0.32); low = np.take_along_axis(low, (np.arange(N)[:, None] + sh[ID]) % N, 0); rip = C.fbm(5, 60, 0.8, ay=0.12)
    rho = np.hypot(lx - cx + low * 0.010 + rip * 0.0008, dep + low * 0.022); q = rho * (190 + 80 * por(ID, n, C)); kn = np.zeros_like(q); ker = np.zeros_like(q)
    for p in range(planks):
        for _ in range(int(C.rng.integers(0, 3))):
            kx, ky, kr = (p + 0.5 + (C.rng.random() - 0.5) * 0.5) * w, C.rng.random() * W, C.rng.uniform(0.006, 0.013); dx = C.x - kx; dy = np.mod(C.y - ky + W / 2, W) - W / 2; d = np.hypot(dx, dy * 0.62) + rip * 0.0006; g = np.exp(-(d / (kr * 2.1)) ** 2) * (ID == p); q = q * (1 - g) + (rho * 0 + d * 420 + 3) * g; kn = np.maximum(kn, sst(kr * 1.1, kr * 0.75, d) * (ID == p)); ker = np.maximum(ker, sst(kr * 1.35, kr, d) * sst(kr * 0.72, kr, d) * (ID == p))
    fr = q - np.floor(q); late = sst(0.35, 0.92, fr) * (1 - sst(0.94, 1.0, fr)); fib = C.fbm(60, 900, 0.15, ay=0.02); pore = sst(1.35, 2.3, C.fbm(160, 900, 0.0, ay=0.035)); tone = (por(ID, n, C) - 0.5)
    chk = np.abs(C.fbm(5, 26, 1.1, ay=0.025) + C.fbm(26, 160, 0.6, ay=0.08) * 0.05); split = sst(0.045, 0.012, chk) * sst(0.80, 0.93, C.u(1.2, 9, 0.8, ay=0.22)); a = C.u(1.2, 26, 0.8, ay=0.18)
    H = -0.0062 * np.exp(-np.maximum(D, 0) / 0.0022) - (D < 0) * 0.004 + (por(ID, n, C) - 0.5) * 0.0025 - (lx / w * 2) ** 2 * 0.0009 + late * 0.00016 * (0.5 + age) + fib * 0.00005 * (0.6 + age) - pore * 0.00018 - split * 0.0028 + kn * 0.0005 - ker * 0.0007
    col = mix(light, mid, late * 0.65 + 0.18); col = mix(col, dark, sst(0.4, 1, C.u(1, 12, 0.9, ay=0.15)) * 0.5); col = col * (1 + tone * 0.16 + fib * 0.045)[..., None]; col = mix(col, dark * 0.62, pore * 0.55); col = mix(col, dark * rgb(0.72, 0.6, 0.52), kn * 0.72 + ker * 0.25); col = mix(col, grey, sst(0.55, 1, a) * age * 0.7); col = mix(col, dark * 0.32, np.clip(split * 0.9 + sst(0.0035, 0.0005, D) * 0.85, 0, 1))
    return dict(C=col, H=H, R=rough + 0.12 * sst(0.5, 1, a) - 0.05 * late + pore * 0.08)


def madera(N): return _tablas(N, 'madera', 51, rgb(72, 49, 33), rgb(102, 72, 47), rgb(130, 95, 63), rgb(136, 124, 108), 0.6, 0.58)
def maderaClara(N): return _tablas(N, 'maderaClara', 57, rgb(146, 106, 66), rgb(178, 134, 88), rgb(204, 164, 114), rgb(172, 158, 136), 0.45, 0.70)


def hierro(N):
    C = Campo(N, METROS['hierro'], 61); F1, F2, _, _ = C.worley(45, 5, wx=C.fbm(10, 60, 0.8) * 0.003, wy=C.fbm(10, 60, 0.8) * 0.003); H = (F1 / 0.014) ** 2 * 0.00035 + C.fbm(20, 120, 0.8) * 0.00012; pit = np.maximum(C.fbm(120, 700, 0.3) - 1.4, 0); H -= pit * 0.00016
    b = C.fbm(12, 260, 0.55) + 0.7 * C.fbm(6, 24, 0.9); rust = sst(2.0, 2.7, b); edge = sst(1.4, 1.9, b) * (1 - rust); H += rust * 0.00012 * C.fbm(160, 800, 0.1) - edge * 0.00005
    col = mix(rgb(42, 42, 44), rgb(56, 55, 55), C.u(10, 90, 0.7)); col = mix(col, rgb(86, 84, 82), edge * 0.35); col = mix(col, mix(rgb(112, 62, 34), rgb(78, 44, 28), C.u(40, 400, 0.4)), rust * 0.85); return dict(C=col, H=H, R=0.46 + 0.12 * C.u(10, 120, 0.6) + rust * 0.34)


def bronce(N):
    C = Campo(N, METROS['bronce'], 67); w = C.fbm(10, 160, 0.6); H = C.fbm(12, 90, 0.9) * 0.00022 + C.fbm(150, 600, 0.3) * 0.00003; pit = np.maximum(C.fbm(90, 500, 0.4) - 1.6, 0); H -= pit * 0.0002; pol = sst(-1.6, 1.8, w); col = mix(rgb(112, 84, 48), rgb(158, 122, 70), pol); col = mix(col, rgb(66, 48, 32), sst(0.2, 2.4, C.fbm(10, 260, 0.45)) * 0.6); ver = sst(2.2, 2.9, C.fbm(8, 200, 0.6)); col = mix(col, rgb(92, 122, 98), ver * 0.55)
    return dict(C=col, H=H, R=0.52 - 0.18 * pol + ver * 0.3 + pit * 0.1, M=0.95 - ver * 0.8)


def marmol(N):
    C = Campo(N, METROS['marmol'], 71); wx, wy = C.fbm(0.8, 9, 1.2) * 0.09, C.fbm(0.8, 9, 1.2) * 0.09; wx2, wy2 = C.fbm(9, 60, 0.9) * 0.006, C.fbm(9, 60, 0.9) * 0.006; v = np.zeros((N, N), np.float32)
    for lo, hi, wd, a in ((0.7, 2.2, 0.030, 0.55), (1.6, 6, 0.022, 0.4), (4, 16, 0.03, 0.22)):
        f = C.warp(C.fbm(lo, hi, 1.0, ax=1.0, ay=0.6), wx + wx2, wy + wy2); v += np.exp(-(f / wd) ** 2) * a * sst(0.35, 0.8, C.u(0.8, 5, 1)); v += np.exp(-(f / (wd * 9)) ** 2) * a * 0.22
    cl = C.u(0.8, 10, 1); col = mix(rgb(226, 222, 214), rgb(210, 206, 199), cl); col = mix(col, rgb(142, 142, 146), np.clip(v, 0, 1) * 0.62); col = mix(col, rgb(208, 188, 156), sst(0.72, 1, C.u(1.2, 14, 0.9)) * 0.22); col *= (1 + C.fbm(150, 600, 0.1) * 0.008)[..., None]; H = C.fbm(2, 14, 1.2) * 0.00018 + C.fbm(100, 420, 0.1) * 0.00001 - np.maximum(C.fbm(40, 300, 0.3) - 2.2, 0) * 0.0002
    return dict(C=col, H=H, R=0.24 + 0.10 * C.u(3, 40, 0.8))


def puertas(N):
    """The joiner's sheet, 4 x 4 m: eight leaves of 1 x 2 m. Below: 0 boards with bronze studs, 1 panels in brown, 2 large panels in green,
    3 small squares with nails; above, shutters: 4 louvres in green, 5 louvres in brown, 6 two panels in brown, 7 boards in old blue paint."""
    C = Campo(N, 4.0, 83); q = N // 4; H = np.zeros((N, N), np.float32); hor = np.zeros((N, N), np.float32); met = np.zeros((N, N), np.float32); iron = np.zeros((N, N), np.float32); brd = np.zeros((N, N), np.float32); r = C.rng; a = (np.arange(q) + 0.5) / q; U = np.broadcast_to(a[None], (2 * q, q)).astype(np.float32); V = np.broadcast_to(((np.arange(2 * q) + 0.5) / q)[:, None], (2 * q, q)).astype(np.float32)
    rect = lambda u0, u1, v0, v1: np.minimum(np.minimum(U - u0, u1 - U), np.minimum(V - v0, v1 - V)); P = np.interp
    def bump(h, m, cu, cv, R, tall, petals=0, z=0.0, ring=0.0):      # a stud: a dome on a petalled rose
        d = np.hypot(U - cu, V - cv); g = np.arctan2(V - cv, U - cu); e = R * (1 + (0.10 * np.cos(petals * g) if petals else 0)); w = d < e; k = np.where(w, tall * 0.42 * np.sqrt(np.clip(1 - (d / e) ** 2, 0, 1)) + tall * 0.58 * np.sqrt(np.clip(1 - (d / (R * 0.55)) ** 2, 0, 1)) + (0.0015 if petals else 0), 0); h[w] = np.maximum(h[w], (z + k)[w]); m[w] = 1
    def knocker(h, m, cu, cv, R=0.055): bump(h, m, cu, cv, 0.034, 0.018, 8); d = np.abs(np.hypot(U - cu, V - (cv - R * 0.95)) - R); w = d < 0.0085; k = 0.012 + np.sqrt(np.clip(0.0085 ** 2 - d ** 2, 0, 1)); h[w] = np.maximum(h[w], k[w]); m[w] = 1; bump(h, m, cu, cv - R * 1.95, 0.016, 0.02)
    def panel(h, hz, u0, u1, v0, v1, rise=0.010, field=True):      # moulding, sunk bed and raised field
        d = rect(u0, u1, v0, v1); xs, hs = ([0, 0.004, 0.012, 0.022, 0.030, 0.034, 0.044, 0.085, 0.092], [0, 0.008, 0.012, 0.007, -0.002, -0.014, -0.014, -0.014 + rise, -0.014 + rise + 0.002]) if field else ([0, 0.004, 0.012, 0.022, 0.030], [0, 0.007, 0.010, 0.002, -0.012]); w = d > 0; h[w] = P(d, xs, hs)[w]; hz[w] = 0; e = (d > 0) & (d < 0.032) & (np.minimum(V - v0, v1 - V) < np.minimum(U - u0, u1 - U)); hz[e] = 1
    def boards(h, b, n, gap=0.006, ph=0): t = U * n; i = np.floor(t); f = np.abs(t - i - 0.5) * 2; e = (1 - f) / n / 2; h += P(e, [0, gap * 0.5, gap * 1.6], [-0.010, -0.007, 0]) + (r.random(n)[i.astype(int) % n] - 0.5) * 0.003; b += i * 7.31 + ph
    def louvre(h, hz, v0, v1, n, m=0.085): d = rect(m, 1 - m, v0, v1); w = d > 0; t = (V - v0) / (v1 - v0) * n; f = t - np.floor(t); s = P(f, [0, 0.06, 0.12, 0.86, 1.0], [-0.030, -0.004, 0.0, -0.024, -0.034]); h[w] = s[w]; hz[w] = 1
    for i in range(8):
        h = np.zeros((2 * q, q), np.float32); hz = np.zeros_like(h); m = np.zeros_like(h); fe = np.zeros_like(h); b = np.zeros_like(h)
        if i == 0:
            boards(h, b, 5)
            for v in (0.10, 1.90): w = np.abs(V - v) < 0.055; h[w] = np.maximum(h[w], P(0.055 - np.abs(V - v), [0, 0.004, 0.055], [0, 0.007, 0.0085])[w]); fe[w] = 1; [bump(h, fe, u, v, 0.014, 0.012, 0, 0.008) for u in np.arange(0.1, 1, 0.2)]
            [bump(h, m, u, v, 0.040, 0.020, 8) for v in (0.30, 0.56, 0.82, 1.08, 1.34, 1.60) for u in (0.14, 0.38, 0.62, 0.86) if not (v == 1.08 and u == 0.62)]; knocker(h, m, 0.62, 1.12)
        if i == 1:
            hz[(np.abs(V - 0.09) < 0.09) | (np.abs(V - 1.93) < 0.07)] = 1
            for v0, v1, k in ((0.17, 0.62, 2), (0.71, 0.93, 1), (1.02, 1.47, 2), (1.56, 1.87, 1)):
                hz[(V > v1) & (V < v1 + 0.09) & (U > 0.1) & (U < 0.9)] = 1; [panel(h, hz, *((0.10, 0.455) if j == 0 else (0.545, 0.90)), v0, v1) for j in range(2)] if k == 2 else panel(h, hz, 0.10, 0.90, v0, v1)
            knocker(h, m, 0.5, 1.02 - 0.03, 0.045); [bump(h, m, u, v, 0.017, 0.012) for v in (0.665, 0.975, 1.515) for u in (0.05, 0.95)]
        if i == 2:
            hz[(np.abs(V - 0.09) < 0.09) | (np.abs(V - 1.93) < 0.07)] = 1; [(panel(h, hz, 0.12, 0.88, v0, v1, 0.012), hz.__setitem__((V > v1) & (V < v1 + 0.10) & (U > 0.12) & (U < 0.88), 1)) for v0, v1 in ((0.18, 0.74), (0.84, 1.06), (1.16, 1.86))]
            w = rect(0.36, 0.64, 0.925, 0.985); k = P(w, [0, 0.003, 0.012, 0.014, 0.02], [0.0, 0.012, 0.012, 0.006, 0.005]); g = w > 0; h[g] = k[g]; m[g] = 1; bump(h, m, 0.93, 1.02, 0.026, 0.030); bump(h, m, 0.5, 1.5, 0.05, 0.022, 10)
        if i == 3:
            hz[(np.abs(V - 0.06) < 0.06)] = 1; us, vs = np.linspace(0.06, 0.94, 4), np.linspace(0.10, 1.94, 8)
            for v0, v1 in zip(vs[:-1], vs[1:]):
                hz[np.abs(V - v1) < 0.028] = 1
                for u0, u1 in zip(us[:-1], us[1:]): d = rect(u0 + 0.027, u1 - 0.027, v0 + 0.027, v1 - 0.027); w = d > 0; h[w] = P(d, [0, 0.005, 0.012, 0.018, 0.09], [0, 0.004, -0.004, -0.012, 0.004])[w]; hz[w] = 0
            [bump(h, m, u, v, 0.019, 0.016) for v in vs for u in us]; knocker(h, m, 0.94 - 0.293, vs[4], 0.05)
        if i in (4, 5): hz[(np.abs(V - 0.05) < 0.05) | (np.abs(V - 1.95) < 0.05) | (np.abs(V - 0.98) < 0.045)] = 1; louvre(h, hz, 0.10, 0.935, 17); louvre(h, hz, 1.025, 1.90, 18); [bump(h, fe, u, v, 0.008, 0.004) for v in (0.05, 0.98, 1.95) for u in (0.04, 0.96)]
        if i == 6: hz[(np.abs(V - 0.05) < 0.05) | (np.abs(V - 1.95) < 0.05) | (np.abs(V - 1.0) < 0.05)] = 1; panel(h, hz, 0.10, 0.90, 0.10, 0.95); panel(h, hz, 0.10, 0.90, 1.05, 1.90); bump(h, fe, 0.95, 1.0, 0.014, 0.02)
        if i == 7:
            boards(h, b, 6, 0.007, 40)
            for v in (0.22, 1.0, 1.78): d = np.minimum(0.07 - np.abs(V - v), rect(0.02, 0.98, 0, 2)); w = d > 0; h[w] = P(d, [0, 0.005, 0.02], [0.004, 0.018, 0.020])[w]; hz[w] = 1; b[w] = v * 31; [bump(h, fe, u, v + dv, 0.008, 0.004, 0, 0.020) for u in np.arange(0.083, 1, 0.1667) for dv in (-0.035, 0.035)]
        e = rect(0, 1, 0, 2); h += P(e, [0, 0.003, 0.007], [-0.014, -0.004, 0]) * (e < 0.007); y, x = (i // 4) * 2 * q, (i % 4) * q; s = np.s_[y:y + 2 * q, x:x + q]; H[s] = h; hor[s] = hz; met[s] = m; iron[s] = fe; brd[s] = b + i * 3.7
    j = np.arange(4096); br = np.random.default_rng(5).random(4096).astype(np.float32); tone = br[(np.abs(brd) * 13.7).astype(np.int64) % 4096]; gv, gh = C.fbm(24, 260, 0.45, ay=0.035), C.fbm(24, 260, 0.45, ax=0.035); fig = lambda ax, ay: C.fbm(5, 40, 0.9, ax=ax, ay=ay); g = np.where(hor > 0.5, gh, gv); f2 = np.where(hor > 0.5, fig(0.06, 1), fig(1, 0.06)); wood = 1 - np.maximum(met, iron); cavity = C.blur(H, 0.010) - H; deep = np.clip(C.blur(cavity * wood, 0.002) / 0.006, -1, 1); crack = np.maximum(-g - 1.9, 0); H = H + wood * (g * 0.00018 - crack * 0.0010)
    row, col_ = (C.y // 2).astype(int), (C.x // 1).astype(int); idx = row * 4 + col_; base = np.array([(84, 54, 33), (104, 66, 38), (30, 58, 42), (70, 45, 30), (44, 76, 50), (98, 64, 38), (112, 74, 44), (66, 92, 108)], np.float32)[idx]; painted = np.isin(idx, (2, 4, 7)).astype(np.float32)
    raw = mix(rgb(118, 92, 66), rgb(150, 126, 98), C.u(20, 200, 0.5, ay=0.1)); c = base * (1 + (0.07 * f2 + 0.09 * np.clip(g, -2, 2) + (tone - 0.5) * 0.24) * (1 - painted * 0.72))[..., None]; c *= (1 + C.fbm(1.5, 12, 1.0) * 0.05)[..., None]
    v2 = np.mod(C.y, 2); chip = sst(1.75, 2.15, C.fbm(6, 160, 0.6) + 0.9 * np.maximum(-deep, 0) + 1.0 * sst(0.45, 0.0, v2) * (row == 0) + (idx == 7) * 0.45) * painted * wood; H -= chip * 0.0004; c = mix(c, raw * (0.75 + 0.1 * g.clip(-2, 2))[..., None], chip * 0.9); worn = sst(0.25, 0.9, -deep) * (1 - painted) * wood; c = mix(c, c * 1.32 + 8, worn * 0.6); c = mix(c, rgb(30, 22, 17), np.clip(sst(0.1, 0.9, deep) * 0.62 + np.clip(crack, 0, 1) * 0.6, 0, 1) * wood)
    foot = sst(0.42, 0.0, v2 + C.fbm(3, 40, 0.8) * 0.06) * (row == 0); c = mix(c, rgb(104, 88, 68), foot * 0.38 * wood); br_ = mix(rgb(120, 90, 50), rgb(172, 134, 78), sst(-1, 1.5, C.fbm(10, 160, 0.6) - deep)); br_ = mix(br_, rgb(62, 48, 32), sst(0.0, 0.8, C.blur(H, 0.006) / 0.02 - H / 0.02 + 0.2) * 0.5); c = mix(c, br_, met); c = mix(c, mix(rgb(44, 42, 42), rgb(88, 58, 38), sst(0.9, 2.2, C.fbm(10, 200, 0.6))), iron * (1 - met)); R = (0.50 + 0.10 * C.u(8, 90, 0.7) + painted * -0.06 + chip * 0.25 + worn * 0.05 + foot * 0.2) * wood + met * 0.40 + iron * (1 - met) * 0.58
    return dict(C=c, H=H, R=R, M=met * 0.92)


if __name__ == '__main__':
    out = sys.argv[2]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; os.makedirs(out, exist_ok=True)
    for name in sys.argv[1].split(','):
        s = globals()[name](N); H = s['H'].astype(np.float32); b = lambda a: np.clip(a * 255 + C0.random(a.shape), 0, 255).astype(np.uint8); C0 = np.random.default_rng(1); d = dict(C=b(s['C'] / 255), H=H - H.mean(), R=b(np.clip(s['R'], 0.03, 1)), W=METROS[name])
        if s.get('M') is not None: d['M'] = b(s['M'])
        if s.get('m') is not None: d['m'] = b(s['m'])
        if s.get('A') is not None: np.save(f'{out}/{name}_luz.npy', np.clip(s['A'], 0, 1.2).astype(np.float32)); d['A'] = b(s['A'])
        np.savez(f'{out}/{name}.npz', **d); print(name, 'mean', d['C'].reshape(-1, 3).mean(0).round(), 'relief mm', round(float(H.max() - H.min()) * 1000, 2), 'rough', round(float(d['R'].mean()) / 255, 2), flush=True)
