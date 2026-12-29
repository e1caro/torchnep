"""The pieces: who plays, when, and which characters are heard in them.    python piezas.py llavise --out DIR"""
import json, os, sys, time, numpy as np, soundfile as sf
from banda import Banda, tune, chords, SR
from temas import *
BUL = 'D. du du R. du du Du du Du du D. x.'; SOL = 'P. du du R. du xu D. du Du du R. gu'; SUAVE = '6. 32 12 5. 32 12 6. 32 5. 32 6. 32'; TAN = 'x.u. D.du D.u. D.du'; TAN2 = 'P..u D.du x.uD .uD.'
PAL = '9. .5 .5 9. .5 .5 9. .5 9. .5 9. .5'; SOR = '7. 4. 4. 7. 4. 4. 7. 4. 7. 4. 7. 4.'; CJB = '9. .. .4 8. .. .. 6. .5 .. .. 8. ..'; CJS = '.. .3 .3 .3 .. 5. .3 .3 7. .3 .. 4.'; OST = 'R. rr rr R. rr rr R. rr R. rr R. r.'


def seg(*L): return [(q + 12 * i, c) for i, x in enumerate(L) for q, c in chords(x)]


def llavise():
    """The title. Solea por buleria: Espe's line, her open door, Madeja's thread in the middle, and everybody at the end."""
    b = Banda('llavise', 170); b.secs = 175; E1, E2 = ESPE; P = PUERTA; c = 0
    # 0-1  the guitar comes in walking
    b.acomp('gtr', 0, 24, seg(CADENCIA, CADENCIA), SOL, .74, -.32); b.nota('bell', 0, 64, 14, .5); b.bajo('cb', 0, 24, seg('0 E', '0 E'), .5, 1); b.palmas(12, 12, SOR, .5, name='sorda')
    # 2-3  Espe
    b.acomp('gtr', 24, 24, seg(E1[1], E2[1]), SOL, .62, -.32); b.mel(24, E1[0], .92); b.mel(36, E2[0], .92); b.palmas(24, 24, SOR, .6, name='sorda'); b.bajo('cbp', 24, 24, seg(E1[1], E2[1]), .8, 1); b.acordes('cel', 24, 24, seg(E1[1], E2[1]), .38, 45, 64)
    # 4-5  again, with the box and the bows
    b.acomp('gtr', 48, 24, seg(E1[1], E2[1]), BUL, .70, -.32); b.acomp('gtr2', 48, 24, seg(E1[1], E2[1]), '.. .u .u R. .u .u D. .u D. .u R. ..', .5, .42); b.mel(48, E1[0], .95, how='ter'); b.mel(60, E2[0], .95)
    b.palmas(48, 24, PAL, .75); b.bate('caj', 48, 24, CJB, .85); b.bate('cas_', 48, 24, CJS, .7); b.bajo('cbp', 48, 24, seg(E1[1], E2[1]), .85, 1); b.bajo('cels', 48, 24, seg(E1[1], E2[1]), .62, 2, OST, 2); b.acordes('vla', 48, 24, seg(E1[1], E2[1]), .4, 52, 70)
    # 6-9  the door opens
    ch = seg(*[x[1] for x in P])
    for i, (t, _) in enumerate(P): b.seccion('vln', 72 + 12 * i, t, .74 + .04 * i, n=2); b.seccion('obo', 72 + 12 * i, t, .62)
    b.seccion('vln', 96, P[2][0], .5, up=-12); b.seccion('hrn', 96, P[2][0], .62, up=-12); b.seccion('hrn', 108, P[3][0], .66, up=-12)
    b.acomp('gtr', 72, 48, ch, BUL, .74, -.32); b.acomp('gtr2', 72, 48, ch, '6. 32 12 5. 32 12 6. 32 5. 32 T. ..', .55, .42, sub=2); b.palmas(72, 48, PAL, .8); b.bate('caj', 72, 48, CJB, .9); b.bate('cas_', 72, 48, CJS, .75); b.bate('cas', 72, 48, '7. .. .. 7. .. .. 5. .. 7. .. 7. .r', .6)
    b.bajo('cbp cel', 72, 48, ch, .8, 1); b.acordes('ooh', 72, 48, ch, .6, 55, 74); b.acordes('vla', 72, 48, ch, .45, 52, 69); b.bajo('cels', 96, 24, ch[8:] and [(q - 24, x) for q, x in ch if q >= 24], .66, 2, OST, 2)
    # 10-11 falseta
    F = FALSETA; ch = seg(F[0][1], F[1][1]); b.mel(120, F[0][0], .92); b.mel(132, F[1][0], .95); b.acomp('gtr', 120, 24, ch, BUL, .66, -.32); b.palmas(120, 24, PAL, .85, n=4); b.bate('caj', 120, 24, CJB, .9); b.bate('cas_', 120, 24, CJS, .8); b.bajo('cbp', 120, 24, ch, .85, 1); b.acordes('celt', 132, 12, F[1][1], .4, 45, 62)
    # 12-15 the thread: the drums stop
    ch = seg(*[x[1] for x in MADEJA]); b.nota('bell', 144, 64, 14, .45)
    for i, (t, _) in enumerate(MADEJA): b.seccion('vsolo', 144 + 12 * i, t, .80 + .03 * i); (b.mel(144 + 12 * i, t, .6, who='gtr2', pan=.4, up=-12) if i > 1 else None)
    b.acomp('gtr', 144, 48, ch, SUAVE, .72, -.32); b.acomp('gtr2', 144, 24, ch[:9], '.. .. .1 .. .. .2 .. .1 .. .2 .. ..', .5, .4); b.bajo('cb', 144, 48, ch, .55, 1); b.acordes('ooh', 144, 48, ch, .62, 52, 72); b.acordes('cel', 144, 48, ch, .42, 45, 62)
    for i, (q, x) in enumerate(ch): b.toca('arpa', 144 + q, x, 'd', .0, 0) if False else None
    b.arpa(144, 48, ch, .55); b.palmas(168, 24, SOR, .5, name='sorda'); b.acordes('vln', 168, 24, [(q - 24, x) for q, x in ch if q >= 24], .36, 64, 81)
    # 16   the breath before
    b.acomp('gtr', 192, 12, '0 Am 3 G 6 F 8 FE 10 E', 'R. du R. R. du R. R. R. R. du R. R.', .8, -.32); b.bate('caja', 192, 12, '.. .. .. .. .. .. rr rr rr rr rr rr', .75); b.bate('bombo', 192, 12, '9. .. .. 7. .. .. 8. .. 8. .. 9. ..', .8); b.acordes('celt vlt', 192, 12, '0 Am 3 G 6 F 8 FE 10 E', .5, 52, 74, how='cresc'); b.golpe('susp', 198, .6); b.bajo('trn', 192, 12, '0 Am 3 G 6 F 8 FE 10 E', .5, 2)
    # 17-22 everybody
    L = [E1, E2, P[2], P[3], E1, E2]; ch = seg(*[x[1] for x in L]); A = 204
    for i, (t, _) in enumerate(L):
        o = A + 12 * i
        if i in (0, 1, 4, 5): b.seccion('tpt', o, t, .82, n=3, third=-2); b.seccion('vln', o, t, .72, up=12, n=2); b.seccion('aah', o, t, .75)
        else: b.seccion('vln', o, t, .8, n=2); b.seccion('vln', o, t, .7, up=12); b.seccion('hrn', o, t, .8, up=-12, n=2); b.mel(o, t, .95, how='trem')
        b.golpe('plato', o, .75 if i % 2 == 0 else .4)
    b.acomp('gtr', A, 72, ch, BUL, .88, -.36); b.acomp('gtr2', A, 72, ch, 'R. .u .u R. .u xu D. .u R. .u R. .u', .72, .44); b.palmas(A, 72, PAL, .95, n=5); b.bate('caj', A, 72, CJB, 1); b.bate('cas_', A, 72, CJS, .85); b.bate('cas', A, 72, '7. .. .. 7. .. .. 5. .. 7. .. 7. .r', .65)
    b.bate('bombo', A, 72, '9. .. .. 8. .. .. 7. .. 7. .. 9. ..', .9); b.bate('ronco', A, 72, '7. .4 44 7. .4 44 7. 44 7. 44 7r rr', .75); b.bajo('cb tub', A, 72, ch, .75, 1); b.bajo('cels', A, 72, ch, .8, 2, OST, 2); b.acordes('trn', A, 72, ch, .5, 45, 62); b.acordes('aah', A, 72, ch, .55, 50, 67, key='aa'); b.acordes('orgf', A, 72, ch, .4, 48, 67)
    # 23   it stops dead
    e = A + 72; b.acomp('gtr', e, 12, '0 Am 3 G 6 F 10 E', 'R. .. .. R. .. .. R. .. .. .. R. -.', .95, -.36); b.palmas(e, 11, '9. .. .. 9. .. .. 9. .. .. .. 9. ..', 1, n=5); b.bate('bombo', e, 11, '9. .. .. 9. .. .. 9. .. .. .. 9. ..', 1); b.bate('caj', e, 11, '9. .. .. 9. .. .. 9. .. .. .. 9. ..', 1); b.acordes('trns', e, 11, '0 Am 3 G 6 F 10 E', .7, 45, 64)
    # 24-25 and she is alone again
    e += 12; b.tempo(e - 1, 166); b.tempo(e + 12, 142); b.tempo(e + 22, 104); b.mel(e, E1[0], .82); b.mel(e + 12, 'A4:1.5 C5:.5 B4:1 A4:1 G#4:1 F4:1 E4:5', .75); b.acomp('gtr', e, 12, E1[1], SUAVE, .6, -.32); b.acomp('gtr', e + 12, 10, '0 Am 4 F 6 E', '6. 32 12 5. 6. 32 6. 32 12 3.', .5, -.32); b.bajo('cb', e, 24, seg('0 Am 3 G 6 F 10 E', '0 Am 4 F 6 E'), .4, 1); b.acordes('ooh', e, 23, seg('0 Am 3 G 6 F 10 E', '0 Am 4 F 6 E'), .4, 52, 69); b.toca('gtr', e + 23, 'Eb', 'P', .6, -.2); b.toca('gtr', e + 23.6, 'E', 'd', .7, -.2); b.nota('bell', e + 23, 64, 10, .45)
    return b, dict(gtr=-2.5, gtr2=-7, lead=0, perc=-7, palm=-10, bajo=-6, tamb=-6, orq=-4, metal=-6, solo=-4, org=-13, coro=-7, camp=-16)


