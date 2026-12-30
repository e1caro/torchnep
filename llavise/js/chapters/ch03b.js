// Chapter 3b — La Alameda. A watchman with a boat, two statues who have not spoken since 1574, a drum of the sixth column that wants to roll,
// Caesar's chest with the plan of the thirteen gates, and a flight by water into a drain. The level is js/districts/alameda.js; the boats' routes,
// the reeds, the snags and the drum come from its handles.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, atan2, min, max, abs, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, ang = a => atan2(sin(a), cos(a));
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), Q0 = new THREE.Quaternion(), YW = -0.55, FOLLOW = { dist: 1.6, speed: 4.6 };
/** Calls fn(dt) at every step for as long as the chapter lasts. */
const every = (g, label, fn, end) => { let last = g.time; g.until(() => { const dt = min(0.1, g.time - last); last = g.time; if (dt > 0) fn(dt); return false; }, { timeout: 1e9, label }).catch(() => end?.()); };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const stand = (g, id, kind, [x, z, yaw = 0, y = 0], o = {}) => { const p = V(x, y, z); p.yaw = yaw * PI / 180; g.despawn(id); return g.spawn(id, kind, p, { fixed: true, ...o }); };
const madeja = g => { g.despawn('madeja'); const p = g.player.pos, m = g.spawn('madeja', 'madeja', V(p.x + 0.9, p.y, p.z + 0.5)); m.follow(g.player, FOLLOW); return m; };
/** The test player walks in a straight line, for the places the paths of the level do not know. */
const drive = (g, p, jump = false) => { const q = g.player.pos, d = flat(p, q) || 1; g.eng.game.hint = null; g.player.auto = { x: (p.x - q.x) / d, y: (p.z - q.z) / d, run: true, jump }; return d; };

// ---------- people in boats ----------
/** Whoever has a seat goes where the boat goes; the player too, on a floor that only this moves. The camera turns with the boat and can still be turned. */
function rig(g) {
  const w = g.world, H = w.handles, pl = g.player, cam = g.eng.cam, raft = w.phys.addKinematic([2.2, 0.2, 1.5], V(0, -60, 0), Q0), p = V(), seats = new Map(), dist = 4.4;
  const R = H.rig = { me: null, pitch: 0, lift: 0, behind: true, side: -0.3,
    put(id, B, t, s = 0, o = {}) { const a = g.actor(id); if (!a) return null; a.stop(); a.solid = false; a.setPose(o.pose ?? null); seats.set(id, { B, t, s, turn: 0, y: o.pose === 'sit' ? -0.1 : 0.06, ...o }); return a; },
    drop: (...ids) => ids.forEach(id => seats.delete(id)),
    board(B, t = -0.5, far = 6.2) { cam.free = () => Infinity; R.me = { B, t }; pl.frozen = true; pl.setPose('sit'); R.head = B.yaw + PI / 2; R.step(0); cam.dist = far; cam.snap(R.head); cam.yaw += R.side; cam.pitch = R.high = 0.3; },
    land(at, yaw = null) { R.me = null; delete cam.free; pl.frozen = false; pl.setPose(null); w.phys.setKinematic(raft, V(0, -60, 0), Q0); cam.dist = dist; g.place(at, yaw); },
    step(dt) {
      H.tick(dt, cam.cam.position); const F = H.ferry.g; F.position.y += R.lift; F.rotation.z += R.pitch;
      for (const B of H.boats) B.g.updateMatrixWorld();
      for (const [id, s] of seats) { const a = g.actor(id); if (!a) continue; p.set(s.t, s.y, s.s).applyMatrix4(s.B.g.matrixWorld); a.pos.copy(p); a.vis.copy(p); a.yaw = s.face ? atan2(s.face.x - p.x, s.face.z - p.z) : s.B.yaw + PI / 2 + s.turn; a.faceTo = null; a.char.root.position.copy(p); }
      if (!R.me) return; const h = R.me.B.yaw + PI / 2, dh = ang(h - R.head); R.head = h; p.set(R.me.t, -0.1, 0).applyMatrix4(R.me.B.g.matrixWorld);
      w.phys.setKinematic(raft, V(p.x, p.y - 0.1, p.z), Q0); pl.teleport(p, h); if (!pl.pose) pl.setPose('sit');
      if (cam.mode === 'follow') { cam.yaw += dh; if (R.behind && (cam.idle ?? 0) > 1.6) cam.pitch += (R.high - cam.pitch) * (1 - Math.exp(-dt * 1.4)), cam.yaw += ang(h + PI + R.side - cam.yaw) * (1 - Math.exp(-dt * 1.1)); }
    } };
  every(g, 'boats', R.step, () => { cam.dist = dist; delete cam.free; g.eng.game.tension = 0; });
  return R;
}
const along = (H, B, curve, s, L = curve.getLength(), off = 0, yaw = 0) => { const u = clamp(s / L), p = curve.getPointAt(u), t = curve.getTangentAt(u); H.put(B, p.x - t.z * off, p.z + t.x * off, atan2(t.x, t.z) - yaw); return p; };
const ring = (B, d) => { B.d = ((d % B.L) + B.L) % B.L; const p = B.track.getPointAt(B.d / B.L), t = B.track.getTangentAt(B.d / B.L); B.g.position.x = p.x; B.g.position.z = p.z; B.yaw = B.g.rotation.y = atan2(t.x, t.z) - PI / 2; return p; };
const SIDE = 0.34;      // the watchman stands off the middle, on the side of his pole
/** The watchman's pole: down, lean, and up again. k: how hard he works, 0 to rest it. */
const pole = (H, t, k) => { const P = H.ferry.pole; if (P) P.rotation.z = -0.1 + 0.34 * k * sin(t * 2.4); };
const sereno = (g, turn = 0, face = null) => { const a = g.spawn('sereno', 'sereno', [15, 0, -93], { fixed: true, name: 'El Sereno' }); g.world.handles.rig.put('sereno', g.world.handles.ferry, -2.3, SIDE, { turn, face }); return a; };
/** The boat waits at the mole with its stern to it, and he with it. */
const moored = g => { const H = g.world.handles; along(H, H.ferry, H.routes.huida, 0); sereno(g, PI); H.rig.step(0); };      // at once: what is offered at his side takes its place from him
/** Two officers in each of the two lantern boats. asFoes: the gauge of light and alarm works with them. */
function crew(g, asFoes) {
  const H = g.world.handles; H.rig.drop('ofi2', 'ofi4'); g.despawn('ofi2', 'ofi4'); [['familiar', 0, 1.15, 9], ['ofi2', 0, -1.9, 14], ['ofi3', 1, 1.15, 5], ['ofi4', 1, -1.9, 21]].filter(q => asFoes || q[2] > 0).forEach(([id, i, t, seed]) => { g.despawn(id); const B = H.patrolBoats[i], o = { seed, fixed: true, passive: true, mute: true, name: 'Familiar' }, at = [B.g.position.x, 0, B.g.position.z];
    asFoes ? g.enemy(id, 'familiar', at, o) : g.spawn(id, 'familiar', at, o); H.rig.put(id, B, t, 0); });
}
function grinders(g) {
  const H = g.world.handles, B = H.chasers; B.g.visible = true; B.lamp.intensity = 1.6; for (const [id, name, t, o] of [['amolao', 'Don Amolao', 1.0, {}], ['chiflo', 'El Chiflo', -1.4, { pose: 'sit' }]]) { g.spawn(id, id, [15, 0, -9], { fixed: true, name }); H.rig.put(id, B, t, 0, o); }
}

