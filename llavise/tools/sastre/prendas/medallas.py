"""The medals of La Remedios: tin, brass and steel, saints and crosses, coins with a hole, exvotos (eyes, hearts, legs, hands) and scapulars, pinned on the outermost cardigan. Each hangs by its ring from one place of the cloth and is one piece joined to no other, so the game can move it whole with that place.
    python prendas/medallas.py <body.npz> <folder of drapes> <folder out>          after `remedios.rebecas`; then mete.mjs, as with any garment
Lighter levels drop whole medals, never merge two."""
import sys, os, json; sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__))), os.path.dirname(os.path.abspath(__file__))]
import numpy as np; from PIL import Image; from scipy.ndimage import distance_transform_edt, gaussian_filter
from cuerpo import Cuerpo; from hace import Fina, suave; import remedios as R; from patron import dentro
from adornos import base

CELDA, COLS, FILAS = 256, 4, 2
METAL = [dict(tela='cuero', color='c6c6c0', relieve=.10, metal=.85, brillo=.45), dict(tela='cuero', color='c79a4a', relieve=.10, metal=.9, brillo=.36), dict(tela='cuero', color='b9bec6', relieve=.10, metal=.9, brillo=.33), dict(tela='lana', color='7c5a40', relieve=.8), dict(tela='lana', color='a8946f', relieve=.8)]
rad = lambda n, a=1., b=1., q=0.: np.c_[np.sin((np.arange(n) + q) / n * 2 * np.pi) * a, np.cos((np.arange(n) + q) / n * 2 * np.pi) * b]
CORAZON = np.array([(0, .52), (.22, .84), (.55, .92), (.86, .68), (.88, .28), (.60, -.25), (0, -.95), (-.60, -.25), (-.88, .28), (-.86, .68), (-.55, .92), (-.22, .84)])
PIERNA = np.array([(.04, .98), (.20, .98), (.24, .45), (.17, .12), (.22, -.15), (.12, -.62), (.52, -.80), (.55, -.95), (-.12, -.96), (-.14, -.60), (-.22, -.10), (-.17, .15), (-.24, .45), (-.12, .98)])
MANO = np.array([(-.16, -.98), (.20, -.98), (.24, -.30), (.56, .05), (.62, .30), (.50, .32), (.26, .06), (.28, .80), (.16, .90), (.04, .98), (-.10, .92), (-.26, .78), (-.28, -.05), (-.20, -.35)])
# kind: outline, half height for a radius of 1, sizes in metres, places in METAL
CLASES = dict(virgen=(None, 1.22, (.0105, .0150), (0, 1, 2)), cruz=(None, 1., (.0095, .0140), (0, 1, 2)), moneda=(None, 1., (.0105, .0135), (1, 2)), ojo=(None, .72, (.0145, .0175), (0,)), corazon=(CORAZON, 1., (.0125, .0170), (0, 0, 1)), pierna=(PIERNA, 1., (.0210, .0250), (0,)), mano=(MANO, 1., (.0195, .0230), (0,)), escapulario=(np.array([(-.78, .98), (.78, .98), (.78, -.98), (-.78, -.98)]), 1., (.0145, .0165), (3, 4)))
NOMBRES = list(CLASES)


def contorno(c, n):
    q, a, _, _ = CLASES[c]; return rad(n, 1. if a >= 1 else 1. / a * .98, a if a >= 1 else .98) * (1 / a if a > 1 else a if a < 1 else 1) if q is None else q


