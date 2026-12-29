# Portraits of the heads, close, in the light of a street lantern.  blender -b --factory-startup -P retrato.py -- <dir> <outDir> name,name [w h spp] [angles in degrees, comma separated]
import bpy, sys, os, json, math, numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, NAMES = A[0], A[1], A[2].split(','); W, H, SPP = [int(x) for x in A[3:6]] if len(A) > 5 else (720, 860, 96); ANG = [float(x) for x in A[6].split(',')] if len(A) > 6 else [-18, 48]
FEM = 'espe madeja remedios paqui encarna seno vieja tejedora'.split(); os.makedirs(OUT, exist_ok=True); rd = lambda n, k, t=np.float32: np.fromfile(f'{SRC}/{n}/{k}.bin', t)


def mat(n, part, meta):
    m = bpy.data.materials.new(part); m.use_nodes = True; T, L = m.node_tree.nodes, m.node_tree.links; b = next(x for x in T if x.type == 'BSDF_PRINCIPLED'); tx = {}
    for k in meta['tex']:
        i = T.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{SRC}/{n}/{part}_{k}.png'); i.image.colorspace_settings.name = 'sRGB' if k == 'c' else 'Non-Color'; tx[k] = i
    L.new(tx['c'].outputs[0], b.inputs['Base Color'])
    if 'n' in tx: nm = T.new('ShaderNodeNormalMap'); L.new(tx['n'].outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], b.inputs['Normal'])
    if part == 'head':
        b.inputs['Subsurface Weight'].default_value = .22; b.inputs['Subsurface Radius'].default_value = (.0055, .0022, .0011); b.inputs['Subsurface Scale'].default_value = 1; b.inputs['Roughness'].default_value = .46
        uv = T.new('ShaderNodeTexCoord'); sp = T.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sp.inputs[0]); c = T.new('ShaderNodeMath'); c.operation = 'COMPARE'; c.inputs[1].default_value, c.inputs[2].default_value = .275, .07; L.new(sp.outputs[0], c.inputs[0]); d = T.new('ShaderNodeMath'); d.operation = 'LESS_THAN'; d.inputs[1].default_value = .155; L.new(sp.outputs[1], d.inputs[0]); e = T.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; L.new(c.outputs[0], e.inputs[0]); L.new(d.outputs[0], e.inputs[1]); r = T.new('ShaderNodeMapRange'); L.new(e.outputs[0], r.inputs['Value']); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .46, .06; L.new(r.outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = .42; L.new(tx['c'].outputs[1], b.inputs['Alpha'])
    return m


for n in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
    for d in P.devices: d.use = d.type == 'OPTIX'
    S.render.engine = 'CYCLES'; S.cycles.device = 'GPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.cycles.transparent_max_bounces = 24
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.035, .045, .075, 1)
    eye = (1.612, .029) if n[2:] in FEM else (1.686, .094); root = bpy.data.objects.new('r', None); S.collection.objects.link(root); meta = json.load(open(f'{SRC}/{n}/meta.json'))
    for part, mt in meta.items():
        p = rd(n, part + '_pos').reshape(-1, 3).copy(); p[:, 1] -= eye[0]; p[:, 2] -= eye[1] - .05; f = rd(n, part + '_idx', np.uint32).reshape(-1, 3); uv = rd(n, part + '_uv').reshape(-1, 2)
        me = bpy.data.meshes.new('m'); me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in p], [], [tuple(map(int, t)) for t in f]); u = me.uv_layers.new(); u.data.foreach_set('uv', np.stack([uv[f.ravel(), 0], 1 - uv[f.ravel(), 1]], 1).ravel().astype(np.float32)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); N = rd(n, part + '_nrm').reshape(-1, 3)
        try: me.normals_split_custom_set_from_vertices([(float(a), float(-c), float(b)) for a, b, c in N])
        except Exception as e: print('normals', e)
        me.materials.append(mat(n, part, mt)); o = bpy.data.objects.new('o', me); S.collection.objects.link(o); o.parent = root
    for p, e, s, c in (((-.75, -1.0, .75), 17, .30, (1, .80, .56)), ((1.1, -.55, .05), 5, .8, (.50, .66, 1)), ((.45, 1.1, .6), 14, .35, (1, .72, .45)), ((-.8, .9, .5), 7, .35, (.6, .75, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, s, c; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, -.03)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.sensor_width = 24; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); c.location = (0, -1.05, .0); c.rotation_euler = (Vector((0, 0, -.028)) - c.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = c; S.render.resolution_x, S.render.resolution_y = W, H
    for i, a in enumerate(ANG): root.rotation_euler = (0, 0, math.radians(a)); S.render.filepath = f'{OUT}/{n[2:]}_{i}.png'; bpy.ops.render.render(write_still=True)
    print('PORTRAIT', n, flush=True)
