// Sitting down on the steps with the plate on your knees, and eating it: the arms are moved here (two bones to a point), on top of whatever the body is doing.
import * as THREE from 'three';
import { plato } from './modelos.js';
import { liso, B as Caja, copa, lathe, percha } from './kit.js';
import { COMIDA } from './catalogo.js';
import { clamp, damp } from '../core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _w = new THREE.Quaternion(), _a = V(), _b = V(), _c = V();
function huesos(root) { const B = {}; root.traverse(o => { const m = /^(?:Bip01[_ ])?(?:([LR])[_ ])?(UpperArm|Forearm|Hand|Thigh|Calf|Head|Finger[0-4][12]?)$/.exec(o.name); if (m) B[(m[1] ?? '') + m[2]] ??= o; }); return B; }
/** Turn bone so that what now points along from points along to (both in the world). */
function swing(bone, from, to, w = 1) { _q.setFromUnitVectors(from.normalize(), to.normalize()); if (w < 1) _q.slerp(_p.identity(), 1 - w); bone.getWorldQuaternion(_w); _w.premultiply(_q); bone.parent.getWorldQuaternion(_p).invert(); bone.quaternion.copy(_p.multiply(_w)); bone.updateWorldMatrix(false, true); }
/** The hand of side s to the point T, the elbow falling towards pole. */
export function brazo(B, s, T, pole, w = 1) {
  const u = B[s + 'UpperArm'], f = B[s + 'Forearm'], h = B[s + 'Hand']; if (!u || !f || !h) return; u.updateWorldMatrix(true, true);
  const A = u.getWorldPosition(V()), E = f.getWorldPosition(V()), H = h.getWorldPosition(V()), a = A.distanceTo(E), b = E.distanceTo(H), D = T.clone().sub(A), d = clamp(D.length(), 0.08, a + b - 0.004); D.normalize();
  const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), e = A.clone().addScaledVector(D, x).addScaledVector(P, y), t = A.clone().addScaledVector(D, d);
  swing(u, E.sub(A), e.clone().sub(A), w); f.getWorldPosition(_a); h.getWorldPosition(_b); swing(f, _b.sub(_a), t.sub(_a), w);
}
/** Close a hand (k in radians, more at the tips), on top of what the body does with it. */
const _z = V(0, 0, 1); export function cierra(B, s, k) { for (let i = 0; i < 5; i++) for (const j of ['', '1', '2']) { const b = B[`${s}Finger${i}${j}`]; if (b && (i || j)) b.quaternion.multiply(_q.setFromAxisAngle(_z, i ? k * (j ? 1.2 : 0.9) : k * 0.55)); } }
/** The breath of something hot: a few soft wisps that climb and thin out. */
let WISP; class Vaho {
  constructor(root, n = 7) { WISP ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,250,240,.5)'); g.addColorStop(0.4, 'rgba(255,250,240,.18)'); g.addColorStop(1, 'rgba(255,250,240,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    this.root = root; this.l = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: WISP, transparent: true, depthWrite: false, opacity: 0 })); s.t = i / n; s.a = i * 2.4; root.add(s); return s; }); }
  paso(dt, p, k) { for (const s of this.l) { s.t += dt * 0.55; if (s.t > 1) { s.t -= 1; s.a = Math.random() * 6.28; } const t = s.t, r = 0.035 + 0.02 * t; s.position.set(p.x + Math.cos(s.a + t * 1.6) * r, p.y + 0.02 + t * 0.2, p.z + Math.sin(s.a + t * 1.6) * r); s.scale.setScalar(0.05 + t * 0.11); s.material.rotation = s.a + t; s.material.opacity = k * 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.05)); } }
  quita() { for (const s of this.l) { s.removeFromParent(); s.material.dispose(); } }
}
function tenedor() { const g = new THREE.Group(), m = liso(0xc9ccd0, 0.25, 1); const put = (geo, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); }; put(new THREE.BoxGeometry(0.007, 0.105, 0.0022), 0, 0.112, 0); put(new THREE.BoxGeometry(0.012, 0.05, 0.0024), 0, 0.176, 0); put(new THREE.BoxGeometry(0.021, 0.022, 0.0018), 0, 0.05, 0.001, 0.1); for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(0.0026, 0.04, 0.0018), -0.0085 + i * 0.00567, 0.021, 0.001, 0.05); return g; }   // the points at the origin, the handle along +y

