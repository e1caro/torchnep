"""Finishing of a person's clothes. Two halves:
une(name, [garments]): one garment for hace.py made of several that are already draped and do not swing: one mesh, one picture, each layer shades the next.
python prendas/remata.py <folder of drapes>/<name>    after hace and before mete: takes away the cloth that other cloth hides, lifts the outer layers of the coarse levels, sews the buttons on.
Asks of each garment, in its meta: telas, zona(B) (as for hace), oculta(piece, X) -> how far past the hiding line each point is, in metres (above 0: hidden; the cloth is cut clean along 0), or True where it is hidden, capa (how many layers it lies over: a number, or capa(piece), or capa(piece, X) for a share that changes from place to place, 0 along a seam with what is not lifted), and G.puestos = [(piece, [x, y] on the pattern, radius)] buttons, G.tela_boton = place in telas"""
import sys, os, json, copy
import numpy as np


def bajo(n, margen, lejos=.08, cuello=None, junta=0):
    """for `oculta`: how far each point lies inside the edges of the drape n that covers it, less margen (metres). cuello: (height, margin) for the edges above that height, that do not swing; junta: front edges this near the middle are buttoned up and do not count"""
    from cuerpo import cerca; from scipy.spatial import cKDTree
    z = np.load(f"{sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']}/{n}.npz"); X, T = z['X'], z['T']; _, w = np.unique(np.round(X, 5), axis=0, return_inverse=True); e = np.sort(np.vstack([w.ravel()[T[:, [i, (i + 1) % 3]]] for i in range(3)]), axis=1); raw = np.vstack([T[:, [i, (i + 1) % 3]] for i in range(3)]); _, k, c = np.unique(e, axis=0, return_inverse=True, return_counts=True); b = raw[c[k.ravel()] == 1]
    O = np.vstack([X[b[:, 0]] * (1 - t) + X[b[:, 1]] * t for t in (0, .33, .67)]); O = O[~((np.abs(O[:, 0]) < junta) & (O[:, 2] > 0) & (O[:, 1] < (cuello[0] if cuello else 9)))]; al = O[:, 1] > (cuello[0] if cuello else 9); A = [(cKDTree(O[m]), g) for m, g in ((~al, margen), (al, cuello[1] if cuello else 0)) if m.any()]
    def f(P): t, u, d = cerca(P, X, T, 12); q = (X[T[t]] * u[..., None]).sum(1); return np.where(d < lejos, np.min([a.query(q)[0] - g for a, g in A], 0), -margen)
    return f


def enjuta(C, radio, y0, y1):
    """for `mueve`: trousers and breeches no wider than radio round the bone of the thigh from y1 up, as they were from y0 down: under a skirt or a coat nobody sees it, and they do not come through at a raised knee"""
    ej = [(C.J[f'{l}_Thigh'], C.J[f'{l}_Calf']) for l in 'LR']; ej.sort(key=lambda e: -e[0][0])
    def f(k, X):
        Y = X.copy(); s = np.clip((X[:, 1] - y0) / (y1 - y0), 0, 1); s = s * s * (3 - 2 * s)
        for (a, b), m in zip(ej, (X[:, 0] > 0, X[:, 0] <= 0)): t = ((X[m, 1] - a[1]) / (b[1] - a[1]))[:, None]; e = a + (b - a) * t; d = X[m] - e; r = np.maximum(np.linalg.norm(d, axis=1), 1e-6); Y[m] = e + d * ((r - .85 * np.maximum(r - radio, 0) * s[m]) / r)[:, None]
        return Y
    return f


def recoge(C, hasta, radio, sube=.05):
    """for `mueve`: the sleeves (pieces manga*) no wider than radio round the upper arm down to `hasta` metres from the shoulder, where something short lies over them; free again `sube` further down"""
    ej = [(C.J[f'{l}_UpperArm'], C.J[f'{l}_Forearm']) for l in 'LR']; ej.sort(key=lambda e: -e[0][0])
    def f(k, X):
        if not k.startswith('manga'): return X
        a, b = ej[0 if X[:, 0].mean() > 0 else 1]; u = (b - a) / np.linalg.norm(b - a); t = (X - a) @ u; d = X - a - t[:, None] * u; r = np.maximum(np.linalg.norm(d, axis=1), 1e-6); s = np.clip((hasta + sube - t) / sube, 0, 1); s = s * s * (3 - 2 * s) * np.clip((t + .02) / .05, 0, 1); return a + t[:, None] * u + d * ((r - .85 * np.maximum(r - radio, 0) * s) / r)[:, None]
    return f


