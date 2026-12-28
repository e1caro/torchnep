# What is behind the windows: four rooms by night with their lamps, the same four by day, seen straight through the opening (1 x 1.9 m).
#   blender -b --factory-startup -P ventanas.py -- outDir [width=512] [samples=400] [only=0,1..7]
# writes outDir/ventana_N.png (0-3 lit, 4-7 day); ventana_atlas.py joins them: the lit ones above, the dark ones below.
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from malla import limpia
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; S = int(a[1]) if len(a) > 1 else 512; spp = int(a[2]) if len(a) > 2 else 400; only = [int(x) for x in a[3].split(',')] if len(a) > 3 else range(8); os.makedirs(out, exist_ok=True); W, H = 1.0, 1.9
lin = lambda c: tuple(((v / 255 + 0.055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in c) + (1,)


def mat(name, col, rough=0.7, kind='bsdf', **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; L = t.links; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    if kind == 'glow': b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = k['e']
    if kind == 'tela': # cloth that lets the light through; k: open = how much of it is holes, dib = scale of the drawing of the lace
        o = t.nodes['Material Output']; d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = lin(col); r = t.nodes.new('ShaderNodeBsdfTranslucent'); r.inputs[0].default_value = lin(col); q = t.nodes.new('ShaderNodeMixShader'); q.inputs[0].default_value = 0.55; L.new(d.outputs[0], q.inputs[1]); L.new(r.outputs[0], q.inputs[2]); u = t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'
        tr = t.nodes.new('ShaderNodeBsdfTransparent'); f = t.nodes.new('ShaderNodeMixShader'); L.new(q.outputs[0], f.inputs[2]); L.new(tr.outputs[0], f.inputs[1]); L.new(f.outputs[0], o.inputs[0])
        if k.get('dib'):
            im = encaje(k['dib']); n = t.nodes.new('ShaderNodeTexImage'); n.image = im; n.interpolation = 'Cubic'; L.new(u.outputs[0], n.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - k['open']; mr.inputs['To Max'].default_value = 0.96; L.new(n.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], f.inputs[0])
        else: f.inputs[0].default_value = 1 - k.get('open', 0)
    return m


def lace_hem(v, x, y): hem = 0.10 + 0.018 * np.abs(np.sin(x * np.pi * 12)); v = np.maximum(v, (np.abs(y - hem) < 0.006) * 1.0); v = np.maximum(v, (y < hem) * (0.5 + 0.5 * (np.hypot((x * 12) % 1 - 0.5, (y - 0.05) * 12) < 0.3))); return v


def encaje(kind=1):     # the drawing of the lace: sprigs of flowers on a net, scallops at the hem
    im = bpy.data.images.get(f'encaje{kind}')
    if im: return im
    n = 1024; y, x = np.mgrid[0:n, 0:n] / n; v = np.zeros((n, n))
    for i in range(6):
        for j in range(6):
            cx, cy = (i + 0.5 * (j % 2) + 0.25) / 6, (j + 0.5) / 6
            for ox in (-1, 0, 1):
                dx, dy = x - cx - ox, y - cy; r, g = np.hypot(dx, dy), np.arctan2(dy, dx); v = np.maximum(v, (r < 0.030 * (0.62 + 0.38 * np.abs(np.cos(2.5 * g)))) * 1.0); v = np.maximum(v, (np.abs(np.hypot(dx - 0.03, dy + 0.045) - 0.034) < 0.0035) * (dx < 0.045) * 0.9); v = np.maximum(v, (np.hypot((dx + 0.02) * 0.6, dy + 0.055) < 0.010) * 0.95)
    if kind == 1: v = lace_hem(v, x, y)
    v = np.maximum(v, 0.22 * (((x * 170) % 1 < 0.3) | ((y * 170) % 1 < 0.3)))
    im = bpy.data.images.new(f'encaje{kind}', n, n, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; p = np.ones((n, n, 4), np.float32); p[..., :3] = v[..., None]; im.pixels.foreach_set(p.ravel()); im.update(); return im


def malla(P, F, m, uv=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in P], [], [tuple(f) for f in F]); me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    if uv is not None: l = me.uv_layers.new(name='uv'); [setattr(l.data[i], 'uv', uv[v.vertex_index]) for i, v in enumerate(me.loops)]
    return o


def caja(x0, y0, z0, x1, y1, z1, m): P = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; return malla(P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
def torno(x, y, z, prof, m, k=40): return malla([(x + r * math.cos(i / k * 6.2832), y + r * math.sin(i / k * 6.2832), z + h) for r, h in prof for i in range(k)], [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(prof) - 1) for i in range(k)], m)


def cortina(x0, x1, z0, z1, y, m, pl=9, dep=0.022, seed=0, tie=None):
    """A pleated curtain; tie = (height, x) gathers it to one side at that height."""
    r = np.random.default_rng(seed); nx, nz = 160, 60; f = r.random(4) * 6; P, UV = [], []
    for j in range(nz + 1):
        v = j / nz; z = z1 + (z0 - z1) * v; op = 0.35 + 0.65 * min(1, v * 3)
        for i in range(nx + 1):
            u = i / nx; x = x0 + (x1 - x0) * u; q = u * pl * 6.2832; yy = y + dep * op * (math.sin(q + 0.9 * math.sin(q * 0.37 + f[0]) + v * 1.2) + 0.35 * math.sin(q * 2.3 + f[1] + v * 2))
            if tie: g = math.exp(-((z - tie[0]) / (0.55 if z > tie[0] else 0.38)) ** 2); x = x + (tie[1] + (u - 0.5) * 0.10 - x) * g
            P.append((x, yy, z)); UV.append((u * abs(x1 - x0) * 1.5, (1 - v) * abs(z1 - z0) * 0.98))
    k = nx + 1; o = malla(P, [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(nz) for i in range(nx)], m, UV); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o


def luz(x, y, z, e, col=(255, 206, 150), r=0.05): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = lin(col)[:3]; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.scene.collection.objects.link(o)


def cuarto(paint, low, floor=(120, 66, 44)):
    p, z, s = mat('pared', paint), mat('zoc', low), mat('suelo', floor, 0.4); t = mat('techo', (232, 226, 212)); D, X, Z0, Z1 = 2.6, 1.5, -1.45, 1.35; caja(-X, D, Z0, X, D + .05, Z1, p); caja(-X - .05, 0.12, Z0, -X, D, Z1, p); caja(X, 0.12, Z0, X + .05, D, Z1, p); caja(-X, D - .03, Z0, X, D, -0.45, z); caja(-X, 0, Z0 - .05, X, D, Z0, s); caja(-X, 0, Z1, X, D, Z1 + .05, t); viga = mat('viga', (74, 46, 28)); [caja(-X, y, Z1 - .11, X, y + .11, Z1, viga) for y in (0.5, 1.1, 1.7, 2.3)]
    for x0, x1 in ((-X, -W / 2), (W / 2, X)): caja(x0, 0.05, Z0, x1, 0.12, Z1, p)
    caja(-X, 0.05, Z0, X, 0.12, -H / 2, p); caja(-X, 0.05, H / 2, X, 0.12, Z1, p)


def cuadro(x, z, w, h, c, y=2.57): caja(x - w / 2, y - 0.03, z - h / 2, x + w / 2, y, z + h / 2, mat('marco', (128, 88, 38), 0.35)); caja(x - w / 2 + .035, y - 0.034, z - h / 2 + .035, x + w / 2 - .035, y - 0.03, z + h / 2 - .035, mat('lienzo', c))


def lampara(x, y, z, s=1.0, on=True): torno(x, y, z, [(0.17 * s, 0), (0.10 * s, 0.17 * s)], mat('pantalla', (246, 214, 158), kind='tela', open=0.0)); torno(x, y, z - 0.22 * s, [(0.002, 0), (0.06 * s, 0.01), (0.02 * s, 0.05), (0.035 * s, 0.12 * s), (0.012, 0.24 * s)], mat('pie', (150, 108, 48), 0.3)); on and luz(x, y, z + 0.07 * s, 44 * s, r=0.03)


def colgante(x, y, z, s=1.0, on=True): torno(x, y, z, [(0.19 * s, 0), (0.17 * s, 0.05 * s), (0.05 * s, 0.13 * s), (0.02, 0.15 * s)], mat('tulipa', (246, 226, 184), 0.3, kind='tela', open=0.0)); caja(x - 0.006, y - 0.006, z + 0.15 * s, x + 0.006, y + 0.006, 1.36, mat('cable', (40, 30, 24))); on and luz(x, y, z + 0.04 * s, 44 * s, r=0.03)


def planta(x, y, z, s=1.0, seed=0):
    r = np.random.default_rng(seed); g = mat('hoja', (52, 92, 38), 0.5, kind='tela', open=0.0); torno(x, y, z, [(0.05 * s, 0), (0.075 * s, 0.11 * s), (0.08 * s, 0.13 * s), (0.0, 0.12 * s)], mat('tiesto', (170, 96, 62)))
    for _ in range(26):
        an, e, l = r.random() * 6.28, r.uniform(0.25, 1.3), r.uniform(0.14, 0.26) * s; d = np.array([math.cos(an) * math.cos(e), math.sin(an) * math.cos(e), math.sin(e)]); n = np.array([-math.sin(an), math.cos(an), 0]); p = np.array([x, y, z + 0.12 * s]); P = [p + d * l * t + n * 0.03 * s * math.sin(math.pi * t) * k - np.array([0, 0, 1]) * t * t * 0.09 * s for t in np.linspace(0, 1, 7) for k in (-1, 1)]; malla(P, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(6)], g)


for i in only:
    sc = limpia(spp); sc.render.film_transparent = False; day = i > 3; k = i % 4; sc.cycles.max_bounces = 10; sc.cycles.transparent_max_bounces = 24; sc.cycles.use_denoising = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.78, 1, 1) if day else (0.05, 0.08, 0.2, 1); bg.inputs[1].default_value = 1.0 if day else 0.12
    if k == 0: cuarto((206, 178, 128), (134, 74, 54)); lampara(0.33, 1.7, -0.20, 1.1, not day); caja(-0.1, 1.5, -1.45, 0.8, 2.1, -0.45, mat('mesa', (92, 54, 30), 0.4)); cuadro(-0.35, 0.35, 0.5, 0.62, (112, 84, 66)); cuadro(0.25, 0.55, 0.3, 0.36, (92, 104, 96)); cortina(-0.56, 0.56, -1.0, 0.02, 0.03, mat('visillo', (244, 238, 224), kind='tela', open=0.62, dib=1), 11, 0.018, 1); cortina(-0.56, 0.56, 0.02, 1.02, 0.034, mat('visillo2', (244, 238, 224), kind='tela', open=0.62, dib=2), 11, 0.018, 1)
    if k == 1: cuarto((206, 170, 128), (92, 104, 82)); lampara(-0.12, 1.3, 0.12, 1.2, not day); luz(0.2, 0.8, 0.95, 0 if day else 40); caja(-0.5, 1.05, -1.45, 0.3, 1.55, -0.144, mat('mesita', (112, 66, 36), 0.35)); caja(-0.45, 2.1, -1.45, 0.5, 2.55, 0.35, mat('ropero', (86, 48, 28), 0.35)); cuadro(0.72, 0.45, 0.36, 0.5, (150, 120, 80)); planta(0.18, 0.02, -0.93, 1.35, 5); v = mat('damasco', (134, 38, 34), kind='tela', open=0.0); cortina(-0.60, 0.02, -1.05, 1.0, 0.0, v, 5, 0.03, 2, (-0.32, -0.45)); cortina(-0.02, 0.60, -1.05, 1.0, 0.0, v, 5, 0.03, 3, (-0.32, 0.45))
    if k == 2: cuarto((214, 196, 160), (68, 96, 118)); luz(0, 1.2, 0.7, 0 if day else 60); w = mat('persiana', (64, 92, 60) if day else (92, 108, 72), 0.6); [caja(-0.5, -0.004, z, 0.5, 0.010, z + 0.036, w) for z in np.arange(-0.12, 0.96, 0.0425)]; cuadro(-0.3, -0.05, 0.4, 0.5, (120, 60, 50)); caja(-0.5, 1.9, -1.45, 0.65, 2.4, -0.62, mat('comoda', (104, 62, 34), 0.35)); planta(0.24, 1.95, -0.62, 1.2, 8); cortina(-0.56, 0.56, -1.0, 0.0, 0.05, mat('visillo', (240, 232, 214), kind='tela', open=0.75, dib=1), 9, 0.016, 5)
    if k == 3: cuarto((222, 206, 172), (150, 92, 58)); colgante(0.12, 1.5, 0.60, 1.3, not day); cuadro(-0.45, 0.25, 0.44, 0.56, (86, 92, 110)); caja(0.0, 1.9, -1.45, 0.9, 2.45, 0.05, mat('aparador', (112, 68, 38), 0.35)); [torno(x, 2.0, 0.05, [(0.05, 0), (0.075, 0.09), (0.03, 0.19), (0.045, 0.24)], mat('loza', (210, 216, 226), 0.2)) for x in (0.18, 0.42, 0.68)]; cortina(-0.55, 0.55, -1.0, 0.02, 0.02, mat('visillo', (246, 242, 230), kind='tela', open=0.5, dib=1), 12, 0.016, 7); planta(-0.24, 0.10, -0.95, 1.0, 9); caja(-0.5, 0.012, 0.015, 0.5, 0.022, 0.026, mat('barra', (170, 130, 60), 0.3))
    if day: s = bpy.data.lights.new('s', 'AREA'); s.energy = 26; s.size = 3; s.color = (1, 0.95, 0.86); o = bpy.data.objects.new('s', s); o.location = (0.8, -2.6, 2.6); o.rotation_euler = (math.radians(48), 0, math.radians(18)); sc.collection.objects.link(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'PERSP'; c.location = (0, -6.5, -0.25); c.rotation_euler = (math.radians(90), 0, 0); c.data.sensor_fit = 'VERTICAL'; c.data.angle = 2 * math.atan(H / 2 / 6.5); c.data.shift_y = 0.25 / H; sc.collection.objects.link(c); sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = S, S * 2; sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = 1, W / H * 2 if W / H * 2 >= 1 else 1; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -0.4 if not day else 0.0; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'; sc.render.image_settings.color_mode = 'RGB'; sc.render.filepath = os.path.abspath(f'{out}/ventana_{i}.png'); bpy.ops.render.render(write_still=True); print('VENTANA', i, flush=True)
