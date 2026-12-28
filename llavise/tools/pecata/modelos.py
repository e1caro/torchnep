# The heads of the Pecata Mundi, sculpted as distance fields, painted by rule and baked: the cow's skull of the bar's emblem and two carnival big-heads.
#   blender -b --factory-startup -P modelos.py -- <outDir> [calavera,rojo,dama] [preview]
# Writes <outDir>/<name>.glb (metres, +Z forward, +Y up, origin where a head's centre goes) and, with preview, <outDir>/<name>.png. Nothing is downloaded.
import bpy, math, os, sys
import numpy as np
import openvdb
from mathutils import Vector

A = sys.argv[sys.argv.index('--') + 1:]
OUT, NAMES, PREVIEW = A[0], (A[1] if len(A) > 1 else 'calavera,rojo,dama').split(','), 'preview' in A
os.makedirs(OUT, exist_ok=True)
D = bpy.data


# ---------------------------------------------------------------- distance fields on a grid. x: the head's left (+), y up, z forward
class Field:
    def __init__(s, lo, hi, h):
        s.lo, s.h = np.array(lo, np.float32), h
        n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1
        g = [np.arange(k, dtype=np.float32) * h + a for k, a in zip(n, lo)]
        s.X, s.Y, s.Z = np.meshgrid(*g, indexing='ij')
        s.d = np.full(s.X.shape, 9, np.float32)

    def mir(s): return np.abs(s.X)

    def ell(s, c, r, sym=False, rot=0, tilt=0):
        x, y, z = (s.mir() if sym else s.X) - c[0], s.Y - c[1], s.Z - c[2]
        if rot: x, y = x * math.cos(rot) + y * math.sin(rot), -x * math.sin(rot) + y * math.cos(rot)
        if tilt: y, z = y * math.cos(tilt) + z * math.sin(tilt), -y * math.sin(tilt) + z * math.cos(tilt)
        k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
        k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

    def tube(s, pts, rad, sym=False):
        """A smooth rope through the points with a radius at each; also returns how far along it is (0 to 1)."""
        P, r = np.array(pts, np.float32), np.array(rad, np.float32)
        X = s.mir() if sym else s.X
        best, along = np.full(X.shape, 9, np.float32), np.zeros(X.shape, np.float32)
        n = len(P) - 1
        for i in range(n):
            a, b = P[i], P[i + 1]
            e = b - a
            t = np.clip(((X - a[0]) * e[0] + (s.Y - a[1]) * e[1] + (s.Z - a[2]) * e[2]) / (e @ e), 0, 1)
            d = np.sqrt((X - a[0] - t * e[0]) ** 2 + (s.Y - a[1] - t * e[1]) ** 2 + (s.Z - a[2] - t * e[2]) ** 2) - (r[i] + (r[i + 1] - r[i]) * t)
            m = d < best
            best[m], along[m] = d[m], (i + t[m]) / n
        return best, along

    def add(s, d, k=0.0): s.d = smin(s.d, d, k)
    def cut(s, d, k=0.0): s.d = -smin(-s.d, d, k)

    def mesh(s, name, tris, smooth=1):
        g = openvdb.FloatGrid(9.0)
        g.copyFromArray(np.clip(s.d, -4 * s.h, 4 * s.h).astype(np.float32))
        g.transform = openvdb.createLinearTransform(s.h)
        p, q = g.convertToQuads(isovalue=0)
        p = p + s.lo
        me = D.meshes.new(name)
        me.from_pydata([(float(x), float(-z), float(y)) for x, y, z in p], [], [tuple(int(i) for i in f[::-1]) for f in q])     # Blender: z up, -y forward
        me.validate()
        o = D.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        act(o)
        big = max((len(c) for c in islands(me)), default=0)
        kill = [i for c in islands(me) if len(c) < big * .004 for i in c]
        if kill:
            import bmesh
            b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table()
            bmesh.ops.delete(b, geom=[b.verts[i] for i in kill], context='VERTS'); b.to_mesh(me); b.free()
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
        m = o.modifiers.new('s', 'SMOOTH'); m.factor, m.iterations = .5, smooth
        bpy.ops.object.modifier_apply(modifier='s')
        hi = o.copy(); hi.data = o.data.copy(); hi.name = name + '_hi'; bpy.context.scene.collection.objects.link(hi)
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (2 * len(me.polygons)))
        bpy.ops.object.modifier_apply(modifier='d')
        for w in (o, hi): w.data.polygons.foreach_set('use_smooth', [True] * len(w.data.polygons))
        return o, hi


def islands(me):
    n = len(me.vertices); par = np.arange(n)
    E = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    while True:
        a, b = par[E[:, 0]], par[E[:, 1]]; m = np.minimum(a, b); new = par.copy()
        np.minimum.at(new, E[:, 0], m); np.minimum.at(new, E[:, 1], m); new = new[new]
        if (new == par).all(): break
        par = new
    o = np.argsort(par, kind='stable'); return np.split(o, np.flatnonzero(np.diff(par[o])) + 1) if n else []


