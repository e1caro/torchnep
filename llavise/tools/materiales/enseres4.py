# The fourth sheet: the large things of the street. Chair, scooter, bell and its frame, manhole, drain, grindstone, bicycle, what hangs on a washing line, and the portraits nobody claimed.
#   python enseres4.py <work folder> [name,name] [--rapido] [--sin-sombra] [--monta]      then enseres2.mjs packs the meshes. The portraits: retratos.mjs has to have left its pictures in <work folder>/retratos
from enseres3 import *
import enseres3 as E3
taller.FRENO = 1.5
TRAZOS.update({'M': [[(0, 0), (0, 5), (1.5, 2), (3, 5), (3, 0)]], 'F': [[(3, 5), (0, 5), (0, 0)], [(0, 2.6), (2.4, 2.6)]], 'G': [[(3, 4.1), (2.2, 5), (0.8, 5), (0, 4.1), (0, 0.9), (0.8, 0), (2.2, 0), (3, 0.9), (3, 2.3), (1.7, 2.3)]], 'B': [[(0, 0), (0, 5), (2.2, 5), (2.8, 4.3), (2.8, 3.3), (2.2, 2.6), (0, 2.6)], [(2.2, 2.6), (3, 1.9), (3, 0.7), (2.2, 0), (0, 0)]],
               '4': [[(2.3, 0), (2.3, 5), (0, 1.5), (3, 1.5)]], '7': [[(0, 5), (3, 5), (1.1, 0)]], '+': [[(1.5, 0.6), (1.5, 4.4)], [(0.3, 3), (2.7, 3)]], '.': [[(1.4, 2.5), (1.6, 2.5)]], 'H': [[(0, 0), (0, 5)], [(3, 0), (3, 5)], [(0, 2.6), (3, 2.6)]]})


def letras(texto, alto, grueso=0.9, k=3000):
    """Letters in relief, whole (the ones of plantilla have a stencil's bridges); f(x, y) -> 0..1, centred on 0,0."""
    u = alto / 5 * k; W, Hh, g = int((len(texto) * 4 + 2) * u), int(8 * u), grueso * u; im = Image.new('L', (W, Hh)); d = ImageDraw.Draw(im)
    for i, ch in enumerate(texto):
        for tr in TRAZOS.get(ch, ()):
            q = [((1.5 + i * 4 + x) * u, Hh - (1.5 + y) * u) for x, y in tr]; d.line(q, fill=255, width=int(g))
            for a, b in q: d.ellipse((a - g / 2, b - g / 2, a + g / 2, b + g / 2), fill=255)
    A = ndi.gaussian_filter(np.asarray(im, float) / 255, 0.09 * u * 5 / 3); f = lambda x, y: ndi.map_coordinates(A, [Hh / 2 - y * k, W / 2 + x * k], order=1, mode='constant'); f.largo = W / k; return f


# ───────── stuffs ─────────
def esmalte(color=(238, 236, 228), uso=0.4, polvo=0.5):
    """Paint baked on steel sheet: shiny, chipped on its edges down to the primer and the rust, dusty low down."""
    def m(c):
        p = c.L; a, b, f = fbm(p, 9, 4), fbm(p, 60, 4), fbm(p, 380, 3); sal = sst(0.58, 0.66, uso * 0.55 + 0.42 * canto(c, 90, 330) + 0.34 * b + 0.12 * f); rx = sst(0.0, 0.5, b + 0.3 * f + 0.2); C = V_(color) * (0.98 + 0.035 * a)[..., None]; C = mix(C, mix(V(146, 132, 116), V(92, 52, 34), rx), sal); C = mix(C, V(62, 40, 28), 0.5 * sst(0.42, 0.58, uso * 0.55 + 0.42 * canto(c, 90, 330) + 0.34 * b + 0.12 * f) * (1 - sal))
        q = np.clip(polvo * (0.8 * sst(0.62, 0.0, c.P[..., 1]) * (0.55 + 0.6 * a + 0.25 * f) + 0.55 * hondo(c, 0.85, 0.25)), 0, 0.85); C = mix(C, V(122, 104, 82), q * 0.8); return C, np.clip(0.2 + 0.05 * b + 0.55 * sal + 0.42 * q, 0.1, 1), 0 * a, -0.00022 * sal + 0.00001 * f
    return m


def goma(color=(38, 37, 38), gris=0.35):
    def m(c): p = c.L; a, b, f = fbm(p, 14, 4), fbm(p, 120, 3), fbm(p, 600, 2); C = V_(color) * (0.95 + 0.14 * f + 0.1 * b)[..., None]; q = np.clip(gris * (0.7 + 0.8 * a + 0.4 * b) + 0.35 * canto(c, 60, 300), 0, 0.8); return mix(C, V(112, 104, 94), q * 0.62), np.clip(0.74 + 0.16 * q + 0.05 * f, 0, 1), 0 * a, 0.00005 * f
    return m


def cromo(mancha=0.35):
    def m(c): p = c.L; a, b, f = fbm(p, 20, 4), fbm(p, 150, 3), fbm(p, 700, 2); s = sst(0.5, 0.78, mancha + 0.5 * b + 0.25 * f + 0.45 * hondo(c, 0.85, 0.3)); C = mix(V(214, 216, 220) * (0.98 + 0.03 * a)[..., None], V(112, 72, 46), 0.85 * s); return C, np.clip(0.14 + 0.07 * a * a + 0.6 * s, 0.08, 1), 1 - 0.8 * s, -0.00005 * s
    return m


def bronce(c):
    """Old bell metal: brown gold under a skin of green and soot, runs of rain, bright where the clapper strikes and where hands have been."""
    p = c.L; y = c.P[..., 1]; a, b, f = fbm(p, 7, 5), fbm(p, 60, 4), fbm(p, 420, 3); ang = np.arctan2(c.P[..., 0], c.P[..., 2]); rio = fbm(P3(np.sin(ang) * 9, y * 0.9, np.cos(ang) * 9), 2.2, 4); C = V(126, 94, 54) * (0.94 + 0.12 * a + 0.05 * f)[..., None]
    v = np.clip(0.34 + 0.75 * rio + 0.35 * a + 0.55 * hondo(c, 0.92, 0.45) - 0.55 * canto(c, 30, 160), 0, 1); C = mix(C, V(74, 88, 68) * (0.95 + 0.2 * b)[..., None], 0.72 * sst(0.25, 0.9, v)); C = mix(C, V(44, 36, 27), 0.55 * sst(0.1, 0.8, fbm(p, 16, 4) + 0.5 * hondo(c, 0.85, 0.3))); luz = np.clip(0.75 * canto(c, 40, 200) + 0.5 * gau(y + 1.02, 0.045) * (0.6 + b), 0, 0.85); C = mix(C, V(206, 164, 96), luz)
    return C, np.clip(0.5 + 0.12 * b + 0.25 * v - 0.32 * luz, 0.2, 1), np.clip(0.85 - 0.6 * sst(0.25, 0.9, v), 0.1, 1), 0.00025 * b + 0.00007 * f


def fundicion(pisado=0.8, gris=(70, 70, 72)):
    """Cast iron let into the ground: grain of the sand it was cast in, tops polished by feet and wheels, dirt and rust between."""
    def m(c): p = c.L; a, b, f = fbm(p, 8, 4), fbm(p, 90, 3), fbm(p, 640, 3); alto = sst(0.0009, 0.003, c.D) if np.ptp(c.D) > 1e-5 else sst(0.55, 0.95, c.N[..., 1]) * sst(-0.9, 0.1, b); C = V_(gris) * (0.86 + 0.16 * f + 0.1 * a)[..., None]; s = np.clip((1 - alto) * (0.45 + 0.6 * a + 0.3 * b) + 0.4 * hondo(c, 0.85, 0.3), 0, 0.9); C = mix(C, V(86, 62, 44), 0.7 * s); C = mix(C, V(42, 38, 34), 0.4 * (1 - alto)); q = pisado * alto * np.clip(0.75 + 0.5 * a, 0, 1); C = mix(C, V(150, 150, 152), 0.55 * q); return C, np.clip(0.68 + 0.1 * f + 0.2 * s - 0.4 * q, 0.2, 1), np.clip(0.8 - 0.65 * s, 0, 1), 0.00016 * f + 0.0001 * b
    return m


def lienzo(color, dibujo=None, r=0.93, fino=1300):
    """Cloth of a washing line: threads both ways, hems a little darker, softly crumpled. dibujo(x, y, z) -> colour, how much."""
    def m(c):
        p = c.L0; a, b = fbm(c.L, 7, 4), fbm(c.L, 46, 4); h = 0.5 + 0.25 * (np.sin(p[..., 0] * fino * 2) + np.sin(p[..., 1] * fino * 2)); C = V_(color) * (0.97 + 0.05 * a + 0.03 * b)[..., None]
        if dibujo: q, k = dibujo(p[..., 0], p[..., 1], p[..., 2]); C = mix(C, np.asarray(q, float) * (0.97 + 0.05 * a)[..., None], k)
        C = C * (0.97 + 0.05 * h)[..., None]; C = mix(C, V_(color) * 0.6, 0.5 * hondo(c, 0.85, 0.25)); return C, r + 0 * a, 0 * a, 0.0006 * b + 0.00006 * h
    return m


# ───────── the chair ─────────
SILLAS = ((44, 98, 62), (158, 46, 38), (40, 70, 122), (190, 138, 46)); PINTA = (236, 233, 224)
lin_ = lambda q: (V_(q) / 255) ** 2.2
def silla():
    """A chair of Triana: turned posts, painted, a seat of twisted rush. The slats with their flowers are apart (respaldo): one for each colour."""
    c = Cosa('silla', 660, 0.8, lejos=1.8); M = madera(*PINO, vieja=0.35, nudos=1, anillos=120, pintura=(PINTA, 0.86)); c.tin = 1; g = R_(5); gi = lambda s, z: None
    aros = lambda y, r: [(r, y - 0.011), (r + 0.0024, y - 0.007), (r - 0.0006, y - 0.0042), (r + 0.0034, y), (r - 0.0006, y + 0.0042), (r + 0.0024, y + 0.007), (r, y + 0.011)]
    for s in (-1, 1):
        c.sem = 3 + s; con(c, pon(s * 0.192, 0, 0.178), lambda: c.rev([(0, 0), (0.0115, 0), (0.0145, 0.004), (0.0165, 0.07), (0.0178, 0.135), *aros(0.16, 0.0178), (0.0182, 0.24), (0.0186, 0.32), *aros(0.392, 0.0184), (0.019, 0.42), (0.0192, 0.468), (0.015, 0.4745), (0.0138, 0.478), (0.0172, 0.4825), (0.0185, 0.4895), (0.0165, 0.4965), (0.009, 0.5015), (0, 0.503)], M, veta=1, nmin=18, eco='pata', sem=3))
        c.sem = 5; c.tubo([(s * 0.168, 0.0, -0.206), (s * 0.172, 0.16, -0.196), (s * 0.177, 0.45, -0.182), (s * 0.18, 0.62, -0.192), (s * 0.184, 0.8, -0.222), (s * 0.187, 0.925, -0.252)], [0.0135, 0.0168, 0.0186, 0.0178, 0.0168, 0.0155], M, veta=1, eco='larguero', nmin=16)
        con(c, pon(s * 0.1873, 0.927, -0.2525, -0.23), lambda: c.rev([(0.0145, -0.004), (0.0185, 0.0), (0.0185, 0.004), (0.0118, 0.0085), (0.0105, 0.012), (0.0165, 0.02), (0.0195, 0.0305), (0.0165, 0.041), (0.008, 0.0475), (0.005, 0.051), (0.0055, 0.0545), (0, 0.058)], M, veta=1, nmin=18, eco='pomo'))
        for y, r in ((0.2, 0.0098), (0.315, 0.0098)): c.sem = 7 + y; c.tubo([(s * 0.191, y, 0.17), (s * 0.186, y + 0.002, 0.06), (s * 0.18, y + 0.002, -0.07), (s * 0.173, y, -0.19)], [r * 0.8, r * 1.12, r * 1.12, r * 0.8], M, veta=2, eco='trav', nmax={'u': 14, 'f': 10, 'm': 6, 'l': 4})
    for y in (0.245, 0.348): c.sem = 9; c.tubo([(-0.185, y, 0.178), (-0.1, y, 0.178), (-0.02, y, 0.178), (0, y, 0.178), (0.02, y, 0.178), (0.1, y, 0.178), (0.185, y, 0.178)], [0.0085, 0.0112, 0.0105, 0.0142, 0.0105, 0.0112, 0.0085], M, veta=0, eco='travf', nmax={'u': 16, 'f': 12, 'm': 7, 'l': 4})
    c.sem = 10; c.tubo([(-0.17, 0.27, -0.192), (0, 0.27, -0.192), (0.17, 0.27, -0.192)], [0.0085, 0.0115, 0.0085], M, nmax={'u': 14, 'f': 10, 'm': 6, 'l': 4}); c.tin = 0; enea(c); return c


