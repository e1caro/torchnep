# The third sheet: what lies on the stalls and on the blankets of the market. Plates, bowls, books, rugs; lemons, scales, keys, a gramophone, a cage, a trunk, a bear, knives...
#   python enseres3.py <work folder> [name,name] [--rapido] [--sin-sombra] [--monta]      then enseres2.mjs packs the meshes, as for enseres2.py
from estofas import *
import taller, enseres2 as E2
taller.FRENO = 1.5
PINO, PINO2, ROBLE, R_ = E2.PINO, E2.PINO2, E2.ROBLE, E2.R_
NOGAL = ((128, 82, 50), (70, 42, 26)); CAOBA = ((126, 66, 42), (68, 32, 22)); BL = {'u': 1, 'f': 1, 'm': 1, 'l': 1}


# ───────── stuffs ─────────
def cuero(color, claro=None, fino=430, oro=None, brillo=0.0):
    """Leather: creased, dark in its folds, worn pale at the edges. oro(c): gilt lines."""
    def m(c):
        p = c.L; d1, d2, n = celdas(p + 0.004 * fbm(p, 90, 2)[..., None], fino); a, b, f = fbm(p, 14, 5), fbm(p, 70, 4), fbm(p, 520, 2); arr = 1 - sst(0.0, 0.16, d2 - d1); C = V_(color) * (0.95 + 0.08 * a + 0.05 * b + 0.04 * f)[..., None]; C = mix(C, V_(color) * 0.5, 0.45 * arr)
        C = mix(C, V_(claro if claro is not None else np.minimum(V_(color) * 1.7 + 24, 230)), np.clip(0.75 * canto(c, 60, 260) * (0.6 + 0.8 * b) + 0.07 * sst(0.2, 0.9, b + 0.4 * a), 0, 0.8)); C = mix(C, V(30, 20, 14), 0.6 * hondo(c, 0.8, 0.25)); M = 0 * a; R = np.clip(0.55 + 0.14 * b + 0.12 * arr - 0.25 * brillo - 0.1 * canto(c), 0.18, 1)
        if oro: k = np.clip(oro(c), 0, 1) * sst(-0.55, 0.1, b + 0.5 * f + 0.25); C = mix(C, V(206, 164, 84), k); M = M + 0.9 * k; R = R * (1 - k) + 0.34 * k
        return C, R, M, -0.00012 * arr + 0.00008 * b
    return m


def felpa(color):
    def m(c): p = c.L; f, b, a = fbm(p, 620, 3), fbm(p, 110, 4), fbm(p, 22, 3); C = V_(color) * (0.86 + 0.26 * f + 0.2 * b + 0.12 * a)[..., None]; C = mix(C, np.minimum(V_(color) * 1.25 + 16, 240), 0.4 * canto(c, 20, 90)); return mix(C, V_(color) * 0.4, 0.7 * hondo(c, 0.85, 0.3)), 1 + 0 * a, 0 * a, 0.0005 * f + 0.0009 * b
    return m


def acero(eje=1, mancha=0.4, color=(196, 198, 200)):
    """Brushed steel, brushed along the axis eje."""
    def m(c): p = c.L; e = [260.0, 260.0, 260.0]; e[eje] = 9; r = fbm(p * np.array(e), 3, 3); a, b = fbm(p, 26, 4), fbm(p, 120, 3); s = 0.6 * mancha * sst(0.0, 0.9, a + 0.4 * b + 0.8 * hondo(c, 0.85, 0.3)); C = V_(color) * (0.95 + 0.06 * r)[..., None]; C = mix(C, V(104, 92, 82), 0.75 * s); return mix(C, V(236, 236, 236), 0.5 * canto(c, 80, 300)), np.clip(0.26 + 0.07 * r + 0.35 * s, 0.1, 1), 1 - 0.55 * s, 0.00002 * r
    return m


def tela(color, r=0.92, trama=0.1):
    def m(c): p = c.L; f, b, a = fbm(p, 900, 2), fbm(p * V(1, 0.25, 1), 160, 3), fbm(p, 18, 4); C = V_(color) * (0.95 + trama * f + 0.07 * b + 0.07 * a)[..., None]; C = mix(C, np.minimum(V_(color) * 1.2 + 10, 250), 0.4 * canto(c, 40, 200)); return mix(C, V_(color) * 0.45, 0.7 * hondo(c, 0.85, 0.3)), r + 0.05 * f, 0 * a, 0.00012 * f + 0.00012 * b
    return m


def hojas(c):
    """The edges of the pages of a shut book: lines along it, one sheet on another (its thickness is the z of the board)."""
    q = fbm(P3(c.L0[..., 2] * 1600 + c.sem, c.L0[..., 0] * 7, c.L0[..., 1] * 7), 1, 3); a = fbm(c.L, 30, 4); C = V(228, 212, 176) * (0.9 + 0.22 * q + 0.06 * a)[..., None]; C = mix(C, V(156, 122, 80), 0.45 * sst(0.1, 0.8, a) + 0.3 * canto(c)); return mix(C, V(60, 42, 30), 0.65 * hondo(c, 0.85, 0.25)), 0.95 + 0 * a, 0 * a, 0.0002 * q


# ───────── shapes ─────────
def cuerpo(c, secs, mat, D=None, X=(1, 0, 0), k=1.0, G=None, **x):
    """A soft body run along its sections (x, y, z, half width, half height[, squareness, 2 = round]); it closes by itself at both ends."""
    P = np.array([(*s, 2.0)[:6] if len(s) == 5 else s for s in secs], float); d0, d1 = P[0].copy(), P[-1].copy(); t0, t1 = norm(P[0, :3] - P[1, :3]), norm(P[-1, :3] - P[-2, :3]); q = np.linspace(0, PI / 2, 6)[1:]
    tapa = lambda d, t, w: np.r_[d[:3] + t * min(d[3], d[4]) * 0.7 * math.sin(w), d[3] * max(math.cos(w), 1e-3), d[4] * max(math.cos(w), 1e-3), d[5]]; A = np.concatenate([[tapa(d0, t0, w) for w in q[::-1]], spline(P, 20), [tapa(d1, t1, w) for w in q]])
    A[:, 3:5] = np.maximum(A[:, 3:5], 1e-5); A[:, 5] = np.clip(A[:, 5], 1.6, 9); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A[:, :5], axis=0), axis=1))]; X = norm(V(*X)); tg = norm(np.gradient(ndi.gaussian_filter1d(A[:, :3], 1.5, axis=0, mode='nearest'), axis=0)); Y = norm(np.cross(X, tg)); it = lambda B, T: np.stack([np.interp(T, L, B[:, j]) for j in range(B.shape[1])], -1); Rm = float(np.sqrt((P[:, 3] ** 2 + P[:, 4] ** 2) / 2).max()); sg = lambda v, e: np.sign(v) * np.abs(v) ** (2 / e)
    def F(S, T): a = S / Rm + PI; B = it(A, T); y = it(Y, T); q = B[..., :3] + (sg(np.sin(a), B[..., 5]) * B[..., 3])[..., None] * X + (sg(np.cos(a), B[..., 5]) * B[..., 4])[..., None] * y; return G(q) if G else q
    d = (lambda S, T, p: D(S / Rm + PI, T, p)) if D else None; x.setdefault('nmin', 14); return c.parche(F, TAU * Rm, L[-1], mat, d, k=k, wrap=True, uni=True, R=Rm, **x)


def lamina(c, Ra, g, mat, bis=0.0012, k=1.0, n=40, detras=0.4, **x):
    """A plate cut out round its middle: Ra(a) its edge, g thick, lying flat (y up), its middle at the origin. Its faces are painted flat, its edge apart."""
    R0 = float(np.mean(Ra(np.linspace(0, TAU, 90)))); G = lambda p: (lambda q: np.stack([p[..., 0] * q, p[..., 1] + g / 2, p[..., 2] * q], -1))((Ra(np.arctan2(p[..., 0], p[..., 2])) - bis) / (R0 - bis)); N = {'u': n + 24, 'f': n, 'm': 24, 'l': 14}
    c.rev([(R0 - bis, -g / 2), (R0, -g / 2 + bis), (R0, g / 2 - bis), (R0 - bis, g / 2)], mat, None, lambda p, a, y, r: (lambda q: np.stack([np.sin(a) * q, y, np.cos(a) * q], -1))(Ra(a) - R0 + r), k=k, nmin=n, nmax=N, pie=False, **x); c.disco(R0 - bis, mat, G=G, k=k, pie=False, lados=N, **x); con(c, pon(0, 0, 0, 0, 0, PI), lambda: c.disco(R0 - bis, mat, G=G, k=k * detras, pie=False, lados=N, **x))


def aro(c, R, r, mat, plano='y', n=20, **x): a = np.arange(n) / n * TAU; q = {'y': (R * np.sin(a), 0 * a, R * np.cos(a)), 'z': (R * np.sin(a), R * np.cos(a), 0 * a), 'x': (0 * a, R * np.sin(a), R * np.cos(a))}[plano]; return c.tubo(np.stack(q, -1), r, mat, cerrado=True, sub=5, **x)


def con(c, T, f):
    """f() with everything it makes placed by T."""
    T0 = c.T; c.T = T0 @ T; f(); c.T = T0


# ───────── plates and bowls ─────────
AZ, AZ2, VE, VE2, AM, NA, MA, BLA = (28, 60, 136, 255), (86, 130, 196, 255), (56, 116, 74, 255), (122, 168, 104, 255), (216, 160, 42, 255), (202, 98, 32, 255), (88, 54, 92, 255), (244, 238, 222, 255)


def pinta_plato(i):
    def f(d, s):
        q = s / 2; P = lambda r, a: (q + r * s * math.cos(a), q - r * s * math.sin(a)); O = lambda x, y, r, c: d.ellipse((x - r * s, y - r * s, x + r * s, y + r * s), fill=c); ring = lambda r, w, c: d.ellipse((q - r * s, q - r * s, q + r * s, q + r * s), outline=c, width=max(1, int(w * s))); ln = lambda pts, c, w: d.line(pts, fill=c, width=max(1, int(w * s)), joint='curve')
        def hoja(x, y, a, l, an, c, c2=None):
            t = np.linspace(0, PI, 14); u, v = l * (1 - np.cos(t)) / 2, an * np.sin(t) ** 1.2; d.polygon([(x + s * (uu * math.cos(a) - vv * math.sin(a)), y - s * (uu * math.sin(a) + vv * math.cos(a))) for uu, vv in list(zip(u, v)) + list(zip(u[::-1], -v[::-1]))], fill=c)
            if c2: ln([(x, y), (x + s * l * 0.85 * math.cos(a), y - s * l * 0.85 * math.sin(a))], c2, 0.004)
        def flor(x, y, r, c, c2, n=8):
            for j in range(n): hoja(x, y, j * TAU / n, r, r * 0.27, c)
            O(x, y, r * 0.3, c2)
        ring(0.478, 0.022, (AZ, VE, AZ, NA, VE, AZ)[i]); ring(0.445, 0.005, (AM, AZ, AZ, VE, NA, AM)[i]); ring(0.335, 0.006, AZ); ring(0.322, 0.003, AZ)
        if i == 0: # carnations on a branch, leaves all round the rim
            for k in range(24): x, y = P(0.39, k * TAU / 24); hoja(x, y, k * TAU / 24 + 1.05, 0.055, 0.013, VE if k % 2 else AZ)
            for a, l in ((1.57, 0.2), (0.75, 0.17), (2.4, 0.17), (3.6, 0.15), (5.7, 0.15)):
                ln([(q, q + 0.06 * s), P(l, a)], VE, 0.009); x, y = P(l * 0.55, a); hoja(x, y, a + 0.8, 0.07, 0.016, VE, VE2); hoja(x, y, a - 0.8, 0.07, 0.016, VE, VE2); x, y = P(l + 0.02, a)
                for j in range(9): hoja(x, y, a + (j - 4) * 0.32, 0.075, 0.017, NA if j % 2 else AM)
                O(x, y, 0.022, AZ)
        elif i == 1: # a bird among leaves
            for k in range(16): a = k * TAU / 16; x, y = P(0.39, a); flor(x, y, 0.03, AZ, AM, 5); x, y = P(0.39, a + TAU / 32); hoja(x, y, a + 1.7, 0.04, 0.01, VE)
            hoja(q - 0.17 * s, q - 0.02 * s, -0.25, 0.3, 0.085, AZ); hoja(q - 0.02 * s, q - 0.045 * s, 0.0, 0.17, 0.05, AZ2); O(q + 0.12 * s, q - 0.075 * s, 0.052, AZ); d.polygon([(q + 0.165 * s, q - 0.09 * s), (q + 0.225 * s, q - 0.07 * s), (q + 0.165 * s, q - 0.055 * s)], fill=AM); O(q + 0.13 * s, q - 0.085 * s, 0.012, BLA); O(q + 0.13 * s, q - 0.085 * s, 0.006, (20, 20, 40, 255))
            for j in range(4): hoja(q - 0.15 * s, q - 0.01 * s, PI + 0.35 - j * 0.24, 0.12, 0.018, (AZ, NA, AZ2, VE)[j])
            for j in range(5): hoja(q + (0.035 * j - 0.09) * s, q, -0.5, 0.045, 0.012, BLA)
            for e in (-1, 1): ln([(q + e * 0.02 * s, q + 0.06 * s), (q + e * 0.03 * s, q + 0.13 * s)], NA, 0.007)
            ln([(q - 0.22 * s, q + 0.135 * s), (q + 0.22 * s, q + 0.13 * s)], VE, 0.011); [hoja(q + x * s, q + 0.133 * s, a, 0.075, 0.017, VE, VE2) for x, a in ((-0.17, 0.9), (-0.12, -1), (-0.03, -0.9), (0.06, -1.1), (0.13, 0.8), (0.17, -0.8))]
        elif i == 2: # star of eight
            for k in range(32): a = k * TAU / 32; d.polygon([P(0.345, a - 0.09), P(0.43, a), P(0.345, a + 0.09)], fill=AZ if k % 2 else AM)
            for k in range(8): a = k * PI / 4; d.polygon([P(0.0, a), P(0.17, a - 0.39), P(0.305, a), P(0.17, a + 0.39)], fill=AZ if k % 2 else VE); ln([P(0.02, a), P(0.28, a)], BLA, 0.006); O(*P(0.245, a + PI / 8), 0.017, NA)
            O(q, q, 0.075, AM); O(q, q, 0.055, AZ); O(q, q, 0.026, BLA)
        elif i == 3: # a fish and its waves
            for k in range(20): a = k * TAU / 20; x, y = P(0.39, a); ln([(x + 0.022 * s * math.cos(w + a), y - 0.022 * s * math.sin(w + a)) for w in np.linspace(0, PI * 1.5, 12)], AZ, 0.008)
            hoja(q - 0.22 * s, q, 0, 0.36, 0.095, NA); hoja(q - 0.2 * s, q - 0.004 * s, 0.03, 0.31, 0.05, AM); d.polygon([(q + 0.1 * s, q), (q + 0.23 * s, q - 0.095 * s), (q + 0.19 * s, q), (q + 0.23 * s, q + 0.095 * s)], fill=AZ); hoja(q - 0.06 * s, q - 0.075 * s, 0.5, 0.12, 0.022, AZ); hoja(q - 0.04 * s, q + 0.08 * s, -0.6, 0.09, 0.02, AZ); O(q - 0.145 * s, q - 0.022 * s, 0.017, BLA); O(q - 0.145 * s, q - 0.022 * s, 0.009, (24, 24, 44, 255))
            for j in range(5):
                for w in range(-2, 3): x, y = q + (-0.085 + j * 0.038) * s, q + w * 0.026 * s; d.arc((x - 0.016 * s, y - 0.016 * s, x + 0.016 * s, y + 0.016 * s), -80, 80, fill=AZ, width=int(0.004 * s))
            for y0 in (0.17, 0.21, -0.19): ln([(q + x * s, q + (y0 + 0.012 * math.sin(x * 60)) * s) for x in np.linspace(-0.17, 0.17, 40)], AZ2, 0.008)
        elif i == 4: # a hare that runs under a tree
            for k in range(18): a = k * TAU / 18; hoja(*P(0.385, a), a + PI / 2 + 0.5, 0.07, 0.014, VE, VE2); O(*P(0.415, a + 0.08), 0.009, NA)
            hoja(q - 0.16 * s, q + 0.06 * s, 0.16, 0.29, 0.068, AZ); O(q + 0.13 * s, q - 0.01 * s, 0.042, AZ); hoja(q + 0.12 * s, q - 0.03 * s, 2.5, 0.13, 0.019, AZ); hoja(q + 0.125 * s, q - 0.03 * s, 2.15, 0.12, 0.016, AZ2); O(q + 0.142 * s, q - 0.018 * s, 0.009, BLA); O(q - 0.165 * s, q + 0.035 * s, 0.022, BLA); O(q - 0.165 * s, q + 0.035 * s, 0.013, AZ2)
            for x0, y0, a in ((-0.1, 0.085, 3.7), (-0.07, 0.09, 4.1), (0.07, 0.05, 5.6), (0.09, 0.045, 5.95)): hoja(q + x0 * s, q + y0 * s, a, 0.14, 0.017, AZ)
            ln([(q - 0.05 * s, q + 0.17 * s), (q - 0.06 * s, q - 0.05 * s), (q - 0.03 * s, q - 0.17 * s)], MA, 0.013); [flor(q + x * s, q + y * s, r, VE, VE2, 7) for x, y, r in ((-0.12, -0.14, 0.075), (0.0, -0.2, 0.08), (0.1, -0.15, 0.065), (-0.05, -0.1, 0.06))]; ln([(q - 0.24 * s, q + 0.18 * s), (q, q + 0.165 * s), (q + 0.24 * s, q + 0.18 * s)], VE, 0.014); [hoja(q + x * s, q + 0.175 * s, 1.2 + 0.5 * math.sin(x * 50), 0.05, 0.008, VE) for x in np.linspace(-0.2, 0.2, 11)]
        else: # a boat with its sail
            for k in range(14): a = k * TAU / 14; ln([P(0.35, a), P(0.42, a + 0.11), P(0.35, a + 0.22), P(0.42, a + 0.33)], AZ, 0.008); O(*P(0.365, a + 0.33), 0.012, AM)
            d.polygon([(q - 0.2 * s, q + 0.06 * s), (q + 0.21 * s, q + 0.045 * s), (q + 0.14 * s, q + 0.125 * s), (q - 0.13 * s, q + 0.13 * s)], fill=MA); ln([(q - 0.19 * s, q + 0.075 * s), (q + 0.19 * s, q + 0.062 * s)], AM, 0.009); ln([(q, q + 0.06 * s), (q, q - 0.24 * s)], MA, 0.012); d.polygon([(q + 0.012 * s, q - 0.23 * s), (q + 0.17 * s, q + 0.02 * s), (q + 0.012 * s, q + 0.03 * s)], fill=AZ2); d.polygon([(q - 0.012 * s, q - 0.2 * s), (q - 0.14 * s, q + 0.02 * s), (q - 0.012 * s, q + 0.035 * s)], fill=AM); d.polygon([(q, q - 0.24 * s), (q + 0.075 * s, q - 0.265 * s), (q, q - 0.29 * s)], fill=NA)
            for y0 in (0.165, 0.2, 0.235): ln([(q + x * s, q + (y0 + 0.011 * math.sin(x * 55 + y0 * 90)) * s) for x in np.linspace(-0.22 + (y0 - 0.16), 0.22 - (y0 - 0.16), 44)], AZ, 0.009)
            for x, y in ((-0.17, -0.14), (0.2, -0.13)): ln([(q + (x - 0.03) * s, q + (y - 0.012) * s), (q + x * s, q + y * s), (q + (x + 0.03) * s, q + (y - 0.014) * s)], AZ, 0.007)
    return f


