# The things of the platforms: the great clock, gas lamps, benches, the buffer stop, the signal, the lever frame, cases and crates.
#   blender -b --factory-startup -P cosas.py -- outDir [bake=4096] [vista]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forja import *
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; N = int(a[1]) if len(a) > 1 else 4096; VER = len(a) > 2; os.makedirs(OUT, exist_ok=True); sc = limpia(); O = Obra(); E = dict(espejo=True); R = np.random.RandomState(7)
mat('hierro', (30, 46, 42), 0.42, 0.2, (20, 31, 29), wear=0.6, wearcol=(104, 92, 78), grime=0.8, bump=0.0008, bscale=60, dust=0.2, bev=0.006); mat('negro', (31, 31, 33), 0.5, 0.2, (22, 21, 21), wear=0.6, wearcol=(100, 92, 84), grime=0.8, dust=0.25); mat('oro', (212, 164, 84), 0.32, 1.0, (160, 112, 54), grime=0.7, bev=0.004); mat('laton', (205, 158, 84), 0.27, 1.0, (160, 112, 54), grime=0.6, bev=0.004); mat('acero', (156, 155, 152), 0.3, 1.0, (110, 108, 104), grime=0.7, bev=0.004)
mat('rojo', (142, 26, 20), 0.42, 0, (104, 18, 15), wear=0.8, wearcol=(66, 56, 50), wearmetal=0.5); mat('blanco', (208, 204, 192), 0.45, 0, (184, 178, 162), wear=0.7, wearcol=(70, 58, 50), wearmetal=0.4, streak=0.4, grime=0.8)
mat('listonx', (112, 66, 38), 0.45, 0, (78, 44, 26), grain=(0.6, 9, 9), wear=0.4, wearcol=(164, 124, 84), wearmetal=0, grime=0.7, dust=0.2, bev=0.006); mat('listony', (112, 66, 38), 0.45, 0, (78, 44, 26), grain=(9, 0.6, 9), wear=0.4, wearcol=(164, 124, 84), wearmetal=0, grime=0.7, bev=0.006); mat('traviesa', (74, 60, 48), 0.85, 0, (48, 39, 32), grain=(0.6, 9, 9), grime=0.7, dust=0.3, bev=0.012, bump=0.002, bscale=30)
mat('pinox', (164, 128, 82), 0.7, 0, (130, 98, 60), grain=(0.5, 8, 8), planks=(1, 0.155), wear=0.3, wearcol=(196, 164, 116), wearmetal=0, grime=0.8, bev=0.005); mat('pinoy', (156, 120, 76), 0.7, 0, (126, 94, 58), grain=(8, 0.5, 8), wear=0.3, wearcol=(196, 164, 116), wearmetal=0, grime=0.8, bev=0.005)
mat('cuero', (112, 62, 34), 0.42, 0, (76, 38, 22), wear=0.7, wearcol=(170, 120, 78), wearmetal=0, grime=0.6, bump=0.0009, bscale=140, bev=0.012); mat('cuerog', (62, 44, 36), 0.5, 0, (40, 28, 24), wear=0.7, wearcol=(130, 100, 76), wearmetal=0, grime=0.6, bump=0.0009, bscale=140, bev=0.012); mat('carton', (148, 116, 76), 0.75, 0, (116, 86, 54), wear=0.6, wearcol=(186, 158, 116), wearmetal=0, grime=0.7, bump=0.0007, bscale=200, bev=0.010); mat('correa', (54, 32, 22), 0.5, 0, (36, 22, 16), wear=0.4, wearcol=(110, 72, 48), wearmetal=0, grime=0.5, bev=0.003); mat('tapiz', (118, 40, 38), 0.95, 0, (66, 52, 34), var=0.45, grime=0.6, bump=0.002, bscale=90, bev=0.02)
def media(c, s): q = caja((s[0] / 4, c[1], c[2]), (s[0] / 2, s[1], s[2])); return q[0], q[1][1:]
def voluta(x, y, r, vueltas, a0, sg, w, t, z, m='hierro', **k):      # a scroll of flat iron
    n = int(14 * vueltas); P = [(x + sg * r * (1 - 0.82 * i / n) * math.cos(a0 + 2 * PI * vueltas * i / n), y + r * (1 - 0.82 * i / n) * math.sin(a0 + 2 * PI * vueltas * i / n)) for i in range(n + 1)]; O.pon(cinta(P, w, t, z - t / 2), m, **k)
