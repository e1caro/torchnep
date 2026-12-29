# Bones, sculpted as distance fields with tools/estatuas/escultura.py: a whole skeleton that can be posed, and loose skulls.
# Used by the two paintings of the Caridad and by the plaster skull of the scales. x: its own left, y up, z the way it looks. Metres.
import sys, os, math
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'estatuas')]
import numpy as np
from escultura import *

Vol.solid = lambda s: 0                                                   # bones have no closed hollows worth the search


def skull(h=.0016, gape=.10, worn=0):
    """A skull about the point between the eye sockets. gape: how far the jaw hangs open (radians). worn: seed of missing teeth. Returns points, faces."""
    v = Vol((-.10, -.155, -.165), (.10, .13, .075), h)
    v.ell(V(0, .036, -.070), V(.070, .072, .088), None, .02)                               # the vault
    v.ell(V(0, .046, -.028), V(.060, .050, .056), None, .025)                              # the forehead
    v.ell(V(0, .000, -.095), V(.058, .052, .060), None, .025)                              # nape
    for s in (-1, 1):
        v.ell(V(s * .036, .060, .000), V(.024, .018, .018), None, .02)
        v.ell(V(s * .060, .006, -.070), V(.012, .046, .050), None, .02)                    # temples
        v.chain([(V(s * .009, .018, .021), .0075), (V(s * .026, .023, .017), .0085), (V(s * .046, .014, .004), .0075)], .010)   # brow
        v.chain([(V(s * .048, .012, .000), .0065), (V(s * .053, -.010, .000), .0065), (V(s * .044, -.029, .012), .0085)], .009)  # cheekbone
        v.chain([(V(s * .044, -.028, .010), .0085), (V(s * .028, -.034, .020), .009)], .012)
        v.chain([(V(s * .050, -.026, .004), .0062), (V(s * .064, -.024, -.024), .0048), (V(s * .064, -.018, -.052), .0052)], .006)    # arch to the ear
        v.chain([(V(s * .056, -.030, -.066), .012), (V(s * .052, -.052, -.066), .007)], .012)    # behind the ear
        v.ell(V(s * .018, -.048, .012), V(.018, .022, .020), None, .012)                    # upper jaw
    v.ell(V(0, -.058, .010), V(.022, .012, .022), None, .010)
    v.chain([(V(0, .012, .020), .0062), (V(0, -.004, .029), .0050), (V(0, -.014, .034), .0032)], .006)   # bridge of the nose
    for s in (-1, 1):
        R = rot((0, 0, 1), s * -14)
        v.ell(V(s * .0315, -.003, .012), V(.0205, .0182, .027), R, .005, 'cut')              # sockets
        v.ell(V(s * .028, -.003, -.010), V(.013, .011, .022), R, .006, 'cut')
        v.chain([(V(s * .0050, -.021, .038), .0056), (V(s * .0082, -.038, .036), .0076)], .003, 'cut')    # the pear of the nose
        v.ell(V(s * .058, .004, -.022), V(.010, .024, .020), None, .012, 'cut')              # hollow of the temple
    v.chain([(V(0, -.028, .030), .0055), (V(0, -.038, .026), .0065)], .004, 'cut')
    v.chain([(V(0, -.024, .036), .0012), (V(0, -.043, .031), .0022)], .002)
    v.ell(V(0, -.082, -.035), V(.026, .026, .045), None, .012, 'cut')                        # under the palate
    rng = np.random.default_rng(worn)
    arc = lambda t, r=1.: V(math.sin(t) * .0265 * r, 0, -.010 + math.cos(t) * .0405 * r)     # the row of the teeth
    A = np.radians([4, 13, 22.5, 33, 45, 58, 72])
    for s in (-1, 1):
        for i, a in enumerate(A):
            if worn and rng.random() < .22:
                continue
            c, w = arc(s * a), (.0044, .0037, .0040, .0038, .0040, .0050, .0052)[i]
            v.chain([(c + V(0, -.060, 0), w * .8), (c + V(0, -.068, .0012), w * .95), (c + V(0, -.0725, .0012), w * .7)], .0016)
    # the jaw turns about the ears
    R, o = rot((1, 0, 0), math.degrees(gape)), V(0, -.028, -.058)
    J = lambda p: o + R @ (V(*p) - o)
    for s in (-1, 1):
        v.chain([(J((s * .056, -.028, -.056)), .0062), (J((s * .057, -.062, -.050)), .0085), (J((s * .049, -.092, -.034)), .0088), (J((s * .030, -.106, .006)), .0088), (J((s * .012, -.110, .024)), .0098), (J((0, -.109, .027)), .0105)], .008)
        v.chain([(J((s * .052, -.036, -.032)), .0042), (J((s * .053, -.066, -.036)), .0080)], .008)
        v.chain([(J((s * .040, -.092, -.016)), .0070), (J((s * .022, -.093, .016)), .0080), (J((0, -.094, .024)), .0080)], .008)
        v.ell(J((s * .012, -.116, .026)), V(.010, .008, .008), None, .008)
        for i, a in enumerate(A):
            if worn and rng.random() < .22:
                continue
            c, w = arc(s * a, .93), (.0032, .0034, .0036, .0036, .0040, .0050, .0052)[i]
            p = lambda y: J((c[0], y, c[2]))
            v.chain([(p(-.088), w * .8), (p(-.080), w * .95), (p(-.0755), w * .7)], .0016)
    p, f = v.out()
    n = fbm(p, 60, 3, 3) * .0006 + np.minimum(noise(p, 22, 8), 0) * .0008
    c = p - p.mean(0)
    return p + c / np.linalg.norm(c, axis=1, keepdims=True) * n[:, None], f


