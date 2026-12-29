// People from afar. Somebody forty metres down the street is fifty points tall on a phone, and was drawn with the same thirty thousand triangles as when one speaks to them: dress, body and head have few simpler shapes, or none.
// Here each piece of clothing and each body gets some, on its own and while playing: the corners that fall in one little cube (one centimetre, two and a half, five) become one of them, and the triangles left without a surface go.
// No corner is added or moved, only another list of triangles over the same ones, so bones, pictures, colours and faces go on as they are. A list is used only when its cube is smaller than a point of the screen.
// It is worked out on another core (a worker), once for each shape, and until it is there the whole shape is drawn, as before.
import * as THREE from 'three';
import { pocos } from './pocos.js';

const CUBES = [0.011, 0.024, 0.05], LEAST = 1500, OFF = /[?&]lejos=0/.test(location.search);   // cubes in metres of the figure; shapes with fewer triangles are left alone

/** The work, for the worker. It cannot see anything outside itself. P, N, U: places, normals, places in the picture; I: the triangles. Each cube goes on from what the smaller one left. */
function cluster({ P, N, U, I, cubes }) {
  const n = P.length / 3, out = [], rep = new Int32Array(n), spot = new Int32Array(n).fill(-1), next = new Int32Array(n), side = new Int32Array(n), spots = new Map(); let last = I.length, live = [];
  for (let i = 0; i < I.length; i++) { const v = I[i]; if (spot[v] >= 0) continue; const q = v * 3, id = (Math.round(P[q] * 1e4) + 65536) * 17179869184 + (Math.round(P[q + 1] * 1e4) + 65536) * 131072 + Math.round(P[q + 2] * 1e4) + 65536; let k = spots.get(id); if (k === undefined) spots.set(id, k = spots.size); spot[v] = k; live.push(v);   // spot: corners at one and the same place, of two patches that meet there
    const a = N[q], b = N[q + 1], c = N[q + 2], x = Math.abs(a), y = Math.abs(b), z = Math.abs(c), f = x >= y && x >= z ? (a > 0 ? 0 : 1) : y >= z ? (b > 0 ? 2 : 3) : c > 0 ? 4 : 5; side[v] = f + 6 * (Math.floor(U[v * 2] * 12) + 64) + 6144 * (Math.floor(U[v * 2 + 1] * 12) + 64); }
  const many = new Uint8Array(spots.size); for (const v of live) if (many[spot[v]] < 255) many[spot[v]]++;
  // loose pieces (what hangs together by its corners), and how thick each is: a stick thinner than the cube would close or grow, so it stays as it is
  const M = spots.size, top = new Int32Array(M).map((_, i) => i), root = i => { while (top[i] !== i) i = top[i] = top[top[i]]; return i; }; for (let t = 0; t < I.length; t += 3) { const a = root(spot[I[t]]), b = root(spot[I[t + 1]]); if (a !== b) top[b] = a; const c = root(spot[I[t + 2]]), d = root(a); if (c !== d) top[c] = d; }
  const S = new Map(); for (const v of live) { const r = root(spot[v]), x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let e = S.get(r); if (!e) S.set(r, e = new Float64Array(11)); e[0]++; e[1] += x; e[2] += y; e[3] += z; e[4] += x * x; e[5] += y * y; e[6] += z * z; e[7] += x * y; e[8] += x * z; e[9] += y * z; }
  for (const e of S.values()) { const n = e[0], x = e[1] / n, y = e[2] / n, z = e[3] / n, a = e[4] / n - x * x, b = e[5] / n - y * y, c = e[6] / n - z * z, d = e[7] / n - x * y, f = e[8] / n - x * z, g = e[9] / n - y * z, m = (a + b + c) / 3, p = Math.sqrt(((a - m) ** 2 + (b - m) ** 2 + (c - m) ** 2 + 2 * (d * d + f * f + g * g)) / 6); let l1 = m, l2 = m;
    if (p > 1e-9) { const A = (a - m) / p, B = (b - m) / p, C = (c - m) / p, D = d / p, E = f / p, G = g / p, q = Math.acos(Math.max(-1, Math.min(1, (A * (B * C - G * G) - D * (D * C - G * E) + E * (D * G - B * E)) / 2))) / 3; l1 = m + 2 * p * Math.cos(q); l2 = 3 * m - l1 - (m + 2 * p * Math.cos(q + 2.0943951)); } e[10] = Math.sqrt(Math.max(0, l1)) > 3 * Math.sqrt(Math.max(0, l2)) ? 2.83 * Math.sqrt(Math.max(0, l2)) : 1; }
  const thick = new Float32Array(n); for (const v of live) thick[v] = S.get(root(spot[v]))[10];
  const against = (a, b) => N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2] < -0.85;   // the edge of a blanket, from one side to the other: its light would cancel out and leave a black point
  for (const s of cubes) {
    const heads = new Map(), k = 1 / s; for (const v of live) { if (thick[v] < s * 2) { rep[v] = v; continue; } const q = v * 3, id = (Math.floor(P[q] * k) + 2048) * 16777216 + (Math.floor(P[q + 1] * k) + 2048) * 4096 + Math.floor(P[q + 2] * k) + 2048, h = heads.get(id); next[v] = h === undefined ? -1 : h; heads.set(id, v); }
    for (const h of heads.values()) { if (next[h] < 0) { rep[h] = h; continue; } let x = 0, y = 0, z = 0, c = 0, mixed = false; for (let v = h; v >= 0; v = next[v]) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; c++; if (side[v] !== side[h]) mixed = true; } x /= c; y /= c; z /= c;
      const near = v => (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - z) ** 2;
      // sides that look different ways, and patches of the picture that are apart, stay apart; but all of them take a corner at one and the same place where they can, or a slit would open along the seam
      if (mixed) { let hub = h, best = Infinity; for (let v = h; v >= 0; v = next[v]) { const d = near(v) - many[spot[v]] * 9; if (d < best) { best = d; hub = v; } } x = P[hub * 3]; y = P[hub * 3 + 1]; z = P[hub * 3 + 2]; }
      for (let v = h; v >= 0; v = next[v]) rep[v] = -1; for (let v = h; v >= 0; v = next[v]) { if (rep[v] >= 0) continue; let w = v, b = near(v); for (let u = next[v]; u >= 0; u = next[u]) if (side[u] === side[v]) { const d = near(u); if (d < b) { b = d; w = u; } } for (let u = v; u >= 0; u = next[u]) if (side[u] === side[v]) rep[u] = w; } }
    const J = new Uint32Array(I.length), seen = new Set(); let m = 0; for (let t = 0; t < I.length; t += 3) { let a = rep[I[t]], b = rep[I[t + 1]], c = rep[I[t + 2]]; const x = spot[a], y = spot[b], z = spot[c]; if (x === y || y === z || x === z || against(a, b) || against(b, c) || against(a, c)) continue; let l = x, i = y, r = z; while (l > i || l > r) { const o = l; l = i; i = r; r = o; } const id = (l * M + i) * M + r; if (seen.has(id)) continue; seen.add(id); J[m++] = a; J[m++] = b; J[m++] = c; }
    const L = J.slice(0, m); if (m > last * 0.8 || !m) out.push(null); else { last = m; out.push(L); } I = L; live = live.filter(v => rep[v] === v);
  }
  return out;
}

