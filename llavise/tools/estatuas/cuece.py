# From the high models to what the game loads: few triangles, one unwrapped skin for all the parts, and the detail baked into pictures.
#   blender -b --factory-startup -P cuece.py -- <high folder> <name> <out> [size=1024] [scale=1.6] [triangles: body,head,arm]
# Writes <out>/<name>/{meta.json, <part>_{pos,nrm,uv,idx}.bin, normal.png, color.png, luz.png}; mete.mjs makes the glb of them.
# color: old white stone with its dirt in the hollows, streaks of rain and lichen. luz: the light the stone carries painted on it, warm from the braziers
# below and in front, cold from above and behind, so that a statue reads from across the water however few lamps the game can light.
import bpy, sys, os, math, json, time
import numpy as np
import openvdb as vdb

A = sys.argv[sys.argv.index('--') + 1:]
SRC, NAME, OUT = A[:3]
SIZE = int(A[3]) if len(A) > 3 else 1024
SCALE = float(A[4]) if len(A) > 4 else 1.6
PARTS = [p for p in ('cuerpo', 'cabeza', 'brazo') if os.path.exists(f'{SRC}/{NAME}_{p}.npz')]
TRIS = dict(zip(PARTS, map(int, A[5].split(',')))) if len(A) > 5 else dict(cuerpo=7600, cabeza=5200, brazo=1700)
DENSE = dict(cuerpo=1., cabeza=1.75, brazo=1.15)          # how much more picture a part gets for its size
D = f'{OUT}/{NAME}'
os.makedirs(D, exist_ok=True)
T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
P = bpy.context.preferences.addons['cycles'].preferences
P.compute_device_type = 'OPTIX'
P.get_devices()
for d in P.devices:
    d.use = d.type == 'OPTIX'
S.render.engine, S.cycles.device = 'CYCLES', 'GPU'
S.view_settings.view_transform = 'Standard'
C = bpy.context


def mesh(name, p, f):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(p)); me.vertices.foreach_set('co', np.c_[p[:, 0], -p[:, 2], p[:, 1]].ravel().astype(np.float32))
    me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me)
    S.collection.objects.link(o)
    return o


