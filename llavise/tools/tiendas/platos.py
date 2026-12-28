# The dishes of the tavern. blender -b --factory-startup -P platos.py -- <out folder> <dish> [<dish> ...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cocina import *
import cocina
R = random.Random(7)

# ------------------------------------------------------------------ what things are made of
def loza(band='#2c5f9e', dab='#2f7d57', r0=0.11):
    """White tin glaze with a hand-painted rim: a band, a thin line and dabs of the brush."""
    m = Mat('loza'); r, a = m.polar(); w = m.noise(60, 3); r2 = m.add(r, m.mul(m.f('SUBTRACT', w, 0.5), 0.0016)); base = m.mix(m.noise(35, 4), '#efe9da', '#e2dac6')
    band_ = lambda c, h: m.step(m.f('ABSOLUTE', m.f('SUBTRACT', r2, c)), h * 1.25, h * 0.8)
    c = m.mix(m.mul(band_(r0 * 0.965, r0 * 0.022), 0.92), base, band); c = m.mix(m.mul(band_(r0 * 0.70, r0 * 0.007), 0.8), c, band)
    s = m.f('SINE', m.mul(a, 18)); g = m.f('SINE', m.add(m.mul(a, 18), 1.57)); u = m.f('DIVIDE', m.f('SUBTRACT', r2, r0 * 0.83), r0 * 0.062); blob = m.mul(m.step(m.f('SUBTRACT', m.add(s, m.mul(w, 0.3)), m.mul(u, u, 0.9)), 0.42, 0.62), m.add(0.55, m.mul(m.noise(260, 3), 0.6))); c = m.mix(m.mul(blob, 0.85), c, dab); b2 = m.mul(m.step(m.mul(s, -1), 0.8, 0.94), band_(r0 * 0.83, r0 * 0.028)); c = m.mix(m.mul(b2, 0.9), c, '#c9852a')
    return m.done(c, m.f('ADD', 0.12, m.mul(m.noise(80), 0.08)), m.noise(45, 3), 0.0003)
def barro(col='#8a4a2a', dark='#4e2412', glaze=0.18):
    m = Mat('barro'); x, y, z = m.xyz(); n = m.noise(28, 6); return m.done(m.mix(m.step(n, 0.35, 0.7), col, dark), m.f('ADD', glaze, m.mul(m.noise(70), 0.16)), m.add(m.mul(m.noise(120, 3), 0.4), m.mul(m.f('SINE', m.mul(z, 2600)), 0.08)), 0.0005)
def salsa(a='#c98a2c', b='#6f3a0e', oil='#e0a83c'):
    m = Mat('salsa'); n = m.noise(45, 5, dist=0.6); c = m.ramp(m.add(m.mul(n, 0.7), m.mul(m.k, 0.5)), [(0.25, a), (0.55, lerpc(a, b, 0.5)), (0.85, b)]); d = m.voro(150, feat='F1'); drop = m.step(d, 0.32, 0.24); c = m.mix(m.mul(drop, 0.55), c, oil); sp = m.step(m.voro(420), 0.2, 0.12); c = m.mix(m.mul(sp, m.step(m.noise(30), 0.5, 0.62), 0.7), c, '#4a2a10')
    return m.done(c, m.f('ADD', 0.06, m.mul(m.noise(90), 0.1)), m.add(m.mul(drop, 0.35), m.mul(n, 0.4)), 0.0009)
def lerpc(a, b, t): return '#' + ''.join(f'{int(lerp(int(a[i:i + 2], 16), int(b[i:i + 2], 16), t)):02x}' for i in (1, 3, 5))
def cerdo():
    """Pork, seared: pale fibres where it was cut, brown where the pan was; k says how much pan."""
    m = Mat('cerdo'); fib = m.noise(1, 5, 0.6, v=m.map(scale=(420, 80, 420)), dist=0.5); big = m.noise(70, 5, dist=0.5); pan = m.add(m.k, m.mul(m.f('SUBTRACT', big, 0.5), 1.5)); inner = m.mix(fib, '#b88458', '#dcb488')
    c = m.ramp(pan, [(-0.05, '#101010'), (0.38, '#ffffff')]); seared = m.ramp(m.add(m.mul(big, 0.6), m.mul(fib, 0.45)), [(0.27, '#3c1808'), (0.43, '#743813'), (0.6, '#a35c22'), (0.8, '#cb8c40')]); col = m.mix(c, inner, seared); col = m.mix(m.mul(m.step(m.voro(230), 0.17, 0.1), 0.75), col, '#2e1a0c')
    return m.done(col, m.f('ADD', 0.3, m.mul(m.noise(160), 0.3)), m.add(m.mul(fib, 0.6), m.mul(big, 0.8)), 0.0016)
def ajo(): m = Mat('ajo'); s = m.noise(1, 4, v=m.map(scale=(260, 260, 40))); b = m.noise(60, 4); return m.done(m.mix(m.mul(m.step(b, 0.45, 0.72), 0.8), m.mix(s, '#e8c684', '#cf9a4c'), '#9a5a20'), 0.32, s, 0.0005)
def patata():
    m = Mat('patata'); n = m.noise(110, 6); c = m.ramp(m.add(m.mul(m.noise(40, 4), 0.55), m.mul(m.k, 0.62)), [(0.22, '#f3cf6c'), (0.48, '#e6ad3e'), (0.74, '#c07a22'), (0.95, '#8a4a14')]); return m.done(c, m.f('ADD', 0.34, m.mul(n, 0.3)), m.add(m.mul(n, 0.7), m.mul(m.voro(300), 0.5)), 0.0008)
def corteza(top='#c07a34', dark='#7a3f16', flour=0.35, bars=False):
    """Crust: k is how far down the side (0 the top)."""
    m = Mat('corteza'); n = m.noise(55, 6); t = m.add(m.mul(n, 0.75), m.mul(m.k, -0.35), 0.1); c = m.ramp(t, [(0.12, '#e6bd7c'), (0.36, '#d49a50'), (0.56, top), (0.78, dark)])
    if bars: x, y, z = m.xyz(); w = m.f('SINE', m.mul(m.add(x, m.mul(m.f('SUBTRACT', m.noise(30), 0.5), 0.006)), 620)); c = m.mix(m.mul(m.step(w, 0.2, 0.9), m.step(m.k, 0.5, 0.2), 0.8), c, '#5a2a0e')
    fl = m.mul(m.step(m.noise(240, 4), 0.5, 0.72), m.step(m.noise(26, 3), 0.42, 0.62)); c = m.mix(m.mul(fl, flour), c, '#f3e6cc')
    pit = m.mul(m.step(m.voro(330), 0.3, 0.12), m.step(m.noise(40, 3), 0.45, 0.62)); c = m.mix(m.mul(pit, 0.5), c, dark); return m.done(c, m.f('ADD', 0.42, m.mul(n, 0.25)), m.f('SUBTRACT', m.add(m.mul(n, 0.8), m.mul(m.noise(260, 3), 0.3)), m.mul(pit, 0.3)), 0.0011)
def miga(toast=0.35):
    m = Mat('miga'); v = m.voro(210, v=m.map(scale=(1, 1, 0.8)), feat='SMOOTH_F1', smooth=0.4); v2 = m.voro(520); hole = m.mul(m.step(v, 0.44, 0.12), m.step(m.noise(90), 0.42, 0.6)); n = m.noise(48, 5); c = m.mix(n, '#f4e4bf', '#e8cf9c'); c = m.mix(m.mul(m.step(n, 0.5, 0.75), toast), c, '#c58a44'); c = m.mix(m.mul(hole, 0.55), c, '#b98a50')
    return m.done(c, 0.85, m.f('SUBTRACT', m.add(m.mul(v2, 0.5), m.mul(m.noise(300), 0.4)), m.mul(hole, 0.9)), 0.0012)
