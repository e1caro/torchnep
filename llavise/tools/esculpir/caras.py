# Who each head is. python caras.py <unpacked heads> <out> name,name...
# Each person starts from a neutral head and is told apart here: bones first, then flesh, then the lines a life leaves, then skin colour and hairs.
import sys, time
import numpy as np
from talla import Head, spline, step


def frente(h, ys, d, w, amp=2.2, x=42, gaps=.25):
    """Lines of the forehead: they rise over each brow and break here and there."""
    r = h.rng
    for y in ys:
        X = np.linspace(-x, x, 15); Y = y + amp * np.exp(-((np.abs(X) - 26) / 14) ** 2) - 1.0 * (np.abs(X) / x) ** 2 * amp + r.normal(0, .35, 15); cut = r.random(15) < gaps * .5; start = 0
        for i in list(np.nonzero(cut)[0]) + [15]:
            if i - start >= 4: h.line(np.column_stack([X, Y])[start:i], d * r.uniform(.6, 1.1), w * r.uniform(.9, 1.3), lip=.7, taper=.6, jit=0)
            start = i
    return h


def entrecejo(h, d, w=1.1, nasion=True):
    h.line([(5.2, 7), (7.4, 13), (6.8, 20), (4.6, 28)], d, w * 1.35, lip=.55, taper=.9); h.line([(-7.0, 8), (-9.0, 14), (-7.4, 23)], d * .62, w * 1.3, lip=.55, taper=.9)
    if nasion: h.line([(-9, 6.5), (0, 4.6), (9, 6.5)], d * .7, w, lip=.4)
    return h


def patas(h, d, w=.75, n=5, l=17):
    for i, a in enumerate(np.linspace(32, -48, n)):
        for sg in (1, -1):
            t = np.radians(a + h.rng.normal(0, 4)); L = l * h.rng.uniform(.65, 1.1); x, y = 45.5, -1 + i * -.9; h.line([(sg * x, y), (sg * (x + L * .5 * np.cos(t)), y + L * .5 * np.sin(t)), (sg * (x + L * .85 * np.cos(t)), y + L * np.sin(t) - 1.2)], d * h.rng.uniform(.6, 1.1), w, lip=.4, taper=.9, jit=.2)
    return h


def ojera(h, bag, d, w=.8):
    """What hangs under an eye."""
    h.swell((31, -11), (12, 4.6, 8), bag); h.line([(14.5, -5.5), (20, -12.5), (31, -17.5), (43, -14)], d, w * 1.7, lip=.25, sym=True, jit=.3)
    for k in range(3): h.line([(19 + k, -8 - k * 1.7), (30, -10.8 - k * 1.9), (43 - k, -7.2 - k * 1.8)], d * .45, w * .7, lip=.35, sym=True, jit=.35)
    return h.line([(16, 4), (23, 9.6), (33, 11.0), (45, 5.2)], d * .7, w, lip=.2, sym=True, jit=.15)


def naso(h, d, w, bulge, end=(35, -64)):
    return h.line([(18.5, -28), (24.5, -38), (30.5, -50), end], d, w, lip=.1, bulge=bulge, bw=5.5, taper=.7, sym=True, jit=.5)


def boca(h, d, my, marioneta=1, codigo=0):
    if marioneta: h.line([(27.5, my - 2), (30.5, my - 10), (31.5, my - 21)], d * marioneta, 1.3, lip=.2, bulge=d * .6, bw=4, sym=True)
    h.line([(-14, my - 17.5), (0, my - 14.5), (14, my - 17.5)], d * .5, 2.4, lip=.1)
    if codigo:
        for x in np.linspace(-19, 19, 12):
            if abs(x) > 3: h.line([(x * .86, my + 17), (x * 1.0, my + 8.5)], codigo * h.rng.uniform(.4, 1.1), .7, lip=.4, jit=.4)
        for x in np.linspace(-15, 15, 8): h.line([(x, my - 9.5), (x * 1.08, my - 15.5)], codigo * h.rng.uniform(.3, .8), .7, lip=.4, jit=.4)
    return h


def vena(h, P, a=.45, w=1.1): return h.line(P, -a, w, lip=-.12, taper=.5, jit=.4)


# ---------------------------------------------------------------- the four who carry the story
def espe(h):
    """Espe Bravo, locksmith, thirty-six. A nose broken once and set by nobody, brows never plucked, a mouth that finds things funny, no sleep."""
    h.nose(bump=2.7, drop=1.3, out=.8, tip=.6, wide=1.5, crook=1.4)
    h.push((50, -78, -4), (18, 18, 30), (4.2, -1.5, 0)).push((0, -94, 24), (18, 12, 18), (0, -3.2, 2.6)).push((13, -92, 22), (9, 9, 14), (2.2, 0, 1)).push((46, -21, 10), (13, 9, 17), (3.0, 1.2, 2.6)).push((41, -50, 14), (12, 13, 15), (-2.4, 0, -1.6))
    h.push((25, -61, 22), (9, 7, 12), (2.4, .6, 0)).push((0, -67, 33), (17, 5, 9), (0, -.8, 1.5)).push((27, 15, 24), (17, 6, 10), (0, -1.6, 1.5)).push((25, -61, 22), (7, 6, 12), (0, 1.1, 0), False)
    h.mix = dict(blinkL=.10, blinkR=.16, smileL=.10, browL=.06); h.eyeT = [np.array([0, 0, -.5]), np.array([0, -.5, -.5])]; h.shape().open(); h.mouthY = -60.5
    frente(h, (33,), .12, 1.0, gaps=.6); entrecejo(h, .13, 1.0, False); patas(h, .15, .7, 4, 11); ojera(h, .40, .10); naso(h, .26, 3.8, .7, (30.5, -51)); boca(h, .12, -61, 0); h.line([(30.5, -53), (32.6, -59), (31.5, -65)], .22, 1.8, lip=.2, sym=True, jit=0)
    h.line([(38, 22), (35.5, 15), (34, 8.5)], .42, .75, lip=.7, jit=.15).grain(.045, .06); h.swell((0, -90), (4.6, 6.5, 9), -.55)                              # the scar through the left brow, the dent of the chin
    h.colour(); y = h.C.mean(1, keepdims=True); h.C += (y * np.array([1.18, .98, .82]) - h.C) * .42 * (1 - h.hair)[:, None]; h.tint(np.ones(len(h.Q)), (1.10, 1.07, 1.04)).tint(h.blob((0, -32), (18, 10, 16)) + .8 * h.blob((44, -30), (20, 13, 20)) + .8 * h.blob((-44, -30), (20, 13, 20)), (1.04, .84, .80)).tint(h.blob((30, -10), (15, 7, 12)) + h.blob((-30, -10), (15, 7, 12)), (.86, .80, .86))
    h.spots(700, .34, (.34, .17, .095), .40, lambda x, y, z: np.exp(-(((np.abs(x) - 24) / 24) ** 2) - ((y + 22) / 13) ** 2) + .15).spots(11, .55, (.16, .07, .045), .6, lambda x, y, z: (z > -20) * 1.0, 9)
    h.shade(.9); n = np.exp(-(((np.abs(h.Q[:, 0]) - 32) / 16) ** 2) - ((h.Q[:, 1] - 15.5) / 5.5) ** 2); h.lay_on(n * .35, (.46, .27, .18)).lay_on(h.lips() * .28, (.50, .17, .15)); h.brow([(13, 11.5), (23, 15.5), (34, 18), (45, 15.5), (52, 10.5)], 330, 7.5, 4.6, (.045, .030, .024)); h.tint(np.exp(-(((h.Q[:, 0] - 36) / 1.3) ** 2)) * step(9, 11, h.Q[:, 1]) * step(24, 20, h.Q[:, 1]) * .8, (1.7, 1.55, 1.45)); h.iris((.25, .125, .045))
    return h


