#!/usr/bin/env python3
"""Turns the Overture / OpenStreetMap extract that fetch.py reads into the game's map files.

    python tools/map/build.py <folder with the .jsonl files> [district ...]

Writes assets/map/sevilla.json (the old town, for the plan in the game) and assets/map/<district>.json (what
js/districts/real.js builds a level from). Needs shapely 2. The files are derived from OpenStreetMap: ODbL, see
assets/map/LICENSE.md.

District files are in local metres, x east and z south, turned by `rot` degrees about the anchor (rot is the rotDeg of
the engine: a part placed with it faces where real south was) and then moved by `at`, so a chapter keeps its numbers.
"""
import json, math, sys, os, hashlib
from collections import defaultdict
from shapely import make_valid, set_precision
from shapely.geometry import shape, Point, Polygon, MultiPolygon, LineString, box
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from shapely.affinity import affine_transform
from shapely.prepared import prep

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
ONLY = sys.argv[2:]
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'map'))
CREDIT = '© OpenStreetMap contributors, Overture Maps Foundation · ODbL 1.0'
WALK = {'pedestrian', 'living_street', 'residential', 'footway', 'steps', 'path', 'unclassified', 'tertiary', 'secondary', 'primary', 'service', 'unknown'}

# r: half the side of the square that is kept, in metres. rot, at: see above. seed: real (lat, lon) spots that must be walkable (default: the anchor).
# play: rectangles people walk in, in the file's own metres (default: everything within r - 12). cut: rectangles taken out of the blocks. void: rectangles
# the district fills itself. skip: rectangles where the edge gets no façade (the district puts something there). wall: where the edge is a city wall.
# shut: streets that stay outside.
DISTRICTS = {
  'santacruz':  dict(name='Barrio de Santa Cruz', anchor=(37.3848, -5.9905), r=130),
  'muerte':     dict(name='Calle de la Muerte (Susona)', anchor=(37.3848, -5.9905), r=100, rot=0),
  'jueves':     dict(name='Calle Feria', anchor=(37.3990, -5.9907), r=100, main='Calle Feria'),
  'banos':      dict(name='Calle Baños', anchor=(37.3946, -5.9992), r=100, main='Calle Baños'),
  'santaines':  dict(name='Santa Inés, Doña María Coronel', anchor=(37.3935, -5.9897), r=100, main='Calle Doña María Coronel'),
  'triana':     dict(name='Triana, Calle Betis', anchor=(37.3860, -6.0034), r=110, main='Calle Betis'),
  'castillo':   dict(name='Castillo de San Jorge', anchor=(37.3860, -6.0034), r=100, main='Callejón de la Inquisición'),
  'giralda':    dict(name='Catedral, Giralda, Patio de los Naranjos', anchor=(37.3861, -5.9926), r=110, main='Calle Alemanes'),
  'sierpes':    dict(name='Calle Sierpes', anchor=(37.3906, -5.9946), r=190, main='Calle Sierpes'),
  'arenal':     dict(name='Torre del Oro, el río', anchor=(37.3824, -5.9964), r=110, main='Paseo de Cristóbal Colón'),
  'puertareal': dict(name='Puerta Real', anchor=(37.3937, -6.0019), r=100, main='Calle Alfonso XII'),
}
try:
    from places import PLACES                                     # hand-made choices per district live in places.py
    for k, v in PLACES.items(): DISTRICTS.setdefault(k, {}).update(v)
except ImportError: pass

# what the plan names besides its streets, and where the story's places are (lat, lon)
MARKS = {'La Catedral': (37.3857, -5.9932), 'La Giralda': (37.38617, -5.99248), 'El Alcázar': (37.3831, -5.9914), 'La Torre del Oro': (37.38245, -5.99644), 'La Maestranza': (37.3859, -5.9985), 'El Ayuntamiento': (37.38872, -5.99448),
         'El Salvador': (37.38975, -5.9926), 'Las Setas': (37.3932, -5.9918), 'Casa de Pilatos': (37.3899, -5.9870), 'El Museo': (37.3925, -5.9999), 'La Alameda': (37.3990, -5.9939), 'La Macarena': (37.4026, -5.9893), 'Santa Ana': (37.38287, -6.00058), 'San Telmo': (37.3805, -5.9937)}
