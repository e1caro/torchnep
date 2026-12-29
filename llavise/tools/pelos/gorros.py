# Hats, each one made for the head that wears it.   python gorros.py <unpacked heads> <out> name,name...|todos      writes <out>/luz/<person>.gorro and <out>/densa/<person>.gorro
# A hat lives in its own frame: y up through the crown, z to the front, a the angle from the front towards the person's left; its band follows the outline that this very head has at that height, pulled tight as felt does. A profile goes from the middle of the crown down, out along the brim, back under it and up inside, over the leather that touches the forehead. Millimetres.
import sys, os, json, base64, numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator, CloughTocher2DInterpolator
from scipy.spatial import Delaunay
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from horno import *
src, out, names = sys.argv[1:4]; ROSTROS = os.environ.get('ROSTROS', 'C:/Users/javic/Apps/llavise-taller/caras') + '/sal'; NA = 720; WOMEN = 'h_espe h_madeja h_remedios h_paqui h_encarna h_seno h_vieja h_tejedora'.split()
KIND = dict(cuero=0., cinta=.25, felpa=.5, fieltro=.75, tela=1.); A = np.linspace(-np.pi, np.pi, NA + 1); DUST = lin(0x9a8b76)


def rot(x, y, z):
    c, s = np.cos, np.sin; return np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]) @ np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]) @ np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])


class Hat:
    def __init__(s, person, head, y, tilt, z=-12, x=0, press=1.5, slab=(1, 24), scale=1, also=()):
        """slab: between which heights the band holds the head. press: how far it sinks into the hair. also: other heads that wear it."""
        s.also, s.person, s.head, s.R, s.o = also, person, head, rot(*tilt), np.array([x, y, z], float); s.c = np.array([0, 1.615, .012] if head in WOMEN else [0, 1.685, .035]); s.sheets = []; s.spots = {}; s.swing = []; s.hood = False; s.scale = 1; s.bones = []; s.floor = 0; best = np.zeros(NA + 1)
        for h in (head, *also):
            P = s.skin('densa', h)[0]; Q = (P - s.o) @ s.R; k = (Q[:, 1] > slab[0]) & (Q[:, 1] < slab[1]); X = Q[k][:, [0, 2]]; S = np.stack([np.sin(A), np.cos(A)], 1); sup = (X @ S.T).max(0); best = np.maximum(best, sup)                       # how far the head reaches in each direction: what a string pulled round it would follow
        da = A[1] - A[0]; h = gaussian_filter1d(best[:-1], 14, mode='wrap'); dh = (np.roll(h, -1) - np.roll(h, 1)) / (2 * da); a = A[:-1]; px, pz = h * np.sin(a) + dh * np.cos(a), h * np.cos(a) - dh * np.sin(a); t = np.arctan2(px, pz); o = np.argsort(t); s.rb = np.interp(A, np.r_[t[o] - 2 * np.pi, t[o], t[o] + 2 * np.pi], np.tile(np.hypot(px, pz)[o], 3)) * scale + 1.2 - press; s.mean = s.rb.mean()
    def skin(s, lv, head=None):
        h = head or s.head; new = h[:2] == 'n_'      # a head on the common mesh (tools/rostros), read from its numbers
        if new:
            rd = lambda f, t=F32: np.fromfile(f'{ROSTROS}/{f}.bin', t); P = (rd(h[2:] + '.p').reshape(-1, 3).astype(float) - s.c) * 1000; U = rd('comun.uv').reshape(-1, 2).astype(float); u, v = U.T; ok = (u < .72) & (v < .72) | (u > .725) & (v < .275); I = rd('comun.lod3' if lv == 'luz' else 'comun.lod0', np.uint32).reshape(-1, 3).astype(int); return P, unit(rd(h[2:] + '.n').reshape(-1, 3).astype(float)), U, I[ok[I].all(1)], ok
        d = f'{src}/{lv}/{h}'; rd = lambda k, t=F32: np.fromfile(f'{d}/head_{k}.bin', t); P = (rd('pos').reshape(-1, 3).astype(float) - s.c) * 1000; U = rd('uv').reshape(-1, 2).astype(float); u, v = U.T; ok = ~((u < .36) & (v > .60 + .75 * np.maximum(0, u - .13)) | (u > .20) & (u < .352) & (v > .843)); I = rd('idx', np.uint32).reshape(-1, 3).astype(int); return P, unit(rd('nrm').reshape(-1, 3).astype(float)), U, I[ok[I].all(1)], ok
    def turn(s, pts, col, step=.8):
        """A profile: (k, d, y, fillet, stuff) with the radius k times the band's plus d. col: colour of each stuff by name; `stuff` is that of the stretch that starts there, 'colour:kind'. Gives the grid in the hat's frame and what each row is."""
        V = np.array([p[:3] for p in pts], float); M = V * [s.mean, 1, 1]; L, tag, cor = [V[0]], [], [0]
        for i in range(1, len(V)):
            a, b = V[i - 1], V[i]; f0 = pts[i - 1][3] if i > 1 else 0; f1 = pts[i][3] if i < len(V) - 1 else 0; ln = np.hypot(M[i][0] + M[i][1] - M[i - 1][0] - M[i - 1][1], M[i][2] - M[i - 1][2]); q0, q1 = min(f0 / ln, .49), 1 - min(f1 / ln, .49); n = max(2, int(ln * (q1 - q0) / step)); t = np.linspace(q0, q1, n + 1); L += list(a + (b - a) * t[1:, None]) if i == 1 else list(a + (b - a) * t[:, None]); tag += [i - 1] * (n if i == 1 else n + 1)
            if i < len(V) - 1:
                nx = V[i + 1]; l2 = np.hypot(M[i + 1][0] + M[i + 1][1] - M[i][0] - M[i][1], M[i + 1][2] - M[i][2]); p0, p2 = a + (b - a) * q1, b + (nx - b) * min(f1 / l2, .49); arc = max(3, int(f1 * 1.6 / step)); t = np.linspace(0, 1, arc + 1)[1:-1, None]; L += list(p0 * (1 - t) ** 2 + 2 * b * t * (1 - t) + p2 * t ** 2); cor.append(len(L) - (len(t) + 1) // 2); tag += [i - 1 if x < .5 else i for x in t[:, 0]]
        L = np.array(L); tag = np.array([0] + tag)[:len(L)]; r = np.maximum(L[:, :1] * s.rb[None] + L[:, 1:2], .02); P = np.stack([r * np.sin(A), np.repeat(L[:, 2:], NA + 1, 1), r * np.cos(A)], -1); st = [p[4].split(':') for p in pts]; s.tag, s.cor, s.L = tag, cor, L
        return P, np.array([col[st[t][0]] for t in tag])[:, None], np.array([KIND[st[t][1]] for t in tag])[:, None], np.array([st[t][0] for t in tag])
    def add(s, P, col, rough, kind, **k): t = Tela(P, col, rough, kind, **k); s.sheets.append(t); return t
    def world(s, Q): return np.asarray(Q) @ s.R.T + s.o
    def spot(s, name, p, n=(0, 1, 0)): s.spots[name] = [round(float(x), 2) for x in np.r_[s.world(p), 100 * (np.asarray(n, float) @ s.R.T)]]
    def finish(s, light, dense, half=lambda t, r: False, size=(512, 1024), clip=True, reach=60, shade=.8, floor=None):
        """light, dense: for each sheet (rows, columns). half(sheet, row): rows with half the columns. clip: the hair that would come through goes in."""
        crown = s.sheets[0].P.copy(); W = s.sheets
        for t in W: t.P = s.world(t.P)
        HP, HN, HU, HF, ok = s.skin('luz'); V, F, o, req = [], [], 0, {}; co = [coarse(t, 110, 145) for t in W]
        for v, f, _, _ in co: V.append(v); F.append(f + o); o += len(v)
        hat = np.concatenate(V), np.concatenate(F); allv = np.concatenate([hat[0], HP]), np.concatenate([hat[1], HF + o]); shape = []
        for t in W:
            i = np.unique(np.linspace(0, len(t.P) - 1, 70).astype(int)); j = np.unique(np.linspace(0, t.P.shape[1] - 1, 73).astype(int)); shape.append((i, j))
        pts = np.concatenate([t.P[i][:, j].reshape(-1, 3) for t, (i, j) in zip(W, shape)]); nn = np.concatenate([t.normals()[i][:, j].reshape(-1, 3) for t, (i, j) in zip(W, shape)])
        new = s.head[:2] == 'n_'; nu, nv, box = (128, 128, (0, 0, 1, 1)) if new else (112, 72, (0, 0, 1, .60)); u, v = (np.arange(nu) + .5) / nu, (np.arange(nv) + .5) / nv * box[3]; Q = np.stack(np.meshgrid(u, v), -1).reshape(-1, 2); SP = LinearNDInterpolator(HU[ok], HP[ok])(Q); SN = LinearNDInterpolator(HU[ok], HN[ok])(Q); fine = np.isfinite(SP[:, 0]) & (np.full(len(Q), not new) | (Q[:, 0] < .72) & (Q[:, 1] < .72) | (Q[:, 0] > .725) & (Q[:, 1] < .275)); SP, SN = np.nan_to_num(SP), unit(np.nan_to_num(SN) + [0, 0, 1e-6])
        R = blender(h_V=allv[0], h_F=allv[1], h_P=pts, h_N=nn, h_reach=reach, h_rays=72, s_V=hat[0], s_F=hat[1], s_P=SP, s_N=SN, s_reach=110, s_rays=56); L, k = [], 0
        for t, (i, j) in zip(W, shape):
            n = len(i) * len(j); O = np.maximum(s.floor, 1 - R['h_O'][k:k + n].reshape(len(i), len(j))); k += n
            if t.closed: O[:, 0] = O[:, -1] = (O[:, 0] + O[:, -1]) / 2
            O = gaussian_filter(O, .7, mode='nearest'); a, b = np.arange(len(t.P)), np.arange(t.P.shape[1]); O = np.stack([np.interp(a, i, O[:, q]) for q in range(len(j))], 1); O = np.stack([np.interp(b, j, O[q]) for q in range(len(a))]); L.append(np.clip(mix(O, 1, .06) * np.clip(1 + .10 * np.minimum(0, t.bulge if hasattr(t, 'bulge') else bulge(t)), .5, 1), 0, 1))
        sk = (NearestNDInterpolator(Q[fine], R['s_O'][fine])(Q) if new else np.where(fine, R['s_O'], 0)).reshape(nv, nu);      # past the seam of a new head: as at the seam
        s.shade = 1 - shade * gaussian_filter(sk, .8, mode='nearest' if new else ('nearest', 'wrap')) ** (.55 if new else .9); meta = dict(rostro=int(new), spots=s.spots, swing=s.swing, hood=s.hood)
        if clip: meta['clip'] = s.clip(crown)
        for lv, spec, sz in (('luz', light, size[0]), ('densa', dense, size[1])):
            M = join([t.mesh(n, c, lambda r, q=q: half(q, r)) for q, (t, (n, c)) in enumerate(zip(W, spec))]); pic = cook(W, M, sz, L); s.save(lv, M, pic, meta, box)
    def clip(s, P, y0=-44, dy=4, na=48):
        """How far from the middle the hair may reach at each height: what is over it goes in when the game puts the hat on."""
        a = np.linspace(-np.pi, np.pi, na, endpoint=False); j = np.round((a + np.pi) / (2 * np.pi) * NA).astype(int); up = P[:s.brim]; top = up[..., 1].max(); H = np.arange(y0, top, dy); r = np.hypot(up[..., 0], up[..., 2]); T = np.zeros((len(H), na))
        for q, h in enumerate(H): m = np.where(np.abs(up[:, j, 1] - h) < dy, r[:, j], 0).max(0); m = np.where(h < 14, np.minimum(m, s.rb[j] + .5), m); T[q] = np.where(m > 0, m - 2.5 - 14 * ramp(3, 26, h), 0) if h > 0 else s.rb[j] - 2 + 20 * ramp(-8, y0, h)
        for q in range(1, len(H)): T[q] = np.where(T[q] == 0, T[q - 1] * .9, T[q])
        c = np.hypot(up[..., 0], up[..., 2]) < 58; low = up[..., 1][c & (up[..., 1] > 25)].min() - 6 if (c & (up[..., 1] > 25)).any() else 999; tall = 0
        for w in (s.head, *s.also):
            if w[:2] == 'n_': Q = (s.skin('densa', w)[0] - s.o) @ s.R; tall = max(tall, Q[np.hypot(Q[:, 0], Q[:, 2]) < 95, 1].max()); continue
            for lv in ('luz', 'densa'):
                for q in ('head', 'hair'):
                    f = f'{src}/{lv}/{w}/{q}_pos.bin'
                    if os.path.exists(f): Q = ((np.fromfile(f, F32).reshape(-1, 3) - s.c) * 1000 - s.o) @ s.R; tall = max(tall, Q[np.hypot(Q[:, 0], Q[:, 2]) < 95, 1].max())
        s.press_top = round(float(min(1, (low - 10) / (tall - 10))), 3); return dict(top=s.press_top, R=[round(float(x), 5) for x in s.R.ravel()], o=[float(x) for x in s.o], na=na, y0=y0, dy=dy, ny=len(H), r=base64.b64encode(np.clip(T * 2 + .5, 0, 255).astype(np.uint8).tobytes()).decode())
    def save(s, lv, M, pic, meta, box):
        if s.scale != 1: meta['k'] = s.scale
        if s.bones: meta['swing'] = [dict(on=b) for b, _ in s.bones]
        d = f'{out}/{lv}/{s.person}.gorro'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]; [M[k].astype(F32).tofile(f'{d}/{k}.bin') for k in ('pos', 'nrm', 'uv')]; M['idx'].astype(np.uint32).tofile(f'{d}/idx.bin')
        if s.bones: y = M['pos'][:, 1]; w = np.zeros((len(y), 4)); w[:, 1:1 + len(s.bones)] = np.stack([f(y) for _, f in s.bones], 1); w[:, 0] = 1 - w.sum(1); np.tile(np.arange(4, dtype=np.uint8) * (np.arange(4) <= len(s.bones)), (len(y), 1)).astype(np.uint8).tofile(f'{d}/joint.bin'); w.astype(F32).tofile(f'{d}/weight.bin')
        [Image.fromarray(p).save(f'{d}/{k}.png') for k, p in zip('cnr', pic)]
        if s.bones: json.dump(dict(morphs=[], tris=len(M['idx']), points=len(M['pos']), **{k: v for k, v in meta.items() if v}), open(d + '/meta.json', 'w')); print(f'{lv} {s.person}: {len(M["idx"])} triangles, {len(M["pos"])} points'); return
        n = 512; up = np.asarray(Image.fromarray(s.shade.astype(F32)).resize((n, n), Image.BICUBIC)); S = np.stack([0 * up, up, 0 * up], -1); beard = f'{out}/{lv}/{s.person}.pelo'; js = dict(col=[.05, .04, .03], bare=[.35, .2, .13])
        if os.path.exists(beard + '/piel.bin'):      # one picture for all that this person wears
            b = json.load(open(beard + '/piel.json')); B = np.fromfile(beard + '/piel.bin', np.uint8).reshape(b['size'], b['size'], 3); x0, y0, x1, y1 = b['box']; g = (np.arange(n) + .5) / n; U, V = (g * (box[2] - box[0]) + box[0] - x0) / (x1 - x0), (g * (box[3] - box[1]) + box[1] - y0) / (y1 - y0); i, j = np.nonzero((V > 0) & (V < 1))[0], np.nonzero((U > 0) & (U < 1))[0]; q = np.stack([map_coordinates(B[..., k] / 255, np.meshgrid(V[i] * b['size'] - .5, U[j] * b['size'] - .5, indexing='ij'), order=1, mode='nearest') for k in range(3)], -1); X = np.ix_(i, j); S[X] = np.stack([q[..., 0], S[X][..., 1] * q[..., 1], q[..., 2]], -1); js = dict(col=b['col'], bare=b.get('bare', js['bare'])) | ({'full': b['full']} if 'full' in b else {})
        (np.clip(S, 0, 1) * 255 + .5).astype(np.uint8).tofile(d + '/piel.bin'); json.dump(dict(box=box, size=n, **js), open(d + '/piel.json', 'w')); json.dump(dict(morphs=[], tris=len(M['idx']), points=len(M['pos']), **{k: v for k, v in meta.items() if v}), open(d + '/meta.json', 'w')); print(f'{lv} {s.person}: {len(M["idx"])} triangles, {len(M["pos"])} points')


