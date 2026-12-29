"""The compases, and `tramo`: a stretch of a piece at one of five levels, from a guitar on its own to everybody."""
import re
from banda import Banda, tune, chords
DEN = '7. .. .. 7. .. .. 5. .. 7. .. 7. .r'
PALO = dict(
    solea=dict(sub=2, suave=['6. 32 12 5. 32 12 6. 32 5. 32 6. 32', '6. 23 21 6. 23 21 5. 32 6. 32 5. 21'], medio=['P. du du R. du xu D. du Du du R. gu', 'P. 32 12 R. du xu P. du Du du R. gu'], fuerte=['D. du du R. du du Du du Du du D. x.', 'R. du du R. du xu D. du R. du R. xu'], dos=['.. .u .u R. .u .u D. .u D. .u R. ..', '6. 32 12 5. 32 12 6. 32 5. 32 T. ..'],
               pal='9. .5 .5 9. .5 .5 9. .5 9. .5 9. .5', sor='7. 4. 4. 7. 4. 4. 7. 4. 7. 4. 7. 4.', caj='9. .. .4 8. .. .. 6. .5 .. .. 8. ..', slap='.. .3 .3 .3 .. 5. .3 .3 7. .3 .. 4.', cas=DEN, bom='9. .. .. 8. .. .. 7. .. 7. .. 9. ..', ron='7. .4 44 7. .4 44 7. 44 7. 44 7r rr', ost='R. rr rr R. rr rr R. rr R. rr R. r.', bajo='R.. .. .R. .. .. R. .r R. .. R. ..'),
    buleria=dict(sub=2, suave=['D. du du D. du du D. du D. du D. x.'], medio=['D. du du R. du du Du du Du du D. x.'], fuerte=['D. du du R. du du Du du Du du D. x.', 'R. du du R. du xu D. du R. du R. xu'], dos=['.. .u .u R. .u .u D. .u D. .u R. ..'], pal='9. .5 .5 9. .5 .5 9. .5 9. .5 9. .5', sor='7. 4. 4. 7. 4. 4. 7. 4. 7. 4. 7. 4.', caj='9. .. .4 8. .. .. 6. .5 .. .. 8. ..', slap='.. .3 .3 .3 .. 5. .3 .3 7. .3 .. 4.', cas=DEN,
                 bom='9. .. .. 8. .. .. 7. .. 7. .. 9. ..', ron='7. .4 44 7. .4 44 7. 44 7. 44 7r rr', ost='R. rr rr R. rr rr R. rr R. rr R. r.', bajo='R. .. .. R. .. .. R. .. R. .. R. ..'),
    seguiriya=dict(sub=2, suave=['6. 32 5. 32 6. 32 12 6. 32 12 5. 32', '6. 21 6. 21 5. 32 12 6. 32 12 6. 32'], medio=['P. du P. du R. du du P. du xu R. gu', 'P. 32 P. 32 R. du du P. 32 xu R. gu'], fuerte=['R. du R. du R. du du R. du du R. xu', 'D. du D. du R. du xu D. du du R. xu'], dos=['.. .u .. .u R. .u .u D. .u .u R. ..', '6. 32 5. 32 6. 32 12 6. 32 12 T. ..'],
                   pal='9. .. 9. .. 9. .5 .5 9. .5 .5 9. .5', sor='7. 3. 7. 3. 7. 3. 3. 7. 3. 3. 7. 3.', caj='9. .. 7. .4 9. .. .. 7. .4 .. 8. ..', slap='.. .3 .. .3 .. 5. .3 .. .3 5. .. .4', cas='7. .. 7. .. 7. .5 .. 7. .5 .. 7. .r', bom='9. .. 7. .. 9. .. .. 8. .. .. 9. ..', ron='7. .4 7. .4 7. 44 .4 7. 44 .4 7. rr', ost='R. rr R. rr R. rr rb R. rr rb R. r.', bajo='R. .. R. .. R. .. .r R. .. .r R. ..'),
    fandango=dict(sub=2, suave=['6. 32 12 5. 32 12'], medio=['D. du du D. du xu', 'P. 32 12 R. du xu'], fuerte=['R. du du Du du du', 'D. du du T. du du'], dos=['.. .u .u .. .u .u'], pal='9. .5 .5 9. .5 95', sor='7. 4. 4. 7. 4. 4.', caj='9. .. .5 7. .. ..', slap='.. 4. 44 .. 6. 44', cas='6. 66 66 6. 6r 6.', bom='9. .. .. 7. .. ..', ron='7. .4 44 7. 44 rr', ost='R. rr rr R. rr rb', bajo='R. qR .q'),
    tangos=dict(sub=4, suave=['6.32 1232 5.32 1232', '6.32 3.12 5.32 3.12'], medio=['x.u. D.du D.u. D.du', 'P..u D.32 x.u3 D.32'], fuerte=['P..u D.du x.uD .uD.', 'x.uD R... D.u. D.du'], dos=['..1. ..2. ..1. ..3.', '.... R... ..u. D.du'], pal='..4. 9... 9... 9.5.', sor='5... 7... 7... 7.3.', caj='9... ..6. 9... ....', slap='.... 8..4 .... 8.44', cas='6..6 6.6r ..6. 6.6r', bom='9... .... 7... ....', ron='7..4 5.44 7..4 5.rr', ost='R.rr r.rr R.rr r.rb', bajo='R... ..r. q... r...'),
    marcha=dict(sub=4, suave=['6.32 1232 5.32 1232', '6321 2321 5321 2321'], medio=['P.32 1232 D.32 12du'], fuerte=['P.du D.du x.du D.uu', 'R..u d.du R..u d.uu'], dos=['..1. ..2. ..1. ..3.', 'R... ..du R... ..du'], pal='....', sor='5... .... 4... ....', caj='7... .... 5... ..3.', slap='.... 3... .... 3.3.', cas='6... 6.6r 6... 6.6r', bom='9... ...5 7... ..5.', ron='7..4 5.44 7..4 5rrr', ost='R.rr r.rr R.rr r.rb', bajo='R... .... q... ....'),
)


