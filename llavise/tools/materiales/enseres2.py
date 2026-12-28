# The second sheet of things, those seen from half a metre: crates, a barrel, lamps, candles, oranges, pots, tiles.
#   python enseres2.py <work folder> [name,name] [--rapido] [--sin-sombra]      then enseres2.mjs packs the meshes
# Same places and sizes as the simple versions in js/props.js, so nothing else has to move. The kit is taller.py, the stuffs estofas.py.
from estofas import *
PINO = ((214, 170, 112), (150, 96, 50)); PINO2 = ((198, 160, 112), (128, 84, 48)); ROBLE = ((166, 116, 70), (96, 60, 34)); TIZON = ((120, 84, 54), (62, 40, 26))
R_ = lambda s: np.random.default_rng(s)


def clavo(c, x, y, z, r=0.0042, mat=None, eje='z', sg=1, **k):
    """A nail's head, looking along an axis of the frame."""
    T0 = c.T; c.T = T0 @ (pon(x, y, z, PI / 2 * sg) if eje == 'z' else pon(x, y, z, 0, 0, -PI / 2 * sg) if eje == 'x' else pon(x, y, z, 0 if sg > 0 else PI)); c.rev([(r, -0.0004), (r * 1.02, 0.0002), (r * 0.86, r * 0.26), (r * 0.5, r * 0.4), (0, r * 0.44)], mat or CLAVO, k=1.7, eco='clavo', nmax={'u': 9, 'f': 7, 'm': 5, 'l': 5}, ocul='ml', pie=False, **k); c.T = T0


CLAVO = hierro(0.45, 0.3, (84, 78, 74), 300)


def caja(v):
    w, h, d, t = 0.56, 0.39, 0.42, 0.014; c = Cosa(f'caja{v}', 820, 1.2); r = R_(11 + v); M = [madera(*PINO, vieja=0.42, nudos=4), madera(*PINO2, vieja=0.85, nudos=4), madera(*PINO, vieja=0.6, nudos=3, pintura=((62, 104, 112), 0.62))][v]; L = [madera(*PINO2, vieja=0.5, nudos=2), madera(*PINO2, vieja=0.9, nudos=2), madera(*PINO, vieja=0.7, nudos=2, pintura=((58, 98, 106), 0.55))][v]; c.sem = 3 + v * 20
    def tabla(x, y, z, ry, l, a, g, m=M, rx=0, rz=0, **k):
        c.sem += 1; c.T = pon(x, y, z, rx, ry, rz) @ pon(0, 0, 0, r.normal(0, 0.006), r.normal(0, 0.004), r.normal(0, 0.0035)); cu, al, tw = r.normal(0, 0.0012), r.normal(0, 0.0016), r.normal(0, 0.05)
        def G(p): p = np.asarray(p); q = p.copy(); q[..., 2] = p[..., 2] + cu * (p[..., 1] / (a / 2)) ** 2 + al * (1 - (p[..., 0] / (l / 2)) ** 2) + tw * p[..., 0] * p[..., 1]; return q
        cl = k.pop('clavos', []); c.tabla(l, a, g, m, r=k.pop('r', 0.0022), G=G, detras=k.pop('detras', 0.3), canto=0.8, testa=1.1, clavos=cl, nx={'u': 6, 'f': 3, 'm': 1, 'l': 1}, **k)
        for q in cl: clavo(c, q[0], q[1], g / 2 + cu * (q[1] / (a / 2)) ** 2 + 0.0002)
    n = [3, 4, 3][v]; gap = [0.007, 0.004, 0.012][v]; H0 = h - t; al = (H0 - 0.012 - gap * (n - 1)) / n; ex = 0.0195      # ex: the cleats stand outside of the ends
    rot = [('NARANJAS', 0.062), None, ('SEVILLA', 0.07)][v]; f = plantilla(rot[0], rot[1]) if rot else None
    for s in (1, -1):
        for i in range(n):
            y = 0.012 + al / 2 + i * (al + gap); k = {}
            if f and i == 1: k['rotulo'] = lambda p: f(p[..., 0], p[..., 1] - 0.002)
            tabla(0, y, s * (d / 2 - t / 2), 0 if s > 0 else PI, w - 2 * ex + 0.03 + r.uniform(-0.002, 0.002), al * r.uniform(0.975, 1.0), t, clavos=[(q * (w / 2 - ex - 0.004) + r.normal(0, 0.003), j * al * 0.28 + r.normal(0, 0.003)) for q in (-1, 1) for j in (-1, 1)], **k)
            tabla(s * (w / 2 - ex - t / 2), y, 0, s * PI / 2, d - 2 * t - 0.002, al * r.uniform(0.97, 1.0), t)
        for q in (-1, 1): # upright cleats outside of the ends, and a rail between them where the hand goes
            tabla(s * (w / 2 - ex / 2), h / 2 - 0.004, q * (d / 2 - 0.029 - t * 0.2), s * PI / 2, h - 0.012, 0.052, ex - 0.001, L, rz=PI / 2, clavos=[(j * (al + gap) + g, r.normal(0, 0.004)) for j in ((-1, 0, 1) if n == 3 else (-1.5, -0.5, 0.5, 1.5)) for g in (-0.022, 0.02)], r=0.003)
        if v != 1: tabla(s * (w / 2 - ex / 2), h * 0.7, 0, s * PI / 2, d - 0.058 - 0.053 - 0.006, 0.046, ex - 0.002, L, clavos=[(-0.115, 0.003), (0.118, -0.004)], r=0.0035)
        else: # a loop of rope through two holes
            z = np.linspace(-1, 1, 9); c.T = np.eye(4); c.sem += 1; R = 0.0075; pts = [(s * (w / 2 - ex + 0.002 + 0.017 * (1 - a ** 4)), h * 0.72 - 0.05 * (1 - a * a), a * 0.085) for a in z]; c.tubo([(s * (w / 2 - ex - 0.012), h * 0.72, -0.087), *pts, (s * (w / 2 - ex - 0.012), h * 0.72, 0.087)], R, cuerda(), D=torcido(3, 0.034, 0.3, R), k=1.6, pie=False, ocul='l')
    for i in range(4): c.sem += 1; tabla(0, 0.006, (i - 1.5) * (d - 0.03) / 4, 0, w - 2 * ex - 0.002, (d - 0.03) / 4 - 0.006, 0.011, rx=PI / 2, detras=0.3, k=0.45)
    m = [4, 3, 5][v]; ga = [0.006, 0.003, 0.014][v]; a = (d - ga * (m - 1)) / m
    for i in range(m): tabla(r.uniform(-0.002, 0.002), h - t / 2 + r.uniform(-0.0006, 0.0004), (i - (m - 1) / 2) * (a + ga), 0, w - r.uniform(0.001, 0.006), a * r.uniform(0.98, 1), t - 0.001, rx=-PI / 2, clavos=[(q * (w / 2 - 0.011) + r.normal(0, 0.002), j * a * 0.27) for q in (-1, 1) for j in (-1, 1)], detras=0.25)
    c.T = np.eye(4); return c


