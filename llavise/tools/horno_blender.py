# The interface of Llavisé as photographs: tiles, slabs, buttons, brass, walnut, paper, the notebook, the key rack and the walls of the menus.
#   blender -b --factory-startup -P horno_blender.py -- <maps> <out> <name,name|all> [quality=1]
# maps: folder written by horno_export.mjs, plus titulo.* from pared/export.mjs. Writes <out>/<name>.png; horno_pack.py turns them into assets/ui/*.webp.
# Small pieces are seen square on, with their own shadow on a clear ground. One css pixel is one hundredth of a unit. The light is always the same: a warm
# lamp at the upper left and a dim cool night opposite. Walls reuse the scene of pared/pared.py. Everything is modelled here; nothing is downloaded.
import bpy, json, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix

A = sys.argv[sys.argv.index('--') + 1:]
MAPS, OUT, NAMES = A[:3]
Q = float(A[3]) if len(A) > 3 else 1
VIEW = ('AgX', 'AgX - Medium High Contrast')
if os.environ.get('VIEW'):
    VIEW = tuple(os.environ['VIEW'].split('|'))
D, R, pi = bpy.data, random.Random(3), math.pi
HERE = os.path.dirname(os.path.abspath(__file__))
PARED = next(p for p in (os.path.join(HERE, 'pared', 'pared.py'), os.path.join(HERE, 'pared.py')) if os.path.exists(p))
P = {'__name__': 'pared'}                      # its helpers and its wall, without its pictures
argv, sys.argv = sys.argv, ['--', MAPS, OUT, '']
exec(compile(open(PARED, encoding='utf8').read().split('# ---------------------------------------------------------------- one picture')[0], PARED, 'exec'), P)
sys.argv = argv
link, bsdf, image = P['link'], P['bsdf'], P['image']


# ---------------------------------------------------------------- the stage
def reset():
    for blocks in (D.objects, D.meshes, D.curves, D.lights, D.materials, D.images, D.cameras):
        for b in list(blocks):
            blocks.remove(b)


def sky():
    """What the metal and the glaze see: a warm window at the upper left, a cool one low at the right, a dark room behind."""
    h, w = 256, 512
    r, c = np.mgrid[0:h, 0:w]
    el, az = pi / 2 - (r + .5) / h * pi, (.5 - (c + .5) / w) * 2 * pi
    d = np.stack([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)], -1)
    col = np.zeros((h, w, 3))
    t = np.clip(d[..., 2] * .5 + .5, 0, 1)[..., None]
    col += np.array([.085, .060, .042]) * (1 - t) + np.array([.17, .185, .26]) * t
    for at, size, sharp, rgb in (((-.62, -.62, .52), .34, 26, (5.4, 4.1, 2.6)), ((-.34, -.90, .30), .36, 13, (2.5, 1.95, 1.25)), ((.86, -.45, .05), .22, 22, (.55, .75, 1.25)), ((-.9, -.2, -.25), .2, 16, (1.0, .6, .3))):
        a = Vector(at).normalized()
        g = 1 / (1 + np.exp(-sharp * ((d @ np.array(a)) - math.cos(size))))
        col += g[..., None] * np.array(rgb)
    return image('cielo', np.concatenate([col, np.ones((h, w, 1))], -1).astype(np.float32), False, True)


def stage(w, h, k=2, shadow=True, sun=3.1, spp=256, glow=1.0, ev=0.0, area=None):
    global SW, SH
    reset()
    SW, SH = w, h
    S = bpy.context.scene
    W = S.world or D.worlds.new('w')
    S.world = W
    if not W.node_tree:
        W.use_nodes = True
    N, L = W.node_tree.nodes, W.node_tree.links
    N.clear()
    e, b, o = N.new('ShaderNodeTexEnvironment'), N.new('ShaderNodeBackground'), N.new('ShaderNodeOutputWorld')
    e.image = sky()
    b.inputs[1].default_value = glow
    L.new(e.outputs[0], b.inputs[0]); L.new(b.outputs[0], o.inputs[0])
    if area:                                     # a lamp close by: the light falls off across a large piece
        li = D.lights.new('lamp', 'AREA')
        li.energy, li.size = area[0], area[1]
        lo = link(D.objects.new('lamp', li))
        lo.location = area[2]
        P['aim'](lo, area[3] if len(area) > 3 else (0, 0, 0))
    else:
        li = D.lights.new('sun', 'SUN')
        li.energy, li.angle = sun, .16
        lo = link(D.objects.new('sun', li))
        lo.location = (-6, -8.2, 6.6)
        P['aim'](lo, (0, 0, 0))
    li.color = (1, .87, .70)
    if shadow:
        g = P['mesh']('suelo', [(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60)], [(0, 1, 2, 3)], None, False)
        g.is_shadow_catcher = True
    cam = D.cameras.new('cam')
    cam.type, cam.ortho_scale = 'ORTHO', max(w, h) / 100
    c = link(D.objects.new('cam', cam))
    c.location, c.rotation_euler = (0, -30, 0), (pi / 2, 0, 0)
    S.camera = c
    S.render.film_transparent = shadow
    setup(S, round(w * k), round(h * k), spp, ev)


def setup(S, w, h, spp, ev=0.0):
    S.render.engine = 'CYCLES'
    S.cycles.device = 'GPU'
    S.cycles.samples, S.cycles.use_adaptive_sampling, S.cycles.adaptive_threshold = max(16, int(spp * Q)), True, .01
    S.cycles.use_denoising, S.cycles.denoiser, S.cycles.sample_clamp_indirect = True, 'OPENIMAGEDENOISE', 6
    S.cycles.max_bounces, S.cycles.transparent_max_bounces, S.cycles.caustics_reflective, S.cycles.caustics_refractive = 6, 12, False, False
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100
    S.view_settings.view_transform, S.view_settings.look, S.view_settings.exposure = VIEW[0], VIEW[1], ev
    S.render.image_settings.file_format, S.render.image_settings.color_mode = 'PNG', 'RGBA' if S.render.film_transparent else 'RGB'


def shoot(name):
    S = bpy.context.scene
    S.render.filepath = os.path.abspath(os.path.join(OUT, name + '.png'))
    bpy.ops.render.render(write_still=True)


def at(x, y, z=0):
    """A place on the piece, in css pixels from its upper left corner; z towards the viewer."""
    return Vector(((x - SW / 2) / 100, -z / 100, (SH / 2 - y) / 100))


