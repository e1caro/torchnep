# python espejo.py NAME [right]        one side (right) from the other, for a figure that is the same on both: the aligned picture turned over and laid in our outline. sale/x_NAME_left2.png, if there is one, is the left picture without what only that side has (a medal)
import sys, os, shutil, subprocess as sp, cv2, numpy as np
from scipy.ndimage import distance_transform_edt as edt
n = sys.argv[1]; to = sys.argv[2] if len(sys.argv) > 2 else 'right'; of = {'right': 'left', 'left': 'right'}[to]; t = f'sale/x_{n}_{of}2.png'; f = f'claras/{n}_{of}.png'
if os.path.exists(t): shutil.copy(t, f'sale/x_espejo_{of}.png'); sp.run([sys.executable, 'alinea.py', f'gris/{n}', f'fotos/{n}', 'claras/espejo', 'sale/x_espejo'], check=True, stdout=sp.DEVNULL); f = f'claras/espejo_{of}.png'
a = cv2.imread(f, -1)[:, ::-1]
if a[..., 3].min() == 255: cv2.imwrite(f'claras/{n}_{to}.png', a); sys.exit(print(n, 'turned over whole'))
m = cv2.resize(cv2.imread(f'fotos/{n}_{to}.png', -1)[..., 3], a.shape[1::-1], interpolation=cv2.INTER_AREA); far, at = edt(cv2.erode((a[..., 3] > 200).astype(np.uint8), np.ones((3, 3))) == 0, return_indices=True); o = a[at[0], at[1]]; o[..., 3] = m
print(n, 'made up at the edge:', round(float((far[m > 128] > 2).mean()), 3)); o[m == 0, :3] = cv2.imread(f'claras/{n}_{to}.png', -1)[0, 0, :3]; cv2.imwrite(f'claras/{n}_{to}.png', o)
