"""Who each one is. One entry per person: what the scans should lean to (sex, age, build), how much of the head of today comes over, and what the hand adds.
Places in millimetres from the point between the eyeballs: x to the person's left, y up, z out of the face. Eyes (±31, 0), wings of the nose (±17, -40), mouth (±24, -65), chin (0, -108).
lean: {ICT identity: (where, how strongly)}: 0 + small and female / - large and male, 1 - European / + Asian, 2 - young / + old.
sex: + woman, - man, 1.3 is plainly one (ajusta.way).   where: (centre, reach, how much of today comes over there).   neck, eye: size.   crook: how uneven, mm.   lids: how many mm of the iris the upper and the lower lid cover.
pelo: painted hair, for heads without a piece of hair of tools/pelos/cabello.py; None for those who have one.   solo_pintado: the old hair goes, painted hair is all there is.   hoy: whose head of today to start from, if not their own.   azar, familia: a face by lot, or of the blood of somebody, for those who never had a head (forma.own); most=0: nothing of the old one comes over but the neck.   peluca: wears the haircut of `hoy`, one of the street (pelucas.py).   cuello='calle': wears a body of the street, whose collars are not round (vuelca.dressed).
push: (centre, reach, move[, one side only]).   mix: expressions that never leave the face."""

GENTE = {}


def who(name, **k): GENTE[name] = dict(dict(lean={}, sex=0., lam=4, soft=110, most=7., marks=1., where=[], push=[], mix={}, arrugas={}, piel={}, neck=1., eye=1., lids=(1.2, .2), crook=1.1, calma=0, hoy=None, azar=None, familia=None, peluca=False, cuello=None, solo_pintado=False, seed=len(GENTE) + 3), **k)


# Espe Bravo, locksmith, twenty-nine, from Seville. Strong, and plainly a woman. A nose broken once and set by nobody, a mouth that finds things funny, no sleep.
who('espe', sex=1.35, lean={1: (-.5, 9), 2: (-.35, 9)}, lam=7, soft=170, most=3.5, marks=.35, where=[((50, -80, 0), (32, 30, 45), 0), ((0, -108, 20), (26, 16, 24), 0), ((30, 22, 20), (30, 14, 20), .1)], neck=.85, eye=1.035, lids=(2.3, .1), crook=1.0,
    push=[((0, -13, 32), (6.5, 9, 13), (0, 0, 1.5)), ((0, -30, 40), (10, 9, 13), (0, -.6, .9)), ((0, -22, 36), (10, 12, 18), (1.0, 0, 0), 1), ((9, -14, 24), (6, 12, 10), (-.6, 0, 0)),
          ((9, -57.5, 30), (6.5, 3.6, 8), (0, .9, 1.4)), ((0, -57.5, 32), (3.2, 3, 8), (0, -.35, .5)), ((0, -68, 29), (14, 4.8, 9), (0, -.7, 1.9)), ((0, -76, 24), (13, 4.5, 9), (0, 0, -.7)),
          ((45, -30, 8), (14, 10, 17), (1.0, .6, 1.4)), ((54, -78, -8), (16, 18, 24), (-1.2, 1.2, 0)), ((0, 26, 24), (48, 9, 16), (0, 0, -.9)), ((0, 52, 14), (40, 20, 20), (0, 0, 1.0)),
          ((27, -44, 26), (6, 13, 12), (-.3, 0, -.9)), ((35, -36, 20), (9, 12, 14), (.5, -.3, .9)), ((25, -17, 24), (11, 4, 9), (0, 0, -.7))],
    mix=dict(mouthSmile_L=.08, mouthSmile_R=.03),
    arrugas=dict(frente=.05, entrecejo=.07, patas=.07, ojera=.16, naso=.13, boca=.05, labio=.03, cuello=.10),
    piel=dict(foto=('espe', 'f0'), tono=(.335, .216, .140), rojo=.80, ojeras=.75, manchado=1.35, pecas=(620, .55), lunares=7, labios=(.300, .084, .062), labio_k=.82, venas=.10, seco=.03, iris=(.046, .020, .0085), ojo_rojo=.5, poros=.045, poro=.13, dientes=(.66, .58, .45),
        cejas=dict(linea=[(9.5, 15.5), (17, 19.5), (28, 23.0), (40, 24.0), (51, 19.5), (58, 14)], alto=9.0, n=950, largo=8.6, color=(.026, .0145, .0095), sombra=.62, dentro=.42, grueso=.85, fuerza=1.),
        pelo=None))      # her scalp is painted by her hair (js/pelos.js), roots and parting and all: two paints would give two hairlines

# Alguacil Ortiz, sergeant of the familiares, near sixty. Two centuries of sun through the cracks of the vault, and of pipas. Would rather not.
who('ortiz', sex=-.35, lean={1: (-1.0, 4), 2: (1.7, 6)}, lam=3, soft=100, neck=1.05, eye=.97, lids=(2.3, -.4), crook=1.7,
    push=[((0, 110, -45), (75, 34, 75), (0, -5.5, 0)), ((0, -14, 34), (9, 10, 15), (0, 0, 2.2)), ((0, -13, 34), (10, 9, 18), (2.2, 0, 0), 1), ((0, -34, 46), (15, 11, 16), (-2.0, -1.8, .6), 1), ((8, -38, 46), (8, 8, 12), (1.6, 0, 0)), ((18, -39, 30), (8, 8, 13), (1.6, 0, .4)),
          ((40, -80, 12), (13, 13, 16), (2.2, -4.2, 3.2)), ((58, -80, -8), (18, 20, 28), (-3.8, .8, -.6)), ((47, -62, 8), (13, 13, 18), (-1.6, -.8, 0)), ((23, -98, 16), (8, 8, 14), (-1.4, 1.2, -1.8)), ((0, -107, 22), (13, 9, 14), (0, .6, 3.2)), ((0, -87, 26), (15, 5, 10), (0, 0, -1.4)), ((0, -124, 4), (22, 11, 24), (0, -3.2, 3.4)), ((38, -46, 18), (12, 12, 16), (.6, -1.8, 2.2)), ((50, -26, 6), (14, 10, 18), (1.8, 0, 1.6)), ((33, 14, 24), (18, 6, 11), (.6, -2.4, 2.0)), ((31, 8, 20), (15, 5, 9), (0, -.6, -1.8)),
          ((31, -14, 18), (14, 4.5, 9), (0, -.8, 1.5)), ((31, -22, 14), (14, 5, 9), (0, 0, -1.3)), ((62, 12, -8), (13, 20, 20), (-1.6, 0, 0)), ((27, -72, 22), (7, 8, 11), (0, -1.0, .8))],
    mix=dict(browInnerUp_L=.22, browInnerUp_R=.25, mouthFrown_L=.02, mouthFrown_R=.10),
    arrugas=dict(frente=.52, entrecejo=.48, patas=.55, ojera=.62, naso=.72, boca=.34, labio=.22, mejilla=.24, cuello=.6),
    piel=dict(foto=('ortiz', 'inq'), grano=1.15, tono=(.335, .192, .126), rojo=1.05, ojeras=.95, manchado=1.7, lunares=14, sol=.55, labios=(.235, .083, .062), labio_k=.74, venas=.6, seco=.02, basto=1.2, iris=(.062, .030, .014), ojo_rojo=1.1, poros=.09, poro=.22, dientes=(.50, .39, .24),
        barba=dict(color=(.075, .066, .060), fondo=(.125, .098, .085), k=1.0, largo=1.0, n=15000, grueso=.75, canas=(.46, .44, .41)),
        cejas=dict(linea=[(8.5, 14.5), (17, 18.5), (28, 21), (40, 21), (51, 17), (59, 10)], alto=10., n=880, largo=10.5, color=(.040, .032, .027), sombra=.42, dentro=.7, grueso=.9, fuerza=.95, desigual=1.2, canas=(.20, (.235, .212, .185)), fino=1.),
        cicatrices=[dict(p=[(-49, -30), (-44, -40), (-41, -52)], w=.7, h=.25)],
        pelo=None))


# Madeja Llavisé, last of the house still inside the walls. Looks nineteen and is not. Long bones, brows that nearly meet, eyes a little too big for the face, as in the portraits of the Fayum.
who('madeja', sex=1.35, lean={1: (-.6, 9), 2: (-.9, 9)}, lam=5, soft=140, most=4.5, marks=.3, where=[((30, 22, 20), (30, 14, 20), .1), ((0, -66, 28), (28, 13, 18), 0), ((50, -80, 0), (32, 30, 45), 0)], neck=.80, eye=1.10, lids=(2.0, .2), crook=1.0,
    push=[((0, -100, 18), (22, 18, 26), (0, -3.0, .8)), ((44, -52, 8), (16, 18, 20), (-2.0, 0, -1.4)), ((46, -22, 10), (13, 9, 17), (1.6, 1.2, 1.6)), ((0, -16, 34), (7, 9, 14), (0, 0, 1.6)), ((14, -36, 30), (7, 8, 12), (-.9, 0, 0)), ((0, -40, 48), (8, 7, 10), (0, -.7, .3)),
          ((9, -56.5, 30), (6.5, 3.2, 8), (0, 1.2, 1.7)), ((0, -56.5, 32), (3.2, 3, 8), (0, -.2, .7)), ((0, -69.5, 29), (14, 3.8, 9), (0, -1.0, 2.5)), ((0, -78, 24), (13, 4.5, 9), (0, -.4, -1.2)), ((52, -78, -6), (17, 20, 28), (-4.2, 1.6, 0)), ((34, -97, 8), (15, 13, 22), (-2.8, 0, 0)), ((14, -110, 16), (9, 9, 16), (-1.2, 0, 0)), ((52, -26, -2), (12, 11, 18), (1.0, 0, 0)), ((0, 26, 24), (48, 9, 16), (0, 0, -.8))],
    mix=dict(browInnerUp_L=.10, browInnerUp_R=.07),
    arrugas=dict(frente=.02, entrecejo=.04, patas=.02, ojera=.10, naso=.06, boca=.03, labio=.02, cuello=.05),
    piel=dict(marcas=[(22, -21, .95), (-29, -47, .7)], foto=('f0', 'f3'), tono=(.360, .232, .158), rojo=.62, ojeras=.85, manchado=1.0, pecas=(60, .3), lunares=5, labios=(.290, .070, .062), labio_k=.86, venas=.12, seco=.03, iris=(.045, .0225, .0105), ojo_rojo=.35, poros=.035, poro=.10, dientes=(.68, .61, .49),
        cejas=dict(linea=[(3.2, 13.8), (16, 17.8), (28, 22.5), (41, 24.0), (52, 19.0), (59, 12.5)], alto=8.6, n=1150, largo=8.8, color=(.016, .0115, .0105), sombra=.62, dentro=.62, grueso=.9, fuerza=1.),
        pelo=None))

# Don Juan Tenorio, whoever he was. It was a beautiful face for a very long time, and there are signs of use: he has not slept, he has smiled to one side for four hundred years, and a husband got as far as the cheek.
who('donjuan', sex=-.4, lean={1: (-.9, 7), 2: (.25, 7)}, lam=5, soft=130, most=5., marks=.4, where=[((50, -80, 0), (30, 30, 45), .4)], neck=1.0, eye=1.02, lids=(1.6, .3), crook=1.2,
    push=[((0, -14, 34), (8, 10, 15), (0, 0, 1.6)), ((46, -18, 10), (13, 9, 17), (1.6, .8, 1.8)), ((43, -50, 12), (14, 16, 17), (-2.4, 0, -2.0)), ((54, -80, -4), (18, 19, 28), (-4.6, 1.2, 0)), ((36, -98, 8), (15, 12, 22), (-2.0, .4, 0)), ((9, -56.5, 30), (6.5, 3.2, 8), (0, .4, .8)), ((82, -28, -78), (14, 36, 34), (-6.0, 0, -4.0)), ((0, -106, 22), (15, 11, 15), (0, -1.6, 2.6)), ((30, 15, 24), (19, 6, 11), (0, -.8, 1.6)), ((0, -103, 28), (3.2, 6, 8), (0, 0, -.9)), ((0, -68, 29), (14, 4.8, 9), (0, -.2, 1.0))],
    mix=dict(mouthSmile_L=.16, mouthSmile_R=.02, browOuterUp_L=.10),
    arrugas=dict(frente=.16, entrecejo=.16, patas=.22, ojera=.22, ojera_w=1.7, naso=.30, boca=.24, labio=.08, mejilla=.12, cuello=.22),
    piel=dict(marcas=[(41, -36, 1.1)], foto=('donjuan', 'm3'), tono=(.345, .214, .146), rojo=.8, ojeras=1.0, manchado=1.2, lunares=7, sol=.2, labios=(.250, .082, .066), labio_k=.78, venas=.35, seco=.03, iris=(.070, .037, .017), ojo_rojo=.9, poros=.06, poro=.17, dientes=(.60, .51, .36),
        barba=dict(color=(.050, .042, .038), fondo=(.135, .105, .092), k=.8, largo=.8, n=14000, grueso=.7, canas=(.30, .28, .26)),
        cejas=dict(linea=[(8.5, 12.5), (18, 17.5), (29, 22.5), (42, 23.5), (52, 18.5), (59, 11.5)], alto=10., n=1000, largo=9.6, color=(.022, .016, .013), sombra=.6, dentro=.7, grueso=.9, fuerza=1., desigual=.6),
        cicatrices=[dict(p=[(-52, -30), (-45, -41), (-39, -54), (-36, -62)], w=1.4, h=.12)],
        pelo=None))

