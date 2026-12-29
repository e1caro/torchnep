"""Spanish low shoes of about 1630 to 1680: black cordovan, square toe, small stacked heel, a tongue that rises in front of the ankle, straps that cross over it and tie with a ribbon. Both were made on the same straight last, so one is the mirror of the other.
Hard shapes, not cloth, so they are not draped: fichero() writes them as a garment of their own, ready for mete.mjs. The opening at the ankle fits the stockings of siglo17.py; pies() gives those stockings the foot that goes down inside.
  partes(level, bow)  -> list of (points, normals, triangles, metres, what, name)   what: 0 leather, 1 ribbon, 3 sole; person's left foot"""
import numpy as np
from corte import anillo_pierna, suave

L, G = .284, np.radians(13); h_, o_ = np.array([np.sin(G), 0, np.cos(G)]), np.array([np.cos(G), 0, -np.sin(G)]); H0 = np.array([.1010, 0, -.0790]); UP = np.array([0, 1., 0])
al = lambda s, q, y: H0 + np.multiply.outer(s, h_) + np.multiply.outer(q, o_) + np.multiply.outer(y, UP)
ancho = lambda x: np.interp(x, [0, .02, .06, .12, .22, .36, .50, .62, .72, .82, .92, .975, 1], [.004, .0145, .0240, .0305, .0335, .0325, .0355, .0420, .0445, .0425, .0375, .0325, .0265])
alza = lambda s: .024 * (1 - suave(.045, .135, s)) + .0055 + .006 * suave(.215, L, s) ** 2   # underside of the upper: heel, waist, tread, toe a little up


def contorno(n):
    """outline of the sole, from the middle of the heel along the outside, across the toe and back inside: place along, across, and share of the turn 0..1"""
    m = n // 2; k = max(1, round(n * .055)); x = (1 - np.cos(np.linspace(0, np.pi, 60))) / 2; w = ancho(x); w[0] = 0; P = np.c_[x * L, w]; P = np.vstack([P, [[L, 0]]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; lc = l[-2] / l[-1]; t = np.r_[np.linspace(0, lc, m - k + 1), np.linspace(lc, 1, k + 1)[1:]]; Q = np.stack([np.interp(t * l[-1], l, P[:, i]) for i in (0, 1)], 1)
    s, q = np.r_[Q[:, 0], Q[-2:0:-1, 0]], np.r_[Q[:, 1], -Q[-2:0:-1, 1]]; g = np.where(t <= lc, .92 * (1 - (1 - np.clip(Q[:, 0] / L, 0, 1)) ** 2.3), 0); g[m - k:] = np.linspace(.92, 1, k + 1); return s, q, np.r_[g / 2, 1 - g[-2:0:-1] / 2]


def boca(g):
    """the opening round the ankle at a share of the turn: place and the way the leather leaves it"""
    a = np.pi - g * 2 * np.pi; fr = suave(.45, .95, np.abs(a) * -1 / np.pi + 1); y = .082 - .017 * np.exp(-((np.abs(a) / np.pi - .52) / .22) ** 2) + .012 * fr; P = anillo_pierna(y, a + G, .0032 + .0045 * fr); d = np.outer(fr, h_) * 1.0 - np.outer(1 - .45 * fr, UP); return P, d / np.linalg.norm(d, axis=1, keepdims=True), fr


def piel(g, s, q, t):
    """the upper: from the sole (t 0) to the opening (t 1), for every place of the outline"""
    W = al(s, q, alza(s)); P, d, fr = boca(g); D = np.linalg.norm(P - W, axis=1)[:, None]; n = np.c_[W[:, 0] - H0[0], 0 * s, W[:, 2] - H0[2]]; c = al(np.clip(s, .045, L - .05), 0 * q, 0 * s); n = W - c; n[:, 1] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    f = suave(.12, .26, s)[:, None]; A = W + UP * (.36 * D * (1 - f) + .040 * f) + n * (.0050 + .001 * f); B = P + d * D * (.36 + .10 * f); t = np.asarray(t)[:, None, None]; return (1 - t) ** 3 * W + 3 * t * (1 - t) ** 2 * A + 3 * t * t * (1 - t) * B + t ** 3 * P