def espinaca():
    m = Mat('espinaca'); n = m.noise(95, 6, dist=0.7); b = m.noise(30, 3); c = m.ramp(m.add(m.mul(n, 0.75), m.mul(m.f('SUBTRACT', b, 0.5), 0.5), m.mul(m.k, 0.25)), [(0.2, '#14280c'), (0.4, '#2a4a16'), (0.58, '#456a22'), (0.78, '#7a9038')]); c = m.mix(m.mul(m.step(m.voro(260), 0.2, 0.12), 0.6), c, '#8c3a14'); return m.done(c, m.f('ADD', 0.16, m.mul(n, 0.3)), m.add(n, m.mul(m.noise(280, 4), 0.5)), 0.0016)
def garbanzo(): m = Mat('garbanzo'); n = m.noise(120, 4); c = m.ramp(m.add(m.mul(n, 0.6), m.mul(m.noise(24), 0.4)), [(0.3, '#e3bd78'), (0.5, '#cf9c50'), (0.75, '#a9692a')]); return m.done(c, 0.26, m.add(m.mul(n, 0.4), m.mul(m.noise(420, 3), 0.25)), 0.0005)
def pringue():
    m = Mat('pringue'); f = m.noise(1, 5, v=m.map(scale=(300, 300, 90)), dist=0.8); b = m.noise(26, 3); c = m.ramp(f, [(0.28, '#4a140a'), (0.45, '#8a2f14'), (0.62, '#b8602c'), (0.82, '#dca06a')]); c = m.mix(m.step(b, 0.56, 0.66), c, m.mix(f, '#2a120c', '#5a2c1a')); c = m.mix(m.mul(m.step(m.noise(60, 2), 0.66, 0.74), 0.8), c, '#ecd2ae'); return m.done(c, 0.24, m.add(f, m.mul(m.noise(200), 0.4)), 0.0013)
def jamon():
    m = Mat('jamon'); w = m.wave(38, v=m.map(rot=(0, 0, 0.5)), dist=5, detail=3); n = m.noise(60, 5, dist=0.5); fat = m.mul(m.step(w, 0.86, 0.97), m.step(m.noise(20), 0.42, 0.6)); c = m.ramp(n, [(0.3, '#7a1a14'), (0.5, '#a83222'), (0.72, '#c75a48')]); c = m.mix(m.mul(fat, 0.85), c, '#ecc6a6'); c = m.mix(m.mul(m.step(m.k, 0.3, 0.9), 0.9), c, '#edd3ae'); return m.done(c, 0.25, m.add(n, fat), 0.0005)
def papel(): m = Mat('papel'); n = m.noise(300, 3); return m.done(m.mix(m.noise(20), '#f3f0e6', '#e6e0d0'), 0.9, m.add(m.mul(n, 0.3), m.voro(900)), 0.0002)
def fino(col, rough=0.5, h=200, d=0.0003): m = Mat('fino' + str(col)); return m.done(m.mix(m.noise(40, 5), lerpc(col, '#000000', 0.18), lerpc(col, '#ffffff', 0.12)), rough, m.noise(h, 4), d)

# ------------------------------------------------------------------ pieces
PLATE = [(0, 0.0032), (0.052, 0.003), (0.056, 0), (0.06, 0.002), (0.066, 0.005), (0.092, 0.0135), (0.109, 0.018), (0.1105, 0.0195), (0.109, 0.0208), (0.091, 0.0172), (0.066, 0.0088), (0.058, 0.0066), (0, 0.0062)]
def plate(k=1.0, mat=None, tri=0): V, F = lathe([(r * k, z * k) for r, z in PLATE], 44); return Piece(mesh('plate', V, F), mat or loza(r0=0.11 * k), tri)
def pool(r, z, seed=1, sx=1.0, sy=1.0, mat=None, tri=260, th=0.0022):
    V, F = grid(60, 60); k = []
    for v in V:
        a = math.atan2(v[1], v[0]); q = max(abs(v[0]), abs(v[1])); e = 1 + 0.35 * fb((cos(a), sin(a), 0), 1.1, 3, seed); d = q * e if False else q; v[0], v[1] = cos(a) * q * r * e * sx, sin(a) * q * r * e * sy; h = (1 - q ** 6) ** 0.5 if q < 1 else 0; v[2] = z - 0.0012 + h * th * (1 + 0.5 * fb(v, 60, 2, seed)); k.append(q)
    return Piece(mesh('pool', V, F, 1 - np.array(k)), mat or salsa(), tri)
def medallion(loc, rot, r, th, seed, node, mat, tri=330):
    V, F = cube(22); k = np.zeros(len(V))
    for i, v in enumerate(V):
        u = Vector(v); q = max(abs(u.x), abs(u.y)); a = math.atan2(u.y, u.x); rr = r * (1 + 0.13 * fb((cos(a), sin(a), seed), 1.0, 2, seed)); s = 1 - 0.09 * abs(u.z) ** 5; x, y = cos(a) * q * rr * s, sin(a) * q * rr * s; edge = SM(0.7, 1, q); zz = u.z * th / 2 * (1 - 0.16 * edge * edge); p = Vector((x, y, zz)); n = fb(p, 95, 4, seed); p.z += n * th * 0.13 * (1 if u.z > 0 else 0.3) + 0.1 * th * fb(p, 38, 2, seed + 3); p.x += n * r * 0.03; V[i] = p; k[i] = 0.42 * SM(0.72, 0.98, q) + 0.36 * SM(0.2, 1, abs(u.z)) * (0.6 + 0.8 * fb(p, 30, 3, seed + 9)) + (0.3 if abs(u.z) < 0.9 else 0)
    return Piece(at(mesh('medal', V, F, k), loc, rot), mat, tri, node)
def chip(loc, rot, L, w, seed, node, mat, tri=70, bend=0.06):
    V, F = cube(20); rr = random.Random(seed); b, t = rr.uniform(-1, 1) * bend, rr.uniform(-0.5, 0.5); k = np.zeros(len(V))
    for i, v in enumerate(V):
        x, y, z = v; e = sorted((abs(x), abs(y), abs(z)))[1]; k[i] = (0.25 + 0.55 * abs(fb((x * 2, y, z), 1.3, 2, seed))) * SM(0.78, 1, e) + 0.5 * SM(0.72, 1, abs(x)) * (0.4 + 0.6 * abs(fb((x, y, z), 2, 2, seed + 4))); q = 1 - 0.12 * SM(0.6, 1, e); a = t * x * 0.6; Y, Z = (y * cos(a) - z * sin(a)) * q, (y * sin(a) + z * cos(a)) * q; g = 1 - 0.1 * x * rr.choice([1]) - 0.12 * abs(x) ** 3; p = Vector((x * L / 2, Y * w / 2 * g, Z * w / 2 * g + b * L * (1 - x * x))); n = fb(p, 140, 3, seed); V[i] = p + Vector((0, n * w * 0.09, n * w * 0.09))
    return Piece(at(mesh('chip', V, F, k), loc, rot), mat, tri, node)
def clove(loc, rot, s, seed, node, mat, tri=150):
    V, F = ico(4)
    for i, v in enumerate(V): z = v[2]; t = (z + 1) / 2; q = (1 - 0.72 * SM(0.45, 1, t)) * (1 + 0.05 * sin(math.atan2(v[1], v[0]) * 5)); flat = 0.75 if v[1] < 0 else 1; V[i] = (v[0] * q * 0.5, v[1] * q * 0.5 * flat, z * 0.85 + 0.1 * fb(v, 1.5, 2, seed)); V[i] *= s
    return Piece(at(mesh('clove', V, F), loc, rot), mat, tri, node)
def spread(fn, n, seed): r = random.Random(seed); return [fn(i, r) for i in range(n)]