MEDIO = {9, 10, 0, 1, 2, 4, 5, 7}   # the scale of the pieces por medio, on A


def sube(ch, d=dict(Am='Dm', G='C', Eb='A', E='A', F='Bb', Dm='Gm', FE='Bb', E9='A', C='F', Em='Am')): return [(q, d[c]) for q, c in (chords(ch) if isinstance(ch, str) else ch)]


def afiladores():
    """The pursuit. Buleria por medio, fast: the grinder's whistle and his wheel after Espe, who runs with her own tune; at the end a step higher."""
    b = Banda('afiladores', 250); b.secs = 160; b.esc = MEDIO; b.tono = 9; R1, R2 = RUEDA; F = FALSETA; TON = '0 A 3 Bb 6 C7 8 Bb 10 A'; c = lambda n: 12 * n
    def base(a, n, ch, k=1.0, pal=4, metal=False, cas=True):
        o = c(a); b.acomp('gtr', o, 12 * n, ch, BUL, .86 * k, -.36); b.palmas(o, 12 * n, PAL, .85 * k, n=pal); b.bate('caj', o, 12 * n, CJB, .95 * k); b.bate('cas_', o, 12 * n, CJS, .8 * k); b.bajo('cbp', o, 12 * n, ch, .85, 1, 'R..R..R.R.R.'); b.bajo('cels', o, 12 * n, ch, .78 * k, 2, OST, 2)
        if cas: b.bate('cas', o, 12 * n, '7. .. .. 7. .. .. 5. .. 7. .. 7. .r', .6 * k)
        if metal: b.bajo('trns', o, 12 * n, ch, .8, 2, 'R..R..R.R.R.'); b.acordes('hrn', o, 12 * n, ch, .5, 50, 67); b.bate('bombo', o, 12 * n, '9. .. .. 8. .. .. 7. .. 7. .. 9. ..', .85); b.bate('ronco', o, 12 * n, '7. .4 44 7. .4 44 7. 44 7. 44 7r rr', .7)
    # 0-2  the whistle, and the hands begin
    b.seccion('chi', 0, CHIFLO, .8); b.golpe('yun', 0, .6); b.golpe('yun', 6, .5); b.seccion('chi', 6, CHIFLO, .5, up=-2); b.acordes('celt', 0, 12, '0 A 6 Bb', .5, 45, 60, how='cresc'); b.bate('caja', 6, 6, '.. .. rr rr rr rr', .7)
    base(1, 2, seg(TON, TON), .9, 3, cas=False); b.seccion('chi', c(2) + 6, CHIFLO, .5)
    # 3-4  the wheel
    ch = seg(R1[1], R2[1]); base(3, 2, ch); b.mel(c(3), R1[0], .95); b.mel(c(4), R2[0], .95); b.seccion('rec', c(4), R2[0], .55)
    # 5-8  she runs
    L = [ESPE[0], ESPE[1], PUERTA[2], PUERTA[3]]; ch = sube(seg(*[x[1] for x in L])); base(5, 4, ch)
    for i, (t, _) in enumerate(L): (b.mel(c(5 + i), t, .98, up=5, how='ter' if i == 0 else '') if i < 2 else b.seccion('obo', c(5 + i), t, .7, up=5)); b.seccion('vln', c(5 + i), t, .55 + .08 * i, up=5, n=2)
    b.acordes('vla', c(5), 48, ch, .45, 52, 70); b.seccion('chi', c(8) + 7, CHIFLO, .55)
    # 9-10  the wheel, low, with the brass
    ch = seg(R1[1], R2[1]); base(9, 2, ch, metal=True); b.seccion('fag cel trn', c(9), R1[0], .75, up=-12); b.seccion('fag cel trn', c(10), R2[0], .75, up=-12); b.acordes('vlt', c(9), 24, ch, .5, 64, 80)
    # 11-14  the Office behind them: a long line of trombones over which the guitar flies
    H = [('A3:3 A#3:3 C4:4 A#3:2', '0 A 3 Bb 6 C7 10 Bb'), ('A3:3 G3:3 A3:6', '0 A 3 Gm 6 A'), ('D4:3 C4:3 A#3:4 C4:2', '0 Dm 3 C 6 Bb 10 C'), ('A3:12', '0 A 3 Bb 6 C7 8 Bb 10 A')]; ch = seg(*[x[1] for x in H]); base(11, 4, ch, .95, metal=True)
    for i, (t, _) in enumerate(H): b.seccion('trn', c(11 + i), t, .85, n=2); b.seccion('aah', c(11 + i), t, .7); b.seccion('cel', c(11 + i), t, .6)
    b.mel(c(11), F[0][0], .95, up=5); b.mel(c(12), R2[0], .9); b.mel(c(13), F[1][0], .95, up=5); b.mel(c(14), F[0][0], .95, up=5)
    # 15  stop: the whistle alone
    b.acomp('gtr', c(15), 12, TON, 'R. .. .. R. .. .. R. .. R. .. R. -.', .95, -.36); b.palmas(c(15), 11, '9. .. .. 9. .. .. 9. .. 9. .. 9. ..', 1, n=5); b.bate('bombo', c(15), 11, '9. .. .. 9. .. .. 9. .. 9. .. 9. ..', 1); b.bate('yun', c(15), 11, '.. .. .. 7. .. .. .. .. .. .. 8. ..', .8); b.seccion('chi', c(15) + 3.5, CHIFLO, .85)
    # 16-17  the wheel again, everybody clapping
    ch = seg(R1[1], R2[1]); base(16, 2, ch, 1.05, 5, True); b.mel(c(16), R1[0], 1, how='ter'); b.mel(c(17), R2[0], 1); b.seccion('vln', c(16), R1[0], .7, up=12); b.seccion('vln rec', c(17), R2[0], .7)
    # 18-23  a fret higher
    b.tr = 1; L = [ESPE[0], ESPE[1], PUERTA[2], PUERTA[3], ESPE[0], ESPE[1]]; ch = sube(seg(*[x[1] for x in L])); base(18, 6, ch, 1.1, 5, True); b.golpe('plato', c(18), .9); b.golpe('plato', c(22), .9)
    for i, (t, _) in enumerate(L): (b.seccion('tpt', c(18 + i), t, .85, up=5, n=3, third=-2) if i not in (2, 3) else b.seccion('hrn', c(18 + i), t, .8, up=-7, n=2)); b.seccion('vln', c(18 + i), t, .8, up=17 if i not in (2, 3) else 5, n=2); b.seccion('aah', c(18 + i), t, .7, up=5 if i not in (2, 3) else -7); b.mel(c(18 + i), t, .9, up=5, how='trem' if i in (2, 3) else '')
    b.acordes('trn', c(18), 72, ch, .55, 46, 63); b.bajo('tub cb', c(18), 72, ch, .7, 1)
    # 24-25  the last corner
    b.acomp('gtr', c(24), 24, seg(TON, '0 A 3 Bb 6 A'), 'R. du R. R. du R. R. du R. du R. R.', 1, -.36); b.mel(c(24), F[0][0], 1, up=5); b.palmas(c(24), 19, PAL, 1, n=5); b.bate('caj', c(24), 19, CJB, 1); b.bate('bombo', c(24), 19, '9. .. .. 9. .. .. 9. .. 9. .. 9. ..', 1); b.bate('ronco', c(24), 18, '7r rr rr', .7); b.bajo('cels', c(24), 18, seg(TON, '0 A 3 Bb 6 A'), .8, 2, OST, 2)
    b.acordes('trns hrn', c(25), 6.5, '0 A 3 Bb 6 A', .8, 46, 65); b.seccion('chi', c(25) + 1, CHIFLO, .8); b.golpe('yun', c(25) + 6, 1); b.toca('gtr', c(25) + 6, 'A', 'R', 1, -.3); b.nota('bell', c(25) + 6, 69, 10, .5); b.toca('gtr', c(25) + 6.6, 'A', '-', 1, 0) if False else None; b.fin(c(25) + 8)
    return b, dict(gtr=-2, lead=0, gtr2=-7, perc=-5.5, palm=-8, bajo=-6, tamb=-6, orq=-4.5, metal=-5.5, solo=-5, coro=-9, camp=-16)


