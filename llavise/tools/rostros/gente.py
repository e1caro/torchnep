"""Who each one is. One entry per person: what the scans should lean to (sex, age, build), how much of the head of today comes over, and what the hand adds.
Places in millimetres from the point between the eyeballs: x to the person's left, y up, z out of the face. Eyes (±31, 0), wings of the nose (±17, -40), mouth (±24, -65), chin (0, -108).
lean: {ICT identity: (where, how strongly)}: 0 + small and female / - large and male, 1 - European / + Asian, 2 - young / + old.
sex: + woman, - man, 1.3 is plainly one (ajusta.way).   where: (centre, reach, how much of today comes over there).   neck, eye: size.   crook: how uneven, mm.   lids: how many mm of the iris the upper and the lower lid cover.
pelo: painted hair, for heads without a piece of hair of tools/pelos/cabello.py; None for those who have one.
push: (centre, reach, move[, one side only]).   mix: expressions that never leave the face."""

GENTE = {}


def who(name, **k): GENTE[name] = dict(dict(lean={}, sex=0., lam=4, soft=110, most=7., marks=1., where=[], push=[], mix={}, arrugas={}, piel={}, neck=1., eye=1., lids=(1.2, .2), crook=1.1, seed=len(GENTE) + 3), **k)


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
          ((44, -84, 8), (15, 13, 20), (3.4, -4.5, 3.2)), ((58, -74, -10), (17, 20, 24), (3.6, -1.5, 0)), ((0, -124, 4), (28, 13, 26), (0, -6, 6)), ((38, -46, 18), (12, 12, 16), (.6, -2.2, 2.4)), ((33, 14, 24), (18, 6, 11), (.6, -2.4, 2.0)), ((31, 8, 20), (15, 5, 9), (0, -.6, -1.8)),
          ((31, -14, 18), (14, 4.5, 9), (0, -.8, 1.5)), ((31, -22, 14), (14, 5, 9), (0, 0, -1.3)), ((62, 12, -8), (13, 20, 20), (-1.6, 0, 0)), ((27, -72, 22), (7, 8, 11), (0, -1.0, .8))],
    mix=dict(browInnerUp_L=.22, browInnerUp_R=.25, mouthFrown_L=.02, mouthFrown_R=.10),
    arrugas=dict(frente=.52, entrecejo=.48, patas=.55, ojera=.62, naso=.72, boca=.5, labio=.22, mejilla=.30, cuello=.6),
    piel=dict(foto=('ortiz', 'inq'), grano=1.15, tono=(.335, .192, .126), rojo=1.05, ojeras=.95, manchado=1.7, lunares=14, sol=.55, labios=(.235, .083, .062), labio_k=.74, venas=.6, seco=.02, basto=1.2, iris=(.062, .030, .014), ojo_rojo=1.1, poros=.09, poro=.22, dientes=(.50, .39, .24),
        barba=dict(color=(.075, .066, .060), fondo=(.125, .098, .085), k=1.0, largo=1.0, n=15000, grueso=.75, canas=(.46, .44, .41)),
        cejas=dict(linea=[(8.5, 14.5), (17, 18.5), (28, 21), (40, 21), (51, 17), (59, 10)], alto=12., n=1050, largo=11., color=(.030, .024, .020), sombra=.6, dentro=.8, grueso=.95, fuerza=1., desigual=1.2),
        cicatrices=[dict(p=[(-49, -30), (-44, -40), (-41, -52)], w=.7, h=.25)],
        pelo=dict(color=(.026, .021, .019), linea=([0, 14, 30, 44, 55, 63], [82, 80, 72, 62, 46, 20]), patilla=(-34, 13), nuca=-96, k=.94, calva=.93, atras=1., bulto=.12, ralo=12, canas=.6)))


