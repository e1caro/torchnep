# The high altar of the Caridad, carved and gilded again for the game: twisted columns, the Burial of Christ, the two Saints and the three Virtues.
#   blender -b --factory-startup -P retablo.py -- <out folder> [height=2048] [samples=96]     writes dia.png (even light), luz.png (only its candles) and hondo.png (how far each point stands out)
import sys, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from talla import *
from gente import person
A = sys.argv[sys.argv.index('--') + 1:]
OUT, H_, SPP = A[0], int(A[1]) if len(A) > 1 else 2048, int(A[2]) if len(A) > 2 else 96
W, H = 8.4, 11.12
S = start(int(H_ * W / H), H_, SPP, view='Filmic', look='Medium High Contrast')
subprocess.run(['python', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'retablo_telas.py'), OUT], check=True)
G, G2 = gilding(), gilding('oro_viejo', (.42, .215, .055), .46, 2.2)
RED, GREEN, BLUE = mat('bol', (.115, .016, .010), .5, noise=.35, scale=5, dirt=1.), mat('verde', (.018, .060, .034), .45, noise=.3, scale=5), mat('azul', (.018, .040, .12), .5, noise=.3, scale=5)
SKIN, HAIR = mat('carne', (.62, .33, .21), .42, noise=.12, scale=8, dirt=.5), mat('pelo', (.13, .055, .020), .5)
STONE, LINEN = mat('sepulcro', (.30, .27, .22), .6, noise=.4, scale=4, dirt=1.), mat('sabana', (.62, .57, .47), .8, sheen=.2, noise=.1)
WOOD = mat('cruz', (.14, .075, .03), .6, noise=.3, scale=6)
T = Taller(); CORN = [(0, 0), (.03, .02), (.04, .08), (.02, .10), (.10, .20), (.13, .22), (.13, .28), (.16, .30), (.18, .36)]
both = (-1, 1)

