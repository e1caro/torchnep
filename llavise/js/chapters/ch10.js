// Chapter 10 — Sierpes. The street is a serpent. It is never a fight: run, hide, shut water behind it, lend it a light.
// Then it can be spoken to, and that is worse: it grants one wish, exactly as worded.
import * as THREE from 'three';
import { encuentro, onBody, frente, gafas, enBrazo } from './encuentro.js';
import { lienzo, letrerillo } from '../rotulo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), Y = -3;
const FOLLOW = { dist: 1.5, speed: 7 };
const SEWER = { exposure: 1.4 }, DEEP = { fog: 0x0a2028, fogDensity: 0.02, hemiSky: 0x24505a, shadowTint: 0xa8dce0 };

// ---------- small tools ----------
/** Something that happens every step for as long as the beat lives. Returns a switch to stop it. */
function tick(g, fn, label = 'tick') { let on = true, t = g.time; g.until(() => { if (!on) return true; const n = g.time, dt = Math.min(0.1, Math.max(0, n - t)); t = n; if (dt > 0) fn(dt, n); return false; }, { timeout: 1e9, label }).catch(() => {}); return () => { on = false; }; }
const beast = g => g.world.handles.beast;
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const lit = g => g.eng.game.candilOn;

/** Lay the body along a line of [x, y, z], head last, without anyone seeing it get there. */
function thread(b, pts, mood = 'prowl') {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = Math.max(20, Math.round(cv.getLength() / 0.6)), P = cv.getSpacedPoints(n), d = V();
  b.s.update(0.016, V(P[0].x, P[0].y + 40, P[0].z), V(0, 0, 1), mood);   // a jump, so that the old trail is forgotten
  for (let i = 0; i <= n; i++) { d.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, Math.min(n, i + 1) - 1)]).setY(0).normalize(); b.s.update(0.016, P[i], d, mood); }
  b.pos.copy(P[n]); b.dir.copy(d); b.speed = 0; b.target = null; b.path = null; b.mood = mood; b.hide(false);
}
/** Swim along a list of [x, y, z] in straight lines (y is the floor under it), looping or not. */
function swim(b, pts, speed, { i = 0, loop = false } = {}) {
  const r = { i, done: false, speed, step() {
    if (r.done) return; const p = pts[r.i], q = b.pos; if (Math.hypot(p[0] - q.x, p[2] - q.z) < 2.6) { r.i++; if (r.i >= pts.length) { if (loop) r.i = 0; else { r.done = true; b.target = null; return; } } }
    const t = pts[r.i]; b.mood = 'prowl'; b.target = V(t[0], t[1], t[2]); b.max = r.speed; b.rt = 1e9; b.path = null; } };
  return r;
}
const charge = (b, at, speed) => { if (b.mood !== 'charge' || !b.path) b.rt = Math.min(b.rt, 0.2); b.mood = 'charge'; b.target = at; b.max = speed; };
/** Its body is a wall that moves: it shoulders the player aside. */
function shoulder(g, b) {
  tick(g, dt => { if (b.hidden) return; const p = g.player.pos; for (const q of b.s.points) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 1.3 && d > 0.01 && Math.abs(p.y + 0.9 - q.y) < 1.8) { const k = (1.3 - d) * 60 * dt; g.player.wish.x += dx / d * k; g.player.wish.z += dz / d * k; } } }, 'shoulder');
}
/** The Cuélebre as somebody who can speak: a stand-in the story book can film. Its head is a new vector each time, as everybody's: whoever looks at it works on the one they are given. */
function voice(g, b) {
  const p = { id: 'cuelebre', kind: 'cuelebre', height: 4.6, speed: 0, yaw: Math.PI / 2, pos: V(), vis: V(), get head() { return b.pos.clone().setY(b.pos.y + 0.15); }, talk: false, setTalk(v) { p.talk = v; }, setPose() {}, face() {}, stop() {}, hide() {}, walkTo() { return Promise.resolve(); }, dispose() {} };
  g.actors.by.cuelebre = p; let k = 0;
  tick(g, dt => { p.pos.copy(b.pos); p.pos.y -= b.y; p.vis.copy(p.pos); p.yaw = Math.atan2(b.dir.x, b.dir.z); k = p.talk ? 0.12 + 0.14 * Math.abs(Math.sin(g.time * 7.3) * Math.sin(g.time * 2.9)) : k * (1 - Math.min(1, dt * 8)); }, 'voice');
  const up = b.s.update; b.s.update = (...a) => { up(...a); if (b.s.jaw) b.s.jaw.rotation.x += k; };
}
/** Fold a shop front out across the street, like a drawer. */
function foldFront(g, f) {
  if (f.state) return; f.state = 1; f.stand?.(false); g.sfx('stone_move', [f.x, 2, f.z]); g.shake(0.25); const t0 = g.time;
  const quat = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), f.rot * Math.PI / 180);
  g.until(() => { const k = Math.min(1, (g.time - t0) / 1.15); f.k = k; f.o.rotation.y = f.base + f.to * ease(k); if (k < 1) return false;
    const p = g.player.pos; if (Math.hypot(p.x - f.cx, p.z - f.cz) < 3.6) return false;
    f.kin = g.eng.phys.addKinematic(f.size, V(f.cx, 3.5, f.cz), quat); g.sfx('gate_slam', [f.cx, 1, f.cz]); return true; }, { timeout: 1e9, label: 'fold' }).catch(() => {});
}
function smashFront(g, f) { if (f.state !== 1) return; f.state = 2; g.eng.phys.removeKinematic(f.kin); f.kin = null; f.o.visible = false; g.burst([f.cx, 1.8, f.cz], { n: 60, color: 0xc8a878, speed: 5, life: 1.2, gravity: 6 }); g.sfx('crate', [f.cx, 1, f.cz]); g.shake(0.45); }
/** The coil that shuts the door of the hoard. */
function tail(g, open) {
  const T = g.world.handles.tail; T.want = open ? 1 : 0;
  if (!T.on) { T.on = true; T.pos0 = T.o.position.x; T.open = T.want; tick(g, dt => { const d = T.want - T.open; T.open += Math.sign(d) * Math.min(Math.abs(d), dt * 0.4); T.o.position.x = T.pos0 + 8.2 * ease(T.open); T.o.visible = T.open < 0.99; const shut = T.open < 0.35; if (shut && !T.kin) T.kin = g.eng.phys.addKinematic(T.size, V(...T.pos), null); if (!shut && T.kin) { g.eng.phys.removeKinematic(T.kin); T.kin = null; } }, 'tail'); }
}
/** In the hoard: round the ice, and its head out towards whoever comes in. */
function settle(g) {
  const b = beast(g), C = g.world.handles.hoard, pts = []; b.killR = 0; b.y = 1.25;
  for (let a = -388; a <= -42; a += 14) { const r = a * Math.PI / 180; pts.push([C.x + Math.cos(r) * 7.9, 1.1, C.z + Math.sin(r) * 7.9]); }
  pts.push([C.x + 7.0, 1.7, C.z - 2.9], [C.x + 8.2, 2.5, C.z - 0.8], [C.x + 9.9, 2.9, C.z]); thread(b, pts); b.dir.set(1, 0, 0); b.pos.set(C.x + 9.9, 2.9, C.z);
}
const lendCandil = (g, on) => { g.flag('candil', on); if (!on) g.eng.game.candilOn = false; g.eng.game.hudCounts(); };
const clearFolds = g => { for (const f of g.world.handles.folds) { if (f.kin) { g.eng.phys.removeKinematic(f.kin); f.kin = null; } f.state = 0; f.o.rotation.y = f.base; f.o.visible = true; f.stand?.(true); } };

