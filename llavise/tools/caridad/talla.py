# Gilded wood for Blender: leaves, scrolls, twisted columns, cherubs and mouldings, gathered by material so that a whole altarpiece is a handful of objects.
from escena import *
from escultura import rot
unit = lambda v: np.asarray(v, float) / max(1e-9, np.linalg.norm(v))
lerp = lambda a, b, t: a + (b - a) * t
V = lambda *a: np.array(a, float)
I3 = np.eye(3)


class Taller:
    """Everything carved is kept by material and becomes one object at the end."""
    def __init__(self): self.q = {}
    def add(self, m, p, f):
        f = np.asarray(f); self.q.setdefault((m.name, f.shape[1]), []).append((np.asarray(p, float), f))
    def put(self):
        for (m, k), L in self.q.items():
            P, F, n = [], [], 0
            for p, f in L: P.append(p); F.append(f + n); n += len(p)
            mesh('talla_' + m, np.concatenate(P), np.concatenate(F), D.materials[m])
        self.q = {}


def grid(a, b, closed=False):
    i, j = np.mgrid[0:a - 1, 0:b if closed else b - 1]; i, j = i.ravel(), j.ravel(); k = (j + 1) % b
    return np.stack([i * b + j, i * b + k, (i + 1) * b + k, (i + 1) * b + j], 1)


def sweep(pts, r, n=8, radii=None):
    pts = np.asarray(pts, float); m = len(pts); T = np.gradient(pts, axis=0); T /= np.maximum(1e-9, np.linalg.norm(T, axis=1, keepdims=True))
    u = unit(np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (0, 1, 0))); a = np.arange(n) / n * 2 * math.pi; P = []
    for i in range(m):
        u = unit(u - T[i] * (u @ T[i])); v = np.cross(T[i], u); k = r * (radii[i] if radii is not None else 1)
        P.append(pts[i] + k * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v))
    return np.concatenate(P), grid(m, n, True)


def turn(prof, at=(0, 0, 0), n=40, R=I3, a0=0., a1=2 * math.pi):
    prof = np.asarray(prof, float); full = a1 - a0 > 6.28; a = np.linspace(a0, a1, n, endpoint=not full)
    P = np.stack([np.outer(prof[:, 0], np.cos(a)), np.repeat(prof[:, 1:2], n, 1), np.outer(prof[:, 0], np.sin(a))], -1).reshape(-1, 3)
    return P @ np.asarray(R).T + np.asarray(at, float), grid(len(prof), n, full)[:, ::-1]


def cube(c, h, R=I3):
    s = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * h
    return s @ np.asarray(R).T + np.asarray(c, float), np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])


def egg(at, r, R=I3, n=14):
    v, a = np.linspace(-math.pi / 2, math.pi / 2, n), np.arange(n * 2) / n * math.pi
    P = np.stack([np.outer(np.cos(v), np.cos(a)), np.repeat(np.sin(v)[:, None], n * 2, 1), np.outer(np.cos(v), np.sin(a))], -1).reshape(-1, 3) * r
    return P @ np.asarray(R).T + np.asarray(at, float), grid(n, n * 2, True)[:, ::-1]


def leaf(at, to, out, L, W, curl=.9, lobes=4):
    """An acanthus leaf: it grows from at towards to, stands off along out and curls over at its tip."""
    d, o = unit(to), np.asarray(out, float); o = unit(o - d * (o @ d)); s = np.cross(d, o); n, m = 18, 9
    t, u = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, m), indexing='ij')
    w = W * np.sin(np.clip(t * .94 + .06, 0, 1) * math.pi) ** .55 * (.80 + .20 * np.abs(np.sin(t * math.pi * lobes))) * (1 - .25 * t)
    a = curl * t ** 1.6 * 2.2; y = np.where(t > 0, L * np.sin(a) / np.maximum(1e-6, curl * 2.2 * t ** .6), 0); z = L * (1 - np.cos(a)) / (curl * 2.2)
    z = z + W * (.34 * np.abs(u) ** 1.4 - .16 * (1 - np.abs(u)) ** 3) + W * .10 * np.sin(np.abs(u) * 9 - t * 9)
    P = np.asarray(at, float) + (y[..., None] * d + z[..., None] * o + (u * w)[..., None] * s)
    return P.reshape(-1, 3), grid(n, m)


def scroll(T, m, o, s, R=I3, flip=1, turns=1.55, fat=.10, leaves=6):
    """A spiral with leaves on its back and a flower in its eye. o: the eye; s: its size. It lies in the plane of R, facing +z."""
    R = np.asarray(R) @ np.diag([flip, 1., 1.]); o = np.asarray(o, float); t = np.linspace(0, turns * 2 * math.pi, 60); r = s * np.exp(-t * .20) * (1 - t / (turns * 2 * math.pi) * .45)
    P = np.stack([np.cos(t) * r, np.sin(t) * r, s * .10 + s * .10 * t / t[-1]], -1) @ R.T + o
    T.add(m, *sweep(P, s * fat, 8, np.linspace(1.15, .55, 60)))
    for k in np.linspace(3, 40, leaves).astype(int):
        d = P[min(59, k + 1)] - P[k - 1]; e = unit(P[k] - o - R[:, 2] * ((P[k] - o) @ R[:, 2])); T.add(m, *leaf(P[k] - e * s * .04, unit(unit(d) * .75 * (-1 if k < 30 else 1) + e), R[:, 2], s * .52, s * .17, .7))
    flower(T, m, o + R[:, 2] * s * .16, s * .26, R)


