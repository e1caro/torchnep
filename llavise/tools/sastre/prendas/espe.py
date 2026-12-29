"""Espe, who mends the monorail by night: dark cargo trousers gathered below the knee over striped socks, a black ribbed top with a high collar, and the yellow work jacket with its hood, zip and reflecting bands."""
import numpy as np
from patron import *; from hace import suave
from corte import *
from siglo19 import piernas, cose_piernas, tira
from siglo17 import cerca, tj
from madeja import a_mujer
import saco as S_, siglo17

siglo17.TELAS['chubasquero'] = dict(peso=.26, ku=1700, kv=1900, ks=420, b=(4e-5, 5e-5), mu=.4, g=.0014)     # work jacket: coated cotton worn soft
siglo17.TELAS['faena'] = dict(peso=.27, ku=1700, kv=2000, ks=230, b=(1.4e-5, 2.2e-5), mu=.42, g=.0011)     # work trousers washed many times
AMARILLO, NEGRO, AZUL, PLATA, FLUOR, VERDE, ROJO, CRUDO = 'c78a22', '17171a', '2b3448', 'c6cccb', 'c8e02a', '1f6b46', 'a02a36', 'e6e2d6'; BOLSA = '2c3549'   # BOLSA: as the trousers; the pocket that stands off them for the telephone


def caja(u, v, u0, u1, v0, v1, r=.006, f=.0009):
    """1 inside a rectangle with round corners, 0 outside; f: how soft its edge is. And how far inside its edge each point lies"""
    x = np.abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + r; y = np.abs(v - (v0 + v1) / 2) - (v1 - v0) / 2 + r; d = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - r; return 1 / (1 + np.exp(np.clip(d / f, -40, 40))), -d


def puntada(d, t, c, hondo=.00032):
    """a line of stitches at the distance c"""
    return -hondo * np.exp(-((d - c) / .0008) ** 2) * np.clip(np.sin(t / .0034 * 2 * np.pi) * 1.6 + .5, 0, 1)


# the old sock painted on her leg, which js/ropa.js keeps for the last three centimetres: how far it reaches (mm) from (.117, -.066) in 24 directions, from behind round by her left, at these heights
VIEJA = [.220, .228, .236, .244, .252], [[46, 47, 48, 46, 44, 40, 41, 41, 43, 45, 48, 49, 50, 48, 47, 45, 42, 41, 40, 39, 36, 35, 37, 42], [43, 47, 48, 46, 44, 43, 41, 44, 47, 46, 48, 49, 50, 51, 49, 45, 41, 41, 40, 39, 36, 36, 37, 41], [45, 48, 49, 47, 47, 44, 46, 47, 50, 52, 56, 57, 55, 52, 50, 45, 44, 41, 36, 36, 36, 36, 37, 40], [45, 49, 50, 50, 47, 47, 48, 49, 52, 55, 58, 60, 58, 56, 52, 47, 44, 41, 36, 37, 36, 36, 37, 41], [46, 50, 51, 50, 50, 48, 48, 50, 52, 56, 58, 60, 58, 57, 54, 48, 45, 42, 40, 39, 36, 36, 39, 42]]


def medias(C):
    """striped socks of ribbed wool, one green and white, one red and white: each stripe is a ring of its own, so its edge is sharp however light the mesh is"""
    G = Prenda('espe_medias'); X = C.X; g = C.grupo('Hand', 'Finger', 'Forearm') < .3; ys = np.linspace(.205, .448, 54); m_ = len(ys) - 1; nu = 24; a = np.linspace(-np.pi, np.pi, 73); D = np.c_[np.sin(a), np.cos(a)]; R = []; c = []
    for y in ys: q = X[(np.abs(X[:, 1] - y) < .012) & (X[:, 0] > 0) & g][:, [0, 2]]; m = (q.min(0) + q.max(0)) / 2; c.append(m); R.append(((q - m) @ D.T).max(0))
    R, c = np.array(R), np.array(c)     # the edge of her boot is flat at .213, and the sock ends inside it
    for _ in range(6): R[1:-1] = .5 * R[1:-1] + .25 * (R[2:] + R[:-2]); c[1:-1] = .5 * c[1:-1] + .25 * (c[2:] + c[:-2]); R[:, 1:-1] = .5 * R[:, 1:-1] + .25 * (R[:, 2:] + R[:, :-2]); R[:, 0] = R[:, -1] = (R[:, 1] + R[:, -2]) / 2
    v = np.array(VIEJA[1]) / 1e3; t = np.linspace(-np.pi, np.pi, 25); v = np.array([np.interp(a, t, np.r_[q, q[0]]) for q in v]); v = np.array([[np.interp(y, VIEJA[0], v[:, j]) for j in range(73)] for y in ys]) + (np.array([.117, -.066]) - c) @ D.T + .002; v[ys < .2125] = np.minimum(v[ys < .2125], .043); f = (1 - suave(.250, .280, ys))[:, None]; R = np.where(f > 0, np.maximum(R, v * f + R * (1 - f)), R)   # wide enough for the old one, and narrow again inside the boot
    for _ in range(2): R[:, 1:-1] = .5 * R[:, 1:-1] + .25 * (R[:, 2:] + R[:, :-2]); R[:, 0] = R[:, -1] = (R[:, 1] + R[:, -2]) / 2
    h = R + .0035; dh = np.gradient(h, a, axis=1); P = np.stack([c[:, :1] + h * D[:, 0] + dh * D[:, 1], np.repeat(ys[:, None], 73, 1), c[:, 1:] + h * D[:, 1] - dh * D[:, 0]], -1); P[:, 0] = P[:, -1] = (P[:, 0] + P[:, -1]) / 2; P = np.stack([pasos(q, nu) for q in P]); n = 9; b = np.linspace(0, m_, n + 1); en = lambda t: P[int(t)] * (1 - t % 1) + P[min(int(t) + 1, m_)] * (t % 1); G.vista = {}
    for j in range(n):
        q = np.stack([en(t) for t in np.linspace(b[j], b[j + 1], 5)]); v = Parche([('pie', q[0])], [('cos_b', q[:, -1])], [('alto', q[-1])], [('cos_a', q[:, 0])], nu, 4, puntos=q).hilo('medio'); v.deforma(lambda u, w, x, y: (x * .985, y * 1.10)); G.vista[f'r{j}'] = v
        for s, m in (('i', 1), ('d', -1)):
            v.pieza(G, f'r{j:02d}_{s}', 'canale', m); G.cose(f'r{j:02d}_{s}.cos_a', f'r{j:02d}_{s}.cos_b')
            if j: G.cose(f'r{j:02d}_{s}.pie', f'r{j - 1:02d}_{s}.alto')
    def sujeto(G, M, X, C):   # both ends, at their true places
        A = X.copy(); i = []
        for s in 'id':
            for k in ((f'r00_{s}', 'pie'), (f'r01_{s}', 'pie'), (f'r{n - 1:02d}_{s}', 'alto')): e = np.asarray(M['I'][k]); w = M['W'][e]; A[w] = G.p[k[0]].pone(M['V'][e]); i.append(w)
        i = np.unique(np.concatenate(i)); return i, A[i], .8
    def zona(B): p = B['p'].astype(str); return np.array([0 if int(k[1:3]) % 2 else 1 + (k[-1] == 'd') for k in p])
    G.meta = dict(capas=[], color=(.7, .68, .62), dobladillo=[], cae=100, sujeto=[sujeto], etapas=[dict(h=.013), dict(h=.009), dict(h=.0065)], relieve=lambda G, k, P: .0007 * np.sin(P[:, 0] / .0050 * 2 * np.pi), zona=zona, telas=[tj(('canale', c)) for c in (CRUDO, ROJO, VERDE)], sin_costura=[f'r{j:02d}_{s}.{e}' for j in range(n) for s in 'id' for e in ('pie', 'alto')], capa=0, oculta=lambda k, X: X[:, 1] - .432); return G