def only(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for x in o:
        x.select_set(True)
    C.view_layer.objects.active = o[-1]


# ---------------------------------------------------------------- stone
def stone(light):
    m = bpy.data.materials.new('luz' if light else 'piedra')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    for n in list(N):
        if n != out:
            N.remove(n)
    new = lambda t, **k: (lambda n: ([setattr(n, a, v) for a, v in k.items()], n)[1])(N.new('ShaderNode' + t))
    inp = lambda n, i, v: L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v)

    def math_(op, a, b=0., c=0.):
        n = new('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            inp(n, i, v)
        return n.outputs[0]

    def ramp(v, a, b):
        n = new('MapRange', interpolation_type='SMOOTHSTEP')
        inp(n, 0, v); inp(n, 1, a); inp(n, 2, b)
        return n.outputs[0]

    def mixc(f, a, b):
        n = new('Mix', data_type='RGBA')
        n.inputs[0].default_value = 0
        for i, v in ((0, f), (6, a), (7, b)):
            inp(n, i, v if hasattr(v, 'links') or i == 0 else (*v, 1))
        return n.outputs[2]
    geo, pos = new('NewGeometry'), new('NewGeometry').outputs['Position']

    def noise(scale, stretch=(1, 1, 1), detail=4., rough=.55):
        mp = new('Mapping')
        inp(mp, 0, pos)
        mp.inputs['Scale'].default_value = stretch
        n = new('TexNoise')
        inp(n, 'Vector', mp.outputs[0]); inp(n, 'Scale', scale); inp(n, 'Detail', detail); inp(n, 'Roughness', rough)
        return n.outputs[0]
    sep = new('SeparateXYZ')
    inp(sep, 0, geo.outputs['Normal'])
    up = sep.outputs[2]
    ao = new('AmbientOcclusion', samples=24)
    ao.inputs['Distance'].default_value = .055
    wide = new('AmbientOcclusion', samples=16)
    wide.inputs['Distance'].default_value = .30
    a, w = ao.outputs['AO'], wide.outputs['AO']
    c = mixc(ramp(noise(5.), .35, .65), (.60, .55, .45), (.72, .68, .59))
    c = mixc(math_('MULTIPLY', ramp(noise(40.), .45, .7), .35), c, (.50, .46, .38))
    streak = math_('MULTIPLY', ramp(noise(16., (1, 1, .09), 5.), .50, .68), ramp(up, .75, .1))                    # rain
    c = mixc(math_('MULTIPLY', streak, .62), c, (.235, .225, .195))
    c = mixc(math_('MULTIPLY', math_('SUBTRACT', 1, ramp(a, .30, .92)), .88), c, (.135, .122, .098))                 # dirt in the hollows
    c = mixc(math_('MULTIPLY', math_('SUBTRACT', 1, ramp(w, .15, .75)), .40), c, (.18, .175, .15))
    worn = math_('MULTIPLY', ramp(up, .30, .85), ramp(a, .75, .98))
    c = mixc(math_('MULTIPLY', worn, .50), c, (.86, .84, .77))                                                       # washed by the rain
    lich = math_('MULTIPLY', ramp(noise(9., (1, 1, 1), 7., .7), .57, .63), ramp(up, -.15, .5))
    c = mixc(math_('MULTIPLY', lich, .75), c, (.43, .42, .25))
    lich2 = math_('MULTIPLY', ramp(noise(21., (1, 1, 1), 6., .7), .635, .67), ramp(up, -.3, .4))
    c = mixc(math_('MULTIPLY', lich2, .8), c, (.66, .47, .17))
    if light:
        b = new('BsdfDiffuse')
        inp(b, 0, c)
        L.new(b.outputs[0], out.inputs[0])
    else:
        e = new('Emission')
        inp(e, 0, c)
        L.new(e.outputs[0], out.inputs[0])
    return m


# ---------------------------------------------------------------- the body under the light model
CLOSE = dict(cuerpo=.007, cabeza=.004, brazo=.003)        # metres: folds and gaps narrower than twice this are closed; the bake paints them back
VOX = dict(cuerpo=.003, cabeza=.002, brazo=.002)


def islands(f, n):
    """For each point, the lowest number of a point joined to it."""
    r = np.arange(n)
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
    while True:
        a, b = r[e[:, 0]], r[e[:, 1]]
        m = a != b
        if not m.any():
            return r
        lo, hi = np.minimum(a[m], b[m]), np.maximum(a[m], b[m])
        np.minimum.at(r, hi, lo)
        while True:
            q = r[r]
            if (q == r).all():
                break
            r = q


def body(p, f, r, h):
    """The sculpture swollen by r and shrunk by r again: no folds, nothing inside. Cutting the sculpture itself leaves broken facets in every fold."""
    X = vdb.createLinearTransform(voxelSize=h)
    for iso in (r, -r):
        G = vdb.FloatGrid.createLevelSetFromPolygons(p.astype(np.float32), triangles=f.astype(np.uint32), transform=X, halfWidth=r / h + 3)
        p, t, q = G.convertToPolygons(iso, 0.)
        f = np.concatenate([t.reshape(-1, 3), q[:, [0, 1, 2]], q[:, [0, 2, 3]]]).astype(np.int64)
        vol = np.einsum('ij,ij->i', p[f[:, 0]], np.cross(p[f[:, 1]], p[f[:, 2]]))
        if vol.sum() < 0:
            f = f[:, ::-1].copy(); vol = -vol
        k = islands(f, len(p))[f[:, 0]]                                                   # walls of closed hollows face inwards: out with them, and with crumbs
        v = np.bincount(k, vol, len(p))
        f = f[v[k] > v.max() * 1e-3]
        u, j = np.unique(f, return_inverse=True)
        p, f = p[u], j.reshape(-1, 3)
    return p.astype(np.float64), f


# ---------------------------------------------------------------- load, cut down, unwrap
high, low = {}, {}
for k in PARTS:
    z = np.load(f'{SRC}/{NAME}_{k}.npz')
    high[k] = mesh('hi_' + k, z['p'], z['f'])
    bp, bf = body(z['p'], z['f'], CLOSE[k], VOX[k])
    o = mesh('lo_' + k, bp, bf)
    only(o)
    if len(bf) > 500000:                                                                  # in two goes: the first one evens the grid
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 240000 / len(bf); bpy.ops.object.modifier_apply(modifier='d')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio, m.use_collapse_triangulate = TRIS[k] / len(o.data.polygons), True
    bpy.ops.object.modifier_apply(modifier='d')
    low[k] = o
    say(k, len(z['f']), '->', len(bf), '->', len(o.data.polygons))
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data)                                                  # nobody sees the bottom of the plinth
    bmesh.ops.delete(b, geom=[t for t in b.faces if t.normal.z < -.9 and max(v.co.z for v in t.verts) < -.060], context='FACES')
    b.to_mesh(o.data); b.free()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(68), keep_sharp_edges=False)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(78), island_margin=0., area_weight=.6, correct_aspect=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    # texels in proportion to the surface, the head more
    me = o.data
    uv = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv)
    q = uv.reshape(-1, 3, 2)
    a = np.abs(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])).sum() / 2
    s = np.zeros(len(me.polygons), np.float32); me.polygons.foreach_get('area', s)
    uv *= math.sqrt(s.sum() / a) * DENSE[k] * .25
    me.uv_layers[0].data.foreach_set('uv', uv)