# La Remedios, widow of the fifties. Heavy lids, a chin that has said ea ten thousand times, the lines of a cigarette nobody lights, and a mole with its own opinion.
who('remedios', sex=1.7, lean={1: (-.5, 6), 2: (2.2, 6)}, lam=4, soft=110, most=4.5, marks=.35, where=[((30, 22, 20), (30, 14, 20), .15), ((50, -80, 0), (32, 30, 45), .1), ((0, -108, 20), (26, 16, 24), .2)], neck=.92, eye=.96, lids=(3.1, -.5), crook=1.6,
    push=[((0, -40, 46), (9, 8, 12), (0, -1.0, .4)), ((0, 26, 24), (48, 9, 16), (0, 0, -1.2)), ((17, -39, 30), (8, 8, 13), (1.5, 0, .3)), ((47, -78, 6), (15, 14, 22), (4.0, -4.6, 2.0)), ((38, -52, 16), (13, 14, 16), (2.2, -2.4, 2.2)), ((52, -48, 0), (18, 20, 24), (3.4, -.6, 1.6)), ((0, -104, 25), (13, 9, 14), (0, .4, 2.0)), ((0, -120, 6), (28, 14, 24), (0, -5, 5.0)),
          ((0, -59, 31), (20, 5, 9), (0, .5, -1.6)), ((0, -69, 29), (18, 4.5, 9), (0, .5, -1.0)), ((25, -68, 22), (7, 7, 11), (0, -1.0, -.4)), ((31, 11, 22), (18, 5.5, 10), (0, -2.4, 1.2)), ((44, -26, 10), (13, 9, 16), (1.2, -1.0, 1.4)), ((31, -15, 17), (13, 4.5, 9), (0, -.8, 1.3)), ((62, 12, -8), (13, 20, 20), (-1.4, 0, 0))],
    mix=dict(browInnerUp_L=.12, browInnerUp_R=.06, mouthFrown_L=.10, mouthFrown_R=.06),
    arrugas=dict(frente=.40, entrecejo=.34, patas=.50, ojera=.42, ojera_w=1.4, naso=.58, boca=.55, labio=.42, mejilla=.34, cuello=.75),
    piel=dict(marcas=[(-23, -85, 1.6, 1.0), (38, 12, .9)], foto=('f3', 'f0'), grano=1.2, tono=(.350, .222, .152), rojo=.85, ojeras=1.1, manchado=1.5, lunares=11, sol=.5, labios=(.250, .098, .080), labio_k=.62, venas=.5, seco=.05, basto=1.0, iris=(.060, .030, .013), ojo_rojo=.8, poros=.06, poro=.18, dientes=(.52, .42, .28),
        cejas=dict(linea=[(11, 12.5), (20, 16), (31, 19), (43, 17.5), (52, 12.5), (58, 7)], alto=7.5, n=420, largo=8.2, color=(.085, .076, .070), sombra=.38, dentro=.4, grueso=.8, fuerza=.85, desigual=1.1),
        pelo=dict(color=(.165, .138, .108), linea=([0, 20, 40, 52, 60, 66], [71, 69, 60, 46, 29, 10]), canas=.45)))

# Paqui, lost property, 1985. Round and quick; brows plucked to a surprise, rouge, blue lids, a mouth painted a size too big.
who('paqui', sex=1.3, lean={1: (-.4, 6), 2: (1.1, 6)}, lam=5, soft=130, most=5., marks=.3, where=[((30, 22, 20), (30, 14, 20), .2)], neck=.88, eye=1.04, lids=(1.3, .1), crook=1.1,
    push=[((0, -40, 48), (9, 8, 11), (0, 1.3, -.6)), ((0, -18, 34), (8, 10, 14), (0, 0, -1.0)), ((17, -39, 30), (8, 8, 13), (1.1, 0, .2)), ((46, -36, 11), (16, 16, 19), (3.6, 0, 2.9)), ((45, -76, 5), (16, 15, 24), (3.0, -.8, 1.4)), ((38, -56, 16), (11, 12, 14), (.6, -1.2, 1.2)), ((0, -104, 24), (14, 10, 15), (0, 2.2, .8)), ((0, -120, 6), (24, 12, 20), (0, -2.4, 3.2)),
          ((9, -56.5, 30), (6.5, 3.2, 8), (0, 1.1, 1.5)), ((0, -56.5, 32), (3.2, 3, 8), (0, -.2, .6)), ((0, -69.5, 29), (14, 3.8, 9), (0, -.9, 2.3)), ((25, -66, 22), (7, 6, 11), (1.4, .8, 0)), ((0, 40, 20), (42, 22, 20), (0, 0, .8))],
    mix=dict(browInnerUp_L=.16, browInnerUp_R=.12, browOuterUp_L=.18, browOuterUp_R=.10, mouthSmile_L=.14, mouthSmile_R=.09),
    arrugas=dict(frente=.18, entrecejo=.08, patas=.34, ojera=.30, ojera_w=1.4, naso=.42, boca=.20, labio=.16, cuello=.42),
    piel=dict(marcas=[(-25, -51, 1.05, .25)], foto=('f6', 'f0'), tono=(.390, .250, .172), rojo=.8, ojeras=.7, manchado=1.0, lunares=5, labios=(.400, .032, .075), labio_k=.93, venas=.15, seco=.02, iris=(.062, .030, .012), ojo_rojo=.4, poros=.045, poro=.13, dientes=(.64, .56, .42),
        pintada=dict(parpado=((.045, .170, .400), .66), colorete=((1.06, .60, .62), .85), raya=.75, carmin=.85, fuera=5),
        cejas=dict(linea=[(12, 17.5), (22, 23), (33, 27.5), (44, 26), (52, 19.5), (57, 13)], alto=3.4, n=330, largo=6.0, color=(.020, .013, .010), sombra=.55, dentro=.3, grueso=.8, fuerza=1.),
        pelo=None))

# Fray Lucero, el Tenebrero, Inquisitor. A courteous skull: nothing left on it that is not needed to look at you.
who('inq', sex=-.6, lean={1: (-1.1, 6), 2: (1.2, 6)}, lam=4, soft=110, most=5., marks=.5, where=[((30, 22, 20), (30, 14, 20), .3)], neck=.83, eye=.99, lids=(2.0, -.5), crook=1.3,
    push=[((45, -47, 11), (15, 18, 18), (-8.4, 0, -5.6)), ((47, -14, 11), (13, 8, 17), (3.2, 1.4, 3.4)), ((62, 20, -8), (14, 24, 24), (-5.4, 0, -1.0)), ((30, -14, 16), (13, 5, 9), (0, 0, -1.6)), ((0, -14, 34), (7, 10, 14), (0, 0, 2.6)), ((0, -40, 46), (8, 8, 12), (0, -2.0, .4)), ((17, -39, 30), (8, 8, 13), (-1.6, 0, 0)), ((31, 5, 10), (17, 12, 14), (0, 0, -2.0)), ((31, 15, 24), (19, 6, 11), (0, -1.2, 2.4)),
          ((0, -106, 22), (13, 12, 16), (0, -3.6, 2.6)), ((52, -80, -2), (17, 18, 28), (-4.6, 1.4, 0)), ((30, -100, 8), (14, 13, 22), (-2.4, 0, 0)), ((0, -59, 31), (20, 5, 9), (0, .3, -1.4)), ((0, -69, 29), (18, 4.5, 9), (0, .3, -.8)), ((0, 48, 20), (36, 22, 20), (0, 1.2, 1.6))],
    mix=dict(mouthSmile_L=.04, browInnerUp_L=.04),
    arrugas=dict(frente=.18, entrecejo=.34, patas=.28, ojera=.36, ojera_w=1.5, naso=.42, boca=.26, labio=.18, mejilla=.26, cuello=.5),
    piel=dict(foto=('inq', 'm3'), tono=(.400, .282, .212), rojo=.50, ojeras=1.7, manchado=1.1, lunares=5, labios=(.265, .125, .108), labio_k=.70, venas=.35, seco=.04, basto=.6, iris=(.115, .115, .088), ojo_rojo=.9, poros=.05, poro=.17, dientes=(.58, .50, .36),
        barba=dict(color=(.100, .092, .088), fondo=(.205, .172, .158), k=.55, largo=.8, n=11000, grueso=.6, canas=(.42, .40, .38)),
        cejas=dict(linea=[(9.5, 11.5), (19, 15.5), (31, 19.5), (43, 18.5), (52, 13), (58, 7)], alto=8., n=560, largo=9., color=(.060, .053, .049), sombra=.45, dentro=.5, grueso=.8, fuerza=.95, desigual=.8),
        cicatrices=[dict(p=[(-20, -28), (-24, -35), (-22, -41)], w=.8, h=.15)],
        pelo=dict(color=(.060, .055, .052), linea=([0, 14, 30, 44, 55, 63], [86, 82, 72, 58, 42, 18]), patilla=(-30, 11), nuca=-96, k=.8, canas=.5)))

# The three officers of the red hats who walk with Ortiz. First: thirty-four, long, sleepy, second son of somebody.
who('of1', sex=-.7, lean={1: (-.8, 6), 2: (-.3, 6)}, lam=5, soft=130, most=5., marks=.5, neck=1.0, eye=1.0, lids=(2.7, .1), crook=1.4,
    push=[((0, -40, 46), (9, 8, 12), (0, -1.2, 1.0)), ((0, -16, 34), (8, 10, 14), (0, 0, 1.4)), ((0, -106, 22), (15, 12, 16), (0, -3.2, 1.0)), ((52, -80, -2), (17, 18, 28), (-1.8, 0, 0)), ((43, -48, 12), (14, 16, 17), (-2.0, 0, -1.4)), ((0, -69, 29), (15, 4.5, 9), (0, -.4, 1.2))],
    mix=dict(mouthFrown_L=.05),
    arrugas=dict(frente=.10, entrecejo=.12, patas=.12, ojera=.20, ojera_w=1.4, naso=.18, boca=.10, labio=.05, cuello=.18),
    piel=dict(foto=('m3', 'ortiz'), grano=.9, tono=(.350, .216, .146), rojo=.95, ojeras=1.1, manchado=1.2, lunares=9, sol=.25, labios=(.255, .090, .072), labio_k=.70, venas=.2, seco=.03, iris=(.048, .034, .017), ojo_rojo=.6, poros=.06, poro=.17, dientes=(.60, .50, .36),
        barba=dict(color=(.045, .036, .032), fondo=(.150, .112, .094), k=.75, largo=.8, n=14000, grueso=.7, canas=(.20, .17, .15)),
        cejas=dict(linea=[(9, 12), (18, 16), (29, 19), (41, 19), (51, 14.5), (59, 8)], alto=10.5, n=950, largo=9.4, color=(.026, .019, .015), sombra=.55, dentro=.6, grueso=.9, fuerza=.95, desigual=.9),
        pelo=dict(color=(.026, .019, .015), linea=([0, 14, 30, 44, 55, 63], [70, 68, 62, 53, 38, 16]), patilla=(-32, 12), nuca=-96, k=.92)))

# Second: fifty, broad, boxer's nose, eats well and sleeps badly.
who('of2', sex=-.7, lean={1: (-1.5, 6), 2: (.9, 6)}, lam=5, soft=120, most=5., marks=.5, neck=1.10, eye=.96, lids=(1.9, -.2), crook=1.8,
    push=[((0, -22, 34), (9, 9, 14), (0, 0, -1.8)), ((0, -20, 36), (9, 10, 16), (1.8, 0, 0), 1), ((17, -39, 30), (8, 8, 13), (1.9, 0, 0)), ((50, -78, 0), (18, 19, 26), (4.2, -1.8, 1.4)), ((47, -38, 9), (16, 16, 19), (2.4, 0, 1.8)), ((0, -120, 6), (28, 14, 24), (0, -5, 5)), ((31, 14, 24), (19, 6, 11), (0, -1.4, 1.8)), ((0, -59, 31), (20, 5, 9), (0, .2, -.9)), ((0, -106, 22), (18, 11, 15), (0, 0, 1.6))],
    mix=dict(mouthFrown_L=.06, mouthFrown_R=.08, browDown_L=.10, browDown_R=.08),
    arrugas=dict(frente=.30, entrecejo=.36, patas=.32, ojera=.30, ojera_w=1.5, naso=.44, boca=.28, labio=.10, mejilla=.16, cuello=.5),
    piel=dict(foto=('ortiz', 'm3'), grano=1.0, tono=(.345, .200, .136), rojo=1.2, ojeras=1.0, manchado=1.6, lunares=10, sol=.5, labios=(.235, .084, .066), labio_k=.68, venas=.7, seco=.03, basto=.9, iris=(.040, .021, .010), ojo_rojo=.9, poros=.085, poro=.20, dientes=(.52, .42, .27),
        barba=dict(color=(.050, .044, .040), fondo=(.120, .096, .086), k=.95, largo=.9, n=15000, grueso=.75, canas=(.38, .35, .33)),
        cejas=dict(linea=[(8, 11), (17, 14.5), (28, 17.5), (40, 18), (51, 14), (59, 8)], alto=11., n=1000, largo=9.8, color=(.030, .024, .021), sombra=.55, dentro=.7, grueso=.95, fuerza=1., desigual=1.1),
        cicatrices=[dict(p=[(38, 24), (42, 17), (43, 9)], w=.8, h=.15)],
        pelo=dict(color=(.034, .029, .026), linea=([0, 14, 30, 44, 55, 63], [80, 79, 74, 60, 42, 18]), patilla=(-34, 13), nuca=-97, k=.9, canas=.35)))

