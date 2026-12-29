"""Drapes a garment with ZOZO's Contact Solver (st-tech/ppf-contact-solver, Apache 2.0) in place of cose.py: cloth that never goes through cloth.
  bash zozo.sh zozo.py <body.npz> <file>.<garment> <folder> 14 .8          first stage, from the table to the body: <folder>/<garment>_0.npz
  bash zozo.sh zozo.py <body.npz> <file>.<garment> <folder> 14 .35 fino    second stage, half the distance between points: <folder>/<garment>.npz, the same file as drapea.py
With the solver's own Python (Windows), which writes only inside the solver's folder: <folder>, TEMP and TMP must be there.
State: a trial, cose.py is still the one the shop uses. The cassock and the long capes finish (112 to 187 s) without a single cut on Ortiz, the short cape does not in three minutes. In the game: Ortiz's long cape gains wide folds when walking and its sides flare out when standing; the Inquisitor's, wider, has more folds than the light mesh and the game's knots can follow, and its edges look torn. cose.py's steps on the spot, begun from a drape of this one, push the cape through itself. 'goma' and stiffer cloth for some pieces are not passed on, and a seam does not bend like cloth. RIGOR=1: the first fall with the cloth's own stiffness, not 12 times that.
It will not start from crossed cloth. So the pieces wait as on a table: fronts flat before the body, backs flat behind it, what is rolled round a limb where the pattern puts it, a little wider; stitches pull them together
without weight round a body 15 mm thinner, which then grows to its size, and only then does the cloth fall. G.meta['mesa'] = {piece: 'delante' | 'detras' | 'tubo' | function(P) -> places} says where each piece waits; G.meta['sube'] = how much higher than it is worn (a seam that runs along the arm must close above it)."""
import importlib, os, sys, time, numpy as np
A = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [A, A + '/prendas']
from scipy.spatial import cKDTree
from cuerpo import Cuerpo, cerca, normales, vecinos


def telas():
    """the cloths of cose.py, read without starting its engine"""
    import re; s = open(A + '/cose.py', encoding='utf8').read(); i = s.index('TELAS = dict('); d = 0
    for j in range(i, len(s)):
        d += (s[j] == '(') - (s[j] == ')')
        if s[j] == ')' and d == 0: break
    o = {}; exec(s[i:j + 1], o); return o['TELAS']


def delgado(C, tronco=.5, brazo=.2, pierna=.4):
    """the body drawn in towards its bones, by the skin's own weights: it leaves room for the seams to close, and it can grow back without folding"""
    J = C.J; D = np.zeros_like(C.X); z = J['Spine1'][2]; hijo = dict(UpperArm='Forearm', Forearm='Hand', Thigh='Calf', Calf='Foot')
    for i, n in enumerate(C.nombres):
        n = n.replace('Bip01_', ''); w = C.W[:, i]
        if not w.any(): continue
        if n in ('Pelvis', 'Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle'): d = (C.X - [0, 0, z]) * [1, 0, 1]; k = tronco if n in ('Pelvis', 'Spine', 'Spine1') else .3
        elif n[2:] in hijo: a, b = J[n], J[n[:2] + hijo[n[2:]]]; u = (b - a) / np.linalg.norm(b - a); d = C.X - a; d = d - (d @ u)[:, None] * u; k = pierna if n[2:] in ('Thigh', 'Calf') else brazo
        elif n[2:].startswith(('Hand', 'Finger', 'Thumb')): a, b = J[n[:2] + 'Forearm'], J[n[:2] + 'Hand']; u = (b - a) / np.linalg.norm(b - a); d = C.X - a; d = d - (d @ u)[:, None] * u; k = .7
        elif n == 'Neck': d = (C.X - [0, 0, J['Neck'][2]]) * [1, 0, 1]; k = .15
        else: continue
        D += (k * w)[:, None] * d
    return C.X - D


