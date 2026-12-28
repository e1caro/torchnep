# The brick of Plaza de Armas: cream and red, horseshoe arches, sebka, tile. Modules that the game repeats.
#   blender -b --factory-startup -P mudejar.py -- outDir fachada|nave [bake=4096] [vista]
# Every module stands on y 0, looks at +z, is centred on x 0 and is half a module: the other half is its mirror.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forja import *
a = sys.argv[sys.argv.index('--') + 1:]; OUT, QUE = a[0], a[1]; N = int(a[2]) if len(a) > 2 else 4096; VER = len(a) > 3; os.makedirs(OUT, exist_ok=True); sc = limpia(); O = Obra(); E = dict(espejo=True)
CREMA, ROJO, PIEDRA = (212, 188, 138), (176, 86, 50), (150, 147, 140)
g = dict(grime=0.85, soot=(44, 36, 30), bev=0.007)
mat('crema', CREMA, 0.86, 0, (184, 158, 110), brick=(0.27, 0.072, 0.0055), bump=0.0022, bscale=70, streak=0.35, dust=0.2, **g); mat('rojo', ROJO, 0.84, 0, (140, 62, 36), brick=(0.27, 0.072, 0.0055), bump=0.0022, bscale=70, streak=0.3, dust=0.2, **g)
mat('dovela', CREMA, 0.84, 0, (190, 164, 116), bump=0.0022, bscale=70, streak=0.15, dust=0.2, **g); mat('dovelar', (182, 88, 50), 0.82, 0, (140, 60, 34), bump=0.0022, bscale=70, streak=0.15, dust=0.2, **g); mat('piedra', PIEDRA, 0.8, 0, (120, 118, 112), bump=0.003, bscale=40, streak=0.3, dust=0.3, **g)
mat('cobalto', (34, 62, 138), 0.2, 0, (22, 42, 104), tiles=(0.14, 0.14, 0.003), mortar=(196, 192, 180), grime=0.5, bev=0.003); mat('blanco', (226, 224, 212), 0.22, 0, (206, 202, 186), grime=0.5, bev=0.003); mat('verdeazul', (40, 118, 110), 0.2, 0, (26, 84, 84), tiles=(0.14, 0.14, 0.003), mortar=(196, 192, 180), grime=0.5, bev=0.003); mat('miel', (206, 140, 40), 0.22, 0, (170, 104, 24), grime=0.5, bev=0.003)
mat('caoba', (92, 40, 22), 0.30, 0, (62, 26, 14), grain=(14, 0.8, 14), grime=0.8, wear=0.45, wearcol=(150, 92, 58), wearmetal=0.0, bev=0.005); mat('caobah', (92, 40, 22), 0.30, 0, (62, 26, 14), grain=(0.8, 14, 14), grime=0.8, wear=0.45, wearcol=(150, 92, 58), wearmetal=0.0, bev=0.005); mat('laton', (205, 158, 84), 0.28, 1.0, (160, 112, 54), grime=0.6, bev=0.003); mat('marmol', (206, 202, 192), 0.22, 0, (176, 170, 160), grime=0.5, bev=0.01); mat('chapa', (92, 96, 88), 0.5, 0.3, (70, 74, 68), wear=0.5, streak=0.3, grime=0.8, bev=0.004)

def media(c, s): q = caja((s[0] / 4, c[1], c[2]), (s[0] / 2, s[1], s[2])); return q[0], q[1][1:]
def herradura(r, yc, baja, n=14, a1=PI / 2):       # right half of a horseshoe, from its foot up to the crown
    a0 = -math.asin(baja / r); return [(r * math.cos(t), yc + r * math.sin(t)) for t in np.linspace(a0, a1, n + 1)]