// ---------- the four who stand on columns ----------
/** They talk like anybody else in the ink: each has an entry among the people of the level, with a face, and its own way of being filmed. */
function statues(g) {
  const H = g.world.handles, eng = g.eng, pl = g.player, A = eng.actors, S = {}, v = V(); let n = 0, m = 0;
  for (const [id, key, name] of [['hercules', 'hercules', 'Hércules'], ['cesar', 'cesar', 'César'], ['leonuno', 'leon1', 'León Uno'], ['leondos', 'leon2', 'León Dos']]) {
    const st = H.statues[key], at = H.points[key], lion = key.startsWith('leon'), tall = lion && st ? new THREE.Box3().setFromObject(st.group).max.y - at.y : 1.1, yaw = st?.group.rotation.y ?? PI, rest = st?.arm?.rotation.clone(), root = new THREE.Object3D();
    if (st) st.busy = true;
    const a = S[id] = { id, kind: 'estatua', name, o: {}, pos: at.clone(), vis: at.clone(), yaw, height: lion ? tall : 2.7, talk: false, solid: false, hidden: false, pose: null, char: { root, height: 2.7 }, speed: 0,
      aim: null, get look() { return this.aim; }, set look(v) { this.aim = v?.isVector3 ? v : null; },   // only a place the script names: the talk gives everybody a function that says where the speaker is, and a head of stone does not follow it
      stop() { return this; }, setPose() { return this; }, setTalk(on) { this.talk = on; return this; }, face() { return this; }, hide() { return this; }, teleport() { return this; }, update() {}, dispose() {},
      get head() { return st?.head ? st.head.getWorldPosition(V()).add(v.set(0, 0.24, 0)) : V(at.x, at.y + (lion ? tall * 0.84 : 2.4), at.z); } };
    let hx = 0, hy = 0, turn = 0, tk = 0, was = null;
    a.live = dt => {      // the head, a nod while it talks, and the arm that helps
      if (!st?.head) return; const other = id === 'hercules' ? S.cesar : S.cesar === a ? S.hercules : null, col = g.flag('columnas'), at2 = a.look ?? (other && (col === 'paz' || col === 'tablas') ? other.head : null), slow = id === 'hercules' ? 0.75 : 1.1;
      let ty = id === 'hercules' ? -0.12 : 0.28, tx = id === 'hercules' ? -0.34 : -0.03, tt = 0; if (at2) { const y = ang(atan2(at2.x - a.pos.x, at2.z - a.pos.z) - yaw); ty = clamp(y, -1, 1); tt = clamp(y - ty, -0.6, 0.6); tx = 0.02; }
      if (!!at2 !== was) { if (was !== null && !g.resuming) { g.sfx('stone_move', a.head); eng.fx.burst(a.head.add(V(0, -0.3, 0)), { n: 16, color: 0xb9ad98, speed: 0.7, life: 1.2, gravity: 2 }); } was = !!at2; }
      const k = dt > 1 ? 1 : 1 - Math.exp(-dt * slow); hx += (tx - hx) * k; hy += (ty - hy) * k; turn += (tt - turn) * k; tk += ((a.talk ? 1 : 0) - tk) * (1 - Math.exp(-dt * 5));
      const t = g.time; st.group.rotation.y = yaw + turn; st.head.rotation.set(hx + tk * 0.05 * sin(t * 5.1) * sin(t * 1.7), hy + tk * 0.05 * sin(t * 1.3), tk * 0.02 * sin(t * 2.3), 'YXZ'); if (st.arm && rest) st.arm.rotation.set(rest.x + tk * 0.1 * sin(t * 2.1), rest.y, rest.z + tk * 0.07 * sin(t * 1.6 + 1)); };
    a.film = (sp, li) => {
      const cam = eng.cam, y = st ? st.group.rotation.y : yaw, f = V(sin(y), 0, cos(y)), r = V(f.z, 0, -f.x), F = a.head, side = id === 'cesar' || id === 'leonuno' ? 1 : -1, pair = id === 'hercules' ? S.cesar : id === 'cesar' ? S.hercules : null;
      if (sp === a) {
        if (pair && (a.look || g.flag('columnas'))) { const c = a.head.add(pair.head).multiplyScalar(0.5), near = m++ % 2 === 0;      // the two of them in one picture, and now and then one alone
          if (near) return void cam.shot(V(c.x + (F.x - c.x) * 0.3, c.y - 1.1, c.z - 8.2), V(c.x, c.y - 0.7, c.z), { fov: 52, cut: true, move: V(0, 0.03, 0) }), true; }
        const [fw, sd, dy, ty, tx, fov] = lion ? [3.1, 1.6, 0.1, -0.3, 0.3, 36] : [[3.3, 1.5, -0.5, -0.22, 0.35, 34], [2.3, -1.25, -1.15, -0.02, -0.2, 40], [1.9, 2.1, 0.1, -0.12, 0.2, 30], [5.4, -2.6, -3.4, -0.75, -0.4, 34]][m++ % 4];
        cam.shot(F.clone().addScaledVector(f, fw).addScaledVector(r, side * sd).add(V(0, dy, 0)), F.clone().addScaledVector(r, side * tx).add(V(0, ty, 0)), { fov, cut: true, move: V(r.x * -0.04 * side, 0, r.z * -0.04 * side) }); return true; }
      if (sp !== pl) return false;
      const h = sp.head, c = V(a.pos.x - h.x, 0, a.pos.z - h.z).normalize(), q = V(c.z, 0, -c.x);
      if (n++ % 3 === 0 && a.pos.z - h.z > 1.2) cam.shot(F.clone().addScaledVector(f, 0.9).addScaledVector(r, side * 1.25).add(V(0, 0.55, 0)), h.clone().add(V(0, -0.5, 0)), { fov: 30, cut: true });      // from up there, over the shoulder: the height he will not look at
      else cam.shot(h.clone().addScaledVector(q, side * 1.75).addScaledVector(c, 0.75).add(V(0, -0.35, 0)), h.clone().addScaledVector(c, -0.12).add(V(0, 0.04, 0)), { fov: 38, cut: true });
      return true; };
    A.by[id] = a; A.list.push(a);
  }
  every(g, 'statues', dt => { for (const k in S) S[k].live(dt); }); for (const k in S) S[k].live(9); H.gente = S;
}
/** Stand under one of them and talk. */
async function up(g, id, knot) {
  const pl = g.player, a = g.actor(id), at = g.pt(id === 'hercules' ? 'col_h' : 'col_c'), m = g.actor('madeja'), s = id === 'hercules' ? 1 : -1;
  await g.cine(async () => {
    await g.walk(at, { r: 0.35 }); pl.faceTo = atan2(a.pos.x - pl.pos.x, a.pos.z - pl.pos.z); if (m && m.pos.distanceTo(pl.pos) > 3) m.teleport(V(at.x + s * 1.2, at.y, at.z - 0.5)); m?.stop(); m?.face(a.pos);
    // from below, past whatever stands there: the first place from which she can be seen
    const from = [[3.1, 0.5, -7.4], [3.1, 1.5, -7.4], [2.0, 1.3, -6.6], [-2.4, 1.3, -7.2], [3.4, 2.6, -7.0]].map(([x, y, z]) => V(a.pos.x + s * x, y, a.pos.z + z)), seen = q => { const h = g.eng.phys.raycast(q, pl.head, { staticOnly: true }), f = g.eng.phys.raycast(q, a.head.setY(2.2), { staticOnly: true }); return !h && (!f || f.dist > 2.5); };
    if (knot !== 'recado1') g.eng.cam.shot(from.find(seen) ?? from[4], a.head.add(V(-s * 0.6, -2.4, 0)), { fov: 52, cut: true, move: V(-s * 0.06, 0.1, 0) });
    await g.say(knot);
  });
  m?.follow(pl, FOLLOW);
}

