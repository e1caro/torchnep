"""Step 6: the four pictures of the game: colour, normals, and AO + roughness + cavity.
    python -B relieve.py names...   -> <workshop>/piel/<name>/: color.png normal.png arc.png (2048), m_*.png for the phone"""
import subprocess, sys
from acaba import Persona, unit
from comun import *
from lienzo import *
from malla import EC
from gente import GENTE      # after lienzo, which has a path of that name
from piel_foto import lin, srgb

BL = os.environ.get('BLENDER', os.path.expanduser('~/Apps/Blender-5.3.1/blender.exe')); S = 2048


def dual(Pu, Pv):
    a, b, c = (Pu * Pu).sum(2), (Pu * Pv).sum(2), (Pv * Pv).sum(2); D = np.maximum(a * c - b * b, 1e-3)[..., None]; gu, gv = (Pu * c[..., None] - Pv * b[..., None]) / D, (Pv * a[..., None] - Pu * b[..., None]) / D; return gu, gv, np.maximum(np.linalg.norm(gu, axis=2), np.linalg.norm(gv, axis=2))


def normalmap(L, p, H, low=None):
    """Relief H (mm) seen from the surface that is drawn: the whole mesh, or a coarser one `low` (its triangles over p.P), which then also gets the form it has lost."""
    Pu, Pv = L.slope(p.fP, p.fN); gu, gv, m = dual(Pu, Pv); Hs = L.spread(H); hu, hv = np.gradient(Hs, axis=1) * L.S, np.gradient(Hs, axis=0) * L.S; a, b = -hu * m, -hv * m      # slopes along the picture, in the frame three.js works out for itself
    if low is not None:
        N = unit(L.of(p.fN) - hu[..., None] * gu - hv[..., None] * gv); Q = coarse(L, p, low); N0 = Q[0]; k = Q[3]; c = np.maximum((N * N0).sum(2), .25)[..., None]; w = N / c - N0; a2, b2 = m * (w * Pu).sum(2), m * (w * Pv).sum(2); a, b = np.where(k, a2, a), np.where(k, b2, b)
    n = np.stack([a, -b, np.ones_like(a)], -1); n = np.where(L.on[..., None] & np.isfinite(n).all(2, keepdims=True), n, [0, 0, 1]); return n / np.linalg.norm(n, axis=2, keepdims=True)


