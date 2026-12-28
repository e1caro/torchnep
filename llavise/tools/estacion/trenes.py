# The trains of Plaza de Armas: an 0-6-0 of the MZA of the eighteen-seventies with its tender, a coach with side doors and a van.
#   blender -b --factory-startup -P trenes.py -- outDir maquina|coches [bake=4096] [vista]
# Front at -z, y 0 on top of the rail, gauge 1.67. What is mirrored at x = 0 shares its place in the sheet.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forja import *
a = sys.argv[sys.argv.index('--') + 1:]; OUT, QUE = a[0], a[1]; N = int(a[2]) if len(a) > 2 else 4096; VER = len(a) > 3; os.makedirs(OUT, exist_ok=True); sc = limpia(); O = Obra()
VERDE, NEGRO, ROJO, LATON, COBRE, ACERO = (34, 98, 54), (31, 31, 33), (142, 26, 20), (205, 158, 84), (198, 112, 70), (150, 149, 146)
def paleta(negra=False):
    k = dict(grime=0.75)
    mat('verde', (40, 40, 43) if negra else VERDE, 0.32, 0, (26, 26, 29) if negra else (24, 76, 42), wear=0.7, wearcol=(58, 52, 46), wearmetal=0.5, streak=0.35, bev=0.008, bump=0.0006, bscale=9, **k)
    mat('negro', NEGRO, 0.52, 0.1, (22, 21, 21), wear=0.5, wearcol=(96, 88, 80), streak=0.15, dust=0.25, bump=0.0006, **k)
    mat('humo', (27, 26, 26), 0.62, 0.1, (46, 40, 35), wear=0.4, wearcol=(110, 74, 52), streak=0.45, bump=0.0012, bscale=30, **k)
    mat('rojo', (34, 32, 33) if negra else ROJO, 0.4, 0, (24, 23, 24) if negra else (104, 18, 15), wear=0.8, wearcol=(66, 56, 50), wearmetal=0.5, bump=0.0004, **k)
    mat('laton', (112, 96, 70) if negra else LATON, 0.27, 1.0, (70, 60, 46) if negra else (160, 112, 54), grime=0.6, bev=0.004); mat('cobre', (92, 70, 58) if negra else COBRE, 0.3, 1.0, (60, 48, 42) if negra else (148, 74, 46), grime=0.6, streak=0.25, bev=0.005)
    mat('acero', ACERO, 0.33, 1.0, (104, 101, 97), grime=0.7, bev=0.005); mat('carbon', (17, 17, 19), 0.42, 0.0, (30, 29, 30), grime=0.4, bump=0.006, bscale=22, bev=0.01)
def media(c, s): g = caja((s[0] / 4, c[1], c[2]), (s[0] / 2, s[1], s[2])); return g[0], g[1][1:]       # half of a box that crosses x 0
def aro(prof, p, d, n=16): return rev(prof, p, d, n, *((-PI / 2, PI / 2) if abs(d[2]) > 0.5 else (PI, 2 * PI)))        # half of a turned shape on the plane x 0
def remaches(P, d, r=0.012, m='verde', esp=True):
    vs, fs, o = [], [], 0
    for p in P: g = rev([(r, 0), (r * 0.75, r * 0.6), (0, r * 0.85)], p, d, 8); vs.append(g[0]); fs += [[i + o for i in q] for q in g[1]]; o += len(g[0])
    O.pon((np.concatenate(vs), fs), m, fino=True, espejo=esp)
fila = lambda p0, p1, paso: [np.array(p0, float) + (np.array(p1, float) - np.array(p0, float)) * t for t in np.linspace(0, 1, max(2, int(round(np.linalg.norm(np.array(p1, float) - np.array(p0, float)) / paso)) + 1))]
E = dict(espejo=True)

def rueda(r, n, ancho=0.13, manivela=None, contra=False):     # a wheel on the axis x, its outer face at +x
    h = ancho / 2; k = 32 if r > 0.6 else 24; O.pon(rev([(r * 0.86, -h * 0.7), (r + 0.028, -h), (r + 0.028, -h + 0.03), (r, -h + 0.045), (r - 0.004, h), (r - 0.05, h + 0.004), (r - 0.055, h - 0.01), (r * 0.86, h - 0.02), (r * 0.86, -h * 0.7)], (0, 0, 0), (1, 0, 0), k), 'acero')
    O.pon(rev([(r * 0.865, -h * 0.72), (r * 0.865, h - 0.018), (r * 0.80, h - 0.022), (r * 0.795, -h * 0.72)], (0, 0, 0), (1, 0, 0), k), 'verde')
    O.pon(rev([(r * 0.16, -h * 0.8), (r * 0.2, -h * 0.4), (r * 0.2, h + 0.01), (r * 0.17, h + 0.03), (r * 0.09, h + 0.032), (r * 0.085, h + 0.05), (0, h + 0.052)], (0, 0, 0), (1, 0, 0), 14), 'rojo')
    for i in range(n):
        t = 2 * PI * (i + 0.5) / n; R0, R1, w0, w1, d0, d1 = r * 0.15, r * 0.82, r * 0.058, r * 0.038, h * 0.62, h * 0.42; e, f = V(0, math.cos(t), math.sin(t)), V(0, -math.sin(t), math.cos(t)); vs = [e * R + f * (s * w) + V(q * d, 0, 0) for R, w, d in ((R0, w0, d0), (R1, w1, d1)) for q, s in ((1, 0.55), (0.2, 1), (-1, 0.5), (-1, -0.5), (0.2, -1), (1, -0.55))]; O.pon((np.array(vs), [[j, j + 6, (j + 1) % 6 + 6, (j + 1) % 6] for j in range(6)]), 'verde')
    if manivela: O.pon(rev([(0.12, 0), (0.12, h + 0.02), (0.09, h + 0.03)], (0, manivela, 0), (1, 0, 0), 12), 'rojo'); O.pon(rev([(0.052, 0), (0.052, h + 0.2), (0, h + 0.2)], (0, manivela, 0), (1, 0, 0), 10), 'acero')
    if contra: q = arco((0, 0), r * 0.84, -PI / 2 - 0.62, -PI / 2 + 0.62, 8); O.pon(chapa([(b, a) for b, a in q], h * 1.5, 0.0, 'x'), 'rojo')