def hueco(h, y0=0.0): return [(0, y0), (h[0][0], y0)] + h      # half of the opening as an outline: from the middle of the sill round to the crown
def muro(W, H, h, t, z, m, y0=0.0, holes=(), **k): O.pon(chapa([(h[0][0], y0), (W, y0), (W, H), (0, H)] + h[::-1], t, z - t / 2, 'z', holes), m, **E, **k)     # half a wall with half an arch cut out
def dovelas(r0, r1, yc, baja, n, z, t, d=0.0, mats=('dovela', 'dovelar'), hondo=0.0):   # wedges of two colours; hondo: how deep the lower face goes in
    a0 = -math.asin(baja / r0); T = np.linspace(PI / 2 - (PI / 2 - a0) * 2 * 0.5 / n * 0, a0, 1); st = (PI / 2 - a0) / (n + 0.5); e = [PI / 2] + [PI / 2 - st * (i + 0.5) for i in range(n + 1)]
    for i in range(n + 1):
        p, q = e[i + 1] + 0.004 / r0, e[i] - (0.004 / r0 if i else 0); s = 2 if q - p > 0.12 else 1; L = [(r1 * math.cos(x), yc + r1 * math.sin(x)) for x in np.linspace(p, q, s + 1)] + [(r0 * math.cos(x), yc + r0 * math.sin(x)) for x in np.linspace(q, p, s + 1)]; O.pon(chapa([(max(x, 0), y) for x, y in L], t + hondo, z + t - (t + hondo) / 2, 'z'), mats[i % 2], **E)
def dientes(x0, x1, y, z, paso=0.2, w=0.1, h=0.16, t=0.12, m='rojo'):
    n = int(round((x1 - x0) / paso)); [O.pon(caja((x0 + (i + 0.5) * (x1 - x0) / n, y, z + t / 2), (w, h, t)), m, **E) for i in range(n)]
