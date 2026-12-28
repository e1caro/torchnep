"""What Don Juan wears: Spanish dress of about 1630. Ropilla (fitted, with eight short skirts and wings at the shoulder, a row of buttons in front) with the sleeves of the jubón,
breeches gathered at the waist and under the knee, silk stockings, falling linen collar and cuffs, short cape. Heights are those of the body at rest, metres."""
import numpy as np
from patron import *; from corte import *
try: from cose import TELAS
except ImportError: TELAS = {}   # only drawing the pattern
TELAS['ropilla'] = dict(peso=.60, ku=2200, kv=2400, ks=700, b=(3.5e-4, 4.5e-4), mu=.5, g=.002)   # velvet on canvas with its lining
TELAS['media'] = dict(peso=.12, ku=170, kv=260, ks=80, b=(5e-6, 7e-6), mu=.5, g=.0008)               # knitted silk
TELAS['calzon'] = dict(peso=.40, ku=1100, kv=1400, ks=150, b=(3e-5, 4e-5), mu=.5, g=.0018)          # velvet with a thin lining
TELAS['pretina'] = dict(peso=.6, ku=3000, kv=3000, ks=1200, b=(6e-4, 6e-4), mu=.6, g=.0015)         # bands: waist and knee
TELAS['almidon'] = dict(peso=.20, ku=2400, kv=2400, ks=900, b=(2.4e-4, 2.4e-4), mu=.45, g=.0010)     # starched linen
TELAS['capa'] = dict(peso=.42, ku=1300, kv=1500, ks=200, b=(6e-5, 7e-5), mu=.45, g=.0022)              # velvet lined with satin
TELAS['jubon'] = dict(peso=.34, ku=1700, kv=1900, ks=330, b=(9e-5, 1.2e-4), mu=.45, g=.0016)      # lined silk: sleeves


N_BOTON = 13


def talle(C, H, d=.011, pico=1.045, lado=1.085, atras=1.092, hombro=.196, cuello=(.073, 1.546), pit=1.490, nuca=1.538):
    """the seams of a fitted body, person's left: shoulder and side seams lie towards the back, the waist dips to a point in front"""
    L = {}; l = lambda p, n=40, s=d: H.linea(p, s, n); hc, ht = (cuello[0], cuello[1], -.022), (hombro, 1.470, -.056); ax = (.170, 1.305, -.012); ci = (.150, lado, -.052); pi, nu = (0, pit, .09), (0, nuca, -.10)
    L['cuello_d'] = l([pi, (.045, pit + .009, .075), (.072, pit + .034, .035), hc]); L['cuello_e'] = l([nu, (.040, nuca + .002, -.092), (.066, nuca + .008, -.062), hc]); L['hombro'] = l([hc, (.135, 1.512, -.045), ht])
    L['sisa_d'] = l([ht, (.182, 1.44, .012), (.158, 1.385, .058), (.158, 1.335, .052), ax], 60); L['sisa_e'] = l([ht, (.184, 1.43, -.085), (.168, 1.37, -.098), (.166, 1.325, -.068), ax], 60)
    L['costado'] = l([ci, (.155, 1.19, -.045), ax]); L['centro_d'] = l([(0, pico, .14), (0, 1.2, .14), (0, 1.36, .13), pi]); L['centro_e'] = l([(0, atras, -.11), (0, 1.25, -.11), (0, 1.42, -.12), nu])
    L['talle_d'] = l([(0, pico, .14), (.06, pico + .012, .14), (.115, lado - .012, .09), ci]); L['talle_e'] = l([(0, atras, -.11), (.07, atras, -.10), ci])
    for a, b in (('cuello_d', 'cuello_e'), ('sisa_d', 'sisa_e')): m = (L[a][-1] + L[b][-1]) / 2; L[a][-1] = L[b][-1] = m   # corners that several lines share
    for a, i, b, j in (('hombro', 0, 'cuello_d', -1), ('hombro', -1, 'sisa_d', 0), ('sisa_e', 0, 'sisa_d', 0), ('costado', -1, 'sisa_d', -1), ('talle_d', -1, 'costado', 0), ('talle_e', -1, 'costado', 0), ('talle_d', 0, 'centro_d', 0), ('talle_e', 0, 'centro_e', 0), ('cuello_d', 0, 'centro_d', -1), ('cuello_e', 0, 'centro_e', -1)): L[a][i] = L[b][j]
    return L


