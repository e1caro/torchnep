"""Madeja, of Almohad Isbiliya, about 1200: a long aljuba of indigo wool, cut on the straight thread as coats then were (straight front and back, wedges let into the sides, wide straight sleeves), open in front down to the bare feet; bands of Kufic lettering sewn on at the hem, the upper arm and the wrist, as the tiraz workshops did: "al-yumn", good fortune, over and over. Under it wide linen trousers drawn in at the ankle, and the faded sweatshirt that somebody dropped from Above."""
import numpy as np, siglo17
from saco import *
from siglo17 import tj, TELAS

TELAS['aljuba'] = dict(peso=.34, ku=1300, kv=1500, ks=170, b=(5.5e-5, 7.5e-5), mu=.5, g=.0016)     # fine worsted wool
TELAS['felpa'] = dict(peso=.30, ku=700, kv=800, ks=260, b=(6e-5, 6e-5), mu=.5, g=.0018)     # sweatshirt
TELAS['zaragüelles'] = dict(peso=.17, ku=900, kv=1000, ks=80, b=(1.1e-5, 1.4e-5), mu=.45, g=.0012)
ANIL, ORO, SEDA = '242f78', 'b89a56', '7a1a22'


def a_mujer(P):
    """from the places of the man that talle() is written for to those of the woman's body"""
    P = np.array(P, float); y = P[..., 1]; al = [0, .80, .895, 1.05, 1.12, 1.305, 1.43, 1.47, 1.521, 1.56]; P[..., 0] *= np.interp(y, [.9, 1.1, 1.3, 1.45, 1.55], [.98, .90, .84, .82, .84]); P[..., 2] += np.interp(y, [.95, 1.2, 1.45], [0, -.020, -.040]); P[..., 1] = np.interp(y, al, [0, .82, .923, 1.06, 1.13, 1.255, 1.372, 1.412, 1.455, 1.490]); return P


def cose_letras(borde, h0, uni, margen=.03, dos=True):
    """outlines of a band of lettering along an edge of the pattern: borde, points from left to right as seen from outside; h0: how far above it the band begins; uni: size of the unit, metres"""
    b = np.asarray(borde, float); b = pasos(b, 60); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(b, axis=0), axis=1))]; t = np.gradient(b, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; n *= np.sign(n[:, 1].mean())
    en = lambda s, h: np.stack([np.interp(s, l, b[:, i]) + np.interp(s, l, n[:, i]) * h for i in (0, 1)], -1); caja = lambda s0, h_0, s1, h1: en(np.array([s0, s1, s1, s0]), np.array([h_0, h_0, h1, h1]))
    # al-yumn from right to left: alif; lam, ya and mim on one line; the nun goes below it and turns up. x to the right, in units
    A = [(13, 0, 14, 7), (11, 0, 12, 7), (1.9, 0, 12, 1), (8.6, 1, 9.6, 3.2), (4.6, 1, 5.5, 3.2), (6.6, 1, 7.5, 3.2), (4.6, 2.5, 7.5, 3.4), (1.9, 0, 2.9, 3.0), (1.9, -2.2, 2.9, 0), (-.8, -2.2, 2.9, -1.3), (-.8, -2.2, .1, .2)]; largo_, paso = 14.8, 18.4
    o = []; L_ = l[-1]; k = max(1, int((L_ - 2 * margen + (paso - largo_) * uni) / (paso * uni))); p = L_ / 2 - (k * paso - (paso - largo_)) / 2 * uni + .8 * uni; base = h0 + 3.6 * uni
    for i in range(k):
        x = p + i * paso * uni; o += [caja(x + a * uni, base + b_ * uni, x + c * uni, base + d * uni) for a, b_, c, d in A]
        if i < k - 1: x += (14 + paso - .8) / 2 * uni; r = 1.05 * uni; h = base + 3.2 * uni; o.append(en(np.array([x, x + r, x, x - r]), np.array([h - r, h, h + r, h])))
    s = np.linspace(0, L_, max(3, int(L_ / .035))); fr = lambda h1, h2: np.vstack([en(s, h1), en(s[::-1], h2)]); o.append(fr(h0, h0 + .8 * uni))
    if dos: o.append(fr(base + 8.2 * uni, base + 9.0 * uni))
    return o


def bajo_aljuba(margen):
    """for `oculta`: what lies under the coat and further than margen from its edges never shows and could only come through"""
    f = []
    def g(X):
        if not f: from remata import bajo; f.append(bajo('madeja_aljuba', margen, .16, cuello=(1.40, .030)))
        return f[0](X)
    return g


def aljuba(C):
    G = Prenda('madeja_aljuba'); R = saco(C, lambda y: .017 + .016 * suave(1.38, 1.20, y) + .018 * suave(1.08, .90, y), bajo=.150, abre=.115, cadera=.945, nu=34, H=Horma(C, llena=cae_recto(C, 1.10)), frente=.050, axila=1.275, hombro=.212, a=a_mujer)
    M = R.manga([(0, .080), (.2, .084), (.5, .085), (.8, .090), (1, .096)], fin=.955, d=.010); R.hojas(M, 1.02); R.monta(G, 'aljuba', 'aljuba', delante='abierto')
    for l in 'id': p = G.p[f'del_{l}']; p.b = [('filo' if n == 'centro' else n, q) for n, q in p.b]     # only the open front is turned in, not the seam of the back
    def izq_der(p, e): b = dict((n, np.array(q)) for n, q in G.p[p].b)[e]; return b if b[0, 0] < b[-1, 0] else b[::-1]
    G.parches = [(f'{p}_{l}', q, 1) for l in 'id' for p in ('del', 'esp') for q in cose_letras(izq_der(f'{p}_{l}', 'bajo'), .012, .0110, .008)]
    for l in 'id':
        b = izq_der(f'manga_{l}', 'puno'); G.parches += [(f'manga_{l}', q, 1) for q in cose_letras(b, .010, .0044, .012)]
        q = np.array([p for n, e in G.p[f'manga_{l}'].b for p in e]); y = b[:, 1].mean() + .285; lados = [np.array(e) for n, e in G.p[f'manga_{l}'].b if n.startswith('cos')]; x = sorted(np.interp(y, *(e[np.argsort(e[:, 1])].T[::-1])) for e in lados); G.parches += [(f'manga_{l}', q, 1) for q in cose_letras([[x[0], y], [x[1], y]], 0, .0050, .012)]
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - 1.035) < .022), 0] = .93; return o   # where the sash goes
    from hace import pesos_falda
    G.meta = dict(capas=['madeja_sudadera', 'madeja_zaraguelles'], color=(.09, .11, .35), dobladillo=['bajo', 'puno', 'filo'], propio0=True, tope0=.008, cae=240, goma=goma, sobre=.0035, etapas=[dict(h=.018), dict(h=.012), dict(h=.008)], clase='falda', orden=2, pesos=siglo17.pesos_abierto(1.00, .86, 1.00, .84, **{'del': .88}), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, 0, suave(1.00, .78, B['X'][:, 1])),
        telas=[tj(('lana', ANIL)), tj(('saten', ORO))], niveles=[(.018, .026), (.045, .065), (.090, .120)], mueve=lambda k, X: X + np.c_[(1 if k.endswith('_i') else -1) * .026 * suave(.62, .36, X[:, 1]) * suave(.17, .02, np.abs(X[:, 0])), np.zeros((len(X), 2))] if k[:3] == 'del' else X); return G     # the fronts do not lie one on the other: the game would take their hems for sewn together


