// What stands still is not worked out again. three.js makes the matrix of everything in the scene at every picture, a thousand things that nobody touches; here they are a flat list, parents first, and of each only
// its place, its turn and its size are looked at: if they are what they were, and nothing it hangs from has moved, it is left alone. The list is made again when something joins or leaves the group, and what was known of the rest is kept.
import * as THREE from 'three';
const O = THREE.Object3D.prototype, own = O.updateMatrixWorld; for (const k of ['add', 'remove', 'attach']) { const f = O[k]; O[k] = function (...a) { if (this._quieto) this._quieto.stale = true; return f.apply(this, a); }; }

/** From here on the group visits its own in this way. group.quieto: list (everything, parents first), up (where the parent is), since (1: it has moved since somebody last asked), mark (one more each time that the list is made). */
export function quieto(group) {
  const Q = group.quieto = group._quieto = { list: [], up: new Int32Array(0), since: new Uint8Array(0), mark: 0, stale: true }; let was = new Float64Array(0), moved = new Uint8Array(0);
  const make = () => { const at = new Map(Q.list.map((o, i) => [o, i])), L = [], u = [], from = [], old = Q.list, ups = Q.up, go = (o, p) => { const i = L.length, k = at.get(o); L.push(o); u.push(p); o._quieto = Q; from.push(k !== undefined && (ups[k] < 0 ? null : old[ups[k]]) === (p < 0 ? null : L[p]) ? k : -1); if (o.updateMatrixWorld === own) for (const c of o.children) go(c, i); };
    for (const c of group.children) go(c, -1); const n = L.length, w = new Float64Array(n * 10).fill(NaN), s = new Uint8Array(n).fill(1); from.forEach((k, i) => { if (k < 0) return; for (let j = 0; j < 10; j++) w[i * 10 + j] = was[k * 10 + j]; s[i] = Q.since[k]; }); was = w; moved = new Uint8Array(n); Q.list = L; Q.up = Int32Array.from(u); Q.since = s; Q.mark++; Q.stale = false; };
  group.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; if (Q.stale) make(); const L = Q.list, up = Q.up, since = Q.since;
    for (let i = 0, k = 0, n = L.length; i < n; i++, k += 10) {
      const o = L[i], a = up[i]; if (o.updateMatrixWorld !== own) { o.updateMatrixWorld(force || a >= 0 && moved[a] === 1); since[i] = 1; continue; } let m = a >= 0 && moved[a] === 1 || !o.matrixAutoUpdate && o.matrixWorldNeedsUpdate;   // whoever asks where a thing is (getWorldPosition) leaves that mark on all it hangs from, though nothing has moved
      if (o.matrixAutoUpdate) { const p = o.position, q = o.quaternion, s = o.scale; if (was[k] !== p.x || was[k + 1] !== p.y || was[k + 2] !== p.z || was[k + 3] !== q._x || was[k + 4] !== q._y || was[k + 5] !== q._z || was[k + 6] !== q._w || was[k + 7] !== s.x || was[k + 8] !== s.y || was[k + 9] !== s.z) {
        was[k] = p.x; was[k + 1] = p.y; was[k + 2] = p.z; was[k + 3] = q._x; was[k + 4] = q._y; was[k + 5] = q._z; was[k + 6] = q._w; was[k + 7] = s.x; was[k + 8] = s.y; was[k + 9] = s.z; o.matrix.compose(p, q, s); m = true; } }
      else if (was[k] !== was[k]) { was[k] = 0; m = true; }
      if (m || force === true) { if (o.matrixWorldAutoUpdate) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); } o.matrixWorldNeedsUpdate = false; moved[i] = m ? 1 : 0; if (m) since[i] = 1; }
  };
}