def motivo(c):
    """height of the relief, from 0 to about 1, in a square from -1.05 to 1.05"""
    g = (np.arange(CELDA) + .5) / CELDA * 2.1 - 1.05; x, y = np.meshgrid(g, -g); P = np.c_[x.ravel(), y.ravel()]; px = 2.1 / CELDA; q = contorno(c, 64); m = dentro(P, q).reshape(x.shape); d = distance_transform_edt(m) * px; sm = lambda t: 1 / (1 + np.exp(np.clip(-t / .012, -60, 60)))
    seg = lambda x0, y0, x1, y1: np.hypot(x - x0 - np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1) * (x1 - x0), y - y0 - np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1) * (y1 - y0)); bola = lambda a, b, r, s=1.: np.sqrt(np.clip(1 - ((x - a) ** 2 + ((y - b) / s) ** 2) / r ** 2, 0, 1)); th = np.arctan2(x, y); r = np.hypot(x, y); borde = .75 * np.exp(-((d - .07) / .035) ** 2)
    if c == 'virgen':
        fig = np.maximum(bola(0, .40, .125), bola(0, -.10, .34, 1.45) * sm(.02 + .30 * (.42 - y) - np.abs(x))); h = borde + .28 * sm(d - .16) * np.clip(np.cos(th * 22), 0, 1) * sm(r - .34) * sm(.72 - r) + .95 * fig + .4 * np.exp(-((np.hypot(x, y + .38) - .26) / .035) ** 2) * (y < -.42)
        h -= .10 * fig * (np.cos(x * 60 + y * 6) > .3)
    elif c == 'cruz': h = borde * (.6 + .4 * np.cos(th * 40)) + .85 * np.maximum(sm(.075 - seg(0, .56, 0, -.60)), sm(.075 - seg(-.40, .20, .40, .20))) + .5 * sum(bola(a, b, .07) for a in (-.33, .33) for b in (-.22, .52))
    elif c == 'moneda': cab = np.maximum.reduce([bola(-.02, .22, .30, 1.12), sm(.11 - seg(.0, .0, .04, -.30)) * .8, bola(.02, -.62, .46, .75) * (y < -.28), sm(.035 - seg(-.30, .16, -.38, .08)) * .8]); h = borde * (.55 + .45 * np.cos(th * 46)) + .8 * cab + .22 * (np.cos(th * 30) > .55) * sm(r - .70) * sm(.80 - r)
    elif c == 'ojo':
        al = .34 * (1 - np.clip(np.abs(x) / .72, 0, 1) ** 2); e = np.abs(y) - al; h = borde + .55 * np.exp(-(e / .035) ** 2) * (np.abs(x) < .74) + .5 * bola(0, 0, .30) * (e < 0) - .55 * sm(.10 - r) + .30 * np.exp(-((r - .27) / .02) ** 2) * (e < 0)
        for a in np.linspace(-.55, .55, 7): h = h + .4 * np.exp(-(seg(a, .37 * (1 - (a / .72) ** 2) + .03, a * 1.18, .37 * (1 - (a / .72) ** 2) + .15) / .018) ** 2)
    elif c == 'corazon': h = .95 * gaussian_filter(np.clip(d / .42, 0, 1) ** .55, 5) + .30 * np.exp(-(seg(-.45, .45, .42, -.02) / .035) ** 2) - .35 * np.exp(-(seg(0, .52, 0, .30) / .05) ** 2)
    elif c == 'pierna': h = .95 * gaussian_filter(np.clip(d / .20, 0, 1) ** .55, 3) - .25 * np.exp(-((y - .28) / .03) ** 2) * (np.abs(x) < .3) - .2 * sum(np.exp(-(seg(a, -.86, a, -.95) / .012) ** 2) for a in (.38, .44, .50))
    elif c == 'mano': h = .9 * gaussian_filter(np.clip(d / .17, 0, 1) ** .55, 3) - .55 * sum(np.exp(-(seg(a, .30, a * 1.05, .98) / .016) ** 2) for a in (-.13, .005, .135)) - .3 * np.exp(-((y + .52) / .025) ** 2)
    else: h = .5 * sm(d - .05) - .35 * np.exp(-((d - .13) / .02) ** 2) * (np.cos((x + y) * 45) > -.2) + .55 * np.maximum(sm(.09 - seg(0, .55, 0, -.55)), sm(.09 - seg(-.34, .18, .34, .18))) * (.8 + .2 * np.cos((x - y) * 70))
    return np.where(m, h, 0), m


def cuadro(o):
    """the picture they share: one square for each kind"""
    H, W = FILAS * CELDA, COLS * CELDA; N = np.zeros((H, W, 3)); N[..., 2] = 1; A = np.ones((H, W))
    for i, c in enumerate(NOMBRES):
        h, m = motivo(c); y, x = divmod(i, COLS); s = slice(y * CELDA, (y + 1) * CELDA), slice(x * CELDA, (x + 1) * CELDA); j = distance_transform_edt(~m, return_indices=True)[1]; h = gaussian_filter(h[j[0], j[1]], .8); k = .075 / (2.1 / CELDA); a, b = -np.gradient(h, axis=1) * k, np.gradient(h, axis=0) * k; q = np.stack([a, b, np.ones_like(a)], -1); N[s] = q / np.linalg.norm(q, axis=-1, keepdims=True); A[s] = np.clip(1 - 1.3 * np.clip(gaussian_filter(h, 7) - h, 0, 1), .35, 1)
    os.makedirs(o, exist_ok=True); Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(o + '/n.png'); Image.fromarray((A * 255 + .5).astype(np.uint8)).save(o + '/ao.png')


