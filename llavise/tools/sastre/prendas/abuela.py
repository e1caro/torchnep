"""Espe's grandmother, seventy-five, very short and round: her good winter coat of 1988, brown wool, straight to below the knee and buttoned to the neck; turned-down collar with stitched edge, five big buttons, two patch pockets with flaps, whole sleeves.
Worn alone over the body of the type `abuela`: nothing under it is cut away but what the coat covers."""
import numpy as np; from patron import *; from bloques import *; import adornos as ad; from hace import pesos_falda, solapa, suave
from scipy.spatial import cKDTree

NIVELES = [(.0150, .034), (.036, .08), (.07, .16)]
LANA = dict(peso=.55, ku=1900, kv=2100, ks=320, b=(1.1e-4, 1.4e-4), mu=.45, g=.0030)      # overcoat wool with its lining
SOLAPA = .070                             # how far the turned-down collar comes from the neck line
BOL = (.172, .800, .080, .098, .024)      # patch pocket: middle, half width, half height, round of its lower corners
TAPA = (.086, .062, .020)                 # its flap: half width, height, round
pas = lambda q, a=.0007: 1 / (1 + np.exp(np.clip(q / a, -50, 50)))      # 1 where q < 0


def caja(x, y, w, h, r):
    """how far outside a box with round lower corners (less than 0: inside)"""
    q = np.stack([np.abs(x) - w + r, -y - h + r], -1); d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r; return np.maximum(d, np.maximum(np.abs(x) - w, y - h))