def barril():
    c = Cosa('barril', 760, 1.5); hh = 0.88; rad = lambda y: 0.25 + 0.065 * np.sin(PI * np.clip(y / hh, 0, 1)); n = 22; ys = np.linspace(0, hh, 15); r0 = 0.3; an = TAU / n; bord = np.concatenate([[0], np.cumsum(R_(5).uniform(0.8, 1.2, n))]); bord *= TAU / bord[-1]
    duela = lambda a: np.clip(np.searchsorted(bord, np.mod(a, TAU), 'right') - 1, 0, n - 1)
    def D(a, l, r, y, P): q = np.mod(a, TAU); i = duela(a); m = np.minimum(q - bord[i], bord[i + 1] - q) * r; return -0.0045 * gau(m, 0.0014) - 0.0014 * gau(m, 0.006) + (H(i, 3) - 0.5) * 0.0016 * sst(0, 0.004, m)
    prof = [(0.2, 0.012), (0.235, 0.004), (rad(0) - 0.004, 0.0, 0.004), *[(rad(y), y) for y in ys[0:1] + 0.004], *[(rad(y), y) for y in ys[1:-1]], (rad(hh), hh - 0.003, 0.004), (rad(hh) - 0.011, hh, 0.003), (rad(hh) - 0.019, hh - 0.006), (rad(hh) - 0.022, hh - 0.026), (rad(hh) - 0.024, hh - 0.034)]
    def loc(S, T): a = S / c_R + PI; i = duela(a); q = np.mod(a, TAU); return np.stack([(q - (bord[i] + bord[i + 1]) / 2) * 0.3, T - 0.5, 0 * S], -1)
    P, _ = camino(prof); c_R = max(P[:, 0].mean() * 1.25, P[:, 0].max() * 0.62); mancha = lambda c_: 0
    c.sem = 7; c.rev(prof, madera(*ROBLE, gris=(132, 118, 100), vieja=0.5, nudos=1), D, loc=loc, veta=1, caja=(1, 0.08, 0.02), pieza=lambda S, T: duela(S / c_R + PI), nmin=44)
    aro = hierro(0.5, 0.5, (78, 72, 68), 60, 0.4)
    for j, (y0, y1) in enumerate(((0.016, 0.062), (0.118, 0.156), (0.262, 0.302), (0.578, 0.618), (0.724, 0.762), (0.818, 0.864))):
        g = 0.0032; k = 0.22 if y0 < 0.44 else -0.22; f = lambda y: rad(y) + 0.0004; ph = 1.1 + j * 2.1; c.sem = 60 + j
        def D2(a, l, r, y, P, ph=ph, ym=(y0 + y1) / 2): b = (np.mod(a - ph + PI, TAU) - PI) * r; return 0.0016 * sst(0.04, 0.036, np.abs(b - 0.0)) * 0 + 0.0022 * np.sqrt(np.maximum(0, 1 - ((b - 0.011) ** 2 + (y - ym) ** 2) / 0.0052 ** 2)) + 0.0022 * np.sqrt(np.maximum(0, 1 - ((b + 0.014) ** 2 + (y - ym) ** 2) / 0.0052 ** 2)) + 0.0013 * sst(0.0302, 0.0296, b) * sst(-0.2, -0.0302, b) * (b > -0.3)
        c.rev([(f(y0) - 0.001, y0), (f(y0) + g, y0 + 0.0002, 0.0012), (f((y0 + y1) / 2) + g, (y0 + y1) / 2), (f(y1) + g, y1 - 0.0002, 0.0012), (f(y1) - 0.001, y1)], aro, D2, k=1.05, nmin=44)
    for y, s in ((hh - 0.030, 1), (0.02, -1)): # the heads: five boards
        c.sem = 90 + s; bb = V(-1, -0.62, -0.2, 0.22, 0.6, 1) * 0.24; it = lambda p: np.clip(np.searchsorted(bb, p[..., 0]) - 1, 0, 4); c.T = pon(0, y, 0, 0 if s > 0 else PI, 0.5)
        def D3(p): i = it(p); m = np.minimum(np.abs(p[..., 0] - bb[i]), np.abs(bb[i + 1] - p[..., 0])); return -0.002 * gau(m, 0.0011) + (H(i, 9) - 0.5) * 0.0012
        c.disco(0.231, madera(*ROBLE, gris=(128, 116, 100), vieja=0.6, nudos=1), D3, k=1 if s > 0 else 0.35, veta=2, caja=(0.46, 0.09, 0.02), pieza=lambda S, T, b=bb: np.clip(np.searchsorted(b, S - 0.231) - 1, 0, 4), pie=s < 0, ocul='' if s > 0 else 'ml')
    a0 = 0.35; c.T = giro('y', a0) @ pon(0, 0.44, rad(0.44) - 0.004, PI / 2); c.sem = 99; c.rev([(0.029, 0), (0.0285, 0.006, 0.001), (0.0265, 0.014, 0.003), (0.012, 0.0165), (0, 0.0162)], madera(*PINO, vieja=0.6, nudos=0, anillos=260), veta=1, k=1.5, pie=False, nmin=20); c.T = np.eye(4); return c


