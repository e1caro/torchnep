# What the shops sell. blender -b --factory-startup -P objetos.py -- <out folder> <thing> [<thing> ...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from platos import *
import platos
from math import atan2, hypot
ONE = lambda a=0.0: [(18, 20 + a, 0.95, 0), (30, -35 + a, 0.8, 0)]

def fuera(o):
    """Faces looking outwards: a leaf seen from inside bakes black."""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def pinta(name, col, col2, rough=0.35, sc=40, depth=0.0004, wear=None, h=200):
    m = Mat(name); n = m.noise(sc, 5); c = m.mix(n, col, col2)
    if wear: c = m.mix(m.mul(m.step(m.noise(sc * 1.7, 5), 0.62, 0.72), 0.8), c, wear)
    return m.done(c, m.f('ADD', rough, m.mul(n, 0.15)), m.add(m.mul(n, 0.5), m.mul(m.noise(h, 3), 0.4)), depth)
def tela(name, col, col2, weave=900, rough=0.85, depth=0.0004):
    m = Mat(name); x, y, z = m.xyz(); w = m.mul(m.f('SINE', m.mul(m.add(x, y), weave)), m.f('SINE', m.mul(m.add(z, m.mul(x, -0.5), y), weave))); n = m.noise(25, 5); return m.done(m.mix(m.add(m.mul(n, 0.8), m.mul(w, 0.1)), col, col2), rough, m.add(m.mul(w, 0.4), n), depth)
def metal(name, col, col2, rough=0.28): m = Mat(name); n = m.noise(60, 5); return m.done(m.mix(m.step(n, 0.45, 0.75), col, col2), m.f('ADD', rough, m.mul(n, 0.3)), n, 0.0003, 1.0)
def solid(name, prof, mat, tri=300, seg=48, wob=0.0, k=None, rot=(0, 0, 0), loc=(0, 0, 0), node='v0_9'): V, F = lathe(prof, seg, wob); return Piece(at(mesh(name, V, F, None if k is None else [k(v) for v in V]), loc, rot), mat, tri, node)
def line(name, P, r, mat, tri=60, seg=8, n=20, flat=1.0, node='v0_9'): V, F = tube(P, r, seg, n, flat); return Piece(mesh(name, V, F), mat, tri, node)
def block(name, w, d, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), tri=60, soft=0.06, n=10, node='v0_9', amp=0.0, seed=1):
    V, F = cube(n)
    for i, v in enumerate(V): e = sorted(abs(c) for c in v); q = 1 - soft * SM(0.6, 1, e[1]); p = Vector((v[0] * w / 2 * q, v[1] * d / 2 * q, v[2] * h / 2 * q)); V[i] = p + (Vector(v).normalized() * amp * fb(p, 90, 4, seed) if amp else Vector((0, 0, 0)))
    return Piece(at(mesh(name, V, F), loc, rot), mat, tri, node)

# ------------------------------------------------------------------ the brotherhood shop
def nazareno(h=0.15, tun=('#efe9dc', '#d8cfbc'), cap=('#5a1f6e', '#3a1048'), sugar=False):
    """A penitent in his pointed hood, of fired clay: the incense burns inside and the smoke leaves by the hood."""
    if sugar: t = crema(tun[0], tun[1], rough=0.05, sc=30, depth=0.0002); c = crema(cap[0], cap[1], rough=0.05, sc=30, depth=0.0002)
    else: t, c = pinta('tunica', *tun, 0.4, 60, 0.0005, '#b08a5a'), pinta('capirote', *cap, 0.36, 60, 0.0005, '#8a5a6a')
    ne, ce, ro, pe = pinta('negro', '#0c0808', '#1a1010', 0.7), pinta('cera', '#f2e2b0', '#e6cf8a', 0.3), fino('#b89a5a', 0.7, 700, 0.0006), pinta('peana', '#7a4a22', '#55300f', 0.4); s = h / 0.15; P = []
    P.append(solid('peana', [(0, 0), (0.031 * s, 0), (0.032 * s, 0.003 * s), (0.03 * s, 0.008 * s), (0.027 * s, 0.01 * s), (0, 0.01 * s)], pe, 130))
    V, F = lathe([(0, 0.0095), (0.0255, 0.0095), (0.026, 0.012), (0.0225, 0.03), (0.0195, 0.05), (0.0185, 0.066), (0.0165, 0.078), (0.0105, 0.086), (0, 0.088)], 96)
    for v in V: a = math.atan2(v[1], v[0]); q = SM(0.07, 0.012, v[2]); r = 1 + 0.07 * q * sin(a * 11 + 0.8 * sin(a * 3)) + 0.03 * q * sin(a * 23); v[0] *= r; v[1] *= r * 0.86
    P.append(Piece(at(mesh('tunica', V, F), scale=s), t, 760))
    V, F = grid(60, 40)      # the cape, open in front
    for v in V: u, w = v[0], (v[1] + 1) / 2; a = PI / 2 + u * 2.05; z = 0.081 - 0.058 * w; r = (0.0165 + 0.0125 * w) * (1 + 0.06 * w * sin(u * 17)); v[:] = (cos(a) * r, sin(a) * r * 0.9, z)
    o = mesh('capa', V, F); apply(o, 'SOLIDIFY', thickness=0.0014, offset=1); P.append(Piece(at(o, scale=s), c, 460))
    V, F = lathe([(0, 0.0705), (0.0135, 0.0705), (0.0145, 0.074), (0.0122, 0.09), (0.0108, 0.1), (0.0068, 0.125), (0.002, 0.1475), (0, 0.149)], 60)
    for v in V: a = math.atan2(v[1], v[0]); f = max(0, -sin(a)); drop = SM(0.09, 0.07, v[2]) * f ** 2; v[2] -= 0.019 * drop; v[1] -= 0.0035 * drop; q = 1 + 0.02 * fb((cos(a), sin(a), v[2] * 60), 1.5, 3, 2); v[0] *= q; v[1] *= q
    P.append(Piece(at(mesh('hood', V, F), scale=s), c, 520))
    for e in (-1, 1): V, F = ico(3); P.append(Piece(at(at(mesh('ojo', V, F), (e * 0.0046, -0.0103, 0.0975), (0.2, 0, e * 0.4), (0.0019, 0.0012, 0.0011)), scale=s), ne, 30))
    for e in (-1, 1): V, F = tube([(e * 0.0165, 0.0, 0.073), (e * 0.0215, -0.006, 0.06), (e * 0.013 + 0.004, -0.021, 0.0545)], lambda u: 0.0062 - 0.001 * u + 0.0012 * SM(0.7, 1, u), 14, 20); P.append(Piece(at(mesh('manga', V, F), scale=s), t, 130)); V, F = ico(3); P.append(Piece(at(at(mesh('guante', V, F), (e * 0.0055 + 0.004, -0.0235, 0.0545), (0, 0, 0), (0.0042, 0.0042, 0.0048)), scale=s), t, 40))
    V, F = tube([(0.004, -0.0245, 0.012), (0.004, -0.0245, 0.06), (0.004, -0.0245, 0.106)], 0.0024, 10, 12); P.append(Piece(at(mesh('cirio', V, F), scale=s), ce, 60)); V, F = tube([(0.0165 * cos(a), -0.0002 + 0.0148 * sin(a), 0.052) for a in np.linspace(0, TAU, 20)], 0.0011, 7, 50); P.append(Piece(at(mesh('cordon', V, F), scale=s), ro, 160)); V, F = tube([(-0.006, -0.0172, 0.052), (-0.0075, -0.021, 0.04), (-0.007, -0.0235, 0.026)], 0.0013, 7, 14); P.append(Piece(at(mesh('cordon', V, F), scale=s), ro, 40))
    return P, dict(thumb=(10, 24, 0.98), views=ONE())
def caramelo(): return nazareno(0.12, ('#e8852c', '#c85a14'), ('#c8301c', '#8a1410'), True)
def medalla():
    """Saint Eligius' medal, on a two-coloured cord."""
    pl, dk = metal('plata', '#cfd2d4', '#7c8084'), metal('plata2', '#9a9da0', '#4a4d50', 0.45); P = [solid('disco', [(0, 0), (0.0205, 0), (0.0215, 0.0008), (0.0215, 0.0027), (0.0205, 0.0034), (0.0192, 0.0034), (0.0188, 0.0024), (0, 0.0024)], dk, 300, 64)]
    for i in range(24): a = i / 24 * TAU; P.append(solid('perla', [(0, -0.001), (0.0009, -0.0005), (0.001, 0), (0.0008, 0.0006), (0, 0.001)], pl, 14, 8, loc=(cos(a) * 0.0199, sin(a) * 0.0199, 0.0034)))
    P += [block('yunque', 0.017, 0.0045, 0.0022, pl, (0.001, 0.001, 0.0032)), block('yunque', 0.0065, 0.005, 0.002, pl, (0.001, -0.0035, 0.0031)), block('yunque', 0.0115, 0.0024, 0.002, pl, (0.001, -0.0066, 0.0031)), block('mango', 0.0015, 0.0115, 0.002, pl, (-0.003, 0.009, 0.0033), (0, 0, 0.5)), block('martillo', 0.0068, 0.0033, 0.0026, pl, (-0.006, 0.0138, 0.0034), (0, 0, 0.5))]
    P.append(line('asa', [(0.0035 * cos(a), 0.0235 + 0.0035 * sin(a), 0.0016) for a in np.linspace(0, TAU, 12)], 0.0009, pl, 70, 7, 24))
    for s, c in ((1, '#1f5a3a'), (-1, '#efe6d2')): co = fino(c, 0.8, 900, 0.0006); P.append(line('cordon', [(0.0004 * s, 0.026, 0.0018), (0.012 * s, 0.045, 0.0022), (0.03 * s, 0.05, 0.002), (0.041 * s, 0.03, 0.002), (0.038 * s, 0.0, 0.002), (0.028 * s, -0.026, 0.002), (0.008 * s, -0.036, 0.0024), (-0.006 * s, -0.034, 0.004)], 0.0015, co, 190, 7, 60))
    return P, dict(thumb=(72, 0, 0.98), views=ONE())