def enea(c, W=0.425, Z=0.402, y0=0.4655, paso=0.0078):
    """The rush seat: cords laid over the four rails, square to each one, that meet on the diagonals."""
    r = 0.0165; ang = 2.25; m = r * ang; a, b = W / 2 - r, Z / 2 - r; ext = lambda q, h: np.sign(q) * np.minimum(np.abs(q), h) + np.sign(q) * r * np.sin(np.clip((np.abs(q) - h) / r, 0, ang)); baja = lambda q, h: r * (1 - np.cos(np.clip((np.abs(q) - h) / r, 0, ang)))
    def F(S, T):
        u, v = S - a - m, b + m - T; x, z = ext(u, a), ext(v, b); e = 1 - 0.1 * sst(0.8, 1.06, np.abs(u) / a) * sst(0.8, 1.06, np.abs(v) / b); x, z = x * e, z * e; est = 1 - 0.052 * (0.5 - z / Z); hx, hz = np.clip(1 - (x / a) ** 2, 0, 1), np.clip(1 - (z / b) ** 2, 0, 1); return np.stack([x * est, y0 - np.maximum(baja(u, a), baja(v, b)) - 0.017 * (hx * hz) ** 0.8, z - 0.004], -1)
    def cab(S, T):
        u, v = S - a - m, b + m - T; ex, ez = a + m - np.abs(u), b + m - np.abs(v); lado = ex < ez; w = np.where(lado, v, u) + 0.0011 * fbm(P3(u * 9, v * 9, 0 * u), 1, 2) * 1.6; q = w / paso; i = np.floor(q); return u, v, lado, i + np.where(lado, 1000, 0) + np.where(lado, np.where(u > 0, 200, 0), np.where(v > 0, 400, 0)), q - i, np.where(lado, u, v), np.abs(ex - ez)
    def D(S, T, p): u, v, l, i, f, q, dg = cab(S, T); return 0.0021 * (np.sqrt(np.maximum(0, 1 - (2 * f - 1) ** 2)) - 1) * (0.8 + 0.4 * H(i, 3)) + 0.0011 * (H(i, 5) - 0.5) - 0.0022 * gau(dg, 0.0022)
    def m_(k):
        u, v, l, i, f, q, dg = cab(k.S, k.T); t = H(i, 7); hb = fbm(P3(q * 60 + 9 * t, (f + q / 0.021) * 8, i * 0.37), 1, 3); C = mix(V(206, 172, 104), V(164, 128, 70), t); C = mix(C, V(150, 146, 84), 0.45 * (H(i, 9) > 0.8)); C = C * (0.94 + 0.24 * hb)[..., None]; C = mix(C, V(92, 66, 38), np.clip(0.75 * (1 - np.sqrt(np.maximum(0, 1 - (2 * f - 1) ** 2))) ** 1.5 + 0.5 * gau(dg, 0.0028) + 0.35 * sst(0.0, 0.7, fbm(k.L, 13, 4)) * 0.6, 0, 0.85)); C = mix(C, V(222, 196, 140), 0.25 * canto(k, 150, 500)); return C, 0.78 + 0.1 * hb, 0 * t, 0.00025 * hb
    n = {'u': 13, 'f': 9, 'm': 5, 'l': 2}; L1, L2 = 2 * (a + m), 2 * (b + m); red = lambda L, h: {q: [0, *([m * 0.35, m * 0.68] if q in 'uf' else [m * 0.5] if q == 'm' else []), m, *np.linspace(m, L - m, k + 1)[1:-1], L - m, *([L - m * 0.68, L - m * 0.35] if q in 'uf' else [L - m * 0.5] if q == 'm' else []), L] for q, k in n.items()}; c.sem = 20; c.parche(F, L1, L2, m_, D, k=1.25, ns=red(L1, a), nt=red(L2, b), pie=False)
    c.parche(lambda S, T: np.stack([(S - 0.19) * (1 - 0.052 * (0.5 - (T - 0.18) / Z)), 0 * S + y0 - 0.032, T - 0.184], -1), 0.38, 0.36, m_, None, k=0.3, ns={q: [0, 0.38] for q in 'ufml'}, nt={q: [0, 0.36] for q in 'ufml'}, pie=False, ocul='l')


def ramo(d, s, v):
    """Flowers as they are painted on these chairs: a rose in the middle, daisies, leaves with two strokes of the brush."""
    g = R_(40 + v); q = s / 2; ln = lambda p, c, w: d.line(p, fill=c, width=max(1, int(w * s)), joint='curve'); O = lambda x, y, r, c: d.ellipse((x - r * s, y - r * s, x + r * s, y + r * s), fill=c); CR, RO, RS, BL_, AM_, VD, VC = (244, 226, 190, 255), (196, 44, 44, 255), (236, 132, 128, 255), (246, 242, 228, 255), (232, 178, 52, 255), (72, 118, 62, 255), (142, 176, 98, 255)
    if v == 1: RO, RS = (226, 160, 60, 255), (250, 214, 130, 255)
    if v == 3: VD, VC = (44, 88, 58, 255), (92, 138, 84, 255)
    for sx in (-1, 1): t = np.linspace(0, 1, 30); ln([(q + sx * s * (0.02 + 0.44 * u), q + s * 0.022 * math.sin(u * 8.5)) for u in t], VC, 0.004)
    def hoja(x, y, a, l, an): t = np.linspace(0, PI, 12); u, w = l * (1 - np.cos(t)) / 2, an * np.sin(t) ** 1.3; R = lambda uu, vv: (x + s * (uu * math.cos(a) - vv * math.sin(a)), y - s * (uu * math.sin(a) + vv * math.cos(a))); d.polygon([R(*k) for k in list(zip(u, w)) + list(zip(u[::-1], -w[::-1]))], fill=VD); d.polygon([R(*k) for k in list(zip(u, w * 0.9)) + list(zip(u[::-1], w[::-1] * 0.15))], fill=VC)
    for i in range(9):
        for sx in (-1, 1): u = 0.09 + i * 0.043; hoja(q + sx * s * u, q + s * 0.022 * math.sin((u - 0.02) / 0.44 * 8.5), (0 if sx > 0 else PI) + (1 if i % 2 else -1) * g.uniform(0.6, 1.0), g.uniform(0.035, 0.05), 0.011)
    for x, y, r in [(sx * u, 0.012 * (-1) ** j, 0.0165) for sx in (-1, 1) for j, u in enumerate((0.13, 0.235, 0.34))]:
        for k in range(7): a = k * TAU / 7; O(q + x * s + r * s * 0.72 * math.cos(a), q + y * s + r * s * 0.72 * math.sin(a), r * 0.42, BL_ if abs(x) < 0.3 else CR)
        O(q + x * s, q + y * s, r * 0.36, AM_)
    for r, cc in ((0.036, RO), (0.0305, RS), (0.027, RO), (0.02, RS), (0.0165, RO), (0.009, RS)): O(q + s * (0.036 - r) * 0.22, q + s * (0.036 - r) * 0.3, r, cc)
    for k in range(6): a = k * TAU / 6 + 0.3; O(q + s * 0.031 * math.cos(a), q + s * 0.031 * math.sin(a), 0.0125, RO); O(q + s * 0.031 * math.cos(a) - s * 0.003, q + s * 0.031 * math.sin(a) - s * 0.003, 0.0075, RS)


def respaldo(v):
    c = Cosa(f'respaldo{v}', 760, 0.8); fl = cuadrito(lambda d, s: ramo(d, s, v), 0.33, 1800); fondo = 255 * (lin_(SILLAS[v]) * lin_(PINTA)) ** (1 / 2.2); base_ = madera(*PINO, vieja=0.35, nudos=0, anillos=120, pintura=(fondo, 0.86))
    def M(alto):
        def m(k): C, R, Me, h = base_(k); q, a = fl(k.L0[..., 0], k.L0[..., 1] * alto); cara = (k.x['cara'](k.S) == 0) if 'cara' in k.x else 0; a = a * cara * sst(-0.62, -0.25, fbm(k.L, 90, 4) - 0.5 * canto(k)); return mix(C, q * (0.96 + 0.1 * fbm(k.L, 60, 3))[..., None], a), R, Me, h + 0.00008 * a
        return m
    for j, (y, w, z) in enumerate(((0.585, 0.046, -0.1885), (0.705, 0.046, -0.206), (0.845, 0.092, -0.2345))):
        def G(p, j=j, w=w): q = np.clip(p[..., 0] / 0.175, -1, 1); return np.stack([p[..., 0], p[..., 1] + (0.017 * (1 - q * q) * (p[..., 1] > 0) * (p[..., 1] / (w / 2)) if j == 2 else 0.006 * (1 - q * q)), p[..., 2] - 0.02 * (1 - q * q)], -1)
        c.sem = 3 + j + 7 * v; con(c, pon(0, y, z, -0.2), lambda: c.tabla(0.352, w, 0.0115, M(1.0 if j == 2 else 1.25), r=0.0032, G=G, nx={'u': 12, 'f': 9, 'm': 5, 'l': 2}, detras=0.45, testa=0.3))
    return c