def candil():
    c = Cosa('candil', 2600, 0.7); m = laton((200, 152, 72), 0.45, 0.3, 0.6, 240); marca = lambda a, y, n, h0, h1, d: -d * sst(h0, h0 + 0.001, y) * sst(h1, h1 - 0.001, y) * np.maximum(0, np.cos(a * n)) ** 6
    c.rev([(0.0, 0.0035), (0.05, 0.003), (0.0615, 0.0005), (0.0655, 0.003, 0.001), (0.066, 0.0075), (0.0625, 0.0115, 0.0012), (0.054, 0.0105), (0.044, 0.0095), (0.034, 0.0135), (0.02, 0.0215), (0.0135, 0.031), (0.0105, 0.042), (0.0098, 0.055), (0.0112, 0.066), (0.0165, 0.0705), (0.0205, 0.0775), (0.0165, 0.0845), (0.0112, 0.088), (0.013, 0.0935), (0.022, 0.0985), (0.034, 0.1035)], m, lambda a, l, r, y, P: marca(a, r, 24, 0.045, 0.06, 0.0009) + 0.0004 * np.sin(y * 2600) * (r < 0.03) * (y > 0.02) - 0.0009 * np.maximum(0, np.cos(a * 10)) ** 3 * gau(y - 0.0775, 0.0045), k=1.0, nmin=36)
    # the bowl: its spout runs forward and up
    def pico(p, a, y, r): z = np.maximum(0, np.cos(a)); s = z ** 5; q = p.copy(); w = sst(0.02, 0.05, r) ; q[..., 0] = p[..., 0] * (1 - 0.42 * z ** 3 * w); q[..., 2] = p[..., 2] + 0.047 * s * w * (r / 0.056); q[..., 1] = y + 0.006 * s * w; return q
    c.sem = 2; c.rev([(0.0, 0.0995), (0.02, 0.0995), (0.04, 0.1045), (0.0535, 0.1145), (0.0585, 0.126), (0.056, 0.137), (0.0535, 0.1405, 0.001), (0.051, 0.1395, 0.0008), (0.0525, 0.133), (0.051, 0.124), (0.044, 0.1165), (0.0, 0.1125)], m, lambda a, l, r, y, P: -0.0008 * (0.5 + 0.5 * np.cos(a * 28)) ** 4 * gau(y - 0.121, 0.0065) * (l < 0.09), pico, k=1.0, nmin=48)
    c.sem = 3; c.rev([(0.0475, 0.1392), (0.045, 0.1425), (0.036, 0.1465), (0.022, 0.1505), (0.0145, 0.1555), (0.009, 0.158), (0.0068, 0.162), (0.0098, 0.1675), (0.0088, 0.1725), (0.0045, 0.1765), (0, 0.178)], m, lambda a, l, r, y, P: -0.0006 * np.maximum(0, np.cos(a * 16)) ** 4 * gau(r - 0.032, 0.006), k=1.0, nmin=32)
    c.sem = 4; c.tubo([(0, 0.1225, -0.05), (0, 0.147, -0.071), (0, 0.153, -0.094), (0, 0.139, -0.114), (0, 0.117, -0.111), (0, 0.103, -0.09), (0, 0.108, -0.068), (0, 0.1165, -0.0535)], [0.0052, 0.005, 0.0048, 0.0052, 0.0054, 0.005, 0.0044, 0.004], m, rb=[0.007, 0.0068, 0.006, 0.0062, 0.0066, 0.006, 0.005, 0.0045]); c.tubo([(0, 0.1525, -0.09), (0, 0.162, -0.099), (0, 0.166, -0.1115), (0, 0.1615, -0.119)], [0.005, 0.0044, 0.0034, 0.0042], m, rb=[0.0065, 0.0095, 0.0085, 0.0045])
    c.sem = 5; c.tubo([(0, 0.1245, 0.05), (0, 0.13, 0.074), (0, 0.1365, 0.088)], [0.0042, 0.004, 0.003], liso((38, 32, 28), 0.95, 0, 0.3), D=torcido(3, 0.02, 0.4, 0.004), pie=False, k=1.0); c.tubo([(0, 0.1355, 0.0866), (0, 0.139, 0.0905)], [0.0032, 0.0014], liso((14, 11, 10), 1.0), pie=False); return c