// ---------- the optional encounters ----------
/** The prisoner of the Royal Prison: he stands in a cellar under the street, and all anybody sees of him is a right hand. */
function carcel(g) {
  if (g.actor('voz')) return; const L = g.world.handles.reja, a = g.spawn('voz', 'folk', 'voz', { seed: 40, sex: 'm', name: 'La mano', fixed: true }), eng = g.eng, E = g.player; let n = 0, m = 0, st = 0, t0 = 0; g.flag('c10_papel', 0);
  const at = (x, z, y) => { const [p, q] = L.at(x, z); return V(p, y, q); }, papel = new THREE.Group();
  { const c = lienzo(128, 180, x => { x.fillStyle = '#efe7d0'; x.fillRect(0, 0, 128, 180); letrerillo(x, 12, 10, 104, 26, 'ALBARÁN', { mano: 'plantilla', col: '#7a1f16' }); x.fillStyle = 'rgba(40,30,20,.5)'; for (let i = 0; i < 8; i++) x.fillRect(14, 50 + i * 14, 60 + (i * 37) % 42, 3); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.21), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); p.position.set(0, 0.17, 0.01); papel.add(p); }
  // no face to film: the grating from the street, or she from behind the bars
  const mira = at(0.14, 4, 0.17), baja = V(), pon = (z, y) => { baja.copy(at(0.13, z, y)); a.pos.copy(baja); a.vis.copy(baja); }; pon(-1.3, -2.7);      // down in his cellar until he puts his arm out
  Object.defineProperty(a, 'talk', { get: () => false, set() {} }); Object.defineProperty(a, 'look', { get: () => mira, set() {} });      // no gestures, and the arm goes straight out
  a.film = sp => {
    if (sp === a) { const [p, q, fov] = [[at(0.78, 1.0, 0.5), at(0.02, 0, 0.26), 34], [at(-1.5, 2.3, 0.95), at(0.12, 0.2, 0.42), 38]][n++ % 2]; eng.cam.shot(p, q, { fov, cut: true, move: V(0, 0.01, 0) }); return true; }
    if (sp !== E) return false; const h = at(0.02, 1.0, 1.14); if (m++ % 2 === 0) eng.cam.shot(at(0, -0.14, 0.26), h.add(V(0, -0.06, 0)), { fov: 50, cut: true }); else eng.cam.shot(at(-1.0, 0.42, 0.95), h.add(V(0, -0.05, 0)), { fov: 38, cut: true }); return true; };
  // 1: she has the paper out. 2: the arm comes through the bars, takes it between two fingers, and goes in again with it
  const da = (who, y) => { papel.rotation.z = Math.PI; papel.position.y = y; who.char.handR?.add(papel); };
  tick(g, (dt, t) => { const f = g.flag('c10_papel') ?? 0, u = t - t0; if (f > st && f < 3) { st = f; t0 = t; if (f === 1) da(E, 0); if (f === 2) a.setPose('point'); return; } if (st < 2) return;
    if (st === 2) { pon(-1.3 + 0.76 * ease(clamp((u - 0.3) / 0.7, 0, 1)), -1.2); if (u > 1.25) { st = 3; da(a, -0.02); g.sfx('page', 'reja'); } } else if (st === 3) { pon(-0.54 - 0.76 * ease(clamp((u - 2.3) / 0.9, 0, 1)), -1.2); if (u > 3.3) { st = 4; papel.removeFromParent(); a.setPose(null); pon(-1.3, -2.7); } } }, 'albaran');
  encuentro(g, 'carcel', 'reja', 'Agacharse a la reja', { stand: 'rejaEspe', from: 'carcelCam', to: 'carcelMira', face: 'voz', fov: 42, r: 2.2, visit: { r: 26, sec: 40 }, async before() { const m = g.actor('madeja'); if (m) { m.stop(); m.walkTo(g.pt('rejaMadeja'), { wait: false })?.catch?.(() => {}); } g.walk('rejaEspe', { r: 0.3 }).then(() => E.setPose('kneel')).catch(() => {}); }, after() { E.setPose(null); papel.removeFromParent(); g.actor('madeja')?.follow(E, FOLLOW); } });
}
/** Four gentlemen at a wake: one of the table, and nobody dares to tell him. */
function tertulia(g) {
  if (g.actor('senordelpuro')) return; const M = g.eng.M, luto = new THREE.MeshStandardMaterial({ color: 0x0c0b0e, roughness: 0.95, side: THREE.DoubleSide });
  for (const [id, n, seed, name] of [['senordelpuro', 'puro', 5369, 'El señor del puro'], ['senordelbaston', 'baston', 1937, 'El señor del bastón'], ['senordeloslentes', 'lentes', 78, 'El señor de los lentes'], ['senorquecalla', 'cuarto', 1794, 'El que calla']]) {
    g.spawn(id, 'folk', 't_' + n, { seed, sex: 'm', name, fixed: true, pose: 'sit' }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.078, 0.085, 18, 1, true).rotateX(Math.PI / 2), luto); enBrazo(g, id, b, 'L', 0.62); }
  const puro = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0065, 0.1, 10).rotateX(Math.PI / 2), M.madera), e = new THREE.Mesh(new THREE.SphereGeometry(0.0084, 8, 6), new THREE.MeshStandardMaterial({ color: 0x4a4644, emissive: 0xff4a10, emissiveIntensity: 1.3 })); c.position.z = 0.05; e.position.z = 0.101; puro.add(c, e); puro.rotation.set(0.12, 0.5, 0); onBody(g, 'senordelpuro', puro, [0.018, 0.02, 0.112], 'Head', { own: true });
  onBody(g, 'senordeloslentes', gafas(M), [0, 0.086, 0.118], 'Head', { own: true });
  encuentro(g, 'tertulia', 'tertulia', 'Preguntar quién es el muerto', { stand: 'tertEspe', from: 'tertCam', to: 'tertMira', face: 'tertulia', fov: 48, r: 3.4, visit: 18 });
}
/** The guild of locksmiths, who make them and will not have them opened: leather over the padlocks while she is about. */
function cerrajeria(g) {
  if (g.actor('conde')) return; const H = g.world.handles, tapa = H.mandiles; g.flag('c10_mandil', 0); g.flag('c10_oido', 0);
  for (const [id, at, seed, name] of [['conde', 'conde', 3021, 'El maestro Conde'], ['maestro1', 'maestro1', 304, 'Un maestro'], ['maestro2', 'maestro2', 2680, 'Otro maestro']]) {
    const a = g.spawn(id, 'folk', at, { seed, sex: 'm', name, fixed: true }), k = (a.height ?? 1.75) / 1.75, m = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.46, 20, 4, true, -0.62, 1.24), H.cuero); p.position.z = -0.25; m.add(p); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.3, 0.008), H.cuero); t.position.set(s * 0.095, 0.34, -0.045); t.rotation.set(-0.28, 0, -s * 0.12); m.add(t); }
    onBody(g, id, m, [0, 1.1 * k, frente(g, id, 0, 1.12 * k, 0.17) + 0.02], 'Spine2'); }
  const suyo = H.candao(1.25, 'bronce'); suyo.position.set(0, 0.1, 0.03); let k = 0, oye = 0;
  tapa.visible = false; tick(g, dt => { const f = g.flag('c10_mandil') === 1 ? 1 : 0; k += Math.sign(f - k) * Math.min(Math.abs(f - k), dt * 2.2); tapa.visible = k > 0.01; tapa.scale.z = 0.05 + 0.95 * ease(k); const o = g.flag('c10_oido') ?? 0; if (o !== oye) { oye = o; const a = g.actor('maestro1'); if (a) { a.setPose(o ? 'listen' : null); if (o) a.char.handR?.add(suyo); else suyo.removeFromParent(); } } }, 'mandiles');
  encuentro(g, 'cerrajeria', '@conde', 'Hablar con los maestros', { stand: 'cerEspe', from: 'cerCam', to: 'cerMira', fov: 52, r: 3.4, visit: 18, before() { g.safe(true); }, after() { g.safe(!!g.bot); } });
}

