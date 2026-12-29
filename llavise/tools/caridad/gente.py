# People of the game, posed by caridad_posa.mjs (figuras.json), inside a Blender scene.
import json, os
from escena import *
from escultura import rot
HERE = os.path.dirname(os.path.abspath(__file__))
_m = {}


def person(name, at=(0, 0, 0), yaw=0., s=1., R=None, robe=None, mantle=None, all_=None, src=None, skin=None, only=None):
    """robe, mantle: a colour that takes the place of the cloth's own (its folds are kept). all_: one material for the whole figure (a statue). Returns the objects."""
    d = f'{src or HERE}/gente/{name}'
    out = []
    M = rot((0, 1, 0), yaw) if R is None else np.asarray(R) @ rot((0, 1, 0), yaw)
    for o in json.load(open(f'{d}/meta.json')):
        if only and o['name'] not in only:
            continue
        rd = lambda k, t=np.float32: np.fromfile(f"{d}/{o['i']}_{k}.bin", t)
        p, uv, f = rd('pos').reshape(-1, 3).astype(float), rd('uv').reshape(-1, 2), rd('idx', np.uint32).reshape(-1, 3).astype(np.int64)
        if not o['flip']:
            uv = np.c_[uv[:, 0], 1 - uv[:, 1]]
        c = mantle if o['name'] == 'mantle' else robe if o['name'] == 'body' else skin if o['name'] == 'head' else None
        m = all_
        if m is None:
            k = (name, o['i'], c)
            if k not in _m:
                m = _m[k] = mat(f"{name}_{o['name']}", rough=.75, sheen=.1)
                N, L, b = m.node_tree.nodes, m.node_tree.links, bsdf(m)
                if o['pic']:
                    t = N.new('ShaderNodeTexImage'); t.image = D.images.load(f"{d}/{o['pic']}", check_existing=True)
                    col = t.outputs[0]
                    if c is not None:                                         # cloth of another colour: only the light and shade of the picture stay
                        g = N.new('ShaderNodeRGBToBW'); L.new(col, g.inputs[0])
                        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .0, (.30 if o['name'] == 'mantle' or 'toca' in name else .75), .45, 1.05
                        L.new(g.outputs[0], r.inputs[0])
                        v = N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs[0].default_value = c
                        L.new(r.outputs[0], v.inputs['Scale']); col = v.outputs[0]
                    L.new(col, b.inputs['Base Color'])
                    if o['alpha']:
                        L.new(t.outputs[1], b.inputs['Alpha'])
                elif o['col']:
                    a = N.new('ShaderNodeVertexColor'); a.layer_name = 'col'; L.new(a.outputs[0], b.inputs['Base Color'])
            m = _m[k]
        q = p * s @ M.T + np.asarray(at, float)
        out.append(mesh(name + '_' + o['name'], q, f, m, uv, col=rd('col').reshape(-1, 3) if o['col'] else None))
    return out
