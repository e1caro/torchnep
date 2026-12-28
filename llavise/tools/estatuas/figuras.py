# The high models of the statues of the Alameda.
#   blender -b --factory-startup -P figuras.py -- <src> <rigs.json> <out> <hercules|cesar|leon> [grain=1]
# src: heads, bodies and feet unpacked with tools/esculpir/saca.mjs. Writes <out>/<name>_<part>.npz (p, f) for each part that moves on its own. grain 2 = half the detail, for a quick look.
import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from escultura import *

A = sys.argv[sys.argv.index('--') + 1:]
SRC, RIGS, OUT, NAME = A[:4]
G = float(A[4]) if len(A) > 4 else 1.
os.makedirs(OUT, exist_ok=True)
C = Cast(SRC, RIGS)
T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def save(part, p, f):
    np.savez(f'{OUT}/{NAME}_{part}.npz', p=p.astype(np.float32), f=f.astype(np.int32))
    say(part, len(f), 'tris', p.min(0).round(3), p.max(0).round(3))


# ---------------------------------------------------------------- meshes
def loop(p, f):
    """One step of Loop's subdivision of a closed mesh."""
    n = len(p)
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    o = np.concatenate([f[:, 2], f[:, 0], f[:, 1]])
    k = np.sort(e, 1)
    u, inv = np.unique(k[:, 0] * n + k[:, 1], return_inverse=True)
    a, b = u // n, u % n
    op, c = np.zeros((len(u), 3)), np.zeros(len(u))
    np.add.at(op, inv, p[o])
    np.add.at(c, inv, 1)
    m = np.where((c == 2)[:, None], (p[a] + p[b]) * .375 + op * .125, (p[a] + p[b]) * .5)
    s, d = np.zeros((n, 3)), np.zeros(n)
    np.add.at(s, a, p[b]); np.add.at(s, b, p[a]); np.add.at(d, a, 1); np.add.at(d, b, 1)
    B = np.where(d == 3, 3 / 16, 3 / (8 * np.maximum(d, 1)))
    q = p * (1 - d * B)[:, None] + s * B[:, None]
    i = inv.reshape(3, -1).T + n
    return np.concatenate([q, m]), np.concatenate([np.c_[f[:, 0], i[:, 0], i[:, 2]], np.c_[f[:, 1], i[:, 1], i[:, 0]], np.c_[f[:, 2], i[:, 2], i[:, 1]], i])


def normals(p, f):
    n = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    r = np.zeros_like(p)
    for i in range(3):
        np.add.at(r, f[:, i], n)
    return r / np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-12)


def some(p, f, keep):
    f = f[keep[f].all(1)]
    u, i = np.unique(f, return_inverse=True)
    return p[u], i.reshape(-1, 3)


def largest(p, f):
    r = pieces(f, len(p))
    k = np.bincount(r[f[:, 0]], minlength=len(p)).argmax()
    return some(p, f, r == k)


def hand(v, part, side, wri, to, palm, curl, g=1.1, spread=0., thumb=(0, 0, 0), k=.008):
    """side 'L' or 'R'. to: where the fingers point, palm: where the palm looks. curl: degrees of index..little, one number or one for each joint.
    thumb: (towards the palm, away from the fingers, bend of its two joints)."""
    B, turn = 'Bip01 ' + side + ' ', {}
    s = 1 if side == 'L' else -1
    h, m, a, b, t = (C.at(side + ' ' + n) for n in ('Hand', 'Finger2', 'Finger1', 'Finger4', 'Finger02'))
    d = unit(m - h)
    n = np.cross(d, a - b)
    n = unit(n - d * (n @ d))
    n = n if (t - h) @ n > 0 else -n
    across = unit(np.cross(d, n))
    index = 1 if (a - b) @ across > 0 else -1                                          # which way along `across` the index lies
    for i, c in enumerate(curl):
        c = c if hasattr(c, '__len__') else (c * .9, c, c * .8)
        for e, q in zip(c, ('', '1', '2')):
            j = f'{B}Finger{i + 1}{q}'
            turn[j] = C.bend(j, across, e) @ (C.bend(j, n, spread * (1.5 - i) * index * -1) if not q else np.eye(3))
    t0, t1 = C.at(side + ' Finger0'), C.at(side + ' Finger01')
    dt = unit(t1 - t0)
    turn[B + 'Finger0'] = C.bend(B + 'Finger0', np.cross(dt, n), thumb[0]) @ C.bend(B + 'Finger0', n, -index * thumb[1])
    for q in ('Finger01', 'Finger02'):
        turn[B + q] = C.bend(B + q, np.cross(dt, -across * index), thumb[2])
    p, f, j, w = C.read(part, 'body', turn)
    p0 = C.read(part, 'body')[0]
    ok = ((p0 - h) @ d > -.03) & (p0[:, 0] * s > .4)
    q, f = weld(*some(p, f, ok))
    q, f = close(*largest(q, f))
    for _ in range(2):
        q, f = loop(q, f)
    to, palm = unit(to), np.asarray(palm, float)
    palm = unit(palm - to * (palm @ to))
    R = np.stack([to, palm, np.cross(to, palm)], 1) @ np.stack([d, n, np.cross(d, n)], 1).T
    v.mesh((q - h) @ R.T * g + wri, f, k)
    return lambda x, y, z: wri + to * x * g + palm * y * g + np.cross(to, palm) * z * g


def foot(v, side, ank, yaw, g=1.12, k=.02):
    s = 1 if side == 'L' else -1
    p, f, *_ = C.read('a_feet', 'body')
    a, t = C.at(side + ' Foot'), C.at(side + ' Toe0')
    q, f = weld(*some(p, f, (p[:, 0] * s > 0) & (p[:, 1] < .135)))
    q, f = close(*largest(q, f))
    for _ in range(2):
        q, f = loop(q, f)
    y0 = math.degrees(math.atan2(t[0] - a[0], t[2] - a[2]))
    q = (q - V(a[0], 0, a[2])) @ rot((0, 1, 0), yaw - y0).T * g
    v.mesh(q + V(ank[0], 0, ank[2]), f, k)


def head(part, E, g=1., shape=None, R=None):
    """Head of the cast as a closed mesh about the point between the eyes, moved to E."""
    p, f, *_ = C.read(part, 'head')
    e = (C.at('LEye') + C.at('REye')) / 2
    q, f = weld(p - e, f)
    q, f = close(*largest(q, f))
    for _ in range(3):
        q, f = loop(q, f)
    if shape is not None:
        q = shape(q)
    return q, f, (lambda x, y, z: E + (np.eye(3) if R is None else R) @ V(x, y, z) * g)


def scatter(p, gap, rng, tries=None):
    """Indices of points at least `gap` apart."""
    keep, cell = [], {}
    for i in rng.permutation(len(p)):
        c = tuple(np.floor(p[i] / gap).astype(int))
        if all(np.linalg.norm(p[i] - p[j]) > gap for a in (-1, 0, 1) for b in (-1, 0, 1) for d in (-1, 0, 1) for j in cell.get((c[0] + a, c[1] + b, c[2] + d), ())):
            keep.append(i)
            cell.setdefault(c, []).append(i)
    return keep


def lock(v, p, d, n, L, r, rng, curl=1.4, lift=.25, k=.003, seg=7, strands=3, tip=.25):
    """A lock of carved hair: from p, along d, lying on a surface of normal n; it waves and ends in a curl."""
    d, n = unit(d), unit(n)
    d = unit(d - n * (d @ n) + n * lift)
    s = np.cross(n, d)
    ph, w = rng.uniform(0, 6.3), rng.uniform(.75, 1.25) * curl * rng.choice([-1, 1])
    path, c, a = [], np.array(p, float), 0.
    for i in range(seg + 1):
        t = i / seg
        path.append(c.copy())
        a = w * (.55 * math.sin(ph + t * 4.5) + t * t * .9)
        c = c + (d * math.cos(a) + s * math.sin(a) - n * lift * 1.3 * t) * L / seg
    for j in range(strands):
        o = (j - (strands - 1) / 2) * r * .8
        q = [(c + s * o * (1 - .6 * i / seg) + n * (r * .35 if j == 1 else 0), r * (.72 if strands > 1 else 1) * (1 - (1 - tip) * (i / seg) ** 1.5)) for i, c in enumerate(path)]
        v.chain(q, k)


