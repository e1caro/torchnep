# Heads of hair, a lock at a time.   python melena.py <unpacked heads> <out> luz|densa name,name...       (the ordinary Python: numpy, scipy, Pillow)
# The heads carry the bulk of the hair in their own skin, as a smooth shell. Here that shell is sunk under where real hair would be (`hunde`: js/pelos.js does the same to the mesh of the game), and the locks are combed over it: root on the parting, lifted, pressed where something is worn, each one cut where the scissors left it.
# Millimetres from the centre of the head: x to the person's left, y up, z out of the face. A comb is a list of lines, from the root to the tip; locks fall between one line and the next.
import sys, os, json, base64, numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, D + '/../esculpir']
from celdas import CELLS
from pelo import Shell, curve
src, out, level, names = sys.argv[1:5]; FINE = level == 'densa'; F32 = np.float32; WOMEN = 'h_espe h_madeja h_remedios h_paqui h_encarna h_seno h_vieja h_tejedora'.split(); NH = 96
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ramp = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); pick = lambda d, l: d if FINE else l; mix = lambda a, b, t: a + (b - a) * t
lin = lambda h: (lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([h >> 16 & 255, h >> 8 & 255, h & 255]) / 255)


class Head:
    def __init__(s, name):
        s.name = name; d = f'{src}/{name}'; s.c = np.array([0, 1.615, .012] if name in WOMEN else [0, 1.685, .035]); rd = lambda k, t=F32: np.fromfile(f'{d}/{k}.bin', t); s.P = (rd('head_pos').reshape(-1, 3).astype(float) - s.c) * 1000; s.N = unit(rd('head_nrm').reshape(-1, 3).astype(float)); s.U = rd('head_uv').reshape(-1, 2).astype(float); s.I = rd('head_idx', np.uint32).reshape(-1, 3).astype(int)
        u, v = s.U.T; s.skin = ~((u < .36) & (v > .60 + .75 * np.maximum(0, u - .13)) | (u > .20) & (u < .352) & (v > .843)); s.F = s.I[s.skin[s.I].all(1)]; s.img = np.asarray(Image.open(f'{src}/../luz/{name}/head_c.png').convert('RGB'), float) / 255; s.H = np.zeros((NH, NH)); s.top = 0.
    def bald(s, depth, dark=.16, edge=22, box=(0, .60), keep=()):
        """How far the shell of hair goes in: depth(p) at most, nothing at the hairline. The hair is known by being dark; keep: patches (u, v, r) that are dark and are not hair (brows, eyes)."""
        n = 768; g = (np.arange(n) + .5) / n; V, U = np.meshgrid(g, g, indexing='ij'); im = np.asarray(Image.fromarray((s.img * 255).astype(np.uint8)).resize((n, n), Image.BOX), float) / 255; m = gaussian_filter(im.mean(-1), 3) < dark; m &= (V > box[0]) & (V < box[1])
        for a, b, r in keep: m &= np.hypot(U - a, (V - b) * 1.3) > r
        lab = distance_transform_edt(m) / n * 560; k = s.skin; pos = LinearNDInterpolator(s.U[k], s.P[k]); Q = np.nan_to_num(pos(np.c_[U.ravel(), V.ravel()]), nan=0).reshape(n, n, 3); rim = (U < .02) | (U > .98); lab[rim] = np.maximum(lab[rim], edge * (V[rim] < .42)); H = depth(Q) * ramp(0, edge, lab); H = gaussian_filter(H, 4) * ramp(0, 6, lab); h = np.asarray(Image.fromarray(H.astype(F32)).resize((NH, NH), Image.BILINEAR)); s.top = float(h.max()); s.H = np.round(np.clip(h / s.top, 0, 1) * 255) / 255; s.H[:, 0] = s.H[:, -1] = np.maximum(s.H[:, 0], s.H[:, -1]); s.P = s.P - s.N * (s.sunk(s.U) * s.skin)[:, None]; return s
    def sunk(s, U):
        x, y = np.clip(U[:, 0] * NH - .5, 0, NH - 1.001), np.clip(U[:, 1] * NH - .5, 0, NH - 1.001); i, j = y.astype(int), x.astype(int); a, b = y - i, x - j; H = s.H; return ((H[i, j] * (1 - b) + H[i, j + 1] * b) * (1 - a) + (H[i + 1, j] * (1 - b) + H[i + 1, j + 1] * b) * a) * s.top


