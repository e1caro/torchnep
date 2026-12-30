// The bodies of those who are not people: the Lizard, the Giantess, the Roman of stone, the King's head, the serpent, the skull on its tile (assets/criaturas, made by tools/molde/criaturas).
// js/chars.js still gives them their bones, how they move, and all that they hold or that shines; what is read here takes the place of the skin and clothes it used to draw. Without the file the old figure is drawn whole.
// Each is some megabytes, so a chapter brings those it puts on stage before it shows, and they go when neither it nor the next one needs them:
//   const C = criaturas({ small }); await C.trae('ch03'); ... C.deja('ch03')      in between makeCharacter(kind) of js/chars.js as always
//   await loadCriaturas({ small: true, only: ['lagarto'] })      for a page of tests
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';
import { HECHOS } from './chars.js';
import { FIERAS } from './reparto.js';

const BASE = new URL('../assets/criaturas/', import.meta.url), OFF = /[?&]criaturas=0/.test(globalThis.location?.search ?? '');
/** Those that are made. */
export const CRIATURAS = ['lagarto', 'giganta'];

/** The numbers of an attribute as they are meant, moved by the matrix of its node (that is how a packed file keeps its places). */
const wide = (a, m, turn) => { const o = new Float32Array(a.count * 3), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); turn ? v.transformDirection(m) : v.applyMatrix4(m); v.toArray(o, i * 3); } return new THREE.BufferAttribute(o, 3); };
const loose = a => { const n = a.itemSize, o = new a.array.constructor(a.count * n), g = ['getX', 'getY', 'getZ', 'getW'], raw = a.normalized; const b = a.isInterleavedBufferAttribute ? a.data : null; if (b) for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = b.array[i * b.stride + a.offset + k]; else o.set(a.array.subarray(0, o.length)); return new THREE.BufferAttribute(o, n, raw); };

/** Reads them. small: the phone's (few triangles, one picture for all its parts). only: which ones. */
export async function loadCriaturas({ small = false, only = CRIATURAS } = {}) {
  if (OFF) return; const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(only.filter(k => !HECHOS.has(k)).map(async kind => { try {
    const { scene } = await gl.loadAsync(new URL((small ? 'fono/' : '') + kind + '.glb', BASE).href), parts = []; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes, g = new THREE.BufferGeometry(); g.setAttribute('position', wide(a.position, o.matrixWorld)); g.setAttribute('normal', wide(a.normal, o.matrixWorld, true)); g.setAttribute('uv', loose(a.uv)); g.setAttribute('skinIndex', loose(a.skinIndex)); g.setAttribute('skinWeight', loose(a.skinWeight)); g.setIndex(o.geometry.index); g.computeBoundingSphere(); g.computeBoundingBox();
      const m = o.material; m.name = `criatura:${kind}`; m.side = THREE.FrontSide; for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = small ? 2 : 8; parts.push({ name: o.name || 'cuerpo', g, m, bones: o.userData.bones ?? o.geometry.userData.bones, of: o.userData.parts ?? o.geometry.userData.parts, moves: o.userData.moves ?? o.geometry.userData.moves }); });
    if (!parts.length || parts.some(p => !p.bones)) throw new Error('no bones in it'); HECHOS.set(kind, { parts, has: new Set(parts.flatMap(p => p.of ?? [p.name])), dress: R => dress(R, kind, parts) });
  } catch (e) { console.warn('creature', kind, e?.message ?? e); } }));
}

/** By chapters. trae: brings those of a chapter. deja: once the stage before has been taken down, forgets those that neither this chapter nor the next one needs. One that cannot be read is drawn as before, and is asked for again another time. */
export function criaturas({ small = false } = {}) {
  const ids = Object.keys(FIERAS), of = id => (FIERAS[id] ?? []).filter(k => CRIATURAS.includes(k));
  return { trae: id => loadCriaturas({ small, only: of(id) }),
    deja(id) { const keep = new Set([...of(id), ...of(ids[ids.indexOf(id) + 1])]); for (const [k, h] of HECHOS) { if (keep.has(k)) continue; HECHOS.delete(k); for (const p of h.parts) { p.g.dispose(); for (const t of new Set([p.m.map, p.m.normalMap, p.m.roughnessMap, p.m.metalnessMap, p.m.aoMap])) if (t) { t.dispose(); t.source.data?.close?.(); } p.m.dispose(); } } } };
}

/** Puts the made body on the bones of a figure that js/chars.js has just built. moves: bones that stand a little elsewhere in the made face than in ours (eyes and embers set deeper). */
function dress(R, kind, parts) {
  for (const [n, d] of Object.entries(parts.find(p => p.moves)?.moves ?? {})) if (R.b[n]) { R.b[n].position.x += d[0]; R.b[n].position.y += d[1]; R.b[n].position.z += d[2]; }
  for (const p of parts) {
    const to = p.bones.map(n => R.id[n]); if (to.some(i => i === undefined)) { console.warn('creature', kind, 'a bone is missing'); continue; } let g = p.g; if (!g.userData.placed) { const J = g.attributes.skinIndex; for (let i = 0; i < J.array.length; i++) J.array[i] = to[J.array[i]]; g.userData.placed = true; }
    const m = new THREE.SkinnedMesh(g, p.m); m.name = `${kind}:hecho_${p.name}`; m.castShadow = m.receiveShadow = true; m.bind(R.skeleton, new THREE.Matrix4()); const s = Object.values(R.meshes)[0]; m.boundingSphere = s?.boundingSphere?.clone() ?? new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); m.boundingBox = s?.boundingBox?.clone() ?? null; R.root.add(m); (R.made ??= []).push(m);
  }
}