# Madeja Llavisé, last of the house still inside the walls. Looks nineteen and is not. Long bones, brows that nearly meet, eyes a little too big for the face, as in the portraits of the Fayum.
who('madeja', sex=1.35, lean={1: (-.6, 9), 2: (-.9, 9)}, lam=5, soft=140, most=4.5, marks=.3, where=[((30, 22, 20), (30, 14, 20), .1), ((0, -66, 28), (28, 13, 18), 0), ((50, -80, 0), (32, 30, 45), 0)], neck=.80, eye=1.10, lids=(2.0, .2), crook=1.0,
    push=[((0, -100, 18), (22, 18, 26), (0, -3.0, .8)), ((44, -52, 8), (16, 18, 20), (-2.0, 0, -1.4)), ((46, -22, 10), (13, 9, 17), (1.6, 1.2, 1.6)), ((0, -16, 34), (7, 9, 14), (0, 0, 1.6)), ((14, -36, 30), (7, 8, 12), (-.9, 0, 0)), ((0, -40, 48), (8, 7, 10), (0, -.7, .3)),
          ((9, -56.5, 30), (6.5, 3.2, 8), (0, 1.2, 1.7)), ((0, -56.5, 32), (3.2, 3, 8), (0, -.2, .7)), ((0, -69.5, 29), (14, 3.8, 9), (0, -1.0, 2.5)), ((0, -78, 24), (13, 4.5, 9), (0, -.4, -1.2)), ((52, -78, -6), (17, 20, 28), (-4.2, 1.6, 0)), ((34, -97, 8), (15, 13, 22), (-2.8, 0, 0)), ((14, -110, 16), (9, 9, 16), (-1.2, 0, 0)), ((52, -26, -2), (12, 11, 18), (1.0, 0, 0)), ((0, 26, 24), (48, 9, 16), (0, 0, -.8))],
    mix=dict(browInnerUp_L=.10, browInnerUp_R=.07),
    arrugas=dict(frente=.02, entrecejo=.04, patas=.02, ojera=.10, naso=.06, boca=.03, labio=.02, cuello=.05),
    piel=dict(marcas=[(22, -21, .95), (-29, -47, .7)], foto=('f0', 'f3'), tono=(.360, .232, .158), rojo=.62, ojeras=.85, manchado=1.0, pecas=(60, .3), lunares=5, labios=(.290, .070, .062), labio_k=.86, venas=.12, seco=.03, iris=(.045, .0225, .0105), ojo_rojo=.35, poros=.035, poro=.10, dientes=(.68, .61, .49),
        cejas=dict(linea=[(3.2, 13.8), (16, 17.8), (28, 22.5), (41, 24.0), (52, 19.0), (59, 12.5)], alto=8.6, n=1150, largo=8.8, color=(.016, .0115, .0105), sombra=.62, dentro=.62, grueso=.9, fuerza=1.),
        pelo=dict(color=(.012, .010, .010), linea=([0, 20, 40, 52, 60, 66], [66, 65, 58, 45, 28, 9]))))

