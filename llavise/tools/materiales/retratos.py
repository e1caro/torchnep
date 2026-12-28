# Ten portraits of people who never were, for the frames of the market: every head is a formula (balls and capsules melted into each other), lit as in
# a photographer's studio and printed as they were in 1890-1950. No photograph, no scan, nobody's likeness: the numbers in GENTE are all there is of them.
#   python retratos.py <work folder> [--hoja out.jpg]      writes <work folder>/retratos/0..9.png (384 x 480), which enseres4.py puts on its sheet. Needs numpy, Pillow; quicker with cupy
import sys, os, math, numpy as np
from PIL import Image
from scipy import ndimage as ndi
try: import cupy as xp; xp.zeros(1) + 1; host = xp.asnumpy
except Exception: xp = np; host = lambda a: a
W, H_, PI = int(os.environ.get('ANCHO', 384)), int(os.environ.get('ANCHO', 384)) * 5 // 4, math.pi; K = W / 512
v3 = lambda *q: xp.array(q, xp.float32)
ln = lambda p: xp.sqrt((p * p).sum(-1)); dot = lambda a, b: (a * b).sum(-1); nz = lambda a: a / xp.maximum(ln(a), 1e-9)[..., None]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(xp.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = xp.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def elip(p, c, r): q = (p - v3(*c)); r = v3(*r); k0, k1 = ln(q / r), ln(q / (r * r)); return k0 * (k0 - 1) / xp.maximum(k1, 1e-6)
def cap(p, a, b, r, r2=None): a, b = v3(*a), v3(*b); pa, ba = p - a, b - a; h = xp.clip(dot(pa, ba) / float((ba * ba).sum()), 0, 1); return ln(pa - ba * h[..., None]) - (r + ((r2 if r2 is not None else r) - r) * h)
esf = lambda p, c, r: ln(p - v3(*c)) - r
def hash3(i, j, k): h = (i * 374761393 + j * 668265263 + k * 1440662683) & 0x7fffffff; h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; return ((h ^ (h >> 16)) & 0xffff).astype(xp.float32) / 65535
def ruido(p):
    f = xp.floor(p); i = f.astype(xp.int64); t = p - f; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + hash3(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return r * 2 - 1
def fbm(p, o=3): return sum(ruido(p * 2.03 ** k + 17.3 * k) * 0.5 ** k for k in range(o))
sim = lambda p: xp.stack([xp.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)

# s: 1 man 0 woman; edad 0..1; ancho, largo: of the face; nariz: length, width; ojos: how open; pelo, barba, bigote, gorro, traje: which; giro, cabeceo: how the head is turned; tono: of the skin; luz: the side the window is on
GENTE = [dict(s=0, edad=0.75, ancho=1.0, largo=0.99, nariz=(1.05, 1.1), ojos=0.85, pelo='mono', cano=0.8, traje='luto', giro=0.22, cabeceo=-0.02, tono=0.62, luz=-1),
         dict(s=1, edad=0.55, ancho=1.02, largo=1.02, nariz=(1.12, 1.1), ojos=0.9, pelo='raya', cano=0.15, bigote='grande', traje='chaqueta', giro=-0.25, cabeceo=0.0, tono=0.55, luz=1),
         dict(s=0, edad=0.15, ancho=0.96, largo=0.98, nariz=(0.92, 0.9), ojos=1.05, pelo='mantilla', cano=0, traje='blusa', giro=-0.32, cabeceo=0.03, tono=0.68, luz=1),
         dict(s=1, edad=0.3, ancho=0.98, largo=1.0, nariz=(1.0, 1.0), ojos=0.95, pelo='raya', cano=0, gorro='cordobes', traje='corto', giro=0.3, cabeceo=0.02, tono=0.5, luz=-1),
         dict(s=1, edad=0.85, ancho=1.0, largo=1.04, nariz=(1.15, 1.2), ojos=0.75, pelo='calvo', cano=0.9, barba=1, bigote='grande', traje='chaqueta', giro=0.12, cabeceo=0.0, tono=0.6, luz=1),
         dict(s=0, edad=0.35, ancho=1.0, largo=0.97, nariz=(0.95, 0.95), ojos=1.0, pelo='ondas', cano=0, traje='collar', giro=0.26, cabeceo=-0.03, tono=0.66, luz=-1),
         dict(s=1, edad=0.2, ancho=0.96, largo=0.98, nariz=(0.98, 0.95), ojos=1.0, pelo='corto', cano=0, gorro='plato', traje='guerrera', giro=-0.15, cabeceo=0.0, tono=0.55, luz=1),
         dict(s=0, edad=0.5, ancho=1.05, largo=0.98, nariz=(1.0, 1.05), ojos=0.9, pelo='mono', cano=0.25, traje='manton', giro=-0.2, cabeceo=0.0, tono=0.52, luz=-1),
         dict(s=1, edad=0.65, ancho=1.08, largo=0.98, nariz=(1.05, 1.2), ojos=0.82, pelo='corto', cano=0.5, gorro='boina', bigote='fino', traje='blusa_h', giro=0.2, cabeceo=0.02, tono=0.45, luz=1),
         dict(s=0, edad=0.95, ancho=0.98, largo=1.0, nariz=(1.12, 1.1), ojos=0.7, pelo='panuelo', cano=1, traje='luto', giro=-0.1, cabeceo=0.05, tono=0.55, luz=-1)]


def cabeza(g, n):
    """The distances to the head, the hair and what is worn, and what each point is made of."""
    s, e, an, la = g['s'], g['edad'], g['ancho'], g['largo']; nl, nw = g['nariz']; cg, sg_, cc, sc = math.cos(g['giro']), math.sin(g['giro']), math.cos(g['cabeceo']), math.sin(g['cabeceo']); ma = 1.0 if s else 0.93
    def gira(p): x, y, z = p[..., 0], p[..., 1] + 0.1, p[..., 2] + 0.02; x, z = cg * x - sg_ * z, sg_ * x + cg * z; y, z = cc * y - sc * z, sc * y + cc * z; return xp.stack([x / an, (y - 0.1) / la, z - 0.02], -1)
    def cara(h):
        q = sim(h); y = h[..., 1]; d = elip(h, (0, 0.028, -0.012), (0.0735, 0.092, 0.092)); d = smin(d, elip(h, (0, -0.038, 0.018), (0.0555 * (1.03 if s else 0.96), 0.076, 0.0655)), 0.03); d = smin(d, elip(q, (0.04, -0.018, 0.046), (0.0225, 0.021, 0.025)), 0.026)      # skull, face, cheekbones
        d = smin(d, elip(q, (0.0405 if s else 0.0345, -0.064, 0.004), (0.0165, 0.026, 0.034)), 0.034 if s else 0.03); d = smin(d, elip(h, (0, -0.1, 0.062), (0.019 * (1.15 if s else 0.92), 0.0155, 0.0155)), 0.026)      # jaw, chin
        d = smin(d, cap(q, (0.006, 0.0185, 0.0805), (0.043, 0.0195, 0.0655), 0.0085 if s else 0.0062, 0.006), 0.016); d = smax(d, -elip(q, (0.0315, 0.0005, 0.0925), (0.0195, 0.0125, 0.0175)), 0.014); d = smax(d, -esf(q, (0.06, -0.05, 0.078), 0.009 + 0.011 * e), 0.036)      # brow, sockets, hollow of the cheek
        ojo = esf(q, (0.0308, -0.0008, 0.0667), 0.0125); ab = 0.0051 * g['ojos']; r2 = ((q[..., 0] - 0.0308) / 0.0146) ** 2 + ((y + 0.0012 - 0.0012 * (q[..., 0] - 0.0308) / 0.013) / ab) ** 2; lid = xp.maximum(esf(q, (0.0308, -0.0004, 0.0668), 0.01395), (1 - r2) * 0.0035); d = smin(d, lid, 0.0045)
        d = smin(d, cap(q, (0.0205, -0.0155, 0.0735), (0.0405, -0.0135, 0.0665), 0.0032 + 0.0022 * e), 0.007 if e > 0.4 else 0.012)      # the bag under the eye
        t = (0, -0.0315 * nl, 0.1035 + 0.004 * (nl - 1) * 10); d = smin(d, cap(h, (0, 0.012, 0.0785), t, 0.0062 * nw, 0.0088 * nw), 0.0125); d = smin(d, esf(h, t, 0.0096 * nw), 0.006); d = smin(d, elip(q, (0.0112 * nw, -0.0345 * nl, 0.0915), (0.0074 * nw, 0.0068, 0.0095)), 0.0065); d = smax(d, -elip(q, (0.0062 * nw, -0.0412 * nl, 0.0965), (0.0036, 0.0028, 0.0052)), 0.0032)
        b = -0.0655; d = smin(d, elip(h, (0, b, 0.0665), (0.031, 0.0205, 0.0165)), 0.018); gr = 0.98 if not s else 0.74; xq = xp.minimum(q[..., 0], 0.0255); zm = 0.0672 + 0.018 * xp.sqrt(1 - (xq / 0.036) ** 2); fu = q[..., 0] - xq; yl = b - 0.0010 + 0.0016 * xp.cos(xq * 230) * xp.exp(-(xq / 0.012) ** 2) - (0.001 * e - 0.0002) * (xq / 0.0255) ** 3      # mouth: two lips that follow the teeth, and the line between them
        lab = lambda yc, ra, zc: xp.sqrt((h[..., 1] - yc) ** 2 + (h[..., 2] - zc) ** 2 + fu * fu) - ra
        d = smin(d, lab(yl + 0.0040 * gr, 0.0041 * gr * (1 - (xq / 0.0262) ** 2) ** 0.7, zm - 0.0012), 0.0034); d = smin(d, lab(yl - 0.0048 * gr, 0.0052 * gr * (1 - (xq / 0.0262) ** 2) ** 0.8, zm - 0.0024), 0.0038)
        d = smax(d, -lab(yl, 0.0007 + 0 * xq, zm + 0.0014 - 0.0012 * (xq / 0.0255) ** 2), 0.0022); d = smax(d, -cap(h, (0, -0.0475, 0.0935), (0, b + 0.012, 0.0895), 0.0012), 0.0045)
        d = smax(d, -cap(q, (0.0165 * nw, -0.0375, 0.0885), (0.0305, -0.0645, 0.0705), -0.0045 + 0.0052 * e), 0.0085)      # the fold from the nose to the mouth
        if e > 0.4: d = d + (e - 0.35) * (0.0012 * xp.sin(y * 760 + 1.5 * xp.sin(h[..., 0] * 70)) * ss(0.032, 0.045, y) * ss(0.078, 0.06, y) + 0.0011 * xp.sin((q[..., 0] * 0.4 + y) * 900) * ss(0.045, 0.052, q[..., 0]) * ss(0.018, 0.008, xp.abs(y))) + (e - 0.35) * 0.0016 * fbm(h * v3(70, 110, 70), 3)
        or_ = smax(elip(q, (0.0745, -0.008, -0.008), (0.0085, 0.0305, 0.0185)), -elip(q, (0.0835, -0.004, -0.003), (0.0065, 0.019, 0.0105)), 0.006); return smin(d, or_, 0.007), ojo
    def cuello(p): r = 0.0505 if s else 0.0415; d = cap(p, (0, -0.06, -0.022), (0, -0.2, -0.034), r, r * 1.07); return smin(d, cap(sim(p), (0.045, -0.055, -0.012), (0.01, -0.19, 0.004), 0.007), 0.03) if s or e > 0.5 else d
    def pelo(h):
        q = sim(h); y, z, k = h[..., 1], h[..., 2], g['pelo']; fr = (0.052 if s else 0.046) + 0.02 * (e if s else 0) - 0.012 * (q[..., 0] / 0.06) ** 2; fi = xp.arctan2(h[..., 0], y + 0.03); me = fbm(h * v3(46, 26, 26), 2) * 0.003 + 0.0007 * xp.sin(fi * 170 + 5 * ruido(h * 24)) + 0.0004 * xp.sin(fi * 390 + z * 90 + 6 * ruido(h * 40)); c = elip(h, (0, 0.036, -0.018), (0.0825, 0.096, 0.101)) - me
        frente = (z - 0.012) * 0.75 + (fr - y) * 0.7 + 0.003 * fbm(h * v3(150, 60, 60), 2); c = c + 0.0095 * ss(-0.022, 0.001, frente)      # the line of the hair on the brow and before the ears, where it is thin
        if g.get('gorro') or k == 'panuelo': return smax(smax(c + (0.004 if k != 'panuelo' else 0.012), frente, 0.008), xp.maximum(-(y + 0.045 + 0.2 * (z + 0.02)), y - 0.048 if k != 'panuelo' else 0.02 - y), 0.004)
        if k == 'calvo': return xp.maximum(elip(h, (0, 0.012, -0.022), (0.083, 0.078, 0.092)) - me, xp.maximum(y - 0.035, z - 0.002))
        if k in ('raya', 'corto'): c = c - (0.006 * ss(-0.01, 0.03, h[..., 0]) - 0.005 * xp.exp(-((h[..., 0] + 0.03) / 0.006) ** 2) if k == 'raya' else 0); return smax(smax(c, frente, 0.008), -(y + 0.05 + 0.2 * (z + 0.02)), 0.01)
        if k == 'mantilla': c = smax(smin(c - 0.002, esf(q, (0.066, -0.004, 0.012), 0.017), 0.015), frente, 0.008); return c
        c = smax(c - 0.003 * ss(0.0, -0.03, frente) + 0.003 * xp.exp(-(h[..., 0] / 0.0035) ** 2), frente - 0.002, 0.004)
        if k == 'ondas': o = 0.006 * xp.sin(y * 150 + z * 60 + 0.6) ; c = smin(c - o * ss(0.05, 0.0, y), smax(elip(q, (0.062, -0.038, -0.016), (0.03, 0.055, 0.05)) - o, z - 0.04, 0.01), 0.02); return c
        return smin(smin(c, elip(q, (0.064, 0.004, -0.008), (0.021, 0.034, 0.032)) - me, 0.012), elip(h, (0, 0.045, -0.115), (0.045, 0.042, 0.034)) - me, 0.01)
    def bigotes(h):
        q = sim(h); d = None
        if g.get('bigote') == 'grande': d = smin(cap(q, (0.003, -0.0475, 0.0915), (0.024, -0.0565, 0.0785), 0.0072, 0.005), cap(q, (0.024, -0.0565, 0.0785), (0.0365, -0.0535, 0.0665), 0.005, 0.0012), 0.006) - 0.0007 * xp.sin(h[..., 0] * 1500 + h[..., 1] * 700 + 6 * ruido(h * 90)) - 0.0012 * ruido(h * v3(260, 120, 200))
        if g.get('bigote') == 'fino': d = cap(q, (0.002, -0.0505, 0.0895), (0.0195, -0.0545, 0.0805), 0.0034, 0.0018) - 0.0004 * xp.sin(h[..., 0] * 1700)
        if g.get('barba'): b = smin(elip(h, (0, -0.108, 0.05), (0.043, 0.047, 0.034)), elip(q, (0.05, -0.065, 0.012), (0.018, 0.05, 0.034)), 0.02) - 0.005 * fbm(h * v3(90, 24, 60), 3) - 0.0014 * xp.sin(h[..., 0] * 1100 + 5 * ruido(h * 40)); b = smax(b, -elip(h, (0, -0.063, 0.092), (0.021, 0.0095, 0.02)), 0.006); d = b if d is None else xp.minimum(d, b)
        return d
    def gorro(h):
        k = g.get('gorro')
        if k == 'cordobes': c = xp.maximum(elip(h, (0, 0.07, -0.02), (0.086, 0.095, 0.1)), xp.maximum(h[..., 1] - 0.137, 0.058 - h[..., 1])); r = xp.sqrt((h[..., 0] / 0.94) ** 2 + (h[..., 2] + 0.018) ** 2); ala = xp.maximum(xp.abs(h[..., 1] - 0.062 - 0.35 * xp.maximum(0, r - 0.12) ** 2 * 10) - 0.0026, r - 0.168); return smin(c, ala, 0.005)
        if k == 'boina': a = 0.18; x, y = h[..., 0], h[..., 1] - 0.083 - 0.12 * h[..., 0] + 0.1 * (h[..., 2] + 0.02); return smin(elip(xp.stack([x - 0.012, y, h[..., 2]], -1), (0, 0.008, -0.022), (0.118, 0.0265, 0.122)) - 0.0015 * fbm(h * 40, 2), xp.maximum(elip(h, (0, 0.045, -0.018), (0.0835, 0.093, 0.1)), xp.abs(y + 0.012) - 0.011), 0.012)
        if k == 'plato': y = h[..., 1] - 0.03 * (h[..., 2] + 0.02) / 0.1; banda = xp.maximum(elip(h, (0, 0.045, -0.018), (0.086, 0.2, 0.103)), xp.abs(y - 0.072) - 0.016); r = xp.sqrt((h[..., 0] / 0.94) ** 2 + (h[..., 2] + 0.012) ** 2); pl = xp.maximum(r - 0.112 - 0.01 * ss(0.0, 0.1, h[..., 2]), xp.abs(y - 0.112 - 0.012 * ss(0.12, 0.03, r)) - 0.009) - 0.004; vis = xp.maximum(xp.abs(y - 0.05 + 0.55 * (h[..., 2] - 0.085)) - 0.0018, xp.maximum((xp.sqrt((h[..., 0] / 0.08) ** 2 + ((h[..., 2] - 0.055) / 0.082) ** 2) - 1) * 0.07, 0.07 - h[..., 2])); return xp.minimum(smin(banda, pl, 0.012), vis)
        if g['pelo'] == 'mantilla': pe = xp.maximum(xp.abs(h[..., 2] + 0.052 + 0.15 * (h[..., 1] - 0.12)) - 0.003, xp.maximum(xp.sqrt((h[..., 0] / 0.068) ** 2 + ((h[..., 1] - 0.115) / 0.092) ** 2) * 0.07 - 0.07, 0.08 - h[..., 1])); q = sim(h); ve = xp.abs(smin(elip(h, (0, 0.075, -0.05), (0.1, 0.125, 0.09)), elip(q, (0.085, -0.12, -0.03), (0.055, 0.19, 0.07)), 0.05) - 0.006 * xp.sin(q[..., 0] * 130 + h[..., 2] * 90)) - 0.0012; ve = xp.maximum(ve, h[..., 2] - 0.022 - 0.25 * xp.maximum(0, q[..., 0] - 0.05)); return xp.minimum(pe, ve)
        if g['pelo'] == 'panuelo': q = sim(h); c = smin(elip(h, (0, 0.03, -0.022), (0.09, 0.103, 0.108)), elip(q, (0.05, -0.075, 0.0), (0.036, 0.06, 0.06)), 0.04) - 0.0032 * xp.sin(h[..., 1] * 90 + q[..., 0] * 160 + h[..., 2] * 60); c = smax(c, -elip(h, (0, -0.012, 0.07), (0.0665, 0.083, 0.075)), 0.012); return smin(c, elip(h, (0, -0.122, 0.052), (0.021, 0.015, 0.016)), 0.014)
        return None
    def ropa(p):
        k = g['traje']; q = sim(p); hom = 0.158 if s else 0.135; ca = 0.02 if s else 0.032; d = smin(elip(p, (0, -0.36, -0.03), (hom * 1.12, 0.17, 0.105)), cap(q, (0.05, -0.2, -0.04), (hom, -0.236 - ca * 0.4, -0.04), 0.045 if s else 0.036, 0.05), 0.05); pl = 0.0028 * fbm(p * v3(26, 12, 26), 3); d = d - pl; ex = None
        cu = xp.maximum(xp.abs(cap(p, (0, -0.13, -0.026), (0, -0.2, -0.034), (0.0555 if s else 0.046), (0.06 if s else 0.05))) - 0.0022, xp.maximum(p[..., 1] + 0.148 - 0.12 * xp.maximum(0, -p[..., 2]), -p[..., 1] - 0.215))
        if k in ('chaqueta', 'corto', 'blusa_h'): ap = xp.arctan2(q[..., 0], p[..., 2] + 0.03); vu = xp.maximum(xp.abs(cap(p, (0, -0.15, -0.028), (0, -0.215, -0.034), 0.0585, 0.075)) - 0.0018, xp.maximum(p[..., 1] + 0.15, -p[..., 1] - 0.182 - 0.022 * xp.exp(-((ap - 0.42) / 0.3) ** 2))); vu = xp.maximum(vu, (0.24 - ap - 1.5 * (p[..., 1] + 0.15)) * 0.05); cu = xp.minimum(cu, vu)
        if k in ('chaqueta', 'corto', 'guerrera'):
            v = q[..., 0] - 0.062 * ss(-0.36, -0.18, p[..., 1]) - 0.004; ch = smax(d - 0.009, -xp.maximum(v, -(p[..., 2] - 0.0)), 0.006) if k != 'guerrera' else d - 0.008; so = xp.maximum(d - 0.0145, xp.maximum(xp.abs(v - 0.017 - 0.012 * ss(-0.36, -0.25, p[..., 1])) - 0.021, -(p[..., 2] - 0.0))) if k != 'guerrera' else 9; ex = xp.minimum(ch, so); cor = None
            if k == 'chaqueta': cor = smin(elip(p, (0, -0.203, 0.034), (0.0125, 0.0115, 0.011)), cap(p, (0, -0.215, 0.046), (0, -0.36, 0.088), 0.012, 0.024), 0.006)
            if k == 'guerrera': cu = cu - 0.004
            return (d if k != 'guerrera' else 9 + 0 * d), cu, ex, cor
        if k == 'manton': ex = smax(d - 0.012 - 0.006 * xp.sin(q[..., 0] * 70 + p[..., 1] * 40), -(xp.maximum(q[..., 0] - 0.052 * ss(-0.34, -0.17, p[..., 1]), -p[..., 2])), 0.008)
        if k in ('collar',): cu = 9 + 0 * d; d = smax(d, -elip(p, (0, -0.165, 0.045), (0.066, 0.05, 0.07)), 0.006); per = None; a = xp.arctan2(p[..., 0], p[..., 2] + 0.034); r = 0.0555 + 0.016 * ss(0.5, 1.0, xp.cos(a)); yy = -0.178 - 0.034 * ss(-0.2, 1.0, xp.cos(a)); t = xp.mod(a / 0.125, 1) - 0.5; ex = xp.sqrt((t * 0.125 * r) ** 2 + (xp.sqrt(p[..., 0] ** 2 + (p[..., 2] + 0.034) ** 2) - r) ** 2 + (p[..., 1] - yy) ** 2) - 0.0036
        bro = elip(p, (0, -0.197, 0.028 if k != 'collar' else 0.4), (0.0105, 0.0085, 0.006)) if not s and k != 'collar' else None
        return d, cu, ex, bro
    return gira, cara, cuello, pelo, bigotes, gorro, ropa


def escena(g, n):
    gira, cara, cuello, pelo, bigotes, gorro, ropa = cabeza(g, n)
    def todo(p):
        h = gira(p); f, o = cara(h); L = [smin(f, cuello(p), 0.018), o, pelo(h), bigotes(h), gorro(h), *ropa(p)]; big = 9 + 0 * f; L = [big if a is None else a + 0 * f for a in L]; return xp.stack(L, -1), h
    return todo


def retrata(g, n):
    """One portrait in grey 0..1, and how far each point is."""
    f = escena(g, n); y, x = xp.meshgrid(xp.arange(H_, dtype=xp.float32), xp.arange(W, dtype=xp.float32), indexing='ij'); an = 0.36 if g.get('gorro') != 'cordobes' and g['pelo'] != 'mantilla' else 0.42; cy = -0.066 if an < 0.4 else -0.04; o = v3(0, -0.02, 1.6); d = nz(xp.stack([(x + 0.5 - W / 2) / W * an, -(y + 0.5 - H_ / 2) / W * an + cy + 0.02, xp.full_like(x, -1.6)], -1)); t = xp.full(x.shape, 1.36, xp.float32)
    t, dd = t.ravel(), d.reshape(-1, 3); vi = xp.arange(t.size)
    for i in range(110):
        D = f(o + dd[vi] * t[vi][..., None])[0].min(-1); t[vi] += D * 0.62
        if i % 5 == 4: vi = vi[(D > 0.00025) & (t[vi] < 2.0)]
        if not vi.size: break
    t = t.reshape(x.shape)
    hit = t < 1.95; p = o + d * t[..., None]; T, h = f(p); m = T.argmin(-1); e = 0.0009; N = nz(xp.stack([f(p + v3(*(e if i == j else 0 for j in range(3))))[0].min(-1) - f(p - v3(*(e if i == j else 0 for j in range(3))))[0].min(-1) for i in range(3)], -1))
    luz = nz(v3(0.75 * g['luz'], 0.62, 0.95)); sb = xp.ones(x.shape, xp.float32); r = xp.full(x.shape, 0.004, xp.float32)
    for _ in range(34): D = f(p + N * 0.0016 + luz * r[..., None])[0].min(-1); sb = xp.minimum(sb, 6.5 * D / r + 0.12); r = r + xp.clip(D, 0.0022, 0.02)
    sb = ss(0, 1, xp.clip(sb, 0, 1)); ao = 1.0
    for i in range(1, 6): q = 0.0075 * i; ao = ao - (q - f(p + N * q)[0].min(-1)) * 9.5 / 1.7 ** i * 1.6
    ao = xp.clip(ao, 0.12, 1); dif = xp.clip(dot(N, luz), 0, 1); env = xp.clip(0.5 + 0.5 * dot(N, nz(v3(-0.9 * g['luz'], 0.25, 0.7))), 0, 1); con = xp.clip(0.5 + 0.5 * N[..., 1], 0, 1); v = -d; hh = nz(v + luz); esp = xp.clip(dot(N, hh), 0, 1); bor = (1 - xp.clip(dot(N, v), 0, 1)) ** 3
    q = sim(h); X, Y, Z = h[..., 0], h[..., 1], h[..., 2]; e_ = g['edad']; mu = fbm(h * 190, 2); mb = fbm(h * 32 + n, 3); A = xp.full(x.shape, g['tono'] * 0.72, xp.float32) * (1 + 0.05 * mu + 0.08 * mb)      # skin; then its lips, brows, beard to be, the dark of the eyes
    lab = xp.exp(-((q[..., 0] / 0.0225) ** 4 + ((Y + 0.0658) / 0.0082) ** 4)) * (Z > 0.055); A = A * (1 - (0.42 if not g['s'] else 0.2) * lab); arco = 0.0232 + 0.0042 * xp.sin(xp.clip((q[..., 0] - 0.01) / 0.036, 0, 1) * PI * 0.85) - 0.0035 * (1 if g['s'] else 0); gc = (0.0036 if g['s'] else 0.0023) * ss(0.056, 0.03, q[..., 0]); ce = xp.exp(-((Y - arco) / gc) ** 2) * ss(0.0065, 0.013, q[..., 0]) * ss(0.054, 0.046, q[..., 0]) * (Z > 0.03) * xp.clip(0.75 + 0.6 * ruido(h * v3(900, 260, 500)), 0, 1); A = A * (1 - 0.82 * (1 - 0.55 * g['cano']) * ce)
    A = A * (1 - 0.16 * xp.exp(-(((q[..., 0] - 0.031) / 0.017) ** 2 + ((Y + 0.002) / 0.013) ** 2)) * (Z > 0.04)); pest = xp.exp(-((Y - 0.0042 * g['ojos'] - 0.0004) / 0.0011) ** 2) * xp.exp(-((q[..., 0] - 0.0308) / 0.0118) ** 6) * (Z > 0.055); A = A * (1 - 0.75 * pest); A = A * (1 + 0.1 * xp.exp(-(((q[..., 0] - 0.042) / 0.018) ** 2 + ((Y + 0.022) / 0.016) ** 2)))
    we = ss(0.0062, 0.0002, T[..., 2]) * (0.35 + 0.65 * ss(-0.35, 0.45, ruido(h * v3(620, 90, 300)))); A = A + (0.06 + 0.4 * g['cano'] ** 1.3 - A) * we * (T[..., 2] < 0.0062)
    if g['s'] and not g.get('barba'): A = A * (1 - 0.2 * ss(-0.035, -0.06, Y) * ss(-0.02, 0.02, Z) * (0.7 + 0.3 * mu))
    ix = X - xp.sign(X) * 0.0308 - 0.0022 * math.sin(-g['giro']) * 1.6; rr = xp.sqrt(ix ** 2 + (Y + 0.0004) ** 2); I = 0.8 - 0.7 * ss(0.0062, 0.0056, rr) * (1 - 0.35 * ss(0.0025, 0.0052, rr)); I = xp.where(rr < 0.0023, 0.02, I); I = I * (0.72 + 0.28 * ss(0.0045, 0.0005, Y)); bri = xp.exp(-(((ix - 0.0019 * g['luz']) / 0.0011) ** 2 + ((Y - 0.0019) / 0.0011) ** 2))
    heb = 0.5 + 0.5 * xp.sin(X * 1500 + Z * 700 + 14 * ruido(h * 26)); P = (0.055 + 0.5 * g['cano'] ** 1.3) * (0.75 + 0.5 * heb); k = g['traje']; oscuro = {'luto': 0.035, 'chaqueta': 0.09, 'corto': 0.05, 'guerrera': 0.2, 'blusa': 0.5, 'blusa_h': 0.42, 'collar': 0.16, 'manton': 0.07}[k]; tej = 1 + 0.1 * xp.sin(p[..., 0] * 1900) * xp.sin(p[..., 1] * 1900) + 0.12 * fbm(p * 60, 2)
    enc = 0.5 + 0.5 * xp.sin(p[..., 0] * 420) * xp.sin(p[..., 1] * 420); bas = (0.8 if k in ('chaqueta', 'corto') else oscuro) * tej; cuel = {'luto': 0.05, 'guerrera': 0.22, 'blusa': 0.7, 'manton': 0.3}.get(k, 0.86) * tej; fl = ss(0.16, 0.3, fbm(p * v3(85, 85, 50) + 3, 2)); fuera = (0.62 if k == 'collar' else oscuro * tej if k != 'manton' else 0.05 + 0.42 * fl); gor = 0.05 if g.get('gorro') in ('cordobes', 'boina') else 0.2 if g.get('gorro') else 0.055 + (0.1 * enc if g['pelo'] == 'mantilla' else 0.0)
    if g.get('gorro') == 'plato': gor = xp.where(Y < 0.088, 0.08, 0.2); gor = xp.where((Z > 0.086) & (Y < 0.06), 0.03, gor); gor = xp.where((xp.sqrt(X ** 2 + (Y - 0.074) ** 2) < 0.009) & (Z > 0), 0.6, gor)
    mat = [A, I, P, P * 1.15, gor * (1 + 0.15 * mb), bas, cuel, fuera, 0.12 if k == 'chaqueta' else 0.55]; alb = xp.zeros(x.shape, xp.float32)
    for i, a in enumerate(mat): alb = xp.where(m == i, a, alb)
    S = xp.where(m == 0, 0.2 * esp ** 22 + 0.05 * esp ** 6, xp.where(m == 1, 0.9 * bri + 0.25 * esp ** 90, xp.where((m == 2) | (m == 3), 0.16 * esp ** 14 * (0.3 + heb), xp.where((m == 7) & (k == 'collar'), 0.8 * esp ** 50, xp.where(m == 8, 0.25 * esp ** 30, 0.03 * esp ** 8)))))
    if g.get('gorro') == 'plato': S = xp.where((m == 4) & (Y < 0.06) & (Z > 0.086), 0.5 * esp ** 24, S)
    wr = xp.where(m == 0, xp.clip((dot(N, luz) + 0.25) / 1.25, 0, 1), dif); L = alb * (1.55 * wr * (0.14 + 0.86 * sb) + (0.48 * env + 0.14 * con) * (0.3 + 0.7 * ao)) + S * (0.25 + 0.75 * sb) * ao + 0.035 * bor * ao
    fx, fy = (x / W - 0.5 - 0.12 * -g['luz']) , (y / H_ - 0.42); F = 0.2 * xp.exp(-(fx ** 2 * 4.5 + fy ** 2 * 3.2)) + 0.07 + 0.02 * fbm(xp.stack([x / 90, y / 90, 0 * x + n], -1), 4); return host(xp.where(hit, L, F)), host(xp.where(hit, t, 1.75))


def copia(L, t, g, n):
    """The print: soft away from the eyes, its greys pressed together, sepia, grain, dust, foxing, silver gone at the edges."""
    r = np.random.default_rng(90 + n); fo = np.clip((np.abs(t - 1.515) - 0.02) / 0.13, 0, 1); a = [ndi.gaussian_filter(L, s) for s in (0.9 * K, 2.2 * K, 4.5 * K)]; L = np.where(fo < 0.5, a[0] + (a[1] - a[0]) * fo * 2, a[1] + (a[2] - a[1]) * (fo * 2 - 1)); L = L + 0.16 * ndi.gaussian_filter(np.maximum(L - 0.5, 0), 9 * K); L = np.clip(L, 0, None) * 1.32; L = L / (1 + 0.42 * L); L = np.clip(L, 0, 1) ** (1 / 1.8); L = np.clip(L + 0.1 * np.sin((L - 0.46) * PI * 1.6) * (L > 0.02), 0, 1)
    y, x = np.mgrid[0:H_, 0:W]; u, v = (x / W - 0.5) * 2, (y / H_ - 0.5) * 2; rd = np.hypot(u, v); esc = lambda s, k: ndi.gaussian_filter(r.normal(size=(H_, W)), s) * s * k; L = L + 0.022 * esc(0.8, 1.6) + 0.02 * esc(26, 2.4); oval = n % 3 == 0
    pap = 0.86; L = 0.13 + 0.76 * L; L = L * (1 - 0.18 * np.clip(rd - 0.75, 0, 1) ** 1.3)
    if oval: k = np.clip((np.hypot(u / 0.82, (v + 0.02) / 0.86) - 0.9) / 0.18, 0, 1); L = L + (pap - L) * (k * k * (3 - 2 * k))
    man = ndi.gaussian_filter(r.normal(size=(H_, W)), 30) * 75; bo = np.clip(np.maximum(np.abs(u), np.abs(v)) - 0.86, 0, 0.14) / 0.14; L = L + (0.74 - L) * np.clip(bo * (0.32 + 0.5 * man), 0, 0.7)
    C0, C1, C2 = np.array([38, 24, 17.0]), np.array([150, 112, 76.0]), np.array([240, 222, 188.0]); q = np.clip(L, 0, 1)[..., None]; C = np.where(q < 0.5, C0 + (C1 - C0) * q * 2, C1 + (C2 - C1) * (q * 2 - 1)); im = C
    for _ in range(26): cx, cy, s = r.uniform(0, W), r.uniform(0, H_), r.uniform(1.0, 4.5) * K * (2.2 if r.random() < 0.12 else 1); k = np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s)) * r.uniform(0.15, 0.5); im = im + (np.array([134, 88, 48.0]) - im) * k[..., None]
    for _ in range(2): cx, cy, a_, l = r.uniform(0, W), r.uniform(0, H_), r.uniform(-0.5, 0.5) + PI / 2 * (r.random() < 0.6), r.uniform(12, 60) * K; du, dv = (x - cx) * math.cos(a_) + (y - cy) * math.sin(a_), -(x - cx) * math.sin(a_) + (y - cy) * math.cos(a_) + 0.0009 * (x - cx) ** 2; k = np.exp(-(dv / 0.75) ** 2) * np.clip((l - np.abs(du)) / 14, 0, 1) * 0.3; im = im + (np.array([232, 214, 180.0]) - im) * k[..., None]
    if n in (1, 4, 8): e = (x - 0.0) + (H_ - y) * (0.9 + 0.2 * r.random()) if n != 4 else (W - x) + y * 1.05; k = np.exp(-((e / K - 74) / 1.3) ** 2) * 0.55; im = im + (np.array([236, 220, 190.0]) - im) * k[..., None]; k = np.exp(-((e / K - 71) / 1.6) ** 2) * 0.35; im = im * (1 - 0.5 * k[..., None])      # a corner that was once folded
    m = 20 * K; mk = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H_ - 1 - y)) < m      # the white margin of the print
    return np.where(mk[..., None], np.array([226, 210, 176.0]) * (0.96 + 0.05 * man[..., None] * 0.6 + 0.012 * r.normal(size=(H_, W, 1))), im).clip(0, 255).astype(np.uint8)


if __name__ == '__main__':
    out = sys.argv[1] + '/retratos'; os.makedirs(out, exist_ok=True); que = [int(a) for a in sys.argv[2].split(',')] if len(sys.argv) > 2 and sys.argv[2][0].isdigit() else range(10); I = []
    for n in que: L, t = retrata(GENTE[n], n); im = Image.fromarray(copia(L, t, GENTE[n], n)); im.save(f'{out}/{n}.png'); I.append(im); print('RETRATO', n, flush=True)
    if '--hoja' in sys.argv: c = min(5, len(I)); S = Image.new('RGB', (c * 384, (len(I) + c - 1) // c * 480)); [S.paste(im.resize((384, 480), Image.LANCZOS), (i % c * 384, i // c * 480)) for i, im in enumerate(I)]; S.save(sys.argv[sys.argv.index('--hoja') + 1], quality=92)
