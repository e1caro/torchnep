"""Step 7: numbers for the packer.   python -B vuelca.py comun | names...    -> <workshop>/sal/"""
import sys
from scipy.spatial import cKDTree
from acaba import Persona, dist, unit
from amolda import body, nearest, ring
from comun import *
from gente import GENTE
from gestos import ALL, FIRST, delta
from malla import EC, profile
from piel_foto import lay, lin

OUT = TALLER + '/sal'; os.makedirs(OUT, exist_ok=True)
PEST = dict(wet=('wetL', 'wetR'), occ=('occL', 'occR'))


def lash_roots(I):
    """The edge of each lid where lashes grow, from the nose outwards: 19 points. -> {(side, upper): numbers of ICT points}"""
    o = {}
    for nm, sg in (('lashL', 1), ('lashR', -1)):
        a, b = I.FACES[nm]; q = I.q[a:b].ravel(); u = I.uv[I.tq[a:b].ravel()] % 1
        for up, top in ((1, .988), (0, .486)):
            k = np.abs(u[:, 1] - top) < .012; ids, w = np.unique(q[k], return_index=True); o[sg, up] = ids[np.argsort(u[k][w, 0] * sg)]
    return o


# rows of lashes: upper lid?, how much shorter, how far behind the first (mm), and their length (mm) from the nose outwards. One row below: two of ICT's three made a doll of everybody
ROWS = ((1, 1., 0., (4., 5.6, 7., 7., 5.8)), (1, .84, .45, (4., 5.6, 7., 7., 5.8)), (0, 1., 0., (1.5, 1.9, 2.8, 3.5, 2.6)))


def hang(V, C, R, long=1.):
    """Lashes from their roots: the upper ones leave the lid level and curve up, and turn with it when it closes; the lower ones go out and a little down. V: points of ICT in mm, C: middle of each eyeball."""
    o = []
    for e, sg in ((0, 1), (1, -1)):
        for up, k, off, L in ROWS:
            P = V[R[sg, up]]; t = np.gradient(P, axis=0); t = unit(t); h = P - C[e]; h[:, 1] = 0; h = unit(h); el = np.degrees(np.arctan2(P[:, 1] - C[e][1], np.linalg.norm((P - C[e])[:, [0, 2]], axis=1))); u = np.linspace(0, 1, len(P)); l = np.interp(u, np.linspace(0, 1, 5), L) * k * long; n = 5 if up else 3; s = np.linspace(0, 1, n); y = np.array([0, 1., 0]); q = P + (np.array([0, off, off * .3]) if off else 0); o.append(q)
            for i in range(1, n): m = (s[i] + s[i - 1]) / 2; f = np.radians(.8 * el - 14 - 7 * (off > 0) + 68 * m if up else .5 * el - 34 + 20 * m); d = unit(np.cos(f)[:, None] * h + np.sin(f)[:, None] * y + ((u - .38) * (.9 if up else .7))[:, None] * t); q = q + d * (l * (s[i] - s[i - 1]))[:, None]; o.append(q)
    return np.concatenate(o)


@lru_cache(None)
def pestana(I):
    """The see-through mesh: shadow of the lids, wet line, lashes, in this order of drawing. -> uv, triangles, and what gives the places: f(points of ICT, middles of the eyes)"""
    ids, V, U, T = {}, [], [], []
    for kind, names in (('occ', PEST['occ']), ('wet', PEST['wet'])):
        for nm in names:
            a, b = I.FACES[nm]
            for q, tq in zip(I.q[a:b], I.tq[a:b]):
                k = []
                for v, t in zip(q, tq):
                    u, w = I.uv[t] % 1; uv = ((1 if kind == 'wet' else 2) + .002 + u * .996, 1 - w); key = (int(v), round(uv[0], 4), round(uv[1], 4))
                    if key not in ids: ids[key] = len(V); V.append(int(v)); U.append(uv)
                    k.append(ids[key])
                for o in ((0, 1, 2), (0, 2, 3)):
                    if len({k[i] for i in o}) == 3: T.append([k[i] for i in o])
    V = np.array(V); R = lash_roots(I); at = len(V)
    for e in range(2):
        for r, (up, *_) in enumerate(ROWS):
            n, m = (5 if up else 3), 19
            for i in range(n): U += [(.004 + .992 * c / (m - 1), r + .02 + .96 * i / (n - 1)) for c in range(m)]
            for i in range(n - 1):
                for c in range(m - 1): a = at + i * m + c; T += [[a, a + 1, a + m], [a + 1, a + m + 1, a + m]]
            at += n * m
    return np.array(U), np.array(T), lambda X, C: np.concatenate([X[V], hang(X, C, R)])