# Third: twenty-two, all ears and Adam's apple, the hat still too big.
who('of3', sex=-.15, lean={1: (.2, 6), 2: (-1.3, 7)}, lam=5, soft=130, most=5., marks=.5, neck=.90, eye=1.04, lids=(1.3, .1), crook=1.3,
    push=[((80, -26, -78), (18, 34, 34), (4.6, 0, 1.0)), ((0, -104, 22), (15, 12, 16), (0, 2.4, -2.2)), ((0, -40, 47), (9, 8, 12), (0, .6, 1.2)), ((44, -46, 11), (14, 16, 17), (-1.6, 0, -1.0)), ((0, -57, 31), (15, 5, 9), (0, .4, 1.0)), ((0, -69, 29), (14, 4, 9), (0, -.4, 1.4)), ((0, -140, 6), (8, 10, 14), (0, 0, 3.0))],
    mix=dict(browInnerUp_L=.14, browInnerUp_R=.10),
    arrugas=dict(frente=.05, entrecejo=.03, patas=.03, ojera=.08, naso=.07, boca=.03, labio=.02, cuello=.06),
    piel=dict(foto=('f0', 'm3'), tono=(.385, .246, .172), rojo=1.15, ojeras=.8, manchado=1.4, pecas=(260, .35), lunares=8, sol=.2, labios=(.300, .100, .082), labio_k=.74, venas=.15, seco=.05, iris=(.055, .045, .024), ojo_rojo=.4, poros=.05, poro=.14, dientes=(.66, .58, .45),
        barba=dict(color=(.090, .060, .045), fondo=(.230, .165, .130), k=.35, largo=.7, n=5000, grueso=.6, fuerza=.5),
        cejas=dict(linea=[(10, 14), (19, 18.5), (30, 21.5), (42, 21.5), (51, 16.5), (58, 10)], alto=8.5, n=720, largo=8.4, color=(.045, .030, .021), sombra=.45, dentro=.4, grueso=.8, fuerza=.85),
        pelo=dict(color=(.050, .034, .024), linea=([0, 14, 30, 44, 55, 63], [66, 64, 58, 48, 34, 14]), patilla=(-26, 10), nuca=-94, k=.9)))

# El Tio del Candao, banker of Genoa. Counts while he looks at you. Pocks from a fever of 1549, a nose that knows its wine.
who('candao', sex=-.7, lean={1: (-1.4, 6), 2: (1.5, 6)}, lam=4, soft=110, most=5.5, marks=.55, neck=1.08, eye=.95, lids=(2.5, -.6), crook=1.7,
    push=[((0, -40, 44), (12, 10, 14), (0, -1.4, 2.4)), ((17, -39, 30), (9, 8, 13), (2.6, -.4, .8)), ((0, -14, 34), (9, 10, 15), (0, 0, 1.6)), ((46, -32, 11), (16, 14, 19), (3.2, -.6, 3.0)), ((31, 14, 24), (20, 6.5, 11), (0, -2.2, 3.0)), ((31, 4, 10), (17, 12, 14), (0, 0, -1.4)), ((50, -78, 0), (18, 19, 26), (3.4, -1.4, .8)), ((31, -16, 16), (14, 5, 9), (0, -.8, 1.9)), ((31, -24, 14), (14, 5, 9), (0, 0, -1.0))],
    mix=dict(browDown_L=.12, browDown_R=.08, mouthFrown_L=.05, mouthFrown_R=.05),
    arrugas=dict(frente=.40, entrecejo=.42, patas=.42, ojera=.44, ojera_w=1.4, naso=.56, boca=.30, labio=.12, mejilla=.18, cuello=.55),
    piel=dict(foto=('ortiz', 'inq'), grano=1.0, tono=(.345, .200, .134), rojo=1.45, ojeras=1.15, manchado=1.7, lunares=9, sol=.4, labios=(.235, .085, .068), labio_k=.70, venas=1.0, seco=.03, basto=1.2, viruelas=(150, .34), iris=(.052, .027, .012), ojo_rojo=1.0, poros=.10, poro=.20, dientes=(.50, .38, .22),
        barba=dict(color=(.110, .100, .092), fondo=(.150, .122, .108), k=.8, largo=1.1, n=15000, grueso=.75, canas=(.48, .45, .42)),
        cejas=dict(linea=[(8, 11.5), (17, 15.5), (28, 18.5), (40, 18.5), (51, 14), (59, 7)], alto=13., n=1200, largo=12.5, color=(.036, .030, .027), sombra=.6, dentro=.85, grueso=1.0, fuerza=1., desigual=1.3),
        pelo=dict(color=(.050, .045, .042), linea=([0, 14, 30, 44, 55, 63], [80, 78, 71, 60, 44, 19]), patilla=(-36, 13), nuca=-97, k=.9, canas=.6)))

# Maese Perez, organist of Santa Ines, blind from birth. Everything has sunk but the nose and the ears, and the eyes are milk.
who('maese', sex=-.5, lean={1: (-.6, 6), 2: (2.6, 6)}, lam=4, soft=110, most=5.5, marks=.5, neck=.90, eye=.96, lids=(2.6, -.4), crook=2.0,
    push=[((0, -14, 34), (8, 10, 15), (0, 0, 2.2)), ((0, -40, 46), (10, 9, 13), (0, -2.4, 1.4)), ((0, -26, 38), (10, 12, 18), (-1.2, 0, 0), 1), ((17, -39, 30), (9, 8, 13), (1.4, -.4, .2)), ((62, 22, -8), (15, 22, 22), (-4.2, 0, 0)), ((44, -44, 12), (15, 16, 17), (-5.2, 0, -3.6)), ((47, -16, 11), (13, 8, 16), (1.4, 0, 2.6)), ((31, 13, 24), (19, 6, 11), (0, -2.0, 2.4)), ((31, 4, 9), (17, 12, 14), (0, 0, -2.4)),
          ((52, -80, -4), (19, 19, 30), (-2.2, 0, 0)), ((44, -80, 8), (12, 11, 18), (.6, -3.6, 1.6)), ((0, -62, 31), (22, 8, 10), (0, 0, -1.9)), ((80, -30, -78), (20, 36, 34), (2.6, -3.6, 0)), ((0, -122, 4), (14, 13, 22), (0, -3.6, 1.6)), ((31, -16, 16), (14, 5, 9), (0, -.8, 1.6))],
    mix=dict(browInnerUp_L=.26, browInnerUp_R=.20, mouthFrown_L=.06, mouthFrown_R=.09),
    arrugas=dict(frente=.50, entrecejo=.42, patas=.52, ojera=.46, ojera_w=1.3, naso=.66, boca=.44, labio=.30, mejilla=.46, cuello=.85),
    piel=dict(foto=('inq', 'ortiz'), grano=1.1, tono=(.390, .258, .186), rojo=.95, ojeras=1.3, manchado=1.6, lunares=9, sol=.45, labios=(.260, .108, .088), labio_k=.62, venas=.8, seco=.05, basto=1.1, velo=.85, iris=(.110, .120, .115), ojo_rojo=.8, poros=.07, poro=.19, dientes=(.48, .38, .24),
        barba=dict(color=(.300, .285, .265), fondo=(.260, .205, .170), k=.7, largo=1.1, n=13000, grueso=.75, canas=(.55, .53, .50)),
        cejas=dict(linea=[(9, 12.5), (18, 17), (29, 20.5), (41, 19.5), (51, 14), (59, 7)], alto=12., n=850, largo=13., color=(.360, .322, .268), sombra=.22, dentro=.6, grueso=1.0, fuerza=.95, desigual=1.4),
        pelo=dict(color=(.275, .245, .205), linea=([0, 14, 30, 44, 55, 63], [90, 86, 74, 60, 42, 18]), patilla=(-34, 12), nuca=-97, k=.75, canas=.9)))

# Encarna, third floor, rollers and quilted housecoat; sixty-one. A face that has never missed a meal nor a piece of news.
who('encarna', solo_pintado=True, sex=1.9, lean={0: (-.9, 6), 1: (-.5, 6), 2: (1.5, 6)}, lam=6, soft=150, most=3.5, marks=.2, where=[((30, 22, 20), (30, 14, 20), .2), ((50, -80, 0), (32, 30, 45), .3)], neck=.98, eye=1.0, lids=(2.2, .0), crook=1.4,
    push=[((0, -40, 47), (11, 9, 13), (0, 1.6, -1.6)), ((17, -39, 30), (8, 8, 13), (-.8, .2, -.4)), ((0, -14, 32), (8, 11, 14), (0, 0, -1.6)), ((46, -38, 10), (18, 18, 20), (4.8, -.4, 5.0)), ((46, -84, 4), (15, 13, 22), (2.4, -3.6, 1.8)), ((38, -62, 14), (13, 13, 16), (2.4, -2.4, 3.6)), ((0, 13, 27), (46, 8, 14), (0, .6, -2.0)), ((0, 40, 20), (44, 20, 20), (0, 0, 1.2)), ((0, -120, 6), (30, 14, 26), (0, -6.0, 6.0)), ((0, -104, 24), (13, 9, 14), (0, 1.0, 1.6)), ((31, 10, 21), (18, 6, 10), (0, -1.6, 1.4)), ((31, -16, 16), (14, 5, 9), (0, -.6, 1.4)), ((0, -57, 31), (19, 4.5, 9), (0, .7, 1.2)), ((0, -69, 29), (16, 5, 9), (0, -.6, 1.6)), ((62, 14, -8), (13, 20, 22), (-1.4, 0, 0))],
    mix=dict(browInnerUp_L=.12, browInnerUp_R=.12, mouthSmile_L=.09, mouthSmile_R=.13),
    arrugas=dict(frente=.40, entrecejo=.20, patas=.62, ojera=.52, ojera_w=1.5, naso=.70, boca=.50, labio=.40, mejilla=.26, cuello=.80),
    piel=dict(marcas=[(31, -52, 1.3, .7), (-41, 6, .9)], foto=('f8', 'f0'), grano=1.0, tono=(.400, .262, .188), rojo=1.35, ojeras=.8, manchado=1.4, lunares=7, sol=.4, labios=(.340, .070, .066), labio_k=.86, venas=.9, seco=.03, basto=.7, iris=(.062, .034, .015), ojo_rojo=.6, poros=.06, poro=.16, dientes=(.58, .48, .34),
        cejas=dict(linea=[(12, 13.5), (21, 17.5), (32, 21), (43, 19.5), (52, 14), (58, 8.5)], alto=4.2, n=300, largo=7.0, color=(.045, .032, .026), sombra=.45, dentro=.35, grueso=.8, fuerza=.9),
        pelo=dict(color=(.060, .040, .030), linea=([0, 20, 40, 52, 60, 66], [74, 71, 61, 46, 28, 9]), canas=.35)))

# La Seño, village schoolmistress of 1933, forty-four. Marks you out of ten with her face before she opens her mouth.
who('seno', sex=1.8, lean={0: (-.9, 6), 1: (-.8, 7), 2: (.3, 6)}, lam=7, soft=160, most=3.5, marks=.25, neck=.84, eye=1.035, lids=(1.8, .2), crook=1.0,
    push=[((0, -40, 47), (10, 9, 12), (0, .4, -.8)), ((0, -18, 35), (7, 11, 15), (0, 0, 1.2)), ((17, -39, 30), (8, 8, 13), (-1.0, .3, 0)), ((44, -46, 12), (15, 16, 17), (-3.0, 0, -2.0)), ((47, -18, 11), (13, 8, 16), (1.6, .6, 1.6)), ((50, -80, -2), (18, 18, 28), (-2.0, 0, 0)), ((0, -57, 31), (18, 4.5, 9), (0, .7, 1.0)), ((0, -69, 29), (15, 5, 9), (0, -.4, 1.2)), ((0, 13, 27), (46, 8, 14), (0, .8, -2.2)), ((0, 40, 20), (44, 20, 20), (0, 0, 1.0)), ((0, -108, 20), (22, 12, 20), (0, 1.6, -1.2)), ((62, 20, -8), (13, 20, 20), (-1.6, 0, 0))],
    mix=dict(browOuterUp_R=.10, mouthFrown_L=.10, mouthFrown_R=.10),
    arrugas=dict(frente=.20, entrecejo=.30, patas=.22, ojera=.26, ojera_w=1.4, naso=.36, boca=.30, labio=.22, cuello=.42),
    piel=dict(marcas=[(17, -74, 1.2, .5)], foto=('f0', 'f8'), tono=(.415, .290, .215), rojo=.7, ojeras=1.05, manchado=.9, lunares=6, sol=.1, labios=(.310, .096, .084), labio_k=.78, venas=.35, seco=.05, iris=(.045, .026, .012), ojo_rojo=.5, poros=.05, poro=.14, dientes=(.64, .56, .43),
        cejas=dict(linea=[(11, 12), (21, 17), (32, 21.5), (44, 20), (53, 13.5), (58, 7.5)], alto=5.0, n=460, largo=7.6, color=(.018, .013, .011), sombra=.5, dentro=.45, grueso=.85, fuerza=.95),
        pelo=dict(color=(.018, .015, .014), linea=([0, 20, 40, 52, 60, 66], [72, 70, 61, 46, 28, 9]), canas=.12)))

