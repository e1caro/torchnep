# python alinea.py gris/name fotos/name claras/name  sheet.png | sale/v_name      the improved pictures, moved until they lie on ours: first as a whole, then bit by bit; and cut by our outline; where the new figure is smaller than ours its edge is drawn out, so that no grey comes in. RECORTE=0: not cut at all, the new figure keeps its own outline (then the model is made with cut=True). FLUJO=0: only the whole move (straight folds and ribs stay straight)
import sys, os, numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt
g, f, out, src = sys.argv[1:5]; N = 1536; K = ['front', 'left', 'back', 'right']; os.makedirs(os.path.dirname(out), exist_ok=True)
sheet = cv2.imread(src) if src.endswith('.png') else None
def cut(k):
    if sheet is None: im = cv2.imread(f'{src}_{K[k]}.png' if os.path.exists(f'{src}_{K[k]}.png') else f'{g}_{K[k]}.png')
    else: h = sheet.shape[0] // 2; im = sheet[(k >> 1) * h:(k >> 1) * h + h, (k % 2) * h:(k % 2) * h + h]
    return cv2.resize(im, (N, N), interpolation=cv2.INTER_CUBIC)
def lum(im, s=1.2):
    L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32); L = cv2.GaussianBlur(L, (0, 0), s); m = cv2.GaussianBlur(L, (0, 0), 24); d = np.sqrt(cv2.GaussianBlur((L - m) ** 2, (0, 0), 24)) + 4; return np.clip((L - m) / d * 48 + 128, 0, 255)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
for k, n in enumerate(K):
    a = cv2.resize(cv2.imread(f'{g}_{n}.png'), (N, N), interpolation=cv2.INTER_AREA); raw = cv2.resize(cv2.imread(f'{f}_{n}.png', cv2.IMREAD_UNCHANGED), (N, N), interpolation=cv2.INTER_AREA); b = cut(k); A, B = lum(a), lum(b); W = np.eye(2, 3, dtype=np.float32); q = 4
    try:
        s = lambda i: cv2.resize(i, (N // q, N // q), interpolation=cv2.INTER_AREA) / 255; W[:, 2] = 0; _, W = cv2.findTransformECC(s(A), s(B), W, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 120, 1e-6), None, 5); W[:, 2] *= q
        if np.abs(W @ np.array([N / 2, N / 2, 1]) - N / 2).max() > 40: print(n, 'the whole move is nonsense, left out'); W = np.eye(2, 3, dtype=np.float32)
    except cv2.error as e: print(n, 'no whole move'); W = np.eye(2, 3, dtype=np.float32)
    mx, my = W[0, 0] * X + W[0, 1] * Y + W[0, 2], W[1, 0] * X + W[1, 1] * Y + W[1, 2]; first = np.hypot(mx - X, my - Y)[raw[..., 3] > 128]; B1 = cv2.remap(B, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1); D.setPatchSize(16); D.setPatchStride(6); fl = D.calc(A.astype(np.uint8), B1.astype(np.uint8), None); fl = np.clip(fl, -30, 30) * float(os.environ.get('FLUJO', 1))
    tex = cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(A, (0, 0), 2), cv2.CV_32F)), (0, 0), 6) * (raw[..., 3] > 128) + 1e-3; S = 14; wt = cv2.GaussianBlur(tex, (0, 0), S); fl = np.dstack([cv2.GaussianBlur(fl[..., i] * tex, (0, 0), S) / wt for i in (0, 1)])
    x2, y2 = X + fl[..., 0], Y + fl[..., 1]; mx2, my2 = W[0, 0] * x2 + W[0, 1] * y2 + W[0, 2], W[1, 0] * x2 + W[1, 1] * y2 + W[1, 2]; r = cv2.remap(b, mx2, my2, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    if os.environ.get('RECORTE') == '0': cv2.imwrite(f'{out}_{n}.png', np.dstack([r, np.full((N, N), 255, np.uint8)])); print(n, 'whole, moved', round(float(np.median(first)), 1), 'px'); continue
    lab = cv2.cvtColor(r.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); e = cv2.cvtColor(b.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); bg = np.median(np.concatenate([e[:10].reshape(-1, 3), e[-10:].reshape(-1, 3)]), 0); io = raw[..., 3] > 128; near = cv2.dilate((~io).astype(np.uint8), np.ones((3, 3)), iterations=22) > 0
    grey = (np.linalg.norm(lab - bg, axis=2) < 7).astype(np.uint8); grey = cv2.morphologyEx(grey, cv2.MORPH_OPEN, np.ones((3, 3))); _, lb = cv2.connectedComponents(np.where(io & (grey == 0), 0, 1).astype(np.uint8)); out_ = np.isin(lb, np.unique(lb[~io])) & (lb > 0) & near & io; bad = cv2.dilate(out_.astype(np.uint8), np.ones((5, 5))) > 0; bad |= ~io; _, at = edt(bad, return_indices=True); r = r[at[0], at[1]]; r[~io & (raw[..., 3] == 0)] = 180; print(n, 'grey at the edge drawn over:', int((bad & io).sum()), 'px')
    m = raw[..., 3] > 200; c0, c1, c2 = [float(np.corrcoef(A[m], v[m])[0, 1]) for v in (B, B1, lum(r))]; print(f'{n:6} whole move {np.median(first):.1f} px, then {np.median(np.hypot(*fl[m].T)):.1f} px; likeness {c0:.3f} -> {c1:.3f} -> {c2:.3f}'); cv2.imwrite(f'{out}_{n}.png', np.dstack([r, raw[..., 3]]))
