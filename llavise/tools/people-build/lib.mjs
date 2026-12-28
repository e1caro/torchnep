import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import * as THREE from 'three';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
export const MORPHS = { blinkL: 'AK_09_EyeBlinkLeft', blinkR: 'AK_10_EyeBlinkRight', jaw: 'AK_25_JawOpen', aa: 'AA_VI_10_aa', ee: 'AA_VI_11_E', oh: 'AA_VI_13_O', uu: 'AA_VI_14_U', pp: 'AA_VI_01_PP', smileL: 'AK_44_MouthSmileLeft', smileR: 'AK_45_MouthSmileRight', frownL: 'AK_30_MouthFrownLeft', frownR: 'AK_31_MouthFrownRight', browL: 'AK_01_BrowDownLeft', browR: 'AK_02_BrowDownRight', browUp: 'AK_03_BrowInnerUp' };
const cache = new Map();
export async function load(name, lv = 'high') {
  const k = name + lv; if (cache.has(k)) return cache.get(k);
  const d = await io.read(new URL(`../src/rel/rocketbox-threejs-${lv}/${name}.${lv}.glb`, import.meta.url).pathname), r = d.getRoot(), prims = {}, rest = {};
  for (const n of r.listNodes()) if (!n.getMesh()) rest[n.getName()] = { t: n.getTranslation(), q: n.getRotation(), p: n.getParentNode()?.getName() ?? null, w: n.getWorldMatrix() };
  const order = r.listSkins()[0].listJoints().map(j => j.getName());
  for (const n of r.listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) {
    const s = n.getSkin(), ibm = new THREE.Matrix4().fromArray(s.getInverseBindMatrices().getElement(0, [])), M = new THREE.Matrix4().fromArray(rest[order[0]].w).multiply(ibm), sc = Math.cbrt(M.determinant());
    const g = k => { const a = p.getAttribute(k); if (!a) return null; const e = a.getElementSize(), o = new Float32Array(a.getCount() * e), v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let j = 0; j < e; j++) o[i * e + j] = v[j]; } return o; };
    const pos = g('POSITION'), nrm = g('NORMAL'), v = new THREE.Vector3(); for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(M).toArray(pos, i); v.fromArray(nrm, i).transformDirection(M).toArray(nrm, i); }
    const names = n.getMesh().getExtras().targetNames || [], morphs = {}, T = p.listTargets();
    if (T.length) for (const [k, nm] of Object.entries(MORPHS)) { const t = T[names.indexOf(nm)], a = t.getAttribute('POSITION'), o = new Float32Array(pos.length), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.fromArray(e).transformDirection(M).multiplyScalar(Math.hypot(...e) * sc).toArray(o, i * 3); } morphs[k] = o; }
    const m = p.getMaterial(), key = m.getName().split('_')[1], tx = t => t ? Buffer.from(t.getImage()) : null;
    prims[key] = { key, pos, nrm, uv: g('TEXCOORD_0'), joints: Uint8Array.from(g('JOINTS_0')), weights: g('WEIGHTS_0'), idx: Uint32Array.from(p.getIndices().getArray()), morphs, color: tx(m.getBaseColorTexture()), normal: tx(m.getNormalTexture()), rough: tx(m.getMetallicRoughnessTexture()), blend: m.getAlphaMode() !== 'OPAQUE', factors: [m.getRoughnessFactor(), m.getMetallicFactor(), m.getBaseColorFactor()] };
  }
  const o = { name, prims, rest, order }; cache.set(k, o); return o;
}
export const clone = p => ({ ...p, pos: p.pos.slice(), nrm: p.nrm.slice(), uv: p.uv.slice(), joints: p.joints.slice(), weights: p.weights.slice(), idx: p.idx.slice(), morphs: Object.fromEntries(Object.entries(p.morphs).map(([k, v]) => [k, v.slice()])) });
export function components(p) { // welded by position
  const n = p.pos.length / 3, par = new Int32Array(n).map((_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, m = new Map();
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(j => Math.round(p.pos[i * 3 + j] * 4000)).join(); if (m.has(k)) par[f(i)] = f(m.get(k)); else m.set(k, i); }
  for (let i = 0; i < p.idx.length; i += 3) { par[f(p.idx[i])] = f(p.idx[i + 1]); par[f(p.idx[i + 1])] = f(p.idx[i + 2]); }
  const id = new Map(), c = new Int32Array(n); for (let i = 0; i < n; i++) { const r = f(i); if (!id.has(r)) id.set(r, id.size); c[i] = id.get(r); } return { c, n: id.size };
}
export async function sampler(img) { const { data, info } = await sharp(img).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return (u, v) => { const x = Math.min(info.width - 1, Math.max(0, Math.floor(u * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(v * info.height))), i = (y * info.width + x) * 3; return [data[i], data[i + 1], data[i + 2]]; }; }
export function subset(p, keepTri) { // keepTri(a,b,c) on vertex ids; drops unused vertices
  const map = new Map(), idx = []; for (let i = 0; i < p.idx.length; i += 3) { const t = [p.idx[i], p.idx[i + 1], p.idx[i + 2]]; if (!keepTri(...t)) continue; for (const v of t) { if (!map.has(v)) map.set(v, map.size); idx.push(map.get(v)); } }
  const pick = (a, e) => { const o = new a.constructor(map.size * e); for (const [f, t] of map) for (let j = 0; j < e; j++) o[t * e + j] = a[f * e + j]; return o; };
  return { ...p, pos: pick(p.pos, 3), nrm: pick(p.nrm, 3), uv: pick(p.uv, 2), joints: pick(p.joints, 4), weights: pick(p.weights, 4), idx: Uint32Array.from(idx), morphs: Object.fromEntries(Object.entries(p.morphs).map(([k, v]) => [k, pick(v, 3)])) };
}
export function setW(p, i, list) { let s = 0; list = list.filter(x => x[1] > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4); for (const x of list) s += x[1]; for (let j = 0; j < 4; j++) { p.joints[i * 4 + j] = list[j]?.[0] ?? 0; p.weights[i * 4 + j] = (list[j]?.[1] ?? 0) / s; } }
export { Document, sharp, THREE, MeshoptEncoder };
