# Where each point of the dense parts lies on today's light mesh.   python donde.py <src parts (a+b)> <built parts> <light parts, unpacked again with saca.mjs> name,name...|all
# Writes <key>_at.bin: for each built vertex, triangle of the light file and steps i, j along its sides (int32), and k, the steps to a side, in <part>/donde.json. empaca.mjs reads them.
import sys, re, glob
from denso import *
from scipy.spatial import cKDTree
def steps(nt, name, k):
    hero = not re.match(r'[hb]_[fm]\d', name); goal = (250000 if hero else 130000) if k == 'body' else (230000 if hero else 120000) if k == 'head' else min(nt * 9, 90000); return int(np.clip(round(np.sqrt(goal / nt)), 2, 7))
def place(q, dst, light, name, k):
    p = load(f'{q}/{name}', k); l = load(f'{light}/{name}', k); K = steps(len(p.idx), name, k); w, _ = weld(p.pos); F = p.idx; ok = (w[F[:, 0]] != w[F[:, 1]]) & (w[F[:, 1]] != w[F[:, 2]]) & (w[F[:, 2]] != w[F[:, 0]]); d = subdivide(p, K); uv = np.fromfile(f'{dst}/{name}/{k}_uv.bin', F32).reshape(-1, 2)
    if len(uv) != len(d.uv) or abs(uv - d.uv).max() > 1e-5: return None                        # not made by subdivision (new locks of hair)
    # the triangle of each vertex, from the three light points it is made of
    T = {tuple(f): i for i, f in enumerate(map(tuple, F))}; s = d.src; u, inv = np.unique(s, axis=0, return_inverse=True); tri = np.array([T[tuple(x)] for x in u])[inv.ravel()]; ij = np.rint(d.share[:, 1:] * K).astype(int)
    if len(p.pos) != len(l.pos) or abs(p.pos - l.pos).max() > 1e-6 or (p.idx != l.idx).any():       # the light file was packed after this: same mesh in another order
        f = lambda m: np.column_stack([m.pos * 4, m.uv, m.nrm * .004]); A, B = f(p)[F], f(l)[l.idx]; D, nt = cKDTree(B.mean(1)).query(A.mean(1), workers=2); perm = np.array([(0, 1, 2), (1, 2, 0), (2, 0, 1)]); E = np.stack([np.linalg.norm(A[:, x] - B[nt], axis=2).max(1) for x in perm], 1); turn = perm[E.argmin(1)]; print(name, k, 'other order; farthest corner', E.min(1).max().round(5))
        sh = np.column_stack([K - ij.sum(1), ij]); sh = np.take_along_axis(sh, turn[tri], 1); ij = sh[:, 1:]; tri = nt[tri]
    np.column_stack([tri, ij]).astype(np.int32).tofile(f'{dst}/{name}/{k}_at.bin'); return K
if __name__ == '__main__':
    src, dst, light, names = sys.argv[1:5]; names = sorted(os.path.basename(x) for x in glob.glob(dst + '/[bh]_*')) if names == 'all' else names.split(',')
    for name in names:
        q = next(x for x in src.split('+') if os.path.exists(f'{x}/{name}/meta.json')); o = {k: place(q, dst, light, name, k) for k in json.load(open(f'{dst}/{name}/meta.json'))}; json.dump(o, open(f'{dst}/{name}/donde.json', 'w')); print(name, o, flush=True)
