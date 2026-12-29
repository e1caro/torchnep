# The workshop where the things of the game are sculpted. A thing is a set of patches; a patch is a formula F(s, t) in metres that says where its
# skin is, a finer relief D on top, and a stuff that paints it. The same formula gives the light meshes (few points, as many as each level needs
# not to show corners) and, evaluated once for every pixel of the sheet, the colour, normal, roughness and metal: what is painted is as sharp as
# the sheet itself, and no level has seams of its own. Only the shade in the hollows is asked of Blender (taller_sombra.py).
# Metres, Y up, front +Z, as in the game. Needs numpy, scipy, Pillow; with cupy the noise runs on the graphics card.
import os, sys, math, json, subprocess, threading, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as ndi
PI = math.pi; TAU = 2 * PI; V = lambda *q: np.array(q, float); rgb = V
BLENDER = 'C:/Users/javic/Apps/Blender-5.3.1/blender.exe'; AQUI = os.path.dirname(os.path.abspath(__file__))
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
lin = lambda a, b, x: np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
mix = lambda a, b, m: a + (b - a) * np.asarray(m)[..., None]
gau = lambda x, w: np.exp(-(np.asarray(x) / w) ** 2)
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)

# ───────── noise ─────────
_K = threading.Lock()
_C = '''
static inline unsigned int hh(int x, int y, int z) { unsigned int h = (unsigned int)x * 374761393u + (unsigned int)y * 668265263u + (unsigned int)z * 1440662683u; h = (h ^ (h >> 13)) * 1274126177u; h = (h ^ (h >> 15)) * 2246822519u; return h ^ (h >> 16); }
static inline float gr(unsigned int h, float x, float y, float z) { float a = (h & 1023) * 0.006135923f, c = ((h >> 10) & 1023) / 511.5f - 1.0f, r = sqrtf(1.0f - c * c); return cosf(a) * r * x + sinf(a) * r * y + c * z; }
static inline float pn(float x, float y, float z) { float fx = floorf(x), fy = floorf(y), fz = floorf(z); int i = (int)fx, j = (int)fy, k = (int)fz; x -= fx; y -= fy; z -= fz; float u = x*x*x*(x*(x*6-15)+10), v = y*y*y*(y*(y*6-15)+10), w = z*z*z*(z*(z*6-15)+10), s = 0;
  for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 2; c++) s += gr(hh(i+a, j+b, k+c), x-a, y-b, z-c) * (a ? u : 1-u) * (b ? v : 1-v) * (c ? w : 1-w); return s * 1.6f; }
'''
try:
    import cupy as cp
    _fb = cp.ElementwiseKernel('float32 x, float32 y, float32 z, float32 f, int32 o, float32 g', 'float32 r', 'r = 0; float a = 1, q = f; for (int k = 0; k < o; k++) { r += a * pn(x * q + 37.1f + k * 11.3f, y * q + 11.7f + k * 5.9f, z * q + 71.9f - k * 7.7f); a *= g; q *= 2.03f; }', 'fbm3', preamble=_C)
    _wo = cp.ElementwiseKernel('float32 x, float32 y, float32 z, float32 f', 'float32 r, float32 s, float32 c', '''float px = x * f + 91.3f, py = y * f + 17.7f, pz = z * f + 53.1f; int ix = (int)floorf(px), iy = (int)floorf(py), iz = (int)floorf(pz); r = 9; s = 9; c = 0;
      for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int d = -1; d < 2; d++) { unsigned int h = hh(ix+a, iy+b, iz+d); float X = ix+a+(h & 1023)/1023.0f, Y = iy+b+((h >> 10) & 1023)/1023.0f, Z = iz+d+((h >> 20) & 1023)/1023.0f; float e = sqrtf((X-px)*(X-px)+(Y-py)*(Y-py)+(Z-pz)*(Z-pz)); if (e < r) { s = r; r = e; c = (hh(h & 0xffff, h >> 16, 7) & 4095)/4095.0f; } else if (e < s) s = e; }''', 'worley3', preamble=_C)
except Exception as e: cp = None; print('no cupy, the noise runs on the processor:', str(e)[:80])


def _pn(p):
    q = np.floor(p); i = q.astype(np.int64); u = (p - q).astype(np.float32); w = u * u * u * (u * (u * 6 - 15) + 10); s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                M = 0xffffffff; h = ((i[..., 0] + a) * 374761393 + (i[..., 1] + b) * 668265263 + (i[..., 2] + c) * 1440662683) & M; h = ((h ^ (h >> 13)) * 1274126177) & M; h = ((h ^ (h >> 15)) * 2246822519) & M; h ^= h >> 16
                A = (h & 1023) * 0.006135923; C = ((h >> 10) & 1023) / 511.5 - 1; r = np.sqrt(np.maximum(0, 1 - C * C)); s = s + (np.cos(A) * r * (u[..., 0] - a) + np.sin(A) * r * (u[..., 1] - b) + C * (u[..., 2] - c)) * (w[..., 0] if a else 1 - w[..., 0]) * (w[..., 1] if b else 1 - w[..., 1]) * (w[..., 2] if c else 1 - w[..., 2])
    return s * 1.6


