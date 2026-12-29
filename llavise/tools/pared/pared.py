# The title and chapter plates of Llavisé as photographs: fired tiles on a lime-washed Sevillian wall, one light per chapter.
#   blender -b --factory-startup -P pared.py -- <maps> <out> <name,name|all> [w=1920] [h=1080] [samples=384]
# maps: folder written by export.mjs. Portrait (h > w) uses the narrow plaques. Writes <out>/<name>.png, and <name>.json: where the blank course above the
# name fell in the picture (four corners, in fractions of it) and how many half tiles it has; bandas.py puts those in js/placas.js. Everything is modelled here; nothing is downloaded.
import bpy, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix

A = sys.argv[sys.argv.index('--') + 1:]
MAPS, OUT, NAMES = A[0], A[1], A[2]
RW, RH, SPP = (int(A[i]) if len(A) > i else d for i, d in ((3, 1920), (4, 1080), (5, 384)))
TALL = RH > RW
TILE = 0.15                                # one letter tile, metres

# wall: colour of the lime, of the old coat under it, of the dado. key: (colour, watts, x, y, z, pattern, size of the pattern, softness). farol: watts (0 = unlit)
LIME, OCHRE, RED, STONE, BLUE = (.80, .76, .68), (.72, .45, .15), (.42, .085, .05), (.50, .43, .34), (.55, .64, .72)
MOODS = {
    'titulo': dict(wall=LIME, old=OCHRE, dado=RED, world=((.05, .07, .16), .55), farol=46, key=((.45, .58, 1), 500, 3.2, -5, 4.6, 'hojas', 1, .05), pot=1, llave=True),
    'ch01': dict(wall=LIME, old=OCHRE, dado=RED, world=((.05, .07, .17), .6), farol=52, key=((.42, .55, 1), 420, 3.4, -5, 4.4, 'reja', 1, .04), pot=1),
    'ch02': dict(wall=LIME, old=(.62, .60, .55), dado=OCHRE, world=((.42, .58, .9), .55), farol=0, key=((1, .80, .55), 4000, -4.6, -5, 3.9, 'hojas', 1, .03), pot=1),
    'ch03': dict(wall=OCHRE, old=LIME, dado=RED, world=((.20, .12, .16), .55), farol=30, key=((1, .74, .48), 2300, 4.4, -5, 4.2, 'toldo', 1, .06), pot=1),
    'ch03b': dict(wall=(.56, .60, .62), old=STONE, dado=(.05, .11, .20), world=((.03, .06, .15), .6), farol=46, key=((.40, .56, 1), 1250, 3.4, -5, 4.8, 'hojas', 1, .04), under=((.22, .55, .90), 11), pot=0),
    'ch04': dict(wall=(.52, .55, .60), old=STONE, dado=(.10, .12, .17), world=((.04, .07, .17), .5), farol=0, key=((.40, .56, 1), 1500, 3.6, -5, 4.8, 'reja', .8, .03), candle=(-.95, .62, 13), pot=0),
    'ch05': dict(wall=(.66, .52, .40), old=STONE, dado=(.10, .30, .32), world=((.05, .16, .17), .6), farol=0, key=((1, .86, .62), 4200, 1.4, -4.6, 5.4, 'estrellas', 1, .02), under=((.25, .85, .80), 15), pot=0),
    'ch05b': dict(wall=(.60, .43, .28), old=STONE, dado=(.13, .085, .055), world=((.035, .06, .16), .6), farol=0, key=((1, .62, .30), 1500, 3.4, -5, 4.3, 'puertas', 1, .02), candle=(-.9, .42, 16), pot=0),
    'ch06': dict(wall=STONE, old=LIME, dado=(.20, .15, .11), world=((.06, .05, .09), .5), farol=0, key=((1, .95, .88), 1500, 4.2, -5, 4.4, 'vidriera', 1, .035), candle=(-.8, .42, 22), name=95, pot=0),
    'ch07': dict(wall=LIME, old=(.24, .42, .34), dado=(.07, .22, .16), world=((.05, .10, .13), .6), farol=0, key=((1, .42, .12), 2600, 5.2, -3.6, 1.2, 'reja', 1.3, .09), under=((.15, .55, .42), 14), pot=1),
    'ch08': dict(wall=(.38, .30, .27), old=STONE, dado=(.16, .02, .02), world=((.10, .015, .015), .6), farol=0, key=((1, .30, .16), 3400, -4.4, -4.6, 4.4, 'reja', .62, .02), pot=0),
    'ch08b': dict(wall=(.66, .60, .50), old=OCHRE, dado=(.05, .10, .24), world=((.03, .04, .10), .5), farol=0, key=((.44, .56, 1), 1150, 3.5, -5, 4.7, 'reja', 1, .03), candle=(-.88, .46, 24), pot=0),
    'ch09': dict(wall=(.74, .52, .32), old=STONE, dado=(.52, .27, .12), world=((.30, .26, .42), .55), farol=0, key=((1, .60, .26), 5200, -5.6, -4.2, 2.5, 'hojas', 1.25, .03), pot=1),
    'ch10': dict(wall=LIME, old=(.45, .50, .36), dado=(.12, .26, .15), world=((.12, .17, .15), .6), farol=0, key=((1, .84, .52), 5200, 2.2, -4.2, 5.6, 'toldo2', 1, .02), pot=1),
    'ch10b': dict(wall=LIME, old=OCHRE, dado=(.44, .10, .055), world=((.05, .07, .17), .6), farol=40, key=((.46, .60, 1), 1500, 3.0, -5, 4.7, 'colada', 1, .012), candle=(-.92, .44, 18), pot=1),
    'ch10c': dict(wall=(.58, .29, .19), old=LIME, dado=(.045, .09, .26), world=((.05, .08, .20), .55), farol=44, key=((.50, .66, 1), 2300, 1.8, -5, 4.4, 'cercha', 1.15, .02), pot=0),
    'ch11': dict(wall=(.44, .47, .50), old=STONE, dado=(.05, .10, .15), world=((.03, .06, .13), .6), farol=0, key=((.46, .64, 1), 1500, -3.4, -5, 4.8, None, 1, .04), under=((.30, .72, 1), 60), pot=0),
    'ch12': dict(wall=(.40, .36, .33), old=STONE, dado=(.09, .07, .07), world=((.03, .035, .07), .55), farol=0, key=((1, .74, .40), 1900, 3.4, -4.6, 4.4, 'rendija', 1, .04), name=80, pot=0),
    'ch12b': dict(wall=LIME, old=OCHRE, dado=OCHRE, world=((.40, .62, 1), .75), farol=0, key=((1, .93, .80), 5400, -2.8, -4.4, 6.0, 'hojas', .8, .012), pot=1),
}

