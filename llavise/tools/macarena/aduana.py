# The things of the customs and of those who wait outside: the turnstile that turns one way, the desk, and what each one carries.
# Same bench as tools/materiales/enseres.py (its Pieza, its stuffs and its bake are read from there), another sheet.
#   blender -b --factory-startup -P aduana.py -- outDir [bake=4096] [samples=48] [only=a,b]     then enseres_atlas.py and enseres.mjs
import os, sys
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'materiales', 'enseres.py'); _f = _f if os.path.exists(_f) else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'enseres.py'); __file__ = _f; _s = open(_f, encoding='utf-8').read(); _i = _s.index('# density in the sheet'); exec(compile(_s[:_i], _f, 'exec'))
I4 = np.eye(4)
def solo(col, r=.6, m=0., w=.12, f=30, est=(1, 1, 1)): return lambda p, d: (rgb(*col) * (1 + w * fbm(p * V(*est), f, 4))[..., None], r, m)
def negro(p, d): w = sst(.35, .9, fbm(p, 22, 5, .62)); return mix(mix(rgb(30, 31, 33), rgb(44, 44, 46), .5 + .5 * fbm(p, 50, 3)), rgb(98, 56, 34), w * .55), .46 + .3 * w, 0.
def bruñido(p, d): return mix(rgb(120, 118, 114), rgb(66, 62, 60), sst(.1, .8, fbm(p, 26, 5, .6))), .34, .85
def laton(p, d): w = .5 + .5 * fbm(p, 40, 4); return mix(rgb(120, 90, 46), rgb(196, 156, 86), w), .34 - .08 * w, .95
def nogal(p, d): g = fbm(p * V(.06, 1, 1), 130, 4, .7); c = mix(rgb(70, 44, 28), rgb(112, 74, 46), np.clip(.5 + .5 * g + .3 * fbm(p, 5, 3), 0, 1)); return c, .42 + .1 * fbm(p, 8, 3), 0.
def nogalv(p, d): return nogal(p[..., [1, 0, 2]], d)
def hule(p, d): m = sst(.35, .85, fbm(p, 6, 5, .6)); return mix(rgb(38, 66, 50), rgb(58, 82, 62), m), .40 + .22 * m, 0.
def carton(p, d): e = sst(.2, .8, fbm(p, 9, 5, .62)); return mix(rgb(126, 88, 54), rgb(158, 122, 82), e) * (1 + .06 * fbm(p, 90, 3))[..., None], .82, 0.
def levita(p, d): e = sst(-.3, .8, fbm(p, 5, 4, .6)); return mix(rgb(24, 25, 26), rgb(44, 54, 44), e) * (1 + .10 * fbm(p, 160, 2))[..., None], .80, 0.
def paja(p, d): return mix(rgb(128, 98, 50), rgb(206, 172, 104), np.clip(.5 + .6 * fbm(p * V(1, .12, 1), 90, 3), 0, 1)), .85, 0.
def caña(p, d): n = np.exp(-((p[..., 1] * 5 % 1 - .5) / .04) ** 2); return mix(mix(rgb(168, 138, 84), rgb(196, 170, 114), .5 + .5 * fbm(p * V(1, .1, 1), 40, 3)), rgb(104, 80, 46), n * .7), .5, 0.
def papel(p, d): return mix(rgb(226, 216, 190), rgb(206, 190, 156), sst(0, .9, fbm(p, 14, 4))), .9, 0.
def cruz(p, d):      # the slate of the doctor: chalk crosses, row after row, and little room left
    x, y = p[..., 0], p[..., 1]; c = mix(rgb(38, 42, 44), rgb(70, 74, 74), sst(.1, .9, fbm(p, 9, 4))); u, v = (x + .115) / .023, (y - .025) / .026; i, j = np.floor(u), np.floor(v); a, b = u - i - .5, v - j - .5; w = np.maximum((np.abs(a) < .07) & (np.abs(b) < .33), (np.abs(b - .08) < .07) & (np.abs(a) < .24)); on = (i >= 0) & (i < 10) & (j >= 0) & (j < 10) & ~((j < 1) & (i > 3)) & (p[..., 2] > 0); return mix(c, rgb(222, 220, 210), w * on * np.clip(.75 + .5 * fbm(p, 130, 2), 0, 1)), .8, 0.