def weights(sex):
    """Of every point of the common mesh to the 80 bones: head, neck as today, and at the edge what the body has there."""
    p = Persona('espe' if sex else 'ortiz'); h = Hoy(p.name); J = rigs()['f']['joints']; H = J.index('Bip01 Head'); n = len(p.fP); W0 = np.zeros((len(h.pos), 80)); np.add.at(W0, (np.arange(len(h.pos))[:, None], h.J), h.W); low = [J.index('Bip01 ' + k) for k in ('Spine1', 'Spine2', 'Neck', 'L Clavicle', 'R Clavicle')]; rest = [i for i in range(80) if i not in low and i != H]; W0[:, H] += W0[:, rest].sum(1); W0[:, rest] = 0; W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-6)
    s, j = cKDTree(h.pos[h.skin]).query(p.fP, k=32); w = np.exp(-(s / 14) ** 2) + 1e-9; W = (W0[h.skin][j] * w[..., None]).sum(1) / w.sum(1)[:, None]; y, z = p.fP[:, 1], p.fP[:, 2]; full = np.maximum(step(-126, -98, y) * step(-85, -55, z), step(-98, -52, y)); full[len(p.z['fa']):] = 1; head = np.zeros(80); head[H] = 1
    i, c, rn, rw = ring(sex); B, Bn = body(sex); Bw = body_w(sex); from acaba import body_tris; bt = body_tris(sex); near = np.flatnonzero(y < -140); _, t, b = nearest((B - p.o) * 1000, bt, p.fP[near]); q = (Bw[bt[t]] * b[..., None]).sum(1); k = step(-156, -184, y[near])[:, None]; W[near] = W[near] * (1 - k) + q * k; W = W * (1 - full)[:, None] + head * full[:, None]
    skin = np.unique(np.concatenate([p.parts['face'], p.parts['head']])); W[np.setdiff1d(np.arange(n), skin)] = head
    E = np.concatenate([p.parts['face'], p.parts['head']]); E = np.concatenate([E[:, [0, 1]], E[:, [1, 2]], E[:, [2, 0]]]); same = p.z['same']; m = same.max() + 1; import scipy.sparse as sp; A = sp.coo_matrix((np.ones(2 * len(E)), (np.r_[same[E[:, 0]], same[E[:, 1]]], np.r_[same[E[:, 1]], same[E[:, 0]]])), (m, m)).tocsr(); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1); w = np.zeros((m, 80)); w[same] = W; fix = np.zeros(m, bool); fix[same[p.edge]] = True
    for _ in range(14): u = A @ w / d[:, None]; w = np.where(fix[:, None] | (np.asarray(A.sum(1)) == 0), w, .5 * w + .5 * u)
    W = w[same]; rk = cKDTree(p.rc).query(p.fP[p.edge])[1]; W[p.edge] = rw[rk]; W = W[p.use]; eye = np.zeros((2 * p.nb, 80)); eye[:p.nb, J.index('Bip01 LEye')] = 1; eye[p.nb:, J.index('Bip01 REye')] = 1; return pack4(np.concatenate([W, eye]))


@lru_cache(None)
def body_w(sex):
    g = glb(f"{os.environ.get('CUERPOS', os.path.expanduser('~/Apps/llavise-tools/out/cuerpos/base'))}/{'espe' if sex else 'ortiz'}.glb")['cuerpo_debajo']; J = rigs()['f']['joints']; m = np.array([J.index(x) if x in J else 0 for x in g['joints']]); W = np.zeros((len(g['POSITION']), 80)); np.add.at(W, (np.arange(len(W))[:, None], m[g['JOINTS_0'].astype(int)]), g['WEIGHTS_0']); return W