# La Vieja del Candil, six hundred years a witness. No teeth, so nose and chin are on speaking terms; not a finger of skin without its fold.
who('vieja', solo_pintado=True, sex=1.1, lean={1: (-.5, 6), 2: (3.2, 5)}, lam=4, soft=100, most=6., marks=.45, where=[((0, -66, 28), (28, 13, 18), .5)], neck=.84, eye=.93, lids=(3.0, -.7), crook=2.2,
    push=[((0, -40, 45), (10, 9, 13), (0, -3.6, 1.8)), ((0, -16, 34), (8, 10, 14), (0, 0, 1.6)), ((17, -39, 30), (8, 8, 13), (1.6, -.6, .4)), ((0, -63, 30), (26, 10, 11), (0, 0, -4.4)), ((0, -57, 31), (20, 5, 9), (0, -1.2, -1.0)), ((0, -69, 29), (18, 5, 9), (0, 1.6, -1.0)), ((0, -104, 24), (12, 9, 14), (0, 3.4, 5.2)), ((44, -46, 12), (15, 16, 17), (-4.8, 0, -3.6)), ((47, -18, 11), (13, 8, 16), (1.8, 0, 2.6)), ((31, 11, 22), (19, 6, 11), (0, -2.6, 2.4)), ((31, 3, 9), (17, 12, 14), (0, 0, -2.6)), ((46, -80, 6), (13, 12, 20), (1.6, -3.6, 1.4)), ((61, 20, -8), (14, 20, 20), (-3.4, 0, 0)), ((31, -16, 16), (14, 5, 9), (0, -1.0, 1.4)), ((80, -30, -78), (20, 36, 34), (2.0, -3.4, 0))],
    mix=dict(browInnerUp_L=.18, browInnerUp_R=.10, mouthFrown_L=.08, mouthFrown_R=.05),
    arrugas=dict(frente=.62, entrecejo=.50, patas=.68, ojera=.56, ojera_w=1.3, naso=.74, boca=.72, labio=.78, mejilla=.66, cuello=1.0),
    piel=dict(marcas=[(-19, -94, 2.2, 1.5), (30, -30, 1.4, .8), (8, 30, 1.0)], foto=('f8', 'inq'), grano=1.3, tono=(.360, .235, .162), rojo=.8, ojeras=1.25, manchado=2.2, lunares=16, sol=.9, labios=(.255, .115, .098), labio_k=.45, venas=.8, seco=.10, basto=1.2, iris=(.080, .060, .042), velo=.22, ojo_rojo=1.0, poros=.05, poro=.17, dientes=(.42, .32, .19),
        cejas=dict(linea=[(11, 11.5), (20, 15), (31, 17.5), (43, 15.5), (52, 10), (58, 4)], alto=8.0, n=200, largo=9.0, color=(.420, .390, .350), sombra=.10, dentro=.4, grueso=.8, fuerza=.85, desigual=1.4),
        pelo=dict(color=(.350, .320, .275), linea=([0, 20, 40, 52, 60, 66], [76, 73, 63, 48, 30, 10]), canas=.7, k=.7)))

# El Niño de las Monedas, seventy, in his first-communion suit. A child's face that has been left out in the sun.
who('nino', sex=.1, lean={1: (-.3, 6), 2: (1.9, 6)}, lam=4, soft=110, most=5.5, marks=.4, neck=.88, eye=1.10, lids=(1.6, -.2), crook=1.6,
    push=[((0, -40, 46), (11, 9, 12), (0, 2.0, -1.0)), ((0, -16, 34), (9, 11, 15), (0, 0, -2.0)), ((17, -39, 30), (8, 8, 13), (1.8, .3, .3)), ((46, -36, 11), (16, 16, 19), (3.4, .6, 3.2)), ((46, -78, 4), (17, 16, 25), (1.6, 0, 1.0)), ((0, -104, 23), (13, 11, 15), (0, 3.4, .4)), ((80, -26, -78), (18, 34, 34), (5.0, 0, 2.0)), ((0, 40, 20), (40, 24, 20), (0, 0, 2.0)), ((31, -16, 16), (14, 5, 9), (0, -.7, 1.2)), ((0, -57, 31), (15, 5, 9), (0, .4, .6)), ((0, -120, 6), (24, 12, 20), (0, -2.4, 3.0))],
    mix=dict(browInnerUp_L=.26, browInnerUp_R=.22, mouthSmile_L=.10, mouthSmile_R=.13),
    arrugas=dict(frente=.40, entrecejo=.12, patas=.50, ojera=.42, ojera_w=1.4, naso=.46, boca=.30, labio=.28, mejilla=.30, cuello=.70),
    piel=dict(marcas=[(-36, 40, 1.6, .5), (22, -20, 1.0)], foto=('inq', 'm3'), grano=1.0, tono=(.390, .240, .165), rojo=1.4, ojeras=.9, manchado=1.8, lunares=12, sol=.8, labios=(.300, .115, .095), labio_k=.66, venas=.9, seco=.05, basto=.8, iris=(.075, .043, .019), ojo_rojo=.7, poros=.06, poro=.16, dientes=(.56, .46, .30),
        barba=dict(color=(.300, .280, .260), fondo=(.270, .190, .150), k=.35, largo=.7, n=7000, grueso=.7, fuerza=.5, canas=(.55, .53, .50)),
        cejas=dict(linea=[(12, 14.5), (21, 19), (32, 22.5), (43, 20), (51, 14), (57, 8)], alto=9.0, n=420, largo=9.0, color=(.370, .340, .300), sombra=.16, dentro=.45, grueso=.85, fuerza=.9, desigual=1.3),
        pelo=dict(color=(.320, .290, .250), linea=([0, 14, 30, 44, 55, 63], [80, 77, 68, 56, 40, 17]), patilla=(-18, 9), nuca=-94, k=.8, canas=.7)))

# El Tieso, hidalgo of the 1880s, fifty-five. As long and dry as a receipt; looks at you along the nose because the neck does not bend.
who('tieso', sex=-.6, lean={1: (-1.2, 7), 2: (.8, 6)}, lam=5, soft=120, most=5.5, marks=.5, neck=.88, eye=.98, lids=(2.7, .4), crook=1.4,
    push=[((0, -40, 47), (9, 8, 12), (0, -1.6, 1.4)), ((0, -15, 34), (8, 10, 15), (0, 0, 2.6)), ((17, -39, 30), (8, 8, 13), (-.4, .6, .3)), ((44, -46, 12), (15, 17, 17), (-5.4, 0, -3.8)), ((47, -16, 11), (13, 8, 16), (1.4, .8, 2.4)), ((0, -104, 23), (13, 11, 15), (0, -4.4, 2.0)), ((50, -80, 0), (18, 18, 28), (-2.4, -1.0, 0)), ((62, 22, -8), (14, 22, 22), (-3.0, 0, 0)), ((31, 13, 24), (19, 6, 11), (0, .4, 1.6)), ((0, -57, 31), (18, 5, 9), (0, -.8, -.4)), ((44, -82, 8), (11, 11, 18), (.4, -2.0, .8))],
    mix=dict(browOuterUp_L=.10, browOuterUp_R=.18, mouthFrown_L=.09, mouthFrown_R=.06),
    arrugas=dict(frente=.30, entrecejo=.26, patas=.34, ojera=.36, ojera_w=1.4, naso=.54, boca=.42, labio=.14, mejilla=.32, cuello=.62),
    piel=dict(marcas=[(-44, -36, 1.4, .4)], foto=('m3', 'inq'), grano=1.0, tono=(.390, .262, .190), rojo=.65, ojeras=1.2, manchado=1.1, lunares=7, sol=.2, labios=(.255, .108, .090), labio_k=.60, venas=.5, seco=.06, basto=.4, iris=(.050, .034, .018), ojo_rojo=.7, poros=.055, poro=.17, dientes=(.55, .45, .30),
        barba=dict(color=(.090, .082, .076), fondo=(.200, .155, .130), k=.7, largo=.7, n=13000, grueso=.7, canas=(.40, .38, .36)),
        cejas=dict(linea=[(10, 11.5), (20, 17), (31, 22), (43, 22), (53, 15.5), (60, 8)], alto=9.0, n=800, largo=10.5, color=(.055, .048, .044), sombra=.42, dentro=.6, grueso=.9, fuerza=.95, desigual=1.2),
        pelo=dict(color=(.045, .040, .038), linea=([0, 14, 30, 44, 55, 63], [74, 73, 70, 58, 41, 18]), patilla=(-40, 12), nuca=-97, k=.9, canas=.4)))

# Don Amolao, travelling grinder of 1900, forty-seven. Everything on him has been given an edge, and the face first.
who('amolao', sex=-.6, lean={1: (-1.3, 7), 2: (.2, 6)}, lam=5, soft=120, most=5.5, marks=.5, neck=.86, eye=1.0, lids=(2.2, .5), crook=1.5,
    push=[((0, -40, 48), (8, 7, 12), (0, -.4, 3.4)), ((0, -18, 35), (6, 11, 15), (0, 0, 1.8)), ((17, -39, 30), (8, 8, 13), (-2.0, .8, .2)), ((44, -46, 12), (15, 17, 17), (-6.2, 0, -4.2)), ((48, -15, 10), (12, 8, 16), (3.2, 1.4, 2.4)), ((50, -80, 0), (19, 20, 30), (-4.8, 0, 0)), ((0, -104, 23), (10, 11, 15), (0, -4.0, 4.2)), ((14, -100, 20), (8, 9, 13), (-1.8, 0, 0)), ((62, 22, -8), (14, 22, 22), (-3.8, 0, 0)), ((31, 14, 24), (18, 5.5, 11), (0, -.6, 2.2)), ((78, -10, -78), (18, 20, 34), (.6, 3.0, 0))],
    mix=dict(browDown_L=.12, browDown_R=.10, mouthSmile_L=.12, mouthSmile_R=.03),
    arrugas=dict(frente=.24, entrecejo=.34, patas=.40, ojera=.24, ojera_w=1.4, naso=.44, boca=.32, labio=.10, mejilla=.42, cuello=.50),
    piel=dict(foto=('ortiz', 'm3'), grano=1.0, tono=(.330, .195, .130), rojo=1.05, ojeras=1.0, manchado=1.5, lunares=8, sol=.6, labios=(.235, .088, .070), labio_k=.64, venas=.4, seco=.06, basto=.6, iris=(.060, .050, .026), ojo_rojo=.7, poros=.07, poro=.18, dientes=(.50, .40, .25),
        barba=dict(color=(.050, .042, .037), fondo=(.135, .100, .085), k=.85, largo=.9, n=15000, grueso=.75, canas=(.28, .26, .24)), cicatrices=[dict(p=[(-34, -52), (-41, -46), (-47, -37)], w=.8, h=.14)],
        cejas=dict(linea=[(8, 9.5), (18, 14.5), (30, 19.5), (42, 21), (53, 17), (61, 10.5)], alto=8.0, n=900, largo=9.8, color=(.026, .020, .017), sombra=.55, dentro=.6, grueso=.9, fuerza=1., desigual=1.0),
        pelo=dict(color=(.030, .024, .021), linea=([0, 14, 30, 44, 55, 63], [70, 72, 72, 58, 40, 17]), patilla=(-36, 12), nuca=-96, k=.92, canas=.25)))

# El Chiflo, 1975, forty. Cheeks always full of air; small wet eyes, for he cries at his own tunes.
who('chiflo', sex=-.4, lean={1: (.1, 6), 2: (.4, 6)}, lam=5, soft=120, most=5.5, marks=.45, neck=1.12, eye=.95, lids=(1.6, -.5), crook=1.3,
    push=[((0, -40, 46), (11, 9, 12), (0, 2.2, .8)), ((0, -16, 34), (9, 11, 15), (0, 0, -1.6)), ((17, -39, 30), (8, 8, 13), (2.0, .2, .4)), ((46, -44, 11), (18, 17, 20), (5.6, 0, 5.4)), ((48, -80, 2), (18, 17, 27), (2.6, -.6, 1.4)), ((0, -120, 6), (26, 13, 24), (0, -4.6, 5.0)), ((0, -104, 23), (13, 10, 14), (0, 2.0, 1.0)), ((0, -60, 32), (14, 7, 9), (0, 0, 1.6)), ((31, 9, 21), (18, 6, 11), (0, -.8, .8)), ((31, -16, 16), (14, 5, 9), (0, -.6, 1.4))],
    mix=dict(browInnerUp_L=.30, browInnerUp_R=.26, mouthSmile_L=.06, mouthSmile_R=.04),
    arrugas=dict(frente=.18, entrecejo=.06, patas=.24, ojera=.34, ojera_w=1.4, naso=.24, boca=.10, labio=.06, cuello=.40),
    piel=dict(foto=('m3', 'ortiz'), grano=.9, tono=(.360, .218, .150), rojo=1.6, ojeras=.9, manchado=1.4, lunares=7, sol=.3, labios=(.280, .092, .075), labio_k=.74, venas=.7, seco=.02, basto=.8, iris=(.050, .026, .011), ojo_rojo=1.1, poros=.07, poro=.17, dientes=(.56, .46, .30),
        barba=dict(color=(.045, .036, .031), fondo=(.140, .102, .085), k=.75, largo=.8, n=14000, grueso=.75, canas=(.12, .10, .09)),
        cejas=dict(linea=[(10, 14.5), (19, 18.5), (30, 21), (42, 19), (51, 13), (58, 6.5)], alto=9.5, n=900, largo=9.2, color=(.024, .018, .015), sombra=.5, dentro=.55, grueso=.9, fuerza=.95),
        pelo=dict(color=(.024, .019, .016), linea=([0, 14, 30, 44, 55, 63], [72, 70, 63, 52, 36, 15]), patilla=(-48, 17), nuca=-98, k=.95)))

