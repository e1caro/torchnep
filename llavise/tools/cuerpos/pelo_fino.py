# Fine hair for the dense set.   python pelo_fino.py <parts> <dst> espe,madeja     (after tools/esculpir/pelo.py; hacer.py takes what this writes)
# The same combing lines as tools/esculpir/pelo.py, with locks half as wide and twice as many, more steps along them, waves that neighbours share, and normals that follow the head more than each lock.
# The locks of the old set go behind them in the same vertices, as the level for far away.
import os, sys, shutil; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'esculpir')); import pelo; from pelo import *

def atlas(path, col, light, seed=1, S=2048, wave=0, grey=0):
    """As in pelo.py, with the strands gathered in small bundles, lighter and darker: seen from two metres it is the bundles that read as hair."""
    K = 2; N = S * K; A = Image.new('L', (N, N)); T = Image.new('L', (N, N), 90); a, t = ImageDraw.Draw(A), ImageDraw.Draw(T); r = np.random.default_rng(seed); W = N / 8
    for c in range(8):
        n = [620, 580, 560, 500, 230, 170, 46, 22][c]; half = W * [.45, .44, .43, .43, .43, .41, .40, .36][c]; nb = 11; at = np.sort(r.uniform(-1, 1, nb)); tone = r.normal(0, 20, nb); tips = r.uniform(.86, 1.0, nb)
        for k in range(n):
            q = np.clip(r.normal(0, .48) if c < 4 else r.uniform(-1, 1), -1, 1); b = int(np.argmin(abs(at - q))); L = tips[b] - (abs(q) ** 2 * .22 + r.random() ** 2 * (.26 if c < 4 else .45)); y = np.linspace(r.random() ** 1.3 * (.10 if c < 4 else .2), L, 30); pull = np.clip((y - .35) / .65, 0, 1) ** 1.5 * .8; x = q * (1 - pull) + (at[b] * .92 + (q - at[b]) * .12) * pull + .018 * np.sin(y * r.uniform(4, 11) + r.random() * 6) + r.normal(0, .008); X = (c + .5) * W + np.clip(x, -1.04, 1.04) * half; Y = y * N; g = int(np.clip(r.normal(118, 20) + tone[b], 40, 178)); w = r.uniform(1.6, 3.6 if c < 4 else 3.0)
            for i in range(29): f = 1 - max(0, (i - 17) / 12); h = min(1, .35 + i / 5); a.line([(X[i], Y[i]), (X[i + 1], Y[i + 1])], fill=int(255 * h * (.30 + .70 * f)), width=max(1, int(round(w * (.45 + .55 * f))))); t.line([(X[i], Y[i]), (X[i + 1], Y[i + 1])], fill=g, width=max(2, int(round(w + 1))))
    A = np.asarray(A.resize((S, S), Image.BOX), F32) / 255; T = np.asarray(T.resize((S, S), Image.BOX), F32) / 255; y = np.linspace(0, 1, S)[:, None]; A = np.clip(A * 1.15, 0, 1); A[:, ::S // 8] = 0; m = np.clip((T - .16) / .75, 0, 1)[..., None]; C = np.array(col) * (.45 + 1.1 * m) + (np.array(light) - np.array(col)) * (m ** 2.2 * (.35 + .65 * y[..., None])); C *= (.72 + .28 * np.clip(y / .22, 0, 1))[..., None]
    ix = distance_transform_edt(A < .04, return_distances=False, return_indices=True); C = C[tuple(ix)]; Image.fromarray(np.uint8(np.clip(np.dstack([C, A]), 0, 1) * 255 + .5), 'RGBA').save(path, compress_level=3)
pelo.atlas = atlas

class Fine(Hair):
    MANY, THIN, ROWS = 2.1, .56, 16
    def comb(s, G, n, w=(9, 15), cols=(0, 1, 2, 3), lift=(.5, 2.5), layers=3, cut=(.9, 1.02), spread=.35, ends=(0, 1), root=.10, rows=8, wave=(0, 1, 0), **k):
        thick = max(cols) < 4; return super().comb(G, int(n * (s.MANY if thick else 1.6)), (w[0] * (s.THIN if thick else .7), w[1] * (s.THIN if thick else .7)), cols, lift, layers + thick, (cut[0] - .02, cut[1]), spread, ends, root, rows=s.ROWS, wave=wave, **k)
    def lock(s, L, w, col, lift=(.4, 2.5), flare=0, wave=(0, 1, 0), rows=8, twist=0, taper=.55, round_=.10, free=None, ball=None):
        r = s.rng; C = curve(L, rows); norm = s.shell.normal; u = np.linspace(0, 1, rows); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); n0 = norm(C); B = np.cross(T, n0); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9; a = np.radians(s.shell.co(C[rows // 2][None])[0][0])
        ph = 2.2 * np.sin(2 * a + .7) + 1.3 * np.sin(5 * a + 2) + r.normal(0, .55); off = wave[0] * (.8 + .4 * np.sin(3 * a)) * np.sin(u * wave[1] * 6.283 + ph) * (.25 + .75 * u); C = C + B * off[:, None]                     # neighbours wave together
        l = lift[0] + (lift[1] - lift[0]) * u + flare * np.clip((u - .72) / .28, 0, 1) ** 2 + wave[2] * np.sin(u * wave[1] * 6.283 + ph + 1.6) * (.2 + .8 * u); Q = s.shell.on(C, 0); Q = Q + norm(Q) * (l - 3)[:, None]                  # the shell is measured over the old locks: 3 mm less keeps the size of the head
        T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); n = norm(Q); n -= T * (n * T).sum(1, keepdims=True); n /= np.linalg.norm(n, axis=1, keepdims=True); B = np.cross(T, n); tw = np.radians(r.normal(0, 5)); B = B * np.cos(tw) + n * np.sin(tw); hw = w / 2 * (.72 + .28 * np.clip(u / .18, 0, 1)) * (1 - (1 - taper) * u ** 2.2); E = B * hw[:, None]; M = Q + n * (w * round_ * np.sin(np.pi * np.clip(u * .8 + .12, 0, 1)))[:, None]
        V = np.stack([Q - E, M, Q + E], 1).reshape(-1, 3); N = np.stack([n - B * .16, n, n + B * .16], 1).reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True); e = .012; x = np.array([col / 8 + e, col / 8 + .0625, (col + 1) / 8 - e]); x = x[::-1] if r.random() < .5 else x; UV = np.stack([np.tile(x, rows), np.repeat(.004 + u * .985, 3)], 1)
        i = np.arange(rows - 1)[:, None] * 3; q = np.concatenate([i + [0, 1, 4], i + [0, 4, 3], i + [1, 2, 5], i + [1, 5, 4]]); s.V.append(V); s.N.append(N); s.U.append(UV); s.I.append(q + s.n); s.n += len(V); return s

if __name__ == '__main__':
    src, dst, names = sys.argv[1:4]; K = ('pos', 'nrm', 'uv', 'joints', 'weights')
    for n in names.split(','):
        o = f'{dst}/h_{n}'; shutil.rmtree(o, ignore_errors=True); shutil.copytree(f'{src}/h_{n}', o); w = {'pos': 3, 'nrm': 3, 'uv': 2, 'joints': 4, 'weights': 4}; old = {k: np.fromfile(f'{o}/hair_{k}.bin', F32).reshape(-1, w[k]) for k in K}; oi = np.fromfile(f'{o}/hair_idx.bin', np.uint32).reshape(-1, 3)
        h = Fine(dst, n); h.shell = Hair(src, n).shell; getattr(pelo, n)(h); a = {k: np.fromfile(f'{o}/hair_{k}.bin', F32).reshape(-1, w[k]) for k in K}; i = np.fromfile(f'{o}/hair_idx.bin', np.uint32).reshape(-1, 3)
        for k in K: np.concatenate([a[k], old[k]]).astype(F32).tofile(f'{o}/hair_{k}.bin')
        np.concatenate([i, oi + len(a['pos'])]).astype(np.uint32).tofile(f'{o}/hair_idx.bin'); M_ = json.load(open(o + '/meta.json')); M_['hair']['lods'] = [[0, len(i) * 3, 0], [len(i) * 3, len(oi) * 3, .003]]; json.dump(M_, open(o + '/meta.json', 'w')); print(n, len(i), '+', len(oi))
