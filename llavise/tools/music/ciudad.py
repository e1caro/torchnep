"""The places and scenes of the city, made with palos.tramo.   python ciudad.py <piece ...> --out DIR"""
from banda import Banda
from palos import tramo, cierra, frena
from temas import *
MEDIO = {9, 10, 0, 1, 2, 4, 5, 7}; GRANA = {11, 0, 2, 3, 4, 6, 7, 9}
N = dict(gtr=-1.5, gtr2=-6.5, lead=0, perc=-7, palm=-10, bajo=-6, tamb=-6, orq=-5, metal=-6, solo=-3.5, org=-10, coro=-7.5, camp=-15)
Q = lambda c, n=12: (f'r:{n}', c)
def nueva(name, bpm, secs, esc=None, tono=4): b = Banda(name, bpm); b.secs = secs; b.tono = tono; b.esc = esc or Banda.esc; return b


def solea():
    """The heat, twenty to four in the morning. A guitar that does not sleep; the city breathes round it."""
    b = nueva('solea', 152, 220); o = tramo(b, 0, [Q('0 Am 3 G 6 F 10 E')] * 2, 'solea', 0, []); o = tramo(b, o, ESPE, 'solea', 1, ['lead']); o = tramo(b, o, [FALSETA[0]], 'solea', 1, ['lead'], var=1); o = tramo(b, o, [ESPE[0], (PULGAR)], 'solea', 1, [['lead:ter'], ['lead:pul']])
    o = tramo(b, o, PUERTA, 'solea', 2, [['obo'], ['obo'], ['lead:trem', 'cla@.6'], ['lead:trem', 'cla@.6']], k=.92, sin='pal', con='sor'); o = tramo(b, o, [FALSETA[1], FALSETA[0]], 'solea', 2, ['lead'], var=1); o = tramo(b, o, ESPE, 'solea', 2, [['lead', 'vln+12@.6'], ['lead', 'vln+12@.6']]); o = tramo(b, o, [PULGAR, MADEJA[0], MADEJA[3]], 'solea', 1, [['lead:pul'], ['flu@.8'], ['flu@.8']], con='arpa')
    o = tramo(b, o, PUERTA, 'solea', 2, [['vln', 'lead'], ['vln', 'lead'], ['obo', 'vln'], ['obo', 'vln']]); frena(b, o, 24, 152); o = tramo(b, o, [ESPE[0], ESPE[1]], 'solea', 0, ['lead']); cierra(b, o, 'E', .6, 64); return b, N


def nadie():
    """Nobody hears her. Farruca: she walks fast among people who do not turn their heads."""
    b = nueva('nadie', 112, 220); A = NORTE; o = tramo(b, 0, [Q('0 Am 4 Em', 8)] * 2, 'tangos', 0, []); o = tramo(b, o, A, 'tangos', 1, ['lead']); o = tramo(b, o, A[:2], 'tangos', 2, [['lead:ter'], ['lead', 'cla@.6']], k=.9); o = tramo(b, o, A[2:], 'tangos', 2, [['obo'], ['obo', 'lead@.8']], var=1)
    m = [('r:1 E4:.5 A4:.5 B4:1.5 C5:.5 B4:.5 A4:.5 E5:2 D5:1', '0 Am 2 Em 4 Am 7 G'), ('C5:1 B4:.5 A4:.5 B4:1.5 G4:.5 A4:2 E4:2', '0 F 2 G 4 Am')]; o = tramo(b, o, m, 'tangos', 1, ['vsolo'], con='arpa ooh', k=.9); o = tramo(b, o, A, 'tangos', 3, [['lead', 'vln'], ['lead', 'vln'], ['obo', 'vln+12@.8'], ['obo', 'vln+12@.8']], k=.92, sin='hrn'); o = tramo(b, o, [Q('0 Dm 2 C 4 F 6 E', 8)], 'tangos', 1, [])
    o = tramo(b, o, m, 'tangos', 2, ['vsolo', 'flu-12@.6'], con='arpa'); o = tramo(b, o, A, 'tangos', 3, [['vln/-2x2', 'lead:trem'], ['vln/-2x2', 'lead:trem'], ['vln', 'hrn-12'], ['vln', 'lead']], var=1); frena(b, o, 16, 112); o = tramo(b, o, A[:1] + A[3:], 'tangos', 0, ['lead']); cierra(b, o, 'E', .55); return b, N


