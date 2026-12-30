# python regla.py part out.png az,az,.. x0 x1 y0 y1 points_per_mm grid_mm      a made model seen straight (no perspective) from any side, in colour and in clay, with a ruler over it (millimetres; x along the picture)
import sys, json, os, numpy as np, cv2, struct, io
from PIL import Image
src = open('ata.py', encoding='utf-8').read(); exec(src[src.index('def glb'):src.index('def clip')])
name = sys.argv[1]; box = json.load(open(f'fotos/{name}.json')); V, N, U, F, p = glb(f'sale/m_{name}.glb'); V = V * box['size'] + np.array(box['centre']); painted = f'sale/p_{name}.png'; col = np.array(Image.open(painted).convert('RGB') if os.path.exists(painted) and 'RAW' not in os.environ else p['color'])[..., ::-1]; S = len(col)
x0, x1, y0, y1, k, g = [float(v) for v in sys.argv[4:10]]; W, H = int((x1 - x0) * 1000 * k), int((y1 - y0) * 1000 * k); out = []
def view(az, V=V, N=N, U=U, F=F):
    a = np.radians(az); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); v, n = V @ R.T, N @ R.T; q = np.stack([(v[:, 0] - x0) * 1000 * k, (y1 - v[:, 1]) * 1000 * k], 1); t = v[F]; f = F[(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 2] > 0) & (t[:, :, 0].max(1) > x0) & (t[:, :, 0].min(1) < x1) & (t[:, :, 1].max(1) > y0) & (t[:, :, 1].min(1) < y1)]
    # points spread over every triangle, the nearest one wins
    a_ = q[f]; e1, e2 = a_[:, 1] - a_[:, 0], a_[:, 2] - a_[:, 0]; area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; m = np.ceil(area * 3).astype(int) + 3; i = np.repeat(np.arange(len(f)), m); r = np.random.default_rng(0).random((len(i), 2)); s = np.sqrt(r[:, 0]); b = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1); tt = f[i]
    at = np.einsum('nk,nkc->nc', b, q[tt]).astype(int); z = (b * v[tt, 2]).sum(1); ok = (at[:, 0] >= 0) & (at[:, 0] < W) & (at[:, 1] >= 0) & (at[:, 1] < H); at, z, tt, b = at[ok], z[ok], tt[ok], b[ok]; o = np.argsort(z); C, G = np.full((H, W, 3), 90, np.uint8), np.full((H, W, 3), 90, np.uint8); uv = np.einsum('nk,nkc->nc', b, U[tt]); C[at[o, 1], at[o, 0]] = col[(uv[o, 1] * S - .5).round().astype(int).clip(0, S - 1), (uv[o, 0] * S - .5).round().astype(int).clip(0, S - 1)]; sh = np.clip(np.einsum('nk,nkc->nc', b, n[tt]) @ np.array([-.45, .5, .74]), 0, 1) * 225 + 15; G[at[o, 1], at[o, 0]] = sh[o, None]; return C, G
def rule(im):
    for x in np.arange(np.ceil(x0 * 1000 / g) * g, x1 * 1000, g): c = int((x - x0 * 1000) * k); cv2.line(im, (c, 0), (c, H), (255, 255, 0), 1); cv2.putText(im, f'{x:.0f}', (c + 2, 12), 0, .4, (0, 0, 255), 1)
    for y in np.arange(np.ceil(y0 * 1000 / g) * g, y1 * 1000, g): c = int((y1 * 1000 - y) * k); cv2.line(im, (0, c), (W, c), (255, 255, 0), 1); cv2.putText(im, f'{y:.0f}', (2, c - 2), 0, .4, (0, 0, 255), 1)
    return im
if __name__ == '__main__':
    for az in sys.argv[3].split(','): c, m = view(float(az)); out.append(np.vstack([rule(c), rule(m)]))
    cv2.imwrite(sys.argv[2], np.hstack(out))
