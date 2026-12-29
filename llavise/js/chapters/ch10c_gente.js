// The people of the station: who they are among the common bodies of the game, and the few things that make each of them who they are (a visor, two stamps, a pair of
// yellow gloves, a red cap). Whoever gets a body of their own (js/people.js, by the id) wears it here without a change.
import * as THREE from 'three';
import { inHand, onBody } from './encuentro.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = PI / 180;
const mat = (c, r = 0.8, m = 0, o = {}) => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }); q.userData.own = true; return q; };
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }, group = (...L) => { const g = new THREE.Group(); if (L.length) g.add(...L); return g; };
const lathe = (pts, n = 18, a = 0, b = PI * 2) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n, a, b);
let MAT = null; const mats = () => MAT ??= {
  celuloide: mat(0x1f7a4a, 0.25, 0, { transparent: true, opacity: 0.82, side: THREE.DoubleSide }), negro: mat(0x17151a, 0.75), sarga: mat(0x1b1a22, 0.95), rojo: mat(0xa81c22, 0.7), charol: mat(0x0e0d10, 0.22), oro: mat(0xc89b3c, 0.35, 0.8), madera: mat(0x6b4326, 0.6), goma: mat(0x3a1412, 0.9), acero: mat(0xb9bec4, 0.25, 0.9), hueso: mat(0xe8dcc0, 0.5),
  lienzo: mat(0xe9e4d6, 0.95, 0, { side: THREE.DoubleSide }), verde: mat(0x1d7a3e, 0.85, 0, { side: THREE.DoubleSide }), pelo: mat(0x1d1410, 0.85), cano: mat(0x8d877e, 0.9), capa: mat(0x1f2230, 0.95, 0, { side: THREE.DoubleSide }), vidrio: mat(0xe8f0f0, 0.05, 0, { transparent: true, opacity: 0.35 }), vino: mat(0x6e1420, 0.2), papel: mat(0xe8dfc6, 0.9, 0, { side: THREE.DoubleSide }), cuero: mat(0x5a3620, 0.6), amarillo: 0xe0b83a };

