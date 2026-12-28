# What Monipodio has in his house, sculpted with the shop of tools/materiales/enseres.py (its class Pieza, its stuffs and its oven are read from there):
#   blender -b --factory-startup -P ajuar.py -- outDir [size=4096] [samples=48] [only=a,b]     then ajuar.sh packs it
# Metres, Y up, front +Z. From the novela: the bench with three legs, the jar with its lip gone and a small jug on it, no less broken, the pot of
# basil, two fencing swords and two shields of cork, a big chest with nothing to cover it, a basket of palm for alms, a white basin. Added: the mop.
import os, sys, math
_D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(_D, '..', 'materiales'))
_S = open(os.path.join(_D, '..', 'materiales', 'enseres.py'), encoding='utf8').read().replace("os.path.dirname(os.path.abspath(__file__))", repr(os.path.join(_D, '..', 'materiales')))
exec(compile(_S[:_S.index('# ───────── the pieces')], 'enseres(top)', 'exec'))

perm = lambda f, *o: (lambda p, d: f(p[..., list(o)], d))      # the same stuff with its grain another way
robleX, robleZ = perm(roble, 1, 0, 2), perm(roble, 0, 2, 1)
def viejo(p, d):   # oak rubbed by three hundred years of sitting: dark, and shining where it is touched
    c, r, m = robleX(p, d); w = sst(0.05, 0.6, fbm(p * V(0.5, 1, 1), 5, 4)) * sst(0.435, 0.455, p[..., 1] % 50); c = mix(c * 0.72, rgb(96, 58, 34), 0.35); return mix(c, rgb(120, 74, 44), w * 0.55), r - 0.28 * w, m
def corcho(p, d): g = fbm(p, 55, 4, 0.7); h = sst(0.5, 0.9, fbm(p + 3, 34, 4, 0.7)); c = mix(rgb(150, 112, 74), rgb(196, 156, 110), 0.5 + 0.5 * g); return mix(c, rgb(66, 44, 30), h * 0.85), 0.88, 0.0
_add = Malla.add; Malla.add = lambda s, co, f, col, rough=0.6, metal=0.0: _add(s, co, f, col, rough, np.asarray(metal, np.float32).ravel() if np.ndim(metal) else metal)      # metal may change from point to point here
def acero(p, d): r = sst(0.45, 0.9, fbm(p, 40, 5, 0.65)); return mix(mix(rgb(138, 138, 140), rgb(176, 176, 178), 0.5 + 0.5 * fbm(p * V(1, 0.1, 1), 120, 3)), rgb(92, 58, 38), r * 0.75), 0.36 + 0.4 * r, 0.9 - 0.8 * r
def cuero(p, d): g = fbm(p, 90, 4); c = mix(rgb(58, 34, 22), rgb(104, 64, 40), 0.5 + 0.45 * g + 0.3 * fbm(p, 9, 3)); return c, 0.55 + 0.1 * g, 0.0
def loza(p, d):    # white glaze, crazed, with its chips
    k = np.exp(-(np.abs(fbm(p, 26, 3, 0.6)) / 0.018) ** 2) * 0.35; ch = sst(0.85, 1.0, fbm(p + 2, 16, 5, 0.66)); c = mix(np.broadcast_to(rgb(232, 230, 220), p.shape) * (1 + 0.03 * fbm(p, 8, 3))[..., None], rgb(150, 138, 116), k); return mix(c, rgb(176, 110, 74), ch), 0.16 + 0.6 * ch, 0.0
def palma(p, d): return mix(rgb(158, 134, 82), rgb(226, 206, 150), np.clip(0.55 + 0.5 * fbm(p, 60, 3) + d * 150, 0, 1)), 0.8, 0.0
def esparto(p, d): return mix(rgb(120, 96, 52), rgb(206, 178, 112), np.clip(0.5 + 0.6 * fbm(p * V(1, 0.08, 1), 120, 3) + d * 260, 0, 1)), 0.86, 0.0
def tierra(p, d): g = fbm(p, 40, 5, 0.7); return mix(rgb(46, 32, 24), rgb(84, 62, 46), 0.5 + 0.5 * g), 0.95, 0.0
def verde(p, d): ch = sst(0.55, 0.75, fbm(p, 26, 5, 0.66)); c = np.broadcast_to(rgb(228, 226, 218), p.shape) * (1 + 0.06 * fbm(p * V(1, .12, 1), 90, 4, .7))[..., None]; return mix(c, rgb(126, 92, 62), ch), 0.5 + 0.3 * ch, 0.0      # painted, left white: the game tints it