# Washington Irving at forty-five, a lodger in the Callejón del Agua. A soft bookish face, never in a hurry, sunburnt on a skin not made for it. (After the painted portraits of his years in Spain.)
who('irving', sex=-.3, lean={1: (-1.4, 7), 2: (.4, 6)}, lam=5, soft=120, most=5., marks=.5, neck=1.0, eye=1.0, lids=(1.7, -.1), crook=1.0,
    push=[((0, -40, 47), (9, 8, 12), (0, .8, .8)), ((0, -16, 34), (8, 10, 14), (0, 0, .6)), ((46, -44, 10), (17, 18, 20), (2.4, -.8, 1.8)), ((46, -78, 3), (17, 16, 26), (1.6, -1.6, .8)), ((0, -120, 6), (26, 13, 22), (0, -3.6, 4.4)), ((0, -104, 23), (12, 10, 14), (0, 1.0, 1.8)), ((31, 13, 23), (18, 6, 11), (0, .8, .6))],
    mix=dict(browInnerUp_L=.12, browInnerUp_R=.14, mouthSmile_L=.09, mouthSmile_R=.05),
    arrugas=dict(frente=.18, entrecejo=.12, patas=.28, ojera=.26, ojera_w=1.5, naso=.32, boca=.14, labio=.06, cuello=.36),
    piel=dict(marcas=[(44, -18, 1.0)], foto=('m5', 'm0'), tono=(.460, .310, .235), rojo=1.7, ojeras=.8, manchado=1.3, lunares=5, pecas=(160, .22), sol=.5, labios=(.330, .125, .105), labio_k=.70, venas=.7, seco=.04, basto=.3, iris=(.075, .105, .120), ojo_rojo=.5, poros=.05, poro=.15, dientes=(.62, .54, .40),
        barba=dict(color=(.090, .058, .040), fondo=(.300, .215, .170), k=.4, largo=.7, n=9000, grueso=.65, fuerza=.55),
        cejas=dict(linea=[(11, 13), (20, 17), (31, 20), (43, 19), (52, 13.5), (59, 7)], alto=8.0, n=720, largo=9.0, color=(.050, .032, .022), sombra=.42, dentro=.5, grueso=.85, fuerza=.9),
        pelo=dict(color=(.038, .025, .018), linea=([0, 14, 30, 44, 55, 63], [70, 72, 70, 57, 40, 17]), patilla=(-46, 15), nuca=-97, k=.92)))

# Bartolomé Esteban Murillo at fifty-odd. Round, warm, fond of everybody's face and of his dinner. (After his self-portrait.)
who('murillo', sex=-.4, lean={1: (-.6, 6), 2: (.6, 6)}, lam=5, soft=120, most=5., marks=.5, neck=1.08, eye=.98, lids=(1.7, -.4), crook=1.2,
    push=[((0, -40, 47), (10, 8, 12), (0, .8, .8)), ((17, -39, 30), (8, 8, 13), (1.4, 0, .3)), ((46, -36, 11), (17, 16, 19), (3.2, .4, 3.0)), ((46, -78, 4), (17, 16, 25), (2.8, -2.0, 1.4)), ((38, -60, 16), (12, 12, 15), (1.4, -1.0, 1.8)), ((0, -120, 6), (28, 13, 25), (0, -5.0, 5.4)), ((0, -104, 23), (12, 9, 14), (0, 1.4, 1.4)), ((31, 12, 22), (18, 6, 11), (0, -.4, .8))],
    mix=dict(browInnerUp_L=.10, browInnerUp_R=.10, mouthSmile_L=.15, mouthSmile_R=.12),
    arrugas=dict(frente=.24, entrecejo=.10, patas=.38, ojera=.32, ojera_w=1.5, naso=.46, boca=.16, labio=.08, cuello=.48),
    piel=dict(foto=('m1', 'm3'), grano=1.0, tono=(.390, .238, .165), rojo=1.45, ojeras=.8, manchado=1.3, lunares=6, sol=.3, labios=(.300, .090, .072), labio_k=.74, venas=.6, seco=.02, basto=.6, iris=(.050, .026, .011), ojo_rojo=.6, poros=.07, poro=.17, dientes=(.58, .48, .33),
        barba=dict(color=(.045, .034, .028), fondo=(.165, .115, .092), k=.6, largo=.7, n=12000, grueso=.7, canas=(.20, .18, .16)),
        cejas=dict(linea=[(10, 13), (19, 17.5), (30, 21), (42, 20), (52, 14.5), (59, 8)], alto=9.0, n=850, largo=9.6, color=(.024, .017, .014), sombra=.5, dentro=.55, grueso=.9, fuerza=.95),
        pelo=dict(color=(.022, .016, .014), linea=([0, 14, 30, 44, 55, 63], [74, 73, 68, 55, 39, 16]), patilla=(-34, 13), nuca=-97, k=.94)))

# Juan de Valdés Leal, painter of rot. Yellow, dry and always right; the corners of the mouth have been coming down since 1660.
who('valdesleal', sex=-.6, lean={1: (-.8, 6), 2: (1.0, 6)}, lam=5, soft=120, most=5.5, marks=.5, neck=.92, eye=.96, lids=(2.3, .2), crook=1.7,
    push=[((0, -40, 46), (9, 8, 12), (0, -2.0, 1.2)), ((0, -15, 34), (8, 10, 15), (0, 0, 1.8)), ((44, -46, 12), (15, 17, 17), (-4.4, 0, -3.2)), ((47, -17, 11), (13, 8, 16), (1.6, 0, 2.2)), ((62, 22, -8), (14, 22, 22), (-2.8, 0, 0)), ((50, -80, 0), (18, 17, 27), (-1.8, .6, 0)), ((0, -104, 23), (12, 10, 14), (0, -1.6, 1.8)), ((0, -58, 31), (18, 6, 9), (0, -1.0, -.8)), ((31, 13, 24), (19, 6, 11), (0, -1.8, 2.4)), ((31, -16, 16), (14, 5, 9), (0, -.7, 1.2))],
    mix=dict(browDown_L=.16, browDown_R=.09, mouthFrown_L=.17, mouthFrown_R=.13),
    arrugas=dict(frente=.34, entrecejo=.52, patas=.34, ojera=.40, ojera_w=1.4, naso=.60, boca=.52, labio=.14, mejilla=.24, cuello=.58),
    piel=dict(marcas=[(26, 34, 1.5, .4)], foto=('m10', 'm3'), grano=1.05, tono=(.375, .250, .152), rojo=.55, ojeras=1.35, manchado=1.4, lunares=9, sol=.4, labios=(.235, .100, .078), labio_k=.60, venas=.4, seco=.06, basto=.7, iris=(.045, .026, .012), ojo_rojo=1.0, poros=.07, poro=.18, dientes=(.48, .38, .22),
        barba=dict(color=(.050, .040, .034), fondo=(.165, .125, .096), k=.75, largo=.8, n=13000, grueso=.7, canas=(.26, .24, .22)),
        cejas=dict(linea=[(8.5, 10), (18, 13.5), (29, 17), (41, 17.5), (52, 13), (60, 6)], alto=9.0, n=900, largo=9.8, color=(.026, .020, .017), sombra=.55, dentro=.7, grueso=.9, fuerza=1., desigual=1.2),
        pelo=dict(color=(.040, .032, .028), linea=([0, 14, 30, 44, 55, 63], [96, 94, 86, 66, 46, 19]), patilla=(-34, 12), nuca=-97, k=.88, calva=.85, atras=1., bulto=.12, ralo=12, canas=.3)))

# The water-seller of Velázquez. Fifty summers of carrying a jar at noon: skin like the jar, every line full of the road, and the dignity of a bishop. (After the painting.)
who('aguador', solo_pintado=True, sex=-.7, lean={1: (-.4, 6), 2: (2.2, 6)}, lam=4, soft=110, most=5.5, marks=.5, neck=.96, eye=.95, lids=(2.4, -.4), crook=1.9,
    push=[((0, -40, 46), (10, 9, 13), (0, -1.6, 1.8)), ((0, -15, 34), (9, 10, 15), (0, 0, 2.0)), ((17, -39, 30), (8, 8, 13), (1.6, -.3, .4)), ((44, -46, 12), (15, 17, 17), (-4.8, 0, -3.4)), ((47, -17, 11), (13, 8, 16), (2.2, 0, 2.6)), ((62, 22, -8), (14, 22, 22), (-2.6, 0, 0)), ((31, 13, 24), (20, 6.5, 11), (0, -1.6, 2.8)), ((31, 4, 9), (17, 12, 14), (0, 0, -2.0)), ((44, -82, 8), (12, 11, 18), (.8, -2.8, 1.2)), ((80, -40, -76), (16, 24, 26), (1.4, -2.8, 0)), ((31, -16, 16), (14, 5, 9), (0, -.8, 1.4))],
    mix=dict(browInnerUp_L=.10, browInnerUp_R=.07, mouthFrown_L=.07, mouthFrown_R=.07),
    arrugas=dict(frente=.60, entrecejo=.44, patas=.64, ojera=.46, ojera_w=1.4, naso=.64, boca=.40, labio=.18, mejilla=.60, cuello=.85),
    piel=dict(marcas=[(-33, -34, 1.5, .5)], foto=('m14', 'm10'), grano=1.25, tono=(.255, .135, .082), rojo=1.0, ojeras=.95, manchado=1.9, lunares=9, sol=.9, labios=(.190, .078, .060), labio_k=.58, venas=.4, seco=.10, basto=1.0, iris=(.045, .023, .010), ojo_rojo=1.0, poros=.09, poro=.22, dientes=(.46, .36, .21),
        barba=dict(color=(.150, .132, .115), fondo=(.100, .074, .060), k=1.45, largo=3.6, n=34000, grueso=.9, canas=(.50, .47, .43)),
        cejas=dict(linea=[(9, 11.5), (18, 15.5), (29, 19), (41, 18), (51, 13), (59, 6)], alto=11.0, n=950, largo=11.0, color=(.045, .038, .033), sombra=.55, dentro=.7, grueso=.95, fuerza=1., desigual=1.3),
        pelo=dict(color=(.055, .047, .042), linea=([0, 14, 30, 44, 55, 63], [74, 72, 66, 54, 38, 16]), patilla=(-40, 14), nuca=-98, k=.95, canas=.5)))

# Miguel de Mañara, who had it carved on his slab that he was the worst man in the world and has been embarrassed since. Long and thin as in his portrait; at one corner of the mouth the beginning of a joke.
who('manara', solo_pintado=True, sex=-.5, lean={1: (-1.2, 7), 2: (.9, 6)}, lam=5, soft=120, most=5.5, marks=.5, neck=.86, eye=1.0, lids=(2.3, .2), crook=1.8,
    push=[((0, -40, 47), (8, 8, 12), (0, -1.8, 1.2)), ((0, -15, 34), (7, 10, 15), (0, 0, 2.2)), ((17, -39, 30), (8, 8, 13), (-1.0, .2, 0)), ((44, -46, 12), (15, 18, 17), (-6.0, 0, -4.2)), ((47, -16, 11), (13, 8, 16), (1.8, .8, 2.4)), ((62, 22, -8), (14, 22, 22), (-3.8, 0, 0)), ((50, -80, 0), (18, 19, 28), (-3.6, 0, 0)), ((0, -104, 23), (12, 11, 15), (0, -4.0, 2.0)), ((31, 4, 9), (17, 12, 14), (0, 0, -2.0)), ((31, 14, 24), (18, 6, 11), (0, .2, 1.8))],
    mix=dict(browInnerUp_L=.14, browInnerUp_R=.20, browOuterUp_R=.08, mouthSmile_L=.18, mouthSmile_R=.02),
    arrugas=dict(frente=.36, entrecejo=.22, patas=.40, ojera=.44, ojera_w=1.4, naso=.54, boca=.36, labio=.10, mejilla=.36, cuello=.60),
    piel=dict(marcas=[(-20, 26, 1.0)], foto=('m0', 'm10'), grano=1.0, tono=(.430, .290, .215), rojo=.75, ojeras=1.3, manchado=1.1, lunares=6, sol=.3, labios=(.285, .115, .095), labio_k=.62, venas=.6, seco=.07, basto=.5, iris=(.060, .046, .026), ojo_rojo=.9, poros=.055, poro=.16, dientes=(.55, .45, .30),
        barba=dict(color=(.190, .150, .115), fondo=(.300, .215, .165), k=.5, largo=.7, n=10000, grueso=.65, fuerza=.6, canas=(.45, .42, .38)),
        cejas=dict(linea=[(10, 12.5), (20, 17.5), (31, 21.5), (43, 20.5), (53, 14.5), (60, 7)], alto=7.5, n=640, largo=9.5, color=(.120, .092, .070), sombra=.32, dentro=.55, grueso=.85, fuerza=.95, desigual=1.2),
        pelo=dict(color=(.170, .132, .098), linea=([0, 14, 30, 44, 55, 63], [92, 90, 82, 64, 45, 18]), patilla=(-30, 11), nuca=-96, k=.8, calva=.55, atras=1., bulto=.12, ralo=14, canas=.5)))