# ---------------------------------------------------------------- materials
class Nodes:
    def __init__(self, m):
        self.N, self.L, self.b = m.node_tree.nodes, m.node_tree.links, bsdf(m)
        self.P = self.N.new('ShaderNodeNewGeometry').outputs['Position']

    def node(self, t, **k):
        n = self.N.new(t)
        for a, v in k.items():
            setattr(n, a, v)
        return n

    def map(self, sx=1, sy=1, sz=1, off=None, p=None):
        n = self.node('ShaderNodeMapping')
        n.inputs['Scale'].default_value = (sx, sy, sz)
        self.L.new(p or self.P, n.inputs['Vector'])
        if off is not None:
            if hasattr(off, 'node'):
                self.L.new(off, n.inputs['Location'])
            else:
                n.inputs['Location'].default_value = off
        return n.outputs[0]

    def noise(self, scale, detail=6, rough=.55, dist=0, p=None):
        n = self.node('ShaderNodeTexNoise')
        for a, v in (('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', dist)):
            n.inputs[a].default_value = v
        self.L.new(p or self.P, n.inputs['Vector'])
        return n.outputs[0]

    def ramp(self, x, a, b, lo=0, hi=1):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for i, v in (('From Min', a), ('From Max', b), ('To Min', lo), ('To Max', hi)):
            n.inputs[i].default_value = v
        self.L.new(x, n.inputs['Value'])
        return n.outputs['Result']

    def math(self, op, x, y=0):
        n = self.node('ShaderNodeMath', operation=op)
        for i, q in enumerate((x, y)):
            if isinstance(q, (int, float)):
                n.inputs[i].default_value = q
            else:
                self.L.new(q, n.inputs[i])
        return n.outputs[0]

    def mix(self, f, x, y):
        n = self.node('ShaderNodeMix', data_type='RGBA')
        s = {q.identifier: q for q in n.inputs}
        if isinstance(f, (int, float)):
            s['Factor_Float'].default_value = f
        else:
            self.L.new(f, s['Factor_Float'])
        for k, q in (('A_Color', x), ('B_Color', y)):
            if isinstance(q, tuple):
                s[k].default_value = (*q, 1)
            else:
                self.L.new(q, s[k])
        return next(o for o in n.outputs if o.identifier == 'Result_Color')

    def hollow(self, dist=.1, a=.45, b=.95):
        n = self.node('ShaderNodeAmbientOcclusion', samples=8)
        n.inputs['Distance'].default_value = dist
        return self.ramp(n.outputs['AO'], a, b)

    def set(self, k, v):
        if hasattr(v, 'node'):
            self.L.new(v, self.b.inputs[k])
        else:
            self.b.inputs[k].default_value = (*v, 1) if isinstance(v, tuple) else v

    def bump(self, hgt, dist=.01, strength=1):
        n = self.node('ShaderNodeBump')
        n.inputs['Distance'].default_value, n.inputs['Strength'].default_value = dist, strength
        self.L.new(hgt, n.inputs['Height'])
        self.L.new(n.outputs[0], self.b.inputs['Normal'])


def mat(name, paint):
    m = D.materials.get(name)
    if not m:
        m = D.materials.new(name)
        if not m.node_tree:
            m.use_nodes = True
        paint(Nodes(m))
    return m


def brass(tone=.5, polish=0.0, lumps=1.0):
    """Old brass, brown in the hollows. polish: how much hands have rubbed it."""
    def f(n):
        big, fine = n.noise(1.6, 6, .6), n.noise(11, 8, .65)
        base = n.mix(n.ramp(big, .3, .7), (.40 + .2 * tone, .225 + .14 * tone, .055 + .05 * tone), (.62 + .14 * tone, .39 + .12 * tone, .125 + .06 * tone))
        base = n.mix(n.math('MULTIPLY', n.ramp(fine, .52, .72), .5 * (1 - polish)), base, (.24, .13, .045))
        base = n.mix(n.hollow(.09), (.055, .030, .012), base)
        n.set('Base Color', base)
        n.set('Metallic', 1.0)
        n.set('Roughness', n.math('ADD', .20 - .1 * polish, n.math('MULTIPLY', fine, .24)))
        n.bump(n.math('ADD', n.math('MULTIPLY', n.noise(1.9, 3, .5), lumps), n.math('MULTIPLY', n.noise(26, 4, .6), .018)), .07)
    return mat(f'laton{tone}{polish}{lumps}', f)


def iron():
    def f(n):
        v = n.node('ShaderNodeTexVoronoi', feature='SMOOTH_F1')
        v.inputs['Scale'].default_value = 5.5
        n.L.new(n.P, v.inputs['Vector'])
        big = n.noise(2.4, 6)
        base = n.mix(n.ramp(n.noise(9, 8, .65), .5, .75), (.040, .037, .036), (.085, .050, .030))
        n.set('Base Color', base)
        n.set('Metallic', .85)
        n.set('Roughness', n.math('ADD', .36, n.math('MULTIPLY', n.noise(20, 5), .3)))
        n.bump(n.math('ADD', v.outputs['Distance'], n.math('MULTIPLY', big, .7)), .045)
    return mat('hierro_forjado', f)


def walnut(kind='board'):
    def f(n):
        off = n.node('ShaderNodeCombineXYZ')
        rnd = n.node('ShaderNodeObjectInfo').outputs['Random']
        for k, s in (('X', 91.0), ('Y', 37.0), ('Z', 53.0)):
            n.L.new(n.math('MULTIPLY', rnd, s), off.inputs[k])
        p = n.map(.11, 1, 1, off.outputs[0])
        q = n.map(.045, 1, 1, off.outputs[0])
        fig = n.noise(.62, 4, .5, .5, p)                                   # the figure: contour lines of a slow field
        ring = n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('MULTIPLY', fig, 11)), .5))
        fine, pore = n.noise(26, 6, .65, 0, q), n.noise(75, 3, .6, 0, q)
        base = n.mix(n.ramp(ring, .02, .5), (.020, .0088, .0042), (.066, .030, .0135))
        base = n.mix(n.math('MULTIPLY', n.ramp(fine, .35, .7), .5), base, (.100, .048, .022))
        base = n.mix(n.math('MULTIPLY', n.ramp(pore, .60, .72), .75), base, (.007, .0035, .002))
        base = n.mix(n.math('MULTIPLY', n.ramp(rnd, 0, 1), .35), base, (.022, .0095, .0045))
        base = n.mix(n.hollow(.14, .3, .9), (.008, .005, .003), base)
        n.set('Base Color', base)
        n.set('Roughness', n.math('ADD', .36, n.math('MULTIPLY', pore, .22)))
        n.set('Coat Weight', .22)
        n.set('Coat Roughness', .28)
        n.bump(n.math('SUBTRACT', n.math('MULTIPLY', n.noise(1.1, 4, .5, 0, p), 1.2), n.math('ADD', n.math('MULTIPLY', n.ramp(pore, .58, .75), .16), n.math('MULTIPLY', ring, .05))), .05)
    return mat('nogal', f)


def paper(tone=(.80, .68, .455), dark=(.50, .32, .14), rim=.55):
    def f(n):
        big, mid = n.noise(.35, 5, .55), n.noise(1.7, 7, .6)
        base = n.mix(n.ramp(big, .3, .75), tone, tuple(c * .88 for c in tone))
        base = n.mix(n.math('MULTIPLY', n.ramp(mid, .55, .8), .30), base, dark)
        base = n.mix(n.math('MULTIPLY', n.ramp(n.noise(9, 3, .5), .70, .78), .35), base, dark)
        base = n.mix(n.math('MULTIPLY', n.noise(38, 4, .7), .14), base, tuple(c * .6 for c in tone))
        if rim:                                  # the edges have been handled
            g = n.node('ShaderNodeSeparateXYZ')
            n.L.new(n.node('ShaderNodeTexCoord').outputs['Generated'], g.inputs[0])
            e = lambda q: n.math('MULTIPLY', n.math('SUBTRACT', 1, q), q)
            ex, ez = n.math('MULTIPLY', e(g.outputs['X']), 4), n.math('MULTIPLY', e(g.outputs['Z']), 4)
            d = n.math('ADD', n.math('MINIMUM', ex, ez), n.math('MULTIPLY', n.math('SUBTRACT', n.noise(1.1, 7, .62), .5), .55))
            base = n.mix(n.math('MULTIPLY', n.ramp(d, -.05, .42, 1, 0), rim), base, tuple(c * q for c, q in zip(tone, (.72, .60, .44))))
        n.set('Base Color', base)
        n.set('Roughness', .92)
        n.set('Specular IOR Level', .2)
        n.bump(n.math('ADD', n.math('MULTIPLY', n.noise(1.2, 4), .5), n.math('MULTIPLY', n.noise(34, 5, .7), .075)), .06)
    return mat(f'papel{tone}{rim}', f)


