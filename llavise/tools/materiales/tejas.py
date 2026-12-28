# Real geometry seen from above, for the two surfaces that no height field gives well: curved roof tiles and pebbles set on edge.
#   blender -b --factory-startup -P tejas.py -- teja|chino dir [N=2048] [samples=128]
# writes dir/NAME_geo.npy: height (m), number of the piece, place across and along it (0..1), light of the sky. colores.py paints it.
import bpy, sys, os, math, numpy as np
import OpenImageIO as oiio
a = sys.argv[sys.argv.index('--') + 1:]; name, d = a[0], a[1]; N = int(a[2]) if len(a) > 2 else 2048; spp = int(a[3]) if len(a) > 3 else 128
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for x in pr.devices: x.use = x.type == 'OPTIX'
sc.cycles.device = 'GPU'; r = np.random.default_rng(17); P, F, A = [], [], []; W = dict(teja=1.2, chino=1.2)[name]

def smooth(n, k, seed):   # a periodic wobble along a line of n points
    q = np.random.default_rng(seed); t = np.linspace(0, 2 * np.pi, n); return sum(q.normal() / (j + 1) * np.sin((j + 1) * t + q.random() * 6.28) for j in range(k))

def grid(X, Y, Z, idn, S, T):
    global P, F, A
    for ox in (-1, 0, 1):
        for oy in (-1, 0, 1):
            x, y = X + ox * W, Y + oy * W
            if x.max() < -0.1 or x.min() > W + 0.1 or y.max() < -0.1 or y.min() > W + 0.1: continue
            b = sum(len(p) for p in P); h, w = X.shape; v = (np.arange(h - 1)[:, None] * w + np.arange(w - 1)[None]).ravel() + b; P.append(np.stack([x, y, Z], -1).reshape(-1, 3)); F.append(np.stack([v, v + 1, v + w + 1, v + w], -1)); A.append(np.stack([np.full(X.shape, idn), S, T], -1).reshape(-1, 3))

if name == 'teja':      # the slope runs down towards y = 0
    cols, rows = 6, 4; cw, L = W / cols, W / rows; n = 0
    for c in range(cols):
        for k in range(rows):
            for cob in (0, 1):       # 0 the channel, hollow side up; 1 the cover, hollow side down
                n += 1; long = L * 1.36; x0 = (c + (0.5 if cob else 0)) * cw + r.normal() * 0.004; y0 = k * L + r.normal() * 0.009 + (0.012 if cob else 0); tw = r.normal() * 0.018; roll = r.normal() * 0.05; th = 0.013
                t = np.linspace(0, 1, 90)[:, None]; g = np.linspace(-1, 1, 72)[None]; wide = (0.078 - 0.020 * t) if cob else (0.066 + 0.016 * t); bow = smooth(90, 3, n * 7)[:, None] * 0.0011; lip = 1 + 0.02 * smooth(72, 4, n * 13)[None] * np.exp(-t / 0.05)
                ang = g * (math.pi * 0.47) + roll; X = x0 + np.sin(ang) * wide * lip + tw * (t - 0.5) * long + bow; hgt = np.cos(ang) * wide * (0.86 if cob else 0.80); base = (0.030 + 0.006 * r.random() + (1 - t) * 0.019) if cob else (0.066 + (1 - t) * 0.018 + 0.003 * r.random())
                Z = base + hgt if cob else base - hgt; Y = y0 + t * long + 0.004 * smooth(72, 5, n * 3)[None] * np.exp(-t / 0.06); X, Y, Z = (np.broadcast_to(q, (90, 72)).astype(float).copy() for q in (X, Y, Z)); S = np.broadcast_to((g + 1) / 2, X.shape); T = np.broadcast_to(t, X.shape); idn = n * 2 + cob
                if r.random() < 0.16 and cob:   # a broken corner
                    q = (S - (0 if r.random() < 0.5 else 1)) ** 2 * 1.6 + (T * 1.9) ** 2; Y = np.where(q < 0.10, Y + (0.10 - q) * 0.45, Y)
                grid(X, Y, Z, idn, S, T); e = np.linspace(0, 1, 6)[:, None]; grid(X[0][None] * np.ones_like(e), Y[0][None] + 0.0005 * np.sin(e * 3.14), Z[0][None] - e * th, idn, np.broadcast_to(S[0][None], (6, 72)), np.zeros((6, 72)))   # the thickness of the mouth
    X, Y = np.meshgrid(np.linspace(0, W, 5)[:-1].tolist() + [W], np.linspace(0, W, 5)); grid(X, Y, np.full_like(X, -0.02), 0, X * 0, Y * 0)