def capirote():
    c, t = pinta('carton', '#c9a878', '#a8844e', 0.8, 30, 0.0006), pinta('cinta', '#efe8d6', '#d8cdb0', 0.7); V, F = [], []; N, K = 80, 30
    for i in range(N + 1):
        for j in range(K + 1): a = i / N * TAU * 1.06; t0 = j / K; r = 0.098 * (1 - t0) + 0.003 + 0.0012 * i / N; V.append((cos(a) * r, sin(a) * r * 0.94, 0.62 * t0))
    F = [[i * (K + 1) + j, (i + 1) * (K + 1) + j, (i + 1) * (K + 1) + j + 1, i * (K + 1) + j + 1] for i in range(N) for j in range(K)]; o = mesh('cono', V, F); apply(o, 'SOLIDIFY', thickness=0.0016); P = [Piece(o, c, 500), line('cinta', [(0.099 * cos(a), 0.0935 * sin(a), 0.012) for a in np.linspace(0, TAU, 24)], 0.004, t, 200, 6, 60)]
    for s in (-1, 1): P.append(line('cinta', [(0.097 * s, 0, 0.012), (0.11 * s, -0.02, 0.004), (0.135 * s, -0.05, 0.003), (0.12 * s, -0.09, 0.003)], 0.004, t, 60, 6, 20, 0.3))
    return P, dict(thumb=(12, 20, 0.98), views=ONE())
def romero():
    """A sprig tied with red thread, as the gypsies by the Cathedral give it. They do not give it: they press it on you."""
    ve, ta, hi, fl = verde('#a3bd84', '#64865a'), pinta('tallo', '#6a4a2a', '#4a3018', 0.8), pinta('hilo', '#c0281c', '#8a140e', 0.7), pinta('flor', '#9a9ad8', '#7272b8', 0.6); P = []; r = random.Random(5); LV, LF = [], []; FV, FF = [], []
    for s in range(8):
        a = (s - 3.5) * 0.115; L = r.uniform(0.13, 0.175); w = r.uniform(-0.012, 0.012); C = [(sin(a * 0.2) * 0.01 + 0.002 * (s % 3), 0.0, 0.0025 + 0.0022 * (s % 3)), (sin(a) * L * 0.4, 0.05, 0.005 + 0.003 * (s % 2)), (sin(a) * L * 0.8 + w, L * 0.66, 0.007 + 0.004 * (s % 3)), (sin(a) * L + w * 1.8, L, 0.008 + 0.002 * (s % 4))]; P.append(line('tallo', C, lambda u: 0.0013 * (1 - 0.55 * u), ta, 26, 6, 16)); Q = curve(C, 46)
        for i in range(12, 46):
            for e in (-1, 1):
                p = Q[i]; d = (Q[min(46, i + 1)] - Q[i - 1]).normalized(); t = r.uniform(0.5, 1.0); side = Vector((d.y, -d.x, 0)) * e * cos(i * 1.9 * 0.6) + Vector((0, 0, 1)) * sin(i * 1.9 + e); v = (d * t + side.normalized() * 0.75).normalized(); l = r.uniform(0.011, 0.017) * (1 - 0.35 * SM(38, 46, i)); n = v.cross(Vector((0, 0, 1)) if abs(v.z) < 0.9 else Vector((1, 0, 0))).normalized() * 0.0011; up = v.cross(n).normalized() * 0.0006; b = len(LV); LV += [p, p + v * l * 0.5 + n + up, p + v * l, p + v * l * 0.5 - n + up, p + v * l * 0.5 - up]; LF += [(b, b + 1, b + 2, b + 3), (b, b + 4, b + 2, b + 1), (b, b + 3, b + 2, b + 4)]
            if i % 9 == s % 9 and i > 24: V, F = ico(1); b = len(FV); FV += [Q[i] + Vector((v * 0.0024).tolist()) + Vector((0.002 * sin(i), 0, 0.0025)) for v in V]; FF += [tuple(b + j for j in f) for f in F]
    hj = Piece(fuera(mesh('hojas', LV, LF, smooth=False)), ve, 0); hj.hoja = 3; P += [hj, Piece(mesh('flores', FV, FF), fl, 260)]
    for i in range(4): P.append(line('hilo', [(0.0085 * cos(a), 0.021 + i * 0.0021, 0.0048 + 0.0056 * sin(a)) for a in np.linspace(0, TAU, 11)], 0.0011, hi, 60, 6, 22))
    for s in (-1, 1): P.append(line('lazo', [(0, 0.025, 0.0105), (0.014 * s, 0.031, 0.013), (0.02 * s, 0.021, 0.0085), (0.008 * s, 0.019, 0.01), (0.013 * s, 0.002, 0.003)], 0.001, hi, 46, 6, 22))
    return P, dict(thumb=(66, 8, 0.96), views=ONE(), ao=0.3, aodist=0.006)
# ------------------------------------------------------------------ fans, shawls, combs
def abanico(a='#a81c22', b='#7c0f16'):
    """Open, on its rivet: twenty-two sticks of pear wood and a painted leaf."""
    wo = pinta('varilla', '#c99a5a', '#9a6a30', 0.35, 60, 0.0004); m = Mat('pais'); r, an = m.polar(); n = m.noise(40, 4); c = m.mix(n, a, b)
    for i, (sc, q, col, col2) in enumerate([(24, 0.33, '#f2c8c0', '#e0527a'), (31, 0.3, '#f6ecd4', '#e8b84a'), (40, 0.26, '#efe6d8', '#d8463a')]):
        v = m.map(loc=(i * 0.7, i * 0.3, 0)); d = m.voro(sc, v=v, rand=0.75); pet = m.f('ADD', d, m.mul(m.f('SUBTRACT', m.noise(sc * 9, 2, v=v), 0.5), 0.3)); band = m.mul(m.step(r, 0.128, 0.138), m.step(r, 0.2, 0.19)); on = m.mul(m.step(m.noise(12 + i * 5, 1, v=v), 0.5, 0.52), band); lf = m.voro(sc * 2.2, v=v); c = m.mix(m.mul(m.step(d, q + 0.2, q + 0.14), m.step(lf, 0.34, 0.26), on), c, '#5f8a4a'); c = m.mix(m.mul(m.step(pet, q, q - 0.05), on), c, m.mix(m.step(d, 0.05, q * 0.8), col2, col)); c = m.mix(m.mul(m.step(d, 0.075, 0.05), on), c, '#f0c040')
    edge = m.step(r, 0.2045, 0.206); c = m.mix(edge, c, '#e0b04a'); c = m.mix(m.mul(m.step(m.f('ABSOLUTE', m.f('SUBTRACT', r, 0.124)), 0.0022, 0.0014)), c, '#e0b04a'); pa = m.done(c, 0.6, n, 0.0002); P = []; N = 22; A0, A1 = 0.12, PI - 0.12
    V, F = [], []; M = N * 2
    for i in range(M * 4 + 1):
        t = i / (M * 4); a1 = lerp(A0, A1, t); q = (t * M) % 2; h = (q if q < 1 else 2 - q) * 0.0085
        for j in range(13): rr = lerp(0.118, 0.209, j / 12); V.append((cos(a1) * rr, sin(a1) * rr, h * rr / 0.2 + 0.001))
    F = [[i * 13 + j, (i + 1) * 13 + j, (i + 1) * 13 + j + 1, i * 13 + j + 1] for i in range(M * 4) for j in range(12)]; o = mesh('pais', V, F, smooth=False); apply(o, 'SOLIDIFY', thickness=0.0006); P.append(Piece(o, pa, 620))
    for i in range(N):
        a1 = lerp(A0, A1, (i + 0.5) / N); g = i in (0, N - 1); L = 0.209 if g else 0.13; w = 0.0062 if g else 0.0048; V, F = grid(4, 40)
        for v in V: t = (v[1] + 1) / 2; k = w * (0.62 + 0.38 * sin(min(1, t * 1.6) * PI) + 0.22 * sin(t * 26) * SM(0.12, 0.3, t) * SM(0.6, 0.5, t)) * (1 - 0.35 * SM(0.6, 1, t)); v[:] = (t * L - 0.012 * (1 - t), v[0] * k, 0.0018 + 0.00012 * i + (0.0046 * t * L / 0.13 if not g else 0.003 + 0.004 * t))
        o = mesh('var', V, F); apply(o, 'SOLIDIFY', thickness=0.0011); P.append(Piece(at(o, rot=(0, 0, a1)), wo, 62 if g else 40))
    P.append(solid('clavo', [(0, -0.001), (0.003, -0.001), (0.0032, 0.0075), (0.002, 0.0095), (0, 0.0098)], metal('laton', '#d8b050', '#8a6420'), 50, 14)); T = [(0, -0.006, 0.004), (0.01, -0.03, 0.003), (-0.004, -0.05, 0.002), (0.004, -0.07, 0.002)]; bo = pinta('borla', '#c0281c', '#8a140e', 0.8); P.append(line('cordon', T, 0.0012, bo, 40)); P.append(line('borla', [(0.004, -0.07, 0.003), (0.005, -0.085, 0.004), (0.006, -0.1, 0.003)], lambda u: 0.0035 + 0.003 * u, bo, 60, 10, 10)); return P, dict(thumb=(74, 0, 0.98), views=ONE())