def faldilla(H, L, a, b, largo_, abre, solapa, capa, d=.012, nu=14, nv=12):
    """one of the short skirts under the waist: hangs from the part a..b of a waist line, opens outwards, laps over its neighbours (capa: how far its two edges stand off, metres)"""
    T = tramo(L, a, b); T = pasos(T, nu); c = np.gradient(T, axis=0); c[:, 1] = 0; c /= np.linalg.norm(c, axis=1, keepdims=True); n = np.c_[-c[:, 2], 0 * c[:, 1], c[:, 0]]; n *= np.sign((n * (T - [0, 0, -.01])).sum(1))[:, None]; v = np.linspace(1, 0, nv + 1); u = np.linspace(0, 1, nu + 1); P = np.zeros((nv + 1, nu + 1, 3))
    for i, q in enumerate(v): # q: 0 at the waist, 1 at the hem
        s = q * largo_; o = (capa[0] + (capa[1] - capa[0]) * u) * min(1, q * 3); X = T + np.array([0, -1., 0]) * s * np.cos(abre) + n * (s * np.sin(abre)) + c * (np.where(u < .5, -solapa[0], solapa[1]) * np.abs(u * 2 - 1) * q)[:, None]; X = H.aparta(X, d) if q > 0 else X; P[i] = X + n * o[:, None]
    P = P if (T[-1] - T[0]) @ np.cross([0, 1., 0], n[nu // 2]) > 0 else P[:, ::-1]; return P


def pliega(P, n, veces, fase=0.):
    """folds begun: each row of a sheet (rows v, columns u) becomes a wave of n folds, as deep as its cloth needs when it is `veces` times wider than the place it has (one number per row)"""
    z = np.linspace(0, 2 * np.pi, 181); w = np.linspace(0, 1, P.shape[1]); T = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1); dv, du = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True); o = P.copy()
    for i, r in enumerate(np.broadcast_to(veces, len(P))):
        lo, hi = 0., 6.
        for _ in range(30): m = (lo + hi) / 2; k = np.sqrt(1 + (m * np.cos(z)) ** 2).mean(); lo, hi = (m, hi) if k < r else (lo, m)
        o[i] += N[i] * (lo * T[i] / (2 * np.pi * n) * (np.sin(2 * np.pi * n * w + fase) + .8 * np.clip(np.minimum(w, 1 - w) * 8, 0, 1)))[:, None]
    return o