R = random.Random(7)
D = bpy.data


# ---------------------------------------------------------------- helpers
def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def material(name, **k):
    m = D.materials.get(name)
    if m:
        return m
    m = D.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for a, v in k.items():
        i = b.inputs[a.replace('_', ' ')]
        i.default_value = (*v, 1) if i.type == 'RGBA' else v
    return m


def bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def mesh(name, v, f, mat=None, smooth=True):
    me = D.meshes.new(name)
    me.from_pydata([tuple(p) for p in v], [], f)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    if mat:
        me.materials.append(mat)
    return link(D.objects.new(name, me))


def tube(pts, r, mat, closed=False, name='tube'):
    c = D.curves.new(name, 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', r, 4, True
    s = c.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_cyclic_u, s.use_smooth = closed, True
    c.materials.append(mat)
    return link(D.objects.new(name, c))


def lathe(prof, mat, at, n=64):
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in prof for a in (i * 2 * math.pi / n for i in range(n))]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    o = mesh('lathe', v, f, mat)
    o.location = at
    return o


def image(name, px, srgb=False, flt=False):
    h, w = px.shape[:2]
    im = D.images.new(name, w, h, alpha=False, float_buffer=flt)
    im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    im.pixels.foreach_set(np.ascontiguousarray(px[::-1], dtype=np.float32).ravel())
    im.update()
    im.pack()
    return im