def pack4(W):
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w = w / w.sum(1, keepdims=True) * 255; q = np.floor(w); r = (255 - q.sum(1)).astype(int); o = np.argsort(-(w - q), 1)
    for k in range(4): q[np.arange(len(q)), o[:, k]] += r > k
    j[q == 0] = 0; return j.astype(np.uint8), q.astype(np.uint8)


def features(I, z):
    """_rasgo of every point: thin, curvature, lips, wet rim. On the middle face; curvature is made anew for each person."""
    t = z['ft'][:, None]; M = I.mean - [0, 36.0158, 79.823]; P = M[z['fa']] * (1 - t) + M[z['fb']] * t; T = np.concatenate([z['fina_face'], z['fina_head']]); N = normals(P, T); same = z['same']; q = np.zeros((same.max() + 1, 3)); np.add.at(q, same, N); N = unit(q)[same]; sk = np.unique(T); tr = cKDTree(P[sk]); thick = np.full(len(P), 30.)
    for d in np.arange(1.2, 14, .7):
        p = P[sk] - N[sk] * d; e, j = tr.query(p); k = sk[j]; out = ((p - P[k]) * N[k]).sum(1) > 0; op = (N[k] * N[sk]).sum(1) < -.2; hit = out & op & (e < 4) & (thick[sk] > 29); thick[sk[hit]] = d
    ax, y, zc = np.abs(P[:, 0]), P[:, 1], P[:, 2]; ear = (ax > 70) & (zc < -20) & (y > -45); thin = np.clip(1.25 - thick / 9, 0, 1) * np.where(ear, 1, .55); lid = np.zeros(len(P)); c = np.array([[31.16, 0, 0], [-31.16, 0, 0]]); r = np.min([np.linalg.norm(P - e, axis=1) for e in c], 0); near = (zc > 4) & (r < 24); lid[near] = .35 * step(21, 17, r[near]); thin = np.maximum(thin, lid)
    from pintura import Cuadro
    C = Cuadro(2048); xy = np.clip((z['fuv'] * 2048).astype(int), 0, 2047); lips = nd_blur(C.lips, 3)[xy[:, 1], xy[:, 0]]; face = np.zeros(len(P), bool); face[np.unique(z['fina_face'])] = True; lips = np.where(face, lips, 0)
    wet = np.where(near & (zc > 8), step(17.3, 16.1, r), 0) + np.where(face & (np.abs(y + 70) < 9) & (ax < 25) & (lips > .5) & (N[:, 2] < .45), .8, 0); return smooth(z, thin, 3), np.clip(lips, 0, 1), np.clip(wet, 0, 1)


def nd_blur(x, r):
    from scipy import ndimage as nd
    return nd.gaussian_filter(x, r)


def smooth(z, v, n):
    import scipy.sparse as sp
    T = np.concatenate([z['fina_face'], z['fina_head']]); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); s = z['same']; m = s.max() + 1; A = sp.coo_matrix((np.ones(2 * len(E)), (np.r_[s[E[:, 0]], s[E[:, 1]]], np.r_[s[E[:, 1]], s[E[:, 0]]])), (m, m)).tocsr(); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1); shp = (m,) + v.shape[1:]; w = np.zeros(shp); w[s] = v
    for _ in range(n): w = .4 * w + .6 * (A @ w) / (d if v.ndim == 1 else d[:, None])
    return w[s]