def orejas(q):
    """triangles of a simple outline"""
    L = list(range(len(q))); T = []; s = np.sign(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in L)); cr = lambda a, b, c: s * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
    while len(L) > 3:
        best = None
        for i in range(len(L)):
            a, b, c = L[i - 1], L[i], L[(i + 1) % len(L)]
            if cr(q[a], q[b], q[c]) <= 1e-9 or any(min(cr(q[a], q[b], q[p]), cr(q[b], q[c], q[p]), cr(q[c], q[a], q[p])) >= 0 for p in L if p not in (a, b, c)): continue
            z = np.linalg.norm(q[a] - q[c]); best = (z, i, (a, b, c)) if best is None or z < best[0] else best
        T.append(best[2]); L.pop(best[1])
    T = np.array(T + [tuple(L)]); return T if s > 0 else T[:, ::-1]


def pieza(c, r, niv):
    """one medal in its own axes: hangs from (0, 0), front towards +z. Gives places, normals, picture places, triangles"""
    n = (10, 6, 5)[niv]; q = contorno(c, n) if CLASES[c][0] is None or niv == 0 else CLASES[c][0] if c == 'escapulario' else CLASES[c][0][::2]; q = np.asarray(q, float); alto = q[0, 1] if c in ('corazon', 'pierna') else q[:, 1].max(); ar = (.0046, .0050, .0055)[niv] * (1 if r > .012 else .85); cy = -(1.75 * ar + alto * r); g = .0007 if c != 'escapulario' else .0009; i, col = divmod(NOMBRES.index(c), COLS)
    uv = lambda p: np.c_[(col + (p[:, 0] + 1.05) / 2.1) / COLS, (i + (1.05 - p[:, 1]) / 2.1) / FILAS]; X, N, U, T = [], [], [], []; b = 0; w = q * r + [0, cy]; m = len(q); k = np.arange(m); j = (k + 1) % m; wc = np.vstack([w, [[0, cy]]]); ab = lambda t: t if np.cross(np.r_[wc[t[0, 1]] - wc[t[0, 0]], 0], np.r_[wc[t[0, 2]] - wc[t[0, 0]], 0])[2] > 0 else t[:, ::-1]
    if CLASES[c][0] is None and niv == 0:   # a little domed
        X.append(np.c_[np.vstack([w, [[0, cy]]]), np.r_[np.full(m, g), g + .0010]]); e = np.c_[q / np.linalg.norm(q, axis=1, keepdims=True) * .28, np.ones(m)]; N.append(np.vstack([e / np.linalg.norm(e, axis=1, keepdims=True), [[0, 0, 1]]])); U.append(uv(np.vstack([q, [[0, 0]]]))); T.append(ab(np.c_[k, j, np.full(m, m)])); b = m + 1
    else: X.append(np.c_[w, np.full(m, g)]); N.append(np.tile([0, 0, 1.], (m, 1))); U.append(uv(q)); T.append(orejas(q)); b = m
    if niv == 0:   # its edge
        e = q[j] - q[k]; e = np.c_[e[:, 1], -e[:, 0]]; e *= np.sign((e * (q[k] - q.mean(0))).sum()); e /= np.linalg.norm(e, axis=1, keepdims=True); e = e + np.roll(e, 1, 0); e /= np.linalg.norm(e, axis=1, keepdims=True); X += [np.c_[w, np.full(m, g)], np.c_[w * [.985, 1] - [0, 0], np.full(m, -g)]]; N += [np.c_[e, np.zeros(m)]] * 2; U += [uv(q * .985)] * 2; t = np.vstack([np.c_[k, j, j + m], np.c_[k, j + m, k + m]]); P = np.vstack(X[-2:]); f = np.cross(P[t[0, 1]] - P[t[0, 0]], P[t[0, 2]] - P[t[0, 0]]) @ np.r_[e[0], 0]; T.append((t if f > 0 else t[:, ::-1]) + b); b += 2 * m
    top = w[0] if c in ('corazon', 'pierna') else w[q[:, 1].argmax()]; liso = uv(np.array([[1.04, 1.04]]))[0]   # the corner of its square is flat
    if c == 'escapulario':   # two ends of cord
        e = w[q[:, 1] > .9]; e = e[np.argsort(e[:, 0])]; P = np.array([[0, 0], e[0], e[0] + [.0016, 0], e[1], e[1] - [.0016, 0]]); X.append(np.c_[P, [.0002, g, g, g, g]]); N.append(np.tile([0, 0, 1.], (5, 1))); U.append(np.tile(liso, (5, 1))); T.append(np.array([[0, 1, 2], [0, 4, 3]]) + b)
    else:   # the ring: from the medal's top point up to the cloth, leaning back
        s = (8, 4, 3)[niv]; a = np.arange(s) / s * 2 * np.pi + np.pi; c0 = np.array([0, -ar]); z = lambda y: np.interp(y, [top[1], 0], [g, .0002]); O = np.c_[np.sin(a), np.cos(a)] * ar + c0; Oy = np.interp(O[:, 1], [-2 * ar, 0], [top[1], 0]); O[:, 1] = Oy
        if niv < 1: I = np.c_[np.sin(a), np.cos(a)] * ar * .60 + c0; I[:, 1] = np.interp(I[:, 1], [-2 * ar, 0], [top[1], 0]); P = np.vstack([O, I]); k = np.arange(s); j = (k + 1) % s; t = np.vstack([np.c_[k, j, j + s], np.c_[k, j + s, k + s]])
        else: P = O; t = np.array([(0, i, i + 1) for i in range(1, s - 1)])
        P[0] = top; f = np.cross(np.r_[P[t[0, 1]] - P[t[0, 0]], 0], np.r_[P[t[0, 2]] - P[t[0, 0]], 0])[2]; X.append(np.c_[P, z(P[:, 1])]); e = np.c_[(P - c0) / ar * .5 * np.where(np.arange(len(P)) < s, 1, -1)[:, None], np.ones(len(P))]; N.append(e / np.linalg.norm(e, axis=1, keepdims=True)); U.append(np.tile(liso, (len(P), 1))); T.append((t if f > 0 else t[:, ::-1]) + b)
    return np.vstack(X), np.vstack(N), np.vstack(U), np.vstack(T), cy


