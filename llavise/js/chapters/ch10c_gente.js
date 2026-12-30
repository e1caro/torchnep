// The people of the station: who they are among the common bodies of the game, and the few things that make each of them who they are (a visor, two stamps, a pair of
// yellow gloves, a red cap). Whoever gets a body of their own (js/people.js, by the id) wears it here without a change.
import * as THREE from 'three';
import { inHand } from './encuentro.js';

const PI = Math.PI, ZC = 0.02, _a = new THREE.Matrix4(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = PI / 180;
const mat = (c, r = 0.8, m = 0, o = {}) => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }); q.userData.own = true; return q; };
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }, group = (...L) => { const g = new THREE.Group(); if (L.length) g.add(...L); return g; };
const lathe = (pts, n = 18, a = 0, b = PI * 2) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n, a, b);
let MAT = null; const mats = () => MAT ??= {
  celuloide: mat(0x1f7a4a, 0.25, 0, { transparent: true, opacity: 0.82, side: THREE.DoubleSide }), negro: mat(0x17151a, 0.75), sarga: mat(0x1b1a22, 0.95), rojo: mat(0xa81c22, 0.7), charol: mat(0x0e0d10, 0.22), oro: mat(0xc89b3c, 0.35, 0.8), madera: mat(0x6b4326, 0.6), goma: mat(0x3a1412, 0.9), acero: mat(0xb9bec4, 0.25, 0.9), hueso: mat(0xe8dcc0, 0.5),
  lienzo: mat(0xe9e4d6, 0.95, 0, { side: THREE.DoubleSide }), trapo: mat(0xffffff, 0.95, 0, { side: THREE.DoubleSide, vertexColors: true }), verde: mat(0x1d7a3e, 0.85, 0, { side: THREE.DoubleSide }), capa: mat(0x1f2230, 0.95, 0, { side: THREE.DoubleSide }), vidrio: mat(0xe8f0f0, 0.05, 0, { transparent: true, opacity: 0.35 }), vino: mat(0x6e1420, 0.2), papel: mat(0xe8dfc6, 0.9, 0, { side: THREE.DoubleSide }), cuero: mat(0x5a3620, 0.6), amarillo: 0xe0b83a };

