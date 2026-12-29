# Sculpting with distance fields: a figure is a sum of muscles, locks of hair and cloth, melted together on a fine grid and turned into a mesh.
# Used by figuras.py (Hercules, Julius Caesar and the lions of the Alameda). Runs in Blender's own Python: numpy and openvdb come with it.
# Axes as in the game: x is the figure's own left, y up, z the way it looks. Metres, for a man of 1.88; the statue is scaled at the end.
import numpy as np, openvdb as vdb, json, math

V = lambda *a: np.array(a, np.float64)
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
lerp = lambda a, b, t: a + (b - a) * t


def rot(axis, deg):
    a, (x, y, z) = math.radians(deg), unit(axis)
    c, s, C = math.cos(a), math.sin(a), 1 - math.cos(a)
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


class Vol:
    """A box of space with the distance to the surface at every point (negative inside)."""

    def __init__(s, lo, hi, h):
        s.lo, s.hi, s.h = np.array(lo, float), np.array(hi, float), h
        s.n = np.ceil((np.array(hi, float) - s.lo) / h).astype(int) + 1
        s.a = np.full(s.n, 9.0, np.float32)

    def box(s, lo, hi, m):
        i = np.clip(np.floor((np.asarray(lo) - m - s.lo) / s.h).astype(int), 0, s.n)
        j = np.clip(np.ceil((np.asarray(hi) + m - s.lo) / s.h).astype(int) + 1, 0, s.n)
        if (j <= i).any():
            return None, None
        g = [(s.lo[k] + np.arange(i[k], j[k]) * s.h).astype(np.float32) for k in range(3)]
        return tuple(slice(a, b) for a, b in zip(i, j)), (g[0][:, None, None], g[1][None, :, None], g[2][None, None, :])

    def put(s, w, d, k, op='add'):
        a = s.a[w]
        if op == 'cut':
            a, d = -a, d
        if k > 0:
            q = np.maximum(k - np.abs(a - d), 0) / k
            r = np.minimum(a, d) - q * q * k * .25
        else:
            r = np.minimum(a, d)
        s.a[w] = -r if op == 'cut' else r

    def cap(s, a, b, ra, rb, k=.01, op='add'):
        a, b = np.asarray(a, float), np.asarray(b, float)
        m = max(ra, rb) + k + 4 * s.h
        w, g = s.box(np.minimum(a, b), np.maximum(a, b), m)
        if w is None:
            return
        # round cone (two spheres and the cone that touches them)
        ba = b - a
        L2 = float(ba @ ba)
        P = [g[i] - np.float32(a[i]) for i in range(3)]
        if L2 < 1e-10:
            return s.put(w, np.sqrt(P[0] ** 2 + P[1] ** 2 + P[2] ** 2) - ra, k, op)
        L = math.sqrt(L2)
        y = (P[0] * np.float32(ba[0]) + P[1] * np.float32(ba[1]) + P[2] * np.float32(ba[2])) / np.float32(L)
        q = np.sqrt(np.maximum(P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - y * y, 0))
        sn = np.clip((ra - rb) / L, -.999, .999)
        cs = math.sqrt(1 - sn * sn)
        t = np.clip((y - q * np.float32(sn / cs)) / np.float32(L), 0, 1)       # foot of the perpendicular on the cone's side
        d = np.sqrt(q * q + (y - t * np.float32(L)) ** 2) - (ra + (rb - ra) * t)
        s.put(w, d.astype(np.float32), k, op)

    def chain(s, pts, k=.01, op='add'):
        """A muscle or a lock: points with their radius, [(p, r), ...]."""
        for (a, ra), (b, rb) in zip(pts, pts[1:]):
            s.cap(a, b, ra, rb, k, op)

    def ball(s, c, r, k=.01, op='add'):
        s.cap(c, c, r, r, k, op)

    def ell(s, c, r, R=None, k=.01, op='add'):
        c, r = np.asarray(c, float), np.asarray(r, float)
        R = np.eye(3) if R is None else np.asarray(R, float)
        e = np.sqrt(((R * r) ** 2).sum(1))
        w, g = s.box(c - e, c + e, k + 4 * s.h)
        if w is None:
            return
        P = [g[i] - np.float32(c[i]) for i in range(3)]
        q = [P[0] * np.float32(R[0, i]) + P[1] * np.float32(R[1, i]) + P[2] * np.float32(R[2, i]) for i in range(3)]
        k0 = np.sqrt(sum((q[i] / np.float32(r[i])) ** 2 for i in range(3)))
        k1 = np.sqrt(sum((q[i] / np.float32(r[i] ** 2)) ** 2 for i in range(3)))
        s.put(w, (k0 * (k0 - 1) / np.maximum(k1, 1e-6)).astype(np.float32), k, op)

    def slab(s, c, half, R=None, r=.004, k=.004, op='add'):
        """Box with round edges."""
        c, half = np.asarray(c, float), np.asarray(half, float)
        R = np.eye(3) if R is None else np.asarray(R, float)
        e = (np.abs(R) * half).sum(1)
        w, g = s.box(c - e, c + e, k + 4 * s.h)
        if w is None:
            return
        P = [g[i] - np.float32(c[i]) for i in range(3)]
        q = [np.abs(P[0] * np.float32(R[0, i]) + P[1] * np.float32(R[1, i]) + P[2] * np.float32(R[2, i])) - np.float32(half[i] - r) for i in range(3)]
        d = np.sqrt(sum(np.maximum(x, 0) ** 2 for x in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
        s.put(w, d.astype(np.float32), k, op)

    def func(s, lo, hi, f, k=.01, op='add'):
        w, g = s.box(lo, hi, 0)
        if w is not None:
            s.put(w, np.broadcast_to(f(*g), s.a[w].shape).astype(np.float32), k, op)

    def mesh(s, p, t, k=.006, off=0., op='add'):
        """A closed mesh (points, triangles) as one more lump of clay."""
        p, t = np.asarray(p, np.float32), np.asarray(t, np.uint32)
        i0 = np.floor((p.min(0) - s.lo) / s.h).astype(int) - 8
        X = vdb.createLinearTransform(voxelSize=s.h)
        G = vdb.FloatGrid.createLevelSetFromPolygons((p - s.lo).astype(np.float32), triangles=t, transform=X, halfWidth=6.)
        n = np.ceil((p.max(0) - p.min(0)) / s.h).astype(int) + 18
        b = np.zeros(n, np.float32)
        G.copyToArray(b, ijk=tuple(int(x) for x in i0))
        lo = np.maximum(i0, 0)
        hi = np.minimum(i0 + n, s.n)
        if (hi <= lo).any():
            return
        s.put(tuple(slice(a, c) for a, c in zip(lo, hi)), b[tuple(slice(a - o, c - o) for a, c, o in zip(lo, hi, i0))] - np.float32(off), k, op)

    def read(s, p):
        """The field at points (n, 3)."""
        q = np.clip((np.asarray(p) - s.lo) / s.h, 0, s.n - 1.001)
        i = q.astype(int)
        u = q - i
        r = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    r = r + (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2]) * s.a[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c]
        return r

    def around(s, F, y, n=72, off=0., far=.32):
        """Points of the surface round the axis of frame F, at height y(angle): angle 0 is the front, turning to the figure's left."""
        out = []
        for t in np.arange(n) / n * 2 * math.pi:
            r = np.linspace(0, far, 400)
            d = np.stack([F(math.sin(t) * x, y(t), math.cos(t) * x) for x in r[::8]])
            f = s.read(d)
            i = np.nonzero(f < 0)[0]
            j = i[-1] if len(i) else 0
            r0 = r[::8][j] + r[8] * (f[j] / (f[j] - f[min(j + 1, len(f) - 1)] + 1e-9) if j + 1 < len(f) else 0)
            out.append(F(math.sin(t) * (r0 + off), y(t), math.cos(t) * (r0 + off)))
        return np.array(out)

    def solid(s, crack=.7):
        """Fills the hollows that nobody can see: whatever the air outside cannot reach through a gap wider than about two cells."""
        free = s.a > crack * s.h
        air = np.zeros_like(free)
        air[[0, -1]] = air[:, [0, -1]] = air[:, :, [0, -1]] = True
        air &= free
        n = 0
        while True:                                                                      # the air runs along each axis, both ways, until it finds nothing new
            for ax in range(3):
                for way in (1, -1):
                    A, F = (np.moveaxis(x, ax, 0)[::way] for x in (air, free))
                    for i in range(1, len(A)):
                        A[i] |= A[i - 1] & F[i]
            m = int(air.sum())
            if m == n:
                break
            n = m
        for _ in range(2):                                                               # give back the skin of air that the crack took
            g = air.copy()
            for ax in range(3):
                A, B = np.moveaxis(air, ax, 0), np.moveaxis(g, ax, 0)
                B[1:] |= A[:-1]
                B[:-1] |= A[1:]
            air = g
        hid = ~air & (s.a > -s.h)
        s.a[hid] = np.float32(-s.h)
        return int(hid.sum())

    def out(s, iso=0., adapt=0.):
        """Triangles of the surface: points, faces."""
        s.solid()
        b = np.float32(3 * s.h)
        a = np.clip(s.a, -b, b)
        a[[0, -1]] = b
        a[:, [0, -1]] = b
        a[:, :, [0, -1]] = b
        G = vdb.FloatGrid(float(b))
        G.copyFromArray(a, tolerance=float(s.h * 1e-4))
        p, t, q = G.convertToPolygons(iso, adapt)
        f = [t] if len(t) else []
        if len(q):
            f += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
        f, p = np.concatenate(f).astype(np.int64), p.astype(np.float64) * s.h + s.lo
        vol = np.einsum('ij,ij->', p[f[:, 0]] - p.mean(0), np.cross(p[f[:, 1]] - p.mean(0), p[f[:, 2]] - p.mean(0)))
        return p, f if vol > 0 else f[:, ::-1].copy()                                    # faces look outwards: cloth is pushed that way


class Limb:
    """Places on a limb: along it (0..1), to the front, to the outer side."""

    def __init__(s, a, b, front, side):
        s.a, s.b = np.asarray(a, float), np.asarray(b, float)
        s.L = np.linalg.norm(s.b - s.a)
        s.d = (s.b - s.a) / s.L
        f = np.asarray(front, float)
        s.f = unit(f - s.d * (f @ s.d))
        s.s = side * np.cross(s.f, s.d)

    def __call__(s, t, f=0., o=0.):
        return s.a + s.d * s.L * t + s.f * f + s.s * o

    def M(s):
        return np.stack([s.s, -s.d, s.f], 1)


class Frame:
    def __init__(s, o, R=None):
        s.o, s.R = np.asarray(o, float), np.eye(3) if R is None else R

    def __call__(s, x, y, z):
        return s.o + s.R @ V(x, y, z)


# ---------------------------------------------------------------- noise on points
def noise(p, f, seed=0):
    """Value noise in -1..1 at points (n,3), of frequency f."""
    q = np.asarray(p, float) * f + seed * 17.31
    i = np.floor(q).astype(np.int64)
    u = q - i
    u = u * u * u * (u * (u * 6 - 15) + 10)

    def h(a, b, c):
        n = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1274126177) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                r = r + (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2]) * h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c)
    return r