else:                   # river pebbles on edge, in fans between two bands of slab
    n = 0; band = 0.0; pts = []; s = 0.030; rowsn = int(W / s); s = W / rowsn
    for j in range(rowsn):
        cx = 0.0; m = int(round(W / 0.047)); st = W / m
        for i in range(m): pts.append(((i + 0.5 * (j & 1)) * st + r.normal() * 0.0035, (j + 0.5) * s + r.normal() * 0.0028))
    for (x0, y0) in pts:
        n += 1; la, lb, lc = 0.0245 + r.normal() * 0.0028, 0.0148 + r.normal() * 0.0016, 0.020; an = r.normal() * 0.22; u = np.linspace(0, 2 * np.pi, 26); v = np.linspace(0, np.pi * 0.52, 12)[:, None]; e = 0.86; cs = lambda q: np.sign(np.cos(q)) * np.abs(np.cos(q)) ** e; sn = lambda q: np.sign(np.sin(q)) * np.abs(np.sin(q)) ** e
        k = 1 + 0.05 * smooth(26, 3, n)[None]; X = la * cs(u)[None] * np.sin(v) * k; Y = lb * sn(u)[None] * np.sin(v) * k; Z = np.broadcast_to(lc * np.cos(v) ** 0.9 if False else lc * np.cos(np.minimum(v, np.pi / 2)), X.shape) + X * r.normal() * 0.10 + Y * r.normal() * 0.12 + r.normal() * 0.0014 + 0.002; c, q = math.cos(an), math.sin(an); grid(x0 + X * c - Y * q, y0 + X * q + Y * c, Z, n, np.broadcast_to(u[None] / 6.283, X.shape), np.broadcast_to(v / 1.6, X.shape))
    k = 256; g = np.linspace(0, W, k + 1); X, Y = np.meshgrid(g, g); f = np.fft.fftfreq(k, 1 / k); K = np.hypot(*np.meshgrid(f, f)); K[0, 0] = 1; w = np.fft.ifft2(np.fft.fft2(r.standard_normal((k, k))) / K ** 1.1 * (K > 3)).real; w /= w.std(); w = np.pad(w, (0, 1), mode='wrap'); grid(X, Y, 0.0065 + w * 0.0012, 0, X * 0, Y * 0)
P = np.concatenate(P).astype(np.float32); F = np.concatenate(F).astype(np.int32); A = np.concatenate(A).astype(np.float32); me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
at = me.attributes.new('dat', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', A.ravel()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)

def mat(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeEmission'); t.links.new(em.outputs[0], out.inputs[0])
    if kind == 'dat': n = t.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'dat'; t.links.new(n.outputs['Vector'], em.inputs[0])
    elif kind == 'alt': n = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(n.outputs['Position'], em.inputs[0])
    else:
        t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeBsdfDiffuse'); em.inputs[0].default_value = (0.42, 0.26, 0.17, 1) if name == 'teja' else (0.4, 0.37, 0.32, 1); t.links.new(em.outputs[0], out.inputs[0])
    return m

w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = W; cam.location = (W / 2, W / 2, 5); sc.collection.objects.link(cam); sc.camera = cam; sc.render.resolution_x = sc.render.resolution_y = N; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; res = {}
for k in ('dat', 'alt', 'luz'):
    me.materials.clear(); me.materials.append(mat(k)); sc.cycles.samples = 1 if k == 'dat' else spp; sc.cycles.use_denoising = k == 'luz'; sc.cycles.pixel_filter_type = 'BOX' if k == 'dat' else 'BLACKMAN_HARRIS'; sc.cycles.max_bounces = 4; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1) if k == 'luz' else (0, 0, 0, 1); f = os.path.abspath(f'{d}/{name}_{k}.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True); res[k] = oiio.ImageBuf(f).get_pixels(oiio.FLOAT)[..., :3][::-1].copy(); os.remove(f)
L = res['luz'].mean(-1) / (0.283 if name == 'teja' else 0.363); np.save(f'{d}/{name}_geo.npy', np.dstack([res['alt'][..., 2], res['dat'], L]).astype(np.float32)); print('GEO', name, len(F), res['alt'][..., 2].min(), res['alt'][..., 2].max(), L.mean(), flush=True)
