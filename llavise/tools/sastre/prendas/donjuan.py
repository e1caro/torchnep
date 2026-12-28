"""What Don Juan wears: Spanish dress of about 1630. Ropilla (fitted, with eight short skirts and wings at the shoulder, a row of buttons in front) with the sleeves of the jubón,
breeches gathered at the waist and under the knee, silk stockings, falling linen collar and cuffs, short cape. Heights are those of the body at rest, metres."""
import numpy as np; from patron import *; from corte import *
try: from cose import TELAS
except ImportError: TELAS = {}   # only drawing the pattern
TELAS['ropilla'] = dict(peso=.60, ku=2200, kv=2400, ks=700, b=(3.5e-4, 4.5e-4), mu=.5, g=.002)   # velvet on canvas with its lining
TELAS['jubon'] = dict(peso=.34, ku=1700, kv=1900, ks=330, b=(9e-5, 1.2e-4), mu=.45, g=.0016)      # lined silk: sleeves


def talle(C, H, d=.011, pico=1.045, lado=1.085, atras=1.092, hombro=.196, cuello=(.079, 1.540), pit=1.478, nuca=1.532):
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
        s = q * largo_; o = (capa[0] + (capa[1] - capa[0]) * u) * min(1, q * 3); X = T + np.array([0, -1., 0]) * s * np.cos(abre) + n * (s * np.sin(abre)) + c * (((u - .5) * 2) * solapa * q)[:, None]; X = H.aparta(X, d) if q > 0 else X; P[i] = X + n * o[:, None]
    P = P if (T[-1] - T[0]) @ np.cross([0, 1., 0], n[nu // 2]) > 0 else P[:, ::-1]; return P


def ropilla(C):
    G = Prenda('donjuan_ropilla'); H = Horma(C); HB = Horma(C, sin=()); L = talle(C, H); no = .30, .34   # where the sleeve seams meet the armhole, front and back
    td, te = [tramo(L[k], 0, 2 * f) for k, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]; bd, be = [tramo(L[k], 2 * f, 1) for k, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]; wd, we = .47, .45
    dl = Parche([('tal1', tramo(L['talle_d'], 0, wd)), ('tal2', tramo(L['talle_d'], wd, 1))], [('costado', L['costado']), ('sisa_b', bd[::-1]), ('sisa_a', td[::-1])], [('cuello', L['cuello_d']), ('hombro', L['hombro'])], [('centro', L['centro_d'])], d=.011, H=H).hilo('izq')
    es = Parche([('tal3', tramo(L['talle_e'], 1, we)), ('tal4', tramo(L['talle_e'], we, 0))], [('centro', L['centro_e'])], [('hombro', L['hombro'][::-1]), ('cuello', L['cuello_e'][::-1])], [('costado', L['costado']), ('sisa_b', be[::-1]), ('sisa_a', te[::-1])], d=.011, H=H).hilo('der')
    M = Manga(C, L['sisa_d'], L['sisa_e'], [(0, .078), (.2, .080), (.35, .074), (.5, .067), (.7, .056), (.88, .045), (1, .040)], H=HB, d=.007); so = M.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); ba = M.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
    for p in (so, ba): p.deforma(lambda u, v, x, y: (x, y * 1.045))
    # skirts: each laps over the one behind it
    F = {}; S = [('tal1', L['talle_d'], 0, wd, .150, .16), ('tal2', L['talle_d'], wd, 1, .145, .24), ('tal3', L['talle_e'], 1, we, .140, .26), ('tal4', L['talle_e'], we, 0, .140, .22)]
    for i, (n, W, a, b, l, ab) in enumerate(S): P = faldilla(H, W, a, b, l, ab, .012, (.000 if i == 0 else -.001, .007 if i < 3 else 0)); P[-1] = pasos(tramo(W, a, b), P.shape[1] - 1); F[n] = Parche([('bajo', P[0])], [('filo_t', P[:, -1])], [('alto', P[-1])], [('filo_d', P[:, 0])], P.shape[1] - 1, P.shape[0] - 1, puntos=P).hilo('medio')
    # wings: a crescent over the head of the sleeve
    f = np.r_[np.linspace(no[0], 0, 13), np.linspace(0, -no[1], 13)[1:]]; A = M.aro(f); ax = M.e[12] - M.e[0]; ax /= np.linalg.norm(ax); c0 = M.e[0]; o = A - c0; o -= (o @ ax)[:, None] * ax; o /= np.linalg.norm(o, axis=1, keepdims=True); w = .052 * np.clip(np.sin(np.pi * np.linspace(0, 1, 25)), 0, 1) ** .55 + .004; q = np.linspace(1, 0, 6); P = np.stack([HB.aparta(A + (ax * .80 + o * .60) * (w * z)[:, None], .010 * min(1, z * 4)) + o * (.004 * min(1, z * 4)) for z in q]); P[-1] = A
    al = Parche([('filo', P[0])], [('t', P[:, -1])], [('sisa_d', A[:13]), ('sisa_e', A[12:])], [('d', P[:, 0])], 24, 5, puntos=P).hilo('medio')
    # standing collar, stiff, a little closer above than below
    q = np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]); m = cuenta([('a', L['cuello_d']), ('b', L['cuello_e'])], 24); B = np.vstack([pasos(L['cuello_d'], m[0]), pasos(L['cuello_e'][::-1], m[1])[1:]]); cn = np.array([0, 0, -.004]); r = B - cn; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); P = np.stack([B + np.array([0, 1., 0]) * z * .046 - r * z * .006 for z in np.linspace(0, 1, 6)]); P[:, 0, 0] = 0; P[:, -1, 0] = 0; P[1:] = HB.aparta(P[1:].reshape(-1, 3), .006).reshape(P[1:].shape); P[:, 0, 0] = 0; P[:, -1, 0] = 0
    cu = Parche([('a_d', pasos(L['cuello_d'], m[0])), ('a_e', pasos(L['cuello_e'][::-1], m[1]))], [('nuca', P[:, -1])], [('alto', P[-1])], [('frente', P[:, 0])], 24, 5, puntos=P).hilo('medio')
    for n, p in (('front', dl), ('back', es), ('upper sleeve', so), ('under sleeve', ba), ('wing', al), ('collar', cu), *F.items()): print('  ', p.informe(n))
    G.vista = dict(dl=dl, es=es, so=so, ba=ba, al=al, cu=cu, **F)
    for s, m in (('i', 1), ('d', -1)):
        dl.pieza(G, f'del_{s}', 'ropilla', m); es.pieza(G, f'esp_{s}', 'ropilla', m); so.pieza(G, f'manga_{s}', 'jubon', m); ba.pieza(G, f'mangab_{s}', 'jubon', m); al.pieza(G, f'ala_{s}', 'ropilla', m); cu.pieza(G, f'cuello_{s}', 'cuello', m)
        for n, p in F.items(): p.pieza(G, f'f{n}_{s}', 'ropilla', m)
        c = lambda a, b: G.cose(f'{a.split(".")[0]}_{s}.{a.split(".")[1]}', f'{b.split(".")[0]}_{s}.{b.split(".")[1]}')
        for a, b in (('del.costado', 'esp.costado'), ('del.hombro', 'esp.hombro'), ('manga.copa_d', 'del.sisa_a'), ('manga.copa_e', 'esp.sisa_a'), ('mangab.copa_d', 'del.sisa_b'), ('mangab.copa_e', 'esp.sisa_b'), ('manga.cos_d', 'mangab.cos_d'), ('manga.cos_t', 'mangab.cos_t'), ('ala.sisa_d', 'del.sisa_a'), ('ala.sisa_e', 'esp.sisa_a'), ('cuello.a_d', 'del.cuello'), ('cuello.a_e', 'esp.cuello'), ('ftal1.alto', 'del.tal1'), ('ftal2.alto', 'del.tal2'), ('ftal3.alto', 'esp.tal3'), ('ftal4.alto', 'esp.tal4')): c(a, b)
    G.cose('esp_i.centro', 'esp_d.centro'); G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('del_i.centro', 'del_d.centro')
    G.meta = dict(capas=[], color=(.20, .012, .03), dobladillo=['puno'], propio0=True, tope0=.006, cae=120); return G


if __name__ == '__main__':
    import sys; sys.path.insert(0, 'C:/Users/javic/Apps/llavise-tools/jobs/costura'); from ve import *; from cuerpo import Cuerpo
    C = Cuerpo('C:/Users/javic/Apps/llavise-tools/jobs/sastre/cuerpos/c_ortiz.npz', 'reposo'); G = ropilla(C); v = G.vista; o = 'C:/Users/javic/Apps/llavise-tools/out/costura/'; col = [(200, 40, 40), (40, 60, 200), (30, 140, 60), (170, 90, 10), (150, 20, 150), (0, 130, 140), (90, 90, 0), (200, 80, 140), (60, 60, 60), (240, 120, 0)]
    dibuja(Horma(C, sin=()), [(col[i % 10], p) for i, p in enumerate(v.values())], [], o + '_ropilla.png', .85, 1.62); patrones(list(v.items()), o + '_ropilla_p.png')