// ---------- the things they cannot do without ----------
/** The head as it stands, in metres from its own bone (x to a side, y up, z forward), whatever it is doing now: the skin and the hair that move with it. */
function cabeza(a) {
  const v = V(), h = V(), out = { piel: [], todo: [] }; a.char.root.traverse(o => {
    if (!o.isSkinnedMesh || !/^(head|hair|body)$/.test(o.name)) return; const i = o.skeleton.bones.findIndex(b => b.name === 'Bip01_Head'), { position: P, skinIndex: S, skinWeight: W } = o.geometry.attributes; if (i < 0 || (o.name === 'body' && out.piel.length)) return;
    h.setFromMatrixPosition(_a.copy(o.skeleton.boneInverses[i]).invert()); for (let k = 0; k < P.count; k++) { let w = 0; for (let c = 0; c < 4; c++) if (S.getComponent(k, c) === i) w += W.getComponent(k, c); if (w < 0.6) continue; v.fromBufferAttribute(P, k).applyMatrix4(o.bindMatrix).sub(h); out.todo.push(v.clone()); if (o.name !== 'hair') out.piel.push(out.todo.at(-1)); } }); return out;
}
/** How far the head reaches at that height, all round: a function of the angle (0 in front). */
function contorno(P, y0, y1, n = 36) {
  const R = new Float32Array(n); for (const p of P) { if (p.y < y0 || p.y > y1) continue; const i = Math.round((Math.atan2(p.x, p.z - ZC) / (2 * PI) + 1) * n) % n; R[i] = Math.max(R[i], Math.hypot(p.x, p.z - ZC)); }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (!R[i]) R[i] = R[(i + 1) % n] || R[(i + n - 1) % n]; const at = i => R[((i % n) + n) % n], Q = Array.from(R, (_, i) => Math.max(at(i), (at(i - 2) + at(i + 2)) / 2)), S = Q.map((_, i) => { let s = 0; for (let d = -2; d <= 2; d++) s += Q[(i + d + n) % n]; return s / 5; });
  return a => { const u = ((a / (2 * PI)) % 1 + 1) % 1 * n, i = Math.floor(u), f = u - i; return S[i % n] * (1 - f) + S[(i + 1) % n] * f; };
}
/** A skin over rings: each ring gives [radius, height] for an angle; from a0 to a1. */
function anillos(L, m, n = 40, a0 = -PI, a1 = PI) { const p = [], ix = [], w = n + 1; for (const f of L) for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, [r, y] = f(a, i / n); p.push(Math.sin(a) * r, y, Math.cos(a) * r + ZC); } for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < n; i++) { const q = j * w + i; ix.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); } const g = new THREE.BufferGeometry().setIndex(ix).setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return mesh(g, m); }
/** The visor of a clerk: a band round the forehead and a green peak. */
function visera(C) { if (!C.todo.length) return group(); const M = mats(), y = 0.148, r = contorno(C.todo, y - 0.014, y + 0.018), up = a => y + 0.004 * Math.cos(a), A = PI * 0.4, k = a => Math.pow(Math.max(0, Math.cos(a * PI / 2 / A)), 0.55); return group(anillos([a => [r(a) + 0.002, up(a) - 0.011], a => [r(a) + 0.0055, up(a) - 0.009], a => [r(a) + 0.0055, up(a) + 0.009], a => [r(a) + 0.002, up(a) + 0.011]], M.negro), anillos([0, 0.33, 0.66, 1].map(t => a => [r(a) + 0.005 + 0.074 * t * k(a), up(a) - 0.004 - 0.022 * t * k(a) - 0.008 * t * t]), M.celuloide, 24, -A, A)); }
/** A rubber stamp: the wood to hold and the rubber under it. */
function sello() { const M = mats(); return group(mesh(lathe([[0, 0.1], [0.014, 0.098], [0.017, 0.08], [0.009, 0.05], [0.012, 0.026], [0.026, 0.018], [0.027, 0.006], [0, 0.006]], 12), M.madera), mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 14), M.goma, 0, 0.002)); }
/** A sleeve guard: black sateen from the wrist to the elbow, gathered at both ends. Its own Y runs along the arm. */
const manguito = () => mesh(lathe([[0.041, 0], [0.047, 0.012], [0.052, 0.05], [0.057, 0.15], [0.055, 0.2], [0.049, 0.212]], 14), mats().sarga);
/** The red cap of a station-master, with its gold band and its peak of patent leather. */
function gorra(C) { if (!C.todo.length) return group(); const M = mats(), y = 0.138, r = contorno(C.todo, y - 0.01, y + 0.05), up = a => y + 0.006 * Math.cos(a), A = PI * 0.34, k = a => Math.pow(Math.max(0, Math.cos(a * PI / 2 / A)), 0.6), R = a => 0.128 + 0.012 * Math.cos(a) * Math.cos(a), o = group(
  anillos([a => [r(a) + 0.003, up(a) - 0.002], a => [r(a) + 0.007, up(a)], a => [r(a) + 0.007, up(a) + 0.036], a => [r(a) + 0.004, up(a) + 0.038]], M.oro), anillos([a => [r(a) + 0.005, up(a) + 0.036], a => [r(a) + 0.012, up(a) + 0.05], a => [R(a), up(a) + 0.076], a => [R(a) + 0.003, up(a) + 0.084], a => [R(a) - 0.006, up(a) + 0.093], a => [0.06, up(a) + 0.1], () => [0.001, y + 0.101]], M.rojo),
  anillos([0, 0.4, 0.8, 1].map(t => a => [r(a) + 0.006 + 0.05 * t * k(a), up(a) + 0.003 - 0.03 * t * k(a)]), M.charol, 24, -A, A)); const e = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 16).rotateX(PI / 2), M.oro, 0, y + 0.062, ZC + r(0) + 0.022); e.rotation.x = -0.35; o.add(e); return o; }