def pantalon(C):
    G = Prenda('espe_pantalon'); pz = piernas(C, .982, .378, .790, lambda y: .004 + .012 * suave(.97, .88, y) + .009 * suave(.66, .50, y)); L = .080   # L: length to spare, so that it blouses over the elastic
    for n, p in pz.items(): p.deforma(lambda u, v, x, y: (x * (1 + .14 * suave(.35, .02, v)), y - L * suave(.55, .05, v))); print('  ', p.informe(n))
    cose_piernas(G, pz, 'faena'); G.vista = pz; y0 = min(q[1] for q in G.p['del_i'].poly)
    def goma(G, M): y = M['U'][:, :, 1].mean(1); o = np.ones((len(y), 2)); o[y < y0 + .034, 0] = .56; o[M['X'][M['T']].mean(1)[:, 1] > .955, 0] = .97; return o
    def sujeto(e, k):
        def f(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', e]] for s in 'id' for n in pz])); return i, X[i], k
        return f
    def relieve(G, k, P):
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}; f = b['fuera']; f = f if f[0, 1] < f[-1, 1] else f[::-1]; d, t = cerca(f, P); de = k[:3] == 'del'; y = P[:, 1]; top = f[-1, 1]
        h = (.0007 / (1 + np.exp(np.clip((d - .0065) / .0006, -40, 40))) + puntada(d, t, .0048)) * de - .0004 * np.exp(-(d / .0012) ** 2)   # the outer seam, turned to the front and stitched
        w = .092 if de else .070; m0, m1 = top - .455, top - .265   # thigh pocket across the outer seam: bag with a box pleat, flap with a hidden snap
        q, e = caja(d, y, -w, w, m0, m1 - .012); h = np.maximum(h, .0030 * q) + puntada(e, y + d, .0035) * (q > .5) - .0010 * np.exp(-((d - w * .52) / .0011) ** 2) * q
        s, e = caja(d, y, -w - .004, w + .004, m1 - .052, m1, .010); h = h * (1 - s) + s * .0050 + puntada(e, y + d, .0040) * (s > .5) - .0009 * np.exp(-(e / .0016) ** 2) * (1 - s)
        if de:   # slanting pocket at the hip, the fly, the double knee
            u = d - np.interp(y, [top - .165, top], [.006, .052]); m = suave(top - .172, top - .160, y); h += (.0010 / (1 + np.exp(np.clip(u / .0006, -40, 40))) + puntada(np.abs(u + .005), y, 0) + puntada(np.abs(u + .011), y, 0)) * m
            dc, tc = cerca(b['tiro'], P); q = suave(top - .17, top - .15, y); h += q * (.0009 / (1 + np.exp(np.clip((dc - .034) / .0006, -40, 40))) + puntada(dc, tc, .031)) * (k == 'del_i')
            d2 = np.abs(y - (top - .60)); h += .0005 * suave(.115, .110, d2) + puntada(np.abs(d2 - .108), P[:, 0], 0)
        else: q, e = caja(d, y, .065, .185, top - .250, top - .113, .012); h += .0011 * q + (puntada(e, y + d, .0032) + puntada(e, y + d, .0085)) * (q > .5)   # back pocket
        l = np.clip((y - y0) / .036, 0, 1); return h + .0011 * np.cos(P[:, 0] / .0075 * 2 * np.pi) * (1 - l ** 8) - .0010 * np.exp(-((y - y0 - .036) / .0016) ** 2)   # gathers of the elastic hem
    G.meta = dict(capas=['espe_medias'], capa=0, oculta=lambda k, X: X[:, 1] - .950, color=(.02, .025, .04), dobladillo=['bajo'], cae=220, goma=goma, sujeto=[sujeto('cintura', .8), sujeto('bajo', .3)], propio0=True, tope0=.007, etapas=[dict(h=.017), dict(h=.011), dict(h=.007)], telas=[dict(tela='sarga', color=AZUL), dict(tela='sarga', color=BOLSA)], relieve=relieve, clase='fija', orden=0, niveles=[(.016, .022), (.036, .05), (.075, .11)])
    f = np.asarray(dict(G.p['tra_d'].b)['fuera'], float); f = f[np.argsort(f[:, 1])]; top = f[-1, 1]; m = np.sign(np.asarray(G.p['tra_d'].poly)[:, 0].mean() - f[:, 0].mean()); a, b, c, r_ = .065, .185, top - .250, .014; en = lambda d, y: [np.interp(y, f[:, 1], f[:, 0]) + m * d, y]
    G.parches = [('tra_d', np.array([en(a, top - .113), en(a, c + r_), en(a + r_ * .3, c + r_ * .3), en(a + r_, c), en(b - r_, c), en(b - r_ * .3, c + r_ * .3), en(b, c + r_), en(b, top - .113)]), 1)]     # right back pocket: remata_ makes it stand off
    return G