def rueda(C, X, n, sal=.009, baja=.075):
    """what is rolled round an arm waits a hand's width further down it, clear of the armpit; a cuff turned back waits outside the sleeve"""
    if n.startswith('cuello'): r = (X - C.J['Neck']) * [1, 0, 1]; return X + .010 * r / np.linalg.norm(r, axis=1, keepdims=True) - [0, .02, 0]
    if not n.startswith(('manga', 'vuelta', 'pun')): return X
    s = 'L' if n.endswith('_i') else 'R'; h, a, b = C.J[s + '_UpperArm'], C.J[s + '_Forearm'], C.J[s + '_Hand']; v = (b - h) / np.linalg.norm(b - h)
    if n.startswith('vuelta'): u = (b - a) / np.linalg.norm(b - a); r = X - a; r = r - (r @ u)[:, None] * u; X = X + sal * r / np.linalg.norm(r, axis=1, keepdims=True)
    return X + v * baja


def mesa(G, C, lejos=.25):
    """where each piece waits"""
    M = G.meta.get('mesa', {}); sube = G.meta.get('sube', .10 if G.meta.get('clase') == 'esclavina' else 0.); o = {}; filas = {'delante': [], 'detras': []}
    for n, p in G.p.items():
        m = M.get(n) or M.get(n.rsplit('_', 1)[0]) or ('tubo' if n.startswith(('manga', 'cuello', 'vuelta', 'pun')) else 'delante' if n.startswith('del') else 'detras')
        if m in filas: q = p.pone(p.poly); filas[m].append((float(q[:, 0].mean()), n))
        elif m == 'tubo': o[n] = lambda P, p=p, n=n: rueda(C, p.pone(P * [.94, 1] + [.03 * (p.poly[:, 0].min() + p.poly[:, 0].max()), 0]), n)
        else: o[n] = m
    for m, L in filas.items(): # side by side, as they follow each other round the body, none over another
        L.sort(); s = 1 if m == 'delante' else -1; w = [np.ptp(G.p[n].poly[:, 0]) + .02 for _, n in L]; x = np.r_[0, np.cumsum(w)] - sum(w) / 2
        for (_, n), x0, wi in zip(L, x, w):
            q = G.p[n].poly; lo = (q[:, 0] if s > 0 else -q[:, 0]).min(); o[n] = lambda P, s=s, lo=lo, x0=x0: np.c_[s * P[:, 0] - lo + x0 + .01, P[:, 1] + sube, np.full(len(P), s * lejos)]
    return o


def llenas(F, *X):
    """the triangles that have an area in every one of the shapes"""
    m = np.ones(len(F), bool)
    for x in X: x = np.asarray(x, np.float32).astype(float); m &= np.linalg.norm(np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]]), axis=1) > 2e-10
    if not m.all(): print('  left out', int((~m).sum()), 'triangles without area')
    return F[m]


def parte4(M, x):
    """each triangle in four: the same surface, so what did not cross does not cross now. The finer cut of the garment, welded, and its places"""
    TV, W = M['TV'], M['W']; n = len(M['V']); P = np.repeat(np.arange(len(M['of'])), [m for _, m in M['of'].values()]); E = np.sort(np.vstack([TV[:, [0, 1]], TV[:, [1, 2]], TV[:, [2, 0]]]), 1); E, k = np.unique(E, axis=0, return_inverse=True); k = n + k.ravel().reshape(3, -1).T
    V = np.vstack([M['V'], M['V'][E].mean(1)]); a, b, c = TV.T; ab, bc, ca = k.T; T = np.vstack([np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]]); pz = np.tile(M['pz'], 4); e = np.sort(W[E], 1); _, w = np.unique(e, axis=0, return_inverse=True); W2 = np.r_[W, len(x) + w.ravel()]; X = np.vstack([x, np.zeros((w.max() + 1, 3))]); X[W2[n:]] = x[W[E]].mean(1)
    o = np.argsort(np.r_[P, P[E[:, 0]]], kind='stable'); r = np.empty(len(o), int); r[o] = np.arange(len(o)); q = np.bincount(np.r_[P, P[E[:, 0]]]); ini = np.r_[0, np.cumsum(q)[:-1]]; D = {(i, j): n + z for z, (i, j) in enumerate(E.tolist())}
    borde = lambda L: r[np.array([L[0]] + [v for i, j in zip(L[:-1], L[1:]) for v in (D[min(i, j), max(i, j)], j)])]
    return dict(V=V[o], TV=r[T], W=W2[o], T=W2[T], pz=pz, I={k_: borde(np.asarray(L).tolist()) for k_, L in M['I'].items()}, of={n_: (int(i), int(m)) for n_, i, m in zip(M['of'], ini, q)}), X