def une(nombre, Gs, sale=None, media=None, primero=0, manda=None, con=()):   # manda: which of them swings and gives its class, weights and looseness to the file; con: which others lie on it and swing with it, on the same knots; the rest go with the body
    from patron import Prenda, donde
    assert nombre not in [g.n for g in Gs], f'{nombre}: the joined file would overwrite the drape of that name'
    sale = sale or (sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']); G = Prenda(nombre); de = {}; telas = []; q = {k: [] for k in ('X', 'T', 'TV', 'V', 'W', 'pz')}; noms = []; nx = nv = 0; bot = []; par = []; fle = []; base = []
    def tl_(z): return telas.index(z) if z in telas else telas.append(z) or len(telas) - 1   # each cloth once in the list
    tl_(Gs[primero].meta['telas'][0])
    for i, g in enumerate(Gs):
        mp = np.array([tl_(t) for t in g.meta['telas']]); base.append(mp); z = np.load(f'{sale}/{g.n}.npz'); f = chr(97 + i); T = z['T']; X = z['X']
        if 'mueve' in g.meta: X = X.copy(); n_ = [str(n) for n in z['piezas']]; [X.__setitem__(j, g.meta['mueve'](k, X[j])) for i_, k in enumerate(n_) for j in [np.unique(T[z['pz'] == i_])]]   # mueve(piece, X) -> X: a last small touch of the drape, the same for points that are sewn together
        for k, p in g.p.items(): p = copy.copy(p); p.n = f'{f}_{k}'; G.p[p.n] = p; de[p.n] = (g, k)
        for a, b, inv in g.c: G.c.append(([f'{f}_{a[0]}', a[1]], [f'{f}_{b[0]}', b[1]], inv))
        q['X'].append(X); q['T'].append(T + nx); q['TV'].append(z['TV'] + nv); q['V'].append(z['V']); q['W'].append(z['W'] + nx); q['pz'].append(z['pz'] + len(noms)); ns = [str(n) for n in z['piezas']]
        for k, P, r in getattr(g, 'puestos', []):     # a button on cloth that is left out is left out with it
            t = np.flatnonzero(z['pz'] == ns.index(k)); j, w = donde(z['V'], z['TV'][t], np.array([P], float)); t = t[j[0]]; c = X[T[t]]; n = np.cross(c[1] - c[0], c[2] - c[0]); n /= np.linalg.norm(n); p_ = (c * w[0][:, None]).sum(0); nada = 'oculta' in g.meta and float(np.asarray(g.meta['oculta'](k, p_[None]), float)[0]) > 0; nada or bot.append(dict(p=(c * w[0][:, None]).sum(0).tolist(), n=n.tolist(), r=r, tela=int(mp[g.tela_boton])))
        for k, P, e, tl, gi in getattr(g, 'llaves', []): t = np.flatnonzero(z['pz'] == ns.index(k)); j, w = donde(z['V'], z['TV'][t], np.array([P], float)); c = X[T[t[j[0]]]]; n = np.cross(c[1] - c[0], c[2] - c[0]); n /= np.linalg.norm(n); bot.append(dict(p=(c * w[0][:, None]).sum(0).tolist(), n=n.tolist(), r=e, tela=int(mp[tl]), llave=gi))     # a key hung there: size, metal, how it is turned
        for k, P, tl in getattr(g, 'parches', []):   # something flat sewn on: an outline on the pattern
            par.append(dict(pieza=f'{f}_{k}', P=np.asarray(P, float).tolist(), tela=int(mp[tl])))
        for k, P, la, tl in getattr(g, 'flecos', []): fle.append(dict(pieza=f'{f}_{k}', P=np.asarray(P, float).tolist(), largo=la, tela=int(mp[tl])))   # fringe along a line of the pattern
        noms += [f'{f}_{n}' for n in ns]; nx += len(X); nv += len(z['V'])
    np.savez(f'{sale}/{nombre}.npz', piezas=np.array(noms), **{k: np.concatenate(v) for k, v in q.items()}); idx = {id(g): i for i, g in enumerate(Gs)}
    def relieve(_, k, P): g, k0 = de[k]; f = g.meta.get('relieve'); return f(g, k0, P) if f else np.zeros(len(P))
    def zona(B):
        o = np.zeros(len(B['p']), int); p = B['p'].astype(str)
        for i, g in enumerate(Gs): m = np.char.startswith(p, chr(97 + i) + '_'); o[m] = base[i][g.meta['zona'](dict(p=np.array([s[2:] for s in p[m]]), V=B['V'][m], X=B['X'][m])) if 'zona' in g.meta else 0]
        os.makedirs(f'{sale}/{nombre}', exist_ok=True); oc = np.full(len(p), -1, np.float32); cp = np.zeros(len(p), np.float32)   # for the second half: what is hidden, and how far out each point lies
        for k in set(p): g, k0 = de[k]; m = p == k; oc[m] = (lambda a: np.where(a, 1, -1) if a.dtype == bool else a)(np.asarray(g.meta['oculta'](k0, B['X'][m]))) if 'oculta' in g.meta else -1; ca = g.meta.get('capa', 0); cp[m] = ca if not callable(ca) else ca(k0, B['X'][m]) if ca.__code__.co_argcount > 1 else ca(k0)
        oc.tofile(f'{sale}/{nombre}/{zona.i}_oculta.bin'); cp.tofile(f'{sale}/{nombre}/{zona.i}_capa.bin'); np.array([noms.index(k) for k in p], np.uint8).tofile(f'{sale}/{nombre}/{zona.i}_pieza.bin'); open(f'{sale}/{nombre}/piezas.txt', 'w').write(' '.join(noms)); zona.i += 1; return o
    zona.i = 0; os.makedirs(f'{sale}/{nombre}', exist_ok=True); json.dump(dict(botones=bot, parches=par, flecos=fle, cosido=[[chr(97 + i) + '_', chr(97 + j) + '_'] for i, g in enumerate(Gs) for j, h in enumerate(Gs) if g.meta.get('cosido') == h.n], pies=tl_(media) if media else None, cortada=any(g.meta.get('cortada') for g in Gs), mas={k: v for g in Gs for k, v in g.meta.get('mas', {}).items()}, tinte={chr(97 + i): (g.meta['tinte'], g.meta['dibujo']) for i, g in enumerate(Gs) if 'tinte' in g.meta}), open(f'{sale}/{nombre}/botones.json', 'w'))
    G.meta = dict(dobladillo=sorted({e for g in Gs for e in g.meta.get('dobladillo', [])}), relieve=relieve, zona=zona, telas=telas, niveles=[(.014, .026), (.034, .066), (.075, .15)]); G.meta.update({k: Gs[0].meta[k] for k in ('niveles', 'clase', 'orden', 'pesos', 'choques') if len(Gs) == 1 and k in Gs[0].meta} if len(Gs) == 1 else dict(clase='fija', orden=1))
    if any('dens' in g.meta for g in Gs): G.meta['dens'] = lambda k: de[k][0].meta['dens'](de[k][1]) if 'dens' in de[k][0].meta else (lambda P: np.ones(len(P)))   # finer where a garment asks for it
    if manda is None and len(Gs) == 1: manda = 0
    if manda is not None:
        g0 = Gs[manda]; G.meta.update({k: g0.meta[k] for k in ('niveles', 'clase', 'orden', 'choques') if k in g0.meta}); gs = [g0] + [Gs[i] for i in con]; de_g0 = lambda p: np.array([any(de[k][0] is g for g in gs) for k in p]) if len(p) else np.zeros(0, bool)
        if 'pesos' in g0.meta: # sleeves and collars keep the weights of the body: the functions know them by their name in their own garment
            def pesos(G_, F, C): q = copy.copy(G_); q.p = {k: v for k, v in G_.p.items() if any(de[k][0] is g for g in gs) and not de[k][1].startswith(('manga', 'cuello'))}; return g0.meta['pesos'](q, F, C)
            G.meta['pesos'] = pesos
        if 'suelto' in g0.meta:
            def suelto(B, C): p = B['p'].astype(str); m = de_g0(p); o = np.zeros(len(p)); o[m] = np.asarray(g0.meta['suelto'](dict(p=np.array([de[k][1] for k in p[m]]), V=B['V'][m], X=B['X'][m]), C)); return o
            G.meta['suelto'] = suelto
    return G


def relleno(P, h):
    """an outline filled with triangles of about h; its corners stay"""
    from patron import dentro; from scipy.spatial import Delaunay
    P = np.asarray(P, float); Q = np.vstack([a + (b - a) * np.arange(k)[:, None] / k for a, b in zip(P, np.roll(P, -1, 0)) for k in [max(1, int(np.ceil(np.linalg.norm(b - a) / h - .2)))]])
    if len(Q) == 4: T = np.array([[0, 1, 2], [0, 2, 3]]); V = Q
    else:
        g = np.stack(np.meshgrid(*[np.arange(P[:, i].min() + h / 2, P[:, i].max(), h) for i in (0, 1)]), -1).reshape(-1, 2); g = g[dentro(g, P)] if len(g) else g.reshape(-1, 2); g = g[np.linalg.norm(g[:, None] - Q[None], axis=2).min(1) > h * .6] if len(g) else g; V = np.vstack([Q, g]); T = Delaunay(V, qhull_options='QJ').simplices; T = T[dentro(V[T].mean(1), P)]
    a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; s = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]; T[s < 0] = T[s < 0][:, ::-1]; return V, T[np.abs(s) > 1e-8]


