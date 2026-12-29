// The Alameda de Hércules of Sevilla de Abajo, on its real plan (assets/map/alameda.json). Up above it has been a promenade since 1574; down here
// it is still what it was before the Count of Barajas drained it: the lagoon of La Feria, black water between two rows of white poplars. Metres:
//   the axis       z 0 is the south end, -z runs north 400 m to the other end; the lagoon lies between x -30 and 25, z 4 .. -386
//   (-8, -5)       the two Roman columns, on a stone mole in the water: Hercules on the west one, Julius Caesar on the east one
//   x -8, z -10 .. -150   the avenue: a walk of planks down the axis between two rows of drowned poplars, straight at the columns
//   (-8, -158)     the sereno's island, with his hut
//   (8.5, -80.5)   an island where the first kiosk of today stands; (9.5, -291) another, where the northern one does
//   (-16, -396)    the two columns of the lions, on dry land at the north end
//   the way in     (46, -103) Calle Niño Perdido, from the side of La Feria: it comes out at the water, with the columns 100 m away across it, and there
//                  the sereno has his jetty and his boat (18, -94). On foot nobody gets over from this side: the planks are broken.
//   (2.6, -9)      the ford: a shallow beside the mole, where the drum of a third column rolls north to south (H.drum) and becomes the step to
//   (5.2, -4.8)    the stump of that column, too high to climb without it, with Caesar's strongbox on top
//   (-21.8, 4)     El Husillo: the brick mouth of the buried arm of the river, a channel that goes in under the square, southwards. The way out
// Causeways of planks cross where the streets of the two sides face each other; three of them rise in a hump that a boat passes under.
// Not in the data: where the columns stand is measured from pictures of the place, not surveyed; the houses at the south end (z 37) follow the real
// line but the file stops short of them. A husillo is a sluice of the old drains, and the Alameda had them; where this one stands is ours.
// w.handles: map, statues { hercules, cesar, leon1, leon2 }, boats, patrolBoats, floats, tick(dt, camera), boat(x, z, deg, o), lantern(boat, cold),
// ferry (the sereno's boat), chasers (the grinders' boat), put(boat, x, z, heading), routes { ida, huida } (curves: the crossing, and the flight to the Husillo),
// drum { x, z, v, push, set(z), step(dt) }, reeds [{ x, z, r }] where a boat is hidden, trunks: the drowned poplars [x, z].
// The chapter calls tick for ever.
import * as THREE from 'three';
import { vault, stall, clutter, houseRow, wallRun, linde } from './lib.js';
import { loadMap, buildReal, closeStreet } from './real.js';
import { loadStatue } from '../estatuas.js';
import { rng } from '../core.js';
import { escribe, lienzo, marco } from '../rotulo.js';
import { brasero } from '../forja.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, { sin, cos, hypot, atan2, max, min, abs, PI, floor, ceil } = Math;
const YW = -0.55, BED = -1.7, DECK = 0.1, COLD = 0xfff1d0, WARM = 0xffb45e, AX = -8;
const at = (T, z) => { for (let i = 1; i < T.length; i++) if (z >= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return b[1] + (a[1] - b[1]) * (z - b[0]) / (a[0] - b[0]); } return T[T.length - 1][1]; };
const wob = (z, s) => 0.7 * sin(z * 0.23 + s) + 0.5 * sin(z * 0.61 + s * 2.3) + 0.3 * sin(z * 1.37 + s * 4.1);
// the shores: [z, x] from south to north
const WEST = [[4, -26], [-20, -28.5], [-57, -26], [-100, -29.5], [-160, -31], [-230, -33.5], [-300, -34.5], [-360, -33], [-386, -31]];
const EAST = [[4, 9], [-22, 10.5], [-34, 16.5], [-55, 21.5], [-100, 22.5], [-160, 27], [-205, 27.5], [-250, 29], [-300, 27.5], [-337, 26.5], [-360, 11.5], [-386, -5]];
const CX = -21.8, CW = 1.8, CZ = 17;      // the channel under the square: its middle, half its width, how far south it goes
const Z0 = 4, Z1 = -386, xw = z => at(WEST, z) + wob(z, 1), xe = z => at(EAST, z) + wob(z, 5);

// ---------- geometry
const geo = (pos, uv, nor = null) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
const quad = (P, U, a, b, c, d, ua, ub, uc, ud) => { for (const [p, u] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]]) { P.push(...p); U.push(...u); } };
/** Is (x, z) inside a ring of [x, z]? */
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

/** The outline of the lagoon, 4 m a side. */
function lagoon() {
  const r = [], n = 96; for (let i = 0; i <= n; i++) { const z = Z0 + (Z1 - Z0) * i / n; r.push([xw(z), z]); }
  for (let i = 1; i < 6; i++) { const t = i / 6; r.push([xw(Z1) + (xe(Z1) - xw(Z1)) * t, Z1 - 0.8 * sin(t * PI) + wob(t * 30, 2) * 0.3]); }
  for (let i = n; i >= 0; i--) { const z = Z0 + (Z1 - Z0) * i / n; r.push([xe(z), z]); }
  const S = []; for (let i = 1; i < 9; i++) { const t = i / 9; S.push([xe(Z0) + (xw(Z0) - xe(Z0)) * t, Z0 + wob(t * 34, 3) * 0.35]); }
  r.push(...S.filter(p => p[0] > CX + CW + 0.3), [CX + CW, Z0], [CX + CW, CZ], [CX - CW, CZ], [CX - CW, Z0], ...S.filter(p => p[0] < CX - CW - 0.3)); return r;      // the channel goes in here
}
/** A round island: outline. */
const isle = (x, z, rx, rz, seed, n = 18) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, k = 1 + 0.07 * sin(a * 3 + seed) + 0.05 * sin(a * 5 + seed * 2); return [x + cos(a) * rx * k, z - sin(a) * rz * k]; });

/** The real plan with the lagoon cut out of its paving, and without today's kiosks: they would stand in the water. */
function plan(map, L) {
  const kiosk = (x, z) => x > 0 && x < 24 && z < -60 && z > -300 && inside(L, x, z), cells = [];
  for (const [x0, z0, x1, z1] of map.cells) {
    const n = max(1, ceil((z1 - z0) / 2));
    for (let i = 0; i < n; i++) {
      const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, m = (a + b) / 2; if (m > CZ || m < Z1) { cells.push([x0, a, x1, b]); continue; }
      const w = m > Z0 ? CX - CW : xw(m), e = m > Z0 ? CX + CW : xe(m); if (x1 <= w || x0 >= e) cells.push([x0, a, x1, b]); else { if (x0 < w - 0.05) cells.push([x0, a, w, b]); if (x1 > e + 0.05) cells.push([e, a, x1, b]); }
    }
  }
  // strips one above the other that are as wide as each other become one
  cells.sort((p, q) => p[0] - q[0] || p[2] - q[2] || p[1] - q[1]); const out = []; for (const c of cells) { const p = out[out.length - 1]; if (p && abs(p[0] - c[0]) < 0.02 && abs(p[2] - c[2]) < 0.02 && abs(p[3] - c[1]) < 0.02) p[3] = c[3]; else out.push([...c]); }
  return { ...map, floor: [map.floor[0], L], cells: out, fronts: map.fronts.filter(f => !kiosk(f[1], f[2]) && !(f[2] > 29 && f[1] > -39 && f[1] < 36)), buildings: map.buildings.filter(b => !kiosk(b.p[0][0], b.p[0][1])), signs: map.signs.filter(s => !kiosk(s[1], s[2])) };
}

/**
 * The edge of water and land: a kerb of old stone or a lip of mud, the bank going down into the water, and nobody falls in, except where `open(x, z)` lets
 * them pass. `land` tells on which side of the ring the land is: 1 outside it (the lagoon), -1 inside it (an island).
 */
function shore(w, ring, land, open, { stone = false, drop = 1.5 } = {}) {
  const R = area(ring) * land > 0 ? ring : [...ring].reverse(), n = R.length, M = w.M;           // walking the ring, the water is on the left hand
  const N = R.map((p, i) => { const a = R[(i + n - 1) % n], b = R[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1; return [-dz / L, dx / L]; });
  const seen = new Set(); let u = 0; for (let i = 0; i < n; i++) {
    const a = R[i], b = R[(i + 1) % n], na = N[i], nb = N[(i + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]), P = [], U = [], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = (p, q, t, y) => [p[0] + q[0] * t - x, y, p[1] + q[1] * t - z];
    const rows = stone ? [[0, 0.004], [0.02, BED]] : [[-0.5, 0.012], [0, 0.03], [0.35, -0.12], [drop, BED]];
    for (let k = 1; k < rows.length; k++) quad(P, U, l(a, na, ...rows[k - 1]), l(b, nb, ...rows[k - 1]), l(b, nb, ...rows[k]), l(a, na, ...rows[k]), [u, k - 1], [u + L, k - 1], [u + L, k], [u, k]);
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo(P, U), stone ? M.piedraHumeda : M.tierra)); w.add(g, x, z);
    if (stone) w.box('piedra', [L + 0.12, 0.14, 0.42], [x - (na[0] + nb[0]) * 0.09, 0.05, z - (na[1] + nb[1]) * 0.09], atan2(-(b[1] - a[1]), b[0] - a[0]) / RAD, { collide: false });
    // nobody passes here: stakes and rope on the mud, posts and chain on the stone, in pieces of about a metre
    const m = max(1, ceil(L)); let from = -1;
    for (let k = 0; k <= m; k++) { const t = (k + 0.5) / m, free = k === m || open(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (!free && from < 0) from = k; if (free && from >= 0) { const t0 = from / m, t1 = k / m; linde(w, [t0, t1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), { kind: stone ? 'cadena' : 'estaca', y: stone ? 0.1 : 0, seen }); from = -1; } }
    u += L;
  }
}