def tabla(M, a, b, tono, bev=0.004, skip='', seed=0.0, comba=0.0):
    M.caja(a, b, tono, bev, skip, seed)


def banco(M):      # 1.5 m, seat at 0.46. Two legs at the left end, one at the right: it is the third one that everybody looks for
    n, m = (300, 70) if M.hi else (7, 3); u = np.linspace(-1, 1, n)[None]; v = np.linspace(1, -1, m)[:, None]; L, D = 0.75, 0.165
    dip = lambda x, z: 0.46 - 0.010 * np.exp(-((x - 0.28) / 0.22) ** 2 - (z / 0.12) ** 2) - 0.012 * np.exp(-((x + 0.3) / 0.25) ** 2 - (z / 0.12) ** 2) + 0.006 * np.sin(x * 2.2)
    edge = lambda x: D + (0.006 * fbm(np.stack([x, x * 0, x * 0], -1), 6, 3) if M.hi else 0)
    X = np.broadcast_to(u * L, (m, n)); Z = np.broadcast_to(v * edge(X), (m, n)); q = np.maximum(sst(0.955, 1, np.abs(u)) * 1.0, sst(0.88, 1, np.abs(v))) if M.hi else 0; Y = np.broadcast_to(dip(X, Z) - 0.012 * q ** 2, (m, n))
    if M.hi: cr = np.abs(Z - 0.03 - 0.012 * np.sin(X * 9) - 0.006 * fbm(np.stack([X, X * 0, X * 0 + 2], -1), 20, 3)); Y = Y - 0.007 * np.exp(-(cr / 0.0022) ** 2) * sst(-0.2, -0.45, X) + 0.0009 * fbm(np.stack([X * 0.06, X * 0, Z], -1), 150, 4, 0.7)
    co = np.stack([X, Y, Z], -1); M.grid(co, *viejo(co, 0)); bt = co[::-1].copy(); bt[..., 1] = dip(bt[..., 0], bt[..., 2]) - 0.052; M.grid(bt, *robleX(bt + 3, 0))
    k = 8 if M.hi else 2; t = np.linspace(0, 1, k)[:, None, None]
    for rim in (co[-1, ::-1], co[0], co[:, 0][::-1], co[:, -1]):
        lo_ = rim.copy(); lo_[:, 1] = dip(lo_[:, 0], lo_[:, 2]) - 0.052; g = lo_[None] * (1 - t) + rim[None] * t; M.grid(g, *robleX(g + 1, 0))
    for x, z, dx, dz in ((-0.60, 0.085, -0.10, 0.075), (-0.60, -0.085, -0.10, -0.075), (0.58, 0.0, 0.13, 0.0)):
        P = [(x + dx, 0.0, z + dz), (x + dx * 0.5, 0.21, z + dz * 0.5), (x, 0.42, z)]; M.tubo(P, (0.021, 0.027, 0.030), roble, (7, 26), lambda g, l: 0.0022 * np.cos(g * 5 + l * 2) + 0.0010 * np.sin(l * 40 + g), 12)
        M.T = rot('y', 0.4, (x, float(dip(V(x), V(z))[0]) - 0.004, z)); M.rev([(0.027, 0), (0.026, 0.006), (0.0, 0.0065)], robleX, (7, 28), paso=0.002); M.T = np.eye(4)


def _roto(M, prof, brk, esp, tono, k, disp, base=None):
    """A turned pot whose mouth is broken along the height brk(angle): out, over the break, and down inside."""
    q = np.asarray(prof, float); g = np.arange(k[1] if M.hi else k[0]) / (k[1] if M.hi else k[0]) * 2 * PI; b = brk(g); n = 150 if M.hi else 11; m = 60 if M.hi else 4; y0 = q[0, 1]; t = np.linspace(0, 1, n)[:, None] ** 1.0
    if not M.hi: ys = q[:, 1]; t = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(q)), (ys - y0) / (ys[-1] - y0))[:, None]
    Y = np.minimum(y0 + t * (q[-1, 1] - y0), b[None]) if M.hi else y0 + t * (b[None] - y0); R = np.interp(Y, q[:, 1], q[:, 0]); G = np.broadcast_to(g, Y.shape); D = disp(G, Y, R) if M.hi else 0; R1 = R + D; co = np.stack([R1 * np.sin(G), Y, R1 * np.cos(G)], -1)
    ti = np.linspace(0, 1, m)[:, None]; Yi = b[None] - 0.002 - ti * 0.17; Ri = np.interp(Yi, q[:, 1], q[:, 0]) - esp; Gi = np.broadcast_to(g, Yi.shape); ci = np.stack([Ri * np.sin(Gi), Yi, Ri * np.cos(Gi)], -1); al = np.concatenate([co, ci]); c, r, me = tono(al, 0)
    raw_ = np.concatenate([np.zeros(len(co)), np.exp(-np.arange(len(ci)) * (0.4 if M.hi else 3))])[:, None]; c = mix(c, rgb(206, 122, 78), raw_ * 0.8 * np.ones_like(al[..., 0])); M.grid(al, c, r, me, wrap=True)
    if base: M.rev([(0.0, y0), (base, y0)], tono, (k[0], 60))


