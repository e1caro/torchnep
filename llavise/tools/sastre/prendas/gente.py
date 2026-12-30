"""The clothes of the people of Below, who are most of those one meets: the body of one century, the head of another. Each garment is one file for men (gentem.py) and one for women (gentef.py), dyed for each wearer by js/people.js.
E: n, name before each garment; a: from the man's body to the woman's; k: her heights over his; calle: the body with street clothes on, for what is worn open or over them"""
import sys, numpy as np, siglo17, siglo19, mujeres, encarna, adornos as ad
from saco import *
from siglo17 import tj, TELAS, cerca, pespunte
from bloques import falda, pretina, Casco, hinchada

TELAS['basta'] = dict(peso=.40, ku=1300, kv=1500, ks=180, b=(6.5e-5, 8.5e-5), mu=.55, g=.0022)      # coarse wool, worn soft
TELAS['pañete'] = dict(peso=.44, ku=1500, kv=1700, ks=220, b=(8.0e-5, 1.0e-4), mu=.5, g=.0024)       # fulled wool of capes and coats
TELAS['chal'] = dict(peso=.24, ku=800, kv=900, ks=60, b=(1.6e-5, 1.8e-5), mu=.5, g=.0014)             # fine wool of shawls: heavy for how soft it is
NIV = [(.027, .042), (.046, .068), (.090, .130)]
RAYAS = dict(paso=.128, c=[[.93, .40], [.13, .50], [.93, .56], [.13, .60], [.93, .66], [.13, 1.]])      # woven stripes: how much of the light of the dye, and where each ends
TIRAZ = [.20, .275]                     # the lettered band on the upper arm: from and to, along the sleeve
trozo = lambda B, *k: np.array([any(q in str(p) for q in k) for p in B['p']])


def gruesa(n, g):
    """for G.meta['bultos']: the garment n, already draped, made so much thicker, for what is worn over it with room to walk"""
    def f(C): C.sale = getattr(C, 'sale', sys.argv[3]); return hinchada(C, n, g)(C)
    return f


def sin_manos(C):
    """what was draped without forearms (quita) is shaded without them too, or they leave dark spots where they came through"""
    if 'hace' in sys.argv[0]: C.F = C.F[C.grupo('Forearm', 'Hand', 'Finger')[C.F].mean(1) < .5]


def talle_de(F, y, alto, n=180):
    """the outline of the draped cloth round the waist, as something pulled tight over it lies: radius by height (5 rows) and angle (n), and its middle"""
    X = F.X[(np.abs(F.X[:, 1] - y) < alto / 2 + .02) & (np.abs(F.X[:, 0]) < .27)]; c = np.array([0, (X[:, 2].max() + X[:, 2].min()) / 2]); a = np.arctan2(X[:, 0], X[:, 2] - c[1]); q = np.hypot(X[:, 0], X[:, 2] - c[1]); t = np.arange(n) * 2 * np.pi / n; R = np.zeros((5, n))
    for k, h in enumerate(np.linspace(-.5, .5, 5) * alto):
        m = np.abs(X[:, 1] - y - h) < .009
        for w in range(n): d = np.abs((a[m] - t[w] + np.pi) % (2 * np.pi) - np.pi) < .10; R[k, w] = q[m][d].max() if d.any() else np.nan
        R[k] = np.interp(t, t[~np.isnan(R[k])], R[k][~np.isnan(R[k])], period=2 * np.pi)
    for _ in range(10): R = .5 * R + .25 * (np.roll(R, 1, 1) + np.roll(R, -1, 1))
    return .55 * R[2] + .45 * R, t, c