def eje(M):        # the part that turns: a shaft, three wings of seven bars, and the wheel of teeth at the height of a hand
    M.rev([(0, .02), (.055, .02), (.055, .05), (.030, .07), (.030, .93), (.050, .95), (.050, .97)], negro, (10, 60)); M.rev([(.050, 1.05), (.050, 1.07), (.030, 1.09), (.030, 2.12), (.050, 2.14), (.050, 2.17), (0, 2.17)], negro, (10, 60))
    n = 24; dn = lambda g, t, R, y: 0 * g
    if M.hi: g = np.arange(n * 40) / (n * 40) * 2 * PI
    else: g = np.concatenate([[a + .001, a + 2 * PI / n * .93] for a in np.arange(n) / n * 2 * PI])
    f = (g * n / (2 * PI)) % 1; r = .092 + .026 * np.where(f < .94, f / .94, (1 - f) / .06); y = np.array([.972, .972, .976, 1.044, 1.048, 1.048]) if M.hi else np.array([.972, .972, 1.048, 1.048]); k = np.array([.3, .985, 1, 1, .985, .3]) if M.hi else np.array([.3, 1, 1, .3]); co = np.stack([(r[None] * k[:, None]) * np.sin(g), np.repeat(y[:, None], len(g), 1), (r[None] * k[:, None]) * np.cos(g)], -1); c, q, m = laton(co, 0); M.grid(co, c, q, m, wrap=True)
    M.rev([(.052, 1.048), (.060, 1.056), (.052, 1.066), (0, 1.066)], laton, (10, 40)) if False else None
    for w in range(3):
        for j in range(7): y = .20 + j * .29; M.T = rot('y', w * 2 * PI / 3); M.tubo([(0, y, .028), (0, y, .30), (0, y, .60), (0, y, .615)], [.0165, .0165, .0165, .010], negro, (6, 26), None, 8); M.T = M.T @ rot('x', PI / 2, (0, y, .10)); M.rev([(.0165, -.022), (.023, -.016), (.023, .016), (.0165, .022)], laton if y > .9 and y < 1.2 else negro, (6, 26)) if M.hi or True else None
    M.T = I4


def reja(M):       # the part that does not: half a cage, its comb between the bars that turn, the bearing above, and the pawl that lets the wheel go one way
    for a in np.linspace(-1.25, 1.25, 9) + PI / 2: x, z = .70 * math.sin(a), .70 * math.cos(a); M.tubo([(x, .0, z), (x, 1.1, z), (x, 2.24, z)], .014, negro, (6, 24), None, 8)
    for y in (.06, 1.12, 2.24): M.tubo([(.70 * math.sin(a), y, .70 * math.cos(a)) for a in np.linspace(-1.42, 1.42, 13) + PI / 2], .019 if y != 1.12 else .013, negro, (6, 24), None, 5)
    for s in (-1, 1): M.caja((-.03, 0, s * .72 - .03), (.03, 2.36, s * .72 + .03), negro, .006); M.T = rot('y', 0, (0, 2.36, s * .72)); M.rev([(.034, 0), (.026, .012), (.040, .04), (.030, .072), (0, .082)], laton, (8, 40)); M.T = I4; M.caja((-.06, 0, s * .72 - .06), (.06, .03, s * .72 + .06), negro, .004)
    M.caja((-.035, 2.20, -.72), (.035, 2.27, .72), negro, .006); M.caja((-.05, 2.27, -.30), (.05, 2.50, .30), negro, .008); M.caja((.0495, 2.295, -.27), (.054, 2.475, .27), laton, .001)
    for j in range(6): y = .345 + j * .29; M.tubo([(.695, y, 0), (.45, y, 0), (.13, y, 0), (.12, y, 0)], [.012, .012, .012, .007], negro, (6, 20), None, 8)
    M.caja((.115, .955, .06), (.21, 1.065, .15), laton, .005); M.tubo([(.165, 1.01, .10), (.150, 1.01, .055), (.118, 1.01, .020)], [.012, .010, .005], bruñido, (6, 22), None, 6); M.tubo([(.21, 1.01, .105), (.45, 1.02, .105), (.665, 1.03, .105)], .011, negro, (6, 20))


