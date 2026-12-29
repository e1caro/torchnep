// The edge of the ground. A plan (assets/map) has a front for every metre of its edge, but a district takes some of them out: they stand in the way of the story, or lie beyond the end of the level.
// What is taken out left the paving ending in nothing, and from the street one saw a black hole. js/districts/real.js notes here every stretch that was left with no front;
// tools/solid.mjs looks, with all the parts in their place, for those that nothing else has closed, and writes them in assets/solid. The game closes them: a return of wall in a corner, a garden wall, the front of a house.
const RAD = Math.PI / 180, LIVE = typeof location !== 'undefined' && /[?&]solid=live/.test(location.search);

/** The stretches of the edge of the floor that no front of the list stands on: [{ a, b, n }] ends and the way out, in the frame of the map. */
export function desnudos(map, fronts) {
  const F = fronts.map(([, x, z, W, yaw]) => ({ x, z, W, s: Math.sin(yaw * RAD), c: Math.cos(yaw * RAD) })), out = [];
  map.floor.forEach((ring, k) => { let A = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }); const way = (A > 0 ? 1 : -1) * (k ? -1 : 1);
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) return; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, I = [];
      for (const f of F) { const dx = f.x - p[0], dz = f.z - p[1], t = dx * ux + dz * uz; if (Math.abs(ux * f.c - uz * f.s) < 0.94 || Math.abs(dx * uz - dz * ux) > 0.4 + f.W * 0.17 || t + f.W / 2 < 0 || t - f.W / 2 > L) continue; I.push([t - f.W / 2, t + f.W / 2]); }
      let at = 0; for (const [a, b] of [...I.sort((a, b) => a[0] - b[0]), [L, L]]) { if (a - at > 0.12) out.push({ a: [p[0] + ux * at, p[1] + uz * at], b: [p[0] + ux * a, p[1] + uz * a], n: [uz * way, -ux * way] }); at = Math.max(at, b); } }); });
  return out;
}

/** Called by buildReal: the bare stretches of this map, in metres of the level. */
export function apunta(w, map, fronts, o) {
  w.root.userData.fachadas = o; if (!LIVE) return;      // in the game the answer is read from assets/solid
  const at = w.at ?? ((x, z) => [x, z]), O = at(0, 0); for (const s of desnudos(map, fronts)) { const n = at(...s.n); w.bordes.push({ a: at(...s.a), b: at(...s.b), n: [n[0] - O[0], n[1] - O[1]], w, o }); }
}