def solomillo():
    cerd, sal, aj, pat = cerdo(), salsa(), ajo(), patata(); P = [plate(1.0), pool(0.074, 0.0072, 4, 1.0, 0.92, sal)]; z0 = 0.0085
    spots = [(-0.030, 0.026, 0.0), (0.014, 0.034, 0.4), (-0.042, -0.016, 0.9), (0.002, -0.006, 0.2), (0.034, -0.002, -0.5), (-0.012, -0.042, 0.7)]
    for i, (x, y, a) in enumerate(spots): P.append(medallion((x, y, z0 + 0.0065 + (0.006 if i == 3 else 0)), (0.16 * sin(i * 2.1), 0.16 * cos(i * 1.7) + (0.12 if i == 3 else 0), a), 0.0215 + 0.0028 * sin(i * 1.9), 0.0125, 10 + i, f'v0_{[4, 3, 2, 1, 3, 4][i]}', cerd))
    for i, (x, y, z, rz) in enumerate([(-0.018, 0.004, 0.018, 0.4), (0.02, 0.012, 0.0165, 2.2), (-0.026, -0.036, 0.0165, 1.2), (0.026, -0.03, 0.009, 4.0), (-0.055, 0.008, 0.0095, 5.1)]): P.append(clove((x, y, z), (1.35, 0.3 * sin(i), rz), 0.0125 + 0.0014 * cos(i * 3), 30 + i, f'v0_{[2, 3, 4, 9, 9][i]}', aj))
    for i in range(17):
        a = -1.05 + 0.13 * i + 0.4 * sin(i * 7.7); q = 0.053 + 0.013 * cos(i * 2.7); layer = i % 3; P.append(chip((q * cos(a) + 0.012, q * sin(a) - 0.012, 0.0165 + layer * 0.0085 + 0.002 * sin(i)), (0.5 * sin(i * 3.1), 0.22 * sin(i * 1.3) - 0.05, a + 1.57 + 0.8 * sin(i * 4.3)), 0.052 + 0.014 * sin(i * 5.3), 0.0088 + 0.0012 * sin(i * 2.2), 50 + i, f'v0_{1 + i % 4}', pat))
    return P, dict(thumb=(48, 14, 0.98))

def leaf(loc, rot, s, seed, node, mat, tri=22):
    V, F = grid(14, 10); k = []
    for i, v in enumerate(V): x, y = v[0], v[1]; w = (1 - x * x) ** 0.6 * 0.62; z = 0.35 * fb((x, y, 0), 1.6, 3, seed) + 0.25 * abs(y) + 0.12 * sin(x * 5 + seed); V[i] = Vector((x, y * w, z)) * s; k.append(0.8 * (1 - min(1, abs(y) * 5)))
    return Piece(at(mesh('leaf', V, F, k), loc, rot), mat, tri, node)
CAZ = [(0, 0.0035), (0.044, 0.0035), (0.047, 0), (0.052, 0.002), (0.058, 0.009), (0.0635, 0.026), (0.066, 0.034), (0.0655, 0.0368), (0.0625, 0.0365), (0.0595, 0.026), (0.053, 0.011), (0.045, 0.0075), (0, 0.007)]
def cazuela(k=1.0, tri=0, ears=True):
    V, F = lathe([(r * k, z * k) for r, z in CAZ], 40, 0.006); b = barro(); P = [Piece(mesh('caz', V, F), b, tri)]
    if ears:
        for s in (-1, 1): T, G = tube([(s * 0.062 * k, -0.018 * k, 0.03 * k), (s * 0.077 * k, -0.011 * k, 0.034 * k), (s * 0.077 * k, 0.011 * k, 0.034 * k), (s * 0.062 * k, 0.018 * k, 0.03 * k)], 0.0052 * k, 10, 18, 0.8); P.append(Piece(mesh('ear', T, G), b, 90))
    return P
def espinacas():
    es, ga, sal = espinaca(), garbanzo(), salsa('#b5561a', '#6a240c', '#d8782a'); P = cazuela(1.06); P.append(pool(0.056, 0.022, 3, mat=sal, tri=120))
    for q, (cx, cy, rr, node) in enumerate([(0.022, -0.02, 0.034, 'v0_1'), (-0.024, -0.014, 0.036, 'v0_2'), (0.02, 0.022, 0.035, 'v0_3'), (-0.02, 0.024, 0.034, 'v0_4')]):
        V, F = grid(46, 46); k = []
        for v in V: a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); p = Vector((cos(a) * t * rr * (1 + 0.12 * fb((cos(a), sin(a), q), 1.2, 2, q)), sin(a) * t * rr, 0)); h = (1 - t ** 3) * 0.013 * (1 - 0.35 * t); w = Vector((cx + p.x, cy + p.y, 0)); lim = 0.0585 / max(w.length, 0.0585); w *= lim; n = fb(w, 110, 4, q) ; v[0], v[1], v[2] = w.x, w.y, 0.0215 + h + n * 0.0042 + 0.0025 * abs(fb(w, 240, 2, q + 5)); k.append(abs(n))
        P.append(Piece(mesh('mound', V, F, k), es, 520, node)); r = random.Random(q + 3)
        for i in range(9): a, d = r.uniform(0, TAU), r.uniform(0, rr * 0.8); x, y = cx + cos(a) * d, cy + sin(a) * d; s = min(1, 0.05 / max(1e-6, math.hypot(x, y))); P.append(leaf((x * s, y * s, 0.0325 - 0.006 * d / rr + r.uniform(-0.001, 0.002)), (r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.5), r.uniform(0, TAU)), r.uniform(0.008, 0.014), i + q * 20, node, es))
        for i in range(9):
            a, d = r.uniform(0, TAU), rr * (0.15 + 0.75 * r.random()); x, y = cx + cos(a) * d, cy + sin(a) * d; s = min(1, 0.052 / max(1e-6, math.hypot(x, y))); V, F = ico(3)
            for j, v in enumerate(V): b = 0.22 * SM(0.7, 1, v[2]) - 0.1 * SM(0.93, 1, abs(v[0]) if v[2] < 0 else 0); g = 0.09 * math.exp(-(v[0] / 0.16) ** 2) * (1 if v[1] > 0 else 0); V[j] = v * (1 + b - g + 0.05 * fb(v, 1.5, 2, i))
            P.append(Piece(at(mesh('chick', V, F), (x * s, y * s, 0.0335 - 0.005 * d / rr + r.uniform(-0.002, 0.0018)), (r.uniform(0, 6), r.uniform(0, 6), r.uniform(0, 6)), r.uniform(0.0046, 0.0055)), ga, 56, node))
    # two pieces of fried bread, stuck in as sails
    cr = corteza('#c9832f', '#8a4a18', 0)
    for i, (x, y, rz, node) in enumerate([(0.012, 0.03, 0.35, 'v0_2'), (-0.02, 0.034, -0.4, 'v0_4')]):
        V, F = cube(16); k = []
        for v in V: t = (v[2] + 1) / 2; w = 1 - 0.86 * t; e = max(abs(v[0]), abs(v[2])); p = Vector((v[0] * 0.021 * w, v[1] * 0.0042, (t - 0.25) * 0.046)); n = fb(p, 150, 3, i); v[:] = p + Vector((n * 0.001, n * 0.0018, n * 0.001)); k.append(0.9 - SM(0.6, 1, e))
        P.append(Piece(at(mesh('frito', V, F, k), (x, y, 0.034), (-0.25, 0.12 * (1 - 2 * i), rz)), cr, 130, node))
    return P, dict(thumb=(44, 12, 0.94))

