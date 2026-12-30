# python pelo.py mateo_cabeza [bottom of the hair, share of the head's height]      paints short combed hair over the ribbons of our own hair in the four pictures (gris/NAME_*.png; the first ones are kept in gris/NAME_*_antes.png), so that the painter starts from hair
import sys, os, numpy as np, cv2
n = sys.argv[1]
for k in ('front', 'left', 'back', 'right'):
    f, f0 = f'gris/{n}_{k}.png', f'gris/{n}_{k}_antes.png'
    if not os.path.exists(f0): os.replace(f, f0)
    im = cv2.imread(f0).astype(np.float32); H, W = im.shape[:2]; a = cv2.imread(f'fotos/{n}_{k}.png', cv2.IMREAD_UNCHANGED); a = cv2.resize(a[..., 3], (W, H)) > 128; ys, xs = np.where(a); top = ys.min(); hsv = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2HSV); sat = cv2.GaussianBlur(hsv[..., 1].astype(np.float32), (0, 0), 2)
    # skin is the only thing with colour: the hair is what has none above the line where the stone of the neck starts
    skin = a & (sat > 88); sy, sx = np.where(skin); face_low = np.percentile(sy, 99); h = face_low - top; low = top + h * {'front': 0.52, 'back': 0.86}.get(k, 0.80); hair = a & ~skin & (np.arange(H)[:, None] < low); q, lab, st, _ = cv2.connectedComponentsWithStats(hair.astype(np.uint8)); hair = lab == 1 + np.argmax(st[1:, 4]); hair = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((41, 41)));
    hair = (hair > 0) & a; back_ = {'left': 1, 'right': -1}.get(k, 0); hy, hx = np.where(hair); cx = (hx.min() + hx.max()) / 2; crown = np.array([cx + back_ * 0.16 * (hx.max() - hx.min()), top + (0.10 if k != 'back' else 0.16) * h]); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); dx, dy = X - crown[0], (Y - crown[1]) * 1.0; r = np.hypot(dx, dy) + 1; dx, dy = dx / r, dy / r
    dy = dy + 0.55 * np.clip(r / h, 0, 1); rng = np.random.default_rng(3); wob = cv2.GaussianBlur(rng.normal(size=(H, W)).astype(np.float32), (0, 0), 16); wob = wob / wob.std() * 0.30; c, s = np.cos(wob), np.sin(wob); dx, dy = dx * c - dy * s, dx * s + dy * c; r = np.hypot(dx, dy) + 1e-6; dx, dy = (dx / r).astype(np.float32), (dy / r).astype(np.float32)
    def comb(noise, L):
        out = noise.copy(); px, py, qx, qy = X.copy(), Y.copy(), X.copy(), Y.copy()
        for i in range(L):
            u, v = cv2.remap(dx, px, py, 1), cv2.remap(dy, px, py, 1); px, py = (px + u).astype(np.float32), (py + v).astype(np.float32); u, v = cv2.remap(dx, qx, qy, 1), cv2.remap(dy, qx, qy, 1); qx, qy = (qx - u).astype(np.float32), (qy - v).astype(np.float32); out += cv2.remap(noise, px, py, 1) + cv2.remap(noise, qx, qy, 1)
        return out / out.std()
    fine, lock = comb(cv2.GaussianBlur(rng.normal(size=(H, W)).astype(np.float32), (0, 0), 0.9), 16), comb(cv2.GaussianBlur(rng.normal(size=(H, W)).astype(np.float32), (0, 0), 5), 22); L0 = cv2.GaussianBlur(np.where(hair, im.mean(2), 0).astype(np.float32), (0, 0), 30) / (cv2.GaussianBlur(hair.astype(np.float32), (0, 0), 30) + 1e-3)
    shade = np.clip(L0 / max(np.median(L0[hair]), 1), 0.7, 1.25) * (1 + 0.07 * fine + 0.10 * lock); grey = np.clip(0.55 + 0.20 * fine + 0.12 * lock, 0, 1)[..., None]; col = (np.array([52, 60, 70]) * (1 - grey) + np.array([140, 146, 152]) * grey) * shade[..., None]
    edge = cv2.GaussianBlur((cv2.erode(hair.astype(np.uint8), np.ones((5, 5)))).astype(np.float32), (0, 0), 2.5); edge = edge * (1 + 0.25 * fine * (edge < 0.9)); w = np.clip(edge, 0, 1)[..., None] * a[..., None]; cv2.imwrite(f, np.clip(im * (1 - w) + col * w, 0, 255).astype(np.uint8)); print(k, int(hair.sum()), 'points of hair')