def calzon(C):
    """breeches: two pieces to each leg, half as wide again as the waist and gathered into its band, full over the thigh, gathered again into a band under the knee"""
    G = Prenda('donjuan_calzon'); H = Horma(C, veces=40); yw, yr = .996, .452; ab = lambda y: .010 + .032 * suave(yr - .02, yr + .15, y) * suave(.99, .82, y); nv, nu = 44, 26
    def linea(pts, d=None, k=60): q = pasos(curva(np.array(pts, float)), k); return pasos(H.pega(q, ab(q[:, 1]) if d is None else d), k)
    fuera_ = linea([(.172, yw, 0), (.18, .9, .01), (.18, .75, .012), (.17, .6, .010), (.166, .52, .006), (.158, yr, .004)][::-1]); entre = np.array([.009, .735, .022]); ent = pasos(curva(np.array([[.0515, yr, .004], [.036, .56, .010], [.018, .66, .018], entre])), 60); ent[1:-1, 0] -= .006 * np.sin(np.pi * np.linspace(0, 1, 59)); ent[:, 0] = np.maximum(ent[:, 0], .004)
    cd = np.array([[.004, .742, .075], [0, .80, .125], [0, .90, .136], [0, yw, .140]]); ce = np.array([[.004, .742, -.045], [0, .80, -.092], [0, .90, -.106], [0, yw, -.106]]); cd, ce = [np.vstack([entre, pasos(H.pega(pasos(curva(q), 40), .010), 40)]) for q in (cd, ce)]
    for q in (cd, ce): q[1:, 0] = np.maximum(0, .006 * (1 - suave(.735, .79, q[1:, 1])))
    def aro(y, a, b, sg, d): # half a ring at a height, from the point a (inner) to b (outer), in front (sg 1) or behind
        t = np.linspace(0, np.pi / 2, 40); q = np.c_[b[0] + (a[0] - b[0]) * np.cos(t) ** 1.2, np.full(40, y), a[2] + (b[2] - a[2]) * np.sin(t)]; q = pasos(q, 40); q[1:-1, 2] += sg * .05 * np.sin(np.pi * np.linspace(0, 1, 41)[1:-1]); q = H.pega(q, d); q[0], q[-1] = a, b; return pasos(q, 40)
    piezas = {}
    for n, sg, ce_ in (('del', 1, cd), ('tra', -1, ce)): # seen from outside the front runs from the front seam to the side seam, the back from the side seam to the back seam
        lad = [('entre', ent), ('tiro', ce_)]; bj, al = aro(yr, ent[0], fuera_[0], sg, .007), aro(yw, ce_[-1], fuera_[-1], sg, .010); i = ([('banda', bj)], [('fuera', fuera_)], [('cintura', al)], lad) if sg > 0 else ([('banda', bj[::-1])], lad, [('cintura', al[::-1])], [('fuera', fuera_)]); Q = Parche(*i, nu, nv, plano=False).P; u = np.linspace(0, 1, nu + 1)[1:-1][None]; u = u if sg > 0 else 1 - u
        for _ in range(30): me = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4; y = me[..., 1]; d = ab(y) * suave(-.12, .30, u) + .012 * np.exp(-((y - yr - .05) / .04) ** 2); Q[1:-1, 1:-1] = H.pega(me.reshape(-1, 3), d.ravel()).reshape(me.shape)
        v = np.linspace(0, 1, nv + 1); an = 1.12 + .42 * np.exp(-(v / .13) ** 2) + (.14 if sg > 0 else .36) * np.exp(-((1 - v) / .16) ** 2); p = Parche(*i, nu, nv, puntos=Q).hilo('medio'); W0 = pliega(Q, 5, an); c0 = np.repeat(p.Y[p.i][:, nu // 2, 0], nu + 1); p.deforma(lambda u, v, x, y: (c0 + (x - c0) * np.repeat(an, nu + 1), y * 1.03)); W0[:, 0], W0[:, -1] = Q[:, 0], Q[:, -1]; p.X = W0.reshape(-1, 3); piezas[n] = p
    d, t = piezas['del'], piezas['tra']; cw = np.vstack([pasos(d.P[-1], 16), pasos(t.P[-1], 16)[1:]]); kn = np.vstack([pasos(d.P[0], 12), pasos(t.P[0], 12)[1:]])
    def cinta(P0, alto_, dw, m): # a band, its joining side split where the side seam falls
        P = np.stack([P0 + np.array([0, 1., 0]) * alto_ * z for z in (0, .5, 1)]); P[1:] = H.pega(P[1:].reshape(-1, 3), dw).reshape(P[1:].shape) if dw else P[1:]; return P
    Pw = cinta(cw, .030, .008, 16); Pw[:, 0, 0] = Pw[:, -1, 0] = 0; w = Parche([('a_d', Pw[0][:17]), ('a_t', Pw[0][16:])], [('nuca', Pw[:, -1])], [('alto', Pw[-1])], [('frente', Pw[:, 0])], 32, 2, puntos=Pw).hilo('medio')
    Pk = cinta(kn, -.028, .004, 12)[::-1]; k = Parche([('bajo', Pk[0])], [('fin', Pk[:, -1])], [('a_d', Pk[-1][:13]), ('a_t', Pk[-1][12:])], [('ini', Pk[:, 0])], 24, 2, puntos=Pk).hilo('medio')
    for n, p in (('front leg', d), ('back leg', t), ('waistband', w), ('knee band', k)): print('  ', p.informe(n))
    G.vista = dict(delante=d, detras=t, w=w, k=k)
    for s, m in (('i', 1), ('d', -1)):
        d.pieza(G, f'del_{s}', 'calzon', m); t.pieza(G, f'tra_{s}', 'calzon', m); w.pieza(G, f'pret_{s}', 'pretina', m); k.pieza(G, f'rod_{s}', 'pretina', m)
        for a, b in (('del_%s.fuera', 'tra_%s.fuera'), ('del_%s.entre', 'tra_%s.entre'), ('pret_%s.a_d', 'del_%s.cintura'), ('pret_%s.a_t', 'tra_%s.cintura'), ('rod_%s.a_d', 'del_%s.banda'), ('rod_%s.a_t', 'tra_%s.banda'), ('rod_%s.ini', 'rod_%s.fin')): G.cose(a % s, b % s)
    for a in ('del_%s.tiro', 'tra_%s.tiro', 'pret_%s.nuca', 'pret_%s.frente'): G.cose(a % 'i', a % 'd')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', e]] for s in 'id' for n, e in (('pret', 'alto'), ('rod', 'bajo'))])); return i, X[i], 1.
    G.meta = dict(capas=['donjuan_medias'], color=(.20, .012, .03), dobladillo=[], propio0=True, tope0=.006, cae=160, sujeto=[sujeto], etapas=[dict(h=.014), dict(h=.010), dict(h=.007)]); return G


def medias(C):
    """stockings of knitted silk, a seam behind, a little long so that they wrinkle at the ankle"""
    G = Prenda('donjuan_medias'); ya, yb = .100, .555; nv, nu = 60, 28; y = ya + (yb - ya) * np.linspace(0, 1, nv + 1); P = np.stack([pasos(anillo_pierna(q, np.linspace(-np.pi, np.pi, 90), .0016), nu) for q in y]); p = Parche([('pie', P[0])], [('cos_b', P[:, -1])], [('alto', P[-1])], [('cos_a', P[:, 0])], nu, nv, puntos=P).hilo('medio'); print('  ', p.informe('stocking'))
    l_ = np.ptp(p.Y[:, 1]); p.deforma(lambda u, v, x, y: (x * .955, y * .955 - .004 * suave(.30, .0, v))); G.vista = dict(media=p)
    for s, m in (('i', 1), ('d', -1)): p.pieza(G, f'media_{s}', 'media', m); G.cose(f'media_{s}.cos_a', f'media_{s}.cos_b')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'media_{s}', e]] for s in 'id' for e in ('alto', 'pie')])); return i, X[i], 1.
    G.meta = dict(capas=[], color=(.05, .008, .015), dobladillo=[], sujeto=[sujeto], etapas=[dict(h=.014), dict(h=.008), dict(h=.0055)]); return G