espejoz = lambda g: (g[0] * V(1, 1, -1), [f[::-1] for f in g[1]])

# ---------- the great clock: 2.3 across, two faces, hung from above. The dial (glass, light, hands) is the game's; y 0 is its centre
O.pieza('reloj', 1.2)
O.pon(rev([(1.0, 0.16), (1.03, 0.20), (1.12, 0.21), (1.17, 0.17), (1.17, 0.11), (1.21, 0.07), (1.21, -0.07), (1.17, -0.11), (1.17, -0.17), (1.12, -0.21), (1.03, -0.20), (1.0, -0.16)][::-1], (0, 0, 0), (0, 0, 1), 24, PI / 2 + PI, PI / 2 + 2 * PI), 'hierro', **E)
for z in (0.205, -0.205): O.pon(rev([(1.045, -0.012), (1.05, 0.012), (1.10, 0.012), (1.105, -0.012)], (0, 0, z), (0, 0, 1 if z > 0 else -1), 24, *((PI / 2 + PI, PI / 2 + 2 * PI) if z > 0 else (-PI / 2, PI / 2))), 'oro', **E)
for t in np.linspace(-PI / 2 + PI / 12, PI / 2 - PI / 12, 11): O.pon(rev([(0.035, 0), (0.025, 0.02), (0, 0.027)], (1.19 * math.cos(t), 1.19 * math.sin(t), 0.095), (0, 0, 1), 8), 'oro', fino=True, **E)
O.pon(chapa([(0, 1.18), (0.5, 1.10), (0.62, 1.2), (0.52, 1.34), (0.30, 1.36), (0.2, 1.5), (0.12, 1.72), (0, 1.76)], 0.10, 0, 'z'), 'hierro', **E); voluta(0.60, 1.30, 0.20, 1.3, -2.4, 1, 0.05, 0.12, 0, **E); voluta(0.22, 1.60, 0.12, 1.2, -2.6, 1, 0.04, 0.12, 0, **E); O.pon(rev([(0, 0), (0.05, 0.02), (0.07, 0.09), (0.05, 0.15), (0.02, 0.17), (0.02, 0.26), (0, 0.3)], (0, 1.74, 0), (0, 1, 0), 10, PI, 2 * PI), 'oro', **E)
O.pon(chapa([(0, -1.18), (0.42, -1.12), (0.5, -1.24), (0.34, -1.36), (0.14, -1.42), (0, -1.6)], 0.10, 0, 'z'), 'hierro', **E); voluta(0.44, -1.26, 0.16, 1.3, 2.4, 1, 0.045, 0.12, 0, **E); O.pon(rev([(0, 0), (0.05, 0.05), (0.045, 0.11), (0.02, 0.14), (0, 0.15)], (0, -1.74, 0), (0, 1, 0), 10, PI, 2 * PI), 'oro', **E)
O.pon(cil((0.86, 0.78, 0), (0.86, 3.0, 0), 0.028, n=6, tapa=False), 'hierro', **E); voluta(1.30, 0.62, 0.22, 1.3, 2.6, 1, 0.05, 0.10, 0, **E); voluta(1.30, -0.62, 0.22, 1.3, -2.6, 1, 0.05, 0.10, 0, **E)

