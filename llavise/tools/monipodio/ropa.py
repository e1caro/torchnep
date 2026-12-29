# The washing over Monipodio's courtyard and the blanket of the bench, let fall for real (cloth of Blender) and kept light:
#   blender -b --factory-startup -P ropa.py -- out.json        then  node ../materiales/enseres.mjs out.json ../../assets/monipodio/ropa.glb
# Things hang from the line at y 0, along x. Front and back are two cloths that share their edge, so that a shirt has a body inside it.
import bpy, bmesh, sys, json, math, numpy as np
out = sys.argv[sys.argv.index('--') + 1]; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; J = {}

def malla(name, inside, box, q, hoja=False, gap=0.012):
    """Cells of size q whose middle is inside(x, y); one cloth, or two that share the outline (left open below: y at the bottom of the box)."""
    x0, y0, x1, y1 = box; nx, ny = round((x1 - x0) / q), round((y1 - y0) / q); cell = np.array([[inside(x0 + (i + .5) * q, y0 + (j + .5) * q) for i in range(nx)] for j in range(ny)]); V, F, UV = {}, [], []; P = []
    def v(i, j, s):
        n = [cell[b, a] if 0 <= a < nx and 0 <= b < ny else False for a in (i - 1, i) for b in (j - 1, j)]; edge = not all(n) and not (sum(n) == 2 and j == 0); s = 0 if (edge or hoja) else s; k = (i, j, s)
        if k not in V: V[k] = len(P); P.append((x0 + i * q, s * gap, y0 + j * q)); UV.append((x0 + i * q, y0 + j * q))
        return V[k]
    for s in ((1,) if hoja else (1, -1)):
        for j in range(ny):
            for i in range(nx):
                if cell[j, i]: f = [v(i, j, s), v(i + 1, j, s), v(i + 1, j + 1, s), v(i, j + 1, s)]; F.append(f if s > 0 else f[::-1])
    me = bpy.data.meshes.new(name); me.from_pydata(P, [], F); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o, np.array(UV)

def caer(name, o, uv, pins, frames=70, viento=1.2, masa=.25, rig=.6, sag=0.0, keep=.45, liso=0):
    """Pins are (x, y) held by a peg; the rest falls, moves a little in the air, and is taken as it is at the last frame."""
    g = o.vertex_groups.new(name='pin'); me = o.data
    for v in me.vertices:
        for (px, py) in pins:
            if abs(v.co.x - px) < .03 and abs(v.co.z - py) < .02: g.add([v.index], 1, 'REPLACE')
    if pins: # between two pegs the hem hangs: bring the pegs a bit nearer than the cloth is long
        k = o.shape_key_add(name='b'); k2 = o.shape_key_add(name='j'); k2.value = 0
        for v in me.vertices: k2.data[v.index].co = (v.co.x * (1 - sag), v.co.y, v.co.z)
        k2.keyframe_insert('value', frame=1); k2.value = 1; k2.keyframe_insert('value', frame=25)
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 8; s.mass = masa; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 6; s.bending_stiffness = rig; s.air_damping = 1.5; s.vertex_group_mass = 'pin' if pins else ''; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .004; m.collision_settings.distance_min = .008
    w = None
    if viento: bpy.ops.object.effector_add(type='WIND', location=(0, -2, -1), rotation=(-math.pi / 2, 0, .5)); w = bpy.context.object; w.field.strength = viento * 60; w.field.noise = 2; w.field.seed = len(J) + 3
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e); L = me.uv_layers.new(name='uv'); L.data.foreach_set('uv', uv[[l.vertex_index for l in me.loops]].ravel().astype(np.float32))
    if liso:      # a thick cloth has no teeth in its hem: the edge is evened along itself, the inside a little less
        b = bmesh.new(); b.from_mesh(me)
        for k in range(liso):
            to = {}
            for v in b.verts:
                n = [e.other_vert(v).co for e in v.link_edges if e.is_boundary] if v.is_boundary else [e.other_vert(v).co for e in v.link_edges]
                if not v.is_boundary and k % 3: continue
                if len(n) > 1: m = sum(n, v.co * 0) / len(n); to[v] = v.co.lerp(m, .5)
            for v, c in to.items(): v.co = c
        b.normal_update(); b.to_mesh(me); b.free()
    q = bpy.data.objects.new(name + 'f', me); sc.collection.objects.link(q)
    if keep < 1: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = keep; d.use_collapse_triangulate = True; dg.update(); me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for p in me.polygons: p.use_smooth = True
    me.calc_loop_triangles(); T = np.array([t.loops[:] for t in me.loop_triangles]); vi = np.array([l.vertex_index for l in me.loops]); P = np.array([v.co[:] for v in me.vertices])[vi][:, [0, 2, 1]] * [1, 1, -1]; N = np.array([n.vector[:] for n in me.corner_normals])[:, [0, 2, 1]] * [1, 1, -1]; U = np.array([u.uv[:] for u in me.uv_layers[0].data])
    J[name] = dict(p=P.round(4).ravel().tolist(), n=N.round(3).ravel().tolist(), u=U.round(4).ravel().tolist(), c=[1] * len(vi), i=T.ravel().tolist()); print('ROPA', name, len(T), 'tris', P.min(0).round(2), P.max(0).round(2), flush=True)
    for x in (o, q, w): x and bpy.data.objects.remove(x)
    sc.frame_set(1)

