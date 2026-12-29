// Chapter 8b — La Caridad. A bier that carries her to bed, a bowl of soup, a slab to be trodden on, a church where Death puts out the candle and
// lights it again, a pair of scales that wants neither more nor less, a chest with three locks, a book where two are missing, and a paper that says she is alive.
// Nobody here means any harm: the Brothers put her back to bed. Only the two lanterns in the church are to be kept away from.
import * as THREE from 'three';
import { frente, inHand, onBody } from './encuentro.js';
import { COLD } from '../districts/caridad.js';
import { WEIGHTS } from '../districts/caridad_cosas.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ZERO = V(), _p = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), _c = new THREE.Color();
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = t => { t = clamp(t); return t * t * (3 - 2 * t); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const FOLLOW = { dist: 1.5, speed: 4.8 }, EYES = { sight: 14, run: 4.7, fov: 100 }, WANT = 9;            // what the stone hand weighs

// ---------- small tools ----------
/** Something that runs at every step until it says true. */
const tick = (g, label, fn) => { let last = g.time; g.until(() => { const dt = Math.min(0.1, g.time - last); last = g.time; return fn(dt) === true; }, { timeout: 1e9, label }).catch(() => {}); };
const tween = (g, sec, fn) => { const t0 = g.time; return g.until(() => { const q = Math.min(1, (g.time - t0) / sec); fn(q); return q >= 1; }, { label: 'tween' }); };
/** The ink moves the stage with flags: fn(value) whenever that flag changes. */
const cue = (g, flag, fn) => { g.flag(flag, 0); let was = 0; tick(g, flag, () => { const v = g.flag(flag); if (v !== was) { was = v; if (v) fn(v); } }); };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
/** A scene with officers about: they neither see nor catch until it is over. */
async function truce(g, fn) { g.calm(); g.safe(true); try { await fn(); } finally { g.safe(!!g.bot); } }
const put = (g, id, at, pose = null) => { const p = g.pt(at), a = g.actor(id); if (!a) return null; a.stop(); a.setPose(pose); a.faceTo = null; a.teleport(p, p.yaw ?? null); return a; };
const espe = (g, at, pose = null) => { const p = g.pt(at); g.player.setPose(null); g.player.faceTo = null; g.place(at); if (p.yaw != null) g.player.faceTo = p.yaw; g.player.setPose(pose); };
/** Is this the beat that is being played? When the game loads into a beat the setups of all those before it run too; each of ours builds its whole stage, so only the last one is wanted. */
const aqui = (g, id) => !g.resuming || g.eng.game.chapter.beats[g.eng.game.beatIx]?.id === id;
/** Somebody on a seat: nothing pushes them off it. Returns what lets go. */
function sienta(g, id, at) {
  const p = g.pt(at), pl = g.player; if (id !== 'espe') { const a = g.actor(id); rail(g, a).teleport(V(p.x, p.y, p.z)); a.teleport(p, p.yaw); a.riel.velocity().set(0, 0, 0); a.setPose('sit'); return () => {}; }
  let on = true; pl.faceTo = null; pl.frozen = true; g.place(at); pl.setPose('sit'); tick(g, 'seat', () => { if (!on) return true; pl.teleport(p, p.yaw); }); return () => { on = false; pl.frozen = false; pl.setPose(null); };
}
/** A lamp that moves or changes takes its glow and the pool of light under it along. */
function relight(g, l, i = g.world.lamps.indexOf(l), halo = true) {
  const gfx = g.eng.gfx, k = l.intensity, glow = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!glow || i < 0 || i >= glow.position.count) return;
  glow.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); glow.size.setX(i, halo ? k : 0); glow.position.needsUpdate = glow.size.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k);
  pools.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q.identity(), _s.set(r, 1, r))); pools.setColorAt(i, _c.set(l.color ?? COLD).multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k));
  pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  for (const p of gfx.pool ?? []) if (p.userData.lamp === i) { p.position.copy(l.pos); p.userData.base = k * 16; }
}
/** The lanterns of the Office light the floor in front of them. */
function carryLanterns(g) {
  const w = g.world, L = w.handles.carried, ix = L.map(l => w.lamps.indexOf(l));
  tick(g, 'lanterns', () => {
    const p = g.eng.cam.pos, men = g.actors.list.filter(a => /^(familiar|benitez|ortiz)$/.test(a.kind) && !a.hidden && !a.noLamp).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
    L.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a ? (a.fsm && !a.passive ? 0.7 : 0.25) : 0; if (!a && !was) return; if (a) { l.pos.set(a.vis.x + Math.sin(a.yaw) * 0.6, a.vis.y + 1.2, a.vis.z + Math.cos(a.yaw) * 0.6); l.ground = a.vis.y; } relight(g, l, ix[n], false); });
  });
}
/** The few real lights go to the lamps nearest the player. When a shot shows a place far from her, they go there. */
function focus(g) {
  const gfx = g.eng.gfx, w = g.world, own = Object.getPrototypeOf(gfx).assignLights;
  gfx.assignLights = function (at, dt) { const c = g.eng.cam; if (g.eng.world === w && c.mode === 'cine' && c.tgt.distanceTo(at) > 11) at = c.tgt; return own.call(this, at, dt); };
}

// ---------- things in hands ----------
const mat = (c, r = 0.8, m = 0) => { const q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); q.userData.own = true; return q; };
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }, lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
let MAT = null; const mats = () => MAT ??= { cera: mat(0xe9dfc2, 0.6), laton: mat(0xb08a3e, 0.32, 0.85), palo: mat(0x5a3a22), barro: mat(0xd9cdb4, 0.4), caldo: mat(0xb8782c, 0.2), fideo: mat(0xe6c86a, 0.5), rojo: mat(0xa3202a, 0.5), hierro: mat(0x3b3a3c, 0.5, 0.6), llama: Object.assign(new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), { userData: { own: true } }) };
function cuenco() { const M = mats(), o = new THREE.Group(); o.add(mesh(lathe([[0, 0], [0.034, 0], [0.036, 0.008], [0.062, 0.034], [0.074, 0.062], [0.071, 0.062], [0.058, 0.036], [0, 0.022]]), M.barro), mesh(new THREE.CircleGeometry(0.066, 20).rotateX(-PI / 2), M.caldo, 0, 0.049)); for (let i = 0; i < 5; i++) { const n = mesh(new THREE.TorusGeometry(0.014 + i * 0.003, 0.0022, 4, 12, 3.6), M.fideo, Math.sin(i * 2.4) * 0.03, 0.05, Math.cos(i * 2.4) * 0.03); n.rotation.set(PI / 2, 0, i * 1.7); o.add(n); } return o; }
function campanilla() { const M = mats(), o = new THREE.Group(); o.add(mesh(lathe([[0.014, 0.085], [0.026, 0.03], [0.042, 0], [0.046, 0], [0.03, 0.03], [0.024, 0.07], [0.018, 0.094], [0.008, 0.1]]), M.laton), mesh(lathe([[0, 0.1], [0.01, 0.1], [0.012, 0.13], [0.009, 0.17], [0.014, 0.2], [0, 0.206]], 10), M.palo), mesh(new THREE.SphereGeometry(0.009, 8, 6), M.hierro, 0, 0.004)); return o; }
/** A candle taller than who carries it. */
function cirio(h = 1.86) { const M = mats(), o = new THREE.Group(); o.add(mesh(lathe([[0, 0], [0.034, 0], [0.034, h - 0.02], [0.024, h - 0.004], [0, h - 0.012]], 14), M.cera), mesh(lathe([[0, 0], [0.013, 0.016], [0.011, 0.034], [0, 0.085]], 8), M.llama, 0, h)); for (const [a, l] of [[0.4, 0.22], [2.1, 0.13], [3.6, 0.3], [5.2, 0.17]]) o.add(mesh(new THREE.CapsuleGeometry(0.0055, l, 3, 6), M.cera, Math.cos(a) * 0.034, h - 0.03 - l / 2, Math.sin(a) * 0.034)); o.traverse(q => { if (q.material === M.llama) q.castShadow = false; }); return o; }
function cazo() { const M = mats(), o = new THREE.Group(), c = mesh(new THREE.SphereGeometry(0.048, 16, 8, 0, 7, PI / 2, PI / 2), M.hierro, 0, 0, 0); o.add(c, mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.36, 7), M.hierro, 0.045, 0.17, 0)); return o; }
/** The badge of the house, for whoever wears its cloth: a cross on a burning heart. */
function insignia() { const M = mats(), o = new THREE.Group(), S = new THREE.Shape(); S.moveTo(0, -0.03); S.bezierCurveTo(-0.045, 0, -0.03, 0.032, 0, 0.014); S.bezierCurveTo(0.03, 0.032, 0.045, 0, 0, -0.03); o.add(mesh(new THREE.ExtrudeGeometry(S, { depth: 0.004, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1 }), M.rojo), mesh(new THREE.BoxGeometry(0.006, 0.05, 0.004), M.laton, 0, 0.034, 0.002), mesh(new THREE.BoxGeometry(0.03, 0.006, 0.004), M.laton, 0, 0.042, 0.002)); return o; }