# ---- the black top
def canales(d, t, a, paso=.0042, h=.0005):
    """ribs across an edge, a wide: d from it, t along it"""
    return h * np.sin(t / paso * 2 * np.pi) * suave(a + .001, a - .001, d) - .0006 * np.exp(-((d - a) / .0011) ** 2)


def camiseta(C):
    """black, close, with a high ribbed collar. No sleeves: they would never be seen inside those of the jacket"""
    G = Prenda('espe_camiseta'); H = Horma(C); R = S_.saco(C, lambda y: .007 + .003 * suave(1.30, 1.10, y), bajo=.902, abre=.02, cadera=.965, nu=26, no=(.30, .34), H=H, axila=1.300, hombro=.186, cuello=(.070, 1.544), pit=1.500, nuca=1.538, a=a_mujer); R.monta(G, 'punto')
    cd, ce = R.L['cuello_d'], R.L['cuello_e']; b = pasos(np.vstack([cd, ce[::-1][1:]]), 60); k = len(cd) / (len(cd) + len(ce)); al = .046; f = np.linspace(0, 1, 61); nk = C.J['Neck']; ar = b * [.86, 1, .86] + [0, 0, .14 * nk[2]]; ar = H.pega(ar + [0, al, 0], .007); ar[:, 1] = (b[0, 1] + .058) * (1 - suave(0, 1, f)) + (b[-1, 1] + al) * suave(0, 1, f); ar[0, 0] = ar[-1, 0] = 0
    lado = lambda i: pasos(np.vstack([b[i], (b[i] + ar[i]) / 2, ar[i]]), 20); c = Parche([('b1', cd), ('b2', ce[::-1])], [('nuca', lado(-1))], [('alto', ar)], [('frente', lado(0))], 26, 8, d=.007, H=H, relaja=6).hilo('medio'); print('  ', c.informe('collar'))
    for l, m in (('i', 1), ('d', -1)): c.pieza(G, f'cuello_{l}', 'canale', m); G.cose(f'cuello_{l}.b1', f'del_{l}.cuello'); G.cose(f'cuello_{l}.b2', f'esp_{l}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('cuello_i.frente', 'cuello_d.frente'); G.vista = {**R.v, 'cuello': c}
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[np.char.startswith(np.array(list(G.p))[M['pz']], 'cuello'), 0] = .95; o[y < .925, 0] = .95; return o
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'cuello_{s}', e]] for s in 'id' for e in ('b1', 'b2')])); return i, X[i], .5
    def relieve(G, k, P):
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}
        if k[:3] == 'cue': return .0006 * np.sin(P[:, 0] / .0040 * 2 * np.pi)
        d, t = cerca(b['bajo'], P); return puntada(d, t, .018) + puntada(d, t, .0215)
    G.meta = dict(capas=['espe_pantalon'], color=(.02, .02, .024), dobladillo=['bajo', 'alto'], cae=140, goma=goma, sujeto=[sujeto], sobre=.003, relieve=relieve, etapas=[dict(h=.016), dict(h=.011), dict(h=.007)], telas=[tj(('punto', NEGRO))], capa=0, oculta=lambda k, X: np.minimum(X[:, 1] - 1.040, (1.250 if k[:3] == 'del' else 1.400) - X[:, 1]) if k[:3] != 'cue' else np.full(len(X), -1.)); return G


# ---- the jacket
def corte_(C):
    """the jacket on the stand: hem at the waist, zip up to the breastbone; from there the neckline runs in a V to the neck, where the hood is sewn"""
    if hasattr(C, '_espe'): return C._espe
    def talle(C, H, **k):
        L = siglo17.talle(C, H, **k); hc = L['cuello_d'][-1]; pi = np.array([0, 1.305, .10]); L['cuello_d'] = H.linea([pi, (.026, 1.352, .08), (.054, 1.402, .04), hc], .011, 40); L['cuello_d'][-1] = hc; L['cuello_d'][0, 0] = 0; L['centro_d'] = H.linea([(0, 1.06, .14), (0, 1.16, .14), (0, 1.25, .13), L['cuello_d'][0]], .011, 40); L['centro_d'][-1] = L['cuello_d'][0]; return L
    t = S_.talle; S_.talle = talle
    try: R = S_.saco(C, lambda y: .014 + .009 * suave(1.36, 1.22, y) + .006 * suave(1.20, 1.08, y), bajo=1.004, abre=.30, cadera=1.055, nu=30, no=(.30, .34), H=Horma(C), axila=1.285, hombro=.206, cuello=(.080, 1.538), nuca=1.530, a=a_mujer)
    finally: S_.talle = t
    q = [(0, .070), (.2, .066), (.45, .059), (.6, .056), (.85, .050), (.93, .042), (1, .040)]; M = R.manga(q, fin=1., d=.010); l0 = M.l; d = M.e[-1] - M.e[-8]; d /= np.linalg.norm(d); M.e = pasos(np.vstack([M.e, M.e[-1] + d * .012]), 120); M.l = largo(M.e); R.hojas(M, 1.10); R.M = M; R.codo = .610 * l0 / M.l     # the cuff ends 12 mm past the wrist: over the hand itself it would flare, and the game would hide skin beside it (the hands of js/manos.js bring their wrist; lista.json, tapa)
    for p in (R.del_, R.esp): p.deforma(lambda u, v, x, y: (x * (1.05 - .02 * suave(.12, 0, v)), y * 1.065))   # room to blouse over the ribbed hem
    C._espe = R; return R


