"""Men's clothes of the 19th century, cut on the stand: long trousers, greatcoat, frock coat, tail coat, waistcoat. Each person's file gives a dict and says what is worn."""
import numpy as np, siglo17
from saco import *
from siglo17 import tj, cerca, cordon, pespunte, contorno, talle

siglo17.TELAS.update(capote=dict(peso=.62, ku=1700, kv=1900, ks=300, b=(2.0e-4, 2.4e-4), mu=.55, g=.0030),     # felted coat wool
    levita=dict(peso=.42, ku=1700, kv=1900, ks=300, b=(1.3e-4, 1.6e-4), mu=.5, g=.0022), pantalon=dict(peso=.30, ku=1400, kv=1600, ks=220, b=(6e-5, 8e-5), mu=.45, g=.0016), chaleco=dict(peso=.34, ku=1700, kv=1900, ks=300, b=(1e-4, 1.2e-4), mu=.4, g=.0020))


def banda(borde, h0, h1, paso=.03):
    """outline of a strip along an edge of the pattern, between the distances h0 and h1 from it"""
    b = np.asarray(borde, float); L = np.linalg.norm(np.diff(b, axis=0), axis=1).sum(); b = pasos(b, max(3, int(L / paso))); t = np.gradient(b, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; return b, n, h0, h1


def tira(p, e, h0, h1, tela):
    """strip of another cloth sewn along edge e of piece p (name, Pieza)"""
    from patron import dentro
    b, n, _, _ = banda(dict((k, np.asarray(q)) for k, q in p[1].b)[e], h0, h1); O = np.vstack([np.asarray(q) for _, q in p[1].b]); m = len(b) // 2; s = 1 if dentro((b[m] + n[m] * .004)[None], O)[0] else -1; return p[0], np.vstack([b + n * s * h0, (b + n * s * h1)[::-1]]), tela


def piernas(C, alto, bajo, ro, an, nu=24, nv=59, fr=.095):
    """the two parts of one leg (front, back) on the body. alto, bajo: heights of waist and hem; ro: where the legs part; an(y): how far the cloth stands off"""
    H = Horma(C, sin=()); X = C.X; g = C.grupo('Hand', 'Finger', 'Forearm') < .3; ys = np.linspace(bajo, alto, nv + 1); yc = np.maximum(ys, .165)
    caja = np.array([[X[k, 0].min(), X[k, 0].max(), X[k, 2].min(), X[k, 2].max()] for y in yc for k in [np.flatnonzero((np.abs(X[:, 1] - y) < .014) & (X[:, 0] > 0) & g)]]); caja[ys > ro + .01, 0] = 0
    for _ in range(3): caja[1:-1] = .5 * caja[1:-1] + .25 * (caja[2:] + caja[:-2])
    u = np.linspace(0, 1, nu + 1); e_ = an(ys); P = {}
    for n, sg in (('del', 1), ('tra', -1)):
        Q = np.zeros((nv + 1, nu + 1, 3))
        for i, y in enumerate(ys):
            x0, x1, z0, z1 = caja[i]; e = e_[i]; t = suave(ro - .004, ro + fr, y); c = (x0 + x1) / 2; rx = (x1 - x0) / 2 + e; den = max(c - rx, .004); a = (c + rx - den) / 2; cz = (z0 + z1) / 2; rz = (z1 - z0) / 2 + e
            Q[i] = np.c_[den + a - a * np.cos(u * np.pi), np.full(nu + 1, y), cz + sg * rz * np.sin(u * np.pi) ** .8] * (1 - t) + np.c_[(x1 + e) * np.sin(u * np.pi / 2), np.full(nu + 1, y), cz + sg * rz * np.cos(u * np.pi / 2) ** .8] * t
        P[n] = Q
    m = (P['del'][:, -1] + P['tra'][:, -1]) / 2; P['del'][:, -1] = P['tra'][:, -1] = m; k = int(np.searchsorted(ys, ro)); m = (P['del'][:k + 1, 0] + P['tra'][:k + 1, 0]) / 2; P['del'][:k + 1, 0] = P['tra'][:k + 1, 0] = m; pz = {}
    for n in P: # the fork seam stays in the middle; the inside is smoothed and kept off the body
        q = P[n]; e = pasos(H.aparta(q[k:, 0], .009), len(q) - k - 1); e[1:, 0] = np.where(e[1:, 1] > ro + .02, 0, e[1:, 0] * .5); e[0] = q[k, 0]; q[k:, 0] = e
        for _ in range(60): s = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4; q[1:-1, 1:-1] = H.aparta(s.reshape(-1, 3), np.interp(s[..., 1].ravel(), ys, e_)).reshape(s.shape)
        q = q if n == 'del' else q[:, ::-1]; j = 0 if n == 'del' else -1; lad = [('entre', q[:k + 1, j]), ('tiro', q[k:, j])]; fu = [('fuera', q[:, -1 - j])]; pz[n] = Parche([('bajo', q[0])], fu if n == 'del' else lad, [('cintura', q[-1])], lad if n == 'del' else fu, nu, nv, puntos=q).hilo('medio')
    return pz


def cose_piernas(G, pz, tela):
    for s, m in (('i', 1), ('d', -1)):
        for n in pz: pz[n].pieza(G, f'{n}_{s}', tela, m)
        G.cose(f'del_{s}.fuera', f'tra_{s}.fuera'); G.cose(f'del_{s}.entre', f'tra_{s}.entre')
    for n in pz: G.cose(f'{n}_i.tiro', f'{n}_d.tiro')


def pantalon(C, E):
    """long trousers: straight leg that breaks on the instep, no crease (creases came at the end of the century)"""
    G = Prenda(E['n'] + '_pantalon'); w = E.get('pierna', .024); pz = piernas(C, 1.025, .078, .742, lambda y: .008 + (w - .008) * suave(1.0, .86, y) + .016 * suave(.24, .12, y)); cose_piernas(G, pz, 'pantalon'); G.vista = pz
    for n, p in pz.items(): print('  ', p.informe(n))
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, X[i], .8
    G.meta = dict(capas=[], color=(.03, .035, .06), dobladillo=['bajo'], cae=200, sujeto=[sujeto], propio0=True, tope0=.007, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], telas=[tj(E['pant'])], relieve=siglo17.bordes_con(lambda d, t: pespunte(d, t) if 0 else -.0005 * np.exp(-(d / .0016) ** 2), del_=['fuera'], tra_=['fuera'])); return G