def reparto(C, L, semilla=5):
    """where they are pinned, on the flat pattern of the last cardigan: rows that lie over one another like tiles, thick on the breast and thinner towards the pockets"""
    g = np.random.default_rng(semilla); o = []; N = R.N; peso = dict(virgen=5, cruz=3, moneda=2, ojo=1.6, corazon=2.2, pierna=1.1, mano=1.1, escapulario=1.3); nom = list(peso); pr = np.array([peso[k] for k in nom]) / sum(peso.values())
    for lado in 'id':
        s = 1 if lado == 'i' else -1; k = f'del_{lado}#{N}'; b = dict(L.p[k].b); sis = np.vstack([b['sisa'], b['costado']])
        for f, y in enumerate(np.arange(1.432, 1.02, -.0290)):
            from capas import linea; x0 = float(L.med['fx'](N, np.array([y]))[0]) + (.033 if lado == 'i' else .010); x1 = min(float(np.abs(linea(sis, y))) - (.022 if y > L.med['yc'] else .064), .290); paso = .0220 + .005 * (f / 13) ** 1.5; x = np.arange(x0 + (f % 2) * paso / 2, x1, paso)
            for a in x:
                if g.random() < .03 + .22 * (f / 13) ** 2: continue
                c = nom[g.choice(len(nom), p=pr)]; q = CLASES[c]; r = g.uniform(*q[2]); o.append(dict(k=k, v=np.array([s * (a + g.normal() * .003), y + g.normal() * .0045]), c=c, r=r, z=int(g.choice(q[3])), giro=g.normal() * .13))
        for j in range(5, 0, -1):   # and some more on the hems of the ones below, where they show
            k = f'del_{lado}#{j}'; y = L.med['bajo'] + R.HEM[j + 1] - .006; x0 = float(L.med['fx'](j, np.array([y]))[0]) + .030
            for a in np.arange(x0 + (j % 2) * .017, .250, .034):
                if g.random() < .30: continue
                c = nom[g.choice(len(nom), p=pr)]; q = CLASES[c]; o.append(dict(k=k, v=np.array([s * (a + g.normal() * .006), y + g.normal() * .004]), c=c, r=g.uniform(*q[2]), z=int(g.choice(q[3])), giro=g.normal() * .13))
    # neighbours that overlap lie at different heights
    for i, m in enumerate(o):
        w = m['v'] - [0, m['r'] + .008]; usado = {q['h'] for q in o[:i] if q['k'] == m['k'] and np.linalg.norm(q['v'] - [0, q['r'] + .008] - w) < q['r'] + m['r'] - .001}; m['h'] = next(h for h in range(99) if h not in usado)
    return o