# ---------------------------------------------------------------- the wall
def wall(M):
    m = D.materials.new('cal')
    if not m.node_tree:
        m.use_nodes = True
    N, L, b = m.node_tree.nodes, m.node_tree.links, bsdf(m)

    def node(t, **k):
        n = N.new(t)
        for a, v in k.items():
            if a in n.inputs:
                n.inputs[a].default_value = v
            else:
                setattr(n, a, v)
        return n
    geo = node('ShaderNodeNewGeometry')
    P = geo.outputs['Position']

    def noise(scale, detail=8, rough=.55, dist=0):
        n = node('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value, n.inputs['Distortion'].default_value = scale, detail, rough, dist
        L.new(P, n.inputs['Vector'])
        return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]

    def ramp(x, a, c):
        n = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = a, c
        L.new(x, n.inputs['Value'])
        return n.outputs['Result']

    def math_(op, x, y):
        n = node('ShaderNodeMath', operation=op)
        for i, q in enumerate((x, y)):
            if isinstance(q, (int, float)):
                n.inputs[i].default_value = q
            else:
                L.new(q, n.inputs[i])
        return n.outputs[0]

    def mix(f, x, y):
        n = node('ShaderNodeMix', data_type='RGBA')
        s = {q.identifier: q for q in n.inputs}
        L.new(f, s['Factor_Float'])
        for k, q in (('A_Color', x), ('B_Color', y)):
            if isinstance(q, tuple):
                s[k].default_value = (*q, 1)
            else:
                L.new(q, s[k])
        return next(o for o in n.outputs if o.identifier == 'Result_Color')
    z = node('ShaderNodeSeparateXYZ')
    L.new(P, z.inputs[0])
    z = z.outputs['Z']
    w, o, d = M['wall'], M['old'], M['dado']
    dim = lambda c, k: tuple(q * k for q in c)
    flake = ramp(noise(1.5, 10, .62, .25), .575, .592)
    flake2 = math_('MULTIPLY', flake, ramp(noise(2.3, 9, .6, .2), .55, .565))
    base = mix(ramp(noise(.9, 6), .35, .7), w, dim(w, .82))
    base = mix(math_('MULTIPLY', ramp(noise(5, 8), .5, .75), .4), base, dim(w, .62))
    base = mix(flake, base, o)
    base = mix(flake2, base, (.42, .33, .25))
    edge = math_('ADD', z, math_('MULTIPLY', math_('SUBTRACT', noise(9, 6), .5), .05))
    below = math_('SUBTRACT', 1, ramp(edge, .985, .997))
    worn = math_('MULTIPLY', below, math_('SUBTRACT', 1, math_('MULTIPLY', ramp(noise(3.2, 10, .65), .56, .60), .85)))
    base = mix(worn, base, mix(ramp(noise(4, 6), .35, .7), d, dim(d, .6)))
    L.new(base, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .93
    b.inputs['Specular IOR Level'].default_value = .25
    hgt = math_('ADD', math_('MULTIPLY', noise(2.2, 5), .030), math_('ADD', math_('MULTIPLY', noise(16, 8, .6), .0055), math_('MULTIPLY', noise(120, 4, .6), .0009)))
    hgt = math_('SUBTRACT', hgt, math_('ADD', math_('MULTIPLY', flake, .0035), math_('MULTIPLY', flake2, .006)))
    bm = node('ShaderNodeBump')
    bm.inputs['Strength'].default_value, bm.inputs['Distance'].default_value = 1, 1
    L.new(hgt, bm.inputs['Height'])
    L.new(bm.outputs[0], b.inputs['Normal'])
    return mesh('wall', [(-9, 0, -5), (9, 0, -5), (9, 0, 8), (-9, 0, 8)], [(0, 1, 2, 3)], m, False)


# ---------------------------------------------------------------- fired tiles, from the kiln's maps: real relief
def plaque(name, width, x, z, tilt=0.0):
    p = os.path.join(MAPS, name)
    j = json.load(open(p + '.json'))
    w, h = j['w'], j['h']
    rd = lambda k, t: np.fromfile(f'{p}.{k}.bin', dtype=t)
    H = rd('height', '<f4').reshape(h, w)
    C, O = (rd(k, np.uint8).reshape(h, w, 4).astype(np.float32) / 255 for k in ('color', 'orm'))
    coat = rd('coat', np.uint8).reshape(h, w).astype(np.float32) / 255
    k = width / w
    lift = .013
    X, Y = np.meshgrid((np.arange(w) + .5 - w / 2) * k, (h / 2 - np.arange(h) - .5) * k)
    V = np.stack([X, -(lift + H * k), Y], -1)
    V[0, :, 1] = V[-1, :, 1] = 0
    V[:, 0, 1] = V[:, -1, 1] = 0                # the rim runs back into the wall
    i = np.arange(h * w).reshape(h, w)
    F = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    me = D.meshes.new(name)
    me.vertices.add(h * w)
    me.vertices.foreach_set('co', V.astype(np.float32).ravel())
    me.loops.add(F.size)
    me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    uv = me.uv_layers.new(name='uv')
    U = np.stack([(np.arange(w) + .5)[None].repeat(h, 0) / w, 1 - (np.arange(h) + .5)[:, None].repeat(w, 1) / h], -1).reshape(-1, 2)
    uv.data.foreach_set('uv', U[F.ravel()].astype(np.float32).ravel())
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    m = D.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    N, L, b = m.node_tree.nodes, m.node_tree.links, bsdf(m)
    one = np.ones((h, w, 1), np.float32)

    def tex(n, px, srgb=False):
        t = N.new('ShaderNodeTexImage')
        t.image = image(name + n, np.concatenate([px[..., :3], one], -1), srgb)
        return t.outputs['Color']
    g = lambda a: a[..., None].repeat(3, -1)
    L.new(tex('c', C, True), b.inputs['Base Color'])
    L.new(tex('r', g(O[..., 1])), b.inputs['Roughness'])
    L.new(tex('k', g(coat)), b.inputs['Coat Weight'])
    b.inputs['Coat Roughness'].default_value = .07
    b.inputs['Coat IOR'].default_value = 1.55
    b.inputs['Specular IOR Level'].default_value = .4
    me.materials.append(m)
    o = link(D.objects.new(name, me))
    o.location, o.rotation_euler = (x, 0, z), (0, tilt, 0)
    return h * k


def plaque_height(name, width):
    j = json.load(open(os.path.join(MAPS, name + '.json')))
    return width * j['h'] / j['w'], j['units'][0] / 100 * TILE


# ---------------------------------------------------------------- things on the wall
def farol(x, z, watts):
    iron = material('hierro', Base_Color=(.018, .017, .018), Metallic=.7, Roughness=.48)
    y, a, b, h = -.34, .062, .098, .25          # half widths below and above, height
    c = Vector((x, y, z))
    lo, hi = [[c + Vector((sx * s, sy * s, q)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for s, q in ((a, -h / 2), (b, h / 2))]
    for i in range(4):
        tube([lo[i], hi[i]], .0055, iron)
        tube([lo[i], lo[(i + 1) % 4]], .006, iron)
        tube([hi[i], hi[(i + 1) % 4]], .0075, iron)
        tube([(lo[i] + hi[i]) / 2, (lo[(i + 1) % 4] + hi[(i + 1) % 4]) / 2], .0028, iron)
    top = [c + Vector((sx * .112, sy * .112, h / 2 + .006)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    cap = [c + Vector((sx * .034, sy * .034, h / 2 + .092)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh('cap', top + cap, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(4, 5, 6, 7)], iron, False)
    lathe([(.0, .0), (.03, .0), (.034, .03), (.02, .045), (.012, .06), (.017, .072), (.0, .088)], iron, c + Vector((0, 0, h / 2 + .09)), 24)
    lathe([(.0, -.05), (.012, -.04), (.02, -.02), (a * 1.2, 0)], iron, c + Vector((0, 0, -h / 2)), 24)
    zt = z + h / 2 + .20                        # the arm: a bar from the wall and a scroll under it
    tube([(x, .0, zt), (x, y, zt)], .009, iron)
    tube([(x, y, zt), (x, y, z + h / 2 + .16)], .006, iron)
    s = [(x, -.02 - .115 * (1 - math.cos(t)) - .010 * t, zt - .20 + .19 * math.sin(t * .5) + .0) for t in (i / 30 * math.pi for i in range(31))]
    tube(s, .0065, iron)
    q = [(x, -.052 - (.045 - .0052 * t) * math.cos(t), zt - .055 + (.045 - .0052 * t) * math.sin(t)) for t in (i / 60 * 2.4 * math.pi for i in range(61))]
    tube(q, .0048, iron)
    lathe([(.0, .0), (.045, .0), (.045, .008), (.0, .012)], iron, (x, 0, zt), 24).rotation_euler = (math.pi / 2, 0, 0)
    g = D.materials.get('vidrio') or D.materials.new('vidrio')
    if not g.node_tree:
        g.use_nodes = True
    N, L = g.node_tree.nodes, g.node_tree.links
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    t, gl, mx = N.new('ShaderNodeBsdfTransparent'), N.new('ShaderNodeBsdfGlossy'), N.new('ShaderNodeMixShader')
    t.inputs[0].default_value = (.95, .90, .78, 1)
    gl.inputs['Roughness'].default_value = .06
    mx.inputs[0].default_value = .025
    L.new(t.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs['Surface'])
    for i in range(4):
        mesh('pane', [lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], [(0, 1, 2, 3)], g, False)
    if watts:
        flame(c + Vector((0, 0, -.02)), watts, .019, .034, (1, .62, .28))


def flame(at, watts, r, hgt, col):
    e = D.materials.get('llama') or D.materials.new('llama')
    if not e.node_tree:
        e.use_nodes = True
    b = bsdf(e)
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Emission Color'].default_value = (*col, 1)
    b.inputs['Emission Strength'].default_value = 38
    f = lathe([(.0, -hgt * .45), (r * .7, -hgt * .3), (r, 0), (r * .72, hgt * .5), (r * .3, hgt), (.0, hgt * 1.35)], e, at, 24)
    f.visible_shadow = False
    li = D.lights.new('llama', 'POINT')
    li.energy, li.color, li.shadow_soft_size = watts, col, r
    o = link(D.objects.new('llama', li))
    o.location = at


def candle(x, z, watts):
    wax = material('cera', Base_Color=(.86, .74, .52), Roughness=.45, Subsurface_Weight=.5, Subsurface_Radius=(.03, .012, .006))
    iron = material('hierro', Base_Color=(.018, .017, .018), Metallic=.7, Roughness=.48)
    tube([(x - .22, 0, z), (x - .22, -.15, z), (x + .22, -.15, z), (x + .22, 0, z)], .007, iron)
    for i, (dx, h) in enumerate(((-.15, .17), (0, .24), (.15, .12))):
        p = (x + dx, -.15, z)
        lathe([(.0, .0), (.046, .004), (.05, .014), (.0, .012)], iron, p, 32)
        lathe([(.0, .012), (.021, .012), (.0205, h * .6), (.0215, h * .97), (.017, h), (.008, h - .006), (.0, h - .008)], wax, p, 32)
        for _ in range(4):
            a, q = R.random() * 6.3, R.random() * .5 + .3
            tube([(p[0] + .0208 * math.cos(a), p[1] + .0208 * math.sin(a), z + h * .985), (p[0] + .0222 * math.cos(a), p[1] + .0222 * math.sin(a), z + h * (1 - q))], .0034, wax)
        tube([(p[0], p[1], z + h - .008), (p[0] + .002, p[1], z + h + .012)], .0011, material('pabilo', Base_Color=(.01, .008, .006), Roughness=1))
        flame(Vector((p[0] + .002, p[1], z + h + .022)), watts / 3, .0068, .026, (1, .55, .20))


def leaf_mesh(k):
    n, v, f, col = 48, [(0, 0, 0)], [], [(.05, .16, .03)]
    for ring, rr in enumerate((.35, .62, .8, 1.0)):
        for i in range(n):
            t = (i + .5) / n * 2 * math.pi
            q = (1 + .085 * math.cos(9 * t) * rr ** 3) * (1 - .55 * math.exp(-((t - math.pi) / .30) ** 2) * rr)
            r = rr * q
            v.append((r * math.cos(t), r * math.sin(t), .22 * rr ** 2 + .06 * math.sin(9 * t + k) * rr ** 2 + .07 * math.sin(2 * t + k * 2) * rr))
            col.append([(.075, .21, .04), (.028, .085, .018), (.07, .20, .035), (.12, .29, .06)][ring])
    for i in range(n):
        f.append((0, 1 + i, 1 + (i + 1) % n))
        for q in range(3):
            a, b = 1 + q * n + i, 1 + q * n + (i + 1) % n
            f.append((a, a + n, b + n, b))
    me = D.meshes.new('hoja')
    me.from_pydata(v, [], f)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    at = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.array([(*c, 1) for c in col], np.float32).ravel())
    m = D.materials.get('hoja')
    if not m:
        m = material('hoja', Roughness=.5, Specular_IOR_Level=.35, Subsurface_Weight=.25, Subsurface_Radius=(.004, .008, .002))
        t = m.node_tree.nodes.new('ShaderNodeVertexColor')
        t.layer_name = 'col'
        m.node_tree.links.new(t.outputs[0], bsdf(m).inputs['Base Color'])
    me.materials.append(m)
    return me


def geranium(x, z, s=1.0):
    clay = material('barro', Base_Color=(.42, .15, .07), Roughness=.86)
    if len(clay.node_tree.nodes) < 4:
        N, L = clay.node_tree.nodes, clay.node_tree.links
        t, r, bm = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeMix'), N.new('ShaderNodeBump')
        t.inputs['Scale'].default_value = 26
        r.data_type = 'RGBA'
        q = {i.identifier: i for i in r.inputs}
        L.new(t.outputs[0], q['Factor_Float'])
        q['A_Color'].default_value, q['B_Color'].default_value = (.30, .095, .045, 1), (.60, .30, .18, 1)
        L.new(next(o for o in r.outputs if o.identifier == 'Result_Color'), bsdf(clay).inputs['Base Color'])
        bm.inputs['Distance'].default_value = .002
        L.new(t.outputs[0], bm.inputs['Height']); L.new(bm.outputs[0], bsdf(clay).inputs['Normal'])
    iron = material('hierro', Base_Color=(.018, .017, .018), Metallic=.7, Roughness=.48)
    y = -.155 * s
    lathe([(r * s, q * s) for r, q in ((.0, -.19), (.082, -.19), (.088, -.18), (.118, -.03), (.120, -.028), (.134, -.026), (.137, -.004), (.134, .004), (.118, .004), (.112, -.02), (.0, -.025))], clay, (x, y, z), 72)
    tube([(x + .127 * s * math.cos(t), y + .127 * s * math.sin(t), z - .034 * s) for t in (i / 48 * 2 * math.pi for i in range(48))], .0055 * s, iron, True)
    tube([(x, 0, z - .034 * s), (x, y + .127 * s, z - .034 * s)], .0055 * s, iron)
    L, stem = [leaf_mesh(k) for k in range(4)], material('tallo', Base_Color=(.10, .19, .05), Roughness=.6)
    c = Vector((x, y, z))
    for i in range(135):
        a, e = R.random() * 2 * math.pi, math.asin(R.uniform(-.35, 1))
        d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
        rr = R.uniform(.55, 1) ** .6
        p = c + Vector((d.x * .235, d.y * .19, d.z * .20 + .085)) * rr * s
        if p.y > -.012:
            p.y = -.012 - R.random() * .02
        o = link(D.objects.new('hoja', R.choice(L)))
        up = (d + Vector((R.gauss(0, .35), -.45 + R.gauss(0, .3), .55 + R.gauss(0, .3)))).normalized()
        o.matrix_world = Matrix.Translation(p) @ up.to_track_quat('Z', 'X').to_matrix().to_4x4() @ Matrix.Rotation(R.random() * 6.3, 4, 'Z') @ Matrix.Scale(s * R.uniform(.030, .056), 4)
        if i % 3 == 0:
            tube([c + Vector((d.x * .05, d.y * .05, -.01)) * s, c + (p - c) * .6 + Vector((0, 0, .01)), p], .0021 * s, stem)
    pet = D.meshes.new('petalo')
    n = 14
    pet.from_pydata([(0, 0, 0)] + [(.55 + .5 * math.cos(t), .36 * math.sin(t), .10 + .12 * math.cos(t)) for t in (i / n * 2 * math.pi for i in range(n))], [], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)])
    pet.polygons.foreach_set('use_smooth', [True] * n)
    pet.materials.append(material('petalo', Base_Color=(.62, .012, .022), Roughness=.55, Subsurface_Weight=.3, Subsurface_Radius=(.01, .002, .002), Sheen_Weight=.25))
    for i in range(9):
        a, e = R.random() * 2 * math.pi, R.uniform(.25, 1.35)
        d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e) - .35, math.sin(e))).normalized()
        h = c + Vector((d.x * .27, d.y * .22, d.z * .25 + .10)) * s
        h.y = min(h.y, -.045)
        tube([c, c + (h - c) * .55 + Vector((0, 0, .02 * s)), h], .0024 * s, stem)
        for _ in range(R.randint(15, 24)):
            q = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.4, 1))).normalized()
            B = Matrix.Translation(h + q * .026 * s) @ (q + Vector((R.gauss(0, .2), R.gauss(0, .2), 0))).to_track_quat('Z', 'X').to_matrix().to_4x4() @ Matrix.Scale(s * R.uniform(.013, .018), 4)
            for w in range(5):
                o = link(D.objects.new('petalo', pet))
                o.matrix_world = B @ Matrix.Rotation((w + R.uniform(-.1, .1)) * 2 * math.pi / 5, 4, 'Z')