def manga_(C, L): return Manga(C, L['sisa_d'], L['sisa_e'], [(0, .078), (.2, .082), (.35, .077), (.5, .069), (.7, .057), (.88, .045), (1, .040)], H=Horma(C, sin=()), d=.007)


def cerca(q, P, paso=.0008):
    """distance from each point of the pattern to the line q, and how far along it"""
    from scipy.spatial import cKDTree
    q = np.asarray(q, float); n = max(4, int(np.linalg.norm(np.diff(q, axis=0), axis=1).sum() / paso)); r = pasos(q, n); D, i = cKDTree(r).query(P); return D, i * paso


def cordon(d, t, c=.0028, a=.0011):
    """a silk cord sewn along an edge, d from it"""
    return a * np.exp(-((d - c) / .0013) ** 2) * (1 + .35 * np.sin(2 * np.pi * (t / .0042 + d / .006)))


def cierre(linea, botones, solapa=.013, grueso=.0015):
    """relief of a buttoned front that is closed as a seam: the edge of the left front lies over the right one, with its stitching, and each button pulls the cloth a little. linea(y): the centre on the pattern of the left front"""
    def f(P, m):
        s = (P[:, 0] * m - linea(P[:, 1])) * m; d = np.abs(s); h = .00055 * np.exp(-(d / .0019) ** 2) - .0003 * np.exp(-((d - .006) / .004) ** 2)   # takes away the seam itself
        h += grueso / (1 + np.exp(np.clip(-(s + solapa) / .00045, -40, 40))) - .00035 * np.exp(-((s + solapa - .0035) / .0009) ** 2)
        for x, y in botones: u, v = s, P[:, 1] - y; h -= .0011 * np.exp(-(u / .011) ** 2 - (v / .007) ** 2); h += .0006 * np.exp(-(v / .0022) ** 2) * np.exp(-((np.abs(u) - .016) / .012) ** 2)
        return h
    return f


