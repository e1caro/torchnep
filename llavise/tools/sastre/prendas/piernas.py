"""Women's legs under a skirt: stockings and court shoes with a block heel. The common bodies wear trousers and a man's lace-ups, so whoever wears a skirt of ours needs both.
The leg is that of the mannequin, measured ring by ring down to the ankle; the foot inside the shoe is drawn (its bones are those of the common skeleton: ankle 10 cm up, which is a heel of 3.5 cm). Hard and close things, so nothing is draped.
  python piernas.py <body.npz> <folder of drapes> <name> stocking:colour leather:colour[:sole colour] [tacon=.035] [correa=4.4]      orden 0, clase fija"""
import sys, os, json; sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__))), os.path.dirname(os.path.abspath(__file__))]
import numpy as np; from PIL import Image; from scipy.interpolate import PchipInterpolator as Pchip
from cuerpo import Cuerpo, cerca

un = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); UP = np.array([0, 1., 0])
#        instep (along, up)      heel and sole       half width      the last: longer in the toe
PIE = np.array([(.0285, .172, -.0285, .172, .0245), (.0310, .150, -.0310, .148, .0255), (.0370, .130, -.0370, .124, .0295), (.0460, .113, -.0450, .100, .0330), (.0600, .100, -.0495, .078, .0325), (.0780, .0885, -.0440, .052, .0320), (.0980, .077, -.0120, .040, .0325), (.1180, .066, .0450, .034, .0350), (.1360, .056, .0980, .016, .0405), (.1550, .046, .1380, .009, .0440), (.1760, .037, .1760, .008, .0415), (.1920, .029, .1950, .010, .0330), (.2000, .018, .2010, .014, .0100)])
HORMA = PIE.copy(); HORMA[9:] = [(.1570, .047, .1420, .0065, .0445), (.1840, .040, .1840, .0060, .0400), (.2070, .031, .2090, .0070, .0270), (.2200, .018, .2205, .0110, .0080)]


