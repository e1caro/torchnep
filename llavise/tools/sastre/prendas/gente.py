"""The clothes of the people of Below, who are most of those one meets: the body of one century, the head of another. Each garment is one file for men (gentem.py) and one for women (gentef.py), dyed for each wearer by js/people.js.
E: n, name before each garment; a: from the man's body to the woman's; k: her heights over his; calle: the body with street clothes on, for what is worn open or over them"""
import sys, numpy as np, siglo17, siglo19, mujeres, encarna, adornos as ad
from saco import *
from siglo17 import tj, TELAS, cerca, pespunte
from bloques import falda, pretina, Casco, hinchada

TELAS['basta'] = dict(peso=.40, ku=1300, kv=1500, ks=180, b=(6.5e-5, 8.5e-5), mu=.55, g=.0022)      # coarse wool, worn soft
TELAS['pañete'] = dict(peso=.44, ku=1500, kv=1700, ks=220, b=(8.0e-5, 1.0e-4), mu=.5, g=.0024)       # fulled wool of capes and coats
NIV = [(.022, .034), (.044, .066), (.090, .130)]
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
    R, t, c = talle_de(F, y, alto); m, n = (60, 30, 14)[i], ((9 if vueltas else 5), 4, 3)[i]; h = np.linspace(-.5, .5, n); g = np.linspace(0, 2 * np.pi, m + 1); aire = (.0020, .0045, .0085)[i]; canto = np.where(np.abs(h) > .49, -.0045, (.0030, .0025, .0015)[i]) + (vueltas > 0) * (i == 0) * .0022 * np.abs(np.cos(np.pi * h * vueltas))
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
    G = Prenda(E['n'] + '_listas'); yc = 1.03 * E['k']; H = Horma(C); R = saco(C, lambda y: .017 + .024 * suave(1.44, 1.20, y), bajo=.150 * E['k'], cadera=yc - .03, nu=38, H=H, cae=pliegues(H, ondas=8.5, hondo=.033, abre=.082, delante=(.55, .95), medio=.30), axila=1.265 * E['k'] + .01 * (E['k'] < 1), hombro=.208, a=E['a'])
    M = R.manga([(0, .090), (.25, .090), (.5, .091), (.8, .094), (1, .097)], fin=.70, d=.012); R.hojas(M, 1.03); R.monta(G, 'basta', 'basta')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - yc) < .028), 0] = .74; return o
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.5, .45, .35), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=260, rigor=8., goma=goma, relieve=mujeres.puntadas('bajo', 'puno', 'cuello'), etapas=[dict(h=.020), dict(h=.0125), dict(h=.0090)], clase='falda', orden=1, pesos=pesos_falda(1.00 * E['k'], .86 * E['k']), suelto=lambda B, C: np.where(trozo(B, 'manga'), 0, suave(.98, .72, B['X'][:, 1])),
        zona=lambda B: np.where(trozo(B, 'manga'), 1, 0), telas=[dict(tela='lana', color='c8b894', rayas=RAYAS, dibujo=dict(img='letrero.webp', paso=[.30, .075], y=[.030, .105])), dict(tela='lana', color='c8b894', rayas=RAYAS, dibujo=dict(img='letrero.webp', paso=[.30, .075], y=TIRAZ)), dict(tela='lana', color='7a2230')], niveles=[(.026, .040), (.050, .076), (.10, .14)], adornos=lambda G, F, i: [cinturon(F, i, G, yc, .066, 2, vueltas=4)], dens=lambda n: lambda P: np.interp(P[:, 1], [1.60, 1.72], [1., .8]) if n[:5] != 'manga' else np.full(len(P), .95)); return G


def capa(C, E):
    """the cape of the Goths and of the gentlemen of 1600, cut nearly alike: more than half a circle of fulled wool, open in front, from the neck to above the knee"""
    D = {**siglo17.BASE, 'n': E['n'], 'a': E['a'], 'capa': ('pano', '39466e'), 'capa_de': .92, 'capa_a': 2 * np.pi - .92, 'capa_corte': E.get('corte_capa', 3.7), 'capa_l': .90 * E['k'], 'tela_capa': 'pañete', 'rico': False, 'cruz': None}
    G = siglo17.ferreruelo(C, D); G.n = E['n'] + '_capa'; r = mujeres.puntadas('bajo', 'fin', 'frente'); G.meta.update(capas=[], relieve=r, bultos=[gruesa(E['n'] + n, .030) for n in ('_sayo', '_faldeta')], cae=300, niveles=[(.026, .032), (.055, .066), (.10, .12)], quita=('Forearm', 'Hand', 'Finger')); sin_manos(C); return G


def faldeta(C, E):
    """the skirts of a doublet by themselves, for whoever found no more of it: gathered on a band at the waist, a hand's breadth down the thigh"""
    G = Prenda(E['n'] + '_faldeta'); y, al = 1.035 * E['k'] + .02 * (E['k'] < 1), .036; W = C.talle(y) + .030; q = .26; G.med = {}; ab = falda(G, C, 'basta', y - al / 2, .79 * E['k'], W * 1.55, 2.0, lado=q, ondas=30, honda=.007); pretina(G, C, 'cinta', y, al, W, None, ab, reparto=[q, .5 - q, .5 - q, q], d=.014)
    def sujeto(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'pretina{k}', 'alto0']] for k in range(4)])); return i, X[i], .7
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.2, .25, .4), dobladillo=['ruedo'], sujeto=[sujeto], propio0=True, tope0=.008, cae=160, relieve=mujeres.puntadas('ruedo', 'alto0', 'bajo0'), etapas=[dict(h=.016), dict(h=.011), dict(h=.0080)], clase='falda', orden=1, pesos=pesos_falda(y - .02, y - .15), suelto=lambda B, C: np.where(trozo(B, 'pretina'), 0, .7 * suave(y - .03, y - .22, B['X'][:, 1])), telas=[dict(tela='lana', color='39466e')], niveles=[(.020, .030), (.046, .066), (.09, .11)]); return G
