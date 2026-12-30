"""Step 0: the one mesh that every head of the game shares, cut out of ICT-FaceKit: places on the picture (handoff/personajes/CABEZAS.md), eyes of our own, a clean edge round the breast, five levels.
    python -B malla.py        -> <workshop>/malla.npz (needs node with meshoptimizer: NODO=<folder with node_modules>)
Every point is a mix of two points of ICT (a, b, t), or belongs to an eye; so any face or expression of ICT goes onto it with `Malla.put`."""
import subprocess, sys
from scipy.spatial import cKDTree
from comun import *

NODO = os.environ.get('NODO', os.path.expanduser('~/Apps/llavise-tools'))
TILE = dict(face=lambda u, v: (u * .72, (1 - v) * .72), head=lambda u, v: (.7275 + (u - 1) * .27, (1 - v) * .272), gums=lambda u, v: (.7275 + (u - 2) * .27, .4725 + (1 - v) * .27), teeth=lambda u, v: (.7275 + (u - 3) * .27, .7525 + (1 - v) * .245))
RINGS = [0, 1.6, 3.4, 5.0, 6.0, 7.2, 9.6, 13., 18., 26.]; SEG = 32; R0, EC = 14.98, (.8125, .3725, .0875)      # arcs of the eye in mm


def profile(th):
    """Radius of the ball at an angle from its axis (radians): white, and the bulge of the cornea on it."""
    return R0 + 1.72 * (1 - step(2, 31, np.degrees(th)))