def boton(p, n, r, lados, llano):
    """a small dome: places, normals, triangles"""
    a = np.cross(n, [0, 1., 0]); a /= np.linalg.norm(a); b = np.cross(n, a); t = np.arange(lados) * 2 * np.pi / lados; c = np.outer(np.cos(t), a) + np.outer(np.sin(t), b); A = [(1., -.0010, .10)] + ([] if llano else [(.80, r * .42, .75)]); X = np.vstack([p + c * r * q + n * h for q, h, _ in A] + [p + n * r * .62]); N = np.vstack([c * (1 - z) + n * z for _, _, z in A] + [n]); N /= np.linalg.norm(N, axis=1, keepdims=True); T = []; j = (np.arange(lados) + 1) % lados; i = np.arange(lados)
    for k in range(len(A) - 1): T += [np.c_[i, j, j + lados] + k * lados, np.c_[i, j + lados, i + lados] + k * lados]
    T.append(np.c_[i + (len(A) - 1) * lados, j + (len(A) - 1) * lados, np.full(lados, len(X) - 1)]); T = np.vstack(T); m = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); mal = (m * N[T].sum(1)).sum(1) < 0; T[mal] = T[mal][:, ::-1]; return X, N, T, np.vstack([c * 0 + np.c_[np.cos(t), np.sin(t), t * 0] * q for q, _, _ in A] + [[0, 0, 0]])[:, :2]


