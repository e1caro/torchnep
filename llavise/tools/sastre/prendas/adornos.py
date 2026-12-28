"""Small parts that are not cloth: buttons, brooch, fringe. They are made for each level of the light mesh and hang from a place of the pattern, so they move with the cloth.
G.meta['adornos'] = f(G, F, i) gives a list of parts dict(X, N, T, V, p, zona): places, normals, triangles, for each point the place on the pattern of piece p, and which fabric of `telas`. i: level (0 near, 1, 2 far)"""
import numpy as np


def base(F, k, v):
    """where the places v of piece k are on the drape, with its axes: right along the weft, up along the thread, out"""
    X, N, u, w = F(k, np.atleast_2d(np.asarray(v, float)), F.X, F.N, F.Tu, F.Tv); un = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); N = un(N); w = un(w - N * (w * N).sum(1)[:, None]); u = np.cross(w, N); return X, N, u, w


def boton(F, i, k, v, r=.0065, alto=.003, zona=0, lados=(10, 6, 0), ovalo=1., d=.0008):
    """a domed button (or a brooch: ovalo = height over width) at the place v of piece k"""
    n = lados[i]
    if not n: return []
    X, N, u, w = [q[0] for q in base(F, k, v)]; a = np.arange(n) / n * 2 * np.pi; c, s = np.cos(a)[:, None], np.sin(a)[:, None] * ovalo; R = c * u + s * w; an = [(1., 0., .0), (.92, .72, .75), (.0, 1., 1.)] if i == 0 else [(1., .0, .3), (0, 1., 1.)]; P, M = [], []
    for q, h, z in an[:-1]: P.append(X + R * r * q + N * (d + alto * h)); M.append(R * (1 - z ** 2) ** .5 + N * z)
    P.append((X + N * (d + alto))[None]); M.append(N[None]); m = len(an) - 1; j = np.arange(n); g = (j + 1) % n; T = [np.vstack([np.c_[j, g, g + n], np.c_[j, g + n, j + n]]) + n * q for q in range(m - 1)] + [np.c_[j + n * (m - 1), g + n * (m - 1), np.full(n, n * m)]]; P, M = np.vstack(P), np.vstack(M); return [dict(X=P, N=M / np.linalg.norm(M, axis=1, keepdims=True), T=np.vstack(T), V=np.repeat(np.atleast_2d(v), len(P), 0), p=k, zona=zona)]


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
        q = len(P) // n; o.append(dict(X=P, N=np.repeat(N, q, 0), T=tr, V=np.repeat(m, q, 0), p=k, zona=zona))
    return o


def junta(G, F, H, B, i, plano, capas=()):
    """adds the parts to a level B of the light mesh. H: the picture's layout; plano: a place of the picture (pixels) where it is flat and white; capas: [(X, T)] what they must stay outside of"""
    from cuerpo import cerca, normales
    P = [q for q in G.meta['adornos'](G, F, i) if len(q['T'])]; B['zona'] = np.zeros(len(B['V'])) if 'zona' not in B else B['zona']
    for q in P:
        X = q['X'].copy()
        for Y, t in capas:
            M = normales(Y, t)
            for _ in range(2): a, w, dd = cerca(X, Y, t); f = (Y[t[a]] * w[..., None]).sum(1); n = (M[t[a]] * w[..., None]).sum(1); s = ((X - f) * n).sum(1); z = (s < .003) & (dd < .05); X[z] += n[z] * (.003 - s[z])[:, None]
        m, n = len(B['V']), len(X); B['T'] = np.vstack([B['T'], q['T'] + m]); B['X'] = np.vstack([B['X'], X]); B['N'] = np.vstack([B['N'], q['N']]); B['V'] = np.vstack([B['V'], q['V']]); B['p'] = np.r_[B['p'], np.array([q['p']] * n, object)]; B['lip'] = np.r_[B['lip'], np.zeros(n, bool)]; B['W'] = np.r_[B['W'], np.arange(n) + B['W'].max() + 1]; B['px'] = np.vstack([B['px'], np.repeat([plano], n, 0)]); B['zona'] = np.r_[B['zona'], np.full(n, q['zona'])]
    return B
