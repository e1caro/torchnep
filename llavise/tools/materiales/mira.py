# A quick look at a surface under a low sun, without the game:  python mira.py out.jpg dir NAME[,NAME] [copies=2] [size=900]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from ruido import normales
out, d, names = sys.argv[1:4]; rep = int(sys.argv[4]) if len(sys.argv) > 4 else 2; size = int(sys.argv[5]) if len(sys.argv) > 5 else 900; T = []
for n in names.split(','):
    z = np.load(f'{d}/{n}.npz'); H = z['H']; N = H.shape[0]; px = float(z['W']) / N; nn = (normales(H, px) - 128) / 127; L = np.array([-0.62, 0.5, 0.6]); L = L / np.linalg.norm(L); V = np.array([0, 0, 1.0]); h = L + V; h /= np.linalg.norm(h); a = (z['C'] / 255) ** 2.2; ao = z['A'][..., None] / 255 if 'A' in z else 1.0
    r = z['R'][..., None] / 255; dif = np.clip(nn @ L, 0, 1)[..., None]; e = 2 / np.maximum(r ** 4, 1e-3) - 1; sp = np.clip(nn @ h, 0, 1)[..., None] ** np.clip(e, 1, 400) * (e + 8) / 60 * 0.04; I = a * (dif * 1.55 * np.array([1, .95, .86]) + 0.42 * np.array([.8, .9, 1.1]) * ao) + sp * dif; I = np.clip(I, 0, 1) ** (1 / 2.2)
    im = Image.fromarray((np.tile(I[::-1], (rep, rep, 1)) * 255).astype(np.uint8)); T.append(im.resize((size, size), Image.LANCZOS))
c = min(3, len(T)); S = Image.new('RGB', (size * c, size * -(-len(T) // c)))
for i, t in enumerate(T): S.paste(t, (i % c * size, i // c * size))
S.save(out, quality=88)