def curvature(p):
    """How much the broad form bends, 1/mm: a ball of radius 2 has .5."""
    z = p.z; P, N = smooth(z, p.fP, 4), None; T = np.concatenate([p.parts['face'], p.parts['head']]); N = normals(P, T); s = z['same']; q = np.zeros((s.max() + 1, 3)); np.add.at(q, s, N); N = unit(q)[s]; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); d = P[E[:, 1]] - P[E[:, 0]]; k = np.linalg.norm(N[E[:, 1]] - N[E[:, 0]], axis=1) / np.maximum(np.linalg.norm(d, axis=1), .3); c, w = np.zeros(s.max() + 1), np.zeros(s.max() + 1)
    for i in (0, 1): np.add.at(c, s[E[:, i]], k); np.add.at(w, s[E[:, i]], 1)
    return smooth(z, (c / np.maximum(w, 1))[s], 3)


def save(quien, **k):
    m = {}
    for q, v in k.items(): v = np.ascontiguousarray(v); v.tofile(f'{OUT}/{quien}.{q}.bin'); m[q] = [str(v.dtype), list(v.shape)]
    return m


def common(I):
    z = np.load(TALLER + '/malla.npz'); m, nb, use = int(z['m']), int(z['nb']), z['use']; M = I.mean - [0, 36.0158, 79.823]; at = lambda V: V[z['fa']] * (1 - z['ft'])[:, None] + V[z['fb']] * z['ft'][:, None]; P = at(M); same = z['same']; T = np.concatenate([z['fina_' + k] for k in ('face', 'head', 'mouth', 'gums', 'teeth', 'caruncula')])
    def nrm(P): n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); q = np.zeros((same.max() + 1, 3)); [np.add.at(q, same[T[:, i]], n) for i in range(3)]; return unit(q)[same]
    N0 = nrm(P); D, DN = [], []; pu, pt, pf = pestana(I); PD = []; mid = np.array([[31.16, 0, 0], [-31.16, 0, 0]]); pq = pf(M, mid); pad = np.zeros((2 * nb, 3))
    for k in ALL: d = delta(I, k); q = at(d); q[z['ft'] > 0] = 0; D.append(np.concatenate([q[use], pad])); DN.append(np.concatenate([(nrm(P + q) - N0)[use], pad])); PD.append(pf(M + d, mid) - pq)
    D, DN, PD = np.array(D), np.array(DN), np.array(PD); st = np.abs(D).max() / 32767; ps = np.abs(PD).max() / 32767; thin, lips, wet = features(I, z); e = np.zeros(2 * nb); ras = np.stack([np.r_[thin[use], e], np.r_[lips[use], e], np.r_[wet[use], e]], 1); lods = [z[f'lod{i}'].astype(np.uint32) for i in range(5)]
    (jf, wf), (jm, wm) = weights(True), weights(False)
    q = dict(n=m + 2 * nb, m=m, nb=nb, names=ALL, first=len(FIRST), step=float(st), pstep=float(ps), files={**save('comun', uv=z['uv'].astype(F32), ras=ras.astype(F32), low=np.r_[(P[use][:, 1] < np.where(P[use][:, 2] < -95, -168, -178)).astype(np.uint8), np.zeros(2 * nb, np.uint8)], jf=jf, wf=wf, jm=jm, wm=wm, d=np.round(D / st).astype(np.int16), dn=np.round(np.clip(DN, -1, 1) * 127).astype(np.int8), puv=pu.astype(F32), pt=pt.astype(np.uint32), pd=np.round(PD / ps).astype(np.int16), **{f'lod{i}': x for i, x in enumerate(lods)})}); json.dump(q, open(OUT + '/comun.json', 'w')); print('common', q['n'], 'points,', len(ALL), 'moves, lashes', len(pu), len(pt))


def change(p, old, new, n=90):
    """Where today's hair, beard, hat find their skin again: some points of the old head and how far each has moved (m)."""
    k = np.unique(p.z['fina_face'][:, 0]); k = np.r_[k, np.unique(p.z['fina_head'][:, 0])]; k = k[old[k][:, 1] > -150]; q = old[k]; pick = [int(np.argmax(q[:, 1]))]; d = np.linalg.norm(q - q[pick[0]], axis=1)
    while len(pick) < n: i = int(np.argmax(d)); pick.append(i); d = np.minimum(d, np.linalg.norm(q - q[i], axis=1))
    k = k[pick]; return np.c_[old[k] / 1000 + p.o, (new[k] - old[k]) / 1000]


