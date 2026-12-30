# python iguala.py NAME left [how much, 1]      a figure all of one stuff (bronze, stone): the four aligned pictures take the light and colour of the best one (mean and spread in Lab, inside the outline)
import sys, cv2, numpy as np
n, ref = sys.argv[1:3]; q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
def lab(k): a = cv2.imread(f'claras/{n}_{k}.png', -1); m = cv2.erode((a[..., 3] > 200).astype(np.uint8), np.ones((5, 5))) > 0; return a, m, cv2.cvtColor(a[..., :3].astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
_, m, L = lab(ref); M, S = np.median(L[m], 0), L[m].std(0)
for k in ('front', 'left', 'back', 'right'):
    if k == ref: continue
    a, m, L = lab(k); m0, s0 = np.median(L[m], 0), L[m].std(0); g = np.clip(S / s0, 0.6, 1.5); T = (L - m0) * g + M; o = cv2.cvtColor((L * (1 - q) + T * q).astype(np.float32), cv2.COLOR_LAB2BGR); a[..., :3] = np.where((a[..., 3] > 0)[..., None], np.clip(o * 255, 0, 255), a[..., :3]); cv2.imwrite(f'claras/{n}_{k}.png', a); print(n, k, m0.round(1), '->', M.round(1), 'spread', g.round(2))
