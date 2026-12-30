# The webs of a made mesh: triangles that hang between two pieces of the body that move apart (a sleeve that lay on the jacket when the model was made, one trouser leg on the other). webs(V, F, D, bones): which triangles are such; D: weights, corners x bones. V in the pose of birth.
import numpy as np
def webs(V, F, D, bones, low=0.8, lift=0.5):
    g = lambda *k: D[:, [i for i, b in enumerate(bones) if any(b.startswith(q) for q in k)]].sum(1) if any(b.startswith(q) for b in bones for q in k) else np.zeros(len(D)); bad = np.zeros(len(F), bool)
    for s in 'LR':
        arm = D[:, [i for i, b in enumerate(bones) if b[-1] == s and b[:-1] in ('fore', 'hand', 'fa', 'ga', 'fb', 'gb', 'th')]].sum(1); rest = g('hips', 'spine', 'chest', 'leg', 'shin', 'skirt', 'tail', 'belly', 'coat'); a, r = arm[F], rest[F]; bad |= (a.max(1) > 0.55) & (r.max(1) > 0.55)
    a, b = (D[:, [i for i, n in enumerate(bones) if n in (f'leg{s}', f'shin{s}', f'foot{s}')]].sum(1)[F] for s in 'LR'); bad |= (a.max(1) > 0.6) & (b.max(1) > 0.6) & (V[F][:, :, 1].min(1) < low)
    return bad
def like_neighbours(v, n, f, V, N, D, turns=12, k=40, face=0.012):
    """For each corner of a lighter mesh (v, n, f), which corner of the full one (V, N, weights D) it takes its bones from: the nearest that faces the same way; and if it then moves otherwise than those it is joined to, the one of the near ones that moves most like them."""
    from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix, diags
    d, i = cKDTree(np.c_[V, N * face]).query(np.c_[v, n * face], k=k, workers=-1); at = i[:, 0].copy(); g = np.unique(np.round(v * 2e4).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); m = g.max() + 1; e = np.vstack([g[f[:, [0, 1]]], g[f[:, [1, 2]]], g[f[:, [2, 0]]]]); e = np.vstack([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)).tocsr(); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; G = coo_matrix((np.ones(len(g)), (g, np.arange(len(g)))), (m, len(g))).tocsr(); G = diags(1 / np.asarray(G.sum(1)).ravel()) @ G; n0 = 0
    for t in range(turns):
        mean = (A @ (G @ D[at]))[g]; far = np.abs(D[at] - mean).sum(1) / 2 > 0.33; j = np.where(far)[0]
        if not len(j): break
        c = np.abs(D[i[j]] - mean[j][:, None]).sum(2) / 2 + (d[j] - d[j, :1]) * 6; new = i[j, c.argmin(1)]; ch = (new != at[j]).sum(); at[j] = new; n0 += ch
        if not ch: break
    print('corners that changed their bones:', n0, 'in', t + 1, 'turns'); return at
