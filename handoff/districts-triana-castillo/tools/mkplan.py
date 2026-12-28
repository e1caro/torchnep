# out/<id>.json -> js/districts/<id>_plan.js
import json,sys
i=sys.argv[1]; D='/tmp/claude-0/s/125024575263/scratchpad/map/triana/'; m=json.load(open(D+f'out/{i}.json')); ns={}; exec(open(D+f'cfg_{i}.py').read(),ns)
from shapely.geometry import Polygon
F=Polygon(m['floor'][0]).buffer(26)
m['buildings']=[b for b in m['buildings'] if Polygon(b['p']).buffer(0).intersects(F)]
m['streets']=[s for s in m['streets'] if s['n']]; m['blocks']=[]; m['open']=[o for o in m['open'] if o['c'] in('park','garden','plaza','pedestrian')]
P=ns['CFG']; txt=open(D+f'cfg_{i}.py').read().strip()
j=lambda v: json.dumps(v,ensure_ascii=False,separators=(',',':'))
h=f"""// The real plan under chapter {ns['N']} ({ns['T']}): what tools/map/build.py writes for this framing (same file layout as assets/map/*.json, read by
// js/districts/real.js). Data: {m['credit']}. To make it again, call build.district('{i}', CFG) with
"""+''.join('//   '+l+'\n' for l in txt.splitlines() if not l.startswith(('N=','T=')))
open(f'/home/user/torchnep/llavise/js/districts/{i}_plan.js','w').write(h+'export default {\n'+',\n'.join(f'  {k}: {j(v)}' for k,v in m.items())+',\n};\n')
print(i,{k:len(v) for k,v in m.items() if isinstance(v,list)})
