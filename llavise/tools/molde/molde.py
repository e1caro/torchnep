# python molde.py model.glb centre,x,y,z,size pin name out      the shape of a made model, laid on a piece of the game: normal map (tangent) and how far each point would move
import sys, json, numpy as np, trimesh
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from PIL import Image
f, box, pin, out = sys.argv[1:5]; N = 2048; b = json.load(open(box)); C, S = np.array(b['centre']), b['size']
u = lambda g: np.fromfile(g, np.uint16).reshape(N, N, 4).astype(np.float32) / 65535
def world(f):
    m = trimesh.load(f, force='mesh', process=False); v = np.asarray(m.vertices); print('model', len(v), 'points', len(m.faces), 'faces, box', v.min(0).round(3), v.max(0).round(3)); return v * S * 1.0 + C, np.asarray(m.faces), np.asarray(m.vertex_normals)
if __name__ == '__main__':
    V, F, VN = world(f); pos, nor = u(pin + '_pos.u16'), u(pin + '_nor.u16'); ok = pos[..., 3] > 0.5; P, Q = pos[..., :3] * 4 - 2, nor[..., :3] * 2 - 1; Q /= np.linalg.norm(Q, axis=-1, keepdims=True) + 1e-9
    tri = V[F]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; T = cKDTree(np.concatenate([V, tri.mean(1)])); NN = np.concatenate([VN, n]); PP = np.concatenate([V, tri.mean(1)])
    p, q = P[ok], Q[ok]; d, i = T.query(p, k=8, workers=-1); a = np.einsum('nkc,nc->nk', NN[i], q); w = np.exp(-(d / (0.0006 + d[:, :1])) ** 2) * np.clip(a - 0.2, 0, None) * (d < 0.02); s = w.sum(1); nn = np.einsum('nk,nkc->nc', w, NN[i]); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
    off = np.einsum('nk,nk->n', w, np.einsum('nkc,nc->nk', PP[i] - p[:, None], q)) / np.maximum(s, 1e-9); good = s > 0.05; print('found', good.mean().round(3), 'moves mm', np.percentile(off[good] * 1000, [2, 25, 50, 75, 98]).round(2))
    O, NO = np.zeros((N, N), np.float32), Q.copy(); O[ok] = np.where(good, off, 0); t = NO[ok]; t[good] = nn[good]; NO[ok] = t; np.savez_compressed(out, off=O.astype(np.float16), nor=(NO * 127).astype(np.int8), good=(lambda z: (z.__setitem__(ok, good), z)[1])(np.zeros((N, N), bool)))
