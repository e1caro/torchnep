"""Men's clothes of the 19th century, cut on the stand: long trousers, greatcoat, frock coat, tail coat, waistcoat. Each person's file gives a dict and says what is worn."""
import numpy as np, siglo17
from saco import *
from bloques import dobla_en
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


def piernas(C, alto, bajo, ro, an, nu=24, nv=59, fr=.095, recto=None):
    """the two parts of one leg (front, back) on the body. alto, bajo: heights of waist and hem; ro: where the legs part; an(y): how far the cloth stands off; recto: from this height down the leg is cut straight to the hem, not following knee and calf"""
    H = Horma(C, sin=()); X = C.X; g = C.grupo('Hand', 'Finger', 'Forearm') < .3; ys = np.linspace(bajo, alto, nv + 1); yc = np.maximum(ys, .135 if recto else .165)
    caja = np.array([[X[k, 0].min(), X[k, 0].max(), X[k, 2].min(), X[k, 2].max()] for y in yc for k in [np.flatnonzero((np.abs(X[:, 1] - y) < .014) & (X[:, 0] > 0) & g)]]); caja[ys > ro + .01, 0] = 0
    for _ in range(3): caja[1:-1] = .5 * caja[1:-1] + .25 * (caja[2:] + caja[:-2])
    if recto:
        k = int(np.searchsorted(ys, recto)); li = np.linspace(0, 1, k + 1)[:, None]; li = caja[0] * (1 - li) + caja[k] * li; caja[:k + 1] = np.where([True, False, True, False], np.minimum(caja[:k + 1], li), np.maximum(caja[:k + 1], li))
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
        for _ in range(60): s = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4; q[1:-1, 1:-1] = H.aparta(s.reshape(-1, 3), np.interp(s[..., 1].ravel(), ys, e_ if not recto else np.where(ys < .20, .006, e_))).reshape(s.shape)
        q = q if n == 'del' else q[:, ::-1]; j = 0 if n == 'del' else -1; lad = [('entre', q[:k + 1, j]), ('tiro', q[k:, j])]; fu = [('fuera', q[:, -1 - j])]; pz[n] = Parche([('bajo', q[0])], fu if n == 'del' else lad, [('cintura', q[-1])], lad if n == 'del' else fu, nu, nv, puntos=q).hilo('medio')
    return pz


def cose_piernas(G, pz, tela):
    for s, m in (('i', 1), ('d', -1)):
        for n in pz: pz[n].pieza(G, f'{n}_{s}', tela, m)
        G.cose(f'del_{s}.fuera', f'tra_{s}.fuera'); G.cose(f'del_{s}.entre', f'tra_{s}.entre')
    for n in pz: G.cose(f'{n}_i.tiro', f'{n}_d.tiro')