# ───────── the scooter ─────────
CAR = {'u': 40, 'f': 26, 'm': 14, 'l': 8}
def moto():
    """A scooter of the sixties, front to +Z, 1.75 long: a shell of steel sheet, two bulging sides, a shield before the legs. Its paint takes the game's tint."""
    c = Cosa('moto', 620, 2.4, lejos=1.8); P, X, N, NEG = esmalte(uso=0.2), cromo(0.12), goma(), liso((30, 30, 32), 0.5); g = R_(4); CR = esmalte((226, 214, 186), 0.42)
    def rueda(z):
        c.tin = 0; c.sem = 3 + z; dib = lambda a, l, r, y, Q: -0.0032 * sst(0.186, 0.19, r) * np.maximum(gau(np.mod(a * 30 / TAU + np.abs(y) * 14, 1) - 0.5, 0.13), np.maximum(gau(y - 0.014, 0.0022), gau(y + 0.014, 0.0022))) - 0.0012 * (gau(r - 0.176, 0.0014) + gau(r - 0.148, 0.0012))
        con(c, pon(0, 0.2, z, 0, 0, PI / 2), lambda: (c.rev([(0.116, -0.036), (0.124, -0.043), (0.145, -0.0495), (0.17, -0.0475), (0.187, -0.038), (0.1965, -0.022), (0.2, 0), (0.1965, 0.022), (0.187, 0.038), (0.17, 0.0475), (0.145, 0.0495), (0.124, 0.043), (0.116, 0.036)], N, dib, nmin=44, nmax={'u': 60, 'f': 44, 'm': 22, 'l': 12}, k=1.1, pie=False),
            [con(c, giro('x', 0 if s > 0 else PI), lambda: (c.rev([(0.1235, 0.037), (0.1265, 0.0445), (0.1215, 0.047), (0.1165, 0.043), (0.111, 0.03), (0.098, 0.024), (0.08, 0.026), (0.066, 0.034), (0.05, 0.0385), (0.034, 0.0395), (0.03, 0.043), (0.0225, 0.0455), (0.0205, 0.058), (0.017, 0.062), (0, 0.0635)], CR, lambda a, l, r, y, Q: -0.006 * gau(r - 0.09, 0.0085) * sst(0.55, 0.9, np.cos(a * 5)), nmin=32, nmax={'u': 48, 'f': 32, 'm': 15, 'l': 8}, eco='llanta', pie=False), [con(c, pon(0.047 * math.sin(a), 0.0375, 0.047 * math.cos(a)), lambda: c.rev([(0.0065, 0), (0.0065, 0.0055), (0.0045, 0.0075), (0, 0.0078)], X, nmax={'u': 8, 'f': 6, 'm': 5, 'l': 3}, ocul='ml', eco='tuerca', pie=False)) for a in np.arange(5) * TAU / 5])) for s in (-1, 1)]))
    for z in (-0.55, 0.62): rueda(z)
    c.tin = 1; c.sem = 11      # the shell: spine, two sides, tail
    cuerpo(c, [(0, 0.515, -0.885, 0.045, 0.075), (0, 0.51, -0.84, 0.088, 0.135, 2.3), (0, 0.495, -0.74, 0.118, 0.178, 2.6), (0, 0.487, -0.58, 0.128, 0.198, 3), (0, 0.485, -0.4, 0.126, 0.2, 3.2), (0, 0.475, -0.24, 0.115, 0.195, 3.2), (0, 0.44, -0.14, 0.098, 0.165, 3), (0, 0.38, -0.085, 0.07, 0.1, 2.6)], P, nmin=26, nmax=CAR)
    for s in (-1, 1):
        ren = lambda S, T, p, s=s: -0.0045 * sst(0.75, 0.95, np.cos(np.clip((p[..., 2] + 0.44) / 0.028, -2.5 * TAU / TAU * PI * 1.0, 2.5 * PI) * 2 * 0.5 * 2)) * (np.abs(p[..., 2] + 0.44) < 0.1) * sst(0.052, 0.044, np.abs(p[..., 1] - 0.505)) * (np.abs(p[..., 0]) > 0.17)
        c.sem = 13; cuerpo(c, [(s * 0.112, 0.43, -0.83, 0.024, 0.04), (s * 0.126, 0.436, -0.785, 0.058, 0.095, 2.2), (s * 0.138, 0.44, -0.69, 0.084, 0.143, 2.3), (s * 0.143, 0.442, -0.56, 0.094, 0.162, 2.4), (s * 0.142, 0.44, -0.42, 0.09, 0.157, 2.4), (s * 0.134, 0.43, -0.29, 0.07, 0.127, 2.3), (s * 0.122, 0.415, -0.205, 0.042, 0.08, 2.2), (s * 0.112, 0.405, -0.17, 0.02, 0.036)], P, ren, nmin=26, nmax=CAR)
        c.tin = 0; con(c, pon(s * 0.2365, 0.352, -0.52, 0, s * PI / 2), lambda: c.tabla(0.2, 0.0085, 0.006, X, r=0.0025, nx=BL)); c.tin = 1
    zE = lambda v: 0.405 + 0.012 * np.sin(PI * np.clip(v, 0, 1)) + 0.092 * np.clip(v, 0, 1) ** 1.2      # the shield: bent both ways
    an = lambda v: (0.158 + 0.055 * sst(0.0, 0.55, v)) * np.sqrt(np.clip(1 - np.maximum(0, (v - 0.74) / 0.285) ** 2.6, 0.02, 1)); GE_ = lambda p: (lambda q, v: np.stack([q * an(v), 0.235 + 0.672 * v, zE(v) - 0.092 * q * q * (0.55 + 0.45 * v) + p[..., 2]], -1))(np.clip(p[..., 0] / 0.2, -1, 1), (p[..., 1] + 0.336) / 0.672)
    c.sem = 15; c.tabla(0.4, 0.672, 0.007, P, r=0.0028, G=GE_, detras=0.8, canto=1.0, nx={'u': 18, 'f': 12, 'm': 7, 'l': 4}, tapas=False)
    c.tin = 0; ve = [*np.linspace(0.03, 0.72, 7), 0.8, 0.88, 0.94, 0.985]; borde = lambda s: [tuple(GE_(np.array([s * 0.2, v * 0.672 - 0.336, 0.0]))) for v in ve]; c.sem = 16; c.tubo([*borde(-1), tuple(GE_(np.array([0.0, 0.336, 0.0]))), *borde(1)[::-1]], 0.0062, X, rb=0.0072, sub=4, nmax={'u': 10, 'f': 8, 'm': 5, 'l': 4}); c.tin = 1
    c.sem = 17; con(c, pon(0, 0.247, 0.135), lambda: c.tabla(0.36, 0.026, 0.56, P, r=0.009, nx=BL, detras=1)); cuerpo(c, [(0, 0.25, 0.4, 0.05, 0.03), (0, 0.27, 0.3, 0.052, 0.034, 3), (0, 0.272, 0.05, 0.056, 0.036, 3), (0, 0.29, -0.1, 0.075, 0.06, 3), (0, 0.33, -0.18, 0.09, 0.1, 3)], P, nmin=16)
    c.tin = 0      # rubber strips on the floor
    for s in (-1, 1):
        for k in range(3): c.sem = 18; x = s * (0.08 + k * 0.038); c.tubo([(x, 0.262, -0.12), (x, 0.262, 0.12), (x, 0.262, 0.37)], 0.0075, N, rb=0.0055, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, ocul='l' if k == 1 else '', eco='tira', pie=False)
    c.tin = 1; c.sem = 21; fz = lambda u: 0.62      # the front mudguard
    cuerpo(c, [(0, 0.345, 0.862, 0.018, 0.02), (0, 0.362, 0.838, 0.044, 0.05, 2.2), (0, 0.388, 0.775, 0.066, 0.078, 2.3), (0, 0.41, 0.68, 0.0755, 0.09, 2.4), (0, 0.418, 0.58, 0.0765, 0.093, 2.4), (0, 0.411, 0.51, 0.072, 0.087, 2.4), (0, 0.4, 0.474, 0.054, 0.064, 2.3), (0, 0.392, 0.462, 0.022, 0.03)], P, lambda S, T, p: 0.0025 * gau(p[..., 0], 0.006) * (p[..., 1] > 0.4), nmin=26, nmax=CAR, G=lambda q: np.stack([q[..., 0], np.where(q[..., 1] < 0.36, np.maximum(q[..., 1], 0.302 + 0.05 * ((q[..., 2] - 0.61) / 0.25) ** 2 * 0), q[..., 1]), q[..., 2]], -1))
    c.tin = 0; c.sem = 22; c.tubo([(0, 0.4, 0.545), (0, 0.65, 0.508), (0, 0.93, 0.465)], 0.0245, P, nmin=14); c.tubo([(0.074, 0.41, 0.575), (0.079, 0.31, 0.592), (0.079, 0.225, 0.612), (0.074, 0.2, 0.62)], [0.0165, 0.0175, 0.0155, 0.019], X, rb=[0.011, 0.012, 0.011, 0.014], nmin=12); c.tubo([(0.082, 0.25, 0.64), (0.082, 0.35, 0.62)], 0.013, N, D=lambda a, T, p: 0.0028 * np.sin(T * TAU / 0.011), pie=False, ocul='l')
    c.tin = 1; c.sem = 24; cuerpo(c, [(0, 0.958, 0.352, 0.05, 0.022), (0, 0.963, 0.385, 0.078, 0.038, 2.3), (0, 0.967, 0.44, 0.092, 0.054, 2.4), (0, 0.966, 0.5, 0.082, 0.066, 2.2), (0, 0.963, 0.542, 0.0725, 0.0705, 2), (0, 0.962, 0.556, 0.069, 0.0685, 2)], P, nmin=26, G=lambda q: np.stack([q[..., 0], q[..., 1], np.minimum(q[..., 2], 0.5645 + 0.02 * (q[..., 2] - 0.5645))], -1))
    c.tin = 0
    def faro(k): r = np.hypot(k.P[..., 0], k.P[..., 1] - 0.962); e = 0.5 + 0.5 * np.sin(k.P[..., 0] * 900); C = mix(V(58, 64, 66), V(168, 172, 166), np.clip(0.35 * e + 0.6 * gau(r - 0.032, 0.013), 0, 1)); C = mix(C, V(226, 206, 150), gau(r, 0.009)); return mix(C, V(40, 43, 44), 0.85 * sst(0.044, 0.058, r)), 0.07 + 0 * r, 0 * r + 0.55, 0.0003 * e * (r < 0.056)
    con(c, pon(0, 0.962, 0.548, PI / 2), lambda: (c.rev([(0.0625, 0.02), (0.05, 0.0275), (0.03, 0.0325), (0, 0.0345)], faro, nmin=30, k=2, pie=False), c.rev([(0.0705, 0.0), (0.0735, 0.007), (0.0725, 0.0165), (0.0685, 0.0225), (0.0635, 0.0225), (0.0615, 0.0185)], X, nmin=32, pie=False)))
    def reloj_(k): x, y = k.P[..., 0], k.P[..., 2] - 0.425; r, a = np.hypot(x, y), np.arctan2(x, y); ma = (np.abs(np.mod(a * 16 / TAU + 0.5, 1) - 0.5) < 0.09) * (r > 0.0165) * (r < 0.0205) * (np.abs(a) > 0.6); ag = (np.abs(x * math.cos(2.2) - y * math.sin(2.2)) < 0.0008) * (x * math.sin(2.2) + y * math.cos(2.2) > -0.004) * (r < 0.017); C = mix(V(236, 228, 204) + 0 * k.L, V(30, 28, 28), np.clip(ma + 0.0, 0, 1)); return mix(C, V(176, 40, 32), ag), 0.25 + 0 * r, 0 * r, 0 * r
    con(c, pon(0, 1.0125, 0.425), lambda: (c.disco(0.0225, reloj_, G=lambda p: p + V(0, 0.0082, 0), k=3.5, pie=False), c.rev([(0.0255, -0.006), (0.0275, 0.002), (0.0265, 0.0085), (0.0235, 0.0098), (0.0215, 0.008)], X, nmin=22, pie=False)))
    for s in (-1, 1):
        c.tin = 1; c.sem = 26; c.tubo([(s * 0.06, 0.965, 0.438), (s * 0.15, 0.973, 0.425), (s * 0.235, 0.98, 0.408)], [0.034, 0.0235, 0.0205], P, nmin=14); c.tin = 0
        c.sem = 27; c.tubo([(s * 0.232, 0.9797, 0.4086), (s * 0.28, 0.984, 0.3985), (s * 0.345, 0.989, 0.3845)], [0.0188, 0.0178, 0.0192], N, D=lambda a, T, p: 0.0011 * np.sin(T * TAU / 0.0075) * (T > 0.02) * (T < 0.1), nmin=12, pie=False); con(c, pon(s * 0.231, 0.9796, 0.409, 0, 0, -s * PI / 2) @ giro('x', 0.2), lambda: c.rev([(0.017, -0.004), (0.0245, -0.003), (0.0252, 0.001), (0.0245, 0.004), (0.017, 0.005)], N, nmin=16, pie=False))
        c.tubo([(s * 0.195, 0.968, 0.445), (s * 0.24, 0.968, 0.459), (s * 0.3, 0.969, 0.454), (s * 0.352, 0.973, 0.441)], [0.0045, 0.0062, 0.0058, 0.0068], X, rb=[0.0045, 0.0032, 0.003, 0.0062], nmax={'u': 10, 'f': 8, 'm': 5, 'l': 4})
        c.tubo([(s * 0.17, 0.985, 0.425), (s * 0.182, 1.05, 0.428), (s * 0.215, 1.12, 0.425), (s * 0.262, 1.158, 0.417)], 0.0044, X, nmax={'u': 9, 'f': 7, 'm': 4, 'l': 3})
        def esp(k): return mix(V(176, 190, 204) + 0 * k.L, V(92, 100, 108), 0.4 * sst(-0.3, 0.6, fbm(k.L, 14, 3))), 0.06 + 0 * k.ao, 1 + 0 * k.ao, 0 * k.ao
        con(c, pon(s * 0.278, 1.19, 0.408, -PI / 2 + 0.05, 0, s * 0.1), lambda: (c.rev([(0, -0.021), (0.02, -0.0195), (0.039, -0.013), (0.0495, -0.004), (0.0515, 0.0015), (0.0495, 0.004), (0.0468, 0.003)], X, nmin=28, pie=False), c.disco(0.0475, esp, G=lambda p: p + V(0, 0.0026, 0), k=0.6, pie=False)))
        c.tubo([(s * 0.1, 0.945, 0.455), (s * 0.115, 0.9, 0.475), (s * 0.075, 0.82, 0.5), (s * 0.02, 0.74, 0.515)], 0.0042, N, nmax={'u': 7, 'f': 6, 'm': 3, 'l': 3}, ocul='l')
    K = cuero((112, 66, 40), None, 260, None, 0.25); c.sem = 31      # the saddle, stitched, with its strap
    cost = lambda S, T, p: 0.0028 * gau(p[..., 1] - 0.7255 - 0.012 * sst(-0.5, -0.8, p[..., 2]), 0.0045) - 0.0022 * (p[..., 1] > 0.735) * (gau(np.mod(p[..., 2] / 0.052, 1) - 0.5, 0.045) * (np.abs(p[..., 0]) < 0.098) + gau(np.abs(p[..., 0]) - 0.1, 0.0028))
    cuerpo(c, [(0, 0.728, -0.835, 0.075, 0.025, 2.4), (0, 0.735, -0.795, 0.118, 0.042, 2.7), (0, 0.738, -0.7, 0.14, 0.05, 2.9), (0, 0.732, -0.56, 0.143, 0.05, 3), (0, 0.726, -0.42, 0.138, 0.049, 3), (0, 0.727, -0.28, 0.118, 0.046, 2.8), (0, 0.724, -0.17, 0.088, 0.038, 2.5), (0, 0.717, -0.125, 0.05, 0.022, 2.2)], K, cost, nmin=26, nmax=CAR, k=1.2)
    c.sem = 32; c.tubo([(-0.144, 0.715, -0.5), (-0.139, 0.765, -0.5), (-0.09, 0.7875, -0.5), (0, 0.789, -0.5), (0.09, 0.7875, -0.5), (0.139, 0.765, -0.5), (0.144, 0.715, -0.5)], 0.003, cuero((58, 38, 28)), rb=0.0125, nmin=8); con(c, pon(0, 0.69, -0.47), lambda: c.tabla(0.19, 0.02, 0.6, NEG, r=0.004, nx=BL))
    # the rack, and the tail lamp, plate, exhaust, stand, starter
    c.sem = 34; c.tubo([(-0.105, 0.775, -0.67), (-0.14, 0.782, -0.76), (-0.145, 0.783, -0.92), (-0.12, 0.783, -0.985), (0, 0.783, -1.0), (0.12, 0.783, -0.985), (0.145, 0.783, -0.92), (0.14, 0.782, -0.76), (0.105, 0.775, -0.67)], 0.0075, X, nmax={'u': 10, 'f': 8, 'm': 5, 'l': 4}); [c.tubo([(x, 0.7815, -0.735), (x, 0.7815, -0.86), (x, 0.7815, -0.995)], 0.0055, X, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, ocul='l', eco='var') for x in (-0.075, 0, 0.075)]
    for s in (-1, 1): c.tubo([(s * 0.12, 0.78, -0.8), (s * 0.115, 0.68, -0.785), (s * 0.108, 0.6, -0.765)], 0.0075, X, nmax={'u': 9, 'f': 7, 'm': 4, 'l': 3}); c.tubo([(s * 0.12, 0.78, -0.96), (s * 0.1, 0.65, -0.88), (s * 0.075, 0.57, -0.845)], 0.0065, X, nmax={'u': 9, 'f': 7, 'm': 4, 'l': 3})
    rojo = lambda k: (mix(V(168, 22, 20) + 0 * k.L, V(226, 70, 52), 0.5 + 0.5 * np.sin(k.P[..., 1] * 1400)), 0.16 + 0 * k.ao, 0 * k.ao, 0.0004 * np.sin(k.P[..., 1] * 1400)); c.sem = 36; cuerpo(c, [(0, 0.565, -0.872, 0.052, 0.03, 3), (0, 0.565, -0.893, 0.05, 0.028, 3), (0, 0.565, -0.905, 0.038, 0.02, 2.6)], rojo, nmin=18); con(c, pon(0, 0.565, -0.87), lambda: c.tabla(0.118, 0.074, 0.02, X, r=0.008, nx=BL)); con(c, pon(0, 0.4, -0.918, 0.12), lambda: c.tabla(0.19, 0.14, 0.006, NEG, r=0.002, nx=BL)); [con(c, pon(s * 0.05, 0.5, -0.878, 0.1), lambda: c.tabla(0.012, 0.06, 0.004, X, r=0.001, nx=BL, ocul='ml')) for s in (-1, 1)]
    fe = hierro(0.3, 0.3, (104, 102, 100)); c.sem = 38; c.tubo([(0.07, 0.24, -0.2), (0.11, 0.17, -0.27), (0.135, 0.155, -0.37), (0.142, 0.16, -0.44), (0.143, 0.165, -0.47), (0.144, 0.175, -0.6), (0.144, 0.187, -0.74), (0.144, 0.19, -0.77), (0.144, 0.193, -0.83)], [0.0155, 0.0155, 0.0165, 0.021, 0.0345, 0.037, 0.036, 0.018, 0.0125], fe, nmin=18, pie=False)
    for s in (-1, 1): c.tubo([(s * 0.085, 0.235, -0.16), (s * 0.12, 0.13, -0.2), (s * 0.165, 0.02, -0.262), (s * 0.185, 0.0095, -0.29)], 0.0098, fe, nmax={'u': 10, 'f': 8, 'm': 5, 'l': 3})
    c.tubo([(-0.12, 0.13, -0.2), (0, 0.13, -0.2), (0.12, 0.13, -0.2)], 0.008, fe, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, ocul='l'); c.sem = 40; con(c, pon(0.075, 0.2, -0.55, 0, 0, -PI / 2), lambda: c.rev([(0.075, 0), (0.078, 0.01), (0.07, 0.03), (0.05, 0.04), (0.03, 0.043), (0.02, 0.05), (0, 0.052)], fe, nmin=26, pie=False)); cuerpo(c, [(0.055, 0.21, -0.62, 0.03, 0.055), (0.055, 0.22, -0.5, 0.045, 0.075, 2.6), (0.05, 0.235, -0.35, 0.05, 0.08, 2.8), (0.03, 0.24, -0.2, 0.04, 0.06, 2.4)], fe, nmin=16, pie=False)
    c.tubo([(0.115, 0.27, -0.36), (0.16, 0.275, -0.36), (0.185, 0.29, -0.345), (0.19, 0.36, -0.26), (0.19, 0.4, -0.215), (0.225, 0.405, -0.21)], [0.008, 0.008, 0.007, 0.0065, 0.008, 0.0095], X, nmax={'u': 10, 'f': 8, 'm': 5, 'l': 3}); return c