def ropilla(C):
    G = Prenda('donjuan_ropilla'); H = Horma(C); HB = Horma(C, sin=()); L = talle(C, H); no = .30, .34   # where the sleeve seams meet the armhole, front and back
    td, te = [tramo(L[k], 0, 2 * f) for k, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]; bd, be = [tramo(L[k], 2 * f, 1) for k, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]; wd, we = .47, .45
    # the fronts are sewn together down the middle, as if buttoned: two loose edges, one over the other, are thinner than what the falling cloth can keep apart. The edge on top is in the relief
    de = Parche([('tal1', tramo(L['talle_d'], 0, wd)), ('tal2', tramo(L['talle_d'], wd, 1))], [('costado', L['costado']), ('sisa_b', bd[::-1]), ('sisa_a', td[::-1])], [('cuello', L['cuello_d']), ('hombro', L['hombro'])], [('centro', L['centro_d'])], nu=30, d=.011, H=H).hilo('izq')
    es = Parche([('tal3', tramo(L['talle_e'], 1, we)), ('tal4', tramo(L['talle_e'], we, 0))], [('centro', L['centro_e'])], [('hombro', L['hombro'][::-1]), ('cuello', L['cuello_e'][::-1])], [('costado', L['costado']), ('sisa_b', be[::-1]), ('sisa_a', te[::-1])], d=.011, H=H).hilo('der')
    M = manga_(C, L); so = M.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); ba = M.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
    for p in (so, ba): p.deforma(lambda u, v, x, y: (x, y * 1.06))
    # skirts: each laps over the one behind it
    F = {}; S = [('tal1', L['talle_d'], 0, wd, .150, .16), ('tal2', L['talle_d'], wd, 1, .145, .24), ('tal3', L['talle_e'], 1, we, .140, .26), ('tal4', L['talle_e'], we, 0, .140, .22)]
    for i, (n, W, a, b, l, ab) in enumerate(S): P = faldilla(H, W, a, b, l, ab, (0 if i == 0 else .020, .020 if i < 3 else 0), (.000 if i == 0 else -.001, .007 if i < 3 else 0)); P[-1] = pasos(tramo(W, a, b), P.shape[1] - 1); F[n] = Parche([('bajo', P[0])], [('filo_t', P[:, -1])], [('alto', P[-1])], [('filo_d', P[:, 0])], P.shape[1] - 1, P.shape[0] - 1, puntos=P).hilo('medio')
    # wings: a crescent over the head of the sleeve
    f = np.r_[np.linspace(no[0], 0, 13), np.linspace(0, -no[1], 13)[1:]]; A = M.aro(f); ax = M.e[12] - M.e[0]; ax /= np.linalg.norm(ax); c0 = M.e[0]; o = A - c0; o -= (o @ ax)[:, None] * ax; o /= np.linalg.norm(o, axis=1, keepdims=True); w = .052 * np.clip(np.sin(np.pi * np.linspace(0, 1, 25)), 0, 1) ** .55 + .004; q = np.linspace(1, 0, 6); P = np.stack([HB.aparta(A + (ax * .90 + o * .42) * (w * z)[:, None], .010 * min(1, z * 4)) + o * (.004 * min(1, z * 4)) for z in q]); P[-1] = A
    al = Parche([('filo', P[0])], [('t', P[:, -1])], [('sisa_d', A[:13]), ('sisa_e', A[12:])], [('d', P[:, 0])], 24, 5, puntos=P).hilo('medio')
    # standing collar, stiff, a little closer above than below
    q = np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]); m = cuenta([('a', L['cuello_d']), ('b', L['cuello_e'])], 24); B = np.vstack([pasos(L['cuello_d'], m[0]), pasos(L['cuello_e'][::-1], m[1])[1:]]); cn = np.array([0, 0, -.004]); r = B - cn; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); P = np.stack([B + np.array([0, 1., 0]) * z * .046 - r * z * .006 for z in np.linspace(0, 1, 6)]); P[:, 0, 0] = 0; P[:, -1, 0] = 0; P[1:] = HB.aparta(P[1:].reshape(-1, 3), .006).reshape(P[1:].shape); P[:, 0, 0] = 0; P[:, -1, 0] = 0
    cu = Parche([('a_d', pasos(L['cuello_d'], m[0])), ('a_e', pasos(L['cuello_e'][::-1], m[1]))], [('nuca', P[:, -1])], [('alto', P[-1])], [('frente', P[:, 0])], 24, 5, puntos=P).hilo('medio')
    for n, p in (('front', de), ('back', es), ('upper sleeve', so), ('under sleeve', ba), ('wing', al), ('collar', cu), *F.items()): print('  ', p.informe(n))
    G.vista = dict(de=de, es=es, so=so, ba=ba, al=al, cu=cu, **F)
    for s, m in (('i', 1), ('d', -1)):
        de.pieza(G, f'del_{s}', 'ropilla', m); es.pieza(G, f'esp_{s}', 'ropilla', m); so.pieza(G, f'manga_{s}', 'jubon', m); ba.pieza(G, f'mangab_{s}', 'jubon', m); al.pieza(G, f'ala_{s}', 'ropilla', m); cu.pieza(G, f'cuello_{s}', 'cuello', m)
        for n, p in F.items():
            p.pieza(G, f'f{n}_{s}', 'ropilla', m)
        c = lambda a, b: G.cose(f'{a.split(".")[0]}_{s}.{a.split(".")[1]}', f'{b.split(".")[0]}_{s}.{b.split(".")[1]}')
        for a, b in (('del.costado', 'esp.costado'), ('del.hombro', 'esp.hombro'), ('manga.copa_d', 'del.sisa_a'), ('manga.copa_e', 'esp.sisa_a'), ('mangab.copa_d', 'del.sisa_b'), ('mangab.copa_e', 'esp.sisa_b'), ('manga.cos_d', 'mangab.cos_d'), ('manga.cos_t', 'mangab.cos_t'), ('ala.sisa_d', 'del.sisa_a'), ('ala.sisa_e', 'esp.sisa_a'), ('cuello.a_d', 'del.cuello'), ('cuello.a_e', 'esp.cuello'), ('ftal1.alto', 'del.tal1'), ('ftal2.alto', 'del.tal2'), ('ftal3.alto', 'esp.tal3'), ('ftal4.alto', 'esp.tal4')): c(a, b)
    G.cose('esp_i.centro', 'esp_d.centro'); G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('cuello_i.frente', 'cuello_d.frente'); G.cose('del_i.centro', 'del_d.centro')
    ce, cf = de.plano(L['centro_d']), dict(cu.bordes())['frente']; q = np.linspace(.035, .965, N_BOTON); G.botones = np.stack([np.interp(q, np.linspace(0, 1, len(ce)), ce[:, k]) for k in (0, 1)], 1); orden = lambda q: (lambda o: lambda y: np.interp(y, o[:, 1], o[:, 0]))(np.asarray(q)[np.argsort(np.asarray(q)[:, 1])]); r1, r2 = cierre(orden(ce), G.botones), cierre(orden(cf), [])
    def relieve(G, k, P):
        m = 1 if k.endswith('_i') else -1; h = np.zeros(len(P)); b = dict(G.p[k].b)
        if k[:3] == 'del': return r1(P, m)
        if k[:6] == 'cuello': h += r2(P, m)
        for e in dict(ftal=('filo_d', 'filo_t', 'bajo'), ala_=('filo',), cuel=('alto',)).get(k[:4], ()): h += cordon(*cerca(b[e], P))
        return h
    G.meta = dict(capas=['donjuan_calzon'], color=(.20, .012, .03), dobladillo=['puno'], propio0=True, tope0=.006, cae=120, etapas=[dict(h=.013), dict(h=.009), dict(h=.007)], relieve=relieve, clase='fija', orden=1,
        telas=[dict(tela='terciopelo', color='5a0f1e'), dict(tela='saten', color='6e1526'), dict(tela='saten', color='b08a3c')], zona=lambda B: np.char.startswith(B['p'].astype(str), 'manga').astype(int)); return G