def fbm(p, f, n=4, seed=0):
    return sum(noise(p, f * 2 ** i, seed + i) * .5 ** i for i in range(n)) / (2 - .5 ** (n - 1))


# ---------------------------------------------------------------- the naked body
def leg(v, hip, knee, ank, fr, side, g=1., k=.02):
    T, S = Limb(hip, knee, fr[0], side), Limb(knee, ank, fr[1], side)
    q = lambda F, *r: [(F(t, f * g, o * g), w * g) for t, f, o, w in r]
    v.chain(q(T, (0, 0, 0, .082), (.5, .004, 0, .070), (1, 0, 0, .050)), k)
    v.chain(q(T, (.02, -.005, -.034, .05), (.35, -.010, -.040, .044), (.65, -.008, -.032, .027)), .025)                     # adductors
    v.chain(q(T, (.05, -.045, .018, .04), (.45, -.046, .022, .040), (.82, -.032, .030, .022), (1.04, -.026, .034, .011)), .018)   # hamstrings
    v.chain(q(T, (.05, -.045, -.018, .04), (.45, -.048, -.014, .038), (.82, -.033, -.029, .021), (1.05, -.026, -.032, .011)), .018)
    v.chain(q(T, (.06, .010, .046, .04), (.45, .022, .048, .045), (.78, .024, .034, .029), (.93, .02, .027, .015)), .018)         # vastus lateralis
    v.chain(q(T, (-.05, .036, .02, .024), (.35, .052, .008, .043), (.72, .046, .0, .029), (.9, .041, .0, .015)), .014)            # rectus femoris
    v.chain(q(T, (.42, .032, -.032, .026), (.72, .034, -.036, .034), (.88, .026, -.034, .027), (.96, .016, -.03, .014)), .011)      # the drop over the knee
    v.chain(q(T, (-.05, .042, .058, .018), (.25, .040, -.02, .018), (.6, .010, -.050, .017), (.95, -.012, -.042, .012)), .018)    # sartorius
    for o in (-1, 1):
        v.ball(T(.985, .002, o * .025 * g), .038 * g, .018)
    v.ell(T(.985, .044 * g, 0), V(.023, .027, .014) * g, T.M(), .008)                                                       # kneecap
    v.chain(q(S, (.0, .042, 0, .012), (.12, .038, 0, .013)), .010)
    for o in (-1, 1):
        v.ball(S(.03, .034 * g, o * .02 * g), .013 * g, .012)
    v.chain(q(S, (0, -.004, 0, .045), (.5, -.008, 0, .042), (1, 0, 0, .031)), k)
    v.chain(q(S, (.02, -.024, -.024, .025), (.25, -.042, -.028, .041), (.44, -.036, -.022, .028), (.58, -.031, -.012, .014)), .013)
    v.chain(q(S, (.02, -.024, .024, .025), (.22, -.038, .029, .037), (.4, -.033, .024, .025), (.54, -.03, .012, .013)), .013)
    v.chain(q(S, (.35, -.018, 0, .044), (.62, -.024, 0, .034), (.86, -.033, 0, .017), (1.03, -.04, 0, .014)), k)
    v.chain(q(S, (.07, .018, .018, .018), (.3, .020, .018, .027), (.6, .016, .008, .018), (.92, .013, -.006, .012)), .013)
    v.chain(q(S, (.06, .032, -.006, .013), (.5, .025, -.008, .012), (.95, .017, -.006, .013)), .010)
    v.ball(S(.99, -.004, .032 * g), .014 * g, .012)
    v.ball(S(.965, .004, -.033 * g), .015 * g, .012)
    return T, S


