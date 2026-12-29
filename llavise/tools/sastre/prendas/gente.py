"""The clothes of the people of Below, who are most of those one meets: the body of one century, the head of another. Each garment is one file for men (gentem.py) and one for women (gentef.py), dyed for each wearer by js/people.js.
E: n, name before each garment; a: from the man's body to the woman's; k: her heights over his; calle: the body with street clothes on, for what is worn open or over them"""
import sys, numpy as np, siglo17, siglo19, mujeres, encarna, adornos as ad
from saco import *
from siglo17 import tj, TELAS, cerca, pespunte
from bloques import falda, pretina, Casco, hinchada

TELAS['basta'] = dict(peso=.40, ku=1300, kv=1500, ks=180, b=(6.5e-5, 8.5e-5), mu=.55, g=.0022)      # coarse wool, worn soft
TELAS['pañete'] = dict(peso=.44, ku=1500, kv=1700, ks=220, b=(8.0e-5, 1.0e-4), mu=.5, g=.0024)       # fulled wool of capes and coats
NIV = [(.022, .034), (.044, .066), (.090, .130)]
trozo = lambda B, *k: np.array([any(q in str(p) for q in k) for p in B['p']])


def gruesa(n, g):
    """for G.meta['bultos']: the garment n, already draped, made so much thicker, for what is worn over it with room to walk"""
    def f(C): C.sale = getattr(C, 'sale', sys.argv[3]); return hinchada(C, n, g)(C)
    return f


def sin_manos(C):
    """what was draped without forearms (quita) is shaded without them too, or they leave dark spots where they came through"""
    if 'hace' in sys.argv[0]: C.F = C.F[C.grupo('Forearm', 'Hand', 'Finger')[C.F].mean(1) < .5]


def largo_a(G, y, k='del_i'):
    """the height y, measured on the pattern: how far up the cloth of piece k it waits"""
    p = G.p[k]; v = np.linspace(p.poly[:, 1].min(), p.poly[:, 1].max(), 60); return float(np.interp(y, p.pone(np.c_[np.full(60, np.clip(0, p.poly[:, 0].min() + .01, p.poly[:, 0].max() - .01)), v])[:, 1], v))


def cinturon(F, i, G, y, alto, zona=1):
    """a belt pulled tight on the finished cloth, at the height y of the pattern"""
    e = encarna.cinto(F, i, G, y, alto)[0]
    for k in ('V0', 'p0'): e.pop(k, None)
    e['zona'] = zona; return e


def hebilla(F, i, G, y, w=.052, h=.058, r=.0040, zona=2, sale=.012):
    """its iron buckle, in the middle of the front, at the height y of the pattern: a square frame and the tongue"""
    if i > 1: return []
    X0 = F('del_i', np.array([[.004, y]]), F.X)[0][0] * [0, 1, 1] + [0, 0, sale + .010 * i]; q = lambda x, z: X0 + np.array([x, z, 0]); L = []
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
        telas=[dict(tela='lana', color='6a5236'), dict(tela='cuero', color='3a2416'), dict(tela='metal', color='6d6a64')], niveles=NIV, adornos=lambda G, F, i: [cinturon(F, i, G, largo_a(G, yc), .044)] + hebilla(F, i, G, largo_a(G, yc)), dens=lambda n: lambda P: np.interp(P[:, 1], [1.30, 1.42], [1., .8]) if n[:5] != 'manga' else np.full(len(P), .95)); return G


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