def leather():
    def f(n):
        v = n.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
        v.inputs['Scale'].default_value = 34
        n.L.new(n.map(1, 1, 1), v.inputs['Vector'])
        crease = n.ramp(v.outputs[0], -.03, .10)
        base = n.mix(n.ramp(n.noise(1.3, 6), .3, .75), (.060, .018, .009), (.125, .040, .018))
        n.set('Base Color', n.mix(crease, (.030, .010, .005), base))
        n.set('Roughness', n.math('ADD', .40, n.math('MULTIPLY', n.noise(5, 5), .25)))
        n.bump(n.math('ADD', n.math('MULTIPLY', crease, .18), n.math('MULTIPLY', n.noise(3, 5), .3)), .05)
    return mat('cuero', f)


def plain(name, col, rough=.6, metal=0.0, coat=0.0, sss=0.0):
    def f(n):
        n.set('Base Color', col); n.set('Roughness', rough); n.set('Metallic', metal); n.set('Coat Weight', coat); n.set('Coat Roughness', .08)
        if sss:
            n.set('Subsurface Weight', sss)
            n.b.inputs['Subsurface Radius'].default_value = (.04, .01, .005)
    return mat(name, f)


def glaze(name, col):
    def f(n):
        big, fine = n.noise(2.2, 5), n.noise(12, 5)
        n.set('Base Color', n.mix(n.ramp(big, .3, .75), col, tuple(min(1, c * 1.45 + .01) for c in col)))
        n.set('Roughness', .32); n.set('Coat Weight', 1.0); n.set('Coat Roughness', .06); n.set('Coat IOR', 1.55)
        n.bump(n.math('ADD', big, n.math('MULTIPLY', fine, .12)), .03)
    return mat(name, f)


# ---------------------------------------------------------------- shapes, in css pixels
def rrect(x0, y0, x1, y1, r=0, n=8, notch=False):
    if r <= 0:
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    o = []
    for cx, cy, a in ((x1, y0, 0), (x1, y1, 1), (x0, y1, 2), (x0, y0, 3)):
        sx, sy = (1 if cx == x1 else -1), (1 if cy == y1 else -1)
        for i in range(n + 1):
            t = -pi / 2 + a * pi / 2 + i / n * pi / 2
            if notch:                            # quarter circles bitten out of the corners, as on engraved name plates
                t = pi + a * pi / 2 - i / n * pi / 2 + (0 if a % 2 == 0 else 0)
                o.append((cx + r * math.cos(t), cy + r * math.sin(t)))
            else:
                o.append((cx - sx * r + r * math.cos(t), cy - sy * r + r * math.sin(t)))
    return o


def star(cx, cy, r, k=.765, n=8, turn=0):
    return [(cx + (r * k if i % 2 else r) * math.sin(pi / n * i + turn), cy - (r * k if i % 2 else r) * math.cos(pi / n * i + turn)) for i in range(2 * n)]


def ring(cx, cy, r, n=64, sq=1.0):
    return [(cx + r * math.cos(2 * pi * i / n), cy + r * sq * math.sin(2 * pi * i / n)) for i in range(n)]


def shape(outlines, z, t, m, bev=1.0, res=3):
    """A flat piece t thick standing at z, its outlines in css pixels (holes included), with rounded edges."""
    c = D.curves.new('shape', 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = '2D', 'BOTH', max(.0001, t / 200 - bev / 100), bev / 100, res, -bev / 100
    for o in outlines:
        s = c.splines.new('POLY')
        s.points.add(len(o) - 1)
        for p, (x, y) in zip(s.points, o):
            p.co = ((x - SW / 2) / 100, (SH / 2 - y) / 100, 0, 1)
        s.use_cyclic_u, s.use_smooth = True, False
    c.materials.append(m)
    ob = link(D.objects.new('shape', c))
    ob.rotation_euler, ob.location = (pi / 2, 0, 0), (0, -(z + t / 2) / 100, 0)
    return ob


def turned(prof, x, y, z, m, n=64):
    """A piece from the lathe, its axis towards the viewer. prof: (radius, height)."""
    o = P['lathe']([(r / 100, h / 100) for r, h in prof], m, (0, 0, 0), n)
    o.rotation_euler, o.location = (pi / 2, 0, 0), at(x, y, z)
    return o


def rod(pts, r, m, closed=False):
    return P['tube']([at(*p) for p in pts], r / 100, m, closed)


def screw(x, y, z, r=6.5, turn=.6, m=None):
    m = m or brass(.4)
    turned([(0, 0), (r * 1.18, 0), (r * 1.18, .6), (r, 1.6), (r * .8, 3.0), (r * .4, 3.8), (0, 4)], x, y, z, m, 40)
    c, s = math.cos(turn) * r * .86, math.sin(turn) * r * .86
    w = .9
    shape([[(x - c - s * w / r, y - s + c * w / r), (x + c - s * w / r, y + s + c * w / r), (x + c + s * w / r, y + s - c * w / r), (x - c + s * w / r, y - s - c * w / r)]], z + 3.1, 1.2, plain('ranura', (.012, .008, .005), .9), .05, 0)


def relief(name, x, y, w, h=None, z=0.0, deep=1.0, bright=1.0, rich=1.0):
    """A piece from the kiln's maps, its upper left corner at x, y."""
    p = os.path.join(MAPS, name)
    j = json.load(open(p + '.json'))
    mw, mh = j['w'], j['h']
    h = h or w * mh / mw
    rd = lambda k, t: np.fromfile(f'{p}.{k}.bin', dtype=t)
    H = rd('height', '<f4').reshape(mh, mw)
    C, O = (rd(k, np.uint8).reshape(mh, mw, 4).astype(np.float32) / 255 for k in ('color', 'orm'))
    coat = rd('coat', np.uint8).reshape(mh, mw).astype(np.float32) / 255
    X, Y = np.meshgrid((x + (np.arange(mw) + .5) / mw * w - SW / 2) / 100, (SH / 2 - y - (np.arange(mh) + .5) / mh * h) / 100)
    V = np.stack([X, -(z / 100 + H * deep * w / mw / 100), Y], -1)
    V[0, :, 1] = V[-1, :, 1] = V[:, 0, 1] = V[:, -1, 1] = min(0, -(z - 14) / 100)
    i = np.arange(mh * mw).reshape(mh, mw)
    F = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    me = D.meshes.new(name)
    me.vertices.add(mh * mw)
    me.vertices.foreach_set('co', V.astype(np.float32).ravel())
    me.loops.add(F.size)
    me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    uv = me.uv_layers.new(name='uv')
    U = np.stack([((np.arange(mw) + .5) / mw)[None].repeat(mh, 0), (1 - (np.arange(mh) + .5) / mh)[:, None].repeat(mw, 1)], -1).reshape(-1, 2)
    uv.data.foreach_set('uv', U[F.ravel()].astype(np.float32).ravel())
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    m = D.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    N, L, b = m.node_tree.nodes, m.node_tree.links, bsdf(m)
    one = np.ones((mh, mw, 1), np.float32)

    def tex(n, px, srgb=False):
        t = N.new('ShaderNodeTexImage')
        t.image = image(name + n, np.concatenate([px[..., :3], one], -1), srgb)
        return t.outputs['Color']
    g = lambda a: a[..., None].repeat(3, -1)
    c = C[..., :3] * bright
    if rich != 1:                               # deeper paint, the white left as it is
        c = .93 * (np.clip(c, 0, .93) / .93) ** rich
    L.new(tex('c', np.clip(c, 0, 1), True), b.inputs['Base Color'])
    L.new(tex('r', g(O[..., 1])), b.inputs['Roughness'])
    L.new(tex('k', g(coat)), b.inputs['Coat Weight'])
    b.inputs['Coat Roughness'].default_value, b.inputs['Coat IOR'].default_value, b.inputs['Specular IOR Level'].default_value = .06, 1.55, .4
    me.materials.append(m)
    return link(D.objects.new(name, me))


def sheet(x0, y0, x1, y1, m, lift=1.0, curl=(3, 5, 9, 4), wave=1.2, ragged=.5, creases=(), seed=0, step=2.5):
    """A sheet of paper lying on the ground: ragged edges, corners that lift, folds."""
    nx, ny = max(2, int((x1 - x0) / step)), max(2, int((y1 - y0) / step))
    r = np.random.default_rng(seed)
    X, Y = np.meshgrid(np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1))
    u, v = (X - x0) / (x1 - x0), (Y - y0) / (y1 - y0)
    Z = np.full(X.shape, lift, float)
    for _ in range(9):
        a, b, p, q = r.uniform(-2.2, 2.2), r.uniform(-2.2, 2.2), r.uniform(0, 6.3), r.uniform(.3, 1)
        Z += wave * q * (np.sin((a * (X - x0) + b * (Y - y0)) / 150 + p) * .5 + .5) * .55
    for (cu, cv), c in zip(((0, 0), (1, 0), (1, 1), (0, 1)), curl):
        d = np.hypot(X - (x0 + cu * (x1 - x0)), Y - (y0 + cv * (y1 - y0)))
        Z += c * np.clip(1 - d / 70, 0, 1) ** 2
    for ax, pos, hgt in creases:
        d = (X - pos) if ax == 'x' else (Y - pos)
        Z += hgt * np.exp(-np.abs(d) / 26)
    j = lambda n, s: np.convolve(r.normal(0, 1, n + 24), np.exp(-np.linspace(-2, 2, 25) ** 2 * s), 'valid')[:n]
    e = np.minimum
    X[:, 0] += j(ny + 1, 6) * ragged * .4; X[:, -1] += j(ny + 1, 6) * ragged * .4
    Y[0] += j(nx + 1, 6) * ragged * .4; Y[-1] += j(nx + 1, 6) * ragged * .4
    V = np.stack([(X - SW / 2) / 100, -Z / 100, (SH / 2 - Y) / 100], -1).reshape(-1, 3)
    i = np.arange((nx + 1) * (ny + 1)).reshape(ny + 1, nx + 1)
    F = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    return P['mesh']('hoja', V.tolist(), F.tolist(), m)