// ---------- the people ----------
// Those of the house wear what the common kinds have, and whoever gets a body of their own (js/people.js, by the id) gets it here without a change.
const QUIEN = {
  facundo: ['folk', { seed: 1825, sex: 'm', name: 'Hermano Facundo' }], bernardo: ['folk', { seed: 16268, sex: 'm', name: 'Hermano Bernardo' }], hermano1: ['folk', { seed: 109, sex: 'm', name: 'Hermano' }], hermano2: ['folk', { seed: 5972, sex: 'm', name: 'Hermano' }],
  purificacion: ['folk', { seed: 1474, sex: 'f', name: 'Purificación' }], acomodador: ['folk', { seed: 5017, sex: 'm', name: 'Acomodador' }], eusebio: ['folk', { seed: 8624, sex: 'm', name: 'Eusebio' }],
};
const CASA = new Set(['facundo', 'bernardo', 'hermano1', 'hermano2']);
function quien(g, id, at, o = {}) { const [kind, q] = QUIEN[id], a = g.spawn(id, kind, at, { ...q, ...o }); if (CASA.has(id) && !a.deCasa) { a.deCasa = true; let n = -1, t = 0; const viste = () => { let k = 0; a.char.root.traverse(o => { k += o.isSkinnedMesh ? 1 : 0; }); luto(a); if (k === n) return; n = k; a.insignia?.removeFromParent(); const x = 0.085, y = a.height * 0.745, F = (p, q) => frente(g, id, x + p, y + q), z = F(0, 0), I = insignia(), N = V((F(-0.03, 0) - F(0.03, 0)) / 0.06, (F(0, -0.03) - F(0, 0.05)) / 0.08, 1); N.x = clamp(N.x, -0.9, 0.9); N.y = clamp(N.y, -0.9, 0.9); I.quaternion.setFromUnitVectors(V(0, 0, 1), N.normalize()); a.insignia = onBody(g, id, I, [x + N.x * 0.013, y + N.y * 0.013, z + 0.013], 'Spine2'); };      // it lies on the slope of the cape
    viste(); tick(g, 'casa_' + id, dt => { if (g.actor(id) !== a) return true; if ((t += dt) > 0.4) { t = 0; viste(); } }); } return a; }      // the sewn habit may arrive later than its wearer: then it is dyed too, and the badge goes on top
/** The cloth of the house is black: the brown habit of the common people is dyed, once for each who wears it. */
const NEGRO = new WeakMap(), YA = new WeakSet();
function luto(a) { a.char.root.traverse(o => { if (o.name === 'body' && o.material.defines?.TINT && !YA.has(o.material)) { const m0 = o.material; let m = NEGRO.get(m0); if (!m) { NEGRO.set(m0, m = m0.clone()); m.userData = m0.userData; m.defines = { ...m0.defines, TINT: 'vec3( 0.07, 0.35, 0.4 )' }; YA.add(m); m.customProgramCacheKey = m0.customProgramCacheKey; m.onBeforeCompile = m0.onBeforeCompile; } o.material = m; return; }      // a red shirt under the habit is black too, where its edge looks out
  if (o.name === 'ropa' && !o.material.userData.luto) { const m0 = o.material; let m = NEGRO.get(m0); if (!m) { NEGRO.set(m0, m = m0.clone()); m.userData = { ...m0.userData, luto: true }; m.defines = { ...m0.defines }; m.customProgramCacheKey = m0.customProgramCacheKey; m.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); if (s.uniforms.uCol) s.uniforms.uCol = { value: s.uniforms.uCol.value.map(c => c.r > c.b * 1.35 && c.g < 0.3 ? new THREE.Color(0x1a171b) : c) }; }; } o.material = m; return; }
  const C = o.name === 'props' && a.kind === 'folk' && o.geometry.attributes.color; if (!C || o.geometry.userData.luto) return; o.geometry.userData.luto = true; const Q = o.geometry.attributes.position; if (Q.array?.length) { for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), l = Math.hypot(x, z), e = Math.min(clamp((1.5 - y) / 0.1, 0, 1), clamp((y - 0.2) / 0.4, 0, 1)) * 0.016 / (l || 1); if (l > 0.06 && l < 0.4) Q.setXYZ(i, x + x * e, y, z + z * e); } Q.needsUpdate = true; } for (let i = 0; i < C.count; i++) { const r = C.getX(i), v = C.getY(i), b = C.getZ(i); if (r > 0.02 && r < 0.2 && b < r * 0.42 && v < r * 0.75) { const k = r * 0.085; C.setXYZ(i, k * 1.02, k, k * 1.16); } else if (r > 0.12 && v < r * 0.35 && b < r * 0.45) C.setXYZ(i, 0.012, 0.011, 0.013); } C.needsUpdate = true; }); }