def vidriado(dib, pie_=0.001, base_=(240, 235, 220)):
    """White tin glaze with a picture on the faces that look up (dib(x, -z)); bare clay on the foot ring."""
    def v(k):
        x, z = k.P[..., 0], k.P[..., 2]; w = 0.0011 * fbm(k.L, 55, 3); C, al = dib(x + w, -z + w * 0.7); b, f = fbm(k.L, 80, 3), fbm(k.L, 300, 2); ar = sst(0.0, 0.3, k.N[..., 1]); return sst(pie_ * 0.2, pie_, k.P[..., 1]), mix(V_(base_) + 0 * C, C, al * ar * np.clip(0.86 + 0.26 * b + 0.12 * f, 0.3, 1))
    return v


def plato(i):
    c = Cosa(f'plato{i}', 1250, 0.9); m = barro((206, 138, 96), (160, 98, 66), 0.3, vidrio=vidriado(cuadrito(pinta_plato(i), 0.32))); P, _ = camino([(0, 0.0098), (0.05, 0.0099), (0.08, 0.0106), (0.096, 0.0127), (0.112, 0.0187), (0.15, 0.0298), (0.1565, 0.0313)]); y = lambda r: np.interp(r, P[:, 0], P[:, 1]); wob = lambda a, r: 0.0012 * np.sin(2 * a + i) * (r / 0.16) ** 2 + 0.0004 * np.sin(5 * a + 2 * i) * (r / 0.16) ** 2
    c.sem = 5 + i; c.disco(0.1565, m, lambda p: 0.00016 * np.sin(np.hypot(p[..., 0], p[..., 2]) * 900) + 0.00022 * fbm(p, 26, 3), lambda p: (lambda r, a: np.stack([p[..., 0], y(r) + wob(a, r), p[..., 2]], -1))(np.hypot(p[..., 0], p[..., 2]), np.arctan2(p[..., 0], p[..., 2])), pie=False, rr={'u': (0.95, 0.83, 0.72, 0.66, 0.61, 0.55, 0.48, 0.25), 'f': (0.94, 0.72, 0.61, 0.5), 'm': (0.71, 0.55), 'l': (0.6,)})
    c.sem = 25 + i; c.rev([(0, 0.0065), (0.05, 0.0065), (0.068, 0.0045), (0.0705, 0, 0.0012), (0.078, 0, 0.0012), (0.082, 0.005), (0.115, 0.013), (0.15, 0.0245), (0.1575, 0.0272), (0.16, 0.0295), (0.1585, 0.0314), (0.1565, 0.0313)], m, None, lambda p, a, yy, r: np.stack([p[..., 0], yy + wob(a, r), p[..., 2]], -1), nmin=48, k=0.5, pie=False); return c


def cuenco(v):
    """A bowl, 0.17 across and 0.078 high: 0 white with blue bands, 1 white dipped in green, 2 honey."""
    c = Cosa(f'cuenco{v}', 1200, 0.8); c.sem = 41 + v; h = 0.078
    def vid(k):
        y = k.P[..., 1]; a = np.arctan2(k.P[..., 0], k.P[..., 2]); b, f = fbm(k.L, 70, 3), fbm(k.L, 300, 2); C = V(240, 235, 220) + 0 * k.L; r = np.hypot(k.P[..., 0], k.P[..., 2]); out = k.x['fuera'](k.T); ba = lambda y0, w: gau(y - y0 - 0.0008 * b, w)
        if v == 0: # three bands and a row of petals outside; a flower at the bottom inside
            q = np.mod(a, TAU / 12) - TAU / 24; pet = sst(1.0, 0.8, np.hypot(q * r / 0.0082, (y - 0.047) / 0.0125)); C = mix(C, V(*AZ[:3]), np.clip(ba(0.07, 0.0016) + ba(0.0655, 0.0008) + ba(0.0295, 0.0013), 0, 1) * (0.8 + 0.3 * b)); C = mix(C, V(*AZ2[:3]), pet * out * (0.8 + 0.4 * b)); C = mix(C, V(*NA[:3]), sst(1.0, 0.7, np.hypot(q * r / 0.0024, (y - 0.047) / 0.0075)) * out); n = sst(0.0, 0.006, 0.026 * np.abs(np.cos(a * 4)) ** 0.6 - r); C = mix(C, V(*AZ[:3]), n * (1 - out)); C = mix(C, V(*AM[:3]), sst(0.007, 0.006, r) * (1 - out))
        elif v == 1: ch = 0.05 + 0.008 * np.sin(a * 3 + 1) + 0.006 * np.sin(a * 7) - 0.016 * np.maximum(0, np.cos(a * 5 + 0.7)) ** 8; k2 = sst(ch - 0.002, ch + 0.002, y); C = mix(C, mix(V(46, 104, 66), V(104, 152, 84), np.clip(0.4 + 0.6 * b, 0, 1)), k2 * (0.85 + 0.15 * f))
        else: C = mix(V(150, 88, 34) + 0 * C, V(196, 128, 52), np.clip(0.5 + 0.7 * b, 0, 1)); C = mix(C, V(236, 206, 140), np.clip(ba(0.06, 0.0018) + gau(np.mod(a * 14 / TAU, 1) - 0.5, 0.14) * ba(0.05, 0.0034), 0, 1) * out)
        return sst(0.0125, 0.0145, y + 0.0015 * b) if v else sst(0.003, 0.0045, y), C
    p = [(0, 0.004), (0.026, 0.004), (0.029, 0, 0.001), (0.035, 0, 0.001), (0.0365, 0.006), (0.05, 0.0145), (0.068, 0.034), (0.08, 0.06), (0.0843, 0.0745), (0.0838, h), (0.0815, 0.0777), (0.0795, 0.0735), (0.0745, 0.058), (0.062, 0.034), (0.044, 0.0175), (0.024, 0.0115), (0, 0.0105)]; L = camino(p); lb = L[1][int(np.argmax(L[0][:, 1]))]
    c.rev(p, barro((206, 138, 96), (158, 96, 64), 0.3, vidrio=vid), lambda a, l, r, y, P: 0.00025 * np.sin(y * 700 + 0.5 * np.sin(a)) + 0.0002 * fbm(P, 30, 3), lambda p, a, y, r: np.stack([p[..., 0] * (1 + 0.006 * np.sin(2 * a)), y + 0.0011 * np.sin(2 * a + v) * (y / h) ** 2, p[..., 2]], -1), nmin=40, nmax={'u': 56, 'f': 40, 'm': 18, 'l': 11}, fuera=lambda T: 1 - sst(lb - 0.001, lb + 0.001, T)); return c


# ───────── books ─────────
def libro(v):
    """A bound book standing on its foot, its back to +z, the middle of its thickness at x 0."""
    w, h, t = ((0.155, 0.225, 0.034), (0.17, 0.25, 0.046), (0.135, 0.195, 0.026), (0.16, 0.235, 0.04))[v]; col = ((118, 38, 30), (46, 62, 92), (62, 78, 52), (112, 74, 42))[v]; c = Cosa(f'libro{v}', 1400, 0.8); n = (5, 4, 3, 5)[v]; g = 0.0028; zs = w / 2 - 0.004; ban = [h * (i + 1) / (n + 1) for i in range(n)]; y1 = (ban[-1] + ban[-2]) / 2
    def oro(k):
        if k.x.get('lomo'):
            y, X = k.P[..., 1], np.abs(k.P[..., 0]); q = sum(gau(y - b - s * 0.0062, 0.0006) for b in ban for s in (-1, 1)) + gau(y - 0.006, 0.0006) + gau(y - h + 0.006, 0.0006); e = sum(gau(np.hypot(X, y - (a + b) / 2) - 0.0052, 0.0006) + (np.hypot(X, y - (a + b) / 2) < 0.0018) for a, b in zip(ban[:-2], ban[1:-1])); r = np.zeros(y.shape)
            for j, W in enumerate((0.0078, 0.0058, 0.0068)): yy = y1 + (1 - j) * 0.0058; m = (np.abs(y - yy) < 0.0017) * (X < W); r = np.maximum(r, m * (np.sin(k.P[..., 0] * 3300 + j * 2) > -0.35))      # three lines of a title, too small to read
            return q + e + r
        x, y = np.abs(k.L0[..., 0]), np.abs(k.L0[..., 1]); q = np.maximum(x - w / 2 + 0.005, y - h / 2); return (gau(q + 0.012, 0.0006) + 0.8 * gau(q + 0.0155, 0.0004)) * (v != 2) + sst(0.0022, 0.0016, np.abs(np.hypot(x - w / 2 + 0.03, y - h / 2 + 0.026) - 0.006)) * (v % 2)
    m = cuero(col, oro=oro); G = lambda p: np.stack([p[..., 0], p[..., 1], p[..., 2] - 0.0012 * (p[..., 0] / (w / 2)) ** 2 * (p[..., 1] / (h / 2)) ** 2], -1)
    for s in (-1, 1): c.sem = 5 + v * 7 + s; con(c, pon(s * (t / 2 - g / 2), h / 2, -0.003, 0, s * PI / 2), lambda: c.tabla(w - 0.01, h, g, m, r=0.0011, nx={'u': 4, 'f': 2, 'm': 1, 'l': 1}, detras=0.35, G=G))
    R = t / 2; F = lambda S, T: (lambda a: np.stack([np.sin(a) * R * 1.01, np.clip(T, 0, h), zs - 0.003 + np.cos(a) * 0.0095 + 0.0002], -1))((S / (R * PI) - 0.5) * PI * 1.08); c.sem = 9 + v; c.parche(F, R * PI, h, m, lambda S, T, p: sum(0.0021 * np.sqrt(np.maximum(0, 1 - ((T - b) / 0.0036) ** 2)) for b in ban) - 0.0012 * gau(np.abs(S - R * PI / 2) - R * PI * 0.47, 0.002) + 0.0005 * sst(0.004, 0, np.minimum(T, h - T)), lomo=1)
    c.sem = 21 + v; con(c, pon(0, h / 2, -0.0035, 0, PI / 2, 0), lambda: c.tabla(w - 0.013, h - 0.008, t - 2 * g + 0.0002, hojas, r=0.0008, nx={'u': 2, 'f': 1, 'm': 1, 'l': 1}, detras=0.05)); return c


