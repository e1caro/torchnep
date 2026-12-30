# python ata.py lagarto        binds a made model to the bones of js/chars.js: sale/m_NAME_PART.glb + fotos/NAME_PART.json + fotos/NAME_malla.json  ->  hecho/NAME.glb and hecho/NAME_fono.glb (one picture for all its parts), without skin: JOINTS_0/WEIGHTS_0 and the names of the bones in the extras of the mesh
# Each corner takes the bones of the nearest places of our own figure in the same pose, softly; then it goes back to the pose in which the bones were born.
import sys, json, struct, io, os, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
HERE = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; P = lambda *a: os.path.join(HERE, *a)
# parts: which part gives which piece of the figure, keep where f > 0 (points in the pose of the photographs). smooth: turns of smoothing of the weights. rigid: photographed as it was born (POSE=0) and hanging from one bone. born: photographed as it was born, with bones as the rest
# surface: how much of its metal stays, the least roughness, and that of light cloth
# press: what stands up over a height in a box is pushed down (the end of the tassel stayed on the shoulder)
# mirror: the other hand or foot is the same one turned over. legs: under this height the figure is cut in two at x = 0 and each half closed (trousers that came out as one). ban: bones that a part must not take (a cuff does not follow the hand). drop: loose bits that go
X, Y, Z = lambda v: v[:, 0], lambda v: v[:, 1], lambda v: v[:, 2]
def along(v, bone, past):
    """How far past a joint of the arm (metres, towards the fingers); far from the arms, very much before it."""
    B = {n: mat0[i][:3, 3] for i, n in enumerate(M['bones'])}; o = np.full(len(v), -9.0)
    for s in 'LR': a, h = B['fore' + s], B[bone + s]; d = (h - a) / np.linalg.norm(h - a); k = (v[:, 0] * h[0] > 0) & (np.abs(v[:, 0]) > 0.8 * abs(a[0])) & (np.linalg.norm(v - h, axis=1) < 0.3); o[k] = ((v - h) @ d)[k] - past
    return o
HANDS = ['hand', 'fa', 'ga', 'fb', 'gb', 'th']; both = lambda L: [b + s for b in L for s in 'LR']
def plate(v, n):
    """Less than 0 where pechera.py has put a whole surface in place of the made one."""
    q = json.load(open(P('fotos', n + '.json'))); return np.maximum.reduce([np.abs(v[:, 0]) - np.interp(v[:, 1], *q['edge']), q['from'][0] - Y(v), Y(v) - q['from'][1], 0.02 - Z(v)])