def cinturon(F, i, G, y, alto, zona=1, vueltas=0, pre=''):
    """a belt pulled tight on the finished cloth at the height y; vueltas: a sash, wound so many times, whose turns show; pre: what the names of the pieces begin with in a joined garment (remata.une)"""
    R, t, c = talle_de(F, y, alto); m = (60, 30, 14)[i]; h = np.r_[-.5, np.linspace(-.5, .5, (7 if vueltas else 3, 2, 2)[i]), .5]; n = len(h); g = np.linspace(0, 2 * np.pi, m + 1); aire = (.0040, .0060, .0100)[i]; canto = np.r_[-.012, (.0030, .0025, .0015)[i] + (vueltas > 0) * (i == 0) * .0022 * np.abs(np.cos(np.pi * h[1:-1] * vueltas)), -.012]      # the first and the last row go straight into the cloth: what shows is a clean edge
    A = np.array([[np.interp(a, t, [np.interp(k, np.linspace(-.5, .5, 5), R[:, w]) for w in range(len(t))], period=2 * np.pi) for a in g] for k in h]) + (aire + canto)[:, None]; P = np.stack([np.sin(g)[None] * A, np.repeat((y + h * alto)[:, None], m + 1, 1) + (vueltas > 0) * .004 * np.sin(g * 2 + 1)[None], c[1] + np.cos(g)[None] * A], -1); N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); s_ = np.sign((N * (P - [0, 0, c[1]]) * [1, 0, 1]).sum(-1, keepdims=True)); N *= np.where(s_ == 0, 1, s_); N /= np.linalg.norm(N, axis=-1, keepdims=True); N[:, 0] = N[:, -1] = (N[:, 0] + N[:, -1]) / np.linalg.norm(N[:, 0] + N[:, -1], axis=-1, keepdims=True)
    T = ad.malla_de(P); Q, M = P.reshape(-1, 3), N.reshape(-1, 3); k = (np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]) * M[T[:, 0]]).sum(1) < 0; T[k] = T[k][:, ::-1]; e = ad.pon(F, Q, M, T, zona, np.stack(np.broadcast_arrays(g[None] * .16, (h * alto)[:, None]), -1).reshape(-1, 2), junto=np.repeat(P[n // 2][None], n, 0).reshape(-1, 3), piezas=[pre + k for k in ('del_i', 'esp_i', 'esp_d', 'del_d')]); e['fuera'] = 0; return e


def hebilla(F, i, G, y, w=.050, h=.056, r=.0036, zona=2, pre=''):
    """its iron buckle, in the middle of the front, at the height y: a square frame and the tongue"""
    if i > 1: return []
    R, t, c = talle_de(F, y, .044); X0 = np.array([0, y, c[1] + R[2, 0] + (.0070, .0100)[i]]); q = lambda x, z: X0 + np.array([x, z, 0]); L = []
    for a, b in (((-w, -h), (w, -h)), ((w, -h), (w, h)), ((w, h), (-w, h)), ((-w, h), (-w, -h)), ((-w * .9, 0), (w * 1.1, 0)))[:5 if i == 0 else 4]:
        A, B = q(a[0] / 2, a[1] / 2), q(b[0] / 2, b[1] / 2); d = (B - A) / np.linalg.norm(B - A); s = np.cross(d, [0, 0, 1.]); n = np.array([0, 0, 1.]); A, B = A - d * r * .7, B + d * r * .7; P = np.array([[A + s * r - n * r, B + s * r - n * r], [A + s * r * .8 + n * r * .5, B + s * r * .8 + n * r * .5], [A - s * r * .8 + n * r * .5, B - s * r * .8 + n * r * .5], [A - s * r - n * r, B - s * r - n * r]]); N = np.array([[s, s], [s * .5 + n, s * .5 + n], [-s * .5 + n, -s * .5 + n], [-s, -s]]); N /= np.linalg.norm(N, axis=-1, keepdims=True); L.append((P.reshape(-1, 3), N.reshape(-1, 3), ad.malla_de(P)))
    P, N, T = ad.junta_partes(L); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = np.where(((g * N[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); e = ad.pon(F, P, N, T, zona, P[:, :2], junto=np.repeat(X0[None], len(P), 0), piezas=[pre + 'del_i', pre + 'del_d']); e['fuera'] = 0; return [e]


def sayo(C, E):
    """tunic of the first centuries: one cloth from the shoulder to the knee, cut like a T, narrow sleeves to the wrist, drawn in by a leather belt over which it blouses a little"""
    G = Prenda(E['n'] + '_sayo'); yc = E.get('cinto', 1.03); H = Horma(C); R = saco(C, lambda y: .016 + .022 * suave(1.44, 1.20, y), bajo=.455 * E['k'], cadera=yc - .03, nu=36, H=H, cae=pliegues(H, ondas=8.5, hondo=.030, abre=.105, delante=(.55, .95), medio=.30), axila=1.275, hombro=.208, a=E['a'])
    M = R.manga([(0, .086), (.22, .078), (.5, .071), (.8, .062), (1, .054)], fin=.97, d=.010); R.hojas(M, 1.03); R.monta(G, 'basta', 'basta')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - yc) < .020), 0] = .76; return o
    hilo = mujeres.puntadas('bajo', 'puno', 'cuello')
    def relieve(G, k, P): # a flat braid on neck, cuffs and hem, a finger from the edge
        b = dict(G.p[k].b); h = hilo(G, k, P)
        for e in ('bajo', 'puno', 'cuello'):
            if e in b: d = cerca(np.asarray(b[e], float), P)[0]; h = h + .0011 * suave(.012, .0135, d) * suave(.034, .0325, d) + .0004 * np.cos(cerca(np.asarray(b[e], float), P)[1] / .0055 * np.pi) * suave(.0135, .015, d) * suave(.0325, .031, d)
        return h
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.32, .22, .13), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=220, rigor=8., goma=goma, relieve=relieve, etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=1, pesos=pesos_falda(1.00, .86), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(.98, .72, B['X'][:, 1])),
        telas=[dict(tela='lana', color='6a5236'), dict(tela='cuero', color='3a2416'), dict(tela='metal', color='6d6a64')], niveles=NIV, adornos=lambda G, F, i: [cinturon(F, i, G, yc, .044)] + hebilla(F, i, G, yc), dens=lambda n: lambda P: np.interp(P[:, 1], [1.30, 1.42], [1., .8]) if n[:5] != 'manga' else np.full(len(P), .95)); return G


def listas(C, E):
    """gown of the city of the Almohads: striped wool to the ankle, sleeves wide from the elbow on, a sash, and woven bands of letters round the hem and on the upper arms"""
    G = Prenda(E['n'] + '_listas'); yc = 1.03 * E['k']; H = Horma(C); R = saco(C, lambda y: .017 + .024 * suave(1.44, 1.20, y), bajo=.118 * E['k'], cadera=yc - .03, nu=38, H=H, cae=pliegues(H, ondas=8.5, hondo=.033, abre=.082, delante=(.55, .95), medio=.30), axila=1.265 * E['k'] + .01 * (E['k'] < 1), hombro=.208, a=E['a'])
    M = R.manga([(0, .090), (.25, .090), (.5, .091), (.8, .094), (1, .097)], fin=.70, d=.012); R.hojas(M, 1.03); R.monta(G, 'basta', 'basta')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - yc) < .028), 0] = .74; return o
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.5, .45, .35), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=260, rigor=8., goma=goma, relieve=mujeres.puntadas('bajo', 'puno', 'cuello'), etapas=[dict(h=.020), dict(h=.0125), dict(h=.0090)], clase='falda', orden=1, pesos=pesos_falda(1.00 * E['k'], .86 * E['k']), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(.98, .72, B['X'][:, 1])),
        zona=lambda B: np.where(trozo(B, 'manga'), 1, 0), telas=[dict(tela='lana', color='c8b894', rayas=RAYAS, dibujo=dict(img='letrero.webp', paso=[.30, .075], y=[.030, .105])), dict(tela='lana', color='c8b894', rayas=RAYAS, dibujo=dict(img='letrero.webp', paso=[.30, .075], y=TIRAZ)), dict(tela='lana', color='7a2230')], niveles=[(.026, .040), (.050, .076), (.10, .14)], adornos=lambda G, F, i: [cinturon(F, i, G, yc, .066, 2, vueltas=4)], dens=lambda n: lambda P: np.interp(P[:, 1], [1.60, 1.72], [1., .8]) if n[:5] != 'manga' else np.full(len(P), .95)); return G


def baja_brazos(C, g):
    """the body with its arms down (g degrees), in place: capes are draped on it, as they are worn; draped with the arms out they fall in folds that go through the chest once the arms come down"""
    from corte import brazos_abajo
    C.__dict__.update(brazos_abajo(C, g).__dict__)


def puesta(n, g, k=.014):
    """for G.meta['bultos'] of those capes: the garment n thickened (k at the chest, .030 from the hips down) and with its arms down too"""
    def f(D):
        import copy; from hace import normales, vecinos
        C = copy.copy(D).pon(np.tile(np.eye(4), (len(D.nombres), 1, 1))); X, T = gruesa(n, .001)(C)[:2]; N = normales(X, T); W = C.pesos(X)[0]; K = vecinos(T, len(X))
        for _ in range(8): W = .5 * W + .5 * (K @ W); N = .5 * N + .5 * (K @ N)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; X = X + N * (.030 + (k - .030) * suave(1.02, 1.20, X[:, 1]))[:, None]; return D.piel(X, W, D.M), T
    return f


def desviste(C, G, g, pesos):
    """back to the skeleton's rest, once, before hace.py reads the drape: the shares that take it there are kept, so that the game brings it back as it hung"""
    if 'hace' not in sys.argv[0]: return
    from corte import brazos_abajo; from hace import Fina
    f = f'{sys.argv[3]}/{G.n}.npz'; q = dict(np.load(f, allow_pickle=False))
    if 'Wp' not in q: D = brazos_abajo(C, g); F = Fina(q, D, G); W = pesos(G, F, D); q.update(X=D.desnuda(F.X, W), Wp=W, Xp=F.X); np.savez_compressed(f, **q)
    G.meta['pesos'] = lambda G, F, C: F.q['Wp']