/** A hand goes where it is told: [x, y, z] in metres of the figure (x to its left), with the elbow towards `codo`. */
const _u = V(), _f = V(), _h = V(), _t = V(), _n = V(), _e = V(), _k = V(), _pq = new THREE.Quaternion(), _dq = new THREE.Quaternion();
const gira = (b, from, to) => { _dq.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(_pq); b.quaternion.premultiply(_pq).premultiply(_dq).premultiply(_pq.invert()); };
function mano(root, S, at, codo, puno = 0.5) {
  const B = root.huesos ??= {}, [U, F, H] = B[S] ??= ['UpperArm', 'Forearm', 'Hand'].map(n => root.getObjectByName(`Bip01_${S}_${n}`)); if (!H) return; H.updateWorldMatrix(true, false);
  _u.setFromMatrixPosition(U.matrixWorld); _f.setFromMatrixPosition(F.matrixWorld); _h.setFromMatrixPosition(H.matrixWorld); root.localToWorld(_t.set(...at)); const a = _u.distanceTo(_f), b = _f.distanceTo(_h), d = clamp(_n.subVectors(_t, _u).length(), Math.abs(a - b) + 0.01, a + b - 0.005); _n.normalize(); const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  _k.set(...codo).transformDirection(root.matrixWorld); _k.addScaledVector(_n, -_k.dot(_n)).normalize(); _e.copy(_u).addScaledVector(_n, x).addScaledVector(_k, h); gira(U, _f.sub(_u), _k.subVectors(_e, _u)); H.updateWorldMatrix(true, false); _f.setFromMatrixPosition(F.matrixWorld); _h.setFromMatrixPosition(H.matrixWorld); gira(F, _h.sub(_f), _k.copy(_t).sub(_f));
  if (puno) for (const D of B[S + 'd'] ??= [1, 2, 3, 4].flatMap(f => ['', '1', '2'].map(j => root.getObjectByName(`Bip01_${S}_Finger${f}${j}`))).filter(Boolean)) D.quaternion.multiply(_dq.setFromAxisAngle(_k.set(0, 0, 1), puno));
}
/** From now on, after every step of the figure: fn(root). It goes with the figure. */
const manos = (a, fn) => { if (!a.manos) { const own = a.char.update; a.char.update = (dt, s) => { own(dt, s); a.manos.fn?.(a.char.root, dt); }; a.manos = {}; } a.manos.fn = fn; };
/** A thing carried level in front of somebody, with one hand under it: the other is free to talk. */
function lleva(g, id, o, at, S = 'L', codo = null) { const a = g.actor(id), q = S === 'L' ? 1 : -1; o.position.set(...at); a.char.root.add(o); manos(a, R => { if (o.visible) mano(R, S, [at[0] + q * 0.05, at[1] - 0.005, at[2] - 0.03], codo ?? [q * 0.8, -0.7, -0.3], 0.35); }); return o; }
const manara = (g, at, o = {}) => g.spawn('manara', 'manara', at, { name: 'Mañara', ...o });
const pintores = g => { g.spawn('murillo', 'murillo', 'murillo', { name: 'Murillo' }); g.spawn('valdesleal', 'valdesleal', 'valdes', { name: 'Valdés Leal' }); };
const madeja = (g, at, follow = true) => { if (g.actor('madeja')?.riel) g.despawn('madeja'); const m = g.spawn('madeja', 'madeja', at, { pose: null }); if (follow) m.follow(g.player, FOLLOW); return m; };
const ortiz = (g, at, o = {}) => g.spawn('ortiz', 'familiar', at, { seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' }, ...o });
const benitez = (g, at, o = {}) => g.spawn('benitez', 'familiar', at, { seed: 3, name: 'Benítez', ...o });
/** He sweeps his own ashes: the broom goes to and fro in front of him while he stands. */
function barre(g) {
  const a = g.actor('manara'); if (!a || a.barre) return; a.barre = true; const y0 = a.yaw; let was = 0;
  tick(g, 'broom', () => { if (g.actor('manara') !== a || !a.barre) return true; if (a.talk || a.speed > 0.2 || g.eng.story.live && !g.eng.story.live.free) return; const s = Math.sin(g.time * 2.1); a.faceTo = y0 + s * 0.24; if (s > 0.92 && was <= 0.92 && g.player.pos.distanceTo(a.pos) < 12) g.sfx('step_sand', a.pos, { vol: 0.5 }); was = s; });
}
/** The Brothers have gone back to the river with the bier. */
const sinAndas = g => { const H = g.world.handles; H.andas.visible = false; H.andasLuz.forEach(l => { l.intensity = 0; relight(g, l); }); };
/** Who is in the beds of the ward: half sitting up, a bowl in the hands. */
function camas(g) {
  const B = g.world.handles.beds, W = [[2, 4191, 'f'], [3, 44, 'm'], [5, 2475, 'f'], [7, 3476, 'm'], [10, 14487, 'f'], [14, 1045, 'm']];
  W.forEach(([n, seed, sex], i) => { const b = B[n]; if (!b) return; const id = 'cama' + i, [x, y, z, s] = b, a = g.spawn(id, 'folk', Object.assign(V(x, y - 0.02, z - s * 0.42), { yaw: s > 0 ? 0 : PI }), { seed, sex, fixed: true, solid: false, pose: 'ground', name: 'Uno que ha llegao' }); if (!a.cuenco && i % 2 === 0) { a.cuenco = cuenco(); a.cuenco.position.set(0, 0.36, 0.34); a.char.root.add(a.cuenco); } });
}
/** The ward at supper. sentados: Espe and Madeja on the bench. */
function sala(g) {
  camas(g); if (g.actor('facundo')?.riel) g.despawn('facundo'); const M = quien(g, 'facundo', 'olla', { fixed: true }); if (!M.cazo) { M.cazo = cazo(); M.cazo.rotation.set(0, 0.5, 0.06); onBody(g, 'facundo', M.cazo, [-0.17, 0.66, frente(g, 'facundo', -0.17, 0.8) + 0.03], 'Pelvis'); }      // the ladle at the belt
  quien(g, 'purificacion', Object.assign(V(33.45, 0, 27.3), { yaw: PI }), { fixed: true, pose: 'sit' }); quien(g, 'acomodador', 'acomodador', { fixed: true }); quien(g, 'eusebio', 'eusebio', { fixed: true });
  for (const [id, at] of [['purificacion', [0.03, 0.72, 0.28]], ['eusebio', [0.06, 1.1, 0.33]]]) { const a = g.actor(id); if (!a.cuenco) a.cuenco = lleva(g, id, cuenco(), at); }
  { const a = g.actor('acomodador'); if (!a.linterna) { const M = mats(), o = a.linterna = new THREE.Group(); o.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 10), M.hierro), mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.03, 12), M.hierro, 0, 0.078), mesh(new THREE.CircleGeometry(0.019, 12).rotateX(-PI / 2), M.llama, 0, 0.0935)); o.rotation.x = 1.35; lleva(g, 'acomodador', o, [-0.2, 1.0, 0.36], 'R'); o.position.set(-0.25, 0.955, 0.42); } }
  g.spawn('paqui', 'paqui', 'paqui', { name: 'Paqui la de los Perdíos', fixed: true }); g.thing('puesto', g.pt('paqui').clone().add(V(1.2, 0, 0)), 'Comprar', () => g.shop(), { r: 2 });
}
const irse = (g, ...ids) => g.despawn(...(ids.length ? ids : ['facundo', 'bernardo', 'hermano1', 'hermano2']));

