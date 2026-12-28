# The front of the Hospital de las Cinco Llagas as it is seen from the wall at night, across the field: two orders, a balustrade with its finials, the marble
# door in the middle, the corner towers with their tiled spires and the church behind. Modelled in the round, lit by the moon of the game, kept as one picture.
#   blender -b --factory-startup -P hospital.py -- out.png [width=2560] [samples=256]       130 x 27 m, the ground at the lower edge
import bpy, sys, math, os, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; W = int(a[1]) if len(a) > 1 else 2560; spp = int(a[2]) if len(a) > 2 else 256
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in p.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True
def mat(name, col, col2=None, esc=.4, emi=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; L = lambda c: (*[(x / 255) ** 2.2 for x in c], 1); b.inputs['Roughness'].default_value = .85
    if emi: b.inputs['Emission Color'].default_value = L(col); b.inputs['Emission Strength'].default_value = emi; b.inputs['Base Color'].default_value = (0, 0, 0, 1); return m
    g = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .35); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .65; r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = L(col2 or [x * .7 for x in col]); r.color_ramp.elements[1].color = L(col); t.links.new(g.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs[0]); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color']); return m
CAL, PIE, MAR, NEG, TEJ, AZU, LUZ = mat('cal', (228, 218, 198), (184, 168, 142)), mat('piedra', (206, 184, 146), (150, 128, 98), .7), mat('marmol', (236, 232, 222), (190, 186, 178), .5), mat('negro', (22, 24, 28)), mat('teja', (150, 96, 70), (96, 66, 52), .8), mat('azul', (70, 96, 150), (190, 186, 170), 2.2), mat('luz', (255, 176, 92), emi=1.5)
G = {}
def quads(m, v, f): g = G.setdefault(m.name, (m, [], [])); n = len(g[1]); g[1].extend(v); g[2].extend([tuple(i + n for i in q) for q in f])
def caja(m, x0, x1, z0, z1, y0, y1): quads(m, [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)], [(0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6), (4, 5, 7, 6), (0, 2, 3, 1)])      # y smaller = nearer
def rev(m, cx, cy, prof, n=12, g0=0): k = len(prof); quads(m, [(cx + r * math.cos(g0 + i / n * 2 * math.pi), cy + r * math.sin(g0 + i / n * 2 * math.pi), z) for r, z in prof for i in range(n)], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)])
def fronton(m, cx, w, z, h, y0, y1): quads(m, [(cx - w, y0, z), (cx + w, y0, z), (cx, y0, z + h), (cx - w, y1, z), (cx + w, y1, z), (cx, y1, z + h)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (2, 1, 4, 5), (1, 0, 3, 4)])
bola = lambda m, cx, cy, z, r: rev(m, cx, cy, [(r * .5, z), (r * .35, z + r * .5), (r * 1.0, z + r * 1.3), (r * .9, z + r * 2.0), (r * .3, z + r * 2.5), (r * .12, z + r * 3.4), (0, z + r * 3.6)], 10)
H1, H2, HT = 7.4, 14.2, 15.0; X = 58; luces = {(-4, 0), (7, 1), (-9, 0), (3, 1)}
caja(CAL, -X, X, 0, HT, 0, 12); caja(PIE, -X, X, 0, 1.3, -.35, 0)
for z, h, d in ((H1, .35, .5), (H1 + .35, .5, .35), (H1 + .85, .25, .7), (H2 - .1, .35, .55), (H2 + .25, .45, .4), (H2 + .7, .3, .85)): caja(PIE, -X - d * .6, X + d * .6, z, z + h, -d, 0)
paso = 5.4; n = 10
for s in (-1, 1):
    for i in range(1, n + 1):
        cx = s * (i * paso + .6); k = s * i
        for j, (z0, z1) in enumerate(((1.3, H1), (H1 + 1.1, H2 - .1))):
            px = cx + s * paso / 2; caja(PIE, px - .55, px + .55, z0, z0 + .9, -.42, 0); caja(PIE, px - .42, px + .42, z0 + .9, z1 - .5, -.28, 0) if j == 0 else rev(PIE, px, -.12, [(.40, z0 + .9), (.38, z0 + 1.2), (.33, z1 - .8), (.44, z1 - .5)], 14); caja(PIE, px - .56, px + .56, z1 - .5, z1, -.45, 0)
            w, h, zb = (.95, 2.9, z0 + 1.35) if j == 0 else (.95, 3.0, z0 + 1.2); caja(PIE, cx - w - .32, cx + w + .32, zb - .35, zb + h + .35, -.16, .02); caja(LUZ if (k, j) in luces else NEG, cx - w, cx + w, zb, zb + h, -.17, .0); [caja(NEG if (k, j) in luces else PIE, cx + q - .035, cx + q + .035, zb, zb + h, -.24, -.18) for q in (-.55, 0, .55)]; [caja(NEG if (k, j) in luces else PIE, cx - w, cx + w, zb + q - .03, zb + q + .03, -.24, -.18) for q in (.7, 1.5, 2.3)]
            fronton(PIE, cx, w + .6, zb + h + .55, .75, -.45, 0) if (i + j) % 2 else caja(PIE, cx - w - .5, cx + w + .5, zb + h + .5, zb + h + .8, -.5, 0); caja(PIE, cx - w - .5, cx + w + .5, zb + h + .35, zb + h + .55, -.38, 0); caja(PIE, cx - w - .4, cx + w + .4, zb - .6, zb - .35, -.4, 0)
        px = cx + s * paso / 2; caja(PIE, px - .4, px + .4, H2 + 1.0, H2 + 2.3, -.75, .0); bola(PIE, px, -.4, H2 + 2.3, .42); [rev(PIE, px - s * (q + 1) * paso / 9, -.4, [(.10, H2 + 1.0), (.17, H2 + 1.35), (.08, H2 + 1.75), (.13, H2 + 2.0)], 7) for q in range(8)]; caja(PIE, min(px, px - s * paso), max(px, px - s * paso), H2 + 2.0, H2 + 2.2, -.62, -.15)
