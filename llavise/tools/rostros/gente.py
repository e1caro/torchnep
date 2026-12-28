"""Who each one is. One entry per person: what the scans should lean to (sex, age, build), how much of the head of today comes over, and what the hand adds.
Places in millimetres from the point between the eyeballs: x to the person's left, y up, z out of the face. Eyes (±31, 0), wings of the nose (±17, -40), mouth (±24, -65), chin (0, -108).
lean: {ICT identity: (where, how strongly)}: 0 + small and female / - large and male, 1 - European / + Asian, 2 - young / + old.
push: (centre, reach, move[, one side only]).   mix: expressions that never leave the face."""

GENTE = {}


def who(name, **k): GENTE[name] = dict(dict(lean={}, lam=4, soft=110, push=[], mix={}), **k)


# Espe Bravo, locksmith, twenty-nine. A nose broken once and set by nobody, a mouth that finds things funny, no sleep.
who('espe', lean={0: (2.0, 8), 1: (-.9, 6), 2: (-.6, 6)}, soft=95,
    push=[((0, -14, 32), (8, 10, 14), (0, 0, 1.9)), ((0, -30, 42), (12, 10, 14), (0, -1.0, .6)), ((0, -20, 36), (10, 13, 18), (1.1, 0, 0), 1),
          ((0, -70, 32), (17, 5, 9), (0, -.7, 1.5)), ((0, -60, 34), (15, 4, 9), (0, .5, .9)), ((24, -65, 22), (8, 7, 11), (1.3, .5, 0)),
          ((47, -24, 10), (13, 9, 17), (1.6, .8, 1.6)), ((42, -52, 14), (12, 14, 15), (-1.4, 0, -1.2)), ((52, -82, -4), (16, 16, 26), (1.6, -.8, 0)), ((25, 15, 22), (18, 6, 10), (0, -.8, .8)),
          ((24, -65, 22), (7, 6, 12), (0, .8, 0), 1), ((33, 17, 20), (15, 7, 12), (0, .9, 0), 1)],
    mix=dict(eyeWide_L=.12, eyeWide_R=.05, mouthSmile_L=.07, mouthSmile_R=.03))

# Alguacil Ortiz, sergeant of the familiares, in his late fifties. Two centuries of sun through the cracks of the vault, and of pipas. Would rather not.
who('ortiz', lean={0: (-1.0, 4), 1: (-1.0, 4), 2: (1.6, 6)}, lam=3, soft=100,
    push=[((0, -15, 34), (9, 11, 15), (0, 0, 1.6)), ((0, -34, 46), (15, 11, 16), (0, -1.6, 1.0)), ((0, -25, 40), (12, 14, 20), (-1.5, 0, 0), 1), ((8, -38, 46), (8, 8, 12), (1.4, 0, 0)), ((18, -39, 30), (8, 8, 13), (1.4, 0, .4)),
          ((50, -88, 2), (17, 16, 26), (4.2, -4.0, 1.5)), ((0, -124, 4), (26, 13, 24), (0, -5, 5)), ((46, -40, 12), (16, 14, 20), (2.2, -1.8, 2.0)), ((33, 12, 22), (17, 6, 11), (.6, -1.8, 1.4)), ((62, 10, -8), (15, 24, 22), (1.2, 0, 0)),
          ((27, -70, 22), (8, 9, 12), (0, -1.4, 0))],
    mix=dict(eyeBlink_L=.14, eyeBlink_R=.07, browInnerUp_L=.25, browInnerUp_R=.25, mouthFrown_L=.10, mouthFrown_R=.14))