// ---------- the plan of the wall ----------
/** A sheet the size of a bed: the wall, thirteen gates and the line that leaves each one. */
function parchment(g) {
  const W = 1024, Hh = 768, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), gr = x.createRadialGradient(W / 2, Hh / 2, 120, W / 2, Hh / 2, 640); let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  gr.addColorStop(0, '#d9c49a'); gr.addColorStop(0.75, '#c2a776'); gr.addColorStop(1, '#8d6f45'); x.fillStyle = gr; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,60,25,${r() * 0.07})`; x.beginPath(); x.arc(r() * W, r() * Hh, r() * 14, 0, 7); x.fill(); } x.strokeStyle = 'rgba(80,55,25,.28)'; x.lineWidth = 2; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(W * i / 4, 0); x.lineTo(W * i / 4 + r() * 6, Hh); x.stroke(); } for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(0, Hh * i / 3); x.lineTo(W, Hh * i / 3 + r() * 6); x.stroke(); }
  const P = Array.from({ length: 52 }, (_, i) => { const a = i / 52 * PI * 2, q = 1 + 0.1 * sin(a * 2 + 1) + 0.05 * sin(a * 5); return [W * 0.5 + cos(a) * 250 * q, Hh * 0.5 + sin(a) * 190 * q]; }); x.lineJoin = 'round'; x.strokeStyle = '#4a2c12'; x.lineWidth = 9; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.stroke(); x.strokeStyle = '#d9c49a'; x.lineWidth = 3.4; x.stroke(); x.fillStyle = '#4a2c12'; P.forEach(([a, b], i) => { if (i % 2) x.fillRect(a - 6, b - 6, 12, 12); });
  x.strokeStyle = 'rgba(58,92,120,.75)'; x.lineWidth = 13; x.beginPath(); x.moveTo(W * 0.1, 0); x.bezierCurveTo(W * 0.24, Hh * 0.3, W * 0.13, Hh * 0.62, W * 0.4, Hh); x.stroke();
  for (let i = 0; i < 13; i++) { const j = i * 4, [a, b] = P[j], dx = a - W / 2, dy = b - Hh / 2, l = Math.hypot(dx, dy), last = i === 7; x.fillStyle = last ? '#8b1f1a' : '#4a2c12'; x.fillRect(a - 12, b - 12, 24, 24); x.fillStyle = '#d9c49a'; x.beginPath(); x.arc(a, b + 3, 6, PI, 0); x.fill(); x.fillRect(a - 6, b + 3, 12, 9); x.strokeStyle = last ? '#8b1f1a' : '#5a3718'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(a + dx / l * 16, b + dy / l * 16); const e = last ? 62 : 420; x.quadraticCurveTo(a + dx / l * e * 0.5 + (r() - 0.5) * 60, b + dy / l * e * 0.5 + (last ? 0 : (r() - 0.5) * 60), a + dx / l * e, b + dy / l * e); x.stroke(); if (last) { x.fillStyle = '#6d1512'; x.beginPath(); x.arc(a + dx / l * 118, b + dy / l * 118, 9, 0, 7); x.fill(); } }
  for (const [a, b, s] of [[0.44, 0.42, 30], [0.56, 0.52, 22], [0.5, 0.6, 18], [0.6, 0.38, 16], [0.4, 0.55, 16]]) { x.fillStyle = '#6b4722'; x.fillRect(W * a - s / 2, Hh * b - s, s, s); x.beginPath(); x.moveTo(W * a - s / 2 - 3, Hh * b - s); x.lineTo(W * a, Hh * b - s * 1.7); x.lineTo(W * a + s / 2 + 3, Hh * b - s); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const geo = new THREE.PlaneGeometry(1.72, 1.28, 24, 12), q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.035 * sin(q.getX(i) * 5.2) + 0.025 * sin(q.getY(i) * 6 + 1)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 })); m.castShadow = true; const p = g.pt('arca'); m.position.set(p.x, p.y + 0.86, p.z - 0.62); m.rotation.x = -0.95; g.world.root.add(m);
  g.world.point('plano', p.x, p.z - 0.62, p.y + 0.86); g.world.point('cam_plano', p.x + 0.1, p.z + 0.4, p.y + 2.05); return m;
}
const GOAL = (g, fn, label = '', kind = 'goal') => g.ui.marker('goal', fn, { label, kind });

export default {
  title: 'La Alameda', sub: 'De Abajo · la laguna que Arriba secaron · las doce menos cuarto', district: 'alameda', music: 'alameda', start: 'start',
  caught: { familiar: '«Circulen. La laguna es del Oficio, y la noche también.»', fall: 'El agua de la laguna no tiene fondo, dicen. Sí que lo tiene.' },
  setup(g) {
    const w = g.world, H = w.handles; rig(g); statues(g); g.loop('water', true, 'mole'); crew(g, false);
    const p = g.pt('puesto3'); g.spawn('paqui', 'folk', V(p.x + 0.9, p.y, p.z + 0.5), { seed: 7, name: 'Paqui' }); g.thing('shop', '@paqui', 'Comprar', () => g.shop());
    g.thing('garita', 'garita', 'Llamar a la garita', async () => { g.sfx('door_creak', '@player'); g.toast('No contesta nadie. El sereno anda en la barca.'); }, { r: 1.8 });
    g.thing('aguaducho', 'quiosco', 'Beber agua', async () => { g.sfx('step_water', '@player', { vol: 0.35, pitch: 1.8 }); g.toast('Agua fresquita, con una mijita de anís.'); }, { r: 1.8 });
  },
  beats: [
    // ------------------------------------------------------------ the street goes into the water
    { id: 'orilla', at: 'start',
      setup(g) {
        const H = g.world.handles; along(H, H.ferry, H.routes.ida, 0); sereno(g, 0, g.pt('orilla')); madeja(g);
        // the Giganta does not go in boats: she stands on the first roof there is near the jetty
        let q = null; for (const [x, z] of [[37, -92], [39, -90], [40, -93], [36, -88], [41, -87], [38, -84], [35, -112], [38, -114]]) { const y = g.eng.phys.groundY(x, z, 24, 2); if (y > 4) { q = [x, z, y]; break; } }
        const a = q ? stand(g, 'giganta', 'giganta', [q[0], q[1], -90, q[2]], { name: 'La Giganta' }) : stand(g, 'giganta', 'giganta', [38, -106, -70], { name: 'La Giganta', hidden: true }); a.solid = false;
        if (q) a.film = sp => { if (sp !== a) return false; const h = a.head; g.eng.cam.shot(V(h.x - 7.5, h.y - 4.6, h.z - 2.4), h.clone().add(V(0, -0.7, 0)), { fov: 40, cut: true }); return true; };
      },
      async run(g) {
        const H = g.world.handles, pl = g.player;
        g.objective('Acércate al hombre del farol apagao', 'orilla'); await g.reach('orilla', { r: 2.2 }); g.objective(null);
        await g.cine(async () => { const s = g.actor('sereno'), m = g.actor('madeja'), o = g.pt('orilla'); await g.walk([o.x + 0.4, 0.1, o.z], { r: 0.4 }); pl.faceTo = atan2(s.pos.x - pl.pos.x, s.pos.z - pl.pos.z); m.stop(); m.teleport(V(o.x + 1.6, 0.1, o.z - 0.5)); m.face(s.pos); { const c = V(o.x - s.pos.x, 0, o.z - s.pos.z).normalize(), q = V(c.z, 0, -c.x); g.eng.cam.shot(V(s.pos.x, 1.5, s.pos.z).addScaledVector(c, 4.6).addScaledVector(q, 1.3), V(s.pos.x, 1.15, s.pos.z).addScaledVector(q, -0.35), { fov: 36, cut: true, move: V(-c.x * 0.06, 0, -c.z * 0.06) }); } await g.say('orilla'); await g.fadeOut(0.5); });
      } },

    // ------------------------------------------------------------ the crossing
    { id: 'barca', at: 'orilla',
      setup(g) { const H = g.world.handles; g.despawn('giganta'); crew(g, true); sereno(g, 0); along(H, H.ferry, H.routes.ida, g.flag('c03b_junco') ? 15.2 : 0); },
      async run(g) {
        const w = g.world, H = w.handles, R = H.rig, f = H.ferry, C = H.routes.ida, L = C.getLength(), [A, B] = H.patrolBoats, pl = g.player, G = g.eng.game, cam = g.eng.cam, inp = g.eng.input, REED = 15.2, HUMP = 40, V0 = [A.v, B.v];
        let s = g.flag('c03b_junco') ? REED : 0, v = 0, last = g.time, t = 0, low = false; const at = () => along(H, f, C, s, L), tick = () => { const dt = min(0.1, g.time - last); last = g.time; t += dt; return dt; };
        const duck = on => { if (on !== low) { low = on; R.put('sereno', f, -2.3, SIDE, { pose: on ? 'sit' : null }); } };
        g.despawn('madeja'); g.spawn('madeja', 'madeja', [16, 0, -92], { fixed: true }); at(); R.put('madeja', f, 0.75, 0, { pose: 'sit' }); R.board(f); g.music('sigilo', { hold: true }); await g.fadeIn(0.7);
        if (s < REED) {      // the first stretch he does alone, singing the hour, and puts the boat among the reeds as the lantern comes
          let best = 1e9, dA = 0; for (let i = 0; i < 200; i++) { const d = flat(A.track.getPointAt(i / 200), H.reeds[0]); if (d < best) { best = d; dA = i / 200 * A.L; } } A.held = true; const said = aside(g, 'barca'); let quiet = false; said.then(() => { quiet = true; });
          await g.until(() => { const dt = tick(); v += clamp(min(1.06, (REED - s) * 0.9 + 0.08) - v, -dt, dt * 0.8); s = min(REED, s + v * dt); at(); pole(H, t, v); duck(s > REED - 2.4); ring(A, dA - A.v * max(0, (REED - s) / 1.0)); if (s > REED - 5 && cam.idle > 1) { R.behind = false; cam.yaw += ang(atan2(f.g.position.x - A.g.position.x, f.g.position.z - A.g.position.z) - cam.yaw) * dt * 0.9; } return quiet && s > REED - 0.4; }, { label: 'reeds', timeout: 90, bot: () => {} });
          await g.say('barca.junco', { free: true, cam: 'keep' }); g.flag('c03b_junco', true); R.behind = true;
        }
        A.held = false; duck(false); v = 0; g.toast('Hacia delante y el sereno empuja; suelta y la barca se para. En los juncos, y debajo del puente, no te ven.', { sec: 7 }); g.objective('Cruza la laguna sin que te pille la luz', 'desembarco');
        // the player says when he pushes. What gives them away: a lantern near, more so the faster they go
        let seen = 0, said = 0, talk = null, splash = 0; const cues = [[19, 'barca.voz'], [57, 'barca.cerca']], men = [['familiar', 'ofi2'], ['ofi3', 'ofi4']];
        const end = await g.until(() => {
          const dt = tick(), on = g.bot ? 1 : inp.move.y > 0.25 && pl.control ? 1 : 0, back = !g.bot && inp.move.y < -0.25, want = min(on ? (inp.down('run') ? 3.5 : 2.6) : 0, Math.sqrt(max(0, L - s)) * 0.8 + 0.12);
          v += clamp(want - v, -dt * (back ? 3 : 1.5), dt * 1.3); if (L - s < 3 && v < 0.25) v = 0.25; s = min(L, s + v * dt); at(); pole(H, t, on); duck(abs(s - HUMP) < 3.6); R.high = abs(s - 2 - HUMP) < 9 ? 0.46 : 0.3; if (on && (splash -= dt) < 0) { splash = 2.6; g.sfx('splash', '@sereno', { vol: 0.16, pitch: 0.8 }); }
          if (cues.length && s >= cues[0][0] && !talk) { talk = aside(g, cues.shift()[1]); talk.then(() => { talk = null; }); }
          const me = f.g.position, hid = H.reeds.some(q => flat(q, me) < q.r + 0.4); let k = -0.3, who = -1;
          [A, B].forEach((P, i) => { const d = flat(P.lamp.pos, me), far = 6.5 + v * 2.5; if (d < far && !(hid && d > 2.8)) { const e = V(me.x, 0.7, me.z); if (!g.eng.phys.raycast(P.lamp.pos, e, { staticOnly: true })) { const q = (1 - d / far) * 0.55 + 0.08; if (q > k) { k = q; who = i; } } } });
          seen = clamp(seen + k * dt); [A, B].forEach((P, i) => { P.v = V0[i] * (who === i && seen > 0.3 ? 0.35 : 1); for (const id of men[i]) { const e = g.actor(id); if (e) e.aware = who === i || seen < 0.05 ? seen : min(e.aware, seen); } });
          if (who >= 0 && seen > 0.42 && g.time - said > 6) { said = g.time; g.bark('@' + men[who][0], ['¡Alto! ¿Quién navega?', '¿Quién va por el agua?', '¡Una sombra a estribor!'][Math.floor(t) % 3]); g.sfx('alert_q', '@' + men[who][0]); }
          return seen >= 1 && !g.bot ? 'caught' : s >= L - 0.03;
        }, { label: 'crossing', timeout: 240, bot: () => {} });
        A.v = V0[0]; B.v = V0[1];
        if (end === 'caught') { g.sfx('whistle', '@familiar'); await g.fail('La luz te pilla en mitad del agua. Una chaqueta amarilla, de noche y en barca, es casi una declaración.'); }
        g.objective(null); g.music('bed');
        await g.cine(async () => { g.shot([-10.4, 1.5, -10.6], () => V(f.g.position.x, 0.5, f.g.position.z + 1.5), { fov: 46, move: [0.05, 0.02, 0] }); g.sfx('crate', '@sereno', { vol: 0.5 }); await g.wait(1.5); await g.fadeOut(0.4); R.land('desembarco'); R.drop('madeja'); crew(g, false); moored(g); madeja(g); await g.fadeIn(0.5); g.shot([-8, 1.0, -13.2], [-8, 9.6, -5], { fov: 62, move: [0, 0.25, 0] }); await g.wait(3); });
      } },

    // ------------------------------------------------------------ nine paces apart
    { id: 'columnas', at: 'desembarco',
      setup(g) { crew(g, false); moored(g); madeja(g); lions(g); },
      async run(g) {
        g.objective('Habla con el del garrote', 'col_h'); await g.use('hablaH', { at: 'col_h', label: 'Llamar al de arriba', r: 2 }); g.objective(null); await up(g, 'hercules', 'hercules1');
        g.objective('Habla con el del laurel', 'col_c'); await g.use('hablaC', { at: 'col_c', label: 'Llamar al otro', r: 2 }); g.objective(null); await up(g, 'cesar', 'cesar1');
      } },
    { id: 'recados', at: 'col_c',
      setup(g) { },
      async run(g) {
        const go = async (id, knot, obj, label) => { const at = id === 'hercules' ? 'col_h' : 'col_c'; g.objective(obj, at); await g.use(knot, { at, label, r: 2 }); g.objective(null); await up(g, id, knot); };
        g.music('bulla', { level: 0.6 });
        await go('hercules', 'recado1', 'Llévale el recao a Hércules', 'Dar el recao'); await go('cesar', 'recado2', 'Llévale la respuesta a César', 'Dar la respuesta'); await go('hercules', 'recado3', 'Y otra vez a Hércules', 'Dar el último recao');
      } },

    // ------------------------------------------------------------ what is round wants to go
    { id: 'tambor', at: 'mole',
      setup(g) { },
      async run(g) {
        const H = g.world.handles, D = H.drum, pl = g.player, s = g.actor('sereno'), at = V(s.pos.x + 0.3, 0.4, -9.3);
        g.objective('Pregúntale al sereno por el escalón'); await g.use('escalon', { at, label: 'Preguntar por el escalón', r: 2.4 }); g.objective(null);
        await g.cine(async () => { pl.faceTo = atan2(s.pos.x - pl.pos.x, s.pos.z - pl.pos.z); const say = g.say('tambor'); await say; g.shot('cam_tambor', [2.65, -0.2, -13.6], { fov: 46, move: [0.03, 0, 0.12] }); await g.wait(3); });
        g.objective('Empuja la rueda de piedra hasta el plinto'); g.toast('Ponte detrás y camina contra ella. En la subía no la sueltes, que se vuelve.', { sec: 6 }); GOAL(g, () => V(D.x, 1.5, D.z), 'Empujar');
        let roll = 0, last = g.time, step = 0;
        await g.until(() => {
          const dt = min(0.05, g.time - last); last = g.time; const p = pl.pos, behind = p.z < D.z - 0.4 && D.z - p.z < 1.5 && abs(p.x - D.x) < 1.2 && p.y < 0.2; D.push = behind && pl.wish.z > 0.25 ? min(1, pl.wish.z / 1.6) : 0; D.step(dt);
          if (abs(D.v) > 0.15 && (roll -= dt) < 0) { roll = 0.55; g.sfx('stone_move', [D.x, 0, D.z], { vol: clamp(abs(D.v) * 0.6, 0.2, 0.7) }); g.burst([D.x, YW, D.z + 0.6], { n: 8, color: 0x9fd8e8, speed: 1.2, life: 0.5, gravity: 7 }); }
          return D.there;
        }, { label: 'drum', timeout: 90, bot: () => { const W = [[0.35, -8.9], [0.35, -12.6], [0.35, -16], [2.65, -16.2]]; if (step < 4) { if (drive(g, { x: W[step][0], z: W[step][1] }) < 0.5) step++; } else drive(g, { x: D.x, z: D.z + 3 }); } });
        pl.auto = null; g.ui.marker('goal', null); g.objective(null); D.push = 0; g.flag('c03b_tambor', true); g.sfx('gate_slam', [D.x, 0, D.z]); g.shake(0.35); g.burst([D.x, YW, D.z], { n: 40, color: 0x9fd8e8, speed: 3.4, life: 0.8, gravity: 8 });
        g.bark('@sereno', '¡Sin salpicar, he dicho!'); await g.wait(1.4);
      } },

    // ------------------------------------------------------------ a chest with a condition
    { id: 'arca', at: 'mole',
      setup(g) { const D = g.world.handles.drum; if (!D.there) D.set(D.to); },
      async run(g) {
        const pl = g.player, p = g.pt('arca'), foot = { type: 'reach', pos: V(0.9, 0.1, -4.8) }; let step = 0;
        g.objective('Sube al plinto por la rueda, y al arca', 'arca');
        await g.until(() => pl.pos.y > 1 && flat(pl.pos, p) < 2, { label: 'climb', timeout: 60, bot: () => { const W = [[0.9, -4.8], [2.5, -4.8], [5.0, -4.5]]; if (pl.pos.y < -0.1 && pl.grounded) step = 0; if (step === 0 && (pl.pos.y < 0.05 || flat(pl.pos, { x: W[0][0], z: W[0][1] }) > 1.6)) { if (pl.auto && !pl.auto.bot) pl.auto = null; g.eng.game.hint = foot; return; } if (drive(g, { x: W[step][0], z: W[step][1] }, step === 2 && pl.pos.x > 2.9 && pl.pos.y < 0.8) < 0.45 && step < 2) step++; } });
        pl.auto = null; await g.use('arca', { at: 'arca', label: 'Mirar el arca', r: 1.6 }); g.objective(null);
        await g.cine(async () => { g.place([p.x - 0.1, p.y, p.z + 0.12], PI); g.eng.cam.shot(V(p.x - 1.5, p.y + 1.7, p.z + 1.1), V(p.x + 0.1, p.y + 0.35, p.z - 0.8), { fov: 44, cut: true, move: V(0.05, -0.04, 0) }); await g.say('arca'); });
        for (;;) { pl.faceTo = PI; pl.setPose('kneel'); let ok = false; try { ok = await g.lockpick({ pins: 4, kind: 'hierro', title: 'El arca de César', id: 'ch03b/arca' }); } finally { pl.setPose(null); pl.faceTo = null; } if (ok) break; g.sfx('pin_fail', 'arca'); g.toast('La tapita vuelve a su sitio, como si na.'); await g.wait(0.7); await g.use('arca', { at: 'arca', label: 'Otra vez', r: 1.6 }); }
        g.music('st_key'); g.sfx('lock_open', 'arca'); g.codex('el_plano');
        await g.cine(async () => {
          await g.fadeOut(0.35); g.place([p.x - 0.45, p.y, p.z + 0.25], PI); const m = stand(g, 'madeja', 'madeja', [p.x + 0.42, p.z + 0.02, 195, p.y]), sheet = parchment(g); pl.faceTo = PI; g.music('hilo'); await g.fadeIn(0.4); await g.say('plano'); await g.fadeOut(0.4); sheet.visible = false; m.hide(); g.place('mole', PI); madeja(g); await g.fadeIn(0.5); });
        g.toast('El plano de la cerca. Se mira en Pausa, en «Plano».', { sec: 5 });
      } },

    // ------------------------------------------------------------ the thirteenth, and a whistle over the water
    { id: 'goles', at: 'mole',
      setup(g) { },
      async run(g) {
        const H = g.world.handles, B = H.chasers;
        g.objective('Pregúntale a Hércules por la trece', 'col_h'); await g.use('goles', { at: 'col_h', label: 'Preguntar por la trece', r: 2 }); g.objective(null); await up(g, 'hercules', 'goles');
        await g.cine(async () => { chasersWait(g); grinders(g); g.music('silence', { sec: 0 }); g.shot([-1.6, 2.1, -8.4], () => V(B.g.position.x, 0.9, B.g.position.z), { fov: 30, move: [0.05, 0, 0] }); await g.wait(1.2); g.release(); await g.say('chiflo'); });
      } },

    // ------------------------------------------------------------ the flight
    { id: 'huida', at: 'mole',
      setup(g) { chasersWait(g); grinders(g); g.world.it('leones') && (g.world.it('leones').enabled = false); },
      async run(g) {
        const w = g.world, H = w.handles, R = H.rig, f = H.ferry, c = H.chasers, C = H.routes.huida, L = C.getLength(), pl = g.player, G = g.eng.game, inp = g.eng.input;
        g.music('persecucion', { hold: true }); g.objective('¡A la barca!', 'desembarco'); await g.reach('desembarco', { r: 1.8 }); g.objective(null);
        await g.fadeOut(0.25); g.despawn('madeja'); g.spawn('madeja', 'madeja', [-4, 0, -12], { fixed: true }); along(H, f, C, 0, L); R.put('sereno', f, -2.3, SIDE); R.put('madeja', f, 0.75, 0, { pose: 'sit' }); R.side = -0.2; R.board(f, -0.5, 7.4); g.eng.cam.pitch = R.high = 0.4; await g.fadeIn(0.25);
        g.objective('¡Esquiva los álamos ahogaos!'); g.toast('A un lao y a otro. Que no os cojan.', { sec: 4 });
        // K: how the grinders come up behind, from the east side, until they are on the same way
        const J = 11, K = new THREE.CatmullRomCurve3([[8.5, -16], [7.6, -19.2], [5.4, -21.6], [C.getPointAt(J / L).x, C.getPointAt(J / L).z]].map(([x, z]) => V(x, 0, z)), false, 'centripetal'), KL = K.getLength(), HUMPS = [45.3, 76.5, 94.8], MOUTH = L - 13;
        const way = C.getPoints(120); for (const B of H.patrolBoats.slice(0, 2)) { let best = -1; for (let i = 0; i < 60; i++) { const p = B.track.getPointAt(i / 60), d = Math.min(...way.map(q => flat(p, q))); if (d > best) { best = d; B.d = i / 60 * B.L; } } B.held = true; ring(B, B.d); }
        let s = 0, o = 0, vo = 0, v = 0, cs = J - KL, co = 0, vc = 0, hit = 0, last = g.time, t = 0, low = false, talk = null, roll = 0, near = 0; const snags = H.snags.map(q => ({ ...q })), cues = [[0.3, 'huida'], [37.5, 'huida.puente'], [70, 'huida.rema'], [119, 'huida.oscuro']];
        const end = await g.until(() => {
          const dt = min(0.05, g.time - last); last = g.time; t += dt; hit = max(0, hit - dt);
          // forward by itself; the player leans it to one side or the other
          v += clamp((hit > 0.55 ? 1.4 : 5.7) - v, -dt * 9, dt * 2.3); s += v * dt; let x = pl.control ? inp.move.x : 0;
          if (g.bot) { const q = snags.find(q => q.s > s - 1 && q.s < s + 15), to = q ? (q.o > 0 ? q.o - 1.75 : q.o + 1.75) : 0; x = clamp((to - o) * 2, -1, 1); }
          const gate = Math.min(...HUMPS.map(h => abs(s - h))), lim = s > MOUTH - 7 ? 0.7 : gate < 6 ? 1.0 : 2.5; vo += clamp(x * 3.3 - vo, -dt * 9, dt * 9); if (abs(o) > lim) vo -= Math.sign(o) * (abs(o) - lim) * 26 * dt; o += vo * dt; if (abs(o) > lim + 0.5) o = Math.sign(o) * (lim + 0.5);
          along(H, f, C, s, L, o, atan2(vo, max(3, v)) * 0.65); roll += (vo * 0.045 - roll) * min(1, dt * 6); f.g.rotation.x += roll; pole(H, t * 1.7, 1); R.pitch = 0.035 * clamp(v / 5) + hit * 0.06 * sin(t * 24);
          const d = gate < 4.2 || s > MOUTH - 1; if (d !== low) { low = d; R.put('sereno', f, -2.3, SIDE, { pose: d ? 'sit' : null }); }
          for (const q of snags) if (!q.done && abs(q.s - s) < 1.9 && abs(q.o - o) < 1.0) { q.done = true; hit = 1.1; vo = (o >= q.o ? 1 : -1) * 4; g.shake(0.5); g.sfx('crate', '@player'); g.sfx('splash', '@player', { vol: 0.6 }); g.burst([f.g.position.x, 0.2, f.g.position.z], { n: 26, color: 0x6b4a2c, speed: 3.6, life: 0.7, gravity: 7 }); }
          // they are never far, and never quite there, unless the boat goes from trunk to trunk
          const lead = s - cs; vc += clamp((t < 3.3 ? 0 : lead > 17 ? 7 : lead < 10 ? 5.1 : 5.8) - vc, -dt * 5, dt * 3); cs += vc * dt; co += (o * 0.6 - co) * dt * 0.8; if (cs < J) along(H, c, K, cs - (J - KL), KL); else along(H, c, C, min(cs, L), L, co);
          G.tension = clamp(1.25 - (lead - 6) / 12); if ((near -= dt) < 0) { near = lead < 11 ? 1.1 : 2.2; g.sfx('grind', '@amolao', { vol: clamp(1.1 - lead / 26, 0.15, 0.7) }); }
          if (cues.length && s >= cues[0][0] && !talk) { talk = aside(g, cues.shift()[1]); talk.then(() => { talk = null; }); }
          return lead < 5.6 && t > 6 && !g.bot ? 'caught' : s >= L - 4;
        }, { label: 'flight', timeout: 90, bot: () => {} });
        G.tension = 0; if (end === 'caught') await g.fail('Don Amolao echa el gancho a la popa. «¿Lo ven ustedes? La misma multa. Y ahora, con recargo por natación.»');
        g.objective(null); g.sfx('rush', '@player'); for (const B of H.patrolBoats) B.held = false; await g.fadeOut(0.5); g.despawn('amolao', 'chiflo'); c.g.visible = false; c.lamp.intensity = 0;
      } },

    // ------------------------------------------------------------ under the shop windows
    { id: 'canal', at: 'mole',
      setup(g) { const H = g.world.handles; g.despawn('amolao', 'chiflo'); H.chasers.g.visible = false; H.chasers.lamp.intensity = 0; },
      async run(g) {
        const H = g.world.handles, R = H.rig, f = H.ferry, X = g.pt('canal').x, end = g.pt('escalera').z; await g.fadeOut(0.01); g.music('bed'); g.flag('c03b_pasa', false);
        g.despawn('madeja'); g.spawn('madeja', 'madeja', [X, 0, 4], { fixed: true }); let z = 5.4, last = g.time, pasa = -1; H.put(f, X - 0.3, z, 0); R.put('sereno', f, -2.3, SIDE); R.put('madeja', f, 0.75, 0, { pose: 'sit' }); R.pitch = R.lift = 0; R.board(f, -0.5); f.light(true);
        // what goes by underneath: a back, and nothing else
        const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 13, 6, 14), new THREE.MeshStandardMaterial({ color: 0x0d1a18, roughness: 0.28, metalness: 0.1 })); back.rotation.x = PI / 2; back.position.set(X + 0.2, YW - 1.6, -8); back.visible = false; g.world.root.add(back);
        await g.cine(async () => {
          const t0 = g.time; every(g, 'vault', dt => { z += (end - 4.1 - z) * (1 - Math.exp(-dt * 0.045)); H.put(f, X - 0.3, z, 0.03 * sin(g.time * 0.4)); pole(H, g.time * 0.6, 0.5);
            if (pasa < 0 && g.flag('c03b_pasa')) { pasa = 0; back.visible = true; g.sfx('rush', '@player', { vol: 0.5 }); } if (pasa >= 0 && pasa < 7) { pasa += dt; const p = pasa, up = ease(p / 1.8), all = ease((p - 1.2) / 1.6), bow = ease((p - 3.4) / 1.3), stern = ease((p - 4.8) / 1.4); R.pitch = 0.2 * (up - all) - 0.17 * (bow - stern); R.lift = 0.24 * up + 0.3 * all - 0.27 * bow - 0.27 * stern; back.position.z = -9 + p * 5.2; back.position.y = YW - 1.62 + 0.85 * ease(p / 1.4) * (1 - ease((p - 5) / 1.4)); if (p >= 7) { R.pitch = R.lift = 0; back.visible = false; } } });
          g.eng.cam.shot(() => V(X + 1.45, 0.95, f.g.position.z + 5.3 - 1.5 * ease((g.time - t0) / 40)), () => V(X, 0.42, f.g.position.z + 0.2), { fov: 52 }); const s = g.say('canal', { cam: 'keep' }); await g.fadeIn(0.9); await s;
          g.shot([X + 1.3, 0.75, end - 3.6], [X - 0.1, 1.15, end + 0.6], { fov: 50, move: [-0.04, 0.05, 0.1] }); await g.wait(2.2); await g.fadeOut(1.6);
        });
        f.light(false);
      } },
  ],
};

/** The grinders' boat lies off the east side of the mole until it is time. */
function chasersWait(g) { const H = g.world.handles; H.put(H.chasers, 8.5, -16, atan2(-0.9, -4)); }      // in the channel by the shore: farther east it is dry land
/** Four hundred metres to the north and back, for whoever has the time: the two lions nobody visits. */
function lions(g) {
  if (g.flag('c03b_leones')) return; const H = g.world.handles, pl = g.player, s = g.actor('sereno');
  const it = g.thing('leones', V(s.pos.x + 0.3, 0.4, -9.3), 'Ir a ver a los leones', async () => {
    it.enabled = false; await g.fadeOut(0.5); g.place('leones', PI); madeja(g); const o = g.eng.game.goal; g.ui.marker('goal', null); await g.fadeIn(0.6); await g.wait(0.8);
    await g.cine(async () => { const p = g.pt('leones'), a = g.actor('leonuno'), b = g.actor('leondos'); await g.walk([p.x, 0, p.z - 2.6], { r: 0.4 }); pl.faceTo = PI; g.eng.cam.shot(V(p.x, 1.1, p.z + 2.6), a.head.add(b.head).multiplyScalar(0.5).add(V(0, -2, 0)), { fov: 56, cut: true, move: V(0, 0.05, -0.12) }); await g.say('leones'); }); g.flag('c03b_leones', true);
    pl.control = true; g.toast('El sereno espera en la orilla. Sin prisa.'); await g.use('vuelta', { at: [-24, 0, -386], label: 'Volver a las columnas', r: 2.6 }); await g.fadeOut(0.5); g.place('desembarco', PI); madeja(g); if (o) GOAL(g, typeof o === 'function' ? o : () => V(o.x, o.y + 1.6, o.z)); await g.fadeIn(0.6);
  }, { r: 2.2 });
}
