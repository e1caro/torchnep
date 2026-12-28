// Lever lock, seen from the side the bolt comes in by: thick brass levers side by side on one pivot rod at the back, each with a gate cut in its front edge.
// The stump, a steel bar across all of them, can only go in (towards -z) when every gate stands at its height, y = 0.
import { THREE, V, clamp, lerp, damp, X0, XW, Stage, Coil, Mass, Pick, plate, slab, rib, box, turned, bar, circle, rrect, move, merge, shade } from './lib.js';

const TR = 1.5, D = 2.0, TOP = 0.86, BOT = -1.0, CEIL = 1.62, FLOOR = -1.75;
const CASE = { hierro: 0xa8acb6, bronce: 0xb08c58, plata: 0xc6c9d2, abajo: 0x8aa89e };

export class PalancasView extends Stage {
  static lens = [-19, 12, 13, 0.0, -0.05, 7.9];
  build() {
    const s = this.sim, n = s.n, xs = this.xs = this.cols(n, 150), gap = n > 1 ? xs[1] - xs[0] : 2.4, hw = this.hw = Math.min(0.42, gap * 0.35), iron = this.mat('iron', { tex: 'iron', color: CASE[this.kind] ?? CASE.hierro, rough: 0.92, bump: 1, env: 1.1 }), brass = this.mat('brass', { tex: 'brushed', color: 0xe4bd74, rough: 0.5, aniso: 0.6 }), pale = this.mat('pale', { tex: 'brushed', color: 0xd9d2c0, rough: 0.5, aniso: 0.6 }), steel = this.mat('steel', { tex: 'turned', color: 0xd8dbe1, rough: 0.4 }), wire = this.mat('wire', { color: 0xc8ccd4, rough: 0.3 });
    this.bench(FLOOR, { cloth: 0x1d2b45 });
    const xa = xs[0] - hw - 0.34, xb = xs[n - 1] + hw + 0.3; this.xb = xb;
    // the case: floor, roof, back and cheeks of iron, the lid off; brass pillars at the front corners
    this.add([move(box(xb - xa + 0.4, 0.14, 2.9, 0.03, { ao: (x, y, z) => 0.75 - 0.4 * clamp(-z / 2) }), (xa + xb) / 2, FLOOR + 0.09, -1.1), move(box(xb - xa + 0.4, 0.13, 2.7, 0.03, { ao: (x, y, z, nx, ny) => ny < -0.5 ? 0.3 : 1 }), (xa + xb) / 2, CEIL + 0.065, -1.2), move(box(xb - xa + 0.3, 3.4, 0.12, 0.02, { ao: () => 0.22 }), (xa + xb) / 2, -0.05, -2.5), move(box(0.13, 3.3, 2.55, 0.03, { ao: (x, y, z, nx) => nx > 0.5 ? 0.35 : 0.9 }), xa - 0.13, -0.05, -1.25), move(box(0.13, 3.3, 2.55, 0.03, { ao: (x, y, z, nx) => nx < -0.5 ? 0.45 : 0.9 }), xb + 0.13, -0.05, -1.25)], iron);
    this.add([xa - 0.08, xb + 0.08].map(x => move(turned([[0.09, FLOOR + 0.16], [0.12, FLOOR + 0.2], [0.075, FLOOR + 0.32], [0.065, 0], [0.075, CEIL - 0.2], [0.12, CEIL - 0.08], [0.09, CEIL]], 20), x, 0, 0.06)), brass);
    this.add([move(turned([[0, xa - 0.1], [0.12, xa - 0.1], [0.12, xb + 0.1], [0, xb + 0.1]], 20), 0, 0.2, -D, 0, 0, -Math.PI / 2)], steel);
    const gh = s.w * TR / 2 + 0.05, gd = 0.42; this.L = s.P.map((p, i) => {
      const g = this.group(this.scene, xs[i], 0, 0), m = this.copy(i % 2 ? pale : brass), gy = -p.g * TR, out = gate => { const o = [[0, TOP - p.g * 0.5], ...(gate ? [[0, gy + gh], [-gd, gy + gh], [-gd, gy - gh], [0, gy - gh]] : []), [0, BOT - 0.0], [-0.12, BOT - 0.12], [-0.5, BOT - 0.06], [-0.9, BOT + 0.35], [-D - 0.1, -0.1], ...circle(-D, 0.2, 0.32, 10, Math.PI * 1.4, Math.PI * 0.5), [-1.0, 0.56], [-0.5, TOP - p.g * 0.5]]; return o; };
      const dress = (x, y, z, nx, ny, nz) => 1 - 0.55 * clamp(-z / 1.6) - (z < -0.02 && z > -gd - 0.02 && Math.abs(y - gy) < gh + 0.03 && Math.abs(nx) < 0.5 ? 0.5 : 0); const cut = this.add(rib(out(true), -hw, hw, 0.02, { ao: dress, uv: 0.6, grain: 'x' }), m, g), whole = this.add(rib(out(false), -hw, hw, 0.02, { ao: (x, y, z) => 1 - 0.55 * clamp(-z / 1.6), uv: 0.6, grain: 'x' }), m, g);
      const lm = new THREE.MeshBasicMaterial({ color: 0 }); this.mats.set('l' + i, lm); const line = this.add([-1, 1].map(q => move(box(hw * 2 + 0.02, 0.02, 0.03, 0), 0, gy + q * (gh + 0.004), 0.004)), lm, g); line.castShadow = false;
      const th = p.rank / Math.max(1, n - 1), coil = new Coil(wire, 0.13 + 0.04 * th, 0.018 + 0.022 * th, 6, xs[i], -0.3); this.scene.add(coil.mesh); this.add(move(turned([[0, 0.05], [0.2, 0.05], [0.22, 0.03], [0.22, 0], [0, 0]].reverse(), 20), 0, TOP - p.g * 0.5, -0.3), steel, g); return { g, m, cut, whole, line, lm, coil, y: new Mass(0, 10, 0.5), top: TOP - p.g * 0.5, lit: 0, dim: 1 };
    });
    // the bolt: the stump across the levers and the head it drives
    const b = this.bolt = this.group(); this.add([move(turned([[0, xa - 0.02], [0.05, xa - 0.02], [0.068, xa], [0.068, xb + 0.5], [0, xb + 0.5]], 20, { uv: 0.6 }), 0, 0, 0, 0, 0, -Math.PI / 2), move(box(0.3, 0.62, 0.5, 0.04, { seg: 2 }), xb + 0.5, 0, -0.1)], steel, b);
    // the tell-tale: a red enamel flag that drops when a lever is lifted too far
    const f = this.flag = this.group(this.scene, (xa + xb) / 2, CEIL - 0.02, 0.2); this.fm = this.mat('enamel', { color: 0xb01a10, metal: 0, rough: 0.22, coat: 1 }); this.add([plate([[-0.5, 0], [-0.5, -0.3], [0, -0.42], [0.5, -0.3], [0.5, 0]], -0.02, 0.02, 0.01, { seg: 2 })], this.fm, f); this.add(move(turned([[0, -0.56], [0.04, -0.56], [0.04, 0.56], [0, 0.56]], 12), 0, 0, 0, 0, 0, Math.PI / 2), brass, f); this.ff = new Mass(0, 4, 0.3);
    this.pick = new Pick(this, { len: xs[n - 1] - xs[0] + 1.6, tip: 0.36 }); this.pick.y0 = BOT - 0.12; this.bz = new Mass(0.3, 7, 0.5); this.jo = new Mass(0, 9, 0.2); this.wasBad = 0;
  }
  pose(dt, e) {
    const s = this.sim, n = s.n, busy = s.down && !s.done && !s.lost; let bad = 0;
    s.P.forEach((p, i) => {
      const u = this.L[i], cur = i === s.cur && !s.done, on = s.ok(p) || s.done, known = p.known || s.d <= 1 || s.done, y = u.y.to(s.done ? p.g : p.y, dt); bad = Math.max(bad, p.bad); u.g.position.y = y * TR; u.cut.visible = u.line.visible = known; u.whole.visible = !known; u.coil.set(u.top + y * TR + 0.05, CEIL);
      const V0 = cur || on ? 0 : clamp((s.d - 1) * 0.13, 0, 0.42), dim = u.dim = damp(u.dim, cur || on ? 1.05 : 0.86 - V0, 8, dt); u.m.color.copy(u.m.userData.base).multiplyScalar(dim); u.m.envMapIntensity = dim * dim; u.lit = damp(u.lit, on ? 1 : known ? 0.1 : 0, 12, dt); u.lm.color.setRGB(3.4 * u.lit, 1.8 * u.lit, 0.6 * u.lit); const f = p.flash * p.flash, b = p.bad * p.bad; u.m.emissive.setRGB(0.3 * f + 0.5 * b, 0.18 * f + 0.03 * b, 0.05 * f + 0.02 * b);
    });
    if (bad > this.wasBad + 0.4) this.jo.kick(3); this.wasBad = bad; const jo = this.jo.to(0, dt) * 0.3; this.bolt.position.z = this.bz.to(lerp(0.34, 0.12, clamp((s.bolt ?? 0) / 0.3)) - e * 0.4, dt) + jo; this.flag.rotation.x = -1.45 + this.ff.to(s.jam ? 1.45 : 0, dt); this.fm.emissive.setRGB(s.jam ? 0.5 + 0.3 * Math.sin(this.t * 14) : 0, 0.02, 0.01);
    const p = s.P[s.cur], u = this.L[s.cur], b = BOT - 0.12 + u.g.position.y; this.pick.set(this.xs[s.cur], (busy ? b : Math.min(b - 0.05, BOT - 0.17 + u.g.position.y)) + Math.sin(this.t * 1.7) * 0.006, -0.12, (busy ? 0.12 + 0.2 * s.T : 0) + s.stress * 1.1, dt, { out: e, snap: s.gap > 0.35 ? 0.5 : 0 }); const w = 0.03 * Math.sin(e * 3.14), j = s.jam ? 0.02 + 0.012 * Math.sin(this.t * 14) : 0; this.glow.setRGB(w * 1.6 + j, w, w * 0.4);
  }
}