def cofre():
    """The delivery box on the scooter: a shell of black fibre with its lid, two latches, a red band; the signs are the game's. Its middle at the origin, 0.44 x 0.37 x 0.38."""
    c = Cosa('cofre', 560, 1.0, suelo=False)
    def N(k): a, b, f = fbm(k.L, 9, 4), fbm(k.L, 70, 4), fbm(k.L, 520, 3); q = np.clip(0.8 * canto(k, 30, 160) * (0.5 + b) + 0.25 * sst(0.1, 0.8, a), 0, 0.8); ray = sst(0.42, 0.5, fbm(P3(k.L[..., 0] * 6 + k.L[..., 2] * 90, k.L[..., 1] * 150, k.L[..., 2] * 6), 1, 2)); C = mix(V(34, 33, 36) * (0.95 + 0.14 * f)[..., None], V(112, 108, 104), 0.45 * q + 0.14 * ray); return mix(C, V(110, 94, 76), 0.4 * sst(0.0, 0.8, a) * sst(0.0, -0.15, k.P[..., 1])), np.clip(0.46 + 0.12 * f + 0.25 * q, 0, 1), 0 * a, 0.00016 * f - 0.00008 * ray
    BX = None; R = esmalte((178, 38, 32), 0.4, 0.3); X = cromo(0.3); cof = lambda w: (lambda p: p); c.sem = 3; con(c, pon(0, -0.052, 0), lambda: c.tabla(0.44, 0.266, 0.38, N, r=0.018, nx=BX, detras=1, testa=1)); c.sem = 5; con(c, pon(0, 0.132, 0), lambda: c.tabla(0.452, 0.106, 0.392, N, r=0.022, nx=BX, detras=1, D=lambda p, f: 0.003 * (np.abs(p[..., 0]) < 0.17) * (np.abs(p[..., 2]) < 0.14) * (f == 1)))
    for w, l, T in ((0.444, 0.035, pon(0, 0.0655, 0.1925)), (0.444, 0.035, pon(0, 0.0655, -0.1925, 0, PI)), (0.384, 0.035, pon(0.2225, 0.0655, 0, 0, PI / 2)), (0.384, 0.035, pon(-0.2225, 0.0655, 0, 0, -PI / 2))): c.sem = 7 + w; con(c, T, lambda: c.tabla(w, l, 0.007, R, r=0.002, nx=BL, detras=0.1))
    for x in (-0.12, 0.12): con(c, pon(x, 0.072, -0.198, 0, PI), lambda: (c.tabla(0.034, 0.06, 0.006, X, r=0.002, nx=BL, eco='pestillo'), con(c, pon(0, -0.006, 0.006), lambda: c.tabla(0.022, 0.036, 0.008, X, r=0.003, nx=BL, eco='pestillo2'))))
    con(c, pon(0, -0.186, 0), lambda: c.tabla(0.36, 0.012, 0.3, N, r=0.003, nx=BL, k=0.4)); return c


# ───────── the bell ─────────
CAMP = [(0.418, -1.0), (0.44, -1.034), (0.472, -1.046), (0.493, -1.04), (0.5, -1.02), (0.4965, -0.995), (0.482, -0.955), (0.452, -0.89), (0.412, -0.8), (0.372, -0.69), (0.338, -0.57), (0.314, -0.45), (0.3, -0.35), (0.29, -0.28), (0.277, -0.24), (0.247, -0.207), (0.2, -0.184), (0.15, -0.172), (0.1, -0.165), (0, -0.16)]
def campana():
    """A bell of 1748 and its headstock of oak, the pivot at the origin: 1 m wide at the mouth. A band of letters at its shoulder, a cross of stars on its waist, mouldings, loops, a clapper."""
    c = Cosa('campana', 470, 1.1, suelo=False, lejos=1.8); l1, l3 = letras('+ AVE MARIA . ME HICIERON EN TRIANA EN 1748', 0.041, 1.0, 2200), letras('CLARA', 0.045, 0.95, 2200)
    est = lambda x, y: sst(1.0, 0.72, np.hypot(x, y) / (0.0145 * (0.72 + 0.28 * np.cos(5 * np.arctan2(x, y)))))
    cruz = [(0, k * 0.032) for k in range(-4, 4)] + [(s * k * 0.032, 0.032) for s in (-1, 1) for k in (1, 2)]
    def D(a, l, r, y, P):
        q = np.mod(a, TAU) - PI; s = q * r; h = sum(w * np.sqrt(np.maximum(0, 1 - ((y - yy) / g) ** 2)) for yy, g, w in ((-0.303, 0.007, 0.006), (-0.32, 0.0035, 0.003), (-0.408, 0.0035, 0.003), (-0.424, 0.007, 0.006), (-0.86, 0.009, 0.0075), (-0.878, 0.0045, 0.004), (-0.842, 0.0045, 0.004), (-0.945, 0.006, 0.004)))
        h = h + 0.0042 * l1(s, y + 0.364); al = q * 0.36
        for x0, y0 in cruz: h = h + 0.0045 * est(al - x0, y + 0.64 - y0)
        return h + 0.004 * l3(np.sign(al) * (np.abs(al) - PI * 0.36), y + 0.66) + 0.0006 * np.sin(y * 260 + 0.5 * np.sin(3 * a)) * 0.5
    c.sem = 3; c.rev(CAMP[1:], bronce, D, nmin=64, nmax={'u': 96, 'f': 64, 'm': 28, 'l': 18}); c.rev([(0, -0.2), (0.17, -0.214), (0.226, -0.238), (0.25, -0.29), (0.265, -0.4), (0.292, -0.56), (0.326, -0.71), (0.368, -0.86), (0.403, -0.955), (0.418, -1.0), (0.44, -1.034)], bronce, nmin=48, k=0.35, nmax={'u': 72, 'f': 48, 'm': 24, 'l': 16})
    for i in range(6): a = i * TAU / 6 + 0.26; x, z = math.sin(a), math.cos(a); c.sem = 5; c.tubo([(x * 0.13, -0.175, z * 0.13), (x * 0.14, -0.13, z * 0.14), (x * 0.115, -0.085, z * 0.115), (x * 0.06, -0.068, z * 0.06), (x * 0.03, -0.085, z * 0.03), (x * 0.02, -0.165, z * 0.02)], [0.024, 0.021, 0.02, 0.02, 0.021, 0.024], bronce, nmin=12, eco='asa', ocul='l')
    Rb = madera(*ROBLE, vieja=0.75, nudos=2, anillos=120)      # the headstock
    c.sem = 7; con(c, pon(0, 0.0, 0), lambda: c.tabla(1.38, 0.115, 0.17, Rb, r=0.008, nx=BL, detras=1)); est_ = lambda w0, w1, h: (lambda p: np.stack([p[..., 0] * (1 + (w1 / w0 - 1) * (p[..., 1] / h + 0.5)), p[..., 1], p[..., 2]], -1))
    c.sem = 8; con(c, pon(0, 0.152, 0), lambda: c.tabla(0.8, 0.186, 0.165, Rb, r=0.008, G=est_(0.8, 0.64, 0.186), nx=BL, detras=1)); c.sem = 9; con(c, pon(0, 0.315, 0), lambda: c.tabla(0.62, 0.136, 0.158, Rb, r=0.012, G=lambda p: np.stack([p[..., 0] * (1 - 0.22 * (p[..., 1] / 0.136 + 0.5)), p[..., 1] - 0.02 * (p[..., 0] / 0.31) ** 2 * (p[..., 1] > 0), p[..., 2]], -1), nx={'u': 6, 'f': 5, 'm': 2, 'l': 1}, detras=1))
    fe = hierro(0.45, 1.0)
    for x in (-0.13, 0.13): c.sem = 11 + x; c.tubo([(x, -0.17, 0.05), (x, -0.13, 0.082), (x, -0.06, 0.09), (x, 0.1, 0.09), (x, 0.36, 0.085), (x, 0.386, 0.075), (x, 0.394, 0.05), (x, 0.394, -0.05), (x, 0.386, -0.075), (x, 0.36, -0.085), (x, 0.1, -0.09), (x, -0.06, -0.09), (x, -0.13, -0.082), (x, -0.17, -0.05)], 0.0055, fe, rb=0.025, sub=4, nmin=8, eco='fleje', D=lambda a, T, p: 0.004 * sum(sst(0.0105, 0.008, np.hypot(p[..., 1] - yy, p[..., 0] - np.sign(p[..., 0]) * 0.13)) for yy in (-0.03, 0.15, 0.31)))
    for s in (-1, 1):
        c.sem = 13; con(c, pon(s * 0.66, 0, 0), lambda: c.tabla(0.07, 0.127, 0.182, fe, r=0.004, nx=BL, detras=1)); con(c, pon(s * 0.68, 0, 0, 0, 0, -s * PI / 2), lambda: c.rev([(0.046, 0.008), (0.046, 0.016), (0.03, 0.02), (0.0285, 0.06), (0.0285, 0.088), (0.025, 0.092), (0, 0.092)], fe, nmin=20))
    c.sem = 15; c.rev([(0, -1.135), (0.018, -1.13), (0.028, -1.11), (0.032, -1.075), (0.058, -1.045), (0.074, -1.0), (0.071, -0.955), (0.048, -0.91), (0.028, -0.86), (0.021, -0.75), (0.018, -0.5), (0.017, -0.26), (0.017, -0.2)], hierro(0.4, 1.4, pulido=0.7), nmin=20, k=0.8); return c


def castillete():
    """The frame the bell hangs in: two posts of rough oak on their sills, braces pegged to them, caps of iron. 1.95 high, the pivot at 1.85."""
    c = Cosa('castillete', 330, 1.2); M = madera(*ROBLE, vieja=0.8, nudos=3, anillos=110); fe = hierro(0.5, 1.0)
    for s in (-1, 1):
        x = s * 0.75; h = lambda p: p; ax = lambda p, f: 0.0016 * fbm(np.asarray(p) * V(3, 14, 14) + s, 1, 3) * (f < 4); c.sem = 3 + s; con(c, pon(x, 1.0, 0, 0, s * PI / 2, PI / 2), lambda: c.tabla(1.9, 0.15, 0.135, M, r=0.009, nx={'u': 6, 'f': 4, 'm': 1, 'l': 1}, detras=1, D=ax, eco='poste')); c.sem = 5 + s; con(c, pon(x, 0.06, 0, 0, s * PI / 2), lambda: c.tabla(1.04, 0.12, 0.165, M, r=0.009, nx=BL, detras=1, D=ax, eco='solera'))
        for q in (-1, 1): c.sem = 7 + q; L = math.hypot(0.4, 0.92); con(c, pon(x, 0.56, q * 0.225, 0, s * PI / 2) @ giro('z', PI / 2 - (q * s) * math.atan2(0.4, 0.92)), lambda: c.tabla(L + 0.06, 0.082, 0.08, M, r=0.007, nx=BL, detras=1, D=ax, eco='riostra')); [con(c, pon(x + s * 0.041, yy, q * zz, 0, s * PI / 2), lambda: c.disco(0.011, M, G=lambda p: np.stack([p[..., 0], -p[..., 2], 0.006 + 0 * p[..., 0]], -1), ocul='ml', eco='clavija')) for yy, zz in ((0.21, 0.36), (0.9, 0.085))]
        c.sem = 9; con(c, pon(x, 1.905, 0), lambda: c.tabla(0.152, 0.1, 0.166, fe, r=0.004, nx=BL, detras=1)); con(c, pon(x, 1.85, 0), lambda: (c.tabla(0.165, 0.05, 0.19, fe, r=0.006, nx=BL, detras=1), [con(c, pon(ss * 0.0, 0.0, 0.095 * ss, ss * PI / 2), lambda: c.rev([(0.016, 0), (0.016, 0.008), (0.011, 0.014), (0, 0.0155)], fe, nmax={'u': 10, 'f': 8, 'm': 6, 'l': 4}, ocul='l')) for ss in (-1, 1)]))
        c.sem = 11; con(c, pon(x, 0.125, 0), lambda: c.tabla(0.148, 0.03, 0.17, fe, r=0.004, nx=BL, detras=1))
    return c


