"""blender -b --factory-startup -P ao_bake.py -- <in.npz> <out.npy> [size] [samples] : how open each place of the head is, on the common picture.
in.npz: v (V,3) mm, t (T,3), uv (T,3,2) corners, extra_v, extra_t: what else casts shade (the eyes)."""
import bpy, sys, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; Z = np.load(A[0]); S = int(A[2]) if len(A) > 2 else 1024; N = int(A[3]) if len(A) > 3 else 96
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
for d in P.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = N; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .11
def mesh(n, v, t, uv=None):
    me = bpy.data.meshes.new(n); v = v / 1000; me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in v], [], [tuple(map(int, x)) for x in t]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o)
    if uv is not None: l = me.uv_layers.new(name='u'); q = uv.reshape(-1, 2).copy(); q[:, 1] = 1 - q[:, 1]; l.data.foreach_set('uv', q.astype(np.float32).ravel())
    return o
o = mesh('h', Z['v'], Z['t'], Z['uv']); mesh('e', Z['extra_v'], Z['extra_t']); im = bpy.data.images.new('ao', S, S, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; o.data.materials.append(m)
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='AO', margin=8, use_clear=True); px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); np.save(A[1], px.reshape(S, S, 4)[::-1, :, 0].astype(np.float16)); print('AO', A[1])