_an = lambda f=8, a=0.003: (lambda g, y, R: 0.0013 * np.sin(y * 2 * PI / 0.016 + 0.7 * np.sin(g)) + a * fbm(np.stack([np.sin(g) * R, y, np.cos(g) * R], -1), f, 3))
_dientes = lambda y, a, s: (lambda g: y + a * (0.55 * np.sin(g * 2 + s) + 0.35 * np.sin(g * 5 + s * 2.1) + 0.3 * np.abs(np.sin(g * 4.5 + s)) - 0.25 * np.abs(np.sin(g * 11 + s * 3))))
def cantaroRoto(M): # "un cantaro desbocado": the body of the water jug, a belly of 0.35, without neck or handle
    t = lambda p, d: barro(p, d, (196, 124, 80)); _roto(M, [(0.082, 0), (0.090, 0.010), (0.094, 0.024), (0.122, 0.065), (0.158, 0.13), (0.176, 0.20), (0.176, 0.25), (0.158, 0.315), (0.118, 0.365), (0.082, 0.392), (0.068, 0.42), (0.066, 0.47)], _dientes(0.405, 0.022, 1.0), 0.013, t, (18, 220), _an(), 0.082)
    M.tubo(curva([(0, 0.245, -0.170), (0, 0.285, -0.186), (0, 0.312, -0.183)], 4), (0.021, 0.017, 0.015, 0.013), t, (7, 30), lambda g, l: 0.0012 * np.cos(g * 4))
def jarrillo(M):   # "con un jarrillo encima, no menos falto que el cantaro"
    t = lambda p, d: barro(p + 7, d, (206, 142, 96)); _roto(M, [(0.045, 0), (0.049, 0.006), (0.052, 0.016), (0.070, 0.045), (0.078, 0.078), (0.072, 0.112), (0.056, 0.140), (0.052, 0.17), (0.060, 0.205)], _dientes(0.168, 0.016, 3.0), 0.007, t, (14, 160), _an(16, 0.0015), 0.045)
    M.tubo(curva([(0, 0.060, 0.076), (0, 0.062, 0.100), (0, 0.082, 0.112)], 4), (0.010, 0.0085, 0.008, 0.007), t, (6, 24))


def maceta(M):     # of clay, whitewashed long ago, 0.26 high, for the basil
    an = lambda g, t, R, y: 0.0012 * np.sin(y * 2 * PI / 0.012 + 0.6 * np.sin(g)) * (y < 0.2) + 0.002 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 9, 3)
    def t(p, d): c, r, m = barro(p, d, (186, 98, 62)); w = sst(-0.15, 0.35, fbm(p + 4, 9, 5, 0.62) + 0.4 * sst(0.10, 0.2, p[..., 1])); return mix(c, rgb(222, 212, 196), w * 0.7), r, m
    M.rev([(0.0, 0.0), (0.095, 0), (0.101, 0.006), (0.104, 0.05), (0.122, 0.13), (0.138, 0.20), (0.140, 0.208), (0.158, 0.212), (0.164, 0.228), (0.162, 0.25), (0.152, 0.258), (0.142, 0.254), (0.138, 0.232)], t, (20, 220), an, 0.003)
    g = np.arange(64 if M.hi else 12) / (64 if M.hi else 12) * 2 * PI; rr = np.linspace(0.14, 1e-4, 40 if M.hi else 2)[:, None]; co = np.stack([rr * np.sin(g), np.full((len(rr), len(g)), 0.232), rr * np.cos(g)], -1); co[..., 1] += fbm(co, 40, 4) * 0.007 if M.hi else 0; M.grid(co, *tierra(co, 0), wrap=True)