round_ = lambda v: np.hypot(v[:, 0], v[:, 2]); CREST = lambda v: np.minimum(Y(v) - 1.815, -0.2 - Z(v))
# moves: bones of what stays ours that stand elsewhere in the made one (the embers of the King lie deeper in his eyes)
# eyes: the made face has its eyes in one skin with the rest. line: the edge of the lids of the eye at x > 0 (millimetres, seen from in front). Outside it the skin is set down on our own eyeball and the upper lid takes the bone of the lid; inside it goes behind the ball. back: how far our eyes move to meet those of the made face (js/criaturas.js moves the bones, 'moves' in the extras)
# twin: in a box (x0, x1, y0, y1, z from) the skin is that of the other side of the face, turned over.
CASES = {
  'cabeza': {'parts': {'entero': lambda v: Y(v) * 0 + 1}, 'smooth': 10, 'moves': {'ascuas': [0, 0, -0.022]}},
  'susona': {'parts': {'entero': lambda v: 0.5012 - Y(v)}, 'smooth': 4, 'moves': {'ascuas': [0, 0.004, -0.0235]}},
  'cuelebre': {'parts': {'entero': lambda v: Y(v) * 0 + 1}, 'smooth': 10},
  'mateo': {'parts': {'cabeza': lambda v: np.maximum(np.minimum(Y(v) - 1.393, 0.113 - round_(v)), np.minimum(Y(v) - 1.43, Z(v) - 0.07)), 'cuerpo': lambda v: np.maximum(1.4 - Y(v), np.minimum.reduce([round_(v) - 0.107, 1.47 - Y(v), np.maximum(1.428 - Y(v), 0.05 - Z(v))])), 'rollo': lambda v: Y(v) * 0 + 1}, 'smooth': 6, 'rigid': {'rollo': 'chest'}, 'twin': {'cabeza': [(-0.050, -0.027, 1.463, 1.488, 0.08)]},
    'eyes': {'cabeza': {'line': [(20.4, 1562.3), (21.5, 1565.0), (24, 1566.8), (28, 1568.9), (30.5, 1570.4), (32, 1571.2), (35, 1571.7), (38, 1571.2), (41, 1569.8), (43.5, 1568), (44.6, 1566.6), (43.2, 1565.2), (41, 1564.0), (37, 1562.2), (33, 1561.2), (29, 1560.6), (25, 1560.4), (22, 1560.6)], 'corners': (0, 10), 'ball': 0.0132, 'back': -0.0055, 'rest': 0.1}}},
  'lagarto': {'parts': {'cabeza': lambda v: np.maximum(Y(v) - 1.667, Z(v) - 0.15), 'entero': lambda v: np.minimum.reduce([1.672 - Y(v), np.maximum(0.156 - Z(v), 1.5 - Y(v)), 1.642 + np.clip((0.06 - Z(v)) / 0.09, 0, 1) * 0.03 - Y(v), np.maximum(0.095 - Z(v), 1.615 - Y(v)), -along(v, 'hand', 0.0), np.maximum(Y(v) - 0.138, -0.2 - Z(v))]), 'cuello': None, 'mano': lambda v: Y(v) * 0 + 1, 'pie': lambda v: Y(v) * 0 + 1},
    'born': {'mano', 'pie'}, 'mirror': {'mano', 'pie'}, 'legs': {'entero': 0.86}, 'ban': {'entero': both(HANDS + ['foot'])}, 'drop': {'entero': lambda c, n: (c[1] > 1.55) & (c[2] < -0.1)}, 'smooth': 10, 'joya': 'entero', 'small': ('mano', 'pie', 'cuello'), 'press': {'entero': [(0.055, 0.16, 1.585, -0.2, -0.045, 0.05)]},
    'surface': {'cabeza': (0, 0.42, 0.8), 'entero': (1, 0.45, 0.82), 'mano': (1, 0.05, 0.05), 'pie': (0, 0.25, 0.3)}},
  # the neck ends in a gilt collar: there head and body meet, and the crest farther down. Shield and palm are ours, rounder and painted, each hanging from its bone
  'giganta': {'parts': {'cabeza': lambda v: np.maximum.reduce([Y(v) - 1.958, np.minimum(Y(v) - 1.915, 0.052 - round_(v)), CREST(v)]), 'entero': lambda v: np.minimum.reduce([1.974 - Y(v), np.maximum(round_(v) - 0.056, 1.956 - Y(v)), 0.004 - CREST(v), plate(v, 'giganta_pecho')]), 'pecho': lambda v: Y(v) * 0 + 1, 'forro': lambda v: Y(v) * 0 + 1, 'escudo': lambda v: Y(v) * 0 + 1, 'palma': lambda v: Y(v) * 0 + 1}, 'rigid': {'escudo': 'foreL', 'palma': 'handR'}, 'smooth': 10, 'small': ('palma',), 'covers': ('cal',)},
}
def glb(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[20 + n + 8:]; T = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = C[a['type']]; return np.frombuffer(B, T[a['componentType']], a['count'] * k, o).reshape(-1, k)
    p = J['meshes'][0]['primitives'][0]; A = p['attributes']; m = J['materials'][p['material']]; pb = m['pbrMetallicRoughness']
    def pic(t): s = J['textures'][t['index']]; s = s.get('extensions', {}).get('EXT_texture_webp', {}).get('source', s.get('source')); v = J['bufferViews'][J['images'][s]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')
    return acc(A['POSITION']).astype(np.float64), acc(A['NORMAL']).astype(np.float64), acc(A['TEXCOORD_0']).astype(np.float64), acc(p['indices']).reshape(-1, 3).astype(np.int64), {'color': pic(pb['baseColorTexture']), 'orm': pic(pb['metallicRoughnessTexture']), 'normal': pic(m['normalTexture'])}
def clip(V, N, U, F, f):
    """Keeps what has f > 0, and cuts the triangles that cross."""
    d = f(V); A = np.hstack([V, N, U]); out, new, have = [], [], {}; n0 = len(V); s = (d[F] > 0).sum(1); out.append(F[s == 3])
    def mid(i, j):
        k = (min(i, j), max(i, j))
        if k not in have: t = d[i] / (d[i] - d[j]); have[k] = n0 + len(new); new.append(A[i] * (1 - t) + A[j] * t)
        return have[k]
    ex = []
    for t in F[(s == 1) | (s == 2)]:
        i = [k for k in range(3) if (d[t[k]] > 0) != (d[t[(k + 1) % 3]] > 0) and (d[t[k]] > 0) != (d[t[(k + 2) % 3]] > 0)][0]; a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; ab, ac = mid(a, b), mid(a, c)
        ex += [[a, ab, ac]] if d[a] > 0 else [[ab, b, c], [ab, c, ac]]
    if ex: out.append(np.array(ex)); A = np.vstack([A, np.array(new)])
    F = np.vstack(out); used, inv = np.unique(F, return_inverse=True); A = A[used]; return A[:, :3], A[:, 3:6] / (np.linalg.norm(A[:, 3:6], axis=1, keepdims=True) + 1e-12), A[:, 6:], inv.reshape(-1, 3)
class Eyes:
    """See 'eyes' over CASES."""
    def __init__(o, q):
        o.q = q; o.L = np.array(q['line'], float) / 1000; o.move = {}
        for s, k in ((1, 'L'), (-1, 'R')): b = mat0[M['bones'].index('lid' + k)][:3, 3]; o.move[k] = b + [0, 0, q['back']]
        a = q['rest']; Rx = np.eye(4); Rx[1:3, 1:3] = [[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]
        for k in 'LR': i = M['bones'].index('lid' + k); T1, T0_ = np.eye(4), np.eye(4); T1[:3, 3] = o.move[k]; T0_[:3, 3] = -mat0[i][:3, 3]; mat[i] = T1 @ Rx @ T0_
    def away(o, v):
        """Metres outside the line, less than 0 inside."""
        p = np.c_[np.abs(v[:, 0]), v[:, 1]]; near = (np.abs(p - o.L.mean(0)) < 0.03).all(1) & (v[:, 2] > 0.085); d = np.full(len(v), 0.05); p = p[near]; A, B = o.L, np.roll(o.L, -1, 0); e = B - A; w = p[:, None] - A; t = np.clip((w * e).sum(2) / (e * e).sum(1), 0, 1); m = np.linalg.norm(w - t[..., None] * e, axis=2).min(1)
        ins = (((A[:, 1] > p[:, 1:2]) != (B[:, 1] > p[:, 1:2])) & (p[:, :1] < e[:, 0] * (p[:, 1:2] - A[:, 1]) / np.where(e[:, 1] == 0, 1e-12, e[:, 1]) + A[:, 0])).sum(1) % 2 == 1; d[near] = np.where(ins, -m, m); return d
    def part(o, V, N, U, F):
        a, b = clip(V, N, U, F, o.away), clip(V, N, U, F, lambda v: -o.away(v)); n = len(a[0]); V, N, U, F = np.vstack([a[0], b[0]]), np.vstack([a[1], b[1]]), np.vstack([a[2], b[2]]), np.vstack([a[3], b[3] + n]); d = o.away(V); o.inner = (np.arange(len(V)) >= n) & (d < -1e-6); R = o.q['ball']; sm = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1)); o.lid = np.zeros(len(V)); o.side = np.where(V[:, 0] > 0, 0, 1)
        for k, s in (('L', 1), ('R', -1)):
            c = o.move[k]; m = (V[:, 0] * s > 0) & (d < 0.012); q = V - c; r = np.linalg.norm(q, axis=1); i = m & ~o.inner & (r < R + 0.0008); print('   eye', k, 'lifted', int(i.sum()), 'by up to %.1f mm' % (1000 * (R + 0.0008 - r[i]).max() if i.any() else 0)); V[i] = c + q[i] * ((R + 0.0008) / r[i])[:, None]
            i = m & o.inner; ro = np.hypot(q[i, 0], q[i, 1]); back = c[2] + np.sqrt(np.clip(R ** 2 - ro ** 2, 0, None)) - 0.0016; z = V[i, 2] - 0.0003; V[i, 2] = np.minimum(z, back + (z - back) * sm(0.0098, 0.0118, ro))
            A, B = o.L[o.q['corners'][0]], o.L[o.q['corners'][1]]; e = (B - A) / np.linalg.norm(B - A); p = np.c_[V[:, 0] * s, V[:, 1]] - A; h = p @ np.array([-e[1], e[0]]); o.lid[m] = (sm(0.0, 0.003, h) * (1 - sm(0.0028, 0.0105, np.clip(d, 0, None))))[m]
        o.lid[o.inner] = 0; tn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); _, same = np.unique(np.round(V * 2e5).astype(np.int64), axis=0, return_inverse=True); same = same.ravel(); vn = np.zeros((same.max() + 1, 3)); [np.add.at(vn, same[F[:, k]], tn) for k in range(3)]; vn = vn[same]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12; near = d < 0.004; N[near] = vn[near]; return V, N, U, F
    def bones(o, W, near):
        """The upper lid goes with its own bone, the rest of the skin round the eye with the head."""
        ids = [M['bones'].index(b) for b in ('lidL', 'lidR', 'eyeL', 'eyeR')]; h = M['bones'].index('head'); W[:, h] += W[:, ids].sum(1); W[:, ids] = 0; W[near, :] = 0; W[near, h] = 1; i = np.where(o.lid > 0)[0]; W[i] *= (1 - o.lid[i])[:, None]; W[i, np.array(ids)[o.side[i]]] += o.lid[i]; return W