def long(v, a, b, r, ends, k=.012, bow=None):
    """A long bone from a to b. ends: (radius, half width) of the knuckles at each end; bow: how it bends in the middle."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    bow = V(0, 0, 0) if bow is None else bow
    q = lambda t: lerp(a, b, t) + bow * math.sin(math.pi * t)
    v.chain([(q(t), r * w) for t, w in ((.0, 1.45), (.12, 1.15), (.3, .95), (.5, .9), (.7, .97), (.88, 1.2), (1., 1.5))], k)
    return q


def fingers(v, wri, to, palm, side, curl, L=1., split=0., thumb=None):
    """A bony hand. curl: degrees for index..little; thumb: a direction, or None."""
    to = unit(to)
    palm = unit(np.asarray(palm, float) - to * (np.asarray(palm, float) @ to))
    out = np.cross(to, palm) * side                                                          # towards the thumb
    for i in range(8):
        v.ball(wri + to * (.010 + .013 * (i // 4)) * L + out * (.021 - .013 * (i % 4)) * L + palm * .002 * (i % 2), .0082 * L, .003)
    for i, c in enumerate(curl):
        m0, w = wri + to * .034 * L + out * (.020 - .0135 * i) * L, (.0052, .0052, .0049, .0045)[i] * L
        d = unit(to + out * (.26 - .17 * i + split * (1.5 - i)))
        m1 = m0 + d * (.066, .066, .061, .055)[i] * L
        v.chain([(m0, w * 1.25), (lerp(m0, m1, .5), w * .75), (m1, w * 1.35)], .003)
        p, a = m1, 0
        for j, l in enumerate(((.042, .026, .020), (.046, .030, .021), (.043, .028, .020), (.034, .022, .018))[i]):
            a += math.radians(c * (.8, 1., .8)[j])
            q = p + (d * math.cos(a) + palm * math.sin(a)) * l * L
            v.chain([(p, w * 1.28), (lerp(p, q, .5), w * .68), (q, w * (1.15 if j < 2 else .6))], .002)
            p = q
    t = unit(out * .75 + to * .55 + palm * .45) if thumb is None else unit(thumb)
    p = wri + to * .014 * L + out * .026 * L + palm * .006
    for l, w in ((.044, .0062), (.032, .0054), (.024, .0046)):
        q = p + t * l * L
        v.chain([(p, w * 1.25 * L), (lerp(p, q, .5), w * .75 * L), (q, w * 1.1 * L)], .003)
        p, t = q, unit(t + to * .18)
    return wri + to * .1 * L


def toes(v, ank, to, down, side, L=1.):
    """A bony foot: `to` along the sole, `down` towards the floor."""
    to, down = unit(to), np.asarray(down, float)
    down = unit(down - to * (down @ to))
    inn = np.cross(down, to) * -side
    v.chain([(ank + V(0, 0, 0), .017 * L), (ank + down * .018 * L + to * .006, .019 * L)], .010)
    v.chain([(ank + down * .030 * L - to * .012 * L, .018 * L), (ank + down * .046 * L - to * .048 * L, .021 * L), (ank + down * .058 * L - to * .056 * L, .014 * L)], .012)
    v.chain([(ank + down * .024 * L + to * .030 * L, .017 * L), (ank + down * .034 * L + to * .062 * L, .015 * L)], .012)
    for i in range(5):
        a, w = inn * (.022 - .0125 * i) * L, (.0078, .0056, .0054, .0052, .0054)[i] * L
        m0 = ank + down * (.036 + .003 * i) * L + to * (.070 - .006 * i) * L + a
        m1 = ank + down * .060 * L + to * (.134 - .009 * i) * L + a * 1.55
        v.chain([(m0, w * 1.3), (lerp(m0, m1, .5), w * .75), (m1, w * 1.35)], .004)
        p = m1
        for l in ((.030, .022) if i == 0 else (.026, .014, .011)):
            q = p + unit(to + down * .10 + a * 2) * l * L
            v.chain([(p, w * 1.25), (lerp(p, q, .5), w * .7), (q, w * .95)], .002)
            p = q


def trunk(C, P, h=.0024, neck=None, ragged=0):
    """Rib cage, spine, shoulder blades and hips. C: Frame at the middle of the breastbone, P: Frame at the middle of the hips, neck: where the skull sits."""
    lo, hi = np.minimum(C.o, P.o) - .30, np.maximum(C.o, P.o) + .30
    if neck is not None:
        lo, hi = np.minimum(lo, neck - .06), np.maximum(hi, neck + .06)
    v = Vol(lo, hi, h)
    # spine: a curve from the hips through the back of the chest to the skull
    top = C(0, .20, -.055) if neck is None else neck
    K = [P(0, -.055, -.060), P(0, .02, -.066), P(0, .10, -.045), C(0, -.19, -.055), C(0, -.06, -.100), C(0, .06, -.106), C(0, .155, -.070), top]
    K = np.array(K)
    T = np.linspace(0, len(K) - 1, 260)

    def cat(t):
        i = min(int(t), len(K) - 2)
        u, a, b, c, d = t - i, K[max(i - 1, 0)], K[i], K[i + 1], K[min(i + 2, len(K) - 1)]
        return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
    S = np.array([cat(t) for t in T])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]
    at = lambda s: np.array([np.interp(s, L, S[:, i]) for i in range(3)])
    n = 24
    J, D = [], []
    for i in range(n):
        s = L[-1] * (.10 + .90 * (i + .5) / n)
        d = unit(at(min(s + .01, L[-1])) - at(s - .01))
        r = lerp(.0255, .0135, i / n)
        side = unit(np.cross(d, C.R[:, 2]))
        side = side if side @ C.R[:, 0] > 0 else -side
        back = unit(np.cross(side, d))
        back = back if back @ C.R[:, 2] < 0 else -back
        g = L[-1] * .90 / n
        c = at(s)
        J.append(c); D.append((side, back, d))
        v.chain([(c - d * g * .27, r * .92), (c, r * .78), (c + d * g * .27, r * .92)], .004)
        v.chain([(c + back * r, r * .45), (c + back * (r + .020) - d * .008, r * .36), (c + back * (r + (.034 if i < 17 else .020)) - d * .018, r * .28)], .006)
        for q in (-1, 1):
            v.chain([(c + back * r * .8, r * .42), (c + q * side * (r + .016) + back * r * .9, r * .34)], .005)
    # ribs
    tip = {}
    for i in range(12):
        c, (side, back, d) = J[18 - i], D[18 - i]
        t = i / 11
        w = .062 + .080 * math.sin(math.pi * min(1, .12 + t * .75)) ** .8                    # how far it goes to the side
        deep = .060 + .055 * math.sin(math.pi * min(1, .15 + t * .62))
        drop = .030 + .070 * t
        end = 1. if i < 7 else (.86, .80, .74, .52, .40)[i - 7]
        for q in (-1, 1):
            pts = []
            for u in np.linspace(0, end, 15):
                a = math.radians(-60 + 232 * u)                                               # from the spine round to the breastbone
                x = q * (w * (math.sin(a + .55) if 0 else math.sin(math.radians(8 + 168 * u)) ** .82))
                z = lerp(-.100, .108 - .012 * t, .5 - .5 * math.cos(math.pi * min(1, u * 1.02)))
                y0 = C.R.T @ (c - C.o)
                y = y0[1] - drop * math.sin(math.pi * .5 * min(1, u * 1.35)) + (.060 * t + .012) * max(0, u - .62) / .38
                z = z - .006 if u > .05 else y0[2] - .012
                pts.append((C(x if u > 0 else q * .012, y, z), .0054 if u < .8 else .0050))
            v.chain(pts, .003)
            off = V(0, .0052, 0)
            v.chain([(p + C.R @ off, r * .72) for p, r in pts[1:-1]], .004)                    # a rib is flat
            if i < 10:                                                                        # its cartilage goes up to the breastbone
                e = pts[-1][0]
                g = C(q * .012, .100 - .024 * min(i, 6), .098) if i < 7 else tip[q]
                v.chain([(e, .0048), (lerp(e, g, .5) + C.R @ V(0, -.008, .006), .0042), (g, .0044)], .004)
                tip[q] = lerp(e, g, .45) + C.R @ V(0, -.008, .006)
    # breastbone
    for y0, y1, wd in ((.118, .070, .024), (.060, -.040, .016), (-.050, -.078, .008)):
        for q in (-1, 0, 1):
            v.chain([(C(q * wd * .55, y0, .100 + (.075 - y0) * .10), .0072), (C(q * wd * .5, y1, .100 + (.075 - y1) * .10), .0072)], .006)
    for q in (-1, 1):
        sh = C(q * .175, .128, -.020)
        v.chain([(C(q * .020, .120, .088), .0088), (C(q * .070, .128, .080), .0065), (C(q * .125, .140, .030), .0062), (C(q * .168, .142, -.010), .0078)], .005)    # collarbone
        # shoulder blade: a thin plate with its ridge
        a, b, c = C(q * .160, .118, -.045), C(q * .070, .125, -.105), C(q * .085, -.045, -.122)
        for u in np.linspace(0, 1, 19):
            v.chain([(lerp(a, b, u), .0042), (lerp(lerp(a, b, u), c, .55), .0034), (lerp(lerp(a, c, .85), lerp(b, c, .9), u), .0040)], .010)
        v.chain([(a, .006), (c, .0055), (b, .0050)], .004)
        v.chain([(C(q * .078, .085, -.118), .0045), (C(q * .125, .118, -.092), .0062), (C(q * .172, .148, -.040), .0085), (C(q * .182, .146, -.018), .0072)], .005)
        v.ball(C(q * .160, .112, -.030), .015, .010)
    # hips
    for q in (-1, 1):
        crest = [P(q * .052, .062, -.080), P(q * .092, .100, -.055), P(q * .134, .100, -.005), P(q * .140, .066, .044), P(q * .124, .036, .058)]
        root = P(q * .072, -.012, -.014)
        for a, b in zip(crest, crest[1:]):
            for u in np.linspace(0, 1, 6)[:-1]:
                e = lerp(a, b, u)
                v.chain([(e, .0068), (lerp(e, root, .5) + P.R @ V(q * .008, -.004, 0), .0046), (root, .011)], .010)
        v.ball(P(q * .088, -.040, .004), .032, .012)
        v.chain([(P(q * .088, -.040, .012), .018), (P(q * .050, -.040, .056), .010), (P(q * .012, -.055, .066), .011)], .008)
        v.chain([(P(q * .080, -.056, -.010), .017), (P(q * .064, -.104, -.018), .014), (P(q * .036, -.096, .024), .0085), (P(q * .012, -.066, .062), .010)], .008)
        v.ell(P(q * .106, -.044, .008), V(.022, .023, .023), None, .004, 'cut')
    for i in range(5):
        v.ell(P(0, .040 - .026 * i, -.076 - .010 * math.sin(i * .8)), V(.044 - .007 * i, .018, .016), P.R @ rot((1, 0, 0), 12 * i - 10), .008)
    v.chain([(P(0, -.075, -.080), .010), (P(0, -.112, -.062), .006)], .006)
    p, f = v.out()
    return p + (fbm(p, 70, 2, 1) * .0006)[:, None] * unit(V(.3, 1, .5)), f


def limb(kind, a, m, b, side, front, h=.0022, g=1., **k):
    """kind 'leg' (hip, knee, ankle) or 'arm' (shoulder, elbow, wrist). k: the hand or the foot."""
    a, m, b = (np.asarray(x, float) for x in (a, m, b))
    r = k.pop('room', .26)
    v = Vol(np.minimum(np.minimum(a, m), b) - r, np.maximum(np.maximum(a, m), b) + r, h)
    d, e = unit(m - a), unit(b - m)
    f = np.asarray(front, float)
    f = unit(f - d * (f @ d))
    s = np.cross(d, f) * side
    if kind == 'leg':
        v.ball(a, .0235 * g, .004)
        v.chain([(a, .015 * g), (a + s * .038 * g + d * .022, .014 * g), (a + s * .052 * g + d * .018, .019 * g)], .010)
        long(v, a + s * .046 * g + d * .05, m - d * .022, .0145 * g, 0, .012, f * .012)
        for q in (-1, 1):
            v.ell(m - d * .010 + s * q * .021 * g - f * .006, V(.018, .022, .026) * g, np.stack([s, d, f], 1), .012)
        v.ell(m + f * .036 * g + d * .004, V(.017, .020, .009) * g, np.stack([s, d, f], 1), .002)
        for q in (-1, 1):
            v.ell(m + e * .024 + s * q * .018 * g, V(.021, .012, .020) * g, np.stack([s, e, unit(np.cross(s, e))], 1), .010)
        F = unit(f - e * (f @ e))
        long(v, m + e * .030, b - e * .006, .0118 * g, 0, .010, F * .006)
        long(v, m + e * .040 + s * .034 * g - F * .012, b + e * .012 + s * .024 * g, .0058 * g, 0, .006)
        if 'to' in k:
            toes(v, b + e * .012, k['to'], k.get('down', e), side, g)
    else:
        v.ball(a, .0215 * g, .004)
        v.ball(a + s * .010 * g + f * .008, .017 * g, .008)
        long(v, a + d * .018, m - d * .012, .0098 * g, 0, .010)
        for q in (-1, 1):
            v.ball(m + s * q * .019 * g - d * .004, .0125 * g, .012)
        F = unit(np.cross(e, s))
        long(v, m + e * .004 + s * .012 * g, b, .0066 * g, 0, .006, s * .008)
        long(v, m - e * .020 - s * .010 * g, b - s * .016 * g, .0066 * g, 0, .006, -s * .006)
        v.ball(b + s * .004, .0115 * g, .006)
        if 'to' in k:
            fingers(v, b + e * .010, k['to'], k['palm'], k.get('hand', side), k.get('curl', (20, 24, 28, 32)), g, k.get('split', 0.), k.get('thumb'))
    p, f_ = v.out()
    return p + (fbm(p, 80, 2, 2) * .0006)[:, None] * unit(V(1, .4, .5)), f_


def join(*M):
    P, F, n = [], [], 0
    for p, f in M:
        P.append(p); F.append(f + n); n += len(p)
    return np.concatenate(P), np.concatenate(F)


def put(m, o=(0, 0, 0), R=None, s=1.):
    p, f = m
    return p * s @ (np.eye(3) if R is None else R).T + np.asarray(o, float), f
