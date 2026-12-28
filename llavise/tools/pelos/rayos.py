# Blender, without a window: what numpy cannot do by itself.   blender -b --factory-startup -P rayos.py -- <in.npz> <out.npz>
# occlusion: V, F (what is in the way), P, N (where it is asked and which way it looks), reach, rays  ->  O, 0 open .. 1 shut
# cloth: CV, CF (the sheet), pin (0..1), BV, BF (what it falls on), frames, and the numbers of the stuff  ->  X, where it has come to rest
import bpy, sys, numpy as np
from mathutils.bvhtree import BVHTree
src, dst = sys.argv[sys.argv.index('--') + 1:][:2]; Z = np.load(src, allow_pickle=False); out = {}
for k in [k[:-2] for k in Z.files if k.endswith('_P')]:
    V, F, P, N = (Z[f'{k}_{x}'] for x in 'VFPN'); reach, rays = float(Z[k + '_reach']), int(Z[k + '_rays']); T = BVHTree.FromPolygons([tuple(map(float, v)) for v in V], [tuple(map(int, f)) for f in F]); i = np.arange(rays) + .5; g = i * 2.399963; r = np.sqrt(i / rays); D = np.stack([r * np.cos(g), r * np.sin(g), np.sqrt(1 - r * r)], 1); O = np.zeros(len(P))
    A = np.where(np.abs(N[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); T1 = np.cross(A, N); T1 /= np.linalg.norm(T1, axis=1, keepdims=True); T2 = np.cross(N, T1); rng = np.random.default_rng(1); w = rng.uniform(0, 6.283, len(P))
    for j in range(len(P)):
        c, s = np.cos(w[j]), np.sin(w[j]); d = (D[:, :1] * c - D[:, 1:2] * s) * T1[j] + (D[:, :1] * s + D[:, 1:2] * c) * T2[j] + D[:, 2:] * N[j]; o = (P[j] + N[j] * .8).tolist(); a = 0.
        for q in d.tolist():
            h = T.ray_cast(o, q, reach)
            if h[0] is not None and h[3] < 3: h = T.ray_cast([h[0][c] + q[c] * .1 for c in range(3)], q, reach)      # what is in the way is a coarser copy: it can pass a little over the point itself
            if h[0] is not None: a += 1 - (h[3] / reach) ** 1.5
        O[j] = a / rays
    out[k + '_O'] = O
if 'CV' in Z.files:
    S = .01; mk = lambda n, V, F: (lambda m: (m.from_pydata((V * S)[:, [0, 2, 1]].tolist(), [], F[:, ::-1].tolist()), m.update(), bpy.data.objects.new(n, m))[-1])(bpy.data.meshes.new(n)); C = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]       # centimetres as metres: the solver is easier at that size
    cl, bo = mk('tela', Z['CV'], Z['CF']), mk('cabeza', Z['BV'], Z['BF']); [C.collection.objects.link(o) for o in (cl, bo)]; bo.modifiers.new('c', 'COLLISION'); bo.collision.thickness_outer = float(Z['gap']) * S; bo.collision.cloth_friction = 30
    g = cl.vertex_groups.new(name='pin'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(Z['pin']) if w > 0]; m = cl.modifiers.new('t', 'CLOTH'); s = m.settings; s.quality = 10; s.mass = float(Z['mass']); s.tension_stiffness = s.compression_stiffness = float(Z['tension']); s.shear_stiffness = float(Z['shear']); s.bending_stiffness = float(Z['bend']); s.air_damping = 3; s.vertex_group_mass = 'pin'; s.shrink_min = float(Z['shrink']); m.collision_settings.collision_quality = 4; m.collision_settings.distance_min = float(Z['gap']) * S; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = min(float(Z['gap']), 2.5) * S * .7
    if 'puff' in Z.files: s.use_pressure = True; s.uniform_pressure_force = float(Z['puff'])
    n = int(Z['frames']); m.point_cache.frame_end = n; C.frame_end = n
    for f in range(1, n + 1): C.frame_set(f)
    e = cl.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; X = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', X); out['X'] = X.reshape(-1, 3)[:, [0, 2, 1]] / S
np.savez(dst, **out)