def libroA():
    """An open book, lying, 0.32 x 0.225, its lines along x."""
    c = Cosa('libroA', 1500, 0.8); W, H_ = 0.148, 0.218; al = lambda x: (lambda u: 0.0045 + 0.0235 * (1 - np.exp(-u * 11)) * (1 - 0.5 * u ** 1.6))(np.abs(x) / W); xs = np.linspace(-W, W, 401); L = np.r_[0, np.cumsum(np.hypot(np.diff(xs), np.diff(al(xs))))]; g = R_(9); pal = [np.cumsum(g.uniform(0.004, 0.013, 24)) for _ in range(68)]
    def pag(k):
        x, y = k.L0[..., 0], -k.L0[..., 2]; a, b = fbm(k.L, 22, 4), fbm(k.L, 260, 3); C = V(232, 218, 184) * (0.97 + 0.05 * a + 0.04 * b)[..., None]; C = mix(C, V(176, 138, 88), np.clip(0.5 * sst(0.1, 0.8, a) + 0.55 * sst(0.02, 0.0, np.minimum(W - np.abs(x), H_ / 2 - np.abs(y))) * (0.7 + 0.5 * a), 0, 0.8)); lado = (x > 0).astype(int); u = np.where(x > 0, x - 0.019, x + W - 0.013); f = (H_ / 2 - 0.022 - y) / 0.0062; n = np.floor(f).astype(int); ok = (n >= 0) & (n < 28) & (u > 0) & (u < 0.113); T = np.zeros(x.shape)
        for j in range(28):
            for l in (0, 1): q = ok & (n == j) & (lado == l); w = pal[j + 34 * l]; i = np.searchsorted(w, u[q]); e = np.where(i < len(w), w[np.minimum(i, len(w) - 1)] - u[q], 1); T[q] = (e > 0.0012) * (np.abs(f[q] - n[q] - 0.5) < 0.2 + 0.1 * (np.sin(u[q] * 5200 + j * 7) > 0.55)) * (np.sin(u[q] * 3900 + j) > -0.55) * ((u[q] < 0.113) if (j % 9) != 8 else (u[q] < 0.05))
        cap = (lado == 1) & (u > -0.001) & (u < 0.017) & (n >= 0) & (n < 3); T = T * (1 - cap); C = mix(C, V(46, 36, 30), np.clip(T * (0.8 + 0.25 * b), 0, 1)); C = mix(C, V(150, 40, 32), cap * (np.abs(np.hypot(u - 0.008, (f - 1.5) * 0.0062) - 0.0055) < 0.0013) + cap * (np.maximum(np.abs(u - 0.008), np.abs(f - 1.5) * 0.0062) > 0.0077)); return mix(C, V(70, 48, 32), 0.75 * hondo(k, 0.9, 0.35) + 0.4 * gau(x, 0.004)), 0.93 + 0 * a, 0 * a, 0.0001 * a
    c.sem = 3; F = lambda S, T: (lambda x: np.stack([x, al(x) + 0.0012 * np.sin(x * 40 + T * 20) * (np.abs(x) / W) ** 2, H_ / 2 - T], -1))(np.interp(S, L, xs)); c.parche(F, L[-1], H_, pag, k=1.0, pie=False)
    for s in (-1, 1): # the edges of the pages, three sides of each half
        c.sem += 1; yy = lambda T, x: T * (al(x) - 0.002) + 0.002; mat = lambda k: (lambda q, a: (mix(V(222, 204, 166) * (0.86 + 0.26 * q + 0.06 * a)[..., None], V(120, 90, 58), 0.6 * hondo(k, 0.85, 0.25)), 0.95 + 0 * a, 0 * a, 0.0002 * q))(fbm(P3(k.P[..., 1] * 1500, k.P[..., 0] * 7, k.P[..., 2] * 7), 1, 3), fbm(k.L, 30, 3))
        c.parche(lambda S, T, s=s: np.stack([np.full(np.shape(S), s * W), yy(T / 0.02, np.full(np.shape(S), W)), s * (H_ / 2 - S)], -1), H_, 0.02, mat, pie=False, k=0.8)
        c.parche(lambda S, T, s=s: (lambda x: np.stack([s * x, yy(T / 0.028, x), np.full(np.shape(S), s * H_ / 2)], -1))(S - W), 2 * W, 0.028, mat, pie=False, k=0.8)
    c.sem = 8; con(c, pon(0, 0.0016, 0, -PI / 2), lambda: c.tabla(0.318, 0.228, 0.0032, cuero((84, 50, 32)), r=0.0012, detras=0.1, nx={'u': 2, 'f': 1, 'm': 1, 'l': 1})); return c


# ───────── rugs, in pieces that repeat: the game sews them together and lays them on the ground ─────────
def lana(color):
    """Wool woven in ribs along x, one thread over another; color(c) -> its colour (0..255)."""
    def m(k):
        x, z = k.L0[..., 0], k.L0[..., 2]; f = z / 0.0042; n = np.floor(f); q = f - n; hv = np.sqrt(np.maximum(0, 1 - (2 * q - 1) ** 2)); b = np.mod(x / 0.0058 + 0.5 * n, 1); pu = np.sqrt(np.maximum(0, 1 - (2 * b - 1) ** 2)); fib = fbm(P3(x * 420, z * 1300 + n * 3, k.sem), 1, 3); a, d = fbm(k.L, 9, 4), H(n, 3 + k.sem); C = color(k) * (0.62 + 0.3 * hv + 0.12 * pu + 0.17 * fib + 0.07 * a + 0.08 * (d - 0.5))[..., None]; C = mix(C, V(150, 128, 100) * (0.8 + 0.3 * fib)[..., None], 0.25 * sst(0.2, 0.8, fbm(k.L, 14, 4))); return np.clip(C, 0, 246), 0.97 + 0 * a, 0 * a, 0.0009 * hv + 0.0005 * pu * hv + 0.0002 * fib
    return m


RO, MR, CR, OC, VR, NG = V(140, 40, 36), V(42, 52, 84), V(224, 206, 168), V(204, 144, 58), V(62, 92, 72), V(48, 34, 36)
PASO = 0.0079      # one step of the pattern


def dibujo(f):
    """f(i, j) on the steps of the pattern, i and j counted from the middle of the piece -> a colour's number."""
    PAL = np.stack([RO, MR, CR, OC, VR, NG]); return lambda k: PAL[f(np.round(k.L0[..., 0] / PASO + 1e-6 + 0.5) - 0.5, np.round(k.L0[..., 2] / PASO + 0.5) - 0.5).astype(int)]


def campo(i, j): # a star of eight on a lozenge, and a quarter of a small lozenge at each corner
    a, b = np.abs(i), np.abs(j); d, m = a + b, np.maximum(a, b); o = np.zeros(i.shape); o[d < 19] = 1; o[d < 17] = 2; o[d < 15] = 1; st = np.minimum(np.maximum(m, d * 0.707), np.maximum(m * 1.0, 0)); star = (m < 7) & (np.abs(a - b) < 7) | ((d < 10)); o[star] = 3; o[(m < 5) & (d < 8)] = 0; o[(m < 3) & (d < 4)] = 2; o[(np.minimum(a, b) < 1) & (d > 9) & (d < 14)] = 2; e = (20 - a) + (20 - b); o[e < 11] = 4; o[e < 8] = 2; o[e < 5] = 3; o[e < 2.5] = 1; o[(np.abs(d - 23) < 0.6) & (np.mod(a, 4) < 2) & (e > 12)] = 3; return o


def cenefa(i, j): # hooks between two lines; j -10..10 from the field outwards, 40 steps long
    b = j; o = np.full(i.shape, 1.0); w = np.mod(i + 20, 10) - 5; z = np.abs(w); tri = z * 1.4 < (b + 6.5); o[(np.abs(b) < 6)] = np.where(tri, 3, 1)[np.abs(b) < 6]; u = (np.abs(b - 1.5) < 2.4) & (z < 1.6); o[u] = 0; o[(np.abs(b) >= 6) & (np.abs(b) < 7)] = 2; o[(np.abs(b) >= 7) & (np.abs(b) < 8)] = 5; o[np.abs(b) >= 8] = 0; k = (np.abs(b) >= 8) & (np.mod(i, 4) < 2) & (np.abs(b) < 9); o[k] = 2; return o


def esquina(i, j): a, b = np.abs(i), np.abs(j); m = np.maximum(a, b); d = a + b; o = np.full(i.shape, 0.0); o[m < 8] = 5; o[m < 7] = 2; o[m < 6] = 1; o[d < 6] = 3; o[d < 3.5] = 0; return o


def tapete(nombre, w, d, mat, k=950): c = Cosa(nombre, k, 1, False); c.sem = len(nombre) + ord(nombre[-1]); n = {'u': (max(2, round(w / 0.045)), max(2, round(d / 0.045))), 'f': (max(2, round(w / 0.07)), max(2, round(d / 0.07))), 'm': (max(1, round(w / 0.16)), max(1, round(d / 0.16))), 'l': (1, 1)}; c.parche(lambda S, T: np.stack([S - w / 2, 0 * S, d / 2 - T], -1), w, d, mat, ns={q: list(np.linspace(0, w, a + 1)) for q, (a, b) in n.items()}, nt={q: list(np.linspace(0, d, b + 1)) for q, (a, b) in n.items()}, pie=False); return c


def alfombra():
    """tapC the field (0.316 x 0.316), tapB its border (0.316 x 0.158, the outer side to +z), tapE a corner; tapJ a rag rug, 0.475 x 0.316; orillo a finger of overcast edge, 0.158 long along x; fleco a hand of fringe, 0.158 wide along z, that starts at x 0."""
    L = 40 * PASO; g = R_(5); fr = []
    COL = [V(58, 84, 128), V(224, 210, 178), V(150, 44, 44), V(210, 160, 74), V(88, 116, 92), V(196, 120, 84), V(116, 78, 104), V(232, 224, 204)]; w0 = 0
    while w0 < 0.475 - 0.02: w1 = g.choice([0.012, 0.02, 0.03, 0.045]); fr.append((w0, int(g.integers(8)))); w0 += w1
    ini = np.array([a for a, _ in fr]); cu = np.array([b for _, b in fr])
    def jar(k): x, z = k.L0[..., 0] + 0.2375, k.L0[..., 2]; u = np.mod(x + 0.0016 * np.sin(z * TAU / 0.316 * 5) + 0.001 * np.sin(z * TAU / 0.316 * 13), 0.475); i = np.searchsorted(ini, u, 'right') - 1; C = np.stack(COL)[cu[i]]; mota = H(np.floor(z / 0.0105) + 13 * np.floor(x / 0.0042), 2); return mix(C, np.stack(COL)[(cu[i] + 1 + (mota * 6).astype(int)) % 8], 0.55 * (mota > 0.72))
    def trapo(k): # rags beaten together: the ribs run along z
        x, z = k.L0[..., 0], k.L0[..., 2]; f = x / 0.0068; n = np.floor(f); q = f - n; hv = np.sqrt(np.maximum(0, 1 - (2 * q - 1) ** 2)); b = np.mod(z / 0.0088 + 0.5 * n, 1); pu = np.sqrt(np.maximum(0, 1 - (2 * b - 1) ** 2)); fib = fbm(P3(x * 1100 + n * 3, z * 260, k.sem), 1, 3); a = fbm(k.L, 9, 4); C = jar(k) * (0.6 + 0.3 * hv + 0.13 * pu + 0.16 * fib + 0.07 * a)[..., None]; C = mix(C, V(196, 184, 160), 0.7 * (1 - sst(0, 0.2, pu)) * hv); return np.clip(C, 0, 246), 0.97 + 0 * a, 0 * a, 0.0013 * hv + 0.0008 * pu * hv + 0.0002 * fib
    P = [tapete('tapC', L, L, lana(dibujo(campo))), tapete('tapB', L, L / 2, lana(dibujo(cenefa))), tapete('tapE', L / 2, L / 2, lana(dibujo(esquina))), tapete('tapJ', 0.475, 0.316, trapo)]
    o = Cosa('orillo', 1100, 1, False); o.sem = 3; o.tubo([(-L / 4, 0, 0), (0, 0, 0), (L / 4, 0, 0)], 0.0056, cuerda((124, 40, 38), 1, 0.007), D=torcido(1, 0.007, 0.25, 0.0056), caps=False, rb=0.0068, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}, nt={q: [0, L / 4, L / 2] for q in 'ufml'}); P.append(o)
    f = Cosa('fleco', 1500, 0.8, False); n = 11; hilo = cuerda((224, 206, 170), 2, 0.006)
    for i in range(n): # each a knot and three loose threads
        z = (i + 0.5) / n * L / 2 - L / 4 + g.uniform(-0.0015, 0.0015); f.sem = 5 + i; b = g.uniform(-0.009, 0.009); oc = 'l' if i % 2 else ''
        f.tubo([(-0.004, 0.0004, z), (0.004, 0.001, z), (0.009, 0.0014, z + b * 0.1), (0.014, 0.0004, z + b * 0.2)], [0.0016, 0.0021, 0.0036, 0.0018], hilo, rb=[0.0022, 0.0026, 0.0042, 0.0026], sub=4, k=1.1, nmax={'u': 7, 'f': 6, 'm': 4, 'l': 3}, ocul='ml')
        for q in (-1, 0, 1): l = g.uniform(0.056, 0.08); e, w = g.uniform(-0.004, 0.004), g.uniform(-0.004, 0.004); k = q * 0.0022; f.tubo([(0.011, 0.0004, z + b * 0.15 + k * 0.4), (l * 0.42, -0.0006, z + b * 0.6 + k + w), (l * 0.75, -0.0008, z + b + k * 1.3 - w * 0.5), (l, -0.0006, z + b + k * 1.6 + e)], [0.0012, 0.0013, 0.0012, 0.0008], hilo, rb=[0.0014, 0.0017, 0.0017, 0.0012] if q else [0.0016, 0.002, 0.002, 0.0013], sub=4, nmax={'u': 5, 'f': 4, 'm': 3, 'l': 3}, nt={'u': list(np.linspace(0, l - 0.0105, 7)), 'f': list(np.linspace(0, l - 0.0105, 5)), 'm': [0, 0.03, l - 0.011], 'l': [0, l - 0.011]}, ocul='ml' if q else oc)
    P.append(f); return P


