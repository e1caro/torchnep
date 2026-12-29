# The picture of real strands for heads of hair, brows and lashes (cabello.py).   blender -b --factory-startup -P haces.py -- <out folder> [size=2048] [rizos]   then   python haces.py <out folder> [rizos]
# A card is some eleven millimetres wide and carries two hundred hairs at nearly their true thickness, gathered in small tufts that stand one before the other: from far away the tufts are still seen, from near each hair.
# Two renders: luz (how much sky reaches each hair, times its own tone) and dato (which way it runs, which tuft it is of). The second step puts them into one picture:
#   green: light of the strand, 0..1      red - green: how it leans across the card (tangent sideways / along, up to .25; in the picture of curls up to 2.5)      blue - green: the tuft's own number, -.25 .. .25      alpha: how much of the pixel is hair
# The difference lies in the colour, which a WebP keeps at half the size, and the fine drawing in the grey, which it keeps whole.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from celdas import HACES, RIZOS
CURLY = 'rizos' in sys.argv; CELLS = RIZOS if CURLY else HACES; LEAN = 2.5 if CURLY else .25      # how much lean the picture can tell
try: import bpy
except ImportError: bpy = None


def pack(d):
    from PIL import Image; from scipy.ndimage import gaussian_filter
    a, b = [np.load(f'{d}/{k}.npy').astype(float) for k in ('luz', 'dato')]; A = np.clip(a[..., 3], 0, 1); un = lambda x: x[..., :3] / np.maximum(x[..., 3:], 1e-3); L, Q = un(a).mean(-1), un(b)
    def fill(x, w):      # what lies between the hairs takes the colour of the nearest: nothing pale creeps in when the picture is made small
        o = x * (w > .2); m = (w > .2).astype(float); s = 1.5
        for _ in range(7): f, g = gaussian_filter(x * (w > .2), s), gaussian_filter((w > .2).astype(float), s); k = m < .5; o = np.where(k & (g > .02), f / np.maximum(g, 1e-6), o); m = np.where(k & (g > .02), 1, m); s *= 1.9
        return np.where(m > .5, o, .4)
    L = fill(L, A)
    if CURLY: z = np.clip(fill(Q[..., 2], A), 0, 1); L = L * (.40 + .60 * z * z * (3 - 2 * z))      # the turns behind lie in the shade of those before
    p = np.percentile(L[A > .8], [2, 99]); L = np.clip((L - p[0]) / (p[1] - p[0]), 0, 1) * .62 + .19; F = np.clip((fill(Q[..., 0], A) - .5) * 2, -1, 1) * .19; I = (fill(Q[..., 1], A) - .5) * .38
    im = np.stack([L + F, L, L + I, A], -1); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{d}/{"rizos" if CURLY else "haces"}.png'); print('hair in the picture', A.mean().round(3), 'light', np.percentile(L[A > .5], [5, 50, 95]).round(2))


