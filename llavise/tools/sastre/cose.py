"""Cloth: an implicit solver on the graphics card (NVIDIA Warp) for garments cut by patron.py.

Membrane after Baraff and Witkin (thread, weft and bias each with its own strength, rest shape = the flat pattern), quadratic bending, contact with the body and
with garments already worn, contact with itself, seams that were welded when the pattern was cut, held edges, elastic. One Newton step = conjugate gradients without
a matrix. `Cose(M, telas, ...)`, `.corre(n, ...)`, `.x()`.
"""
import numpy as np, warp as wp
wp.config.quiet = True; wp.init()
wp.set_module_options({'enable_backward': False})
V3, M3, F, I = wp.vec3, wp.mat33, wp.float32, wp.int32

# weight kg/m2, strength N/m along weft and thread and in shear, bending N m (weft, thread), friction, thickness m
TELAS = dict(
    pano=dict(peso=.42, ku=1300, kv=1600, ks=260, b=(4.5e-5, 6e-5), mu=.45, g=.0022),       # heavy woollen cloth: cassock, long cape
    lana=dict(peso=.27, ku=1100, kv=1400, ks=140, b=(1.8e-5, 2.4e-5), mu=.4, g=.0014),         # fine wool
    lino=dict(peso=.18, ku=1500, kv=1700, ks=120, b=(3e-5, 4e-5), mu=.4, g=.001),
    camisa=dict(peso=.13, ku=1300, kv=1500, ks=90, b=(1.6e-5, 2.2e-5), mu=.35, g=.0008),
    seda=dict(peso=.11, ku=900, kv=1100, ks=45, b=(4e-6, 6e-6), mu=.22, g=.0007),
    terciopelo=dict(peso=.36, ku=1000, kv=1300, ks=130, b=(4e-5, 5e-5), mu=.5, g=.002),
    vaquero=dict(peso=.40, ku=2200, kv=2600, ks=420, b=(6e-5, 1.1e-4), mu=.45, g=.0014),
    sarga=dict(peso=.29, ku=1900, kv=2200, ks=300, b=(3e-5, 5e-5), mu=.42, g=.0011),         # cotton twill: work trousers
    lona=dict(peso=.30, ku=2300, kv=2500, ks=620, b=(2.0e-4, 2.4e-4), mu=.4, g=.0016),         # coated canvas: work jacket
    punto=dict(peso=.17, ku=130, kv=240, ks=70, b=(7e-6, 9e-6), mu=.45, g=.0011),              # jersey: T-shirt
    canale=dict(peso=.34, ku=70, kv=420, ks=110, b=(4e-5, 9e-5), mu=.5, g=.003),               # ribbed knit: cuffs and waistbands, socks
    cuello=dict(peso=.55, ku=2600, kv=2600, ks=1000, b=(1.6e-3, 1.6e-3), mu=.4, g=.002),       # collar with its interlining
    raso=dict(peso=.26, ku=1400, kv=1600, ks=150, b=(5e-5, 7e-5), mu=.35, g=.0012),              # silk satin, double: sashes, ribbons
    muceta=dict(peso=.46, ku=1300, kv=1600, ks=230, b=(6e-5, 8e-5), mu=.5, g=.0022),         # wool lined with silk
    cuero=dict(peso=.75, ku=4000, kv=4000, ks=1500, b=(6e-4, 6e-4), mu=.5, g=.002),
)


@wp.func
def cpt(p: V3, a: V3, b: V3, c: V3):
    """closest point of a triangle: weights"""
    ab = b - a; ac = c - a; ap = p - a; d1 = wp.dot(ab, ap); d2 = wp.dot(ac, ap)
    if d1 <= 0. and d2 <= 0.: return V3(1., 0., 0.)
    bp = p - b; d3 = wp.dot(ab, bp); d4 = wp.dot(ac, bp)
    if d3 >= 0. and d4 <= d3: return V3(0., 1., 0.)
    vc = d1 * d4 - d3 * d2
    if vc <= 0. and d1 >= 0. and d3 <= 0.:
        t = d1 / (d1 - d3 + 1e-20); return V3(1. - t, t, 0.)
    cp = p - c; d5 = wp.dot(ab, cp); d6 = wp.dot(ac, cp)
    if d6 >= 0. and d5 <= d6: return V3(0., 0., 1.)
    vb = d5 * d2 - d1 * d6
    if vb <= 0. and d2 >= 0. and d6 <= 0.:
        t = d2 / (d2 - d6 + 1e-20); return V3(1. - t, 0., t)
    va = d3 * d6 - d5 * d4
    if va <= 0. and (d4 - d3) >= 0. and (d5 - d6) >= 0.:
        t = (d4 - d3) / ((d4 - d3) + (d5 - d6) + 1e-20); return V3(0., 1. - t, t)
    s = 1. / (va + vb + vc); return V3(va * s, vb * s, vc * s)