def a_la(p, y):
    """line on the flat piece where the cut cloth has that height"""
    P, Y = p.P[..., 1], p.Y.reshape(p.nv + 1, p.nu + 1, 2); return np.array([[np.interp(y, P[:, i], Y[:, i, k]) for k in (0, 1)] for i in range(p.nu + 1)])


def a_lo_largo(p, t):
    """line on a sleeve piece at that share of the way from the armhole to the wrist"""
    Y = p.Y.reshape(p.nv + 1, p.nu + 1, 2); f = (1 - t) * p.nv; i = min(int(f), p.nv - 1); return Y[i] * (1 - f + i) + Y[i + 1] * (f - i)


CINTA = ((0, .009, 2), (.009, .041, 1), (.041, .050, 2))   # the reflecting band: a fluorescent strip on each side of the silver one


def jaco(C):
    G = Prenda('espe_jaco'); R = corte_(C); R.monta(G, 'chubasquero', 'chubasquero'); gira = lambda q, m: np.asarray(q) * [m, 1]; par = []
    for l, m in (('i', 1), ('d', -1)):
        for n, p in (('del', R.del_), ('esp', R.esp)):
            for y0 in (1.150, 1.050): par += [(f'{n}_{l}', gira(np.vstack([a_la(p, y0 + a), a_la(p, y0 + b)[::-1]]), m), t) for a, b, t in CINTA]
        for n, p in (('manga', R.so), ('mangab', R.ba)): par += [(f'{n}_{l}', gira(np.vstack([a_lo_largo(p, R.codo - a / R.M.l), a_lo_largo(p, R.codo - b / R.M.l)[::-1]]), m), t) for a, b, t in CINTA]
        par += [tira((f'{n}_{l}', G.p[f'{n}_{l}']), 'bajo', .0005, .036, 4) for n in ('del', 'esp')] + [tira((f'{n}_{l}', G.p[f'{n}_{l}']), 'puno', .0005, .050, 4) for n in ('manga', 'mangab')] + [tira((f'del_{l}', G.p[f'del_{l}']), 'centro', .0002, .0046, 3)]   # ribbed hem and cuffs; the zip
    def libre(b):   # what is sewn across the front stops at the zip
        if b[0][:3] != 'del' or b[2] == 3: return b
        z = np.asarray(dict(G.p[b[0]].b)['centro'], float); P = np.array(b[1], float); m = np.sign(np.asarray(G.p[b[0]].poly)[:, 0].mean()); d, _ = cerca(z, P); P[:, 0] += m * np.where(d < .0049, .0049 - d, 0); return (b[0], P, b[2])
    par = [libre(b) for b in par]; z = np.asarray(dict(G.p['del_i'].b)['centro']); a = z[z[:, 1].argmax()]; par.append(('del_i', np.array([[a[0] + .0015, a[1] - .036], [a[0] + .0085, a[1] - .036], [a[0] + .0070, a[1] - .006], [a[0] + .0025, a[1] - .006]]), 3)); G.parches = par   # and its tab
    def goma(G, M):
        n = np.array(list(G.p))[M['pz']]; c = M['V'][M['TV']].mean(1); o = np.ones((len(n), 2))
        for k in G.p:
            m = np.flatnonzero(n == k); man = k[:5] == 'manga'; d, _ = cerca(np.asarray(dict(G.p[k].b)['puno' if man else 'bajo']), c[m]); o[m, 0] = np.interp(d, [0, .014, .030, .050, .052], [.72, .66, .60, .60, 1]) if man else np.where(d < .036, .86, 1)
        return o
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cuello']] for s in 'id' for n in ('del', 'esp')])); return i, X[i], .7
    def punos(G, M, X, C):   # the cuffs stay where they are put, and the length to spare gathers above them
        A = np.zeros_like(X); i = []
        for s in 'id':
            for n in ('manga', 'mangab'): k = f'{n}_{s}'; e = np.asarray(M['I'][k, 'puno']); w = M['W'][e]; A[w] = G.p[k].pone(M['V'][e]); i.append(w)
        i = np.unique(np.concatenate(i)); return i, Horma(C, sin=()).pega(A[i], .006), .6     # close round the hand: an open rim makes the game hide skin beyond it
    def relieve(G, k, P):
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}; man = k[:5] == 'manga'; a = .050 if man else .036; d, t = cerca(b['puno' if man else 'bajo'], P); h = canales(d, t, a, .0046, .0008); fuera = d > a + .004
        for e in ('costado', 'hombro', 'cos_d', 'sisa_a', 'sisa_b', 'copa_d', 'copa_e'): # each seam is turned to one side and stitched
            if e in b: d, t = cerca(b[e], P); q = 1 if k[:3] == 'del' or e in ('cos_d',) else 0; h = h + fuera * (q * (.0008 / (1 + np.exp(np.clip((d - .0075) / .0006, -40, 40))) + puntada(d, t, .0055)) - .0005 * np.exp(-(d / .0013) ** 2))
        if k[:3] == 'del':
            d, t = cerca(b['centro'], P); h = h + np.where(d < .0046, .0010 * np.sign(np.sin(t / .0030 * np.pi + (k == 'del_d') * np.pi)), 0) + .0016 * suave(.0052, .0060, d) * suave(.0300, .0288, d) + puntada(d, t, .0095) + puntada(d, t, .0270)   # teeth of the zip, and the flap of cloth beside it
            x, y = np.abs(P[:, 0]), P[:, 1]; c = .120 + (y - .115) * -.16; q, e = caja(x - c, y, -.0095, .0095, .070, .185, .003); h = h + .0016 * q + puntada(e, y, .0030) * (q > .5) - .0012 * np.exp(-((x - c + .0095) / .0011) ** 2) * suave(.070, .076, y) * suave(.185, .179, y)   # slanting pocket with its welt
        return h
    G.meta = dict(capas=['espe_pantalon', 'espe_camiseta'], color=(.55, .30, .03), dobladillo=[], cae=200, propio0=True, tope0=.008, goma=goma, sujeto=[sujeto, punos], sobre=.0035, relieve=relieve, etapas=[dict(h=.017), dict(h=.011), dict(h=.0060)], clase='fija', orden=2, telas=[tj(('lona', AMARILLO)), tj(('saten', PLATA)), tj(('punto', FLUOR)), tj(('saten', '3a3a3e')), tj(('canale', 'b0761c'))], capa=0); return G