// ---------- the procession ----------
/** The way of the bier, a point every 10 cm: in from the street, then round and round the gallery, the corners rounded off. */
function camino(H) {
  const [A, B] = H.ruta.entrada, R = H.ruta.vuelta, P = [], add = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 10); for (let i = 0; i < n; i++) P.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); };
  add([A[0] - 6.2, A[1]], B); add(B, R[3]); const n0 = P.length; for (let k = 0; k < 2; k++) { add(R[3], R[0]); add(R[0], R[1]); add(R[1], R[2]); add(R[2], R[3]); } const L = (P.length - n0) / 2, end = P.length;
  const raw = i => P[i < 0 ? 0 : i < end ? i : i - L], S = P.map((_, i) => { let x = 0, z = 0; for (let k = -12; k <= 12; k++) { const q = raw(i + k); x += q[0]; z += q[1]; } return [x / 25, z / 25]; });
  const ix = i => S[i < 0 ? 0 : i < end ? i : n0 + L + (i - n0 - L) % L];
  return { at(s, o) { const u = Math.max(0, s * 10), i = Math.floor(u), a = ix(i), b = ix(i + 1); o.x = lerp(a[0], b[0], u - i); o.z = lerp(a[1], b[1], u - i); return o; }, vuelta: L / 10, entrada: n0 / 10 };
}
/** Puts somebody on rails: they walk where they are told to the centimetre, in step with the bier. */
function rail(g, a) {
  if (a.riel) return a.riel; for (const q of [a.agent, a.block]) if (q) g.eng.nav.removeAgent(q); a.block = null; a.stop(); const p = a.pos.clone(), v = V(), end = a.dispose;
  a.agent = a.riel = { position: () => p, velocity: () => v, teleport(q) { p.copy(q); }, requestMoveTarget() {}, resetMoveTarget() {}, updateParameters() {}, maxSpeed: 1, go(x, z, yaw, dt) { if (dt > 0) v.set((x - p.x) / dt, 0, (z - p.z) / dt); if (v.lengthSq() > 9) v.set(0, 0, 0); p.set(x, 0, z); a.faceTo = yaw; } };
  a.dispose = function () { this.agent = null; end.call(this); }; return a.riel;
}
let RIDE = null, suelta = null;   // puts the player back on her feet, whatever has happened
function comitiva(g, s0) {
  suelta?.(); const w = g.world, H = w.handles, pl = g.player, C = camino(H), B = H.andas, bulto = B.getObjectByName('bulto'), hueco = B.getObjectByName('hueco'), a = V(), b = V(), c = V(), f = V(0, 0, 1), r = V(), t = V();
  const S = { s: s0, v: 0, top: 0.52, fase: 'anda', t: 0, rezo: 4.2, reza: false, turnos: true, dentro: true, q: 0, fuera: false, visto: false, ve: 0, veces: 0, C, c, f, r, on: true, cierra: false };
  const quieto = { x: 0, y: 0, z: 0 }, at = S.at = (F, R, U) => V(c.x + f.x * F + r.x * R, U, c.z + f.z * F + r.z * R), ix = H.andasLuz.map(l => w.lamps.indexOf(l));
  const M = [['hermano1', 1.56, 0], ['hermano2', -1.56, 0], ['bernardo', 3.15, 0], ['facundo', 0.15, -0.98], ['madeja', -3.35, 0]].map(([id, ds, side]) => { C.at(S.s + ds, a); const p = Object.assign(V(a.x, 0, a.z), { yaw: 0 }), q = id === 'madeja' ? g.spawn('madeja', 'madeja', p, { pose: null }) : quien(g, id, p); rail(g, q); return { a: q, ds, side }; });
  const [, , ber, fac, mad] = M.map(m => m.a); if (!ber.campanilla) { ber.campanilla = campanilla(); ber.char.root.add(ber.campanilla); } if (!mad.cirio) { mad.cirio = cirio(); mad.cirio.position.set(-0.13, 0.05, 0.36); mad.char.root.add(mad.cirio); } manos(mad, R => { mano(R, 'R', [-0.15, 1.2, 0.33], [-0.8, -0.7, -0.3], 0.75); mano(R, 'L', [-0.07, 0.99, 0.35], [0.8, -0.7, -0.2], 0.75); }); RIDE = S;
  for (const [m, z] of [[M[0], -0.16], [M[1], 0.16]]) manos(m.a, R => { for (const q of [1, -1]) mano(R, q > 0 ? 'L' : 'R', [q * 0.375, 0.8, z], [q * 0.8, -0.1, -0.7], 0.8); });      // the poles of the bier
  manos(ber, R => { const u = S.reza && S.t < 1.3 ? Math.min(1, S.t * 5, (1.3 - S.t) * 5) : 0, z = Math.sin(S.t * 22) * u; mano(R, 'R', [-0.27 + 0.05 * z, lerp(0.92, 1.25, u), lerp(0.16, 0.42, u)], [-0.6, -0.8, -0.3], 0.8); const h = ber.char.handR.getWorldPosition(_t); R.worldToLocal(h); ber.campanilla.position.set(h.x, h.y - 0.19, h.z); ber.campanilla.rotation.set(0.1, 0, 0.55 * z); });
  // she lies on her back with the feet in front; q lifts her to the floor on the side of the court
  const root = pl.char.root, own = pl.char.update, mine = () => S.dentro && S.on && g.eng.world === w;
  pl.char.update = (dt, s) => { if (!mine()) { free(); return pl.char.update(dt, s); } const q = sst(S.q), y = Math.atan2(f.x, f.z), k = 0.02 * Math.sin(S.s * 7.2); root.rotation.order = 'YXZ'; root.rotation.set((-PI / 2 + 0.05) * (1 - q), y - q * PI / 2, 0); root.position.set(c.x + f.x * 0.8 * (1 - q) + r.x * 0.9 * q, lerp(1.035 + k * 0.4, 0, q) + 0.5 * Math.sin(q * PI), c.z + f.z * 0.8 * (1 - q) + r.z * 0.9 * q); own(dt, { ...s, vel: ZERO, wish: ZERO, acc: null, speed: 0, grounded: true, vy: 0, pose: null, stance: 'echada', ground: null, look: null }); };
  Object.defineProperty(pl, 'head', { configurable: true, get() { return mine() ? at(-0.8, 0, 1.2) : V(pl.vis.x, pl.vis.y + 1.55, pl.vis.z); } });
  const free = suelta = () => { pl.char.update = own; delete pl.head; root.rotation.set(0, pl.yaw, 0, 'XYZ'); if (pl.pose === 'echada') pl.setPose(null); if (suelta === free) suelta = null; };
  /** In or out of the blanket, at once. */
  S.echa = on => { S.dentro = on; S.fuera = !on; S.q = 0; S.ve = 0; S.visto = false; bulto.visible = on; hueco.visible = !on; if (on) { if (pl.char.update === own) { S.on = false; suelta?.(); const n = comitiva(g, S.s); Object.assign(n, { veces: S.veces, rezo: S.rezo, turnos: S.turnos, top: S.top }); return n; } pl.setPose('echada'); } return S; };
  const step = dt => {
    const go = S.turnos ? S.fase === 'anda' : true; S.t += dt; if (S.turnos && S.t > (go ? 9 : S.rezo)) { S.t = 0; S.fase = go ? 'reza' : 'anda'; if (go) { g.sfx('bell_small', ber.pos); S.reza = true; for (const m of [ber, fac]) m.setPose('bow'); } else { S.reza = false; for (const m of [ber, fac]) m.setPose(null); } }
    S.v += clamp((go ? S.top : 0) - S.v, -1.6 * dt, 0.7 * dt); S.s += S.v * dt;
    C.at(S.s + 1.0, a); C.at(S.s - 1.0, b); c.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); f.set(a.x - b.x, 0, a.z - b.z).normalize(); r.set(-f.z, 0, f.x);
    const k = Math.sin(S.s * 7.2) * clamp(S.v * 2); B.position.set(c.x, 0.82 + k * 0.008, c.z); B.rotation.set(0, Math.atan2(f.x, f.z), 0.012 * Math.sin(S.s * 3.6), 'YXZ');
    for (const m of M) { C.at(S.s + m.ds + 0.35, a); C.at(S.s + m.ds - 0.35, b); t.set(a.x - b.x, 0, a.z - b.z).normalize(); C.at(S.s + m.ds, a); m.a.riel.go(a.x - t.z * m.side, a.z + t.x * m.side, Math.atan2(t.x, t.z), dt); m.a.look = m.a.talk && m.a !== mad && m.a !== ber && S.dentro ? pl.head : S.reza ? V(m.a.pos.x + t.x * 0.8, 0.5, m.a.pos.z + t.z * 0.8) : null; }
    H.andasLuz.forEach((l, i) => { const q = i ? mad : null; if (q) l.pos.set(q.vis.x + Math.sin(q.yaw) * 0.34, 1.98, q.vis.z + Math.cos(q.yaw) * 0.34); else l.pos.set(c.x + f.x * 0.2, 1.62, c.z + f.z * 0.2); relight(g, l, ix[i], !!i); });
    if (S.dentro) { pl.setPose('echada'); g.eng.phys.teleportCharacter(pl.body, V(c.x + r.x * 0.9 * sst(S.q), 0.05, c.z + r.z * 0.9 * sst(S.q))); pl.prev.copy(pl.body.pos); pl.yaw = Math.atan2(f.x, f.z); }
    if (!S.cierra && S.s > 12) { S.cierra = true; g.door('calle').close(); }
    // the eyes of the Brothers: open unless they pray, to the front, and not through a wall
    if (S.fuera && !g.bot) { let see = false; const h = pl.head; if (!S.reza) for (const m of M) { if (m.a === mad) continue; const e = m.a.head, dx = h.x - e.x, dz = h.z - e.z, d = Math.hypot(dx, dz); if (d < 10 && Math.abs(turn(Math.atan2(dx, dz) - m.a.yaw)) < 1.05 && g.eng.phys.clearLine(e, h)) see = true; } S.ve = clamp(S.ve + (see ? dt : -dt * 0.6), 0, 1); if (S.ve > 0.45) S.visto = true; }
  };
  S.paso = step; step(0); M.forEach(m => { m.a.vis.copy(m.a.riel.position()); m.a.yaw = m.a.faceTo; m.a.place(); }); bulto.visible = S.dentro; hueco.visible = !S.dentro; if (S.dentro) pl.setPose('echada');
  tick(g, 'procession', dt => { if (!S.on) return true; step(dt); });
  // whoever speaks is seen from the bier or from beside it, and the picture goes along with it
  let key = null, n = 0; const cam = g.eng.cam, shot = (id, from, to, fov) => { if (key === id && cam.mode === 'cine' && cam.cine === S.cine) return true; key = id; cam.shot(from, to, { fov, cut: true }); S.cine = cam.cine; return true; };
  S.plano = { techo() { let u = 0; const t0 = g.time; return shot('techo', () => at(-0.52, 0, 1.2), () => { u = sst((g.time - t0 - 2.2) / 3.4); return at(lerp(0.35, 3.2, u), 0.04, lerp(4.6, 1.75, u)); }, 62); } };
  const via = (ds, side, y) => { C.at(S.s + ds + 0.3, a); C.at(S.s + ds - 0.3, b); t.set(a.x - b.x, 0, a.z - b.z).normalize(); C.at(S.s + ds, a); return V(a.x - t.z * side, y, a.z + t.x * side); };      // a place on the road itself: no wall can be there
  const film = sp => sp === pl && !S.dentro ? shot('ella', () => { const h = pl.head, d = V(9.3 - h.x, 0, 17.2 - h.z).normalize(); pl.faceTo = Math.atan2(d.x, d.z); return h.addScaledVector(d, 1.7).add(V(-d.z * 0.5, 0.02, d.x * 0.5)); }, () => pl.head, 38)
    : sp === pl ? (n++ % 2 ? shot('espe2', () => at(-0.42, 0.78, 1.62), () => at(-0.76, 0, 1.16), 36) : shot('espe', () => at(0.28, 0.22, 1.98), () => at(-0.74, 0, 1.13), 36))
    : sp === fac ? shot('fac', () => at(0.95, 0.74, 1.52), () => fac.head.add(V(0, -0.09, 0)), 36) : sp === ber ? shot('ber', () => via(5.6, 0.35, 1.5), () => ber.head.add(V(0, -0.2, 0)), 34)
    : sp === mad ? shot('mad', () => via(-1.95, 0.62, 1.6), () => mad.head.add(V(0, -0.02, 0)), 46) : false;
  for (const m of M) m.a.film = film; pl.film = film; S.guia = () => { w.points.camCortejo.copy(via(-1.95, 0.62, 1.6)); };
  S.fin = () => { S.on = false; pl.film = null; for (const m of M) m.a.film = null; suelta?.(); };
  return S;
}
let CAM = null;   // where camCortejo stands when nobody is riding

