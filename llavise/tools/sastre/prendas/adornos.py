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


def lazo(F, i, k, c, cuelga, ala=.088, ancho=.052, cola=(.135, .165), zona=0, cae=.35):
    """a soft bow: two loops, two ends and the knot. c: place of piece k where it is tied; cuelga: places down the cloth that the ends lie on"""
    X, N, _, _ = [q[0] for q in base(F, k, c)]; n = N * [1, .3, 1]; n /= np.linalg.norm(n); Y = np.array([0, 1., 0]); U = np.cross(Y, n); U /= np.linalg.norm(U); c0 = X + n * .012; o = []; un = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
    ns, nw = [(13, 6), (8, 3), (5, 2)][i]; s = np.linspace(0, 1, ns); w = np.linspace(-.5, .5, nw); S, W = np.meshgrid(s, w, indexing='ij')
    for lado in (1, -1):
        a = np.sin(np.pi * S) ** .75; an = .017 + (ancho - .017) * np.sin(np.pi * S) ** .6; out = ala * a * (1 + .10 * W * lado); prof = .017 * np.cos(np.pi * S) * np.abs(np.cos(np.pi * S)) ** -.35 * (.45 + .75 * np.sin(np.pi * S)); arruga = .0030 * np.cos(W * 2 * np.pi * 2.1 + lado) * (1 - a) ** .6 * np.sign(.5 - S + 1e-9); d = un(U * lado - Y * (cae + .06 * lado)); e = un(np.cross(n, d) * lado); e = e * np.sign(e @ Y)
        P = c0 + d * (out + .004)[..., None] + e * (W * an)[..., None] + n * (prof + arruga)[..., None]; q = une(P.reshape(-1, 3), malla_de(P), np.broadcast_to(n, (P.size // 3, 3)) * np.sign(.5 - S).reshape(-1, 1), np.repeat(np.atleast_2d(c), P.size // 3, 0), k, zona, np.stack([W * .06 + .1 * lado, S * 2 * ala], -1).reshape(-1, 2)); o.append(q)
    cu = np.asarray(cuelga, float); B, Nb, _, _ = base(F, k, cu); lb = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; nr = [(9, 5), (5, 3), (3, 2)][i]
    for lado, L in zip((1, -1), cola):
        v, x = np.linspace(0, 1, nr[0]), np.linspace(-.5, .5, nr[1]); V, Xx = np.meshgrid(v, x, indexing='ij'); l = V * L + Xx * .45 * ancho * lado * np.clip(V * 3 - 2, 0, 1); ce = lambda f, q: np.stack([np.interp(q, lb, f[:, z]) for z in range(3)], -1); an = np.interp(v, [0, .2, 1], [.016, .032, ancho * 1.05])[:, None]; pl = .0048 * np.cos(Xx * 2 * np.pi * 1.25 + .8 * lado) * (1 - .45 * V)
        P = ce(B, l) + ce(Nb, l) * (.0085 + pl + .008 * np.exp(-V / .12))[..., None] + U * (lado * (.007 + .026 * V) + Xx * an)[..., None]; VV = np.stack([np.interp(l, lb, cu[:, z]) for z in (0, 1)], -1).reshape(-1, 2); o.append(une(P.reshape(-1, 3), malla_de(P), np.broadcast_to(n, (P.size // 3, 3)), VV, k, zona, np.stack([Xx * an + .3 * lado, -V * L], -1).reshape(-1, 2)))
    m, q = [(10, 6), (7, 4), (5, 3)][i]; t, f = np.meshgrid(np.arange(m + 1) / m * 2 * np.pi, np.linspace(-1, 1, q) * np.pi / 2 * .98, indexing='ij'); R = 1 + .10 * np.sin(3 * t + 2 * f); P = c0 + n * .004 + U * (R * np.cos(f) * np.cos(t) * .0125)[..., None] + n * (R * np.cos(f) * np.sin(t) * .0135)[..., None] + Y * (np.sin(f) * .0165)[..., None]; o.append(une(P.reshape(-1, 3), malla_de(P), (P - c0 - n * .004).reshape(-1, 3), np.repeat(np.atleast_2d(c), P.size // 3, 0), k, zona, np.stack([t * .012, f * .016], -1).reshape(-1, 2)))
    return o
