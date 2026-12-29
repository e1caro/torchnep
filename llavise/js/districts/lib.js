// Helpers for laying out districts. All positions are world metres: x east, z south, y up.
// A part placed with rotDeg 0 faces +Z (south); 90 faces +X (east); 180 faces -Z (north); -90 faces -X (west).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core.js';

const RAD = Math.PI / 180;
export const FACE = { s: 0, e: 90, n: 180, w: -90 };

/** A row of houses whose fronts stand on the line a-b and look the way `facing` says (degrees, see above). */
export function houseRow(w, ax, az, bx, bz, facing, { depth = 6, floors = null, style = null, seed = 1, lit = 0.3, each = 7, lantern = true } = {}) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / each)), r = rng(seed * 53 + 7), fx = Math.sin(facing * RAD), fz = Math.cos(facing * RAD), out = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = ax + (bx - ax) * t - fx * depth / 2, z = az + (bz - az) * t - fz * depth / 2;
    const h = w.K.house({ w: L / n, d: depth, floors: floors ?? r.pick([2, 2, 3]), seed: seed * 11 + i * 3 + 1, style: style ?? r.pick(['santacruz', 'santacruz', 'triana', 'feria']), lit, lantern: lantern && i % 2 === 0 });
    out.push(w.add(h, x, z, facing));
  }
  return out;
}

/** An alley of houses from (x, z), running the way `dir` says ('n' 's' 'e' 'w'), `len` metres. Returns the handle; .end is where it comes out. */
export function alley(w, x, z, dir, len, o = {}) {
  const rot = { n: 0, w: 90, s: 180, e: -90 }[dir], h = w.add(w.K.alley({ len, ...o }), x, z, rot);
  h.end = h.anchor('end'); h.start = h.anchor('start'); h.dir = dir; return h;
}

/** A blind wall from a to b (any direction), h metres high. mat is a wall material; coping true puts tiles on top. */
export function wallRun(w, ax, az, bx, bz, { h = 4, t = 0.5, mat = 'cal', zocalo = null } = {}) {
  const L = Math.hypot(bx - ax, bz - az), rot = Math.atan2(-(bz - az), bx - ax) / RAD;
  if (zocalo) w.box(zocalo, [L, 1, t + 0.06], [(ax + bx) / 2, 0.5, (az + bz) / 2], rot);
  w.box(mat, [L, h, t], [(ax + bx) / 2, h / 2, (az + bz) / 2], rot);
}

/** How far outside a square's edge an alley starts when the side has a mouth (the depth of the houses that front the square there). */
export const MOUTH = 3.2;

/**
 * A square: paving, a border, and something on each of its four sides.
 * sides: { n, s, e, w }, each one of
 *   'houses' (default) a row of house fronts;  'wall' a blind wall;  'open' nothing;  null nothing (you fill it yourself);
 *   { mouth: c } an alley comes in here: c is the world x (for n and s) or world z (for e and w) of its centre line. House fronts are
 *   put either side with an arch over the way in. Start the alley MOUTH metres outside the square's edge: use alleyFrom().
 * Returns { x0, z0, x1, z1, cx, cz }.
 */