def pantalon(C, E):
    """long trousers: straight leg that breaks on the instep, no crease (creases came at the end of the century)"""
    G = Prenda(E['n'] + '_pantalon'); w = E.get('pierna', .024); pz = piernas(C, 1.025, .078, .742, lambda y: .008 + (w - .008) * suave(1.0, .86, y) + .010 * suave(.62, .12, y), recto=E.get('recto', .66)); cose_piernas(G, pz, 'pantalon'); G.vista = pz
    for n, p in pz.items(): print('  ', p.informe(n))
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, X[i], .8
    G.meta = dict(capas=[], color=(.03, .035, .06), dobladillo=['bajo'], cae=200, sujeto=[sujeto], propio0=True, tope0=.007, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], telas=[tj(E['pant'])], **(dict(mueve=__import__('remata').enjuta(C, *E['muslo'])) if 'muslo' in E else {}), oculta=lambda k, X: X[:, 1] - E.get('tapado', 1.05), relieve=siglo17.bordes_con(lambda d, t: pespunte(d, t) if 0 else -.0005 * np.exp(-(d / .0016) ** 2), del_=['fuera'], tra_=['fuera'])); return G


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
    G = Prenda(E['n'] + '_esclavina'); H = Horma(C); L = talle(C, H, a=E.get('a')); B = contorno(L); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); s = np.linspace(0, 1, 121); a0, a1 = .012, 2 * np.pi - .012; q = np.stack([np.interp(a0 + (a1 - a0) * s, ang, B[:, k]) for k in range(3)], 1); r = np.c_[np.sin(a0 + (a1 - a0) * s), 0 * s, np.cos(a0 + (a1 - a0) * s)]
    N = q + r * .016 + [0, -.004, 0] - np.array([0, .012, 0]) * (suave(.14, 0, s) + suave(.86, 1, s))[:, None]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; A = E.get('vuelo_capa', 4.5); r0 = ln[-1] / A; la = E.get('largo_capa', .40)
    def arco(R, a, b, n): t = np.linspace(a, b, n) - A / 2; return [(R * np.sin(x), -R * np.cos(x)) for x in t]
    ra = r0 + la; e = [('bajo', arco(ra, 0, A, 41)), ('fin', [arco(ra, A, A, 1)[0], arco(r0, A, A, 1)[0]]), ('cuello', arco(r0, A, 0, 25)), ('frente', [arco(r0, 0, 0, 1)[0], arco(ra, 0, 0, 1)[0]])]
    def pon(P):
        R = np.hypot(P[:, 0], P[:, 1]); t = np.arctan2(P[:, 0], -P[:, 1]) + A / 2; w = np.clip(t / A, 0, 1); n = np.stack([np.interp(w * ln[-1], ln, N[:, k]) for k in range(3)], 1); a = a0 + (a1 - a0) * w; u = np.c_[np.sin(a), 0 * a, np.cos(a)]; d = R - r0; return n + u * (d * .90)[:, None] - np.array([0, 1., 0]) * (d * .42)[:, None]
    G.pieza('capa', e, pon, 'capote'); G.cose('capa.frente', 'capa.fin')
    def sujeto(G, M, X, C): i = M['W'][M['I']['capa', 'cuello']]; return i, pon(M['V'][M['I']['capa', 'cuello']]), 1.
    G.meta = dict(capas=[E['n'] + '_' + E.get('debajo', 'capote')], color=(.20, .21, .23), dobladillo=['bajo'], sujeto=[sujeto], sobre=.012, propio0=True, tope0=.012, cae=240, etapas=[dict(h=.020), dict(h=.012), dict(h=.008)], clase='esclavina', orden=3, telas=[tj(E['pano'])] + ([] if E.get('lisa') else [tj(E['vivo']), tj(E['boton'])]), pesos=siglo17.pesos_capa, niveles=[(.018, .022), (.045, .055), (.090, .110)], suelto=lambda B, C: suave(.10, .30, np.hypot(B['V'][:, 0], B['V'][:, 1]) - r0),
        relieve=lambda G, k, P: (lambda d: -.0008 * np.exp(-((d - .022) / .0016) ** 2) + .0010 * suave(.024, .020, d))(np.hypot(P[:, 0], P[:, 1]) * -1 + ra))
    f = lambda R, w: [R * np.sin(w * A - A / 2), -R * np.cos(w * A - A / 2)]; G.parches = [('capa', np.vstack([[f(ra - .001, w) for w in np.linspace(.0005, .9995, 60)], [f(ra - .022, w) for w in np.linspace(.9995, .0005, 60)]]), 1)]
    G.meta['zona'] = lambda B: (ra - np.hypot(B['V'][:, 0], B['V'][:, 1]) < .006).astype(int)     # the very edge takes the colour of the binding
    if E.get('lisa'): G.parches = []; del G.meta['zona']; return G     # no binding and no buttons
    G.puestos, G.tela_boton = [('capa', [r_ * np.sin(-A / 2 + .013 / r_), -r_ * np.cos(-A / 2 + .013 / r_)], .0095) for r_ in r0 + np.array([.03, .12, .21, .30]) * la / .40], 2; return G