def maquina():
    O.pieza('loco', 1.0); yb, r = 2.30, 0.70
    # boiler: barrel in green with brass bands, firebox a little wider
    O.pon(aro([(r, 0), (r, 4.0)], (0, yb, 1.25), (0, 0, -1), 14), 'verde', **E); O.pon(aro([(r - 0.05, 0), (r + 0.07, 0), (r + 0.07, 1.34), (r - 0.05, 1.34)], (0, yb, 2.55), (0, 0, -1), 14), 'verde', **E); g = caja((0.46, 1.55, 1.9), (0.92, 1.1, 1.3)); O.pon((g[0], g[1][1:]), 'negro', **E)
    for z in (1.20, 0.35, -0.5, -1.35, -2.2, -2.72): O.pon(aro([(r, 0), (r + 0.012, 0.004), (r + 0.012, 0.056), (r, 0.06)], (0, yb, z), (0, 0, -1), 14), 'laton', **E)
    for z in (2.5, 1.32): O.pon(aro([(r + 0.07, 0), (r + 0.082, 0.004), (r + 0.082, 0.05), (r + 0.07, 0.054)], (0, yb, z), (0, 0, -1), 14), 'laton', fino=True, **E)
    # smokebox and its door
    R = 0.755; O.pon(aro([(r, 0), (R, 0), (R, 1.0), (R - 0.04, 1.035), (R - 0.11, 1.035)], (0, yb, -2.75), (0, 0, -1), 14), 'humo', **E); O.pon(aro([(R - 0.11, 1.03), (R - 0.115, 1.0), (R - 0.135, 1.0), (R - 0.14, 1.07), (R - 0.16, 1.095), (0.42, 1.18), (0.2, 1.235), (0, 1.245)], (0, yb, -2.75), (0, 0, -1), 14), 'humo', **E)
    puerta = lambda q: float(np.interp(q, [0, 0.2, 0.42, 0.595, 0.615], [1.245, 1.235, 1.18, 1.095, 1.07]))
    for y in (0.24, -0.24): O.pon(hoja(lambda u, v, y=y: ((1 - u) * 0.66, yb + y + (v - 0.5) * 0.075, -2.75 - puerta(math.hypot((1 - u) * 0.66, y)) - 0.018), 8, 1), 'acero', fino=True, **E); O.pon(tubo([(0.665, yb + y - 0.06, -3.84), (0.665, yb + y + 0.06, -3.84)], 0.022, 6), 'acero', fino=True, **E)
    O.pon(aro([(0.05, 0), (0.05, 0.06), (0.03, 0.07), (0.03, 0.13), (0, 0.135)], (0, yb, -3.98), (0, 0, -1), 6), 'acero', **E); w = [(0.15 * math.cos(t), yb + 0.15 * math.sin(t), -4.08) for t in np.linspace(-PI / 2, PI / 2, 8)]; O.pon(tubo(w, 0.014, 5), 'acero', **E); O.pon(tubo([(0, yb, -4.08), (0.15, yb, -4.08)], 0.011, 5), 'acero', **E)
    remaches([(math.cos(t) * R, yb + math.sin(t) * R, z) for t in np.linspace(-1.5, 1.5, 34) for z in (-2.80, -3.70)], (1, 0.2, 0), 0.013, 'humo') if False else [remaches([(math.cos(t) * R, yb + math.sin(t) * R, z) for z in (-2.80, -3.70)], (math.cos(t), math.sin(t), 0), 0.013, 'humo') for t in np.linspace(-1.5, 1.5, 34)]; remaches([(math.cos(t) * (R - 0.055), yb + math.sin(t) * (R - 0.055), -3.78) for t in np.linspace(-1.5, 1.5, 32)], (0, 0, -1), 0.012, 'humo')
    O.pon(media((0, 1.52, -3.25), (1.0, 0.5, 0.96)), 'humo', **E)                                                                   # saddle
    # chimney, tall, with its copper cap; dome; sandbox; valves
    O.pon(aro([(0.34, -0.12), (0.30, -0.03), (0.235, 0.05), (0.205, 0.16), (0.20, 0.3), (0.225, 0.98)], (0, 3.05, -3.25), (0, 1, 0), 12), 'negro', **E); O.pon(aro([(0.225, 0.98), (0.265, 1.0), (0.27, 1.03), (0.25, 1.06), (0.30, 1.2), (0.345, 1.26), (0.35, 1.29), (0.325, 1.31), (0.24, 1.29), (0.22, 0.9)], (0, 3.05, -3.25), (0, 1, 0), 12), 'cobre', **E); O.pon(aro([(0.36, -0.13), (0.355, -0.1), (0.31, -0.02)], (0, 3.05, -3.25), (0, 1, 0), 12), 'cobre', **E)
    O.pon(aro([(0.44, -0.12), (0.40, -0.03), (0.345, 0.06), (0.335, 0.12), (0.335, 0.52), (0.31, 0.64), (0.24, 0.74), (0.13, 0.80), (0.05, 0.82), (0.05, 0.86), (0, 0.87)], (0, 2.98, -0.92), (0, 1, 0), 12), 'verde', **E); O.pon(aro([(0.336, 0.1), (0.36, 0.115), (0.36, 0.15), (0.336, 0.165)], (0, 2.98, -0.92), (0, 1, 0), 12), 'laton', **E); O.pon(aro([(0.336, 0.5), (0.35, 0.51), (0.35, 0.54), (0.33, 0.55)], (0, 2.98, -0.92), (0, 1, 0), 12), 'laton', fino=True, **E)
    O.pon(media((0, 3.15, -2.05), (0.62, 0.5, 0.52)), 'verde', **E); O.pon(media((0, 3.42, -2.05), (0.70, 0.05, 0.60)), 'verde', **E); O.pon(media((0, 3.47, -2.05), (0.34, 0.05, 0.30)), 'laton', **E); O.pon(tubo([(0.24, 3.0, -2.05), (0.6, 2.8, -2.05), (0.80, 2.4, -2.05), (0.84, 1.6, -2.0), (0.86, 1.34, -1.95)], 0.022, 5, False), 'negro', **E)
    O.pon(aro([(0.15, -0.06), (0.14, 0.05), (0.09, 0.08), (0.075, 0.12), (0.075, 0.3), (0.095, 0.32), (0.095, 0.35), (0.04, 0.37), (0.04, 0.42), (0, 0.42)], (0, 3.07, 1.75), (0, 1, 0), 10), 'laton', **E); O.pon(rev([(0.03, 0), (0.03, 0.1), (0.045, 0.11), (0.045, 0.2), (0.02, 0.23), (0, 0.23)], (0.3, 3.0, 2.3), (0, 1, 0), 8), 'laton', **E)
    # rails, pipes, clacks
    O.pon(tubo([(0.86, 2.62, z) for z in (-3.7, -2.0, 0, 2.5)], 0.018, 5), 'acero', **E); [O.pon(tubo([(0.62, 2.60, z), (0.86, 2.62, z)], 0.02, 5), 'laton', **E) for z in (-3.6, -2.4, -1.1, 0.2, 1.4)]
    O.pon(tubo([(0.66, 2.1, -1.6), (0.80, 2.02, -1.6), (0.84, 1.8, -1.5), (0.84, 1.5, -0.6), (0.84, 1.42, 1.0), (0.98, 1.36, 2.4)], 0.028, 6), 'cobre', **E); O.pon(rev([(0.07, 0), (0.07, 0.05), (0.045, 0.06), (0.045, 0.16), (0.06, 0.17), (0.06, 0.2), (0, 0.21)], (0.68, 2.02, -1.6), (0.9, 0.45, 0), 8), 'laton', **E)
    # frames, running board with its red edge, splashers that follow the wheels
    ZE = (-2.55, -0.75, 1.35); O.pon(chapa([(-4.5, 0.62), (-4.5, 1.28), (4.1, 1.28), (4.1, 0.72), (2.4, 0.72), (2.1, 0.5), (0.7, 0.5), (0.5, 0.62), (0.0, 0.62), (-0.2, 0.5), (-1.3, 0.5), (-1.5, 0.62), (-1.8, 0.62), (-2.0, 0.5), (-3.1, 0.5), (-3.3, 0.62)], 0.035, 0.66, 'x'), 'rojo', d=0.6, **E)
    O.pon(caja((1.0, 1.31, -0.97), (0.72, 0.03, 7.1)), 'negro', **E); q = [(-4.5, 1.33)]; ol = lambda z: 1.235
    b = [(-4.5, 1.20)]
    for zc in (-3.55,) + ZE: pass
    borde = [(-4.5, 1.335), (2.55, 1.335), (2.55, 1.18)]; zs = np.linspace(2.55, -4.5, 42)
    for z in zs[1:]: d = min(abs(z - c) for c in ZE); borde.append((z, 1.18 + 0.095 * max(0, math.cos(min(d / 0.72, 1) * PI / 2)) ** 0.8))
    O.pon(chapa(borde, 0.022, 1.365, 'x'), 'rojo', **E); [O.pon(tubo([(1.378, y, z) for z, y in borde[2:]], 0.007, 4, False), 'laton', fino=True, **E) for _ in (0,)]
    for z in ZE:
        A = arco((z, 0.70), 0.80, 0.86, PI - 0.86, 10); n = len(A); vs = [(x, y, zz) for x in (0.70, 1.0) for zz, y in A]; O.pon((np.array(vs), [[i, i + 1, i + n + 1, i + n] for i in range(n - 1)]), 'verde', **E); O.pon(chapa(A, 0.012, 1.0, 'x'), 'verde', **E); O.pon(tubo([(1.008, y, zz) for zz, y in A], 0.012, 4), 'laton', fino=True, **E)
    # front beam, buffers, coupling, guard irons, steps
    O.pon(media((0, 0.98, -4.55), (2.62, 0.50, 0.09)), 'rojo', **E); remaches(fila((0.08, 1.18, -4.595), (1.26, 1.18, -4.595), 0.12) + fila((0.08, 0.78, -4.595), (1.26, 0.78, -4.595), 0.12), (0, 0, -1), 0.014, 'rojo'); O.pon(rev([(0.19, 0), (0.19, 0.03), (0.12, 0.06), (0.105, 0.34), (0.075, 0.35), (0.07, 0.5), (0.20, 0.51), (0.215, 0.53), (0.205, 0.555), (0, 0.575)], (0.88, 1.0, -4.59), (0, 0, -1), 14), 'negro', **E)
    O.pon(tubo([(0, 1.0, -4.6), (0, 1.0, -4.78), (0, 0.93, -4.83), (0, 0.86, -4.78), (0, 0.6, -4.72), (0.04, 0.52, -4.72)], 0.024, 6), 'negro', **E); O.pon(chapa([(-4.45, 0.75), (-4.3, 0.75), (-4.22, 0.4), (-4.28, 0.12), (-4.36, 0.12), (-4.40, 0.4)], 0.025, 0.86, 'x'), 'rojo', **E); O.pon(media((0, 1.31, -4.3), (2.62, 0.03, 0.42)), 'negro', **E)
    # cylinder, slide bars and their bracket
    O.pon(rev([(0, 0), (0.24, 0), (0.27, 0.03), (0.27, 0.1), (0.25, 0.11), (0.25, 0.72), (0.27, 0.73), (0.27, 0.80), (0.2, 0.84), (0.06, 0.85), (0, 0.86)], (1.12, 0.72, -3.30), (0, 0, -1), 18), 'negro', **E); O.pon(caja((0.98, 1.08, -3.7), (0.5, 0.4, 0.62)), 'negro', **E); O.pon(rev([(0.253, 0), (0.253, 0.05)], (1.12, 0.72, -3.44), (0, 0, -1), 18), 'laton', fino=True, **E); O.pon(rev([(0.253, 0), (0.253, 0.05)], (1.12, 0.72, -3.95), (0, 0, -1), 18), 'laton', fino=True, **E)
    remaches([(1.12 + 0.21 * math.cos(t), 0.72 + 0.21 * math.sin(t), -4.13) for t in np.linspace(0, 2 * PI, 10, False)], (0, 0, -1), 0.02, 'acero'); [O.pon(caja((1.12, y, -2.68), (0.09, 0.05, 1.26)), 'acero', **E) for y in (0.90, 0.54)]; O.pon(chapa([(-2.09, 0.46), (-2.09, 1.3), (-2.02, 1.3), (-2.02, 0.46)], 0.5, 0.95, 'x'), 'rojo', **E)
    # cab: sides with their cut, spectacles with round windows, roof, backhead
    lado = [(2.55, 1.32), (2.55, 3.36), (4.2, 3.36), (4.2, 3.22), (3.95, 3.18), (3.72, 3.02), (3.62, 2.78), (3.62, 2.42), (3.72, 2.22), (3.95, 2.12), (4.15, 2.1), (4.15, 1.32)]; O.pon(chapa(lado, 0.03, 1.345, 'x', [[(2.80, 2.5), (2.80, 3.1), (3.35, 3.1), (3.35, 2.5)]]), 'verde', **E); O.pon(tubo([(1.365, y, z) for z, y in lado[3:11]], 0.016, 5), 'laton', **E)
    fr = [(0.0, 3.1), (0.0, 3.62), (0.6, 3.56), (1.0, 3.47), (1.33, 3.36), (1.33, 1.32), (0.78, 1.32), (0.78, 2.3)] + arco((0, 2.3), 0.78, 0, PI / 2, 8)[1:-1]; O.pon(chapa(fr, 0.03, 2.55, 'z', [arco((0.90, 2.92), 0.215, 0, 2 * PI, 14)[:-1]]), 'verde', **E); O.pon(rev([(0.215, 0), (0.25, 0.0), (0.25, 0.03), (0.21, 0.035)], (0.90, 2.92, 2.535), (0, 0, -1), 14), 'laton', **E)
    O.pon(hoja(lambda u, v: (1.5 * u, 3.68 - 0.34 * u ** 2.2, 2.32 + 2.2 * v), 6, 1), 'negro', **E); O.pon((lambda g: (g[0], [f[::-1] for f in g[1]]))(hoja(lambda u, v: (1.5 * u, 3.645 - 0.34 * u ** 2.2, 2.32 + 2.2 * v), 6, 1)), 'negro', **E); [O.pon(tubo([(1.5 * u, 3.66 - 0.34 * u ** 2.2, z) for u in np.linspace(0, 1, 7)], 0.028, 4), 'negro', **E) for z in (2.32, 4.52)]; O.pon(tubo([(1.5, 3.33, 2.32), (1.5, 3.33, 4.52)], 0.03, 4), 'negro', **E); [O.pon(tubo([(1.5 * u, 3.685 - 0.34 * u ** 2.2, z) for u in np.linspace(0, 1, 9)], 0.016, 5), 'negro', fino=True, **E) for z in (2.9, 3.4, 3.9)]
    O.pon(aro([(0.77, 0), (0.77, 0.05), (0.70, 0.09), (0, 0.10)], (0, yb, 2.60), (0, 0, 1), 12), 'negro', espejo=True) if False else O.pon(mueve(aro([(0.77, 0), (0.77, 0.05), (0.70, 0.09), (0, 0.10)], (0, 0, 0), (0, 0, -1), 12), (0, yb, 2.60), rx=0), 'negro', fino=True, **E); gb = rev([(0.77, 0), (0.77, 0.05), (0.70, 0.09), (0, 0.10)], (0, yb, 2.57), (0, 0, 1), 12, PI / 2, 3 * PI / 2); O.pon(gb, 'negro', **E)
    O.pon(media((0, 1.7, 2.72), (0.52, 0.42, 0.06)), 'negro', **E); O.pon(rev([(0.09, 0), (0.09, 0.05), (0.075, 0.055), (0, 0.055)], (0.26, 2.72, 2.66), (0, 0, 1), 12), 'laton', **E); O.pon(tubo([(0.0, 2.5, 2.8), (0.34, 2.36, 2.82)], 0.018, 5), 'acero', **E); O.pon(tubo([(0.42, 2.0, 2.7), (0.42, 2.45, 2.7)], 0.02, 5), 'laton', **E); O.pon(tubo([(0.56, 1.5, 2.7), (0.58, 2.2, 2.68), (0.5, 2.8, 2.66)], 0.02, 5), 'cobre', **E); O.pon(media((0, 1.29, 3.4), (2.66, 0.05, 1.6)), 'negro', **E)
    O.pon(media((0, 1.0, 4.16), (2.6, 0.42, 0.08)), 'rojo', **E); [O.pon(caja((1.22, y, 3.9), (0.3, 0.03, 0.34)), 'negro', **E) for y in (0.95, 0.55)]; O.pon(caja((1.14, 0.85, 3.9), (0.02, 0.75, 0.26)), 'negro', **E); O.pon(tubo([(1.4, 1.4, 4.17), (1.4, 2.6, 4.17)], 0.017, 5), 'acero', **E); remaches(fila((1.362, 1.42, 2.62), (1.362, 3.28, 2.62), 0.11) + fila((1.362, 1.40, 2.7), (1.362, 1.40, 4.08), 0.11), (1, 0, 0), 0.011)
    # lamps, one over the beam and one at each side (the glass and its light are the game's)
    def lampara(x, **k): O.pon(caja((x, 1.465, -4.36), (0.2, 0.26, 0.2)) if x else media((0, 1.465, -4.36), (0.2, 0.26, 0.2)), 'negro', **k); f = (lambda *q: aro(*q, n=10)) if not x else (lambda p, c, d: rev(p, c, d, 12)); O.pon(f([(0.085, 0), (0.085, 0.05), (0.07, 0.05), (0.068, 0.02)], (x, 1.465, -4.46), (0, 0, -1)), 'laton', **k); O.pon(f([(0.1, 0), (0.06, 0.05), (0.045, 0.06), (0.045, 0.1), (0.06, 0.11), (0, 0.13)], (x, 1.595, -4.36), (0, 1, 0)), 'negro', **k)
    lampara(0.92, **E); lampara(0.0, **E)
    # ---------- tender
    O.pieza('tender', 0.92); z0, z1 = 4.62, 9.3; pl = [(z0, 1.32), (z0, 2.55), (z1, 2.55), (z1, 1.32)]; O.pon(chapa(pl, 0.03, 1.33, 'x'), 'verde', **E); [O.pon(media((0, 1.93, z), (2.66, 1.24, 0.03)), 'verde', **E) for z in (z1, z0 + 0.9)]; O.pon(hoja(lambda u, v: (1.345 + 0.11 * v ** 2, 2.55 + 0.16 * v, z0 + 0.0 + (z1 - z0) * (1 - u)), 1, 3), 'verde', **E); O.pon((lambda g: (g[0], [f[::-1] for f in g[1]]))(hoja(lambda u, v: (1.33 + 0.11 * v ** 2, 2.55 + 0.16 * v, z0 + (z1 - z0) * (1 - u)), 1, 3)), 'negro', **E); O.pon(tubo([(1.455, 2.71, z0), (1.455, 2.71, z1)], 0.02, 5), 'laton', **E)
    rn = np.random.RandomState(4); H = rn.rand(14, 9)
    def cb(u, v): i, j = u * 7, v * 12; a, b = int(min(i, 6.999)), int(min(j, 11.999)); f, g = i - a, j - b; q = (H[b, a] * (1 - f) + H[b, a + 1] * f) * (1 - g) + (H[b + 1, a] * (1 - f) + H[b + 1, a + 1] * f) * g; return (1.33 * u, 2.2 + 0.62 * (1 - u ** 2.4) * math.sin(PI * min(1, 0.18 + 0.82 * v)) ** 0.6 + 0.16 * (q - 0.5), z0 + 0.92 + (z1 - z0 - 1.7) * v)
    O.pon((lambda g: (g[0], [f[::-1] for f in g[1]]))(hoja(cb, 7, 12)), 'carbon', **E); O.pon(media((0, 2.3, z1 - 0.45), (2.64, 0.04, 0.9)), 'negro', **E); O.pon(aro([(0.26, 0), (0.26, 0.16), (0.2, 0.2), (0, 0.21)], (0, 2.32, z1 - 0.42), (0, 1, 0), 10), 'negro', **E)
    for k in range(60): p = cb(rn.rand() * 0.95, rn.rand()); O.pon(mueve(caja((0, 0, 0), rn.uniform(0.05, 0.13, 3)), (max(p[0], 0.05), p[1] + 0.02, p[2]), *(rn.rand(3) * 3)), 'carbon', fino=True, **E)
    O.pon(media((0, 1.28, (z0 + z1) / 2), (2.76, 0.07, z1 - z0)), 'negro', d=0.3, **E); O.pon(chapa([(z0, 0.75), (z0, 1.25), (z1, 1.25), (z1, 0.75), (8.6, 0.72), (8.5, 0.45), (7.9, 0.45), (7.8, 0.75), (7.3, 0.75), (7.2, 0.45), (6.6, 0.45), (6.5, 0.75), (5.95, 0.75), (5.85, 0.45), (5.25, 0.45), (5.15, 0.75)], 0.03, 1.12, 'x'), 'rojo', **E)
    for z in (5.55, 6.9, 8.2): O.pon(caja((1.18, 0.55, z), (0.14, 0.24, 0.22)), 'negro', **E); O.pon(rev([(0.09, 0), (0.09, 0.03), (0, 0.05)], (1.25, 0.55, z), (1, 0, 0), 10), 'laton', **E); [O.pon(caja((1.2, 0.98 + 0.028 * i, z), (0.08, 0.024, 0.92 - 0.17 * i)), 'negro', **E) for i in range(4)]; O.pon(caja((1.2, 1.0, z), (0.1, 0.16, 0.09)), 'negro', **E)
    O.pon(media((0, 1.0, z1 + 0.05), (2.62, 0.46, 0.08)), 'rojo', **E); O.pon(rev([(0.17, 0), (0.12, 0.04), (0.105, 0.3), (0.075, 0.31), (0.07, 0.44), (0.20, 0.45), (0.21, 0.48), (0, 0.5)], (0.88, 1.0, z1 + 0.09), (0, 0, 1), 12), 'negro', **E); remaches(fila((1.347, 1.42, z0 + 0.06), (1.347, 1.42, z1 - 0.06), 0.13) + fila((1.347, 2.46, z0 + 0.06), (1.347, 2.46, z1 - 0.06), 0.13) + fila((1.347, 1.5, 6.95), (1.347, 2.4, 6.95), 0.13), (1, 0, 0), 0.012); [O.pon(tubo([(1.352, 1.52, z0 + 0.14 + d), (1.352, 1.52, 6.8), (1.352, 2.36, 6.8), (1.352, 2.36, z0 + 0.14 + d), (1.352, 1.52, z0 + 0.14 + d)], 0.006, 4), 'laton', fino=True, **E) for d in (0,)]; O.pon(tubo([(1.352, 1.52, 7.1), (1.352, 1.52, z1 - 0.14), (1.352, 2.36, z1 - 0.14), (1.352, 2.36, 7.1), (1.352, 1.52, 7.1)], 0.006, 4), 'laton', fino=True, **E)
    # ---------- what turns
    O.pieza('rueda', 1.35); rueda(0.70, 13, manivela=0.30, contra=True); O.pieza('ruedaV', 1.0); rueda(0.50, 9)
    O.pieza('acople', 1.3); q = [(-2.55 + 0.75, 0), (0, 0), (2.10, 0)]; up, dn = [], []
    for zc, _ in q: up += [(zc - 0.16, 0.042), (zc - 0.09, 0.085), (zc, 0.10), (zc + 0.09, 0.085), (zc + 0.16, 0.042)]
    O.pon(chapa(up + [(a, -b) for a, b in up[::-1]], 0.055, 0.0, 'x'), 'acero'); [O.pon(rev([(0.07, 0), (0.07, 0.05), (0.03, 0.06), (0, 0.06)], (0.02, 0, zc), (1, 0, 0), 10), 'laton') for zc, _ in q]; [O.pon(caja((0.03, 0, z), (0.012, 0.045, 1.35)), 'negro', fino=True) for z in (-0.9, 1.05)]
    O.pieza('biela', 1.3); L = 1.9; O.pon(chapa([(0.13, 0.0), (0.12, 0.1), (-0.12, 0.1), (-0.2, 0.05), (-L + 0.2, 0.035), (-L + 0.08, 0.07), (-L - 0.07, 0.06), (-L - 0.07, -0.06), (-L + 0.08, -0.07), (-L + 0.2, -0.035), (-0.2, -0.05), (-0.12, -0.1), (0.12, -0.1)], 0.06, 0, 'x'), 'acero'); O.pon(rev([(0.075, 0), (0.075, 0.03), (0.035, 0.045), (0, 0.045)], (0.03, 0, 0), (1, 0, 0), 10), 'laton')
    O.pieza('cruceta', 1.3); O.pon(caja((0, 0, 0), (0.12, 0.30, 0.26)), 'acero'); O.pon(cil((0, 0, -0.1), (0, 0, -1.0), 0.035, n=8), 'acero')

