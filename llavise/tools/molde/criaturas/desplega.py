# blender -b --factory-startup -P desplega.py -- in.npz out.npz [angle] [margin] [triangles]     (first makes it lighter, if a number of triangles is given) lays a mesh out flat (V, F -> V, N, U, F with corners split where the picture is cut)
import bpy, sys, numpy as np, math
a = sys.argv[sys.argv.index('--') + 1:]; d = np.load(a[0]); V, F = d['V'], d['F']; bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new('m'); m.from_pydata(V.tolist(), [], F.tolist()); m.update(); o = bpy.data.objects.new('o', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); m.shade_smooth()
if len(a) > 4 and int(a[4]) < len(F): q = o.modifiers.new('d', 'DECIMATE'); q.ratio = int(a[4]) / len(F); q.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); m = o.data; V = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import solapa
f3 = np.zeros(len(m.polygons) * 3, int); m.polygons.foreach_get('vertices', f3); f3 = f3.reshape(-1, 3); own, ed = solapa.charts(V, f3, float(a[2]) if len(a) > 2 else 62, 22)
cut = np.zeros(len(m.edges), bool); ev = np.zeros(len(m.edges) * 2, int); m.edges.foreach_get('vertices', ev)
for i, (p, q) in enumerate(np.sort(ev.reshape(-1, 2), 1).tolist()): fs = ed.get((p, q), []); cut[i] = len(fs) != 2 or own[fs[0]] != own[fs[1]]
m.edges.foreach_set('use_seam', cut); m.uv_layers.new(name='uv'); m.update(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0.0); bpy.ops.object.mode_set(mode='OBJECT'); m = o.data; print('cut in', own.max() + 1)
def read():
    n = len(m.loops); vi = np.zeros(n, int); m.loops.foreach_get('vertex_index', vi); uv = np.zeros(n * 2); m.uv_layers.active.data.foreach_get('uv', uv); ls = np.zeros(len(m.polygons), int); m.polygons.foreach_get('loop_start', ls); return vi, uv.reshape(-1, 2), ls
vi, uv, ls = read(); L = ls[:, None] + np.arange(3); X = V[vi[L]]; cr = np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]); a3 = np.linalg.norm(cr, axis=1) / 2 + 1e-14; flat = 0
# a piece that came out badly (small ones, or stretched) is laid out by looking at it straight; and every piece gets the room its surface has
for k in range(own.max() + 1):
    g = np.where(own == k)[0]; top = 1e9; q = uv[L[g]]; e1, e2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; a2 = (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; big = a3[g] > 0.02 * a3[g].max(); rr = a2[big] / a3[g][big]
    if len(g) < 6 or not np.isfinite(q).all() or rr.min() * rr.max() <= 0 or np.percentile(np.abs(rr), 95) > 5 * np.percentile(np.abs(rr), 5):
        n = cr[g].sum(0); n = n / np.linalg.norm(n) if np.linalg.norm(n) > 1e-13 else np.array([0, 0, 1.0]); u = np.cross([0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0], n); u /= np.linalg.norm(u); w = np.cross(n, u); q = np.stack([X[g] @ u, X[g] @ w], 2); e1, e2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; a2 = (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; flat += 1; top = 1.6
    z = min(top, np.sqrt(a3[g].sum() / (np.abs(a2).sum() + 1e-14))); q = (q - q.reshape(-1, 2).min(0)) * z; uv[L[g]] = q + [(k % 64) * 40.0, (k // 64) * 40.0]
m.uv_layers.active.data.foreach_set('uv', uv.ravel()); m.update(); print('laid out by looking at them:', flat)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.002, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); m = o.data; vi, uv, ls = read()
# the unfolding lays a fold over its neighbour, and leaves most of the picture empty: what lies over something else is cut off, and all is packed again
L = ls[:, None] + np.arange(3); ed = {}; near = []; q = np.round(uv * 1e5).astype(np.int64)
for f in range(len(L)):
    for i in range(3):
        a_, b_ = L[f, i], L[f, (i + 1) % 3]; ka, kb = (int(vi[a_]), *q[a_].tolist()), (int(vi[b_]), *q[b_].tolist()); k = (ka, kb) if ka < kb else (kb, ka)
        if k in ed: near.append((ed[k], f))
        else: ed[k] = f
piece, bad = solapa.apart(uv, L, near); uv[L.ravel()] += np.repeat(np.c_[piece % 64, piece // 64] * 3.0, 3, 0); m.uv_layers.active.data.foreach_set('uv', uv.ravel()); m.update()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=float(a[3]) if len(a) > 3 else 0.006, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); m = o.data
vi, uv, ls = read(); no = np.zeros(len(V) * 3); m.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); print('unfolded: pieces', piece.max() + 1, 'pairs that lay over each other', bad)
key, first, inv = np.unique(np.c_[vi, np.round(uv * 1e5)].astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F2 = np.stack([inv[ls], inv[ls + 1], inv[ls + 2]], 1); np.savez(a[1], V=V[vi[first]], N=no[vi[first]], U=np.c_[uv[first, 0], 1 - uv[first, 1]], F=F2, of=vi[first]); print('unfolded', len(F2), 'triangles', len(first), 'corners')
