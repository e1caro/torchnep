"""Tailored jackets of the twentieth century, for whoever wears one: body cut on the stand with a straight hem, set-in sleeve, narrow collar with notched or peaked lapels, and the shirt front with its collar turned down. Built on siglo19 (frock coats); the differences are the proportions.
E: n, aparte (off the body), escote (where the lapels begin), ruedo (hem), corte(hombro, axila), solapa (width at the notch), corona (width of the collar above the notch), nuca_w (at the nape), muesca (0..1, how deep), muesca_y, pie_cuello, pano, cuello, lino; abre_bajo (open below the last button); for the shirt faldon (goes down to that height), suelta (free to fold)."""
import numpy as np, siglo17, siglo19; from patron import *; from corte import Horma, Parche, Manga, pasos, tramo, suave; from siglo17 import talle, tj, cerca as orilla; from bloques import dobla_en
from calle import u_, pas, raya
from scipy.spatial import cKDTree


def camisa(C, E):
    """shirt front with its collar turned down: held as it is cut. E: escote, punta (how long the points are), abre (how far they open)"""
    G = Prenda(E['n'] + '_pechera'); H, HB = Horma(C), Horma(C, sin=()); y0 = E.get('faldon', E['escote'] - .075); L = talle(C, H, d=.0075, pit=E.get('pit', 1.486), pico=min(1.045, y0)); cd = L['centro_d']; c = tramo(cd, float(np.interp(y0, cd[:, 1], np.linspace(0, 1, len(cd)))), 1); la = H.linea([(E.get('faldon_w', .090), y0, .10), (.100, 1.30, .105), (.108, 1.42, .06), (L['hombro'][len(L['hombro']) // 3])], .0075, 40); ab = H.linea([c[0], (.045, y0, .13), la[0]], .0075, 30); ho = tramo(L['hombro'], 0, 1 / 3); ho[-1] = la[-1]; ab[0], ab[-1] = c[0], la[0]
    p = Parche([('bajo', ab)], [('orilla', la)], [('cuello', L['cuello_d']), ('hombro', ho)], [('centro', c)], nu=18, d=.0075, H=H).hilo('izq')
    nu = 36; B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), nu); f = np.linspace(0, 1, nu + 1); r = B - [0, 0, -.004]; r[:, 1] = 0; r = u_(r); up = np.array([0, 1., 0]); ta = u_(np.gradient(B, axis=0)); al = E.get('tira', .034) + .006 * suave(.2, .7, f)
    S = np.stack([B + up * (z * al - .003)[:, None] - r * (z * .013) for z in np.linspace(0, 1, 7)]); S = HB.aparta(S.reshape(-1, 3), .0035).reshape(S.shape); S[:, 0, 0] = S[:, -1, 0] = 0
    w = al + .006 - .006 * suave(.5, .8, f) + E.get('punta', .020) * np.exp(-(f / .13) ** 2); ab_ = E.get('abre', .030) * np.exp(-(f / .16) ** 2); Q = [S[-1]]      # the fall: over the top of the stand, down past the seam, its two points opening
    for z in (.03, .08, .16, .28, .42, .56, .70, .85, 1.): Q.append(S[-1] + up * (.0018 * np.sin(np.pi * min(1, z / .16)) - w * max(0, z - .05) * .96)[:, None] + r * (.0040 * min(1, z / .08) + .0060 * z + .010 * z ** 2 * (1 - .5 * np.exp(-(f / .2) ** 2)))[:, None] + ta * (ab_ * z)[:, None])
    Q = np.stack(Q); Q[2:] = HB.aparta(Q[2:].reshape(-1, 3), .0115).reshape(Q[2:].shape); Q[:, -1, 0] = 0
    cu = Parche([('pie', S[0])], [('nuca', S[:, -1])], [('doblez', S[-1])], [('frente', S[:, 0])], nu, 6, puntos=S).hilo('medio'); V = Q[::-1]; vu = Parche([('filo', V[0])], [('nuca', V[:, -1])], [('doblez', V[-1])], [('punta', V[:, 0])], nu, len(V) - 1, puntos=V).hilo('medio'); G.vista = dict(p=p, cu=cu, vu=vu)
    for s, m in (('i', 1), ('d', -1)): p.pieza(G, f'del_{s}', 'camisa', m); cu.pieza(G, f'pie_{s}', 'camisa', m); vu.pieza(G, f'vuelta_{s}', 'camisa', m); G.cose(f'pie_{s}.doblez', f'vuelta_{s}.doblez')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('pie_i.nuca', 'pie_d.nuca'); G.cose('vuelta_i.nuca', 'vuelta_d.nuca'); G.cose('pie_i.frente', 'pie_d.frente')
    def sujeto(G, M, X, C):      # suelta: the front is held by its edges only, so that a soft cloth makes its folds
        if not E.get('suelta'): return np.arange(len(X)), X, 1.
        n = list(G.p); i = np.unique(np.concatenate([M['T'][~np.isin(M['pz'], [n.index('del_i'), n.index('del_d')])].ravel()] + [M['W'][M['I'][f'del_{s}', e]] for s in 'id' for e in ('orilla', 'hombro', 'cuello')])); return i, X[i], 1.
    x0 = siglo19.lineaP(p); bo = {k: cKDTree(np.vstack([reparte(G.p[k].borde(e), 200) for e in ('filo', 'punta')])) for k in ('vuelta_i', 'vuelta_d')}; lo = E.get('lorzas', 0); cierra = siglo17.cierre(x0, [], solapa=.014)
    def relieve(G, k, P):
        if k[:3] == 'del' and 'suelta' in E: u = P[:, 0] * (1 if k[-1] == 'i' else -1) - x0(P[:, 1]); return cierra(P, 1 if k[-1] == 'i' else -1)
        if k[:3] == 'del': u = np.abs(P[:, 0] - x0(P[:, 1]) * (1 if k[-1] == 'i' else -1)); t = u / .0125 % 1; return (.0010 * t ** .7 * suave(1.0, .90, t) - .0004 * raya(t - .04, .10)) * suave(.013, .015, u) * lo + .0011 * pas(u - .013, .0005) - .0005 * raya(u - .0105, .0007)      # the band of the buttons, and tucks beside it
        if k in bo: return -.0005 * raya(bo[k].query(P)[0] - .0055, .0008)
        return np.zeros(len(P))
    G.x0 = x0; G.meta = dict(capas=[], color=(.80, .78, .72), dobladillo=[], sujeto=[sujeto], etapas=[dict(h=.012), dict(h=.0065)], telas=[tj(E['lino'])], relieve=relieve); return G


def costuras(C, E, H):
    """the seams of the body of a jacket that ends in a straight hem; the side seam runs in at the waist"""
    y0 = E['ruedo']; L = siglo19.busto(C, E, H, E['aparte'], pico=y0, lado=y0, atras=y0, **E['corte'])
    def llano(P): P = P.copy(); P[:, 1] = y0; P = pasos(P, len(P) - 1); P[:, 1] = y0; return P
    for a, b in (('talle_d', 'centro_d'), ('talle_e', 'centro_e')): L[a] = llano(L[a]); L[b][0] = L[a][0]
    m = (L['talle_d'][-1] + L['talle_e'][-1]) / 2; L['talle_d'][-1] = L['talle_e'][-1] = L['costado'][0] = m
    if 'abre_bajo' in E:      # (y, x): open from that height down, the two fronts rounded away from each other, x from the middle at the hem
        ya, x1 = E['abre_bajo']; c = L['centro_d']; t = np.linspace(1, 0, 40); L['canto_d'] = q = H.linea(np.c_[x1 * (.42 * t ** 1.4 + .58 * t ** 7), ya + (y0 - ya) * t, np.full(40, .13)], E['aparte'], 40); up = c[c[:, 1] > ya + .004]; q[-1] = [0, ya, np.interp(ya, c[:, 1], c[:, 2])]; L['centro_d'] = np.vstack([q[-1:], up]); d = L['talle_d']; q[0, 1] = y0; L['talle_d'] = np.vstack([q[:1], d[d[:, 0] > q[0, 0] + .003]])
    return L


def cuerpo(C, G, E, tela, radios, no=(.30, .34), fin=.955, veces=1.05):
    """fronts, backs and two-piece sleeves, sewn; the fronts are left open"""
    H = Horma(C); d = E['aparte']; L = costuras(C, E, H); (td, bd), (te_, be) = [(tramo(L[q], 0, 2 * f), tramo(L[q], 2 * f, 1)) for q, f in (('sisa_d', no[0]), ('sisa_e', no[1]))]
    de = Parche([('bajo', L['talle_d'])], [('costado', L['costado']), ('sisa_b', bd[::-1]), ('sisa_a', td[::-1])], [('cuello', L['cuello_d']), ('hombro', L['hombro'])], ([('canto', L['canto_d'])] if 'canto_d' in L else []) + [('centro', L['centro_d'])], nu=30, d=d, H=H).hilo('izq')
    es = Parche([('bajo', L['talle_e'][::-1])], [('centro', L['centro_e'])], [('hombro', L['hombro'][::-1]), ('cuello', L['cuello_e'][::-1])], [('costado', L['costado']), ('sisa_b', be[::-1]), ('sisa_a', te_[::-1])], d=d, H=H).hilo('der')
    yt = E.get('talle', 1.09) - E['ruedo']; g = E.get('entalla', .035); mete = lambda u, v, x, y: (x * (1 - g * np.exp(-((y - yt) / .075) ** 2)), y); de.deforma(mete); es.deforma(mete)
    M = Manga(C, L['sisa_d'], L['sisa_e'], radios, fin=fin, H=Horma(C, sin=()), d=d * .7); so = M.hoja([('copa_d', no[0], 0), ('copa_e', 0, -no[1])]).hilo('medio'); ba = M.hoja([('copa_e', 1 - no[1], .5), ('copa_d', .5, no[0])], nu=14, lados=('cos_t', 'cos_d')).hilo('medio')
    for p in (so, ba): p.deforma(lambda u, v, x, y: (x, y * veces))
    pz = [('del', de), ('esp', es), ('manga', so), ('mangab', ba)]; par = [('del.costado', 'esp.costado'), ('del.hombro', 'esp.hombro'), ('manga.copa_d', 'del.sisa_a'), ('manga.copa_e', 'esp.sisa_a'), ('mangab.copa_d', 'del.sisa_b'), ('mangab.copa_e', 'esp.sisa_b'), ('manga.cos_d', 'mangab.cos_d'), ('manga.cos_t', 'mangab.cos_t')]
    for s, m in (('i', 1), ('d', -1)):
        for n, p in pz: p.pieza(G, f'{n}_{s}', tela, m)
        for a, b in par: (p, e), (q, f) = a.split('.'), b.split('.'); G.cose(f'{p}_{s}.{e}', f'{q}_{s}.{f}')
    G.cose('esp_i.centro', 'esp_d.centro'); G.vista = V = dict(de=de, es=es, so=so, ba=ba); return L, V, H


class Tela(Horma):
    """a garment as it fell, as a stand for what lies on it. borde: an edge of the pattern, where it fell"""
    def __init__(s, C, nombre, G):
        from corte import suaves
        z = np.load(f'{C.sale}/{nombre}.npz'); s.C, s.X, s.F, s.z, s.G = C, z['X'].astype(float), z['T'], z, G; s.N = suaves(s.X, s.F)[0]; s.ns = [str(n) for n in z['piezas']]
    def borde(s, k, e, n=60):
        P = np.asarray(reparte(s.G.p[k].borde(e), n)); t = np.flatnonzero(s.z['pz'] == s.ns.index(k)); j, w = donde(s.z['V'], s.z['TV'][t], P); w = w / w.sum(1, keepdims=True); return (s.X[s.z['T'][t[j]]] * w[..., None]).sum(1)


def caida(C, E, corta):
    """the coat as it fell, with its neck line from the turn of the lapel to the nape (the person's left); None if it has not been draped yet. corta: the function that cuts it"""
    import os; n = E['n'] + '_' + E.get('sobre', 'levita')
    if not getattr(C, 'sale', None) or not os.path.exists(f'{C.sale}/{n}.npz'): return None
    T = Tela(C, n, corta(C)); a, b = T.borde('del_i', 'cuello'), T.borde('esp_i', 'cuello'); a = a if a[0, 1] < a[-1, 1] else a[::-1]; b = b if np.linalg.norm(b[0] - a[-1]) < np.linalg.norm(b[-1] - a[-1]) else b[::-1]; B = np.vstack([a, b[1:]]); w = np.ones(9) / 9
    for _ in range(3): q = np.pad(B, ((4, 4), (0, 0)), 'reflect', reflect_type='odd'); B = np.stack([np.convolve(q[:, k], w, 'valid') for k in range(3)], 1)
    B[-1, 0] = 0; return T, B


def solapas(C, E, corta=None):
    """collar and lapels in one curved piece, as siglo19.solapas, with the widths of a modern jacket: the lapel grows straight up to the notch, the collar above it is narrow and stands off the shirt collar"""
    G = Prenda(E['n'] + '_solapas'); H = Horma(C); L = E['cuello_de'](C, H) if 'cuello_de' in E else costuras(C, E, H); B = pasos(np.vstack([L['cuello_d'], L['cuello_e'][::-1][1:]]), 160); nu, nv = 48, 16; ap = E['aparte']; ca_ = corta and caida(C, E, corta)
    He, B0 = H, B
    if ca_:      # cut on the coat as it hangs: it lies flat on it. Behind the neck the coat has an edge there: that part is cut on the stand
        H, B = ca_; B = pasos(B, 160); s_ = suave(.52, .72, np.linspace(0, 1, 161))[:, None]; B = B * (1 - s_) + B0 * s_; ap = 0.
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; l /= l[-1]; f = np.linspace(.004, 1, nu + 1); B = np.stack([np.interp(f, l, B[:, k]) for k in range(3)], 1); B[-1, 0] = 0; up = np.array([0, 1., 0])
    ta = np.gradient(B, axis=0); ta /= np.linalg.norm(ta, axis=1, keepdims=True); mz = suave(.50, .68, f)[:, None] * bool(ca_); en = lambda P, d: H.pega(P, d) * (1 - mz) + He.pega(P, d + (E.get('apoya', E['aparte']) if ca_ else 0)) * mz; n = en(B, .01) - en(B, 0.); n /= np.linalg.norm(n, axis=1, keepdims=True); t = np.cross(n, ta); t *= np.sign((t * (B - [0, 1.50, -.01])).sum(1).mean()); t[-1, 0] = 0
    for _ in range(4): t[1:-1] = .5 * t[1:-1] + .25 * (t[2:] + t[:-2])
    t /= np.linalg.norm(t, axis=1, keepdims=True); al = E.get('pie_cuello', .031); alto = al * suave(.48, .70, f); jm = int(np.argmin(np.abs(B[:, 1] - E.get('muesca_y', 1.405)) + (B[:, 2] < .02))); fm = f[jm]; w0, w1, w2 = E.get('solapa', .080), E.get('corona', .060), E.get('nuca_w', .030)
    w = np.where(np.arange(nu + 1) < jm, w0 * np.clip(f / f[jm - 1], 0, 1) ** E.get('panza', .86), np.interp(f, [fm, .55, .68, .82, 1], [w1, w1 * .5 + w2 * .5 + .010, w2 + .010, w2, w2])) + .001; w[jm] = min(w0, w1) * (1 - E.get('muesca', .4)); pu = .12 + .88 * suave(0, .09, f)[:, None]; r = B - [0, 0, -.004]; r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); o_ = np.arange(nu + 1) - jm; sube = E.get('pico', 0) * np.exp(-((o_ + 1) / .7) ** 2) * (o_ < 0) + E.get('hueco', .012) * np.exp(-((o_ - 1) / 1.6) ** 2) * (o_ > 0)      # pico: the point of a peaked lapel, pulled up along the gorge; hueco: how far the notch gapes
    cb = siglo19.corbatin(C, {**E, 'corbatin': E.get('tira', .034) + .004}, talle(C, Horma(C), d=.008, pit=1.492)); q = cb - [0, 0, -.004]; q[..., 1] = 0; cb = cb + u_(q) * E.get('sobre_camisa', .0112); cb[:, 0, 0] = cb[:, -1, 0] = 0
    filas = [B + n * .001, B + n * .002 + up * (alto * .5)[:, None] - r * (alto * .05)[:, None], B + n * .003 + up * alto[:, None] - r * (alto * .10)[:, None], B + n * (.003 + .005 * pu) + up * (alto * 1.02)[:, None] + t * .004 * pu, B + n * (.003 + .007 * pu) + up * (alto * .55)[:, None] + t * .008 * pu]; filas = siglo19.fuera(filas, cb, (.003, .0045, .0055, .0095, .011)); k = 11; p = filas[-1]; h0 = np.linalg.norm(p - en(p, 0.), axis=1) - mz[:, 0] * 0; lejos = lambda i: (lambda m: m + np.maximum(h0 - m, 0) * suave(.95, 0, (i + 1) / k))(ap + .003 + (.0035 + .003 * np.sin(np.pi * i / k)) * pu[:, 0])      # from the roll over the shirt collar it comes down to the coat little by little
    for i in range(k): q = en(p + t * (w / k)[:, None] + ta * (sube / k)[:, None], lejos(i)); q[-1, 0] = 0; tt = q - p; tt /= np.linalg.norm(tt, axis=1, keepdims=True) + 1e-9; t = .5 * t + .5 * tt; t /= np.linalg.norm(t, axis=1, keepdims=True); p = q; filas.append(p)
    F = np.stack(filas); a5 = len(filas) - k
    for _ in range(14):      # even edges: each side of the notch by itself
        for a, b in ((0, jm), (jm + 1, nu + 1)): q = F[a5:, a:b]; q[:, 1:-1] += .5 * ((q[:, :-2] + q[:, 2:]) / 2 - q[:, 1:-1]) * np.linspace(.2, 1, k)[:, None, None]
        F[a5:, -1, 1:] += .5 * (F[a5:, -2, 1:] - F[a5:, -1, 1:]) * np.linspace(.2, 1, k)[:, None]      # the nape: level across the middle, no point there
    for i in range(k): F[a5 + i] = en(F[a5 + i], lejos(i)); F[a5 + i, -1, 0] = 0
    j0 = int(np.argmax(f >= .52)); vuelta = (F[-1, -1] - F[-1, 0]) @ np.array([0, 0, -1.]) >= 0; gira = lambda q: q[::-1][:, ::-1] if vuelta else q[::-1]; ca = F[2]; ab, de_ = ('nuca', 'punta') if vuelta else ('punta', 'nuca')
    P = F[2:][::-1] if vuelta else F[2:][::-1, ::-1]; borde = [('cuello', ca[:j0 + 1]), ('doblez', ca[j0:])]; borde = borde if vuelta else [(k_, q[::-1]) for k_, q in borde[::-1]]; v = Parche([('filo', P[0])], [(ab, P[:, -1])], borde, [(de_, P[:, 0])], nu, len(P) - 1, puntos=P).hilo('medio'); P = gira(F[:3, j0:])[::-1]; q = Parche([('cuello', P[0])], [(de_, P[:, -1])], [('doblez', P[-1])], [(ab, P[:, 0])], nu - j0, 2, puntos=P).hilo('medio'); print('  ', v.informe('fall and lapel'), q.informe('stand')); G.vista = dict(solapa=v, pie=q)
    jc = jm if vuelta else nu - jm; v.b['abajo'] = [('filo', jc - 1), ('filo_a', 1), ('filo_b', 1), ('filo_c', nu - jc - 1)]     # lines of their own, so that the corners of the notch stay sharp
    for s, m in (('i', 1), ('d', -1)): v.pieza(G, f'solapa_{s}', 'chaleco', m); q.pieza(G, f'pie_{s}', 'chaleco', m); G.cose(f'pie_{s}.doblez', f'solapa_{s}.doblez')
    G.cose('solapa_i.nuca', 'solapa_d.nuca'); G.cose('pie_i.nuca', 'pie_d.nuca')
    def sujeto(G, M, X, C): n = list(G.p); i = np.arange(len(X)) if ca_ else np.unique(np.concatenate([M['W'][M['I'][f'solapa_{s}', 'cuello']] for s in 'id'] + [M['T'][M['pz'] == n.index(f'pie_{s}')].ravel() for s in 'id'])); return i, X[i], 1.      # pressed flat with the iron: left free, so stiff a cloth stands off the hollow of the breast
    G.meta = dict(capas=[E['n'] + '_pechera', E['n'] + '_' + E.get('sobre', 'levita')], color=(.02, .02, .04), dobladillo=[], sujeto=[sujeto], sobre=.003, propio0=True, tope0=.004, cae=60, etapas=[dict(h=.012), dict(h=.008), dict(h=.0055)], capa=lambda k: int(k[:3] != 'pie'), pliegue=dobla_en(G, ('solapa',)), dens=lambda n: lambda P: np.full(len(P), .55), telas=[tj(E['cuello'])]); junta = v.Y[v.i[:, jc]]; fi = {k: cKDTree(np.vstack([reparte(p.borde(e), 400) for e, _ in p.b if e.startswith('filo')])) for k, p in G.p.items() if k.startswith('solapa')}
    def relieve(G, k, P): # stitching round the edge, and the seam between collar and lapel, that ends in the notch
        return -.0005 * raya(fi[k].query(P)[0] - .0060, .0009) - .0011 * np.exp(-(orilla(junta * [1 if k.endswith('_i') else -1, 1], P)[0] / .0012) ** 2) if k in fi else np.zeros(len(P))
    G.filo = fi; G.meta['relieve'] = relieve; return G