# ───────── what is let into the ground ─────────
def tapa():
    """The manhole of the city: its knot between NO and DO, lozenges against slipping, a ring of iron round it. 0.42 of radius, its face at 0.014."""
    c = Cosa('tapa', 1150, 1.0, suelo=False); N = 2600; im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); q = N / 2; k = N / 0.84; ring = lambda r, w: d.ellipse((q - r * k - w * k / 2, q - r * k - w * k / 2, q + r * k + w * k / 2, q + r * k + w * k / 2), outline=255, width=int(w * k))
    for r, w in ((0.4065, 0.016), (0.374, 0.006), (0.247, 0.0075)): ring(r, w)
    for j, (n, r) in enumerate(((44, 0.3505), (40, 0.311), (36, 0.273))):
        for i in range(n): a = (i + j * 0.5) / n * TAU; x, y = q + r * k * math.cos(a), q + r * k * math.sin(a); u = 0.0128 * k; d.polygon([(x + u * math.cos(a + b), y + u * math.sin(a + b)) for b in (0, PI / 2, PI, 1.5 * PI)], fill=255)
    def texto(t, alto, arco=None, x0=0.0, y0=0.0, gr=0.95):
        u = alto / 5
        for i, ch in enumerate(t):
            for tr in TRAZOS.get(ch, ()):
                pts = []
                for px, py in tr:
                    ex = (i - (len(t) - 1) / 2) * 4 * u * 1.12 + (px - 1.5) * u; ey = (py - 2.5) * u
                    if arco: r = abs(arco) + (ey if arco > 0 else -ey); a = ex / abs(arco); pts.append((q + k * r * math.sin(a), q - k * r * math.cos(a)) if arco > 0 else (q + k * r * math.sin(a), q + k * r * math.cos(a)))
                    else: pts.append((q + k * (x0 + ex), q - k * (y0 + ey)))
                g = gr * u * k; d.line(pts, fill=255, width=int(g)); [d.ellipse((a - g / 2, b - g / 2, a + g / 2, b + g / 2), fill=255) for a, b in pts]
    texto('NO', 0.085, None, -0.147, 0, 1.0); texto('DO', 0.085, None, 0.147, 0, 1.0); texto('SEVILLA', 0.03, 0.198); texto('DE ABAJO', 0.03, -0.198)
    for j in range(-2, 3): t = np.linspace(0, TAU, 120); m = 1 + j * 0.17; p = [(q + k * 0.032 * m * math.sin(2 * u), q - k * 0.1 * (1 + j * 0.045) * math.cos(u)) for u in t]; d.line(p + p[:2], fill=255, width=int(0.0052 * k), joint='curve')
    for s in (-1, 1): d.line([(q - 0.03 * k, q - s * 0.008 * k), (q + 0.03 * k, q + s * 0.008 * k)], fill=255, width=int(0.0075 * k))
    for s in (-1, 1): d.ellipse((q + s * 0.3895 * k - 0.0105 * k, q - 0.024 * k, q + s * 0.3895 * k + 0.0105 * k, q + 0.024 * k), fill=0)
    A = ndi.gaussian_filter(np.asarray(im, float) / 255, 2.6); hueco = lambda p: sum(sst(0.0, -0.004, np.hypot((np.abs(p[..., 0] - s * 0.3895)) / 0.0085, p[..., 2] / 0.022) * 0.0085 - 0.0085 + 0.001) for s in (-1, 1))
    D = lambda p: 0.0036 * ndi.map_coordinates(A, [q + p[..., 2] * k, q + p[..., 0] * k], order=1, mode='nearest') - 0.012 * hueco(p); fe = fundicion(0.85); c.sem = 3; c.disco(0.4185, fe, D, G=lambda p: p + V(0, 0.0125, 0), lados={'u': 64, 'f': 48, 'm': 28, 'l': 18}, rr={'u': (), 'f': (), 'm': (), 'l': ()}, pie=False)
    c.sem = 5; c.rev([(0.463, 0.0), (0.459, 0.0085), (0.454, 0.0115), (0.432, 0.0135), (0.4255, 0.0125), (0.4225, 0.004), (0.4185, 0.004)], fundicion(0.6), lambda a, l, r, y, P: -0.0015 * gau(np.mod(a * 8 / TAU, 1) - 0.5, 0.012), nmin=48, nmax={'u': 64, 'f': 48, 'm': 28, 'l': 18}, k=0.8, pie=False); return c


def rejilla():
    """A drain, 1 by 0.5, thirteen bars in a frame, cast in one piece."""
    c = Cosa('rejilla', 700, 1.0, suelo=False); fe = fundicion(0.75); nx = {'u': 2, 'f': 1, 'm': 1, 'l': 1}
    for s in (-1, 1): c.sem = 3 + s; con(c, pon(0, 0.009, s * 0.229), lambda: c.tabla(1.0, 0.03, 0.042, fe, r=0.004, nx=nx, eco='marcoL')); con(c, pon(s * 0.479, 0.009, 0, 0, PI / 2), lambda: c.tabla(0.42, 0.029, 0.042, fe, r=0.004, nx=nx, tapas=False, eco='marcoC'))
    n = 17
    for i in range(1, n): c.sem = 5 + i % 5; x = -0.458 + i * 0.916 / n; con(c, pon(x, 0.0075, 0, 0, PI / 2), lambda: c.tabla(0.42, 0.026, 0.024, fe, r=0.0055, nx=nx, tapas=False, eco=f'barra{i % 5}'))
    for z in (0.0,): con(c, pon(0, 0.0035, z), lambda: c.tabla(0.92, 0.02, 0.026, fe, r=0.004, nx=nx, tapas=False))
    c.parche(lambda S, T: np.stack([S - 0.47, 0 * S - 0.004, 0.22 - T], -1), 0.94, 0.44, lambda k: (V(12, 11, 11) * (1 + 0.6 * fbm(k.L, 20, 3))[..., None], 1 + 0 * k.ao, 0 * k.ao, 0 * k.ao), k=0.15, ns={q: [0, 0.94] for q in 'ufml'}, nt={q: [0, 0.44] for q in 'ufml'}); return c


# ───────── the grindstone ─────────
def asperon_(claro=(186, 174, 148), oscuro=(140, 126, 104)):
    def m(k): r, a = np.hypot(k.P[..., 1], k.P[..., 2]), np.arctan2(k.P[..., 1], k.P[..., 2]); x = k.P[..., 0]; b, f, g = fbm(k.L, 24, 4), fbm(k.L, 300, 3), fbm(k.L, 5, 4); v = fbm(P3(r * 34, a * 0.8, x * 3), 1, 3); C = mix(V_(claro), V_(oscuro), np.clip(0.42 + 0.5 * g + 0.35 * v, 0, 1)) * (0.95 + 0.12 * f + 0.06 * b)[..., None]; C = mix(C, V(112, 82, 58), 0.5 * np.clip(gau(np.abs(r) - 0.6, 0.07) * (0.5 + 0.8 * fbm(P3(a * 3, x * 40, r * 20), 1, 3)), 0, 1)); C = mix(C, V(222, 212, 190), 0.5 * canto(k, 30, 200)); return mix(C, V(78, 62, 48), 0.6 * hondo(k, 0.8, 0.25)), 0.93 + 0.05 * f, 0 * r, 0.0004 * f + 0.0003 * b
    return m


def muela():
    """The wheel of the grinders: 1.2 m of sandstone on its axle, chiselled on its sides, hollowed on its rim. It turns about X, its middle at the origin."""
    c = Cosa('muela', 430, 1.2, suelo=False); A = asperon_(); fe = hierro(0.35, 1.2); c.sem = 3
    D = lambda a, l, r, y, P: 0.0009 * fbm(P3(a * 26 + r * 40, r * 5, P[..., 0] * 3), 1, 3) * (r < 0.57) * (np.abs(y) > 0.07) + 0.0012 * fbm(P3(P[..., 0] * 9, P[..., 1] * 9, P[..., 2] * 9), 1, 4) - 0.003 * sst(0.0, 0.5, fbm(P3(P[..., 0] * 30, P[..., 1] * 30, P[..., 2] * 30), 1, 3)) * sst(0.55, 0.6, r) + 0.0006 * np.sin(y * 420 + 0.8 * np.sin(a * 2)) * (r > 0.58)
    con(c, pon(0, 0, 0, 0, 0, PI / 2), lambda: c.rev([(0.05, -0.085), (0.3, -0.0865), (0.56, -0.084), (0.585, -0.08), (0.5985, -0.066), (0.5995, -0.05), (0.595, 0), (0.5995, 0.05), (0.5985, 0.066), (0.585, 0.08), (0.56, 0.084), (0.3, 0.0865), (0.05, 0.085)], A, D, nmin=64, nmax={'u': 90, 'f': 64, 'm': 32, 'l': 20}))
    for s in (-1, 1):
        c.sem = 5; con(c, pon(s * 0.084, 0, 0, 0, 0, -s * PI / 2), lambda: (c.rev([(0.15, 0), (0.15, 0.008), (0.144, 0.0125), (0.09, 0.0145), (0.06, 0.0165), (0.05, 0.027), (0.044, 0.034), (0.022, 0.035)], fe, nmin=30, eco='plato'), [con(c, pon(0.116 * math.sin(a), 0.0135, 0.116 * math.cos(a), 0, a), lambda: c.rev([(0.0165, 0), (0.0165, 0.002), (0.0125, 0.0025), (0.0122, 0.0105), (0.0095, 0.0125), (0, 0.013)], fe, nmax={'u': 6, 'f': 6, 'm': 6, 'l': 4}, ocul='l', eco='tuercam')) for a in np.arange(6) * TAU / 6]))
    c.sem = 7; c.tubo([(-0.27, 0, 0), (0.2, 0, 0)], 0.0215, hierro(0.2, 0.3, pulido=0.8), nmin=16); c.tubo([(-0.268, 0.022, 0), (-0.27, -0.03, 0), (-0.27, -0.13, 0)], [0.022, 0.02, 0.018], fe, rb=[0.013, 0.011, 0.012]); con(c, pon(-0.262, -0.13, 0, 0, 0, PI / 2), lambda: c.rev([(0.0085, 0), (0.0145, 0.012), (0.0175, 0.045), (0.0165, 0.085), (0.012, 0.1), (0.006, 0.104), (0, 0.1045)], madera(*NOGAL, vieja=0.4, nudos=0, barniz=0.4), nmin=14, veta=1)); return c


def bancada():
    """What holds the grindstone: two trestles of squared oak, iron bearings, a guard over the wheel, a rest for the blade, a treadle. The axle at 0.95."""
    c = Cosa('bancada', 400, 1.2); M, fe = madera(*ROBLE, vieja=0.65, nudos=2, anillos=120), hierro(0.42, 1.0); y = 0.95; X = 0.165
    for s in (-1, 1):
        for q in (-1, 1): L = math.hypot(0.4, y); c.sem = 3 + s + 2 * q; con(c, pon(s * (X + 0.012), y / 2, q * 0.215, 0, s * PI / 2) @ giro('z', PI / 2 - (q * s) * math.atan2(0.4, y)), lambda: c.tabla(L + 0.03, 0.078, 0.05, M, r=0.006, nx=BL, detras=1, eco=f'pata{q * s}'))
        c.sem = 9 + s; con(c, pon(s * (X + 0.02), 0.2, 0, 0, s * PI / 2), lambda: c.tabla(0.8, 0.066, 0.038, M, r=0.005, nx=BL, detras=1, eco='atado')); con(c, pon(s * (X + 0.012), y - 0.005, 0, 0, s * PI / 2), lambda: (c.tabla(0.13, 0.12, 0.062, fe, r=0.008, nx=BL, detras=1, eco='coj'), con(c, pon(0, 0.005, 0.03, PI / 2), lambda: c.rev([(0.038, 0), (0.038, 0.01), (0.034, 0.014), (0.023, 0.015)], fe, nmin=18, eco='casq')), [con(c, pon(u * 0.045, 0.04, 0.031, PI / 2), lambda: c.rev([(0.011, 0), (0.011, 0.007), (0.007, 0.01), (0, 0.0105)], fe, nmax={'u': 6, 'f': 6, 'm': 5, 'l': 4}, ocul='l', eco='perno')) for u in (-1, 1)]))
    for q in (-1, 1): c.sem = 12 + q; con(c, pon(0, 0.075, q * 0.405), lambda: c.tabla(0.42, 0.06, 0.05, M, r=0.005, nx=BL, detras=1, eco='trave'))
    def G(p): t = p[..., 0] / 0.665; r = 0.665 + p[..., 2]; return np.stack([-p[..., 1], y + np.cos(t) * r, -np.sin(t) * r], -1)
    c.sem = 15; c.tabla(1.33, 0.24, 0.004, hierro(0.5, 0.8), r=0.0016, G=lambda p: G(p), nx={'u': 22, 'f': 16, 'm': 9, 'l': 5}, detras=1, tapas=True)
    for s in (-1, 1):
        for t in (-0.8, 0.8): c.sem = 17; c.tubo([(s * X, y, 0), (s * 0.13, y + math.cos(t) * 0.35, -math.sin(t) * 0.35), (s * 0.112, y + math.cos(t) * 0.668, -math.sin(t) * 0.668)], 0.0085, fe, rb=0.0055, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, eco='tirante')
        c.tubo([(s * X, y - 0.01, 0.04), (s * X, y - 0.012, 0.4), (s * (X - 0.03), y - 0.012, 0.74)], 0.012, fe, rb=0.0085, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, eco='brazo')
    c.sem = 20; con(c, pon(0, y + 0.02, 0.7), lambda: c.tabla(0.32, 0.048, 0.15, M, r=0.007, nx=BL, detras=1, D=lambda p, f: -0.004 * sst(0.12, 0.0, np.abs(p[..., 0])) * (f == 1)))
    c.sem = 22; con(c, pon(-X - 0.15, 0.105, 0.27, 0.16, PI / 2), lambda: c.tabla(0.46, 0.028, 0.2, M, r=0.005, nx=BL, detras=1, D=lambda p, f: -0.003 * gau(p[..., 0] + 0.12, 0.09) * (f == 1))); c.tubo([(-X - 0.16, 0.12, 0.18), (-0.33, 0.45, 0.08), (-0.325, y - 0.13, 0.0)], 0.0085, fe, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}); return c


