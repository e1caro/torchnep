"""The clothes of the people of Below, who are most of those one meets: the body of one century, the head of another. Each garment is one file for men (gentem.py) and one for women (gentef.py), dyed for each wearer by js/people.js.
E: n, name before each garment; a: from the man's body to the woman's; k: her heights over his; calle: the body with street clothes on, for what is worn open or over them"""
import sys, numpy as np, siglo17, siglo19, mujeres, encarna, adornos as ad
from saco import *
from siglo17 import tj, TELAS, cerca, pespunte
from bloques import falda, pretina, Casco, hinchada

TELAS['basta'] = dict(peso=.40, ku=1300, kv=1500, ks=180, b=(6.5e-5, 8.5e-5), mu=.55, g=.0022)      # coarse wool, worn soft
TELAS['pañete'] = dict(peso=.44, ku=1500, kv=1700, ks=220, b=(8.0e-5, 1.0e-4), mu=.5, g=.0024)       # fulled wool of capes and coats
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


def cinturon(F, i, G, y, alto, zona=1, vueltas=0):
    """a belt pulled tight on the finished cloth at the height y; vueltas: a sash, wound so many times, whose turns show"""
    R, t, c = talle_de(F, y, alto); m = (60, 30, 14)[i]; h = np.r_[-.5, np.linspace(-.5, .5, (7 if vueltas else 3, 2, 2)[i]), .5]; n = len(h); g = np.linspace(0, 2 * np.pi, m + 1); aire = (.0040, .0060, .0100)[i]; canto = np.r_[-.012, (.0030, .0025, .0015)[i] + (vueltas > 0) * (i == 0) * .0022 * np.abs(np.cos(np.pi * h[1:-1] * vueltas)), -.012]      # the first and the last row go straight into the cloth: what shows is a clean edge
    A = np.array([[np.interp(a, t, [np.interp(k, np.linspace(-.5, .5, 5), R[:, w]) for w in range(len(t))], period=2 * np.pi) for a in g] for k in h]) + (aire + canto)[:, None]; P = np.stack([np.sin(g)[None] * A, np.repeat((y + h * alto)[:, None], m + 1, 1) + (vueltas > 0) * .004 * np.sin(g * 2 + 1)[None], c[1] + np.cos(g)[None] * A], -1); N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); N *= np.sign((N * (P - [0, 0, c[1]]) * [1, 0, 1]).sum(-1, keepdims=True)); N /= np.linalg.norm(N, axis=-1, keepdims=True); N[:, 0] = N[:, -1] = (N[:, 0] + N[:, -1]) / np.linalg.norm(N[:, 0] + N[:, -1], axis=-1, keepdims=True)
    T = ad.malla_de(P); Q, M = P.reshape(-1, 3), N.reshape(-1, 3); k = (np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]) * M[T[:, 0]]).sum(1) < 0; T[k] = T[k][:, ::-1]; e = ad.pon(F, Q, M, T, zona, np.stack(np.broadcast_arrays(g[None] * .16, (h * alto)[:, None]), -1).reshape(-1, 2), junto=np.repeat(P[n // 2][None], n, 0).reshape(-1, 3), piezas=['del_i', 'esp_i', 'esp_d', 'del_d']); e['fuera'] = 0; return e


def hebilla(F, i, G, y, w=.050, h=.056, r=.0036, zona=2):
    """its iron buckle, in the middle of the front, at the height y: a square frame and the tongue"""
    if i > 1: return []
    R, t, c = talle_de(F, y, .044); X0 = np.array([0, y, c[1] + R[2, 0] + (.0070, .0100)[i]]); q = lambda x, z: X0 + np.array([x, z, 0]); L = []
    for a, b in (((-w, -h), (w, -h)), ((w, -h), (w, h)), ((w, h), (-w, h)), ((-w, h), (-w, -h)), ((-w * .9, 0), (w * 1.1, 0)))[:5 if i == 0 else 4]:
        A, B = q(a[0] / 2, a[1] / 2), q(b[0] / 2, b[1] / 2); d = (B - A) / np.linalg.norm(B - A); s = np.cross(d, [0, 0, 1.]); n = np.array([0, 0, 1.]); A, B = A - d * r * .7, B + d * r * .7; P = np.array([[A + s * r - n * r, B + s * r - n * r], [A + s * r * .8 + n * r * .5, B + s * r * .8 + n * r * .5], [A - s * r * .8 + n * r * .5, B - s * r * .8 + n * r * .5], [A - s * r - n * r, B - s * r - n * r]]); N = np.array([[s, s], [s * .5 + n, s * .5 + n], [-s * .5 + n, -s * .5 + n], [-s, -s]]); N /= np.linalg.norm(N, axis=-1, keepdims=True); L.append((P.reshape(-1, 3), N.reshape(-1, 3), ad.malla_de(P)))
    P, N, T = ad.junta_partes(L); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = np.where(((g * N[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); e = ad.pon(F, P, N, T, zona, P[:, :2], junto=np.repeat(X0[None], len(P), 0), piezas=['del_i', 'del_d']); e['fuera'] = 0; return [e]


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


def pesos_manto(G, F, C):
    """a cape hangs from the upper back; what lies on the arm goes with it, less the lower it hangs"""
    from hace import pesos_cuerpo, vecinos
    W = pesos_cuerpo(G, F, C); n = {q.replace('Bip01_', ''): i for i, q in enumerate(C.nombres)}; S = np.zeros_like(W); K = vecinos(F.T, len(F.X))
    for s in 'LR': S[:, n[f'{s}_UpperArm']] = .92 * suave(.15, .85, W[:, [n[f'{s}_{q}'] for q in ('UpperArm', 'Forearm', 'Hand')]].sum(1)) * (1 - suave(.22, .62, C.J[f'{s}_UpperArm'][1] - F.X[:, 1]))
    for _ in range(100): S = .4 * S + .6 * (K @ S)
    S[:, n['Spine2']] = 1 - S.sum(1) + S[:, n['Spine2']]; return S


def cordel(F, i, P, r=.0024, zona=0, lados=(6, 4, 3), ancla=None, **k):
    """a round cord along the places P"""
    P = np.asarray(P, float)[::(1, 2, 4)[i]] if i < 2 else np.asarray(P, float)[[0, len(P) // 2, -1]]; m = lados[i]; t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t, [0, 1., 0]); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(t, u); a = np.arange(m + 1) * 2 * np.pi / m; N = np.cos(a)[:, None, None] * u + np.sin(a)[:, None, None] * v; X = P + N * r; T = ad.malla_de(X); X, N = X.reshape(-1, 3), N.reshape(-1, 3)
    c = (np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]) * N[T[:, 0]]).sum(1) < 0; T[c] = T[c][:, ::-1]; e = ad.pon(F, X, N, T, zona, X[:, :2], junto=None if ancla is None else np.repeat(np.reshape(ancla, (1, 3)), len(X), 0), **k); e['fuera'] = 0; return e


def capa(C, E):
    """the cape of the Goths and of the gentlemen of 1600, cut nearly alike: more than half a circle of fulled wool from the neck to above the knee, its lower corners round, the fronts cut a little away; it hangs from the shoulders and two clasps with a cord keep it closed at the chest"""
    G = Prenda(E['n'] + '_capa'); g = E.get('baja', 36.); H = Horma(C); L = talle(C, H, a=E['a']); B = siglo17.contorno(L); ang = np.unwrap(np.arctan2(B[:, 0], B[:, 2] + .012)); a0, a1 = .50, 2 * np.pi - .50; A, la, rc = E.get('corte_capa', 3.45), .90 * E['k'], .10
    th = np.linspace(a0, a1, 121); q = np.stack([np.interp(th, ang, B[:, k]) for k in range(3)], 1); s = suave(a0 + .50, a0, th) + suave(a1 - .50, a1, th); N = q + np.c_[np.sin(th), 0 * th, np.cos(th)] * .015 + [0, -.003, 0] - np.array([0, .040, 0]) * s[:, None]
    for j in np.flatnonzero(s > .02): c = C.X[(np.abs(C.X[:, 0] - N[j, 0]) < .02) & (np.abs(C.X[:, 1] - N[j, 1]) < .02) & (C.X[:, 2] > 0)]; N[j, 2] = max(N[j, 2], c[:, 2].max() + .018 * s[j]) if len(c) else N[j, 2]
    for _ in range(6): N[1:-1] = .5 * N[1:-1] + .25 * (N[2:] + N[:-2])
    ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(N, axis=0), axis=1))]; r0 = ln[-1] / A; ra = r0 + la; P_ = lambda R, t: np.c_[np.asarray(R) * np.sin(np.asarray(t) - A / 2), -np.asarray(R) * np.cos(np.asarray(t) - A / 2)]
    filo = lambda R: .20 * np.clip((R - r0) / la, 0, 1) ** .8      # the front runs back so much, as an angle
    Rf = np.linspace(r0, ra - rc, 14); f1 = np.c_[P_(Rf, filo(Rf))]; w = np.linspace(0, np.pi / 2, 9)[1:]; Re = ra - rc + rc * np.sin(w); esq = P_(Re, filo(Re) + rc * (1 - np.cos(w)) / Re); ab = P_(np.full(33, ra), np.linspace(filo(ra) + rc / ra, A - filo(ra) - rc / ra, 33)); esp = lambda q: q[::-1] * [-1, 1]
    bajo = np.vstack([f1[-1:], esq[:-1], ab, esp(esq[:-1]), esp(f1)[:1]]); G.pieza('capa', [('bajo', [tuple(x) for x in bajo]), ('fin', [tuple(x) for x in esp(f1)]), ('cuello', [tuple(x) for x in P_(np.full(25, r0), np.linspace(A, 0, 25))]), ('frente', [tuple(x) for x in f1])],
        (pon := lambda P: (lambda R, t: np.stack([np.interp(np.clip(t / A, 0, 1) * ln[-1], ln, N[:, k]) for k in range(3)], 1) + np.c_[np.sin(a0 + (a1 - a0) * t / A), 0 * t, np.cos(a0 + (a1 - a0) * t / A)] * ((R - r0) * .95)[:, None] - np.array([0, 1., 0]) * ((R - r0) * .31)[:, None])(np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 0], -P[:, 1]) + A / 2)), 'pañete')
    jb = .100; fr = lambda x, y: C0[(np.abs(C0[:, 0] - x) < .025) & (np.abs(C0[:, 1] - y) < .02)][:, 2].max(); C0 = C.X.copy(); yb = N[0, 1] - .080; gan = {k: np.array([m * .046, yb, fr(m * .046, yb) + .024]) for k, m in (('frente', 1), ('fin', -1))}      # where the clasps are, a hand below the neck
    def sujeto(G, M, X, C):
        i = M['W'][M['I']['capa', 'cuello']]; I, P = [i], [pon(M['V'][M['I']['capa', 'cuello']])]
        for k, c in gan.items(): j = M['I']['capa', k]; R = np.hypot(*M['V'][j].T) - r0; m = np.abs(R - jb) < .013; I.append(M['W'][j[m]]); P.append(c - np.array([0, 1., 0]) * (R[m] - jb)[:, None])
        return np.concatenate(I), np.vstack(P), 1.
    borde = np.vstack([bajo[1:], esp(f1)[1:]]); borde = np.vstack([f1, borde])
    def relieve(G, k, P): return pespunte(*cerca(borde, P), c=.0105)
    def gasto(k, P): d = cerca(borde, P)[0]; return 1 - .42 * np.exp(-((d - .0105) / .0021) ** 2) - .10 * suave(.0105, .006, d)
    broche = np.vstack([P_([r0 + jb], [filo(r0 + jb) + .021 / (r0 + jb)]), P_([r0 + jb], [A - filo(r0 + jb) - .021 / (r0 + jb)])])
    def adornos(G, F, i):
        x, n = F('capa', broche, F.X, F.N); n /= np.linalg.norm(n, axis=1, keepdims=True); o = []
        for v in broche: o += ad.boton(F, i, 'capa', v, r=.0190, alto=.0055, zona=1, lados=(14, 8, 5)) + ad.boton(F, i, 'capa', v, r=.0085, alto=.0055, zona=2, lados=(8, 6, 0), d=.0052)
        t = np.linspace(0, 1, 17)[:, None]
        for h, z in ((.012, .006), (.026, .008))[:2 if i < 2 else 1]: o.append(cordel(F, i, x[:1] * (1 - t) + x[1:] * t - [0, 1, 0] * (4 * t * (1 - t) * h) + [0, 0, 1] * (.004 + 4 * t * (1 - t) * z), zona=3, ancla=x[0], piezas=['capa']))
        return o
    G.meta = dict(capas=[], color=(.05, .08, .25), dobladillo=['bajo', 'fin', 'frente', 'cuello'], sujeto=[sujeto], sobre=.008, propio0=True, tope0=.012, cae=320, etapas=[dict(h=.020), dict(h=.012), dict(h=.0085)], clase='capa', orden=2, telas=[dict(tela='pano', color='39466e'), dict(tela='metal', color='b08a3c'), dict(tela='vidrio', color='7a1420'), dict(tela='cuerda', color='2a2018')], niveles=[(.031, .042), (.060, .080), (.11, .14)],
        suelto=lambda B, C: np.where(B['zona'] > 0, 0, suave(.14, .36, np.hypot(B['V'][:, 0], B['V'][:, 1]) - r0)), relieve=relieve, gasto=gasto, adornos=adornos, bultos=[puesta(E['n'] + n, g) for n in ('_sayo', '_faldeta')], quita=('Hand', 'Finger'))
    desviste(C, G, g, pesos_manto)
    if 'hace' in sys.argv[0]: sin_manos(C)
    else: baja_brazos(C, g)
    return G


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
    G.meta = dict(capas=[], color=(.5, .5, .45), dobladillo=['bajo', 'puno', 'centro'], propio0=True, tope0=.008, cae=240, relieve=relieve, gasto=gasto, sobre=.003, etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=2, pesos=pesos_abrigo(.98, .80, 1.00, .80), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(1.02, .76, B['X'][:, 1])), telas=telas, niveles=[(.029, .044), (.050, .074), (.095, .135)], adornos=adornos, extras=extras, dens=lambda n: lambda P: np.full(len(P), .95 if n[:5] == 'manga' else 1.)); return G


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
