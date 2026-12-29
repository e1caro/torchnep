// What somebody wears or carries, made of many small solids that never move from one another (toes, candles, chains), is one order for each solid and each picture: the bare feet of Elcano's five were 140 of them, twice over with the river.
// cose(root): the solids of one material become one, in the place where root is. Whatever has a name or children of its own, or is not plain, is left as it was.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function cose(root) {
  root.updateMatrixWorld(true); const by = new Map(), back = root.matrixWorld.clone().invert();
  root.traverse(o => { if (o === root || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.name || o.children.length || Array.isArray(o.material) || o.renderOrder || !o.visible) return; const k = [o.material.uuid, o.castShadow, o.receiveShadow, !!o.geometry.index, Object.keys(o.geometry.attributes).sort()].join(); (by.get(k) ?? by.set(k, []).get(k)).push(o); });
  for (const L of by.values()) { if (L.length < 2) continue; const g = mergeGeometries(L.map(o => { const q = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld)); q.morphAttributes = {}; return q; }), false); if (!g) continue; const m = new THREE.Mesh(g, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; for (const o of L) { o.removeFromParent(); o.geometry.dispose(); } root.add(m); }
  return root;
}
