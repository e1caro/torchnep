# The dense set.   python hacer.py <src parts> <dst parts> name,name...   then empaca.mjs <dst parts> assets/people/hi ...
# From each part of today's cast: curved subdivision, relief out of its normal map, more carving, three levels of detail over the same vertices, and maps baked for them.
import traceback
from denso import *
from manos import Hands
from pliegues import folds
from caras import clean
Image.MAX_IMAGE_PIXELS = None
MEN = set('flannel marinero flares frock genoa guardia habit hoody ropilla sotana sotanal sotanao tail three vest'.split())
sexof = lambda name: 'm' if name[2:] in MEN or re.match(r'b_m\d', name) else 'f'
import re

def fields(d, tri, bar):
    """What the dense mesh knows of each pixel."""
    f = d.idx[tri]; b = np.column_stack([1 - bar.sum(1), bar]); return f, b
def mixb(a, f, b): return sum(a[f[:, i]] * b[:, i:i + 1] for i in range(3))
def unit(v): return v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-12)
def lift(P, N, fn, e):
    """How a height function tilts the surface: its slope along the surface, as a vector."""
    a = np.where(abs(N[:, :1]) < .7, np.array([[1., 0, 0]]), np.array([[0, 1., 0]])); t = unit(np.cross(N, a)); b = np.cross(N, t); return t * ((fn(P + t * e, N) - fn(P - t * e, N)) / (2 * e))[:, None] + b * ((fn(P + b * e, N) - fn(P - b * e, N)) / (2 * e))[:, None]

def grow(im, S): return im if im.shape[0] >= S else np.asarray(Image.fromarray(im).resize((S, S), Image.LANCZOS))

def bake(d, p, S, N1, N2, nm, scale, L0, fine=None, calm=None):
    """The normal picture for the reduced mesh L0. N1: normals with the relief of the old picture only; N2: with everything. In slices, to keep memory low."""
    tri, bar = raster(d.uv, d.idx, S, .75); every = np.nonzero(tri >= 0)[0]; tri, bar = tri[every], bar[every]; t0, b0 = raster(d.uv, L0, S, .75); t0, b0 = t0[every], b0[every]; o = np.zeros((S * S, 3), F32); o[:, 2] = 1; m = np.zeros(S * S, bool); PP = np.zeros((len(every), 3), F32); nm = nm.reshape(-1, 3); n1, n2 = N1[d.pid], N2[d.pid]
    for c in range(0, len(every), 400000):
        c = slice(c, c + 400000); on = every[c]; f, b = fields(d, tri[c], bar[c]); low = d.tri[tri[c]]; lf = d.low[low]; lb = np.zeros((len(on), 3)); src, sh = d.src[f], d.share[f]
        for i in range(3):
            for j in range(3): lb[:, i] += (np.where(src[:, j] == lf[:, i][:, None], sh[:, j], 0)).sum(1) * b[:, j]
        lb /= lb.sum(1, keepdims=True); T, B, n = frames(p.pos, p.nrm, p.uv, d.low, low, lb[:, 1:]); s = nm[on] / 127.5 - 1; s = np.column_stack([s[:, 0] * scale, -s[:, 1] * scale, s[:, 2]]); want = unit(T * s[:, :1] + B * s[:, 1:2] + n * s[:, 2:])
        a1, a2 = unit(mixb(n1, f, b)), unit(mixb(n2, f, b)); P = mixb(d.pos, f, b); PP[c] = P
        if calm is not None: k = mixb(calm[:, None], f, b); want = unit(want * (1 - k) + a1 * k)
        want = unit(between(a1, a2, want))
        if fine is not None: want = unit(want - fine(P, a2, f, b))
        tt = np.maximum(t0[c], 0); T, B, n = frames(d.pos2, n2, d.uv, L0, tt, b0[c]); s = encode(want, T, B, n); bad = (t0[c] < 0) | (np.linalg.norm(mixv(d.pos2, L0, tt, b0[c]) - mixb(d.pos2, f, b), axis=1) > .02); s[bad] = [0, 0, 1]; s[:, 1] *= -1; o[on] = s; m[on] = ~bad          # green up, as in the rest of the cast; people.js turns it back
    lost = 1 - m[every].mean(); o = spread(o.reshape(S, S, 3), m.reshape(S, S)); return np.uint8(np.clip(o * 127.5 + 128, 0, 255)), (every, PP), lost