def hilos(par, app, o):
    """stitches between pairs of points"""
    q = np.unique(np.sort(np.asarray(par), 1), axis=0); q = q[q[:, 0] != q[:, 1]]; app.asset.add.stitch('hilo', (np.c_[q, q[:, 1], q[:, 1]].astype(np.int64), np.tile([1., 1., 0, 0], (len(q), 1)))); o.stitch('hilo'); return len(q)


def acaba(C, G, prev, M, y, cae=.35, nombre='sastre2'):
    """second stage: each triangle in four, pieces apart and sewn as they came; the finer cloth settles over the still body"""
    from frontend import App
    T_ = telas(); t0 = time.time(); m0 = {**M, 'W': np.arange(len(M['V'])), 'T': M['TV']}; F, Y = parte4(m0, y); w, X = parte4(M, np.zeros((M['W'].max() + 1, 3))); Y = Y[F['W']]; M = {**F, 'W': w['W'], 'T': w['T']}
    app = App.create(nombre); sc = app.scene.create(); app.asset.add.tri('ropa', Y, M['TV']); o = sc.add('ropa'); u, k = np.unique(M['W'], return_index=True); n = hilos(np.c_[k[M['W']], np.arange(len(M['W']))], app, o); viste(o, G, M, T_)
    fijos = quieto(app, sc, C, prev, junto_a=y); X = np.stack([np.bincount(M['W'], Y[:, k]) for k in range(3)], 1) / np.bincount(M['W'])[:, None]; agarra(o, G, C, M, X, Y, 0)
    f = monta(sc, {'ropa': Y, 'cuerpo': C.X, **{n: p['X'] for n, p in prev.items()}}, {'cuerpo', *prev})
    if f is None:
        for q in fijos: q.param.set('allow-existing-intersection', 1.)
        f = sc.build()
    print(f'{G.n}: {len(Y)} points, {n} stitches, built in {time.time() - t0:.0f} s', flush=True); s = app.session.create(f); s.param.set('fps', 20).set('frames', max(1, int(cae * 20))).set('dt', .01); s = s.build(); t1 = time.time(); s.start(blocking=True); Y, fr = s.get.vertex(); print(f'{G.n}: frame {fr}, finished {s.finished()}, {time.time() - t1:.0f} s of solver', flush=True); return M, Y[np.asarray(f._map_by_name['ropa'], int)]


def viste(o, G, M, T_, rigor=1.):
    """rigor: how many times stiffer than its cloth, so that wide folds form first"""
    t = [T_[p.tela] if isinstance(p.tela, str) else p.tela for p in G.p.values()]; a = np.bincount(M['pz'], minlength=len(t)); med = lambda f: float(sum(f(q) * w for q, w in zip(t, a)) / a.sum()); peso = med(lambda q: q['peso'])
    U = M['V'][M['TV']]; g = G.meta.get('goma'); U = U * g(G, {**M, 'U': U})[:, None, :] if g else U; o.set_uv(list(U.astype(np.float32))); o.set_rest_vert_anim([0.], [np.c_[M['V'], np.zeros(len(M['V']))]])   # set_uv only tells where the thread runs; without this line the cloth would keep the shape it starts with
    o.param.set('density', peso).set('young-mod', med(lambda q: (q['ku'] + q['kv']) / 2) / peso).set('poiss-rat', .2).set('bend', rigor * med(lambda q: sum(q['b']) / 2) / peso / 1.28e-5).set('friction', med(lambda q: q['mu'])).set('contact-gap', .001).set('bending-damping', .02).set('deformation-damping', .002)


