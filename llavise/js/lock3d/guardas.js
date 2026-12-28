// Warded lock: an old iron case opened from the front. The key lies along x in front of a hollow half barrel; its bit sweeps the inside of that barrel
// from the bottom (phi 0), past the back, to the top (phi pi), and the ward plates stand on the barrel's wall, one above the other, right across it.
import { THREE, V, clamp, lerp, damp, X0, XW, Stage, Mass, Bendy, plate, slab, rib, box, turned, bar, circle, rrect, move, merge, shade } from './lib.js';

const RC = 1.52, RI = 1.08, RT = 1.4, P0 = 0.2, P1 = 2.98;   // the barrel, the inner edge of the wards, the reach of the bit, first and last angle
const IRON = { hierro: 0xb8bac2, bronce: 0xc2a070, plata: 0xc9ccd6, abajo: 0x9fb8b0 };

export class GuardasView extends Stage {
  static lens = [-13, 23, 13, 0.0, -0.06, 8.3];
  build() {
    const s = this.sim, n = s.n, L = this.xa = this.px(X0 + 16, 150).x, X = this.xb = this.px(X0 + XW - 16, 150).x, xl = this.xl = L - 0.5, xr = X + 0.35, tint = IRON[this.kind] ?? IRON.hierro; this.X = d => lerp(L, X, d); this.dph = (P1 - P0) / (n + 0.5); this.phi = a => P0 + a * this.dph;
    const iron = this.mat('iron', { tex: 'iron', color: tint, rough: 0.95, bump: 0.9, env: 1.2 }), filed = this.mat('filed', { tex: 'brushed', color: 0xd6d8de, rough: 0.52, bump: 0.8, aniso: 0.4 }), brass = this.mat('brass', { tex: 'brushed', color: 0xe6bd74, rough: 0.46, aniso: 0.5 }), old = this.mat('old', { tex: 'brushed', color: 0xa9926c, rough: 0.74, bump: 1.1 });
    // the door it is nailed to
    const wood = this.mat('wood', { tex: 'wood', metal: 0, rough: 0.85, color: 0x9a7f70, coat: 0.15 }), wx0 = xl - 0.3, wx1 = xr + 0.3, plank = (a, b, y) => move(box(b - a, 1.02, 0.3, 0.05, { uv: 0.3, seg: 2, ao: (x, y, z, nx, ny, nz) => nz > 0.9 ? 1 : 0.3 }), (a + b) / 2, y, -0.17);
    this.add([-3, -2, -1, 0, 1, 2, 3].flatMap(i => { const y = i * 1.04 - 0.3; return Math.abs(y) - 0.51 > 1.62 ? [plank(-7, 7, y)] : [plank(-7, wx0, y), plank(wx1, 7, y)]; }), wood);   // let into the wood, so the boards stop at the case
    // the barrel, its two cheeks and the face plate
    const grime = (x, y, z) => { const d = clamp(-z / RC), e = clamp(Math.min(x - xl, xr - x) / 0.7); return (0.95 - 0.42 * d) * (0.5 + 0.5 * e); }, half = circle(0, 0, RC, 40, Math.PI / 2, Math.PI * 1.5), outer = [...circle(0, 0, RC + 0.1, 40, Math.PI * 1.5, Math.PI / 2)];
    this.add([rib([...half, ...outer], xl - 0.12, xr + 0.12, 0.02, { ao: grime, uv: 0.45 })], old);
    const cheek = (x0, x1, hole) => rib([...circle(0, 0, RC + 0.03, 30, Math.PI / 2, Math.PI * 1.5)], x0, x1, 0.025, { holes: hole ? [circle(-0.19, 0, 0.17, 18)] : [], uv: 0.45, ao: (x, y, z) => 0.8 - 0.35 * clamp(-z / RC) }); this.add([cheek(xl - 0.12, xl, false), cheek(xr, xr + 0.12, false)], old);
    const fx0 = xl - 0.55, fx1 = xr + 0.5, hy = 1.86; this.add([plate(rrect(fx0, -hy, fx1 - fx0, hy * 2, 0.16), 0, 0.09, 0.03, { seg: 2, uv: 0.42, holes: [rrect(xl - 0.02, -RC + 0.02, xr - xl + 0.04, RC * 2 - 0.04, 0.06).reverse()], ao: (x, y) => 1 - 0.3 * clamp((Math.abs(y) - 1.5) * 2) })], iron);
    const nails = []; const stars = [], star = (x, y, r) => plate(Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), 0.085, 0.125, 0.012, { uv: 1 });
    for (const x of [fx0 + 0.24, (fx0 + fx1) / 2, fx1 - 0.22]) for (const y of [-1.69, 1.69]) stars.push(star(x, y, 0.2)), nails.push(move(turned([[0.13, -0.02], [0.125, 0.03], [0.09, 0.075], [0.04, 0.095], [0, 0.1]], 9, { deg: 25, ao: () => 0.9 }), x, y, 0.09, Math.PI / 2, 0, x)); for (const g of nails) g.translate(0, 0, 0.03); this.add(nails, iron); this.add(stars, this.mat('star', { tex: 'turned', color: 0xe9c684, rough: 0.8 }));
    // where the key goes in: a brass bush let into the side of the case
    this.add([move(turned([[0.125, -0.34], [0.3, -0.34], [0.33, -0.3], [0.33, -0.2], [0.24, -0.15], [0.24, 0.1], [0.27, 0.14], [0.27, 0.2], [0.125, 0.2]], 34, { ao: (x, y) => 0.95 }), fx0 + 0.06, 0, 0.0, 0, 0, -Math.PI / 2)], brass);