# The weaver who carries the green banner of 1521. Forty-five, a jaw like a man's; hungry once, angry since, and no longer surprised.
who('tejedora', solo_pintado=True, sex=.85, lean={1: (-.5, 6), 2: (.6, 6)}, lam=5, soft=130, most=5., marks=.45, neck=.96, eye=.98, lids=(2.0, 0.), crook=1.7,
    push=[((0, -40, 46), (9, 8, 12), (0, .4, 1.0)), ((0, -16, 34), (8, 10, 15), (1.0, 0, 1.6)), ((17, -39, 30), (8, 8, 13), (1.2, 0, .3)), ((47, -18, 10), (14, 9, 17), (2.4, .2, 2.2)), ((43, -48, 13), (14, 15, 16), (-2.6, 0, -2.0)), ((50, -80, 0), (17, 15, 26), (2.4, -.8, 0)), ((0, -102, 24), (14, 10, 15), (0, -.8, 2.4)), ((31, 13, 23), (19, 6, 10), (0, -1.2, 1.4)), ((0, -58, 31), (18, 5, 9), (0, 0, -.6))],
    mix=dict(browDown_L=.10, browDown_R=.12, mouthFrown_L=.08, mouthFrown_R=.06),
    arrugas=dict(frente=.28, entrecejo=.34, patas=.36, ojera=.32, ojera_w=1.4, naso=.40, boca=.28, labio=.20, mejilla=.20, cuello=.48),
    piel=dict(marcas=[(36, -56, 1.3, .5)], foto=('f13', 'f7'), grano=1.15, tono=(.300, .172, .112), rojo=1.15, ojeras=1.0, manchado=1.7, lunares=9, sol=.8, labios=(.235, .088, .070), labio_k=.60, venas=.5, seco=.09, basto=.4, iris=(.055, .040, .018), ojo_rojo=.7, poros=.06, poro=.17, dientes=(.54, .44, .28), cicatrices=[dict(p=[(20, 30), (26, 26), (31, 20)], w=.7, h=.14)],
        cejas=dict(linea=[(10, 12), (19, 16), (30, 19.5), (42, 18.5), (52, 13), (59, 7)], alto=7.5, n=720, largo=8.6, color=(.028, .020, .016), sombra=.48, dentro=.5, grueso=.88, fuerza=.95, desigual=1.1),
        pelo=dict(color=(.032, .024, .019), linea=([0, 20, 40, 52, 60, 66], [70, 68, 59, 45, 28, 9]), canas=.2)))

# The elder of the two weavers, sixty-six. Bald, long lip, a nose somebody broke for him at the granary door in 1521; keeps the count of the years out loud.
who('tejedor1', sex=-.5, lean={1: (-1.0, 6), 2: (1.9, 6)}, lam=4, soft=110, most=5.5, marks=.5, neck=.92, eye=.96, lids=(2.2, -.5), crook=2.2,
    push=[((0, -20, 37), (9, 10, 16), (-2.4, 0, .6)), ((0, -40, 46), (11, 9, 13), (1.2, -1.4, .8)), ((17, -39, 30), (8, 8, 13), (1.8, 0, .4)), ((0, -58, 31), (20, 7, 10), (0, -1.2, -1.6)), ((44, -46, 12), (15, 17, 17), (-4.0, 0, -3.0)), ((47, -17, 11), (13, 8, 16), (1.6, 0, 2.0)), ((62, 22, -8), (14, 22, 22), (-2.4, 0, 0)), ((0, -104, 23), (13, 10, 14), (0, 1.0, 2.6)), ((31, 12, 24), (19, 6, 11), (0, -1.4, 2.6)), ((80, -28, -78), (19, 34, 34), (3.0, -1.6, 0)), ((44, -82, 8), (12, 11, 18), (1.0, -2.8, 1.2)), ((31, -16, 16), (14, 5, 9), (0, -.8, 1.4))],
    mix=dict(browInnerUp_L=.18, browInnerUp_R=.10, mouthFrown_L=.05, mouthFrown_R=.10),
    arrugas=dict(frente=.54, entrecejo=.38, patas=.52, ojera=.46, ojera_w=1.4, naso=.60, boca=.44, labio=.26, mejilla=.42, cuello=.80),
    piel=dict(marcas=[(12, 48, 1.7, .5), (-50, 18, 1.3)], foto=('m10', 'm14'), grano=1.15, tono=(.330, .198, .134), rojo=1.1, ojeras=1.1, manchado=2.0, lunares=14, sol=.9, labios=(.240, .096, .076), labio_k=.58, venas=.8, seco=.07, basto=1.0, iris=(.080, .085, .070), ojo_rojo=.9, poros=.07, poro=.19, dientes=(.46, .36, .21),
        barba=dict(color=(.170, .150, .130), fondo=(.200, .148, .118), k=.7, largo=.8, n=13000, grueso=.75, canas=(.50, .47, .43)),
        cejas=dict(linea=[(10, 12), (19, 16.5), (30, 20), (42, 18.5), (52, 13), (59, 6)], alto=10.0, n=560, largo=11.0, color=(.180, .155, .130), sombra=.3, dentro=.55, grueso=.95, fuerza=.95, desigual=1.4),
        pelo=dict(color=(.150, .128, .106), linea=([0, 14, 30, 44, 55, 63], [98, 96, 90, 68, 47, 19]), patilla=(-34, 12), nuca=-97, k=.8, calva=.95, atras=1., bulto=.12, ralo=12, canas=.7)))

# The younger one, thirty-six: broad, slow to anger and slower to let go. One brow grown over the nose, ears of a wrestler.
who('tejedor2', sex=-.8, lean={1: (-.2, 6), 2: (0., 6)}, lam=5, soft=120, most=5., marks=.5, neck=1.16, eye=.95, lids=(1.7, .1), crook=1.5,
    push=[((0, -40, 45), (11, 9, 12), (0, 1.0, .6)), ((0, -18, 34), (9, 10, 15), (.8, 0, -.8)), ((17, -39, 30), (8, 8, 13), (2.2, 0, .4)), ((48, -76, 2), (18, 17, 27), (3.4, -1.0, .8)), ((46, -34, 11), (16, 15, 19), (1.6, 0, 1.6)), ((0, -102, 24), (15, 10, 15), (0, -.6, 2.6)), ((31, 12, 24), (21, 6.5, 11), (0, -2.0, 3.0)), ((0, 12, 30), (9, 7, 10), (0, 0, 1.4)), ((0, -66, 31), (22, 8, 10), (0, 0, 1.0)), ((80, -20, -76), (15, 20, 25), (2.0, 0, 0), 1)],
    mix=dict(browDown_L=.14, browDown_R=.09, mouthFrown_L=.05, mouthFrown_R=.05),
    arrugas=dict(frente=.20, entrecejo=.24, patas=.18, ojera=.22, ojera_w=1.5, naso=.26, boca=.10, labio=.05, cuello=.30),
    piel=dict(foto=('m1', 'm11'), grano=1.05, tono=(.300, .172, .112), rojo=1.2, ojeras=1.0, manchado=1.5, lunares=8, sol=.6, labios=(.245, .086, .068), labio_k=.68, venas=.4, seco=.05, basto=1.0, viruelas=(60, .24), iris=(.040, .021, .010), ojo_rojo=.7, poros=.08, poro=.20, dientes=(.54, .44, .28),
        barba=dict(color=(.036, .028, .024), fondo=(.105, .076, .063), k=1.05, largo=1.0, n=17000, grueso=.8, canas=(.05, .04, .035)),
        cejas=dict(linea=[(3, 10), (12, 13), (24, 16.5), (37, 17.5), (50, 13.5), (59, 6.5)], alto=10.5, n=1250, largo=9.6, color=(.020, .015, .013), sombra=.6, dentro=.8, grueso=.95, fuerza=1.),
        pelo=dict(color=(.020, .015, .013), linea=([0, 14, 30, 44, 55, 63], [64, 63, 58, 48, 34, 14]), patilla=(-36, 14), nuca=-98, k=.96)))

# The sereno and the third beggar: sixty, eyes that have watched the street at night for thirty years.
who('grey', solo_pintado=True, sex=-.8, lean={1: (-.8, 6), 2: (2.0, 6)}, lam=4, soft=110, most=5.5, marks=.5, neck=1.04, eye=.95, lids=(2.7, -.8), crook=1.8,
    push=[((0, -40, 46), (12, 9, 13), (0, -.4, 1.6)), ((17, -39, 30), (8, 8, 13), (2.2, -.2, .6)), ((0, -16, 34), (9, 10, 15), (0, 0, .8)), ((46, -34, 11), (16, 14, 19), (2.0, -.6, 2.0)), ((47, -80, 4), (16, 14, 22), (2.0, -2.6, 1.2)), ((31, 13, 24), (20, 6.5, 11), (0, -2.0, 2.8)), ((31, -16, 16), (15, 6, 10), (0, -1.2, 2.2)), ((31, -26, 13), (14, 5, 9), (0, 0, -1.2)), ((0, -120, 6), (26, 13, 24), (0, -3.6, 4.0)), ((0, -102, 24), (13, 10, 14), (0, 0, 1.6))],
    mix=dict(browInnerUp_L=.16, browInnerUp_R=.10, mouthFrown_L=.05, mouthFrown_R=.04),
    arrugas=dict(frente=.50, entrecejo=.36, patas=.50, ojera=.62, ojera_w=1.4, naso=.58, boca=.36, labio=.16, mejilla=.34, cuello=.70),
    piel=dict(marcas=[(39, -46, 1.4, .6)], foto=('m14', 'm9'), grano=1.1, tono=(.330, .190, .130), rojo=1.6, ojeras=1.35, manchado=1.9, lunares=10, sol=.6, labios=(.240, .090, .072), labio_k=.62, venas=1.2, seco=.06, basto=1.3, iris=(.062, .050, .030), ojo_rojo=1.3, poros=.10, poro=.21, dientes=(.46, .35, .20),
        barba=dict(color=(.190, .160, .135), fondo=(.190, .135, .105), k=1.2, largo=2.4, n=22000, grueso=.85, canas=(.52, .48, .43)),
        cejas=dict(linea=[(9, 11), (18, 15.5), (29, 19), (41, 18), (51, 12.5), (59, 5.5)], alto=11.5, n=800, largo=12.0, color=(.110, .094, .080), sombra=.4, dentro=.7, grueso=1.0, fuerza=.95, desigual=1.4),
        pelo=dict(color=(.175, .152, .128), linea=([0, 14, 30, 44, 55, 63], [80, 78, 70, 58, 42, 18]), patilla=(-38, 13), nuca=-98, k=.9, canas=.7)))

# The beggar of the green and white scarf, thirty-eight, from Dakar by way of three seasons of strawberries. Tired, polite, watches everything.
who('beanie', sex=-.6, lean={2: (.2, 6)}, lam=3, soft=100, most=7., marks=.7, neck=1.0, eye=1.0, lids=(1.9, -.2), crook=1.2,
    push=[((17, -39, 30), (9, 9, 14), (4.0, .3, .8)), ((0, -14, 34), (10, 12, 15), (0, 0, -2.8)), ((0, -40, 47), (11, 9, 12), (0, .6, -1.6)), ((0, -64, 28), (28, 17, 18), (0, 0, 2.4)), ((0, -57, 31), (21, 5, 9), (0, 1.7, 2.6)), ((0, -69.5, 29), (20, 6, 9), (0, -1.7, 3.0)), ((0, 13, 28), (40, 7, 12), (0, 0, -1.2)), ((0, -54, 31), (19, 4, 9), (0, 1.5, 1.0)), ((0, -76, 27), (18, 5, 9), (0, -1.9, 1.2)), ((47, -20, 11), (14, 9, 17), (1.6, .4, 1.6)), ((44, -48, 12), (15, 16, 17), (-2.0, 0, -1.4))],
    mix=dict(browInnerUp_L=.12, browInnerUp_R=.08),
    arrugas=dict(frente=.24, entrecejo=.20, patas=.18, ojera=.32, ojera_w=1.4, naso=.34, boca=.14, labio=.05, cuello=.36),
    piel=dict(foto=('m4', 'm7'), grano=1.0, tono=(.112, .054, .032), rojo=.55, ojeras=.9, manchado=1.3, lunares=8, sol=.1, labios=(.150, .066, .056), labio_k=.55, venas=.0, seco=.10, basto=.5, iris=(.024, .011, .006), ojo_rojo=1.1, poros=.06, poro=.17, dientes=(.66, .58, .46), cicatrices=[dict(p=[(-40, 24), (-45, 20), (-48, 13)], w=.8, h=.16)],
        barba=dict(color=(.014, .011, .010), fondo=(.030, .021, .018), k=1.15, largo=1.6, n=20000, grueso=.8, canas=(.10, .09, .08)),
        cejas=dict(linea=[(10, 12.5), (19, 16.5), (30, 19), (42, 18), (52, 13), (59, 7)], alto=8.5, n=850, largo=7.5, color=(.010, .008, .008), sombra=.6, dentro=.5, grueso=.9, fuerza=.95),
        pelo=dict(color=(.012, .010, .009), linea=([0, 14, 30, 44, 55, 63], [66, 65, 60, 50, 36, 15]), patilla=(-40, 14), nuca=-96, k=.95)))

