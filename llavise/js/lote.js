// The stones of a district in as few orders to the graphics card as there are materials.
// A place is cut into cells, so that what is behind the camera is not drawn; but every material of every cell was then an order of its own, and it is the orders that cost the processor, not the triangles.
// Here all the cells lie in one stretch of the card's memory, and each material is one order that carries a list of pieces (WEBGL_multi_draw): the cells in view, the nearest first. The list is made here:
// three.js neither sorts nor weighs these pieces. The shadow of all the solid materials is one order more.
// The things that can move (crates, baskets, doors, lanterns) are guests: while they stand still, and nearly all of them always do, they lie in the same memory in their place and are pieces like the stones; the moment one moves it is
// told apart by a matrix of its own (js/mueve.js), or, if there is no room for more of those, drawn by itself as three.js does it, until it has come to rest.
import * as THREE from 'three';
import { colours } from './juntos.js';
import { Fichas } from './fichas.js';
import { Llanas } from './llanas.js';
import { Q } from './core.js';
import * as MUEVE from './mueve.js';
import { Lumbres } from './lumbres.js';
import { Cuadrilla, Ficha } from './cuadrilla.js';

const P = new Float64Array(24), _b = new THREE.Box3(), _v = new THREE.Vector3(), _s = new THREE.Matrix4(), F = new THREE.Frustum();
let next = null;   // the list that is drawn instead of the one piece of a mesh: from just before that mesh is drawn until just after, once or twice (glass is drawn twice, back and front)
/** The way three.js draws a piece, taught to draw a list. Without the extension the pieces go one by one, still without all that three.js does in between. */
export function teach(r) {
  const gl = r.getContext(); if (gl.__lote) return; gl.__lote = true; const one = gl.drawElements, many = gl.getExtension('WEBGL_multi_draw'), t = r.info.render;
  gl.__reparte = L => { const n = L.n; if (!n) return; t.calls++; t.triangles += L.sum / 3; if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, L.count, 0, gl.UNSIGNED_INT, L.at, 0, n); else for (let i = 0; i < n; i++) one.call(gl, gl.TRIANGLES, L.count[i], gl.UNSIGNED_INT, L.at[i]); };   // a list by itself (js/cuadrilla.js)
  gl.drawElements = function (mode, count, type, offset) { gl.__tipo = type; const L = next; if (!L) return one.call(gl, mode, count, type, offset); const n = L.n; t.triangles += L.sum / 3 - count / 3; if (!n) { t.calls--; return; }
    if (many) many.multiDrawElementsWEBGL(mode, L.count, 0, type, L.at, 0, n); else for (let i = 0; i < n; i++) one.call(gl, mode, L.count[i], type, L.at[i]); };
}
class List { constructor(n) { this.count = new Int32Array(n); this.at = new Int32Array(n); this.n = this.sum = 0; } put(i, n) { if (!n) return; const k = this.n; if (k === this.at.length) for (const a of ['count', 'at']) { const b = new Int32Array(k * 2 + 8); b.set(this[a]); this[a] = b; } if (k && this.at[k - 1] + this.count[k - 1] * 4 === i * 4) this.count[k - 1] += n; else { this.at[k] = i * 4; this.count[k] = n; this.n++; } this.sum += n; } clear() { this.n = this.sum = 0; } }
// three.js draws a pane of glass twice in one go, its far side and its near side
const take = L => () => { next = L; }, done = () => { next = null; };
/** For others that draw with a list of their own (js/gentio.js): from now until it is called with null. */
export const lista = L => { next = L; };

export class Lote {
  constructor(world, renderer) { this.world = world; this.r = renderer; this.cells = []; this.pools = [[], []]; this.mats = new Map(); this.done = false; this.seen = []; this.hides = null; this.both = /[?&]lote=2/.test(location.search); this.twins = []; this.guests = new Map(); this.sun = [[], []]; this.room = []; this.free = []; this.bufs = []; this.casts = new Map(); this.riders = new Set(); this.ver = 0; this.cards = /[?&]fichas=0/.test(location.search) ? null : Q.ligera && !/[?&]llanas=0/.test(location.search) ? new Llanas(renderer) : new Fichas(renderer); }

