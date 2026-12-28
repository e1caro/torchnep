# Hands: finger tips rounded, knuckles, creases, nails, tendons. Heights in metres as a function of the place at rest, so that the same carving serves the mesh and, finer, the baked picture.
from malla import *
from zapatos import noise3
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
g = lambda x, w: np.exp(-(x / w) ** 2)
u_ = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)

class Hands:
    def __init__(s, rig, sex, P, w):
        """P, w: points of the dense body and their shares of the bones; the finger tips are measured on them."""
        s.rig, s.sex, s.F = rig, sex, {}
        for sd in 'LR':
            for f in range(5):
                i = [rig.id[f'{sd} Finger{f}{j}'] for j in ('', '1', '2')]; J = [rig.P[k] for k in i]; q = P[w[:, i].sum(1) > .45]; X = rig.R[i[2]][:, 0]; X = X * np.sign(X @ (J[2] - J[1])); T = J[2] + X * ((q - J[2]) @ X).max() if len(q) else J[2] + X * .022; J.append(T); S = []
                for a in range(3): d = J[a + 1] - J[a]; L = np.linalg.norm(d); d = d / L; y = -rig.R[i[a]][:, 1]; y = u_(y - d * (y @ d)); S.append((J[a], d, L, y, np.cross(d, y)))
                s.F[sd, f] = S
            s.F[sd, 'wrist'] = rig[sd + ' Hand']
        s.x0 = min(abs(s.F['L', 'wrist'][0]), abs(s.F['R', 'wrist'][0])) - .02
    def place(s, P):
        """For each point: which finger, how far along it (0 knuckle, 1, 2 joints, 3 tip), and its place across: y towards the back of the hand, z sideways."""
        n = len(P); best = np.full(n, 1e9); o = np.zeros((n, 5)); o[:, 0] = -1
        for (sd, f), S in s.F.items():
            if f == 'wrist': continue
            k = np.nonzero(P[:, 0] * (1 if sd == 'L' else -1) > 0)[0]
            for a, (A, d, L, y, z) in enumerate(S):
                q = P[k] - A; t = q @ d / L; c = np.clip(t, 0, 1) if a < 2 else np.clip(t, 0, 2); r = np.linalg.norm(q - d * (c * L)[:, None], axis=1); m = r < best[k]; j = k[m]; best[j] = r[m]; o[j] = np.column_stack([np.full(m.sum(), f), a + c[m], q[m] @ y, q[m] @ z, np.full(m.sum(), L)])
        o[best > .024, 0] = -1; return o
    def nail(s, o):
        """Distance to the edge of the nail in metres (inside is negative), and how far along it."""
        k = np.where(o[:, 0] == 0, 1.22, np.where(o[:, 0] == 4, .8, 1.0)) * (1.0 if s.sex == 'f' else 1.16); w = .0047 * k; L = .0056 * k; c = 3 * o[:, 4] - .0070 * k; a = (o[:, 1] - 2) * o[:, 4]; a = a - (o[:, 4] - .0050 * k); x = np.abs(o[:, 3]) - w * .55; y = np.abs(a) - L * .62; q = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - w * .45; q = np.where((o[:, 0] >= 0) & (o[:, 2] > .0002) & (o[:, 1] > 2), q, .02); return q, a / L
    def height(s, P, N, nails=True):
        o = np.zeros(len(P)); K = np.nonzero(abs(P[:, 0]) > s.x0)[0]
        if not len(K): return o
        P, N = P[K], N[K]; a = s.place(P); f, t, y, z, L = a.T; r = np.hypot(y, z) + 1e-9; back = st(-.05, .55, y / r); palm = st(.05, .6, -y / r); on = (f >= 0) * 1.0; nz = noise3(P * 260, 3) * .5 + noise3(P * 700, 9) * .5; h = np.zeros(len(P)); big = 1.0 if s.sex == 'f' else 1.35; wob = .0005 * noise3(P * 330, 21)
        for j, A, W in ((1, .00075, .20), (2, .00045, .16)):
            e = (t - j) * L + wob; h += on * back * A * big * g(t - j, W)
            for c in ((-.0036, -.0017, .0, .0017, .0036) if j == 1 else (-.0018, 0, .0018)): h -= on * back * .00030 * big * g(e - c, .00055) * (1 - .35 * abs(c) / .0036) * (.6 + .8 * nz)
            for c in (-.0011, .0009): h -= on * palm * .00050 * g(e - c, .0007)
        h -= on * palm * .0004 * g((t - .28) * L + wob, .0008) * (f > 0)
        if nails:
            q, u = s.nail(a); inside = st(.0002, -.0003, q); h -= .00042 * g(q - .0001, .00045) * (u < .75); h += inside * (.00022 + .00025 * st(-.2, 1, u)); h += .00030 * g(q - .0011, .0007) * (u < .2)
        for sd, sg in (('L', 1), ('R', -1)):
            H = s.F[sd, 'wrist']; m = P[:, 0] * sg > 0; J = [s.F[sd, i][0] for i in range(1, 5)]; up = u_(np.mean([j[3] for j in J], 0)); bk = m * st(.15, .7, N @ up); side = u_(np.cross(up, J[1][0] - H))
            for i, S in enumerate(J):
                K0 = S[0]; d = K0 - H; D = np.linalg.norm(d); d /= D; v = u_(np.cross(d, up)); q = P - H; along = q @ d / D; lat = q @ v; h += bk * .00085 * big * g(lat + .0003 * noise3(P * 120, 5), .0026) * st(.18, .45, along) * st(1.08, .9, along); e = P - K0; flat = np.hypot(e @ v, e @ d); h += bk * .0016 * big * g(flat, .0068)
                for c in (-.0022, 0, .0022): h -= bk * .00022 * big * g(e @ d - c + wob, .0006) * g(e @ v, .006) * (.5 + nz)
                if i < 3: M = (K0 + J[i + 1][0]) / 2 + d * .004; e = P - M; h -= bk * .0011 * big * g(np.hypot(e @ v, (e @ d) * .6), .0048)
            vein = 1 - np.abs(2 * noise3(P * np.array([70, 55, 70]) + noise3(P * 45, 31)[:, None] * 1.6, 41) - 1); h += bk * .00038 * big * st(.80, .97, vein) * m * st(.012, .0, np.abs((P - H) @ side) - .03)
        o[K] = h * st(s.x0, s.x0 + .02, abs(P[:, 0])); return o
    def tint(s, P):
        """Colour of nails and joints: multiplies the picture."""
        o = np.ones((len(P), 3)); K = np.nonzero(abs(P[:, 0]) > s.x0)[0]
        if not len(K): return o
        a = s.place(P[K]); q, u = s.nail(a); i = st(.0002, -.0002, q)[:, None]; c = 1 + i * (np.array([1.08, .99, .98]) - 1); free = i * st(.62, .72, u)[:, None]; c = c * (1 + free * (np.array([1.10, 1.17, 1.20]) - 1)); lun = i * st(-.45, -.75, u)[:, None]; c = c * (1 + lun * .10); c = c * (1 - .30 * g(q - .0002, .0004)[:, None] * (u < .8)[:, None]); back = st(-.05, .55, a[:, 2] / (np.hypot(a[:, 2], a[:, 3]) + 1e-9)) * (a[:, 0] >= 0); red = back * (g(a[:, 1] - 1, .16) * .8 + g(a[:, 1] - 2, .13) * .5); c = c * (1 - red[:, None] * np.array([.02, .10, .10])); o[K] = c; return o
    def round_tips(s, P, F, N):
        """The end of the old fingers is a square box with the nail as a loose sheet: laid on a round tip."""
        a = s.place(P); Q = P.copy()
        for (sd, f), S in s.F.items():
            if f == 'wrist': continue
            A, d, L, y, z = S[2]; k = np.nonzero((a[:, 0] == f) & (P[:, 0] * (1 if sd == 'L' else -1) > 0) & (a[:, 1] > 2))[0]; q = P[k] - A; x, u, v = q @ d, q @ y, q @ z; r = (x > .18 * L) & (x < .5 * L)
            if r.sum() < 6: continue
            ry, rz = (np.percentile(u[r], 97) - np.percentile(u[r], 3)) / 2, (np.percentile(v[r], 97) - np.percentile(v[r], 3)) / 2; cu, cv = (np.percentile(u[r], 97) + np.percentile(u[r], 3)) / 2, (np.percentile(v[r], 97) + np.percentile(v[r], 3)) / 2; ry, rz = min(ry, .0085) * .96, min(rz, .0095) * .96; rx = rz * 1.25; x0 = L * (.97 if s.sex == 'f' else 1.0) - rx
            X = np.maximum(x - x0, 0); e = np.stack([X / rx, (u - cu) / ry, (v - cv) / rz], 1); l = (np.abs(e) ** 2.3).sum(1) ** (1 / 2.3) + 1e-9; w = st(-.9 * rx, .1 * rx, x - x0); under = (N[k] @ d * X / rx + N[k] @ y * (u - cu) / ry + N[k] @ z * (v - cv) / rz) < -.15; k_ = np.where(under, .86, 1.0) / l
            X2 = np.where(x > x0, x0 + X * k_, x); T = A + d * X2[:, None] + y * (cu + (u - cu) * k_)[:, None] + z * (cv + (v - cv) * k_)[:, None]; Q[k] = P[k] * (1 - w[:, None]) + T * w[:, None]
        return Q