def bun(L, W, H, top, seed, crust, crumb, flat=0.0):
    """Half a roll: crust outside, crumb on the cut face. top: the upper half, else the lower."""
    V, F = cube(30); k = np.zeros(len(V)); s = 1 if top else -1; idx = [0] * len(F)
    for i, v in enumerate(V):
        x, y, z = v; a = math.atan2(y, x); q = max(abs(x), abs(y)); X, Y = cos(a) * q, sin(a) * q; t = (z * s + 1) / 2; dome = (max(0, 1 - q ** (2.6 + 2 * flat))) ** (0.5 - 0.22 * flat); rim = 1 - 0.05 * (1 - t) ** 2; p = Vector((X * L / 2 * rim, Y * W / 2 * rim, s * (0.0 + t * (0.3 * H + 0.7 * H * dome))))
        if q > 0.94: p.z = s * t * 0.3 * H; p.x *= 1 + 0.05 * sin(PI * t); p.y *= 1 + 0.05 * sin(PI * t)
        n = fb(p, 36, 4, seed); p += Vector((X, Y, s * t)) * n * 0.0016; p.z += (0.0009 * fb(p, 170, 2, seed) if t < 0.02 else 0); V[i] = p; k[i] = 1 - t * (0.4 + 0.6 * dome)
    zs = V[:, 2] * s; o = mesh('bun', V, F, k); o.data.materials.append(crust.m); o.data.materials.append(crumb.m)
    for f in o.data.polygons: f.material_index = 1 if all(zs[v] < 0.0012 for v in f.vertices) else 0
    p = Piece(o, None, 0); p.mats = [crust, crumb]; return o
def again(o, kfn=None):
    n = len(o.data.vertices); co = np.empty(n * 3, 'f'); o.data.vertices.foreach_get('co', co); o.data.attributes['rest'].data.foreach_set('vector', co)
    if kfn: c = co.reshape(-1, 3); o.data.attributes['k'].data.foreach_set('value', np.array([kfn(v) for v in c], 'f'))
    o.data.shade_smooth(); return o
def shreds(L, W, h, n, seed, mats, r0=0.0021):
    """A layer of pulled meat: threads lying on one another, a few hanging out."""
    r = random.Random(seed); V, F = [], []
    for i in range(n):
        x, y = r.uniform(-1, 1), r.uniform(-1, 1); q = max(1, math.hypot(x, y)); x, y = x / q * L * 0.5, y / q * W * 0.5; a = r.uniform(0, TAU); l = r.uniform(0.008, 0.02); z = r.uniform(0.15, 0.9) * h; b = r.uniform(-0.004, 0.004)
        t, g = tube([(x - cos(a) * l / 2, y - sin(a) * l / 2, z - 0.001), (x - sin(a) * b, y + cos(a) * b, z + 0.001), (x + cos(a) * l / 2, y + sin(a) * l / 2, z - 0.0015)], lambda u, q=r.uniform(0.7, 1.4): r0 * q * (0.55 + 0.45 * sin(PI * u)), 7, 8); o = len(V); V += [Vector(v) + Vector((0, 0, 0.0006 * fb(v, 300, 2, i))) for v in t]; F += [tuple(o + j for j in f) for f in g]
    core, G = cube(14); o = len(V)
    for v in core: a = math.atan2(v[1], v[0]); q = max(abs(v[0]), abs(v[1])); p = Vector((cos(a) * q * L * 0.47, sin(a) * q * W * 0.47, (v[2] + 1) / 2 * h * 0.85)); V.append(p + Vector((cos(a), sin(a), 0.6)) * 0.0028 * fb(p, 170, 3, seed))
    F += [tuple(o + j for j in f) for f in G]; return mesh('carne', V, F)
def roll(parts, bites, node_of, crumb):
    """Whole, bitten once, bitten twice: each state is its own set of meshes. parts: fn() -> [(object, mats, tris, kfn)] in the roll's own place; bites: list of lists of (x, y, r, yaw)."""
    P = []
    for i, B in enumerate(bites):
        for o, mats, tri, kfn, inner in parts():
            if not o.data.materials: o.data.materials.append(mats[0].m)
            for j, (x, y, r, yaw) in enumerate(B): bite(o, (x, y, 0.012), r, 6, 5 + i + j, inner, 2.5, yaw)
            if B: again(o, kfn)
            p = Piece(o, None, int(tri * (1 if i == 0 else 0.8 if i == 1 else 0.55)), node_of(i)); p.mats = mats; P.append(p)
    return P
def plate_top(r, k=1.0):
    """Height of the upper face of the plate at a radius: what lies on it has to follow it."""
    top = [(q[0] * k, q[1] * k) for q in PLATE]; i = max(range(len(top)), key=lambda j: top[j][0]); up = sorted(top[i:]); return float(np.interp(r, [q[0] for q in up], [q[1] for q in up]))
def napkin(s=0.068, z=0.0, seed=2, k=1.0):
    V, F = grid(44, 44); s = min(s, 0.07)
    for v in V: x, y = v[0], v[1]; e = max(abs(x), abs(y)); r = math.hypot(x, y) * s; v[:] = (x * s, y * s, plate_top(r, k) + 0.0011 + 0.0012 * (1 + fb((x, y, 0), 1.4, 3, seed)) * SM(0.2, 0.7, e) + 0.0022 * abs(sin(x * 9 + y * 2)) * SM(0.55, 1, e) + 0.004 * SM(1.15, 1.42, math.hypot(x, y)))
    return at(mesh('papel', V, F), (0, 0, 0), (0, 0, 0.5))
def pringa():
    cru, mig, pri, pat = corteza('#bf7630', '#7c4218', 0.45), miga(0.25), pringue(), patata(); L, W, H = 0.098, 0.058, 0.024; hb, hm = 0.013, 0.0115
    def parts():
        b = bun(L, W, hb, False, 3, cru, mig, 0.8); at(b, (0, 0, hb)); again(b, kb); m = shreds(L * 0.97, W * 0.98, hm, 64, 8, None); at(m, (0, 0, hb - 0.001)); again(m); t = bun(L * 0.98, W * 0.97, H, True, 4, cru, mig, 0.1); at(t, (0.001, -0.001, hb + hm - 0.002), (0.05, 0.02, 0.03)); again(t, kt); return [(b, [cru, mig], 420, kb, mig), (m, [pri], 1150, None, pri), (t, [cru, mig], 520, kt, mig)]
    kb = lambda v: 0.25 + 0.6 * (v[2] / hb); kt = lambda v: 1 - SM(0, 1, (v[2] - hb - hm) / H); st = [[], [(0.044, 0.004, 0.022, PI)], [(0.044, 0.004, 0.022, PI), (0.024, -0.016, 0.022, PI * 0.9), (0.02, 0.018, 0.02, PI * 1.12)]]
    P = roll(parts, st, lambda i: f'r{[0, 1, 2][i]}_{[1, 2, 4][i]}', mig)
    for p in P: at(p.o, (-0.006, 0.006, 0.0078), (0, 0, 0.42))
    P = [plate(0.96), Piece(napkin(), papel(), 330)] + P
    for i in range(7): P.append(chip((0.045 + 0.012 * sin(i * 2.2), -0.04 + 0.011 * cos(i * 3.1), 0.0135 + 0.0055 * (i % 3)), (0.4 * sin(i), 0.15 * cos(i * 2), i * 1.3), 0.034 + 0.006 * sin(i * 3), 0.0078, 90 + i, f'v0_{1 + i % 4}', pat, 60))
    return P, dict(thumb=(30, 24, 0.92), views=[(28, 18, 0.72, 0), (14, -20, 0.5, 0), (32, 40, 0.6, 1), (32, 40, 0.6, 2)])