def arm(v, sho, elb, wri, fr, side, g=1., k=.01, delt=True, twist=0):
    U = Limb(sho, elb, fr, side)
    F = Limb(elb, wri, fr, side)
    if abs(U.f @ F.d) > .3:                                                              # bent arm: the front of the forearm is what looks back at the shoulder
        F = Limb(elb, wri, U.f - F.d * (U.f @ F.d) - U.d * .6, side)
    q = lambda F, *r: [(F(t, f * g, o * g), w * g) for t, f, o, w in r]
    v.chain(q(U, (0, 0, 0, .045), (1, 0, 0, .034)), k)
    v.chain(q(U, (.05, -.026, -.016, .03), (.42, -.037, -.014, .038), (.72, -.03, -.006, .023), (1, -.026, 0, .013)), .009)
    v.chain(q(U, (.12, -.02, .024, .026), (.4, -.028, .027, .033), (.66, -.027, .018, .018), (.8, -.027, .01, .012)), .009)
    v.chain(q(U, (.45, .008, .024, .024), (.8, .008, .026, .024), (1, .008, .018, .015)), .01)
    v.chain(q(U, (.1, .02, -.004, .026), (.48, .036, -.003, .041), (.76, .027, -.002, .028), (.97, .012, 0, .012)), .008)
    if delt:
        v.chain(q(U, (-.08, .026, -.02, .036), (.06, .036, .008, .04), (.24, .03, .022, .03), (.44, .012, .026, .014)), .009)
        v.chain(q(U, (-.12, .0, .0, .04), (.02, .0, .03, .047), (.22, .0, .04, .04), (.46, .002, .028, .013)), .009)
        v.chain(q(U, (-.08, -.03, -.018, .036), (.06, -.036, .01, .04), (.24, -.026, .026, .03), (.44, -.008, .028, .013)), .009)
    v.ball(U(1.0, -.022 * g, 0), .02 * g, .012)
    v.ball(U(.97, 0, -.03 * g), .017 * g, .012)
    v.chain(q(F, (0, 0, 0, .037), (.5, 0, 0, .033), (1, 0, 0, .023)), k)
    v.chain([(U(.74, .006 * g, .03 * g), .016 * g)] + q(F, (.06, .018, .028, .027), (.25, .02, .026, .031), (.5, .014, .019, .021), (.85, .004, .015, .012)), .009)
    v.chain(q(F, (.0, .0, -.028, .022), (.22, .008, -.028, .034), (.5, .008, -.018, .026), (.88, .008, -.006, .013)), .009)
    v.chain(q(F, (.02, -.02, .012, .02), (.26, -.026, .008, .029), (.56, -.018, .004, .019), (.9, -.01, .004, .013)), .009)
    return U, F