export function plaza(w, cx, cz, hx, hz, { mat = 'adoquin', border = 'losa', sides = {}, seed = 1, trees = 0, fountain = false, lit = 0.3, wallH = 5, floors = null, style = null } = {}) {
  const x0 = cx - hx, x1 = cx + hx, z0 = cz - hz, z1 = cz + hz, p = { x0, z0, x1, z1, cx, cz };
  w.ground(mat, x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5, 0);
  if (border) { w.box(border, [2 * hx, 0.04, 0.9], [cx, 0.012, z0 + 0.45], 0, { collide: false }); w.box(border, [2 * hx, 0.04, 0.9], [cx, 0.012, z1 - 0.45], 0, { collide: false }); w.box(border, [0.9, 0.04, 2 * hz - 1.8], [x0 + 0.45, 0.012, cz], 0, { collide: false }); w.box(border, [0.9, 0.04, 2 * hz - 1.8], [x1 - 0.45, 0.012, cz], 0, { collide: false }); }
  const S = { n: [x0, z0, x1, z0, FACE.s], s: [x1, z1, x0, z1, FACE.n], e: [x1, z0, x1, z1, FACE.w], w: [x0, z1, x0, z0, FACE.e] };
  for (const k of ['n', 's', 'e', 'w']) {
    const v = k in sides ? sides[k] : 'houses', [ax, az, bx, bz, f] = S[k], o = { seed: seed * 7 + k.charCodeAt(0), lit, floors, style };
    if (v === 'houses') houseRow(w, ax, az, bx, bz, f, o);
    else if (v === 'wall') wallRun(w, ax, az, bx, bz, { h: wallH, zocalo: 'albero' });
    else if (v && typeof v === 'object' && 'mouth' in v) {
      const horiz = k === 'n' || k === 's', c = v.mouth, g = 1.65, fx = Math.sin(f * RAD), fz = Math.cos(f * RAD);
      const A = horiz ? [c - Math.sign(bx - ax) * g, az] : [ax, c - Math.sign(bz - az) * g], B = horiz ? [c + Math.sign(bx - ax) * g, az] : [ax, c + Math.sign(bz - az) * g];
      if (Math.hypot(A[0] - ax, A[1] - az) > 2.5) houseRow(w, ax, az, A[0], A[1], f, { ...o, depth: MOUTH, each: 6.5, floors: floors ?? 2 });
      if (Math.hypot(bx - B[0], bz - B[1]) > 2.5) houseRow(w, B[0], B[1], bx, bz, f, { ...o, seed: o.seed + 3, depth: MOUTH, each: 6.5, floors: floors ?? 2 });
      const mx = horiz ? c : ax, mz = horiz ? az : c;                         // the middle of the mouth on the square's edge
      const px = mx - fx * MOUTH / 2, pz = mz - fz * MOUTH / 2;               // the middle of the short passage
      w.ground('adoquin', px - (horiz ? g : MOUTH / 2) - 0.2, pz - (horiz ? MOUTH / 2 : g) - 0.2, px + (horiz ? g : MOUTH / 2) + 0.2, pz + (horiz ? MOUTH / 2 : g) + 0.2, 0.004);
      w.add(w.K.arquillo({ span: 2 * g + 0.02, h: 3.3, depth: 1.3, seed: o.seed, lit: lit > 0 }), mx - fx * 1.1, mz - fz * 1.1, f);
    }
  }
  // nobody slips out at the corners
  for (const [qx, qz] of [[x0 - 0.6, z0 - 0.6], [x1 + 0.6, z0 - 0.6], [x0 - 0.6, z1 + 0.6], [x1 + 0.6, z1 + 0.6]]) w.blocker([1.2, 8, 1.2], [qx, 4, qz], 0, { nav: false });
  const r = rng(seed * 17 + 3);
  if (fountain) w.add(w.U.fountain({ kind: 'patio' }), cx, cz, 0);
  for (let i = 0; i < trees; i++) { const a = (i + 0.5) / trees * Math.PI * 2 + 0.4, R = Math.min(hx, hz) * 0.6; w.add(w.P.naranjo({ seed: seed * 5 + i, h: r.range(4, 5.2) }), cx + Math.cos(a) * R * (hx / Math.min(hx, hz)), cz + Math.sin(a) * R * (hz / Math.min(hx, hz)), r.range(0, 360)); }
  return p;
}

/** Where an alley must start to meet a square's { mouth: c } side: [x, z]. */
export function mouthAt(p, side, c) { return side === 'n' ? [c, p.z0 - MOUTH] : side === 's' ? [c, p.z1 + MOUTH] : side === 'w' ? [p.x0 - MOUTH, c] : [p.x1 + MOUTH, c]; }

/** An alley leaving square p by the mouth on `side` (centre line c), `len` metres long. Returns the alley handle (.end is where it comes out). */
export function alleyFrom(w, p, side, c, len, o = {}) { const [x, z] = mouthAt(p, side, c); return alley(w, x, z, side, len, o); }

/** The sky of Below: the vault of roots over a rectangle, with grates that drop shafts of light. Also walls the edge in with dark stone. */
export function vault(w, x0, z0, x1, z1, { y = 22, seed = 7, grates = 5, walls = true } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = Math.abs(x1 - x0), sz = Math.abs(z1 - z0);
  const h = w.add(w.U.rootsCeiling({ w: sx + 8, d: sz + 8, y, seed, grates }), cx, cz, 0);
  if (walls) for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const L = Math.hypot(bx - ax, bz - az); w.box('piedraHumeda', [L + 2, y + 6.6, 1.5], [(ax + bx) / 2, (y + 6.6) / 2 - 3.6, (az + bz) / 2], Math.atan2(-(bz - az), bx - ax) / RAD, { nav: false }); }
  return h;
}

/** A market or street stall with its keeper's spot. Returns the handle (anchors keeper, front, counter). */
export function stall(w, kind, x, z, rotDeg = 0, seed = 1) { return w.add(w.P.puesto({ kind, seed }), x, z, rotDeg); }

