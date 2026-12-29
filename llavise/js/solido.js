// What can be seen can be touched. Every part brings its own solid boxes, made by hand; this goes over a finished district, finds whatever stands at the
// height of a body without one, and gives it a box. It samples the surface of every part on a grid of its own, asks the physics how high above the floor
// each piece hangs, and joins what is left into as few boxes as will do.
import * as THREE from 'three';

const CELL = 0.2, LOW = 0.34, TOP = 1.62, NEAR = 0.16, SOFT = /hoja|flor|leaf|humo|agua|water|glow|halo|niebla|cristal_luz|telara|sombra/i, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion();
/** Parts that are meant to be walked through, by name. */
export const LOOSE = /^(cortina|cinta|colada|toldo|cadeneta|farolillos|guirnalda|paloma|charco|alfombra|hojarasca|vapor|cable|cuerda)/;

/** Collects the pieces of one part as points on a grid in its own frame: key -> [x, y, z] of the lowest and the highest point. */
export class Tacto {
  constructor() { this.parts = []; }
  part(name, M4) { const P = { name, M4, inv: M4.clone().invert(), cells: new Map(), soft: LOOSE.test(name || '') }; this.parts.push(P); return P; }
  put(P, v) { const i = Math.floor(v.x / CELL), k = Math.floor(v.z / CELL), j = Math.floor(v.y / 0.3), key = i + ',' + j + ',' + k, w = P.cells.get(key); if (!w) P.cells.set(key, [v.x, v.y, v.z, v.x, v.y, v.z]); else { if (v.x < w[0]) w[0] = v.x; if (v.y < w[1]) w[1] = v.y; if (v.z < w[2]) w[2] = v.z; if (v.x > w[3]) w[3] = v.x; if (v.y > w[4]) w[4] = v.y; if (v.z > w[5]) w[5] = v.z; } }
  /** The triangles of a mesh, already in the frame of the part when m is given. */
  mesh(P, geo, mat, m) {
    if (P.soft || !mat || mat.transparent || mat.visible === false || SOFT.test(mat.name || '')) return; const pos = geo.attributes.position, ix = geo.index, n = ix ? ix.count : pos.count, at = i => ix ? ix.getX(i) : i;
    for (let t = 0; t + 2 < n; t += 3) {
      a.fromBufferAttribute(pos, at(t)); b.fromBufferAttribute(pos, at(t + 1)); c.fromBufferAttribute(pos, at(t + 2)); if (m) { a.applyMatrix4(m); b.applyMatrix4(m); c.applyMatrix4(m); }
      const L = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), s = Math.min(60, Math.max(1, Math.ceil(L / 0.16)));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, w = 1 - u - v; this.put(P, p.set(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v)); }
    }
  }

  /** The boxes that are missing: [{ name, size, pos, quat, nav }]. boxes: the solid ones there are, already in the physics. */
  missing(boxes, phys) {
    const G = new Map(), g = 2, inv = new THREE.Quaternion(); for (const bx of boxes) { const r = Math.hypot(...bx.size) / 2 + NEAR, [x, , z] = bx.pos; bx._i = bx.quat.clone().invert(); const R = Math.min(r, Math.hypot(bx.size[0], bx.size[2]) / 2 + bx.size[1] * (1 - Math.abs(1 - 2 * (bx.quat.x ** 2 + bx.quat.z ** 2))) + NEAR); for (let i = Math.floor((x - R) / g); i <= Math.floor((x + R) / g); i++) for (let k = Math.floor((z - R) / g); k <= Math.floor((z + R) / g); k++) { const key = i + ',' + k; (G.get(key) ?? G.set(key, []).get(key)).push(bx); } }
    const covered = v => { for (const bx of G.get(Math.floor(v.x / g) + ',' + Math.floor(v.z / g)) ?? []) { p.set(v.x - bx.pos[0], v.y - bx.pos[1], v.z - bx.pos[2]).applyQuaternion(bx._i); if (Math.abs(p.x) < bx.size[0] / 2 + NEAR && Math.abs(p.y) < bx.size[1] / 2 + 0.08 && Math.abs(p.z) < bx.size[2] / 2 + NEAR) return true; } return false; };
    const out = [], v = new THREE.Vector3(), w = new THREE.Vector3();
    for (const P of this.parts) {
      if (!P.cells.size) continue; const F = new Map();   // i,k -> [x0, x1, z0, z1, floor, top, low]
      for (const [key, e] of P.cells) {
        v.set((e[0] + e[3]) / 2, (e[1] + e[4]) / 2, (e[2] + e[5]) / 2).applyMatrix4(P.M4); if (covered(v)) continue; const fy = phys.groundY(v.x, v.z, v.y, v.y - TOP - 0.1); if (fy == null) continue; const h = v.y - fy; if (h < LOW || h > TOP) continue;
        const [i, , k] = key.split(','), K = i + ',' + k + ',' + Math.round(fy / 0.7), f = F.get(K), y1 = e[4] + v.y - (e[1] + e[4]) / 2; if (!f) F.set(K, [e[0], e[3], e[2], e[5], fy, y1, h, +i, +k, Math.round(fy / 0.7)]); else { f[0] = Math.min(f[0], e[0]); f[1] = Math.max(f[1], e[3]); f[2] = Math.min(f[2], e[2]); f[3] = Math.max(f[3], e[5]); f[4] = Math.min(f[4], fy); f[5] = Math.max(f[5], y1); f[6] = Math.min(f[6], h); }
      }
      if (!F.size) continue; P.M4.decompose(w, q, a); const seen = new Set();
      for (const K0 of F.keys()) {
        if (seen.has(K0)) continue; const comp = [], st = [K0]; seen.add(K0); while (st.length) { const f = F.get(st.pop()); comp.push(f); for (let di = -1; di < 2; di++) for (let dk = -1; dk < 2; dk++) { const K = (f[7] + di) + ',' + (f[8] + dk) + ',' + f[9]; if (F.has(K) && !seen.has(K)) { seen.add(K); st.push(K); } } }
        if (Math.min(...comp.map(f => f[6])) > 1.3) continue;   // hangs at the height of a head: nobody sees a wall in it
        // as few boxes as will cover these cells and nothing else: runs along the longer side, and equal runs side by side become one
        const i0 = Math.min(...comp.map(f => f[7])), i1 = Math.max(...comp.map(f => f[7])), k0 = Math.min(...comp.map(f => f[8])), k1 = Math.max(...comp.map(f => f[8])), along = i1 - i0 >= k1 - k0 ? 7 : 8, over = 15 - along, R = new Map(); let open = []; const groups = [];
        for (const f of comp) (R.get(f[over]) ?? R.set(f[over], []).get(f[over])).push(f);
        for (const r of [...R.keys()].sort((x, y) => x - y)) { const L = R.get(r).sort((x, y) => x[along] - y[along]), runs = []; let run = [L[0]]; for (let n = 1; n < L.length; n++) { if (L[n][along] - L[n - 1][along] > 1 || Math.abs(L[n][5] - run[0][5]) > 0.22) { runs.push(run); run = []; } run.push(L[n]); } runs.push(run);
          const next = []; for (const u of runs) { const g = open.find(o => o.r === r - 1 && o.a === u[0][along] && o.b === u[u.length - 1][along] && Math.abs(o.top - Math.max(...u.map(f => f[5]))) < 0.3); if (g) { g.r = r; g.L.push(...u); next.push(g); } else { const o = { r, a: u[0][along], b: u[u.length - 1][along], top: Math.max(...u.map(f => f[5])), L: [...u] }; groups.push(o.L); next.push(o); } } open = next; }
        for (const L of groups) { const x0 = Math.min(...L.map(f => f[0])), x1 = Math.max(...L.map(f => f[1])), z0 = Math.min(...L.map(f => f[2])), z1 = Math.max(...L.map(f => f[3])), fy = Math.min(...L.map(f => f[4])), top = Math.max(...L.map(f => f[5])); const sx = Math.max(0.06, x1 - x0), sz = Math.max(0.06, z1 - z0); if (sx < 0.09 && sz < 0.09 && top - fy < 0.7) continue; v.set((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(P.M4); out.push({ name: P.name || '?', size: [sx, top - fy, sz], pos: [v.x, (top + fy) / 2, v.z], quat: q.clone(), nav: Math.min(sx, sz) > 0.3 || Math.max(sx, sz) < 0.5 }); }
      }
    }
    for (const bx of boxes) delete bx._i; return out;
  }
}

/** Of those, the ones somebody can get to; nav: true where people would otherwise walk through them. */
export function touchables(L, nav) {
  const e = new THREE.Vector3(), out = []; for (const bx of L) {
    const y = bx.pos[1] - bx.size[1] / 2, [w, , d] = bx.size, r = Math.hypot(w, d) / 2; if (!nav.closest({ x: bx.pos[0], y, z: bx.pos[2] }, { x: r + 0.8, y: 0.9, z: r + 0.8 })) continue;
    let near = false, through = false; const nx = Math.max(1, Math.ceil(w / 0.3)), nz = Math.max(1, Math.ceil(d / 0.3));
    for (let i = -1; i <= nx + 1; i++) for (let k = -1; k <= nz + 1; k++) { e.set((i / nx - 0.5) * w, 0, (k / nz - 0.5) * d); const inside = i >= 0 && i <= nx && k >= 0 && k <= nz; if (!inside) e.multiplyScalar(1 + 0.45 / Math.max(0.3, e.length())); e.applyQuaternion(bx.quat); const c = nav.closest({ x: bx.pos[0] + e.x, y, z: bx.pos[2] + e.z }, { x: 0.3, y: 0.7, z: 0.3 }); if (!c) continue; near = true; if (inside && Math.hypot(c.x - bx.pos[0] - e.x, c.z - bx.pos[2] - e.z) < 0.12) through = true; }
    if (near) { bx.nav = through; out.push(bx); }
  } return out;
}
