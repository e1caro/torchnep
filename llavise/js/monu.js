// Monuments of Sevilla de Abajo: arches, the palace court, the cistern, the lost gates, columns, wells, the Giralda, the sky of roots.
// All procedural. One mesh per material and builder; UVs in metres; see DESIGN.md for the conventions.
import * as THREE from 'three';
import { colours } from './juntos.js';
import { twofold, fine, half as phone, finerMonu, archSegs, arris, slab, tiles, nasrid, acanthus, wear, runMould, bow, stud as fineStud, pier as finePier, skirt, impost, foot } from './fino.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ------------------------------------------------------------------ geometry collector
class Base {
  constructor(M) { this.M = M; this.g = new Map(); this.m = new THREE.Matrix4(); this.st = []; this.col = []; this.lights = []; this.anchors = {}; }
  at(x, y, z, ry, fn) { const m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); return this.with(m, fn); }
  with(m, fn) { const o = this.m; this.m = o.clone().multiply(m); fn(this); this.m = o; return this; }
  buf(mat) { let g = this.g.get(mat); if (!g) this.g.set(mat, g = { p: [], n: [], t: [], i: [] }); return g; }
  vert(g, p, n, u, v) { const e = this.m.elements, k = g.p.length / 3;
    g.p.push(e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]);
    const x = e[0] * n.x + e[4] * n.y + e[8] * n.z, y = e[1] * n.x + e[5] * n.y + e[9] * n.z, z = e[2] * n.x + e[6] * n.y + e[10] * n.z, l = Math.hypot(x, y, z) || 1;
    g.n.push(x / l, y / l, z / l); g.t.push(u, v); return k; }
  // metres on the plane itself: u along the horizontal tangent, v up the slope
  plane(n) { if (Math.abs(n.y) > 0.95) return [V(1, 0, 0), V(0, 0, -Math.sign(n.y))]; const t = V(n.z, 0, -n.x).normalize(); return [t, n.clone().cross(t)]; }
  flat(mat, pts, idx, n) { const g = this.buf(mat), [t, b] = this.plane(n), k = pts.map(p => this.vert(g, p, n, p.dot(t), p.dot(b))); for (const i of idx) g.i.push(k[i]); }
  quad(mat, a, b, c, d) { let n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-12) n = c.clone().sub(b).cross(d.clone().sub(b)); this.flat(mat, [a, b, c, d], [0, 1, 2, 0, 2, 3], n.normalize()); }
  tri(mat, a, b, c) { this.flat(mat, [a, b, c], [0, 1, 2], b.clone().sub(a).cross(c.clone().sub(a)).normalize()); }
  // axis box: x, z centre, y bottom. skip: letters of the faces to leave out (l r d u b f)
  box(mat, x, y, z, sx, sy, sz, skip = '') { const a = x - sx / 2, b = x + sx / 2, c = y, d = y + sy, e = z - sz / 2, f = z + sz / 2, s = k => !skip.includes(k);
    if (s('f')) this.quad(mat, V(a, c, f), V(b, c, f), V(b, d, f), V(a, d, f)); if (s('b')) this.quad(mat, V(b, c, e), V(a, c, e), V(a, d, e), V(b, d, e));
    if (s('l')) this.quad(mat, V(a, c, e), V(a, c, f), V(a, d, f), V(a, d, e)); if (s('r')) this.quad(mat, V(b, c, f), V(b, c, e), V(b, d, e), V(b, d, f));
    if (s('u')) this.quad(mat, V(a, d, f), V(b, d, f), V(b, d, e), V(a, d, e)); if (s('d')) this.quad(mat, V(a, c, e), V(b, c, e), V(b, c, f), V(a, c, f)); }
  // flat polygon in XY at depth z; pts counter-clockwise seen from +Z
  poly(mat, pts, z = 0, face = 1, holes = []) { const P = pts.map(p => new THREE.Vector2(...p)), H = holes.map(h => h.map(p => new THREE.Vector2(...p)));
    const f = THREE.ShapeUtils.triangulateShape(P, H), all = P.concat(...H).map(p => V(p.x, p.y, z)), idx = [];
    for (const t of f) { const [a, b, c] = t.map(i => all[i]), s = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); idx.push(...(s * face > 0 ? t : [t[0], t[2], t[1]])); }
    this.flat(mat, all, idx, V(0, 0, face)); }
  // horizontal polygon with holes; pts are [x, z]
  floor(mat, pts, y, holes = [], face = 1) { const r = p => p.map(([x, z]) => [x, -z]); this.with(new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, y, 0), () => this.poly(mat, r(pts), 0, face, holes.map(r))); }
  // smooth surface from pts[i][j]; faces along di x dj
  grid(mat, P, { closed = false, flip = false, u0 = 0 } = {}) { const g = this.buf(mat), I = P.length, J = P[0].length, k = [], U = [0], W = [0];
    for (let i = 1; i < I; i++) { let s = 0; for (let j = 0; j < J; j++) s = Math.max(s, P[i][j].distanceTo(P[i - 1][j])); U[i] = U[i - 1] + s; }
    for (let j = 1; j < J; j++) W[j] = W[j - 1] + P[0][j].distanceTo(P[0][j - 1]);
    const di = (i, j) => (closed ? P[i === I - 1 ? 1 : i + 1][j] : P[Math.min(I - 1, i + 1)][j]).clone().sub(closed ? P[i === 0 ? I - 2 : i - 1][j] : P[Math.max(0, i - 1)][j]);
    for (let i = 0; i < I; i++) { k[i] = []; for (let j = 0; j < J; j++) {
      let a = di(i, j); if (a.lengthSq() < 1e-10) a = di(i, j ? j - 1 : j + 1);
      const n = a.cross(P[i][Math.min(J - 1, j + 1)].clone().sub(P[i][Math.max(0, j - 1)])).normalize(); if (flip) n.negate();
      k[i][j] = this.vert(g, P[i][j], n, u0 + U[i], P[0][0].y + W[j]); } }
    const D = (a, b) => a.distanceToSquared(b) < 1e-10;
    for (let i = 0; i < I - 1; i++) for (let j = 0; j < J - 1; j++) { const a = k[i][j], b = k[i + 1][j], c = k[i + 1][j + 1], d = k[i][j + 1];
      if (!D(P[i][j], P[i + 1][j])) flip ? g.i.push(a, c, b) : g.i.push(a, b, c); if (!D(P[i][j + 1], P[i + 1][j + 1])) flip ? g.i.push(a, d, c) : g.i.push(a, c, d); } }
  // side walls of a counter-clockwise outline from z0 (back) to z1 (front)
  edge(mat, pts, z0, z1) { this.grid(mat, pts.map(p => [V(p[0], p[1], z0), V(p[0], p[1], z1)])); }
  edges(mat, pts, z0, z1, close) { const n = pts.length; for (let i = 0; i < n - (close ? 0 : 1); i++) this.edge(mat, [pts[i], pts[(i + 1) % n]], z0, z1); }
  // a ready geometry (M.piezas) of another sheet, scaled by s
  piece(mat, q, x = 0, y = 0, z = 0, s = 1) { const g = this.buf(mat), P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, k = g.p.length / 3; for (let i = 0; i < P.count; i++) this.vert(g, V(P.getX(i) * s + x, P.getY(i) * s + y, P.getZ(i) * s + z), V(N.getX(i), N.getY(i), N.getZ(i)), U.getX(i), U.getY(i)); for (const i of q.index.array) g.i.push(k + i); }
  // turned shape: groups of rows [radius, y, squareness]; each group is smooth, breaks between groups are sharp
  loft(mat, groups, seg = 12, x = 0, z = 0, ez = 1) { const off = seg % 8 === 4 ? PI / seg : 0;
    for (const rows of groups) this.grid(mat, range(seg + 1, i => { const a = -(i / seg * PI * 2 + off), c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s));
      return rows.map(([r, y, sq = 0]) => { const k = r * (1 + (q - 1) * sq); return V(x + c * k, y, z + s * k * ez); }); }), { closed: true }); }
  // tapered tube along a path
  tube(mat, path, rad, sides = 5) { const n = path.length, T = path.map((p, i) => path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize());
    let N = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0); const R = [];
    for (let i = 0; i < n; i++) { N = N.clone().addScaledVector(T[i], -N.dot(T[i])).normalize(); const Bn = T[i].clone().cross(N), r = typeof rad === 'function' ? rad(i / (n - 1)) : rad;
      R.push(range(sides + 1, k => { const a = k / sides * PI * 2; return path[i].clone().addScaledVector(N, Math.cos(a) * r).addScaledVector(Bn, Math.sin(a) * r); })); }
    this.grid(mat, range(sides + 1, k => R.map(r => r[k])), { closed: true }); }
  // a moulded rib: path in a vertical plane, side = horizontal vector across it, profile = [[across, down], ...]
  sweep(mat, path, side, prof) { const n = path.length, N = path.map((p, i) => path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize().cross(side));
    for (let k = 0; k < prof.length - 1; k++) this.grid(mat, path.map((p, i) => [prof[k], prof[k + 1]].map(q => p.clone().addScaledVector(side, q[0]).addScaledVector(N[i], q[1])))); }
  // raised ridge line on a wall facing +Z (stucco tracery, mouldings): 4 triangles a segment, 2 when flat
  ribbon(mat, pts, w, rel, z, flat) { const n = pts.length, N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const L = (o, zz) => pts.map((p, i) => V(p[0] + N[i][0] * o, p[1] + N[i][1] * o, zz)), g = this.buf(mat), K = l => l.map((p, i) => [p, N[i]]);
    const strip = (a, b, tilt) => { const k = a.map((p, i) => [p, b[i]].map(q => this.vert(g, q, V(N[i][0] * tilt, N[i][1] * tilt, 1), q.x, q.y))); for (let i = 0; i < n - 1; i++) g.i.push(k[i][0], k[i + 1][1], k[i][1], k[i][0], k[i + 1][0], k[i + 1][1]); };
    if (flat) return strip(L(-w / 2, z + rel), L(w / 2, z + rel), 0);
    const s = 2.2 * rel / w; strip(L(-w / 2, z), L(0, z + rel), -s); strip(L(0, z + rel), L(w / 2, z), s); }
  solid(x, y, z, sx, sy, sz) { const p = V(x, y + sy / 2, z).applyMatrix4(this.m), e = this.m.elements, r = Math.atan2(e[8], e[0]); const q = Math.abs(Math.sin(r)) > 0.999;
    this.col.push({ type: 'box', size: q ? [sz, sy, sx] : [sx, sy, sz], pos: [p.x, p.y, p.z], rotY: q || Math.abs(Math.sin(r)) < 1e-3 ? 0 : r }); }
  /** Something round: four boxes across each other make an octagon, so that no corner of the solid stands out in the air. */
  round(x, y, z, r, h) { for (let i = 0; i < 4; i++) this.with(new THREE.Matrix4().makeRotationY(i * Math.PI / 4).setPosition(x, y, z), () => this.solid(0, 0, 0, r * 1.9, h, r * 0.79)); }
  lamp(x, y, z, o = {}) { const p = V(x, y, z).applyMatrix4(this.m); this.lights.push({ pos: [p.x, p.y, p.z], color: 0xffb45e, intensity: 1, range: 9, ...o }); }
  mark(name, x, y, z) { this.anchors[name] = V(x, y, z).applyMatrix4(this.m).toArray(); }
  done(name) { const G = new THREE.Group(); G.name = name;
    for (const [mat, g] of this.g) { if (!g.i.length) continue; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.t, 2)); if (colours(this.M[mat])) b.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.p.length).fill(1), 3)); b.setIndex(g.i);
      const m = new THREE.Mesh(b, this.M[mat]); m.name = `${name}_${mat}`; m.castShadow = m.receiveShadow = true; G.add(m); }
    Object.assign(G.userData, { colliders: this.col, lights: this.lights, anchors: this.anchors }); return G; }
}

let Fino; function B(M) { return fine() ? new (Fino ??= finerMonu(Base))(M) : new Base(M); }   // on high and ultra the same calls draw finer shapes

// ------------------------------------------------------------------ arch curves (springing at y = 0, left to right)
function curve(kind, span, { segs = 28, lobes = 9, lobeSegs = 5, rise } = {}) {
  const a = span / 2, fino = fine() && !phone(); if (fino) segs = archSegs(segs, span);
  if (kind === 'horseshoe') { const r = a * 1.13, cy = Math.sqrt(r * r - a * a), s0 = Math.asin(cy / r);
    const off = (m, n = segs) => range(n + 1, i => { const t = PI + s0 - i / n * (PI + 2 * s0); return [Math.cos(t) * (r + m), cy + Math.sin(t) * (r + m)]; });
    return { pieces: [off(0)], rise: cy + r, off, inside: (x, y, m = 0) => Math.hypot(x, y - cy) < r + m }; }
  if (kind === 'pointed' || kind === 'round') { const H = kind === 'round' ? a : (rise || a * 1.22), R = (H * H + a * a) / (2 * a), c = R - a;
    const off = (m, n = segs) => { const h = Math.ceil(n / 2), q = Math.acos(c / (R + m)), right = range(h + 1, i => { const t = q * (1 - i / h); return [Math.cos(t) * (R + m) - c, Math.sin(t) * (R + m)]; }); right[0][0] = Math.max(0, right[0][0]); return right.map(([x, y]) => [-x, y]).reverse().concat(right.slice(1)); };
    return { pieces: kind === 'round' ? [off(0)] : [off(0).slice(0, Math.ceil(segs / 2) + 1), off(0).slice(Math.ceil(segs / 2))], rise: H, off, inside: (x, y, m = 0) => y < 0 ? Math.abs(x) < a + m : Math.hypot(Math.abs(x) + c, y) < R + m }; }
  // polylobed: cusps on a slightly pointed arch, a deep circular lobe between each two
  let sag = 0.1, base; for (let k = 0; k < 4; k++) { base = curve('pointed', span - 2 * sag, { segs: 120, rise: (a - sag) * 1.14 }); const p = base.off(0); let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); sag = L / lobes * 0.36; }
  const p = base.off(0), s = [0]; for (let i = 1; i < p.length; i++) s[i] = s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const cusp = range(lobes + 1, k => { const t = s[s.length - 1] * k / lobes; let i = 1; while (i < s.length - 1 && s[i] < t) i++; const f = (t - s[i - 1]) / (s[i] - s[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]; });
  let top = 0; const pieces = range(lobes, k => { const [x0, y0] = cusp[k], [x1, y1] = cusp[k + 1], ch = Math.hypot(x1 - x0, y1 - y0), h = ch * 0.4, r = (h * h + ch * ch / 4) / (2 * h), nx = -(y1 - y0) / ch, ny = (x1 - x0) / ch, cx = (x0 + x1) / 2 + nx * (h - r), cy = (y0 + y1) / 2 + ny * (h - r), A = Math.asin(Math.min(1, ch / 2 / r)), half = h > r ? PI - A : A;
    return range(lobeSegs + 1, i => { const t = -half + 2 * half * i / lobeSegs, x = cx + nx * Math.cos(t) * r + (x1 - x0) / ch * Math.sin(t) * r, y = cy + ny * Math.cos(t) * r + (y1 - y0) / ch * Math.sin(t) * r; top = Math.max(top, y); return [x, Math.max(0, y)]; }); });
  if (fino) { const n = lobeSegs * 2; pieces.forEach((q, k) => { const [x0, y0] = cusp[k], [x1, y1] = cusp[k + 1], ch = Math.hypot(x1 - x0, y1 - y0), h = ch * 0.4, r = (h * h + ch * ch / 4) / (2 * h), tx = (x1 - x0) / ch, ty = (y1 - y0) / ch, cx = (x0 + x1) / 2 - ty * (h - r), cy = (y0 + y1) / 2 + tx * (h - r), A = Math.asin(Math.min(1, ch / 2 / r)), half = h > r ? PI - A : A; pieces[k] = range(n + 1, i => { const t = -half + 2 * half * i / n; return [cx - ty * Math.cos(t) * r + tx * Math.sin(t) * r, Math.max(0, cy + tx * Math.cos(t) * r + ty * Math.sin(t) * r)]; }); }); }   // rounder lobes, the same height
  const d = sag * 1.12; return { pieces, rise: top, off: (m, n = segs) => base.off(m + d, n), inside: (x, y, m = 0) => base.inside(x, y, m + d) };
}
const join = pieces => pieces.reduce((a, p) => a.concat(a.length ? p.slice(1) : p), []);
const lift = (pts, y, x = 0) => pts.map(p => [p[0] + x, p[1] + y]);