def part(src, dst, name, k, tex_n=2048):
    t = time.time(); M = json.load(open(f'{src}/{name}/meta.json')); kind = name[0]; hero = not re.match(r'[hb]_[fm]\d', name); tmp = f'{dst}/{name}/tmp_{k}'; out = f'{dst}/{name}'; p = load(f'{src}/{name}', k); m = M[k]; rd = lambda x: np.asarray(Image.open(f'{src}/{name}/{k}_{x}.png')); nt = len(p.idx)
    body, head = k == 'body', k == 'head'; hair = not (body or head); goal = (250000 if hero else 130000) if body else (230000 if hero else 120000) if head else min(nt * 9, 90000); K = int(np.clip(round(np.sqrt(goal / nt)), 2, 7)); d = subdivide(p, K); scale = (1.7 if re.match(r'b_sotana|b_guardia', name) else 1.3) if body else .85
    if k == 'hair' and os.path.exists(f'fino/{name}/meta.json'): return fine_hair(out, name)
    if hair: return dense_hair(d, p, M, k, src, dst, name, hero)
    if body:                                                                                    # ribbed collars and the like, already modelled thread by thread, stay as they are
        w, fi = weld(p.pos); c = islands(len(fi), w[p.idx])[w[d.low[:, 0]]]; e = np.linalg.norm(p.pos[d.low[:, 0]] - p.pos[d.low[:, 1]], axis=1); e = np.minimum(e, np.linalg.norm(p.pos[d.low[:, 1]] - p.pos[d.low[:, 2]], axis=1)); n = np.bincount(c); fine_ = np.array([n[i] > 700 and np.median(e[c == i]) < .0032 for i in range(len(n))]) & (np.array([np.abs(p.pos[d.low[c == i, 0], 0]).max(initial=0) for i in range(len(n))]) < .3); left = fine_[c]; leave(d, left)
        if left.any(): print(name, 'pieces left as they were:', left.sum(), 'triangles')
    nm = rd('n')[..., :3]; nf = nm.astype(float); blur = np.median(np.linalg.norm(d.uv[d.idx[:, 0]] - d.uv[d.idx[:, 1]], axis=1)) * nm.shape[0] * .75 + .4; calm = np.zeros(len(d.pos)); u, v = d.uv.T; keep = None
    if head:
        eye = (u > .2) & (u < .35) & (v > .84); mouth = (u < .235) & (v > .60 + .75 * np.maximum(0, u - .13)) & ~eye; calm = st(.46, .53, v) * ~(eye | mouth); solid = np.zeros(len(d.P)); np.maximum.at(solid, d.pid, (eye | mouth) * 1.0); keep = solid; low = np.bincount(d.pid, calm, len(d.P)) / np.bincount(d.pid, minlength=len(d.P)); keep = np.maximum(keep, low)
    h = relief(d, p, nf, scale, blur, reach=.03 if head else .05, cap=.004 if head else .012, keep=keep); fine = None; rig = None; rects = {}
    if head: h = h * (1 - solid) * (1 - low)
    if body:
        sex = sexof(name); rig = Rig(sex); H = Hands(rig, sex, d.P, d.w); h = h * (1 - .5 * st(H.x0, H.x0 + .02, abs(d.P[:, 0]))); P1 = H.round_tips(d.P + d.G * h[:, None], d.F, d.G); N1 = vnormals(P1, d.F); hh = H.height(P1, N1) + folds(name, rig, P1, N1) * (1 - st(H.x0 - .03, H.x0 - .005, abs(P1[:, 0]))); P2 = P1 + N1 * hh[:, None]; hand = abs(d.P[:, 0]) > H.x0
        fn = lambda P, N: H.height(P, N); g0 = np.zeros((len(P1), 3)); j = np.nonzero(hand)[0]; g0[j] = lift(P1[j], N1[j], fn, .0011); q1 = P1[d.pid]
        def fine(P, N, f, b):
            o = np.zeros_like(P); i = np.nonzero(hand[d.pid[f[:, 0]]])[0]; Q = mixb(q1, f[i], b[i]); o[i] = lift(Q, unit(mixb(N1[d.pid], f[i], b[i])), fn, .00022) - mixb(g0[d.pid], f[i], b[i]); return np.clip(o, -.7, .7)
        ch = islands(len(p.pos), p.idx); rects['hands'] = [];
        for s in 'LR': i = ch == ch[np.argmin(np.linalg.norm(p.pos - rig[s + ' Finger22'], axis=1))]; rects['hands'].append([round(float(x), 4) for x in (*(p.uv[i].min(0) - .002), *(p.uv[i].max(0) + .002))])
        smooth_weights(d, rig, [(s + a, r) for s in ('L ', 'R ') for a, r in (('UpperArm', .10), ('Thigh', .13), ('Forearm', .06), ('Calf', .08))], 30)
    else: P1 = d.P + d.G * h[:, None]; N1 = vnormals(P1, d.F); P2, N2 = P1, N1
    if head:                                                                                    # eyes, teeth and tongue keep their own smooth normals; so does the hem of the neck, that must meet the body's
        old = np.zeros((len(d.P), 3)); [np.add.at(old[:, j], d.pid, d.nrm[:, j]) for j in range(3)]; old = unit(old); q = np.maximum(solid, low)[:, None]; N1 = unit(N1 * (1 - q) + old * q); N2 = N1
    if body: N2 = vnormals(P2, d.F)
    d.pos2 = P2[d.pid]; d.nrm2 = N2[d.pid]; q = d.pos, d.nrm; d.pos, d.nrm = d.pos2, d.nrm2; goals = ((52000, 16000, 5000) if hero else (14000, 5000, 1800)) if body else ((46000, 14000, 4500) if hero else (12000, 4000, 1500)); goals = [g for g in goals if g < len(d.idx)]
    ext = None
    if head: mv = np.column_stack([d.morph[a][d.pid] * .5 for a in d.morph]) if d.morph else None; ext = mv[:, :15] if mv is not None else None
    lock = None
    if body: w = st(H.x0, H.x0 + .02, abs(d.pos[:, 0]))[:, None]; ext = np.column_stack([d.nrm * .012 * 2 * w, d.pos * .8 * w]); lock = np.zeros(len(d.pos), np.uint8); lock[np.unique(d.corner[left])] = 1
    L, E = build_lods(d, goals, tmp, extra=ext, lock=lock); d.pos, d.nrm = q[0], q[1]; big = grow(nm, tex_n); pic, (on, P), bad = bake(d, p, tex_n, N1, N2, big, scale, L[0], fine, calm if head else None); os.makedirs(out, exist_ok=True); Image.fromarray(pic).save(f'{out}/{k}_n.png', compress_level=2)
    c = grow(rd('c')[..., :3], tex_n).astype(F32)
    if head: c = clean(name, c, p).astype(F32)
    if body:
        C = c.reshape(-1, 3).copy(); i = abs(P[:, 0]) > H.x0 + .01; i = np.nonzero(i)[0]; w = C[on[i]]; skin = (w[:, 0] > w[:, 2] * 1.18) & (w.mean(1) > 60); ti = np.ones((len(i), 3)); ti[skin] = H.tint(P[i][skin]); C[on[i]] = np.clip(w * ti, 0, 255); c = C.reshape(c.shape)
    c = Image.fromarray(np.uint8(c + .5)); s0 = rd('c').shape[0]; c = c if s0 >= tex_n else c.resize((s0, s0), Image.LANCZOS); c.save(f'{out}/{k}_c.png', compress_level=2)     # a small picture blown up holds nothing new: it stays small, only its relief is finer
    if 'r' in m['tex']: Image.open(f'{src}/{name}/{k}_r.png').save(f'{out}/{k}_r.png')
    J, W = top4(d.w); r = Part(); r.pos, r.nrm, r.uv, r.J, r.W = d.pos2, d.nrm2, d.uv, J[d.pid], W[d.pid]; r.idx = np.vstack(L); r.col = d.col; r.morph = {a: x[d.pid] for a, x in d.morph.items()}; s = 0; lods = []
    for (n, e), l in zip(E, L): lods.append([s, len(l) * 3, e]); s += len(l) * 3
    save(r, out, k, m['tex'], {**{x: m[x] for x in ('name', 'rects', 'alpha') if x in m}, **rects, 'lods': lods}); print(name, k, 'x', K, len(d.idx), '->', [(a, round(b * 1000, 2)) for a, b in E], 'vertices', len(np.unique(r.idx)), f'pixels without place {bad:.3f}', round(time.time() - t, 1), 's', flush=True)