def voz(b, o, txt, spec, v):
    """'hrn-12x2', 'tpt/-2x3', 'lead:ter', 'vln+12': an instrument, how much higher, a second voice, how many players, how."""
    m = re.fullmatch(r'([a-z0-9_]+?)([+-]\d+)?(?:/(-?\d+))?(?:x(\d))?(?::(\w+))?(?:@([\d.]+))?', spec); n, up, th, k, how, g = m.groups(); v = v * float(g or 1); up = int(up or 0)
    if n in ('lead', 'gtr2'): b.mel(o, txt, v, who=n, pan=.1 if n == 'lead' else .4, up=up, how=how or '')
    else: b.seccion(n, o, txt, v, up=up, n=int(k or 1), third=int(th) if th else None)


def tramo(b, o, L, palo, nivel, voces, k=1.0, sin='', con='', var=0, up=0):
    """Lines one after the other, from beat o. voces: one list of players for all, or one for each line. sin: what is left out; con: what is added. Returns where it ends."""
    if b.vuelta % 2: nivel = min(3, nivel + 1) if nivel in (1, 2) else nivel; var += 1; sin = '' if nivel == 3 and sin in ('pal', 'sor') else sin
    P = PALO[palo]; q = o; ch = []; sub = P['sub']; S = set(sin.split()); C = set(con.split()); on = lambda x, l: x in C or (nivel >= l and x not in S)
    for i, (t, c) in enumerate(L):
        n = tune(t)[1]; ch += [(q - o + x, y) for x, y in chords(c)]; V = voces[i % len(voces)] if voces and isinstance(voces[0], (list, tuple)) else voces
        for s in V: voz(b, q, t, s, (.78 + .035 * nivel) * k)
        if on('plato', 4) and i % 2 == 0: b.golpe('plato', q, .7)
        q += n; b.respira(q)
    n = q - o; pick = lambda x: P[x][var % len(P[x])]
    if on('gtr', 0): b.acomp('gtr', o, n, ch, pick('suave' if nivel < 2 else 'medio' if nivel < 3 else 'fuerte'), (.68 + .055 * nivel) * k, -.34, sub=sub)
    if on('gtr2', 2): b.acomp('gtr2', o, n, ch, P['dos'][(var + (nivel < 3)) % len(P['dos'])], (.48 + .06 * nivel) * k, .42, sub=sub)
    if on('sor', 1) and nivel < 2 or 'sor' in C: b.palmas(o, n, P['sor'], .55 * k, sub, name='sorda')
    if on('pal', 2): b.palmas(o, n, P['pal'], (.55 + .1 * nivel) * k, sub, n=1 + nivel)
    if on('caj', 2): b.bate('caj', o, n, P['caj'], (.7 + .08 * nivel) * k, sub); b.bate('cas_', o, n, P['slap'], (.5 + .08 * nivel) * k, sub)
    if on('cas', 3): b.bate('cas', o, n, P['cas'], .55 * k, sub)
    if on('bom', 4): b.bate('bombo', o, n, P['bom'], .9 * k, sub)
    if on('ron', 4): b.bate('ronco', o, n, P['ron'], .72 * k, sub)
    if on('cb', 0) and nivel < 2 or 'cb' in C or nivel == 4: b.bajo('cb', o, n, ch, (.48 + .06 * nivel) * k, 1)
    if on('cbp', 1): b.bajo('cbp', o, n, ch, (.68 + .05 * nivel) * k, 1, P['bajo'], sub)
    if on('cel', 1): b.acordes('cel', o, n, ch, (.34 + .03 * nivel) * k, 45, 62)
    if on('vla', 2): b.acordes('vla', o, n, ch, (.34 + .04 * nivel) * k, 53, 70)
    if on('ooh', 2) and nivel < 4 or 'ooh' in C: b.acordes('ooh', o, n, ch, (.42 + .05 * nivel) * k, 54, 73)
    if on('ost', 3): b.bajo('cels', o, n, ch, (.4 + .09 * nivel) * k, 2, P['ost'], sub)
    if on('hrn', 3): b.acordes('hrn', o, n, ch, (.3 + .05 * nivel) * k, 50, 66)
    if on('trn', 4): b.acordes('trn', o, n, ch, .5 * k, 45, 62)
    if on('tub', 4): b.bajo('tub', o, n, ch, .66 * k, 1)
    if on('aah', 4): b.acordes('aah', o, n, ch, .55 * k, 51, 69, key='aah2')
    if on('orgf', 4) or 'orgf' in C: b.acordes('orgf', o, n, ch, .45 * k, 48, 67)
    if 'org' in C: b.acordes('org', o, n, ch, .45 * k, 52, 69); b.bajo('ped', o, n, ch, .7 * k, 2)
    if 'arpa' in C: b.arpa(o, n, ch, .5 * k)
    if 'yun' in C and nivel < 4:   # the anvil: only two of its blows, and softer when there are more people; it rings a lot
        w = re.sub('[1-8]', '.', P['pal']).replace('9', '6'); i = [j for j, x in enumerate(w) if x == '6'][:: 2 if nivel < 2 else 3]; b.bate('yun', o, n, ''.join('6' if j in i else ' ' if x == ' ' else '.' for j, x in enumerate(w)), (.42 - .06 * nivel) * k, sub)
    if 'dar' in C: b.bate('dar', o, n, '8..5 ..7. 8.5. 7.55' if sub == 4 else '8. .5 5. 7. .5 55', .7 * k, sub); b.bate('marco', o, n, '9... ..6. 9... ....' if sub == 4 else '9. .. .. 6. .. ..', .7 * k, sub)
    if 'trem' in C: b.acordes('vlt', o, n, ch, .4 * k, 64, 81)
    if 'celt' in C: b.acordes('celt', o, n, ch, .4 * k, 45, 60)
    if 'timbal' in C: b.bate('marco', o, n, P['bom'], .9 * k, sub)
    return q


def cierra(b, o, c, v=.7, bell=None, how='P'):
    """The last chord, let ring."""
    if b.vuelta < b.vueltas - 1: b.fin(o); return
    b.toca('gtr', o, c, how, v, -.3); b.toca('gtr', o + .8, c, 'd', v, -.3); b.bajo('cb', o, 3, [(0, c)], .45, 1); b.acordes('ooh', o, 3, [(0, c)], .35, 52, 69)
    if bell: b.nota('bell', o, bell, 9, .42)
    b.fin(o + 4)


def frena(b, o, n, bpm, a=.62):
    if b.vuelta < b.vueltas - 1: return
    b.tempo(o, bpm); b.tempo(o + n * .6, bpm * (1 + a) / 2 * 1.04); b.tempo(o + n, bpm * a)
