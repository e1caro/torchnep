# Small kit shared by the scripts that model leaves, props and windows inside Blender: meshes from numpy arrays with colour per vertex,
# the card set up, and renders of colour, normal, height and sky light read back as arrays.
import bpy, os, math, numpy as np
import OpenImageIO as oiio


class Malla:
    """Grows a mesh piece by piece. co (n,3) metres, f quads (m,4), col (n,3) sRGB 0..255, gl (n,) roughness, me (n,) metal."""

    def __init__(s): s.P, s.F, s.C, s.G, s.n = [], [], [], [], 0

    def add(s, co, f, col, rough=0.6, metal=0.0):
        co = np.asarray(co, np.float32).reshape(-1, 3); m = len(co); s.P.append(co); s.F.append(np.asarray(f, np.int32).reshape(-1, 4) + s.n); s.C.append(np.broadcast_to(np.asarray(col, np.float32).reshape(-1, 3), (m, 3))); s.G.append(np.stack([np.broadcast_to(np.asarray(rough, np.float32), (m,)), np.broadcast_to(np.asarray(metal, np.float32), (m,))], -1)); s.n += m

    def grid(s, co, col, rough=0.6, metal=0.0, wrap=False):
        """co (h, w, 3); wrap closes the row on itself."""
        co = np.asarray(co, np.float32); h, w = co.shape[:2]; i = np.arange(h - 1)[:, None]; j = np.arange(w if wrap else w - 1)[None]; k = (j + 1) % w; q = np.stack([i * w + j, i * w + k, (i + 1) * w + k, (i + 1) * w + j], -1).reshape(-1, 4); c = np.asarray(col, np.float32); c = np.broadcast_to(c, (h, w, 3)) if c.ndim < 3 else c; r = np.broadcast_to(np.asarray(rough, np.float32), (h, w)).ravel(); s.add(co, q, c.reshape(-1, 3), r, metal)

    def tubo(s, pts, r, col, k=8, rough=0.6, metal=0.0):
        """A tube through pts; r a number or one per point."""
        p = np.asarray(pts, float); n = len(p); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; up = np.array([0, 0, 1.0]) if abs(t[0, 2]) < 0.9 else np.array([1.0, 0, 0]); R = np.broadcast_to(np.asarray(r, float), (n,)); a = np.arange(k) / k * 2 * np.pi; o = []
        for i in range(n): x = np.cross(up, t[i]); x /= np.linalg.norm(x) + 1e-9; y = np.cross(t[i], x); up = y; o.append(p[i] + R[i] * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
        s.grid(np.stack(o), col, rough, metal, wrap=True)

    def torno(s, prof, col, k=48, at=(0, 0, 0), rough=0.6, metal=0.0, axis='z'):
        """A turned shape: prof (n,2) radius and height; col one colour or one per profile point."""
        q = np.asarray(prof, float); a = np.arange(k) / k * 2 * np.pi; co = np.stack([q[:, :1] * np.cos(a), q[:, :1] * np.sin(a), np.repeat(q[:, 1:], k, 1)], -1) + np.asarray(at); c = np.asarray(col, np.float32); c = np.repeat(c[:, None], k, 1) if c.ndim == 2 else c; s.grid(co, c, rough if np.ndim(rough) == 0 else np.repeat(np.asarray(rough)[:, None], k, 1), metal, wrap=True)

    def caja(s, a, b, col, rough=0.6, metal=0.0, bev=0.0):
        """A box from corner a to corner b, its edges broken by bev."""
        a, b = np.asarray(a, float), np.asarray(b, float); c, h = (a + b) / 2, (b - a) / 2; e = min(bev, h.min() * 0.9)
        for ax in range(3):
            for sg in (-1, 1):
                u, v = (ax + 1) % 3, (ax + 2) % 3; g = np.array([-1, -1 + 1e-6, 1 - 1e-6, 1]); U, V = np.meshgrid(g, g); inn = (np.abs(U) < 0.9999999) if e else None; co = np.zeros((4, 4, 3)); lu, lv = np.array([-h[u], -h[u] + e, h[u] - e, h[u]]), np.array([-h[v], -h[v] + e, h[v] - e, h[v]]); LU, LV = np.meshgrid(lu, lv); d = np.zeros((4, 4)); d[[0, 3], :] = 1; d[:, [0, 3]] = 1; k = 1 - 1 / math.sqrt(2)
                co[..., u] = LU * (1 - 0) - np.sign(LU) * e * k * d * (np.abs(LU) > h[u] - e * 0.5); co[..., v] = LV - np.sign(LV) * e * k * d * (np.abs(LV) > h[v] - e * 0.5); co[..., ax] = sg * (h[ax] - e * k * d); co += c; co = co if sg > 0 else co[:, ::-1]; s.grid(co, col, rough, metal)

    def objeto(s, name='m', smooth=True):
        P, F, C, G = np.concatenate(s.P), np.concatenate(s.F), np.concatenate(s.C) / 255, np.concatenate(s.G); C = np.where(C > 0.04045, ((C + 0.055) / 1.055) ** 2.4, C / 12.92); me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), smooth))
        c = np.ones((len(P), 4), np.float32); c[:, :3] = C; me.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel()); g = np.ones((len(P), 4), np.float32); g[:, 0] = G[:, 0]; g[:, 1] = G[:, 1]; me.attributes.new('ras', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', g.ravel()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def limpia(spp=128):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            p.compute_device_type = t; p.get_devices()
            if any(x.type == t for x in p.devices):
                for x in p.devices: x.use = x.type == t
                sc.cycles.device = 'GPU'; break
        except Exception: pass
    sc.cycles.samples = spp; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.film_transparent = True; sc.cycles.max_bounces = 6; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; return sc


def material(kind):
    """col the colour; ras roughness and metal; nor the normal as the camera at +z sees it; pos the place; luz a matt surface in its own colour."""
    m = bpy.data.materials.get(kind)
    if m: return m
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial')
    if kind == 'luz': b = t.nodes.new('ShaderNodeBsdfDiffuse'); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'; t.links.new(a.outputs['Color'], b.inputs[0]); t.links.new(b.outputs[0], out.inputs[0]); return m
    e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], out.inputs[0])
    if kind in ('col', 'ras'): a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = kind; t.links.new(a.outputs['Color'], e.inputs[0])
    else:
        g = t.nodes.new('ShaderNodeNewGeometry')
        if kind == 'pos': t.links.new(g.outputs['Position'], e.inputs[0])
        else: # the back of a leaf shows its own side
            x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY_ADD'; x.inputs[1].default_value = (0.5, 0.5, 0.5); x.inputs[2].default_value = (0.5, 0.5, 0.5); t.links.new(g.outputs['Normal'], x.inputs[0]); t.links.new(x.outputs[0], e.inputs[0])
    return m


def camara(w, h, x=0, y=0, z=10):
    sc = bpy.context.scene; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = max(w, h); c.location = (x, y, z); sc.collection.objects.link(c); sc.camera = c; return c


def pase(objs, kind, W, H, spp, tmp):
    """One picture (H, W, 4), row 0 at the bottom."""
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.cycles.samples = spp; sc.cycles.use_denoising = kind == 'luz'; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1) if kind == 'luz' else (0, 0, 0, 1)
    for o in objs: o.data.materials.clear(); o.data.materials.append(material(kind))
    f = os.path.abspath(tmp); sc.render.filepath = f; bpy.ops.render.render(write_still=True); a = oiio.ImageBuf(f).get_pixels(oiio.FLOAT)[::-1].copy(); os.remove(f); return a


def srgb(a): a = np.clip(a, 0, 1); return np.where(a > 0.0031308, 1.055 * a ** (1 / 2.4) - 0.055, a * 12.92)