def mantecaito():
    cru, mig, cer, jam, pat, sal = corteza('#b86c28', '#6e3812', 0.1, True), miga(0.6), cerdo(), jamon(), patata(), salsa(); L, W, H = 0.09, 0.068, 0.019; hb = 0.011
    def parts():
        out = []; b = bun(L, W, hb, False, 13, cru, mig, 0.9); at(b, (0, 0, hb)); again(b, kb); out.append((b, [cru, mig], 380, kb, mig))
        for i, (x, y) in enumerate([(-0.022, 0.004), (0.02, -0.003)]): m = medallion((x, y, hb + 0.005), (0.05, 0.06 - 0.12 * i, 0.4 * i), 0.029, 0.0105, 20 + i, '', cer); out.append((m.o, [cer], 330, None, cer))
        V, F = grid(60, 40); k = []
        for v in V: x, y = v[0], v[1]; e = max(abs(x), abs(y)); q = 1 + 0.1 * fb((x, y, 2), 1.2, 3, 3); v[:] = (x * L * 0.51 * q, y * W * 0.56 * q, hb + 0.0118 + 0.0022 * sin(x * 7 + y * 3) + 0.0018 * fb((x, y, 0), 2.2, 3, 6) - 0.009 * SM(0.8, 1.05, abs(y)) - 0.004 * SM(0.85, 1.05, abs(x))); k.append(SM(0.93, 1.0, -y))
        j = mesh('jamon', V, F, k); apply(j, 'SOLIDIFY', thickness=0.0012); out.append((j, [jam], 420, None, jam)); t = bun(L * 0.99, W * 0.97, H, True, 14, cru, mig, 0.5); at(t, (0, 0, hb + 0.0132), (0.04, -0.02, -0.02)); again(t, kt); out.append((t, [cru, mig], 520, kt, mig)); return out
    kb = lambda v: 0.25 + 0.6 * (v[2] / hb); kt = lambda v: 1 - SM(0, 1, (v[2] - hb - 0.013) / H); st = [[], [(0.04, 0.0, 0.023, PI)], [(0.04, 0.0, 0.023, PI), (0.018, -0.022, 0.022, PI * 0.88), (0.016, 0.02, 0.022, PI * 1.12)]]
    P = roll(parts, st, lambda i: f'r{[0, 1, 2][i]}_{[1, 2, 4][i]}', mig)
    for p in P: at(p.o, (-0.012, 0.01, 0.0072), (0, 0, 0.3))
    P = [plate(1.02), pool(0.05, 0.0066, 7, 1.1, 0.8, sal, 200)] + P
    for i in range(12): a = -1.0 + 0.16 * i; P.append(chip((0.058 * cos(a) - 0.002 + 0.006 * sin(i * 5), 0.055 * sin(a) - 0.012, 0.0145 + 0.0072 * (i % 3)), (0.45 * sin(i * 2.3), 0.2 * cos(i * 2), a + 1.57 + 0.7 * sin(i * 3.7)), 0.046 + 0.01 * sin(i * 3), 0.0084, 120 + i, f'v0_{1 + i % 4}', pat, 60))
    return P, dict(thumb=(32, 20, 0.95), views=[(30, 18, 0.72, 0), (14, -10, 0.5, 0), (32, 40, 0.6, 1), (32, 40, 0.6, 2)])

# ------------------------------------------------------------------ the rest of the board
def rebozado(a='#e0a040', b='#a8641c', dark='#6e3a10', wet=0.0):
    """Flour and egg out of hot oil: blisters, a crumb of batter, darker where it stands proud."""
    m = Mat('rebozado'); n = m.noise(90, 6, dist=0.4); v = m.voro(210, feat='SMOOTH_F1', smooth=0.5); c = m.ramp(m.add(m.mul(n, 0.8), m.mul(m.k, 0.35)), [(0.24, lerpc(a, '#ffffff', 0.25)), (0.42, a), (0.62, b), (0.86, dark)]); c = m.mix(m.mul(m.step(m.noise(300, 3), 0.62, 0.7), 0.5), c, '#f0cf8a')
    return m.done(c, m.f('ADD', 0.36 - wet, m.mul(n, 0.3)), m.add(m.mul(n, 0.7), m.mul(v, 0.8)), 0.0016)
def crema(col, col2, spots=None, rough=0.2, sc=60, depth=0.0008):
    m = Mat('crema' + col[1:]); n = m.noise(sc, 5, dist=0.8); c = m.mix(n, col, col2)
    for i, (q, size, amount) in enumerate(spots or []): c = m.mix(m.mul(m.step(m.voro(size, v=m.map(loc=(i * 0.31, 0, 0))), 0.24, 0.17), m.step(m.noise(33 + i * 9, 2), 0.62 - amount, 0.68 - amount)), c, q)
    return m.done(c, m.f('ADD', rough, m.mul(n, 0.18)), n, depth)
def verde(a='#3d6a24', b='#1f4214'): m = Mat('verde' + a[1:]); n = m.noise(80, 5); return m.done(m.mix(n, a, b), 0.3, m.add(n, m.mul(m.noise(300, 3), 0.4)), 0.0008)
def pan_frito(): return corteza('#c9832f', '#8a4a18', 0)

def blob(r, seed, amp=0.18, f=1.3, flat=1.0, sub=4):
    V, F = ico(sub); k = []
    for i, v in enumerate(V): n = fb(v, f, 4, seed); q = 1 + amp * n; k.append(0.5 + n); V[i] = Vector((v[0] * q, v[1] * q, v[2] * q * flat)) * r
    return V, F, np.clip(k, 0, 1)
def mound(cx, cy, rr, h, z, seed, mat, node='v0_9', tri=420, rough=0.003, f=90, pw=2.2, n=44, lim=None):
    V, F = grid(n, n); k = []
    for v in V:
        a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); e = 1 + 0.14 * fb((cos(a), sin(a), seed), 1.2, 3, seed); p = Vector((cx + cos(a) * t * rr * e, cy + sin(a) * t * rr * e, 0))
        if lim and p.length > lim: p *= lim / p.length
        q = fb(p, f, 4, seed); v[0], v[1], v[2] = p.x, p.y, z + (1 - t ** pw) * h + q * rough * (1 - t ** 6); k.append(0.5 + q)
    return Piece(mesh('mound', V, F, np.clip(k, 0, 1)), mat, tri, node)
def cube_bits(n, cx, cy, rr, z, s, mat, node, seed, h=0.0, tri=36):
    r = random.Random(seed); P = []
    for i in range(n):
        a, d = r.uniform(0, TAU), rr * math.sqrt(r.random()); V, F = cube(6); V = V * np.array([s, s * r.uniform(0.7, 1), s * r.uniform(0.6, 1)]) * 0.5
        P.append(Piece(at(mesh('dado', V, F), (cx + cos(a) * d, cy + sin(a) * d, z + h * (1 - (d / rr) ** 2)), (r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.6), r.uniform(0, 6))), mat, tri, node))
    return P

def adobo():
    """Dogfish out of its marinade, floured and fried: rough cubes on a sheet of brown paper."""
    m, pa, li = rebozado('#e2a448', '#b06a20', '#70380f'), papel(), crema('#e8cf4a', '#dcb92c', rough=0.3); P = [plate(1.0), Piece(napkin(0.082, 0.0066, 5), pa, 330)]; r = random.Random(4); spots = [(-0.036, 0.02, 0), (-0.008, 0.034, 0), (0.026, 0.028, 0), (0.042, -0.004, 0), (0.018, -0.03, 0), (-0.016, -0.034, 0), (-0.042, -0.012, 0), (0.002, 0.002, 0), (-0.018, 0.012, 1), (0.016, 0.012, 1), (0.018, -0.012, 1), (-0.014, -0.014, 1), (0.0, 0.0, 2)]
    for i, (x, y, l) in enumerate(spots):
        V, F = cube(18); k = []; sx, sy, sz = (r.uniform(0.0105, 0.0145) for _ in range(3)); sz *= 0.85
        for j, v in enumerate(V): u = Vector(v).normalized(); q = Vector(v).lerp(u * 1.18, 0.62); n = fb(q, 1.25, 5, i); w = fb(q, 5, 3, i + 9); q *= 1 + 0.26 * n + 0.07 * w; V[j] = (q.x * sx, q.y * sy, q.z * sz); k.append(0.5 + 0.9 * w)
        P.append(Piece(at(mesh('taco', V, F, np.clip(k, 0, 1)), (x, y, 0.02 + l * 0.0155), (r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.5), r.uniform(0, 6))), m, 230, f'v0_{[4, 4, 3, 3, 9, 4, 2, 9, 2, 1, 3, 1, 1][i] if i not in (4, 7) else 4}'))
    V, F = [], []
    for i in range(33):
        for a in range(17): t = a / 16 * PI; q = i / 32 * PI - PI / 2; V.append((0.019 * cos(q) * cos(t) * 1.15, 0.017 * cos(q) * sin(t), 0.017 * sin(q)))
    F = [[i * 17 + a, i * 17 + a + 1, (i + 1) * 17 + a + 1, (i + 1) * 17 + a] for i in range(32) for a in range(16)]; P.append(Piece(at(mesh('limon', V, F), (0.056, 0.05, 0.022), (0.3, 0.1, 2.4)), li, 150)); return P, dict(thumb=(46, 12, 0.98))
