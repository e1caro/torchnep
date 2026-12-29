# Steam: sixteen puffs, four of each age (thick and round above, torn and thin below), lit three ways.
#   blender -b --factory-startup -P vapor.py -- outDir [cell=256] [samples=96]      then:  python vapor.py outDir assets/estacion/vapor.webp
# The sheet: red the light from above, green the light from below, blue the light of the air, alpha how much it hides.
import sys, os
try: import bpy
except ImportError: bpy = None
if bpy:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from forja import *
    a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; C = int(a[1]) if len(a) > 1 else 256; S = int(a[2]) if len(a) > 2 else 96; os.makedirs(OUT, exist_ok=True); sc = limpia(); sc.view_settings.view_transform = 'Raw'
    m = bpy.data.materials.new('v'); N = Nodos(m); T = N.n('TexCoord'); mp = N.n('Mapping'); N.l(T.outputs['Object'], mp.inputs[0]); ns = N.n('TexNoise', noise_dimensions='3D'); N.l(mp.outputs[0], ns.inputs['Vector']); ns.inputs['Detail'].default_value = 9; big = N.n('TexNoise'); N.l(mp.outputs[0], big.inputs['Vector']); big.inputs['Scale'].default_value = 1.5; big.inputs['Detail'].default_value = 2
    ln = N.n('VectorMath', operation='LENGTH'); N.l(T.outputs['Object'], ln.inputs[0]); amp = N.n('Value'); amp2 = N.n('Value'); den = N.n('Value'); sof = N.n('Value')
    f = N.m('ADD', N.m('ADD', ln.outputs['Value'], N.m('MULTIPLY', N.m('SUBTRACT', ns.outputs[0], 0.5), amp.outputs[0])), N.m('MULTIPLY', N.m('SUBTRACT', big.outputs[0], 0.5), amp2.outputs[0])); d = N.m('DIVIDE', N.m('SUBTRACT', 0.62, f), sof.outputs[0], clamp=True); d = N.m('MULTIPLY', N.m('MULTIPLY', d, d), den.outputs[0]); edge = N.step(0.98, 0.80, ln.outputs['Value']); d = N.m('MULTIPLY', d, edge)
    vol = N.n('VolumePrincipled'); vol.inputs['Color'].default_value = (0.96, 0.96, 0.96, 1); vol.inputs['Anisotropy'].default_value = 0.25; N.l(d, vol.inputs['Density']); o = N.n('OutputMaterial'); N.l(vol.outputs[0], o.inputs['Volume'])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16); bpy.context.object.data.materials.append(m)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = 2.0; c.location = (0, 0, 5); sc.collection.objects.link(c); sc.camera = c      # up is +y
    def sol(rx, ry, e): l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.angle = 0.3; l.rotation_euler = (rx, ry, 0); sc.collection.objects.link(l); return l
    arriba = sol(-PI / 2 + 0.35, 0.3, 4.0); abajo = sol(PI / 2 - 0.5, -0.25, 4.0); bg = sc.world.node_tree.nodes['Background']
    sc.render.resolution_x = sc.render.resolution_y = C; sc.cycles.samples = S; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.volume_bounces = 6; sc.cycles.max_bounces = 8
    if hasattr(sc.cycles, 'volume_step_rate'): sc.cycles.volume_step_rate = 0.5
    import OpenImageIO as oiio
    for i in range(16):
        e = i // 4; mp.inputs['Location'].default_value = (i * 7.3, i * 3.1, i * 5.7); ns.inputs['Scale'].default_value = [2.4, 2.2, 2.0, 1.9][e]; ns.inputs['Roughness'].default_value = [0.56, 0.6, 0.64, 0.68][e]; amp.outputs[0].default_value = [0.9, 1.2, 1.6, 2.1][e]; amp2.outputs[0].default_value = [0.5, 0.7, 0.9, 1.0][e]; den.outputs[0].default_value = [26, 15, 9, 6][e]; sof.outputs[0].default_value = [0.22, 0.32, 0.45, 0.6][e]; L = []
        for k in range(3):
            arriba.hide_render = k != 0; abajo.hide_render = k != 1; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0 if k == 2 else 0.0; fp = f'{OUT}/t.exr'; sc.render.filepath = os.path.abspath(fp); bpy.ops.render.render(write_still=True); q = oiio.ImageBuf(fp).get_pixels(oiio.FLOAT); L.append(q[..., 0]); al = q[..., 3]
        np.save(f'{OUT}/v{i:02d}.npy', np.stack(L + [al], -1).astype(np.float16)); print('NUBE', i, float(al.max()), float(L[0].max()), float(L[1].max()), float(L[2].max()), flush=True)
else:
    import numpy as np; from PIL import Image
    d, out = sys.argv[1:3]; A = [np.load(f'{d}/v{i:02d}.npy').astype(np.float32) for i in range(16)]; n = A[0].shape[0]; W = np.zeros((4 * n, 4 * n, 4), np.float32); mx = [max(np.percentile(a[..., k][a[..., 3] > 0.3] / a[..., 3][a[..., 3] > 0.3], 99) for a in A) for k in range(3)]
    yy, xx = np.mgrid[0:n, 0:n]; r = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) / (n / 2); fade = np.clip((0.98 - r) / 0.16, 0, 1)
    for i, a in enumerate(A): y, x = divmod(i, 4); al = a[..., 3] * fade; W[y * n:(y + 1) * n, x * n:(x + 1) * n] = np.concatenate([np.clip(a[..., k:k + 1] / np.maximum(a[..., 3:], 0.02) / mx[k], 0, 1) ** 0.8 for k in range(3)] + [al[..., None]], -1)
    Image.fromarray(np.clip(W * 255 + 0.5, 0, 255).astype(np.uint8), 'RGBA').save(out, quality=82, method=6, exact=True); print(out, os.path.getsize(out) >> 10, 'KB', mx)