@wp.kernel
def k_estira(x: wp.array(dtype=V3), T: wp.array(dtype=wp.vec3i), D: wp.array(dtype=wp.vec4), A: wp.array(dtype=F), K: wp.array(dtype=V3), S: wp.array(dtype=wp.vec2), cf: F,
             f: wp.array(dtype=V3), nu: wp.array(dtype=V3), nv: wp.array(dtype=V3), wu_: wp.array(dtype=V3), wv_: wp.array(dtype=V3), H: wp.array(dtype=wp.vec4), P: wp.array(dtype=M3)):
    t = wp.tid(); q = T[t]; d = D[t]; a = x[q[1]] - x[q[0]]; b = x[q[2]] - x[q[0]]; wu = a * d[0] + b * d[2]; wv = a * d[1] + b * d[3]; k = K[t]; ar = A[t]
    lu = wp.length(wu) + 1e-9; lv = wp.length(wv) + 1e-9; eu = wu / lu; ev = wv / lv; su = S[t][0]; sv = S[t][1]; ku = k[0] * ar; kv = k[1] * ar; ks = k[2] * ar
    if lu < su: ku *= cf
    if lv < sv: kv *= cf
    c = wp.dot(eu, ev); gu = (ev - eu * c) / lu; gv = (eu - ev * c) / lv      # shear as the cosine between the threads: free of the stretch
    Pu = eu * (ku * (lu - su)) + gu * (ks * c); Pv = ev * (kv * (lv - sv)) + gv * (ks * c)
    f1 = -(Pu * d[0] + Pv * d[1]); f2 = -(Pu * d[2] + Pv * d[3]); wp.atomic_add(f, q[1], f1); wp.atomic_add(f, q[2], f2); wp.atomic_add(f, q[0], -(f1 + f2))
    tu = ku * wp.max(0., 1. - su / lu); tv = kv * wp.max(0., 1. - sv / lv); nu[t] = eu; nv[t] = ev; wu_[t] = gu; wv_[t] = gv; H[t] = wp.vec4(ku, kv, tu, tv)
    E = wp.identity(n=3, dtype=F); Hu = wp.outer(eu, eu) * (ku - tu) + E * tu + wp.outer(gu, gu) * ks; Hv = wp.outer(ev, ev) * (kv - tv) + E * tv + wp.outer(gv, gv) * ks; Hx = wp.outer(gu, gv) * ks
    for i in range(3):
        du = d[2]; dv = d[3]
        if i == 0:
            du = -(d[0] + d[2]); dv = -(d[1] + d[3])
        if i == 1:
            du = d[0]; dv = d[1]
        wp.atomic_add(P, q[i], Hu * (du * du) + Hv * (dv * dv) + (Hx + wp.transpose(Hx)) * (du * dv))