def vela(v):
    r, h = ((0.0275, 0.062), (0.0225, 0.105), (0.026, 0.142), (0.0205, 0.172), (0.0235, 0.2))[v]; c = Cosa(f'vela{v}', 1900, 1.5); g = R_(40 + v); m = cera(((240, 224, 186), (236, 214, 166), (242, 228, 194), (238, 218, 172), (240, 224, 184))[v]); N = 7 + v; got = [(g.uniform(0, TAU), g.uniform(0.35, 1.0) * h, g.uniform(0.0022, 0.0042), g.uniform(0.0016, 0.0036)) for _ in range(N)]; ch = g.uniform(0, TAU); inc = g.uniform(0.002, 0.007)
    def cae(a, y):
        o = 0
        for a0, L, an, gr in got: d = (np.mod(a - a0 - 0.5 * np.sin(y * 60 + a0) * 0.18 + PI, TAU) - PI) * r; y0 = max(h - L, 0.006); o = np.maximum(o, gr * np.sqrt(np.maximum(0, 1 - (d / (an * (1 + 0.5 * gau(y - y0 - 0.004, 0.006)))) ** 2)) * sst(y0 - 0.0005, y0 + 0.004, y) * (0.7 + 0.75 * gau(y - y0 - 0.005, 0.007)) * sst(h + 0.003, h - 0.012, y))
        return o
    def G(p, a, y, q): e = np.where(q > 1e-5, 1.0, 0); o = cae(a, y) * sst(0.0, 0.4 * r, q - 0.55 * r); f = (q + o * sst(0.003, 0.009, y)) / np.maximum(q, 1e-6); k = p.copy(); f2 = 1 + (0.16 * np.sin(a * 3 + v) + 0.1 * np.sin(a * 5 + 2 * v)) * sst(1.15 * r, 1.7 * r, q); k[..., 0] *= f * f2; k[..., 2] *= f * f2; k[..., 1] = y - inc * sst(h - 0.04, h - 0.002, y) * (0.5 + 0.5 * np.cos(a - ch)) * np.clip(q / r, 0, 1); return k
    c.sem = 5 + v; c.rev([(0, 0.0002), (r * 1.7, 0.0002), (r * 1.95, 0.001), (r * 1.8, 0.0034), (r * 1.4, 0.0046), (r * 1.12, 0.008), (r * 1.02, 0.018), (r, h * 0.5), (r * 0.985, h - 0.012), (r * 1.0, h - 0.005), (r * 0.95, h - 0.0012), (r * 0.84, h - 0.001), (r * 0.72, h - 0.004), (r * 0.5, h - 0.0085), (r * 0.2, h - 0.0098), (0, h - 0.0098)], m, None, G, alto=h, nmin=40, nmax={'u': 60, 'f': 40, 'm': 16, 'l': 9}, mecha=0.0036)
    a = g.uniform(0, TAU); q = V(math.cos(a), 0, math.sin(a)) * 0.0022; b = h - 0.0105; c.tubo([(0, b, 0), (q[0] * 0.2, b + 0.007, q[2] * 0.2), (q[0], b + 0.0135, q[2])], [0.00125, 0.0012, 0.001], liso((30, 24, 22), 0.95, 0, 0.3), pie=False, k=1.0, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}); return c


def naranja(v):
    R = 0.08; c = Cosa(f'naranja{v}', 1250, 0.8, False); g = R_(70 + v); f0, f1 = g.uniform(0, TAU, 2); a = np.linspace(-PI / 2, PI / 2, 21); ry = 0.955; pr = [(max(0.0, R * math.cos(q)), R + R * ry * math.sin(q) - 0.0045 * math.exp(-(math.cos(q) / 0.16) ** 2) * (1 if q > 0 else -0.35) - 0.0) for q in a]
    G = lambda p, a, y, q: np.stack([p[..., 0] * (1 + 0.018 * np.sin(2 * a + f0)), p[..., 1], p[..., 2] * (1 + 0.014 * np.sin(2 * a + f1))], -1)
    c.sem = v * 3 + 1; c.rev(pr, piel(((238, 124, 22), (232, 112, 18))[v], (0.2, 0.55)[v]), lambda a, l, r, y, P: -0.0006 * np.maximum(0, np.cos(a * 9 + f0)) ** 4 * gau(r, 0.017) * (y > R), G, loc=lambda S, T: None, nmin=48, nmax={'u': 64, 'f': 48, 'm': 24, 'l': 12}); i = c.I[-1]; i.x['loc'] = lambda S, T: i.F0(S, T) - V(0, R, 0)
    yt = R + R * ry - 0.0046; estr = lambda p, a, y, r: np.stack([p[..., 0] * (0.74 + 0.36 * np.cos(5 * a) ** 1), y + 0.0011 * np.cos(5 * a) * sst(0.004, 0.009, r) - 0.02 * r * r / 0.01 * 0, p[..., 2] * (0.74 + 0.36 * np.cos(5 * a))], -1)
    c.rev([(0.0098, yt + 0.0008), (0.0088, yt + 0.0022), (0.005, yt + 0.0028), (0.0036, yt + 0.0036), (0.0031, yt + 0.0062, 0.0004), (0.0022, yt + 0.0071), (0, yt + 0.0066)], hojita(), None, estr, k=2.0, pie=False, nmax={'u': 25, 'f': 20, 'm': 10, 'l': 5}, ocul='l'); return c


def anillos(paso, d, seed=0): return lambda a, l, r, y, P: d * (np.sin(y / paso * TAU + 0.35 * np.sin(a + seed) + 0.8 * np.sin(y * 31 + seed)) * 0.6 + 0.4 * np.sin(y / paso * 2.7 * TAU + a * 0.5))


