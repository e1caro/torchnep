# What the things of the game are made of, painted point by point for taller.py: wood with its rings, iron, brass, wax, clay, glaze, rope, peel.
# A stuff is a function of the context c (c.L0 the place in the frame of the piece, c.L the same moved by the seed, c.P in the thing, c.N, c.S, c.T,
# c.ao the shade, c.cur the curvature, edges > 0) and gives colour 0..255, roughness, metal and a relief in metres that only the light sees.
from taller import *
from PIL import Image, ImageDraw


def H(s, k): v = np.sin(np.asarray(s, float) * 12.9898 + k * 78.233) * 43758.5453; return v - np.floor(v)
P3 = lambda x, y, z: np.stack(np.broadcast_arrays(x, y, z), -1)
canto = lambda c, a=70, b=320: sst(a, b, c.cur)
hondo = lambda c, a=0.8, b=0.3: 1 - sst(b, a, c.ao)
pie = lambda c, h=0.05: (1 - sst(0, h, c.P[..., 1])) if c.x.get('pie', True) else 0 * c.ao


def madera(claro, oscuro, gris=(148, 140, 126), vieja=0.5, anillos=190, sucio=(50, 38, 27), nudos=3, barniz=0.0, pintura=None):
    """Wood sawn from a log: c.x['veta'] is the axis of the grain, 'caja' the size of the board, 'clavos' nails as (x, y), 'pieza' a number for each stave, 'rotulo' a mask painted on it.
    pintura (colour, how much is left): painted long ago."""
    claro, oscuro, gris, sucio = map(V_, (claro, oscuro, gris, sucio))
    def m(c):
        ax = c.x.get('veta', 0); L = c.L0; x, y, z = L[..., ax], L[..., (ax + 1) % 3], L[..., (ax + 2) % 3]; n = c.x['pieza'](c.S, c.T) if 'pieza' in c.x else 0; s = c.sem + n * 0.731; o = s * 3.7; l, w, t = c.x.get('caja', (1, 0.1, 0.02))
        y0, z0 = (H(s, 1) - 0.5) * 0.15, -(0.012 + 0.11 * H(s, 2)); ti, tz = (H(s, 3) - 0.5) * 0.09, (H(s, 4) - 0.5) * 0.15; halo = 0 * x; g = fbm(P3(x * 1.4 + o, y * 6 - o, z * 6), 1, 3); r = np.hypot(y - y0 + ti * x, z - z0 + tz * x) + 0.006 * g; nud = 0 * x
        for k in range(nudos):
            si = H(s, 20 + k) < 0.5; kx, ky, rk = (H(s, 30 + k) - 0.5) * l * 0.86, (H(s, 40 + k) - 0.5) * w * 0.8, 0.0035 + 0.0085 * H(s, 50 + k) ** 2; d = np.hypot((x - kx) * 0.66, y - ky); r = r + np.where(si, rk * 1.5 * np.exp(-(d / (rk * 2.7)) ** 2), 0); nud = np.maximum(nud, np.where(si, 1 - sst(rk * 0.55, rk * 1.25, d + 0.0011 * g), 0)); halo = np.maximum(halo, np.where(si, gau(d, rk * 2.4), 0))
        u = r * anillos * (0.75 + 0.5 * H(s, 5)); a = 0.35 + 0.65 * H(np.floor(u) + s, 6); f = u - np.floor(u); tarde = sst(0.3, 0.88, f) * (1 - sst(0.93, 1, f)) * a; fib = fbm(P3(x * 9 + o, y * 330, z * 330), 1, 2); poro = sst(0.22, 0.6, fbm(P3(x * 24 - o, y * 390, z * 390), 1, 2)) * sst(-0.5, 0.3, fbm(P3(x * 6 + o, y * 20, z * 20), 1, 2)); man = fbm(P3(x * 2.2 + o, y * 7, z * 7 + o), 1, 4)
        C = mix(claro * (0.86 + 0.26 * np.asarray(H(s, 7)))[..., None], oscuro, np.clip(0.82 * tarde + 0.15 * fib + 0.2 * man + 0.3 * halo + 0.06, 0, 1)); C = mix(C, oscuro * 0.55, 0.42 * poro); C = mix(C, mix(oscuro * 0.62, V(58, 34, 20), tarde), 0.86 * nud)
        v2 = fbm(P3(x * 1.1 - o, y * 14, z * 14), 1, 4); gr = np.clip(vieja * (0.75 + 1.1 * v2) + 0.25 * vieja * canto(c), 0, 0.92); C = mix(C, gris * (0.78 + 0.3 * tarde + 0.2 * fib - 0.22 * poro)[..., None], gr)
        q = fbm(P3(x * 2.4 + o, y * 40, z * 40), 1, 2); raja = (1 - sst(0.0, 0.045, np.abs(q))) * sst(0.12, 0.45, fbm(P3(x * 2 - o, y * 11, z * 11), 1, 2) + 0.35 * sst(0.4, 0.5, np.abs(x) / l)) * np.minimum(1, vieja * 1.6); C = mix(C, sucio * 0.45, 0.85 * raja)
        if pintura is not None:
            pc, resto = V_(pintura[0]), pintura[1]; k = sst(0.5 - 0.09, 0.5 + 0.09, resto + 0.42 * fbm(P3(x * 7 + s, y * 26, z * 26), 1, 5) - 0.42 * canto(c, 110, 420) - 0.35 * raja + 0.12); C = mix(C, pc * (0.9 + 0.14 * man + 0.05 * fib)[..., None], k)
        else: k = 0 * x
        C = mix(C, np.minimum(claro * 1.12, 235), 0.38 * canto(c, 120, 420) * (1 - k) * sst(-0.3, 0.3, man)); hc = 0 * x
        if c.x.get('rotulo'): C = mix(C, V(34, 28, 26), c.x['rotulo'](L) * (c.x['cara'](c.S) == 0) * np.clip(0.86 - 0.35 * poro - 0.5 * sst(0.0, 0.5, v2), 0.1, 1))
        if len(c.x.get('clavos', ())):
            cara = c.x['cara'](c.S) == 0
            for nx, ny in c.x['clavos']: d = np.hypot(x - nx, y - ny); C = mix(C, V(58, 36, 24), 0.62 * gau(np.hypot((x - nx) * 0.32, y - ny), 0.0052) * cara); k1 = (1 - sst(0.003, 0.0042, d)) * cara; C = mix(C, V(30, 26, 25), k1); hc = hc - 0.0007 * gau(d, 0.0062) * cara
        C = mix(C, sucio, np.clip(0.55 * hondo(c, 0.75, 0.2) + 0.45 * pie(c, 0.07) * (0.7 + 0.5 * man), 0, 0.8)); sierra = np.sin((x + 0.01 * g) * TAU * (95 + 60 * H(s, 8)) + y * 40) * sst(-0.2, 0.4, fbm(P3(x * 5 + s, y * 9, z * 9), 1, 2))
        h = 0.00022 * vieja * tarde - 0.00016 * poro - 0.0009 * raja + 0.00004 * fib + 0.00006 * sierra * (1 - 0.6 * vieja) + 0.0002 * nud + 0.00013 * k + hc
        return C, np.clip(0.78 - 0.1 * tarde + 0.1 * gr - 0.34 * barniz * (1 - gr) - 0.16 * k + 0.08 * hondo(c), 0.2, 1), 0 * x, h
    return m