def castanuelas():
    """Pomegranate wood, or that is what the seller swears."""
    m = Mat('granadillo'); w = m.wave(26, v=m.map(rot=(0.3, 0.1, 0.5)), dist=6, detail=4); n = m.noise(70, 5); wo = m.done(m.ramp(m.add(m.mul(w, 0.6), m.mul(n, 0.4)), [(0.2, '#2a120a'), (0.5, '#54281a'), (0.8, '#8a4a2a')]), 0.2, m.add(w, n), 0.0003); co = pinta('cordon', '#c8a02c', '#a07818', 0.75, 90); P = []
    for q, (cx, cy, rz, op) in enumerate([(-0.036, 0.004, 0.5, 0.35), (0.036, -0.006, -0.45, 0.3)]):
        for s in (0, 1):
            V, F = ico(5); k = []
            for v in V: x, y, z = v; Z = max(z, -0.02) if True else z; ear = 0.0; r = 1.0; v[:] = (x * 0.031 * r, y * 0.033, max(z, 0) * 0.0135 + (0 if z > 0 else -0.0004)); d = math.hypot(x, y); v[2] -= 0.0055 * SM(0.8, 0.1, d) if z <= 0 else 0; v[2] = v[2] if z > 0 else max(v[2], -0.0004) + (0.006 * (1 - d * d) if d < 0.82 else 0)
            for e in (-1, 1): pass
            T = Matrix.LocRotScale(Vector((cx, cy, 0.0145)), Euler((0, 0, rz)), None); tl = (PI if s else 0); hinge = Matrix.Translation((0, 0.034, 0)) @ Matrix.Rotation((op if s == 0 else 0), 4, 'X') @ Matrix.Translation((0, -0.034, 0)); o = mesh('concha', V, F); o.data.transform(Matrix.Rotation(tl, 4, 'Y')); o.data.transform(Matrix.Translation((0, 0, 0.0006 if s == 0 else -0.0006))); o.data.transform(hinge); o.data.transform(T); P.append(Piece(o, wo, 420))
            for e in (-1, 1): V, F = cube(8); V = np.array([(v[0] * 0.0065 * (1 - 0.3 * SM(0.2, 1, v[1])), v[1] * 0.008, (v[2] * 0.5 + 0.5) * 0.007) for v in V]); o = mesh('oreja', V, F); o.data.transform(Matrix.Translation((e * 0.0115, 0.034, 0))); o.data.transform(Matrix.Rotation(tl, 4, 'Y')); o.data.transform(hinge); o.data.transform(T); P.append(Piece(o, wo, 40))
        A = Matrix.LocRotScale(Vector((cx, cy, 0.0145)), Euler((0, 0, rz)), None); pt = lambda x, y, z: A @ Vector((x, y, z))
        P.append(line('cuerda', [pt(-0.02, 0.036, 0.001), pt(-0.008, 0.04, 0.003), pt(0.008, 0.04, 0.003), pt(0.02, 0.036, 0.001)], 0.0016, co, 50, 7, 14)); P.append(line('cuerda', [pt(0.012, 0.039, 0.002), pt(0.02, 0.055, -0.006), pt(0.004, 0.066, -0.0115), pt(-0.014, 0.056, -0.009), pt(-0.012, 0.039, 0.0)], 0.0016, co, 80, 7, 26))
        for e in (-1, 1): P.append(line('fleco', [pt(0.004 * e, 0.064, -0.011), pt(0.012 * e, 0.078, -0.0125), pt(0.016 * e, 0.092, -0.0128)], lambda u: 0.0014 + 0.0024 * u, co, 40, 8, 10))
    return P, dict(thumb=(50, 10, 0.98), views=ONE())
def peineta():
    """Tortoiseshell comb, standing in a fold of black lace."""
    m = Mat('carey'); n = m.noise(26, 5, dist=1.2); ca = m.done(m.ramp(n, [(0.3, '#e0912c'), (0.46, '#a8561a'), (0.58, '#4a1e0a'), (0.75, '#1c0a05')]), 0.08, n, 0.0001); N, K = 120, 90; V, F = grid(N, K); keep = []
    top = lambda u: 0.135 * (1 - 0.32 * abs(u) ** 2.4) + 0.006 * abs(cos(u * PI * 3.5))
    def hole(u, t):
        z = 0.03 + t * (top(u) - 0.03); x = u * 0.082 * (0.72 + 0.28 * SM(0.03, 0.1, z))
        if t < 0: return False
        if t > 0.9 or t < 0.07 or abs(u) > 0.95: return False
        for cx, cz, r in [(0, 0.082, 0.019), (-0.035, 0.074, 0.015), (0.035, 0.074, 0.015), (-0.06, 0.066, 0.010), (0.06, 0.066, 0.010), (-0.018, 0.113, 0.009), (0.018, 0.113, 0.009), (-0.045, 0.1, 0.0085), (0.045, 0.1, 0.0085), (-0.018, 0.049, 0.0075), (0.018, 0.049, 0.0075), (-0.047, 0.047, 0.006), (0.047, 0.047, 0.006)]:
            dx, dz = x - cx, z - cz; d = math.hypot(dx, dz); a = math.atan2(dz, dx)
            if d < r * (0.8 + 0.2 * cos(a * 6)) and d > r * 0.34 and abs(sin(a * 3)) > 0.24: return True
            if d < r * 0.2: return True
        return False
    P0 = [(v[0], (v[1] + 1) / 2) for v in V]; F = [f for f in F if not hole(sum(P0[i][0] for i in f) / 4, sum(P0[i][1] for i in f) / 4)]
    for v in V: u, t = v[0], (v[1] + 1) / 2; z = 0.03 + t * (top(u) - 0.03); x = u * 0.082 * (0.72 + 0.28 * SM(0.03, 0.1, z)); v[:] = (x, 0.03 * (1 - (x / 0.085) ** 2) - 0.02 * t * t, z)
    o = mesh('peina', V, F); apply(o, 'SOLIDIFY', thickness=0.0026); P = [Piece(o, ca, 2400)]
    for i in range(9): x = (i - 4) * 0.0128; y = 0.03 * (1 - (x / 0.085) ** 2); P.append(line('pua', [(x, y, 0.032), (x * 0.96, y, 0.012), (x * 0.93, y - 0.001, -0.012)], lambda u: 0.0022 * (1 - 0.6 * u), ca, 26, 7, 10, 0.7))
    en = tela('encaje', '#15110f', '#2c2522', 1400, 0.75, 0.0008); V, F = grid(60, 40)
    for v in V: x, y = v[0], v[1]; v[:] = (x * 0.115 * (1 + 0.05 * sin(y * 9)), y * 0.07 + 0.012, 0.006 * (1 + sin(x * 7 + y * 4)) * (1 - 0.5 * abs(y)) + 0.012 * math.exp(-((y - 0.2) / 0.35) ** 2) + 0.002 * fb((x, y, 0), 2.5, 3, 4) - 0.012)
    o = mesh('mantilla', V, F); apply(o, 'SOLIDIFY', thickness=0.0016); P.append(Piece(o, en, 420)); return P, dict(thumb=(16, 12, 0.98), views=ONE())
def bordado(base, base2, flowers, name='manton'):
    m = Mat(name); n = m.noise(20, 4); x, y, z = m.xyz(); si = m.f('SINE', m.mul(m.add(x, z), 1500)); c = m.mix(n, base, base2); H = m.mul(si, 0.15)
    for i, (sc, q, col, col2) in enumerate(flowers): v = m.map(loc=(i * 0.7, i * 0.3, i * 0.2)); d = m.voro(sc, v=v, rand=0.8); e = m.f('ADD', d, m.mul(m.f('SUBTRACT', m.noise(sc * 8, 2, v=v), 0.5), 0.34)); on = m.step(m.noise(sc * 0.42, 1, v=v), 0.48, 0.5); lf = m.voro(sc * 2.4, v=v); c = m.mix(m.mul(m.step(d, q + 0.24, q + 0.18), m.step(lf, 0.36, 0.28), on), c, '#5f8a4a'); f = m.mul(m.step(e, q, q - 0.05), on); c = m.mix(f, c, m.mix(m.step(d, 0.04, q * 0.85), col2, col)); H = m.add(H, m.mul(f, 0.8))
    return m.done(c, 0.42, H, 0.0008)