def capote(C, E):
    """watchman's greatcoat: loose, one cloth from the shoulder to the shin, drawn in by a belt, standing collar and turned cuffs of a darker cloth, buttoned down to the thigh"""
    G = Prenda(E['n'] + '_capote'); R = saco(C, lambda y: .016 + .016 * suave(1.44, 1.24, y) + .016 * suave(.96, .82, y), bajo=E.get('bajo', .335), abre=.115, nu=32, suelto=.70, H=Horma(C, llena=cae_recto(C, 1.20)), axila=1.288, hombro=.206); M = R.manga([(0, .082), (.2, .084), (.5, .078), (.8, .070), (1, .068)], fin=.955, d=.010); R.hojas(M, 1.05); R.monta(G, 'capote', 'capote'); tirilla(G, C, R.L, .050, 'cuello')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[(np.char.startswith(n, 'del') | np.char.startswith(n, 'esp')) & (np.abs(y - 1.02) < .022), 0] = .80; return o
    ys = np.array([1.40, 1.31, 1.22, 1.13, .94, .85, .76]); B_ = botones_en(R.del_, ys); r1 = siglo17.cierre((lambda e: lambda y: np.interp(y, *(e[np.argsort(e[:, 1])].T[::-1])))(R.del_.Y[R.del_.i][:, 0]), B_)
    from hace import pesos_falda
    def relieve(G, k, P): return r1(P, 1 if k.endswith('_i') else -1) if k[:4] == 'del_' else pespunte(*cerca(dict(G.p[k].b)['alto'], P)) if k[:6] == 'cuello' else np.zeros(len(P))
    G.parches = [tira((k, G.p[k]), 'puno', .001, .105, 1) for k in ('manga_i', 'mangab_i', 'manga_d', 'mangab_d')]; G.puestos, G.tela_boton = [('del_i', b, .0105) for b in B_], 2
    G.meta = dict(capas=[E['n'] + '_pantalon'], color=(.20, .21, .23), dobladillo=['bajo', 'filo', 'puno'], propio0=True, tope0=.008, cae=240, goma=goma, relieve=relieve, etapas=[dict(h=.018), dict(h=.012), dict(h=.0085)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(.98, .84, .70, .56, **{'del': .88}), suelto=lambda B, C: np.where((np.char.find(B['p'].astype(str), 'manga') >= 0) | (np.char.find(B['p'].astype(str), 'cuello') >= 0), 0, suave(.97, .74, B['X'][:, 1])),
        telas=[tj(E['pano']), tj(E['vivo']), tj(E['boton'])], zona=lambda B: np.char.startswith(B['p'].astype(str), 'cuello').astype(int), niveles=[(.018, .026), (.045, .065), (.090, .120)]); return G


# ---- fitted coats ----

def faldon(HF, W, largo_, abre, d, nu, nv, medio=False):
    """skirt of a coat, from a part W of the waist seam: straight down, opening outwards, never nearer than d to the stand HF. Rows from the hem up; medio: its first edge stays in the middle (x = 0). abre may be one number per point"""
    T = pasos(W, nu); c = np.gradient(T, axis=0); c[:, 1] = 0; c /= np.linalg.norm(c, axis=1, keepdims=True); n = np.c_[-c[:, 2], 0 * c[:, 1], c[:, 0]]; n *= np.sign((n * (T - [0, 0, -.01])).sum(1))[:, None]
    if medio: n[0] = [0, 0, np.sign(T[0, 2])]
    for _ in range(6): n[1:-1] = .5 * n[1:-1] + .25 * (n[2:] + n[:-2])
    fuera = lambda X: np.where((X[:, 1] > .78)[:, None], HF.aparta(X, d), X)   # below the fork the stand is two legs: there it hangs by itself
    n /= np.linalg.norm(n, axis=1, keepdims=True); ab = np.broadcast_to(abre, nu + 1); P = np.zeros((nv + 1, nu + 1, 3))
    for i, q in enumerate(np.linspace(1, 0, nv + 1)):
        s = q * largo_; X = T - np.array([0, 1., 0]) * (s * np.cos(ab))[:, None] + n * (s * np.sin(ab))[:, None]; X = fuera(X) if q > 0 else X
        if medio: X[0, 0] = 0
        P[i] = X
    for _ in range(8): m = (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 4; P[1:-1, 1:-1] = fuera(m.reshape(-1, 3)).reshape(m.shape)
    return P


def busto(C, E, H, d, **k):
    """seams of a fitted coat with its neck cut down to a point in front (E['escote']: height)"""
    L = talle(C, H, d=d, **k)
    if 'abierto' in E: # worn open: waist seam from x0 on; the edge goes up to the turn of the lapel (x1, y1), and from there to the neck
        (x0, (x1, y1)) = E['abierto']; t = L['talle_d']; i = int(np.argmax(t[:, 0] >= x0)); z = (x0 - t[i - 1, 0]) / (t[i, 0] - t[i - 1, 0]); a = t[i - 1] + (t[i] - t[i - 1]) * z; L['talle_d'] = pasos(np.vstack([a, t[i:]]), 40); hc = L['cuello_d'][-1].copy(); l = lambda p: H.linea(p, d, 40); q = np.array([x1, y1, .12]); L['centro_d'] = l([a, (.6 * x1 + .4 * x0, (a[1] + y1) / 2, .13), q]); L['cuello_d'] = l([q, (x1 - .004, y1 + (1.49 - y1) * .45, .12), (.062, 1.49, .085), hc]); L['centro_d'][0] = L['talle_d'][0]; L['cuello_d'][-1] = hc; L['cuello_d'][0] = L['centro_d'][-1]; return L
    v = E['escote']; hc = L['cuello_d'][-1].copy(); q = k.get('a') or (lambda P: np.asarray(P, float)); l = lambda p, n=40: H.linea(p, d, n); w = k.get('cuello', (.073, 0))[0] / .073; L['cuello_d'] = l([*q([(0, v, .13), (.030 * w, v + (1.49 - v) * .42, .11), (.058 * w, v + (1.49 - v) * .86, .085)]), hc]); L['centro_d'] = l([L['centro_d'][0], *q([(0, (v + L['centro_d'][0, 1]) / 2, .14), (0, v, .13)])]); L['centro_d'][:, 0] = 0; L['cuello_d'][-1] = hc; L['cuello_d'][0] = L['centro_d'][-1]; return L


def cuerpo_ceñido(C, G, E, tela, d, radios, no=(.30, .34), fin=.955, veces=1.06, mangas=True, **k):
    """front and back of a fitted coat with its sleeves, sewn; waist seams 'talle' left open below"""
    H = Horma(C); L = busto(C, E, H, d, **k); (td, bd), (te_, be) = [(tramo(L[q], 0, 2 * f), tramo(L[q], 2 * f, 1)) for q, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]
    de = Parche([('talle', L['talle_d'])], [('costado', L['costado']), ('sisa_b', bd[::-1]), ('sisa_a', td[::-1])], [('cuello', L['cuello_d']), ('hombro', L['hombro'])], [('centro', L['centro_d'])], nu=30, d=d, H=H).hilo('izq')
    es = Parche([('talle', L['talle_e'][::-1])], [('centro', L['centro_e'])], [('hombro', L['hombro'][::-1]), ('cuello', L['cuello_e'][::-1])], [('costado', L['costado']), ('sisa_b', be[::-1]), ('sisa_a', te_[::-1])], d=d, H=H).hilo('der'); V = dict(de=de, es=es); par = [('del.costado', 'esp.costado'), ('del.hombro', 'esp.hombro')]; pz = [('del', de), ('esp', es)]
    if mangas:
        M = Manga(C, L['sisa_d'], L['sisa_e'], radios, fin=fin, H=Horma(C, sin=()), d=d * .7); so = M.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); ba = M.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio'); V.update(so=so, ba=ba)
        for p in (so, ba): p.deforma(lambda u, v, x, y: (x, y * veces))
        pz += [('manga', so), ('mangab', ba)]; par += [('manga.copa_d', 'del.sisa_a'), ('manga.copa_e', 'esp.sisa_a'), ('mangab.copa_d', 'del.sisa_b'), ('mangab.copa_e', 'esp.sisa_b'), ('manga.cos_d', 'mangab.cos_d'), ('manga.cos_t', 'mangab.cos_t')]
    for s, m in (('i', 1), ('d', -1)):
        for n, p in pz: p.pieza(G, f'{n}_{s}', tela, m)
        for a, b in par: (p, e), (q, f) = a.split('.'), b.split('.'); G.cose(f'{p}_{s}.{e}', f'{q}_{s}.{f}')
    G.cose('esp_i.centro', 'esp_d.centro'); G.vista = V; return L, V, H


def lineaP(p, lado=0):
    """x of an edge column of the flat pattern as a function of y"""
    e = p.Y[p.i][:, lado]; e = e[np.argsort(e[:, 1])]; return lambda y: np.interp(y, e[:, 1], e[:, 0])


def levita(C, E):
    """frock coat of about 1828: fitted, waist seam a little high, full skirt to above the knee open in front from the hip and behind below two buttons, long tight sleeve puffed at the shoulder, closed with two rows of buttons"""
    G = Prenda(E['n'] + '_levita'); L, V, H = cuerpo_ceñido(C, G, E, 'levita', E['aparte'], [(0, .080), (.12, .094), (.24, .092), (.38, .078), (.55, .064), (.75, .055), (.90, .046), (1, .044)], **E['corte'])
    HF = Horma(C, llena=cae_recto(C, .98)); la = E.get('faldon', .50); nv = 24; Fd = faldon(HF, L['talle_d'], la, np.linspace(.10, .17, 23), .016, 22, nv, True); Fe = faldon(HF, L['talle_e'], la + .015, np.linspace(.20, .17, 19), .016, 18, nv, True); m = (Fd[:, -1] + Fe[:, -1]) / 2; m[-1] = Fd[-1, -1]; Fd[:, -1] = Fe[:, -1] = m; k1, k2 = nv - 5, nv - 4
    fd = Parche([('bajo', Fd[0])], [('lado', Fd[:, -1])], [('alto', Fd[-1])], [('filo', Fd[:k1 + 1, 0]), ('junta', Fd[k1:, 0])], 22, nv, puntos=Fd).hilo('izq'); Q = Fe[:, ::-1]; fe = Parche([('bajo', Q[0])], [('raja', Q[:k2 + 1, -1]), ('junta', Q[k2:, -1])], [('alto', Q[-1])], [('lado', Q[:, 0])], 18, nv, puntos=Q).hilo('der'); V.update(fd=fd, fe=fe)
    for s, q in (('i', 1), ('d', -1)): fd.pieza(G, f'fdel_{s}', 'levita', q); fe.pieza(G, f'fesp_{s}', 'levita', q); G.cose(f'fdel_{s}.alto', f'del_{s}.talle'); G.cose(f'fesp_{s}.alto', f'esp_{s}.talle'); G.cose(f'fdel_{s}.lado', f'fesp_{s}.lado')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('fdel_i.junta', 'fdel_d.junta'); G.cose('fesp_i.junta', 'fesp_d.junta')
    for n, p in V.items(): print('  ', p.informe(n))
    de = V['de']; x0 = lineaP(de); r1 = siglo17.cierre(x0, [], solapa=.070); cy = de.Y[de.i][:, 0]; t = np.linspace(.10, .93, 4); B_ = [[(x0(y) + z * m, y) for y in np.interp(t, np.linspace(0, 1, len(cy)), cy[:, 1]) for z in [.050 + .018 * (y - cy[0, 1]) / (cy[-1, 1] - cy[0, 1])]] for m in (1, 1)]
    def relieve(G, k, P): return r1(P, 1 if k.endswith('_i') else -1) if k[:4] == 'del_' else np.zeros(len(P)) if k[:5] == 'manga' else sum(pespunte(*cerca(dict(G.p[k].b)[e], P)) for e, _ in G.p[k].b if e in ('filo', 'raja'))
    sg = {s: np.sign(dict((e, np.asarray(q)) for e, q in G.p[f'del_{s}'].b)['costado'][:, 0].mean() - dict((e, np.asarray(q)) for e, q in G.p[f'del_{s}'].b)['centro'][:, 0].mean()) for s in 'id'}
    G.puestos = [(f'del_{s}', [m * x + (0), y], .0100) for s, m in (('i', 1), ('d', -1)) for x, y in B_[0]]; fy = fe.Y[fe.i]; yb = fy[-1, 0, 1]; G.puestos += [(f'esp_{s}', [m * (V['es'].Y[V['es'].i][0, -1, 0] - .036), V['es'].Y[V['es'].i][0, -1, 1] + .012], .0100) for s, m in (('i', 1), ('d', -1))]; G.tela_boton = 1
    from hace import pesos_falda
    G.meta = dict(capas=[E['n'] + '_pantalon', E['n'] + '_pechera'], color=(.03, .04, .10), dobladillo=['bajo', 'filo', 'raja', 'puno'], propio0=True, tope0=.007, cae=200, relieve=relieve, etapas=[dict(h=.017), dict(h=.011), dict(h=.0078)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.02, .86, .93, .78, fdel=.88, fesp=.60), suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'f'), suave(1.05, .80, B['X'][:, 1]), 0), telas=[tj(E['pano']), tj(E['boton'])], niveles=[(.018, .024), (.044, .060), (.090, .115)]); G.L19 = L; return G