def pesos_manto(G, F, C, sigue=(.22, .62)):
    """a cape hangs from the upper back; what lies on the arm goes with it, less the lower it hangs"""
    from hace import pesos_cuerpo, vecinos
    W = pesos_cuerpo(G, F, C); n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; S = np.zeros_like(W); K = vecinos(F.T, len(F.X))
    for s in 'LR': S[:, n[f'{s}_UpperArm']] = .92 * suave(.15, .85, W[:, [n[f'{s}_{q}'] for q in ('UpperArm', 'Forearm', 'Hand')]].sum(1)) * (1 - suave(*sigue, C.J[f'{s}_UpperArm'][1] - F.X[:, 1]))
    for _ in range(100): S = .4 * S + .6 * (K @ S)
    S[:, n['Spine2']] = 1 - S.sum(1) + S[:, n['Spine2']]; return S


def cordel(F, i, P, r=.0024, zona=0, lados=(6, 4, 3), ancla=None, **k):
    """a round cord along the places P"""
    P = np.asarray(P, float)[::(1, 2, 4)[i]] if i < 2 else np.asarray(P, float)[[0, len(P) // 2, -1]]; m = lados[i]; t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t, [0, 1., 0]); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(t, u); a = np.arange(m + 1) * 2 * np.pi / m; N = np.cos(a)[:, None, None] * u + np.sin(a)[:, None, None] * v; X = P + N * r; T = ad.malla_de(X); X, N = X.reshape(-1, 3), N.reshape(-1, 3)
    c = (np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]) * N[T[:, 0]]).sum(1) < 0; T[c] = T[c][:, ::-1]; e = ad.pon(F, X, N, T, zona, X[:, :2], junto=None if ancla is None else np.repeat(np.reshape(ancla, (1, 3)), len(X), 0), **k); e['fuera'] = 0; return e