V_ = lambda q: np.array(q, float)


def hierro(oxido=0.4, martillo=1.0, gris=(74, 70, 68), escala=75, pulido=0.35):
    def m(c):
        p = c.L; d1, d2, n = celdas(p + 0.006 * fbm(p, 30, 2)[..., None], escala); f = fbm(p, 420, 3); a = fbm(p, 16, 5); ox = sst(0.35, 0.75, oxido + 0.5 * a + 0.4 * hondo(c, 0.9, 0.35) - 0.3 * canto(c, 60, 300) + 0.12 * f + 0.25 * pie(c, 0.05)); ox2 = fbm(p, 95, 4)
        C = V_(gris) * (0.84 + 0.26 * n + 0.1 * f)[..., None]; C = mix(C, V(168, 160, 152), pulido * canto(c, 60, 260)); C = mix(C, mix(V(58, 37, 28), V(118, 70, 42), sst(-0.4, 0.75, ox2)), ox * 0.92); C = mix(C, V(26, 21, 18), 0.6 * hondo(c, 0.6, 0.15))
        return C, np.clip(0.44 + 0.1 * f + 0.42 * ox - 0.14 * canto(c, 60, 260), 0.2, 1), 0.92 * (1 - 0.93 * ox), martillo * 0.0005 * np.minimum(d1, 0.8) ** 2 + ox * (0.00012 * ox2 + 0.00006 * f)
    return m