def flower(T, m, o, s, R=I3, n=6):
    R = np.asarray(R)
    for i in range(n):
        a = i * 2 * math.pi / n; T.add(m, *leaf(o, R @ V(math.cos(a), math.sin(a), .15), R[:, 2], s, s * .36, .8, 1))
    T.add(m, *egg(o + R[:, 2] * s * .12, V(1, 1, 1) * s * .24, I3, 8))


def wing(T, m, at, s, side, R=I3, up=.5):
    R = np.asarray(R); at = np.asarray(at, float)
    for k, (n, L) in enumerate(((7, 1.), (6, .66), (5, .40))):
        for i in range(n):
            a = math.radians(lerp(78, -38, i / (n - 1))) * 1. + up * .3; b = at + R @ V(side * s * (.10 + .05 * i), s * (.12 - .05 * i), .04 * s * (k + 1))
            T.add(m, *leaf(b, R @ V(side * math.cos(a), math.sin(a), .05), R[:, 2], s * L * (1 - .05 * i), s * .13, .35, 1))


def cherub(T, m, at, s, R=I3, skin=None, hair=None):
    """A child's head between two wings."""
    R = np.asarray(R); at = np.asarray(at, float); X = lambda *a: at + R @ (V(*a) * s); sk, hr = skin or m, hair or m
    T.add(sk, *egg(X(0, 0, .05), V(.31, .37, .31) * s, R)); T.add(sk, *egg(X(-.13, -.10, .27), V(.12, .11, .10) * s, R)); T.add(sk, *egg(X(.13, -.10, .27), V(.12, .11, .10) * s, R)); T.add(sk, *egg(X(0, -.05, .36), V(.045, .065, .06) * s, R, 8)); T.add(sk, *egg(X(0, -.26, .26), V(.10, .07, .09) * s, R, 8))
    for q in (-1, 1):
        T.add(hr, *egg(X(q * .12, .045, .325), V(.050, .022, .03) * s, R, 8)); wing(T, m, X(q * .22, -.10, -.06), s * 1.15, q, R)
    T.add(sk, *egg(X(0, -.175, .335), V(.055, .020, .03) * s, R, 8))
    rg = np.random.default_rng(int(abs(at[0] * 91 + at[1] * 37)) + 1)
    for i in range(26):
        a, b = rg.uniform(0, 2 * math.pi), rg.uniform(.15, 1.25); d = V(math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b) - .1); d = d if d[2] < .55 or d[1] > .75 else d * V(1, 1, -1)
        T.add(hr, *egg(X(*(d * V(.31, .37, .31) + V(0, .02, .04))), V(.085, .075, .085) * s, R, 7))