def tirilla(G, C, L, alto, tela, inclina=.006, nv=5):
    """standing collar on the seam of the neck; pieces cuello_i, cuello_d"""
    HB = Horma(C, sin=()); m = cuenta([('a', L['cuello_d']), ('b', L['cuello_e'])], 24); B = np.vstack([pasos(L['cuello_d'], m[0]), pasos(L['cuello_e'][::-1], m[1])[1:]]); r = B - [0, 0, -.004]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); P = np.stack([B + np.array([0, 1., 0]) * z * alto - r * z * inclina for z in np.linspace(0, 1, nv + 1)]); P[1:] = HB.aparta(P[1:].reshape(-1, 3), .006).reshape(P[1:].shape); P[:, 0, 0] = P[:, -1, 0] = 0
    cu = Parche([('a_d', pasos(L['cuello_d'], m[0])), ('a_e', pasos(L['cuello_e'][::-1], m[1]))], [('nuca', P[:, -1])], [('alto', P[-1])], [('frente', P[:, 0])], 24, nv, puntos=P).hilo('medio'); print('  ', cu.informe('collar'))
    for s, q in (('i', 1), ('d', -1)): cu.pieza(G, f'cuello_{s}', tela, q); G.cose(f'cuello_{s}.a_d', f'del_{s}.cuello'); G.cose(f'cuello_{s}.a_e', f'esp_{s}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); G.cose('cuello_i.frente', 'cuello_d.frente'); return cu


def botones_en(p, ys):
    """places on the front edge of the flat pattern at the heights ys of the body"""
    P = p.P[:, 0]; Y = p.Y[p.i][:, 0]; o = np.argsort(P[:, 1]); return np.stack([np.interp(ys, P[o, 1], Y[o, j]) for j in (0, 1)], 1)


def esclavina(C, E):
    """shoulder cape closed in front: a little more than half a circle with its two edges sewn together, held under the collar, over the arms"""
    G = Prenda(E['n'] + '_esclavina'); H = Horma(C); L = talle(C, H); B = contorno(L); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); s = np.linspace(0, 1, 121); a0, a1 = .012, 2 * np.pi - .012; q = np.stack([np.interp(a0 + (a1 - a0) * s, ang, B[:, k]) for k in range(3)], 1); r = np.c_[np.sin(a0 + (a1 - a0) * s), 0 * s, np.cos(a0 + (a1 - a0) * s)]
    N = q + r * .016 + [0, -.004, 0] - np.array([0, .012, 0]) * (suave(.14, 0, s) + suave(.86, 1, s))[:, None]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; A = E.get('vuelo_capa', 4.5); r0 = ln[-1] / A; la = E.get('largo_capa', .40)
    def arco(R, a, b, n): t = np.linspace(a, b, n) - A / 2; return [(R * np.sin(x), -R * np.cos(x)) for x in t]
    ra = r0 + la; e = [('bajo', arco(ra, 0, A, 41)), ('fin', [arco(ra, A, A, 1)[0], arco(r0, A, A, 1)[0]]), ('cuello', arco(r0, A, 0, 25)), ('frente', [arco(r0, 0, 0, 1)[0], arco(ra, 0, 0, 1)[0]])]
    def pon(P):
        R = np.hypot(P[:, 0], P[:, 1]); t = np.arctan2(P[:, 0], -P[:, 1]) + A / 2; w = np.clip(t / A, 0, 1); n = np.stack([np.interp(w * ln[-1], ln, N[:, k]) for k in range(3)], 1); a = a0 + (a1 - a0) * w; u = np.c_[np.sin(a), 0 * a, np.cos(a)]; d = R - r0; return n + u * (d * .90)[:, None] - np.array([0, 1., 0]) * (d * .42)[:, None]
    G.pieza('capa', e, pon, 'capote'); G.cose('capa.frente', 'capa.fin')
    def sujeto(G, M, X, C): i = M['W'][M['I']['capa', 'cuello']]; return i, pon(M['V'][M['I']['capa', 'cuello']]), 1.
    G.meta = dict(capas=[E['n'] + '_capote'], color=(.20, .21, .23), dobladillo=['bajo'], sujeto=[sujeto], sobre=.006, propio0=True, tope0=.012, cae=240, etapas=[dict(h=.020), dict(h=.012), dict(h=.008)], clase='esclavina', orden=3, telas=[tj(E['pano']), tj(E['vivo']), tj(E['boton'])], pesos=siglo17.pesos_capa, niveles=[(.018, .022), (.045, .055), (.090, .110)], suelto=lambda B, C: suave(.10, .30, np.hypot(B['V'][:, 0], B['V'][:, 1]) - r0),
        relieve=lambda G, k, P: (lambda d: -.0008 * np.exp(-((d - .022) / .0016) ** 2) + .0010 * suave(.024, .020, d))(np.hypot(P[:, 0], P[:, 1]) * -1 + ra))
    f = lambda R, w: [R * np.sin(w * A - A / 2), -R * np.cos(w * A - A / 2)]; G.parches = [('capa', np.vstack([[f(ra - .001, w) for w in np.linspace(.0005, .9995, 60)], [f(ra - .022, w) for w in np.linspace(.9995, .0005, 60)]]), 1)]
    G.puestos, G.tela_boton = [('capa', [r_ * np.sin(-A / 2 + .013 / r_), -r_ * np.cos(-A / 2 + .013 / r_)], .0095) for r_ in r0 + np.array([.03, .12, .21, .30]) * la / .40], 2; return G