@lru_cache(None)
def neckline(sex):
    """The clothes of the street (b_f0 ... b_m15) are cut round the neck and breast that all heads of before had in common. -> that skin (points, triangles; metres), middle z, f(angle) = how much lower than the edge of ours it ends, and how much farther out"""
    c = ring(sex)[1]; z0 = c[:, 2].mean(); ym = c[:, 1].mean(); ang = lambda P: np.arctan2(P[:, 0], P[:, 2] - z0); V, F, k = [], [], 0
    for n in (('f5', 'f2', 'f7') if sex else ('m1', 'm5', 'm7', 'm10', 'm13')):
        h = Hoy(n); T = h.tri[h.skin[h.tri].all(1)]; P = h.raw; r = np.hypot(P[:, 0], P[:, 2] - z0); ok = (P[:, 1] < ym + .10) & (r < .118 - .4 * np.clip(P[:, 1] - ym, 0, .1)); T = T[ok[T].all(1)]; V.append(P); F.append(T + k); k += len(P)      # not the hair that hung there
    V, F = np.concatenate(V), np.concatenate(F); v = np.unique(F); A, Y = ang(V[v]), V[v, 1]; b = np.radians(np.arange(-180, 180, 7.5)); S = np.hypot(V[v, 0], V[v, 2] - z0); near = [np.flatnonzero(np.abs(np.angle(np.exp(1j * (A - x)))) < .14) for x in b]; low = np.array([k[np.argmin(Y[k])] for k in near]); e = ang(c); i = np.argsort(e); its = lambda x: np.interp(b, e[i], x[i], period=2 * np.pi); gap, out = np.maximum(its(c[:, 1]) - Y[low], 0), np.maximum(S[low] - its(np.hypot(c[:, 0], c[:, 2] - z0)), 0)
    for _ in range(3): gap, out = ((np.roll(x, 1) + 2 * x + np.roll(x, -1)) / 4 for x in (gap, out))
    return V, F, z0, lambda a: np.interp(a, b, gap, period=2 * np.pi), lambda a: np.interp(a, b, out, period=2 * np.pi)


def rays(P, C, G=(90, 180)):
    """Which way points lie from the middle of the breast (cells of two degrees), and how far."""
    d = P - C; r = np.linalg.norm(d, axis=1); u = d / r[:, None]; return np.clip((np.arccos(np.clip(u[:, 1], -1, 1)) / np.pi * G[0]).astype(int), 0, G[0] - 1), ((np.arctan2(u[:, 0], u[:, 2]) / (2 * np.pi) + .5) * G[1]).astype(int) % G[1], r


@lru_cache(None)
def collars(sex):
    """How far out from the middle of the breast skin may lie, each way, to be under the clothes of whoever of the street wears it: any head goes on any body (<workshop>/telas: points and triangles of b_f0 ... b_m15). -> middle, metres per cell"""
    from scipy.ndimage import gaussian_filter, minimum_filter
    c = ring(sex)[1]; C = np.array([0, c[:, 1].mean() - .045, c[:, 2].mean()]); V, F = neckline(sex)[:2]; s = [(i / 12, j / 12) for i in range(13) for j in range(13 - i)]
    def reach(P, T): q = P[T]; q = q[(np.abs(q.mean(1) - C) < [.17, .14, .17]).all(1)]; t, a, r = rays(np.concatenate([q[:, 0] * (1 - x - y) + q[:, 1] * x + q[:, 2] * y for x, y in s]), C); o = np.full((90, 180), 9.); np.minimum.at(o, (t, a), r); return o
    k = 'f' if sex else 'm'; at = lambda i, n, t: np.fromfile(f'{TALLER}/telas/b_{k}{i}/{n}.bin', t).reshape(-1, 3); L = [reach(at(i, q + '_pos', F32).astype(float), at(i, q + '_idx', np.uint32).astype(int)) for i in range(14 if sex else 16) for q in ('body', 'hi')]
    o = minimum_filter(np.min(L, 0), 3, mode=('nearest', 'wrap')) - .0015; old = reach(V, F); o = np.where(old < 1, np.maximum(o, old - .005), o); on = o < 1; w = gaussian_filter(on * 1., 1, mode=('nearest', 'wrap')); return C, np.where(on, gaussian_filter(np.where(on, o, 0), 1, mode=('nearest', 'wrap')) / np.maximum(w, 1e-3), 9.)