def torso(v, C, P, g=1., nav=True, k=.012):
    """C: frame of the chest (at the breastbone's middle), P: frame of the pelvis."""
    mid = lambda t, x, y, z: lerp(P(x, y, z), C(x, y, z), t)
    v.ell(C(0, -.015, -.008), V(.155, .19, .105) * g, C.R, .02)
    v.ell(C(0, .075, -.018), V(.16, .09, .086) * g, C.R, .03)
    v.ell(lerp(P(0, .06, 0), C(0, -.20, 0), .5), V(.128, .15, .09) * g, lerp(P.R, C.R, .5), .04)
    v.ell(P(0, .0, -.008), V(.15, .10, .095) * g, P.R, .04)
    for s in (-1, 1):
        # back
        v.ell(C(s * .125, -.05, -.04), V(.052, .15, .062) * g, C.R @ rot((0, 0, 1), s * -14), .016)
        v.chain([(C(s * .16, .02, -.05), .045 * g), (C(s * .2, .085, -.02), .03 * g)], .02)
        v.ell(C(s * .1, .055, -.09), V(.066, .07, .034) * g, C.R @ rot((0, 0, 1), s * 20), .012)
        v.chain([(C(s * .022, .2, -.05), .034 * g), (C(s * .085, .155, -.045), .042 * g), (C(s * .165, .125, -.02), .032 * g)], .02)
        v.ell(C(s * .035, .04, -.105), V(.045, .13, .022) * g, C.R @ rot((0, 0, 1), s * 8), .012)
        v.chain([(C(s * .034, -.06, -.096), .026 * g), (C(s * .036, -.2, -.076), .031 * g), (P(s * .036, .05, -.082), .026 * g)], .014)
        # breast
        v.ell(C(s * .076, .03, .066), V(.084, .064, .038) * g, C.R @ rot((0, 0, 1), s * 14) @ rot((0, 1, 0), s * 16), .007)
        v.chain([(C(s * .1, .045, .066), .036 * g), (C(s * .165, .07, .04), .034 * g), (C(s * .2, .06, .01), .028 * g)], .012)
        v.chain([(C(s * .014, .128, .062), .012 * g), (C(s * .075, .135, .056), .0105 * g), (C(s * .165, .15, .0), .013 * g)], .012)
        for i in range(4):
            y = -.045 - .034 * i
            v.chain([(C(s * (.158 - .004 * i), y + .018, .0 + .008 * i), .013 * g), (C(s * (.134 - .008 * i), y - .008, .058 + .003 * i), .0125 * g)], .009)
        # belly
        for i, (y, w, hh) in enumerate(((-.098, .036, .027), (-.155, .035, .028), (-.214, .034, .029))):
            v.ell(C(s * .033, y, .080 - .001 * i), V(w, hh * 1.06, .021) * g, C.R, .010)
        v.chain([(C(s * .03, -.262, .075), .030 * g), (P(s * .024, .02, .082), .026 * g), (P(s * .014, -.035, .08), .018 * g)], .01)
        v.ell(lerp(P(s * .118, .105, .008), C(s * .118, -.205, .008), .5), V(.043, .085, .066) * g, lerp(P.R, C.R, .5), .014)
        v.chain([(P(s * .142, .07, -.02), .026 * g), (P(s * .128, .052, .045), .024 * g), (P(s * .085, .008, .076), .016 * g), (P(s * .04, -.045, .078), .012 * g)], .009)
        v.ell(P(s * .076, -.048, -.07), V(.078, .088, .064) * g, P.R @ rot((0, 0, 1), s * 10), .014)
    v.chain([(C(0, .09, .112), .0045), (C(0, -.04, .118), .005), (C(0, -.10, .116), .004), (C(0, -.24, .112), .0035)], .010, 'cut')
    v.chain([(C(0, .16, -.112), .006), (C(0, -.06, -.122), .008), (C(0, -.2, -.108), .009), (P(0, .07, -.105), .008)], .014, 'cut')
    if nav:
        v.ell(C(0, -.238, .108), V(.006, .009, .016), C.R, .008, 'cut')


