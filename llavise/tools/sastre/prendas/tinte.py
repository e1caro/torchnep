"""The dye of a garment: a picture of its colour, and the relief that goes with it, both drawn on the flat pattern in metres. For cloth that is worn, embroidered, edged with braid or patched; plain cloth needs none, its colour is in telas.
A garment asks for it with G.meta['tinte'] = 'module.function' and G.meta['dibujo'] = {piece: {...}} (lists and numbers: une() writes them down). The function gets (piece, its drawing, all the drawing, P on the pattern, X in space, N outwards, ao) and gives back colour (sRGB, 0 to 1) and how much of it is silk or gold thread (0 to 1).
remata.py calls it for every point of the picture and leaves c.png beside n.png and ao.png; relieve() of the garment may use alto() of the same drawing."""
import numpy as np

_A = {}


def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.


def ruido(P, paso, semilla=0):
    """soft noise, -1 to 1: paso, size of its spots across and along, metres"""
    from scipy.ndimage import map_coordinates
    if ('r', semilla) not in _A: _A['r', semilla] = np.random.default_rng(semilla).uniform(-1, 1, (128, 128))
    q = np.asarray(P, float)[:, :2] / np.asarray(paso, float); return np.clip(map_coordinates(_A['r', semilla], [q[:, 1] % 128, q[:, 0] % 128], order=3, mode='grid-wrap') * 1.3, -1, 1)


def nubes(P, paso, semilla=0): return .55 * ruido(P, paso, semilla) + .3 * ruido(P, np.asarray(paso) / 2.3, semilla + 1) + .15 * ruido(P, np.asarray(paso) / 5.1, semilla + 2)


def mascara(clave, formas, P, e=.0004, borra=.9):
    """share of each place that lies inside any of these outlines, with soft edges; drawn once at e metres a point"""
    from PIL import Image, ImageDraw, ImageFilter; from scipy.ndimage import map_coordinates
    if clave not in _A:
        A = np.vstack(formas); lo = A.min(0) - .004; hi = A.max(0) + .004; w, h = np.ceil((hi - lo) / e).astype(int) + 1; im = Image.new('L', (int(w), int(h)), 0); d = ImageDraw.Draw(im); [d.polygon([tuple(x) for x in (np.asarray(f) - lo) / e], fill=255) for f in formas]; _A[clave] = lo, np.asarray(im.filter(ImageFilter.GaussianBlur(borra)), np.float32) / 255
    lo, M = _A[clave]; q = (np.asarray(P, float) - lo) / e; o = np.zeros(len(q)); m = ((q > 0) & (q < np.array(M.shape)[::-1] - 1)).all(1); o[m] = map_coordinates(M, [q[m, 1], q[m, 0]], order=1); return o


def orilla(b, P, lejos=.05):
    """distance to a line of the pattern and place along it; far places are not worked out"""
    from siglo17 import cerca
    b = np.asarray(b, float); d = np.full(len(P), 9.); t = np.zeros(len(P)); m = ((P > b.min(0) - lejos) & (P < b.max(0) + lejos)).all(1)
    if m.any(): d[m], t[m] = cerca(b, P[m])
    return d, t


# ---------------------------------------------------------------- what is sewn on the cloth
GRANZA, OCRE = rgb('6e2320'), rgb('8f7038')


def galon(bordes, P, ancho=.011, dentro=.0015):
    """a narrow braid of two wools along these edges: mask, colour, relief"""
    m = np.zeros(len(P)); c = np.zeros((len(P), 3)); h = np.zeros(len(P))
    for b in bordes:
        d, t = orilla(b, P, .03); u = (d - dentro) / ancho; k = suave(-.06, .04, u) * suave(1.06, .96, u); z = np.abs(2 * u - 1); s = np.sin((t + np.abs(u - .5) * ancho * 1.6) / .0085 * 2 * np.pi); q = np.where((z > .72)[:, None], OCRE * .9, np.where((s > .1)[:, None], GRANZA, OCRE)); g = k > m; c[g] = q[g]; h[g] = (.0011 * k * (1 - .45 * z ** 2) + .00025 * k * s * (z < .7))[g]; m = np.maximum(m, k)
    return m, c, h


def bordado(clave, formas, P, hilo=rgb('a88a4c'), gasto=.42):
    """letters in gold-coloured silk, laid stitch by stitch and rubbed through here and there: mask, colour, relief"""
    k = mascara(clave, formas, P); s = np.sin((P[:, 0] + P[:, 1] * .55) / .0021 * 2 * np.pi); n = nubes(P, (.020, .014), 7); w = nubes(P, (.11, .16), 11); roto = suave(gasto + .10, gasto + .26, n * .8 + w * .55); k = k * (1 - .85 * roto); c = hilo * (.86 + .15 * s + .16 * n)[:, None] * np.array([1., .985, .95]) ** (1 + w)[:, None]; return k, np.clip(c, 0, 1), k * (.0010 + .00018 * s)


