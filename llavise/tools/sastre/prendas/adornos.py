"""Small parts that are not cloth: buttons, brooch, fringe. They are made for each level of the light mesh and hang from a place of the pattern, so they move with the cloth.
G.meta['adornos'] = f(G, F, i) gives a list of parts dict(X, N, T, V, p, zona): places, normals, triangles, for each point the place on the pattern of piece p, and which fabric of `telas`. i: level (0 near, 1, 2 far)"""
import numpy as np


def base(F, k, v):
    """where the places v of piece k are on the drape, with its axes: right along the weft, up along the thread, out"""
    X, N, u, w = F(k, np.atleast_2d(np.asarray(v, float)), F.X, F.N, F.Tu, F.Tv); un = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); N = un(N); w = un(w - N * (w * N).sum(1)[:, None]); u = np.cross(w, N); return X, N, u, w


def boton(F, i, k, v, r=.0065, alto=.003, zona=0, lados=(10, 6, 0), ovalo=1., d=.0008, plano=False):
    """a domed button (or a brooch: ovalo = height over width; plano: flat with a sunk middle) at the place v of piece k"""
    n = lados[i]
    if not n: return []
    X, N, u, w = [q[0] for q in base(F, k, v)]; a = np.arange(n) / n * 2 * np.pi; c, s = np.cos(a)[:, None], np.sin(a)[:, None] * ovalo; R = c * u + s * w; an = [(1., 0., .0), (.92, .72, .75), (.0, 1., 1.)] if i == 0 else [(1., .0, .3), (0, 1., 1.)]; an = [(1., 0., .05), (.88, 1., .90), (0, .70, 1.)] if plano and i == 0 else an; P, M, Q = [], [], []
    for q, h, z in an[:-1]: P.append(X + R * r * q + N * (d + alto * h)); Q.append(np.c_[c, s] * r * q); M.append(R * (1 - z ** 2) ** .5 + N * z)
    P.append((X + N * (d + alto * an[-1][1]))[None]); M.append(N[None]); Q.append(np.zeros((1, 2))); m = len(an) - 1; j = np.arange(n); g = (j + 1) % n; T = [np.vstack([np.c_[j, g, g + n], np.c_[j, g + n, j + n]]) + n * q for q in range(m - 1)] + [np.c_[j + n * (m - 1), g + n * (m - 1), np.full(n, n * m)]]; P, M = np.vstack(P), np.vstack(M); return [dict(X=P, N=M / np.linalg.norm(M, axis=1, keepdims=True), T=np.vstack(T), V=np.repeat(np.atleast_2d(v), len(P), 0), uv1=np.vstack(Q) + v, p=k, zona=zona)]


def fleco(G, F, i, k, bordes, largo_=.08, paso=(.0066, .014, .034), ancho=(.0050, .0095, .024), zona=0, cae=.75, semilla=3):
    """fringe along the edges of piece k: each strand leaves the edge the way the cloth goes and is pulled down by its weight"""
    from patron import largo, reparte
    if paso[i] is None: return []
    o = []; rng = np.random.default_rng(semilla)
    for e in bordes:
        q = G.p[k].borde(e); n = max(2, int(largo(q) / paso[i])); f = np.asarray(reparte(q, n * 2))[:2 * n + 1]; m = f[1::2]; t = f[2::2] - f[:-1:2]; t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.sign(G.p[k].area); X, N, u, w = base(F, k, m - np.c_[t[:, 1], -t[:, 0]] * s * .002); T = u * t[:, :1] + w * t[:, 1:]; D = u * t[:, 1:] * s - w * t[:, :1] * s; ab = np.array([0, -1., 0]); r = rng.normal(size=(n, 3)); L = largo_ * (1 + .10 * r[:, :1] * (i == 0)); a = ancho[i] / 2
        d1 = D * (1 - cae * .5) + ab * cae * .5 + T * .06 * r[:, 1:2] * (i == 0); d2 = D * (1 - cae) + ab * cae + T * .09 * r[:, 2:3] * (i == 0); un = lambda z: z / np.linalg.norm(z, axis=1, keepdims=True); p0 = X - N * .0004; p1 = p0 + un(d1) * L * .4; p2 = p1 + un(d2) * L * .6; giro = T * np.cos(r[:, :1] * .7 * (i == 0)) + N * np.sin(r[:, :1] * .7 * (i == 0))
        P = np.stack([p0 - T * a, p0 + T * a, p1 - giro * a, p1 + giro * a, p2 - giro * a * .55, p2 + giro * a * .55], 1).reshape(-1, 3); b = np.arange(n)[:, None] * 6; tr = (b[:, None] + np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]])[None]).reshape(-1, 3); g = np.cross(P[tr[:, 1]] - P[tr[:, 0]], P[tr[:, 2]] - P[tr[:, 0]]); tr = tr if (g * np.repeat(N, 4, 0)).sum() > 0 else tr[:, ::-1]
        if i: P = P.reshape(-1, 6, 3)[:, [0, 1, 4, 5]].reshape(-1, 3); tr = (np.arange(n)[:, None, None] * 4 + np.array([[0, 1, 3], [0, 3, 2]])[None]).reshape(-1, 3); g = np.cross(P[tr[:, 1]] - P[tr[:, 0]], P[tr[:, 2]] - P[tr[:, 0]]); tr = tr if (g * np.repeat(N, 2, 0)).sum() > 0 else tr[:, ::-1]   # further off, one piece each
        q = len(P) // n; g = np.array([[-1, 0], [1, 0], [-1, -.4], [1, -.4], [-.55, -1], [.55, -1]])[None if q == 6 else [0, 1, 4, 5]].reshape(-1, 2); M = (np.repeat(m[:, None], q, 1) + g[None] * np.stack([np.full(n, a), L[:, 0]], 1)[:, None]).reshape(-1, 2); o.append(dict(X=P, N=np.repeat(N, q, 0), T=tr, V=np.repeat(m, q, 0), uv1=M, p=k, zona=zona))
    return o