def espada(M):     # espada negra: for practice, no edge, a button on the point. Hangs point down from its cross: the cross is at y 0
    n = 40 if M.hi else 3; t = np.linspace(0, 1, n); w = 0.0125 - 0.0045 * t; th = 0.0036 - 0.0012 * t
    for s in (0, PI): M.T = rot('y', s); u = np.linspace(-1, 1, 15 if M.hi else 3)[None]; co = np.stack([u * w[:, None], np.repeat(-0.96 * t[:, None], u.shape[1], 1), th[:, None] * (1 - u ** 2 * 0.75)], -1); M.grid(co[::-1], *acero(co[::-1] + s, 0))
    M.T = rot('x', 0, (0, -0.972, 0)); M.rev([(0.0, -0.013), (0.009, -0.010), (0.012, 0.0), (0.009, 0.010), (0.0, 0.014)], cuero, (8, 32), paso=0.002); M.T = np.eye(4)
    M.tubo(curva([(-0.125, 0.012, 0), (-0.06, 0.004, 0), (0, 0, 0), (0.06, -0.004, 0), (0.125, -0.012, 0)], 7), (0.0085, 0.006, 0.0055, 0.008, 0.0055, 0.006, 0.0085), acero, (6, 24)); a = np.linspace(-0.45, PI + 0.45, 9); M.tubo([(0.052 * math.cos(q), -0.012 - 0.052 * math.sin(q) * 0.5, 0.05 * math.sin(q)) for q in a], 0.0042, acero, (5, 18)); M.tubo([(0.052 * math.cos(q), -0.012 - 0.052 * math.sin(q) * 0.5, -0.05 * math.sin(q)) for q in a], 0.0042, acero, (5, 18))
    M.tubo(curva([(0.075, -0.004, 0.0), (0.082, 0.045, 0.012), (0.060, 0.105, 0.008), (0.012, 0.132, 0)], 7), 0.0042, acero, (5, 18)); hl = lambda g, l: 0.0011 * np.sin(l * 2 * PI / 0.0055 + g); M.tubo([(0, 0.006, 0), (0, 0.05, 0), (0, 0.10, 0), (0, 0.128, 0)], (0.011, 0.0135, 0.0125, 0.010), cuero, (8, 40), hl, 40, cap=False); M.T = rot('x', 0, (0, 0.128, 0)); M.rev([(0.010, 0), (0.013, 0.006), (0.021, 0.018), (0.023, 0.028), (0.018, 0.040), (0.007, 0.047), (0.0, 0.050)], acero, (10, 48), paso=0.002); M.T = np.eye(4)
def broquel(M):    # shield of cork, 0.44 across, hung on the wall: its back is z 0
    M.T = rot('x', PI / 2); hit = lambda g, t, R, y: 0.0045 * fbm(np.stack([np.sin(g) * R, np.broadcast_to(y, g.shape), np.cos(g) * R], -1), 18, 4, 0.65) - 0.008 * sum(np.exp(-(((R * np.sin(g) - a) * c + (R * np.cos(g) - b) * s) / 0.0035) ** 2 - (((R * np.cos(g) - b) * c - (R * np.sin(g) - a) * s) / 0.045) ** 2) for a, b, c, s in ((0.08, 0.05, 0.7, 0.7), (-0.1, -0.03, 0.95, 0.3), (0.02, -0.13, 0.3, -0.95), (-0.06, 0.11, 0.8, -0.6)))
    M.rev([(0.205, 0.0), (0.212, 0.012), (0.206, 0.030), (0.16, 0.044), (0.10, 0.054), (0.062, 0.058)], corcho, (22, 330), hit, 0.0028); M.rev([(0.213, 0.002), (0.222, 0.006), (0.224, 0.018), (0.218, 0.029), (0.206, 0.031)], cuero, (22, 240), lambda g, t, R, y: 0.0009 * np.cos(g * 70), 0.002); M.rev([(0.066, 0.055), (0.064, 0.060), (0.050, 0.066), (0.036, 0.082), (0.018, 0.094), (0.0, 0.098)], acero, (14, 90), None, 0.002)
    for i in range(6): M.T = rot('x', PI / 2) @ rot('y', i * PI / 3); M.T = M.T @ rot('x', 0, (0, 0.029, 0.196)); M.rev([(0.008, 0), (0.006, 0.0045), (0.0, 0.006)], acero, (5, 20), paso=0.0015)
    M.T = np.eye(4)


