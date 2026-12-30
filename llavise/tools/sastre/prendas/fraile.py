"""Habit of a Franciscan, coarse brown wool, on whoever found it: a tunic cut like a T, straight and very wide, sleeves that open towards the hand, no collar; over it the short round cape with its hood, which hangs down the back. The rope with its three knots is a trimming of the game"""
import numpy as np, siglo17, siglo19, mujeres
from saco import *

E = dict(n='fraile', abre=.215, pano=('lana', '6a4c30'), debajo='habito', lisa=True, vuelo_capa=4.3, largo_capa=.255)
siglo17.TELAS['sayal2'] = dict(peso=.52, ku=1500, kv=1700, ks=230, b=(1.1e-4, 1.4e-4), mu=.55, g=.0026)     # coarse fulled wool, softer than the weaver's


def habito(C, E=E):
    G = Prenda(E['n'] + '_habito'); yc = E.get('cuerda', 1.03); H = Horma(C); R = saco(C, lambda y: .018 + .026 * suave(1.44, 1.20, y), bajo=.085, **(dict(cadera=yc - .02, nu=40, H=H, cae=pliegues(H, ondas=8.5, hondo=.032, abre=.105, delante=(.30, .85), medio=.30)) if E.get('pliegues') else dict(abre=E.get('abre', .105), cadera=.95, nu=34, H=Horma(C, llena=cae_recto(C, 1.18)))), axila=1.265, hombro=.214, a=E.get('a')); M = R.manga([(0, .092), (.2, .098), (.5, .100), (.8, .104), (1, .110)], fin=.945, d=.012); R.hojas(M, 1.03); R.monta(G, 'sayal2', 'sayal2')
    def goma(G, M): y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(y), 2)); o[~np.char.startswith(n, 'manga') & (np.abs(y - yc) < .018), 0] = .78; return o   # the rope
    from hace import pesos_falda
    G.meta = dict(capas=[], color=(.32, .22, .13), dobladillo=['bajo', 'puno', 'cuello'], propio0=True, tope0=.009, cae=240, **({'rigor': 8.} if E.get('pliegues') else {}), goma=goma, relieve=mujeres.puntadas('bajo', 'puno'), etapas=[dict(h=.019), dict(h=.012), dict(h=.0085)], clase='falda', orden=1, pesos=pesos_falda(1.00, .86), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'manga') >= 0, suave(1.16, 1.02, B['X'][:, 1]) * 0, suave(1.00, .78, B['X'][:, 1])), telas=[siglo17.tj(E['pano'])], niveles=[(.0235, .034), (.048, .068), (.095, .130)]); return G


def esclavina(C, E=E): return siglo19.esclavina(C, E)


def capucha(C, E=E):
    """the hood, let down: it stands a little round the neck, turns over and hangs behind in a point, with the folds of cloth that has room"""
    G = Prenda(E['n'] + '_capucha'); H = Horma(C); L = siglo17.talle(C, H, a=E.get('a')); B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), 160); nu, nv = 44, 20; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; f = np.linspace(.02, 1, nu + 1); B = np.stack([np.interp(f, l / l[-1], B[:, k]) for k in range(3)], 1); B[-1, 0] = 0; up = np.array([0, 1., 0]); r = B - [0, 0, -.012]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True)
    # rows: tucked under the cape, up round the neck, over a soft roll, then down over the cape, longest at the nape
    w = .062 + .040 * suave(.10, .50, f) + .165 * suave(.60, 1, f) ** 1.2; st = .020 + .020 * suave(.2, .8, f); ba = r * .75 - up * .66; k = nv; a = np.linspace(0, 1, nu + 1); bolsa = .016 + .022 * suave(.45, .95, a)
    filas = [H.pega(B + ba * .040, .023), H.pega(B + ba * .020, .021), B + r * .012, B + r * .015 + up * (st * .5)[:, None], B + r * .020 + up * st[:, None], B + r * .029 + up * (st * 1.22)[:, None], B + r * .040 + up * (st * 1.12)[:, None], B + r * .049 + up * (st * .75)[:, None]]; n0 = len(filas) - 1 + round(.40 * k); p = filas[-1]; t = r * .6 - up * .8
    for i in range(k): # like a chain let down: it bends towards the ground and slides on what is under it
        t = .72 * t + .28 * np.array([0, -1., 0]); t /= np.linalg.norm(t, axis=1, keepdims=True); q = H.aparta(p + t * (w / k)[:, None], .034 + .6 * bolsa * np.sin(np.pi * min(1, (i + 1) / k)) * np.minimum(1, i / 4)); t = (q - p) / np.maximum(np.linalg.norm(q - p, axis=1, keepdims=True), 1e-6)
        for _ in range(6): t[1:-1] = .5 * t[1:-1] + .25 * (t[2:] + t[:-2]); t[0], t[-1] = t[1], t[-2] * [0, 1, 1]
        t /= np.linalg.norm(t, axis=1, keepdims=True); p = p + t * (w / k)[:, None]; p[-1, 0] = 0; filas.append(p)
    P = np.stack(filas)[::-1]; u = np.linspace(0, 1, k)[::-1]; u = np.r_[u, np.zeros(len(P) - k)][:, None]; fu = P - H.pega(P.reshape(-1, 3), .02).reshape(P.shape); fu /= np.maximum(np.linalg.norm(fu, axis=2, keepdims=True), 1e-6); P = P + fu * (.0055 * np.sin(a * 2 * np.pi * 3.5) * suave(.25, .7, a) * suave(0, .4, u))[..., None]; P[:, -1, 0] = 0     # soft folds that run down from the roll
    v = Parche([('filo', P[0])], [('nuca', P[:, -1])], [('cuello', P[-1])], [('frente', P[:, 0])], nu, len(P) - 1, puntos=P).hilo('medio'); v.deforma(lambda u, w_, x, y: (x * (1 + .02 * u), y)); G.alto = v.Y[v.i[len(P) - 1 - n0]][:, 1].min(); print('  ', v.informe('hood')); G.vista = dict(v=v)
    for s, m in (('i', 1), ('d', -1)): v.pieza(G, f'capucha_{s}', 'sayal2', m)
    G.cose('capucha_i.nuca', 'capucha_d.nuca'); G.cose('capucha_i.frente', 'capucha_d.frente')
    def sujeto(G, M, X, C): i = np.unique(M['W'][M['V'][:, 1] > G.alto]); return i, X[i], 1.     # the roll round the neck is held; the rest falls from it
    G.meta = dict(capas=[E['n'] + '_habito', E['n'] + '_esclavina'], color=(.32, .22, .13), dobladillo=[], sujeto=[sujeto], sobre=.009, propio0=True, tope0=.010, cae=200, relieve=mujeres.puntadas('filo'), etapas=[dict(h=.014), dict(h=.010), dict(h=.0075)], telas=[siglo17.tj(E['pano'])], capa=2); return G


def fraile(C):
    from remata import une
    return une('fraile', [habito(C)])


def capa(C):
    from remata import une
    return une('fraile_capa', [esclavina(C), capucha(C)], manda=0)


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