def fbm(p, f, o=4, g=0.55):
    """Gradient noise in space, o octaves from f waves to the metre; about -1..1."""
    p = np.asarray(p, np.float32)
    if cp is None: return sum(_pn(p * f * 2.03 ** k + np.array([37.1 + k * 11.3, 11.7 + k * 5.9, 71.9 - k * 7.7])) * g ** k for k in range(o))
    with _K: q = cp.asarray(p); return cp.asnumpy(_fb(q[..., 0], q[..., 1], q[..., 2], cp.float32(f), cp.int32(o), cp.float32(g)))


def celdas(p, f):
    """Cells: distance to the nearest seed, to the second, and a number of the cell 0..1 (distances in cells)."""
    p = np.asarray(p, np.float32)
    if cp is None: raise SystemExit('celdas needs cupy')
    with _K: q = cp.asarray(p); return tuple(cp.asnumpy(a) for a in _wo(q[..., 0], q[..., 1], q[..., 2], cp.float32(f)))


# ───────── lines ─────────
FRENO = 0      # n: next to a short side, a long one bends no further than n times the short one (without it a rod that follows a small ring swells or thins); enseres2.py was drawn without


def spline(P, n=24):
    """A smooth line through the points; points close together and far apart may follow each other without it making loops."""
    P = np.asarray(P, float)
    if len(P) < 3: return P
    d = np.maximum(np.linalg.norm(np.diff(P, axis=0), axis=1), 1e-9)[:, None]; v = np.diff(P, axis=0) / d; m = np.concatenate([v[:1], (v[:-1] * d[1:] + v[1:] * d[:-1]) / (d[1:] + d[:-1]), v[-1:]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; o = []
    for i in range(len(P) - 1): a, b = (min(d[i], FRENO * d[j]) if FRENO and 0 <= j < len(d) else d[i] for j in (i - 1, i + 1)); o.append((2 * t ** 3 - 3 * t ** 2 + 1) * P[i] + (t ** 3 - 2 * t ** 2 + t) * a * m[i] + (3 * t ** 2 - 2 * t ** 3) * P[i + 1] + (t ** 3 - t ** 2) * b * m[i + 1])
    return np.concatenate(o + [P[-1:]])


def camino(pts, paso=0.0004):
    """A profile: points (a, b) joined by a smooth line; a third number makes a corner there, rounded with that radius. Back: points every `paso`, and the length at each."""
    runs, cur, cor = [], [pts[0][:2]], []
    for p in pts[1:]:
        cur.append(p[:2])
        if len(p) > 2: runs.append(cur); cur = [p[:2]]; cor.append(p[2])
    runs.append(cur) if len(cur) > 1 else None; R = [spline(r, 24) for r in runs if len(r) > 1]; out = R[0]
    for r, c in zip(R[1:], cor):
        def corta(L, d):
            l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]); d = min(d, l[-1] * 0.48); return np.stack([np.interp(d, l, L[:, k]) for k in (0, 1)]), L[l > d + 1e-9]
        K = r[0]
        if c > 0: a, A = corta(out[::-1], c); b, B = corta(r, c); t = np.linspace(0, 1, 14)[1:-1, None]; out = np.concatenate([A[::-1], [a], (1 - t) ** 2 * a + 2 * t * (1 - t) * (0.88 * K + 0.12 * (a + b) / 2) + t ** 2 * b, [b], B])
        else: out = np.concatenate([out, r[1:]])
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]); ok = np.concatenate([[True], np.diff(l) > 1e-9]); out, l = out[ok], l[ok]; n = max(8, int(l[-1] / paso)); t = np.linspace(0, l[-1], n); return np.stack([np.interp(t, l, out[:, k]) for k in (0, 1)], -1), t


def cuadro(w, h, r):
    """Outline of a rectangle with round corners, counter-clockwise from the lower left: points, outward normals, length at each."""
    r = min(r, w * 0.49, h * 0.49); P, N = [], []
    for cx, cy, a0, sx in ((w / 2 - r, -h / 2 + r, -PI / 2, 0), (w / 2 - r, h / 2 - r, 0, 1), (-w / 2 + r, h / 2 - r, PI / 2, 2), (-w / 2 + r, -h / 2 + r, PI, 3)):
        for a in np.linspace(a0, a0 + PI / 2, 9): P.append((cx + r * math.cos(a), cy + r * math.sin(a))); N.append((math.cos(a), math.sin(a)))
    P, N = np.array(P), np.array(N); P = np.concatenate([P[-1:], P]); N = np.concatenate([N[-1:], N])      # starts at the left end of the lower side
    return P, N, np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])


def giro(ax, g): c, s = math.cos(g), math.sin(g); T = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; T[i, i] = T[j, j] = c; T[i, j] = -s; T[j, i] = s; return T
def pon(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1): T = np.eye(4); T[:3, 3] = x, y, z; K = np.diag([s, s, s, 1.0]) if np.isscalar(s) else np.diag([*s, 1.0]); return T @ giro('y', ry) @ giro('x', rx) @ giro('z', rz) @ K


