# reads the pictures of a .glb (and puts others in their place)
import json, struct, io
from PIL import Image
def read(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); return J, b[20 + n + 8:]
def pictures(p):
    J, B = read(p); out = {}
    for i, t in enumerate(J.get('textures', [])):
        s = t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source')); im = J['images'][s]; v = J['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0)
        if v['byteLength'] < 32: continue      # taken out by mete.py
        out[t.get('name') or im.get('name') or str(i)] = Image.open(io.BytesIO(B[o:o + v['byteLength']]))
    return out
def write(p, J, B):
    """The same binary part under a changed head."""
    j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); B = bytes(B[:J['buffers'][0]['byteLength']]); B += b'\0' * (-len(B) % 4)
    open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + 8 + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + B)
