"""The short ones, by the same band: what is heard over whatever is playing when something happens (st_*), and the strings and drums of being looked for (tension1, tension2, pulse).
python golpes.py all --out DIR         they only use E, F and B, which every piece can carry"""
import json, os, sys, numpy as np, soundfile as sf
from banda import Banda, SR
Q = dict(gtr=-1, lead=0, perc=-5, palm=-8, bajo=-5, tamb=-5, orq=-4, metal=-7, solo=-4, org=-8, coro=-6, camp=-9)


def nueva(n, bpm, secs): Banda.ahora = None; Banda.vueltas = 1; b = Banda(n, bpm); b.secs = secs; b.tono = 4; return b


def st_reveal():      # what was behind: the bow slides up half a step and everybody looks
    b = nueva('st_reveal', 72, 14); b.seccion('cel', 0, 'E3:1 F3:1.2 B3:4.4', .8); b.seccion('celt', 1.2, 'E2:5', .55); b.seccion('vlt', 2.1, 'E5:3.6', .34); b.nota('ooh', 2.2, 59, 3.8, .5); b.nota('ooh', 2.2, 65, 3.8, .45); b.nota('bell', 2.2, 52, 6, .4); b.golpe('susp', 2.2, .35); b.toca('gtr', 2.2, 'FE', 'd', .5, -.2); b.fin(6); return b, -19


def st_key():      # it opens: three plucked notes and a small bell
    b = nueva('st_key', 100, 10); b.mel(0, 'B4:.5 E5:.5 G#5:.5 B5:.5 E6:3', .7, pan=.05); b.nota('crot' if 0 else 'arp', 2, 76, 3, .5); b.golpe('crot', 2, .28); b.nota('arp', 2.5, 83, 3, .4); b.nota('vln', 2, 71, 2.6, .22); b.fin(5); return b, -21


def st_shut():      # a gate: thumb, wood, and the lowest string left to ring
    b = nueva('st_shut', 75, 14); b.mel(0, 'A3:.5 G#3:.5 F3:1 E3:4', .95, how='pul'); b.golpe('bombo', 2, .9); b.golpe('golpe', 2, .95); b.golpe('yun', 2.02, .32); b.toca('gtr', 2, 'Eb', 'D', .8, -.3); b.nota('cb', 2, 28, 3.6, .7); b.nota('cel', 2, 40, 3.6, .5); b.nota('bell', 2, 40, 6, .35); b.fin(5.5); return b, -18.5


def st_seen():      # they have seen you
    b = nueva('st_seen', 120, 9); b.toca('gtr', .6, 'FE', 'R', 1.0, -.25); b.toca('gtr2', .6, 'FE', 'R', .9, .35); b.golpe('caj', .6, 1); b.golpe('cas_', .6, .9); [b.golpe('cas', .6 + i * .12, .7 - i * .05) for i in range(6)]; b.seccion('vls vlas cels', .6, 'F4:.25 E4:.25 F4:.5', .9); b.seccion('trns', .6, 'E3:.5 F3:.5', .8); b.nota('vlt', 1.4, 77, 1.8, .5, 'dim'); b.fin(3.4); return b, -18


def st_loss():      # a cello that comes down the stairs, and one chord
    b = nueva('st_loss', 63, 18); b.seccion('cel', 0, 'C4:2 B3:1 A3:1 G#3:1 F3:1 E3:4', .8); b.seccion('vla', 2, 'E4:2 D4:1 C4:1 B3:4', .4); b.acordes('ooh', 0, 10, '0 F 2 Am 4 Eb 6 E', .4, 52, 69); b.bajo('cb', 0, 10, '0 F 2 Am 4 E', .45, 1); b.toca('gtr', 6, 'E', 'd', .45, -.2); b.fin(10); return b, -20


def st_end():      # her last four notes, and the open strings
    b = nueva('st_end', 70, 16); b.mel(0, 'A4:1 G#4:.75 F4:.75 E4:4', .85, how='ter'); b.toca('gtr', 2.5, 'E', 'P', .7, -.3); b.toca('gtr', 2.9, 'E', 'd', .7, -.3); b.nota('cb', 2.5, 28, 4, .5); b.nota('cel', 2.5, 52, 4, .4); b.nota('vla', 2.5, 59, 4, .36); b.nota('ooh', 2.6, 64, 3.8, .36); b.nota('bell', 2.5, 64, 7, .34); b.fin(6.6); return b, -19


def st_joke():      # bassoon and a shrug
    b = nueva('st_joke', 143, 9); b.seccion('fags', 0, 'B3:.5 C4:.5 B3:.5 A3:.5 G#3:.5 F3:.5 E3:1', .8); b.mel(0, 'B4:.5 C5:.5 B4:.5 A4:.5 G#4:.5 F4:.5 E4:1', .6); b.toca('gtr', 4, 'E', 'x', .8, -.3); b.golpe('cas', 4, .6); b.golpe('cas', 4.25, .5); b.golpe('sorda', 4.5, .8); b.fin(5.5); return b, -21