def oficio():
    """The paso of the Holy Office. A slow march that comes up the street: hoarse drums, cornets in thirds, the guitar under it all the way; in the middle, fray Lucero's courtesy."""
    b = Banda('oficio', 88); b.secs = 160; P = PASO; ARP = '6.32 1232 5.32 1232'; RAS = 'P.du D.du x.du D.uu'; BO = '9... ...5 7... ..5.'; RO = '7..4 5.44 7..4 5rrr'
    def tamb(o, n, k=1.0): b.bate('bombo', o, n, BO, .95 * k, 4); b.bate('ronco', o, n, RO, .85 * k, 4); b.bate('caja', o, n, '...3 6..3 ...3 6.55', .5 * k, 4)
    tamb(0, 8, .65); b.nota('bell', 0, 64, 8, .5); b.seccion('aah', 0, 'E3:8', .5); b.seccion('aah', 0, 'B3:8', .4); b.bajo('cb', 0, 8, '0 E', .5, 1); b.acomp('gtr', 4, 4, '0 E', ARP, .6, -.3, sub=4)
    # the guitar and the horn, far off
    tamb(8, 16, .7); b.acomp('gtr', 8, 16, P[0][1], ARP, .74, -.3, sub=4); b.seccion('hrn', 8, P[0][0], .6, n=2); b.bajo('cb', 8, 16, P[0][1], .55, 1); b.acordes('cel', 8, 16, P[0][1], .4, 45, 62)
    # the cornets
    for i, (k, o) in enumerate(((0, 24), (1, 40), (2, 56))):
        t, ch = P[k]; tamb(o, 16, .85 + .05 * i); b.acomp('gtr', o, 16, ch, ARP if i < 2 else RAS, .8, -.34, sub=4); b.acomp('gtr2', o, 16, ch, '..1. ..2. ..1. ..3.', .5, .42, sub=4) if i < 2 else b.acomp('gtr2', o, 16, ch, 'R... ..du R... ..du', .6, .42, sub=4)
        b.seccion('tpt', o, t, .74 + .06 * i, n=3, third=-2); b.acordes('trn', o, 16, ch, .5 + .05 * i, 45, 62); b.bajo('tub cb', o, 16, ch, .66, 1); b.bajo('tubs', o, 16, ch, .5, 1, 'R.r.q.r.', 1); b.acordes('cel vla', o, 16, ch, .4, 48, 68)
        if i == 2: b.seccion('aah', o, t, .7); b.golpe('plato', o, .6)
    # Lucero: the drums fall silent; he is very polite
    for i, (t, ch) in enumerate(LUCERO):
        o = 72 + 16 * i; b.acomp('gtr', o, 16, ch, '6.32 1.32 5.32 1.32', .66, -.3, sub=4); b.seccion('hrn', o, t, .62, up=-12); b.seccion('clv', o, t, .5); b.seccion('aah', o, t, .5 + .15 * i, up=-12); b.acordes('org', o, 16, ch, .42, 52, 69); b.bajo('ped', o, 16, ch, .7, 2); b.bate('bombo', o, 16, '6... .... .... ....', .6, 4); b.acordes('celt', o, 16, ch, .3 + .1 * i, 45, 60); b.nota('bell', o, 64, 8, .4)
    b.bate('caja', 100, 4, 'rrrr', .8, 1); b.golpe('susp', 100, .5)
    # the saeta: one cornet, and the guitar striking
    t, ch = P[3]; b.bate('bombo', 104, 16, '9... .... 7... ....', .9, 4); b.seccion('tpt', 104, t, .9); b.acomp('gtr', 104, 16, ch, 'R..u d.du D..u d.xu', .86, -.34, sub=4); b.acordes('vlt', 104, 16, ch, .45, 60, 78); b.bajo('cb', 104, 16, ch, .7, 1); b.acordes('aah', 104, 16, ch, .5, 52, 68)
    # the whole paso passes in front
    for i, (k, o) in enumerate(((4, 120), (1, 136), (2, 152))):
        t, ch = P[k]; tamb(o, 16, 1.05); b.golpe('plato', o, .8); b.seccion('tpt', o, t, .9, n=4, third=-2); b.seccion('vln', o, t, .8, up=12, n=2); b.seccion('aah', o, t, .85); b.seccion('hrn', o, t, .7, up=-12, n=2); b.acordes('trn', o, 16, ch, .65, 45, 62); b.bajo('tub cb', o, 16, ch, .8, 1); b.bajo('tubs', o, 16, ch, .6, 1, 'R.r.q.r.', 1); b.acomp('gtr', o, 16, ch, RAS, .95, -.36, sub=4); b.acomp('gtr2', o, 16, ch, 'R..u d.du R..u d.uu', .75, .42, sub=4); b.acordes('orgf', o, 16, ch, .5, 48, 67); b.bajo('cels', o, 16, ch, .7, 2, 'R.rr r.rr R.rr r.rb', 4); b.bate('cas', o, 16, '6... 6.6r 6... 6.6r', .5, 4)
    # and turns the corner
    b.tempo(166, 88); b.tempo(180, 72); tamb(168, 4, .7); b.bate('bombo', 172, 8, '7... .... 5... ....', .8, 4); b.seccion('hrn', 168, 'B4:3 A4:1 F4:3 E4:5', .5, up=-12); b.acomp('gtr', 168, 12, '0 Em 4 FE 7 E', ARP, .6, -.3, sub=4); b.acordes('aah', 168, 12, '0 Em 4 FE 7 E', .45, 50, 66); b.bajo('cb', 168, 12, '0 E', .5, 1); b.nota('bell', 175, 64, 8, .5); b.toca('gtr', 180, 'E', 'D', .55, -.3); b.fin(182)
    return b, dict(gtr=0, gtr2=-5, lead=0, tamb=-3.5, orq=-5, metal=-1.5, solo=-9, org=-9, coro=-5, camp=-14, perc=-12)