const ASKED = new WeakMap(), READY = new WeakMap(), WAIT = new Map(), count = { asked: 0, made: 0, ms: 0 }; let W, id = 0;
const worker = () => { if (W !== undefined) return W; try { W = new Worker(URL.createObjectURL(new Blob([`${cluster}\nonmessage = e => { const t = performance.now(), L = cluster(e.data); postMessage({ id: e.data.id, L, ms: performance.now() - t }, L.filter(Boolean).map(a => a.buffer)); };`], { type: 'text/javascript' }))); W.onmessage = e => done(e.data); W.onerror = () => { W = null; for (const [i, w] of WAIT) later(i, w.job); }; } catch (e) { W = null; } return W; };
const later = (i, job) => (window.requestIdleCallback ?? (f => setTimeout(f, 50)))(() => { if (WAIT.has(i)) done({ id: i, L: cluster(job), ms: 0 }); });   // no worker here: one at a time, when nothing else is going on
/** The numbers of an attribute, however they are kept. */
function plain(a, n) { const o = new Float32Array(a.count * n), g = ['getX', 'getY', 'getZ']; if (a.array && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === n) { o.set(a.array); return o; } for (let c = 0; c < n; c++) { const f = g[c]; for (let i = 0, q = c; i < a.count; i++, q += n) o[q] = a[f](i); } return o; }