def bufete(M):     # the desk of a clerk: two pedestals of drawers, a rail, a top of oilcloth, all of it exactly like the next one
    L, D, H = 1.50, .72, .765
    for s in (-1, 1):
        a, b = sorted((s * .715, s * .315)); M.caja((a, .06, -.32), (b, .715, .315), nogalv, .004, skip='z+'); M.caja((a - .012, 0, -.332), (b + .012, .065, .335), nogal, .006)
        for j, (y, h) in enumerate(((.085, .255), (.352, .165), (.529, .165))): M.caja((a + .018, y, .29), (b - .018, y + h, .332), nogal, .005); M.caja((a + .045, y + .026, .330), (b - .045, y + h - .026, .3365), nogal, .003); c = (a + b) / 2; M.T = rot('x', PI / 2, (c, y + h * .55, .3365)); M.rev([(.016, 0), (.016, .004), (.007, .008), (.007, .016), (.014, .022), (.013, .030), (0, .034)], laton, (8, 30)); M.T = I4; M.rev([(.009, 0), (.009, .0015), (0, .0015)], laton, (6, 20)) if False else None
        M.caja((a, .06, .285), (a + .018, .715, .318), nogalv, .003); M.caja((b - .018, .06, .285), (b, .715, .318), nogalv, .003)
    M.caja((-.315, .60, .255), (.315, .705, .285), nogal, .004); M.caja((-.31, .20, -.31), (.31, .715, -.285), nogal, .004); M.caja((-L / 2 - .015, .715, -D / 2), (L / 2 + .015, .742, D / 2), nogal, .009); M.caja((-L / 2 + .055, .7415, -D / 2 + .055), (L / 2 - .055, .7445, D / 2 - .055), hule, .001, skip='y-'); [M.caja((x0, .7415, z0), (x1, .7465, z1), laton, .001, skip='y-') for x0, z0, x1, z1 in ((-.70, -.312, .70, -.304), (-.70, .304, .70, .312), (-.704, -.312, -.696, .312), (.696, -.312, .704, .312))]
    M.caja((-.62, .744, -.31), (.62, .955, -.12), nogal, .004, skip='z+y-') if False else None


def casillero(M):  # pigeonholes on the desk, papers in all of them, and none that anybody answered
    M.caja((-.55, 0, -.10), (.55, .012, .10), nogal, .002); M.caja((-.56, .345, -.105), (.56, .362, .115), nogal, .004); M.caja((-.55, 0, -.10), (.55, .35, -.09), nogal, .001); [M.caja((x - .006, .012, -.095), (x + .006, .345, .098), nogalv, .002) for x in np.linspace(-.544, .544, 7)]; [M.caja((-.54, y, -.095), (.54, y + .009, .096), nogal, .002) for y in (.118, .230)]; r = np.random.default_rng(4)
    for i in range(6):
        for j in range(3):
            x = -.453 + i * .1813; y = (.012, .127, .239)[j]; h = .02 + r.random() * .06; dz = r.random() * .05; M.caja((x - .070, y, -.08), (x + .070 - r.random() * .02, y + h, .070 - dz + .02), papel, .001, skip='x-x+y-z-')


def sello(M):      # rubber stamp: handle of boxwood, brass neck
    M.caja((-.036, 0, -.019), (.036, .012, .019), solo((52, 30, 40), .7), .002); M.caja((-.038, .012, -.021), (.038, .026, .021), nogal, .003); M.rev([(.009, .026), (.008, .036), (.0065, .046), (.010, .056), (.0165, .074), (.0175, .088), (.012, .100), (0, .104)], solo((150, 104, 58), .35), (9, 40), None, .001); M.rev([(.0095, .030), (.0105, .034), (.0095, .038)], laton, (9, 40), None, .001)


def tampon(M):     # ink pad, lid open; and an inkwell
    M.caja((-.055, 0, -.035), (.055, .014, .035), negro, .003); M.caja((-.048, .0135, -.028), (.048, .0165, .028), solo((38, 26, 74), .85, 0, .3), .002, skip='y-'); M.T = rot('x', -1.95, (0, .013, -.036)); M.caja((-.055, -.002, 0), (.055, .006, .070), negro, .003); M.T = rot('y', 0, (.115, 0, 0)); M.rev([(.030, 0), (.032, .004), (.031, .030), (.022, .040), (.013, .044), (.014, .054), (.011, .054), (.010, .044), (0, .042)], solo((40, 46, 60), .15), (10, 48), None, .001); M.T = I4


