"""Pictures of shapes alone, in grey clay, several side by side: to judge a head without its skin.
    blender -b --factory-startup -P gris.py -- <in.npz> <out.png> [angles 0,35,90] [w h samples]
in.npz: names, and for each name <n>_v (V,3) mm in the frame of comun.py, <n>_t (T,3), <n>_m (T,) 0 skin 1 white of the eye 2 iris 3 teeth 4 gums 5 lashes. One row per name, one column per angle."""
import bpy, sys, math, numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; Z = np.load(A[0]); ANG = [float(x) for x in (A[2] if len(A) > 2 else '0,35,90').split(',')]; W, H, SPP = [int(x) for x in A[3:6]] if len(A) > 5 else (520, 660, 48)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
for d in P.devices: d.use = d.type == 'OPTIX'
S.render.engine = 'CYCLES'; S.cycles.device = 'GPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.render.film_transparent = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.10, .105, .115, 1)
def mat(c, r):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; return m
MATS = [mat((.42, .40, .385), .5), mat((.75, .75, .74), .08), mat((.06, .045, .035), .08), mat((.7, .68, .62), .2), mat((.35, .16, .15), .25), mat((.02, .02, .02), .6)]
N = [str(x) for x in Z['names']]; root = bpy.data.objects.new('r', None); S.collection.objects.link(root); obs = []
for n in N:
    v = Z[n + '_v'] / 1000; me = bpy.data.meshes.new(n); me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in v], [], [tuple(map(int, t)) for t in Z[n + '_t']]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    for m in MATS: me.materials.append(m)
    me.polygons.foreach_set('material_index', Z[n + '_m'].astype(np.int32)); o = bpy.data.objects.new(n, me); S.collection.objects.link(o); o.parent = root; obs.append(o)
for p, e, s, c in (((-.9, -1.1, .8), 13, .35, (1, .97, .92)), ((1.2, -.7, .1), 4, .9, (.8, .9, 1)), ((.5, 1.2, .7), 10, .4, (1, 1, 1))):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, s, c; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, -.03)) - o.location).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.sensor_width = 24; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); S.camera = c; S.render.resolution_x, S.render.resolution_y = W, H
D = float(A[6]) if len(A) > 6 else 1.25; Y = float(A[7]) if len(A) > 7 else -.02; piv = .055
c.location = (0, -D, Y); c.rotation_euler = (Vector((0, 0, Y)) - c.location).to_track_quat('-Z', 'Y').to_euler(); rows = []
for o in obs:
    for q in obs: q.hide_render = q is not o
    row = []
    for a in ANG:
        r = math.radians(a); root.rotation_euler = (0, 0, r); root.location = (0, 0, 0) ; root.location = Vector((0, -.0, 0)) - (root.rotation_euler.to_matrix() @ Vector((0, piv, 0))) + Vector((0, piv, 0))
        f = A[1] + '.tmp.png'; S.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f, check_existing=False); px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px); row.append(px.reshape(H, W, 4)); bpy.data.images.remove(im)
    rows.append(np.concatenate(row, 1))
F = np.concatenate(rows[::-1], 0); im = bpy.data.images.new('o', F.shape[1], F.shape[0]); im.pixels.foreach_set(F.ravel()); im.filepath_raw = A[1]; im.file_format = 'PNG'; im.save()
import os; os.remove(A[1] + '.tmp.png'); print('GREY', A[1])