# ───────── a thing ─────────
NIVEL = {'u': (0.00017, 34), 'f': (0.00036, 48), 'm': (0.0013, 72), 'l': (0.0032, 96)}   # how far a side may cut inside the real curve (m), and how much it may turn (degrees)


class Isla: pass


class Cosa:
    """k: pixels to the metre wanted in the sheet. fino: things seen from very near (0.5) or large (2) keep other tolerances. suelo: it stands on a floor, which darkens its foot. lejos: how much coarser still its two light meshes may be."""
    def __init__(s, nombre, k=750, fino=1.0, suelo=True, lejos=1.0): s.lejos = lejos; s.nombre, s.k, s.fino, s.suelo, s.I, s.T, s.eco, s.tin, s.sem = nombre, k, fino, suelo, [], np.eye(4), {}, 0, 0.0

    def parche(s, F, su, sv, mat, D=None, k=1.0, wrap=False, ns=None, nt=None, uni=False, eco=None, disco=None, sem=None, ocul=(), pao=0.003, **x):
        """F(S, T) -> (..., 3) in the frame of s.T. ns, nt: {level: list of places}; uni: equal steps along s. eco: a name; the second patch with that name borrows the paint of the first.
        ocul: levels where it is not drawn. x: whatever the stuff wants to know."""
        i = Isla(); M = s.T.copy(); i.F0 = F; i.F = lambda S, T: F(S, T) @ M[:3, :3].T + M[:3, 3]; i.su, i.sv, i.mat, i.D, i.k, i.wrap, i.ns, i.nt, i.uni, i.disco, i.ocul, i.pao, i.x = su, sv, mat, D, k * s.k, wrap, ns or {}, nt or {}, uni, disco, set(ocul), pao, x
        i.sem = s.sem if sem is None else sem; i.tin, i.cosa, i.org = s.tin, s.nombre, None; i.esp = np.linalg.det(M[:3, :3]) < 0
        if eco is not None: key = (eco, round(su, 5), round(sv, 5)); i.org = s.eco.get(key); s.eco.setdefault(key, i)
        s.I.append(i); return i

    # ── shapes ──
    def rev(s, prof, mat, D=None, G=None, sx=1.0, sz=1.0, r0=None, nmin=0, **x):
        """Turned: prof from the foot up the outside, over the lip and down inside. G(P, a, y, r) moves the skin itself; D(a, l, r, y, P) is relief for the paint."""
        P, L = camino(prof); R = r0 or max(P[:, 0].mean() * 1.25, P[:, 0].max() * 0.62); f = lambda T, k: np.interp(T, L, P[:, k])
        def F(S, T):
            a = S / R + PI; r = np.maximum(f(T, 0), 1e-6); y = f(T, 1); q = np.stack([r * np.sin(a) * sx, y, r * np.cos(a) * sz], -1); return G(q, a, y, r) if G else q
        d = (lambda S, T, p: D(S / R + PI, T, np.maximum(f(T, 0), 1e-6), f(T, 1), p)) if D else None; return s.parche(F, TAU * R, L[-1], mat, d, wrap=True, uni=True, R=R, perfil=f, nmin=nmin, **x)

    def tubo(s, pts, r, mat, D=None, sub=10, rb=None, up=None, caps=True, cerrado=False, paso=None, **x):
        """A bar bent along pts; r (and rb across) a number or one for each point; rounded ends."""
        p = np.asarray(pts, float); R = np.broadcast_to(np.asarray(r, float), (len(p),)); Rb = np.broadcast_to(np.asarray(rb if rb is not None else r, float), (len(p),))
        if cerrado: p = np.concatenate([p[-2:-1] if np.allclose(p[0], p[-1]) else p[-1:], p if np.allclose(p[0], p[-1]) else np.concatenate([p, p[:1]]), p[1:2]]); R = np.full(len(p), R[0]); Rb = np.full(len(p), Rb[0]); C = spline(p, sub); C = C[sub:-sub]; R = np.full(len(C), R[0]); Rb = np.full(len(C), Rb[0]); caps = False
        else: C = spline(p, sub) if sub > 1 and len(p) > 2 else np.stack([np.interp(np.linspace(0, len(p) - 1, (len(p) - 1) * 8 + 1), np.arange(len(p)), p[:, k]) for k in range(3)], -1); t = np.linspace(0, len(p) - 1, len(C)); R, Rb = np.interp(t, np.arange(len(p)), R), np.interp(t, np.arange(len(p)), Rb)
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); tg = norm(np.gradient(C, axis=0));
        if cerrado: tg[0] = tg[-1] = norm(C[1] - C[-2])
        X = np.zeros_like(C); a = np.asarray(up if up is not None else (V(0, 1, 0) if abs(tg[0, 1]) < 0.9 else V(1, 0, 0)), float); u = a
        for i in range(len(C)): v = u - tg[i] * (u @ tg[i]) if up is None else a - tg[i] * (a @ tg[i]); v = v / (np.linalg.norm(v) + 1e-9); X[i] = v; u = v
        if caps: # round ends: the line goes on by a radius while it closes
            c = np.linspace(0, PI / 2, 7)[1:]; r0, r1 = R[0], R[-1]; C = np.concatenate([C[0] - tg[0] * r0 * 0.75 * np.sin(c[::-1, None]), C, C[-1] + tg[-1] * r1 * 0.75 * np.sin(c[:, None])]); R, Rb = (np.concatenate([q[0] * np.cos(c[::-1]), q, q[-1] * np.cos(c)]) for q in (R, Rb)); X = np.concatenate([np.repeat(X[:1], 6, 0), X, np.repeat(X[-1:], 6, 0)]); tg = np.concatenate([np.repeat(tg[:1], 6, 0), tg, np.repeat(tg[-1:], 6, 0)]); L = np.concatenate([[0], np.cumsum(np.hypot(np.linalg.norm(np.diff(C, axis=0), axis=1), np.diff(R)))])
        Y = np.cross(tg, X); Rm = float(max(R.max(), Rb.max())) if rb is None else float((R.max() + Rb.max()) / 2); it = lambda A, T: np.stack([np.interp(T, L, A[:, k]) for k in range(3)], -1)
        def F(S, T): a = S / Rm + PI; x, y = it(X, T), it(Y, T); return it(C, T) + np.maximum(np.interp(T, L, R), 1e-6)[..., None] * np.cos(a)[..., None] * x + np.maximum(np.interp(T, L, Rb), 1e-6)[..., None] * np.sin(a)[..., None] * y
        d = (lambda S, T, p: D(S / Rm + PI, T, p)) if D else None; x.setdefault('loc', lambda S, T: np.stack([Rm * np.cos(S / Rm), T, Rm * np.sin(S / Rm)], -1)); return s.parche(F, TAU * Rm, L[-1], mat, d, wrap=True, uni=True, R=Rm, **x)

    def tabla(s, l, w, t, mat, r=0.0025, D=None, G=None, detras=0.3, canto=1.0, testa=1.0, nx=None, k=1.0, eco=None, sem=None, ocul=(), tapas=True, **x):
        """A board: l along X, w along Y, t along Z, its middle at the origin. detras: how much of the sheet its back deserves; canto: its edges. G(P) bends it. D(P, face) relief; face 0 front, 1 top, 2 back, 3 bottom, 4 ends."""
        P, N, L = cuadro(w, t, r); q = np.array([0, *(np.searchsorted(L, L + 1e-9)[:0])]); side = np.where(np.abs(N[:, 1]) > 0.8, np.where(N[:, 1] < 0, 2, 0), np.where(N[:, 0] > 0, 1, 3)); mid = (side[:-1] + 0); kk = np.where(np.abs((N[:-1] + N[1:])[:, 1]) > 1.2, np.where((N[:-1] + N[1:])[:, 1] < 0, detras, 1.0), canto); U = np.concatenate([[0], np.cumsum(np.diff(L) * kk)])      # the outline runs back (z-), top, front, bottom
        c = np.linspace(0, PI / 2, 8); e = r * (1 - np.sin(c)); xx = r * (1 - np.cos(c)); X = np.concatenate([-l / 2 + xx, (l / 2 - xx)[::-1]]); E = np.concatenate([e, e[::-1]]); LT = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X), np.diff(E)))]); f = lambda S, A: np.interp(S, U, A); g = lambda T, A: np.interp(T, LT, A); GG = G or (lambda p: p); sm = s.sem if sem is None else sem
        def F(S, T): S = np.mod(S, U[-1]); e = g(T, E); return GG(np.stack([g(T, X), f(S, P[:, 0]) - f(S, N[:, 0]) * e, f(S, P[:, 1]) - f(S, N[:, 1]) * e], -1))
        def cara(S): S = np.mod(S, U[-1]); a, b = f(S, N[:, 0]), f(S, N[:, 1]); return np.where(np.abs(b) > np.abs(a), np.where(b > 0, 0, 2), np.where(a > 0, 1, 3))
        d = (lambda S, T, p: D(p, cara(S))) if D else None; s.parche(F, U[-1], LT[-1], mat, d, k=k, wrap=True, eco=eco, sem=sm, ocul=ocul, **{**dict(nt=nx and {q: [0, LT[7], *np.linspace(LT[7], LT[-8], n + 1)[1:-1], LT[-8], LT[-1]] if q in 'uf' else [0, *np.linspace(0, LT[-1], n + 1)[1:-1], LT[-1]] for q, n in nx.items()}, cara=cara, veta=0, caja=(l, w, t)), **x})
        if tapas:
            a, b = w - 2 * r, t - 2 * r
            for sg in (-1, 1):
                Fc = lambda S, T, sg=sg: GG(np.stack([np.full(np.shape(S), sg * l / 2), T - a / 2, (b / 2 - S) * sg], -1)); dd = (lambda S, T, p: D(p, np.full(S.shape, 4))) if D else None
                s.parche(Fc, b, a, mat, dd, k=k * testa, eco=eco and f'{eco}t{sg}', sem=sm, ocul=ocul, **{**dict(cara=lambda S: np.full(np.shape(S), 4), veta=0, caja=(l, w, t)), **x})

    def disco(s, R, mat, D=None, G=None, r1=0.0, **x):
        """A round lid lying at y 0, looking up; the paint is laid flat on it. rr: {level: rings, as parts of R} where G is not flat; lados: {level: sides}, to meet an edge."""
        GG = G or (lambda p: p)
        def F(S, T): a, b = S - R, T - R; h = np.hypot(a, b); q = np.minimum(1, R / np.maximum(h, 1e-9)); return GG(np.stack([a * q, np.zeros(np.shape(S)), -b * q], -1))
        return s.parche(F, 2 * R, 2 * R, mat, (lambda S, T, p: D(p)) if D else None, disco=(R, r1), **x)

    def bola(s, R, mat, D=None, ry=1.0, **x): a = np.linspace(-PI / 2, PI / 2, 25); return s.rev([(max(0, R * math.cos(q)), R * ry * math.sin(q)) for q in a], mat, D, **x)