def laton(color=(198, 150, 70), viejo=0.5, verde=0.25, martillo=0.3, escala=110):
    def m(c):
        p = c.L; a, b, f = fbm(p, 22, 5), fbm(p, 60, 4), fbm(p, 500, 2); d1, _, n = celdas(p, escala); ray = fbm(p * V(40, 700, 40), 1, 2); s = np.clip(viejo * (0.65 + 0.9 * a) + 0.75 * hondo(c, 0.88, 0.35) - 0.7 * canto(c, 60, 260), 0, 1); v = verde * sst(0.05, 0.5, b + 0.8 * hondo(c, 0.8, 0.3) - 0.3)
        C = V_(color) * (0.94 + 0.1 * n)[..., None]; C = mix(C, V(92, 60, 30), 0.72 * s); C = mix(C, V(86, 118, 98), v * 0.8); C = mix(C, V(236, 200, 122), 0.45 * canto(c, 80, 300))
        return C, np.clip(0.2 + 0.34 * s + 0.07 * ray + 0.5 * v, 0.12, 1), np.clip(1 - 0.12 * s - 0.85 * v, 0, 1), martillo * 0.00035 * np.minimum(d1, 0.8) ** 2 + 0.000025 * ray + 0.00005 * v * f
    return m


def cera(color=(238, 220, 178)):
    def m(c):
        p = c.L; y = c.P[..., 1]; top = c.x.get('alto', 0.2); a, f = fbm(p, 45, 4), fbm(p, 330, 3); C = V_(color) * (0.97 + 0.05 * a)[..., None]; C = mix(C, V(255, 206, 128), 0.55 * sst(top - 0.035, top, y)); C = mix(C, V(196, 158, 104), 0.4 * hondo(c, 0.85, 0.3)); C = mix(C, V(120, 100, 76), 0.5 * pie(c, 0.006) + 0.12 * sst(0.2, 0.7, f)); mc = c.x.get('mecha', 0.004); rr = np.hypot(c.L0[..., 0], c.L0[..., 2]); C = mix(C, V(66, 44, 28), 0.75 * gau(rr, mc) * sst(top - 0.02, top - 0.012, y))
        return C, np.clip(0.36 + 0.1 * f + 0.1 * a - 0.2 * sst(top - 0.012, top - 0.004, y) * (rr < 0.012), 0.12, 1), 0 * y, 0.00005 * f + 0.0001 * a
    return m