// the carved net of Almohad stucco: two families of ogee lines
function sebka(b, mat, x0, x1, y0, y1, z, { cw = 0.44, ch = 0.66, w = 0.055, rel = 0.03, segs = 3, keep = () => true, flat = false } = {}) {
  if (b.fino && !flat && b.near(y0, x0, z)) segs *= 2;
  const nx = Math.max(1, Math.round((x1 - x0) / cw)), ny = Math.max(1, Math.round((y1 - y0) / ch)); cw = (x1 - x0) / nx; ch = (y1 - y0) / ny;
  for (let j = 0; j < ny * 2; j++) for (let i = 0; i <= nx * 2; i++) { if ((i + j) % 2) continue;
    for (const s of [-1, 1]) { if (i + s < 0 || i + s > nx * 2) continue;
      const pts = range(segs + 1, k => { const t = k / segs, o = segs > 1 ? Math.sin(t * PI * 2) * 0.1 : 0; return [x0 + (i + s * (t + o)) * cw / 2, y0 + (j + t - o * 0.4) * ch / 2]; });
      let run = []; const flush = () => { if (run.length > 1) b.ribbon(mat, run, w, rel, z, flat); run = []; };
      let last = null, was = false; const meet = (p, q) => { let a = p, c = q; for (let i = 0; i < 7; i++) { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; keep(m[0], m[1]) ? a = m : c = m; } return a; }; // a cut line runs right up to the moulding
      for (const p of pts) { const ok = keep(p[0], p[1]); if (ok) { if (last && !was) run.push(meet(p, last)); run.push(p); } else { if (was) run.push(meet(last, p)); flush(); } last = p; was = ok; } flush(); } } }

// wedge stones round an arch, every second one proud of the wall
function voussoirs(b, matA, matB, c, y, z, { n = 15, t = 0.34, rel = 0.035, per = 2, x = 0 } = {}) {
  const worn = b.fino && b.near(y, x, z); if (worn) per *= 2;
  const inn = lift(c.off(0, n * per), y, x), out = lift(c.off(t, n * per), y, x), N = Math.floor((inn.length - 1) / per);
  for (let k = 0; k < N; k++) { const a = inn.slice(k * per, k * per + per + 1), o = out.slice(k * per, k * per + per + 1), odd = k % 2 === 0, zz = z + (odd ? rel : rel * 0.35), ring = a.concat(o.slice().reverse()); if (worn) { slab(b, odd ? matA : matB, ring, z, zz, wear(odd ? matA : matB)); continue; }
    b.poly(odd ? matA : matB, ring, zz, 1); if (odd) b.edges(matA, ring, z, zz, true); else b.edge(matB, a, z, zz); } }

// plain stone archivolt: stepped proud rings, [[from, to, relief], ...]
const archivolt = (b, mat, c, y, z, steps) => { for (const [t0, t1, rel] of steps) { const i = lift(c.off(t0), y), o = lift(c.off(t1), y).reverse(), ring = i.concat(o); if (b.fino && b.near(y, 0, z)) { slab(b, mat, ring, z, z + rel); continue; } b.poly(mat, ring, z + rel, 1); if (!t0) b.edge(mat, i, z, z + rel); b.edge(mat, o, z, z + rel); b.edges(mat, [i[i.length - 1], o[0]], z, z + rel); b.edges(mat, [o[o.length - 1], i[0]], z, z + rel); } };

// a wall panel with an arched opening: front, back, intrados. x0..x1 wide, from y0 to y1
function archPanel(b, mat, x0, x1, y0, y1, c, cx, spring, zb, zf, { holes = [], back = true, front = true, soffit = mat, foot = null } = {}) {
  const arc = lift(join(c.pieces), spring, cx), L = arc[0], R = arc[arc.length - 1]; let ring;
  if (foot === null) ring = [[x0, y0], [L[0], y0], ...(spring > y0 + 1e-4 ? arc : arc.slice(1, -1)), [R[0], y0], [x1, y0], [x1, y1], [x0, y1]]; else ring = [[x0, y0], [cx - foot, y0], ...(spring > y0 + 1e-4 ? [[cx - foot, spring]] : []), ...(Math.abs(L[0] - cx + foot) < 1e-3 ? arc.slice(1, -1) : arc), ...(spring > y0 + 1e-4 ? [[cx + foot, spring]] : []), [cx + foot, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (b.fino && foot === null && b.near(y0, cx, zf)) { const A = arris(b, mat, [[L[0], y0], ...arc, [R[0], y0]], front ? zf : null, back ? zb : null), out = [[x0, y0], ...A.out, [x1, y0], [x1, y1], [x0, y1]]; if (front) b.poly(mat, out, zf, 1, holes); if (back) b.poly(mat, out, zb, -1); if (front) zf -= A.r; if (back) zb += A.r; }   // the edge of the opening is worn round
  else { if (front) b.poly(mat, ring, zf, 1, holes); if (back) b.poly(mat, ring, zb, -1); }
  for (const p of c.pieces) b.edge(soffit, lift(p, spring, cx), zb, zf);
  const f = foot ?? (R[0] - cx); if (spring > y0 + 1e-4) { b.edge(soffit, [[cx - f, y0], [cx - f, spring]], zb, zf); b.edge(soffit, [[cx + f, spring], [cx + f, y0]], zb, zf); }
  if (f - (cx - L[0]) > 1e-3) { b.edge(soffit, [[cx - f, spring], L], zb, zf); b.edge(soffit, [R, [cx + f, spring]], zb, zf); }
  return ring; }

// arched recess in a wall facing +Z. Returns its outline, to be passed as a hole to the wall's poly
function recess(b, mat, cx, y0, w, h, depth, z, kind = 'round', { segs = 14, floor = mat, back = mat } = {}) {
  const c = curve(kind, w, { segs }), sp = y0 + h - c.rise, arc = lift(join(c.pieces), sp, cx), ring = [[cx - w / 2, y0], ...arc, [cx + w / 2, y0]]; let out = ring; const z1 = z; if (b.fino && b.near(y0, cx, z)) { const A = arris(b, mat, ring, z, null, true); out = A.out; z -= A.r; }
  for (const p of c.pieces) b.edge(mat, lift(p, sp, cx), z - depth, z); b.edge(mat, [[cx - w / 2, y0], [cx - w / 2, sp]], z - depth, z); b.edge(mat, [[cx + w / 2, sp], [cx + w / 2, y0]], z - depth, z); b.edge(floor, [[cx + w / 2, y0], [cx - w / 2, y0]], z - depth, z);
  b.poly(back, ring, z1 - depth, 1); return out; }

// ------------------------------------------------------------------ columns
// draws a column from y to y + h (h includes base and capital). lod 0 full, 1 light, 2 far
function column(b, x, z, y, h, r, { kind = 'nasrid', mat = 'marmol', lod = 0, seg = 12, plinth = true } = {}) { const near = b.fino ? b.near(y + h * 0.7, x, z) : 0; if (near && lod === 1) lod = 0;
  if (kind === 'pier') { if (near) return finePier(b, mat, x, z, y, h, r); b.box(mat, x, y, z, r * 3.1, r * 1.1, r * 3.1, 'd'); b.box(mat, x, y + r * 1.1, z, r * 2.6, h - r * 2.4, r * 2.6, 'du'); b.box(mat, x, y + h - r * 1.3, z, r * 2.9, r * 0.5, r * 2.9, 'u'); b.box(mat, x, y + h - r * 0.8, z, r * 3.3, r * 0.8, r * 3.3); return; }
  const Y = k => y + k; let G;
  if (kind === 'roman') { const cap = r * 2.5, b0 = r * 0.55; b.box(mat, x, y, z, r * 2.9, b0, r * 2.9, 'd');
    G = [[[r * 1.4, Y(b0)], [r * 1.46, Y(b0 + r * 0.16)], [r * 1.34, Y(b0 + r * 0.3)]], [[r * 1.16, Y(b0 + r * 0.42)], [r * 1.26, Y(b0 + r * 0.54)], [r * 1.12, Y(b0 + r * 0.66)]], [[r * 1.04, Y(b0 + r * 0.66)], [r, Y(b0 + r)], [r * 0.985, y + h * 0.38], [r * 0.86, y + h - cap - r * 0.16]], [[r * 0.98, y + h - cap - r * 0.16], [r * 0.98, y + h - cap]], [[r * 0.88, y + h - cap], [r * 0.98, y + h - cap + r * 0.7], [r * 1.22, y + h - cap + r * 0.98]], [[r * 0.96, y + h - cap + r * 0.9], [r * 1.06, y + h - cap + r * 1.5, 0.2], [r * 1.36, y + h - r * 0.42, 0.7]]];
    b.loft(mat, G, seg, x, z); b.box(mat, x, y + h - r * 0.42, z, r * 2.9, r * 0.42, r * 2.9); if (near) return acanthus(b, mat, x, y + h - cap, z, r, cap);
    if (!lod) for (let i = 0; i < 8; i++) { const a = i * PI / 4, up = i % 2; b.at(x + Math.sin(a) * r * 0.9, y + h - cap, z + Math.cos(a) * r * 0.9, a, () => { const l = up ? r * 1.95 : r * 1.1, w = r * 0.38, z0 = r * (up ? 0.12 : 0.1), z1 = r * (up ? 0.34 : 0.2), z2 = r * (up ? 0.7 : 0.36);
      b.quad(mat, V(-w, 0, z0 * 0.6), V(w, 0, z0 * 0.6), V(w * 0.9, l * 0.75, z1), V(-w * 0.9, l * 0.75, z1)); b.quad(mat, V(-w * 0.9, l * 0.75, z1), V(w * 0.9, l * 0.75, z1), V(w * 0.45, l, z2), V(-w * 0.45, l, z2)); b.quad(mat, V(-w * 0.45, l, z2), V(w * 0.45, l, z2), V(w * 0.3, l * 0.84, z2 + r * 0.07), V(-w * 0.3, l * 0.84, z2 + r * 0.07)); b.quad(mat, V(-w * 0.45, l, z2), V(-w * 0.45, l, 0), V(w * 0.45, l, 0), V(w * 0.45, l, z2)); }); } return; }
  // nasrid: cylindrical lower capital, cubic upper, a stack of thin collars, slender shaft
  const cap = r * 3.0, p = plinth ? r * 0.55 : 0, c0 = y + h - cap; if (plinth) b.box(mat, x, y, z, r * 2.8, p, r * 2.8, 'd');
  if (lod === 2) { b.loft(mat, [[[r * 1.25, Y(p)], [r, Y(p + r * 0.7)], [r * 0.88, c0]], [[r * 1.02, c0], [r * 1.42, c0 + cap * 0.86, 0.9]]], 8, x, z); b.box(mat, x, c0 + cap * 0.86, z, r * 3.1, cap * 0.14, r * 3.1); return; }
  if (lod === 1) { b.loft(mat, [[[r * 1.4, Y(p)], [r * 1.12, Y(p + r * 0.62)]], [[r, Y(p + r * 0.62)], [r * 0.9, c0 - r * 0.32]], [[r * 1.06, c0 - r * 0.32], [r * 1.06, c0]], [[r * 0.98, c0], [r * 1.04, c0 + cap * 0.4]], [[r * 1.0, c0 + cap * 0.4, 0.8], [r * 1.24, c0 + cap * 0.5, 1], [r * 1.46, c0 + cap * 0.84, 1]]], seg, x, z); b.box(mat, x, c0 + cap * 0.84, z, r * 3.2, cap * 0.16, r * 3.2); return; }
  G = [[[r * 1.36, Y(p)], [r * 1.38, Y(p + r * 0.28)], [r * 1.12, Y(p + r * 0.62)]], [[r * 1.02, Y(p + r * 0.62)], [r * 0.9, c0 - r * (lod ? 0.35 : 1.1)]]];
  if (!lod) G.push([[r * 0.98, c0 - r * 1.1], [r * 0.98, c0 - r * 0.95]], [[r * 0.9, c0 - r * 0.95], [r * 0.9, c0 - r * 0.7]], [[r * 0.98, c0 - r * 0.7], [r * 0.98, c0 - r * 0.55]], [[r * 0.89, c0 - r * 0.55], [r * 0.89, c0 - r * 0.3]]);
  if (near) { G.push([[r * 1.06, c0 - r * 0.32], [r * 1.06, c0], [r * 0.9, c0]]); b.loft(mat, G, seg, x, z); nasrid(b, mat, x, c0, z, r, cap * 0.845); b.box(mat, x, c0 + cap * 0.84, z, r * 3.2, cap * 0.16, r * 3.2); return; }
  G.push([[r * 1.06, c0 - r * 0.32], [r * 1.06, c0]], [[r * 0.95, c0], [r * 1.04, c0 + cap * 0.3, 0.1], [r * 1.2, c0 + cap * 0.42, 0.35]], [[r * 1.12, c0 + cap * 0.42, 0.8], [r * 1.24, c0 + cap * 0.62, 0.95], [r * 1.46, c0 + cap * 0.84, 1]]);
  b.loft(mat, G, seg, x, z); b.box(mat, x, c0 + cap * 0.84, z, r * 3.2, cap * 0.16, r * 3.2); }

const merlon = (b, mat, x, y, z, s = 0.62, h = 0.78, capMat = mat, lod = 0) => { const least = b.least; if (b.fino && !lod) b.least = 1; b.box(mat, x, y, z, s, h, s, lod ? 'du' : 'd'); const c = s * (lod ? 1 : 1.2) / 2, t = y + h + (lod ? 0 : 0.09); if (!lod) b.box(capMat, x, y + h, z, c * 2, 0.09, c * 2, 'u'); if (b.fino) b.least = least;
  const A = V(x, t + s * 0.72, z), q = [V(x - c, t, z + c), V(x + c, t, z + c), V(x + c, t, z - c), V(x - c, t, z - c)]; for (let i = 0; i < 4; i++) b.tri(capMat, q[i], q[(i + 1) % 4], A); };
// a row of merlons from x0 to x1
const crenels = (b, mat, x0, x1, y, z, o = {}) => { const { s = 0.62, h = 0.78, gap = 0.55, cap = mat, lod = 0 } = o, n = Math.max(2, Math.round((x1 - x0 + gap) / (s + gap))); for (let i = 0; i < n; i++) merlon(b, mat, x0 + s / 2 + (x1 - x0 - s) * i / (n - 1), y, z, s, h, cap, lod); };
const ringZ = (b, mat, x, y, z, R, r, n = 12, sides = 4) => b.tube(mat, range(n + 1, i => V(x + Math.sin(i / n * PI * 2) * R, y - Math.cos(i / n * PI * 2) * R, z)), r, sides);
// a tiled eave: x0..x1 along X, high edge at (yh, zh), low edge at (yl, zl); rolls of tile every 0.27 m
function eave(b, x0, x1, yh, zh, yl, zl, { mitre0 = 0, mitre1 = 0, pitch = 0.27 } = {}) { const n = Math.round((x1 - x0) / pitch), L = x1 - x0;
  // mitre: how far the low edge is shortened at that end (inner corners of a court)
  if (b.fino && !phone()) { b.quad('teja', V(x0 + mitre0, yl + 0.015, zl), V(x1 - mitre1, yl + 0.015, zl), V(x1, yh + 0.015, zh), V(x0, yh + 0.015, zh)); const l = Math.hypot(yh - yl, zh - zl), cut = mitre0 || mitre1 ? x => Math.min(mitre0 ? (x - x0) / mitre0 * l : 1e9, mitre1 ? (x1 - x) / mitre1 * l : 1e9) : null; tiles(b, x0, x1, [yh + 0.02, zh], [yl + 0.02, zl], pitch, 'cal', cut); return; }
  b.grid('teja', range(n * 2 + 1, i => { const t = i / (n * 2), up = i % 2 ? 0.1 : 0; return [V(x0 + mitre0 + (L - mitre0 - mitre1) * t, yl + up, zl), V(x0 + L * t, yh + up, zh)]; })); }

// a gallery front along X, looking to +Z, centred on z = 0. widths: bay widths
const roundel = b => { b.loft('cal', [[[0.24, 0], [0.235, 0.05]], [[0.235, 0.05], [0.18, 0.02]]], 12); b.loft('cal', [[[0.15, 0], [0.13, 0.05], [0, 0.07]]], 8); };
function gallery(b, widths, o) { const { spring, top, depth = 0.5, kind = 'polylobed', mat = 'yeso', pair = true, r = 0.115, colMat = 'marmol', lod = 1, net = true, ends = [true, true], lobes = 9, lobeSegs = 4, segs = 24, colKind = 'nasrid' } = o;
  const W = widths.reduce((a, c) => a + c, 0), gap = r * 1.45, imp = pair ? gap * 2 + r * 3.3 : r * 3.6, xs = [-W / 2]; for (const w of widths) xs.push(xs[xs.length - 1] + w);
  const impH = 0.2, zf = depth / 2;
  widths.forEach((w, i) => { const cx = xs[i] + w / 2, clear = w - imp, c = curve(kind, clear, { lobes, lobeSegs, segs, rise: clear * 0.58 });
    archPanel(b, mat, xs[i], xs[i + 1], spring, top, c, cx, spring, -zf, zf);
    if (kind === 'polylobed') { b.ribbon('cal', lift(c.off(0.06, 18), spring, cx), 0.1, 0.05, zf); }
    else voussoirs(b, kind === 'horseshoe' ? 'almagra' : mat, mat, c, spring, zf, { t: 0.28, n: 13 });
    if (net === true) sebka(b, 'cal', cx - w / 2 + 0.08, cx + w / 2 - 0.08, spring + 0.1, top - 0.4, zf, { cw: 1.0, ch: 1.42, segs: 3, w: 0.075, keep: (x, y) => !c.inside(x - cx, y - spring, 0.07) }); });
  xs.forEach((x, i) => { if ((i === 0 && !ends[0]) || (i === widths.length && !ends[1])) return;
    const hC = spring - impH, pl = 0.12; b.box(colMat, x, 0, 0, imp + 0.06, pl, r * 3.4, 'd');
    for (const s of pair ? [-1, 1] : [0]) column(b, x + s * gap, 0, pl, hC - pl, r, { mat: colMat, lod, plinth: false, kind: colKind });
    b.box(mat, x, hC, 0, imp + 0.02, impH, depth + 0.05);
    if (net === 'roundel' && i > 0 && i < widths.length) b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, top - 0.78, zf), () => roundel(b)); if (net === true) b.box(mat, x, spring + 0.02, zf + 0.02, 0.17, top - spring - 0.4, 0.05, 'dub'); });
  if (net) { b.box('azulejoA', 0, top - 0.3, zf + 0.012, W, 0.2, 0.03, 'budlr'); b.box(mat, 0, top - 0.4, zf + 0.03, W, 0.09, 0.07, 'blr'); }
  return { xs, imp }; }