# ───────── from the formula to meshes ─────────
def base(i, S, T, e=2e-4):
    """Place, and the two directions of the skin (not of unit length), and its normal."""
    lo = lambda T: np.clip(T, 0, i.sv); P = i.F(S, lo(T)); S0, S1 = (S - e, S + e) if i.wrap else (np.clip(S - e, 0, i.su), np.clip(S + e, 0, i.su)); ds = i.F(S1, np.clip(T, i.sv * 1e-3 + 1e-6, i.sv * (1 - 1e-3) - 1e-6)) - i.F(S0, np.clip(T, i.sv * 1e-3 + 1e-6, i.sv * (1 - 1e-3) - 1e-6)); dt = i.F(S, lo(T + e)) - i.F(S, lo(T - e)); A, B = norm(ds), norm(dt); n = norm(np.cross(A, B)); return P, A, B, (-n if i.esp else n)


def corta(P, N, dev, ang):
    """Which of the places along the first axis are needed. P (n, m, 3), N the same."""
    n = len(P); o = [0]; i = 0; ca = math.cos(math.radians(ang))
    while i < n - 1:
        lo, hi = i + 1, n - 1
        def vale(j):
            if (N[i] * N[j]).sum(-1).min() < ca: return False
            if j - i < 2: return True
            q = np.unique(np.linspace(i + 1, j - 1, min(24, j - i - 1)).astype(int)); a, b = P[i], P[j]; d = b - a; l2 = np.maximum((d * d).sum(-1), 1e-18); t = np.clip(((P[q] - a) * d).sum(-1) / l2, 0, 1); return np.linalg.norm(P[q] - a - t[..., None] * d, axis=-1).max() <= dev and (N[q] * N[i]).sum(-1).min() > ca - 0.02
        g = 1
        while i + g <= n - 1 and vale(i + g): lo = i + g; g *= 2
        hi = min(i + g, n - 1)
        while hi - lo > 1:
            m = (lo + hi) // 2
            if vale(m): lo = m
            else: hi = m
        if hi == n - 1 and vale(hi): lo = hi
        o.append(max(lo, i + 1)); i = o[-1]
    return np.array(o)


