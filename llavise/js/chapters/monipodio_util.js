// Tools and small things of chapter 10b: hands that hold what they should, the mop, the padlocks, an iron hand, a pair of shoes, a hat full of
// sunflower seeds. Everything is made here from plain shapes; what is bigger or closer to the lens is in assets/monipodio.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three-addons/utils/BufferGeometryUtils.js';
import { onBody } from './encuentro.js';

export const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = t => { t = clamp(t); return t * t * (3 - 2 * t); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** A place on the floor, with the way one looks there in degrees (0 to +z, 90 to +x). */
export const P = (x, z, yaw = null, y = 0) => Object.assign(V(x, y, z), yaw == null ? {} : { yaw: yaw * PI / 180 });
const UP = V(0, 1, 0), { sin, cos } = Math;

// ---------- time ----------
/** Something that runs at every step until it says true. */
export const tick = (g, label, fn) => { let last = g.time; g.until(() => { const dt = Math.min(0.1, g.time - last); last = g.time; return fn(dt) === true; }, { timeout: 1e9, label }).catch(() => {}); };
export const tween = (g, sec, fn) => { const t0 = g.time; return g.until(() => { const q = Math.min(1, (g.time - t0) / sec); fn(q); return q >= 1; }, { label: 'tween' }); };
export const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
/** A shot whose target may move: to is a place or a function. */
export function plano(g, from, to, { luz, ...o } = {}) { g.eng.game.inShot = true; if (luz) { g.eng.gfx.subject = luz; g.eng.gfx.pK = 1; } g.eng.cam.shot(from, to, { fov: 42, cut: true, ...o, move: o.move ? V(...o.move) : null }); }
/** A knot of the ink with a stage of its own: when a line with those words comes on screen, its function runs. The text stays as it was written; only the chapter knows. */
export async function tell(g, knot, cues = {}, o) {
  const ui = g.eng.ui, L = Object.entries(cues).map(([k, fn]) => ({ k, fn })), line = ui.line, choice = ui.choice, run = f => { try { const r = f(); r?.catch?.(() => {}); } catch (e) { console.error(e); } };
  const mine = function (who, text, ...r) { const p = line.call(ui, who, text, ...r); for (const c of L) if (!c.done && c.k !== '?' && text.includes(c.k)) { c.done = true; run(c.fn); } return p; }, ask = function (...r) { if (cues['?']) run(cues['?']); return choice.apply(ui, r); };
  ui.line = mine; ui.choice = ask; try { await g.say(knot, o); } finally { if (ui.line === mine) ui.line = line; if (ui.choice === ask) ui.choice = choice; }
}

// ---------- hands and feet ----------
const _u = V(), _f = V(), _h = V(), _t = V(), _n = V(), _e = V(), _k = V(), _pq = new THREE.Quaternion(), _dq = new THREE.Quaternion();
const gira = (b, from, to) => { _dq.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(_pq); b.quaternion.premultiply(_pq).premultiply(_dq).premultiply(_pq.invert()); };
/** A hand (or a foot) goes where it is told: [x, y, z] in metres of the figure (x to its left), with the elbow (or the knee) towards `codo`. */
function miembro(root, S, N, at, codo, puno = 0) {
  const B = root.huesos ??= {}, [U, F, H] = B[S + N[0]] ??= N.map(n => root.getObjectByName(`Bip01_${S}_${n}`)); if (!H) return; H.updateWorldMatrix(true, false);
  _u.setFromMatrixPosition(U.matrixWorld); _f.setFromMatrixPosition(F.matrixWorld); _h.setFromMatrixPosition(H.matrixWorld); root.localToWorld(_t.set(...at)); const a = _u.distanceTo(_f), b = _f.distanceTo(_h), d = clamp(_n.subVectors(_t, _u).length(), Math.abs(a - b) + 0.01, a + b - 0.005); _n.normalize(); const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  _k.set(...codo).transformDirection(root.matrixWorld); _k.addScaledVector(_n, -_k.dot(_n)).normalize(); _e.copy(_u).addScaledVector(_n, x).addScaledVector(_k, h); gira(U, _f.sub(_u), _k.subVectors(_e, _u)); H.updateWorldMatrix(true, false); _f.setFromMatrixPosition(F.matrixWorld); _h.setFromMatrixPosition(H.matrixWorld); gira(F, _h.sub(_f), _k.copy(_t).sub(_f));
  if (puno) for (const D of B[S + 'd'] ??= [1, 2, 3, 4].flatMap(f => ['', '1', '2'].map(j => root.getObjectByName(`Bip01_${S}_Finger${f}${j}`))).filter(Boolean)) D.quaternion.multiply(_dq.setFromAxisAngle(_k.set(0, 0, 1), puno));
}
export const mano = (root, S, at, codo = [S === 'L' ? 0.8 : -0.8, -0.6, -0.4], puno = 0.5) => miembro(root, S, ['UpperArm', 'Forearm', 'Hand'], at, codo, puno);
const _x = V(), _y = V(), _z = V(), _p = V(), _w = V(), _m4 = new THREE.Matrix4(), _hq = new THREE.Quaternion();
/** A fist closed round a stick that goes through `at` in the direction `eje` (both of the figure): the wrist stays beside the stick, the stick passes along the palm under the fingers, thumb upwards. */
export function empuna(root, S, at, eje, codo, puno = 0.95) {
  const B = root.huesos ??= {}, [H, A, D] = B[S + 'e'] ??= ['Hand', 'Finger1', 'Finger4'].map(n => root.getObjectByName(`Bip01_${S}_${n}`)); if (!H) return; mano(root, S, at, codo, 0);
  _z.set(...eje).transformDirection(root.matrixWorld).multiplyScalar(Math.sign(A.position.z - D.position.z) || 1); root.localToWorld(_p.set(...at));
  for (let i = 0; i < 3; i++) {      // where the wrist goes depends on how the forearm comes, and the other way round
    H.updateWorldMatrix(true, false); _x.setFromMatrixPosition(H.matrixWorld).sub(_w.setFromMatrixPosition(H.parent.matrixWorld)); _x.addScaledVector(_z, -_x.dot(_z)).normalize(); _y.crossVectors(_z, _x);
    const k = H.matrixWorld.getMaxScaleOnAxis(); _w.copy(_p).addScaledVector(_x, -0.088 * k).addScaledVector(_y, -0.027 * k); root.worldToLocal(_w); mano(root, S, [_w.x, _w.y, _w.z], codo, 0);
  }
  H.parent.getWorldQuaternion(_pq); H.quaternion.copy(_pq.invert()).multiply(_hq.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z))); mano(root, S, [_w.x, _w.y, _w.z], codo, puno);
}
export const pie = (root, S, at, rodilla = [0, 0.2, 1]) => miembro(root, S, ['Thigh', 'Calf', 'Foot'], at, rodilla);
/** From now on, after every step of the figure: fn(root, dt). null: its own ways again. Works for her too. */
export const manos = (a, fn) => { if (!a) return; const C = a.char; if (!C.manos) { const own = C.update; C.update = (dt, s) => { own.call(C, dt, s); C.manos.fn?.(C.root, dt); }; C.manos = {}; } C.manos.fn = fn; };