export default {
  title: 'Sierpes', sub: 'Sevilla de Abajo · la víspera', district: 'sierpes', music: 'sierpes', start: 'start',
  caught: { sierpe: 'El Cuélebre te ha puesto una etiqueta. «Cerrajera. Hoy.»' },

  setup(g) {
    const H = g.world.handles;
    if ((g.flag('keys') ?? 0) < 10) g.flag('keys', 10); lendCandil(g, true);
    const b = H.beast = g.serpent({ length: 44, segments: 52, radius: 0.9, speed: 5, killR: 1.9, fan: true }); b.hide(true); shoulder(g, b); voice(g, b);
    // people of the street, each from a different century and none of them only from that one
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' });
    let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    for (const [id, name, seed] of [['vibio', 'Vibio', 41], ['baltasar', 'Baltasar', 56], ['cosme', 'Don Cosme', 116], ['ildefonso', 'Don Ildefonso', 18], ['josele', 'Josele', 52]]) g.spawn(id, 'folk', id, { seed, sex: 'm', name, fixed: true, pose: id === 'cosme' || id === 'ildefonso' ? 'sit' : null });
    g.thing('vibio', '@vibio', 'Hablar', () => g.say('vibio'), { r: 3 });
    g.thing('baltasar', '@baltasar', 'Hablar', () => g.say('baltasar'), { r: 3.2 });
    g.thing('cafe', 'cafeF', 'Meterse en la discusión', () => g.say('cafe'), { r: 2.2, once: true });
    g.thing('josele', '@josele', 'Hablar', () => g.say('josele'), { r: 3.2 });
    g.thing('silla', 'silla', 'Mirar la silla de mano', () => g.say('silla'), { r: 2.4, once: true });
    // the walls breathe
    tick(g, (dt, t) => { H.breath.forEach((c, i) => { c.o.scale.z = 1 + 0.07 * Math.sin(t * 1.05 + i * 0.7); }); }, 'breath');
    tail(g, false); g.loop('drips', true, 'cMid');
  },

  beats: [
    { id: 'entrada', at: 'start',
      setup(g) { g.mood('below'); madeja(g, g.world.handles.S.at(1.8, 81.5)); carcel(g); tertulia(g); },
      async run(g) {
        await g.cine(async () => { g.shot('camStart', g.world.handles.S.at(0, 62, 4.2), { fov: 46, move: [0.04, 0, -0.03] }); await g.say('llegada'); });
        g.codex('calle_sierpes'); g.objective('Métete en Sierpes, por detrás de la cinta', 'cinta');
        await g.reach('cinta', { r: 1.8 });
      } },

    { id: 'respira', at: 'cinta',
      setup(g) { g.mood('below'); madeja(g, g.world.handles.S.at(1.6, 67.6)); g.world.handles.restos.visible = false; carcel(g); tertulia(g); },
      async run(g) {
        const H = g.world.handles, z = { s: 0 }, bot = g.eng.bot, S = (x, z, y = 0) => H.S.at(x, z, y);
        // six seconds a breath: the way through is wide for somewhat more than half of it
        tick(g, (dt, t) => { const u = (t % 6) / 6, s = z.s = u < 0.55 ? 0 : u < 0.68 ? (u - 0.55) / 0.13 : u < 0.88 ? 1 : 1 - (u - 0.88) / 0.12; for (const p of H.pinch) p.o.position.z = p.z + 1.05 * ease(s); }, 'pinch');
        g.objective('Baja por la calle', 'pinchS'); g.sfx('hiss', 'pinchN');
        await g.reach(S(1, 40), { r: 4 });
        g.spawn('rivero', 'familiar', 'patrolA', { seed: 13, name: 'Rivero' }); g.spawn('cardenas', 'familiar', 'patrolB', { seed: 6, name: 'Cárdenas' });
        g.music('inquisicion');
        await g.cine(async () => {
          g.actor('madeja').walkTo(S(2, 41.2), { wait: false }); const a = g.actor('rivero'), c = g.actor('cardenas'); a.face(S(0, 20)); c.face(S(0, 20));
          await g.walk(S(1.2, 41)); await g.say('patrulla');
          g.shot(S(1.6, 40.5, 2.1), S(0, 26, 1.6), { fov: 44, cut: true }); a.walkTo(S(-0.3, 27), { wait: false }); c.walkTo(S(0.5, 28.5), { wait: false }); await g.wait(1.8);
          g.shake(0.5); g.sfx('rush', 'pinchN'); g.sfx('stone_move', 'pinchN'); await g.wait(0.6); g.despawn('rivero', 'cardenas'); g.sfx('pot_smash', 'pinchN'); await g.wait(1.4);
        });
        H.restos.visible = true; madeja(g, S(2, 41.4)); g.music('silence', { sec: 12 });
        g.objective('Pasa cuando la calle suelte el aire', 'pinchN');
        await g.reach('pinchS', { r: 2 }); aside(g, 'aire'); g.toast('Cuando coge aire, no se cabe. Espera a que lo suelte y corre.', { sec: 6 });
        let spat = -9; const stop = tick(g, (dt, t) => { const p = H.S.inv(g.player.pos); if (bot || z.s < 0.75 || t - spat < 1.5 || Math.abs(p.x) > 2.2 || p.z < 20 || p.z > 30.4) return; spat = t; const back = p.z > 22.5; g.place(back ? 'pinchS' : 'pinchN'); g.shake(0.5); g.sfx('rush', '@player'); g.toast(back ? 'La calle te ha escupío. Con educación, pero te ha escupío.' : 'Has salío como un hueso de aceituna.', { sec: 3 }); }, 'spit');
        await g.reach('pinchN', { r: 2 }); stop();
        await g.reach('resto', { r: 2 }); await g.say('restos');
      } },

    { id: 'huida', at: 'resto',
      setup(g) { g.mood('below'); clearFolds(g); g.despawn('voz', 'senordelpuro', 'senordelbaston', 'senordeloslentes', 'senorquecalla'); for (const k of ['carcel', 'tertulia']) { const it = g.world.it(k); if (it) it.enabled = false; } beast(g).hide(true); madeja(g, g.world.handles.S.at(1.6, 15.6)); g.world.handles.restos.visible = true; },
      async run(g) {
        const b = beast(g), H = g.world.handles, F = Object.fromEntries(H.folds.map(f => [f.id, f])), S = (x, z, y = 0) => H.S.at(x, z, y); b.killR = 0; b.y = 1.25;
        await g.reach('wake', { r: 1.8 }); g.music('sierpe_furia');
        await g.cine(async () => {
          thread(b, [[74, 1.2], [50, 1.2], [36, 1.3], [29, 1.5], [26, 1.9]].map(([z, y]) => S(0, z, y).toArray())); b.dir.copy(S(0, -1)).sub(S(0, 0));
          g.shot(S(1.7, 9.4, 1.5), S(0, 19, 1.7), { fov: 48, cut: true }); await g.say('despierta', { cam: 'keep' });
          g.shot(S(1.2, 15.5, 1.1), () => b.pos, { fov: 50, cut: true }); b.mood = 'charge'; g.sfx('roar', b.pos); await g.wait(1.7);
        });
        madeja(g, S(1.4, 9)); g.player.yaw = Math.PI; g.eng.cam.snap(Math.PI); b.killR = 1.9; g.player.breath.full(); g.player.breath.k = 0.32;   // with that behind her there is more wind than she knew of
        g.objective('¡Corre! Busca una grieta donde no quepa', 'crackW'); g.toast('Las casas se cierran. Pasa por el lao que quede libre.', { sec: 5 });
        // it gives no more than it must, and never less than a scare
        const chase = tick(g, () => {
          const p = g.player.pos, gap = b.pos.distanceTo(p); if (H.inCrack(p)) { b.killR = 0; b.mood = 'charge'; b.max = 6; b.target = H.crackStop; return; }
          const spent = g.player.breath.tired > 0 || g.player.breath.whole < 1;   // out of breath she cannot outrun it: it slows to break a house down, close enough to feel it
          charge(b, g.player, spent ? clamp((gap - 3.4) * 1.3, 0.6, 5.2) : clamp(4.7 + (gap - 6) * 0.3, 4.9, 9)); for (const f of H.folds) if (f.state === 1 && Math.hypot(b.pos.x - f.cx, b.pos.z - f.cz) < 4) smashFront(g, f);
        }, 'chase');
        const near = tick(g, () => { const p = g.player.pos; for (const f of H.folds) { if (f.state) continue; const dx = f.cx - p.x, dz = f.cz - p.z, ahead = dx * f.ux + dz * f.uz; if (Math.abs(dx * f.uz - dz * f.ux) > 7) continue; if (ahead > 0 && ahead < 10.5) foldFront(g, f); } }, 'fronts');
        // round the free side of each front
        const free = f => V(f.fx, 0, f.fz);
        const run = H.run.map(q => F[q] ? free(F[q]) : V(q[0], 0, q[1]));
        const goal = g.pt('crackW'); g.eng.game.setGoal(goal);
        if (g.eng.bot) for (const p of run) await g.reach(p, { r: 1.6, marker: false });
        await g.reach('crack', { r: 1.6, marker: false }); near();
        g.shake(0.7); g.sfx('roar', b.pos); g.music('bed');
        const said = aside(g, 'grieta'); g.objective('Sal por el otro lao de la grieta', 'crackE');
        await g.reach('crackE', { r: 1.4 }); g.player.breath.k = 1; await said; chase(); b.hide(true); clearFolds(g);
      } },

    { id: 'portales', at: 'crackE',
      setup(g) { g.mood('below'); beast(g).hide(true); madeja(g, 'crackE'); },
      async run(g) {
        const b = beast(g), p = g.player.pos, S = { slow: 0, seen: 0, dir: -1, hold: 0 }; b.y = 1.35; g.music('sigilo');
        const { n: N, s: Z, mid, inside: off } = g.world.handles.s5, inside = () => off(p), cx = z => mid(clamp(z, N, Z)) - (z - clamp(z, N, Z)) * 0.13, along = z => V(cx(z), 0, z);   // along Sierpes, and straight on past its ends
        const start = d => { S.dir = d; thread(b, (d < 0 ? [Z + 66, Z + 40, Z + 22] : [N - 68, N - 40, N - 20]).map(z => [cx(z), 1.35, z])); };
        start(-1);
        const patrol = tick(g, (dt, t) => {
          b.killR = inside() ? 0 : 1.9; const ahead = (p.z - b.pos.z) * S.dir, far = lit(g) ? 24 : 15, sees = !inside() && ahead > -1 && ahead < far;
          if (sees && p.z > N && p.z < Z) { if (t - S.seen > 4) { g.sfx('roar', b.pos); g.shake(0.3); } S.seen = t; charge(b, V(clamp(p.x, cx(p.z) - 1.7, cx(p.z) + 1.7), 0, p.z), 8.2); return; }
          if (t - S.seen < 1.2 && S.seen) { b.max = 2; return; }
          b.mood = 'prowl'; b.target = along(b.pos.z + S.dir * 7); b.path = null; b.rt = 1e9; const q = Math.abs(b.pos.z - p.z); b.max = S.slow && q < 7 ? 2.1 : 6.4;
          if (S.dir < 0 ? b.pos.z < N - 54 : b.pos.z > Z + 54) start(-S.dir);
        }, 'patrol');
        aside(g, 'ojo'); g.objective('De portal en portal, sin que te vea', 'd1'); g.toast('Va y viene. Métete en un portal cuando venga; crúzale por detrás.', { sec: 6 });
        await g.reach('d1', { r: 1.5 });
        g.objective('Al portal de enfrente', 'd2'); await g.reach('d2', { r: 1.5 });
        // it comes by, and looks in
        g.objective('Quédate quieta'); g.sfx('heartbeat', '@player'); S.slow = 1; const d2 = g.pt('d2'), hid = () => Math.hypot(p.x - d2.x, p.z - d2.z) < 2.4;
        let still = g.time;   // after 55 s in the doorway it is let go by, so that nobody waits for ever; walking off starts the count again
        await g.until(() => { if (!hid()) { still = g.time; return false; } return g.time - still > 55 || Math.abs(b.pos.z - d2.z) < 5.5 && (d2.z - b.pos.z) * S.dir > 0; }, { bot: () => {}, label: 'the eye' });
        await g.cine(async () => { g.shot([d2.x - 1, 1.75, d2.z + 0.7], [cx(d2.z), 1.6, d2.z - 0.6], { fov: 58, cut: true }); await g.say('ojo2', { cam: 'keep' }); });
        S.slow = 0; g.objective('Otro portal más', 'd3'); await g.reach('d3', { r: 1.5 });
        await aside(g, 'ojo3'); g.objective('La boca de la alcantarilla, pabajo', 'exit5');
        if (g.eng.bot) await g.reach('exit5Out', { r: 1.5, marker: false });   // clear of the foot of the doorway
        await g.reach('exit5', { r: 1.5 }); patrol(); b.hide(true); b.target = null;
      } },

    { id: 'compuertas', at: 'ramp',
      setup(g) { g.mood('cistern', SEWER); beast(g).hide(true); madeja(g, 'ramp'); g.door('gateB').close(); g.door('gateD').open(); },
      async run(g) {
        const b = beast(g), p = g.player.pos, H = g.world.doors, wheel = id => H[id].h.anchor('wheel') ?? H[id].h.anchor('stand') ?? H[id].lock, near = V(); b.y = 1; b.killR = 0; g.eng.audio?.room?.(0.8);
        const wB = wheel('gateB'), wD = wheel('gateD'), stand = id => H[id].h.anchor('stand') ?? H[id].lock, at = w => [w.x, Y + 1, w.z]; near.copy(wB);
        await g.reach('rampB', { r: 1.8 }); g.music('sigilo'); await g.cine(() => g.say('alcantarilla'));
        // it comes up out of the water in the long arm, goes round the corner, down this arm, and under again
        const LOOP = [[57, Y, 14], [57, Y, 27], [51, Y, 29], [44, Y, 29], [39, Y - 5, 29], [20, Y - 6, 29], [-30, Y - 6, 29]]; let way, mode = 'loop', seen = -9;
        const rise = () => { thread(b, [[57, Y - 6, -46], [57, Y - 6, -14], [57, Y - 4, -4]]); way = swim(b, LOOP, 5.4); };
        const niche = () => p.x < 38 || (p.x < 52 && Math.abs(p.z - 29) > 4.5); rise();
        const life = tick(g, (dt, t) => {
          const q = b.pos, deep = q.y < Y - 1; b.killR = niche() || deep ? 0 : 1.8; if (mode === 'none') return;
          if (mode === 'loop' && !niche() && !deep && p.y < -2) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), front = (dx * b.dir.x + dz * b.dir.z) / (d || 1); if (d < (lit(g) ? 18 : 12) && front > 0.45) { if (t - seen > 4) g.sfx('roar', q); seen = t; charge(b, V(p.x, Y, p.z), 7.6); return; } }
          if (mode === 'loop' && t - seen < 1.1) { b.max = 2; return; }
          way.step(); if (way.done && mode === 'loop') rise();
        }, 'water beast');
        g.objective('Llega al volante de la primera compuerta', at(wB)); g.toast('En las hornacinas no cabe. Espera a que pase y ve detrás de la cola.', { sec: 6 });
        await g.use('volanteB', { at: at(wB), label: 'Levantar la compuerta', r: 2.4, icon: 'gear' });
        g.sfx('gate_creak', wB); g.door('gateB').open(false); g.shake(0.3); aside(g, 'agua'); g.sfx('rush', wB);
        // now the water, and it, go into the basin
        mode = 'none'; b.killR = 0; thread(b, [[57, Y - 6, -46], [57, Y - 6, -14], [57, Y - 4, -4]]);
        const ring = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5; ring.push([57 - Math.cos(a) * 5, Y, 48 - Math.sin(a) * 6]); }
        const IN = [[57, Y, 12], [57, Y, 27], [57, Y, 38], [57, Y, 41], ...ring, ...ring, ...ring]; way = swim(b, IN, 7); 
        g.objective('A la hornacina, y espera', 'n2'); await g.reach('n2', { r: 1.5 }); mode = 'in';
        g.objective('Espera a que pase la cola');
        await g.until(() => b.pos.z > 38 && b.s.points.every(q => q.z > 36.2 || q.y < Y - 1), { timeout: 55, bot: () => {}, label: 'the tail' });
        g.objective('¡Baja la compuerta!', at(wB)); await g.use('volanteB2', { at: at(wB), label: 'Bajar la compuerta', r: 2.4, icon: 'gear', from: stand('gateB'), when: () => p.z < 34.05 || p.x < 52 });   // from under the gate, or behind it, she would shut herself in with it
        g.door('gateB').close(); await aside(g, 'cierra1');
        g.objective('Sigue el canal, hasta la segunda', at(wD)); await g.until(() => p.z < 10, { bot: () => { g.eng.game.hint ??= { type: 'reach', pos: g.pt('cMid').clone().setZ(6) }; }, label: 'the long arm' });
        g.eng.game.hint = null;
        // it lifts the sluice with its nose
        g.door('gateB').open(false); g.sfx('gate_slam', wB); g.sfx('roar', wB); g.music('sierpe_furia'); aside(g, 'rompe'); mode = 'none'; thread(b, [[57, Y + 1, 84], [57, Y + 1, 60], [57, Y + 1, 40]]); b.dir.set(0, 0, -1);
        let shut = false; const after = tick(g, () => { b.killR = shut ? 0 : 1.8; const gap = b.pos.z - p.z; b.mood = 'charge'; b.path = null; b.rt = 1e9; b.target = V(57, Y, shut || p.z < -2.4 ? Math.max(2.2, p.z) : p.z - 1); b.max = shut && b.pos.z < 4 ? 0 : clamp(4.8 + gap * 0.17, 5, 9); }, 'last run');
        g.objective('¡Pasa y baja la segunda!', at(wD));
        await g.use('volanteD', { at: at(wD), label: '¡Bajar la compuerta!', r: 2.6, icon: 'gear', from: stand('gateD'), when: () => p.z < -2.55 });   // only once she is through shut = true; life();
        const md = g.actor('madeja'); if (md && md.pos.z > -3) md.teleport(V(55.4, Y, -4.6), Math.PI);   // she comes through with her, however far behind she was
        g.door('gateD').close(); g.sfx('gate_slam', wD); g.shake(0.6); g.music('bed');
        await g.until(() => b.pos.z < 6, { timeout: 8, bot: () => {}, label: 'nose' }).catch(e => { if (!/TIMEOUT/i.test(String(e?.message ?? e))) throw e; });
        await g.cine(() => g.say('cierra2')); after(); b.hide(true); b.target = null;
        g.objective('Sube por el otro lao', 'ringIn'); await g.reach('cExit', { r: 2, marker: false }); await g.reach('ringIn', { r: 2 });
      } },

    { id: 'candil', at: 'ringIn',
      setup(g) {
        g.mood('below', DEEP); lendCandil(g, true); madeja(g, 'ringIn'); tail(g, false); for (const k of ['hookN', 'hookS']) { const L = g.world.handles.hookL[k]; L.intensity = 0.001; L.mesh.visible = false; }
        const b = beast(g); b.y = 1.25; b.killR = 0; thread(b, g.world.handles.lure.nest, 'sleep'); b.sleep(); cerrajeria(g);
      },
      async run(g) {
        const b = beast(g), H = g.world.handles, p = g.player.pos; g.music('sigilo'); g.eng.audio?.room?.(0.5);
        await g.cine(async () => { g.shot([5.4, 3.4, -50.5], [2.4, 1.2, -66], { fov: 52, cut: true, move: [-0.05, 0, -0.05] }); await g.say('nido', { cam: 'keep' }); });
        // it goes round the houses to the light, by the side the lamp is on, and comes home by the other
        const { N, S, E, home } = H.lure;
        let hung = null, way = null, stay = 0, phase = 'sleep', inNow = false;
        const hang = async k => {
          if (hung || phase !== 'sleep') return; hung = k; phase = 'go'; const L = H.hookL[k]; L.mesh.visible = true; L.intensity = 1.1; lendCandil(g, false); g.sfx('candil_on', k); aside(g, 'colgado');
          for (const q of ['hookN', 'hookS', 'cerrajeria']) { const it = g.world.it(q); if (it) it.enabled = false; }
          b.mood = 'prowl'; way = swim(b, k === 'hookN' ? N : S, 6.2); tail(g, true); g.objective(k === 'hookN' ? 'Dale la vuelta por el otro lao, por el sur' : 'Dale la vuelta por el otro lao, por el norte', 'umbral'); };
        const back = () => { const L = H.hookL[hung]; L.mesh.visible = false; L.intensity = 0.001; lendCandil(g, true); hung = null; phase = 'sleep'; b.sleep(); g.toast('Se ha acostao otra vez. El candil te lo ha dejao en el bolsillo.', { sec: 4 }); arm(); };
        const arm = () => { for (const k of ['hookN', 'hookS']) g.thing(k, g.pt(k).clone().setY(1), 'Colgar el candil', () => hang(k), { r: 2.2 }); g.objective('Cuelga el candil en un gancho, lejos de la puerta', 'hookN'); };
        const life = tick(g, dt => { b.killR = phase === 'sleep' || inNow ? 0 : 1.8; if (phase === 'sleep') return; way.step(); if (!way.done) return;
          if (phase === 'go') { phase = 'look'; stay = 15; b.mood = 'prowl'; } else if (phase === 'look') { stay -= dt; if (stay < 0) { phase = 'home'; way = swim(b, hung === 'hookN' ? [...E, ...[...S].reverse(), home] : [...E, ...[...N].reverse(), home], 4.6); g.sfx('stone_move', b.pos); } } else if (phase === 'home') { tail(g, false); back(); } }, 'lure');
        arm();
        if (g.eng.bot) { await g.reach('hookN', { r: 1.8 }); await hang('hookN'); await g.reach('ringE', { r: 2 }); await g.reach('ringS', { r: 2 }); await g.reach('ringSW', { r: 2.5 }); }
        await g.reach('umbral', { r: 1.6, marker: false }); inNow = true; life(); for (const k of ['hookN', 'hookS']) { const it = g.world.it(k); if (it) it.enabled = false; }
      } },

    { id: 'tesoro', at: 'umbral',
      setup(g) {
        g.mood('below', DEEP); madeja(g, 'umbral'); tail(g, true); settle(g); lendCandil(g, true); for (const k of ['hookN', 'hookS']) { const L = g.world.handles.hookL[k]; L.intensity = 0.001; L.mesh.visible = false; }
        g.spawn('rivero', 'familiar', 'fam1', { seed: 13, name: 'Rivero', fixed: true, pose: 'sit' }).face(g.pt('ask')); g.spawn('cardenas', 'familiar', 'fam2', { seed: 6, name: 'Cárdenas', fixed: true, pose: 'sit' }).face(g.pt('ask'));
      },
      async run(g) {
        g.music('silence', { sec: 0 }); g.objective('Entra', 'hoardIn'); await g.reach('hoardIn', { r: 1.6 });
        await g.cine(async () => { g.actor('madeja').walkTo(g.pt('madAsk'), { wait: false }); await g.walk('ask'); g.player.faceTo = -Math.PI / 2; await g.say('hola'); g.music('cuelebre'); });
        madeja(g, 'madAsk');
        const see = (id, at, label, knot, r = 2.3) => g.thing(id, at, label, () => g.say(knot), { r, once: true });
        see('xCaja', 'xCaja', 'La caja de zapatos', 'caja'); see('xLlaves', 'xLlaves', 'Un llavero', 'llaves_casa'); see('xNino', 'xNino', 'Un frasco', 'nino_frasco'); see('xBolas', 'xBolas', 'Cuatro bolas de oro', 'bolas'); see('xCinta', 'xCinta', 'Una cinta de vídeo', 'cinta'); see('xSidra', 'xSidra', 'Una botella', 'sidra');
        const C = g.world.handles.hoard, a = 336 * Math.PI / 180; see('xOficio', [C.x + Math.cos(a) * 16.6, 1.2, C.z + Math.sin(a) * 16.6], 'La balda del Santo Oficio', 'oficio', 1.7); see('hoy', 'fam1', 'Hablar', 'hoy');
        g.toast('Mira lo que quieras. Está to por fecha.', { sec: 5 }); g.objective('Habla con el Cuélebre cuando estés lista', 'ask');
        await g.use('hablar', { at: [-16, 1.2, -66], label: 'Hablar con el Cuélebre', r: 2.3, icon: 'talk' });
        await g.cine(async () => { await g.walk('ask'); await g.say('preguntas'); });
      } },

    { id: 'deseo', at: 'ask',
      setup(g) { g.mood('below', DEEP); madeja(g, 'madAsk'); },
      async run(g) {
        const b = beast(g), H = g.world.handles; g.music('cuelebre');
        await g.cine(async () => {
          g.actor('madeja').stop(); g.player.faceTo = -Math.PI / 2; g.shot('camHoard', '@cuelebre', { fov: 50, move: [0.02, 0, -0.02] }); await g.wait(1.2);
          await g.say('deseo'); if (!['home', 'madeja', 'truth', 'none'].includes(g.flag('wish'))) g.flag('wish', 'none');
          // the granting: everything in the hoard holds its breath
          g.shot('camWide', '@cuelebre', { fov: 54, cut: true, move: [0, 0.05, -0.05] }); b.mood = 'grant'; g.sfx('wish', '@player'); g.shake(0.25); g.burst([-17, 1.4, -66], { n: 70, color: g.flag('wish') === 'none' ? 0xbfe8f0 : 0xffd890, speed: 2.2, life: 2.6, gravity: -0.5 }); await g.wait(3);
          g.music('silence', { sec: 0 }); await g.say('concede'); g.music('st_reveal'); b.mood = 'prowl'; await g.wait(0.8);
          const m = g.actor('madeja'); await m.walkTo(g.pt('madAsk')); m.face(b.pos); await g.say('llaves'); g.music('st_key');
          g.flag('keys', 12); g.eng.game.hudCounts(); g.sfx('key', '@player'); g.codex('cuelebre'); await g.say('favor');
        });
        void H; madeja(g, 'madAsk'); g.flag('cuelebre_favor', true); g.objective('Sal por la balda de mañana', 'hoardIn');
        await g.reach('hoardIn', { r: 1.8 }); await g.fadeOut(1);
      } },
  ],
};