def ligera(p, h=.013):
    """a layer already worn, light: the solver builds all that stands still anew at every step, so its triangles cost more than the cloth's. Each piece is cut again with points h apart, taken from those it has; seams keep the same points on both sides"""
    from patron import tri, poisson
    V, W, X = p['V'], p['W'], p['X']; k = np.r_[0, np.cumsum(p['bn'])]; bor = {}; T = []; toma = set(); deja = set()
    for i, n in enumerate(p['bordes']): bor.setdefault(str(n).split('.')[0], []).append(p['bi'][k[i]:k[i + 1]])
    for n, (o, m) in zip(p['piezas'], p['of']):
        lazo = []
        for L in bor[str(n)]:
            s = 0; w = W[L]
            for j in range(len(L) - 1):   # along the edge: a point is kept if the other side kept it, or once the way since the last one is long enough
                s += np.linalg.norm(V[L[j]] - V[L[j - 1]]) if j else 0
                if j == 0 or w[j] in toma or (w[j] not in deja and s > .75 * h): lazo.append(L[j]); toma.add(w[j]); s = 0
                else: deja.add(w[j])
            toma.add(w[-1])
        lazo = np.array(lazo); den = np.setdiff1d(np.arange(o, o + m), np.concatenate(bor[str(n)])); P = V[den]; g = poisson(P / h, lambda q: np.ones(len(q)), len(P)) * h if len(P) else P; j = cKDTree(P).query(g)[1] if len(P) else []
        q = np.r_[lazo, den[j]] if len(P) else lazo; D = cKDTree(V[lazo]).query(V[q])[0]; q = q[np.r_[np.ones(len(lazo), bool), D[len(lazo):] > .5 * h]]; t = tri(V[q] / h, V[lazo] / h); T.append(W[q[t]])
    T = np.vstack(T); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return dict(X=X, T=T)


def asoma_(C):
    """the body that a covered person still shows: neck and hands"""
    w = C.grupo('Neck', 'Hand', 'Finger'); return C.F[(w[C.F] > .5).all(1) & (C.X[C.F][:, :, 1] < C.J['Neck'][1] + .10).all(1)]


def quieto(app, sc, C, prev, cuerpo=True, sobre=0., junto_a=None):
    """what is worn below does not move. sobre: distance kept from it; junto_a: only what lies within 7 cm of these points"""
    K = None if junto_a is None else cKDTree(junto_a)
    o = []
    for n, x, F in ([('cuerpo', C.X, asoma_(C) if len(prev) else C.F)] if cuerpo else []) + [(n, p['X'], p['T']) for n, p in prev.items()]:
        F = llenas(F, x)
        if K is not None: F = F[K.query(np.asarray(x)[F].mean(1), distance_upper_bound=.07)[0] < .07]
        if not len(F): continue
        u, k = np.unique(F, return_inverse=True); app.asset.add.tri(n, np.asarray(x)[u], k.reshape(-1, 3)); q = sc.add(n); q.param.set('friction', .5).set('contact-gap', .001).set('contact-offset', sobre); q.pin(); o.append(q)
    return o