def madeja(h):
    """Madeja Llavisé, last of the house still inside the walls. Looks nineteen and is not. Long bones, brows that nearly meet, eyes too big for the face."""
    h.push((48, -80, 0), (22, 22, 34), (-5.5, 0, 0)).push((0, -96, 22), (15, 13, 18), (0, -5.5, 2.0)).push((46, -15, 10), (13, 9, 17), (4.4, 2.6, 2.6)).push((40, -47, 14), (14, 15, 16), (-5.2, 0, -2.8)).push((62, 20, -8), (14, 22, 20), (-3, 0, 0))
    h.nose(bump=1.7, drop=2.0, out=.3, tip=-.7, wide=-2.4, bridge=-1.2)
    h.push((24, -63, 24), (9, 7, 12), (-3.0, .2, 0)).push((0, -58, 33), (12, 4, 8), (0, 1.2, 1.8)).push((0, -69, 32), (13, 5, 8), (0, -.6, 2.0)).push((30, 16, 20), (18, 6, 10), (0, .8, 1.0)); h.eyeS = [1.11, 1.11]; h.eyeR = [-3.5, -3.5]; h.eyeT = [np.array([.8, -.6, -.4]), np.array([-.8, -.6, -.4])]
    h.mix = dict(blinkL=.06, blinkR=.06, browUp=.12, frownL=.07, frownR=.07); h.shape().open(); h.mouthY = -64.5
    ojera(h, .30, .09); entrecejo(h, .12, .9, False); naso(h, .15, 3.6, .3, (30, -50)); boca(h, .14, -65, 0); h.grain(.022, .035)
    h.colour().skin_patch((67, -26, -42), (13, 15, 24)); h.tint(np.ones(len(h.Q)), (.98, 1.0, 1.06)); y = h.C.mean(1, keepdims=True); h.C = h.C * .80 + y * .20 * np.array([1.05, .99, .93]); h.C *= 1.13; h.tint(h.blob((30, -11), (15, 8, 12)) + h.blob((-30, -11), (15, 8, 12)) + .6 * h.blob((32, 8), (15, 6, 12)) + .6 * h.blob((-32, 8), (15, 6, 12)), (.80, .70, .80)).tint(h.blob((0, -34), (15, 8, 14)) + .5 * h.blob((40, -26), (18, 12, 18)) + .5 * h.blob((-40, -26), (18, 12, 18)), (1.05, .88, .87))
    h.spots(9, .75, (.10, .045, .035), .8, lambda x, y, z: (z > 0) * 1.0, 21); p = h.blob((22, -21), (.95, .95, 3)); h.lay_on(p * 1.3, (.06, .03, .025)); h.H += .35 * p; h.shade(.75).lay_on(h.lips() * .42, (.42, .10, .12)); n = np.exp(-(((np.abs(h.Q[:, 0]) - 32) / 18) ** 2) - ((h.Q[:, 1] - 17.5) / 5.0) ** 2); h.lay_on(n * .40, (.52, .35, .27)); h.brow([(6.5, 13.5), (18, 15.5), (32, 21), (45, 21), (55, 14.5)], 400, 7.8, 5.2, (.026, .020, .020)); h.strands([[(x, 12.5 + a), (x + b * .4, 15.5 + a), (x + b, 18.5 + a)] for x, a, b in zip(h.rng.uniform(-6.5, 6.5, 34), h.rng.normal(0, 1.4, 34), h.rng.normal(0, 1.2, 34))], (.03, .022, .02), .13, .55); h.iris((.085, .045, .022), .5)
    return h


def maese(h):
    """Maese Pérez, organist of Santa Inés, blind from birth. Everything has sunk but the nose and the ears, and the eyes are milk. (The game half shuts the eyes of the blind by itself.)"""
    h.nose(bump=2.9, drop=3.6, out=2.6, tip=2.0, wide=2.6, bridge=.8, crook=-.8).push((62, 24, -8), (15, 22, 22), (-5.5, 0, 0)).push((44, -42, 14), (15, 15, 17), (-6.8, 0, -4.6)).push((47, -17, 12), (13, 8, 16), (1.4, 0, 3.4)).push((28, 14, 25), (20, 6, 11), (0, -2.8, 3.8)).push((30, 2, 8), (17, 12, 14), (0, -1.0, -3.6))
    h.push((52, -80, -4), (20, 20, 30), (-3.0, 2, 0)).push((0, -62, 34), (24, 8, 10), (0, 0, -2.6)).push((78, -28, -78), (20, 34, 34), (4.0, -4.5, 0)).push((78, -50, -70), (12, 11, 16), (1.0, -6.5, 0)); h.eyeS = [.98, .98]
    h.mix = dict(blinkL=.06, blinkR=.13, browUp=.20, frownL=.12, frownR=.18); h.shape().open(); h.mouthY = -62
    frente(h, (24, 32, 40.5, 50), .50, 1.7, 3.0); entrecejo(h, .55, 1.3); patas(h, .55, .85, 6, 21); ojera(h, 1.7, .62, .95); naso(h, 1.15, 2.6, 1.5); boca(h, .5, -62, .8, .3)
    for k in range(4): h.line([(43 + k * 3.4, -28 - k * 2), (43 + k * 3, -44), (38 + k * 3, -58 - k * 2)], .34 * h.rng.uniform(.6, 1), .95, lip=.4, sym=True, jit=1)
    for k in range(5): h.line([(-34 + h.rng.normal(0, 3), -118 - 7 * k), (0, -121 - 7 * k), (34 + h.rng.normal(0, 3), -117 - 7 * k)], .45, 1.3, lip=.4, jit=1)
    vena(h, [(52, 14), (56, 24), (52, 34), (57, 44)], .5, 1.2); vena(h, [(-51, 18), (-55, 27), (-50, 38)], .45, 1.1); h.line([(-5, -24), (0, -21.5), (5, -24)], .25, .8).grain(.085, .085); h.swell((3, -39), (6, 5, 8), .5, False)
    h.colour(); y = h.C.mean(1, keepdims=True); h.C += (y * np.array([1.12, .99, .87]) - h.C) * .38 * (1 - h.hair)[:, None]; h.tint(np.ones(len(h.Q)), (1.02, 1.0, .98)); h.tint(h.blob((0, -34), (17, 10, 16)) * .8 + .6 * h.blob((44, -24), (18, 12, 20)) + .6 * h.blob((-44, -24), (18, 12, 20)) + step(68, 74, np.abs(h.Q[:, 0])) * step(8, -8, h.Q[:, 1]) * .35, (1.05, .80, .76)).tint(h.blob((30, -9), (16, 8, 12)) + h.blob((-30, -9), (16, 8, 12)), (.90, .74, .78))
    h.spots(60, 1.7, (.30, .165, .095), .42, lambda x, y, z: (y > 22) * 1.0 + .35 * (np.abs(x) > 35), 5).spots(70, .28, (.52, .10, .09), .5, lambda x, y, z: np.exp(-((np.abs(x) - 14) / 16) ** 2 - ((y + 32) / 9) ** 2), 6); h.shade(1.15); h.lay_on(h.lips() * .35, (.46, .22, .20)); h.brow([(12, 12), (22, 16), (34, 18.5), (45, 15), (52, 8)], 330, 11, 5.5, (.62, .60, .56), width=.18, rise=.22, dark=.35); h.strands([[(sg * x, 15 + a), (sg * (x + b), 19 + a), (sg * (x + b * 2.3), 17 + a + c)] for sg in (1, -1) for x, a, b, c in zip(h.rng.uniform(26, 46, 26), h.rng.normal(0, 1.5, 26), h.rng.uniform(2, 6, 26), h.rng.normal(0, 4, 26))], (.78, .76, .72), .17, .9, .3); h.iris((.45, .47, .46), .15, milk=.9, red=.35)
    return h


def inq(h):
    """Fray Lucero, el Tenebrero. A courteous skull: nothing left on it that is not needed to look at you."""
    h.push((44, -44, 12), (16, 17, 18), (-10, 0, -6)).push((47, -13, 12), (13, 8, 17), (4.0, 1.8, 4.2)).push((62, 24, -8), (15, 22, 22), (-7, 0, -1)).nose(bump=3.6, drop=3.6, out=-.4, tip=-1.2, wide=-3.0, bridge=-1.5)
    h.push((0, -65, 34), (26, 7, 10), (0, 0, -3.0)).push((0, -62, 36), (22, 3.5, 8), (0, -1.0, -1.2)).push((0, -99, 26), (13, 12, 18), (0, -5, 4.2)).push((50, -80, 0), (20, 20, 30), (-4, 0, 0)).push((30, 3, 8), (17, 12, 14), (0, 0, -4.4)).push((28, 15, 25), (19, 5.5, 10), (0, -2.6, 3.8)).push((0, 48, 20), (36, 22, 20), (0, 2, 3.6)).push((25, -66, 24), (8, 6, 12), (1.6, -1.6, 0)).push((20, -120, -20), (10, 30, 24), (-3, 0, -2.5))
    h.mix = dict(blinkL=.20, blinkR=.20, frownL=.12, frownR=.12); h.eyeS = [1.02, 1.02]; h.shape().open(); h.mouthY = -66
    frente(h, (27, 37, 48), .26, 1.6, 1.6); entrecejo(h, .50, 1.15); patas(h, .34, .75, 5, 16); ojera(h, .5, .42, 1.0); naso(h, .62, 2.2, .5, (33, -66)); boca(h, .42, -66, .8, .2)
    for sg in (1, -1): h.line([(sg * 47, -30), (sg * 43, -45), (sg * 38, -62), (sg * 36, -78)], .40, 5.0, lip=.1, taper=.9)
    vena(h, [(12, 24), (10, 36), (15, 47), (12, 60)], .55, 1.3); vena(h, [(53, 16), (57, 27), (52, 39), (58, 50)], .6, 1.3); vena(h, [(-52, 14), (-57, 26), (-53, 38), (-56, 47)], .6, 1.3); vena(h, [(57, 27), (62, 34), (61, 43)], .4, 1.0); h.line([(-20, -28), (-24, -35), (-22, -41)], .4, .8, lip=.8, jit=.2)
    for sg in (1, -1): h.line([(sg * 22, -112), (sg * 15, -132), (sg * 7, -152)], -1.6, 4, lip=0, taper=.6)
    h.grain(.060, .075); h.colour(); y = h.C.mean(1, keepdims=True); sk = (1 - h.hair)[:, None]; C = h.C; h.C = C + (C * .45 + y * .55 * np.array([1.14, .99, .86]) - C) * sk; h.C *= 1 + .34 * sk; h.tint(h.blob((30, -7), (17, 11, 14)) * 1.1 + h.blob((-30, -7), (17, 11, 14)) * 1.1, (.70, .52, .56)).tint(h.blob((0, -40), (10, 7, 12)) + .5 * h.lips(), (1.02, .72, .70)).tint(h.blob((40, -52), (13, 18, 18)) + h.blob((-40, -52), (13, 18, 18)), (.90, .89, .92))
    x, y, z = h.Q.T; beard = step(-44, -52, y) * step(-128, -108, y) * step(-55, -30, z) * (1 - h.lips()) * step(62, 48, np.abs(x)); h.tint(beard * .55, (.74, .79, .86)).spots(3400, .20, (.16, .15, .16), .42, lambda *a: beard, 31).spots(16, 1.5, (.33, .19, .12), .4, lambda x, y, z: (y > 20) * 1.0, 5); h.shade(.8).lay_on(h.lips() * .5, (.40, .21, .20)); h.brow([(12, 9.5), (22, 14), (34, 18.5), (45, 18), (54, 11)], 170, 8, 3.0, (.20, .185, .18), rise=.12); h.iris((.33, .32, .27), .6, red=.7)
    return h