def manton():
    """Hung over a bar: the point down, a long knotted fringe."""
    s = bordado('#17130f', '#241c16', [(15, 0.36, '#f0b8b0', '#c8284a'), (21, 0.32, '#f4e8c8', '#e0a030'), (29, 0.27, '#d8463a', '#8a1410')]); fl, wo = pinta('fleco', '#17130f', '#2a211a', 0.6), pinta('barra', '#7a4a22', '#55300f', 0.4); P = [line('barra', [(-0.27, 0, 0.4), (0, 0, 0.4), (0.27, 0, 0.4)], 0.009, wo, 60, 10, 4)]
    V, F = grid(80, 60)
    for v in V: u, t = v[0], (v[1] + 1) / 2; w = 0.235 * (1 - t) ** 0.9 + 0.004; x = u * w; z = 0.41 - 0.3 * t; y = -0.011 - 0.012 * t + 0.016 * sin(u * 8 + 1) * SM(0, 0.4, t) * (1 - 0.5 * t) + 0.004 * fb((u, t, 0), 2.5, 3, 1); v[:] = (x, y, z - 0.012 * abs(u) ** 2 * (1 - t))
    o = mesh('manton', V, F); apply(o, 'SOLIDIFY', thickness=0.0014); P.append(Piece(o, s, 900)); r = random.Random(3)
    for i in range(56):
        u = (i + 0.5) / 56 * 2 - 1; t = 1 - abs(u); x = math.copysign(0.235 * (1 - t) ** 0.9 + 0.003, u); z = 0.41 - 0.3 * t - 0.012 * (1 - t); L = r.uniform(0.075, 0.09); P.append(line('hebra', [(x, -0.012 - 0.012 * t, z), (x + 0.003 * sin(i), -0.016 - 0.012 * t, z - L * 0.5), (x + 0.004 * sin(i * 2.3), -0.014 - 0.012 * t, z - L)], lambda q: 0.0022 + 0.0008 * sin(q * 8), fl, 12, 4, 6))
    return P, dict(thumb=(6, 14, 0.98), views=ONE())
# ------------------------------------------------------------------ clay and paper
def azulejo():
    """One tile of Triana, painted by hand: a pomegranate in a ring of leaves."""
    m = Mat('azulejo'); r, a = m.polar(); x, y, z = m.xyz(); wob = m.mul(m.f('SUBTRACT', m.noise(60, 3), 0.5), 0.003); R = m.add(r, wob); c = m.mix(m.noise(30, 4), '#f2ecdc', '#e4dac4'); blue, gr, oc = '#1f4a94', '#2f7d57', '#d8932c'
    ring = lambda q, h: m.step(m.f('ABSOLUTE', m.f('SUBTRACT', R, q)), h * 1.2, h * 0.8); mx = m.f('MAXIMUM', m.f('ABSOLUTE', x), m.f('ABSOLUTE', y)); c = m.mix(m.step(m.f('ABSOLUTE', m.f('SUBTRACT', m.add(mx, wob), 0.064)), 0.0014, 0.0009), c, blue); c = m.mix(m.step(m.f('ABSOLUTE', m.f('SUBTRACT', m.add(mx, wob), 0.0605)), 0.0024, 0.0018), c, oc); c = m.mix(ring(0.051, 0.0009), c, blue); c = m.mix(ring(0.033, 0.0009), c, blue)
    lv = m.f('SINE', m.mul(a, 12)); u = m.f('DIVIDE', m.f('SUBTRACT', R, 0.042), 0.008); leaf_ = m.step(m.f('SUBTRACT', lv, m.mul(u, u)), 0.05, 0.22); c = m.mix(leaf_, c, gr); c = m.mix(m.mul(m.step(m.f('SUBTRACT', m.f('SINE', m.add(m.mul(a, 12), 3.14)), m.mul(u, u)), 0.55, 0.7)), c, oc)
    X, Y = m.add(x, wob), m.add(y, wob); ax = m.f('ABSOLUTE', X); elli = lambda cx, cy, rx, ry, rot=0: (lambda u, v: m.f('SQRT', m.add(m.mul(u, u), m.mul(v, v))))(*(lambda dx, dy: (m.mul(m.add(m.mul(dx, cos(rot)), m.mul(dy, sin(rot))), 1 / rx), m.mul(m.add(m.mul(dx, -sin(rot)), m.mul(dy, cos(rot))), 1 / ry)))(m.f('SUBTRACT', X, cx), m.f('SUBTRACT', Y, cy)))
    put = lambda q, col, e=0.05: m.mix(m.step(q, 1 + e, 1 - e), c, col)
    for sx in (-1, 1): c = put(elli(sx * 0.0165, -0.0165, 0.0112, 0.0046, sx * 0.62), blue); c = put(elli(sx * 0.0165, -0.0165, 0.0098, 0.0034, sx * 0.62), gr)
    corona = m.add(m.mul(m.f('ABSOLUTE', m.f('SUBTRACT', m.f('FRACT', m.add(m.mul(X, 165), 0.5)), 0.5)), -0.0135), m.mul(ax, 0.35)); boca = m.mul(m.step(Y, 0.0145, 0.0155), m.step(m.add(Y, m.mul(corona, -1)), 0.0278, 0.0268), m.step(m.f('SUBTRACT', ax, m.mul(m.f('SUBTRACT', Y, 0.0145), 0.42)), 0.0052, 0.0044)); c = m.mix(boca, c, blue)
    c = put(elli(0, -0.0025, 0.0196, 0.0192), blue); c = put(elli(0, -0.0025, 0.0182, 0.0178), oc); c = put(elli(-0.0065, 0.004, 0.0075, 0.0062, 0.7), '#efb858', 0.3); see = m.voro(330, v=m.map(scale=(1, 1, 0.01)), rand=0.45)
    raja = m.add(m.mul(ax, 1 / 0.0088), m.mul(m.f('ABSOLUTE', m.f('POWER', m.f('ABSOLUTE', m.mul(m.add(Y, 0.0025), 1 / 0.0152)), 1.7)), 1)); c = put(raja, blue, 0.04); c = m.mix(m.step(raja, 0.86, 0.8), c, m.mix(m.step(see, 0.46, 0.36), '#f3d9c0', '#c4262a'))
    side = m.step(z, 0.0085, 0.0098); c = m.mix(side, '#b8683c', c); t = m.done(c, m.f('SUBTRACT', 0.75, m.mul(side, 0.65)), m.noise(40, 3), 0.0004); V, F = cube(28)
    for i, v in enumerate(V): e = max(abs(v[0]), abs(v[1])); p = Vector((v[0] * 0.07, v[1] * 0.07, (v[2] + 1) * 0.0055)); p.z -= 0.0012 * SM(0.94, 1, e) * (v[2] > 0); p += Vector((1, 1, 0)) * 0.0006 * fb(p, 50, 3, 2); V[i] = p
    return [Piece(mesh('azulejo', V, F), t, 220)], dict(thumb=(68, 0, 0.98), views=ONE())
def bucaro():
    """White clay that sweats, and so keeps the water cold: a spout to drink, a mouth to fill, a ring to hold it by."""
    m = pinta('barro_blanco', '#ece0c8', '#d6c4a2', 0.85, 24, 0.0012, '#c4ae88'); V, F = lathe([(0, 0), (0.045, 0), (0.05, 0.004), (0.062, 0.03), (0.078, 0.075), (0.082, 0.11), (0.074, 0.15), (0.05, 0.185), (0.028, 0.203), (0.018, 0.212), (0, 0.215)], 72)
    for v in V: a = math.atan2(v[1], v[0]); q = 1 + 0.004 * sin(v[2] * 420) + 0.008 * fb((cos(a), sin(a), v[2] * 9), 1.2, 3, 1); v[0] *= q; v[1] *= q
    P = [Piece(mesh('panza', V, F), m, 900), line('asa', [(-0.02, 0, 0.205), (-0.03, 0, 0.235), (-0.012, 0, 0.262), (0.012, 0, 0.262), (0.03, 0, 0.235), (0.02, 0, 0.205)], 0.0085, m, 260, 12, 34), line('boca', [(0.045, 0, 0.17), (0.066, 0, 0.198), (0.078, 0, 0.212)], lambda u: 0.0145 + 0.005 * u, m, 160, 16, 14), line('pitorro', [(-0.045, 0, 0.17), (-0.068, 0, 0.2), (-0.082, 0, 0.226)], lambda u: 0.0105 - 0.0062 * u, m, 120, 14, 14), solid('hueco', [(0, 0), (0.0145, 0), (0, 0.0006)], pinta('hueco', '#2a2018', '#1c1510', 0.9), 20, 20, loc=(0.0785, 0, 0.2126), rot=(0, 0.72, 0))]; return P, dict(thumb=(12, 22, 0.98), views=ONE())