def une(P, tr, N0, V, p, zona, M=None):
    """a grid of points and its normals, as a part"""
    from cuerpo import normales
    N = normales(P, tr); return dict(X=P, N=N if (N * N0).sum() > 0 else -N, T=tr if (N * N0).sum() > 0 else tr[:, ::-1], V=V, uv1=V if M is None else M, p=p, zona=zona)


def nudo(F, i, k, junto, cuelga, ancho=.056, alto=.040, fondo=.034, cola=(.235, .205), zona=0):
    """a tied knot where the places `junto` of piece k meet, and its two ends hanging. cuelga: places of the cloth, from the knot down, that the ends move with"""
    X, N, u, w = base(F, k, junto); c = X.mean(0); n = N.mean(0) * [1, 0, 1]; n /= np.linalg.norm(n); U = np.cross([0, 1., 0], n); Y = np.array([0, 1., 0]); c = c + n * fondo * .30; m, q = [(16, 9), (9, 5), (6, 4)][i]; t = np.arange(m) / m * 2 * np.pi; f = np.linspace(-1, 1, q) * np.pi / 2 * .995
    tt, ff = np.meshgrid(t, f, indexing='ij'); s = 1 + .13 * np.sin(2 * tt + 3.2 * ff) * np.cos(ff) - .10 * np.exp(-((ff - .5 * np.sin(tt)) / .22) ** 2); P = c + (s * np.cos(ff) * np.cos(tt))[..., None] * U * ancho / 2 + (s * np.cos(ff) * np.sin(tt))[..., None] * n * fondo / 2 + (s * np.sin(ff))[..., None] * Y * alto / 2; a = np.arange(m)[:, None] * q + np.arange(q - 1); b = (np.arange(m)[:, None] + 1) % m * q + np.arange(q - 1); a, b = a.ravel(), b.ravel(); tr = np.vstack([np.c_[a, b, b + 1], np.c_[a, b + 1, a + 1]]); o = [une(P.reshape(-1, 3), tr, (P - c).reshape(-1, 3), np.repeat(np.atleast_2d(junto[1]), m * q, 0), k, zona, np.stack([np.abs((np.arange(m) + m / 2) % m - m / 2)[:, None] * np.ones(q) * np.pi * ancho / m, np.ones(m)[:, None] * f * alto / 2], -1).reshape(-1, 2))]
    T = F.X[(np.abs(F.X[:, 0] - c[0]) < .16) & (F.X @ n > c @ n - .12)]; cu = np.asarray(cuelga, float)
    for j, (lado, L) in enumerate(zip((1, -1), cola)):   # each end: a folded strip that narrows to a tip, lying on what is under it
        r, h = [(9, 5), (5, 3), (3, 2)][i]; v = np.linspace(0, 1, r); ce = c + U * lado * (.010 + .030 * v[:, None]) - Y * (alto * .25 + L * v[:, None]) + n * (.004 + .012 * np.sin(v * np.pi * .8)[:, None]); W = np.interp(v, [0, .12, .45, 1], [.020, .034, .046, .010]); x = np.linspace(-.5, .5, h); P = np.zeros((r, h, 3))
        for y in range(r):
            for g in range(h): P[y, g] = ce[y] + U * W[y] * x[g] + n * (.0075 * np.cos(x[g] * 2 * np.pi * 1.15 + j) * (1 - .6 * v[y]) if h > 2 else 0)
        e = np.arange(r - 1)[:, None] * h + np.arange(h - 1); e = e.ravel(); tr = np.vstack([np.c_[e, e + 1, e + h + 1], np.c_[e, e + h + 1, e + h]]); o.append(une(P.reshape(-1, 3), tr, np.broadcast_to(n, (r * h, 3)), np.repeat(np.c_[np.interp(v, np.linspace(0, 1, len(cu)), cu[:, 0]), np.interp(v, np.linspace(0, 1, len(cu)), cu[:, 1])] * [lado, 1], h, 0), k, zona, np.stack([W[:, None] * x * 1.2, -np.repeat(v[:, None] * L, h, 1)], -1).reshape(-1, 2)))
        if i < 2:   # and the fringe of its tip
            m_ = (9, 4)[i]; g = np.linspace(.55, 1, m_); ro = np.array([np.interp(g, v, ce[:, z]) for z in range(3)]).T + U * lado * (np.interp(g, v, W) * .5)[:, None]; d = U * lado * .35 - Y; d /= np.linalg.norm(d); an = (.0028, .007)[i]; l = .075; P = np.stack([ro - U * an, ro + U * an, ro + d * l - U * an * .6, ro + d * l + U * an * .6], 1).reshape(-1, 3); e = np.arange(m_) * 4; tr = np.vstack([np.c_[e, e + 1, e + 3], np.c_[e, e + 3, e + 2]]); o.append(une(P, tr, np.broadcast_to(n, P.shape), np.repeat(np.atleast_2d(cu[-1]) * [lado, 1], len(P), 0), k, zona, np.stack([np.tile([-an, an, -an, an], m_), -np.repeat(g * L, 4) - np.tile([0, 0, l, l], m_)], 1)))
    return o


