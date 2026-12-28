# Those who lie outside: a body made of metaballs, dressed, on its sheet, and a blanket that lies on it as wool lies, then thinned to what the
# game draws, with the shade of its folds in the colour of every corner.   blender -b --factory-startup -P tendidos.py -- out.json [tris=1100] [mira.png]
# Metres. In the file: y up, the head towards -z, the sheet on y 0. Colour alpha is not used; the tint of each one is given by the game.
import bpy, sys, math, json, os, time, numpy as np; T0 = time.time()
from mathutils import Vector, noise
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; TR = int(a[1]) if len(a) > 1 else 1100; mira = a[2] if len(a) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; ctx = bpy.context
def activo(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ctx.view_layer.objects.active = o
def aplica(o): activo(o); bpy.ops.object.convert(target='MESH'); return ctx.view_layer.objects.active
def metabola(name, caps, res=.022):
    mb = bpy.data.metaballs.new(name); mb.resolution = mb.render_resolution = res; mb.threshold = .6; o = bpy.data.objects.new(name, mb); sc.collection.objects.link(o)
    for p, q, r0, r1, *sq in caps:
        p, q = Vector(p), Vector(q); L = (q - p).length; n = max(2, int(L / (min(r0, r1) * .35)) + 1)
        for i in range(n): t = i / (n - 1); e = mb.elements.new(); e.co = p.lerp(q, t); e.radius = (r0 + (r1 - r0) * t) * 1.42; e.stiffness = 2.2
    ctx.view_layer.update(); return aplica(o)
def pliega(o, amp, f=14, est=(1, .35, 1)):      # the creases of old clothes
    for v in o.data.vertices: p = v.co; v.co = p + v.normal * (noise.fractal(Vector((p.x * f * est[0], p.y * f * est[1], p.z * f * est[2])), 1.0, 2.0, 4) * amp)
def pinta(o, fn):
    at = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices): at.data[i].color = (*[((x / 255) ** 2.2) for x in fn(v.co)], 1)


POSES = {      # hands and knees; the blanket from y0 down; which way the head is turned; what is on the head
    'boca_arriba': dict(manos=((-.05, .16, .235), (.055, .12, .245)), codos=((-.31, .22, .09), (.31, .20, .09)), rod=((-.10, -.42, .13), (.10, -.42, .13)), manta=.40, pelo='pelo', ropa=(150, 140, 122), col=(104, 100, 96)),
    'pañuelo': dict(manos=((-.10, .10, .235), (.10, .14, .235)), codos=((-.30, .24, .09), (.30, .24, .09)), rod=((-.09, -.42, .13), (.11, -.40, .22)), manta=.30, pelo='pañuelo', ropa=(92, 84, 86), col=(150, 138, 116)),
    'cartas': dict(manos=((-.07, .36, .47), (.12, .33, .44)), codos=((-.27, .24, .16), (.30, .22, .16)), rod=((-.10, -.42, .13), (.11, -.36, .36)), manta=.05, pelo='gorro', ropa=(126, 104, 80), col=(112, 86, 70)),
    'de_lado': dict(lado=1, manos=((.26, .56, .06), (.30, .50, .12)), codos=((.20, .22, .07), (.24, .26, .24)), rod=((.20, -.30, .10), (.22, -.26, .24)), manta=.44, pelo='pelo', ropa=(140, 130, 116), col=(88, 94, 104))}