only(*low.values())
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0022, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
say('unwrapped')

# ---------------------------------------------------------------- bake
S.render.bake.use_selected_to_active, S.render.bake.cage_extrusion, S.render.bake.max_ray_distance = True, .014, .045
S.render.bake.margin, S.render.bake.margin_type, S.render.bake.use_clear = 0, 'EXTEND', False
IM = {k: bpy.data.images.new(k, SIZE, SIZE, alpha=False, float_buffer=k != 'normal') for k in ('normal', 'hit', 'color', 'luz')}
IM['normal'].colorspace_settings.name = 'Non-Color'
IM['normal'].generated_color = (.5, .5, 1, 1)
stoneC, stoneL = stone(False), stone(True)
mt = bpy.data.materials.new('low'); mt.use_nodes = True
tex = mt.node_tree.nodes.new('ShaderNodeTexImage'); mt.node_tree.nodes.active = tex
for o in low.values():
    o.data.materials.clear(); o.data.materials.append(mt)
wo = bpy.data.worlds.new('w'); S.world = wo; wo.use_nodes = True
bg = next(n for n in wo.node_tree.nodes if n.type == 'BACKGROUND')


def lights():
    from mathutils import Vector
    # (towards the light, colour, watts, size): two braziers in front and below, the glow of the feast behind, the shaft from above
    for d, c, e, a in (((-.55, .62, -.62), (1, .56, .24), 2.6, .25), ((.62, .60, -.55), (1, .60, .28), 2.0, .25), ((.5, -.8, -.25), (1, .55, .3), .55, .5), ((-.35, -.35, .9), (.42, .58, 1), 1.15, .12)):
        l = bpy.data.lights.new('l', 'SUN'); l.energy, l.angle, l.color = e, a, c
        o = bpy.data.objects.new('l', l); S.collection.objects.link(o)
        o.rotation_euler = Vector((-d[0], d[1], d[2])).to_track_quat('Z', 'Y').to_euler() if False else Vector((d[0], -d[1], d[2])).to_track_quat('Z', 'Y').to_euler()


def pixels(im):
    x = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(x)
    return x.reshape(SIZE, SIZE, 4)


def heal(x, ok, n=48):
    """Paints the pixels that the bake missed, and the empty ones between the pieces, from their neighbours."""
    x = np.where(ok[..., None], x, 0.)
    w = ok.astype(np.float32)
    for _ in range(n):
        a, b = np.zeros_like(x), np.zeros_like(w)
        for ax in (0, 1):
            for d in (1, -1):
                a += np.roll(x, d, ax); b += np.roll(w, d, ax)
        new = (w == 0) & (b > 0)
        if not new.any():
            break
        x[new] = a[new] / b[new][:, None]; w[new] = 1
    x[w == 0] = x[ok].mean(0)
    return x