@wp.kernel
def k_estira_H(p: wp.array(dtype=V3), T: wp.array(dtype=wp.vec3i), D: wp.array(dtype=wp.vec4), A: wp.array(dtype=F), K: wp.array(dtype=V3), nu: wp.array(dtype=V3), nv: wp.array(dtype=V3), gu: wp.array(dtype=V3), gv: wp.array(dtype=V3), H: wp.array(dtype=wp.vec4), r: wp.array(dtype=V3)):
    t = wp.tid(); q = T[t]; d = D[t]; a = p[q[1]] - p[q[0]]; b = p[q[2]] - p[q[0]]; u = a * d[0] + b * d[2]; v = a * d[1] + b * d[3]; h = H[t]; s = K[t][2] * A[t] * (wp.dot(gu[t], u) + wp.dot(gv[t], v))
    Pu = nu[t] * ((h[0] - h[2]) * wp.dot(nu[t], u)) + u * h[2] + gu[t] * s; Pv = nv[t] * ((h[1] - h[3]) * wp.dot(nv[t], v)) + v * h[3] + gv[t] * s
    f1 = Pu * d[0] + Pv * d[1]; f2 = Pu * d[2] + Pv * d[3]; wp.atomic_add(r, q[1], f1); wp.atomic_add(r, q[2], f2); wp.atomic_add(r, q[0], -(f1 + f2))


@wp.kernel
def k_dobla(x: wp.array(dtype=V3), E: wp.array(dtype=wp.vec4i), Q: wp.array(dtype=wp.vec4), k: wp.array(dtype=F), rc: wp.array(dtype=F), f: wp.array(dtype=V3), P: wp.array(dtype=M3)):
    e = wp.tid(); q = E[e]; w = Q[e]; s = x[q[0]] * w[0] + x[q[1]] * w[1] + x[q[2]] * w[2] + x[q[3]] * w[3]
    if rc[e] != 0.: # a crease pressed in: rest curvature towards the right side of the cloth
        n = wp.normalize(wp.cross(x[q[1]] - x[q[0]], x[q[2]] - x[q[0]]) + wp.cross(x[q[3]] - x[q[0]], x[q[1]] - x[q[0]])); s = s - n * rc[e]
    for i in range(4):
        wp.atomic_add(f, q[i], s * (-k[e] * w[i])); wp.atomic_add(P, q[i], wp.identity(n=3, dtype=F) * (k[e] * w[i] * w[i]))


@wp.kernel
def k_dobla_H(p: wp.array(dtype=V3), E: wp.array(dtype=wp.vec4i), Q: wp.array(dtype=wp.vec4), k: wp.array(dtype=F), r: wp.array(dtype=V3)):
    e = wp.tid(); q = E[e]; w = Q[e]; s = (p[q[0]] * w[0] + p[q[1]] * w[1] + p[q[2]] * w[2] + p[q[3]] * w[3]) * k[e]
    for i in range(4): wp.atomic_add(r, q[i], s * w[i])


@wp.kernel
def k_inercia(x: wp.array(dtype=V3), y: wp.array(dtype=V3), m: wp.array(dtype=F), dt: F, f: wp.array(dtype=V3), P: wp.array(dtype=M3), C: wp.array(dtype=M3), fijo: wp.array(dtype=wp.vec4), kf: F):
    i = wp.tid(); a = m[i] / (dt * dt); f[i] = (y[i] - x[i]) * a; P[i] = wp.identity(n=3, dtype=F) * a; C[i] = P[i]; g = fijo[i]
    if g[3] > 0.:
        f[i] += (V3(g[0], g[1], g[2]) - x[i]) * (kf * g[3]); P[i] += wp.identity(n=3, dtype=F) * (kf * g[3]); C[i] += wp.identity(n=3, dtype=F) * (kf * g[3])


@wp.kernel
def k_cuerpo(mesh: wp.uint64, x: wp.array(dtype=V3), x0: wp.array(dtype=V3), mv: wp.array(dtype=V3), bo: wp.array(dtype=F), ar: wp.array(dtype=F), g: wp.array(dtype=F), extra: F, k: F, mu: wp.array(dtype=F), alc: F, f: wp.array(dtype=V3), P: wp.array(dtype=M3), C: wp.array(dtype=M3)):
    i = wp.tid(); q = wp.mesh_query_point_sign_normal(mesh, x[i], alc)
    if not q.result: return
    p = wp.mesh_eval_position(mesh, q.face, q.u, q.v); d = x[i] - p; l = wp.length(d)
    if l < 1e-7: return
    n = d / l * q.sign; s = l * q.sign; h = g[i] + extra
    if s >= h: return
    me = wp.mesh_get(mesh); w = V3(q.u, q.v, 1. - q.u - q.v)
    if bo[me.indices[q.face * 3]] * w[0] + bo[me.indices[q.face * 3 + 1]] * w[1] + bo[me.indices[q.face * 3 + 2]] * w[2] > .98: return   # past an open edge (hem, cuff) there is no inside: without this the edge sucks the cloth in
    kk = k * ar[i]; fn = kk * (h - s); nn = wp.outer(n, n); vb = mv[me.indices[q.face * 3]] * w[0] + mv[me.indices[q.face * 3 + 1]] * w[1] + mv[me.indices[q.face * 3 + 2]] * w[2]
    ut = (x[i] - x0[i]) - vb; ut = ut - n * wp.dot(n, ut); c = mu[i] * wp.min(fn, kk * h) / wp.max(wp.length(ut), 2e-4); T = (wp.identity(n=3, dtype=F) - nn) * c
    f[i] += n * fn - ut * c; M = nn * kk + T; P[i] += M; C[i] += M