def draw(d, size):
    S = bpy.context.scene; r = np.random.default_rng(23); N = 30; L, R, T, G = [], [], [], []
    def lock(cell, n, tufts, conv=.55, tip=.35, wave=.04, loose=.03, short=.25, back=.02, rad=.0046, spread=.86, lone=.08, fan=0, bow=0, thin=.25, dep=.5, side=True):
        """n hairs in `tufts` tufts. conv: how far those of a tuft close on it; tip: how far the tufts themselves close; short: how uneven they end; lone: how many go their own way; fan: they open like a brush."""
        u0, v0, u1, v1 = CELLS[cell]; W, H, cx = u1 - u0, v1 - v0, (u0 + u1) / 2; half = W * .47; c = (np.arange(tufts) + .5 + r.uniform(-.4, .4, tufts)) / tufts * 2 - 1; thick = (1 - .80 * np.abs(c) ** 1.7) if side else np.ones(tufts); thick /= thick.sum(); z = r.random(tufts); own = r.random(tufts); ph = r.random((tufts, 3)) * 6.283; end = 1 - short * r.random(tufts) ** 1.5 * .7 - .10 * short * 4 * np.abs(c) ** 2.5
        for i in range(n):
            k = r.choice(tufts, p=thick); q = np.clip(c[k] * spread + r.normal(0, .75 / tufts ** .8), -spread, spread); a = r.random() ** 1.5 * back; b = np.clip(end[k] - r.random() ** 2 * short * .5, a + .1, 1); y = np.linspace(a, b, N); s = (y - a) / (b - a); al = r.random() < lone
            pull = np.clip((y - .08) / .8, 0, 1) ** 1.2 * (0 if al else conv); x = q + (c[k] * spread - q) * pull; x = x * (1 - tip * np.clip((y - .25) / .75, 0, 1) ** 1.6); x += wave * (np.sin(y * 5.2 + ph[k, 0]) + .45 * np.sin(y * 11 + ph[k, 1])) * (.25 + .75 * y); m = loose * (2.4 if al else 1); x += m * (np.sin(y * r.uniform(3, 7) + r.random() * 6.3) * .7 + np.sin(y * r.uniform(9, 17) + r.random() * 6.3) * .25) * (.15 + y); x += fan * q * y + bow * y * y
            X = cx + np.clip(x, -1.0, 1.0) * half; Y = -(v0 + y * H * .985 + .006 * H); Z = (z[k] * dep + r.random() * .22 + (.30 if al else 0)) * .6 + .25 * (1 - (x / 1.0) ** 2); dx = np.gradient(X) / np.maximum(np.abs(np.gradient(Y)), 1e-6)
            L.append(np.stack([X, Y, Z], 1)); R.append(rad * r.uniform(.75, 1.3) * np.interp(s, [0, .04, .7, 1], [.7, 1, .9, thin])); T.append(np.full(N, np.clip(.56 + .20 * (own[k] - .5) + r.normal(0, .13), .18, 1.0))); G.append(np.stack([np.clip(.5 + .5 * dx / LEAN, 0, 1), np.full(N, own[k] * .8 + .2 * r.random()), Z], 1))
    def coil(cell, n, bands, turns, amp, flat=.34, uneven=.12, free=.12, tip=.35, short=.2, back=.0, rad=.0050, first=.10, slack=.5, dep=.5, side=0, thin=.3):
        """A lock wound round nothing, as a telephone cord. bands: the flat bundles it is made of, each a little out of step; flat: how wide the bundle lies along the axis, in turns; free: how many hairs left the bundle and curl on their own; slack: how unlike one turn is to the next; side: how far apart the axes of the bundles stand."""
        u0, v0, u1, v1 = CELLS[cell]; W, H, cx = u1 - u0, v1 - v0, (u0 + u1) / 2; half = W * .47; M = int(26 * turns) + 12; ph = r.uniform(-.5, .5, bands) * (1.0 if side == 0 else 6.3); ax = np.linspace(-1, 1, bands) * side + r.normal(0, .02, bands); own = r.random(bands); g = np.linspace(0, 1, M); end = 1 - short * r.random(bands) * .7; dr = [np.sin(g * r.uniform(5, 9) + r.random() * 6.3) * slack + np.sin(g * r.uniform(11, 17) + r.random() * 6.3) * slack * .5 for _ in range(bands)]; am = [1 + .22 * np.sin(g * r.uniform(8, 16) + r.random() * 6.3) for _ in range(bands)]; wa = [.10 * np.sin(g * r.uniform(3, 6) + r.random() * 6.3) for _ in range(bands)]
        for i in range(n):
            k = r.integers(bands); al = r.random() < free; d = r.uniform(-1, 1) * flat; a = r.random() ** 2 * back; b = np.clip(end[k] - r.random() ** 2 * short * .6, a + .15, 1); y = np.linspace(a, b, M); s = (y - a) / (b - a); at = lambda q: np.interp(y, g, q); f = 6.283 * (turns * y + (r.normal(0, .16) if al else 0)) + ph[k] + at(dr[k]) + (r.uniform(.2, .9) * np.sin(y * r.uniform(6, 14) + r.random() * 6.3) if al else r.normal(0, .10)); A = amp * at(am[k]) * max(.3, 1 + r.normal(0, uneven * (2.2 if al else 1))) * (first + (1 - first) * np.clip(y / .10, 0, 1)) * (1 - tip * np.clip((s - .72) / .28, 0, 1)); x = ax[k] + at(wa[k]) + A * np.sin(f) + .02 * np.sin(y * 40 + r.random() * 6.3); Z = A * np.cos(f)
            Y = -(v0 + np.clip(y * .965 + .012 + d / turns * np.clip(s / .06, 0, 1) * np.clip((1 - s) / .05, .2, 1), .001, .998) * H); X = cx + np.where(np.abs(x) > .72, np.sign(x) * (.72 + .27 * np.tanh((np.abs(x) - .72) / .27)), x) * half; Z = Z * half + (own[k] - .5) * dep * .3 + r.random() * .05; q = np.stack([X, Y, Z], 1); t = np.gradient(q, axis=0); dx = t[:, 0] / np.maximum(np.abs(t[:, 1]), 1e-6) * -np.sign(t[:, 1] + 1e-9)
            L.append(q); R.append(rad * r.uniform(.75, 1.3) * np.interp(s, [0, .04, .8, 1], [.7, 1, .9, thin])); T.append(np.full(M, np.clip(.56 + .20 * (own[k] - .5) + r.normal(0, .12), .18, 1.0))); G.append(np.stack([np.clip(.5 + .5 * dx / LEAN, 0, 1), np.full(M, own[k] * .8 + .2 * r.random()), .5 + .5 * np.cos(f)], 1))
    if CURLY:
        coil('muelle', 210, 2, 6.2, .68, flat=.15, free=.13, slack=.55, uneven=.13); coil('muelle2', 200, 3, 5.0, .62, flat=.13, free=.20, slack=.9, uneven=.16, short=.3, side=.10); coil('onda', 330, 5, 3.3, .40, flat=.16, free=.10, slack=.9, side=.30, short=.35, tip=.6, uneven=.2)
        coil('espuma', 170, 11, 8.5, .34, flat=.18, free=.5, slack=1.6, side=.55, short=.5, back=.12, uneven=.3); coil('sueltos', 15, 9, 6, .34, flat=.1, free=.8, slack=1.6, side=.5, short=.6, back=.25, uneven=.3, rad=.0056)
        coil('anillo', 60, 3, 1.5, .62, flat=.16, free=.2, slack=.5, short=.4, tip=.55, rad=.0056); coil('anillo2', 46, 4, 1.1, .55, flat=.14, free=.3, slack=.7, side=.25, short=.5, tip=.5, rad=.0056); lock('cinta', 95, 4, conv=.25, tip=.35, wave=.05, short=.2, back=.0, loose=.04, lone=.05, spread=.92, dep=.6, side=False)
        # small curls one over the other, for what lies under the locks; what leaves below comes in above
        u0, v0, u1, v1 = CELLS['rizado']; W, H = u1 - u0, v1 - v0
        for b in range(150):
            deep = b < 60; y0, x0, l, am, p, ph = r.random() * H, u0 + r.uniform(.0, 1) * W, r.uniform(1.0, 1.9), r.uniform(.10, .19), r.uniform(.62, .95), r.random() * 6.283; g = np.linspace(0, 1, 34); own = r.random(); z = 0 if deep else r.uniform(.15, .55)
            for i in range(16 if deep else 13):
                f = 6.283 * l * g / p + ph + r.normal(0, .22); A = am * max(.4, 1 + r.normal(0, .2)) * np.interp(g, [0, .12, .8, 1], [.5, 1, 1, .7]); X = x0 + A * np.sin(f) + r.normal(0, .015) + .03 * np.sin(g * 5 + b); Y = y0 + l * g * r.uniform(.85, 1.05) + r.normal(0, .045); Z = z + .12 * np.cos(f) + r.random() * .04; dx = np.gradient(X) / np.maximum(np.abs(np.gradient(Y)), 1e-6)
                for up in (-H, 0, H):
                    m = (Y - up > 0) & (Y - up < H) & (X > u0 + .005) & (X < u1 - .005)
                    if m.sum() < 3: continue
                    e = np.r_[0, np.cumsum(np.diff(np.flatnonzero(m)) > 1)]      # a hair that leaves by the side comes back as another
                    for j in range(e[-1] + 1):
                        q = np.flatnonzero(m)[e == j]
                        if len(q) < 3: continue
                        L.append(np.stack([X, -(v0 + Y - up), Z], 1)[q]); R.append((.0052 * r.uniform(.8, 1.3) * np.interp(g, [0, .8, 1], [.8, .9, .3]))[q]); T.append(np.full(len(q), np.clip(.54 + .2 * (own - .5) + r.normal(0, .12), .18, 1.0))); G.append(np.stack([np.clip(.5 + .5 * dx / LEAN, 0, 1), np.full(34, own), np.clip(.15 + z + .3 * (.5 + .5 * np.cos(f)), 0, 1)], 1)[q])
    else:
        lock('denso', 330, 17, conv=.45, tip=.12, short=.14, dep=.8); lock('denso2', 300, 13, conv=.6, tip=.22, wave=.06, short=.22, dep=.9); lock('mechon', 230, 10, conv=.75, tip=.45, wave=.07, short=.35, back=.05, dep=.9); lock('mechon2', 200, 8, conv=.8, tip=.6, wave=.10, short=.4, back=.06, loose=.05, dep=.9)
        lock('ralo', 95, 12, conv=.5, tip=.2, wave=.10, short=.45, back=.10, loose=.08, lone=.3); lock('punta', 190, 6, conv=.85, tip=.93, wave=.05, short=.45, back=.04, dep=.9); lock('sueltos', 13, 7, conv=.2, tip=.0, wave=.20, short=.55, back=.18, loose=.16, lone=.7, rad=.0052, thin=.4); lock('sueltos2', 8, 6, conv=.2, tip=.1, wave=.28, short=.5, back=.2, loose=.22, lone=.8, rad=.0050, thin=.4)
        lock('corto', 80, 18, conv=.3, tip=.15, wave=.05, short=.65, back=.35, loose=.06, lone=.3, rad=.0052, thin=.15)
        lock('casco', 700, 40, conv=.2, tip=0, short=.05, back=.0, spread=1.0, rad=.0065, side=False); lock('casco', 500, 40, conv=.2, tip=0, short=.8, back=.8, spread=1.0, rad=.0065, side=False)
        # a coat of short hair, one over the other like fur; it goes on where it ends: what leaves below comes in above
        u0, v0, u1, v1 = CELLS['rapado']; W, H = u1 - u0, v1 - v0; n = 1500
        for i in range(n):
            y0, x0, l = r.random() * H, u0 + r.uniform(.02, .98) * W, r.uniform(.45, .85); g = np.linspace(0, 1, 14); le = r.normal(.07 * np.sin(x0 * 9 + y0 * 5), .07); X = x0 + le * l * g + r.normal(0, .035) * g ** 2; Y = y0 + l * g; Z = .05 + .30 * g + r.random() * .10; own = r.random()
            for up in (0, H):
                m = (Y - up > 0) & (Y - up < H) & (X > u0) & (X < u1)
                if m.sum() < 3: continue
                L.append(np.stack([X, -(v0 + Y - up), Z], 1)[m]); R.append((.0060 * r.uniform(.8, 1.3) * np.interp(g, [0, .7, 1], [1, .9, .3]))[m]); T.append(np.full(m.sum(), np.clip(.54 + r.normal(0, .15), .18, 1.0))); G.append(np.stack([np.full(14, np.clip(.5 + .5 * le / LEAN, 0, 1)), np.full(14, own), Z], 1)[m])
    c = bpy.data.hair_curves.new('pelo'); c.add_curves([len(x) for x in L]); c.attributes['position'].data.foreach_set('vector', np.concatenate(L).astype('f4').ravel())
    for k, v in (('radius', R), ('tono', T)): (c.attributes.get(k) or c.attributes.new(k, 'FLOAT', 'POINT')).data.foreach_set('value', np.concatenate(v).astype('f4'))
    c.attributes.new('dato', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate(G).astype('f4').ravel()); o = bpy.data.objects.new('pelo', c); S.collection.objects.link(o)
    def stuff(attr, shader, sock): m = bpy.data.materials.new(attr); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = attr; s = t.nodes.new(shader); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(at.outputs['Fac' if attr == 'tono' else 'Vector'], s.inputs[sock]); t.links.new(s.outputs[0], u.inputs[0]); return m
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); S.world = w
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 8; k = bpy.data.objects.new('c', cam); k.location = (4, -4, 9); S.collection.objects.link(k); S.camera = k
    S.render.engine = 'CYCLES'; S.cycles.use_denoising = False; S.render.film_transparent = True; S.cycles.filter_width = 1.1; S.render.resolution_x = S.render.resolution_y = size; S.view_settings.view_transform = 'Raw'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; S.cycles_curves.shape = 'RIBBONS'
    P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices(); [setattr(x, 'use', x.type == 'OPTIX') for x in P.devices]; S.cycles.device = 'GPU'
    for name, attr, sh, sock, n in (('luz', 'tono', 'ShaderNodeBsdfDiffuse', 'Color', 220), ('dato', 'dato', 'ShaderNodeEmission', 'Color', 64)):
        c.materials.clear(); c.materials.append(stuff(attr, sh, sock)); S.cycles.samples = n; S.render.filepath = os.path.abspath(f'{d}/{name}.exr'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(S.render.filepath); im.colorspace_settings.name = 'Non-Color'; a = np.empty(size * size * 4, 'f4'); im.pixels.foreach_get(a); np.save(f'{d}/{name}.npy', a.reshape(size, size, 4)[::-1].astype('f2')); os.remove(S.render.filepath)
    print('hairs', len(L))


if bpy: a = sys.argv[sys.argv.index('--') + 1:]; os.makedirs(a[0], exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); draw(a[0], int(([x for x in a[1:] if x.isdigit()] + ['2048'])[0]))
else: pack(sys.argv[1])