# Don Juan Tenorio, whoever he was. It was a beautiful face for a very long time, and there are signs of use: he has not slept, he has smiled to one side for four hundred years, and a husband got as far as the cheek.
who('donjuan', sex=-.4, lean={1: (-.9, 7), 2: (.25, 7)}, lam=5, soft=130, most=5., marks=.4, where=[((50, -80, 0), (30, 30, 45), .4)], neck=1.0, eye=1.02, lids=(1.6, .3), crook=1.2,
    push=[((0, -14, 34), (8, 10, 15), (0, 0, 1.6)), ((46, -18, 10), (13, 9, 17), (1.6, .8, 1.8)), ((43, -50, 12), (14, 16, 17), (-2.4, 0, -2.0)), ((54, -80, -4), (18, 19, 28), (-4.6, 1.2, 0)), ((36, -98, 8), (15, 12, 22), (-2.0, .4, 0)), ((9, -56.5, 30), (6.5, 3.2, 8), (0, .4, .8)), ((82, -28, -78), (14, 36, 34), (-6.0, 0, -4.0)), ((0, -106, 22), (15, 11, 15), (0, -1.6, 2.6)), ((30, 15, 24), (19, 6, 11), (0, -.8, 1.6)), ((0, -103, 28), (3.2, 6, 8), (0, 0, -.9)), ((0, -68, 29), (14, 4.8, 9), (0, -.2, 1.0))],
    mix=dict(mouthSmile_L=.16, mouthSmile_R=.02, browOuterUp_L=.10),
    arrugas=dict(frente=.16, entrecejo=.16, patas=.22, ojera=.22, ojera_w=1.7, naso=.30, boca=.24, labio=.08, mejilla=.12, cuello=.22),
    piel=dict(marcas=[(41, -36, 1.1)], foto=('donjuan', 'm3'), tono=(.345, .214, .146), rojo=.8, ojeras=1.0, manchado=1.2, lunares=7, sol=.2, labios=(.250, .082, .066), labio_k=.78, venas=.35, seco=.03, iris=(.070, .037, .017), ojo_rojo=.9, poros=.06, poro=.17, dientes=(.60, .51, .36),
        barba=dict(color=(.050, .042, .038), fondo=(.135, .105, .092), k=.8, largo=.8, n=14000, grueso=.7, canas=(.30, .28, .26)),
        cejas=dict(linea=[(8.5, 12.5), (18, 17.5), (29, 22.5), (42, 23.5), (52, 18.5), (59, 11.5)], alto=10., n=1000, largo=9.6, color=(.022, .016, .013), sombra=.6, dentro=.7, grueso=.9, fuerza=1., desigual=.6),
        cicatrices=[dict(p=[(-52, -30), (-45, -41), (-39, -54), (-36, -62)], w=1.4, h=.12)],
        pelo=dict(color=(.018, .013, .011), linea=([0, 14, 30, 44, 55, 63], [76, 73, 66, 57, 42, 18]), patilla=(-36, 12), nuca=-96, k=.9)))

# La Remedios, widow of the fifties. Heavy lids, a chin that has said ea ten thousand times, the lines of a cigarette nobody lights, and a mole with its own opinion.
who('remedios', sex=1.7, lean={1: (-.5, 6), 2: (2.2, 6)}, lam=4, soft=110, most=4.5, marks=.35, where=[((30, 22, 20), (30, 14, 20), .15), ((50, -80, 0), (32, 30, 45), .1), ((0, -108, 20), (26, 16, 24), .2)], neck=.92, eye=.96, lids=(3.1, -.5), crook=1.6,
    push=[((0, -40, 46), (9, 8, 12), (0, -1.0, .4)), ((0, 26, 24), (48, 9, 16), (0, 0, -1.2)), ((17, -39, 30), (8, 8, 13), (1.5, 0, .3)), ((47, -78, 6), (15, 14, 22), (4.0, -4.6, 2.0)), ((38, -52, 16), (13, 14, 16), (2.2, -2.4, 2.2)), ((52, -48, 0), (18, 20, 24), (3.4, -.6, 1.6)), ((0, -104, 25), (13, 9, 14), (0, .4, 2.0)), ((0, -120, 6), (28, 14, 24), (0, -5, 5.0)),
          ((0, -59, 31), (20, 5, 9), (0, .5, -1.6)), ((0, -69, 29), (18, 4.5, 9), (0, .5, -1.0)), ((25, -68, 22), (7, 7, 11), (0, -1.0, -.4)), ((31, 11, 22), (18, 5.5, 10), (0, -2.4, 1.2)), ((44, -26, 10), (13, 9, 16), (1.2, -1.0, 1.4)), ((31, -15, 17), (13, 4.5, 9), (0, -.8, 1.3)), ((62, 12, -8), (13, 20, 20), (-1.4, 0, 0))],
    mix=dict(browInnerUp_L=.12, browInnerUp_R=.06, mouthFrown_L=.10, mouthFrown_R=.06),
    arrugas=dict(frente=.40, entrecejo=.34, patas=.50, ojera=.42, ojera_w=1.4, naso=.58, boca=.55, labio=.42, mejilla=.34, cuello=.75),
    piel=dict(marcas=[(-23, -85, 1.6, 1.0), (38, 12, .9)], foto=('f3', 'f0'), grano=1.2, tono=(.350, .222, .152), rojo=.85, ojeras=1.1, manchado=1.5, lunares=11, sol=.5, labios=(.250, .098, .080), labio_k=.62, venas=.5, seco=.05, basto=1.0, iris=(.060, .030, .013), ojo_rojo=.8, poros=.06, poro=.18, dientes=(.52, .42, .28),
        cejas=dict(linea=[(11, 12.5), (20, 16), (31, 19), (43, 17.5), (52, 12.5), (58, 7)], alto=7.5, n=420, largo=8.2, color=(.085, .076, .070), sombra=.38, dentro=.4, grueso=.8, fuerza=.85, desigual=1.1),
        pelo=dict(color=(.105, .100, .100), linea=([0, 20, 40, 52, 60, 66], [71, 69, 60, 46, 29, 10]), canas=.8)))

