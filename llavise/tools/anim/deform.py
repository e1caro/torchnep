"""How the clothes take the clips: every vertex of a body is skinned through each clip, and the report says where the cloth tears (vertices that touch at rest and part) and where it stretches.
   python deform.py <dataDir> <buildOut> [part,part...]      needs prep.mjs output for those parts and moves_{f,m}.json from build.py"""
import sys, json, os
from rig import *
def mats(r, p):
    M = np.zeros((r.n, 3, 4))
    for j in range(r.n):
        q = qm(p.rq(j), qi(r.wq[j])); R = np.stack([qv(q, A(*e)) for e in np.eye(3)], 1); M[j, :, :3] = R; M[j, :, 3] = p.pos(j) - R @ r.wp[j]
    return M
def skin(M, X, J, W): return sum(W[:, k, None] * (np.einsum('nij,nj->ni', M[J[:, k], :, :3], X) + M[J[:, k], :, 3]) for k in range(4))
if __name__ == '__main__':
    data, out = sys.argv[1:3]; parts = (sys.argv[3] if len(sys.argv) > 3 else 'b_sotana,b_jacket,b_ropilla,b_hombreras').split(',')
    for part in parts:
        g = max(json.load(open(f'{data}/mesh_{part}.json')), key=lambda m: len(m['pos'])); X = np.array(g['pos']).reshape(-1, 3); W = np.array(g['weights']).reshape(-1, 4); J = np.array(g['joints'], int).reshape(-1, 4); W /= W.sum(1, keepdims=True); T = np.array(g['idx']).reshape(-1, 3)
        sex = 'f' if part in ('b_jacket', 'b_hombreras', 'b_aljuba', 'b_luto', 'b_maestra', 'b_guatine', 'b_toca') or part[2:3] == 'f' and part[3:4].isdigit() else 'm'; r = Rig(sex); C = json.load(open(f'{out}/moves_{sex}.json'))['clips']
        key = np.round(X / 4e-4).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); o = np.argsort(inv, kind='stable'); same = inv[o][1:] == inv[o][:-1]; A_, B_ = o[:-1][same], o[1:][same]
        E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); L0 = np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1); E, L0 = E[L0 > .006], L0[L0 > .006]
        print(f'{part}: {len(X)} vertices, {len(A_)} touching pairs'); worst = {}
        for n in ('walk', 'run', 'kneel', 'crossed', 'behind', 'stretch', 'count', 'bow', 'garde', 'lunge', 'down'):
            if n not in C: continue
            c = C[n]; cnt = len(c['t']); Q = np.repeat(r.q[None], cnt, 0); P = np.array(c['p'] or list(r.t[r.id['Pelvis']]) * cnt).reshape(-1, 3); gap = ('', 0, 0); st = (0, 0, 0)
            for j, v in c['q'].items(): Q[:, r.joints.index(j)] = np.array(v).reshape(-1, 4)
            for i in np.linspace(0, len(P) - 1, 7).astype(int):
                Y = skin(mats(r, Pose(r, Q[i], P[i])), X, J, W); d = np.linalg.norm(Y[A_] - Y[B_], axis=1); e = np.linalg.norm(Y[E[:, 0]] - Y[E[:, 1]], axis=1) / L0
                if len(d) and d.max() > gap[1]: k = d.argmax(); gap = (np.round(X[A_[k]], 2).tolist(), d.max(), int((d > .002).sum()))
                if np.percentile(e, 99.9) > st[0]: k = e.argmax(); st = (np.percentile(e, 99.9), e.max(), np.round(X[E[k, 0]], 2).tolist())
            print(f'   {n:8} tear {gap[1] * 1000:6.1f} mm ({gap[2]} pairs over 2) at {gap[0]}   stretch 99.9% {st[0]:.2f}  max {st[1]:.2f} at {st[2]}')
