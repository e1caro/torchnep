# python puertas_hoja.py workDir assetsDir      valla.npz + valla_luz.npy -> valla.webp (colour), valla_n.webp (normal), valla_r.webp (light, roughness, metal), and the small ones in s/
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'materiales'))
import numpy as np
from PIL import Image
from ruido import normales
d, out = sys.argv[1:3]; z = np.load(f'{d}/valla.npz'); H = z['H']; N = H.shape[0]; C = z['C'].astype(np.float32) / 255; A = np.load(f'{d}/valla_luz.npy'); A = np.clip(A / np.quantile(A, .85), 0, 1); up = np.asarray(Image.fromarray(A.astype(np.float32)).resize((N, N), Image.BICUBIC)).clip(0, 1); os.makedirs(out + '/s', exist_ok=True)
baja = lambda a, n: np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((n, n), Image.BOX)) for i in range(a.shape[2])], -1)
sv = lambda a, f, q: Image.fromarray(np.clip(a[::-1] + .5, 0, 255).astype(np.uint8)).save(f'{out}/{f}.webp', quality=q, method=6, use_sharp_yuv=True)
lin = C ** 2.2 * (.42 + .58 * up)[..., None]; nn = normales(H, 6.0 / N); r = np.stack([up * 255, z['R'], z['M']], -1)
for n, nr, sub in ((2048, 1024, ''), (1024, 512, 's/')):
    sv(baja(lin, n) ** (1 / 2.2) * 255, sub + 'valla', 84); m = (baja(nn, n) - 128) / 127; m /= np.linalg.norm(m, axis=-1, keepdims=True); sv(m * 127 + 128, sub + 'valla_n', 86); sv(baja(r, nr), sub + 'valla_r', 84)
print({f: os.path.getsize(f'{out}/{f}.webp') // 1024 for f in ('valla', 'valla_n', 'valla_r', 's/valla', 's/valla_n', 's/valla_r')})