def abajo():
    """Seville of Below: the same streets with other people in them. Heavy solea, everybody's tunes heard round a corner."""
    b = nueva('abajo', 144, 240); o = tramo(b, 0, [Q('0 Eb 3 F 6 FE 8 F 10 E')] * 2, 'solea', 1, [], var=1); o = tramo(b, o, [PULGAR, PULGAR], 'solea', 2, [['lead:pul'], ['lead:pul', 'fag-12@.7']]); o = tramo(b, o, ESPE, 'solea', 2, [['lead'], ['lead', 'cel-12']]); o = tramo(b, o, MADEJA[:2], 'solea', 2, ['cla', 'flu@.6'], con='arpa', sin='pal')
    o = tramo(b, o, GIGANTA, 'solea', 3, [['hrn'], ['hrn'], ['hrn', 'vln'], ['hrn', 'vln']], k=.95); o = tramo(b, o, FALSETA, 'solea', 2, ['lead'], var=1); o = tramo(b, o, [ESPE[0], ESPE[1]], 'solea', 3, [['cel-12', 'trn-12@.7', 'lead'], ['cel-12', 'trn-12@.7', 'lead']]); o = tramo(b, o, [PUERTA[2], PUERTA[3]], 'solea', 1, ['obo'], con='ooh')
    o = tramo(b, o, [PULGAR, *ESPE, PUERTA[3]], 'solea', 4, [['trn-12', 'cel-12', 'lead:pul'], ['vln+12x2', 'lead:ter'], ['vln+12x2', 'lead'], ['vlnx2', 'hrn-12x2', 'lead:trem']], k=.95); frena(b, o, 24, 144); o = tramo(b, o, [PULGAR, ESPE[0]], 'solea', 0, [['lead:pul'], ['lead']]); cierra(b, o, 'E', .6, 64); return b, N


def hondo():
    """The street of Death, the Office's cellars. Seguiriya with the forge's anvil: five blows and nobody singing."""
    b = nueva('hondo', 150, 240); F = FRAGUA; b.bate('yun', 0, 12, '9. .. 7. .. 9. .. .. 8. .. .. 8. ..', .5); b.seccion('aah', 0, 'E3:12', .5); o = tramo(b, 12, [Q('0 Am 2 E 4 F 7 E 9 F 10 E')], 'seguiriya', 0, [], con='yun'); o = tramo(b, o, F[:2], 'seguiriya', 1, ['lead'], con='yun'); o = tramo(b, o, [F[0], F[3]], 'seguiriya', 2, [['cel-12', 'lead'], ['cel-12', 'lead']], sin='pal', con='sor yun')
    o = tramo(b, o, [F[1], F[2], F[1], F[3]], 'seguiriya', 2, [['cla'], ['cla', 'vla'], ['vla', 'hrn-12@.7'], ['vla', 'hrn-12@.7']], var=1); o = tramo(b, o, [F[0], F[0]], 'seguiriya', 1, ['lead:pul+0'.replace('+0', '')], con='yun celt'); o = tramo(b, o, F, 'seguiriya', 3, [['aah', 'trn-12'], ['aah', 'trn-12'], ['aah', 'vln', 'lead'], ['aah', 'vln', 'lead']], con='yun', sin='cas')
    o = tramo(b, o, [F[2], F[1]], 'seguiriya', 1, ['vsolo'], con='ooh'); o = tramo(b, o, F, 'seguiriya', 4, [['trnx2', 'vln+12x2', 'aah'], ['trnx2', 'vln+12x2', 'aah'], ['tpt/-2x2', 'aah', 'lead'], ['tpt/-2x2', 'aah', 'lead']], con='yun', var=1, k=.95); frena(b, o, 24, 150); o = tramo(b, o, [F[1], F[0]], 'seguiriya', 0, ['lead'], con='yun'); cierra(b, o, 'E', .6, 64); return b, {**N, 'perc': -8, 'coro': -5.5}


def banos():
    """The Baths. Water, a psaltery, the old woman with the lamp; and the crocodile's own country just behind the wall."""
    b = nueva('banos', 100, 240, MEDIO, 9); A = AGUA; o = tramo(b, 0, [Q('0 A 4 Bb 6 A', 8)] * 2, 'tangos', 0, [], con='arpa'); o = tramo(b, o, A, 'tangos', 1, ['lead'], con='arpa', sin='sor'); o = tramo(b, o, [LAGARTO], 'tangos', 1, ['psp+12', 'cla@.7'], con='dar ooh', sin='sor'); o = tramo(b, o, A, 'tangos', 2, [['lead:trem'], ['lead:trem'], ['cla', 'lead:trem']], con='dar arpa', sin='pal caj', k=.92)
    o = tramo(b, o, [LAGARTO, LAGARTO], 'tangos', 2, [['psp+12', 'fag'], ['psp+12', 'cla', 'vla@.7']], con='dar', sin='pal caj', var=1); o = tramo(b, o, A, 'tangos', 3, [['cla', 'vln'], ['obo', 'vln'], ['obo', 'vln']], con='dar arpa', sin='cas hrn pal'); m = [(' '.join(x for x in ['r:1 A4:.5 D5:.5 E5:1.5 F5:.5', 'E5:.5 D5:.5 A5:1.5 G5:.5 F5:1']), '0 Dm 2 A 4 Dm 7 F')]; o = tramo(b, o, m * 2, 'tangos', 1, [['vsolo'], ['vsolo', 'flu@.6']], con='arpa ooh', sin='sor')
    o = tramo(b, o, A + [LAGARTO], 'tangos', 3, [['lead:trem', 'vln+12@.7'], ['lead:trem', 'vln+12@.7'], ['lead:trem', 'vln@.9'], ['psp+12', 'hrn', 'cel']], con='dar arpa', sin='cas pal', var=1); frena(b, o, 16, 100); o = tramo(b, o, [A[0], A[2]], 'tangos', 0, [['lead'], ['cla@.8', 'lead@.7']], con='arpa'); cierra(b, o, 'A', .55); return b, {**N, 'solo': -4.5, 'perc': -8}