def twisted(T, m, x, z, y0, y1, r, turns=5, hand=1, vine=None):
    """A Solomonic column with a vine in its groove."""
    n = 40; v = np.linspace(0, 1, 260); a = np.arange(n) / n * 2 * math.pi; t = v * turns * 2 * math.pi * hand; k = .42 * r * np.minimum(1, np.minimum(v, 1 - v) * 14); q = r * (1 - .10 * v)
    P = np.stack([(x + np.cos(t) * k)[:, None] + np.outer(q, np.cos(a)), np.repeat((y0 + (y1 - y0) * v)[:, None], n, 1), (z + np.sin(t) * k)[:, None] + np.outer(q, np.sin(a))], -1)
    T.add(m, P.reshape(-1, 3), grid(260, n, True)[:, ::-1]); g = vine or m
    pt = lambda v, off=0.: V(x, y0 + (y1 - y0) * v, z) - V(math.cos(v * turns * 2 * math.pi * hand + off), 0, math.sin(v * turns * 2 * math.pi * hand + off)) * r * .78
    C = np.array([pt(s) for s in np.linspace(.03, .97, 260)]); T.add(g, *sweep(C, r * .055, 6)); N = int(turns * 7)
    for i in range(N):
        s = .04 + .92 * i / (N - 1); o = pt(s, .3 * (-1) ** i); e = unit(o - V(x, o[1], z)); f = unit(np.cross(e, (0, 1, 0)) * (-1) ** i + V(0, .5 * (-1) ** (i // 2), 0))
        if i % 3 == 1:
            for j in range(9): T.add(g, *egg(o + e * r * (.10 + .05 * (j % 2)) + V(0, -.05 * j * r - .05 * r, 0) + np.cross(e, (0, 1, 0)) * r * .10 * ((j * 7) % 3 - 1) * (1 - j / 10), V(1, 1, 1) * r * .095, I3, 7))
        else:
            T.add(g, *leaf(o, f, e, r * .95, r * .34, .6)); T.add(g, *leaf(o, -f + V(0, .4, 0), e, r * .7, r * .26, .6))


def capital(T, m, x, z, y, r, h):
    T.add(m, *turn([(r * .92, 0), (r * 1.02, .02 * h), (r * 1.02, .07 * h), (r * .90, .10 * h), (r * .95, .5 * h), (r * 1.3, .86 * h)], (x, y, z)))
    for k, (n, y_, L) in enumerate(((8, .08, .52), (8, .36, .50))):
        for i in range(n):
            a = (i + .5 * k) * 2 * math.pi / n; e = V(math.cos(a), 0, math.sin(a)); T.add(m, *leaf(V(x, y + y_ * h, z) + e * r * .93, V(0, 1, 0), e, h * L * 1.25, r * .36, .95))
    for sx in (-1, 1):
        for sz in (-1, 1):
            e = unit(V(sx, 0, sz)); c = V(x, y + .76 * h, z) + e * r * 1.36; t = np.linspace(0, 8, 26); q = .15 * h * np.exp(-t * .22); T.add(m, *sweep(c + np.outer(np.cos(t) * q, e) + np.outer(np.sin(t) * q, V(0, 1, 0)), .035 * h, 6))
    T.add(m, *cube((x, y + .94 * h, z), (r * 1.45, .06 * h, r * 1.45)))


def mould(T, m, x0, x1, y, z, prof, back=0.):
    """A moulding along x with its returns. prof: (stands out, height) from below."""
    p = np.asarray(prof, float); P = np.array([[x0 - a, y + b, back] for a, b in p] + [[x0 - a, y + b, z + a] for a, b in p] + [[x1 + a, y + b, z + a] for a, b in p] + [[x1 + a, y + b, back] for a, b in p]); n = len(p)
    f = [[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(3) for j in range(n - 1)]
    T.add(m, P, np.array(f)); a = p[-1]; T.add(m, [[x0 - a[0], y + a[1], back], [x0 - a[0], y + a[1], z + a[0]], [x1 + a[0], y + a[1], z + a[0]], [x1 + a[0], y + a[1], back]], np.array([[0, 1, 2, 3]])); a = p[0]; T.add(m, [[x0 - a[0], y + a[1], back], [x0 - a[0], y + a[1], z + a[0]], [x1 + a[0], y + a[1], z + a[0]], [x1 + a[0], y + a[1], back]], np.array([[3, 2, 1, 0]]))


def shell(T, m, o, r, n=11):
    """The scallop at the top of a niche: hollow, its ribs from the bottom middle. o: middle of its straight edge."""
    a, k = np.meshgrid(np.linspace(0, math.pi, n * 8 + 1), np.linspace(.0, 1, 14), indexing='ij'); w = np.cos(a * n * 2 / 1) * .045 * k * r
    P = np.stack([np.cos(a) * k * r, np.sin(a) * k * r, -r * .62 * np.sqrt(np.maximum(0, 1 - k ** 2)) + w], -1).reshape(-1, 3) + np.asarray(o, float); T.add(m, P, grid(n * 8 + 1, 14)[:, ::-1])


def gilding(name='oro', c=(.66, .37, .10), rough=.36, dirt=1.6, metal=1.):
    return mat(name, c, rough, metal=metal, noise=.30, scale=7, bump=.05, dirt=dirt)


def child(T, SKIN, HAIR, at, s, yaw, arm, R=None):                                             # a naked child, plump
    R = rot((0, 1, 0), yaw) if R is None else R; X = lambda *a: np.asarray(at, float) + R @ (V(*a) * s); E = lambda c_, r_, Q=I3: T.add(SKIN, *egg(X(*c_), V(*r_) * s, R @ Q))
    E((0, .46, 0), (.13, .19, .115)); E((0, .30, 0), (.135, .12, .12)); E((0, .80, .02), (.125, .145, .13)); E((0, .775, .145), (.02, .025, .025))
    for q in (-1, 1):
        T.add(SKIN, *sweep([X(q * .07, .27, 0), X(q * .09, .15, .05), X(q * .08, .0, .02), X(q * .085, -.02, .08)], .062 * s, 9, [1.15, 1., .7, .6])); h = arm[(q + 1) // 2]; T.add(SKIN, *sweep([X(q * .12, .58, 0), X(q * .20, .5 + h * .10, .06), X(q * .20, .48 + h * .30, .13)], .042 * s, 8, [1.1, 1., .7])); T.add(HAIR, *egg(X(q * .045, .815, .135), V(.014, .012, .01) * s, R, 6))
    rg = np.random.default_rng(int(s * 100 + yaw))
    for i in range(20): a, b = rg.uniform(0, 6.28), rg.uniform(.2, 1.4); T.add(HAIR, *egg(X(math.cos(a) * math.cos(b) * .125, .81 + math.sin(b) * .145, .01 + min(.05, math.sin(a) * math.cos(b) * .13)), V(1, 1, 1) * .038 * s, R, 6))