# ---------- gas standard for the platforms, two globes at 3.05 (the globes are the game's); and the wall bracket with one
O.pieza('farola', 1.1); O.pon(rev([(0.20, 0), (0.20, 0.10), (0.17, 0.13), (0.17, 0.22), (0.13, 0.30), (0.14, 0.52), (0.105, 0.60), (0.085, 0.66), (0.07, 0.72), (0.056, 1.6), (0.075, 1.63), (0.075, 1.67), (0.052, 1.70), (0.045, 2.62), (0.07, 2.66), (0.07, 2.71), (0.045, 2.75), (0.04, 3.05), (0.06, 3.09), (0.03, 3.16), (0.045, 3.2), (0.02, 3.26), (0, 3.3)], (0, 0, 0), (0, 1, 0), 12, PI, 2 * PI), 'hierro', **E)
O.pon(tubo([(0.03, 2.70, 0), (0.2, 2.62, 0), (0.42, 2.62, 0), (0.55, 2.70, 0), (0.58, 2.86, 0)], 0.02, 6), 'hierro', **E); voluta(0.26, 2.48, 0.11, 1.2, 1.9, 1, 0.025, 0.03, 0, **E); O.pon(rev([(0.03, 0), (0.075, 0.03), (0.085, 0.055), (0.07, 0.06), (0, 0.06)], (0.58, 2.85, 0), (0, 1, 0), 10), 'laton', **E); O.pon(rev([(0.07, 0), (0.075, 0.02), (0.04, 0.05), (0.02, 0.10), (0, 0.11)], (0.58, 3.215, 0), (0, 1, 0), 10), 'laton', **E); [O.pon(cil((0.052 * math.cos(t), 0.72, 0.052 * math.sin(t)), (0.045 * math.cos(t), 1.6, 0.045 * math.sin(t)), 0.009, n=5), 'hierro', fino=True, **E) for t in np.linspace(-PI / 2, PI / 2, 7)]; O.pon(rev([(0.142, 0), (0.15, 0.015), (0.142, 0.03)], (0, 0.4, 0), (0, 1, 0), 12, PI, 2 * PI), 'oro', fino=True, **E)
O.pieza('aplique', 1.1); O.pon(chapa([(0, -0.34), (0.05, -0.3), (0.09, -0.1), (0.09, 0.14), (0.05, 0.26), (0, 0.3)], 0.04, 0.02, 'z'), 'hierro', **E); O.pon(tubo([(0, 0.0, 0.03), (0, -0.10, 0.18), (0, -0.10, 0.40), (0, 0.02, 0.52), (0, 0.14, 0.53)], 0.02, 6), 'hierro'); O.pon(rev([(0.03, 0), (0.075, 0.03), (0.085, 0.055), (0.07, 0.06), (0, 0.06)], (0, 0.13, 0.53), (0, 1, 0), 10), 'laton'); O.pon(rev([(0.07, 0), (0.075, 0.02), (0.04, 0.05), (0.02, 0.10), (0, 0.11)], (0, 0.495, 0.53), (0, 1, 0), 10), 'laton')
def esp(): n = 17; return [(0.0, -0.28 + 0.13 * (1 - 0.8 * i / n) * math.cos(2.0 + 8.2 * i / n), 0.22 + 0.13 * (1 - 0.8 * i / n) * math.sin(2.0 + 8.2 * i / n)) for i in range(n + 1)]
O.pon(tubo([(0, y + 0.08, z) for _, y, z in esp()], 0.012, 5), 'hierro')

# ---------- platform bench, 2.0 long, seat at 0.45: cast ends and slats
O.pieza('banco', 1.0)
for x in (0.92, 0.0): 
    k = E if x else {}
    P = [(0.24, 0.0), (0.27, 0.0), (0.24, 0.2), (0.25, 0.40), (0.24, 0.45), (-0.16, 0.42), (-0.20, 0.46), (-0.27, 0.92), (-0.31, 0.92), (-0.25, 0.42), (-0.20, 0.2), (-0.28, 0.0), (-0.24, 0.0), (-0.15, 0.2), (-0.12, 0.36), (0.18, 0.39), (0.20, 0.2)]; O.pon(chapa(P, 0.05, x, 'x'), 'hierro', **k)
    if x: O.pon(tubo([(x, 0.44, 0.22), (x, 0.60, 0.25), (x, 0.66, 0.18), (x, 0.66, -0.20)], 0.022, 6), 'hierro', **k)
