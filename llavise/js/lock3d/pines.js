// Pin tumbler: a practice lock, the front half of its body and plug milled away so that the works are seen. The plug's centre line runs along x,
// its face is at the left, the pins stand upright at z = 0 and the shear line is y = 0.
import { THREE, V, W, clamp, lerp, damp, Stage, Coil, Mass, Pick, Wrench, plate, slab, rib, box, turned, bar, circle, move, merge, shade } from './lib.js';

const TR = 0.56, KB = -0.74, R = 0.7, RB = 0.94, CY = -R, TOP = 1.13, TW = 0.44, FLOOR = -1.98, DL = 0.46;
const SHELL = { hierro: [0x9a9da6, 0.62], bronce: [0x9a7f58, 0.66], plata: [0xd6d3cc, 0.42], abajo: [0x7f9a86, 0.7] };

export class PinesView extends Stage {
  static lens = [-25, 13, 13, 0.02, -0.22, 7.6];
  build() {
    const s = this.sim, n = s.n, xs = this.xs = this.cols(n, 140), gap = n > 1 ? xs[1] - xs[0] : 3, r = this.rad = Math.min(0.235, gap * 0.3), [sc, sr] = SHELL[this.kind] ?? SHELL.hierro; this.rev = s.o.reverse;
    const shell = this.mat('shell', { tex: 'brushed', color: sc, rough: sr, aniso: 0.55 }), brass = this.mat('brass', { tex: 'brushed', color: 0xe6c583, rough: 0.5, aniso: 0.6 }), steel = this.mat('steel', { tex: 'turned', color: 0xd3d6dc, rough: 0.42 }), gold = this.mat('gold', { tex: 'turned', color: 0xf2c879, rough: 0.36 }), dark = this.mat('dark', { color: 0x14100c, metal: 0.6, rough: 0.8 }), wire = this.mat('wire', { color: 0xc8ccd4, rough: 0.28 });
    this.bench(FLOOR, { cloth: 0x5a1a1c });
    const x1 = xs[0] - r - 0.5, x0 = x1 - 0.32, x2 = this.px(624, 140).x, x3 = x2 + 0.3; this.x0 = x0;

    // ── the body: whole at both ends, cut to the middle in between
    const a = Math.acos(TW / RB), full = [...circle(0, CY, RB, 44, Math.PI - a, Math.PI * 2 + a), ...circle(TW - 0.13, TOP + 0.02, 0.13, 6, 0, Math.PI / 2), ...circle(-TW + 0.13, TOP + 0.02, 0.13, 6, Math.PI / 2, Math.PI)];
    const dirty = (x, y, z, nx) => 1 - 0.5 * clamp((-y - 1.2) * 2) - (Math.abs(nx) > 0.7 ? 0 : 0.1);
    this.add([rib(full, x0, x1, 0.035, { seg: 2, holes: [circle(0, CY, R + 0.012, 40)], ao: dirty }), rib(full, x2, x3, 0.035, { seg: 2, ao: dirty })], shell);
    const bores = (z1, back) => { const p = [[x1 - 0.01, back], [x1 - 0.01, z1]]; for (const x of xs) { p.push([x - r - 0.045, z1]); for (const q of circle(x, 0, r + 0.022, 14, Math.PI + 0.12, Math.PI * 2 - 0.12)) p.push(q); p.push([x + r + 0.045, z1]); } p.push([x2 + 0.01, z1], [x2 + 0.01, back]); return p; }, inBore = (x, z) => { const k = Math.min(...xs.map(q => Math.abs(x - q))); return k < r + 0.03 && z < -0.02 && z > -r - 0.04 ? lerp(0.62, 0.2, clamp(-z / r)) : 1; };
    const cutface = (x, y, z, nx, ny, nz) => inBore(x, z) * (ny < -0.7 ? 0.35 : 1);
    const ring = [...circle(0, CY, RB, 20, Math.PI - 0.2, Math.PI * 1.5), ...circle(0, CY, R + 0.012, 20, Math.PI * 1.5, Math.PI - 0.2)];
    this.add([slab(bores(0, -TW), 0.008, TOP, 0.014, { ao: cutface }), rib(ring, x1 - 0.01, x2 + 0.01, 0.014, { ao: (x, y, z, nx, ny, nz) => nz > 0.7 ? 1 : 0.35 })], shell);
    // the slide that keeps the springs in, with its two screws, and dowels in the milled face
    this.add([slab([[x1 + 0.02, -TW + 0.03], [x1 + 0.02, 0.0], [x2 - 0.02, 0.0], [x2 - 0.02, -TW + 0.03]], TOP, TOP + 0.1, 0.02)], brass);
    const screw = (x, y, z, rad) => { const g = turned([[0, 0.05], [rad * 0.7, 0.045], [rad, 0.02], [rad, -0.02], [0, -0.02]].reverse(), 20); return move(merge([g, move(box(rad * 1.9, 0.012, rad * 0.26, 0, { ao: () => 0.04 }), 0, 0.052, 0, 0, 0.6 + x, 0)]), x, y, z, 0, 0, 0); };
    if (n > 1) this.add(xs.slice(0, -1).flatMap((x, i) => i % 2 && n > 3 ? [] : [move(screw(0, 0, 0, 0.055), (x + xs[i + 1]) / 2, TOP - 0.12, 0.0, Math.PI / 2)]), steel);
    // maker's mark: engraved lines on the milled face
    this.add([0.14, 0.17].map(q => move(box(x2 - x1 - 0.1, 0.006, 0.004, 0, { ao: () => 0.12 }), (x1 + x2) / 2, TOP - 0.02 - q * 0.16, 0.001)), dark);

    // ── the plug, everything in it turns with it about (y, z) = (CY, 0)
    const pg = this.plug = this.group(this.scene, 0, CY, 0), P = g => move(g, 0, R, 0), roof = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = CY + Math.sqrt(Math.max(0, R * R - z * z)); if (p.getY(i) > y - 0.004) p.setY(i, y - 0.004); } return g; };
    const KT = -0.63, KF = -1.17, seg = (y, z1) => { const w = Math.asin((y - CY) / R); return circle(0, CY, R, 18, Math.PI - w, Math.PI * 1.5).concat([[z1, CY - R + 0.001]]); };
    const low = [...circle(0, CY, R, 14, Math.PI + Math.asin((CY - KF) / R), Math.PI * 1.5), [0, KF]], bk = -r - 0.05, back = [...circle(0, CY, R, 26, Math.PI * 0.5 + Math.asin(-bk / R), Math.PI * 1.5 - Math.asin(-bk / R))];
    this.add([P(roof(slab(bores(0, bk - 0.01), KT, 0.03, 0.012, { ao: (x, y, z, nx, ny, nz) => inBore(x, z) * (ny < -0.6 ? 0.25 : 1) }))), P(rib(low, x1 - 0.02, x2 - 0.02, 0.014, { ao: (x, y, z, nx, ny, nz) => ny > 0.7 ? 0.4 : 1 })), P(rib(back, x1 - 0.02, x2 - 0.02, 0.01)), P(move(box(x2 - x1, KT - KF + 0.04, 0.2, 0, { ao: (x, y) => 0.16 + 0.16 * clamp(-y * 3) }), (x1 + x2) / 2, (KT + KF) / 2, -0.21))], brass, pg);
    // its face, with a warded keyway
    const key = [[-0.085, -0.3], [-0.02, -0.24], [0.085, -0.3], [0.085, -0.62], [0.03, -0.66], [0.03, -0.76], [0.1, -0.8], [0.1, -1.12], [0.05, -1.17], [-0.05, -1.17], [-0.085, -1.12], [-0.085, -0.92], [-0.03, -0.88], [-0.03, -0.78], [-0.085, -0.74]];
    this.add([P(rib(circle(0, CY, R - 0.006, 44), x0 - 0.05, x1 - 0.02, 0.03, { seg: 2, holes: [key], ao: (x, y, z, nx) => { const h = Math.hypot(z, y - CY); return h < 0.52 && Math.abs(nx) < 0.5 ? 0.12 : 1 - 0.25 * clamp((h - 0.55) * 6); } }))], brass, pg);
    this.add(box(0.02, 1.0, 0.3, 0), dark, pg).position.set(x1 - 0.03, 0, 0);

    // ── the stand, a block of walnut with a brass plate
    const stand = this.mat('wood', { tex: 'wood', metal: 0, rough: 0.75, color: 0xd8c0b0, coat: 0.35 }); this.add([move(box(x3 - x0 - 0.5, 0.44, 1.7, 0.05, { seg: 2, uv: 0.35, ao: (x, y, z, nx, ny) => ny > 0.5 ? 0.55 : 1 }), (x0 + x3) / 2 + 0.05, FLOOR + 0.22, -0.18)], stand);
    this.add([move(box(1.1, 0.2, 0.02, 0.008), (x0 + x3) / 2 + 0.3, FLOOR + 0.2, 0.68), ...[-0.47, 0.47].map(q => move(turned([[0, 0.02], [0.03, 0.015], [0.035, 0], [0, 0]].reverse(), 12), (x0 + x3) / 2 + 0.3 + q, FLOOR + 0.2, 0.69, Math.PI / 2))], this.mat('tag', { tex: 'brushed', color: 0xc99a4c, rough: 0.7 }));

    // ── pins and springs
    this.U = s.P.map((p, i) => {
      const x = xs[i], K = Math.max(0.16, -KB - p.need * TR), c = 0.028, kr = r - 0.004, kp = this.rev ? [[0, KB], [0.05, KB], [kr, KB + 0.14], [kr, -c], [kr - c, 0], [0, 0]] : [[0, 0], [0.045, 0.004], [kr, 0.15], [kr, K - c], [kr - c, K], [0, K]], dr = r - 0.006, w = dr * 0.52; let dp;
      if (p.type === 's') dp = [[0, 0], [dr - c, 0], [dr, c], [dr, 0.075], [w, 0.12], [w, DL - 0.13], [dr, DL - 0.085], [dr, DL - c], [dr - c, DL], [0, DL]];
      else if (p.type === 'r') { dp = [[0, 0], [dr - c, 0], [dr, c]]; for (let q = 0; q < 5; q++) { const y = 0.05 + q * 0.078; dp.push([dr, y], [dr - 0.05, y + 0.012], [dr - 0.05, y + 0.034], [dr, y + 0.044]); } dp.push([dr, DL - c], [dr - c, DL], [0, DL]); } else dp = [[0, 0], [dr - c, 0], [dr, c], [dr, DL - c], [dr - c, DL], [0, DL]];
      const kg = this.group(pg, x, R, 0), dg = this.group(this.scene, x, 0, 0), mk = this.copy(gold), md = this.copy(steel), mw = this.copy(wire); this.add(turned(kp, 34), mk, kg); this.add(turned(dp, 34), md, dg); const coil = new Coil(mw, r - 0.055, 0.021, 7, x, 0); this.scene.add(coil.mesh);
      const lm = new THREE.MeshBasicMaterial({ color: 0x000000 }); this.mats.set('l' + i, lm); const line = this.add(bar([V(-r - 0.05, 0, 0), V(-r * 0.7, 0, r * 0.74), V(0, 0, r + 0.02), V(r * 0.7, 0, r * 0.74), V(r + 0.05, 0, 0)], 0.011, { seg: 14, sides: 6 }), lm, dg.parent); line.position.set(x, 0, 0); line.castShadow = false;
      return { kg, dg, coil, mk, md, mw, line, lm, K, y: new Mass(0, 13, 0.55), k: new Mass(0, 11, 0.45), dim: 1 };
    });
    // ── tools
    this.wrench = new Wrench(this, pg, { x: x0 - 0.05, y: -0.42 + R, foot: 0.3, arm: 2.3, dir: V(-0.62, -0.06, 1) });
    const far = xs[n - 1] - x0 + 0.5; this.pick = new Pick(this, { len: far + 0.3, tip: 0.3 }); this.pick.y0 = KB - 0.01; this.turn = new Mass(0, 5, 0.5); this.sel = xs[s.cur];
  }
  pose(dt, e) {
    const s = this.sim, P = s.P, rev = this.rev, busy = s.down && !s.done && !s.lost, r = this.rad;
    P.forEach((p, i) => {
      const u = this.U[i], cur = i === s.cur && !s.done, bind = cur && busy && p.felt === 2 && !p.set, free = cur && busy && p.felt === 1, j = Math.sin(this.t * 74 + i) * (bind ? 0.004 + s.stress * 0.014 : free ? 0.007 : 0);
      let kt, dB; if (rev) { kt = dB = -(p.set ? p.need : p.y) * TR * 0.6; u.y.to(dB, dt); u.k.to(kt, dt); } else { const up = (p.y - p.need) * TR; dB = u.y.to(p.set ? 0.004 : up, dt); kt = u.k.to(p.set ? -p.need * TR : up, dt); if (!p.set) kt = Math.min(kt, dB); }
      u.dg.position.y = dB + j; u.kg.position.y = R + (rev ? kt : kt - u.K) + (p.set ? 0 : j); u.coil.set(dB + DL + j, TOP); const lean = bind ? 0.03 + 0.012 * Math.sin(this.t * 74) * s.T : p.set ? 0.012 : 0; u.dg.rotation.z = damp(u.dg.rotation.z, lean, 14, dt); u.dg.position.x = this.xs[i] + u.dg.rotation.z * 0.3; if (free) u.kg.rotation.y += dt * 2.2;
      // the lamp is on the pin in hand; in the harder locks the rest stand in their own shadow
      const veil = clamp((s.d - 1) * 0.15 - (p.set ? 0.3 : 0), 0, 0.55), dim = u.dim = damp(u.dim, cur || s.done ? 1 : 1 - veil, 8, dt), hint = s.o.lesson && !s.done && !p.set && s.fresh && i === s.bind ? 0.22 + 0.14 * Math.sin(s.t * 5) : 0;
      for (const m of [u.mk, u.md, u.mw]) { m.color.copy(m.userData.base).multiplyScalar(dim); m.envMapIntensity = dim * dim; m.emissive.setRGB(0.55 * hint + 0.5 * p.flash * p.flash + 0.75 * p.bad * p.bad + (bind ? 0.1 : 0), 0.32 * hint + 0.32 * p.flash * p.flash + 0.05 * p.bad + (bind ? 0.055 : 0), 0.1 * hint + 0.12 * p.flash * p.flash + 0.03 * p.bad + (bind ? 0.015 : 0)); }
      const lit = p.set ? 1 : p.stuck ? 0.25 + 0.1 * Math.sin(this.t * 9) : 0; u.lit = damp(u.lit ?? 0, lit, 12, dt); u.lm.color.setRGB(3.6 * u.lit, 1.9 * u.lit, 0.62 * u.lit); u.line.visible = u.lit > 0.02;
    });
    const tr = this.turn.to((s.turn * 0.75 + e * 1.45) * (rev ? -1 : 1), dt); this.plug.rotation.x = tr; this.wrench.set(s.T * (s.done ? 1 - e : 1), dt, s.stress * Math.sin(this.t * 60) * 0.02);
    const p = P[s.cur], u = this.U[s.cur], b = rev ? KB : Math.min(KB + (s.down && !p.set ? 1 : 0) * p.y * TR, u.kg.position.y - R) - 0.012, load = busy ? 0.12 * s.want + s.stress * 1.1 : 0, idle = Math.sin(this.t * 1.7) * 0.006;
    this.pick.set(this.xs[s.cur], (busy || p.set ? b : b - 0.07) + idle, 0.0, load + (busy ? Math.sin(this.t * 66) * s.stress * 0.05 : 0), dt, { out: e, snap: s.gap > 0.35 ? 0.5 : 0 }); this.glow.setRGB(0.05 * Math.sin(e * 3.14), 0.032 * Math.sin(e * 3.14), 0.012 * Math.sin(e * 3.14));
  }
}