/** Puts somebody on rails: they go where they are told, over places where nobody can walk. */
export function carril(g, a) {
  if (a.riel) return a.riel; for (const q of [a.agent, a.block]) if (q) g.eng.nav.removeAgent(q); a.block = null; a.stop(); const p = a.pos.clone(), v = V(), end = a.dispose;
  a.agent = a.riel = { position: () => p, velocity: () => v, teleport(q) { p.set(q.x, q.y ?? 0, q.z); }, requestMoveTarget() {}, resetMoveTarget() {}, updateParameters() {}, maxSpeed: 1, go(x, z, yaw, dt, y = p.y) { if (dt > 0) v.set((x - p.x) / dt, 0, (z - p.z) / dt); if (v.lengthSq() > 30) v.set(0, 0, 0); p.set(x, y, z); if (yaw != null) a.faceTo = yaw; }, stop() { v.set(0, 0, 0); } };
  a.dispose = function () { this.agent = null; end.call(this); }; return a.riel;
}
/** Somebody on a seat: nothing pushes them off it. For her it returns what lets go. */
export function sienta(g, id, p) {
  const pl = g.player; if (id !== 'espe') { const a = g.actor(id); carril(g, a).teleport(p); a.teleport(p, p.yaw); a.faceTo = p.yaw; a.riel.stop(); a.setPose('sit'); return () => {}; }
  let on = true; pl.faceTo = null; pl.frozen = true; g.place(p); pl.setPose('sit'); tick(g, 'seat', () => { if (!on) return true; pl.teleport(p, p.yaw); pl.frozen = true; if (pl.pose !== 'sit') pl.setPose('sit'); }); return () => { if (!on) return; on = false; pl.frozen = false; pl.setPose(null); };
}

