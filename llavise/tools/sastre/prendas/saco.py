"""Garments with armholes that run on into a skirt: smock, robe, frock coat. Cut on the stand down to the hips; from there the cloth hangs straight, opening as it goes down.
  R = saco(C, d=lambda y: ..., bajo=.50, abre=.12)     R.del_, R.esp: front and back of the person's left; R.L: its seam lines; R.H: the stand
  M = R.manga(radios, fin); so, ba = R.hojas(M, 1.05)  sleeve in two pieces
  R.monta(G, cloth, sleeve cloth)                      puts both sides in the garment and sews them"""
import numpy as np
from patron import *
from corte import *
from siglo17 import talle


def pliegues(H, ondas=6.5, hondo=.046, abre=.135, delante=(.05, .40), borde=None, alto=.88, sube=.034, medio=1.15):
    """for `cae`: the fall from the waist or the hip in folds that begin where the cloth is caught and open towards the hem. ondas: how many in half the body (an odd half: a valley in the middle of the back, an inverted pleat); hondo: how deep at `alto` metres down, to each side; delante: share of that at the front and a little beside it; abre: how much the whole opens; medio: share in the middle of the back (small: that strip hangs flat, with the folds to each side of it, and does not roll over itself); borde(y): the front edge of an open garment. Never as near the legs as it was at the hip, and clear (sube) of what is gathered at the ankle"""
    def f(ring, n, q):
        l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; u = l / l[-1]; fase = 2 * np.pi * ondas * (u + .030 * np.sin(3 * np.pi * u)) + (0 if borde else np.pi * (2 * ondas % 2 == 0)); am = np.interp(u, [0, .10, .22, .5, .84, 1], [*delante, 1., 1.12, 1.15, medio]) * (1 + .20 * np.sin(2 * np.pi * 2.3 * u + 1)); va = np.interp(u, [0, .20, .6, 1], [.10 if borde else .55, .7, 1., 1.05]); off = np.zeros(len(u)); o = []
        for z in q[::-1]:
            A = am * (.0085 + hondo * min(z / alto, 1.)); P = ring + n * np.maximum(off, abre * z * va)[:, None] - [0, z, 0]; Q = H.aparta(P, A + .016 + sube * suave(.55, .80, z)); e = np.maximum(((Q - ring) * n).sum(1), off)
            for _ in range(10): e[1:-1] = np.maximum(e[1:-1], .5 * e[1:-1] + .25 * (e[2:] + e[:-2])); e[1:-1] = .6 * e[1:-1] + .2 * (e[2:] + e[:-2])
            off = np.maximum(off, e); P = ring + n * (off + A * np.cos(fase))[:, None]; P[:, 1] = ring[:, 1] - z
            if borde: P[:, 0] += (borde(P[0, 1]) + .10 * z / alto - P[0, 0]) * np.exp(-(u / .10) ** 2)
            else: P[0, 0] = 0
            P[-1, 0] = 0; o.append(P)
        return np.stack(o[::-1])
    return f


