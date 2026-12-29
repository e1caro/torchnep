# Step 0 for the second line of the cast: a head of its own to carve, made from one of the street's, with four times its triangles on curved patches.
#   python base.py <unpacked street heads> <out> new:old,new:old...      then caras.py on <out>. rigs.json gets the place of the face bones of each new head.
import sys, os, json, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../cuerpos')
from denso import *

src, out, names = sys.argv[1:4]; rf = PEOPLE + '/rigs.json'; R = json.load(open(rf))
for a, b in (q.split(':') for q in names.split(',')):
    s, o = f'{src}/h_{b}', f'{out}/h_{a}'; shutil.rmtree(o, ignore_errors=True); shutil.copytree(s, o); M = json.load(open(s + '/meta.json')); p = load(s, 'head'); d = subdivide(p, 2); r = Part(); J, W = top4(d.w)
    r.pos, r.nrm, r.uv, r.idx, r.J, r.W, r.col = d.pos, d.nrm, d.uv, d.idx, J[d.pid], W[d.pid], d.col; r.morph = {k: v[d.pid] for k, v in d.morph.items()}
    save(r, o, 'head', M['head']['tex']); R['heads'][a] = json.loads(json.dumps(R['heads'][b])); print(a, 'from', b, len(p.idx), '->', len(r.idx), 'triangles,', len(r.pos), 'vertices')
json.dump(R, open(rf, 'w'), separators=(',', ':'))