# The beggar of the straw hat, forty-one, from Tangier. Fine long face, a beard kept short with somebody's scissors, eyes that miss nothing.
who('wood', hoy='m2', solo_pintado=True, sex=-.5, lean={1: (-.5, 5), 2: (.3, 6)}, lam=4, soft=110, most=6., marks=.6, neck=.94, eye=1.02, lids=(1.8, .1), crook=1.3,
    push=[((0, -40, 47), (9, 8, 12), (0, -1.0, 1.2)), ((0, -16, 34), (8, 10, 15), (0, 0, 1.6)), ((44, -46, 12), (15, 17, 17), (-3.0, 0, -2.2)), ((47, -18, 11), (13, 8, 16), (1.6, .2, 1.8)), ((50, -80, 0), (18, 17, 27), (-1.6, 0, 0)), ((0, -66, 31), (20, 8, 9), (0, 0, .6))],
    mix=dict(browInnerUp_L=.08, browInnerUp_R=.12, mouthSmile_L=.03),
    arrugas=dict(frente=.26, entrecejo=.24, patas=.30, ojera=.38, ojera_w=1.4, naso=.36, boca=.16, labio=.06, mejilla=.18, cuello=.42),
    piel=dict(marcas=[(25, -22, 1.2, .4)], foto=('m7', 'm2'), grano=1.05, tono=(.195, .106, .066), rojo=.75, ojeras=1.25, manchado=1.4, lunares=10, sol=.4, labios=(.180, .078, .064), labio_k=.60, venas=.1, seco=.08, basto=.5, iris=(.034, .017, .008), ojo_rojo=1.0, poros=.06, poro=.18, dientes=(.58, .49, .34),
        barba=dict(color=(.020, .016, .014), fondo=(.055, .038, .031), k=1.2, largo=2.0, n=22000, grueso=.8, canas=(.16, .14, .12)),
        cejas=dict(linea=[(9, 12), (18, 16), (29, 19.5), (41, 19), (52, 14), (60, 7)], alto=9.5, n=950, largo=9.4, color=(.014, .011, .010), sombra=.6, dentro=.6, grueso=.92, fuerza=1.),
        pelo=dict(color=(.015, .012, .011), linea=([0, 14, 30, 44, 55, 63], [70, 69, 64, 53, 38, 16]), patilla=(-44, 14), nuca=-97, k=.95)))


# ---------------------------------------------------------------- those who had no head of their own (they wore one of the street, or somebody else's)
# La abuela, Esperanza, seventy-five and dead since 2006, which has not stopped her. "The same chin": she is Espe's blood. Small, round, all apple cheeks and glasses; she looks at you as one looks at a plate that comes back full.
who('abuela', hoy='f8', peluca=True, familia=('espe', .8), azar=(41, .25), most=0, solo_pintado=True, sex=2.4, lean={0: (-1.1, 9), 1: (-.3, 8), 2: (.7, 9)}, lam=11, neck=1.02, eye=1.05, lids=(2.3, -.2), crook=1.7,
    push=[((0, -40, 47), (11, 9, 13), (0, .6, .8)), ((17, -39, 30), (8, 8, 13), (1.0, .2, .2)), ((0, -14, 32), (8, 11, 14), (0, 0, -1.6)), ((44, -34, 12), (19, 15, 21), (6.4, 1.6, 7.5)), ((50, -58, 4), (20, 18, 24), (7.5, .4, 5.0)), ((44, -86, 6), (17, 14, 22), (6.0, -1.6, 3.6)), ((0, -122, 4), (34, 16, 28), (0, -3.0, 9.0)), ((0, -104, 23), (13, 10, 14), (0, 2.6, .6)), ((27, -63, 20), (11, 9, 14), (.8, 1.8, 0)), ((0, 13, 27), (46, 8, 14), (0, .4, -1.8)), ((0, 40, 20), (44, 20, 20), (0, 0, 1.2)),
          ((0, -57, 31), (18, 4.5, 9), (0, .2, .2)), ((0, -69, 29), (15, 5, 9), (0, -.2, .8)), ((31, 11, 22), (19, 6, 11), (0, -1.0, .6)), ((31, -16, 16), (15, 5, 9), (0, -1.0, 2.0)), ((0, -50, 34), (12, 5, 9), (0, 0, -.8)), ((80, -36, -76), (18, 28, 30), (1.6, -3.4, 0)), ((62, 16, -8), (13, 20, 21), (-1.6, 0, 0))],
    mix=dict(browInnerUp_L=.20, browInnerUp_R=.16, mouthSmile_L=.26, mouthSmile_R=.20),
    arrugas=dict(frente=.46, entrecejo=.16, patas=.78, ojera=.50, ojera_w=1.4, naso=.66, boca=.44, labio=.62, mejilla=.44, cuello=.85),
    piel=dict(marcas=[(27, -78, 1.5, .9), (-46, -18, 1.3), (-14, 34, 1.1)], foto=('f8', 'f0'), grano=1.15, tono=(.385, .250, .176), rojo=1.45, ojeras=.95, manchado=1.9, lunares=12, sol=.65, labios=(.285, .105, .088), labio_k=.58, venas=1.0, seco=.06, basto=.9, iris=(.050, .023, .0100), velo=.06, ojo_rojo=.8, poros=.05, poro=.16, dientes=(.55, .46, .32),
        cejas=dict(linea=[(10.5, 13), (20, 17.5), (31, 20.5), (43, 19), (52, 13.5), (58, 7.5)], alto=6.0, n=240, largo=7.6, color=(.300, .275, .245), sombra=.16, dentro=.4, grueso=.8, fuerza=.85, desigual=.8),
        pelo=dict(color=(.470, .440, .400), linea=([0, 20, 40, 52, 60, 66], [69, 67, 58, 45, 28, 9]), canas=.7, k=.88)))

# Brother Facundo of La Caridad, sixty. Round, bald, soft: he was born to tuck people in.
who('facundo', hoy='m14', calma=1, azar=(152, .85), most=0, solo_pintado=True, sex=-.35, lean={0: (.6, 7), 1: (-.8, 8), 2: (.8, 9)}, lam=11, neck=1.12, eye=1.0, lids=(1.9, -.1), crook=1.4,
    push=[((0, -40, 47), (12, 10, 13), (0, .6, 1.4)), ((17, -39, 30), (8, 8, 13), (1.6, .2, .4)), ((46, -36, 10), (18, 16, 20), (6.0, 0, 5.4)), ((48, -74, 4), (18, 17, 25), (7.0, -2.4, 3.6)), ((36, -88, 12), (15, 12, 18), (3.0, -2.6, 3.0)), ((0, -120, 6), (32, 15, 27), (0, -4.0, 7.0)), ((0, -104, 24), (13, 9, 14), (0, .8, .6)), ((25, -65, 22), (8, 7, 12), (.6, 1.6, -.4)), ((0, 44, 18), (44, 22, 20), (0, 0, 1.6)), ((31, -16, 16), (15, 5, 9), (0, -.6, 1.6)), ((31, 12, 23), (19, 6, 11), (0, .6, .8)), ((0, -69, 29), (15, 5, 9), (0, -.6, 1.2)), ((80, -30, -78), (18, 34, 34), (2.6, -1.0, 1.0))],
    mix=dict(browInnerUp_L=.26, browInnerUp_R=.22, mouthSmile_L=.24, mouthSmile_R=.26),
    arrugas=dict(frente=.34, entrecejo=.10, patas=.50, ojera=.34, ojera_w=1.5, naso=.46, boca=.24, labio=.06, mejilla=.14, cuello=.55),
    piel=dict(marcas=[(-30, 44, 1.4, .5)], foto=('m14', 'm6'), grano=1.0, tono=(.420, .268, .194), rojo=1.7, ojeras=.75, manchado=1.4, lunares=7, sol=.25, labios=(.320, .125, .104), labio_k=.70, venas=1.0, seco=-.02, basto=.9, iris=(.058, .032, .013), ojo_rojo=.6, poros=.08, poro=.19, dientes=(.56, .47, .33),
        barba=dict(color=(.110, .098, .088), fondo=(.190, .140, .118), k=.45, largo=.6, n=9000, grueso=.75, canas=(.50, .47, .43)),
        cejas=dict(linea=[(9.5, 13.5), (19, 18), (30, 21.5), (42, 20.5), (52, 14.5), (59, 7.5)], alto=8.5, n=520, largo=8.6, color=(.105, .088, .074), sombra=.35, dentro=.5, grueso=.85, fuerza=.85, desigual=.8, canas=(.35, (.40, .37, .33))),
        pelo=dict(color=(.170, .150, .130), linea=([0, 14, 30, 44, 55, 63], [97, 95, 88, 62, 42, 16]), calva=1.0, patilla=(-26, 11), nuca=-98, k=.8, ralo=20, canas=.6)))

# Brother Bernardo, sixty-five. He holds himself as he holds the bell: by the top, and still. Long bones, long lip, grey crop.
who('bernardo', hoy='m13', calma=1, azar=(2, .85), most=0, solo_pintado=True, sex=-.75, lean={0: (.2, 6), 1: (-1.4, 8), 2: (1.5, 9)}, lam=11, neck=.93, eye=.97, lids=(2.7, -.1), crook=1.6,
    push=[((0, -40, 46), (9, 9, 13), (0, -2.8, 1.8)), ((0, -14, 34), (7, 10, 15), (0, 0, 2.6)), ((17, -39, 30), (8, 8, 13), (-.6, 0, 0)), ((44, -48, 12), (15, 17, 18), (-5.4, 0, -4.0)), ((47, -18, 11), (13, 8, 17), (1.4, .4, 2.0)), ((50, -80, 0), (17, 17, 26), (-2.4, .6, 0)), ((0, -106, 21), (14, 12, 18), (0, -3.6, 1.6)), ((0, -57, 31), (20, 5, 9), (0, -1.6, -1.8)), ((0, -69, 29), (17, 5, 9), (0, 1.0, -1.6)), ((0, -51, 33), (13, 5, 9), (0, 0, .4)), ((31, 13, 24), (20, 6.5, 11), (0, -1.4, 2.2)), ((31, 3, 9), (17, 12, 14), (0, 0, -2.0)), ((31, -17, 15), (15, 5, 9), (0, -.8, 1.4)), ((62, 18, -8), (13, 20, 21), (-2.4, 0, 0)), ((80, -30, -78), (18, 34, 34), (2.6, -1.4, 1.4))],
    mix=dict(browOuterUp_L=.12, browOuterUp_R=.06, mouthFrown_L=.04, mouthFrown_R=.05),
    arrugas=dict(frente=.50, entrecejo=.34, patas=.46, ojera=.42, ojera_w=1.4, naso=.62, boca=.44, labio=.16, mejilla=.52, cuello=.90),
    piel=dict(marcas=[(41, -8, 1.4, .5), (-18, -92, 1.1)], foto=('m13', 'm10'), grano=1.15, tono=(.345, .222, .156), rojo=.9, ojeras=1.15, manchado=1.7, lunares=9, sol=.5, labios=(.240, .108, .090), labio_k=.56, venas=.7, seco=.05, basto=1.0, iris=(.066, .064, .056), ojo_rojo=.7, poros=.07, poro=.20, dientes=(.54, .44, .29),
        barba=dict(color=(.150, .138, .125), fondo=(.170, .138, .122), k=.7, largo=.8, n=13000, grueso=.75, canas=(.56, .53, .49)),
        cejas=dict(linea=[(9.5, 11.5), (19, 16.5), (30, 20.5), (42, 21), (52, 15.5), (60, 8)], alto=9.5, n=560, largo=11.0, color=(.150, .132, .115), sombra=.3, dentro=.55, grueso=.9, fuerza=.9, desigual=1.2, canas=(.45, (.48, .45, .41))),
        pelo=dict(color=(.260, .240, .215), linea=([0, 14, 30, 44, 55, 63], [80, 79, 74, 58, 40, 16]), patilla=(-34, 12), nuca=-97, k=.9, canas=.65)))

# Purificación, eighty or thereabouts, in the nightdress she came in. A small bird of good family who has been given soup before and has views on it.
who('purificacion', hoy='f7', peluca=True, azar=(29, .8), most=0, solo_pintado=True, sex=2.4, lean={0: (-1.4, 8), 1: (-.7, 8), 2: (1.2, 9)}, lam=11, neck=.76, eye=.98, lids=(2.8, -.5), crook=1.9,
    push=[((0, -40, 46), (8, 8, 12), (0, -1.4, .8)), ((0, -16, 35), (6, 11, 15), (0, 0, .6)), ((17, -39, 30), (8, 8, 13), (-1.0, 0, 0)), ((44, -47, 12), (15, 17, 18), (-5.0, 0, -4.0)), ((47, -18, 11), (13, 8, 16), (1.4, 0, 2.0)), ((46, -82, 6), (12, 12, 19), (1.0, -3.0, 1.2)), ((0, -57, 31), (20, 5, 9), (0, .2, -1.4)), ((0, -69, 29), (17, 5, 9), (0, .5, -.8)), ((25, -65, 22), (8, 7, 12), (-.6, 1.4, 0)), ((0, -104, 23), (12, 10, 14), (0, .4, 2.0)), ((0, 13, 27), (46, 8, 14), (0, .6, -1.6)), ((31, 11, 22), (19, 6, 11), (0, -2.0, 1.2)), ((31, 3, 9), (17, 12, 14), (0, 0, -2.2)), ((31, -16, 16), (14, 5, 9), (0, -.8, 1.2)), ((61, 18, -8), (14, 20, 20), (-2.8, 0, 0)), ((80, -36, -76), (18, 30, 30), (1.4, -3.6, .6))],
    mix=dict(browInnerUp_L=.08, browInnerUp_R=.12, browOuterUp_L=.24, browOuterUp_R=.10, mouthFrown_L=.03, mouthFrown_R=.07),
    arrugas=dict(frente=.52, entrecejo=.24, patas=.66, ojera=.50, ojera_w=1.3, naso=.62, boca=.60, labio=.80, mejilla=.60, cuello=1.0),
    piel=dict(marcas=[(-34, -40, 1.3, .4)], foto=('f0', 'f8'), grano=1.25, tono=(.440, .310, .236), rojo=.9, ojeras=1.2, manchado=2.0, lunares=14, sol=.7, labios=(.335, .130, .118), labio_k=.55, venas=1.2, seco=.07, basto=1.0, iris=(.070, .086, .092), velo=.12, ojo_rojo=.9, poros=.04, poro=.15, dientes=(.60, .51, .36),
        cejas=dict(linea=[(12, 13.5), (21, 18), (32, 21.5), (43, 19.5), (52, 13), (57, 7)], alto=4.2, n=170, largo=6.6, color=(.330, .300, .265), sombra=.14, dentro=.35, grueso=.75, fuerza=.8),
        pelo=dict(color=(.500, .480, .450), linea=([0, 20, 40, 52, 60, 66], [74, 72, 62, 47, 29, 9]), canas=.7, k=.8)))