def arca(M):       # a big chest "sin tapa ni cosa que la cubriese": 1.15 x 0.56 x 0.54, the hinges still on
    w, h, d, e = 0.575, 0.54, 0.28, 0.026
    for sg in (1, -1):
        for y0, y1, s in ((0.03, 0.285, 1), (0.289, h, 2)): M.caja((-w, y0, sg * d - (e if sg > 0 else 0)), (w, y1 - 0.004 * s * (sg > 0), sg * d + (e if sg < 0 else 0)), robleX, 0.004, seed=s + sg * 3); M.caja((sg * w - (e if sg > 0 else 0), y0, -d + e), (sg * w + (e if sg < 0 else 0), y1, d - e), robleZ, 0.004, seed=5 + s + sg)
    M.caja((-w + e, 0.03, -d + e), (w - e, 0.055, d - e), lambda p, q: (robleX(p, q)[0] * 0.6, 0.9, 0.0), skip='y-')
    for x in (-0.40, 0.40): M.caja((x - 0.028, 0.025, d), (x + 0.028, h + 0.002, d + 0.0045), hierro, 0.002, skip='z-'); M.caja((x - 0.028, h - 0.001, d - e - 0.003), (x + 0.028, h + 0.004, d + 0.0045), hierro, 0.002, skip='y-'); M.caja((x - 0.022, h - 0.10, -d - 0.004), (x + 0.022, h + 0.035, -d), hierro, 0.002)
    for sx in (-1, 1):
        for sz in (-1, 1): M.caja((sx * w - 0.045 * (sx > 0) - 0.003, 0.0, sz * d - 0.045 * (sz > 0) - 0.003), (sx * w + 0.045 * (sx < 0) + 0.003, 0.05, sz * d + 0.045 * (sz < 0) + 0.003), roble, 0.004)
        a = np.linspace(0, PI, 7); M.tubo([(sx * (w + 0.014 + 0.018 * math.sin(q)), 0.33 - 0.055 * math.sin(q), 0.065 * math.cos(q)) for q in a], 0.0075, hierro, (6, 22))
    M.caja((-0.06, 0.36, d), (0.06, 0.50, d + 0.006), hierro, 0.003, skip='z-'); M.T = rot('x', PI / 2, (0, 0.425, d + 0.006)); M.rev([(0.013, 0), (0.012, 0.004), (0.006, 0.0045), (0.005, 0.0)], bronce, (8, 40), paso=0.001); M.T = np.eye(4)


def esportilla(M): # basket of palm for the alms; hangs from its two handles: the nail is at 0, 0, 0
    we = lambda g, t, R, y: 0.0030 * np.cos(g * 26 + PI * np.floor(y / 0.009)) * np.abs(np.sin(y * PI / 0.009)) ** 0.5; f = lambda y: y - 0.315
    M.T = rot('x', 0, (0, 0, 0.085)); M.rev([(0.0, f(0.004)), (0.055, f(0.0)), (0.074, f(0.012)), (0.088, f(0.05)), (0.094, f(0.10)), (0.090, f(0.145))], palma, (16, 330), we, 0.002); M.rev([(0.088, f(0.142)), (0.096, f(0.144)), (0.097, f(0.154)), (0.089, f(0.156)), (0.084, f(0.146)), (0.086, f(0.10)), (0.080, f(0.04)), (0.0, f(0.02))], palma, (16, 200), None, 0.003)
    for s in (-1, 1): M.tubo(curva([(-0.06, f(0.14), s * 0.066), (-0.05, f(0.22), s * 0.05), (0, f(0.312), -0.080), (0.05, f(0.22), s * 0.05), (0.06, f(0.14), s * 0.066)], 9), 0.0042, palma, (5, 22), lambda g, l: 0.0011 * np.sin(g * 3 + l * 500), 14)
    M.T = np.eye(4)
def almofia(M):    # white basin let into the wall, for the holy water: its back is at z 0
    M.rev([(0.0, 0.0), (0.075, 0.0), (0.085, 0.008), (0.135, 0.040), (0.178, 0.082), (0.186, 0.088), (0.183, 0.095), (0.170, 0.090), (0.128, 0.050), (0.080, 0.020), (0.0, 0.016)], loza, (24, 200), lambda g, t, R, y: 0.0012 * np.cos(g * 3 + 1), 0.003, arc=(0, 2 * PI)); co = V(0)
    g = np.arange(48 if M.hi else 14) / (48 if M.hi else 14) * 2 * PI; rr = np.linspace(0.152, 1e-4, 12 if M.hi else 2)[:, None]; q = np.stack([rr * np.sin(g), np.full((len(rr), len(g)), 0.072), rr * np.cos(g)], -1); M.grid(q, np.broadcast_to(rgb(150, 162, 160), q.shape), 0.04, 0.0, wrap=True)