# ---------------------------------------------------------------- the wall behind: a crimson cloth painted with gold
pm = mat('pano', rough=.8, tex=OUT + '/pano.png')
for x0, x1, y0, y1 in ((-4.4, -1.5, -.1, 11.3), (1.5, 4.4, -.1, 11.3), (-1.5, 1.5, 6.5, 11.3), (-1.5, 1.5, -.1, 2.3)):      # open behind the great arch
    mesh('pano', [[x0, y0, -.25], [x1, y0, -.25], [x1, y1, -.25], [x0, y1, -.25]], np.array([[0, 1, 2, 3]]), pm, [[(x + 4.4) / 8.8, (y + .1) / 11.4] for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
# ---------------------------------------------------------------- the bench
T.add(G2, *cube((0, 1.05, 0), (4.05, 1.10, .16)))
for q in both:
    for x, z, w in ((1.78, .75, .40), (3.62, .55, .38)):
        T.add(G2, *cube((q * x, 1.05, z / 2 + .1), (w * .86, 1.0, z / 2 + .22))); mould(T, G, q * x - w * .86, q * x + w * .86, 1.98, z + .32, CORN[:7]); mould(T, G, q * x - w * .86, q * x + w * .86, .0, z + .32, [(.10, 0), (.10, .16), (.05, .22), (.05, .27), (0, .32)])
        T.add(RED, *cube((q * x, 1.15, z + .325), (w * .60, .62, .004))); R = I3
        for s in both: scroll(T, G, (q * x + s * .13, 1.36, z + .33), .13, R, s, 1.4, .10, 4); scroll(T, G, (q * x + s * .13, .92, z + .33), .13, np.diag([1., -1., 1.]), s, 1.4, .10, 4)
        cherub(T, G, (q * x, 1.68, z + .36), .22, I3, SKIN, HAIR)
    x = q * 2.70; T.add(RED, *cube((x, 1.10, .165), (.50, .80, .004))); mould(T, G, x - .52, x + .52, 1.86, .17, [(0, 0), (.03, .03), (.03, .07), (0, .10)])
    for s in both: scroll(T, G, (x + s * .24, 1.42, .18), .22, I3, s); scroll(T, G, (x + s * .24, .80, .18), .22, np.diag([1., -1., 1.]), s)
    flower(T, G, V(x, 1.11, .20), .17)
mould(T, G, -4.05, 4.05, 2.02, .20, CORN[:7])
# the tabernacle: a little temple with its dome
for k in range(6):
    a = math.pi * (k + .5) / 6; c = V(-math.cos(a) * .52, 0, .30 + math.sin(a) * .42)
    twisted(T, G, c[0], c[2], 1.22, 1.88, .040, 3, 1 if k < 3 else -1); T.add(G, *cube(c + V(0, 1.19, 0), (.062, .04, .062))); capital(T, G, c[0], c[2], 1.88, .040, .12)
T.add(G2, *turn([(.46, 1.1), (.46, 2.0)], (0, 0, .28))); T.add(G, *turn([(.60, 1.02), (.66, 1.06), (.66, 1.12), (.58, 1.16)], (0, 0, .28))); T.add(G, *turn([(.58, 2.0), (.64, 2.03), (.64, 2.08), (.70, 2.14), (.52, 2.16), (.50, 2.26), (.42, 2.42), (.28, 2.55), (.10, 2.62), (.10, 2.68), (0, 2.76)], (0, 0, .28)))
T.add(RED, *cube((0, 1.55, .745), (.20, .30, .008))); T.add(G, *turn([(.0, 0), (.075, .01), (.02, .05), (.02, .12), (.045, .15), (.080, .20), (.085, .29), (.075, .29), (0, .22)], (0, 1.38, .76), 24)); T.add(LINEN, *egg((0, 1.74, .76), (.060, .060, .012)))
for i in range(16):
    a = i * math.pi / 8; T.add(G, *sweep([V(0, 1.74, .755) + V(math.cos(a), math.sin(a), 0) * r for r in (.07, .11 + .03 * (i % 2))], .006, 5, [1, .3]))

# ---------------------------------------------------------------- the columns and the walls between them
for q in both:
    for x, z in ((1.78, .75), (3.62, .55)):
        T.add(G, *turn([(.36, 0), (.36, .07), (.33, .12), (.29, .14), (.33, .20), (.29, .26), (.26, .27)], (q * x, 2.27, z))); twisted(T, G, q * x, z, 2.52, 6.10, .245, 5, q, G2); capital(T, G, q * x, z, 6.08, .235, .62)
    T.add(G2, *cube((q * 3.98, 4.5, .02), (.10, 2.25, .12)));
    # the side niche with its Saint
    x = q * 2.70; r = .60; yy = 5.02
    T.add(RED, *cube((x, 3.9, -.20), (.62, 1.6, .02))); T.add(BLUE, *cube((x, 3.75, -.17), (.56, 1.3, .01)))
    for s in both: T.add(G2, *cube((x + s * .73, 4.35, .02), (.16, 2.05, .17))); T.add(G, *cube((x + s * .60, 3.80, .20), (.028, 1.24, .03)))
    T.add(G2, *cube((x, 6.10, .02), (.60, .42, .15))); shell(T, G, (x, yy, .16), r)
    t = np.linspace(0, math.pi, 40); T.add(G, *sweep(np.stack([x + np.cos(t) * r, yy + np.sin(t) * r, 0 * t + .20], -1), .035, 8)); T.add(G2, *turn([(.0, 0), (.10, .03), (.28, .22), (.36, .28), (.36, .36), (0, .36)], (x, 2.32, .22)))
    for i in range(5): a = math.pi * (i + .5) / 5; T.add(G, *leaf(V(x - math.cos(a) * .14, 2.38, .24 + math.sin(a) * .14), V(-math.cos(a) * .4, 1, 0), V(-math.cos(a), 0, math.sin(a)), .22, .09, .8))
    cherub(T, G, (x, 5.90, .26), .24, I3, SKIN, HAIR)
    for s in both: scroll(T, G, (x + s * .33, 6.22, .18), .20, I3, s, 1.4)
# ---------------------------------------------------------------- the great opening of the middle
r, yy = 1.42, 4.98
P, F = [], []; t = np.linspace(0, math.pi, 49)
arc = np.stack([np.cos(t) * r, yy + np.sin(t) * r], -1); top = np.stack([np.linspace(1.62, -1.62, 49), np.full(49, 6.75)], -1)
T.add(G2, np.concatenate([np.c_[arc, np.full(49, .20)], np.c_[top, np.full(49, .20)]]), np.array([[i, i + 49, i + 50, i + 1] for i in range(48)]))
for q in both: T.add(G2, *cube((q * 1.52, 3.65, .08), (.10, 1.40, .14))); T.add(G2, *cube((q * (r + .02), 3.65, -.55), (.02, 1.36, .70)))
T.add(G2, np.concatenate([np.c_[arc, np.full(49, .20)], np.c_[arc, np.full(49, -1.3)]]), np.array([[i, i + 1, i + 50, i + 49] for i in range(48)]))
T.add(G, *sweep(np.concatenate([[[r, 2.3, .22]], np.c_[arc, np.full(49, .22)], [[-r, 2.3, .22]]]), .050, 10)); T.add(G, *sweep(np.concatenate([[[r + .11, 2.3, .22]], np.c_[np.cos(t) * (r + .11), yy + np.sin(t) * (r + .11), np.full(49, .22)], [[-r - .11, 2.3, .22]]]), .020, 8))
for i in range(15): a = math.pi * (i + .5) / 15; e = V(math.cos(a), math.sin(a), 0); T.add(G, *leaf(V(0, yy, .24) + e * (r - .02), e, V(0, 0, 1), .17, .065, .9))
mesh('calvario', [[-1.7, 2.2, -1.25], [1.7, 2.2, -1.25], [1.7, 6.7, -1.25], [-1.7, 6.7, -1.25]], np.array([[0, 1, 2, 3]]), mat('calvario', rough=.8, tex=OUT + '/calvario.png'), [[0, 0], [1, 0], [1, 1], [0, 1]])
T.add(STONE, *cube((0, 2.28, -.5), (1.42, .05, .75)))
for q in both:
    scroll(T, G, (q * 1.30, 6.42, .24), .20, I3, -q, 1.4); cherub(T, G, (q * .78, 6.50, .30), .23, rot((0, 0, 1), -q * 16), SKIN, HAIR)
T.add(G, *egg((0, 6.62, .34), (.21, .27, .07))); T.add(RED, *egg((0, 6.62, .37), (.15, .21, .055)))
for q in both: scroll(T, G, (q * .27, 6.70, .32), .13, I3, q, 1.4, .1, 4)
# the Burial: the stone tomb, the sheet, and those who lower Him
K = 1.13
T.add(STONE, *cube((.05, 2.68, .02), (1.02, .34, .30))); mould(T, STONE, -.99, 1.09, 2.98, .30, [(0, 0), (.05, .03), (.05, .09), (0, .10)], -.3)
for i in range(4): flower(T, STONE, V(-.62 + i * .44, 2.66, .325), .14)
Rc = rot((0, 0, 1), -11)
cr = person('caballero', V(.98, 3.14, .15), 0, 1.02, Rc @ rot((1, 0, 0), 24) @ np.array([[0, -1, 0], [0, 0, 1], [-1, 0, 0]], float), robe=(.62, .57, .47))
for o in cr:
    if o.name.split('_')[1].split('.')[0] in ('hair', 'beard'):                 # brown, not grey
        m = o.data.materials[0]; b = bsdf(m); l = b.inputs['Base Color'].links
        if l:
            v = m.node_tree.nodes.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY'; v.inputs[1].default_value = (.42, .20, .09); m.node_tree.links.new(l[0].from_socket, v.inputs[0]); m.node_tree.links.new(v.outputs[0], b.inputs['Base Color'])
P = []
for u in np.linspace(0, 1, 90):                                                 # the sheet He is carried on
    for v in np.linspace(-1, 1, 40):
        x = lerp(-1.02, 1.06, u); s_ = math.sin(u * math.pi); P.append([x, 3.52 - .42 * s_ - (x + 1) * .13 - (max(0, v) ** 1.5) * (.42 + .10 * math.sin(u * 17)) + .12 * max(0, -v), .02 + v * .33 + .035 * math.sin(u * 40 + v * 2) * max(0, v) + .02 * math.sin(u * 23)])
T.add(LINEN, P, grid(90, 40))
person('arimatea', V(-1.22, 2.33, -.16), 66, K, robe=(.33, .035, .025), mantle=(.42, .22, .045)); person('nicodemo', V(1.22, 2.33, -.10), -70, K, robe=(.05, .13, .07), mantle=(.30, .045, .03))
person('virgen', V(-.12, 2.55, -.62), 8, K, all_=None, robe=(.035, .055, .20)); person('juan', V(.42, 2.50, -.72), -14, K, robe=(.045, .16, .075), mantle=(.40, .035, .025)); person('magdalena', V(.86, 2.45, -.46), -34, K * .97, robe=(.44, .25, .06)); person('maria', V(-.66, 2.48, -.66), 26, K * .97, robe=(.20, .09, .16))
# ---------------------------------------------------------------- the Saints
sj = V(-2.70, 2.68, .22); person('sanjorge', sj, 6, 1.10, robe=(.20, .06, .035), mantle=(.34, .025, .018))
STEEL = mat('arnes', (.42, .42, .43), .28, metal=1, noise=.2, scale=12, dirt=1.2); q_ = lambda y, z=0.: sj + V(.0, y * 1.1, z)
T.add(STEEL, *egg(q_(1.27, .03), (.215, .27, .175))); T.add(STEEL, *egg(q_(1.30, .10), (.17, .20, .135)))                       # breastplate, skirt of plates, greaves and helmet with its plumes
T.add(STEEL, *turn([(.20, 0), (.185, .05), (.19, .11), (.165, .16)], q_(1.00, .02), 32))
for k in range(3):
    for i in range(14): a = i * 2 * math.pi / 14 + k * .22; e = V(math.cos(a), 0, math.sin(a)); T.add((STEEL, RED, G)[k], *leaf(q_(1.02 - k * .035, .02) + e * (.185 - .015 * k), V(0, -1, 0) + e * .32, e, .27 + .06 * k, .055, .12, 1))
for h in both:
    T.add(STEEL, *egg(q_(1.42, .02) + V(h * .235, 0, 0), (.085, .10, .10))); T.add(STEEL, *egg(q_(.30, .06) + V(h * .105, 0, 0), (.072, .22, .082))); T.add(STEEL, *egg(q_(.52, .10) + V(h * .105, 0, 0), (.062, .06, .06)))
T.add(STEEL, *turn([(.135, 0), (.14, .05), (.12, .11), (.07, .155), (0, .17)], q_(1.665, .02), 28)); T.add(G, *turn([(.138, 0), (.15, .012), (.138, .026)], q_(1.665, .02), 28))
for i in range(6): T.add(RED, *leaf(q_(1.80, .0), V(-.25 + i * .10, 1, -.2), V(0, .3, 1), .30 - .02 * abs(i - 2), .06, .8, 1))
T.add(G, *sweep([sj + V(-.46, 2.30, .22), sj + V(-.30, -.02, .34)], .016, 8)); T.add(G, *leaf(sj + V(-.46, 2.30, .22), V(-.1, 1, 0), V(0, 0, 1), .20, .05, .1, 1))
P = [sj + V(.42 * math.cos(t) - .04, .10 + .10 * math.sin(t * 2.3), .22 + .13 * math.sin(t)) for t in np.linspace(-.4, 6.6, 60)]; T.add(GREEN, *sweep(P, .07, 10, np.interp(np.linspace(0, 1, 60), [0, .3, .75, 1], [.15, .9, 1.1, .8]))); T.add(GREEN, *egg(P[-1] + V(.05, .03, .04), (.12, .075, .08))); wing(T, GREEN, P[34], .30, -1)
sr = V(2.70, 2.68, .22); person('andando', sr, 4, 1.10, robe=(.30, .17, .06), mantle=(.05, .11, .06)); T.add(WOOD, *sweep([sr + V(-.45, 2.10, .30), sr + V(-.42, .0, .36)], .017, 8)); T.add(G, *egg(sr + V(-.447, 1.94, .32), (.05, .07, .05)))
dog = sr + V(.36, .0, .24); T.add(LINEN, *egg(dog + V(0, .20, 0), (.085, .17, .10), rot((1, 0, 0), 14))); T.add(LINEN, *egg(dog + V(-.02, .40, .05), (.065, .065, .085))); T.add(LINEN, *egg(dog + V(-.03, .38, .13), (.035, .032, .055)))
for s in both: T.add(WOOD, *egg(dog + V(-.02 + s * .062, .40, .03), (.018, .055, .034))); T.add(LINEN, *sweep([dog + V(s * .05, .22, .07), dog + V(s * .055, 0, .10)], .024, 7))

# ---------------------------------------------------------------- the entablature, that breaks forward over the columns
for x0, x1, z in [(-4.10, 4.10, .22), (-2.16, -1.40, 1.05), (1.40, 2.16, 1.05), (-4.0, -3.24, .85), (3.24, 4.0, .85)]:
    mould(T, G, x0, x1, 6.70, z, [(0, 0), (.02, .0), (.02, .08), (.04, .09), (.04, .18), (.06, .20)]); T.add(G2, *cube(((x0 + x1) / 2, 7.08, z / 2), ((x1 - x0) / 2, .20, z / 2 + .01))); mould(T, G, x0, x1, 7.26, z, CORN)
    for i in range(int((x1 - x0) / .11)): T.add(G, *cube((x0 + .055 + i * .11, 7.40, z + .05), (.032, .042, .045)))
for q in both:
    for x, z in ((1.78, 1.08), (3.62, .88)): cherub(T, G, (q * x, 7.08, z + .02), .21, I3, SKIN, HAIR)
    for x in (2.45, 2.95): scroll(T, G, (q * x, 7.08, .25), .15, I3, 1 if x > 2.7 else -1, 1.4, .1, 4)
    for x in (.40, .95): scroll(T, G, (q * x, 7.08, .25), .16, I3, q if x < .7 else -q, 1.4, .1, 4)
flower(T, G, V(0, 7.08, .27), .17)
# ---------------------------------------------------------------- the attic: Charity among her children, Faith and Hope at her sides
y0 = 7.62; T.add(RED, *cube((0, y0 + 1.15, -.18), (1.30, 1.2, .02))); T.add(BLUE, *cube((0, y0 + 1.25, -.15), (.98, 1.1, .01)))
for q in both:
    T.add(G2, *cube((q * 1.22, y0 + 1.05, .06), (.20, 1.05, .18))); T.add(G, *cube((q * 1.18, y0 + .13, .42), (.17, .13, .17))); twisted(T, G, q * 1.18, .42, y0 + .26, y0 + 1.72, .10, 4, q, G2); capital(T, G, q * 1.18, .42, y0 + 1.72, .10, .26); mould(T, G, q * 1.18 - .16, q * 1.18 + .16, y0 + 1.98, .56, [(0, 0), (.03, .03), (.05, .10), (.09, .12), (.09, .17)])
    t = np.linspace(0, 1, 60); a = np.stack([q * (1.50 + 2.15 * t), y0 + 1.95 - 1.85 * t ** .62 + .10 * np.sin(t * 7), np.full(60, .12)], -1); T.add(G, *sweep(a, .085, 10, np.linspace(.8, 1.3, 60))); T.add(G2, np.concatenate([a, a * V(1, 0, 1) + V(0, y0 - .05, -.02)]), np.array([[i, i + 1, i + 61, i + 60] if q < 0 else [i + 60, i + 61, i + 1, i] for i in range(59)]))
    scroll(T, G, a[0] + V(q * .10, .06, .06), .24, I3, -q, 1.5); scroll(T, G, a[-1] + V(-q * .10, .20, .08), .26, I3, q, 1.5)
    for k in (10, 20, 30, 40, 50): d = unit(a[k + 1] - a[k - 1]); T.add(G, *leaf(a[k], V(-d[1], d[0], 0) * q + d * .5, V(0, 0, 1), .30, .10, .8))
    c = V(q * 3.80, y0 + .02, .40); T.add(G, *turn([(.0, 0), (.13, .0), (.13, .05), (.05, .11), (.05, .17), (.16, .34), (.19, .50), (.15, .62), (.08, .68), (.12, .74), (0, .75)], c, 28))      # vases with fire
    for i in range(7): b = (i - 3) * .22; T.add(G, *leaf(c + V(math.sin(b) * .05, .70, .02 * (i % 2)), V(math.sin(b), 1, 0), V(0, 0, 1), .40 - .05 * abs(i - 3), .055, .25, 1))
    # an angel that kneels on the pediment
    v = V(q * .98, y0 + 2.42, .32); person('maria' if q < 0 else 'fe', v + V(0, -.12, 0), -q * 30, .60, all_=G); wing(T, G, v + V(q * .10, .66, -.05), .62, q, rot((0, 1, 0), 0)); wing(T, G, v + V(-q * .02, .66, -.08), .46, -q)
t = np.linspace(.12, .88, 50) * math.pi; A_ = np.stack([np.cos(t) * 1.42, y0 + 1.60 + np.sin(t) * .84, np.full(50, .50)], -1)
for o, k in ((0, .06), (.09, .035), (-.07, .028)): T.add(G, *sweep(A_ + unit(V(0, 1, 0)) * o, k, 10))
T.add(G2, np.concatenate([A_ + V(0, .05, -.02), A_ * V(1, 0, 1) + V(0, y0 + 2.0, -.10)]), np.array([[i, i + 50, i + 51, i + 1] for i in range(49)]))
shell(T, G, (0, y0 + 1.42, .10), .86, 13)
cl = mat('nubes', (.50, .47, .45), .7, dirt=.6)
for x, y, z, k in ((-.45, .12, .30, .26), (.0, .08, .42, .30), (.46, .12, .30, .27), (-.70, .06, .16, .20), (.72, .06, .16, .20), (.22, .20, .15, .26), (-.22, .20, .15, .26)): T.add(cl, *egg((x, y0 + y, z), V(1.1, .75, .8) * k))
c = V(0, y0 + .10, .22); person('caridadpie', c, -4, 1.06, robe=(.40, .035, .025))
def child(at, s, yaw, arm, R=None):                                             # a naked child, plump
    R = rot((0, 1, 0), yaw) if R is None else R; X = lambda *a: np.asarray(at, float) + R @ (V(*a) * s); E = lambda c_, r_, Q=I3: T.add(SKIN, *egg(X(*c_), V(*r_) * s, R @ Q))
    E((0, .46, 0), (.13, .19, .115)); E((0, .30, 0), (.135, .12, .12)); E((0, .80, .02), (.125, .145, .13)); E((0, .775, .145), (.02, .025, .025))
    for q in both:
        T.add(SKIN, *sweep([X(q * .07, .27, 0), X(q * .09, .15, .05), X(q * .08, .0, .02), X(q * .085, -.02, .08)], .062 * s, 9, [1.15, 1., .7, .6])); h = arm[(q + 1) // 2]; T.add(SKIN, *sweep([X(q * .12, .58, 0), X(q * .20, .5 + h * .10, .06), X(q * .20, .48 + h * .30, .13)], .042 * s, 8, [1.1, 1., .7])); T.add(HAIR, *egg(X(q * .045, .815, .135), V(.014, .012, .01) * s, R, 6))
    rg = np.random.default_rng(int(s * 100 + yaw))
    for i in range(20): a, b = rg.uniform(0, 6.28), rg.uniform(.2, 1.4); T.add(HAIR, *egg(X(math.cos(a) * math.cos(b) * .125, .81 + math.sin(b) * .145, .01 + min(.05, math.sin(a) * math.cos(b) * .13)), V(1, 1, 1) * .038 * s, R, 6))
child(c + V(.24, .98, .30), .60, -50, (.9, .5)); child(c + V(-.52, .10, .30), .80, 30, (.2, 1.)); child(c + V(.58, .10, .26), .78, -34, (1., .3))
fe = V(-2.42, y0 + .02, .42); person('fe', fe, 12, 1.0, robe=(.50, .46, .38)); T.add(G, *sweep([fe + V(-.36, .75, .22), fe + V(-.34, 1.98, .20)], .022, 8)); T.add(G, *sweep([fe + V(-.56, 1.66, .20), fe + V(-.14, 1.66, .20)], .020, 8)); T.add(G, *turn([(.0, 0), (.06, .01), (.014, .05), (.014, .11), (.06, .16), (.062, .24), (0, .2)], fe + V(.12, 1.15, .30), 20))
es = V(2.42, y0 + .02, .42); person('maria', es, -12, 1.0, robe=(.035, .15, .065)); an = es + V(.44, .62, .22); T.add(G, *sweep([an + V(0, .62, 0), an], .022, 8)); T.add(G, *sweep([an + V(math.sin(b) * .26, .24 - math.cos(b) * .26, 0) for b in np.linspace(-1.35, 1.35, 24)], .024, 8)); T.add(G, *sweep([an + V(-.17, .50, 0), an + V(.17, .50, 0)], .018, 8))
for v, k in ((fe, 1), (es, -1)): wing(T, G, v + V(-.12, 1.22, -.16), .55, -1); wing(T, G, v + V(.12, 1.22, -.16), .55, 1)
# the crown of it all: the burning heart in its sun, under the cross
o = V(0, 10.12, .40)
for i in range(28):
    a = i * 2 * math.pi / 28; T.add(G, *sweep([o + V(math.cos(a), math.sin(a), -.1) * V(1, 1, 1) * k for k in (.16, (.52, .38)[i % 2])], .020, 6, [1., .15]))
for q in both: T.add(RED, *egg(o + V(q * .075, .04, .02), (.115, .145, .09), rot((0, 0, 1), -q * 26)))
T.add(RED, *egg(o + V(0, -.06, .02), (.10, .15, .085)));
for i in range(5): T.add(G, *leaf(o + V((i - 2) * .03, .14, .03), V((i - 2) * .22, 1, 0), V(0, 0, 1), .21 - .03 * abs(i - 2), .03, .2, 1))
T.add(G, *sweep([o + V(0, .28, 0), o + V(0, .70, 0)], .026, 8)); T.add(G, *sweep([o + V(-.14, .56, 0), o + V(.14, .56, 0)], .024, 8))
for q in both:
    for x, y, k in ((.62, 9.98, .22), (.0, 0, 0)): k and cherub(T, G, (q * x, y, .40), k, rot((0, 0, 1), -q * 14), SKIN, HAIR)
T.put()

# ---------------------------------------------------------------- three pictures of the same thing
camera((0, H / 2, 20), (0, H / 2, 0), ortho=H)
world((1, .97, .92), .16)
sun = [light('AREA', (-4.5, 13.0, 9.0), (0, 5, 0), 900, (1, .95, .87), 4), light('AREA', (5.5, 7.0, 9.0), (0, 5, 0), 260, (.86, .92, 1), 4)]
render(OUT + '/dia.png')
for l in sun: l.hide_render = True
world((0, 0, 0), 0)
F_ = (1, .62, .28)
for q in both:
    for i in range(3): light('POINT', (q * (.55 + i * .5), 1.75, 1.75), (0, 0, 0), (12, 30, 12)[i], F_, .05)
    light('POINT', (q * 3.7, 1.5, 3.4), (0, 0, 0), 70, F_, .06); light('POINT', (q * 2.7, 2.62, .80), (0, 0, 0), 7, F_, .04); light('POINT', (q * .95, y0 + .2, 1.1), (0, 0, 0), 15, F_, .05); light('POINT', (q * 2.6, y0 + .1, 1.3), (0, 0, 0), 14, F_, .05)
light('POINT', (0, 4.7, .45), (0, 0, 0), 15, F_, .10); light('POINT', (0, 9.6, 1.4), (0, 0, 0), 12, F_, .06)
render(OUT + '/luz.png')
m = D.materials.new('hondo')
if not m.node_tree: m.use_nodes = True
N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); g, s_, r_, e, o = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'Emission', 'OutputMaterial'))
r_.inputs[1].default_value, r_.inputs[2].default_value, r_.inputs[3].default_value, r_.inputs[4].default_value = 1.3, -1.3, 0, 1
L.new(g.outputs['Position'], s_.inputs[0]); L.new(s_.outputs[1], r_.inputs[0]); L.new(r_.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0])
S.view_layers[0].material_override = m; S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.cycles.samples, S.cycles.use_denoising = 16, False; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'BW'; S.render.image_settings.color_depth = '16'
render(OUT + '/hondo.png')