def quinque(M):    # the lamp of the Office: brass foot, a white globe that never flickers (the globe is the game's: r 0.085 at 0.30)
    M.rev([(0, 0), (.080, 0), (.083, .006), (.078, .014), (.045, .024), (.020, .040), (.013, .070), (.017, .085), (.012, .100), (.011, .165), (.018, .180), (.038, .196), (.046, .212), (.040, .222), (.030, .224)], laton, (12, 72), None, .002); [setattr(M, 'T', rot('y', a)) or M.tubo([(0, .215, .040), (0, .232, .062), (0, .240, .060)], [.004, .004, .003], laton, (5, 14)) for a in (0, 2.09, 4.19)]; M.T = I4


def jaula(M):      # the cage: a tray, twenty wires, a ring to carry it; whoever carries it holds it against the coat, so it is not cold
    M.rev([(0, 0), (.125, 0), (.130, .004), (.130, .034), (.124, .036), (.122, .008), (0, .008)], solo((84, 104, 92), .5), (16, 72), None, .002); n = 16
    for i in range(n): a = i / n * 2 * PI; M.T = rot('y', a); M.tubo(curva([(0, .03, .124), (0, .13, .125), (0, .215, .118), (0, .278, .075), (0, .305, .006)], 7 if not M.hi else 24), .0017, laton, (4, 10), None, 1, cap=False)
    M.T = I4
    for y, r in ((.115, .1255), (.215, .1190)): M.tubo([(r * math.sin(a), y, r * math.cos(a)) for a in np.linspace(0, 2 * PI, 17)], .002, laton, (4, 10), None, 3, cap=False)
    M.rev([(.012, .298), (.014, .304), (.009, .314), (0, .318)], laton, (8, 30), None, .001); M.tubo([(.020 * math.sin(a), .336 + .020 * math.cos(a), 0) for a in np.linspace(0, 2 * PI, 11)], .0028, laton, (5, 12), None, 3, cap=False); M.tubo([(-.122, .105, .02), (0, .105, .02), (.122, .105, .02)], .004, caña, (5, 14)); M.caja((.075, .036, -.05), (.115, .062, -.01), solo((222, 218, 204), .3), .003)


def canario(M):    # yellow, and round because he is singing or because he is cold. Stands at 0
    def pl(p, d): c = mix(rgb(232, 188, 44), rgb(246, 218, 110), .5 + .6 * fbm(p * V(1, .4, 1), 150, 3)); al = np.exp(-((np.abs(p[..., 0]) - .017) / .007) ** 2) * (np.abs(p[..., 1] - .036) < .014); return mix(c, rgb(150, 124, 48), al * .55), .8, 0.
    M.T = rot('x', .55, (0, .004, -.004)); M.rev([(0, .0), (.010, .004), (.0175, .016), (.0195, .028), (.0165, .042), (.0115, .052), (.0, .055)], pl, (9, 48), None, .0008); M.T = rot('x', .1, (0, .044, .022)); M.rev([(0, 0), (.0095, .004), (.0135, .013), (.0115, .022), (0, .0275)], pl, (8, 40), None, .0008); M.T = rot('x', PI / 2 - .1, (0, .058, .034)); M.rev([(.004, 0), (.0025, .005), (0, .010)], solo((206, 140, 92), .4), (5, 20), None, .0008); M.T = rot('x', -2.15, (0, .012, -.008)); M.caja((-.006, 0, -.002), (.006, .044, .002), pl, .001); M.T = I4
    for s in (-1, 1): M.T = rot('z', 0, (s * .0105, .0605, .0305)); M.rev([(0, -.002), (.0018, 0), (0, .002)], solo((8, 8, 10), .1), (5, 16), None, .0005); M.T = I4; M.tubo([(s * .006, .012, .004), (s * .006, .0, .006), (s * .006, -.003, .012)], .0011, solo((206, 150, 120), .5), (4, 8))