def tapeta_bolsillo(F, i, k, m):
    """the flap of a pocket: a double cloth sewn along its top, its lower edge standing off"""
    cx, cy, _, bh, _ = BOL; w, h, r = TAPA; nx, ny = [(19, 7), (9, 4), (5, 2)][i]; u = np.sin(np.linspace(-np.pi / 2, np.pi / 2, nx)); v = np.linspace(0, 1, ny); U, V = np.meshgrid(u, v); X = U * w; fondo = h - np.where(np.abs(X) > w - r, r - np.sqrt(np.maximum(r * r - (np.abs(X) - w + r) ** 2, 0)), 0); Y = -V * fondo
    q = np.c_[m * (cx + X).ravel(), (cy + bh + .010 + Y).ravel()]; P, N, _, _ = ad.base(F, k, q); s = V.ravel(); alto = .0040 + .0040 * i + .0056 * s ** 1.4 + .0010 * np.cos(U.ravel() * 2.2) * s; T = ad.malla_de(np.zeros((ny, nx, 3))); A = P + N * alto[:, None]; o = [dict(ad.une(A, T, N, q, k, 0, q), V0=np.c_[X.ravel() + w, (h + Y).ravel()], p0='tapa_')]
    if i < 2:      # the thickness of its edge, and the inside
        g = np.arange(ny * nx).reshape(ny, nx); b = np.r_[g[:, 0], g[-1, 1:], g[::-1, -1][1:]]; c = P[g[ny // 2, nx // 2]]; f = A[b] - c; f -= N[b] * (f * N[b]).sum(1)[:, None]; B = np.vstack([A[b], A[b] - N[b] * np.minimum(.0034, alto[b] - .0004)[:, None]]); o.append(ad.une(B, ad.malla_de(np.zeros((2, len(b), 3))), np.vstack([f, f]), np.vstack([q[b], q[b]]), k, 0, np.vstack([q[b], q[b] - [0, .0034]])))
    return o


def ruedo_en(G, anc, z, k, alto):
    """for G.meta['sujeto']: a stiff tube over a round belly turns oval lower down, long to the front and pressed against the calves; a light hand keeps the coat round from the height `alto` down to its hem. anc: half its width at the hem and at that height; z: its middle; k: how strong"""
    def f(G, M, X, _):
        ld, le, y0 = G.med['ld'], G.med['le'], G.med['bajo']; w = np.linspace(0, 2 * np.pi, 721); I, S, H, W = [], [], [], []; nom = list(G.p); pt = np.zeros(len(M['V']), int)
        for j, n in enumerate(nom): o, m = M['of'][n]; pt[o:o + m] = j
        for n in ('del_i', 'del_d', 'esp_i', 'esp_d'):
            i = np.flatnonzero((pt == nom.index(n)) & (M['V'][:, 1] < alto)); x, y = np.abs(M['V'][i, 0]), M['V'][i, 1]; p = G.p[n].poly; q = np.linspace(y0 + .004, alto, 12); an = np.interp(y, q, [np.abs(p[np.abs(p[:, 1] - v) < .06][:, 0]).max() for v in q]); T = (ld + le) / (ld if n[:3] == 'del' else le) * an
            u = np.clip(x / an, 0, 1) * (ld if n[:3] == 'del' else le) / (2 * (ld + le)); I.append(M['W'][i]); S.append({'del_i': u, 'del_d': 1 - u, 'esp_i': .5 - u, 'esp_d': .5 + u}[n]); H.append(y); W.append(2 * T)
        I, j = np.unique(np.concatenate(I), return_index=True); S, H, L = [np.concatenate(q)[j] for q in (S, H, W)]; a = np.interp(H, [y0, alto], anc); b = np.sqrt(np.maximum(2 * (L / (2 * np.pi)) ** 2 - a * a, .01)); e = np.c_[a.mean() * np.sin(w), b.mean() * np.cos(w)]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]; t = np.interp(S, l / l[-1], w)
        return I, np.c_[a * np.sin(t), M['X'][I, 1], z + b * np.cos(t)], k * np.interp(H, [alto - .20, alto], [1, 0])
    return f


def cuello_(e): e.update(V0=e['V'].copy(), p0=e['p'].copy()); return e      # the collar takes the picture of the cloth under it, with its own stitching drawn there


def tela_tapa(ny, nx):
    """picture of a pocket flap: stitched round, worn at its edge"""
    w, h, r = TAPA; x, y = np.meshgrid((np.arange(nx) + .5) / nx * 2 * w - w, (np.arange(ny) + .5) / ny * h); d = caja(x, y - h / 2, w, h / 2, r); z = -.0006 * np.exp(-((d + .0080) / .0013) ** 2) + .0004 * np.sin(x * 70) * np.sin(y * 55 + 1); return z * ny / h, .78 + .22 * np.exp(np.minimum(d, 0) / .007)


def C_nuca(C): return Medidas(C).alto(.084) - .034      # the back of the neck line, on the bone of the nape. A hole smaller than the foot of the neck rides up it, draws the shoulders in and leaves a tuck between them


def abrigo(C):
    G = Prenda('abuela_abrigo'); t = C.talle; y0 = .345; yw = 1.045; cx, cy, bw, bh, br = BOL
    tronco(G, C, LANA, bajo=y0, pecho=t(1.21) + .125, cintura=max(t(1.02), t(1.08)) + .10, y_cintura=yw, cadera=t(.92) + .070, hombro=.100, caida=.048, cuello=.084, hoyo=1.368, nuca=C_nuca(C), holgura=.012, sisa=1.276, arco=.6, y_ref=.90, pinza=.026, atras=-.016)
    manga(G, C, LANA, ancho=.450, boca=.285, facil=1.0, largo_=.558); ym = G.p['manga_i'].borde('boca')[:, 1].max()
    yc = G.med['yc']; bo = np.linspace(yc - .078, .735, 5); esc = {k: cKDTree(reparte(G.p[k].borde('cuello'), 300)) for k in ('del_i', 'del_d', 'esp_i', 'esp_d')}
    solapa_ = .034       # how far the right front laps over the left one
    def relieve(G, k, P):
        h = np.zeros(len(P)); x, y = P[:, 0], P[:, 1]
        if k[:3] == 'del':
            h += plancha(x) + pas(-esc[k].query(P)[0] + SOLAPA + .006, .003) * (.0022 * pas(x - solapa_) * pas(-.060 - x, .006) - .0005 * np.exp(-((x - solapa_ + .008) / .0012) ** 2) - .0008 * np.exp(-((x - solapa_ - .0018) / .0016) ** 2))
            for b in bo: h -= .0009 * np.exp(-(((x - .020) / .013) ** 4 + ((y - b) / .0018) ** 2))      # the buttonhole, half under its button
            d = caja(np.abs(x) - cx, y - cy, bw, bh, br); h += .0026 * pas(d) - .0009 * np.exp(-((d - .0020) / .0018) ** 2) - .0005 * np.exp(-((d + .0075) / .0012) ** 2)
        if k[:5] == 'manga': h -= .0005 * np.exp(-((y - ym - .034) / .0014) ** 2)
        if k in esc: h -= .0005 * np.exp(-((esc[k].query(P)[0] - SOLAPA + .009) / .0013) ** 2)      # the stitching of the collar: it is carried by the cloth under it, and takes its picture
        if k[:3] in ('del', 'esp'): h -= .0005 * np.exp(-((y - y0 - .036) / .0014) ** 2)
        return h
    def gasto(k, P):      # thirty winters: a shade darker all over, and paler where hands and edges rub; the shade of the flaps
        x, y = P[:, 0], P[:, 1]; o = np.full(len(P), .78); on = .75 + .25 * np.sin(x * 61 + 1.3 * np.sin(y * 47)) * np.sin(y * 53 + 2.); roce = lambda d, l: np.exp(-np.maximum(d, 0) / l) * on
        if k[:5] == 'manga': return o + .22 * roce(y - ym, .012)
        d = esc[k].query(P)[0]; o += .18 * roce(y - y0, .010) + .22 * roce(SOLAPA - d, .009) * (d < SOLAPA); o *= 1 - .50 * np.exp(-np.maximum(d - SOLAPA, 0) / .0070) * (d >= SOLAPA)
        if k[:3] != 'del': return o
        w, h, r = TAPA; u, v = np.abs(x) - cx, y - cy - bh - .010; e = caja(np.abs(x) - cx, y - cy, bw, bh, br); o += .20 * roce(np.abs(e + .001), .007) + .15 * roce(np.abs(x - solapa_), .006) * (x < solapa_ + .001)
        return np.minimum(o, 1) * (1 - .55 * np.exp(-np.maximum(caja(u, v + h / 2, w, h / 2, r), 0) / .0070) * (v < .004)) * (1 - .35 * np.exp(-np.maximum(e, 0) / .004) * (e > 0))
    def encima(k, P):      # what she carries in the pockets
        if k[:3] != 'del': return np.zeros(len(P))
        u, v = (np.abs(P[:, 0]) - cx) / bw, (P[:, 1] - cy) / bh; return .0085 * np.clip(1 - u ** 2, 0, 1) * np.clip(1 - v ** 2, 0, 1) * (1 - .35 * v)
    def cosas(G, F, i):
        o = [q for b in bo for q in ad.boton(F, i, 'del_i', (.0005, b), r=.0150, alto=.0050, zona=1, lados=(20, 10, 6), d=.0030 + .0040 * i, plano=True)]
        for s, m in LADOS: o += tapeta_bolsillo(F, i, f'del_{s}', m)
        return o
    G.meta = dict(capas=[], sujeto=[ruedo_en(G, (.232, .243), -.005, .003, .96)], color=(.09, .045, .025), encima=encima, relieve=relieve, gasto=gasto, adornos=cosas, extras=lambda G, F, i, M, X: [cuello_(solapa(F, G, M, ['del_i.cuello', 'esp_i.cuello', 'esp_d.cuello', 'del_d.cuello'], SOLAPA, .0072, .30, niv=i))], muestras={'tapa_': (2 * TAPA[0], TAPA[1], tela_tapa)}, piel=.006, dobladillo=['bajo', 'boca'], sin_costura=['del_i.centro', 'del_d.centro', 'del_i.pinza_a', 'del_d.pinza_a', 'del_i.pinza_b', 'del_d.pinza_b'], propio0=True, tope0=.010, cae=200, etapas=[dict(h=.020), dict(h=.012), dict(h=.0085)], niveles=NIVELES,
        dens=lambda n: (lambda P: np.full(len(P), .85)) if n[:5] == 'manga' else (lambda P: np.interp(P[:, 1], [.34, .40, .70, 1.25, 1.38, 1.44], [.8, 1., 1., .9, .7, .52])), clase='falda', orden=2, pesos=pesos_falda(1.02, .86), suelto=lambda B, C: .7 * suave(.80, .42, B['X'][:, 1]) * np.array([k[:3] in ('del', 'esp') for k in B['p']]),
        telas=[dict(tela='pano', color='4a3222'), dict(tela='cuero', color='2a1a12', relieve=.06, brillo=.28)], tapa=['Spine', 'Pelvis', 'Thigh', 'UpperArm', 'Clavicle', 'Forearm']); return G