def agarra(o, G, C, M, X, Y, t):
    """what the pattern holds (the neck of a cape). X: places by the pattern, welded; Y: where the points are. In the first stage (t > 0) each goes round the neck to its place, wide first and then close, so that nothing passes through it"""
    for f in G.meta.get('sujeto', []):
        i, P, k = f(G, {**M, 'X': X, 'U': M['V'][M['TV']]}, X, C); d = np.full(len(X), -1); d[np.asarray(i)] = np.arange(len(i)); v = np.flatnonzero(d[M['W']] >= 0); q = np.asarray(P)[d[M['W'][v]]]; a = o.pin([int(z) for z in v]); a.pull(30.)
        if not t: a.move_to(q, 0., .05); continue
        c = C.J['Neck'] * [1, 0, 1]; pol = lambda x: (np.hypot(x[:, 0] - c[0], x[:, 2] - c[2]), np.arctan2(x[:, 0] - c[0], -(x[:, 2] - c[2])), x[:, 1]); r0, a0, y0 = pol(Y[v]); r1, a1, y1 = pol(q)   # angle 0 at the back
        for s0, s1 in zip(np.linspace(0, 1, 13)[:-1], np.linspace(0, 1, 13)[1:]):
            e = lambda x0, x1: np.clip((s1 - x0) / (x1 - x0), 0, 1); r = np.interp(s1, [0, .4, .75, 1], [1, 0, 0, 0]) * r0 + np.interp(s1, [0, .4, .75, 1], [0, 1, 1, 0]) * .24 + np.interp(s1, [0, .4, .75, 1], [0, 0, 0, 1]) * r1; g = a0 + ((a1 - a0 + np.pi) % (2 * np.pi) - np.pi) * e(.1, .75); h = y0 + (y1 + .05 - y0) * e(0, .4) - .05 * e(.75, 1)
            a.move_to(np.c_[c[0] + r * np.sin(g), h, c[2] - r * np.cos(g)], s0 * t, s1 * t)


def dice(e, objetos):
    """which things cross at the start: {(name, name): places}. objetos: {name: points}"""
    n = np.concatenate([[k] * len(x) for k, x in objetos.items()]); K = cKDTree(np.vstack(list(objetos.values()))); c = {}
    for v in getattr(e, 'violations', None) or []:
        for t in v.get('tris', v.get('pairs', [])):
            q = [np.asarray(t[i], float).reshape(-1, 3) for i in (list(t)[:2] if isinstance(t, dict) else (0, 1))]; c.setdefault(tuple(sorted(str(n[K.query(x[0])[1]]) for x in q)), []).append(q[0].mean(0))
    return c


def monta(sc, objetos, fijos):
    """builds the scene. Folds of the body that cross each other from the start (fingers, armpits, mouth) are let be; cloth that starts across anything is not"""
    try: return sc.build()
    except Exception as e:
        c = dice(e, objetos); print(str(e)[:200])
        for k, q in c.items(): print('  ', ' x '.join(k), len(q), 'about', np.mean(q, 0).round(3))
        if not c or any(k not in fijos for q in c for k in q): raise SystemExit(3)
    return None


def corre(C, G, prev, h=.007, cae=1.6, cierra=.5, nombre='sastre', junto=1.):
    from frontend import App
    T_ = telas(); t0 = time.time(); M = G.malla(h); V, TV = M['V'], M['TV']; pon = mesa(G, C, max([.25] + [float(np.abs(p['X'][:, 2]).max()) + .04 for p in prev.values()])); X = np.zeros((len(V), 3)); fl = delgado(C)
    for n, (o, m) in M['of'].items(): X[o:o + m] = pon[n](V[o:o + m])
    app = App.create(nombre); sc = app.scene.create()
    if not prev: app.asset.add.tri('cuerpo', fl, llenas(C.F, fl, C.X))
    app.asset.add.tri('ropa', X, TV); o = sc.add('ropa'); esq = hilos(np.vstack([np.c_[a, b] for a, b in M['costuras']]), app, o); viste(o, G, M, T_, float(os.environ.get('RIGOR', G.meta.get('rigor', 12.)))); o.param.set('stitch-stiffness', junto).set('friction', .03)   # while it is sewn everything slides: with friction a seam stays caught on the hip
    if prev: fijos = quieto(app, sc, C, prev, sobre=.0035); fl = C.X
    else: b = sc.add('cuerpo'); b.param.set('friction', .4).set('contact-gap', .001); b.pin().move_to(C.X, cierra, cierra + .4); fijos = [b]
    agarra(o, G, C, M, M['X'], X, cierra)
    f = monta(sc, {**{n: X[o:o + m] for n, (o, m) in M['of'].items()}, 'cuerpo': fl, **{n: p['X'] for n, p in prev.items()}}, {'cuerpo', *prev})
    if f is None:
        for q in fijos: q.param.set('allow-existing-intersection', 1.)
        f = sc.build()
    print(f'{G.n}: {len(V)} points, {esq} stitches, built in {time.time() - t0:.0f} s', flush=True); s = app.session.create(f); fps = 30; s.param.set('fps', fps).set('frames', int((cierra + .4 + cae) * fps)).set('dt', .004 if prev else .002).set('inactive-momentum', True); s.param.dyn('inactive-momentum').time(cierra).hold().change(False); s.param.dyn('dt').time(cierra).hold().change(.01); s = s.build(); t1 = time.time(); s.start(blocking=True)
    Y, fr = s.get.vertex(); Y = {n: Y[np.asarray(k, int)] for n, k in f._map_by_name.items()}   # the solver keeps the points in an order of its own
    print(f'{G.n}: frame {fr}, finished {s.finished()}, {time.time() - t1:.0f} s of solver', flush=True); return M, Y, s, X