# the marble door
caja(MAR, -4.6, 4.6, 0, HT + .4, -.7, 0); [rev(MAR, x, -1.15, [(.62, 0), (.62, .8), (.44, .9), (.40, 5.6), (.56, 6.3)], 18) for x in (-3.7, -2.45, 2.45, 3.7)]; caja(MAR, -4.7, 4.7, 6.3, 7.5, -1.75, 0); caja(NEG, -1.55, 1.55, 0, 4.4, -.75, -.1); quads(NEG, [(1.55 * math.cos(t), -.75, 4.4 + 1.2 * math.sin(t)) for t in np.linspace(0, math.pi, 17)], [tuple(range(17))]); caja(LUZ, .95, 1.25, .1, 3.9, -.77, -.7); [rev(MAR, x, -1.0, [(.5, 7.5), (.5, 8.2), (.34, 8.3), (.30, 12.2), (.44, 12.8)], 16) for x in (-3.4, -2.3, 2.3, 3.4)]; caja(MAR, -4.4, 4.4, 12.8, 13.8, -1.6, 0); caja(NEG, -1.1, 1.1, 8.5, 11.8, -.75, -.1); fronton(MAR, 0, 4.7, 13.8, 2.6, -1.5, 0); [bola(MAR, x, -.8, z, .5) for x, z in ((-4.5, 13.8), (4.5, 13.8), (0, 16.4))]
# towers at the corners, spires of tile
for s in (-1, 1):
    cx = s * (X - 2.2); caja(CAL, cx - 4.4, cx + 4.4, 0, 21.5, -1.1, 7.5); caja(PIE, cx - 4.7, cx + 4.7, 0, 1.4, -1.4, 0)
    for z in (H1 + .3, H2 + .3, 20.6): caja(PIE, cx - 4.9, cx + 4.9, z, z + .9, -1.6, 7.6)
    for x in (-4.0, 4.0): caja(PIE, cx + x - .45, cx + x + .45, 1.4, 20.6, -1.35, 0)
    for z in (2.7, 9.6): caja(PIE, cx - 1.4, cx + 1.4, z - .4, z + 3.5, -1.3, 0); caja(NEG, cx - 1, cx + 1, z, z + 3.1, -1.32, 0)
    for q in (-1.7, 1.7): caja(PIE, cx + q - 1.1, cx + q + 1.1, 15.9, 19.9, -1.28, 0); caja(NEG, cx + q - .7, cx + q + .7, 16.2, 19.2, -1.3, 0)
    rev(AZU, cx, 3.2, [(6.0, 21.5), (5.2, 22.0), (.35, 26.4), (0, 26.5)], 4, math.pi / 4); [bola(PIE, cx + q, -.9, 21.5, .42) for q in (-4.3, 4.3)]
# the church behind
caja(CAL, -11, 11, 0, 21, 30, 60); caja(PIE, -11.6, 11.6, 20.4, 21.4, 29.4, 60); fronton(TEJ, 0, 12, 21.4, 3.0, 29.5, 60); [caja(NEG, x - 1, x + 1, 17.0, 19.6, 29.9, 31) for x in (-6, 0, 6)]; rev(TEJ, 0, 45, [(3.2, 23), (3.2, 25.0), (.4, 26.6), (0, 26.8)], 8)
for name, (m, v, f) in G.items(): me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
for o in list(sc.objects): bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, -150, -.01)); bpy.context.object.data.materials.append(mat('campo', (70, 74, 60))); bpy.context.object.is_shadow_catcher = False; bpy.context.object.visible_camera = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.20, .30, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; L = bpy.data.objects.new('luna', bpy.data.lights.new('luna', 'SUN')); L.data.energy = 2.2; L.data.color = (.70, .82, 1.0); L.data.angle = .02; L.rotation_euler = (math.radians(52), 0, math.radians(38)); sc.collection.objects.link(L)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 130; cam.location = (0, -60, 13.5); cam.rotation_euler = (math.radians(90), 0, 0); sc.collection.objects.link(cam); sc.camera = cam; sc.render.resolution_x = W; sc.render.resolution_y = round(W * 27 / 130); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('HOSPITAL listo')