def capucha(C):
    """the hood, let down (after the friar's, prendas/fraile.py): sewn along the V, its front edges lie on the chest like a wide collar; it stands a little round the neck, turns over and hangs behind"""
    G = Prenda('espe_capucha'); H = Horma(C); R = corte_(C); B = pasos(np.vstack([R.L['cuello_d'], R.L['cuello_e'][::-1][1:]]), 160); nu, nv = 44, 20; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; f = np.linspace(0, 1, nu + 1); B = np.stack([np.interp(f, l / l[-1], B[:, k]) for k in range(3)], 1); B[-1, 0] = 0; up = np.array([0, 1., 0]); un = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
    n = un(H.pega(B, .06) - H.pega(B, .01)); T = un(np.gradient(B, axis=0)); e = un(np.cross(n, T)); e *= np.sign((e * (B - B.mean(0))).sum(1).mean())   # n: off the body; e: away from the neck, along the body
    for q in (n, e):
        for _ in range(8): q[1:-1] = .5 * q[1:-1] + .25 * (q[2:] + q[:-2])
    n[-1, 0] = e[-1, 0] = 0; n, e = un(n), un(e); s = .75 * suave(.25, .60, f)[:, None]; S = un(n * (1 - s) + up * s)
    w = .012 + .026 * suave(0, .34, f) + .078 * suave(.68, .90, f); st = .030 + .006 * suave(.10, .75, f); k = nv; bolsa = .008 + .026 * suave(.70, .88, f); cl = lambda P: .020 + .034 * suave(1.475, 1.33, P[:, 1]) * suave(-.02, -.11, P[:, 2])   # how far off the body the jacket below reaches: it stands off the hollow of the back. A hood begun inside it is thrown up in a ball
    ro = .0085; pa = (st - ro)[:, None]; arco = lambda g: B + S * pa + S * ro * np.sin(g) + e * ro * (1 - np.cos(g))     # up from the seam, over a round edge, and down outside
    filas = [B - n * .004 + e * .001, B + S * pa * .30, B + S * pa * .68, *[arco(g) for g in np.radians([0, 45, 90, 135, 180])], B + S * pa * .45 + e * (2 * ro + .006), B + S * pa * .2 + e * (2 * ro + .012)]; cr = 5; de_ = (1 - suave(.55, .78, f))[:, None]
    for j, m in ((-3, .006), (-2, .004), (-1, .006)): q = filas[j]; filas[j] = q + (H.aparta(q, cl(q) + m) - q) * de_
    # (the hollow behind the roll stays above the jacket, or the hood goes into it and comes out again in teeth)
    n0 = len(filas) - 1 + round(.30 * k); p = filas[-1]; t = un(e * .75 - S * .5)
    for i in range(k):
        t = un(.76 * t + .24 * un(np.array([0, -1., 0]) * suave(.3, .7, f)[:, None] + e * (1 - suave(.3, .7, f)[:, None]) - n * .3)); q = p + t * (w / k)[:, None]; q = H.aparta(q, cl(q) + .010 + .6 * bolsa * np.sin(np.pi * min(1, (i + 1) / k)) * np.minimum(1, i / 4)); t = un(q - p)
        for _ in range(6): t[1:-1] = .5 * t[1:-1] + .25 * (t[2:] + t[:-2]); t[-1] = t[-2] * [0, 1, 1]
        t = un(t); p = p + t * (w / k)[:, None]; p[-1, 0] = 0; p[:, 0] = np.maximum(p[:, 0], 0); filas.append(p)
    cb = len(filas) + 1; fo = p.copy(); ab = un(t); de = un(H.pega(fo, .05) - H.pega(fo, .01)); g = .5 * (np.linalg.norm(fo - H.pega(fo, cl(fo)), axis=1))[:, None]   # the bag: at the bottom the cloth turns in and goes up again under itself
    for a in np.radians([50, 100, 150]): q = fo - de * g * (1 - np.cos(a)) + ab * g * np.sin(a) * .8; q[-1, 0] = 0; filas.append(q)
    for j in range(1, 8): q = filas[-1] - ab * (w * .075)[:, None]; q = H.pega(q, cl(q)); q[-1, 0] = 0; q[:, 0] = np.maximum(q[:, 0], 0); filas.append(q)
    # three pieces, joined along the two edges where it folds, round the neck and at the bottom of the bag: the light meshes have points all along them, and they do not show saw teeth
    pz = {}; med = lambda P, a, b: dict(P=P, v=Parche([(a, P[0])], [('nuca', P[:, -1])], [(b, P[-1])], [('frente', P[:, 0])], nu, len(P) - 1, puntos=P).hilo('medio'))
    for q in filas: q[-1, 0] = 0
    pz['tira'], pz['capucha'], pz['vuelta'] = med(np.stack(filas[:cr + 1])[::-1], 'borde', 'cuello'), med(np.stack(filas[cr:cb + 1])[::-1], 'bajo', 'borde'), med(np.stack(filas[cb:])[::-1], 'filo', 'bajo')
    for a, z in pz.items():
        z['Y'] = z['v'].Y.reshape(len(z['P']), nu + 1, 2); print('  ', z['v'].informe(a))
        for q, m in (('i', 1), ('d', -1)): z['v'].pieza(G, f'{a}_{q}', 'chubasquero', m)
        G.cose(f'{a}_i.nuca', f'{a}_d.nuca')
    for q in 'id': G.cose(f'tira_{q}.borde', f'capucha_{q}.borde'); G.cose(f'capucha_{q}.bajo', f'vuelta_{q}.bajo')
    Y = pz['capucha']['Y']; G.vista = pz; l0 = len(Y) - 1 - (n0 - cr); G.linea = Y[l0]; arriba = np.vstack([G.linea, Y[l0:, -1], Y[-1, ::-1], Y[l0:, 0][::-1]]); lado = lambda k: np.array([-1 if k.endswith('_d') else 1, 1])
    def sujeto(G, M, X, C):   # the roll round the neck is held; the rest falls from it
        no = list(G.p); t = np.zeros(len(M['V']), bool)
        for i, k in enumerate(no): v = np.unique(M['TV'][M['pz'] == i]); t[v] = True if k[:4] == 'tira' else False if k[:4] == 'vuel' else dentro(M['V'][v] * lado(k), arriba)
        A = np.vstack([G.p[k].pone(M['V'][o:o + m]) for k, (o, m) in M['of'].items()]); w = M['W']; A = np.stack([np.bincount(w, A[:, j]) for j in range(3)], 1) / np.bincount(w)[:, None]     # at its true place: X comes from the coarser cloth of the stage before
        i = np.unique(w[t]); return i, A[i], 1.
    def largos(P, Y, m):   # how much longer each bit is in the shape wanted than laid flat
        from scipy.spatial import cKDTree
        d = lambda A: (((A[:-1, 1:] - A[:-1, :-1]) + (A[1:, 1:] - A[1:, :-1])) / 2, ((A[1:, :-1] - A[:-1, :-1]) + (A[1:, 1:] - A[:-1, 1:])) / 2); (a, b), (u, w_) = d(P), d(Y); D = u[..., 0] * w_[..., 1] - u[..., 1] * w_[..., 0]; D = np.where(np.abs(D) < 1e-9, 1e-9, D); fx = (a * w_[..., 1:] - b * u[..., 1:]) / D[..., None]; fy = (b * u[..., :1] - a * w_[..., :1]) / D[..., None]; S = np.stack([np.linalg.norm(fx, axis=-1), np.linalg.norm(fy, axis=-1)], -1)
        for _ in range(2): S[1:-1] = .5 * S[1:-1] + .25 * (S[2:] + S[:-2]); S[:, 1:-1] = .5 * S[:, 1:-1] + .25 * (S[:, 2:] + S[:, :-2])
        c = (Y[:-1, :-1] + Y[1:, 1:] + Y[:-1, 1:] + Y[1:, :-1]) / 4; return S.reshape(-1, 2)[cKDTree(c.reshape(-1, 2)).query(m)[1]].clip(.70, 1.45)
    def goma(G, M):   # a hood is cut from curved pieces with darts; here each bit of the flat cloth gets the length it has in the shape wanted, or the edge pulls the bag up from the back
        c = M['V'][M['TV']].mean(1); o = np.ones((len(c), 2))
        for i, k in enumerate(G.p): m = M['pz'] == i; z = pz[k[:-2]]; o[m] = largos(z['P'], z['Y'], c[m] * lado(k))
        print('   lengths given to the hood, 1/50/99 %:', np.percentile(o, [1, 50, 99], axis=0).round(2).tolist()); return o
    def relieve(G, k, P):   # the channel of the cord, the seam behind
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}; h = np.zeros(len(P))
        if 'capucha' in k: d, t = cerca(G.linea * lado(k), P); h = .0009 * suave(.0125, .0110, d) + puntada(d, t, .0095) - .0007 * np.exp(-((d - .0120) / .0012) ** 2)
        d, t = cerca(b['nuca'], P); return h - .0005 * np.exp(-(d / .0013) ** 2) + puntada(d, t, .0055)
    def dens(k):   # finer where it turns over round the neck
        if k[:4] == 'tira': return lambda Q: np.full(len(Q), .42)
        if k[:4] == 'vuel': return lambda Q: np.ones(len(Q))
        return lambda Q: np.where(dentro(Q * lado(k), arriba), .42, .42 + .58 * suave(.002, .035, cerca(np.vstack([arriba, arriba[:1]]), Q * lado(k))[0]))
    G.meta = dict(capas=['espe_camiseta', 'espe_jaco'], color=(.55, .30, .03), dobladillo=[], goma=goma, sujeto=[sujeto], sobre=.005, propio0=True, tope0=.009, cae=200, relieve=relieve, etapas=[dict(h=.014), dict(h=.009), dict(h=.0062)], telas=[tj(('lona', AMARILLO))], capa=1, dens=dens); return G