def cantaro(blanco=False):
    c = Cosa('cantaro1' if blanco else 'cantaro', 850 if blanco else 950, 0.9); verde, miel = V(54, 104, 62), V(158, 108, 44)
    def vid(k): y = k.P[..., 1]; a = np.arctan2(k.P[..., 0], k.P[..., 2]); cae = 0.31 - 0.045 * (0.5 + 0.5 * fbm(P3(np.sin(a) * 2, np.cos(a) * 2, 0 * a), 1.2, 2)) - 0.11 * np.maximum(0, fbm(P3(np.sin(a) * 7, np.cos(a) * 7, 0 * a + 3), 1, 2)) ** 1.3; b = fbm(k.L, 24, 4); return sst(-0.0016, 0.0016, y - cae), mix(verde, miel, np.clip(0.06 + 0.42 * b + 0.45 * gau(y - cae, 0.01) + 0.5 * gau(y - 0.474, 0.005), 0, 1)) * (1.05 - 0.3 * gau(y - cae, 0.006))[..., None]
    if blanco: vid = loza([(0.288, 0.0022), (0.302, 0.0012), (0.142, 0.0022), (0.128, 0.0012), (0.372, 0.0014), (0.468, 0.003)], 0.215, 0.05, 9, 0.02)
    m = barro((208, 142, 98), (166, 100, 66), 0.3, vidrio=vid); f = 1; c.sem = 3
    c.rev([(0, 0.004), (0.06, 0.004), (0.078, 0.0), (0.0865, 0.002, 0.002), (0.0895, 0.012), (0.096, 0.03), (0.12, 0.07), (0.146, 0.122), (0.161, 0.175), (0.165, 0.222), (0.158, 0.268), (0.14, 0.31), (0.112, 0.345), (0.082, 0.37), (0.0625, 0.387), (0.0535, 0.405), (0.0515, 0.425), (0.0545, 0.444), (0.062, 0.458), (0.0725, 0.468), (0.0755, 0.4735), (0.0725, 0.4785), (0.066, 0.476), (0.054, 0.461), (0.0455, 0.442), (0.043, 0.42), (0.046, 0.395), (0.052, 0.37)], m, lambda a, l, r, y, P: anillos(0.0125, 0.00026)(a, l, r, y, P) - 0.0011 * gau(y - 0.262, 0.0016) - 0.0011 * gau(y - 0.27, 0.0016), nmin=48)
    c.sem = 4; c.tubo([(0, 0.436, 0.058), (0, 0.451, 0.077), (0, 0.447, 0.11), (0, 0.413, 0.143), (0, 0.362, 0.163), (0, 0.312, 0.162), (0, 0.272, 0.152)], [0.011, 0.0095, 0.009, 0.0088, 0.009, 0.01, 0.0125], barro((208, 142, 98), (166, 100, 66), 0.2, vidrio=vid), D=lambda a, T, p: -0.0018 * gau(np.cos(a), 0.0) * 0 - 0.0016 * np.maximum(0, np.cos(a)) ** 8 * (np.abs(np.sin(a)) < 0.7), rb=[0.018, 0.0155, 0.0145, 0.014, 0.0145, 0.017, 0.022], k=1); return c


def botijo(blanco=False):
    c = Cosa('botijo1' if blanco else 'botijo', 850 if blanco else 950, 0.9); m = barro((226, 190, 148), (190, 146, 104), 0.45, vidrio=loza([(0.202, 0.002), (0.188, 0.0012), (0.072, 0.002), (0.06, 0.0012)], 0.13, 0.042, 9, 0.016) if blanco else None); c.sem = 11; an = anillos(0.0105, 0.00025, 2)
    c.rev([(0, 0.004), (0.055, 0.004), (0.068, 0.0), (0.0755, 0.002, 0.002), (0.077, 0.01), (0.084, 0.024), (0.108, 0.056), (0.13, 0.095), (0.1445, 0.138), (0.144, 0.172), (0.132, 0.205), (0.106, 0.233), (0.07, 0.253), (0.036, 0.263), (0, 0.266)], m, lambda a, l, r, y, P: an(a, l, r, y, P) + 0.0009 * np.sin(a * 46) * gau(y - 0.196, 0.004) - 0.001 * gau(y - 0.188, 0.0014) - 0.001 * gau(y - 0.204, 0.0014), nmin=48)
    c.sem = 12; c.tubo([(0, 0.196, -0.118), (0, 0.262, -0.106), (0, 0.312, -0.066), (0, 0.332, -0.004), (0, 0.317, 0.052), (0, 0.277, 0.088), (0, 0.226, 0.102)], [0.0125, 0.0105, 0.01, 0.01, 0.01, 0.0105, 0.0125], m, rb=[0.017, 0.0135, 0.0125, 0.0125, 0.0125, 0.0135, 0.017], k=1, D=lambda a, T, p: 0.0005 * np.sin(T * 320))
    c.sem = 13; T0 = pon(0, 0.21, 0.1, 0.85); c.T = T0; c.rev([(0.03, -0.012), (0.0235, 0.004), (0.0185, 0.022), (0.0185, 0.044), (0.0235, 0.06), (0.0278, 0.0675), (0.0275, 0.0725), (0.024, 0.0735), (0.0195, 0.068), (0.0155, 0.052), (0.013, 0.03), (0, 0.02)], m, lambda a, l, r, y, P: 0.0003 * np.sin(y * 900), k=1.1, pie=False, nmin=28)
    c.sem = 14; c.T = pon(0, 0.2235, -0.076, -0.62); c.rev([(0.023, -0.012), (0.0165, 0.006), (0.0115, 0.03), (0.0088, 0.055), (0.0082, 0.071), (0.0072, 0.0755), (0.0045, 0.0752), (0.003, 0.07), (0, 0.066)], m, k=1.3, pie=False, nmin=20); c.T = np.eye(4); return c


