// Whose turn it is to move, and who is drawn. A market has forty people in it: those at hand move at every picture, those down the street thirty, fifteen or ten times a second (they are as tall as a fingernail by then),
// and those behind the camera not at all until it turns to them. Whoever speaks, or stands in a shot of the story, always moves in full.
// Somebody is "in view" if the picture holds any of their body, of the shadow they throw or of their image in the water.
import * as THREE from 'three';
import { isTouch } from './core.js';
import { reune, suelta } from './gentio.js';
import { casa } from './lumbres.js';
import { pocos, afina } from './pocos.js';
const P = new Float64Array(20), _m = new THREE.Matrix4();   // left, right, bottom, top and far: a, b, c, d
// height in the picture (1: from edge to edge) under which one moves every so many seconds. The picture of a phone is small.
const PACE = isTouch ? [[0.11, 0], [0.066, 1 / 30], [0.044, 1 / 15], [0, 1 / 10]] : [[0.08, 0], [0.048, 1 / 30], [0.032, 1 / 15], [0, 1 / 10]];

// On the lowest setting (js/pocos.js) only the nearest are drawn, so many at most, and the pace goes by metres: those at hand at every picture, then fifteen and eight times a second. Beyond the last, who stands is a statue and who walks takes four poses a second.
const MOST = +(/[?&]gente=(\d+)/.exec(location.search)?.[1] ?? 10), SLOW = [[5, 0], [10, 1 / 15], [20, 1 / 8]], BEST = [], KEY = new Float64Array(MOST + 1);

/** Metres that somebody may reach beyond their own height round their middle: a broom, a train, or the glow of a lantern in the hand. */
const wide = root => { let k = 0.45; root.traverse(o => { if (o.isSprite) k = 1.3; }); return k; };

export class Turnos {
  constructor(eng) { this.eng = casa.eng = eng; this.k = 1; this.mirror = null; this.off = []; this.on = !/[?&]turnos=0/.test(location.search); }
  /** Takes the camera as it stands. */
  look() {
    const g = this.eng.gfx, c = g.camera; c.updateMatrixWorld(); const e = _m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements;
    for (let i = 0; i < 5; i++) { const r = i >> 1, s = i & 1 ? -1 : 1, o = i * 4, a = e[3] + s * e[r], b = e[7] + s * e[4 + r], d = e[11] + s * e[8 + r], w = e[15] + s * e[12 + r], l = 1 / Math.hypot(a, b, d); P[o] = a * l; P[o + 1] = b * l; P[o + 2] = d * l; P[o + 3] = w * l; }
    { const o = 16, a = e[3] - e[2], b = e[7] - e[6], d = e[11] - e[10], w = e[15] - e[14], l = 1 / Math.hypot(a, b, d); P[o] = a * l; P[o + 1] = b * l; P[o + 2] = d * l; P[o + 3] = w * l; }
    this.k = 0.5 / Math.tan(c.fov * Math.PI / 360); this.shot = this.eng.cam?.mode === 'cine'; const R = g.reflect; this.mirror = R && R.mesh.visible ? R.y : null; const d = g.keyDir; this.dark = d && d.y > 0.12 && g.key.castShadow ? d : null;
  }
  ball(x, y, z, r) { for (let o = 0; o < 20; o += 4) if (P[o] * x + P[o + 1] * y + P[o + 2] * z + P[o + 3] < -r) return false; return true; }
  sees(a, any) {
    if (a.aside && !any) return false;
    const p = a.vis, h = a.height, r = h * 0.62 + (a.wide ??= wide(a.char.root)), y = p.y + h * 0.5; if (this.ball(p.x, y, p.z, r)) return true; if (this.mirror !== null && this.ball(p.x, 2 * this.mirror - y, p.z, r)) return true;
    const d = this.dark; if (d) { const n = Math.min(12, h / d.y), k = Math.ceil(n / 1.5); for (let i = 1; i <= k; i++) { const t = n * i / k; if (this.ball(p.x - d.x * t, y - d.y * t, p.z - d.z * t, r)) return true; } }   // the shadow, along the ground
    return false;
  }
  /** Lowest setting: who is drawn. Whoever speaks, is looked at by the shot, hunts or goes with the player always is, and giants; then the nearest, and those already there are not put aside for a step or two. */
  choose(list, going = []) {
    this.few = this.on && pocos(); if (!this.few) { if (this.fewer) for (const a of list) a.aside = false; this.fewer = false; return; } this.fewer = true;
    const c = this.eng.gfx.camera.matrixWorld.elements, sub = this.eng.gfx.subject; let n = 0; for (const a of going) { a.aside = false; a.metres = Math.hypot(a.vis.x - c[12], a.vis.y - c[13], a.vis.z - c[14]); } for (const a of list) {
      if (a.hidden || !a.move) continue; const p = a.vis, d = Math.hypot(p.x - c[12], p.y + a.height * 0.5 - c[13], p.z - c[14]) * 1.07 / this.k; a.metres = d; const first = !!a.talk || a === sub || !!a.enemy || a.mode === 'follow' || a.height >= 2.5, was = a.aside; a.aside = !first; if (!this.sees(a, true)) continue;
      const key = (was ? d : d * 0.8) - (first ? 1e4 : 0); let i = n < MOST ? n++ : MOST; if (i === MOST) { if (KEY[MOST - 1] <= key) continue; i--; } while (i > 0 && KEY[i - 1] > key) { KEY[i] = KEY[i - 1]; BEST[i] = BEST[i - 1]; i--; } KEY[i] = key; BEST[i] = a; }
    for (let i = 0; i < n; i++) { BEST[i].aside = false; BEST[i] = null; }
  }
  /** Is it time for a to move? far: metres to the camera, squared. */
  due(a, far) {
    a.inView = !this.on || this.sees(a); if (!a.inView) return false; if (this.few) { if (a.talk || a === this.eng.gfx.subject) return true; const d = a.metres; for (const [m, w] of SLOW) if (d < m) return a.lag >= w - 0.004; if (a.speed > 0.2 || a.posed !== a.pose) { a.posed = a.pose; a.wake = 6; }   /* and they finish what they were at before they stand still */ return a.lag >= 0.25 && (a.wake ??= 6) > 0 && a.wake-- > 0; }
    if (a.talk || a === this.eng.gfx.subject || this.shot && far < 1600) return true;
    const s = a.height * this.k / Math.sqrt(far + 0.01); let t = 0; for (const [z, w] of PACE) if (s >= z) { t = w; break; } return a.lag >= t - 0.004;
  }
  /** Before the picture: the camera has moved since, so whoever has just come into view takes their pose now, and those who are not in it are put aside while it is drawn. */
  before(list) {
    this.look(); this.off.length = 0; for (const a of list) { if (a.hidden || !a.move) continue; const r = a.char.root; if (!r.visible) continue; const now = !this.on || this.sees(a), was = a.inView; a.inView = now; if (now && !was) a.move(); if (!now) { r.visible = false; this.off.push(r); } }
    if (pocos()) afina(list, this);
    reune(list, this);   // those far away, all in one order
  }
  after() { suelta(); for (const r of this.off) r.visible = true; this.off.length = 0; }
}
