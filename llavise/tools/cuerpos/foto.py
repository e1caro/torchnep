# Changes the pictures inside a GLB and nothing else, so that the dense set, which counts on the exact points of the light file, still fits.   python foto.py file.glb name=picture.png[@quality] ...
import io, json, struct, sys
from PIL import Image
def swap(path, pics, out=None):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; new = {}
    for name, (im, q) in pics.items():
        i = next(x for x in j['images'] if x['name'].endswith(name)); o = io.BytesIO(); im.save(o, 'WEBP', quality=q, method=6, use_sharp_yuv=True); new[i['bufferView']] = o.getvalue(); i['mimeType'] = 'image/webp'
    o = bytearray(); at = []                                                                     # every piece of the first buffer, in its order
    for k, v in enumerate(j['bufferViews']):
        for w in (v, v.get('extensions', {}).get('EXT_meshopt_compression')):
            if w and w['buffer'] == 0: at.append((w.get('byteOffset', 0), k, w))
    for off, k, w in sorted(at, key=lambda x: x[0]):
        o += b'\0' * (-len(o) % 4); x = new[k] if k in new and w is j['bufferViews'][k] else b[off:off + w['byteLength']]; w['byteOffset'] = len(o); w['byteLength'] = len(x); o += x
    o += b'\0' * (-len(o) % 4); j['buffers'][0]['byteLength'] = len(o); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    open(out or path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(o)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(o), b'BIN\0') + bytes(o)); return len(d), 28 + len(t) + len(o)
if __name__ == '__main__':
    P = {}
    for a in sys.argv[2:]: k, v = a.split('='); v, _, q = v.partition('@'); P[k] = (Image.open(v).convert('RGB'), int(q or 80))
    print(sys.argv[1], *swap(sys.argv[1], P))