def corbatin(C, E, L):
    """the neckcloth of the left half, rows from the collar line up, columns from the front to the nape"""
    HB = Horma(C, sin=()); B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), 30); r = B - [0, 0, -.004]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); a = E.get('corbatin', .066); P = np.stack([B + np.array([0, 1., 0]) * (z * a - .004) - r * (z * .010 - .004 * np.sin(z * np.pi)) for z in np.linspace(0, 1, 9)]); P = HB.aparta(P.reshape(-1, 3), .0065).reshape(P.shape); P[:, 0, 0] = P[:, -1, 0] = 0; return P


def fuera(filas, P, d):
    """rows of a collar pushed straight out from the neck until they are d outside the neckcloth P, at the same angle and height"""
    from scipy.interpolate import griddata
    from scipy.ndimage import gaussian_filter1d
    ej = lambda q: (np.arctan2(q[..., 0], -(q[..., 2] + .004)), q[..., 1], np.hypot(q[..., 0], q[..., 2] + .004)); D = np.concatenate([P[:-1] + (P[1:] - P[:-1]) * t for t in (0, .5)] + [P[-1:]]).reshape(-1, 3); a, y, r = ej(D); a, y, r = np.r_[a, -a], np.r_[y, y], np.r_[r, r]; out = []
    for q, m in zip(filas, d):
        A, Y, R = ej(q); at, yt, _ = ej(P[-1]); o = np.argsort(at); s = griddata((a, y * 12), r, (A, np.minimum(Y, np.interp(A, at[o], yt[o]) - .001) * 12)); falta = np.where(np.isfinite(s) & (Y > P[0, :, 1].min()), np.maximum(s + m - R, 0), 0); g = np.maximum(gaussian_filter1d(falta, 1.5, mode='nearest'), falta); q = q.copy(); q[:, 0] *= (R + g) / R; q[:, 2] = -.004 + (q[:, 2] + .004) * (R + g) / R; out.append(q)
    return out