white = bpy.data.materials.new('white'); white.use_nodes = True
_n = white.node_tree.nodes; _e = _n.new('ShaderNodeEmission'); _e.inputs[0].default_value = (1, 1, 1, 1)
white.node_tree.links.new(_e.outputs[0], next(n for n in _n if n.type == 'OUTPUT_MATERIAL').inputs[0])
ok = None
for pas in ('normal', 'hit', 'color', 'luz'):
    tex.image = IM[pas]
    S.cycles.samples = {'normal': 8, 'hit': 1, 'color': 48, 'luz': 128}[pas]
    if pas == 'luz':
        lights()
        bg.inputs[0].default_value, bg.inputs[1].default_value = (.10, .14, .30, 1), .55
    for k in PARTS:
        high[k].data.materials.clear(); high[k].data.materials.append(stoneL if pas == 'luz' else white if pas == 'hit' else stoneC)
    for o in low.values():
        o.hide_render = True
    for k in PARTS:
        for j in PARTS:                                                                  # the arm and the head shade the body only softly: they will move
            high[j].hide_render = pas == 'normal' and j != k
        low[k].hide_render = False
        only(high[k], low[k])
        if pas == 'normal':
            bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
        elif pas in ('hit', 'color'):
            bpy.ops.object.bake(type='EMIT')
        else:
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'})
        low[k].hide_render = True
    if pas == 'normal':
        continue
    if pas == 'hit':                                                                     # good where a ray met the sculpture from outside
        nor, hit = pixels(IM['normal']), pixels(IM['hit'])[..., 0] > .5
        ok = hit & (nor[..., 2] > .55)
        say('baked', round(float(ok.sum() / max(1, hit.sum())), 4), 'of the painted pixels are good')
        x, name = heal(nor[..., :3], ok), 'normal'
        x = x * 2 - 1
        x = x / np.maximum(np.linalg.norm(x, axis=2, keepdims=True), 1e-6) * .5 + .5
    else:
        x, name = heal(pixels(IM[pas])[..., :3], ok), pas
        if pas == 'luz':                                                                 # soft shoulder
            x = np.clip(1 - np.exp(-x * 1.25), 0, 1)
        x = np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
    g = bpy.data.images.new(name + '8', SIZE, SIZE, alpha=False)
    if name == 'normal':
        g.colorspace_settings.name = 'Non-Color'
    g.pixels.foreach_set(np.dstack([np.clip(x, 0, 1), np.ones((SIZE, SIZE))]).astype(np.float32).ravel())
    g.filepath_raw, g.file_format = f'{os.path.abspath(D)}/{name}.png', 'PNG'
    g.save()
    say(pas)

# ---------------------------------------------------------------- arrays for mete.mjs: corners shared where point, normal and place in the picture are the same
piv = np.load(f'{SRC}/{NAME}_pivots.npz')
meta = dict(name=NAME, scale=SCALE, parts={})
for k in PARTS:
    me = low[k].data
    n = len(me.loops)
    vi, co, no, uv = np.zeros(n, np.int32), np.zeros(len(me.vertices) * 3, np.float32), np.zeros(n * 3, np.float32), np.zeros(n * 2, np.float32)
    me.loops.foreach_get('vertex_index', vi); me.vertices.foreach_get('co', co); me.corner_normals.foreach_get('vector', no); me.uv_layers[0].data.foreach_get('uv', uv)
    co, no, uv = co.reshape(-1, 3)[vi], no.reshape(-1, 3), uv.reshape(-1, 2)
    p, no = np.c_[co[:, 0], co[:, 2], -co[:, 1]], np.c_[no[:, 0], no[:, 2], -no[:, 1]]
    c = piv[k]
    p = (p - c) * SCALE
    key = np.round(np.c_[p * 1e4, no * 200, uv * 8192]).astype(np.int64)
    _, i, j = np.unique(key, axis=0, return_index=True, return_inverse=True)
    for q, a in (('pos', p[i]), ('nrm', no[i]), ('uv', np.c_[uv[i][:, 0], 1 - uv[i][:, 1]])):
        a.astype(np.float32).tofile(f'{D}/{k}_{q}.bin')
    j.reshape(-1).astype(np.uint32).tofile(f'{D}/{k}_idx.bin')
    meta['parts'][k] = dict(at=(c * SCALE).tolist(), tris=n // 3, points=len(i))
meta['face'] = (piv['cara'] * SCALE).tolist()
json.dump(meta, open(f'{D}/meta.json', 'w'))
say('done', meta)
