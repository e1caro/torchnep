# Look at the high models in clay: blender -b --factory-startup -P mira.py -- <folder> <name> <out.png> [views] [parts]
import bpy, sys, math, os, numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
D, N, OUT = A[:3]
VIEWS = (A[3] if len(A) > 3 else 'f,q,s,b,l,h,hs').split(',')         # or x:y:z:size:yaw:height, a place seen from near
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
P = bpy.context.preferences.addons['cycles'].preferences
P.compute_device_type = 'OPTIX'
P.get_devices()
for d in P.devices:
    d.use = d.type == 'OPTIX'
S.render.engine, S.cycles.device, S.cycles.samples, S.cycles.use_denoising = 'CYCLES', 'GPU', 48, True
S.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w')
S.world = w
w.use_nodes = True
next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.16, .19, .26, 1)
m = bpy.data.materials.new('c')
m.use_nodes = True
b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = (.62, .58, .50, 1), .7
lo, hi = [], []
for f in sorted(os.listdir(D)):
    if f.startswith(N + '_') and f.endswith('.npz') and 'pivots' not in f:
        z = np.load(f'{D}/{f}')
        p, t = z['p'], z['f']
        me = bpy.data.meshes.new(f)
        me.vertices.add(len(p)); me.vertices.foreach_set('co', np.c_[p[:, 0], -p[:, 2], p[:, 1]].ravel().astype(np.float32))
        me.loops.add(t.size); me.loops.foreach_set('vertex_index', t.ravel().astype(np.int32))
        me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, t.size, 3, dtype=np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
        me.update(calc_edges=True)
        me.materials.append(m)
        S.collection.objects.link(bpy.data.objects.new(f, me))
        lo.append(p.min(0)); hi.append(p.max(0))
        if 'cabeza' in f:
            hc = (p.min(0) + p.max(0)) / 2
lo, hi = np.min(lo, 0), np.max(hi, 0)
c = (lo + hi) / 2
for e, a, r in ((3.2, .06, (.95, .1, -.75)), (.5, .5, (1.2, 0, 2.2))):
    l = bpy.data.lights.new('l', 'SUN'); l.energy, l.angle = e, a
    o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.rotation_euler = r
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
H = 1000
S.render.resolution_y = H
ims = []
for v in VIEWS:
    spot = [float(e) for e in v.split(':')] if ':' in v else None
    face = v[0] == 'h' or spot is not None
    yaw, el, dist = {'f': (0, 0, 9), 'q': (38, 2, 9), 'r': (-38, 2, 9), 's': (90, 0, 9), 'b': (180, 0, 9), 'l': (15, -38, 12), 'h': (0, 0, 4), 'hq': (40, 0, 4), 'hl': (-25, -25, 4), 'hs': (90, 0, 4)}.get(v) or (spot[4], spot[5], 4)
    t = Vector((hc[0], -hc[2], hc[1])) if face and not spot else Vector((c[0], -c[2], c[1]))
    if spot:
        t = Vector((spot[0], -spot[2], spot[1]))
    a, e = math.radians(yaw), math.radians(el)
    co.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()
    size = spot[3] if spot else .62 if face else (hi[1] - lo[1]) * 1.04
    S.render.resolution_x = int(H * (.95 if face else max(.62, 1.02 * max(hi[0] - lo[0], hi[2] - lo[2]) / size)))
    cam.sensor_fit, cam.angle = 'VERTICAL', 2 * math.atan(size / 2 / dist)
    S.render.filepath = os.path.abspath(f'{OUT}_{len(ims)}.png')
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(S.render.filepath)
    x = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(x)
    ims.append(x.reshape(im.size[1], im.size[0], 4))
    os.remove(S.render.filepath)
x = np.concatenate(ims, 1)
im = bpy.data.images.new('all', x.shape[1], x.shape[0])
im.pixels.foreach_set(x.ravel())
im.filepath_raw, im.file_format = os.path.abspath(OUT), 'PNG'
im.save()
