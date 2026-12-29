"""Counts where cloth goes through cloth or through the body: edges of one mesh that cut triangles of another.
python cruces.py <body.npz> <folder> <garment> [<garment> ...]     in the order they are worn; a garment with itself, with each one below and with the body"""
import sys, os, numpy as np, warp as wp
wp.config.quiet = True


@wp.kernel
def k_cruza(m: wp.uint64, X: wp.array(dtype=wp.vec3), E: wp.array(dtype=wp.vec2i), T: wp.array(dtype=wp.vec3i), Y: wp.array(dtype=wp.vec3), mismo: int, o: wp.array(dtype=int)):
    i = wp.tid(); e = E[i]; p = X[e[0]]; q = X[e[1]]; d = q - p; n = int(0); s = wp.mesh_query_aabb(m, wp.min(p, q), wp.max(p, q)); f = int(0)
    while wp.mesh_query_aabb_next(s, f):
        t = T[f]
        if mismo == 1 and (t[0] == e[0] or t[0] == e[1] or t[1] == e[0] or t[1] == e[1] or t[2] == e[0] or t[2] == e[1]): continue
        a = Y[t[0]]; u = Y[t[1]] - a; v = Y[t[2]] - a; h = wp.cross(d, v); g = wp.dot(u, h)
        if wp.abs(g) < 1e-20: continue
        r = p - a; b = wp.dot(r, h) / g
        if b < 0.0 or b > 1.0: continue
        k = wp.cross(r, u); c = wp.dot(d, k) / g
        if c < 0.0 or b + c > 1.0: continue
        l = wp.dot(v, k) / g
        if l > 0.0 and l < 1.0: n += 1
    o[i] = n


def cruza(X, T, Y, S, mismo=False):
    """for each edge of (X, T), how many triangles of (Y, S) it cuts; and the edges"""
    d = 'cuda:0'; E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; y = wp.array(np.asarray(Y, np.float32), dtype=wp.vec3, device=d); m = wp.Mesh(y, wp.array(np.asarray(S, np.int32).ravel(), dtype=int, device=d)); o = wp.zeros(len(E), dtype=int, device=d)
    wp.launch(k_cruza, len(E), [m.id, wp.array(np.asarray(X, np.float32), dtype=wp.vec3, device=d), wp.array(E.astype(np.int32), dtype=wp.vec2i, device=d), wp.array(np.asarray(S, np.int32), dtype=wp.vec3i, device=d), y, int(mismo), o], device=d); return o.numpy(), E


def entre(A, B):
    """crossings between two meshes, both ways"""
    return int(cruza(*A, *B)[0].sum() + cruza(*B, *A)[0].sum())


if __name__ == '__main__':
    c, d, *g = sys.argv[1:]; z = np.load(c); K = (z['V'], z['F']); L = {n: (q['X'], q['T']) for n in g for q in [np.load(f'{d}/{n}.npz')]}
    for i, n in enumerate(g): print(f'{n:22s} itself {int(cruza(*L[n], *L[n], True)[0].sum()):5d}   body {entre(L[n], K):5d}   ' + '   '.join(f'{m} {entre(L[n], L[m])}' for m in g[:i]))