def paleta2(negra=False):
    mat('teca', (120, 58, 30), 0.30, 0, (84, 38, 20), grain=(9, 9, 0.35), grime=0.7, wear=0.35, wearcol=(170, 120, 78), wearmetal=0.0, streak=0.2, bev=0.005); mat('crema', (206, 188, 146), 0.45, 0, (176, 156, 116), grime=0.7, streak=0.35, wear=0.4, wearcol=(120, 84, 50), wearmetal=0.0); mat('lacre', (52, 50, 50) if negra else (118, 22, 24), 0.36, 0, (36, 35, 36) if negra else (84, 15, 18), planks=(2, 0.115), grime=0.7, streak=0.3, wear=0.5, wearcol=(140, 92, 60), wearmetal=0.0, bev=0.004)
    mat('techo', (96, 98, 96), 0.72, 0, (60, 60, 58), streak=0.3, grime=0.7, dust=0.4, bump=0.001, bscale=40); mat('negro', NEGRO, 0.5, 0.2, (22, 21, 21), wear=0.5, wearcol=(96, 88, 80), dust=0.2, grime=0.7); mat('laton', LATON, 0.27, 1.0, (160, 112, 54), grime=0.6, bev=0.004); mat('dentro', (134, 100, 66), 0.7, 0, (100, 72, 46), planks=(1, 0.14), grain=(6, 6, 0.5), grime=0.8, bev=0.003); mat('suelo', (112, 90, 66), 0.8, 0, (80, 62, 44), planks=(2, 0.16), grain=(0.4, 6, 6), grime=0.6, dust=0.3); mat('cuero', (92, 40, 28), 0.5, 0, (64, 26, 20), grime=0.5, bump=0.001); mat('saca', (168, 148, 112), 0.9, 0, (134, 114, 82), grime=0.6, bump=0.0016, bscale=120, bev=0.01)
