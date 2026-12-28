# Puts flat shoes on the women's bodies: python calza.py <orig> <out> [name,name]
import sys, shutil
from PIL import Image
from zapatos import *
RIG = Rig('f'); A = RIG['L Foot']; f = RIG['L Toe0'] - A; YAW = np.arctan2(f[0], f[2]); FW = np.array([np.sin(YAW), 0, np.cos(YAW)]); OUT = np.array([np.cos(YAW), 0, -np.sin(YAW)])
def world(p, sg): q = np.array([A[0], 0, A[2]]) + p[..., :1] * FW + p[..., 1:2] * np.array([0, 1, 0]) + p[..., 2:] * OUT; q[..., 0] *= sg; return q
def turn(n, sg): q = n[..., :1] * FW + n[..., 1:2] * np.array([0, 1, 0]) + n[..., 2:] * OUT; q[..., 0] *= sg; return q
def local(P, sg): q = P * [sg, 1, 1] - [A[0], 0, A[2]]; return np.stack([q @ FW, q[:, 1], q @ OUT], -1)
def weights(p, sg):
    s, y = p[:, 0], p[:, 1]; toe = st(A2B - .024, A2B + .022, s) * st(.115, .085, y); calf = st(.092, .172, y - .34 * s); L = 'L' if sg > 0 else 'R'; J = np.zeros((len(p), 4), int); W = np.zeros((len(p), 4)); J[:, 0] = RIG.id[L + ' Foot']; J[:, 1] = RIG.id[L + ' Toe0']; J[:, 2] = RIG.id[L + ' Calf']; W[:, 1] = toe; W[:, 2] = calf * (1 - toe); W[:, 0] = 1 - W[:, 1] - W[:, 2]; return J, W
A2B = float(np.hypot(f[0], f[2]))

LOOK = {   # body: kind, cut of the leg, how it is painted (left, right), wall colours
    'b_jacket': dict(kind='bota', cut=.170, paint=lambda p, sg: leather(p, (78, 53, 37), 3), wall={}, opening=((.0445, -.0520), .0395, .20)),
    'b_guatine': dict(kind='zapatilla', cut=.070, paint=lambda p, sg: slipper(p, 4), wall=dict(base=(52, 44, 38), welt=(60, 50, 42), thread=(120, 104, 84), lug=False), opening=((.0570, -.0520), .0335, .092)),
    'b_luto': dict(kind='zapato', cut=.070, two=True, paint=lambda p, sg: leather(p, (66, 20, 24) if sg < 0 else (112, 84, 30), 6 + sg, boot=False, lace=(60, 52, 44) if sg < 0 else (150, 44, 40), light=(140, 96, 84) if sg < 0 else (168, 146, 96), wear=1.15), wall=dict(welt=(70, 52, 36)), opening=((.0570, -.0520), .0335, .092)),
    'b_hombreras': dict(kind='comodo', cut=0, nu=13, m=22, paint=lambda p, sg: loafer(p, (30, 29, 34), 7), wall=dict(base=(24, 23, 24), welt=(38, 34, 34), thread=(70, 62, 56), lug=False), opening=((.0570, -.0520), .0335, .092)),
    'b_maestra': dict(kind='comodo', cut=.082, paint=lambda p, sg: loafer(p, (44, 34, 30), 8, light=(130, 108, 88)), wall=dict(base=(30, 25, 22), welt=(46, 36, 30), thread=(84, 68, 52), lug=False), opening=((.0585, -.0545), .0350, .090)),
}
def free(busy, w, h, x0=0, x1=1, used=None):
    """The place for a w x h patch that keeps farthest from what is busy, or None."""
    S = busy.shape[0]; I = np.pad(busy.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1); ok = I[h:, w:] - I[:-h, w:] - I[h:, :-w] + I[:-h, :-w] == 0; ok[:, :int(x0 * S)] = False; ok[:, max(0, int(x1 * S) - w):] = False
    if not ok.any(): return None
    from scipy.ndimage import distance_transform_edt as e; y, x = np.unravel_index(e(np.pad(ok, 1))[1:-1, 1:-1].argmax(), ok.shape); return int(x), int(y)

