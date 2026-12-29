# The ground of chapter ch08b: the northern half of the block between calle Temprado and calle Tomás de Ybarra, where the Hospital de la Caridad stands.
#   python -X utf8 tools/map/caridad.py          reads assets/map/sevilla.json (whole metres, already in the repository) and writes assets/map/caridad.json
# Level axes: origin on the north-west corner of the church (calle Temprado), x into the block, z along Temprado towards calle Santander. Same file layout as build.py's.
import json, math, os
HERE = os.path.dirname(os.path.abspath(__file__)); MAPS = os.path.join(HERE, '..', '..', 'assets', 'map')
city = json.load(open(os.path.join(MAPS, 'sevilla.json'), encoding='utf8'))
A, ROT = (-42, 488), -20.2
c, s = math.cos(math.radians(ROT)), math.sin(math.radians(ROT))
local = lambda r: [[round((r[i] - A[0]) * c + (r[i + 1] - A[1]) * s, 2), round(-(r[i] - A[0]) * s + (r[i + 1] - A[1]) * c, 2)] for i in range(0, len(r), 2)]
fine = lambda p: [(a[0] + (b[0] - a[0]) * t / 8, a[1] + (b[1] - a[1]) * t / 8) for a, b in zip(p, p[1:]) for t in range(9)]
near = lambda p, m=95: any(-m < x - 20 < m and -m < z - 25 < m for x, z in fine(p))
blocks = [p for p in map(local, city['blocks']) if near(p)]
own = min(blocks, key=lambda p: min(math.hypot(*q) for q in p))
streets = [dict(n=n, w=11 if 'Temprado' in n else 7, p=local(l)) for n, k, L in city['streets'] for l in L if near(local(l), 70)]
lat, lon = city['anchor'][0] - A[1] / 110950, city['anchor'][1] + A[0] / (111320 * math.cos(math.radians(city['anchor'][0])))
out = dict(id='caridad', name='Hospital de la Santa Caridad: calle Temprado', credit=city['credit'], anchor=[round(lat, 6), round(lon, 6)], rot=ROT, at=[0, 0], r=95,
           own=own, blocks=blocks, streets=streets, floor=[], cells=[], fronts=[], signs=[], buildings=[], open=[], water=[], points=[])
json.dump(out, open(os.path.join(MAPS, 'caridad.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('own block', own)
for b in blocks: print(len(b), [round(v) for q in b[:5] for v in q])
print([(q['n'], q['p'][:2]) for q in streets])