def st_knock():      # three knuckles on wood; then a string answers from inside
    b = nueva('st_knock', 100, 11); [(b.golpe('golpe', i, .9), b.golpe('caj', i, .7), b.nota('cbp', i, 35, .8, .6)) for i in (0, 1, 2)]; b.mel(3.5, 'C5:.5 B4:.5 A4:.5 B4:2', .5); b.nota('ooh', 3.5, 54, 2.6, .24); b.fin(6.6); return b, -20


def tension1():      # somebody has stopped to listen
    b = nueva('tension1', 60, 40)
    for m, v, t, d in ((40, .5, 0, 13), (47, .36, 3, 12), (41, .36, 13, 7), (40, .46, 19, 11), (47, .32, 17, 12)): b.nota('celt', t, m, d, v)
    b.nota('cb', 0, 28, 29, .5); b.nota('ooh', 6, 52, 7, .3, 'cresc'); b.nota('ooh', 13, 53, 7, .34, 'dim'); [(b.golpe('marco', t, .5), b.golpe('marco', t + .42, .3)) for t in (2, 7, 12, 17, 22, 26)]; b.mel(9, 'E3:.5 F3:.5 E3:2', .3, how='pul'); b.mel(21, 'E3:.5 F3:.5 G#3:.5 F3:2', .3, how='pul'); b.fin(30); return b, -27


def tension2():      # and now is coming to look
    b = nueva('tension2', 60, 50)
    for n, m, v, t, d in (('vlt', 76, .3, 1, 11), ('vla', 59, .4, 0, 16), ('vla', 60, .32, 15, 6), ('vla', 59, .4, 20, 18), ('vlt', 77, .26, 13, 7), ('vlt', 76, .3, 21, 15), ('cel', 52, .4, 0, 38), ('ooh', 64, .28, 4, 9), ('ooh', 65, .3, 13, 7), ('ooh', 64, .28, 21, 14)): b.nota(n, t, m, d, v)
    b.bate('ronco', 0, 38, '4... ..3. 4... ...r', .34, 4); b.bate('sorda', 0, 38, '...3 ..4.', .4, 2); [[b.golpe('cas', t + i * .07, .2 + .03 * i) for i in range(7)] for t in (6, 14.5, 23, 31.5)]; b.fin(38); return b, -28


VU = 72      # beats of one turn of the pulse: six compases


def pulse():      # six turns of a dry bulería: hands, box and the bows' heels
    b = nueva('pulse', 200, 60); n = VU * 2 + 6
    b.palmas(0, n, '9. .5 .5 9. .5 .5 9. .5 9. .5 9. .5', .7, 2, name='sorda'); b.bate('caj', 0, n, '9. .. .4 8. .. .. 6. .5 .. .. 8. ..', .9, 2); b.bate('cas_', 0, n, '.. .3 .3 .3 .. 5. .3 .3 7. .3 .. 4.', .6, 2); b.bate('bombo', 0, n, '8. .. .. 7. .. .. 6. .. 6. .. 7. ..', .8, 2)
    b.bajo('cels', 0, n, '0 E', .62, 2, 'R. rr rr R. rr rb R. rr rb R. r.', 2); b.bajo('cbp', 0, n, '0 E', .7, 1, 'R. .. .. R. .. .. R. .. b. .. R. ..', 2); b.fin(n); return b, -25


TODO = [st_reveal, st_key, st_shut, st_seen, st_loss, st_end, st_joke, st_knock, tension1, tension2, pulse]
if __name__ == '__main__':
    a = sys.argv[1:]; out = a[a.index('--out') + 1] if '--out' in a else 'out'; os.makedirs(out, exist_ok=True)
    for f in TODO:
        n = f.__name__
        if n not in a and 'all' not in a: continue
        b, l = f(); y = b.mezcla(Q, l, wet=.8 if n[0] == 's' else .6 if n == 'pulse' else 1, tail=2.8, final=2.4)
        if n == 'pulse': i, k = int(b.at(VU) * SR), int((b.at(VU * 2) - b.at(VU)) * SR); y = y[i:i + k]      # its echo is already in it when it begins again
        elif n[0] == 't': k = int(b.at(b.end) * SR); y = y[:k].copy(); w = np.sin(np.linspace(0, np.pi / 2, 3 * SR)) ** 2; y[:3 * SR] *= w[:, None]; y[-3 * SR:] *= w[::-1, None]
        else:
            e = np.abs(y).max(1); on = np.nonzero(e > .004)[0]; i = max(0, on[0] - int(.012 * SR)); y = y[i:min(len(y), on[-1] + SR // 4)].copy(); w = np.cos(np.linspace(0, np.pi / 2, min(len(y), SR // 2))); y[-len(w):] *= w[:, None]
        sf.write(f'{out}/{n}.wav', y.astype(np.float32), SR, subtype='PCM_16'); print(f'{n}: {len(y) / SR:.1f} s, {b.n} sounds, peak {np.abs(y).max():.2f}, first sound at {np.argmax(np.abs(y).max(1) > .02) / SR:.3f} s', flush=True)