def sudadera(C):
    """no sleeves: they would never be seen inside those of the coat"""
    G = Prenda('madeja_sudadera'); R = saco(C, lambda y: .012 + .010 * suave(1.36, 1.15, y), bajo=.905, abre=-.06, cadera=.950, nu=26, no=(.30, .34), H=Horma(C), axila=1.300, hombro=.190, cuello=(.076, 1.540), pit=1.482, nuca=1.532, a=a_mujer); R.monta(G, 'felpa')
    def goma(G, M): v = M['V'][M['TV']].mean(1)[:, 1]; o = np.ones((len(v), 2)); y = M['X'][M['T']].mean(1)[:, 1]; o[y < .940, 0] = .90; return o
    def relieve(G, k, P): # ribs at the hem and round the neck
        b = dict(G.p[k].b); h = 0
        for e, a in (('bajo', .036), ('cuello', .022)): d, t = cerca_(np.asarray(b[e]), P); h = h + .0005 * np.sin(t / .0042 * 2 * np.pi) * suave(a + .001, a - .001, d) - .0006 * np.exp(-((d - a) / .0011) ** 2)
        return h
    G.meta = dict(capas=[], color=(.75, .75, .72), dobladillo=[], cae=140, goma=goma, relieve=relieve, etapas=[dict(h=.018), dict(h=.012), dict(h=.008)], telas=[tj(('punto', 'c9c6ba'))]); f = bajo_aljuba(.035); G.meta['oculta'] = lambda k, X: np.maximum(.985 - X[:, 1], f(X)); return G     # tucked into the drawers


cerca_ = siglo17.cerca