# ---------------------------------------------------------------- cloth: hung by its pins over the figure with Blender's own cloth
def drape(p, f, pins, body, frames=70, mass=.4, stiff=18, bend=1.5, gap=.008, wind=None, shrink=0.):
    S = bpy.context.scene
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    B = lambda q: np.c_[q[:, 0], -q[:, 2], q[:, 1]]

    def obj(n, p, f):
        me = bpy.data.meshes.new(n)
        me.from_pydata(B(p).tolist(), [], f.tolist())
        o = bpy.data.objects.new(n, me)
        S.collection.objects.link(o)
        return o
    b = obj('body', *body)
    c = b.modifiers.new('c', 'COLLISION')
    b.collision.thickness_outer, b.collision.cloth_friction = gap, 12
    o = obj('cloth', p, f)
    g = o.vertex_groups.new(name='pin')
    for i, w in enumerate(pins):
        if w > 0:
            g.add([i], float(w), 'REPLACE')
    m = o.modifiers.new('cl', 'CLOTH')
    s, q = m.settings, m.collision_settings
    s.quality, s.mass, s.tension_stiffness, s.compression_stiffness, s.shear_stiffness, s.bending_stiffness = 6, mass, stiff, stiff, stiff / 2, bend
    s.vertex_group_mass, s.air_damping, s.shrink_min = 'pin', 2, shrink
    q.use_collision, q.collision_quality, q.distance_min, q.use_self_collision = True, 3, gap, False
    if wind is not None:
        w = bpy.data.objects.new('w', None)
        S.collection.objects.link(w)
        bpy.context.view_layer.objects.active = w
        w.select_set(True)
        bpy.ops.object.forcefield_toggle()
        w.field.type, w.field.strength, w.field.noise = 'WIND', np.linalg.norm(wind), 1
        from mathutils import Vector
        w.rotation_euler = Vector((wind[0], -wind[2], wind[1])).to_track_quat('Z', 'Y').to_euler()
    S.frame_start, S.frame_end = 1, frames
    m.point_cache.frame_end = frames
    for i in range(1, frames + 1):
        S.frame_set(i)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    r = np.zeros(len(e.vertices) * 3, np.float32)
    e.vertices.foreach_get('co', r)
    r = r.reshape(-1, 3).astype(float)
    return np.c_[r[:, 0], r[:, 2], -r[:, 1]]


