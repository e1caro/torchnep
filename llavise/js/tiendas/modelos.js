// The sculpted dishes and goods (assets/tiendas/*.glb, made by tools/tiendas): loaded once, when a level that sells them is built.
// A dish is one drawing and several meshes: v0_9 is there from the first bite to the last, v0_2 goes at the second, r1_2 is the roll once bitten; lod is the whole thing, light, for a glass case.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three-addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three-addons/libs/meshopt_decoder.module.js';
import { Q } from '../core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), C = new Map(), WAIT = new Map(), BASE = new URL('../../assets/tiendas/', import.meta.url);
export const foto = n => new URL(n + '.webp', BASE).href;
const plain = (g, m) => { const o = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = g.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); o.setAttribute(k, new THREE.BufferAttribute(f, n)); } o.setIndex(g.index); o.applyMatrix4(m); return o; };
async function small(t) { if (!t?.image || t.userData.small) return; t.userData.small = 1; try { const i = t.image; t.image = await createImageBitmap(i, { resizeWidth: Math.max(64, i.width >> 1), resizeHeight: Math.max(64, i.height >> 1), resizeQuality: 'high' }); i.close?.(); t.needsUpdate = true; } catch (e) { /* keep the big one */ } }
/** Load these by name; a missing one only warns. */
export function carga(names) {
  return Promise.all(names.map(n => C.has(n) ? null : WAIT.get(n) ?? WAIT.set(n, (async () => {
    try {
      const g = await L.loadAsync(new URL(n + '.glb', BASE).href); g.scene.updateMatrixWorld(true); const P = new Map(); let mat = null;
      g.scene.traverse(o => { if (o.isMesh) { const k = /^(lod|[vr]\d+_\d+)/.exec(o.name)?.[1] ?? /^(lod|[vr]\d+_\d+)/.exec(o.parent?.name ?? '')?.[1] ?? o.name; P.set(k, plain(o.geometry, o.matrixWorld)); mat ??= o.material; } });
      if (Q.level === 'low') { await small(mat.map); await small(mat.normalMap); await small(mat.roughnessMap); } mat.name = 'pieza:' + n; mat.envMapIntensity = 1; mat.color.setScalar(0.8); mat.emissiveMap = mat.map; mat.emissive.set(0xffffff); mat.emissiveIntensity = 0.03; for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 4;
      C.set(n, { mat, P });
    } catch (e) { console.warn('tiendas: no model', n, e.message); }
  })()).get(n)));
}
export const hay = n => C.has(n);
/** The light copy: { geo, mat } for a builder. */
export const ligera = n => { const m = C.get(n); return m && { geo: m.P.get('lod') ?? [...m.P.values()][0], mat: m.mat }; };
/** The whole thing at its first bite, in one mesh: for the piece that stands nearest the glass. */
export const enteros = n => { const m = C.get(n); if (!m) return null; m.uno ??= mergeGeometries([...m.P].filter(([k]) => k !== 'lod' && !/^[vr][1-9]/.test(k)).map(([, g]) => { const q = g.index ? g.toNonIndexed() : g; return q; })); return { geo: m.uno, mat: m.mat }; };
/** The whole thing, in parts that can be hidden: a group with .bite(k). */
export function plato(n) {
  const m = C.get(n), g = new THREE.Group(); if (!m) return null; const parts = [];
  for (const [k, geo] of m.P) { if (k === 'lod' && m.P.size > 1) continue; const o = new THREE.Mesh(geo, m.mat), q = /^([vr])(\d+)_(\d+)/.exec(k); o.castShadow = o.receiveShadow = true; o.userData.sharedGeo = true; o.name = k; parts.push({ o, a: q ? +q[2] : 0, b: q ? +q[3] : 9, roll: q?.[1] === 'r' }); g.add(o); }
  g.parts = parts; g.bite = k => { for (const p of parts) p.o.visible = k >= p.a && k < p.b; }; g.bite(0); return g;
}
