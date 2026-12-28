# How much of the sky each point of the things sees (Cycles). Called by taller.py:  blender -b --factory-startup -P taller_sombra.py -- net.npz out.npy samples metres
import bpy, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from malla import limpia
a = sys.argv[sys.argv.index('--') + 1:]; z = np.load(a[0]); P, Q, O = z['P'], z['Q'], z['O']; sc = limpia(int(a[2])); sc.world.light_settings.distance = float(a[3]); out = np.ones(len(P), np.float32); m = bpy.data.materials.new('m'); m.use_nodes = True
sc.render.bake.target = 'VERTEX_COLORS'; sc.cycles.use_denoising = False
for n, (i0, i1, suelo) in enumerate(O):
    p = P[i0:i1]; f = Q[(Q[:, 0] >= i0) & (Q[:, 0] < i1)] - i0; me = bpy.data.meshes.new('o'); me.vertices.add(len(p)); me.vertices.foreach_set('co', p.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    at = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); me.materials.append(m); s = None
    if suelo: y = float(p[:, 1].min()) - 0.0005; r = 8.0; g = bpy.data.meshes.new('s'); g.from_pydata([(-r, y, -r), (-r, y, r), (r, y, r), (r, y, -r)], [], [(0, 1, 2, 3)]); s = bpy.data.objects.new('s', g); sc.collection.objects.link(s)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); c = np.empty(len(p) * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', c); out[i0:i1] = c.reshape(-1, 4)[:, 0]; bpy.data.objects.remove(o); s and bpy.data.objects.remove(s)
np.save(a[1], out); print('SOMBRA', len(O), 'things', len(P), 'points, mean', float(out.mean()), flush=True)