def tela(P, cierra=False):
    """a grid of points as a mesh: places, normals, triangles, metres; the normal looks to the side that is given by the order"""
    m, n = P.shape[:2]; j = np.arange(n) if cierra else np.arange(n - 1); k = (j + 1) % n; r = np.arange(m - 1)[:, None] * n; a, b, c, d = (r + j).ravel(), (r + k).ravel(), (r + n + k).ravel(), (r + n + j).ravel(); T = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); X = P.reshape(-1, 3); N = np.zeros_like(X); c = X[T]; f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); [np.add.at(N, T[:, i], f) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    u = np.cumsum(np.linalg.norm(np.diff(P[m // 2], axis=0, prepend=P[m // 2][:1]), axis=1)); v = np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0, prepend=P[:1, 0]), axis=1)); U = np.stack(np.meshgrid(u, v), -1).reshape(-1, 2); return X, N, T, U


def fuera(M, c):
    """turned so that it looks away from c"""
    X, N, T, U = M
    if (N * (X - c)).sum() < 0: N, T = -N, T[:, ::-1]
    return X, N, T, U


def partes(nv=0, lazo='roseta'):
    n = (36, 16, 10)[nv]; s, q, g = contorno(n); o = []; cen = al(np.array(.10), np.array(0.), np.array(.03)); mete = lambda M, que, nom: o.append((*M, que, nom))
    t = ((0, .07, .19, .36, .56, .78, 1), (0, .24, .60, 1), (0, .4, 1))[nv]; P = piel(g, s, q, t); P0, d, _ = boca(g)
    if nv == 0: P = np.concatenate([P, (P0 + UP * .0012 - (P0 - P0.mean(0)) * [.016, 0, .016])[None], (P0 - UP * .010 - (P0 - P0.mean(0)) * [.05, 0, .05])[None]])   # its edge has some thickness
    mete(fuera(tela(P, True), cen), 0, 'upper')
    # sole: welt a little wider than the upper, heel under it
    k = 1 + .0028 / np.maximum(ancho(s / L), .012); W = al(s + .0028 * np.sign(s - L / 2) * suave(.10, .142, np.abs(s - L / 2)), q * k, alza(s)); y = alza(s); talon = s < .072; sd = lambda e: W - UP * e; S = [W + UP * .0008, sd(.0050)] if nv else [W * 1 - (W - al(s, 0 * s, alza(s))) * .10 + UP * .0010, W + UP * .0006, sd(.0044), sd(.0050)]; mete(fuera(tela(np.stack(S), True), cen), 3, 'sole edge')
    b = sd(.0050); M = np.stack([b[:n // 2 + 1], np.r_[b[:1], b[:n // 2:-1], b[n // 2:n // 2 + 1]]]); mete(fuera(tela(M), cen), 3, 'under')
    m = 14 if nv == 0 else 8 if nv == 1 else 5; a = np.linspace(-1, 1, m); xs = .066 * (1 - np.abs(a) ** 1.0); i = np.abs(a) * .068; hs, hq = np.r_[i, [.068] * 0], np.sign(a) * ancho(i / L) * 1.02; e = np.r_[a * 0 + 1]; top = al(hs, hq, alza(hs) - .0045); bot = al(hs * .93 + .003, hq * .92, 0 * hs + .0004); top, bot = [np.vstack([z, z[:1]]) for z in (top, bot)]; mete(fuera(tela(np.stack([top, bot])), al(np.array(.035), np.array(0.), np.array(.012))), 3, 'heel')
    # tongue
    nu, m = ((9, 6), (4, 3), (3, 2))[nv]; u, v = np.linspace(-1, 1, nu), np.linspace(0, 1, m); y = .083 + .041 * v[:, None] - .0050 * np.abs(u) ** 3 * v[:, None]; an = G + u * (.60 + .04 * v[:, None]); T = anillo_pierna(np.clip(y, 0, .55), an, .0050 + .0095 * v[:, None] ** 2.2 + .001 * u ** 2); mete(fuera(tela(T), al(np.array(.06), np.array(0.), np.array(.11))), 0, 'tongue')
    if nv == 2: return o
    # straps, from the quarters over the tongue
    nu = (21, 9)[nv]; w = np.linspace(-1, 1, nu); gs = .5 + .235 * w; si = np.interp(gs, g, s); qi = np.interp(gs, g, q); anc = .5 + .5 * np.abs(w) ** 1.6; F = []
    for r_ in (0, .5, 1): te = .985 - (.10 + .13 * anc) * (1 - r_); Pn = np.stack([piel(gs[i:i + 1], si[i:i + 1], qi[i:i + 1], [te[i]])[0, 0] for i in range(nu)]); F.append(Pn)
    F = np.stack(F); X, N, *_ = fuera(tela(F), cen); N = N.reshape(F.shape); c = .0030 * np.array([.35, 1, .35])[:, None, None]; fr = suave(.8, .25, np.abs(w))[None, :, None]; F2 = F + N * (c + .0015 * fr); mete(fuera(tela(np.concatenate([F[:1] - N[:1] * .001, F2, F[-1:] - N[-1:] * .001])), cen), 0, 'straps')
    # what ties them
    k = nu // 2; p = F2[1, k] + N[1, k] * .0012; nn = N[1, k] * .75 + h_ * .35 + UP * .25; nn /= np.linalg.norm(nn); la = o_; ar = np.cross(la, nn); ar *= np.sign(ar[1]); disco = lambda R: p + R[..., :1] * la + R[..., 1:2] * ar + R[..., 2:] * nn
    if lazo == 'roseta':
        for r0, alto, fase in ((.0285, .0035, 0.), (.0190, .0075, .5)) if nv == 0 else ((.0275, .0060, 0.),):
            z = 11 if r0 > .02 else 8; ng = z * 4 if nv == 0 else 12; th = np.arange(ng) / ng * 2 * np.pi; on = np.cos(th * z + fase * np.pi) if nv == 0 else th * 0; R = [np.stack([f * r0 * (1 + .07 * on * f) * np.cos(th), f * r0 * (1 + .07 * on * f) * np.sin(th), alto + e_ + on * .0030 * f ** .7], -1) for f, e_ in (((.12, .001), (.45, .0028), (.80, .0018), (1., -.0012)) if nv == 0 else ((.05, .002), (.6, .002), (1., -.002)))]; mete(fuera(tela(disco(np.stack(R)), True), p - nn * .05), 1, 'rosette')
        nudo, no_ = .0062, .0105
    else:
        for l_ in (1, -1):
            c = np.linspace(0, 1, 10 if nv == 0 else 6); x = .0275 * np.sin(np.pi * c); zz = .0045 + .0050 * np.sin(2 * np.pi * c); an = .0040 + .0032 * np.sin(np.pi * c); B = np.stack([np.stack([l_ * x, (-.18 * x) + e_ * an, zz], -1) for e_ in (-1, 1)]); mete(fuera(tela(disco(B)), p - nn * .05), 1, 'bow')
            c = np.linspace(0, 1, 5 if nv == 0 else 3); B = np.stack([np.stack([l_ * (.004 + .021 * c) + e_ * .0032 * .5, -.002 - .024 * c + e_ * l_ * .0032, .0032 - .0075 * c ** 2], -1) for e_ in (-1, 1)]); mete(fuera(tela(disco(B)), p - nn * .05), 1, 'end')
        nudo, no_ = .0048, .0060
    th = np.linspace(0, 2 * np.pi, (8, 5)[nv], endpoint=False); mete(fuera(tela(disco(np.stack([np.stack([r_ * nudo * np.cos(th), r_ * nudo * np.sin(th), 0 * th + no_ + e_], -1) for r_, e_ in ((1, -.0035), (.85, 0), (.01, .0016))])), True), p - nn * .02), 1, 'knot'); return o


def pesa(X, que, n, l, nom=''):
    """bones of the person's own side: the foot, the toes from the ball on, a little of the calf at the ankle"""
    s = (X - H0) @ h_; k = len(X); W = np.zeros((k, 3)); W[:, 1] = suave(.170, .222, s) * suave(.085, .055, X[:, 1]) if que in (0, 3) else 0
    if que == 2 or nom == 'tongue': W[:, 2] = suave(.080, .125, X[:, 1]) * .6   # the tongue goes with the stocking behind it
    W[:, 0] = 1 - W[:, 1] - W[:, 2]; b = np.round(W * 255).astype(int); b[:, 0] += 255 - b.sum(1); jo = np.tile([n[l + '_Foot'], n[l + '_Toe0'], n[l + '_Calf'], 0], (k, 1)); jo[:, 1:3][b[:, 1:3] == 0] = 0; return jo, np.c_[b, 0 * b[:, 0]]


def huesos_(huesos): return {q.replace('Bip01_', ''): i for i, q in enumerate(huesos)}


def pies(D, T, nv, huesos, liso, R, color):
    """the feet of the stockings, joined to a light mesh that has their legs: the last centimetres of the leg are drawn in under the top of the foot, so no step shows"""
    n = huesos_(huesos); X = D['pos'].astype(float); m = np.sign(X[:, 0]); Q = X * np.c_[m, m * 0 + 1, m * 0 + 1]; k = np.flatnonzero((Q[:, 1] < .135) & (Q[:, 1] > .08) & (D['col'][:, 2] // 16 == color)); q = Q[k]; c = anillo_pierna(q[:, 1], 0 * q[:, 1]); c2 = anillo_pierna(q[:, 1], 0 * q[:, 1] + np.pi); z0 = (c[:, 2] + c2[:, 2]) / 2; a = np.arctan2(q[:, 0] - c[:, 0], q[:, 2] - z0); t = suave(.133, .116, q[:, 1])[:, None]; q = q * (1 - t) + anillo_pierna(q[:, 1], a, -.0008) * t; D['pos'][k] = (q * np.c_[m[k], 0 * m[k] + 1, 0 * m[k] + 1]).astype(np.float32)
    aros = ((.1165, .0002), (.098, .0002), (.078, .0004), (.055, .0004))[::(1, 3, 3)[nv]]; b = np.linspace(0, 2 * np.pi, (22, 10, 6)[nv], endpoint=False)
    for l, m in (('L', 1), ('R', -1)): M = fuera(tela(np.stack([anillo_pierna(np.full(len(b), y), b, d) for y, d in aros]), True), al(np.array(.068), np.array(0.), np.array(.08))); T = junta(D, T, M, m, *pesa(M[0], 2, n, l), color, liso, R)
    return T


def junta(D, T, M, m, jo, we, color, liso, R):
    X, N, t, U = M; ex = max(np.ptp(U, 0).max(), 1e-6); y = np.clip(X[:, 1], 0, 1); T = np.vstack([T, (t if m > 0 else t[:, ::-1]) + len(D['pos'])]); som = np.round(255 * (.62 + .38 * suave(-.004, .030, y))).astype(int)   # the ground darkens what is near it (phones; the others have it in the picture)
    for a, v in dict(pos=X * [m, 1, 1], nor=N * [m, 1, 1], uv0=liso + (U - U.mean(0)) / ex * 10 / R, uv1=U, col=np.c_[0 * som, som, 0 * som + color * 16 + 8, 0 * som + 255], jo=jo, we=we).items(): D[a] = np.vstack([D[a], v.astype(D[a].dtype)])
    return T


def fichero(nombre, sale, lazo, telas, molde):
    """writes the pair as a garment of its own. telas: leather, ribbon, sole; molde: the folder of any garment that hace.py has made for the same body, for its bones"""
    import json, os; from PIL import Image
    d = f'{sale}/{nombre}'; os.makedirs(d, exist_ok=True); meta = json.load(open(f'{sale}/{molde}/meta.json')); n = huesos_(meta['huesos']); R = 256; niveles = []; por = {0: 0, 1: 1, 3: 2}
    sombra = np.tile(np.linspace(1, 0, R)[:, None], (1, R)); Image.fromarray(np.dstack([np.full((R, R), v, np.uint8) for v in (128, 128, 255)])).save(d + '/n.png'); Image.fromarray(np.round(255 * (1 - .45 * sombra ** 2)).astype(np.uint8)).save(d + '/ao.png')   # one shade for all: dark by the ground
    for i in range(3):
        D = {k: np.zeros((0, c), t) for k, t, c in (('pos', np.float32, 3), ('nor', np.float32, 3), ('uv0', np.float32, 2), ('uv1', np.float32, 2), ('col', np.uint8, 4), ('jo', np.uint8, 4), ('we', np.uint8, 4))}; T = np.zeros((0, 3), int)
        for l, m in (('L', 1), ('R', -1)):
            for X, N, t, U, que, nom in partes(i, lazo): T = junta(D, T, (X, N, t, U), m, *pesa(X, que, n, l, nom), por[que], np.array([.5, .5]), 1e9)
        hondo = np.clip(D['pos'][:, 1] / .045, 0, 1); hondo = np.where(D['nor'][:, 1] < -.8, 0, hondo); D['uv0'] = np.c_[(D['uv1'][:, 0] * 2) % 1 * 0 + .1 + .8 * np.clip(D['uv1'][:, 0] / .7, 0, 1), .03 + .94 * hondo].astype(np.float32)
        for k, v in D.items(): v.tofile(f'{d}/{i}_{k}.bin')
        T.astype(np.uint32).tofile(f'{d}/{i}_idx.bin'); niveles.append(dict(puntos=len(D['pos']), triangulos=len(T))); print(f"   level {i}: {len(D['pos'])} points {len(T)} triangles")
    meta.update(nombre=nombre, clase='fija', orden=0, telas=telas, niveles=niveles); meta.pop('choques', None); json.dump(meta, open(d + '/meta.json', 'w'))


if __name__ == '__main__':   # python zapatos.py <folder of drapes> <garment already made> name:roseta|lazo:leather:ribbon cloth:ribbon colour ...
    import sys
    for q in sys.argv[3:]: nom, lz, cu, ct, cc = q.split(':'); print(nom); fichero(nom, sys.argv[1], lz, [dict(tela='cuero', color=cu, relieve=.35), dict(tela=ct, color=cc), dict(tela='cuero', color='3a2617', relieve=.5)], sys.argv[2])
