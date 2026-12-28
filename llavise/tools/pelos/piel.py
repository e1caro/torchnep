# What the makers of hair, hats and headcloths share: the head as it really is, places on it told by its picture, locks as ribbons, what moves with an expression, and the shade things leave on the skin.
# Runs inside Blender (numpy and mathutils only). Everything is in millimetres from the centre of the head: x to the person's left, y up, z out of the face.
import json, os, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from celdas import CELLS
F32 = np.float32; WOMEN = 'h_espe h_madeja h_remedios h_paqui h_encarna h_seno h_vieja h_f3'.split(); TALK = 'jaw aa ee oh uu pp smileL smileR frownL frownR browUp browL browR'.split()
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
lin = lambda h: (lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255)


def curve(P, n, fine=240):
    """n points at even steps along a smooth line through P."""
    P = np.asarray(P, float)
    if len(P) < 3: P = np.array([P[0], (P[0] + P[1]) / 2, P[1]])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** .5 + 1e-6)]; T = np.zeros_like(P); T[1:-1] = (P[2:] - P[:-2]) / (d[2:] - d[:-2])[:, None]; T[0], T[-1] = (P[1] - P[0]) / d[1], (P[-1] - P[-2]) / (d[-1] - d[-2]); u = np.linspace(0, d[-1], fine); i = np.clip(np.searchsorted(d, u) - 1, 0, len(P) - 2); h = d[i + 1] - d[i]; t = ((u - d[i]) / h)[:, None]; h = h[:, None]
    C = (2 * t ** 3 - 3 * t ** 2 + 1) * P[i] + (t ** 3 - 2 * t ** 2 + t) * h * T[i] + (-2 * t ** 3 + 3 * t ** 2) * P[i + 1] + (t ** 3 - t ** 2) * h * T[i + 1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; w = np.linspace(0, l[-1], n); return np.stack([np.interp(w, l, C[:, k]) for k in range(3)], 1)


class Head:
    """A head with everything that can be asked of it. src: folder of unpacked parts (tools/esculpir/saca.mjs, saca_hi.mjs)."""
    def __init__(s, src, name, parts=('head',)):
        s.name = name; s.fem = name in WOMEN; s.c = np.array([0, 1.615, .012] if s.fem else [0, 1.685, .035]); s.dir = f'{src}/{name}'; s.meta = json.load(open(s.dir + '/meta.json')); rd = s.rd
        s.P = (rd('head_pos').reshape(-1, 3) - s.c) * 1000; s.N = unit(rd('head_nrm').reshape(-1, 3).astype(float)); s.U = rd('head_uv').reshape(-1, 2).astype(float); s.I = rd('head_idx', np.uint32).reshape(-1, 3).astype(int); s.P = s.P.astype(float)
        u, v = s.U.T; s.skin = ~((u < .36) & (v > .60 + .75 * np.maximum(0, u - .13)) | (u > .20) & (u < .352) & (v > .843)); k = s.skin[s.I].all(1); s.F = s.I[k]
        s.tree = BVHTree.FromPolygons(s.P.tolist(), s.F.tolist()); s.M = {m: rd('head_m_' + m).reshape(-1, 3) * 1000. for m in s.meta['head']['morphs']} if s.meta['head']['morphs'] else {}
        # the same triangles laid flat, to find a place by its picture
        q = np.c_[s.U * 1000, np.zeros(len(s.U))]; s.flat = BVHTree.FromPolygons(q.tolist(), s.F.tolist())
    def rd(s, k, t=F32): return np.fromfile(f'{s.dir}/{k}.bin', t)
    def share(s, f, p, P):
        a, b, c = P[s.F[f]]; n = np.cross(b - a, c - a); k = n @ n + 1e-18; w = np.array([np.cross(c - b, p - b) @ n, np.cross(a - c, p - c) @ n, np.cross(b - a, p - a) @ n]) / k; w = np.clip(w, 0, 1); return w / w.sum()
    def at(s, u, v):
        """The point of the skin whose place on the picture is (u, v), its normal and where that is on the mesh."""
        q = np.c_[s.U * 1000, np.zeros(len(s.U))]; p, _, f, _ = s.flat.find_nearest(Vector((u * 1000, v * 1000, 0))); w = s.share(f, np.array(p), q); t = s.F[f]; return w @ s.P[t], unit(w @ s.N[t]), (f, w)
    def near(s, x):
        p, n, f, d = s.tree.find_nearest(Vector(x)); p = np.array(p); w = s.share(f, p, s.P); m = unit(w @ s.N[s.F[f]]); return p, m, (f, w), d * (1 if (x - p) @ np.array(n) >= 0 else -1)
    def move(s, where, m): f, w = where; return w @ s.M[m][s.F[f]] if m in s.M else np.zeros(3)
    def tint(s, u, v, r=9):
        """The colour painted on the skin there (linear)."""
        if not hasattr(s, 'img'):
            import bpy
            i = bpy.data.images.load(os.path.abspath(os.path.join(os.path.dirname(s.dir), '..', 'luz', s.name, 'head_c.png'))); w, h = i.size; a = np.empty(w * h * 4, F32); i.pixels.foreach_get(a); s.img = a.reshape(h, w, 4)[::-1, :, :3]
        h, w, _ = s.img.shape; x, y = int(u * w), int(v * h); c = s.img[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1].reshape(-1, 3).mean(0); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    def uv(s, where): f, w = where; return w @ s.U[s.F[f]]


class Locks:
    """Ribbons of hair, each with its root on the skin."""
    def __init__(s, head, seed=3): s.h = head; s.r = np.random.default_rng(seed); s.L = []; s.holds = lambda uv: True
    def add(s, Q, N, w, cell, col, root, ao=1, fade=(0, .12), taper=(.8, 1, .45), depth=0, v=(0, 1), curl=.35, flip=None, bone=0, pull=.6):
        """Q: line of points; N: which way each faces; w: width in mm; root: where on the mesh; fade: alpha at the root and how far up it is whole; depth: inner locks are drawn first."""
        n = len(Q); T = unit(np.gradient(Q, axis=0)); N = unit(N - T * (N * T).sum(1, keepdims=True)); B = np.cross(T, N); u = np.linspace(0, 1, n); hw = w / 2 * np.interp(u, [0, .3, 1], taper)[:, None]; ao = np.broadcast_to(np.asarray(ao, float), n); a = fade[0] + (1 - fade[0]) * np.clip(u / max(fade[1], 1e-6), 0, 1) if fade[1] else np.ones(n)
        s.L.append(dict(P=np.stack([Q - B * hw, Q + B * hw], 1), N=np.stack([unit(N - B * curl), unit(N + B * curl)], 1), T=T, cell=cell, v=v, col=np.asarray(col, float), ao=ao, a=a, root=root, depth=depth, flip=s.r.random() < .5 if flip is None else flip, bone=bone, pull=pull))
    def fall(s, root, nrm, d0, want, L, lift, n=24, turn=.25, grav=0, keep=.35):
        """A hair that grows: from the skin along d0, turning towards want(x, s), never nearer to the skin than lift(s)."""
        ds = L / (n - 1); x = root - nrm * .5; d = unit(d0); out = [x.copy()]; nn = [nrm]; loc = nrm
        for i in range(1, n):
            t = i / (n - 1); W = want(x, t); p, m, _, dist = s.h.near(x); goal = lift(t)
            if dist < goal + 3: W = W - m * min(0, W @ m); W = unit(W) + m * np.clip((goal - dist) / 3, -keep, 1.2)
            d = unit(d * (1 - turn) + unit(W) * turn + np.array([0, -grav * t, 0])); x = x + d * ds; p, m, _, dist = s.h.near(x); floor = min(goal, .25 + 1.2 * t * goal + i * .12)
            if dist < floor: x = p + m * floor
            out.append(x.copy()); loc = unit(loc * .6 + m * .4); nn.append(loc)
        out = np.array(out)
        for _ in range(5): out[1:-1] = out[1:-1] * .5 + (out[2:] + out[:-2]) * .25
        return out, np.array(nn)
    def lie(s, root, nrm, want, L, lift, n=12):
        """A short hair that lies on the skin and follows it, lifting towards the tip."""
        p, m = root, nrm; ds = L / (n - 1); out, nn = [], []; d = None
        for i in range(n):
            t = i / (n - 1); out.append(p + m * lift(t)); nn.append(m); w = want(p, t); w = unit(w - m * (w @ m)); d = w if d is None else unit(d * .5 + w * .5); q, k, _, _ = s.h.near(p + d * ds); p = q; m = unit(m * .5 + k * .5)
        return np.array(out), np.array(nn)
    def arrays(s):
        """One mesh, inner locks first, with what every expression does to it."""
        L = sorted(s.L, key=lambda l: l['depth']); P, N, T, U, C, I, B, o = [], [], [], [], [], [], [], 0; M = {m: [] for m in TALK if m in s.h.M}
        for l in L:
            n = len(l['P']); u0, v0, u1, v1 = np.array(CELLS[l['cell']]) / 8; e = (u1 - u0) * .03; u0, u1 = (u1 - e, u0 + e) if l['flip'] else (u0 + e, u1 - e); V = v0 + (v1 - v0) * np.linspace(l['v'][0], l['v'][1], n) * .996 + .002; Q = l['P'].reshape(-1, 3); P.append(Q); N.append(l['N'].reshape(-1, 3)); T.append(np.repeat(l['T'], 2, 0)); A = l['ao'] if l['ao'].ndim == 2 else np.repeat(l['ao'][:, None], 2, 1)
            A = A ** (1 - .55 * min(1, l['col'].mean() * 1.8))                # white hair lets the light through
            if 'across' in l and 'along' not in l: a, c = l['across']; u0, u1 = u0 + (u1 - u0) * a, u0 + (u1 - u0) * c
            elif 'across' in l: a, c = l['across']; V = v0 + (v1 - v0) * (.04 + .42 * np.abs((l['along'] % 2) - 1)); u0, u1 = u0 + (u1 - u0) * (.06 + .88 * a), u0 + (u1 - u0) * (.06 + .88 * c)     # part of a strand of a plait: solid hair, there and back
            U.append(np.stack([np.tile([u0, u1], n), np.repeat(V, 2)], 1)); C.append(np.c_[l['col'] * A.reshape(-1, 1), np.repeat(l['a'], 2)]); B.append(np.repeat(np.broadcast_to(np.asarray(l['bone'], float), n), 2)); k = np.arange(n - 1) * 2 + o; q = l['P']; g = np.cross(q[:-1, 1] - q[:-1, 0], q[1:].mean(1) - q[:-1].mean(1)); face = (g * l['N'][:-1].mean(1)).sum() >= 0      # every triangle goes round the way its normal says: a sheet wound backwards is lit from behind
            I.append((np.stack([k, k + 1, k + 2, k + 1, k + 3, k + 2], 1) if face else np.stack([k, k + 2, k + 1, k + 1, k + 2, k + 3], 1)).reshape(-1, 3)); o += n * 2
            R = {m: s.h.move(l['root'], m) for m in M}
            if not l['pull']:
                for m in M: M[m].append(np.tile(R[m], (n * 2, 1)))
                continue
            if 'roots' in l:                                                  # a piece of a sheet of hair: each side with its own root, so that the pieces stay together
                D = {m: np.zeros((n, 2, 3)) for m in M}
                for k in (0, 1):
                    Rk = {m: s.h.move(l['roots'][k], m) for m in M}
                    for i in range(n):
                        _, _, w, d = s.h.near(l['P'][i, k]); c = np.exp(-(max(d, 0) / 6) ** 2) * l['pull'] * min(1, i / (n * .25)) if s.holds(s.h.uv(w)) else 0
                        for m in M: D[m][i, k] = Rk[m] * (1 - c) + (s.h.move(w, m) * c if c > .01 else 0)
                for m in M: M[m].append(D[m].reshape(-1, 3))
                continue
            mid = l['P'].mean(1); c = []; S = []
            for i, q in enumerate(mid):
                _, _, w, d = s.h.near(q); ok = s.holds(s.h.uv(w)); c.append(np.exp(-(max(d, 0) / 5) ** 2) * l['pull'] * min(1, i / (n * .25)) if ok else 0); S.append(w)
            for m in M: D = np.array([R[m] * (1 - c[i]) + s.h.move(S[i], m) * c[i] if c[i] > .01 else R[m] for i in range(n)]); M[m].append(np.repeat(D, 2, 0))
        out = dict(pos=np.concatenate(P), nrm=np.concatenate(N), tan=np.concatenate(T), uv=np.concatenate(U), col=np.concatenate(C), bone=np.concatenate(B), idx=np.concatenate(I)); out['m'] = {m: np.concatenate(v) for m, v in M.items() if np.abs(np.concatenate(v)).max() > .05}; return out


def shade(h, tris, box, size=128, rays=40, reach=22, strength=1.0, seed=5):
    """How much of the sky each spot of the skin loses to what is worn over it: a picture over the box (u0, v0, u1, v1) of the head's own. tris: points and triangles of the thing."""
    r = np.random.default_rng(seed); t = BVHTree.FromPolygons(tris[0].tolist(), tris[1].tolist()); out = np.ones((size, size)); u0, v0, u1, v1 = box; g = np.arange(rays) + .5; ph = g * 2.39996; z = 1 - g / rays * .96; D = np.stack([np.cos(ph) * np.sqrt(1 - z * z), np.sin(ph) * np.sqrt(1 - z * z), z], 1); W = z / z.sum()
    for j in range(size):
        for i in range(size):
            u, v = u0 + (u1 - u0) * (i + .5) / size, v0 + (v1 - v0) * (j + .5) / size; q, _, f, d = h.flat.find_nearest(Vector((u * 1000, v * 1000, 0)))
            if d > 12: continue
            a = h.F[f]; b = _bary2(h.U[a] * 1000, (u * 1000, v * 1000)); p = b @ h.P[a]; n = unit(b @ h.N[a]); x = unit(np.cross(n, [.3, 1, .2])); y = np.cross(n, x); o = Vector(p + n * .4); s = 0
            for k in range(rays): dv = x * D[k, 0] + y * D[k, 1] + n * D[k, 2]; hit = t.ray_cast(o, Vector(dv), reach); s += W[k] * (1 - (hit[3] / reach) ** 1.5) if hit[0] is not None else 0
            out[j, i] = 1 - s * strength
    return out


def _bary2(T, p):
    (x0, y0), (x1, y1), (x2, y2) = T; d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); d = d if abs(d) > 1e-12 else 1e-12; a = ((y1 - y2) * (p[0] - x2) + (x2 - x1) * (p[1] - y2)) / d; b = ((y2 - y0) * (p[0] - x2) + (x0 - x2) * (p[1] - y2)) / d; w = np.clip([a, b, 1 - a - b], 0, 1); return w / w.sum()


def save(out, name, A, **meta):
    """Arrays of one piece, for empaca.mjs."""
    d = f'{out}/{name}'; os.makedirs(d, exist_ok=True)
    for k in ('pos', 'nrm', 'tan', 'uv', 'col'):
        if k in A: A[k].astype(F32).tofile(f'{d}/{k}.bin')
    A['idx'].astype(np.uint32).tofile(f'{d}/idx.bin'); A['bone'].astype(F32).tofile(f'{d}/bone.bin') if 'bone' in A else None
    for m, v in A.get('m', {}).items(): v.astype(F32).tofile(f'{d}/m_{m}.bin')
    json.dump(dict(morphs=list(A.get('m', {})), tris=len(A['idx']), points=len(A['pos']), **meta), open(f'{d}/meta.json', 'w')); print(f'{name}: {len(A["idx"])} triangles, {len(A["pos"])} points, moves with {len(A.get("m", {}))}')
