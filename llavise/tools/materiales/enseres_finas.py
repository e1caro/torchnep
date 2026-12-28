# The things of the street with more triangles, for high and ultra: the light meshes that are shipped, cut smaller and laid on the fine sculpture of enseres.py.
# Same sheet, same uv, same shading normals (the normal map was baked against them): only the shape gets rounder.
#   node enseres_finas.mjs abre assets/props/enseres.glb work ; blender -b --factory-startup -P enseres_finas.py -- work ; node enseres_finas.mjs cierra work assets/props/enseres_f.glb
import bpy, bmesh, sys, os, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); work = sys.argv[sys.argv.index('--') + 1]
src = open(D + '/enseres.py', encoding='utf8').read(); sys.argv = ['x', '--', work]; exec(compile(src[:src.index('sc = limpia(')], 'enseres.py', 'exec')); limpia(1)      # its drawings, without the baking
LO = json.load(open(work + '/lo.json')); out = {}
PASO = dict(farol=0.012, brazo=0.012, farola=0.03, barril=0.02, silla=0.014, tiesto=0.016, tinaja=0.035, cantaro=0.014, cesto=0.012, fuente=0.035, caja=0.022, mesa=0.018); CAJA = {'farola': 0.02, 'fuente': 0.05, 'tinaja': 0.03, 'barril': 0.014, 'tiesto': 0.014, 'caja': 0.012, 'mesa': 0.01, 'cesto': 0.012}
for n, m in LO.items():
    f, k = PIEZAS[n]; H = Pieza(True, k); f(H); o = H.objeto(n + '_hi'); me = o.data; V_ = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V_); V_ = V_.reshape(-1, 3); T = BVHTree.FromPolygons([tuple(v) for v in V_.tolist()], [tuple(p.vertices) for p in me.polygons])
    P, N, U, C = (np.array(m[q], np.float32).reshape(-1, d) for q, d in (('p', 3), ('n', 3), ('u', 2), ('t', 1))); I = np.array(m['i']).reshape(-1, 3)
    key = np.round(P / 2e-5).astype(np.int64); _, a, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); B = bmesh.new(); vs = [B.verts.new(P[i]) for i in a]; lu, ln, lt = B.loops.layers.float_vector.new('u'), B.loops.layers.float_vector.new('n'), B.loops.layers.float.new('t'); bad = 0
    for t in I:
        w = [vs[inv[i]] for i in t]
        if len(set(w)) < 3: bad += 1; continue
        try: fc = B.faces.new(w)
        except ValueError: bad += 1; continue
        for l, i in zip(fc.loops, t): l[lu] = (*U[i], 0); l[ln] = N[i]; l[lt] = C[i, 0]
    base = len(B.faces)
    for _ in range(5):
        E = [e for e in B.edges if e.calc_length() > PASO[n]]
        if not E or len(B.faces) > 60000: break
        bmesh.ops.subdivide_edges(B, edges=E, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(B, faces=[q for q in B.faces if len(q.verts) > 3])
    c = CAJA.get(n, 0.006); hit = 0; mv = []
    for v in B.verts:
        d = Vector((0, 0, 0))
        for l in v.link_loops: d += Vector(l[ln]).normalized() * l.calc_angle()
        if d.length < 1e-6: mv.append(None); continue
        d.normalize(); h = T.ray_cast(v.co + d * c, -d, c * 2)
        if h[0] is None: h = T.find_nearest(v.co, c)
        mv.append(h[0]); hit += h[0] is not None
    for v, h in zip(B.verts, mv):
        if h is not None: v.co = h
    for _ in range(1): bmesh.ops.smooth_vert(B, verts=[v for v in B.verts if len(v.link_edges) > 3 and max(e.calc_face_angle(0) for e in v.link_edges if e.is_manifold or 1) < 0.6], factor=0.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    p, nn, u, t = [], [], [], []
    for fc in B.faces:
        for l in fc.loops: p += [round(x, 5) for x in l.vert.co]; q = Vector(l[ln]).normalized(); nn += [round(x, 4) for x in q]; u += [round(x, 5) for x in l[lu][:2]]; t.append(round(l[lt]))
    out[n] = dict(p=p, n=nn, u=u, t=t); print('FINA', n, 'light', len(I), 'bad', bad, 'cut', len(B.faces), 'laid', f'{hit}/{len(B.verts)}', flush=True); B.free(); bpy.data.objects.remove(o)
json.dump(out, open(work + '/finas.json', 'w'))