def rejilla(P, cierra=True):
    """a grid of points (rows, columns) as places, normals, triangles, metres"""
    m, n = P.shape[:2]; j = np.arange(n if cierra else n - 1); k = (j + 1) % n; r = np.arange(m - 1)[:, None] * n; a, b, c, d = (r + j).ravel(), (r + k).ravel(), (r + n + k).ravel(), (r + n + j).ravel(); T = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); X = P.reshape(-1, 3); N = np.zeros_like(X); c = X[T]; f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); [np.add.at(N, T[:, i], f) for i in range(3)]
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[m // 2], axis=0), axis=1))]; v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]; return X, un(N), T, np.stack(np.meshgrid(u, v), -1).reshape(-1, 2)


def fuera(M, c): X, N, T, U = M; return M if (N * (X - c)).sum() > 0 else (X, -N, T[:, ::-1], U)


def rayo(A, D, X, T):
    """where a line from each A along D last leaves the closed surface"""
    a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; e, f = b - a, c - a; o = np.zeros(len(A))
    for i in range(len(A)): p = np.cross(D[i], f); d = (e * p).sum(1); d = np.where(np.abs(d) < 1e-15, 1e-15, d); s = A[i] - a; u = (s * p).sum(1) / d; q = np.cross(s, e); v = q @ D[i] / d; t = (f * q).sum(1) / d; k = (u > -1e-5) & (v > -1e-5) & (u + v < 1 + 1e-5) & (t > 0); o[i] = t[k].max() if k.any() else np.nan
    return o


class Pierna:
    def __init__(s, C, tacon=.035):
        n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; s.n = n; s.C = C; ank, bola = C.J['L_Foot'], C.J['L_Toe0']; d = (bola - ank) * [1, 0, 1]; s.h = d / np.linalg.norm(d); s.o = np.cross(UP, s.h); s.o *= np.sign(s.o[0]); s.a0 = ank * [1, 0, 1]; s.t = tacon; s.k = ank[1] / .100
        # rings of the mannequin's leg, from under the hip to over the ankle
        s.y = np.r_[np.linspace(.70, .24, 24), .205, .172]; s.g = np.linspace(0, 2 * np.pi, 48, endpoint=False); X = C.X; q = C.F[((X[C.F][:, :, 1] < .80) & (X[C.F][:, :, 0] > -.002)).all(1)]; R = []
        for y in s.y:
            k = (np.abs(X[:, 1] - y) < .014) & (X[:, 0] > 0) & (X[:, 0] < .3); c = (X[k].max(0) + X[k].min(0)) / 2; c[1] = y; D = np.outer(np.cos(s.g), s.h) + np.outer(np.sin(s.g), s.o); r = rayo(np.repeat(c[None], len(D), 0), D, X, q); r = np.where(np.isfinite(r), r, np.nanmedian(r)); F = np.fft.rfft(r); F[5:] = 0; R.append(np.r_[c, np.fft.irfft(F, len(r))])
        R = np.array(R); R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; s.R = R

    def al(s, a, q, y): return s.a0 + np.multiply.outer(a, s.h) + np.multiply.outer(q, s.o) + np.multiply.outer(y, UP)

    def anillo(s, y, g, d=0.):
        o = np.argsort(s.R[:, 1]); I = lambda j: Pchip(s.R[o, 1], s.R[o, j])(y); c = np.stack([I(0), y, I(2)], -1); r = np.stack([np.interp(g % (2 * np.pi), np.r_[s.g, 2 * np.pi], np.r_[z[3:], z[3]]) for z in np.array([[I(j) for j in range(s.R.shape[1])]]).reshape(1, -1)])[0]; return c + (np.cos(g)[:, None] * s.h + np.sin(g)[:, None] * s.o) * (r + d)[:, None]

    def pie(s, tabla, m, g, d=0., desde=0):
        """the foot as rings that turn from lying (ankle) to standing (toes): m rings"""
        t = np.linspace(desde, len(tabla) - 1, m); f = Pchip(np.arange(len(tabla)), tabla, axis=0)(t); alto = (s.t - .035) * suave(.12, -.01, f[:, 2]); f = f.copy(); f[:, 3] += alto; f[:, 1] += alto * .5 * suave(0, 3, t); T, B = s.al(f[:, 0], 0 * f[:, 0], f[:, 1]), s.al(f[:, 2], 0 * f[:, 0], f[:, 3]); c, a = (T + B) / 2, (T - B) / 2; la = np.linalg.norm(a, axis=1)[:, None]
        p = 2.25; co, si = np.cos(g), np.sin(g); k = (np.abs(co) ** p + np.abs(si) ** p) ** (-1 / p); plano = np.where(co < 0, 1 - .16 * suave(4, 8, t)[:, None] * np.abs(si) * 0, 1.); return c[:, None] + (a / la)[:, None] * ((la + d) * co * k * plano)[..., None] + s.o * ((f[:, 4:5] + d) * si * k)[..., None]

    def media(s, i):
        """stocking: from half way up the thigh to the toes inside the shoe"""
        ng = (16, 10, 6)[i]; g = np.linspace(0, 2 * np.pi, ng, endpoint=False); y = (np.r_[.68, .62, .57, .535, .505, .475, .445, .41, .37, .33, .29, .25, .21], np.r_[.68, .55, .50, .45, .37, .29, .21], np.r_[.66, .50, .36, .22])[i]; L = np.stack([s.anillo(z, g, .0016) for z in y]); m = (12, 6, 4)[i]; F = s.pie(PIE, m, g, .0016); a = (F - s.a0) @ s.h; bajo = suave(.010, -.006, F[..., 1] - np.interp(a, [-.050, -.030, 0, .05, .07, .115, .125], [.090, .080, .067, .055, .050, .060, .2]) - (s.t - .035) * suave(.13, 0, a)); c = F.mean(1, keepdims=True); F = F - un(F - c) * (.0055 * bajo)[..., None]   # what is inside the shoe stays inside
        X, N, T, U = fuera(rejilla(np.concatenate([L, F])), s.a0 + UP * .3)
        c = X.copy(); k = len(L) * ng; e = X.reshape(-1, ng, 3).mean(1, keepdims=True).repeat(ng, 1).reshape(-1, 3); return (X, N, T, U) if ((N * (X - e)).sum() > 0) else (X, -N, T[:, ::-1], U)

    def zapato(s, i):
        """court shoe of the person's left foot: list of (mesh, what) with what 1 leather, 2 sole"""
        n = (32, 18, 10)[i]; tac = s.t; g = np.linspace(0, 2 * np.pi, 56, endpoint=False); X, N, T, _ = fuera(rejilla(s.pie(HORMA, 56, g, .0024, 1.5)), s.al(np.array(.05), 0., np.array(.045))); mid = n // 2; w = np.linspace(0, 1, mid + 1); w = w - .10 * np.sin(2 * np.pi * w) / (2 * np.pi) * 2
        ws = lambda a: np.interp(a, [-.0545, -.050, -.040, -.020, .01, .05, .09, .13, .16, .185, .205, .218, .2235], [0, .0135, .0235, .0285, .0275, .0265, .0335, .0405, .0385, .0310, .0205, .0095, 0]); ys = lambda a: .0055 + tac * suave(.112, .000, a) + .006 * suave(.165, .223, a) ** 2
        aS = -.0545 + .278 * w; aT = np.interp(w, [0, .06, .30, .62, .80, .92, 1], [-.050, -.047, -.012, .066, .104, .124, .130]); yT = np.interp(aT, [-.050, -.030, 0, .05, .07, .13], np.r_[.060, .050, .037, .030, .031, .046]) + tac * suave(.13, .0, aT); qT = np.where(aT < .070, np.interp(aT, [-.050, -.044, -.025, .07], [0, .016, .029, .034]), .034 * np.sqrt(np.clip(1 - ((aT - .070) / .060) ** 2, 0, 1)))
        esp = lambda v, si=1: np.r_[v, si * v[-2:0:-1]]; S = s.al(esp(aS), esp(ws(aS), -1), esp(ys(aS))); P = s.al(esp(aT), esp(qT, -1), esp(yT))
        t = ((.0, .14, .34, .62, .88, 1), (0, .3, .65, 1), (0, .5, 1))[i]; G = []
        for q in t:
            Z = S * (1 - q) + P * q; ea = np.clip(esp((1 - q) * aS + q * aT), -.022, .178); E = s.al(ea, 0 * ea, .014 + (tac + .012) * suave(.12, 0, ea)); D = un(Z - E); r = rayo(E, D, X, T); l = np.linalg.norm(Z - E, axis=1); r = np.where(np.isfinite(r), r, l); G.append(E + D * np.maximum(r, l * (1 - .6 * suave(.35, .9, q)))[:, None])   # never inside the straight line from the sole to the edge
        G[0] = S + UP * .0008; G = np.stack(G); nn = un(G[-1] - E)
        if i == 0: G = np.concatenate([G, (G[-1] + UP * .0008 - nn * .0014)[None], (G[-1] - UP * .006 - nn * .0040)[None]])
        c = s.al(np.array(.06), 0., np.array(.03)); o = [(fuera(rejilla(G), c), 1)]
        k = 1.0; W = s.al(esp(aS) + .0012 * np.sign(esp(aS) - .08) * suave(.11, .14, np.abs(esp(aS) - .08)), esp(ws(aS), -1) * 1.03, esp(ys(aS))); o.append((fuera(rejilla(np.stack([W + UP * .001, W - UP * .0036])), c), 2)); b = W - UP * .0036; M = np.stack([b[:mid + 1], np.r_[b[:1], b[:mid - 1:-1]]]); M[1, -1] = b[mid]; o.append((fuera(rejilla(M, False), c), 2))
        m = (14, 8, 5)[i]; a = np.linspace(0, 1, m); aa = -.0535 + .053 * np.r_[(1 - np.cos(a * np.pi / 2))]; top = s.al(np.r_[aa[::-1], aa[1:]], np.r_[ws(aa[::-1]), -ws(aa[1:])], ys(np.r_[aa[::-1], aa[1:]]) - .0030); bot = s.al(np.r_[aa[::-1], aa[1:]] * .86 - .004, np.r_[ws(aa[::-1]), -ws(aa[1:])] * .86, 0 * np.r_[aa[::-1], aa[1:]] + .0004); mid_ = (top + bot) / 2 + (bot - top) * 0; mid_ += un((mid_ - mid_.mean(0)) * [1, 0, 1]) * -.0012; H = np.stack([top, mid_, bot] if i == 0 else [top, bot]); o.append((fuera(rejilla(H), H.mean((0, 1))), 1)); return o

    def correa(s, i, t0, dt=.30):
        """a strap over the instep, buttoned on the outside: where rings t0 to t0 + dt of the foot are"""
        n = (15, 9, 5)[i]; g = np.linspace(-1.62, 1.62, n); q = np.linspace(0, 1, 3 if i == 0 else 2); al = lambda d: s.pie(HORMA, 2, g, d, t0)[0]
        A = [s.pie(HORMA[:int(np.ceil(t0 + dt)) + 2], 2, g, d, t0 + dt * v)[0] for v, d in ((0, .0020), (.12, .0052), (.88, .0052), (1, .0020))]; P = np.stack(A); X, N, T, U = rejilla(P, False); c = s.pie(HORMA, 2, g, 0., t0)[0].mean(0); X, N, T, U = fuera((X, N, T, U), c - UP * .05); o = [((X, N, T, U), 1)]
        if i < 2:   # its button
            k = int(round((1.18 + 1.62) / 3.24 * (n - 1))); a, b = P[1, k], P[2, k]; m = (a + b) / 2; e = un(b - a); nn = un(np.cross(P[1, k] - P[1, k - 1], e)); nn *= np.sign((nn * (m - c)).sum()); f = np.cross(nn, e); w = np.linspace(0, 2 * np.pi, (8, 5)[i], endpoint=False); R = np.cos(w)[:, None] * e + np.sin(w)[:, None] * f; B = np.stack([m + R * .0044, m + R * .0040 + nn * .0022, m + R * .0008 + nn * .0028]); o.append((fuera(rejilla(B), m - nn * .01), 3))
        return o

    def pesos(s, X, media):
        n = s.n; a = (X - s.a0) @ s.h; W = np.zeros((len(X), len(s.C.nombres))); W[:, n['L_Toe0']] = suave(.112, .158, a) * suave(.090, .060, X[:, 1]); W[:, n['L_Foot']] = 1 - W[:, n['L_Toe0']]
        if media: h, w, _ = cerca(X, s.C.X, s.C.F); w0 = (s.C.W[s.C.F[h]] * w[..., None]).sum(1); w0 /= w0.sum(1, keepdims=True); t = suave(.215, .185, X[:, 1])[:, None]; pan = suave(.080, .160, X[:, 1])[:, None]; f = W * (1 - pan); f[:, n['L_Calf']] += pan[:, 0]; W = w0 * (1 - t) + f * t
        return W


def fichero(C, sale, nombre, telas, tacon=.035, correa=0.):
    P = Pierna(C, tacon); o = f'{sale}/{nombre}'; os.makedirs(o, exist_ok=True); R = 64; Image.fromarray(np.dstack([np.full((R, R), v, np.uint8) for v in (128, 128, 255)])).save(o + '/n.png'); Image.fromarray(np.full((R, R), 255, np.uint8)).save(o + '/ao.png'); nom = list(C.nombres); esp = np.array([nom.index(q.replace('_L_', '_R_') if '_L_' in q else q.replace('_R_', '_L_')) for q in nom])
    meta = dict(nombre=nombre, clase='fija', orden=0, telas=telas, huesos=nom, rest=C.rest.swapaxes(1, 2).reshape(len(C.rest), 16).tolist(), padre=C.par.tolist(), niveles=[], mm=1.)
    for i in range(3):
        A = {k: [] for k in ('pos', 'nor', 'uv0', 'uv1', 'col', 'jo', 'we', 'idx')}; b = 0
        for (X, N, T, U), z in [(P.media(i), 0)] + P.zapato(i) + (P.correa(i, correa) if correa else []):
            W = P.pesos(X, z == 0)
            for m in (1, -1):
                w = W if m > 0 else W[:, esp]; j = np.argsort(-w, 1)[:, :4]; w4 = np.take_along_axis(w, j, 1); w8 = np.floor(w4 / w4.sum(1, keepdims=True) * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1); j = np.where(w8 > 0, j, 0); ao = 255 * (.60 + .40 * suave(-.004, .040, X[:, 1])) * (np.where(X[:, 1] > .55, .75, 1) if z == 0 else 1)
                for k, v in (('pos', X * [m, 1, 1]), ('nor', N * [m, 1, 1]), ('uv0', np.full((len(X), 2), .5)), ('uv1', U), ('col', np.c_[0 * ao, ao, 0 * ao + z * 16 + 8, 0 * ao + 255]), ('jo', j), ('we', w8), ('idx', (T if m > 0 else T[:, ::-1]) + b)): A[k].append(v)
                b += len(X)
        for k, ty in (('pos', np.float32), ('nor', np.float32), ('uv0', np.float32), ('uv1', np.float32), ('col', np.uint8), ('jo', np.uint8), ('we', np.uint8), ('idx', np.uint32)): np.vstack(A[k]).astype(ty).tofile(f'{o}/{i}_{k}.bin')
        nt = sum(len(t) for t in A['idx']); meta['niveles'].append(dict(puntos=b, triangulos=nt)); print(f'   level {i}: {b} points {nt} triangles')
    json.dump(meta, open(o + '/meta.json', 'w'))


if __name__ == '__main__':
    c, d, nom, me, cu, *r = sys.argv[1:]; me, cu = me.split(':'), cu.split(':'); fichero(Cuerpo(c, 'reposo'), d, nom, [dict(tela=me[0], color=me[1], relieve=.15, brillo=.5), dict(tela='cuero', color=cu[1], relieve=.25, brillo=.36), dict(tela='cuero', color=cu[2] if len(cu) > 2 else '1c1512', relieve=.4), dict(tela='cuero', color='c9b48a', relieve=.05, brillo=.3)], **{q.split('=')[0]: float(q.split('=')[1]) for q in r})