// a seated or standing draped stone figure about 1 m tall at scale 1, for column tops, belfries
function figure(b, mat, x, y, z, s, kind, seg = 8, ry = 0) { b.with(new THREE.Matrix4().makeRotationY(ry).scale(V(s, s, s)).setPosition(x, y, z), () => {
  const hero = kind === 'hercules', far = kind === 'giraldillo';
  if (hero) { for (const k of [-1, 1]) b.tube(mat, [V(k * 0.07, 0, k * 0.05), V(k * 0.085, 0.24, k * 0.04 + 0.02), V(k * 0.055, 0.5, 0)], t => 0.045 + t * 0.035, 6); b.loft(mat, [[[0.12, 0.44], [0.135, 0.52], [0.115, 0.6], [0.155, 0.74], [0.15, 0.8], [0.05, 0.85], [0.045, 0.88]]], seg, 0, 0, 0.72); b.tube(mat, [V(-0.12, 0.8, -0.05), V(-0.13, 0.5, -0.12), V(-0.12, 0.18, -0.14)], t => 0.07 - t * 0.03, 5); }
  else b.loft(mat, [[[0.19, 0], [0.17, 0.12], [0.135, 0.4], [0.115, 0.56], [0.135, 0.68], [0.15, 0.78], [0.05, 0.85], [0.045, 0.88]]], seg, 0, 0, 0.8);
  b.loft(mat, [[[0.02, 0.86], [0.062, 0.9], [0.068, 0.95], [0.045, 1.01], [0, 1.03]]], 8, 0, 0.01);
  if (hero) { b.tube(mat, [V(-0.15, 0.78, 0), V(-0.24, 0.6, 0.02), V(-0.2, 0.44, 0.08)], 0.034, 5); b.tube(mat, [V(-0.2, 0.5, 0.09), V(-0.22, 0.24, 0.1), V(-0.23, 0.0, 0.1)], t => 0.022 + t * 0.045, 6); b.tube(mat, [V(0.15, 0.78, 0), V(0.23, 0.62, -0.02), V(0.13, 0.52, 0.08)], 0.034, 5); }
  else if (far) { b.tube(mat, [V(0.14, 0.77, 0), V(0.24, 0.66, 0.05), V(0.28, 0.78, 0.08)], 0.03, 4); b.tube(mat, [V(0.27, 0.6, 0.08), V(0.3, 1.0, 0.08), V(0.24, 1.28, 0.08)], t => 0.02 + 0.05 * Math.sin(t * PI), 4); b.tube(mat, [V(-0.14, 0.77, 0), V(-0.26, 0.6, 0.05)], 0.03, 4); b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(-0.28, 0.56, 0.06), () => b.loft(mat, [[[0.17, 0], [0.12, 0.04], [0, 0.06]], [[0, -0.01], [0.17, 0]]], 8)); }
  else { b.tube(mat, [V(-0.14, 0.78, 0), V(-0.2, 0.6, 0.05), V(-0.08, 0.52, 0.14)], 0.035, 5); b.tube(mat, [V(0.14, 0.78, 0), V(0.27, 0.72, 0.1), V(0.33, 0.86, 0.17)], 0.033, 5); b.tube(mat, [V(-0.13, 0.82, 0.05), V(0.02, 0.62, 0.13), V(0.14, 0.42, 0.08), V(0.1, 0.1, 0.12)], t => 0.05 - t * 0.02, 5);
    b.with(new THREE.Matrix4().makeRotationX(-0.25).setPosition(0, 0.97, 0.01), () => b.tube(mat, range(9, i => V(Math.sin(i / 8 * PI * 2) * 0.068, 0, Math.cos(i / 8 * PI * 2) * 0.072)), 0.016, 4)); } }); }