def llave(p, n, e, gi, llano):
    """an old key hanging by its ring from the edge at p; e: its size (1: 75 mm long)"""
    ab = np.array([0, -1., 0]); a = np.cross(n, ab); a /= np.linalg.norm(a) + 1e-9; f = np.cross(a, ab); a, f = a * np.cos(gi) + f * np.sin(gi), f * np.cos(gi) - a * np.sin(gi); X, N, T = [], [], []
    def malla(x, no, t): T.append(t + sum(map(len, X))); X.append(x); N.append(no)
    m, k = (6, 3) if llano else (10, 4); u, v = np.meshgrid(np.arange(m) * 2 * np.pi / m, np.arange(k) * 2 * np.pi / k, indexing='ij'); u, v = u.ravel()[:, None], v.ravel()[:, None]; o = np.cos(u) * a + np.sin(u) * ab; no = np.cos(v) * o + np.sin(v) * f; i, j = np.divmod(np.arange(m * k), k); q = lambda i, j: (i % m) * k + j % k; malla(p + ab * .010 + o * .0115 + no * .0030, no, np.r_[np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
    m = 3 if llano else 5; u = (np.arange(m) * 2 * np.pi / m)[:, None]; o = np.cos(u) * a + np.sin(u) * f; i = np.arange(m); j = (i + 1) % m; malla(np.r_[p + ab * .023 + o * .0034, p + ab * .076 + o * .0032], np.r_[o, o], np.r_[np.c_[i, j, j + m], np.c_[i, j + m, i + m]])
    for y, l in ((.060, .015), (.070, .012))[:1 if llano else 2]: c = np.array([[x, h, z] for x in (0, l) for h in (-.0032, .0032) for z in (-.0017, .0017)]); x = p + ab * y + c[:, :1] * a + c[:, 1:2] * ab + c[:, 2:] * f; g = c - c.mean(0); g = g / np.abs(g).max(0); g = g[:, :1] * a + g[:, 1:2] * ab + g[:, 2:] * f; malla(x, g / np.linalg.norm(g, axis=1, keepdims=True), np.array([[0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 3, 7], [1, 7, 5], [4, 5, 7], [4, 7, 6]]))
    X, N, T = map(np.vstack, (X, N, T)); X = p + (X - p) * e; g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); mal = (g * N[T].sum(1)).sum(1) < 0; T[mal] = T[mal][:, ::-1]; return X, N, T, np.zeros((len(X), 2))


def recorta(T, oc, D, *mas):
    """the hidden cloth taken away along the line oc = 0, straight through the triangles, so that no saw teeth are left. New points go to the end of every list"""
    h = oc[T] > 0; n = h.sum(1); E, W = {}, []
    def corte(a, b):
        k = (min(a, b), max(a, b))
        if k not in E: E[k] = len(oc) + len(W); W.append((*k, float(oc[k[0]] / (oc[k[0]] - oc[k[1]]))))
        return E[k]
    N = []
    for t, g, m in zip(T, h, n):
        if m not in (1, 2): continue
        i = int(np.flatnonzero(g == (m == 1))[0]); a, b, c = (int(t[(i + j) % 3]) for j in range(3)); p, q = corte(a, b), corte(a, c); N += [(p, b, c), (p, c, q)] if m == 1 else [(a, p, q)]
    if W:
        A, B, w = np.array([x[0] for x in W]), np.array([x[1] for x in W]), np.array([x[2] for x in W])[:, None]
        for k in ('pos', 'nor', 'uv0', 'uv1', 'col'):
            v = D[k][A] * (1 - w) + D[k][B] * w
            if k == 'nor': v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6)
            if k == 'col': v = np.round(v); v[:, 2] = D[k][A][:, 2]
            D[k] = np.vstack([D[k], v.astype(D[k].dtype)])
        jo, we = np.zeros((len(W), 4), D['jo'].dtype), np.zeros((len(W), 4), D['we'].dtype)
        for i, (a, b, s) in enumerate(W):
            q = {}
            for k, r in ((a, 1 - s), (b, s)):
                for j, x in zip(D['jo'][k], D['we'][k]): q[int(j)] = q.get(int(j), 0) + float(x) * r
            q = sorted(q.items(), key=lambda x: -x[1])[:4]; x = np.array([y for _, y in q]); x = np.floor(x / x.sum() * 255).astype(int); x[0] += 255 - x.sum(); jo[i, :len(q)] = [j for j, _ in q]; we[i, :len(q)] = x
        D['jo'], D['we'] = np.vstack([D['jo'], jo]), np.vstack([D['we'], we]); mas = [np.concatenate([v, v[A]]) for v in mas]; oc = np.concatenate([oc, np.zeros(len(W), oc.dtype)])
    return np.vstack([T[n == 0]] + ([np.array(N, T.dtype)] if N else [])), oc, *mas


