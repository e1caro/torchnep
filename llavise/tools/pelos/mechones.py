# The picture of real strands that every card of hair wears.   blender -b --factory-startup -P mechones.py -- <out.png> [size=2048]
# Some hundreds of hairs are grown as Blender curves, eight locks side by side with the root above, and lit by an even white sky: what comes out is how light each hair is and how much its neighbours shade it.
# Grey and alpha only: the colour of each person is given where the cards are made (barbas.py). The table of cells is in celdas.py.
import bpy, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from celdas import CELLS
out, size = (sys.argv[sys.argv.index('--') + 1:] + ['2048'])[:2]; size = int(size)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; r = np.random.default_rng(11); N = 28
L, R, T = [], [], []


def lock(cell, n, conv=.7, tips=3, wave=0, turns=2, loose=.05, short=.35, back=.05, rad=.02, side=1.0, lean=0):
    """n hairs in one cell. conv: how far they close on their tips; short: how much shorter the shortest is; back: how far down the last one is born."""
    u0, v0, u1, v1 = CELLS[cell]; W, H, cx = u1 - u0, v1 - v0, (u0 + u1) / 2; half = W * .43; C = np.sort(r.uniform(-.8, .8, tips)) if tips > 1 else np.zeros(1); ph = r.random(tips) * 6.28
    for _ in range(n):
        q = next(x for x in iter(lambda: r.normal(0, .55), None) if abs(x) < 1) if side > .5 else r.uniform(-1, 1); k = np.argmin(np.abs(C - q + r.normal(0, .12, len(C)))); a = r.random() ** 1.6 * back; b = 1 - (r.random() ** 1.8 * short + .16 * abs(q) ** 2); y = np.linspace(a, b, N); t = np.linspace(0, 1, N)
        pull = np.clip((y - .3) / .7, 0, 1) ** 1.35 * conv; x = q * (1 - pull) + C[k] * pull * .9; x += wave * np.sin(y * turns * 6.283 + ph[k]) * (.35 + .65 * y); x += loose * (np.sin(y * r.uniform(4, 9) + r.random() * 6.3) * .6 + np.sin(y * r.uniform(11, 21) + r.random() * 6.3) * .25) * (.2 + y); z = (1 - q * q) * .10 * (1 - .5 * pull) - r.random() * .15
        x += lean * r.normal(0, 1) * (y - .4)
        X = cx + np.clip(x, -1.06, 1.06) * half; Y = -(v0 + y * H * .985 + .004 * H); L.append(np.stack([X, Y, z], 1)); R.append(rad * r.uniform(.75, 1.25) * np.interp(t, [0, .1, .6, 1], [.8, 1, .85, .16])); T.append(np.full(N, np.clip(r.normal(.55, .2), .14, 1.0)))


def plait(cell, turns=4.5, n=70, M=220):
    """Three strands crossing down the whole cell, for those who see it from a phone."""
    u0, v0, u1, v1 = CELLS[cell]; cx, half, H = (u0 + u1) / 2, (u1 - u0) * .44, v1 - v0; t = np.linspace(0, 1, M); w = np.interp(t, [0, .5, .92, .95, 1], [1, .94, .84, .5, .8])
    for q in range(3):
        p = 2 * np.pi * (turns * t + q / 3); X = .60 * np.sin(p); Z = .34 * np.sin(2 * p)
        for i in range(n): a = r.random() * 6.283 + t * 5; d = np.sqrt(r.random()) * .40; fly = .05 * np.sin(t * 60 + a) * (r.random() < .15); L.append(np.stack([cx + (X + d * np.cos(a) + fly) * w * half, -(v0 + t * H * .985 + .004 * H), (Z + d * np.sin(a)) * w * half], 1)); R.append(np.full(M, .017 * r.uniform(.6, 1.3))); T.append(np.full(M, np.clip(r.normal(.55, .16), .14, 1.0)))


# A card is some four millimetres wide and a hair a tenth of one: drawn at their true size nobody would see a single one, so most of these are little sheaves, with fine hairs among them.
for n, rad in ((1, .021), (1.1, .0085)):
    lock('grueso', int(105 * n), conv=.5, tips=4, rad=rad); lock('ondas', int(95 * n), conv=.5, tips=3, wave=.10, turns=1.6, loose=.07, rad=rad); lock('punta', int(95 * n), conv=1.0, tips=1, loose=.02, short=.5, back=.12, rad=rad); lock('medio', int(44 * n), conv=.45, tips=5, loose=.09, short=.45, back=.12, side=0, rad=rad)
    lock('claro', int(15 * n), conv=.3, tips=4, loose=.13, short=.5, back=.2, side=0, rad=rad * .8); lock('mata', int(50 * n), conv=.35, tips=4, loose=.05, short=.5, back=.10, rad=rad); lock('mata2', int(42 * n), conv=.6, tips=3, loose=.07, short=.45, back=.12, rad=rad); lock('corto', int(16 * n), conv=.15, tips=4, loose=.08, short=.6, back=.25, side=0, rad=rad * .85); lock('raiz', int(10 * n), conv=.1, tips=3, loose=.08, short=.75, back=.35, side=0, rad=rad * .8)
lock('vello', 95, conv=0, tips=1, loose=.05, short=.75, back=.5, side=0, rad=.0105, lean=.10); plait('trenza')
lock('pelos', 7, conv=.1, tips=2, loose=.22, short=.5, back=.25, side=0, rad=.013)
c = bpy.data.hair_curves.new('pelo'); c.add_curves([len(x) for x in L]); c.attributes['position'].data.foreach_set('vector', np.concatenate(L).astype('f4').ravel()); c.attributes.new('radius', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(R).astype('f4')); c.attributes.new('tono', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(T).astype('f4')); o = bpy.data.objects.new('pelo', c); S.collection.objects.link(o)
m = bpy.data.materials.new('pelo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tono'; d = t.nodes.new('ShaderNodeBsdfDiffuse'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(at.outputs['Fac'], d.inputs['Color']); t.links.new(d.outputs[0], u.inputs[0]); c.materials.append(m)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); S.world = w
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 8; k = bpy.data.objects.new('c', cam); k.location = (4, -4, 6); S.collection.objects.link(k); S.camera = k
S.render.engine = 'CYCLES'; S.cycles.samples = 160; S.cycles.use_denoising = False; S.render.film_transparent = True; S.cycles.filter_width = 1.0; S.render.resolution_x = S.render.resolution_y = size; S.view_settings.view_transform = 'Raw'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; S.cycles_curves.shape = 'RIBBONS'
P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in P.devices]; S.cycles.device = 'GPU'
S.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('hairs', len(L))