UL = [-1, -.35, .4, 1.2, 2.3, 3.7, 5.1, 6.4, 7.5, 8.5, 9.4, 10.2, 11.0, 12.2, 14.0]
def place(old, busy, look, S):
    """Where the pictures go: upper(s), wall, tread, lace."""
    R = {}; B = busy.copy()
    def put(n, sizes, x0=0, x1=1):
        for w, h in sizes:
            at = free(B, w, h, x0, x1)
            if at: R[n] = (*at, w, h); B[at[1]:at[1] + h + 6, max(0, at[0] - 6):at[0] + w + 6] = True; return
        raise SystemExit('no room for ' + n)
    U = [(round(a * S / 2048), round(b * S / 2048)) for a, b in ((288, 540), (288, 480), (276, 420), (264, 400), (256, 360), (240, 340), (224, 320), (208, 300), (190, 280), (176, 260))]; k = S / 2048
    put('upperR', U, 0, .5)
    if look.get('two'): put('upperL', U, .5, 1)
    else: R['upperL'] = R['upperR']
    W = [(int(w * k), int(h * k)) for w, h in ((300, 44), (280, 42), (240, 40), (200, 38), (170, 36))]; put('wall', W, 0 if not look.get('two') else 0, 1); put('tread', [(int(w * k), int(h * k)) for w, h in ((72, 190), (64, 170), (56, 150), (48, 130))]); put('lace', [(int(w * k), int(h * k)) for w, h in ((64, 24), (48, 20))]); return R

def shoe_mesh(S, R, px, sg, dense=False, nu=15, m=26):
    """The pieces of one shoe with their place on the picture (pixels / px)."""
    G = []; top = S.n - 1; vr = [r for r in UL if r < top - 3.2] + [top - 3.0, top - 2, top - 1.15, top - .4, top] if not dense else None
    v = S.r2v(np.array(vr)) if not dense else np.linspace(0, 1, 190); u = np.linspace(0, 1, nu) if not dense else np.linspace(0, 1, 121); u = np.concatenate([[0], u[1:-1], [1]]); U, V = np.meshgrid(u, v); P = S.surf(U, V).reshape(-1, 3); F = grid(len(u), len(v)); x, y, w, h = R['upperL' if sg > 0 else 'upperR']; uv = np.stack([x + .5 + U.ravel() * (w - 1), y + .5 + V.ravel() * (h - 1)], -1) / px; y3 = P[:, 1][F]; s3 = P[:, 0][F]; r3 = S.v2r(V.ravel())[F]; keep = ~((y3 < S.top(s3) - .0015).all(1) & (r3.max(1) < 12)); G.append((P, F[keep], uv, 1))
    rows, o = S.sole(m if not dense else 150, dense); m2 = rows.shape[1]; x, y, w, h = R['wall']; lo, hi = o[:, 0].min(), o[:, 0].max(); fx = (rows[..., 0] - lo) / (hi - lo); ring = lambda a, b: np.concatenate([np.column_stack([np.arange(m2), (np.arange(m2) + 1) % m2, (np.arange(m2) + 1) % m2 + m2]), np.column_stack([np.arange(m2), (np.arange(m2) + 1) % m2 + m2, np.arange(m2) + m2])])
    top_ = S.top(rows[..., 0]); low_ = S.low(rows[..., 0]); hh = np.clip((top_ - rows[..., 1]) / np.maximum(top_ - low_, .002), 0, 1); at = lambda i, vv: np.column_stack([x + .5 + np.clip(fx[i], 0, 1) * (w - 1), y + .5 + vv * (h - 1)]) / px
    cut = [(0, 1), (1, len(rows) - 2 if dense else len(rows) - 2), ]; nb = len(rows)
    G.append((rows[:2].reshape(-1, 3), ring(0, 1), np.concatenate([at(0, np.full(m2, .02)), at(1, np.full(m2, .28))]), 2))
    wr = rows[1:nb - 1] if dense else rows[1:]; Q = wr.reshape(-1, 3); T = np.concatenate([at(1 + i, .32 + .66 * hh[1 + i]) for i in range(len(wr))]); G.append((Q, np.concatenate([ring(0, 1) + i * m2 for i in range(len(wr) - 1)]), T, 3))
    x, y, w, h = R['tread']; b = rows[nb - 2] if dense else rows[-1]; mid = b[:, 2].copy(); g = lambda p: np.column_stack([x + .5 + np.clip(p[:, 2] / .110 + .5, 0, 1) * (w - 1), y + .5 + np.clip((p[:, 0] - lo) / (hi - lo), 0, 1) * (h - 1)]) / px    # the tread: a strip across, from heel to toe
    n = m2; order = np.argsort(b[:, 0]); i0 = int(b[:, 0].argmin()); i1 = int(b[:, 0].argmax()); a = [(i0 + i) % n for i in range((i1 - i0) % n + 1)]; c = [(i0 - i) % n for i in range((i0 - i1) % n + 1)]; F = []; i = j = 0
    while i < len(a) - 1 or j < len(c) - 1:
        if j >= len(c) - 1 or (i < len(a) - 1 and b[a[i + 1], 0] <= b[c[j + 1], 0]): F.append((a[i], a[i + 1], c[j])); i += 1
        else: F.append((a[i], c[j + 1], c[j])); j += 1
    F = np.array([t for t in F if len(set(t)) == 3]); G.append((b.copy(), F, g(b), 4))
    if dense and S.K['facing']: G += laces3(S, R, px)
    out = []
    for P, F, uv, k in G:                                                                       # faces look out
        n = fnormals(P, F); c = P[F].mean(1); ref = c - np.column_stack([np.clip(c[:, 0], -.02, .15), np.full(len(c), .05), np.zeros(len(c))]) if k < 4 else None; ref = np.array([[0, 1., 0]]) if k == 2 else np.array([[0, -1., 0]]) if k == 4 else ref
        if k == 5: flip = np.zeros(len(F), bool)
        elif k == 1:                                                                            # the lining looks in: one way for the whole grid
            flip = np.full(len(F), ((n * ref).sum(1) * (c[:, 1] < .1)).sum() < 0)
        else: flip = (n * ref).sum(1) < 0
        F = F.copy(); F[flip] = F[flip][:, ::-1]; N = vnormals(P, F); Pw, Nw = world(P, sg), turn(N, sg); F = F[:, ::-1] if sg * np.sign(np.linalg.det(np.stack([FW, [0, 1, 0], OUT]))) < 0 else F; J, W = weights(P, sg); out.append(dict(pos=Pw, nrm=Nw, uv=uv, F=F, J=J, W=W, kind=k))
    return out

