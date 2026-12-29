// Money. The perras are the ten céntimos of 1870, a bronze coin with a lion on it that everybody took for a dog. The duende is another matter: only the Paqui takes it.
// Here: where they lie about, what a lock gives the first time it opens, and how they come in and go out. The errands that pay are in recados.js.
import * as THREE from 'three';
import { clamp } from '../core.js';
import { ligera } from './modelos.js';
import { lathe, liso } from './kit.js';

/** Where people lose them: at the rim of a fountain, under a table, by a letter box, on the ground of a market. By chapter: x, z, how many, the height where the ground is not at nought, and how much what is drawn (bricks, the pool of a lamp) stands over what is trodden. */
export const MONTONES = {
  ch01: [[-3.5, 33.3, 2]],
  ch02: [[1.3, 41.9, 2]],
  ch03: [[4.5, -22.9, 2], [0.4, -6.9, 1, 0, 0.042]],
  ch03b: [[-11.9, 10.1, 2], [7.0, -78.4, 1]],
  ch04: [[103.1, -87.8, 2], [100.2, -11.2, 1]],
  ch05: [[2.1, -13.7, 2]],
  ch05b: [[79.2, 32.6, 2]],
  ch06: [[-14.1, 24.3, 2]],
  ch07: [[-22.1, -3.1, 2], [-48.3, 30.2, 1, 0, 0.036]],
  ch08: [[-18.2, 23.8, 2]],
  ch08b: [[15.2, 23.9, 2]],
  ch09: [[-21.6, 64.7, 2, 45], [-69.9, 31.2, 1, 45]],
  ch10: [[6.2, 139.0, 1], [-14.0, 101.0, 1]],
  ch10c: [[-22.6, -49.4, 2], [-5.9, -61.2, 1]],
  ch11: [[-19.9, 33.6, 1], [-39.9, 48.5, 1]],
  ch12: [[20.0, 30.3, 1]],
};
/** Locks of the story that also had something inside. Every side door pays by itself: those are the ones that hold duende. */
const DENTRO = { 'ch03/posito': 2, 'ch03b/arca': 4 }, METAL = { hierro: -1, bronce: 0, plata: 1 };
export const loQueDa = (o, w) => { const d = w?.doors?.[String(o.id ?? '').split('/')[1]]; return DENTRO[o.id] ?? (d?.opts?.duende ? clamp((o.pins ?? 3) + (METAL[o.kind ?? 'hierro'] ?? 0), 2, 5) : 0); };
export const cuantas = n => n === 1 ? '1 perra' : `${n} perras`;