def maleta(M):     # a case of cardboard, a string round it, a corner of a shirt caught in the lid
    M.caja((-.30, 0, -.085), (.30, .205, .085), carton, .010); M.caja((-.303, .205, -.088), (.303, .385, .088), carton, .012); [M.caja((sx * .275 - .03, y0, -.0905), (sx * .275 + .03, y0 + .055, .0905), solo((84, 52, 32), .6), .006) for sx in (-1, 1) for y0 in (-.001, .333)]; M.tubo([(-.075, .385, 0), (-.066, .415, 0), (0, .424, 0), (.066, .415, 0), (.075, .385, 0)], .010, solo((70, 42, 28), .5), (6, 26)); [M.caja((x - .022, .180, .0865), (x + .022, .232, .096), laton, .002) for x in (-.18, .18)]
    for x in (-.115, .10): M.tubo([(x, -.004, -.092), (x + .004, .19, -.095), (x, .389, -.092), (x, .393, 0), (x, .389, .092), (x - .004, .19, .097), (x, -.004, .092)], .0042, soga, (4, 14), lambda g, l: .001 * np.sin(g * 2 + l * 700), 14)
    M.grid(np.stack([np.stack([np.linspace(.17, .26, 12), .207 - t * .055 * np.sin(np.linspace(0, PI, 12)) ** .5 - .001, np.full(12, .0895) + .012 * t * (1 + .5 * np.sin(np.linspace(0, 9, 12)))], -1) for t in np.linspace(1, 0, 6)]), *papel(np.zeros((6, 12, 3)), 0))


def paraguas(M):   # Liverpool, 1810: eight ribs, black gone green; the stick stands on 0, the canopy opens at 0.62
    n = 8; N_, K = (160, 40) if M.hi else (16, 5); g = np.arange(N_) / N_ * 2 * PI; t = np.linspace(.02, 1, K)[:, None]; f = np.abs(np.cos(g * n / 2)); R = .56 * t * (1 - (1 - f) * .115 * t ** 2); y = 1.00 - .30 * t ** 2.1 - .035 * (1 - f) * np.sin(t * PI) + .018 * (1 - f) * t ** 4; co = np.stack([R * np.sin(g), y * np.ones_like(g), R * np.cos(g)], -1); q = (np.abs(((g * n / (2 * PI)) + .5) % 1 - .5) < .02) if M.hi else 0 * g
    if M.hi: co[..., 1] += .003 * q
    c, r, m = levita(co, 0); M.grid(co[::-1], c[::-1], r[::-1] if np.ndim(r) else r, m, wrap=True); co2 = co.copy(); co2[..., 1] -= .026; M.grid(co2, c * .8, .85, 0., wrap=True)
    for i in range(n): a = i / n * 2 * PI; M.T = rot('y', a); rr = np.linspace(.02, 1, 7); M.tubo([(0, 1.0 - .30 * x ** 2.1 - .010, .56 * x) for x in rr], .0026, bruñido, (4, 10), None, 3); M.tubo([(0, .70, .012), (0, .86, .27)], .0022, bruñido, (4, 10), None, 1); M.T = I4
    M.tubo([(0, .06, 0), (0, .35, 0), (0, .70, 0), (0, 1.03, 0)], .0085, nogalv, (6, 24)); M.rev([(.008, 1.0), (.012, 1.008), (.008, 1.02), (.004, 1.07), (0, 1.075)], laton, (7, 30), None, .001); M.rev([(.010, .685), (.016, .692), (.016, .712), (.010, .720)], bruñido, (7, 30), None, .001); M.tubo(curva([(0, .10, 0), (0, .045, 0), (0, .008, .012), (0, .0, .045), (0, .022, .075), (0, .045, .078)], 11 if not M.hi else 40), .0115, solo((150, 104, 58), .32), (7, 28), None, 1)


def escoba(M):     # Tomasa's: half as tall again as she is, the straw worn on one side only
    M.tubo([(0, .60, 0), (.008, 1.0, .004), (-.006, 1.6, -.004), (0, 2.06, 0)], [.0175, .0170, .0165, .0150], caña, (7, 28))
    bul = [(.0, .02), (.12, .0), (.175, .05), (.160, .22), (.105, .40), (.052, .54), (.034, .62), (.026, .66)]; M.T = rot('y', 0) @ np.diag([1, 1, .55, 1.0]); M.rev(bul, paja, (14, 300), lambda g, t, R, y: .008 * np.abs(np.sin(g * 46 + 3 * np.sin(g * 5))) * (R > .03) + .016 * np.sin(g * 3 + 1) * (y < .25), .003); [M.rev([(R + .006, y - .009), (R + .014, y), (R + .006, y + .009)], solo((156, 50, 44), .8), (14, 80), None, .0015) for y, R in ((.42, .098), (.47, .078), (.53, .056))]; M.T = I4