def jueves():
    """The market of Below. Tangos: Candao's padlocks, Paqui, la Remedios' three knocks, the crocodile, Espe among the stalls and Madeja behind her."""
    b = Banda('jueves', 124); b.secs = 170; b.esc = MEDIO; b.tono = 9; TON = '0 A 4 Bb 6 A'; PT = '.4 9. 9. 95'; CB = '9... ..6. 9... ....'; CS = '.... 8..4 .... 8.44'
    def base(o, n, ch, k=1.0, pat=TAN, pal=3, bajo=True): b.acomp('gtr', o, n, ch, pat, .82 * k, -.35, sub=4); b.palmas(o, n, PT, .8 * k, n=pal); b.bate('caj', o, n, CB, .9 * k, 4); b.bate('cas_', o, n, CS, .72 * k, 4); (b.bajo('cbp', o, n, ch, .85 * k, 1, 'R..rq.r.', 2) if bajo else None)
    b.acomp('gtr', 0, 8, TON, TAN, .8, -.35, sub=4); b.palmas(4, 4, PT, .6, name='sorda')
    base(8, 8, TON, .85); b.bate('yun', 8, 8, '.... ..5. .... 5...', .35, 4)
    # el Candao and his padlocks
    t, ch = CANDAO; base(16, 16, [(q + 8 * i, c) for i in (0, 1) for q, c in chords(ch)]); b.bate('yun', 16, 16, '.... ..5. .... 5.3.', .5, 4); b.seccion('fags', 16, t, .9); b.seccion('fags', 24, t, .9); b.seccion('celp', 16, t, .7, up=0); b.seccion('celp', 24, t, .7); b.mel(24, 'r:3 E5:.25 F5:.25 E5:.25 D5:.25 r:2 C#5:.25 D5:.25 C#5:.25 A#4:.25 A4:1', .8)
    # la Paqui
    for i, o in enumerate((32, 40, 48, 56)): t, ch = PAQUI[i % 2]; base(o, 8, ch, .95, TAN2); b.seccion('obo', o, t, .8); b.bate('cas', o, 8, '6..6 6.6r ..6. 6.6r', .6, 4); b.bate('pan', o, 8, '..5. ..5. ..5. ..5.', .5, 4); (b.seccion('vln', o, t, .62, third=-2) if i > 1 else b.acordes('ooh', o, 8, ch, .4, 57, 74)); b.acordes('vla cel', o, 8, ch, .36, 48, 68)
    # la Remedios: three knocks, and everything stops to hear them
    t, ch = REMEDIOS
    for o in (64, 72): b.mel(o, t, 1, how='oct'); [b.golpe(x, o + q, .95) for q in (0, 1, 2) for x in ('golpe', 'caj', 'bombo')]; b.acomp('gtr', o, 8, ch, 'D-.. D-.. D-.u D.du x.u. D.du D.u. R...', .8, -.35, sub=4); b.palmas(o + 4, 4, PT, .85); b.bate('caj', o + 4, 4, CB, .9, 4); b.bajo('cbp', o, 8, ch, .8, 1, 'R.r.r...R..rq.r.', 2)
    b.seccion('tpt', 72, t, .6, n=2)
    # el Lagarto: another country
    t, ch = LAGARTO
    for i, o in enumerate((80, 88)): b.acomp('gtr', o, 8, ch, '6.32 3.23 5.32 3.23', .7, -.35, sub=4); b.bate('dar', o, 8, '8..5 ..7. 8.5. 7.55', .75, 4); b.bate('marco', o, 8, '9... ..6. 9... ....', .7, 4); b.seccion('psp', o, t, .9, up=12); b.seccion('cla', o, t, .5 + .15 * i); b.bajo('cb', o, 8, ch, .6, 1); b.bate('crot', o, 8, '...5 .... ...5 ....', .4, 4); b.acordes('ooh', o, 8, ch, .45, 57, 72)
    # Espe between the stalls, then Madeja
    t, ch = ESPE_T
    for i, o in enumerate((96, 104)): base(o, 8, ch, 1, TAN2, 4); b.mel(o, t, 1, how='ter' if i else ''); b.acordes('vla cel', o, 8, ch, .4, 48, 69); b.bajo('cels', o, 8, ch, .6, 2, 'R.rr r.rr R.rr r.rb', 4)
    ch = '0 Dm 4 F 5 C 6 A 8 Dm 10 Gm 12 Bb 14 A'; base(112, 16, ch, .9, TAN2); b.seccion('vsolo', 112, 'r:.5 A4:.5 D5:.5 E5:1 F5:.5 E5:.5 D5:.5 A5:1 G5:.5 F5:.5 E5:2 r:.5 A5:.5 F5:.5 G5:1 A5:.5 A#5:1 A5:.5 G5:.5 F5:.5 D5:.5 E5:2', .85); b.arpa(112, 16, ch, .5); b.acordes('ooh', 112, 16, ch, .5, 55, 74)
    # the falseta
    fa = 'D5:.25 E5:.25 F5:.25 E5:.25 D5:.25 C5:.25 D5:.5 F5:.25 G5:.25 A5:.25 G5:.25 F5:.25 E5:.25 D5:.5 D5:.25 C5:.25 A#4:.25 D5:.25 C5:.25 A#4:.25 A4:.25 G4:.25 A4:.25 A#4:.25 C#5:.25 D5:.25 C#5:.25 A#4:.25 A4:.5'; ch = '0 Dm 4 Bb 6 A 8 Dm 12 Bb 14 A'; base(128, 16, ch, 1, TAN, 4); b.mel(128, fa, .95); b.mel(136, fa, .95, how='ter'); b.bate('cas', 128, 16, '6..6 6.6r ..6. 6.6r', .6, 4)
    # everybody at once: Paqui on top, Candao below, Espe in the middle
    cd = 'D3:.75 D3:.25 F3:.5 G3:.5 A3:.75 A#3:.25 A3:.5 r:.5 D3:.75 D3:.25 C#3:.5 A#2:.5 A2:1 r:1'
    for i, o in enumerate((144, 152, 160, 168)):
        a = i % 2 == 0; t, ch = PAQUI[0] if a else ESPE_T; base(o, 8, ch, 1.1, TAN2, 5); b.seccion('fags', o, cd, .9); b.seccion('cel trn', o, cd, .6); b.bate('yun', o, 8, '.... ..5. .... 5.3.', .5, 4); b.bate('cas', o, 8, '6..6 6.6r ..6. 6.6r', .65, 4); b.bate('pan', o, 8, '..6. ..6. ..6. ..66', .6, 4); b.bate('bombo', o, 8, '9... .... 7... ....', .7, 4)
        b.seccion('obo rec' if a else 'tpt', o, t, .8, third=None if a else -2, n=1 if a else 2); b.seccion('vln', o, t, .75, up=0 if a else 12, n=2); b.mel(o, t, .9); b.acordes('aah', o, 8, ch, .5, 52, 69); b.acordes('hrn', o, 8, ch, .5, 50, 66)
    # three knocks, good night
    b.mel(176, 'A4:1! A4:1! A4:1!', 1, how='oct'); [b.golpe(x, 176 + q, 1) for q in (0, 1, 2) for x in ('golpe', 'caj', 'bombo', 'palma')]; b.acomp('gtr', 176, 4, '0 A', 'D-.. D-.. D-.. ....', .9, -.35, sub=4); b.toca('gtr', 179.5, 'Bb', 'd', .6, -.3); b.toca('gtr', 180, 'A', 'R', .95, -.3); b.golpe('yun', 180, .6); b.bajo('cbp', 180, 2, '0 A', .9, 1); b.fin(182)
    return b, dict(gtr=-1.5, gtr2=-7, lead=0, perc=-5.5, palm=-8, bajo=-5, tamb=-8, orq=-6, metal=-8, solo=-3.5, coro=-10, camp=-16)