def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def curve(pts, n=24):
    """Catmull-Rom through the points."""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, max(2, n // (len(P) - 3)), endpoint=i == len(P) - 3):
            a, b, c, d = P[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


# ---------------------------------------------------------------- paint: colour, roughness and metal for each vertex of the fine mesh, from where it is
def verts(o):
    v = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    return v[:, 0], v[:, 2], -v[:, 1]


def noise(x, y, z, f, seed=0):
    r = np.random.default_rng(seed); s = np.zeros_like(x)
    for i in range(26):
        k = r.normal(size=3); k *= f * r.uniform(.5, 1.7) / np.linalg.norm(k); s += np.sin(k[0] * x + k[1] * y + k[2] * z + r.random() * 6.3)
    return s / 5.1


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def lay(C, col, k):
    return C + (np.array(col, np.float32) - C) * np.asarray(k)[:, None]


def paint(o, C, R, M):
    n = len(C)
    for nm, v in (('col', np.concatenate([C, np.ones((n, 1))], 1)), ('rm', np.stack([R, M, R * 0, R * 0 + 1], 1))):
        a = o.data.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', v.astype(np.float32).ravel())


# ---------------------------------------------------------------- bake the fine mesh into the light one
def bake(lo, hi, name, size=1024, dirt=(.05, .03, .02), dirty=.75, wear=None):
    act(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'GPU'; S.cycles.samples = 24; S.cycles.use_denoising = False
    m = D.materials.new(name + '_hi'); m.use_nodes = True if not m.node_tree else True; N, L = m.node_tree.nodes, m.node_tree.links
    N.clear(); out, em = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0])
    vc, vr, ao, mx = N.new('ShaderNodeVertexColor'), N.new('ShaderNodeVertexColor'), N.new('ShaderNodeAmbientOcclusion'), N.new('ShaderNodeMix'); vc.layer_name, vr.layer_name = 'col', 'rm'
    ao.samples, ao.inputs['Distance'].default_value = 16, .05
    mx.data_type = 'RGBA'; q = {i.identifier: i for i in mx.inputs}; mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = .25, .85; mr.inputs['To Min'].default_value = 1 - dirty
    L.new(ao.outputs['AO'], mr.inputs['Value']); L.new(mr.outputs[0], q['Factor_Float']); q['A_Color'].default_value = (*dirt, 1); L.new(vc.outputs[0], q['B_Color']); colour = next(o for o in mx.outputs if o.identifier == 'Result_Color')
    if wear:
        pt, r2, m2 = N.new('ShaderNodeNewGeometry'), N.new('ShaderNodeMapRange'), N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; r2.inputs['From Min'].default_value, r2.inputs['From Max'].default_value = .53, .62
        L.new(pt.outputs['Pointiness'], r2.inputs['Value']); q2 = {i.identifier: i for i in m2.inputs}; L.new(r2.outputs[0], q2['Factor_Float']); L.new(colour, q2['A_Color']); q2['B_Color'].default_value = (*wear, 1); colour = next(o for o in m2.outputs if o.identifier == 'Result_Color')
    hi.data.materials.clear(); hi.data.materials.append(m)
    t = D.materials.new(name); t.use_nodes = True; T, TL = t.node_tree.nodes, t.node_tree.links; b = next(n for n in T if n.type == 'BSDF_PRINCIPLED'); lo.data.materials.clear(); lo.data.materials.append(t)
    im = {}
    for k in ('color', 'rough', 'ao', 'normal'):
        i = im[k] = D.images.new(f'{name}_{k}', size, size, alpha=False); i.colorspace_settings.name = 'sRGB' if k == 'color' else 'Non-Color'
        n = T.new('ShaderNodeTexImage'); n.image = i; n.name = k
    S.render.bake.use_selected_to_active, S.render.bake.cage_extrusion, S.render.bake.max_ray_distance, S.render.bake.margin = True, .008, .02, 6
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    for k, src in (('color', colour), ('rough', vr.outputs[0]), ('ao', ao.outputs['AO'])):
        for l in list(em.inputs[0].links): L.remove(l)
        L.new(src, em.inputs[0]); T.active = T[k]; bpy.ops.object.bake(type='EMIT')
    T.active = T['normal']; bpy.ops.object.bake(type='NORMAL')
    px = lambda i: np.array(i.pixels[:], np.float32).reshape(size, size, 4)
    rm, ao_ = px(im['rough']), px(im['ao']); orm = np.ones_like(rm); orm[..., 0], orm[..., 1], orm[..., 2] = ao_[..., 0], rm[..., 0], rm[..., 1]
    i = D.images.new(name + '_orm', size, size, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(orm.ravel()); i.update()
    for k in ('rough', 'ao'): T.remove(T[k])
    T['color'].select = True; TL.new(T['color'].outputs[0], b.inputs['Base Color'])
    n = T.new('ShaderNodeTexImage'); n.image = i; sp = T.new('ShaderNodeSeparateColor'); TL.new(n.outputs[0], sp.inputs[0]); TL.new(sp.outputs[1], b.inputs['Roughness']); TL.new(sp.outputs[2], b.inputs['Metallic'])
    nm = T.new('ShaderNodeNormalMap'); TL.new(T['normal'].outputs[0], nm.inputs['Color']); TL.new(nm.outputs[0], b.inputs['Normal'])
    for i in D.images: i.pack() if i.has_data and not i.packed_file else None
    D.objects.remove(hi)


# ---------------------------------------------------------------- the skull. Hung on a wall its face looks along +Z and the muzzle hangs down
def calavera():
    F = Field((-.50, -.36, -.17), (.50, .50, .17), .0028); X, Y, Z = F.mir(), F.Y, F.Z
    ys = [-.33, -.29, -.24, -.18, -.12, -.06, -.02, .03, .08, .13, .18, .215, .235]
    W = np.interp(Y, ys, [.024, .037, .043, .045, .052, .068, .083, .094, .092, .088, .088, .070, .03])
    Dp = np.interp(Y, ys, [.012, .020, .028, .036, .046, .060, .068, .072, .075, .076, .070, .052, .02])
    Zc = np.interp(Y, ys, [.012, .010, .008, .004, 0, -.006, -.010, -.012, -.014, -.016, -.018, -.018, -.018])
    p = 2.6; q = ((X / W) ** p + (np.abs(Z - Zc) / Dp) ** p) ** (1 / p); body = (q - 1) * np.minimum(W, Dp) * .82
    F.add(np.maximum(body, np.maximum(-.33 - Y, Y - .235)))
    F.add(F.ell((.090, .052, .020), (.030, .040, .034), True), .022)                                                     # brow and socket rims
    F.add(F.ell((.060, .115, .040), (.045, .055, .026), True), .03)                                                      # the forehead's two bosses
    F.add(F.ell((0, .205, -.01), (.075, .03, .045)), .03)
    F.add(F.tube([(.088, .022, .010), (.082, -.030, -.012), (.060, -.085, -.018), (.050, -.13, -.016)], [.016, .015, .012, .007], True)[0], .016)      # cheekbone
    F.add(F.tube([(.013, -.02, .055), (.013, -.08, .047), (.011, -.135, .040), (.006, -.165, .034)], [.013, .012, .010, .004], True)[0], .008)        # nasal bones, overhanging the nose
    F.cut(F.ell((.104, .040, .034), (.031, .029, .040), True), .006)                                                     # the eyes
    F.cut(F.ell((.080, .036, .000), (.022, .020, .030), True), .008)
    F.cut(F.ell((.112, .118, -.022), (.026, .040, .030), True), .012)                                                    # temples
    nose = np.interp(Y, [-.31, -.27, -.22, -.17, -.145], [.004, .019, .025, .021, .008]); F.cut(np.maximum(np.maximum(X - nose, -(Z - .004)), np.maximum(-.31 - Y, Y + .145)), .006)
    F.add(np.maximum(np.maximum(X - .0022, Z - .016), np.maximum(-.27 - Y, Y + .15)), .003)                              # the bone between the nostrils
    F.cut(np.maximum(X - np.interp(Y, [-.34, -.27], [.010, .001]), Y + .272), .004)                                      # the split tip
    for y, x in ((-.105, .043), (-.005, .055), (.150, .040)): F.cut(F.ell((x, y, np.interp(y, [-.1, .15], [.040, .056])), (.0045, .006, .02), True), .003)
    for i in range(6): F.add(F.ell((.040 + .0035 * i, -.150 + .022 * i, -.044 - .003 * i), (.0085, .0100, .021), True), .003)     # the grinders
    F.cut(F.ell((0, -.06, -.085), (.034, .15, .045)), .01); F.cut(F.ell((0, .13, -.11), (.055, .055, .055)), .012)       # hollow behind
    seam = np.abs(X - .0015 * np.sin(Y * 420)) - .0008; F.cut(np.maximum(np.maximum(seam, np.abs(Y - .07) - .11), .03 - Z), .002)
    horn = curve([(.062, .195, -.018), (.125, .205, -.020), (.215, .185, -.010), (.305, .190, .012), (.375, .245, .030), (.415, .335, .036), (.425, .400, .034)], 42)
    t = np.linspace(0, 1, len(horn)); d, al = F.tube(horn, .036 * (1 - t) ** .72 + .003, True); d = d + .0016 * np.sin(al * 170) * np.clip(1 - al * 1.7, 0, 1); F.add(d, .010)
    F.add(F.tube(horn[3:5], [.040, .039], True)[0], .012)
    # the crest over the brow: a ring with a star in it and three leaves, as on the bar's own emblem
    zc = F.Z - .010; cy = .335; r = np.hypot(F.X, F.Y - cy); F.add(np.hypot(r - .058, zc) - .0095, .003); F.add(np.hypot(r - .040, zc) - .0032, .002)
    th = np.arctan2(F.X, F.Y - cy); star = np.maximum(r - (.012 + .025 * np.abs(np.cos(th * 2)) ** 5 + .013 * np.abs(np.sin(th * 2)) ** 5), np.abs(zc) - .005); F.add(star, .003)
    F.add(F.tube([(0, .225, .005), (0, .280, .010)], [.030, .014])[0], .012)
    for a, l in ((0, .052), (.75, .040), (-.75, .040)):
        c = (math.sin(a) * .073, cy + math.cos(a) * .073, .010); F.add(F.ell((c[0] + math.sin(a) * l * .4, c[1] + math.cos(a) * l * .4, .010), (.013, l * .62, .009), rot=-a), .006)
    for sx in (-1, 1): F.add(F.tube([(sx * .030, .262, .010), (sx * .072, .268, .012), (sx * .086, .300, .012), (sx * .066, .312, .012)], [.009, .008, .006, .004])[0], .005)
    o, hi = F.mesh('calavera', 15000, 1); x, y, z = verts(hi); ax = np.abs(x)
    n1, n2 = noise(x, y, z, 45, 1), noise(x, y, z, 190, 2); C = np.tile(np.array([.46, .285, .095], np.float32), (len(x), 1)); C = lay(C, (.62, .43, .18), step(-.2, .8, n1)); C = lay(C, (.25, .135, .045), step(.25, .9, n2) * .6)
    hornk = step(.10, .15, ax) * step(.12, .15, y); C = lay(C, (.30, .20, .10), hornk * .8); C = lay(C, (.045, .03, .022), hornk * step(.27, .42, ax + (y - .2) * .5))
    crest = step(.255, .275, y) * (ax < .11); C = lay(C, (.70, .47, .16), crest * .9)
    R = .46 + .12 * n2 + .1 * hornk; M = .72 - .62 * hornk + .1 * crest
    k = letters(x, y, z, 'PECATA', .112, .072, .021) + letters(x, y, z, 'MUNDI', .084, .064, .021); C = lay(C, (.035, .02, .012), np.clip(k, 0, 1)); R = R + .25 * np.clip(k, 0, 1); M = M * (1 - np.clip(k, 0, 1))
    paint(hi, C, np.clip(R, .2, 1), np.clip(M, 0, 1)); bake(o, hi, 'calavera', 1024, (.05, .028, .012), .85, (.86, .64, .28))
    # the jaw, on its own so that it can speak: its origin is the hinge
    J = Field((-.12, -.34, -.17), (.12, .10, .06), .0026)
    J.add(J.tube(curve([(.074, .060, -.052), (.074, .015, -.088), (.066, -.040, -.112), (.050, -.120, -.092), (.034, -.200, -.060), (.018, -.262, -.036)], 26), np.interp(np.linspace(0, 1, 26), [0, .25, .5, 1], [.009, .015, .017, .011]), True)[0])
    J.add(J.ell((.072, -.005, -.088), (.009, .058, .034), True), .012); J.add(J.ell((0, -.268, -.030), (.030, .024, .012)), .02)
    for i in range(4): J.add(J.ell((.0055 + .0095 * i, -.292 + .002 * i * i, -.024), (.0052, .013, .005), True), .002)
    for i in range(6): J.add(J.ell((.040 + .004 * i, -.150 + .021 * i, -.080 - .003 * i), (.007, .0095, .018), True), .003)
    j, jh = J.mesh('quijada', 3600, 1); x, y, z = verts(jh); n1, n2 = noise(x, y, z, 45, 3), noise(x, y, z, 190, 4); C = np.tile(np.array([.46, .285, .095], np.float32), (len(x), 1)); C = lay(C, (.62, .43, .18), step(-.2, .8, n1)); C = lay(C, (.25, .135, .045), step(.25, .9, n2) * .6)
    paint(jh, C, np.clip(.46 + .12 * n2, .2, 1), np.full(len(x), .7)); bake(j, jh, 'quijada', 512, (.05, .028, .012), .85, (.86, .64, .28))
    pivot(j, (0, .058, -.055)); return [o, j]


def pivot(o, p):
    v = Vector((p[0], -p[2], p[1])); o.data.transform(__import__('mathutils').Matrix.Translation(-v)); o.location = v


GL = {'P': ['1110', '1001', '1001', '1110', '1000', '1000', '1000'], 'E': ['1111', '1000', '1000', '1110', '1000', '1000', '1111'], 'C': ['0111', '1000', '1000', '1000', '1000', '1000', '0111'], 'A': ['0110', '1001', '1001', '1111', '1001', '1001', '1001'], 'T': ['1111', '0110', '0110', '0110', '0110', '0110', '0110'], 'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], 'U': ['1001', '1001', '1001', '1001', '1001', '1001', '0110'], 'N': ['1001', '1101', '1101', '1011', '1011', '1001', '1001'], 'D': ['1110', '1001', '1001', '1001', '1001', '1001', '1110'], 'I': ['1', '1', '1', '1', '1', '1', '1']}
def letters(x, y, z, word, y0, w, h):
    """Ink of a word written across the front, softened at the edges."""
    rows = [' '.join('') for _ in range(7)]; rows = ['0'.join(GL[c][r] for c in word) for r in range(7)]; g = np.array([[int(c) for c in r] for r in rows], float); up = 8; g = np.kron(g, np.ones((up, up)))
    for _ in range(5): g = (g + np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 5
    H, Wd = g.shape; u = ((x + w / 2) / w * Wd).astype(int); v = ((y0 + h / 2 - y) / h * H).astype(int); ok = (u >= 0) & (u < Wd) & (v >= 0) & (v < H) & (z > .02); k = np.zeros(len(x)); k[ok] = step(.35, .6, g[v[ok], u[ok]]); return k


# ---------------------------------------------------------------- carnival heads in papier-mâché: bigger than life, lacquered
def eyes(F, x, y, z, r, lid=.35):
    F.cut(F.ell((x, y, z + r * .35), (r * 1.32, r * 1.05, r * .9), True), .012); F.add(F.ell((x, y, z), (r, r, r), True), .002)
    X = F.mir() - x; e = np.sqrt(X ** 2 + (F.Y - y) ** 2 + (F.Z - z) ** 2)
    F.add(np.maximum(e - r * 1.16, -(F.Y - y - r * lid)), .004); F.add(np.maximum(e - r * 1.12, (F.Y - y + r * .62)), .004)


def rojo():
    F = Field((-.27, -.33, -.27), (.27, .36, .31), .0030); X, Y, Z = F.mir(), F.Y, F.Z
    F.add(F.ell((0, .02, -.02), (.185, .245, .195))); F.add(F.ell((0, -.17, .045), (.105, .095, .115)), .07); F.add(F.ell((0, -.235, .085), (.050, .040, .050)), .035)        # skull, jaw, chin
    F.add(F.ell((.098, -.045, .115), (.062, .058, .052), True), .035)                                                        # cheeks
    F.add(F.tube([(0, .075, .165), (0, .02, .205), (0, -.035, .245)], [.022, .028, .038])[0], .025); F.add(F.ell((.033, -.045, .205), (.024, .021, .026), True), .015); F.add(F.ell((0, -.045, .250), (.036, .032, .032)), .015)
    F.cut(F.ell((.020, -.074, .222), (.010, .009, .014), True), .005)
    F.add(F.tube(curve([(.022, .108, .185), (.065, .140, .172), (.118, .128, .135), (.150, .085, .092)], 16), np.interp(np.linspace(0, 1, 16), [0, .4, 1], [.017, .021, .010]), True)[0], .012)       # brows
    eyes(F, .070, .060, .138, .037, .42)
    for (a, r) in (([(.050, -.050, .195), (.082, -.090, .172), (.088, -.140, .142), (.070, -.180, .135)], .0075), ([(.112, .010, .140), (.140, -.010, .110), (.150, -.045, .085)], .005), ([(.012, .165, .172), (.060, .180, .158), (.105, .170, .125)], .004), ([(.012, .195, .158), (.055, .208, .145), (.095, .200, .115)], .004)):
        F.cut(F.tube(curve(a, 14), np.full(14, r), True)[0], .010)                                                           # the folds of an old grin
    mouth = np.maximum(np.abs(Y + .142 - .55 * X ** 2 / .07) - (.016 - .10 * X ** 1.7), .10 - Z); F.cut(np.maximum(mouth, X - .074), .008)
    F.add(F.tube(curve([(0, -.119, .186), (.035, -.117, .178), (.074, -.100, .148)], 12), np.linspace(.0115, .006, 12), True)[0], .008); F.add(F.tube(curve([(0, -.170, .178), (.035, -.163, .172), (.074, -.112, .146)], 12), np.linspace(.0145, .006, 12), True)[0], .008)
    for i in range(4): F.add(F.ell((.0085 + .0165 * i, -.131 + .0024 * i * i, .158 - .003 * i * i), (.0078, .012, .007), True), .002)                 # upper teeth
    F.add(F.ell((.190, .015, -.030), (.022, .055, .038), True), .012); F.cut(F.ell((.206, .015, -.018), (.014, .035, .020), True), .008)       # ears
    bd = F.tube(curve([(.176, .135, .012), (.180, .040, .030), (.168, -.060, .055), (.135, -.160, .085), (.080, -.235, .110), (0, -.275, .122)], 30), np.interp(np.linspace(0, 1, 30), [0, .3, .8, 1], [.022, .030, .034, .030]), True)[0]
    strands = .0045 * np.sin((X * 260 + Y * 170) + 5 * np.sin(Y * 40)); F.add(bd + strands, .010)                                        # the white beard, from ear to ear
    # the cap: low crown, square, the brim turned up
    r = ((X / .178) ** 3.2 + (np.abs(Z + .025) / .185) ** 3.2) ** (1 / 3.2); cap = np.maximum((r - 1) * .16 - .012 * (Y - .2), np.maximum(.165 - Y - .10 * (Z + .02), Y - .315)); F.add(cap, .004)
    brim = np.hypot((r - 1.03) * .17, Y - .182 + .09 * (Z + .02)) - .020; F.add(brim, .008); F.add(F.ell((0, .318, -.025), (.014, .010, .014)), .006)
    neck(F)
    o, hi = F.mesh('rojo', 15000, 2); x, y, z = verts(hi); ax = np.abs(x); n1, n2 = noise(x, y, z, 30, 5), noise(x, y, z, 140, 6)
    C = np.tile(np.array([.42, .022, .018], np.float32), (len(x), 1)); C = lay(C, (.58, .055, .030), step(-.3, .9, n1)); C = lay(C, (.72, .20, .13), step(.02, .0, np.hypot((ax - .100) / 1.1, y + .03) - .045) * .55); C = lay(C, (.70, .16, .10), step(.03, .0, np.hypot(x, y + .04) - .02) * (z > .2) * .5)
    beard = near(x, y, z, curve([(.176, .135, .012), (.180, .040, .030), (.168, -.060, .055), (.135, -.160, .085), (.080, -.235, .110), (0, -.275, .122)], 40)); br = near(x, y, z, curve([(.022, .108, .185), (.065, .140, .172), (.118, .128, .135), (.150, .085, .092)], 30))
    C = lay(C, (.80, .74, .64), step(.041, .034, beard) * (.85 + .15 * np.sin(ax * 520 + y * 340))); C = lay(C, (.82, .77, .68), step(.026, .021, br) * .95)
    C = lay(C, (.26, .008, .012), step(.018, .013, np.minimum(near(x, y, z, curve([(0, -.119, .186), (.035, -.117, .178), (.074, -.100, .148)], 24)), near(x, y, z, curve([(0, -.170, .178), (.035, -.163, .172), (.074, -.112, .146)], 24)))) * .85)
    inside = (z < .166) & (np.abs(y + .14) < .026) & (ax < .074) & (z > .08); C = lay(C, (.03, .008, .008), inside * 1.0); teeth = (np.abs(y + .131 - .0024 * ((ax - .0085) / .0165) ** 2) < .0125) & (ax < .067) & (z > .140) & (z < .170); C = lay(C, (.78, .70, .50), teeth * 1.0)
    C = eye_paint(C, x, y, z, .070, .060, .138, .037, (.10, .05, .02), .42)
    capk = step(.158, .166, y + .10 * (z + .02) + .0) * (np.maximum(ax / .16, np.abs(z + .025) / .165) > .0) * (step(.150, .160, y - 0) if False else 1); capk = capk * (br > .024); C = lay(C, (.016, .015, .018), capk); C = lay(C, (.07, .065, .075), capk * step(.4, 1, n2) * .4)
    chips = step(.93, 1.1, n2 + .35 * n1); C = lay(C, (.66, .58, .46), chips * (1 - capk) * .8)
    paint(hi, C, np.clip(.30 + .10 * n2 + .35 * capk + .3 * chips, .16, .95), np.zeros(len(x))); bake(o, hi, 'rojo', 1024, (.05, .008, .006), .7); return [o]


def near(x, y, z, P):
    d = np.full(len(x), 9.0)
    for a, b in zip(P[:-1], P[1:]):
        e = b - a; t = np.clip(((np.abs(x) - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2]) / (e @ e), 0, 1); d = np.minimum(d, np.sqrt((np.abs(x) - a[0] - t * e[0]) ** 2 + (y - a[1] - t * e[1]) ** 2 + (z - a[2] - t * e[2]) ** 2))
    return d


def eye_paint(C, x, y, z, ex, ey, ez, r, iris, lid):
    ax = np.abs(x); e = np.sqrt((ax - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2); on = (e < r * 1.045) & (z > ez) & (y - ey < r * lid) & (y - ey > -r * .64); C = lay(C, (.86, .82, .72), on * 1.0)
    q = np.hypot(ax - ex + .002, y - ey + .002); C = lay(C, iris, on * step(r * .50, r * .44, q)); C = lay(C, (.006, .005, .005), on * step(r * .27, r * .22, q)); C = lay(C, (.02, .01, .01), on * step(r * .06, 0, np.abs(q - r * .48))); C = lay(C, (.95, .93, .88), on * step(r * .10, r * .06, np.hypot(ax - ex - .007, y - ey - .009)))
    return lay(C, (.02, .008, .008), (e < r * 1.2) * (z > ez) * step(.0035, .0010, np.abs(y - ey - r * lid)) * 1.0)


def neck(F):
    """The hole for the head of whoever wears it."""
    F.cut(np.maximum(np.maximum(np.hypot(F.X, F.Z + .03) - .098, F.Y + .10), -.4 - F.Y), .012)


def dama():
    F = Field((-.29, -.32, -.30), (.29, .40, .30), .0030); X, Y, Z = F.mir(), F.Y, F.Z
    F.add(F.ell((0, .02, -.01), (.185, .235, .195))); F.add(F.ell((0, -.165, .050), (.100, .085, .115)), .07); F.add(F.ell((0, -.220, .105), (.046, .036, .042)), .03)
    F.add(F.ell((.100, -.060, .120), (.068, .062, .055), True), .03)
    F.add(F.tube(curve([(0, .080, .172), (0, .045, .205), (0, .000, .245), (0, -.040, .262), (0, -.068, .250)], 16), np.interp(np.linspace(0, 1, 16), [0, .6, 1], [.019, .026, .022]))[0], .02); F.add(F.ell((.030, -.050, .212), (.021, .018, .024), True), .013); F.add(F.ell((.024, .012, .240), (.010, .010, .010)), .004)
    F.cut(F.ell((.018, -.074, .226), (.008, .008, .012), True), .004)
    eyes(F, .074, .062, .140, .038, .30)
    F.add(F.tube(curve([(.030, .128, .178), (.072, .158, .160), (.122, .140, .120)], 12), np.linspace(.008, .005, 12), True)[0], .006)
    F.cut(F.tube(curve([(.050, -.058, .195), (.084, -.100, .170), (.088, -.140, .145)], 12), np.full(12, .005), True)[0], .010)
    F.add(F.tube(curve([(0, -.117, .186), (.016, -.112, .186), (.040, -.121, .174), (.062, -.130, .154)], 12), np.linspace(.013, .005, 12), True)[0], .006); F.add(F.tube(curve([(0, -.150, .180), (.030, -.147, .174), (.062, -.131, .154)], 12), np.linspace(.016, .005, 12), True)[0], .006); F.cut(F.tube(curve([(0, -.132, .192), (.035, -.133, .178), (.060, -.131, .158)], 10), np.full(10, .0025), True)[0], .003)
    F.add(F.ell((.188, -.01, -.02), (.018, .045, .030), True), .010)
    # hair: parted in the middle, drawn back over the ears into a bun, a curl on each cheek, comb and carnation
    hair = np.maximum(F.ell((0, .045, -.035), (.202, .240, .205)), -(Y - .115 - .10 * X / .18 + .42 * np.maximum(Z, -.05)) * .8); st = .0032 * np.sin(np.arctan2(X, Y - .02) * 70); F.add(hair + st, .006); F.cut(np.maximum(np.maximum(F.X.__abs__() - .003, .20 - Y), -.02 - Z), .004)
    F.add(F.ell((0, .110, -.225), (.090, .090, .070)) + .003 * np.sin(np.hypot(F.X, F.Y - .11) * 300), .02)
    F.add(F.tube(curve([(.165, .070, .080), (.182, .010, .090), (.172, -.040, .100), (.148, -.045, .118), (.146, -.018, .124), (.158, -.014, .118)], 26), np.linspace(.012, .005, 26), True)[0], .004)
    rr = np.hypot(F.X, F.Y - .175); fan = np.maximum(np.maximum(np.maximum(rr - .195 - .010 * np.abs(np.sin(np.arctan2(F.X, F.Y - .175) * 9)), .085 - rr), .175 - F.Y + .0), np.abs(F.Z + .175 + .25 * (F.Y - .2)) - .007); a = np.arctan2(F.X, F.Y - .175)
    fan = np.maximum(fan, -(np.hypot((rr - .150), (((a / .30) + .5) % 1 - .5) * .30 * .15) - .014)); F.add(fan, .002)
    c = (-.165, .150, .070); fx, fy, fz = F.X - c[0], F.Y - c[1], F.Z - c[2]; fr = np.sqrt(fx ** 2 + fy ** 2 + fz ** 2); F.add(fr - .046 - .009 * np.sin(fx * 230 + 2 * np.sin(fy * 120)) * np.sin(fy * 210) , .004)
    for sx in (-1, 1): F.add(np.hypot(np.hypot(F.Y + .098, F.Z + .010) - .036, F.X - sx * .200) - .0062, .001)
    neck(F)
    o, hi = F.mesh('dama', 16000, 2); x, y, z = verts(hi); ax = np.abs(x); n1, n2 = noise(x, y, z, 30, 7), noise(x, y, z, 140, 8)
    C = np.tile(np.array([.66, .36, .22], np.float32), (len(x), 1)); C = lay(C, (.76, .47, .31), step(-.3, .9, n1)); C = lay(C, (.72, .085, .075), step(.062, .018, np.hypot(ax - .105, y + .052)) * (z > .05) * .85); C = lay(C, (.70, .20, .13), step(.03, .0, np.hypot(x, y + .055) - .012) * (z > .235) * .6)
    e = np.sqrt((ax - .074) ** 2 + (y - .062) ** 2 + (z - .140) ** 2); C = lay(C, (.045, .16, .30), step(.056, .046, e) * (y > .066) * .9)
    C = lay(C, (.55, .010, .020), step(.0185, .014, np.minimum(near(x, y, z, curve([(0, -.117, .186), (.016, -.112, .186), (.040, -.121, .174), (.062, -.130, .154)], 20)), near(x, y, z, curve([(0, -.150, .180), (.030, -.147, .174), (.062, -.131, .154)], 20)))) * .95)
    C = lay(C, (.020, .012, .012), step(.0115, .0085, near(x, y, z, curve([(.030, .128, .178), (.072, .158, .160), (.122, .140, .120)], 20)))); C = lay(C, (.12, .045, .03), step(.013, .009, np.sqrt((x - .024) ** 2 + (y - .012) ** 2 + (z - .243) ** 2)))
    C = eye_paint(C, x, y, z, .074, .062, .140, .038, (.05, .11, .04), .30)
    hk = ((np.sqrt((x / .199) ** 2 + ((y - .045) / .237) ** 2 + ((z + .035) / .202) ** 2) > .985) & (y > .108 + .10 * ax / .18 - .42 * np.maximum(z, -.05))) | (np.sqrt(x ** 2 + (y - .11) ** 2 + ((z + .225) * 1.25) ** 2) < .098) | (near(x, y, z, curve([(.165, .070, .080), (.182, .010, .090), (.172, -.040, .100), (.148, -.045, .118), (.146, -.018, .124), (.158, -.014, .118)], 30)) < .0145)
    C = lay(C, (.014, .011, .012), hk * 1.0); C = lay(C, (.060, .050, .055), hk * step(.2, 1, np.sin(np.arctan2(ax, y - .02) * 70)) * .5)
    fan = (np.hypot(x, y - .175) > .084) & (y > .205) & (z < -.13) & (np.abs(z + .175 + .25 * (y - .2)) < .013); C = lay(C, (.38, .15, .035), fan * 1.0); C = lay(C, (.70, .38, .10), fan * step(0, 1, n1) * .6)
    car = np.sqrt((x + .165) ** 2 + (y - .150) ** 2 + (z - .070) ** 2) < .060; C = lay(C, (.60, .006, .018), car * 1.0); C = lay(C, (.86, .07, .07), car * step(.2, 1, n2) * .6)
    hoop = (ax > .191) & (np.abs(np.hypot(y + .098, z + .010) - .036) < .0095); C = lay(C, (.85, .58, .18), hoop * 1.0); chips = step(.95, 1.1, n2 + .35 * n1) * (1 - hk); C = lay(C, (.80, .74, .62), chips * .8)
    paint(hi, C, np.clip(.32 + .10 * n2 + .12 * hk + .3 * chips - .05 * hoop, .16, .95), hoop * .9); bake(o, hi, 'dama', 1024, (.07, .022, .012), .7); return [o]


# ---------------------------------------------------------------- run
P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
for d in P.devices: d.use = d.type == 'OPTIX'


def preview(obs, name):
    S = bpy.context.scene; W = S.world or D.worlds.new('w'); S.world = W; W.use_nodes = True; next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.10, .10, .12, 1)
    for p, e, c in (((-1.2, -1.6, 1.2), 60, (1, .86, .7)), ((1.6, -.8, .3), 22, (.6, .75, 1)), ((.3, 1.5, 1.2), 30, (1, .7, .5))):
        l = D.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, .8, c; o = D.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    S.render.engine = 'CYCLES'; S.cycles.samples = 64; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 560, 640; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.bake.use_selected_to_active = False
    for k, p in (('a', (0, -1.7, .12)), ('b', (1.15, -1.25, .22))):
        cam = D.cameras.new('c'); c = D.objects.new('c', cam); S.collection.objects.link(c); c.location = p; cam.angle = .62 if name != 'calavera' else .72; c.rotation_euler = (Vector((0, 0, .03)) - c.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = c; S.render.filepath = os.path.join(OUT, f'{name}_{k}.png'); bpy.ops.render.render(write_still=True)


import time
for n in NAMES:
    t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
    for d in P.devices: d.use = d.type == 'OPTIX'
    obs = {'calavera': calavera, 'rojo': rojo, 'dama': dama}[n]()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, n + '.glb'), use_selection=True, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_yup=True, export_apply=True)
    print('MODEL', n, [len(o.data.polygons) for o in obs], os.path.getsize(os.path.join(OUT, n + '.glb')) // 1024, 'KB', round(time.time() - t, 1), 's', flush=True)
    if PREVIEW: preview(obs, n)