def tortillitas():
    """Lace of chickpea flour with tiny shrimps in it."""
    m, pa, ca = rebozado('#e9ae48', '#c07c22', '#7a4210'), papel(), crema('#e2896a', '#c55c42', rough=0.3); P = [plate(1.02), Piece(napkin(0.085, 0.0066, 8), pa, 330)]; r = random.Random(9)
    for q, (x, y, z, rz, tilt, node) in enumerate([(-0.026, 0.016, 0.0135, 0.4, 0.02, 'v0_4'), (0.03, 0.02, 0.0135, 2.0, -0.03, 'v0_3'), (0.008, -0.026, 0.0185, 4.0, 0.12, 'v0_2'), (-0.004, 0.012, 0.0265, 1.0, 0.1, 'v0_1')]):
        V, F = grid(64, 64); k = []; holes = [(r.uniform(-0.75, 0.75), r.uniform(-0.75, 0.75), r.uniform(0.04, 0.1)) for _ in range(17)]; bad = set()
        for i, v in enumerate(V):
            X, Y = v[0], v[1]; a = math.atan2(Y, X); t = max(abs(X), abs(Y)); e = 1 + 0.3 * fb((cos(a), sin(a), q), 2.1, 4, q); p = Vector((cos(a) * t * e, sin(a) * t * e, 0)); n = fb(p, 3.2, 5, q)
            for hx, hy, hr in holes:
                if (p.x - hx) ** 2 + (p.y - hy) ** 2 < hr * hr: bad.add(i)
            v[:] = (p.x * 0.036, p.y * 0.036, 0.0028 * n + 0.0035 * t * t + 0.0018 * fb(p, 9, 3, q)); k.append(0.45 + n * 0.8 + 0.3 * SM(0.8, 1, t))
        F = [f for f in F if not any(i in bad for i in f)]; o = mesh('tortilla', V, F, np.clip(k, 0, 1)); apply(o, 'SOLIDIFY', thickness=0.0022, offset=0); P.append(Piece(at(o, (x, y, z), (tilt, tilt * 0.6, rz)), m, 760, node))
        for i in range(9): a, d = r.uniform(0, TAU), r.uniform(0.004, 0.027); T, G = tube([(-0.0045, 0, 0), (-0.0015, 0.0022, 0.0006), (0.002, 0.0018, 0.0004), (0.0042, -0.0012, 0)], lambda u: 0.0011 * (1 - 0.6 * u), 7, 9); P.append(Piece(at(mesh('camaron', T, G), (x + cos(a) * d, y + sin(a) * d, z + 0.0026 + 0.003 * (d / 0.036) ** 2 + tilt * d * sin(a) * 0.8), (0, 0, r.uniform(0, 6)), 1.15), ca, 26, node))
    return P, dict(thumb=(52, 10, 0.96))
def salmorejo():
    """A cold bowl the colour of a sunset, with egg, ham and a thread of oil."""
    ba, so, hu, ye, ja, ac = barro('#a2562e', '#6a3018', 0.14), crema('#ea8458', '#e06a3c', rough=0.16, sc=38, depth=0.0005), crema('#fbf6ea', '#efe6d2', rough=0.35), crema('#f2b63a', '#e59a24', rough=0.6), jamon(), crema('#c9b52c', '#a48e14', rough=0.03)
    P = [Piece(mesh('bol', *lathe([(0, 0.004), (0.03, 0.004), (0.033, 0), (0.037, 0.002), (0.05, 0.014), (0.064, 0.036), (0.068, 0.046), (0.0665, 0.048), (0.0635, 0.0465), (0.058, 0.035), (0.044, 0.015), (0, 0.0085)], 44, 0.004)), ba, 0)]
    for i, (z, r, node) in enumerate([(0.0385, 0.0595, 'v0_1'), (0.031, 0.0545, 'v1_2'), (0.0235, 0.0495, 'v2_3'), (0.0165, 0.043, 'v3_9')]):
        V, F = grid(50, 50)
        for v in V: a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); w = 0.0009 * sin(t * 15 + a * 1.0) * (1 - t); v[:] = (cos(a) * t * r, sin(a) * t * r, z + w + 0.0012 * SM(0.9, 1, t))
        P.append(Piece(mesh('sopa', V, F), so, 210, node))
    P += cube_bits(17, 0.012, 0.01, 0.017, 0.0415, 0.0068, hu, 'v0_1', 3, 0.004) + cube_bits(8, 0.014, 0.012, 0.015, 0.0435, 0.006, ye, 'v0_1', 5, 0.003) + cube_bits(15, -0.018, -0.008, 0.015, 0.0412, 0.0062, ja, 'v0_1', 7, 0.0035) + cube_bits(7, 0.0, 0.0, 0.02, 0.0338, 0.0062, hu, 'v1_2', 8) + cube_bits(6, -0.006, -0.004, 0.02, 0.0338, 0.006, ja, 'v1_2', 9)
    r = random.Random(6)
    for i in range(15):
        a, d, w = 3.3 + i * 0.235 + r.uniform(-0.05, 0.05), 0.04 + 0.006 * sin(i * 1.7), r.uniform(0.0022, 0.0058); V, F, k = blob(w, i, 0.22, 1.1, 0.16, 3); P.append(Piece(at(mesh('aceite', V, F), (cos(a) * d, sin(a) * d, 0.0389), (0, 0, a + 1.57), (1.9, 1, 1)), ac, 40, 'v0_1'))
    return P, dict(thumb=(46, 10, 0.98))
def ensaladilla():
    """Potato, prawns and mayonnaise, with little bread sticks planted in it."""
    ma, za, gu, gam, pim, pic = crema('#f6ebcb', '#ecd9a6', [('#e07a2c', 95, 0.1), ('#6f9a3a', 120, 0.08)], 0.2, 70, 0.0016), crema('#e07a2c', '#c65f1a', rough=0.3), verde('#6f9a3a', '#4f7a26'), crema('#f0a088', '#dd6f55', rough=0.25), crema('#c22a18', '#8f160c', rough=0.16), corteza('#cf9040', '#8e5420', 0.3)
    P = [plate(0.94), mound(0, 0, 0.05, 0.034, 0.007, 3, ma, 'v0_1', 620, 0.0042, 75), mound(-0.006, 0.006, 0.042, 0.026, 0.007, 4, ma, 'v1_2', 420, 0.004, 75), mound(-0.01, 0.012, 0.033, 0.018, 0.007, 5, ma, 'v2_3', 320, 0.004, 80), mound(-0.012, 0.014, 0.022, 0.011, 0.007, 6, ma, 'v3_4', 200, 0.0035, 85)]
    r = random.Random(2)
    for i in range(12): a, d = r.uniform(0, TAU), 0.041 * math.sqrt(r.random()); P += cube_bits(1, cos(a) * d, sin(a) * d, 0.0001, 0.008 + 0.034 * (1 - (d / 0.05) ** 2.2), 0.0062, za if i % 2 else gu, 'v0_1', 20 + i)
    for i, (a, d) in enumerate([(0.4, 0.02), (2.5, 0.022), (4.6, 0.021), (5.6, 0.008)]): T, G = tube([(-0.009, -0.003, -0.001), (-0.004, 0.006, 0.0015), (0.005, 0.0062, 0.002), (0.0095, -0.002, 0), (0.0062, -0.0075, -0.002)], lambda u: 0.0043 * (1 - 0.62 * u) + 0.0004 * abs(sin(u * 20)), 10, 24); P.append(Piece(at(mesh('gamba', T, G), (cos(a) * d, sin(a) * d, 0.013 + 0.034 * (1 - (d / 0.05) ** 2.2)), (0.25 * sin(a), 0.2, a)), gam, 110, f'v0_1'))
    for i in range(3): a = i * 2.1 + 0.9; T, G = tube([(cos(a) * 0.004, sin(a) * 0.004, 0.0435), (cos(a) * 0.018, sin(a) * 0.018, 0.0415), (cos(a) * 0.034, sin(a) * 0.034, 0.0285)], 0.0026, 8, 16, 0.4); P.append(Piece(mesh('pim', T, G), pim, 50, 'v0_1'))
    for i in range(5): a, h = -0.6 + i * 0.42, 0.036; x, y = cos(a) * 0.036, sin(a) * 0.036; T, G = tube([(x * 0.7, y * 0.7, 0.016), (x * 1.25, y * 1.25, 0.034), (x * 1.72, y * 1.72, 0.05)], lambda u, i=i: 0.0042 * (1 + 0.12 * sin(u * 9 + i)) * (0.7 + 0.3 * sin(PI * min(1, u * 1.05))), 10, 14); P.append(Piece(mesh('pico', T, G), pic, 70, f'v0_{[1, 2, 3, 4, 4][i]}'))
    return P, dict(thumb=(36, 14, 0.96))
