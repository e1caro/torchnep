# python lava.py sereno_abrigo 0.6     stains of the photograph on a cloth, made weaker: what is darker or lighter over a hand's breadth goes back towards the cloth's own tone; weave, seams and small folds stay
import sys, glb, subprocess, shutil, tempfile, numpy as np; from pathlib import Path; from PIL import Image; from scipy.ndimage import gaussian_filter as G
n, k = sys.argv[1], float(sys.argv[2])
for d in ('ropa', 'ropa/movil'):
    F = Path(f'sale/listo/{d}/{n}.glb')
    if not F.exists(): continue
    keep = Path(f'sale/{n}_{d.replace("/", "_")}_antes.glb'); keep.exists() or shutil.copyfile(F, keep); P = glb.pictures(keep); print(d, {q: (v.size, v.mode) for q, v in P.items()}); K = [q for q in P if q.endswith('_m')]; im = P[K[0]]; A = np.asarray(im.convert('RGBA'), float); s = im.size[0] / 1024; C = A[..., :3]; L = np.log(C.mean(-1) + 6); lo, hi = G(L, 9 * s), G(L, 110 * s); O = np.clip((C + 6) * np.exp(-(lo - hi) * k)[..., None] - 6, 0, 255); A[..., :3] = O
    T = Path(tempfile.mkdtemp()); (Image.fromarray(A.astype(np.uint8)) if im.mode == 'RGBA' else Image.fromarray(O.astype(np.uint8))).save(T / 'c.png'); r = subprocess.run([sys.executable, 'mete.py', str(keep), str(T / 'o.glb'), f"map={T / 'c.png'}", 'q=90', f'lado={im.size[0]}'], capture_output=True, text=True); assert r.returncode == 0, r.stderr; shutil.copyfile(T / 'o.glb', F); print(F.stat().st_size, keep.stat().st_size)