M = json.load(open(P('fotos', name + '_malla.json'))); mP, mJ, mW, mF = np.array(M['P']).reshape(-1, 3), np.array(M['J']).reshape(-1, 4), np.array(M['W']).reshape(-1, 4), np.array(M['I']).reshape(-1, 3); nb = len(M['bones'])
D = np.zeros((len(mP), nb)); [np.add.at(D, (np.arange(len(mP)), np.clip(mJ[:, k], 0, None)), mW[:, k]) for k in range(4)]; D /= D.sum(1, keepdims=True) + 1e-12
tri = mP[mF]; cr = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = np.linalg.norm(cr, axis=1) / 2; rng = np.random.default_rng(1); many = rng.poisson(area / 0.003 ** 2) + 1; many[area < 1e-9] = 0; ti = np.repeat(np.arange(len(mF)), many); r = rng.random((len(ti), 2)); q = np.sqrt(r[:, 0]); bar = np.stack([1 - q, q * (1 - r[:, 1]), q * r[:, 1]], 1)
sP, sN, sD = np.einsum('nk,nkc->nc', bar, tri[ti]), cr[ti] / (2 * area[ti, None]), np.einsum('nk,nkb->nb', bar, D[mF[ti]]); T = cKDTree(sP); print(len(sP), 'places on ours')
mat0 = np.array([np.array(m).reshape(4, 4).T for m in M['M']]); mat = np.array([np.array(m).reshape(4, 4).T for m in M['M']]) @ np.array([np.linalg.inv(np.array(m).reshape(4, 4).T) if m else np.eye(4) for m in M['M0']])
S_ = np.einsum('nb,bij->nij', D, mat); I_ = np.linalg.inv(S_); mP0 = np.einsum('nij,nj->ni', I_[:, :3, :3], mP) + I_[:, :3, 3]; t0 = mP0[mF]; c0 = np.cross(t0[:, 1] - t0[:, 0], t0[:, 2] - t0[:, 0]); sP0, sN0 = np.einsum('nk,nkc->nc', bar, t0[ti]), c0[ti] / (np.linalg.norm(c0[ti], axis=1, keepdims=True) + 1e-12); T0 = cKDTree(sP0)
case, parts = CASES[name], []; moves = dict(case.get('moves', {}))
def pieces(V, F):
    from scipy.sparse.csgraph import connected_components as cc
    _, same = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); g = same.ravel()[F]; n = g.max() + 1; return cc(coo_matrix((np.ones(len(g) * 2), (np.r_[g[:, 0], g[:, 1]], np.r_[g[:, 1], g[:, 2]])), (n, n)), directed=False)[1][same.ravel()]
