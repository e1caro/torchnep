# python mete.py in.glb out.glb map=a.png normalMap=b.png [q=90]     [matiz=0.35] [lado=1024]     puts pictures into a garment's file (webp inside), and leaves all the rest as it was
import sys, json, struct, io; sys.path.insert(0, __file__.replace('\\', '/').rsplit('/', 1)[0]); import glb
from PIL import Image
src, dst, *kv = sys.argv[1:]; kv = dict(x.split('=') for x in kv); q = int(kv.pop('q', 90)); lado = int(kv.pop('lado', 0)); matiz = float(kv.pop('matiz', 0)); J, B = glb.read(src); B = bytearray(B)
for m in J['meshes'] if matiz else []: m.setdefault('extras', {})['matiz'] = matiz      # the picture is not the colour but how it differs from the cloth's own (js/ropa.js)
for slot, f in kv.items():
    im = Image.open(f); im = im.convert('RGBA' if im.mode == 'RGBA' else 'RGB'); im = im.resize((lado, lado), Image.LANCZOS) if lado else im; s = io.BytesIO(); im.save(s, 'WEBP', quality=q, method=5); d = s.getvalue(); B += b'\0' * (-len(B) % 4); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(d)}); B += d
    name = src.replace('\\', '/').rsplit('/', 1)[-1][:-4] + '_' + slot[0]; J.setdefault('images', []).append({'bufferView': len(J['bufferViews']) - 1, 'mimeType': 'image/webp', 'name': name}); J['textures'].append({'sampler': 0, 'name': name, 'extensions': {'EXT_texture_webp': {'source': len(J['images']) - 1}}} if J.get('samplers') else {'name': name, 'extensions': {'EXT_texture_webp': {'source': len(J['images']) - 1}}}); i = len(J['textures']) - 1
    has = [m for m in J['materials'] if m.get('name') != 'hair' and ('baseColorTexture' in m.get('pbrMetallicRoughness', {}) if slot == 'map' else 'normalTexture' in m)]      # the hair has a picture of its own, cut out by its alpha: it stays
    for m in has or [m for m in J['materials'] if m.get('name') != 'hair']:
        if slot == 'map': m.setdefault('pbrMetallicRoughness', {})['baseColorTexture'] = {'index': i}
        else: m['normalTexture'] = {**m.get('normalTexture', {}), 'index': i}
# what nobody points at any more goes
used = {m[k]['index'] for m in J['materials'] for k in ('normalTexture', 'occlusionTexture') if k in m} | {m['pbrMetallicRoughness'][k]['index'] for m in J['materials'] for k in ('baseColorTexture', 'metallicRoughnessTexture') if k in m.get('pbrMetallicRoughness', {})}
gone = {J['textures'][i].get('extensions', {}).get('EXT_texture_webp', {}).get('source', J['textures'][i].get('source')) for i in range(len(J['textures'])) if i not in used}; drop = {J['images'][i]['bufferView'] for i in gone}; O = bytearray()
for i, v in enumerate(J['bufferViews']):
    w = v.get('extensions', {}).get('EXT_meshopt_compression') or v; at, n = w.get('byteOffset', 0), w['byteLength']; assert w.get('buffer', 0) == 0; d = B[at:at + n] if i not in drop else b'\0' * 4; O += b'\0' * (-len(O) % 4); w['byteOffset'] = len(O); w['byteLength'] = len(d); O += d
O += b'\0' * (-len(O) % 4); J['buffers'][0]['byteLength'] = len(O); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + 8 + len(O)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(O), b'BIN\0') + O); print(dst, round((28 + len(j) + len(O)) / 1e6, 2), 'MB')
