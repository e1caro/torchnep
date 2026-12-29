// The carved figures of the Alameda: Hercules, Julius Caesar and the lions (assets/estatuas/*.glb, made in Blender by tools/estatuas/).
//   const s = await loadStatue('hercules');  w.root.add(s.group);  s.look(point) turns the head towards it, s.arm.rotation moves the arm.
// One mesh for each part that moves (cuerpo, cabeza, brazo), one material for all of them, feet on y 0, looking at +Z. The stone carries its own
// painted light (warm from the braziers at its foot, cold from the vault), so a statue reads from across the water without a lamp: s.light(k).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';

const BASE = new URL('../assets/estatuas/', import.meta.url), cache = new Map();

/** Resolves to { name, group, head, arm, mat, look(p, dt, max), light(k) }, or null when the file cannot be read (the level goes on without it). */
export async function loadStatue(name) {
  try {
    if (!cache.has(name)) { const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); cache.set(name, gl.loadAsync(new URL(name + '.glb', BASE).href)); }
    const src = (await cache.get(name)).scene, group = src.clone(true); let mat = null; group.name = name;
    group.traverse(o => { if (!o.isMesh) return; mat ??= o.material; o.material = mat; o.castShadow = o.receiveShadow = true; });
    for (const t of [mat.map, mat.normalMap, mat.emissiveMap]) if (t) t.anisotropy = 4;
    const head = group.getObjectByName('cabeza') ?? null, arm = group.getObjectByName('brazo') ?? null, v = new THREE.Vector3(), full = mat.emissiveIntensity || 1;
    return { name, group, head, arm, mat,
      /** Turn the head towards a point of the level, no further than max radians to either side; dt eases it (leave it out to jump). */
      look(p, dt = null, max = 0.6) {
        if (!head) return; head.parent.updateWorldMatrix(true, false); v.copy(p); head.parent.worldToLocal(v).sub(head.position);
        const y = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -max, max), x = THREE.MathUtils.clamp(Math.atan2(-v.y, Math.hypot(v.x, v.z)), -0.12, 0.3), k = dt == null ? 1 : 1 - Math.exp(-dt * 1.4);
        head.rotation.order = 'YXZ'; head.rotation.y += (y - head.rotation.y) * k; head.rotation.x += (x - head.rotation.x) * k;
      },
      /** How strongly the painted light shines: 1 as made, 0 out. */
      light(k) { mat.emissiveIntensity = full * k; } };
  } catch (e) { cache.delete(name); console.warn('statue', name, e?.message ?? e); return null; }
}
