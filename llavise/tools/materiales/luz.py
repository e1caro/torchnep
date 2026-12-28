# How much of the sky every point of a relief sees, bounce of the neighbouring colour included (Cycles):
#   blender -b --factory-startup -P luz.py -- NAME[,NAME] dir [size=1024] [samples=192]      reads dir/NAME.npz, writes dir/NAME_luz.npy
import bpy, sys, os, math, numpy as np
import OpenImageIO as oiio
a = sys.argv[sys.argv.index('--') + 1:]; names, d = a[0].split(','), a[1]; N = int(a[2]) if len(a) > 2 else 1024; spp = int(a[3]) if len(a) > 3 else 192

def gpu(sc):
    sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            p.compute_device_type = t; p.get_devices()
            if any(x.type == t for x in p.devices):
                for x in p.devices: x.use = x.type == t
                sc.cycles.device = 'GPU'; return
        except Exception: pass

for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; gpu(sc); z = np.load(f'{d}/{name}.npz'); W = float(z['W']); H = z['H']; C = z['C'].astype(np.float32); M = H.shape[0]; q = max(1, M // N); n = M // q
    H = H[:n * q, :n * q].reshape(n, q, n, q).mean((1, 3)); C = C[:n * q, :n * q].reshape(n, q, n, q, 3).mean((1, 3)) / 255; C = np.where(C > 0.04045, ((C + 0.055) / 1.055) ** 2.4, C / 12.92)
    k = n + 1; i = np.arange(k); X, Y = np.meshgrid(i / n * W, i / n * W); Z = H[np.ix_(i % n, i % n)]; P = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32); v = (i[:-1, None] * k + i[None, :-1]).ravel(); F = np.stack([v, v + 1, v + k + 1, v + k], -1).astype(np.int32)
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); at = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); col = np.ones((len(P), 4), np.float32); col[:, :3] = C[np.ix_(i % n, i % n)].reshape(-1, 3); at.data.foreach_set('color', col.ravel())
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeVertexColor'); t.layer_name = 'col'; nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; me.materials.append(m)
    for ox in (-1, 0, 1):
        for oy in (-1, 0, 1): o = bpy.data.objects.new('t', me); o.location = (ox * W, oy * W, 0); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = W; cam.location = (W / 2, W / 2, 5); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.resolution_x = sc.render.resolution_y = N; sc.render.resolution_percentage = 100; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; f = os.path.abspath(f'{d}/{name}_luz.exr'); sc.render.filepath = f
    bpy.ops.render.render(write_still=True); im = oiio.ImageBuf(f).get_pixels(oiio.FLOAT)[..., :3][::-1]; A = im.mean(-1) / np.maximum(C if n == N else np.repeat(np.repeat(C, N // n, 0), N // n, 1), 0.01).mean(-1); np.save(f'{d}/{name}_luz.npy', np.clip(A, 0, 1.2).astype(np.float32)); os.remove(f); print('LUZ', name, float(A.min()), float(A.mean()), flush=True)