def dressed(p):
    """The neck of a street head laid on that skin, down to where it ended: into the collar, or to the edge of a wide neckline. A smooth sheet held under the jaw and at the edge, that follows the old skin in front and at the sides (behind there was hair). Nothing of it may stand out of a collar. js/rostro.js leaves such a neck alone (`escote`)."""
    from scipy.sparse import coo_matrix, diags; from scipy.sparse.linalg import splu
    V, F, z0, gap, out = neckline(p.fem); c = ring(p.fem)[1]; ym = c[:, 1].mean(); same = np.unique(np.round(p.fP * 50).astype(int), axis=0, return_inverse=True)[1].ravel(); T = same[np.concatenate([p.parts['face'], p.parts['head']])]; first = np.zeros(same.max() + 1, int); first[same[::-1]] = np.arange(len(same))[::-1]; P = p.fP[first] / 1000 + p.o; used = np.zeros(len(P), bool); used[T] = True; high = .058 + p.fem * .036 * step(1.5, 2.1, np.abs(np.arctan2(P[:, 0], P[:, 2] - z0))); k = np.flatnonzero(used & (P[:, 1] < ym + high + .017)); high = high[k]; now = np.full(len(P), -1); now[k] = np.arange(len(k)); q = P[k].copy(); far = dist(q, c); a = np.arctan2(q[:, 0], q[:, 2] - z0); g = step(.05, 0, far) * step(2.2, 1.6, np.abs(a)); q[:, 1] -= gap(a) * g; q[:, [0, 2]] += (q[:, [0, 2]] - [0, z0]) * (out(a) * g / np.hypot(q[:, 0], q[:, 2] - z0))[:, None]      # behind, clothes stand high
    n, f, w = nearest(V, F, q); fn = unit(np.cross(V[F[f, 1]] - V[F[f, 0]], V[F[f, 2]] - V[F[f, 0]])); d = n - q; l = np.linalg.norm(d, axis=1); ok = (l < .012) & ((l < 4e-4) | (np.abs((d * fn).sum(1)) > .85 * l)) & (np.abs(a) < 1.9) & (q[:, 1] < ym + .045); rim = far < 5e-4; top = q[:, 1] > ym + high
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = now[E]; E = E[(E >= 0).all(1)]; E = np.unique(np.r_[E, E[:, ::-1]], axis=0); N = len(k); A = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (N, N)).tocsr(); L = diags(np.asarray(A.sum(1)).ravel()) @ diags(1 / np.asarray(A.sum(1)).ravel()) - diags(1 / np.asarray(A.sum(1)).ravel()) @ A
    W = np.where(top, 1e3, np.where(rim, 8., np.where(ok, .25, 1e-4))); t = q + np.where((ok & ~top)[:, None], d - fn * .0012, 0); C, far = collars(p.fem); back = (.004 if p.fem else .008) * step(1.6, 2.2, np.abs(a)) * step(ym + .03, ym + .01, q[:, 1]); K = 12 * (L.T @ L)
    for i in range(12):
        q = splu((K + diags(W)).tocsc()).solve(W[:, None] * t); y, x, l = rays(q, C); over = (l > far[y, x] - back) & ~top
        if not over.any(): break
        t[over] = C + (q[over] - C) * ((far[y, x][over] - .0004 - back[over]) / l[over])[:, None]; W[over] = np.maximum(W[over] * 3, 2.)
    P[k] = q; p.fP[np.isin(same, k)] = ((P - p.o) * 1000)[same[np.isin(same, k)]]
    m = np.flatnonzero(np.isin(same, k)); N = np.zeros((len(P), 3)); G = P[T]; n = np.cross(G[:, 1] - G[:, 0], G[:, 2] - G[:, 0]); [np.add.at(N, T[:, i], n) for i in range(3)]; p.fN[m] = unit(N)[same[m]]; p.P[:p.m] = p.fP[p.use]; p.N[:p.m] = p.fN[p.use]; return ok.sum(), N.shape