def pizarra(M):    # the slate: a cross for each
    M.caja((-.125, .015, -.004), (.125, .305, .004), cruz, .001); [M.caja(a, b, nogal, .003) for a, b in (((-.142, 0, -.008), (.142, .020, .008)), ((-.142, .300, -.008), (.142, .320, .008)), ((-.142, .018, -.0078), (-.122, .302, .0078)), ((.122, .018, -.0078), (.142, .302, .0078)))]; M.tubo([(.10, .30, .008), (.13, .22, .016), (.115, .12, .012)], .0018, soga, (4, 10))


def esponja(M):    # vinegar in it
    n, m = (90, 60) if M.hi else (11, 8); a = np.arange(n) / n * 2 * PI; b = np.linspace(-PI / 2, PI / 2, m)[:, None]; d = np.stack([np.cos(b) * np.sin(a), np.sin(b) * np.ones_like(a), np.cos(b) * np.cos(a)], -1); s = np.stack([.052 * np.ones_like(a), .034 * np.ones_like(a), .040 * np.ones_like(a)], -1); p = d * s; h = fbm(p, 26, 3) * .006; po = sst(.25, .6, ruido(p, 120)); p = p * (1 + (h - (po * .004 if M.hi else 0))[..., None] / .042); M.grid(p + V(0, .034, 0), mix(rgb(206, 164, 88), rgb(120, 82, 38), po), .95, 0., wrap=True)


def hoja_tijera(M): # one half of the big scissors of the house of the keys: blade up, eye down, pivot at 0. The other is the same, turned over
    k = 30 if M.hi else 6; t = np.linspace(0, 1, k); a = np.stack([-.004 - .003 * t, .24 * t], -1); b = np.stack([.021 * (1 - t) ** .7 + .001, .24 * t], -1)
    def fila(z, s): q = np.linspace(0, 1, 8 if M.hi else 2)[None, :, None]; xy = a[:, None] * (1 - q) + b[:, None] * q; return np.concatenate([xy, np.full((*xy.shape[:2], 1), z)], -1)[:, ::s]
    for z, s in ((.0036, 1), (.0002, -1)): co = fila(z, s); c, r, m = bruñido(co, 0); M.grid(co, c, r, m)
    for e, s in ((a, 1), (b, -1)): co = np.stack([np.concatenate([e, np.full((k, 1), .0002)], -1), np.concatenate([e, np.full((k, 1), .0036)], -1)], 1)[:, ::s]; M.grid(co, *bruñido(co, 0))
    M.tubo(curva([(.006, .012, .002), (.002, -.03, .002), (-.012, -.075, .002), (-.020, -.105, .002)], 7 if not M.hi else 24), [.0085] * (7 if not M.hi else 24), negro, (6, 22), None, 1); M.tubo([(-.030 + .026 * math.sin(q) * 1.0, -.140 - .040 * math.cos(q), .002) for q in np.linspace(PI - .35, 3 * PI - .35, 15)], .0062, negro, (6, 20), None, 3, cap=False); M.T = rot('x', PI / 2, (.006, 0, .003)); M.rev([(.009, 0), (.009, .002), (.004, .0045), (0, .0045)], laton, (8, 30), None, .0006); M.T = I4


def candileja(M):  # a lamp of clay, one wick: what those outside have. The flame is the game's, at (0, .052, .062)
    M.rev([(0, .002), (.036, 0), (.040, .006), (.050, .022), (.046, .036), (.028, .042), (.014, .040), (.012, .034), (0, .032)], barro, (12, 64), None, .002); M.T = rot('x', 1.15, (0, .022, .034)); M.rev([(.020, 0), (.016, .02), (.0125, .034), (.007, .036), (.006, .028)], barro, (8, 40), None, .0015); M.T = I4; M.tubo([(0, .034, -.040), (0, .050, -.064), (0, .030, -.076), (0, .010, -.046)], .0055, barro, (6, 22))