def loza(rayas, y0, alto, n, pie_):
    """White tin glaze with a garland in cobalt round the belly at y0 (n flowers, `alto` tall) and lines at the given heights; bare clay at the foot."""
    AZ, AZ2, VE, AM = V(30, 62, 140), V(86, 128, 194), V(62, 118, 84), V(208, 152, 44)
    def vid(k):
        y = k.P[..., 1]; a = np.arctan2(k.P[..., 0], k.P[..., 2]); b = fbm(k.L, 85, 3); w = 0.0016 * fbm(k.L, 45, 3); R = np.maximum(np.hypot(k.P[..., 0], k.P[..., 2]), 0.02); C = V(238, 233, 218) + 0 * k.L; den = np.clip(0.82 + 0.28 * b, 0, 1); s = TAU / n; q = np.mod(a, s) - s / 2; x = q * R; yy = y - y0 + w; tallo = yy - alto * 0.3 * np.sin(a * n)
        C = mix(C, VE, sst(0.0015, 0.0007, np.abs(tallo)) * den * (np.abs(yy) < alto))
        for g in (-1, 1): # leaves on both sides of the stem
            u = np.mod(a * 4 * n / TAU + 0.25 * g, 1) - 0.5; lx = u * TAU / (4 * n) * R; ly = tallo - g * 0.0075; C = mix(C, VE, sst(1.12, 0.9, np.hypot(lx / 0.0034, (ly - g * lx * 0.5) / 0.0075)) * den)
        fy = yy - alto * 0.3 * np.sin(PI * n * 0 + (np.round(a / s - 0.5) + 0.5) * s * n) * 0; rr = np.hypot(x, fy); th = np.arctan2(x, fy); pet = 0.0135 * (0.8 + 0.2 * np.cos(th * 6)); C = mix(C, AZ, sst(1.06, 0.98, rr / pet) * den); C = mix(C, AZ2, sst(0.78, 0.66, rr / pet) * den); C = mix(C, AM, sst(0.0044, 0.0036, rr) * den); C = mix(C, AZ, sst(0.0016, 0.0008, rr))
        for h, g in rayas: C = mix(C, AZ, sst(g * 1.25, g * 0.75, np.abs(y - h + w * 0.6)) * den)
        return sst(pie_, pie_ + 0.004, y + 0.006 * fbm(k.L, 30, 3)), C
    return vid


def flor(d, s):
    """The bottom of a Triana basin: a carnation in cobalt, leaves round it, a ring of waves."""
    q, W = s / 2, int(s * 0.008); AZ, AZ2, VE, AM, NA = (28, 62, 138, 255), (74, 120, 190, 235), (58, 120, 74, 245), (216, 160, 40, 255), (200, 96, 30, 255); P = lambda r, a: (q + r * s * math.cos(a), q - r * s * math.sin(a)); O = lambda x, y, r, c: d.ellipse((x - r * s, y - r * s, x + r * s, y + r * s), fill=c)
    for k in range(8):
        a = k * TAU / 8 + 0.2
        for u in np.linspace(0, 1, 26): x, y = P(0.05 + 0.17 * u, a + 0.35 * math.sin(u * 3)); O(x, y, 0.0045, VE)
        for e in (-1, 1):
            for u in (0.35, 0.6, 0.85): x, y = P(0.06 + 0.15 * u, a + 0.35 * math.sin(u * 3) + e * 0.16); O(x, y, 0.013, VE); O(x, y, 0.006, (120, 170, 110, 255))
        x, y = P(0.235, a + 0.14); O(x, y, 0.02, AZ); O(x, y, 0.012, AZ2); O(x, y, 0.006, AM)
    for k in range(12): x, y = P(0.062, k * TAU / 12); O(x, y, 0.026, AZ)
    for k in range(12): x, y = P(0.058, k * TAU / 12); O(x, y, 0.017, AZ2)
    O(q, q, 0.036, AZ); O(q, q, 0.028, AM); O(q, q, 0.012, NA)
    for r, w in ((0.29, 7), (0.302, 3)): d.ellipse((q - r * s, q - r * s, q + r * s, q + r * s), outline=AZ, width=int(w * s / 1600) + 1)


def lebrillo():
    c = Cosa('lebrillo', 950, 0.9); pinta = cuadrito(flor, 0.42)
    def vid(k):
        x, y, z = k.P[..., 0], k.P[..., 1], k.P[..., 2]; r = np.hypot(x, z); a = np.arctan2(x, z); w = 0.0022 * fbm(k.L, 40, 3); den = np.zeros(x.shape); dentro = (k.T > 0.262); C, al = pinta(x + w, z + w * 0.7); b = fbm(k.L, 90, 3); base = V(238, 232, 214) + 0 * C; C = mix(base, C, al * np.clip(0.86 + 0.22 * b, 0, 1)); AZ = V(34, 70, 146); on = gau(r - (0.2 + 0.0075 * np.sin(a * 22)), 0.0022) + 0.9 * gau(r - 0.222, 0.0016) + 0.9 * gau(r - 0.178, 0.0014); C = mix(C, AZ, np.clip(on, 0, 1) * (0.8 + 0.25 * b)); C = mix(C, V(58, 122, 80), 0.9 * sst(0.0035, 0.0015, np.hypot(r - 0.2 - 0.009 * np.sign(np.sin(a * 22 + PI / 2)) * 0, 0) + 9)); C = mix(C, V(52, 112, 78), sst(0.243, 0.248, r) * (y > 0.12) * (0.85 + 0.2 * b)); return np.where(dentro, 1.0, sst(0.128, 0.132, y + 0.006 * fbm(k.L, 30, 3))), C
    m = barro((206, 138, 96), (160, 98, 66), 0.3, vidrio=vid); c.sem = 21
    c.rev([(0, 0.004), (0.11, 0.004), (0.122, 0), (0.1315, 0.002, 0.002), (0.139, 0.014), (0.172, 0.052), (0.206, 0.09), (0.236, 0.122), (0.252, 0.1305), (0.2635, 0.135), (0.267, 0.144), (0.2645, 0.153), (0.2555, 0.156), (0.244, 0.153), (0.2345, 0.144), (0.216, 0.124), (0.185, 0.088), (0.152, 0.05), (0.132, 0.029), (0.112, 0.022), (0.07, 0.0205), (0, 0.02)], m, anillos(0.012, 0.00022, 1), nmin=48); return c