# ------------------------------------------------------------------ what happens to felt and cloth
def bulge(t, w=5): S = np.stack([gaussian_filter(t.P[..., k], w, mode=('nearest', 'wrap' if t.closed else 'nearest')) for k in range(3)], -1); return ((t.P - S) * t.normals()).sum(-1)      # over 0: an edge; under 0: a fold
def push(P, N, d): return P + N * np.asarray(d)[..., None]
def norm(P): return Tela(P, 0, 0, 0).normals()
def dent(P, at, w, deep, rim=.18):
    """A dent as a thumb leaves it: in at `at`, a little out round it. w: how wide, one number or three."""
    d = np.sqrt((((P - np.asarray(at, float)) / w) ** 2).sum(-1)); return -deep * (np.exp(-(d * 1.5) ** 2) - rim * np.exp(-((d - 1.35) / .35) ** 2))
def age(t, dust=.2, wear=.3, seed=1, up=(0, 1, 0), grey=DUST):
    """Dust on what looks up, colour lost where it is handled, a surface that is not the same everywhere."""
    N = t.normals(); n1, n2 = noise(t.P, 38, seed), noise(t.P, 9, seed + 1); b = bulge(t); d = dust * ramp(.1, 1, N @ np.asarray(up, float)) * np.clip(.65 + .6 * n1 + .3 * n2, 0, 1.3) + dust * .8 * ramp(-.15, -.9, b) * np.clip(.6 + n2, 0, 1); w = wear * ramp(.18, 1.1, b) * np.clip(.7 + .7 * n2, 0, 1.2); t.col *= np.exp(.10 * n1 + .05 * n2)[..., None]; l = t.col.mean(-1, keepdims=True); t.col = mix(t.col, l * [1.15, 1.02, .88] * 1.9 + .012, np.clip(w, 0, 1)[..., None]); t.col = mix(t.col, grey, np.clip(d, 0, .8)[..., None]); t.rough = np.clip(t.rough + .10 * n2 + .25 * d + .1 * w, .12, 1)