# The usher of a summer cinema, thirty-three since 1964. Brilliantine, a pencil moustache, and the eyes of a man who has seen every film from the side.
who('acomodador', hoy='m11', calma=.8, peluca=True, azar=(10, .85), most=0, solo_pintado=True, sex=-.4, lean={0: (-.2, 6), 1: (-.7, 8), 2: (-.4, 9)}, lam=11, neck=.90, eye=1.02, lids=(2.4, .3), crook=1.2,
    push=[((0, -40, 47), (9, 8, 12), (0, -.8, 1.6)), ((0, -15, 34), (7, 10, 15), (0, 0, 1.8)), ((44, -48, 12), (15, 16, 17), (-3.6, 0, -2.6)), ((47, -19, 11), (13, 9, 17), (1.6, .4, 1.8)), ((52, -82, -2), (17, 17, 27), (-1.8, .6, 0)), ((0, -106, 22), (13, 10, 15), (0, -1.0, 1.8)), ((31, 13, 24), (20, 6.5, 11), (0, -.2, 1.0)), ((0, -69, 29), (14, 5, 9), (0, -.4, 1.2)), ((80, -28, -78), (18, 34, 34), (3.6, 0, 1.6))],
    mix=dict(browOuterUp_L=.04, browOuterUp_R=.16, mouthSmile_L=.03, mouthSmile_R=.10),
    arrugas=dict(frente=.14, entrecejo=.12, patas=.16, ojera=.24, ojera_w=1.5, naso=.26, boca=.12, labio=.03, mejilla=.10, cuello=.18),
    piel=dict(marcas=[(35, -28, 1.2, .3)], foto=('m12', 'm3'), grano=.95, tono=(.350, .218, .148), rojo=.8, ojeras=1.05, manchado=1.1, lunares=6, sol=.08, labios=(.265, .092, .074), labio_k=.74, venas=.15, seco=-.02, basto=.4, iris=(.034, .017, .008), ojo_rojo=.6, poros=.06, poro=.16, dientes=(.62, .53, .38),
        barba=dict(color=(.018, .014, .012), fondo=(.150, .108, .090), k=.42, largo=.5, n=9000, grueso=.7, canas=(.10, .09, .08), bigote=(3.4, 21, 1.)),
        cejas=dict(linea=[(9, 12.5), (19, 17), (30, 21.5), (42, 21.5), (52, 15.5), (59, 8)], alto=6.8, n=820, largo=7.8, color=(.016, .012, .010), sombra=.55, dentro=.6, grueso=.85, fuerza=.95),
        pelo=dict(color=(.013, .011, .010), linea=([0, 14, 30, 44, 55, 63], [73, 72, 66, 54, 38, 16]), patilla=(-15, 9), nuca=-96, k=.95)))

# Eusebio, seventy-five, retired from something with a counter. Big soft ears, a drop of an eye, white hair combed wet: he is here, he has his number.
who('eusebio', hoy='m15', calma=1, cuello='calle', azar=(509, .85), most=0, solo_pintado=True, sex=-.55, lean={0: (0., 6), 1: (-.7, 8), 2: (2.4, 9)}, lam=11, neck=.92, eye=.97, lids=(2.9, -.8), crook=2.0,
    push=[((0, -40, 45), (12, 10, 13), (0, -3.0, 2.8)), ((17, -39, 30), (8, 8, 13), (2.2, -.4, .6)), ((0, -20, 35), (9, 11, 15), (0, 0, .8)), ((44, -50, 12), (15, 16, 17), (-1.8, 0, -1.2)), ((46, -80, 6), (14, 13, 21), (2.0, -4.8, 1.8)), ((0, -120, 6), (24, 13, 23), (0, -4.0, 4.0)), ((0, -57, 31), (20, 5, 9), (0, -.8, -1.0)), ((0, -69, 29), (17, 5, 9), (0, -.6, .8)), ((0, -103, 23), (13, 10, 14), (0, .6, -.6)), ((31, 11, 22), (20, 6, 11), (0, -2.4, 1.8)), ((31, -16, 16), (15, 6, 10), (0, -1.4, 2.6)), ((31, -26, 13), (14, 5, 9), (0, 0, -1.2)), ((80, -32, -77), (18, 34, 34), (5.6, -4.2, 2.4)), ((62, 18, -8), (13, 20, 21), (-1.8, 0, 0))],
    mix=dict(browInnerUp_L=.34, browInnerUp_R=.28, mouthFrown_L=.03, mouthFrown_R=.02),
    arrugas=dict(frente=.60, entrecejo=.18, patas=.60, ojera=.70, ojera_w=1.4, naso=.64, boca=.50, labio=.34, mejilla=.46, cuello=1.0),
    piel=dict(marcas=[(-38, 26, 1.8, .4), (22, 52, 1.5), (48, -34, 1.3, .5)], foto=('m6', 'm14'), grano=1.2, tono=(.395, .262, .192), rojo=1.2, ojeras=1.25, manchado=2.1, lunares=14, sol=.8, labios=(.275, .125, .108), labio_k=.55, venas=1.3, seco=.05, basto=1.1, iris=(.064, .070, .062), velo=.10, ojo_rojo=1.2, poros=.07, poro=.19, dientes=(.52, .42, .27),
        barba=dict(color=(.260, .240, .215), fondo=(.240, .190, .165), k=.5, largo=.9, n=10000, grueso=.75, canas=(.60, .57, .52)),
        cejas=dict(linea=[(9.5, 12), (19, 17), (30, 20.5), (42, 18.5), (52, 12), (59, 4.5)], alto=10.5, n=420, largo=12.0, color=(.330, .305, .270), sombra=.18, dentro=.5, grueso=.95, fuerza=.9, desigual=1.4),
        pelo=dict(color=(.440, .420, .385), linea=([0, 14, 30, 44, 55, 63], [86, 84, 76, 60, 41, 16]), patilla=(-34, 12), nuca=-97, k=.75, ralo=18, canas=.7)))

# José María Blanco White (Seville 1775 - Liverpool 1841), as he was at sixty, after what the portraits of his own day say of him in words: a long narrow face, a high bare forehead, hair brushed forward from behind, large dark eyes, a long straight nose, thin lips and a great deal of bad health.
who('blancowhite', hoy='m0', calma=1, peluca=True, azar=(88, .55), most=0, solo_pintado=True, sex=-.3, lean={0: (-.2, 6), 1: (-1.6, 8), 2: (.9, 9)}, lam=11, neck=.93, eye=1.05, lids=(1.9, -.2), crook=1.3,
    push=[((0, -40, 46), (9, 9, 13), (0, -2.6, .8)), ((0, -14, 34), (7, 11, 15), (0, 0, 2.0)), ((17, -39, 30), (8, 8, 13), (-1.0, .2, -.2)), ((44, -46, 12), (15, 17, 18), (-5.6, 0, -4.2)), ((47, -17, 11), (13, 8, 17), (.8, .6, 1.4)), ((50, -80, 0), (18, 18, 27), (-4.4, .8, 0)), ((0, -106, 21), (14, 12, 18), (0, -3.0, .8)), ((0, -57, 31), (19, 5, 9), (0, -.4, -.8)), ((0, -69, 29), (15, 5, 9), (0, .3, 0)), ((0, 50, 16), (42, 20, 20), (0, 0, 2.6)), ((31, 13, 24), (20, 6.5, 11), (0, .4, .6)), ((31, 3, 9), (17, 12, 14), (0, 0, -1.6)), ((31, -16, 16), (14, 5, 9), (0, -.6, 1.4)), ((62, 18, -8), (13, 20, 21), (-2.4, 0, 0))],
    mix=dict(browInnerUp_L=.24, browInnerUp_R=.20, mouthSmile_L=.03, mouthFrown_R=.03),
    arrugas=dict(frente=.40, entrecejo=.30, patas=.36, ojera=.56, ojera_w=1.4, naso=.52, boca=.34, labio=.12, mejilla=.44, cuello=.70),
    piel=dict(foto=('inq', 'm3'), grano=1.0, tono=(.400, .278, .205), rojo=.65, ojeras=1.45, manchado=1.1, lunares=5, sol=.08, labios=(.265, .118, .102), labio_k=.62, venas=.5, seco=.03, basto=.5, iris=(.032, .017, .009), ojo_rojo=1.0, poros=.05, poro=.16, dientes=(.55, .45, .30),
        barba=dict(color=(.070, .062, .056), fondo=(.170, .132, .114), k=.5, largo=.6, n=10000, grueso=.72, canas=(.46, .43, .40)),
        cejas=dict(linea=[(9, 13), (18, 17.5), (29, 21.5), (41, 22), (52, 16.5), (59, 9)], alto=7.8, n=620, largo=8.8, color=(.055, .046, .040), sombra=.4, dentro=.55, grueso=.85, fuerza=.9, desigual=.8, canas=(.25, (.38, .35, .32))),
        pelo=dict(color=(.150, .135, .120), linea=([0, 14, 30, 44, 55, 63], [88, 85, 74, 56, 40, 16]), patilla=(-52, 15), nuca=-98, k=.85, canas=.6)))

# Monipodio, father and shelter of the thieves of Seville, as Cervantes wrote him in 1613: forty-five or forty-six, dark of face, one brow for both eyes, black beard and very thick, the eyes sunk; the coarsest and most ill-made barbarian in the world.
who('monipodio', hoy='aguador', azar=(626, .85), most=0, solo_pintado=True, sex=-1.5, lean={0: (1.2, 7), 1: (-.8, 8), 2: (.5, 9)}, lam=11, neck=1.18, eye=.95, lids=(2.4, .3), crook=2.0,
    push=[((0, -40, 46), (13, 10, 13), (0, -1.0, 3.2)), ((17, -39, 30), (9, 8, 13), (3.4, 0, .8)), ((0, -14, 34), (10, 11, 15), (0, 0, 3.2)), ((0, -22, 36), (9, 12, 16), (1.6, 0, 0), 1), ((0, 13, 28), (44, 7, 13), (0, -1.6, 4.2)), ((31, 3, 9), (17, 12, 14), (0, 0, -3.4)), ((47, -20, 11), (15, 10, 18), (3.6, 0, 3.2)), ((52, -80, -2), (19, 18, 28), (6.0, 0, 1.0)), ((0, -106, 22), (18, 12, 17), (0, -1.4, 4.0)), ((44, -48, 12), (15, 16, 17), (-1.0, 0, -1.0)), ((0, -69, 29), (18, 6, 9), (0, -1.2, 2.4)), ((0, -57, 31), (20, 5, 9), (0, .4, 1.0)), ((62, 16, -8), (13, 20, 21), (2.0, 0, 0))],
    mix=dict(browDown_L=.10, browDown_R=.06),
    arrugas=dict(frente=.36, entrecejo=.48, patas=.34, ojera=.40, ojera_w=1.5, naso=.52, boca=.22, labio=.08, mejilla=.22, cuello=.50),
    piel=dict(marcas=[(-26, -30, 1.6, .7)], foto=('m2', 'm9'), grano=1.25, tono=(.245, .138, .086), rojo=1.15, ojeras=1.15, manchado=1.5, lunares=9, sol=.35, viruelas=(130, .10), labios=(.215, .085, .070), labio_k=.62, venas=.4, seco=-.02, basto=1.3, iris=(.028, .013, .006), ojo_rojo=1.1, poros=.11, poro=.24, dientes=(.44, .33, .18),
        cicatrices=[dict(p=[(44, 24), (47, 14), (52, 4)], w=1.2, h=.18)],
        barba=dict(color=(.012, .010, .009), fondo=(.046, .032, .026), k=1.3, largo=2.6, n=26000, grueso=.85, canas=(.12, .11, .10)),
        cejas=dict(linea=[(.6, 11.5), (12, 13.5), (26, 17.0), (40, 18.0), (52, 13), (61, 5)], alto=12.0, n=1500, largo=10.5, color=(.012, .009, .008), sombra=.62, dentro=.95, grueso=.95, fuerza=1., desigual=.8),
        pelo=dict(color=(.013, .011, .010), linea=([0, 14, 30, 44, 55, 63], [60, 59, 55, 47, 36, 17]), patilla=(-50, 17), nuca=-99, k=.96, canas=.06)))


# And everybody else: thirty faces of the street, by lot (calle.py)
from calle import street
street(who)