def tinaja():
    c = Cosa('tinaja', 520, 2.2, True); g = [0.14, 0.42, 0.7, 0.98]; m = barro((198, 134, 94), (150, 92, 62), 0.5, 0.35); r = [(0, 0.012), (0.15, 0.012), (0.185, 0.002), (0.202, 0.004, 0.004), (0.212, 0.03), (0.244, 0.092), (0.302, 0.196), (0.372, 0.325), (0.427, 0.46), (0.46, 0.6), (0.47, 0.725), (0.459, 0.86), (0.428, 0.99), (0.374, 1.108), (0.31, 1.196), (0.268, 1.238), (0.252, 1.264), (0.258, 1.288), (0.284, 1.304), (0.3, 1.322), (0.303, 1.343), (0.294, 1.358), (0.272, 1.362), (0.247, 1.352), (0.228, 1.322), (0.216, 1.27), (0.212, 1.22), (0.24, 1.15)]
    def D(a, l, r, y, P):
        o = anillos(0.026, 0.0007, 5)(a, l, r, y, P)
        for y0 in (0.5, 0.96): q = np.mod(a * r * 1.0 + y * 0.3, 0.034) / 0.034; o = o + 0.0062 * np.sqrt(np.maximum(0, 1 - ((y - y0) / 0.0125) ** 2)) * (0.72 + 0.28 * np.sin(q * PI)) * (l < 1.7)      # two cords of clay pressed with the thumb
        return o
    c.sem = 31; c.rev(r, m, D, lambda p, a, y, q: np.stack([p[..., 0] * (1 + 0.008 * np.sin(2 * a + y * 3)), y + 0.004 * np.sin(a + 1) * sst(0.3, 1.3, y), p[..., 2] * (1 + 0.008 * np.sin(2 * a + 1.5 + y * 2))], -1), nmin=60)
    for s in (-1, 1): c.sem += 1; c.T = giro('y', s * PI / 2 + 0.4); c.tubo([(-0.075, 1.12, 0.36), (-0.06, 1.165, 0.375), (0, 1.182, 0.383), (0.06, 1.165, 0.375), (0.075, 1.12, 0.36)], [0.022, 0.018, 0.017, 0.018, 0.022], m, pie=False)
    c.T = np.eye(4); return c


def tiesto():
    c = Cosa('tiesto', 800, 1.0); m = barro((200, 118, 78), (150, 82, 54), 0.75, 0.55); c.sem = 41
    def D(a, l, r, y, P): b = (np.mod(a, TAU / 16) - TAU / 32) * r; return anillos(0.014, 0.0003, 3)(a, l, r, y, P) + 0.0024 * np.sqrt(np.maximum(0, 1 - ((y - 0.335 - 0.012 * np.cos(a * 16)) / 0.0065) ** 2)) * (l < 0.75) - 0.0009 * gau(y - 0.225, 0.0015) - 0.0009 * gau(y - 0.236, 0.0015)
    c.rev([(0, 0.006), (0.16, 0.006), (0.188, 0), (0.2, 0.003, 0.003), (0.2055, 0.02), (0.205, 0.036), (0.196, 0.046), (0.19, 0.06), (0.199, 0.11), (0.214, 0.18), (0.23, 0.25), (0.243, 0.315), (0.252, 0.372), (0.254, 0.398), (0.262, 0.4085), (0.28, 0.4125), (0.294, 0.422), (0.2995, 0.441), (0.297, 0.462), (0.2875, 0.4755), (0.274, 0.4795), (0.262, 0.4745), (0.2555, 0.459), (0.252, 0.438), (0.25, 0.41)], m, D, nmin=52)
    c.sem = 42; c.disco(0.253, tierra(), lambda p: 0.004 * fbm(p, 18, 4), lambda p: np.stack([p[..., 0], 0.447 + 0.008 * np.maximum(0, 1 - (np.hypot(p[..., 0], p[..., 2]) / 0.253) ** 2), p[..., 2]], -1), pie=False, k=0.8); return c


def tiestillo():
    """A little glazed pot; its glaze is white where the game may tint it."""
    c = Cosa('tiestillo', 1100, 0.8); az = V(40, 76, 150)
    def vid(k): y = k.P[..., 1]; a = np.arctan2(k.P[..., 0], k.P[..., 2]); b = fbm(k.L, 70, 3); C = V(240, 236, 224) * (1 + 0 * y)[..., None]; ho = np.clip(gau(y - 0.088 - 0.017 * np.sin(a * 8), 0.0028) + sst(0.0085, 0.0065, np.hypot((np.mod(a + PI / 16 * 0, TAU / 8) - TAU / 16) * 0.095, y - 0.088)) + gau(y - 0.121, 0.0016) + gau(y - 0.055, 0.0016), 0, 1); return sst(0.02, 0.0235, y + 0.004 * b), mix(C, V(70, 84, 104), ho * (0.8 + 0.3 * b))
    c.tin = 1; c.sem = 51; c.rev([(0, 0.004), (0.06, 0.004), (0.07, 0), (0.0765, 0.002, 0.0015), (0.0785, 0.012), (0.083, 0.045), (0.0905, 0.085), (0.098, 0.12), (0.1025, 0.139), (0.108, 0.1425), (0.115, 0.148), (0.1175, 0.159), (0.1155, 0.171), (0.11, 0.179), (0.103, 0.1795), (0.0975, 0.173), (0.094, 0.16)], barro((196, 122, 82), (150, 90, 60), 0.4, 0.2, vidrio=vid), anillos(0.011, 0.00035, 4), nmin=40, nmax={'u': 56, 'f': 40, 'm': 18, 'l': 11}); c.tin = 0; c.sem = 52; c.disco(0.0965, tierra(), lambda p: 0.002 * fbm(p, 40, 3), lambda p: np.stack([p[..., 0], 0.162 + 0.004 * np.maximum(0, 1 - (np.hypot(p[..., 0], p[..., 2]) / 0.0965) ** 2), p[..., 2]], -1), pie=False, k=0.7); return c