# ---------------------------------------------------------------- the pieces
def atlas():
    w, h = 1268, 768
    stage(w, h, 1.28, False, spp=300)
    relief('atlas', 0, 0, w, h, rich=2.3)
    shoot('atlas')


def tinta():
    j = json.load(open(os.path.join(MAPS, 'tinta.json')))['units']
    stage(j[0], j[1], 1.25, False, spp=300)
    relief('tinta', -4, -4, j[0] + 8, j[1] + 8, rich=1.75)
    shoot('tinta')


def losa(on=False):
    stage(340, 176, 2, glow=1.12 if on else 1, sun=3.5 if on else 3.1)
    if on:                                       # the chosen one stands in a frame of polished brass
        shape([rrect(9, 9, 331, 167, 8), rrect(24, 24, 316, 152, 3)], 0, 17, brass(.45, .75, .2), 3.2)
    relief('losa', 20, 20, 300, 136, 8, rich=1.6)
    shoot('losa_on' if on else 'losa')


def emblemas(raw=False):
    stage(5 * 140, 4 * 140, 2)   # the order is SITIO in js/ui.js
    for i, c in enumerate(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '12b', '03b', '05b', '08b', '10b', None, '10c']):   # 10b goes in the empty one
        if c is None:
            continue
        o = relief(('r_ch' if raw else 'e_ch') + c, i % 5 * 140 + 12, i // 5 * 140 + 12, 116, None, 9, rich=1 if raw else 1.45)
    shoot('bizcochos' if raw else 'emblemas')


def iconos():
    stage(4 * 60, 60, 2.4)
    for i, n in enumerate(('naranja', 'duende', 'azulejo', 'llave')):
        relief('i_' + n, i * 60 + 8, 8, 44, None, 5, rich=1.35)
    shoot('iconos')


def perra():                                     # the fifth of them, on its own: the coin of the shops
    stage(60, 60, 2.4)
    relief('i_perra', 8, 8, 44, None, 5, rich=1.35)
    shoot('perra')


def boton(col, state):
    """A glazed tile in a brass bezel. p: pushed in. on: the lamp is on it and the brass is bright."""
    stage(160, 80, 2, glow={'': 1, 'p': .8, 'on': 1.35}[state], sun={'': 3.1, 'p': 2.3, 'on': 4.1}[state])
    shape([rrect(10, 10, 150, 70, 7), rrect(16, 16, 144, 64, 3)], 0, 12, brass(1, .95) if state == 'on' else brass(.35), 2.4)
    relief('b_' + col, 14.5, 14.5, 131, 51, 6.5 if state == 'p' else 12, rich=1.25 if col == 'azul' else 1)
    shoot(f'boton_{col}' + ('_' + state if state else ''))


def estrella():
    stage(64, 64, 2.5)
    m = brass(.8, .5)
    shape([star(32, 32, 25)], 0, 7, m, 2)
    shape([star(32, 32, 17, turn=pi / 8 * 0)], 5, 5, brass(.5), 1.6)
    turned([(10, 0), (10, 3), (8.8, 6), (6, 8.6), (3, 9.8), (0, 10.2)], 32, 32, 8, brass(1, .9), 48)
    shoot('estrella')


def insignia():
    stage(64, 64, 2.5)
    shape([star(32, 32, 28), star(32, 32, 23.5)], 0, 8, brass(.7, .4), 1.5)
    shape([star(32, 32, 24.5)], 0, 6, glaze('cobalto', (.012, .045, .21)), 1.6)
    shoot('insignia')


def perilla():
    stage(60, 60, 3)
    cx = 30
    g = [(cx + (20.6 + .75 * math.cos(44 * t)) * math.cos(t), cx + (20.6 + .75 * math.cos(44 * t)) * math.sin(t)) for t in (i / 352 * 2 * pi for i in range(352))]
    shape([g], 0, 13, brass(.7, .5), 1.4)
    turned([(17.5, 0), (17.5, 1.6), (16.4, 2.6), (14, 2.8), (13.4, 1.6), (0, 1.4)], cx, cx, 12.6, brass(1, .8), 64)
    shape([star(cx, cx, 11.5)], 13.6, 2.2, glaze('cobalto', (.012, .045, .21)), .7)
    shoot('perilla')


def palanca(on):
    stage(92, 56, 2.5)
    m, dark = brass(.45), plain('fondo', (.018, .012, .008), .85)
    shape([rrect(8, 8, 84, 48, 8), rrect(20, 19, 72, 37, 9)], 0, 6, m, 1.8)
    shape([rrect(18, 17, 74, 39, 9)], -2, 2, dark, .2)
    shape([rrect(21, 20, 45, 36, 7)] if on else [rrect(47, 20, 71, 36, 7)], 0, 1.6, glaze('verde', (.020, .16, .060)) if on else glaze('rojo', (.24, .030, .014)), .6)
    x = 61 if on else 31
    rod([(46, 28, 3), ((46 + x) / 2, 28, 12), (x, 28, 17)], 4.2, brass(.8, .6))
    turned([(0, -10.5)] + [(11 * math.cos(t), 11 * math.sin(t)) for t in (-1.2 + i / 20 * (1.2 + pi / 2) for i in range(21))], x, 28, 19, brass(1, .9), 48)
    for sx in (14, 78):
        screw(sx, 28, 6, 3.4, .9 if sx < 30 else 2.1)
    shoot('palanca_on' if on else 'palanca_off')


def carril(full):
    w, h = 192, 28
    stage(w, h, 2.5)
    shape([rrect(1, 3, w - 1, h - 3, 11), rrect(6, 8, w - 6, h - 8, 6)], 0, 7, brass(.5, .2), 1.9)
    shape([rrect(4, 6, w - 4, h - 6, 8)], -3, 2, plain('fondo', (.022, .014, .009), .8), .1)
    if full:
        a, b = glaze('cobalto', (.012, .045, .21)), glaze('crema', (.74, .68, .52))
        shape([rrect(6.6, 8.6, w - 6.6, h - 8.6, 5)], 0, 3, a, .5)
        for i in range(11):
            shape([star(16 + i * 16, h / 2, 4.9)], 2.4, 1.5, b if i % 2 else glaze('miel', (.60, .33, .025)), .5)
    shoot('carril_lleno' if full else 'carril')


def placa():
    stage(132, 76, 2.5)
    shape([rrect(6, 6, 126, 70, 5), rrect(9.5, 9.5, 122.5, 66.5, 3)], 0, 6, brass(.6, .3), 1.6)
    def f(n):
        n.set('Base Color', n.mix(n.ramp(n.noise(2, 6), .3, .8), (.0065, .0065, .0085), (.013, .012, .014)))
        n.set('Metallic', .5); n.set('Roughness', .55)
        n.bump(n.noise(5, 5, .5), .012)
    shape([rrect(8, 8, 124, 68, 3)], 0, 3, mat('pavonado', f), .3)
    for x, y in ((15, 15), (117, 15), (15, 61), (117, 61)):
        turned([(2.3, 0), (2.1, 1.1), (1.2, 1.9), (0, 2.2)], x, y, 3, brass(.8, .5), 20)
    shoot('placa')


def aro(on):
    stage(110, 110, 2)
    turned([(46.5, 0), (47.5, 3), (46.5, 7), (43.5, 9.5), (40, 9), (38, 6), (38.6, 0)], 55, 55, 0, brass(1, .9) if on else iron(), 128)
    turned([(38.6, 2), (38.4, 5.4), (37, 6.6), (35.6, 5.4), (35.6, 1)], 55, 55, 0, brass(1, .8) if on else brass(.6, .3), 128)
    for i in range(8):
        a = i * pi / 4 + pi / 8
        turned([(2.6, 0), (2.4, 1.2), (1.4, 2.2), (0, 2.5)], 55 + 42.8 * math.cos(a), 55 + 42.8 * math.sin(a), 8.8, brass(.8, .6), 20)
    shoot('aro_on' if on else 'aro')


def marco_azulejo():
    stage(144, 144, 3)
    relief('cenefa', 0, 0, 144, 144, 9, rich=1.7)
    shape([rrect(20.2, 20.2, 123.8, 123.8, 0), rrect(24, 24, 120, 120, 0)], 0, 13, brass(.55, .3, .2), 1.7)   # inside the 24 of the tile: the frame is cut there
    shoot('marco_azulejo')


def marco_laton():
    stage(220, 220, 2)
    m, dark = brass(.35, 0, .22), plain('surco', (.030, .016, .007), .8, .3)
    shape([rrect(1, 1, 219, 219, 7), rrect(27, 27, 193, 193, 15, 8, True)], 0, 9, m, 2.6)
    shape([rrect(29.4, 29.4, 190.6, 190.6, 15, 8, True), rrect(31.6, 31.6, 188.4, 188.4, 15, 8, True)], 0, 8.6, m, .5)
    shape([rrect(34, 34, 186, 186, 15, 8, True), rrect(42, 42, 178, 178, 0)], 0, 8.6, m, .5)
    shape([rrect(20, 20, 200, 200, 3), rrect(42, 42, 178, 178, 0)], 0, 6, dark, .1)
    for i, (x, y) in enumerate(((19, 19), (201, 19), (19, 201), (201, 201))):
        screw(x, y, 9, 6.6, (.5, 2.0, 1.1, 2.7)[i])
    shoot('marco_laton')


def nogal():
    w, h = 1000, 680
    stage(w, h, 1.6, False, area=(3300, 5, (-7.5, -10, 7.5), (-.8, 0, .3)), glow=.8, spp=400)
    m, y, i = walnut(), 0, 0
    for t in (171, 146, 184, 179):
        shape([rrect(-20, y + .7, w + 20, y + t - .7, 1.5)], 0, 14, m, 2.2)
        y += t
    shoot('nogal')


def laton():
    w, h = 1000, 680
    stage(w, h, 1.6, False, area=(1500, 6, (-8, -11, 8), (-.6, 0, .2)), glow=.75, spp=400)
    li = D.lights.new('brillo', 'AREA')          # and one nearly in front: brushed metal shines round the place where it mirrors a lamp
    li.energy, li.size, li.color = 330, 2.2, (1, .90, .76)
    lo = link(D.objects.new('brillo', li))
    lo.location = (-2.6, -7.5, 2.1)
    P['aim'](lo, (-2.2, 0, 1.6))
    def f(n):
        big, tar = n.noise(.28, 5, .55), n.noise(.8, 8, .62)
        brush = n.noise(9, 4, .7, 0, n.map(.03, 1, 1))
        base = n.mix(n.ramp(big, .3, .7), (.50, .335, .125), (.60, .415, .165))
        base = n.mix(n.math('MULTIPLY', n.ramp(tar, .50, .74), .34), base, (.27, .165, .070))
        hair = n.noise(26, 3, .75, 0, n.map(.006, 1, 1))
        base = n.mix(n.math('MULTIPLY', n.ramp(hair, .52, .72), .30), base, (.30, .19, .075))
        n.set('Base Color', base)
        n.set('Metallic', 1.0)
        n.set('Roughness', n.math('ADD', .30, n.math('MULTIPLY', hair, .22)))
        n.bump(n.math('ADD', n.math('MULTIPLY', n.noise(.33, 2), .22), n.math('ADD', n.math('MULTIPLY', n.noise(34, 3, .7, 0, n.map(.006, 1, 1)), .012), n.math('MULTIPLY', n.noise(3, 5), .010))), .10)
    P['mesh']('plancha', [at(-20, h + 20), at(w + 20, h + 20), at(w + 20, -20), at(-20, -20)], [(0, 1, 2, 3)], mat('plancha', f), False)
    shoot('laton')


def nail(x, y, z):
    turned([(0, 0), (7, 0), (7.4, 1.4), (6.6, 3.2), (4.4, 4.6), (2, 5.2), (0, 5.3)], x, y, z, iron(), 14)


def cartel():
    """A notice nailed to the wall."""
    w, h = 640, 470
    stage(w, h, 1.6)
    sheet(24, 22, w - 24, h - 28, paper(), 1.2, (1, 1, 13, 9), 2.0, .8, seed=4)
    for x, y in ((46, 44), (w - 46, 44)):
        nail(x, y, 2.6)
    shoot('cartel')


def carta():
    w, h = 620, 560
    stage(w, h, 1.6)
    sheet(22, 20, w - 22, h - 26, paper((.82, .71, .49)), 1.2, (5, 9, 12, 6), 1.6, .6, (('y', 196, 5), ('y', 366, 4), ('x', w / 2, 2.5)), 11)
    r = random.Random(5)                         # the seal
    rim = [(w - 84 + (25 + 2.6 * math.sin(3 * t + 1) + 1.6 * math.sin(7 * t)) * math.cos(t), 76 + (25 + 2.6 * math.sin(3 * t + 1) + 1.6 * math.sin(7 * t)) * math.sin(t)) for t in (i / 72 * 2 * pi for i in range(72))]
    wax = plain('lacre', (.30, .012, .010), .30, 0, .5, .15)
    shape([rim], 3, 7, wax, 3.2, 5)
    shape([ring(w - 84, 76, 17.5), ring(w - 84, 76, 15.6)], 8.5, 2.4, wax, .8)
    shape([star(w - 84, 76, 11.5)], 8.5, 2.6, wax, 1.0)
    shoot('carta')


def tira():
    """The strip of paper the talk is written on, in a brass moulding."""
    w, h = 940, 190
    stage(w, h, 1.6)
    m = brass(.55, .35)
    sheet(18, 18, w - 18, h - 22, paper((.74, .62, .41)), 1.0, (0, 0, 0, 0), 1.0, 0, seed=8, step=3)
    shape([rrect(12, 12, w - 12, h - 16, 5), rrect(18.5, 18.5, w - 18.5, h - 22.5, 2)], 0, 11, m, 2.9)
    for x, y in ((17, 17), (w - 17, 17), (17, h - 21), (w - 17, h - 21)):
        shape([star(x, y, 13)], 6, 8, brass(.9, .6), 1.8)
        turned([(5, 0), (4.6, 1.8), (2.6, 3.2), (0, 3.7)], x, y, 14, brass(1, .9), 32)
    shoot('tira')


def etiqueta():
    """A price label pinned to the board."""
    w, h = 420, 100
    stage(w, h, 2)
    def cut(c):
        return [(12, 10), (w - 12, 10), (w - 12, h - 14), (12, h - 14)]
    sheet(12, 10, w - 12, h - 14, paper((.80, .71, .52)), 1.1, (2, 3, 7, 5), 1.2, .5, seed=15, step=2)
    turned([(0, 0), (6.2, 0), (6.6, 1), (5.6, 2.8), (3.4, 4.2), (0, 5)], w - 27, 25, 2.4, brass(.9, .7), 32)
    shoot('etiqueta')


def libro(tall=False):
    """The notebook, open: leather boards, the edges of the pages, the fold, a ribbon."""
    w, h = (430, 860) if tall else (1040, 720)
    stage(w, h, 1.5, True, area=(3900, 4, (-7.5, -10, 7.5), (-.6, 0, .3)), glow=.8, spp=400)
    cx = 26 if tall else w / 2
    lea = leather()
    shape([rrect(-60 if tall else 10, 10, w - 12, h - 18, 13)], 0, 9, lea, 3.4)
    pg, leaf = paper((.72, .60, .40), rim=0), paper((.82, .71, .49), rim=.4)
    x0, x1, y0, y1 = (cx if tall else 24), w - 26, 21, h - 30
    n = 9                                        # the leaves under the open ones, each a little shorter: their edges show
    for i in range(n):
        d = (n - i) * 1.15
        for a, b in (((x0 - 60, x1),) if tall else ((x0, cx), (cx, x1))):
            r_ = random.Random(i * 7 + int(a))
            j = r_.uniform(-.7, .7)
            shape([rrect(a + (0 if a >= cx else i * 1.0) + (j if a < cx else 0), y0 + i * .55, b - (0 if b <= cx else i * 1.0) + (j if b > cx else 0), y1 - i * .75, 1)], 9 + i * 2.2, 1.7, pg, .4, 1)
    top = 9 + n * 2.2
    for s in ((1,) if tall else (-1, 1)):        # the open leaf: swells beside the fold and dives into it
        e = (x1 - 10) if s > 0 else (x0 + 10)
        L_ = abs(e - cx)
        nx, ny = 150, 110
        V = []
        for iy in range(ny + 1):
            for ix in range(nx + 1):
                u = ix / nx
                zz = top + 1 + 27 * math.exp(-((u - .10) / .24) ** 2) * (1 - math.exp(-(u / .035))) + 1.2 * math.sin(u * 5 + iy * .05) * u + 5 * max(0, u - .86) ** 1.5 * (iy / ny) * 8
                V.append(at(cx + s * u * L_, y0 + 5 + (y1 - y0 - 12) * iy / ny, zz))
        F = [(a, a + 1, a + nx + 2, a + nx + 1) if s < 0 else (a + nx + 1, a + nx + 2, a + 1, a) for iy in range(ny) for a in range(iy * (nx + 1), iy * (nx + 1) + nx)]
        P['mesh']('pagina', V, F, leaf)
    silk = plain('seda', (.34, .012, .016), .42)
    rb = [(cx + 16 + 9 * math.sin(t * 4.2 + .4) * t, y0 + t * (h - y0 - 3), top + 27 - 40 * max(0, t - .95) / .05) for t in (i / 60 for i in range(61))]
    V, F = [], []
    for i, (x, y, z) in enumerate(rb):
        t_ = i / 60
        V += [at(x - 5.5, y, z), at(x + 5.5, y - (0 if t_ < 1 else 7), z + .8 * math.sin(y / 23))]
        if i:
            F.append((2 * i, 2 * i + 1, 2 * i - 1, 2 * i - 2))
    if not tall:
        P['mesh']('cinta', V, F, silk)
    shoot('libro_v' if tall else 'libro')


def llaves():
    """Six keys, each with its paper tag, hanging from a ring."""
    cw, ch = 170, 260
    stage(6 * cw, ch, 2)
    tone = [brass(.8, .5), iron(), brass(.3), brass(1, .7), iron(), brass(.55, .2)]
    rim, tag, cord = brass(.55, .3), paper((.84, .74, .53), rim=0), plain('cuerda', (.36, .24, .12), .9)
    for k in range(6):
        x0, m = k * cw + cw / 2, tone[k]
        rod([(x0 + 9 * math.cos(t), 24 + 11 * math.sin(t), 5 + 1.5 * math.cos(t)) for t in (i / 40 * 2 * pi for i in range(40))], 1.7, m if k % 2 else iron(), True)
        by, r = 56, 23                           # the bow
        if k == 0:
            b = [(x0 + (r - 2 + 3.4 * math.cos(8 * t)) * math.cos(t), by + (r - 2 + 3.4 * math.cos(8 * t)) * math.sin(t), 8) for t in (i / 128 * 2 * pi for i in range(128))]
        elif k == 1:
            b = [(x0 + r * math.cos(t), by + r * .88 * math.sin(t), 8) for t in (i / 64 * 2 * pi for i in range(64))]
        elif k == 2:
            b = [(x0 + (r - 5 + 6.5 * abs(math.cos(1.5 * (t + pi / 2)))) * math.cos(t), by + (r - 5 + 6.5 * abs(math.cos(1.5 * (t + pi / 2)))) * math.sin(t), 8) for t in (i / 128 * 2 * pi for i in range(128))]
        elif k == 3:
            b = [(x0 + (r - 4 + 5 * abs(math.cos(2 * t))) * math.cos(t), by + (r - 4 + 5 * abs(math.cos(2 * t))) * math.sin(t), 8) for t in (i / 128 * 2 * pi for i in range(128))]
        elif k == 4:
            b = [(x + 0, y, 8) for x, y in rrect(x0 - 21, by - 20, x0 + 21, by + 20, 11)]
        else:
            b = [(x0 + 1.15 * r * math.sin(t) * (1 - .18 * math.cos(t)), by - r * .9 * math.cos(t) * (1 + .12 * math.cos(t)), 8) for t in (i / 64 * 2 * pi for i in range(64))]
        rod(b, 4.1, m, True)
        if k in (1, 4):
            rod([(x0 - 19, by, 8), (x0 + 19, by, 8)], 2.4, m); rod([(x0, by - 18, 8), (x0, by + 18, 8)], 2.4, m)
        if k in (2, 5):
            shape([star(x0, by, 9)], 5, 6, m, 1.2)
        ys, ye = by + 20, 238                    # the shank with its collars, and the bit
        o = P['lathe']([(q / 100, -s / 100) for q, s in ((0, 0), (6.5, 0), (8.2, 3), (6, 6), (8.6, 10), (6, 14), (4.6, 17), (4.6, ye - ys - 6), (5.6, ye - ys - 4), (4.6, ye - ys), (0, ye - ys + 2))], m, at(x0, ys, 8), 32)
        sx = 1 if k % 2 == 0 else -1
        cuts = [[(3, 0), (30, 0), (30, 9), (21, 9), (21, 13), (30, 13), (30, 26), (3, 26)], [(3, 0), (32, 0), (32, 8), (25, 8), (25, 16), (32, 16), (32, 24), (18, 24), (18, 19), (11, 19), (11, 24), (3, 24)], [(3, 0), (27, 0), (27, 6), (17, 6), (17, 11), (27, 11), (27, 17), (17, 17), (17, 21), (27, 21), (27, 27), (3, 27)]][k % 3]
        shape([[(x0 + sx * a, ye - 31 + b) for a, b in cuts]], 5.6, 5, m, 1.1)
        tx0, tx1, ty0, ty1 = x0 - 72, x0 + 72, 112, 198      # the tag, in front of the shank
        c = [(tx0 + 22, ty0), (tx1 - 22, ty0), (tx1, ty0 + 15), (tx1, ty1 - 3), (tx1 - 3, ty1), (tx0 + 3, ty1), (tx0, ty1 - 3), (tx0, ty0 + 15)]
        q = [(x0 + (x - x0) * .945, 155 + (y - 155) * .90) for x, y in c]
        hole = ring(x0, ty0 + 10, 3.4, 20)
        shape([c, hole], 15, 2.4, tag, .3)
        shape([c, q], 15, 4.4, rim, 1.3)
        shape([ring(x0, ty0 + 10, 5.8, 32), hole], 16, 3.2, rim, .9)
        rod([(x0 - 1, ty0 + 10, 14), (x0 - 1.5, ty0 + 3, 20), (x0 - 6, ty0 - 14, 16), (x0 - 5, ty0 - 30, 13), (x0, ty0 - 37, 13), (x0 + 6, ty0 - 29, 13), (x0 + 5, ty0 - 13, 16), (x0 + 1.5, ty0 + 3, 20), (x0 + 1, ty0 + 10, 14)], .95, cord)
    shoot('llaves')


def barra():
    """The iron bar the keys hang from."""
    w, h = 520, 60
    stage(w, h, 2)
    m = iron()
    shape([[(34, 18), (w - 34, 18), (w - 34, 40), (34, 40)]], 7, 9, m, 2.4)
    for x in (30, w - 30):
        shape([star(x, 29, 24)], 6, 14, m, 3)
        turned([(8.5, 0), (8.5, 2), (7, 5), (4, 7), (0, 7.8)], x, 29, 20, brass(.7, .5), 40)
    shoot('barra')


def gancho():
    stage(44, 64, 2.5)
    m = iron()
    shape([rrect(13, 8, 31, 36, 6)], 0, 5, m, 1.6)
    turned([(4, 0), (3.6, 1.6), (2, 2.8), (0, 3.2)], 22, 15, 5, brass(.7, .5), 24)
    rod([(22, 24, 4), (22, 27, 12), (22, 34, 20), (22, 42, 22), (22, 48, 18), (22, 50, 24), (22, 47, 31), (22, 43, 33)], 3.5, m)
    turned([(0, -5)] + [(5 * math.cos(t), 5 * math.sin(t)) for t in (-1.2 + i / 14 * (1.2 + pi / 2) for i in range(15))], 22, 42, 33, m, 32)
    shoot('gancho')


# ---------------------------------------------------------------- the walls
def fachada(name):
    """The wall of the title: the name, the lantern, the key and the pots, with room under the name (or beside it) for the entries of the menu."""
    reset()
    S = bpy.context.scene
    P['R'] = random.Random('titulo')
    M = P['MOODS']['titulo']
    W = S.world or D.worlds.new('w')
    S.world = W
    if not W.node_tree:
        W.use_nodes = True
    N = W.node_tree.nodes
    N.clear()
    b, o = N.new('ShaderNodeBackground'), N.new('ShaderNodeOutputWorld')
    W.node_tree.links.new(b.outputs[0], o.inputs[0])
    b.inputs[0].default_value, b.inputs[1].default_value = (*M['world'][0], 1), .62
    P['MAPS'] = MAPS
    P['wall'](M)
    sounder(.612)
    pw = json.load(open(os.path.join(MAPS, 'titulo.json')))['units'][0] / 100 * P['TILE']
    # frame: width of wall in the picture. at: middle of the plaque, in parts of the picture. farol, llave, pots: likewise
    C = {'muro': dict(res=(1920, 1080), frame=pw / .40, at=(.325, .215), farol=(.055, .13), llave=(.665, .19, 1.75), pots=((.93, .84, 1.12), (.735, .97, .95)), dado=.945, side=1),
         'muro_v': dict(res=(1080, 2280), frame=pw / .86, at=(.5, .150), farol=(.13, .035), llave=None, pots=((.87, .945, 1.0),), dado=.885, side=1),
         'muro_l': dict(res=(2000, 900), frame=pw / .42, at=(.275, .30), farol=(.045, .10), llave=(.30, .50, 1.05), pots=((.055, .96, .9),), dado=.955, side=1)}[name]
    rw, rh = C['res']
    fw = C['frame']
    fh = fw * rh / rw
    top = .991 + C['dado'] * fh                  # height of the upper edge of the picture: the dado of the wall is at .991
    pos = lambda u, v: ((u - .5) * fw, top - v * fh)
    px, pz = pos(*C['at'])
    ph = P['plaque']('titulo', pw, px, pz, .004)
    fx, fz = pos(*C['farol'])
    P['farol'](fx, fz, M['farol'] * (1.5 if name == 'muro_v' else 1.25))
    for u, v, s in C['pots']:
        x, z = pos(u, v)
        P['geranium'](x, z, s)
    if C['llave']:
        x, z = pos(*C['llave'][:2])
        P['key'](x, z, C['llave'][2])
    cx, cz = pos(.5, .5)
    P['projector']((.45, .58, 1), 430, 3.4, -5, cz + 2.9, 'hojas', 1, .05, (cx, 0, cz), max(fw, fh))
    def spot(col, w, soft, ang, frm, to):
        g = D.lights.new('spot', 'SPOT')
        g.energy, g.color, g.shadow_soft_size, g.spot_size, g.spot_blend = w, col, soft, ang, 1
        o = link(D.objects.new('spot', g))
        o.location = frm
        P['aim'](o, to)
    spot((1, .90, .76), 62, .25, 2 * math.atan(pw * .62 / 2.9), (px - .9, -2.6, pz + 1.0), (px, 0, pz))
    ex, ez = pos(*{'muro': (.33, .62), 'muro_v': (.5, .50), 'muro_l': (.73, .5)}[name])     # the entries are read here: a soft warm lamp on them
    spot((1, .80, .56), 95 if name == 'muro_v' else 70, .5, 1.0 if name == 'muro_v' else .62, (ex - 1.5, -3.0, ez + 1.6), (ex, 0, ez))
    gx, gz = pos(*C['pots'][0][:2])
    spot((1, .74, .46), 34, .12, .7, (gx - 1.2, -1.7, gz + .8), (gx, -.1, gz + .1))
    fill = D.lights.new('fill', 'AREA')
    fill.energy, fill.size, fill.color = 6, 4, (.80, .85, 1)
    o = link(D.objects.new('fill', fill))
    o.location = (1.5, -4.5, cz + 1)
    P['aim'](o, (cx, 0, cz))
    cam = D.cameras.new('cam')
    c = link(D.objects.new('cam', cam))
    c.location = (cx, -6.5, cz)                  # far and square on, so that what the page lays over the wall fits it
    c.rotation_euler = (pi / 2, 0, 0)
    cam.sensor_fit, cam.angle = 'HORIZONTAL', 2 * math.atan(fw / 2 / 6.5)
    cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, 6.48, 2.0
    S.camera = c
    S.render.film_transparent = False
    setup(S, rw, rh, 384)
    shoot(name)


def sounder(at, old=None):
    """Fewer places where the lime has come off: people read on this wall."""
    for n in D.materials['cal'].node_tree.nodes:
        if n.type == 'MAP_RANGE' and abs(n.inputs['From Min'].default_value - .575) < 1e-4:
            n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = at, at + .017


def cal(name='cal'):
    """The lime wall behind the list of chapters: calm, lit from the upper left, with its dado at the foot."""
    reset()
    S = bpy.context.scene
    M = dict(P['MOODS']['titulo'], wall=(.80, .75, .66), old=(.66, .47, .25), dado=(.20, .030, .014))
    W = S.world or D.worlds.new('w')
    S.world = W
    if not W.node_tree:
        W.use_nodes = True
    N = W.node_tree.nodes
    N.clear()
    b, o = N.new('ShaderNodeBackground'), N.new('ShaderNodeOutputWorld')
    W.node_tree.links.new(b.outputs[0], o.inputs[0])
    b.inputs[0].default_value, b.inputs[1].default_value = (.20, .20, .27, 1), .8
    P['wall'](M)
    sounder(.655)
    fw, rw, rh = (1.75, 1080, 2280) if name == 'cal_v' else (3.1, 1920, 1200)
    fh = fw * rh / rw
    cz = .991 + fh / 2 - fh * (.03 if name == 'cal' else .02)
    cx = 1.9
    k = D.lights.new('key', 'SPOT')
    k.energy, k.color, k.shadow_soft_size, k.spot_size, k.spot_blend = 1150 if name == 'cal' else 1500, (1, .83, .60), .12, 1.25, 1
    o = link(D.objects.new('key', k))
    o.location = (cx - fw * .85, -3.6, cz + fh * .75)
    P['aim'](o, (cx, 0, cz))
    f = D.lights.new('fill', 'AREA')
    f.energy, f.size, f.color = 60, 5, (.72, .80, 1)
    o = link(D.objects.new('fill', f))
    o.location = (cx + 3, -5, cz - .5)
    P['aim'](o, (cx, 0, cz))
    cam = D.cameras.new('cam')
    c = link(D.objects.new('cam', cam))
    c.location, c.rotation_euler = (cx, -8, cz), (pi / 2, 0, 0)
    cam.sensor_fit, cam.angle = 'HORIZONTAL', 2 * math.atan(fw / 2 / 8)
    S.camera = c
    S.render.film_transparent = False
    setup(S, rw, rh, 300)
    shoot(name)


def visor():
    """The brass rim round the picture of a lock."""
    stage(120, 120, 2.5)
    m = brass(.5, .35)
    shape([rrect(5, 5, 115, 115, 6), rrect(17, 17, 103, 103, 2)], 0, 10, m, 3.4)
    shape([rrect(15.4, 15.4, 104.6, 104.6, 2), rrect(18.6, 18.6, 101.4, 101.4, 1)], 0, 6, brass(.9, .7), 1.2)
    for x, y in ((11, 11), (109, 11), (11, 109), (109, 109)):
        shape([star(x, y, 6.4)], 9, 2.6, brass(1, .8), .8)
    shoot('visor')


def tramos():
    """Five small glazed tiles, to lay one on another in the gauges of the locks: right, light, too much, pull, nothing."""
    stage(5 * 56, 28, 3)
    shape([rrect(-9, -9, 5 * 56 + 9, 37)], -6, 6, plain('lechada', (.20, .155, .105), .95), .1)
    for i, m in enumerate((glaze('g_verde', (.006, .058, .024)), glaze('g_cobalto', (.007, .027, .135)), glaze('g_rojo', (.145, .014, .007)), glaze('g_miel', (.52, .24, .018)), plain('g_barro', (.150, .062, .034), .85))):
        for j in (-1, 0, 1):
            shape([rrect(i * 56 + 1, j * 28 + 1.1, i * 56 + 55, j * 28 + 26.9, 2.2)], 0, 6, m, 1.7)
    shoot('tramos')


def ganzua():
    """A pick, as many as are left: spring steel in a rosewood handle with a brass collar."""
    stage(26, 60, 4)
    steel = plain('acero', (.62, .63, .66), .26, 1.0)
    rod([(12, 34, 5), (12, 13, 5)] + [(17 - 5 * math.cos(a), 11.5 - 5.5 * math.sin(a), 5) for a in (i / 10 * 1.75 for i in range(11))], 1.3, steel)
    P['lathe']([(r / 100, h / 100) for r, h in ((0, 24.4), (2.5, 24.4), (2.9, 23.8), (2.9, 21), (2.5, 20.4), (0, 20.4))], brass(.8, .6), at(12, 55, 5), 48)
    P['lathe']([(r / 100, h / 100) for r, h in ((0, 20.6), (2.7, 20.6), (3.4, 19), (3.7, 15), (3.3, 10), (3.1, 6), (3.6, 2.4), (3.0, .6), (0, 0))], plain('palisandro', (.115, .030, .014), .32, 0, .8), at(12, 55, 5), 48)
    shoot('ganzua')


BOT = {f'boton_{c}' + ('_' + s if s else ''): (lambda c=c, s=s: boton(c, s)) for c in ('azul', 'miel', 'blanco') for s in ('', 'p', 'on')}
ALL = {'atlas': atlas, 'tinta': tinta, 'losa': losa, 'losa_on': lambda: losa(True), 'emblemas': emblemas, 'bizcochos': lambda: emblemas(True), 'iconos': iconos, 'perra': perra, **BOT, 'estrella': estrella, 'insignia': insignia,
       'perilla': perilla, 'palanca_on': lambda: palanca(True), 'palanca_off': lambda: palanca(False), 'carril': lambda: carril(False), 'carril_lleno': lambda: carril(True), 'placa': placa, 'aro': lambda: aro(False), 'aro_on': lambda: aro(True),
       'marco_azulejo': marco_azulejo, 'marco_laton': marco_laton, 'nogal': nogal, 'laton': laton, 'cartel': cartel, 'carta': carta, 'tira': tira, 'etiqueta': etiqueta, 'libro': libro, 'libro_v': lambda: libro(True),
       'llaves': llaves, 'barra': barra, 'gancho': gancho, 'muro': lambda: fachada('muro'), 'muro_v': lambda: fachada('muro_v'), 'muro_l': lambda: fachada('muro_l'), 'visor': visor, 'tramos': tramos, 'ganzua': ganzua, 'cal': cal, 'cal_v': lambda: cal('cal_v')}

p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'OPTIX'
p.get_devices()
for d in p.devices:
    d.use = d.type == 'OPTIX'
os.makedirs(OUT, exist_ok=True)
for n in (list(ALL) if NAMES == 'all' else NAMES.split(',')):
    t = time.time()
    try:
        ALL[n]()
        print('PIECE', n, round(time.time() - t, 1), 's', flush=True)
    except Exception as e:                       # one bad piece must not lose the rest
        import traceback
        traceback.print_exc()
        print('FAILED', n, e, flush=True)
