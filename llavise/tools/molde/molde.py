# python molde.py model.glb,other.glb box.json,other.json pin/piece out      the shape of a made model (or of several, the closest look first), laid on a piece of the game: normal map (tangent) and how far each point would move
import sys, json, numpy as np, trimesh
from scipy.spatial import cKDTree
fs, boxes, pin, out = sys.argv[1:5]; N = 2048; u = lambda g: np.fromfile(g, np.uint16).reshape(N, N, 4).astype(np.float32) / 65535
def one(f, box, p, q):
    b = json.load(open(box)); C, S = np.array(b['centre']), b['size']; m = trimesh.load(f, force='mesh', process=False); V, F = np.asarray(m.vertices) * S + C, np.asarray(m.faces); VN = np.asarray(m.vertex_normals)
    tri = V[F]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; NN, PP = np.concatenate([VN, n]), np.concatenate([V, tri.mean(1)]); T = cKDTree(PP)
    d, i = T.query(p, k=8, workers=-1); a = np.einsum('nkc,nc->nk', NN[i], q); w = np.exp(-(d / (0.0006 + d[:, :1])) ** 2) * np.clip(a - 0.2, 0, None) * (d < 0.02); s = w.sum(1); nn = np.einsum('nk,nkc->nc', w, NN[i]); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
    off = np.einsum('nk,nk->n', w, np.einsum('nkc,nc->nk', PP[i] - p[:, None], q)) / np.maximum(s, 1e-9); lo, hi = b.get('cut') or [-9, 9]; edge = np.clip((np.minimum(p[:, 1] - lo, hi - p[:, 1]) - 0.012) / 0.035, 0, 1); good = (s > 0.05) * edge; print(f, 'found', (s > 0.05).mean().round(3), 'moves mm', np.percentile(off[good > 0] * 1000, [2, 25, 50, 75, 98]).round(2) if (good > 0).any() else ''); return nn, off, good
pos, nor = u(pin + '_pos.u16'), u(pin + '_nor.u16'); ok = pos[..., 3] > 0.5; P, Q = pos[..., :3] * 4 - 2, nor[..., :3] * 2 - 1; Q /= np.linalg.norm(Q, axis=-1, keepdims=True) + 1e-9; p, q = P[ok], Q[ok]
sn, so, sw = np.zeros_like(p), np.zeros(len(p)), np.zeros(len(p))
for f, b in zip(fs.split(','), boxes.split(',')): nn, off, w = one(f, b, p, q); w = w * np.clip(1 - sw, 0, 1); sn += nn * w[:, None]; so += off * w; sw += w
good = sw > 0.02; O, NO, GO = np.zeros((N, N), np.float32), Q.copy(), np.zeros((N, N), bool); O[ok] = np.where(good, so / np.maximum(sw, 1e-6), 0); t = NO[ok]; t[good] = (sn[good] / (np.linalg.norm(sn[good], axis=1, keepdims=True) + 1e-9)); NO[ok] = t; GO[ok] = good; np.savez_compressed(out, off=O.astype(np.float16), nor=(NO * 127).astype(np.int8), good=GO)
