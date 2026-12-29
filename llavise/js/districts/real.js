// A district built from the real plan of Seville. tools/map/build.py turns OpenStreetMap / Overture data into
// assets/map/<district>.json: the free space of the real streets and squares, a façade for every stretch of real wall round it
// (as wide as the house is, with its floors where the map knows them), the houses behind, the streets' names. This file turns
// that into level with the usual kit. What a story needs (doors, a courtyard, furniture) the district adds itself.
//
//   const map = await loadMap('santacruz');
//   buildReal(w, map, { lit: 0.35, hero: [[x, z, r], ...], ends: true, signs: true });
//   const A = framed(w, ox, oz, rotDeg);        // the same builder in another frame: a scene laid out round (0, 0) stands wherever it must
//
// File axes: x and z in metres, already turned by map.rot and moved by map.at (see tools/map/places.py). toReal / fromReal go to lat, lon and back.
import * as THREE from 'three';
import { rng } from '../core.js';
import { both } from '../fino.js';
import { loadMap, toReal, fromReal } from '../mapa.js';
import { apunta, muro } from './bordes.js';

const RAD = Math.PI / 180, STOREY = 3.2;

export { loadMap, toReal, fromReal };

/**
 * The world builder seen from another frame: (0, 0) lies at (ox, oz) and everything is turned by rotDeg. lib.js helpers work on it too.
 * For a scene that was laid out round its own origin: keep its numbers, build it on the frame. f.at(x, z) gives the level's coordinates
 * (chapters need those), f.turn the angle. ground, folk, zone and water are rectangles: with those only turn by 0, 90, 180 or 270.
 * Not turned: w.handles, w.sign, and whatever is not in this list. Those go on w itself, with f.at.
 */
export function framed(w, ox, oz, rotDeg = 0) {
  const c = Math.cos(rotDeg * RAD), s = Math.sin(rotDeg * RAD), X = (x, z) => ox + x * c + z * s, Z = (x, z) => oz - x * s + z * c, f = Object.create(w);
  const rect = (x0, z0, x1, z1) => { const a = [X(x0, z0), Z(x0, z0)], b = [X(x1, z1), Z(x1, z1)]; return [a[0], a[1], b[0], b[1]]; };      // right angles only
  f.at = (x, z) => [X(x, z), Z(x, z)]; f.turn = rotDeg;
  f.add = (p, x = 0, z = 0, r = 0, y = 0) => w.add(p, X(x, z), Z(x, z), r + rotDeg, y);
  f.box = (m, size, p, r = 0, o) => w.box(m, size, [X(p[0], p[2]), p[1], Z(p[0], p[2])], r + rotDeg, o);
  f.blocker = (size, p, r = 0, o) => w.blocker(size, [X(p[0], p[2]), p[1], Z(p[0], p[2])], r + rotDeg, o);
  f.ground = (m, x0, z0, x1, z1, y = 0, o = {}) => f.box(m, [Math.abs(x1 - x0), 0.5, Math.abs(z1 - z0)], [(x0 + x1) / 2, y - 0.25, (z0 + z1) / 2], 0, o);
  f.lamp = (p, o) => w.lamp([X(p[0], p[2]), p[1], Z(p[0], p[2])], o); f.point = (n, x, z, y = null, yaw = 0) => w.point(n, X(x, z), Z(x, z), y, yaw + rotDeg);
  f.pickup = (k, x, z, y = null, o) => w.pickup(k, X(x, z), Z(x, z), y, o); f.dyn = (p, x, z, r = 0, ...o) => w.dyn(p, X(x, z), Z(x, z), r + rotDeg, ...o);
  f.door = (id, p, x, z, r = 0, o) => w.door(id, p, X(x, z), Z(x, z), r + rotDeg, o); f.folk = (n, a, b, c1, d, o) => w.folk(n, ...sorted(rect(a, b, c1, d)), o); f.zone = (n, a, b, c1, d) => w.zone(n, ...rect(a, b, c1, d));
  f.water = (a, b, c1, d, y, o) => w.water(...sorted(rect(a, b, c1, d)), y, o);
  return f;
}
const sorted = ([a, b, c, d]) => [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];

