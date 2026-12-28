"""Who each one is. One entry per person: what the scans should lean to (sex, age, build), how much of the head of today comes over, and what the hand adds.
Places in millimetres from the point between the eyeballs: x to the person's left, y up, z out of the face. Eyes (±31, 0), wings of the nose (±17, -40), mouth (±24, -65), chin (0, -108).
lean: {ICT identity: (where, how strongly)}: 0 + small and female / - large and male, 1 - European / + Asian, 2 - young / + old.
sex: + woman, - man, 1.3 is plainly one (ajusta.way).   where: (centre, reach, how much of today comes over there).   neck, eye: size.   crook: how uneven, mm.   lids: how many mm of the iris the upper and the lower lid cover.
push: (centre, reach, move[, one side only]).   mix: expressions that never leave the face."""

GENTE = {}


def who(name, **k): GENTE[name] = dict(dict(lean={}, sex=0., lam=4, soft=110, most=7., marks=1., where=[], push=[], mix={}, neck=1., eye=1., lids=(1.2, .2), crook=1.1, seed=len(GENTE) + 3), **k)


# Espe Bravo, locksmith, twenty-nine, from Seville. Strong, and plainly a woman. A nose broken once and set by nobody, a mouth that finds things funny, no sleep.
who('espe', sex=1.35, lean={1: (-.5, 9), 2: (-.35, 9)}, lam=7, soft=170, most=3.5, marks=.35, where=[((50, -80, 0), (32, 30, 45), 0), ((0, -108, 20), (26, 16, 24), 0), ((30, 22, 20), (30, 14, 20), .1)], neck=.85, eye=1.035, lids=(1.5, .1), crook=1.0,
    push=[((0, -13, 32), (6.5, 9, 13), (0, 0, 1.5)), ((0, -30, 40), (10, 9, 13), (0, -.6, .9)), ((0, -22, 36), (10, 12, 18), (1.0, 0, 0), 1), ((9, -14, 24), (6, 12, 10), (-.6, 0, 0)),
          ((9, -57.5, 30), (6.5, 3.6, 8), (0, .9, 1.4)), ((0, -57.5, 32), (3.2, 3, 8), (0, -.35, .5)), ((0, -68, 29), (14, 4.8, 9), (0, -.7, 1.9)), ((0, -76, 24), (13, 4.5, 9), (0, 0, -.7)),
          ((45, -30, 8), (14, 10, 17), (1.0, .6, 1.4)), ((54, -78, -8), (16, 18, 24), (-1.2, 1.2, 0)), ((0, 26, 24), (48, 9, 16), (0, 0, -.9)), ((0, 52, 14), (40, 20, 20), (0, 0, 1.0)),
          ((27, -44, 26), (6, 13, 12), (-.3, 0, -.9)), ((35, -36, 20), (9, 12, 14), (.5, -.3, .9)), ((25, -17, 24), (11, 4, 9), (0, 0, -.7))],
    mix=dict(mouthSmile_L=.08, mouthSmile_R=.03))

# Alguacil Ortiz, sergeant of the familiares, near sixty. Two centuries of sun through the cracks of the vault, and of pipas. Would rather not.
who('ortiz', sex=-.35, lean={1: (-1.0, 4), 2: (1.7, 6)}, lam=3, soft=100, neck=1.05, eye=.97, lids=(2.3, -.4), crook=1.7,
    push=[((0, 110, -45), (75, 34, 75), (0, -5.5, 0)), ((0, -14, 34), (9, 10, 15), (0, 0, 2.2)), ((0, -13, 34), (10, 9, 18), (2.2, 0, 0), 1), ((0, -34, 46), (15, 11, 16), (-2.0, -1.8, .6), 1), ((8, -38, 46), (8, 8, 12), (1.6, 0, 0)), ((18, -39, 30), (8, 8, 13), (1.6, 0, .4)),
          ((44, -84, 8), (15, 13, 20), (3.4, -4.5, 3.2)), ((58, -74, -10), (17, 20, 24), (3.6, -1.5, 0)), ((0, -124, 4), (28, 13, 26), (0, -6, 6)), ((38, -46, 18), (12, 12, 16), (.6, -2.2, 2.4)), ((33, 14, 24), (18, 6, 11), (.6, -2.4, 2.0)), ((31, 8, 20), (15, 5, 9), (0, -.6, -1.8)),
          ((31, -14, 18), (14, 4.5, 9), (0, -.8, 1.5)), ((31, -22, 14), (14, 5, 9), (0, 0, -1.3)), ((62, 12, -8), (13, 20, 20), (-1.6, 0, 0)), ((27, -72, 22), (7, 8, 11), (0, -1.0, .8))],
    mix=dict(browInnerUp_L=.22, browInnerUp_R=.25, mouthFrown_L=.02, mouthFrown_R=.10))