# ---- the files of the game
PARCHES = ((-.085, 1.30, .062, 0), (.09, 1.29, .075, 0), (.092, 1.13, .05, 0), (-.095, 1.125, .055, 0), (0, 1.30, .15, 1), (-.09, 1.13, .07, 1), (.09, 1.12, .06, 1))   # where js/people.js lays her badges: across, height, width, behind


def lisa(n):
    """under a badge the cloth keeps the bend of the body and loses its folds, as if the badge were sewn on"""
    import os, sys; f = f"{sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']}/{n}.npz"; q = dict(np.load(f)); X = q['X'].astype(float); no = [str(k) for k in q['piezas']]; tr = lambda z: np.unique(q['T'][np.isin(q['pz'], [i for i, k in enumerate(no) if k[2:5] == z])])
    for x, y, w, de in PARCHES:
        y *= .962   # K.k of js/people.js: her height
        i = tr('esp' if de else 'del'); r = w / 2 + .010; i = i[np.hypot(X[i, 0] - x, X[i, 1] - y) < r * 1.5]; P = X[i]; c = P.mean(0); e = np.linalg.svd(P - c, full_matrices=False)[2]; u, v, h = ((P - c) @ e.T).T; A = np.c_[u * 0 + 1, u, v, u * u, u * v, v * v]; k = np.linalg.lstsq(A, h, rcond=None)[0]; d = A @ k - h; X[i] += np.outer(d * suave(r * 1.5, r, np.hypot(P[:, 0] - x, P[:, 1] - y)), e[2]); print(f'   badge at {x} {y}: folds of up to {np.abs(d).max() * 1000:.1f} mm smoothed')
    q['X'] = X.astype(q['X'].dtype); np.savez(f, **q)