def fine_hair(out, name):
    """Locks of pelo_fino.py: the fine ones, the old ones, and the old ones with fewer triangles."""
    import shutil; from types import SimpleNamespace
    s = f'fino/{name}'; m = json.load(open(s + '/meta.json'))['hair']; r = load(s, 'hair'); a, b = [np.asarray(r.idx).reshape(-1)[i:i + n].reshape(-1, 3) for i, n, _ in m['lods']]; v0 = b.min(); d = SimpleNamespace(pos=r.pos[v0:], nrm=r.nrm[v0:], uv=r.uv[v0:], idx=b - v0); L, E = build_lods(d, [len(b), 4000], f'{out}/tmp_hair'); os.makedirs(out, exist_ok=True)
    L = [a, L[0] + v0, L[1] + v0]; r.idx = np.vstack(L); E = [0, m['lods'][1][2], max(E[1][1], .006)]; s0 = 0; lods = []
    for l, e in zip(L, E): lods.append([s0, len(l) * 3, e]); s0 += len(l) * 3
    shutil.copy(s + '/hair_c.png', f'{out}/hair_c.png'); save(r, out, 'hair', m['tex'], {**{x: m[x] for x in ('name', 'alpha') if x in m}, 'lods': lods}); print(name, 'fine hair', [(len(l), e) for l, e in zip(L, E)], flush=True)

