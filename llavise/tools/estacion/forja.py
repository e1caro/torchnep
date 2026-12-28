# The forge of the station: shapes in metres and in the axes of the game (x right, y up, z towards the viewer), materials that wear at the
# edges and gather soot in the corners, and one bake of many pieces in one sheet. Used by trenes.py and enseres_estacion.py.
import bpy, os, sys, math, json, numpy as np
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon
PI = math.pi

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            p.compute_device_type = t; p.get_devices()
            if any(x.type == t for x in p.devices):
                for x in p.devices: x.use = x.type == t
                sc.cycles.device = 'GPU'; break
        except Exception: pass
    sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.light_settings.distance = 0.6
    return sc

# ------------------------------------------------------------------ materials
MATS = {}
def lin(c): return tuple(((v / 255 + 0.055) / 1.055) ** 2.4 if v / 255 > 0.04045 else v / 255 / 12.92 for v in c)
class Nodos:
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear()
    def n(s, k, **o):
        x = s.t.nodes.new('ShaderNode' + k)
        for a, v in o.items(): setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def val(s, x, v):
        if hasattr(v, 'is_output') or isinstance(v, bpy.types.NodeSocket): s.l(v, x)
        else: x.default_value = v
    def m(s, op, a, b=0.0, c=0.0, clamp=False):
        x = s.n('Math', operation=op, use_clamp=clamp); s.val(x.inputs[0], a); s.val(x.inputs[1], b)
        if len(x.inputs) > 2: s.val(x.inputs[2], c)
        return x.outputs[0]
    def mix(s, f, a, b):
        x = s.n('Mix', data_type='RGBA'); s.val(x.inputs[0], f); s.val(x.inputs[6], a if hasattr(a, 'node') else (*a, 1)); s.val(x.inputs[7], b if hasattr(b, 'node') else (*b, 1)); return x.outputs[2]
    def noise(s, scale, det=4, rough=0.6, stretch=(1, 1, 1), off=0.0):
        g = s.n('NewGeometry'); mp = s.n('Mapping'); mp.inputs['Scale'].default_value = stretch; mp.inputs['Location'].default_value = (off, off * 1.7, off * 2.3); s.l(g.outputs['Position'], mp.inputs[0]); x = s.n('TexNoise'); s.l(mp.outputs[0], x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; return x.outputs[0]
    def step(s, a, b, x): r = s.n('MapRange', interpolation_type='SMOOTHSTEP'); s.val(r.inputs[0], x); r.inputs[1].default_value = a; r.inputs[2].default_value = b; return r.outputs[0]

def mat(name, col, rough=0.5, metal=0.0, col2=None, grain=None, wear=0.0, wearcol=(150, 146, 138), wearmetal=0.8, grime=0.8, soot=(22, 19, 17), dust=0.0, dustcol=(150, 138, 118), bump=0.0, bscale=60, var=0.35, bev=0.006, streak=0.0, planks=None, brick=None, mortar=(150, 138, 118), tiles=None):
    """grain: stretch of the figure of the wood; planks: (axis, width) of boards with their joints; streak: soot that runs down."""
    m = bpy.data.materials.new(name); N = Nodos(m); col2 = col2 or tuple(v * 0.72 for v in col); a, b = lin(col), lin(col2)
    f = N.noise(7, 5, 0.65); f2 = N.noise(38, 4, 0.6, off=3.1); k = N.m('MULTIPLY', N.step(0.35, 0.68, N.m('ADD', N.m('MULTIPLY', f, 0.65), N.m('MULTIPLY', f2, 0.35))), var * 2 if var < 0.5 else 1.0)
    c = N.mix(k, a, b); hgt = None
    if grain: g = N.noise(26, 6, 0.62, stretch=grain, off=1.3); c = N.mix(N.step(0.38, 0.66, g), c, tuple(v * 0.52 for v in a)); hgt = N.m('MULTIPLY', g, 0.0016)
    if planks:
        ax, w = planks; ge = N.n('NewGeometry'); sp = N.n('SeparateXYZ'); N.l(ge.outputs['Position'], sp.inputs[0]); q = N.m('DIVIDE', N.m('ADD', sp.outputs[ax], 50.0), w); fr = N.m('FRACT', q); idn = N.m('FLOOR', q); e = N.m('MULTIPLY', N.m('MINIMUM', fr, N.m('SUBTRACT', 1.0, fr)), w)
        wn = N.n('TexWhiteNoise', noise_dimensions='1D'); N.l(idn, wn.inputs['W']); c = N.mix(N.m('MULTIPLY', wn.outputs[0], 0.45), c, tuple(v * 0.45 for v in a)); j = N.step(0.0, 0.009, e); c = N.mix(N.m('SUBTRACT', 1.0, j), c, (0.006, 0.005, 0.004)); jj = N.m('MULTIPLY', j, 0.006); hgt = N.m('ADD', hgt, jj) if hgt is not None else jj
    if brick or tiles:       # courses laid on whichever face looks this way
        ge = N.n('NewGeometry'); sp = N.n('SeparateXYZ'); N.l(ge.outputs['Position'], sp.inputs[0]); sn = N.n('SeparateXYZ'); N.l(ge.outputs['True Normal'], sn.inputs[0]); ax = N.m('GREATER_THAN', N.m('ABSOLUTE', sn.outputs[0]), 0.6); ay = N.m('GREATER_THAN', N.m('ABSOLUTE', sn.outputs[1]), 0.75); X, Y, Z = sp.outputs
        lerp = lambda f, p, q: N.m('ADD', N.m('MULTIPLY', N.m('SUBTRACT', 1.0, f), p), N.m('MULTIPLY', f, q)); u = lerp(ax, X, Z); v = lerp(ay, Y, Z); cv = N.n('CombineXYZ'); N.l(N.m('ADD', u, 60.0), cv.inputs[0]); N.l(N.m('ADD', v, 60.0), cv.inputs[1]); L, H, J = brick or tiles
        bt = N.n('TexBrick'); N.l(cv.outputs[0], bt.inputs['Vector']); bt.inputs['Scale'].default_value = 1.0; bt.inputs['Brick Width'].default_value = L; bt.inputs['Row Height'].default_value = H; bt.inputs['Mortar Size'].default_value = J; bt.inputs['Mortar Smooth'].default_value = 0.25; bt.offset = 0.5 if brick else 0.0; bt.inputs['Color1'].default_value = (0, 0, 0, 1); bt.inputs['Color2'].default_value = (1, 1, 1, 1); bt.inputs['Mortar'].default_value = (0.5, 0.5, 0.5, 1)
        if brick: c = N.mix(N.m('MULTIPLY', bt.outputs[0], 0.7), c, tuple(q * 0.62 for q in a)); c = N.mix(N.m('MULTIPLY', N.step(0.58, 0.75, N.noise(3.1, 3, 0.5, off=11.0)), 0.35), c, tuple(q * 1.22 for q in a))
        c = N.mix(bt.outputs[1], c, lin(mortar)); jj = N.m('MULTIPLY', N.m('SUBTRACT', 1.0, bt.outputs[1]), 0.006 if brick else 0.003); hgt = N.m('ADD', hgt, jj) if hgt is not None else jj
    if bump: h2 = N.m('MULTIPLY', N.noise(bscale, 5, 0.65, off=7.7), bump); hgt = N.m('ADD', hgt, h2) if hgt is not None else h2
    r = N.m('ADD', rough, N.m('MULTIPLY', N.m('SUBTRACT', f2, 0.5), 0.28)); me = metal
    if wear:
        bv = N.n('Bevel', samples=8); bv.inputs[0].default_value = 0.014; ge = N.n('NewGeometry'); d = N.n('VectorMath', operation='DOT_PRODUCT'); N.l(bv.outputs[0], d.inputs[0]); N.l(ge.outputs['Normal'], d.inputs[1]); e = N.step(0.004, 0.10, N.m('SUBTRACT', 1.0, d.outputs['Value'])); e = N.m('MULTIPLY', N.m('MULTIPLY', e, N.step(0.42, 0.6, N.noise(24, 5, 0.7, off=5.0))), wear)
        c = N.mix(e, c, lin(wearcol)); me = N.m('ADD', N.m('MULTIPLY', N.m('SUBTRACT', 1.0, e), metal), N.m('MULTIPLY', e, wearmetal)); r = N.m('ADD', N.m('MULTIPLY', r, N.m('SUBTRACT', 1.0, e)), N.m('MULTIPLY', e, 0.38))
    if grime:
        ao = N.n('AmbientOcclusion', samples=12, only_local=False); ao.inputs['Distance'].default_value = 0.22; g = N.m('MULTIPLY', N.step(0.92, 0.35, N.m('ADD', ao.outputs[1], N.m('MULTIPLY', N.m('SUBTRACT', f, 0.5), 0.35))), grime, clamp=True); c = N.mix(g, c, lin(soot)); r = N.m('ADD', r, N.m('MULTIPLY', g, 0.3)); me = N.m('MULTIPLY', me, N.m('SUBTRACT', 1.0, N.m('MULTIPLY', g, 0.8)))
    if streak: s = N.m('MULTIPLY', N.step(0.5, 0.72, N.noise(5, 5, 0.6, stretch=(3.2, 0.16, 3.2), off=9.0)), streak); c = N.mix(s, c, lin(soot)); r = N.m('ADD', r, N.m('MULTIPLY', s, 0.25))
    if dust: ge = N.n('NewGeometry'); sp = N.n('SeparateXYZ'); N.l(ge.outputs['Normal'], sp.inputs[0]); d = N.m('MULTIPLY', N.m('MULTIPLY', N.step(0.45, 0.95, sp.outputs[1]), N.step(0.3, 0.62, f)), dust); c = N.mix(d, c, lin(dustcol)); r = N.m('ADD', r, N.m('MULTIPLY', d, 0.35)); me = N.m('MULTIPLY', me, N.m('SUBTRACT', 1.0, d))
    bv = N.n('Bevel', samples=8); bv.inputs[0].default_value = bev; nor = bv.outputs[0]
    if hgt is not None: bp = N.n('Bump'); bp.inputs['Strength'].default_value = 1.0; bp.inputs['Distance'].default_value = 1.0; N.l(hgt, bp.inputs['Height']); N.l(nor, bp.inputs['Normal']); nor = bp.outputs[0]
    P = N.n('BsdfPrincipled'); N.l(c, P.inputs['Base Color']); N.val(P.inputs['Roughness'], r); N.val(P.inputs['Metallic'], me); N.l(nor, P.inputs['Normal']); E = N.n('Emission'); rc = N.n('CombineColor'); N.val(rc.inputs[1], r); N.val(rc.inputs[2], me); O = N.n('OutputMaterial'); N.l(P.outputs[0], O.inputs[0])
    m['kind'] = 'x'; MATS[name] = dict(m=m, N=N, col=c, ras=rc.outputs[0], P=P, E=E, O=O); return m

def pase(kind):
    for d in MATS.values():
        N = d['N']
        if kind == 'P': N.l(d['P'].outputs[0], d['O'].inputs[0])
        else: N.l(d[kind], d['E'].inputs[0]); N.l(d['E'].outputs[0], d['O'].inputs[0])

# ------------------------------------------------------------------ shapes. Every one returns (verts, faces)
def V(*a): return np.array(a, float)
def caja(c, s, bev=0.0):
    c, h = np.array(c, float), np.array(s, float) / 2
    if not bev: v = [c + h * V(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; return np.array(v), [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    import bmesh; b = bmesh.new(); bmesh.ops.create_cube(b, size=1); [setattr(v, 'co', Vector(c + np.array(v.co) * 2 * h)) for v in b.verts]; bmesh.ops.bevel(b, geom=b.edges[:], offset=bev, segments=1, affect='EDGES'); b.verts.index_update(); r = np.array([v.co[:] for v in b.verts]), [[v.index for v in f.verts] for f in b.faces]; b.free(); return r
def base(d):
    d = np.array(d, float); d /= np.linalg.norm(d); u = np.cross(d, (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)); u /= np.linalg.norm(u); return d, u, np.cross(d, u)
def rev(prof, p=(0, 0, 0), d=(0, 1, 0), n=24, a0=0.0, a1=2 * PI):
    """Turned shape: prof [(radius, height along d)], drawn from bottom to top on the outside."""
    d, u, w = base(d); p = np.array(p, float); full = abs(a1 - a0 - 2 * PI) < 1e-6; m = n if full else n + 1; an = a0 + (a1 - a0) * np.arange(m) / n; vs, fs, row = [], [], []
    for r, h in prof:
        if r < 1e-6: row.append([len(vs)]); vs.append(p + d * h)
        else: row.append(list(range(len(vs), len(vs) + m))); vs += [p + d * h + r * (math.cos(t) * u + math.sin(t) * w) for t in an]
    for a, b in zip(row, row[1:]):
        for i in range(n):
            j = (i + 1) % m
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: fs.append([a[0], b[j], b[i]])
            elif len(b) == 1: fs.append([a[i], a[j], b[0]])
            else: fs.append([a[i], a[j], b[j], b[i]])
    return np.array(vs), fs
def cil(p0, p1, r, r1=None, n=12, tapa=True):
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1 - p0); r1 = r if r1 is None else r1; return rev(([(0, 0)] if tapa else []) + [(r, 0), (r1, L)] + ([(0, L)] if tapa else []), p0, p1 - p0, n)
def tubo(pts, r, n=6, tapa=True):
    p = np.array(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = base(t[0])[1]; vs, fs = [], []
    for i in range(len(p)): u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); vs += [p[i] + r * (math.cos(a) * u + math.sin(a) * w) for a in 2 * PI * np.arange(n) / n]
    for i in range(len(p) - 1): fs += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
    if tapa: fs += [list(range(n))[::-1], list(range((len(p) - 1) * n, len(p) * n))]
    return np.array(vs), fs
def chapa(out, t, at=0.0, eje='z', holes=()):
    """A plate cut from an outline [(a, b)], t thick, centred on `at` along the axis: z (a=x, b=y), x (a=z, b=y), y (a=x, b=z)."""
    L = [list(out)] + [list(h) for h in holes]; ar = lambda q: sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    L = [q if (ar(q) > 0) == (i == 0) else q[::-1] for i, q in enumerate(L)]; flat = [p for q in L for p in q]; n = len(flat); tri = tessellate_polygon([[Vector((a, b, 0)) for a, b in q] for q in L]); put = {'z': lambda a, b, c: (a, b, c), 'x': lambda a, b, c: (c, b, a), 'y': lambda a, b, c: (a, c, b)}[eje]
    vs = [put(a, b, at + t / 2) for a, b in flat] + [put(a, b, at - t / 2) for a, b in flat]; fs = []; flip = eje != 'z'
    for a, b, c in tri: A, B, C = flat[a], flat[b], flat[c]; s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); f = [a, b, c] if (s > 0) != flip else [c, b, a]; fs += [f, [i + n for i in f[::-1]]]
    o = 0
    for q in L:
        k = len(q)
        for i in range(k): j = (i + 1) % k; f = [o + i, o + i + n, o + j + n, o + j]; fs.append(f if not flip else f[::-1])
        o += k
    return np.array(vs), fs
def hoja(f, nu, nv):
    vs = np.array([f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], float); return vs, [[j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i] for j in range(nv) for i in range(nu)]
def cinta(pts, w, t, z=0.0, cerrada=False):
    """A flat strip along a line drawn on the plane z, w wide, its face t in front of z."""
    p = np.array(pts, float); n = len(p); a = np.roll(p, 1, 0) if cerrada else np.concatenate([p[:1] * 2 - p[1:2], p[:-1]]); b = np.roll(p, -1, 0) if cerrada else np.concatenate([p[1:], p[-1:] * 2 - p[-2:-1]]); d1 = p - a; d2 = b - p; d1 /= np.linalg.norm(d1, axis=1, keepdims=True) + 1e-9; d2 /= np.linalg.norm(d2, axis=1, keepdims=True) + 1e-9; m = d1 + d2; m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-9; q = np.stack([-m[:, 1], m[:, 0]], 1); k = np.clip(np.sum(q * np.stack([-d1[:, 1], d1[:, 0]], 1), 1), 0.5, 1); q = q * (w / 2 / k)[:, None]
    vs = [(*r, h) for r, h in [(x, z + t) for x in p + q] + [(x, z + t) for x in p - q] + [(x, z) for x in p + q] + [(x, z) for x in p - q]]; fs = []
    for i in range(n if cerrada else n - 1): j = (i + 1) % n; fs += [[i, i + n, j + n, j], [i, j, j + 2 * n, i + 2 * n], [i + n, i + 3 * n, j + 3 * n, j + n]]
    return np.array(vs), fs
def mueve(g, at=(0, 0, 0), rx=0, ry=0, rz=0, s=1): M = Matrix.Translation(at) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4); R = np.array(M); return g[0] @ R[:3, :3].T + R[:3, 3], g[1]
def arco(c, r, a0, a1, n): return [(c[0] + r * math.cos(a0 + (a1 - a0) * i / n), c[1] + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def costura(me):
    """Halves that are mirrored at x = 0 meet there without a crease."""
    n = np.array([c.vector[:] for c in me.corner_normals], np.float32); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); k = (np.abs(co.reshape(-1, 3)[vi, 0]) < 1e-5) & (np.abs(n[:, 0]) < 0.3)
    if k.any(): n[k, 0] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; me.normals_split_custom_set(n.tolist())

# ------------------------------------------------------------------ pieces: the light mesh, the fine things that only the bake sees, one sheet
class Obra:
    def __init__(s): s.P = {}; s.k = {}; s.now = None
    def pieza(s, name, k=1.0): s.now = name; s.P[name] = dict(lo=[], hi=[]); s.k[name] = k
    def pon(s, g, m, fino=False, espejo=False, solo=False, d=1.0):
        """d: how much sheet it deserves; fino: only in the bake; solo: only in the light mesh; espejo: also at -x, with the same place in the sheet."""
        s.P[s.now]['hi' if fino else 'lo'].append((g[0], g[1], m, espejo, solo, d))
    @staticmethod
    def malla(name, L, sharp=32):
        vs, fs, mi, ms, o = [], [], [], [], 0
        for v, f, m, *_ in L:
            if m not in ms: ms.append(m)
            vs.append(v); fs += [[i + o for i in q] for q in f]; mi += [ms.index(m)] * len(f); o += len(v)
        me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(vs).tolist(), [], fs); me.validate(); me.update()
        for m in ms: me.materials.append(MATS[m]['m'])
        me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(sharp)); costura(me); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
    def monta(s):
        s.lo, s.hi = {}, {}
        for i, (n, p) in enumerate(s.P.items()):
            s.lo[n] = s.malla(n, p['lo']); L = [q for q in p['lo'] if not q[4]] + p['hi']; s.hi[n] = s.malla(n + '_hi', L)
            mir = [(v * V(-1, 1, 1), [q[::-1] for q in f], m) for v, f, m, e, *_ in L if e]       # the other half shades this one, and is not baked
            if mir: s.malla(n + '_es', mir)
            print('PIEZA', n, sum(len(q) - 2 for g in p['lo'] for q in g[1]), 'tris', sum(len(q) - 2 for g in p['hi'] for q in g[1]), 'fine', flush=True)
    def separa(s, paso=14.0):
        """Each piece on its own ground, so that none shades another."""
        for i, n in enumerate(s.lo):
            for o in (s.lo[n], s.hi[n], bpy.data.objects.get(n + '_es')):
                if o: o.location.x = i * paso
    def desdobla(s, margin=0.001):
        bpy.ops.object.select_all(action='DESELECT')
        for n, o in s.lo.items(): o.select_set(True); o.data.uv_layers.new(name='uv'); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, area_weight=0.0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        for n, o in s.lo.items():
            u = o.data.uv_layers[0].data; a = np.empty(len(u) * 2, np.float32); u.foreach_get('uv', a); i = 0
            for g in s.P[n]['lo']: j = i + 2 * sum(len(q) for q in g[1]); a[i:j] *= s.k[n] * g[5]; i = j
            assert i == len(a); u.foreach_set('uv', a)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=margin, rotate=True, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
        A = sum(p.area for o in s.lo.values() for p in o.data.polygons); U = 0
        for o in s.lo.values():
            u = np.empty(len(o.data.uv_layers[0].data) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)
            for p in o.data.polygons: q = u[p.loop_start:p.loop_start + p.loop_total]; U += abs(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])) / 2
        print(f'HOJA {A:.0f} m2, {100 * U:.0f} % used, {math.sqrt(U / A) * 2048:.0f} px/m at 2048', flush=True)
    def cuece(s, out, N=4096, spp=(16, 24, 96), cage=0.02, lejos=0.06, variantes=None):
        sc = bpy.context.scene; b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = cage; b.max_ray_distance = lejos; b.margin = 10; b.margin_type = 'EXTEND'; sc.cycles.use_denoising = False
        for o in bpy.data.objects: o.hide_render = False
        im = {}
        def nodo(k, img):   # the light mesh receives in a node of its own material
            for o in s.lo.values():
                for ms in o.material_slots:
                    if not ms.material.name.startswith('recibe'): pass
        rc = bpy.data.materials.new('recibe'); R = Nodos(rc); tx = R.n('TexImage'); R.t.nodes.active = tx
        for o in s.lo.values(): o.data.materials.clear(); o.data.materials.append(rc)
        def hornea(k, tipo, n, first=True):
            img = bpy.data.images.new(k, N, N, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'; img.generated_color = (0, 0, 0, 0); tx.image = img; sc.cycles.samples = n
            for i, (nm, lo) in enumerate(s.lo.items()):
                bpy.ops.object.select_all(action='DESELECT'); s.hi[nm].select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
                for q in s.lo.values(): q.hide_render = q is not lo
                b.use_clear = False
                try: bpy.ops.object.bake(type=tipo, use_clear=False)
                except Exception as e: print('Error', nm, k, e, flush=True)
            a = np.empty(N * N * 4, np.float32); img.pixels.foreach_get(a); np.save(f'{out}/{k}.npy', a.reshape(N, N, 4).astype(np.float16)); bpy.data.images.remove(img); print('HORNO', k, flush=True)
        pase('P'); hornea('nor', 'NORMAL', spp[1]); hornea('luz', 'AO', spp[2]); pase('ras'); hornea('ras', 'EMIT', spp[0]); pase('col'); hornea('col', 'EMIT', spp[0])
        for k, fn in (variantes or {}).items(): fn(); hornea('col_' + k, 'EMIT', spp[0])
    def ligera(s, f):
        """The light meshes as json for the packer; the mirrored halves are added here, on the same place of the sheet."""
        J = {}
        for n, o in s.lo.items():
            me = o.data; me.calc_loop_triangles(); L = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', L); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nn = np.array([c.vector[:] for c in me.corner_normals], np.float32); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
            tp = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', tp); mir = np.zeros(len(me.polygons), bool); k = 0
            for g in s.P[n]['lo']: mir[k:k + len(g[1])] = g[3]; k += len(g[1])
            p, u, q = co[vi[L]], uv[L], nn[L]; e = np.repeat(mir[tp], 3)
            if e.any(): idx = np.flatnonzero(e).reshape(-1, 3)[:, ::-1].ravel(); p = np.concatenate([p, p[idx] * V(-1, 1, 1)]); q = np.concatenate([q, q[idx] * V(-1, 1, 1)]); u = np.concatenate([u, u[idx]])
            u = np.stack([u[:, 0], u[:, 1]], 1); J[n] = dict(p=np.round(p, 5).ravel().tolist(), n=np.round(q, 4).ravel().tolist(), u=np.round(u, 6).ravel().tolist(), i=list(range(len(p))))
            print('LIGERA', n, len(p) // 3, flush=True)
        json.dump(J, open(f, 'w'))

def vista(f, ojo, mira, fov=40, w=1200, h=760, spp=64, sol=3.0, cielo=(0.35, 0.42, 0.6), amb=0.6):
    sc = bpy.context.scene; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); c.location = ojo; d = Vector(mira) - Vector(ojo); up = Vector((0, 1, 0)); z = -d.normalized(); x = up.cross(z).normalized(); y = z.cross(x); c.matrix_world = Matrix.Translation(ojo) @ Matrix((x, y, z)).transposed().to_4x4(); c.data.angle = math.radians(fov); sc.camera = c
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = sol; l.data.angle = 0.05; sc.collection.objects.link(l); l.matrix_world = Matrix.Rotation(-PI / 2 + 0.75, 4, 'X') @ Matrix.Rotation(0.5, 4, 'Y'); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (*cielo, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = amb
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(c); bpy.data.objects.remove(l); print('VISTA', f, flush=True)