def azulejo(v):
    """A tile by hand, 0.2 square, its middle at the origin, face to +z. The face is its own piece (azulejoCara), painted by the game; this is the clay behind and the glaze run over the edge. v 1: a corner is gone."""
    c = Cosa(f'azulejo{v}', 1100, 0.6, False); e = Cosa(f'azulejoCara{v}', 40, 0.6, False); a, t, r = 0.2, 0.018, 0.0032; O, Nn, L = cuadro(a, a, 0.004); g = R_(80 + v); des = g.uniform(-0.0006, 0.0006, 4)
    roto = (lambda x, y: sst(0.0, 0.012, (x + (-y)) - 0.171 - 0.004 * np.sin(x * 420) - 0.003 * np.sin(y * 700))) if v else (lambda x, y: 0 * x)
    bow = lambda x, y: -0.0016 * (x * x + y * y) / 0.02 + 0.0005 * np.sin(x * 40 + 1) + 0.0004 * np.sin(y * 34)
    def lado(S, T): # up the side from the back, then over the round edge to the start of the face
        s = np.mod(S, L[-1]); x, y, nx, ny = (np.interp(s, L, q) for q in (O[:, 0], O[:, 1], Nn[:, 0], Nn[:, 1])); h = t - r; f = np.clip((T - h) / (r * PI / 2), 0, 1) * PI / 2; ins = r * (1 - np.cos(f)); z = -t / 2 + np.where(T < h, T, h + r * np.sin(f)); on = 0.0007 * np.sin(s * 71) + 0.0004 * np.sin(s * 163); q = np.stack([x - nx * (ins + on), y - ny * (ins + on), z], -1); q[..., 2] += bow(q[..., 0], q[..., 1]) * np.clip((q[..., 2] + t / 2) / t, 0, 1); k = roto(q[..., 0], q[..., 1]); q[..., 2] = np.where(q[..., 2] > -t / 2 + 0.003, q[..., 2] - k * (q[..., 2] + t / 2 - 0.003) * 0.8, q[..., 2]); return q
    vid = lambda k: (sst(t - r - 0.0065, t - r - 0.004, k.T + 0.0042 * fbm(k.L, 60, 3)) * (1 - roto(k.L0[..., 0], k.L0[..., 1])), V(236, 230, 210) + 0 * k.L)
    c.sem = 61 + v; c.parche(lado, L[-1], t - r + r * PI / 2, barro((206, 140, 98), (168, 106, 70), 0.3, 0, 1.6, vidrio=vid), wrap=True, pie=False)
    c.sem = 65 + v; c.parche(lambda S, T: np.stack([a / 2 - S, T - a / 2, np.full(np.shape(S), -t / 2)], -1), a, a, barro((200, 136, 96), (160, 100, 68), 0.6, 0, 1.6), D=lambda S, T, p: -0.0012 * sst(0.4, 0.6, np.sin(S * 190)) * (np.abs(T - 0.1) < 0.085), k=0.5, pie=False)
    b = a - 2 * r; F = lambda S, T: (lambda x, y: np.stack([x, y, t / 2 + bow(x, y) - roto(x, y) * (t - 0.003) * 0.8], -1))(S - b / 2, T - b / 2); n = {'u': 20, 'f': 12, 'm': 5, 'l': 2}; p = {q: list(np.linspace(0, b, k + 1)) for q, k in n.items()}; e.parche(F, b, b, liso((240, 236, 224), 0.2), ns=p, nt=p, pie=False)
    return [c, e]


PIEZAS = dict(caja=lambda: [caja(0), caja(1), caja(2)], barril=barril, candil=candil, vela=lambda: [vela(i) for i in range(5)], naranja=lambda: [naranja(0), naranja(1)], cantaro=lambda: [cantaro(), cantaro(True)], botijo=lambda: [botijo(), botijo(True)], lebrillo=lebrillo, tinaja=tinaja, tiesto=tiesto, tiestillo=tiestillo, azulejo=lambda: azulejo(0) + azulejo(1))
def horno(PIEZAS, nombre):
    """What every sheet does when it is run: the pieces asked for, or all; --rapido at half size, --monta into the game (the large sheet, and a small one for phones)."""
    import time; A = [a for a in sys.argv[1:] if not a.startswith('--')]; out = A[0]; que = A[1].split(',') if len(A) > 1 else list(PIEZAS); rap = '--rapido' in sys.argv; t = time.time(); C = []
    for q in que: r = PIEZAS[q](); C += r if isinstance(r, list) else [r]
    hornea(C, 2048 if rap else 4096, out, nombre, pad=4 if rap else 6, spp=48 if rap else 192, sombra='--sin-sombra' not in sys.argv); guarda(out, nombre, out, 2048 if rap else 4096); print(f'{time.time() - t:.0f} s')
    if '--monta' in sys.argv: A = AQUI + '/../../assets/props'; guarda(out, nombre, A, 4096); guarda(out, nombre, A + '/s', 1024, cal=(80, 80, 76))      # the game's own: the large sheet, and a small one for phones


if __name__ == '__main__': horno(PIEZAS, 'enseres2')