for i in range(5): O.pon(media((0, 0.462 - 0.006 * i, 0.20 - 0.09 * i), (2.0, 0.028, 0.074)), 'listonx', **E)
for i in range(4): t = i * 0.115; O.pon((lambda q: (q[0], q[1][1:]))(mueve(caja((0.5, 0, 0), (1.0, 0.085, 0.024)), (0, 0.55 + t, -0.205 - t * 0.155), rx=-0.15)), 'listonx', **E)

# ---------- buffer stop: sleepers and old rail, a red beam with its two buffers, for a track that ends at z 0 and comes from -z
O.pieza('topera', 0.9)
for x in (0.55, 1.05): O.pon(caja((x, 0.62, 0.05), (0.17, 1.24, 0.2)), 'negro', **E); O.pon(tubo([(x, 0.02, 1.5), (x, 1.05, 0.14)], 0.075, 4), 'negro', **E)
O.pon(media((0, 1.06, -0.12), (2.7, 0.42, 0.22)), 'rojo', **E); O.pon(media((0, 1.06, -0.24), (2.72, 0.12, 0.03)), 'blanco', **E); O.pon(media((0, 0.30, 0.05), (2.3, 0.2, 0.24)), 'traviesa', **E); O.pon(rev([(0.17, 0), (0.12, 0.04), (0.105, 0.24), (0.075, 0.25), (0.07, 0.34), (0.20, 0.35), (0.21, 0.38), (0, 0.41)], (0.88, 1.06, -0.23), (0, 0, -1), 12), 'negro', **E); [O.pon(rev([(0.03, 0), (0.02, 0.015), (0, 0.02)], (x, y, -0.232), (0, 0, -1), 8), 'negro', fino=True, **E) for x in (0.3, 0.55, 1.2) for y in (0.92, 1.2)]
O.pon(caja((0.0, 1.42, -0.1), (0.2, 0.26, 0.2)), 'negro'); O.pon(rev([(0.1, 0), (0.05, 0.06), (0.05, 0.1), (0, 0.11)], (0, 1.55, -0.1), (0, 1, 0), 8), 'negro')

# ---------- the starting signal: a lattice post of 6.6 with its lamp; the arm turns apart. The lights look at +z
O.pieza('senal', 0.8)
for x in (0.13,):
    for z in (0.13, -0.13): O.pon(caja((x, 3.2, z), (0.045, 6.4, 0.045)), 'blanco', **E)
for i in range(16):
    y = 0.3 + i * 0.4
    for z in (0.14, -0.14): O.pon(cinta([(-0.13, y - 0.2), (0.13, y + 0.2)] if i % 2 else [(0.13, y - 0.2), (-0.13, y + 0.2)], 0.035, 0.012, z - 0.006), 'blanco')
    for x in (0.14, -0.14): O.pon(mueve(cinta([(-0.13, y - 0.2), (0.13, y + 0.2)] if i % 2 else [(0.13, y - 0.2), (-0.13, y + 0.2)], 0.035, 0.012, 0), (x, 0, 0), ry=PI / 2), 'blanco')
O.pon(caja((0, 0.12, 0), (0.6, 0.24, 0.6)), 'negro'); O.pon(rev([(0.2, 0), (0.17, 0.05), (0.10, 0.09), (0.06, 0.2), (0.07, 0.3), (0.02, 0.36), (0.02, 0.6), (0, 0.65)], (0, 6.4, 0), (0, 1, 0), 10), 'negro'); O.pon(caja((0.30, 5.5, 0.02), (0.22, 0.34, 0.24)), 'negro'); O.pon(rev([(0.12, 0), (0.06, 0.06), (0.06, 0.1), (0, 0.12)], (0.30, 5.67, 0.02), (0, 1, 0), 8), 'negro'); [O.pon(caja((0, 0.5 + 0.3 * i, -0.2), (0.24, 0.03, 0.03)), 'negro') for i in range(18)]; O.pon(tubo([(0.2, 0.3, 0.1), (0.2, 5.5, 0.1)], 0.012, 4), 'negro')
O.pieza('brazo', 1.2); O.pon(chapa([(0.10, -0.13), (0.10, 0.13), (-1.35, 0.15), (-1.35, -0.15)], 0.025, 0.0, 'z'), 'rojo'); O.pon(caja((-1.12, 0, 0.014), (0.12, 0.29, 0.012)), 'blanco'); O.pon(rev([(0.06, 0), (0.06, 0.06), (0, 0.065)], (0, 0, 0.0), (0, 0, 1), 10), 'negro'); [O.pon(rev([(0.105, -0.015), (0.105, 0.015), (0.14, 0.015), (0.14, -0.015), (0.105, -0.015)], (0.30, y, 0), (0, 0, 1), 14), 'negro') for y in (-0.02, -0.29)]; O.pon(caja((0.15, -0.05, 0), (0.2, 0.05, 0.02)), 'negro')