def barro(claro=(196, 122, 84), oscuro=(150, 84, 56), sal=0.35, musgo=0.0, grano=1.0, vidrio=None):
    """Fired clay. vidrio(c) -> (mask 0..1, colour): glaze over it."""
    def m(c):
        p = c.L; y = c.P[..., 1]; a, b, f, g = fbm(p, 5, 5), fbm(p, 24, 4), fbm(p, 260, 3), fbm(p, 700, 2); d1, _, n = celdas(p, 260); C = mix(V_(oscuro), V_(claro), np.clip(0.55 + 0.5 * a + 0.18 * f, 0, 1)); C = mix(C, V(232, 200, 160), 0.7 * (n > 0.93) * (1 - sst(0.18, 0.32, d1))); C = mix(C, V(82, 52, 38), 0.65 * (n < 0.05) * (1 - sst(0.16, 0.3, d1)))
        s = sal * sst(-0.1, 0.8, b * 0.6 + 0.35 * a + 0.35 * fbm(p * V(1, 0.25, 1), 60, 4)); C = mix(C, V(226, 210, 186), 0.6 * s * (0.8 + 0.5 * f)); mu = musgo * sst(0.1, 0.6, b + 0.9 * pie(c, 0.12) + 0.5 * hondo(c) - 0.35); C = mix(C, V(74, 84, 48), 0.75 * mu); C = mix(C, V(70, 48, 36), np.clip(0.5 * hondo(c, 0.8, 0.25) + 0.42 * pie(c, 0.035), 0, 0.75)); C = mix(C, np.minimum(V_(claro) * 1.16, 245), 0.4 * canto(c, 90, 380))
        R = np.clip(0.88 + 0.06 * f + 0.05 * mu, 0, 1); h = grano * (0.00009 * f + 0.00005 * g - 0.00016 * (d1 < 0.2) * (n > 0.6)) + 0.00008 * s
        if vidrio:
            k, col = vidrio(c); k = np.clip(k, 0, 1); bi = fbm(p, 60, 3); gr = np.minimum(1, sst(0.0, 0.035, celdas(p + 0.004 * fbm(p, 60, 2)[..., None], 150)[1] - celdas(p + 0.004 * fbm(p, 60, 2)[..., None], 150)[0])); col = col * (0.95 + 0.09 * bi)[..., None]; col = mix(col, col * 0.6, 0.35 * (1 - gr) * sst(-0.2, 0.4, a)); col = mix(col, V_(oscuro) * 0.9, 0.5 * canto(c, 140, 520) + 0.0 * bi); col = mix(col, V(90, 74, 54), 0.35 * hondo(c, 0.7, 0.2)); C = mix(C, col, k); R = R * (1 - k) + k * np.clip(0.16 + 0.08 * bi + 0.2 * hondo(c, 0.7, 0.2) + 0.12 * (1 - gr), 0.08, 1); h = h * (1 - k) + 0.00022 * k + 0.00012 * k * bi
        return C, R, 0 * y, h
    return m


def tierra():
    def m(c):
        p = c.L; d1, d2, n = celdas(p, 95); e1, _, k = celdas(p, 260); a = fbm(p, 14, 4); C = mix(V(44, 31, 22), V(86, 62, 43), np.clip(0.45 + 0.5 * a + 0.4 * (k - 0.5), 0, 1)); pie_ = (n > 0.86) * (1 - sst(0.3, 0.42, d1)); C = mix(C, V(150, 132, 108) * (0.8 + 0.3 * k)[..., None], pie_); C = mix(C, V(18, 12, 9), 0.6 * sst(0.45, 0.8, e1)); return C, 0.97 + 0 * a, 0 * a, 0.0016 * (1 - np.minimum(1, e1 * 1.5)) + 0.004 * pie_ * np.sqrt(np.maximum(0, 1 - (d1 / 0.42) ** 2)) + 0.003 * a
    return m


