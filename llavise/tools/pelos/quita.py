# Takes a mesh, and all that only it used, out of a GLB. Nothing else changes: every byte that stays is copied as it was.   python quita.py <file.glb> <name of the mesh> [out.glb]
# For the dense heads (assets/people/hi/h_*.glb) of those who wear a head of hair of melena.py. The light head keeps its old hair, for when pelos.glb does not come.
import sys, json, struct
src, name = sys.argv[1:3]; out = sys.argv[3] if len(sys.argv) > 3 else src; b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[20 + n + 8:]
gone = [i for i, m in enumerate(j['meshes']) if m.get('name') == name]
if not gone: sys.exit(f'{src}: no mesh called {name}')
if j.get('skins') or j.get('animations'): sys.exit('skins or animations: not made for that')
def keep(key, used):
    """Leaves the used ones of a list, and says where each one went."""
    L = j.get(key, []); to = {}; j[key] = [x for i, x in enumerate(L) if i in used and to.setdefault(i, len(to)) is not None]
    if key in j and not j[key]: del j[key]
    return to
nodes = keep('nodes', {i for i, x in enumerate(j['nodes']) if x.get('mesh') not in gone})
for x in j['nodes']: x['children'] = [nodes[c] for c in x['children'] if c in nodes] if 'children' in x else None; x['children'] or x.pop('children')
for s in j['scenes']: s['nodes'] = [nodes[i] for i in s['nodes'] if i in nodes]
meshes = keep('meshes', {x['mesh'] for x in j['nodes'] if 'mesh' in x})
for x in j['nodes']:
    if 'mesh' in x: x['mesh'] = meshes[x['mesh']]
P = [p for m in j['meshes'] for p in m['primitives']]; mats = keep('materials', {p['material'] for p in P if 'material' in p})
for p in P:
    if 'material' in p: p['material'] = mats[p['material']]
def refs(o):
    """Every reference to a texture inside the materials."""
    if isinstance(o, dict):
        for k, v in o.items():
            if k.endswith('Texture') and isinstance(v, dict) and 'index' in v: yield v
            else: yield from refs(v)
    elif isinstance(o, list):
        for v in o: yield from refs(v)
R = list(refs(j.get('materials', []))); tex = keep('textures', {r['index'] for r in R}); [r.update(index=tex[r['index']]) for r in R]
S = [(t, 'source') for t in j.get('textures', []) if 'source' in t] + [(e, 'source') for t in j.get('textures', []) for e in t.get('extensions', {}).values() if 'source' in e]
# pictures without a texture stay when something names them (the patches of the dense heads)
rest = json.dumps([j['meshes'], j.get('materials', []), j['nodes'], j['scenes'], j.get('extras'), j['asset']]); im = keep('images', {d[k] for d, k in S} | {i for i, x in enumerate(j.get('images', [])) if x.get('name') and json.dumps(x['name']) in rest}); [d.update({k: im[d[k]]}) for d, k in S]
A = [(p, 'indices') for p in P if 'indices' in p] + [(p['attributes'], k) for p in P for k in p['attributes']] + [(t, k) for p in P for t in p.get('targets', []) for k in t]; acc = keep('accessors', {d[k] for d, k in A}); [d.update({k: acc[d[k]]}) for d, k in A]
V = [(x, 'bufferView') for x in j.get('accessors', []) + j.get('images', []) if 'bufferView' in x]; assert not any('sparse' in x for x in j['accessors']); view = keep('bufferViews', {d[k] for d, k in V}); [d.update({k: view[d[k]]}) for d, k in V]
new = bytearray(); fall = 0
for v in j['bufferViews']:
    m = v.get('extensions', {}).get('EXT_meshopt_compression'); t = m or v
    if m: v['byteOffset'] = fall; fall += (v['byteLength'] + 3) & ~3
    o = t.get('byteOffset', 0); d = B[o:o + t['byteLength']]; new += b'\0' * (-len(new) % 4); t['byteOffset'] = len(new); new += d
new += b'\0' * (-len(new) % 4); j['buffers'][0]['byteLength'] = len(new)
if len(j['buffers']) > 1: j['buffers'][1]['byteLength'] = fall
J = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(new)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(new), 0x004E4942) + new); print(f'{out}: {len(b)} -> {28 + len(J) + len(new)} bytes, {len(j["meshes"])} mesh(es) left')