# ───────── the fruit stall ─────────
def limon():
    """A lemon, 0.085 across, lying along y from the origin, 0.122 long."""
    c = Cosa('limon', 1300, 0.8, False); pr = [(0, 0.0), (0.004, 0.0004), (0.0065, 0.003), (0.012, 0.0075), (0.026, 0.0165), (0.0375, 0.03), (0.0425, 0.049), (0.0425, 0.064), (0.0385, 0.08), (0.029, 0.0965), (0.0165, 0.1075), (0.0095, 0.1135), (0.0065, 0.119), (0.003, 0.1222), (0, 0.1225)]; c.sem = 3
    def m(k): _, r, me, h = piel((240, 206, 48), 0.35)(k); p = k.L; C = V(240, 196, 40) * (1 + 0.1 * fbm(p, 30, 3))[..., None]; C = mix(C, V(188, 186, 60), np.clip(0.6 * sst(0.1, 0.8, fbm(p, 14, 3)) + 0.5 * gau(k.L0[..., 1] - 0.122, 0.016), 0, 1)); C = mix(C, V(206, 158, 30), 0.35 * (h < -0.00012)); C = mix(C, V(140, 100, 44), 0.45 * sst(0.62, 0.8, fbm(p, 110, 3))); return C, r, me, h * 1.2
    c.rev(pr, m, None, lambda p, a, y, r: np.stack([p[..., 0] * (1 + 0.03 * np.sin(2 * a + 1) + 0.012 * np.sin(5 * a)), y, p[..., 2] * (1 + 0.025 * np.sin(3 * a))], -1), nmin=32, nmax={'u': 44, 'f': 32, 'm': 14, 'l': 7}, pie=False); return c


def cajaF():
    """The tray of the fruit stall, 0.5 x 0.17 x 0.38, open."""
    c = Cosa('cajaF', 720, 1.2); r = R_(5); w, h, d, t = 0.5, 0.17, 0.38, 0.008; M = madera(*PINO, vieja=0.35, nudos=3); L = madera(*PINO2, vieja=0.45, nudos=1); c.sem = 3; f = plantilla('SEVILLA', 0.034)
    def tab(x, y, z, ry, l, a, g, m=M, rx=0, cl=(), nx=None, **k):
        c.sem += 1; al = r.normal(0, 0.002); T = pon(x, y, z, rx, ry) @ pon(0, 0, 0, r.normal(0, 0.005), r.normal(0, 0.004), r.normal(0, 0.005)); G = lambda p: np.stack([p[..., 0], p[..., 1], p[..., 2] + al * (1 - (p[..., 0] / (l / 2)) ** 2)], -1)
        def f_(): c.tabla(l, a, g, m, r=0.0014, G=G, detras=0.7, canto=0.8, nx=nx or {'u': 5, 'f': 3, 'm': 1, 'l': 1}, clavos=cl, **k); [E2.clavo(c, *q, g / 2 + 0.0002, 0.0032) for q in cl]
        con(c, T, f_)
    for s in (1, -1):
        for y, a in ((0.034, 0.062), (0.118, 0.07)): tab(0, y, s * (d / 2 + t / 2), 0 if s > 0 else PI, w + 0.004, a, t, cl=[(q * (w / 2 - 0.012) + r.normal(0, 0.002), j * a * 0.26) for q in (-1, 1) for j in (-1, 1)], **({'rotulo': lambda p: f(p[..., 0], p[..., 1])} if y > 0.1 else {}))
        tab(s * (w / 2 - 0.007), h * 0.47, 0, s * PI / 2, d - 0.002, h * 0.94, 0.013, L)
    for i in range(5): tab(0, 0.006, (i - 2) * d / 5, 0, w - 0.03, d / 5 - 0.005, 0.007, rx=-PI / 2, k=0.6, nx=BL)
    for x in (-1, 1):
        for z in (-1, 1): tab(x * (w / 2 - 0.026), h * 0.52, z * (d / 2 - 0.013), 0, 0.022, h * 1.04, 0.022, L, veta=1, caja=(h, 0.022, 0.022), nx=BL)
    return c


def balanza():
    """Brass scales, 0.4 high, a pan at x -0.17 and another at 0.17."""
    c = Cosa('balanza', 1300, 0.8); m = laton((206, 160, 78), 0.42, 0.2, 0.15, 240); c.sem = 4
    c.rev([(0, 0.004), (0.05, 0.004), (0.066, 0.0, 0.001), (0.071, 0.003, 0.001), (0.0715, 0.008), (0.066, 0.0125, 0.001), (0.052, 0.0135), (0.036, 0.019), (0.022, 0.03), (0.0165, 0.041), (0.021, 0.05), (0.0155, 0.058), (0.0115, 0.068), (0.0105, 0.12), (0.0115, 0.2), (0.0095, 0.3), (0.0145, 0.312), (0.0095, 0.323), (0.0085, 0.345), (0.012, 0.366), (0.006, 0.376), (0.0085, 0.386), (0.0055, 0.396), (0, 0.4)], m, nmin=28)
    c.sem = 5; c.tubo([(-0.17, 0.352, 0), (-0.12, 0.3535, 0), (-0.05, 0.3445, 0), (0, 0.342, 0), (0.05, 0.3385, 0), (0.12, 0.3335, 0), (0.17, 0.328, 0)], [0.0035, 0.0042, 0.0062, 0.0085, 0.0062, 0.0042, 0.0035], m, rb=[0.0028, 0.0032, 0.004, 0.005, 0.004, 0.0032, 0.0028], pie=False); c.tubo([(0, 0.335, 0.008), (0, 0.29, 0.009), (0, 0.25, 0.0085)], [0.0026, 0.0018, 0.0008], m, pie=False); con(c, pon(0, 0.342, 0, PI / 2), lambda: c.rev([(0, -0.0115), (0.007, -0.0105), (0.009, -0.008), (0.009, 0.008), (0.007, 0.0105), (0, 0.0115)], m, pie=False, nmin=16))
    for s in (-1, 1):
        x, y, ty = s * 0.17, 0.12 - s * 0.012, 0.34 - s * 0.012; c.sem = 7 + s; con(c, pon(x, y, 0), lambda: c.rev([(0, 0), (0.03, 0.0015), (0.058, 0.0085), (0.074, 0.0195), (0.0795, 0.026), (0.0812, 0.0275), (0.0795, 0.029), (0.0775, 0.027), (0.071, 0.0198), (0.056, 0.0098), (0.03, 0.0032), (0, 0.0018)], laton((206, 160, 78), 0.35, 0.15, 1.2, 95), pie=False, nmin=36)); c.tubo([(x, ty + 0.004, 0), (x + 0.004, ty - 0.004, 0), (x, ty - 0.012, 0), (x - 0.004, ty - 0.004, 0)], 0.0014, m, cerrado=True, pie=False, ocul='l', nmax={'u': 7, 'f': 5, 'm': 3, 'l': 3})
        for k in range(3): a = k * TAU / 3 + 0.4; c.tubo([(x, ty - 0.012, 0), (x + 0.038 * math.sin(a), y + 0.112, 0.038 * math.cos(a)), (x + 0.078 * math.sin(a), y + 0.028, 0.078 * math.cos(a))], 0.0017, m, D=lambda a_, T, p: 0.0009 * np.sin(T * TAU / 0.0064), pie=False, k=0.8, nmax={'u': 6, 'f': 5, 'm': 3, 'l': 3}, eco='cadena')
    return c


# ───────── keys ─────────
ARO = [lambda a: 1 + 0 * a, lambda a: 0.86 / np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))) ** 0.8, lambda a: 0.8 + 0.27 * np.abs(np.sin(1.5 * (a + PI / 2))), lambda a: 0.8 + 0.26 * np.abs(np.cos(2 * a)), lambda a: 1.12 / (np.abs(np.cos(a)) + np.abs(np.sin(a))) ** 0.85, lambda a: 0.9 + 0.17 * np.cos(2 * a) - 0.12 * np.sin(a), lambda a: 0.94 + 0.1 * np.cos(6 * a), lambda a: 1.05 - 0.2 * np.abs(np.sin(a))]


def llave(v):
    """An old key, 0.25 long, that hangs from the origin along -y, its bit to +x."""
    L = 0.25; r = 0.0375; c = Cosa(f'llave{v}', 1900, 0.55, False); m = [hierro(0.35, 0.6, (84, 80, 78), 210, 0.6), laton((176, 112, 62), 0.55, 0.35, 0.3, 240), hierro(0.62, 0.8, (76, 70, 66), 180, 0.3), laton((204, 160, 80), 0.4, 0.15, 0.1, 260), hierro(0.15, 0.3, (124, 124, 126), 260, 0.8), laton((158, 104, 60), 0.75, 0.5, 0.4, 220), hierro(0.48, 0.7, (70, 66, 66), 190, 0.45), laton((212, 170, 92), 0.3, 0.1, 0.1, 280)][v]; g = R_(v + 3); t = 0.0052 + 0.0008 * (v % 3); a = np.arange(28) / 28 * TAU; q = r * ARO[v](a); c.sem = v * 5 + 1; NT = {'u': 10, 'f': 8, 'm': 5, 'l': 3}
    c.tubo(np.stack([np.cos(a) * q, np.sin(a) * q - r, 0 * a], -1), t, m, cerrado=True, sub=4, rb=t * 0.8, nmax=NT); y0 = -2 * r * (0.96 if v not in (1, 4) else 1.0)
    if v in (2, 6): [c.tubo([(0, -r, 0), (r * 0.8 * math.cos(b), -r + r * 0.8 * math.sin(b), 0)], t * 0.6, m, sub=1, nmax=NT) for b in np.arange(3) * TAU / 3 + PI / 2]; con(c, pon(0, -r, 0), lambda: c.bola(t * 1.5, m, nmin=12, nmax={'u': 14, 'f': 12, 'm': 6, 'l': 4}))
    if v == 3: [c.tubo([(math.cos(b) * r * 0.42 + math.cos(e) * r * 0.24, -r + math.sin(b) * r * 0.42 + math.sin(e) * r * 0.24, 0) for e in np.arange(12) / 12 * TAU], t * 0.55, m, cerrado=True, sub=3, nmax=NT) for b in np.arange(4) * PI / 2 + PI / 4]
    R = t * (1.02 + 0.1 * (v % 2)); c.sem += 1; c.rev([(0, -L - 0.001), (R * 0.55, -L), (R * 0.8, -L + 0.002), (R * 0.72, -L + 0.006), (R, -L + 0.009), (R, -L + 0.012), (R, -L + 0.07), (R * 0.96, y0 - 0.037), (R * 0.97, y0 - 0.034), (R * 1.5, y0 - 0.031, 0.0006), (R * 1.55, y0 - 0.0275), (R * 1.05, y0 - 0.024), (R * 1.05, y0 - 0.0215), (R * 1.9, y0 - 0.0175), (R * 1.95, y0 - 0.0135), (R * 1.1, y0 - 0.0095), (R * 1.2, y0 - 0.004), (R * 1.55, y0 + 0.002), (R * 0.9, y0 + 0.006), (0, y0 + 0.007)], m, nmin=16, nmax={'u': 20, 'f': 16, 'm': 7, 'l': 4})
    W, Hh, th = 0.043 + 0.004 * (v % 3), 0.047, 0.0058; yb = -L + 0.012; c.sem += 1; con(c, pon(W * 0.21, yb + Hh / 2, 0), lambda: c.tabla(W * 0.42, Hh, th, m, r=0.0008, nx=BL))      # the bit: teeth of several lengths on a web
    for j, (b, h) in enumerate([(0, 0.27), (0.32, 0.13), (0.5, 0.17), (0.72, 0.28)]): l = W * g.uniform(0.62, 1.0) if j else W; con(c, pon(W * 0.3 + (l - W * 0.3) / 2, yb + Hh * (b + h / 2), 0), lambda: c.tabla(l - W * 0.3, Hh * h, th * 0.96, m, r=0.0008, nx=BL))
    if v % 2: con(c, pon(W * 0.97, yb + Hh * 0.5, 0), lambda: c.tabla(0.005, Hh, th * 1.1, m, r=0.0009, nx=BL))
    return c


LETRA = {'L': [[(0, 5), (0, 0), (3, 0)]], 'A': [[(0, 0), (1.5, 5), (3, 0)], [(0.6, 1.8), (2.4, 1.8)]], 'V': [[(0, 5), (1.5, 0), (3, 5)]], 'I': [[(1.5, 0), (1.5, 5)]], 'S': [[(3, 5), (0, 5), (0, 2.6), (3, 2.6), (3, 0), (0, 0)]], 'E': [[(3, 5), (0, 5), (0, 0), (3, 0)], [(0, 2.6), (2.3, 2.6)]], 'B': [[(0, 0), (0, 5), (2.4, 5), (3, 3.9), (2.4, 2.6), (3, 1.3), (2.4, 0), (0, 0)], [(0, 2.6), (2.4, 2.6)]], 'R': [[(0, 0), (0, 5), (3, 5), (3, 2.6), (0, 2.6)], [(1.4, 2.6), (3, 0)]]}


def llaveGrande(v):
    """The big key, 0.3 m, along +y with its tip at the origin; 0 iron and bronze, 1 silver and gold. Its bit is made of letters."""
    c = Cosa(f'llaveG{v}', 2300, 0.45, False); A = [hierro(0.3, 0.7, (88, 84, 82), 240, 0.75), acero(1, 0.55, (212, 210, 204))][v]; Z = [laton((178, 116, 64), 0.5, 0.35, 0.25, 260), laton((226, 178, 84), 0.32, 0.05, 0.1, 260)][v]; c.sem = 3 + v
    c.rev([(0, 0), (0.0042, 0.0012), (0.0062, 0.006), (0.0066, 0.0085), (0.0066, 0.011), (0.0066, 0.074), (0.0067, 0.0765), (0.0105, 0.0785, 0.0005), (0.011, 0.0815), (0.0078, 0.0845), (0.0072, 0.0868), (0.0095, 0.0895), (0.0072, 0.092), (0.0078, 0.0945), (0.011, 0.0975), (0.0105, 0.1005, 0.0005), (0.0062, 0.1025), (0.0062, 0.105), (0.0062, 0.157), (0.0064, 0.16), (0.0102, 0.1665), (0.0116, 0.1705), (0.0112, 0.1755), (0.0074, 0.1795), (0.0082, 0.186), (0.0142, 0.1925), (0.0135, 0.1965), (0.0085, 0.2005), (0.0062, 0.206), (0.0055, 0.2105), (0, 0.211)], A, lambda a, l, r, y, P: -0.0007 * np.maximum(0, np.cos(a * 4 + y * 330)) ** 6 * sst(0.104, 0.108, y) * sst(0.158, 0.154, y), nmin=24)
    cy, R = 0.25, 0.044; n, off = (4, PI / 4) if v else (3, PI / 2); c.sem = 8; con(c, pon(0, cy, 0), lambda: aro(c, R, 0.0046, A, 'z', 28, rb=0.0058, D=lambda a, T, p: -0.0006 * np.maximum(0, np.cos(T / R * 36)) ** 8 * (np.cos(a) > 0)))
    for i in range(n): a = off + i * TAU / n; con(c, pon(math.cos(a) * 0.0228, cy + math.sin(a) * 0.0228, 0), lambda: aro(c, 0.0165 if v else 0.0182, 0.003, Z, 'z', 16)); con(c, pon(math.cos(a) * (R + 0.003), cy + math.sin(a) * (R + 0.003), 0, 0, 0, a - PI / 2), lambda: c.rev([(0.0052, -0.001), (0.0074, 0.0015), (0.0046, 0.004), (0.0058, 0.0066), (0.0034, 0.0105), (0, 0.0125)], A, nmin=14, k=1.2))
    con(c, pon(0, cy, 0, PI / 2), lambda: c.rev([(0, -0.0068), (0.0045, -0.006), (0.0088, -0.0025), (0.0088, 0.0025), (0.0045, 0.006), (0, 0.0068)], Z, lambda a, l, r, y, P: -0.0006 * np.maximum(0, np.cos(a * 4)) ** 4, nmin=20))
    G = lambda x, y, l, h, th, rz=0: con(c, pon(x, y, 0, 0, 0, rz), lambda: c.tabla(l, h, th, A, r=0.0007, nx=BL)); bx, u = 0.006, 0.0034
    for x, y, l, h in ((bx + 0.0012, 0.0405, 0.0055, 0.066), (bx + 0.035, 0.0405, 0.068, 0.0046), (bx + 0.035, 0.01, 0.068, 0.0042), (bx + 0.035, 0.071, 0.068, 0.0042)): G(x, y, l, h, 0.0082)
    for r, t in enumerate(('ABRE', 'SEVI') if v else ('LLAV', 'ISE')):
        for i, ch in enumerate(t):
            X, Y = bx + 0.006 + i * (0.0215 if len(t) < 4 else 0.0158), (0.0118 if r else 0.0425) + 0.004
            for tr in LETRA[ch]:
                for (x0, y0), (x1, y1) in zip(tr[:-1], tr[1:]): x0, x1, y0, y1 = x0 * u * 0.86, x1 * u * 0.86, y0 * u * 1.02, y1 * u * 1.02; G(X + (x0 + x1) / 2, Y + (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0) + 0.0024, 0.0026, 0.0058, math.atan2(y1 - y0, x1 - x0))
    return c