def malla(i, q, fino):
    """The mesh of a patch at level q: (s, t) of its points, triangles."""
    dev, ang = NIVEL[q]; dev *= fino; ang = ang
    if i.disco:
        R, r1 = i.disco; n = i.x['lados'][q] if 'lados' in i.x else int(np.clip(math.ceil(PI / math.acos(max(0.2, 1 - dev / R))), 8, 72)); rr = [R, *(R * k for k in (i.x['rr'][q] if 'rr' in i.x else {'u': (0.8, 0.55, 0.3), 'f': (0.7, 0.35)}.get(q, ()) if i.D else ()))]; a = np.arange(n) / n * TAU; ST = np.concatenate([np.stack([R + r * np.cos(a), R + r * np.sin(a)], -1) for r in rr] + [[[R, R]]]); t = []
        for k in range(len(rr) - 1): t += [(k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n) for j in range(n)] + [(k * n + j, (k + 1) * n + (j + 1) % n, (k + 1) * n + j) for j in range(n)]
        k = len(rr) - 1; t += [(k * n + j, k * n + (j + 1) % n, len(ST) - 1) for j in range(n)]; return ST, np.array(t)
    nd = lambda L: int(np.clip(L / 0.0004, 60, 1400)); s, t = np.linspace(0, i.su, nd(i.su)), np.linspace(0, i.sv, nd(i.sv)); S, T = i.ns.get(q), i.nt.get(q)
    if S is None:
        ts = np.linspace(0, i.sv, 26)[1:-1] if i.sv > 0 else V(0); A, B = np.meshgrid(s, ts, indexing='ij'); P, _, _, N = base(i, A, B); S = s[corta(P, N, dev, ang)]
        if i.uni: n = max(len(S) - 1, i.x.get('nmin', 0) if q in 'uf' else 0, 5 if q == 'l' else 6); n = min(n, {'u': 84, 'f': 64, 'm': 30, 'l': 18}[q] if not i.x.get('nmax') else i.x['nmax'][q]); S = np.linspace(0, i.su, n + 1)
    if T is None: ss = np.linspace(0, i.su, 17)[:-1]; A, B = np.meshgrid(t, ss, indexing='ij'); P, _, _, N = base(i, B, A); T = t[corta(P, N, dev, ang)]
    S, T = np.asarray(S), np.asarray(T); X, Y = np.meshgrid(S, T); w, h = len(S), len(T); a = (np.arange(h - 1)[:, None] * w + np.arange(w - 1)).ravel(); return np.stack([X.ravel(), Y.ravel()], -1), np.concatenate([np.stack([a, a + 1, a + w + 1], -1), np.stack([a, a + w + 1, a + w], -1)])