def manto_de(C, E, nombre, la, A, telas, rc=.10, corre=.20, prende=((.100, .046),), cierre='broches', bultos=(), nb=33, orden=2, clase='capa', niveles=((.031, .042), (.060, .080), (.11, .14)), suelta=(.14, .36), aire=.015, tela='pañete', dibuja=None, gira=0., cerrada=False, cuello_baja=.040, hilo=True, baja=36., sigue=(.22, .62), cruza=0., hueco=.50, duras=(1, 2, 3)):
    """what hangs from the shoulders: part of a ring of cloth (A radians of it), draped with the arms down. la: how long it is, a number or f(u), u from one front edge (0) to the other (1); rc: how round its lower corners are; corre: how far the fronts are cut back; prende: (how far below the neck, how far from the middle) the front edges are held; cierre: what holds them; gira: where the opening is, as an angle from the front (a cloak pinned on the shoulder); cerrada: sewn down the front instead; baja: how far the arms are lowered while it is draped; sigue: from where to where, below the shoulder, it stops going with the arm; cruza: how much one front lies over the other, in thickness; hueco: from the middle of the opening to each edge at the neck, as an angle; duras: the fabrics that do not move of themselves (clasps); a band or a patch sewn on loose cloth is as loose as the cloth"""
    G = Prenda(E['n'] + '_' + nombre); g = baja; H = Horma(C); L = talle(C, H, a=E['a']); B = siglo17.contorno(L); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); a0, a1 = (.012, 2 * np.pi - .012) if cerrada else (hueco + gira, 2 * np.pi - hueco + gira); LA = la if callable(la) else (lambda u: np.full(np.shape(u), float(la))); la = float(LA(np.array(0.)))
    th = np.linspace(a0, a1, 121); q = np.stack([np.interp(th, ang, B[:, k], period=2 * np.pi) if gira else np.interp(th, ang, B[:, k]) for k in range(3)], 1); s = suave(a0 + .50, a0, th) + suave(a1 - .50, a1, th); N = q + np.c_[np.sin(th), 0 * th, np.cos(th)] * aire + [0, -.003, 0] - np.array([0, cuello_baja, 0]) * s[:, None]
    for j in np.flatnonzero(s > .02) if not gira else (): c = C.X[(np.abs(C.X[:, 0] - N[j, 0]) < .02) & (np.abs(C.X[:, 1] - N[j, 1]) < .02) & (C.X[:, 2] > 0)]; N[j, 2] = max(N[j, 2], c[:, 2].max() + .018 * s[j]) if len(c) else N[j, 2]
    for _ in range(6): N[1:-1] = .5 * N[1:-1] + .25 * (N[2:] + N[:-2])
    ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; r0 = ln[-1] / A; ra = r0 + la; P_ = lambda R, t: np.c_[np.asarray(R) * np.sin(np.asarray(t) - A / 2), -np.asarray(R) * np.cos(np.asarray(t) - A / 2)]
    filo = lambda R: corre * np.clip((R - r0) / la, 0, 1) ** .8      # the front runs back so much, as an angle
    Rf = np.linspace(r0, ra - rc, 14); f1 = np.c_[P_(Rf, filo(Rf))]; w = np.linspace(0, np.pi / 2, 9)[1:]; Re = ra - rc + rc * np.sin(w); esq = P_(Re, filo(Re) + rc * (1 - np.cos(w)) / Re); tb = np.linspace(filo(ra) + rc / ra, A - filo(ra) - rc / ra, nb); ab = P_(r0 + LA((tb - tb[0]) / (tb[-1] - tb[0])), tb); esp = lambda q: q[::-1] * [-1, 1]
    G.corte = dict(r0=r0, A=A, bajo=np.vstack([esq, ab[1:-1], esp(esq)]))
    bajo = np.vstack([f1[-1:], esq[:-1], ab, esp(esq[:-1]), esp(f1)[:1]]); G.pieza('capa', [('bajo', [tuple(x) for x in bajo]), ('fin', [tuple(x) for x in esp(f1)]), ('cuello', [tuple(x) for x in P_(np.full(25, r0), np.linspace(A, 0, 25))]), ('frente', [tuple(x) for x in f1])],
        (pon := lambda P: (lambda R, t: np.stack([np.interp(np.clip(t / A, 0, 1) * ln[-1], ln, N[:, k]) for k in range(3)], 1) + np.c_[np.sin(a0 + (a1 - a0) * t / A), 0 * t, np.cos(a0 + (a1 - a0) * t / A)] * ((R - r0) * .95)[:, None] - np.array([0, 1., 0]) * ((R - r0) * .31)[:, None])(np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], -P[:, 1]) + A / 2)), tela)
    if cerrada: G.cose('capa.frente', 'capa.fin')
    C0 = C.X.copy(); fr = lambda x, y: C0[(np.abs(C0[:, 0] - x) < .025) & (np.abs(C0[:, 1] - y) < .02)][:, 2].max(); gan = [(k, jb, np.array([m * sp, N[0, 1] - .80 * jb, fr(m * max(abs(sp), .012), N[0, 1] - .80 * jb) + .024 + (m > 0) * cruza])) for jb, sp in prende for k, m in (('frente', 1), ('fin', -1))]      # where the clasps are, a hand below the neck
    if gira: o = np.array([np.sin(gira), 0, np.cos(gira)]); t = np.array([o[2], 0, -o[0]]); n0 = np.array([np.interp(gira, ang, B[:, k], period=2 * np.pi) for k in range(3)]); alto = lambda p: C0[np.hypot(C0[:, 0] - p[0], C0[:, 2] - p[2]) < .022][:, 1].max(); gan = [(k, jb, (lambda p: np.array([p[0], alto(p) + .020, p[2]]))(n0 + o * jb * .95 + t * m * sp)) for jb, sp in prende for k, m in (('frente', 1), ('fin', -1))]      # on top of the shoulder
    hacia = np.array([np.sin(gira), 0, np.cos(gira)]) * .8 - [0, .6, 0] if gira else np.array([0, -1., 0])
    def sujeto(G, M, X, C):
        i = M['W'][M['I']['capa', 'cuello']]; I, P = [i], [pon(M['V'][M['I']['capa', 'cuello']])]
        for k, jb, c in gan: j = M['I']['capa', k]; R = np.hypot(*M['V'][j].T) - r0; m = np.abs(R - jb) < .013; I.append(M['W'][j[m]]); P.append(c + hacia * (R[m] - jb)[:, None])
        return np.concatenate(I), np.vstack(P), 1.
    borde = np.vstack([f1, bajo[1:], esp(f1)[1:]])
    def relieve(G, k, P): h = pespunte(*cerca(borde, P), c=.0105) if hilo else 0 * P[:, 0]; return h + dibuja(P, r0, A) if dibuja else h
    def gasto(k, P): d = cerca(borde, P)[0]; return 1 - hilo * .42 * np.exp(-((d - .0105) / .0021) ** 2) - .10 * suave(.0105, .006, d)
    jb = prende[0][0] if prende else .10; broche = np.vstack([P_([r0 + jb], [filo(r0 + jb) + .021 / (r0 + jb)]), P_([r0 + jb], [A - filo(r0 + jb) - .021 / (r0 + jb)])])
    def adornos(G, F, i):
        x, n = F('capa', broche, F.X, F.N); n /= np.linalg.norm(n, axis=1, keepdims=True); o = []
        if cierre == 'alfiler': return ad.boton(F, i, 'capa', broche[0] * .5 + P_([r0 + jb], [filo(r0 + jb) + .004])[0] * .5, r=.0165, alto=.0060, zona=1, lados=(14, 8, 5)) + ad.boton(F, i, 'capa', broche[0] * .5 + P_([r0 + jb], [filo(r0 + jb) + .004])[0] * .5, r=.0080, alto=.0055, zona=2, lados=(8, 6, 0), d=.0055)
        if cierre != 'broches': return o
        for v in broche: o += ad.boton(F, i, 'capa', v, r=.0190, alto=.0055, zona=1, lados=(14, 8, 5)) + ad.boton(F, i, 'capa', v, r=.0085, alto=.0055, zona=2, lados=(8, 6, 0), d=.0052)
        t = np.linspace(0, 1, 17)[:, None]
        for h, z in ((.012, .006), (.026, .008))[:2 if i < 2 else 1]: o.append(cordel(F, i, x[:1] * (1 - t) + x[1:] * t - [0, 1, 0] * (4 * t * (1 - t) * h) + [0, 0, 1] * (.004 + 4 * t * (1 - t) * z), zona=3, ancla=x[0], piezas=['capa']))
        return o
    G.meta = dict(capas=[], color=(.05, .08, .25), dobladillo=['bajo', 'cuello'] + ([] if cerrada else ['fin', 'frente']), sujeto=[sujeto], sobre=.008, propio0=True, tope0=.012, cae=320, etapas=[dict(h=.020), dict(h=.012), dict(h=.0085)], clase=clase, orden=orden, telas=telas, niveles=list(niveles),
        suelto=lambda B, C: np.where(np.isin(B['zona'], duras), 0, suave(*suelta, np.hypot(B['V'][:, 0], B['V'][:, 1]) - r0)), relieve=relieve, gasto=gasto, adornos=adornos, bultos=[puesta(E['n'] + n, g) for n in bultos], quita=('Hand', 'Finger'))
    desviste(C, G, g, lambda G, F, C: pesos_manto(G, F, C, sigue))
    if 'hace' in sys.argv[0]: sin_manos(C)
    else: baja_brazos(C, g)
    return G


HERRAJE = [dict(tela='metal', color='b08a3c'), dict(tela='vidrio', color='7a1420'), dict(tela='cuerda', color='2a2018')]


def capa(C, E):
    """the cape of the Goths and of the gentlemen of 1600, cut nearly alike: more than half a circle of fulled wool from the neck to above the knee, its lower corners round, the fronts cut a little away; it hangs from the shoulders and two clasps with a cord keep it closed at the chest"""
    return manto_de(C, E, 'capa', .90 * E['k'], E.get('corte_capa', 3.45), [dict(tela='pano', color='39466e')] + HERRAJE, bultos=('_sayo', '_faldeta'))


def manton(C, E):
    """flowered shawl of 1830: a square of fine wool folded in two, its point down the back, over the arms to the elbow, and crossed at the chest under a pin"""
    return manto_de(C, E, 'manton', lambda u: .430 + .130 * np.exp(-((np.asarray(u) - .5) / .11) ** 2) + .060 * np.exp(-(np.asarray(u) / .07) ** 2) + .060 * np.exp(-((1 - np.asarray(u)) / .07) ** 2), 4.5, [dict(tela='sarga', color='8a7a6a', dibujo=dict(img='rosas.webp', paso=[.30, .30]))] + HERRAJE[:2], rc=.03, corre=-.05, prende=((.130, -.022), (.060, .002), (.250, -.050)), cierre='alfiler', clase='esclavina', orden=3, niveles=((.021, .030), (.040, .054), (.085, .11)), suelta=(.18, .44), tela='chal', baja=52., sigue=(.50, .90), cruza=.006, aire=.012)


