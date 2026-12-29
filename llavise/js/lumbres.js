// The halos of the lamps that somebody can put out (the arc lamps of the quay and of the Alameda): a THREE.Sprite each, twenty-eight orders in one picture of the river. Those of one material go together through js/soplo.js, from far to near.
// A halo only adds light, so it is the same before or after another; but not before or after hair, glass or water. The order is cut at each of those that a halo touches in the picture, as three.js would have come to them one by one.
import * as THREE from 'three';
import { Soplo } from './soplo.js';
/** Who plays: the camera, and the people whose hair stands among the halos. js/turnos.js puts it here. */
export const casa = { eng: null };
const OWN = THREE.Object3D.prototype, AWAY = 0;
const adds = m => m._suma || m.blending === THREE.AdditiveBlending;   // on phones what adds light has another name (js/ligera.js, suma)
const plain = o => { const m = o.material; return o.isSprite && !o.children.length && !o.renderOrder && o.onBeforeRender === OWN.onBeforeRender && o.center.x === 0.5 && o.center.y === 0.5 && adds(m) && m.transparent && !m.depthWrite && m.depthTest && m.sizeAttenuation && !m.alphaMap && !m.rotation; };
const veil = o => { const m = Array.isArray(o.material) ? o.material.find(x => x.transparent) : o.material; return (o.isMesh || o.isSprite || o.isPoints || o.isLine) && m?.transparent && !adds(m) && !o.renderOrder && o.name !== 'soplo'; };
export class Lumbres {
  constructor(group) { this.group = group; this.sets = new Map(); this.veils = []; }
  /** Who is there, after something has joined or left the place. True: a cloud has joined it now, and the list has to be made again. */
  enlist(Q) {
    const by = new Map(); this.veils.length = 0; Q.list.forEach((o, k) => { if (plain(o)) (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push([o, k]); else if (veil(o)) this.veils.push({ o, k, 0: new THREE.Vector3(), 1: 0 }); });
    for (const [m, s] of this.sets) if (by.get(m)?.length !== s.L.length || by.get(m).some(([o], i) => o !== s.L[i][0])) this.undo(m); else s.L = by.get(m);
    for (const [m, L] of by) { if (L.length < 3 || this.sets.has(m)) continue; const cloud = new Soplo(L.length, { map: m.map, color: m.color, blending: THREE.AdditiveBlending, fog: m.fog, toneMapped: m.toneMapped }); cloud.name = 'halos'; this.sets.set(m, { L, cloud, mask: L.map(([o]) => o.layers.mask) }); for (const [o] of L) o.layers.mask = AWAY; this.group.add(cloud); }
    return Q.stale;
  }
  undo(m) { const s = this.sets.get(m); if (!s) return; s.L.forEach(([o], i) => { if (o.layers.mask === AWAY) o.layers.mask = s.mask[i]; }); s.cloud.quita(); this.sets.delete(m); }
  /** Once a picture, before it: V says who can be seen at all. */
  pon(V) {
    if (!this.sets.size || !casa.eng) return; const cuts = this.cuts ??= []; cuts.length = 0; for (const c of this.veils) { const o = c.o, g = o.geometry; if (!V[c.k]) continue; c[1] = o.matrixWorld.getMaxScaleOnAxis(); if (o.isSprite) c[0].setFromMatrixPosition(o.matrixWorld); else { if (!g.boundingSphere) g.computeBoundingSphere(); c[0].copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); c[1] *= g.boundingSphere.radius; } cuts.push(c); }
    for (const [m, { L, cloud }] of this.sets) { cloud.mat.color.copy(m.color); L.forEach(([o, k], i) => { const s = cloud.l[i], e = o.matrixWorld.elements; s.opacity = V[k] && m.visible ? m.opacity : 0; s.position.set(e[12], e[13], e[14]); s.scale.set(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), 1); }); cloud.pon(casa.eng, cuts); }
  }
  /** As they were (for the tests, and when the place is left). */
  all() { for (const m of [...this.sets.keys()]) this.undo(m); }
}