/** Scatter loose things that physics can knock about: kinds from P with a body (caja, barril, cesta, cantaro, orange). */
export function clutter(w, x, z, { n = 4, r = 1.2, kinds = ['caja', 'barril', 'cesta'], seed = 1 } = {}) {
  const R = rng(seed * 29 + 1); for (let i = 0; i < n; i++) { const k = R.pick(kinds), a = R() * 6.283, d = R() * r, part = k === 'cantaro' ? w.P.cantaro({ kind: R.pick(['cantaro', 'botijo', 'lebrillo']), seed: i + seed }) : k === 'orange' ? w.P.orange() : w.P[k]({ seed: seed + i }); w.dyn(part, x + Math.cos(a) * d, z + Math.sin(a) * d, R() * 360); }
}

/** What is behind a cupboard door: a back of dark boards, two shelves and the things on them. It goes where the door goes; the inside is d deep, behind it. kind 'cubos' | 'sombreros'. */
export function alacena(w, x, z, rotDeg, { kind = 'cubos', wide = 1.1, h = 2.2, d = 0.32, y = 0, front = 0, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed * 31 + 5), M = w.M, put = (m, geo, px, py, pz, ry = 0, rx = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz - front); q.rotation.set(rx, ry, 0); g.add(q); return q; };
  put(M.madera, new THREE.BoxGeometry(wide + 0.1, h, 0.03), 0, h / 2, -d); const S = kind === 'cubos' ? [0.02, 0.86, 1.52] : [0.02, 0.62, 1.12, 1.62]; for (const s of S.slice(1)) put(M.maderaClara, new THREE.BoxGeometry(wide, 0.035, d - 0.04), 0, s, -d / 2);
  const felt = ['#1a1a1c', '#5a4632', '#c8b48a', '#38424e', '#5c1f24'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  for (const s of S) for (let i = 0, n = kind === 'cubos' ? 3 : 2; i < n; i++) { const px = (i - (n - 1) / 2) * (wide / n) + r.range(-0.02, 0.02), pz = -d / 2 + r.range(-0.01, 0.01);
    if (kind === 'cubos') { const k = r.range(0.88, 1.04), a = 0.13 * k, b = 0.1 * k, t = 0.27 * k, m = i % 3 === 1 ? M.hierro : M.maderaClara, over = s > 1 && i === 2;   // a pail: its wall, its bottom, two hoops and the handle
      const q = new THREE.Group(), add = (mt, geo, py) => { const o = new THREE.Mesh(geo, mt); o.position.y = py; q.add(o); return o; }; add(m, new THREE.LatheGeometry([[b * 0.9, 0.012], [b, 0], [a, t], [a - 0.012, t], [b - 0.012, 0.02], [0.001, 0.02]].map(v => new THREE.Vector2(...v)), 18), 0); add(m, new THREE.CylinderGeometry(b, b, 0.01, 18), 0.006); for (const [v, e] of [[0.22, 0], [0.78, 0]]) { const o = add(M.hierro, new THREE.TorusGeometry(b + (a - b) * v + 0.002, 0.006, 5, 22), t * v); o.rotation.x = Math.PI / 2; } const o = add(M.hierro, new THREE.TorusGeometry(a, 0.005, 5, 16, Math.PI), t - 0.01); o.rotation.x = 1.25; o.rotation.z = Math.PI; o.rotation.order = 'ZXY';
      q.position.set(px, s + 0.018 + (over ? t : 0), pz - front); q.rotation.set(over ? Math.PI : 0, r.range(-0.5, 0.5), 0); g.add(q); }
    else { const m = felt[r.int(0, felt.length - 1)], a = 0.15; put(m, new THREE.CylinderGeometry(a, a, 0.014, 24), px, s + 0.03, pz); put(m, new THREE.LatheGeometry([[0.001, 0.13], [0.07, 0.125], [0.082, 0.1], [0.088, 0]].map(v => new THREE.Vector2(...v)), 22), px, s + 0.034, pz); put(M.negro, new THREE.CylinderGeometry(0.0895, 0.091, 0.028, 22, 1, true), px, s + 0.052, pz); } }
  g.userData.colliders = []; return w.add(g, x, z, rotDeg, y);
}
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Where nobody may pass, something is drawn that says so: posts with two lines between them along `pts`, and the solid that goes with it. The solid is higher than the
 * posts (`tall`), so that nobody jumps over into the water. kind 'estaca': wooden stakes and rope; 'cadena': iron posts and hanging chain; 'hierro': iron posts and rails.
 * `seen` (a Set, kept by the caller) spares the second post where two stretches meet.
 */