def sebka(x1, y0, y1, a, b, z, t=0.045, w=0.05, m='dovelar', x0=0.0, fuera=None):       # the net of brick: two families of wavy lines that kiss; fuera (yc, r) keeps it out of the arch
    for k in range(int(x0 // a) - 1, int(x1 // a) + 2):
        for sg in (-1, 1):
            run = []; c = lambda y: math.cos(PI * (y - y0) / b)
            P = [(k * a + sg * a / 2 * (0.5 + 0.5 * math.copysign(abs(c(y)) ** 0.75, c(y))), y) for y in np.linspace(y0, y1, int((y1 - y0) / b * 8) + 1)]
            for p in P + [(1e9, 0)]:
                if x0 - 1e-6 <= p[0] <= x1 + 1e-6 and not (fuera and p[1] > 0 and math.hypot(p[0], p[1] - fuera[0]) < fuera[1]): run.append(p)
                else:
                    if len(run) > 1: O.pon(cinta(run, w, t, z), m, fino=True, **E)
                    run = []
def estrella(x, y, r, z, m='blanco', t=0.012):
    I = range(16) if x else range(-4, 5); O.pon(chapa([(max(x + (r if i % 2 == 0 else r * 0.74) * math.cos(i * PI / 8), 0) , y + (r if i % 2 == 0 else r * 0.74) * math.sin(i * PI / 8)) for i in I], t, z + t / 2, 'z'), m, fino=True, **E)
def marco(x1, y0, y1, w, t, z, m='dovela'):         # the square frame of an arch, half of it
    O.pon(cinta([(x1, y0), (x1, y1), (0, y1)], w, t, z), m, **E)
def almena(x, y, w, z0, z1, m='rojo', h=0.3, pasos=3):
    for i in range(pasos): O.pon(caja((x, y + h * (i + 0.5), (z0 + z1) / 2), (w * (1 - i / (pasos + 0.3)), h, z1 - z0)), m if i < pasos - 1 else 'dovela', **E)

def fachada():
    # ---------- one bay of the portico: 3.3333 wide, 0.9 deep
    O.pieza('portico', 1.0); W = 5 / 3; h = herradura(1.22, 3.2, 0.42); muro(W, 6.1, h, 0.9, 0.45, 'crema'); dovelas(1.22, 1.60, 3.2, 0.42, 9, 0.45, 0.05, hondo=0.0)
    hb = [(x, y) for x, y in h]; O.pon(caja(((h[0][0] + W) / 2 - 0.02, 0.28, 0), (W - h[0][0] + 0.06, 0.56, 1.0)), 'piedra', **E); O.pon(caja(((h[0][0] + W) / 2 - 0.03, 2.72, 0), (W - h[0][0] + 0.10, 0.09, 1.02)), 'dovela', **E); O.pon(caja(((h[0][0] + W) / 2 - 0.02, 2.63, 0), (W - h[0][0] + 0.05, 0.09, 0.97)), 'dovelar', **E)
    O.pon(caja((W - 0.02, 1.6, 0.47), (0.3, 1.95, 0.08)), 'rojo', **E); O.pon(cil((h[0][0] + 0.09, 0.56, 0.47), (h[0][0] + 0.09, 2.6, 0.47), 0.06, n=8), 'piedra', **E); marco(1.56, 2.78, 4.98, 0.085, 0.05, 0.45); O.pon(media((0, 5.06, 0.46), (2 * W, 0.08, 0.1)), 'dovelar', **E)
    O.pon(media((0, 5.40, 0.445), (2 * W, 0.56, 0.05)), 'cobalto', **E); [estrella(x, 5.40, 0.17, 0.47) for x in (0, 0.5555, 1.111, W)]; [estrella(x, 5.40, 0.07, 0.478, 'miel') for x in (0, 0.5555, 1.111, W)]; [O.pon(chapa([(x - 0.06, 5.4), (x, 5.34), (x + 0.06, 5.4), (x, 5.46)], 0.012, 0.476, 'z'), 'blanco', fino=True, **E) for x in (0.2777, 0.833, 1.389)]
    [O.pon(chapa([(x - 0.13, y), (x, y - 0.05 * s), (x + 0.13, y), (x, y + 0.05 * s)], 0.012, 0.476, 'z'), 'miel', fino=True, **E) for x in (0.2777, 0.833, 1.389) for y, s in ((5.18, 1), (5.62, 1))]
    O.pon(media((0, 5.73, 0.46), (2 * W, 0.08, 0.1)), 'dovelar', **E); dientes(0, W, 5.84, 0.45, 0.2083, 0.1, 0.14, 0.13); O.pon(media((0, 5.96, 0.06), (2 * W, 0.10, 1.1)), 'dovela', **E); O.pon(media((0, 6.05, 0.08), (2 * W, 0.08, 1.2)), 'piedra', **E); O.pon(caja((0.45, 6.09 + 0.15, 0.2), (0.9, 0.3, 0.5)), 'rojo', **E) if False else None
    q = [(0, 6.09), (0.66, 6.09), (0.66, 6.36), (0.46, 6.36), (0.46, 6.63), (0.26, 6.63), (0.26, 6.90), (0, 6.90)]; O.pon(chapa(q, 0.42, 0.22, 'z'), 'rojo', **E); O.pon(media((0, 6.93, 0.22), (0.6, 0.06, 0.5)), 'dovela', **E); O.pon(caja((0.36, 6.65, 0.22), (0.26, 0.05, 0.48)), 'dovela', **E); O.pon(caja((0.57, 6.38, 0.22), (0.24, 0.05, 0.48)), 'dovela', **E)
    O.pon(caja((W - 0.15, 6.2, 0.22), (0.3, 0.22, 0.42)), 'crema', **E); estrella(0, 6.42, 0.13, 0.43, 'cobalto', 0.02)
    # ---------- the clock turret over the middle: 5 wide at its foot, on y 0
    O.pieza('torre', 1.0); S = [(2.5, 0, 1.55), (2.1, 1.55, 2.25), (1.7, 2.25, 4.35), (1.25, 4.35, 4.95), (0.8, 4.95, 5.45)]
    for w, a0, a1 in S: O.pon(media((0, (a0 + a1) / 2, 0), (2 * w, a1 - a0, 0.95)), 'crema', **E); O.pon(media((0, a1 - 0.05, 0), (2 * w + 0.14, 0.1, 1.1)), 'dovela', **E); O.pon(media((0, a1 - 0.14, 0), (2 * w + 0.06, 0.08, 1.02)), 'dovelar', **E)
    for w, a0, a1 in S[:3]: O.pon(caja((w - 0.14, (a0 + a1) / 2, 0.48), (0.28, a1 - a0 - 0.2, 0.09)), 'rojo', **E)
    for i in range(4): x = i * 0.56; hh = herradura(0.19, 0.86, 0.06, 6); O.pon(caja((x, 0.72, 0.475), (0.44, 0.92, 0.02)) if i else media((0, 0.72, 0.475), (0.44, 0.92, 0.02)), 'dovelar', **E); L = [(x + u, v) for u, v in [(hh[0][0], 0.36)] + hh] + ([(x - u, v) for u, v in hh[::-1][1:]] + [(x - hh[0][0], 0.36)] if i else [(0, 0.36)]); O.pon(chapa(L, 0.012, 0.492, 'z'), 'verdeazul' if i % 2 else 'cobalto', **E); O.pon(cinta([p for p in L if p[0] >= 0][:-1] if not i else L, 0.05, 0.035, 0.485), 'dovela', **E)
    O.pon(media((0, 1.86, 0.48), (2.7, 0.5, 0.05)), 'cobalto', **E); marco(1.38, 1.62, 2.12, 0.07, 0.07, 0.475)
    O.pon(rev([(0.98, 0), (1.12, 0), (1.14, 0.05), (1.10, 0.10), (1.02, 0.10), (1.0, 0.06), (0.98, 0.06)], (0, 3.28, 0.475), (0, 0, 1), 16, -PI / 2 + PI, PI / 2 + PI), 'dovelar', **E)
    for i in range(9): t = PI / 2 - (i) * PI / 8; O.pon(mueve(caja((0, 0, 0), (0.12, 0.2, 0.05)) if 0 < i < 8 else media((0, 0, 0), (0.12, 0.2, 0.05)), (1.2 * math.cos(t), 3.28 + 1.2 * math.sin(t), 0.5), rz=t - PI / 2), 'verdeazul', fino=True, **E)
    q = [(0, 5.45), (0.55, 5.45), (0.55, 5.7), (0.36, 5.7), (0.36, 5.95), (0.18, 5.95), (0.18, 6.2), (0, 6.2)]; O.pon(chapa(q, 0.42, 0.1, 'z'), 'rojo', **E); [O.pon(chapa([(x + u * 0.62, y + v * 0.8) for u, v in ((-0.4, 0), (0.4, 0), (0.4, 0.3), (0.2, 0.3), (0.2, 0.6), (-0.2, 0.6), (-0.2, 0.3), (-0.4, 0.3))], 0.4, 0.1, 'z'), 'rojo', **E) for x, y in ((2.28, 1.55), (1.9, 2.25), (1.47, 4.35), (1.02, 4.95))]
    # ---------- a bay of the corner pavilions: 4.5 wide, two storeys
    O.pieza('pabellon', 0.9); W = 2.25; h = herradura(1.0, 2.55, 0.42); h2 = [(0.62 + 0.40 * math.cos(t), 7.75 + 0.40 * math.sin(t)) for t in np.linspace(-0.5, PI + 0.5, 15)]; w2 = [(h2[0][0], 6.35)] + h2 + [(h2[-1][0], 6.35)]; muro(W, 10.6, h, 0.6, 0.0, 'crema', holes=[w2])
    O.pon(media((0, 0.42, 0.0), (0, 0, 0)), 'piedra', **E) if False else O.pon(caja(((h[0][0] + W) / 2, 0.42, 0.04), (W - h[0][0], 0.84, 0.10)), 'piedra', **E); O.pon(caja((W - 0.2, 5.0, 0.05), (0.4, 8.5, 0.13)), 'rojo', **E); dovelas(1.0, 1.32, 2.55, 0.42, 8, 0.0, 0.05); O.pon(cil((h[0][0] + 0.09, 0.84, 0.03), (h[0][0] + 0.09, 2.1, 0.03), 0.06, n=8), 'piedra', **E); O.pon(caja((h[0][0] + 0.12, 2.14, 0.0), (0.26, 0.08, 0.16)), 'dovela', **E)
    marco(1.52, 0.84, 4.75, 0.10, 0.07, 0.0, 'dovelar'); fondo = [(0, 4.70), (1.46, 4.70), (1.46, 2.2)] + [(1.34 * math.cos(t), 2.55 + 1.34 * math.sin(t)) for t in np.linspace(-0.26, PI / 2, 12)]; O.pon(chapa(fondo, 0.012, 0.008, 'z'), 'rojo', fino=True, **E); sebka(1.46, 3.02, 4.70, 0.292, 0.28, 0.012, 0.045, 0.045, 'dovela', fuera=(2.55, 1.35))
    for y in (4.95, 9.55): O.pon(media((0, y - 0.1, 0.05), (2 * W, 0.1, 0.12)), 'dovelar', **E); dientes(0, W, y + 0.04, 0.0, 0.1875, 0.09, 0.15, 0.13); O.pon(media((0, y + 0.17, 0.1), (2 * W, 0.11, 0.24)), 'dovela', **E); O.pon(media((0, y + 0.26, 0.12), (2 * W, 0.07, 0.30)), 'piedra', **E)
    O.pon(media((0, 5.72, 0.01), (2.9, 0.62, 0.05)), 'cobalto', **E); [estrella(x, 5.72, 0.2, 0.035) for x in (0, 0.62, 1.24)]; [estrella(x, 5.72, 0.08, 0.043, 'miel') for x in (0, 0.62, 1.24)]; marco(1.5, 5.40, 6.06, 0.07, 0.06, 0.0)
    O.pon(cinta(w2, 0.11, 0.055, 0.0), 'dovelar', **E); marco(1.5, 6.25, 8.75, 0.09, 0.06, 0.0); sebka(1.45, 8.26, 8.70, 0.29, 0.22, 0.0, 0.04, 0.04, 'dovelar'); O.pon(cil((0, 6.35, 0.02), (0, 7.5, 0.02), 0.07, n=8), 'piedra'); O.pon(media((0, 6.27, 0.06), (2.6, 0.1, 0.2)), 'piedra', **E); O.pon(chapa([(0.24, 9.05), (1.3, 9.05), (1.3, 9.30), (0.24, 9.30)], 0.03, 0.015, 'z'), 'verdeazul', **E)
    q = lambda x: [(x - 0.55, 9.84), (x + 0.55, 9.84), (x + 0.55, 10.1), (x + 0.37, 10.1), (x + 0.37, 10.36), (x + 0.19, 10.36), (x + 0.19, 10.62), (x - 0.19, 10.62), (x - 0.19, 10.36), (x - 0.37, 10.36), (x - 0.37, 10.1), (x - 0.55, 10.1)]; O.pon(chapa(q(1.125), 0.42, -0.15, 'z'), 'rojo', **E)
    # ---------- a ticket window: wood and glass that fills an arch of the hall, 3.8 wide and 5.4 high
    O.pieza('taquilla', 1.35); f = 'caoba'; O.pon(media((0, 0.5, 0), (3.8, 1.0, 0.09)), f, **E); O.pon(media((0, 0.08, 0.05), (3.8, 0.16, 0.05)), f, **E)
    for x0, x1 in ((0.0, 0.52), (0.62, 1.2), (1.28, 1.84)):
        if x0: O.pon(cinta([(x0, 0.24), (x1, 0.24), (x1, 0.9), (x0, 0.9)], 0.05, 0.03, 0.045, True), f, **E)
        else: O.pon(cinta([(0, 0.24), (x1, 0.24), (x1, 0.9), (0, 0.9)], 0.05, 0.03, 0.045), f, **E)
    O.pon(media((0, 1.055, 0.02), (3.8, 0.07, 0.62)), 'marmol', **E); O.pon(media((0, 1.055, 0.02), (1.1, 0.075, 0.84)), 'marmol', **E); O.pon(media((0, 1.0, 0.12), (3.7, 0.05, 0.36)), 'caobah', **E)
    for x, w in ((0.57, 0.12), (1.24, 0.08), (1.85, 0.10)): O.pon(caja((x, 1.75 if x > 0.6 else 1.75, 0), (w, 1.32, 0.12)), f, **E)
    O.pon(media((0, 2.46, 0.03), (3.8, 0.34, 0.16)), 'caobah', **E); O.pon(media((0, 2.65, 0.06), (3.8, 0.06, 0.26)), 'caobah', **E); O.pon(media((0, 2.27, 0.05), (3.8, 0.05, 0.2)), 'caobah', **E); O.pon(media((0, 5.35, 0), (3.8, 0.1, 0.12)), 'caobah', **E); O.pon(caja((1.85, 4.0, 0), (0.1, 2.7, 0.12)), f, **E)
    [O.pon(caja((x, 4.0, 0), (0.05, 2.7, 0.09)), f, **E) for x in (0.62, 1.24)]; O.pon(media((0, 3.6, 0), (3.8, 0.05, 0.08)), 'caobah', **E); [O.pon(cinta([(c - 0.29, 3.62)] + [(c + 0.29 * math.cos(t), 4.6 + 0.4 * math.sin(t)) for t in np.linspace(PI, 0, 9)] + [(c + 0.29, 3.62)], 0.035, 0.05, -0.02), f, **E) for c in (0.93, 1.54)]; O.pon(cinta([(0.59, 3.62)] + [(0.59 * math.cos(t), 4.4 + 0.7 * math.sin(t)) for t in np.linspace(0, PI / 2, 7)], 0.035, 0.05, -0.02), f, **E)
    O.pon(cinta([(0.5, 1.09), (0.5, 1.85)] + [(0.5 * math.cos(t), 1.85 + 0.36 * math.sin(t)) for t in np.linspace(0, PI / 2, 9)[1:]], 0.05, 0.08, 0.02), 'laton', **E); O.pon(chapa([(0.5, 1.85)] + [(0.5 * math.cos(t), 1.85 + 0.36 * math.sin(t)) for t in np.linspace(0, PI / 2, 9)[1:]] + [(0, 2.27), (0.52, 2.27)], 0.03, 0, 'z'), f, **E)
    O.pon(rev([(0.0, 0), (0.12, 0), (0.12, 0.012), (0.03, 0.03), (0.03, 0.09), (0.02, 0.1), (0, 0.1)], (0.32, 1.09, 0.3), (0, 1, 0), 12), 'laton', solo=False)
    O.pieza('persiana', 1.35); [O.pon(caja((0, 1.115 + 0.055 * i, 0.03), (1.0, 0.05, 0.022)), 'chapa') for i in range(21)]; O.pon(caja((0, 1.115, 0.045), (1.0, 0.06, 0.05)), 'laton'); O.pon(caja((0, 1.18, 0.06), (0.16, 0.03, 0.04)), 'laton')

def nave():
    # ---------- a bay of the hall: 7 wide, 9.5 high, 0.7 thick behind z 0
    O.pieza('nave', 1.0); W = 3.5; r, yc, bj = 1.90, 3.35, 0.62; h = herradura(r, yc, bj, 16); w2 = lambda x: [(x + 0.42 * math.cos(t), 8.15 + 0.42 * math.sin(t)) for t in np.linspace(0, PI, 13)]; v = [(1.04, 6.95)] + w2(0.62) + [(0.20, 6.95)]; muro(W, 9.5, h, 0.7, 0.0, 'crema', holes=[v]); dovelas(r, r + 0.46, yc, bj, 12, 0.0, 0.05)
    O.pon(caja((W - 0.36, 4.9, 0.12), (0.72, 7.9, 0.28)), 'rojo', **E); [O.pon(caja((W - 0.36, y, 0.125), (0.76, 0.16, 0.31)), 'dovela', **E) for y in (1.55, 2.55, 3.55, 4.55, 5.55)]; O.pon(caja((W - 0.38, 0.35, 0.14), (0.80, 0.7, 0.34)), 'piedra', **E); O.pon(caja((W - 0.38, 0.95, 0.13), (0.78, 0.5, 0.30)), 'cobalto', **E)
    x0 = h[0][0]; O.pon(caja(((x0 + W - 0.72) / 2, 0.14, 0.03), (W - 0.72 - x0, 0.28, 0.1)), 'piedra', **E); O.pon(caja(((x0 + W - 0.72) / 2, 0.80, 0.012), (W - 0.72 - x0, 1.04, 0.05)), 'cobalto', **E); xs = np.linspace(x0 + 0.14, W - 0.86, 4); [estrella(x, y, 0.105, 0.036) for x in xs for y in (0.52, 0.80, 1.08)]; [estrella(x, y, 0.045, 0.044, 'miel') for x in xs for y in (0.52, 0.80, 1.08)]; O.pon(caja(((x0 + W - 0.72) / 2, 1.36, 0.03), (W - 0.72 - x0, 0.09, 0.1)), 'dovelar', **E)
    O.pon(cil((x0 + 0.12, 0.28, 0.04), (x0 + 0.12, 2.55, 0.04), 0.085, n=10), 'piedra', **E); O.pon(caja((x0 + 0.15, 2.64, 0.0), (0.36, 0.16, 0.26)), 'dovela', **E); marco(2.52, 1.42, 6.15, 0.12, 0.07, 0.0, 'dovela')
    fondo = [(0, 6.08), (2.45, 6.08), (2.45, 2.9)] + [((r + 0.47) * math.cos(t), yc + (r + 0.47) * math.sin(t)) for t in np.linspace(-0.18, PI / 2, 14)]; O.pon(chapa(fondo, 0.012, 0.008, 'z'), 'verdeazul', fino=True, **E); sebka(2.45, 3.2, 6.08, 0.35, 0.36, 0.010, 0.05, 0.06, 'dovelar', fuera=(yc, r + 0.5))
    O.pon(media((0, 6.32, 0.05), (2 * W, 0.12, 0.14)), 'dovelar', **E); dientes(0, W - 0.72, 6.48, 0.0, 0.23, 0.11, 0.18, 0.13); O.pon(media((0, 6.64, 0.1), (2 * W, 0.12, 0.26)), 'dovela', **E)
    O.pon(cinta(v, 0.14, 0.06, 0.0), 'dovelar', **E); O.pon(cil((0, 6.95, 0.03), (0, 8.05, 0.03), 0.085, n=10), 'piedra', **E); O.pon(media((0, 6.88, 0.05), (2.5, 0.12, 0.2)), 'piedra', **E); marco(1.32, 6.8, 8.85, 0.09, 0.05, 0.0, 'dovela'); O.pon(rev([(0.0, 0), (0.24, 0), (0.24, 0.03), (0.17, 0.05), (0.17, 0.01), (0, 0.01)], (2.05, 7.9, 0.0), (0, 0, 1), 16), 'dovelar', **E); estrella(2.05, 7.9, 0.15, 0.012, 'cobalto', 0.02)
    O.pon(media((0, 9.02, 0.04), (2 * W, 0.1, 0.12)), 'dovelar', **E); dientes(0, W - 0.72, 9.17, 0.0, 0.23, 0.11, 0.18, 0.15); O.pon(media((0, 9.38, 0.12), (2 * W, 0.24, 0.30)), 'dovela', **E); O.pon(caja((W - 0.36, 8.6, 0.28), (0.72, 0.5, 0.56)), 'dovela', **E); O.pon(caja((W - 0.36, 8.25, 0.18), (0.6, 0.3, 0.36)), 'dovelar', **E)
    # ---------- what closes an arch: brick, with a stone bench under it
    O.pieza('ciego', 0.7); O.pon(media((0, 2.7, 0), (4.0, 5.4, 0.1)), 'crema', **E); [O.pon(media((0, y, 0.01), (4.0, 0.15, 0.1)), 'rojo', **E) for y in (1.0, 1.9, 2.8, 3.7, 4.6)]; O.pon(media((0, 0.44, 0.24), (3.3, 0.09, 0.5)), 'marmol', **E); O.pon(media((0, 0.2, 0.2), (3.1, 0.4, 0.36)), 'cobalto', **E); [estrella(x, 0.21, 0.12, 0.38) for x in (0, 0.45, 0.9, 1.35)]

(fachada if QUE == 'fachada' else nave)(); O.monta()
if VER:
    for o in O.lo.values(): o.hide_render = True
    x = 0
    for n, dx in (('portico', 3.6), ('pabellon', 5.2), ('torre', 5.6), ('taquilla', 4.4), ('persiana', 0)) if QUE == 'fachada' else (('nave', 7.0), ('ciego', 0)):
        for o in (O.hi[n], bpy.data.objects.get(n + '_es')):
            if o: o.location.x = x
        x += dx
    if QUE == 'fachada': vista(f'{OUT}/v_fachada.png', (6.5, 5.5, 19), (6.8, 5.0, 0), 58, 1500, 900); vista(f'{OUT}/v_taquilla.png', (14.4, 2.0, 5.5), (14.4, 2.2, 0), 60, 1000, 800)
    else: vista(f'{OUT}/v_nave.png', (4.5, 4.2, 13), (3.0, 4.4, 0), 58, 1300, 900)
else: O.separa(12); O.desdobla(); O.ligera(f'{OUT}/{QUE}.json'); O.cuece(OUT, N, cage=0.03, lejos=0.09)