def fregona(M):    # mop of esparto on a stick of 1.42; the hand holds it at y 0, the esparto is below, down to -1.16
    M.tubo(curva([(0.004, 0.34, 0), (0, 0, 0.002), (-0.003, -0.45, 0), (0, -0.90, 0)], 7), 0.0125, roble, (8, 26), lambda g, l: 0.0009 * np.cos(g * 3 + l * 3) + 0.0006 * np.sin(l * 30))
    M.T = rot('x', 0, (0, -0.90, 0)); M.rev([(0.013, 0.05), (0.030, 0.045), (0.036, 0.02), (0.036, -0.02), (0.042, -0.05)], esparto, (12, 220), lambda g, t, R, y: 0.0035 * np.abs(np.cos(g * 24)), 0.003); [M.rev([(0.037, y), (0.0405, y + 0.004), (0.037, y + 0.009)], soga, (12, 160), lambda g, t, R, yy: 0.0012 * np.cos(g * 50), 0.0015) for y in (-0.012, 0.0, 0.012)]; M.T = np.eye(4)
    rs = np.random.default_rng(3); N_ = 34
    for i in range(N_):
        a = i * 2.399; q = math.sqrt((i + 0.5) / N_); r0 = 0.030 * q; r1 = 0.125 * q + 0.012; L = 0.235 + 0.035 * rs.random(); w = rs.normal(0, 0.25); s = (math.sin(a), math.cos(a)); s2 = (math.sin(a + w), math.cos(a + w)); y = -0.915
        P = [(r0 * s[0], y, r0 * s[1]), ((r0 + r1) * 0.62 * s[0], y - L * 0.42, (r0 + r1) * 0.62 * s[1]), (r1 * s2[0], y - L * 0.80, r1 * s2[1]), (r1 * 1.12 * s2[0], y - L, r1 * 1.12 * s2[1])]; M.tubo(P, (0.0075, 0.0095, 0.0085, 0.005), esparto, (3, 12), lambda g, l, i=i: 0.0016 * np.cos(g * 5 + l * 90 + i), 9, seed=i * 0.7)


def cubo(M):       # pail of staves, 0.31 high; the water is drawn by the game at 0.235
    st = 14; r = lambda y: 0.135 + 0.035 * y / 0.31; ix = lambda g: np.floor(np.mod(g, 2 * PI) / (2 * PI) * st); e = lambda g: np.abs(np.mod(g, 2 * PI) / (2 * PI) * st - ix(g) - 0.5) * 2
    def t(p, d): g = np.arctan2(p[..., 0], p[..., 2]); c, ro, m = roble(p + ix(g)[..., None] * 1.3, d); wet = sst(0.16, 0.05, p[..., 1] % 50 + 0.03 * fbm(p, 12, 3)); return mix(c * (0.92 + 0.13 * np.sin(ix(g) * 2.7))[..., None], rgb(40, 28, 20), np.maximum(sst(0.9, 1.0, e(g)) * 0.8, wet * 0.45)), ro - 0.3 * wet, m
    M.rev([(0.0, 0.0), (r(0) - 0.004, 0.0), (r(0), 0.004), (r(0.15), 0.15), (r(0.31), 0.308), (r(0.31) - 0.014, 0.31), (r(0.2) - 0.016, 0.2), (r(0.05) - 0.016, 0.03)], t, (18, 260), lambda g, t, R, y: -0.0022 * sst(0.92, 1.0, e(g)), 0.004)
    for y in (0.04, 0.225): M.rev([(r(y), y - 0.001), (r(y) + 0.004, y), (r(y + 0.028) + 0.004, y + 0.028), (r(y + 0.028), y + 0.029)], hierro, (18, 200), None, 0.003)
    M.tubo(curva([(-0.168, 0.275, 0), (-0.172, 0.33, 0.03), (-0.12, 0.40, 0.115), (0, 0.42, 0.155), (0.12, 0.40, 0.115), (0.172, 0.33, 0.03), (0.168, 0.275, 0)], 13), 0.0085, soga, (6, 26), lambda g, l: 0.0022 * np.sin(g * 3 + l * 330), 12)