def sheet(nu, nv, at):
    """Grid mesh: at(u, v) -> point, u and v in 0..1."""
    p = np.array([at(i / (nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)])
    i = (np.arange(nu - 1)[None] + np.arange(nv - 1)[:, None] * nu).ravel()
    return p, np.concatenate([np.c_[i, i + 1, i + nu + 1], np.c_[i, i + nu + 1, i + nu]])


def shell(p, f, t):
    """A sheet given thickness (t: a number, or one per point) and closed."""
    n, N = normals(p, f), len(p)
    e = {}
    for a, b, c in f:
        for x, y in ((a, b), (b, c), (c, a)):
            e[(x, y)] = 1
    r = [(a, b) for a, b in e if (b, a) not in e]
    t = np.broadcast_to(np.asarray(t, float), N)[:, None]
    return np.concatenate([p + n * t / 2, p - n * t / 2]), np.concatenate([f, f[:, ::-1] + N, np.array([(b, a, a + N) for a, b in r]), np.array([(b, a + N, b + N) for a, b in r])])


def coarse(v, q=4):
    w = Vol(v.lo, v.lo + 1, 1)
    w.a, w.h = v.a[::q, ::q, ::q].copy(), v.h * q
    return w.out()


def skirt(v, P, y0, y1, a, b, flare, folds, seed, amp=.018, wall=.012, k=.006, hollow=.07, over=()):
    """Cloth round the hips: from height y0 down to y1(angle), an ellipse a x b that opens downwards, with folds that grow.
    over: thighs that push it out, [(from, to, radius, radius)]."""
    R, o = P.R.T.astype(np.float32), P.o
    ph = np.random.default_rng(seed).uniform(0, 6.3, 6)

    def f(x, y, z):
        x, y, z = x - o[0], y - o[1], z - o[2]
        X, Y, Z = (R[i, 0] * x + R[i, 1] * y + R[i, 2] * z for i in range(3))
        th, rho = np.arctan2(X, Z), np.sqrt(X * X + Z * Z)
        low = y1(th)
        t = np.clip((y0 - Y) / (y0 - low), 0, 1.1)
        w = th * folds + 1.1 * np.sin(2 * th + ph[0]) + .7 * np.sin(3 * th + ph[1] + 2.5 * t) + .5 * t * np.sin(5 * th + ph[2])
        s = np.sin(w)
        s = s * .75 + .25 * np.sin(2 * w + ph[3]) + .25 * np.sin(w * 2.7 + ph[4]) * t
        e = 1 / np.sqrt((np.sin(th) / a) ** 2 + (np.cos(th) / b) ** 2)
        rr = e * (1 + flare * t) + amp * (.18 + t) * s
        d = (rho - rr) * .8
        for a0, b0, ra, rb in over:                                                      # what the cloth lies on
            A0, B0 = [P.R.T @ (np.asarray(q, float) - o) for q in (a0, b0)]
            ab = B0 - A0
            u = np.clip(((X - A0[0]) * ab[0] + (Y - A0[1]) * ab[1] + (Z - A0[2]) * ab[2]) / (ab @ ab), 0, 1)
            c = np.sqrt((X - A0[0] - u * ab[0]) ** 2 + (Y - A0[1] - u * ab[1]) ** 2 + (Z - A0[2] - u * ab[2]) ** 2) - (ra + (rb - ra) * u) - amp * .35 * s * t
            q = np.maximum(.05 - np.abs(d - c), 0) / .05
            d = np.minimum(d, c) - q * q * .0125
        d0 = d
        top, bot = Y - y0, low + .006 * np.sin(w * 1.3) - Y
        d = np.maximum(np.maximum(d, top), bot)
        return np.maximum(d, -np.maximum(np.maximum((rho - rr) * .8, d0) + wall, Y - low - hollow)) if hollow else d
    r = max(a, b) * (1 + flare) + amp * 1.5 + (.06 if over else 0)
    v.func(o - V(r + .03, .75, r + .03), o + V(r + .03, .2, r + .03), f, k)


def plinth(v, x, z, y=.075):
    v.slab(V(0, -y / 2, 0), V(x, y / 2 + .002, z), None, .008, .006)
    v.slab(V(0, -y * .82, 0), V(x + .012, y * .18, z + .012), None, .006, .004)


def lionface(v, H, g, k=.009, dead=False):
    """Upper half of a lion's head seen from the front: H(x, y, z) with the origin between its eyes, z forward."""
    q = lambda *r: [(H(x, y, z), w * g) for x, y, z, w in r]
    M = H.R
    v.ell(H(0, .022, -.075), V(.092, .074, .110) * g, M, .02)
    for s in (-1, 1):
        v.chain(q((s * .015, .034, -.01, .034), (s * .015, .006, .045, .030), (s * .014, -.014, .088, .026)), .012)             # the broad flat bridge of the nose
        v.chain(q((s * .014, .058, .005, .020), (s * .012, .035, .040, .014)), .012)
    v.ell(H(0, -.010, .112), V(.033, .0150, .013) * g, M @ rot((1, 0, 0), 14), .005)
    v.ell(H(0, -.023, .113), V(.013, .013, .009) * g, M, .005)
    for s in (-1, 1):
        v.ell(H(s * .018, -.015, .123), V(.0085, .005, .008) * g, M @ rot((0, 0, 1), s * 28), .003, 'cut')
        v.ell(H(s * .029, -.045, .084), V(.032, .025, .032) * g, M, .012)
        v.ell(H(s * .042, -.040, .052), V(.029, .031, .044) * g, M, .014)
        v.chain(q((s * .014, .036, .040, .012), (s * .038, .044, .030, .019), (s * .066, .034, .004, .019), (s * .084, .012, -.03, .014)), .010)     # brow
        v.ell(H(s * .066, -.022, -.004), V(.036, .042, .056) * g, M, .020)
        v.ell(H(s * .040, .014, .034), V(.022, .012, .020) * g, M @ rot((0, 0, 1), s * 16), .006, 'cut')
        v.ell(H(s * .0405, .012, .017), V(.0150, .0125, .0145) * g, M, .002)
        if not dead:
            v.ell(H(s * .0395, .012, .0325), V(.0048, .0052, .006) * g, M, .0015, 'cut')
        up = .026 if not dead else .018
        v.chain(q((s * .020, .004, .040, .0042), (s * .040, up, .032, .0062), (s * .062, .018, .012, .0048)), .004)
        v.chain(q((s * .020, .002, .040, .0038), (s * .040, -.003, .032, .0046), (s * .062, .015, .012, .0040)), .004)
        v.chain(q((s * .020, .002, .041, .0024), (s * .024, -.018, .052, .0016)), .004, 'cut')
        for i in range(4):
            for j in range(4):
                v.ball(H(s * (.026 + j * .009), -.036 - i * .008, .1160 - j * .0080 - i * .0015), .0021 * g, .002, 'cut')
        R = M @ rot((0, 0, 1), s * -30)
        v.ell(H(s * .084, .078, -.070), V(.031, .033, .015) * g, R, .010)
        v.ell(H(s * .083, .078, -.056), V(.020, .022, .013) * g, R, .006, 'cut')
    v.chain(q((0, -.030, .117, .0026), (0, -.066, .113, .0034)), .004, 'cut')


def pelt(v, c, r, R, n, rng, L, w, keep=lambda e: True, flow=(0, -1, -.25), lift=.10, curl=1.1, k=.003, gap=None):
    """Locks all over an egg (centre c, radii r, turned by R), lying down and flowing the way of `flow`. keep(direction) says where."""
    flow = np.asarray(flow, float)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n
        a, q = i * 2.39996, math.sqrt(1 - y * y)
        e = V(math.cos(a) * q, y, math.sin(a) * q)
        if not keep(e):
            continue
        nr = unit(e / r)
        d = flow - nr * (flow @ nr) + V(rng.uniform(-.2, .2), 0, rng.uniform(-.2, .2))
        if np.linalg.norm(d) < .15:
            d = V(e[0], 0, -1)
        lock(v, c + R @ (e * r) * .97, R @ d, R @ nr, L * rng.uniform(.8, 1.25), w * rng.uniform(.85, 1.2), rng, curl, lift, k)


def mane(v, H, g, rows, rng, r=.0125):
    """Rings of locks round the face: (radius x, radius y, depth, length, number, angle from, angle to, outward, back). Angle 0 is the crown."""
    for rx, ry, z, L, n, a0, a1, out, back in rows:
        for i in range(n):
            a = math.radians(a0 + (a1 - a0) * (i + rng.uniform(.3, .7)) / n)
            e = V(math.sin(a), math.cos(a), 0)
            p = V(e[0] * rx, e[1] * ry, z + rng.uniform(-.010, .010))
            d = e * out + V(0, -.5 * (1 - max(0, math.cos(a))), 0) + V(0, 0, -back)
            lock(v, H(*p), H.R @ d, H.R @ unit(e + V(0, 0, .35)), L * g * rng.uniform(.8, 1.2), r * g * rng.uniform(.85, 1.2), rng, 1.2, .16)


# ================================================================ Hercules, with the jaw of Charles V
def hercules():
    rng = np.random.default_rng(3)
    h = .0025 * G
    P = Frame(V(-.022, .985, -.01), rot((0, 0, 1), -7) @ rot((0, 1, 0), -6))
    K = Frame(V(.004, 1.345, .0), rot((0, 0, 1), 5) @ rot((0, 1, 0), 5) @ rot((1, 0, 0), -4))
    v = Vol((-.60, -.10, -.42), (.42, 1.66, .36), h)
    torso(v, K, P, 1.06)
    hR, kR, aR = P(-.098, -.03, 0), V(-.118, .515, .022), V(-.088, .085, -.035)
    hL, kL, aL = P(.1, -.03, 0), V(.158, .515, .128), V(.182, .09, .03)
    leg(v, hR, kR, aR, ((-.25, 0, 1), (-.3, 0, 1)), -1, 1.08)
    leg(v, hL, kL, aL, ((.35, 0, 1), (.45, 0, 1)), 1, 1.08)
    foot(v, 'R', aR, -22)
    foot(v, 'L', aL, 30)
    # his right arm leans on the club
    sR, eR, wR = K(-.205, .125, -.015), V(-.360, 1.190, -.085), V(-.402, .960, .0)
    v.ell(K(-.17, .10, -.005), V(.055, .06, .05), None, .03)
    arm(v, sR, eR, wR, (.35, 0, 1), -1, 1.12)
    # the club: a trunk with stumps of branches
    a, b = V(-.408, .842, .070), V(-.42, .02, .150)
    v.chain([(a + V(0, .012, -.002), .031), (lerp(a, b, .06), .026), (lerp(a, b, .25), .029), (lerp(a, b, .6), .045), (lerp(a, b, .88), .060), (b + V(0, .03, 0), .054)], .008)
    for i in range(16):
        t, q = .22 + .75 * (i + rng.uniform(0, .6)) / 16, i * 2.4 + rng.uniform(-.3, .3)
        c, r = lerp(a, b, t), .024 + .034 * t
        n = V(math.cos(q), .1, math.sin(q))
        v.chain([(c + n * r * .7, .021 * (.5 + t)), (c + n * r * 1.22 - V(0, .012, 0), .012 * (.5 + t))], .012)
        v.ball(c + n * r * 1.5 - V(0, .012, 0), .008 * (.5 + t), .006, 'cut')
    hand(v, 'b_m7', 'R', wR, V(-.05, -.42, .9), V(.05, -.9, -.42), ((18, 42, 30), (20, 44, 32), (22, 46, 34), (24, 48, 36)), 1.16, 5, (12, 22, 18))
    say('body')
    # the lion's skin, in a clay of its own, so that its hair can be told from the hero's skin
    u = Vol(v.lo, v.hi, h)
    for s in (-1, 1):                                                                    # forepaws knotted on the breast
        for o in (-.020, .0, .020):
            q = K.R @ V(-s * o * .55, o, 0)
            u.chain([(K(s * .155, .160, -.05) + q, .026), (K(s * .120, .155, .062) + q, .023), (K(s * .055, .100, .112) + q * .7, .019), (K(s * .012, .062, .130) + q * .4, .016)], .012)
        c = [(K(s * .010, .055, .134), .019), (K(-s * .036, .005, .134), .021), (K(-s * .056, -.055, .126), .026)]
        u.chain(c, .008)
        for i in range(4):
            o = (i - 1.5) * .0155
            q = c[-1][0] + K.R @ V(o - s * .006, -.024, .010 - abs(i - 1.5) * .003)
            u.ell(q, V(.0085, .015, .0105), K.R, .003)
            u.chain([(q + K.R @ V(0, -.008, .009), .0040), (q + K.R @ V(0, -.022, .009), .0010)], .002)
    u.ell(K(0, .060, .140), V(.032, .026, .021), K.R, .006)
    skirt(u, P, .075, lambda t: -.17 - .05 * np.sin(t * 1. + 2.2) + .025 * np.sin(3 * t + 1), .160, .126, .15, 9, 5, .014, over=[(hL, kL, .098, .072)])      # a strip of it about the hips
    ring = v.around(P, lambda t: .060 + .012 * math.sin(2 * t), 28, .010, .19)
    for dy, r in ((.012, .0125), (-.010, .0135)):
        u.chain([(c + V(0, dy + .004 * math.sin(i * 1.7), 0), r) for i, c in enumerate(np.r_[ring, ring[:1]])], .008)
    u.ell(P(.085, .045, .118), V(.028, .025, .022), P.R, .008)
    for x, l, r in ((.105, .33, .024), (.058, .24, .020)):
        for o in (-.45, .45):
            u.chain([(P(.085 + o * r, .03, .122), r * .7), (P(x + o * r, -.09, .146), r * .72), (P(x + .004 + o * r, -l * .75, .148), r * .8), (P(x + .010 + o * r * .3, -l, .146), r * .35)], .008)
    # the skin itself falls behind
    body = coarse(v, max(2, round(7 / G)))
    top = [K(.160, .172, .030), K(.190, .170, -.050), K(.125, .205, -.105), K(0, .225, -.130), K(-.125, .205, -.105), K(-.190, .170, -.050), K(-.160, .172, .030)]

    def cut(w, t):
        i = min(int(w * 6), 5)
        q, side = lerp(top[i], top[i + 1], w * 6 - i), (w - .5) * 2
        wide = 1 + .22 * t + .14 * math.sin(t * math.pi * 2.2) * abs(side)
        end = 1.16 - .08 * math.cos(side * 5.2) - .05 * abs(side)
        return V(lerp(q[0], side * -.27, min(t * 3, 1)) * wide, q[1] - t * end, lerp(q[2], -.27, min(t * 3, 1)) - .04 * t)
    nu, nv = 61, 81
    p, f = sheet(nu, nv, cut)
    pins = np.zeros(len(p))
    pins[:nu] = 1
    p = drape(p, f, pins, body, 70, .5, 20, 1.6, .012, V(.5, 0, 1.) * 2)
    say('cloth', p.min(0).round(2), p.max(0).round(2))
    ends = p[nu * (nv - 1) + 5], p[nu * nv - 6], p[nu * (nv - 1) + nu // 2]
    p, f = loop(p, f)
    p, f = loop(p, f)
    q, g = shell(p, f, .016)
    u.mesh(q, g, .007)
    for c in ends[:2]:                                                                   # hind paws and tail
        u.chain([(c + V(0, .05, 0), .020), (c + V(0, -.02, .0), .024), (c + V(0, -.055, .008), .028)], .014)
        for i in range(4):
            u.ell(c + V((i - 1.5) * .016, -.078, .018), V(.0085, .015, .011), None, .003)
    c = ends[2]
    u.chain([(c + V(0, .06, -.006), .018), (c + V(.02, -.03, -.02), .014), (c + V(.06, -.09, -.03), .012), (c + V(.08, -.14, -.02), .011)], .01)
    for i in range(9):
        lock(u, c + V(.08, -.135, -.02), V(rng.uniform(-.3, .5), -1, rng.uniform(-.4, .4)), V(rng.uniform(-1, 1), 0, rng.uniform(-1, 1)), .075, .009, rng)
    skin = u.a.copy()
    v.put(tuple(slice(0, n) for n in v.n), u.a, .004)
    plinth(v, .46, .32)
    q, f = v.out()
    u.a = skin
    m = smooth(.006, .001, u.read(q))
    n = normals(q, f)
    w = noise(q * V(1, .22, 1) + .02 * np.stack([noise(q, 9, 5), noise(q, 9, 6), noise(q, 9, 7)], 1), 95, 1) * .6 + noise(q * V(1, .25, 1), 45, 4) * .7
    save('cuerpo', q + n * (m * w * .0040)[:, None], f)

    # his left arm holds out the three apples of the Hesperides
    sL, eL, wL = K(.205, .125, -.015), V(.338, 1.232, -.03), V(.345, 1.262, .232)
    a = Vol((.08, 1.10, -.16), (.56, 1.62, .52), .0018 * G)
    a.ell(sL + V(-.02, -.005, 0), V(.06, .062, .056), None, .02)
    arm(a, sL, eL, wL, (-.1, .2, 1), 1, 1.12)
    at = hand(a, 'b_m7', 'L', wL, V(.02, .06, 1), V(-.14, 1, -.05), ((16, 34, 26), (18, 36, 28), (20, 38, 30), (22, 40, 32)), 1.16, 5, (14, 14, 14))
    for x, y, z in ((.068, .044, .020), (.072, .044, -.026), (.108, .046, -.002)):
        c = at(x, y, z)
        a.ell(c, V(.028, .0265, .028), None, .002)
        a.ball(c + V(0, .031, 0), .005, .010, 'cut')
        a.chain([(c + V(0, .024, 0), .0026), (c + V(.004, .036, .002), .002)], .002)
    save('brazo', *a.out())

    # head: a face of the cast with a longer jaw thrust forward, a beard, and the lion's face for a hood
    E = K(.004, .340, .066)
    R = rot((0, 1, 0), 12) @ rot((1, 0, 0), 7)
    np.savez(f'{OUT}/{NAME}_pivots.npz', brazo=sL, cabeza=K(0, .19, -.03), cuerpo=V(0, 0, 0), cara=E)
    q, f, H = head('h_m13', E, 1.03, lambda q: habsburg(q, .017, .16), R)
    Q = np.array([H(*c) for c in q])
    v = Vol(E - V(.30, .34, .34), E + V(.30, .30, .27), .0016 * G)
    v.mesh(Q, f, .002)
    nose(v, H, q, 1.03)
    face(v, H, 1.03, stern=1)
    n = normals(Q, f)
    for s in (-1, 1):                                                                    # neck of a bull
        v.chain([(H(s * .072, -.035, -.115), .022), (H(s * .058, -.12, -.075), .025), (H(s * .028, -.215, -.03), .018)], .016)
        v.chain([(H(s * .045, -.06, -.15), .03), (H(s * .06, -.15, -.15), .038), (H(s * .09, -.22, -.14), .04)], .02)
    v.chain([(H(0, -.10, -.085), .062), (H(0, -.29, -.09), .066)], .02)
    # beard and moustache
    x, y, z = q.T
    line = -.030 - .75 * np.clip(np.abs(x) - .035, 0, 1) + 1.05 * np.clip(np.abs(x) - .052, 0, 1)
    m = (y < line - .030) & (y > -.150) & (z > -.080) & (n @ (R @ V(0, -.2, 1)) > -.75) & ~((np.abs(x) < .024) & (y > -.092) & (y < -.058))
    m |= (np.abs(x) > .058) & (y < .0) & (y > -.12) & (z > -.085) & (z < -.045)
    i = np.nonzero(m)[0]
    for j in np.array(i)[scatter(Q[i], .0125, rng)]:
        c = q[j]
        low = smooth(-.06, -.13, c[1])
        lock(v, Q[j] - n[j] * .003, R @ V(-c[0] * 3.0 + rng.uniform(-.25, .25), -1, .28), n[j], lerp(.028, .050, low), lerp(.0052, .0074, low), rng, 1.9, .34, .0022, 6)
    for s in (-1, 1):
        for t in range(5):
            lock(v, H(s * (.005 + .005 * t), -.0505 - .0012 * t, .034 - .0014 * t), R @ V(s * 1, -.42 - .10 * t, -.15), R @ V(s * .2, 0, 1), .034, .0046, rng, .9, .22, .002, 6)
    for t in range(15):                                                                  # curls on the brow, under the hood
        a = math.radians(-84 + 168 * t / 14)
        lock(v, H(math.sin(a) * .072, .046 + math.cos(a) * .024, .010 - (1 - math.cos(a)) * .055), R @ V(math.sin(a) * .5, -.7, .5), R @ V(math.sin(a), .2, 1), .034, .0064, rng, 2.2, .35, .0022, 6)
    say('face')
    # the hood
    L = Frame(H(0, .128, -.010), R @ rot((1, 0, 0), -4))
    lionface(v, L, 1.0, dead=True)
    for s in (-1, 1):
        for d in (-.014, .008):                                                          # the edge of the upper jaw goes down the sides of the face
            v.chain([(L(s * (.056 - d * .4), -.045, .046), .013), (H(s * (.092 - d), .055, -.022 + d), .015), (H(s * (.102 - d), -.03, -.040 + d), .016), (H(s * (.108 - d), -.11, -.044 + d), .017), (H(s * (.112 - d), -.17, -.044 + d), .014)], .010)
        for x, l, r in ((.034, .036, .0080), (.021, .013, .0046), (.012, .012, .0042), (.003, .011, .0040), (.050, .018, .0058), (.060, .014, .0050)):
            zz = .090 - .008 * (x > .03) - .022 * (x > .045) - .012 * (x > .055)
            v.chain([(L(s * x, -.060, zz), r), (L(s * x, -.062 - l * .6, zz + .004), r * .72), (L(s * x, -.062 - l, zz + .003), r * .22)], .003)
    for s in (-1, 1):
        for t in range(12):
            y0 = .050 - .017 * t
            lock(v, H(s * (.098 + .012 * smooth(.04, -.10, y0)), y0, -.022 - .020 * smooth(.05, -.03, y0)), R @ V(s * .35, -1, -.55), R @ V(s * .8, 0, .8), .055, .0085, rng, 1.2, .16)
    v.ell(H(0, .0, -.115), V(.104, .125, .090), R, .02)
    v.chain([(H(0, -.05, -.140), .080), (H(0, -.17, -.135), .078)], .03)
    mane(v, L, 1.0, ((.040, .078, .004, .060, 6, -62, 62, .25, 1.), (.080, .080, -.038, .085, 15, -105, 105, .45, 1.), (.094, .092, -.072, .10, 19, -125, 125, .40, 1.), (.104, .100, -.11, .11, 21, -135, 135, .30, 1.)), rng, .0115)
    pelt(v, H(0, -.13, -.135), V(.105, .150, .100), R, 150, rng, .10, .0125, lambda e: e[2] < .1 and e[1] < .6, (0, -1, -.2), .08)
    pelt(v, H(0, .015, -.112), V(.118, .150, .108), R, 230, rng, .105, .0125, lambda e: e[2] < .25 and not (e[2] > -.1 and e[1] < -.2 and abs(e[0]) < .7), (0, -1, -.35), .10)
    for s in (-1, 1):
        for t in range(24):
            w = rng.uniform(0, 1)
            lock(v, H(s * (.104 + .012 * w), .03 - .17 * w, -.040 - rng.uniform(0, .10)), R @ V(s * .16, -1, .06 - rng.uniform(0, .3)), R @ V(s, 0, .30), rng.uniform(.07, .10), .0115, rng, 1.2, .12)
    save('cabeza', *v.out())


def habsburg(q, out, bull=0., lip=.007):
    """The family's face: the lower jaw long and thrust forward, the lower lip hanging. bull: how much thicker the neck."""
    x, y, z = q.T
    w = smooth(-.055, -.10, y) * smooth(-.085, -.02, z)
    b = np.exp(-((y + .078) / .012) ** 2 - (x / .026) ** 2) * smooth(-.02, .0, z)
    q = q + np.c_[x * .05 * w, -.7 * out * w, out * w + lip * b]
    q[:, 2] += smooth(-.05, -.12, y) * np.maximum(-.122 - q[:, 2], 0) * .9                  # no flap at the nape
    k = smooth(-.10, -.15, y) * bull
    return q + np.c_[q[:, 0] * k, 0 * k, (q[:, 2] + .075) * .75 * k]


# ================================================================ Julius Caesar, with the jaw of Philip II
def cesar():
    rng = np.random.default_rng(8)
    h = .0025 * G
    P = Frame(V(.022, .985, -.01), rot((0, 0, 1), 6) @ rot((0, 1, 0), 5))
    K = Frame(V(.002, 1.340, .0), rot((0, 0, 1), -4) @ rot((0, 1, 0), -6) @ rot((1, 0, 0), -3))
    lo, hi = V(-.42, -.10, -.42), V(.48, 1.62, .40)
    # legs, tunic, left arm
    v = Vol(lo, hi, h)
    hL, kL, aL = P(.095, -.03, 0), V(.112, .515, .020), V(.086, .085, -.035)
    hR, kR, aR = P(-.098, -.03, 0), V(-.150, .515, .118), V(-.172, .09, .01)
    T, SL = leg(v, hL, kL, aL, ((.2, 0, 1), (.25, 0, 1)), 1, .98)
    T, SR = leg(v, hR, kR, aR, ((-.35, 0, 1), (-.42, 0, 1)), -1, .98)
    foot(v, 'L', aL, 20, 1.08)
    foot(v, 'R', aR, -30, 1.08)
    for S, s, yaw in ((SL, 1, 20), (SR, -1, -30)):                                       # boots to half the calf, laced, the toes bare
        v.chain([(S(.40, -.012, 0), .056), (S(.62, -.012, 0), .048), (S(.86, -.006, 0), .038), (S(1.0, .0, 0), .040)], .012)
        v.chain([(S(1.0, .0, 0), .038), (S.b + rot((0, 1, 0), yaw) @ V(0, -.038, .055), .036), (S.b + rot((0, 1, 0), yaw) @ V(0, -.056, .105), .026)], .014)
        for r, t in ((.0585, .385), (.0565, .43)):
            v.chain([(S(t, math.cos(a) * r - .012, math.sin(a) * r), .008) for a in np.arange(0, 6.5, .4)], .004)
        for i in range(9):
            a = i / 9 * 6.28
            v.ell(S(.425, math.cos(a) * .061 - .012, math.sin(a) * .061), V(.017, .028, .006), S.M() @ rot((0, 1, 0), math.degrees(a)), .004)
        for i in range(6):
            t, r = .50 + i * .085, .0525 - i * .0035
            for o in (-1, 1):
                v.chain([(S(t, r - .012, o * .016), .0036), (S(t + .035, r - .009, 0), .0036), (S(t + .07, r - .011, -o * .015), .0036)], .002)
        v.slab(S.b + rot((0, 1, 0), yaw) @ V(0, -.078, .045), V(.050, .009, .130), rot((0, 1, 0), yaw), .006, .01)
    skirt(v, P, .06, lambda t: -.345 + .018 * np.sin(2 * t + .5), .166, .134, .26, 11, 12, .017, over=[(hR, kR, .096, .074)])
    sL, eL, wL = K(.200, .118, -.015), V(.322, 1.195, -.075), V(.330, 1.150, .165)
    arm(v, sL, eL, wL, (.1, 0, 1), 1, 1.0)
    v.ell(K(.165, .10, -.005), V(.055, .06, .05), None, .03)
    for i, (t, r) in enumerate(((.36, .058), (.46, .056))):                              # short sleeve of the tunic
        U = Limb(sL, eL, (.1, 0, 1), 1)
        v.chain([(U(t - .3), .062), (U(t), r)], .01)
    at = hand(v, 'b_m7', 'L', wL, V(-.05, .10, 1), V(-1, -.05, -.05), ((58, 88, 55), (62, 90, 55), (66, 92, 55), (70, 92, 55)), 1.08, 0, (32, 4, 30))
    c, d = at(.082, .034, 0), unit(V(.12, .82, -.38) * -1)
    v.chain([(c - d * .13, .0165), (c + d * .23, .0165)], .002)                           # the general's staff
    for t in (-.13, .23):
        v.chain([(c + d * t, .021), (c + d * (t + math.copysign(.012, t)), .021)], .003)
    say('limbs')
    # the cuirass: a torso of its own, a finger thicker, cut along its border
    b = Vol(lo, hi, h)
    torso(b, K, P, 1.0, nav=False, k=.02)
    b.a -= np.float32(.009)
    edge = lambda t: -.018 - .070 * np.maximum(np.cos(t), 0) ** 2 - .020 * np.maximum(-np.cos(t), 0)
    o, I = P.o, P.R.T

    def below(x, y, z):
        X, Y, Z = (I[i, 0] * (x - o[0]) + I[i, 1] * (y - o[1]) + I[i, 2] * (z - o[2]) for i in range(3))
        return edge(np.arctan2(X, Z)) - Y
    g = np.meshgrid(*(np.arange(n) * h + l for n, l in zip(b.n, b.lo)), indexing='ij', sparse=True)
    b.a = np.maximum(b.a, below(*g).astype(np.float32))
    b.a = np.maximum(b.a, (.050 - np.sqrt((g[0] - K(0, .205, 0)[0]) ** 2 + ((g[1] - K(0, .205, 0)[1]) * .8) ** 2 + (g[2] - K(0, 0, .03)[2]) ** 2)).astype(np.float32))      # round the neck
    rim = b.around(P, lambda t: edge(t) + .006, 60, .001)
    b.chain([(c, .0085) for c in np.r_[rim, rim[:1]]], .003)
    rim = b.around(P, lambda t: edge(t) + .026, 60, .000)
    b.chain([(c, .0036) for c in np.r_[rim, rim[:1]]], .003)
    # the head of Medusa on the breast, two gryphons made of scrolls
    c = K(0, .030, .120)
    b.ell(c, V(.036, .040, .016), K.R, .004)
    b.ell(c + K.R @ V(0, -.003, .012), V(.021, .026, .014), K.R, .003)
    for s in (-1, 1):
        b.ell(c + K.R @ V(s * .0085, .003, .0245), V(.0050, .0028, .004), K.R, .001, 'cut')
        b.chain([(c + K.R @ V(s * .004, .0095, .0245), .0020), (c + K.R @ V(s * .0145, .0105, .021), .0018)], .002)
        for i in range(5):
            a = math.radians(20 + i * 34)
            e = V(s * math.sin(a), math.cos(a), 0)
            b.chain([(c + K.R @ (e * .020 + V(0, 0, .012)), .0050), (c + K.R @ (e * .032 + V(s * .006, .004, .011)), .0046), (c + K.R @ (e * .043 + V(-s * .003, .003, .006)), .0030)], .002)
    b.chain([(c + K.R @ V(0, .002, .025), .0032), (c + K.R @ V(0, -.007, .0275), .0036)], .002)
    b.chain([(c + K.R @ V(-.007, -.0135, .024), .0017), (c + K.R @ V(.007, -.0135, .024), .0017)], .001, 'cut')
    front = b.a.copy()
    for s in (-1, 1):
        path = []
        for i in range(34):
            t = i / 33
            a = 2.2 + t * 7.2
            r = .058 * (1 - t) ** .8 + .004
            path.append((s * (.066 + math.cos(a) * r), -.085 + math.sin(a) * r * .9))
        P3 = np.array([K(x, y, .02) for x, y in path])
        z = np.linspace(.02, .16, 160)
        pts = []
        for x, y in path:
            q = np.array([K(x, y, k) for k in z])
            f = b.read(q)
            i = np.nonzero(f < 0)[0]
            pts.append((q[i[-1]] if len(i) else q[0], .0052 * (1 - .5 * len(pts) / 34)))
        b.chain(pts, .003)
    # the general's sash, knotted in front
    ring = b.around(K, lambda t: -.205 + .010 * math.cos(t), 40, .004)
    for dy, r in ((.013, .0085), (.0, .0095), (-.013, .0085)):
        b.chain([(c + V(0, dy + .002 * math.sin(i * 1.3 + dy * 90), 0), r) for i, c in enumerate(np.r_[ring, ring[:1]])], .005)
    c = ring[0] + V(0, 0, .010)
    b.ell(c, V(.020, .017, .013), K.R, .004)
    for s in (-1, 1):
        b.chain([(c + V(s * .012, .004, .002), .008), (c + V(s * .048, .020, .002), .0125), (c + V(s * .064, -.004, -.004), .009), (c + V(s * .020, -.006, .002), .008)], .005)
        b.chain([(c + V(s * .006, -.01, .004), .008), (c + V(s * .022, -.06, .010), .012), (c + V(s * .028, -.115, .014), .013), (c + V(s * .030, -.135, .014), .012)], .004)
    # shoulder pieces tied on the breast
    for s in (-1, 1):
        for o in (-.016, .0, .016):
            b.chain([(K(s * (.105 + o), .150, -.085), .0125), (K(s * (.112 + o), .178, -.02), .0125), (K(s * (.102 + o), .150, .058), .0125), (K(s * (.086 + o * .8), .095, .102), .0115)], .008)
        b.ball(K(s * .082, .080, .112), .0085, .003)
        b.chain([(K(s * .082, .080, .114), .003), (K(s * .060, .070, .122), .003), (K(s * .040, .062, .124), .003)], .002)
    v.put(tuple(slice(0, n) for n in v.n), b.a, .003)
    say('cuirass')
    # straps of leather: tongues, and the long ones with a fringe
    n = 21
    todo = []
    for i in range(n):
        t = (i + .5) / n * 2 * math.pi
        c0, c1 = b_at(v, P, t, edge(t) - .010), b_at(v, P, t, edge(t) - .175)
        todo.append((t, c0, c1))
    for t, c0, c1 in todo:
        d = unit(c1 - c0)
        e = P.R @ V(math.sin(t), 0, math.cos(t))
        e = unit(e - d * (e @ d))
        M = np.stack([unit(np.cross(-d, e)), -d, e], 1)
        for w, l, out, th, dy in ((.0205, .088, .0045, .0060, .012), (.0135, .024, .013, .0065, -.004)):
            c = c0 - d * dy + d * l + e * out
            v.slab(c, V(w, l, th), M, .005, .002)
            if l > .05:
                v.slab(c + M @ V(0, -l - .012, .0), V(w, .014, th * .8), M, .004, .002)
                for j in range(5):
                    x = (j - 2) * w * .40
                    v.chain([(c + M @ V(x, -l - .004, th * .9), .0014), (c + M @ V(x, -l - .030, th * .9), .0016)], .001, 'cut')
                v.chain([(c + M @ V(-w * .8, -l * .9, th), .0022), (c + M @ V(w * .8, -l * .9, th), .0022)], .002)
                v.ball(c + M @ V(0, l * .15, th), .0055, .003)
            else:
                v.ell(c + M @ V(0, -.004, th), V(.006, .009, .003), M, .002)
    straps(v, sL, eL, (.1, 0, 1), 1, .064)
    # the short cloak: over the left shoulder and down the back, held by a brooch at the right one
    body = coarse(v, max(2, round(7 / G)))
    top = [K(.205, .165, .040), K(.225, .160, -.040), K(.150, .195, -.115), K(.03, .215, -.135), K(-.09, .195, -.120), K(-.150, .185, -.055), K(-.130, .180, .035)]

    def cut(w, t):
        i = min(int(w * 6), 5)
        q, side = lerp(top[i], top[i + 1], w * 6 - i), (.5 - w) * 2
        return V(lerp(q[0], side * .30 + .06, min(t * 3, 1)) * (1 + .10 * t), q[1] - t * (1.0 - .10 * abs(side) ** 2), lerp(q[2], -.26, min(t * 3, 1)) - .05 * t)
    nu, nv = 71, 81
    p, f = sheet(nu, nv, cut)
    pins = np.zeros(len(p))
    pins[:nu] = 1
    p = drape(p, f, pins, body, 70, .3, 15, .5, .010, V(-.4, 0, .6) * 2)
    say('cloth', p.min(0).round(2), p.max(0).round(2))
    p, f = loop(p, f)
    p, f = loop(p, f)
    v.mesh(*shell(p, f, .011), .005)
    # its upper edge crosses the breast in folds, from the brooch to the left shoulder
    A = np.array([K(-.132, .160, .060), K(-.06, .132, .100), K(.04, .128, .106), K(.13, .150, .078), K(.205, .172, .012), K(.200, .175, -.05)])
    B = np.array([K(-.136, .185, .046), K(-.06, .186, .070), K(.03, .192, .074), K(.12, .192, .052), K(.185, .192, .010), K(.185, .192, -.05)])
    for i in range(6):
        t = i / 5
        q = [lerp(a, c, t) + V(0, -.007 * math.sin(j * 1.1 + i), .003 * math.sin(j * 2 + i * 2)) for j, (a, c) in enumerate(zip(A, B))]
        fine = [np.array([np.interp(x, range(6), [e[k] for e in q]) for k in range(3)]) for x in np.linspace(0, 5, 16)]
        v.chain([(c, .0115 + .003 * math.sin(i * 2.4 + j * .4)) for j, c in enumerate(fine)], .007)
    v.ell(K(-.130, .172, .070), V(.024, .024, .014), K.R @ rot((1, 0, 0), -25), .003)
    v.ell(K(-.130, .172, .080), V(.014, .014, .012), K.R @ rot((1, 0, 0), -25), .003)
    plinth(v, .42, .32)
    save('cuerpo', *v.out())

    # the right arm, raised to speak to the legions
    sR, eR, wR = K(-.200, .118, -.015), V(-.425, 1.500, .085), V(-.485, 1.735, .185)
    a = Vol((-.66, 1.28, -.18), (-.06, 2.02, .42), .0018 * G)
    a.ell(sR + V(.02, -.005, 0), V(.058, .060, .054), None, .02)
    U, F = arm(a, sR, eR, wR, (-.2, .3, 1), -1, 1.0)
    a.chain([(U(.0), .060), (U(.42), .057)], .01)
    hand(a, 'b_m7', 'R', wR, V(-.05, .92, .34), V(.22, -.30, .92), ((4, 8, 6), (8, 12, 10), (34, 52, 34), (42, 58, 38)), 1.10, 6, (14, 10, 10))
    straps(a, sR, eR, (-.2, .3, 1), -1, .064)
    save('brazo', *a.out())

    # head: lean, the hair combed forward under the laurel
    E = K(-.004, .338, .064)
    R = rot((0, 1, 0), -14) @ rot((1, 0, 0), 4)
    np.savez(f'{OUT}/{NAME}_pivots.npz', brazo=sR, cabeza=K(0, .19, -.03), cuerpo=V(0, 0, 0), cara=E)
    q, f, H = head('h_inq', E, 1.02, lambda q: habsburg(q, .019, .10, .008), R)
    Q = np.array([H(*c) for c in q])
    v = Vol(E - V(.20, .32, .28), E + V(.20, .24, .20), .0013 * G)
    v.mesh(Q, f, .002)
    nose(v, H, q, 1.02)
    face(v, H, 1.02, stern=.7)
    for s in (-1, 1):
        v.chain([(H(s * .066, -.035, -.110), .018), (H(s * .052, -.12, -.075), .020), (H(s * .024, -.215, -.03), .015)], .016)
    v.chain([(H(0, -.10, -.085), .052), (H(0, -.29, -.09), .058)], .02)
    n = normals(Q, f)
    x, y, z = q.T
    m = (y > .070 - .55 * np.clip(.0 - z, 0, .1) - .5 * np.clip(-z - .10, 0, 1)) & (y > -.075) & ~((np.abs(x) > .068) & (y < .012) & (z > -.125))
    m |= (np.abs(x) > .055) & (y > -.018) & (z < -.045) & (z > -.082) & (y < .06)
    i = np.nonzero(m)[0]
    for j in np.array(i)[scatter(Q[i], .0125, rng)]:
        c = q[j]
        d = c - V(0, .085, -.105)                                                         # from the crown outwards, to the brow and the nape
        lock(v, Q[j] - n[j] * .002, R @ (V(d[0] * .9, d[1], d[2] + .02) + V(rng.uniform(-.02, .02), 0, 0)), n[j], .034, .0056, rng, .8, .12, .0022, 6, 3, .3)
    # the laurel, open over the brow
    for s in (-1, 1):
        pts = []
        for i in range(15):
            t = i / 14
            a = math.radians(178 - 158 * t)
            pts.append(V(s * math.sin(a) * .0835, .018 + .050 * t + .012 * math.sin(t * 3), -.092 + math.cos(a) * (.086 if math.cos(a) < 0 else .104)))
        v.chain([(H(*c), .0042) for c in pts], .003)
        for i in range(1, 15):
            d = unit(pts[i] - pts[i - 1])
            o = unit(V(pts[i][0], .2, pts[i][2] + .094))
            for k, (up, out) in enumerate(((1.15, -.05), (-.75, -.02), (.25, .10))):
                e = unit(d + np.cross(o, d) * up * (1 if s > 0 else -1) + o * out * .5)
                nn = unit(o + .3 * np.cross(e, o) * (k - 1))
                nn = unit(nn - e * (nn @ e))
                M = np.stack([np.cross(e, nn), e, nn], 1)
                l = .0245 * (1 - .22 * i / 14)
                c = pts[i] + e * l * .85 + o * .005
                v.ell(H(*c), V(.0098, l, .0030), R @ M, .0015)
                v.chain([(H(*(c - e * l * .8 + nn * .0022)), .0011), (H(*(c + e * l * .8 + nn * .0022)), .0009)], .001)
        v.ball(H(s * .020, .083, .012), .006, .002)
    save('cabeza', *v.out())


# ================================================================ a lion of the other end, sitting, with a shield under its paw
def leon():
    rng = np.random.default_rng(21)
    v = Vol((-.40, -.10, -.56), (.40, 1.36, .56), .0028 * G)
    I = np.eye(3)
    v.ell(V(0, .25, -.24), V(.155, .20, .18), None, .04)
    v.chain([(V(0, .30, -.22), .165), (V(0, .54, -.06), .160), (V(0, .74, .05), .165)], .05)
    v.ell(V(0, .66, .10), V(.150, .20, .13), None, .04)
    for s in (-1, 1):
        v.ell(V(s * .135, .22, -.18), V(.078, .165, .185), rot((1, 0, 0), -14), .025)
        v.chain([(V(s * .165, .20, -.02), .060), (V(s * .175, .12, .02), .050), (V(s * .172, .055, -.16), .042)], .025)
        v.chain([(V(s * .172, .046, -.18), .044), (V(s * .172, .044, .03), .043)], .02)
        paw(v, V(s * .172, .040, .075), I, 1.0)
        v.ell(V(s * .125, .62, .055), V(.062, .155, .095), rot((1, 0, 0), 10), .03)
        for i in range(4):
            v.chain([(V(s * .150, .50 - .045 * i, .00 - .03 * i), .012), (V(s * .128, .44 - .045 * i, .065 - .03 * i), .012)], .02)
    v.chain([(V(.108, .58, .11), .070), (V(.118, .32, .160), .052), (V(.116, .10, .165), .043), (V(.116, .05, .19), .046)], .025)
    v.chain([(V(.120, .33, .125), .030), (V(.119, .27, .13), .026)], .03)
    paw(v, V(.116, .042, .225), I, 1.05)
    v.chain([(V(-.112, .58, .11), .070), (V(-.165, .44, .235), .053), (V(-.150, .565, .330), .043), (V(-.128, .612, .365), .045)], .025)
    # the shield, with its castle and its bars
    c, M = V(-.118, .300, .375), rot((0, 1, 0), -8) @ rot((1, 0, 0), -5)
    W, HH = .165, .285

    def shield(grow, z0, z1):
        def f(x, y, z):
            X, Y, Z = (M[0, i] * (x - c[0]) + M[1, i] * (y - c[1]) + M[2, i] * (z - c[2]) for i in range(3))
            w = (W - grow) * np.sqrt(np.clip(1 - np.clip((-Y - .02) / (HH - grow - .02), 0, 1) ** 2.4, 0, 1)) + .012 * np.sin(np.clip(Y / HH, 0, 1) * 3.1) * (Y > 0)
            d = np.maximum((np.abs(X) - w) * .7, np.abs(Y) - (HH - grow) + .018 * np.cos(X * 26) * (Y > 0))
            zz = Z - .045 * (1 - (X / W) ** 2)
            return np.maximum(d, np.maximum(z0 - zz, zz - z1))
        return f
    lo, hi = c - V(.24, .36, .10), c + V(.24, .36, .12)
    v.func(lo, hi, shield(0, -.030, .0), .004)
    v.func(lo, hi, shield(.018, -.012, .03), .003, 'cut')
    q = lambda x, y, z=0.: c + M @ V(x, y, -.010 + .045 * (1 - (x / W) ** 2) + z)
    v.chain([(q(0, y), .0045) for y in np.linspace(-.26, .26, 12)], .002)
    v.chain([(q(x, .0), .0045) for x in np.linspace(-.145, .145, 12)], .002)
    for sx, sy in ((-1, 1), (1, -1)):                                                    # castles
        x, y = sx * .074, .125 * sy + (.02 if sy < 0 else 0)
        for w0, h0, dx, dy in ((.040, .035, 0, -.022), (.012, .026, -.028, .030), (.013, .036, 0, .038), (.012, .026, .028, .030)):
            v.slab(q(x + dx, y + dy), V(w0, h0, .010), M, .003, .002)
        v.ell(q(x, y - .036, .010), V(.010, .018, .008), M, .002, 'cut')
    for sx, sy in ((1, 1), (-1, -1)):                                                    # bars
        for i in range(4):
            x = sx * (.028 + .031 * i)
            v.chain([(q(x, sy * .03), .0065), (q(x, sy * (.225 if sy > 0 else .19 - .022 * i)), .0065)], .002)
    paw(v, V(-.120, .612, .405), rot((1, 0, 0), 34), 1.05)
    say('body')
    # tail round the haunch
    v.chain([(V(.02, .10, -.42), .034), (V(.13, .045, -.46), .028), (V(.255, .035, -.36), .024), (V(.285, .035, -.18), .021), (V(.275, .04, -.05), .020)], .015)
    for i in range(16):
        a = rng.uniform(0, 6.3)
        lock(v, V(.275, .045, -.06), V(rng.uniform(-.5, .3), rng.uniform(-.05, .35), 1), V(math.cos(a), abs(math.sin(a)), 0), .13, .013, rng, 1.2, .1)
    # mane
    v.ell(V(0, .88, .045), V(.165, .225, .165), None, .04)
    pelt(v, V(0, .66, .10), V(.150, .235, .150), I, 170, rng, .135, .0175, lambda e: e[2] > -.35 and e[1] < .55 and abs(e[0]) < .93, (0, -1, .12), .10, 1.2)
    pelt(v, V(0, .885, .035), V(.182, .235, .178), I, 260, rng, .135, .0175, lambda e: e[2] < .62, (0, -1, -.15), .10, 1.2)
    # head
    S = 1.42
    L = Frame(V(0, 1.045, .205), rot((1, 0, 0), 6))
    v.ell(L(0, -.02, -.10), V(.125, .125, .13), None, .03)
    big = lambda x, y, z: L(x * S, y * S, z * S)
    big.R = L.R
    lionface(v, big, S)
    v.chain([(L(0, -.10 * S * .9, .0), .045), (L(0, -.088 * S, .050 * S), .036), (L(0, -.088 * S, .078 * S), .028)], .02)
    v.chain([(L(x * S, y * S, z * S), w) for x, y, z, w in ((-.058, -.058, .045, .0065), (-.030, -.070, .092, .0075), (0, -.066, .106, .0070), (.030, -.070, .092, .0075), (.058, -.058, .045, .0065))], .005, 'cut')
    for s in (-1, 1):
        v.chain([(L(s * .026 * S, -.060 * S, .100 * S), .0080), (L(s * .026 * S, -.080 * S, .102 * S), .0022)], .002)
    mane(v, big, S, ((.040, .076, .002, .060, 7, -62, 62, .25, 1.), (.092, .088, -.034, .072, 19, -125, 125, .55, 1.), (.106, .102, -.066, .085, 23, -150, 150, .55, .9)), rng, .0120)
    for i in range(14):                                                                  # beard under the jaw
        x = (i - 6.5) / 6.5
        lock(v, L(x * .062 * S, (-.108 + .030 * x * x) * S, (.030 - .05 * abs(x)) * S), V(x * .3, -1, .25), V(x * .8, 0, 1), .10, .0130, rng, 1.2, .2)
    v.slab(V(0, -.035, .02), V(.300, .037, .500), None, .008, .006)
    v.slab(V(0, -.060, .02), V(.314, .014, .514), None, .006, .004)
    np.savez(f'{OUT}/{NAME}_pivots.npz', cuerpo=V(0, 0, 0), cara=L(0, 0, .05))
    p, f = v.out()
    n = normals(p, f)
    save('cuerpo', p + n * ((noise(p * V(1, .35, 1), 70, 3) * .5 + noise(p * V(1, .4, 1), 34, 5) * .6) * .0018 * (p[:, 1] > .005))[:, None], f)


def paw(v, c, M, g):
    """A lion's paw resting on something: c the middle of the toes, forward along M's z."""
    v.ell(c + M @ V(0, .004, -.020) * g, V(.050, .036, .055) * g, M, .015)
    for i in range(4):
        x = (i - 1.5) * .0245
        q = c + M @ V(x, -.006, .026 - abs(i - 1.5) * .007) * g
        v.ell(q, V(.0145, .024, .025) * g, M, .004)
        v.chain([(q + M @ V(0, -.006, .020) * g, .0052 * g), (q + M @ V(0, -.020, .029) * g, .0014 * g)], .002)


def b_at(b, F, t, y):
    """Point of the surface at angle t and height y of frame F."""
    r = np.linspace(.02, .30, 300)
    q = np.array([F(math.sin(t) * x, y, math.cos(t) * x) for x in r])
    i = np.nonzero(b.read(q) < 0)[0]
    return q[i[-1]] if len(i) else q[0]


def straps(v, sho, elb, fr, side, r):
    """Leather straps that hang from the shoulder over the upper arm: they hide where the arm turns."""
    U = Limb(sho, elb, fr, side)
    for l, rr, w, n in ((.066, .004, .0165, 9), (.030, .010, .0150, 9)):
        for i in range(n):
            a = math.radians(-125 + 250 * (i + .5) / n)                                    # 0 is the outer side
            e = U.s * math.cos(a) + U.f * math.sin(a)
            c0 = U(.02) + e * (r + rr)
            d = unit(U.d + e * .10)
            x = np.cross(d, e)
            M = np.stack([unit(x), -d, unit(np.cross(unit(x), -d))], 1)
            c = c0 + d * l
            v.slab(c, V(w, l, .0055), M, .0045, .003)
            if l > .05:
                for j in range(4):
                    v.chain([(c + M @ V((j - 1.5) * w * .5, -l * .72, .006), .0013), (c + M @ V((j - 1.5) * w * .5, -l * 1.02, .006), .0015)], .001, 'cut')
                    v.chain([(c + M @ V((j - 1.5) * w * .5, -l * .72, -.006), .0013), (c + M @ V((j - 1.5) * w * .5, -l * 1.02, -.006), .0015)], .001, 'cut')
    v.chain([(U(.0) + (U.s * math.cos(a) + U.f * math.sin(a)) * (r + .010), .009) for a in np.radians(np.linspace(-140, 140, 22))], .004)


def nose(v, H, q, g):
    """Fills the nostrils of the cast, which the grid turns into a bite, and marks them with a shallow drill."""
    m = (np.abs(q[:, 0]) < .008) & (q[:, 1] < -.012) & (q[:, 1] > -.060)
    _, y, z = q[m][np.argmax(q[m][:, 2])]
    say('nose', round(y, 4), round(z, 4))
    for s in (-1, 1):
        v.ell(H(s * .0072, y - .0035, z - .0135), V(.0080, .0058, .0105) * g, None, .003)
        v.ball(H(s * .0068, y - .0105, z - .0120), .0030 * g, .002, 'cut')
    v.ell(H(0, y - .003, z - .010), V(.0050, .0065, .0100) * g, None, .003)


def face(v, H, g, stern=0.):
    """Eyes of a statue: balls with the iris drilled, lids and brow cut deeper than in life so that they read from the ground."""
    for s in (-1, 1):
        c = H(s * .0318, .0, -.0085)
        v.ball(c, .0128 * g, .0015)
        i = H(s * .0312, .0008, .0046)
        v.ball(i, .0046 * g, .001, 'cut')
        w = lambda *r: [(H(s * x, y, z), q * g) for x, y, z, q in r]
        v.chain(w((.0155, -.002, .0005, .0014), (.024, .0062, .0048, .0021), (.033, .0082, .0055, .0024), (.042, .0055, .0015, .0021), (.049, -.0005, -.0055, .0016)), .0025)
        v.chain(w((.0165, -.0035, .0005, .0011), (.026, -.0072, .0030, .0016), (.036, -.0070, .0025, .0017), (.047, -.002, -.0045, .0013)), .0025)
        v.chain(w((.0135, .0125 - .004 * stern, .0125, .0062), (.027, .0195, .0115, .0066), (.042, .019, .0045, .0056), (.052, .012, -.006, .004)), .008)
    if stern:
        for s in (-1, 1):
            v.chain([(H(s * .0045, .012, .021), .0014), (H(s * .006, .028, .019), .001)], .004, 'cut')


{'hercules': hercules, 'cesar': cesar, 'leon': leon}[NAME]()
say('done')
