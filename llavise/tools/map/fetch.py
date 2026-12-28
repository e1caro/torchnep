# Reads Overture Maps (open data, on its public S3 bucket) for a bounding box and writes one GeoJSON-lines file per type.
# python fetch.py                          lists the releases that are still online
# python fetch.py <release> <folder> [type ...]
import os, sys, json, time
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc
import shapely
from shapely.geometry import mapping
xmin, ymin, xmax, ymax = -6.0120, 37.3740, -5.9780, 37.4060
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'), request_timeout=60, connect_timeout=20)
B = 'overturemaps-us-west-2/release/'
if len(sys.argv) < 2:
    print(sorted(i.base_name for i in s3.get_file_info(fs.FileSelector(B)))[-4:]); sys.exit()
rel, DST = sys.argv[1], sys.argv[2]; wanted = sys.argv[3:] or ['segment', 'building', 'building_part', 'water', 'land_use', 'infrastructure', 'place']; os.makedirs(DST, exist_ok=True)
KEEP = { 'segment': ['id', 'geometry', 'subtype', 'class', 'subclass', 'names', 'road_surface', 'road_flags', 'level_rules'],
         'building': ['id', 'geometry', 'height', 'num_floors', 'class', 'subtype', 'names', 'roof_shape', 'roof_height', 'has_parts'],
         'building_part': ['id', 'geometry', 'height', 'num_floors', 'building_id', 'roof_shape', 'min_height'],
         'water': ['id', 'geometry', 'subtype', 'class', 'names'], 'land_use': ['id', 'geometry', 'subtype', 'class', 'names'],
         'land': ['id', 'geometry', 'subtype', 'class', 'names'], 'infrastructure': ['id', 'geometry', 'subtype', 'class', 'names', 'height'],
         'place': ['id', 'geometry', 'names', 'categories'] }
THEME = { 'segment': 'transportation', 'building': 'buildings', 'building_part': 'buildings', 'water': 'base', 'land_use': 'base', 'land': 'base', 'infrastructure': 'base', 'place': 'places' }
for t in wanted:
    t0 = time.time(); d = ds.dataset(f'{B}{rel}/theme={THEME[t]}/type={t}/', filesystem=s3)
    f = (pc.field('bbox', 'xmin') < xmax) & (pc.field('bbox', 'xmax') > xmin) & (pc.field('bbox', 'ymin') < ymax) & (pc.field('bbox', 'ymax') > ymin)
    cols = [c for c in KEEP[t] if c in d.schema.names]; n = 0
    with open(os.path.join(DST, f'{t}.jsonl'), 'w', encoding='utf8', newline='\n') as out:
        for b in d.scanner(filter=f, columns=cols, batch_size=20000).to_batches():
            for r in b.to_pylist():
                g = shapely.from_wkb(r.pop('geometry')); nm = r.pop('names', None); r['name'] = (nm or {}).get('primary')
                out.write(json.dumps({'p': {k: v for k, v in r.items() if v not in (None, [], {})}, 'g': mapping(g)}, ensure_ascii=False, default=str) + '\n'); n += 1
    print(t, n, 'features', round(time.time() - t0), 's', len(d.files), 'files', flush=True)