/** The flag of Sundays: green, with a gold fringe. */
export function bandera() { const M = mats(), o = group(mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.74, 8), M.madera, 0, 0.24), mesh(new THREE.SphereGeometry(0.016, 10, 8), M.oro, 0, 0.62)), g = new THREE.PlaneGeometry(0.46, 0.34, 14, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 0.46 + 0.5; P.setZ(i, Math.sin(u * 7) * 0.03 * u); P.setY(i, P.getY(i) - u * u * 0.05); } g.computeVertexNormals(); const f = mesh(g, M.verde, 0.24, 0.42), e = mesh(new THREE.PlaneGeometry(0.02, 0.34), M.oro, 0.475, 0.37, 0.02); o.add(f, e); return o; }
const copa = () => { const M = mats(); return group(mesh(lathe([[0, 0], [0.032, 0.002], [0.004, 0.008], [0.0035, 0.07], [0.02, 0.085], [0.036, 0.115], [0.034, 0.15]], 16), M.vidrio), mesh(lathe([[0, 0.078], [0.018, 0.087], [0.032, 0.115], [0, 0.116]], 14), M.vino)); };
const navaja = () => { const M = mats(), b = mesh(new THREE.BoxGeometry(0.004, 0.13, 0.02), M.acero, 0, 0.13); return group(b, mesh(new THREE.BoxGeometry(0.011, 0.13, 0.016), M.hueso, 0, 0.0)); };
export function maletin() { const M = mats(), o = group(), b = mesh(new THREE.BoxGeometry(0.42, 0.27, 0.13), M.cuero, 0, -0.2); o.add(b, mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 14, PI), M.cuero, 0, -0.065)); for (const x of [-0.13, 0.13]) o.add(mesh(new THREE.BoxGeometry(0.03, 0.275, 0.135), M.negro, x, -0.2)); return o; }
/** The short cape of a poet, over the shoulders and open in front. */
function capa() { const M = mats(), g = lathe([[0.335, -0.46], [0.328, -0.3], [0.318, -0.16], [0.296, -0.06], [0.232, 0.012], [0.13, 0.04], [0.098, 0.066]], 40, PI * 0.13, PI * 1.74), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), k = Math.min(1, Math.max(0, -y / 0.4)), r = 1 + 0.045 * k * Math.sin(a * 9); P.setXYZ(i, x * r * 0.98, y, z * r * (0.74 + 0.12 * k)); } g.computeVertexNormals(); return group(mesh(g, M.capa), mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24).rotateX(PI / 2), M.capa, 0, 0.055)); }
function toalla() { const M = mats(), g = new THREE.PlaneGeometry(0.17, 0.62, 5, 16), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i), a = v / 0.1; P.setXYZ(i, P.getX(i) + 0.006 * Math.sin(v * 30), Math.abs(v) < 0.1 ? 0.052 * Math.cos(a * PI / 2) : -(Math.abs(v) - 0.1), Math.abs(v) < 0.1 ? 0.075 * Math.sin(a * PI / 2) : 0.075 * Math.sign(v)); } g.computeVertexNormals(); return mesh(g, M.lienzo); }
// a wiping cloth stuck in the pocket behind: gathered where it goes in, open in pleats below, one corner longer than the other, a blue stripe along the edge and grease where the hands go
const trapo = () => {
  const nu = 22, nv = 16, g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, C = new Float32Array(P.count * 3), blot = [[0.3, 0.7, 0.16], [0.62, 0.86, 0.2], [0.78, 0.55, 0.1], [0.15, 0.93, 0.12]];
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = 0.5 - P.getY(i), o = Math.sqrt(v), w = 0.05 + 0.085 * o, L = 0.17 + 0.075 * Math.sin(u * 2.5 + 0.4) + 0.012 * Math.sin(u * 9), f = Math.sin(u * 25.5 + 0.7) * (0.35 + 0.65 * v) + 0.5 * Math.sin(u * 11 + v * 2.2);
    P.setXYZ(i, (u - 0.5) * w + 0.008 * Math.sin(v * 5 + u * 3) * v, 0.055 - v * L, -0.010 - 0.0085 * f - 0.006 * v); let k = 1; for (const [a, b, r] of blot) k *= 1 - 0.55 * Math.max(0, 1 - Math.hypot((u - a) * 0.8, v - b) / r) ** 0.7; const raya = Math.abs(v - 0.88) < 0.032 || Math.abs(v - 0.77) < 0.012, d = k * (0.93 + 0.07 * Math.sin(i * 7.3)); C.set(raya ? [0.12 * d, 0.2 * d, 0.42 * d] : [0.5 * d, 0.46 * d, 0.37 * d], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return mesh(g, mats().trapo);
};
/** The notebook of somebody who came for a story: cloth boards, and the pages between. */
const cuaderno = () => { const M = mats(); return group(mesh(new THREE.BoxGeometry(0.018, 0.17, 0.115), M.vino), mesh(new THREE.BoxGeometry(0.013, 0.162, 0.112), M.papel, 0, 0, 0.004)); };
export const hoja = () => mesh(new THREE.PlaneGeometry(0.1, 0.15), mats().papel);

// ---------- dressing ----------
const bone = (a, n) => a?.char?.root?.getObjectByName('Bip01_' + n);
/** A thing along the forearm: its Y runs from the wrist to the elbow. */
function antebrazo(a, thing, s) { const f = bone(a, s + '_Forearm'), h = bone(a, s + '_Hand'); if (!f || !h) return; thing.position.copy(h.position).multiplyScalar(0.97); thing.quaternion.setFromUnitVectors(V(0, 1, 0), h.position.clone().normalize().negate()); f.add(thing); a.puesto.push(thing); }
/** A thing in the left hand, as inHand does for the right. */
function izquierda(a, thing, at = 0.085) { const h = bone(a, 'L_Hand'), f = bone(a, 'L_Finger2'); if (!h || !f) return; const d = f.position.clone().normalize(); thing.position.copy(d).multiplyScalar(at); thing.quaternion.setFromUnitVectors(V(0, -1, 0), d); h.add(thing); }
/** What they carry in the bag hand or before them goes out of sight (or comes back): it hangs from a bone of its own. */
export function lleva(a, on) { a?.char?.root?.traverse(o => { if (o.name === 'props' && o.skeleton) for (const b of o.skeleton.bones) if (b.isBone && !b.name && b.parent) b.scale.setScalar(on ? 1 : 1e-4); }); }
/** Other colours for what the crowd wears: fn(color) changes it. Once for each set of clothes, which are shared. */
function tinte(a, fn) { const c = new THREE.Color(); a.char.root.traverse(o => { const C = o.name === 'props' && o.geometry.attributes.color; if (!C || o.geometry.userData.tinte) return; o.geometry.userData.tinte = true; for (let i = 0; i < C.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); fn(c); C.setXYZ(i, c.r, c.g, c.b); } C.needsUpdate = true; }); }
/** Gloves: the hands (js/manos.js) are painted in the body's own mesh, with a tone that is only theirs. */
function guantes(a, hex) { const c = new THREE.Color(hex); a.char.root.traverse(o => { if (o.name !== 'body' || !o.isSkinnedMesh || o.material.userData.guante) return; const m0 = o.material, m = m0.clone(); m.userData = { ...m0.userData, guante: true }; m.defines = { ...m0.defines }; m.customProgramCacheKey = m0.customProgramCacheKey; m.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); if (s.uniforms.uTono) { s.uniforms.uTono = { value: new THREE.Vector3(c.r, c.g, c.b) }; const k = s.uniforms.uManK.value.clone(); k.x = 1; s.uniforms.uManK = { value: k }; } }; o.material = m; }); }