class Hair:
    def __init__(s, head, col, seed=3, spread=.13, root=1.35): s.h = head; s.shell = Shell(head.P, head.F[(head.P[head.F][:, :, 1] > -108).all(1)]); s.r = np.random.default_rng(seed); s.col = [lin(c) for c in col]; s.spread = spread; s.root = root; s.L = []; s.press = lambda Q, l: l; s.drop = None; s.swing = []; s.extra = {}
    def tone(s): return s.col[s.r.integers(len(s.col))] * np.exp(s.r.normal(0, s.spread)) if FINE else np.mean(s.col, 0) * np.exp(s.r.normal(0, s.spread * .5))      # few wide locks: nearer to each other
    def line(s, G, a, n, end=1.0):
        """The combing line at place a of a comb, n points, cut at `end` of its length (more than 1: it goes on as it was going)."""
        i = min(int(a), len(G) - 2); f = a - i; Q = curve(G[i], 64) * (1 - f) + curve(G[i + 1], 64) * f
        if end > 1: d = Q[-1] - Q[-4]; Q = np.r_[Q, Q[-1] + d / 3 * np.arange(1, 25)[:, None]]
        l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; L = np.linalg.norm(np.diff(Q[:64], axis=0), axis=1).sum(); w = np.linspace(0, min(L * end, l[-1]), n); return np.stack([np.interp(w, l, Q[:, k]) for k in range(3)], 1)
    def lay(s, Q, lift):
        """A line over the shell, `lift` from it, and pressed where something is worn."""
        t, h, _ = s.shell.co(Q); X = s.shell.at(t, h, 0); return s.fall(s.shell.at(t, h, s.press(X, np.broadcast_to(lift, len(Q)).astype(float))), np.broadcast_to(lift, len(Q)))
    def hangs(s, y, lean, a0=52, a1=75):
        """Below y the hair leaves the head and hangs, `lean` in for each mm down; only from a1 degrees from the face on."""
        t = np.arange(0, 360, 3.); best = np.zeros(len(t))
        for h in np.arange(0, 150, 3.): X = s.shell.at(t, np.full(len(t), h), 0); r = np.hypot(X[:, 0], X[:, 2] - s.shell.Z0) * (np.abs(X[:, 1] - y) < 25); best = np.maximum(best, r)
        s.drop = y, lean, t, gaussian_filter(best, 2.5, mode='wrap'), a0, a1
    def fall(s, X, lift):
        if s.drop is None: return X
        y, lean, t, R, a0, a1 = s.drop; Z = s.shell.Z0; a = np.degrees(np.arctan2(X[:, 0], X[:, 2] - Z)); r = np.hypot(X[:, 0], X[:, 2] - Z); full = np.interp(a % 360, np.r_[t, 360], np.r_[R, R[0]]) + lift - lean * np.maximum(0, y - X[:, 1]); k = ramp(y + 18, y - 22, X[:, 1]) * ramp(a0, a1, np.abs(a)); q = (r + k * np.maximum(0, full - r)) / np.maximum(r, 1e-6); return np.stack([X[:, 0] * q, X[:, 1], (X[:, 2] - Z) * q + Z], 1)
    def out(s, Q):
        """Which way is out at Q: the shell's own, and level where the hair hangs free."""
        N = s.shell.normal(Q)
        if s.drop is None: return N
        k = (ramp(s.drop[0] + 18, s.drop[0] - 30, Q[..., 1]) * ramp(s.drop[4], s.drop[5], np.abs(np.degrees(np.arctan2(Q[..., 0], Q[..., 2] - s.shell.Z0)))))[..., None]; L = unit(np.stack([Q[..., 0], 0 * Q[..., 0] - 8, Q[..., 2] - s.shell.Z0], -1)); return unit(N * (1 - k) + L * k)
    def few(s, X, n):
        """n points of a line of many, nearer to each other where something presses the hair."""
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; k = np.ones(len(X)) if not hasattr(s, 'plane') else 1 + 5 * np.exp(-(np.maximum(0, np.abs(s.plane(X)) - 12) / 9) ** 2) - 4 * (np.abs(s.plane(X)) < 9); k = np.maximum(k, .6); c = np.r_[0, np.cumsum((k[1:] + k[:-1]) / 2 * np.diff(d))]; w = np.interp(np.linspace(0, c[-1], n), c, d); return np.stack([np.interp(w, d, X[:, j]) for j in range(3)], 1), w / d[-1]
    def add(s, Q, w, cell, col, ao=1, v=(0, 1), depth=0, fade=.06, taper=(.7, 1, .7), roll=0, curl=.35, N=None, far=0):
        n = len(Q); g = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; T = unit(np.gradient(Q, g, axis=0)); N = s.out(Q) if N is None else N; N = unit(N - T * (N * T).sum(1, keepdims=True)); B = np.cross(T, N); N = unit(N + B * roll); B = np.cross(T, N); u = g / g[-1]; hw = w / 2 * np.interp(u, [0, .25, 1], taper)[:, None]
        s.L.append(dict(P=np.stack([Q - B * hw, Q + B * hw], 1), N=np.stack([unit(N - B * curl), unit(N + B * curl)], 1), T=T, cell=cell, v=v[0] + (v[1] - v[0]) * u, col=s.shaded(Q, u, col, far), ao=np.broadcast_to(np.asarray(ao, float), n), a=np.clip(u / fade, 0, 1) if fade else np.ones(n), depth=depth, flip=s.r.random() < .5))
    def shaded(s, Q, u, col, far=0): d = far + np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; return col * (1 + (s.root - 1) * np.exp(-d / 28) + .10 * u ** 3)[:, None]      # far: how far from the scalp this lock starts
    def sheet(s, G, cols, rows, lift, cell='ondas', reps=6, ends=(.9, 1.0), ao=(.55, .85), depth=-4, a=(0, 1), rag=.05, tuck=0, v1=1):
        """Combed hair as one cloth: what is seen between the locks. rag: how uneven its edge is."""
        K = len(G) - 1; A = np.linspace(a[0] * K, a[1] * K, cols); r = s.r; e = gaussian_filter(r.normal(0, 1, cols * 2), 1.2)[:cols]; e = e / (np.abs(e).max() + 1e-9); X = []; t = np.linspace(0, 1, 60)
        for k in range(cols): Q = s.line(G, A[k], 60, np.mean(ends) + (ends[1] - ends[0]) * .5 * e[k] + rag * r.uniform(-1, 1) * .5); X.append(s.few(s.lay(Q, lift * ramp(-.02, .16, t) + 1.2 - tuck * ramp(.7, 1, t)), rows)[0])
        t = np.linspace(0, 1, rows); X = np.array(X); N = unit(np.cross(np.gradient(X, axis=1), np.gradient(X, axis=0))); N *= np.sign((N * s.out(X)).sum(-1).mean()); T = unit(np.gradient(X, axis=1)); c = s.tone(); q = np.linspace(0, reps, cols) + r.random(); tri = lambda x: .05 + .90 * np.abs(x % 2 - 1)
        for k in range(cols - 1): s.L.append(dict(P=np.stack([X[k], X[k + 1]], 1), N=np.stack([N[k], N[k + 1]], 1), T=unit(T[k] + T[k + 1]), cell=cell, v=np.linspace(.02, v1, rows), col=s.shaded(X[k], t, c), ao=np.interp(t, [0, .2, 1], [ao[1], ao[0], ao[1]]), a=ramp(-.02, .05, t), depth=depth + k * 1e-4, flip=False, across=(tri(q[k]), tri(q[k + 1]))))
    def comb(s, G, n, w, lift, rows=9, cells=('grueso', 'ondas', 'medio'), ends=(.86, 1.02), a=(0, 1), clump=9, close=.45, wave=1.5, flare=0, ao=(.6, 1.05), depth=0, roll=.18, under=.0, start=(0, .02), v=(0, 1), rise=.16):
        """n locks over a comb. lift: from the lowest to the highest; clump: into how many tufts their tips gather and close: how much; under: how far the tips turn in."""
        K = len(G) - 1; r = s.r; C = np.sort(r.uniform(a[0], a[1], clump)) if clump else None; cut = r.uniform(-1, 1, max(1, clump))
        for i in range(n):
            x = a[0] + (a[1] - a[0]) * (i + r.random()) / n; j = np.argmin(np.abs(C - x)) if clump else 0; e = r.uniform(*ends) + .03 * cut[j]; lay = r.random(); Q = s.line(G, np.clip(x, 0, 1) * K, 60, e)
            if clump: Q2 = s.line(G, np.clip(mix(x, C[j], close), 0, 1) * K, 60, e); g = ramp(.35, 1, np.linspace(0, 1, 60))[:, None]; Q = Q * (1 - g) + Q2 * g
            t = np.linspace(0, 1, 60); t0 = r.uniform(*start); k0 = int(t0 * 59); k0 = int(np.abs(s.plane(s.lay(Q, 3))[:40]).argmin()) if k0 > 3 and hasattr(s, 'plane') else k0; t0 = k0 / 59; far = np.linalg.norm(np.diff(Q[:k0 + 1], axis=0), axis=1).sum(); Q, t = Q[k0:], t[k0:]; T = unit(np.gradient(Q, axis=0)); S = np.cross(T, s.shell.normal(Q)); p1, p2 = r.random(2) * 6.3; Q = Q + S * (wave * (np.sin(t * r.uniform(3, 6) + p1) * .7 + np.sin(t * r.uniform(8, 13) + p2) * .3) * ramp(.05, .5, t))[:, None]
            L = mix(lift[0], lift[1], lay); X = s.lay(Q, .5 + L * ramp(-.01, rise, t - t0) + flare * r.uniform(.2, 1) * ramp(.6, 1, t) - under * r.uniform(.6, 1.2) * ramp(.80, 1, t)); X[1:-1] = X[1:-1] * .5 + (X[2:] + X[:-2]) * .25; X, u = s.few(X, rows); s.add(X, r.uniform(*w), cells[r.integers(len(cells))], s.tone(), ao=mix(ao[0], ao[1], lay) * np.interp(u, [0, .1, .3, 1], [1, .85, .95, 1]), depth=depth + lay + r.random() * .1, roll=r.normal(0, roll), v=v, taper=(.6, 1, .75), far=far)
    def arrays(s):
        L = sorted(s.L, key=lambda l: l['depth']); P, N, T, U, C, I, o = [], [], [], [], [], [], 0
        for l in L:
            n = len(l['P']); u0, v0, u1, v1 = np.array(CELLS[l['cell']]) / 8; w = u1 - u0
            if l.get('across'): u0, u1 = u0 + w * l['across'][0], u0 + w * l['across'][1]
            else: u0, u1 = (u1 - w * .03, u0 + w * .03) if l['flip'] else (u0 + w * .03, u1 - w * .03)
            V = v0 + (v1 - v0) * (l['v'] * .996 + .002); q = l['P']; g = np.cross(q[:-1, 1] - q[:-1, 0], q[1:].mean(1) - q[:-1].mean(1)); face = (g * l['N'][:-1].mean(1)).sum() >= 0      # wound the way its normal says, or it is lit from behind
            P.append(q.reshape(-1, 3)); N.append(l['N'].reshape(-1, 3)); T.append(np.repeat(l['T'], 2, 0)); U.append(np.stack([np.tile([u0, u1], n), np.repeat(V, 2)], 1)); C.append(np.c_[np.repeat(l['col'] * l['ao'][:, None], 2, 0), np.repeat(l['a'], 2)]); k = np.arange(n - 1) * 2 + o; I.append((np.stack([k, k + 1, k + 2, k + 1, k + 3, k + 2], 1) if face else np.stack([k, k + 2, k + 1, k + 1, k + 2, k + 3], 1)).reshape(-1, 3)); o += n * 2
        return dict(pos=np.concatenate(P), nrm=np.concatenate(N), tan=np.concatenate(T), uv=np.concatenate(U), col=np.concatenate(C), idx=np.concatenate(I))
    def hang(s, A, pivots, y0, y1, most=.85, stiff=7, drag=.16):
        """The tips swing from bones round the head: (degrees from the face, how high, how far from the middle, how long, how much)."""
        Z = s.shell.Z0; s.swing = [dict(at=[float(np.sin(np.radians(a)) * r), float(y), float(np.cos(np.radians(a)) * r + Z)], len=float(l), parent=-1, lim=lim, stiff=stiff, drag=drag, out=[float(np.sin(np.radians(a))), 0., float(np.cos(np.radians(a)))]) for a, y, r, l, lim in pivots]; t = np.degrees(np.arctan2(A['pos'][:, 0], A['pos'][:, 2] - Z)) % 360; ang = np.array([p[0] % 360 for p in pivots]); o = np.argsort(ang); g = ang[o]; k = np.searchsorted(g, t) % len(g); j = (k - 1) % len(g); f = ramp(0, 1, ((t - g[j]) % 360) / ((g[k] - g[j]) % 360 + 1e-9)); w = ramp(y0, y1, A['pos'][:, 1]) * most
        A['joint'] = np.stack([0 * t, o[j] + 1, o[k] + 1, 0 * t], 1).astype(np.uint8); A['weight'] = np.stack([1 - w, w * (1 - f), w * f, 0 * t], 1).astype(F32)
    def paint(s, A, box=(0, 0, 1, .6), size=512, reach=20, strength=.8, bare=None):
        """The skin under it: green, how much light is left; blue, how much of the scalp is bare."""
        h = s.h; m = 256; g = (np.arange(m) + .5) / m; V, U = np.meshgrid(box[1] + (box[3] - box[1]) * g, box[0] + (box[2] - box[0]) * g, indexing='ij'); q = np.c_[U.ravel(), V.ravel()]; k = h.skin; P = LinearNDInterpolator(h.U[k], h.P[k])(q); N = LinearNDInterpolator(h.U[k], h.N[k])(q); ok = np.isfinite(P[:, 0]); P, N = np.nan_to_num(P), unit(np.nan_to_num(N))
        X = A['pos'][A['idx']]; ar = np.linalg.norm(np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]), axis=1) / 2; X = X.mean(1); O = np.zeros(len(P)); nb = cKDTree(X).query_ball_point(P + N, reach)
        for i, b in enumerate(nb):
            if b and ok[i]: d = X[b] - P[i] - N[i]; r = np.linalg.norm(d, axis=1) + .5; O[i] = (ar[b] * np.maximum(0, (d @ N[i]) / r) / (r ** 2 + ar[b] / np.pi) * (1 - r / (reach + 1))).sum() / np.pi
        G = 1 - strength * (1 - np.exp(-1.5 * O)); up = lambda a, o: np.asarray(Image.fromarray(a.reshape(m, m).astype(F32)).resize((size, size), o)); S = np.stack([np.zeros((size, size)), up(G, Image.BICUBIC), np.zeros((size, size))], -1)
        if bare is not None: Q = np.stack([up(np.where(ok, P[:, k], 1e3), Image.BILINEAR) for k in range(3)], -1); S[..., 2] = bare(Q.reshape(-1, 3)).reshape(size, size)
        s.skinpic = (np.clip(S, 0, 1) * 255 + .5).astype(np.uint8), box
    def save(s, name, A, bare=(.35, .2, .13), **meta):
        d = f'{out}/{name}'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]
        for k in ('pos', 'nrm', 'tan', 'uv', 'col'): A[k].astype(F32).tofile(f'{d}/{k}.bin')
        A['idx'].astype(np.uint32).tofile(f'{d}/idx.bin')
        if 'joint' in A: A['joint'].tofile(f'{d}/joint.bin'); A['weight'].tofile(f'{d}/weight.bin')
        S, box = s.skinpic; S.tofile(f'{d}/piel.bin'); json.dump(dict(box=box, size=len(S), col=[float(x) for x in np.mean(s.col, 0)], bare=bare), open(f'{d}/piel.json', 'w')); H = (s.h.H * 255 + .5).astype(np.uint8)
        json.dump(dict(morphs=[], tris=len(A['idx']), points=len(A['pos']), hunde=dict(n=NH, k=s.h.top, b=base64.b64encode(H.tobytes()).decode()), swing=s.swing, **s.extra, **meta), open(f'{d}/meta.json', 'w')); print(f'{name}: {len(A["idx"])} triangles, {len(A["pos"])} points')