def seam(t, near, gap=3.2, long=2.2, col=None, deep=.35):
    """Stitches along a row: near: distance in mm to the line they follow, rows x 1; one every `gap` mm."""
    P = t.P; r = np.abs(near).argmin(0) if near.ndim > 1 and near.shape[1] > 1 else np.full(P.shape[1], np.abs(near).argmin()); L = P[r, np.arange(P.shape[1])]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; n = round(s[-1] / gap); f = (s / s[-1] * n) % 1; on = ramp(.5 * long / gap + .06, .5 * long / gap - .06, np.abs(f - .5))[None] * ramp(.75, .35, np.abs(near)); hole = ramp(.12, .04, np.minimum(f, 1 - f))[None] * ramp(.9, .4, np.abs(near)); t.P = push(P, t.normals(), deep * on - .3 * hole - .18 * ramp(1.6, .5, np.abs(near)))
    if col is not None: t.col = mix(t.col, col, on[..., None])


RO = dict(felpa=.48, cinta=.42, fieltro=.86, tela=.92, cuero=.5); SCARLET, WINE = lin(0x7d1216), lin(0x7a1622)
def bend(P, L, d0, phi, w=30, y0=0, low=16):
    """The brim turned up (or down) by phi, an angle for each column: from d0 mm outwards, in an arc of w mm and then straight. Its thickness turns with it."""
    k = (L[:, 1] > d0) & (L[:, 2] < low); s = (L[k, 1] - d0)[:, None]; f = np.where(np.abs(phi) < 1e-4, 1e-4, phi)[None]; t = np.minimum(s / w, 1) * f; q = np.maximum(s - w, 0); X = np.sin(t) * w / f + q * np.cos(f); Y = (1 - np.cos(t)) * w / f + q * np.sin(f); h = P[k][..., 1] - y0; dr = X - s - np.sin(t) * h; P[k] = np.stack([P[k][..., 0] + np.sin(A) * dr, y0 + Y + np.cos(t) * h, P[k][..., 2] + np.cos(A) * dr], -1); return P
