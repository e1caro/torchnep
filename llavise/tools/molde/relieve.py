# python relieve.py pin/piece molde.npz ours_n.png out_n.png [keep=0.35] [big=1]     the shape of the made model as the piece's own normal map (as in glTF: green up), over ours where the model says nothing
import sys, numpy as np, cv2
from PIL import Image
pin, mol, ours, out = sys.argv[1:5]; o = dict(x.split('=') for x in sys.argv[5:]); keep, N = float(o.get('keep', 0.35)), 2048
u = lambda k: np.fromfile(f'{pin}_{k}.u16', np.uint16).reshape(N, N, 4).astype(np.float32) / 65535; unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
pos, nor = u('pos'), u('nor'); ok = pos[..., 3] > 0.5; P, Q = pos[..., :3] * 4 - 2, unit(nor[..., :3] * 2 - 1); M = np.load(mol); G, W = unit(M['nor'].astype(np.float32)), M['good'].astype(np.float32) * ok
# directions of the picture on the piece: along the columns, and up the rows; only between points of one island (a jump is a seam)
def along(ax):
    a, b = np.roll(P, -2, ax), np.roll(P, 2, ax); d = a - b; l = np.linalg.norm(d, axis=-1); j = ok & np.roll(ok, -2, ax) & np.roll(ok, 2, ax) & (l < 0.03) & (l > 1e-7); return unit(cv2.GaussianBlur(unit(d) * j[..., None], (0, 0), 6)), j
T, a = along(1); B, b = along(0); T = unit(T - Q * (T * Q).sum(-1, keepdims=True)); side = np.sign((np.cross(Q, T) * -B).sum(-1, keepdims=True)); U = np.cross(Q, T) * side; fine = ok & (np.abs(side[..., 0]) > 0)
to = lambda n: np.dstack([(n * T).sum(-1), (n * U).sum(-1), (n * Q).sum(-1)])
E = np.asarray(Image.open(ours).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255 * 2 - 1; E[..., 2] = np.sqrt(np.clip(1 - (E[..., :2] ** 2).sum(-1), 0.02, 1))
g = to(G); m = (W > 0) & fine & (g[..., 2] > 0.25)
if 'zonas' in o: m &= np.isin(cv2.imread(pin + '_zonas.png', 0) // 40, [int(c) for c in o['zonas'].split(',')])      # only on these cloths
if o.get('malo'):      # what the picture shows there is not this cloth (something hangs over it, or was made up): nor is its shape
    m &= cv2.imread(pin + '_malo.png', 0) < 128
    v = np.load(pin + '_W.npy') > 60; v = cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0      # and only what the pictures see: under another piece, the made shape is that of the piece above
    st = np.linalg.norm(P - np.roll(P, 1, 1), axis=-1); st = float(np.median(st[ok & (st > 1e-6) & (st < 0.02)])); e = int(np.clip(0.014 / st, 3, 24)); hid = cv2.morphologyEx((ok & ~v).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); m &= v & (cv2.dilate(hid, np.ones((2 * e + 1, 2 * e + 1), np.uint8)) == 0)      # nor a finger's breadth from it: the step to the piece above
    off = M['off'].astype(np.float32); m &= np.abs(off - np.median(off[m])) < 0.02 if m.any() else m
    # small or ragged pieces of it show as patches: only what fills a hand's breadth, with soft edges
    k = int(np.clip(0.03 / st, 5, 40)); m = cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))) > 0; m &= ok; print('point', round(st * 1000, 2), 'mm, edge', e, 'open', k)
else: st, v = 0.0012, ok
f = lambda a, s: cv2.GaussianBlur(a * m, (0, 0), s) / (cv2.GaussianBlur(m.astype(np.float32), (0, 0), s) + 1e-4)
for i, n in enumerate('xy'): p, q = f(g[..., i], 5) - f(g[..., i], 60), f(E[..., i], 5) - f(E[..., i], 60); print(n, 'agrees with ours', round(float(np.corrcoef(p[m], q[m])[0, 1]), 3), 'strength ours', round(float(q[m].std()), 3), 'made', round(float(p[m].std()), 3))
w = np.clip(cv2.GaussianBlur(cv2.erode(m.astype(np.float32), np.ones((9, 9))), (0, 0), 12) * 1.5 - 0.5, 0, 1)[..., None]; s = lambda a: a / np.maximum(a[..., 2:], 0.2)
hi = s(E)[..., :2] - np.dstack([f(s(E)[..., i], 5) for i in (0, 1)]); a = s(g)[..., :2]; a = (a - float(o.get('flat', 0.7)) * np.dstack([f(a[..., i], 70) for i in (0, 1)])) * float(o.get('deep', 1)) + keep * hi; q = np.linalg.norm(a, axis=-1, keepdims=True); a = a / np.maximum(q, 1e-6) * np.tanh(q / 1.6) * 1.6      # the lie of the whole piece is its own mesh's business
part = float((w[..., 0] > 0.5)[ok & v].mean()) if (ok & v).any() else 0; w = w if part > 0.35 else w * 0; print('of what is seen, by the made shape', round(part, 3), '' if part > 0.35 else 'too little: left out')      # a few bulges here and there look like dents
S = a * w + s(E)[..., :2] * (1 - w)
# the fine folds, seams and stitches come from the picture itself: under even light what lies deeper is darker
Y = np.float32([0.2126, 0.7152, 0.0722]); n = u('new'); n = n[..., :3] @ Y; vis = (v & ok).astype(np.float32); l = np.log(np.maximum(n, 0.004)); l = l - np.log(np.maximum(u('raw')[..., :3] @ Y, 0.004)) if o.get('dibujo') else l
gv = lambda x, q: cv2.GaussianBlur(x * vis, (0, 0), q) / (cv2.GaussianBlur(vis, (0, 0), q) + 1e-3); h = np.clip(gv(l, max(1.3, 0.0009 / st)) - gv(l, 0.022 / st), -0.35, 0.25) * float(o.get('foto', 0.0033)) / st
vv = np.clip(cv2.GaussianBlur(cv2.erode(vis, np.ones((7, 7))), (0, 0), 3) * 1.4 - 0.4, 0, 1); dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; F = np.dstack([-dx, dy]) * vv[..., None]; q = np.linalg.norm(F, axis=-1, keepdims=True); F = F / np.maximum(q, 1e-6) * np.tanh(q / 0.7) * 0.7
if 'zonas' in o: F *= np.isin(cv2.imread(pin + '_zonas.png', 0) // 40, [int(c) for c in o['zonas'].split(',')])[..., None]
print('from the picture', round(float(np.linalg.norm(F, axis=-1)[vv > 0.5].mean()), 3) if (vv > 0.5).any() else 0); S = S + F
r = np.dstack([S, np.ones((N, N))]); r = unit(r); print('covered', round(float((w[..., 0] > 0.5)[ok].mean()), 3))
Image.fromarray(((r * 0.5 + 0.5).clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(out)