# ───────── frames ─────────
def marco(v):
    """A frame 0.28 x 0.34 for the photographs, its back at z -0.011, open in the middle (0.226 x 0.286): 0 dark wood with a gilt lip, 1 all gilt."""
    c = Cosa(f'marco{v}', 1000, 0.9, False); w, h = 0.14, 0.17; Z = laton((206, 164, 88), 0.45, 0.0, 0.2, 260); W = madera(*(NOGAL if v == 0 else CAOBA), vieja=0.1, nudos=0, barniz=0.6); P, L = camino([(0, -0.011), (0, 0.004, 0.001), (0.0025, 0.0085), (0.009, 0.0115), (0.0145, 0.0085), (0.0175, 0.0055, 0.0004), (0.021, 0.0062), (0.0245, 0.0055), (0.027, 0.0015, 0.0004), (0.027, -0.002)])
    def mat(k): e = np.interp(k.S, L, P[:, 0]); a, b = Z(k), W(k); q = sst(0.0168, 0.0178, e) if v == 0 else 1 + 0 * e; q = q * (1 - 0.8 * sst(0.35, 0.6, fbm(k.L, 90, 4) + 0.5 * canto(k, 120, 420))) if v else q; return tuple(mix(b[j], a[j], q) if j == 0 else b[j] * (1 - q) + a[j] * q for j in range(4))
    for i, (l, o) in enumerate(((w, h), (h, w), (w, h), (h, w))):
        c.sem = 3 + i; F = lambda S, T, l=l, o=o: (lambda e, z: np.stack([(1 - T / l) * (l - e), e - o, z], -1))(np.interp(S, L, P[:, 0]), np.interp(S, L, P[:, 1])); D = (lambda S, T, p, l=l: 0.0011 * np.sin((T - l) / 0.0125 * PI) ** 2 * gau(np.interp(S, L, P[:, 0]) - 0.008, 0.003) + 0.0006 * np.sin((T - l) / 0.004 * PI) ** 2 * gau(np.interp(S, L, P[:, 0]) - 0.021, 0.0015)) if v else (lambda S, T, p, l=l: 0.0005 * np.sin((T - l) / 0.004 * PI) ** 2 * gau(np.interp(S, L, P[:, 0]) - 0.021, 0.0015)); con(c, pon(0, 0, 0, 0, 0, i * PI / 2), lambda: c.parche(F, L[-1], 2 * l, mat, D, nt={q: [0, 2 * l] for q in 'ufml'}, veta=0, caja=(2 * l, 0.03, 0.02)))
    return c