def claustro():
    """Santa Ines. The guitar has learned Maese's hymn, and the whole convent walks to it."""
    b = nueva('claustro', 104, 260); M = MAESE; o = tramo(b, 0, [Q('0 Am 4 F 8 Dm 12 E', 16)], 'marcha', 0, []); o = tramo(b, o, M[:2], 'marcha', 1, ['lead'], sin='sor'); o = tramo(b, o, [M[0]], 'marcha', 1, ['org'], con='org', sin='sor cbp'); o = tramo(b, o, [M[2], M[3]], 'marcha', 2, [['lead', 'cla@.6'], ['lead', 'obo@.7']], con='arpa', sin='pal')
    o = tramo(b, o, M[:2], 'marcha', 3, [['vln', 'lead:trem'], ['vln', 'hrn-12', 'lead:trem']], sin='cas pal', k=.92); o = tramo(b, o, [M[2]], 'marcha', 0, ['ooh'], con='ooh arpa'); o = tramo(b, o, [M[3], M[0], M[1], M[3]], 'marcha', 4, [['org', 'aah'], ['vln+12x2', 'aah', 'hrn-12'], ['vln+12x2', 'aah', 'hrn-12'], ['tptx2', 'vln+12x2', 'aah']], con='org', sin='ron pal', k=.92, var=1)
    frena(b, o, 32, 104); o = tramo(b, o, [M[0], M[3]], 'marcha', 0, [['lead'], ['lead', 'org@.5']], con='arpa'); cierra(b, o, 'Am', .55, 69); return b, {**N, 'org': -6, 'tamb': -10}


def triana():
    """Triana: clay, smoke, a boy who tosses a coin. Tangos, the whistle first."""
    b = nueva('triana', 128, 220); T = MONEDA; E = [(ESPE_T[0], '0 Dm 3 A 4 Bb 6 A')]; o = tramo(b, 0, [Q('0 C 4 G 6 C', 8)], 'tangos', 1, []); o = tramo(b, o, T, 'tangos', 2, [['rec'], ['rec']], k=.9); o = tramo(b, o, T, 'tangos', 2, [['rec', 'lead'], ['rec', 'lead']], con='yun', var=1); o = tramo(b, o, NORTE[2:], 'tangos', 2, ['lead:ter'], var=1); o = tramo(b, o, T, 'tangos', 3, [['flu', 'vln/-2'], ['flu', 'vln/-2']], con='yun')
    p = [('r:.5 G4:.5 C5:.5 E5:1.5 D5:.5 C5:.5 E5:1 F5:1 E5:.5 D5:.5 C5:1', '0 C 4 F 6 G 7 C'), ('r:.5 A4:.5 C5:.5 F5:1.5 E5:.5 D5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4:.5 G#4:.5 A4:1', '0 F 4 E 5 Am 6 E 7 Am')]; o = tramo(b, o, p, 'tangos', 3, [['vlnx2', 'obo'], ['vlnx2', 'obo']]); o = tramo(b, o, p, 'tangos', 3, [['vlnx2', 'hrn-12', 'lead'], ['vlnx2', 'hrn-12', 'lead']], var=1); o = tramo(b, o, NORTE, 'tangos', 2, [['lead'], ['lead', 'rec@.6'], ['cla'], ['cla', 'lead']], con='yun')
    o = tramo(b, o, T + p + T, 'tangos', 4, [['rec', 'tptx2', 'vln'], ['rec', 'tptx2', 'vln'], ['vln+12x2', 'hrn', 'lead'], ['vln+12x2', 'hrn', 'lead'], ['rec', 'tpt/-2x2', 'vln+12'], ['rec', 'tpt/-2x2', 'vln+12']], con='yun', sin='orgf ron', k=.95); frena(b, o, 16, 128); o = tramo(b, o, T, 'tangos', 1, [['rec@.8', 'lead@.8'], ['lead']]); cierra(b, o, 'Am', .6); return b, N


def mendigos():
    """The beggars' gates. Three knocks and somebody answers; every time, one more joins."""
    b = nueva('mendigos', 108, 220, GRANA, 11); G = GOLPES; I = '0 Bg 4 C 6 Bg'; [b.golpe(x, q, .9) for q in (0, 1, 2) for x in ('golpe', 'caj')]; o = tramo(b, 4, [Q(I, 8)], 'tangos', 0, []); o = tramo(b, o, G[:2], 'tangos', 1, ['lead']); o = tramo(b, o, [G[0], G[2]], 'tangos', 2, [['lead:oct'], ['lead']], sin='pal', con='sor'); o = tramo(b, o, [G[3], G[1]], 'tangos', 2, ['cla', 'lead@.7'], var=1)
    o = tramo(b, o, G, 'tangos', 3, [['fag', 'lead'], ['obo', 'vln'], ['fag', 'lead'], ['obo', 'vln']], sin='hrn'); o = tramo(b, o, [G[0]], 'tangos', 1, ['lead:oct']); o = tramo(b, o, [G[3], G[1], G[2]], 'tangos', 2, ['lead:trem'], con='arpa', k=.92); o = tramo(b, o, G + G[:2], 'tangos', 4, [['tpt/-2x2', 'aah', 'lead:oct'], ['vln+12x2', 'obo'], ['hrnx2', 'aah', 'vln'], ['vlnx2', 'obo', 'lead'], ['tpt/-2x3', 'aah', 'lead:oct'], ['vln+12x2', 'obo', 'lead']], sin='orgf', k=.95)
    for a in range(56, int(o), 8): pass
    frena(b, o, 16, 108); o = tramo(b, o, G[:2], 'tangos', 0, ['lead']); [b.golpe('golpe', o + q, .8) for q in (0, 1, 2)]; cierra(b, o + 3, 'Bg', .55); return b, N