/** Hang a thing on a bone, [x, y, z] metres from it with the body standing straight: the same place whatever the body is doing at this moment. */
function en(a, thing, [x, y, z] = [0, 0, 0], b = 'Head') { let o = null; a.char.root.traverse(q => { if (!o && q.isSkinnedMesh && q.skeleton.bones.some(k => k.name === 'Bip01_' + b)) o = q; }); if (!o) return thing; const i = o.skeleton.bones.findIndex(k => k.name === 'Bip01_' + b), I = o.skeleton.boneInverses[i], h = V().setFromMatrixPosition(_a.copy(I).invert()); _a.compose(V(h.x + x, h.y + y, h.z + z), thing.quaternion, thing.scale).premultiply(I).decompose(thing.position, thing.quaternion, thing.scale); o.skeleton.bones[i].add(thing); a.puesto.push(thing); return thing; }
/** A thing in the right hand that hangs or stands by itself, whatever the hand does: in metres from the hand, turned with the body. */
export function porta(g, a, thing, [x, y, z] = [0, 0, 0], giro = [0, 0, 0], mano = 'R') {
  const h = bone(a, mano + '_Hand'), k = bone(a, mano + '_Finger2') ?? h, R = g.world.root, p = V(), q = V(), e = new THREE.Euler(), t = thing.userData.giro = V(...giro), now = t.clone(); if (!h) return thing; thing.rotation.order = 'YXZ'; R.add(thing); a.puesto.push(thing); let last = g.time;
  g.until(() => { if (g.actor(a.id) !== a || !thing.parent) { thing.removeFromParent(); return true; } thing.visible = !a.hidden; now.lerp(t, 1 - Math.exp(-(g.time - last) * 7)); last = g.time; h.getWorldPosition(p); k.getWorldPosition(q); p.lerp(q, 0.8); e.set(0, a.char.root.rotation.y || a.yaw, 0); thing.position.copy(p).add(q.set(x, y, z).applyEuler(e)); thing.rotation.set(now.x, now.y + e.y, now.z); return g.time > 1e8; }, { timeout: 1e9, label: 'porta_' + a.id }).catch(() => {}); return thing;
}
export const GENTE = {
  taquillero: { kind: 'folk', o: { seed: 133, sex: 'm', name: 'Taquillero', char: { above: true } }, viste(g, a) { a.visera = en(a, visera(cabeza(a))); a.sellos = [sello(), sello()]; inHand(g, a.id, a.sellos[0], 0.03); izquierda(a, a.sellos[1]); a.puesto.push(...a.sellos); } },
  larra: { kind: 'folk', o: { seed: 39570, sex: 'm', name: 'Larra' }, viste(g, a) { guantes(a, mats().amarillo); } },
  becquer: { kind: 'folk', o: { seed: 332038, sex: 'm', name: 'Bécquer' }, viste(g, a) { en(a, capa(), [0, 0.2, -0.01], 'Spine2'); } },
  viajante: { kind: 'folk', o: { seed: 49270, sex: 'm', name: 'Viajante' }, viste(g, a) { porta(g, a, copa(), [0, 0.0, 0.015]); lleva(a, false); } },
  figaro: { kind: 'folk', o: { seed: 153730, sex: 'm', name: 'Fígaro' }, viste(g, a) { tinte(a, c => { if (c.r > c.b * 1.3) c.multiplyScalar(1.7); }); const n = navaja(); inHand(g, a.id, n, 0.02); a.puesto.push(n); en(a, toalla(), [0.175, 0.19, 0.0], 'Spine2'); lleva(a, false); } },
  borrow: { kind: 'folk', o: { seed: 72350, sex: 'm', name: 'Borrow' }, viste(g, a) { if (!a.grande) { a.grande = true; a.char.root.children[0].scale.setScalar(1.1); a.height *= 1.1; } lleva(a, false); porta(g, a, maletin(), [0, 0, 0], [0, PI / 2, 0]); } },
  carmen: { kind: 'folk', o: { seed: 4282, sex: 'f', name: 'Carmen' }, viste(g, a) { tinte(a, c => { if (c.r > c.g * 1.5 && c.b > c.g * 1.2) { const k = (c.r + c.g + c.b) / 3 * 0.42; c.setRGB(k * 1.15, k * 0.9, k); } }); lleva(a, false); } },
  merimee: { kind: 'folk', o: { seed: 172274, sex: 'm', name: 'Mérimée' }, viste(g, a) { tinte(a, c => { const l = (c.r + c.g + c.b) / 3; if (l < 0.09 && l > 0.004) { const k = l * 3.4; c.setRGB(k * 0.96, k, k * 1.08); } }); lleva(a, false); const q = cuaderno(); inHand(g, a.id, q, 0.05); a.puesto.push(q); } },
  jefe: { kind: 'folk', o: { seed: 109, sex: 'm', name: 'Jefe', char: { above: true } }, viste(g, a) { a.gorra = en(a, gorra(cabeza(a))); en(a, trapo(), [-0.1, 0.0, -0.186], 'Pelvis'); } },
};
/** Puts one of them there, dressed. A new body each time: whoever sat fixed on a chair walks in the next scene. */
export function pon(g, id, at, o = {}) {
  const K = GENTE[id]; if (g.actor(id)) g.despawn(id); const a = g.spawn(id, K.kind, at, { ...K.o, ...o, char: { ...K.o.char, ...o.char } }); a.puesto = [];
  // clothes that are sewn, faces and hands may arrive a moment after their wearer: then it is all put on again, to their measure
  let n = -1, t = 0; const viste = () => { let k = 0; a.char.root.traverse(q => { if (q.isSkinnedMesh && q.name !== 'pestana') k += q.geometry.id; }); if (k === n) return; n = k; const was = a.visera?.visible; for (const q of a.puesto.splice(0)) q.removeFromParent(); K.viste?.(g, a); if (was === false) a.visera.visible = false; }; viste();
  let last = g.time; g.until(() => { if (g.actor(id) !== a) return true; if ((t += g.time - last) > 0.5) { t = 0; viste(); } last = g.time; return g.time > 1e8; }, { timeout: 1e9, label: 'viste_' + id }).catch(() => {}); return a;
}
export { RAD };