# ---------------------------------------------------------------- the rest of the cast
def piel(h, k, tono=(1.15, .98, .84), mul=(1, 1, 1)):
    """Bring a head's skin towards one tone, k of the way, without touching its hair."""
    y = h.C.mean(1, keepdims=True); h.C += (y * np.array(tono) - h.C) * k * (1 - h.hair)[:, None]; return h.tint(np.ones(len(h.Q)), mul)


def rubor(h, k, nose=1.0, col=(1.07, .76, .72)):
    n = 1 + .45 * h.noise(.10, 11) + .25 * h.noise(.35, 12); return h.tint(np.clip((h.blob((0, -34), (17, 10, 16)) * nose + .8 * h.blob((43, -29), (24, 17, 26)) + .8 * h.blob((-43, -29), (24, 17, 26))) * k * n, 0, 1.2), col)


def cuenca(h, k, col=(.80, .70, .76)): return h.tint((h.blob((30, -10), (16, 8, 12)) + h.blob((-30, -10), (16, 8, 12)) + .5 * h.blob((31, 7), (15, 6, 12)) + .5 * h.blob((-31, 7), (15, 6, 12))) * k, col)


def limpia(h, k=.4):
    """Lay the brow of the picture under skin, so that another can be drawn."""
    n = np.exp(-(((np.abs(h.Q[:, 0]) - 32) / 17) ** 2) - ((h.Q[:, 1] - 16) / 5.5) ** 2); w = np.exp(-((h.Q[:, 0] / 22) ** 2) - ((h.Q[:, 1] - 40) / 9) ** 2) * (1 - h.hair); return h.lay_on(n * k, tuple((h.C * w[:, None]).sum(0) / w.sum()))


def mejilla(h, d, n=4, y0=-28):
    for k in range(n): h.line([(43 + k * 3.4, y0 - k * 2), (43.5 + k * 3, y0 - 16), (38 + k * 3, y0 - 30 - k * 2)], d * h.rng.uniform(.6, 1), 1.1, lip=.4, sym=True, jit=1)
    return h


def cuello(h, d, n=4):
    for k in range(n): h.line([(-34 + h.rng.normal(0, 3), -118 - 8 * k), (0, -121 - 8 * k), (34 + h.rng.normal(0, 3), -117 - 8 * k)], d, 1.5, lip=.4, jit=1)
    return h


def remedios(h):
    """La Remedios, widow of the fifties. Heavy lids, a chin that has said ea ten thousand times, the lines of a cigarette nobody lights."""
    h.nose(bump=1.0, drop=2.4, out=1.6, tip=2.4, wide=2.8, bridge=.6).push((46, -72, 4), (15, 15, 24), (3.6, -4.5, 1.5)).push((0, -112, 8), (22, 12, 20), (0, -4, 5)).push((0, -94, 25), (13, 9, 14), (0, -1, 4.0)).push((0, -61, 33), (22, 6, 9), (0, 0, -2.4)).push((30, 9, 20), (19, 6, 11), (0, -2.6, 1.8)).push((43, -26, 12), (14, 10, 16), (1.5, -1.5, 2.0))
    h.eyeS = [.93, .93]; h.mix = dict(blinkL=.12, blinkR=.17, frownL=.16, frownR=.12); h.shape().open(); h.mouthY = -62
    frente(h, (25, 33, 42), .42, 1.6, 2.6); entrecejo(h, .42, 1.3); patas(h, .46, .9, 6, 19); ojera(h, 1.9, .38, 1.0); naso(h, .8, 2.8, 1.5); boca(h, .75, -62, 1.0, .5); mejilla(h, .34, 5); cuello(h, .55, 5); h.grain(.075, .06)
    h.colour(); piel(h, .30, (1.16, .98, .84), (.97, .95, .94)); rubor(h, .5, .8); cuenca(h, .9, (.78, .66, .66)); h.spots(70, 1.5, (.30, .17, .10), .40, lambda x, y, z: .4 + (y > 20) * 1.0, 5); p = h.blob((-27, -72), (1.7, 1.6, 4)); h.lay_on(p, (.20, .10, .07)); h.H += 1.0 * p; h.shade(.95).lay_on(h.lips() * .3, (.42, .20, .19)); limpia(h, .35).brow([(13, 11), (23, 14.5), (34, 17), (46, 12.5), (52, 7)], 190, 7, 4.2, (.36, .34, .33), dark=.35); h.strands([[(-27 + a, -72), (-27.5 + a, -75), (-26 + a * 3, -79)] for a in (-.6, .2, .8)], (.1, .08, .08), .14, .9, .3); h.iris((.17, .085, .035), .5, milk=.12, red=.35)
    return h


def paqui(h):
    """Paqui, lost property, 1985. Round and quick; brows plucked to a surprise, rouge, blue lids, a mouth painted a size too big."""
    h.nose(bump=-1.6, drop=-1.8, out=-1.0, tip=1.5, wide=2.0).push((45, -36, 12), (17, 18, 20), (4.6, 0, 3.6)).push((44, -72, 6), (17, 16, 26), (4.0, 0, 1.5)).push((0, -92, 24), (14, 10, 15), (0, 2.4, 1.0)).push((0, -60, 34), (20, 9, 10), (0, 0, 2.6)).push((25, -60, 22), (8, 7, 11), (1.6, 1.2, 0)).push((0, -112, 6), (24, 12, 20), (0, -2.5, 4))
    h.eyeS = [1.0, 1.0]; h.ballS = .925; h.eyeR = [1.5, 1.5]; h.mix = dict(browUp=.22, smileL=.12, smileR=.08); h.shape().open(); h.mouthY = -60
    frente(h, (30, 40), .16, 1.3, gaps=.5); patas(h, .24, .8, 5, 14); ojera(h, .8, .14); naso(h, .42, 3.2, 1.2, (32, -56)); boca(h, .18, -60, .6, .12); h.grain(.045, .05)
    h.colour(); piel(h, .30, (1.18, .98, .84), (1.10, 1.06, 1.03)); h.tint(h.blob((48, -25), (18, 11, 22)) + h.blob((-48, -25), (18, 11, 22)), (1.06, .76, .80)); cuenca(h, .4); lid = np.exp(-(((np.abs(h.Q[:, 0]) - 31) / 14) ** 2) - ((h.Q[:, 1] - 8.6) / 4.2) ** 2) * (h.Q[:, 1] > 1); h.lay_on(lid * .52, (.17, .33, .66)); h.shade(.75).lay_on(h.lips() * .72, (.66, .07, .20)); h.R[:, 1] -= .18 * h.lips(); limpia(h, .85).brow([(13, 14.5), (23, 20), (34, 24), (45, 21.5), (54, 14)], 260, 4.6, 1.5, (.07, .04, .03), up=.30); p = h.blob((-24, -50), (1.1, 1.1, 3)); h.lay_on(p * 1.3, (.07, .035, .03)); h.iris((.16, .08, .03), .5)
    return h