# ---------- lever frame: a bed for twelve levers 0.22 apart, and one lever; the lever turns at y 0.12 about x, its sleeve is painted by the game
O.pieza('marco', 1.1); W = 1.5; O.pon(media((0, 0.12, 0), (2 * W, 0.24, 0.62)), 'negro', **E)
for i in range(13): x = -1.32 + 0.22 * i; x >= -1e-6 and O.pon(chapa([(-0.34, 0.24)] + [(0.40 * math.sin(t), 0.12 + 0.40 * math.cos(t)) for t in np.linspace(-0.85, 0.85, 9)] + [(0.34, 0.24)], 0.02, x if x > 0.01 else 0.005, 'x'), 'acero', **E)
O.pon(media((0, 0.05, 0.36), (2 * W + 0.1, 0.1, 0.12)), 'laton', **E); [O.pon(caja((x, 0.15, 0.314), (0.13, 0.08, 0.012)), 'laton', **E) for x in (0.11, 0.33, 0.55, 0.77, 0.99, 1.21)]
O.pieza('palanca', 1.3); O.pon(caja((0, 0.62, 0), (0.035, 1.0, 0.06), 0.006), 'acero'); O.pon(rev([(0.018, 0), (0.022, 0.03), (0.026, 0.12), (0.022, 0.24), (0.03, 0.27), (0.022, 0.30), (0, 0.31)], (0, 1.10, 0), (0, 1, 0), 10), 'acero'); O.pon(tubo([(0, 1.30, 0.03), (0, 1.26, 0.075), (0, 1.08, 0.08), (0, 1.0, 0.05), (0, 0.42, 0.05)], 0.009, 5), 'acero'); O.pon(caja((0, 0.40, 0.04), (0.05, 0.08, 0.05)), 'laton')

# ---------- cases, a trunk, a trolley, a crate, a hat stand, the rail that shuts the platforms
def maleta(n, w, h, d, m, y=0.0, k=1.0):
    O.pieza(n, k); O.pon(caja((0, h / 2, 0), (w, h, d), 0.018), m); O.pon(caja((0, h / 2, 0), (w + 0.008, h + 0.008, 0.014)), 'correa'); [O.pon(caja((x, h / 2, 0), (0.035, h + 0.014, d + 0.014)), 'correa') for x in (-w * 0.28, w * 0.28)]; [O.pon(caja((x, h - 0.05, d / 2 + 0.008), (0.05, 0.05, 0.012)), 'laton') for x in (-w * 0.28, w * 0.28)]; O.pon(tubo([(-0.09, h, 0), (-0.075, h + 0.045, 0), (0.075, h + 0.045, 0), (0.09, h, 0)], 0.012, 5), 'correa'); [O.pon(caja((x, y, z), (0.05, 0.05, 0.05), 0.008), 'laton') for x in (-w / 2 + 0.018, w / 2 - 0.018) for y in (0.02, h - 0.02) for z in (-d / 2 + 0.018, d / 2 - 0.018)]
