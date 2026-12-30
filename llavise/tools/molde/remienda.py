# python remienda.py <garment> <old garment .glb> cx0,cy0,cx1,cy1 box box …      (boxes in thousandths of the picture)
# TELA=<other garment> takes the clean piece from another garment of the same cloth (both PC and phone file of sale/listo).
# Where the photograph invented something on a cloth (a belt, stitches, a ripple), that box gets the weave of a clean piece of the same cloth (the first box) on its mean tone, and the relief the garment had before. Edges are soft. PC and phone files; the first run keeps <garment>_antes.glb.
import os, sys, glb, subprocess, shutil, tempfile, numpy as np; from pathlib import Path; from PIL import Image; from scipy.ndimage import gaussian_filter as G
n, old = sys.argv[1], glb.pictures(sys.argv[2]); B = [[int(v) / 1000 for v in a.split(',')] for a in sys.argv[3:]]; oldn = [v for k, v in old.items() if k.endswith('_n')][0].convert('RGB'); rnd = np.random.default_rng(3)
def weave(H, N, box):                                             # quilting of random pieces of the clean box, high frequencies only
    x0, y0, x1, y1 = [int(v * N) for v in box]; p = H[y0:y1, x0:x1]; h, w = p.shape[:2]; k = min(h, w) * 2 // 3; out = np.zeros_like(H); W = np.zeros(H.shape[:2] + (1,)); r = np.hanning(k + 2)[1:-1]; win = np.outer(r, r)[..., None]
    for y in range(-k // 2, N, k // 2):
        for x in range(-k // 2, N, k // 2):
            a, b = rnd.integers(0, h - k + 1), rnd.integers(0, w - k + 1); Y0, X0, Y1, X1 = max(y, 0), max(x, 0), min(y + k, N), min(x + k, N); s = (slice(Y0 - y, Y1 - y), slice(X0 - x, X1 - x)); out[Y0:Y1, X0:X1] += p[a:a + k, b:b + k][s] * win[s]; W[Y0:Y1, X0:X1] += win[s] ** 2
    return out / np.sqrt(np.maximum(W, 1e-3))
for d in ('ropa', 'ropa/movil'):
    F = Path(f'sale/listo/{d}/{n}.glb'); keep = Path(f'sale/{n}_{d.replace("/", "_")}_antes.glb'); keep.exists() or shutil.copyfile(F, keep); P = glb.pictures(keep); Q = glb.pictures(f"sale/listo/{d}/{os.environ['TELA']}.glb") if 'TELA' in os.environ else P; D = Path(tempfile.mkdtemp()); a = [sys.executable, 'mete.py', str(keep), str(D / 'o.glb'), 'q=90']
    for end, key in (('_m', 'map'), ('_n', 'normal')):
        K = [k for k in P if k.endswith(end)]
        if not K: continue
        im = P[K[0]]; A = np.asarray(im.convert('RGBA'), float); N = im.size[0]; M = np.zeros((N, N)); s = N / 1024
        for x0, y0, x1, y1 in B[1:]: M[int(y0 * N):int(y1 * N), int(x0 * N):int(x1 * N)] = 1
        M = np.clip(G(M, 7 * s) * 2 - .5, 0, 1)[..., None]; C = A[..., :3]; S = C if Q is P else np.asarray([v for k, v in Q.items() if k.endswith(end)][0].convert('RGB').resize((N, N), Image.LANCZOS), float); H = S - np.stack([G(S[..., i], 9 * s) for i in range(3)], -1); x0, y0, x1, y1 = [int(v * N) for v in B[0]]
        base = np.asarray(oldn.resize((N, N), Image.LANCZOS), float) if end == '_n' else np.broadcast_to(S[y0:y1, x0:x1].reshape(-1, 3).mean(0), C.shape)
        O = np.clip(C * (1 - M) + (base + weave(H, N, B[0])) * M, 0, 255); o = np.concatenate([O, A[..., 3:]], -1).astype(np.uint8); Image.fromarray(o if im.mode == 'RGBA' else o[..., :3]).save(D / f'{key}.png'); a.append(f'{key}={D / (key + ".png")}')
        if d == 'ropa': Image.fromarray(o[..., :3]).resize((1000, 1000)).save(f'v_remienda{end}.jpg')
    r = subprocess.run(a, capture_output=True, text=True); assert r.returncode == 0, r.stderr; shutil.copyfile(D / 'o.glb', F); print(d, keep.stat().st_size // 1000, '->', F.stat().st_size // 1000, 'KB')