    // the wards
    this.wards = s.G.map((G, i) => { const g = this.group(), p = this.phi(i + 0.97) + 0.05; g.rotation.x = Math.PI + p; const m = this.copy(filed); const w = { g, m, i, sig: '', dim: 0.5, edge: this.copy(filed), bits: [] }; w.edge.emissive.setRGB(0, 0, 0); return w; });
    // scrapes: bright metal where the key has rubbed the rust off
    const sg = shade(box(0.085, 0.012, 0.13, 0.004)); this.marks = new THREE.InstancedMesh(sg, this.mat('bright', { tex: 'brushed', color: 0xfff0d8, rough: 0.42, bump: 1.2 }), 280); this.marks.count = 0; this.marks.frustumCulled = false; this.marks.material.emissive.setRGB(0.09, 0.06, 0.03); this.scene.add(this.marks); this.nm = 0;

    // the bolt, thrown by the bit at the end of its turn
    this.bolt = this.add([move(box(xr - xl + 0.3, 0.2, 0.2, 0.025), (xl + xr) / 2 + 0.3, 1.36, -0.3)], brass);
    // the smoked key: a barrel shank, a stout bit black from the candle, a bow to hold it by
    const k = this.key = this.group(), len = X - L + 0.95; this.len = len; const soot = this.mat('soot', { tex: 'brushed', color: 0x8d8c90, rough: 0.8, bump: 0.7 });
    this.shank = new Bendy(merge([move(turned([[0, -0.36], [0.06, -0.35], [0.085, -0.3], [0.1, -0.1], [0.1, len - 0.75], [0.15, len - 0.72], [0.16, len - 0.66], [0.12, len - 0.6], [0.12, len - 0.5], [0.17, len - 0.45], [0.17, len - 0.36], [0.1, len - 0.3], [0, len - 0.3]], 22, { uv: 0.5, ao: (x, y) => 0.45 + 0.55 * clamp((y - 0.2) / 1.2) }), 0, 0, 0, 0, 0, Math.PI / 2), move(shade(bar(circle(0, 0, 0.42, 20).map(p => V(-len - 0.1 + p[0] * 1.05, 0, p[1] * 1.0)), 0.085, { closed: true, seg: 48 })), 0, 0, 0, 0.5)]), this.mat('keym', { tex: 'turned', color: 0xe9e6de, rough: 0.42 })); k.add(this.shank.mesh);
    const bw = 0.105, bit = plate([[-bw, 0], [bw, 0], [bw, 0.5], [bw - 0.05, 0.54], [bw - 0.05, 0.66], [bw, 0.7], [bw, RT], [-bw, RT], [-bw, 0.86], [-bw + 0.05, 0.82], [-bw + 0.05, 0.72], [-bw, 0.68]], -0.055, 0.055, 0.014, { uv: 0.6, ao: (x, y) => 1.1 - 0.75 * clamp((y - 0.35) / 0.6) }); this.bit = this.group(k); this.bitm = this.copy(soot); this.add(bit, this.bitm, this.bit); this.tipm = this.copy(this.mats.get('bright')); this.tip = this.add(move(box(bw * 2 + 0.004, 0.09, 0.118, 0.01), 0, RT - 0.04, 0), this.tipm, this.bit);
    this.lamp = new THREE.PointLight(0xffd2a2, 2.8, 4.2, 1.1); this.scene.add(this.lamp); this.mx = new Mass(this.X(s.dep), 9, 0.8); this.ma = new Mass(0, 10, 0.5); this.tw = new Mass(0, 9, 0.4); this.wear = 0;
  }
  /** A ward plate with what is known of it: its slot, a blind pocket, its teeth. Rebuilt only when something new is found. */
  ward(w) {
    const s = this.sim, G = s.G[w.i], known = w.i < s.pass || s.done || G.seen, teeth = G.teeth.map(t => !!G['t' + t] || (s.d <= 1 && w.i <= s.pass)), sig = [known, G.seenB, ...teeth].join(); if (sig === w.sig) return; w.sig = sig; for (const m of w.bits) { w.g.remove(m); m.geometry.dispose(); } w.bits = [];
    const W1 = this.X(1) - this.X(0), xl = this.xl - 0.02, xr = this.xb + 0.37, T = 0.06, cuts = []; if (known) cuts.push([this.X(G.g), s.w * W1, 1]); if (G.blind != null && G.seenB) cuts.push([this.X(G.blind), s.w * 0.8 * W1, 0]); cuts.sort((a, b) => a[0] - b[0]);
    const pts = [[xl, RC + 0.03], [xl, RI]], rough = (x) => RI + 0.012 * Math.sin(x * 9 + w.i) + 0.008 * Math.sin(x * 23); let x = xl; const run = to => { for (x += 0.18; x < to - 0.05; x += 0.18) pts.push([x, rough(x)]); x = to; }; for (const [c, cw] of cuts) { const h = Math.max(0.12, cw / 2); run(c - h); pts.push([c - h, RI + 0.02], [c - h + 0.01, RT + 0.05], [c + h - 0.01, RT + 0.05], [c + h, RI + 0.02]); x = c + h; } run(xr); pts.push([xr, RI], [xr, RC + 0.03]);
    const geo = plate(pts.reverse(), -T, T, 0.014, { uv: 0.55, ao: (a, b) => 1 - 0.55 * clamp((b - RI - 0.08) / 0.3) }), G2 = new Bendy(geo, w.m); w.body = G2; w.g.add(G2.mesh); w.bits.push(G2.mesh);
    for (const [c, cw, real] of cuts) { const h = Math.max(0.12, cw / 2); if (real) { const m = this.add([-1, 1].map(q => move(box(0.022, RT - RI + 0.03, T * 2 + 0.012, 0.004), c + q * h, (RT + RI) / 2 + 0.02, 0)), w.edge, w.g); w.slot = m; w.bits.push(m); }
      else { const m = this.add([move(box(0.05, 0.3, 0.3, 0.01), c - h - 0.02, 1.33, 0.17), move(box(0.05, 0.3, 0.3, 0.01), c + h + 0.02, 1.33, 0.17), move(box(h * 2 + 0.1, 0.3, 0.05, 0.01), c, 1.33, 0.33)], w.m, w.g); w.bits.push(m); } }
    G.teeth.forEach((t, j) => { if (teeth[j]) { const m = this.add(move(turned([[0.075, -0.17], [0.07, -0.05], [0.012, 0.16], [0, 0.165]], 4, { deg: 10 }), this.X(t), RI + 0.14, -0.05, -Math.PI / 2), this.mats.get('filed'), w.g); w.bits.push(m); } });
  }
  pose(dt, e) {
    const s = this.sim, hit = s.hit >= 0, a = s.a + e * 0.25, shake = hit && s.down ? Math.sin(this.t * 63) * s.stress * 0.03 : 0;
    const x = this.mx.to(this.X(s.dep), dt) + shake, ph = this.phi(this.ma.to(a, dt)) - 0.0, tw = this.tw.to((hit ? 0.05 + s.T * 0.16 : 0) + s.stress * 0.22, dt); this.key.position.set(x, 0, 0); this.key.rotation.x = 0; this.bit.rotation.x = Math.PI + ph;
    this.shank.mesh.rotation.x = ph + tw; this.shank.bend(p => { const t = clamp(-p.x / this.len); p.y -= tw * 0.5 * Math.sin(t * 2.6) * 0.2; });
    for (const w of this.wards) { this.ward(w); const G = s.G[w.i], cur = w.i === s.pass, want = s.done ? 0.9 : w.i < s.pass ? 0.72 : cur ? 1.05 : 0.5; w.dim = damp(w.dim, want, 5, dt); w.m.color.copy(w.m.userData.base).multiplyScalar(w.dim); w.m.envMapIntensity = 1.1 * w.dim; const lit = w.i < s.pass || s.done ? 1 : G.seen ? 0.75 + 0.2 * Math.sin(this.t * 5) : 0; w.edge.emissive.setRGB(1.5 * lit, 0.78 * lit, 0.26 * lit);
      if (G.drift && (w.slot || w.body)) { const off = this.X(s.gx(w.i)) - this.X(G.g), c = this.X(G.g); if (G.seen) { w.slot.position.x = off; w.body.bend(p => { p.x += off * clamp(1.6 - Math.abs(p.x - c) / 0.3); }); } } }
    if (s.soot.length !== this.nm) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), k = V(1, 1, 1); for (; this.nm < Math.min(280, s.soot.length); this.nm++) { const o = s.soot[this.nm], x = this.X(o.d); q.setFromAxisAngle(V(1, 0, 0), Math.PI + this.phi(o.i + 0.97) + 0.05); k.set(0.8 + 0.5 * Math.abs(Math.sin(this.nm * 7.1)), 1, 0.7 + 0.25 * Math.abs(Math.sin(this.nm * 3.3))); m.compose(V(0, RI + 0.004, -0.012).applyQuaternion(q).setX(x), q, k); this.marks.setMatrixAt(this.nm, m); } this.marks.count = this.nm; this.marks.instanceMatrix.needsUpdate = true; this.wear = 1; }
    const c = hit ? 1 : 0; this.heat = damp(this.heat ?? 0, c, 14, dt); this.tipm.emissive.setRGB(0.05 + this.heat * (0.9 + s.stress), 0.03 + this.heat * 0.42, 0.012 + this.heat * 0.12); this.tipm.color.setRGB(0.3 + 0.6 * this.wear, 0.28 + 0.55 * this.wear, 0.26 + 0.5 * this.wear); this.bitm.emissive.setRGB(s.stress * s.stress * 0.5, s.stress * s.stress * 0.08, 0);
    this.lamp.position.set(x, -Math.cos(ph) * 0.7, 0.35 - Math.sin(ph) * 0.5); this.lamp.intensity = 3 + this.heat; this.bolt.position.x = e * 0.5; const w = 0.03 * Math.sin(e * 3.14); this.glow.setRGB(w * 1.6, w, w * 0.4);
  }
}