def dense_hair(d, p, M, k, src, dst, name, hero):
    import shutil
    out = f'{dst}/{name}'; os.makedirs(out, exist_ok=True); m = M[k]; J, W = top4(d.w); N = np.zeros((len(d.P), 3)); r = Part(); r.pos, r.nrm, r.uv, r.J, r.W, r.col = d.pos, d.nrm, d.uv, J[d.pid], W[d.pid], d.col; r.morph = {a: x[d.pid] for a, x in d.morph.items()}; tmp = f'{out}/tmp_{k}'; n = len(d.idx); goals = [min(n, 40000 if hero else 6000), min(n, 12000 if hero else 2000), min(n, 4000 if hero else 800)]; L, E = build_lods(d, goals, tmp)
    # locks of hair are loose strips, which reducing does not like: the old strips, flat, are the best second level
    off = np.linalg.norm(d.pos - sum(p.pos[d.src[:, i]] * d.share[:, i:i + 1] for i in range(3)), axis=1); e = float(np.percentile(off, 98)); old = d.corner
    for i in range(1, len(L)):
        if len(L[i]) > len(old) * 1.05 or E[i][1] > e * 2 and len(old) < goals[i] * 1.8: L[i] = old; E[i] = [len(old), round(e, 5)]
    if e < 2e-4: L, E = [old], [[len(old), 0]]                                                   # flat strips gain nothing from more triangles
    r.idx = np.vstack(L); s = 0; lods = []
    for (q, e), l in zip(E, L): lods.append([s, len(l) * 3, e]); s += len(l) * 3
    for x in m['tex']: shutil.copy(f'{src}/{name}/{k}_{x}.png', f'{out}/{k}_{x}.png')
    save(r, out, k, m['tex'], {**{x: m[x] for x in ('name', 'rects', 'alpha') if x in m}, 'lods': lods}); print(name, k, len(d.idx), '->', E, flush=True)

if __name__ == '__main__':
    import shutil; src, dst, names = sys.argv[1:4]
    for name in names.split(','):
        s = src.split('+'); q = next(x for x in s if os.path.exists(f'{x}/{name}/meta.json'))
        if os.path.exists(f'{dst}/{name}/meta.json'): os.remove(f'{dst}/{name}/meta.json')
        for k in json.load(open(f'{q}/{name}/meta.json')): part(q, dst, name, k)
        for x in os.listdir(f'{dst}/{name}'):
            if x.startswith('tmp_'): shutil.rmtree(f'{dst}/{name}/{x}')