function ask(g) {
  const ix = g.index, a = g.attributes; ASKED.set(ix, true); if (!a.position || !a.normal || !a.uv) return; const lods = g.userData.lods, L = lods?.[lods.length - 1] ?? [0, ix.count, 0]; if (L[1] < LEAST * 3) return; const cubes = CUBES.filter(s => s > (L[2] || 0) * 1.5); if (!cubes.length) return;
  const job = { id: ++id, P: plain(a.position, 3), N: plain(a.normal, 3), U: plain(a.uv, 2), I: ix.array.slice(L[0], L[0] + L[1]), cubes }; WAIT.set(job.id, { ix, cubes, job: null }); count.asked++; const w = worker(); if (w) w.postMessage(job, [job.P.buffer, job.N.buffer, job.U.buffer, job.I.buffer]); else { WAIT.get(job.id).job = job; later(job.id, job); }
}
function done({ id, L, ms }) {
  const w = WAIT.get(id); WAIT.delete(id); if (!w) return; count.made++; count.ms += ms; const old = w.ix, add = L.filter(Boolean).reduce((n, a) => n + a.length, 0); if (!add) return; const A = new old.array.constructor(old.count + add); A.set(old.array.subarray(0, old.count)); let at = old.count; const far = [];
  L.forEach((J, i) => { if (!J) return; A.set(J, at); far.push([at, J.length, w.cubes[i]]); at += J.length; }); const ix = new THREE.BufferAttribute(A, 1); ix.lejos = far; ASKED.set(ix, true); READY.set(old, ix); fresh = true;
}
/** Has this shape all the simpler ones that it will get? */
export const quieta = g => { const ix = g.index; if (OFF || pocos() || ix.lejos) return true; if (!ASKED.has(ix) || READY.has(ix)) return false; for (const w of WAIT.values()) if (w.ix === ix) return false; return true; };
let fresh = false, turn = 0; const HOOKED = new WeakSet(), KNOWN = new WeakSet(), H = 1.7;
/** For tests: on = false draws everyone whole. */
export const mando = { on: true, count };

/** Looks after the skins of everyone who is there: once every so many pictures, before the picture is made (never while it is: three.js has by then sent the lists it knew). */
export function lejos(list) {
  if (OFF || pocos()) return; const all = ++turn % 20 === 0 || fresh; fresh = false; for (const a of list) { const h = a.char?.huesos; if (!h || !all && KNOWN.has(h)) continue; KNOWN.add(h); for (const m of h.hung ? h.skins : h.body.children) if (m.isSkinnedMesh) look(m); }
}
function look(m) {
  const g = m.geometry, ix = g.index; if (!ix || Array.isArray(m.material) || m.material.transparent) return; const r = READY.get(ix); if (r) g.index = r; else if (!ASKED.has(ix)) { if (!/hair|glow/.test(m.name)) ask(g); else ASKED.set(ix, true); }   // hair is made of thin strips: they would close; and a flame grows in the glow by more than it is
  if (HOOKED.has(m)) return; HOOKED.add(m); const a = m.onBeforeRender, b = m.onBeforeShadow;
  m.onBeforeRender = function (r, sc, cam, g, mat, gr) { a.call(this, r, sc, cam, g, mat, gr); coarse(g, cam.isPerspectiveCamera ? size(r, cam, m) : 200, 0.6); };
  m.onBeforeShadow = function (r, o, cam, sc, g, mat, gr) { b.call(this, r, o, cam, sc, g, mat, gr); coarse(g, cam.isPerspectiveCamera ? size(r, cam, m) : 200, 2.5); };
}
const vp = new THREE.Vector4();
/** Points of the screen to a metre of this figure, at its nearest. */
function size(r, cam, m) { const e = m.matrixWorld.elements, c = cam.matrixWorld.elements, y = Math.min(Math.max(c[13], e[13]), e[13] + H), d = Math.max(0.25, Math.hypot(c[12] - e[12], c[13] - y, c[14] - e[14]) - 0.3); return cam.projectionMatrix.elements[5] * r.getCurrentViewport(vp).w / 2 / d; }
function coarse(g, px, slack) { const L = g.index?.lejos; if (!L) return; let n = -1; if (mando.on) while (n < L.length - 1 && L[n + 1][2] * px < slack) n++; if (n >= 0) g.setDrawRange(L[n][0], L[n][1]); else if (!g.userData.lods) g.setDrawRange(0, L[0][0]); }