def coches():
    def bastidor(L, ejes):       # underframe of a carriage: sole bar, axle boxes with springs, buffers, chain
        O.pon(caja((1.12, 1.03, 0), (0.09, 0.24, L)), 'negro', **E); O.pon(media((0, 1.03, L / 2 - 0.05), (2.5, 0.28, 0.1)), 'negro', **E); O.pon(media((0, 1.03, -L / 2 + 0.05), (2.5, 0.28, 0.1)), 'negro', **E); O.pon(media((0, 1.14, 0), (2.4, 0.04, L)), 'negro', d=0.2, **E)
        for z in ejes: O.pon(chapa([(z - 0.3, 0.95), (z + 0.3, 0.95), (z + 0.14, 0.36), (z - 0.14, 0.36)], 0.02, 1.12, 'x'), 'negro', **E); O.pon(caja((1.18, 0.52, z), (0.16, 0.24, 0.2)), 'negro', **E); [O.pon(caja((1.2, 0.76 + 0.028 * i, z), (0.08, 0.024, 1.2 - 0.2 * i)), 'negro', **E) for i in range(4)]
        for sg in (-1, 1): O.pon(rev([(0.15, 0), (0.11, 0.05), (0.1, 0.28), (0.07, 0.29), (0.065, 0.4), (0.19, 0.41), (0.2, 0.44), (0, 0.46)], (0.88, 1.03, sg * L / 2), (0, 0, sg), 12), 'negro', **E); O.pon(tubo([(0, 1.0, sg * L / 2), (0, 0.96, sg * (L / 2 + 0.2)), (0, 0.7, sg * (L / 2 + 0.24)), (0.02, 0.55, sg * (L / 2 + 0.2))], 0.02, 5), 'negro', **E)
    def techo(L, w, y0, y1, sal=0.12):
        p = [(w + sal, y0 - 0.02), (w + sal, y0 + 0.03)] + [((w + sal) * math.cos(t), y0 + 0.03 + (y1 - y0) * math.sin(t)) for t in np.linspace(0, PI / 2, 9)[1:]]; n = len(p); vs = [(x, y, z) for z in (-L / 2, L / 2) for x, y in p]; O.pon((np.array(vs), [[i, i + 1, i + n + 1, i + n][::-1] for i in range(n - 1)]), 'techo', d=0.6, **E); q = p[1:] + [(0, y0 - 0.1), (w + sal, y0 - 0.1)]
        for sg in (-1, 1): O.pon(chapa([(x, y) for x, y in p] + [(0, y0 - 0.02)], 0.03, sg * (L / 2 - 0.015), 'z'), 'negro', **E)
        O.pon((lambda g: (g[0], [f[::-1] for f in g[1]]))(hoja(lambda u, v: ((w + sal) * u, y0 - 0.02, -L / 2 + L * (1 - v)), 1, 1)), 'dentro', d=0.35, **E)
    # ---------- coach: four compartments, a door each side of every one
    O.pieza('coche', 1.0); L, w = 10.0, 1.42; bastidor(L, (-3.1, 3.1)); y0, yc, y1 = 1.16, 2.18, 3.28; vent = []
    for i in range(4):
        c = -3.66 + 2.44 * i; vent += [(c, 0.27, 2.3, 3.02), (c - 0.74, 0.25, 2.3, 3.02), (c + 0.74, 0.25, 2.3, 3.02)]
    def boca(c, h, a, b, k=6): return [(c - h, a)] + [(c + h, a), (c + h, b - 0.07)] + [(c + h - 0.07 + 0.07 * math.cos(t), b - 0.07 + 0.07 * math.sin(t)) for t in (PI / 4, PI / 2)] + [(c - h + 0.07 + 0.07 * math.cos(t), b - 0.07 + 0.07 * math.sin(t)) for t in (PI / 2, 3 * PI / 4)] + [(c - h, b - 0.07)]
    O.pon(chapa([(-L / 2, y0), (L / 2, y0), (L / 2, yc), (-L / 2, yc)], 0.04, w - 0.02, 'x'), 'teca', **E); O.pon(chapa([(-L / 2, yc), (L / 2, yc), (L / 2, y1), (-L / 2, y1)], 0.04, w - 0.02, 'x', [boca(*v) for v in vent]), 'teca', **E); [O.pon(tubo([(w + 0.002, b, a) for a, b in boca(*v) + boca(*v)[:1]], 0.014, 4), 'laton', fino=True, **E) for v in vent]
    [O.pon(media((0, (y0 + y1) / 2, sg * (L / 2 - 0.02)), (2 * w, y1 - y0, 0.04)), 'teca', d=0.6, **E) for sg in (-1, 1)]; ext = [(1.42 * math.cos(t), y1 + 0.36 * math.sin(t)) for t in np.linspace(0, PI / 2, 8)]; [O.pon(chapa(ext + [(0, y1 - 0.01), (1.42, y1 - 0.01)], 0.04, sg * (L / 2 - 0.02), 'z'), 'teca', **E) for sg in (-1, 1)]
    for y, h in ((yc, 0.06), (y0 + 0.03, 0.06), (y1 - 0.05, 0.05), (2.24, 0.02)): O.pon(caja((w + 0.008, y, 0), (0.022, h, L)), 'teca', **E)
    for i in range(4):
        c = -3.66 + 2.44 * i
        for s in (-0.42, 0.42): O.pon(caja((w + 0.006, 2.2, c + s), (0.018, 2.02, 0.035)), 'teca', fino=True, **E)
        for s in (-1.2, 1.2): O.pon(caja((w + 0.006, 2.2, c + s), (0.018, 2.02, 0.05)), 'teca', fino=True, **E)
        for a, b in ((-0.36, 0.36), (-1.13, -0.48), (0.48, 1.13)): [O.pon(caja((w + 0.004, y, c + (a + b) / 2), (0.014, 0.03, b - a)), 'teca', fino=True, **E) for y in (1.30, 2.08)]; [O.pon(caja((w + 0.004, 1.69, c + s), (0.014, 0.8, 0.03)), 'teca', fino=True, **E) for s in (a, b)]
        O.pon(tubo([(w + 0.0, 1.85, c + 0.34), (w + 0.06, 1.85, c + 0.34), (w + 0.06, 1.85, c + 0.22)], 0.014, 5), 'laton', **E); O.pon(tubo([(w, 1.75, c + 0.5), (w + 0.06, 1.78, c + 0.5), (w + 0.06, 2.4, c + 0.5), (w, 2.43, c + 0.5)], 0.014, 5), 'laton', **E); [O.pon(caja((w + 0.012, y, c - 0.41), (0.03, 0.1, 0.05)), 'laton', fino=True, **E) for y in (1.4, 2.6)]
        O.pon(aro([(0.12, 0), (0.12, 0.1), (0.07, 0.13), (0.07, 0.2), (0.13, 0.22), (0.1, 0.27), (0, 0.29)], (0, y1 + 0.36, c), (0, 1, 0), 8), 'negro', **E)
    O.pon(caja((1.5, 0.78, 0), (0.28, 0.035, L - 0.6)), 'suelo', **E); O.pon(caja((1.52, 0.44, 0), (0.24, 0.035, L - 0.6)), 'suelo', **E); [O.pon(caja((1.36, 0.72, z), (0.03, 0.62, 0.05)), 'negro', **E) for z in (-4.2, -1.9, 0, 1.9, 4.2)]; techo(L + 0.1, w, y1, y1 + 0.38)
    # ---------- van: vertical boards, a wide opening at each side, lined with boards inside
    O.pieza('furgon', 1.0); L, w = 7.6, 1.40; bastidor(L, (-2.2, 2.2)); y0, y1, d = 1.16, 3.2, 0.95
    for a, b in ((-L / 2, -d), (d, L / 2)):
        O.pon(chapa([(a, y0), (b, y0), (b, y1), (a, y1)], 0.04, w - 0.02, 'x'), 'lacre', **E); O.pon((lambda g: (g[0], [f[::-1] for f in g[1]]))(hoja(lambda u, v, a=a, b=b: (w - 0.045, y0 + (y1 - y0) * v, a + (b - a) * (1 - u)), 1, 1)), 'dentro', d=0.6, **E)
        for z in (a + 0.04, (a + b) / 2, b - 0.04): O.pon(caja((w + 0.02, (y0 + y1) / 2, z), (0.05, y1 - y0, 0.075)), 'negro', **E); remaches(fila((w + 0.045, y0 + 0.1, z), (w + 0.045, y1 - 0.1, z), 0.16), (1, 0, 0), 0.012, 'negro')
        L2 = b - a; t = math.atan2(y1 - y0 - 0.2, L2 / 2 - 0.12); [O.pon(mueve(caja((0, 0, 0), (0.035, 0.06, math.hypot(y1 - y0 - 0.2, L2 / 2 - 0.12))), (w + 0.012, (y0 + y1) / 2, a + L2 * q), rx=(t if q < 0.5 else -t)), 'negro', **E) for q in (0.25, 0.75)]
    for sg in (-1, 1): O.pon(media((0, (y0 + y1) / 2, sg * (L / 2 - 0.02)), (2 * w, y1 - y0, 0.04)), 'lacre', d=0.6, **E); g = media((0, (y0 + y1) / 2, sg * (L / 2 - 0.06)), (2 * w - 0.1, y1 - y0, 0.03)); O.pon(g, 'dentro', d=0.5, **E); ext = [(w * math.cos(t), y1 + 0.34 * math.sin(t)) for t in np.linspace(0, PI / 2, 8)]; O.pon(chapa(ext + [(0, y1 - 0.01), (w, y1 - 0.01)], 0.04, sg * (L / 2 - 0.02), 'z'), 'lacre', **E); [O.pon(media((0, y, sg * (L / 2 + 0.01)), (2 * w, 0.07, 0.03)), 'negro', **E) for y in (1.75, 2.6)]
    O.pon(media((0, y0 + 0.02, 0), (2 * w - 0.02, 0.05, L - 0.06)), 'suelo', d=0.6, **E); O.pon(caja((w + 0.03, y1 - 0.02, 0), (0.05, 0.08, L)), 'negro', **E); O.pon(caja((w + 0.03, y0 + 0.02, 0), (0.05, 0.08, L)), 'negro', **E); O.pon(caja((w + 0.09, y1 + 0.02, 0), (0.03, 0.05, 5.0)), 'negro', **E); O.pon(caja((1.5, 0.72, 0), (0.26, 0.035, 2.0)), 'suelo', **E); [O.pon(caja((1.36, 0.88, z), (0.03, 0.36, 0.05)), 'negro', **E) for z in (-0.9, 0.9)]; techo(L + 0.1, w, y1, y1 + 0.36)
    O.pieza('puerta', 1.0); O.pon(chapa([(-0.98, y0 + 0.02), (0.98, y0 + 0.02), (0.98, y1 - 0.04), (-0.98, y1 - 0.04)], 0.045, 0, 'x'), 'lacre'); [O.pon(caja((0.03, y, 0), (0.025, 0.08, 1.96)), 'negro') for y in (1.3, 2.2, 3.05)]; O.pon(mueve(caja((0, 0, 0), (0.025, 0.07, 1.9)), (0.03, 1.75, 0), rx=0.44), 'negro'); O.pon(mueve(caja((0, 0, 0), (0.025, 0.07, 1.9)), (0.03, 2.62, 0), rx=-0.44), 'negro'); [O.pon(rev([(0.09, 0), (0.09, 0.03), (0.03, 0.04), (0, 0.04)], (0.03, y1 + 0.02, z), (1, 0, 0), 12), 'negro') for z in (-0.75, 0.75)]; [O.pon(caja((0.03, y1 - 0.12, z), (0.025, 0.3, 0.07)), 'negro') for z in (-0.75, 0.75)]; O.pon(tubo([(0.02, 1.9, -0.86), (0.08, 1.92, -0.86), (0.08, 2.2, -0.86), (0.02, 2.22, -0.86)], 0.014, 5), 'laton'); [remaches(fila((0.043, y, -0.9), (0.043, y, 0.9), 0.15), (1, 0, 0), 0.011, 'negro', False) for y in (1.3, 2.2, 3.05)]
    # a sack of the post, three ways of sitting
    O.pieza('saca', 1.0)
    def sc_(u, v): t = 2 * PI * u; r = [0.0, 0.25, 0.30, 0.29, 0.24, 0.13, 0.07, 0.10, 0.12][min(8, int(round(v * 8)))]; k = 1 + 0.07 * math.sin(3 * t + v * 5) + 0.05 * math.sin(5 * t - v * 9) + (0.12 * math.sin(9 * t) if v > 0.55 else 0); return (r * k * math.cos(-t), [0, 0.02, 0.16, 0.34, 0.50, 0.60, 0.65, 0.71, 0.76][min(8, int(round(v * 8)))] , r * k * math.sin(-t) * 0.9)
    O.pon(hoja(sc_, 18, 8), 'saca'); O.pon(rev([(0.08, 0), (0.092, 0.012), (0.08, 0.024)], (0, 0.635, 0), (0, 1, 0), 10), 'negro', fino=True)