def farolillo(a='#c8281c', b='#a01812', dots='#f6ecd8'):
    """Paper lantern of the Fair, with moons."""
    m = Mat('papel'); n = m.noise(30, 4); v = m.map(scale=(1, 1, 1)); rr, an = m.polar(); z = m.xyz()[2]; lun = m.mul(m.f('SINE', m.mul(an, 7)), m.f('SINE', m.mul(z, PI / 0.0352))); c = m.mix(m.step(m.f('ABSOLUTE', lun), 0.7, 0.76), m.mix(n, a, b), dots); pa = m.done(c, 0.75, n, 0.0003); me = metal('alambre', '#c8b070', '#7a6430'); V, F = [], []; N, K = 64, 72; prof = curve([(0.028, 0, 0.0), (0.075, 0, 0.03), (0.098, 0, 0.088), (0.075, 0, 0.146), (0.028, 0, 0.176)], K)
    for i in range(N):
        a1 = i / N * TAU
        for j, p in enumerate(prof): r = p.x + 0.0032 * cos(j * PI / 2.25); V.append((cos(a1) * r, sin(a1) * r, p.z))
    M = K + 1; F = [[i * M + j, ((i + 1) % N) * M + j, ((i + 1) % N) * M + j + 1, i * M + j + 1] for i in range(N) for j in range(K)]; o = mesh('farol', V, F); P = [Piece(o, pa, 1700)] + [solid('tapa', [(0, 0), (0.0275, 0), (0, 0.0008)], pinta('hondo', '#5a1410', '#3a0c0a', 0.9), 24, 24, loc=(0, 0, q)) for q in (0.0008, 0.174)]
    for z in (0.0, 0.176): P.append(line('aro', [(0.0285 * cos(q), 0.0285 * sin(q), z) for q in np.linspace(0, TAU, 20)], 0.002, me, 110, 6, 40))
    P.append(line('asa', [(-0.028, 0, 0.176), (-0.018, 0, 0.215), (0, 0, 0.23), (0.018, 0, 0.215), (0.028, 0, 0.176)], 0.0014, me, 60, 6, 24)); return P, dict(thumb=(12, 15, 0.98), views=ONE())
# ------------------------------------------------------------------ the turnstile and the sweets
def mermelada():
    """Bitter oranges of the cloister, boiled with sugar and patience."""
    m = Mat('naranja'); n = m.noise(50, 4, dist=0.8); st = m.wave(60, v=m.map(rot=(0.4, 0.8, 0.3)), dist=9, detail=2); c = m.mix(n, '#f08a14', '#c85a08'); c = m.mix(m.mul(m.step(st, 0.93, 0.98), 0.55), c, '#ffc860'); x, y, z = m.xyz(); jar = m.done(m.mix(m.step(z, 0.071, 0.074), c, '#d8dcd2'), 0.05, None); te = Mat('pano'); x, y, z = te.xyz(); q = te.mul(te.step(te.f('SINE', te.mul(x, 420)), -0.1, 0.1), 0.6); q2 = te.mul(te.step(te.f('SINE', te.mul(y, 420)), -0.1, 0.1), 0.6); te.done(te.mix(te.add(q, te.mul(q2, 0.6)), '#f4eee0', '#b8301c'), 0.85, te.noise(500, 3), 0.0004); et, hi, ti = pinta('etiqueta', '#f2e8d0', '#e4d4b0', 0.8), fino('#b89a5a', 0.8, 700, 0.0006), pinta('tinta', '#5a2a18', '#3a180c', 0.8)
    P = [solid('tarro', [(0, 0), (0.031, 0), (0.0345, 0.003), (0.035, 0.008), (0.035, 0.062), (0.032, 0.07), (0.029, 0.075), (0.029, 0.082), (0, 0.082)], jar, 420, 48)]; V, F = grid(60, 60)
    for v in V: a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); r = t * 0.056; z = 0.0835 - 0.02 * SM(0.031, 0.036, r) - 0.012 * SM(0.036, 0.056, r); rr = min(r, 0.031) + max(0, r - 0.031) * 0.45 * (1 + 0.5 * sin(a * 13)); pin = 1 - 0.09 * math.exp(-((r - 0.037) / 0.003) ** 2); v[:] = (cos(a) * rr * pin, sin(a) * rr * pin, z)
    o = mesh('pano', V, F); apply(o, 'SOLIDIFY', thickness=0.001); P.append(Piece(o, te, 620)); P.append(line('hilo', [(0.0312 * cos(a), 0.0312 * sin(a), 0.0725) for a in np.linspace(0, TAU, 20)], 0.0014, hi, 130, 6, 44)); V, F = grid(24, 12)
    for v in V: a = -PI / 2 + v[0] * 0.75; v[:] = (cos(a) * 0.0356, sin(a) * 0.0356, 0.034 + v[1] * 0.017)
    o = mesh('etiqueta', V, F); apply(o, 'SOLIDIFY', thickness=0.0005); P.append(Piece(o, et, 60))
    for i, (w, z) in enumerate([(0.42, 0.042), (0.55, 0.034), (0.3, 0.026)]): P.append(line('letra', [(cos(-PI / 2 + q) * 0.0361, sin(-PI / 2 + q) * 0.0361, z + 0.0012 * sin(q * 60)) for q in np.linspace(-w, w, 14)], 0.0008, ti, 40, 4, 24))
    return P, dict(thumb=(16, 14, 0.98), views=ONE())
def yemas():
    """Egg yolks and sugar, each in its paper, in the convent's box."""
    ye, pp, cj = crema('#f4c43c', '#e8a420', [('#fff6dc', 420, 0.2)], 0.3, 60, 0.0006), pinta('papelito', '#fbf6ea', '#ece2cc', 0.85), pinta('caja', '#f4efe2', '#e2d8c2', 0.8); bl = pinta('cinta', '#2c5f9e', '#1c3f74', 0.5); P = [block('fondo', 0.15, 0.115, 0.004, cj, (0, 0, 0.002), tri=30)]
    for x, y, w, d in [(0, 0.0565, 0.15, 0.003), (0, -0.0565, 0.15, 0.003), (0.0735, 0, 0.003, 0.115), (-0.0735, 0, 0.003, 0.115)]: P.append(block('lado', w, d, 0.026, cj, (x, y, 0.013), tri=24, soft=0))
    P.append(block('tapa', 0.152, 0.1, 0.003, cj, (0, 0.085, 0.04), (1.05, 0, 0), 30)); P.append(block('cinta', 0.153, 0.016, 0.0036, bl, (0, 0.09, 0.0445), (1.05, 0, 0), 30))
    for i in range(12):
        x, y = (i % 4 - 1.5) * 0.0345, (i // 4 - 1) * 0.0345; V, F = lathe([(0, 0.0045), (0.0115, 0.0045), (0.0168, 0.0205)], 48)
        for v in V: a = math.atan2(v[1], v[0]); q = SM(0.0045, 0.02, v[2]); v[0] *= 1 + 0.08 * q * sin(a * 16); v[1] *= 1 + 0.08 * q * sin(a * 16)
        o = mesh('papelito', V, F); apply(o, 'SOLIDIFY', thickness=0.0005); P.append(Piece(at(fuera(o), (x, y, 0)), pp, 170)); V, F, k = blob(0.0132, i, 0.06, 1.2); V[:, 2] = V[:, 2] * 0.95; V[:, 2] += 0.0035 * np.exp(-(np.hypot(V[:, 0], V[:, 1]) / 0.004) ** 2) * (V[:, 2] > 0); P.append(Piece(at(mesh('yema', V, F, k), (x, y, 0.0185)), ye, 110))
    return P, dict(thumb=(46, 16, 0.98), views=ONE())
def pestinos():
    """Fritters of the convents: folded, fried, honeyed."""
    m = rebozado('#e0a044', '#b06a20', '#6a3410', 0.22); P = [plate(0.98)]; r = random.Random(4); se = pinta('ajonjoli', '#f0dca8', '#dcc080', 0.5)
    for i, (x, y, z, a) in enumerate([(-0.03, 0.02, 0.016, 0.3), (0.028, 0.026, 0.016, 1.6), (0.034, -0.018, 0.016, 2.9), (-0.018, -0.032, 0.016, 4.2), (0.002, 0.002, 0.029, 0.9), (0.012, 0.03, 0.0285, 2.4)]):
        V, F = grid(40, 40); k = []
        for v in V: X, Y = v[0], v[1]; roll_ = math.exp(-(Y / 0.45) ** 2); n = fb((X, Y, 0), 2.2, 4, i); v[:] = (X * 0.026 * (1 + 0.12 * abs(Y)), Y * 0.021 * (1 - 0.35 * roll_), 0.0125 * roll_ + 0.004 * abs(Y) ** 2 + 0.0035 * n - 0.004); k.append(np.clip(0.45 + n, 0, 1))
        o = mesh('pestino', V, F, k); apply(o, 'SOLIDIFY', thickness=0.0042, offset=0); P.append(Piece(at(o, (x, y, z), (r.uniform(-0.15, 0.15), r.uniform(-0.15, 0.15), a)), m, 420, f'v0_{[4, 3, 2, 9, 1, 1][i] if i != 3 else 4}'))
        for j in range(8): V, F = ico(1); P.append(Piece(at(mesh('grano', V, F), (x + r.uniform(-0.016, 0.016), y + r.uniform(-0.012, 0.012), z + 0.0095), (0, 0, r.uniform(0, 6)), (0.0016, 0.001, 0.0008)), se, 12, f'v0_{[4, 3, 2, 4, 1, 1][i]}'))
    return P, dict(thumb=(44, 12, 0.98))
def tortas():
    """Olive oil biscuits, thin as a promise, with sesame and aniseed."""
    m = rebozado('#e6b25c', '#c08030', '#7e4818', 0.05); se, pa, ti = pinta('ajonjoli', '#f6e6b8', '#e0c484', 0.5), pinta('cera', '#f4ecd6', '#e0d2ae', 0.45), pinta('tinta', '#1f4a94', '#163670', 0.6); P = []; r = random.Random(8); V, F = grid(50, 50)
    for v in V: a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); r0 = t * 0.088; v[:] = (cos(a) * r0 * (1 + 0.05 * sin(a * 7) * t ** 3), sin(a) * r0, 0.001 + 0.016 * SM(0.72, 1.0, t) * (0.6 + 0.6 * sin(a * 9 + 1) * 0.5 + 0.3) + 0.0012 * fb(v, 3, 3, 1))
    o = mesh('papel', V, F); apply(o, 'SOLIDIFY', thickness=0.0006); P.append(Piece(o, pa, 520))
    for q in range(4):
        V, F = grid(56, 56); k = []
        for v in V: a = math.atan2(v[1], v[0]); t = max(abs(v[0]), abs(v[1])); e = 1 + 0.04 * fb((cos(a), sin(a), q), 1.5, 3, q); bub = max(0, fb((v[0] * 2, v[1] * 2, q), 1.7, 3, q)) ; v[:] = (cos(a) * t * 0.06 * e, sin(a) * t * 0.06 * e, 0.0034 * bub * (1 - t ** 6)); k.append(np.clip(0.25 + bub * 1.1 + 0.25 * SM(0.85, 1, t), 0, 1))
        o = mesh('torta', V, F, k); apply(o, 'SOLIDIFY', thickness=0.0034); x, y = 0.004 * sin(q * 2.2), 0.004 * cos(q * 3); at(o, (x, y, 0.0065 + q * 0.0052), (0.02 * sin(q), 0.02 * cos(q), q)); P.append(Piece(o, m, 420 if q == 3 else 200, f'v0_{4 - q}'))
    for j in range(46): a, d = r.uniform(0, TAU), 0.055 * math.sqrt(r.random()); V, F = ico(1); P.append(Piece(at(mesh('grano', V, F), (cos(a) * d, sin(a) * d, 0.0238), (0, 0, r.uniform(0, 6)), (0.0018, 0.0011, 0.0009)), se, 12, 'v0_1'))
    return P, dict(thumb=(48, 10, 0.98))
