"""The people of the street: thirty faces drawn by lot, none of them anybody. gente.py takes them from here: h_m0 ... h_m15, h_f0 ... h_f13, the names js/people.js knows (DARK, FAIR).
Each has a row in WHO (sex, years, skin, hair) and twenty measures of the face taken at random, the way real faces differ from the middle one: how long the nose, how wide the jaw, how deep the eyes.
Their hair of before stood on a shell in the old head, so it cannot stay as it is: short hair is painted, and pelucas.py puts the haircut on the new skull.
Of many draws the one furthest from everybody before is kept, so that no two look like brothers.
    python -B calle.py      prints the measures"""
import numpy as np

SKIN = dict(clara=(.415, .285, .210), rosada=(.395, .252, .184), media=(.355, .222, .150), oliva=(.330, .208, .134), morena=(.268, .152, .096), tostada=(.215, .118, .073), negra=(.108, .052, .031))
HAIR = dict(negro=(.014, .011, .010), castano=(.032, .020, .014), claro=(.075, .046, .028), rubio=(.200, .128, .070), cano=(.230, .205, .180), gris=(.090, .080, .072))
IRIS = dict(negro=(.024, .012, .006), pardo=(.046, .021, .009), miel=(.075, .042, .015), verde=(.055, .056, .028), azul=(.060, .080, .095), gris=(.070, .076, .075))
# measures: name -> pushes at 1 (centre, reach, move[, ...]); sizes are one standard deviation of living people, more or less
RASGOS = dict(
    nariz_larga=[((0, -40, 46), (10, 9, 13), (0, -1.8, .3))], nariz_sale=[((0, -36, 44), (11, 13, 14), (0, 0, 1.9))], caballete=[((0, -15, 34), (8, 10, 15), (0, 0, 1.7))], alas=[((17, -39, 30), (8, 8, 13), (1.6, 0, .3))], puente=[((9, -16, 24), (6, 12, 10), (.8, 0, 0))],
    mandibula=[((50, -80, 0), (18, 18, 27), (3.0, 0, 0))], carrillo=[((44, -48, 12), (15, 17, 18), (2.6, 0, 2.0))], pomulo=[((47, -19, 11), (14, 9, 17), (1.5, 0, 1.6))], barbilla=[((0, -108, 20), (15, 13, 20), (0, -2.6, 0))], menton=[((0, -105, 23), (14, 10, 15), (0, 0, 1.9))],
    labio_alto=[((0, -57.3, 31), (18, 4.6, 9), (0, .8, 1.2))], labio_bajo=[((0, -69.3, 29), (15, 5, 9), (0, -.8, 1.3))], boca=[((25, -65, 24), (9, 8, 12), (1.6, 0, 0))], ceja=[((31, 13, 24), (20, 6.5, 11), (0, -.7, 1.4))], hondo=[((31, 4, 9), (17, 12, 14), (0, 0, -1.2))],
    frente=[((0, 48, 16), (42, 20, 20), (0, 0, 1.5))], orejas=[((80, -28, -78), (18, 34, 34), (2.4, 0, .8))], sienes=[((62, 18, -8), (13, 20, 21), (1.6, 0, 0))], bolsa=[((31, -16, 16), (14, 5, 9), (0, -.3, .9))], ojo=[])