# ---------------------------------------------------------------- parts taken from the cast of the game (Microsoft Rocketbox, MIT), posed and closed
class Cast:
    def __init__(s, src, rigs):
        s.src, r = src, json.load(open(rigs, encoding='utf8'))['m']
        s.names, s.par = r['joints'], r['parent']
        s.t, s.q = np.array(r['t']).reshape(-1, 3), np.array(r['q']).reshape(-1, 4)
        s.rest = s.world({})

    def world(s, turn):
        M = []
        for i, p in enumerate(s.par):
            x, y, z, w = s.q[i]
            R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
            m = np.eye(4)
            m[:3, :3], m[:3, 3] = R @ turn.get(s.names[i], np.eye(3)), s.t[i]
            M.append(m if p < 0 else M[p] @ m)
        return M

    def bend(s, n, axis, deg):
        """Turn of joint n (for `turn`) that rotates what hangs from it by deg about an axis given in the figure's own space."""
        R = s.rest[s.names.index(n)][:3, :3]
        return R.T @ rot(axis, deg) @ R

    def at(s, n):
        return s.rest[s.names.index('Bip01 ' + n)][:3, 3]

    def read(s, part, key, turn=None):
        rd = lambda k, t=np.float32: np.fromfile(f'{s.src}/{part}/{key}_{k}.bin', t)
        p, f, j, w = rd('pos').reshape(-1, 3).astype(float), rd('idx', np.uint32).reshape(-1, 3).astype(np.int64), rd('joints').reshape(-1, 4).astype(int), rd('weights').reshape(-1, 4)
        w = w / w.sum(1, keepdims=True)
        if turn:
            D = np.array([a @ np.linalg.inv(b) for a, b in zip(s.world(turn), s.rest)])
            h = np.c_[p, np.ones(len(p))]
            p = sum(w[:, i, None] * np.einsum('nij,nj->ni', D[j[:, i]][:, :3], h) for i in range(4))
        return p, f, j, w


def weld(p, f, eps=1e-5):
    _, i, inv = np.unique(np.round(p / eps).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    f = inv.reshape(-1)[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    return p[i], f


def close(p, f):
    """Closes every hole with a fan from its middle."""
    e = {}
    for t in f:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            e[(a, b)] = 1
    nxt = {b: a for a, b in e if (b, a) not in e}
    p, f, seen = list(p), list(map(tuple, f)), set()
    for s0 in list(nxt):
        if s0 in seen:
            continue
        loop, c = [], s0
        while c in nxt and c not in seen:
            seen.add(c)
            loop.append(c)
            c = nxt[c]
        if len(loop) > 2:
            p.append(np.mean([p[i] for i in loop], 0))
            m = len(p) - 1
            f += [(loop[i], loop[(i + 1) % len(loop)], m) for i in range(len(loop))]
    return np.array(p), np.array(f)


def pieces(f, n):
    """Label of the connected piece of every point."""
    r = np.arange(n)
    while True:
        m = r[f].min(1)
        q = r.copy()
        np.minimum.at(q, f.ravel(), np.repeat(m, 3))
        q = q[q]
        if (q == r).all():
            return r
        r = q