/** A glass of something, with as many levels as sips; it stands on a little plate. */
function vaso(M, kind, n) {
  const g = new THREE.Group(), add = (o, a, b, roll) => { g.add(o); o.traverse(q => { if (q.isMesh) q.castShadow = !q.material.transparent; }); parts.push({ o, a, b, roll }); }, parts = [];
  { const b = new Caja(M); b.put(liso(0xf2eee2, 0.2), lathe([[0, 0], [0.036, 0], [0.056, 0.008], [0.054, 0.0105], [0.034, 0.004], [0, 0.004]], 20)); add(b.group(), 0, 9, false); } for (let i = 0; i <= n; i++) { const b = new Caja(M); copa(b, kind, 0, 0.004, 0, i < n ? 1 - i * 0.92 / n : 0); add(b.group(), i, i === n ? 99 : i + 1, true); }
  g.parts = parts; g.bite = k => { for (const p of parts) p.o.visible = k >= p.a && k < p.b; }; g.bite(0); return g;
}
export class Comensal {
  constructor(eng) { this.eng = eng; this.on = false; }
  /** seat: { p: feet, yaw }. Resolves when the plate is empty. ask(): true when the player wants the next bite. */
  async come(g, id, seat, T) {
    const eng = this.eng, pl = eng.player, ui = eng.ui, D = COMIDA[id]; if (!D) return false; const P = D.vaso ? vaso(eng.world.M, D.vaso, D.bites.length) : plato(D.model ?? id); if (!P) return false; this.D = D; this.alto = D.vaso ? (D.vaso === 'cana' ? 0.117 : 0.167) : D.labio ?? D.alto ?? 0; this.how = null; this.dePie = !!seat.pie;
    const f = V(Math.sin(seat.yaw), 0, Math.cos(seat.yaw)), r = V(-f.z, 0, f.x);   // r: her right hand's side
    this.B = huesos(pl.char.root); this.P = P; this.f = f; this.r = r; this.k = 0; this.tip = V(); this.want = V(); this.dir = V(0, 1, 0); this.mode = 'rest'; this.w = 0; this.t = 0; this.chew = 0; this.lap = null; this.steam = D.hot ? 1 : 0; this.hold = false;
    const fork = this.fork = /f/.test(D.bites) ? tenedor() : null, bit = this.bit = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0095, 1), liso(D.col ?? 0x8a5a2a, 0.35)); bit.scale.set(1.2, 0.8, 1); bit.visible = false; if (fork) { fork.add(bit); bit.position.y = 0.008; eng.world.root.add(fork); fork.visible = false; }
    this.vaho = D.hot ? new Vaho(eng.world.root) : null; this.vk = 0; if (D.labio) this.loza(P); eng.world.root.add(P); P.visible = false; P.rotation.y = seat.yaw + Math.PI + (D.turn ?? 0); if (D.alto) { const q = new Caja(eng.world.M); percha(q); const o = q.group(); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); P.add(o); } this.on = true;
    try {
      await g.wait(0.75); this.lap = seat.m ? seat.m.clone() : seat.pie ? pl.pos.clone().addScaledVector(f, 0.33).setY(pl.pos.y + 1.1) : this.regazo(); this.enMesa = !!seat.m; const L = this.lap, at = (a, b, c) => L.clone().addScaledVector(r, a).addScaledVector(f, b).setY(L.y + c);
      ui.bark?.(() => T.voz ?? pl.head, D.grito, 2.6); g.sfx?.('pickup', null, { vol: 0.3 }); await g.wait(eng.fast ? 0.1 : 1.1);
      g.shot(at(0.06, 0.3, 0.3), at(0, 0.0, 0.0), { fov: 34, move: [-f.x * 0.012 - r.x * 0.02, -0.012, -f.z * 0.012 - r.z * 0.02], dur: 4 }); P.visible = true; this.drop = 0.06; g.sfx?.('tile_get', null, { vol: 0.0 }); g.sfx?.('step_tile', null, { vol: 0.5, pitch: 1.5 }); T.cartel(D.n, D.d);
      const beber = D.bites[0] === 's'; await this.turno(g, T, beber ? 'Beber' : 'Hincarle el diente', 4.5); if (fork) fork.visible = true;
      const n = D.bites.length; let side = 1;
      for (let i = 0; i < n; i++) {
        T.cartel(null); if (seat.pie) g.shot(at(1.0 * side, 0.3, 0.42), at(0.02, -0.12, 0.34), { fov: 42, cut: i % 2 === 0, move: [0, -0.01, 0] }); else g.shot(at(0.5 * side, 1.02, 0.5), at(0.02, -0.08, 0.36), { fov: 40, cut: i % 2 === 0, move: [0, -0.01, 0] }); if (i % 2 && !seat.lado) side = -side;   // standing at a bar, from beside: across it there is the keeper's back
        await this.bocao(g, D.bites[i], i); if (i < n - 1) await this.turno(g, T, beber ? (i === n - 2 ? 'Apurarlo' : 'Otro buche') : i === n - 2 ? (D.bites[i] === 'f' ? 'Rebañar' : 'El último') : 'Otro bocao', 2.2);
      }
      this.steam = 0; this.mode = 'rest'; await g.wait(0.5); g.sfx?.('step_tile', null, { vol: 0.35, pitch: 1.7 }); return true;
    } finally { this.on = false; T.boton = null; T.cartel(null); P.removeFromParent(); fork?.removeFromParent(); this.trozo?.removeFromParent(); this.trozo = null; this.vaho?.quita(); this.vaho = null; this.P = this.fork = null; }
  }
  /** Where a plate sits on her knees. */
  regazo() { const B = this.B, q = n => B[n].getWorldPosition(V()); const t = q('RThigh').add(q('LThigh')).multiplyScalar(0.5), c = q('RCalf').add(q('LCalf')).multiplyScalar(0.5); const o = t.clone().lerp(c, 0.7); o.y = Math.max(t.y * 0.3 + c.y * 0.7, c.y) + 0.1; return o; }
  async turno(g, T, label, sec) { if (this.eng.fast) return g.wait(0.2); T.boton = label; T.pulsao = false; await g.until(() => T.pulsao, { timeout: sec, label: 'comer' }); T.boton = null; }
  async bocao(g, how, i) {
    const D = this.D, eng = this.eng, L = this.lap, spot = (a, b, c = 0.012) => L.clone().addScaledVector(this.r, a).addScaledVector(this.f, b).setY(L.y + c), foods = [[-0.02, 0.01], [0.03, 0.02], [-0.025, -0.03], [0.03, -0.025]][i % 4];
    const to = async (mode, sec) => { this.mode = mode; this.from = this.tip.clone(); this.t = 0; this.dur = eng.fast ? 0.1 : sec; await g.wait(this.dur); };
    this.food = how === 'h' ? spot(0.0, 0.01, 0.03) : how === 's' ? spot(0, D.vaso ? 0 : 0.0, this.alto) : how === 'p' ? spot(D.alto ? 0 : foods[0], D.alto ? 0 : foods[1], D.alto ? D.alto + 0.008 : 0.028) : spot(foods[0], foods[1]); this.how = how;
    await to('go', 0.55); if (how === 'f') { this.bit.visible = true; this.P.bite(this.k + 1); this.k++; } if (how === 'h' || how === 's') this.hold = true; if (how === 'p') { this.trozo ??= this.eng.world.root.add(this.bit2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0105, 1), liso(D.col ?? 0x8a5a2a, 0.5))) && this.bit2; this.trozo.scale.set(...(D.trozo ?? [1, 1, 1])); this.trozo.visible = true; this.k++; this.P.bite(this.k); } g.sfx?.(how === 'h' ? 'step_sand' : 'step_tile', null, { vol: 0.16, pitch: 1.8 });
    await to('mouth', 0.75); if (how === 's') { this.k++; this.P.bite(this.k); g.sfx?.('step_water', null, { vol: 0.14, pitch: 1.9 }); await g.wait(eng.fast ? 0.1 : 0.45); } else g.sfx?.('step_sand', null, { vol: how === 'f' ? 0.22 : 0.5, pitch: 1.25 }); this.bit.visible = false; if (this.trozo) this.trozo.visible = false; if (how === 'h') { this.k++; this.P.bite(this.k); } if (how === 'h' || how === 'p') { const m = this.boca(); eng.fx.burst(m, { n: how === 'h' ? 7 : 3, color: 0xd9a45a, speed: 0.5, life: 0.5, size: 0.008, gravity: 4, up: 0.2 }); } this.chew = how === 's' ? 0 : 1.5;
    await g.wait(0.22); await to('back', 0.6); if (how === 'h' || how === 's') { this.hold = false; for (const p of this.P.parts) if (p.roll) { p.o.position.set(0, 0, 0); p.o.quaternion.identity(); } } this.mode = 'rest';
  }
  /** The baked shade under a cup and in its saucer is black, and shows as soon as the cup goes up: a china disc over each. The coffee itself was drawn face down: discs too. */
  loza(P) { const m = liso(0xf3f0e6, 0.2); for (const p of P.parts) if (p.roll && p.b < 9) { const g = p.o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { max } = g.boundingBox; p.o.geometry = new THREE.CircleGeometry(max.x, 32).rotateX(-Math.PI / 2).translate(0, max.y - 0.001, 0); p.o.material = liso(0x7c4a26, 0.2); } for (const [y, s, roll] of [[0.0054, -1, false], [0.0048, 1, true]]) { const o = new THREE.Mesh(new THREE.CircleGeometry(0.021, 24).rotateX(s * Math.PI / 2).translate(0, y, 0), m); o.receiveShadow = true; P.add(o); P.parts.push({ o, a: 0, b: 9, roll }); } }
  /** The mouth once the head has bent: a rim has to meet the lips, a fork may stop short. */
  labios() { const h = this.eng.player.char.head, M = this.boca(); if (!h?.isObject3D) return M; const c = h.getWorldPosition(V()); return M.sub(c).applyAxisAngle(this.r.clone().negate(), (this.nod ?? 0) * this.w).add(c); }
  boca() { const h = this.eng.player.char.head; return h?.isObject3D ? h.localToWorld(V(0, -0.068, 0.098)) : this.eng.player.head; }
  /** Every frame, after the body has moved. */
  paso(dt) {
    if (!this.on || !this.B) return; const eng = this.eng, { f, r } = this; this.B.RHand.updateWorldMatrix(true, false); this.w = damp(this.w, this.lap ? 1 : 0, 7, dt);
    if (!this.lap) return; const L = this.lap, P = this.P; this.drop = damp(this.drop ?? 0, 0, 14, dt); P.position.copy(L).setY(L.y + this.drop);
    const plate = this.D.alto && !this.enMesa ? L.clone().addScaledVector(r, -0.085).addScaledVector(f, -0.03).setY(L.y + 0.035) : L.clone().addScaledVector(r, -0.15).addScaledVector(f, -0.015).setY(L.y + (this.enMesa ? 0.02 : -0.03)); brazo(this.B, 'L', plate, V(-r.x * 0.9, -0.8, -r.z * 0.9).addScaledVector(f, -0.35), this.w);
    // the right hand: at rest by the rim; at the food; at the mouth
    const rest = L.clone().addScaledVector(r, 0.15).addScaledVector(f, 0.0).setY(L.y + 0.05 + (this.D.alto && !this.enMesa ? 0.03 : 0)), M = this.how === 's' ? this.labios() : this.boca(), D0 = V(r.x * 0.45, 0.86, r.z * 0.45).addScaledVector(f, -0.28).normalize(), D1 = V(r.x * 0.62, -0.42, r.z * 0.62).addScaledVector(f, 0.66).normalize(); let tip = rest, dir = D0;
    if (this.mode !== 'rest') { this.t += dt; const k = S(this.t / this.dur), arc = Math.sin(k * Math.PI); const [a, b, da, db] = this.mode === 'go' ? [this.from, this.food, this.lastDir ?? D0, D0] : this.mode === 'mouth' ? [this.food, M, D0, D1] : [M, this.how === 'h' || this.how === 's' ? this.food : rest, D1, D0]; tip = a.clone().lerp(b, k).addScaledVector(f, arc * 0.05); tip.y += this.mode === 'go' ? arc * 0.05 : arc * 0.01; dir = da.clone().lerp(db, k).normalize(); }
    else { tip = this.tip.lengthSq() ? this.tip.clone().lerp(rest, 1 - Math.exp(-8 * dt)) : rest; dir = this.dir.clone().lerp(D0, 1 - Math.exp(-8 * dt)).normalize(); }
    this.tip.copy(tip); this.dir.copy(dir); this.lastDir = dir.clone(); const grip = this.how === 'f' || (!this.how && this.fork) ? 0.215 : 0.085; brazo(this.B, 'R', this.how === 's' && this.hold ? tip.clone().addScaledVector(r, 0.075).addScaledVector(f, 0.03).setY(tip.y - Math.min(0.075, this.alto * 0.5)) : tip.clone().addScaledVector(dir, grip), V(r.x, -0.75, r.z).addScaledVector(f, -0.4), this.w);
    if (this.fork) { this.fork.position.copy(tip); _w.setFromUnitVectors(_c.set(0, 1, 0), dir); this.fork.quaternion.copy(_w); }
    if (this.trozo?.visible) this.trozo.position.copy(tip); const beb = this.how === 's';
    if (this.hold) { const o = V(0, beb ? this.alto : 0.03, beb ? this.D.labio ? 0.036 : 0.03 : 0), q = P.getWorldQuaternion(new THREE.Quaternion()).invert(), up = S(this.mode === 'mouth' ? this.t / this.dur : this.mode === 'back' ? 1 - this.t / this.dur : this.mode === 'go' ? 0 : 1); for (const p of P.parts) if (p.roll) { const d = tip.clone().sub(P.position).applyQuaternion(q).sub(o); p.o.quaternion.setFromEuler(new THREE.Euler((beb ? 0.5 + 0.18 * this.k : 0.55) * up, (beb ? 0 : 0.5) * up, 0)); p.o.position.copy(d).add(o).sub(o.clone().applyQuaternion(p.o.quaternion)); } }
    // the head comes to meet the food, then chews
    const H = this.B.Head; if (H) { const near = this.mode === 'mouth' ? S(this.t / this.dur) : this.mode === 'back' ? 1 - S(this.t / this.dur * 2) : 0; this.nod = damp(this.nod ?? 0, 0.16 + 0.1 * near, 6, dt); this.chew = Math.max(0, this.chew - dt); const ax = r.clone().multiplyScalar(-1), a = this.nod * this.w + (this.chew > 0 && this.mode !== 'mouth' ? 0.018 * Math.sin(this.chew * 17) : 0); H.getWorldQuaternion(_w); _w.premultiply(_q.setFromAxisAngle(ax, a)); H.parent.getWorldQuaternion(_p).invert(); H.quaternion.copy(_p.multiply(_w)); }
    this.vk = damp(this.vk ?? 0, this.steam && P.visible ? 1 : 0, 2.5, dt); this.vaho?.paso(dt, L, this.vk);
    cierra(this.B, 'R', (this.fork?.visible ? 0.8 : this.hold ? 0.55 : 0.25) * this.w); cierra(this.B, 'L', 0.3 * this.w);
  }
}