def before(I, name):
    """The head of before, laid on the common mesh: a minute or two, so it is kept (<workshop>/id/viejo_<name>.npy; delete it if that head changes)."""
    f = f'{TALLER}/id/viejo_{name}.npy'
    if os.path.exists(f): return np.load(f)
    from ajusta import fit, place; from amolda import bend; hoy = Hoy(GENTE[name]['hoy'] or name); X = bend(I, bend(I, place(I, fit(I, hoy, 1.5, say=False)), hoy, soft=60, reach=14., most=9.), hoy, soft=22, reach=14., most=14.); os.makedirs(TALLER + '/id', exist_ok=True); np.save(f, X); return X


def person(I, name):
    p = Persona(name, I); z = p.z; X = before(I, GENTE[name]['barba_de'] or name); calle = name[1:].isdigit() or GENTE[name]['cuello'] == 'calle'; calle and dressed(p); t = z['ft'][:, None]; old = X[z['fa']] * (1 - t) + X[z['fb']] * t; pu, pt, pf = pestana(I); o = p.o; P = p.P / 1000 + o; Q = pf(p.V, np.array([c for c, k in p.ojos])) / 1000 + o; QN = normals(Q, pt); cur = np.r_[np.clip(curvature(p)[p.use] * 2, 0, 1), np.full(2 * p.nb, .13)]
    col = lin(np.asarray(Image.open(f'{TALLER}/piel/{name}/c.png')) / 255.); ck = [(int(u * 2048), int(v * 2048)) for u, v in ((.255, .335), (.465, .335), (.36, .20))]; mean = np.mean([col[v - 20:v + 20, u - 20:u + 20].mean((0, 1)) for u, v in ck], 0)
    g = GENTE[name]; j = dict(escote=calle, peluca=name[1:].isdigit() or g['peluca'], pieza=g['piel'].get('pelo') is None or g['solo_pintado'], fem=bool(p.fem), files=save(name, p=P.astype(F32), n=p.N.astype(F32), q=Q.astype(F32), qn=QN.astype(F32), cur=cur.astype(F32)), eyes=[(c / 1000 + o).tolist() for c, k in p.ojos], ball=[k for c, k in p.ojos], s=p.s, cierre=p.cierre.tolist(), iris=list(g['piel']['iris']), edad=g.get('edad', .3), pest=list(g.get('pest', (1., 0., 1.) if p.fem else (.72, .55, .62))), vello=g['vello'], barba=[*g['piel']['barba']['color'], g['piel']['barba']['k']] if g['piel'].get('barba') else None, skin=mean.tolist(), cambio=np.round(change(p, old, p.fP), 5).tolist(), mouth=((p.V[I.lm[62]] + p.V[I.lm[66]]) / 2000 + o).tolist(), lobes=[(p.fP[int(np.argmin(np.linalg.norm(p.fP[:, :] - q, axis=1)))] / 1000 + o).tolist() for q in lobes(p)]); json.dump(j, open(f'{OUT}/{name}.json', 'w')); print(name, 'dumped; skin', np.round(mean, 3), 'closes', np.round(p.cierre, 2))


def lobes(p):
    """Lowest hanging point of each ear, for earrings."""
    f = p.z['fina_face']; k = np.unique(f); M = p.I.mean - [0, 36.0158, 79.823]; m = M[p.z['fa']]; o = []
    for s in (1, -1): q = k[(m[k][:, 0] * s > 72) & (m[k][:, 1] > -45) & (m[k][:, 1] < -24)]; o.append(p.fP[q[np.argmax(p.fP[q] @ [s * .5, -1, .1])]])
    return o


if __name__ == '__main__':
    I = Ict()
    for n in sys.argv[1].split(','): common(I) if n == 'comun' else person(I, n)
