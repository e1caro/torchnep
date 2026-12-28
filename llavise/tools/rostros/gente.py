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
    piel=dict(marcas=[(22, -21, .95), (-29, -47, .7)], foto=('f3', 'f0'), tono=(.360, .232, .158), rojo=.62, ojeras=.85, manchado=1.0, pecas=(60, .3), lunares=5, labios=(.290, .070, .062), labio_k=.86, venas=.12, seco=.03, iris=(.030, .015, .008), ojo_rojo=.35, poros=.035, poro=.10, dientes=(.68, .61, .49),
        cejas=dict(linea=[(3.2, 13.8), (16, 17.8), (28, 22.5), (41, 24.0), (52, 19.0), (59, 12.5)], alto=8.6, n=1150, largo=8.8, color=(.016, .0115, .0105), sombra=.62, dentro=.62, grueso=.9, fuerza=1.),
        pelo=dict(color=(.012, .010, .010), linea=([0, 20, 40, 52, 60, 66], [66, 65, 58, 45, 28, 9]))))

# Don Juan Tenorio, whoever he was. It was a beautiful face for a very long time, and there are signs of use: he has not slept, he has smiled to one side for four hundred years, and a husband got as far as the cheek.
who('donjuan', sex=-.4, lean={1: (-.9, 7), 2: (.25, 7)}, lam=5, soft=130, most=5., marks=.4, where=[((50, -80, 0), (30, 30, 45), .4)], neck=1.0, eye=1.0, lids=(2.6, .3), crook=1.2,
    push=[((0, -14, 34), (8, 10, 15), (0, 0, 1.6)), ((46, -18, 10), (13, 9, 17), (1.6, .8, 1.8)), ((43, -50, 12), (14, 16, 17), (-2.4, 0, -2.0)), ((54, -80, -4), (18, 19, 28), (-4.6, 1.2, 0)), ((36, -98, 8), (15, 12, 22), (-2.0, .4, 0)), ((9, -56.5, 30), (6.5, 3.2, 8), (0, .4, .8)), ((82, -28, -78), (14, 36, 34), (-6.0, 0, -4.0)), ((0, -106, 22), (15, 11, 15), (0, -1.6, 2.6)), ((30, 15, 24), (19, 6, 11), (0, -.8, 1.6)), ((0, -103, 28), (3.2, 6, 8), (0, 0, -.9)), ((0, -68, 29), (14, 4.8, 9), (0, -.2, 1.0))],
    mix=dict(mouthSmile_L=.16, mouthSmile_R=.02, browOuterUp_L=.10),
    arrugas=dict(frente=.20, entrecejo=.20, patas=.28, ojera=.48, naso=.42, boca=.24, labio=.08, mejilla=.12, cuello=.22),
    piel=dict(marcas=[(41, -36, 1.1)], foto=('donjuan', 'm3'), tono=(.345, .214, .146), rojo=.8, ojeras=1.25, manchado=1.2, lunares=7, sol=.2, labios=(.250, .082, .066), labio_k=.78, venas=.35, seco=.03, iris=(.050, .027, .012), ojo_rojo=.9, poros=.06, poro=.17, dientes=(.60, .51, .36),
        barba=dict(color=(.050, .042, .038), fondo=(.135, .105, .092), k=.8, largo=.8, n=14000, grueso=.7, canas=(.30, .28, .26)),
        cejas=dict(linea=[(8.5, 12.5), (18, 17.5), (29, 22.5), (42, 23.5), (52, 18.5), (59, 11.5)], alto=10., n=1000, largo=9.6, color=(.022, .016, .013), sombra=.6, dentro=.7, grueso=.9, fuerza=1., desigual=.6),
        cicatrices=[dict(p=[(-52, -30), (-45, -41), (-39, -54), (-36, -62)], w=.8, h=.25)],
        pelo=dict(color=(.018, .013, .011), linea=([0, 14, 30, 44, 55, 63], [76, 73, 66, 57, 42, 18]), patilla=(-36, 12), nuca=-96, k=.9)))
