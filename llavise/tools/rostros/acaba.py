"""Step 4: a person's shape on the mesh of the game: points, normals, eyes of our own, what the shader wants to know of each point, bones.
    from acaba import Persona;  p = Persona('espe'): p.P (n,3) mm, p.N, p.fP p.fN the same on the whole mesh (for pictures), p.lod[i]"""
import sys
from amolda import body, nearest, ring, unit
from comun import *
from malla import EC, R0, profile

EYE0 = {}


def centres(I, V, f):
    """Middle of each ball: ICT's own middle, carried along."""
    o = []
    for (a, b), c in zip(((21451, 22221), (23021, 23791)), ([31.1645, 36.0158, 79.823], [-31.1645, 36.0158, 79.823])):
        m = I.mean[a:b]; q = V[a:b]; k = np.linalg.norm(q - q.mean(0)) / np.linalg.norm(m - m.mean(0)); o.append((q.mean(0) + (np.array(c) - m.mean(0)) @ f['R'].T * k, k))
    return o


class Persona:
    def __init__(s, name, I=None):
        z = np.load(TALLER + '/malla.npz'); s.z = z; f = np.load(f'{TALLER}/forma/{name}.npz'); s.name = name; s.fem = fem(name); V = f['V'].astype(float); s.V = V; s.o = f['o']; s.s = float(f['s']); s.cierre = f['cierre']; s.I = I = I or Ict(); s.m, s.nb = int(z['m']), int(z['nb']); s.ojos = centres(I, V, f)
        at = lambda a, b, t: V[a] * (1 - t)[:, None] + V[b] * t[:, None]; s.fP = at(z['fa'], z['fb'], z['ft']); s.use = z['use']; s.lod = [z[f'lod{i}'] for i in range(5)]; same = z['same']
        ri, rc, rn, rw = ring(s.fem); s.ri = ri; s.rc = (rc - s.o) * 1000; fr = np.flatnonzero(z['ft'] > 0); new = np.full(len(s.fP), -1); new[s.use] = np.arange(s.m)
        key = {tuple(k): i for i, k in enumerate(np.round(np.c_[z['a'], z['b'], z['t'] * 1e4][ri], 0).astype(int).tolist())}      # exactly on the edge
        s.edge = np.zeros(len(s.fP), bool); gap = 0
        for j in fr:
            k = key.get(tuple(np.round([z['fa'][j], z['fb'][j], z['ft'][j] * 1e4], 0).astype(int)))
            if k is not None: gap = max(gap, np.linalg.norm(s.fP[j] - s.rc[k])); s.fP[j] = s.rc[k]; s.edge[j] = True
        s.gap = gap; P = s.fP; s.parts = {k[5:]: z[k] for k in z.files if k.startswith('fina_')}; N = np.zeros((same.max() + 1, 3)); first = np.zeros(same.max() + 1, int); first[same[::-1]] = np.arange(len(same))[::-1]
        for k in s.parts:      # smooth across the seams of the picture
            T = s.parts[k]; n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
            for i in range(3): np.add.at(N, same[T[:, i]], n)
        N = unit(N)[same]
        B, Bn = body(s.fem); w = step(22, 2, dist(P, s.rc)) * (P[:, 1] < -120); T = body_tris(s.fem); near = np.flatnonzero(w > 0); c, t, b = nearest((B - s.o) * 1000, T, P[near]); q = unit((Bn[T[t]] * b[..., None]).sum(1)); N[near] = unit(N[near] * (1 - w[near])[:, None] + q * w[near][:, None]); s.fN = N
        EP, EN = [], []
        for i, (c, k) in enumerate(s.ojos): g = np.array([1, 1, 1]) if i == 0 else np.array([-1, 1, 1]); EP.append(c + z['ball_p'] * k * g); EN.append(z['ball_n'] * g)
        s.P = np.concatenate([s.fP[s.use]] + EP); s.N = np.concatenate([N[s.use]] + EN); s.uv = z['uv']; s.first = first

    def eye_rest(s, c=1):
        """How deep the lids go into the ball (mm, worst), at rest."""
        o = []
        for (c, k) in s.ojos: p = s.V[:9409] - c; r = np.linalg.norm(p, axis=1); q = (r < 24) & (p[:, 2] > 4); th = np.arccos(np.clip(p[q][:, 2] / r[q], -1, 1)); o.append((profile(th) * k - r[q]).max())
        return o

    def clay(s, i=0):
        T = s.lod[i]; e = T.min(1) >= s.m; m = np.zeros(len(T), int); c = s.uv[T].mean(1); r = np.linalg.norm(c - EC[:2], axis=1) / EC[2]; m[e] = np.where(r[e] < .5, 2, 1); m[~e & (c[:, 0] > .7275) & (c[:, 1] > .47)] = 4; m[~e & (c[:, 0] > .7275) & (c[:, 1] > .7525)] = 3; m[(c[:, 0] < .72) & (c[:, 1] > .725)] = 4; return s.P, T, m


def dist(P, Q):
    from scipy.spatial import cKDTree
    return cKDTree(Q).query(P)[0]


@lru_cache(None)
def body_tris(sex): return glb(f"{os.environ.get('CUERPOS', os.path.expanduser('~/Apps/llavise-tools/out/cuerpos/base'))}/{'espe' if sex else 'ortiz'}.glb")['cuerpo_debajo']['indices']


if __name__ == '__main__':
    o = {}
    for n in sys.argv[1].split(','): p = Persona(n); print(n, 'edge off by', round(p.gap, 2), 'mm; lids in the ball', np.round(p.eye_rest(), 2)); o[n] = p.clay(0); o[n + '_b'] = (np.concatenate([p.P, (body(p.fem)[0] - p.o) * 1000]), np.concatenate([p.lod[0], body_tris(p.fem) + len(p.P)]), np.r_[p.clay(0)[2], np.full(len(body_tris(p.fem)), 4)])
    save_clay(f'{TALLER}/acaba.npz', **o)