export function makeMonu(M) {
  const U = {};

  // ---------------------------------------------------------------- arch, arcade, column
  U.arch = ({ span = 3, h = 4.2, depth = 0.6, kind = 'horseshoe', mat = 'yeso', alfiz = true, columns = true } = {}) => { const b = new B(M);
    const c = curve(kind, span, { segs: 26, lobes: span > 3.4 ? 11 : 9, lobeSegs: 6 }), sp = h - c.rise, side = kind === 'horseshoe' ? 0.8 : 0.66, X = span / 2 + side, zf = depth / 2, top = h + 0.72, r = 0.125, plain = !/yeso|cal/.test(mat);
    archPanel(b, mat, -X, X, sp, top, c, 0, sp, -zf, zf); b.edge(mat, [[X, sp], [X, top]], -zf, zf); b.edge(mat, [[-X, top], [-X, sp]], -zf, zf); b.edge(mat, [[X, top], [-X, top]], -zf, zf);
    if (kind === 'polylobed') { for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : PI, () => b.ribbon('cal', lift(c.off(0.07, 20), sp), 0.1, 0.05, zf)); for (const q of [-1, 1]) b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(q * (X - 0.5), top - 0.68, zf), () => { roundel(b); }); }
    else voussoirs(b, plain ? mat : 'almagra', plain ? mat : 'cal', c, sp, zf, { n: 15, t: 0.36 });
    if (alfiz) { const t = 0.13, z = zf + 0.03; b.box(mat, 0, top - 0.32, z, X * 2 - 0.04, 0.06, 0.06, 'b'); b.box(plain ? mat : 'azulejoA', 0, top - 0.24, zf + 0.012, X * 2 - 0.04, 0.16, 0.03, 'bud'); for (const s of [-1, 1]) b.box(mat, s * (X - t / 2 - 0.02), sp + 0.02, z, t, top - 0.34 - sp, 0.06, 'b'); }
    b.box(mat, 0, top, 0, X * 2 + 0.12, 0.1, depth + 0.14);
    for (const s of [-1, 1]) { const x = s * (span / 2 + side / 2);
      if (columns) { b.box(mat, x - s * 0.02, sp - 0.18, 0, side + 0.04, 0.18, depth + 0.06); column(b, s * (span / 2 + 0.17), 0, 0, sp - 0.18, r, { lod: 1 }); b.box(mat, s * (X - 0.12), 0, 0, 0.24, sp - 0.18, depth, 'ud'); b.solid(x, 0, 0, side, sp, depth); }
      else { b.box(mat, x, 0, 0, side, sp - 0.16, depth, 'ud'); b.box(mat, x, sp - 0.16, 0, side + 0.1, 0.16, depth + 0.1); b.box(mat, x, 0, 0, side + 0.08, 0.35, depth + 0.08, 'd'); b.solid(x, 0, 0, side, sp, depth); } }
    b.solid(0, h, 0, X * 2, top - h, depth); b.mark('crown', 0, h, 0); return b.done('arch'); };

  U.column = ({ h = 4, r = 0.22, kind = 'nasrid', mat } = {}) => { const b = new B(M); column(b, 0, 0, 0, h, r, { kind, mat: mat || (kind === 'pier' ? 'piedra' : 'marmol'), seg: 20 }); b.solid(0, 0, 0, r * 2.8, h, r * 2.8); b.mark('top', 0, h, 0); return b.done('column'); };

  // upper storey over a gallery front: small round arches, balustrade, cornice
  const upperStorey = (b, W, n, y, hh, depth, { ends = [true, true] } = {}) => { const w = W / n, r = 0.075, zf = depth / 2, sp = y + hh * 0.56, clear = w - 0.3;
    b.box('cal', 0, y - 0.1, 0.04, W, 0.1, depth + 0.24, 'lr'); 
    for (let i = 0; i < n; i++) { const cx = -W / 2 + w * (i + 0.5), c = curve('round', clear, { segs: 12 }); archPanel(b, 'cal', cx - w / 2, cx + w / 2, sp, y + hh, c, cx, sp, -zf, zf); b.ribbon('yeso', lift(c.off(0.06, 12), sp, cx), 0.09, 0.03, zf, true);
      for (let k = 1; k < 5; k++) b.box('marmol', cx - w / 2 + w * k / 5, y + 0.1, 0, 0.055, 0.62, 0.055, 'ud'); }
    b.box('marmol', 0, y, 0, W, 0.1, 0.16, 'dlr'); b.box('marmol', 0, y + 0.72, 0, W, 0.1, 0.18, 'lr');
    for (let i = ends[0] ? 0 : 1; i <= (ends[1] ? n : n - 1); i++) { const x = -W / 2 + w * i; b.box('marmol', x, y, 0, 0.26, 0.82, 0.26, 'd'); column(b, x, 0, y + 0.82, sp - y - 0.94, r, { lod: 2 }); b.box('cal', x, sp - 0.12, 0, 0.3, 0.12, depth + 0.02, 'u'); }
    b.box('yeso', 0, y + hh - 0.02, 0.05, W, 0.16, depth + 0.2, 'blr'); };

  U.arcade = ({ bays = 5, span = 3, h = 4.2, kind = 'polylobed', depth = 0.6, upper = false, mat = 'yeso' } = {}) => { const b = new B(M), clear = span - 0.55, rise = curve(kind, clear, { rise: clear * 0.58 }).rise, sp = h - rise, W = bays * span, top = h + 0.75;
    const { xs } = gallery(b, range(bays, () => span), { spring: sp, top, depth, kind, lod: 1, mat, net: kind === 'polylobed' ? 'roundel' : 'band', lobeSegs: 5 });
    b.edge(mat, [[W / 2, sp], [W / 2, top]], -depth / 2, depth / 2); b.edge(mat, [[-W / 2, top], [-W / 2, sp]], -depth / 2, depth / 2); b.box(mat, 0, top - 0.02, 0.02, W + 0.16, 0.14, depth + 0.2);
    for (const x of xs) b.solid(x, 0, 0, 0.56, sp, 0.42);
    let H = top + 0.12; if (upper) { const hh = 2.5; upperStorey(b, W, bays, H, hh, depth * 0.8); H += hh; for (const s of [-1, 1]) b.edge('cal', s > 0 ? [[W / 2, H - hh * 0.44], [W / 2, H]] : [[-W / 2, H], [-W / 2, H - hh * 0.44]], -depth * 0.4, depth * 0.4); b.box('madera', 0, H + 0.12, 0.1, W + 0.3, 0.07, depth + 0.7); eave(b, -W / 2 - 0.2, W / 2 + 0.2, H + 0.62, -depth / 2, H + 0.2, depth / 2 + 0.55); b.quad('cal', V(W / 2, H, -depth / 2), V(-W / 2, H, -depth / 2), V(-W / 2, H + 0.62, -depth / 2), V(W / 2, H + 0.62, -depth / 2)); b.solid(0, H - hh, 0, W, 0.9, depth); }
    b.mark('top', 0, H, 0); return b.done('arcade'); };

  // ---------------------------------------------------------------- the palace court
  U.patio = ({ w = 22, d = 34, kind = 'polylobed', pool = true, upper = true, entry = true, gateGap = 0, gateH = 6.2, sink = 0.7, wallH = 12.4, darkSide = 0 } = {}) => { const b = new B(M);   // darkSide: -1 or 1 leaves that side's gallery without lanterns
    const g = 3.3, ow = w - 2 * g, X = w / 2, Z = d / 2, zS = Z - g, od = zS + Z, zc = (zS - Z) / 2, sp = 2.95, top = 5.75, hh = 3.0, H = top + 0.12 + (upper ? hh : 0), T = 0.55, dado = 1.75;
    // rhythm: a wide middle bay, an even number of narrower ones round it
    const rhythm = L => { const mid = 3.9, n = Math.max(2, Math.round((L - mid) / 3.3 / 2) * 2), s = (L - mid) / n; return range(n + 1, i => i === n / 2 ? mid : s); };
    const side = (L, ends) => { gallery(b, rhythm(L), { spring: sp, top, depth: 0.5, kind, ends, lobes: 7, lobeSegs: 5 }); b.box('cal', 0, top - 0.02, 0.04, L, 0.12, 0.72, 'lr'); if (upper) upperStorey(b, L, rhythm(L).length, top + 0.12, hh, 0.4, { ends }); };
    b.at(0, 0, zS, PI, () => side(ow, [false, false])); b.at(-ow / 2, 0, zc, PI / 2, () => side(od, [false, false])); b.at(ow / 2, 0, zc, -PI / 2, () => side(od, [false, false]));
    // corner piers of the court and the responds against the far wall
    for (const s of [-1, 1]) for (const [z, dz] of [[zS, 0.62], [-Z + 0.2, 0.4]]) { const x = s * (ow / 2); b.box('marmol', x, 0, z, 0.74, 0.4, dz + 0.12, 'd'); b.box('yeso', x, 0.4, z, 0.62, top - 0.4, dz, 'du'); b.box('marmol', x, sp - 0.2, z, 0.72, 0.2, dz + 0.1); b.box('yeso', x, top + 0.1, z, 0.5, upper ? hh : 0.1, dz - 0.1, 'du'); }
    // colliders: one thin box for each row of columns
    const row = (len, x, z, along) => { const L = rhythm(len), xs = [-len / 2]; L.forEach(v => xs.push(xs[xs.length - 1] + v)); xs.forEach(t => along ? b.solid(x, 0, z + t, 0.4, sp, 0.62) : b.solid(x + t, 0, z, 0.62, sp, 0.4)); };
    row(ow, 0, zS, false); row(od, -ow / 2, zc, true); row(od, ow / 2, zc, true);
    // back wall of a gallery, facing +Z in its own frame, L long, with blind doors
    const back = (L, doors, hole) => { const zz = 0, D = hole ? curve('horseshoe', 2.3, { segs: 20 }) : null, dsp = 1.75;
      if (hole) { const ring = archPanel(b, 'cal', -L / 2, L / 2, 0, top, D, 0, dsp, -T, 0, { soffit: 'yeso' }); voussoirs(b, 'almagra', 'yeso', D, dsp, 0.0, { n: 13, t: 0.3 }); b.box('yeso', 0, 3.72, 0.03, 3.5, 0.12, 0.06, 'b'); for (const s of [-1, 1]) b.box('yeso', s * 1.69, dado, 0.03, 0.12, 3.72 - dado, 0.06, 'b'); }
      else b.quad('cal', V(-L / 2, 0, zz), V(L / 2, 0, zz), V(L / 2, top, zz), V(-L / 2, top, zz));
      // openings interrupt the tile dado
      const cut = doors.map(x => [x - 1.0, x + 1.0]).concat(hole ? [[-1.45, 1.45]] : []).sort((a, c) => a[0] - c[0]); let x0 = -L / 2; for (const [a, c] of cut.concat([[L / 2, L / 2]])) { const m = (x0 + a) / 2, l = a - x0; b.box('azulejoA', m, 0.22, 0.015, l, dado - 0.22, 0.03, 'bdu'); b.box('marmol', m, 0, 0.03, l, 0.22, 0.06, 'bd'); b.box('azulejoB', m, dado, 0.025, l, 0.16, 0.05, 'b'); x0 = c; }
      for (const x of doors) { const c = curve('horseshoe', 1.34, { segs: 18 }); b.poly('madera', [[x - 0.67, 0], ...lift(join(c.pieces), 1.55, x), [x + 0.67, 0]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-3), 0.02); voussoirs(b, 'almagra', 'yeso', c, 1.55, 0, { n: 9, per: 1, t: 0.24, x, rel: 0.05 }); for (const s of [-1, 1]) { b.box('marmol', x + s * 0.8, 0, 0.05, 0.2, 1.55, 0.1, 'bd'); b.box('yeso', x + s * 1.0, 1.55, 0.03, 0.1, 1.6, 0.06, 'b'); } b.box('yeso', x, 3.15, 0.03, 2.1, 0.12, 0.06, 'b'); }
      b.box('yeso', 0, 4.0, 0.02, L, 0.95, 0.04, 'blr'); b.box('almagra', 0, 3.9, 0.02, L, 0.1, 0.05, 'blr'); b.box('almagra', 0, 4.95, 0.02, L, 0.1, 0.05, 'blr');
      if (upper) b.quad('cal', V(-L / 2, top, 0), V(L / 2, top, 0), V(L / 2, H + 1.0, 0), V(-L / 2, H + 1.0, 0)); };
    b.at(0, 0, Z, PI, () => back(w, [-6.2, 6.2].filter(x => Math.abs(x) < X - 1.5), entry)); b.at(-X, 0, 0, PI / 2, () => back(d, [-d * 0.3, 0, d * 0.3])); b.at(X, 0, 0, -PI / 2, () => back(d, [-d * 0.3, 0, d * 0.3]));
    // coffered timber ceilings
    const beams = (L, x, z, along) => { const n = Math.round(L / 1.0); for (let i = 0; i < n; i++) { const t = -L / 2 + (i + 0.5) * L / n; along ? b.box('madera', x, top - 0.42, z + t, g, 0.24, 0.16, 'ulr') : b.box('madera', x + t, top - 0.42, z, 0.16, 0.24, g, 'ufb'); } };
    b.floor('madera', [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], top - 0.18, [[[-ow / 2, -Z + 0.001], [ow / 2, -Z + 0.001], [ow / 2, zS], [-ow / 2, zS]]], -1);
    beams(ow, 0, zS + g / 2, false); beams(d, -X + g / 2, 0, true); beams(d, X - g / 2, 0, true);
    if (upper) b.floor('losa', [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], top + 0.1, [[[-ow / 2 - 0.2, -Z + 0.001], [ow / 2 + 0.2, -Z + 0.001], [ow / 2 + 0.2, zS + 0.2], [-ow / 2 - 0.2, zS + 0.2]]]);
    // roofs
    const yl = H + 0.16, yh = H + 1.0, o = 0.55; if (upper) b.floor('madera', [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], H + 0.12, [[[-ow / 2 + o, -Z + 0.001], [ow / 2 - o, -Z + 0.001], [ow / 2 - o, zS - o], [-ow / 2 + o, zS - o]]], -1);
    if (upper) { b.at(0, 0, Z, PI, () => eave(b, -X, X, yh, 0, yl, g + o, { mitre0: g + o, mitre1: g + o, pitch: 0.34 })); b.at(-X, 0, 0, PI / 2, () => eave(b, -Z, Z, yh, 0, yl, g + o, { mitre0: g + o, pitch: 0.34 })); b.at(X, 0, 0, -PI / 2, () => eave(b, -Z, Z, yh, 0, yl, g + o, { mitre1: g + o, pitch: 0.34 })); }
    // outer faces and the great far wall
    const outer = (L, hh) => b.quad('cal', V(-L / 2, 0, 0), V(L / 2, 0, 0), V(L / 2, hh, 0), V(-L / 2, hh, 0)), yo = upper ? yh : top + 0.3;
    if (!entry) b.at(0, 0, Z + T, 0, () => outer(w + 2 * T, yo)); else b.at(0, 0, Z + T, 0, () => { b.quad('cal', V(-X - T, top, 0), V(X + T, top, 0), V(X + T, yo, 0), V(-X - T, yo, 0)); for (const s of [-1, 1]) b.quad('cal', V(Math.min(s * X, s * (X + T)), 0, 0), V(Math.max(s * X, s * (X + T)), 0, 0), V(Math.max(s * X, s * (X + T)), top, 0), V(Math.min(s * X, s * (X + T)), top, 0)); });
    b.at(-X - T, 0, 0, -PI / 2, () => outer(d + 2 * T, yo)); b.at(X + T, 0, 0, PI / 2, () => outer(d + 2 * T, yo)); b.floor('cal', [[-X - T, -Z], [X + T, -Z], [X + T, Z + T], [-X - T, Z + T]], yo, [[[-X, -Z + 0.001], [X, -Z + 0.001], [X, Z], [-X, Z]]]);
    b.at(0, 0, -Z, 0, () => { const W2 = X + T, gg = gateGap / 2, hole = gg > 0, ring = hole ? [[-W2, 0], [-gg, 0], [-gg, gateH], [gg, gateH], [gg, 0], [W2, 0], [W2, wallH], [-W2, wallH]] : [[-W2, 0], [W2, 0], [W2, wallH], [-W2, wallH]];
      b.poly('piedra', ring, 0, 1); b.poly('piedra', ring, -1.2, -1); b.edges('piedra', ring, -1.2, 0, true); 
      for (const s of [-1, 1]) { const x0 = s * (hole ? gg + 0.3 : 0.001), l = Math.abs(s * X - x0); b.box('azulejoA', (x0 + s * X) / 2, 0.22, 0.015, l, dado - 0.22, 0.03, 'bd'); b.box('marmol', (x0 + s * X) / 2, 0, 0.03, l, 0.22, 0.06, 'bd'); b.box('azulejoB', (x0 + s * X) / 2, dado, 0.025, l, 0.16, 0.05, 'b'); hole ? b.solid(s * (gg + W2) / 2, 0, -0.6, W2 - gg, wallH, 1.2) : 0; }
      if (hole) b.solid(0, gateH, -0.6, gateGap, wallH - gateH, 1.2); else b.solid(0, 0, -0.6, W2 * 2, wallH, 1.2);
      b.box('yeso', 0, wallH - 1.5, 0.03, W2 * 2, 1.0, 0.06, 'b'); b.box('ladrillo', 0, wallH - 0.4, 0.06, W2 * 2 + 0.1, 0.18, 0.14, 'b'); b.box('ladrillo', 0, wallH - 1.62, 0.05, W2 * 2, 0.12, 0.1, 'b'); crenels(b, 'piedra', -W2, W2, wallH, -0.4, { s: 0.75, h: 0.85, gap: 0.75, cap: 'ladrillo', lod: 1 }); });
    b.mark('gate', 0, 0, -Z + 1.8);
    // floors, garden and water
    const zz0 = -Z + 5.2, zz1 = zS - 2.6, gl = zz1 - zz0, gc = (zz0 + zz1) / 2, pw = 2.4, bed0 = pw / 2 + 1.55, bed1 = bed0 + 2.0, R = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    b.floor('losa', R(-X, X, -Z, Z), 0, [R(-ow / 2 - 0.3, ow / 2 + 0.3, -Z + 0.001, zS + 0.3)]);
    if (entry) b.floor('losa', R(-1.15, 1.15, Z, Z + T), 0);
    if (pool) { const G = R(-bed1, bed1, zz0, zz1); b.floor('marmol', R(-ow / 2 - 0.3, ow / 2 + 0.3, -Z, zS + 0.3), 0, [G]);
      b.floor('ladrillo', R(-bed0, bed0, zz0, zz1), 0, [R(-pw / 2, pw / 2, zz0 + 0.6, zz1 - 0.6)]);
      // the pool: tiled, a marble lip, water just under it
      const pz0 = zz0 + 0.6, pz1 = zz1 - 0.6, pl = pz1 - pz0; b.floor('azulejoB', R(-pw / 2, pw / 2, pz0, pz1), -0.7);
      const basin = (x0, x1, z0, z1, dep, mat, lip, arcs) => { const L = z1 - z0, W = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [x, z, ry, len] of [[x0, cz, PI / 2, L], [x1, cz, -PI / 2, L], [cx, z0, 0, W], [cx, z1, PI, W]]) b.at(x, 0, z, ry, () => { b.quad(mat, V(-len / 2, -dep, 0), V(len / 2, -dep, 0), V(len / 2, 0, 0), V(-len / 2, 0, 0)); b.box('marmol', 0, -0.05, -0.09, len + 0.44, 0.11, 0.3, 'd');
        if (arcs && len > 3) { const n = Math.round(len / 1.1), s = len / n, rr = s * 0.72; for (let i = 0; i < n; i++) { const c = -len / 2 + s * (i + 0.5); b.ribbon('cal', range(9, k => { const a = PI - k / 8 * PI; return [Math.min(len / 2, Math.max(-len / 2, c + Math.cos(a) * rr)), -dep + 0.02 + Math.sin(a) * (dep - 0.13)]; }), 0.07, 0.03, 0, true); } } }); };
      basin(-pw / 2, pw / 2, pz0, pz1, 0.7, 'azulejoA');
      // what is stood on is what is seen: the paving is solid only where there is paving, and each hole has its own bottom. It was one slab under everything, and she walked on air over the beds and on the water.
      const slab = (x0, x1, z0, z1, y = 0) => b.solid((x0 + x1) / 2, y - 1, (z0 + z1) / 2, x1 - x0, 1, z1 - z0), XX = X + T, ZZ = Z + T; slab(-XX, XX, -ZZ, zz0); slab(-XX, XX, zz1, ZZ); for (const s of [-1, 1]) { const q = (a, c, z0, z1, y) => slab(Math.min(s * a, s * c), Math.max(s * a, s * c), z0, z1, y); q(bed1, XX, zz0, zz1); q(pw / 2, bed0, zz0, zz1); q(bed0, bed1, zz0, zz1, -sink); } slab(-pw / 2, pw / 2, zz0, pz0); slab(-pw / 2, pw / 2, pz1, zz1); slab(-pw / 2, pw / 2, pz0, pz1, -0.7);
      for (const s of [-1, 1]) { const a = Math.min(s * bed0, s * bed1), c = Math.max(s * bed0, s * bed1); b.floor('tierra', R(a, c, zz0, zz1), -sink); if (sink > 0.2) basin(a, c, zz0, zz1, sink, 'ladrillo', 0, true); const n = 4; for (let i = 0; i < n; i++) b.mark(`tree${i * 2 + (s > 0 ? 1 : 0)}`, (a + c) / 2, -sink, zz0 + gl * (i + 0.5) / n); }
      b.mark('pool', 0, -0.12, gc); b.poolRect = { w: pw, d: pl, y: -0.12 };
    } else { b.floor('marmol', R(-ow / 2 - 0.3, ow / 2 + 0.3, -Z, zS + 0.3), 0); b.solid(0, -1, 0, w + 2 * T, 1, d + 2 * T); }
    for (const s of [-1, 1]) b.solid(s * (X + T / 2), 0, 0, T, yo, d + 2 * T); if (entry) { for (const s of [-1, 1]) b.solid(s * (X + 1.15) / 2, 0, Z + T / 2, X - 1.15, yo, T); b.solid(0, 3.4, Z + T / 2, 2.3, yo - 3.4, T); } else b.solid(0, 0, Z + T / 2, w, yo, T);
    // hanging lanterns under the galleries
    const lamp = (x, z) => { b.box('hierro', x, 3.72, z, 0.02, top - 0.42 - 3.72, 0.02, 'ud'); b.loft('vidrio', [[[0.09, 3.28], [0.15, 3.5], [0.1, 3.64]]], 6, x, z); b.loft('bronce', [[[0, 3.2], [0.1, 3.28]], [[0.16, 3.62], [0.05, 3.74], [0.02, 3.78]]], 6, x, z); b.lamp(x, 3.3, z, { intensity: 1.3, range: 10 }); };
    for (const s of [-1, 1]) { if (s === darkSide) continue; for (const k of [-0.36, -0.08, 0.2]) lamp(s * (X - g / 2), k * d); lamp(s * 4.4, zS + g / 2); }
    b.mark('entry', 0, 0, Z + T); const G = b.done('patio'); if (b.poolRect) G.userData.pool = { ...b.poolRect, pos: [0, -0.12, gc] }; return G; };

  // ---------------------------------------------------------------- the drowned nave
  U.cistern = ({ bays = 7, w = 9, bayLen = 5, h = 6.5, ends = 'both' } = {}) => { const b = new B(M), S = 'piedraHumeda';
    const L = bays * bayLen, wall = w / 2, pr = 0.42, a = wall - pr, c = bayLen / 2, sp = Math.min(1.9, h - a * 1.02), H = h - sp, R = (H * H + a * a) / (2 * a), k = R - a, th = Math.acos(k / R), n = 18;
    const ts = range(n + 1, i => { const q = th * (1 - i / n); return [(Math.cos(q) * R - k) / a, Math.sin(q) * R]; }); // t from 0 (crown) to 1 (springing), height
    ts[0][0] = 0; const walk = 1.95, pool = w - 2 * walk, end = 2.4, lit = i => i % 2 === (bays > 2 ? 1 : 0), hole = 0.15;
    const full = ts.map(([t, y]) => [-t, y]).reverse().concat(ts.slice(1)), Fy = t => Math.sqrt(Math.max(0, R * R - (t * a + k) ** 2));
    let shaft = 0;
    for (let i = 0; i < bays; i++) b.at(0, 0, -L / 2 + (i + 0.5) * bayLen, 0, () => { const open = lit(i), top = h;
      // four webs, each ruled along its own direction, so the crease on the diagonals is a true groin
      let T = ts.map(p => p[0]); if (open) T = [0, hole, ...T.filter(t => t > hole + 0.03)]; const web = (half, put, far) => { for (const s of [-1, 1]) for (const m of [-1, 1]) { const g = T.map(t => { const v0 = Math.max(t, open ? hole : 0), y = sp + Fy(t); return [put(m * t, s * v0, y), put(m * t, s * far, y)]; }); b.grid(S, g, { flip: s * m * half < 0 }); } };
      web(1, (u, v, y) => V(u * a, y, v * c), 1); web(-1, (u, v, y) => V(v * a, y, u * c), wall / a);
      // ribs
      const rib = (half, d) => [[-half, -0.06], [-half, d * 0.5], [-half * 0.42, d], [half * 0.42, d], [half, d * 0.5], [half, -0.06]];
      for (const s of [-1, 1]) { const side = V(-s * c, 0, a).normalize(), P = full.filter(([t]) => !open || Math.abs(t) > hole).map(([t, y]) => V(t * a, sp + y, s * t * c)); if (!open) b.sweep(S, P, side, rib(0.13, 0.2)); else { const e = [hole, sp + Fy(hole)]; b.sweep(S, P.filter(p => p.x < 0).concat(V(-hole * a, e[1], -s * hole * c)), side, rib(0.13, 0.2)); b.sweep(S, [V(hole * a, e[1], s * hole * c), ...P.filter(p => p.x > 0)], side, rib(0.13, 0.2)); } }
      if (i < bays - 1) b.sweep(S, full.map(([t, y]) => V(t * a, sp + y, c)), V(0, 0, 1), rib(0.27, 0.28));
      for (const s of [-1, 1]) b.sweep(S, full.map(([t, y]) => V(s * (wall - 0.02), sp + y, s * t * -c)), V(s, 0, 0), [[0.02, 0.12], [-0.16, 0.12], [-0.16, -0.02]]);
      if (!open) b.loft(S, [[[0, top - 0.36], [0.16, top - 0.34], [0.26, top - 0.24], [0.28, top - 0.1]]], 12);
      else { const hx = hole * a, hz = hole * c, y0 = sp + Fy(hole), y1 = h + 1.7; // light well with an iron grate
        for (const [x, z, ry, hw] of [[-hx, 0, PI / 2, hz], [hx, 0, -PI / 2, hz], [0, -hz, 0, hx], [0, hz, PI, hx]]) b.at(x, 0, z, ry, () => { b.quad('piedra', V(-hw, y0 - 0.02, 0), V(hw, y0 - 0.02, 0), V(hw, y1, 0), V(-hw, y1, 0)); b.box('piedra', 0, y0 - 0.2, -0.1, hw * 2 + 0.4, 0.2 + (h - y0), 0.2, 'u'); });
        for (let q = -2; q <= 2; q++) b.box('hierro', q * hx / 2.5, y1 - 0.2, 0, 0.05, 0.05, hz * 2, 'fb'); for (let q = -1; q <= 1; q++) b.box('hierro', 0, y1 - 0.24, q * hz / 1.6, hx * 2, 0.05, 0.05, 'lr');
        b.mark(`shaft${shaft++}`, 0, y0 - 0.2, 0); b.lamp(0, y0 - 1.0, 0, { color: 0x9db8ff, intensity: 2.2, range: 13 }); }
      // side walls with a niche, a string course, iron rings
      for (const s of [-1, 1]) b.at(s * wall, 0, 0, -s * PI / 2, () => { const N = recess(b, S, 0, 0.85, 1.25, 1.95, 0.55, 0, 'pointed', { segs: 14 }); b.poly(S, [[-c, 0], [c, 0], ...ts.slice().reverse().map(([t, y]) => [t * c, sp + y]), ...ts.slice(1).map(([t, y]) => [-t * c, sp + y])], 0, 1, [N]);
        b.box('piedra', 0, 0.73, 0.07, 1.55, 0.12, 0.2, 'b'); b.ribbon('piedra', [[-0.7, 0.85], ...lift(curve('pointed', 1.4, { segs: 14 }).off(0), 2.05), [0.7, 0.85]], 0.13, 0.06, 0); b.mark(`niche${i * 2 + (s > 0 ? 1 : 0)}`, 0, 0.85, -0.3);
        ringZ(b, 'hierro', 1.45, 1.28, 0.09, 0.13, 0.018, 14, 5); b.box('hierro', 1.45, 1.38, 0.05, 0.07, 0.07, 0.1, 'b'); }); });
    // piers against the walls: plinth, chamfered body, impost from which the ribs spring
    for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) { const z = -L / 2 + i * bayLen, e = i === 0 ? 1 : i === bays ? -1 : 0, hw = 0.46, zz = z; b.at(s * wall, 0, zz, -s * PI / 2, () => { const q = [[-hw, 0], [hw, 0]], P = pr + 0.0, ch = 0.12;
        const prism = (mat, g, y0, y1, cap) => { const o = [[-hw - g, 0], [-hw - g, P + g - ch], [-hw + ch - g, P + g], [hw - ch + g, P + g], [hw + g, P + g - ch], [hw + g, 0]]; for (let j = 0; j < 5; j++) b.quad(mat, V(o[j][0], y0, o[j][1]), V(o[j + 1][0], y0, o[j + 1][1]), V(o[j + 1][0], y1, o[j + 1][1]), V(o[j][0], y1, o[j][1])); if (cap) b.floor(mat, o, y1, []); if (cap > 1) b.floor(mat, o, y0, [], -1); };
        if (b.fino && b.near(sp - 0.3, 0, P)) { const o = [[-hw, 0], [-hw, P - ch], [-hw + ch, P], [hw - ch, P], [hw, P - ch], [hw, 0]]; prism(S, 0, 0, sp); skirt(b, 'piedra', o, foot(0, 0.3, 0.1)); skirt(b, 'piedra', o, impost(sp - 0.28, 0.3, 0.12)); }
        else { prism('piedra', 0.1, 0, 0.3, 1); prism(S, 0, 0.3, sp - 0.26); prism('piedra', 0.05, sp - 0.26, sp - 0.14, 2); prism('piedra', 0.11, sp - 0.14, sp + 0.02, 2); } b.solid(0, 0, pr / 2, hw * 2 + 0.1, sp, pr + 0.1); }); }
    // floors: landings at both ends, walks at the sides, a kerb, the pool one metre down
    const Zp = L / 2 - end, pl = Zp * 2, r = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; b.floor(S, r(-wall, wall, -L / 2, L / 2), 0, [r(-pool / 2, pool / 2, -Zp, Zp)]); b.floor(S, r(-pool / 2, pool / 2, -Zp, Zp), -1);
    for (const [x, z, ry, len] of [[-pool / 2, 0, PI / 2, pl], [pool / 2, 0, -PI / 2, pl], [0, -Zp, 0, pool], [0, Zp, PI, pool]]) b.at(x, 0, z, ry, () => { b.quad(S, V(-len / 2, -1, 0), V(len / 2, -1, 0), V(len / 2, 0, 0), V(-len / 2, 0, 0)); b.box('piedra', 0, -0.1, -0.13, len, 0.16, 0.36, 'd'); });
    // end walls, with a doorway on the axis
    for (const s of [-1, 1]) { const has = ends === 'both' || ends === (s > 0 ? 'front' : 'back'); b.at(0, 0, s * L / 2, s > 0 ? PI : 0, () => { const vault = full.slice().reverse().map(([t, y]) => [t * a, sp + y]), shape = [[-wall, 0], [wall, 0], [wall, sp + 0.5], ...vault.filter(p => p[1] > sp + 0.5), [-wall, sp + 0.5]];
        const D = curve('pointed', 2.4, { segs: 20 }), dsp = 1.9, arc = lift(join(D.pieces), dsp);
        if (has) { b.poly(S, [[-wall, 0], [-1.2, 0], ...arc, [1.2, 0], ...shape.slice(1)], 0, 1); for (const p of D.pieces) b.edge('piedra', lift(p, dsp), -0.8, 0); b.edge('piedra', [[-1.2, 0], [-1.2, dsp]], -0.8, 0); b.edge('piedra', [[1.2, dsp], [1.2, 0]], -0.8, 0); b.floor(S, r(-1.2, 1.2, -0.8, 0), 0); for (const q of [-1, 1]) b.solid(q * (wall + 1.2) / 2, 0, -0.4, wall - 1.2, h, 0.8); b.solid(0, dsp + D.rise, -0.4, 2.4, h - dsp - D.rise, 0.8); b.mark(s > 0 ? 'doorFront' : 'doorBack', 0, 0, 0); }
        else { b.poly(S, shape, 0, 1, [recess(b, S, 0, 0.6, 2.2, 3.2, 0.8, 0, 'pointed', { segs: 20 })]); b.solid(0, 0, -0.4, w, h, 0.8); b.mark('altar', 0, 0.6, -0.4); }
        b.ribbon('piedra', has ? [[-1.32, 0], ...lift(D.off(0.12), dsp), [1.32, 0]] : lift(curve('pointed', 2.2).off(0.12), 0.6 + 3.2 - curve('pointed', 2.2).rise), 0.22, 0.09, 0); }); }
    for (const s of [-1, 1]) { b.solid(s * (wall + 0.35), -1, 0, 0.7, h + 1, L); b.solid(s * (wall - walk / 2), -1, 0, walk, 1, L); b.solid(0, -1, s * (L / 2 - end / 2 + 0.4), pool, 1, end + 0.8); } b.solid(0, -1.4, 0, w, 0.4, L); b.solid(0, h, 0, w, 0.5, L);
    b.mark('pool', 0, -0.22, 0); const G = b.done('cistern'); G.userData.pool = { w: pool, d: pl, y: -0.22, pos: [0, -0.22, 0] }; return G; };

  // ---------------------------------------------------------------- gates
  // one studded leaf: hinge at x = 0, reaching to dir * wd
  const leaf = (name, dir, wd, ht, { lock = 0, iron = false, rows = 8 } = {}) => { const b = new B(M), t = 0.14, m = iron ? 'hierro' : 'madera', cx = dir * wd / 2; b.box(m, cx, 0.03, 0, wd, ht, t); if (dir > 0 && !iron) b.box('hierro', wd, 0.03, t / 2 + 0.03, 0.09, ht, 0.03, 'b');
    const n = 5, sw = wd / n; if (!iron) for (let i = 0; i < n; i++) for (const z of [1, -1]) b.box(m, dir * (i + 0.5) * sw, 0.06, z * (t / 2 + 0.012), sw - 0.035, ht - 0.06, 0.024, z > 0 ? 'bd' : 'fd');
    const st = iron ? 'bronce' : 'hierro', zf = t / 2 + (iron ? 0 : 0.024), str = iron ? [0.25, ht * 0.5, ht - 0.25] : range(4, i => 0.45 + i * (ht - 0.9) / 3); for (const y of str) { b.box(st, cx, y - 0.08, zf + 0.01, wd - 0.06, 0.16, 0.02, 'b'); b.box(st, cx, y - 0.06, -zf - 0.01, wd - 0.06, 0.12, 0.02, 'f'); }
    const nx = iron ? 4 : 5, ny = iron ? 7 : rows; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = dir * wd * (i + 0.5) / nx, y = 0.22 + (ht - 0.4) * j / (ny - 1), s = iron ? 0.028 : 0.078, z = zf + (str.some(q => Math.abs(q - y) < 0.1) ? 0.02 : 0), A = V(x, y, z + s * 0.9), q = [V(x - s, y, z), V(x, y - s, z), V(x + s, y, z), V(x, y + s, z)]; for (let k = 0; k < 4; k++) b.tri('bronce', q[k], q[(k + 1) % 4], A); }
    if (!iron) { ringZ(b, 'bronce', dir * wd * 0.62, 1.5, zf + 0.06, 0.16, 0.024, 12, 5); b.box('bronce', dir * wd * 0.62, 1.6, zf + 0.04, 0.12, 0.12, 0.08, 'b'); }
    if (lock) b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(dir * wd, lock, zf), () => { b.loft('bronce', [[[0.46, 0], [0.46, 0.05]], [[0.46, 0.05], [0.4, 0.08]], [[0.4, 0.06], [0.2, 0.09], [0, 0.1]]], 28); b.loft('oro', [[[0.15, 0.08], [0.15, 0.13]], [[0.15, 0.13], [0.09, 0.13]]], 16); b.loft('negro', [[[0.075, 0.125], [0, 0.126]]], 12); b.box('negro', 0, 0.12, 0.1, 0.055, 0.012, 0.2); for (let i = 0; i < 13; i++) { const q = i / 13 * PI * 2; b.loft('oro', [[[0.026, 0.07], [0, 0.11]]], 4, Math.sin(q) * 0.33, Math.cos(q) * 0.33); } });
    const g = b.done(name); g.traverse(o => { o.userData.dynamic = true; }); g.name = name; return g; };

  U.gate = ({ kind = 'real', w = kind === 'postigo' ? 8 : 14, h = kind === 'postigo' ? 6.5 : 11, opening = kind === 'postigo' ? 1.2 : 4.2 } = {}) => { const b = new B(M), real = kind === 'real', o = opening / 2;
    if (kind === 'postigo') { const D = 1.6, z = D / 2, c = curve('pointed', opening, { segs: 16, rise: o * 1.05 }), sp = 1.75, top = h - 1.3, zd = 0.25; archPanel(b, 'albero', -w / 2, w / 2, 0, top, c, 0, sp, zd, z, { back: false, soffit: 'ladrillo' });
      // behind the door the passage is square, so that the leaf can swing
      const o2 = o + 0.18, y2 = sp + c.rise + 0.14; b.poly('albero', [[-w / 2, 0], [-o2, 0], [-o2, y2], [o2, y2], [o2, 0], [w / 2, 0], [w / 2, top], [-w / 2, top]], -z, -1); b.edges('ladrillo', [[-o2, 0], [-o2, y2], [o2, y2], [o2, 0]], -z, zd); b.poly('ladrillo', [[-o2, 0], [-o, 0], ...lift(join(c.pieces), sp), [o, 0], [o2, 0], [o2, y2], [-o2, y2]], zd, -1);
      for (const s of [-1, 1]) b.edge('albero', s > 0 ? [[w / 2, 0], [w / 2, top]] : [[-w / 2, top], [-w / 2, 0]], -z, z); b.edge('albero', [[w / 2, top], [-w / 2, top]], -z, z);
      voussoirs(b, 'ladrillo', 'piedra', c, sp, z, { n: 11, t: 0.34 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(i % 2 ? 'piedra' : 'ladrillo', s * (o + (i % 2 ? 0.17 : 0.22)), i * 0.292, z + 0.02, i % 2 ? 0.34 : 0.44, 0.285, 0.04, 'b');
      for (const y of [1.6, 3.4]) b.box('ladrillo', 0, y + 1.3 > top ? top - 0.4 : y + 1.35, z + 0.015, w, 0.14, 0.03, 'b'); b.box('ladrillo', 0, top - 0.1, z + 0.03, w, 0.1, 0.1, 'b'); crenels(b, 'albero', -w / 2, w / 2, top, z - 0.35, { cap: 'ladrillo' }); b.box('ceramica', 0, 2.85, z + 0.03, 0.5, 0.36, 0.06, 'b'); b.box('azulejoA', 0, 2.89, z + 0.065, 0.42, 0.28, 0.01, 'b'); b.floor('losa', [[-o2, -z], [o2, -z], [o2, z], [-o2, z]], 0.01);
      const lf = leaf('leafL', 1, opening + 0.12, y2 - 0.08, { iron: true }); lf.position.set(-o - 0.06, 0, zd - 0.09); for (const s of [-1, 1]) b.solid(s * (w / 2 + o) / 2, 0, 0, w / 2 - o, top, D); b.solid(0, y2, 0, opening, top - y2, D); b.mark('lock', o - 0.12, 1.1, zd); b.mark('hingeL', -o - 0.06, 0, zd - 0.09); const G = b.done('gate'); G.add(lf); G.userData.opening = { w: opening, h: sp + c.rise, z: zd - 0.09 }; return G; }
    const zf = 1.8, zd = 0.8, tw = Math.max(2, w * 0.2), cw = w - 2 * tw, body = real ? 'piedra' : 'ladrillo', c = curve(real ? 'round' : 'horseshoe', opening, { segs: 30 }), sp = real ? 3.0 : 2.9, crown = sp + c.rise, mer = 1.32, tp = h - mer, cp = tp - 0.55, nW = 1.3, nY = crown + 1.36, nH = Math.min(2.1, cp - 0.8 - nY);
    // centre: front with the arch and the niche, then the wider passage behind the leaves
    const holes = real ? [recess(b, 'piedra', 0, nY, nW, nH, 0.75, zf, 'round', { segs: 18 })] : []; archPanel(b, body, -cw / 2, cw / 2, 0, cp, c, 0, sp, zd, zf, { back: false, holes, soffit: 'piedra' });
    const o2 = o + 0.34, y2 = crown + 0.3; b.poly('ladrillo', [[-cw / 2, 0], [-o2, 0], [-o2, y2], [o2, y2], [o2, 0], [cw / 2, 0], [cw / 2, cp], [-cw / 2, cp]], -zf, -1); b.edges('ladrillo', [[-o2, 0], [-o2, y2], [o2, y2], [o2, 0]], -zf, zd); b.poly('piedra', [[-o2, 0], [-o, 0], ...lift(join(c.pieces), sp), [o, 0], [o2, 0], [o2, y2], [-o2, y2]], zd, -1); b.floor(body, [[-cw / 2, -zf], [cw / 2, -zf], [cw / 2, zf], [-cw / 2, zf]], cp); b.floor('adoquin', [[-o2, -zf], [o2, -zf], [o2, zf], [-o2, zf]], 0.012);
    b.box('madera', 0, y2 - 0.02, -zf - 0.02, o2 * 2 + 0.8, 0.35, 0.3); 
    // towers
    for (const s of [-1, 1]) { const x = s * (w / 2 - tw / 2), zt = zf + 0.55, dz = zt + zf, zc = (zt - zf) / 2; b.box('piedra', x, 0, zc, tw + 0.24, 0.9, dz + 0.24, 'd'); b.box('piedra', x, 0.9, zc, tw, 2.5, dz, 'du'); b.box('ladrillo', x, 3.4, zc, tw - 0.08, tp - 3.4, dz - 0.08, 'du');
      for (const y of [3.4, (3.4 + tp - 0.3) / 2, tp - 0.42]) b.box('piedra', x, y, zc, tw + 0.1, 0.24, dz + 0.1); 
      for (const q of [-1, 1]) for (let i = 0, y = 3.7; y < tp - 0.8; i++, y += 0.42) if (Math.abs(y - (3.4 + tp - 0.3) / 2) > 0.38) b.box('piedra', x + q * (tw / 2 - (i % 2 ? 0.16 : 0.24)), y, zt - 0.02, i % 2 ? 0.32 : 0.48, 0.38, 0.06, 'b');
      const y0 = 4.35, slit = (yy, hh2) => { b.box('negro', x, yy, zt - 0.03, 0.26, hh2, 0.02, 'b'); for (const q of [-1, 1]) b.box('piedra', x + q * 0.21, yy - 0.12, zt, 0.16, hh2 + 0.24, 0.1, 'b'); b.box('piedra', x, yy - 0.14, zt, 0.26, 0.14, 0.12, 'b'); b.box('piedra', x, yy + hh2, zt, 0.26, 0.14, 0.1, 'b'); }; slit(y0, 1.0); slit((3.4 + tp) / 2 + 0.75, 1.0);
      b.floor('ladrillo', [[x - tw / 2, -zf], [x + tw / 2, -zf], [x + tw / 2, zt], [x - tw / 2, zt]], tp); crenels(b, 'piedra', x - tw / 2, x + tw / 2, tp, zt - 0.31, {}); crenels(b, 'piedra', x - tw / 2, x + tw / 2, tp, -zf + 0.31, { lod: 1 }); b.at(x + s * (tw / 2 - 0.31), 0, zc, PI / 2, () => merlon(b, 'piedra', 0, tp, 0)); b.solid(x, 0, zc, tw, tp, dz); }
    b.box('piedra', 0, cp - 0.3, zf + 0.09, cw, 0.14, 0.18, 'blr'); b.box('piedra', 0, cp - 0.16, zf + 0.16, cw, 0.16, 0.32, 'blr'); crenels(b, body, -cw / 2 + 0.4, cw / 2 - 0.4, cp, zf - 0.31, { cap: 'piedra' }); crenels(b, body, -cw / 2 + 0.4, cw / 2 - 0.4, cp, -zf + 0.31, { cap: 'piedra', lod: 1 });
    if (real) { archivolt(b, 'piedra', c, sp, zf, [[0, 0.2, 0.08], [0.2, 0.42, 0.14]]); b.poly('piedra', [[-0.17, crown - 0.06], [0.17, crown - 0.06], [0.27, crown + 0.56], [-0.27, crown + 0.56]], zf + 0.24, 1); b.edges('piedra', [[-0.17, crown - 0.06], [0.17, crown - 0.06], [0.27, crown + 0.56], [-0.27, crown + 0.56]], zf - 0.1, zf + 0.24, true); }
    else voussoirs(b, 'piedra', 'albero', c, sp, zf, { n: 19, t: 0.55, rel: 0.1 });
    // lanterns on iron brackets, on the inner corners of the towers
    for (const s of [-1, 1]) { const lx = s * (cw / 2 + 0.55), lz = zf + 0.55, ly = 3.0; b.tube('hierro', [V(lx, ly + 0.35, lz), V(lx, ly + 0.72, lz + 0.3), V(lx, ly + 0.62, lz + 0.62)], 0.025, 4); b.box('hierro', lx, ly + 0.2, lz + 0.03, 0.12, 0.3, 0.05, 'b'); b.loft('hierro', [[[0.2, ly + 0.42], [0.05, ly + 0.6]], [[0.03, ly - 0.08], [0.12, ly]]], 6, lx, lz + 0.62); b.loft('vidrio', [[[0.11, ly], [0.17, ly + 0.42]]], 6, lx, lz + 0.62); b.lamp(lx, ly + 0.2, lz + 0.75, { intensity: 1.6, range: 12 }); }
    if (real) { const px = o + 0.98, pwid = 0.62, ey = crown + 0.55; // carved surround: pilasters on pedestals, entablature, broken pediment
      for (const s of [-1, 1]) { b.box('piedra', s * (o + 0.3), sp - 0.3, zf - 0.38, 0.72, 0.3, 1.2, 'b'); b.box('piedra', s * px, 0, zf + 0.22, pwid + 0.34, 0.24, 0.6, 'bd'); b.box('piedra', s * px, 0.24, zf + 0.2, pwid + 0.18, 0.95, 0.46, 'bd'); b.box('piedra', s * px, 1.19, zf + 0.22, pwid + 0.3, 0.14, 0.56, 'b'); b.at(s * px, 0, zf + 0.3, 0, () => column(b, 0, 0, 1.33, ey - 1.33, 0.25, { kind: 'roman', mat: 'marmol', seg: 16, lod: 0 })); b.box('piedra', s * px, 1.33, zf + 0.05, pwid, ey - 1.33, 0.1, 'bdu'); }
      const ew = px * 2 + pwid + 0.3; b.box('piedra', 0, ey, zf + 0.1, ew - 0.1, 0.2, 0.2, 'b'); for (const s of [-1, 1]) b.box('piedra', s * px, ey, zf + 0.3, pwid + 0.2, 0.52, 0.6, 'b'); b.box('azulejoA', 0, ey + 0.2, zf + 0.06, px * 2 - pwid - 0.1, 0.32, 0.12, 'b'); b.box('piedra', 0, ey + 0.52, zf + 0.33, ew + 0.1, 0.12, 0.66, 'b'); b.box('piedra', 0, ey + 0.64, zf + 0.39, ew + 0.3, 0.1, 0.78, 'b');
      const py = ey + 0.74; for (const s of [-1, 1]) { const X0 = s * (ew / 2 + 0.1), X1 = s * 1.28, prf = s > 0 ? [[X1, py], [X0, py], [X0, py + 0.12], [X1, py + 0.92]] : [[X0, py], [X1, py], [X1, py + 0.92], [X0, py + 0.12]]; b.poly('piedra', prf, zf + 0.3, 1); b.edges('piedra', prf, zf, zf + 0.3, true); // raking cornice
        const cor = s > 0 ? [[X0 + 0.12, py + 0.08], [X0 + 0.12, py + 0.22], [X1 - 0.02, py + 1.06], [X1 - 0.02, py + 0.92]] : [[X0 - 0.12, py + 0.22], [X0 - 0.12, py + 0.08], [X1 + 0.02, py + 0.92], [X1 + 0.02, py + 1.06]]; b.poly('piedra', cor, zf + 0.44, 1); b.edges('piedra', cor, zf, zf + 0.44, true);
        b.with(new THREE.Matrix4().setPosition(s * (nW / 2 + 0.24), 0, zf + 0.12), () => column(b, 0, 0, nY, nH - nW / 2 + 0.05, 0.1, { lod: 1 }));
        const tx = s * (cw / 2 - 0.95 > 2.3 ? 2.75 : cw / 2 - 0.9), ty = py + 1.25, th2 = Math.min(1.3, cp - 0.5 - ty); if (th2 > 0.5) { b.box('piedra', tx, ty - 0.1, zf + 0.04, 1.3, th2 + 0.2, 0.08, 'b'); b.box('ceramica', tx, ty, zf + 0.09, 1.1, th2, 0.03, 'b'); b.box('azulejoA', tx, ty + 0.1, zf + 0.11, 0.9, th2 - 0.2, 0.02, 'b'); } }
      b.box('piedra', 0, nY - 0.18, zf + 0.2, nW + 0.95, 0.18, 0.44, 'b'); b.poly('piedra', [[-0.95, nY + nH + 0.12], [0.95, nY + nH + 0.12], [0, nY + nH + 0.48]], zf + 0.24, 1); b.edges('piedra', [[-0.95, nY + nH + 0.12], [0.95, nY + nH + 0.12], [0, nY + nH + 0.48]], zf, zf + 0.24, true); archivolt(b, 'piedra', curve('round', nW, { segs: 18 }), nY + nH - nW / 2, zf, [[0, 0.16, 0.08]]);
      b.mark('niche', 0, nY, zf - 0.3); }
    else { const X = o + 0.95, ty = crown + 0.75; for (const s of [-1, 1]) { b.box('ladrillo', s * X, 0.9, zf + 0.05, 0.2, crown + 0.75 - 0.9, 0.1, 'b'); b.box('piedra', s * (o + 0.42), 0, zf + 0.06, 0.84, 0.9, 0.12, 'b'); b.box('piedra', s * (o + 0.34), sp - 0.28, zf - 0.42, 0.8, 0.28, 1.1, 'b'); } b.box('ladrillo', 0, crown + 0.62, zf + 0.05, X * 2 + 0.2, 0.2, 0.1, 'b');
      const pw = 2.2, ph = Math.min(1.5, cp - 0.65 - ty - 0.25), py = ty + 0.25; b.box('ladrillo', 0, py - 0.12, zf + 0.06, pw + 0.24, ph + 0.24, 0.12, 'b'); b.box('ceramica', 0, py, zf + 0.12, pw, ph, 0.03, 'b'); b.box('azulejoA', 0, py + 0.1, zf + 0.135, pw - 0.2, ph - 0.2, 0.03, 'b'); b.box('ceramica', 0, py + 0.22, zf + 0.15, pw - 0.6, ph - 0.44, 0.03, 'b');
      for (const s of [-1, 1]) sebka(b, 'ladrillo', s * 2.3 - 0.75 + s * 0.35, s * 2.3 + 0.75 + s * 0.35, py - 0.05, py + ph, zf, { cw: 0.5, ch: 0.75, segs: 2, w: 0.08, rel: 0.05 }); b.mark('niche', 0, py + ph / 2, zf + 0.2); }
    const lw = o + 0.12, lh = crown + 0.12, zl = zd - 0.12, A = leaf('leafL', 1, lw - 0.004, lh, { lock: real ? 1.75 : 0 }), C = leaf('leafR', -1, lw - 0.004, lh); A.position.set(-lw, 0, zl); C.position.set(lw, 0, zl);
    for (const s of [-1, 1]) b.solid(s * (cw / 2 + o) / 2, 0, 0, cw / 2 - o, cp, zf * 2); b.solid(0, crown, 0, opening, cp - crown, zf * 2); b.mark('lock', 0, 1.75, zl + 0.2); b.mark('hingeL', -lw, 0, zl); b.mark('hingeR', lw, 0, zl);
    const G = b.done('gate'); G.add(A, C); G.userData.opening = { w: opening, h: crown, z: zl }; return G; };

  // ---------------------------------------------------------------- the Almohad wall
  U.cityWall = ({ len = 20, h = 8, towers = 1 } = {}) => { const b = new B(M), D = 2.2, m = 'albero', wy = h - 1.55, z = D / 2, tw = 3.6; b.box(m, 0, 0, 0, len, wy, D, 'd'); b.box('piedra', 0, 0, 0, len + 0.02, 0.75, D + 0.16, 'd');
    for (const s of [-1, 1]) { b.box(m, 0, wy, s * (z - 0.22), len, 0.5, 0.44, 'd'); b.box('ladrillo', 0, wy - 0.06, s * (z + 0.02), len, 0.14, 0.12, s > 0 ? 'b' : 'f'); } crenels(b, m, -len / 2 + 0.1, len / 2 - 0.1, wy + 0.5, z - 0.26, { s: 0.52, h: 0.6, gap: 0.6, cap: 'ladrillo' });
    for (let y = 1.6; y < wy - 0.4; y += 0.95) b.box('barro', 0, y, 0, len, 0.035, D + 0.012, 'udlr');
    b.solid(0, 0, 0, len, wy, D); b.solid(0, wy, z - 0.22, len, 1.1, 0.44); b.solid(0, wy, -z + 0.22, len, 0.5, 0.44);
    for (let i = 0; i < towers; i++) { const x = -len / 2 + len * (i + 0.5) / towers, zc = z + 0.55, dz = 3.1, th = h + 0.9; b.box(m, x, 0, zc, tw, th, dz, 'd'); b.box('piedra', x, 0, zc, tw + 0.24, 1.1, dz + 0.24, 'd'); for (const y of [wy - 0.5, th - 0.35]) b.box('ladrillo', x, y, zc, tw + 0.1, 0.16, dz + 0.1);
      for (const q of [-1, 1]) for (let k = 0; k * 0.5 + 1.1 < th - 0.9; k++) b.box('ladrillo', x + q * (tw / 2 - (k % 2 ? 0.14 : 0.24)), 1.1 + k * 0.5, zc + dz / 2 - 0.02, k % 2 ? 0.28 : 0.48, 0.46, 0.06, 'b');
      sebka(b, 'ladrillo', x - 0.9, x + 0.9, wy - 0.15, th - 0.55, zc + dz / 2, { cw: 0.6, ch: 0.9, segs: 2, w: 0.09, rel: 0.05 }); b.box('negro', x, 4.0, zc + dz / 2 + 0.005, 0.22, 1.1, 0.01, 'b'); for (const q of [-1, 1]) b.box('ladrillo', x + q * 0.2, 3.9, zc + dz / 2 + 0.03, 0.18, 1.3, 0.08, 'b'); b.box('ladrillo', x, 5.1, zc + dz / 2 + 0.03, 0.58, 0.16, 0.08, 'b');
      crenels(b, m, x - tw / 2, x + tw / 2, th, zc + dz / 2 - 0.28, { s: 0.56, h: 0.66, cap: 'ladrillo' }); crenels(b, m, x - tw / 2, x + tw / 2, th, zc - dz / 2 + 0.28, { s: 0.56, h: 0.66, cap: 'ladrillo', lod: 1 }); b.solid(x, 0, zc, tw, th, dz); b.mark(`tower${i}`, x, th, zc); }
    b.mark('walk', 0, wy, 0); return b.done('cityWall'); };

  // ---------------------------------------------------------------- Alameda
  U.herculesColumns = ({ h = 12, gap = 7 } = {}) => { const b = new B(M); for (const s of [-1, 1]) { const x = s * gap / 2; b.box('piedra', x, 0, 0, 2.5, 0.22, 2.5, 'd'); b.box('piedra', x, 0.22, 0, 2.1, 0.22, 2.1, 'd'); b.box('piedra', x, 0.44, 0, 1.6, 0.26, 1.6, 'd'); b.box('piedra', x, 0.7, 0, 1.4, 1.35, 1.4, 'du'); b.box('piedra', x, 2.05, 0, 1.68, 0.2, 1.68);
      b.box('marmol', x, 0.86, 0.71, 1.08, 1.02, 0.03, 'b'); for (let i = 0; i < 5; i++) b.box('hierro', x - (i === 4 ? 0.16 : 0), 1.68 - i * 0.165, 0.728, i === 4 ? 0.5 : 0.84 - (i % 2) * 0.1, 0.05, 0.006, 'bud');
      const y = 2.25, hc = h - y; column(b, x, 0, y, hc, 0.46, { kind: 'roman', seg: 12, mat: 'marmol' }); b.box('piedra', x, h, 0, 0.8, 0.26, 0.8, 'd'); figure(b, 'piedra', x, h + 0.26, 0, 1.95, s < 0 ? 'hercules' : 'cesar', 8); b.solid(x, 0, 0, 2.1, 2.25, 2.1); b.solid(x, 2.25, 0, 0.95, hc, 0.95); b.mark(s < 0 ? 'hercules' : 'cesar', x, h + 0.26, 0); } return b.done('herculesColumns'); };

  // ---------------------------------------------------------------- small pieces
  U.niche = ({ w = 1.6, h = 2.4, mat = 'piedra' } = {}) => { const b = new B(M), t = 0.36, X = w / 2 + t, y0 = 0.62, D = 0.75, H = y0 + h + 0.72, z = D / 2, c = curve('round', w, { segs: 24 }), sp = y0 + h - c.rise;
    // half-round apse with a scallop shell for a ceiling
    const ring = [[-w / 2, y0], ...lift(c.off(0), sp), [w / 2, y0]]; b.poly(mat, [[-X, 0], [X, 0], [X, H], [-X, H]], z, 1, [ring]); const n = b.fino ? 64 : 16, nj = b.fino ? (c.pieces[0].length - 1) / 2 : 6, a = w / 2, dz = Math.min(a, D - 0.08) / a;
    b.grid(mat, range(n + 1, i => { const q = PI - i / n * PI; return [V(Math.cos(q) * a, y0, z - Math.sin(q) * a * dz), V(Math.cos(q) * a, sp, z - Math.sin(q) * a * dz)]; })); 
    b.grid(mat, range(n + 1, i => { const q = PI - i / n * PI; return range(nj + 1, j => { const e = j / nj * PI / 2, k = 1 - (b.fino ? 0.5 - 0.5 * Math.cos(i / n * 16 * PI) : i % 2) * (0.07 * Math.sin(e * 2) + 0.05 * Math.cos(e) * (b.fino ? Math.min(1, e * 5) : j > 0)), x = Math.cos(q), s = Math.sin(q); return V(x * a * Math.cos(e) * k, sp + Math.sin(e) * a * (0.02 + 0.98 * k), z - s * Math.cos(e) * a * dz * k); }); }));
    b.floor(mat, range(n + 1, i => { const q = PI - i / n * PI; return [Math.cos(q) * a, z - Math.sin(q) * a * dz]; }).reverse(), y0); 
    b.edge(mat, [[X, 0], [X, H]], -z, z); b.edge(mat, [[-X, H], [-X, 0]], -z, z); b.edge(mat, [[X, H], [-X, H]], -z, z); b.poly(mat, [[-X, 0], [X, 0], [X, H], [-X, H]], -z, -1);
    b.box(mat, 0, 0, z + 0.03, X * 2 + 0.06, 0.24, 0.1, 'b'); b.box(mat, 0, y0 - 0.17, z + 0.12, w + 0.5, 0.17, 0.26, 'b'); for (const s of [-1, 1]) { b.box(mat, s * (w / 2 + t / 2), y0, z + 0.03, t - 0.1, sp - y0 - 0.13, 0.06, 'b'); b.box(mat, s * (w / 2 + t / 2), sp - 0.13, z + 0.05, t, 0.13, 0.12, 'b'); } archivolt(b, mat, c, sp, z, [[0, 0.12, 0.05], [0.12, 0.26, 0.09]]); b.box(mat, 0, H - 0.16, z + 0.07, X * 2 + 0.14, 0.16, 0.16, 'b'); b.box(mat, 0, H, 0.06, X * 2 + 0.26, 0.09, D + 0.24);
    b.solid(0, 0, 0, X * 2, y0, D); for (const s of [-1, 1]) b.solid(s * (w / 2 + t / 2), y0, 0, t, H - y0, D); b.solid(0, y0, -z + 0.05, w, H - y0, 0.1); b.mark('seat', 0, y0, z - a * dz * 0.5); return b.done('niche'); };

  U.fountain = ({ kind = 'patio' } = {}) => { const b = new B(M); let pool;
    if (kind === 'wall') { const W = 2.4, H = 2.7, z = -0.2, c = curve('polylobed', 1.6, { lobes: 7, lobeSegs: 4 }), sp = 1.45; b.box('cal', 0, 0, -0.35, W, H, 0.3, 'd'); b.box('azulejoA', 0, 0.55, z + 0.01, W - 0.3, H - 0.85, 0.03, 'b'); archPanel(b, 'yeso', -W / 2, W / 2, 0.55, H - 0.02, c, 0, sp, z, z + 0.14, { back: false, foot: 0.8 }); b.edge('yeso', [[W / 2, 0.55], [W / 2, H]], z, z + 0.14); b.edge('yeso', [[-W / 2, H], [-W / 2, 0.55]], z, z + 0.14); b.ribbon('yeso', lift(c.off(0.06, 18), sp), 0.08, 0.04, z + 0.14); b.box('azulejoB', 0, H - 0.24, z + 0.15, W, 0.14, 0.03, 'bud'); b.box('yeso', 0, H - 0.05, -0.26, W + 0.16, 0.1, 0.56);
      const w = 2.0, dd = 0.95, zc = z + 0.14 + dd / 2, t = 0.15, hb = 0.6; for (const [x, zz, sx, sz] of [[0, zc + dd / 2 - t / 2, w, t], [-w / 2 + t / 2, zc - t / 2, t, dd - t], [w / 2 - t / 2, zc - t / 2, t, dd - t]]) { b.box('azulejoC', x, 0, zz, sx, hb, sz, 'du'); b.box('marmol', x, hb, zz, sx + 0.07, 0.07, sz + 0.07); } b.floor('azulejoB', [[-w / 2, zc - dd / 2], [w / 2, zc - dd / 2], [w / 2, zc + dd / 2], [-w / 2, zc + dd / 2]], 0.2);
      b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 1.35, z + 0.025), () => b.loft('bronce', [[[0.15, 0], [0.12, 0.05], [0, 0.07]]], 12)); b.tube('bronce', [V(0, 1.35, z + 0.05), V(0, 1.36, z + 0.2), V(0, 1.31, z + 0.27)], 0.022, 6); b.mark('jet', 0, 1.3, z + 0.28); pool = { w: w - 2 * t, d: dd - t, y: 0.52, pos: [0, 0.52, zc - t / 2] }; b.solid(0, 0, -0.35, W, H, 0.3); for (const [x, zz, sx, sz] of [[0, zc + dd / 2 - t / 2, w, t], [-w / 2 + t / 2, zc - t / 2, t, dd - t], [w / 2 - t / 2, zc - t / 2, t, dd - t]]) b.solid(x, 0, zz, sx, 0.67, sz); b.solid(0, 0, zc - t / 2, w - 2 * t, 0.2, dd - t); }
    else { if (M.piezas?.fuente) b.piece('enseres', M.piezas.fuente); else { b.loft('marmol', [[[1.32, 0, 0.0], [1.32, 0.1]], [[1.32, 0.1], [1.2, 0.1]], [[1.2, 0.1], [1.16, 0.22], [1.22, 0.36], [1.26, 0.4]], [[1.26, 0.4], [1.26, 0.45]], [[1.26, 0.45], [1.1, 0.45]], [[1.1, 0.45], [1.02, 0.28], [0.6, 0.2], [0, 0.2]]], 32);
      // upper cup with a gadrooned bowl
      b.loft('marmol', [[[0.17, 0.2], [0.13, 0.3], [0.08, 0.5], [0.1, 0.62], [0.07, 0.68]], [[0.07, 0.68], [0.3, 0.76], [0.44, 0.88]], [[0.44, 0.88], [0.4, 0.88]], [[0.4, 0.88], [0.24, 0.81], [0.05, 0.8]], [[0.05, 0.8], [0.045, 0.98], [0.06, 1.02], [0.02, 1.08], [0, 1.08]]], 16); } b.loft('azulejoA', [[[1.75, 0.012], [1.34, 0.013]]], 32); b.mark('jet', 0, 1.09, 0); pool = { r: 1.08, w: 2.16, d: 2.16, y: 0.4, round: true, pos: [0, 0.4, 0] }; 
      // solid as it is seen: a round rim one can stand on, a basin to step down into, the cup on its foot. It was one block, and she could walk on the water.
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; b.with(new THREE.Matrix4().makeRotationY(a), () => b.solid(0, 0, 1.17, 0.66, 0.45, 0.2)); } b.solid(0, 0, 0, 1.9, 0.2, 1.9); b.round(0, 0.2, 0, 0.42, 0.67); }
    const G = b.done('fountain'); G.userData.pool = pool; return G; };

  U.well = () => { const b = new B(M); b.loft('piedra', [[[1.05, 0], [1.05, 0.14]], [[1.05, 0.14], [0.74, 0.14]], [[0.74, 0.14], [0.7, 0.7]], [[0.8, 0.7], [0.82, 0.82]], [[0.82, 0.82], [0.54, 0.82]], [[0.54, 0.82], [0.54, 0.05]]], 20); b.loft('negro', [[[0.54, 0.05], [0, 0.05]]], 20); b.loft('azulejoB', [[[0.727, 0.335], [0.741, 0.34]], [[0.741, 0.34], [0.726, 0.56]], [[0.726, 0.56], [0.71, 0.565]]], 20);
    // iron arch with a scroll, pulley, rope and bucket
    const p = [V(-0.68, 0.8, 0), V(-0.68, 1.75, 0), ...range(11, i => { const a = PI - i / 10 * PI; return V(Math.cos(a) * 0.68, 1.85 + Math.sin(a) * 0.55, 0); }), V(0.68, 1.75, 0), V(0.68, 0.8, 0)]; b.tube('hierro', p, 0.028, 5); for (const s of [-1, 1]) b.tube('hierro', range(9, i => { const a = i / 8 * PI * 1.6; return V(s * (0.56 - Math.sin(a) * 0.12 * (1 - i / 14)), 1.75 - Math.cos(a) * 0.14 * (1 - i / 14), 0); }), 0.014, 4); b.tube('hierro', [V(0, 2.4, 0), V(0, 2.55, 0), V(0, 2.72, 0)], t => 0.03 * (1.1 - t), 4); b.box('hierro', -0.13, 2.5, 0, 0.26, 0.03, 0.03); b.box('hierro', 0.07, 2.5, 0, 0.26, 0.03, 0.03);
    b.tube('hierro', [V(0, 2.4, 0), V(0, 2.18, 0)], 0.014, 4); b.with(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 2.08, -0.03), () => b.loft('madera', [[[0.0, 0], [0.13, 0]].reverse(), [[0.13, 0], [0.1, 0.03], [0.13, 0.06]], [[0.13, 0.06], [0, 0.06]]].map((g, i) => i ? g : g.slice().reverse()), 12)); b.tube('cuerda', [V(0.11, 2.08, 0), V(0.11, 1.32, 0)], 0.011, 4); b.tube('cuerda', [V(-0.11, 2.08, 0), V(-0.12, 1.3, 0), V(-0.3, 0.84, 0.3), V(-0.56, 0.86, 0.42)], 0.011, 4);
    b.loft('madera', [[[0, 0.92], [0.1, 0.92]], [[0.1, 0.92], [0.14, 1.16]], [[0.14, 1.16], [0.12, 1.16]], [[0.12, 1.16], [0, 1.1]]], 10, 0.11); b.loft('hierro', [[[0.128, 1.08], [0.134, 1.11]]], 10, 0.11); b.tube('hierro', range(7, i => V(0.11 + Math.cos(PI - i / 6 * PI) * 0.135, 1.15 + Math.sin(i / 6 * PI) * 0.18, 0)), 0.009, 4); b.round(0, 0, 0, 0.82, 0.82); b.round(0, 0, 0, 1.05, 0.14);
    // an iron grille lies over the mouth: one can stand there, and sees on what
    for (let i = -4; i <= 4; i++) { const o = i * 0.125, l = Math.sqrt(0.6 * 0.6 - o * o) * 2; b.box('hierro', o, 0.815, 0, 0.026, 0.02, l); if (i % 2 === 0) b.box('hierro', 0, 0.822, o, l, 0.02, 0.026); }
    b.mark('mouth', 0, 0.82, 0); b.mark('bucket', 0.11, 0.92, 0); return b.done('well'); };

  // ---------------------------------------------------------------- the Giralda, seen from far
  U.giralda = ({ h = 60 } = {}) => { const b = new B(M), k = h / 104; b.with(new THREE.Matrix4().makeScale(k, k, k), () => { const W = 13.6, f = W / 2, S = 51; const net = (x0, x1, y0, y1) => { const cw = (x1 - x0) / 2, ch = (y1 - y0) / 5, m = ch / cw, H = y1 - y0, W0 = x1 - x0; for (let i = 1 - 5; i < 2; i++) { const t0 = Math.max(0, -i * cw), t1 = Math.min(H / m, W0 - i * cw); if (t1 - t0 < 0.1) continue; for (const s of [0, 1]) b.ribbon('albero', [t0, t1].map(t => { const x = i * cw + t; return [s ? x1 - x : x0 + x, y0 + t * m]; }), 0.32, 0.12, 6.84, true); } };
      const face = fn => { for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => fn(i)); };
      b.box('piedra', 0, 0, 0, W + 0.5, 3, W + 0.5, 'd'); b.box('ladrillo', 0, 3, 0, W, S - 3, W, 'du');
      face(() => { // three vertical registers: windows between two nets
        for (const s of [-1, 1]) for (const [y0, y1] of [[17, 29.5], [30.5, 43]]) { const x = s * 4.35; b.box('barro', x, y0 - 0.2, f + 0.02, 3.7, y1 - y0 + 0.4, 0.04, 'bud'); net(x - 1.6, x + 1.6, y0, y1); }
        for (const y of [8, 17.5, 26, 34.5]) { b.box('albero', 0, y - 0.5, f + 0.1, 3.6, 6.4, 0.2, 'b'); for (const s of [-1, 1]) { const c = curve('horseshoe', 1.0, { segs: 5 }); b.poly('negro', [[s * 0.72 - 0.5, y], ...lift(c.off(0), y + 2.9, s * 0.72), [s * 0.72 + 0.5, y]], f + 0.22, 1); } b.box('marmol', 0, y, f + 0.3, 0.2, 3, 0.2, 'bdulr'); b.box('piedra', 0, y - 0.6, f + 0.6, 3.6, 0.35, 1.2, 'b'); }
        b.box('albero', 0, 44, f + 0.05, W - 0.8, 5.2, 0.1, 'b'); for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.8; b.poly('barro', [[x - 0.62, 44.5], [x + 0.62, 44.5], [x + 0.62, 47], [x, 48.4], [x - 0.62, 47]], f + 0.12, 1); } });
      b.box('piedra', 0, S - 0.9, 0, W + 1.2, 0.9, W + 1.2); // belfry: brick mass opened by arches, bells in them
      const By = S, Bh = 12.5; b.box('negro', 0, By, 0, W - 3.2, Bh, W - 3.2, 'du'); face(() => { const bays = [[-4.6, 2.3], [0, 3.6], [4.6, 2.3]]; let x0 = -f; for (const [x, w] of bays) { const c = curve('round', w, { segs: 6 }), x1 = x === 4.6 ? f : x + w / 2 + (x < 0 ? 0.55 : 0.5), sp = By + (w > 3 ? 6.8 : 6.2); archPanel(b, 'albero', x0, x1, By, By + Bh, c, x, sp, f - 1.3, f, { back: false }); x0 = x1; b.at(x, 0, f - 0.8, 0, () => b.loft('bronce', [[[w * 0.36, By + 3], [w * 0.24, By + 4], [0, By + 5.4]]], w > 3 ? 6 : 4)); b.box('piedra', x, By, f - 0.2, w, 1.4, 0.3, 'bdlr'); } for (const x of [-6.35, -2.65, 2.65, 6.35]) b.box('piedra', x, By, f + 0.15, 0.6, Bh, 0.3, 'bdu'); });
      const T1 = By + Bh; b.box('piedra', 0, T1, 0, W + 1.4, 1.1, W + 1.4); face(() => { b.box('piedra', 0, T1 + 1.1, f + 0.3, W + 0.6, 1.1, 0.3, 'd'); }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.loft('bronce', [[[0.5, T1 + 2.2], [0.8, T1 + 3.2], [0.3, T1 + 4], [0, T1 + 5.6]]], 4, sx * f, sz * f); }
      const sq = (y, hh, w, m, op) => { b.box(m, 0, y, 0, w, hh, w, 'du'); b.box('piedra', 0, y + hh - 0.7, 0, w + 1, 0.7, w + 1); face(() => { for (let i = -op; i <= op; i++) { const x = i * w / (op * 2 + 1.2), q = w * 0.095; b.poly('negro', [[x - q, y + 1], [x + q, y + 1], [x + q, y + hh * 0.6], [x + q * 0.7, y + hh * 0.7], [x, y + hh * 0.75], [x - q * 0.7, y + hh * 0.7], [x - q, y + hh * 0.6]], w / 2 + 0.03, 1); } }); };
      sq(T1 + 1.1, 9.2, 9.4, 'albero', 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.loft('bronce', [[[0.35, T1 + 10.3], [0.5, T1 + 11], [0, T1 + 12.6]]], 4, sx * 4.4, sz * 4.4); sq(T1 + 10.3, 6.4, 6.4, 'albero', 1); const y3 = T1 + 16.7; b.loft('albero', [[[2.3, y3], [2.3, y3 + 5]]], 12); b.loft('piedra', [[[2.8, y3 + 5], [2.8, y3 + 5.5]], [[2.8, y3 + 5.5], [1.7, y3 + 5.6]]], 12); for (let i = 0; i < 6; i++) b.at(0, 0, 0, i * PI / 3, () => b.box('negro', 0, y3 + 1, 2.22, 1.1, 3, 0.1, 'bud'));
      b.loft('albero', [[[1.6, y3 + 5.6], [1.6, y3 + 7.4]]], 10); b.loft('azulejoB', [[[1.9, y3 + 7.4], [1.75, y3 + 8.5], [1.1, y3 + 9.5], [0.35, y3 + 10]]], 10); b.loft('oro', [[[0.3, y3 + 9.9], [0.75, y3 + 10.6], [0.3, y3 + 11.3], [0.2, y3 + 11.4]]], 8); const top = y3 + 11.3, fs = (104 - top) / 1.28; figure(b, 'bronce', 0, top, 0, fs, 'giraldillo', 6, 0.5); b.mark('giraldillo', 0, top, 0); b.mark('bells', 0, By + 4, 0); });
    return b.done('giralda'); };

  // ---------------------------------------------------------------- the sky of Below
  U.rootsCeiling = ({ w = 60, d = 60, y = 22, seed = 7, grates = 5 } = {}) => { const b = new B(M), r = rng(seed), n = 14; const sky = (x, z) => { const q = Math.min(1.4, (2 * x / w) ** 2 + (2 * z / d) ** 2); return y + 2.2 - 4.5 * q + Math.sin(x * 0.41 + seed) * Math.cos(z * 0.37) * 0.7 + Math.sin(x * 0.17 - z * 0.23) * 0.6; };
    const holes = range(grates, i => i ? [(Math.cos(i * 2.4 + seed) * (0.14 + 0.24 * i / grates)) * w, (Math.sin(i * 2.4 + seed) * (0.14 + 0.24 * i / grates)) * d] : [0, 0]);
    b.grid('tronco', range(n + 1, i => range(n + 1, j => { const x = (i / n - 0.5) * w, z = (j / n - 0.5) * d; return V(x, sky(x, z), z); })));
    const root = (p, dir, len, rad, sides, segs, lvl) => { const path = [p.clone()], q = p.clone(), v = dir.clone(); for (let i = 0; i < segs; i++) { v.x += (r() - 0.5) * 0.75; v.z += (r() - 0.5) * 0.75; v.y -= 0.3; v.normalize(); q.addScaledVector(v, len / segs); path.push(q.clone()); } b.tube('tronco', path, t => rad * (1 - t * 0.92), sides);
      if (lvl) for (let k = 0; k < (lvl > 1 ? 4 : 2); k++) { const i = 1 + Math.floor(r() * (segs - 1)), a = r() * PI * 2; root(path[i], V(Math.cos(a), -0.5 - r() * 0.6, Math.sin(a)).normalize(), len * (0.32 + r() * 0.3), rad * (1 - i / segs * 0.9) * 0.6, 3, 2, 0); } };
    const clumps = 27; for (let c = 0; c < clumps; c++) { const t = Math.sqrt((c + 0.5) / clumps) * 0.47, a = c * 2.39996 + r(); let x = Math.cos(a) * t * w, z = Math.sin(a) * t * d; for (const [hx, hz] of holes) { const e = Math.hypot(x - hx, z - hz); if (e < 3) { x = hx + (x - hx) / (e || 1) * 3; z = hz + (z - hz) / (e || 1) * 3; } }
      const big = 0.7 + r() * 0.7, m = 4; for (let k = 0; k < m; k++) { const q = k / m * PI * 2 + r(), o = 0.3 + r() * 0.5; root(V(x + Math.cos(q) * o, sky(x, z) + 0.5, z + Math.sin(q) * o), V(Math.cos(q) * 0.55, -0.8, Math.sin(q) * 0.55).normalize(), (k ? 2.5 + r() * 3 : 5.5 + r() * 3) * big, (k ? 0.17 : 0.3) * big + 0.05, k ? 3 : 4, k ? 4 : 5, k === 0 ? 2 : k === 1 ? 1 : 0); } }
    holes.forEach(([x, z], i) => { const yy = sky(x, z) - 0.75, R = 0.95; b.loft('hierro', [[[R + 0.2, yy], [R + 0.2, yy + 1.2]], [[R, yy], [R + 0.2, yy]]], 12, x, z); b.loft('hierro', [[[R, yy + 0.3], [R, yy]]], 12, x, z); b.floor('cal', range(12, k => [x + Math.cos(k / 12 * PI * 2) * R, z + Math.sin(k / 12 * PI * 2) * R]), yy + 0.28, [], -1); for (let k = -2; k <= 2; k++) { const l = 2 * Math.sqrt(R * R - (k * 0.33) ** 2); b.box('hierro', x + k * 0.33, yy + 0.02, z, 0.09, 0.08, l, 'ufb'); } b.box('hierro', x, yy + 0.01, z, 2 * R, 0.08, 0.12, 'ulr'); b.mark(`grate${i}`, x, yy - 0.05, z); b.lamp(x, yy - 2.6, z, { color: 0x9db8ff, intensity: 1.6, range: 14 }); });
    return b.done('rootsCeiling'); };
  return twofold(U);
}