def solapas(C, E):
    """collar and lapels in one curved piece, as the shawl collars of the 1820s: it stands behind the neck, rolls over and lies on the chest down to where the coat closes"""
    G = Prenda(E['n'] + '_solapas'); H = Horma(C); L = busto(C, E, H, E['aparte'], **E['corte']); L = E['cuello_de'](C, H) if 'cuello_de' in E else L; B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), 160); nu, nv = 44, 16; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; l /= l[-1]; f = np.linspace(.004, 1, nu + 1); B = np.stack([np.interp(f, l, B[:, k]) for k in range(3)], 1); B[-1, 0] = 0; up = np.array([0, 1., 0])
    ta = np.gradient(B, axis=0); ta /= np.linalg.norm(ta, axis=1, keepdims=True); n = B - H.pega(B, 0.); n /= np.linalg.norm(n, axis=1, keepdims=True); t = np.cross(n, ta); t *= np.sign((t * (B - [0, 1.50, -.01])).sum(1).mean()); t[-1, 0] = 0
    for _ in range(4): t[1:-1] = .5 * t[1:-1] + .25 * (t[2:] + t[:-2])
    t /= np.linalg.norm(t, axis=1, keepdims=True); alto = E.get('pie_cuello', .034) * suave(.42, .66, f); w = E.get('solapa', .082) * suave(-.02, .30, f) ** .8 * (1 - .22 * suave(.55, .80, f)) + .003; pu = .12 + .88 * suave(0, .09, f)[:, None]; w = w * pu[:, 0]; jm = int(np.argmin(np.abs(B[:, 1] - E.get('muesca_y', 1.415)) + (B[:, 2] < .02))); w[jm] *= 1 - E.get('muesca', 0); r = B - [0, 0, -.004]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True)
    filas = [B + n * .001, B + n * .002 + up * (alto * .5)[:, None] - r * (alto * .05)[:, None], B + n * .003 + up * alto[:, None] - r * (alto * .10)[:, None], B + n * (.003 + .005 * pu) + up * (alto * 1.02)[:, None] + t * .004 * pu, B + n * (.003 + .007 * pu) + up * (alto * .55)[:, None] + t * .008 * pu]; HP = Horma(C); filas = fuera(filas, corbatin(C, E, talle(C, HP, d=.008, pit=1.492)), (.003, .0045, .0055, .0095, .011)); k = 11; p = filas[-1]
    for i in range(k): q = H.pega(p + t * (w / k)[:, None], E['aparte'] + .003 + (.005 + .003 * np.sin(np.pi * i / k)) * pu[:, 0]); q[-1, 0] = 0; tt = q - p; tt /= np.linalg.norm(tt, axis=1, keepdims=True) + 1e-9; t = .5 * t + .5 * tt; t /= np.linalg.norm(t, axis=1, keepdims=True); p = q; filas.append(p)
    # cut in two at the line where it turns over: the stand, and the fall with the lapel
    F = np.stack(filas); j0 = int(np.argmax(f >= .45)); vuelta = (F[-1, -1] - F[-1, 0]) @ np.array([0, 0, -1.]) >= 0; gira = lambda q: q[::-1][:, ::-1] if vuelta else q[::-1]; ca = F[2]; ab, de_ = ('nuca', 'punta') if vuelta else ('punta', 'nuca')     # the stand shows its inner face, the fall its outer one: they are the two sides of one cloth that turns over
    P = F[2:][::-1] if vuelta else F[2:][::-1, ::-1]; borde = [('cuello', ca[:j0 + 1]), ('doblez', ca[j0:])]; borde = borde if vuelta else [(k_, q[::-1]) for k_, q in borde[::-1]]; v = Parche([('filo', P[0])], [(ab, P[:, -1])], borde, [(de_, P[:, 0])], nu, len(P) - 1, puntos=P).hilo('medio'); P = gira(F[:3, j0:])[::-1]; q = Parche([('cuello', P[0])], [(de_, P[:, -1])], [('doblez', P[-1])], [(ab, P[:, 0])], nu - j0, 2, puntos=P).hilo('medio'); print('  ', v.informe('fall and lapel'), q.informe('stand')); G.vista = dict(solapa=v, pie=q)
    jc = jm if vuelta else nu - jm
    if E.get('muesca'): v.b['abajo'] = [('filo', jc - 1), ('filo_a', 1), ('filo_b', 1), ('filo_c', nu - jc - 1)]     # lines of their own, so that the corners of the notch stay sharp
    for s, m in (('i', 1), ('d', -1)): v.pieza(G, f'solapa_{s}', 'chaleco', m); q.pieza(G, f'pie_{s}', 'chaleco', m); G.cose(f'pie_{s}.doblez', f'solapa_{s}.doblez')
    G.cose('solapa_i.nuca', 'solapa_d.nuca'); G.cose('pie_i.nuca', 'pie_d.nuca')
    def sujeto(G, M, X, C): n = list(G.p); i = np.unique(np.concatenate([M['W'][M['I'][f'solapa_{s}', 'cuello']] for s in 'id'] + [M['T'][M['pz'] == n.index(f'pie_{s}')].ravel() for s in 'id'])); return i, X[i], 1.
    G.meta = dict(capas=[E['n'] + '_pechera', E['n'] + '_' + E.get('sobre', 'levita')], color=(.02, .02, .04), dobladillo=[], sujeto=[sujeto], sobre=.003, propio0=True, tope0=.004, cae=60, etapas=[dict(h=.012), dict(h=.008), dict(h=.0055)], capa=lambda k: int(k[:3] != 'pie') + (E.get('sobre') == 'frac'), pliegue=dobla_en(G, ('solapa',)), dens=lambda n: lambda P: np.full(len(P), .55), telas=[tj(E['cuello'])]); hilo = siglo17.bordes_con(pespunte, solapa=['filo', 'filo_a', 'filo_b', 'filo_c'] if E.get('muesca') else ['filo']); junta = v.Y[v.i[:, jc]]
    def relieve(G, k, P): # and the seam between collar and lapel, that ends in the notch
        h = hilo(G, k, P)
        if E.get('muesca') and k[:6] == 'solapa': h = h - .0011 * np.exp(-(cerca(junta * [1 if k.endswith('_i') else -1, 1], P)[0] / .0012) ** 2)
        return h
    G.meta['relieve'] = relieve; return G