def cuelga(G, F, C):
    """hood and jacket hang from the back and the shoulders: with the weights of the neck the hood would rise behind each time she bows her head"""
    from hace import pesos_cuerpo
    W = pesos_cuerpo(G, F, C); n = {q: i for i, q in enumerate(C.nombres)}; k = suave(.055, .100, np.linalg.norm((F.X - C.J['Neck'])[:, [0, 2]], axis=1)); a, b = n['Bip01_Neck'], n['Bip01_Spine2']; W[:, b] += W[:, a] * k; W[:, a] *= 1 - k
    for s in 'LR':   # the end of the cuff lies on the hand, and goes with it when it bends
        h = C.J[f'{s}_Hand']; d = h - C.J[f'{s}_Forearm']; d = d / np.linalg.norm(d); l = (F.X - h) @ d; k = .75 * suave(-.004, .032, l) * (np.linalg.norm(F.X - h, axis=1) < .11); a, b = n[f'Bip01_{s}_Forearm'], n[f'Bip01_{s}_Hand']; W[:, b] += W[:, a] * k; W[:, a] *= 1 - k
    return W


def gasto_ropa(G):
    """the trousers: seams, thighs, knees and pocket mouths darker"""
    ola = lambda P: .5 + .5 * np.sin(P[:, 0] * 47 + 2.1 * np.sin(P[:, 1] * 31)) * np.sin(P[:, 1] * 39 + 1.7 * np.sin(P[:, 0] * 29)); g = lambda d, a: np.exp(-(d / a) ** 2)
    def f(k, P):
        o = np.zeros(len(P))
        if k[2:6] not in ('del_', 'tra_') or 'fuera' not in dict(G.p[k].b): return 1 - o
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}; z = ola(P); y = P[:, 1]; top = b['fuera'][:, 1].max(); de = k[2:5] == 'del'; d, _ = cerca(b['fuera'], P)
        for e in ('fuera', 'entre', 'tiro'): q, _ = cerca(b[e], P); o = np.maximum(o, .22 * g(q, .004) + (.05 + .12 * z) * g(q, .022))
        q, _ = cerca(b['bajo'], P); o = np.maximum(o, (.10 + .16 * z) * suave(.075, .010, q)); w = .092 if de else .070
        o = np.maximum(o, (.12 + .16 * z) * g(y - (top - .312), .012) * suave(w + .012, w - .004, d))
        if de: o = np.maximum(o, (.08 + .24 * z) * g(y - (top - .60), .075))
        else: o = np.maximum(o, (.12 + .16 * z) * g(y - (top - .113), .010) * suave(.055, .065, d) * suave(.195, .185, d))
        return 1 - o
    return f


def gasto(G):
    """wear and grime: darker along the seams, at the cuffs and the hem, on the elbows, at the pockets and beside the zip"""
    ola = lambda P: .5 + .5 * np.sin(P[:, 0] * 61 + 2.1 * np.sin(P[:, 1] * 43)) * np.sin(P[:, 1] * 57 + 1.7 * np.sin(P[:, 0] * 39)); g = lambda d, a: np.exp(-(d / a) ** 2)
    def f(k, P):
        b = {n: np.asarray(q, float) for n, q in G.p[k].b}; o = np.zeros(len(P)); z = ola(P); n = k[2:]
        for e, q in b.items():
            if e in ('costado', 'hombro', 'cos_d', 'cos_t', 'sisa_a', 'sisa_b', 'copa_d', 'copa_e', 'nuca'): d, _ = cerca(q, P); o = np.maximum(o, .20 * g(d, .004) + (.05 + .12 * z) * g(d, .020))
        if 'puno' in b: d, _ = cerca(b['puno'], P); o = np.maximum(o, (.18 + .18 * z) * suave(.075, .010, d)); o = np.maximum(o, (.10 + .20 * z) * g(d - .305, .055))
        if 'bajo' in b: d, _ = cerca(b['bajo'], P); o = np.maximum(o, (.10 + .16 * z) * suave(.060, .008, d))
        if 'centro' in b: d, _ = cerca(b['centro'], P); o = np.maximum(o, (.06 + .14 * z) * g(d, .022)); x, y = np.abs(P[:, 0]), P[:, 1]; o = np.maximum(o, (.10 + .18 * z) * g(x - (.120 + (y - .115) * -.16), .020) * suave(.050, .080, y) * suave(.205, .175, y))
        if 'borde' in b: d, _ = cerca(b['borde'], P); o = np.maximum(o, (.08 + .14 * z) * g(d, .012))
        return 1 - o
    return f


def chaqueta(C):
    """jacket and hood"""
    from remata import une
    G = une('espe_chaqueta', [jaco(C), capucha(C)]); lisa(G.n); G.meta.update(orden=2, sin_costura=[f'b_{a}_{q}.{b}' for a, b in (('tira', 'borde'), ('capucha', 'borde'), ('capucha', 'bajo'), ('vuelta', 'bajo')) for q in 'id'], pesos=cuelga, gasto=gasto(G), niveles=[(.014, .026), (.028, .052), (.075, .15)]); return G


def ropa(C):
    """socks, trousers and top: only what the jacket lets see"""
    from remata import une
    G = une('espe_ropa', [medias(C), pantalon(C), camiseta(C)]); G.meta['gasto'] = gasto_ropa(G); G.meta['clase'] = 'cuerpo'; return G   # not 'fija': js/ropa.js takes a fixed garment from below the knee to the neck for a whole dress with stockings, and clears the boots