def lump(a, a0, w): return np.exp(-(((a - a0 + np.pi) % (2 * np.pi) - np.pi) / w) ** 2)
def soft(H, P, n, pin, h=5., frames=45, mass=.3, tension=40, shear=20, bend=6, shrink=0, gap=2.5, first=0, body=None):
    """Rows first..n of a sheet, let fall as cloth over this head (or over `body`). pin(rows): how fast each row is held, 0..1. The mesh that falls has even triangles (rings on the cloth laid flat), so that the folds are those of the cloth and not of the grid."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[first:n], axis=0), axis=2).mean(1))]; r0 = np.hypot(P[first, :, 0], P[first, :, 2]).mean() if first else 0; m = int(round(s[-1] / h)); rs = np.linspace(0, s[-1], m + 1); N = [max(1, int(round(2 * np.pi * (x + r0) / h))) for x in rs]; S = np.repeat(rs, N); W = np.concatenate([-np.pi + 2 * np.pi * (np.arange(k) + .5 * (i % 2)) / k for i, k in enumerate(N)]); r = first + np.interp(S, s, np.arange(n - first)); at = lambda A3: np.stack([map_coordinates(A3[..., c], [r, (W + np.pi) / (2 * np.pi) * NA], order=1, mode='nearest') for c in range(3)], -1); V = at(P[:n]); flat = np.stack([(S + r0) * np.sin(W), (S + r0) * np.cos(W)], 1); F = Delaunay(flat).simplices; F = F[(F >= N[0]).any(1)] if first else F; x = flat[F]; d1, d2 = x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]; back = d1[:, 0] * d2[:, 1] < d1[:, 1] * d2[:, 0]; F[back] = F[back][:, ::-1]
    if body is None: B, _, _, BF, _ = H.skin('luz'); B = (B - H.o) @ H.R; c = np.array([0, B[:, 1].max() - 90, B[:, 2].mean()]); B = c + (B - c) * .965
    else: B, BF = body
    w = np.clip(pin(r), 0, 1); w[S > s[-1] - .1] = pin(n)
    X = blender(CV=V, CF=F[:, ::-1], pin=w, BV=B, BF=BF, frames=frames, mass=mass, tension=tension, shear=shear, bend=bend, shrink=shrink, gap=gap)['X'] - V; g = np.stack([(s + r0)[:, None] * np.sin(A), (s + r0)[:, None] * np.cos(A)], -1); D = CloughTocher2DInterpolator(flat, X)(g); gone = np.isnan(D[..., 0]); D[gone] = NearestNDInterpolator(flat, X)(g[gone]); P[first:n] += D; P[:n, -1] = P[:n, 0]; return P
def bow(H, a0, y0, half, high, col, rect, lift=7, tail=0, off=1.8):
    """A flat bow on the band: two loops that puff and a knot that holds them."""
    s = np.linspace(-1, 1, 121)[None]; t = np.linspace(-1, 1, 33)[:, None]; e = np.abs(s); knot = bell(e, .13); a = a0 + s * half / H.mean; rb = np.interp((a + np.pi) % (2 * np.pi) - np.pi, A, H.rb); h = high * (.40 + .60 * ramp(.06, .55, e)) * (1 - .10 * ramp(.8, 1, e)); r = rb + off + lift * np.sin(np.pi * np.clip((e - .08) / .92, 0, 1)) ** .8 * (1 - .35 * t * t) + 5.5 * knot * (1 - .5 * t ** 4) + .5 * np.sin(t * 9 + 2 * s) * ramp(.6, .15, e) * (1 - knot); y = y0 - t * h / 2 - tail * e ** 2; r, y = np.broadcast_arrays(r, y); P = np.stack([r * np.sin(a), y, r * np.cos(a)], -1); return H.add(P, col, .42, KIND['cinta'], rect=rect, closed=False)
def near(H, P, a, d=None, y=None):
    """The place of a sheet at angle a where its profile is nearest to d (or to the height y), and the way it looks."""
    j = int(round((a + np.pi) / (2 * np.pi) * NA)); e = 0
    if d is not None: e = e + np.abs(H.L[:, 1] - d)
    if y is not None: e = e + np.abs(H.L[:, 2] - y)
    r = int(np.argmin(e)); return P[r, j], norm(P)[r, j]
def tag_brim(H): H.brim = np.nonzero((H.L[:, 1] > 3) & (H.L[:, 2] < 16))[0][0] if ((H.L[:, 1] > 3) & (H.L[:, 2] < 16)).any() else len(H.L) - 1
def cloth_of(H, P, col, kind, tag, inner=('cuero', 'forro'), rect=(0, 0, 1, 1), seen=None):
    r = np.vectorize({v: RO[k] for k, v in KIND.items()}.get)(kind); t = H.add(P, col, r, kind, rect=rect, seen=np.where(np.isin(tag, inner), .3, 1.) * (1 if seen is None else seen)); d, y = H.L[:, 1], H.L[:, 2]; e = int(np.argmax(np.where(y < 16, d, -1)))
    if d[e] > 30: a, b = np.nonzero((np.arange(len(d)) < e) & (d > 5) & (y < 16))[0], np.nonzero((np.arange(len(d)) > e) & (d > 5))[0]; t.pair = {**{int(i): int(b[np.abs(d[b] - d[i]).argmin()]) for i in a}, **{int(i): int(a[np.abs(d[a] - d[i]).argmin()]) for i in b}}
    return t
INNER = ('cuero', 'forro')
def halves(tag): return lambda q, r: q == 0 and (tag[r] in INNER or r == 0)


WHO = {}
def who(f): WHO[f.__name__] = f; return f


@who
def irving():
    """The beaver top hat of a traveller of 1829: waisted, the brim curled at the sides, the nap brushed by hand, one knock on the crown."""
    H = Hat('irving', 'h_irving', 56, (-.08, 0, .045), z=-10, press=3); C = dict(felpa=lin(0x5a493b), cinta=lin(0x2e2622), cuero=lin(0x5a3a22), forro=lin(0x6e6250))
    P, col, kind, tag = H.turn([(0, 0, 164, 0, 'felpa:felpa'), (1.06, 3, 166, 7, 'felpa:felpa'), (1.0, -3, 96, 60, 'felpa:felpa'), (1, 0, 36, 3, 'felpa:felpa'), (1, 1.5, 35.4, .5, 'cinta:cinta'), (1, 1.7, 5.5, .5, 'cinta:cinta'), (1, .6, 4.6, .4, 'felpa:felpa'), (1, 2.5, .5, 4, 'felpa:felpa'), (1, 30, 1.5, 18, 'felpa:felpa'), (1, 45.5, 8.6, 1, 'felpa:felpa'), (1, 45.7, 9.4, .4, 'cinta:cinta'), (1, 51.5, 13.4, 1.3, 'cinta:cinta'), (1, 52.2, 10.6, 1.3, 'cinta:cinta'), (1, 45.5, 5.6, .8, 'cinta:cinta'), (1, 45.3, 6.2, .3, 'felpa:felpa'), (1, 28, -1.4, 14, 'felpa:felpa'), (1, 1, -2.6, 3, 'felpa:felpa'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -4, 32, 1, 'cuero:cuero'), (1, -9, 60, 0, 'forro:tela')], C); tag_brim(H)
    d = np.maximum(0, H.L[:, 1:2] - 3) / 49 * (np.arange(len(P)) >= H.brim - 40)[:, None]; P[..., 1] += d ** 1.6 * (13 * np.sin(A) ** 2 - 7 * np.cos(A) ** 2 + 1.5 * np.sin(3 * A + 1))
    k = ramp(36, 60, P[..., 1]) * (np.arange(len(P)) < H.brim)[:, None]; N = norm(P); P = push(P, N, k * (dent(P, (62, 128, 64), (34, 26, 34), 7) + dent(P, (-96, 88, 10), (30, 44, 44), 2.6) + 1.1 * noise(P, (60, 34, 60), 3, 2)) + .35 * noise(P, 14, 4)); P[..., 1] += 1.4 * noise(P, 70, 5, 1) * ramp(120, 166, P[..., 1])
    nap = noise(np.stack([P[..., 0] * .22, P[..., 1] * 1.5, P[..., 2] * .22], -1), 3.2, 8, 2); t = cloth_of(H, P, col, kind, tag, rect=(0, 0, 1, .9)); f = kind == .5; t.P = push(t.P, t.normals(), .10 * nap * f); t.col *= np.exp(.16 * nap * f)[..., None]; t.rough = t.rough + .08 * nap * f; age(t, .16, .35, 11); bow(H, 1.62, 20.5, 25, 27, C['cinta'], (0, .91, .11, 1), 4.5)
    return H.finish([(15, 36), (3, 10)], [(44, 112), (9, 36)], half=halves(tag))


@who
def tieso():
    """The top hat that a cardboard gentleman found: no lid but the one that hangs behind, crushed twice like a bellows, green with age; birds live in it."""
    H = Hat('tieso', 'h_tieso', 60, (-.07, 0, .035), press=1); C = dict(felpa=lin(0x34352c), cinta=lin(0x4a3f31), cuero=lin(0x4a3524), forro=lin(0x5d5342))
    P, col, kind, tag = H.turn([(1.04, -2.5, 100, 0, 'forro:tela'), (1.09, -1.5, 147, 1.2, 'forro:tela'), (1.09, 1.4, 147, 1.2, 'felpa:felpa'), (1.0, -1, 88, 50, 'felpa:felpa'), (1, 0, 34, 3, 'felpa:felpa'), (1, 1.6, 33.4, .5, 'cinta:tela'), (1, 1.8, 6, .5, 'cinta:tela'), (1, .6, 5, .4, 'felpa:felpa'), (1, 2.5, .5, 4, 'felpa:felpa'), (1, 30, 1, 18, 'felpa:felpa'), (1, 54, 7, 1.3, 'felpa:felpa'), (1, 54.2, 4.2, 1.3, 'felpa:felpa'), (1, 28, -2, 14, 'felpa:felpa'), (1, 1, -2.8, 3, 'felpa:felpa'), (1, -1.6, -1.8, 1.2, 'cuero:cuero'), (1, -4, 30, 0, 'cuero:cuero')], C); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(40, 62, P[..., 1]) * up
    c = np.stack([np.sin(A) * 60, 0 * A, np.cos(A) * 60], -1)[None]; P[..., 1] += up * ramp(118, 147, P[..., 1]) * (4.5 * noise(c, 26, 3, 3) + 5 * np.maximum(0, noise(c, 11, 4, 2)) - 9 * lump(A, .7, .16) - 7 * lump(A, -2.1, .1)); w = P[..., 1] + 9 * np.sin(A + .6) + 4 * np.sin(2 * A); N = norm(P); inn = np.where((tag == 'forro')[:, None], -1, 1)
    P = push(P, N, inn * k * (-7.5 * bell(w - 74, 7) + 2.4 * bell(w - 86, 6) + 2 * bell(w - 62, 6) - 5.5 * bell(w - 108, 6) * ramp(-.4, .6, np.sin(A - .4)) + dent(P, (-70, 118, 74), (36, 30, 36), 9) + 1.8 * noise(P, (46, 20, 46), 6, 3)) + .5 * noise(P, 13, 7)); P[..., 0] += k * .07 * (P[..., 1] - 50); P[..., 2] -= k * .05 * (P[..., 1] - 50); bend(P, H.L, 6, .10 * np.sin(2 * A + .5) - .16 * lump(A, .5, .5) + .3 * lump(A, -1.8, .7) + .05 * np.sin(7 * A), 40)
    t = cloth_of(H, P, col, kind, tag, rect=(0, 0, 1, .84)); f = kind == .5; nap = noise(np.stack([P[..., 0] * .3, P[..., 1], P[..., 2] * .3], -1), 4, 8, 2) * f; t.col *= np.exp(.14 * nap)[..., None]; bald = ramp(.25, .7, noise(P, (30, 22, 30), 21, 3)) * f; t.col = mix(t.col, lin(0x5f5a48), .55 * bald[..., None]); t.kind = mix(t.kind, .75, bald * f); t.rough += .3 * bald; age(t, .42, .6, 31)
    r, a = np.meshgrid(np.linspace(0, 1, 40), A[::6], indexing='ij'); R = H.mean * 1.07; q = np.stack([np.sin(a) * r * R * .94, 3 * noise(np.stack([np.sin(a) * r, r * 0, np.cos(a) * r], -1), .8, 9, 2) + 9 * r ** 2 * np.sin(a) ** 2, np.cos(a) * r * R * 1.08], -1); q *= 1 + (.03 * np.sin(5 * a) + .02 * np.sin(11 * a + 1))[..., None] * r[..., None] ** 4; back = P[np.nonzero(H.L[:, 2] > 146)[0][0], 0]; q[..., 2] += R * 1.06; c, s = np.cos(-2.0), np.sin(-2.0); q = np.stack([q[..., 0], q[..., 1] * c - q[..., 2] * s, q[..., 1] * s + q[..., 2] * c], -1) + back + [0, -3, 0]; nq = norm(q); q = np.concatenate([q, (q - nq * 2.4)[::-1]]); l = H.add(q, C['felpa'], .55, .5, rect=(0, .85, .4, 1), must=(39, 40)); l.col[40:], l.kind[40:], l.rough[40:] = C['forro'], 1, .9; age(l, .3, .5, 33); l.col[40:] *= np.exp(.25 * noise(q[40:], 26, 4, 3))[..., None]
    H.spot('nido', [0, 118, -4]); H.finish([(16, 36), (6, 14)], [(48, 112), (22, 48)], half=halves(tag))


@who
def donjuan():
    """A chambergo that cost a mortgage: soft crown pinched in front, the right side of the brim pinned up to the crown, the rest waving with the walk."""
    H = Hat('donjuan', 'h_donjuan', 58, (-.06, 0, -.07), press=2.5); C = dict(fieltro=lin(0x2b2531), cinta=WINE, cuero=lin(0x4a2f20), forro=lin(0x4a2028), ribete=lin(0x3a3240))
    P, col, kind, tag = H.turn([(0, 0, 112, 0, 'fieltro:fieltro'), (.50, 0, 116, 30, 'fieltro:fieltro'), (.93, 0, 96, 34, 'fieltro:fieltro'), (1, 0, 32, 4, 'fieltro:fieltro'), (1, 1.9, 31, .8, 'cinta:cinta'), (1, 2.1, 6, .8, 'cinta:cinta'), (1, .8, 5, .5, 'fieltro:fieltro'), (1, 3, 1, 5, 'fieltro:fieltro'), (1, 60, 2, 20, 'fieltro:fieltro'), (1, 131, 2, .8, 'fieltro:fieltro'), (1, 131.2, 2.7, .3, 'ribete:cinta'), (1, 137, 2.4, 1.2, 'ribete:cinta'), (1, 137, -2.2, 1.2, 'ribete:cinta'), (1, 131.2, -2.4, .3, 'ribete:cinta'), (1, 131, -1.6, .8, 'fieltro:fieltro'), (1, 60, -1.6, 20, 'fieltro:fieltro'), (1, 1, -2.4, 3, 'fieltro:fieltro'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -5, 30, 0, 'cuero:cuero')], C); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(30, 58, P[..., 1]) * up; N = norm(P)
    P = push(P, N, k * (dent(P, (40, 104, 62), (30, 44, 52), 15, .1) + dent(P, (-40, 104, 62), (30, 44, 52), 15, .1) - 9 * bell(P[..., 0] - 3 * noise(P, 60, 5, 1), 15) * ramp(70, 112, P[..., 1]) * bell(P[..., 2] + 6, 74) + dent(P, (78, 66, -50), (40, 28, 40), 5) + 2.2 * noise(P, 42, 3, 3)) + .4 * noise(P, 12, 4)); P[..., 1] -= k * 5 * ramp(0, 60, P[..., 2]) * ramp(80, 116, P[..., 1])
    bend(P, H.L, 8, 1.30 * lump(A, -1.65, .80) - .10 * lump(A, .1, .5) + .13 * np.sin(3 * A + .4) * (1 - lump(A, -1.65, .9)) + .10 * lump(A, 2.0, .6) + .03 * np.sin(8 * A), 36, 0); t = cloth_of(H, P, col, kind, tag, seen=np.where(H.L[:, 1] > 3, .62, 1.), rect=(0, 0, 1, .92)); age(t, .15, .28, 41); bow(H, -1.15, 18.5, 30, 24, WINE, (0, .93, .13, 1), 7, 2)
    p, n = near(H, P, -1.35, 2, 20); H.spot('pluma', p + n * 6, n); H.finish([(17, 40), (3, 10)], [(48, 120), (9, 36)], half=halves(tag))


@who
def maese():
    """The organist's low hat with a stub of candle stuck on the brim: he does not need it, the scores do. Years of wax."""
    H = Hat('maese', 'h_maese', 58, (-.06, 0, .02), press=2.5); C = dict(fieltro=lin(0x27252a), cinta=lin(0x1b191d), cuero=lin(0x3f2c1f), forro=lin(0x3a3532), cera=lin(0xd8c79a))
    P, col, kind, tag = H.turn([(0, 0, 100, 0, 'fieltro:fieltro'), (.80, 0, 103, 14, 'fieltro:fieltro'), (.94, 0, 90, 14, 'fieltro:fieltro'), (1, 0, 26, 4, 'fieltro:fieltro'), (1, 1.6, 25.2, .6, 'cinta:cinta'), (1, 1.8, 6, .6, 'cinta:cinta'), (1, .7, 5, .5, 'fieltro:fieltro'), (1, 3, 1, 5, 'fieltro:fieltro'), (1, 50, 0, 20, 'fieltro:fieltro'), (1, 108, 3, 1.4, 'fieltro:fieltro'), (1, 108.3, -.6, 1.4, 'fieltro:fieltro'), (1, 50, -3.2, 20, 'fieltro:fieltro'), (1, 1, -2.4, 3, 'fieltro:fieltro'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -5, 30, 0, 'cuero:cuero')], C); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(26, 50, P[..., 1]) * up; N = norm(P)
    P = push(P, N, k * (dent(P, (10, 104, 10), (60, 60, 66), 9, .1) + dent(P, (-84, 70, 20), (34, 30, 40), 6) + 2.4 * noise(P, 46, 3, 3)) + .5 * noise(P, 13, 4)); bend(P, H.L, 8, -.10 - .10 * lump(A, .5, .5) + .16 * lump(A, -1.7, .8) + .12 * lump(A, 1.9, .7) + .05 * np.sin(5 * A) - .12 * lump(A, 3.1, .6), 50)
    p, n = near(H, P, .62, 34); j = np.linalg.norm((P - p) * [1, .7, 1], axis=-1); th = noise(P, 9, 14, 2); m = np.zeros(j.shape); top = (np.arange(len(P)) >= H.brim)[:, None] & (norm(P)[..., 1] > .1)
    m = np.maximum(m, ramp(27, 24, j + 7 * th)); r = np.random.default_rng(3)
    for _ in range(26): q = P[H.brim + 40, int(NA * (.5 + .62 / 6.283))] * 0 + near(H, P, .62 + r.normal(0, .42), r.uniform(12, 104))[0]; m = np.maximum(m, ramp(1, .72, np.linalg.norm(P - q, axis=-1) / r.uniform(1.6, 4.6)))
    m = m * top; t = cloth_of(H, P, col, kind, tag, seen=np.where((H.L[:, 1] > 3) & (np.arange(len(P)) > np.argmax(H.L[:, 1])), .5, 1.)); age(t, .34, .4, 51); t.P = push(t.P, t.normals(), m * (1.6 + 1.6 * bell(j, 19))); t.col = mix(t.col, C['cera'] * np.exp(.12 * th)[..., None], m[..., None]); t.kind = np.where(m > .5, 0, t.kind); t.rough = mix(t.rough, .34, m); H.spot('vela', p + n * 2.4, n); H.finish([(17, 38)], [(48, 116)], half=halves(tag))