// ---------- plain shapes ----------
const mat = (c, r = 0.8, m = 0, o = {}) => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }); q.userData.own = true; return q; };
let MAT = null; export const mats = () => MAT ??= {
  hierro: mat(0x6a6c72, 0.42, 0.85), oxido: mat(0x54463c, 0.7, 0.6), laton: mat(0xb48c40, 0.32, 0.9), acero: mat(0xa4a8ae, 0.3, 0.9), hueco: mat(0x050404, 1), cuero: mat(0x1c1512, 0.42), suela: mat(0x4a3322, 0.7), forro: mat(0x8a6a48, 0.8), fieltro: mat(0x14121a, 0.85, 0, { side: THREE.DoubleSide }), cera: mat(0xe9dfc2, 0.6), amarillo: mat(0xe0b020, 0.4), rojo: mat(0xb3202c, 0.35), papel: mat(0xe9e0c8, 0.85, 0, { side: THREE.DoubleSide }), haba: mat(0xe8dcb8, 0.5), negra: mat(0x1b1512, 0.45),
  llama: Object.assign(new THREE.MeshBasicMaterial({ color: 0xffd890 }), { userData: { own: true } }) };
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }, lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
/** A box with round edges. */
export const caja = (w, h, d, r = 0.006) => { const n = 4, g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, S = [w, h, d], v = V(), i = V(), at = (x, s) => { const k = Math.round((x / s + 0.5) * n), a = s / 2 - r; return [-s / 2, -a, 0, a, s / 2][k]; }; for (let k = 0; k < p.count; k++) { v.set(at(p.getX(k), S[0]), at(p.getY(k), S[1]), at(p.getZ(k), S[2])); i.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r)); v.sub(i); if (v.lengthSq() < 1e-12) continue; v.normalize(); q.setXYZ(k, v.x, v.y, v.z); i.addScaledVector(v, r); p.setXYZ(k, i.x, i.y, i.z); } return g; };
const tubo = (pts, r, n = 24, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, m);