def encarna(h):
    """Encarna, from the third floor, rollers and quilted housecoat. A face that has never missed a meal nor a piece of news."""
    h.nose(bump=-1.0, drop=-.6, out=.6, tip=3.0, wide=3.2, bridge=.8).push((47, -40, 8), (19, 21, 24), (7.5, -1, 4.6)).push((46, -76, 2), (19, 17, 28), (9.0, -3, 3.0)).push((38, -62, 16), (15, 15, 18), (4.5, 0, 4.5)).push((0, -114, 4), (30, 15, 26), (0, -9, 11)).push((0, -90, 25), (12, 9, 13), (0, 2, 1.2)).push((30, 8, 20), (19, 7, 11), (0, -1.6, 1.6)).push((0, -62, 33), (18, 7, 9), (0, 0, 1.0))
    h.eyeS = [.92, .92]; h.mix = dict(blinkL=.10, blinkR=.10, smileL=.16, smileR=.20, browUp=.12); h.shape().open(); h.mouthY = -59
    frente(h, (28, 37), .26, 1.6, 2.2, gaps=.4); patas(h, .36, .9, 5, 17); ojera(h, 1.7, .24, 1.0); naso(h, .62, 3.4, 1.9, (33, -57)); boca(h, .30, -59, .8, .16); cuello(h, .7, 3); h.grain(.050, .06)
    h.colour(); piel(h, .30, (1.18, .97, .86), (1.06, 1.02, 1.0)); rubor(h, .62, .8, (1.07, .74, .72)); cuenca(h, .5); h.spots(90, .26, (.58, .12, .12), .45, lambda x, y, z: np.exp(-((np.abs(x) - 40) / 14) ** 2 - ((y + 26) / 12) ** 2), 6).spots(30, 1.0, (.32, .17, .10), .4, lambda x, y, z: (z > -20) * 1.0, 8); h.shade(.8).lay_on(h.lips() * .3, (.52, .20, .19)); limpia(h, .5).brow([(12, 12), (22, 15.5), (34, 18.5), (46, 14), (52, 9)], 270, 6.5, 3.4, (.10, .075, .06), up=.5); h.iris((.20, .11, .04), .45)
    return h


def seno(h):
    """La Seño, village schoolmistress of 1933. Marks you out of ten with her face before she opens her mouth."""
    h.nose(bump=1.6, drop=.4, out=2.4, tip=-1.6, wide=-2.2, bridge=-1.4).push((44, -46, 12), (16, 18, 18), (-6.0, 0, -3.6)).push((46, -16, 11), (13, 9, 16), (3.2, 1.2, 2.4)).push((48, -80, 0), (20, 20, 30), (-3.6, 0, 0)).push((0, -50, 34), (18, 7, 10), (0, -1.6, .6)).push((0, -62, 34), (22, 6, 9), (0, 0, -2.6)).push((0, -95, 25), (13, 10, 15), (0, -3.6, 3.2)).push((61, 22, -8), (14, 20, 20), (-3.6, 0, 0))
    h.eyeS = [.98, .98]; h.eyeR = [2.5, 2.5]; h.mix = dict(blinkL=.10, blinkR=.10, browL=.10, browR=.05, frownL=.22, frownR=.22); h.shape().open(); h.mouthY = -60.5
    frente(h, (27, 35, 44), .26, 1.4, 1.8); entrecejo(h, .46, 1.2); patas(h, .32, .8, 5, 15); ojera(h, .8, .22, .9); naso(h, .60, 2.4, .6, (30, -58)); boca(h, .58, -60.5, .8, .42); mejilla(h, .22, 3); cuello(h, .5, 4); h.grain(.050, .05)
    h.colour(); piel(h, .42, (1.12, .99, .88), (1.10, 1.08, 1.07)); rubor(h, .35, 1.0); cuenca(h, .9); h.spots(34, .8, (.30, .17, .10), .4, lambda x, y, z: (z > -20) * 1.0, 8); h.shade(.9).lay_on(h.lips() * .42, (.42, .21, .20)); limpia(h, .7).brow([(11, 11), (22, 16.5), (34, 21), (46, 19), (54, 12)], 280, 6, 2.6, (.085, .06, .05), up=.40); g = step(56, 70, h.Q[:, 1]) * h.hair; h.C += (h.C.mean(1, keepdims=True) * 2.2 + .05 - h.C) * (g * .4)[:, None]; h.iris((.13, .085, .045), .5)
    return h


def vieja(h):
    """La Vieja del Candil, six hundred years a witness. No teeth, so nose and chin are on speaking terms; not a finger of skin without its fold."""
    r = h.rng; h.nose(bump=2.6, drop=5.2, out=3.4, tip=1.4, wide=2.4).push((0, -99, 25), (13, 8, 15), (0, 5.0, 7.5)).push((0, -62, 33), (24, 11, 12), (0, 0, -5.5)).push((44, -46, 12), (16, 17, 18), (-8.0, 0, -6.0)).push((46, -18, 11), (13, 9, 16), (3.4, 0, 4.2)).push((61, 22, -8), (14, 20, 20), (-4.4, 0, 0)).push((30, 11, 21), (19, 6, 11), (0, -2.8, 3.4)).push((46, -76, 2), (17, 15, 26), (1.0, -3.4, 0)).push((30, 3, 8), (17, 12, 14), (0, 0, -3.4))
    h.eyeS = [.94, .94]; h.mix = dict(blinkL=.18, blinkR=.10, browUp=.18, frownL=.2, frownR=.2); h.shape().open(); h.mouthY = -58.5
    frente(h, (23, 29, 35.5, 42, 49), .72, 1.6, 2.8); entrecejo(h, .7, 1.3); patas(h, .75, .95, 8, 24); ojera(h, 1.9, .62, 1.1); naso(h, 1.35, 2.8, 1.5); boca(h, 1.0, -58.5, 1.1, 1.05); mejilla(h, .72, 6, -24); cuello(h, .8, 5)
    for k in range(9): x = r.uniform(26, 50); y = r.uniform(-70, -34); h.line([(x - 8, y + r.normal(0, 3)), (x, y), (x + 8, y + r.normal(0, 3))], .30, 1.0, lip=.5, sym=True, jit=1.2)
    for k in range(7): x = -15 + 5 * k; h.line([(x, -80), (x * 1.1, -88), (x * 1.0, -98)], .42 * r.uniform(.6, 1.1), 1.1, lip=.5, jit=.9)
    h.grain(.095, .06); h.colour(); h.C[:, 1] = np.minimum(h.C[:, 1], h.C[:, 0] * .80); h.C[:, 2] = np.minimum(h.C[:, 2], h.C[:, 1] * .92); piel(h, .40, (1.20, .97, .80), (.98, .93, .90)); rubor(h, .5, 1.0); cuenca(h, 1.0, (.74, .60, .60)); h.spots(130, 1.9, (.26, .14, .085), .42, seed=5); h.shade(1.1).lay_on(h.lips() * .3, (.40, .20, .18)); limpia(h, .6).brow([(12, 10), (22, 14), (34, 17), (46, 12), (52, 6)], 120, 8, 4.6, (.66, .64, .60), rise=.18); h.iris((.20, .13, .07), .4, milk=.28, red=.5)
    return h


def nino(h):
    """El Niño de las Monedas, seventy, in his first-communion suit. A child's face that has been left out in the sun."""
    h.nose(bump=-2.4, drop=-3.6, out=-.4, tip=3.6, wide=3.2, bridge=.6).push((46, -36, 10), (18, 18, 22), (5.6, 1.5, 4.8)).push((46, -78, 2), (19, 18, 28), (4.4, 1, 1.0)).push((0, -98, 24), (14, 12, 16), (0, 5.0, 1.6)).push((78, -26, -78), (20, 34, 34), (7.0, 0, 3)).push((0, -52, 34), (18, 7, 10), (0, 0, 1.6)).push((0, 45, 20), (38, 24, 22), (0, 1, 3.0)).push((0, -114, 4), (26, 13, 22), (0, -3, 5))
    h.eyeS = [1.10, 1.10]; h.eyeR = [-2.5, -2.5]; h.mix = dict(browUp=.40, smileL=.18, smileR=.22); h.shape().open(); h.mouthY = -61
    frente(h, (26, 34, 42, 51), .50, 1.7, 3.2); patas(h, .55, .95, 7, 20); ojera(h, 1.5, .34, 1.0); naso(h, .72, 3.2, 2.0, (34, -60)); boca(h, .42, -61, .5, .22); mejilla(h, .34, 4); cuello(h, .6, 4); h.grain(.065, .07)
    h.colour(); piel(h, .22, (1.18, .97, .86), (1.06, 1.02, 1.0)); rubor(h, .7, .85, (1.06, .78, .76)); cuenca(h, .5); h.spots(75, 1.6, (.34, .19, .11), .38, lambda x, y, z: (y > 22) * 1.0 + .15, 5); h.shade(.85).lay_on(h.lips() * .35, (.52, .23, .21)); limpia(h, .5).brow([(13, 13), (22, 18), (33, 21), (44, 17), (50, 11)], 170, 8, 4.4, (.60, .58, .54), rise=.18, dark=.35); h.iris((.20, .115, .045), .5)
    return h