def contorno(L, alto_=0.):
    """the seam of the neck all round, from the front edge on the person's left, by the nape, to the right"""
    q = np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]); return pasos(np.vstack([q, (q * [-1, 1, 1])[::-1][1:]]), 160) + [0, alto_, 0]


def vueltas(C):
    """linen cuffs turned back over the sleeves"""
    G = Prenda('donjuan_vueltas'); L = talle(C, Horma(C))
    M = manga_(C, L); ff = np.linspace(.5, -.5, 33); z = np.linspace(0, 1, 9); ll = .090 / M.l; Q = M(ff, 1. - z * ll); a = M.e[-1] - M.e[-8]; a /= np.linalg.norm(a); ce = np.stack([np.stack([np.interp(1 - t * ll, np.linspace(0, 1, len(M.e)), M.e[:, i]) for i in range(3)]) for t in z]); d = Q - ce[:, None]; d /= np.linalg.norm(d, axis=2, keepdims=True); Q = Q + d * (.004 + .013 * z)[:, None, None] + a * .034; Q = Q[:, ::-1]   # turned back: the right side looks out, the wrist is above
    pu = Parche([('muneca', Q[0])], [('b', Q[:, -1])], [('filo', Q[-1])], [('a', Q[:, 0])], 32, 8, puntos=Q[:, ::-1]).hilo('medio'); print('  ', pu.informe('cuff')); G.vista = dict(puno=pu)
    for s, m in (('i', 1), ('d', -1)): pu.pieza(G, f'vuelta_{s}', 'almidon', m); G.cose(f'vuelta_{s}.a', f'vuelta_{s}.b')
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][k]] for k in (('vuelta_i', 'muneca'), ('vuelta_d', 'muneca'))])); return i, X[i], 1.
    G.meta = dict(capas=['donjuan_ropilla'], color=(.80, .76, .68), dobladillo=[], sujeto=[sujeto], sobre=.0025, etapas=[dict(h=.014), dict(h=.009), dict(h=.0055)]); return G