STORY = {'santacruz': ('Plaza de Doña Elvira', (37.38483, -5.99052)), 'patio': ('El patio', (37.38405, -5.98975)), 'muerte': ('Calle Susona', (37.38455, -5.99035)), 'jueves': ('Calle Feria', (37.3990, -5.9907)), 'banos': ('Calle Baños', (37.3946, -5.9992)),
         'santaines': ('Santa Inés', (37.3935, -5.9897)), 'triana': ('Calle Betis', (37.3848, -6.0024)), 'castillo': ('Castillo de San Jorge', (37.3857, -6.0035)), 'caridad': ('Calle Temprado', (37.3845, -5.9955)), 'giralda': ('Patio de los Naranjos', (37.38655, -5.9929)),
         'sierpes': ('Calle Sierpes', (37.3906, -5.9946)), 'alameda': ('Alameda de Hércules', (37.39705, -5.99400)), 'macarena': ('Muralla de la Macarena', (37.40232, -5.98852)), 'arenal': ('Torre del Oro', (37.3824, -5.9964)), 'puertareal': ('Puerta Real', (37.3937, -6.0019))}

def load(kind):
    out = []
    for line in open(os.path.join(SRC, kind + '.jsonl'), encoding='utf8'):
        o = json.loads(line); g = shape(o['g'])
        if not g.is_valid: g = make_valid(g)
        out.append((o['p'], g))
    return out
RAW = {k: load(k) for k in ('segment', 'building', 'land_use', 'infrastructure', 'water')}

def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g is None or g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
def matrix(anchor, rot=0, at=(0, 0)):
    """lon/lat -> file metres, as a shapely affine [a, b, d, e, xoff, yoff]."""
    lat, lon = anchor; kx = 111320 * math.cos(math.radians(lat)); kz = 110950; r = math.radians(rot); c, s = math.cos(r), math.sin(r)
    # east, south -> turned the way THREE turns about y: x' = x c + z s, z' = -x s + z c
    return [c * kx, -s * kz, -s * kx, -c * kz, at[0] - lon * c * kx + lat * s * kz, at[1] + lon * s * kx + lat * c * kz]
R1 = lambda v: round(float(v), 2)
ring = lambda cs, n=2: [[round(float(x), n), round(float(y), n)] for x, y, *_ in list(cs)[:-1]]
def floors(p):
    if p.get('num_floors'): return max(1, min(6, int(p['num_floors'])))
    if p.get('height'): return max(1, min(5, round(p['height'] / 3.3)))
    return 2
seed_of = lambda *a: int(hashlib.md5(repr(a).encode()).hexdigest()[:6], 16) % 9973

def greedy(cells):
    """A set of (i, j) unit cells as few rectangles [i0, j0, i1, j1)."""
    left, out = set(cells), []
    for i, j in sorted(cells, key=lambda c: (c[1], c[0])):
        if (i, j) not in left: continue
        i1 = i
        while (i1 + 1, j) in left: i1 += 1
        j1 = j
        while all((k, j1 + 1) in left for k in range(i, i1 + 1)): j1 += 1
        for a in range(i, i1 + 1):
            for b in range(j, j1 + 1): left.discard((a, b))
        out.append((i, j, i1 + 1, j1 + 1))
    return out