def torrijas():
    """Bread in wine, egg and honey."""
    m = Mat('torrija'); n = m.noise(70, 6, dist=0.5); v = m.voro(180, feat='SMOOTH_F1', smooth=0.4); c = m.ramp(m.add(m.mul(n, 0.7), m.mul(m.k, 0.5)), [(0.2, '#f0c266'), (0.42, '#d8923a'), (0.64, '#a85c1c'), (0.88, '#5e2c0c')]); tm = m.done(c, m.f('ADD', 0.1, m.mul(n, 0.2)), m.add(m.mul(v, 0.8), n), 0.0014); mi, ca = crema('#d98a1c', '#a85a0c', rough=0.04), fino('#7a4420', 0.6); P = [plate(1.0), pool(0.068, 0.0072, 14, 1.1, 0.8, mi, 220)]
    for q, (x, y, z, rx, ry, rz, node) in enumerate([(-0.022, 0.006, 0.0175, 0, 0, 0.35, 'v0_4'), (0.022, -0.012, 0.024, 0.0, 0.24, 0.6, 'v0_2')]):
        V, F = cube(26); k = []
        for j, w in enumerate(V): X, Y, Z = w; a = math.atan2(Y, X); t = max(abs(X), abs(Y)); e = 1 - 0.06 * abs(Z) ** 4; p = Vector((cos(a) * t * 0.045 * e, sin(a) * t * 0.029 * e, Z * 0.0095 * (1 - 0.22 * t ** 5))); n1 = fb(p, 60, 4, q); p.z += n1 * 0.0018; p.x += n1 * 0.0012; V[j] = p; k.append(0.35 * SM(0.8, 1, t) + 0.35 + 0.4 * n1)
        P.append(Piece(at(mesh('torrija', V, F, np.clip(k, 0, 1)), (x, y, z), (rx, ry, rz)), tm, 560, node))
    r = random.Random(3)
    for i in range(4): V, F, k = blob(0.0032, i, 0.1); P.append(Piece(at(mesh('gota', V, F), (r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), 0.0085)), mi, 40))
    T, G = [], []
    for i in range(41): a = i / 40 * 9; rr = 0.0052 - 0.0032 * i / 40; T += [Vector((-0.03, cos(a) * rr, sin(a) * rr * 0.9)), Vector((0.03, cos(a) * rr, sin(a) * rr * 0.9))]
    G = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(40)]; o = mesh('canela', T, G); apply(o, 'SUBSURF', levels=1); apply(o, 'SOLIDIFY', thickness=0.0009); P.append(Piece(at(o, (0.012, 0.045, 0.0165), (0, 0, 0.25)), ca, 190)); return P, dict(thumb=(44, 14, 0.98))
def serranito():
    """Pork, ham, a fried green pepper and tomato in a long roll."""
    cru, mig, cer, jam, pat, pi, to = corteza('#c07a32', '#7a4216', 0.5), miga(0.4), cerdo(), jamon(), patata(), verde('#4e7a26', '#24461a'), crema('#cf3a20', '#a01f10', [('#f0c060', 160, 0.14)], 0.12); L, W, H = 0.122, 0.058, 0.021; hb = 0.012; kb = lambda v: 0.25 + 0.6 * (v[2] / hb); kt = lambda v: 1 - SM(0, 1, (v[2] - hb - 0.016) / H)
    def parts():
        out = []; b = bun(L, W, hb, False, 23, cru, mig, 0.7); at(b, (0, 0, hb)); again(b, kb); out.append((b, [cru, mig], 400, kb, mig))
        for i, x in enumerate((-0.032, 0.003, 0.036)): m = medallion((x, 0.001 * i, hb + 0.0042), (0.03, 0.05 - 0.05 * i, 0.4 * i), 0.0265, 0.0085, 40 + i, '', cer); out.append((m.o, [cer], 230, None, cer))
        for i, x in enumerate((-0.03, 0.022)):
            V, F = lathe([(0, -0.002), (0.0225, -0.002), (0.0235, 0), (0.0225, 0.002), (0, 0.002)], 36, 0.03, i); o = mesh('tomate', V, F); at(o, (x, -0.007, hb + 0.0108), (0.05, 0.03, 0)); out.append((o, [to], 120, None, to))
        V, F = grid(70, 34); k = []
        for v in V: x, y = v[0], v[1]; q = 1 + 0.1 * fb((x, y, 2), 1.4, 3, 8); v[:] = (x * L * 0.49 * q, y * W * 0.56 * q, hb + 0.0142 + 0.0022 * sin(x * 9 + y * 3) + 0.0015 * fb((x, y, 0), 2.4, 3, 6) - 0.009 * SM(0.8, 1.05, abs(y))); k.append(SM(0.93, 1.0, -y))
        j = mesh('jamon', V, F, k); apply(j, 'SOLIDIFY', thickness=0.0012); out.append((j, [jam], 380, None, jam))
        T, G = tube([(-0.066, -0.004, hb + 0.0165), (-0.03, 0.004, hb + 0.0185), (0.012, -0.004, hb + 0.0182), (0.05, 0.006, hb + 0.0175), (0.07, 0.002, hb + 0.0155)], lambda u: 0.0105 * (0.35 + 0.65 * min(1, u * 5)) * (1 - 0.55 * u) * (1 + 0.1 * sin(u * 17)), 18, 50, 0.42); o = mesh('pimiento', T, G); out.append((o, [pi], 230, None, pi))
        t = bun(L * 0.99, W * 0.97, H, True, 24, cru, mig, 0.2); at(t, (0, 0, hb + 0.0185), (0.05, 0, -0.01)); again(t, kt); out.append((t, [cru, mig], 460, kt, mig)); return out
    st = [[], [(0.057, 0.0, 0.024, PI)], [(0.057, 0.0, 0.024, PI), (0.032, -0.018, 0.022, PI * 0.9), (0.03, 0.019, 0.022, PI * 1.1)]]; P = roll(parts, st, lambda i: f'r{[0, 1, 2][i]}_{[1, 2, 4][i]}', mig)
    for p in P: at(p.o, (-0.004, 0.012, 0.0074), (0, 0, 0.32))
    P = [plate(1.06)] + P
    for i in range(12): a = -1.35 + 0.17 * i; P.append(chip((0.05 * cos(a) + 0.004, 0.05 * sin(a) - 0.008, 0.0145 + 0.0072 * (i % 3)), (0.45 * sin(i * 2.3), 0.2 * cos(i * 2), a + 1.57 + 0.7 * sin(i * 3.7)), 0.046 + 0.01 * sin(i * 3), 0.0084, 160 + i, f'v0_{1 + i % 4}', pat, 60))
    return P, dict(thumb=(32, 18, 0.95), views=[(30, 18, 0.72, 0), (14, -10, 0.5, 0), (32, 40, 0.6, 1), (32, 40, 0.6, 2)])