@wp.func
def unidos(vj: wp.array(dtype=I), a0: I, a1: I, ia: I, ib: I, ic: I):
    for j in range(a0, a1):
        if vj[j] == ia or vj[j] == ib or vj[j] == ic: return True
    return False


@wp.kernel
def k_roce(mesh: wp.uint64, x: wp.array(dtype=V3), g: wp.array(dtype=F), ar: wp.array(dtype=F), k: F, vi: wp.array(dtype=I), vj: wp.array(dtype=I), f: wp.array(dtype=V3), P: wp.array(dtype=M3), C: wp.array(dtype=M3), x0: wp.array(dtype=V3), mu: F):
    i = wp.tid(); p = x[i]; r = g[i] * 2.; b = V3(r, r, r); q = wp.mesh_query_aabb(mesh, p - b, p + b); me = wp.mesh_get(mesh); t = I(0); a0 = vi[i]; a1 = vi[i + 1]; n0 = I(0)
    while wp.mesh_query_aabb_next(q, t):
        ia = me.indices[t * 3]; ib = me.indices[t * 3 + 1]; ic = me.indices[t * 3 + 2]
        if ia == i or ib == i or ic == i: continue
        w = cpt(p, x[ia], x[ib], x[ic]); c = x[ia] * w[0] + x[ib] * w[1] + x[ic] * w[2]; d = p - c; l = wp.length(d)
        if l >= r or l < 1e-7: continue
        if unidos(vj, a0, a1, ia, ib, ic): continue
        n = d / l; kk = k * ar[i]; F_ = n * (kk * (r - l)); H = wp.outer(n, n) * kk; du = (p - x0[i]) - ((x[ia] - x0[ia]) * w[0] + (x[ib] - x0[ib]) * w[1] + (x[ic] - x0[ic]) * w[2]); du = du - n * wp.dot(n, du); ct = mu * kk * (r - l) / wp.max(wp.length(du), 4e-4)
        F_ = F_ - du * ct; H = H + (wp.identity(n=3, dtype=F) - wp.outer(n, n)) * ct
        wp.atomic_add(f, i, F_); wp.atomic_add(P, i, H); wp.atomic_add(C, i, H)
        wp.atomic_add(f, ia, F_ * -w[0]); wp.atomic_add(P, ia, H * w[0]); wp.atomic_add(C, ia, H * w[0])
        wp.atomic_add(f, ib, F_ * -w[1]); wp.atomic_add(P, ib, H * w[1]); wp.atomic_add(C, ib, H * w[1])
        wp.atomic_add(f, ic, F_ * -w[2]); wp.atomic_add(P, ic, H * w[2]); wp.atomic_add(C, ic, H * w[2])
        n0 += 1
        if n0 > 24: break


@wp.kernel
def k_muelle(x: wp.array(dtype=V3), S: wp.array(dtype=wp.vec2i), L: wp.array(dtype=wp.vec2), f: wp.array(dtype=V3), P: wp.array(dtype=M3), n_: wp.array(dtype=M3), z: F):
    s = wp.tid(); a = S[s][0]; b = S[s][1]; d = x[b] - x[a]; l = wp.length(d) + 1e-9; n = d / l; k = L[s][1] * z; c = l - L[s][0]; g = n * (k * c); wp.atomic_add(f, a, g); wp.atomic_add(f, b, -g); t = wp.max(0., 1. - L[s][0] / l); H = wp.outer(n, n) * (k * (1. - t)) + wp.identity(n=3, dtype=F) * (k * t)
    n_[s] = H; wp.atomic_add(P, a, H); wp.atomic_add(P, b, H)