def tieso(h):
    """El Tieso, hidalgo of the 1880s. As long and dry as a receipt; looks at you along the nose because the neck does not bend."""
    h.nose(bump=3.6, drop=2.6, out=2.4, tip=-.8, wide=-1.4, bridge=-.8).push((44, -46, 12), (16, 18, 18), (-8.0, 0, -5.4)).push((46, -14, 11), (13, 8, 16), (2.6, 1.6, 3.4)).push((0, -99, 25), (14, 12, 17), (0, -8.0, 3.6)).push((50, -80, 0), (20, 20, 30), (-4.6, -2, 0)).push((0, -51, 34), (18, 7, 10), (0, -2.0, 0)).push((61, 24, -8), (15, 22, 22), (-4.6, 0, 0)).push((29, 14, 24), (19, 6, 11), (0, .8, 2.4))
    h.eyeS = [.97, .97]; h.eyeR = [3.5, 3.5]; h.mix = dict(blinkL=.26, blinkR=.26, browL=.14, browR=.22, browUp=.12); h.shape().open(); h.mouthY = -63
    frente(h, (28, 37, 46), .34, 1.6, 2.6); entrecejo(h, .32, 1.2); patas(h, .40, .85, 5, 17); ojera(h, 1.3, .36, 1.0); naso(h, .85, 2.6, .8, (33, -63)); boca(h, .60, -63, .9, .16); mejilla(h, .30, 3)
    for sg in (1, -1): h.line([(sg * 46, -30), (sg * 42, -46), (sg * 37, -64), (sg * 35, -80)], .40, 4.6, lip=.1, taper=.9)
    h.grain(.055, .07); h.colour(); piel(h, .45, (1.13, .99, .87), (1.12, 1.09, 1.07)); rubor(h, .30, 1.3); cuenca(h, .95); h.spots(24, 1.4, (.32, .19, .12), .36, lambda x, y, z: (y > 18) * 1.0 + .1, 5); h.shade(.95).lay_on(h.lips() * .35, (.44, .22, .21)); limpia(h, .3).brow([(12, 10.5), (22, 17), (34, 23), (46, 21), (55, 13)], 300, 9, 4.0, (.17, .155, .15), rise=.16); h.iris((.17, .10, .05), .5, red=.2)
    return h


def candao(h):
    """El Tío del Candao, banker of Genoa. Counts while he looks at you. Pocks from a fever of 1549, a nose that knows its wine."""
    h.nose(bump=1.8, drop=2.0, out=4.0, tip=4.4, wide=4.6, bridge=1.6).push((46, -34, 11), (18, 14, 20), (5.0, -1, 4.6)).push((30, 15, 24), (22, 6.5, 11), (0, -3.4, 5.0)).push((50, -78, -2), (20, 20, 30), (6.0, 0, 1)).push((62, 16, -8), (15, 22, 22), (2.8, 0, 0)).push((30, 3, 8), (17, 12, 14), (0, 0, -2.6))
    h.eyeS = [.92, .92]; h.mix = dict(blinkL=.14, blinkR=.20, browL=.18, browR=.12, frownL=.1, frownR=.1); h.shape().open(); h.mouthY = -61
    frente(h, (28, 37, 47), .52, 1.9, 2.4); entrecejo(h, .8, 1.5); patas(h, .52, .95, 6, 19); ojera(h, 2.3, .46, 1.1); naso(h, .95, 3.0, 2.0); h.grain(.085, .10); r = h.rng
    for k in range(46):
        x, y = r.uniform(20, 58) * r.choice([1, -1]), r.uniform(-46, -8); h.swell((x, y), (r.uniform(.7, 1.5),) * 2 + (5,), -r.uniform(.25, .55), False)
    h.colour(); piel(h, .15, (1.18, .97, .84), (.98, .93, .90)); rubor(h, .7, 1.25, (1.05, .74, .70)); cuenca(h, .9, (.76, .64, .64)); h.spots(110, .30, (.50, .09, .09), .5, lambda x, y, z: np.exp(-((np.abs(x) - 16) / 18) ** 2 - ((y + 31) / 10) ** 2), 6); h.shade(1.05); limpia(h, .2).brow([(9, 9.5), (20, 14), (33, 17.5), (46, 15), (54, 8)], 460, 10, 6.4, (.10, .085, .075), rise=.24, dark=.4); h.iris((.15, .085, .035), .5, red=.4)
    return h


def amolao(h):
    """Don Amolao, travelling grinder of 1900. Everything on him has been given an edge, and the face first."""
    h.nose(bump=1.4, drop=.4, out=6.2, tip=-3.0, wide=-3.4, bridge=-2.0).push((44, -46, 12), (16, 18, 18), (-9.5, 0, -6.0)).push((47, -14, 10), (12, 8, 16), (5.4, 2.4, 3.6)).push((50, -80, 0), (22, 22, 32), (-8.5, 0, 0)).push((0, -99, 25), (12, 12, 17), (0, -7.0, 6.4)).push((14, -97, 20), (9, 10, 14), (-3.2, 0, 0)).push((61, 24, -8), (15, 22, 22), (-6.5, 0, 0)).push((29, 15, 24), (19, 6, 11), (0, -.6, 3.2)).push((0, -63, 34), (22, 6, 9), (0, 0, -1.6)).push((78, -10, -78), (20, 20, 34), (1.0, 5.0, 0))
    h.eyeS = [1.0, 1.0]; h.eyeR = [6.5, 6.5]; h.mix = dict(blinkL=.20, blinkR=.20, browL=.18, browR=.18, smileL=.22, smileR=.08); h.shape().open(); h.mouthY = -64
    frente(h, (29, 38, 48), .26, 1.4, 1.8); entrecejo(h, .5, 1.2); patas(h, .34, .8, 5, 17); ojera(h, .7, .34, 1.0); naso(h, .85, 2.2, .6, (32, -66)); boca(h, .5, -64, .7)
    for sg in (1, -1): h.line([(sg * 48, -28), (sg * 43, -44), (sg * 37, -62), (sg * 34, -80)], .55, 4.6, lip=.1, taper=.9)
    h.grain(.050, .07); h.colour(); piel(h, .55, (1.10, 1.0, .89), (1.20, 1.18, 1.16)); cuenca(h, 1.05, (.70, .58, .66)); rubor(h, .22, 1.4); x, y, z = h.Q.T; b = step(-46, -54, y) * step(-128, -108, y) * step(-55, -30, z) * (1 - h.lips()) * step(62, 48, np.abs(x)); h.tint(b * .5, (.76, .82, .90)).spots(2600, .20, (.10, .10, .12), .42, lambda *a: b, 31); h.shade(.95).lay_on(h.lips() * .5, (.40, .14, .15)); limpia(h, .5).brow([(8, 8), (20, 14), (33, 22), (46, 27), (57, 27)], 330, 9, 3.2, (.04, .032, .03), rise=.12); h.iris((.36, .26, .10), .6, red=.3)
    return h


def chiflo(h):
    """El Chiflo, 1975. Cheeks always full of air; small wet eyes, for he cries at his own tunes."""
    h.nose(bump=-2.0, drop=-1.6, out=1.4, tip=4.6, wide=3.4, bridge=1.0).push((46, -46, 12), (20, 20, 22), (10.5, 0, 9.0)).push((48, -80, 0), (20, 18, 30), (6.5, 0, 2)).push((0, -114, 4), (30, 14, 24), (0, -7, 9)).push((0, -94, 25), (13, 10, 14), (0, 4, .6)).push((0, -62, 34), (15, 8, 10), (0, 0, 3.0)).push((25, -60, 23), (9, 9, 12), (-3.0, 0, 1.6)).push((30, 8, 20), (19, 7, 11), (0, -1.4, 1.4))
    h.eyeS = [.90, .90]; h.eyeR = [-5, -5]; h.mix = dict(browUp=.45, blinkL=.08, blinkR=.08); h.shape().open(); h.mouthY = -60
    frente(h, (28, 37, 47), .34, 1.7, 3.6); patas(h, .32, .9, 5, 15); ojera(h, 2.0, .28, 1.1); naso(h, .60, 3.6, 2.2, (35, -60)); cuello(h, .8, 3); h.grain(.050, .08)
    h.colour(); piel(h, .20, (1.18, .97, .86), (1.02, .98, .97)); rubor(h, .85, 1.25, (1.07, .73, .70)); cuenca(h, .7, (.94, .66, .64)); h.spots(120, .28, (.56, .10, .10), .45, lambda x, y, z: np.exp(-((np.abs(x) - 40) / 15) ** 2 - ((y + 32) / 13) ** 2), 6); h.shade(.8); limpia(h, .4).brow([(12, 15.5), (22, 18.5), (33, 18.5), (44, 13), (50, 7)], 280, 7, 5.0, (.07, .055, .05)); h.iris((.21, .12, .05), .45, red=.75)
    return h


