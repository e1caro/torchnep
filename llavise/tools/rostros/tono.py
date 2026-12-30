# python tono.py <assets/people> [name,name...]      what the skin must know of the hair that stands on it, written into the hair material of every head with a haircut of pelucas.py (hi/ and phone). Again after a haircut or its picture has changed.
#   tono: its middle tone, linear: js/rostro.js gives it to the hairs painted on the skin
#   raiz: how far each place of brow and temples lies from the edge of the cap that one SEES (the mesh goes on, transparent, and stands off the skin): a grid GW x GH over the picture of the head (u 0-.725, v 0-.3), 255 at the hair, 0 at 25 mm
# env ROSTROS: workshop
import sys, glob, os, json, base64, numpy as np; from pathlib import Path; from scipy.spatial import cKDTree; from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator; from scipy.ndimage import gaussian_filter; sys.path.insert(0, str(Path(__file__).parents[1] / 'molde')); import glb
S = Path(os.environ.get('ROSTROS', 'C:/Users/javic/Apps/llavise-taller/caras')) / 'sal'; GW, GH = 72, 36; NP = dict(float32=np.float32, uint32=np.uint32, int16=np.int16, int8=np.int8, uint8=np.uint8, uint16=np.uint16)
C = json.load(open(S / 'comun.json')); raw = lambda who, k, m: np.fromfile(S / f'{who}.{k}.bin', NP[m[0]])


def tono(im):
    a = np.asarray(im.convert('RGBA').resize((64, 128)), np.float64); q = (a[..., :3] / 255) ** 2.2; q = q[a[..., 3] > 230]; l = q @ [.3, .59, .11]; q = q[l > .12 * np.median(l)]; l = q @ [.3, .59, .11]; i = np.argsort(l)      # no gaps, no ribbons
    return [round(float(x), 4) for x in q[i[int(.3 * len(i)):int(.85 * len(i)) + 1]].mean(0)]


def raiz(n, im):
    J = json.load(open(S / f'{n}.json')); P = json.load(open(S / f'{n}.pelo.json')); f = P['files'] if 'files' in P else None; g = lambda k, t: np.fromfile(S / f'{n}.pelo.{k}.bin', NP[f[k][0]] if f else t)
    p = g('p', np.float32).reshape(-1, 3); uv = g('uv', np.float32).reshape(-1, 2); t = g('i', np.uint32).reshape(-1, 3); t = t[(uv[t][..., 1] < .5).all(1)]      # the cap, not the locks that hang
    al = gaussian_filter(np.asarray(im.convert('RGBA'))[..., 3].astype(np.float32), 3); H, W = al.shape; k = 14; b = np.array([(i, j, k - i - j) for i in range(k + 1) for j in range(k + 1 - i)], np.float32) / k
    q = np.einsum('kb,tbc->tkc', b, p[t]).reshape(-1, 3); u = np.einsum('kb,tbc->tkc', b, uv[t]).reshape(-1, 2); q = q[al[np.clip((u[:, 1] * H).astype(int), 0, H - 1), np.clip((u[:, 0] * W).astype(int), 0, W - 1)] > 140]
    e = np.array(J['eyes']); o = np.array([e[:, 0].mean(), e[:, 1].mean() + .025, e[:, 2].mean() - .085]); un = lambda x: (x - o) / np.linalg.norm(x - o, axis=1, keepdims=True); tree = cKDTree(un(q)[::2])
    hp = raw(n, 'p', J['files']['p']).reshape(-1, 3); hu = raw('comun', 'uv', C['files']['uv']).reshape(-1, 2).astype(np.float64); hu = hu / 65535 if hu.max() > 4 else hu; s = (hu[:, 0] < .75) & (hu[:, 1] < .34)
    gx, gy = np.meshgrid((np.arange(GW)) / (GW - 1) * .725, (np.arange(GH)) / (GH - 1) * .3); at = LinearNDInterpolator(hu[s], hp[s])(gx, gy); no = np.isnan(at[..., 0]); at[no] = NearestNDInterpolator(hu[s], hp[s])(gx[no], gy[no]); at = at.reshape(-1, 3)
    d = tree.query(un(at))[0] * np.linalg.norm(at - o, axis=1); d = np.where(at[:, 1] < e[:, 1].mean() - .02, 1, d); w = np.clip((np.hypot((gx - .3625) / .205, (gy - .24) / .17).ravel() - .84) / .14, 0, 1); w = np.where(gy.ravel() > .24, 1, w * w * (3 - 2 * w))      # a fringe hangs over the brow, it does not grow there
    return np.round(255 * w * np.clip(1 - np.maximum(d - .0006, 0) / .025, 0, 1)).astype(np.uint8).reshape(GH, GW)      # seen from the middle of the head: hair that stands off the skin covers it all the same


if __name__ == '__main__':
    A = sys.argv[1]; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    for f in sorted(glob.glob(A + '/hi/h_*.glb')):
        n = os.path.basename(f)[2:-4]; J, B = glb.read(f); M = [m for m in J['materials'] if m.get('name') == 'hair' and 'brillo' in m.get('extras', {})]
        if not M or only and n not in only: continue
        P = glb.pictures(f); k = J['textures'][M[0]['pbrMetallicRoughness']['baseColorTexture']['index']]; im = P[k.get('name') or next(q for q in P if 'pelo' in q or 'hair' in q)]; t = tono(im); r = raiz(n, im); print(n, t, r.shape, (r == 255).mean().round(2))
        for g in (f, f'{A}/h_{n}.glb'):
            J, B = glb.read(g)
            for m in J['materials']:
                if m.get('name') == 'hair' and 'brillo' in m.get('extras', {}): m['extras'].update(tono=t, raiz=base64.b64encode(r.tobytes()).decode())
            glb.write(g, J, B)