def cuelebre():
    """The old serpent under the street, who came down from the north after the silver. Cellos and a flute; under them, the guitar, like water."""
    b = nueva('cuelebre', 92, 280); C = CUELEBRE; b.seccion('celt', 0, 'A2:8', .5); o = tramo(b, 0, [Q('0 Am 8 G 12 Am', 16)], 'marcha', 0, [], var=1); o = tramo(b, o, C[:2], 'marcha', 1, ['cel'], sin='sor cbp', con='celt', var=1); o = tramo(b, o, [C[0], C[2]], 'marcha', 1, [['flu+12', 'cel@.6'], ['flu+12', 'cel@.6']], con='arpa', sin='sor'); o = tramo(b, o, C, 'marcha', 3, [['celx2', 'hrn'], ['celx2', 'hrn'], ['vln+12', 'cel'], ['vln+12', 'cel', 'trn@.8']], sin='pal cas', con='timbal', k=.95)
    o = tramo(b, o, [C[0]], 'marcha', 0, ['lead+12:trem'], con='ooh'); o = tramo(b, o, C, 'marcha', 4, [['vln+12x2', 'aah', 'hrnx2'], ['vln+12x2', 'aah', 'hrnx2'], ['tpt+12x2', 'vln+12x2', 'aah'], ['trnx2', 'vln+12x2', 'aah']], sin='pal ron cas', con='timbal', var=1); frena(b, o, 32, 92); o = tramo(b, o, [C[0], C[3]], 'marcha', 0, [['flu+12'], ['cel', 'lead+12@.6']], con='arpa', var=1); cierra(b, o, 'Am', .55, 69); return b, {**N, 'orq': -3}


def juicio():
    """Fray Lucero gives his reasons. Harpsichord, a horn, a guitar that never raises its voice; the paso of the Office waits outside."""
    b = nueva('juicio', 88, 260); L = LUCERO; P = PASO; o = tramo(b, 0, [Q('0 Em 8 FE 12 E', 16)], 'marcha', 0, [], con='org'); o = tramo(b, o, L, 'marcha', 0, [['clv'], ['clv', 'lead@.7']], con='celt'); o = tramo(b, o, L, 'marcha', 1, [['hrn-12', 'clv'], ['hrn-12', 'clv', 'aah-12@.7']], con='ooh', sin='sor'); o = tramo(b, o, P[:2], 'marcha', 2, [['trn-12', 'lead'], ['trn-12', 'lead']], sin='pal', con='bom', k=.9)
    o = tramo(b, o, [L[0]], 'marcha', 0, ['vsolo@.8'], con='celt org'); o = tramo(b, o, [P[2], P[4]], 'marcha', 3, [['hrn-12x2', 'cel-12', 'aah-12'], ['vln', 'aah-12', 'trn-12']], sin='pal cas', con='bom ron', k=.9); o = tramo(b, o, L, 'marcha', 3, [['trn-12', 'aah-12', 'clv'], ['trn-12', 'aah', 'vln']], sin='pal cas caj', con='bom org', var=1, k=.95); frena(b, o, 16, 88); o = tramo(b, o, [L[0]], 'marcha', 0, ['clv', 'lead@.6'], con='celt'); cierra(b, o, 'E', .5, 64); return b, {**N, 'tamb': -9, 'org': -9, 'solo': -4}