def ortiz(h):
    """Alguacil Ortiz. Two centuries of sun through the cracks of the vault, and of pipas. Would rather not."""
    h.nose(bump=2.4, drop=1.6, out=2.6, tip=2.6, wide=2.6, bridge=1.4, crook=-1.6).push((48, -74, 2), (19, 17, 28), (6.4, -4.0, 2)).push((0, -114, 4), (28, 14, 24), (0, -5, 7)).push((45, -34, 11), (17, 14, 20), (3.0, -1.5, 2.6)).push((0, -96, 25), (15, 11, 15), (0, 0, 2.6)).push((30, 11, 22), (20, 6.5, 11), (0, -1.0, 2.4)).push((62, 10, -8), (15, 24, 22), (2.0, 0, 0))
    h.eyeS = [.93, .93]; h.mix = dict(blinkL=.12, blinkR=.06, browUp=.16); h.shape().open(); h.mouthY = -64.5
    frente(h, (27, 35, 44, 54), .48, 1.7, 2.8); entrecejo(h, .42, 1.3); patas(h, .56, .95, 7, 21); ojera(h, 1.7, .42, 1.1); naso(h, .85, 3.0, 1.9, (35, -66)); boca(h, .7, -64.5, 1.1, .1); mejilla(h, .28, 4); cuello(h, .7, 4); h.grain(.075, .09)
    h.colour(); piel(h, .12, (1.20, .95, .82), (.98, .91, .88)); rubor(h, .45, 1.6, (1.05, .77, .73)); cuenca(h, .8, (.80, .64, .62)); x, y, z = h.Q.T; b = step(-44, -52, y) * step(-130, -110, y) * step(-60, -35, z) * (1 - h.lips()) * step(66, 52, np.abs(x)); h.tint(b * .6, (.74, .78, .84)).spots(3000, .22, (.13, .115, .115), .45, lambda *a: b, 31).spots(50, 1.2, (.30, .15, .09), .38, lambda x, y, z: (y > 10) * 1.0 + .3, 5); h.shade(1.0).lay_on(h.lips() * .3, (.46, .21, .19)); limpia(h, .2).brow([(9, 10), (20, 13.5), (33, 15.5), (46, 12.5), (54, 6)], 420, 9, 6.0, (.085, .065, .055), rise=.22); h.iris((.14, .075, .03), .5, red=.4)
    return h


# ---------------------------------------------------------------- those met on the way. They start from a head of the street with four times its triangles (base.py)
def barba(h, k, n=2600, col=(.11, .10, .105), size=.21, top=0, seed=31):
    """Shaven this morning, or not: a grey shade and the hairs' ends."""
    x, y, z = h.Q.T; ax = np.abs(x); n0 = h.noise(.16, 41) * 1.6 + h.noise(.5, 42) * 1.1; edge = np.interp(ax, [0, 12, 20, 30, 42, 54, 64, 72], [-44, -45, -50, -60, -57, -46, -30, -16]) + top + n0     # it climbs from the corners of the mouth to the ears
    b = step(edge + 5, edge - 7, y) * step(-134, -112, y + n0 * 1.5) * step(-62, -34, z + n0) * (1 - h.lips()) * (1 - .75 * np.exp(-((ax - 21) / 5) ** 2 - ((y - h.mouthY + 11) / 7) ** 2)); return h.tint(b * k, (.76, .81, .88)).spots(n, size, col, .42, lambda *a: b, seed)


def cicatriz(h, P, w=1.1, d=.35):
    """A cut that healed: a pale cord in a shallow furrow, with the marks of its stitches."""
    h.line(P, d, w * 1.5, lip=.35, jit=.2); C = h.lay(spline(P)); k = np.zeros(len(h.Q))
    for p in C[::2]: k = np.maximum(k, np.exp(-(((h.Q - p) / w) ** 2).sum(1)))
    h.scar = k; return h


def irving(h):
    """Washington Irving at forty-five, American, a lodger in the Callejón del Agua. A soft bookish face that has never been in a hurry, sunburnt on a skin not made for it; the only one who says good morning."""
    h.nose(bump=.6, drop=1.2, out=1.8, tip=2.2, wide=.8, bridge=.4).push((46, -44, 10), (19, 20, 22), (4.6, -1.5, 3.4)).push((46, -78, 2), (19, 17, 28), (4.0, -2.5, 1.5)).push((0, -114, 4), (30, 14, 24), (0, -5.5, 7.5)).push((0, -96, 25), (13, 10, 14), (0, 2.0, 1.8)).push((30, 13, 23), (19, 6, 11), (0, .8, 1.0)).push((62, 22, -8), (15, 22, 22), (1.6, 0, 0))
    h.push((28, 15, 24), (12, 6, 10), (0, 1.6, 0), False); h.eyeS = [.98, .96]; h.eyeR = [-3.5, -3.0]; h.mix = dict(browUp=.22, smileL=.16, smileR=.10, blinkL=.08, blinkR=.12); h.shape().open(); h.mouthY = -65
    frente(h, (28, 37), .24, 1.5, 2.6, gaps=.5); entrecejo(h, .16, 1.0, False); patas(h, .32, .8, 5, 15); ojera(h, 1.3, .24, 1.0); naso(h, .55, 3.2, 1.6, (32, -60)); boca(h, .28, -65, .5); cuello(h, .55, 3); h.grain(.045, .065)
    h.colour(); piel(h, .30, (1.17, .97, .87), (1.10, 1.05, 1.03)); rubor(h, .42, 1.25, (1.05, .80, .77)); h.tint(h.blob((0, 44), (30, 14, 24)) * .6, (1.04, .89, .86)); cuenca(h, .55); barba(h, .45, 1500, (.20, .15, .12)); h.spots(420, .34, (.42, .22, .13), .34, lambda x, y, z: np.exp(-((np.abs(x) - 26) / 24) ** 2 - ((y + 20) / 15) ** 2) + .1).spots(60, .26, (.58, .13, .12), .4, lambda x, y, z: np.exp(-((np.abs(x) - 15) / 12) ** 2 - ((y + 32) / 9) ** 2), 6)
    h.shade(.85).lay_on(h.lips() * .3, (.54, .23, .21)); limpia(h, .55).brow([(11, 12), (22, 17), (34, 19.5), (46, 15), (54, 8.5)], 300, 8, 4.4, (.085, .058, .042), rise=.12); h.iris((.20, .235, .19), .5, red=.2); return h


def donjuan(h):
    """Don Juan Tenorio, whoever he was. It was a beautiful face for a very long time, and there are signs of use: he has not slept, he has smiled to one side for four hundred years, and a husband got as far as the cheek."""
    h.nose(bump=1.8, drop=.8, out=2.0, tip=-1.6, wide=-1.2, bridge=-1.2).push((47, -16, 11), (13, 8, 16), (3.4, 1.6, 3.0)).push((43, -48, 13), (15, 17, 17), (-5.4, 0, -3.8)).push((50, -86, 0), (17, 13, 26), (3.2, -1.0, 0)).push((0, -104, 25), (15, 11, 15), (0, -2.0, 3.6)).push((30, 15, 24), (19, 6, 11), (0, -1.0, 2.4)).push((0, -71, 34), (20, 7, 9), (0, 0, 1.2)).push((62, 22, -8), (15, 22, 22), (-2.4, 0, 0))
    h.eyeS = [1.0, 1.0]; h.eyeR = [2.5, 2.5]; h.mix = dict(blinkL=.17, blinkR=.24, smileL=.24, browL=.04, browUp=.10); h.shape().open(); h.mouthY = -72
    frente(h, (30, 40), .24, 1.4, 2.4, gaps=.4); entrecejo(h, .24, 1.0, False); patas(h, .36, .8, 6, 17); ojera(h, 1.5, .34, .9); h.line([(17, -32), (24, -43), (31, -56), (34.5, -70)], .80, 2.5, lip=.1, bulge=1.3, bw=5.5, taper=.7); h.line([(-17, -32), (-24, -43), (-30, -56), (-32, -68)], .50, 2.6, lip=.1, bulge=.8, bw=5.5, taper=.7)
    h.line([(38, -58), (40.5, -68), (39, -79)], .42, 1.8, lip=.2, bulge=.3); boca(h, .28, -72, .5); h.swell((0, -101), (3.6, 6.5, 9), -1.0); h.grain(.045, .06); cicatriz(h, [(-52, -30), (-45, -41), (-39, -54), (-36, -62)])
    for sg in (1, -1): h.line([(sg * 47, -32), (sg * 43, -48), (sg * 38, -66), (sg * 36, -82)], .34, 4.8, lip=.1, taper=.9)
    h.colour(); piel(h, .42, (1.14, .99, .86), (1.03, 1.0, .98)); rubor(h, .30, .9); cuenca(h, 1.0, (.74, .62, .68)); barba(h, .75, 3000, (.075, .065, .07)); h.lay_on(h.scar * .55, (.68, .50, .43)); p = h.blob((41, -36), (1.25, 1.2, 3)); h.lay_on(p * 1.2, (.09, .045, .035)); h.H += .4 * p; h.spots(26, .9, (.32, .18, .11), .3, lambda x, y, z: (y > 10) * 1.0 + .2, 5)
    h.shade(.95).lay_on(h.lips() * .38, (.46, .18, .18)); limpia(h, .45).brow([(9, 9), (20, 15), (33, 21.5), (46, 20.5), (55, 13)], 390, 8.5, 4.8, (.05, .035, .03), rise=.14); h.iris((.17, .10, .045), .6, red=.45); return h