// ---------- geometry the kit has no part for
const mesh = (pos, nor, uv, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return new THREE.Mesh(g, mat); };
/** A flat polygon (rings: outline, then holes) at height y, looking up. UVs are metres of the level, so neighbours match. */
function flat(rings, y, mat, ox = 0, oz = 0) {
  const V = rings.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))), all = V.flat(), pos = [], nor = [], uv = [];
  for (const t of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) { let [a, b, c] = t.map(i => all[i]); if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) [b, c] = [c, b]; for (const q of [a, b, c]) { pos.push(q.x - ox, y, q.y - oz); nor.push(0, 1, 0); uv.push(q.x, q.y); } }
  return mesh(pos, nor, uv, mat);
}
/** The sides of a polygon from y0 to y1, looking out. */
function sides(ring, y0, y1, mat, ox, oz) {
  const pos = [], nor = [], uv = []; let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const R = area > 0 ? ring : [...ring].reverse(); let u = 0;
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) return; const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L, A = [p[0] - ox, p[1] - oz], B = [q[0] - ox, q[1] - oz];
    for (const [k, y, v] of [[A, y0, u], [A, y1, u], [B, y1, u + L], [A, y0, u], [B, y1, u + L], [B, y0, u + L]]) { pos.push(k[0], y, k[1]); nor.push(nx, 0, nz); uv.push(v, y); } u += L; });
  return mesh(pos, nor, uv, mat);
}

const SOMBRA = typeof location === 'undefined' || !/[?&](suelo=0|solid=live)/.test(location.search);
/** Solid ground that is also drawn. The paving of a plan is one drawing and its solid ground is another, made of rectangles that reach a little further:
 *  in the corners between two houses one stood on nothing, a black hole. This lies 4 cm under the paving and is seen only there.
 *  hole: four corners of a pit in the paving, which is not to be covered. */