def furia():
    """The serpent awake. Buleria of low brass, drums and running bows."""
    b = nueva('furia', 246, 170); X = [('E3:3 F3:3 E3:4 G3:2', '0 E 3 F 6 E 10 G'), ('F3:3 G3:3 F3:2 E3:4', '0 F 3 G 6 F 8 E'), ('A3:3 C4:3 B3:4 A3:1 G#3:1', '0 Am 3 F 6 E 10 E'), ('F3:3 E3:3 F3:2 E3:4', '0 F 3 E 6 F 8 E')]; T = '0 E 3 F 6 G 8 F 10 E'; o = tramo(b, 0, [Q(T)], 'buleria', 3, [], sin='ooh hrn cas gtr2', con='celt'); o = tramo(b, o, X, 'buleria', 4, [['trnx2', 'cel']], sin='orgf tub', con='timbal', k=.95); o = tramo(b, o, [ESPE[0], ESPE[1]], 'buleria', 3, [['lead:ter', 'vln+12'], ['lead', 'vln+12']])
    o = tramo(b, o, [FALSETA[0], FALSETA[1]], 'buleria', 3, ['lead'], sin='hrn', con='trem'); o = tramo(b, o, X, 'buleria', 4, [['trnx2', 'aah', 'tubs']], con='timbal', var=1); o = tramo(b, o, [PUERTA[2], PUERTA[3], FALSETA[0], ESPE[1]], 'buleria', 3, [['vlnx2', 'hrn-12'], ['vlnx2', 'hrn-12'], ['lead'], ['lead', 'vln+12']], con='trem', var=1); o = tramo(b, o, [Q(T)], 'buleria', 1, [], con='celt sor'); b.tr = 1; o = tramo(b, o, X + ESPE + X[:2], 'buleria', 4, [['trnx2', 'aah', 'vln+24@.0'.split('@')[0] if False else 'cel']] * 4 + [['tpt/-2x3', 'vln+12x2', 'aah'], ['tpt/-2x3', 'vln+12x2', 'aah']] + [['trnx3', 'aah', 'cel']] * 2, con='timbal', k=1.02)
    b.acomp('gtr', o, 4, [(0, 'E')], 'R...', .95, -.34); b.golpe('bombo', o, 1); b.golpe('plato', o, .8); b.acordes('trns hrn', o, 2, [(0, 'E')], .8, 45, 64); b.fin(o + 5); return b, {**N, 'tamb': -4.5, 'metal': -4, 'orq': -4}


def piedra():
    """A gate is shut. Espe's line said by the organ, the cellos and a bell; it walks, but it walks away."""
    b = nueva('piedra', 124, 240); o = tramo(b, 0, [ESPE[0]], 'solea', 0, ['org'], con='org', sin='gtr cb'); b.nota('bell', 0, 64, 12, .5); o = tramo(b, o, [PULGAR, PULGAR], 'solea', 1, [['lead:pul'], ['lead:pul', 'fag-12@.6']], sin='sor'); o = tramo(b, o, ESPE, 'solea', 1, ['cel-12'], con='ooh', sin='sor'); o = tramo(b, o, [PUERTA[2], PUERTA[3]], 'solea', 2, [['lead:trem'], ['lead:trem', 'vla']], sin='pal'); o = tramo(b, o, ESPE, 'solea', 3, [['hrn', 'cel-12'], ['hrn', 'cel-12', 'vln+12@.8']], sin='pal cas', con='org', k=.95)
    b.nota('bell', o, 64, 12, .5); o = tramo(b, o, [PULGAR], 'solea', 0, ['lead:pul']); o = tramo(b, o, [ESPE[0], ESPE[1], PUERTA[3]], 'solea', 4, [['org', 'aah', 'trn-12'], ['org', 'aah', 'trn-12'], ['vln+12x2', 'aah', 'hrn-12']], sin='pal cas ron', con='org', k=.92); frena(b, o, 12, 124); o = tramo(b, o, [ESPE[0]], 'solea', 0, ['lead']); cierra(b, o, 'E', .55, 64); return b, {**N, 'org': -5.5}


def adios():
    """August, and good morning. The thread and the door, in the light."""
    b = nueva('adios', 140, 240); o = tramo(b, 0, [Q('0 Am 3 Em 6 F 9 G')] * 2, 'fandango', 0, [], con='arpa'); o = tramo(b, o, MADEJA[:2], 'fandango', 1, ['vsolo'], con='arpa', sin='sor'); o = tramo(b, o, ESPE, 'fandango', 1, ['lead'], con='ooh'); o = tramo(b, o, PUERTA, 'fandango', 2, [['obo', 'lead@.7'], ['obo', 'lead@.7'], ['vln', 'flu'], ['vln', 'flu']], con='arpa'); o = tramo(b, o, MADEJA, 'fandango', 3, [['vsolo', 'vln'], ['vsolo', 'vln'], ['vln', 'hrn-12'], ['vln', 'lead:trem']], sin='cas', con='arpa')
    o = tramo(b, o, [ESPE[0]], 'fandango', 0, ['lead'], con='ooh'); o = tramo(b, o, PUERTA + MADEJA[2:], 'fandango', 4, [['vln+12x2', 'aah', 'hrn-12'], ['vln+12x2', 'aah', 'hrn-12'], ['tptx2', 'vln', 'lead:trem'], ['tptx2', 'vln', 'lead:trem'], ['vlnx2', 'aah', 'vsolo'], ['vlnx2', 'aah', 'vsolo']], sin='ron orgf', con='arpa', k=.92); frena(b, o, 24, 140); o = tramo(b, o, [MADEJA[0], ('A4:2 C5:1 B4:2 A4:1 C#5:3 E5:3', '0 Am 3 Em 5 G 6 A')], 'fandango', 0, [['vsolo@.8'], ['lead', 'vsolo@.5']], con='arpa'); cierra(b, o, 'A', .55, 69); return b, {**N, 'solo': -1.5, 'tamb': -9}