@wp.kernel
def k_muelle_H(p: wp.array(dtype=V3), S: wp.array(dtype=wp.vec2i), n_: wp.array(dtype=M3), r: wp.array(dtype=V3)):
    s = wp.tid(); a = S[s][0]; b = S[s][1]; q = n_[s] * (p[a] - p[b]); wp.atomic_add(r, a, q); wp.atomic_add(r, b, -q)


@wp.kernel
def k_inv(P: wp.array(dtype=M3), R: wp.array(dtype=M3)):
    i = wp.tid(); R[i] = wp.inverse(P[i])
@wp.kernel
def k_diag(p: wp.array(dtype=V3), C: wp.array(dtype=M3), r: wp.array(dtype=V3)):
    i = wp.tid(); r[i] = C[i] * p[i]
@wp.kernel
def k_mul(R: wp.array(dtype=M3), r: wp.array(dtype=V3), z: wp.array(dtype=V3)):
    i = wp.tid(); z[i] = R[i] * r[i]
@wp.kernel
def k_ini(f: wp.array(dtype=V3), r: wp.array(dtype=V3), d: wp.array(dtype=V3)):
    i = wp.tid(); r[i] = f[i]; d[i] = V3(0., 0., 0.)
@wp.kernel
def k_dot(a: wp.array(dtype=V3), b: wp.array(dtype=V3), s: wp.array(dtype=wp.float64)):
    i = wp.tid(); wp.atomic_add(s, 0, wp.float64(wp.dot(a[i], b[i])))
@wp.kernel
def k_xr(a: wp.array(dtype=wp.float64), b: wp.array(dtype=wp.float64), p: wp.array(dtype=V3), q: wp.array(dtype=V3), d: wp.array(dtype=V3), r: wp.array(dtype=V3)):
    i = wp.tid(); s = F(a[0] / wp.max(b[0], wp.float64(1e-30))); d[i] += p[i] * s; r[i] -= q[i] * s
@wp.kernel
def k_p(a: wp.array(dtype=wp.float64), b: wp.array(dtype=wp.float64), z: wp.array(dtype=V3), p: wp.array(dtype=V3)):
    i = wp.tid(); p[i] = z[i] + p[i] * F(a[0] / wp.max(b[0], wp.float64(1e-30)))
@wp.kernel
def k_avanza(d: wp.array(dtype=V3), x: wp.array(dtype=V3), x0: wp.array(dtype=V3), tope: F):
    i = wp.tid(); y = x[i] + d[i]; u = y - x0[i]; l = wp.length(u)
    if l > tope: y = x0[i] + u * (tope / l)
    x[i] = y
@wp.kernel
def k_pred(x: wp.array(dtype=V3), v: wp.array(dtype=V3), dt: F, g: F, y: wp.array(dtype=V3), x0: wp.array(dtype=V3)):
    i = wp.tid(); x0[i] = x[i]; y[i] = x[i] + v[i] * dt + V3(0., -g * dt * dt, 0.)
@wp.kernel
def k_vel(x: wp.array(dtype=V3), x0: wp.array(dtype=V3), dt: F, am: F, v: wp.array(dtype=V3)):
    i = wp.tid(); v[i] = (x[i] - x0[i]) * (am / dt)
@wp.kernel
def k_mueve(a: wp.array(dtype=V3), b: wp.array(dtype=V3), t: F, o: wp.array(dtype=V3), mv: wp.array(dtype=V3)):
    i = wp.tid(); n = wp.lerp(a[i], b[i], t); mv[i] = n - o[i]; o[i] = n
@wp.kernel
def k_copia3(a: wp.array(dtype=V3), b: wp.array(dtype=V3)):
    i = wp.tid(); b[i] = a[i]


