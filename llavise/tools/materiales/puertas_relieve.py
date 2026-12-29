# The door leaves of superficies.py (puertas) as relief to be modelled: python puertas_relieve.py outDir [N=2048]
# writes hojaI.f32, the height in metres of leaf I (0..7; N/2 rows from the foot up, N/4 columns). Then: node puertas_relieve.mjs outDir assets/props/puertas.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from superficies import puertas

out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; os.makedirs(out, exist_ok=True); q = N // 4
H = puertas(N)['H'].astype(np.float32)
for i in range(8):
    y, x = (i // 4) * 2 * q, (i % 4) * q; h = H[y:y + 2 * q, x:x + q]; h = h - np.median(h) if i not in (4, 5) else h
    k = np.pad(h, 1, 'edge'); h = (k[1:-1, 1:-1] * 4 + k[:-2, 1:-1] + k[2:, 1:-1] + k[1:-1, :-2] + k[1:-1, 2:]) / 8      # the grain is the normal map's work: only a breath of smoothing
    h.astype(np.float32).tofile(f'{out}/hoja{i}.f32'); print(i, h.shape, 'mm', round(float(h.min()) * 1000, 1), round(float(h.max()) * 1000, 1), flush=True)