def hilo():
    """The thread. Madeja's violin and Espe's guitar: one says it, the other answers, and by the middle they are walking together."""
    b = Banda('hilo', 138); b.secs = 170; M, P = MADEJA, PUERTA; ARP = '632123 532123 632123 532123'; c = lambda n: 12 * n; I = '0 Am 3 Em 6 F 9 E'
    b.acomp('gtr', 0, 24, seg(I, I), ARP, .74, -.3); b.arpa(12, 12, I, .45); b.bajo('cb', 12, 12, I, .45, 1); b.nota('bell', 0, 64, 12, .35)
    ch = seg(*[x[1] for x in M]); b.acomp('gtr', c(2), 48, ch, ARP, .74, -.3); b.acordes('cel vla', c(2), 48, ch, .4, 48, 67); b.bajo('cb', c(2), 48, ch, .5, 1); b.arpa(c(4), 24, [(q - 24, x) for q, x in ch if q >= 24], .5)
    for i, (t, _) in enumerate(M): b.seccion('vsolo', c(2 + i), t, .8)
    ch = seg(ESPE[0][1], ESPE[1][1]); b.acomp('gtr', c(6), 24, ch, ARP, .7, -.3); b.mel(c(6), ESPE[0][0], .95); b.mel(c(7), ESPE[1][0], .95); b.acordes('ooh', c(6), 24, ch, .55, 52, 70); b.bajo('cbp', c(6), 24, ch, .75, 1); b.palmas(c(6), 24, SOR, .5, name='sorda')
    # walking
    ch = seg(*[x[1] for x in M]); o = c(8); b.acomp('gtr', o, 48, ch, SOL, .78, -.34); b.acomp('gtr2', o, 48, ch, ARP, .55, .42); b.palmas(o, 48, SOR, .7, name='sorda'); b.bate('caj', o, 48, CJB, .75); b.bate('cas_', o, 48, CJS, .5); b.bajo('cbp', o, 48, ch, .85, 1); b.bajo('cels', o, 48, ch, .5, 2, OST, 2); b.acordes('vla', o, 48, ch, .4, 52, 69); b.arpa(o, 48, ch, .45)
    for i, (t, _) in enumerate(M): b.seccion('vsolo', o + 12 * i, t, .85); b.seccion('vln', o + 12 * i, t, .6, n=2); (b.mel(o + 12 * i + 9.5, 'E5:.5 D5:.5 C5:.5 B4:.5 A4:.5', .7) if i % 2 == 0 else None)
    # the door, the two of them
    ch = seg(*[x[1] for x in P]); o = c(12); b.acomp('gtr', o, 48, ch, BUL, .82, -.34); b.acomp('gtr2', o, 48, ch, ARP, .6, .42); b.palmas(o, 48, PAL, .7); b.bate('caj', o, 48, CJB, .9); b.bate('cas_', o, 48, CJS, .7); b.bajo('cbp cb', o, 48, ch, .8, 1); b.acordes('vla cel', o, 48, ch, .5, 48, 68); b.acordes('ooh', o, 48, ch, .6, 55, 74)
    for i, (t, _) in enumerate(P): b.seccion('vsolo', o + 12 * i, t, .9); b.mel(o + 12 * i, t, .85, up=-12 if i < 2 else 0, how='' if i < 2 else 'ter'); b.seccion('vln', o + 12 * i, t, .65, n=2); b.seccion('hrn', o + 12 * i, t, .55, up=-12)
    # all the voices
    ch = seg(*[x[1] for x in M]); o = c(16); b.golpe('plato', o, .5); b.acomp('gtr', o, 48, ch, BUL, .9, -.34); b.acomp('gtr2', o, 48, ch, ARP, .65, .42); b.palmas(o, 48, PAL, .8, n=4); b.bate('caj', o, 48, CJB, 1); b.bate('cas_', o, 48, CJS, .8); b.bajo('cbp cb', o, 48, ch, .85, 1); b.bajo('cels', o, 48, ch, .66, 2, OST, 2); b.acordes('trn', o, 48, ch, .4, 45, 62); b.acordes('vla', o, 48, ch, .5, 52, 69); b.bate('bombo', o, 48, '8. .. .. 6. .. .. 6. .. 6. .. 7. ..', .7)
    for i, (t, _) in enumerate(M): b.seccion('vln', o + 12 * i, t, .85, up=12 if i != 2 else 0, n=2); b.seccion('aah', o + 12 * i, t, .8); b.seccion('vsolo', o + 12 * i, t, .8); b.seccion('hrn', o + 12 * i, t, .65, up=-12, n=2)
    # alone again, but not the same
    o = c(20); b.tempo(o, 138); b.tempo(o + 14, 126); b.tempo(o + 24, 92); I2 = seg('0 Am 3 Em 6 F 9 E', '0 F 3 E 6 A'); b.acomp('gtr', o, 22, I2, ARP, .62, -.3); b.seccion('vsolo', o, 'r:1 E4:1 A4:1 B4:3 C5:3 B4:3 A4:3 G#4:3', .6); b.seccion('vsolo', o + 18, 'E5:6', .42, how='dim'); b.mel(o + 6, 'r:.5 A4:.5 C5:1 B4:1 r:1 A4:1 C5:1 B4:.5 A4:.5 G#4:2 r:1 A4:4', .7); b.acordes('ooh', o, 24, I2, .4, 52, 68); b.bajo('cb', o, 24, I2, .4, 1); b.arpa(o + 18, 6, '0 A', .4); b.toca('gtr', o + 23, 'A', 'd', .6, -.3); b.fin(o + 25)
    return b, dict(gtr=-1.5, gtr2=-6, lead=0, perc=-8, palm=-11, bajo=-6, tamb=-9, orq=-4.5, metal=-9, solo=0, coro=-7, camp=-17)