def ball():
    """One eye about its own centre, looking along +z: points, normals, uv, triangles of three levels. Arc r at uv radius .5 r/6 up to the limbus, then on to 26 mm."""
    P, N, U = [], [], []; d = 1e-3; at = lambda th: np.array([profile(th) * np.sin(th), profile(th) * np.cos(th)])
    for r in RINGS:
        th = r / R0; p, q = at(th), (at(th + d) - at(max(th - d, 0))); n = np.array([-q[1], q[0]]); n = np.array([0, 1.]) if r == 0 else n / np.linalg.norm(n); ur = r / 12 if r <= 6 else .5 + (r - 6) / 40
        for k in range(1 if r == 0 else SEG): a = k * 2 * np.pi / SEG; P.append([p[0] * np.cos(a), p[0] * np.sin(a), p[1]]); N.append([n[0] * np.cos(a), n[0] * np.sin(a), n[1]]); U.append([EC[0] + EC[2] * ur * np.cos(a), EC[1] - EC[2] * ur * np.sin(a)])
    def level(rings, s):
        id = lambda i, k: 0 if i == 0 else 1 + (i - 1) * SEG + (k * s) % SEG; T = []
        for i, j in zip(rings[:-1], rings[1:]):
            for k in range(SEG // s):
                a, b, c, e = id(i, k), id(i, k + 1), id(j, k), id(j, k + 1); T += [[a, c, e]] + ([[a, e, b]] if i else [])
        return np.array(T)
    return np.array(P), np.array(N), np.array(U), [level(range(10), 1), level([0, 2, 4, 6, 8, 9], 2), level([0, 4, 9], 4)]


def edge(P):
    """< 1 is the head with its neck and breast, 1 the edge where the body begins: under the collar bones in front, at the seventh vertebra behind."""
    low = -221 + 46 * step(-60, -165, P[:, 2]); return (np.abs(P[:, 0]) / 90) ** 5 * (P[:, 1] < -118) + np.clip((-118 - P[:, 1]) / (-118 - low), 0, None) ** 5


def build():
    I = Ict(); P = I.mean - [0, 36.0158, 79.823]; ids = {}; A, UV = [], []; parts = {}
    def vert(a, b, t, uv):
        k = (min(a, b), max(a, b), round(t if a < b else 1 - t, 4) if a != b else 0, round(uv[0], 5), round(uv[1], 5))
        if k not in ids: ids[k] = len(A); A.append((a, b, t)); UV.append(uv)
        return ids[k]
    f = edge(P) - 1; T0 = I.tris('face', 'head'); E = np.concatenate([T0[:, [0, 1]], T0[:, [1, 2]], T0[:, [2, 0]]]); E = E[f[E[:, 0]] * f[E[:, 1]] < 0]; mv = {}
    def cross(p, q):
        lo, hi = 0., 1.
        for _ in range(26):
            m = (lo + hi) / 2
            if (edge((P[p] * (1 - m) + P[q] * m)[None])[0] - 1) * f[p] > 0: lo = m
            else: hi = m
        return hi
    for a, b in E:      # points near the edge go onto it, so that no slivers are left
        for p, q in ((a, b), (b, a)):
            t = cross(p, q)
            if t < .42 and t < mv.get(p, (0, 9))[1]: mv[p] = (q, t)
    on = np.zeros(len(P), bool); on[list(mv)] = True
    def corner(v, uv, w=None, uvw=None):
        if v in mv: q, t = mv[v]; return vert(v, q, t, uv)
        return vert(v, v, 0., uv)
    for part in ('face', 'head', 'mouth', 'gums', 'teeth'):
        a, b = I.FACES[part]; tile = TILE['head' if part == 'mouth' else part]; T = []
        hid = np.zeros(len(P), bool)
        if part == 'teeth': g = np.arange(*I.R['gums']); n = normals(P, I.tris('gums'))[g]; tv = np.arange(*I.R['teeth']); d, j = cKDTree(P[g]).query(P[tv]); hid[tv] = ((P[tv] - P[g][j]) * n[j]).sum(1) < -.35
        for q, tq in zip(I.q[a:b], I.tq[a:b]):
            uv = [tuple(float(x) for x in tile(*I.uv[k])) for k in tq]
            for o in ((0, 1, 2), (0, 2, 3)) if (abs(P[q[0]] - P[q[2]]).sum() <= abs(P[q[1]] - P[q[3]]).sum() or q[2] == q[3]) else ((0, 1, 3), (1, 2, 3)):
                v = [int(q[i]) for i in o]; w = [uv[i] for i in o]
                if len(set(v)) < 3 or hid[v].all(): continue
                if part in ('face', 'head'):
                    s = [0 if on[x] else (1 if f[x] < 0 else -1) for x in v]
                    if max(s) <= 0: continue
                    if min(s) < 0:      # cut across
                        poly = []
                        for i in range(3):
                            j = (i + 1) % 3
                            if s[i] >= 0: poly.append(corner(v[i], w[i]))
                            if s[i] * s[j] < 0: t = cross(v[i], v[j]); poly.append(vert(v[i], v[j], t, tuple(w[i][k] * (1 - t) + w[j][k] * t for k in (0, 1))))
                        T += [[poly[0], poly[i], poly[i + 1]] for i in range(1, len(poly) - 1)]; continue
                T.append([corner(x, y) for x, y in zip(v, w)])
        parts[part] = np.array(T)
    T = []      # the little pink hill in the corner of the eye, out of the wet mesh
    for sd, sg in (('L', 1), ('R', -1)):
        a, b = I.FACES['wet' + sd]; vv = np.unique(I.q[a:b]); x0 = (P[vv][:, 0] * sg).min()
        for q in I.q[a:b]:
            if (P[q][:, 0] * sg).max() < x0 + 4.6:
                w = [(.03 + .004 * (P[x][0] * sg - x0) + (0 if sg > 0 else .05), .76 - .004 * (P[x][1] + 0)) for x in q]
                for o in ((0, 1, 2), (0, 2, 3)):
                    if len({int(q[i]) for i in o}) == 3: T.append([vert(int(q[i]), int(q[i]), 0., w[i]) for i in o])
    parts['caruncula'] = np.array(T); n = len(A); A = np.array(A); a, b, t = A[:, 0].astype(int), A[:, 1].astype(int), A[:, 2]; uv = np.array(UV); X = P[a] * (1 - t)[:, None] + P[b] * t[:, None]
    # points of one place with two places on the picture
    D = np.unique(np.round(np.c_[a, b, t * 1e4]), axis=0, return_inverse=True)[1].ravel()
    return I, P, a, b, t, uv, X, D, parts


def levels(I, P, a, b, t, uv, X, D, parts):
    """Fewer triangles where nothing is lost: neither form, nor light, nor what moves."""
    n = len(a); W = weld(D, parts); N = normals(X, W['skin']); mv = np.concatenate([(I.E[k][a] * (1 - t)[:, None] + I.E[k][b] * t[:, None]) for k in ('jawOpen', 'eyeBlink_L', 'eyeBlink_R', 'mouthSmile_L', 'mouthSmile_R', 'mouthPucker', 'mouthFunnel', 'browInnerUp_L', 'browInnerUp_R', 'browDown_L', 'browDown_R', 'mouthUpperUp_L', 'mouthUpperUp_R', 'noseSneer_L', 'noseSneer_R')], 1)
    U, S, V = np.linalg.svd(mv - mv.mean(0), full_matrices=False); pc = U[:, :12] * S[:12] / 14      # what moves, in 12 numbers
    lock = (t > 0).astype(np.uint8); at = np.c_[N, uv * 2, pc]; os.makedirs(TALLER + '/lod', exist_ok=True); out = {}
    want = dict(skin=(10400, 3150, 830, 2420, 560), mouth=(520, 110, 24, 60, 14), gums=(1050, 180, 0, 110, 0), teeth=(1700, 420, 0, 230, 0), caruncula=(60, 20, 0, 0, 0)); X.astype(F32).tofile(TALLER + '/lod/p.bin'); at.astype(F32).tofile(TALLER + '/lod/a.bin'); lock.tofile(TALLER + '/lod/l.bin')
    G = dict(skin=np.concatenate([parts['face'], parts['head']]), **{k: parts[k] for k in ('mouth', 'gums', 'teeth', 'caruncula')})
    for k, v in G.items(): v.astype(np.uint32).tofile(f'{TALLER}/lod/{k}.bin')
    json.dump(dict(n=n, na=at.shape[1], w=[.6] * 3 + [1.] * 2 + [.9] * 12, want=want), open(TALLER + '/lod/q.json', 'w')); here = os.path.dirname(os.path.abspath(__file__)); subprocess.run(['node', here + '/niveles.mjs', TALLER + '/lod', NODO], check=True)
    return {k: [np.fromfile(f'{TALLER}/lod/{k}_{i}.bin', np.uint32).reshape(-1, 3).astype(int) for i in range(5)] for k in G}


def weld(D, parts):
    r = np.zeros(D.max() + 1, int); r[D[::-1]] = np.arange(len(D))[::-1]; return dict(skin=r[D][np.concatenate([parts['face'], parts['head']])])


if __name__ == '__main__':
    I, P, a, b, t, uv, X, D, parts = build(); print('points', len(a), {k: len(v) for k, v in parts.items()}); L = levels(I, P, a, b, t, uv, X, D, parts); bp, bn, bu, bt = ball(); nb = len(bp)
    use = np.unique(np.concatenate([v[i].ravel() for v in L.values() for i in range(5)])); new = np.full(len(a), -1); new[use] = np.arange(len(use)); m = len(use); lods = []
    for i in range(5):
        T = [new[L[k][i]] for k in ('skin', 'mouth', 'gums', 'teeth', 'caruncula')]; e = bt[(0, 1, 2, 1, 2)[i]]; T += [m + e, m + nb + e[:, [0, 2, 1]]]; lods.append(np.concatenate(T))
    o = {f'lod{i}': x for i, x in enumerate(lods)}; flip = np.array([-1, 1, 1])
    fine = {f'fina_{k}': v for k, v in parts.items()}      # the whole of it, for pictures
    np.savez(f'{TALLER}/malla.npz', a=a[use], b=b[use], t=t[use], uv=np.concatenate([uv[use], bu, bu]), fa=a, fb=b, ft=t, fuv=uv, same=D, ball_p=bp, ball_n=bn, nb=nb, m=m, use=use, **o, **fine)
    print('kept', m, '+ eyes', 2 * nb, 'triangles', [len(x) for x in lods], 'points of each level', [len(np.unique(x)) for x in lods], 'edge', int((t[use] > 0).sum()))