def filos(m, lim=38, junto=42):
    """Light meshes have no bevels left, and a normal taken in the middle of one shades the whole face wrong. A corner whose normal is more than lim degrees off its face gets that of the faces about it which are nearly level with it."""
    p, n, u, i = (np.array(m[k], float).reshape(-1, w) for k, w in (('p', 3), ('n', 3), ('u', 2), ('i', 3))); i = i.astype(int); t = np.array(m['t']); f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); A = np.linalg.norm(f, axis=1); f /= np.maximum(A, 1e-15)[:, None]
    _, pt = np.unique(np.round(p / 2e-5).astype(np.int64), axis=0, return_inverse=True); pt = pt.ravel(); near = {}
    for k, tri in enumerate(i):
        for c in tri: near.setdefault(int(pt[c]), []).append(k)
    bad = (f[:, None] * n[i]).sum(-1) < math.cos(math.radians(lim)); new = {}; P, N_, U, T_, I = list(p), list(n), list(u), list(t), i.copy(); cj = math.cos(math.radians(junto))
    for k, c in zip(*np.nonzero(bad & (A > 1e-12)[:, None])):
        v = i[k, c]; g = np.array(near[int(pt[v])]); g = g[(f[g] * f[k]).sum(-1) > cj]; q = (f[g] * A[g, None]).sum(0); q /= max(np.linalg.norm(q), 1e-12); key = (int(v), *np.round(q, 2))
        if key not in new: new[key] = len(P); P.append(p[v]); N_.append(q); U.append(u[v]); T_.append(t[v])
        I[k, c] = new[key]
    used, inv = np.unique(I, return_inverse=True); g = lambda a, d: np.round(np.array(a)[used], d).ravel().tolist(); return dict(p=g(P, 6), n=g(N_, 4), u=g(U, 6), t=np.array(T_)[used].tolist(), i=inv.ravel().tolist())


# ───────── the sheet ─────────
def reparte(cajas, N, pad):
    """Rectangles into a square of N pixels, from the top of the pile down (skyline). Back: x, y, turned; or None if they do not fit."""
    o = sorted(range(len(cajas)), key=lambda i: -max(cajas[i])); sky = [(0, 0, N)]; out = [None] * len(cajas)
    for i in o:
        w0, h0 = cajas[i]; best = None
        for r in (0, 1):
            w, h = (h0, w0) if r else (w0, h0); w += 2 * pad; h += 2 * pad
            for k in range(len(sky)):
                x = sky[k][0]
                if x + w > N: break
                y = 0; j = k; left = w
                while left > 0: y = max(y, sky[j][1]); left -= sky[j][2] - (x - sky[j][0] if j == k else 0); j += 1
                if y + h <= N and (best is None or (y + h, x) < best[0]): best = ((y + h, x), x, y, w, h, r)
        if best is None: return None
        _, x, y, w, h, r = best; out[i] = (x + pad, y + pad, r); new = []
        for a, b, c in sky:
            if a + c <= x or a >= x + w: new.append((a, b, c)); continue
            if a < x: new.append((a, b, x - a))
            if a + c > x + w: new.append((x + w, b, a + c - x - w))
        new.append((x, y + h, w)); new.sort(); sky = []
        for q in new:
            if sky and sky[-1][1] == q[1]: sky[-1] = (sky[-1][0], q[1], sky[-1][2] + q[2])
            else: sky.append(q)
    return out


class Ctx: pass