def alhucema():
    """Lavender for the brazier and the linen, in its little sack."""
    sa, ve, li, ci = tela('saco', '#d8c49a', '#b89e6c', 1500, 0.9, 0.0008), verde('#7f9468', '#5a6e48'), pinta('espiga', '#8a78c0', '#6450a0', 0.7), pinta('cinta', '#6a3a8a', '#4a2464', 0.5); V, F = lathe([(0, 0), (0.028, 0), (0.036, 0.006), (0.04, 0.025), (0.036, 0.05), (0.02, 0.068), (0.013, 0.074), (0.02, 0.083), (0.027, 0.093), (0.0255, 0.093), (0.012, 0.076), (0, 0.075)], 72); r = random.Random(2)
    for v in V: a = math.atan2(v[1], v[0]); q = 1 + 0.09 * SM(0.045, 0.072, v[2]) * sin(a * 11) + 0.05 * fb((cos(a), sin(a), v[2] * 20), 1.2, 3, 3); v[0] *= q; v[1] *= q * 0.8
    P = [Piece(mesh('saco', V, F), sa, 820), line('cinta', [(0.0145 * cos(a), 0.0118 * sin(a), 0.0735) for a in np.linspace(0, TAU, 14)], 0.0022, ci, 120, 6, 40, 1.4)]
    for s in (-1, 1): P.append(line('lazo', [(0, -0.013, 0.074), (0.013 * s, -0.018, 0.081), (0.019 * s, -0.018, 0.072), (0.006 * s, -0.015, 0.072), (0.014 * s, -0.024, 0.05)], 0.0019, ci, 60, 6, 24, 0.5))
    for i in range(15):
        a, t = i * 2.4, 0.1 + 0.3 * math.sqrt(i / 15); H = r.uniform(0.045, 0.066); d = Vector((cos(a) * t, sin(a) * t, 1)).normalized(); b = Vector((cos(a) * 0.007, sin(a) * 0.006, 0.078)); P.append(line('tallo', [b, b + d * H * 0.5, b + d * H], 0.0006, ve, 12, 4, 4)); V, F = tube([b + d * H * 0.62, b + d * H * 0.9, b + d * H * 1.12], lambda u: 0.0029 * (0.5 + 0.5 * sin(PI * min(1, u * 0.9 + 0.1))) * (1 + 0.35 * sin(u * 34)), 8, 26); P.append(Piece(mesh('espiga', V, F), li, 64))
    return P, dict(thumb=(14, 14, 0.98), views=ONE())
def altramuces():
    pa, al = platos.Mat('estraza2'), crema('#f2cc4a', '#dca628', rough=0.18, sc=80); n = pa.noise(260, 4); pa.done(pa.mix(pa.noise(22, 4), '#cfac7c', '#b8925e'), 0.85, n, 0.0005); V, F = [], []; N, K = 60, 22
    for i in range(N + 1):
        a = i / N * TAU * 1.1
        for j in range(K + 1): t = j / K; r = 0.003 + 0.031 * t + 0.0007 * a; V.append((cos(a) * r, sin(a) * r, 0.1 * t + 0.008 * sin(a + 0.6) * t ** 3))
    F = [[i * (K + 1) + j, (i + 1) * (K + 1) + j, (i + 1) * (K + 1) + j + 1, i * (K + 1) + j + 1] for i in range(N) for j in range(K)]; o = mesh('cono', V, F); apply(o, 'SOLIDIFY', thickness=0.0007); P = [Piece(o, pa, 420)]; r = random.Random(3)
    for i in range(40): a, d = i * 2.4, 0.0275 * math.sqrt((i + 0.5) / 40); V, F = ico(3); V[:, 2] = V[:, 2] * 0.45 - 0.1 * np.exp(-(np.hypot(V[:, 0], V[:, 1]) / 0.4) ** 2) * (V[:, 2] > 0); P.append(Piece(at(mesh('chocho', V, F), (cos(a) * d, sin(a) * d, 0.092 + 0.012 * (1 - (d / 0.0275) ** 2) + r.uniform(0, 0.003)), (r.uniform(-0.7, 0.7), r.uniform(-0.7, 0.7), 0), 0.0066), al, 44, f'v0_{1 + i * 7 % 4}'))
    return P, dict(thumb=(28, 20, 0.98))
def calentitos():
    """Churros of Seville, which are called calentitos: a wheel cut with scissors, on paper."""
    m = rebozado('#e2a448', '#b87424', '#7a4214'); az = pinta('azucar', '#ffffff', '#f0ece4', 0.6); P = [plate(1.02), Piece(napkin(0.085, 0.0066, 3), papel(), 330)]; r = random.Random(1)
    for i in range(9):
        L = r.uniform(0.07, 0.1); b = r.uniform(-0.5, 0.5); V, F = tube([(-L / 2, 0, 0), (-L / 4, b * 0.016, 0.001), (L / 4, b * 0.016, -0.001), (L / 2, 0, 0)], 0.0078, 36, 40)
        c = len(V) // 36; k = []
        for j, v in enumerate(V): a = (j % 36) / 36 * TAU; q = 1 + 0.16 * cos(a * 6); v[1] = (v[1] - 0) ; n = fb(v, 120, 3, i); cen = np.array([v[0], b * 0.016 * (1 - (2 * v[0] / L) ** 2) * 1.05, 0]); v[:] = cen + (v - cen) * q * (1 + 0.05 * n); k.append(np.clip(0.4 + 0.5 * (q - 1) * 5 + n * 0.5, 0, 1))
        lay = i // 4; P.append(Piece(at(mesh('churro', V, F, k), (0.004 * sin(i * 3) + 0.004, (i % 4 - 1.5) * 0.0185 if lay < 2 else 0, 0.0165 + lay * 0.0135), (r.uniform(-0.05, 0.05), r.uniform(-0.04, 0.04), 0.2 + 0.25 * sin(i * 2.7) + (0.9 if lay else 0))), m, 330, f'v0_{[4, 4, 9, 3, 3, 2, 2, 1, 1][i] if i != 2 else 4}'))
    return P, dict(thumb=(42, 14, 0.98))
