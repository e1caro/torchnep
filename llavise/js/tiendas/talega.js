// The bag: what was bought and is still carried. A page of the journal (keyboard, touch and gamepad go through the panels of ui.js), the B key as a short cut,
// and what each thing does when it is used: the smoke of the incense, the castanets that sound across the street, the sprig that turns an arrest away.
import * as THREE from 'three';
import { Q, clamp } from '../core.js';
import { COSAS } from './catalogo.js';
import { foto, carga, plato } from './modelos.js';
import { cuantas } from './perras.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
let PUFF; const puff = () => PUFF ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 * Math.sqrt(i / 26), X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, R = 20 + (i * 7) % 13, g = x.createRadialGradient(X, Y, 1, X, Y, R); g.addColorStop(0, 'rgba(255,252,246,.13)'); g.addColorStop(1, 'rgba(255,252,246,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
const TIPO = { usa: 'Se usa una vez', siempre: 'Se usa y descansa', lleva: 'Lo llevas', come: 'Se come', guarda: 'Recuerdo' };

export class Talega {
  constructor(T) { this.T = T; this.eng = T.eng; this.nube = null; this.frio = {}; }
  get bag() { return this.T.st.bag; }
  tiene(id) { return (this.eng.game.state?.tiendas?.bag?.[id] ?? 0) > 0; }
  mete(id, n = 1) { const D = COSAS[id]; if (!D) return false; const had = this.bag[id] ?? 0; if (had >= D.max) return false; this.bag[id] = Math.min(D.max, had + n); this.T.st.visto ??= {}; this.T.st.visto[id] = 1; this.g?.codex?.(D.codex ?? id); return true; }
  saca(id) { if ((this.bag[id] = (this.bag[id] ?? 0) - 1) <= 0) delete this.bag[id]; }

  // ---------- the page ----------
  /** back: called when the page is closed because something was used. */
  abre(afuera = null) {
    const ui = this.eng.ui, p = ui._panel('Talega', 'Lo que has comprao y todavía llevas', 'td tl'), list = el('div', 'shop-list tl-list'), foot = el('div', 'p-foot'), close = () => ui._pop(s), pinta = () => {
      const ks = Object.keys(this.bag).filter(k => COSAS[k]); list.replaceChildren(); if (!ks.length) return void list.append(el('p', 'tl-na', 'Vacía. Hay tiendas por toa la ciudá, arriba y abajo: entra, que mirar no cuesta.'));
      for (const k of ks) {   // a line of the shop panel, so that it looks and moves as they do; what cannot be used is only looked at
        const D = COSAS[k], wait = Math.ceil(this.frio[k] ?? 0), act = D.hace && this.eng.game.chapter, b = ui._btn('item' + (act ? wait > 0 ? ' poor' : '' : ' owned'), null, () => { if (!act) return ui._sfx('ui_ok'); if ((this.frio[k] ?? 0) > 0) return ui._sfx('lock_slip'); close(); afuera?.(); this.usa(k); }, { sfx: null }), im = el('img', 'foto'), nm = el('span', 'nm', D.n);
        im.src = foto(k); im.alt = ''; if (this.bag[k] > 1) nm.append(el('i', 'td-n', '×' + this.bag[k])); b.append(im, nm, el('span', 'cost', act ? wait > 0 ? wait + ' s' : D.hace : TIPO[D.tipo]), el('span', 'ds', D.d)); list.append(b); } };
    pinta(); { const q = el('div', 'shop-purse'); q.append(el('span', 'ic az perra'), el('span', '', cuantas(this.T.perras))); p.append(q); } foot.append(ui._btn('btn', 'Volver', close, { sfx: 'ui_back', def: !Object.keys(this.bag).length })); p.append(list, foot); const s = ui._push(p, { pause: true, back: close }); return s;
  }

  // ---------- using ----------
  usa(k) {
    const D = COSAS[k], eng = this.eng, pl = eng.player, ui = eng.ui, T = this.T; if (!D || !this.tiene(k)) return false; const fwd = V(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
    if (D.tipo === 'usa' || D.tipo === 'come') this.saca(k); if (D.frio) this.frio[k] = D.frio;
    if (D.tipo === 'come') { eng.audio?.sfx('step_sand', { vol: 0.5, pitch: 1.25 }); T.efecto(D.ef, k, D.t); }
    else if (k === 'nazareno') this.humo(pl.pos.clone().addScaledVector(fwd, 0.55));
    else if (k === 'castanuelas') { const cam = eng.gfx.camera, d = cam.getWorldDirection(V()).setY(0).normalize(); let at = null; for (const m of [13, 10, 7, 4]) { const p = pl.pos.clone().addScaledVector(d, m), q = eng.nav.closest?.(p, { x: 1.5, y: 2, z: 1.5 }); if (q) { at = V(q.x, q.y, q.z); break; } } at ??= pl.pos.clone().addScaledVector(d, 4); [0, 0.11, 0.2, 0.29, 0.46, 0.55, 0.64, 0.9, 0.98, 1.06, 1.14, 1.36].forEach((t, i) => setTimeout(() => eng.audio?.sfx('step_wood', { pos: at, vol: i % 4 ? 1.3 : 1.9, pitch: i % 4 ? 3.1 : 2.4 }), t * 1000)); eng.actors.noise(at, 15); eng.fx.burst(at.clone().setY(at.y + 1.2), { n: 10, color: 0xffc477, speed: 1.2, life: 0.7, size: 0.03, gravity: 0 }); ui.toast('Suenan allí, en la esquina', { sec: 2.5, sfx: null }); }
    else if (k === 'peineta') T.efecto('recato', k, 150);
    else if (k === 'bucaro') { eng.audio?.sfx('step_water', { vol: 0.5, pitch: 1.5 }); T.efecto('cuerda', k, 120); }
    else if (k === 'alhucema') { const c = pl.pos.clone().setY(pl.pos.y + 1); for (let i = 0; i < 3; i++) eng.fx.burst(c, { n: 16, color: [0x9a86d0, 0xb8a8e0, 0x7f9468][i], speed: 2.6, life: 1.6, size: 0.022, gravity: 0.4, up: 0.8 }); let n = 0; for (const a of eng.actors.list) if (a.enemy && !a.hidden && a.pos.distanceTo(pl.pos) < 17 && !a.fsm.in('chase')) { a.aware = 0; if (!a.fsm.in('patrol') && !a.fsm.in('still')) { a.fsm.changeTo('patrol'); n++; } } ui.toast(n ? 'Huele a limpio. Se les ha olvidao a qué venían.' : 'Huele a limpio. Qué paz.', { sec: 3, sfx: null }); eng.audio?.sfx('wind_gust', { vol: 0.4, pitch: 1.4 }); }
    else if (k === 'farolillo') this.farol(pl.pos.clone().addScaledVector(fwd, 0.9));
    eng.game.save?.(); return true;
  }
  /** The incense figure on the ground, smoking through its hood; inside the cloud nobody sees you. */
  async humo(p) {
    this.apaga(); const eng = this.eng, w = eng.world, gy = eng.phys.groundY(p.x, p.z, p.y + 1, p.y - 2) ?? p.y, g = new THREE.Group(); g.position.set(p.x, gy, p.z); w.root.add(g); const N = Q.level === 'low' ? 18 : Q.level === 'med' ? 28 : 40, l = [];
    for (let i = 0; i < N; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), transparent: true, depthWrite: false, opacity: 0, color: 0xcfc8d8, rotation: i })); s.t0 = i / N * 2.6; s.a = i * 2.4; s.r = 2.3 * Math.sqrt((i + 0.5) / N); s.h = 0.35 + (i * 0.618 % 1) * 1.6; g.add(s); l.push(s); }
    const C = this.nube = { g, l, t: 0, dur: 20, p: g.position, w, prev: null, mine: null }; eng.audio?.sfx('spark', { pos: p, vol: 1 }); eng.audio?.sfx('hiss', { pos: p, vol: 0.35, pitch: 0.7 });
    await carga(['nazareno']); const m = plato('nazareno'); if (m && this.nube === C) { m.scale.setScalar(1.5); m.rotation.y = this.eng.player.yaw + Math.PI; g.add(m); C.luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: 0xff7a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 })); C.luz.scale.setScalar(0.16); C.luz.position.y = 0.2; g.add(C.luz); }
  }
  apaga() { const C = this.nube; if (!C) return; const pl = this.eng.player; if (pl.hiddenFrom === C.mine) pl.hiddenFrom = C.prev; C.g.removeFromParent(); for (const s of C.l) s.material.dispose(); this.nube = null; }
  dentro() { const C = this.nube, p = this.eng.player.pos; return !!C && C.t > 0.9 && C.t < C.dur && Math.hypot(p.x - C.p.x, p.z - C.p.z) < 2.5 && Math.abs(p.y - C.p.y) < 2; }
  farol(p) {
    const eng = this.eng, w = eng.world, gy = eng.phys.groundY(p.x, p.z, p.y + 1, p.y - 2) ?? p.y, up = eng.phys.raycast({ x: p.x, y: gy + 1.6, z: p.z }, { x: p.x, y: gy + 5.5, z: p.z }, { staticOnly: true }), y = Math.min(gy + 2.5, up ? up.point.y - 0.45 : 99), g = new THREE.Group(); g.position.set(p.x, y, p.z); w.root.add(g);
    carga(['farolillo']).then(() => { const m = plato('farolillo'); if (!m) return; for (const q of m.parts) { q.o.material = q.o.material.clone(); q.o.material.emissiveIntensity = 0.9; q.o.material.emissive.set(0xffb070); } m.position.y = -0.2; g.add(m); });
    const top = up ? up.point.y : y + 1.2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, top - y, 5), new THREE.MeshStandardMaterial({ color: 0x2a2018 })); c.position.y = (top - y) / 2; if (up) g.add(c); else { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, y - gy + 0.35, 7), new THREE.MeshStandardMaterial({ color: 0x6a4424, roughness: 0.8 })); s.position.set(0.16, (gy - y + 0.35) / 2, 0); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), s.material); h.position.set(0.08, 0.32, 0); h.rotation.z = Math.PI / 2; g.add(s, h); }
    w.lamps.push({ pos: V(p.x, y - 0.15, p.z), color: 0xff9a52, intensity: 0.8, range: 7, ground: gy }); eng.gfx.setLamps(w.lamps); eng.audio?.sfx('pickup', { vol: 0.5 });
  }

  /** How much of the light that falls on her shows (the shawl, a cold supper). */
  luz() { return (this.tiene('manton') ? 0.93 : 1) * (this.T.tiene('sombra') ? 0.85 : 1); }
  /** Every frame, after the game's own. */
  paso(dt) {
    const eng = this.eng, pl = eng.player, C = this.nube, ef = k => this.T.tiene(k); for (const k in this.frio) if (this.frio[k] > 0) this.frio[k] -= dt;
    if (C) {
      if (C.w !== eng.world) { this.nube = null; if (pl.hiddenFrom === C.mine) pl.hiddenFrom = null; }
      else { C.t += dt; const k = clamp(C.t / 1.6) * clamp((C.dur + 2.5 - C.t) / 3.5); for (const s of C.l) { const u = ((C.t + s.t0) * 0.22) % 1, r = s.r * (0.35 + 0.65 * Math.min(1, C.t / 1.8)), a = s.a + C.t * 0.16; s.position.set(Math.cos(a) * r, s.h * (0.55 + 0.6 * u) + 0.1, Math.sin(a) * r); s.scale.setScalar(1.5 + 1.0 * u); s.material.rotation += dt * 0.15 * (s.a % 2 > 1 ? 1 : -1); s.material.opacity = k * 0.75 * Math.sin(Math.PI * (0.12 + 0.88 * u)); } if (C.luz) C.luz.material.opacity = k * (0.7 + 0.3 * Math.sin(C.t * 9));
        if (!C.mine) C.mine = e => this.dentro() || !!C.prev?.(e); if (pl.hiddenFrom !== C.mine) { C.prev = pl.hiddenFrom; pl.hiddenFrom = C.mine; } if (C.t > C.dur + 2.5) this.apaga(); }
    }
    const keen = ef('recato') ? 0.72 : 1, temple = ef('temple'), lena = ef('lena');
    for (const a of eng.actors.list) if (a.enemy) { const o = a.o; if (o) { a._keen ??= o.keen ?? 1; o.keen = a._keen * keen; } if (temple && !a.seen && a.aware > 0 && !a.fsm?.in('chase')) a.aware = Math.max(0, a.aware - dt * 0.12); if (!a._stun && a.stun) { const f = a._stun = a.stun; a.stun = (s, from) => f.call(a, this.T.tiene('lena') ? (s ?? 3) * 1.4 : s, from); } }
    if (ef('ojos')) { if ((this.ot = (this.ot ?? 0) - dt) < 0) { this.ot = 0.6; let b = null, D = 26; for (const p of eng.world.pickups) if (!p.taken && p.mesh?.visible !== false && p.kind !== 'orange') { const d = Math.hypot(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z); if (d < D) { D = d; b = p; } } eng.ui.marker('td_ojos', b ? V(b.pos.x, (b.baseY ?? b.pos.y) + 0.5, b.pos.z) : null, { label: '', kind: 'side' }); this.oj = true; } } else if (this.oj) { this.oj = false; eng.ui.marker('td_ojos', null); }
  }
  /** An arrest that the sprig of rosemary turns away. */
  salva(d) {
    if (!this.tiene('romero') || d?.by || !d?.actor?.police) return false; this.saca('romero'); const eng = this.eng, G = eng.game, a = d.actor, im = G.immune; G.immune = true; setTimeout(() => { G.immune = im; }, 3500); setTimeout(() => { a.stun?.(5, eng.player.pos); eng.ui.bark(() => a.head, '¿Romero? Mi madre... ¿Yo a qué venía?', 3.4); }, 30);
    eng.fx.burst(eng.player.head, { n: 26, color: 0x7f9a5a, speed: 1.8, life: 1.3, size: 0.03, gravity: 1.5 }); eng.audio?.sfx('tile_get', { vol: 0.8 }); eng.ui.toast('El romero se ha gastao: corre', { sec: 4 }); G.save?.(); return true;
  }
}