def correa(F, i, piezas, guia, sube=.0035, ancho=.026, grueso=.0032, zona=0, hebilla=None, zh=0, tramos=(34, 15, 8), nombre=lambda k: k):
    """a strap pulled tight over the cloth of `piezas` (names in the drape), along a rough line of points in space whose two ends stay where they are. hebilla: share of its length where the buckle sits.
    nombre: from the piece of the drape to the piece of the light mesh that carries it"""
    from cuerpo import cerca; t = np.concatenate([F.de[k] for k in piezas]); pt = np.concatenate([np.full(len(F.de[k]), j) for j, k in enumerate(piezas)]); S = F.X + F.N * sube; T = F.T[t]
    L = lambda P: np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; igual = lambda P, n: np.stack([np.interp(np.linspace(0, 1, n), L(P) / L(P)[-1], P[:, k]) for k in range(3)], 1); P = igual(np.asarray(guia, float), 90); aire = .0015
    for r in range(160):
        P[1:-1] += .5 * ((P[:-2] + P[2:]) / 2 - P[1:-1]); h, w, _ = cerca(P, S, T); c = (S[T[h]] * w[..., None]).sum(1); n = (F.N[T[h]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); d = ((P - c) * n).sum(1); m = (d < aire) & (np.arange(90) > 0) & (np.arange(90) < 89); P[m] += n[m] * (aire - d[m])[:, None]
        if r % 20 == 19: P = igual(P, 90)
    P = igual(P, tramos[i] + 1); l = L(P); h, w, _ = cerca(P, S, T); n = (F.N[T[h]] * w[..., None]).sum(1); t3 = np.gradient(P, axis=0); t3 /= np.linalg.norm(t3, axis=1, keepdims=True)
    for _ in range(3): n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
    n -= t3 * (n * t3).sum(1)[:, None]; n /= np.linalg.norm(n, axis=1, keepdims=True); b = np.cross(t3, n); V = (F.V[F.TV[t[h]]] * w[..., None]).sum(1); p = np.array([nombre(piezas[j]) for j in pt[h]], object); a = ancho / 2; un = lambda q: q / np.linalg.norm(q, axis=1, keepdims=True); s = len(P); e = np.arange(s - 1)
    cap = [(-a, grueso, un(n - .5 * b), -a), (a, grueso, un(n + .5 * b), a)] + ([(-a, -.001, un(-b + .1 * n), -a - grueso), (a, -.001, un(b + .1 * n), a + grueso)] if i == 0 else []); X = np.vstack([P + b * x + n * z for x, z, _, _ in cap]); N = np.vstack([q for _, _, q, _ in cap]); U = np.vstack([np.c_[np.full(s, u), -l] for _, _, _, u in cap])
    cara = lambda A, B: np.vstack([np.c_[e + A * s, e + B * s, e + B * s + 1], np.c_[e + A * s, e + B * s + 1, e + A * s + 1]]); tr = np.vstack([cara(0, 1)] + ([cara(2, 0), cara(1, 3)] if i == 0 else [])); g = np.cross(X[tr[:, 1]] - X[tr[:, 0]], X[tr[:, 2]] - X[tr[:, 0]]); m = (g * N[tr].sum(1)).sum(1) < 0; tr[m] = tr[m][:, ::-1]; o = [dict(X=X, N=N, T=tr, V=np.tile(V, (len(cap), 1)), uv1=U, p=np.tile(p, len(cap)), zona=zona)]
    if hebilla is not None and i < 2:   # its buckle: a flat frame
        j = np.abs(l / l[-1] - hebilla).argmin(); q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)], float); A = q * [a + .0065, .0150]; B = q * [a - .0005, .0085]; al = grueso + .0022; f = lambda Q, z: P[j] + b[j] * Q[:, :1] + t3[j] * Q[:, 1:] + n[j] * z; k = np.arange(4); g = (k + 1) % 4; d3 = un(b[j] * A[:, :1] + t3[j] * A[:, 1:]); X = np.vstack([f(A, al), f(B, al), f(A, al), f(A, 0)]); N = np.vstack([un(n[j] + .35 * d3), un(n[j] - .35 * d3), d3, d3]); tr = np.vstack([np.c_[k, g, g + 4], np.c_[k, g + 4, k + 4], np.c_[k + 8, g + 8, g + 12], np.c_[k + 8, g + 12, k + 12]])
        c = np.cross(X[tr[:, 1]] - X[tr[:, 0]], X[tr[:, 2]] - X[tr[:, 0]]); m = (c * N[tr].sum(1)).sum(1) < 0; tr[m] = tr[m][:, ::-1]; o.append(dict(X=X, N=N, T=tr, V=np.repeat(V[j:j + 1], 16, 0), uv1=np.tile(A, (4, 1)), p=np.array([p[j]] * 16, object), zona=zh))
    return o


