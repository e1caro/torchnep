"""What Ortiz wears: red cassock, shoulder cape (muceta), long cape (manteo), black sash. Heights are those of the body at rest, metres."""
import numpy as np; from patron import *

def sotana(C):
    """cut in six long pieces from shoulder to hem: two fronts, two sides of the back, two centre backs; set-in sleeves, standing collar"""
    G = Prenda('ortiz_sotana'); R = Ronda(C, 1.255, d=.022, techo=1.28); lado = {}
    del_ = [('centro', [(0, .075), (0, 1.447)]), ('cuello', [(0, 1.447), (.042, 1.455), (.080, 1.480), (.101, 1.530)]), ('hombro', [(.101, 1.530), (.2, 1.482)]), ('sisa', [(.2, 1.482), (.183, 1.42), (.186, 1.345), (.222, 1.278), (.285, 1.255)]), ('costado', [(.285, 1.255), (.262, 1.07), (.30, .93), (.44, .5), (.60, .11)]), ('bajo', [(.60, .11), (.30, .080), (0, .075)])]
    lat = [('costura', [(-.24, .10), (-.150, .5), (-.082, .93), (-.060, 1.07), (-.062, 1.36)]), ('sisa', [(-.062, 1.36), (-.05, 1.30), (-.005, 1.268), (.068, 1.255)]), ('costado', [(.068, 1.255), (.057, 1.07), (.078, .93), (.150, .5), (.24, .11)]), ('bajo', [(.24, .11), (0, .085), (-.24, .10)])]
    esp = [('centro', [(-.17, .098), (-.075, .5), (-.018, .93), (0, 1.07), (0, 1.514)]), ('cuello', [(0, 1.514), (.055, 1.518), (.101, 1.536)]), ('hombro', [(.101, 1.536), (.205, 1.482)]), ('sisa', [(.205, 1.482), (.182, 1.43), (.176, 1.36)]), ('costura', [(.176, 1.36), (.122, 1.07), (.145, .93), (.20, .5), (.27, .10)]), ('bajo', [(.27, .10), (.05, .088), (-.17, .098)])]
    for s, m in (('i', 1), ('d', -1)): # i: the person's left (x grows to the left), d: right
        for n, b in (('del', del_), ('lat', [(k, [(-x, y) for x, y in p]) for k, p in lat]), ('esp', espejo(esp))): G.pieza(f'{n}_{s}', b if m > 0 else espejo(b), None, 'pano')
    for n in ('del_i', 'lat_i', 'esp_i', 'esp_d', 'lat_d', 'del_d'): R.mete(G.p[n])
    R.pon(); 
    for s in 'id': G.cose(f'del_{s}.costado', f'lat_{s}.costado'); G.cose(f'lat_{s}.costura', f'esp_{s}.costura'); G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('esp_i.centro', 'esp_d.centro')
    sd = largo(G.p['del_i'].borde('sisa')); s1, s2 = largo(G.p['esp_i'].borde('sisa')), largo(G.p['lat_i'].borde('sisa')); W = .42; H, cd, ct = copa(sd, s1 + s2, W, facil=1.055); ca, cb = parte(ct, largo(ct) * s1 / (s1 + s2)); L = .672; muneca = .272
    for s, m in (('i', 1), ('d', -1)):
        S = 'L' if m > 0 else 'R'; J = C.J; h, c, u = J[S + '_UpperArm'], J[S + '_Forearm'], J[S + '_Hand']; eje = [h + (h - c) * .0, c, u + (u - c) * .12]; b = [('copa_d', cd), ('copa_a', ca), ('copa_b', cb), ('dentro_t', [(W / 2, 0), (W / 2 * .93, -.2), (muneca / 2, -(L - H))]), ('puno', [(muneca / 2, -(L - H)), (0, -(L - H) - .006), (-muneca / 2, -(L - H))]), ('dentro_d', [(-muneca / 2, -(L - H)), (-W / 2 * .93, -.2), (-W / 2, 0)])]
        b = [(k, [tuple(q) for q in p]) for k, p in b]; anc = lambda y: np.interp(y, [-(L - H), -.2, 0, H], [muneca, W * .93, W, W]); G.pieza(f'manga_{s}', b if m > 0 else espejo(b), tubo(eje, lambda t: np.full(len(t), .066), (m * .86, .5, 0), largo0=.075, ancho=anc), 'pano')
        G.cose(f'manga_{s}.copa_d', f'del_{s}.sisa'); G.cose(f'manga_{s}.copa_a', f'esp_{s}.sisa'); G.cose(f'manga_{s}.copa_b', f'lat_{s}.sisa'); G.cose(f'manga_{s}.dentro_t', f'manga_{s}.dentro_d')
    # standing collar: a straight band a little shorter above than below
    n1, n2 = largo(G.p['del_i'].borde('cuello')), largo(G.p['esp_i'].borde('cuello')); al = .046; nk = C.J['Neck']; ctr = np.array([nk[0] - .004, 1.51, nk[2] + .008]); R0 = (n1 + n2) / np.pi
    for s, m in (('i', 1), ('d', -1)):
        def pon(P, m=m): a = P[:, 0] / R0; return np.c_[ctr[0] + np.sin(a) * R0 * .97, ctr[1] + .012 + P[:, 1] - .022 * np.cos(a), ctr[2] + np.cos(a) * R0 * 1.05]
        b = [('a1', [(0, 0), (n1, 0)]), ('a2', [(n1, 0), (n1 + n2, 0)]), ('nuca', [(n1 + n2, 0), (n1 + n2 - .003, al)]), ('alto', [(n1 + n2 - .003, al), (.004, al - .004)]), ('frente', [(.004, al - .004), (0, 0)])]; G.pieza(f'cuello_{s}', b if m > 0 else espejo(b), pon, 'cuello', b=0); G.cose(f'cuello_{s}.a1', f'del_{s}.cuello'); G.cose(f'cuello_{s}.a2', f'esp_{s}.cuello')
    G.cose('cuello_i.nuca', 'cuello_d.nuca'); 
    def goma(G, M):
        y = M['U'][:, :, 1].mean(1); tr = np.array([n[:3] in ('del', 'lat', 'esp') for n in G.p])[M['pz']]; k = np.clip(1 - np.abs(y - 1.03) / .065, 0, 1); k = np.minimum(k * 2, 1); return np.c_[1 - .15 * k * tr, np.ones(len(y))]
    G.meta = dict(capas=[], color=(.36, .012, .018), dobladillo=['bajo', 'puno'], goma=goma); return G