let ESTRELLA; const estrella = () => ESTRELLA ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (const [a, l] of [[0, 30], [Math.PI / 2, 30], [Math.PI / 4, 12], [-Math.PI / 4, 12]]) { x.save(); x.translate(32, 32); x.rotate(a); const g = x.createLinearGradient(-l, 0, l, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-l, 0); x.lineTo(0, -2.2); x.lineTo(l, 0); x.lineTo(0, 2.2); x.fill(); x.restore(); } return new THREE.CanvasTexture(c); })();
/** Money on the ground, bigger than it was so that it can be seen from her eyes, and now and then a glint; or an empty bottle somebody left. */
export function monton(p) {
  const g = new THREE.Group(); g.quieto = true;
  if (p.kind === 'casco') { const m = new THREE.Mesh(lathe([[0, 0], [0.036, 0.001], [0.038, 0.012], [0.038, 0.15], [0.03, 0.19], [0.0145, 0.225], [0.0145, 0.272], [0.018, 0.274], [0.018, 0.288], [0.012, 0.289], [0.01, 0.23]], 16), liso(0x3f7a52, 0.08, 0, { transparent: true, opacity: 0.78 })); m.castShadow = true; if (p.opts.caida) { m.rotation.z = Math.PI / 2; m.rotation.y = p.opts.caida; m.position.y = 0.039; } m.scale.setScalar(1.15); g.add(m); }
  else if (p.kind === 'perras') { const D = ligera('perra'); if (!D) return null; const k = 3.4, n = p.opts.n ?? 1, S = p.pos.x * 7.3 + p.pos.z; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(D.geo, D.mat), a = S + i * 2.3; m.scale.setScalar(k); m.position.set(i ? Math.cos(a) * 0.075 : 0, i ? 0.004 : 0, i ? Math.sin(a) * 0.075 : 0); m.rotation.set(i ? 0.22 * Math.sin(a) : 0, a * 1.7, i ? -0.22 * Math.cos(a) : 0); m.castShadow = i === 0; m.receiveShadow = true; m.userData.sharedGeo = true; g.add(m); } }
  else return null;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrella(), color: p.kind === 'casco' ? 0xbfe6cc : 0xffb27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })), t0 = p.pos.x * 1.7 % 3; s.position.set(0.02, p.kind === 'casco' ? 0.12 : 0.05, 0.02);
  s.onBeforeRender = () => { const t = ((performance.now() / 1000 + t0) % 2.1) / 0.75, q = t < 1 ? Math.sin(Math.PI * t) : 0; s.material.opacity = 0.85 * q; s.scale.setScalar(0.14 + 0.34 * q); s.material.rotation = t * 0.7; }; s.scale.setScalar(0.2); s.raycast = () => {}; g.add(s); return g;      // a glint stops no line of sight, and a sprite asked by a ray with no camera breaks the scene (ch12, the crossing)
}

/** Put on a class with .eng, .st, .cap: the purse. */
export const Monedero = Base => class extends Base {
  get perras() { return this.eng.game.state.inv.perras ?? 0; }
  monton(p) { try { return monton(p); } catch (e) { console.warn('perras', e); return null; } }
  /** After the level is built: what lies about in this chapter. */
  reparte(w) {
    const G = this.eng.game, pon = (kind, id, [x, z, n, y = 0, sube = 0], o = {}) => { const gy = (w.phys.groundY(x, z, y + 1.4, y - 2) ?? y) + sube, p = w.pickup(kind, x, z, gy, { id, n, ...o }); w.makePickup(p); if (G.state.taken[w.id + '/' + p.id]) { p.taken = true; if (p.mesh) p.mesh.visible = false; } return p; };
    (MONTONES[this.cap] ?? []).forEach((m, i) => pon('perras', `perras:${this.cap}:${i}`, m)); for (const T of this.aqui) (T.s.suelto ?? []).forEach((c, i) => pon(c.kind, `${T.k}:${i}`, c.at, c));
  }
  coge(p) { if (p.kind === 'perras') return this.gana(p.opts.n ?? 1); p.opts.coge?.(this, p); }
  /** In they come: the counter, two coppers knocking together, and a line that says how many. */
  gana(n, de = null) {
    const eng = this.eng, G = eng.game; if (!(n > 0)) return; G.state.inv.perras = this.perras + n; this.st.ganao = (this.st.ganao ?? 0) + n; G.hudCounts(); this.suena(n); eng.ui.toast(de ? `${de} (+${cuantas(n)})` : '+' + cuantas(n), { sec: de ? 3.4 : 2 }); if (!this.st.leon) { this.st.leon = 1; G.codex?.('perra'); }
  }
  suena(n = 1) { const A = this.eng.audio; for (let i = 0; i < Math.min(3, n + 1); i++) setTimeout(() => A?.sfx('coin', { pitch: [0.52, 0.61, 0.47][i], vol: [0.8, 0.55, 0.4][i] }), i * 85); }
  paga(n) { const G = this.eng.game; if (this.perras < n) return false; G.state.inv.perras = this.perras - n; this.st.gastao = (this.st.gastao ?? 0) + n; G.hudCounts(); return true; }
  /** A lock has opened: if there was money behind it, once. */
  cerradura(o) { const n = loQueDa(o, this.eng.world), A = this.st.abierto ??= {}; if (!n || A[o.id]) return; A[o.id] = n; this.gana(n); }
};