// ------------------------------------------------------------------ for tests/preview.html
export function demo(THREE_, M, view = 'arch', query) { const U = makeMonu(M), num = (k, d) => query?.has(k) ? +query.get(k) : d, str = (k, d) => query?.get(k) || d;
  const water = g => { const p = g.userData.pool; if (!p || query?.has('dry')) return g; const m = new THREE.Mesh(p.round ? new THREE.CircleGeometry(p.r, 32) : new THREE.PlaneGeometry(p.w, p.d), new THREE.MeshStandardMaterial({ color: 0x0a2a30, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.82 })); m.rotation.x = -PI / 2; m.position.set(...p.pos); g.add(m); return g; };
  if (view === 'court') { const g = water(U.patio({ gateGap: 4.9 })), G = U.gate({}), a = num('open', 0); for (const l of G.userData.lights) g.userData.lights.push({ ...l, pos: l.pos.map((v, i) => v + g.userData.anchors.gate[i]) }); G.position.set(...g.userData.anchors.gate); G.getObjectByName('leafL').rotation.y = a; G.getObjectByName('leafR').rotation.y = -a; g.add(G); return g; }
  if (view === 'arches') { const g = new THREE.Group(); ['horseshoe', 'polylobed', 'round', 'pointed'].forEach((kind, i) => { const a = U.arch({ kind, mat: str('mat', 'yeso') }); a.position.x = (i - 1.5) * 5; g.add(a); }); return g; }
  if (view === 'columns') { const g = new THREE.Group(); ['nasrid', 'roman', 'pier'].forEach((kind, i) => { const a = U.column({ kind }); a.position.x = (i - 1) * 1.5; g.add(a); }); return g; }
  const o = {}; for (const k of ['kind', 'mat', 'ends']) if (query?.has(k)) o[k] = query.get(k); for (const k of ['span', 'h', 'w', 'bays', 'towers', 'len', 'seed']) if (query?.has(k)) o[k] = +query.get(k); for (const k of ['upper', 'columns', 'alfiz']) if (query?.has(k)) o[k] = query.get(k) !== '0';
  const g = water((U[view] || U.arch)(o)), a = num('open', 0); if (a) { const L = g.getObjectByName('leafL'), R = g.getObjectByName('leafR'); if (L) L.rotation.y = a; if (R) R.rotation.y = -a; } return g; }