class Cose:
    def __init__(s, M, tela_de, capas=(), dev='cuda:0', escala_b=1., comp=.35, goma=None, pliegue=None, muelles=None):
        """M from Prenda.malla; tela_de: name of the cloth of each piece (list by index); capas: [(X, T, clearance)] what is underneath: body first, then garments worn"""
        s.d = dev; X, T, U, pz = M['X'], M['T'], M['U'], M['pz']; n = len(X); s.n = n; s.T0 = T; P = [TELAS[t] if isinstance(t, str) else t for t in tela_de]; ar = lambda a, t: wp.array(a, dtype=t, device=dev)
        d1, d2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; A = .5 * np.abs(det); Di = np.stack([d2[:, 1], -d2[:, 0], -d1[:, 1], d1[:, 0]], 1) / det[:, None]   # rows: d/du, d/dv of the two edges
        s.D = ar(Di, wp.vec4); s.A = ar(A, F); s.K = ar(np.array([[P[i]['ku'], P[i]['kv'], P[i]['ks']] for i in pz], np.float32), V3); s.S = ar(np.ones((len(T), 2)) if goma is None else goma, wp.vec2); s.T = ar(T, wp.vec3i)
        ma = np.bincount(T.ravel(), np.repeat(A * np.array([P[i]['peso'] for i in pz]) / 3, 3), n); av = np.bincount(T.ravel(), np.repeat(A / 3, 3), n); s.m = ar(ma, F); s.ar = ar(av, F); s.g = ar(np.bincount(T.ravel(), np.repeat(A * np.array([P[i]['g'] for i in pz]) / 3, 3), n) / av, F); s.mu = ar(np.bincount(T.ravel(), np.repeat(A * np.array([P[i]['mu'] for i in pz]) / 3, 3), n) / av, F)
        L_ = np.linalg.norm(U - np.roll(U, 1, 1), axis=2).mean(1); s.gr = ar(np.maximum(np.bincount(T.ravel(), np.repeat(A * np.array([P[i]['g'] for i in pz]) / 3, 3), n) / av, .17 * np.bincount(T.ravel(), np.repeat(L_ * A / 3, 3), n) / av), F)   # a coarse mesh keeps its layers further apart, or it slips between its own points
        s.E, Q, kb, s.par = bisagras(T, U, pz, P, A); s.kb = ar(kb * escala_b, F); s.kb0 = kb * escala_b; s.nE = len(s.E); s.Ew = ar(s.E, wp.vec4i); s.Q = ar(Q, wp.vec4); s.rc = ar(np.zeros(s.nE) if pliegue is None else pliegue(s, X, T, U, pz), F); s.cf = comp
        vi, vj = anillos(T, n, M.get('hoja')); s.vi, s.vj = ar(vi, I), ar(vj, I); z3 = lambda: wp.zeros(n, dtype=V3, device=dev); zm = lambda: wp.zeros(n, dtype=M3, device=dev)
        s._x = ar(X, V3); s.v, s.y, s.x0, s.f, s.r, s.z, s.p, s.q, s.dx = [z3() for _ in range(9)]; s.P, s.C, s.R = zm(), zm(), zm(); t3 = lambda: wp.zeros(len(T), dtype=V3, device=dev); s.nu, s.nv, s.gu, s.gv = t3(), t3(), t3(), t3(); s.H = wp.zeros(len(T), dtype=wp.vec4, device=dev); s.a, s.b = [wp.zeros(1, dtype=wp.float64, device=dev) for _ in range(2)]
        s.fijo = wp.zeros(n, dtype=wp.vec4, device=dev); s.kf = 0.; s.propia = wp.Mesh(points=ar(X, V3), indices=ar(T.ravel(), I)); s.capas = []
        for q in capas: XX, TT, h = q[:3]; s.capas.append(dict(m=wp.Mesh(points=ar(XX, V3), indices=ar(TT.ravel(), I)), mv=wp.zeros(len(XX), dtype=V3, device=dev), bo=ar(orilla(TT, len(XX)), F), h=h, a=None, alc=q[3] if len(q) > 3 else .06))
        s.nm = 0
        if muelles is not None and len(muelles[0]): s.nm = len(muelles[0]); s.ms, s.ml = ar(muelles[0], wp.vec2i), ar(np.c_[muelles[1], muelles[2]], wp.vec2); s.mH = wp.zeros(s.nm, dtype=M3, device=dev)
        s.G = {}
    def x(s): return s._x.numpy().astype(float)
    def pon(s, X): s._x.assign(np.asarray(X, np.float32)); s.v.zero_()
    def sujeta(s, i, X, k=1.): a = s.fijo.numpy(); a[i, :3] = X; a[i, 3] = k; s.fijo.assign(a)
    def suelta(s): s.fijo.zero_()
    def mueve(s, X1, k=0): c = s.capas[k]; c['a'] = wp.clone(c['m'].points); c['b'] = wp.array(X1, dtype=V3, device=s.d)

    def _paso(s, dt, g, am, tope, cg, nw, kc, propio, extra, zm):
        L = lambda k, n, *a: wp.launch(k, dim=n, inputs=list(a), device=s.d); n = s.n; L(k_pred, n, s._x, s.v, dt, g, s.y, s.x0)
        for it in range(nw):
            L(k_inercia, n, s._x, s.y, s.m, dt, s.f, s.P, s.C, s.fijo, s.kf); L(k_estira, len(s.T), s._x, s.T, s.D, s.A, s.K, s.S, s.cf, s.f, s.nu, s.nv, s.gu, s.gv, s.H, s.P); L(k_dobla, s.nE, s._x, s.Ew, s.Q, s.kb, s.rc, s.f, s.P)
            for c in s.capas: L(k_cuerpo, n, c['m'].id, s._x, s.x0, c['mv'], c['bo'], s.ar, s.g, c['h'] + extra, kc, s.mu, c['alc'], s.f, s.P, s.C)
            if s.nm: L(k_muelle, s.nm, s._x, s.ms, s.ml, s.f, s.P, s.mH, zm)
            if propio: L(k_copia3, n, s._x, s.propia.points); s.propia.refit(); L(k_roce, n, s.propia.id, s._x, s.gr, s.ar, kc * .5, s.vi, s.vj, s.f, s.P, s.C, s.x0, .3)
            L(k_inv, n, s.P, s.R); L(k_ini, n, s.f, s.r, s.dx); L(k_mul, n, s.R, s.r, s.z); wp.copy(s.p, s.z); s.a.zero_(); L(k_dot, n, s.r, s.z, s.a)
            for j in range(cg):
                L(k_diag, n, s.p, s.C, s.q); L(k_estira_H, len(s.T), s.p, s.T, s.D, s.A, s.K, s.nu, s.nv, s.gu, s.gv, s.H, s.q); L(k_dobla_H, s.nE, s.p, s.Ew, s.Q, s.kb, s.q)
                if s.nm: L(k_muelle_H, s.nm, s.p, s.ms, s.mH, s.q)
                s.b.zero_(); L(k_dot, n, s.p, s.q, s.b); L(k_xr, n, s.a, s.b, s.p, s.q, s.dx, s.r); L(k_mul, n, s.R, s.r, s.z); wp.copy(s.b, s.a); s.a.zero_(); L(k_dot, n, s.r, s.z, s.a); L(k_p, n, s.a, s.b, s.z, s.p)
            L(k_avanza, n, s.dx, s._x, s.x0, tope)
        L(k_vel, n, s._x, s.x0, dt, am, s.v)

    def corre(s, pasos, dt=1 / 60, g=9.8, am=.97, tope=.01, cg=60, nw=2, kc=3e5, propio=False, extra=0., kf=None, mide=0, zm=1.):
        if kf is not None: s.kf = kf
        key = (dt, g, am, tope, cg, nw, kc, propio, extra, s.kf, zm); mov = any(c['a'] is not None for c in s.capas)
        if key not in s.G:
            with wp.ScopedCapture(device=s.d) as c: s._paso(*key[:9], zm=zm)
            s.G[key] = c.graph
        for i in range(pasos):
            if mov:
                for c in s.capas:
                    if c['a'] is not None: wp.launch(k_mueve, dim=len(c['mv']), inputs=[c['a'], c['b'], (i + 1) / pasos, c['m'].points, c['mv']], device=s.d); c['m'].refit()
            wp.capture_launch(s.G[key])
            if mide and (i + 1) % mide == 0: v = np.linalg.norm(s.v.numpy(), axis=1); print(f'   {i + 1:4d}  mean speed {v.mean() * 100:.2f} cm/s  max {v.max() * 100:.1f}', flush=True)
        for c in s.capas: c['a'] = None; c['mv'].zero_()
        return s

    def plancha(s, X, z, k=1.):
        """a fold pressed with the iron: the edges z of the mesh (mask over s.E) want the angle they have in the shape X, k times as firmly as the cloth bends"""
        x = np.asarray(X)[s.E]; v = (s.Q.numpy()[..., None] * x).sum(1); n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]) + np.cross(x[:, 3] - x[:, 0], x[:, 1] - x[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20); s.rc.assign(np.where(z, (v * n).sum(1), s.rc.numpy())); s.kb.assign(np.where(z, s.kb0 * k, s.kb.numpy()))

    def tension(s):
        """stretch along weft and thread of each triangle"""
        x = s.x(); D = s.D.numpy(); a, b = x[s.T0[:, 1]] - x[s.T0[:, 0]], x[s.T0[:, 2]] - x[s.T0[:, 0]]; return np.linalg.norm(a * D[:, :1] + b * D[:, 2:3], axis=1), np.linalg.norm(a * D[:, 1:2] + b * D[:, 3:4], axis=1)


def orilla(T, n):
    """1 at the points on an open edge"""
    E = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); o = np.zeros(n, np.float32); o[u[c == 1]] = 1; return o