# ───────── the grinder's bicycle ─────────
def bici():
    """The knife grinder's bicycle, front to +Z, up on its stand: the stone before the saddle, driven by a cord from the crank, a box behind."""
    c = Cosa('bici', 640, 1.8, lejos=1.8); R, zr, zf, y = 0.34, -0.52, 0.55, 0.39; P, X, N, fe = esmalte((46, 84, 58), 0.4, 0.45), cromo(0.27), goma(gris=0.5), hierro(0.4, 0.3); mx = lambda a, b, m, l=3: {'u': a, 'f': b, 'm': m, 'l': l}
    for z in (zr, zf):
        c.sem = 3; con(c, pon(0, y, z, 0, 0, PI / 2), lambda: c.rev([(R - 0.018, -0.012), (R - 0.008, -0.0175), (R + 0.008, -0.0165), (R + 0.018, -0.008), (R + 0.0205, 0), (R + 0.018, 0.008), (R + 0.008, 0.0165), (R - 0.008, 0.0175), (R - 0.018, 0.012)], N, lambda a, l, r, yy, Q: -0.0012 * sst(R + 0.01, R + 0.014, r) * (np.abs(np.mod(a * 90 / TAU + np.abs(yy) * 30, 1) - 0.5) < 0.16), nmin=52, nmax={'u': 72, 'f': 52, 'm': 28, 'l': 16}, eco='neum')); con(c, pon(0, y, z, 0, 0, PI / 2), lambda: c.rev([(R - 0.034, -0.004), (R - 0.03, -0.012), (R - 0.015, -0.0145), (R - 0.0135, 0), (R - 0.015, 0.0145), (R - 0.03, 0.012), (R - 0.034, 0.004), (R - 0.034, -0.004)], X, nmin=52, nmax={'u': 72, 'f': 52, 'm': 28, 'l': 16}, k=0.8, eco='llantab'))
        con(c, pon(0, y, z, 0, 0, PI / 2), lambda: c.rev([(0, -0.052), (0.006, -0.052), (0.0085, -0.044), (0.0085, -0.034), (0.021, -0.031), (0.021, -0.028), (0.012, -0.025), (0.0105, 0), (0.012, 0.025), (0.021, 0.028), (0.021, 0.031), (0.0085, 0.034), (0.0085, 0.044), (0.006, 0.052), (0, 0.052)], X, nmin=14, eco='buje'))
        for i in range(28): a = i / 28 * TAU + (0.13 if (i // 2) % 2 else -0.13) * 0; e = (i % 2) * 2 - 1; b = a + (0.55 if (i // 2) % 2 else -0.55); c.sem = 5; c.tubo([(e * 0.029, y + 0.019 * math.cos(b), z + 0.019 * math.sin(b)), (0, y + (R - 0.031) * math.cos(a), z + (R - 0.031) * math.sin(a))], 0.00125, X, nmax=mx(4, 3, 3), eco='radio', ocul='l' if i % 2 else '', k=0.5)
        t = np.linspace(-1.55, 1.15, 13) - (0.1 if z < 0 else -0.1); Rg = R + 0.043; G = lambda p, z=z, t0=t[0], t1=t[-1]: (lambda a, q: np.stack([p[..., 1], y + np.cos(a) * (Rg + p[..., 2] - 9 * p[..., 1] ** 2), z + np.sin(a) * (Rg + p[..., 2] - 9 * p[..., 1] ** 2)], -1))(-(t0 + (0.5 - p[..., 0] / (Rg * (t1 - t0))) * (t1 - t0)) * -1, 0); c.sem = 6; c.tabla(Rg * (t[-1] - t[0]), 0.058, 0.0022, P, r=0.0009, G=G, nx={'u': 22, 'f': 16, 'm': 9, 'l': 5}, detras=0.6, tapas=False, eco='guard')
    bb, st, ht, hb = (0, y - 0.05, -0.05), (0, y + 0.42, -0.2), (0, y + 0.48, 0.36), (0, y + 0.36, 0.4); T = lambda p, q, r=0.0145, m=P, **k: c.tubo([p, tuple((np.array(p) + np.array(q)) / 2), q], r, m, **{**dict(nmax=mx(14, 10, 6, 4)), **k}); c.sem = 8
    T(bb, st); T(st, ht); T(bb, hb, 0.0165); T((0, y + 0.34, 0.407), (0, y + 0.5, 0.353), 0.0195); T(st, (0, y + 0.53, -0.236), 0.0125, X)
    con(c, pon(*bb, 0, 0, PI / 2), lambda: c.rev([(0, -0.04), (0.018, -0.04), (0.0225, -0.034), (0.0225, 0.034), (0.018, 0.04), (0, 0.04)], P, nmin=16))
    for s in (-1, 1): c.sem = 9; T((s * 0.036, y, zr), (s * 0.02, y - 0.045, -0.09), 0.0085); T((s * 0.036, y, zr), (s * 0.018, y + 0.41, -0.205), 0.0075); c.tubo([(s * 0.034, y, zf), (s * 0.032, y + 0.12, zf - 0.045), (s * 0.03, y + 0.24, 0.445), (s * 0.026, y + 0.345, 0.408)], [0.008, 0.0095, 0.0115, 0.0125], P, nmax=mx(12, 9, 5, 3)); c.tubo([(s * 0.045, y - 0.005, zr), (s * 0.12, 0.2, zr - 0.05), (s * 0.2, 0.012, zr - 0.1)], 0.0115, fe, nmax=mx(10, 8, 5, 3))
    c.tubo([(-0.2, 0.012, zr - 0.1), (0, 0.012, zr - 0.1), (0.2, 0.012, zr - 0.1)], 0.0115, fe, nmax=mx(10, 8, 5, 3)); K = cuero((98, 60, 38), None, 300, None, 0.35); c.sem = 12
    cuerpo(c, [(0, y + 0.562, -0.372, 0.062, 0.017, 2.3), (0, y + 0.572, -0.335, 0.088, 0.024, 2.5), (0, y + 0.571, -0.275, 0.09, 0.023, 2.5), (0, y + 0.565, -0.215, 0.058, 0.02, 2.4), (0, y + 0.563, -0.15, 0.03, 0.018, 2.3), (0, y + 0.56, -0.095, 0.022, 0.015, 2.2)], K, lambda S, T_, p: -0.0014 * gau(np.abs(p[..., 0]) - 0.055, 0.0018) * (p[..., 2] < -0.27), nmin=20)
    for s in (-1, 1): c.rev; con(c, pon(s * 0.05, y + 0.515, -0.32), lambda: c.rev([(0.0135, 0), (0.0145, 0.004), (0.0145, 0.03), (0.0135, 0.034)], X, lambda a, l, r, yy, Q: 0.0032 * np.sin((yy / 0.0085 + a / TAU) * TAU), nmax=mx(14, 10, 6, 4), ocul='l', eco='muelle'))
    c.tubo([(-0.045, y + 0.53, -0.33), (-0.018, y + 0.535, -0.24), (0, y + 0.54, -0.11), (0.018, y + 0.535, -0.24), (0.045, y + 0.53, -0.33)], 0.0042, X, nmax=mx(7, 5, 3), ocul='l'); c.sem = 14
    c.tubo([(-0.285, y + 0.6, 0.175), (-0.283, y + 0.612, 0.25), (-0.24, y + 0.632, 0.325), (-0.12, y + 0.605, 0.352), (0, y + 0.588, 0.345), (0.12, y + 0.605, 0.352), (0.24, y + 0.632, 0.325), (0.283, y + 0.612, 0.25), (0.285, y + 0.6, 0.175)], 0.011, X, nmax=mx(14, 10, 6, 4)); T((0, y + 0.49, 0.357), (0, y + 0.595, 0.343), 0.011, X)
    for s in (-1, 1): c.tubo([(s * 0.2851, y + 0.602, 0.19), (s * 0.2856, y + 0.5985, 0.14), (s * 0.286, y + 0.595, 0.085)], [0.0148, 0.0155, 0.0158], N, D=lambda a, T_, p: 0.0009 * np.sin(T_ * TAU / 0.0068), nmax=mx(14, 10, 6, 4), eco='puno'); c.tubo([(s * 0.262, y + 0.606, 0.283), (s * 0.285, y + 0.585, 0.225), (s * 0.288, y + 0.565, 0.13)], [0.0035, 0.0045, 0.0048], X, nmax=mx(7, 5, 3), ocul='l')
    c.tubo([(0.262, y + 0.606, 0.285), (0.2, y + 0.52, 0.42), (0.06, y + 0.42, 0.44), (0.02, y + 0.3, 0.44)], 0.0028, N, nmax=mx(5, 4, 3), ocul='l'); con(c, pon(-0.1, y + 0.622, 0.34), lambda: c.rev([(0.0235, 0), (0.0245, 0.004), (0.0225, 0.014), (0.0145, 0.022), (0.004, 0.0245), (0.0035, 0.0275), (0, 0.028)], X, nmin=18, ocul='l'))
    c.sem = 16; con(c, pon(0.036, bb[1], bb[2], 0, 0, -PI / 2), lambda: c.rev([(0.02, -0.002), (0.026, -0.002), (0.076, -0.002), (0.0835, -0.0015), (0.0885, 0), (0.0835, 0.0015), (0.076, 0.002), (0.026, 0.002), (0.02, 0.002)], X, lambda a, l, r, yy, Q: -0.003 * (np.cos(a * 38) < -0.2) * (r > 0.083) - 0.0016 * (np.cos(a * 5) > 0.35) * (r > 0.035) * (r < 0.068), nmin=38, nmax=mx(46, 38, 18, 10)))
    for s in (-1, 1): c.tubo([(s * 0.044, bb[1], bb[2]), (s * 0.05, bb[1] - s * 0.075, bb[2] + s * 0.045), (s * 0.052, bb[1] - s * 0.146, bb[2] + s * 0.086)], [0.0105, 0.0078, 0.0088], X, rb=[0.0085, 0.0058, 0.0072], nmax=mx(10, 8, 5, 3), eco='biela'); con(c, pon(s * 0.103, bb[1] - s * 0.146, bb[2] + s * 0.086), lambda: ([con(c, pon(0, 0, q * 0.026), lambda: c.tabla(0.082, 0.02, 0.0165, N, r=0.005, nx=BL, eco='pedal')) for q in (-1, 1)], c.tabla(0.09, 0.008, 0.05, X, r=0.002, nx=BL, ocul='l')))
    cd = cuerda((148, 128, 100), 2, 0.012); c.sem = 18; c.tubo([(0.044, bb[1] + 0.079, bb[2] - 0.01), (0.062, y + 0.3, 0.02), (0.084, y + 0.652, 0.0525), (0.0865, y + 0.7, 0.082), (0.0865, y + 0.706, 0.106), (0.0845, y + 0.67, 0.148), (0.062, y + 0.3, 0.09), (0.044, bb[1] + 0.03, bb[2] + 0.078)], 0.0046, cd, D=torcido(2, 0.012, 0.3, 0.0046), nmax=mx(8, 6, 4), pie=False)
    A = asperon_((170, 160, 142), (126, 114, 98)); W = lambda k: A(type('K', (), {**k.__dict__, 'P': (k.P - V(0, y + 0.66, 0.1)) * V(1, 3.7, 3.7)})()); c.sem = 20; con(c, pon(0, y + 0.66, 0.1, 0, 0, PI / 2), lambda: c.rev([(0.012, -0.028), (0.1, -0.0295), (0.15, -0.028), (0.1585, -0.022), (0.16, -0.012), (0.1585, 0), (0.16, 0.012), (0.1585, 0.022), (0.15, 0.028), (0.1, 0.0295), (0.012, 0.028)], W, lambda a, l, r, yy, Q: 0.0004 * np.sin(yy * 900) * (r > 0.15), nmin=44, nmax=mx(60, 44, 24, 14), k=1.1))
    c.sem = 22; T((-0.09, y + 0.66, 0.1), (0.1, y + 0.66, 0.1), 0.0095, fe); con(c, pon(0.085, y + 0.66, 0.1, 0, 0, -PI / 2), lambda: c.rev([(0.01, -0.014), (0.046, -0.013), (0.0525, -0.0125), (0.0535, -0.009), (0.046, -0.003), (0.046, 0.003), (0.0535, 0.009), (0.0525, 0.0125), (0.046, 0.013), (0.01, 0.014)], madera(*ROBLE, vieja=0.4, nudos=0), nmin=26)); con(c, pon(-0.047, y + 0.66, 0.1, 0, 0, PI / 2), lambda: c.rev([(0.032, 0), (0.032, 0.006), (0.014, 0.009), (0.014, 0.018), (0, 0.019)], fe, nmin=16))
    for s in (-1, 1): T((s * 0.05, y + 0.435, 0.03), (s * 0.05, y + 0.66, 0.1), 0.0105, P); c.tubo([(s * 0.05, y + 0.45, 0.034), (0, y + 0.452, 0.036)], 0.009, P, nmax=mx(8, 6, 4), ocul='l'); T((s * 0.05, y + 0.445, 0.23), (s * 0.05, y + 0.655, 0.105), 0.0085, P)
    M = madera(*PINO, vieja=0.5, nudos=2, anillos=130, pintura=((150, 48, 38), 0.55)); bx = lambda l, w, t, *p: con(c, pon(*p), lambda: c.tabla(l, w, t, M, r=0.0028, nx=BL, detras=0.5)); c.sem = 24; z0 = zr - 0.05
    for q in (-1, 1): c.sem += 1; bx(0.264, 0.178, 0.013, 0, y + 0.489, z0 + q * 0.146, 0, 0 if q > 0 else PI); c.sem += 1; bx(0.28, 0.178, 0.013, q * 0.126, y + 0.489, z0, 0, q * PI / 2)
    c.sem += 1; con(c, pon(0, y + 0.584, z0, 0, 0, 0), lambda: c.tabla(0.284, 0.014, 0.324, M, r=0.004, nx=BL, detras=0.5)); con(c, pon(0, y + 0.39, zr - 0.03), lambda: c.tabla(0.2, 0.012, 0.4, fe, r=0.003, nx=BL)); con(c, pon(0, y + 0.55, z0 - 0.155, 0, PI), lambda: (c.tabla(0.036, 0.05, 0.004, laton(), r=0.001, nx=BL), con(c, pon(0, -0.008, 0.002, PI / 2), lambda: c.rev([(0.0085, 0), (0.0085, 0.003), (0.004, 0.0045), (0, 0.0046)], laton(), nmax=mx(12, 8, 6), ocul='l'))))
    for s in (-1, 1): c.tubo([(s * 0.09, y + 0.385, zr - 0.2), (s * 0.06, y + 0.18, zr - 0.08), (s * 0.044, y + 0.01, zr)], 0.0062, fe, nmax=mx(8, 6, 4)); c.tubo([(s * 0.13, y + 0.592, z0 - 0.17), (s * 0.13, y + 0.592, z0 + 0.17)], 0.0018, fe, rb=0.012, nmax=mx(6, 6, 4), ocul='l')
    return c


# ───────── the washing ─────────
sg = lambda s, n: np.sign(s) * np.abs(s) ** (2 / n)
def pliegue(v, a=1.0):
    """How the cloth of a garment leaves its plane, at x, y (y 0 at the line, down)."""
    g = R_(60 + v); f = g.uniform(0, TAU, 5); return lambda x, y: a * (0.026 * np.sin(x * 17 + y * 3.4 + f[0] + 0.7 * np.sin(y * 5 + f[1])) * sst(0.0, -0.5, y) + 0.009 * np.sin(x * 37 - y * 6 + f[2]) * sst(-0.02, -0.3, y) + 0.007 * np.sin(y * 17 + x * 6 + f[3]) * sst(0, -0.2, y) + 0.03 * y * np.sin(x * 3 + f[4]))


def cuelga(v, a=1.0): z = pliegue(v, a); return lambda q: np.stack([q[..., 0], q[..., 1], q[..., 2] + z(q[..., 0], q[..., 1])], -1)


def tira_(v, xs, y0=0.0, a=0.0026):
    """Creases that run from where the pegs pinch the cloth."""
    return lambda p: sum(a * np.sin(np.arctan2(p[..., 0] - x, -(p[..., 1] - y0 - 0.03)) * 15 + v) * np.exp(-np.hypot(p[..., 0] - x, p[..., 1] - y0) / 0.13) for x in xs)


def funda(c, secs, mat, D=None, G=None, p=7, abre=None, nmax=None, nmin=0, **x):
    """Two layers of cloth sewn at their sides, along secs (x, y, z, half width, half thickness), laid out by its true length: a body, a sleeve, a leg. Its end is open and one sees a little of its inside.
    D(front, T, P): relief. abre(q, T) -> how much a side does not close (the inner side of a leg above the fork)."""
    A = spline(np.array(secs, float), 16); tg = norm(np.gradient(A[:, :2], axis=0)); W = np.stack([-tg[:, 1], tg[:, 0]], -1); f = lambda i, d, w, h: np.r_[A[i, :2] + tg[i] * d, A[i, 2], A[i, 3] - w, h]
    B = np.concatenate([[f(0, -0.003, 0.004, 0.0006)], A, [f(-1, 0.0012, 0.0008, A[-1, 4] - 0.0012), f(-1, -0.02, 0.002, A[-1, 4] * 0.75), f(-1, -0.045, 0.004, 0.0004)]]); W = np.concatenate([W[:1], W, W[-1:], W[-1:], W[-1:]]); L = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(B, axis=0), axis=1), 1e-5))]; Wm = float(A[:, 3].max()); it = lambda M, T, j: np.interp(T, L, M[:, j])
    u_ = lambda S: np.mod(S / (4 * Wm), 1); ns = {}
    for q, n in (nmax or {}).items(): t = np.linspace(0, 1, n // 2 + 1); t = 0.6 * t + 0.2 * (1 - np.cos(PI * t)); ns[q] = list(np.r_[t, t[1:] + 1] * 2 * Wm)      # columns: one on each side seam, closer together near them
    def F(S, T):
        u = u_(S); de = u < 0.5; q = np.where(de, 1 - 4 * u, 4 * u - 3); e = np.sqrt(np.maximum(0, 1 - np.abs(q) ** p)); e = np.maximum(e, abre(q, T)) if abre else e; w = it(B, T, 3) * q; P = np.stack([it(B, T, 0) + w * it(W, T, 0), it(B, T, 1) + w * it(W, T, 1), it(B, T, 2) + it(B, T, 4) * np.where(de, e, -e)], -1); return G(P) if G else P
    loc = lambda S, T: np.stack([np.where(u_(S) < 0.5, 1 - 4 * u_(S), 4 * u_(S) - 3) * np.interp(T, L, B[:, 3]), -T, np.where(u_(S) < 0.5, 0.01, -0.01) + 0 * T], -1); return c.parche(F, 4 * Wm, L[-1], mat, (lambda S, T, P: D(u_(S) < 0.5, T, P)) if D else None, wrap=True, ns=ns, loc=loc, **x)


def lona(c, filas, hw, g, mat, D=None, G=None, k1=1.0, k2=1.0, **x):
    """One thickness of cloth, 2 hw wide, along filas (y, z). k1, k2: how much of the sheet each face deserves; a crease goes in on one and out on the other."""
    A = spline(np.array(filas, float), 14); tg = norm(np.gradient(A, axis=0)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; it = lambda M, T, j: np.interp(T, L, M[:, j])
    for sg in (1, -1):
        def F(S, T, sg=sg): q = (1 - S / hw) * sg; e = g * np.sqrt(np.maximum(0, 1 - np.abs(q) ** 14)) * np.minimum(1, np.minimum(T, L[-1] - T) / 0.002 + 0.02) * sg; P = np.stack([q * hw, it(A, T, 0) + e * it(tg, T, 1), it(A, T, 1) - e * it(tg, T, 0)], -1); return G(P) if G else P
        c.parche(F, 2 * hw, L[-1], mat, D and (lambda S, T, P, sg=sg: sg * D(True, T, P)), k=k1 if sg > 0 else k2, uni=True, loc=lambda S, T, sg=sg: np.stack([(hw - S) * sg, -T, 0 * S], -1), **x)


PLANO = {'u': 44, 'f': 30, 'm': 12, 'l': 8}; MANGA = {'u': 24, 'f': 16, 'm': 8, 'l': 6}
def camisa(v):
    c = Cosa(f'camisa{v}', 400, 1.6, suelo=False, lejos=2); c.tin = 0 if v else 1; ray = (lambda x, y, z: (V(92, 122, 166) + 0 * P3(x, y, z), 0.62 * np.maximum(sst(0.0024, 0.0013, np.abs(np.mod(x + 0.0042, 0.0165) - 0.00825)), 0.5 * sst(0.0014, 0.0007, np.abs(np.mod(x + 0.0085, 0.0165) - 0.00825))))) if v == 1 else None; M = lienzo((240, 238, 230), ray); G = cuelga(v); ti = tira_(v, (-0.13, 0.13)); z = pliegue(v)
    D = lambda de, T, p: ti(p) + de * (0.0016 * sst(0.0175, 0.016, np.abs(p[..., 0])) - 0.0008 * gau(np.abs(p[..., 0]) - 0.0135, 0.0011) + 0.0014 * sst(0.052, 0.05, np.abs(p[..., 0] - 0.115)) * sst(0.06, 0.058, np.abs(p[..., 1] + 0.245)) - 0.0009 * gau(p[..., 1] + 0.197, 0.0014) * (np.abs(p[..., 0] - 0.115) < 0.05)) - 0.001 * gau(p[..., 1] + 0.69 + 0.03 * np.cos(p[..., 0] * 11), 0.0014) - (~de) * 0.001 * gau(p[..., 1] + 0.12, 0.0014)
    c.sem = 3 + v; funda(c, [(0, -0.002, 0, 0.075, 0.008), (0, -0.02, 0, 0.13, 0.013), (0, -0.045, 0, 0.185, 0.0175), (0, -0.075, 0, 0.215, 0.021), (0, -0.14, 0, 0.222, 0.026), (0, -0.3, 0, 0.224, 0.03), (0, -0.5, 0, 0.236, 0.03), (0, -0.7, 0, 0.246, 0.018)], M, D, G=lambda q: G(np.stack([q[..., 0], q[..., 1] - 0.03 * np.cos(np.clip(q[..., 0] * 11, -PI, PI)) * sst(-0.5, -0.7, q[..., 1]), q[..., 2]], -1)), nmin=30, nmax=PLANO)
    for s in (-1, 1):
        ph = R_(v * 3 + s + 9).uniform(0, 6); c.sem = 5 + s
        funda(c, [(s * 0.13, -0.098, 0, 0.045, 0.01), (s * 0.182, -0.128, 0, 0.0675, 0.02), (s * 0.226, -0.185, 0.002, 0.071, 0.024), (s * 0.26, -0.26, 0.005, 0.0665, 0.025), (s * 0.288, -0.36, 0.008, 0.06, 0.025), (s * 0.305, -0.45, 0.01, 0.054, 0.021), (s * 0.308, -0.475, 0.011, 0.049, 0.0145), (s * 0.31, -0.5, 0.012, 0.0495, 0.0145), (s * 0.312, -0.53, 0.013, 0.0495, 0.0135)], M, lambda de, T, p, ph=ph: 0.0042 * np.sin(p[..., 1] * 62 + np.abs(p[..., 0]) * 58 + ph) * sst(-0.11, -0.2, p[..., 1]) * sst(-0.48, -0.44, p[..., 1]) + 0.0012 * sst(-0.476, -0.48, p[..., 1]) - 0.0007 * gau(p[..., 1] + 0.522, 0.0012), G=G, nmin=16, nmax=MANGA)
        w = lambda y: np.interp(-y, [0.075, 0.14, 0.3], [0.215, 0.222, 0.224]); h = lambda y: np.interp(-y, [0.045, 0.075, 0.14, 0.3], [0.0175, 0.021, 0.026, 0.03]); arm = [(0.196, -0.068), (0.189, -0.088), (0.184, -0.12), (0.181, -0.16), (0.1795, -0.195), (0.184, -0.226), (0.2, -0.252), (0.22, -0.27)]      # the seam where the sleeve is set in, felled
        for q in (1, -1): c.tubo([(s * x, y, float(z(s * x, y)) + q * (float(h(y)) * math.sqrt(max(0.02, 1 - (x / float(w(y))) ** 7)) + 0.0022)) for x, y in arm], 0.0056, M, nmin=5, nmax={'u': 8, 'f': 5, 'm': 3, 'l': 3})
    c.sem = 8; c.tubo([(0.01, -0.036, 0.022), (0.055, -0.014, 0.021), (0.08, 0.004, 0.006), (0.058, 0.013, -0.01), (0, 0.016, -0.014), (-0.058, 0.013, -0.01), (-0.08, 0.004, 0.006), (-0.055, -0.014, 0.021), (-0.01, -0.036, 0.022)], 0.0175, M, rb=0.0036, nmin=8, nmax={'u': 12, 'f': 8, 'm': 6, 'l': 4})
    for k in range(6): yy = -0.085 - k * 0.1; con(c, pon(0, yy, 0.0325 + float(z(0.0, yy)) - (0.009 if k == 0 else 0.002 if k == 1 else 0), PI / 2), lambda: c.rev([(0.006, -0.002), (0.006, 0.0014), (0.0045, 0.0022), (0, 0.0016)], lambda k: (V(232, 226, 208) + 0 * k.L, 0.25 + 0 * k.ao, 0 * k.ao, 0 * k.ao, 1.0), nmax={'u': 10, 'f': 8, 'm': 5, 'l': 3}, ocul='ml', eco='boton'))
    return c


def sabana(v):
    """A sheet thrown over the line, so it hangs before and behind. 0: linen with a drawn hem. 1: a flowered bedspread."""
    c = Cosa(f'sabana{v}', 330, 1.8, suelo=False, lejos=2); g = R_(70 + v); c.sem = 3 + v; ph = g.uniform(0, 6, 4); H0 = 1.93
    fl = [((i % 9 - 4) * 0.13 + (i // 9 % 2) * 0.065 + g.uniform(-0.018, 0.018), -0.06 - (i // 9) * 0.115 + g.uniform(-0.018, 0.018), g.uniform(0, 6), g.integers(3)) for i in range(9 * 17)]; T3 = [V(188, 60, 62), V(214, 150, 60), V(70, 98, 150)]
    def dib(x, y, z):
        y1 = np.minimum(-y, H0 + y); C = np.zeros(np.shape(x) + (3,)) + V(188, 60, 62); k = 0 * x      # y1: how far from the nearer hem
        if v == 0: return np.zeros(np.shape(x) + (3,)) + V(160, 158, 152), 0.65 * np.clip(gau(y1 - 0.05, 0.0018) + gau(y1 - 0.12, 0.0018) + (np.hypot(np.mod(x / 0.034, 1) - 0.5, (y1 - 0.085) / 0.034) < 0.27), 0, 1)
        for x0, y0, a, i in fl:
            dx, dy = x - x0, y - y0; n = np.hypot(dx, dy) < 0.05
            if not n.any(): continue
            r = np.hypot(dx[n], dy[n]); w = np.arctan2(dy[n], dx[n]) + a; p = sst(0.031, 0.028, r / (0.72 + 0.28 * np.cos(5 * w))); u, t = dx[n] * math.cos(a) + dy[n] * math.sin(a), -dx[n] * math.sin(a) + dy[n] * math.cos(a); h = sst(1.05, 0.85, np.hypot((u - 0.034) / 0.013, t / 0.0055)); m = np.maximum(p, h); C[n] = np.where((m > k[n])[..., None], mix(np.where((p >= h)[..., None], T3[i], V(92, 128, 82)), V(238, 206, 110), sst(0.0095, 0.0075, r) * (p >= h)), C[n]); k[n] = np.maximum(k[n], m)
        b = np.abs(y1 - 0.05) < 0.014; C[b] = V(188, 60, 62); k[b] = 0.9; return C, k * 0.9
    M = lienzo((238, 235, 226) if v == 0 else (240, 230, 206), dib)
    def G(q): x, y, z = q[..., 0], q[..., 1], q[..., 2]; l = np.where(z > 0, 0.0, 0.35); a = sst(0.0, -0.5, y); return np.stack([x * (1 - 0.02 * a), y - 0.012 * np.cos(x * 5 + ph[0]) * a, z + a * (0.036 * np.sin(x * 11 + ph[1] + l + 0.8 * np.sin(y * 3 + ph[2])) + 0.013 * np.sin(x * 25 + y * 3 + ph[3])) + 0.004 * np.sin(x * 40) * gau(y + 0.09, 0.05)], -1)
    lona(c, [(-1.0, 0.05), (-0.7, 0.036), (-0.35, 0.022), (-0.08, 0.0105), (-0.012, 0.0085), (0.0065, 0), (-0.012, -0.0085), (-0.08, -0.0105), (-0.35, -0.022), (-0.6, -0.034), (-0.9, -0.046)], 0.565, 0.0011, M, lambda de, T, p: -0.001 * (gau(T - 0.03, 0.0016) + gau(T - H0 + 0.03, 0.0016)), G=G, k1=0.25, k2=1.0, nmin=44, nmax={'u': 64, 'f': 44, 'm': 14, 'l': 8}); return c


def pantalon():
    c = Cosa('pantalon', 370, 1.8, suelo=False, lejos=2); c.tin = 1; M = lienzo((226, 224, 218), r=0.95, fino=900); G = cuelga(11, 0.8); ti = tira_(4, (-0.15, 0.15)); horca = 0.335
    def D(de, T, p): x, y = p[..., 0], p[..., 1]; return ti(p) + 0.0014 * sst(-0.043, -0.041, y) + 0.0016 * sst(0.0045, 0.0035, np.abs(np.mod(x + 0.05, 0.1) - 0.05)) * sst(-0.052, -0.05, y) - de * (y < -0.045) * (y > -0.2) * 0.0012 * (gau(x - 0.02 * sst(-0.19, -0.15, y), 0.0014) + gau(np.abs(x) - 0.115 - 0.32 * -(y + 0.05), 0.0015)) - 0.0012 * gau(x, 0.0013) * (y > -horca) + 0.0018 * gau(np.abs(x) - 0.112, 0.0022) * (y < -0.4) + 0.003 * np.sin(y * 34 + 9 * x) * gau(y + 0.58, 0.12) - 0.0013 * gau(y + 0.945, 0.0014)
    for s in (-1, 1): c.sem = 5 + s; funda(c, [(s * 0.095, 0.0, s * 0.0006, 0.104, 0.013), (s * 0.0955, -0.045, s * 0.0006, 0.1035, 0.0175), (s * 0.1, -0.15, s * 0.0006, 0.1065, 0.027), (s * 0.103, -0.27, s * 0.0006, 0.107, 0.031), (s * 0.107, -0.36, 0, 0.1035, 0.031), (s * 0.115, -0.5, 0.003, 0.096, 0.03), (s * 0.121, -0.7, 0.006, 0.0905, 0.028), (s * 0.127, -0.985, 0.008, 0.092, 0.017)], M, D, G=G, abre=lambda q, T, s=s: (q * s < 0) * sst(horca + 0.012, horca - 0.02, T), nmin=20, nmax={'u': 28, 'f': 20, 'm': 11, 'l': 7})
    return c


def vestido(v):
    """The dress of the Fair: bodice, a skirt that opens in three flounces. 0: red with white spots; 1: plain, for the game to tint."""
    c = Cosa(f'vestido{v}', 390, 1.7, suelo=False, lejos=2); c.tin = v; lun = lambda x, y, z: (V(246, 240, 228) + 0 * P3(x, y, z), sst(0.0135, 0.0118, np.hypot(np.mod(x + 0.026 * (np.mod(np.floor(y / 0.045), 2)), 0.052) - 0.026, np.mod(y, 0.045) - 0.0225))); M = lienzo((178, 32, 38) if v == 0 else (236, 233, 226), lun if v == 0 else None); RB = lienzo((240, 234, 222)); G = cuelga(21 + v, 0.7); ti = tira_(3, (-0.1, 0.1)); c.sem = 3
    funda(c, [(0, -0.002, 0, 0.11, 0.009), (0, -0.035, 0, 0.148, 0.016), (0, -0.1, 0, 0.16, 0.023), (0, -0.2, 0, 0.154, 0.026), (0, -0.31, 0, 0.14, 0.025), (0, -0.42, 0, 0.165, 0.034), (0, -0.6, 0, 0.225, 0.044), (0, -0.8, 0, 0.29, 0.05), (0, -0.93, 0, 0.32, 0.045)], M, lambda de, T, p: ti(p) - 0.0013 * (gau(np.abs(p[..., 0]) - 0.07, 0.0014) * (p[..., 1] > -0.4) + gau(p[..., 1] + 0.31, 0.0018)), G=G, p=5, nmin=28, nmax=PLANO)
    for j, (y0, h, w0, w1, n, ro) in enumerate(((-0.62, 0.145, 0.222, 0.295, 13, 0.03), (-0.765, 0.145, 0.275, 0.345, 15, 0.032), (-0.905, 0.15, 0.318, 0.4, 17, 0.034))):
        on = lambda a, n=n, j=j: np.sin(n * a + j) + 0.35 * np.sin(2 * n * a + 2 * j); R0 = (w1 + 0.08) * 0.72
        def F(S, T, y0=y0, h=h, w0=w0, w1=w1, on=on, ro=ro, R0=R0):      # up the outside from its edge, over the seam
            a = S / R0 + PI; q = np.clip(1 - T / h, 0, 1); hw = w0 + (w1 - w0) * q ** 0.8 + ro * 0.55 * q * on(a); hh = 0.056 + 0.028 * q + ro * 0.55 * q * on(a); return G(np.stack([sg(np.sin(a), 2.4) * hw, y0 - h * q + 0.012 * q * on(a + 0.05), sg(np.cos(a), 2.4) * hh], -1))
        c.sem = 5 + j; c.parche(F, TAU * R0, h, (lambda k: (lambda A, B, t: (mix(A[0], B[0], t), A[1], A[2], A[3]))(M(k), RB(k), sst(0.0125, 0.0105, k.T))) if v == 0 else M, lambda S, T, p: 0.0015 * gau(T - 0.012, 0.0013), wrap=True, uni=True, loc=lambda S, T: np.stack([S, T, 0 * S], -1), nmin=68, nmax={'u': 104, 'f': 68, 'm': 26, 'l': 13}, nt={'u': [0, h * 0.3, h * 0.6, h * 0.85, h], 'f': [0, h * 0.45, h * 0.8, h], 'm': [0, h * 0.5, h], 'l': [0, h]})
    for s in (-1, 1): c.sem = 10 + s; funda(c, [(s * 0.128, -0.05, 0, 0.036, 0.013), (s * 0.158, -0.085, 0.002, 0.05, 0.024), (s * 0.186, -0.135, 0.004, 0.05, 0.024), (s * 0.2, -0.18, 0.005, 0.042, 0.013)], M, lambda de, T, p: 0.0022 * np.sin(p[..., 0] * 260) * sst(-0.17, -0.15, p[..., 1]), G=G, nmin=14, nmax=MANGA)
    return c


def calcetin(): c = Cosa('calcetin', 400, 1.2, suelo=False); c.tin = 1; c.sem = 3; M = lienzo((232, 230, 224), r=0.97, fino=700); funda(c, [(0, 0.0, 0, 0.044, 0.009), (0, -0.1, 0.002, 0.044, 0.012), (0.002, -0.18, 0.004, 0.044, 0.015), (0.016, -0.24, 0.004, 0.047, 0.017), (0.052, -0.283, 0.002, 0.041, 0.016), (0.098, -0.3, 0.0, 0.034, 0.013), (0.122, -0.303, 0.0, 0.022, 0.005)], M, lambda de, T, p: 0.0012 * np.sin(p[..., 0] * 900) * sst(-0.065, -0.06, p[..., 1]) - 0.001 * gau(p[..., 1] + 0.062, 0.0013), p=4, nmin=14, nmax=MANGA); return c


def pano():
    """A kitchen cloth with its two red stripes."""
    c = Cosa('pano', 380, 1.4, suelo=False, lejos=2); dib = lambda x, y, z: (V(176, 46, 44) + 0 * P3(x, y, z), 0.9 * np.clip(sum((np.abs(np.abs(x) - q) < w) * 1.0 for q, w in ((0.17, 0.009), (0.192, 0.0025), (0.148, 0.0025))) + sum((np.abs(y + q) < w) * 1.0 for q, w in ((0.5, 0.009), (0.478, 0.0025), (0.522, 0.0025), (0.06, 0.009), (0.082, 0.0025), (0.038, 0.0025))), 0, 1)); M = lienzo((240, 236, 224), dib, fino=800); G = cuelga(31, 1.3); ti = tira_(6, (-0.2, 0.0, 0.2)); c.sem = 3
    lona(c, [(0.004, 0), (-0.05, 0), (-0.3, 0), (-0.56, 0)], 0.225, 0.001, M, lambda de, T, p: ti(p) - 0.0009 * (gau(np.abs(p[..., 0]) - 0.214, 0.0013) + gau(p[..., 1] + 0.55, 0.0013)), G=lambda q: G(np.stack([q[..., 0], q[..., 1] - 0.014 * np.abs(np.sin(q[..., 0] * PI / 0.2)) * sst(-0.2, 0.0, q[..., 1]), q[..., 2]], -1)), k2=1, nmin=28, nmax={'u': 44, 'f': 28, 'm': 16, 'l': 7}); return c


def pinza():
    """A clothes peg, 0.075 high, astride the line at the origin."""
    c = Cosa('pinza', 800, 0.8, suelo=False); M = madera((222, 194, 146), (184, 148, 98), sucio=(150, 122, 86), vieja=0.4, nudos=0, anillos=300)
    for s in (-1, 1): c.sem = 3 + s; con(c, pon(0, 0.006, s * 0.0052, s * 0.05), lambda: c.tabla(0.0115, 0.074, 0.0075, M, r=0.0014, nx=BL, veta=1, detras=1, pie=False, G=lambda p: np.stack([p[..., 0], p[..., 1], p[..., 2] * (1 - 0.35 * sst(0.018, 0.037, np.abs(p[..., 1])))], -1), eco='pala'))
    con(c, pon(0, 0.008, 0, 0, 0, PI / 2), lambda: c.rev([(0.0045, -0.0085), (0.0052, -0.0078), (0.0052, 0.0078), (0.0045, 0.0085)], acero(), lambda a, l, r, y, P: 0.0005 * np.sin((y / 0.0019) * TAU), nmax={'u': 10, 'f': 8, 'm': 5, 'l': 3}, ocul='l')); return c


# ───────── the portraits nobody claimed ─────────
def retrato(v):
    """A photograph of 0.24 x 0.3, flat on z 0, its pictures made by retratos.py, and printed darker than there: the lamps of the market are strong."""
    c = Cosa(f'retrato{v}', 1500, 1.0, suelo=False); f = os.path.join(next(a for a in sys.argv[1:] if not a.startswith('--')), 'retratos', f'{v}.png'); A = np.asarray(Image.open(f).convert('RGB'), float) if os.path.exists(f) else np.full((320, 256, 3), 150.0); hh, ww = A.shape[:2]
    def m(k): q = [(0.15 - k.L0[..., 1]) / 0.3 * hh - 0.5, (k.L0[..., 0] + 0.12) / 0.24 * ww - 0.5]; C = np.stack([ndi.map_coordinates(A[..., j], q, order=1, mode='nearest') for j in range(3)], -1); C = 205 * (C / 255) ** 1.4; return C, 0.5 + 0.1 * fbm(k.L, 60, 3), 0 * k.ao, 0.00004 * fbm(k.L, 30, 3), 1.0
    c.parche(lambda S, T: np.stack([S - 0.12, T - 0.15, 0 * S], -1), 0.24, 0.3, m, ns={q: [0, 0.24] for q in 'ufml'}, nt={q: [0, 0.3] for q in 'ufml'}); return c


PIEZAS = dict(silla=silla, respaldo=lambda: [respaldo(i) for i in range(4)], moto=moto, cofre=cofre, campana=campana, castillete=castillete, tapa=tapa, rejilla=rejilla, muela=muela, bancada=bancada, bici=bici, camisa=lambda: [camisa(0), camisa(1)], sabana=lambda: [sabana(0), sabana(1)], pantalon=pantalon, vestido=lambda: [vestido(0), vestido(1)], calcetin=calcetin, pano=pano, pinza=pinza, retrato=lambda: [retrato(i) for i in range(10)])
if __name__ == '__main__': E2.horno(PIEZAS, 'enseres4')