maleta('maleta', 0.66, 0.42, 0.20, 'cuero'); maleta('maletin', 0.46, 0.32, 0.16, 'carton'); maleta('maletag', 0.80, 0.50, 0.26, 'cuerog')
O.pieza('bolsa', 1.0)       # a carpet bag
def bl(u, v): t = 2 * PI * u; k = [1.0, 1.06, 1.08, 1.0, 0.82, 0.55, 0.3][int(round(v * 6))]; y = [0.0, 0.05, 0.14, 0.24, 0.32, 0.37, 0.385][int(round(v * 6))]; return (0.27 * (1.0 if v < 0.7 else 0.96) * math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t)), y, -0.13 * k * math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t)))
O.pon(hoja(bl, 20, 6), 'tapiz'); O.pon(caja((0, 0.392, 0), (0.50, 0.025, 0.05)), 'laton'); [O.pon(tubo([(-0.10, 0.38, z), (-0.08, 0.50, z * 0.6), (0.08, 0.50, z * 0.6), (0.10, 0.38, z)], 0.011, 5), 'correa') for z in (0.03, -0.03)]
O.pieza('baul', 1.0); L = 0.92; O.pon(caja((0, 0.24, 0), (L, 0.48, 0.52)), 'cuerog'); tp = [(0.26 * math.cos(t), 0.48 + 0.17 * math.sin(t)) for t in np.linspace(0, PI, 9)]; O.pon(chapa(tp, L, 0, 'x'), 'cuerog'); [O.pon(caja((x, 0.24, 0), (0.05, 0.49, 0.54)), 'listony') for x in (-0.44, -0.15, 0.15, 0.44)]; [O.pon(chapa([(1.05 * z, 0.48 + 1.07 * (y - 0.48)) for z, y in tp], 0.05, x, 'x'), 'listony') for x in (-0.44, -0.15, 0.15, 0.44)]; [O.pon(caja((0, y, 0), (L + 0.02, 0.035, 0.55)), 'negro') for y in (0.02, 0.47)]; O.pon(caja((0, 0.44, 0.275), (0.10, 0.13, 0.02)), 'laton'); [O.pon(tubo([(s * 0.47, 0.30, -0.08), (s * 0.50, 0.25, -0.06), (s * 0.50, 0.25, 0.06), (s * 0.47, 0.30, 0.08)], 0.012, 5), 'correa') for s in (-1, 1)]
O.pieza('carretilla', 0.9); O.pon(caja((0, 0.42, 0), (0.95, 0.06, 1.7)), 'listony', **{}); [O.pon(caja((x, 0.36, 0), (0.06, 0.08, 1.7)), 'negro') for x in (-0.38, 0.38)]; [O.pon(mueve(rev([(0.17, -0.03), (0.20, -0.03), (0.20, 0.03), (0.17, 0.03), (0.17, -0.03)], (0, 0, 0), (1, 0, 0), 16), (x, 0.20, z)), 'negro') for x in (-0.42, 0.42) for z in (-0.55, 0.55)]
for x in (-0.42, 0.42):
    for z in (-0.55, 0.55): O.pon(rev([(0.0, -0.035), (0.05, -0.035), (0.05, 0.035), (0, 0.035)], (x, 0.2, z), (1, 0, 0), 8), 'negro'); [O.pon(mueve(caja((0, 0, 0), (0.02, 0.36, 0.03)), (x, 0.2, z), rx=t), 'negro') for t in (0, PI / 3, 2 * PI / 3)]