/** The sides of the cavern: bare rock in big soft folds, darker towards the roof. They take no shadows: the edge of the shadow map drew a straight wedge across them. */
function rock(w, x0, z0, x1, z1, h) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), low = new THREE.Color(0x2a3556), high = new THREE.Color(0x0b1024), c = new THREE.Color();
  for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) {
    const L = hypot(bx - ax, bz - az), n = ceil(L / 3.2), m = 9, dx = (bx - ax) / L, dz = (bz - az) / L, P = [], C = [], I = [];
    for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) {
      const s = i / n * L, y = k / m * h - 1.5, X = ax + dx * s, Z = az + dz * s, f = sin(X * 0.21 + Z * 0.17 + y * 0.12) * 0.9 + sin(X * 0.53 - Z * 0.47 + y * 0.31 + 2) * 0.5 + sin(X * 1.3 + Z * 1.1 - y * 0.9) * 0.22, d = i === 0 || i === n ? 0 : 0.9 + f + (k / m) ** 3 * 5;      // it leans in under the roof
      P.push(X - dz * d, y, Z + dx * d); c.copy(low).lerp(high, min(1, (k / m) * 1.15)).multiplyScalar(1 + f * 0.16); C.push(c.r, c.g, c.b);
      if (i < n && k < m) { const a = i * (m + 1) + k, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; w.root.add(o); w.blocker([L + 2, h, 1.5], [(ax + bx) / 2, h / 2 - 1, (az + bz) / 2], atan2(-(bz - az), bx - ax) / RAD, { nav: false });
  }
}