def halve(V, N, U, F, y0, e=0.0012):
    """Two legs that came out joined: cut at x = 0 under y0, and each side closed with a flat piece."""
    out = []; at = 0
    for s in (1, -1):
        v, n, u, f = clip(V, N, U, F, (lambda v: np.maximum(v[:, 0] - e, v[:, 1] - y0)) if s > 0 else (lambda v: np.minimum(-v[:, 0] - e, y0 - v[:, 1]))); _, w = np.unique(np.round(v * 2e5).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); g = w[f]; E = np.vstack([g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]]); Ev = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); key = {(a, b) for a, b in E}; one = {}
        for (a, b), (i, j) in zip(E, Ev):
            if (b, a) not in key and a != b and abs(v[i, 0] - s * e) < 1e-6 and abs(v[j, 0] - s * e) < 1e-6 and v[i, 1] < y0 - 1e-7 and v[j, 1] < y0 + 1e-7: one.setdefault(a, (b, i, j))
        cap = []; k = 0
        while one:
            a0 = a = next(iter(one)); loop = []
            while a in one: b, i, j = one.pop(a); loop.append(i); a = b
            if len(loop) < 3: continue
            c = len(v) + len(cap) * 0; p = v[loop]; m = len(loop); base = len(v); v = np.vstack([v, p, p.mean(0)]); n = np.vstack([n, np.tile([-s, 0, 0], (m + 1, 1))]); u = np.vstack([u, np.tile(u[loop[0]], (m + 1, 1))]); cap += [[base + (q + 1) % m, base + q, base + m] for q in range(m)]; k += 1
        if cap: f = np.vstack([f, np.array(cap)])
        out.append((v, n, u, f + at)); at += len(v); print('   half', s, k, 'holes closed')
    return tuple(np.vstack([o[i] for o in out]) for i in range(4))
def sleeve_of_hide(src, y0=1.60, y1=1.765, rows=14, cols=48):
    """A ring of the neck's own hide from inside the collar up into the jaw: the pictures never saw the throat, and head and body are two models that do not meet there. Its picture is made of the sides of the neck, turned over again and again round the ring."""
    import cv2, pule; box = json.load(open(P('fotos', f'{src}.json'))); V, N, U, F, pics = glb(P('sale', f'm_{src}.glb')); V = V * box['size'] + np.array(box['centre']); im = np.array(Image.open(P('sale', f'p_{src}.png')).convert('RGB')); x, y, T_, B_ = pule.texels(V, U, F, len(im)); Q = np.einsum('nk,nkc->nc', B_, V[F[T_]]); n = np.einsum('nk,nkc->nc', B_, N[F[T_]]); rr = np.hypot(Q[:, 0], Q[:, 2]); a = np.degrees(np.arctan2(Q[:, 0], Q[:, 2])); ok = (rr < 0.085) & (rr > 0.05) & (Q[:, 1] > 1.667) & (Q[:, 1] < 1.77) & (n[:, 0] * Q[:, 0] + n[:, 2] * Q[:, 2] > 0.02) & (np.abs(a) > 66) & (np.abs(a) < 160); T3 = cKDTree(np.c_[np.radians(a[ok]) * 0.063, Q[ok, 1]]); src_ = im[y[ok], x[ok]].astype(np.float32)
    H, W_ = 256, 768; A, Y_ = np.meshgrid((np.arange(W_) + 0.5) / W_ * 360 - 180, y1 - (np.arange(H) + 0.5) / H * (y1 - y0)); fold = lambda v, lo, hi: lo + np.abs((v - lo) % (2 * (hi - lo)) - 0) * ((v - lo) % (2 * (hi - lo)) < hi - lo) + (2 * (hi - lo) - (v - lo) % (2 * (hi - lo))) * ((v - lo) % (2 * (hi - lo)) >= hi - lo); a2 = np.sign(A + 1e-6) * fold(np.abs(A), 72, 152); y2 = fold(Y_, 1.670, 1.755); d_, j = T3.query(np.c_[np.radians(a2.ravel()) * 0.063, y2.ravel()], k=3, workers=-1); c = src_[j].mean(1).reshape(H, W_, 3); L = cv2.GaussianBlur(c.mean(2), (0, 0), 1.2); gx, gy = cv2.Sobel(L, cv2.CV_32F, 1, 0) / 90, cv2.Sobel(L, cv2.CV_32F, 0, 1) / 90; nn = np.dstack([-gx, gy, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    t, k = np.linspace(0, 1, rows), np.linspace(0, 1, cols + 1); s_ = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1)); Yv, Kv = np.meshgrid(y0 + (y1 - y0) * t, k, indexing='ij'); an = Kv * 2 * np.pi - np.pi; fr = np.clip(np.cos(an), 0, 1) ** 1.5; R_ = 0.0555 + 0.006 * np.abs(np.sin(an)) + fr * (0.008 + 0.030 * s_(1.648, 1.70, Yv)) - 0.012 * s_(1.72, 1.765, Yv); V = np.stack([R_ * np.sin(an), Yv, R_ * np.cos(an)], 2).reshape(-1, 3); U = np.stack([Kv, 1 - (Yv - y0) / (y1 - y0)], 2).reshape(-1, 2); i = np.arange(rows - 1)[:, None] * (cols + 1) + np.arange(cols); i = i.ravel(); F = np.vstack([np.c_[i, i + 1, i + cols + 2], np.c_[i, i + cols + 2, i + cols + 1]])
    tn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, q], tn) for q in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True); N = N if (N[:, 0] * V[:, 0] + N[:, 2] * V[:, 2]).mean() > 0 else -N; e = tn[0] @ N[F[0, 0]]; F = F if e > 0 else F[:, ::-1]; Image.fromarray(c.clip(0, 255).astype(np.uint8)).save(P('sale', 'piel_' + src.split('_')[0] + '.png')); return V, N, U, F, {'color': Image.fromarray(c.clip(0, 255).astype(np.uint8)), 'orm': Image.new('RGB', (W_, H), (255, 140, 0)), 'normal': Image.fromarray(((nn * 0.5 + 0.5) * 255).astype(np.uint8))}
