# python rellena.py pinta/folk1m gentem_capa [pliegue=0.5]     what no picture saw of a garment (a flat patch in its colour) goes on with the cloth that was seen: weave and wear made up from its own pieces, the same in the relief, and no edge between both. pliegue: how much stays of the folds that the photograph left painted
import sys, json, subprocess, numpy as np, cv2; sys.path.insert(0, '.'); from pathlib import Path; from PIL import Image
pin, g = Path(sys.argv[1]), sys.argv[2]; o = dict(x.split('=') for x in sys.argv[3:]); fold = float(o.get('pliegue', 0.5)); im = Image.open(pin / f'{g}_c.png')
if im.mode == 'RGBA': sys.exit(print(g, 'has a dye of its own: left'))
C = np.asarray(im, np.float32); N = C.shape[0]; Z = cv2.resize(cv2.imread(str(pin / f'{g}_zonas.png'), 0), (N, N), interpolation=cv2.INTER_NEAREST) // 40; R = np.asarray(Image.open(pin / f'{g}_nn.png').convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 127.5 - 1; R = R[..., :2] / np.maximum(R[..., 2:], 0.15); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); rng = np.random.default_rng(7)
J = json.load(open(pin / f'{g}_geo.json')); uv, ix = np.float32(J['uv'][1]).reshape(-1, 2), np.int64(J['index']).reshape(-1, 3); IN = np.zeros((N, N), np.uint8); [cv2.fillConvexPoly(IN, t, 1, 8, 4) for t in np.round((uv[ix] * N - 0.5) * 16).astype(np.int32)]; IN = IN > 0
u = cv2.cvtColor(C.astype(np.uint8), cv2.COLOR_RGB2GRAY); K = np.ones((9, 9), np.uint8); flat = (cv2.dilate(u, K).astype(int) - cv2.erode(u, K)) <= 2; flat = cv2.morphologyEx(flat.astype(np.uint8), cv2.MORPH_OPEN, np.ones((13, 13), np.uint8)) > 0; L = np.log(C + 8); O, S = L.copy(), R.copy()
q = np.abs(L.mean(-1) - G(L.mean(-1), 2)); q = G(q, 4); bare = q < 0.35 * np.median(q[IN & ~flat]) if (IN & ~flat).any() else flat; bare = cv2.dilate(cv2.morphologyEx(bare.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)), np.ones((7, 7), np.uint8)) > 0      # seen, but with no weave in it: not worth copying
def made(D, ok, r, on, bare):      # a cloth from pieces of D: squares of side 2r taken where all is seen and nothing is folded, laid side by side with soft joints, each turned over or not
    dt = cv2.distanceTransform(np.pad(ok, 1).astype(np.uint8), cv2.DIST_L2, 5)[1:-1, 1:-1]; e = (D[..., :3].mean(-1) ** 2) * ok; e = G(e.astype(np.float32), r * 0.7) / (G(ok.astype(np.float32), r * 0.7) + 1e-3); q = (dt > r * 1.42) & (e > 0); n = cv2.boxFilter(bare.astype(np.float32), -1, (2 * r, 2 * r)); q &= n < 0.004 if (q & (n < 0.004)).sum() > 1200 else n < 0.03; q &= e < np.percentile(e[q], 45) if q.any() else q; ys, xs = np.nonzero(q)
    if len(ys) < 1200: return None
    w = np.clip((1 - np.abs(np.linspace(-1, 1, 2 * r))) * 3.2, 0, 1); w = np.sin(np.outer(w, w) * np.pi / 2); A, B = np.zeros_like(D), np.zeros((N, N), np.float32); st = int(r * 1.62)
    for y in range(0, N, st):
        for x in range(0, N, st):
            if not on[y:y + 2 * r, x:x + 2 * r].any(): continue
            i = rng.integers(len(ys)); q = D[ys[i] - r:ys[i] + r, xs[i] - r:xs[i] + r]; a, b = rng.integers(0, 2, 2)
            if a: q = q[:, ::-1] * np.float32([1, 1, 1, -1, 1])
            if b: q = q[::-1] * np.float32([1, 1, 1, 1, -1])
            h, k = min(2 * r, N - y), min(2 * r, N - x); A[y:y + h, x:x + k] += (q * w[..., None])[:h, :k]; B[y:y + h, x:x + k] += (w ** 2)[:h, :k]
    return A / np.sqrt(np.maximum(B, 0.05))[..., None]
for z in np.unique(Z):
    on = Z == z; hole = on & flat; al = round(float((hole & IN).sum() / max(1, (on & IN).sum())), 2); ok = on & ~(cv2.dilate(hole.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0); ok = cv2.erode(ok.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    if hole.sum() < 300 or ok.sum() < 6000: print(z, 'as it was', al); continue
    f = ok.astype(np.float32); med = np.median(L[ok], 0); k = lambda a, s, m=0.0: (G(a * f[..., None], s) + 1e-3 * m) / (G(f, s) + 1e-3)[..., None]; fine = L - k(L, 10, med); lo = np.zeros_like(L); W = np.zeros((N, N, 1), np.float32)
    for s, e in ((10, .5), (28, .3), (70, .15), (180, .05)): t = G(f, s)[..., None] ** 1.5 * e * (1 - W) + 1e-7; lo += k(L, s, med) * t; W += t
    lo = med + (lo / W - med) * fold; dt = cv2.distanceTransform(np.pad(ok, 1).astype(np.uint8), cv2.DIST_L2, 5).max(); r = int(min(dt / 1.5, 64)); hi = np.dstack([L - k(L, 5, med), R - k(R, 4)])
    if r < 14: print(z, 'too little seen', al); continue
    q = np.percentile(np.abs(hi[ok]), 98, 0); hi = np.clip(hi, -q, q); T = made(hi, ok, r, on, bare); few = T is None; T = np.zeros_like(hi) if few else T; w = np.clip(G(f, 7) * 1.6 - 0.6, 0, 1)[..., None]; h = np.sqrt(1 - w ** 2); O = np.where(on[..., None], lo + fine * w + T[..., :3] * h, O); e = np.clip(G(hole.astype(np.float32), 5) * 1.5 - 0.25, 0, 1)[..., None]; S = np.where(on[..., None], S + T[..., 3:] * e, S); print(z, 'filled', al, 'plain: too little to copy' if few else f'pieces of {2 * r}')
o1, o2 = pin / f'{g}_c2.png', pin / f'{g}_n2.png'; Image.fromarray((np.exp(O) - 8).clip(0, 255).round().astype(np.uint8)).save(o1); n = np.dstack([S, np.ones((N, N))]); n /= np.linalg.norm(n, axis=-1, keepdims=True); Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(o2)
D = o.get('a', 'sale/listo'); Path(f'{D}/ropa/movil').mkdir(parents=True, exist_ok=True)
if o.get('mete', '1') == '1':
    for f, a in ((f'sale/listo/ropa/{g}.glb', [[f'map={o1}', f'normalMap={o2}', 'q=88']]), (f'sale/listo/ropa/movil/{g}.glb', [[f'normalMap={o2}', 'q=80', 'lado=1024'], [f'map={o1}', 'q=78', 'lado=512']])):
        for i, x in enumerate(a): t = f.replace('sale/listo', D, 1); r = subprocess.run([sys.executable, 'mete.py', t if i else f, t, *x], capture_output=True, text=True); print(r.stdout.strip() or r.stderr[-300:])
