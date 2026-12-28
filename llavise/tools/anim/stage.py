"""Blender side: the armature with the cast's own joint frames, a body skinned to it, poses to actions and back, pictures."""
import bpy, json, os
from mathutils import Matrix, Quaternion
from rig import *
FPS = 30
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = FPS
def armature(r):
    d = bpy.data.armatures.new('rig_' + r.sex); o = bpy.data.objects.new('cast_' + r.sex, d); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for i in r.order:
        b = d.edit_bones.new(r.joints[i]); b.length = .05; q = r.wq[i]; b.matrix = Matrix.LocRotScale(r.wp[i], Quaternion((q[3], q[0], q[1], q[2])), None); b.length = .05
        if r.parent[i] >= 0: b.parent = d.edit_bones[r.joints[r.parent[i]]]
    bpy.ops.object.mode_set(mode='OBJECT'); o.rotation_euler = (pi / 2, 0, 0)          # the figure is Y up, Blender is Z up
    for b in o.pose.bones: b.rotation_mode = 'QUATERNION'
    return o
def body(o, r, data, part, color=(.55, .5, .46)):
    L = json.load(open(os.path.join(data, f'mesh_{part}.json'))); out = []
    for k in L:
        P = np.array(k['pos']).reshape(-1, 3); me = bpy.data.meshes.new(part); me.from_pydata(P.tolist(), [], np.array(k['idx']).reshape(-1, 3).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = bpy.data.objects.new(part, me); bpy.context.scene.collection.objects.link(m); m.parent = o
        J, W = np.array(k['joints']).reshape(-1, 4), np.array(k['weights']).reshape(-1, 4); G = {}
        for v in range(len(P)):
            for j, w in zip(J[v], W[v]):
                if w > 0: g = G.get(j) or G.setdefault(j, m.vertex_groups.new(name=r.joints[j])); g.add([v], float(w), 'ADD')
        a = m.modifiers.new('rig', 'ARMATURE'); a.object = o; mt = bpy.data.materials.new(part); mt.diffuse_color = (*color, 1); mt.roughness = .8; me.materials.append(mt); out.append(m)
    return out
def basis(r, p, i): return qm(qi(r.q[i]), p.q[i])
def action(o, r, name, poses, step=1, cyclic=False):
    """Keys a list of poses, one every `step` frames, as an action of the armature."""
    if o.animation_data is None: o.animation_data_create()
    a = bpy.data.actions.new(f'{r.sex}_{name}'); a.use_fake_user = True; o.animation_data.action = a; P = r.id['Pelvis']; n = len(poses); fr = np.arange(n) * step
    def curve(path, idx, v, grp): f = a.fcurve_ensure_for_datablock(o, path, index=idx, group_name=grp); f.keyframe_points.add(n); f.keyframe_points.foreach_set('co', np.stack([fr, v], 1).ravel().astype(np.float32)); f.keyframe_points.foreach_set('interpolation', [1] * n); f.update(); return f
    for i in r.body:
        q = np.array([basis(r, p, i) for p in poses])
        for k in range(1, n):
            if np.dot(q[k], q[k - 1]) < 0: q[k] = -q[k]
        for j, c in enumerate((3, 0, 1, 2)): curve(f'pose.bones["{r.joints[i]}"].rotation_quaternion', j, q[:, c], r.joints[i])
    d = np.array([qv(qi(r.wq[P]), p.p - r.t[P]) for p in poses])
    for j in range(3): curve(f'pose.bones["{r.joints[P]}"].location', j, d[:, j], r.joints[P])
    if cyclic: a.use_cyclic = True
    return a
def read(o, r, frame):
    """The pose Blender ends up with on a frame (whatever drives it: keys, constraints, a hand edit), back in our terms."""
    bpy.context.scene.frame_set(int(frame), subframe=frame - int(frame)); p = Pose(r)
    for i in r.body: b = o.pose.bones[r.joints[i]]; q = b.matrix_basis.to_quaternion(); p.q[i] = qm(r.q[i], A(q.x, q.y, q.z, q.w))
    P = r.id['Pelvis']; p.p = r.t[P] + qv(r.wq[P], np.array(o.pose.bones[r.joints[P]].matrix_basis.translation)); return p
def studio(w, h, dist=7.5, az=90, el=8, lens=85, ty=.95):
    s = bpy.context.scene; c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c; c.data.lens = lens; a, e = math.radians(az), math.radians(el)
    from mathutils import Vector
    c.location = (dist * sin(a) * cos(e), -dist * cos(a) * cos(e), ty + dist * sin(e)); c.rotation_euler = (Vector((0, 0, ty)) - c.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = False
    for rot, en in (((.75, 0, .75), 3.2), ((.95, 0, -1.4), 1.0), ((-.9, 0, .3), .8)): l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = en; l.rotation_euler = rot; s.collection.objects.link(l)
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.color = (.35, .37, .4); g = bpy.data.meshes.new('g'); g.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new('g', g); s.collection.objects.link(go); s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 12; s.cycles.use_denoising = False; s.cycles.max_bounces = 2; s.render.image_settings.file_format = 'PNG'; return c
def shot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def strips(o, r, data, parts, rows, path, frames=8, dx=.72, az=90, tile=130, el=6, lens=85):
    """A contact sheet: rows = [(action, [parts], frame numbers)], every pose a frozen copy of the evaluated skin, left to right in time."""
    s = bpy.context.scene; bodies = {p: body(o, r, data, p, c) for p, c in parts.items()}; a = math.radians(az); right = (cos(a), sin(a)); made = []; H = 2.05; n = max(len(f) for *_, f in rows)
    for j, (act, use, fr) in enumerate(rows):
        o.animation_data.action = act
        for i, f in enumerate(fr):
            s.frame_set(int(f)); dg = bpy.context.evaluated_depsgraph_get()
            for p in use:
                for m in bodies[p]: me = bpy.data.meshes.new_from_object(m.evaluated_get(dg)); k = bpy.data.objects.new('pose', me); s.collection.objects.link(k); u = (i - (n - 1) / 2) * dx; k.rotation_euler = (pi / 2, 0, 0); k.location = (u * right[0], u * right[1], -j * H); made.append(k)
    for L in bodies.values():
        for m in L: m.hide_render = True
    hh = len(rows) * H; studio(int(n * dx * tile), int(hh * tile), az=az, el=el, ty=1.0 - (len(rows) - 1) * H / 2, dist=30); c = s.camera.data; c.type = 'ORTHO'; c.ortho_scale = max(n * dx, hh); bpy.data.objects['g'].hide_render = True; shot(path)
