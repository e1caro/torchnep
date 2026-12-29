# The kitchen: helpers with which the dishes and the shop goods of Llavisé are sculpted in Blender and baked down to one small mesh each.
#   Piece   a dense mesh with a painted (procedural) material, and the number of triangles it may keep in the game
#   serve(name, pieces)   low meshes, one UV sheet, bakes (colour, roughness, normals from the dense meshes; occlusion of the whole plate), <name>.glb + three PNG,
#                         a close-up and a cut-out picture for the menus. tools/tiendas/pack.mjs makes the file the game loads.
# Everything here is made of noise and arithmetic: no photograph, no scan. Metres, Z up; the table is z = 0.
import bpy, bmesh, sys, os, math, random, time
import numpy as np
from mathutils import Vector, Matrix, noise, Euler
PI, TAU = math.pi, math.tau
sin, cos = math.sin, math.cos
SM = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, (x - a) / (b - a))))
lerp = lambda a, b, t: a + (b - a) * t

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for k in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = k; p.get_devices(); break
        except Exception: pass
    for d in p.devices: d.use = d.type != 'CPU'
    sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 0.05
    return sc

# ------------------------------------------------------------------ painting: a short way to write node materials
def rgb(h):
    if not isinstance(h, str): return tuple(h) + (1,) * (4 - len(h))
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v) + (1,)
class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.em = s.t.nodes.new('ShaderNodeEmission'); s.bs = s.t.nodes.new('ShaderNodeBsdfPrincipled'); s._rest = None
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if v is None: return
        if isinstance(v, bpy.types.NodeSocket): s.link(v, sock)
        elif sock.type == 'RGBA': sock.default_value = rgb(v)
        else: sock.default_value = v
    def attr(s, name, kind='Vector'):
        n = s.t.nodes.new('ShaderNodeAttribute'); n.attribute_name = name; return n.outputs[kind]
    @property
    def rest(s):
        if s._rest is None: s._rest = s.attr('rest')
        return s._rest
    @property
    def k(s): return s.attr('k', 'Fac')
    def map(s, v=None, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0)):
        n = s.t.nodes.new('ShaderNodeMapping'); s.put(n.inputs['Vector'], v or s.rest); n.inputs['Scale'].default_value = scale; n.inputs['Location'].default_value = loc; n.inputs['Rotation'].default_value = rot; return n.outputs[0]
    def noise(s, scale, detail=5, rough=0.55, v=None, dist=0, col=False):
        n = s.t.nodes.new('ShaderNodeTexNoise'); s.put(n.inputs['Vector'], v or s.rest); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; return n.outputs['Color' if col else 0]
    def voro(s, scale, v=None, feat='F1', out='Distance', rand=1, smooth=None):
        n = s.t.nodes.new('ShaderNodeTexVoronoi'); n.feature = feat; s.put(n.inputs['Vector'], v or s.rest); n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = rand
        if smooth is not None and 'Smoothness' in n.inputs: n.inputs['Smoothness'].default_value = smooth
        return n.outputs[out]
    def wave(s, scale, v=None, dist=2, detail=3, kind='BANDS', dir='X'):
        n = s.t.nodes.new('ShaderNodeTexWave'); n.wave_type = kind
        if kind == 'BANDS': n.bands_direction = dir
        s.put(n.inputs['Vector'], v or s.rest); n.inputs['Scale'].default_value = scale; n.inputs['Distortion'].default_value = dist; n.inputs['Detail'].default_value = detail; return n.outputs[1]
    def ramp(s, f, stops, ease=False):
        n = s.t.nodes.new('ShaderNodeValToRGB'); s.put(n.inputs[0], f); e = n.color_ramp.elements; n.color_ramp.interpolation = 'EASE' if ease else 'LINEAR'
        while len(e) < len(stops): e.new(0.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = rgb(c) if isinstance(c, str) else (c, c, c, 1) if not isinstance(c, (tuple, list)) else rgb(c)
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; n.clamp_factor = True; I = [i for i in n.inputs if i.type == 'RGBA']; s.put(n.inputs[0], f); s.put(I[0], a); s.put(I[1], b); return [o for o in n.outputs if o.type == 'RGBA'][0]
    def f(s, op, a, b=None, c=None, clamp=False):
        n = s.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; s.put(n.inputs[0], a); s.put(n.inputs[1], b); s.put(n.inputs[2], c) if c is not None else None; return n.outputs[0]
    def add(s, *a):
        r = a[0]
        for b in a[1:]: r = s.f('ADD', r, b)
        return r
    def mul(s, *a):
        r = a[0]
        for b in a[1:]: r = s.f('MULTIPLY', r, b)
        return r
    def step(s, f, a, b): return s.ramp(f, [(min(a, b), 0.0 if a < b else 1.0), (max(a, b), 1.0 if a < b else 0.0)], True)
    def xyz(s, v=None):
        n = s.t.nodes.new('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v or s.rest); return n.outputs[0], n.outputs[1], n.outputs[2]
    def vec(s, x, y, z):
        n = s.t.nodes.new('ShaderNodeCombineXYZ'); s.put(n.inputs[0], x); s.put(n.inputs[1], y); s.put(n.inputs[2], z); return n.outputs[0]
    def polar(s, v=None): x, y, z = s.xyz(v); return s.f('SQRT', s.add(s.mul(x, x), s.mul(y, y))), s.f('ARCTAN2', y, x)
    def done(s, col, rough=0.5, height=None, depth=0.0006, metal=0.0):
        """col: colour; rough: 0..1; height 0..1 raised by depth metres."""
        s.col, s.rough, s.metal = col, rough, metal
        if height is not None:
            b = s.t.nodes.new('ShaderNodeBump'); s.put(b.inputs['Height'], height); b.inputs['Distance'].default_value = depth; b.inputs['Strength'].default_value = 1; s.link(b.outputs[0], s.bs.inputs['Normal'])
        s.put(s.bs.inputs['Base Color'], col); s.put(s.bs.inputs['Roughness'], rough); s.show('bsdf'); return s
    def show(s, what):
        for l in list(s.out.inputs[0].links): s.t.links.remove(l)
        if what == 'bsdf': s.link(s.bs.outputs[0], s.out.inputs[0]); return
        for l in list(s.em.inputs[0].links): s.t.links.remove(l)
        v = {'col': s.col, 'orm': s.rough, 'metal': s.metal}[what]
        if isinstance(v, bpy.types.NodeSocket): s.link(v, s.em.inputs[0])
        else: s.em.inputs[0].default_value = rgb(v) if isinstance(v, str) else (v, v, v, 1) if not isinstance(v, (tuple, list)) else rgb(v)
        s.link(s.em.outputs[0], s.out.inputs[0])

# ------------------------------------------------------------------ modelling
def mesh(name, V, F, k=None, rest=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.update(); n = len(me.vertices)
    bm = bmesh.new(); bm.from_mesh(me)
    if not any(e.is_boundary for e in bm.edges): bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me)      # closed things look outwards
    bm.free(); me.update()
    co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); a = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', co if rest is None else np.asarray(rest, 'f').ravel())
    b = me.attributes.new('k', 'FLOAT', 'POINT'); b.data.foreach_set('value', np.zeros(n, 'f') if k is None else np.asarray(k, 'f'))
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def ico(sub=5):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return V, F
def cube(n):
    """A cube of side 2 cut into n x n x n, welded."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n - 1, use_grid_fill=True); V = np.array([v.co[:] for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return V, F
def grid(nx, ny):
    V = np.array([(i / nx * 2 - 1, j / ny * 2 - 1, 0) for j in range(ny + 1) for i in range(nx + 1)], float); F = [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(ny) for i in range(nx)]; return V, F
def fb(p, f=1.0, o=4, seed=0): return noise.fractal(Vector((p[0] * f + seed * 7.13, p[1] * f - seed * 3.7, p[2] * f + seed * 1.9)), 1.0, 2.0, o)
def lathe(prof, seg=96, wob=0.0, seed=0):
    """prof: [(r, z)] from the axis below, round and back to the axis."""
    V, F = [], []; n = len(prof)
    for i in range(seg):
        a = i / seg * TAU
        for r, z in prof: q = 1 + wob * fb((cos(a), sin(a), z * 20), 0.8, 2, seed); V.append((r * q * cos(a), r * q * sin(a), z))
    for i in range(seg):
        for j in range(n - 1):
            a, b, c, d = i * n + j, ((i + 1) % seg) * n + j, ((i + 1) % seg) * n + j + 1, i * n + j + 1
            if prof[j][0] == 0: F.append((a, c, d))
            elif prof[j + 1][0] == 0: F.append((a, b, d))
            else: F.append((a, b, c, d))
    return np.array(V), F
def curve(P, n):
    """A smooth line through the points P, n steps."""
    P = [Vector(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; m = len(P) - 1
    for i in range(n + 1):
        t = i / n * m; j = min(m - 1, int(t)); u = t - j; a, b, c, d = Q[j:j + 4]; out.append(0.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return out
def tube(P, r, seg=8, n=16, flat=1.0, cap=True):
    """r: a number or a function of 0..1 along the line. flat: height against width."""
    C = curve(P, n); V, F = [], []; up = Vector((0, 0, 1)); R = r if callable(r) else (lambda t: r)
    for i, c in enumerate(C):
        d = (C[min(n, i + 1)] - C[max(0, i - 1)]).normalized(); s = d.cross(up); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(d)
        for j in range(seg): a = j / seg * TAU; V.append(c + s * cos(a) * R(i / n) + u * sin(a) * R(i / n) * flat)
    for i in range(n):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    if cap: F += [tuple(range(seg))[::-1], tuple(n * seg + j for j in range(seg))]
    return np.array([v[:] for v in V]), F

class Piece:
    """o: the dense mesh in its place; tris: what is left of it in the game; node: which part of the dish it belongs to, vA_B = seen from A bites eaten until B."""
    def __init__(s, o, mat, tris, node='v0_9', cage=None):
        s.o, s.tris, s.node, s.cage, s.hoja = o, tris, node, cage, None   # hoja: n leaves of n faces share one chart of the picture (else each would get half a pixel)
        if mat is not None:
            o.data.materials.clear()
            for m in (mat if isinstance(mat, (list, tuple)) else [mat]): o.data.materials.append(m.m)
        s.mats = mat if isinstance(mat, (list, tuple)) else [mat]
def at(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    s = scale if isinstance(scale, (tuple, list)) else (scale,) * 3; o.data.transform(Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(s))); o.data.update(); return o
def dup(o):
    q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); return q
def pick(*obs):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def apply(o, kind, **k):
    m = o.modifiers.new('m', kind)
    for a, v in k.items(): setattr(m, a, v)
    pick(o); bpy.ops.object.modifier_apply(modifier='m'); return o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def join(obs, name):
    q = [dup(o) for o in obs]; pick(*q); bpy.ops.object.join() if len(q) > 1 else None; r = bpy.context.view_layer.objects.active; r.name = name; return r
def volume(o):
    bm = bmesh.new(); bm.from_mesh(o.data); v = abs(bm.calc_volume(signed=True)); bm.free(); return v
def bite(o, at_, r, n=7, seed=1, mat=None, arc=2.4, yaw=0.0, tall=3.0):
    """Teeth: a scallop of n round-nosed cutters taken out of o. mat: the material of the inside."""
    R = random.Random(seed); cut = []
    V, F = ico(3)
    for i in range(n):
        a = yaw + (i / (n - 1) - 0.5) * arc; q = r * 0.36 * R.uniform(0.9, 1.12); W = V.copy(); W[:, 2] *= tall; c = mesh('c', W * q + np.array([at_[0] + cos(a) * r * 0.72, at_[1] + sin(a) * r * 0.72, at_[2]]), F); cut.append(c)
    W = V.copy(); W[:, 2] *= tall * 0.36 / 0.8; cut.append(mesh('c', W * r * 0.8 + np.array(at_), F)); far = V.copy(); far[:, 2] *= tall * 0.36 / 1.0; cut.append(mesh('c', far * r * 1.0 - np.array([cos(yaw) * r * 0.55, sin(yaw) * r * 0.55, 0]) + np.array(at_), F))
    for c in cut:
        if mat is not None: c.data.materials.append(mat.m)
        keep, full, last = o.data.copy(), volume(o), None
        for solver, nudge in (('MANIFOLD', 0), ('EXACT', 0), ('MANIFOLD', 0.0004), ('EXACT', 0.0007)):      # a solver now and then loses the whole piece: look, and try again
            if nudge: c.data.transform(Matrix.Translation((nudge, nudge * 0.7, nudge * 0.3)))
            m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = solver
            if hasattr(m, 'material_mode'): m.material_mode = 'TRANSFER'
            pick(o)
            try: bpy.ops.object.modifier_apply(modifier='b')
            except RuntimeError: o.modifiers.remove(m); continue      # this solver will not take an open mesh
            v = volume(o)
            if 0.45 * full < v < 1.02 * full or (last is not None and abs(v - last) < 0.04 * full and v < full): break
            last = v; o.data = keep.copy()
        bpy.data.objects.remove(c, do_unlink=True)
    a = o.data.attributes['rest']; co = np.empty(len(o.data.vertices) * 3, 'f'); return o

# ------------------------------------------------------------------ the oven
def image(name, px, data=True):
    i = bpy.data.images.new(name, px, px, alpha=False, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; return i
def pixels(i): a = np.empty(i.size[0] * i.size[1] * 4, 'f'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)
def save(path, a, srgb=False, size=None):
    a = np.clip(a[..., :3], 0, 1)
    if srgb: a = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-8), 1 / 2.4) - 0.055)
    if size and size != a.shape[0]: k = a.shape[0] // size; a = a.reshape(size, k, size, k, 3).mean((1, 3))
    h, w = a.shape[:2]; i = bpy.data.images.new('s', w, h, alpha=False); i.colorspace_settings.name = 'Non-Color'; b = np.ones((h, w, 4), 'f'); b[..., :3] = a; i.pixels.foreach_set(b.ravel()); i.filepath_raw = path; i.file_format = 'PNG'; i.save(); bpy.data.images.remove(i)
def serve(name, pieces, out, px=1024, npx=None, opx=512, ao=0.8, aodist=0.05, thumb=(52, 0.0, 1.0), warm=(0.78, 1.0, 1.12), views=None, scale_uv=None, lodtris=800):
    sc = bpy.context.scene; t0 = time.time(); npx = npx or px; os.makedirs(out, exist_ok=True); low = []
    for i, p in enumerate(pieces):
        q = dup(p.o); q.name = f'low{i}'; n = tris(q)
        if p.tris and n > p.tris: apply(q, 'TRIANGULATE'); apply(q, 'DECIMATE', ratio=p.tris / n)
        q.data.shade_smooth(); q.data.uv_layers.new(name='UVMap') if not q.data.uv_layers else None; low.append(q)
    bpy.ops.object.select_all(action='DESELECT'); pick(*low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.002, area_weight=0.2); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    if scale_uv:
        for p, q in zip(pieces, low):
            s = scale_uv(p)
            if s != 1: d = q.data.uv_layers.active.data; a = np.empty(len(d) * 2, 'f'); d.foreach_get('uv', a); d.foreach_set('uv', a * s)
    for p, q in zip(pieces, low):
        if not p.hoja: continue
        me = q.data; uv = me.uv_layers.active.data; o0 = next(l for a, l in zip(pieces, low) if not a.hoja and len(l.data.polygons) > 20).data; k = 4 * math.sqrt(sum(abs(sum((o0.uv_layers.active.data[f.loop_indices[i]].uv - o0.uv_layers.active.data[f.loop_indices[0]].uv).cross(o0.uv_layers.active.data[f.loop_indices[i + 1]].uv - o0.uv_layers.active.data[f.loop_indices[0]].uv) for i in range(1, f.loop_total - 1))) / 2 for f in o0.polygons) / sum(f.area for f in o0.polygons))
        for f in me.polygons:
            for c, l in enumerate(f.loop_indices): t = f.index % p.hoja; uv[l].uv = ((0, .5, 1, .5)[c] * 0.017 * k, (t * 1.2 + (.5, 1, .5, 0)[c]) * 0.0035 * k)
    pick(*low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.004, rotate=True, merge_overlap=any(p.hoja for p in pieces)); bpy.ops.object.mode_set(mode='OBJECT')
    # dense and light meshes set apart, piece from piece, so that no ray finds its neighbour
    H, L = [], []
    for i, (p, q) in enumerate(zip(pieces, low)):
        d = Vector(((i % 12) * 1.0, (i // 12) * 1.0, 0)); a, b = dup(p.o), dup(q); a.data.transform(Matrix.Translation(d)); b.data.transform(Matrix.Translation(d)); H.append(a); L.append(b)
    hi, lo = join(H, 'hi'), join(L, 'lo'); whole = join(low, 'whole')
    for o in H + L: bpy.data.objects.remove(o, do_unlink=True)
    target = bpy.data.materials.new('target'); target.use_nodes = True; node = target.node_tree.nodes.new('ShaderNodeTexImage'); target.node_tree.nodes.active = node
    for o in (lo, whole): o.data.materials.clear(); o.data.materials.append(target); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), 'i'))
    mats = {m.m.name: m for p in pieces for m in p.mats}.values(); every = [o for o in bpy.data.objects if o.type == 'MESH']
    def bake(kind, size, src, dst, samples, **k):
        im = image(kind, size); node.image = im; sc.cycles.samples = samples
        for o in every: o.hide_render = o not in (src, dst)
        pick(*([src, dst] if src else [dst])); bpy.ops.object.bake(type=kind, use_selected_to_active=bool(src), cage_extrusion=0.0022, max_ray_distance=0.006, margin=8, margin_type='EXTEND', use_clear=True, **k); return pixels(im)
    for m in mats: m.show('col')
    col = bake('EMIT', px, hi, lo, 8)
    for m in mats: m.show('orm')
    ro = bake('EMIT', px, hi, lo, 4)
    for m in mats: m.show('metal')
    me = bake('EMIT', px, hi, lo, 1)
    for m in mats: m.show('bsdf')
    nor = bake('NORMAL', npx, hi, lo, 8, normal_space='TANGENT')
    # occlusion: each part among those that stand on the plate with it, mostly as it is when the rest has gone
    sc.world.light_settings.distance = aodist; groups = {}
    for p, q in zip(pieces, low): groups.setdefault(p.node, []).append(q)
    span = lambda n: tuple(int(v) for v in n[1:].split('_')) if n[0] in 'vr' and '_' in n else (0, 9)
    parts = {n: join(l, 'part_' + n) for n, l in groups.items()}
    for g in parts.values(): g.data.materials.clear(); g.data.materials.append(target); g.data.polygons.foreach_set('material_index', np.zeros(len(g.data.polygons), 'i'))
    def occlude(when):
        im = image('ao', px); im.pixels.foreach_set(np.ones(px * px * 4, 'f')); node.image = im; sc.cycles.samples = 64
        for n, g in parts.items():
            t = when(*span(n))
            for o in bpy.data.objects:
                if o.type == 'MESH': o.hide_render = True
            for m, q in parts.items(): a, b = span(m); q.hide_render = not (q is g or a <= t < b)
            pick(g); bpy.ops.object.bake(type='AO', margin=8, margin_type='EXTEND', use_clear=False)
        return pixels(im)[..., 0:1]
    last = max([span(n)[1] for n in parts if span(n)[1] < 9] or [1]); first = occlude(lambda a, b: a); later = occlude(lambda a, b: min(b, last) - 1) if len(parts) > 1 else first
    for g in parts.values(): bpy.data.objects.remove(g, do_unlink=True)
    o = np.clip((first * 0.35 + later * 0.65) * 1.12, 0, 1); shade = np.concatenate([np.power(np.maximum(o, 1e-3), ao * w) for w in warm], -1)
    save(f'{out}/{name}_c.png', col[..., :3] * shade, True); save(f'{out}/{name}_n.png', nor); orm = np.concatenate([np.repeat(np.repeat(o, 1, 0), 1, 1), ro[..., :1], me[..., :1]], -1); save(f'{out}/{name}_o.png', orm, False, opx)
    # the parts, by the bite at which they go
    mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def tx(s, cs): n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{out}/{name}_{s}.png', check_existing=False); n.image.colorspace_settings.name = cs; return n.outputs[0]
    nt.links.new(tx('c', 'sRGB'), bs.inputs['Base Color']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tx('o', 'Non-Color'), sp.inputs[0]); nt.links.new(sp.outputs[1], bs.inputs['Roughness']); nt.links.new(sp.outputs[2], bs.inputs['Metallic']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tx('n', 'Non-Color'), nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
    groups = {}
    for p, q in zip(pieces, low): groups.setdefault(p.node, []).append(q)
    final = []
    for n, l in groups.items():
        g = join(l, n); g.data.materials.clear(); g.data.materials.append(mat); g.data.polygons.foreach_set('material_index', np.zeros(len(g.data.polygons), 'i'))
        for a in ('rest', 'k'):
            if a in g.data.attributes: g.data.attributes.remove(g.data.attributes[a])
        final.append(g)
    # one light copy of the untouched dish, for the glass case and the shelf
    lod = join([g for g, n in zip(final, groups) if span(n)[0] == 0], 'lod'); apply(lod, 'TRIANGULATE'); apply(lod, 'DECIMATE', ratio=min(1, lodtris / tris(lod))); lod.data.shade_smooth(); final.append(lod); groups['lod'] = [lod]
    n = {g.name: tris(g) for g in final}; keep = set(final)
    for q in [q for q in bpy.data.objects if q.type == 'MESH' and q not in keep]: bpy.data.objects.remove(q, do_unlink=True)
    for g, k in zip(final, groups): g.name = k; g.data.name = k
    pick(*final); bpy.ops.export_scene.gltf(filepath=f'{out}/{name}_raw.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_apply=False, export_animations=False, export_tangents=False)
    print('##', name, 'triangles', sum(n.values()), n, f'{time.time() - t0:.0f} s', flush=True); final.pop(); bpy.data.objects.remove(lod, do_unlink=True); photos(name, final, out, thumb, views)
def photos(name, final, out, thumb, views):
    """What the game's own mesh looks like: a close-up for us, a cut-out for the menus."""
    sc = bpy.context.scene; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.1
    for g in final:
        a, b = (int(v) for v in g.name.split('.')[0][1:].split('_')) if g.name[0] in 'vr' and '_' in g.name else (0, 9); g.hide_render = a > 0; g['a'], g['b'] = a, b
    pts = np.concatenate([np.array([g.matrix_world @ v.co for v in g.data.vertices]) for g in final if not g.hide_render]); lo, hi = pts.min(0), pts.max(0); c = Vector(((lo + hi) / 2).tolist()); R = float(np.linalg.norm(hi - lo)) / 2
    w = sc.world; w.use_nodes = True; bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None) or w.node_tree.nodes.new('ShaderNodeBackground')
    ow = next((n for n in w.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], ow.inputs[0]); bg.inputs[0].default_value = (0.75, 0.82, 1, 1); bg.inputs[1].default_value = 0.35
    def area(p, e, s, col):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e * R * R * 60; l.size = s * R; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = c + Vector(p) * R; o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler()
    area((-2.4, 1.6, 2.6), 1.7, 1.6, (1, 0.86, 0.68)); area((2.6, 1.0, 1.4), 0.5, 2.5, (0.8, 0.88, 1)); area((0.3, 3.0, 1.0), 0.9, 1.2, (1, 0.8, 0.55))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70; cam.data.clip_start = 0.005
    def look(el, az, k): d = R / math.tan(math.atan(18 / 70)) * 1.02 * k; e, a = math.radians(el), math.radians(az); cam.location = c + Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e))) * d; cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x = sc.render.resolution_y = 320; el, az, k = thumb; look(el, az, k); sc.render.filepath = f'{out}/{name}_thumb.png'; bpy.ops.render.render(write_still=True)
    sc.render.film_transparent = False; sc.render.resolution_x, sc.render.resolution_y = 900, 675; bpy.ops.mesh.primitive_plane_add(size=4, location=(c.x, c.y, float(lo[2]) - 0.0004)); t = bpy.context.object; tm = bpy.data.materials.new('table'); tm.use_nodes = True; b = next(n for n in tm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (0.16, 0.09, 0.05, 1); b.inputs['Roughness'].default_value = 0.45; t.data.materials.append(tm)
    for i, (el, az, k, eaten) in enumerate(views or [(38, 18, 0.8, 0), (22, -35, 0.55, 0), (45, 10, 0.8, 1), (45, 10, 0.8, 2)]):
        for g in final: g.hide_render = not (g['a'] <= eaten < g['b'])
        look(el, az, k); sc.render.filepath = f'{out}/{name}_p{i}.png'; bpy.ops.render.render(write_still=True)
    print('## photos', name, flush=True)