def milhoja():
    """Puff pastry, meringue, puff pastry, and sugar that ends up on your jacket."""
    ho, me = rebozado('#d89a48', '#b06e26', '#744012'), crema('#fffaf0', '#f2e6d0', rough=0.35, sc=40, depth=0.0008); m = Mat('glas'); n = m.noise(120, 5); gl = m.done(m.mix(m.step(n, 0.5, 0.62), '#ffffff', '#e2ad62'), 0.9, n, 0.0008); P = [plate(0.86)]; y0 = [0.0105, 0.0345, 0.0585]; W, D = 0.082, 0.044
    for c in range(3):      # three bites wide
        cx = (c - 1) * W / 3; nd = f'v0_{3 - c + 1}' if c else 'v0_4'; nd = f'v0_{[4, 3, 1][c]}'
        for q, z in enumerate(y0):
            for l in range(4):
                V, F = cube(12)
                for i, v in enumerate(V): p = Vector((cx + v[0] * W / 6 * 1.0, v[1] * D / 2 * (1 + 0.03 * sin(l * 5 + q)), z + (l - 1.5) * 0.0019 + v[2] * 0.0008)); p.z += 0.0011 * fb((p.x * 60, p.y * 60, l), 1, 3, q * 5 + l); p.y += 0.0012 * fb((p.x * 90, l, q), 1, 2, l); V[i] = p
                P.append(Piece(mesh('hoja', V, F), gl if q == 2 and l == 3 else ho, 56, nd))
        for q in range(2):
            V, F = cube(18)
            for i, v in enumerate(V): e = max(abs(v[0]) if c in (0, 2) and v[0] * (c - 1) > 0 else 0, abs(v[1])); bul = 1 + 0.07 * (1 - v[2] ** 2) * SM(0.6, 1, e); p = Vector((cx + v[0] * W / 6 * (bul if abs(v[0]) > 0.9 and v[0] * (c - 1) > 0 else 1), v[1] * D / 2 * bul, y0[q] + 0.012 + v[2] * 0.0085)); p.y += 0.0014 * fb(p, 110, 3, q); V[i] = p
            P.append(Piece(mesh('merengue', V, F), me, 160, nd))
    return P, dict(thumb=(26, 28, 0.98))
def roscon():
    """A ring of brioche with candied fruit, almonds and cream. There is a bean in it, and there is a king."""
    m = Mat('brioche'); n = m.noise(50, 5); c = m.ramp(m.add(m.mul(n, 0.4), m.mul(m.k, 0.7)), [(0.15, '#f0cc84'), (0.4, '#d8923c'), (0.65, '#aa5a1c'), (0.9, '#7a3a10')]); br = m.done(c, m.f('ADD', 0.24, m.mul(n, 0.15)), n, 0.0008); na, ro, vd, al, az = crema('#fffaf0', '#f4e8d2', rough=0.3), crema('#d8281c', '#a01410', rough=0.08), crema('#4a9a4a', '#2c6e30', rough=0.08), pinta('almendra', '#f2dcae', '#dcb878', 0.5), pinta('azucar', '#ffffff', '#ece8e0', 0.5); P = [plate(1.12)]; r = random.Random(2); R0, r1 = 0.058, 0.025
    for s in range(4):
        V, F = [], []; N, K = 34, 40; k = []
        for i in range(N + 1):
            a = (s + i / N) * PI / 2; bump = 1 + 0.07 * sin(a * 8) + 0.05 * fb((cos(a), sin(a), 0), 2, 3, 1)
            for j in range(K): b = j / K * TAU; x, z = cos(b), sin(b); z = z if z > -0.55 else -0.55; cut = 0.0028 * math.exp(-((b - 0.05) / 0.16) ** 2) + 0.0028 * math.exp(-((b - PI) / 0.16) ** 2); q = r1 * bump; V.append((cos(a) * (R0 + x * (q - cut)), sin(a) * (R0 + x * (q - cut)), 0.0215 + z * q * 0.82)); k.append(np.clip(0.2 + 0.7 * SM(-0.1, 0.9, z), 0, 1))
        F = [[i * K + j, (i + 1) * K + j, (i + 1) * K + (j + 1) % K, i * K + (j + 1) % K] for i in range(N) for j in range(K)]; F += [tuple(range(K)), tuple(N * K + j for j in range(K))[::-1]]; nd = f'v0_{s + 1}'; P.append(Piece(mesh('rosca', V, F, k), br, 420, nd))
        for e in (-1, 1): P.append(line('nata', [(cos(a) * (R0 + e * r1 * 0.93), sin(a) * (R0 + e * r1 * 0.93), 0.0235 + 0.0012 * sin(a * 40)) for a in np.linspace((s + 0.02) * PI / 2, (s + 0.98) * PI / 2, 16)], lambda u: 0.0042 + 0.0008 * sin(u * 40), na, 90, 8, 40, node=nd))
        for i in range(5):
            a = (s + (i + 0.5) / 5) * PI / 2; b = PI / 2 + r.uniform(-0.6, 0.6); p = Vector((cos(a) * (R0 + cos(b) * r1), sin(a) * (R0 + cos(b) * r1), 0.022 + sin(b) * r1 * 0.86)); up = Vector((cos(a) * cos(b), sin(a) * cos(b), sin(b))); rot = up.to_track_quat('Z', 'Y').to_euler(); V, F = ico(3); sz = (0.0062, 0.004, 0.0026) if i % 2 else (0.0052, 0.0052, 0.004); o = mesh('fruta', V, F); o.data.transform(Matrix.LocRotScale(p, rot, Vector(sz))); P.append(Piece(o, [ro, al, vd, al, ro][i], 50, nd))
        for i in range(26): a = (s + r.random()) * PI / 2; b = PI / 2 + r.uniform(-0.9, 0.9); V, F = ico(1); P.append(Piece(at(mesh('grano', V, F), (cos(a) * (R0 + cos(b) * r1), sin(a) * (R0 + cos(b) * r1), 0.0225 + sin(b) * r1 * 0.86), (i, i, i), r.uniform(0.001, 0.0018)), az, 10, nd))
    return P, dict(thumb=(46, 10, 0.98))
def bufanda(a, b, c):
    """A knitted scarf folded over a bar, its fringe down."""
    m = Mat('punto'); x, y, z = m.xyz(); st = m.step(m.f('SINE', m.mul(z, TAU / 0.056)), -0.06, 0.06); kn = m.mul(m.f('SINE', m.mul(x, 1500)), m.f('SINE', m.add(m.mul(z, 1300), m.mul(m.f('ABSOLUTE', m.f('SINE', m.mul(x, 750))), 2)))); co = m.mix(st, a, b); band = m.step(m.f('ABSOLUTE', m.f('SUBTRACT', z, 0.115)), 0.0375, 0.036); co = m.mix(band, co, c); s1 = m.f('SINE', m.mul(m.add(x, m.mul(z, 1.0)), 210)); co = m.mix(m.mul(m.step(m.f('ABSOLUTE', m.f('SUBTRACT', z, 0.115)), 0.024, 0.0225), m.step(s1, 0.5, 0.6)), co, a if c != a else b); pu = m.done(co, 0.92, m.add(kn, m.mul(m.noise(200, 3), 0.6)), 0.0012); P = []
    for q, (s, top, low) in enumerate([(-1, 0.34, 0.04), (1, 0.34, 0.085)]):
        V, F = grid(30, 90)
        for v in V: u, t = v[0], (v[1] + 1) / 2; z = lerp(top, low, t); an = min(1, t * 9) * PI / 2; y = s * (0.012 * sin(an) + 0.004 + 0.004 * sin(t * 7 + u * 2) * t); v[:] = (u * 0.07 * (1 - 0.06 * sin(t * 5)) + 0.006 * q, y + 0.002 * sin(u * 6 + t * 4), z + 0.012 * (1 - sin(an)) * -1 + 0.012)
        o = mesh('bufanda', V, F); apply(o, 'SOLIDIFY', thickness=0.0042); P.append(Piece(o, pu, 420))
        for i in range(17): x = (i - 8) * 0.0083 + 0.006 * q; c1 = fino(a if i % 2 else b, 0.9, 600, 0.0006); P.append(line('fleco', [(x, s * 0.013, low + 0.014), (x + 0.001 * sin(i), s * 0.0145, low - 0.006), (x + 0.003 * sin(i * 2), s * 0.013, low - 0.03)], 0.0026, c1, 14, 5, 6))
    return P, dict(thumb=(6, 24, 0.98), views=ONE())
def cafe():
    ce, ca, me = pinta('china', '#f6f1e6', '#e8e0d0', 0.12), crema('#c08a52', '#8a5426', [('#e8c89a', 60, 0.2)], 0.15, 40), metal('cuchara', '#d0d3d6', '#8a8d90'); P = [solid('platito', [(0, 0.002), (0.028, 0.002), (0.031, 0), (0.05, 0.006), (0.066, 0.011), (0.0665, 0.0128), (0.05, 0.0086), (0.03, 0.0046), (0, 0.0044)], ce, 420, 56), solid('taza', [(0, 0.005), (0.018, 0.005), (0.021, 0.0075), (0.03, 0.026), (0.036, 0.05), (0.0355, 0.0512), (0.0338, 0.05), (0.028, 0.027), (0.018, 0.011), (0, 0.01)], ce, 520, 56, node='r0_9'), line('asa', [(0.0335, 0, 0.043), (0.05, 0, 0.044), (0.052, 0, 0.028), (0.03, 0, 0.022)], 0.003, ce, 110, 9, 24, 1.5, node='r0_9'), line('cucharilla', [(-0.05, 0.028, 0.0135), (-0.01, 0.043, 0.0125), (0.03, 0.045, 0.012)], 0.0016, me, 60, 8, 14)]
    V, F = ico(3); P.append(Piece(at(mesh('pala', V, F), (0.038, 0.0445, 0.0125), (0, 0, 0), (0.0105, 0.0066, 0.0018)), me, 70))
    for i, (z, r, nd) in enumerate([(0.044, 0.0326, 'r0_1'), (0.034, 0.0302, 'r1_2'), (0.023, 0.0262, 'r2_3'), (0.0145, 0.0212, 'r3_4')]): V, F = lathe([(0, z), (r * 0.5, z), (r * 0.94, z), (r, z + 0.0012)], 44); P.append(Piece(mesh('cafe', V, F), ca, 60, nd))
    return P, dict(thumb=(36, 24, 0.98))