# ───────── what no longer sounds ─────────
def esfera():
    """A clock face with its brass ring, 0.0975 of radius, looking to +z."""
    c = Cosa('esfera', 1700, 0.8, False)
    def dib(d, s):
        q = s / 2; P = lambda r, a: (q + r * s * math.sin(a), q - r * s * math.cos(a)); TI = (26, 22, 20, 255)
        for r, w in ((0.455, 0.004), (0.435, 0.003)): d.ellipse((q - r * s, q - r * s, q + r * s, q + r * s), outline=TI, width=int(w * s))
        for k in range(60): d.line([P(0.437, k * TAU / 60), P(0.453, k * TAU / 60)], fill=TI, width=int((0.009 if k % 5 == 0 else 0.003) * s))
        AN = {'I': 0.024, 'V': 0.05, 'X': 0.052}
        for k, t in enumerate(['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
            a = k * TAU / 12; W = sum(AN[x] for x in t); u = -W / 2; r0, r1 = 0.315, 0.41; Z = lambda x, y: P(math.hypot(x, y), a + math.atan2(x, y)); ln = lambda p, q_, w: d.line([Z(*p), Z(*q_)], fill=TI, width=int(w * s))
            for x in t:
                w = AN[x]; m = u + w / 2
                if x == 'I': ln((m, r0), (m, r1), 0.0125)
                elif x == 'V': ln((u + 0.007, r1), (m, r0), 0.0135); ln((u + w - 0.007, r1), (m, r0), 0.005)
                else: ln((u + 0.007, r1), (u + w - 0.007, r0), 0.0135); ln((u + w - 0.007, r1), (u + 0.007, r0), 0.005)
                u += w
            ln((-W / 2, r0), (W / 2, r0), 0.004); ln((-W / 2, r1), (W / 2, r1), 0.004)
        for k in range(8): a = k * TAU / 8; d.polygon([P(0.03, a), P(0.09, a - 0.25), P(0.14, a), P(0.09, a + 0.25)], fill=(120, 92, 50, 190))
    D = cuadrito(dib, 0.176)
    def m(k): x, y = k.L0[..., 0], -k.L0[..., 2]; C, al = D(x, y); a, b = fbm(k.L, 30, 4), fbm(k.L, 120, 3); B = mix(V(240, 230, 204) + 0 * C, V(196, 166, 112), np.clip(0.3 * sst(0.0, 0.8, a) + 0.5 * sst(0.06, 0.086, np.hypot(x, y)) * (0.6 + b), 0, 0.8)); d1, d2, _ = celdas(k.L + 0.01 * fbm(k.L, 25, 2)[..., None], 42); B = mix(B, V(120, 96, 66), 0.5 * (1 - sst(0, 0.02, d2 - d1)) * sst(0, 0.4, a)); return mix(B, C, al * np.clip(0.9 + 0.3 * b, 0.4, 1)), 0.3 + 0.1 * b, 0 * a, 0 * a
    T0 = pon(0, 0, 0, PI / 2); c.sem = 3; con(c, T0, lambda: c.disco(0.087, m, pie=False)); Z = laton((206, 160, 78), 0.4, 0.15, 0.1, 260); c.sem = 5; con(c, T0, lambda: c.rev([(0.097, -0.004), (0.0975, 0.0), (0.097, 0.004), (0.0945, 0.0072), (0.0905, 0.0082), (0.0868, 0.0062), (0.0845, 0.0035), (0.0835, 0.0)], Z, lambda a, l, r, y, P: -0.0004 * np.maximum(0, np.cos(a * 60)) ** 2 * (r > 0.092), nmin=48)); N = liso((24, 21, 22), 0.45, 0.4)
    def aguja(a, l, w): con(c, pon(0, 0, 0.0022, 0, 0, -a), lambda: (c.tabla(w, l * 0.62, 0.0012, N, r=0.0003, nx=BL, G=lambda p: np.stack([p[..., 0] * (1.15 - 0.7 * (p[..., 1] / (l * 0.62) + 0.5)), p[..., 1] + l * 0.31, p[..., 2]], -1)), con(c, pon(0, l * 0.72, 0), lambda: aro(c, l * 0.1, 0.001, N, 'z', 10, k=0.7, nmax={'u': 6, 'f': 5, 'm': 3, 'l': 3})), con(c, pon(0, l * 0.9, 0), lambda: c.tabla(w * 0.45, l * 0.2, 0.001, N, r=0.0003, nx=BL))))
    aguja(-0.95, 0.042, 0.0075); aguja(0.8, 0.066, 0.006); con(c, pon(0, 0, 0.001, PI / 2), lambda: c.rev([(0.005, 0), (0.005, 0.0025), (0.003, 0.0042), (0, 0.0045)], Z, nmin=14)); return c


def reloj():
    """The case of a mantel clock, 0.3 x 0.42 x 0.15; its face goes at (0, 0.21, 0.0625)."""
    c = Cosa('reloj', 800, 0.9); M = madera(*CAOBA, vieja=0.1, nudos=0, barniz=0.75, anillos=80); Z = laton((206, 160, 78), 0.4, 0.15, 0.1, 260); cy = 0.21
    for i, (y, l, h, d, r) in enumerate(((0.01, 0.3, 0.016, 0.15, 0.004), (0.026, 0.282, 0.012, 0.137, 0.005), (0.038, 0.262, 0.014, 0.128, 0.004))): c.sem = 3 + i; con(c, pon(0, y + h / 2, 0), lambda: c.tabla(l, h, d, M, r=r, nx=BL))
    def Ra(a): # a box below, an arch above; a from straight up
        x, y = np.abs(np.sin(a)) + 1e-9, np.cos(a); return np.where(y < 0, 1 / np.maximum(x / 0.118, -y / 0.16), 1 / np.sqrt((x / 0.118) ** 2 + (np.maximum(y, 0) / 0.158) ** 2))
    c.sem = 6; con(c, pon(0, cy, 0, PI / 2) @ giro('y', PI), lambda: lamina(c, Ra, 0.12, M, 0.004, n=64, veta=2, caja=(0.3, 0.2, 0.1))); c.sem = 7; con(c, pon(0, cy, 0, PI / 2) @ giro('y', PI), lambda: c.rev([(0.0965, 0.056), (0.0968, 0.0605), (0.1, 0.0645), (0.107, 0.0645), (0.112, 0.0615), (0.1125, 0.056)][::-1], M, nmin=48))
    for x in (-1, 1):
        for z in (-1, 1): con(c, pon(x * 0.132, 0.0085, z * 0.058), lambda: c.bola(0.0115, Z, ry=0.75, nmin=16))
        c.sem = 9 + x; con(c, pon(x * 0.1215, 0.05, 0.052), lambda: c.rev([(0.0095, 0), (0.0095, 0.006), (0.007, 0.01), (0.0065, 0.09), (0.007, 0.146), (0.0095, 0.152), (0.0095, 0.159), (0.004, 0.164), (0.006, 0.172), (0, 0.183)], Z, nmin=18, pie=False))
    c.sem = 12; con(c, pon(0, 0.366, 0), lambda: c.rev([(0.021, 0), (0.0215, 0.004), (0.01, 0.009), (0.006, 0.016), (0.012, 0.026), (0.0105, 0.036), (0.004, 0.043), (0, 0.047)], Z, nmin=24, pie=False)); return c


def gramofono():
    c = Cosa('gramofono', 640, 1.0); M = madera(*CAOBA, vieja=0.12, nudos=0, barniz=0.7, anillos=150); Z = laton((208, 162, 80), 0.38, 0.18, 0.05, 260)
    for i, (y, h, w) in enumerate(((0.004, 0.018, 0.384), (0.022, 0.012, 0.368), (0.034, 0.088, 0.346), (0.122, 0.009, 0.362), (0.131, 0.0095, 0.352))): c.sem = 3 + i; con(c, pon(0, y + h / 2, 0), lambda: c.tabla(w, h, w, M, r=0.004 if i != 2 else 0.002, nx=BL))
    for s in range(4): c.sem = 10 + s; con(c, giro('y', s * PI / 2), lambda: (con(c, pon(0, 0.078, 0.1735), lambda: c.tabla(0.24, 0.056, 0.006, M, r=0.0025, nx=BL)), con(c, pon(0.165, 0.034, 0.165), lambda: c.rev([(0.012, 0), (0.012, 0.008), (0.009, 0.012), (0.009, 0.076), (0.012, 0.08), (0.012, 0.088)], Z, nmin=14, pie=False))))      # a raised panel on each side, a brass column at each corner
    def vin(k): r = np.hypot(k.P[..., 0], k.P[..., 2]); s = np.sin(r * 2600) * (r > 0.052); return V(20, 19, 21) * (1 + 0.35 * s + 0.2 * fbm(k.L, 60, 3))[..., None], np.clip(0.28 + 0.1 * fbm(k.L, 40, 3) + 0.12 * s, 0.1, 1), 0 * r, 0.00012 * s
    c.sem = 15; c.rev([(0.05, 0.1405), (0.146, 0.1405), (0.15, 0.142), (0.15, 0.1455), (0.1465, 0.147), (0.05, 0.1464)], vin, nmin=60)
    def et(k): r, a = np.hypot(k.P[..., 0], k.P[..., 2]), np.arctan2(k.P[..., 0], k.P[..., 2]); C = mix(V(150, 36, 30) + 0 * k.L, V(224, 186, 98), np.clip(gau(r - 0.046, 0.0011) + gau(r - 0.012, 0.0009) + gau(r - 0.034, 0.003) * (np.abs(np.sin(a * 11)) > 0.4) * (np.cos(a) > 0.2) + gau(r - 0.026, 0.002) * (np.abs(np.sin(a * 13)) > 0.5) * (np.cos(a) < -0.4), 0, 1)); return C * (1 + 0.1 * fbm(k.L, 90, 3))[..., None], 0.7 + 0 * r, 0 * r, 0 * r
    c.disco(0.0503, et, G=lambda p: p + V(0, 0.1468, 0), k=1.8, pie=False); c.rev([(0.004, 0.1468), (0.004, 0.153), (0.002, 0.1548), (0, 0.155)], Z, nmin=10)
    c.sem = 20; c.tubo([(0.135, 0.14, -0.13), (0.135, 0.165, -0.13), (0.132, 0.18, -0.115), (0.11, 0.184, -0.06), (0.085, 0.182, 0.0), (0.075, 0.176, 0.03)], [0.0095, 0.0085, 0.0075, 0.0068, 0.0065, 0.006], Z, pie=False); con(c, pon(0.0735, 0.168, 0.037, 0.3, -0.3, 0) @ giro('z', PI / 2), lambda: c.rev([(0, -0.007), (0.015, -0.007), (0.019, -0.005), (0.0195, 0.005), (0.015, 0.0075), (0.006, 0.006), (0, 0.0068)], Z, nmin=26, pie=False)); c.tubo([(0.072, 0.156, 0.04), (0.07, 0.1475, 0.046)], [0.0016, 0.0006], acero(), pie=False)
    c.sem = 24; con(c, pon(0.135, 0.139, -0.13), lambda: c.rev([(0.026, 0), (0.026, 0.006), (0.019, 0.009), (0.013, 0.02), (0.012, 0.03)], Z, nmin=24)); c.tubo([(0.135, 0.165, -0.13), (0.125, 0.235, -0.145), (0.075, 0.31, -0.175), (0.025, 0.37, -0.165), (0.0, 0.42, -0.13)], [0.011, 0.013, 0.016, 0.0205, 0.0245], Z, pie=False)
    n = 9; pet = lambda a: np.abs(np.sin(a * n / 2)); c.sem = 26      # the horn: nine petals, a seam between each two
    con(c, pon(0.0, 0.415, -0.135, 1.05), lambda: c.rev([(0.0238, 0.0), (0.028, 0.04), (0.038, 0.09), (0.056, 0.15), (0.086, 0.215), (0.128, 0.27), (0.178, 0.31), (0.232, 0.334), (0.268, 0.341), (0.274, 0.3445), (0.268, 0.3465), (0.232, 0.339), (0.177, 0.315), (0.126, 0.275), (0.0835, 0.2195), (0.0535, 0.154), (0.0352, 0.092), (0.025, 0.04), (0.02, 0.0)], Z, lambda a, l, r, y, P: 0.0016 * gau(np.mod(a * n / TAU + 0.5, 1) - 0.5, 0.012 + 0.0009 / np.maximum(r, 0.02)), lambda p, a, y, r: np.stack([p[..., 0] * (1 + 0.05 * (pet(a) - 0.6) * sst(0.1, 0.27, r)), y + (0.03 * pet(a) - 0.012) * sst(0.1, 0.27, r), p[..., 2] * (1 + 0.05 * (pet(a) - 0.6) * sst(0.1, 0.27, r))], -1), nmin=72, nmax={'u': 126, 'f': 72, 'm': 27, 'l': 18}, pie=False))
    c.sem = 28; c.tubo([(0.17, 0.08, 0.05), (0.215, 0.08, 0.05), (0.245, 0.077, 0.05), (0.252, 0.06, 0.05), (0.252, 0.03, 0.05), (0.26, 0.018, 0.05), (0.27, 0.017, 0.05)], 0.0052, acero(1, 0.6)); con(c, pon(0.268, 0.017, 0.05, 0, 0, -PI / 2), lambda: c.rev([(0.0055, 0), (0.0095, 0.004), (0.0105, 0.018), (0.0085, 0.033), (0.004, 0.0385), (0, 0.039)], madera(*NOGAL, vieja=0.2, nudos=0, barniz=0.4), nmin=16, veta=1)); con(c, pon(0.17, 0.08, 0.05, 0, 0, -PI / 2), lambda: c.rev([(0.017, 0), (0.017, 0.003), (0.011, 0.0055), (0.0055, 0.006)], Z, nmin=20)); return c


def jaula():
    """A brass birdcage, 0.3 across and 0.47 high, with its canary."""
    c = Cosa('jaula', 1000, 0.9); Z = laton((202, 158, 80), 0.5, 0.3, 0.05, 260); n = 18; c.sem = 3; W = madera(*PINO, vieja=0.4, nudos=0); AL = {'u': 7, 'f': 5, 'm': 3, 'l': 3}; c.rev([(0, 0.004), (0.13, 0.004), (0.148, 0, 0.002), (0.153, 0.004, 0.002), (0.151, 0.014), (0.155, 0.026), (0.1535, 0.031), (0.147, 0.031), (0.1435, 0.026), (0.142, 0.012), (0, 0.01)], Z, lambda a, l, r, y, P: 0.0009 * np.sin(a * 48) * gau(y - 0.018, 0.005), nmin=48, k=0.8)
    def arena(k): a, f = fbm(k.L, 50, 4), fbm(k.L, 420, 3); return mix(V(214, 196, 150) + 0 * k.L, V(150, 128, 88), np.clip(0.5 + 0.6 * a + 0.5 * f, 0, 1)), 0.95 + 0 * a, 0 * a, 0.0006 * f
    c.sem = 4; c.disco(0.141, arena, G=lambda p: p + V(0, 0.0125, 0), k=0.6, pie=False)
    for i in range(n): a = (i + 0.5) / n * TAU; c.tubo([(r * math.sin(a), y, r * math.cos(a)) for r, y in ((0.148, 0.028), (0.148, 0.15), (0.148, 0.27), (0.139, 0.32), (0.112, 0.36), (0.07, 0.39), (0.02, 0.405), (0.004, 0.406))], 0.0016, Z, pie=False, k=0.7, sub=4, eco='alambre', nmax=AL, ocul='l' if i % 2 else '')
    for y in (0.115, 0.2, 0.272): con(c, pon(0, y, 0), lambda: aro(c, 0.1485, 0.0021, Z, 'y', 28, pie=False, k=0.7, nmax=AL, eco='aro'))
    con(c, pon(0, 0.4, 0), lambda: c.rev([(0.022, 0), (0.0235, 0.004), (0.012, 0.009), (0.006, 0.014), (0.0095, 0.022), (0.005, 0.029), (0, 0.031)], Z, nmin=20, pie=False)); con(c, pon(0, 0.447, 0), lambda: aro(c, 0.019, 0.0024, Z, 'z', 16, pie=False, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}))
    c.sem = 8; con(c, pon(0, 0.2, 0, 0, 0.4, PI / 2), lambda: c.rev([(0, -0.142), (0.0042, -0.142, 0.0005), (0.0044, 0), (0.0042, 0.142, 0.0005), (0, 0.142)], W, veta=1, nmin=10, nmax={'u': 10, 'f': 8, 'm': 5, 'l': 3}, pie=False)); con(c, pon(0.104, 0.0125, 0.0), lambda: c.rev([(0, 0), (0.021, 0), (0.026, 0.005), (0.028, 0.02), (0.0265, 0.021), (0.023, 0.007), (0, 0.004)], barro(vidrio=lambda k: (1 + 0 * k.S, V(226, 222, 208) + 0 * k.L)), nmin=20, pie=False))
    am, os_ = felpa((236, 192, 40)), felpa((206, 158, 36)); c.sem = 12
    def canario():
        cuerpo(c, [(0, -0.012, -0.03, 0.006, 0.005), (0, -0.002, -0.014, 0.0145, 0.014), (0, 0.006, 0.004, 0.018, 0.019), (0, 0.018, 0.016, 0.0145, 0.0145)], am, k=1.2, pie=False); con(c, pon(0, 0.034, 0.022), lambda: c.bola(0.0125, am, nmin=16, k=1.2)); cuerpo(c, [(0, 0.0345, 0.0325, 0.004, 0.0036), (0, 0.033, 0.0385, 0.0018, 0.0014)], liso((226, 142, 74), 0.4), nmin=8, k=1.4); cuerpo(c, [(0, -0.01, -0.026, 0.007, 0.003), (0, -0.026, -0.052, 0.0065, 0.0022), (0, -0.036, -0.068, 0.005, 0.0012)], os_, nmin=10)
        for s in (-1, 1): con(c, pon(s * 0.0098, 0.037, 0.0288), lambda: c.bola(0.0019, liso((14, 12, 14), 0.1), nmin=8, k=1.5)); cuerpo(c, [(s * 0.0155, 0.012, 0.012, 0.003, 0.009), (s * 0.0185, 0.004, -0.006, 0.0032, 0.011), (s * 0.0115, -0.009, -0.032, 0.0018, 0.004)], os_, nmin=10); c.tubo([(s * 0.006, -0.008, 0.002), (s * 0.006, -0.02, 0.0)], 0.0013, liso((206, 146, 110), 0.6), nmax=AL)
    con(c, pon(0.0, 0.225, 0, 0, 0.9), canario); return c


def palmatoria():
    """A brass candlestick with a burnt candle, 0.3 high."""
    c = Cosa('palmatoria', 1500, 0.7); Z = laton((204, 158, 76), 0.45, 0.25, 0.15, 240); c.sem = 3; c.rev([(0, 0.004), (0.04, 0.004), (0.048, 0.0, 0.001), (0.0515, 0.0025, 0.001), (0.051, 0.007), (0.045, 0.011), (0.034, 0.0135), (0.022, 0.0215), (0.0135, 0.032), (0.0105, 0.045), (0.0145, 0.052), (0.019, 0.062), (0.0175, 0.074), (0.0105, 0.083), (0.0085, 0.1), (0.0085, 0.128), (0.0125, 0.14), (0.0165, 0.151), (0.0115, 0.162), (0.0095, 0.172), (0.0145, 0.18), (0.0265, 0.187), (0.031, 0.1925), (0.0305, 0.1965), (0.026, 0.195), (0.0165, 0.1905), (0.0148, 0.197), (0.0152, 0.212), (0.0168, 0.2155), (0.015, 0.2175), (0.012, 0.215)], Z, lambda a, l, r, y, P: -0.0009 * np.maximum(0, np.cos(a * 8)) ** 3 * gau(y - 0.064, 0.009), nmin=32)
    r0 = 0.0116; got = lambda a, y: 0.0017 * np.maximum(0, np.cos(a - 0.6)) ** 14 * sst(0.225, 0.232, y) + 0.0021 * np.maximum(0, np.cos(a - 3.4)) ** 18 * sst(0.251, 0.257, y); c.sem = 6; c.rev([(r0, 0.206), (r0, 0.25), (r0 * 0.97, 0.283), (r0, 0.2925), (r0 * 0.9, 0.2975), (r0 * 0.6, 0.2945), (0, 0.2925)], cera((238, 224, 192)), None, lambda p, a, y, r: p * np.stack([1 + got(a, y) / r0, 1 + 0 * a, 1 + got(a, y) / r0], -1), alto=0.297, nmin=28, pie=False); c.tubo([(0, 0.2915, 0), (0.0006, 0.2985, 0), (0.002, 0.304, 0.0008)], [0.0011, 0.001, 0.0008], liso((26, 22, 20), 0.95), pie=False, nmax={'u': 8, 'f': 6, 'm': 4, 'l': 3}); return c


def remaches(p, dx, dy, r=0.004, h=0.0013): return h * np.sqrt(np.maximum(0, 1 - ((np.abs(p[..., 0]) - dx) ** 2 + (np.abs(p[..., 1]) - dy) ** 2) / r ** 2))


def baul():
    """A trunk 0.55 x 0.51 x 0.36 with a round lid."""
    c = Cosa('baul', 520, 1.4); w, h, d = 0.55, 0.34, 0.36; Cu = cuero((104, 66, 40), fino=260); W = madera(*ROBLE, vieja=0.5, nudos=1); Z = laton((184, 138, 70), 0.6, 0.4, 0.3, 200); R = d / 2 - 0.006; g = 0.011; arc = lambda a, e=0.0: (h + 0.004 + np.sin(a) * (R * 0.95 + e), -np.cos(a) * (R + e)); cl = [(x * w * 0.4, 0) for x in (-1, 0, 1)]; NX = {'u': 3, 'f': 1, 'm': 1, 'l': 1}
    c.sem = 3; con(c, pon(0, h / 2 + 0.006, 0), lambda: c.tabla(w - 0.012, h - 0.012, d - 0.012, Cu, r=0.006, detras=0.6, nx=BL)); c.sem = 5; c.parche(lambda S, T: (lambda y, z: np.stack([T - (w - 0.012) / 2, y, z], -1))(*arc(S / R)), PI * R, w - 0.012, Cu, pie=False)
    for s in (-1, 1): # the round ends of the lid
        c.sem = 7 + s; n = {'u': 33, 'f': 21, 'm': 11, 'l': 7}; c.parche(lambda S, T, s=s: (lambda a, q: np.stack([np.full(np.shape(S), s * (w / 2 - 0.006)), h + 0.004 + np.sin(a) * R * 0.95 * q, -s * np.cos(a) * R * q], -1))(S / R, np.maximum(1 - T / R, 0.0)), PI * R, R, Cu, k=0.8, ns={q: list(np.linspace(0, PI * R, m)) for q, m in n.items()}, nt={q: [0, R] for q in 'ufml'}, pie=False)
    for j, a in enumerate((0.35, 0.95, 1.571, 2.19, 2.79)): y, z = arc(np.float64(a), g * 0.35); c.sem = 11 + j; con(c, pon(0, y, z, -PI / 2 - math.atan2(math.cos(a), math.sin(a) * 0.95)), lambda: c.tabla(w - 0.05, 0.032, g, W, r=0.0025, clavos=cl, nx=NX))
    for y in (0.03, 0.17, 0.305):
        for s in (-1, 1): c.sem += 1; con(c, pon(0, y, s * (d / 2 - 0.002), 0, 0 if s > 0 else PI), lambda: c.tabla(w - 0.05, 0.034, g, W, r=0.0025, clavos=cl, nx=NX))
    for x, an in ((-0.262, 0.024), (-0.13, 0.03), (0.13, 0.03), (0.262, 0.024)): # hoops of brass over everything, with rivets
        c.sem += 1; c.parche(lambda S, T, x=x, an=an: (lambda y, z: np.stack([x - an / 2 + T, y, z], -1))(*arc(S / R, 0.0125)), PI * R, an, Z, lambda S, T, p, an=an: 0.0012 * np.sqrt(np.maximum(0, 1 - ((np.mod(S, 0.055) - 0.0275) ** 2 + (T - an / 2) ** 2) / 0.0045 ** 2)), k=1.1, pie=False)
        for s in (-1, 1): con(c, pon(x, h / 2 + 0.005, s * (d / 2 + 0.0035), 0, 0 if s > 0 else PI), lambda: c.tabla(an, h - 0.004, 0.006, Z, D=lambda p, f: 0.0012 * np.sqrt(np.maximum(0, 1 - (p[..., 0] ** 2 + (np.mod(p[..., 1] + 0.5, 0.055) - 0.0275) ** 2) / 0.0045 ** 2)) * (f == 0), r=0.001, detras=0.05, nx=BL))
    c.sem = 40; con(c, pon(0, 0.325, d / 2 + 0.006), lambda: (c.tabla(0.085, 0.1, 0.007, Z, r=0.002, D=lambda p, f: remaches(p, 0.034, 0.041) * (f == 0), nx=BL), con(c, pon(0, 0.028, 0.006), lambda: c.tabla(0.042, 0.05, 0.008, Z, r=0.002, nx=BL)), con(c, pon(0, -0.022, 0.0036, PI / 2), lambda: c.rev([(0.011, 0), (0.0105, 0.002), (0.004, 0.0024), (0, 0.0016)], liso((30, 24, 20), 0.6, 0.4), nmin=16))))
    for s in (-1, 1): c.tubo([(s * (w / 2 - 0.004), 0.235, -0.07), (s * (w / 2 + 0.022), 0.225, -0.055), (s * (w / 2 + 0.03), 0.21, 0), (s * (w / 2 + 0.022), 0.225, 0.055), (s * (w / 2 - 0.004), 0.235, 0.07)], [0.009, 0.0095, 0.011, 0.0095, 0.009], cuero((74, 44, 28)), rb=[0.006, 0.006, 0.0075, 0.006, 0.006], pie=False); [con(c, pon(s * (w / 2 - 0.003), 0.235, z, 0, s * PI / 2), lambda: c.tabla(0.034, 0.045, 0.006, Z, r=0.0015, nx=BL)) for z in (-0.072, 0.072)]
    return c


def maleta():
    """A leather suitcase, 0.6 x 0.38 (0.43 with its handle) x 0.17, standing."""
    c = Cosa('maleta', 640, 1.2); w, h, d = 0.6, 0.38, 0.17; Cu = cuero((142, 92, 52), fino=330, brillo=0.3); Os = cuero((82, 48, 28), brillo=0.4); Z = laton((204, 160, 82), 0.42, 0.2, 0.1, 240); c.sem = 3; pun = lambda p, f: -0.0007 * (np.abs(np.maximum(np.abs(p[..., 0]) - (w / 2 - 0.013), np.abs(p[..., 1]) - (h / 2 - 0.013))) < 0.0012) * (np.sin((p[..., 0] + p[..., 1]) * 900) > -0.3) * (f == 0); AL = {'u': 8, 'f': 6, 'm': 4, 'l': 3}
    for s in (-1, 1): c.sem += 1; con(c, pon(0, h / 2, s * d / 4, 0, 0 if s > 0 else PI), lambda: c.tabla(w, h, d / 2 - 0.0016, Cu, r=0.014, D=pun, G=lambda p: np.stack([p[..., 0], p[..., 1], p[..., 2] + 0.004 * np.maximum(0, 1 - (p[..., 0] / (w / 2)) ** 2) * np.maximum(0, 1 - (p[..., 1] / (h / 2)) ** 2) * (p[..., 2] > 0)], -1), detras=0.05, nx={'u': 8, 'f': 4, 'm': 1, 'l': 1}))
    con(c, pon(0, h / 2, 0), lambda: c.tabla(w - 0.006, h - 0.006, 0.006, Z, r=0.002, detras=0.02, nx=BL))
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): c.sem += 1; con(c, pon(x * (w / 2 - 0.0335), h / 2 + y * (h / 2 - 0.0335), z * (d / 4 + 0.0005)), lambda: c.tabla(0.07, 0.07, d / 2 + 0.002, Os, r=0.015, detras=0.6, D=lambda p, f: remaches(p, 0.022, 0.022, 0.003, 0.0009), nx={'u': 2, 'f': 1, 'm': 1, 'l': 1}))      # caps on the corners
    O, Nn, L = cuadro(d + 0.011, h + 0.006, 0.017); an = 0.03
    for x in (-0.165, 0.165): # straps with their buckles
        c.sem += 1; c.parche(lambda S, T, x=x: (lambda s: np.stack([x + an / 2 - T, h / 2 + np.interp(s, L, O[:, 1]) + 0.0012 * np.interp(s, L, Nn[:, 1]), np.interp(s, L, O[:, 0]) + (0.0012 + 0.001 * np.sin(T / an * PI)) * np.interp(s, L, Nn[:, 0])], -1))(np.mod(S, L[-1])), L[-1], an, Os, lambda S, T, p: -0.0005 * gau(np.minimum(T, an - T) - 0.0035, 0.0006), wrap=True)
        con(c, pon(x, h * 0.66, d / 2 + 0.0095), lambda: ([con(c, pon(0, y, 0), lambda: c.tabla(0.046, 0.0055, 0.0055, Z, r=0.002, nx=BL)) for y in (-0.016, 0.016)], [con(c, pon(q, 0, 0), lambda: c.tabla(0.0055, 0.036, 0.0055, Z, r=0.002, nx=BL)) for q in (-0.0205, 0.0205)], c.tubo([(0, -0.016, 0.002), (0, 0, 0.0042), (0, 0.017, 0.002)], 0.0017, Z, nmax=AL), con(c, pon(0, -0.034, -0.001), lambda: c.tabla(0.038, 0.012, 0.005, Os, r=0.0015, nx=BL))))
    for x in (-0.085, 0.085): con(c, pon(x, h - 0.002, 0.0), lambda: (c.tabla(0.044, 0.012, 0.05, Z, r=0.002, nx=BL), con(c, pon(0, 0.009, 0), lambda: aro(c, 0.009, 0.0022, Z, 'z', 14, nmax=AL))))
    c.sem = 40; c.tubo([(-0.085, h + 0.01, 0), (-0.072, h + 0.032, 0), (-0.04, h + 0.043, 0), (0, h + 0.045, 0), (0.04, h + 0.043, 0), (0.072, h + 0.032, 0), (0.085, h + 0.01, 0)], [0.0045, 0.0075, 0.009, 0.0095, 0.009, 0.0075, 0.0045], Os, rb=[0.007, 0.01, 0.0125, 0.0135, 0.0125, 0.01, 0.007]); P = plantilla('SEVILLA', 0.02)
    def eti(k): x, y = k.L0[..., 0], k.L0[..., 1]; a, b = fbm(k.L, 60, 4), fbm(k.L, 14, 3); C = mix(V(232, 216, 178) * (1 + 0.08 * a)[..., None], V(170, 130, 84), 0.5 * sst(0, 0.8, a + 0.5 * b)); bo = np.maximum(np.abs(x) / 0.062, np.abs(y) / 0.036); C = mix(C, V(140, 40, 32), np.clip((np.abs(bo - 0.88) < 0.03) + P(x, y - 0.004) + (np.abs(y + 0.017) < 0.0012) * (np.abs(x) < 0.04), 0, 1) * np.clip(0.8 + 0.5 * a, 0.2, 1)); return C, 0.85 + 0 * a, 0 * a, 0.00008 * a
    c.sem = 44; con(c, pon(0.03, h * 0.42, d / 2 + 0.0038, 0, 0, -0.13), lambda: c.tabla(0.124, 0.072, 0.0008, eti, r=0.0003, detras=0.02, k=1.6, nx=BL)); return c