def pechera(C, E):
    """front of the shirt with its high neckcloth: what shows inside the coat. It does not fall: it is held as it is cut"""
    G = Prenda(E['n'] + '_pechera'); H = Horma(C); L = talle(C, H, d=.008, pit=1.492); y0 = E.get('pechera', 1.16); cd = L['centro_d']; c = tramo(cd, float(np.interp(y0, cd[:, 1], np.linspace(0, 1, len(cd)))), 1); la = H.linea([(.105, y0, .10), (.108, 1.30, .105), (.112, 1.42, .06), (L['hombro'][len(L['hombro']) // 3])], .008, 40); ab = H.linea([c[0], (.055, y0, .13), la[0]], .008, 30); ho = tramo(L['hombro'], 0, 1 / 3); ho[-1] = la[-1]; ab[0], ab[-1] = c[0], la[0]
    p = Parche([('bajo', ab)], [('orilla', la)], [('cuello', L['cuello_d']), ('hombro', ho)], [('centro', c)], nu=18, d=.008, H=H).hilo('izq'); print('  ', p.informe('shirt front')); G.vista = dict(p=p)
    for s, m in (('i', 1), ('d', -1)): p.pieza(G, f'del_{s}', 'camisa', m)
    G.cose('del_i.centro', 'del_d.centro'); P = corbatin(C, E, L)
    cu = Parche([('bajo', P[0])], [('nuca', P[:, -1])], [('alto', P[-1])], [('frente', P[:, 0])], 30, 8, puntos=P).hilo('medio'); G.vista['cu'] = cu; print('  ', cu.informe('neckcloth'))
    for s, m in (('i', 1), ('d', -1)): cu.pieza(G, f'corbatin_{s}', 'camisa', m)
    G.cose('corbatin_i.nuca', 'corbatin_d.nuca'); G.cose('corbatin_i.frente', 'corbatin_d.frente')
    def sujeto(G, M, X, C): return np.arange(len(X)), X, 1.
    def relieve(G, k, P): # the neckcloth is wound twice: slanting folds; the shirt front has fine tucks
        if k[:3] == 'del': return .0004 * np.cos(P[:, 0] / .006 * 2 * np.pi)
        y = (P[:, 1] - P[:, 1].min()) / max(np.ptp(P[:, 1]), 1e-6); m = 1 if k.endswith('_i') else -1; q = y * 3.2 + m * P[:, 0] * 4; return .0016 * (np.abs((q % 1) - .5) * 2) ** .6
    G.meta = dict(capas=[], color=(.80, .78, .72), dobladillo=[], sujeto=[sujeto], etapas=[dict(h=.012), dict(h=.0065)], telas=[tj(E['lino'])], relieve=relieve); return G


def chaleco(C, E):
    """waistcoat buttoned in front, open in a V over the shirt, ending in two small points; its back is of lining cloth, tightened with a strap"""
    G = Prenda(E['n'] + '_chaleco'); K = {q: v for q, v in E.items() if q != 'abierto'}; K['escote'] = E.get('escote_chaleco', 1.33); L, V, H = cuerpo_ceñido(C, G, K, 'chaleco', .012, [], mangas=False, pico=E.get('pico_chaleco', .985), lado=1.030, atras=1.035, hombro=.168, axila=1.270); de = V['de']; x0 = lineaP(de); n = E.get('bot_chaleco', 6); cy = de.Y[de.i][:, 0]; ys = np.interp(np.linspace(.10, .95, n), np.linspace(0, 1, len(cy)), cy[:, 1]); B_ = [(x0(y), y) for y in ys]; G.cose('del_i.centro', 'del_d.centro'); r1 = siglo17.cierre(x0, B_, solapa=.014)
    for q, p in V.items(): print('  ', p.informe(q))
    def relieve(G, k, P):
        b = dict(G.p[k].b); h = sum(pespunte(*cerca(b[e], P)) for e in ('talle', 'sisa_a', 'sisa_b', 'cuello') if e in b)
        if k[:4] == 'del_': # two welted pockets on each side
            m = 1 if k.endswith('_i') else -1; h = h + r1(P, m); c = np.asarray(b['costado']); yb = np.asarray(b['talle'])[:, 1].min()
            for y in (yb + .085, yb + .275): u = (P[:, 0] - x0(np.full(len(P), y))) * m; w = P[:, 1] - y - .10 * (u - .10); d = np.maximum(np.abs(u - .098) - .042, np.abs(w) - .008); h = h + .0011 * suave(.0012, -.0012, d) - .0005 * np.exp(-((d - .0016) / .0009) ** 2)
        else: y = P[:, 1] - np.asarray(b['talle'])[:, 1].min(); h = h + .0012 * suave(.0015, -.0015, np.abs(y - .075) - .011)
        return h
    G.puestos, G.tela_boton = [('del_i', b, E.get('r_chaleco', .0066)) for b in B_], 1
    G.meta = dict(capas=[E['n'] + '_pantalon', E['n'] + '_pechera'], color=(.05, .05, .055), dobladillo=['talle', 'sisa_a', 'sisa_b'], propio0=True, tope0=.006, cae=120, relieve=relieve, sobre=.0025, etapas=[dict(h=.015), dict(h=.010), dict(h=.0072)], clase='fija', orden=1, oculta=lambda k, X: np.minimum(-.012 - X[:, 2], X[:, 1] - 1.07), telas=[tj(E['chaleco']), tj(E['boton_ch'] if 'boton_ch' in E else E['boton'])]); return G


def frac(C, E):
    """tail coat of the 1880s, worn open: fitted body cut straight across at the waist in front, and behind two tails that narrow down to the hollow of the knee"""
    G = Prenda(E['n'] + '_frac'); L, V, H = cuerpo_ceñido(C, G, E, 'levita', E['aparte'], [(0, .080), (.15, .084), (.35, .077), (.55, .066), (.75, .057), (.90, .048), (1, .045)], **E['corte'])
    HF = Horma(C, llena=cae_recto(C, .98)); nv = 26; F = faldon(HF, L['talle_e'], E.get('faldon', .55), np.linspace(.15, .10, 17), .018, 16, nv, True)
    for i, q in enumerate(np.linspace(1, 0, nv + 1)): F[i] = pasos(tramo(F[i], 0, 1 - .42 * q ** .8), 16)   # the outer edge runs in towards the middle
    Q = F[:, ::-1]; k = nv - 3; fe = Parche([('bajo', Q[0])], [('raja', Q[:k + 1, -1]), ('junta', Q[k:, -1])], [('alto', Q[-1])], [('filo', Q[:, 0])], 16, nv, puntos=Q).hilo('der'); V['fe'] = fe
    for s, q in (('i', 1), ('d', -1)): fe.pieza(G, f'fesp_{s}', 'levita', q); G.cose(f'fesp_{s}.alto', f'esp_{s}.talle')
    G.cose('fesp_i.junta', 'fesp_d.junta')
    for n, p in V.items(): print('  ', p.informe(n))
    es = V['es'].Y[V['es'].i]; de = V['de'].Y[V['de'].i]; x0 = lineaP(V['de']); G.puestos = [(f'esp_{s}', [m * (es[0, -1, 0] - .034), es[0, -1, 1] + .012], .0095) for s, m in (('i', 1), ('d', -1))] + [(f'del_{s}', [m * (x0(y) + .022 + .02 * j), y], .0090) for s, m in (('i', 1), ('d', -1)) for j, y in enumerate(de[0, 0, 1] + np.array([.030, .085, .140]))]; G.tela_boton = 1
    def relieve(G, k, P): b = dict(G.p[k].b); return sum((pespunte(*cerca(b[e], P)) for e in ('centro', 'filo', 'raja') + (('talle',) if k[:3] == 'del' else ()) if e in b and not (e == 'centro' and k[:3] == 'esp')), np.zeros(len(P)))
    from hace import pesos_falda
    G.meta = dict(capas=[E['n'] + '_pantalon', E['n'] + '_pechera', E['n'] + '_chaleco'], color=(.03, .045, .035), dobladillo=['bajo', 'filo', 'raja', 'puno', 'talle', 'centro'], propio0=True, tope0=.007, cae=200, relieve=relieve, sobre=.0045, capa=1, etapas=[dict(h=.017), dict(h=.011), dict(h=.0078)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.00, .84, .97, .82, fesp=.75), suelto=lambda B, C: np.where(np.char.startswith(B['p'].astype(str), 'f'), suave(1.05, .80, B['X'][:, 1]), 0), telas=[tj(E['pano']), tj(E['boton'])], niveles=[(.018, .024), (.044, .060), (.090, .115)]); return G


def molde_chaqueta(C, E): return saco(C, lambda y: E['aparte'] + .006 * suave(1.36, 1.15, y), bajo=E.get('largo_chaqueta', .80), abre=.05, cadera=.95, nu=28, frente=.066, H=Horma(C, llena=cae_recto(C, 1.12)), axila=1.290, hombro=.200)


def cuello_chaqueta(E, y1):
    """for solapas: the edge of the sack coat from the turn of the lapel (height y1) to the nape"""
    def f(C, H): L = molde_chaqueta(C, E).L; c = L['centro_d']; k = c[:, 1] > y1; return dict(cuello_d=np.vstack([c[k], L['cuello_d'][1:]]), cuello_e=L['cuello_e'])
    return f


def chaqueta(C, E):
    """short sack coat of about 1900, worn open: hangs straight from the shoulder to below the hip, no waist seam"""
    G = Prenda(E['n'] + '_chaqueta'); R = molde_chaqueta(C, E); M = R.manga([(0, .080), (.2, .082), (.5, .070), (.8, .056), (1, .047)], fin=.955, d=.009); R.hojas(M, 1.05); R.monta(G, 'levita', 'levita', delante='abierto')
    ce = np.asarray(dict(G.p['del_i'].b)['centro'], float); ce = ce[np.argsort(ce[:, 1])]; y0 = ce[0, 1]; x0 = lambda y: np.interp(y, ce[:, 1], ce[:, 0])
    G.puestos = [('del_d', [-(x0(y0 + y) + .020), y0 + y], .0095) for y in (.20, .305, .41)]; G.tela_boton = 1
    def relieve(G, k, P):
        b = dict(G.p[k].b); h = sum((pespunte(*cerca(b[e], P)) for e in ('centro', 'bajo', 'puno') if e in b and not (e == 'centro' and k[:3] == 'esp')), np.zeros(len(P)))
        if k[:3] == 'del': # a pocket with its flap on each side, and a small one for the watch on the left breast
            m = 1 if k.endswith('_i') else -1; u, y = P[:, 0] * m, P[:, 1] - y0
            for c, a, l, g, r in [(.128, .172, .070, .024, .010)] + [(.112, .500, .043, .010, .002)] * (m > 0): d = np.hypot(np.maximum(np.abs(u - x0(y0 + a) - c) - l + r, 0), np.maximum(np.abs(y - a) - g + r, 0)) - r; h = h + .0013 * suave(.0012, -.0012, d) - .0007 * np.exp(-((d - .0018) / .0010) ** 2) + pespunte(np.maximum(-d, 0) + 9 * (d > 0), u + y)
            if m > 0: # buttonholes
                for z in (.20, .305, .41): h = h - .0008 * np.exp(-((y - z) / .0011) ** 2) * suave(.012, .010, np.abs(u - x0(y0 + z) - .020))
        return h
    from hace import pesos_falda
    G.meta = dict(capas=[E['n'] + '_pantalon', E['n'] + '_pechera', E['n'] + '_chaleco'], color=(.04, .04, .045), dobladillo=['bajo', 'puno', 'centro'], propio0=True, tope0=.007, cae=200, relieve=relieve, sobre=.003, etapas=[dict(h=.017), dict(h=.011), dict(h=.0078)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(.96, .84, 1.00, .84, **{'del': .88}), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, 0, suave(1.05, .84, B['X'][:, 1])), telas=[tj(E['pano']), tj(E['boton'])], niveles=[(.018, .024), (.044, .060), (.090, .115)]); return G
