"""Maese Perez's organ, on its own: his hymn (temas.MAESE) as an organist of the cathedral would have played it for his last Mass.   python organo.py organo --out DIR
A tiento: the hymn bare; in the left hand with another song over it; glossed in quavers; three against two, with the hymn in the pedals; everything out; and one stop left on, which goes round to the beginning."""
from banda import Banda, chords, pcs, tune
from temas import MAESE
M = [t for t, _ in MAESE]
H = ['0 Am 2 Am9 4 F 6 C 8 Dm9 10 Dm 12 Esus 14 E', '0 C 2 F 4 G 6 Em 8 Am 10 Dm 12 Esus 14 Em', '0 Dm 2 Dm9 4 Am 6 F 8 E9 10 E 12 Esus 14 Eb', '0 Am 2 F 4 G 6 Em 8 Am9 9 Dm 11 E 12 Am']
SOBRE = ['r:2 E5:1 F5:1 E5:1.5 D5:.5 C5:2 D5:1 F5:1 E5:1 D5:1 B4:2 G#4:2', 'r:1 G5:1 A5:1 G5:1 D5:2 E5:1 D5:1 C5:1.5 D5:.5 F5:1 E5:1 E5:2 D5:1 B4:1', 'r:.5 A5:.5 G5:.5 F5:.5 E5:1.5 D5:.5 C5:1 E5:1 F5:1.5 E5:.5 D5:1.5 C5:.5 B4:.5 C5:.5 D5:1 E5:1 F5:1 G#4:2', 'r:1 C6:1 B5:.5 A5:.5 G5:1.5 F5:.5 G5:.5 A5:.5 B5:1 E5:1 A5:1.5 G5:.5 F5:.5 E5:.5 F5:1 E5:1 C5:2 E5:2']
HACIA = ['E5:.5 F5:.5 G5:.5 A5:.5', 'B4:.5 C5:.5 D5:.5 E5:.5']      # what leads from one line into the next


def voces(b, o, txt, regs, v, up=0, third=None):
    for r in regs.split(): n, _, u = r.partition('+'); b.seccion(n, o, txt, v * (.8 if u else 1), up=up + int(u or 0), third=third if not u else None)


def mano(b, o, h, reg, v, lo, hi, ped=0.0, falta=16): b.acordes(reg, o, falta, h, v, lo, hi); ped and b.bajo('ped', o, falta, h, ped, 2)


def glosa(b, o, h, reg, v, lo, hi, n, sub):
    """Running notes on the chord that is due: the hand goes up and comes back, by the nearest note, and never starts twice from the same one."""
    L = chords(h); idx = {2: (0, 1, 2, 1, 3, 2, 1, 2), 3: (0, 2, 1, 3, 2, 1)}[sub]; last = (lo + hi) // 2; P = None
    for i in range(int(n * sub)):
        q = i / sub; c = [x for a, x in L if a <= q + 1e-6][-1]; T = sorted(m for x in pcs(c) for m in range(x % 12, 110, 12) if lo <= m <= hi); k = i % len(idx)
        if k == 0 or P != c: base = min(range(max(1, len(T) - 3)), key=lambda j: abs(T[j] - last + 2)); P = c
        m = T[min(len(T) - 1, base + idx[k])]; m = T[max(0, T.index(m) - 1)] if m == last else m; last = m; b.nota(reg, o + q, m, 1 / sub * .92, v * (1.06 if i % (2 * sub) == 0 else .92), tight=True)


def organo():
    b = Banda('organo', 66); b.secs = 420; b.tono = 9; o = 0
    b.bajo('ped', 0, 16, '0 Am', .3, 2); b.acordes('orgf', 2, 14, '0 A5 3 Dm9 7 E9 11 Am9', .5, 52, 69); b.respira(16); o = 16
    for i in (0, 1): voces(b, o, M[i], 'org', .92); mano(b, o, H[i], 'orgf', .56, 50, 66, falta=16); o += 16; b.respira(o)                                            # bare
    for i in (0, 1): voces(b, o, M[i], 'orgf', .9, up=-12); voces(b, o, SOBRE[i], 'org', .78); mano(b, o, H[i], 'orgf', .3, 55, 67, .5); o += 16; b.respira(o)       # below, with another song over it
    b.seccion('org', o - 2, HACIA[0], .6)
    for i in (2, 3): voces(b, o, M[i], 'org org4', .74); mano(b, o, H[i], 'orgf', .5, 50, 66, .6); o += 16; b.respira(o)
    b.tempo(o - .01, 66); b.tempo(o, 72)
    for i in (0, 1, 2): voces(b, o, M[i], 'org', .8, up=-12); glosa(b, o, H[i], 'org4', .46, 69, 86, 16 if i < 2 else 14, 2); mano(b, o, H[i], 'orgf', .4, 50, 64, .6); o += 16; b.respira(o)     # glossed
    voces(b, o, SOBRE[3], 'org', .7); voces(b, o, M[3], 'orgf org', .7, up=-12); mano(b, o, H[3], 'orgf', .4, 52, 64, .65); o += 16; b.respira(o)
    for i in (0, 1): b.seccion('ped', o, M[i], .95, up=-24); voces(b, o, M[i], 'orgf', .8, up=-12); glosa(b, o, H[i], 'org', .52, 64, 84, 16, 3); mano(b, o, H[i], 'org4', .34, 57, 72); o += 16; b.respira(o)      # three against two, the hymn under the feet
    b.tempo(o - 6, 72); b.tempo(o, 60)
    for i in (2, 3, 0, 1): voces(b, o, M[i], 'org org4 org+12 orgf', .84, third=-2); mano(b, o, H[i], 'org', .5, 52, 67, .72); mano(b, o, H[i], 'orgf', .6, 48, 64); i in (0, 1) and voces(b, o, SOBRE[i], 'org4', .7); o += 16; b.respira(o)      # everything out
    b.tempo(o, 60); b.tempo(o + 14, 50); voces(b, o, M[3], 'org org4 org+12 orgf', .9, third=-2); mano(b, o, H[3], 'org', .54, 52, 67, .78); mano(b, o, H[3], 'orgf', .8, 48, 64); o += 18; b.respira(o)
    b.tempo(o, 56); b.nota('org4', o - 1, 76, 5, .4); o += 4                                                                                                        # one key that nobody lifts
    voces(b, o, M[0], 'org4', .82); o += 16; b.respira(o); voces(b, o, M[2], 'org', .86); mano(b, o, H[2], 'orgf', .52, 52, 66); o += 16; b.respira(o)
    voces(b, o, M[3], 'org', .88); mano(b, o, H[3], 'orgf', .54, 50, 66, .36); o += 18; b.respira(o); b.fin(o); return b, dict(org=0)


if __name__ == '__main__':
    import piezas; piezas.UNA.add('organo'); piezas.toca(dict(organo=organo), dict(organo=-17.5))
