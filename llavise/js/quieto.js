// What stands still is not worked out again. three.js makes the matrix of everything in the scene at every picture, a thousand things that nobody touches; here they are a flat list, parents first, and of each only
// its place, its turn and its size are looked at: if they are what they were, and nothing it hangs from has moved, it is left alone. The list is made again when anything joins or leaves the scene.
import * as THREE from 'three';
const O = THREE.Object3D.prototype, own = O.updateMatrixWorld; let joined = 0; for (const k of ['add', 'remove']) { const f = O[k]; O[k] = function (...a) { joined++; return f.apply(this, a); }; }

/** From here on the group visits its own in this way. */
export function quieto(group) {
  let L = [], up, was, moved, mark = -1; const list = () => { mark = joined; L = []; const u = [], go = (o, p) => { const i = L.length; L.push(o); u.push(p); if (o.updateMatrixWorld === own) for (const c of o.children) go(c, i); }; for (const c of group.children) go(c, -1); up = Int32Array.from(u); was = new Float64Array(L.length * 10).fill(NaN); moved = new Uint8Array(L.length); };
  group.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; if (mark !== joined) list();
    for (let i = 0, k = 0, n = L.length; i < n; i++, k += 10) {
      const o = L[i], a = up[i]; if (o.updateMatrixWorld !== own) { o.updateMatrixWorld(force || a >= 0 && moved[a] === 1); continue; } let m = force === true || a >= 0 && moved[a] === 1 || o.matrixWorldNeedsUpdate;
      if (o.matrixAutoUpdate) { const p = o.position, q = o.quaternion, s = o.scale; if (was[k] !== p.x || was[k + 1] !== p.y || was[k + 2] !== p.z || was[k + 3] !== q._x || was[k + 4] !== q._y || was[k + 5] !== q._z || was[k + 6] !== q._w || was[k + 7] !== s.x || was[k + 8] !== s.y || was[k + 9] !== s.z) {
        was[k] = p.x; was[k + 1] = p.y; was[k + 2] = p.z; was[k + 3] = q._x; was[k + 4] = q._y; was[k + 5] = q._z; was[k + 6] = q._w; was[k + 7] = s.x; was[k + 8] = s.y; was[k + 9] = s.z; o.matrix.compose(p, q, s); m = true; } }
      else if (was[k] !== was[k]) { was[k] = 0; m = true; }
      if (m) { if (o.matrixWorldAutoUpdate) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; } moved[i] = m ? 1 : 0; }
  };
}