def giralda():
    """La Giganta comes down the ramps. Fandango: her wide bronze steps on horns and bells, the wind in the strings, Espe two steps behind."""
    b = Banda('giralda', 178); b.secs = 150; G = GIGANTA; FAN = 'R.dudu Dududu'; FAN2 = 'D.dudu T.dudu'; c = lambda n: 12 * n; PF = '9. .5 .5 9. .5 95'; I = '0 Am 3 G 6 F 9 E'
    def base(a, n, ch, k=1.0, pal=3, pat=FAN): o = c(a); b.acomp('gtr', o, 12 * n, ch, pat, .84 * k, -.35); b.palmas(o, 12 * n, PF, .75 * k, n=pal); b.bate('caj', o, 12 * n, '9. .. .5 7. .. ..', .9 * k); b.bate('cas_', o, 12 * n, '.. 4. 44 .. 6. 44', .7 * k); b.bate('cas', o, 12 * n, '6. 66 66 6. 6r 6.', .6 * k); b.bajo('cbp', o, 12 * n, ch, .85, 1, 'R.qR.q')
    [b.nota('bell', q, m, 9, v) for q, m, v in ((0, 64, .8), (6, 71, .6), (12, 64, .7), (15, 72, .5), (18, 71, .6))]; b.acomp('gtr', 6, 18, seg(I, I)[2:] and [(max(0, q - 6), x) for q, x in seg(I, I) if q >= 6], FAN, .74, -.35); b.acordes('vlt', 0, 24, '0 Em 12 Am 18 FE 21 E', .4, 64, 80, how='cresc')
    ch = seg(I, I); base(2, 2, ch, .9); b.acomp('gtr2', c(2), 24, ch, '.. .u .u .. .u .u', .5, .42)
    ch = seg(*[x[1] for x in G])
    for r, (a, w) in enumerate(((4, 'hrn'), (12, 'hrn tpt'), (20, 'hrn tpt'))):
        base(a, 4, ch, .9 + .08 * r, 3 + r); b.bajo('cb', c(a), 48, ch, .6, 1); b.acordes('vla cel', c(a), 48, ch, .42, 48, 69); b.acordes('ooh' if r < 2 else 'aah', c(a), 48, ch, .55, 55, 74); b.bajo('cels', c(a), 48, ch, .55 + .1 * r, 2, 'R.rrrrR.rrrb', 2) if r else None
        for i, (t, _) in enumerate(G):
            b.seccion(w, c(a + i), t, .8 + .05 * r, n=1 + (r > 0), up=0); b.seccion('vln', c(a + i), t, .6 + .1 * r, up=12 if r else 0, n=2)
            [b.nota('bell', c(a + i) + q, m if m <= 76 else m - 12, 8, .45 + .1 * r) for q, m, d, _ in tune(t)[0] if d >= 3]
            if r == 2: b.seccion('trn', c(a + i), t, .7, up=-12, n=2); b.seccion('aah', c(a + i), t, .7); b.golpe('plato', c(a + i), .7 if i % 2 == 0 else .4)
        if r == 2: b.bate('bombo', c(a), 48, '9. .. .. 7. .. ..', .9); b.bate('ronco', c(a), 48, '7. .4 44 7. 44 rr', .7); b.bajo('tub', c(a), 48, ch, .7, 1); b.acordes('orgf', c(a), 48, ch, .5, 48, 67)
    L = [ESPE[0], ESPE[1], FALSETA[0], FALSETA[1]]; ch = seg(*[x[1] for x in L]); base(8, 4, ch, .95, 3, FAN2); [b.mel(c(8 + i), t, .95) for i, (t, _) in enumerate(L)]; b.acordes('vln', c(8), 48, ch, .35, 62, 79); b.acordes('cel', c(8), 48, ch, .4, 45, 62)
    ch = seg(*[x[1] for x in PUERTA]); base(16, 4, ch, 1); b.acordes('vla cel', c(16), 48, ch, .45, 48, 68); b.acordes('ooh', c(16), 48, ch, .5, 55, 74); b.bajo('cb', c(16), 48, ch, .6, 1); b.arpa(c(16), 48, ch, .45)
    for i, (t, _) in enumerate(PUERTA): b.seccion('flu obo', c(16 + i), t, .7, up=0); b.seccion('vln', c(16 + i), t, .7, n=2); b.mel(c(16 + i), t, .8, how='trem' if i > 1 else '')
    o = c(24); b.tempo(o, 178); b.tempo(o + 12, 150); b.tempo(o + 20, 110); b.acomp('gtr', o, 18, '0 Am 3 G 6 F 9 E 12 F 15 E', FAN, .8, -.35); b.seccion('hrn', o, 'E4:3 B4:3 E5:6 F4:3 E4:6', .6); [b.nota('bell', o + q, m, 10, .6) for q, m in ((0, 64), (3, 71), (6, 76), (12, 65), (15, 64))]; b.acordes('ooh', o, 20, '0 Am 3 G 6 F 9 E 12 F 15 E', .5, 52, 71); b.bajo('cb', o, 20, '0 Am 3 G 6 F 9 E 12 F 15 E', .5, 1); b.toca('gtr', o + 18, 'E', 'R', .8, -.3); b.fin(o + 21)
    return b, dict(gtr=-1.5, gtr2=-7, lead=0, perc=-6.5, palm=-9, bajo=-6, tamb=-7, orq=-5, metal=-4.5, solo=-5, org=-13, coro=-8, camp=-10)