def final():
    """One minute to twelve. Every tune of the story comes in by its own door, and at the end they are one."""
    b = nueva('final', 160, 300); o = tramo(b, 0, [PULGAR], 'solea', 0, ['lead:pul']); [b.nota('bell', q, 64, 9, .5) for q in (0, 6)]; o = tramo(b, o, ESPE, 'solea', 1, ['lead']); o = tramo(b, o, [MADEJA[0], MADEJA[3]], 'solea', 2, ['vsolo'], con='arpa'); o = tramo(b, o, GIGANTA[:2], 'solea', 3, [['hrnx2', 'vln']]); b.tempo(o - 1, 160); b.tempo(o, 104)
    o = tramo(b, o, [MAESE[0]], 'marcha', 2, ['org', 'lead'], con='org', sin='pal'); b.tempo(o, 96); o = tramo(b, o, [PASO[1], PASO[4]], 'marcha', 4, [['tpt/-2x3', 'aah'], ['tpt/-2x3', 'aah', 'vln+12']], sin='pal', var=1, k=.95); o = tramo(b, o, [LUCERO[0]], 'marcha', 0, ['hrn-12', 'clv'], con='celt'); b.tempo(o - 1, 96); b.tempo(o, 164); o = tramo(b, o, [FALSETA[0], FALSETA[1]], 'solea', 3, ['lead'], sin='hrn'); o = tramo(b, o, PUERTA, 'solea', 3, [['vlnx2', 'obo'], ['vlnx2', 'obo'], ['vlnx2', 'hrn-12'], ['vlnx2', 'hrn-12']])
    o = tramo(b, o, [ESPE[0], ESPE[1], MADEJA[2], MADEJA[3], PUERTA[2], PUERTA[3], ESPE[0], ESPE[1]], 'solea', 4, [['tpt/-2x3', 'aah', 'vln+12x2'], ['tpt/-2x3', 'aah', 'vln+12x2'], ['vlnx2', 'vsolo', 'aah-12'], ['vln+12x2', 'vsolo', 'aah'], ['vln+12x2', 'hrn-12x2', 'lead:trem'], ['vln+12x2', 'hrn-12x2', 'lead:trem'], ['tpt/-2x4', 'aah', 'vln+12x2', 'lead'], ['tpt/-2x4', 'aah', 'vln+12x2', 'lead']], var=1, con='org'); frena(b, o, 24, 160); o = tramo(b, o, [ESPE[0], ('A4:2 C5:1 B4:2 A4:1 G#4:2 F4:1 E4:3', '0 Am 3 G 6 F 8 F 9 E')], 'solea', 0, ['lead']); cierra(b, o, 'E', .6, 64); return b, {**N, 'tamb': -5, 'metal': -4.5}