  /** One cell of js/world.js (buildPool), merged: its corners and lists r, and per material where its pieces begin. step: near and far shapes. */
  take(list, r, { casts, solid, step, pieces }) {
    const col = r.C ? 1 : 0, c = { id: this.cells.length, col, box: new THREE.Box3(), step, sun: null, d: 0, nv: r.P.length / 3, ni: r.I.length, v: 0, i: 0, fine: [] }; this.cells.push(c); this.pools[col].push({ c, r }); let n = 0;
    list.forEach((b, k) => { if (solid(b)) n++; const q = pieces[k]; if (!q) return; const key = b.mat.uuid + (col ? '|c' : ''); let m = this.mats.get(key); if (!m) this.mats.set(key, m = { mat: b.mat, col, blocks: [], casts: false });
      box(_b, r.P, q.v0, q.v1); const B = { c, mat: b.mat, v0: q.v0, v1: q.v1, at: q.at, g: q.corros, o: q.o, x: [_b.min.x, _b.min.y, _b.min.z, _b.max.x, _b.max.y, _b.max.z], s: ball(_b, r.P, q.v0, q.v1), dark: casts(b) && !solid(b), id: this.blocks = (this.blocks ?? 0) + 1 }; if (B.dark) m.casts = true; m.blocks.push(B); c.box.union(_b); if (solid(b)) c.fine.push(B); });
    if (n && r.shadow[1]) c.sun = r.shadow;
  }