def guarda(d, n, G, M, x, **k):
    N = list(M['I']); np.savez(f'{d}/{n}.npz', X=x, T=M['T'], V=M['V'], TV=M['TV'], W=M['W'], pz=M['pz'], piezas=np.array(list(G.p)), of=np.array(list(M['of'].values())), color=np.array(G.meta.get('color', (.5, .5, .5))), tela=np.array([str(p.tela) for p in G.p.values()]), bordes=np.array(['.'.join(q) for q in N]), bi=np.concatenate([M['I'][q] for q in N]), bn=np.array([len(M['I'][q]) for q in N]), **k); print('saved', n)


if __name__ == '__main__':
    cuerpo, que, d = sys.argv[1:4]; h = float(sys.argv[4]) / 1000 if len(sys.argv) > 4 else .014; cae = float(sys.argv[5]) if len(sys.argv) > 5 else .8; fino = len(sys.argv) > 6; C = Cuerpo(cuerpo, 'reposo'); mod, fn = que.split('.'); G = getattr(importlib.import_module(mod), fn)(C); c = G.meta.get('capas', []); todo = {n: dict(np.load(f'{d}/{n}.npz', allow_pickle=False)) for n in c}; C.debajo = np.vstack([C.X[:0]] + [p['X'] for p in todo.values()]); C.puesto = todo; prev = {n: ligera(p) if not fino and len(p['T']) > 30000 else p for n, p in todo.items()}; print('still:', {n: len(p['T']) for n, p in prev.items()}, 'triangles')
    if not fino:   # first stage: from the table to the body
        M, Y, s, X0 = corre(C, G, prev, h, cae); W = M['W']; w = np.bincount(W); y = Y['ropa']; x = np.stack([np.bincount(W, y[:, k]) for k in range(3)], 1) / w[:, None]; print('seams open by', np.percentile(np.linalg.norm(y - x[W], axis=1), [50, 99, 100]).round(4), 'm'); guarda(d, G.n + '_0', G, M, x, Y=y)
    else:   # second stage, in its own process: half the distance between points
        z = np.load(f'{d}/{G.n}_0.npz'); k = np.r_[0, np.cumsum(z['bn'])]; M = dict(V=z['V'], TV=z['TV'], W=z['W'], T=z['T'], pz=z['pz'], of={str(n): tuple(o) for n, o in zip(z['piezas'], z['of'])}, I={tuple(str(n).split('.')): z['bi'][k[i]:k[i + 1]] for i, n in enumerate(z['bordes'])}); M, y = acaba(C, G, prev, M, z['Y'].astype(float), cae); x = np.stack([np.bincount(M['W'], y[:, k]) for k in range(3)], 1) / np.bincount(M['W'])[:, None]; print('seams open by', np.percentile(np.linalg.norm(y - x[M['W']], axis=1), [50, 99, 100]).round(4), 'm'); guarda(d, G.n, G, M, x, Y=y)
