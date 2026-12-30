"""The water seller, about 1620, as they stood in the streets of Seville with their big jars: a smock of coarse brown wool, wide, gathered in deep folds under an old leather belt where the gourd hangs, its hem worn away half way down the thigh; its right sleeve ends at the elbow, the left one was torn off near the shoulder long ago, and there the white shirt shows down to the wrist.
Breeches, stockings and collar are the weaver's (tejedor.py), dyed another colour by the game"""
import os, sys, numpy as np, siglo17, gente
from saco import *

E = {**siglo17.BASE, 'n': 'aguador', 'sayal': ('lana', '5a3c24'), 'lino': ('lino', 'd9d2bf')}
siglo17.TELAS['jerga'] = dict(peso=.52, ku=1500, kv=1700, ks=230, b=(1.1e-4, 1.4e-4), mu=.55, g=.0026)     # coarse wool, soft from years of wear
siglo17.TELAS['camisa'] = dict(peso=.20, ku=900, kv=1000, ks=90, b=(1.4e-5, 1.8e-5), mu=.45, g=.0013)
CINTO = 1.035
FIN = dict(i=.24, d=.47)                                    # how much of the arm the wool covers: left (torn), right


def sayo(C):
    G = Prenda('aguador_sayo'); H = Horma(C); R = saco(C, lambda y: .015 + .030 * suave(1.46, 1.20, y), bajo=.600, cadera=CINTO - .03, nu=36, H=H, cae=pliegues(H, ondas=7.5, hondo=.036, abre=.13, delante=(.60, 1.), medio=.35), axila=1.275, hombro=.212); no = R.no
    roto = lambda x, z: .010 * np.sin(23 * x + 9 * z) + .007 * np.sin(51 * x - 30 * z + 1)          # the hem is worn away unevenly
    for p in (R.del_, R.esp): w = suave(.76, .60, p.X[:, 1]); p.X = p.X + np.c_[np.zeros(len(p.X)), w * roto(p.X[:, 0], p.X[:, 2]), np.zeros(len(p.X))]
    M = R.manga([(0, .082), (.2, .080), (.5, .074), (.8, .068), (.94, .058), (1, .053)], fin=.945); R.hojas(M, 1.09); W = {}
    for l, m in (('i', 1), ('d', -1)):
        M2 = R.manga([(0, .090), (.4, .090), (1, .089)], fin=FIN[l], d=.016); s2 = M2.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); b2 = M2.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
        for p in (s2, b2): n = p.normal(); s = np.sign((n * (p.X - M2.e[len(M2.e) // 2])).sum(1).mean()); w = np.linalg.norm(p.X - np.vstack([R.L['sisa_d'], R.L['sisa_e']]).mean(0), axis=1); p.X = p.X + n * s * (.010 * np.clip((w - .05) / .06, 0, 1))[:, None]
        W[l] = (M2, s2, b2, m)
    R.monta(G, 'jerga', 'camisa')
    for l, (M2, s2, b2, m) in W.items():
        s2.pieza(G, f'media_{l}', 'jerga', m); b2.pieza(G, f'mediab_{l}', 'jerga', m)
        for a, b in (('media.copa_d', 'del.sisa_a'), ('media.copa_e', 'esp.sisa_a'), ('mediab.copa_d', 'del.sisa_b'), ('mediab.copa_e', 'esp.sisa_b'), ('media.cos_d', 'mediab.cos_d'), ('media.cos_t', 'mediab.cos_t')): (p, e), (q, f) = a.split('.'), b.split('.'); G.cose(f'{p}_{l}.{e}', f'{q}_{l}.{f}')
    def goma(G, M):          # the belt, and the band of the shirt at the wrist
        y = M['X'][M['T']].mean(1)[:, 1]; n = np.array(list(G.p))[M['pz']]; o = np.ones((len(n), 2)); o[(np.char.startswith(n, 'del') | np.char.startswith(n, 'esp')) & (np.abs(y - CINTO) < .020), 0] = .74; o[siglo17.banda(G, M, .022) & np.char.startswith(n, 'manga'), 0] = .58; return o
    from hace import pesos_falda; from scipy.spatial import cKDTree
    eje = np.asarray(M.e, float); lar = np.r_[0, np.cumsum(np.linalg.norm(np.diff(eje, axis=0), axis=1))]; u = np.linspace(0, lar[-1], 400); arbol = cKDTree(np.stack([np.interp(u, lar, eje[:, j]) for j in range(3)], 1)); en = lambda X: u[arbol.query(X)[1]]
    fin = {l: float(en(np.asarray(W[l][0].e, float)[-1:])[0]) for l in W}; lado = lambda k: [1 if k.endswith('_i') else -1, 1, 1]
    def oculta(k, X): return fin[k[-1]] - .105 - en(X * lado(k)) if k.startswith('manga') else np.full(len(X), -1.)          # the shirt inside the wool
    def mueve(k, X):          # and as far as the wool reaches the shirt lies closer to the arm
        if not k.startswith('manga'): return X
        m = np.array(lado(k)); Y = X * m; t = en(Y); e = np.stack([np.interp(t, lar, eje[:, j]) for j in range(3)], 1); d = Y - e; r = np.linalg.norm(d, axis=1); s = r - .8 * np.maximum(r - .058, 0) * suave(fin[k[-1]] + .045, fin[k[-1]] - .015, t); return (e + d * (s / np.maximum(r, 1e-6))[:, None]) * m
    G.meta = dict(mueve=mueve, capas=['tejedor_calzon'], color=(.24, .15, .085), dobladillo=['bajo', 'puno'], propio0=True, tope0=.009, cae=220, rigor=8., goma=goma, etapas=[dict(h=.018), dict(h=.012), dict(h=.0080)], clase='falda', orden=2, oculta=oculta, capa=lambda k, X: suave(fin[k[-1]] - .15, fin[k[-1]] - .09, en(X * lado(k))) if k.startswith('media') else np.zeros(len(X)), pesos=pesos_falda(1.00, .84), suelto=lambda B, C: np.where(np.char.find(B['p'].astype(str), 'm') >= 0, 0, suave(1.02, .78, B['X'][:, 1])),
        telas=[siglo17.tj(E['sayal']), siglo17.tj(E['lino']), siglo17.tj(('cuero', '33211a')), siglo17.tj(('metal', '6d6a64'))], zona=lambda B: np.char.startswith(B['p'].astype(str), 'manga').astype(int), niveles=[(.017, .026), (.042, .060), (.085, .110)]); return G


def aguador(C):
    from remata import une
    a = sayo(C); G = une('aguador', [a]); d = f"{sys.argv[3] if sys.argv[0].endswith('hace.py') else os.environ['SALE']}/aguador"
    def cinto(G, F, i):
        """the old belt and its buckle; remata.py wants the marks of every point (hidden, how far out, piece), and une() writes them before the belt is there"""
        L = [gente.cinturon(F, i, G, CINTO, .036, zona=2, pre='a_')] + gente.hebilla(F, i, G, CINTO, w=.040, h=.046, zona=3, pre='a_'); n = open(d + '/piezas.txt').read().split(); p = np.concatenate([np.broadcast_to(np.asarray(e['p'], object), len(e['X'])) for e in L])
        for k, v in (('oculta', np.full(len(p), -1, np.float32)), ('capa', np.zeros(len(p), np.float32)), ('pieza', np.array([n.index(q) for q in p], np.uint8))):
            with open(f'{d}/{i}_{k}.bin', 'ab') as f: f.write(v.tobytes())
        return L
    G.meta.update(telas=a.meta['telas'], adornos=cinto); return G


if __name__ == '__main__': import sys; siglo17.dibujo(globals(), *sys.argv[1:])