  /** All the cells are here: they go to the card, one after another, and the meshes are made that draw them. */
  close(group) {
    this.group = group; group.updateMatrixWorld(); const wait = [[], []]; this.world.traverse(o => { if (fits(o)) { const c = colours(o.material) ? 1 : 0; wait[c].push(o); } }); const gl = this.r.getContext(), was = gl.getParameter(gl.VERTEX_ARRAY_BINDING), root = this.world; teach(this.r); this.crew = new Cuadrilla(this.r, gl.__reparte, lista); gl.bindVertexArray(null); this.meshes = []; this.dark = []; const raw = [...this.mats.values()]; this.mats = new Map();
    this.cards?.plan([...raw.map(m => { _b.makeEmpty(); for (const b of m.blocks) { _b.expandByPoint(_v.fromArray(b.x)); _b.expandByPoint(_v.fromArray(b.x, 3)); } return [m.mat, m.col, true, (_b.min.x + _b.max.x) / 2, (_b.min.z + _b.max.z) / 2, Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z)]; }), ...wait.flatMap((L, c) => L.map(o => [o.material, c, o.receiveShadow, o.matrixWorld.elements[12], o.matrixWorld.elements[14], 0]))]);
    this.geo = []; this.pools.forEach((L, col) => { if (!L.length && !wait[col].length) return; let nv = 0, ni = 0, top = 0; for (const { c } of L) { c.v = nv; c.i = ni; nv += c.nv; ni += c.ni; top = Math.max(top, c.ni); }
      let gv = 12000, gi = 36000; for (const o of wait[col]) { gv += o.geometry.attributes.position.count; gi += o.geometry.index?.count ?? o.geometry.attributes.position.count; } const room = this.room[col] = { v: nv, i: ni, V: nv + gv, I: ni + gi, b: {} }; nv = room.V; ni = room.I;   // room for the guests, and some to spare for those that come later
      const make = (target, bytes) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, bytes, gl.STATIC_DRAW); this.bufs.push(b); return b; }, A = gl.ARRAY_BUFFER, E = gl.ELEMENT_ARRAY_BUFFER;
      const send = (key, n) => { const b = make(A, nv * n * 4); for (const { c, r } of L) { gl.bufferSubData(A, c.v * n * 4, r[key]); if (key !== 'P') r[key] = null; } room.b[key] = b; return new THREE.GLBufferAttribute(b, gl.FLOAT, n, 4, nv); };
      const at = { position: send('P', 3), normal: send('N', 3), uv: send('U', 2) }; if (this.cards) at.ficha = new THREE.GLBufferAttribute(room.b.F = make(A, nv * 2), gl.UNSIGNED_SHORT, 1, 2, nv); if (col) at.color = send('C', 3); const I = room.b.I = make(E, ni * 4), t = new Uint32Array(top);
      for (const { c, r } of L) { const a = r.I, v = c.v; for (let i = 0; i < a.length; i++) t[i] = a[i] + v; gl.bufferSubData(E, c.i * 4, t, 0, a.length); r.I = r.P = null; } const index = new THREE.GLBufferAttribute(I, gl.UNSIGNED_INT, 1, 4, ni);
      const geo = names => { const g = new THREE.BufferGeometry(); g.setIndex(index); for (const k of names) g.setAttribute(k, at[k]); g.setDrawRange(0, 3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; }, mesh = (g, mat, L, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.raycast = () => {}; m.onBeforeRender = take(L); m.onAfterRender = m.onAfterShadow = done; root.add(m); return m; };
      const all = geo(Object.keys(at)), bare = geo(['position']); this.geo[col] = { all, mesh };
      const cards = this.cards && new Uint16Array(room.v); for (const m of raw) if (m.col === col) { const [t, row] = this.of(m.mat, col, true); for (const b of m.blocks) { this.seat(t, b); if (row) cards.fill(row, b.c.v + b.v0, b.c.v + b.v1); } if (m.casts) this.cast(m.mat, col).blocks = m.blocks.filter(b => b.dark); }
      if (cards) { gl.bindBuffer(A, room.b.F); gl.bufferSubData(A, 0, cards); }
      const L0 = new List(L.reduce((n, x) => n + 1 + x.c.fine.length, 0) + wait[col].length), s = mesh(bare, SHADOW_ONLY, L0, 'shadow'); s.castShadow = true; s.visible = false; s.onBeforeShadow = take(L0); this.dark.push({ s, L: L0, cells: L.map(x => x.c), guests: this.sun[col] }); });
    if (!this.both) this.settle();
    gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(was); this.pools = null; this.done = true; const sm = this.r.shadowMap, me = this;
    // the pieces for the shadow are drawn in the shadow only, and those of the picture only in the picture
    sm.__lote ??= sm.render; sm.render = function (lights, scene, camera) { if (!me.dead && !me.off && lights.length && (sm.autoUpdate || sm.needsUpdate)) me.sunlit(sm, lights, scene, camera); else sm.__lote.call(sm, lights, scene, camera); };
  }

  /** The map of the shadows. What stands still throws the same shadow as long as the light does not move (js/gfx.js moves it in strides), so its part is drawn once and kept apart; at every picture that is copied and only those who move are drawn on it. */
  sunlit(sm, lights, scene, camera) {
    const r = this.r, sh = lights[0].shadow, need = sm.needsUpdate, look = this.shade(lights[0]), map = sh.map, keep = this.kept !== false && lights.length === 1 && map && !map.isWebGLCubeRenderTarget && sm.type !== THREE.VSMShadowMap, hid = [];
    for (const g of this.riders) if (g.o.castShadow) { g.o.layers.mask = g.mask; hid.push(g.o); }   // who moves throws its own
    try {
      if (!keep) { sm.__lote.call(sm, lights, scene, camera); return; }
      let S = this.still; if (S && (S.width !== map.width || S.height !== map.height)) { S.dispose(); S = null; } if (!S) { S = this.still = new THREE.WebGLRenderTarget(map.width, map.height, { minFilter: map.texture.minFilter, magFilter: map.texture.magFilter }); S.texture.name = 'sombra_quieta'; this.was = null; }
      if (this.was !== look) { sh.map = S; try { sm.__lote.call(sm, lights, { visible: true, layers: ALL, children: this.dark.map(d => d.s) }, camera); } finally { sh.map = map; } this.was = look; this.redone = (this.redone ?? 0) + 1; }
      for (const d of this.dark) d.s.visible = false; sm.needsUpdate = need; const clear = r.clear, gl = r.getContext(), P = r.properties, F = gl.READ_FRAMEBUFFER;
      r.clear = () => { gl.bindFramebuffer(F, P.get(S).__webglFramebuffer); gl.blitFramebuffer(0, 0, S.width, S.height, 0, 0, S.width, S.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(F, P.get(map).__webglFramebuffer); }; try { sm.__lote.call(sm, lights, scene, camera); } finally { r.clear = clear; }
    } finally { for (const d of this.dark) d.s.visible = false; for (const o of hid) o.layers.mask = AWAY; }
  }

  /** Only for tests, with ?lote=2 in the address: the place is there in both ways, and this changes from one to the other. */
  old(on) { this.off = on; for (const m of this.twins) m.visible = on; if (on) { this.all(false); this.halos?.all(); for (const g of this.guests.values()) this.out(g); } else this.settle(); }

  /** The pieces that this camera sees. plain: only the simple shapes; keep(x, y, z, radius): who is worth drawing; thin: names of materials to leave out (mirrors, js/gfx.js). */
  cull(cam, { plain = false, keep = null, thin = null } = {}) {
    if (!this.done || this.off) return; planes(cam); this.turn = (this.turn ?? 0) + 1; const S = this.seen, { x, y, z } = _v.setFromMatrixPosition(cam.matrixWorld), H = this.hides, W = plain ? null : this.llano, lens = (cam.fov ?? 55) / 55, zoom = Math.tan((cam.fov ?? 55) * Math.PI / 360) / 0.52; if (!plain) this.eye = [x, y, z, lens]; S.length = 0;
    for (const c of this.cells) { const a = c.box.min, b = c.box.max; if (!inside(a.x, a.y, a.z, b.x, b.y, b.z)) continue; const dx = Math.max(a.x - x, 0, x - b.x), dy = Math.max(a.y - y, 0, y - b.y), dz = Math.max(a.z - z, 0, z - b.z); c.d = dx * dx + dy * dy + dz * dz; let i = S.length; while (i > 0 && S[i - 1].d > c.d) { S[i] = S[i - 1]; i--; } S[i] = c; }
    for (const m of this.mats.values()) { const L = m.list, n = S.length, back = m.mat.transparent; L.clear(); for (let i = 0; i < n; i++) { const c = S[back ? n - 1 - i : i], T = m.by.get(c.id); if (T) for (const b of T) {   // what is seen through goes from far to near
       if (H && !H(b.id) || thin?.has(b.mat.name)) continue; const q = b.x, s = b.s; if (keep && !keep(s[0], s[1], s[2], s[3]) || !inside(q[0], q[1], q[2], q[3], q[4], q[5]) || W && !W.shows(q, x, y, z)) continue; if (b.g && !plain && c.step.near) { this.bunches(L, c, b, x, y, z, zoom); continue; } const a = b.at[plain || !c.step ? 0 : c.step.near]; L.put(c.i + a[0], a[1]); } }
      if (m.guests) for (const g of m.guests) { const q = g.x; if (!this.on[g.k] || thin?.has(g.mat.name) || !inside(q[0], q[1], q[2], q[3], q[4], q[5]) || W && !W.shows(q, x, y, z)) continue; if (keep) { const s = round(g); if (!keep(s[0], s[1], s[2], s[3])) continue; } const w = g.o.doble, i = g.slot.i; if (!w) { L.put(i, g.ni); continue; } const e = g.o.matrixWorld.elements, dx = e[12] - x, dy = e[13] - y, dz = e[14] - z; if (Math.sqrt(dx * dx + dy * dy + dz * dz) * lens < w.D) L.put(i, w.a); else L.put(i + w.a, w.b); }   // near and far shapes: as aligera (js/objetos.js)
      m.mesh.visible = L.n > 0; }
    const R = this.row ??= [...this.mats.values()].filter(m => !m.mat.transparent).sort((a, b) => a.mat.id - b.mat.id), O = this.opaque ??= []; O.length = 0; for (const m of R) if (m.list.n) O.push(m); this.crew.arrange(O);
  }
  /** A piece kept in bunches (js/world.js, corros): the fine shape of those near by, the plain one of the others, and of those out of sight nothing. In the list of corners the fine ones come first, then what has one shape only, then the plain ones. */
  bunches(L, c, b, x, y, z, zoom) {
    const s = c.step, G = b.g; for (const g of G) { const q = g.x; if (g.out = !inside(q[0], q[1], q[2], q[3], q[4], q[5])) continue; const e = g.de; if (e.beat !== this.turn) { e.beat = this.turn; if (e.half >= 0) e.on = !!(s.near >> e.half & 1); else { const p = e.x, dx = Math.max(p[0] - x, 0, x - p[3]), dy = Math.max(p[1] - y, 0, y - p[4]), dz = Math.max(p[2] - z, 0, z - p[5]); e.on = Math.sqrt(dx * dx + dy * dy + dz * dz) * zoom < (s.set ? s.far : Math.min(e.D, s.far)) + (e.on ? 0.7 : 0); } } if (e.on) L.put(c.i + g.n[0], g.n[1]); }
    L.put(c.i + b.at[0][0], b.o); for (const g of G) if (!g.out && !g.de.on) L.put(c.i + g.f[0], g.f[1]);
  }
  /** The pieces whose shadow can fall in the map of this light. */
  shade(light) {
    const sh = light.shadow, c = sh.camera; c.position.setFromMatrixPosition(light.matrixWorld); c.lookAt(_v.setFromMatrixPosition(light.target.matrixWorld)); c.updateMatrixWorld(); planes(c); let h = this.ver; const mix = x => { h = Math.imul(h ^ x, 16777619) + 13 | 0; };
    for (const d of this.dark) { const L = d.L; L.clear();
      if (d.cells) { for (const c of d.cells) { const a = c.box.min, b = c.box.max; if (!c.sun || !inside(a.x, a.y, a.z, b.x, b.y, b.z)) continue; if (c.step?.cast) for (const f of c.fine) { const q = f.at[c.step.near]; L.put(c.i + q[0], q[1]); } else L.put(c.i + c.sun[0], c.sun[1]); } }
      else for (const b of d.blocks) { const q = b.x, c = b.c; if (!inside(q[0], q[1], q[2], q[3], q[4], q[5])) continue; const a = b.at[c.step ? c.step.near : 0]; L.put(c.i + a[0], a[1]); }
      if (d.guests) for (const g of d.guests) { const q = g.x, o = g.o, w = o.doble; if (!this.on[g.k] || !inside(q[0], q[1], q[2], q[3], q[4], q[5])) continue; if (!w) { if (o.castShadow) L.put(g.slot.i, g.ni); continue; } const E = this.eye, e = o.matrixWorld.elements; if (!w.dark ? o.castShadow : E && Math.hypot(e[12] - E[0], e[13] - E[1], e[14] - E[2]) * E[3] < w.dark) L.put(g.slot.i + w.a, w.b); }
      d.s.visible = L.n > 0; mix(L.n); for (let i = 0; i < L.n; i++) { mix(L.at[i]); mix(L.count[i]); } }
    const e = c.matrixWorld.elements; return h + '|' + e[4].toFixed(5) + ',' + e[5].toFixed(5) + ',' + e[6].toFixed(5) + ',' + e[12].toFixed(3) + ',' + e[13].toFixed(3) + ',' + e[14].toFixed(3) + ',' + c.right + ',' + sh.mapSize.x;   // what it is made of: as long as this is the same, so is the shadow
  }
  /** Everything visible, for the shaders to be asked for and the first sending. */
  all(on) { for (const m of this.meshes ?? []) m.visible = on; for (const m of this.mats.values()) m.tail = null; }
  dispose() { this.dead = true; const gl = this.r.getContext(); for (const b of this.bufs) gl.deleteBuffer(b); this.bufs.length = 0; this.guests.clear(); this.halos?.all(); this.still?.dispose(); for (const g of this.riders) this.unlane(g); this.riders.clear(); this.cards?.dispose(); }

  // ---------- the guests ----------
  /** Once a picture, after the places of things are known (js/quieto.js): who has moved goes out, who has been still for a third of a second comes in, a few at a time. */
  rest() {
    if (!this.done || this.off) return; this.beat = (this.beat ?? 0) + 1; const lost = this.cards?.look(); if (lost) for (const r of lost) this.expel(r); const Q = this.group.quieto; if (Q.mark !== this.mark || Q.stale) this.enlist(Q); this.look(Q); this.halos.pon(this.on); const S = Q.since; let left = 3000;
    for (const g of this.guests.values()) { const o = g.o; if (g.in && (o.material !== g.mat || o.geometry !== g.geo || g.ver !== o.geometry.attributes.position.version)) { g.still = 0; this.out(g); } else if (S[g.k]) { g.still = 0; if (g.in ? !this.ride(g) : g.late && left > 0 && this.on[g.k]) { if (g.in) this.out(g); else { g.late = false; left -= g.nv; this.enter(g); } } } else if (g.in) { if (g.lane && ++g.still > 20 && left > 0) { left -= g.nv; this.out(g); this.enter(g); } } else if (++g.still > 20 && left > 0 && this.on[g.k]) { left -= g.nv; this.enter(g); } }
    S.fill(0);
  }
  /** All of them at once, before the first picture (and for the tests). */
  settle() { const Q = this.group.quieto; this.group.updateMatrixWorld(); this.enlist(Q); this.look(Q); this.halos.pon(this.on); Q.since.fill(0); for (const g of this.guests.values()) if (!g.in) this.enter(g); }
  /** Who is there, after something has joined or left the place. */
  enlist(Q) { if ((this.halos ??= new Lumbres(this.group)).enlist(Q)) { this.group.updateMatrixWorld(); this.halos.enlist(Q); } this.mark = Q.mark; const G = this.guests, was = new Set(G.keys()); Q.list.forEach((o, k) => { if (!o.isMesh || !fits(o)) return; was.delete(o); const g = G.get(o); if (g) g.k = k; else G.set(o, { o, k, in: false, still: 0, lane: 0, late: true, nv: o.geometry.attributes.position.count, x: new Float64Array(6) }); }); for (const o of was) { const g = G.get(o); this.out(g); this.leave(g); G.delete(o); }
    const in_ = new Uint8Array(Q.list.length), L = this.loose = []; Q.list.forEach((o, k) => { const a = Q.up[k]; if (a >= 0 && in_[a]) { in_[k] = 1; return; } if (G.has(o) && !o.children.length) return; if (o.isMesh || o.isLight || o.isSprite || o.isPoints || o.isLine || o.isLOD || o.updateMatrixWorld !== OWN.updateMatrixWorld) { in_[k] = 1; L.push(k); } }); }
  /** While the picture is drawn: three.js goes through all the things of the place, once for the picture and once for the shadow, and nearly all of them are pieces of an order. It is shown only those that are not. */
  brief() { const g = this.group; if (!this.done || this.off || this.real || !this.loose) return; const { list: L, up } = g.quieto, V = this.on, F = this.flat ??= []; F.length = 0; for (const k of this.loose) if (up[k] < 0 || V[up[k]]) F.push(L[k]);   /* whether it is seen itself is asked by three.js: the orders come and go after the rest was looked at */  for (const q of this.guests.values()) if ((!q.in || q.lane) && V[q.k] && !q.o.children.length) F.push(q.o); this.real = g.children; g.children = F; }
  full() { if (this.real) { this.group.children = this.real; this.real = null; } }
  /** Whom one could see at all: nobody whose parent is put away. */
  look(Q) { const L = Q.list, up = Q.up, n = L.length; if (!this.on || this.on.length < n) this.on = new Uint8Array(n + 64); const V = this.on; for (let i = 0; i < n; i++) V[i] = L[i].visible && (up[i] < 0 || V[up[i]]) ? 1 : 0; }
  /** It moves: it stays in its order, with a lane that says where it has gone since it was laid. False: no lane left. */
  ride(g) {
    if (MUEVE.OFF || !g.m || !this.room[g.slot.col].b.F) return false; if (!g.lane) { if (!this.board(g)) return false; this.flag(g, g.row + g.lane * MUEVE.LANE); const k = g.sun.indexOf(g); if (k >= 0) g.sun.splice(k, 1); this.riders.add(g); g.c = [(g.x[0] + g.x[3]) / 2, (g.x[1] + g.x[4]) / 2, (g.x[2] + g.x[5]) / 2, Math.hypot(g.x[3] - g.x[0], g.x[4] - g.x[1], g.x[5] - g.x[2]) / 2]; }
    const R = g.rig; if (R && R.beat !== this.beat) { R.beat = this.beat; R.D.copy(MUEVE.put(g.lane, R.o.matrixWorld, R.K)); } const D = R ? R.D : MUEVE.put(g.lane, g.o.matrixWorld, g.inv), [x, y, z, q] = g.c, X = g.x; _v.set(x, y, z).applyMatrix4(D); const w = q * D.getMaxScaleOnAxis(); X[0] = _v.x - w; X[1] = _v.y - w; X[2] = _v.z - w; X[3] = _v.x + w; X[4] = _v.y + w; X[5] = _v.z + w; g.s = null; return true;
  }
  /** A lane for it. What moves as one piece (a boat: userData.rigido on what carries it all) has one for all its parts, as long as they were laid where the others were. */
  board(g) {
    let p = g.o; while (p && !p.userData.rigido) p = p.parent; g.rig = null; if (p) { const D = _d.multiplyMatrices(g.o.matrixWorld, g.inv), R = p._carril; if (R?.of === this && R.n) { const a = _e.multiplyMatrices(p.matrixWorld, R.K).elements; if (D.elements.every((v, i) => Math.abs(v - a[i]) < 1e-4)) { g.rig = R; R.n++; return g.lane = R.lane; } } else { const k = MUEVE.lane(); if (!k) return 0; g.rig = p._carril = { of: this, o: p, lane: k, n: 1, K: p.matrixWorld.clone().invert().multiply(D), D: new THREE.Matrix4(), beat: 0 }; return g.lane = k; } }
    return g.lane = MUEVE.lane();
  }
  unlane(g) { if (g.lane && (!g.rig || !--g.rig.n)) MUEVE.back(g.lane); g.lane = 0; g.rig = null; }
  /** Writes the number that all its corners carry. */
  flag(g, n) { const gl = this.r.getContext(), T = scratch(g.nv, 0); T.F.fill(n, 0, g.nv); gl.bindBuffer(gl.ARRAY_BUFFER, this.room[g.slot.col].b.F); gl.bufferSubData(gl.ARRAY_BUFFER, g.slot.v * 2, T.F, 0, g.nv); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
  leave(g) { if (g.slot) this.free.push(g.slot); g.slot = null; }
  /** Its corners go to the card, in the place where it stands. */
  enter(g) {
    const o = g.o, q = o.geometry, A = q.attributes, nv = A.position.count, ni = q.index?.count ?? nv, col = colours(o.material) ? 1 : 0, R = this.room[col]; if (g.no || !R) return; let s = g.slot;
    if (s && (s.nv < nv || s.ni < ni || s.col !== col)) { this.leave(g); s = null; } if (!s) { const k = this.free.findIndex(f => f.col === col && f.nv === nv && f.ni === ni); if (k >= 0) s = this.free.splice(k, 1)[0]; else { if (R.v + nv > R.V || R.i + ni > R.I) { g.no = true; return; } s = { col, v: R.v, i: R.i, nv, ni }; R.v += nv; R.i += ni; } g.slot = s; }
    const gl = this.r.getContext(), T = scratch(nv, ni), E = o.matrixWorld.elements, turn = o.matrixWorld.determinant() < 0; _n.getNormalMatrix(o.matrixWorld); const N = _n.elements, X = g.x; X[0] = X[1] = X[2] = 1e9; X[3] = X[4] = X[5] = -1e9;
    for (let i = 0, k = 0; i < nv; i++, k += 3) { let x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i); const a = E[0] * x + E[4] * y + E[8] * z + E[12], b = E[1] * x + E[5] * y + E[9] * z + E[13], c = E[2] * x + E[6] * y + E[10] * z + E[14]; T.P[k] = a; T.P[k + 1] = b; T.P[k + 2] = c; if (a < X[0]) X[0] = a; if (a > X[3]) X[3] = a; if (b < X[1]) X[1] = b; if (b > X[4]) X[4] = b; if (c < X[2]) X[2] = c; if (c > X[5]) X[5] = c;
      x = A.normal.getX(i); y = A.normal.getY(i); z = A.normal.getZ(i); let d = N[0] * x + N[3] * y + N[6] * z, e = N[1] * x + N[4] * y + N[7] * z, f = N[2] * x + N[5] * y + N[8] * z; const l = 1 / (Math.hypot(d, e, f) || 1); T.N[k] = d * l; T.N[k + 1] = e * l; T.N[k + 2] = f * l; T.U[i * 2] = A.uv ? A.uv.getX(i) : 0; T.U[i * 2 + 1] = A.uv ? A.uv.getY(i) : 0; if (col) { const c = A.color; T.C[k] = c ? c.getX(i) : 1; T.C[k + 1] = c ? c.getY(i) : 1; T.C[k + 2] = c ? c.getZ(i) : 1; } }
    const I = q.index; for (let i = 0; i < ni; i++) T.I[i] = s.v + (I ? I.getX(i) : i); if (turn) for (let i = 0; i + 2 < ni; i += 3) { const t = T.I[i + 1]; T.I[i + 1] = T.I[i + 2]; T.I[i + 2] = t; }   // a mirrored thing shows its other side
    const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); for (const [k, n] of [['P', 3], ['N', 3], ['U', 2], ['C', 3]]) if (R.b[k]) { gl.bindBuffer(gl.ARRAY_BUFFER, R.b[k]); gl.bufferSubData(gl.ARRAY_BUFFER, s.v * n * 4, T[k], 0, nv * n); } const [m, row] = this.of(o.material, col, o.receiveShadow); g.m = m; g.row = row; (g.inv ??= new THREE.Matrix4()).copy(o.matrixWorld).invert(); this.ver++; if (R.b.F) { T.F.fill(row, 0, nv); gl.bindBuffer(gl.ARRAY_BUFFER, R.b.F); gl.bufferSubData(gl.ARRAY_BUFFER, s.v * 2, T.F, 0, nv); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.b.I); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, s.i * 4, T.I, 0, ni); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(was);
    g.mat = o.material; g.geo = q; g.ver = A.position.version; g.ni = ni; g.s = null; g.mask = o.layers.mask; o.layers.mask = AWAY; g.in = true; (m.guests ??= new Set()).add(g);
    if (simple(o.material)) g.sun = this.sun[col]; else g.sun = this.cast(o.material, col).guests; g.sun.push(g);
  }
  /** It is drawn by itself again. */
  out(g) { if (!g.in) return; g.in = false; if (g.lane) { this.unlane(g); this.riders.delete(g); } g.o.layers.mask = g.mask; g.m.guests.delete(g); const k = g.sun.indexOf(g); if (k >= 0) g.sun.splice(k, 1); }
  /** The one order that a material goes in, its own or that of its team (js/fichas.js), and its line in the table of the team; made now if nobody had it. */
  of(mat, col, light) { const r = this.cards?.of(mat, col, light), M = r ? r.team.mat : mat, key = r ? r.team.kin ? r.team.key : M.uuid : mat.uuid + (col ? '|c' : '') + (light ? '' : '|n'); let m = this.mats.get(key); if (!m) { this.mats.set(key, m = { mat: M, col, blocks: [], list: new List(8), by: new Map() }); m.mesh = this.geo[col].mesh(this.geo[col].all, M, m.list, 'lote'); if (haze({ renderOrder: 2 }, M)) m.mesh.renderOrder = 2; m.mesh.receiveShadow = !!r && !r.team.kin || light; M._cuad ??= new Ficha(M, true); m.mesh.onAfterRender = (r, scene, cam, g, mat) => { next = null; if (!M.transparent) this.crew.after(m, scene, cam, mat); }; this.meshes.push(m.mesh); this.row = null; } return [m, r?.row ?? 0]; }
  /** A piece of stone takes its place in an order. */
  seat(m, b) { m.blocks.push(b); const T = m.by.get(b.c.id); if (T) T.push(b); else m.by.set(b.c.id, [b]); }
  /** The order for the shadow of a material that has holes, or two sides: it needs its own picture. */
  cast(mat, col) { const key = mat.uuid + (col ? '|c' : ''); let d = this.casts.get(key); if (!d) { const L = new List(8), s = this.geo[col].mesh(this.geo[col].all, mat, L, 'lote_sombra'); s.castShadow = true; s.visible = false; s.onBeforeShadow = take(L); this.casts.set(key, d = { s, L, blocks: [], guests: [] }); this.dark.push(d); } return d; }
  /** A material that has changed so much that its team cannot draw it: from now on it goes alone. */
  expel(r) { const t = this.mats.get(r.team.kin ? r.team.key : r.team.mat.uuid); this.cards.leave(r); if (!t) return; for (const g of [...t.guests ?? []]) if (g.mat === r.m) this.out(g); const L = t.blocks.filter(b => b.mat === r.m); if (!L.length || !r.sun) return; t.blocks = t.blocks.filter(b => b.mat !== r.m); t.by.clear(); for (const b of t.blocks.splice(0)) this.seat(t, b); const [m] = this.of(r.m, t.col, true); for (const b of L) this.seat(m, b); }
}
const ALL = new THREE.Layers(), AWAY = 1 << 30, _n = new THREE.Matrix3(), _d = new THREE.Matrix4(), _e = new THREE.Matrix4(), OWN = THREE.Object3D.prototype;   // AWAY: a layer that no camera looks at. The game goes on using visible as it likes
let T_; const scratch = (nv, ni) => { if (!T_ || T_.nv < nv) T_ = { ...T_, nv: nv + 2000, F: new Uint16Array(nv + 2000), P: new Float32Array(nv * 3 + 6000), N: new Float32Array(nv * 3 + 6000), U: new Float32Array(nv * 2 + 4000), C: new Float32Array(nv * 3 + 6000) }; if (!T_.I || T_.I.length < ni) T_.I = new Uint32Array(ni + 6000); return T_; };
/** What can be a guest: one plain mesh with one opaque material, whole, that nobody meddles with when it is drawn. */
const haze = (o, m) => o.renderOrder === 2 && m?.transparent && (m._suma || m.blending === THREE.AdditiveBlending) && !m.depthWrite;   // a pool of light on the floor: it only adds, so it is the same in whatever order they come
function fits(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || o.renderOrder && !haze(o, o.material) || o.customDepthMaterial || !o.matrixAutoUpdate) return false; const m = o.material, q = o.geometry, a = q?.attributes; if (!m || Array.isArray(m) || m.transparent && !haze(o, m) || m.visible === false || m.wireframe || m.isShaderMaterial || local(m) || !a?.position || !a.normal || !a.position.array?.length) return false;
  if (!o.doble && (o.onBeforeRender !== OWN.onBeforeRender || o.onBeforeShadow !== OWN.onBeforeShadow || q.drawRange.start !== 0 || q.drawRange.count < (q.index?.count ?? a.position.count))) return false; if (Object.keys(q.morphAttributes).length) return false; for (const k in a) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') return false; return !a.color || a.color.itemSize === 3;
}
/** Whether its shader looks at where a point is within the thing (ice, leaves in the wind): in the batch that would be the place in the world. */
const LOCAL = new WeakMap(), local = m => { const f = m.onBeforeCompile; let k = LOCAL.get(f); if (k === undefined) LOCAL.set(f, k = /\bposition\b/.test(String(f))); return k; };
/** Whether its shadow is the shadow of its shape, no more: it goes with all the others. */
const simple = m => m.side === THREE.FrontSide && !m.alphaTest && m.shadowSide == null && !m.displacementMap && !m.alphaMap;
/** The ball round a piece, as three.js makes it: the middle of its box, and how far its farthest corner is. */
function ball(b, A, v0, v1) { const x = (b.min.x + b.max.x) / 2, y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2; let m = 0; for (let k = v0 * 3, n = v1 * 3; k < n; k += 3) { const a = A[k] - x, c = A[k + 1] - y, d = A[k + 2] - z, e = a * a + c * c + d * d; if (e > m) m = e; } return [x, y, z, Math.sqrt(m)]; }
/** And round a thing where it stands. */
function round(g) { if (g.s) return g.s; const o = g.o, q = o.geometry; if (!q.boundingSphere) q.computeBoundingSphere(); _v.copy(q.boundingSphere.center).applyMatrix4(o.matrixWorld); return g.s = [_v.x, _v.y, _v.z, q.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis()]; }
const SHADOW_ONLY = new THREE.MeshBasicMaterial({ name: 'shadowOnly', colorWrite: false, depthWrite: false, fog: false });
function box(b, A, v0, v1) { let a = 1e9, c = 1e9, d = 1e9, e = -1e9, f = -1e9, h = -1e9; for (let k = v0 * 3, n = v1 * 3; k < n; k += 3) { const x = A[k], y = A[k + 1], z = A[k + 2]; if (x < a) a = x; if (x > e) e = x; if (y < c) c = y; if (y > f) f = y; if (z < d) d = z; if (z > h) h = z; } b.min.set(a, c, d); b.max.set(e, f, h); }
function planes(cam) { F.setFromProjectionMatrix(_s.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); F.planes.forEach((p, i) => { P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.constant; }); }
function inside(a, b, c, d, e, f) { for (let o = 0; o < 24; o += 4) { const x = P[o], y = P[o + 1], z = P[o + 2]; if (x * (x > 0 ? d : a) + y * (y > 0 ? e : b) + z * (z > 0 ? f : c) + P[o + 3] < 0) return false; } return true; }