for part, f in case['parts'].items():
    if part != 'cuello' and not os.path.exists(P('sale', f'm_{name}_{part}.glb')): print(part, 'is not made yet'); continue
    if part == 'cuello': V, N, U, F, pics = sleeve_of_hide(name + '_cabeza'); f = lambda v: Y(v) * 0 + 1
    else: box = json.load(open(P('fotos', f'{name}_{part}.json'))); V, N, U, F, pics = glb(P('sale', f'm_{name}_{part}.glb')); V = V * box['size'] + np.array(box['centre'])
    if os.path.exists(P('sale', f'p_{name}_{part}.png')): pics['color'] = Image.open(P('sale', f'p_{name}_{part}.png')).convert('RGB')      # with the fine drawing of the photographs: pule.py
    for k_, a_ in (('o', 'orm'), ('n', 'normal')):
        if os.path.exists(P('sale', f'{k_}_{name}_{part}.png')): pics[a_] = Image.open(P('sale', f'{k_}_{name}_{part}.png')).convert('RGB')      # painted from its shape: materia.py
    if part in case.get('surface', {}):
        q, r0, r1 = case['surface'][part]; o_ = np.array(pics['orm'].convert('RGB')).astype(np.float32); c_ = np.array(pics['color'].resize(pics['orm'].size)).astype(np.float32); light = np.clip((c_.min(2) - 105) / 40, 0, 1); r_ = np.maximum(o_[..., 1], r0 * 255); o_[..., 1] = r_ * (1 - light) + np.maximum(r_, r1 * 255) * light; gold = (c_[..., 0] > 1.35 * c_[..., 2]) & (light < 0.5); o_[..., 2] *= q * np.where(gold, 1, 0); pics['orm'] = Image.fromarray(o_.astype(np.uint8))
    for x0, x1, y0, y1, z0 in case.get('twin', {}).get(part, ()):
        box_ = lambda v: np.minimum.reduce([v[:, 0] - x0, x1 - v[:, 0], v[:, 1] - y0, y1 - v[:, 1], v[:, 2] - z0]); a_ = clip(V, N, U, F, lambda v: -box_(v)); b_ = clip(V * [-1, 1, 1], N * [-1, 1, 1], U, F[:, ::-1], box_); V, N, U, F = np.vstack([a_[0], b_[0]]), np.vstack([a_[1], b_[1]]), np.vstack([a_[2], b_[2]]), np.vstack([a_[3], b_[3] + len(a_[0])]); print('   twin:', len(b_[3]), 'triangles from the other side')
    V, N, U, F = clip(V, N, U, F, f); born = part in case.get('born', ()); flip = False
    if part in case.get('drop', {}):
        c = pieces(V, F); gone = np.zeros(c.max() + 1, bool)
        for k in range(c.max() + 1): q = V[c == k]; gone[k] = bool(case['drop'][part](q.mean(0), len(q)))
        F = F[~gone[c[F[:, 0]]]]; print('   loose bits taken away:', int(gone.sum()))
    if part in case.get('legs', {}):
        tail = sD[T.query(V, k=1, workers=-1)[1]][:, [i for i, b in enumerate(M['bones']) if b.startswith(case.get('tail', 'tail'))]].sum(1) > 0.5; tail = tail[F].any(1); h = halve(V, N, U, F[~tail], case['legs'][part]); V, N, U, F = np.vstack([h[0], V]), np.vstack([h[1], N]), np.vstack([h[2], U]), np.vstack([h[3], F[tail] + len(h[0])])
    for x0, x1, y0, z0, z1, k in case.get('press', {}).get(part, ()): b = (V[:, 0] > x0) & (V[:, 0] < x1) & (V[:, 1] > y0) & (V[:, 2] > z0) & (V[:, 2] < z1); V[b, 1] = y0 + (V[b, 1] - y0) * k; print('   pressed down', int(b.sum()))
    if os.path.exists(P('sale', f'l_{name}_{part}.png')):
        # lumps pressed into the cloth: the height of what lies round them, made smooth
        from scipy.interpolate import RBFInterpolator; l_ = np.array(Image.open(P('sale', f'l_{name}_{part}.png'))); S_ = len(l_); q = (np.clip(U, 0, 1) * (S_ - 1)).round().astype(int); lump = l_[q[:, 1], q[:, 0]] > 0; _, sm = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); sm = sm.ravel(); any_ = np.zeros(sm.max() + 1, bool); any_[sm[lump]] = True; lump = any_[sm] & (V[:, 2] > 0.0) & (V[:, 1] > 0.98) & (np.abs(V[:, 0]) < 0.22); ring = ~lump & (V[:, 2] > 0.02) & (N[:, 2] > 0.25)
        d_, j = cKDTree(V[ring][:, :2]).query(V[lump][:, :2], k=1); near = np.unique(cKDTree(V[ring][:, :2]).query_ball_point(V[lump][:, :2], 0.035, return_sorted=False).sum() if len(V[lump]) else []).astype(int); A = V[ring][near]; A = A[np.unique(np.round(A[:, :2] / 0.004), axis=0, return_index=True)[1]]; fit = RBFInterpolator(A[:, :2], A[:, 2], neighbors=60, smoothing=2e-3, kernel='thin_plate_spline'); z = fit(V[lump][:, :2]); V[lump, 2] = z; tn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros((sm.max() + 1, 3)); [np.add.at(vn, sm[F[:, k]], tn) for k in range(3)]; vn = vn[sm]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12; N[lump] = vn[lump]; no = np.array(pics['normal'].convert('RGB')); l2 = np.array(Image.fromarray(l_).resize(pics['normal'].size)) > 0; no[l2] = (128, 128, 255); pics['normal'] = Image.fromarray(no); print('   lumps pressed:', int(lump.sum()))
    use = np.unique(F); to_ = np.zeros(len(V), int); to_[use] = np.arange(len(use)); V, N, U, F = V[use], N[use], U[use], to_[F]
    eye = None
    if part in case.get('eyes', {}): eye = Eyes(case['eyes'][part]); V, N, U, F = eye.part(V, N, U, F); moves.update({b + k: [0, 0, eye.q['back']] for b in ('lid', 'eye') for k in 'LR'})
    if part in case.get('mirror', ()): m = len(V); V, N, U, F = np.vstack([V, V * [-1, 1, 1]]), np.vstack([N, N * [-1, 1, 1]]), np.vstack([U, U]), np.vstack([F, F[:, ::-1] + m])
    if part in case.get('rigid', {}):
        o = np.zeros((len(V), 4), int); o[:, 0] = M['bones'].index(case['rigid'][part]); w4 = np.zeros((len(V), 4)); w4[:, 0] = 1; parts.append((part, V, N, U, F, o, w4, pics)); parts[-1] += (V,); print(part, len(F), 'triangles, all on', case['rigid'][part]); continue
    ok = np.arange(len(sP)) if part not in case.get('ban', {}) else np.where(sD[:, [M['bones'].index(b) for b in case['ban'][part]]].sum(1) < 0.4)[0]; tree = (T0 if born else T) if len(ok) == len(sP) else cKDTree((sP0 if born else sP)[ok]); d, i = tree.query(V, k=48, workers=-1); i = ok[i]; a = np.einsum('nkc,nc->nk', (sN0 if born else sN)[i], N); a = np.where((sP[i, 0] * V[:, None, 0] < 0) & (V[:, None, 1] < case.get('legs', {}).get(part, -9)), -1, a); DD = sD.copy() if part in case.get('ban', {}) else sD
    if part in case.get('ban', {}): DD[:, [M['bones'].index(b) for b in case['ban'][part]]] = 0
    w = np.exp(-(d / (d[:, :1] + 0.004)) ** 2) * np.where(a > 0, a + 0.05, 0.002) + 1e-12; W = np.einsum('nk,nkb->nb', w, DD[i]); W /= W.sum(1, keepdims=True); print(part, len(V), 'corners', len(F), 'triangles; from ours, mm', np.percentile(d[:, 0] * 1000, [50, 90, 99, 100]).round(1))
    _, same = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); same = same.ravel(); n = same.max() + 1; g = same[F]; e = np.vstack([g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]]); G = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); G = ((G + G.T) > 0).astype(np.float64); G = diags(1 / np.maximum(np.asarray(G.sum(1)).ravel(), 1)) @ G
    X = np.zeros((n, nb)); np.add.at(X, same, W); X /= X.sum(1, keepdims=True)
    for _ in range(case['smooth']): X = 0.5 * X + 0.5 * (G @ X)
    W = X[same]
    if eye: W = eye.bones(W, eye.away(V) < 0.012)
    o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); more_ = max(0, 4 - o.shape[1]); o, w4 = np.pad(o, ((0, 0), (0, more_))), np.pad(w4, ((0, 0), (0, more_))); w4[w4 < 0.012] = 0; w4 /= w4.sum(1, keepdims=True); S = np.einsum('nk,nkij->nij', w4, mat[o]) if not born else np.tile(np.eye(4), (len(V), 1, 1)); I = np.linalg.inv(S)
    V0 = np.einsum('nij,nj->ni', I[:, :3, :3], V) + I[:, :3, 3]; N0 = np.einsum('nji,nj->ni', S[:, :3, :3], N); N0 /= np.linalg.norm(N0, axis=1, keepdims=True) + 1e-12; parts.append((part, V0, N0, U, F, o, w4, pics, V))
    e = np.linalg.norm(V0[F[:, [0, 1, 2]]] - V0[F[:, [1, 2, 0]]], axis=2) / (np.linalg.norm(V[F[:, [0, 1, 2]]] - V[F[:, [1, 2, 0]]], axis=2) + 1e-6); print('   edges stretched over 1.8 when the arms go down:', int((e > 1.8).any(1).sum()))
