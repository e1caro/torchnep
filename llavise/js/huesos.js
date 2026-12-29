// The bones of a figure, worked out in one go, and only when the figure has moved.
// three.js visits every bone of every person at every picture: a matrix made, another multiplied, a third for the skin, seventy times a head, also for whoever stands behind a wall.
// Here the bones are a flat list, parents first, worked out in the space of the figure. So a person who only changes place costs one matrix; the list is gone through when the pose is new
// and somebody is going to draw it (skeleton.update is asked for by the renderer, just before the first drawing).
// The bones stay what they were for everyone else: getWorldPosition and friends work their own way up from position and quaternion.
import * as THREE from 'three';
import { seat, moved, visit, done } from './pliego.js';
import { guarda } from './gentio.js';
import { pocos } from './pocos.js';
const put = THREE.Object3D.prototype.add, _m = new THREE.Matrix4();

export class Huesos {
  /** The figure under root, or null when it is not built as usual: bones and skins side by side in one group. */
  static of(root) {
    const skins = [], bones = []; let ok = true, body = null; const go = o => { for (const c of o.children) { if (c.isBone) { bones.push(c); go(c); } else if (o.isBone) continue; else { if (c.isSkinnedMesh) skins.push(c); go(c); } } }; go(root); if (!skins.length || !bones.length) return null;
    for (const s of skins) { body ??= s.parent; if (s.parent !== body || s.children.length) ok = false; } for (const b of bones) if (!b.parent.isBone && b.parent !== body) ok = false; const all = new Set(bones); for (const s of skins) for (const b of s.skeleton.bones) if (b?.parent && !all.has(b)) ok = false;
    return ok ? new Huesos(body, skins, bones) : null;
  }
  constructor(body, skins, bones) {
    const n = bones.length, at = new Map(bones.map((b, i) => [b, i])), me = this; Object.assign(this, { body, skins, bones, n, up: Int16Array.from(bones, b => at.get(b.parent) ?? -1), L: new Float64Array(n * 12), stale: true, times: 0, moves: 0, hung: null });
    guarda(skins); for (const b of bones) b.add = function (...o) { me.hung = null; return put.apply(this, o); };
    this.sks = [...new Set(skins.map(s => s.skeleton))].map(sk => this.join(sk, at)); this.rest = body.children.filter(o => !o.isBone && !o.isSkinnedMesh);
    // the skins are drawn in the space of the figure. Whoever casts a ray on one gets the bones in the world, as three.js wants them for that
    for (const s of skins) if (this.sks.find(k => k.sk === s.skeleton).own) { s.bindMode = 'detached'; s.bindMatrixInverse.identity(); }
    for (const s of skins) { const own = s.bindMode === 'detached', ray = s.raycast; s.raycast = function (r, hits) { body.updateWorldMatrix(true, false); me.world(); this.matrixWorld.copy(body.matrixWorld); this.bindMatrixInverse.copy(this.matrixWorld).invert(); try { ray.call(this, r, hits); } finally { if (own) this.bindMatrixInverse.identity(); this.bindMatrixInverse.elements[3] = this.skeleton.at ?? 0; } }; }
    body.add = function (...o) { me.hung = null; return put.apply(this, o); };
    body.updateMatrixWorld = function (force) { me.place(force); };
  }
  /** A skeleton made to take its bones from here. One that is worked out by somebody else (cloth, js/tela.js) goes on so, and finds the bones in the world. */
  join(sk, at) {
    const me = this, own = !Object.hasOwn(sk, 'update'), k = { sk, own, seen: -1, turn: -1 }; seat(sk);
    if (!own) { const f = sk.update; sk.update = function () { if (done(k)) return; me.world(); if (k.seen === me.moves) return; k.seen = me.moves; const t = this.boneTexture; this.boneTexture = null; f.call(this); this.boneTexture = t; moved(this); }; return k; }
    const n = sk.bones.length, J = Int16Array.from(sk.bones, b => at.get(b) ?? -1); if (sk.vuelo) (this.vuelos ??= []).push([sk.vuelo.hang, J, sk.boneInverses, J[sk.vuelo.from]]); const I = new Float64Array(n * 12); sk.boneInverses.forEach((m, i) => { const e = m.elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) I[i * 12 + c * 3 + r] = e[c * 4 + r]; });
    sk.update = function () { if (done(k)) return; if (me.stale) me.work(); if (k.seen === me.times) return; k.seen = me.times; const L = me.L, M = this.boneMatrices;
      for (let i = 0; i < n; i++) { const a = J[i] * 12, b = i * 12, o = i * 16; if (a < 0) continue; const l0 = L[a], l1 = L[a + 1], l2 = L[a + 2], l3 = L[a + 3], l4 = L[a + 4], l5 = L[a + 5], l6 = L[a + 6], l7 = L[a + 7], l8 = L[a + 8];
        for (let c = 0; c < 4; c++) { const x = I[b + c * 3], y = I[b + c * 3 + 1], z = I[b + c * 3 + 2], q = o + c * 4; M[q] = l0 * x + l3 * y + l6 * z; M[q + 1] = l1 * x + l4 * y + l7 * z; M[q + 2] = l2 * x + l5 * y + l8 * z; }
        M[o + 12] += L[a + 9]; M[o + 13] += L[a + 10]; M[o + 14] += L[a + 11]; M[o + 15] = 1; }
      moved(this); };
    return k;
  }
  /** Every bone in the space of the figure. */
  work() {
    const { n, bones, up, L } = this; this.stale = false; this.times++;
    for (let i = 0; i < n; i++) {
      const b = bones[i], p = b.position, q = b.quaternion, s = b.scale, x = q._x, y = q._y, z = q._z, w = q._w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, sx = s.x, sy = s.y, sz = s.z, o = i * 12;
      const m0 = (1 - yy - zz) * sx, m1 = (xy + wz) * sx, m2 = (xz - wy) * sx, m3 = (xy - wz) * sy, m4 = (1 - xx - zz) * sy, m5 = (yz + wx) * sy, m6 = (xz + wy) * sz, m7 = (yz - wx) * sz, m8 = (1 - xx - yy) * sz, a = up[i] * 12;
      if (a < 0) { L[o] = m0; L[o + 1] = m1; L[o + 2] = m2; L[o + 3] = m3; L[o + 4] = m4; L[o + 5] = m5; L[o + 6] = m6; L[o + 7] = m7; L[o + 8] = m8; L[o + 9] = p.x; L[o + 10] = p.y; L[o + 11] = p.z; continue; }
      const a0 = L[a], a1 = L[a + 1], a2 = L[a + 2], a3 = L[a + 3], a4 = L[a + 4], a5 = L[a + 5], a6 = L[a + 6], a7 = L[a + 7], a8 = L[a + 8], px = p.x, py = p.y, pz = p.z;
      L[o] = a0 * m0 + a3 * m1 + a6 * m2; L[o + 1] = a1 * m0 + a4 * m1 + a7 * m2; L[o + 2] = a2 * m0 + a5 * m1 + a8 * m2; L[o + 3] = a0 * m3 + a3 * m4 + a6 * m5; L[o + 4] = a1 * m3 + a4 * m4 + a7 * m5; L[o + 5] = a2 * m3 + a5 * m4 + a8 * m5; L[o + 6] = a0 * m6 + a3 * m7 + a6 * m8; L[o + 7] = a1 * m6 + a4 * m7 + a7 * m8; L[o + 8] = a2 * m6 + a5 * m7 + a8 * m8;
      L[o + 9] = a0 * px + a3 * py + a6 * pz + L[a + 9]; L[o + 10] = a1 * px + a4 * py + a7 * pz + L[a + 10]; L[o + 11] = a2 * px + a5 * py + a8 * pz + L[a + 11];
    }
    if (this.vuelos) for (const [f, J, I, k] of this.vuelos) f(L, J, I, k);   // skirts of the lowest setting (js/vuelo.js)
  }
  /** While the picture is drawn: three.js goes down the whole tree of bones of everybody, once for the picture and once for the shadow, to find that nothing hangs there. It is shown only what can be drawn. */
  brief() { const b = this.body; if (this.real || !this.hung) return; let F = this.flat; if (F) for (const o of F) if (o.parent !== b && !o.parent?.isBone) { F = null; break; } if (!F) { F = this.flat = [...this.skins, ...this.rest].filter(o => o.parent === b); for (const [i, L] of this.hung) for (const o of L) if (o.parent === this.bones[i]) F.push(o); } this.real = b.children; b.children = F; }
  full() { if (this.real) { this.body.children = this.real; this.real = null; } }
  /** Bone i in the world. */
  lift(i) { const L = this.L, a = i * 12; _m.set(L[a], L[a + 3], L[a + 6], L[a + 9], L[a + 1], L[a + 4], L[a + 7], L[a + 10], L[a + 2], L[a + 5], L[a + 8], L[a + 11], 0, 0, 0, 1); this.bones[i].matrixWorld.multiplyMatrices(this.body.matrixWorld, _m); }
  world() { if (this.stale) this.work(); const e = this.body.matrixWorld.elements, w = this.at ??= new Float64Array(17).fill(NaN); let same = w[16] === this.times; for (let i = 0; i < 16; i++) if (w[i] !== e[i]) { same = false; w[i] = e[i]; } if (same) return; w[16] = this.times; this.moves++; for (let i = 0; i < this.n; i++) this.lift(i); }   // each cloth asks for them (js/tela.js): once is enough
  /** What stands for the visit of three.js to the group: the group itself, its skins, and what hangs from a bone (a lantern, a paper in the hand). */
  place(force) {
    const b = this.body, W = b.matrixWorld; if (this.real) this.full(); if (!force) for (let o = b; o; o = o.parent) if (!o.visible) return;   // put aside while the picture is drawn (js/turnos.js): the figure, or a group above it
    if (b.matrixAutoUpdate) b.updateMatrix(); b.parent ? W.multiplyMatrices(b.parent.matrixWorld, b.matrix) : W.copy(b.matrix); b.matrixWorldNeedsUpdate = false;
    if (!this.hung) { this.hung = []; this.bones.forEach((o, i) => { const L = o.children.filter(c => !c.isBone); if (L.length) this.hung.push([i, L]); }); this.rest = b.children.filter(o => !o.isBone && !o.isSkinnedMesh); this.skins = b.children.filter(o => o.isSkinnedMesh); this.flat = null; this.placed = -1; }
    let still = !force && pocos(); const e = W.elements, was = this.stood ??= new Float64Array(16).fill(NaN); for (let i = 0; i < 16; i++) if (was[i] !== e[i]) { was[i] = e[i]; still = false; }   // on the lowest setting whoever has not moved leaves their skins where they are
    if (still && this.placed === this.skins.length) { for (const s of this.skins) s.bindMatrixInverse.elements[3] = s.skeleton.at ?? 0; visit(this); } else { this.placed = this.skins.length; for (const s of this.skins) { s.matrixWorld.copy(W); if (s.bindMode === 'attached') s.bindMatrixInverse.copy(W).invert(); s.bindMatrixInverse.elements[3] = s.skeleton.at ?? 0; } visit(this); }
    for (const o of this.rest) o.updateMatrixWorld(true); if (!this.hung.length) return; let up = false;
    for (const [i, L] of this.hung) { let any = force; for (const o of L) if (o.parent === this.bones[i] && (o.isMesh || o.children.length)) any = true; if (!any) continue; if (!up) { up = true; if (this.stale) this.work(); } this.lift(i); for (const o of L) if (o.parent === this.bones[i]) o.updateMatrixWorld(true); }
  }
}
/** A figure of js/people.js or js/chars.js, with its bones worked out here. */
export function huesos(c) { let H = null; try { H = c?.root && Huesos.of(c.root); } catch (e) { console.warn('huesos', e); } if (!H) return c; const u = c.update; c.huesos = H; c.update = (dt, s) => { if (H.aparte && pocos()) { H.falta = (H.falta ?? 0) + dt; if (H.falta < H.aparte) return; dt = H.falta; } H.falta = 0; u(dt, s); H.stale = true; }; return c; }   // aparte: the player far from the camera on the lowest setting takes her poses less often (js/pocos.js)
