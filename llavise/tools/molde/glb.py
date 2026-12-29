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