def valona(C):
    """falling linen collar, starched, that comes over the standing collar and lies on the shoulders with two square corners in front"""
    G = Prenda('donjuan_valona'); H = Horma(C); L = talle(C, H); B = contorno(L); nu, nv = 72, 16; f = np.linspace(.020, .980, nu + 1); B = pasos(B, 160, f); cn = np.array([0, 0, -.012]); r = B - cn; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); up = np.array([0, 1., 0])
    # down the outside of the standing collar, then out over the shoulders along the shortest way
    alto_, w = .040, .108; filas = [B + r * .0035 + up * alto_ - r * .003, B + r * .005 + up * alto_ * .5, B + r * .009 + up * .016]; k = 18; paso = w / k; p, t = filas[-1], r.copy(); an = np.linspace(0, 1, nu + 1)
    hol = .023 + .010 * suave(.98, .84, an) * suave(.06, .22, an); esq = 1 + .16 * (np.exp(-(an / .10) ** 2) + np.exp(-((1 - an) / .10) ** 2))
    for i in range(k): q = H.pega(p + t * (paso * esq)[:, None], hol); t = q - p; [t.__setitem__(slice(1, -1), .5 * t[1:-1] + .25 * (t[2:] + t[:-2])) for _ in range(3)]; t[[0, -1]] = t[[1, -2]]; t /= np.linalg.norm(t, axis=1, keepdims=True); p = q; filas.append(p)
    F = np.stack(filas); P = np.stack([pasos(F[:, j], nv) for j in range(nu + 1)], 1)[::-1]; P = P.copy(); v = Parche([('bajo', P[0])], [('fin', P[:, -1])], [('cuello', P[-1])], [('ini', P[:, 0])], nu, nv, puntos=P).hilo('medio'); print('  ', v.informe('collar')); v.pieza(G, 'valona', 'almidon'); G.vista = dict(valona=v)
    def sujeto(G, M, X, C): i = M['W'][M['I']['valona', 'cuello']]; return i, X[i], 1.
    G.meta = dict(capas=['donjuan_ropilla', 'donjuan_ferreruelo'], color=(.80, .76, .68), dobladillo=[], sujeto=[sujeto], sobre=.0025, etapas=[dict(h=.014), dict(h=.009), dict(h=.0055)]); return G