const LINDE = { estaca: { post: 'madera', line: 'cuerda', h: 0.92, r: 0.045, q: 0.016, at: [0.8, 0.42], sag: 0.09, each: 2.6 }, cadena: { post: 'hierro', line: 'hierro', h: 0.88, r: 0.055, q: 0.018, at: [0.76], sag: 0.2, each: 2.3 }, hierro: { post: 'hierro', line: 'hierro', h: 0.95, r: 0.035, q: 0.02, at: [0.9, 0.5], sag: 0, each: 2.2 } };
export function linde(w, pts, { kind = 'estaca', y = 0, tall = 1.3, seen = new Set(), solid = true, seed = 1 } = {}) {
  const S = LINDE[kind], r = rng(seed + Math.round(Math.abs(pts[0][0] * 7 + pts[0][1] * 13)));
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / S.each)), mx = (ax + bx) / 2, mz = (az + bz) / 2, wood = [], line = [];
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, id = Math.round(x * 4) + ',' + Math.round(z * 4);
      if (!seen.has(id)) { seen.add(id); const g = new THREE.CylinderGeometry(S.r * (kind === 'estaca' ? 0.8 : 1), S.r * 1.15, S.h + 0.3, 7); if (kind === 'estaca') g.rotateX((r() - 0.5) * 0.1).rotateZ((r() - 0.5) * 0.1); wood.push(g.translate(x - mx, S.h / 2 - 0.15, z - mz)); if (kind !== 'estaca') wood.push(new THREE.SphereGeometry(S.r * 1.5, 8, 6).translate(x - mx, S.h + 0.02, z - mz)); }
      if (k < n) for (const h of S.at) { const p = t => new THREE.Vector3(x + (bx - ax) * t / n - mx, h - S.sag * 4 * t * (1 - t) * (0.8 + r() * 0.3), z + (bz - az) * t / n - mz); line.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0), ...(S.sag ? [p(0.3), p(0.7)] : []), p(1)]), S.sag ? 5 : 1, S.q, 5)); } }
    const g = new THREE.Group(); g.name = 'linde'; for (const [m, l] of [[S.post, wood], [S.line, line]]) if (l.length) g.add(new THREE.Mesh(mergeGeometries(l, false), w.M[m])); w.add(g, mx, mz, 0, y);
    if (solid) w.blocker([D + 0.1, tall, 0.2], [mx, y + tall / 2 - 0.05, mz], Math.atan2(-(bz - az), bx - ax) / RAD, { nav: false });
  }
}

/** A way that goes on in the dark and is not for anybody: an iron grille across it, W wide and H high, its foot at y, and solid as far up as `tall`. */
export function cancela(w, x, z, W, H, rotDeg = 0, { y = 0, tall = 0, nav = true } = {}) {
  const l = [], bar = (sx, sy, sz, a, b, c) => l.push(new THREE.BoxGeometry(sx, sy, sz).translate(a, b, c)), n = Math.round(W / 0.15);
  for (let i = 0; i <= n; i++) l.push(new THREE.CylinderGeometry(0.012, 0.012, H, 5, 1, true).translate(-W / 2 + W * i / n, H / 2, 0)); for (const h of [0.1, H * 0.36, H * 0.7, H - 0.12]) bar(W, 0.05, 0.022, 0, h, 0); const m = Math.max(1, Math.round(W / 1.7)); for (let i = 0; i <= m; i++) bar(0.055, H + 0.02, 0.05, -W / 2 + W * i / m, H / 2, 0);
  const g = new THREE.Group(); g.name = 'cancela'; g.add(new THREE.Mesh(mergeGeometries(l.map(q => q.index ? q.toNonIndexed() : q), false), w.M.hierro)); w.add(g, x, z, rotDeg, y); w.blocker([W, tall || H, 0.12], [x, y + (tall || H) / 2, z], rotDeg, { nav });
}

/** A painted board: w wide, h high, its painted face on z 0 and d of wood behind it. The sides and the back take the colour of the edge of the painting, so it stays one shape of one material. */
export function tabla(w, h, d = 0.05) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, 0, -d / 2), u = g.attributes.uv; g.clearGroups(); for (let i = 0; i < u.count; i++) if (i < 16 || i > 19) u.setXY(i, 0.004 + 0.006 * u.getX(i), 0.02 + 0.02 * u.getY(i)); return g;
}