def silla(M):      # folding chair of slats, the kind of every parish hall: seat at 0.45, open. White is paint: the game tints it
    P = verde; M.tinta = V(0, 0, 0); w = 0.20
    for s in (-1, 1):
        for (z0, y0), (z1, y1), x in (((0.20, 0.0), (-0.235, 0.82), s * w), ((-0.21, 0.0), (0.19, 0.44), s * (w - 0.026))):
            a = np.array([x, y0, z0]); b = np.array([x, y1, z1]); L = np.linalg.norm(b - a); g = math.atan2(z1 - z0, y1 - y0); M.T = rot('x', g, a); M.caja((-0.011, 0, -0.018), (0.011, L, 0.018), P, 0.003, seed=x + z0)
    M.T = np.eye(4)
    for i in range(6): z = 0.175 - i * 0.066; M.caja((-w + 0.012, 0.437 + 0.004 * abs(i - 2.5), z - 0.027), (w - 0.012, 0.452 + 0.004 * abs(i - 2.5), z + 0.027), perm(P, 1, 0, 2), 0.003, seed=i)
    for t0, h in ((0.80, 0.060), (0.66, 0.045)): z = 0.20 - 0.435 * t0 / 0.82; M.T = rot('x', -0.488, (0, t0 - 0.03, z + 0.012)); M.caja((-w - 0.008, 0, 0), (w + 0.008, h, 0.013), perm(P, 1, 0, 2), 0.004, seed=t0 * 9); M.T = np.eye(4)
    M.tinta = V(1, 1, 1); M.tubo([(-w - 0.014, 0.225, 0.005), (0, 0.225, 0.005), (w + 0.014, 0.225, 0.005)], 0.0055, acero, (5, 18)); M.caja((-w + 0.026, 0.12, -0.115), (w - 0.026, 0.142, -0.103), roble)


def libro(M):      # the book of orders, open: 0.46 x 0.31, flat on a bench. The writing is a hand of 1613, seen from too far to read
    n, m = (220, 160) if M.hi else (8, 2); v = np.linspace(-1, 1, m)[:, None] * 0.15
    for s in (-1, 1):
        u = np.linspace(0, 1, n)[None]; x = s * (0.004 + 0.211 * u); y = 0.012 + 0.026 * np.sin(np.clip(u * 3.2, 0, 1) * PI / 2) * (1 - 0.55 * u ** 2) - 0.0 * u; co = np.stack([np.broadcast_to(x, (m, n)), np.broadcast_to(y, (m, n)), np.broadcast_to(-v, (m, n))], -1); co = co if s > 0 else co[:, ::-1]
        if M.hi: co[..., 1] += 0.0006 * fbm(co, 20, 3)
        def pag(p, q, s=s):
            X, Z = np.abs(p[..., 0]), p[..., 2]; c = mix(rgb(226, 206, 160), rgb(196, 168, 116), sst(0.2, 0.8, fbm(p + s, 14, 4) + sst(0.17, 0.215, X) * 0.5 + sst(0.12, 0.15, np.abs(Z)) * 0.4)); row = np.mod(Z, 0.0115) / 0.0115; k = np.floor(Z / 0.0115)
            ln = 0.5 + 0.22 * np.sin(X * 900 + k * 3) * np.sin(X * 310 + k * 5) + 0.12 * np.sin(X * 1700 + k); ink = np.exp(-((row - ln) / 0.13) ** 2) * (np.sin(X * 140 + k * 2.3) > -0.72) * (X > 0.030) * (X < 0.155 + 0.018 * np.sin(k * 4.7)) * (np.abs(Z) < 0.125) * (np.mod(k, 7) != 3)
            num = np.exp(-((row - 0.5 - 0.3 * np.sin(X * 1500)) / 0.2) ** 2) * (X > 0.178) * (X < 0.196) * (np.mod(k, 7) != 3) * (np.abs(Z) < 0.125); return mix(c, rgb(52, 30, 20), np.clip(ink + num, 0, 1) * 0.85), 0.9, 0.0
        M.grid(co, *pag(co, 0)); M.caja((min(0.003 * s, 0.226 * s), 0.0, -0.158), (max(0.003 * s, 0.226 * s), 0.006, 0.158), cuero, 0.002)
        for z in (-0.15, 0.15): e = np.stack([np.stack([x[0], np.full(n, 0.006), np.full(n, z)], -1), np.stack([x[0], y[0], np.full(n, z)], -1)]); e = e if (z > 0) == (s > 0) else e[:, ::-1]; M.grid(e, np.broadcast_to(rgb(206, 184, 138), e.shape), 0.9)
        e = np.stack([np.stack([np.full(m, x[0, -1]), np.full(m, 0.006), v[:, 0]], -1), np.stack([np.full(m, x[0, -1]), np.full(m, y[0, -1]), v[:, 0]], -1)]); e = e[:, ::-1] if s > 0 else e; M.grid(e, np.broadcast_to(rgb(206, 184, 138), e.shape), 0.9)


