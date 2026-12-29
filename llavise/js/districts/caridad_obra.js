// Masonry for the Hospital de la Caridad (js/districts/caridad.js): what the common kits have no part for. One small builder that gathers triangles by material
// (plain position, normal, uv in metres, so everything merges with the rest of the level), and on it the Tuscan columns with their double block, round arches with an
// ochre moulding, barrel and groin vaults, the dome, cornices, the pews, the rose bushes and the framed pictures.
import * as THREE from 'three';
import { rng } from '../core.js';

export const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Obra {
  /** (cx, cz): the middle of what is built; coordinates stay those of the level (the world merges by the place of a part, so that far parts can be left undrawn). */
  constructor(w, cx = 0, cz = 0) { this.w = w; this.c = [cx, cz]; this.b = new Map(); this.m = new THREE.Matrix4().setPosition(-cx, 0, -cz); this.st = []; this.col = []; this.lights = []; this.anchors = {}; }
  at(x, y, z, ry, f, s = 1) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)).scale(V(s, s, s)); f(this); this.m = this.st.pop(); return this; }
  buf(mat) { let q = this.b.get(mat); if (!q) this.b.set(mat, q = { p: [], n: [], u: [], i: [] }); return q; }
  /** Four corners counter-clockwise seen from the front. uv: four pairs, or metres of the plane it lies in. */
  quad(mat, a, b, c, d, uv = null) {
    const q = this.buf(mat), k = q.p.length / 3, e1 = V(...b).sub(V(...a)), e2 = V(...d).sub(V(...a)); let n = e1.clone().cross(e2); if (n.lengthSq() < 1e-12) n = V(...c).sub(V(...a)).cross(V(...d).sub(V(...a))); n.normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), P = [a, b, c, d], N = n.clone().transformDirection(this.m);
    P.forEach((p, i) => { const v = V(...p).applyMatrix4(this.m); q.p.push(v.x, v.y, v.z); q.n.push(N.x, N.y, N.z); if (uv) q.u.push(...uv[i]); else if (ay >= ax && ay >= az) q.u.push(v.x, v.z); else if (ax >= az) q.u.push(p[2], p[1]); else q.u.push(p[0], p[1]); });
    q.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  /** f(u, v) -> [x, y, z] over a grid, u and v 0..1; uv(u, v) -> pair, metres by default (su, sv: the size of the sheet). Seen from the side where u x v points. */
  surf(mat, nu, nv, f, { su = 1, sv = 1, uv = null, flip = false } = {}) {
    const q = this.buf(mat), k = q.p.length / 3, e = 1e-3, s = flip ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = V(...f(u, v)), du = V(...f(Math.min(1, u + e), v)).sub(V(...f(Math.max(0, u - e), v))), dv = V(...f(u, Math.min(1, v + e))).sub(V(...f(u, Math.max(0, v - e))));
      let n = du.cross(dv); if (n.lengthSq() < 1e-16) { const v2 = v < 0.5 ? v + 0.02 : v - 0.02; n = V(...f(Math.min(1, u + e), v2)).sub(V(...f(Math.max(0, u - e), v2))).cross(V(...f(u, Math.min(1, v2 + e))).sub(V(...f(u, Math.max(0, v2 - e))))); }
      n.normalize().multiplyScalar(s).transformDirection(this.m); p.applyMatrix4(this.m); q.p.push(p.x, p.y, p.z); q.n.push(n.x, n.y, n.z); const t = uv ? uv(u, v) : [u * su, v * sv]; q.u.push(t[0], t[1]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; flip ? q.i.push(a, c, b, a, d, c) : q.i.push(a, b, c, a, c, d); }
    return this;
  }
  /** A box by its centre at the bottom: x, y0, z, sizes; skip: letters of the faces left out (l r u d f b, f = +z). */
  box(mat, x, y, z, sx, sy, sz, skip = '') {
    const a = x - sx / 2, b = x + sx / 2, c = y, d = y + sy, e = z - sz / 2, f = z + sz / 2, S = k => !skip.includes(k);
    if (S('f')) this.quad(mat, [a, c, f], [b, c, f], [b, d, f], [a, d, f]); if (S('b')) this.quad(mat, [b, c, e], [a, c, e], [a, d, e], [b, d, e]);
    if (S('r')) this.quad(mat, [b, c, f], [b, c, e], [b, d, e], [b, d, f]); if (S('l')) this.quad(mat, [a, c, e], [a, c, f], [a, d, f], [a, d, e]);
    if (S('u')) this.quad(mat, [a, d, f], [b, d, f], [b, d, e], [a, d, e]); if (S('d')) this.quad(mat, [a, c, e], [b, c, e], [b, c, f], [a, c, f]); return this;
  }
  /** Turned on a wheel: prof = [[radius, y], ...] from the bottom up. Sharp corners where a point is given twice. */
  lathe(mat, x, y, z, prof, seg = 16, { a0 = 0, a1 = 2 * PI } = {}) {
    let run = [prof[0]]; const go = r => { if (r.length < 2) return; const n = r.length - 1; let L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
      const q = this.buf(mat), k = q.p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, i / seg), p = r[Math.max(0, j - 1)], s = r[Math.min(n, j + 1)], tx = s[0] - p[0], ty = s[1] - p[1], l = Math.hypot(tx, ty) || 1, R = Math.max(0.0005, r[j][0]);
        const P = V(x + Math.cos(a) * R, y + r[j][1], z - Math.sin(a) * R).applyMatrix4(this.m), N = V(Math.cos(a) * ty / l, -tx / l, -Math.sin(a) * ty / l).transformDirection(this.m); q.p.push(P.x, P.y, P.z); q.n.push(N.x, N.y, N.z); q.u.push((a1 - a0) * i / seg * Math.max(...prof.map(t => t[0])), L[j]); }
      for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const a = k + j * (seg + 1) + i; q.i.push(a, a + 1, a + seg + 2, a, a + seg + 2, a + seg + 1); } };
    for (let i = 1; i < prof.length; i++) { if (prof[i][0] === prof[i - 1][0] && prof[i][1] === prof[i - 1][1]) { go(run); run = [prof[i]]; } else run.push(prof[i]); } go(run); return this;
  }
  /** A moulding: the profile [[out, up], ...] carried along a path of points in the plane, out = towards the left of travel seen from above. closed for a ring. */
  run(mat, path, prof, { closed = false, y = 0 } = {}) {
    const n = path.length, dir = i => { const a = path[(i + n) % n], b = path[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const off = i => { const d1 = closed || i > 0 ? dir(i - 1) : dir(0), d2 = closed || i < n - 1 ? dir(i) : dir(n - 2), n1 = [d1[1], -d1[0]], n2 = [d2[1], -d2[0]], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k]; };
    let L = 0; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = path[i], b = path[(i + 1) % n], oa = off(i), ob = off((i + 1) % n), l = Math.hypot(b[0] - a[0], b[1] - a[1]); let q = 0;
      for (let k = 1; k < prof.length; k++) { const [o0, u0] = prof[k - 1], [o1, u1] = prof[k], h = Math.hypot(o1 - o0, u1 - u0), P = (c, o, r, u) => [c[0] + o[0] * r, y + u, c[1] + o[1] * r];
        this.quad(mat, P(b, ob, o0, u0), P(a, oa, o0, u0), P(a, oa, o1, u1), P(b, ob, o1, u1), [[L + l, q], [L, q], [L, q + h], [L + l, q + h]]); q += h; } L += l; } return this;
  }
  /** A round bar through points. */
  tube(mat, pts, r, seg = 6) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = Math.max(1, pts.length === 2 ? 1 : pts.length * 3), g = new THREE.TubeGeometry(pts.length === 2 ? new THREE.LineCurve3(V(...pts[0]), V(...pts[1])) : c, n, r, seg, false); return this.geo(mat, g); }
  geo(mat, g, M = null) { const q = this.buf(mat), k = q.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, m = M ? this.m.clone().multiply(M) : this.m; for (let i = 0; i < P.count; i++) { const v = V(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m), n = V(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(m); q.p.push(v.x, v.y, v.z); q.n.push(n.x, n.y, n.z); q.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); } const I = g.index; if (I) for (let i = 0; i < I.count; i++) q.i.push(k + I.getX(i)); else for (let i = 0; i < P.count; i++) q.i.push(k + i); return this; }
  solid(x, y, z, sx, sy, sz, ry = 0, nav = true) { const p = V(x, y + sy / 2, z).applyMatrix4(this.m), e = new THREE.Euler().setFromRotationMatrix(this.m, 'YXZ'); this.col.push({ type: 'box', size: [sx, sy, sz], pos: p.toArray(), rotY: e.y + ry, nav }); return this; }
  light(x, y, z, o = {}) { this.lights.push({ pos: V(x, y, z).applyMatrix4(this.m).toArray(), color: 0xffb45e, intensity: 1, range: 9, ...o }); return this; }
  mark(n, x, y, z) { this.anchors[n] = V(x, y, z).applyMatrix4(this.m).toArray(); return this; }
  group(name = 'obra') { const g = new THREE.Group(); g.name = name; for (const [mat, q] of this.b) { if (!q.i.length) continue; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); G.setIndex(q.i); g.add(new THREE.Mesh(G, typeof mat === 'string' ? this.w.M[mat] : mat)); } g.userData = { colliders: this.col, lights: this.lights, anchors: this.anchors }; return g; }
  put() { return this.w.add(this.group(), this.c[0], this.c[1], 0, 0); }

  // ---------------------------------------------------------------- the orders
  /** A Tuscan column of h metres to the top of its abacus, with the double block of the Caridad above it if block > 0. */
  column(x, z, y, h, r, { mat = 'marmol', block = 0, bmat = 'cal', seg = 18, solid = true } = {}) {
    const R = r, b = R * 0.9, t = R * 0.86;
    this.box(mat, x, y, z, R * 2.7, R * 0.42, R * 2.7, 'd').lathe(mat, x, y + R * 0.42, z, [[R * 1.32, 0], [R * 1.4, R * 0.14], [R * 1.32, R * 0.28], [R * 1.12, R * 0.32], [R * 1.12, R * 0.42], [R, R * 0.52], [R, R * 0.52], [R * 1.0, h * 0.3], [b, h * 0.62], [t, h - R * 1.75], [t, h - R * 1.75], [t * 1.14, h - R * 1.7], [t * 1.14, h - R * 1.58], [t, h - R * 1.54], [t, h - R * 1.2], [t * 1.1, h - R * 1.12], [t * 1.42, h - R * 0.82]].map(p => [p[0], Math.min(p[1], h - R * 0.8)]), seg);
    this.box(mat, x, y + h - R * 0.4, z, R * 2.75, R * 0.4, R * 2.75);
    if (block) { const k = R * 2.5; this.box(bmat, x, y + h, z, k, block * 0.42, k, 'd').box(bmat, x, y + h + block * 0.42, z, k * 1.16, block * 0.12, k * 1.16).box(bmat, x, y + h + block * 0.54, z, k, block * 0.32, k, 'd').box(bmat, x, y + h + block * 0.86, z, k * 1.2, block * 0.14, k * 1.2); }
    if (solid) this.solid(x, y, z, R * 2.5, h, R * 2.5); return this;
  }
  /** A wall on round arches along x from x0 to x1 at z, t thick: arches [[centre, radius], ...] spring at y and the wall goes up to top. trim: ochre archivolt on both faces. */
  arches(mat, x0, x1, z, t, y, top, list, { trim = 'albero', tw = 0.17, seg = 14, soffit = null, faces = 'fb' } = {}) {
    const L = [...list].sort((a, b) => a[0] - b[0]), zf = z + t / 2, zb = z - t / 2; let p = x0;
    const face = (a, b, c, d) => { if (faces.includes('f')) this.quad(mat, [a, b, zf], [c, b, zf], [c, d, zf], [a, d, zf]); if (faces.includes('b')) this.quad(mat, [c, b, zb], [a, b, zb], [a, d, zb], [c, d, zb]); };
    for (const [c, r] of L) { if (c - r - p > 1e-3) { face(p, y, c - r, top); this.quad(mat, [p, y, zb], [c - r, y, zb], [c - r, y, zf], [p, y, zf]); } p = c + r;
      for (let i = 0; i < seg; i++) { const a = PI - PI * i / seg, b = PI - PI * (i + 1) / seg, xa = c + Math.cos(a) * r, ya = y + Math.sin(a) * r, xb = c + Math.cos(b) * r, yb = y + Math.sin(b) * r;
        if (faces.includes('f')) this.quad(mat, [xa, ya, zf], [xb, yb, zf], [xb, top, zf], [xa, top, zf]); if (faces.includes('b')) this.quad(mat, [xb, yb, zb], [xa, ya, zb], [xa, top, zb], [xb, top, zb]); this.quad(soffit ?? mat, [xa, ya, zb], [xb, yb, zb], [xb, yb, zf], [xa, ya, zf]); }
      if (trim) for (const s of [1, -1]) if (faces.includes(s > 0 ? 'f' : 'b')) { const z0 = s > 0 ? zf : zb, z1 = z0 + s * 0.045; for (let i = 0; i < seg; i++) { const a = PI - PI * i / seg, b = PI - PI * (i + 1) / seg, P = (q, R, zz) => [c + Math.cos(q) * R, y + Math.sin(q) * R, zz], R0 = r - 0.012, R1 = r + tw, l0 = i * r * PI / seg, l1 = (i + 1) * r * PI / seg, uv = [[l0, 0], [l1, 0], [l1, tw], [l0, tw]];
        if (s > 0) this.quad(trim, P(a, R0, z1), P(b, R0, z1), P(b, R1, z1), P(a, R1, z1), uv).quad(trim, P(a, R1, z1), P(b, R1, z1), P(b, R1, z0), P(a, R1, z0), uv).quad(trim, P(b, R0, z1), P(a, R0, z1), P(a, R0, z0), P(b, R0, z0), uv);
        else this.quad(trim, P(b, R0, z1), P(a, R0, z1), P(a, R1, z1), P(b, R1, z1), uv).quad(trim, P(b, R1, z1), P(a, R1, z1), P(a, R1, z0), P(b, R1, z0), uv).quad(trim, P(a, R0, z1), P(b, R0, z1), P(b, R0, z0), P(a, R0, z0), uv); } } }
    if (x1 - p > 1e-3) { face(p, y, x1, top); this.quad(mat, [p, y, zb], [x1, y, zb], [x1, y, zf], [p, y, zf]); } return this;
  }
  /** Half a cylinder overhead, seen from below: along x from x0 to x1, over z0..z1, springing at y. h: its rise (half the span if left out). */
  barrel(mat, x0, x1, z0, z1, y, { h = null, seg = 20, n = 1 } = {}) { const r = (z1 - z0) / 2, H = h ?? r, c = (z0 + z1) / 2; return this.surf(mat, seg, n, (u, v) => [lerp(x0, x1, v), y + Math.sin(PI * u) * H, c - Math.cos(PI * u) * r], { su: PI * (r + H) / 2, sv: x1 - x0, flip: true }); }
  /** A rib or transverse arch under a barrel vault: at x, w wide, d deep. */
  rib(mat, x, w, z0, z1, y, d, { h = null, seg = 20 } = {}) { const r = (z1 - z0) / 2, H = h ?? r, c = (z0 + z1) / 2, P = (a, k, X) => [X, y + Math.sin(a) * (H - k), c - Math.cos(a) * (r - k)]; for (let i = 0; i < seg; i++) { const a = PI * i / seg, b = PI * (i + 1) / seg, l = a * r, m = b * r;
      this.quad(mat, P(a, d, x + w / 2), P(b, d, x + w / 2), P(b, d, x - w / 2), P(a, d, x - w / 2), [[l, 0], [m, 0], [m, w], [l, w]]).quad(mat, P(a, 0, x + w / 2), P(b, 0, x + w / 2), P(b, d, x + w / 2), P(a, d, x + w / 2), [[l, 0], [m, 0], [m, d], [l, d]]).quad(mat, P(b, 0, x - w / 2), P(a, 0, x - w / 2), P(a, d, x - w / 2), P(b, d, x - w / 2), [[m, 0], [l, 0], [l, d], [m, d]]); } return this; }
  /** A groin vault over a bay, springing at y and rising h. */
  groin(mat, x0, x1, z0, z1, y, h, n = 8) { const f = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); for (const k of [0, 1, 2, 3]) this.surf(mat, n, n / 2, (u, v) => { const e = v / 2, a = lerp(e, 1 - e, u), H = y + h * f(a); return k === 0 ? [lerp(x0, x1, a), H, lerp(z0, z1, e)] : k === 1 ? [lerp(x1, x0, a), H, lerp(z1, z0, e)] : k === 2 ? [lerp(x0, x1, e), H, lerp(z1, z0, a)] : [lerp(x1, x0, e), H, lerp(z0, z1, a)]; }, { su: k < 2 ? x1 - x0 : z1 - z0, sv: (k < 2 ? z1 - z0 : x1 - x0) / 2, flip: k < 2 }); return this; }
}