def murillo(h):
    """Bartolomé Esteban Murillo at fifty-odd. Round, warm, fond of everybody's face and of his dinner; he looks at people as if they were about to come out well."""
    h.nose(bump=-.6, drop=.8, out=1.4, tip=4.4, wide=3.6, bridge=.8).push((46, -34, 12), (18, 17, 20), (6.6, 1.5, 5.6)).push((46, -76, 4), (20, 18, 28), (8.0, -3.0, 3.0)).push((0, -114, 4), (32, 15, 26), (0, -8.5, 11.0)).push((38, -62, 16), (15, 14, 18), (3.6, 0, 3.6)).push((0, -92, 25), (13, 9, 14), (0, 2.4, 1.6)).push((30, 14, 23), (20, 7, 11), (0, -.8, 1.8)).push((64, 10, -8), (15, 26, 22), (3.4, 0, 0)).push((44, -92, 4), (20, 13, 24), (4.0, -4.0, 2.0))
    h.eyeS = [.94, .94]; h.eyeR = [-1.0, -1.0]; h.mix = dict(smileL=.26, smileR=.22, browUp=.20, blinkL=.12, blinkR=.10); h.shape().open(); h.mouthY = -65
    frente(h, (28, 36.5, 46), .34, 1.7, 3.0, gaps=.4); entrecejo(h, .16, 1.1, False); patas(h, .56, .9, 7, 21); ojera(h, 1.9, .30, 1.1); naso(h, .78, 3.4, 2.1, (35, -61)); boca(h, .26, -65, .5); mejilla(h, .20, 3); cuello(h, .75, 4); h.grain(.052, .085)
    h.colour(); piel(h, .34, (1.18, .97, .84), (1.02, .97, .95)); rubor(h, .46, 1.5, (1.05, .79, .75)); cuenca(h, .7, (.84, .70, .68)); barba(h, .7, 2800, (.12, .105, .10)); h.spots(120, .28, (.52, .10, .10), .46, lambda x, y, z: np.exp(-((np.abs(x) - 18) / 16) ** 2 - ((y + 31) / 10) ** 2) + .5 * np.exp(-((np.abs(x) - 44) / 14) ** 2 - ((y + 28) / 12) ** 2), 6).spots(30, 1.2, (.33, .19, .11), .34, lambda x, y, z: (y > 15) * 1.0 + .2, 5)
    h.shade(.9).lay_on(h.lips() * .3, (.52, .21, .19)); limpia(h, .5).brow([(10, 11), (21, 16), (34, 20), (47, 16), (56, 8)], 400, 9.5, 5.8, (.075, .055, .045), rise=.18); h.iris((.20, .115, .045), .5, red=.2); return h


def valdesleal(h):
    """Juan de Valdés Leal, painter of rot. Yellow, dry and always right; the corners of the mouth have been coming down since 1660."""
    h.nose(bump=2.8, drop=3.2, out=1.8, tip=-1.4, wide=.6, bridge=-1.0).push((44, -46, 12), (16, 18, 18), (-7.0, 0, -5.0)).push((47, -16, 11), (13, 8, 16), (2.6, 0, 3.4)).push((62, 24, -8), (15, 22, 22), (-4.4, 0, 0)).push((50, -80, 0), (20, 18, 28), (-3.0, 1.0, 0)).push((0, -101, 25), (13, 11, 15), (0, -3.0, 2.0)).push((0, -56, 33), (20, 7, 9), (0, -1.6, -1.0)).push((29, 14, 24), (20, 6, 11), (0, -2.8, 3.8))
    h.eyeS = [.95, .95]; h.eyeR = [-2.0, -2.0]; h.mix = dict(browL=.24, browR=.14, frownL=.30, frownR=.24, blinkL=.10, blinkR=.17); h.shape().open(); h.mouthY = -67
    frente(h, (27, 35, 44, 54), .40, 1.6, 1.8); entrecejo(h, .78, 1.4); patas(h, .40, .85, 5, 16); ojera(h, 1.7, .46, 1.0); naso(h, 1.0, 2.6, 1.3, (34, -66)); boca(h, .80, -67, 1.2, .30); mejilla(h, .30, 4); cuello(h, .7, 5)
    for sg in (1, -1): h.line([(sg * 47, -30), (sg * 43, -46), (sg * 38, -64), (sg * 36, -82)], .46, 4.6, lip=.1, taper=.9)
    vena(h, [(53, 16), (57, 27), (52, 39), (58, 50)], .5, 1.2); vena(h, [(-52, 14), (-57, 26), (-53, 38)], .45, 1.2); h.grain(.062, .075)
    h.colour(); piel(h, .52, (1.11, 1.01, .80), (1.04, 1.02, .98)); rubor(h, .26, 1.3); cuenca(h, 1.0, (.76, .66, .64)); barba(h, .8, 3000, (.09, .08, .085)); h.spots(44, 1.4, (.34, .20, .11), .36, lambda x, y, z: (y > 24) * 1.0 + .12, 5)
    h.shade(1.05).lay_on(h.lips() * .42, (.42, .22, .20)); limpia(h, .45).brow([(8, 8), (19, 11.5), (32, 15), (45, 14), (54, 8)], 380, 10, 5.2, (.075, .065, .06), rise=.2); h.iris((.13, .075, .03), .55, red=.3); return h


def aguador(h):
    """The water-seller of Velázquez. Fifty summers of carrying a jar at noon: skin like the jar, every line full of the road, and the dignity of a bishop."""
    r = h.rng; h.nose(bump=3.4, drop=2.6, out=2.6, tip=2.0, wide=2.4, bridge=1.0, crook=1.0).push((46, -16, 11), (13, 9, 16), (3.4, -.6, 3.6)).push((44, -45, 12), (16, 17, 18), (-7.4, 0, -5.6)).push((62, 24, -8), (15, 22, 22), (-4.0, 0, 0)).push((29, 14, 24), (20, 6.5, 11), (0, -2.4, 4.0)).push((30, 3, 8), (17, 12, 14), (0, 0, -2.6)).push((78, -44, -72), (13, 14, 18), (1.0, -4.0, 0))
    h.eyeS = [.94, .94]; h.eyeR = [-2.5, -2.5]; h.mix = dict(blinkL=.17, blinkR=.12, browUp=.12, frownL=.12, frownR=.12); h.shape().open(); h.mouthY = -62
    frente(h, (23, 30, 37.5, 45.5, 54), .66, 1.7, 2.8); entrecejo(h, .66, 1.4); patas(h, .72, .95, 8, 24); ojera(h, 1.9, .56, 1.1); naso(h, 1.15, 2.8, 1.5, (34, -58)); mejilla(h, .52, 5, -24); cuello(h, .9, 5); h.grain(.095, .095)
    for k in range(8): x = r.uniform(30, 52); y = r.uniform(-52, -22); h.line([(x - 7, y + r.normal(0, 3)), (x, y), (x + 7, y + r.normal(0, 3))], .28, 1.0, lip=.5, sym=True, jit=1.2)
    vena(h, [(52, 14), (56, 24), (52, 34), (57, 44)], .5, 1.2); vena(h, [(-51, 18), (-55, 27), (-50, 38)], .45, 1.1)
    h.colour(); piel(h, .34, (1.22, .95, .74), (.80, .73, .68)); rubor(h, .32, 1.4, (1.04, .80, .72)); cuenca(h, .8, (.74, .62, .60)); h.spots(120, 1.7, (.20, .105, .055), .42, lambda x, y, z: (y > 8) * 1.0 + .5, 5).spots(80, .3, (.42, .10, .07), .4, lambda x, y, z: np.exp(-((np.abs(x) - 16) / 18) ** 2 - ((y + 31) / 10) ** 2), 6)
    h.shade(1.15).lay_on(h.lips() * .35, (.36, .18, .15)); limpia(h, .2).brow([(9, 9), (20, 13.5), (33, 16.5), (46, 13.5), (55, 6)], 430, 11, 6.2, (.15, .13, .115), rise=.24, dark=.5); h.iris((.13, .07, .028), .5, milk=.12, red=.45); return h


def manara(h):
    """Miguel de Mañara, who had it carved on his slab that he was the worst man in the world and has been embarrassed since. Long and thin as in his portrait, fasting eyes, and at one corner of the mouth the beginning of a joke."""
    h.nose(bump=3.4, drop=3.0, out=2.0, tip=-1.6, wide=-1.8, bridge=-1.0).push((44, -46, 12), (16, 19, 18), (-9.0, 0, -6.2)).push((47, -15, 11), (13, 8, 16), (3.0, 1.4, 3.8)).push((62, 24, -8), (15, 23, 22), (-6.0, 0, 0)).push((50, -80, 0), (20, 20, 30), (-6.0, 0, 0)).push((0, -102, 25), (13, 12, 16), (0, -7.0, 3.0)).push((30, 4, 9), (17, 12, 14), (0, 0, -3.0)).push((29, 15, 24), (19, 6, 11), (0, .4, 2.8))
    h.push((-28, 16, 24), (14, 6, 10), (0, 2.2, 0), False); h.eyeS = [1.0, 1.0]; h.eyeR = [-2.5, -2.5]; h.mix = dict(blinkL=.17, blinkR=.10, browUp=.16, smileL=.30, smileR=.04); h.shape().open(); h.mouthY = -67
    frente(h, (28, 36, 45, 55), .38, 1.6, 2.8); entrecejo(h, .30, 1.2); patas(h, .52, .9, 6, 20); ojera(h, 1.6, .50, 1.0); naso(h, .90, 2.6, 1.1, (33, -67)); boca(h, .55, -67, .9, .14); mejilla(h, .32, 4); cuello(h, .8, 5)
    for sg in (1, -1): h.line([(sg * 47, -30), (sg * 43, -46), (sg * 37, -65), (sg * 35, -82)], .52, 4.8, lip=.1, taper=.9)
    h.line([(38, -57), (41, -67), (39, -78)], .40, 1.6, lip=.25, bulge=.3); vena(h, [(53, 16), (57, 27), (52, 39), (58, 50)], .55, 1.2); vena(h, [(-52, 14), (-57, 26), (-53, 38), (-56, 47)], .5, 1.2); h.grain(.060, .065)
    h.colour(); piel(h, .56, (1.11, .995, .89), (1.13, 1.12, 1.12)); rubor(h, .24, 1.4); cuenca(h, 1.05, (.74, .62, .66)); barba(h, .6, 2600, (.22, .21, .21)); h.spots(46, 1.5, (.36, .23, .15), .34, lambda x, y, z: (y > 24) * 1.0 + .1, 5)
    h.shade(1.0).lay_on(h.lips() * .4, (.46, .25, .23)); limpia(h, .35).brow([(10, 10), (21, 15.5), (34, 20.5), (46, 18), (55, 10)], 340, 10, 4.8, (.24, .22, .205), rise=.18, dark=.4); h.iris((.19, .125, .06), .5, milk=.06, red=.35); return h


