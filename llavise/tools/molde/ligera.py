# python ligera.py in.glb out.glb [m=78] [n=70] [min=250000]     packs the big pictures of a garment again (m = colour, n = relief), leaves the rest; keeps the old one where the new is not smaller
import sys, json, struct, io; sys.path.insert(0, __file__.replace('\\', '/').rsplit('/', 1)[0]); import glb
from PIL import Image
src, dst, *kv = sys.argv[1:]; kv = {k: int(v) for k, v in (x.split('=') for x in kv)}; J, B = glb.read(src); new = {}
for im in J.get('images', []):
    v = J['bufferViews'][im['bufferView']]; d = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; k = im.get('name', '')[-1:]
    if k not in 'mn' or len(d) < kv.get('min', 250000): continue
    p = Image.open(io.BytesIO(bytes(d))); s = io.BytesIO(); p.convert('RGBA' if p.mode == 'RGBA' else 'RGB').save(s, 'WEBP', quality=kv.get(k, 78 if k == 'm' else 70), method=5, exact=False)
    if s.tell() < len(d): new[im['bufferView']] = s.getvalue()
O = bytearray()
for i, v in enumerate(J['bufferViews']):
    w = v.get('extensions', {}).get('EXT_meshopt_compression') or v; at, n = w.get('byteOffset', 0), w['byteLength']; d = new.get(i, B[at:at + n]); O += b'\0' * (-len(O) % 4); w['byteOffset'] = len(O); w['byteLength'] = len(d); O += d
O += b'\0' * (-len(O) % 4); J['buffers'][0]['byteLength'] = len(O); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + 8 + len(O)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(O), b'BIN\0') + O)