J = {}; objs = []
for name, q in POSES.items():
    L = q.get('lado'); piel, pelo = (186, 138, 108), {'pelo': (52, 42, 36), 'pañuelo': (196, 186, 166), 'gorro': (96, 62, 50)}[q['pelo']]
    if L: hom, cad, cab, cue = ((-.02, .50, .10), (.04, .50, .30)), ((0, -.02, .10), (.0, -.02, .26)), (.03, .755, .145), (.0, .60, .17)
    else: hom, cad, cab, cue = ((-.175, .49, .115), (.175, .49, .115)), ((-.085, -.02, .115), (.085, -.02, .115)), (0, .745, .125), (0, .60, .12)
    mid = lambda u: tuple((x + y) / 2 for x, y in zip(*u)); c = [(hom[0], hom[1], .085, .085), (mid(hom), mid(cad), .125, .115), (cad[0], cad[1], .105, .105), (cue, mid(hom), .055, .07)]
    for i in (0, 1):
        r = q['rod'][i]; tob = (r[0] * (1.0 if not L else .25) + (0 if not L else .02), -.86, .085 if not L else (.06 + .10 * i)); c += [(hom[i], q['codos'][i], .058, .047), (q['codos'][i], q['manos'][i], .044, .032), (cad[i], r, .085, .062), (r, tob, .060, .042)]
        if not L: c.append((tob, (tob[0] * 1.35, -.90, .19), .045, .036))
        else: c.append((tob, (tob[0] + .13, -.93, tob[2]), .042, .034))
    b = metabola('cuerpo', c); pliega(b, .014); man = [Vector(m) for m in q['manos']]; pinta(b, lambda p: (piel if min((p - m).length for m in man) < .055 else q['ropa'])); 
    h = metabola('cabeza', [((cab[0], cab[1] - .035, cab[2] + (.012 if not L else 0)), (cab[0], cab[1] + .035, cab[2]), .080, .094), ((cab[0] + (.075 if L else 0), cab[1] - .03, cab[2] + (0 if L else .075)), (cab[0] + (.085 if L else 0), cab[1] - .045, cab[2] + (0 if L else .085)), .016, .014), (cue, cab, .045, .045)], .012)
    cara = Vector((1, -.35, 0) if L else (0, -.35, 1)).normalized(); C0 = Vector(cab); pinta(h, lambda p: (pelo if (p - C0).normalized().dot(cara) < (.18 if q['pelo'] != 'pañuelo' else .42) and (p.y > cab[1] - .075) else piel))
    for v in h.data.vertices:
        d = (v.co - C0)
        if d.normalized().dot(cara) < (.18 if q['pelo'] != 'pañuelo' else .42) and v.co.y > cab[1] - .075: v.co += d.normalized() * (.010 if q['pelo'] == 'pelo' else .016)
    parts = [b, h]
    # a pillow of rolled cloth, and the sheet, which was ironed once
    al = metabola('almohada', [((-.17, .79, .02), (.17, .79, .02), .052, .052)], .02); pliega(al, .010, 20); pinta(al, lambda p: (214, 206, 190)); parts.append(al)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=44, y_subdivisions=90, size=1); s = ctx.object; s.scale = (1.02, 2.12, 1); bpy.ops.object.transform_apply(scale=True)
    for v in s.data.vertices: p = v.co; e = min(.51 - abs(p.x), 1.06 - abs(p.y)); v.co.z = .010 + .020 * max(0, noise.fractal(Vector((p.x * 4, p.y * 2.4, 3.1)), 1., 2., 4)) - .008 * (e < .03); v.co.x += .02 * noise.noise(Vector((p.y * 3, 1, 7))); v.co.y += .02 * noise.noise(Vector((p.x * 4, 5, 2)))
    pinta(s, lambda p: (226, 220, 206)); parts.append(s)
    # the blanket, pulled straight: it lies on the highest thing under it and falls from there no steeper than wool falls
    y0 = q['manta']; y1 = -1.03; nx, ny = 57, int((y0 - y1) / .02) + 1; xs, ys = np.linspace(-.50, .50, nx), np.linspace(y0, y1, ny); Z = np.full((ny, nx), .022); inv = b.matrix_world.inverted()
    for i, y in enumerate(ys):
        for j, x in enumerate(xs):
            ok, co, no, _ = b.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))
            if ok: Z[i, j] = max(Z[i, j], co.z + .016)
    dx, dy = xs[1] - xs[0], .02
    for _ in range(60):      # tents between one leg and the other, and from the toes to the ground
        for ax, d in ((0, dy * 1.15), (1, dx * 1.9)): Z = np.maximum(Z, np.maximum(np.roll(Z, 1, ax), np.roll(Z, -1, ax)) - d) if False else np.maximum(Z, np.maximum(np.concatenate([Z[:1], Z[:-1]], 0) if ax == 0 else np.concatenate([Z[:, :1], Z[:, :-1]], 1), np.concatenate([Z[1:], Z[-1:]], 0) if ax == 0 else np.concatenate([Z[:, 1:], Z[:, -1:]], 1)) - d)
    k = np.array([1, 4, 6, 4, 1]) / 16; pad = np.pad(Z, 2, mode='edge')
    for _ in range(2): pad = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 0, pad); pad = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 1, pad)
    Zs = np.maximum(pad[2:-2, 2:-2], Z - .012); gy, gx = np.gradient(Zs, dy, dx); inc = np.clip(np.hypot(gx, gy), 0, 1.2); vs, fs = [], []
    for i, y in enumerate(ys):
        for j, x in enumerate(xs):
            w = noise.fractal(Vector((x * 5 + y * 3, y * 6, 9.)), 1., 2., 4); r1 = 1 - abs(noise.noise(Vector((x * 7 + 4 * noise.noise(Vector((x * 2, y * 2, 1))), y * 3.2, 4.)))) * 2; z = Zs[i, j] + .010 * w + max(0, r1) ** 3 * (.012 + .022 * inc[i, j]); edge = min(x + .5, .5 - x, y - y1) < .03; vs.append((x + .02 * noise.noise(Vector((y * 4, 2, x))), y + .012 * noise.noise(Vector((x * 5, 8, 2))), max(.026, z) if not edge else .018))
    fs = [(i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j) for i in range(ny - 1) for j in range(nx - 1)]; me = bpy.data.meshes.new('manta'); me.from_pydata(vs, [], [f[::-1] for f in fs]); m = bpy.data.objects.new('manta', me); sc.collection.objects.link(m); me.update()
    raya = lambda p: (224, 218, 204) if p.y > y0 - .17 else (q['col'] if abs((((p.y - y0) * 5.2) % 1) - .5) > .13 else tuple(x * .66 for x in q['col'])); pinta(m, raya); parts.append(m); print('MANTA', name, round(time.time() - T0), flush=True)
    if name == 'cartas':
        for i in range(3):
            g = (i - 1) * .32; bpy.ops.mesh.primitive_plane_add(size=1); t = ctx.object; t.scale = (.058, .092, 1); bpy.ops.object.transform_apply(scale=True); t.location = (-.07 + .030 * (i - 1), .375 + .003 * i, .545 - .006 * abs(i - 1)); t.rotation_euler = (math.radians(112), g * .0, 0); t.rotation_euler.rotate_axis('Z', -g); bpy.ops.object.transform_apply(); pinta(t, lambda p: (232, 224, 204)); parts.append(t)
    # thin each part by its own share, join, shade
    tot = [None] * len(parts); share = {'cuerpo': .27, 'cabeza': .17, 'almohada': .06, 'sabana': .08, 'manta': .42}; keys = ['cuerpo', 'cabeza', 'almohada', 'sabana', 'manta'] + ['carta'] * 3
    for o, kk in zip(parts, keys):
        if kk == 'carta': continue
        activo(o); n = sum(len(f.vertices) - 2 for f in o.data.polygons); bpy.ops.object.modifier_add(type='DECIMATE'); o.modifiers[-1].ratio = min(1, TR * share[kk] / n); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; ctx.view_layer.objects.active = b; bpy.ops.object.join(); o = ctx.object; o.name = name; bpy.ops.object.shade_smooth(); [v for v in ()]; bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name) if o.modifiers[-1].type == 'TRIANGULATE' else None; [o.modifiers.remove(x) for x in list(o.modifiers)]; o.data.materials.clear(); objs.append(o); o.location.x = 30 + len(objs) * 4; ctx.view_layer.update(); print('TENDIDO', name, len(o.data.polygons), flush=True)