@who
def amolao():
    """A black brim as wide as a cart wheel, for a man of two metres: it sags with its own weight, the edge gnawed by the road."""
    H = Hat('amolao', 'h_amolao', 60, (-.05, 0, .05), press=2.5); C = dict(fieltro=lin(0x25232a), cinta=lin(0x35303a), cuero=lin(0x3f2c1f), forro=lin(0x3a3532))
    P, col, kind, tag = H.turn([(0, 0, 118, 0, 'fieltro:fieltro'), (.80, 0, 121, 18, 'fieltro:fieltro'), (.93, 0, 104, 20, 'fieltro:fieltro'), (1, 0, 34, 4, 'fieltro:fieltro'), (1, 1.8, 33.2, .7, 'cinta:cinta'), (1, 2, 6, .7, 'cinta:cinta'), (1, .7, 5, .5, 'fieltro:fieltro'), (1, 4, 1, 6, 'fieltro:fieltro'), (1, 120, 1, 30, 'fieltro:fieltro'), (1, 372, 1.6, 1.8, 'fieltro:fieltro'), (1, 372.3, -2.2, 1.8, 'fieltro:fieltro'), (1, 120, -2.2, 30, 'fieltro:fieltro'), (1, 1, -2.4, 3, 'fieltro:fieltro'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -5, 32, 0, 'cuero:cuero')], C, step=1.3); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(32, 58, P[..., 1]) * up; N = norm(P)
    P = push(P, N, k * (dent(P, (0, 122, 4), (44, 60, 84), 13, .1) + dent(P, (70, 90, 60), (36, 34, 40), 6) + 2.4 * noise(P, 50, 3, 3)) + .5 * noise(P, 14, 4)); d = np.maximum(0, H.L[:, 1:2] - 10) * (~up); f = d / 362; c = np.stack([np.sin(A) * 60, 0 * A, np.cos(A) * 60], -1)[None]; s = 1 - f ** 6 * (.016 + .012 * noise(c, 9, 6, 3) + .035 * lump(A, 2.3, .06) + .03 * lump(A, -.9, .045)); P[..., 0] *= s; P[..., 2] *= s; P[..., 1] += f ** 1.3 * (30 * np.cos(2 * A + .4) - 16 + 9 * np.sin(3 * A + 1)) + f ** 2 * (7 * np.sin(7 * A) + 5 * np.sin(11 * A + 2)) + f * 5 * noise(P, 120, 8, 2)
    t = cloth_of(H, P, col, kind, tag, seen=np.where(H.L[:, 1] > 3, np.where(np.arange(len(P)) > np.argmax(H.L[:, 1]), .3, .5), 1.)); age(t, .34, .5, 61); H.finish([(16, 40)], [(48, 124)], half=halves(tag), reach=90)


def teja(name, head, y, tilt, z, scarlet, dust, wear, seed, also=(), wave=.05, out=1):
    """The red hat of the officers: low round crown, stiff brim curled at both sides, black band, and a black tassel each side."""
    H = Hat(name, head, y, tilt, z=z, press=2.5, also=also); C = dict(fieltro=scarlet, cinta=lin(0x1d1b20), cuero=lin(0x3f2418), forro=lin(0x5a1014), ribete=scarlet * .55)
    P, col, kind, tag = H.turn([(0, 0, 80, 0, 'fieltro:fieltro'), (.62, 0, 80, 20, 'fieltro:fieltro'), (.94, 0, 64, 24, 'fieltro:fieltro'), (1, 0, 27, 4, 'fieltro:fieltro'), (1, 1.8, 26.2, .7, 'cinta:cinta'), (1, 2, 6, .7, 'cinta:cinta'), (1, .7, 5, .5, 'fieltro:fieltro'), (1, 3, 1, 5, 'fieltro:fieltro'), (1, 80, 1.6, 26, 'fieltro:fieltro'), (1, 124, 6, .8, 'fieltro:fieltro'), (1, 124.2, 6.7, .3, 'ribete:cinta'), (1, 130, 8, 1.3, 'ribete:cinta'), (1, 130.4, 3.6, 1.3, 'ribete:cinta'), (1, 124.2, 2, .3, 'ribete:cinta'), (1, 124, 2.7, .8, 'fieltro:fieltro'), (1, 80, -1.8, 26, 'fieltro:fieltro'), (1, 1, -2.4, 3, 'fieltro:fieltro'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -5, 26, 0, 'cuero:cuero')], C); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(26, 46, P[..., 1]) * up; N = norm(P)
    P = push(P, N, k * (dent(P, (30 - seed * 9 % 60, 80, 20), (50, 50, 56), 3 + seed % 4, .1) + 1.6 * noise(P, 46, seed, 3)) + .4 * noise(P, 13, 4)); bend(P, H.L, 20, .34 * np.sin(A) ** 4 - .07 * np.cos(A) ** 2 + wave * np.sin(3 * A + seed) + wave * .5 * np.sin(5 * A), 80); t = cloth_of(H, P, col, kind, tag, seen=np.where(H.L[:, 1] > 3, .62, 1.)); age(t, dust, wear, 71 + seed)
    for s, n in ((1, 'izq'), (-1, 'der')): 
        p, q = near(H, P, s * 1.75, 9)
        if out > 1:      # out on the brim, clear of the ears: from its lower side
            X = P.reshape(-1, 3); r = np.hypot(p[0], p[2]) + out; w = np.array([p[0], 0, p[2]]) / np.hypot(p[0], p[2]) * r; c = X[np.hypot(X[:, 0] - w[0], X[:, 2] - w[2]) < 6]; p, q = c[c[:, 1].argmin()] + [0, .5, 0], np.array([0, -1., 0])
        H.spot('borla_' + n, p + q * min(out, 1), q)
    return H, t, tag