def coarse(L, p, T):
    """Normals of a coarser level under each pixel."""
    S = L.S; o = np.zeros((S, S, 3), F32); on = np.zeros((S, S), bool); T = T[T.min(1) < p.m]
    for t, q in zip(T, p.uv[T] * S - .5):
        x0, y0 = np.maximum(np.floor(q.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int), S - 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(D) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / D; c = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / D; k = (b >= -1e-4) & (c >= -1e-4) & (b + c <= 1.0001); o[Y[k], X[k]] = (np.stack([1 - b - c, b, c], -1)[k] @ p.N[t]); on[Y[k], X[k]] = True
    return unit(o), None, None, on


def ao(L, p, H):
    f = f'{TALLER}/piel/{p.name}/ao'; h = np.zeros(len(p.fP)); xy = np.clip((L.uv * L.S).astype(int), 0, L.S - 1); sm = blur(H, 4); h = sm[xy[:, 1], xy[:, 0]]; eb = np.concatenate([p.lod[0][p.lod[0].min(1) >= p.m]]); np.savez(f + '.npz', v=p.fP + p.fN * h[:, None], t=L.T, uv=L.uv[L.T], extra_v=p.P, extra_t=eb)
    r = subprocess.run([BL, '-b', '--factory-startup', '-P', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ao_bake.py'), '--', f + '.npz', f + '.npy', '1024', '128'], capture_output=True, text=True)
    if 'AO ' not in r.stdout: print(r.stdout[-1500:], r.stderr[-1500:])
    a = np.load(f + '.npy').astype(F32); return nd.zoom(a, L.S // 1024, order=1)


def lash_line(L, p, I, S):
    """Phones have no lashes: the edge of the lids is painted dark, more towards the temple, so that a shut eye ends in a line. -> strength 0..1, S x S"""
    from PIL import ImageDraw
    from vuelca import lash_roots
    from scipy.spatial import cKDTree
    k = np.flatnonzero((L.uv[:, 0] < .72) & (L.uv[:, 1] < .72)); near = cKDTree(p.fP[k]); o = np.zeros((S, S), F32); up, lo = (.85, .30) if p.fem else (.60, .18)
    for (sg, top), ids in lash_roots(I).items():
        d, j = near.query(p.V[ids], 8); w = 1 / (d + .05)[..., None]; q = (L.uv[k[j]] * w).sum(1) / w.sum(1) * S * 4; q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; n = len(q) - 1; im = Image.new('L', (S * 4, S * 4)); D = ImageDraw.Draw(im)
        for i in range(n): u = (i + .5) / n; D.line([tuple(q[i]), tuple(q[i + 1])], fill=int(255 * min(1, .45 + .8 * u) * (up if top else lo)), width=round((9 + 9 * u) if top else 6))
        o = np.maximum(o, np.asarray(im.resize((S, S), Image.BOX), F32) / 255)
    return blur(o, .6)


def neck(name):
    """The laid neck of a street head has small pits where a collar pushed it in: neither shade nor relief of them."""
    d = f'{TALLER}/piel/{name}/'
    for f in ('arc', 'normal', 'm_arc', 'm_normal'):
        a = np.asarray(Image.open(d + f + '.png').convert('RGB'), F32) / 255; n = len(a); v, u = (np.mgrid[:n, :n] + .5) / n; w = step(.575, .61, v) * step(.735, .72, v) * step(.725, .70, u); a = a.copy()
        if 'arc' in f: a[..., 0] += w * (np.maximum(a[..., 0], .84) - a[..., 0])
        else: q = a * 2 - 1; q = q * (1 - .8 * w[..., None]) + np.array([0, 0, .8]) * w[..., None]; a = q / np.linalg.norm(q, axis=2, keepdims=True) * .5 + .5
        Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(d + f + '.png')


def pictures(L, name, I=None):
    d = f'{TALLER}/piel/{name}'; p = Persona(name, I); (name[1:].isdigit() or GENTE[name]['cuello'] == 'calle') and __import__('vuelca').dressed(p); H = np.load(d + '/h.npy'); c = lin(np.asarray(Image.open(d + '/c.png')) / 255.); ro = np.asarray(Image.open(d + '/g.png'), F32) / 255; A = ao(L, p, H); z = L.zone; X = None
    dp = L.of(p.fP)[..., 2]; inner = np.clip(.18 + .82 * step(-20, 26, dp), 0, 1); A = np.where((z >= 2) & (z <= 4), np.maximum(A * .5, inner * np.where(z == 4, 1, .75)), A); A = np.where(z == 5, np.maximum(A, .7), A); eye = np.zeros((S, S), bool); eye[int(.279 * S):int(.4685 * S), int(.7265 * S):int(.99 * S)] = True; A = np.where(eye, 1, np.where(L.on, A, 1.)); A = np.where(L.on, A, L.spread(A)); A[eye] = 1; A = blur(A, 1.2)
    Hs = L.spread(H); cav = np.clip(1 + (Hs - blur(Hs, 9)) * 9, 0, 1); cav = np.where(L.on & ~eye, cav, 1)
    n = normalmap(L, p, H); near = nd.distance_transform_edt(~L.on, return_distances=False, return_indices=True); n = n[tuple(near)]; n[eye] = (0, 0, 1)
    sv = lambda x, f: Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{d}/{f}.png'); sv(srgb(c), 'color'); sv(n * .5 + .5, 'normal'); arc = np.stack([A, ro, cav], -1); sv(arc, 'arc')
    n3 = normalmap(L, p, blur(H, 1.5), p.lod[3])[tuple(near)]; n3[eye] = (0, 0, 1); n3 = down(n3, 2); n3 /= np.linalg.norm(n3, axis=2, keepdims=True); sv(n3 * .5 + .5, 'm_normal'); xx, yy = np.abs(L.of(p.fP)[..., 0]), L.of(p.fP)[..., 1]; hole = step(.62, .25, A) * (z == 0) * step(18, 14, xx) * step(-24, -30, yy) * step(-56, -50, yy); mouth = np.where(z == 4, .16 + .84 * step(-6, 20, dp), np.where((z == 2) | (z == 3), .05 + .60 * step(-4, 27, dp), 1)) * (1 - .8 * hole)      # few triangles and no fine shade there: nostrils and the depth of the mouth are dark in the colour itself
    who = GENTE[name]; k = np.clip(who['arrugas'].get('naso', .3) / .5, .15, 1) * (.7 if who['sex'] > 0 else 1)      # but nobody gets older by it: little on the young, less on women
    fold = np.clip((blur(Hs, 3) - blur(Hs, 26)) * 3.2, -1, .5); far = blur(c, 22); c = np.where((z == 0)[..., None], far * np.clip(c / np.maximum(far, 1e-4), .2, 3) ** (1 + .35 * k) * (1 + .34 * k * fold)[..., None] * (1 - .14 * k * (1 - np.clip((A - .55) / .35, 0, 1)))[..., None], c)      # phones may see it at 512 points: folds and blotches that the relief no longer shows are helped in the colour
    mc = down(c * mouth[..., None], 2); arc[..., 0] *= np.where((z >= 2) & (z <= 4), mouth, 1); k = lash_line(L, p, I or Ict(), S // 2)[..., None]; sv(srgb(mc * (1 - k) + mc * .06 * k), 'm_color'); sv(down(arc, 4), 'm_arc'); print(name, 'pictures; AO mean', A[z == 0].mean().round(2)); name[1:].isdigit() and neck(name); return p


if __name__ == '__main__':
    L = Lienzo(S); I = Ict()
    for n in sys.argv[1].split(','): pictures(L, n, I)