export function firme(w, sx, sz, x, z, rot = 0, mat = 'adoquin', hole = null) {
  w.blocker([sx, 0.5, sz], [x, -0.25, z], rot);
  if (hole) {
    const s = Math.sin(rot * RAD), c = Math.cos(rot * RAD), H = hole.map(p => { const [a, b] = [(p.x ?? p[0]) - x, (p.z ?? p[1]) - z]; return [a * c - b * s, a * s + b * c]; }), O = [(H[0][0] + H[2][0]) / 2, (H[0][1] + H[2][1]) / 2];
    const cut = (P, a, b, out) => { const nx = b[1] - a[1], nz = a[0] - b[0], k = Math.sign((O[0] - a[0]) * nx + (O[1] - a[1]) * nz) * (out ? -1 : 1), d = p => ((p[0] - a[0]) * nx + (p[1] - a[1]) * nz) * k, R = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = d(p), v = d(q); if (u >= 0) R.push(p); if (u * v < 0) { const t = u / (u - v); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return R; };
    let left = [[-sx / 2, -sz / 2], [sx / 2, -sz / 2], [sx / 2, sz / 2], [-sx / 2, sz / 2]]; const L = []; for (let i = 0; i < 4 && left.length > 2; i++) { const a = H[i], b = H[(i + 1) % 4], q = cut(left, a, b, true); if (q.length > 2) L.push(q); left = cut(left, a, b, false); }
    if (left.length > 2) { const g = new THREE.Group(); for (const q of L) g.add(flat([q], -0.04, w.M[mat])); w.add(g, x, z, rot); return; }
  }
  w.box(mat, [sx, 0.02, sz], [x, -0.05, z], rot, { collide: false, edge: false, shadow: false });
}

/**
 * Streets, façades, blocks, signs and colliders of a map file. (The file's fields: tools/map/README.md.)
 *   lit     0.3     share of lit windows; 0 by day
 *   hero    []      [[x, z, r]] places seen from near: fronts within r get `full` triangles and always a door if wider than 2.4 m
 *   detail  620     triangles for each of the other façades
 *   full    1300    triangles for each hero façade. 240 fronts at the defaults are about 200,000: the first thing to lower in a large place
 *   styles          kit styles to pick from, repeated to weigh them
 *   ends    true    close the streets where the level stops (closeStreet); false: you close them, or they are open to the void
 *   signs   true    the streets' names on the corners
 *   doors   []      [[x, z]] a house front there has its door at that spot (within about 0.1 m, if one of 40 tries has it; the story's
 *                   own w.door is still yours); [x, z, false]: the front there has no door, only windows. The spot must be on the front's
 *                   line, within 1.5 m
 *   paving 'adoquin', kerb 'losa', gutter 'losa'   materials; kerb and gutter null for none. Gutters only in named streets under 5.5 m
 *   trees   true    greenery behind garden walls wider than 4 m
 *   skip    null    (front) => true leaves one out: you build something there. It has no collider then either
 *   wallH   8       height of the city wall
 * Returns { map, fronts: [{ kind, x, z, w, yaw, d, floors, h }] }, without those skipped: use it to hang things on real façades.
 */
export function buildReal(w, map, { lit = 0.3, hero = [], detail = 620, full = 1300, styles = ['santacruz', 'santacruz', 'santacruz', 'triana'], ends = true, signs = true, paving = 'adoquin', kerb = 'losa', gutter = 'losa', trees = true, skip = null, wallH = 8, doors = [] } = {}) {
  map = w.eng?.tiendas?.plan(w, map) ?? map;   // the shops take their stretch of the street
  const { K, U, P, M } = w, out = [], part = () => new THREE.Group();
  if (w.root) w.root.userData.plan ??= { map, at: w.at?.(0, 0) ?? null, turn: w.turn ?? 0 };      // where this level lies on the real plan: js/plano.js shows the player there
  // --- the ground: one drawing, and rectangles for the physics and the nav mesh
  const [X, Z] = map.at, g = part(); g.add(flat(map.floor, 0.004, M[paving], X, Z)); w.add(g, X, Z);
  for (const [a, b, c, d] of map.cells) firme(w, c - a, d - b, (a + c) / 2, (b + d) / 2, 0, paving);
  if (gutter) for (const s of map.streets) if (s.n && s.w < 5.5) for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (L > 0.6 && inside(map.floor[0], mx, mz)) w.box(gutter, [L + 0.1, 0.04, 0.3], [mx, -0.004, mz], Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / RAD, { collide: false, shadow: false }); }
  // --- what stands round it
  let lamp = 0, lx = 1e9, lz = 1e9;
  for (const [kind, x, z, W, yaw, d, fl, seed] of map.fronts) {
    const f = { kind, x, z, w: W, yaw, d, floors: fl, h: fl * STOREY }; if (skip?.(f)) continue; const fx = Math.sin(yaw * RAD), fz = Math.cos(yaw * RAD), back = t => [x - fx * t, z - fz * t], r = rng(seed * 7 + 5);
    if (kerb && kind !== 'end') if (K.bordillo) { const g = K.bordillo({ len: W, width: 0.44, mat: kerb, seed }); g.traverse(o => { o.userData.noShadow = true; }); w.add(g, x, z, yaw); } else w.box(kerb, [W, 0.05, 0.45], [x + fx * 0.22, -0.003, z + fz * 0.22], yaw, { collide: false, shadow: false });
    if (kind === 'wall') { const [bx, bz] = back(1.18); w.add(U.cityWall({ len: W + 0.05, h: wallH, towers: 0 }), bx, bz, yaw); }
    else if (kind === 'yard' || (kind === 'end' && W < 1.9)) {
      const [bx, bz] = back(0.18); f.h = 3; if (W > 1.9) w.add(K.tapia({ w: W, h: 3, seed }), bx, bz, yaw); else muro(w, ...back(0.05), W + 1, yaw, kind === 'end' ? 5 : 3.3, 0, 0.36);      // a corner beside a gate: it goes on behind the gate and into the house, or a slit stays open between them
      w.blocker([W, 7, 0.4], [bx, 3.5, bz], yaw, { nav: false }); if (trees && W > 4) { const [tx, tz] = back(2.6); w.add(P.naranjo({ seed, h: 5.2, alcorque: false }), tx, tz, seed); }
    } else if (kind === 'end') { if (ends) closeStreet(w, x, z, W, yaw, seed, lit); }
    else if (W < 1.7) { const dd = 0.4, [bx, bz] = back(dd / 2), o = { shadow: true }; if (d > 0.6) { const [qx, qz] = back(d / 2); w.blocker([W, f.h, d], [qx, f.h / 2, qz], yaw); } w.box('cal', [W, f.h, dd], [bx, f.h / 2, bz], yaw, o); w.box('albero', [W, 1, 0.05], [x + fx * 0.025, 0.5, z + fz * 0.025], yaw, { collide: false }); w.box('albero', [W + 0.04, 0.16, dd + 0.1], [bx, f.h - 0.05, bz], yaw, { collide: false }); }
    else {
      const near = hero.some(h => Math.hypot(x - h[0], z - h[1]) < h[2]), dd = Math.max(0.5, d), [bx, bz] = back(dd / 2), light = Math.hypot(x - lx, z - lz) > 6.5 || ++lamp % 3 === 0; if (light) { lx = x; lz = z; lamp = 0; }
      const o = { w: W, d: dd, floors: fl, style: r.pick(styles), lit, lantern: light, budget: near ? full : detail, door: W > 2.4 && (near || r() < 0.75) };
      const want = doors.find(q => { const ex = q[0] - x, ez = q[1] - z; return Math.abs(ex * fz - ez * fx) < W / 2 && Math.abs(ex * fx + ez * fz) < 1.5; });
      if (want) o.door = want[2] !== false; let h = null, best = 1e9, bk = 0;
      if (want && o.door) for (let k = 0; k < 40 && best > 0.12; k++) { const t = K.house({ ...o, seed: seed + k * 101, probe: true }), a = t.userData.anchors?.door; if (!a) continue; const e = Math.hypot(bx + a[0] * fz + a[2] * fx - want[0], bz - a[0] * fx + a[2] * fz - want[1]); if (e < best) { best = e; h = t; bk = k; } }
      if (h && K.fine) h = K.house({ ...o, seed: seed + bk * 101 });      // the tries were the light house; this is the one that stays
      for (let k = 0; !h || (k && k < 6); k++) { h = K.house({ ...o, seed: seed + k * 101 }); if (dd >= 3 || new THREE.Box3().setFromObject(h).max.y - h.userData.height < 1.39) break; }      // no room for a roof room on a shallow house
      for (const e of [-1, 1]) { const q = corner(map.fronts, x, z, W, yaw, e); if (q) both(h, (p, again) => tuckSide(p, e, W, dd, q[6] * STOREY - 0.2, again)); }
      w.add(h, bx, bz, yaw);
    }
    // under the front and what is behind it, 30 cm down, dark earth: a crack that has escaped shows shadow, not the void (?suelo=0 takes it away, for tools/vacios.mjs)
    if (SOMBRA) { const q = kind === 'house' ? Math.min(4.5, Math.max(1.6, d + 0.5)) : 2, [bx, bz] = back(q / 2 - 0.25); w.box('tierra', [W + 0.9, 0.02, q], [bx, -0.3, bz], yaw, { collide: false, edge: false, shadow: false }); }
    out.push(f);
  }
  // --- the houses behind, closed on top, so that a block is a block from a tower or down a street
  for (const { p, ...rest } of map.buildings) {
    const b = { ...rest, p: blunt(p) }; if (b.p.length < 3) continue;
    let cx = 0, cz = 0; for (const p of b.p) { cx += p[0] / b.p.length; cz += p[1] / b.p.length; }
    const h = b.f * STOREY - 0.3 + ((b.p.length * 7 + Math.round(Math.abs(cx * 3))) % 5) * 0.06, q = part(), tint = (Math.round(Math.abs(cx + cz * 3)) % 7) === 0 ? 'albero' : 'cal';
    q.add(sides(b.p, 0, h + 0.5, M[tint], cx, cz), flat([b.p], h, M.barro, cx, cz)); w.add(q, cx, cz);
  }
  if (signs) for (const [n, x, z, yaw] of map.signs) w.sign(n, x, 2.75, z, yaw);
  apunta(w, map, out.filter(f => f.kind !== 'end' || ends || f.w < 1.9).map(f => [f.kind, f.x, f.z, f.w, f.yaw]), { styles, lit, detail });      // what is left without a front is closed when all the parts are in (js/districts/bordes.js)
  return { map, fronts: out };
}