def laces3(S, R, px): return []

def dress(name, src, dst, scale=1.3):
    L = LOOK[name]; p = load(f'{src}/{name}', 'body'); c = np.asarray(Image.open(f'{src}/{name}/body_c.png').convert('RGB')).astype(np.float32); nm = np.asarray(Image.open(f'{src}/{name}/body_n.png').convert('RGB')).astype(np.float32); px = c.shape[0]; y = p.pos[:, 1][p.idx]; I = islands(len(p.pos), p.idx)[p.idx[:, 0]]; drop = y.max(1) < L['cut']
    for i in np.unique(I):
        k = I == i; q = p.pos[p.idx[k]].reshape(-1, 3); uv = p.uv[p.idx[k]].reshape(-1, 2)
        if q[:, 1].max() < .16 and uv[:, 1].min() < .2: drop |= k
    F = p.idx[~drop]; n0 = drop.sum(); (t0, b0), w0, y0 = L['opening']; K = KINDS[L['kind']]                    # the leg is made to fit inside the opening
    for sg in (1, -1):
        k = np.nonzero((p.pos[:, 0] * sg > 0) & (p.pos[:, 1] < y0 + .06))[0]; q = local(p.pos[k], sg); e = np.hypot((q[:, 0] - (t0 + b0) / 2) / ((t0 - b0) / 2), q[:, 2] / w0); a = np.where(e > .97, .97 / np.maximum(e, 1e-6), 1); a = 1 + (a - 1) * st(y0 + .055, y0 + .004, q[:, 1]); q[:, 0] = (t0 + b0) / 2 + (q[:, 0] - (t0 + b0) / 2) * a; q[:, 2] *= a; w = world(q, sg)
        if name != 'b_hombreras': p.pos[k] = w
    from scipy.ndimage import binary_dilation
    tri, _ = raster(p.uv, F, px); busy = binary_dilation((tri >= 0).reshape(px, px), iterations=max(5, px // 256)); R = place(p, busy, L, px); S = Shoe(L['kind']); print(name, 'removed', n0, R)
    wants = {}
    for sg, key in ((1, 'upperL'), (-1, 'upperR')):
        if key == 'upperL' and R['upperL'] == R['upperR']: continue
        x, y_, w, h = R[key]; q = L['paint'](Paint(S, w, h, False), sg); M = q.normals(); wants[key] = (q, M); lay(c, np.clip(q.C, 0, 255), x, y_)
    x, y_, w, h = R['wall']; C, H = solepic(w, h, **L['wall']); lay(c, np.clip(C, 0, 255), x, y_); lay(nm, bump(H, .31 / w * 1.0, .035 / h, scale), x, y_); x, y_, w, h = R['tread']; C, H = treadpic(w, h); lay(c, np.clip(C, 0, 255), x, y_); lay(nm, bump(H, .105 / w, .29 / h, scale), x, y_)
    x, y_, w, h = R['lace']; g = np.linspace(0, 1, w)[None] * np.ones((h, 1)); v = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); br = .5 + .5 * np.sin((g * 10 + abs(v - .5) * 3) * np.pi * 2); lay(c, np.array((172, 134, 66))[None, None] * (.7 + .3 * br)[..., None], x, y_); lay(nm, bump(br * .0002, .0011 * 10 / w, .012 / h, scale), x, y_)
    parts = [(p.pos, p.nrm, p.uv, F, p.J, p.W)]; add = 0
    for sg in (1, -1):
        for g in shoe_mesh(S, R, px, sg, nu=L.get('nu', 15), m=L.get('m', 26)): parts.append((g['pos'], g['nrm'], g['uv'], g['F'], g['J'], g['W'])); add += len(g['F'])
        key = 'upperL' if sg > 0 else 'upperR'
        if key in wants:                                                                            # the normals of the carved upper against the low one
            g = shoe_mesh(S, R, px, sg, nu=L.get('nu', 15), m=L.get('m', 26))[0]; tri, bar = raster(g['uv'], g['F'], px, pad=3.0); k = np.nonzero(tri >= 0)[0]; T, B, n = frames(g['pos'], g['nrm'], g['uv'], g['F'], tri[k], bar[k]); x, y_, w, h = R[key]; yy = np.clip(k // px - y_, 0, h - 1); xx = np.clip(k % px - x, 0, w - 1); want = turn(wants[key][1][yy, xx], sg); s = encode(want, T, B, n); s[:, 0] /= scale; s[:, 1] /= -scale; s /= np.linalg.norm(s, axis=1, keepdims=True); nm.reshape(-1, 3)[k] = np.clip((s + 1) * 127.5, 0, 255)
    o = 0; q = Part(); q.morph = {}; q.col = None; ks = zip(*parts); P, N, UV, FF, J, W = ks; off = np.cumsum([0] + [len(a) for a in P]); q.pos, q.nrm, q.uv, q.J, q.W = [np.concatenate(a) for a in (P, N, UV, J, W)]; q.idx = np.concatenate([f + o for f, o in zip(FF, off)]); used = np.unique(q.idx); mp = np.full(len(q.pos), -1); mp[used] = np.arange(len(used)); q.idx = mp[q.idx]
    for a in ('pos', 'nrm', 'uv', 'J', 'W'): setattr(q, a, getattr(q, a)[used])
    d = f'{dst}/{name}'; shutil.rmtree(d, ignore_errors=True); save(q, d, 'body', ['c', 'n'], dict(rects={k: [v[0] / px, v[1] / px, (v[0] + v[2]) / px, (v[1] + v[3]) / px] for k, v in R.items()})); Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(d + '/body_c.png', compress_level=3); Image.fromarray(np.clip(nm, 0, 255).round().astype(np.uint8)).save(d + '/body_n.png', compress_level=3); print(name, 'shoes', add, 'was', n0, 'body', len(q.idx), 'lowest', q.pos[:, 1].min().round(4), {k: [round(a, 4) for a in v] for k, v in json.load(open(d + '/meta.json'))['body']['rects'].items()})

def lay(img, a, x, y, m=3):
    h, w = a.shape[:2]; e = np.pad(a, ((m, m), (m, m), (0, 0)), mode='edge'); y0, x0 = max(0, y - m), max(0, x - m); y1, x1 = min(img.shape[0], y + h + m), min(img.shape[1], x + w + m); img[y0:y1, x0:x1] = e[y0 - y + m:y1 - y + m, x0 - x + m:x1 - x + m]
def bump(H, dx, dy, scale):
    gy, gx = np.gradient(H); n = np.stack([-gx / dx / scale, gy / dy / scale, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=2, keepdims=True); return (n + 1) * 127.5
if __name__ == '__main__':
    src, dst = sys.argv[1:3]
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else LOOK): dress(n, src, dst)