// ---------- the church ----------
/** Every candle does what the painted one does: lit, and then a hand of bone comes down on it. */
function velas(g) {
  const w = g.world, H = w.handles, L = H.church, ix = L.map(l => w.lamps.indexOf(l)); L.forEach(l => { l.base ??= l.intensity; }); const S = { on: true, k: 1, t: 0, ciclo: false, luz: 5, sombra: 4 }; let was = 1;
  S.pon = on => { if (S.on === on) return; S.on = on; S.t = 0; g.sfx(on ? 'candil_on' : 'candil_off', 'ictu', { vol: 1 }); g.sfx(on ? 'candil_on' : 'candil_off', null, { vol: 0.35 }); };
  tick(g, 'candles', dt => { S.t += dt; if (S.ciclo && S.t > (S.on ? S.luz : S.sombra)) S.pon(!S.on); S.k += ((S.on ? 1 : 0) - S.k) * Math.min(1, dt * (S.on ? 5 : 9)); if (Math.abs(S.k - was) < 0.004) return; was = S.k = S.k < 0.01 ? 0 : S.k > 0.99 ? 1 : S.k; L.forEach((l, i) => { l.intensity = l.base * S.k; relight(g, l, ix[i]); }); H.ictu.emissiveIntensity = 0.05 + 0.95 * S.k; H.llamas.visible = S.k > 0.25; });
  return S;
}
/** «Aquí el que reza no llama la atención»: at any pew she can kneel down, and kneeling she is one more. */
function rezar(g) {
  const pl = g.player, S = { reza: false }, slot = V(), it = g.thing('rezar', 'pintores', 'Rezar', () => { S.reza = true; S.t = g.time; pl.teleport(slot, PI / 2); pl.setPose('kneel'); }, { r: 1.5 });
  const pew = p => { let best = 1e9; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) for (const t of [1.5, 2.75, 4.0]) { const x = 9.6 + i * 1.45 + 0.72, z = 6.9 + s * t, d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; slot.set(x, 0, z); } } return best; };
  pl.hiddenFrom = e => S.reza && pl.pose === 'kneel' && !e.fsm.in('chase');
  tick(g, 'prayers', () => { const d = pew(pl.pos); it.enabled = !S.off && !S.reza && d < 1.5; it.pos.copy(slot); if (S.reza && (pl.pose !== 'kneel' || g.time - S.t > 0.4 && (Math.hypot(g.eng.input.move.x, g.eng.input.move.y) > 0.3 || pl.auto))) { S.reza = false; if (pl.pose === 'kneel') pl.setPose(null); } });
  S.fin = () => { S.off = true; S.reza = false; it.enabled = false; if (pl.pose === 'kneel') pl.setPose(null); pl.hiddenFrom = null; }; return S;
}
const ronda = g => { g.enemy('benitez', 'familiar', 'ronda1', { ...EYES, seed: 3, name: 'Benítez', route: ['ronda1', 'ronda2', 'ronda3', 'ronda4'], wait: 2.6, speed: 1.25 }); g.enemy('farol7', 'familiar', 'ronda5', { ...EYES, seed: 16, name: 'Familiar', route: ['ronda5', 'ronda6'], wait: 3.2, speed: 1.2 }); };

// ---------- the scales ----------
function romana(g) {
  const w = g.world, H = w.handles, pl = g.player, cruz = H.balanza.getObjectByName('cruz'), [p1, p2] = ['plato1', 'plato2'].map(n => H.balanza.getObjectByName(n)), S = { lleva: null, pan: [], a: 0.3, va: 0, suma: 0, malos: 0, t: 0, dicho: true, ok: false }, HUECO = [[-0.045, 0, -0.03, 0.4], [0.06, 0, 0.04, -0.5], [-0.03, 0.055, 0.07, 1.1], [0.05, 0.06, -0.06, 2]], hand = V();
  const things = {};
  const label = () => { for (const k in things) { const it = things[k], q = H.pesos[k]; it.enabled = !S.ok && (S.lleva === k || !S.lleva && !S.pan.includes(k)); it.label = (S.lleva === k ? 'Dejar ' : 'Coger ') + q.name; } B.enabled = !S.ok && !!(S.lleva || S.pan.length); B.label = S.lleva ? `Poner ${H.pesos[S.lleva].name} en el plato` : S.pan.length ? `Quitar ${H.pesos[S.pan.at(-1)].name}` : ''; };
  S.coge = k => { S.lleva = k; g.sfx('pickup', H.pesos[k].g.position, { vol: 0.5 }); label(); };
  S.deja = k => { const q = H.pesos[k]; S.lleva = null; q.g.position.set(...q.at); q.g.rotation.set(0, q.rot * PI / 180, 0); g.sfx('crate', q.g.position, { vol: 0.25 }); label(); };
  S.pone = () => { S.pan.push(S.lleva); S.lleva = null; S.cambia(); }; S.quita = () => { S.lleva = S.pan.pop(); S.cambia(); };
  S.cambia = () => { S.suma = S.pan.reduce((n, k) => n + WEIGHTS[k].n, 0); S.va += (S.suma > WANT ? -0.5 : 0.35) * (S.lleva ? 1 : -1); S.t = 0; S.dicho = !!S.lleva || !S.pan.length; g.sfx('pin_set', 'balanza', { vol: 0.6 }); label(); };
  for (const k in H.pesos) things[k] = g.thing('peso_' + k, 'peso_' + k, '', () => S.lleva === k ? S.deja(k) : S.coge(k), { r: 1.35 });
  const B = g.thing('romana', 'balanzaPie', '', () => S.lleva ? S.pone() : S.quita(), { r: 1.7 }); label();
  S.pinta = dt => {
    const want = clamp((WANT - S.suma) / 6, -1, 1) * 0.3; for (let n = 0; n < 2; n++) { S.va += ((want - S.a) * 26 - S.va * 2.3) * dt / 2; S.a += S.va * dt / 2; } S.a = clamp(S.a, -0.34, 0.34); cruz.rotation.z = S.a; for (const p of [p1, p2]) p.rotation.z = -S.a + S.va * 0.05; H.balanza.updateMatrixWorld(true);
    S.pan.forEach((k, i) => { const o = H.pesos[k].g, [x, y, z, r] = HUECO[i % 4]; o.position.copy(p2.localToWorld(_p.set(x, -0.845 + y, z))); o.rotation.set(0, H.balanza.rotation.y + r, 0); });
    if (S.lleva) { const o = H.pesos[S.lleva].g, h = pl.char.handR; h.getWorldPosition(hand); o.position.set(hand.x + Math.sin(pl.yaw) * 0.09, hand.y - 0.02, hand.z + Math.cos(pl.yaw) * 0.09); o.rotation.set(0, pl.yaw + PI / 2, 0); }
  };
  tick(g, 'scales', dt => {
    S.pinta(dt); if (S.ok) return; S.t += dt; if (S.dicho || S.t < 1.5) return; S.dicho = true; if (S.suma === WANT) { S.ok = true; label(); return; }
    if (S.suma > WANT) { S.malos++; aside(g, 'balanza_mas'); } else if (S.pan.length > 1 || S.malos === 0) { S.malos += S.pan.length > 1 ? 1 : 0; aside(g, 'balanza_menos'); }
    if (S.malos >= 2 && !S.pan.includes('zapatilla') && S.lleva !== 'zapatilla' && !S.salta) { S.salta = true; const q = H.pesos.zapatilla; g.wait(1.6).then(() => tween(g, 0.9, u => { if (S.lleva === 'zapatilla' || S.pan.includes('zapatilla')) return; q.g.position.y = q.at[1] + 0.09 * Math.abs(Math.sin(u * PI * 2)) * (1 - u * 0.5); })).then(() => { if (S.lleva !== 'zapatilla') g.sfx('step_wood', V(...q.at), { vol: 1 }); S.salta = false; }).catch(() => {}); }
  });
  S.todo = () => { S.pan = ['pan', 'misal', 'zapatilla']; S.suma = WANT; S.a = 0; S.va = 0; S.ok = true; label(); S.pinta(0); };
  return S;
}