def malla_de(P, cierra=False):
    """triangles of a grid of points (rows, columns)"""
    r, h = P.shape[:2]; e = (np.arange(r - 1)[:, None] * h + np.arange(h - 1)).ravel(); return np.vstack([np.c_[e, e + 1, e + h + 1], np.c_[e, e + h + 1, e + h]])


def lazo(F, i, k, c, cuelga, ala=.088, ancho=.052, cola=(.135, .165), zona=0, cae=.35, hilo=False, gordo=0.):
    """a soft bow: two loops, two ends and the knot. c: place of piece k where it is tied; cuelga: places down the cloth that the ends lie on; hilo: upright along the thread of the cloth (on a sleeve), not in space; gordo: 0 to 1, how full and round the loops are"""
    X, N, _, wk = [q[0] for q in base(F, k, c)]; n = N if hilo else N * [1, .3, 1]; n = n / np.linalg.norm(n); Y = wk if hilo else np.array([0, 1., 0]); U = np.cross(Y, n); U /= np.linalg.norm(U); c0 = X + n * .012; o = []; un = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
    ns, nw = [(13, 6), (8, 3), (5, 2)][i]; s = np.linspace(0, 1, ns); w = np.linspace(-.5, .5, nw); S, W = np.meshgrid(s, w, indexing='ij')
    for lado in (1, -1):
        a = np.sin(np.pi * S) ** .75; an = .017 + (ancho - .017) * np.sin(np.pi * S) ** .6; an = an * (1 - .12 * gordo * np.sin(np.pi * S) ** 6); out = ala * a * (1 + .10 * (1 - gordo) * W * lado) * (1 - .55 * gordo * W ** 2 * 4 * .35); prof = (1 + .75 * gordo) * .017 * np.cos(np.pi * S) * np.abs(np.cos(np.pi * S)) ** -.35 * (.45 + .75 * np.sin(np.pi * S)); arruga = .0030 * np.cos(W * 2 * np.pi * 2.1 + lado) * (1 - a) ** .6 * np.sign(.5 - S + 1e-9); d = un(U * lado - Y * (cae + .06 * lado)); e = un(np.cross(n, d) * lado); e = e * np.sign(e @ Y)
        P = c0 + d * (out + .004)[..., None] + e * (W * an)[..., None] + n * (prof + arruga)[..., None]; q = une(P.reshape(-1, 3), malla_de(P), un(n * np.clip((.5 - S) * 6, -1, 1).reshape(-1, 1) + d * (np.sin(np.pi * S) ** 4).reshape(-1, 1)), np.repeat(np.atleast_2d(c), P.size // 3, 0), k, zona, np.stack([W * .06 + .1 * lado, S * 2 * ala], -1).reshape(-1, 2)); o.append(q)
    cu = np.asarray(cuelga, float); B, Nb, _, _ = base(F, k, cu); lb = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; nr = [(9, 5), (5, 3), (3, 2)][i]
    for lado, L in zip((1, -1), cola):
        v, x = np.linspace(0, 1, nr[0]), np.linspace(-.5, .5, nr[1]); V, Xx = np.meshgrid(v, x, indexing='ij'); l = V * L + Xx * .45 * ancho * lado * np.clip(V * 3 - 2, 0, 1); ce = lambda f, q: np.stack([np.interp(q, lb, f[:, z]) for z in range(3)], -1); an = np.interp(v, [0, .2, 1], [.016, .032, ancho * 1.05])[:, None]; pl = .0048 * np.cos(Xx * 2 * np.pi * 1.25 + .8 * lado) * (1 - .45 * V)
        P = ce(B, l) + ce(Nb, l) * (.0085 + pl + .008 * np.exp(-V / .12))[..., None] + U * (lado * (.007 + .026 * V) + Xx * an)[..., None]; VV = np.stack([np.interp(l, lb, cu[:, z]) for z in (0, 1)], -1).reshape(-1, 2); o.append(une(P.reshape(-1, 3), malla_de(P), np.broadcast_to(n, (P.size // 3, 3)), VV, k, zona, np.stack([Xx * an + .3 * lado, -V * L], -1).reshape(-1, 2)))
    m, q = [(10, 6), (7, 4), (5, 3)][i]; t, f = np.meshgrid(np.arange(m + 1) / m * 2 * np.pi, np.linspace(-1, 1, q) * np.pi / 2 * .98, indexing='ij'); R = 1 + .10 * np.sin(3 * t + 2 * f); P = c0 + n * .004 + U * (R * np.cos(f) * np.cos(t) * .0125)[..., None] + n * (R * np.cos(f) * np.sin(t) * .0135)[..., None] + Y * (np.sin(f) * .0165)[..., None]; o.append(une(P.reshape(-1, 3), malla_de(P), (P - c0 - n * .004).reshape(-1, 3), np.repeat(np.atleast_2d(c), P.size // 3, 0), k, zona, np.stack([t * .012, f * .016], -1).reshape(-1, 2)))
    return o


# ---- things in space, not on the pattern: each point then looks for the place of the cloth that carries it ----

un_ = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)


def lugar(F, X, piezas=None):
    """the nearest place of the drape to each point: piece and place on its pattern"""
    from cuerpo import cerca
    t = np.arange(len(F.T)) if piezas is None else np.concatenate([F.de[k] for k in piezas]); h, w, _ = cerca(np.asarray(X, float), F.X, F.T[t]); h = t[h]; return np.array([F.nom[j] for j in F.pz[h]], object), (F.V[F.TV[h]] * np.clip(w, 0, 1)[..., None]).sum(1)


def pon(F, X, N, T, zona, uv=None, junto=None, piezas=None, **k):
    """a part made of points in space. junto: points that say where each one hangs from (its own if None)"""
    p, V = lugar(F, X if junto is None else junto, piezas); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = T.copy(); m = (g * N[T].sum(1)).sum(1) < 0; T[m] = T[m][:, ::-1]; return dict(X=X, N=un_(N), T=T, V=V, p=p, uv1=X[:, :2] if uv is None else uv, zona=zona, fuera=0, **k)


def junta_partes(L):
    b = np.cumsum([0] + [len(q[0]) for q in L]); return np.vstack([q[0] for q in L]), np.vstack([q[1] for q in L]), np.vstack([q[2] + o for q, o in zip(L, b)])


def cuelga(P, S, T, N, n, largo_, fijo=(0, -1), pasos_=260, g=.0011, roce=.35, aire=.0):
    """a chain of n points of that whole length laid along P over the surface S, T, N: it falls, and rests where it touches"""
    from cuerpo import cerca
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = np.stack([np.interp(np.linspace(0, l[-1], n), l, np.asarray(P)[:, k]) for k in range(3)], 1); fijo = [f % n for f in fijo]; h, w, _ = cerca(P[fijo], S, T); P[fijo] = (S[T[h]] * w[..., None]).sum(1); A = P[fijo].copy(); d0 = largo_ / (n - 1); Q = P.copy()
    for r in range(pasos_):
        v = (P - Q) * .92; Q = P.copy(); P = P + v + [0, -g, 0]
        for z in range(12):
            for o in (0, 1): a, b = P[o:-1:2], P[o + 1::2]; m = min(len(a), len(b)); a, b = a[:m], b[:m]; e = b - a; L = np.linalg.norm(e, axis=1, keepdims=True); c = e / L * (L - d0) * .5; P[o:o + 2 * m:2] += c; P[o + 1:o + 1 + 2 * m:2] -= c
            P[fijo] = A
        h, w, _ = cerca(P, S, T); c = (S[T[h]] * w[..., None]).sum(1); u = un_((N[T[h]] * w[..., None]).sum(1)); s = ((P - c) * u).sum(1); m = s < aire; P[m] += u[m] * (aire - s[m])[:, None]; Q[m] += (P[m] - Q[m]) * (1 - roce)
        P[fijo] = A
    h, w, _ = cerca(P, S, T); return P, un_((N[T[h]] * w[..., None]).sum(1))


def eslabones(P, N, i, r=.0026, largo_=.031, ancho=.018):
    """links of iron wire along the points P (one between each two), turned a quarter from one to the next; far off, a cord as thick as the chain"""
    if i:
        q = (3, 3)[i - 1]; k = np.unique(np.linspace(0, len(P) - 1, (30, 14)[i - 1]).round().astype(int)); P, N = P[k], N[k]; t = un_(np.gradient(P, axis=0)); n = un_(N - t * (N * t).sum(1, keepdims=True)); b = np.cross(t, n); a = np.arange(q) / q * 2 * np.pi + np.pi / 2; R = np.cos(a)[None, :, None] * b[:, None] + np.sin(a)[None, :, None] * n[:, None]; X = P[:, None] + R * ancho * (.34, .42)[i - 1]; m = len(P); e = (np.arange(m - 1)[:, None] * q + np.arange(q)).ravel(); f = (np.arange(m - 1)[:, None] * q + (np.arange(q) + 1) % q).ravel(); return X.reshape(-1, 3), R.reshape(-1, 3), np.vstack([np.c_[e, f, f + q], np.c_[e, f + q, e + q]])
    L = []; a = np.array([-65, 0, 65, 115, 180, 245]) * np.pi / 180; c = np.c_[np.cos(a) * (largo_ / 2 - r), np.sin(a) * (ancho / 2 - r)]; m = len(a); s = np.arange(3) * 2 * np.pi / 3
    for j in range(len(P) - 1):
        o = (P[j] + P[j + 1]) / 2; t = un_(P[j + 1] - P[j]); n = un_(N[j] + N[j + 1]); n = un_(n - t * (n @ t)); b = np.cross(t, n); g = (.35, 1.92)[j % 2]; u = b * np.cos(g) + n * np.sin(g); w = np.cross(t, u); C = o + n * .003 + c[:, :1] * t + c[:, 1:] * u; ra = un_(c[:, :1] * t * .55 + c[:, 1:] * u); R = np.cos(s)[None, :, None] * ra[:, None] + np.sin(s)[None, :, None] * w; e = (np.arange(m)[:, None] * 3 + np.arange(3)).ravel(); f = (np.arange(m)[:, None] * 3 + (np.arange(3) + 1) % 3).ravel(); e2 = (e + 3) % (3 * m); f2 = (f + 3) % (3 * m); L.append(((C[:, None] + R * r).reshape(-1, 3), R.reshape(-1, 3), np.vstack([np.c_[e, f, f2], np.c_[e, f2, e2]])))
    return junta_partes(L)


def candado(c, n, t, s, i):
    """a padlock hanging from c, facing n, with its shackle across t: body, shackle and keyhole, s: its height"""
    n = un_(n); y = np.array([0, 1., 0]); n = un_(n - y * (n @ y) * .7); t = un_(np.cross(y, n)); y = np.cross(n, t); a, h, g = s * .46, s * .5, s * .20; o = c - y * (s * .36 + h); L = []
    def caja(k):   # rounded at the corners, with a raised face
        q = np.array([(-1, -.80), (-.80, -1), (.80, -1), (1, -.80), (1, .72), (.72, 1), (-.72, 1), (-1, .72)], float) * [a, h] if i == 0 else np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)], float) * [a, h]; m = len(q); R = un_(q); F_ = []
        for z, e, inc in ((-g, 1., .0), (g * .7, 1., .0), (g * .7, 1., .7), (g, .84, .7), (g, .84, 4.)) if i == 0 else ((-g, 1., .0), (g, 1., .0), (g, 1., 4.)): F_.append((o + (q * e) @ np.array([t, y]) + n * z, un_(R @ np.array([t, y]) + n * inc)))
        X = np.vstack([f[0] for f in F_]); N = np.vstack([f[1] for f in F_]); j = np.arange(m); f = (j + 1) % m; T = [np.vstack([np.c_[j, f, f + m], np.c_[j, f + m, j + m]]) + m * r for r in ((0, 2) if i == 0 else (0,))]; k0 = m * (len(F_) - 1); T.append(np.c_[np.full(m - 2, k0), k0 + np.arange(1, m - 1), k0 + np.arange(2, m)]); return X, N, np.vstack(T)
    L.append(caja(0)); q, l = ((7, 4) if i == 0 else (4, 3)); f = np.linspace(0, np.pi, q); C = o + y * h + (np.cos(f) * a * .62)[:, None] * t + (np.sin(f) * s * .40)[:, None] * y; ra = np.cos(f)[:, None] * t + np.sin(f)[:, None] * y; b = np.arange(l) / l * 2 * np.pi; R = np.cos(b)[None, :, None] * ra[:, None] + np.sin(b)[None, :, None] * n; e = (np.arange(q - 1)[:, None] * l + np.arange(l)).ravel(); g_ = (np.arange(q - 1)[:, None] * l + (np.arange(l) + 1) % l).ravel(); arco = ((C[:, None] + R * s * .065).reshape(-1, 3), R.reshape(-1, 3), np.vstack([np.c_[e, g_, g_ + l], np.c_[e, g_ + l, e + l]]))
    ojo = None
    if i == 0: k = np.array([(-.10, -.45), (.10, -.45), (.06, .0), (.15, .12), (.10, .30), (-.10, .30), (-.15, .12), (-.06, .0)]) * [a * 1.2, h]; ojo = (o + k @ np.array([t, y]) + n * (g + .0006), np.tile(n, (8, 1)), np.array([[0, 1, 2], [0, 2, 7], [7, 2, 3], [7, 3, 6], [6, 3, 4], [6, 4, 5]]))
    return L[0], arco, ojo


def rizo(F, i, bordes, ancho=.016, sube=.010, onda=.0135, alto=.0052, dentro=.001, zona=0, cols=(4, 2, 0), eje=None):
    """a narrow ruffle standing on the edges (piece, edge) one after another: linen gathered in waves. eje: which way it goes (None: outwards and up from the neck)"""
    from patron import largo, reparte
    if not cols[i]: return []
    o = []
    for k, e, q in bordes:
        n = max(6, int(round(largo(q) / onda * (1 if i == 0 else .6)) * cols[i])); q = np.asarray(reparte(q, n)); X, N, u, w = base(F, k, q); t = un_(np.gradient(X, axis=0)); D = eje(X, N, t) if eje else un_(N * [1, .2, 1] * ancho + np.array([0, sube, 0])); L = (ancho ** 2 + sube ** 2) ** .5; b = np.cross(t, D); f = np.sin(np.arange(len(X)) * 2 * np.pi / cols[i] + .8) if cols[i] > 2 else (-1.) ** np.arange(len(X)); a = X - N * dentro; P = np.stack([a, a + D * L * .5 + b * (f * alto * .6)[:, None], a + D * L + b * (f * alto)[:, None]] if i == 0 else [a, a + D * L + b * (f * alto * .6)[:, None]]); tr = malla_de(P); g = np.stack([q + [0, L * z] for z in np.linspace(0, 1, len(P))]); o.append(une(P.reshape(-1, 3), tr, np.tile(b * np.sign((b * N).sum(1).mean() or 1), (len(P), 1)), np.tile(q, (len(P), 1)), k, zona, g.reshape(-1, 2)))
    return o


def bolsa(F, i, c, n, alto=.100, ancho=.078, zona=0, piezas=None):
    """a leather pouch drawn together under its mouth, hanging from c"""
    if i > 1: return []
    m, z = ((14, [(0, .30, 0), (.05, .52, .5), (.16, .30, .2), (.22, .33, -.5), (.42, .80, -.45), (.68, 1., .05), (.90, .72, .8), (1., .0, 1.)]), (8, [(0, .34, 0), (.18, .30, 0), (.60, 1., 0), (1., .0, 1.)]))[i]; n = un_(np.asarray(n) * [1, 0, 1]); t = np.cross([0, 1., 0], n); a = np.arange(m) * 2 * np.pi / m; X = []
    for y, r, _ in z: q = r * ancho / 2 * (1 + (.10 * np.sin(a * 5 + 1) * (1 - y) if i == 0 else 0)); X.append(c - np.array([0, alto * y, 0]) + (np.cos(a) * q)[:, None] * t + (np.sin(a) * q * .62)[:, None] * n)
    X = np.array(X); r, h = X.shape[:2]; e = (np.arange(r - 1)[:, None] * h + np.arange(h)).ravel(); f = (np.arange(r - 1)[:, None] * h + (np.arange(h) + 1) % h).ravel(); T = np.vstack([np.c_[e, f, f + h], np.c_[e, f + h, e + h]]); X = X.reshape(-1, 3); from cuerpo import normales; N = normales(X, T); R = X - (c - [0, alto * .6, 0]); N = N if (N * R).sum() > 0 else -N; return [pon(F, X, N, T, zona, np.c_[np.tile(a * ancho / 2, r), X[:, 1]], junto=np.tile(np.asarray(c), (len(X), 1)), piezas=piezas)]


def aro(F, i, c, y, piezas, alto=.011, aire=.003, hueco=.6, hacia=0., zona=0):
    """an open steel ring round what hangs about the point c (x, z) at the height y: a bicycle clip"""
    P = F.X[np.unique(F.T[np.concatenate([F.de[k] for k in piezas])])]; P = P[np.abs(P[:, 1] - y) < alto]; d = P[:, [0, 2]] - c; an, r = np.arctan2(d[:, 0], d[:, 1]), np.linalg.norm(d, axis=1); m = (22, 10, 5)[i]; a = np.linspace(hacia + hueco / 2, hacia + 2 * np.pi - hueco / 2, m); dif = np.abs((an[None] - a[:, None] + np.pi) % (2 * np.pi) - np.pi); R = np.array([r[q < .30].max() if (q < .30).any() else r.max() for q in dif]) + aire
    for _ in range(4): R[1:-1] = .5 * R[1:-1] + .25 * (R[2:] + R[:-2])
    f = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); C = np.array([c[0], y, c[1]]) + f * R[:, None]; up = np.array([0, alto / 2, 0]); filas = [(C - f * .004 - up, -np.array([0, 1., 0]) + f * .3), (C - up, f - up * 60), (C + up, f + up * 60), (C - f * .004 + up, np.array([0, 1., 0]) + f * .3)] if i == 0 else [(C - up, f), (C + up, f)]; X = np.vstack([q for q, _ in filas]); N = np.vstack([q for _, q in filas]); return [pon(F, X, N, malla_de(X.reshape(len(filas), m, 3)), zona, np.c_[np.tile(a * .05, len(filas)), X[:, 1]], junto=np.tile(C - f * aire, (len(filas), 1)), piezas=piezas)]