if QUE == 'maquina': paleta(); maquina()
else: paleta2(); coches()
O.monta()
if VER:
    for o in O.hi.values(): o.hide_render = True
    if QUE == 'maquina':
        for n in ('rueda', 'ruedaV', 'acople', 'biela', 'cruceta'): O.lo[n].hide_render = True
        def pon(n, at, ry=0, rx=0): o = O.lo[n].copy(); o.hide_render = False; o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'); sc.collection.objects.link(o)
        for z in (-2.55, -0.75, 1.35): pon('rueda', (0.86, 0.7, z), 0, 0.6); pon('rueda', (-0.86, 0.7, z), PI, 0.6)
        for z in (5.55, 6.9, 8.2): pon('ruedaV', (0.86, 0.5, z)); pon('ruedaV', (-0.86, 0.5, z), PI)
        cy, cz = 0.3 * math.cos(0.6), 0.3 * math.sin(0.6); pon('acople', (1.02, 0.7 + cy, -0.75 + cz)); an = math.asin(cy / 1.9); pon('biela', (1.10, 0.7 + cy, -0.75 + cz), 0, -an); pon('cruceta', (1.10, 0.7, -0.75 + cz - 1.9 * math.cos(an)))
        for n in ('loco', 'tender'): O.hi[n].hide_render = False; O.lo[n].hide_render = True
        vista(f'{OUT}/v_loco1.png', (5.6, 2.6, -8.2), (0.2, 1.7, -0.6), 40); vista(f'{OUT}/v_loco2.png', (7.5, 2.4, 3.5), (0, 1.8, 3.2), 62); vista(f'{OUT}/v_loco3.png', (2.6, 2.2, -6.4), (0.4, 1.7, -3.2), 40)
    else:
        for i, n in enumerate(O.lo): O.hi[n].hide_render = False; O.lo[n].hide_render = True; O.hi[n].location.x = i * 5; e = bpy.data.objects.get(n + '_es'); e and setattr(e.location, 'x', i * 5)
        vista(f'{OUT}/v_coche.png', (7.6, 2.6, -9.5), (0.2, 1.8, 0), 46); O.hi['coche'].hide_render = True; bpy.data.objects['coche_es'].hide_render = True; vista(f'{OUT}/v_furgon.png', (12.6, 2.6, -7), (5, 1.8, 0), 46)
else:
    def negra():       # the same iron in mourning: only the colour is baked again
        viejas = {d['m'].name: k for k, d in MATS.items()}; MATS.clear(); (paleta if QUE == 'maquina' else paleta2)(True)
        for o in bpy.data.objects:
            for t in o.material_slots:
                if t.material and t.material.name in viejas: t.material = MATS[viejas[t.material.name]]['m']
        pase('col')
    O.separa(); O.desdobla(); O.ligera(f'{OUT}/{QUE}.json'); O.cuece(OUT, N, variantes={'negra': negra})