def mirilla(M):    # the peephole: a frame of 0.24 x 0.17 with a grille; the hole is dark behind. Lies on the door: its back is z 0
    for a, b in (((-0.12, -0.085, 0), (0.12, -0.060, 0.018)), ((-0.12, 0.060, 0), (0.12, 0.085, 0.018)), ((-0.12, -0.060, 0), (-0.092, 0.060, 0.018)), ((0.092, -0.060, 0), (0.12, 0.060, 0.018))): M.caja(a, b, hierro, 0.003, skip='z-')
    for x in (-0.046, 0.0, 0.046): M.tubo([(x, -0.066, 0.010), (x, 0, 0.012), (x, 0.066, 0.010)], 0.0050, hierro, (6, 20), cap=False)
    for x in (-0.106, 0.106):
        for y in (-0.072, 0.072): M.T = rot('x', PI / 2, (x, y, 0.018)); M.rev([(0.009, 0), (0.007, 0.005), (0.0, 0.0065)], hierro, (6, 22), paso=0.0015)
    M.T = np.eye(4)


def estera(M):     # mat of bulrush, 1.75 x 0.86, on the floor
    n, m = (520, 300) if M.hi else (9, 5); u = np.linspace(-1, 1, n)[None]; v = np.linspace(-1, 1, m)[:, None]; X = np.broadcast_to(u * 0.875, (m, n)); Z = -v * (0.43 + 0.006 * np.sin(u * 5)); y = 0.010 + 0.006 * np.sin(X * 3 + 1) * np.sin(Z * 5) + 0.030 * sst(0.85, 1.0, np.abs(u)) * sst(-0.2, 0.9, v * np.sign(u)); k = np.zeros((m, n))
    if M.hi: r_ = np.floor(Z / 0.022); k = 0.0032 * np.abs(np.sin(Z * PI / 0.022)) ** 0.6 + 0.0018 * np.sin(X * 2 * PI / 0.026 + r_ * PI)
    co = np.stack([X, y + k, Z], -1); M.grid(co, *enea(co, (k - 0.002) if M.hi else k))
    for rim in (co[0], co[-1, ::-1], co[::-1, 0], co[:, -1]): lo_ = rim * V(1, 0, 1); M.grid(np.stack([lo_, rim]), *enea(np.stack([lo_, rim]), 0))
def esterar(M):    # the same, rolled, standing or lying: 0.86 long on x, radius 0.12
    n = 200 if M.hi else 16; k_ = 60 if M.hi else 2; a = np.linspace(0, 2 * PI * 3.2, n * 3 if M.hi else 44); 
    we = lambda g, t, R, y: 0.003 * np.abs(np.sin(g * 15)) ** 0.6 + 0.0014 * np.sin(y * 2 * PI / 0.026 + np.floor(g * 15 / PI) * PI); M.T = rot('z', PI / 2, (0.43, 0.118, 0)); M.rev([(0.112, 0.0), (0.116, 0.004), (0.116, 0.43), (0.116, 0.856), (0.112, 0.86)], enea, (18, 460), we, 0.004)
    def esp(p, d): g = np.arctan2(p[..., 0], p[..., 2]); r = np.hypot(p[..., 0], p[..., 2]); q = np.mod(r / 0.014 - g / (2 * PI), 1); c, ro, m = enea(p, 0); return mix(c * 0.85, rgb(40, 28, 16), sst(0.62, 0.9, q)), ro, m
    for y, s in ((0.86, 1), (0.0, -1)): g = np.arange(200 if M.hi else 18) / (200 if M.hi else 18) * 2 * PI; rr = np.linspace(0.112, 1e-4, 50 if M.hi else 2)[:, None]; co = np.stack([rr * np.sin(g), np.full((len(rr), len(g)), y), rr * np.cos(g)], -1); M.grid(co if s > 0 else co[:, ::-1], *esp(co if s > 0 else co[:, ::-1], 0), wrap=True)
    M.T = np.eye(4)


PIEZAS_ = dict(banco=(banco, 1.5), cantaroRoto=(cantaroRoto, 2.0), jarrillo=(jarrillo, 2.2), maceta=(maceta, 1.6), espada=(espada, 2.4), broquel=(broquel, 1.6), arca=(arca, 0.9), esportilla=(esportilla, 2.0), almofia=(almofia, 1.4), fregona=(fregona, 1.8), cubo=(cubo, 1.5), silla=(silla, 1.0), libro=(libro, 2.6), mirilla=(mirilla, 3.0), estera=(estera, 0.8), esterar=(esterar, 0.9))
_T = _S[_S.index('sc = limpia(spp)'):].replace("enseres_{kind}", "ajuar_{kind}").replace("enseres.json", "ajuar.json").replace("'mesa': 0.01}", "'mesa': 0.01, 'fregona': 0.007, 'esportilla': 0.006, 'espada': 0.004, 'arca': 0.006}")
PIEZAS = PIEZAS_; exec(compile(_T, 'enseres(oven)', 'exec'))