def key(x, z, s=1.0):
    m = material('laton', Base_Color=(.60, .36, .11), Metallic=1, Roughness=.36)
    if len(m.node_tree.nodes) < 4:
        N, L = m.node_tree.nodes, m.node_tree.links
        t, r, bm = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeMapRange'), N.new('ShaderNodeBump')
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = 60, 10
        r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .22, .62
        L.new(t.outputs[0], r.inputs['Value']); L.new(r.outputs[0], bsdf(m).inputs['Roughness'])
        bm.inputs['Distance'].default_value = .0008
        L.new(t.outputs[0], bm.inputs['Height']); L.new(bm.outputs[0], bsdf(m).inputs['Normal'])
    iron = material('hierro', Base_Color=(.018, .017, .018), Metallic=.7, Roughness=.48)
    y = -.024
    ring = [(x + (.040 + .006 * math.cos(8 * t)) * s * math.cos(t), y, z - .052 * s + (.040 + .006 * math.cos(8 * t)) * s * math.sin(t)) for t in (i / 128 * 2 * math.pi for i in range(128))]
    tube(ring, .0072 * s, m, True)
    zz = z - .098 * s
    lathe([(.0, .0), (.012 * s, .0), (.014 * s, -.006 * s), (.009 * s, -.012 * s), (.013 * s, -.018 * s), (.009 * s, -.024 * s), (.0075 * s, -.03 * s), (.0075 * s, -.205 * s), (.009 * s, -.212 * s), (.0, -.218 * s)], m, (x, y, zz), 32)
    for a, b, c, d in ((0, .058, -.200, -.186), (0, .014, -.186, -.150), (.026, .058, -.186, -.172), (0, .058, -.164, -.150), (.044, .058, -.172, -.164)):
        o = mesh('bit', [(x + px * s, y + py * .0042 * s, zz + pz * s) for px in (a, b) for py in (-1, 1) for pz in (c, d)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False)
        bv = o.modifiers.new('b', 'BEVEL')
        bv.width, bv.segments = .0011 * s, 2
    tube([(x, 0, z - .006), (x, -.05, z - .001)], .0036, iron)
    lathe([(.0, .0), (.009, .001), (.008, .005), (.0, .007)], iron, (x, -.05, z - .001), 20).rotation_euler = (math.pi / 2, 0, 0)


# ---------------------------------------------------------------- light
def pattern(kind):
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n
    a = np.ones((n, n, 3), np.float32)
    r = np.random.default_rng(5)
    if kind == 'reja':
        bars = np.minimum(np.abs((x * 11) % 1 - .5) / 11, 1)
        a *= (bars > .0075)[..., None]
        for c in (.2, .5, .8):
            a *= (np.abs(y - c) > .008)[..., None]
        for cx in (np.arange(11) + .5) / 11:
            for cy in (.2, .5, .8):
                a *= (np.hypot(x - cx, y - cy) > .0165)[..., None]
    elif kind == 'hojas':
        for _ in range(620):
            cx, cy = r.random(2)
            if (cx - .5) ** 2 * 1.2 + (cy - .55) ** 2 * 2 < .035 + .02 * r.random():
                continue                        # clear in the middle, where the name is read
            t, s = r.random() * 6.3, r.uniform(.012, .026)
            u, v = (x - cx) * math.cos(t) + (y - cy) * math.sin(t), -(x - cx) * math.sin(t) + (y - cy) * math.cos(t)
            a *= (np.abs(v) > s * .42 * np.maximum(0, 1 - (u / s / 1.3) ** 2))[..., None]
    elif kind == 'estrellas':
        g = 13
        fx, fy = (x * g + .5 * (np.floor(y * g) % 2)) % 1 - .5, (y * g) % 1 - .5
        t = np.arctan2(fy, fx)
        q = lambda o: np.maximum(np.abs(fx * math.cos(o) + fy * math.sin(o)), np.abs(-fx * math.sin(o) + fy * math.cos(o)))
        a *= .06 + (np.minimum(q(0), q(math.pi / 4)) < .17)[..., None]
    elif kind == 'toldo':
        k = (np.floor(x * 9 + y * 1.5) % 2)[..., None]
        a = a * k * np.array([1, .86, .62]) + a * (1 - k) * np.array([1, .50, .28]) * .6
        a[(x * 9 + y * 1.5) % 1 < .05] = (1, .95, .85)
    elif kind == 'toldo2':
        s = (y * 5 + x * 1.6 + .02 * np.sin(x * 40)) % 1
        a *= (.05 + (s < .42))[..., None]
    elif kind == 'vidriera':
        cx, cy = r.random(520), r.random(520)
        C = np.array([(1, .16, .08), (.10, .28, 1), (1, .66, .12), (.12, .75, .32), (.8, .85, 1), (.55, .12, .75)])[r.integers(0, 6, 520)] * .62 + .16
        d = np.stack([np.hypot(x[::2, ::2] - p, y[::2, ::2] - q) for p, q in zip(cx, cy)])
        o = np.sort(d, 0)
        b = (C[d.argmin(0)] * ((o[1] - o[0]) > .0045)[..., None]).repeat(2, 0).repeat(2, 1)
        e = (np.abs(x - .5) < .30) & ((y < .62) | (np.hypot(x - .5, (y - .62)) < .30))
        a = b * e[..., None] * 1.5
    elif kind == 'puertas':                     # a fence made of doors, and one of them with its hatch open, where the name is read
        w = np.cumsum(np.r_[0, r.uniform(.07, .125, 14)]); w = w / w[-1]
        g = np.min(np.abs(x[..., None] + .006 * np.sin(y * 7)[..., None] - w), -1)
        b = np.min(np.abs(x[..., None] - (w[:-1] + np.diff(w) * r.uniform(.35, .65, 14))), -1)
        a *= (.055 + (g < .0042) + .5 * (b < .0016) + ((np.abs(x - .5) < .285) & (np.abs(y - .5) < .10)))[..., None].clip(0, 1)
    elif kind == 'colada':                      # washing on a line over the plaque: sheets, a shirt by its hem, drawers by the waist
        line = .598 - .010 * (1 - (2 * ((x - .22) / .56) - 1) ** 2)
        a *= (np.abs(y - line) > .0007)[..., None]
        for c, w, h, what in ((.285, .052, .040, 0), (.345, .034, .046, 2), (.392, .066, .034, 0), (.470, .040, .042, 1), (.527, .030, .026, 0), (.566, .062, .044, 0), (.640, .036, .048, 2), (.688, .056, .036, 0)):
            u, v = (x - c) / w, (line - y) / h   # across the piece, and down from the line
            u = u + .05 * np.sin(v * 5 + c * 90)
            hem = 1 + .05 * np.sin(u * 8 + c * 50)
            inside = (u > 0) & (u < 1) & (v > 0) & (v < hem)
            if what == 1:
                inside = ((u > .2) & (u < .8) & (v > 0) & (v < .72)) | ((np.abs(u - .5) > .2) & (np.abs(u - .5) < .62) & (v > .46 + .5 * np.abs(u - .5)) & (v < .74 + .62 * np.abs(u - .5)))
            elif what == 2:
                inside &= (v < .34) | (np.abs(u - .5) > .05 + .05 * v)
            a *= np.where(inside, .10 + .06 * np.sin(u * 11) ** 2, 1)[..., None]
    elif kind == 'cercha':                      # the glass end of a railway station: a fan of iron bars, and the mullions under it
        u, v = x - .5, y - .40
        R, t = np.hypot(u, v), np.arctan2(v, u)
        up = v > 0
        k = np.where(up, np.minimum(np.abs(((t / math.pi * 14) % 1) - .5) / 14 * math.pi * np.maximum(R, .06), np.min(np.abs(R[..., None] - np.array([.12, .24, .36, .455])), -1)), np.minimum(np.abs(((x * 15.4) % 1) - .5) / 15.4, np.min(np.abs(y[..., None] - np.array([.40, .22, .06])), -1)))
        a *= (.03 + (k > .0052) * np.where(up, R < .46, np.abs(u) < .46))[..., None].clip(0, 1)
    elif kind == 'rendija':
        a *= (np.abs(x - .5 - .012 * np.sin(y * 9)) < .10 + .10 * (1 - y))[..., None] + .02
    return np.concatenate([a, np.ones((n, n, 1), np.float32)], -1).astype(np.float32)


def aim(o, at):
    o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()


def projector(col, watts, x, y, z, kind, size, soft, at, reach):
    """A lamp with a slide in it: the slide is thrown on the wall round the plaque."""
    li = D.lights.new('key', 'SPOT')
    o = link(D.objects.new('key', li))
    o.location = (x, y, z)
    dist = (Vector(at) - o.location).length
    half = reach * size * .75 / dist
    li.energy, li.color, li.shadow_soft_size, li.spot_size, li.spot_blend = watts, col, soft, min(3, 2 * math.atan(half * 1.35)), .25
    aim(o, at)
    if not kind:
        return
    li.use_nodes = True
    N, L = li.node_tree.nodes, li.node_tree.links
    e = next(n for n in N if n.type == 'EMISSION')
    tc, sp, im = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeTexImage')
    im.image, im.extension = image('slide', pattern(kind)), 'EXTEND'
    L.new(tc.outputs['Normal'], sp.inputs[0])
    co = N.new('ShaderNodeCombineXYZ')
    for k, s in (('X', 1), ('Y', 1)):
        d, m = N.new('ShaderNodeMath'), N.new('ShaderNodeMath')
        d.operation, m.operation = 'DIVIDE', 'MULTIPLY_ADD'
        L.new(sp.outputs[k], d.inputs[0]); L.new(sp.outputs['Z'], d.inputs[1])
        L.new(d.outputs[0], m.inputs[0])
        m.inputs[1].default_value, m.inputs[2].default_value = s / (2 * half), .5
        L.new(m.outputs[0], co.inputs[k])
    L.new(co.outputs[0], im.inputs['Vector'])
    L.new(im.outputs['Color'], e.inputs['Color'])


def water(col, watts, at, reach):
    """Light thrown up from moving water."""
    n = 512
    y, x = np.mgrid[0:n, 0:n] / n * 2 * math.pi
    r, s = np.random.default_rng(9), np.zeros((n, n))
    for _ in range(26):
        k = r.integers(2, 9, 2) * r.choice([-1, 1], 2)
        s += np.sin(k[0] * x + k[1] * y + r.random() * 6.3) / np.hypot(*k) * 1.6
    c = np.clip(1 - np.abs(s) * 1.6, 0, 1) ** 3 * 2.2 + .12
    im = np.concatenate([c[..., None].repeat(3, -1), np.ones((n, n, 1))], -1).astype(np.float32)
    global pattern
    old, pattern = pattern, lambda k: im
    projector(col, watts * 42, at[0] + .7, -3.2, -1.6, 'agua', .85, .02, at, reach)
    pattern = old


# ---------------------------------------------------------------- one picture
def shoot(name):
    global R
    R = random.Random(name)
    for blocks in (D.objects, D.meshes, D.curves, D.lights, D.materials, D.images, D.cameras):
        for b in list(blocks):
            blocks.remove(b)
    M = MOODS[name]
    S = bpy.context.scene
    W = S.world or D.worlds.new('w')
    S.world = W
    if not W.node_tree:
        W.use_nodes = True
    bg = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value, bg.inputs[1].default_value = (*M['world'][0], 1), M['world'][1]
    wall(M)
    zc = 1.62
    src = name if name == 'titulo' else name + ('_v' if TALL else '')
    pw = json.load(open(os.path.join(MAPS, src + '.json')))['units'][0] / 100 * TILE
    ph = plaque_height(src, pw)[0]
    if name == 'titulo':
        plaque(src, pw, 0, zc, .004)
        group_w, group_h = pw, ph
        left = -pw / 2
    elif TALL:
        ts, gap = .34, .05
        group_w, group_h = pw, ph + ts + gap
        plaque(name + '_t', ts, 0, zc + group_h / 2 - ts / 2, -.006)
        plaque(src, pw, 0, zc - group_h / 2 + ph / 2, .004)
        left = -pw / 2
    else:
        ts, gap = max(.30, ph), .05
        group_w, group_h = pw + ts + gap, max(ts, ph)
        left = -group_w / 2
        plaque(name + '_t', ts, left + ts / 2, zc, -.006)
        plaque(src, pw, left + ts + gap + pw / 2, zc, .004)
    frame = max(group_w / (.86 if TALL else .60), 1.25 if TALL else 2.35)       # width of wall in the picture
    fh = frame * RH / RW
    look = Vector((0, 0, zc - fh * (.03 if TALL else .055)))
    side = -1 if name in ('ch02', 'ch09', 'ch12b') else 1
    if 'farol' in M and (M['farol'] or M['pot']):
        fx = -side * min(frame * (.35 if TALL else .40), group_w / 2 + .13)
        farol(fx, look.z + fh / 2 - (.30 if TALL else .235), M['farol'])
    if M['pot']:
        geranium(side * frame * (.37 if TALL else .415), look.z - fh / 2 + (.16 if TALL else .14), 1.0)
        if TALL and M['farol']:                 # the lantern is too far up to reach the pot
            g = D.lights.new('pot', 'SPOT')
            g.energy, g.color, g.shadow_soft_size, g.spot_size, g.spot_blend = 26, (1, .74, .46), .12, .62, 1
            o = link(D.objects.new('pot', g))
            o.location = (-side * .5, -1.5, look.z + .1)
            aim(o, (side * frame * .37, -.12, look.z - fh / 2 + .25))
        if not TALL:
            geranium(side * frame * .235, look.z - fh / 2 - .055, .92)
    if M.get('llave'):
        key(left + pw * .5 if TALL else pw * .30, zc - ph / 2 - .06, 1.25)
    if M.get('candle'):
        cx, cz, w = M['candle']
        candle((-frame * .30 if TALL else -frame * .36), look.z - fh / 2 + .07, w)
    k = M['key']
    if k:
        projector(*k, (0, 0, zc), max(frame, fh))
    if M.get('under'):
        water(*M['under'], (0, 0, zc - .1), max(frame, fh))
    na = D.lights.new('name', 'SPOT')           # a little of its own light on the name: it has to be read first
    na.energy, na.color, na.shadow_soft_size, na.spot_blend = M.get('name', 60), (1, .90, .76), .25, 1
    o = link(D.objects.new('name', na))
    o.location = (-side * .9, -2.6, zc + 1.0)
    aim(o, (0, 0, zc))
    na.spot_size = 2 * math.atan(group_w * .62 / 2.9)
    fill = D.lights.new('fill', 'AREA')
    fill.energy, fill.size, fill.color = 5, 4, (.80, .85, 1)
    o = link(D.objects.new('fill', fill))
    o.location = (1.5, -4.5, 2.6)
    aim(o, look)
    cam = D.cameras.new('cam')
    c = link(D.objects.new('cam', cam))
    dist = 3.4
    c.location = (-side * .34, -dist, look.z - .16)
    aim(c, look)
    cam.sensor_fit = 'HORIZONTAL'
    cam.angle = 2 * math.atan(frame / 2 / (look - c.location).length)
    cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, (look - c.location).length - .02, 1.8
    S.camera = c
    S.render.engine = 'CYCLES'
    S.cycles.device = 'GPU'
    S.cycles.samples, S.cycles.use_adaptive_sampling, S.cycles.adaptive_threshold = SPP, True, .012
    S.cycles.use_denoising, S.cycles.denoiser, S.cycles.sample_clamp_indirect = True, 'OPENIMAGEDENOISE', 6
    S.cycles.max_bounces, S.cycles.transparent_max_bounces, S.cycles.caustics_reflective, S.cycles.caustics_refractive = 6, 12, False, False
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = RW, RH, 100
    S.view_settings.view_transform, S.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    S.view_settings.exposure = M.get('ev', 0)
    S.render.image_settings.file_format = 'PNG'
    S.render.filepath = os.path.abspath(os.path.join(OUT, name + '.png'))
    bpy.ops.render.render(write_still=True)
    o, u = D.objects[src], json.load(open(os.path.join(MAPS, src + '.json')))['units']
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    k, B = pw / u[0], 34                        # the border of rotuloSVG is 34 wide and the course 50 high, in the units of its drawing
    q = [world_to_camera_view(S, c, o.matrix_world @ Vector(((x - u[0] / 2) * k, -.013, (u[1] / 2 - y) * k))) for x, y in ((B, B), (u[0] - B, B), (u[0] - B, B + 50), (B, B + 50))]
    json.dump(dict(cells=round((u[0] - 2 * B) / 50), quad=[[round(p.x, 5), round(1 - p.y, 5)] for p in q]), open(os.path.join(OUT, name + '.json'), 'w'))


p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'OPTIX'
p.get_devices()
for d in p.devices:
    d.use = d.type == 'OPTIX'
os.makedirs(OUT, exist_ok=True)
import time
for n in (list(MOODS) if NAMES == 'all' else NAMES.split(',')):
    t = time.time()
    shoot(n)
    print('PLATE', n, round(time.time() - t, 1), 's', flush=True)