def zaraguelles(C):
    """wide drawers of raw linen: each leg a front and a back, gathered on a string at the waist and at the ankle"""
    G = Prenda('madeja_zaraguelles'); H = Horma(C, sin=()); X = C.X; g = C.grupo('Hand', 'Finger', 'Forearm') < .3; ys = np.linspace(.135, 1.000, 60); ro = .790   # where the legs part
    caja = np.array([[X[k, 0].min(), X[k, 0].max(), X[k, 2].min(), X[k, 2].max()] for y in ys for k in [np.flatnonzero((np.abs(X[:, 1] - max(y, .16)) < .014) & (X[:, 0] > 0) & g)]]); caja[ys > ro + .01, 0] = .0
    for _ in range(3): caja[1:-1] = .5 * caja[1:-1] + .25 * (caja[2:] + caja[:-2])
    nu = 24; u = np.linspace(0, 1, nu + 1); an = .028 * suave(1.0, .90, ys) * suave(.12, .24, ys) + .009; P = {}
    for n, sg in (('del', 1), ('tra', -1)):
        Q = np.zeros((60, nu + 1, 3))
        for i, y in enumerate(ys):
            x0, x1, z0, z1 = caja[i]; e = an[i]; t = suave(ro - .004, ro + .095, y); w = u * np.pi / 2 * (2 - t); c = (x0 + x1) / 2; rx = (x1 - x0) / 2 + e; dentro_ = max(c - rx, .004); a = (c + rx - dentro_) / 2; cz = (z0 + z1) / 2; rz = (z1 - z0) / 2 + e
            pierna = np.c_[dentro_ + a - a * np.cos(u * np.pi), np.full(nu + 1, y), cz + sg * rz * np.sin(u * np.pi) ** .8]; tronco = np.c_[(x1 + e) * np.sin(u * np.pi / 2), np.full(nu + 1, y), cz + sg * rz * np.cos(u * np.pi / 2) ** .8]; Q[i] = pierna * (1 - t) + tronco * t
            if t > .999: Q[i, 0, 0] = 0
        P[n] = Q
    m = (P['del'][:, -1] + P['tra'][:, -1]) / 2; P['del'][:, -1] = P['tra'][:, -1] = m; k = int(np.searchsorted(ys, ro)); m = (P['del'][:k + 1, 0] + P['tra'][:k + 1, 0]) / 2; P['del'][:k + 1, 0] = P['tra'][:k + 1, 0] = m
    for n in P: # the fork seam stays in the middle; the inside is smoothed and kept off the body
        q = P[n]; e = pasos(H.aparta(q[k:, 0], .009), len(q) - k - 1); e[1:, 0] = np.where(e[1:, 1] > ro + .02, 0, e[1:, 0] * .5); e[0] = q[k, 0]; q[k:, 0] = e
        for _ in range(60): s = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4; q[1:-1, 1:-1] = H.aparta(s.reshape(-1, 3), np.interp(s[..., 1].ravel(), ys, an)).reshape(s.shape)
    pz = {}
    for n in P:
        q = P[n] if n == 'del' else P[n][:, ::-1]; lad = [('entre', q[:k + 1, 0 if n == 'del' else -1]), ('tiro', q[k:, 0 if n == 'del' else -1])]; fu = [('fuera', q[:, -1 if n == 'del' else 0])]; p = Parche([('bajo', q[0])], fu if n == 'del' else lad, [('cintura', q[-1])], lad if n == 'del' else fu, nu, 59, puntos=q).hilo('medio'); p.deforma(lambda u, v, x, y: (x * (1.22 + .10 * suave(.12, 0, v)), y * 1.035)); pz[n] = p; print('  ', p.informe(n))
    for s, m in (('i', 1), ('d', -1)):
        for n in pz: pz[n].pieza(G, f'{n}_{s}', 'zaragüelles', m)
        G.cose(f'del_{s}.fuera', f'tra_{s}.fuera'); G.cose(f'del_{s}.entre', f'tra_{s}.entre')
    for n in pz: G.cose(f'{n}_i.tiro', f'{n}_d.tiro')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; o = np.ones((len(y), 2)); o[y > .982, 0] = .74; o[y < .160, 0] = .46; return o
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'{n}_{s}', 'cintura']] for s in 'id' for n in pz])); return i, X[i], .6
    G.vista = pz; G.meta = dict(capas=[], color=(.62, .57, .44), dobladillo=['bajo'], cae=220, goma=goma, sujeto=[sujeto], propio0=True, tope0=.007, etapas=[dict(h=.017), dict(h=.012), dict(h=.008)], telas=[tj(('lino', 'b7ab8c'))]); from remata import enjuta; f = bajo_aljuba(0); G.meta.update(capa=1, mueve=enjuta(C, .108, .42, .60), cortada=True, oculta=lambda k, X: f(X) - (.17 if k[:3] == 'tra' else np.interp(X[:, 1], [.72, .80, .92], [.60, .19, .080]))); return G     # the front stays whole from the hip down: the open coat shows it at every step


def manto(C):
    """the coat as a file of its own: it swings"""
    from remata import une
    return une('madeja_abrigo', [aljuba(C)])


def madeja(C):
    from remata import une
    return une('madeja', [zaraguelles(C), sudadera(C)], primero=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