@who
def ortiz(): H, t, tag = teja('ortiz', 'n_ortiz', 66, (-.42, 0, .08), -30, lin(0x96393a), .40, .6, 3, wave=.09, out=54); H.finish([(16, 38)], [(46, 116)], half=halves(tag))
@who
def oficial(): H, t, tag = teja('oficial', 'h_of1', 58, (-.08, 0, .03), -12, SCARLET, .12, .3, 1, also=('h_of2', 'h_of3')); H.finish([(16, 38)], [(46, 116)], half=halves(tag))


@who
def sereno():
    """The plate cap of the night watch: grey cloth over a wire that is no longer round, red band, a peak of patent leather that has been sat on."""
    H = Hat('sereno', 'h_grey', 44, (-.05, 0, .05), z=-8, press=2.5); C = dict(pano=lin(0x44474d), roja=lin(0x8f1f22), cuero=lin(0x3f2c1f), forro=lin(0x2e2a2a), vivo=lin(0x7a1c20))
    P, col, kind, tag = H.turn([(0, 0, 80, 0, 'pano:tela'), (.95, 0, 84, 40, 'pano:tela'), (1, 15, 85, 4, 'pano:tela'), (1, 17.2, 84, .8, 'vivo:tela'), (1, 18.6, 81.5, 1.2, 'vivo:tela'), (1, 16.8, 79.4, .8, 'pano:tela'), (1, 13, 66, 14, 'pano:tela'), (1, 1, 36, 4, 'pano:tela'), (1, 2.6, 35, .8, 'roja:tela'), (1, 2.6, 5, .8, 'roja:tela'), (1, 1.4, 4, .5, 'pano:tela'), (1, 1.4, -2, 1.2, 'pano:tela'), (1, -1.4, -2, 1.2, 'cuero:cuero'), (1, -5, 30, 0, 'cuero:cuero')], C); H.brim = np.nonzero(H.L[:, 2] < -1)[0][0]; k = ramp(38, 56, P[..., 1]); N = norm(P)
    P = push(P, N, k * (1.5 * noise(P, 40, 3, 3) + 1.4 * np.sin(A * 22 + 3 * noise(P, 50, 9, 1)) * bell(P[..., 1] - 56, 12)) + .2 * noise(P, 9, 4)); rr = np.hypot(P[..., 0], P[..., 2]); P[..., 1] += k * (-7 * bell(rr, 62) * (1 + .5 * noise(P, 60, 6, 1)) + (5 * np.sin(A * 2 + 1) + 5 * np.cos(A)) * ramp(50, 84, P[..., 1]) * ramp(0, 90, rr)); t = cloth_of(H, P, col, kind, tag, rect=(0, 0, 1, .76)); seam(t, np.where(kind[:, :1] > .9, H.L[:, 2:] - 33, 99), 2.4, 1.6, lin(0x5a1416)); age(t, .22, .45, 81)
    q = np.r_[np.linspace(0, 1, 30), np.linspace(1, 0, 24)][:, None]; a = np.linspace(-1.12, 1.12, 121)[None]; low = np.r_[np.zeros(30), np.ones(24)][:, None]; rb = np.interp(a, A, H.rb); lg = 47 * np.maximum(np.cos(a * 1.36), 0) ** .55; edge = 1 - bell(1 - q, .06) * low * .0; r = rb + 1.5 + q * lg; y = 5 - 21 * q ** 1.35 - 7 * (1 - np.cos(a)) - 1.9 * low + 2.4 * np.sin(a * 2.2) * q - 2.2 * bell(a - .35, .22) * bell(q - .8, .3); y = y + .9 * bell(q - .93, .035) * (1 - low); r, y = np.broadcast_arrays(r, y); p = np.stack([r * np.sin(a), y, r * np.cos(a)], -1); v = H.add(p, lin(0x17171b), .20, 0, rect=(0, .78, .62, 1), closed=False, must=(29, 30)); v.rough += np.where(low > 0, .4, .22 * ramp(.1, .8, noise(p, 16, 5, 3)) + .25 * ramp(.9, 1, q)); w = ramp(.35, .8, noise(p, (22, 22, 5), 15, 3)) * .4 + .4 * bell(q - 1, .04); v.col = mix(v.col, lin(0x5b5348), (w * (1 - low * .6))[..., None])
    p, n = near(H, P, .02, 2.6, 20); H.spot('chapa', p + n * 1, n); H.finish([(15, 36), (6, 12)], [(44, 108), (18, 44)], half=halves(tag))


@who
def nino():
    """A sailor's cap for a boy of sixty: white drill gone soft, the plate fallen to one side, navy band."""
    H = Hat('nino', 'h_nino', 60, (-.20, 0, .10), z=-18, press=2.5); C = dict(lona=lin(0xd9d3c2), azul=lin(0x222f55), cuero=lin(0x9b8a6c), forro=lin(0xb5ab95))
    P, col, kind, tag = H.turn([(0, 0, 58, 0, 'lona:tela'), (.9, 0, 60, 30, 'lona:tela'), (1, 27, 56, 8, 'lona:tela'), (1, 22, 42, 9, 'lona:tela'), (1, 1, 26, 5, 'lona:tela'), (1, 2.4, 25.2, .8, 'azul:tela'), (1, 2.4, -3, .9, 'azul:tela'), (1, -1.2, -3, 1, 'cuero:cuero'), (1, -4, 14, 0, 'forro:tela')], C); n = np.nonzero(H.L[:, 2] < 25.5)[0][0]; H.brim = np.nonzero((H.L[:, 2] < 2) & (np.arange(len(P)) > n))[0][0]
    P = soft(H, P, n, lambda i: ramp(n - 12, n - 2, i), frames=40, mass=.32, bend=5); N = norm(P); k = ramp(24, 34, H.L[:, 2:3]) * (np.arange(len(P)) < n)[:, None]; P = push(P, N, k * (.9 * noise(P, 24, 5, 3)) + .15 * noise(P, 8, 6)); t = cloth_of(H, P, col, kind, tag); e = np.arange(len(P)); m = int(np.argmax(H.L[:n, 1])); seam(t, np.where(e < n, (e - m - 5) * .8, 99.)[:, None], 2.6, 1.7, lin(0xb9b19d)); y = ramp(-.1, .7, noise(P, 34, 9, 3)) * k; t.col = mix(t.col, lin(0xb79f6e), .38 * y[..., None]); age(t, .16, .1, 91)
    p, q = near(H, P, -3.0, 2.4, 10); H.spot('cintas', p + q * 1, q); H.finish([(15, 36)], [(46, 112)], half=halves(tag))


@who
def candao():
    """The velvet cap of the uncle of the padlocks: pleated into the band, a narrow turned brim, a coin and one long feather."""
    H = Hat('candao', 'h_candao', 58, (-.10, 0, .12), z=-14, press=2.5); C = dict(velludo=lin(0x33243c), ala=lin(0x2a1d31), cuero=lin(0x4a2f20), forro=lin(0x5a1f28))
    P, col, kind, tag = H.turn([(0, 0, 62, 0, 'velludo:felpa'), (.8, 0, 64, 30, 'velludo:felpa'), (1, 42, 46, 24, 'velludo:felpa'), (1, 27, 26, 14, 'velludo:felpa'), (1, 1, 17, 4, 'velludo:felpa'), (1, 2.6, 16.2, .8, 'ala:cinta'), (1, 2.8, -2.6, .9, 'ala:cinta'), (1, -1.4, -2.6, 1.2, 'cuero:cuero'), (1, -4, 8, 0, 'forro:tela')], C); n = np.nonzero(H.L[:, 2] < 16.8)[0]; n = n[n > np.argmax(H.L[:, 1])][0]; H.brim = np.nonzero((H.L[:, 2] < -2) & (np.arange(len(P)) > n))[0][0]; e = np.arange(len(P))[:, None]; h = np.clip(e / n, 0, 1)
    c = np.stack([np.sin(A) * 60, 0 * A, np.cos(A) * 60], -1)[None]; ph = 34 * A + 2.2 * noise(c, 40, 4, 2); P = soft(H, P, n, lambda i: ramp(n - 14, n - 2, i), frames=40, mass=.35, bend=2); N = norm(P); fold = np.abs(np.sin(ph / 2)) ** .7 - .6; P = push(P, N, (e < n) * (4.2 * fold * ramp(.52, .9, h) * ramp(1.0, .94, h) + 1.4 * fold * ramp(.2, .6, h)) + .8 * noise(P, 26, 5, 3) * ramp(1.05, .9, e / n))
    t = cloth_of(H, P, col, kind, tag); t.rough = np.where(kind == .5, .7, t.rough); N = t.normals(); t.col *= (1 + .9 * np.clip(noise(P, (20, 9, 20), 7, 3), -.6, 1) * (kind == .5) * .4)[..., None]; age(t, .22, .55, 101)
    p, q = near(H, P, .42, 38, 40); q = unit(np.array([.40, .22, .90])); k = P[(np.linalg.norm(P - p, axis=2) < 17) & (np.arange(len(P)) < n)[:, None]]; H.spot('moneda', p + q * (((k - p) @ q).max() + .6), q); p, q = near(H, P, -1.3, 34, 30); H.spot('pluma', p - q * 2, q); H.finish([(17, 40)], [(48, 128)], half=halves(tag))