// ---------- the things they cannot do without ----------
/** The visor of a clerk: a band and a green peak. */
function visera() { const M = mats(), o = group(), b = mesh(lathe([[0.1, -0.012], [0.103, 0], [0.1, 0.012]], 26), M.negro); b.scale.set(0.93, 1, 1.12); const s = new THREE.Shape(); s.absarc(0, 0, 0.17, PI * 0.16, PI * 0.84, false); s.absarc(0, 0, 0.1, PI * 0.84, PI * 0.16, true); const p = mesh(new THREE.ShapeGeometry(s, 16).rotateX(PI / 2), M.celuloide); p.scale.set(0.95, 1, 1.12); p.rotation.x = 0.3; p.position.set(0, 0.018, -0.006); o.add(b, p); return o; }
/** A rubber stamp: the wood to hold and the rubber under it. */
function sello() { const M = mats(); return group(mesh(lathe([[0, 0.1], [0.014, 0.098], [0.017, 0.08], [0.009, 0.05], [0.012, 0.026], [0.026, 0.018], [0.027, 0.006], [0, 0.006]], 12), M.madera), mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 14), M.goma, 0, 0.002)); }
/** A sleeve guard: black sateen from the wrist to the elbow, gathered at both ends. Its own Y runs along the arm. */
const manguito = () => mesh(lathe([[0.041, 0], [0.047, 0.012], [0.052, 0.05], [0.057, 0.15], [0.055, 0.2], [0.049, 0.212]], 14), mats().sarga);
function gorra() { const M = mats(), o = group(), c = mesh(lathe([[0, 0.092], [0.09, 0.09], [0.128, 0.07], [0.13, 0.058], [0.106, 0.03], [0.104, 0]], 28), M.rojo), b = mesh(lathe([[0.107, 0.002], [0.108, 0.026]], 28), M.oro), s = new THREE.Shape(); c.scale.z = b.scale.z = 1.12; c.scale.x = b.scale.x = 0.94; s.absarc(0, 0, 0.165, PI * 0.2, PI * 0.8, false); s.absarc(0, 0, 0.1, PI * 0.8, PI * 0.2, true); const p = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 14 }).rotateX(PI / 2), M.charol); p.scale.set(0.94, 1, 1.12); p.rotation.x = 0.42; p.position.set(0, 0.012, -0.006); const e = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.006, 16).rotateX(PI / 2), M.oro, 0, 0.05, 0.128); o.add(c, b, p, e); return o; }
/** The flag of Sundays: green, with a gold fringe. */
export function bandera() { const M = mats(), o = group(mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.74, 8), M.madera, 0, 0.24), mesh(new THREE.SphereGeometry(0.016, 10, 8), M.oro, 0, 0.62)), g = new THREE.PlaneGeometry(0.46, 0.34, 14, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 0.46 + 0.5; P.setZ(i, Math.sin(u * 7) * 0.03 * u); P.setY(i, P.getY(i) - u * u * 0.05); } g.computeVertexNormals(); const f = mesh(g, M.verde, 0.24, 0.42), e = mesh(new THREE.PlaneGeometry(0.02, 0.34), M.oro, 0.475, 0.37, 0.02); o.add(f, e); return o; }
const copa = () => { const M = mats(); return group(mesh(lathe([[0, 0], [0.032, 0.002], [0.004, 0.008], [0.0035, 0.07], [0.02, 0.085], [0.036, 0.115], [0.034, 0.15]], 16), M.vidrio), mesh(lathe([[0, 0.078], [0.018, 0.087], [0.032, 0.115], [0, 0.116]], 14), M.vino)); };
const navaja = () => { const M = mats(), b = mesh(new THREE.BoxGeometry(0.004, 0.13, 0.02), M.acero, 0, 0.13); return group(b, mesh(new THREE.BoxGeometry(0.011, 0.13, 0.016), M.hueso, 0, 0.0)); };
export function maletin() { const M = mats(), o = group(), b = mesh(new THREE.BoxGeometry(0.42, 0.27, 0.13), M.cuero, 0, -0.2); o.add(b, mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 14, PI), M.cuero, 0, -0.065)); for (const x of [-0.13, 0.13]) o.add(mesh(new THREE.BoxGeometry(0.03, 0.275, 0.135), M.negro, x, -0.2)); return o; }
/** Moustache and the tuft under the lip, for a face [half width of the mouth, how far down the chin]. */
function bigote(pelo, { w = 0.03, chin = 0.034, z = 0 } = {}) { const o = group(); for (const s of [-1, 1]) { const C = new THREE.CatmullRomCurve3([V(0.001 * s, 0, 0.002), V(w * 0.55 * s, 0.001, -0.001), V(w * s, -0.007, -0.009), V(w * 1.22 * s, -0.004, -0.016)]), g = new THREE.TubeGeometry(C, 8, 0.0052, 6), P = g.attributes.position, n = 7; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / n) / 8, c = C.getPoint(u), k = 1.05 - u * 0.8; P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, c.y + (P.getY(i) - c.y) * k, c.z + (P.getZ(i) - c.z) * k * 0.8); } g.computeVertexNormals(); o.add(mesh(g, pelo)); } if (chin) { const t = mesh(new THREE.ConeGeometry(0.0135, 0.04, 8).rotateX(PI), pelo, 0, -chin - 0.012, -0.004 + z); t.scale.z = 0.6; o.add(t); } return o; }
/** The short cape of a poet, over the shoulders and open in front. */
function capa() { const M = mats(), g = lathe([[0.31, -0.44], [0.3, -0.3], [0.285, -0.16], [0.262, -0.07], [0.205, -0.012], [0.12, 0.03], [0.095, 0.06]], 40, -PI * 0.86 + PI, PI * 1.72), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), k = Math.min(1, Math.max(0, -y / 0.4)), r = 1 + 0.045 * k * Math.sin(a * 9); P.setXYZ(i, x * r * 0.98, y, z * r * (0.7 + 0.12 * k)); } g.rotateY(PI); g.computeVertexNormals(); return group(mesh(g, M.capa), mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24).rotateX(PI / 2), M.capa, 0, 0.055)); }
function toalla() { const M = mats(), g = new THREE.PlaneGeometry(0.17, 0.62, 5, 16), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i), a = v / 0.1; P.setXYZ(i, P.getX(i) + 0.006 * Math.sin(v * 30), Math.abs(v) < 0.1 ? 0.052 * Math.cos(a * PI / 2) : -(Math.abs(v) - 0.1), Math.abs(v) < 0.1 ? 0.075 * Math.sin(a * PI / 2) : 0.075 * Math.sign(v)); } g.computeVertexNormals(); return mesh(g, M.lienzo); }
const trapo = () => { const g = new THREE.PlaneGeometry(0.14, 0.24, 6, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.012 * Math.sin(P.getX(i) * 60 + P.getY(i) * 12)); g.computeVertexNormals(); return mesh(g, mats().lienzo); };
export const hoja = () => mesh(new THREE.PlaneGeometry(0.1, 0.15), mats().papel);

