"""Quick clay picture of draped cloth, several views in one image.  blender -b --factory-startup -P foto.py -- <in.npz> <out.png> [samples] [views: f,s,b,34] [zoom y0,y1]
The npz holds any number of meshes: <name>_X (points), <name>_T (triangles), <name>_c (colour, 3), optional <name>_r (roughness), <name>_uv + <name>_tela."""
import bpy, sys, numpy as np, math
A = sys.argv[sys.argv.index('--') + 1:]; D = np.load(A[0]); out = A[1]; spp = int(A[2]) if len(A) > 2 else 48; vistas = (A[3] if len(A) > 3 else 'f,s,b,q').split(','); y0, y1 = map(float, (A[4] if len(A) > 4 else '0,1.75').split(',')); cx = float(A[5]) if len(A) > 5 else 0
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(sc.objects)]; n = 0; nom = [k[:-2] for k in D if k.endswith('_X')]
ang = {'f': 0, 's': 90, 'b': 180, 'd': 270, 'q': 35, 'r': -35, 't': 215}; w = (y1 - y0) * (.62 if len(A) <= 6 else float(A[6])); M = []
for k in nom:
    X, T = D[k + '_X'], D[k + '_T']; m = bpy.data.meshes.new(k); m.from_pydata(np.c_[X[:, 0], -X[:, 2], X[:, 1]].tolist(), [], T.tolist()); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); t = bpy.data.materials.new(k); t.use_nodes = True; b = t.node_tree.nodes['Principled BSDF']; c = D[k + '_c'] if k + '_c' in D else (.6, .6, .6); b.inputs['Base Color'].default_value = (*map(float, c), 1); b.inputs['Roughness'].default_value = float(D[k + '_r']) if k + '_r' in D else .85
    if 'cuerpo' not in k: b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .4
    m.materials.append(t); M.append(m)
for i, v in enumerate(vistas):
    a = math.radians(ang[v])
    for m in M: o = bpy.data.objects.new(m.name + str(i), m); sc.collection.objects.link(o); o.rotation_euler.z = -a; o.location.x = i * w - cx * math.cos(a)
L = len(vistas) * w; bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); f = bpy.data.materials.new('suelo'); f.use_nodes = True; f.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .29, .28, 1); bpy.context.object.data.materials.append(f)
def luz(p, r, e, s, c=(1, 1, 1)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = c; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = r
s = bpy.data.lights.new('sol', 'SUN'); s.energy = 3.2; s.angle = .05; s.color = (1, .95, .88); o = bpy.data.objects.new('sol', s); sc.collection.objects.link(o); o.rotation_euler = (math.radians(52), 0, math.radians(-38)); W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.world = W
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; H = y1 - y0; cam.ortho_scale = max(L, H); c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); e = math.radians(4); c.location = (L / 2 - w / 2, -12 * math.cos(e), (y0 + y1) / 2 + 12 * math.sin(e)); c.rotation_euler = (math.pi / 2 - e, 0, 0); sc.camera = c
px = 1000 if H < L * .6 else 1100; sc.render.resolution_y = px; sc.render.resolution_x = int(px * L / H); sc.render.engine = 'CYCLES'; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in P.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