def district(did, c):
    r = c['r']; rot = c.get('rot'); at = c.get('at', (0, 0))
    if rot is None:                                              # lay the main street along z
        m0 = matrix(c['anchor']); pts = [affine_transform(g, m0) for p, g in RAW['segment'] if p.get('name') == c['main']]
        pts = [q for q in pts if q.distance(Point(0, 0)) < r]; vx = vz = 0
        for l in pts:
            a, b = l.coords[0], l.coords[-1]; dx, dz = b[0] - a[0], b[1] - a[1]
            if dx * vx + dz * vz < 0: dx, dz = -dx, -dz
            vx += dx; vz += dz
        rot = round(math.degrees(math.atan2(-vx, vz)), 1) if pts else 0
        if rot > 90: rot -= 180
        if rot < -90: rot += 180
    M = matrix(c['anchor'], rot, at); win = box(*c['win']) if 'win' in c else box(at[0] - r, at[1] - r, at[0] + r, at[1] + r)
    T = lambda g: affine_transform(g, M)
    B = []
    for p, g in RAW['building']:
        if p.get('class') in ('roof', 'shed', 'kiosk'): continue
        q = T(g)
        if not q.intersects(win): continue
        for x in polys(q):
            if x.area > 8: B.append((p, x))
    built = unary_union([g.buffer(0.02) for _, g in B])
    cut = unary_union([box(*q) for q in c.get('cut', [])] + [Polygon(q) for q in c.get('cutp', [])]); void = unary_union([box(*q) for q in c.get('void', [])])
    solid = built.buffer(0.7, join_style=2).buffer(-0.7, join_style=2).difference(cut).difference(void)
    segs = []
    for p, g in RAW['segment']:
        if p.get('subtype') != 'road' or p.get('class') not in WALK: continue
        q = T(g)
        if q.intersects(win): segs.append((p, q))
    shut = set(c.get('shut', []))
    lanes = [q for p, q in segs if p.get('name') and p['class'] in ('pedestrian', 'living_street', 'residential', 'footway') and p['name'] not in shut]
    solid = solid.difference(unary_union([q.buffer(1.25, join_style=2) for q in lanes]))      # drawn lines and drawn houses do not always agree: a street stays wide enough to walk
    opens = []
    for p, g in RAW['land_use']:
        if p.get('class') not in ('pedestrian', 'plaza', 'garden', 'park', 'grass'): continue
        q = T(g)
        if q.intersects(win) and q.geom_type.endswith('Polygon'): opens.append((p, q))
    water = [(p, q) for p, q in ((p, T(g)) for p, g in RAW['water']) if q.intersects(win) and q.geom_type.endswith('Polygon')]
    # --- where people walk
    half = c.get('street', 7)
    play = unary_union([box(*q) for q in c['play']]) if 'play' in c else win.buffer(-12, join_style=2)
    named = [q for p, q in segs if (p.get('name') or p['class'] in ('pedestrian', 'living_street')) and p.get('name') not in shut]
    space = unary_union([q.buffer(half) for q in named] + [q for p, q in opens if p['class'] in ('pedestrian', 'plaza') and p.get('name') not in shut] + ([cut] if not cut.is_empty else []))
    space = unary_union([Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 150]) for q in polys(space)])   # flower beds are not walls
    wet = unary_union([q for _, q in water]) if water else Polygon()
    free = space.intersection(play).difference(solid).difference(void).difference(wet)
    free = free.buffer(-0.6, join_style=2).buffer(0.6, join_style=2).simplify(0.3)
    seeds = [T(Point(b, a)) for a, b in c.get('seed', [c['anchor']])]
    parts = [q for q in polys(free) if any(q.distance(s) < 12 for s in seeds)] or polys(free)[:1]
    free = max(parts, key=lambda q: q.area) if parts else Polygon()
    free = Polygon(free.exterior, [h for h in free.interiors if Polygon(h).area > 6]).buffer(0)
    if free.geom_type != 'Polygon': free = max(polys(free), key=lambda q: q.area)
    # --- what stands along its edge
    tree = STRtree([g for _, g in B]); pfree = prep(free.buffer(-0.02)); edge = play.exterior; cross = unary_union(lanes).intersection(edge); walls = [box(*q) for q in c.get('wall', [])]; skip = [box(*q) for q in c.get('skip', [])]; blind = [box(*q) for q in c.get('blind', [])]; fronts = []; low = [(box(*q[:4]), q[4]) for q in c.get('floors', [])]
    def kind_at(x, z, nx, nz):
        q = Point(x - nx * 0.9, z - nz * 0.9)
        if void.distance(Point(x, z)) < 0.25 or any(w.contains(Point(x, z)) for w in skip): return ('void', 0)
        if edge.distance(Point(x, z)) < 0.35 and not cross.is_empty and cross.distance(Point(x, z)) < 4.6: return ('end', 0)
        if any(w.contains(Point(x, z)) for w in walls): return ('wall', 0)
        if any(w.contains(Point(x, z)) for w in blind): return ('yard', 0)
        i = [k for k in tree.query(q) if B[k][1].contains(q)]
        return ('house', int(i[0])) if i else ('yard', 0) if not cut.is_empty and cut.distance(Point(x, z)) > 0.3 or cut.is_empty else ('house', -1)
    for rg in [free.exterior, *free.interiors]:
        cs = list(rg.coords)
        for (ax, az), (bx, bz) in zip(cs, cs[1:]):
            L = math.hypot(bx - ax, bz - az)
            if L < 0.25: continue
            ux, uz = (bx - ax) / L, (bz - az) / L; nx, nz = -uz, ux; mx, mz = (ax + bx) / 2, (az + bz) / 2
            if not free.contains(Point(mx + nx * 0.1, mz + nz * 0.1)): nx, nz = -nx, -nz
            f = math.degrees(math.atan2(nx, nz)); n = max(1, round(L / 0.5)); runs = []
            for i in range(n):
                k = kind_at(ax + ux * L * (i + .5) / n, az + uz * L * (i + .5) / n, nx, nz)
                if runs and runs[-1][0] == k: runs[-1][2] = (i + 1) / n * L
                else: runs.append([k, i / n * L, (i + 1) / n * L])
            while len(runs) > 1:                                 # a run too short for a front joins its longer neighbour
                i = min(range(len(runs)), key=lambda j: runs[j][2] - runs[j][1] + (9 if runs[j][0][0] in ('end', 'void', 'wall') else 0))
                if runs[i][2] - runs[i][1] >= 2.8 or runs[i][0][0] in ('end', 'void', 'wall'): break
                nb = [j for j in (i - 1, i + 1) if 0 <= j < len(runs)]; j = max(nb, key=lambda j: runs[j][2] - runs[j][1]); runs[j][1] = min(runs[j][1], runs[i][1]); runs[j][2] = max(runs[j][2], runs[i][2]); runs.pop(i)
            for (kd, bi), s0, s1 in runs:
                if kd == 'void': continue
                W = s1 - s0; m = 1 if kd in ('end', 'wall') else max(1, round(W / 6.4)); fl = floors(B[bi][0]) if kd == 'house' and bi >= 0 else 2
                for i in range(m):
                    w = W / m; s = s0 + w * (i + .5); x, z = ax + ux * s, az + uz * s; d = 5.0
                    for bx0, k in low:
                        if bx0.contains(Point(x, z)): fl = k
                    while d > 0.5:                               # as deep as it can be without coming out in another street
                        h = w / 2 - 0.03; q = Polygon([(x + ux * e * h - nx * g * d - nx * .04, z + uz * e * h - nz * g * d - nz * .04) for e, g in ((-1, 0), (1, 0), (1, 1), (-1, 1))])
                        if q.intersection(free).area < 0.05 and (void.is_empty or q.intersection(void).area < 0.05): break
                        d -= 0.5
                    fronts.append([kd, R1(x), R1(z), R1(w), round(f, 1), R1(max(d, 0.5)), fl, seed_of(did, bi, i, round(x), round(z))])
    # --- the floor for the physics: rectangles of 1 m cells
    fat = prep(free.buffer(0.35, join_style=2)); x0, z0, x1, z1 = [math.floor(v) - 1 for v in (free.bounds if not free.is_empty else (0, 0, 0, 0))]
    cells = [(i, j) for i in range(x0, x1 + 3) for j in range(z0, z1 + 3) if fat.intersects(box(i, j, i + 1, j + 1))]
    # --- streets with their measured width
    solid_all = unary_union([solid, win.boundary.buffer(0.1)]); streets = []; by = defaultdict(list); signs = []
    for p, q in segs:
        if p.get('name') or p['class'] in ('pedestrian', 'living_street', 'residential'): by[(p.get('name'), p['class'])] += lines(q.intersection(win))
    def width(l):
        ws = []
        for t in range(1, 8):
            a, b = l.interpolate(t / 8 - .02, normalized=True), l.interpolate(t / 8 + .02, normalized=True); L = a.distance(b) or 1; nx, nz = -(b.y - a.y) / L, (b.x - a.x) / L; w = 0
            for s in (1, -1):
                hit = LineString([(a.x, a.y), (a.x + s * nx * 25, a.y + s * nz * 25)]).intersection(solid_all); w += 25 if hit.is_empty else hit.distance(a)
            ws.append(w)
        return sorted(ws)[3]
    hs = [k for k in fronts if k[0] == 'house' and k[3] > 1.6]
    for (n, k), ls in by.items():
        if not ls: continue
        mg = linemerge(ls) if len(ls) > 1 else ls[0]
        for l in lines(mg):
            if l.length < 3: continue
            streets.append({'n': n, 'c': k, 'w': R1(width(l)), 'p': [[R1(x), R1(y)] for x, y in l.simplify(0.25).coords]})
            if n and hs and l.length > 9:
                for e in (4.0, l.length - 4.0):                  # a sign near each end, on a front that runs along the street
                    q, q2 = l.interpolate(e), l.interpolate(e + .5); dx, dz = q2.x - q.x, q2.y - q.y; best = None
                    if not free.buffer(1).contains(q): continue
                    for x, z, w, f, d, fl, sd in (k[1:] for k in hs):
                        fx, fz = math.sin(math.radians(f)), math.cos(math.radians(f)); D = math.hypot(x - q.x, z - q.y)
                        if D < 9 and abs(fx * dx + fz * dz) < 0.2 and (best is None or D < best[0]): best = (D, x, z, f, w, fx, fz)
                    if best:
                        D, x, z, f, w, fx, fz = best; o = max(-w / 2 + .6, min(w / 2 - .6, (q.x - x) * fz - (q.y - z) * fx)); sx, sz = x + fz * o + fx * .06, z - fx * o + fz * .06
                        if not any(s[0] == n and math.hypot(s[1] - sx, s[2] - sz) < 12 for s in signs): signs.append([n, R1(sx), R1(sz), f])
    near = free.buffer(60); street = free.buffer(0.45)
    blds = []
    for i, (p, g) in enumerate(B):
        g = g.difference(void).difference(cut).difference(street)
        for q in polys(g):
            q = max(polys(q.simplify(0.35)), key=lambda t: t.area, default=None)
            if q is None or q.area < 6 or not q.intersects(near): continue
            b = {'f': floors(p), 'p': ring(q.exterior.coords)}
            if p.get('name'): b['n'] = p['name']
            if p.get('num_floors') or p.get('height'): b['k'] = 1  # known, not guessed
            blds.append(b)
    blocks = [[ring(q.exterior.coords, 1)] + [ring(h.coords, 1) for h in q.interiors if Polygon(h).area > 60] for q in polys(solid.intersection(win).simplify(0.5)) if q.area > 20]
    pts = []
    for p, g in RAW['infrastructure']:
        if p.get('class') in ('fountain', 'bench', 'street_lamp', 'gate', 'statue', 'drinking_water', 'artwork', 'bollard'):
            q = T(g).centroid
            if free.buffer(3).contains(q): pts.append([p['class'], R1(q.x), R1(q.y)] + ([p['name']] if p.get('name') else []))
    out = {'id': did, 'name': c['name'], 'credit': CREDIT, 'anchor': c['anchor'], 'rot': rot, 'at': at, 'r': r,
           'floor': [ring(free.exterior.coords)] + [ring(h.coords) for h in free.interiors] if not free.is_empty else [],
           'cells': greedy(cells), 'fronts': fronts, 'signs': signs, 'streets': streets, 'blocks': blocks, 'buildings': blds,
           'open': [{'n': p.get('name'), 'c': p['class'], 'p': ring(x.simplify(0.4).exterior.coords, 1)} for p, q in opens for x in polys(q.intersection(win)) if x.area > 12],
           'water': [ring(x.simplify(0.5).exterior.coords, 1) for p, q in water for x in polys(q.intersection(win)) if x.area > 4], 'points': pts}
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':')); open(os.path.join(OUT, did + '.json'), 'w', encoding='utf8').write(s)
    fr = sum(f[3] for f in fronts); print(f"{did:11s} rot {rot:6.1f}  free {free.area:6.0f} m2  fronts {len(fronts):4d} ({fr:.0f} m)  buildings {len(blds)} ({sum('k' in b for b in blds)} with known floors)  streets {len({s['n'] for s in streets if s['n']})}  signs {len(signs)}  cells {len(out['cells'])}  {len(s) // 1024} KB")
    return out