def enaguas(y1, y0, r1, r0, hondo=.88):
    """for G.meta['bultos']: starched petticoats, a bell from the waist down, that hold a skirt out"""
    def f(C):
        t = np.linspace(0, 1, 26); a = np.linspace(0, 2 * np.pi, 73)[:-1]; R = r1 + (r0 - r1) * (1 - (1 - t) ** 1.7); z0 = C.J['Pelvis'][2] - .012; X = np.stack([np.sin(a)[None] * R[:, None], np.repeat((y1 + (y0 - y1) * t)[:, None], 72, 1), z0 + np.cos(a)[None] * R[:, None] * (hondo + (1 - hondo) * t[:, None])], -1).reshape(-1, 3)
        i = np.arange(25)[:, None] * 72 + np.arange(72)[None]; j = np.arange(25)[:, None] * 72 + (np.arange(72)[None] + 1) % 72; T = np.concatenate([np.stack([i, i + 72, j], -1).reshape(-1, 3), np.stack([j, i + 72, j + 72], -1).reshape(-1, 3)]); return X, T
    return f


def falda_de(C, E, nombre, y1, y0, junta, vuelo, telas, bultos=(), cae=280, niveles=((.030, .042), (.056, .080), (.11, .14))):
    """a gathered skirt: six gores on a band. junta: how much cloth goes into the waist, times the waist; vuelo: metres round the hem"""
    G = Prenda(E['n'] + '_' + nombre); y, al = y1 * E['k'] + .02 * (E['k'] < 1), .034; W = C.talle(y) + .024; q = .26; G.med = {}; ab = falda(G, C, 'basta', y - al / 2, y0, W * junta, vuelo, lado=q, ondas=26, honda=.009, d=.05 if len(bultos) else .03); pretina(G, C, 'cinta', y, al, W, None, ab, reparto=[q, .5 - q, .5 - q, q], d=.012)
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'pretina{k}', 'alto0']] for k in range(4)])); return i, X[i], .7
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.2, .1, .2), dobladillo=['ruedo'], sujeto=[sujeto], propio0=True, tope0=.008, cae=cae, bultos=list(bultos), relieve=mujeres.puntadas('ruedo', 'alto0', 'bajo0'), etapas=[dict(h=.020), dict(h=.0125), dict(h=.0090)], clase='falda', orden=1, pesos=pesos_falda(y - .02, y - .15), suelto=lambda B, C: np.where(trozo(B, 'pretina'), 0, suave(y - .04, y - .26, B['X'][:, 1])), telas=telas, niveles=list(niveles)); return G


CUADROS = dict(paso=.155, alto=.155, c=[[.95, .30], [.34, .44], [.95, .49], [.34, .63], [.95, .95], [2.6, 1.]])


def cuadros(C, E):
    """full skirt of 1830, checked wool: six gores gathered on a band, over petticoats, to the ankle"""
    return falda_de(C, E, 'cuadros', 1.035, .115 * E['k'], 1.75, 2.75, [dict(tela='lana', color='5a2a4a', rayas=CUADROS)], [enaguas(1.0 * E['k'], .10, .150, .375)])


def florida(C, E):
    """printed cotton of the fifties, turned and mended: a gathered skirt to below the knee"""
    return falda_de(C, E, 'florida', 1.035, .41 * E['k'], 1.45, 1.85, [dict(tela='sarga', color='f0e8e0', dibujo=dict(img='flores.webp', paso=[.34, .34]))], [enaguas(1.0 * E['k'], .42, .150, .235)], cae=220)