def reflector(M):  # the bull's-eye of the towers: a drum of iron with a lens, on a fork; points to +z, its axis at 1.25. The lens is the game's: r .15 at z .235
    M.rev([(.20, 0), (.20, .03), (.05, .05), (.034, .10), (.030, .86), (.045, .90), (.045, .94), (0, .94)], negro, (12, 72)); M.T = rot('y', 0); M.tubo(curva([(-.235, 1.25, 0), (-.235, 1.08, 0), (-.16, .97, 0), (0, .935, 0), (.16, .97, 0), (.235, 1.08, 0), (.235, 1.25, 0)], 13 if not M.hi else 60), .017, negro, (6, 24), None, 1)
    M.T = rot('x', PI / 2, (0, 1.25, 0)); M.rev([(0, -.20), (.10, -.195), (.165, -.165), (.185, -.12), (.190, .14), (.205, .150), (.205, .175), (.180, .180), (.180, .235), (.168, .238), (.150, .200), (.10, .10), (0, .04)], negro, (18, 110)); [M.rev([(.1865, y - .008), (.194, y), (.1875, y + .008)], laton, (18, 90), None, .002) for y in (-.09, .10)]; M.T = I4; M.rev([(.070, 1.415), (.066, 1.46), (.085, 1.468), (.085, 1.482), (.045, 1.52), (.045, 1.545), (.075, 1.552), (.030, 1.60), (0, 1.605)], negro, (12, 72), None, .003); [setattr(M, 'T', rot('z', s * PI / 2, (0, 1.25, 0))) or M.rev([(.028, .188), (.034, .20), (.034, .235), (.018, .245), (.018, .262), (0, .265)], laton, (9, 40), None, .002) for s in (-1, 1)]; M.T = I4; M.tubo([(-.05, 1.10, -.18), (-.05, 1.05, -.24), (.05, 1.05, -.24), (.05, 1.10, -.18)], .010, nogal, (6, 20), None, 5)


def ovillo(M):     # the skein, tied in the middle, as she wears it and as it flies
    n, m = (300, 50) if M.hi else (22, 7); a = np.arange(n) / n * 2 * PI; b = np.arange(m) / m * 2 * PI; A, B = np.meshgrid(a, b); w = .5 + .5 * np.cos(2 * A); r = .020 + .012 * (1 - w); R1, R2 = .105, .046; cx, cy = R1 * np.cos(A), R2 * np.sin(A) * (1 - .35 * np.exp(-(np.cos(A) / .35) ** 2)); hn = .0022 * np.sin(B * 7 + A * 26) + .0012 * np.sin(B * 15 - A * 60) if M.hi else 0; r = r + hn; nx, ny = np.cos(A), np.sin(A); co = np.stack([cx + r * np.cos(B) * nx, cy + r * np.cos(B) * ny, r * np.sin(B)], -1); f = .5 + .5 * np.sin(B * 7 + A * 26); M.grid(np.concatenate([co, co[:1]])[::-1], np.concatenate([(q := mix(rgb(104, 18, 20), rgb(188, 44, 38), .25 + .6 * f)), q[:1]])[::-1], .92, 0., wrap=True); M.T = rot('y', PI / 2); M.tubo([(.036 * math.sin(q), .050 * math.cos(q), 0) for q in np.linspace(0, 2 * PI, 13)], .0052, solo((206, 60, 48), .9), (5, 16), None, 3, cap=False); M.T = I4


PIEZAS = dict(eje=(eje, .8), reja=(reja, .6), bufete=(bufete, .85), casillero=(casillero, .9), sello=(sello, 2.6), tampon=(tampon, 2.4), quinque=(quinque, 1.6), jaula=(jaula, 1.7), canario=(canario, 5.0), maleta=(maleta, 1.1), paraguas=(paraguas, .95), escoba=(escoba, 1.0), pizarra=(pizarra, 2.2), esponja=(esponja, 2.4), tijera=(hoja_tijera, 2.6), candileja=(candileja, 2.2), reflector=(reflector, .9), ovillo=(ovillo, 2.4))
_t = _s[_i:]; _t = '\n'.join(l for l in _t.split('\n') if not l.startswith('PIEZAS')); _t = _t.replace("{'farola': 0.02", "{'eje': .012, 'reja': .012, 'canario': .004, 'sello': .004, 'tampon': .005, 'tijera': .004, 'candileja': .006, 'jaula': .003, 'esponja': .012, 'ovillo': .010, 'paraguas': .010, 'pizarra': .005, 'farola': 0.02"); exec(compile(_t, _f, 'exec'))