/** An outline without its needles: where a yard was cut out of a block the plan kept a sliver with no width, and that stood as a wall across the yard's gate. */
function blunt(p) {
  const P = [...p]; for (let i = 0; i < P.length && P.length > 2; i++) { const a = P[(i + P.length - 1) % P.length], v = P[i], c = P[(i + 1) % P.length], ux = a[0] - v[0], uz = a[1] - v[1], wx = c[0] - v[0], wz = c[1] - v[1], l = Math.hypot(ux, uz), m = Math.hypot(wx, wz); if (l > 1 && m > 1 && (ux * wx + uz * wz) / l / m > 0.99) { P.splice(i, 1); i = -1; } }
  return P;
}
/** The front that turns the corner with this one at its end e (-1 or 1, along the front's own x), or null. */
function corner(all, x, z, W, yaw, e) {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), ex = x + e * c * W / 2, ez = z - e * s * W / 2;
  return all.find(q => { const c2 = Math.cos(q[4] * RAD), s2 = Math.sin(q[4] * RAD); if (c * c2 + s * s2 > 0.8 || (q[1] - ex) * s + (q[2] - ez) * c > -0.1) return false; return [-1, 1].some(k => Math.hypot(q[1] + k * c2 * q[3] / 2 - ex, q[2] - k * s2 * q[3] / 2 - ez) < 0.4); }) ?? null;
}
/** At a street corner a house's plain end wall would lie in the plane of the next front and fill its doors and windows. Set it back up to that front's height. */
function tuckSide(house, e, W, d, h, again) {
  house.traverse(o => {
    if (!o.isMesh || o.material?.name && !/^cal/.test(o.material.name)) return; let g = o.geometry; if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, uv = g.attributes.uv; let hit = false;
    for (let i = 0; i < p.count; i += 3) { const I = [i, i + 1, i + 2]; if (!I.every(k => Math.abs(p.getX(k) - e * W / 2) < 0.002)) continue; const ys = I.map(k => p.getY(k)), zs = I.map(k => p.getZ(k)); if (Math.min(...ys) > 0.01 || Math.max(...ys) < h || Math.max(...zs) - Math.min(...zs) < d * 0.9) continue; hit = true; for (const k of I) if (p.getY(k) < 0.01) { p.setY(k, h); uv?.setY(k, h); } }
    if (!hit) return; o.geometry = g; if (again) return; const in_ = Math.min(0.5, W / 3); for (const c of house.userData.colliders ?? []) if (Math.abs(c.pos[0] + e * c.size[0] / 2 - e * W / 2) < 0.05 && c.size[0] > 1.2 && c.size[2] > d * 0.8) { c.size[0] -= in_; c.pos[0] -= e * in_ / 2; }      // what is solid goes back with the wall
    const q = new THREE.Mesh(new THREE.PlaneGeometry(d, h), o.material), u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * d, u.getY(i) * h); q.position.set(e * (W / 2 - Math.min(0.5, W / 3)), h / 2, 0); q.rotation.y = e * Math.PI / 2; house.add(q);
  });
}