// ---------- the padlocks ----------
/** An old padlock, 13 cm tall, lying on its back (front to +y, shackle to -z). k: 0 iron shield, 1 bronze disc, 2 iron barrel. abre(0..1) lifts and turns the shackle. */
export function candado(k = 0) {
  const M = mats(), o = new THREE.Group(), in1 = new THREE.Group(); in1.rotation.x = -PI / 2; o.add(in1); let top = 0.052, R = 0.036;
  if (k === 0) { const s = new THREE.Shape(); s.moveTo(-0.056, 0.05); s.lineTo(0.056, 0.05); s.bezierCurveTo(0.064, 0, 0.05, -0.05, 0, -0.072); s.bezierCurveTo(-0.05, -0.05, -0.064, 0, -0.056, 0.05); const g = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 14 }); in1.add(mesh(g, M.oxido, 0, 0, -0.012)); for (const [x, y] of [[-0.042, 0.038], [0.042, 0.038], [0, -0.056], [-0.043, -0.012], [0.043, -0.012]]) in1.add(mesh(new THREE.SphereGeometry(0.0052, 10, 6), M.laton, x, y, 0.0175)); }
  else if (k === 1) { const g = lathe([[0, -0.02], [0.05, -0.02], [0.058, -0.016], [0.061, -0.006], [0.061, 0.006], [0.058, 0.016], [0.05, 0.02], [0.046, 0.0185], [0.043, 0.0205], [0.036, 0.0205], [0.033, 0.0185], [0, 0.0185]], 40).rotateX(PI / 2); in1.add(mesh(g, M.laton)); top = 0.05; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + 0.3; in1.add(mesh(new THREE.SphereGeometry(0.0034, 8, 6), M.laton, sin(a) * 0.0395, cos(a) * 0.0395, 0.0205)); } }
  else { const g = lathe([[0, -0.07], [0.026, -0.07], [0.031, -0.066], [0.034, -0.06], [0.034, -0.05], [0.0315, -0.047], [0.0315, 0.047], [0.034, 0.05], [0.034, 0.06], [0.031, 0.066], [0.026, 0.07], [0, 0.07]], 28).rotateZ(PI / 2); in1.add(mesh(g, M.hierro)); for (const x of [-0.02, 0.02]) in1.add(mesh(new THREE.TorusGeometry(0.032, 0.0028, 6, 28).rotateY(PI / 2), M.laton, x)); top = 0.028; R = 0.046; }
  { const z = [0.019, 0.022, 0.035][k], y = k === 0 ? -0.008 : k === 1 ? -0.004 : -0.002, e = lathe([[0, 0.003], [0.013, 0.003], [0.0155, 0], [0.0155, -0.002]], 20).rotateX(PI / 2); if (k !== 1) in1.add(mesh(e, M.laton, 0, y, z)); in1.add(mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0062, 12).rotateX(PI / 2), M.hueco, 0, y + 0.002, z + 0.001), mesh(new THREE.BoxGeometry(0.0046, 0.011, 0.0062), M.hueco, 0, y - 0.005, z + 0.001)); }
  const asa = new THREE.Group(); asa.position.set(-R, top, 0); const arc = Array.from({ length: 9 }, (_, i) => { const a = PI - i / 8 * PI; return [R + cos(a) * R, 0.036 + sin(a) * R, 0]; }); asa.add(mesh(tubo([[0, -0.02, 0], [0, 0.018, 0], ...arc, [2 * R, 0.018, 0], [2 * R, -0.004, 0]], 0.0074, 36, 10), k === 1 ? M.acero : M.hierro)); in1.add(asa);
  o.abre = t => { asa.position.y = top + 0.024 * sst(t * 2); asa.rotation.y = -2.0 * sst(t * 2 - 0.8); }; o.t = 0; return o;
}
/** What the iron hand leaves of one. */
export function aplastado() { const o = candado(0), M = V(); o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const g = m.geometry = m.geometry.clone().applyMatrix4(m.matrixWorld); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { M.fromBufferAttribute(p, i); const k = Math.exp(-M.z * M.z * 520); M.x *= 1 - 0.62 * k; M.y = M.y * (1 + 0.9 * k) + sin(M.z * 60 + M.x * 90) * 0.006 * k + Math.max(0, -M.z - 0.02) * 0.42; M.x += Math.max(0, -M.z - 0.03) * 0.35; p.setXYZ(i, M.x, M.y, M.z); } g.computeVertexNormals(); }); const q = new THREE.Group(), L = []; o.traverse(m => m.isMesh && L.push(m)); q.add(...L); return q; }

