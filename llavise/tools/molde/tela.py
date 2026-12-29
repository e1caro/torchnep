# python tela.py pin_dir/piece garment.glb out.png [keep=0.85]    the colour of a garment from the improved pictures: the light taken out, our own hue (keep: how much of it), what is no cloth of that zone (a hand, a patch sewn over it) left out, and what no picture sees made from the seen cloth of the same zone
import sys, json, numpy as np, cv2; sys.path.insert(0, '.'); import glb
from PIL import Image
from scipy import ndimage as nd
pin, src, out = sys.argv[1:4]; o = dict(x.split('=') for x in sys.argv[4:]); keep, N = float(o.get('keep', 0.85)), 2048; u = lambda f: np.fromfile(f, np.uint16).reshape(N, N, 4).astype(np.float32) / 65535
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055); lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); Y = np.float32([0.2126, 0.7152, 0.0722])
n, r, l, p = (u(f'{pin}_{k}.u16') for k in ('new', 'raw', 'luz', 'pos')); J, _ = glb.read(src); telas = J['meshes'][0]['extras']['telas']; g = json.load(open(pin + '_geo.json'))
uv, zo, ix = np.float32(g['uv'][1]).reshape(-1, 2), (np.float32(g['prenda'][1]).reshape(-1, g['prenda'][0])[:, 2] * 15.9375).astype(int), np.int64(g['index']).reshape(-1, 3)
Z = np.full((N, N), -1, np.int16); pts = np.round((uv[ix] * N - 0.5) * 16).astype(np.int32); zt = np.median(zo[ix], 1).astype(int)
for t, z in zip(pts, zt): cv2.fillConvexPoly(Z, t, int(z), 8, 4)
ins = p[..., 3] > 0.5; far = nd.distance_transform_edt(Z < 0, return_distances=False, return_indices=True); Z = Z[far[0], far[1]]
w0 = np.clip(n[..., 3] * 4 / 0.05, 0, 1) * ins; n, r, l = n[..., :3], r[..., :3], l[..., :3]; m = w0 > 0.5; sh = np.maximum(l @ Y, 0.02) / 0.5; sh /= np.median(sh[m]); A, O = n / sh[..., None], r / sh[..., None]; C, W = np.zeros_like(A), np.zeros((N, N), np.float32); rng = np.random.default_rng(1)
for z in np.unique(Z):
    t, on = telas[z] if z < len(telas) else telas[0], Z == z; aim = lin(np.float32([int(t['color'][i:i + 2], 16) / 255 for i in (0, 2, 4)])); q = on & (w0 > 0.6)
    if q.sum() < 400 or (w0 > 0.6)[on & ins].mean() < 0.3 or str(z) in o.get('no', ''): C[on] = aim; print(z, t['tela'], t['color'], 'left as it was'); continue
    c, co = np.median(A[q], 0), np.median(O[q], 0); lum, h = A @ Y, A / (A.sum(-1, keepdims=True) + 1e-5); d = np.abs(h - c / c.sum()).sum(-1); lr = lum / (c @ Y); bad = on & ((d > (0.2 if t['tela'] != 'saten' else 0.12)) | (lr < 0.3) | (lr > 2.6)); bad = nd.binary_dilation(nd.binary_opening(bad, iterations=1), iterations=7)
    w = w0 * on * ~bad; w = np.minimum(w, np.clip(nd.distance_transform_edt(w > 0.02) / 8, 0, 1)); k = lambda a, s: cv2.GaussianBlur(a * (w[..., None] if a.ndim == 3 else w), (0, 0), s) / ((G(w, s) + 1e-4)[..., None] if a.ndim == 3 else G(w, s) + 1e-4)
    big = k(A, 70); a = A * (np.clip(c / np.maximum(big, 1e-3), 0.4, 2.5) ** 0.75) * (aim / np.maximum(c, 1e-3)) ** keep; a *= (aim @ Y) ** 0.9 * (c @ Y) ** 0.1 / max(np.median((a @ Y)[q & (w > 0.5)]), 1e-3)      # evenly lit, and our own colour as its middle
    mid = np.median(a[w > 0.5], 0) if (w > 0.5).any() else aim; C += np.where(on[..., None], a * w[..., None] + mid * (1 - w[..., None]), 0); W += w; print(z, t['tela'], t['color'], 'seen', round(float((w > 0.5)[on & ins].mean()), 3), 'left out', round(float(bad[on & ins].mean()), 3), 'colour', mid.round(3), 'ours', aim.round(3))
a = (srgb(C).clip(0, 1) * 255 + 0.5).astype(np.uint8); Image.fromarray(a).save(out); cv2.imwrite(pin + '_zonas.png', (Z * 40 + 20).astype(np.uint8)); np.save(pin + '_W.npy', (W * 255).astype(np.uint8))