def hornea(cosas, N, out, nombre, pad=6, spp=192, dist=0.22, hilos=10, sombra=True, niveles='ufml'):
    """Everything: shares out the sheet, asks for the shade, paints, and writes nombre.{col,nor,ras}.npy and nombre.json (the meshes)."""
    os.makedirs(out, exist_ok=True); I = [i for c in cosas for i in c.I]; U = [i for i in I if i.org is None]; lo, hi = 0.15, 1.6
    tam = lambda i, g: (max(2, int(math.ceil(i.su * i.k * g))), max(2, int(math.ceil(i.sv * i.k * g)))); best = None
    for _ in range(12):
        g = (lo + hi) / 2; r = reparte([tam(i, g) for i in U], N, pad)
        if r: best = (g, r); lo = g
        else: hi = g
    g, r = best; usado = sum(a * b for a, b in (tam(i, g) for i in U)) / N / N; print(f'HOJA {nombre} {len(U)} patches, {g:.2f} of the pixels asked for, {usado * 100:.0f}% of the sheet painted', flush=True)
    for i, q in zip(U, r): i.x0, i.y0, i.r = q; i.w, i.h = tam(i, g); i.g = g
    # shade: a regular net over each patch, all the patches of a thing together
    P, Q, W, base_ = [], [], [], 0; obs = []
    for c in cosas:
        p0 = len(P); n0 = base_
        for i in c.I:
            a, b = max(3, min(420, int(i.su / i.pao) + 2)), max(3, min(420, int(i.sv / i.pao) + 2)); S, T = np.meshgrid(np.linspace(0, i.su, a), np.linspace(0, i.sv, b)); p, _, _, n = base(i, S, T)
            if i.D: p = p + n * np.asarray(i.D(S, T, i.F0(S, T)))[..., None]
            i.red = (b, a, base_); P.append(p.reshape(-1, 3)); k = (np.arange(b - 1)[:, None] * a + np.arange(a - 1)).ravel() + base_; f = np.stack([k, k + 1, k + a + 1, k + a], -1); Q.append(f[:, ::-1] if i.esp else f); base_ += a * b
        obs.append((n0, base_, 0))      # the floor is not baked in: a pot may hang or stand on a stall; only a breath of dark at its foot, below
    P = np.concatenate(P).astype(np.float32); Q = np.concatenate(Q).astype(np.int32); f = os.path.abspath(f'{out}/{nombre}_red.npz'); g_ = f.replace('_red.npz', '_sombra.npy')
    if sombra:
        np.savez(f, P=P, Q=Q, O=np.array(obs, int)); r = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', AQUI + '/taller_sombra.py', '--', f, g_, str(spp), str(dist)], capture_output=True, text=True); print('\n'.join(l for l in r.stdout.splitlines() if 'SOMBRA' in l or 'Error' in l) or r.stderr[-800:], flush=True); A = np.load(g_)
    else: A = np.ones(len(P), np.float32)
    for c, (a, b, _) in zip(cosas, obs):
        if c.suelo: y = P[a:b, 1] - P[a:b, 1].min(); A[a:b] *= 1 - 0.42 * np.exp(-y / 0.03)
    col, nor, ras = np.zeros((N, N, 3), np.float32), np.zeros((N, N, 3), np.float32), np.zeros((N, N, 3), np.float32); nor[..., 2] = 1; lleno = np.zeros((N, N), bool)
    def pinta(i):
        px = 1 / (i.k * i.g); m = pad - 1; s = (np.arange(-m, i.w + m) + 0.5) / i.w * i.su; t = (np.arange(-m, i.h + m) + 0.5) / i.h * i.sv; S, T = np.meshgrid(s, t); S0 = S if i.wrap else np.clip(S, 0, i.su); T0 = np.clip(T, 0, i.sv); c = Ctx(); c.S, c.T, c.px, c.i, c.x, c.sem = S0, T0, px, i, i.x, i.sem
        P, Ta, Tb, Nn = base(i, S0, T0); c.L = i.x['loc'](S0, T0) if i.x.get('loc') else i.F0(S0, T0); c.L0 = c.L; c.L = c.L + np.array([i.sem * 1.37, i.sem * 2.11, -i.sem * 1.73]); c.D = np.asarray(i.D(S0, T0, i.F0(S0, T0))) + np.zeros(S.shape) if i.D else np.zeros(S.shape); b, a, k = i.red; q = A[k:k + a * b].reshape(b, a); u = np.mod(S / i.su, 1) if i.wrap else S0 / i.su
        c.ao = ndi.map_coordinates(q, [T0 / i.sv * (b - 1), u * (a - 1)], order=1, mode='nearest'); c.N = Nn; c.P = P
        def nrm(H): hs, ht = np.gradient(H, axis=1), np.gradient(H, axis=0); n = norm(np.cross(hs, ht)); return -n if i.esp else n
        H = P + Nn * c.D[..., None]; n1 = nrm(H); w = max(1.0, 0.0012 / px); ns = ndi.gaussian_filter(n1, (w, w, 0), mode='nearest'); sp = np.maximum(np.linalg.norm(np.gradient(H, axis=1), axis=-1), 1e-7), np.maximum(np.linalg.norm(np.gradient(H, axis=0), axis=-1), 1e-7); c.cur = (np.gradient(ns, axis=1) * norm(np.gradient(H, axis=1))).sum(-1) / np.maximum(sp[0], px * 0.4) + (np.gradient(ns, axis=0) * norm(np.gradient(H, axis=0))).sum(-1) / np.maximum(sp[1], px * 0.4); c.P = H
        o = i.mat(c); C, R, M = np.broadcast_to(np.asarray(o[0], float), S.shape + (3,)), np.broadcast_to(o[1], S.shape), np.broadcast_to(o[2], S.shape)
        if len(o) > 3 and o[3] is not None: n1 = nrm(H + Nn * np.asarray(o[3])[..., None])
        B = np.cross(Nn, Ta) * (-1 if i.esp else 1); n = np.stack([(n1 * Ta).sum(-1), (n1 * B).sum(-1), np.maximum((n1 * Nn).sum(-1), 0.08)], -1); C = np.clip(C, 0, 255) / 255; C = np.where(C > 0.04045, ((C + 0.055) / 1.055) ** 2.4, C / 12.92); luz = c.ao if len(o) < 5 else c.ao * 0 + o[4]; C = C * (0.42 + 0.58 * luz)[..., None]; E = np.stack([luz, R, M], -1)
        if i.r: C, E, n = (np.swapaxes(q[::-1], 0, 1) for q in (C, E, n)); n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
        y, x = i.y0 - m, i.x0 - m; h, w = C.shape[:2]; ys, xs = slice(max(0, y), min(N, y + h)), slice(max(0, x), min(N, x + w)); a, b = slice(ys.start - y, ys.stop - y), slice(xs.start - x, xs.stop - x); col[ys, xs] = C[a, b]; nor[ys, xs] = n[a, b]; ras[ys, xs] = E[a, b]; lleno[ys, xs] = True
    with ThreadPoolExecutor(hilos) as ex: list(ex.map(pinta, sorted(U, key=lambda i: -i.w * i.h)))
    ix = ndi.distance_transform_edt(~lleno, return_distances=False, return_indices=True); col, nor, ras = (q[tuple(ix)] for q in (col, nor, ras)); np.save(f'{out}/{nombre}_col.npy', col.astype(np.float16)); np.save(f'{out}/{nombre}_nor.npy', nor.astype(np.float16)); np.save(f'{out}/{nombre}_ras.npy', ras.astype(np.float16)); J = {}
    for c in cosas:
        for q in niveles:
            p, n, u, k, d, v0 = [], [], [], [], [], 0
            for i in c.I:
                if q in i.ocul: continue
                ST, t = malla(i, q, c.fino * (c.lejos if q in 'ml' else 1)); w = base(i, ST[:, 0], ST[:, 1]); o = i.org or i; uv = np.stack([o.x0 + (o.h * (1 - ST[:, 1] / i.sv) if o.r else o.w * ST[:, 0] / i.su), o.y0 + (o.w * ST[:, 0] / i.su if o.r else o.h * ST[:, 1] / i.sv)], -1) / N
                a = w[0][t]; ok = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-10; t = t[ok]; t = t[:, ::-1] if i.esp else t; p.append(w[0]); n.append(w[3]); u.append(uv); k.append(t + v0); d.append(np.full(len(ST), i.tin)); v0 += len(ST)
            p, n, u, k, d = (np.concatenate(z) for z in (p, n, u, k, d)); J[f'{c.nombre}_{q}'] = dict(p=np.round(p, 5).ravel().tolist(), n=np.round(n, 4).ravel().tolist(), u=np.round(u, 6).ravel().tolist(), t=d.astype(int).tolist(), i=k.ravel().tolist())
        print('COSA', c.nombre, ' '.join(f"{q} {len(J[f'{c.nombre}_{q}']['i']) // 3}" for q in niveles), f'{min(i.k for i in c.I) * g:.0f}..{max(i.k for i in c.I) * g:.0f} px/m', flush=True)
    for k in J:
        if k[-1] in 'ml': J[k] = filos(J[k])
    json.dump(J, open(f'{out}/{nombre}.json', 'w')); return col, nor, ras