def sigilo():
    """Hold your breath. The guitar with the hand on the strings, bows that hardly touch; it walks on tiptoe, but it walks."""
    b = nueva('sigilo', 104, 260); T = ['0 E 8 F 12 E', '0 E 4 FE 8 Dm 12 E', '0 Am 4 F 8 Bdim 12 E', '0 E 6 F 8 E 14 F']; A = 'x..3 ..x. 6..x ..2.'; o = 0
    for i in range(14):
        ch = T[(i * 3 + i // 4) % 4]; b.acomp('gtr', o, 16, ch, [A, '6..x ..3. x..6 .x..', 'x... 6..x ..x. 5...'][i % 3], .62, -.3, sub=4); b.acordes('celt' if i % 4 == 3 else 'cel', o, 16, ch, .34, 45, 60); b.bajo('cb', o, 16, ch, .42, 1)
        if i % 2: b.bajo('cbp', o, 16, ch, .6, 1, 'r... .... ..q. .... r... .... .... b...', 4)
        if i > 1: b.bate('marco', o, 16, '5... .... ..3. ....', .4, 4)
        if i % 3 == 1: b.bate('golpe', o, 16, '.... .... .... 3.3. .... .... .... ....', .5, 4)
        if i in (3, 8, 12): b.seccion('aah', o, 'E3:6 F3:2 E3:8', .3)
        if i in (2, 6, 10): b.mel(o, 'r:2 B4:1.5 C5:.5 B4:4 r:2 A4:1 G#4:1 F4:1 E4:3', .5)
        if i in (4, 9): b.seccion('vlp', o, 'r:4 E5:.5 r:1.5 F5:.5 r:1.5 E5:.5 r:3.5 B4:.5 r:3.5', .5)
        if i in (5, 11): b.seccion('cla', o, 'B3:3 A3:1 F3:3 E3:9', .4)
        o += 16; b.respira(o)
    cierra(b, o, 'E', .4); return b, {**N, 'orq': -2, 'perc': -9, 'coro': -9}


def acecho():
    """Somebody is looking for her. A seguiriya with everything muffled: a dry knock, the thumb, a clarinet that asks and is not answered."""
    b = nueva('acecho', 138, 260); T = ['0 Am 2 E 4 F 7 E 9 F 10 E', '0 E 4 FE 7 E', '0 Am 4 F 7 Bdim 10 E', '0 E 2 F 7 E']; A = ['6. .. 5. .3 6. .. x. 6. .. x. 5. ..', 'x. .. 6. .. 5. .3 .2 6. .. x. .. ..', '6. 32 x. .. 6. .. x. 5. .. .. x. ..']; F = FRAGUA; o = 0
    for i in range(20):
        ch = T[(i * 3 + i // 5) % 4]; b.acomp('gtr', o, 12, ch, A[(i + b.vuelta) % 3], .62, -.3); b.acordes('celt' if i % 3 == 2 else 'cel', o, 12, ch, .33, 45, 60); b.bajo('cb', o, 12, ch, .42, 1)
        if i % 4 != 0: b.bajo('cbp', o, 12, ch, .6, 1, 'r. .. r. .. r. .. .. r. .. .. b. ..')
        if i > 1: b.bate('golpe', o, 12, '5. .. .. .. 5. .. .. 4. .. .3 3. ..', .5)
        if i % 5 == 3: b.palmas(o, 12, '4. .. 4. .. 4. .. .. 4. .. .. 4. ..', .4, name='sorda', n=1)
        if i in (3, 9, 15): b.seccion('cla', o, 'E3:2 F3:2 G#3:3 F3:2 E3:3', .42)
        if i in (6, 12, 18): b.mel(o, F[(i // 6) % 4][0], .5, how='pul')
        if i in (5, 13): b.seccion('vsolo', o, 'r:4 B4:3 C5:2 B4:3', .32)
        if i in (8, 17): b.acordes('vlt', o, 12, ch, .28, 64, 80); b.seccion('aah', o, 'E3:12', .28)
        o += 12; b.respira(o) if i % 2 else None
    cierra(b, o, 'E', .4); return b, {**N, 'orq': -2, 'perc': -9, 'coro': -10}


def alameda():
    """The Alameda: a yard where they dance sevillanas, and two old gentlemen on their columns who pretend not to look."""
    b = nueva('alameda', 184, 200); A = ALAMEDA; C = COLUMNAS; o = tramo(b, 0, [Q('0 Am 3 G 6 F 9 E')], 'fandango', 1, []); b.bate('cas', o - 6, 6, '6. 66 66 6. 6r 6.', .6); o = tramo(b, o, A, 'fandango', 2, ['lead'], con='cas'); o = tramo(b, o, A, 'fandango', 3, [['lead', 'obo'], ['lead', 'obo'], ['vln', 'obo'], ['vln', 'obo']], sin='hrn')
    o = tramo(b, o, C, 'fandango', 2, [['hrnx2', 'cel-12'], ['hrnx2', 'cel-12']], k=.95); o = tramo(b, o, [PUERTA[2], PUERTA[3]], 'fandango', 2, ['lead:trem'], con='arpa'); o = tramo(b, o, A, 'fandango', 3, [['cla', 'lead:ter'], ['cla', 'lead'], ['vln+12x2', 'cla'], ['vln+12x2', 'cla']], var=1); o = tramo(b, o, C + ESPE, 'fandango', 3, [['hrnx2', 'trn-12'], ['hrnx2', 'trn-12'], ['lead', 'vln'], ['lead', 'vln']], sin='cas')
    o = tramo(b, o, A + A, 'fandango', 4, [['vln+12x2', 'obo', 'aah'], ['vln+12x2', 'obo', 'aah'], ['tpt/-2x2', 'vln+12', 'aah'], ['tpt/-2x2', 'vln+12', 'aah'], ['hrnx2', 'vln+12x2', 'lead'], ['hrnx2', 'vln+12x2', 'lead'], ['tpt/-2x3', 'vln+12x2', 'aah'], ['tpt/-2x3', 'vln+12x2', 'aah']], sin='orgf ron', k=.95); frena(b, o, 12, 184); o = tramo(b, o, [A[3]], 'fandango', 1, ['lead']); cierra(b, o, 'E', .65); return b, N


def caridad():
    """La Caridad. A petenera: the Brothers go out at night with a lantern for those that nobody has claimed. In the blink of an eye."""
    b = nueva('caridad', 140, 240); A = CARIDAD; b.nota('bell', 0, 57, 12, .5); o = tramo(b, 0, [Q('0 Am 3 F 6 G 8 F 10 E')], 'solea', 0, []); o = tramo(b, o, A, 'solea', 1, ['lead'], sin='sor'); o = tramo(b, o, A[:2], 'solea', 2, [['cel-12', 'lead'], ['cel-12', 'lead']], sin='pal', con='sor'); o = tramo(b, o, A[2:], 'solea', 2, [['vln', 'vla'], ['vln', 'vla']], sin='pal', con='sor', var=1); b.nota('bell', o, 57, 12, .5)
    o = tramo(b, o, A[:2], 'solea', 1, ['aah-12'], con='org ooh', sin='sor cbp'); o = tramo(b, o, [ESPE[0], ESPE[1]], 'solea', 2, [['lead', 'cla@.6'], ['lead', 'cla@.6']], sin='pal', con='sor arpa'); o = tramo(b, o, A, 'solea', 3, [['vlnx2', 'hrn-12'], ['vlnx2', 'hrn-12'], ['vlnx2', 'obo'], ['vlnx2', 'obo']], sin='cas'); b.nota('bell', o, 57, 12, .5); o = tramo(b, o, A[2:], 'solea', 0, ['vsolo'], con='ooh')
    o = tramo(b, o, A + A[2:], 'solea', 4, [['vln+12x2', 'aah', 'trn-12'], ['vln+12x2', 'aah', 'trn-12'], ['tpt/-2x2', 'vln', 'aah'], ['tpt/-2x2', 'vln', 'aah'], ['vln+12x2', 'org', 'aah'], ['vln+12x2', 'org', 'aah']], sin='cas', con='org', k=.93); frena(b, o, 24, 140); o = tramo(b, o, [A[0], A[3]], 'solea', 0, ['lead']); cierra(b, o, 'Am', .55, 57); return b, {**N, 'org': -8, 'camp': -13}


def extramuros():
    """Outside the walls. A zambra for those who were put out and never went away: a lamp at the foot of each gate, and somebody coughing. Madeja's mother went through the last one."""
    b = nueva('extramuros', 96, 250); F = FUERA; o = tramo(b, 0, [Q('0 Am 4 F 6 E', 8)], 'tangos', 0, [], con='arpa'); o = tramo(b, o, F, 'tangos', 1, ['psp', 'lead@.5'], con='dar', sin='sor'); o = tramo(b, o, F[:2], 'tangos', 2, [['lead:ter'], ['lead', 'cla@.6']], con='dar', sin='pal caj'); o = tramo(b, o, F[2:], 'tangos', 2, [['obo'], ['obo', 'lead@.7']], con='dar arpa', sin='pal caj', var=1)
    o = tramo(b, o, MADEJA[:2], 'tangos', 1, ['vsolo'], con='arpa ooh', sin='sor', k=.92); o = tramo(b, o, F, 'tangos', 3, [['vln', 'psp+12@.7'], ['vln', 'psp+12@.7'], ['vln+12@.8', 'obo'], ['vln', 'hrn-12', 'obo']], con='dar', sin='cas pal', k=.95); o = tramo(b, o, [F[0], F[3]], 'tangos', 1, [['ooh', 'lead@.6'], ['lead:trem']], con='ooh dar', sin='sor'); o = tramo(b, o, MADEJA[2:], 'tangos', 2, [['vsolo', 'flu@.7'], ['vsolo', 'cel-12']], con='arpa dar', sin='pal caj', var=1)
    o = tramo(b, o, F + F[2:], 'tangos', 4, [['vln+12x2', 'aah', 'hrn-12'], ['vln+12x2', 'aah', 'hrn-12'], ['vlnx2', 'tpt@.8', 'obo'], ['vlnx2', 'aah', 'cel-12'], ['vln+12x2', 'aah', 'lead:trem'], ['vln+12x2', 'aah', 'hrn-12x2']], con='dar', sin='orgf ron pal cas', k=.93); frena(b, o, 16, 96); o = tramo(b, o, [F[0], F[3]], 'tangos', 0, [['psp@.9'], ['lead']], con='arpa'); cierra(b, o, 'E', .55, 64); return b, {**N, 'solo': -3, 'perc': -9, 'tamb': -9}


def monipodio():
    """Monipodio's yard: a school of thieves with its rules, its accounts and its saints' days. A jacara, very proper, with a hand in your pocket."""
    b = nueva('monipodio', 196, 210, MEDIO, 9); J = JACARA; I = '0 Dm 3 C7 6 Bb 8 Gm 10 A'; o = tramo(b, 0, [Q(I)] * 2, 'solea', 1, [], var=1); o = tramo(b, o, J[:2], 'solea', 1, [['clv'], ['clv', 'fag-12@.8']]); o = tramo(b, o, J, 'solea', 2, [['lead'], ['lead'], ['fag-12', 'clv'], ['fag-12', 'clv']], con='cas'); o = tramo(b, o, RUEDA, 'solea', 2, [['cla'], ['cla', 'lead@.7']], sin='pal', con='sor')
    o = tramo(b, o, J, 'solea', 3, [['vln', 'clv'], ['vln', 'clv'], ['obo', 'vln'], ['obo', 'vln', 'fag-12']], sin='hrn'); o = tramo(b, o, [Q(I)], 'solea', 0, [], con='cas'); o = tramo(b, o, [J[2], J[3]], 'solea', 1, [['fag-12'], ['fag-12', 'cla']], con='sor'); o = tramo(b, o, [J[0], J[1]], 'solea', 3, [['lead:ter', 'clv'], ['lead:ter', 'clv']], sin='hrn ooh', var=1); o = tramo(b, o, RUEDA, 'solea', 3, [['lead', 'vln'], ['lead', 'vln']], sin='hrn')
    o = tramo(b, o, J + J[:2], 'solea', 4, [['vln+12x2', 'clv', 'hrn-12'], ['vln+12x2', 'clv', 'hrn-12'], ['tpt/-2x2', 'fag-12', 'vln'], ['tpt/-2x2', 'fag-12', 'vln'], ['vln+12x2', 'obo', 'lead:trem'], ['vln+12x2', 'obo', 'tpt/-2x2']], sin='orgf ron aah', k=.95); frena(b, o, 12, 196, .7); o = tramo(b, o, [J[3]], 'solea', 1, ['clv', 'fag-12@.8']); cierra(b, o, 'A', .6); return b, N


PIEZAS = {k: v for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == __name__ and k not in ('Q', 'nueva')}
if __name__ == '__main__':
    import piezas; piezas.toca(PIEZAS)