/**
 * Where the level stops a street goes on behind a shut gate: an arch with a room over it, its leaves closed.
 * (x, z) the middle of the mouth on the ground, W its width, yaw where the gate looks (towards the player). buildReal calls it for each `end`
 * 1.9 m or wider; call it yourself to shut a street in the middle. It blocks the way to a height of 8 m.
 */
export function closeStreet(w, x, z, W, yaw, seed = 1, lit = 0.3) {
  const f = framed(w, x, z, yaw), K = w.K, arch = Math.min(W, W > 5 ? 3.4 : W), g = arch - 0.5 > 1.7 ? 1.6 : Math.max(1, arch - 0.6), side = (W - arch) / 2;
  f.add(K.arquillo({ span: arch + 0.04, h: 3.3, depth: 1.1, seed, lit: lit > 0 }), 0, -0.75, 0);
  f.add(K.wall({ w: arch, h: 3.4, t: 0.3, mat: 'cal', zocalo: 'almagra', coping: 'flat', openings: [{ x: 0, w: g, y0: 0, h: 2.45, kind: 'gap' }] }), 0, -1.15, 0); f.add(K.door({ w: g, h: 2.45, kind: 'studded', t: 0.3 }), 0, -1.15, 0);
  f.box('losa', [W + 0.5, 0.02, 1.5], [0, -0.004, -0.7], 0, { collide: false, edge: false, shadow: false });      // the paving goes on under the arch up to the leaves
  for (const s of [-1, 1]) f.box('cal', [0.6, 5, 0.4], [s * (W / 2 + 0.28), 2.5, -0.75], 0, { nav: false });      // and the wall reaches into the houses at both sides: they are not always square to the street
  if (side > 0.1) for (const s of [-1, 1]) { f.box('cal', [side + 0.05, 5, 0.5], [s * (arch + side) / 2, 2.5, -0.45]); f.box('almagra', [side + 0.05, 1, 0.56], [s * (arch + side) / 2, 0.5, -0.45], 0, { collide: false }); f.box('albero', [side + 0.1, 0.16, 0.66], [s * (arch + side) / 2, 5.05, -0.45], 0, { collide: false }); }
  f.blocker([arch + 0.1, 3.6, 0.3], [0, 1.8, -1.15], 0); f.blocker([W + 0.4, 4.6, 0.5], [0, 5.7, -0.6], 0);      // the gate itself, and what stands over it: from behind there is no air before the wall
}
function inside(ring, x, z) { let r = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; }