def guarda(out, nombre, a, tam, dest=None, cal=(86, 88, 84)):
    """The three pictures at `tam` pixels: colour, normal, and light-roughness-metal at half."""
    from PIL import Image
    L = {k: np.load(f'{out}/{nombre}_{k}.npy').astype(np.float32) for k in ('col', 'nor', 'ras')}; dn = lambda q, S: q if S == q.shape[0] else q.reshape(S, q.shape[0] // S, S, q.shape[0] // S, -1).mean((1, 3)); os.makedirs(a, exist_ok=True); c = np.clip(dn(L['col'], tam), 0, 1); c = np.where(c > 0.0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055, c * 12.92); v = dn(L['nor'], tam); l = np.linalg.norm(v, axis=-1, keepdims=True); r = dn(L['ras'], tam // 2); l2 = dn(l, tam // 2)[..., 0]
    r[..., 1] = np.sqrt(np.clip(r[..., 1] ** 2 + (1 - np.clip(l2, 0.5, 1)) * 0.9, 0, 1)); dest = dest or nombre; t = 0      # relief too fine for this size becomes roughness
    for q, f, k in ((c * 255, '', cal[0]), (v / np.maximum(l, 1e-6) * 127 + 128, '_n', cal[1]), (r * 255, '_r', cal[2])): g = f'{a}/{dest}{f}.webp'; Image.fromarray(np.clip(q[::-1] + 0.5, 0, 255).astype(np.uint8)).save(g, quality=k, method=6, use_sharp_yuv=True); t += os.path.getsize(g)
    print(f'{dest} {tam} px: {t // 1024} KB', flush=True)