def muceta(C):
    """the short cape: two fronts and two backs joined by a seam that runs over the shoulder and down the arm, cut round so that it sits, then flares"""
    G = Prenda('ortiz_muceta'); R = Ronda(C, 1.24, d=.035, techo=1.25, brazos=True)
    dl = [('centro', [(0, 1.150), (0, 1.462)]), ('cuello', [(0, 1.462), (.046, 1.470), (.084, 1.495), (.104, 1.540)]), ('hombro', [(.104, 1.540), (.17, 1.517), (.235, 1.468), (.30, 1.375), (.385, 1.215)]), ('bajo', [(.385, 1.215), (.30, 1.182), (.16, 1.156), (0, 1.150)])]
    es = [('centro', [(0, 1.150), (0, 1.520)]), ('cuello', [(0, 1.520), (.055, 1.526), (.104, 1.546)]), ('hombro', [(.104, 1.546), (.17, 1.523), (.235, 1.474), (.30, 1.38), (.385, 1.217)]), ('bajo', [(.385, 1.217), (.30, 1.182), (.16, 1.156), (0, 1.150)])]
    for s, m in (('i', 1), ('d', -1)): G.pieza(f'del_{s}', dl if m > 0 else espejo(dl), None, 'muceta'); G.pieza(f'esp_{s}', espejo(es) if m > 0 else es, None, 'muceta')
    for n in ('del_i', 'esp_i', 'esp_d', 'del_d'): R.mete(G.p[n])
    R.pon()
    for s in 'id': G.cose(f'del_{s}.hombro', f'esp_{s}.hombro')
    G.cose('del_i.centro', 'del_d.centro'); G.cose('esp_i.centro', 'esp_d.centro'); G.meta = dict(capas=['ortiz_sotana', 'ortiz_manteo'], color=(.42, .03, .035), dobladillo=['bajo'], sobre=.003); return G


def manteo(C):
    """the long cape: less than half a circle of heavy cloth, held at the neck, open in front, falling behind the arms"""
    G = Prenda('ortiz_manteo'); r0, L, T = .15, 1.36, 2.75; t = T / 2; nk = C.J['Neck']; c = np.array([nk[0] - .004, 1.53, nk[2] - .004]); arc = lambda r, a, b, n=9: [(r * np.sin(x), -r * np.cos(x)) for x in np.linspace(a, b, n)]; ab = 1.42  # half of the angle it covers round the neck, from behind
    H = [C.anillo(y, True, .05) for y in (1.0, 1.1, 1.2, 1.3, 1.4)]; an = np.linspace(0, 2 * np.pi, 181); far = lambda q, g: np.interp(an, g, np.hypot(q[:, 0] - c[0], q[:, 1] - c[2])); rr = np.max([far(q, np.maximum.accumulate(np.unwrap(np.arctan2(q[:, 0] - c[0], q[:, 1] - c[2])))) for q, l, g in H], 0)
    def pon(P): # from the neck out over the shoulders, then straight down behind the arms
        r = np.hypot(P[:, 0], P[:, 1]) - r0; a = np.arctan2(P[:, 0], -P[:, 1]) / t; th = np.pi + a * ab; R = np.interp(th % (2 * np.pi), an, rr); out = np.clip(r / (R - .09), 0, 1); q = .09 + (R - .09) * out + np.maximum(r - (R - .09), 0) * .10; return np.c_[c[0] + np.sin(th) * q, c[1] - .03 * np.abs(a) - .05 * out - np.maximum(r - (R - .09), 0) * .985, c[2] + np.cos(th) * q]
    for s, m in (('d', 1), ('i', -1)):
        b = [('centro', [(0, -r0), (0, -r0 - L)]), ('bajo', arc(r0 + L, 0, t)), ('frente', [((r0 + L) * np.sin(t), -(r0 + L) * np.cos(t)), (r0 * np.sin(t), -r0 * np.cos(t))]), ('cuello', arc(r0, t, 0))]; G.pieza(f'media_{s}', b if m > 0 else espejo(b), pon, 'pano')
    G.cose('media_d.centro', 'media_i.centro')
    def cuello(G, M, X, C): i = np.unique(np.concatenate([M['W'][M['I'][f'media_{s}', 'cuello']] for s in 'id'])); return i, X[i], 1.
    G.meta = dict(capas=['ortiz_sotana'], color=(.30, .012, .02), dobladillo=['bajo', 'frente'], sobre=.003, sujeto=[cuello], cae=170); return G