/** The old verse of the Puerta de Jerez, half on each pedestal: capitals cut in the marble, dark inside, with the lower edge catching the light. */
const VERSE = { hercules: ['HÉRCVLES', 'ME EDIFICÓ'], cesar: ['IVLIO CÉSAR', 'ME CERCÓ', 'DE MVROS Y', 'TORRES ALTAS'] };
function carved(who) {
  const T = VERSE[who], R = rng(who.length), size = T.length > 2 ? 54 : 66, lead = size * 1.5, c = lienzo(512, 432, (x, W, H) => {
  T.forEach((t, i) => escribe(x, t, W / 2, H / 2 + size / 2 + (i - (T.length - 1) / 2) * lead, size, { col: '#3a2c20', max: W - 72, esp: 5, tallado: { luz: 'rgba(255,248,230,.8)', hondo: 'rgba(18,12,8,.6)' } })); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${R() * 0.5})`; x.beginPath(); x.arc(R() * W, R() * H, R() * 5, 0, 7); x.fill(); }      // worn in places
  x.globalCompositeOperation = 'source-over'; marco(x, 16, 16, W - 32, H - 32, 3, 'rgba(60,46,32,.55)', { semilla: who }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

/** A flat top for an island, and boxes to stand on: strips across it, one every 0.8 m. */
function top(w, ring, mat, y = 0.004) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), sh = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(...p)), []), P = [], U = [];
  for (const t of sh) { let q = t.map(i => ring[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0) q.reverse(); for (const p of q) { P.push(p[0] - c[0], y, p[1] - c[1]); U.push(p[0], p[1]); } }
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo(P, U), w.M[mat])); w.add(g, c[0], c[1]);
  const zs = ring.map(p => p[1]), a = min(...zs), b = max(...zs), n = ceil((b - a) / 0.8);
  for (let i = 0; i < n; i++) { const z = a + (b - a) * (i + 0.5) / n, X = []; ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; if ((p[1] > z) !== (q[1] > z)) X.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); }); X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) w.blocker([X[k + 1] - X[k], 0.5, (b - a) / n], [(X[k] + X[k + 1]) / 2, y - 0.25, z]); }
}

/**
 * Walks of planks on posts. Each: { p: [[x, z], ...], w, rope (default true), gap: [[from, to]] broken stretches, in metres from the start, skip: [[from, to]] the same but left clean, for a hump }.
 * All are laid at once, so that the ropes open where two of them meet. dry(x, z): there is land there.
 */
function decks(w, list, dry) {
  const segs = []; for (const d of list) { let s = 0; for (let i = 1; i < d.p.length; i++) { const [a, b] = [d.p[i - 1], d.p[i]], L = hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, L, s, W: d.w ?? 1.9, d, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L }); s += L; } }
  const on = (x, z, not, grow = 0) => segs.some(q => { if (q.d === not) return false; const t = (x - q.a[0]) * q.dx + (z - q.a[1]) * q.dz, o = abs((x - q.a[0]) * q.dz - (z - q.a[1]) * q.dx); return t > -grow && t < q.L + grow && o < q.W / 2 + grow; });
  const R = rng(97);
  for (const q of segs) {
    const { a, L, W, dx, dz, d } = q, rot = atan2(dx, dz) / RAD, P = (t, o) => [a[0] + dx * t - dz * o, a[1] + dz * t + dx * o], left = t => (d.skip ?? []).some(g => q.s + t > g[0] && q.s + t < g[1]), broken = t => left(t) || (d.gap ?? []).some(g => q.s + t > g[0] && q.s + t < g[1]);
    // what holds you
    const hold = (f, t) => { if (t - f > 0.5) { const [x, z] = P((f + t) / 2, 0); w.blocker([W, 0.3, t - f], [x, DECK - 0.15, z], rot); } };
    let t0 = -0.3; for (let t = 0; t < L + 0.3; t += 0.2) { const b = broken(t); if (b && t0 != null) { hold(t0, t); t0 = null; } else if (!b && t0 == null) t0 = t; } if (t0 != null) hold(t0, L + 0.3);
    for (let t = 0.15; t < L + 0.1; t += 0.31) { if (left(t) || (broken(t) && R() < 0.86)) continue; const [x, z] = P(t, R.range(-0.05, 0.05)), k = broken(t); w.box(R() < 0.3 ? 'maderaClara' : 'madera', [W + R.range(-0.02, 0.16), 0.055, 0.27], [x, DECK - 0.028 + R.range(-0.006, 0.006) - (k ? 0.12 : 0), z], rot + R.range(-1.4, 1.4) * (k ? 9 : 1), { collide: false, shadow: false }); }
    for (const o of [-1, 1]) { const [x, z] = P(L / 2, o * (W / 2 - 0.22)); if (!d.gap && !d.skip) w.box('madera', [0.12, 0.14, L], [x, DECK - 0.13, z], rot, { collide: false, shadow: false }); }
    // posts and ropes, and what is solid: exactly as long as the ropes
    if (d.rope === false) continue; const n = max(1, Math.round(L / 2.6));
    for (const o of [-1, 1]) {
      const ok = t => { const [x, z] = P(t, o * (W / 2 + 0.1)); return !on(x, z, d, 0.3) && !dry(x, z) && !broken(t); };
      const S = []; let f = null; for (let t = 0; t <= L + 0.01; t += 0.4) { const g = t < L - 0.1 && ok(t + 0.2); if (g && f == null) f = t; if (!g && f != null) { S.push([f, Math.min(t, L)]); f = null; } }
      const post = t => { const [x, z] = P(t, o * (W / 2 + 0.05)); w.box('madera', [0.13, 0.95 - BED + R.range(-0.05, 0.08), 0.13], [x, (0.95 + BED) / 2, z], rot + R.range(-8, 8), { collide: false }); }, near = t => S.some(([a, b]) => t > a - 0.5 && t < b + 0.5);
      for (const t of [0, L]) { const [x, z] = P(t, o * (W / 2 + 0.05)); if (!near(t) && !left(t) && !on(x, z, d, 0.12) && !(t && q.s + L < d.p.length)) post(t); }
      for (const [a, b] of S) { const m = max(1, Math.round((b - a) / 2.6)), l = (b - a) / m; for (let i = 0; i <= m; i++) { post(a + l * i); if (i < m) for (const [u, sag] of [[0.25, 0.05], [0.75, 0.05]]) { const [rx, rz] = P(a + l * (i + u), o * (W / 2 + 0.05)); w.box('cuerda', [0.035, 0.035, l / 2 + 0.02], [rx, 0.86 - sag, rz], rot, { collide: false, tilt: [(u < 0.5 ? 1 : -1) * Math.atan2(0.1, l / 2), 0], shadow: false }); } }
        const [x, z] = P((a + b) / 2, o * (W / 2 + 0.08)); w.blocker([0.16, 1.3, b - a + 0.1], [x, 0.7, z], rot, { nav: false }); }
    }
    for (const g of d.gap ?? []) for (const e of g) { const t = e - q.s; if (t > 0 && t < L) { const [x, z] = P(t + (e === g[0] ? 0.12 : -0.12), 0); w.blocker([W, 1.3, 0.16], [x, 0.7, z], rot, { nav: false }); w.box('madera', [W, 0.12, 0.08], [x, 0.75, z], rot, { collide: false }); } }
  }
  return on;
}

/** A hump in a walk, for a boat to pass under: its middle, the way it runs (degrees), half its length, how much it rises, its width. */
function hump(w, x, z, rot, half, rise, W) {
  const r = rot * RAD, dx = sin(r), dz = cos(r), Y = t => DECK + rise * cos(PI / 2 * min(1, abs(t) / half)) ** 2, n = 2 * ceil(half / 0.75), at = (t, o) => [x + dx * t + dz * o, z + dz * t - dx * o];
  for (let i = 0; i < n; i++) {
    const a = -half + 2 * half * i / n, b = a + 2 * half / n, y0 = Y(a), y1 = Y(b), L = hypot(b - a, y1 - y0), k = atan2(y1 - y0, b - a), m = (a + b) / 2, y = (y0 + y1) / 2, [mx, mz] = at(m, 0);
    w.addBox([W, 0.14, L + 0.05], [mx, y - 0.07 * cos(k), mz], r, [-k, 0, 0]);      // what holds you
    for (const o of [-1, 1]) {
      const [ex, ez] = at(m, o * (W / 2 - 0.12)), [rx, rz] = at(m, o * (W / 2 + 0.05)), [bx, bz] = at(m, o * (W / 2 + 0.08)); w.box('madera', [0.12, 0.2, L + 0.03], [ex, y - 0.15, ez], rot, { collide: false, tilt: [-k, 0] });
      w.box('cuerda', [0.035, 0.035, L], [rx, y + 0.8 - 0.05 * (i % 2), rz], rot, { collide: false, shadow: false, tilt: [-k, 0] }); w.blocker([0.16, 1.4, L + 0.1], [bx, y + 0.65, bz], rot, { nav: false });
    }
  }
  for (let t = -half + 0.14, i = 0; t < half; t += 0.3, i++) { const k = atan2(Y(t + 0.1) - Y(t - 0.1), 0.2), [px, pz] = at(t, 0); w.box(i % 4 ? 'madera' : 'maderaClara', [W + 0.1, 0.05, 0.26], [px, Y(t) - 0.02, pz], rot, { collide: false, shadow: false, tilt: [-k, 0] }); }
  for (const t of [-half, -half * 0.62, half * 0.62, half]) for (const o of [-1, 1]) { const [px, pz] = at(t, o * (W / 2 + 0.05)), y = Y(t) + 0.95; w.box('madera', [0.15, y - BED, 0.15], [px, (y + BED) / 2, pz], rot, { collide: false }); }
  for (const t of [-half * 0.62, half * 0.62]) { const [px, pz] = at(t, 0); w.box('madera', [W, 0.14, 0.14], [px, Y(t) - 0.32, pz], rot, { collide: false }); }
}

// ---------- the poplars
let leaves = null;
/** A white poplar: a whitewashed foot, a pale trunk that forks high, a tall crown of the same leaf cards the orange trees use. bare: drowned, no leaves. */
function alamo(w, { h = 11, seed = 1, bare = false, lod = false } = {}) {
  const R = rng(seed * 31 + 5), g = new THREE.Group(), M = w.M, P = [], U = [], N = [];
  const limb = (pts, rad, seg) => { let ring = null, v = 0; pts.forEach((p, i) => { const q = pts[min(i + 1, pts.length - 1)], o = pts[max(i - 1, 0)], d = q.clone().sub(o).normalize(), s = V(1, 0, 0).cross(d).normalize(), t = d.clone().cross(s), r = Array.from({ length: seg + 1 }, (_, k) => { const a = k / seg * PI * 2, n = s.clone().multiplyScalar(cos(a)).addScaledVector(t, sin(a)); return [n.clone().multiplyScalar(rad[i]).add(p), n, k / seg * 1.2]; });
    if (ring) { const L = v + p.distanceTo(o); for (let k = 0; k < seg; k++) for (const [a, vv] of [[ring[k], v], [r[k], L], [r[k + 1], L], [ring[k], v], [r[k + 1], L], [ring[k + 1], v]]) { P.push(...a[0].toArray()); N.push(...a[1].toArray()); U.push(a[2], vv); } v = L; } ring = r; }); };
  const lx = R.range(-0.5, 0.5), lz = R.range(-0.5, 0.5), rb = 0.16 + h * 0.011, y1 = h * 0.42;
  limb([V(0, bare ? BED : -0.05, 0), V(lx * 0.1, 0.5, lz * 0.1), V(lx * 0.5, y1 * 0.55, lz * 0.4), V(lx, y1, lz), V(lx * 1.3, h * 0.72, lz * 1.2), V(lx * 1.2, h * (bare ? 0.98 : 0.86), lz * 1.4)], [rb * 1.5, rb * 1.08, rb * 0.92, rb * 0.76, rb * 0.42, 0.03], lod ? 6 : 8);
  const nb = bare ? 7 : lod ? 2 : 4; for (let i = 0; i < nb; i++) { const a = i * 2.4 + R.range(-0.4, 0.4), y = y1 * (0.9 + i * (bare ? 0.17 : 0.24)), L = (bare ? 1.7 : 1.5) * R.range(0.7, 1.2) * (1 - i * 0.07), r = rb * (0.46 - i * 0.04); limb([V(lx, y, lz), V(lx + cos(a) * L * 0.5, y + L * 0.55, lz + sin(a) * L * 0.5), V(lx + cos(a) * L * 0.85, y + L * 1.5, lz + sin(a) * L * 0.85)], [r, r * 0.7, 0.025], 5); }
  g.add(new THREE.Mesh(geo(P, U, N), M.tronco));
  { const c = new THREE.CylinderGeometry(rb * 1.02, rb * 1.42, 1.5, lod ? 7 : 10, 1, true); c.translate(lx * 0.07, 0.72, lz * 0.07); if (!bare) g.add(new THREE.Mesh(c, M.cal)); }
  if (!bare) {      // the crown: cards taken from an orange tree, each moved to where a poplar has it
    if (!leaves) { let m = null; w.P.naranjo({ seed: 3, fruit: 0, alcorque: false }).traverse(o => { if (o.isMesh && o.material.name === 'hojas') m = o; }); leaves = { mat: m.material }; }
    const p = [], u = [], n = [], cards = lod ? 46 : 92, c = V(), s = V(), up = V();
    for (let i = 0; i < cards; i++) {
      const cell = [1, 2, 9, 1, 0, 2, 9][(i * 5 + seed) % 7], t = (i + 0.5) / cards, y = h * (0.4 + 0.6 * t), rr = h * 0.135 * sin(min(1, (1 - t) * 1.25 + 0.12) * PI * 0.62) * (0.7 + 0.45 * R()), a = i * 2.39996 + R.range(-0.3, 0.3), S = (lod ? 1.75 : 1.28) * R.range(0.8, 1.2) * (h / 11);
      c.set(lx * 1.2 + cos(a) * rr, y, lz * 1.3 + sin(a) * rr); s.set(-sin(a), R.range(-0.3, 0.3), cos(a)).normalize(); up.set(cos(a) * R.range(-0.5, 0.2), 1, sin(a) * R.range(-0.5, 0.2)).normalize();
      const K = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], u0 = (cell % 4 + 0.012) / 4, u1 = u0 + 0.244, v1 = 1 - (floor(cell / 4) + 0.012) / 4, v0 = v1 - 0.244;      // leaves only, no fruit: cells of the leaf picture of js/props.js
      for (const [kx, ky] of K) { p.push(c.x + (s.x * kx + up.x * ky) * S * 0.5, c.y + (s.y * kx + up.y * ky) * S * 0.62, c.z + (s.z * kx + up.z * ky) * S * 0.5); u.push(kx < 0 ? u0 : u1, ky < 0 ? v0 : v1); n.push(cos(a) * 0.8, 0.45, sin(a) * 0.8); }
    }
    g.add(new THREE.Mesh(geo(p, u, n), leaves.mat));
  }
  g.userData.colliders = [{ size: [rb * 2.2, 3, rb * 2.2], pos: [0, 1.5, 0] }]; return g;
}

/** Rushes at the water's edge: thin blades, some with the brown club of the bulrush. */
function juncos(w, seed, n = 15) {
  const R = rng(seed * 7 + 3), P = [], U = [], N = [], g = new THREE.Group(), B = [];
  for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() ** 0.7 * 0.6, x = cos(a) * r, z = sin(a) * r, h = R.range(0.9, 1.9), l = R.range(0.05, 0.4), b = R() * 6.28, t = 0.018, c = cos(b), s = sin(b); P.push(x - s * t, -0.9, z + c * t, x + s * t, -0.9, z - c * t, x + c * l, h - 0.5, z + s * l); U.push(0.3, 0.3, 0.32, 0.3, 0.31, 0.6); for (let k = 0; k < 3; k++) N.push(c * 0.4, 0.8, s * 0.4); if (i % 6 === 0) { const q = new THREE.CylinderGeometry(0.026, 0.026, 0.17, 5); q.translate(x + c * l * 0.92, h - 0.62, z + s * l * 0.92); B.push(q); } }
  g.add(new THREE.Mesh(geo(P, U, N), w.M.hoja)); for (const q of B) g.add(new THREE.Mesh(q, w.M.madera)); return g;
}

let shared = null;
/** A beam of light falling through dust: brightest in the middle, gone at the edges and at the foot. */
function beamTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), d = x.createImageData(64, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = 1 - j / 127, u = (i + 0.5) / 32 - 1, w = 0.52 + 0.42 * (1 - v), e = max(0, 1 - (u / w) ** 2), k = e * e * (0.35 + 0.65 * v) * min(1, (1 - v) * 9) * min(1, v * 7) * (0.93 + 0.07 * sin(u * 23 + v * 3)); d.data.set([255 * k, 255 * k, 255 * k, 255], (j * 64 + i) * 4); }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Light of a lantern on dark water: strong under it, and farther out only on the backs of the ripples. */
function glints() {
  if (typeof document === 'undefined') return null; if (glints.t) return glints.t; const n = 384, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, r = hypot(u, v), f = max(0, 1 - r) ** 1.7, a = atan2(v, u), q = r * 46 + 1.5 * sin(a * 5 + r * 7) + 1.1 * sin(a * 11 - r * 13) + 0.8 * sin(u * 31 + v * 17), s = max(0, sin(q)) ** 2 * (0.6 + 0.4 * sin(a * 17 + r * 29)), k = f * (0.34 * max(0, 1 - r * 1.5) + 0.12 + 0.95 * s * min(1, r * 5)); d.data.set([255 * min(1, k), 255 * min(1, k), 255 * min(1, k), 255], (j * n + i) * 4); }
  x.putImageData(d, 0, 0); const t = glints.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function mats(gfx) {
  if (shared) return shared; const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true };
  const map = typeof document === 'undefined' ? null : beamTex(), beam = color => new THREE.MeshBasicMaterial({ map, color, side: THREE.DoubleSide, ...add, fog: false });
  return shared = { beam: beam(0x4a63a0), beam2: beam(0x2e4170), float: new THREE.PointsMaterial({ map: gfx.glowTex, color: 0xffa24a, size: 0.95, ...add }), wick: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.8) }), paper: ['#ffb45e', '#ff8a4a', '#ffd9a0', '#ff6a50'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5, roughness: 0.9 })), glowC: new THREE.SpriteMaterial({ map: gfx.glowTex, color: 0x9c8658, ...add, fog: false }), glowW: new THREE.SpriteMaterial({ map: gfx.glowTex, color: 0xffb45e, ...add, fog: false }), disc: new THREE.PlaneGeometry(17, 17).rotateX(-PI / 2), poolC: new THREE.MeshBasicMaterial({ map: glints(), color: 0x8a7a50, ...add }), poolW: new THREE.MeshBasicMaterial({ map: glints(), color: 0x8a5220, ...add }), glassW: new THREE.MeshStandardMaterial({ color: WARM, emissive: WARM, emissiveIntensity: 3, roughness: 0.3 }), glassC: new THREE.MeshStandardMaterial({ color: COLD, emissive: COLD, emissiveIntensity: 3, roughness: 0.3 }) };
}

export default {
  id: 'alameda', name: 'La Alameda de Hércules', music: 'alameda', room: 0.35,
  async build(w) {
    const L = lagoon(), raw = await loadMap('alameda'), map = plan(raw, L), { K, U, P, M } = w, U2 = w.eng.U2, S = mats(w.eng.gfx), H = w.handles = { map, statues: {}, boats: [], patrolBoats: [], points: {} };
    const put = (mat, size, pos, rot = 0, o = {}) => w.box(mat, size, pos, rot, { collide: false, ...o }), R = rng(41);
    w.mood('below', { fogDensity: 0.0088, fog: 0x101a40, hemi: 0.72, keyI: 0.75 }); w.surface = 'step_sand';
    vault(w, -58, -424, 56, 46, { y: 26, seed: 83, grates: 13, walls: false }); rock(w, -58, -424, 56, 46, 30); const rays = w.shafts.splice(0).map(q => [q.pos.x, q.pos.z]);      // drawn below, with the others

    // ---------- the lagoon ----------
    const water = w.water(-37, Z1 - 2, 32, CZ, YW, { reflect: true, ripple: 0.07, flow: 0.05, color: 0x0a1626 });
    w.box('piedraHumeda', [72, 0.3, CZ - Z1 + 6], [-2.5, BED - 0.12, (CZ + Z1) / 2], 0, { nav: false, shadow: false });
    H.water = water;

    // ---------- the real plan ----------
    buildReal(w, map, { lit: 0.42, detail: 330, full: 1150, hero: [[33, -103, 9], [20, -20, 9], [-41, -8, 9]], paving: 'tierra', kerb: 'losa', gutter: 'losa', styles: ['feria', 'santacruz', 'triana', 'feria'], trees: true, ends: true });
    // the south side: the file stops at z 30, the houses stand at 37 .. 40
    w.ground('tierra', -52, 29.8, 40, 41.5); houseRow(w, 13.5, 40.2, -28.5, 36.6, 175, { depth: 3.4, seed: 21, lit: 0.5, floors: 3, each: 7 });
    closeStreet(w, -34, 36.2, 11, 180, 31, 0.3); closeStreet(w, 21.5, 40.4, 15.6, 180, 33, 0.3); wallRun(w, -52, 36, -39.6, 36, { h: 6, zocalo: 'albero' }); wallRun(w, 29.3, 40, 36, 29.5, { h: 6, zocalo: 'albero' }); wallRun(w, 36, 30.2, 34, 29.5, { h: 6 }); wallRun(w, -52, 29, -52, 36.2, { h: 6, zocalo: 'albero' });

    // ---------- islands ----------
    const mole = [[-17.5, -9.6], [1.5, -9.6], [1.5, -0.4], [-17.5, -0.4]], I1 = isle(8.5, -80.5, 7.4, 8.6, 1), I2 = isle(AX, -158, 8.2, 8.6, 2), I3 = isle(9.5, -291, 7, 8.4, 4), isles = [mole, I1, I2, I3];
    const dry = (x, z) => !inside(L, x, z) || isles.some(r => inside(r, x, z));

    // ---------- the walks of planks ----------
    const walks = [
      { p: [[AX, 5.2], [AX, -1.2]], w: 3.6 },                                                       // from the south bank to the mole
      { p: [[AX, -8.8], [AX, -151]], w: 2.4, skip: [[51.5, 61.9]] },                                // the avenue
      { p: [[-27.5, -54], [AX, -53.5], [6, -52], [22.6, -55]], skip: [[4.6, 15], [36.9, 47.3]], gap: [[47.6, 49.9]] },      // Santa Ana, broken at the far bank
      { p: [[24, -103.5], [13, -98], [9.5, -87.5]] }, { p: [[1.8, -82], [AX, -84], [-19, -89], [-30, -94]], gap: [[2.2, 6.6]] },   // Niño Perdido, by the island, broken, to Leonor Dávalos
      { p: [[23.6, -95.4], [17.6, -94]] },                                                          // the sereno's jetty
      { p: [[-32.5, -161.5], [-21, -160], [-15, -158.5]] }, { p: [[-0.8, -156.5], [12, -153], [28.5, -151]] },  // Urraca Osorio, by the sereno's
      { p: [[AX, -165.5], [AX - 0.5, -207.5]] }, { p: [[-34.2, -198.5], [-20, -204], [AX - 0.5, -207.5], [10, -210], [29, -212.8]] },   // Arias Montano to Vulcano
      { p: [[AX - 0.5, -207.5], [-9.5, -248], [2, -272], [6, -284]], gap: [[22, 31]] },                     // the avenue goes on, broken, to the northern island
      { p: [[29.5, -286], [22, -288], [15.6, -290.5]] }, { p: [[3, -293], [-14, -300], [-35.6, -311]] },      // Mata, Juan de Oviedo
    ];
    const onDeck = decks(w, walks, dry), open = (x, z) => onDeck(x, z, null, 0.12);
    shore(w, L, 1, open); for (const r of [I1, I2, I3]) { shore(w, r, -1, open, { drop: 1.1 }); top(w, r, 'tierra', 0.004); }

    hump(w, AX, -65.5, 0, 5.2, 1.5, 2.4); { const q = (a, b, s) => { const d = [b[0] - a[0], b[1] - a[1]], L = hypot(...d); hump(w, a[0] + d[0] / L * s, a[1] + d[1] / L * s, atan2(...d) / RAD, 5.2, 1.5, 1.9); }; q([-27.5, -54], [AX, -53.5], 9.8); q([6, -52], [22.6, -55], 42.1 - 19.51 - 14.08); }

    // ---------- the columns ----------
    try { await document.fonts?.load("700 92px 'Ibarra Real Nova'", 'HÉRCVLES'); } catch (e) { /* the serif of the system */ }
    { const g = { x: (mole[0][0] + mole[1][0]) / 2, z: -5 }, step = (e, y) => w.box('piedra', [19 - e * 2, 0.34, 9.2 - e * 2], [g.x, y - 0.17, g.z]);
      w.box('piedraHumeda', [19, 1.9, 9.2], [g.x, BED + 0.8, g.z], 0, { collide: false }); step(0, 0.1); step(0.9, 0.36); shore(w, mole.map(([x, z]) => [x + (x > g.x ? -0.12 : 0.12), z + (z > g.z ? -0.12 : 0.12)]), -1, (x, z) => open(x, z) || (x > -0.8 && x < 1.8 && z < -9) || (x > 1 && (z < -8.4 || z > -6.4 && z < -3.2)), { stone: true });      // open at the ford: the steps, and the gap before the stump
      for (const [k, s] of [['hercules', -1], ['cesar', 1]]) {
        const x = g.x + s * 4.7, z = g.z, y = 0.36, r = 0.6, h = 9.4;
        w.box('piedra', [3, 0.3, 3], [x, y + 0.15, z]); w.box('piedra', [2.5, 0.3, 2.5], [x, y + 0.45, z]); w.box('piedra', [1.94, 1.9, 1.94], [x, y + 1.55, z]); put('piedra', [2.24, 0.16, 2.24], [x, y + 0.68, z]); put('piedra', [2.2, 0.12, 2.2], [x, y + 2.4, z]); put('piedra', [2.4, 0.14, 2.4], [x, y + 2.52, z]);
        for (const q of [-1, 1]) { put('marmol', [1.36, 1.16, 0.05], [x, y + 1.56, z + q * 0.98]); const cut = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), carved(k)); cut.position.set(x, y + 1.56, z + q * 1.008); cut.rotation.y = q > 0 ? 0 : PI; cut.name = 'inscripcion'; w.root.add(cut); }
        const y0 = y + 2.59; w.add(U.column({ h, r, kind: 'roman', mat: 'marmol' }), x, z, 0, y0); put('piedra', [1.74, 0.3, 1.5], [x, y0 + h + 0.15, z]);
        H.points[k] = V(x, y0 + h + 0.3, z); w.point('col_' + k[0], x, z - 2.6, null, 0); w.point('cam_' + k, x + s * -2.6, z - 9, 2.2);
        // a brazier at the foot of each, towards the water
        for (const q of [-1, 1]) { const bx = x + s * 2.3, bz = z + q * 2.5; w.add(brasero(w.M, 0.88), bx, bz, q * 40, y); w.blocker([0.6, 1.1, 0.6], [bx, y + 0.55, bz]); if (q < 0) w.lamp([bx, y + 1.5, bz], { color: 0xff9a4a, intensity: 1.35, range: 13 }); }
      }
    }

    // ---------- the ford, the drum that rolls and the stump of the third column ----------
    { const FB = -0.8, X0 = -1.2, X1 = 7.4, ZN = -17.6, ZS = -1.6, X = 2.65, r = 0.62, sill = -9.2, up = z => 0.17 * Math.exp(-(((z - sill) / 1.15) ** 2)), B = rng(77);
      w.box('piedraHumeda', [X1 - X0, 0.9, ZS - ZN], [(X0 + X1) / 2, FB - 0.45, (ZN + ZS) / 2]);
      for (let i = 0; i < 7; i++) { const z = sill - 1.5 + i * 0.5; w.box('piedra', [2.5, 0.2, 0.52], [X, FB + up(z) - 0.1, z], B.range(-3, 3), { collide: false }); } w.blocker([2.5, 0.2, 1.5], [X, FB + 0.02, sill]);      // a sill of old paving: once over it, the drum goes down by itself
      for (let i = 0; i < 3; i++) w.box('piedra', [1.7, 0.8, 0.62], [0.35, -0.6 - i * 0.3, -9.9 - i * 0.6]);                                                       // steps down from the mole
      linde(w, [[X1 - 0.1, ZN + 0.2], [X1 - 0.1, ZS]], { y: FB, tall: 3 }); linde(w, [[1.5, ZS + 0.05], [5.95, ZS + 0.05]], { kind: 'cadena', y: 0.1, tall: 2 }); linde(w, [[5.95, ZS + 0.05], [X1 - 0.1, ZS + 0.05]], { y: FB, tall: 3 });      // where the ford ends the river is deep: stakes and rope
      for (const [sx, sz, x, z] of [[X1 - X0, 0.2, (X0 + X1) / 2, ZN], [0.2, -9.6 - ZN, X0, (ZN - 9.6) / 2]]) w.blocker([sx, 4, sz], [x, 1, z], 0, { nav: false });
      for (let i = 0; i < 46; i++) { const e = i % 3, x = e === 0 ? X1 - B.range(0, 0.5) : e === 1 ? B.range(X0, X1) : X0 + B.range(0, 0.4), z = e === 1 ? ZN + B.range(0, 0.5) : B.range(ZN, e ? -11 : ZS); w.box(i % 4 ? 'piedraHumeda' : 'piedra', [B.range(0.3, 0.9), B.range(0.3, 0.62), B.range(0.3, 0.8)], [x, FB + 0.12, z], B.range(0, 90), { collide: false, tilt: [B.range(-0.3, 0.3), B.range(-0.3, 0.3)] }); }
      // the stump: a plinth like the other two, its shaft broken off short
      const PX = 5.2, PZ = -4.8, T = 1.08; put('piedraHumeda', [3.1, 0.5, 3.1], [PX, FB + 0.1, PZ]); w.box('piedra', [2.8, T - FB, 2.8], [PX, (T + FB) / 2, PZ]); put('piedra', [2.98, 0.14, 2.98], [PX, T - 0.09, PZ]); put('piedra', [2.98, 0.12, 2.98], [PX, FB + 0.55, PZ]);
      { const top = (x, z) => 0.6 + 0.42 * x + 0.2 * z + 0.05 * sin(x * 13 + z * 5) + 0.04 * sin(z * 19 - x * 7), g = new THREE.CylinderGeometry(0.56, 0.6, 1.5, 26, 1, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.7) a.setY(i, top(a.getX(i), a.getZ(i)));
        const k = new THREE.RingGeometry(0.001, 0.56, 26, 8).rotateX(-PI / 2), b = k.attributes.position; for (let i = 0; i < b.count; i++) b.setY(i, top(b.getX(i), b.getZ(i))); k.computeVertexNormals(); const m = new THREE.Group(); m.add(new THREE.Mesh(g, M.marmol), new THREE.Mesh(k, M.piedra)); w.add(m, PX + 0.72, PZ + 0.72, 0, T + 0.75); w.blocker([1.05, 1.5, 1.05], [PX + 0.72, T + 0.75, PZ + 0.72]); }
      { const x = PX + 0.1, z = PZ - 0.78, y = T + 0.31; w.box('madera', [1.1, 0.62, 0.66], [x, y, z], 4); put('maderaClara', [1.16, 0.09, 0.72], [x, y + 0.33, z], 4); for (const o of [-0.4, 0, 0.4]) put('hierro', [0.07, 0.72, 0.74], [x + o, y + 0.04, z - o * 0.07], 4); put('bronce', [0.2, 0.22, 0.05], [x + 0.01, y + 0.05, z + 0.36], 4); }
      w.point('arca', PX + 0.05, PZ + 0.1, T, 180); w.point('plinto', 1.0, PZ, null, 90); w.point('vado', 0.35, -13.4, FB, 160); w.point('tambor', X, -16.3, FB, 0); w.point('cam_tambor', -0.7, -12.2, 1.9);
      // the drum. A box that only this moves stands for it in the physics
      const D = new THREE.Group(), c = new THREE.CylinderGeometry(r, r, 1.9, 26, 1, true), e = c.attributes.position, broken = (x, z) => 0.88 + 0.05 * sin(x * 7 + z * 4) + 0.02 * sin(z * 17 - x * 9); for (let i = 0; i < e.count; i++) if (e.getY(i) > 0.9) e.setY(i, broken(e.getX(i), e.getZ(i))); c.rotateZ(PI / 2); D.add(new THREE.Mesh(c, M.marmol));
      for (const top of [1, 0]) { const k = new THREE.RingGeometry(0.001, r, 26, top ? 7 : 1).rotateX(top ? -PI / 2 : PI / 2), a = k.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, top ? broken(a.getX(i), a.getZ(i)) : -0.95); k.rotateZ(PI / 2); k.computeVertexNormals(); D.add(new THREE.Mesh(k, top ? M.piedra : M.marmol)); } for (const o of [-0.86, 0.7]) { const k = new THREE.TorusGeometry(r, 0.045, 5, 26); k.rotateY(PI / 2); k.translate(o, 0, 0); D.add(new THREE.Mesh(k, M.piedra)); } const dowel = new THREE.BoxGeometry(0.06, 0.2, 0.2); dowel.translate(-0.9, 0, 0); D.add(new THREE.Mesh(dowel, M.hierro));
      D.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); w.root.add(D);
      const kin = w.phys?.addKinematic?.([1.9, r * 2 - 0.04, 1.0], V(X, FB + r, -13.9), new THREE.Quaternion()), P2 = V(), Q0 = new THREE.Quaternion(), drum = H.drum = { x: X, r, z: 0, v: 0, push: 0, from: -13.9, to: PZ, there: false, hit: false, group: D,
        /** Put it somewhere at once. */
        set(z) { this.z = z; this.v = 0; this.there = z >= this.to - 0.01; this.pose(0); },
        pose(dt) { D.position.set(X, FB + r + up(this.z), this.z); D.rotation.x = (this.z - this.from) / r; P2.copy(D.position); if (kin) dt ? w.phys.moveKinematic(kin, P2, Q0, dt) : w.phys.setKinematic(kin, P2, Q0); },
        /** push: -1 .. 1, how hard somebody leans on it, towards +z. It is slow to start, climbs the sill, and if you let go before the top it comes back. */
        step(dt) {
          if (this.there || !(dt > 0)) return; const g = (up(this.z + 0.05) - up(this.z - 0.05)) / 0.1, still = abs(this.v) < 0.03 && abs(this.push * 2.3 - g * 9) < 0.35; this.v = still ? 0 : this.v + dt * (this.push * 2.3 - g * 9 - 1.35 * this.v - 0.3 * Math.sign(this.v));
          this.z += this.v * dt; if (this.z < this.from) { this.z = this.from; this.v = max(0, this.v); } if (this.z >= this.to) { this.z = this.to; this.v = 0; this.there = this.hit = true; } this.pose(this.there ? 0 : dt);      // at the end it is put there, not sent: a body that is sent keeps going
        } };
      drum.set(drum.from);
    }

    // ---------- El Husillo: where the buried arm of the river goes in under the square ----------
    { const x0 = CX - CW, x1 = CX + CW, za = Z0 - 0.8, len = CZ - za, zm = (CZ + za) / 2, sp = 0.35, R0 = CW, R1 = R0 + 0.42, N = 12, top = 2.6, G = [], T = [], g = new THREE.Group();
      for (const x of [x0 - 0.45, x1 + 0.45]) { w.box('ladrillo', [0.9, top - BED, len], [x, (top + BED) / 2, zm]); put('piedraHumeda', [0.96, 0.5, len], [x, -0.42, zm]); }
      const out = a => { const k = min(2.7 / max(1e-3, abs(cos(a))), (top - sp) / max(1e-3, sin(a))); return [CX + cos(a) * k, sp + sin(a) * k]; };      // from the arch to the edge of the front
      for (let i = 0; i < N; i++) { const a = PI * i / N, b = PI * (i + 1) / N, p = (t, q, z) => [CX + cos(t) * q, sp + sin(t) * q, z], oa = out(a), ob = out(b);
        quad(G, T, p(a, R0, za), p(b, R0, za), p(b, R0, CZ), p(a, R0, CZ), [a * 2, 0], [b * 2, 0], [b * 2, len / 2], [a * 2, len / 2]);
        quad(G, T, p(a, R1, za - 0.07), p(b, R1, za - 0.07), p(b, R0, za - 0.07), p(a, R0, za - 0.07), [a * 2, 0.5], [b * 2, 0.5], [b * 2, 0.2], [a * 2, 0.2]);
        quad(G, T, p(a, R1, za - 0.02), p(b, R1, za - 0.02), [...ob, za - 0.02], [...oa, za - 0.02], ...[p(a, R1, 0), p(b, R1, 0), ob, oa].map(q => [q[0] / 2, q[1] / 2])); }
      const lad = M.ladrillo.clone(); lad.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo(G, T), lad)); w.add(g, 0, 0);
      w.box('ladrillo', [5.4, 0.7, len], [CX, top + 0.15, zm]); put('piedra', [5.8, 0.2, len + 0.3], [CX, top + 0.56, zm]); put('ladrillo', [4.2, 0.9, 0.5], [CX, top + 1.1, za + 0.3]); put('piedra', [4.5, 0.16, 0.66], [CX, top + 1.6, za + 0.3]);
      put('piedraHumeda', [5.4, 4, 0.3], [CX, 0.6, CZ + 0.16]); w.blocker([5.4, 5, 0.3], [CX, 1, CZ + 0.16]); const dark = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4), new THREE.MeshBasicMaterial({ color: 0x010204 })); dark.position.set(CX, 0.6, CZ - 0.05); dark.rotation.y = PI; w.root.add(dark);
      // the way out: steps along the west wall, the last one under water, up to a hole in the end with light behind it
      for (let i = 0; i < 6; i++) { const y = YW - 0.12 + i * 0.2; w.box('piedraHumeda', [1.25, 0.9, 0.36], [x0 + 0.62, y - 0.45, CZ - 2.3 + i * 0.36], 0, { nav: false }); } { const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ color: 0x4a2a10 })); hole.position.set(x0 + 0.66, 1.05, CZ - 0.07); hole.rotation.y = PI; w.root.add(hole); put('piedra', [1.4, 0.16, 0.2], [x0 + 0.66, 1.74, CZ - 0.12]); w.lamp([x0 + 0.7, 1.2, CZ - 0.6], { color: 0xffa050, intensity: 0.7, range: 6 }); w.point('escalera', x0 + 0.62, CZ - 0.8, 0.45, 0); }
      put('hierro', [3.2, 0.5, 0.07], [CX, 1.72, za + 0.5]); for (let i = -5; i < 6; i++) put('hierro', [0.05, 0.62, 0.05], [CX + i * 0.28, 1.5, za + 0.5]);      // the gate of the sluice, drawn up
      w.add(P.farol({ kind: 'wall' }), CX - 2.35, za - 0.03, 180, 0); w.sign('El Husillo', CX, top + 1.1, za + 0.03, 180, { w: 1.7, h: 0.5, style: 'azulejo' });
      w.point('canal', CX, za - 2, YW, 0); w.point('cam_canal', CX + 5.4, za - 9.5, 1.6); w.point('husillo', -17.4, 6.4, null, -110); }
    w.point('mole', AX, -5, null, 180); w.point('sur', AX, 9, null, 180); w.point('mirador', AX, -30, null, 0);

    // ---------- the lions, at the north end ----------
    { const g = { x: -17, z: -397 }; w.ground('losa', g.x - 8, g.z - 3.5, g.x + 8, g.z + 3.5, 0.03, { nav: false });
      for (const s of [-1, 1]) { const x = g.x + s * 4.4, z = g.z, h = 7.6, r = 0.46; w.box('piedra', [2.4, 0.3, 2.4], [x, 0.15, z]); w.box('piedra', [1.6, 1.8, 1.6], [x, 1.2, z]); put('piedra', [1.86, 0.14, 1.86], [x, 0.4, z]); put('piedra', [1.9, 0.16, 1.9], [x, 2.14, z]); w.add(U.column({ h, r, kind: 'roman', mat: 'piedra' }), x, z, 0, 2.2); put('piedra', [1.2, 0.26, 1.2], [x, 2.2 + h + 0.13, z]); H.points[s < 0 ? 'leon1' : 'leon2'] = V(x, 2.2 + h + 0.26, z); w.point(s < 0 ? 'leon1' : 'leon2', x, z + 2.6, null, 180);
        w.add(P.farol({ kind: 'post2' }), x + s * 2.6, z + 2.4, 0); }
      w.point('leones', g.x, g.z + 7, null, 180); }

    // ---------- where the boats go ----------
    const line = (P3, o) => new THREE.CatmullRomCurve3(P3.map(([x, z]) => V(x, 0, z)), !!o?.closed, 'centripetal'), routes = H.routes = {
      ida: line([[15.3, -93], [16.6, -86], [17.7, -78.5], [15.8, -70], [14.6, -62], [14.2, -53.5], [14, -47], [12.9, -42], [10.9, -35], [9.8, -26], [6.4, -20.4], [1.6, -19.8], [-2.8, -17.6], [-4.3, -12.9]]),
      huida: line([[-4.3, -12.9], [-2.2, -17.4], [2.4, -21.4], [6.2, -29], [10.4, -41], [14.2, -53.5], [13.4, -61], [8, -66], [0, -66.4], [AX, -65.5], [-14, -64.4], [-17.4, -60], [-17.7, -53.6], [-18.6, -44], [-20.6, -30], [-21.8, -14], [-21.8, 0], [-21.8, CZ - 2]]) }, L2 = routes.huida.getLength();
    H.reeds = [[17.7, -78, 2.5], [14.2, -53.5, 2.1], [13.9, -46.8, 2.3], [9.6, -26, 2.5]].map(([x, z, r]) => ({ x, z, r }));      // the second is not reeds: it is the shade under the hump

    // ---------- trees ----------
    const mouths = [[31, -103], [22, -22], [-40, -54], [-44, -104], [-48, -161], [-48, -200], [44, -213], [-46, -250], [42, -282], [44, -314], [-46, -312], [-47, -375], [30, -365]], clear = (x, z, r) => !mouths.some(m => hypot(x - m[0], z - m[1]) < r) && !onDeck(x, z, null, 1.1);
    let nt = 0; const drowned = (x, z, o) => { (H.trunks ??= []).push([x, z]); w.add(alamo(w, { bare: true, ...o }), x, z, R.range(0, 360)); }, tree = (x, z, o) => { nt++; w.add(alamo(w, { h: R.range(9.5, 12.5), seed: 1 + nt % 6, ...o }), x, z, R.range(0, 360)); };
    // none on the west bank from z -28 to -56, nor on the east one from -66 to -98: from the mouths of Santa Ana and Niño Perdido the two columns are seen whole
    for (let z = 0; z > -384; z -= 8.4) { const far = z < -190; for (const [x, d] of [[xw(z) - 2.6, 1], [xe(z) + 2.6, 1]]) if (clear(x, z, 5.5) && !(x < 0 && z < -28 && z > -56) && !(x > 0 && z < -66 && z > -98)) tree(x + R.range(-0.4, 0.4), z + R.range(-0.8, 0.8), { lod: far }); if (z % 2 > -1.3 && xw(z) > -29.5 && clear(-36, z, 7) && z < -8 && z > -30) tree(xw(z) - 7.8, z - 4, { lod: true }); }
    for (let z = -16; z > -148; z -= 11) for (const s of [-1, 1]) { const x = AX + s * 4.6; if (!(s > 0 && z > -20) && !onDeck(x, z, null, 1.2) && !isles.some(r => inside(r, x, z))) drowned(x + R.range(-0.3, 0.3), z, { h: R.range(7, 9.5), seed: 11 + (nt++ % 5) }); }
    for (const [x, z] of [[3, -118], [16, -128], [-22, -122], [-20.5, -70], [7.6, -65], [15, -178], [-22, -226], [16, -240], [-20, -270], [-4, -330], [8, -322], [-22, -345], [-14, -366]]) drowned(x, z, { h: R.range(5, 8), seed: 11 + (nt++ % 5) });
    // in the way of the flight, and clear of the crossing: how far along, and how much to the side
    H.snags = [[19.5, 0.75], [29, -1.5], [37.5, -0.8], [58, 1.0], [67, -0.9], [87, 0.9], [106, -0.8], [115, 0.9], [124, -1.0], [137, 0.05]].map(([s, o]) => ({ s, o }));
    for (const { s, o } of H.snags) { const u = s / L2, p = routes.huida.getPointAt(u), t = routes.huida.getTangentAt(u); drowned(p.x - t.z * o, p.z + t.x * o, { h: R.range(3.6, 6.5), seed: 11 + (nt++ % 5) }); }
    H.reeds.forEach((q, k) => { if (k !== 1) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = q.r * (0.62 + 0.5 * R()); w.add(juncos(w, i % 9, 20), q.x + cos(a) * r, q.z + sin(a) * r, R.range(0, 360), YW + 0.5); } });
    for (const [x, z] of [[12.5, -84.5], [4.6, -75.6], [-12.4, -163], [13, -296], [5.5, -286.5]]) tree(x, z, { h: 10.5 });
    for (let i = 0; i < 330; i++) { const e = i % 2, z = Z0 - 3 - R() * (Z0 - Z1 - 8), x = e ? xe(z) - R.range(0.1, 1.5) : xw(z) + R.range(0.1, 1.5); if (!onDeck(x, z, null, 0.8)) w.add(juncos(w, i % 9, z < -200 ? 10 : 16), x, z, R.range(0, 360), YW + 0.4); }
    for (const r of [I1, I2, I3]) r.forEach((p, i) => { if (i % 2 && !onDeck(p[0], p[1], null, 1)) w.add(juncos(w, i, 15), p[0], p[1], i * 40, YW + 0.42); });

    // ---------- lanterns ----------
    const post = (x, z, r = 0, kind = 'post') => w.add(P.farol({ kind }), x, z, r);
    for (const [x, z] of [[28.6, -98.6], [28.4, -109.4], [16.8, -29.5], [-35, -49.5], [-37.6, -59.5], [-36, -20], [-36, 6], [14.6, 12], [-15.8, 18.5], [4, 16], [-34, -96], [33, -72], [-38, -130], [34, -135], [-39, -167], [36, -168], [-40, -205], [33, -205], [-41, -245], [36, -262], [-41, -290], [34, -300], [-41, -330], [-41, -365], [24, -352], [-24, -390], [-3, -388]]) if (!onDeck(x, z, null, 0.6)) post(x, z, 0);
    post(5.6, -86.2); post(-13.6, -155.2); post(5, -295);
    // on the avenue, a lantern on every other tree: low, warm, two by two towards the columns
    for (let z = -27; z > -148; z -= 22) for (const s of [-1, 1]) { const x = AX + s * 1.42; put('madera', [0.12, 2.5, 0.12], [x, 1.15, z], 0); put('hierro', [0.5, 0.05, 0.05], [x - s * 0.2, 2.35, z]); w.add(P.farol({ kind: 'hanging' }), x - s * 0.02, z, 0, 0.0); }

    // ---------- the eve of the feast, on the west bank and before the columns ----------
    const kinds = ['fruta', 'ceramica', 'telas', 'perdidos', 'llaves', 'antiguedades'];
    [[-36.6, -12, 90], [-37.2, -26, 90], [-37, -38, 90], [-13.8, 12.6, 180], [0.5, 13.4, 180], [-29, 17, 140]].forEach(([x, z, r], i) => { const h = stall(w, kinds[i % 6], x, z, r, 40 + i); H['stall' + i] = h; w.point('puesto' + i, ...(p => [p.x, p.z])(h.anchor('front') ?? V(x + sin(r * RAD) * 1.8, 0, z + cos(r * RAD) * 1.8)), null, r + 180); });
    stall(w, 'fruta', 12.4, -76.8, -120, 51); stall(w, 'antiguedades', 32.2, -88, -90, 52);
    // paper lanterns on strings, from tree to tree
    const string = (a, b, n, sag = 0.7) => { const d = b.clone().sub(a), L = d.length(), G = new THREE.Group(), C = a.clone().add(b).multiplyScalar(0.5), pt = t => a.clone().addScaledVector(d, t).add(V(0, -sag * 4 * t * (1 - t), 0)); for (let i = 0; i < 6; i++) { const p = pt(i / 6), q = pt((i + 1) / 6), c = new THREE.CylinderGeometry(0.012, 0.012, p.distanceTo(q), 3, 1, true); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize())); const m = p.add(q).multiplyScalar(0.5).sub(C); c.translate(m.x, m.y, m.z); G.add(new THREE.Mesh(c, M.cuerda)); }
      for (let i = 0; i < n; i++) { const p = pt((i + 0.5) / n).sub(C), s = new THREE.SphereGeometry(0.13, 7, 5); s.scale(1, 0.86, 1); s.translate(p.x, p.y - 0.15, p.z); G.add(new THREE.Mesh(s, S.paper[i % 4])); } w.add(G, C.x, C.z, 0, C.y); };
    for (const [x0, z0, x1, z1] of [[-31, -8, -37.5, -19], [-31, -22, -37.5, -33], [-31.5, -40, -38, -28], [-17.5, 9, -14, 16], [-14, 16, -3, 10], [-3, 10, 7, 17], [-30, 8, -24, 20]]) string(V(x0, 4.1, z0), V(x1, 4.1, z1), 9);
    clutter(w, -33, -44.5, { n: 4, seed: 3 }); clutter(w, 27.5, -92, { n: 3, seed: 5 }); clutter(w, 10, 14.5, { n: 4, kinds: ['cesta', 'cantaro', 'caja'], seed: 7 });
    for (const [x, z] of [[-24, 21], [7.5, 19]]) { w.add(P.mesa({}), x, z, 0); w.add(P.silla({ seed: 2 }), x - 0.9, z + 0.1, 90); w.add(P.silla({ seed: 3 }), x + 0.9, z + 0.3, -100); w.add(P.candil({}), x, z, 0, 0.76); }

    // ---------- the first island: a kiosk of water and aniseed; the northern one: a fountain ----------
    { const x = 9.4, z = -80.5; w.box('azulejoB', [2.6, 1.05, 1.9], [x, 0.53, z], 12); put('marmol', [2.9, 0.08, 2.2], [x, 1.1, z], 12); for (const [a, b] of [[-1.2, -0.85], [1.2, -0.85], [-1.2, 0.85], [1.2, 0.85]]) put('hierro', [0.09, 1.7, 0.09], [x + a * cos(12 * RAD) + b * sin(12 * RAD), 1.95, z - a * sin(12 * RAD) + b * cos(12 * RAD)], 12); const g = new THREE.Group(), c = new THREE.ConeGeometry(2.5, 1.1, 8, 1); g.add(new THREE.Mesh(c, M.zinc ?? M.teja)); const e = new THREE.CylinderGeometry(2.5, 2.5, 0.16, 8, 1, true); e.translate(0, -0.6, 0); g.add(new THREE.Mesh(e, M.albero)); const t = new THREE.SphereGeometry(0.16, 8, 6); t.translate(0, 0.62, 0); g.add(new THREE.Mesh(t, M.bronce)); w.add(g, x, z, 12, 3.35); for (let i = 0; i < 4; i++) w.add(P.cantaro({ kind: i % 2 ? 'botijo' : 'cantaro', seed: i }), x - 0.9 + i * 0.55, z + 0.2 - i * 0.12, i * 60, 1.14); w.add(P.farol({ kind: 'hanging' }), x, z, 0, 0.25); w.point('quiosco', 6.6, -80.2, null, 90); w.point('aguador', x + 1.9, z - 0.6, null, -90); }
    w.add(U.fountain({ kind: 'patio' }), 9.5, -291, 0); w.point('fuente', 6.9, -291.4, null, 90);

    // ---------- the sereno's hut ----------
    { const x = -5.6, z = -160.4, Y = 0; w.box('maderaClara', [3.4, 2.2, 0.14], [x, 1.1, z - 1.3]); w.box('maderaClara', [0.14, 2.2, 2.6], [x + 1.63, 1.1, z]); for (const o of [-1.2, 1.2]) w.box('maderaClara', [1.0, 2.2, 0.14], [x + o, 1.1, z + 1.3]); w.box('maderaClara', [0.14, 2.2, 1.0], [x - 1.63, 1.1, z - 0.8]); w.box('maderaClara', [0.14, 2.2, 0.7], [x - 1.63, 1.1, z + 0.95]); put('maderaClara', [0.14, 0.9, 1.0], [x - 1.63, 0.45, z + 0.1]); w.blocker([0.14, 2, 1], [x - 1.63, 1, z + 0.1]); w.blocker([1.4, 2.2, 0.14], [x, 1.1, z + 1.3]);
      put('madera', [1.34, 2.05, 0.08], [x, 1.02, z + 1.27]); put('hierro', [0.05, 0.16, 0.05], [x + 0.5, 1.05, z + 1.34]); const g = new THREE.Group(), n = 26, p = [], u = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, r = 2.75 + (i % 3) * 0.07, r2 = 2.75 + ((i + 1) % 3) * 0.07; quad(p, u, [0.12 * cos(a), 1.9, 0.12 * sin(a)], [0.12 * cos(b), 1.9, 0.12 * sin(b)], [r2 * cos(b), -0.25 - (i % 2) * 0.05, r2 * sin(b)], [r * cos(a), -0.2 - (i % 2) * 0.05, r * sin(a)], [i / 6, 2], [(i + 1) / 6, 2], [(i + 1) / 6, 0], [i / 6, 0]); } const th = new THREE.Mesh(geo(p, u), M.cuerda); g.add(th); w.add(g, x, z, 0, 2.25);
      put('madera', [1.7, 0.08, 0.42], [x - 0.2, 0.46, z + 1.95]); for (const o of [-0.7, 0.7]) put('madera', [0.1, 0.44, 0.36], [x - 0.2 + o, 0.22, z + 1.95]); w.blocker([1.7, 0.5, 0.4], [x - 0.2, 0.25, z + 1.95]); put('madera', [0.045, 2.3, 0.045], [x + 1.35, 1.12, z + 1.52], 0, { tilt: [0.12, 0] }); put('hierro', [0.09, 0.34, 0.02], [x + 1.35, 2.38, z + 1.37], 0); w.add(P.farol({ kind: 'wall' }), x - 1.0, z + 1.4, 0, 0); if (P.llavero) w.add(P.llavero({ n: 13 }), x + 0.95, z + 1.4, 0, 1.5); w.add(P.barril({}), x + 2.3, z + 0.8, 0); w.add(P.cantaro({ kind: 'botijo', seed: 4 }), x + 2.3, z + 0.8, 40, 0.92);
      w.point('sereno', x - 1.6, z + 3.2, null, 20); w.point('garita', x, z + 3.4, null, 180); }

    // ---------- boats ----------
    const hull = () => { const q = U2.quay({ len: 20 }), b = q.getObjectByName('boat'); b.removeFromParent(); b.position.set(0, 0, 0); b.userData.dynamic = true; const g = new THREE.Group(); g.add(b); return g; };
    const boat = (x, z, r, o = {}) => { const g = new THREE.Group(), b = hull().children[0]; b.name = 'hull'; g.add(b); g.position.set(x, YW + 0.12, z); g.rotation.y = r * RAD; g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); w.root.add(g); const B = { g, x, z, r, ph: x * 1.7 + z, ...o }; H.boats.push(B); return B; };
    boat(AX + 3.6, 1.7, 12); boat(-24.5, -8, 80); boat(20, -60.5, 20); boat(19.6, -100.6, -60); boat(-1.6, -91.5, 40); boat(-17.6, -163.5, 95); boat(2.6, -164, -30); boat(-29.4, -204.5, 70); boat(24, -207.5, 100); boat(0.8, -297, 25); boat(-26, -380, 60); boat(-12.2, -41, 84);
    /** A lantern on a pole at the bow. cold: the Office's; warm: anybody else's; out: no light. The lamp it carries moves with it and gives the player away. */
    const lantern = H.lantern = (B, kind = 'cold', at = 2.2, h = 2.45) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, h - 0.15, 6), M.madera), l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 6), kind === 'cold' ? S.glassC : kind === 'warm' ? S.glassW : M.hierro), c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), M.hierro);
      p.position.set(at, h / 2, 0); l.position.set(at, h, 0); c.position.set(at, h + 0.23, 0); B.g.add(p, l, c); B.head = l; if (kind === 'out') return B;
      const s = new THREE.Sprite(kind === 'cold' ? S.glowC : S.glowW), pool = new THREE.Mesh(S.disc, kind === 'cold' ? S.poolC : S.poolW); s.position.copy(l.position); s.scale.setScalar(2.3); pool.renderOrder = 2; B.g.add(s); w.root.add(pool); B.glow = [s, pool]; B.pool = pool; B.lamp = { pos: V(B.x, 2, B.z), color: kind === 'cold' ? COLD : WARM, intensity: 1.5, range: 15, ground: YW }; return B; };
    const lamps = []; H.put = (B, x, z, heading) => { B.g.position.x = x; B.g.position.z = z; B.yaw = B.g.rotation.y = heading - PI / 2; };
    // the boats of the Office go round and round: two where the player has to cross, three farther off
    for (const [cx, cz, rx, rz, v, u] of [[8.4, -65.2, 8.6, 5.7, 1.15, 0.05], [6.6, -36, 8.2, 8.6, 1.25, 0.55], [-19.5, -124, 5, 27, 1.1, 0.2], [14, -127, 5.5, 18, 1, 0.7], [-20, -250, 6, 38, 1.1, 0.4]]) {
      const c = line(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return [cx + rx * cos(a), cz + rz * sin(a)]; }), { closed: true }); c.arcLengthDivisions = 300; const B = lantern(boat(cx + rx, cz, 90, { track: c, L: c.getLength(), v, d: 0 })); B.d = u * B.L; H.patrolBoats.push(B); lamps.push(B); }
    { const f = H.ferry = lantern(boat(15.3, -93, 0), 'out', 2.35, 1.15), p = routes.ida.getPointAt(0), t = routes.ida.getTangentAt(0); H.put(f, p.x, p.z, atan2(t.x, t.z)); const pole = f.pole = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 4.2, 7), M.maderaClara); m.position.y = -1.0; pole.add(m); pole.position.set(-2.1, 1.35, 0.55); f.g.add(pole);
      for (const x of [-0.5, 0.75]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 1.5), M.maderaClara); b.position.set(x, 0.33, 0); f.g.add(b); }      // two benches for those who are carried
      // its lantern is out until it is under the vault: f.light(true)
      const wick = []; f.g.traverse(m => { if (m.isMesh && m.material.emissive?.getHex() && m.material.emissiveIntensity > 0.5) { m.visible = false; wick.push(m); } }); f.wick = wick; f.lamp = { pos: V(15, 1, -93), color: WARM, intensity: 0, range: 11, ground: YW }; lamps.push(f); f.glow = new THREE.Sprite(S.glowW); f.glow.position.copy(f.head.position); f.glow.scale.setScalar(1.7); f.glow.visible = false; f.g.add(f.glow); f.light = on => { f.lamp.intensity = on ? 1.4 : 0; f.glow.visible = on; f.head.material = on ? S.glassW : M.hierro; };
      const g = H.chasers = lantern(boat(-24, -34, 100), 'warm', 2.35, 1.25); lamps.push(g); g.g.visible = false; g.lamp.intensity = 0; }
    H.boatSeat = (b, t = 0.2) => b.g.localToWorld(V(t, 0.25, 0));

    // ---------- little lights on the water, for the eve ----------
    { const n = 190, p = new Float32Array(n * 3), base = [], cup = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.07, 0.07, 7), M.barro, n), wick = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 5, 4), S.wick, n), m = new THREE.Matrix4(); let i = 0, guard = 0;
      while (i < n && guard++ < 6000) { const z = i < 120 ? -12 - R() ** 1.3 * 95 : -110 - R() * 270, x = i < 120 ? AX + (R() - 0.5) * 34 : xw(z) + 2 + R() * (xe(z) - xw(z) - 4); if (dry(x, z) || onDeck(x, z, null, 0.5) || x < xw(z) + 1 || x > xe(z) - 1) continue; base.push([x, z, R() * 6.28]); p.set([x, YW + 0.12, z], i * 3); i++; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, S.float); pts.frustumCulled = cup.frustumCulled = wick.frustumCulled = false; cup.castShadow = wick.castShadow = false; w.root.add(pts, cup, wick); H.floats = { base, pts, cup, wick, m }; }

    // ---------- the statues, and light on them ----------
    for (const [k, file, x, yaw] of [['hercules', 'hercules', 1, 172], ['cesar', 'cesar', 1, 188], ['leon1', 'leon', 1, 0], ['leon2', 'leon', -1, 0]]) { const s = await loadStatue(file), p = H.points[k]; if (!s) continue; s.group.position.copy(p); s.group.rotation.y = yaw * RAD; s.group.scale.setScalar(file === 'leon' ? 1.15 : 1.22); if (x < 0) s.group.scale.x *= -1; s.light(0.5); w.root.add(s.group); H.statues[k] = s; }
    // The light of Above falls on the two on their columns, and in thin threads on the water. Not w.shaft: seen from the far bank those are solid as pillars and
    // hide what they light. These are sheets that turn to the camera and stand a little behind the statue, so it shows dark or pale against them.
    { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); H.beams = [];
      for (const [x, z, wd, k] of [[H.points.hercules.x, -5, 6.4, 1], [H.points.cesar.x, -5, 6.4, 1], ...[[-19, -68], [11, -124], [-15, -190], [6, -250], ...rays.filter(([x, z]) => hypot(x - AX, z + 5) > 20)].map(([x, z]) => [x, z, 2.6, 0.5])]) { const m = new THREE.Mesh(g, k === 1 ? S.beam : S.beam2); m.position.set(x, YW, z); m.scale.set(wd, 26, 1); m.userData.at = [x, z, k === 1 ? 2.2 : 0]; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; w.root.add(m); H.beams.push(m); if (k < 1) w.lamp([x, 1.6, z], { color: 0x9db8ff, intensity: 0.7, range: 7 }); } }

    // ---------- names on the corners ----------
    const sign = (t, x, z, r, y = 3) => w.sign(t, x, y, z, r, { w: 1.25, h: 0.44, style: 'azulejo' });
    for (const [t, x, z, r] of [['Alameda de Hércules', 19.2, -12, -90], ['Alameda de Hércules', -41.3, -30, 90], ['Alameda de Hércules', -46.4, -300, 90], ['Calle Trajano', -40.9, 9, 90], ['Calle Santa Ana', -40.9, -46.5, 90], ['Calle Leonor Dávalos', -36.7, -78, 90]]) sign(t, x, z, r);
    H.sign = sign;

    // ---------- the cordon of the Office across the east bank ----------
    // The dry way round to the columns is shut, so whoever comes by Niño Perdido needs the sereno's boat.
    { const z = -64, x0 = xe(z) - 1.2, x1 = 39.5, n = Math.round((x1 - x0) / 2.3), d = (x1 - x0) / n; for (let i = 0; i <= n; i++) { const x = x0 + i * d; put('madera', [0.13, 1.25, 0.13], [x, 0.62, z]); put('bronce', [0.17, 0.09, 0.17], [x, 1.28, z]); put('madera', [0.5, 0.09, 0.5], [x, 0.045, z]); if (i < n) for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9; put('hierro', [d / 9 * 1.12, 0.05, k % 2 ? 0.03 : 0.07], [x + t * d, 1.05 - 1.3 * t * (1 - t), z], 0, { tilt: [0, 0], shadow: false }); } }
      w.blocker([x1 - x0 + 1, 3, 0.3], [(x0 + x1) / 2, 1.5, z]); const m = (x0 + x1) / 2 + d / 2; w.box('madera', [2.0, 0.9, 0.06], [m, 1.25, z + 0.1], 0, { collide: false }); w.sign('Cerrado por el Santo Oficio', m, 1.25, z + 0.06, 180, { w: 1.86, h: 0.72, style: 'madera' }); }

    // ---------- people, places ----------
    w.folk(5, -38, -44, -31, 0); w.folk(6, -34, 8, 12, 20); w.folk(2, 25, -98, 32, -70); w.folk(2, 6, -86, 12, -75); w.folk(2, -42, -150, -33, -110); w.folk(2, -42, -240, -36, -206);
    w.point('start', 43, -103, null, -72); w.point('orilla', 20.6, -94.7, null, -80); w.point('muelle', 24.6, -96.2, null, -70); w.point('desembarco', -4.6, -8.2, null, 160); w.point('santaana2', -29.6, -54, null, 90); w.point('vista', -31, -49, null, 30); w.point('nino', 46, -103.4, null, -85); w.point('nino2', 27.6, -103.2, null, -90); w.point('santaana', -36, -53.6, null, 90); w.point('davalos', -38, -98, null, 90); w.point('urraca', -40, -161.4, null, 90); w.point('arias', -40, -199, null, 90); w.point('vulcano', 36, -213, null, -90); w.point('mata', 36, -285, null, -90); w.point('oviedo', -40, -311.5, null, 90); w.point('correduria', 26, -26.6, null, -70); w.point('norte', -30, -391.5, null, 0); w.point('cruce', AX, -53.5, null, 0); w.point('cruce2', AX, -84, null, 0); w.point('cruce3', -8.5, -207, null, 0);  w.point('ronda1', -36.5, -86, null, 0); w.point('ronda2', -36.5, -118, null, 0); w.point('ronda3', -40, -150, null, 0);
    for (const [k, x, z, c] of [['duende', 12.6, -82.8], ['duende', -13.6, -161.6], ['duende', 13.8, -294.6], ['orange', AX, -40], ['orange', AX, -70], ['orange', AX, -118], ['orange', 12, -152.9], ['orange', -20, -204], ['orange', -26, -390], ['tile', -46, 26, 'tile_jerez'], ['tile', 0, -408, 'tile_goles']]) w.pickup(k, x, z, null, c ? { codex: c, n: 3 } : {});

    // ---------- what moves ----------
    let t = 0; const q = V(); H.tick = (dt, cam = w.eng.gfx.camera?.position) => {
      t += dt; const F = H.floats, a = F.pts.geometry.attributes.position; F.base.forEach(([x, z, ph], i) => { const y = YW + 0.05 + 0.012 * sin(t * 1.3 + ph), dx = 0.12 * sin(t * 0.21 + ph), dz = 0.12 * cos(t * 0.17 + ph * 2); a.setXYZ(i, x + dx, y + 0.11, z + dz); F.cup.setMatrixAt(i, F.m.makeTranslation(x + dx, y, z + dz)); F.wick.setMatrixAt(i, F.m.makeTranslation(x + dx, y + 0.07, z + dz)); }); a.needsUpdate = F.cup.instanceMatrix.needsUpdate = F.wick.instanceMatrix.needsUpdate = true;
      for (const b of H.boats) { b.g.position.y = YW + 0.12 + 0.02 * sin(t * 0.9 + b.ph); b.g.rotation.z = 0.018 * sin(t * 0.7 + b.ph); b.g.rotation.x = 0.022 * sin(t * 1.05 + b.ph * 2);
        if (b.track && !b.held) { b.d = (b.d + dt * b.v) % b.L; b.track.getPointAt(b.d / b.L, q); b.g.position.x = q.x; b.g.position.z = q.z; b.track.getTangentAt(b.d / b.L, q); b.g.rotation.y = b.yaw = atan2(q.x, q.z) - PI / 2; }
        if (b.lamp && b.g.visible) b.head.getWorldPosition(b.lamp.pos); if (b.pool) { b.pool.visible = b.g.visible && b.lamp.intensity > 0; b.pool.position.set(b.lamp.pos.x, YW + 0.035, b.lamp.pos.z); b.pool.rotation.y = 0.12 * sin(t * 0.5 + b.ph); } }
      if (w.done && !H.lit) { H.lit = true; for (const b of lamps) w.lamps.push(b.lamp);
        // the mirror of the water leaves out what is too small to be missed in it, and people who are not near
        const small = [], thin = new Set(['hierro', 'cuerda', 'naranja', 'props', 'enseres', 'maderaClara', 'barro', 'bronce', 'tela']); w.root.traverse(o => { if (o.isMesh && thin.has(o.material?.name) && !o.isInstancedMesh) small.push(o); });
        w.eng.gfx.mirrorThin = thin; w.eng.gfx.mirrorSkip = p => [...small, ...w.eng.actors.list.filter(a => a.char?.root && a.pos.distanceToSquared(p) > 196).map(a => a.char.root)]; }      // after the level is closed: these move, and a halo painted on the ground would stay behind
      if (cam) for (const m of H.beams) { const [x, z, back] = m.userData.at, a = atan2(cam.x - x, cam.z - z); m.rotation.y = a; m.position.x = x - sin(a) * back; m.position.z = z - cos(a) * back; }
      if (cam) for (const s of [H.statues.hercules, H.statues.cesar]) if (s && !s.busy) { q.copy(cam); const d = hypot(q.x - AX, q.z + 5); if (d < 60) s.look(q, dt, 0.5); }
    };
    H.tick(0);
  },
};
