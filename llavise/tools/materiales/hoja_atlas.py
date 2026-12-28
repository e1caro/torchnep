# Joins the cells of hojas.py:  python hoja_atlas.py dir outDir [cell=512]   ->  hojas.webp (colour and cover) and hojas_n.webp (normal)
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
d, out = sys.argv[1:3]; S = int(sys.argv[3]) if len(sys.argv) > 3 else 512; C = np.zeros((4 * S, 4 * S, 4), np.uint8); N = np.full((4 * S, 4 * S, 3), 128, np.uint8); N[..., 2] = 255
for i in range(16):
    f = f'{d}/hojas_{i:02d}.npz'
    if not os.path.exists(f): continue
    z = np.load(f); a = z['A'][::-1]; c = z['C'][::-1]; n = z['N'][::-1]; j = ndi.distance_transform_edt(a < 150, return_distances=False, return_indices=True); c = c[tuple(j)]; n = n[tuple(j)]; y, x = i // 4 * S, i % 4 * S      # the clear pixels take the colour of the nearest leaf, so that far mips keep no pale edge
    C[y:y + S, x:x + S, :3] = c; C[y:y + S, x:x + S, 3] = a; N[y:y + S, x:x + S] = n
Image.fromarray(C).save(f'{out}/hojas.webp', quality=82, method=6, exact=True, alpha_quality=80); Image.fromarray(N).resize((2 * S, 2 * S), Image.BOX).save(f'{out}/hojas_n.webp', quality=84, method=6)
bg = np.full((4 * S, 4 * S, 3), (176, 186, 200), float); m = C[..., 3:] / 255.0; Image.fromarray((bg * (1 - m) + C[..., :3] * m).astype(np.uint8)).save(f'{d}/ver.jpg', quality=88); print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in ('hojas.webp', 'hojas_n.webp')}, 'KB')