// ---------- the sacristy ----------
const abre = (g, on = true) => { const t = g.world.handles.arca.getObjectByName('tapa'); if (on === true) t.rotation.x = -1.75; return t; };
const libro = (g, page) => { const o = g.world.handles.atril, b = o.getObjectByName('libro'); if (b) b.visible = !!page; if (page) (o.userData.open ?? o.children[0]?.userData.open)?.(page); };
const papel = (g, n, who = null) => { const o = g.world.handles.fe, f = o.userData.write ?? o.children[0]?.userData.write; o.visible = n >= 0; if (n >= 0) f?.(n, who); };
async function cerradura(g, o) {
  g.player.setPose('kneel'); g.player.faceTo = 0; let ok = false; while (!ok) { ok = await g.lockpick(o); if (!ok) { g.player.setPose(null); await g.use('otravez', { at: 'arcaPie', label: 'Probar otra vez', r: 2.2 }); g.player.setPose('kneel'); } }
}
/** Everything as it stands once the scales are level. */
function sacristia(g) { const R = romana(g); R.todo(); g.door('sacristia').open(true); g.despawn('farol7', 'benitez'); }

export default {
  title: 'La Caridad', sub: 'Hospital de la Santa Caridad · la víspera', district: 'caridad', music: 'caridad', start: 'andas',
  caught: { familiar: 'Detenía rezando. Agravante: con los ojos abiertos.' },

  setup(g) {
    suelta?.(); const w = g.world, H = w.handles, pl = g.player; pl.film = null; pl.hiddenFrom = null; CAM ??= w.points.camCortejo.clone(); w.points.camCortejo.copy(CAM);
    focus(g); carryLanterns(g); libro(g, null); papel(g, -1); H.balanza.getObjectByName('cruz').rotation.z = 0.3; for (const p of ['plato1', 'plato2']) H.balanza.getObjectByName(p).rotation.z = -0.3;
    g.loop('fountain#1', true, V(16.6, 1, 22.45)); g.loop('fountain#2', true, V(16.6, 1, 36.7));
  },

  beats: [
    // 1. Four candles, a little bell and a smell of wet clothes
    { id: 'andas', at: 'andas',
      setup(g) { if (!aqui(g, 'andas')) return; g.door('calle').open(true); const S = comitiva(g, 7.4); S.turnos = false; S.top = 0; },
      async run(g) {
        const S = RIDE, w = g.world; S.top = 0.42; tick(g, 'camera of the bier', () => { if (!S.on || S.turnos) return true; S.guia(); });
        await g.cine(async () => { S.plano.techo(); await g.wait(1.2); await g.say('andas', { cam: 'keep' }); }); w.points.camCortejo.copy(CAM); S.turnos = true; S.top = 0.55; S.t = 3; g.release();
      } },

    // 2. They mean well. Down she gets while they pray, and whoever sees her puts her back to bed
    { id: 'bajarse', at: 'andas',
      setup(g) { if (g.resuming && aqui(g, 'bajarse')) { g.door('calle').close(true); comitiva(g, 21); } },
      async run(g) {
        let S = RIDE; const pl = g.player; let bajando = false;
        const baja = async () => { if (bajando || !S.dentro) return; bajando = true; const m = S; g.sfx('step_wood', pl.pos, { vol: 0.5 }); await tween(g, 0.75, q => { m.q = q; }); const p = m.at(0, 0.9, 0), y = Math.atan2(m.f.x, m.f.z) - PI / 2; m.echa(false); suelta?.(); pl.teleport(p, y); pl.setPose(null); bajando = false; };
        const it = g.thing('bajarse', 'andas', 'Bajarse', baja, { r: 3 }); tick(g, 'edge of the bier', () => { if (!S.on) { it.enabled = false; return true; } it.enabled = S.dentro && !bajando; it.pos.copy(S.at(0, 0.3, 0.9)); });
        g.wait(1.2).then(() => aside(g, 'bajarse')).catch(() => {});
        for (;;) {
          g.objective('Bájate sin que se enteren', () => S.at(0, 0.3, 1.5)); await g.until(() => S.fuera, { timeout: 1e9, label: 'off the bier', bot: () => { if (S.reza && S.t < 1.2 && !bajando) baja(); } });
          const m = S; g.objective('Entra en la sala', 'salaPuerta'); const ok = await Promise.race([g.reach('salaPuerta', { r: 1.7 }).then(() => true), g.until(() => m.visto, { timeout: 1e9, label: 'seen' }).then(() => false)]); if (ok) break;
          await g.cine(async () => { g.bark('@facundo', '¡Uy!', 1.2); await g.wait(0.35); await g.fadeOut(0.35); S.veces++; if (S.veces >= 3) S.rezo = 6.2; g.setGoal?.(null); S = S.echa(true); S.fase = 'anda'; S.t = 2; S.reza = false; const v = S.veces; S.plano.techo(); await g.fadeIn(0.35); await g.say('bajarse_visto', { cam: 'keep' }); S.veces = v; }); g.release();
        }
        S.visto = true;   // lets go of the wait above
        // the corner, the candles, and nobody on the bier
        await g.cine(async () => { await g.fadeOut(0.3); S.turnos = false; S.reza = false; S.top = 0.6; for (const id of ['bernardo', 'facundo']) g.actor(id).setPose(null); quien(g, 'purificacion', Object.assign(V(33.45, 0, 27.3), { yaw: PI }), { fixed: true, pose: 'sit' }); quien(g, 'acomodador', 'acomodador', { fixed: true }); quien(g, 'eusebio', 'eusebio', { fixed: true }); espe(g, 'salaPuerta'); S.s = S.C.entrada + S.C.vuelta + 11.2; S.paso(0); g.fadeIn(0.5); await g.say('bajarse_fin', { cam: 'keep' }); });
        S.fin(); irse(g); g.despawn('madeja'); madeja(g, V(20.2, 0, 30.2)); it.enabled = false;
      } },

    // 3. Noodle soup
    { id: 'sopa', at: 'salaPuerta',
      setup(g) { if (!aqui(g, 'sopa')) return; irse(g); sinAndas(g); sala(g); madeja(g, V(20.2, 0, 30.2)); },
      async run(g) {
        g.objective('Entra en la sala', 'sala'); await g.reach('sala', { r: 1.8 });
        let arriba = () => {}; cue(g, 'cari_sopa', () => { arriba = sienta(g, 'espe', 'asiento'); sienta(g, 'madeja', 'asientoM'); const m = g.actor('madeja'); if (!m.cuenco) m.cuenco = lleva(g, 'madeja', cuenco(), [0.03, 0.9, 0.36]); const tz = cuenco(), pl = g.player, own = pl.char.update; tz.position.set(0.03, 0.9, 0.36); pl.char.root.add(tz); const R = pl.char.root, mia = pl.char.update = (dt, s) => { own(dt, s); mano(R, 'L', [0.08, 0.895, 0.33], [0.8, -0.7, -0.3], 0.35); }, baja = arriba; arriba = () => { baja(); tz.removeFromParent(); if (pl.char.update === mia) pl.char.update = own; }; });
        await g.cine(() => g.say('sopa')); await g.fadeOut(0.25); arriba(); g.player.faceTo = null; g.place(Object.assign(V(33.0, 0, 28.6), { yaw: -PI / 2 })); g.despawn('madeja'); madeja(g, V(34.2, 0, 28.9)); await g.fadeIn(0.4);
      } },

    // 4. The slab, and whoever sweeps it
    { id: 'losa', at: 'asiento',
      setup(g) { if (!aqui(g, 'losa')) return; sinAndas(g); sala(g); madeja(g, V(34.2, 0, 28.9)); manara(g, 'manara'); barre(g); if (g.resuming) g.place(Object.assign(V(33.0, 0, 28.6), { yaw: -PI / 2 })); },
      async run(g) {
        const H = g.world.handles, y0 = H.losa.position.y; g.objective('Pisa la lápida', 'losa'); await g.reach('losa', { r: 0.95 });
        g.sfx('stone_move', 'losa', { vol: 0.4 }); tween(g, 0.5, q => { H.losa.position.y = y0 - 0.014 * sst(q); }).catch(() => {}); H.losa.rotation.z = 0.004;
        cue(g, 'cari_golpes', () => { ortiz(g, 'ortizF', { move: true }).face(PI / 2); for (const [id, x, z] of [['benitez', -2.5, 6.3], ['farol7', -2.9, 8.4]]) (id === 'benitez' ? benitez : (g, at) => g.spawn('farol7', 'familiar', at, { seed: 16, name: 'Familiar' }))(g, Object.assign(V(x, 0, z), { yaw: PI / 2 })); for (let i = 0; i < 3; i++) g.wait(i * 0.55).then(() => g.sfx('crate', 'puertaIglesia', { vol: 0.9 })).catch(() => {}); });
        cue(g, 'cari_entran', () => { g.door('iglesia').open(false); const b = g.actor('benitez'), f = g.actor('farol7'); b.teleport(V(-0.9, 0, 6.6), PI / 2); f.teleport(V(-1.9, 0, 7.3), PI / 2); b.walkTo(V(4.6, 0, 6.3), { speed: 1.5, wait: false }); f.walkTo(V(4.0, 0, 7.6), { speed: 1.4, wait: false }); });
        await g.cine(async () => { const p = g.pt('losa'); g.player.teleport(p, 0.9); await g.say('manara1'); await g.say('manara2'); }); g.door('iglesia').close(true); g.actor('ortiz')?.hide(true);
      } },

    // 5. In the twinkling of an eye
    { id: 'ictu', at: 'losaPaso',
      setup(g) { if (!aqui(g, 'ictu')) return; sinAndas(g); sala(g); madeja(g, V(27.6, 0, 17.6)); manara(g, 'manara'); g.actor('manara').barre = false; g.despawn('benitez', 'farol7', 'ortiz'); this.L = velas(g); },
      async run(g) {
        const L = this.L, pl = g.player; g.objective('Entra en la iglesia', 'nave'); await g.reach('nave', { r: 1.3 }); g.music('sigilo');
        cue(g, 'cari_vela', () => { L.pon(false); });
        await g.cine(async () => { put(g, 'manara', Object.assign(V(27.75, 0, 12.0), { yaw: -PI * 0.6 })); put(g, 'madeja', Object.assign(V(27.0, 0, 10.6), { yaw: -PI / 2 })); await g.say('ictu'); });
        L.pon(true); L.ciclo = true; put(g, 'manara', 'manara'); barre(g); const m = g.actor('madeja'); m.follow(pl, FOLLOW); ronda(g); g.safe(!!g.bot); const R = rezar(g); let nt = g.time + 6, visto = false, on = true;
        tick(g, 'rounds', () => { if (!on) return true; if (g.time > nt && !g.eng.story.live) { nt = g.time + 15; aside(g, 'ictu_ronda'); } const c = g.actors.enemies.some(e => e.fsm.in('chase')); if (c && !visto) aside(g, 'ictu_visto'); visto = c; });
        g.objective('Cruza la iglesia cuando se apaguen las velas', 'pintores'); await g.reach('pintores', { r: 1.9 }); on = false; L.ciclo = false; L.pon(true); R.fin();
      } },

    // 6. Two gentlemen before a picture of worms
    { id: 'pintores', at: 'pintores',
      setup(g) { if (!aqui(g, 'pintores')) return; sinAndas(g); pintores(g); madeja(g, V(6.8, 0, 8.4)); if (g.resuming) { sala(g); manara(g, 'manara'); barre(g); ronda(g); for (const e of g.actors.enemies) e.setPassive(true); } },      // the scene begins with a truce: nobody is caught while it loads
      async run(g) {
        cue(g, 'cari_salen', () => { g.door('iglesia').open(false); const o = [['benitez', V(4.2, 0, 6.4)], ['farol7', V(5.4, 0, 7.5)]]; for (const [id, p] of o) { const e = g.actor(id); if (!e) continue; e.setPassive?.(true); e.teleport(p, -PI / 2); e.walkTo(V(-3.4, 0, p.z + 0.3), { speed: 1.5, wait: false }); } });
        await truce(g, () => g.cine(async () => { for (const e of g.actors.enemies) { e.setPassive(true); if (e.pos.distanceTo(g.pt('pintores')) < 9) e.teleport(g.pt('ronda1')); } espe(g, 'pintores'); put(g, 'madeja', Object.assign(V(6.7, 0, 9.9), { yaw: -0.6 })); await g.say('pintores'); }));
        g.despawn('benitez', 'farol7'); g.door('iglesia').close(true); g.player.faceTo = null; g.actor('madeja').follow(g.player, FOLLOW);
      } },

    // 7. Ni más ni menos
    { id: 'balanza', at: 'balanzaPie',
      setup(g) { if (!aqui(g, 'balanza')) return; sinAndas(g); pintores(g); madeja(g, V(6.8, 0, 8.4)); if (g.resuming) { sala(g); manara(g, 'manara'); barre(g); } g.despawn('benitez', 'farol7'); },
      async run(g) {
        const R = romana(g), H = g.world.handles; g.objective('Pon la balanza derecha', 'balanza');
        if (g.bot) for (const k of ['pan', 'misal', 'zapatilla']) { await g.reach('peso_' + k, { r: 1.0, marker: false }); R.coge(k); await g.reach('balanzaPie', { r: 1.0, marker: false }); R.pone(); }
        await g.until(() => R.ok, { timeout: 1e9, label: 'scales' }); g.objective(null);
        await g.cine(async () => { espe(g, 'balanzaPie'); g.player.faceTo = Math.atan2(H.balanza.position.x - g.player.pos.x, H.balanza.position.z - g.player.pos.z); await g.say('balanza_bien'); g.shot('camPuertaS', 'puertaS', { fov: 40, move: [0.05, 0, 0.02] }); await g.wait(0.5); g.door('sacristia').open(false); g.sfx('gate_creak', 'puertaS'); await g.wait(2.2); });
        g.player.faceTo = null;
      } },

    // 8. Three locks, each of its own father and mother
    { id: 'arca3', at: 'balanzaPie',
      setup(g) { if (!aqui(g, 'arca3')) return; sinAndas(g); if (g.resuming) { sala(g); sacristia(g); pintores(g); } madeja(g, V(6.8, 0, 8.4)); manara(g, 'manaraS'); g.actor('manara').barre = false; g.actor('manara').teleport(g.pt('manaraS')); },
      async run(g) {
        g.objective('Abre el arca', 'arcaPie'); await g.reach('arcaPie', { r: 1.5 }); const m = g.actor('madeja');
        await g.cine(async () => { espe(g, 'arcaPie'); put(g, 'madeja', 'arcaMadeja'); await g.say('arca'); });
        await cerradura(g, { pins: 3, kind: 'hierro', title: 'La de la sopa', id: 'ch08b/sopa' }); await aside(g, 'arca_1');
        await cerradura(g, { pins: 4, kind: 'bronce', title: 'La de la campanilla', id: 'ch08b/campanilla' }); await aside(g, 'arca_2');
        await cerradura(g, { pins: 4, kind: 'plata', notes: true, title: 'La que tiraron al río', id: 'ch08b/rio' });
        await g.cine(async () => { await g.say('arca_3'); g.shot('camArca', 'arcaF', { fov: 40, move: [0.05, 0.02, 0.03] }); g.player.setPose(null); g.sfx('door_creak', 'arca'); const t = abre(g, null), x0 = t.rotation.x; await tween(g, 1.3, q => { t.rotation.x = lerp(x0, -1.75, sst(q)); }); await g.wait(0.9); await g.fadeOut(0.4); });
        g.player.faceTo = null; m.stop();
      } },

    // 9. The book of those who arrive
    { id: 'libro_c', at: 'libro',
      setup(g) { if (!aqui(g, 'libro_c')) return; sinAndas(g); if (g.resuming) { sacristia(g); pintores(g); } abre(g); libro(g, 'PE'); madeja(g, 'madejaL', false); manara(g, 'manaraL'); },
      async run(g) {
        g.objective('Mira el libro', 'libro'); espe(g, 'libro'); put(g, 'madeja', 'madejaL'); put(g, 'manara', 'manaraL'); cue(g, 'cari_pag', n => libro(g, n === 2 ? 'B' : 'S'));
        await g.cine(async () => { g.shot('camLibro', 'pagina', { fov: 44, move: [-0.03, 0, 0.02] }); await g.fadeIn(0.5); await g.say('libro', { cam: 'keep' }); await g.fadeOut(0.4); });
      } },

    // 10. The worst man in the world certifies
    { id: 'fe', at: 'feEspe',
      setup(g) { if (!aqui(g, 'fe')) return; sinAndas(g); if (g.resuming) { sacristia(g); abre(g); libro(g, 'S'); } papel(g, 0); pintores(g); madeja(g, 'feMadeja', false); manara(g, 'manaraM'); quien(g, 'eusebio', 'sacristia', { fixed: true, hidden: true }); },
      async run(g) {
        g.objective(null); espe(g, 'feEspe'); put(g, 'madeja', 'feMadeja'); put(g, 'manara', 'manaraM'); put(g, 'murillo', 'feMurillo'); put(g, 'valdesleal', 'feValdes'); const H = g.world.handles, pluma = H.pluma, p0 = pluma.position.clone(), r0 = pluma.rotation.clone(); let escribe = 0;
        tick(g, 'quill', () => { if (escribe < 0) return true; if (!escribe) return; const u = (g.time - escribe) / 5; if (u > 1) { escribe = 0; pluma.position.copy(p0); pluma.rotation.copy(r0); return; } const f = H.fe.position; pluma.position.set(f.x - 0.09 + 0.18 * ((u * 6) % 1), f.y + 0.012 + 0.004 * Math.abs(Math.sin(g.time * 17)), f.z - 0.1 + 0.03 * Math.floor(u * 6)); pluma.rotation.set(-0.5, 0.4, 0.5); });
        cue(g, 'cari_fe', n => { if (n === 4 || n === 5) { papel(g, n); escribe = g.time; } else if (n === 6 || n === 7) papel(g, 5, n === 6 ? 'murillo' : 'valdes'); else if (n === 9) { papel(g, -1); escribe = 0; pluma.position.copy(p0); pluma.rotation.copy(r0); const e = g.actor('eusebio'); e.hide(false); e.teleport(g.pt('eusebioS')); } });
        await g.cine(async () => { g.shot('camFe', '@manara', { fov: 44 }); await g.fadeIn(0.5); await g.say('fe', { cam: 'keep' }); }); escribe = -1; g.player.faceTo = null;
      } },

    // 11. Night, roses, and the way of the watering
    { id: 'rosales', at: 'feEspe',
      setup(g) { if (!aqui(g, 'rosales')) return; sinAndas(g); if (g.resuming) { sala(g); sacristia(g); abre(g); libro(g, 'S'); papel(g, -1); quien(g, 'eusebio', 'eusebioS', { fixed: true }); } pintores(g); madeja(g, 'feMadeja', false); manara(g, 'manaraM'); if (g.resuming) { put(g, 'murillo', 'feMurillo'); put(g, 'valdesleal', 'feValdes'); } ortiz(g, 'ortizF', { move: true, hidden: false }); benitez(g, Object.assign(V(-2.5, 0, 6.3), { yaw: PI / 2 })); quien(g, 'facundo', 'olla', { fixed: true }); g.actor('facundo').hide(false); },
      async run(g) {
        const H = g.world.handles, pl = g.player; g.music('mendigos');
        cue(g, 'cari_ortiz', () => { sienta(g, 'ortiz', 'asiento'); const o = g.actor('ortiz'); if (!o.cuenco) o.cuenco = lleva(g, 'ortiz', cuenco(), [-0.04, 0.9, 0.37], 'R'); o.noLamp = true; put(g, 'benitez', Object.assign(V(36.1, 0, 27.0), { yaw: -PI / 2 })); g.actor('madeja').film = null; });
        cue(g, 'cari_losa', () => { const t = H.tapa, x0 = t.rotation.x; g.sfx('stone_move', 'losaCano'); tween(g, 2.2, q => { t.rotation.x = lerp(x0, -1.9, sst(q)); }).catch(() => {}); });
        await g.cine(async () => { g.actor('ortiz').face(PI / 2); g.actor('benitez').face(PI / 2); await g.say('ortiz_llama'); }); pl.faceTo = null;
        g.door('jardin').open(false); const m = g.actor('manara'), j = g.actor('madeja'); m.walkTo(g.pt('manaraR'), { speed: 2.4, wait: false }); j.follow(pl, FOLLOW);
        g.objective('Sal por los rosales', 'losaPie'); await g.reach('jardin', { r: 1.6, marker: false }); await g.reach('losaPie', { r: 1.7 });
        await g.cine(async () => { put(g, 'manara', 'manaraR'); put(g, 'madeja', 'madejaR'); espe(g, 'losaPie'); await g.say('rosales'); }); pl.faceTo = null;
        await g.use('bajar', { at: 'losaCano', label: 'Bajar', r: 2.6, from: 'losaPie' });
        await g.cine(async () => { await g.fadeOut(0.6); g.despawn('manara'); g.loop('drips', true, 'canoMedio'); g.loop('river', true, V(62, -4.2, 8.1)); g.place('canoIn'); put(g, 'madeja', V(50.7, -4, 9.3)); g.release(); await g.fadeIn(0.8); });
        g.actor('madeja').follow(pl, FOLLOW); g.objective('Sigue el caño', 'canoFin'); aside(g, 'caneria'); await g.reach('canoFin', { r: 1.6 });
        await g.cine(async () => { g.shot('camCano', '@player', { fov: 44, move: [0.06, 0, 0] }); await g.wait(1.6); await g.fadeOut(1.4); g.loop('river', false); g.loop('drips', false); });
      } },
  ],
};