// ---------- dressing ----------
const bone = (a, n) => a?.char?.root?.getObjectByName('Bip01_' + n);
/** A thing along the forearm: its Y runs from the wrist to the elbow. */
function antebrazo(a, thing, s) { const f = bone(a, s + '_Forearm'), h = bone(a, s + '_Hand'); if (!f || !h) return; thing.position.copy(h.position).multiplyScalar(0.97); thing.quaternion.setFromUnitVectors(V(0, 1, 0), h.position.clone().normalize().negate()); f.add(thing); }
/** A thing in the left hand, as inHand does for the right. */
function izquierda(a, thing, at = 0.085) { const h = bone(a, 'L_Hand'), f = bone(a, 'L_Finger2'); if (!h || !f) return; const d = f.position.clone().normalize(); thing.position.copy(d).multiplyScalar(at); thing.quaternion.setFromUnitVectors(V(0, -1, 0), d); h.add(thing); }
/** What they carry in the bag hand or before them goes out of sight (or comes back): it hangs from a bone of its own. */
export function lleva(a, on) { a?.char?.root?.traverse(o => { if (o.name === 'props' && o.skeleton) for (const b of o.skeleton.bones) if (b.isBone && !b.name && b.parent) b.scale.setScalar(on ? 1 : 1e-4); }); }
/** Other colours for what the crowd wears: fn(color) changes it. Once for each set of clothes, which are shared. */
function tinte(a, fn) { const c = new THREE.Color(); a.char.root.traverse(o => { const C = o.name === 'props' && o.geometry.attributes.color; if (!C || o.geometry.userData.tinte) return; o.geometry.userData.tinte = true; for (let i = 0; i < C.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); fn(c); C.setXYZ(i, c.r, c.g, c.b); } C.needsUpdate = true; }); }
/** Gloves: the hands (js/manos.js) are painted in the body's own mesh, with a tone that is only theirs. */
function guantes(a, hex) { const c = new THREE.Color(hex); a.char.root.traverse(o => { if (o.name !== 'body' || !o.isSkinnedMesh || o.material.userData.guante) return; const m0 = o.material, m = m0.clone(); m.userData = { ...m0.userData, guante: true }; m.defines = { ...m0.defines }; m.customProgramCacheKey = m0.customProgramCacheKey; m.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); if (s.uniforms.uTono) { s.uniforms.uTono = { value: new THREE.Vector3(c.r, c.g, c.b) }; const k = s.uniforms.uManK.value.clone(); k.x = 1; s.uniforms.uManK = { value: k }; } }; o.material = m; }); }