sc.frame_end = 200
for n, W, H, pins, sd in (('sabana', 1.9, 1.5, (-.93, -.32, .32, .93), .03), ('sabanab', 1.5, 1.75, (-.73, 0, .73), .05), ('pano', .62, .74, (-.29, .29), .06)): o, uv = malla(n, lambda x, y: True, (-W / 2, -H, W / 2, 0), .04 if W > 1 else .03, hoja=True); caer(n, o, uv, [(p, 0) for p in pins], sag=sd, keep=.36, rig=.25, viento=1.5)
# a shirt with long sleeves hung by its hem, head down, as they are hung here; the arms fall to both sides
def camisa(x, y): body = abs(x) < .31 - .02 * y and -.80 < y < 0; arm = -.80 < y < -.60 and abs(x) < .78 and True; neck = abs(x) < .09 and y < -.755; return (body or arm) and not neck
o, uv = malla('camisa', camisa, (-.78, -.81, .78, 0), .03); caer('camisa', o, uv, [(-.29, 0), (.29, 0)], sag=.10, keep=.30, viento=.9)
def calzon(x, y): return abs(x) < .27 and y > -.32 or (abs(abs(x) - .16) < .13 and -.98 < y <= -.32)      # long drawers by the waist
o, uv = malla('calzon', calzon, (-.30, -.99, .30, 0), .03); caer('calzon', o, uv, [(-.255, 0), (.255, 0)], sag=.14, keep=.34, viento=1.0)
def media(x, y): return abs(x) < .055 + .02 * (y > -.2) and y > -.60 or (-.60 < y < -.52 and False) or (-.68 < y <= -.60 and -.055 < x < .17)
o, uv = malla('media', media, (-.09, -.69, .18, 0), .018); caer('media', o, uv, [(-.05, 0), (.05, 0)], sag=.1, keep=.34, viento=.5)
# the blanket over someone who sits: head, shoulders, lap and knees are plain solids. The seat is at y .46, the person looks to +z
def solido(kind, loc, sca, rot=(0, 0, 0)):
    (bpy.ops.mesh.primitive_uv_sphere_add if kind == 's' else bpy.ops.mesh.primitive_cube_add)(location=(loc[0], -loc[2], loc[1])); b = bpy.context.object; b.scale = (sca[0], sca[2], sca[1]); b.rotation_euler = rot; b.modifiers.new('k', 'COLLISION'); b.collision.thickness_outer = .012; b.collision.cloth_friction = 25; return b
B = [solido('s', (0, 1.27, .03), (.125, .15, .135)), solido('s', (0, .98, 0), (.235, .13, .15)), solido('s', (0, .74, 0), (.20, .28, .16)), solido('s', (-.11, .55, .24), (.10, .09, .30)), solido('s', (.11, .55, .24), (.10, .09, .30)), solido('s', (0, .27, .46), (.20, .30, .09)), solido('q', (0, .43, -.02), (.75, .03, .17))]
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, .004)); B.append(bpy.context.object); B[-1].modifiers.new('k', 'COLLISION')
W, H = 1.75, 1.95; o, uv = malla('manta', lambda x, y: True, (-W / 2, -H / 2, W / 2, H / 2), .032, hoja=True)
for v in o.data.vertices: v.co = (v.co.x, -(v.co.z * .97 + .16), 1.47)
caer('manta', o, uv, [], frames=110, viento=0, masa=.55, rig=2.2, keep=1, liso=12); [bpy.data.objects.remove(b) for b in B]
json.dump(J, open(out, 'w'))
