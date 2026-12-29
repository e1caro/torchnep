# python hojas.py dir name outDir [px=2048] [small=1024] [variants]     name.webp (colour, the soot of the corners in it), name_n.webp, name_r.webp (light, roughness, metal)
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
d, nm, out = sys.argv[1:4]; S = int(sys.argv[4]) if len(sys.argv) > 4 else 2048; T = int(sys.argv[5]) if len(sys.argv) > 5 else 1024; L = {k[:-4]: np.load(f'{d}/{k}').astype(np.float32) for k in os.listdir(d) if k.endswith('.npy')}; n = L['col'].shape[0]; q = n // S; os.makedirs(out, exist_ok=True)
hole = L['col'][..., 3] < 0.5; ix = ndi.distance_transform_edt(hole, return_distances=False, return_indices=True); L = {k: v[..., :3][tuple(ix)] for k, v in L.items()}; dn = lambda a: a.reshape(S, q, S, q, -1).mean((1, 3)); luz = np.clip(ndi.gaussian_filter(L['luz'][..., 0], 1.2), 0, 1)
sv = lambda a, f, k, s: Image.fromarray(np.clip(a[::-1] + 0.5, 0, 255).astype(np.uint8)).resize((s, s), Image.BOX).save(f'{out}/{f}.webp', quality=k, method=6)
for k in L:
    if not k.startswith('col'): continue
    c = np.clip(dn(L[k] * (0.42 + 0.58 * luz)[..., None]), 0, 1); c = np.where(c > 0.0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055, c * 12.92); sv(c * 255, nm + k[3:], 84, S if k == 'col' else T)
N = dn(L['nor'] * 2 - 1); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6; sv(N * 127 + 128, nm + '_n', 86, S); R = dn(L['ras']); R[..., 0] = dn(luz[..., None])[..., 0]; sv(R * 255, nm + '_r', 80, T); print(nm, {f: os.path.getsize(f'{out}/{f}') >> 10 for f in os.listdir(out) if f.startswith(nm)})