def boquerones():
    """Anchovies floured and fried whole, held by the tail, in a cone of brown paper."""
    m, pa = rebozado('#f0cc84', '#d69c4a', '#96602a'), Mat('estraza'); n = pa.noise(260, 4); pa.done(pa.mix(m_step(pa), pa.mix(pa.noise(22, 4), '#c9a472', '#b58c58'), '#8a6234'), 0.85, pa.add(n, pa.mul(pa.noise(18, 2), 0.7)), 0.0006); P = []; V, F = [], []; N, K = 72, 26
    for i in range(N + 1):
        a = i / N * TAU * 1.12
        for j in range(K + 1): t = j / K; r = 0.004 + 0.036 * t + 0.0008 * a; z = 0.118 * t + (0.013 * sin(a * 1.0 + 0.6) + 0.004 * fb((cos(a), sin(a), 0), 2, 2, 3)) * t ** 3; w = 1 + 0.03 * fb((cos(a) * 2, sin(a) * 2, t * 3), 1.2, 3, 1); V.append((cos(a) * r * w, sin(a) * r * w, z))
    F = [[i * (K + 1) + j, (i + 1) * (K + 1) + j, (i + 1) * (K + 1) + j + 1, i * (K + 1) + j + 1] for i in range(N) for j in range(K)]; o = mesh('cucurucho', V, F); apply(o, 'SOLIDIFY', thickness=0.0007); tilt = (0, 0, 0); P.append(Piece(o, pa, 620)); r = random.Random(6)
    for i in range(15):
        a = i * 2.4; d = 0.026 * math.sqrt((i + 0.4) / 15); L = r.uniform(0.074, 0.088); c = r.uniform(-1, 1); n, K = 34, 16; T, G, k = [], [], []
        for q in range(n + 1):
            u = q / n; x = (u - 0.5) * L; bend = c * 0.006 * sin(u * PI); body = SM(0, 0.16, u) ** 0.6 * (1 - 0.74 * SM(0.42, 0.84, u)); fan = SM(0.85, 0.98, u); ry = 0.0078 * body * (1 - fan) + fan * 0.0072; rz = 0.005 * body * (1 - fan) + fan * 0.00095
            for w in range(K): t = w / K * TAU; y = cos(t) * ry; T.append([x - fan * 0.0042 * (1 - min(1, abs(cos(t)) * 1.25)) * SM(0.9, 1, u), y + bend, sin(t) * rz]); k.append(0.3 + 0.45 * SM(0.9, 1.0, u) + 0.3 * SM(0.12, 0.0, u) + 0.35 * max(0, fb((x, y, sin(t) * rz), 150, 3, i)))
        G = [(q * K + w, q * K + (w + 1) % K, (q + 1) * K + (w + 1) % K, (q + 1) * K + w) for q in range(n) for w in range(K)] + [tuple(range(K))[::-1], tuple(n * K + w for w in range(K))]; T = np.array(T)
        for q, v in enumerate(T): e = fb(v, 190, 4, i) * 0.0011 * (1 - 0.6 * (q // K > n * 0.88)); v += np.array([0, e, e])
        lean = 0.12 + 0.62 * d / 0.026; o = mesh('boqueron', T, G, np.clip(k, 0, 1)); at(o, (0, 0, 0), (r.uniform(0, 6), 0, 0)); at(o, (0, 0, 0), (0, -PI / 2 + lean * 0.75, 0)); at(o, (cos(a) * d * 1.05, sin(a) * d * 1.05, 0.114 + r.uniform(-0.01, 0.01)), (0, 0, a)); P.append(Piece(o, m, 190, f'v0_{[4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1][i]}'))
    return P, dict(thumb=(28, 20, 0.98))
def m_step(m): return m.mul(m.step(m.noise(26, 4), 0.55, 0.68), 0.75)
def jamon_colgado():
    """A whole ham on its rope, black hoof up; 0 is the hook."""
    m = Mat('pata'); x, y, z = m.xyz(); n = m.noise(14, 6, dist=0.6); f = m.noise(60, 5); c = m.ramp(m.add(m.mul(n, 0.7), m.mul(f, 0.3)), [(0.25, '#d6a45c'), (0.42, '#b4742e'), (0.58, '#7e4418'), (0.8, '#44200c')]); mo = m.mul(m.step(m.noise(22, 5), 0.55, 0.68), 0.45); c = m.mix(mo, c, '#c8c0a4'); c = m.mix(m.step(z, -0.105, -0.075), c, '#17120f'); c = m.mix(m.mul(m.step(m.k, 0.35, 0.75), 0.85), c, '#e2c48c'); pm = m.done(c, m.f('ADD', 0.3, m.mul(f, 0.3)), m.add(n, m.mul(f, 0.5)), 0.004); ro, et = fino('#a88a5a', 0.9, 500, 0.0008), crema('#f0e6cc', '#e2d4b0', rough=0.7)
    V, F = [], []; N, K = 60, 90; prof = [(0, 0.0), (0.013, -0.004), (0.021, -0.02), (0.02, -0.045), (0.024, -0.062), (0.0225, -0.085), (0.026, -0.12), (0.033, -0.17), (0.046, -0.23), (0.072, -0.31), (0.1, -0.4), (0.112, -0.48), (0.1, -0.56), (0.066, -0.615), (0.024, -0.638), (0, -0.642)]; C = curve([(r, 0, z) for r, z in prof], K)
    for i in range(N):
        a = i / N * TAU
        for c1 in C: r, z = max(0, c1.x), c1.z; t = SM(-0.2, -0.45, z); fl = 1 - 0.42 * t * (0.5 + 0.5 * sin(a)) - 0.1 * t; X, Y = cos(a) * r * (1 + 0.12 * t), sin(a) * r * fl; p = Vector((X + 0.02 * t * sin(z * 6), Y, z)); q = fb(p, 14, 4, 2); p += Vector((cos(a), sin(a), 0)) * q * 0.006 * SM(-0.05, -0.2, z); V.append(p)
    M = K + 1; F = [[i * M + j, i * M + j + 1, ((i + 1) % N) * M + j + 1, ((i + 1) % N) * M + j] for i in range(N) for j in range(K)]; k = [SM(0.3, 0.75, v.y / max(0.02, 0.066)) * SM(-0.3, -0.42, v.z) for v in V]; P = [Piece(mesh('pata', V, F, k), pm, 620)]
    for i in range(3): T, G = tube([(cos(a) * 0.0265, sin(a) * 0.0265, -0.088 - i * 0.006) for a in np.linspace(0, TAU, 13)], 0.0032, 6, 26); P.append(Piece(mesh('soga', T, G), ro, 60))
    T, G = tube([(0.024, 0, -0.09), (0.016, 0, -0.03), (0.002, 0, 0.03), (0, 0, 0.09)], 0.0032, 6, 12); P.append(Piece(mesh('soga', T, G), ro, 40)); V, F = grid(10, 14); V = V * np.array([0.021, 0.034, 1]); o = mesh('etiqueta', V, F); at(o, (0.0, -0.044, -0.2), (PI / 2 + 0.12, 0.1, 0)); apply(o, 'SOLIDIFY', thickness=0.001); P.append(Piece(o, et, 20)); return P, dict(thumb=(6, 200, 1.0), views=[(8, 200, 1.0, 0), (6, 30, 1.0, 0), (10, 120, 0.8, 0)])

ALL = dict(solomillo=solomillo, espinacas=espinacas, pringa=pringa, mantecaito=mantecaito, adobo=adobo, tortillitas=tortillitas, salmorejo=salmorejo, ensaladilla=ensaladilla, torrijas=torrijas, serranito=serranito, boquerones=boquerones, jamon=jamon_colgado)
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = os.path.abspath(a[0])
    for n in (a[1:] or ALL): reset(); random.seed(5); P, k = ALL[n](); serve(n, P, out, scale_uv=lambda p: 0.62 if p.o.name.startswith(('plate', 'caz')) else 1.0, **k)