def tela_remiendo(tipo, q):
    """the colours of a scrap, by its own metres"""
    x, y = q[:, 0], q[:, 1]; n = nubes(q, (.03, .04), 21)[:, None]
    if tipo == 'toldo': c = np.where((np.sin(x / .030 * np.pi) > 0)[:, None], rgb('3f6b4c'), rgb('b9b096'))          # awning of a stall
    elif tipo == 'vaquero': c = rgb('3f5168') * (1 + .16 * np.sin((x + y) / .0032 * 2 * np.pi))[:, None]               # denim, its twill
    elif tipo == 'lunares': d = np.hypot((x + .013 * (np.floor(y / .023) % 2)) % .026 - .013, y % .023 - .0115); c = np.where((d < .0062)[:, None], rgb('d8cfba'), rgb('8c2a26'))          # flounce of a dress for the fair
    else: c = np.broadcast_to(rgb('8a6a35'), (len(q), 3)) * (1 + .10 * np.sin(y / .006 * 2 * np.pi))[:, None]           # an ochre blanket
    return np.clip(c * (1 + .13 * n) * .93 + .03, 0, 1)


def remiendo(clave, r, P):
    """a patch: its cloth, its turned edge and the big stitches that hold it: mask, colour, relief. r: {P outline, tipo, giro}"""
    F = np.asarray(r['P'], float); c0 = F.mean(0); m = np.zeros(len(P)); c = np.zeros((len(P), 3)); h = np.zeros(len(P)); z = np.flatnonzero(np.hypot(*(P - c0).T) < np.hypot(*(F - c0).T).max() + .012)
    if not len(z): return m, c, h
    p = P[z]; k = mascara((clave, 'r'), [F], p, .0004, 1.2); d, t = orilla(np.vstack([F, F[:1]]), p, .2); a = r.get('giro', 0.); q = (p - c0) @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); co = tela_remiendo(r['tipo'], q)
    dentro = k > .5; al = .00095 * k * suave(0, .0012, np.where(dentro, d, 0)) + .0005 * k * np.exp(-((d - .005) / .0028) ** 2); co = co * (1 - .22 * np.exp(-(d / .0016) ** 2))[:, None]
    j = nubes(np.c_[t, 0 * t], (.013, 1), 31); s = ((t + .0018 * j) / .0095) % 1.; pu = suave(.02, .10, s) * suave(.62, .54, s) * np.exp(-((d - .0042 - .0012 * j) / .00085) ** 4) * dentro; co = co * (1 - pu)[:, None] + rgb(r.get('hilo', 'c9bd9c')) * pu[:, None]; al = al + .0008 * pu - .0006 * np.exp(-((d - .0042) / .0022) ** 2) * dentro * (1 - pu) * k
    m[z], c[z], h[z] = k, co, al; return m, c, h


def esquinas(c, w, h, giro=0., tuerce=.10, semilla=0):
    """an outline about w by h round c, cut by eye"""
    g = np.random.default_rng(semilla); q = np.array([[-1, -1], [-.1, -1.04], [1, -1], [1.03, .1], [1, 1], [.05, 1.03], [-1, 1], [-1.02, 0]]) * [w / 2, h / 2] * (1 + g.uniform(-tuerce, tuerce, (8, 2))); a = giro; return (q @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + c).tolist()


def encima(capas):
    """what is sewn on, one over another: [(mask, colour, relief), ...] -> mask, colour, relief"""
    m, c, h = [np.array(x, float) for x in capas[0]]
    for a, b, d in capas[1:]: c = c * (1 - a)[:, None] + b * a[:, None]; m = m + a - m * a; h = h * (1 - a) + d
    return m, c, h


# ---------------------------------------------------------------- the picture
def pinta_tinte(d, D, pz, noms, dib, fn, R=None):
    """c.png of the garment in folder d: D, the first light mesh as hace.py left it"""
    import importlib; from PIL import Image; from scipy.ndimage import distance_transform_edt; from hace import pinta
    ao = np.asarray(Image.open(d + '/ao.png'), np.float32) / 255; R = R or len(ao); T = np.fromfile(d + '/0_idx.bin', np.uint32).reshape(-1, 3).astype(int); uv = D['uv0'].astype(float) * R; I, w = pinta(uv, T, R); y, x = np.nonzero(I >= 0); t = T[I[y, x]]; w = w[y, x].astype(float); f = lambda a: (a[t].astype(float) * w[..., None]).sum(1); P, X, N = f(D['uv1']), f(D['pos']), f(D['nor']); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); s = len(ao) / R; o = ao[np.minimum((y * s).astype(int), len(ao) - 1), np.minimum((x * s).astype(int), len(ao) - 1)]; q = pz[t[:, 0]]; mod, g = fn.split('.'); g = getattr(importlib.import_module(mod), g); C = np.zeros((R, R, 4), np.float32); c = np.zeros((len(P), 4), np.float32)
    for k in np.unique(q): m = q == k; n = noms[k]; a, b = g(n[2:], dib.get(n[2:], {}), dib, P[m], X[m], N[m], o[m]); c[m, :3] = a; c[m, 3] = 1 - .9 * np.clip(b, 0, 1)
    C[y, x] = np.clip(c, 0, 1); C[I < 0, :3] = c[:, :3].mean(0); C[I < 0, 3] = 1; j = distance_transform_edt(I < 0, return_indices=True); m = (j[0] > 0) & (j[0] < 12); k = j[1][:, m]; C[m] = C[k[0], k[1]]; Image.fromarray((C * 255 + .5).astype(np.uint8), 'RGBA').save(d + '/c.png'); print(f'   dye: {R} points a side, mean colour', (c[:, :3].mean(0) * 255).round().astype(int).tolist(), flush=True)