def remata_(d):
    """as prendas/remata.py; but the bands take only the points they need for the size of the mesh below, and bend with it: each of their points shares the bones of the triangle it lies on"""
    import json, remata; from cuerpo import cerca as sobre; rel = remata.relleno

    def ralo(P, h):
        if h < .02: return rel(P, min(h, .0065))
        P = np.asarray(P, float); h = .026 if h < .1 else .07; a, b = P - np.roll(P, 1, 0), np.roll(P, -1, 0) - P; c = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))) > 40; k = np.flatnonzero(c)
        if len(k) < 3: return rel(P, h)
        Q = [pasos(np.vstack([P, P])[i:(j if j > i else j + len(P)) + 1], max(1, round(np.linalg.norm(np.diff(np.vstack([P, P])[i:(j if j > i else j + len(P)) + 1], axis=0), axis=1).sum() / h)))[:-1] for i, j in zip(k, np.roll(k, -1))]; return rel(np.vstack(Q), h)
    aj = remata.ajusta
    def ajusta(D, T, pz, q, i, debajo=False):   # where the hood folds sharply, neighbours are pushed out by very different amounts, and the edge gets teeth: there the push is shared among neighbours
        X = D['pos'].astype(float); o = aj(D, T, pz, q, i, debajo); no = open(d + '/piezas.txt').read().split(); h = np.isin(pz, [j for j, k in enumerate(no) if k[2:6] in ('tira', 'capu', 'vuel')])
        if not h.any(): return o
        v = D['pos'].astype(float) - X; g = np.unique(np.round(X / 2e-4).astype(int), axis=0, return_inverse=True)[1].ravel(); m = int(g.max()) + 1; med = lambda i, a: np.stack([np.bincount(i, a[:, k], m) for k in range(3)], 1) / np.maximum(np.bincount(i, minlength=m), 1)[:, None]; w = med(g, v); e = g[np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])]; e = np.vstack([e, e[:, ::-1]]); de = np.zeros(m, bool); de[g[h]] = True
        for _ in range((8, 4, 2)[i]): w[de] = (.4 * w + .6 * med(e[:, 0], w[e[:, 1]]))[de]
        v[h] = w[g[h]]; D['pos'] = (X + v).astype(np.float32); return o
    remata.ajusta = ajusta; remata.relleno = ralo; remata.remata(d); me = json.load(open(d + '/meta.json')); zo = lambda *c: [i for i, t in enumerate(me['telas']) if t['color'].lstrip('#').lower() in c]; tb = zo(BOLSA); tz = zo(PLATA, FLUOR) + tb   # the zones of the bands, and of the pocket
    for i in range(len(json.load(open(d + '/meta.json'))['niveles'])):
        lee = lambda k, t, n: np.fromfile(f'{d}/{i}_{k}.bin', t).reshape(-1, n); X, N, col, J, W, T = lee('pos', np.float32, 3), lee('nor', np.float32, 3), lee('col', np.uint8, 4), lee('jo', np.uint8, 4), lee('we', np.uint8, 4), lee('idx', np.uint32, 3).astype(int); cinta = np.isin(col[:, 2] // 16, tz)
        if not cinta.any(): continue
        t0 = T[~cinta[T].any(1)]; t, w, _ = sobre(X[cinta].astype(float), X.astype(float), t0); n = int(J.max()) + 1; S = np.zeros((len(X), n)); np.add.at(S, (np.repeat(np.arange(len(X)), 4), J.ravel()), W.ravel() / 255.); o = (S[t0[t]] * w[..., None]).sum(1); k = np.argsort(-o, 1)[:, :4]; q = np.take_along_axis(o, k, 1); q = np.round(q / q.sum(1, keepdims=True) * 255); q[:, 0] += 255 - q.sum(1); J[cinta], W[cinta] = k, q
        X[cinta] += N[cinta] * (.0005, .0012, .0012)[min(i, 2)]; q = np.isin(col[:, 2] // 16, tb)
        b = T[(cinta & ~q)[T].all(1)]; f = np.flatnonzero(~cinta); hondo = (.0008, .0060, .008)[min(i, 2)]
        for _ in range(2 if len(b) else 0):   # and the cloth under them goes in: a light mesh has long triangles, and they would come through
            t, w, _d = sobre(X[f].astype(float), X.astype(float), b); y = (X[b[t]] * w[..., None]).sum(1); n = (N[b[t]] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; v = X[f] - y; h = (v * n).sum(1); m = (np.linalg.norm(v - h[:, None] * n, axis=1) < .001) & (h > -hondo) & (h < .02); X[f[m]] -= (n * (h + hondo)[:, None])[m]
        if len(b): print(f'   level {i}: {int(m.sum())} points of the cloth still above {hondo * 1e3:.1f} mm under a band')
        if q.any():   # the pocket stands off for the telephone, open above, and goes with the hip, as the telephone does
            U = lee('uv1', np.float32, 2)[q]; a, b = U.min(0), U.max(0); u, v = np.abs(2 * (U[:, 0] - a[0]) / (b[0] - a[0]) - 1), (U[:, 1] - a[1]) / (b[1] - a[1]); c = suave(1, .78, u) * suave(0, .17, v); X[q] += N[q] * (.0265 * c)[:, None]; t = T[q[T].all(1)]; n = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); M = np.zeros_like(X); [np.add.at(M, t[:, k], n) for k in range(3)]; s = np.sign((M[q] * N[q]).sum()); N[q] = s * M[q] / np.maximum(np.linalg.norm(M[q], axis=1, keepdims=True), 1e-12); N.tofile(f'{d}/{i}_nor.bin')
            pel = me['huesos'].index('Bip01_Pelvis'); o = np.zeros((len(X), len(me['huesos']))); np.add.at(o, (np.repeat(np.arange(len(X)), 4), J.ravel()), W.ravel() / 255.); o = o[q] * (1 - .8 * c[:, None]); o[:, pel] += .8 * c; k = np.argsort(-o, 1)[:, :4]; w = np.take_along_axis(o, k, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1); J[q], W[q] = k, w
        X.tofile(f'{d}/{i}_pos.bin'); J.tofile(f'{d}/{i}_jo.bin'); W.tofile(f'{d}/{i}_we.bin')


if __name__ == '__main__':
    import sys
    if sys.argv[1] == 'remata': remata_(sys.argv[2])
    else: siglo17.dibujo(globals(), *sys.argv[1:])