def tejedora(h):
    """The weaver who carries the green banner of 1521. Forty-five, arms like a man's and a jaw to match; hungry once, angry since, and no longer surprised."""
    h.nose(bump=2.0, drop=1.0, out=1.2, tip=1.8, wide=2.2, bridge=.6, crook=-.9).push((47, -18, 10), (14, 9, 17), (3.8, .4, 3.4)).push((43, -48, 13), (15, 16, 17), (-4.4, 0, -3.2)).push((50, -78, 0), (18, 15, 27), (5.6, -1.4, 0)).push((0, -95, 24), (15, 10, 15), (0, -1.4, 3.4)).push((29, 14, 23), (19, 6, 10), (0, -2.0, 2.2)).push((0, -62, 33), (20, 6, 9), (0, 0, -1.4))
    h.eyeS = [.95, .95]; h.eyeR = [-1.0, -1.0]; h.mix = dict(blinkL=.14, blinkR=.10, browL=.14, browR=.18, frownL=.14, frownR=.12); h.shape().open(); h.mouthY = -62
    frente(h, (28, 37), .30, 1.5, 2.2, gaps=.4); entrecejo(h, .42, 1.2, False); patas(h, .42, .85, 6, 17); ojera(h, 1.2, .34, .95); naso(h, .66, 2.8, 1.1, (32, -60)); boca(h, .42, -62, .9, .16); mejilla(h, .22, 3); cuello(h, .5, 3); h.grain(.055, .06)
    h.colour(); piel(h, .30, (1.19, .97, .81), (.90, .85, .82)); rubor(h, .34, 1.2, (1.05, .80, .75)); cuenca(h, .8, (.78, .66, .66)); h.spots(520, .36, (.30, .15, .085), .38, lambda x, y, z: np.exp(-((np.abs(x) - 24) / 24) ** 2 - ((y + 20) / 14) ** 2) + .12).spots(26, 1.0, (.28, .15, .09), .36, lambda x, y, z: (z > -20) * 1.0, 8)
    h.shade(1.0).lay_on(h.lips() * .38, (.46, .22, .19)); limpia(h, .5).brow([(10, 10), (21, 14.5), (33, 18), (45, 16), (53, 9.5)], 330, 7.5, 4.4, (.075, .052, .04), up=.7, rise=.12); h.iris((.16, .115, .05), .55, red=.35); return h


def tejedor1(h):
    """The elder of the two weavers. Bald, long lip, a nose somebody broke for him at the granary door in 1521; keeps the count of the years out loud."""
    h.nose(bump=1.4, drop=2.6, out=1.6, tip=3.0, wide=3.0, bridge=1.6, crook=-3.0).push((45, -45, 12), (16, 17, 18), (-6.2, 0, -4.6)).push((47, -16, 11), (13, 9, 16), (2.8, 0, 3.2)).push((62, 24, -8), (15, 22, 22), (-3.6, 0, 0)).push((0, -58, 33), (22, 8, 10), (0, -1.4, -2.6)).push((0, -99, 25), (14, 10, 15), (0, 1.6, 4.4)).push((29, 13, 24), (20, 6.5, 11), (0, -2.0, 4.2)).push((78, -28, -78), (20, 34, 34), (4.4, -2.0, 0))
    h.eyeS = [.94, .92]; h.eyeR = [-3.0, -3.0]; h.mix = dict(blinkL=.12, blinkR=.20, browUp=.20, frownL=.08, frownR=.16); h.shape().open(); h.mouthY = -69
    frente(h, (26, 34, 43, 53), .54, 1.8, 3.0); entrecejo(h, .5, 1.3); patas(h, .58, .95, 7, 21); ojera(h, 2.0, .46, 1.1); naso(h, .95, 2.9, 1.5, (34, -68)); boca(h, .80, -69, 1.1, .5); mejilla(h, .36, 4); cuello(h, .8, 5); h.grain(.078, .085); h.line([(-6, -10), (0, -13), (6, -9.5)], .4, 1.4, lip=.5)
    h.colour(); piel(h, .26, (1.19, .97, .82), (.94, .88, .85)); rubor(h, .34, 1.4, (1.05, .79, .75)); cuenca(h, .8, (.78, .65, .64)); barba(h, .8, 3400, (.36, .34, .32), .22); h.spots(80, 1.6, (.30, .165, .09), .40, lambda x, y, z: (y > 22) * 1.0 + .2, 5)
    h.shade(1.08).lay_on(h.lips() * .35, (.44, .21, .19)); limpia(h, .35).brow([(9, 10), (20, 14.5), (33, 17), (46, 13), (55, 5.5)], 330, 11, 5.4, (.27, .245, .225), rise=.22, dark=.45); h.iris((.21, .215, .17), .5, milk=.10, red=.35); return h


def tejedor2(h):
    """The younger one: broad, slow to anger and slower to let go. One brow grown over the nose, ears of a wrestler."""
    h.nose(bump=1.0, drop=.4, out=1.0, tip=3.4, wide=4.0, bridge=1.8, crook=1.2).push((48, -78, 0), (19, 17, 28), (7.4, -1.5, 1.0)).push((46, -34, 11), (17, 15, 20), (2.8, 0, 2.6)).push((0, -97, 25), (17, 10, 15), (0, -1.0, 4.0)).push((29, 12.5, 24), (22, 6.5, 11), (0, -3.6, 5.0)).push((0, -66, 34), (24, 8, 10), (0, 0, 1.8)).push((78, -20, -76), (16, 22, 26), (3.0, 0, 0)).push((62, 20, -8), (15, 22, 22), (2.0, 0, 0))
    h.eyeS = [.92, .92]; h.mix = dict(blinkL=.10, blinkR=.14, browL=.20, browR=.14, frownL=.10, frownR=.10); h.shape().open(); h.mouthY = -66.5
    frente(h, (28, 37), .34, 1.8, 2.0, gaps=.4); entrecejo(h, .56, 1.4); patas(h, .34, .85, 5, 15); ojera(h, 1.5, .32, 1.0); naso(h, .74, 3.2, 1.6, (34, -63)); boca(h, .40, -66.5, .7); cuello(h, .6, 3); h.grain(.058, .10)
    for k in range(26): x, y = h.rng.uniform(26, 56) * h.rng.choice([1, -1]), h.rng.uniform(-66, -14); h.swell((x, y), (h.rng.uniform(.6, 1.2),) * 2 + (5,), -h.rng.uniform(.18, .4), False)
    h.colour(); piel(h, .22, (1.20, .96, .80), (.92, .86, .83)); rubor(h, .30, 1.1, (1.05, .80, .74)); cuenca(h, .7, (.78, .66, .66)); barba(h, 1.0, 4600, (.055, .05, .05), .22); h.spots(20, 1.1, (.24, .13, .08), .36, lambda x, y, z: (z > -20) * 1.0, 8)
    h.shade(1.0).lay_on(h.lips() * .3, (.44, .20, .18)); limpia(h, .2).brow([(3.5, 9.5), (15, 12), (31, 15.5), (46, 13.5), (56, 7)], 560, 9, 6.6, (.045, .034, .03), rise=.22); h.iris((.12, .065, .028), .55, red=.3); return h


CARAS = {k: v for k, v in list(globals().items()) if k in 'espe madeja maese inq remedios paqui encarna seno vieja nino tieso candao amolao chiflo ortiz irving donjuan murillo valdesleal aguador manara tejedora tejedor1 tejedor2'.split()}
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    src, out, names = sys.argv[1:4]
    names = list(CARAS) if names == 'all' else names.split(',')
    def one(n): t = time.time(); CARAS[n](Head(src, n)).save(out); return f'HEAD {n} {time.time() - t:.0f} s'
    if len(names) == 1: print(one(names[0]))
    else:
        import subprocess
        for i in range(0, len(names), 4):
            P = [subprocess.Popen([sys.executable, '-X', 'utf8', __file__, src, out, n]) for n in names[i:i + 4]]
            for p in P: p.wait()