#        sex, years, skin, hair, eyes, fat 0..1, east -1..2, hairline (height; None: as the sex has it), beard 0..1.5, scans
WHO = dict(
    f0=(2.05, 31, 'rosada', 'rubio', 'azul', .1, -.9, 74, 0, ('f0', 'f5')), f1=(2.05, 24, 'oliva', 'castano', 'pardo', .1, -.6, 70, 0, ('f1', 'f10')), f2=(1.95, 44, 'clara', 'rubio', 'gris', .3, -1.2, 70, 0, ('f5', 'f0')), f3=(1.85, 52, 'media', 'claro', 'miel', .3, -.8, 70, 0, ('f8', 'f0')),
    f4=(1.75, 38, 'oliva', 'negro', 'negro', .0, -.5, 66, 0, ('f10', 'f1')), f5=(2.15, 22, 'clara', 'rubio', 'verde', .2, -1.0, 72, 0, ('f5', 'f0')), f6=(2.05, 19, 'morena', 'negro', 'negro', .0, .3, 66, 0, ('f11', 'f10')), f7=(1.75, 47, 'media', 'castano', 'pardo', .1, -.9, 76, 0, ('f8', 'f10')),
    f8=(2.05, 34, 'media', 'negro', 'negro', .5, 1.5, 68, 0, ('f13', 'f8')), f9=(1.75, 66, 'rosada', 'cano', 'azul', .6, -.9, 70, 0, ('f8', 'f0')), f10=(1.95, 28, 'morena', 'negro', 'pardo', .0, -.3, 71, 0, ('f10', 'f13')), f11=(2.05, 30, 'tostada', 'negro', 'negro', .2, .0, 70, 0, ('f11', 'f1')),
    f12=(2.25, 20, 'clara', 'castano', 'verde', .6, -.6, 66, 0, ('f0', 'f13')), f13=(1.65, 58, 'morena', 'gris', 'pardo', .2, -.6, 72, 0, ('f10', 'f8')),
    m0=(-.5, 27, 'media', 'castano', 'pardo', .0, -.8, 66, .5, ('m0', 'm15')), m1=(-.5, 23, 'oliva', 'castano', 'miel', .2, -.4, 70, .3, ('m1', 'm12')), m2=(-.9, 41, 'morena', 'negro', 'negro', .3, -.3, 68, 1.0, ('m2', 'm3')), m3=(-.7, 33, 'oliva', 'castano', 'pardo', .1, -.9, 70, .8, ('m3', 'm0')),
    m4=(-.7, 36, 'negra', 'negro', 'negro', .1, .1, 66, .7, ('m4', 'm7')), m5=(-.6, 29, 'clara', 'rubio', 'azul', .1, -1.5, 72, .3, ('m5', 'm8')), m6=(-1., 68, 'rosada', 'cano', 'gris', .4, -1.0, 80, .7, ('m6', 'm9')), m7=(-.4, 25, 'media', 'negro', 'negro', .2, 1.6, 64, .2, ('m7', 'm12')),
    m8=(-.2, 19, 'rosada', 'claro', 'verde', .0, -.8, 68, .1, ('m8', 'm5')), m9=(-.9, 49, 'media', 'castano', 'pardo', .3, -1.2, 84, .9, ('m9', 'm10')), m10=(-.8, 57, 'oliva', 'gris', 'miel', .8, -.7, 88, .9, ('m10', 'm14')), m11=(-.7, 30, 'morena', 'negro', 'negro', .1, .2, 66, 1.2, ('m11', 'm1')),
    m12=(-.4, 21, 'clara', 'castano', 'miel', .1, -.5, 66, .15, ('m12', 'm8')), m13=(-1., 62, 'tostada', 'gris', 'pardo', .2, -.8, 74, 1.5, ('m14', 'm10')), m14=(-1., 72, 'morena', 'cano', 'pardo', .5, -.9, 92, .8, ('m14', 'm6')), m15=(-.7, 44, 'media', 'castano', 'verde', .5, -1.0, 72, .7, ('m15', 'm9')))


def draws():
    """One row of measures for each, far from all the others and from the plain face."""
    g = np.random.default_rng(1600); done = [np.zeros(len(RASGOS))]; out = {}
    for n in WHO:
        c = np.clip(g.normal(0, .95, (300, len(RASGOS))), -1.9, 1.9); d = np.min([np.sqrt(((c - q) ** 2).mean(1)) for q in done], 0); done.append(c[np.argmax(d)]); out[n] = dict(zip(RASGOS, np.round(done[-1], 2)))
    return out