@who
def chiflo():
    """The knife grinder's beret: one piece of felted wool pulled down on the right, with its stalk."""
    H = Hat('chiflo', 'h_chiflo', 62, (-.14, 0, -.12), z=-20, press=2); C = dict(lana=lin(0x2f323c), cuero=lin(0x2a2320), forro=lin(0x2a2c33))
    P, col, kind, tag = H.turn([(0, 0, 74, 0, 'lana:fieltro'), (.028, 0, 73, .5, 'lana:fieltro'), (.032, 0, 63, 3, 'lana:fieltro'), (.86, 0, 62, 30, 'lana:fieltro'), (1, 36, 44, 22, 'lana:fieltro'), (1, 27, 18, 14, 'lana:fieltro'), (1, 1, 6, 6, 'lana:fieltro'), (1, 1.8, -2, 1.4, 'cuero:cuero'), (1, -1.4, -2, 1.2, 'cuero:cuero'), (1, -4, 7, 0, 'forro:tela')], C); n = np.nonzero((H.L[:, 1] < 3) & (H.L[:, 2] < 10))[0][0]; H.brim = np.nonzero(H.L[:, 2] < -1)[0][0]; e = np.arange(len(P))
    s = np.nonzero(H.L[:, 0] * H.mean > 5)[0][0]; q = P[s:n].copy(); d = soft(H, q.copy(), n - s, lambda i: ramp(n - s - 9, n - s - 2, i), frames=45, mass=.4, bend=5) - q; P[s:n] += d; P[:s] += d[0].mean(0); N = norm(P); k = (e < n)[:, None] & (e > s)[:, None]; P = push(P, N, k * (1.3 * noise(P, 34, 5, 3) + .35 * noise(P, 9, 6))); t = cloth_of(H, P, col, kind, tag); t.kind[kind[:, 0] == 0] = 0; age(t, .30, .30, 111); H.finish([(16, 36)], [(46, 112)], half=halves(tag))


@who
def mendigo1():
    """A brown felt that has slept in the street: brim fallen, a hole in the crown, a patch sewn by its owner."""
    H = Hat('mendigo1', 'h_wood', 58, (.02, 0, .09), press=0); H.hood = True; C = dict(fieltro=lin(0x6b5338), cinta=lin(0x3d2f22), cuero=lin(0x3f2c1f), forro=lin(0x4a3a2a))
    P, col, kind, tag = H.turn([(0, 0, 102, 0, 'fieltro:fieltro'), (.72, 0, 104, 24, 'fieltro:fieltro'), (.93, 0, 84, 26, 'fieltro:fieltro'), (1, 0, 24, 4, 'fieltro:fieltro'), (1, 1.6, 23.2, .7, 'cinta:tela'), (1, 1.8, 8, .7, 'cinta:tela'), (1, .7, 7, .5, 'fieltro:fieltro'), (1, 3, 1, 5, 'fieltro:fieltro'), (1, 40, -2, 20, 'fieltro:fieltro'), (1, 74, -5, 1.6, 'fieltro:fieltro'), (1, 74, -8.4, 1.6, 'fieltro:fieltro'), (1, 40, -5, 20, 'fieltro:fieltro'), (1, 1, -2.6, 3, 'fieltro:fieltro'), (1, -1.6, -1.6, 1.2, 'cuero:cuero'), (1, -5, 26, 0, 'cuero:cuero')], C); tag_brim(H); up = (np.arange(len(P)) < H.brim)[:, None]; k = ramp(24, 48, P[..., 1]) * up; N = norm(P)
    P = push(P, N, k * (dent(P, (6, 104, 14), (40, 50, 74), 17, .1) + dent(P, (66, 74, 56), (38, 34, 40), 9) + dent(P, (-80, 62, -20), (34, 28, 50), 8) + 3.4 * noise(P, 38, 3, 3)) + .7 * noise(P, 12, 4)); c = np.stack([np.sin(A) * 60, 0 * A, np.cos(A) * 60], -1)[None]; f = np.clip((H.L[:, 1:2] - 6) / 68, 0, 1) * (~up); s = 1 - f ** 5 * (.03 + .03 * noise(c, 9, 6, 3) + .05 * lump(A, 1.2, .07)); P[..., 0] *= s; P[..., 2] *= s; bend(P, H.L, 6, -.20 - .22 * lump(A, .7, .5) + .42 * lump(A, -.6, .5) + .14 * np.sin(4 * A) - .25 * lump(A, 2.9, .7), 46)
    t = cloth_of(H, P, col, kind, tag); g = noise(P, 30, 12, 3); t.col *= np.exp(.22 * g)[..., None]; sweat = bell(P[..., 1] - 27 - 5 * noise(c, 14, 9, 2), 9) * up; t.col *= (1 - .45 * sweat)[..., None]; q, qn = near(H, P, .95, y=62); u = P - q; T1 = unit(np.cross([0, 1, 0], qn)); T2 = np.cross(qn, T1); x, y = u @ T1, u @ T2; m = np.maximum(np.abs(x + .12 * y), np.abs(y - .1 * x)) + .8 * noise(P, 7, 3, 1); on = ramp(16.5, 15.5, m) * (np.linalg.norm(u, axis=-1) < 40); t.P = push(t.P, t.normals(), 1.2 * on); st = ramp(1.1, .6, np.abs(m - 13.6)) * (np.cos((np.where(np.abs(x) > np.abs(y), y, x)) * 1.5) > .1) * (on > .5); t.col = mix(t.col, lin(0x5c6470), on[..., None]); t.col = mix(t.col, lin(0xc9bd9c), st[..., None]); t.P = push(t.P, t.normals(), .5 * st); t.kind = np.where(on > .5, 1, t.kind)
    q, _ = near(H, P, -.75, y=70); hole = ramp(9, 7.4, np.linalg.norm((P - q) * [1, 1.3, 1], axis=-1) + 2.6 * noise(P, 6, 5, 2)); rim = bell(np.linalg.norm((P - q) * [1, 1.3, 1], axis=-1) - 9.5, 2.4); t.col = mix(t.col, np.array([.004, .003, .003]), hole[..., None]); t.P = push(t.P, t.normals(), 1.1 * rim - 2.4 * hole); age(t, .42, .5, 121); H.finish([(17, 38)], [(48, 116)], half=halves(tag))


@who
def mendigo2():
    """A cloth cap of no shape: eight pieces and a button, the peak snapped to it and long since unsnapped."""
    H = Hat('mendigo2', 'h_grey', 54, (-.05, 0, .10), z=-10, press=2); C = dict(pano=lin(0x5b5546), cuero=lin(0x3a2c20), forro=lin(0x4a4334))
    P, col, kind, tag = H.turn([(0, 0, 70, 0, 'pano:tela'), (.07, 0, 69.5, 1, 'pano:tela'), (.075, 0, 66, 1.5, 'pano:tela'), (.8, 0, 66, 34, 'pano:tela'), (1, 24, 40, 20, 'pano:tela'), (1, 14, 16, 12, 'pano:tela'), (1, 1.6, 4, 4, 'pano:tela'), (1, 1.6, -3, 1.4, 'pano:tela'), (1, -1.4, -3, 1.2, 'cuero:cuero'), (1, -4, 6, 0, 'forro:tela')], C); n = np.nonzero((H.L[:, 1] < 2.4) & (H.L[:, 2] < 8))[0][0]; H.brim = np.nonzero(H.L[:, 2] < -2)[0][0]; e = np.arange(len(P))[:, None]; P = soft(H, P, n, lambda i: ramp(n - 10, n - 2, i), frames=45, mass=.4, bend=2.5); N = norm(P); g = np.abs((A * 8 / (2 * np.pi) + .5) % 1 - .5) * 2 * np.pi / 8 * np.hypot(P[..., 0], P[..., 2]); k = (e < n) & (e > 12); P = push(P, N, k * (1.2 * noise(P, 28, 5, 3) - 1.3 * bell(g, 1.3) + .7 * bell(g - 3, 1.6)) + .2 * noise(P, 8, 6))
    t = cloth_of(H, P, col, kind, tag, rect=(0, 0, 1, .80)); pat = np.cos(P[..., 0] * .9 + P[..., 1] * .5) * np.cos(P[..., 2] * .9 + P[..., 1] * .6); w = [(np.sin(P @ np.array(v)) > .93) for v in ([.22, 0, 0], [0, .16, .22])]; t.col = mix(t.col, lin(0x3e3a30), (.45 * (w[0] | w[1]) * (kind > .9))[..., None]); t.col *= np.exp(.16 * noise(P, 30, 8, 3))[..., None]; age(t, .34, .5, 131)
    q = np.r_[np.linspace(0, 1, 26), np.linspace(1, 0, 20)][:, None]; a = np.linspace(-1.05, 1.05, 111)[None]; low = np.r_[np.zeros(26), np.ones(20)][:, None]; rb = np.interp(a, A, H.rb); r = rb + 1.4 + q * 44 * np.maximum(np.cos(a * 1.42), 0) ** .6; y = 3 - 15 * q ** 1.3 - 9 * (1 - np.cos(a)) - 3 * low * (1 - .3 * bell(q - 1, .1)) + 2.6 * np.sin(a * 2.6 + 1) * q; r, y = np.broadcast_arrays(r, y); p = np.stack([r * np.sin(a), y, r * np.cos(a)], -1); v = H.add(p, C['pano'], .92, 1, rect=(0, .82, .52, 1), closed=False, must=(25, 26)); w = [(np.sin(p @ np.array(x)) > .93) for x in ([.22, 0, 0], [0, .16, .22])]; v.col = mix(v.col, lin(0x3e3a30), (.45 * (w[0] | w[1]))[..., None]); seam(v, np.where(low < 1, (q - .9) * 40, 99.), 2.6, 1.7, lin(0x2e2a22)); age(v, .3, .6, 133); H.finish([(16, 36), (6, 12)], [(46, 112), (16, 40)], half=halves(tag))