/** The shapes that are drawn, near a few places: does a line from (x, y, z) along (nx, ny, nz) meet one of them within `far` metres? */
function vista(w, S) {
  const G = [], R = 7, near = (b) => S.some(s => b.min.x < Math.max(s.a[0], s.b[0]) + R && b.max.x > Math.min(s.a[0], s.b[0]) - R && b.min.z < Math.max(s.a[1], s.b[1]) + R && b.max.z > Math.min(s.a[1], s.b[1]) - R && b.max.y > s.y - 9 && b.min.y < s.y + 3);
  const take = (g, m = null) => { if (!g.boundingBox) g.computeBoundingBox(); const b = m ? g.boundingBox.clone().applyMatrix4(m) : g.boundingBox; if (!near(b)) return; const p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), e = m?.elements; for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); P[i * 3] = e ? e[0] * x + e[4] * y + e[8] * z + e[12] : x; P[i * 3 + 1] = e ? e[1] * x + e[5] * y + e[9] * z + e[13] : y; P[i * 3 + 2] = e ? e[2] * x + e[6] * y + e[10] * z + e[14] : z; } G.push({ P, I: g.index?.array ?? null, n: g.index ? g.index.count : n, b }); };
  for (const b of w.buckets.values()) if (!b.mat.transparent) for (const k of [0, 2]) for (const g of b.geos[k]) take(g);      // the plain shapes: they say as much as the fine ones
  w.root.updateMatrixWorld(true); w.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position && !o.material?.transparent) take(o.geometry, o.matrixWorld); });
  return (x, y, z, nx, ny, nz, far) => { const x1 = x + nx * far, y1 = y + ny * far, z1 = z + nz * far; for (const { P, I, n, b } of G) { if (Math.max(y, y1) < b.min.y || Math.min(y, y1) > b.max.y || Math.max(x, x1) < b.min.x || Math.min(x, x1) > b.max.x || Math.max(z, z1) < b.min.z || Math.min(z, z1) > b.max.z) continue;
    for (let i = 0; i < n; i += 3) { const A = (I ? I[i] : i) * 3, B = (I ? I[i + 1] : i + 1) * 3, C = (I ? I[i + 2] : i + 2) * 3, ay = P[A + 1], by = P[B + 1], cy = P[C + 1]; if (!ny && ((ay < y && by < y && cy < y) || (ay > y && by > y && cy > y))) continue;
      const e1 = [P[B] - P[A], by - ay, P[B + 2] - P[A + 2]], e2 = [P[C] - P[A], cy - ay, P[C + 2] - P[A + 2]], h = [ny * e2[2] - nz * e2[1], nz * e2[0] - nx * e2[2], nx * e2[1] - ny * e2[0]], d = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(d) < 1e-9) continue;
      const s = [x - P[A], y - ay, z - P[A + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / d; if (u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (nx * q[0] + ny * q[1] + nz * q[2]) / d; if (v < 0 || u + v > 1) continue; const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / d; if (t > 0 && t < far) return true; } } return false; };
}

/** Looks for the bare edges that she can come up to, when the paths are known and the parts are not yet merged (World.finalize), and closes them. Where one can walk on over the edge it is a passage of the story and stays open. */
export function cierra(w) {
  if (!w.bordes.length || !w.nav.ok) return; const V = (x, y, z) => ({ x, y, z }), nav = w.nav, near = { x: 0.35, y: 0.9, z: 0.35 }, seeds = [];
  const joined = (a, b) => { const P = nav.path(a, b), e = P?.[P.length - 1]; return !!e && Math.hypot(e.x - b.x, e.z - b.z) < 0.4 && Math.abs(e.y - b.y) < 1; };
  for (const q of [w.points.start, ...Object.values(w.points)]) { const c = q && nav.closest(q, { x: 0.6, y: 1.5, z: 0.6 }); if (c && !seeds.some(s => joined(s, c))) seeds.push(c); if (seeds.length > 7) break; }
  const reach = (x, y, z) => { const c = nav.closest(V(x, y, z), near); return !!c && seeds.some(s => joined(s, c)); };
  // 1. where she can come up to the edge and there is no way on behind it (the solid ground reaches up to a metre further than the paving that is drawn)
  const S = []; for (const s of w.bordes) { s.y = s.w.alto ?? 0; const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), n = Math.max(1, Math.ceil(L / 0.25)); s.L = L; s.t = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = s.a[0] + (s.b[0] - s.a[0]) * t, z = s.a[1] + (s.b[1] - s.a[1]) * t; s.t.push([x, z, [0.1, 0.45, 0.9].some(d => reach(x - s.n[0] * d, s.y, z - s.n[1] * d)) && !reach(x + s.n[0] * 1.8, s.y, z + s.n[1] * 1.8)]); } if (s.t.some(q => q[2])) S.push(s); }
  if (!S.length) return;
  // 2. and nothing is drawn there: at two heights of three the look goes through, and down over the edge, past the strip of solid ground, there is no paving, no water, no roof
  const hits = vista(w, S), wet = (x, y, z) => w.waters.some(q => { const t = (y - q.y) / 1.7; return t > 0 && x > q.x0 - 6 && x < q.x1 + 6 && z > q.z0 - 6 && z < q.z1 + 6; }); w.cerrado = [];
  for (const s of S) { const open = s.t.map(([x, z, r]) => r && [0.35, 1.2, 2.1].filter(h => hits(x - s.n[0] * 0.25, s.y + h, z - s.n[1] * 0.25, s.n[0], 0, s.n[1], 1.6)).length < 2 && [1.7, 3.2].some(d => { const K = Math.hypot(d + 1, 1.7); return !hits(x - s.n[0], s.y + 1.6, z - s.n[1], s.n[0] * (d + 1) / K, -1.7 / K, s.n[1] * (d + 1) / K, 16); }) && !wet(x, s.y + 1.6, z)), n = open.length;
    for (let i = 0; i < n; i++) { if (!open[i]) continue; let j = i; while (j + 1 < n && (open[j + 1] || open[j + 2])) j++; const p = t => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], q = [...p(i / n), ...p((j + 1) / n), ...s.n, s.y].map(v => Math.round(v * 100) / 100); w.cerrado.push(q); i = j; } }
  remata(w);
}
/** Builds what cierra found. */
export function remata(w) { for (const q of w.cerrado ?? []) remate(w, q); }

/** What closes a stretch of edge from (ax, az) to (bx, bz), (nx, nz) the way out: up to 2.6 m a return of wall, more a garden wall with its creeper, over 7 m house fronts. */
export function remate(w, [ax, az, bx, bz, nx, nz, y = 0]) {
  const n = [nx, nz], o = w.root.userData.fachadas ?? { styles: ['santacruz', 'triana'], lit: 0.2, detail: 400 }, W = Math.hypot(bx - ax, bz - az) + 0.3, x = (ax + bx) / 2, z = (az + bz) / 2, yaw = Math.atan2(-n[0], -n[1]) / RAD, at = t => [x + n[0] * t, z + n[1] * t], seed = Math.round(Math.abs(x * 7 + z * 13));
  if (W < 2.6) { muro(w, ...at(0.04), W + 0.4, yaw, 4.6 + seed % 3 * 0.5, y); return; }
  if (W < 7) { const [bx, bz] = at(0.18); w.add(w.K.tapia({ w: W, h: 3.4, seed }), bx, bz, yaw, y); w.blocker([W, 7, 0.4], [bx, y + 3.5, bz], yaw); return; }
  const k = Math.ceil(W / 7.5), e = W / k, c = Math.cos(yaw * RAD), q = Math.sin(yaw * RAD); for (let i = 0; i < k; i++) { const u = (i + 0.5 - k / 2) * e, [bx, bz] = at(0.3); w.add(w.K.house({ w: e, d: 0.6, floors: 2, style: o.styles[(seed + i) % o.styles.length], lit: o.lit, lantern: false, budget: o.detail, door: false, seed: seed + i * 7 }), bx + u * c, bz - u * q, yaw, y); }
}

/** A return of wall like those of the shut gates: whitewash, a band of colour at the foot, a cap. Its face is on (x, z) and looks to yaw. */
export function muro(w, x, z, W, yaw, h = 5, y = 0, t = 0.5, foot = 'almagra') {
  const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), p = d => [x - s * d, z - c * d], [bx, bz] = p(t / 2), [fx, fz] = p(t / 2 - 0.03);
  w.box('cal', [W, h, t], [bx, y + h / 2, bz], yaw); w.box(foot, [W, 1, t], [fx, y + 0.5, fz], yaw, { collide: false }); w.box('albero', [W + 0.06, 0.16, t + 0.16], [bx, y + h + 0.05, bz], yaw, { collide: false });
}
