# Small helpers for Blender scenes written in the game's axes (x left/right, y up, z towards the viewer).
import bpy, math, os, time
import numpy as np
from mathutils import Vector

D = bpy.data
B = lambda p: (np.asarray(p, float) @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]).astype(float))       # game -> Blender: (x, -z, y)


def start(w, h, spp=128, film=False, view='AgX', look=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    P = bpy.context.preferences.addons['cycles'].preferences
    P.compute_device_type = 'OPTIX'
    P.get_devices()
    for d in P.devices:
        d.use = d.type == 'OPTIX'
    S.render.engine, S.cycles.device, S.cycles.samples, S.cycles.use_denoising = 'CYCLES', 'GPU', spp, True
    S.cycles.max_bounces, S.cycles.sample_clamp_indirect = 6, 4
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100
    S.render.film_transparent = film
    S.view_settings.view_transform = view
    if look:
        S.view_settings.look = look
    return S


def bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def mat(name, c=(.5, .5, .5), rough=.6, metal=0., noise=0., scale=8., bump=0., tex=None, emit=None, sheen=0., coat=0., dirt=0., detail=6.):
    """A material: colour or picture, with blotches (noise), a grain in relief (bump) and dark in the hollows (dirt)."""
    m = D.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    b, N, L = bsdf(m), m.node_tree.nodes, m.node_tree.links
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rough, metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Sheen Weight'].default_value = sheen
    col = None
    if tex:
        t = N.new('ShaderNodeTexImage')
        t.image = D.images.load(tex, check_existing=True) if isinstance(tex, str) else tex
        col = t.outputs[0]
        if c != (.5, .5, .5):
            mx = N.new('ShaderNodeMix'); mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
            mx.inputs[0].default_value = 1
            L.new(col, mx.inputs[6]); mx.inputs[7].default_value = (*c, 1)
            col = mx.outputs[2]
    b.inputs['Base Color'].default_value = (*c, 1)
    if noise or bump:
        g = N.new('ShaderNodeTexCoord')
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = scale, detail, .6
        L.new(g.outputs['Object'], n.inputs['Vector'])
    if noise:
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .3, .7, 1 - noise, 1 + noise * .5
        L.new(n.outputs[0], r.inputs[0])
        mx = N.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'
        if col:
            L.new(col, mx.inputs[0])
        else:
            mx.inputs[0].default_value = c
        L.new(r.outputs[0], mx.inputs['Scale'])
        col = mx.outputs[0]
    if dirt:
        a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .06; a.samples = 6
        p = N.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = dirt
        L.new(a.outputs['AO'], p.inputs[0])
        mx = N.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'
        if col:
            L.new(col, mx.inputs[0])
        else:
            mx.inputs[0].default_value = c
        L.new(p.outputs[0], mx.inputs['Scale'])
        col = mx.outputs[0]
    if col:
        L.new(col, b.inputs['Base Color'])
    if bump:
        u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value, u.inputs['Distance'].default_value = min(1, bump), .01
        L.new(n.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*emit[:3], 1), emit[3]
    return m


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def mesh(name, p, f, m=None, uv=None, smooth=True, col=None):
    p, mixed = np.asarray(p, float), len({len(x) for x in f}) > 1 or len(f[0]) > 4 if isinstance(f, list) else False
    me = D.meshes.new(name)
    if mixed:
        me.from_pydata(B(p).tolist(), [], [[int(i) for i in x] for x in f])
    else:
        f = np.asarray(f)
        k = f.shape[1]
        me.vertices.add(len(p)); me.vertices.foreach_set('co', B(p).ravel().astype(np.float32))
        me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
        me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32))
        me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    if uv is not None:
        l = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', l)
        me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, np.float32)[l].ravel())
    if col is not None:
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    if m:
        me.materials.append(m)
    return link(D.objects.new(name, me))


def box(c, half, m=None, R=None, bevel=.0, name='box'):
    s = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * half
    R = np.eye(3) if R is None else np.asarray(R)
    o = mesh(name, s @ R.T + np.asarray(c, float), np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]), m, smooth=False)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = bevel, 3
    return o


def lathe(prof, m, at=(0, 0, 0), R=None, n=64, name='lathe', lobes=0, deep=0.):
    """prof: (radius, height) from the bottom up. lobes: gadroons round it."""
    a = np.arange(n) / n * 2 * math.pi
    p = np.array([[r * (1 + deep * abs(math.sin(lobes * t / 2)) if lobes else r) * math.cos(t) if not lobes else r * (1 + deep * abs(math.sin(lobes * t / 2))) * math.cos(t), y, (r * (1 + deep * abs(math.sin(lobes * t / 2))) if lobes else r) * math.sin(t)] for r, y in prof for t in a]) if lobes else np.array([[r * math.cos(t), y, r * math.sin(t)] for r, y in prof for t in a])
    f = np.array([[j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n] for j in range(len(prof) - 1) for i in range(n)])
    R = np.eye(3) if R is None else np.asarray(R)
    return mesh(name, p @ R.T + np.asarray(at, float), f, m)