def cuerda(color=(176, 142, 92), cabos=3, vuelta=0.03):
    """Twisted rope on a tubo (its relief is torcido below)."""
    def m(c):
        R = c.x['R']; a = c.S / R + PI; q = (a * cabos + c.T * TAU * cabos / vuelta) / TAU; v = q - np.floor(q); fib = fbm(P3(v * 9 + np.floor(q) * 3, c.T * 160 - a * 2.2, c.sem), 1.5, 3); b = fbm(c.L, 30, 3); hv = 1 - (2 * v - 1) ** 2; C = V_(color) * (0.7 + 0.3 * np.sqrt(hv) + 0.24 * fib + 0.12 * b)[..., None]; C = mix(C, V(66, 48, 30), 0.65 * (1 - sst(0.0, 0.3, hv)) + 0.3 * hondo(c)); return np.minimum(C, 240), 0.94 + 0 * b, 0 * b, 0.00022 * fib
    return m


def torcido(cabos, vuelta, hondo_=0.16, R=0.01): return lambda a, T, p: R * hondo_ * (np.sqrt(np.maximum(0, 1 - (2 * ((a * cabos / TAU + T * cabos / vuelta) % 1) - 1) ** 2)) - 1)


def piel(color=(236, 122, 22), verde=0.3):
    def m(c):
        p = c.L; y = c.L0[..., 1]; d1, d2, n = celdas(p, 560); a, b = fbm(p, 12, 4), fbm(p, 60, 3); pol = np.hypot(c.L0[..., 0], c.L0[..., 2]); poro = (1 - sst(0.1, 0.42, d1)); C = mix(V_(color), V(248, 160, 40), np.clip(0.35 + 0.6 * a, 0, 1)); C = mix(C, V(206, 88, 14), 0.42 * poro); C = mix(C, V(126, 142, 48), verde * gau(pol, 0.018) * (y > 0) + 0.5 * verde * sst(0.3, 0.8, a) * (y > 0)); C = mix(C, V(122, 78, 38), 0.45 * sst(0.6, 0.72, b) * sst(0.1, 0.4, a)); C = mix(C, V(150, 74, 20), 0.35 * hondo(c, 0.7, 0.2)); return C, np.clip(0.36 + 0.1 * b + 0.12 * poro, 0.1, 1), 0 * y, -0.00028 * poro + 0.00025 * b
    return m


def hojita(color=(92, 112, 44)):
    def m(c): p = c.L; a, f = fbm(p, 160, 3), fbm(p, 500, 2); C = mix(V_(color), V(134, 112, 62), np.clip(0.3 + 0.6 * a, 0, 1)); return mix(C, V(52, 44, 24), 0.7 * hondo(c, 0.8, 0.3)), 0.8 + 0 * a, 0 * a, 0.0001 * f
    return m


def liso(color, r=0.6, met=0.0, var=0.08):
    def m(c): a, f = fbm(c.L, 40, 4), fbm(c.L, 300, 2); C = V_(color) * (1 + var * a + var * 0.5 * f)[..., None]; C = mix(C, V_(color) * 0.45, 0.6 * hondo(c)); return mix(C, np.minimum(V_(color) * 1.3 + 12, 250), 0.35 * canto(c)), np.clip(r + 0.08 * a, 0.05, 1), met + 0 * a, 0.00004 * f
    return m


