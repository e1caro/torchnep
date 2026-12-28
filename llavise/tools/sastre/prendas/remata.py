"""Finishing of a person's clothes. Two halves:
une(name, [garments]): one garment for hace.py made of several that are already draped and do not swing: one mesh, one picture, each layer shades the next.
python prendas/remata.py <folder of drapes>/<name>    after hace and before mete: takes away the cloth that other cloth hides, lifts the outer layers of the coarse levels, sews the buttons on.
Asks of each garment, in its meta: telas, zona(B) (as for hace), oculta(piece, X) -> True where it is hidden, capa (how many layers it lies over), and G.puestos = [(piece, [x, y] on the pattern, radius)] buttons, G.tela_boton = place in telas"""
import sys, os, json, copy
import numpy as np


def une(nombre, Gs, sale=None, media=None, primero=0):
    from patron import Prenda, donde
    sale = sale or (sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']); G = Prenda(nombre); de = {}; telas = []; q = {k: [] for k in ('X', 'T', 'TV', 'V', 'W', 'pz')}; noms = []; nx = nv = 0; bot = []; par = []; base = []
    def tl_(z): return telas.index(z) if z in telas else telas.append(z) or len(telas) - 1   # each cloth once in the list
    tl_(Gs[primero].meta['telas'][0])
    for i, g in enumerate(Gs):
        mp = np.array([tl_(t) for t in g.meta['telas']]); base.append(mp); z = np.load(f'{sale}/{g.n}.npz'); f = chr(97 + i); T = z['T']; X = z['X']
        for k, p in g.p.items(): p = copy.copy(p); p.n = f'{f}_{k}'; G.p[p.n] = p; de[p.n] = (g, k)
        for a, b, inv in g.c: G.c.append(([f'{f}_{a[0]}', a[1]], [f'{f}_{b[0]}', b[1]], inv))
        q['X'].append(X); q['T'].append(T + nx); q['TV'].append(z['TV'] + nv); q['V'].append(z['V']); q['W'].append(z['W'] + nx); q['pz'].append(z['pz'] + len(noms)); ns = [str(n) for n in z['piezas']]
        for k, P, r in getattr(g, 'puestos', []):
            t = np.flatnonzero(z['pz'] == ns.index(k)); j, w = donde(z['V'], z['TV'][t], np.array([P], float)); t = t[j[0]]; c = X[T[t]]; n = np.cross(c[1] - c[0], c[2] - c[0]); n /= np.linalg.norm(n); bot.append(dict(p=(c * w[0][:, None]).sum(0).tolist(), n=n.tolist(), r=r, tela=int(mp[g.tela_boton])))
        for k, P, tl in getattr(g, 'parches', []):   # something flat sewn on: an outline on the pattern
            par.append(dict(pieza=f'{f}_{k}', P=np.asarray(P, float).tolist(), tela=int(mp[tl])))
        noms += [f'{f}_{n}' for n in ns]; nx += len(X); nv += len(z['V'])
    np.savez(f'{sale}/{nombre}.npz', piezas=np.array(noms), **{k: np.concatenate(v) for k, v in q.items()}); idx = {id(g): i for i, g in enumerate(Gs)}
    def relieve(_, k, P): g, k0 = de[k]; f = g.meta.get('relieve'); return f(g, k0, P) if f else np.zeros(len(P))
    def zona(B):
        o = np.zeros(len(B['p']), int); p = B['p'].astype(str)
        for i, g in enumerate(Gs): m = np.char.startswith(p, chr(97 + i) + '_'); o[m] = base[i][g.meta['zona'](dict(p=np.array([s[2:] for s in p[m]]), V=B['V'][m], X=B['X'][m])) if 'zona' in g.meta else 0]
        os.makedirs(f'{sale}/{nombre}', exist_ok=True); oc = np.zeros(len(p), bool); cp = np.zeros(len(p), np.uint8)   # for the second half: what is hidden, and how far out each point lies
        for k in set(p): g, k0 = de[k]; m = p == k; oc[m] = g.meta['oculta'](k0, B['X'][m]) if 'oculta' in g.meta else False; ca = g.meta.get('capa', 0); cp[m] = ca(k0) if callable(ca) else ca
        oc.tofile(f'{sale}/{nombre}/{zona.i}_oculta.bin'); cp.tofile(f'{sale}/{nombre}/{zona.i}_capa.bin'); np.array([noms.index(k) for k in p], np.uint8).tofile(f'{sale}/{nombre}/{zona.i}_pieza.bin'); open(f'{sale}/{nombre}/piezas.txt', 'w').write(' '.join(noms)); zona.i += 1; return o
    zona.i = 0; os.makedirs(f'{sale}/{nombre}', exist_ok=True); json.dump(dict(botones=bot, parches=par, pies=tl_(media) if media else None), open(f'{sale}/{nombre}/botones.json', 'w'))
    G.meta = dict(dobladillo=sorted({e for g in Gs for e in g.meta.get('dobladillo', [])}), relieve=relieve, zona=zona, telas=telas, niveles=[(.014, .026), (.034, .066), (.075, .15)]); G.meta.update({k: Gs[0].meta[k] for k in ('niveles', 'clase', 'orden', 'pesos', 'choques') if len(Gs) == 1 and k in Gs[0].meta} if len(Gs) == 1 else dict(clase='fija', orden=1))
    if len(Gs) == 1 and 'suelto' in Gs[0].meta: G.meta['suelto'] = lambda B, C: Gs[0].meta['suelto'](B, C)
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


def afuera(X, T, P, N, m, veces=25):
    """a light mesh X, T moved out until no body point P (normal N) is nearer than m to its inner side. Points at one place (seams of the picture) move together"""
    from scipy.spatial import cKDTree
    X = X.astype(float).copy(); _, g = np.unique(np.round(X / 2e-5).astype(np.int64), axis=0, return_inverse=True); g = g.ravel(); ng = g.max() + 1; w = np.array([[a, b, 5 - a - b] for a in range(6) for b in range(6 - a)]) / 5.; X0 = X.copy(); n0 = None
    for _ in range(veces):
        Q = X[T]; n = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; S = np.einsum('kj,tjc->tkc', w, Q); d, i = cKDTree(S.reshape(-1, 3)).query(P, distance_upper_bound=.05); ok = np.flatnonzero(np.isfinite(d)); t, k = np.divmod(i[ok], len(w)); s = ((P[ok] - S[t, k]) * n[t]).sum(1) + m; mal = (s > 0) & ((N[ok] * n[t]).sum(1) > .3) & (s < .035)
        n1 = int((s[mal] > m).sum()); n0 = n1 if n0 is None else n0
        if not mal.any(): break
        t, k, s = t[mal], k[mal], s[mal]; e = s[:, None] * w[k] / (w[k] ** 2).sum(1, keepdims=True); mv = np.zeros((ng, 3)); pe = np.zeros(ng); ma = np.zeros(ng)
        for j in range(3): q = g[T[t, j]]; a = w[k, j] * s; np.add.at(mv, q, n[t] * (a * e[:, j])[:, None]); np.add.at(pe, q, a)
        mv /= pe[:, None] + 1e-12; l = np.linalg.norm(mv, axis=1); mv *= (np.minimum(l, .006) / (l + 1e-12))[:, None]; X += mv[g] * .7
    return X, n0, n1, np.linalg.norm(X - X0, axis=1).max()


def remata(d, cuerpo=None):
    from PIL import Image; from scipy.spatial import cKDTree
    meta = json.load(open(d + '/meta.json')); bot = json.load(open(d + '/botones.json')); bot, par, pie = bot['botones'], bot['parches'], bot.get('pies'); im = np.asarray(Image.open(d + '/n.png')).astype(int); ao = np.asarray(Image.open(d + '/ao.png')); ll = (np.abs(im - [128, 128, 255]).max(2) <= 1) & (ao >= 254); R = len(im); s = 24; L = ll[:R // s * s, :R // s * s].reshape(R // s, s, R // s, s).all((1, 3)); y, x = np.argwhere(L)[len(np.argwhere(L)) // 2]; liso = (np.array([x, y]) + .5) * s / R   # a flat corner of the picture, for the buttons
    for i, nv in enumerate(meta['niveles']):
        r = lambda k, t, n: np.fromfile(f'{d}/{i}_{k}.bin', t).reshape(-1, n) if n > 1 else np.fromfile(f'{d}/{i}_{k}.bin', t); D = dict(pos=r('pos', np.float32, 3), nor=r('nor', np.float32, 3), uv0=r('uv0', np.float32, 2), uv1=r('uv1', np.float32, 2), col=r('col', np.uint8, 4), jo=r('jo', np.uint8, 4), we=r('we', np.uint8, 4)); T = r('idx', np.uint32, 3).astype(int); oc, cp = r('oculta', bool, 1), r('capa', np.uint8, 1); assert len(oc) == len(D['pos']), 'finished already: run hace again'
        T = T[~oc[T].all(1)]; D['pos'] = D['pos'] + D['nor'] * (cp * (.0014, .0034, .007)[i])[:, None].astype(np.float32); u, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); D = {k: v[u] for k, v in D.items()}; arbol = cKDTree(D['pos']); n0 = len(T); pz = r('pieza', np.uint8, 1) if par else None
        if i and cuerpo is not None: P, N = cuerpo; X, a, b, l = afuera(D['pos'], T, P, N, (.0015, .003)[i - 1]); D['pos'] = X.astype(np.float32); print(f'   level {i}: {a} body points came through, now {b}; cloth moved at most {l * 1000:.0f} mm')
        if i < 2:
            for b in bot:
                p, n = np.array(b['p']), np.array(b['n']); X, N, t, q = boton(p, n, b['r'], (9, 5)[i], i > 0); k = arbol.query(p)[1]; m = len(X); T = np.vstack([T, t + len(D['pos'])]); c = np.tile(np.array([[0, 255, b['tela'] * 16 + 8, 255]], np.uint8), (m, 1))
                for a, v in dict(pos=X, nor=N, uv0=liso + q * 8 / R, uv1=q * b['r'], col=c, jo=np.repeat(D['jo'][k:k + 1], m, 0), we=np.repeat(D['we'][k:k + 1], m, 0)).items(): D[a] = np.vstack([D[a], v.astype(D[a].dtype)])
        if par: # flat things sewn on: they lie on the light mesh itself, with its folds, weights and looseness
            from patron import donde
            pi = pz[u]; noms = open(f'{d}/piezas.txt').read().split(); T0 = T[:n0]; U = D['uv1'].astype(float); acc = {k: [] for k in D}; TT = []; nn = len(D['pos'])
            for k in sorted({b['pieza'] for b in par}):
                t = T0[(pi[T0] == noms.index(k)).all(1)]
                if not len(t): continue
                for b in [b for b in par if b['pieza'] == k and not (i == 2 and np.ptp(np.array(b['P']), 0).max() < .05)]:
                    V, tr = relleno(b['P'], (.012, .05, .12)[i]); jj, w = donde(U, t, V); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); c = t[jj]; g = lambda a: (D[a][c].astype(float) * w[..., None]).sum(1); N = g('nor'); N /= np.linalg.norm(N, axis=1, keepdims=True); m = c[np.arange(len(c)), w.argmax(1)]; col = np.round(g('col')); col[:, 2] = b['tela'] * 16 + 8; TT.append(tr + nn); nn += len(V)
                    for a, v in dict(pos=g('pos') + N * (.0013, .003, .006)[i], nor=N, uv0=g('uv0'), uv1=V, col=col, jo=D['jo'][m], we=D['we'][m]).items(): acc[a].append(v.astype(D[a].dtype))
            if TT: T = np.vstack([T] + TT); D = {a: np.vstack([D[a]] + v) for a, v in acc.items()}
        if pie is not None: import zapatos; T = zapatos.pies(D, T, i, meta['huesos'], liso, R, pie)
        for k, v in D.items(): v.tofile(f'{d}/{i}_{k}.bin')
        T.astype(np.uint32).tofile(f'{d}/{i}_idx.bin'); nv.update(puntos=len(D['pos']), triangulos=len(T)); print(f"   level {i}: {len(D['pos'])} points {len(T)} triangles, with {len(bot) if i < 2 else 0} buttons")
    json.dump(meta, open(d + '/meta.json', 'w'))


if __name__ == '__main__':   # python remata.py <folder of the garment> [body .npz]
    c = None
    if len(sys.argv) > 2: from cuerpo import Cuerpo; C = Cuerpo(sys.argv[2], 'reposo'); k = C.grupo('Hand', 'Finger', 'Head', 'Toe') < .5; c = (C.X[k], C.N[k])
    remata(sys.argv[1], c)