const en = (g, id, o, at, b = 'Head') => onBody(g, id, o, at, b, { own: true });
export const GENTE = {
  taquillero: { kind: 'folk', o: { seed: 133, sex: 'm', name: 'Taquillero', char: { above: true } }, viste(g, a) { a.visera = en(g, a.id, visera(), [0, 0.132, 0.012]); for (const s of ['L', 'R']) antebrazo(a, manguito(), s); a.sellos = [sello(), sello()]; inHand(g, a.id, a.sellos[0], 0.03); izquierda(a, a.sellos[1]); } },
  larra: { kind: 'folk', o: { seed: 39570, sex: 'm', name: 'Larra' }, viste(g, a) { guantes(a, mats().amarillo); en(g, a.id, bigote(mats().pelo, { w: 0.024, chin: 0.034 }), [0, 0.018, 0.118]); } },
  becquer: { kind: 'folk', o: { seed: 332038, sex: 'm', name: 'Bécquer' }, viste(g, a) { en(g, a.id, bigote(mats().pelo, { w: 0.032, chin: 0.036 }), [0, 0.018, 0.118]); en(g, a.id, capa(), [0, 0.2, -0.01], 'Spine2'); } },
  viajante: { kind: 'folk', o: { seed: 49270, sex: 'm', name: 'Viajante' }, viste(g, a) { inHand(g, a.id, copa(), 0.03); lleva(a, false); } },
  figaro: { kind: 'folk', o: { seed: 153730, sex: 'm', name: 'Fígaro' }, viste(g, a) { tinte(a, c => { if (c.r > c.b * 1.3) c.multiplyScalar(1.7); }); inHand(g, a.id, navaja(), 0.02); en(g, a.id, toalla(), [0.175, 0.19, 0.0], 'Spine2'); lleva(a, false); } },
  borrow: { kind: 'folk', o: { seed: 72350, sex: 'm', name: 'Borrow' }, viste(g, a) { a.char.root.children[0].scale.setScalar(1.1); a.height *= 1.1; } },
  carmen: { kind: 'folk', o: { seed: 4282, sex: 'f', name: 'Carmen' }, viste(g, a) { tinte(a, c => { if (c.r > c.g * 1.5 && c.b > c.g * 1.2) { const k = (c.r + c.g + c.b) / 3 * 0.42; c.setRGB(k * 1.15, k * 0.9, k); } }); lleva(a, false); } },
  merimee: { kind: 'folk', o: { seed: 172274, sex: 'm', name: 'Mérimée' }, viste(g, a) { tinte(a, c => { const l = (c.r + c.g + c.b) / 3; if (l < 0.09 && l > 0.004) { const k = l * 3.4; c.setRGB(k * 0.96, k, k * 1.08); } }); } },
  jefe: { kind: 'folk', o: { seed: 109, sex: 'm', name: 'Jefe', char: { above: true } }, viste(g, a) { a.gorra = en(g, a.id, gorra(), [0, 0.122, 0.006]); en(g, a.id, trapo(), [-0.1, 0.02, -0.15], 'Pelvis'); } },
};
/** Puts one of them there, dressed. A new body each time: whoever sat fixed on a chair walks in the next scene. */
export function pon(g, id, at, o = {}) {
  const K = GENTE[id]; if (g.actor(id)) g.despawn(id); const a = g.spawn(id, K.kind, at, { ...K.o, ...o, char: { ...K.o.char, ...o.char } });
  // clothes that are sewn, and hands, may arrive a moment after their wearer
  let n = -1, t = 0; const viste = () => { let k = 0; a.char.root.traverse(q => { k += q.isSkinnedMesh ? 1 : 0; }); if (k !== n) { if (n < 0) K.viste?.(g, a); else if (id === 'larra') guantes(a, mats().amarillo); n = k; } }; viste();
  let last = g.time; g.until(() => { if (g.actor(id) !== a) return true; if ((t += g.time - last) > 0.5) { t = 0; viste(); } last = g.time; return g.time > 1e8; }, { timeout: 1e9, label: 'viste_' + id }).catch(() => {}); return a;
}
export { RAD };