if __name__ == '__main__':
    cuerpo, d, out = sys.argv[1:4]; C = Cuerpo(cuerpo, 'reposo'); C.sale = d; G = R.rebecas(C); q = G.meta['drape'](d); F = Fina(q, C, G); F.D = q['D']; F.de.update({k: F.de[G.meta['de'](k)] for k in G.p}); W = np.maximum(G.meta['pesos'](G, F, C), 0); L = reparto(C, G); o = f'{out}/remedios_medallas'; cuadro(o); un = lambda a: a / np.linalg.norm(a)
    meta = dict(nombre='remedios_medallas', clase='colgante', orden=3, telas=METAL, huesos=[n for n in C.nombres], rest=C.rest.swapaxes(1, 2).reshape(len(C.rest), 16).tolist(), padre=C.par.tolist(), niveles=[], mm=.12)
    orden = np.argsort([-(m['h'] % 3) * .5 - m['r'] * 60 + (i * 7919 % 101) / 101 for i, m in enumerate(L)]); hay = [range(len(L)), sorted(orden[:int(len(L) * .72)]), sorted(orden[:int(len(L) * .34)])]
    for i in range(3):
        A = {k: [] for k in ('pos', 'nor', 'uv0', 'uv1', 'col', 'jo', 'we', 'idx')}; b = 0
        for t in hay[i]:
            m = L[t]; k, v = m['k'], m['v']; X, N, U, T, cy = pieza(m['c'], m['r'], i); lar = -X[:, 1].min(); ys = np.array([0, .25, .5, .75, 1.]) * lar; V = v - np.c_[np.zeros(5), ys]; P, Nn, _, _ = base(F, k, V); P = P + G.meta['mueve'](F, k, V, i); n = un(Nn.mean(0)); nh = un(n * [1, 0, 1]); sep = .0006 + .0017 * m['h']
            d3 = P[-1] + Nn[-1] * .0008 - P[0]; ang = max(np.arctan2(d3 @ nh, -d3[1]), .02) * .9; dirr = un(nh * np.sin(ang) - np.array([0, np.cos(ang), 0]) + (d3 - nh * (d3 @ nh)) * [1, 0, 1] / lar * .3); up = -dirr; n = un(n - up * (n @ up)); de = np.cross(up, n); c_, s_ = np.cos(m['giro']), np.sin(m['giro']); de, up = de * c_ + up * s_, up * c_ - de * s_
            hunde = max(0, ((P - (P[0] - up * ys[:, None])) @ n)[1:].max() + .0006); z = X[:, 2] + (sep + hunde) * np.clip(-X[:, 1] / (-cy * .55), 0, 1)   # the ring touches the cloth; the medal lies on it, or on the one below
            Y = P[0] + n * .0003 + de * X[:, :1] + up * X[:, 1:2] + n * z[:, None]; w = F(k, v[None], W)[0][0]; j = np.argsort(-w)[:4]; w8 = np.floor(w[j] / w[j].sum() * 255 + .5).astype(int); w8[0] += 255 - w8.sum(); M = len(X)
            A['pos'].append(Y); A['nor'].append(de * N[:, :1] + up * N[:, 1:2] + n * N[:, 2:]); A['uv0'].append(U); A['uv1'].append(X[:, :2] + v); A['col'].append(np.tile([0, int(255 * min(1, .72 + .10 * m['h'])), m['z'] * 16 + 8, 255], (M, 1))); A['jo'].append(np.tile(j, (M, 1))); A['we'].append(np.tile(w8, (M, 1))); A['idx'].append(T + b); b += M
        for k, ty in (('pos', np.float32), ('nor', np.float32), ('uv0', np.float32), ('uv1', np.float32), ('col', np.uint8), ('jo', np.uint8), ('we', np.uint8), ('idx', np.uint32)): np.vstack(A[k]).astype(ty).tofile(f'{o}/{i}_{k}.bin')
        nt = sum(len(t) for t in A['idx']); meta['niveles'].append(dict(puntos=b, triangulos=nt)); print(f'   level {i}: {len(hay[i])} medals {b} points {nt} triangles')
    json.dump(meta, open(o + '/meta.json', 'w'))