# ───────── what somebody lost ─────────
def oso():
    """A toy bear that sits, 0.28 high, its face to +z."""
    c = Cosa('oso', 1000, 1.0); T, Cl, N = felpa((166, 114, 66)), felpa((214, 178, 128)), liso((22, 16, 14), 0.18); HI = {'u': 7, 'f': 5, 'm': 3, 'l': 3}; ro = tela((168, 34, 38)); cos = lambda A, T_, p: -0.0014 * gau(p[..., 0], 0.0012) * (p[..., 2] > 0)
    c.sem = 3; cuerpo(c, [(0, 0.012, 0.0, 0.05, 0.046), (0, 0.05, 0.004, 0.073, 0.067), (0, 0.1, 0.002, 0.066, 0.06), (0, 0.138, 0.0, 0.043, 0.041)], T, cos, nmin=24); c.sem = 5; con(c, pon(0, 0.2, 0.01), lambda: c.bola(0.0615, T, ry=0.93, nmin=28)); c.sem = 6; con(c, pon(0, 0.184, 0.058, 0.1), lambda: c.bola(0.0275, Cl, ry=0.86, nmin=20)); cuerpo(c, [(-0.008, 0.1975, 0.0855, 0.004, 0.005), (0, 0.1965, 0.088, 0.0065, 0.0066), (0.008, 0.1975, 0.0855, 0.004, 0.005)], N, X=(0, 0, 1), nmin=12, k=1.3)
    c.tubo([(0, 0.191, 0.0885), (0, 0.183, 0.0865), (0.0085, 0.1755, 0.082)], 0.0011, N, nmax=HI); c.tubo([(0, 0.183, 0.0865), (-0.0085, 0.1755, 0.082)], 0.0011, N, nmax=HI)
    for s in (-1, 1):
        c.sem += 1; con(c, pon(s * 0.0465, 0.249, 0.0, -0.1, s * 0.25), lambda: (c.bola(0.0245, T, nmin=18), con(c, pon(0, 0, 0.0125), lambda: c.bola(0.0165, Cl, nmin=16)))); con(c, pon(s * 0.0235, 0.2125, 0.0625), lambda: c.bola(0.0062, N, nmin=14, k=1.5)); c.sem += 1; cuerpo(c, [(s * 0.052, 0.13, 0.004, 0.021, 0.02), (s * 0.079, 0.108, 0.022, 0.0235, 0.023), (s * 0.093, 0.078, 0.042, 0.022, 0.0215)], T, X=(0, 0, 1)); cuerpo(c, [(s * 0.042, 0.03, 0.022, 0.032, 0.03), (s * 0.056, 0.029, 0.06, 0.031, 0.029), (s * 0.064, 0.034, 0.1, 0.0285, 0.031)], T); con(c, pon(s * 0.0655, 0.036, 0.1185, PI / 2 - 0.1), lambda: c.rev([(0.021, -0.004), (0.02, 0.0015), (0.012, 0.0032), (0, 0.0036)], Cl, nmin=18))
    c.sem = 20; con(c, pon(0, 0.146, 0.002, 0.05), lambda: aro(c, 0.0435, 0.0055, ro, 'y', 16, rb=0.0035)); [cuerpo(c, [(s * 0.004, 0.142, 0.048, 0.003, 0.005), (s * 0.02, 0.147, 0.053, 0.0045, 0.0125), (s * 0.034, 0.145, 0.05, 0.002, 0.0145)], ro, X=(0, 0, 1), nmin=12) for s in (-1, 1)]; con(c, pon(0, 0.142, 0.052), lambda: c.bola(0.0066, ro, nmin=12)); return c


def zapato():
    """A buckled shoe, 0.18 long, toe to +z; the game may paint its leather."""
    c = Cosa('zapato', 1500, 0.8); bl = cuero((236, 232, 226), (255, 250, 240), 380, brillo=0.7); Z = laton((214, 170, 92), 0.3, 0.1, 0.05, 260); c.sem = 3; cuerpo(c, [(0, 0.0055, z, w, 0.0048, 5) for z, w in ((-0.083, 0.021), (-0.06, 0.0265), (-0.02, 0.0245), (0.02, 0.0285), (0.055, 0.0322), (0.08, 0.0275), (0.096, 0.0145))], cuero((92, 60, 38)))
    def boca(p): e = (p[..., 0] / 0.0232) ** 2 + ((p[..., 2] + 0.042) / 0.0305) ** 2; return np.stack([p[..., 0], np.where(p[..., 1] > 0.03, p[..., 1] - sst(1.0, 0.72, e) * np.maximum(0, p[..., 1] - 0.034), p[..., 1]), p[..., 2]], -1)      # where the foot goes in
    c.tin = 1; T0 = c.T; c.T = pon(0, -0.0052, 0); c.sem = 5; cuerpo(c, [(0, 0.03, -0.077, 0.018, 0.019, 2.6), (0, 0.044, -0.064, 0.0258, 0.0335, 2.8), (0, 0.044, -0.036, 0.0268, 0.034, 2.8), (0, 0.0375, -0.006, 0.0268, 0.0275, 2.6), (0, 0.0295, 0.028, 0.0305, 0.0202, 2.5), (0, 0.0265, 0.058, 0.0322, 0.0175, 2.4), (0, 0.024, 0.078, 0.0275, 0.0148, 2.2), (0, 0.021, 0.0915, 0.0155, 0.0095, 2)], bl, lambda a, T, p: -0.0006 * gau(p[..., 2] - 0.044 + 6 * p[..., 0] ** 2, 0.0009) - 0.0006 * gau(p[..., 2] - 0.0475 + 6 * p[..., 0] ** 2, 0.0009) + 0.0005 * np.sin(p[..., 2] * 520) * gau(p[..., 2] - 0.018, 0.011) * (p[..., 1] > 0.03), nmin=30, G=boca)
    c.sem = 6; c.tubo([(0.0245 * math.sin(a) * (1 + 0.05 * math.cos(a)), 0.0755 - 0.013 * (0.5 + 0.5 * math.cos(a)), -0.042 + 0.0315 * math.cos(a)) for a in np.arange(18) * TAU / 18], 0.0028, bl, cerrado=True, sub=3); c.tubo([(-0.0255, 0.057, -0.018), (-0.016, 0.072, -0.0135), (0, 0.077, -0.012), (0.016, 0.072, -0.0135), (0.0268, 0.055, -0.018)], 0.0016, bl, rb=0.0062); c.tin = 0
    c.sem = 8; con(c, pon(0, 0.0395, -0.042), lambda: c.rev([(0.0215, 0.003), (0.018, 0.0005), (0, 0)], cuero((150, 112, 72)), None, lambda p, a, y, r: np.stack([p[..., 0], y, p[..., 2] * 1.28], -1), nmin=20)); con(c, pon(0.0235, 0.064, -0.0135, 0, 0.9, 0.95), lambda: c.tubo([(-0.0055, -0.007, 0.003), (0.0055, -0.007, 0.003), (0.0055, 0.007, 0.003), (-0.0055, 0.007, 0.003)], 0.0011, Z, cerrado=True, sub=3, k=1.5)); c.T = T0; return c


def sombrero():
    """A felt hat, 0.4 across and 0.13 high."""
    c = Cosa('sombrero', 700, 1.2); c.sem = 3; hu = lambda p, a, y, r: np.stack([p[..., 0] * (1 - 0.05 * sst(0.02, 0.1, y) * sst(0.12, 0.1, r)), y + 0.016 * np.cos(2 * a) * sst(0.105, 0.2, r) + 0.006 - 0.02 * np.exp(-(p[..., 0] / 0.018) ** 2) * sst(-0.06, 0.05, p[..., 2]) * sst(0.1, 0.12, y), p[..., 2] * (1 + 0.1 * sst(0.12, 0.1, r))], -1)
    c.rev([(0.088, 0.003), (0.14, 0.004), (0.196, 0.01), (0.2, 0.0125), (0.196, 0.0145), (0.14, 0.0085), (0.106, 0.0095), (0.0985, 0.0155), (0.0965, 0.04), (0.092, 0.075), (0.085, 0.108), (0.074, 0.124), (0.05, 0.1285), (0, 0.1265)], felpa((104, 104, 108)), None, hu, nmin=48); c.sem = 5; c.rev([(0.1002, 0.0145), (0.1003, 0.017, 0.001), (0.0985, 0.041, 0.001), (0.0965, 0.0415)], tela((26, 24, 28), 0.6), lambda a, l, r, y, P: 0.0003 * np.sin(y * 2600), hu, nmin=48, pie=False); return c