def galon(F, i, G, k, curva, d0, d1, zona, alto=.0030):
    """a woven band sewn on along the edge `curva` of the flat pattern, from d0 to d1 metres inside it"""
    c = np.asarray(curva, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; n = max(4, int(l[-1] / (.030, .055, .11)[i])); q = np.linspace(0, l[-1], 400); c = np.stack([np.interp(q, l, c[:, j]) for j in (0, 1)], 1); t = np.gradient(c, axis=0)
    for _ in range(12): t[1:-1] = .5 * t[1:-1] + .25 * (t[2:] + t[:-2])
    t /= np.linalg.norm(t, axis=1, keepdims=True); d = np.c_[-t[:, 1], t[:, 0]]; d *= -np.sign((d * c).sum(1).mean()); w = np.linspace(0, l[-1], n + 1); c, d = [np.stack([np.interp(w, q, a[:, j]) for j in (0, 1)], 1) for a in (c, d)]
    filas = [(d0, -.002), (d0 + .001, alto), (d1 - .001, alto), (d1, -.002)] if i == 0 else [(d0, .0045 * i), (d1, .0045 * i)]; V = np.stack([c + d * a for a, _ in filas]); x, nn = F(k, V.reshape(-1, 2), F.X, F.N); nn /= np.linalg.norm(nn, axis=1, keepdims=True); X = x + nn * np.repeat([h for _, h in filas], n + 1)[:, None]
    T = ad.malla_de(X.reshape(V.shape[:2] + (3,))); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where(((g * nn[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); e = ad.pon(F, X, nn, T, zona, V.reshape(-1, 2), piezas=[k]); e['fuera'] = 0; return e


def sago(C, E):
    """cloak of Hispalis: a blanket of rough wool with a red band along its edge, thrown over the left side and pinned on the right shoulder, which leaves the right arm free"""
    G = manto_de(C, E, 'sago', lambda u: E['k'] * (.60 + .22 * np.sin(np.pi * np.asarray(u)) ** .8), 4.1, [dict(tela='lana', color='cfc2a4')] + HERRAJE[:2] + [dict(tela='lana', color='7a2636')], rc=.06, corre=.10, prende=((.075, .010), (.030, .012)), cierre='alfiler', bultos=('_sayo',), gira=-1.50, hueco=.16, cuello_baja=.0, tela='pañete', duras=(1, 2)); base = G.meta['adornos']
    G.meta['adornos'] = lambda G, F, i: base(G, F, i) + [galon(F, i, G, 'capa', G.corte['bajo'], .018, .058, 3)]; return G


def picos(C, E):
    """shoulder cape of the Castilian city, closed in front, its hem cut in tongues"""
    n = 14; diente = lambda u: np.abs(np.sin(np.pi * n * np.asarray(u))) ** .55
    return manto_de(C, E, 'picos', lambda u: .252 + .046 * diente(u), 4.5, [dict(tela='pano', color='4a2030')], rc=.004, corre=0., prende=(), cierre=None, bultos=('_saya',), nb=n * 10 + 1, clase='esclavina', orden=3, cerrada=True, niveles=((.018, .024), (.032, .046), (.07, .09)), suelta=(.12, .30), tela='chal', aire=.012, cuello_baja=.012, baja=54., sigue=(.50, .90))


def toquilla(C, E):
    """knitted wrap of the hungry years: over the shoulders and the arms like a jacket nobody has, a ribbed edge, a patch from an older skirt behind"""
    canal = lambda P, r0, A: .0010 * np.tanh(2.2 * np.cos(2 * np.pi * np.arctan2(P[:, 0], -P[:, 1]) * .55 / .0085)) * suave(r0 + .600 * E['k'] - .030, r0 + .600 * E['k'] - .026, np.hypot(P[:, 0], P[:, 1]))
    G = manto_de(C, E, 'toquilla', .600 * E['k'], 3.7, [dict(tela='tricot', color='4a4440'), dict(tela='lana', color='7a3a34', rayas=dict(paso=.034, alto=.034, c=[['a8443a', .45], ['3f6a5e', .80], ['e8d8a8', .90], ['3f6a5e', 1.]]))], rc=.09, corre=.10, prende=((.110, .085), (.040, .062)), cierre=None, dibuja=canal, hilo=False, tela='basta', suelta=(.16, .40), bultos=() if E['a'] is None else ('_florida',), duras=()); base = G.meta['adornos']
    G.meta['adornos'] = lambda G, F, i: base(G, F, i) + [remiendo(F, i, G, 'capa', .11, .13, 1)]; return G


def remiendo(F, i, G, k, w, h, zona, giro=.12, donde=(.28, .33)):
    """a patch sewn on by hand, not quite straight: donde: how far round from the middle of the back (angle on the flat) and down from the neck"""
    c = np.asarray(dict(G.p[k].b)['cuello'], float); r0 = np.hypot(*c[len(c) // 2]); R = r0 + donde[1]; o = np.array([R * np.sin(donde[0] * .5), -R * np.cos(donde[0] * .5)]); e = np.array([np.cos(giro), np.sin(giro)]); f = np.array([-e[1], e[0]]); n = (9, 5, 3)[i]; u = np.r_[-.5, np.linspace(-.5, .5, n), .5]; al = np.r_[-.003, np.full(n, (.0070, .0095, .0130)[i]), -.003]
    V = o + e * (u * w)[None, :, None] + f * (u * h)[:, None, None]; z = np.minimum(al[None], al[:, None]); x, nn = F(k, V.reshape(-1, 2), F.X, F.N); nn /= np.linalg.norm(nn, axis=1, keepdims=True); X = x + nn * z.reshape(-1, 1); T = ad.malla_de(X.reshape(V.shape[:2] + (3,))); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where(((g * nn[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); q = ad.pon(F, X, nn, T, zona, V.reshape(-1, 2), piezas=[k]); q['fuera'] = 0; return q


def saya(C, E):
    """gown of the Castilian city: plain wool to the ankle, narrow sleeves, a thin girdle"""
    G = Prenda(E['n'] + '_saya'); yc = 1.03 * E['k']; H = Horma(C); R = saco(C, lambda y: .016 + .022 * suave(1.44, 1.20, y), bajo=.115 * E['k'], cadera=yc - .03, nu=38, H=H, cae=pliegues(H, ondas=8.5, hondo=.036, abre=.105, delante=(.55, .95), medio=.30), axila=1.275 * E['k'] + .01 * (E['k'] < 1), hombro=.208, a=E['a'])
    M = R.manga([(0, .086), (.22, .078), (.5, .071), (.8, .061), (1, .053)], fin=.97, d=.010); R.hojas(M, 1.03); R.monta(G, 'basta', 'basta')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - yc) < .020), 0] = .76; return o
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.35, .2, .2), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=260, bultos=[enaguas(.97 * E['k'], .10, .135, .205)], rigor=8., goma=goma, relieve=mujeres.puntadas('bajo', 'puno', 'cuello'), etapas=[dict(h=.020), dict(h=.0125), dict(h=.0090)], clase='falda', orden=1, pesos=pesos_falda(1.00 * E['k'], .86 * E['k']), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(.98, .72, B['X'][:, 1])),
        telas=[dict(tela='lana', color='7a3a34'), dict(tela='cuero', color='3a2416'), dict(tela='metal', color='b08a3c')], niveles=[(.026, .040), (.050, .076), (.10, .14)], adornos=lambda G, F, i: [cinturon(F, i, G, yc, .024)] + hebilla(F, i, G, yc, w=.028, h=.032, r=.0026), dens=lambda n: lambda P: np.interp(P[:, 1], [1.60, 1.72], [1., .8]) if n[:5] != 'manga' else np.full(len(P), .95)); return G


def faldones(cuanto=.80, en=.26, abre=.10):
    """for `cae`: below the hips the front edge runs round the body until so much of each front is gone, within `en` metres: what is left behind are the tails"""
    def f(ring, n, q):
        u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; u /= u[-1]; us = u[(len(u) - 1) // 2]; o = []
        for z in q: c = cuanto * us * suave(-.03, en, z); v = np.where(u < us, c + (us - c) * u / us, u); en_ = lambda A: np.stack([np.interp(v, u, A[:, k]) for k in range(3)], 1); N = en_(n); N /= np.linalg.norm(N, axis=1, keepdims=True); o.append(en_(ring) + N * (np.sin(abre) * z) - [0, np.cos(abre) * z, 0])
        return np.stack(o)
    return f


def frac(C, E):
    """tail coat of 1830: close to the chest with wide lapels, the fronts cut away from the waist, two tails to the back of the knee"""
    k = E['k']; return abrigo_de(C, E, 'frac', .54 * k, lambda y: .034 + .022 * suave(1.30, 1.05, y), [(0, .086), (.2, .083), (.5, .072), (.8, .062), (1, .058)], [dict(tela='pano', color='3a2f28'), dict(tela='terciopelo', color='2a221e'), dict(tela='metal', color='b08a3c')], lambda y: .013 + .008 * suave(1.36, 1.22, y) - .003 * suave(1.16, 1.04, y), abre=.09, cadera=.985, cuello=.060, solapa=(1.14 * k, .085), botones_=[z * k for z in (1.12, 1.04)], r_boton=.0100, alto_boton=.006, hebra='dos', cae=lambda H, borde: faldones())


def chandal(C, E):
    """jacket of a shell suit of 1992: crackling two-colour nylon, blown up between a tight waistband and tight cuffs, a standing collar, a white line where the colours meet, a zip to the chin"""
    import calle; k = E['k']; P = 2.4; ys = (-.020 if E['a'] is None else -.165) / P + 1; yb = 1.2 * k / P; w = .013 / P; F2 = dict(paso=P, tumbada=1, c=[[1., .20], ['@1', yb], ['f0ece0', yb + w], [1., .72], ['@1', ys - w], ['f0ece0', ys], [1., 1.]])      # by the height on the pattern: the body from .9 to 1.6, the sleeves from below 0 to .2
    G = calle.jersey(C, dict(n=E['n'], debajo=[], holgura=.20, bajo=.925 * k, franja=.045, puno_alto=.045, cuello=.052, canal=.0095, aprieta=.86, cierra=.97, tela=dict(tela='saten', color='1f6a8a', rayas=F2, arruga=1.3), puno=dict(tela='canale', color='e84a7a'))); G.n = E['n'] + '_chandal'; G.meta['telas'] += [dict(tela='metal', color='b9bcc0')]; al = .052
    def cremallera(G, F, i):
        b = np.asarray(dict(G.p['del_i'].b)['centro'], float); b = b[np.argsort(b[:, 1])]; m = (40, 14, 5)[i]; y = np.linspace(b[0, 1] + .004, b[-1, 1] - .002, m); V = np.c_[np.interp(y, b[:, 1], b[:, 0]), y]; x, n = F('del_i', V, F.X, F.N); n[:, 0] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True); x[:, 0] = 0
        l = np.array([-.0075, -.0070, 0, .0070, .0075]) if i == 0 else np.array([-.0075, 0, .0075]); h = np.array([-.002, .0030, .0042, .0030, -.002]) if i == 0 else np.array([-.001, .0050, -.001]); X = x[:, None] + np.array([1., 0, 0]) * l[None, :, None] + n[:, None] * h[None, :, None]; N = np.repeat(n[:, None], len(l), 1); T = ad.malla_de(X); X, N = X.reshape(-1, 3), N.reshape(-1, 3); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where(((g * N[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); e = ad.pon(F, X, N, T, 2, np.stack(np.broadcast_arrays(l[None], y[:, None]), -1).reshape(-1, 2), junto=np.repeat(x, len(l), 0), piezas=['del_i', 'del_d']); e['fuera'] = 0; return [e]
    G.meta['adornos'] = cremallera; return G


def solapa_de(F, i, G, k, y0, ancho=.078, arriba=.035, zona=1):
    """a lapel folded back over the finished front k: from the place where it turns, at the height y0 of the pattern, up its front edge to the neck and `arriba` along the neck line"""
    b = {e: np.asarray(v, float) for e, v in G.p[k].b}; m = 1 if k.endswith('_i') else -1; c = b['centro'][np.argsort(b['centro'][:, 1])]; c = c[c[:, 1] >= y0]; q = b['cuello']; q = q if np.linalg.norm(q[0] - c[-1]) < np.linalg.norm(q[-1] - c[-1]) else q[::-1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; q = q[l < arriba]; E_ = np.vstack([c, q[1:]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E_, axis=0), axis=1))]; lc = np.linalg.norm(np.diff(c, axis=0), axis=1).sum(); n = (12, 7, 4)[i]
    t = np.unique(np.r_[np.linspace(0, lc, n), l[-1]]); e = np.stack([np.interp(t, l, E_[:, j]) for j in (0, 1)], 1); u = t / l[-1]; w = ancho * suave(-.05, .70, u) ** .9 + .003; w[-1] = ancho * .80; de = np.c_[np.full(len(t), float(m)), .10 - .55 * suave(.72, 1., u)]; de /= np.linalg.norm(de, axis=1, keepdims=True)
    W = [(0, -.0015), (0, .0052), (.10, .0085), (.45, .0068), (1, .0060), (1, .0005)]; W = [W[j] for j in ([0, 1, 2, 3, 4, 5], [0, 2, 4, 5], [1, 4])[i]]; X, N = [], []
    for a, h in W: P = e + de * (w * a)[:, None]; x, nn = F(k, P, F.X, F.N); nn /= np.linalg.norm(nn, axis=1, keepdims=True); X.append(x + nn * (h * (1, 1.35, 1.9)[i])); N.append(nn)
    X, N = np.stack(X), np.stack(N); N = np.stack([np.cross(np.gradient(X[:, j], axis=0), np.gradient(X, axis=1)[:, j]) for j in range(X.shape[1])], 1) if i == 0 else N; N *= np.sign((N * F(k, e, F.N)[0][None]).sum(-1, keepdims=True)) if i == 0 else 1; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    T = ad.malla_de(X); Q, M = X.reshape(-1, 3), N.reshape(-1, 3); r = ad.pon(F, Q, M, T, zona, np.stack(np.broadcast_arrays(t[None], np.array([a for a, _ in W])[:, None] * w[None]), -1).reshape(-1, 2), junto=np.tile(F(k, e, F.X)[0], (len(W), 1)), piezas=[k]); r['fuera'] = 0; return r


def pesos_abrigo(y1, y0, ya, yb):
    """pesos_falda for a coat open in front: each front goes with the leg of its own side, and less and less towards the back, which hangs from both. Little by little round the body: a step at the side seam tears the cloth there"""
    def f(G, F, C):
        from hace import pesos_falda, vecinos
        W = pesos_falda(y1, y0)(G, F, C).copy(); n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; a = np.abs(np.arctan2(F.X[:, 0], F.X[:, 2] + .01)); q = .95 * suave(ya, yb, F.X[:, 1]) * suave(2.5, 1.0, a) * suave(0, .02, np.abs(F.X[:, 0]))
        for u, v, m in (('L', 'R', F.X[:, 0] > 0), ('R', 'L', F.X[:, 0] < 0)):
            for h in ('Thigh', 'Calf'): i, j = n[f'{u}_{h}'], n[f'{v}_{h}']; d = W[:, j] * q * m; W[:, i] += d; W[:, j] -= d
        K = vecinos(F.T, len(F.X))
        for _ in range(12): W = .5 * W + .5 * (K @ W)
        return W
    return f


def abrigo_de(C, E, nombre, bajo, borde, mangas, telas, aparta, abre=.10, cadera=.95, cuello=None, solapa=None, puno=None, bolsillos=(), botones_=(), r_boton=.0095, alto_boton=.0045, ojales=True, hebra=None, cae=None, fin=.955, cuello_y=(.080, 1.538)):
    """a coat that hangs open over the clothes of the street. bajo: hem; borde(y): how far each front edge is from the middle; solapa: (height where the lapel turns, width); cuello: width of the turned-down collar; puno: width of the cuff that is turned back; bolsillos: (from the edge, height, half width, half height, flap or not); botones_: heights"""
    from hace import solapa as cuello_
    G = Prenda(E['n'] + '_' + nombre); H = Horma(C, llena=cae_recto(C, 1.12)); R = saco(C, aparta, bajo=bajo, abre=abre, cadera=cadera, nu=30, frente=borde, H=H, cae=cae(H, borde) if cae else None, axila=1.288, hombro=.206, cuello=cuello_y, nuca=1.524, a=E['a']); M = R.manga(mangas, fin=fin, d=.010); R.hojas(M, 1.04); R.monta(G, 'pañete', 'pañete', delante='abierto')
    ce = np.asarray(dict(G.p['del_i'].b)['centro'], float); ce = ce[np.argsort(ce[:, 1])]; x0 = lambda y: np.interp(y, ce[:, 1], ce[:, 0]); alt = ce[:, 1].max(); por = lambda y: np.interp(y, R.del_.P[:, 0, 1], R.del_.Y[R.del_.i[:, 0], 1])      # from a height to the place on the pattern
    hilo = mujeres.puntadas('bajo', 'puno')
    def relieve(G, k, P):
        b = dict(G.p[k].b); h = hilo(G, k, P)
        if k[:3] == 'del':
            m = 1 if k.endswith('_i') else -1; u, y = P[:, 0] * m, P[:, 1]; h = h + pespunte(*cerca(np.asarray(b['centro'], float) , P))
            for c, a, l, g, tapa in bolsillos:
                a = por(a); d = np.hypot(np.maximum(np.abs(u - x0(a) - c) - l + .010, 0), np.maximum(np.abs(y - a) - g + .010, 0)) - .010; h = h + .0016 * suave(.0015, -.0015, d) - .0009 * np.exp(-((d - .0022) / .0012) ** 2) + pespunte(np.maximum(-d, 0) + 9 * (d > 0), u + y)
                if not tapa: h = h - .0010 * np.exp(-((y - a - g + .028) / .0011) ** 2) * (d < -.001)
            if ojales and m > 0:
                for z in botones_: h = h - .0009 * np.exp(-((y - por(z)) / .0012) ** 2) * suave(.013, .011, np.abs(u - x0(por(z)) - .024))
        return h
    def gasto(k, P): d = cerca(np.asarray(dict(G.p[k].b)['bajo'], float), P)[0] if 'bajo' in dict(G.p[k].b) else np.full(len(P), 1.); return 1 - .25 * np.exp(-((d - .0055) / .0022) ** 2)
    def adornos(G, F, i):
        o = []
        if solapa: o += [solapa_de(F, i, G, k, por(solapa[0]), solapa[1]) for k in ('del_i', 'del_d')]
        for z in botones_:
            for k, m in ((('del_i', 1), ('del_d', -1)) if hebra == 'dos' else (('del_d', -1),)): o += ad.boton(F, i, k, [m * (x0(por(z)) + .024), por(z)], r=r_boton, alto=alto_boton, zona=2, lados=(8, 5, 0))
        return o
    def extras(G, F, i, M, X):
        o = [cuello_(F, G, M, ['del_i.cuello', 'esp_i.cuello', 'esp_d.cuello', 'del_d.cuello'], cuello, .0080, .45, niv=i, zona=1)] if cuello else []
        if puno: o += [cuello_(F, G, M, [f'manga_{l}.puno', f'mangab_{l}.puno'], puno, .0085, .0, niv=i, zona=1) for l in 'id']
        return o
    from hace import pesos_falda
    # a woman's hand hangs by her hip and pressed the loose cloth into it: hers is loose from the thigh down only
    G.meta = dict(capas=[], color=(.5, .5, .45), dobladillo=['bajo', 'puno', 'centro'], propio0=True, tope0=.008, cae=240, relieve=relieve, gasto=gasto, sobre=.003, etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=2, pesos=pesos_abrigo(.98, .80, 1.00, .80), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(*((1.02, .76) if E['a'] is None else (.86, .46)), B['X'][:, 1])), telas=telas, niveles=[(.029, .044), (.050, .074), (.095, .135)], adornos=adornos, extras=extras, dens=lambda n: lambda P: np.full(len(P), .95 if n[:5] == 'manga' else 1.)); return G


def guardapolvo(C, E):
    """dust coat of 1929, of raw linen: loose, to the knee, collar and lapels, patch pockets, three buttons that nobody does up"""
    k = E['k']; return abrigo_de(C, E, 'guardapolvo', .55 * k, lambda y: .022 + .020 * suave(1.0, .80, y), [(0, .090), (.2, .090), (.5, .082), (.8, .072), (1, .066)], [dict(tela='lino', color='c8c4b4'), dict(tela='lino', color='b8b4a4'), dict(tela='cuero', color='6a5236')], lambda y: .018 + .008 * suave(1.36, 1.15, y), abre=.075, cuello=.052, solapa=(1.20 * k, .080), bolsillos=[(.105, .90 * k, .072, .080, False)], botones_=[1.14 * k, 1.01 * k, .88 * k], r_boton=.0105)


def casaca(C, E):
    """coat of the gentlemen of 1750: close at the chest, its skirts full and pleated at the sides, no collar, great cuffs of a darker cloth, flapped pockets and gilt buttons down both edges"""
    k = E['k']; return abrigo_de(C, E, 'casaca', .50 * k, lambda y: .040 + .016 * suave(1.35, 1.0, y), [(0, .084), (.2, .084), (.5, .078), (.8, .078), (1, .080)], [dict(tela='pano', color='7a3a3a'), dict(tela='pano', color='5e2c2c'), dict(tela='metal', color='b08a3c')], lambda y: .014 + .008 * suave(1.36, 1.22, y) - .003 * suave(1.16, 1.04, y), cadera=.985, puno=.135, bolsillos=[(.115, .93 * k, .078, .030, True)], botones_=[z * k for z in (1.38, 1.30, 1.22, 1.14, 1.06, .98, .90)], r_boton=.0100, alto_boton=.006, hebra='dos', fin=.90,
        cae=lambda H, borde: pliegues(H, ondas=8., hondo=.034, abre=.150, delante=(.45, .85), medio=.22, borde=borde))


def faldeta(C, E):
    """the skirts of a doublet by themselves, for whoever found no more of it: gathered on a band at the waist, a hand's breadth down the thigh"""
    G = Prenda(E['n'] + '_faldeta'); y, al = 1.035 * E['k'] + .02 * (E['k'] < 1), .036; W = C.talle(y) + .030; q = .26; G.med = {}; ab = falda(G, C, 'basta', y - al / 2, .79 * E['k'], W * 1.55, 2.0, lado=q, ondas=30, honda=.007); pretina(G, C, 'cinta', y, al, W, None, ab, reparto=[q, .5 - q, .5 - q, q], d=.014)
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'pretina{k}', 'alto0']] for k in range(4)])); return i, X[i], .7
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.2, .25, .4), dobladillo=['ruedo'], sujeto=[sujeto], propio0=True, tope0=.008, cae=160, relieve=mujeres.puntadas('ruedo', 'alto0', 'bajo0'), etapas=[dict(h=.016), dict(h=.011), dict(h=.0080)], clase='falda', orden=1, pesos=pesos_falda(y - .02, y - .15), suelto=lambda B, C: np.where(trozo(B, 'pretina'), 0, .7 * suave(y - .03, y - .22, B['X'][:, 1])), telas=[dict(tela='lana', color='39466e')], niveles=[(.020, .030), (.046, .066), (.09, .11)]); return G