/** A picture: its own material from a file of assets/caridad. */
const pics = new Map(), loader = new THREE.TextureLoader();
export function picture(file, o = {}) { const k = file + JSON.stringify(o); if (!pics.has(k)) { const { emissive, ...q } = o, load = (f, srgb = true) => { const t = loader.load(new URL(`../../assets/caridad/${f}`, import.meta.url).href); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  pics.set(k, new THREE.MeshStandardMaterial({ name: file, map: load(file + '.webp'), roughness: 0.55, ...(emissive ? { emissiveMap: load(emissive + '.webp'), emissive: 0xffffff, emissiveIntensity: 1 } : {}), ...q })); } return pics.get(k); }

/** Grey and white marble laid on the diagonal: the floor of the church. */
let chk = null;
export function checker() { if (chk) return chk; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rng(5), s = N / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const w = (i + j) % 2, b = w ? 196 + r() * 22 : 84 + r() * 20; g.fillStyle = w ? `rgb(${b},${b * 0.975},${b * 0.93})` : `rgb(${b * 0.96},${b},${b * 1.05})`; g.fillRect(i * s, j * s, s, s); g.save(); g.beginPath(); g.rect(i * s, j * s, s, s); g.clip(); for (let k = 0; k < 7; k++) { g.strokeStyle = w ? `rgba(110,108,112,${0.1 + r() * 0.2})` : `rgba(210,212,220,${0.06 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); let x = (i + r()) * s, y = j * s - 6; g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - 0.5) * 46; y += s / 5; g.lineTo(x, y); } g.stroke(); } g.restore(); g.strokeStyle = 'rgba(40,36,32,.55)'; g.lineWidth = 2; g.strokeRect(i * s, j * s, s, s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return chk = new THREE.MeshStandardMaterial({ name: 'damero_caridad', map: t, roughness: 0.32 }); }