def street(who):
    for i, (n, z) in enumerate(draws().items()):
        sex, years, skin, hair, eye, fat, east, line, beard, foto = WHO[n]; g = np.random.default_rng(700 + i); fem = sex > 0; old = np.clip((years - 17) / 53, 0, 1.1); u = lambda a, b: float(g.uniform(a, b)); push = []
        if fem: z = {**z, **{k: v * .6 for k, v in z.items() if k in ('mandibula', 'ceja', 'caballete', 'nariz_sale', 'nariz_larga', 'barbilla', 'menton', 'alas')}}; push += [((0, 13, 27), (46, 8, 14), (0, .5, -1.9)), ((31, 17, 23), (18, 7, 11), (0, .8, .5)), ((0, 40, 20), (44, 20, 20), (0, 0, 1.0)), ((0, -14, 32), (8, 11, 14), (0, 0, -1.0)), ((0, -40, 47), (11, 9, 13), (0, 1.2, -1.2)), ((17, -39, 30), (8, 8, 13), (-.8, .2, -.3)),      # what tells a woman: no ridge over the eyes, a higher brow, a small nose, a narrow jaw, full cheeks and lips
            ((50, -82, -2), (18, 17, 28), (-2.0, .8, 0)), ((14, -106, 20), (9, 10, 14), (-1.2, .8, 0)), ((44, -40, 12), (16, 17, 18), (1.4, 0, 1.8)), ((0, -57.3, 31), (18, 4.6, 9), (0, .5, 1.2 * (1 - .7 * old))), ((0, -69.3, 29), (15, 5, 9), (0, -.5, 1.4 * (1 - .7 * old)))]
        else: push += [((31, 13, 24), (20, 6.5, 11), (0, -.4, .8)), ((52, -84, 0), (16, 15, 26), (1.2, -.6, 0))]
        if old > .5: push += [((0, -57, 31), (20, 4.5, 9), (0, .3, -1.6 * (old - .4))), ((0, -40, 46), (10, 9, 13), (0, -1.6 * (old - .4), .4)), ((44, -84, 8), (12, 11, 18), (.6, -3.2 * (old - .4), 1.2)), ((80, -40, -76), (16, 24, 26), (.8, -3 * (old - .4), 0))]      # what years do: thin lips, a long nose, jowls, long ears
        if fat > .25: push += [((46, -40, 10), (17, 18, 20), (4.2 * fat, 0, 3.6 * fat)), ((48, -78, 2), (17, 16, 25), (3.8 * fat, -1.8 * fat, 1.4 * fat)), ((0, -120, 6), (29, 14, 25), (0, -6 * fat, 6 * fat))]
        for k, v in z.items():
            for c, r, m in RASGOS[k]: push.append((c, r, tuple(round(float(q * v), 2) for q in m)))
        bow = float(np.random.default_rng(900 + i).uniform()); w = lambda k: round(float(k * (.05 + .95 * old ** 1.25) * u(.75, 1.25)), 3); c = HAIR[hair]; k = u(.85, 1.2); c = tuple(q * k for q in c); grey = float(np.clip((years - 38) / 40, 0, .8)) if hair not in ('cano', 'rubio') else 0; dark = np.array(SKIN[skin]).mean() < .1; b = np.array(c) * (.8 if hair != 'cano' else .55)
        t = np.array(SKIN[skin]) * u(.93, 1.07) * [1, u(.97, 1.03), u(.95, 1.05)]; lip = t * ([.88, .36, .40] if fem else [.74, .46, .50]) if not dark else t * [1.35, 1.2, 1.7]
        piel = dict(foto=foto, grano=round(.9 + .35 * old, 2), tono=tuple(np.round(t, 3)), rojo=round((1.0 + .4 * fat + u(-.2, .3)) * (.55 if dark else 1), 2), ojeras=round(.75 + .5 * old + u(-.1, .25), 2), manchado=round(1.1 + .7 * old, 2), lunares=int(g.integers(4, 13)), sol=round(.05 + .6 * old * (1.2 if skin in ('morena', 'tostada') else .8), 2), labios=tuple(np.round(lip, 3)), labio_k=round(u(.70, .88) if fem else u(.62, .8), 2), venas=round((.1 + .8 * old * fat) * (0 if dark else 1), 2), seco=round(.03 + .05 * old, 2), basto=round(.4 + .7 * old + (0 if fem else .2), 2),
            iris=IRIS[eye], ojo_rojo=round(.4 + .7 * old, 2), poros=round(.05 + .04 * old + (0 if fem else .01), 3), poro=round(.14 + .07 * old, 2), dientes=(round(.67 - .18 * old, 2), round(.59 - .21 * old, 2), round(.46 - .22 * old, 2)),
            cejas=dict(linea=[(u(9.5, 12), u(11, 14)), (19, u(16, 18.5)), (30, u(19, 22) + 1.6), (42, u(18.5, 21) + 2), (52, u(13, 16)), (59, u(6, 9))] if fem else [(u(8, 12), u(11.5, 15)), (19, u(14.5, 17)), (30, 16 + 4 * bow), (42, 15 + 5 * bow), (52, 12 + 3 * bow), (59, [u(6, 9) for _ in range(4)][0])], alto=u(5.3, 7.3) if fem else u(8.5, 11), n=int(u(520, 780) if fem else u(750, 1000)), largo=u(6.8, 8.2) if fem else u(8.2, 10), color=tuple(np.round(b, 4)), sombra=.5, dentro=.45 if fem else .6, grueso=.86 if fem else .92, fuerza=.95, desigual=u(-1, 1.2), **(dict(canas=(round(grey * .35, 2), (.235, .212, .185))) if grey > .2 else {})),
            pelo=dict(color=tuple(np.round(c, 4)), linea=([0, 20, 40, 52, 60, 66], [line, line - 2, line - 11, 46, 28, 9]) if fem else ([0, 14, 30, 44, 55, 63], [line, line - 1, line - 5, 52 + (line - 68) * .4, 37, 16]), canas=round(grey, 2), **(dict(k=.97) if fem else dict(patilla=(u(-42, -26), u(10, 14)), nuca=-97, ralo=17, k=.84 if line > 78 else .97)), **(dict(calva=round(min(1, (line - 78) / 10), 2)) if line > 80 else {})))
        if g.uniform() < .35 and skin in ('clara', 'rosada', 'media') and years < 50: piel['pecas'] = (int(u(150, 600)), .45)
        if g.uniform() < .4: piel['marcas'] = [(u(-45, 45), u(-60, 30), u(1., 1.6), .5)]
        if beard: piel['barba'] = dict(color=tuple(np.round(b * .9, 4)), fondo=tuple(np.round(t * [.40, .46, .52], 3)), k=round(.4 + .65 * min(beard, 1.2), 2), largo=round(.7 + 1.5 * max(0, beard - .6), 2), n=int(6000 + 15000 * min(beard, 1.3)), grueso=.78, canas=tuple(np.array([.5, .47, .43]) * max(.2, grey * 1.3)))
        who(n, solo_pintado=True, sex=sex, lean={0: (-.7 if fem else u(-.4, .6), 6), 1: (east, 7), 2: (round(-1.3 + 3.6 * old, 2), 7)}, lam=6, soft=150, most=3.5, marks=.25, neck=round((.82 if fem else .98) + .09 * fat + u(-.03, .03), 3), eye=round(1.0 + .03 * z['ojo'] + (.04 if fem else 0) - .05 * old, 3), lids=(round(1.6 + 1.1 * old + u(-.3, .4), 2), round(.2 - .7 * old, 2)), crook=round(1.0 + .9 * old, 2), seed=700 + i, edad=round(float(old), 2), push=push,
            mix=dict(mouthSmile_L=round(u(-.02, .08), 3), mouthSmile_R=round(u(-.02, .08), 3), browInnerUp_L=round(u(0, .12), 3), browInnerUp_R=round(u(0, .12), 3)),
            arrugas=dict(frente=w(.5), entrecejo=w(.4), patas=w(.52), ojera=.08 + w(.45), ojera_w=1.4, naso=.08 + w(.55), boca=w(.36), labio=w(.16 if not fem else .28), mejilla=w(.3), cuello=.05 + w(.7)), piel=piel)


if __name__ == '__main__':
    for n, z in draws().items(): print(n, z)