def strap(s, y0, tilt, z0, n=72, off=2.2, wide=16, press=1.5, puff=2.5, soft=11):
    """What is worn tight round the head: the hair goes under it, and stands a little above and below. Gives the line it follows."""
    s.plane = lambda Q: (Q[..., 1] - y0 - tilt * (Q[..., 2] - z0)) / np.hypot(1, tilt)
    def f(Q, l): d = np.abs(s.plane(Q)); g = ramp(wide + soft, wide - 2, d); return l * (1 - g) + np.minimum(l, press) * g + puff * np.exp(-((d - wide - 11) / 9) ** 2) * ramp(1.5, 5, l)
    s.press = f; R = []
    for t in np.arange(n) / n * 360:
        h = 60.
        for _ in range(40): X = s.shell.at(np.array([t]), np.array([h]), off)[0]; h = np.clip(h + s.plane(X) * .5, 5, 150)
        R.append(X)
    R = np.array(R); Z = s.shell.Z0; w = np.array([1, 2, 3, 2, 1.]) / 9; r = np.linalg.norm(R[:, [0, 2]] - [0, Z], axis=1); r = np.maximum(np.convolve(np.r_[r[-2:], r, r[:2]], w, 'valid'), r - .3); a = np.arange(n) / n * 2 * np.pi; R[:, 0] = np.sin(a) * r; R[:, 2] = np.cos(a) * r + Z; N = s.shell.normal(R); N = unit(gaussian_filter(N, (2.5, 0), mode='wrap')); s.extra['ring'] = [[round(float(x), 2) for x in np.r_[p, q * 100]] for p, q in zip(R, N)]


