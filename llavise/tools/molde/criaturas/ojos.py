# python ojos.py mateo_cabeza out.png [x0 x1 y0 y1 points_per_mm]      the made face seen straight from in front (no perspective), with our own eyes drawn over it in lines
import sys, json, numpy as np, cv2, struct, io
from PIL import Image; import pule
src = open('ata.py', encoding='utf-8').read(); exec(src[src.index('def glb'):src.index('def clip')])
name = sys.argv[1]; box = json.load(open(f'fotos/{name}.json')); V, N, U, F, p = glb(f'sale/m_{name}.glb'); V = V * box['size'] + np.array(box['centre'])
x0, x1, y0, y1, k = [float(v) for v in sys.argv[3:8]] if len(sys.argv) > 3 else (-0.06, 0.06, 1.55, 1.63, 10)
keep = ((V[F][:, :, 0] > x0 - .01) & (V[F][:, :, 0] < x1 + .01) & (V[F][:, :, 1] > y0 - .01) & (V[F][:, :, 1] < y1 + .01) & (V[F][:, :, 2] > 0.03)).all(1); F = F[keep]; print(len(F), 'triangles in sight')
W, H = int((x1 - x0) * 1000 * k), int((y1 - y0) * 1000 * k); col = np.array(p['color'])[..., ::-1]; S = len(col); Z = np.full((H, W), -9.0); C = np.zeros((H, W, 3), np.uint8); NN = np.zeros((H, W, 3))
q = np.stack([(V[:, 0] - x0) * 1000 * k, (y1 - V[:, 1]) * 1000 * k], 1)
for t in F:
    a = q[t]; lo = np.floor(a.min(0)).astype(int).clip(0); hi = np.ceil(a.max(0)).astype(int); hi = np.minimum(hi, [W - 1, H - 1])
    if (hi < lo).any(): continue
    X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (a[1, 0] - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (a[1, 1] - a[0, 1])
    if abs(d) < 1e-9: continue
    v = ((X - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (Y - a[0, 1])) / d; w = ((a[1, 0] - a[0, 0]) * (Y - a[0, 1]) - (X - a[0, 0]) * (a[1, 1] - a[0, 1])) / d; u = 1 - v - w; ok = (u > -.01) & (v > -.01) & (w > -.01); z = u * V[t[0], 2] + v * V[t[1], 2] + w * V[t[2], 2]; ok &= z > Z[Y, X]
    if not ok.any(): continue
    y_, x_ = Y[ok], X[ok]; Z[y_, x_] = z[ok]; uv = u[ok][:, None] * U[t[0]] + v[ok][:, None] * U[t[1]] + w[ok][:, None] * U[t[2]]; C[y_, x_] = col[(uv[:, 1] * S - .5).round().astype(int).clip(0, S - 1), (uv[:, 0] * S - .5).round().astype(int).clip(0, S - 1)]; NN[y_, x_] = u[ok][:, None] * N[t[0]] + v[ok][:, None] * N[t[1]] + w[ok][:, None] * N[t[2]]
sh = np.clip(NN @ np.array([-.45, .5, .74]), 0, 1); G = (np.repeat(sh[..., None], 3, 2) * 235).astype(np.uint8); np.savez('v_ojos.npz', Z=Z, C=C, N=NN, at=[x0, y1, k])
M = json.load(open(f"fotos/{name.split('_')[0]}_malla.json")); np.save('v_ojos_zm.npy', Z)
def lines(im):
    P = np.array(M['P']).reshape(-1, 3); I = np.array(M['I']).reshape(-1, 3); W_ = np.array(M['W']).reshape(-1, 4); J_ = np.array(M['J']).reshape(-1, 4); lid = np.isin(J_, [M['bones'].index(b) for b in ('lidL', 'lidR') if b in M['bones']]) * W_; lid = lid.sum(1) > 0.01; im = im.copy()
    for t in I[lid[I].any(1)]: cv2.polylines(im, [np.stack([(P[t, 0] - x0) * 1000 * k, (y1 - P[t, 1]) * 1000 * k], 1).round().astype(int)], True, (0, 255, 0), 1)
    return im
cv2.imwrite(sys.argv[2], np.vstack([C, lines(C), G]))
