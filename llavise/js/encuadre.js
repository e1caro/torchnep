// The staging and the camera of a talk: who turns to whom, and from where it is seen. The rules are those of any film set. People turn, body and all,
// to whoever they talk to. The camera stays on one side of the line between them, so that in two pictures that follow each other one looks to the right
// and the other to the left: that, and nothing else, is what makes them look at each other. Whoever speaks stands off the middle with room in front of
// the face, above the box with the text, with the shoulder of the one who listens at the other edge whenever there is place for it.
import * as THREE from 'three';
import { TAU, clamp, damp } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), STANDING = new Set([null, undefined, 'hold', 'listen', 'point']), STONE = new Set(['cabeza', 'susona', 'mateo', 'irving']);   // these do not turn: they are part of a wall, or of a plinth
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), gap = (a, b) => Math.abs(((a - b) % TAU + TAU * 1.5) % TAU - Math.PI), towards = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);

export class Plano {
  constructor(eng) { this.eng = eng; this.eye = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 200); this.set = new Map(); this.reset(); }
  reset() { this.last = null; this.axis = null; this.lines = 0; }

  // ---------- the people
  canTurn(a) { return !!a && !a.film && !a.hidden && STANDING.has(a.pose) && !STONE.has(a.kind) && a.mode !== 'walk' && !a.frozen && !(a.enemy && a.state && a.state !== 'patrol' && a.state !== 'idle'); }
  /** Turn a body towards somebody, and remember how it stood. Whoever already faces them within `slack` stays as they are. */
  turn(a, to, slack = 0.12) {
    if (!this.canTurn(a) || !to || to === a || flat(a.pos, to.pos) < 0.05) return false; const y = towards(a, to), S = this.set.get(a) ?? { faceTo: a.faceTo ?? null, yaw: a.yaw, mine: null };
    if (gap(a.faceTo ?? a.yaw, y) < slack) return true; this.set.set(a, S); a.faceTo = S.mine = y; return true;
  }
  /** After the talk everybody goes back to what they were doing, unless someone has told them otherwise since. */
  strike() {
    for (const [a, S] of this.set) if (a.faceTo === S.mine) a.faceTo = S.faceTo ?? (a !== this.eng.player && a.mode === 'idle' ? S.yaw : null);
    this.set.clear(); this.eng.player.room = null; this.reset();
  }

  /** Every frame of a talk: the picture goes with whoever speaks if they walk, and when they have left it, or something has come between, it is cut to a new one. */
  tick(dt) {
    const L = this.last, cam = this.eng.cam; if (!L || cam.mode !== 'cine' || cam.cine !== L.cine) return; L.t += dt;
    const h = this.face(L.who), h2 = L.two && L.mate ? this.face(L.mate) : null; for (const k of ['x', 'y', 'z']) { L.now[k] = damp(L.now[k], h[k], 7, dt); if (h2) L.now2[k] = damp(L.now2[k], h2[k], 7, dt); }
    if (L.mate && !L.mate.hidden && L.U.ys > L.U.low) { const c = this.eng.gfx.camera, m = L.mate.head; m.y += 0.16; m.project(c); if (m.z < 1 && Math.abs(m.x) < 0.95 && m.y > 0.86 && m.y < 2) L.U.ys = Math.max(L.U.low, L.U.ys - (m.y - 0.86) * (L.t < 0.3 ? 1 : 1 - Math.exp(-6 * dt))); }   // they came nearer to the lens: it looks up until their head is in
    if ((L.look0 -= dt) > 0) return; L.look0 = 0.2; const lost = L.who.hidden || !this.seen(L.who); L.lost = lost ? L.lost + 0.2 : 0; if (L.lost > 0.35 && L.t > 0.9 && !L.who.hidden) { const t = L.tries ?? 0; if (t < 3 && this.frame(L.who, L.mate) && this.last) this.last.tries = t + 1; }
  }

  // ---------- the camera
  put(p, to, fov) { const c = this.eye, m = this.eng.gfx.camera; c.fov = fov; c.aspect = m.aspect; c.position.copy(p); c.lookAt(to); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; }
  /** Where to look from p so that the point s falls at (xs, ys) of the picture (-1..1). */
  aim(p, s, fov, xs, ys) {
    const t = Math.tan(fov / 114.592), dx = s.x - p.x, dz = s.z - p.z, D = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + Math.atan(xs * this.eng.gfx.camera.aspect * t), b = Math.atan2(s.y - p.y, D) - Math.atan(ys * t);
    return V(p.x + Math.sin(a) * D, p.y + Math.tan(b) * D, p.z + Math.cos(a) * D);
  }
  /** The free part of the picture: under the upper bar and above the text. */
  safe() {
    const H = innerHeight || 1, box = this.eng.ui.dlg?.getBoundingClientRect?.(); let lo = -0.46; if (box && box.height > 20 && box.top > H * 0.35) lo = clamp(1 - 2 * box.top / H, -0.8, 0.1); return [lo, 0.79];
  }
  face(a) { const s = a.head.clone(), h = a.height ?? 1.7; if (h < 1.2) s.y = a.vis.y + h * 0.6; if (a.kind === 'cabeza') s.y = a.vis.y + h * 0.4; return s; }

  /** Is this person properly in the picture that the scene holds now? */
  seen(a) {
    const cam = this.eng.cam, get = v => typeof v === 'function' ? v() : v; let p, to, fov; if (!a || a.hidden) return false;
    if (cam.mode === 'cine' && cam.cine) { p = get(cam.cine.from).clone(); if (cam.cine.move) p.addScaledVector(cam.cine.move, cam.cine.dur ? Math.min(cam.cine.t, cam.cine.dur) : cam.cine.t); to = get(cam.cine.to); fov = cam.cine.fov; } else return false;
    const s = this.face(a), q = s.clone().project(this.put(p, to, fov)), D = p.distanceTo(s), [lo, hi] = this.safe(), size = 0.24 * Math.max(1, (a.height ?? 1.7) / 1.8) / (D * Math.tan(fov / 114.592)); if (q.z > 1 || Math.abs(q.x) > 0.84 || q.y > hi || q.y < lo + size * 0.4 || size < 0.055) return false;
    const y = a.faceTo ?? a.yaw; if (Math.cos(y) * (p.z - s.z) + Math.sin(y) * (p.x - s.x) < -0.35 * D && STANDING.has(a.pose)) return false;   // a voice from the back of a head
    const hit = this.eng.phys.raycast(s, p, { staticOnly: true }); return !hit || hit.dist > D - 0.3 || hit.dist < 0.3;
  }

  /**
   * A picture of whoever speaks. Dozens of places are weighed: over the shoulder of the one who listens, the two of them from the side, a close picture.
   * A place is out when something solid stands between it and the face; the best few are looked at for real (gfx.peek), and more of them while the face is still hidden.
   */
  frame(speaker, listener, { open = false } = {}) {
    const own = speaker.film ?? listener?.film; if (own) return own(speaker, listener);
    const eng = this.eng, P = eng.phys, h = speaker.height ?? 1.7, b = Math.max(1, h / 1.8), s = this.face(speaker), mate = listener && listener !== speaker && !listener.hidden && flat(listener.pos, speaker.pos) < 7 && Math.abs(listener.pos.y - speaker.pos.y) < 3 ? listener : null, l = mate ? this.face(mate) : null;
    const yaw = speaker.faceTo ?? speaker.yaw ?? 0, look = V(Math.sin(yaw), 0, Math.cos(yaw)), e = l ? V(l.x - s.x, 0, l.z - s.z) : look.clone(), len = l ? e.length() : 0; if (l && len < 0.3) return false; e.normalize(); const n = V(e.z, 0, -e.x);
    const L = this.last, going = (speaker.speed ?? 0) > 0.4, same = L && eng.cam.mode === 'cine' && eng.cam.cine === L.cine && L.s.distanceTo(L.who === speaker ? s : L.l ?? s) < 0.35;
    if (same && !going && !P.raycast(s, eng.cam.pos)) { if (L.who === speaker && L.mate === mate && L.look.dot(look) > 0.75) { this.lines++; return true; } if (L.two && L.who === mate && L.mate === speaker && this.lines < 2) { this.lines++; return true; } }   // the picture of both holds for the first question and its answer
    // the line between them, and the side of it on which the camera lives
    const pair = mate && [speaker, mate], ax = this.axis, side = ax && pair && pair.includes(ax.a) && pair.includes(ax.b) ? Math.sign(ax.n.dot(n)) || 1 : 0;
    // through a grille or out of a niche: a thin solid right before the face does not count, the look at the picture will say what it hides
    const s0 = s.clone(), far = s.clone().addScaledVector(e, Math.min(len || 1.6, 1.6)), a0 = P.raycast(s, far), b0 = a0 && P.raycast(far, s); if (b0 && b0.dist > 0.05 && far.distanceTo(s) - a0.dist - b0.dist < 0.5) s0.copy(far).addScaledVector(e, -b0.dist + 0.06);
    const [lo, hi] = this.safe(), ys = lo + (hi - lo) * (speaker.kind === 'familiar' || speaker.kind === 'inquisidor' ? 0.42 : 0.6), A = eng.gfx.camera.aspect, xs = clamp(A * 0.19, 0.08, 0.36), people = [eng.player, ...eng.actors.list].filter(a => a !== speaker && a !== mate && !a.hidden && flat(a.vis, s) < 8), all = [];
    const add = (p, fov, sgn, kind, cost, xw = null) => {
      if (side && sgn && sgn !== side) cost += 0.9; const v = V(p.x - s.x, 0, p.z - s.z), dist = v.length(); if (dist < 0.5 || P.raycast(s0, p)) return; v.divideScalar(dist);
      const right = V(-(s.z - p.z) / dist, 0, (s.x - p.x) / dist), dirX = l ? Math.sign((l.x - s.x) * right.x + (l.z - s.z) * right.z) : Math.sign(look.dot(right)) || 1;   // to which side of the picture the face looks
      // the head of whoever listens is not cut off by the upper edge: when one of them sits and the other stands, the lens looks a little higher
      let yy = ys, over = 0; const point = () => (xw ? this.aim(p, xw, fov, 0, yy) : this.aim(p, s, fov, -dirX * xs, yy)), crown = () => { const m = l.clone(), c = this.put(p, point(), fov); m.y += 0.16; m.project(c); const w = l.clone().setY(l.y - 0.45).project(c); return m.z < 1 && Math.abs(m.x) < 0.95 && w.y > lo - 0.5 ? Math.max(0, m.y - 0.84) : 0; };
      if (l && (over = crown())) { yy = Math.max(lo + (hi - lo) * 0.22, ys - over * 1.05); over = crown(); for (let i = 0; i < 4 && over > 0.01 && fov < 50; i++) { fov = Math.min(50, fov * 1.09); over = crown(); } }
      const to = point(), c = this.put(p, to, fov), t = Math.tan(fov / 114.592), q = s.clone().project(c), size = 0.24 * b / (p.distanceTo(s) * t); let k = cost + Math.min(0.9, over * 1.6);
      if (q.z > 1 || Math.abs(q.x) > 0.8 || q.y > hi || q.y < lo) return; const off = Math.acos(clamp(v.dot(look), -1, 1)) * 57.3; k += Math.max(0, off - 52) / 60 * 0.6 + (off > 105 ? 0.8 : 0) + Math.abs(Math.log2(size / 0.15)) * 0.16;
      if (l) { const r = l.clone().project(c), dl = p.distanceTo(l), ls = 0.24 * Math.max(1, (mate.height ?? 1.7) / 1.8) / (dl * t), hit = P.raycast(l, p), vis = r.z < 1 && Math.abs(r.x) < 0.93 && r.y > lo - 0.1 && !(hit && hit.dist < dl - 0.3); k += vis ? 0 : len < 3 ? 0.4 : 0.16; if (vis && ls > 0.5) k += (ls - 0.5) * 1.5; if (r.z < 1 && dl < p.distanceTo(s) && Math.abs(r.x - q.x) < (ls * 0.62 + size * 0.5) / A && Math.abs(r.y - q.y) < ls + size) k += 1.6; if (dl < 0.42) k += 1; }
      const fx = (s.x - p.x) / dist, fz = (s.z - p.z) / dist; for (const a of people) { const px = a.vis.x - p.x, pz = a.vis.z - p.z, w = (px * fx + pz * fz) / dist; if (Math.abs(a.vis.y + (a.height ?? 1.7) / 2 - p.y) > 0.6 + (a.height ?? 1.7) / 2) continue; const B = Math.max(1, (a.height ?? 1.7) / 1.8); if (Math.hypot(px, pz) < 0.62 * B * B) k += 0.9; else if (w > 0.05 && w < 0.95 && Math.abs(px * fz - pz * fx) < 0.34 * B * B) k += 0.7; }
      all.push({ c: k, p, to, fov, sgn, two: kind === 2, lat: right, xs: xw ? 0 : -dirX * xs, ys: yy });
    };
    for (const sg of [1, -1]) {
      if (l && len < 4.2) {
        const top = l.y + clamp((l.y - s.y) / Math.max(0.6, len), -0.5, 0.5) * 0.8;
        for (const [back, lat, fov, cost] of [[0.95, 0.62, 36, 0], [0.75, 0.72, 40, 0.03], [1.3, 0.85, 32, 0.03], [0.6, 0.95, 40, 0.07], [1.6, 0.6, 28, 0.07], [0.2, 1.05, 40, 0.14]]) add(l.clone().addScaledVector(e, back).addScaledVector(n, sg * lat).setY(top + 0.05), fov, sg, 1, cost);
        const m = s.clone().add(l).multiplyScalar(0.5); for (const [deg, fov, cost] of [[62, 38, 0], [78, 38, 0.02], [48, 38, 0.05], [90, 44, 0.06]]) { const w = Math.max(1.7, (len / 2 * Math.sin(deg / 57.3) + 0.55) / (Math.tan(fov / 114.592) * A * 0.7)) + len / 2 * Math.cos(deg / 57.3); const d = e.clone().multiplyScalar(Math.cos(deg / 57.3)).addScaledVector(n, sg * Math.sin(deg / 57.3)); add(m.clone().addScaledVector(d, w).setY(Math.min(s.y, l.y) - 0.04), fov, sg, 2, cost + (open ? -0.3 : 0.24), m); }
      }
      for (const [deg, dist, fov, cost] of [[24, 1.9, 36, 0.05], [38, 2.3, 34, 0.06], [30, 1.45, 42, 0.12], [52, 1.9, 38, 0.14], [20, 1.15, 48, 0.26], [70, 1.6, 42, 0.3], [40, 2.6, 40, 0.3]]) { const d = look.clone().applyAxisAngle(UP, (sg * (e.x * look.x + e.z * look.z > 0 ? 1 : -1)) * deg / 57.3), p = s.clone().addScaledVector(d, dist * (h > 3 ? h * 0.62 : b)); p.y = s.y + (cost === 0.3 ? 0.7 : 0.04); add(p, h > 3 ? 50 : fov, Math.sign(d.dot(n)) || sg, 0, cost + (open && l ? 0.1 : 0.04)); }
    }
    if (!all.length) for (let i = 0; i < 16; i++) {   // walled in: the longest free look at the face there is
      const v = look.clone().applyAxisAngle(UP, i * Math.PI / 8).setY(0.12).normalize(), hit = P.raycast(s0, s0.clone().addScaledVector(v, 2.2 * b)), room = hit ? hit.dist - 0.25 : 2.2 * b; if (room > 0.55) { const p = s0.clone().addScaledVector(v, room), fov = room < 1.4 ? 55 : 44; all.push({ c: 3 - room * 0.5 - v.dot(look) * 0.6, p, to: this.aim(p, s, fov, 0, ys), fov, sgn: 0, lat: V(v.z, 0, -v.x) }); } }
    all.sort((x, y) => x.c - y.c); let best = null, looked = 0; for (const k of all.slice(0, 24)) { if (best && (best.c <= k.c || looked >= 7 && best.c < 1.9)) break; looked++; k.c += this.clutter(k.p, k.to, s, k.fov, mate); if (!best || k.c < best.c) best = k; }
    if (!best) { this.last = null; return false; }
    if (pair && !side) { const sg = Math.sign(V(best.p.x - s.x, 0, best.p.z - s.z).dot(n)) || 1; this.axis = { a: speaker, b: mate, n: n.clone().multiplyScalar(sg) }; }
    // someone on the move: the lens turns with them
    const U = { ys: best.ys ?? ys, low: lo + (hi - lo) * 0.2 }, now = s.clone(), now2 = l?.clone() ?? null, mid = V(), at = best.two && l ? () => this.aim(eng.cam.pos, mid.copy(now).add(now2).multiplyScalar(0.5), best.fov, 0, U.ys) : best.xs != null ? () => this.aim(eng.cam.pos, now, best.fov, best.xs, U.ys) : best.to; eng.cam.pos.copy(best.p);
    const ease = best.to.clone().sub(best.p).setY(0).normalize().multiplyScalar(0.018).addScaledVector(best.lat, 0.012 * (best.sgn || 1)); eng.cam.shot(best.p, at, { fov: best.fov, cut: true, move: ease, dur: 12 }); eng.cam.fov = best.fov;
    this.last = { who: speaker, mate, s: s.clone(), l: l?.clone() ?? null, look, two: best.two, cine: eng.cam.cine, now, now2, U, t: 0, look0: 0.2, lost: 0 }; this.lines = 0; eng.gfx.pK = 1; return true;   // the lights of a close shot are there from its first frame
  }
  /** What a picture from p loses to things nearer than the face at s: 0 for a clear view, 2 and more when the face itself is hidden. */
  clutter(p, aim, s, fov, mate) {
    const g = this.eng.gfx, w = 48, h = 27, D = p.distanceTo(s); let z; try { z = g.peek(p, aim, fov, mate?.char?.root ? [mate.char.root] : [], w, h); } catch (e) { return 0; }
    const q = s.clone().project(g._peek.cam), cx = Math.round((q.x * 0.5 + 0.5) * w - 0.5), cy = Math.round((q.y * 0.5 + 0.5) * h - 0.5); let near = 0, mid = 0, hid = 0;
    for (let y = 7; y < h - 3; y++) for (let x = 0; x < w; x++) { const v = z[y * w + x]; if (v < D * 0.6) near++; else if (v < D * 1.15 && Math.abs(x - cx) > 6) mid++; }
    for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= w || Y >= h || z[Y * w + X] < D - 0.45 * Math.max(1, D / 3)) hid++; }
    const n = w * (h - 10); return near / n * 1.8 + mid / n * 0.6 + (hid > 5 ? 2 : hid * 0.06);
  }
}