def bisagras(T, U, pz, P, A):
    """pairs of triangles that share an edge, with the weights of quadratic bending taken from the flat pattern"""
    m = len(T); E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); t = np.tile(np.arange(m), 3); o = np.repeat([2, 0, 1], m); e0 = np.repeat([0, 1, 2], m); e1 = np.repeat([1, 2, 0], m); K = np.sort(E, 1); q = np.lexsort((K[:, 1], K[:, 0])); K2 = K[q]; same = np.flatnonzero((K2[1:] == K2[:-1]).all(1)); a, b = q[same], q[same + 1]
    ta, tb = t[a], t[b]; i0, i1 = E[a, 0], E[a, 1]; flip = E[b, 0] == i0
    def cots(tt, c0, c1, co): p0, p1, p2 = U[tt, c0], U[tt, c1], U[tt, co]; e = p1 - p0; f = p2 - p0; g = p2 - p1; cr = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]); return (e * f).sum(1) / cr, -(e * g).sum(1) / cr, np.linalg.norm(e, axis=1), e
    ca0, ca1, la, ea = cots(ta, e0[a], e1[a], o[a]); b0 = np.where(flip, e0[b], e1[b]); b1 = np.where(flip, e1[b], e0[b]); cb0, cb1, lb, eb = cots(tb, b0, b1, o[b])
    Q = np.stack([ca1 + cb1, ca0 + cb0, -ca0 - ca1, -cb0 - cb1], 1); ang = np.abs(ea[:, 0]) / np.maximum(la, 1e-9); B = np.array([p['b'] for p in P]); bw = lambda tt, an: B[pz[tt], 1] * an ** 2 + B[pz[tt], 0] * (1 - an ** 2)   # an edge along the weft bends the thread
    k = 3. / (A[ta] + A[tb]) * .5 * (bw(ta, ang) + bw(tb, ang)); return np.stack([i0, i1, T[ta, o[a]], T[tb, o[b]]], 1), Q, k, (ta, tb)


def anillos(T, n, hoja=None):
    """neighbours of each point as far as two edges away: they do not count as touching. hoja: sheet of each point (-1 on the seams); points of two sheets do touch, however near the seam (a collar turned down over its garment)"""
    from scipy.sparse import coo_matrix
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = coo_matrix((np.ones(2 * len(E), np.int32), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); B = (A @ A + A).tocsr()
    if hoja is not None: B = B.tocoo(); k = (hoja[B.row] == hoja[B.col]) | (hoja[B.row] < 0) | (hoja[B.col] < 0); B = coo_matrix((B.data[k], (B.row[k], B.col[k])), (n, n)).tocsr()
    B.sort_indices(); return B.indptr, B.indices