// ---------- what they carry ----------
/** The right hand of Maniferro: plates of iron over it, wrist to finger tips. Hang it on the hand bone's own point. */
export function guantelete() {
  const M = mats(), o = new THREE.Group(), H = [], B = [], a = (L, g, x = 0, y = 0, z = 0, rx = 0, rz = 0) => L.push((g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1))));
  a(H, lathe([[0.041, 0], [0.043, -0.03], [0.05, -0.075], [0.06, -0.125], [0.064, -0.15], [0.061, -0.15], [0.05, -0.1], [0.039, -0.02]], 26), 0, -0.075, 0); a(B, new THREE.TorusGeometry(0.0625, 0.0034, 6, 30).rotateX(PI / 2), 0, -0.225, 0); a(B, new THREE.TorusGeometry(0.043, 0.0036, 6, 26).rotateX(PI / 2), 0, -0.082, 0);
  for (let i = 0; i < 3; i++) a(H, caja(0.05 - i * 0.002, 0.034, 0.098 - i * 0.003, 0.012), 0.002, -0.058 + i * 0.027, 0, 0, 0.05); for (let i = 0; i < 4; i++) { const z = -0.036 + i * 0.024, l = [0.86, 1, 0.97, 0.78][i]; let y = 0.012; for (let j = 0; j < 3; j++) { const h = [0.036, 0.029, 0.026][j] * l; a(H, caja(0.024 - j * 0.0015, h + 0.004, 0.0225, 0.009, 3), -0.004 - j * j * 0.004, y + h / 2, z, 0, 0.12 * j); y += h; } a(B, new THREE.SphereGeometry(0.0042, 8, 6), 0.0135, 0.008, z); }
  a(H, caja(0.026, 0.048, 0.026, 0.01, 3), -0.012, -0.022, 0.056, -0.5); a(H, caja(0.024, 0.036, 0.024, 0.01, 3), -0.014, 0.012, 0.074, -0.42);
  o.add(mesh(mergeGeometries(H), M.hierro), mesh(mergeGeometries(B), M.laton)); return o;
}
/** What Cortadillo gives back, on the palm: the ring of picks, a tape measure and a sweet. */
export function hurto() {
  const M = mats(), o = new THREE.Group(), r = new THREE.Group(); r.add(mesh(new THREE.TorusGeometry(0.021, 0.0021, 7, 26).rotateX(PI / 2), M.acero)); for (let i = 0; i < 6; i++) { const q = new THREE.Group(); q.rotation.y = -0.95 + i * 0.36; q.add(mesh(caja(0.0052, 0.0016, 0.098, 0.0007, 2), i % 2 ? M.acero : M.hierro, 0, i * 0.0009, 0.066), mesh(new THREE.TorusGeometry(0.0062, 0.0014, 5, 14).rotateX(PI / 2), M.acero, 0, i * 0.0009, 0.018), mesh(caja(0.0052, 0.0016, 0.013, 0.0007, 2), M.acero, 0.004, i * 0.0009, 0.113)); r.add(q); } o.add(r);
  const t = new THREE.Group(); t.add(mesh(caja(0.054, 0.026, 0.056, 0.007), M.amarillo), mesh(caja(0.018, 0.0012, 0.05, 0.0005, 2), M.papel, 0.012, -0.01, 0.045), mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.0275, 22), M.negra)); t.position.set(-0.036, 0.02, -0.018); t.rotation.y = 0.5; o.metro = t; o.add(t);
  const c = new THREE.Group(); c.add(mesh(new THREE.SphereGeometry(0.0105, 14, 10), M.rojo)); for (const s of [-1, 1]) c.add(mesh(new THREE.ConeGeometry(0.0085, 0.015, 9, 1, true).rotateZ(s * PI / 2), M.rojo, s * 0.0155)); c.children[0].scale.x = 1.25; c.position.set(0.034, 0.012, -0.022); c.rotation.y = 0.8; o.caramelo = c; o.add(c); return o;
}
/** A pair of shoes with a buckle, left by the door. */
export function zapatos() {
  const M = mats(), o = new THREE.Group(), n = 22, m = 16, w = u => 0.032 + 0.017 * sin(clamp((u - 0.25) / 0.75) * PI * 0.86) + 0.004 * sin(u * PI) - 0.03 * sst((u - 0.9) / 0.1), h = u => u < 0.42 ? 0.082 - 0.012 * sin(u / 0.42 * PI) : 0.078 - 0.042 * sst((u - 0.42) / 0.3) - 0.022 * sst((u - 0.86) / 0.14);
  const uno = s => { const g = new THREE.Group(), Q = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, a = j / m * PI, open = u > 0.06 && u < 0.46, k = open ? 1 : 0, A = open ? (a < PI / 2 ? Math.min(a, PI / 2 - 0.5) : Math.max(a, PI / 2 + 0.5)) : a; Q.push(-cos(A) * (w(u) + 0.004 * k) + s * 0.012 * sst((u - 0.3) / 0.7), 0.016 + Math.pow(sin(A), 0.72) * h(u), -0.125 + u * 0.262); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, u = (i + 0.5) / n; if (u > 0.08 && u < 0.45 && Math.abs(j - m / 2 + 0.5) < m * 0.17) continue; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(Q.length / 3 * 2), 2)); G.setIndex(I); G.computeVertexNormals(); const cu = M.cueroD ??= mat(0x1c1512, 0.38, 0, { side: THREE.DoubleSide }); g.add(mesh(G, cu));
    const S = new THREE.Shape(); for (let i = 0; i <= 26; i++) { const u = i / 26; S[i ? 'lineTo' : 'moveTo'](w(u) + 0.004 + s * 0.012 * sst((u - 0.3) / 0.7), -0.127 + u * 0.268); } for (let i = 26; i >= 0; i--) { const u = i / 26; S.lineTo(-w(u) - 0.004 + s * 0.012 * sst((u - 0.3) / 0.7), -0.127 + u * 0.268); } const so = new THREE.ExtrudeGeometry(S, { depth: 0.011, bevelEnabled: false }).rotateX(PI / 2); so.scale(1, 1, 1); g.add(mesh(so, M.suela, 0, 0.018, 0), mesh(caja(0.066, 0.022, 0.06, 0.004), M.cuero, 0, 0.006, -0.094)); g.position.y = 0.012;
    g.add(mesh(caja(0.082, 0.008, 0.03, 0.003), M.cuero, 0, 0.083, 0.006)); const b = mesh(new THREE.TorusGeometry(0.015, 0.0032, 4, 4), M.laton, 0, 0.089, 0.008); b.rotation.set(-PI / 2 + 0.2, 0, PI / 4); b.scale.set(1.2, 0.9, 1); g.add(b); return g; };
  const a = uno(1), b = uno(-1); a.position.x = 0.062; b.position.set(-0.066, 0.012, 0.018); b.rotation.y = -0.16; a.rotation.y = 0.1; o.add(a, b); return o;
}
/** The hat of a constable, upside down and full of sunflower seeds. */
export function teja() {
  const M = mats(), o = new THREE.Group(), g = lathe([[0, -0.1], [0.05, -0.098], [0.078, -0.082], [0.088, -0.05], [0.09, -0.006], [0.1, 0], [0.15, 0.004], [0.19, 0.012], [0.192, 0.017], [0.15, 0.009], [0.1, 0.006], [0.086, 0.002]], 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = Math.max(0, Math.abs(x) - 0.085); p.setY(i, p.getY(i) + k * k * 7); } g.computeVertexNormals(); o.add(mesh(g, M.fieltro));
  const s = new THREE.SphereGeometry(0.0062, 7, 5); s.scale(0.62, 0.42, 1.25); const c = new Float32Array(s.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const k = Math.abs(Math.sin(s.attributes.position.getX(i) * 900)) > 0.55 ? 0.62 : 0.07; c.set([k, k * 0.95, k * 0.86], i * 3); } s.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const n = 190, I = new THREE.InstancedMesh(s, M.pipa ??= mat(0xffffff, 0.55, 0, { vertexColors: true }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let r = 7; const rn = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const R = Math.sqrt(rn()) * 0.083, a = rn() * 6.283; I.setMatrixAt(i, m4.compose(V(cos(a) * R, 0.012 - R * R * 4.2 + rn() * 0.006, sin(a) * R), q.setFromEuler(e.set(rn() * 1.2 - 0.6, rn() * 6.28, rn() * 1.2 - 0.6)), V(1, 1, 1))); } I.castShadow = false; I.frustumCulled = false; const bed = mesh(lathe([[0, 0.004], [0.05, -0.006], [0.084, -0.026]], 24), M.negra); o.pipas = new THREE.Group(); o.pipas.add(I, bed); o.add(o.pipas); return o;
}
/** Pipota's taper on its little dish. */
export function velita() { const M = mats(), o = new THREE.Group(); o.add(mesh(lathe([[0, 0], [0.034, 0], [0.046, 0.012], [0.044, 0.014], [0.03, 0.004], [0, 0.004]]), M.laton), mesh(new THREE.CylinderGeometry(0.0088, 0.0098, 0.11, 12), M.cera, 0, 0.058, 0), mesh(lathe([[0, 0], [0.0052, 0.007], [0.0046, 0.016], [0, 0.036]], 8), M.llama, 0, 0.114, 0)); for (const [a, l] of [[0.6, 0.03], [2.8, 0.05], [4.4, 0.022]]) o.add(mesh(new THREE.CapsuleGeometry(0.0026, l, 3, 6), M.cera, cos(a) * 0.0092, 0.11 - l / 2, sin(a) * 0.0092)); o.children[2].castShadow = false; return o; }
/** A drop from the washing, and the ring it leaves on the wet floor. */
export function gotas(g) {
  const w = g.world, m = new THREE.MeshBasicMaterial({ color: 0xffe3b4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-PI / 2), m), d = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8f0ff })); m.userData.own = d.material.userData.own = true; d.scale.y = 2.2; r.visible = d.visible = false; r.renderOrder = 3; w.root.add(r, d); const S = { t: 9, x: 0, z: 0, each: 2.6, wait: 1.4 };
  S.cae = (x, z) => { S.x = x; S.z = z; S.t = 0; }; const L = [[16.4, 22.4], [20.2, 26.2], [16.2, 26.6], [20.4, 22.0], [17.9, 23.4]]; let i = 0;
  S.tick = dt => { S.t += dt; if (S.t > S.each) S.cae(...L[i++ % L.length]); const f = S.t / 0.62; d.visible = f < 1; d.position.set(S.x, 4.2 * (1 - f * f) + 0.02, S.z); const q = (S.t - 0.62) / 0.9; r.visible = q > 0 && q < 1; if (r.visible) { r.position.set(S.x, 0.02, S.z); r.scale.setScalar(0.02 + 0.26 * Math.sqrt(q)); m.opacity = 0.55 * (1 - q) ** 1.5; } }; return S;
}
/** A shaft of lantern light from a point to another, seen because the air is damp, and the round it makes where it falls. */
export function haz(w, r = 1.3) {
  const n = 28, g = new THREE.CylinderGeometry(0.05, 1, 1, n, 1, true).translate(0, -0.5, 0), c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const k = g.attributes.position.getY(i) > -0.5 ? 1 : 0.12; c.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const M = new THREE.MeshBasicMaterial({ color: 0xffe0a0, vertexColors: true, transparent: true, opacity: 0.085, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), cono = new THREE.Mesh(g, M), cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 63); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.62, 'rgba(255,214,140,.72)'); gr.addColorStop(0.86, 'rgba(255,190,110,.3)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const D = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), disco = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), D); M.userData.own = D.userData.own = true; cono.frustumCulled = disco.frustumCulled = false; cono.renderOrder = disco.renderOrder = 4; cono.name = disco.name = 'haz'; w.root.add(cono, disco); const d = V(), q = new THREE.Quaternion(), nr = V();
  return { cono, disco, r, pon(a, b, normal = UP) { d.subVectors(b, a); const l = d.length(); cono.position.copy(a); cono.scale.set(r, l, r); cono.quaternion.copy(q.setFromUnitVectors(V(0, -1, 0), d.normalize())); nr.copy(normal); disco.position.copy(b).addScaledVector(nr, 0.03); disco.quaternion.setFromUnitVectors(UP, nr); disco.scale.set(r, 1, r); }, ver(v) { cono.visible = disco.visible = v; }, fuerza(k) { M.opacity = 0.085 * k; D.opacity = 0.5 * k; } };
}