O.pon(tubo([(-0.4, 0.42, -0.84), (-0.4, 1.0, -0.98), (0.4, 1.0, -0.98), (0.4, 0.42, -0.84)], 0.022, 6), 'negro'); O.pon(caja((0, 0.72, -0.92), (0.8, 0.05, 0.03)), 'negro')
O.pieza('cajon', 1.0); w, h, d = 1.15, 0.82, 0.80; O.pon(caja((0, h / 2, 0), (w - 0.05, h, d - 0.05)), 'pinox')
for s in (-1, 1): [O.pon(caja((x, h / 2, s * (d / 2 - 0.012)), (0.11, h + 0.005, 0.028)), 'pinoy') for x in (-w / 2 + 0.055, w / 2 - 0.055)]; [O.pon(caja((0, y, s * (d / 2 - 0.012)), (w - 0.22, 0.10, 0.026)), 'pinox') for y in (0.055, h - 0.055)]; [O.pon(caja((s * (w / 2 - 0.012), h / 2, z), (0.028, h + 0.005, 0.10)), 'pinoy') for z in (-d / 2 + 0.05, d / 2 - 0.05)]; [O.pon(caja((s * (w / 2 + 0.003), h / 2, z), (0.006, h + 0.02, 0.05)), 'negro') for z in (-0.2, 0.2)]
[O.pon(caja((0, h + 0.006, z), (w + 0.01, 0.02, 0.05)), 'negro') for z in (-0.2, 0.2)]; [O.pon(rev([(0.011, 0), (0.007, 0.006), (0, 0.007)], (x, y, s * (d / 2 + 0.002)), (0, 0, s), 6), 'negro', fino=True) for s in (-1, 1) for x in (-w / 2 + 0.03, -w / 2 + 0.08, w / 2 - 0.08, w / 2 - 0.03) for y in (0.05, 0.25, 0.57, 0.77)]
O.pieza('percha', 0.9); O.pon(rev([(0.03, 0), (0.045, 0.1), (0.028, 0.16), (0.026, 0.9), (0.04, 0.94), (0.026, 1.0), (0.024, 1.62), (0.045, 1.68), (0.03, 1.74), (0.05, 1.80), (0, 1.86)], (0, 0.12, 0), (0, 1, 0), 10), 'listony')
for i in range(4): t = i * PI / 2 + 0.4; c, s = math.cos(t), math.sin(t); O.pon(tubo([(0.02 * c, 0.24, 0.02 * s), (0.16 * c, 0.20, 0.16 * s), (0.30 * c, 0.02, 0.30 * s)], 0.018, 6), 'listony')
for i in range(6): t = i * PI / 3; c, s = math.cos(t), math.sin(t); O.pon(tubo([(0.02 * c, 1.72, 0.02 * s), (0.14 * c, 1.66, 0.14 * s), (0.22 * c, 1.74, 0.22 * s), (0.22 * c, 1.86, 0.22 * s), (0.17 * c, 1.90, 0.17 * s)], 0.014, 6), 'listony')
O.pieza('reja', 0.9); O.pon(media((0, 1.12, 0), (2.0, 0.05, 0.05)), 'hierro', **E); O.pon(media((0, 0.12, 0), (2.0, 0.04, 0.04)), 'hierro', **E); [O.pon(cil((x, 0.12, 0), (x, 1.12, 0), 0.011, n=5, tapa=False), 'hierro', **E) for x in (0.1, 0.3, 0.5, 0.7, 0.9)]; [voluta(x, 0.98, 0.09, 1.2, 1.2, 1, 0.018, 0.016, 0, **E) for x in (0.2, 0.6)]; O.pon(rev([(0.06, 0), (0.06, 0.05), (0.035, 0.08), (0.03, 1.06), (0.05, 1.1), (0.05, 1.16), (0.03, 1.19), (0.05, 1.25), (0, 1.32)], (1.0, 0, 0), (0, 1, 0), 8), 'hierro', **E); O.pon(media((0, 0.62, 0), (0.7, 0.3, 0.012)), 'blanco', **E)
O.monta()
if VER:
    x = 0
    for o in O.lo.values(): o.hide_render = True
    for n in O.lo:
        w = max(abs(v[0]) for v in O.lo[n].bound_box); x += w * (2 if n in O.hi and bpy.data.objects.get(n + '_es') else 1) * 0.5 + 0.5
        for o in (O.hi[n], bpy.data.objects.get(n + '_es')):
            if o: o.location.x = x; o.location.y = 1.8 if n == 'reloj' else 1.2 if n in ('aplique', 'brazo') else 0
        x += w + 0.35
    vista(f'{OUT}/v_cosas1.png', (6.5, 2.2, 11), (6.5, 1.8, 0), 62, 1500, 760); vista(f'{OUT}/v_cosas2.png', (x - 7.5, 1.8, 9), (x - 7.5, 0.9, 0), 78, 1500, 700)
else: O.separa(6); O.desdobla(); O.ligera(f'{OUT}/cosas.json'); O.cuece(OUT, N, cage=0.012, lejos=0.035)