def paraguas():
    """An umbrella rolled up, standing on its tip, 0.85 long; the game paints its cloth."""
    c = Cosa('paraguas', 760, 1.0); n = 8; W = madera(*NOGAL, vieja=0.2, nudos=0, barniz=0.5); c.sem = 3; c.rev([(0, 0), (0.0022, 0.001), (0.0032, 0.03), (0.005, 0.034), (0.0055, 0.048), (0.004, 0.056)], acero(), nmin=12, pie=False); c.tin = 1; c.sem = 4; plg = lambda a, y: 0.5 + 0.5 * np.cos(n * (a + 2.6 * (y - 0.05))); k_ = lambda a, y: 0.72 + 0.36 * plg(a, y) ** 0.8 * sst(0.05, 0.12, y) + 0.2 * sst(0.12, 0.05, y)
    c.rev([(0.0045, 0.052), (0.009, 0.06), (0.0135, 0.12), (0.0185, 0.24), (0.0235, 0.36), (0.0275, 0.45), (0.0295, 0.52), (0.028, 0.555), (0.024, 0.57), (0.018, 0.572), (0.008, 0.566)], tela((236, 234, 230), 0.8), None, lambda p, a, y, r: np.stack([p[..., 0] * k_(a, y), y + 0.012 * plg(a, y) * sst(0.54, 0.57, y), p[..., 2] * k_(a, y)], -1), nmin=56, nmax={'u': 72, 'f': 48, 'm': 24, 'l': 9}, pie=False)
    con(c, pon(0, 0.415, 0), lambda: c.rev([(0.0245, -0.006), (0.0282, -0.005), (0.0295, 0.005), (0.0262, 0.0065)], tela((214, 212, 208), 0.7), nmin=30, pie=False)); c.tin = 0; c.sem = 6; c.rev([(0.0046, 0.55), (0.0046, 0.69)], acero(1, 0.3), nmin=10, pie=False); c.sem = 7; c.tubo([(0, 0.672, 0), (0, 0.72, 0), (0, 0.79, 0), (0.007, 0.828, 0), (0.03, 0.848, 0), (0.056, 0.834, 0), (0.064, 0.8, 0), (0.062, 0.775, 0)], [0.0085, 0.0092, 0.0095, 0.0098, 0.01, 0.0098, 0.0092, 0.0085], W, pie=False, veta=1); con(c, pon(0, 0.678, 0), lambda: c.rev([(0.0098, -0.004), (0.0103, 0), (0.0098, 0.005)], laton((206, 162, 84), 0.4, 0.1), nmin=16, pie=False)); return c


def guante():
    """A knitted glove hung by its cuff from the origin, fingers down, palm to +z; the game paints its wool."""
    c = Cosa('guante', 1100, 1.0, False); c.tin = 1
    def punto(k): p = k.L0; f, a = fbm(k.L, 520, 3), fbm(k.L, 40, 3); y = p[..., 1]; pu = np.abs(np.sin(p[..., 0] * 880 + 2.2 * np.abs(np.sin(y * 620)))); C = V(232, 230, 226) * (0.72 + 0.3 * pu + 0.14 * f + 0.06 * a)[..., None]; return mix(C, V(110, 108, 104), 0.7 * hondo(k, 0.85, 0.3)), 1 + 0 * a, 0 * a, 0.0006 * pu + 0.0003 * f
    c.sem = 3; cuerpo(c, [(0, -0.002, 0, 0.034, 0.0125), (0, -0.03, 0, 0.035, 0.0135), (0, -0.055, 0, 0.0345, 0.0135), (0, -0.075, 0, 0.041, 0.0145), (0, -0.115, 0.001, 0.0475, 0.0155), (0, -0.142, 0.001, 0.045, 0.0135)], punto, lambda a, T, p: 0.0016 * np.sin(a * 24) * sst(-0.058, -0.052, p[..., 1]) - 0.0012 * gau(p[..., 1] + 0.06, 0.003), nmin=28)
    for i, (x, l, r, g) in enumerate(((-0.034, 0.062, 0.0105, -0.13), (-0.0115, 0.078, 0.0112, -0.04), (0.0115, 0.073, 0.011, 0.05), (0.033, 0.055, 0.0098, 0.16))): c.sem = 5 + i; b = -0.138; cuerpo(c, [(x * 0.97, b + 0.012, 0.001, r * 1.02, r), (x + g * l * 0.4, b - l * 0.4, 0.002 + 0.003 * (i % 2), r, r * 0.95), (x + g * l * 0.92, b - l * 0.92, 0.006 + 0.004 * (i % 2), r * 0.9, r * 0.86)], punto, nmin=14)
    c.sem = 10; cuerpo(c, [(-0.028, -0.082, 0.004, 0.0135, 0.0125), (-0.056, -0.112, 0.012, 0.0125, 0.0118), (-0.069, -0.142, 0.018, 0.0108, 0.0105)], punto, nmin=14); c.tin = 0; return c


# ───────── the grinder ─────────
def cuchillo(v):
    """A knife hung by its handle: the blade from the origin down (0.3, the cleaver 0.24), the handle up to 0.115."""
    c = Cosa(f'cuchillo{v}', 1200, 0.6, False); an = ((0.05, 0.036, 0.03), (0.034, 0.031, 0.022), (0.075, 0.078, 0.07))[v]; L = 0.3 if v < 2 else 0.24; A = acero(0, 0.45); c.sem = 3 + v; pu = (lambda u: np.interp(u, [0, 0.55, 0.85, 0.97, 1], [an[0], an[1], an[2], 0.35 * an[2], 0.001])) if v < 2 else (lambda u: np.interp(u, [0, 0.05, 0.95, 1], [an[0], an[1], an[2], an[2] * 0.96]))
    def F(S, T): u = np.clip(T / L, 0, 1); w = pu(u); n = np.mod(S / 0.02, 2); q = np.where(n < 1, n, 2 - n); g = 0.0013 * (1 - 0.45 * u) * np.minimum(1, (1 - q) / 0.42) ** 0.9 * np.minimum(1, q / 0.02 + 0.35); return np.stack([an[0] / 2 - 0.004 - q * w, -T, np.where(n < 1, 1, -1) * g], -1)
    p = {q: [0, 0.0004, 0.0116, 0.0195, 0.02, 0.0205, 0.0284, 0.0396, 0.04] if q in 'uf' else [0, 0.0116, 0.02, 0.0284, 0.04] for q in 'ufml'}; c.parche(F, 0.04, L, A, ns=p, nt={q: list(np.unique(np.r_[np.linspace(0, L, n), L * 0.93, L * 0.97])) for q, n in dict(u=24, f=14, m=5, l=3).items()})
    W = madera(*(NOGAL, PINO2, ROBLE)[v], vieja=0.5, nudos=0, barniz=0.2); h = 0.112; c.sem = 7 + v; x0 = an[0] / 2 - 0.018
    for s in (-1, 1): con(c, pon(x0, h / 2 - 0.007, s * 0.0052, 0, 0 if s > 0 else PI), lambda: c.tabla(0.027, h, 0.0082, W, r=0.0032, veta=1, caja=(h, 0.027, 0.009), G=lambda p, s=s: np.stack([p[..., 0] * (1 - 0.14 * np.cos(p[..., 1] / h * TAU * 0.9)) + 0.0026 * (p[..., 1] / (h / 2)) ** 3 * s, p[..., 1], p[..., 2]], -1), nx=BL))
    con(c, pon(x0, h / 2 - 0.007, 0), lambda: c.tabla(0.026, h - 0.003, 0.0022, A, r=0.0004, nx=BL)); [con(c, pon(x0, y, 0.0092, PI / 2), lambda: c.rev([(0.0034, 0), (0.0032, 0.0007), (0, 0.0009)], laton(), nmin=12, k=1.3, ocul='ml')) for y in (0.013, 0.049, 0.085)]; return c


def tijeras():
    """Scissors half open, hung from their screw, blades down."""
    c = Cosa('tijeras', 1400, 0.6, False); A = acero(1, 0.45); N = hierro(0.25, 0.4, (44, 42, 44), 240, 0.6); L = 0.177
    def media(s):
        c.sem += 3
        def F(S, T): u = np.clip(T / L, 0, 1); n = np.mod(S / 0.012, 2); q, sd = np.where(n < 1, n, 2 - n), np.where(n < 1, 1, -1); return np.stack([s * (-0.0105 + q * (0.0205 * (1 - u) ** 0.75 + 0.0008)) , 0.012 - T, s * 0.0016 - s * sd * 0.0016 * (1 - 0.5 * u) * np.minimum(1, (1 - q) / 0.35 + 0.05)], -1)
        c.parche(F, 0.024, L, A, ns={q: [0, 0.0078, 0.0119, 0.0121, 0.0162, 0.024] for q in 'ufml'}, nt={q: list(np.linspace(0, L, n)) for q, n in dict(u=22, f=12, m=5, l=3).items()}); c.tubo([(-s * 0.004, 0.004, s * 0.0016), (s * 0.002, 0.024, s * 0.001), (s * 0.012, 0.042, 0)], [0.0055, 0.0048, 0.0044], N, rb=[0.003, 0.0038, 0.0042]); c.tubo([(s * 0.027 + 0.0175 * math.sin(a), 0.068 + 0.0265 * math.cos(a), 0) for a in np.arange(16) * TAU / 16], 0.0046, N, cerrado=True, sub=3, rb=0.0055)
    for s in (-1, 1): con(c, giro('z', s * 0.16), lambda: media(s))
    con(c, pon(0, 0, 0.0034, PI / 2), lambda: c.rev([(0.0052, 0), (0.0052, 0.0014, 0.0005), (0.0035, 0.0022), (0, 0.0022)], laton(), lambda a, l, r, y, P: -0.0009 * (np.abs(P[..., 0]) < 0.0007), nmin=16, k=1.4)); return c


def siringa():
    """The grinder's pipes: eight reeds side by side, lying, mouths to +z."""
    c = Cosa('siringa', 1500, 0.7); g = R_(2)
    for i in range(8): l = 0.075 + i * 0.0085; c.sem = 3 + i; con(c, pon(-0.0595 + i * 0.017, 0.0085, 0.05, PI / 2), lambda: c.rev([(0, -l), (0.0062, -l), (0.0078, -l + 0.0012), (0.0082, -l * 0.6), (0.0088, -l * 0.5), (0.0082, -l * 0.42), (0.0082, -0.0008), (0.0074, 0), (0.0066, -0.0008), (0.0064, -0.02), (0, -0.024)], madera(((222, 184, 112), (206, 164, 92), (214, 176, 108))[i % 3], (150, 104, 50), vieja=0.3, nudos=0, anillos=60, barniz=0.35), nmin=16, veta=1))
    for z in (0.02, -0.005): c.sem += 1; con(c, pon(0, 0.0085, z), lambda: c.tubo([(-0.069, 0, 0), (-0.066, 0.0095, 0), (0.066, 0.0095, 0), (0.069, 0, 0), (0.066, -0.0085, 0), (-0.066, -0.0085, 0)], 0.0022, cuerda((150, 116, 72), 2, 0.012), cerrado=True, sub=6, D=torcido(2, 0.012, 0.3, 0.002)))
    return c


def asperon(): c = Cosa('asperon', 800, 0.8); c.sem = 3; con(c, pon(0, 0.025, 0), lambda: c.tabla(0.24, 0.05, 0.08, barro((168, 160, 146), (120, 112, 100), 0.4, 0, 1.6), r=0.005, G=lambda p: np.stack([p[..., 0], p[..., 1] - 0.0075 * np.maximum(0, 1 - (p[..., 0] / 0.095) ** 2) * (p[..., 1] + 0.025) / 0.05, p[..., 2]], -1), nx={'u': 10, 'f': 6, 'm': 3, 'l': 2})); return c


def cubo():
    """A zinc bucket, 0.25 high, its handle down."""
    c = Cosa('cubo', 560, 1.0); c.sem = 3
    def m(k): d, a, b = celdas(k.L + 0.012 * fbm(k.L, 40, 2)[..., None], 75)[2], fbm(k.L, 12, 4), fbm(k.L, 160, 3); return mix(V(158, 162, 166) * (0.9 + 0.13 * d + 0.06 * a)[..., None], V(112, 96, 82), np.clip(0.5 * sst(0.1, 0.8, a + 0.6 * pie(k, 0.05)) + 0.6 * hondo(k, 0.8, 0.25), 0, 0.8)), np.clip(0.42 + 0.14 * b + 0.2 * sst(0.2, 0.7, a), 0.1, 1), 0.85 - 0.4 * sst(0.2, 0.8, a), 0.0001 * b
    c.rev([(0, 0.012), (0.108, 0.012), (0.111, 0.0, 0.001), (0.1145, 0.0, 0.001), (0.1165, 0.014), (0.129, 0.09), (0.142, 0.17), (0.152, 0.235), (0.1545, 0.2385), (0.1575, 0.243), (0.1545, 0.248), (0.1505, 0.244), (0.1485, 0.235), (0.1385, 0.17), (0.1255, 0.09), (0.1135, 0.018, 0.003), (0, 0.016)], m, lambda a, l, r, y, P: (0.0024 * gau(y - 0.075, 0.003) + 0.0024 * gau(y - 0.195, 0.003)) * (l < 0.42) - 0.0016 * gau(a - 1.1, 0.012), nmin=48)
    for s in (-1, 1): con(c, pon(s * 0.1525, 0.222, 0, 0, s * PI / 2), lambda: c.tabla(0.034, 0.05, 0.005, m, r=0.0014, D=lambda p, f: remaches(p, 0, 0.015), nx=BL))
    c.tubo([(-0.158, 0.224, 0), (-0.155, 0.215, 0.03), (-0.135, 0.2, 0.09), (-0.08, 0.182, 0.148), (0, 0.176, 0.168), (0.08, 0.182, 0.148), (0.135, 0.2, 0.09), (0.155, 0.215, 0.03), (0.158, 0.224, 0)], 0.0042, hierro(0.3, 0.3), pie=False); return c


PIEZAS = dict(plato=lambda: [plato(i) for i in range(6)], cuenco=lambda: [cuenco(i) for i in range(3)], libro=lambda: [*[libro(i) for i in range(4)], libroA()], alfombra=alfombra, limon=limon, cajaF=cajaF, balanza=balanza, llave=lambda: [llave(i) for i in range(8)], llaveG=lambda: [llaveGrande(0), llaveGrande(1)], marco=lambda: [marco(0), marco(1)], esfera=esfera, reloj=reloj, gramofono=gramofono, jaula=jaula, palmatoria=palmatoria, baul=baul, maleta=maleta,
              oso=oso, zapato=zapato, sombrero=sombrero, paraguas=paraguas, guante=guante, cuchillo=lambda: [cuchillo(i) for i in range(3)], tijeras=tijeras, siringa=siringa, asperon=asperon, cubo=cubo)
if __name__ == '__main__': E2.horno(PIEZAS, 'enseres3')