def hood(name, wide, deep, tip, lean, seed):
    """The pointed hood of the Office: a cone of cardboard under the red cloth, and from the brow down the cloth alone, over the face and the short cape. The shoulders it falls on are those that the game builds and poses (hombros.json: body and clothes of two officers, from tools/pelos/ropa.mjs)."""
    H = Hat(name, 'h_of1', 42, (-.06, 0, 0), z=-15); H.rb = 1 / np.hypot(np.sin(A) / wide, np.cos(A) / deep); H.mean = H.rb.mean(); H.scale = 1.35; H.floor = .62; C = dict(roja=SCARLET, forro=SCARLET * .45); L = 268
    P, col, kind, tag = H.turn([(0, 0, tip, 0, 'roja:tela'), (0, 5, tip - 3, 3, 'roja:tela'), (1, 2.4, 9, 5, 'roja:tela'), (1, .6, 0, 4, 'roja:tela'), (1, .6 + .62 * L, -.76 * L, 0, 'roja:tela')], C, step=1.5); fr = lump(A, 0, .85); q = np.maximum(0, H.L[:, 1:2] - .6) * (H.L[:, 2:3] < 1); g = .42 * fr; P[..., 0] -= np.sin(A) * q * g; P[..., 2] -= np.cos(A) * q * g; P[..., 1] -= q * .20 * fr; n = len(P); b = int(np.argmin(np.abs(H.L[:, 2] - 3)))
    t = np.clip((P[..., 1] - 180) / (tip - 180), 0, 1); P[..., 2] -= 46 * t ** 2; P[..., 0] += lean * t ** 1.6; up = (np.arange(n) < b)[:, None]; N = norm(P); r = np.hypot(P[..., 0], P[..., 2]); P = push(P, N, up * ramp(10, 60, P[..., 1]) * (2.6 * noise(P, 90, seed, 2) - 2.6 * bell((np.pi - np.abs(A)) * H.rb * (1 - t), 2.2) + 1.6 * np.sin(P[..., 1] * .05 + 2.4 * np.sin(A + seed)) * ramp(.35, 1, t)))
    B, BF, o = [], [], 0
    for J, k in ((J, k) for J in json.load(open(f'{src}/hombros.json')) for k in ('body', 'props')): q = (np.array(J[k]['P']).reshape(-1, 3) - H.c) * 1000; f = np.array(J[k]['I']).reshape(-1, 3); f = f[((q[f][..., 1] < -75) & (q[f][..., 1] > -620) & (np.abs(q[f][..., 0]) < 420)).all(1)]; u, i = np.unique(f, return_inverse=True); B.append(q[u]); BF.append(i.reshape(-1, 3) + o); o += len(u)
    hp, _, _, hf, _ = H.skin('luz'); c = np.array([0, 10., 0]); B.append(c + (hp - c) * [.93, .95, .90]); BF.append(hf + o); B = (np.concatenate(B) - H.o) @ H.R; P = soft(H, P, n, lambda i: ramp(b + 9, b + 2, i), h=7., frames=90, mass=.4, tension=45, shear=20, bend=5, gap=5., first=b - 6, body=(B, np.concatenate(BF)))
    q = np.fromfile(f'{src}/luz/h_of1/head_m_blinkL.bin', F32).reshape(-1, 3); q = np.linalg.norm(q, axis=1); eyes = ((H.skin('luz')[0] - H.o) @ H.R)[q > .5 * q.max(), 1].mean(); w = np.max([ramp(38, 14, np.hypot((P[..., 0] - s * 27.5) * .8, P[..., 1] - eyes)) for s in (1, -1)], 0) * (P[..., 2] > 0) * (np.arange(len(P)) >= b)[:, None]; P = mix(P, np.stack([gaussian_filter(P[..., c], (9, 16)) for c in range(3)], -1), gaussian_filter(w, 3)[..., None])      # nobody can see through a fold: the cloth is flat round the eyes
    N = norm(P); k = ramp(b, b + 30, np.arange(n))[:, None]; P = push(P, N, k * (.7 * noise(P, 26, seed + 3, 3)) + .15 * noise(P, 8, seed + 4)); N = norm(P)
    inn = (P - N * 2.6)[::-1][:10]; P = np.concatenate([P, inn]); col = np.concatenate([np.broadcast_to(col, (n, 1, 3)), np.broadcast_to(C['forro'], (10, 1, 3))]); H.brim = n - 1; T = H.add(P, col, .92, 1, must=(b, n - 1, n), seen=np.r_[np.where(np.arange(n) < b, .55, .62), np.full(10, .4)]); e = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, ::40], axis=0), axis=2).mean(1))]; seam(T, np.where(np.arange(len(P)) < n, e - e[n - 1] + 11, 99.)[:, None], 3.4, 2.2, SCARLET * .5); T.P[:n] = push(T.P[:n], N, .8 * bell(e[:n] - e[n - 1] + 5, 5)[:, None]); age(T, .07, .06, 140 + seed, grey=lin(0x8a6a5c)); f = noise(P, 60, seed + 9, 3); T.col *= np.exp(.10 * f)[..., None]
    for s in (1, -1):      # the holes for the eyes: almonds, the edge turned in and stitched, and in the dark something wet that looks at you
        g = np.hypot(P[b:n, NA // 4:3 * NA // 4, 0] - s * 27.5, P[b:n, NA // 4:3 * NA // 4, 1] - eyes); r, j = np.unravel_index(np.argmin(g), g.shape); r, j = r + b, j + NA // 4; w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[r], axis=0), axis=1))]; x, y = (w - w[j])[None], (e[r] - e)[:, None] + s * .05 * (w - w[j])[None]; on = (np.arange(len(P)) < n)[:, None]; d = np.where(on, 23.3 - np.hypot(x, np.abs(y) + 14.8), -99); hole = ramp(-.4, .5, d); eye = np.hypot(x - s * 1.0, y - .5); ball = np.clip(1 - (eye / 11) ** 2, 0, 1) ** .5 * hole; iris = ramp(5.6, 5.0, eye)
        T.P = push(T.P, T.normals(), 1.7 * bell(d + 1.7, 1.25) - 5.5 * ramp(-.2, 1.6, d) + 4.5 * ball); deepn = mix(np.array([.0022, .0018, .0016]), mix(np.array([.017, .015, .0135]), np.array([.006, .0045, .003]), iris[..., None]) * ramp(0, 4, d)[..., None] + .0015, ramp(.3, .8, ball)[..., None]); T.col = mix(T.col, deepn, hole[..., None]); T.kind = np.where(hole > .5, 0, T.kind); T.rough = np.where(hole > .5, mix(.95, .24, ramp(.35, .8, ball)), T.rough); st = bell(d + 5, .55) * (np.cos(np.arctan2(y * 1.9, x) * 17) > -.2); T.col = mix(T.col, SCARLET * .42, (.8 * st + .35 * bell(d + 3.4, .5))[..., None]); T.P = push(T.P, T.normals(), .35 * st)
    H.bones = [('Neck', lambda y: ramp(-55, -110, y) * (1 - ramp(-105, -190, y))), ('Spine2', lambda y: ramp(-105, -190, y))]; H.finish([(24, 64)], [(74, 152)], half=lambda q, r: r < b - 20, clip=False, size=(512, 1024))

@who
def capirote(): hood('capirote', 101, 118, 545, 0, 2)
@who
def benitez(): hood('benitez', 113, 131, 555, 30, 5)


for n in names.split(',') if names != 'todos' else WHO: WHO[n]()