def snap(anchor, street):
    """The spot of a street nearest to a (lat, lon), at most 150 m away."""
    if not street: return anchor
    m = matrix(anchor); g = unary_union([affine_transform(g, m) for p, g in RAW['segment'] if p.get('name') == street])
    if g.is_empty or g.distance(Point(0, 0)) > 150: return anchor
    q = g.interpolate(g.project(Point(0, 0))) if g.geom_type == 'LineString' else min((l.interpolate(l.project(Point(0, 0))) for l in lines(g)), key=lambda q: q.distance(Point(0, 0)))
    return (round(anchor[0] - q.y / 110950, 6), round(anchor[1] + q.x / (111320 * math.cos(math.radians(anchor[0]))), 6))

def city():
    """The plan: whole metres from Plaza Nueva."""
    anchor = (37.3886, -5.9953); M = matrix(anchor); T = lambda g: affine_transform(g, M); win = box(-1150, -1780, 1250, 1350)
    b = unary_union([T(g).buffer(1.6, join_style=2) for p, g in RAW['building'] if T(g).intersects(win)]).buffer(-1.6, join_style=2)
    ir = lambda cs: [int(round(v)) for x, y in list(cs)[:-1] for v in (x, y)]
    blocks = [ir(q.exterior.coords) for q in polys(b.simplify(2.2)) if q.area > 90]
    by = defaultdict(list)
    for p, g in RAW['segment']:
        if p.get('subtype') == 'road' and p.get('name') and p.get('class') in WALK | {'trunk'}:
            by[p['name']] += [(l, p['class']) for l in lines(T(g).intersection(win))]
    rank = {'primary': 1, 'secondary': 1, 'trunk': 1, 'tertiary': 2, 'residential': 3, 'living_street': 3, 'unclassified': 3, 'pedestrian': 3, 'service': 5}; streets = []
    for n, ls in sorted(by.items()):
        if not ls: continue
        mg = linemerge([l for l, _ in ls]) if len(ls) > 1 else ls[0][0]; tot = sum(l.length for l, _ in ls)
        if tot < 22: continue
        streets.append([n, min(rank.get(k, 5) for _, k in ls), [[int(round(v)) for xy in l.simplify(1.5).coords for v in xy] for l in lines(mg) if l.length > 8]])
    green, squares = [], []
    for p, g in RAW['land_use']:
        q = T(g).intersection(win)
        for x in polys(q):
            if p.get('class') in ('garden', 'park') and x.area > 700: green.append([p.get('name'), ir(x.simplify(2).exterior.coords)])
            elif p.get('class') in ('plaza', 'pedestrian') and p.get('name') and x.area > 250: squares.append([p['name'], ir(x.simplify(1.5).exterior.coords)])
    water = [ir(x.simplify(2.5).exterior.coords) for p, g in RAW['water'] if p.get('class') in ('river', 'canal', 'water') for x in polys(T(g).intersection(win)) if x.area > 1500]
    at = lambda lat, lon: [round(v) for v in T(Point(lon, lat)).coords[0]]
    marks = [[n, *at(*q)] for n, q in MARKS.items()]; places = [[k, n, *at(*(snap(q, DISTRICTS[k].get('main')) if k in ('jueves', 'banos', 'triana', 'castillo', 'sierpes', 'santaines') else q))] for k, (n, q) in STORY.items()]
    br = [[p.get('name'), [int(round(v)) for xy in l.coords for v in xy[:2]]] for p, g in RAW['segment'] if 'Puente' in (p.get('name') or '') for l in lines(T(g).intersection(win))]
    out = {'credit': CREDIT, 'anchor': anchor, 'box': [int(v) for v in win.bounds], 'blocks': blocks, 'streets': streets, 'green': green, 'squares': squares, 'water': water, 'bridges': br, 'marks': marks, 'places': places}
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':')); open(os.path.join(OUT, 'sevilla.json'), 'w', encoding='utf8').write(s)
    print(f"sevilla: {len(blocks)} blocks, {len(streets)} named streets, {len(green)} gardens, {len(squares)} squares, {len(water)} waters, {len(marks)} marks, {len(places)} places, {len(s) // 1024} KB")

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if not ONLY or 'sevilla' in ONLY: city()
    for k, c in DISTRICTS.items():
        if ONLY and k not in ONLY: continue
        if c.get('snap', True) and 'rot' not in c and k not in ('giralda', 'arenal'): c['anchor'] = snap(c['anchor'], c.get('main'))
        district(k, c)