// ---------- the mop ----------
/** The mop of the master of the house, and his two hands on it. modo: null he decides (mops when nobody talks), 'planta' upright at his side, 'alto' lifted, 'suelta' he has let go of it. */
export function fregona(g, a) {
  if (a.fregona) return a.fregona; const m = g.world.handles.cosas.free('fregona'), F = V(-0.4, 0.02, 0.32), T = V(-0.36, 1.2, 0.28), f = V(), t = V(), ax = V(), S = a.fregona = { m, modo: null, friega: true, u: Math.random() * 6 }; a.char.root.add(m); let was = 0;
  S.fn = (R, dt) => {
    if (S.modo === 'suelta') return; const st = g.eng.story.live, talk = a.talk || (st && !st.free), go = a.speed > 0.25, modo = S.modo ?? (go ? 'lleva' : S.friega && !talk ? 'friega' : 'planta'); let two = false;
    if (modo === 'friega') { S.u += dt * 2.0; const s = sin(S.u); f.set(s * 0.5, 0.03, 0.8 + 0.1 * cos(S.u * 2)); t.set(0.05 + s * 0.12, 1.06, 0.42); two = true; if (s > 0.9 && was <= 0.9 && g.player.pos.distanceTo(a.pos) < 11) g.sfx('step_water', a.pos, { vol: 0.28 }); was = s; }
    else if (modo === 'lleva') { f.set(-0.38, 0.22, 0.58); t.set(-0.36, 1.2, 0.27); } else if (modo === 'alto') { f.set(-0.60, 1.05, 0.62); t.set(-0.46, 1.86, 0.2); } else { f.set(-0.44, 0.02, 0.34); t.set(-0.38, 1.2, 0.26); }
    const k = dt > 0 ? 1 - Math.exp(-dt * (modo === 'friega' ? 14 : 7)) : 1; F.lerp(f, k); T.lerp(t, k); ax.subVectors(T, F).normalize(); m.position.copy(F).addScaledVector(ax, 1.165); m.quaternion.setFromUnitVectors(UP, ax); const h = q => [F.x + ax.x * q, F.y + ax.y * q, F.z + ax.z * q];
    const e = [ax.x, ax.y, ax.z]; empuna(R, 'R', h(two ? 1.42 : modo === 'alto' ? 0.98 : 1.16), e, [-0.9, -0.5, -0.5]); if (two) empuna(R, 'L', h(1.15), e, [0.9, -0.5, -0.3]);
  }; manos(a, S.fn);
  return S;
}
/** The account book in somebody's two hands. del revés: as he holds it who cannot read. */
export function libroEnManos(g, a, L, reves = false) { const o = new THREE.Group(); o.add(L); L.position.set(0, 0, 0); L.rotation.set(0, reves ? 0 : PI, 0); const s = (a.height ?? 1.7) / 1.75; o.position.set(0, 1.12 * s, 0.4 * s); o.rotation.x = -0.72; a.char.root.add(o); manos(a, R => { if (!o.parent) return; mano(R, 'L', [0.2, 1.08 * s, 0.36 * s], [0.9, -0.7, -0.2], 0.3); mano(R, 'R', [-0.2, 1.08 * s, 0.36 * s], [-0.9, -0.7, -0.2], 0.3); }); return o; }
export { onBody };