# the shade: ambient light at every corner
sc.render.engine = 'CYCLES'; p = ctx.preferences.addons['cycles'].preferences
try: p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in p.devices]; sc.cycles.device = 'GPU'
except Exception as e: print(e)
sc.cycles.samples = 256; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .5
for o in objs:
    m = bpy.data.materials.new('m'); m.use_nodes = True; o.data.materials.append(m); ao = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ao; activo(o); bpy.ops.mesh.primitive_plane_add(size=5, location=(o.location.x, 0, -.002)); su = ctx.object; activo(o); sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); bpy.data.objects.remove(su); me = o.data; n = len(me.vertices); f = lambda k, d, src: (lambda z: (src.foreach_get(k, z), z)[1])(np.empty(len(src) * d, np.float32))
    P = f('co', 3, me.vertices).reshape(-1, 3); N = f('vector', 3, me.vertex_normals).reshape(-1, 3); C = f('color', 4, me.color_attributes['c'].data).reshape(-1, 4)[:, :3]; A = f('color', 4, me.color_attributes['ao'].data).reshape(-1, 4)[:, :1]; print('AO', o.name, float(A.min()), float(A.mean())); C = C * (.25 + .75 * np.clip(A, 0, 1) ** 1.3); I = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', I); g = lambda X: np.stack([X[:, 0], X[:, 2], -X[:, 1]], -1)
    J[o.name.replace('ñ', 'n')] = dict(p=g(P).round(4).ravel().tolist(), n=g(N).round(3).ravel().tolist(), c=C.round(4).ravel().tolist(), i=I.tolist()); me.color_attributes['c'].data.foreach_set('color', np.concatenate([C, np.ones((n, 1), np.float32)], 1).astype(np.float32).ravel())
json.dump(J, open(out, 'w'))
if mira:
    for i, o in enumerate(objs): t = o.data.materials[0].node_tree; v = t.nodes.new('ShaderNodeAttribute'); v.attribute_name = 'c'; b = t.nodes['Principled BSDF']; t.links.new(v.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; o.location = (i * 1.35 - 2, 0, 0)
    bpy.ops.mesh.primitive_plane_add(size=30); L = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); L.data.energy = 2.5; L.rotation_euler = (math.radians(48), math.radians(20), .6); sc.collection.objects.link(L); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.4, .5, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.location = (0, -3.4, 2.5); cam.rotation_euler = (math.radians(54), 0, 0); cam.data.lens = 26; sc.collection.objects.link(cam); sc.camera = cam; sc.render.resolution_x, sc.render.resolution_y = 1300, 760; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(mira); sc.cycles.samples = 64; bpy.ops.render.render(write_still=True)