def ferreruelo(C):
    """short cape cut as a little more than half a circle, thrown over the left shoulder: it is held from the left collarbone round the nape to the right shoulder blade, covers the left arm and falls behind the right one"""
    G = Prenda('donjuan_ferreruelo'); H = Horma(C); L = talle(C, H); B = contorno(L); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); a0, a1 = .98, np.pi + 1.05; q = np.stack([np.interp(np.linspace(a0, a1, 81), ang, B[:, k]) for k in range(3)], 1); r = np.c_[np.sin(np.linspace(a0, a1, 81)), np.zeros(81), np.cos(np.linspace(a0, a1, 81))]; N = q + r * .015 + [0, -.003, 0] - np.array([0, .016, 0]) * suave(.16, 0, np.linspace(0, 1, 81))[:, None]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; A = 3.45; r0 = ln[-1] / A; la = .66
    def arco(R, a, b, n): t = np.linspace(a, b, n) - A / 2; return [(R * np.sin(x), -R * np.cos(x)) for x in t]
    ra = r0 + la; e = [('bajo', arco(ra, 0, A, 25)), ('fin', [arco(ra, A, A, 1)[0], arco(r0, A, A, 1)[0]]), ('cuello', arco(r0, A, 0, 17)), ('frente', [arco(r0, 0, 0, 1)[0], arco(ra, 0, 0, 1)[0]])]
    def pon(P):
        R = np.hypot(P[:, 0], P[:, 1]); t = np.arctan2(P[:, 0], -P[:, 1]) + A / 2; w = np.clip(t / A, 0, 1); n = np.stack([np.interp(w * ln[-1], ln, N[:, k]) for k in range(3)], 1); a = a0 + (a1 - a0) / 2 + (t - A / 2); u = np.c_[np.sin(a), 0 * a, np.cos(a)]; s = R - r0; return n + u * (s * .95)[:, None] - np.array([0, 1., 0]) * (s * .31)[:, None]
    G.pieza('capa', e, pon, 'capa')
    def sujeto(G, M, X, C): i = M['W'][M['I']['capa', 'cuello']]; return i, pon(M['V'][M['I']['capa', 'cuello']]), 1.
    G.meta = dict(capas=['donjuan_calzon', 'donjuan_ropilla', 'donjuan_vueltas'], color=(.045, .010, .018), dobladillo=['bajo', 'fin', 'frente'], sujeto=[sujeto], sobre=.008, propio0=True, tope0=.012, cae=260, etapas=[dict(h=.020), dict(h=.011), dict(h=.0075)]); return G


if __name__ == '__main__':   # python donjuan.py ropilla: draws the pattern and how it stands before it is sewn
    import sys; sys.path.insert(0, 'C:/Users/javic/Apps/llavise-tools/jobs/costura'); from ve import *; from cuerpo import Cuerpo
    q = sys.argv[1]; C = Cuerpo('C:/Users/javic/Apps/llavise-tools/jobs/sastre/cuerpos/c_hombre.npz', 'reposo'); G = globals()[q](C); v = G.vista; o = 'C:/Users/javic/Apps/llavise-tools/out/costura/'; col = [(200, 40, 40), (40, 60, 200), (30, 140, 60), (170, 90, 10), (150, 20, 150), (0, 130, 140), (90, 90, 0), (200, 80, 140), (60, 60, 60), (240, 120, 0)]
    a, b = (.85, 1.62) if q in ('ropilla', 'valona', 'vueltas') else (0, 1.1); dibuja(Horma(C, sin=(), veces=2), [(col[i % 10], p) for i, p in enumerate(v.values())], [], o + f'_{q}.png', a, b); patrones(list(v.items()), o + f'_{q}_p.png')