def vidrio(name='vidrio', col=(1, 1, 1, 1), rough=0.02, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = ior; return m
def rey():
    """The king that comes in the roscon, of china."""
    ce, ro, oo, ro2 = pinta('china', '#fbf4e6', '#efe2cc', 0.08), pinta('capa', '#b8202c', '#8a141e', 0.1), metal('oro', '#e8bc50', '#a87a24', 0.2), pinta('barba', '#6a4426', '#4a2c16', 0.2); P = [solid('cuerpo', [(0, 0), (0.0095, 0), (0.0105, 0.002), (0.0085, 0.013), (0.006, 0.0195), (0, 0.021)], ro, 260, 40), solid('tunica', [(0, 0.0004), (0.0098, 0.0004), (0.0094, 0.006), (0.007, 0.0185), (0, 0.02)], ce, 160, 30, loc=(0, -0.0016, 0)), solid('cabeza', [(0, 0.0195), (0.0036, 0.0205), (0.0051, 0.0245), (0.0042, 0.0285), (0, 0.0302)], ce, 200, 30), solid('barba', [(0, 0.0165), (0.0032, 0.0195), (0.0046, 0.0232), (0, 0.0238)], ro2, 110, 24, loc=(0, -0.0017, 0)), solid('aro', [(0.0044, 0.0278), (0.0052, 0.0278), (0.0056, 0.0318), (0.0048, 0.0318)], oo, 130, 30)]
    for i in range(6): a = i / 6 * TAU; P.append(solid('punta', [(0, 0), (0.0014, 0), (0.0002, 0.0034), (0, 0.0036)], oo, 20, 8, loc=(cos(a) * 0.0052, sin(a) * 0.0052, 0.0314))); V, F = ico(2); P.append(Piece(at(mesh('perla', V, F), (cos(a) * 0.0054, sin(a) * 0.0054, 0.0352), (0, 0, 0), 0.0008), ro, 20))
    for e in (-1, 1): V, F = ico(2); P.append(Piece(at(mesh('ojo', V, F), (e * 0.0018, -0.0047, 0.0258), (0, 0, 0), 0.00052), pinta('negro', '#0c0808', '#1a1010', 0.4), 16)); P.append(line('brazo', [(e * 0.0062, 0, 0.0165), (e * 0.0076, -0.004, 0.0118), (e * 0.0025, -0.0076, 0.0118)], 0.0019, ro, 50, 8, 12))
    P.append(block('cofre', 0.0062, 0.0042, 0.0042, oo, (0, -0.0094, 0.0128), tri=40)); return P, dict(thumb=(14, 14, 0.98), views=ONE())
def moneda(name, mat, loc=(0, 0, 0), rot=(0, 0, 0), r=0.0152, th=0.0021, tri=420, cara=True, node='v0_9'):
    """The ten-centimo piece of 1870: a lion with a shield that everybody took for a dog. Drawn here as rounded strokes, each a dome over the field."""
    CAP = [((-.22, -.28), (-.31, -.54), .15, .075, 1.0), ((-.31, -.54), (-.17, -.67), .07, .05, .9), ((-.1, -.32), (.0, -.52), .13, .065, .8), ((.0, -.52), (.1, -.67), .062, .05, .75), ((-.2, -.24), (-.03, .16), .19, .2, 1.15), ((-.02, .3), (.03, .4), .25, .23, 1.0), ((.09, .42), (.1, .42), .15, .15, 1.6), ((.15, .38), (.26, .35), .085, .06, 1.75), ((-.02, .6), (-.01, .63), .06, .035, 1.4), ((.13, .59), (.14, .62), .05, .03, 1.4),
        ((.05, .16), (.31, .16), .075, .05, 1.7), ((.03, -.02), (.3, -.1), .075, .05, 1.6), ((-.36, -.38), (-.54, -.26), .035, .034, .8), ((-.54, -.26), (-.5, .04), .034, .032, .8), ((-.5, .04), (-.63, .24), .032, .036, .8), ((-.63, .27), (-.6, .38), .075, .03, 1.0), ((-.62, -.73), (.66, -.73), .022, .022, .6)]
    def h(x, y):
        q = hypot(x, y); z = 1.5 * SM(.9, .95, q) + (0.75 * max(0, 1 - (hypot((atan2(y, x) * 40 / TAU % 1 - .5) * TAU / 40 * .86, q - .86) / .034) ** 2) ** .5 if .8 < q < .91 else 0)
        for (ax, ay), (bx, by), r0, r1, k in CAP:
            dx, dy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9))); d = hypot(x - ax - dx * t, y - ay - dy * t); R = lerp(r0, r1, t)
            if d < R: z = max(z, k * (1 - (d / R) ** 2) ** .5 * (1 + (.22 * sin(atan2(y - .34, x - .02) * 17 + 9 * hypot(x - .02, y - .34)) if r0 == .25 else 0)))
        e = hypot((x - .43) / .2, (y + .04) / .31)
        if e < 1: z = max(z, 1.1 if e > .84 or abs(x - .43) < .018 or abs(y + .04) < .02 else .72)
        if hypot(x - .13, y - .455) < .02: z = .7
        return z * .00026 * r / .0152 if cara else 1.5 * SM(.9, .95, q) * .00026
    N, K, V, F = 220, 84, [(0, 0, th / 2 + h(0, 0))], []
    for i in range(1, K + 1):
        for j in range(N): a = j / N * TAU; q = i / K; V.append((cos(a) * q * r, sin(a) * q * r, th / 2 + h(cos(a) * q, sin(a) * q)))
    for q, z in ((1.012, th * .3), (1.012, -th * .3), (.985, -th / 2 - .0002), (.9, -th / 2 - .0002), (.88, -th / 2)):
        for j in range(N): a = j / N * TAU; V.append((cos(a) * q * r, sin(a) * q * r, z))
    V.append((0, 0, -th / 2)); L = K + 5; F += [[0, 1 + j, 1 + (j + 1) % N] for j in range(N)]
    for i in range(L - 1): F += [[1 + i * N + j, 1 + (i + 1) * N + j, 1 + (i + 1) * N + (j + 1) % N, 1 + i * N + (j + 1) % N] for j in range(N)]
    F += [[1 + (L - 1) * N + (j + 1) % N, 1 + (L - 1) * N + j, len(V) - 1] for j in range(N)]; return Piece(at(mesh(name, V, F), loc, rot), mat, tri, node)
def cobre():
    m = Mat('cobre'); n, g = m.noise(70, 5), m.noise(260, 4); c = m.mix(m.step(n, 0.4, 0.72), '#c9713c', '#7d3f1e'); c = m.mix(m.mul(m.step(g, 0.62, 0.78), 0.55), c, '#3d5a48'); return m.done(c, m.f('ADD', 0.3, m.mul(n, 0.3)), m.add(m.mul(n, 0.3), m.mul(g, 0.5)), 0.00012, 1.0)
def perra(): return [moneda('perra', cobre(), (0, 0, 0.0012), (0, 0, 0.12), tri=900)], dict(thumb=(66, 8, 0.98), views=ONE())
def perras():
    """A few of them, as they fall out of a pocket."""
    c, P = cobre(), []; T = [(0, 0, .0011, 0, 0, .3), (.004, .003, .0036, .05, .03, 1.7), (-.002, .001, .0062, -.05, .05, .15), (.026, .006, .0011, 0, 0, 2.6), (-.021, -.017, .0011, 0, 0, 4.0), (.014, -.021, .0034, .28, .12, 5.2), (-.022, .014, .005, -.12, -.36, 1.0)]
    for i, (x, y, z, a, b, g) in enumerate(T): P.append(moneda('perra', c, (x, y, z), (a, b, g), tri=300 if i in (2, 3, 4) else 170, cara=i != 4))
    return P, dict(thumb=(40, 12, 0.98), views=ONE())
COSAS = dict(perra=perra, perras=perras, rey=rey, nazareno=nazareno, caramelo=caramelo, medalla=medalla, capirote=capirote, romero=romero, abanico=abanico, castanuelas=castanuelas, peineta=peineta, manton=manton, azulejo=azulejo, bucaro=bucaro, farolillo=farolillo, mermelada=mermelada, yemas=yemas, pestinos=pestinos, tortas=tortas, alhucema=alhucema, altramuces=altramuces, calentitos=calentitos, milhoja=milhoja, roscon=roscon, cafe=cafe,
    bufanda_v=lambda: bufanda('#1f7a45', '#f2efe4', '#1f7a45'), bufanda_r=lambda: bufanda('#c01c1c', '#f4efe6', '#c01c1c'))
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = os.path.abspath(a[0])
    for n in (a[1:] or COSAS):
        try: reset(); random.seed(5); P, k = COSAS[n](); serve(n, P, out, scale_uv=lambda p: 0.7 if p.o.name.startswith(('plate', 'cono', 'papel')) else 1.0, **k)
        except Exception as e: import traceback; print('## Error', n, repr(e), traceback.format_exc().splitlines()[-3:], flush=True)