# Paqui, lost property, 1985. Round and quick; brows plucked to a surprise, rouge, blue lids, a mouth painted a size too big.
who('paqui', sex=1.3, lean={1: (-.4, 6), 2: (1.1, 6)}, lam=5, soft=130, most=5., marks=.3, where=[((30, 22, 20), (30, 14, 20), .2)], neck=.88, eye=1.04, lids=(1.3, .1), crook=1.1,
    push=[((0, -40, 48), (9, 8, 11), (0, 1.3, -.6)), ((0, -18, 34), (8, 10, 14), (0, 0, -1.0)), ((17, -39, 30), (8, 8, 13), (1.1, 0, .2)), ((46, -36, 11), (16, 16, 19), (3.6, 0, 2.9)), ((45, -76, 5), (16, 15, 24), (3.0, -.8, 1.4)), ((38, -56, 16), (11, 12, 14), (.6, -1.2, 1.2)), ((0, -104, 24), (14, 10, 15), (0, 2.2, .8)), ((0, -120, 6), (24, 12, 20), (0, -2.4, 3.2)),
          ((9, -56.5, 30), (6.5, 3.2, 8), (0, 1.1, 1.5)), ((0, -56.5, 32), (3.2, 3, 8), (0, -.2, .6)), ((0, -69.5, 29), (14, 3.8, 9), (0, -.9, 2.3)), ((25, -66, 22), (7, 6, 11), (1.4, .8, 0)), ((0, 40, 20), (42, 22, 20), (0, 0, .8))],
    mix=dict(browInnerUp_L=.16, browInnerUp_R=.12, browOuterUp_L=.18, browOuterUp_R=.10, mouthSmile_L=.14, mouthSmile_R=.09),
    arrugas=dict(frente=.18, entrecejo=.08, patas=.34, ojera=.30, ojera_w=1.4, naso=.42, boca=.20, labio=.16, cuello=.42),
    piel=dict(marcas=[(-25, -51, 1.05, .25)], foto=('f6', 'f0'), tono=(.390, .250, .172), rojo=.8, ojeras=.7, manchado=1.0, lunares=5, labios=(.400, .032, .075), labio_k=.93, venas=.15, seco=.02, iris=(.062, .030, .012), ojo_rojo=.4, poros=.045, poro=.13, dientes=(.64, .56, .42),
        pintada=dict(parpado=((.045, .170, .400), .66), colorete=((1.06, .60, .62), .85), raya=.75, carmin=.85, fuera=5),
        cejas=dict(linea=[(12, 17.5), (22, 23), (33, 27.5), (44, 26), (52, 19.5), (57, 13)], alto=3.4, n=330, largo=6.0, color=(.020, .013, .010), sombra=.55, dentro=.3, grueso=.8, fuerza=1.),
        pelo=dict(color=(.020, .016, .015), linea=([0, 20, 40, 52, 60, 66], [73, 70, 61, 46, 28, 9]))))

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
        cejas=dict(linea=[(9, 12.5), (18, 17), (29, 20.5), (41, 19.5), (51, 14), (59, 7)], alto=12., n=850, largo=13., color=(.330, .315, .295), sombra=.22, dentro=.6, grueso=1.0, fuerza=.95, desigual=1.4),
        pelo=dict(color=(.240, .230, .215), linea=([0, 14, 30, 44, 55, 63], [90, 86, 74, 60, 42, 18]), patilla=(-34, 12), nuca=-97, k=.75, canas=.9)))