class saco:
    def __init__(s, C, d, bajo, abre=.10, cadera=.93, nu=30, no=(.30, .34), H=None, frente=None, suelto=None, cae=None, **k):   # cae(ring, outwards, ways down) -> places: another fall from the hips than straight and opening; suelto: height below which the front edges are not sewn ('filo'); frente: open in front, each edge at that distance from the middle, or frente(y)
        s.C, s.no = C, no; s.H = H = H or Horma(C); s.HB = Horma(C, sin=()); L = talle(C, H, **k); yb = lambda P: P[:, 1]
        pone = lambda q, w=1.: H.pega(q, .011 + (d(q[:, 1]) - .011) * w)
        # centre, side and armhole at the distance this garment keeps, down to the hips
        def baja(q, z, x=None): # from the hips up to where the line of the fitted body starts
            a = q[q[:, 1] > 1.10]; p0 = np.array([0 if x is None else x, cadera, z]); r = H.linea([p0, (a[0] + p0) / 2, a[0]], .011, 30); return np.vstack([r[:-1], a])
        cd, ce, co = baja(L['centro_d'], .14), baja(L['centro_e'], -.11), baja(L['costado'], -.03, .175)
        cd, ce = [pasos(pone(q) * [0, 1, 1], 60) for q in (cd, ce)]; co = pasos(pone(co), 60); sd, se = [pasos(pone(L[q], np.linspace(0, 1, len(L[q])) ** 1.5), 60) for q in ('sisa_d', 'sisa_e')]; ax = (sd[-1] + se[-1] + co[-1]) / 3; sd[-1] = se[-1] = co[-1] = ax; ho, cu, cv = L['hombro'].copy(), L['cuello_d'].copy(), L['cuello_e'].copy(); sd[0] = se[0] = ho[-1]; cd[-1], ce[-1] = cu[0], cv[0]
        if frente is not None:
            fx = frente if callable(frente) else (lambda y: np.full(np.shape(y), float(frente))); e = cu[:, 0] - fx(cu[:, 1]); i = max(1, int(np.argmax(e >= 0))); f = e[i - 1] / (e[i - 1] - e[i]); cu = np.vstack([cu[i - 1] + (cu[i] - cu[i - 1]) * f, cu[i:]]); yy = np.linspace(cadera, cu[0, 1], 61)
            for _ in range(3): cd = pone(np.c_[fx(yy), yy, np.interp(yy, cd[:, 1], cd[:, 2])]); cd[:, 0] = fx(cd[:, 1])
            cd[-1] = cu[0]; cd = pasos(cd, 60)
        a = np.linspace(0, np.pi / 2, 40)[:, None]; an = lambda p, q: pasos(H.pega(np.c_[(p[0] + (q[0] - p[0]) * np.sin(a)), np.full((40, 1), cadera), q[2] + (p[2] - q[2]) * np.cos(a)], d(np.full(40, cadera))), nu)
        fd, fe = an(cd[0], co[0]), an(ce[0], co[0]); fd[0], fd[-1], fe[0], fe[-1] = cd[0], co[0], ce[0], co[0]; ring = np.vstack([fd, fe[::-1][1:]]); ring[:, 1] = cadera
        t = np.gradient(ring, axis=0); t[:, 1] = 0; n = np.c_[-t[:, 2], 0 * t[:, 0], t[:, 0]]; n *= np.sign((n * (ring - [0, 0, .01])).sum(1))[:, None]; n[0], n[-1] = (0, 0, 1), (0, 0, -1)
        for _ in range(12): n[1:-1] = .5 * n[1:-1] + .25 * (n[2:] + n[:-2])
        n /= np.linalg.norm(n, axis=1, keepdims=True); nl = max(6, round((cadera - bajo) / .028)); q = np.linspace(1, 0, nl + 1)[:-1] * (cadera - bajo); S = cae(ring, n, q) if cae else np.stack([ring + n * (np.sin(abre) * z) - np.array([0, 1., 0]) * np.cos(abre) * z for z in q]); s.L = dict(sisa_d=sd, sisa_e=se, cuello_d=cu, cuello_e=cv, hombro=ho, costado=co, centro_d=cd, centro_e=ce)
        partes = lambda q, f: (tramo(q, 0, 2 * f), tramo(q, 2 * f, 1)); (td, bd), (te_, be) = partes(sd, no[0]), partes(se, no[1])
        def hoja(lados, inf, h):
            U = Parche(*lados, nu=nu, nv=30, plano=False); P = U.P
            for _ in range(30): c = P[1:-1, 1:-1]; m = (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 4; P[1:-1, 1:-1] = H.pega(m.reshape(-1, 3), d(m[..., 1].ravel())).reshape(c.shape)
            Q = np.vstack([inf, P]); p = Parche(*lados, nu=nu, nv=30 + nl, puntos=Q); p.b = {**U.b, 'abajo': [('bajo', nu)]}
            for k in ('izq', 'der'): (nm, m), *r = p.b[k]; p.b[k] = [(nm, m + nl)] + r
            return p.hilo(h)
        s.del_ = hoja(([('cadera', fd)], [('costado', co), ('sisa_b', bd[::-1]), ('sisa_a', td[::-1])], [('cuello', cu), ('hombro', ho)], [('centro', cd)]), S[:, :nu + 1], 'izq')
        if suelto is not None: (nm, m), *q_ = s.del_.b['izq']; k0 = int(round((suelto - bajo) / (cadera - bajo) * nl)); s.del_.b['izq'] = [('filo', k0), (nm, m - k0)] + q_
        s.esp = hoja(([('cadera', fe[::-1])], [('centro', ce)], [('hombro', ho[::-1]), ('cuello', cv[::-1])], [('costado', co), ('sisa_b', be[::-1]), ('sisa_a', te_[::-1])]), S[:, nu:], 'der'); s.v = dict(delante=s.del_, espalda=s.esp)

    def manga(s, radios, fin=.945, d=.008): return Manga(s.C, s.L['sisa_d'], s.L['sisa_e'], radios, fin=fin, H=s.HB, d=d)

    def hojas(s, M, veces=1.04):
        a, b = s.no; so = M.hoja([('copa_d', a, 0), ('copa_e', 0, -b)]).hilo('medio'); ba = M.hoja([('copa_e', 1 - b, .5), ('copa_d', .5, a)], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
        for p in (so, ba): p.deforma(lambda u, v, x, y: (x, y * veces))
        s.v.update(manga=so, mangab=ba); s.so, s.ba = so, ba; return so, ba

    def monta(s, G, tela, tela_m=None, delante='cose'):
        for l, m in (('i', 1), ('d', -1)):
            s.del_.pieza(G, f'del_{l}', tela, m); s.esp.pieza(G, f'esp_{l}', tela, m)
            if tela_m: s.so.pieza(G, f'manga_{l}', tela_m, m); s.ba.pieza(G, f'mangab_{l}', tela_m, m)
            for a, b in [('del.costado', 'esp.costado'), ('del.hombro', 'esp.hombro')] + ([('manga.copa_d', 'del.sisa_a'), ('manga.copa_e', 'esp.sisa_a'), ('mangab.copa_d', 'del.sisa_b'), ('mangab.copa_e', 'esp.sisa_b'), ('manga.cos_d', 'mangab.cos_d'), ('manga.cos_t', 'mangab.cos_t')] if tela_m else []): (p, e), (q, f) = a.split('.'), b.split('.'); G.cose(f'{p}_{l}.{e}', f'{q}_{l}.{f}')
        G.cose('esp_i.centro', 'esp_d.centro')
        if delante == 'cose': G.cose('del_i.centro', 'del_d.centro')
        G.vista = s.v
        for n, p in s.v.items(): print('  ', p.informe(n))