if 'joya' in case and os.path.exists(P('fotos', f'{name}_joya_malla.json')):
    # ours on top: buttons, bow tie, medal, bottle, each set down on the cloth of the new body
    J_ = json.load(open(P('fotos', f'{name}_joya_malla.json'))); jP, jF, jC = np.array(J_['P']).reshape(-1, 3), np.array(J_['I']).reshape(-1, 3), np.array(J_['C']).reshape(-1, 3); jJ, jW = np.array(J_['J']).reshape(-1, 4), np.array(J_['W']).reshape(-1, 4); body_ = next(p for p in parts if p[0] == case['joya']); bV = body_[8]; bF = body_[4]; tr = bV[bF]; ok_ = (tr[:, :, 2].mean(1) > 0) & (tr[:, :, 1].mean(1) > 1.0) & (tr[:, :, 1].mean(1) < 1.7); tr = tr[ok_]; rg = np.random.default_rng(3); a_ = np.sqrt(rg.random((len(tr), 60))); b_ = rg.random((len(tr), 60)); pts = (tr[:, None, 0] * (1 - a_)[..., None] + tr[:, None, 1] * (a_ * (1 - b_))[..., None] + tr[:, None, 2] * (a_ * b_)[..., None]).reshape(-1, 3); T2 = cKDTree(pts[:, :2])
    def height(q, rad=0.004): return np.array([np.percentile(pts[i, 2], 90) if len(i) else np.nan for i in T2.query_ball_point(q[:, :2], rad)])
    from scipy.sparse.csgraph import connected_components as cc; G2 = coo_matrix((np.ones(len(jF) * 2), (np.r_[jF[:, 0], jF[:, 1]], np.r_[jF[:, 1], jF[:, 2]])), (len(jP), len(jP))); near = cKDTree(jP).query_pairs(0.004, output_type='ndarray'); G2 = G2 + coo_matrix((np.ones(len(near)), (near[:, 0], near[:, 1])), G2.shape); lab = cc(G2, directed=False)[1]
    for k in range(lab.max() + 1): i = np.where(lab == k)[0]; h = height(jP[i]); c = np.nanpercentile(h, 65) if np.isfinite(h).any() else np.nan; back = np.percentile(jP[i, 2], 8); dz = max(c - back, np.nanpercentile(h - jP[i, 2], 82)) + 0.0005 if np.isfinite(c) else 0; print(f'   joya at {jP[i].mean(0).round(3)}, {len(i)} corners, moved {dz * 1000:.1f} mm'); jP[i, 2] += dz; flat = np.isfinite(h) & (len(i) == 270); jP[i[flat], 2] = np.maximum(jP[i[flat], 2], h[flat] + 0.0012)
    # rounder: every triangle in four, pulled to a smooth surface
    import trimesh; L_ = [], [], [], [], []; at_ = 0
    for k in range(lab.max() + 1):
        i = np.where(lab == k)[0]; f_ = jF[lab[jF[:, 0]] == k]
        for c_ in np.unique(jC[i].round(2), axis=0):
            g = f_[(np.abs(jC[f_[:, 0]].round(2) - c_) < 1e-6).all(1)]; big = np.ptp(jP[i], axis=0)[0] > 0.12
            v, t_ = np.unique(np.round(jP[g.ravel()] * 1e5).astype(np.int64), axis=0, return_inverse=True); v = v / 1e5; t_ = t_.reshape(-1, 3); t_ = t_[(t_[:, 0] != t_[:, 1]) & (t_[:, 1] != t_[:, 2]) & (t_[:, 0] != t_[:, 2])]
            if big: v, t_ = trimesh.remesh.subdivide_loop(v, t_, iterations=1)
            j = cKDTree(jP[g.ravel()]).query(v)[1]; j = g.ravel()[j]; L_[0].append(v); L_[1].append(t_ + at_); L_[2].append(np.tile(c_, (len(v), 1))); L_[3].append(jJ[j]); L_[4].append(jW[j]); at_ += len(v)
    jP, jF, jC, jJ, jW = (np.vstack(q) for q in L_); print('   joya:', len(jF), 'triangles')
    pal, inv = np.unique(jC.round(2), axis=0, return_inverse=True); inv = inv.ravel(); n_ = len(pal); srgb = lambda c: np.where(c < 0.0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055); col_ = Image.fromarray(np.repeat(np.repeat((srgb(pal) * 255).astype(np.uint8)[None], 16, 0), 16, 1)); gold = (pal[:, 0] > 1.4 * pal[:, 1]) & (pal[:, 0] > 0.5) & (pal[:, 2] < 0.2 * pal[:, 0]); glass = pal[:, 2] > pal[:, 0] * 1.5; orm_ = np.stack([np.full(n_, 255), np.where(gold, 80, np.where(glass & (pal[:, 2] > 0.3), 25, 130)), np.where(gold, 255, 0)], 1).astype(np.uint8); orm_ = Image.fromarray(np.repeat(np.repeat(orm_[None], 16, 0), 16, 1)); U_ = np.stack([(inv + 0.5) / n_, np.full(len(inv), 0.5)], 1)
    tn = np.cross(jP[jF[:, 1]] - jP[jF[:, 0]], jP[jF[:, 2]] - jP[jF[:, 0]]); vn = np.zeros_like(jP); [np.add.at(vn, jF[:, k], tn) for k in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12; w4 = jW / jW.sum(1, keepdims=True); S = np.einsum('nk,nkij->nij', w4, mat[jJ]); I = np.linalg.inv(S); parts.append(('joya', np.einsum('nij,nj->ni', I[:, :3, :3], jP) + I[:, :3, 3], np.einsum('nji,nj->ni', S[:, :3, :3], vn), U_, jF, jJ, w4, {'color': col_, 'orm': orm_, 'normal': Image.new('RGB', col_.size, (128, 128, 255))}, jP))
used = np.unique(np.concatenate([p[5][p[6] > 0] for p in parts])); to = np.zeros(nb, int); to[used] = np.arange(len(used)); bones = [M['bones'][i] for i in used]
def save(f, L, size, q=95):
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(L)))}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'accessors': [], 'bufferViews': []}; B = bytearray()
    def view(b, **k): B.extend(b'\0' * (-len(B) % 4)); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **k}); B.extend(b); return len(J['bufferViews']) - 1
    def acc(a, ct, ty, tgt, **k): J['accessors'].append({'bufferView': view(a.tobytes(), target=tgt), 'componentType': ct, 'count': len(a), 'type': ty, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if k.pop('mm', 0) else {}), **k}); return len(J['accessors']) - 1
    def tex(im): b = io.BytesIO(); im.save(b, 'PNG'); J['images'].append({'bufferView': view(b.getvalue()), 'mimeType': 'image/png'}); J['textures'].append({'source': len(J['images']) - 1, 'sampler': 0}); return {'index': len(J['textures']) - 1}
    for part, V, N, U, F, o, w, pics, *_ in L:
        w8 = np.floor(w * 255 + 0.5).astype(int); w8[:, 0] += 255 - w8.sum(1); t = {k: tex(v.resize(size(v), Image.LANCZOS)) for k, v in pics.items()}
        J['materials'].append({'name': part, 'pbrMetallicRoughness': {'baseColorTexture': t['color'], 'metallicRoughnessTexture': t['orm']}, 'normalTexture': t['normal']})
        A = {'POSITION': acc(V.astype(np.float32), 5126, 'VEC3', 34962, mm=1), 'NORMAL': acc(N.astype(np.float32), 5126, 'VEC3', 34962), 'TEXCOORD_0': acc(U.astype(np.float32), 5126, 'VEC2', 34962), 'JOINTS_0': acc(np.where(w > 0, to[o], 0).astype(np.uint8), 5121, 'VEC4', 34962), 'WEIGHTS_0': acc(w8.astype(np.uint8), 5121, 'VEC4', 34962, normalized=True)}
        J['meshes'].append({'name': part, 'extras': {'bones': bones, **({'moves': moves} if moves else {}), 'parts': [part] + (list(case.get('covers', ())) if not J['meshes'] else [])}, 'primitives': [{'attributes': A, 'indices': acc(F.astype(np.uint32).ravel(), 5125, 'SCALAR', 34963), 'material': len(J['materials']) - 1}]}); J['nodes'].append({'mesh': len(J['meshes']) - 1, 'name': part})
    J['buffers'] = [{'byteLength': len(B) + (-len(B) % 4)}]; B.extend(b'\0' * (-len(B) % 4)); j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(f, len(B) >> 20, 'MB')
SMALL = case.get('small', ())
save(P('hecho', name + '.glb'), [(*p[:7], {k: v.resize((v.size[0] // 2, v.size[1] // 2), Image.LANCZOS) if p[0] in SMALL and v.size[0] > 1024 else v for k, v in p[7].items()}) for p in parts], lambda im: im.size)
