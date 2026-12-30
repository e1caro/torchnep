# python tanda.py name[:front,left] ...     the four pictures of each, one by one; one that has moved away from ours is tried again, held closer; the best stays. sale/x_NAME_VIEW.png, claras/NAME_VIEW.png (laid on ours) and a sheet, sale/h_NAME.jpg
import sys, os, json, subprocess as sp, cv2, numpy as np
import pix; from pathlib import Path
from tareas import edits, VIEW
HERE = Path(__file__).parent; os.chdir(HERE); os.makedirs('claras', exist_ok=True)
TRY = [t for t in ((41, 0.95), (42, 0.92), (43, 0.88), (44, 0.84)) if t[1] <= float(os.environ.get('HOLD', 1))]      # HOLD=0.92 python tanda.py ...  starts closer to ours
def crop(n, k, o):
    """What is drawn of the figure fills the picture: a small head in a big empty one comes back bigger than it was. Returns the place of the cut."""
    a = cv2.imread(f'fotos/{n}_{k}.png', cv2.IMREAD_UNCHANGED)[..., 3]; g = cv2.imread(f'gris/{n}_{k}.png'); y, x = np.where(a > 8); S = min(int(max(np.ptp(x), np.ptp(y)) * 1.16) + 8, len(a)); at = [int(np.clip((v.min() + v.max()) / 2 - S / 2, 0, len(a) - S)) for v in (x, y)]
    cv2.imwrite(o, cv2.resize(g[at[1]:at[1] + S, at[0]:at[0] + S], (1536, 1536), interpolation=cv2.INTER_CUBIC)); return at, S
def back(n, k, f, cutout, o):
    (x, y), S = cutout; g = cv2.imread(f'gris/{n}_{k}.png'); g[:] = 180; im = cv2.imread(f); g[y:y + S, x:x + S] = cv2.resize(im, (S, S), interpolation=cv2.INTER_AREA if S < len(im) else cv2.INTER_CUBIC); cv2.imwrite(o, g)
def like(n, k, f, cutout):
    N = 512; (x, y), S = cutout; r = lambda f, *m: cv2.resize(cv2.imread(f, *m)[y:y + S, x:x + S], (N, N), interpolation=cv2.INTER_AREA); m = r(f'fotos/{n}_{k}.png', cv2.IMREAD_UNCHANGED)[..., 3] > 128; G = lambda v, s: cv2.GaussianBlur(v, (0, 0), s)
    def lum(im): L = G(cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32), 1.2); d = L - G(L, 12); return d / (np.sqrt(G(d * d, 12)) + 3)
    a, b = r(f'gris/{n}_{k}.png'), cv2.resize(cv2.imread(f), (N, N), interpolation=cv2.INTER_AREA); A, B = lum(a), lum(b); c = max(float(np.corrcoef(A[m], np.roll(B, (y, x), (0, 1))[m])[0, 1]) for y in (-4, -2, 0, 2, 4) for x in (-4, -2, 0, 2, 4))
    lab = cv2.cvtColor(b, cv2.COLOR_BGR2LAB).astype(np.float32); bg = np.median(np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3)]), 0); s = np.linalg.norm(lab - bg, axis=2) > 16; ring = cv2.dilate(m.astype(np.uint8), np.ones((17, 17))) > 0; out = float((s & ~ring).sum() / m.sum()); return c - 1.5 * out, c, out
info = pix.get('/object_info')
for a in sys.argv[1:]:
    n, _, only = a.partition(':'); like_ = os.environ.get('LIKE') and f'sale/z_{n}_{os.environ["LIKE"]}.png'      # NAME:front,back  only those; LIKE=left: with that side, already made, as a second picture to follow
    for k in (only.split(',') if only else VIEW):
        o = f'sale/x_{n}_{k}.png'
        if Path(o).exists() and not only: continue            # those asked for by name are made again
        best = (-9, None); cutout = crop(n, k, f'sale/_c_{n}_{k}.png')
        for seed, hold in TRY:
            t = edits(n, '_t', seed, hold, [k], like=like_)[0]; t['images'][0] = f'sale/_c_{n}_{k}.png'
            if not pix.edit(info, t): continue
            f = f'sale/x_{n}_t_{k}.png'; s = like(n, k, f, cutout); print(n, k, seed, hold, 'like', [round(v, 2) for v in s], flush=True)
            if s[0] > best[0]: best = (s[0], Path(f).read_bytes())
            Path(f).unlink()
            if s[1] > 0.42 and s[2] < 0.05: break
        if best[1]: Path(f'sale/z_{n}_{k}.png').write_bytes(best[1]); back(n, k, f'sale/z_{n}_{k}.png', cutout, o)
    if not all(Path(f'sale/x_{n}_{k}.png').exists() for k in VIEW): continue
    r = sp.run([sys.executable, 'alinea.py', f'gris/{n}', f'fotos/{n}', f'claras/{n}', f'sale/x_{n}'], capture_output=True, text=True); print(r.stdout, r.stderr[-500:], flush=True)
    sp.run([sys.executable, 'hoja.py', f'sale/h_{n}.jpg', '4', '760', *[f'sale/x_{n}_{k}.png' for k in VIEW], *[f'claras/{n}_{k}.png' for k in VIEW]])