# ───────── drawn by hand: masks and little pictures, in Pillow at 4 times and sampled ─────────
TRAZOS = {'A': [[(0, 0), (1.5, 5), (3, 0)], [(0.62, 1.7), (2.38, 1.7)]], 'E': [[(3, 5), (0, 5), (0, 0), (3, 0)], [(0, 2.6), (2.4, 2.6)]], 'I': [[(1.5, 0), (1.5, 5)]], 'J': [[(2.4, 5), (2.4, 1), (1.7, 0), (0.7, 0), (0, 1)]], 'L': [[(0, 5), (0, 0), (2.8, 0)]], 'N': [[(0, 0), (0, 5), (3, 0), (3, 5)]], 'R': [[(0, 0), (0, 5), (2.2, 5), (3, 4.4), (3, 3.1), (2.2, 2.5), (0, 2.5)], [(1.4, 2.5), (3, 0)]],
          'S': [[(3, 4.1), (2.2, 5), (0.8, 5), (0, 4.2), (0, 3.3), (0.8, 2.7), (2.2, 2.3), (3, 1.7), (3, 0.8), (2.2, 0), (0.8, 0), (0, 0.9)]], 'T': [[(0, 5), (3, 5)], [(1.5, 5), (1.5, 0)]], 'V': [[(0, 5), (1.5, 0), (3, 5)]], 'O': [[(0.8, 0), (0, 0.9), (0, 4.1), (0.8, 5), (2.2, 5), (3, 4.1), (3, 0.9), (2.2, 0), (0.8, 0)]], 'P': [[(0, 0), (0, 5), (2.2, 5), (3, 4.4), (3, 3.1), (2.2, 2.4), (0, 2.4)]], 'C': [[(3, 4.1), (2.2, 5), (0.8, 5), (0, 4.1), (0, 0.9), (0.8, 0), (2.2, 0), (3, 0.9)]], 'D': [[(0, 0), (0, 5), (1.9, 5), (3, 4), (3, 1), (1.9, 0), (0, 0)]], 'U': [[(0, 5), (0, 0.9), (0.8, 0), (2.2, 0), (3, 0.9), (3, 5)]], '1': [[(0.6, 4), (1.6, 5), (1.6, 0)]], '9': [[(3, 2.8), (2.2, 2.2), (0.8, 2.2), (0, 3), (0, 4.2), (0.8, 5), (2.2, 5), (3, 4.2), (3, 1), (2.2, 0), (0.6, 0)]], '2': [[(0, 4.2), (0.8, 5), (2.2, 5), (3, 4.2), (3, 3.2), (0, 0), (3, 0)]], '8': [[(0.8, 2.6), (0, 3.4), (0, 4.3), (0.8, 5), (2.2, 5), (3, 4.3), (3, 3.4), (2.2, 2.6), (0.8, 2.6), (0, 1.8), (0, 0.8), (0.8, 0), (2.2, 0), (3, 0.8), (3, 1.8), (2.2, 2.6)]], ' ': []}


def plantilla(texto, alto, grueso=0.9, k=3000):
    """A stencil of the word, `alto` metres high, centred on 0,0; back: f(x, y) -> 0..1."""
    u = alto / 5 * k; W = int((len(texto) * 4 + 2) * u); Hh = int(8 * u); im = Image.new('L', (W, Hh)); d = ImageDraw.Draw(im); g = grueso * u
    for i, ch in enumerate(texto):
        for tr in TRAZOS[ch]:
            q = [((1.5 + i * 4 + x) * u, Hh - (1.5 + y) * u) for x, y in tr]; d.line(q, fill=255, width=int(g))
            for a, b in q: d.ellipse((a - g / 2, b - g / 2, a + g / 2, b + g / 2), fill=255)
        if ch not in 'IL1T ': x = (1.5 + i * 4 + 1.5) * u; d.rectangle((x - 0.17 * u, 0, x + 0.17 * u, Hh), fill=0)      # the bridges of the stencil
    A = np.asarray(im, float) / 255; return lambda x, y: ndi.map_coordinates(A, [Hh / 2 - y * k, W / 2 + x * k], order=1, mode='constant')


def cuadrito(dibuja, lado, px=1600):
    """A picture drawn by dibuja(draw, s) on a square of `lado` metres centred on 0,0, RGBA; back: f(x, y) -> colour, alpha."""
    im = Image.new('RGBA', (px, px), (0, 0, 0, 0)); dibuja(ImageDraw.Draw(im), px); A = np.asarray(im, float); k = px / lado
    def f(x, y): q = [px / 2 - y * k, px / 2 + x * k]; a = ndi.map_coordinates(A[..., 3], q, order=1, mode='constant') / 255; return np.stack([ndi.map_coordinates(A[..., j], q, order=1, mode='nearest') for j in range(3)], -1), a
    return f