WHO = {}
def who(f): WHO[f.__name__] = f; return f
def along(line, w):
    """How near a point is to a line on the scalp: 1 on it, 0 at w."""
    line = curve(np.array(line, float), 200); t = cKDTree(line); r = np.random.default_rng(1); wob = np.interp(np.arange(200), np.arange(0, 200, 5), r.uniform(.45, 1.25, 40))
    def f(Q): d, i = t.query(Q); return ramp(1, .35, d / (w * wob[i])) * ramp(0, 12, i) * ramp(199, 170, i)
    return f


@who
def espe():
    """A bob she cuts herself, with the kitchen scissors, parted on her right; the long side falls towards the eye."""
    PART = [(-19, 73, 26), (-20, 92, 2), (-18, 110, -40), (-12, 117, -84), (-5, 111, -122)]; near = along(PART, 16); h = Head('h_espe').bald(lambda Q: (5 + 5 * ramp(90, 40, Q[..., 1]) + 2 * ramp(-20, -80, Q[..., 1])) * (1 - .75 * near(Q.reshape(-1, 3)).reshape(Q.shape[:-1])), keep=[(.42, .25, .06), (.58, .25, .06), (.43, .31, .045), (.57, .31, .045), (.5, .355, .05)]); s = Hair(h, [0x32231a, 0x2b1e16, 0x38281d], seed=7, root=1.25, spread=.08); strap(s, 70, .2, -18, off=6.4, press=5.4, puff=.7, soft=26); s.hangs(-8, .12)
    x = lambda e, P: (P[0] + e, P[1], P[2])
    L = [[x(1.9, PART[0]), (6, 75, 37), (36, 54, 34), (62, 20, 18), (74, -22, 3), (79, -62, 1), (78, -99, 2)], [x(1.9, PART[1]), (20, 98, 8), (62, 62, -4), (82, 12, -22), (88, -40, -26), (89, -99, -26)], [x(1.9, PART[2]), (30, 108, -40), (76, 70, -50), (90, 10, -66), (93, -48, -70), (93, -105, -68)], [x(1.9, PART[3]), (30, 112, -95), (72, 72, -108), (86, 10, -118), (88, -50, -120), (87, -106, -114)], [x(1.9, PART[4]), (20, 95, -150), (40, 50, -175), (50, 0, -178), (50, -60, -176), (48, -106, -166)], [(-4, 109, -126), (0, 90, -160), (0, 45, -188), (0, -5, -187), (0, -60, -184), (0, -106, -174)]]
    R = [[x(-1.9, PART[0]), (-42, 60, 22), (-62, 30, 6), (-76, -6, -14), (-81, -44, -20), (-81, -88, -18)], [x(-1.9, PART[1]), (-50, 78, 2), (-76, 36, -18), (-86, -10, -34), (-89, -50, -38), (-89, -97, -36)], [x(-1.9, PART[2]), (-52, 92, -42), (-84, 48, -60), (-91, 0, -72), (-93, -52, -74), (-92, -103, -70)], [x(-1.9, PART[3]), (-46, 98, -98), (-78, 52, -116), (-87, 0, -121), (-88, -54, -121), (-86, -106, -114)], [x(-1.9, PART[4]), (-24, 92, -150), (-42, 46, -175), (-50, -4, -178), (-50, -62, -176), (-48, -106, -166)], L[-1]]
    for G in (L, R):
        s.sheet(G, pick(34, 17), pick(15, 10), 3.0, 'grueso', 8, (.95, 1.0), (.42, .6), -6); s.sheet(G, pick(34, 17), pick(15, 10), 5.6, 'ondas', 7, (.95, 1.0), (.6, .85), -4, rag=.06)
        s.comb(G, pick(230, 46), pick((6, 11), (11, 17)), (4.2, 7.4), pick(11, 8), ends=(.90, 1.01), clump=17, close=.40, wave=2.0, under=2.6, depth=0)
        s.comb(G, pick(80, 16), pick((4, 7), (7, 11)), (6.4, 8.4), pick(11, 8), ('medio', 'claro', 'ondas'), (.76, 1.02), clump=11, close=.4, wave=3.0, flare=4, depth=2, roll=.2, rise=.3)
        s.comb(G, pick(70, 14), pick((3, 6), (5, 9)), (6.5, 9), pick(11, 8), ('pelos', 'claro'), (.72, 1.04), clump=0, wave=6, flare=6, depth=4, roll=.25, rise=.4, start=(0, .25))
    s.comb(L[:3], pick(46, 9), pick((4, 8), (8, 12)), (6, 10), pick(12, 8), ('ondas', 'medio', 'claro'), (.80, 1.06), a=(0, .45), clump=4, close=.7, wave=3, depth=3)
    F = [[(-12, 74, 31), (14, 74, 45), (38, 52, 47), (54, 18, 42), (60, -22, 32), (62, -54, 24)], [(-6, 77, 32), (22, 74, 43), (48, 46, 42), (66, 8, 28), (72, -34, 16), (71, -72, 10)]]; s.comb(F, pick(16, 4), pick((3, 6), (6, 9)), (5, 9), pick(13, 9), ('claro', 'medio', 'pelos'), (.62, 1.0), clump=2, close=.8, wave=2.5, depth=5)
    A = s.arrays(); s.hang(A, [(40, 20, 78, 100, .30), (95, 20, 88, 105, .32), (150, 20, 92, 110, .32), (210, 20, 92, 110, .32), (265, 20, 88, 105, .32), (320, 20, 78, 100, .30)], 30, -85); s.paint(A, bare=along(PART, 3.4)); s.save('espe.pelo', A, head=h.name)


for n in names.split(',') if names != 'todos' else WHO: WHO[n]()