PIEZAS = {k: v for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == __name__ and k not in ('seg', 'sube')}


UNA = {'cuelebre'}; COMPAS = dict(oficio=16, jueves=16)


def compone(P, n, vueltas=1):
    """A piece, once or twice round."""
    Banda.ahora = None; Banda.vueltas = vueltas = 1 if n in UNA else vueltas; b, lev = P[n](); k = COMPAS.get(n, 24)
    for v in range(vueltas):
        if v: Banda.ahora = b; P[n](); Banda.ahora = None
        if n in PIEZAS: [b.respira(q) for q in range(k, int(b.end) - k // 2, k)]
    return b, lev


def toca(P, lufs=dict(sigilo=-22.5, acecho=-22.5, afiladores=-16.5, furia=-16.5)):
    a = sys.argv[1:]; out = a[a.index('--out') + 1] if '--out' in a else 'out'; os.makedirs(out, exist_ok=True)
    for n in [x for x in a if x in P]:
        t = time.time(); b, lev = compone(P, n, 2 if '--juego' in a else 1); t1 = time.time()
        if '--seco' in a: print(f'{n}: {b.at(b.end):.0f} s long, {b.n} sounds, needs less than {b.secs}'); continue
        y = b.mezcla(lev, lufs.get(n, -17.0) - (2 if '--juego' in a and n not in ('sigilo', 'acecho') and n not in ('afiladores', 'furia') else 1 if '--juego' in a and n not in ('sigilo', 'acecho') else 0)); json.dump(b.marks, open(f'{out}/{n}.json', 'w')); sf.write(f'{out}/{n}.wav', y.astype(np.float32), SR, subtype='PCM_16'); print(f'{n}: {len(y) / SR:.0f} s, {b.n} sounds, {t1 - t:.0f}+{time.time() - t1:.0f} s, buses {b.niv}, peak {np.abs(y).max():.2f}')


if __name__ == '__main__': toca(PIEZAS)
