# From the carved surfaces to the maps of the game:  python empaqueta.py dir outDir NAME:SIZE[:SIZE_ORM] ...
# NAME.webp  the colour; NAME_n.webp  the normal (OpenGL); NAME_r.webp  red the height (or the mask of the flakes), green the roughness,
# blue the light of the sky (or the metal, where there is metal); the sheet of the joiner has light, roughness, metal. Row 0 of a file is the TOP of the tile, as in any picture.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from ruido import normales, sst
d, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); tot = 0


def baja(a, n):
    q = a.shape[0] // n
    if q > 1: a = a.reshape(n, q, n, q, *a.shape[2:]).mean((1, 3))
    return a


def guarda(a, f, q, sharp=False):
    im = Image.fromarray(np.clip(a[::-1] + 0.5, 0, 255).astype(np.uint8)); im.save(f, quality=q, method=6, use_sharp_yuv=sharp); return os.path.getsize(f)


for spec in sys.argv[3:]:
    p = spec.split(':'); name = p[0]; n = int(p[1]); nr = int(p[2]) if len(p) > 2 else n // 2; z = np.load(f'{d}/{name}.npz'); H = z['H']; N = H.shape[0]; W = float(z['W']); C = z['C'].astype(np.float32)
    A = np.load(f'{d}/{name}_luz.npy') if os.path.exists(f'{d}/{name}_luz.npy') else np.ones((N, N), np.float32); A = np.clip(A / np.quantile(A, 0.9), 0, 1)
    up = np.asarray(Image.fromarray(A).resize((N, N), Image.BICUBIC)) if A.shape[0] != N else A
    lin = (C / 255) ** 2.2 * (0.45 + 0.55 * np.clip(up, 0, 1))[..., None]      # part of the shade of the joints goes in the colour: the sun does not wipe it out
    col = baja(lin, n) ** (1 / 2.2) * 255; nn = baja(normales(H, W / N), n)
    nn = (nn - 128) / 127; nn /= np.linalg.norm(nn, axis=-1, keepdims=True); nn = nn * 127 + 128
    lo, hi = np.quantile(H, 0.002), np.quantile(H, 0.998); h = np.clip((H - lo) / (hi - lo), 0, 1); r3 = np.stack([up * 255, z['R'], z['M']], -1).astype(np.float32) if name == 'puertas' else np.stack([z['m'] if 'm' in z else h * 255, z['R'], z['M'] if 'M' in z else up * 255], -1).astype(np.float32)
    s = guarda(col, f'{out}/{name}.webp', 84, True) + guarda(nn, f'{out}/{name}_n.webp', 88, True) + guarda(baja(r3, nr), f'{out}/{name}_r.webp', 86, True); tot += s; print(f'{name} {n}/{nr} {s // 1024} KB  relief {(hi - lo) * 1000:.1f} mm  mean {col.reshape(-1, 3).mean(0).round().astype(int).tolist()}', flush=True)
print('total', tot // 1024, 'KB')