def capote(C, E):
    """watchman's greatcoat: loose, one cloth from the shoulder to the shin, drawn in by a belt, standing collar and turned cuffs of a darker cloth, buttoned down to the thigh"""
    G = Prenda(E['n'] + '_capote'); R = saco(C, lambda y: .016 + .016 * suave(1.44, 1.24, y), bajo=E.get('bajo', .335), abre=.115, nu=32, suelto=.70, H=Horma(C, llena=cae_recto(C, 1.20)), axila=1.288, hombro=.206); M = R.manga([(0, .082), (.2, .084), (.5, .080), (.8, .076), (1, .078)], fin=.955, d=.010); R.hojas(M, 1.05); R.monta(G, 'capote', 'capote'); tirilla(G, C, R.L, .050, 'cuello')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[(np.char.startswith(n, 'del') | np.char.startswith(n, 'esp')) & (np.abs(y - 1.02) < .022), 0] = .80; return o
    ys = np.array([1.40, 1.31, 1.22, 1.13, .94, .85, .76]); B_ = botones_en(R.del_, ys); r1 = siglo17.cierre((lambda e: lambda y: np.interp(y, *(e[np.argsort(e[:, 1])].T[::-1])))(R.del_.Y[R.del_.i][:, 0]), B_)
    from hace import pesos_falda
    def relieve(G, k, P): return r1(P, 1 if k.endswith('_i') else -1) if k[:4] == 'del_' else pespunte(*cerca(dict(G.p[k].b)['alto'], P)) if k[:6] == 'cuello' else np.zeros(len(P))
    G.parches = [tira((k, G.p[k]), 'puno', .001, .105, 1) for k in ('manga_i', 'mangab_i', 'manga_d', 'mangab_d')]; G.puestos, G.tela_boton = [('del_i', b, .0105) for b in B_], 2
    G.meta = dict(capas=[E['n'] + '_pantalon'], color=(.20, .21, .23), dobladillo=['bajo', 'filo', 'puno'], propio0=True, tope0=.008, cae=240, goma=goma, relieve=relieve, etapas=[dict(h=.018), dict(h=.012), dict(h=.0085)], clase='falda', orden=2, pesos=pesos_falda(.98, .84), suelto=lambda B, C: np.where((np.char.find(B['p'].astype(str), 'manga') >= 0) | (np.char.find(B['p'].astype(str), 'cuello') >= 0), 0, suave(.97, .74, B['X'][:, 1])),
        telas=[tj(E['pano']), tj(E['vivo']), tj(E['boton'])], zona=lambda B: np.char.startswith(B['p'].astype(str), 'cuello').astype(int), niveles=[(.018, .026), (.045, .065), (.090, .120)]); return G