def tube(pts, r, m, closed=False, name='tube', res=4, radii=None, kind='POLY'):
    c = D.curves.new(name, 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = '3D', r, res, True, 12
    s = c.splines.new(kind)
    pts = B(np.asarray(pts, float))
    if kind == 'BEZIER':
        s.bezier_points.add(len(pts) - 1)
        for i, (p, q) in enumerate(zip(s.bezier_points, pts)):
            p.co, p.handle_left_type, p.handle_right_type = q, 'AUTO', 'AUTO'
            if radii is not None:
                p.radius = radii[i]
    else:
        s.points.add(len(pts) - 1)
        for i, (p, q) in enumerate(zip(s.points, pts)):
            p.co = (*q, 1)
            if radii is not None:
                p.radius = radii[i]
    s.use_cyclic_u, s.use_smooth = closed, True
    if m:
        c.materials.append(m)
    return link(D.objects.new(name, c))


def text(s, m, at, R=None, size=.05, font=None, thick=.002, align='CENTER'):
    c = D.curves.new('t', 'FONT')
    c.body, c.size, c.extrude, c.align_x, c.align_y = s, size, thick, align, 'CENTER'
    if font:
        c.font = D.fonts.load(font, check_existing=True)
    c.materials.append(m)
    o = link(D.objects.new('t', c))
    from mathutils import Matrix
    R = np.eye(3) if R is None else np.asarray(R)
    G = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
    M = np.eye(4); M[:3, :3], M[:3, 3] = G @ R, B(at)                    # letters lie in the picture plane, facing +z
    o.matrix_world = Matrix(M.tolist())
    return o


def world(c, k=1.):
    S = bpy.context.scene
    w = D.worlds.new('w'); S.world = w
    if not w.node_tree:
        w.use_nodes = True
    n = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND')
    n.inputs[0].default_value, n.inputs[1].default_value = (*c, 1), k


def light(kind, at, to, watts, c=(1, 1, 1), size=.5, spot=60, blend=.5):
    l = D.lights.new('l', kind)
    l.energy, l.color = watts, c
    if kind == 'AREA':
        l.size = size
    elif kind == 'SUN':
        l.angle = size
    else:
        l.shadow_soft_size = size
    if kind == 'SPOT':
        l.spot_size, l.spot_blend = math.radians(spot), blend
    o = link(D.objects.new('l', l))
    a, b = Vector(B(at)), Vector(B(to))
    o.location, o.rotation_euler = a, (b - a).to_track_quat('-Z', 'Y').to_euler()
    return o


def camera(at, to, fov=None, ortho=None, shift=(0, 0)):
    c = D.cameras.new('c')
    if ortho:
        c.type, c.ortho_scale = 'ORTHO', ortho
    else:
        c.angle = math.radians(fov)
    c.shift_x, c.shift_y, c.clip_end = *shift, 200
    o = link(D.objects.new('c', c))
    a, b = Vector(B(at)), Vector(B(to))
    o.location, o.rotation_euler = a, (b - a).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def render(path):
    S = bpy.context.scene
    S.render.filepath, S.render.image_settings.file_format = path, 'PNG'
    bpy.ops.render.render(write_still=True)
    print('render', path, flush=True)


def subdiv(o, n=2):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n
    return o


def cloth(nu, nv, at, solids, m, pins=None, frames=60, mass=.35, stiff=12, bend=.6, gap=.006, thick=.004, sub=2, friction=8, wind=None, seed=0, selfc=False):
    """A sheet at(u, v) -> point that falls over the solids and stays there. pins: f(u, v) -> 0..1."""
    S = bpy.context.scene
    p = np.array([at(i / (nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)], float)
    p += np.random.default_rng(seed).normal(0, .0015, p.shape)
    i = (np.arange(nu - 1)[None] + np.arange(nv - 1)[:, None] * nu).ravel()
    uv = np.array([(i / (nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)])
    o = mesh('cloth', p, np.c_[i, i + 1, i + nu + 1, i + nu], m, uv)
    for b in solids:
        if 'c' not in b.modifiers:
            b.modifiers.new('c', 'COLLISION')
            b.collision.thickness_outer, b.collision.cloth_friction = gap, friction
    c = o.modifiers.new('cl', 'CLOTH')
    s, q = c.settings, c.collision_settings
    s.quality, s.mass, s.tension_stiffness, s.compression_stiffness, s.shear_stiffness, s.bending_stiffness, s.air_damping = 5, mass, stiff, stiff, stiff / 2, bend, 2
    q.use_collision, q.collision_quality, q.distance_min, q.use_self_collision, q.self_distance_min = True, 2, gap, selfc, .004
    if pins:
        g = o.vertex_groups.new(name='pin')
        for k, (u, v) in enumerate(uv):
            w = pins(u, v)
            if w > 0:
                g.add([k], float(w), 'REPLACE')
        s.vertex_group_mass = 'pin'
    S.frame_start, S.frame_end, c.point_cache.frame_end = 1, frames, frames
    t0 = time.time()
    hid = [x for x in S.objects if x is not o and x not in solids and not x.hide_viewport]
    for x in hid:                                                             # nothing else is worked out at every step
        x.hide_viewport = True
    for f in range(1, frames + 1):
        S.frame_set(f)
    print(f'cloth {nu}x{nv}: {time.time() - t0:.0f}s', flush=True)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    r = np.zeros(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', r); r = r.reshape(-1, 3)
    for x in hid:
        x.hide_viewport = False
    o.modifiers.remove(c)
    o.data.vertices.foreach_set('co', r.ravel()); o.data.update()
    if thick:
        t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = thick
    return subdiv(o, sub) if sub else o