def ajusta(D, T, pz, q, i, debajo=False):
    """the points of light level i moved out along their normals until its triangles lie on the fine drape q: wide triangles are chords, that cut inside a round shoulder or wrist and let the skin through"""
    from patron import donde; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix, diags; from scipy.sparse.linalg import spsolve
    X, U, N = D['pos'].astype(float), D['uv1'].astype(float), D['nor'].astype(float); _, pr, g = np.unique(np.round(X / 2e-4).astype(int), axis=0, return_index=True, return_inverse=True); g = g.ravel()     # the two sides of a seam and the turn of a hem move as one
    vuelto = np.zeros(len(T), bool); I, W, E, S = [], [], [], []; M = []
    for k in range(int(q['pz'].max()) + 1):
        tk = np.flatnonzero((pz[T] == k).all(1)); f = q['TV'][q['pz'] == k]; F3 = q['T'][q['pz'] == k]
        if not len(tk) or not len(f): continue
        vuelto[tk] = donde(q['V'].astype(float), f, U[T[tk]].mean(1))[1].min(1) < -.02; t = T[tk[~vuelto[tk]]]     # the strip turned in at the hems lies outside the pattern
        if not len(t): continue
        v, j = np.unique(f, return_index=True); P, X3 = q['V'][v].astype(float), q['X'][F3.ravel()[j]].astype(float); jj, w = donde(U, t, P); bien = w.min(1) > -.02; c, w = t[jj[bien]], np.clip(w[bien], 0, 1); w /= w.sum(1, keepdims=True); m = (N[c] * w[..., None]).sum(1); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6); e = ((X3[bien] - (X[c] * w[..., None]).sum(1)) * m).sum(1); ok = np.abs(e) < .04; I.append(c[ok]); W.append(w[ok]); E.append(e[ok]); M.append(m[ok])
    if not I: return T, 0., 0.
    de = np.unique(T[~vuelto]); n = np.stack([np.bincount(g[de], N[de, k], len(pr)) for k in range(3)], 1); l = np.linalg.norm(n, axis=1); flojo = l < .3; n[flojo] = N[pr[flojo]]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    I, W, E, M = map(np.concatenate, (I, W, E, M)); W = W * np.clip((n[g[I]] * M[:, None]).sum(2), .3, 1); A = coo_matrix((W.ravel(), (np.repeat(np.arange(len(I)), 3), g[I].ravel())), (len(I), len(n))).tocsr(); s = np.zeros(len(n))
    for _ in range(12): r = E - A @ s; p = np.where(r > 0, (8., 4. if debajo else 12., 2. if debajo else 60.)[i], 1.); s = spsolve((A.T @ diags(p) @ A + diags(np.full(len(n), .15))).tocsc(), A.T @ (p * E))     # being inside the cloth counts far more than standing out of it; far away, what is worn under a coat keeps to the middle, not to come through it
    s = np.clip(s, -.012, (.010, .020, .034)[i]); mov = n * s[:, None]; tiene = np.zeros(len(n), bool); tiene[g[de]] = True; no = np.flatnonzero(~tiene)
    if len(no): si = np.flatnonzero(tiene); mov[no] = mov[si[cKDTree(X[pr[si]]).query(X[pr[no]])[1]]]
    D['pos'] = (X + mov[g]).astype(np.float32); u = lambda e: float(np.sort(e)[-max(1, len(e) // 100)]); return T[~vuelto] if i == 2 else T, u(E), u(E - A @ s)


def remata(d):
    from PIL import Image; from scipy.spatial import cKDTree
    meta = json.load(open(d + '/meta.json')); bot = json.load(open(d + '/botones.json')); cortada, mas, tin = bot.get('cortada'), bot.get('mas'), bot.get('tinte'); bot, par, fle, pie, cos = bot['botones'], bot['parches'], bot.get('flecos', []), bot.get('pies'), bot.get('cosido', []); im = np.asarray(Image.open(d + '/n.png')).astype(int); ao = np.asarray(Image.open(d + '/ao.png')); ll = (np.abs(im - [128, 128, 255]).max(2) <= 1) & (ao >= 254); R = len(im); s = 24; L = ll[:R // s * s, :R // s * s].reshape(R // s, s, R // s, s).all((1, 3)); y, x = np.argwhere(L)[len(np.argwhere(L)) // 2]; liso = (np.array([x, y]) + .5) * s / R   # a flat corner of the picture, for the buttons
    fina = dict(np.load(d.rstrip('/\\') + '.npz'))
    for i, nv in enumerate(meta['niveles']):
        r = lambda k, t, n: np.fromfile(f'{d}/{i}_{k}.bin', t).reshape(-1, n) if n > 1 else np.fromfile(f'{d}/{i}_{k}.bin', t); D = dict(pos=r('pos', np.float32, 3), nor=r('nor', np.float32, 3), uv0=r('uv0', np.float32, 2), uv1=r('uv1', np.float32, 2), col=r('col', np.uint8, 4), jo=r('jo', np.uint8, 4), we=r('we', np.uint8, 4)); T = r('idx', np.uint32, 3).astype(int); oc, cp, pz = r('oculta', np.float32, 1), r('capa', np.float32 if os.path.getsize(f'{d}/{i}_capa.bin') == os.path.getsize(f'{d}/{i}_oculta.bin') else np.uint8, 1).astype(np.float32), r('pieza', np.uint8, 1); assert len(oc) == len(D['pos']), 'finished already: run hace again'
        if i == 0 and tin: import tinte; [tinte.pinta_tinte(d, D, pz, open(f'{d}/piezas.txt').read().split(), dib, fn) for fn, dib in tin.values()]     # c.png: the dye of a garment that draws its own (one to a file)
        T, oc, cp, pz = recorta(T, oc, D, cp, pz); u, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); D = {k: v[u] for k, v in D.items()}; T, *aj = ajusta(D, T, pz[u], fina, i, meta.get('orden', 1) <= 1); D['pos'] = D['pos'] + D['nor'] * (cp[u] * (.0014, .0034, .010)[i])[:, None].astype(np.float32); u2, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); D = {k: v[u2] for k, v in D.items()}; u = u[u2]
        for a, b in cos: # cosido: the edge where a garment was cut away under another is sewn to that one, point on point, so that the two hang and swing as one cloth
            no = np.array(open(f'{d}/piezas.txt').read().split())[pz[u]]; ea, eb = (np.char.startswith(no, x) for x in (a, b)); ed_ = np.flatnonzero(ea & (np.abs(oc[u]) < 1e-5)); eb = np.flatnonzero(eb); q, j = cKDTree(D['pos'][eb]).query(D['pos'][ed_]); m = q < .11; ed_, j = ed_[m], eb[j[m]]
            for k in ('pos', 'nor', 'jo', 'we'): D[k][ed_] = D[k][j]
            D['col'][ed_, 0] = D['col'][j, 0]; p_ = np.round(D['pos'][T] * 4000).astype(int); T = T[~((p_[:, 0] == p_[:, 1]).all(1) | (p_[:, 1] == p_[:, 2]).all(1) | (p_[:, 2] == p_[:, 0]).all(1))]; print(f'   level {i}: {len(ed_)} points of the cut edge sewn, moved {q[m].mean() * 1000 if m.any() else 0:.0f} mm on average, {int((~m).sum())} left')
        arbol = cKDTree(D['pos']); n0 = len(T)
        if i < 2:
            for b in bot:
                p, n = np.array(b['p']), np.array(b['n']); X, N, t, q = llave(p, n, b['r'], b['llave'], i > 0) if 'llave' in b else boton(p, n, b['r'], (9, 5)[i], i > 0); k = arbol.query(p)[1]; m = len(X); T = np.vstack([T, t + len(D['pos'])]); c = np.tile(np.array([[D['col'][k, 0] if 'llave' in b else 0, 255, b['tela'] * 16 + 8, 255]], np.uint8), (m, 1))
                for a, v in dict(pos=X, nor=N, uv0=liso + q * 8 / R, uv1=q * b['r'], col=c, jo=np.repeat(D['jo'][k:k + 1], m, 0), we=np.repeat(D['we'][k:k + 1], m, 0)).items(): D[a] = np.vstack([D[a], v.astype(D[a].dtype)])
        if par: # flat things sewn on: they lie on the light mesh itself, with its folds, weights and looseness
            from patron import donde
            pi = pz[u]; noms = open(f'{d}/piezas.txt').read().split(); T0 = T[:n0]; U = D['uv1'].astype(float); acc = {k: [] for k in D}; TT = []; nn = len(D['pos'])
            for k in sorted({b['pieza'] for b in par}):
                t = T0[(pi[T0] == noms.index(k)).all(1)]
                if not len(t): continue
                for b in [b for b in par if b['pieza'] == k and not (i == 2 and np.ptp(np.array(b['P']), 0).max() < .05)]:
                    V, tr = relleno(b['P'], min((.012, .024, .12)[i], max(np.ptp(np.array(b['P']), 0).max() / (4, 2, 1)[i], .003))); jj, w = donde(U, t, V); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); c = t[jj]; g = lambda a: (D[a][c].astype(float) * w[..., None]).sum(1); N = g('nor'); N /= np.linalg.norm(N, axis=1, keepdims=True); S = np.zeros((len(c), int(D['jo'].max()) + 1)); [np.add.at(S, (np.arange(len(c)), D['jo'][c[:, a_]][:, b_]), D['we'][c[:, a_]][:, b_] * w[:, a_]) for a_ in range(3) for b_ in range(4)]; jo_ = np.argsort(-S, 1)[:, :4]; we_ = np.take_along_axis(S, jo_, 1); we_ = np.round(we_ / we_.sum(1, keepdims=True) * 255); we_[:, 0] += 255 - we_.sum(1); jo_[we_ == 0] = 0     # held as the cloth under it, by all its three corners
                    col = np.round(g('col')); col[:, 2] = b['tela'] * 16 + 8; TT.append(tr + nn); nn += len(V)
                    for a, v in dict(pos=g('pos') + N * (.0016, .0036, .006)[i], nor=N, uv0=g('uv0'), uv1=V, col=col, jo=jo_, we=we_).items(): acc[a].append(v.astype(D[a].dtype))
            if TT: T = np.vstack([T] + TT); D = {a: np.vstack([D[a]] + v) for a, v in acc.items()}
        for b in fle: # strands that leave the edge the way the cloth goes and are pulled down by their weight; the coarser the level, the fewer and wider
            from patron import donde, largo
            q = np.asarray(b['P']); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(2, int(L[-1] / (.0070, .017, .045)[i])); e = (np.arange(n) + .5) / n * L[-1]; en = lambda x: np.stack([np.interp(x, L, q[:, j]) for j in (0, 1)], 1); m = en(e); tg = en(e + .004) - en(e - .004); tg /= np.linalg.norm(tg, axis=1, keepdims=True); no = open(f'{d}/piezas.txt').read().split(); pi = pz[u]; t = T[:n0]; t = t[(pi[t] == no.index(b['pieza'])).all(1)]; U = D['uv1'].astype(float); X = D['pos'].astype(float)
            def lee(V): jj, w = donde(U, t, V); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); return t[jj], w, (X[t[jj]] * w[..., None]).sum(1)
            ce_ = U[np.unique(t)].mean(0); de_ = np.c_[tg[:, 1], -tg[:, 0]]; pr = lee(m + de_ * .006)[2]; se = lee(m - de_ * .006)[2]; c, w, p0 = lee(m); da = 1 if np.linalg.norm(m + de_ * .006 - q.mean(0), axis=1).mean() > np.linalg.norm(m - de_ * .006 - q.mean(0), axis=1).mean() else -1
            rg = np.random.default_rng(3); z = rg.normal(size=(n, 3)) * (1, .5, .2)[i]; un = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); O = un(p0 - lee(m - de_ * da * .012)[2]); N = un((D['nor'][c].astype(float) * w[..., None]).sum(1)); K = un(np.cross(O, N)); ab = np.array([0, -1., 0]); a = (.0024, .0062, .0165)[i]; l = b['largo'] * (1 + .10 * z[:, :1]); p1 = p0 + un(O * .5 + ab * .5 + K * .06 * z[:, 1:2]) * l * .4; p2 = p1 + un(O * .22 + ab * .8 + K * .10 * z[:, 2:]) * l * .6; g_ = un(K * np.cos(z[:, :1] * .6) + N * np.sin(z[:, :1] * .6)); fi = [p0 - K * a, p0 + K * a] + ([p1 - g_ * a, p1 + g_ * a] if i == 0 else []) + [p2 - g_ * a * .5, p2 + g_ * a * .5]; k = len(fi); P = np.stack(fi, 1).reshape(-1, 3); tr = np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]][:2 if i else 4]); tr = (np.arange(n)[:, None, None] * k + tr[None]).reshape(-1, 3); g = np.cross(P[tr[:, 1]] - P[tr[:, 0]], P[tr[:, 2]] - P[tr[:, 0]]); tr = tr if (g * np.repeat(N, len(tr) // n, 0)).sum() > 0 else tr[:, ::-1]
            f = c[np.arange(n), w.argmax(1)]; col = D['col'][f].copy(); col[:, 2] = b['tela'] * 16 + 8; T = np.vstack([T, tr + len(D['pos'])]); R_ = lambda v: np.repeat(v, k, 0)
            for a_, v in dict(pos=P, nor=R_(N), uv0=np.tile(liso, (n * k, 1)), uv1=R_(m), col=R_(col), jo=R_(D['jo'][f]), we=R_(D['we'][f])).items(): D[a_] = np.vstack([D[a_], v.astype(D[a_].dtype)])
        if pie is not None: import zapatos; T = zapatos.pies(D, T, i, meta['huesos'], liso, R, pie)
        for k, v in D.items(): v.tofile(f'{d}/{i}_{k}.bin')
        T.astype(np.uint32).tofile(f'{d}/{i}_idx.bin'); nv.update(puntos=len(D['pos']), triangulos=len(T)); print(f"   level {i}: {len(D['pos'])} points {len(T)} triangles, with {len(bot) if i < 2 else 0} buttons; inside the fine cloth at most (99 %) {aj[0] * 1000:.1f} mm, now {aj[1] * 1000:.1f}")
    if cortada: meta['cortada'] = True     # what is hidden was cut here: the game cuts no more of it (mete.mjs must hand the mark on)
    if mas: meta['mas'] = mas     # what the game is told besides: forro (which of the telas its inside is), estampa (a print), nudos (its share of the knots)
    json.dump(meta, open(d + '/meta.json', 'w'))


if __name__ == '__main__': remata(sys.argv[1])
