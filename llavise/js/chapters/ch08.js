// Chapter 8 — El Santo Oficio. Police headquarters of Below: booked, locked up in a cell with no lock on the inside, interviewed,
// tried very politely; then out by the drain, the seized goods, the King, the Registro and the drowned postern.
import * as THREE from 'three';
import { COLD, paja } from '../districts/castillo.js';
import { encuentro, inHand, onBody } from './encuentro.js';
import { lienzo, letrerillo } from '../rotulo.js';

const EYES = { sight: 14, run: 5.1, speed: 1.35 };
const FOLLOW = { dist: 1.5, speed: 4.8 };

// ---------- lamps that move and lamps that go out ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
/** The renderer lays lamps out once. After changing a lamp's place or strength, tell it. */
function relight(g, l, i = g.world.lamps.indexOf(l), halo = true) {
  const gfx = g.eng.gfx, k = l.intensity, glow = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!glow || i < 0 || i >= glow.position.count) return;
  glow.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); glow.size.setX(i, halo ? k : 0); glow.position.needsUpdate = glow.size.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k);
  pools.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q, _s.set(r, 1, r))); pools.setColorAt(i, _c.set(l.color ?? COLD).multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k));
  pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  for (const p of gfx.pool ?? []) if (p.userData.lamp === i) { p.position.copy(l.pos); p.userData.base = k * 16; }
}
/** The nearest officers' lanterns light the ground in front of them, for as long as the chapter runs. */
function carryLanterns(g) {
  const w = g.world, L = w.handles.carried, ix = L.map(l => w.lamps.indexOf(l));
  g.until(() => {
    const p = g.player.pos, men = g.actors.list.filter(a => (a.kind === 'familiar' || a.id === 'lucero') && !a.hidden).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
    L.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a ? (a.fsm ? 0.7 : 0.22) : 0;   // on patrol they light the floor; in a scene three together would blind the camera
      if (!a && !was) return; if (a) { l.pos.set(a.vis.x + Math.sin(a.yaw) * 0.6, a.vis.y + 1.2, a.vis.z + Math.cos(a.yaw) * 0.6); l.ground = a.floor(l.pos.x, l.pos.z, a.vis.y - 0.3) ?? a.vis.y; } relight(g, l, ix[n], false); });
    return false;
  }, { timeout: 1e9, label: 'lanterns' }).catch(() => {});
}
/** That warm flame goes out. */
function snuff(g, l) {
  if (!l?.intensity) return; const k = l.intensity, t0 = g.time;
  g.sfx('hiss', l.pos, { vol: 0.35 }); g.burst([l.pos.x, l.pos.y - 0.2, l.pos.z], { n: 6, color: 0x8a90a0, speed: 0.4, life: 1.2, gravity: -0.6 });
  g.until(() => { const q = Math.min(1, (g.time - t0) / 0.7); l.intensity = k * (1 - q); relight(g, l); return q >= 1; }, { label: 'snuff' }).catch(() => {});
}
/** Runs fn when the ink sets that flag (a tag on a line is the cue). */
const cue = (g, flag, fn) => { g.flag(flag, 0); g.until(() => g.flag(flag), { timeout: 1e9, label: flag }).then(fn).catch(() => {}); };

// ---------- pieces of the castle that move ----------
/** Something that changes a little every step for `sec` seconds: fn(0..1). */
const tween = (g, sec, fn) => { const t0 = g.time; return g.until(() => { const q = Math.min(1, (g.time - t0) / sec); fn(q); return q >= 1; }, { label: 'tween' }); };
/** Espe's cell door, off its hinges: it lies down in the corridor. */
function doorDown(g, q = 1) { const l = g.world.doors.celda3.leaves[0]; l.rotation.order = 'YXZ'; l.rotation.x = q * q * (Math.PI / 2 - 0.02); l.position.y = 0.02 + 0.04 * q; }
const cellOpen = g => { g.door('celda3').open(true); doorDown(g); };
const barrier = (g, q = 1) => { const B = g.world.handles.barrera, b = B.leaf; if (b) b.rotation.z = q * 1.25; if (q >= 1 && B.solid) { g.world.phys.removeKinematic(B.solid); B.solid = null; } };
const vanish = h => { for (const k in h.live) h.live[k].visible = false; };
const drain = g => { g.world.handles.rejilla.visible = false; };
/** What the Office took from Espe, back on her belt. */
const armed = g => { if (!g.has('ganzuas')) g.give('ganzuas', 1, { quiet: true }); g.flag('candil', true); vanish(g.world.handles.llavero); g.door('decomisos').open(); };
const off = (g, id) => { const it = g.world.it(id); if (it) it.enabled = false; };

// ---------- the people ----------
const ortiz = (g, at, o = {}) => g.spawn('ortiz', 'familiar', at, { seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' }, ...o });
const benitez = (g, at, o = {}) => g.spawn('benitez', 'familiar', at, { seed: 3, name: 'Benítez', ...o });
const man = (g, id, at, o = {}) => g.enemy(id, 'familiar', at, { ...EYES, seed: 5 + id.charCodeAt(id.length - 1) % 9 * 4, ...o });
const gone = (g, ...ids) => g.despawn(...ids);
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
/** A scene with officers about: they neither see nor catch until it is over. */
async function truce(g, fn) { g.calm(); g.safe(true); try { await fn(); } finally { g.safe(!!g.bot); } }
/** Rosario's shop, wherever her suitcase is. */
function shop(g, at, r = 1.7) { g.thing('shop', at, 'Comprar', async () => { if (!g.flag('ch8_rosario')) { g.flag('ch8_rosario', true); await g.say('rosario'); } await g.shop(); }, { r }); }

/** Benítez on his round of the cells: he walks to one end, stamps the wall, walks to the other. While he stamps he hears nothing. */
function round(g) {
  const b = g.actor('benitez'), st = { stamp: false, on: true };
  (async () => { while (st.on) for (const p of ['ronda1', 'ronda2']) {
    await b.walkTo(g.pt(p), { speed: 1.25 }); if (!st.on) return; b.face(p === 'ronda1' ? 0 : Math.PI); await g.wait(0.7);
    st.stamp = true; for (let i = 0; i < 7 && st.on; i++) { g.sfx('crate', '@benitez', { vol: 0.8 }); if (i % 3 === 0) g.bark('@benitez', ['¡Sellao!', '¡Visto bueno!', '¡Conforme!'][i / 3 % 3], 1.4); await g.wait(0.85); } st.stamp = false; if (!st.on) return;
    if (p === 'ronda1') g.bark('@benitez', '¡Buenas noches, puerta!', 2);
  } })().catch(() => {});
  return st;
}
/** In the queue, with a number, standing still: nobody looks at people in a queue. */
function queue(g) {
  g.until(() => { const on = g.flag('ch8_turno') && g.world.inZone('cola', g.player.pos) && g.player.pos.y > -1 && g.player.speed < 0.6; for (const e of g.actors.enemies) if (!e.fsm.in('chase') || !e.seen) e.blind = !!on; return false; }, { timeout: 1e9, label: 'queue' }).catch(() => {});
}

// ---------- who else is down there ----------
/** Optional, among the seized goods: the friar of straw burnt in 1562 in the place of Casiodoro de Reina. Sacking for a face, sacking for hands, his name on his chest. */
function estatua(g) {
  if (g.actor('estatua')) return; const a = g.spawn('estatua', 'folk', 'estatua', { seed: 10405, sex: 'm', name: 'La estatua de paja', fixed: true, pose: 'sit' }), M = g.eng.M;
  const tela = (w, h, draw) => { const c = lienzo(w, h, x => { x.fillStyle = '#a88a5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { x.fillStyle = i % 2 ? 'rgba(60,40,15,.16)' : 'rgba(255,235,190,.12)'; x.fillRect(i, 0, 1.4, h); } for (let i = 0; i < h; i += 3) { x.fillStyle = i % 2 ? 'rgba(60,40,15,.16)' : 'rgba(255,235,190,.1)'; x.fillRect(0, i, w, 1.4); } draw?.(x); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); };
  const cara = tela(512, 256, x => { x.strokeStyle = x.fillStyle = 'rgba(24,18,14,.88)'; x.lineWidth = 6; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 27, 116, 8, 10, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(128 + s * 15, 86); x.lineTo(128 + s * 40, 95 + (s > 0 ? 3 : 0)); x.stroke(); } x.beginPath(); x.moveTo(100, 164); x.quadraticCurveTo(128, 174, 156, 160); x.stroke(); x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(104 + i * 10, 158); x.lineTo(105 + i * 10, 174); x.stroke(); } });
  const saco = tela(64, 64), head = new THREE.Group(), h = new THREE.Mesh(new THREE.SphereGeometry(0.135, 28, 20), cara); h.scale.set(0.94, 1.2, 1.08); h.castShadow = true; head.add(h); const soga = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 20), M.cuerda); soga.rotation.x = Math.PI / 2; soga.position.y = -0.145; head.add(soga); const top = paja(26, 0.13, 0.8, 3); top.position.y = 0.14; head.add(top); const neck = paja(60, 0.12, 1.25, 4); neck.rotation.x = Math.PI; neck.position.y = -0.13; head.add(neck); onBody(g, 'estatua', head, [0, 0.075, 0.015], 'Head', { own: true });
  for (const s of ['L', 'R']) { const m = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), saco); b.scale.set(0.85, 1.75, 0.8); b.position.y = 0.075; m.add(b); const p = paja(40, 0.15, 0.95, s === 'L' ? 6 : 7); m.add(p); const q = paja(24, 0.1, 0.7, 8); q.position.y = 0.15; m.add(q); const mano = a.char?.root.getObjectByName('Bip01_' + s + '_Hand'), dedo = a.char?.root.getObjectByName('Bip01_' + s + '_Finger2'); if (mano && dedo) { m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dedo.position.clone().normalize()); mano.add(m); } const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), M.negro); f.scale.set(0.75, 0.62, 1.75); const F = new THREE.Group(); F.add(f); const st = paja(16, 0.09, 1.2, 11); st.position.set(0, 0.02, 0.12); st.rotation.x = 1.2; F.add(st); onBody(g, 'estatua', F, [0, -0.045, 0.06], s + '_Foot', { own: true }); }
  const c = lienzo(192, 128, x => { x.fillStyle = '#dccb9c'; x.fillRect(0, 0, 192, 128); x.fillStyle = 'rgba(40,22,8,.75)'; x.beginPath(); x.moveTo(0, 128); for (let i = 0; i <= 12; i++) x.lineTo(i * 16, 112 - (i * 53 % 17)); x.lineTo(192, 128); x.fill(); letrerillo(x, 14, 10, 164, 92, 'CASIODORO\nDE REINA\nausente', { mano: 'gotica', col: '#2a1710' }); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const card = new THREE.Group(); card.add(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.18, 0.006), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }))); card.rotation.x = -0.12; onBody(g, 'estatua', card, [0, -0.07, 0.235], 'Spine2', { own: true });
  encuentro(g, 'estatua', '@estatua', 'Hablar con el de paja', { stand: 'estEspe', from: 'estCam', to: 'estMira', fov: 42, r: 2.4, visit: 14 });
}
/** Optional, in the lower passage: don Pablo de Olavide measures his prison by paces, in irons. The lanterns look the other way meanwhile. */
function olavide(g) {
  if (g.actor('olavide')) return; g.spawn('olavide', 'folk', 'olaIni', { seed: 24601, sex: 'm', name: 'Don Pablo de Olavide', fixed: true }); const M = g.eng.M, blanco = new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.85 });
  const wig = new THREE.Group(), put = (geo, mat, p, r = [0, 0, 0], s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = true; wig.add(o); };
  put(new THREE.SphereGeometry(0.125, 28, 16, 0, 6.2832, 0, 1.62), blanco, [0, 0.052, -0.012], [-0.3, 0, 0], [0.9, 1.0, 1.08]); put(new THREE.SphereGeometry(0.1, 20, 14), blanco, [0, 0.0, -0.05], [0, 0, 0], [0.98, 1.15, 0.85]); put(new THREE.CapsuleGeometry(0.02, 0.13, 4, 12), blanco, [0, 0.112, 0.062], [0, 0, Math.PI / 2], [1, 1, 1.15]);
  for (const s of [-1, 1]) for (const [y, r] of [[0.012, 0.019], [-0.026, 0.017]]) put(new THREE.CapsuleGeometry(r, 0.075, 4, 12), blanco, [s * 0.092, y, -0.018], [Math.PI / 2, 0, 0]); put(new THREE.CapsuleGeometry(0.024, 0.15, 4, 10), blanco, [0, -0.15, -0.125], [0.12, 0, 0]); for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.035, 10, 8), M.negro, [s * 0.035, -0.075, -0.14], [0, 0, 0], [1, 0.62, 0.4]); onBody(g, 'olavide', wig, [0, 0.07, 0.01], 'Head', { own: true });
  const tiza = new THREE.Group(), z = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), blanco); z.position.y = 0.05; tiza.add(z); inHand(g, 'olavide', tiza, 0.05);
  for (const s of ['L', 'R']) { const o = new THREE.Group(), r = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 22), M.hierro); r.rotation.x = Math.PI / 2; o.add(r); for (let i = 0; i < 4; i++) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), M.hierro); e.scale.y = 1.4; e.position.set((s === 'L' ? -1 : 1) * 0.02, -0.02 - i * 0.022, -0.08 - i * 0.012); e.rotation.y = i % 2 * 1.5; o.add(e); } onBody(g, 'olavide', o, [0, 0.03, 0], s + '_Foot', { own: true }); }
  encuentro(g, 'olavide', '@olavide', 'Hablar con el que mide', { stand: 'olaEspe', from: 'olaCam', to: 'olaMira', fov: 44, r: 3, visit: 14, before() { g.calm(); g.safe(true); for (const e of g.actors.enemies) { if (e.pos.distanceTo(g.pt('olavide')) < 9) e.teleport(g.pt('pas1')); e.setPassive(true); } g.actor('olavide').walkTo(g.pt('olavide'), { speed: 0.55 }).then(() => { g.actor('olavide').faceTo = -Math.PI / 2; }).catch(() => {}); }, after() { for (const e of g.actors.enemies) e.setPassive(false); g.safe(!!g.bot); } });
}

// a pair below, a pair in the gallery, two in the yard, more after the alarm
const below = g => { man(g, 'farol7', 'pas1', { route: ['pas3', 'pas1'], wait: 3 }); man(g, 'farol8', 'pas2', { route: ['honda', 'pas2', 'pas3', 'pas2'], wait: 2.4, speed: 1.2 }); };
const above = g => { man(g, 'farol1', 'gal3', { route: ['gal2', 'gal1', 'gal2', 'gal3'], wait: 2.4 }); man(g, 'farol2', 'corr2', { route: ['corr1', 'corr2'], wait: 3 }); };
const yard = g => { man(g, 'farol3', 'pat1', { route: ['pat2', 'pat3', 'pat8', 'pat1'], wait: 2.2 }); man(g, 'farol4', 'pat4', { route: ['pat5', 'pat3', 'pat4'], wait: 2.4 }); };
const yardAlarm = g => {
  const o = g.flag('registro') === 'struck' ? { sight: 8.5, keen: 0.6 } : {};      // nobody by that name: their lanterns slide off her
  man(g, 'farol3', 'pat3', { route: ['pat4', 'pat3', 'pat2', 'pat3'], wait: 1.8, ...o }); man(g, 'farol4', 'pat5', { route: ['pat7', 'pat4', 'pat5'], wait: 1.8, ...o });
  if (g.flag('registro') !== 'written') man(g, 'farol5', 'pat6', { route: ['pat4', 'pat6'], wait: 2.6, ...o });   // written: one less, Benítez has a paper to salute
};

export default {
  title: 'El Santo Oficio', sub: 'Castillo de San Jorge, Jefatura · la víspera', district: 'castillo', music: 'castillo', start: 'mostrador',
  caught: { amolao: 'Don Amolao te mira la chaqueta. «Qué lástima de hilván.»', chiflo: 'Una escala mu triste, justo detrás tuya.' },

  setup(g) {
    for (const l of g.world.handles.quiet) relight(g, l, undefined, false);
    carryLanterns(g); queue(g); g.loop('drips', true, 'desague');
    g.spawn('gaspar', 'folk', 'gaspar', { seed: 73, sex: 'm', name: 'Maese Gaspar' });
    g.spawn('loli', 'folk', 'loli', { seed: 129, sex: 'f', name: 'Loli' });
    g.spawn('mateo', 'mateo', 'mateo', { fixed: true });
    g.spawn('cabeza', 'cabeza', 'rey', { fixed: true, solid: false });
    // the queue: it has not moved since 1740
    g.spawn('cola1', 'folk', 'fd_queue0', { seed: 118, sex: 'm', fixed: true }); g.spawn('cola2', 'folk', 'fd_queue1', { seed: 33, sex: 'm', fixed: true }); g.spawn('engracia', 'folk', 'fd_queue3', { seed: 126, sex: 'f', fixed: true, name: 'Engracia' });
    g.spawn('dormido', 'familiar', 'fd_clerk', { seed: 9, fixed: true });
    g.thing('loli', 'loliFuera', 'Hablar', () => g.say('loli'), { r: 1.9, once: true });
    g.thing('dormido', 'fd_queue0', 'Tocar el timbre', async () => { g.sfx('bell_small', 'fd_clerk'); await g.line('Funcionario', 'Zzz... Siguiente... Zzz... Falta una fotocopia...'); }, { r: 1.5, once: true });
  },

  beats: [
    // 1. Booked
    { id: 'ficha', at: 'mostrador',
      setup(g) {
        g.take('ganzuas'); g.take('sentencia'); g.flag('candil', false); g.flag('keys_taken', true); if (!g.flag('keys')) g.flag('keys', 4);
        ortiz(g, 'ortizD'); benitez(g, 'benitezD'); g.spawn('retratista', 'familiar', 'retratista', { seed: 27, name: 'Retratista' });
      },
      async run(g) {
        g.flag('ch8_rosario', false); g.flag('ch8_turno', false);   // only when the chapter really begins: a retry later on keeps the number she took
        await g.cine(async () => { g.shot('camFicha', [-17.5, 1.3, 24.6], { fov: 56, move: [-0.1, -0.03, 0] }); await g.wait(2.6); g.release(); await g.say('ficha1'); g.codex('castillo_triana'); });
        g.objective('Pon el deo en el lacre', 'mostrador'); await g.use('lacre', { at: 'mostrador', label: 'Poner el deo en el lacre', r: 2 });
        g.sfx('hiss', '@player'); g.fx('seal', '@player', { scale: 0.4 }); g.shake(0.1);
        g.objective('Ponte delante de la paré', 'retrato'); await g.reach('retrato', { r: 1.1 });
        await g.say('ficha2');
        // the portrait: four seconds without moving a hair, or he starts again
        g.objective('No te muevas'); let still = 0, last = g.time, told = 0;
        await g.until(() => { const dt = g.time - last; last = g.time; if (g.player.speed > 0.5 || g.pt('retrato').distanceTo(g.player.pos) > 2) { if (still > 0.6 && g.time - told > 3) { told = g.time; g.bark('@retratista', '¡Se ha movío! Otra vez, desde la oreja.', 2.4); g.sfx('page'); } still = 0; } else still += dt; return still > 5; }, { timeout: 60, label: 'still' });
        await g.cine(async () => { g.shot('camRetrato', '@player', { fov: 28 }); g.sfx('page'); await g.wait(1.4); g.release(); await g.say('ficha3'); await g.fadeOut(0.9); });
      } },

    // 2. Out of a cell with nothing: a spoon, three hinge pins, and a young man who loves his stamp
    { id: 'celda', at: 'start',
      setup(g) { gone(g, 'ortiz', 'retratista'); benitez(g, 'ronda2', { move: true }); g.spawn('rosario', 'folk', 'rosario', { seed: 226, sex: 'f', name: 'Rosario' }); shop(g, 'boquete'); },
      async run(g) {
        g.place('start'); g.actor('benitez').teleport(g.pt('ronda2'));
        await g.cine(async () => {
          g.player.setPose('down'); g.shot('camCelda', [2.6, 0.35, 28.8], { fov: 52, move: [-0.05, -0.02, 0] }); g.sfx('door_slam'); await g.fadeIn(1); await g.wait(2);
          g.player.setPose(null); g.release(); await g.say('despierta');
        });
        g.objective('Coge la cuchara', 'cuchara');
        await g.use('cuchara', { at: 'cuchara', label: 'Coger la cuchara', r: 1.4 }); g.sfx('coin');
        await g.say('cuchara'); g.codex('impresores');
        g.thing('gaspar', [2.05, 0, 29], 'Hablar con maese Gaspar', () => g.say('gaspar'), { r: 0.9, once: true });
        const st = round(g), names = ['El pasador de abajo', 'El pasador de en medio', 'El pasador de arriba'];
        for (let k = 0; k < 3;) {
          g.objective(`Saca los pasadores mientras Benítez sella (${k} de 3)`, 'bisagras');
          await g.use('bisagras', { at: 'bisagras', label: names[k], r: 1.3 });
          if (!st.stamp) {
            if (g.bot) await g.until(() => st.stamp, { timeout: 90, label: 'he stamps', bot: () => {} }); else {
              g.sfx('pin_fail'); g.bark('@benitez', '¡¿Quién hace ruido?! ¡Multa por ruido!', 2.6); g.toast(k ? 'El pasador se ha vuelto a colar. Espera a que selle.' : 'Espera a que selle: mientras sella no oye.', { sec: 4 });
              k = Math.max(0, k - 1); await g.wait(2.2); continue;
            }
          }
          g.player.faceTo = -Math.PI / 2; g.player.setPose('kneel'); g.sfx('pin_set'); await g.wait(0.9); g.sfx('coin', 'bisagras'); g.shake(0.08); g.player.setPose(null); g.player.faceTo = null; k++;
        }
        st.on = false; off(g, 'gaspar');
        await g.cine(async () => {
          await g.walk([2.6, 0, 28.4], { r: 0.3 }); g.shot('camPasillo', 'fueraCelda', { fov: 50 }); await g.wait(0.7);
          g.sfx('stone_move', 'bisagras'); await tween(g, 0.85, q => doorDown(g, q)); g.door('celda3').open(true); g.shake(0.5); g.sfx('gate_slam', 'fueraCelda'); g.burst('fueraCelda', { n: 24, color: 0x8a8070, speed: 2, life: 0.9 });
          const o = ortiz(g, 'ortiz1'), b = benitez(g, 'benitez1', { move: true }); await g.wait(1); await g.walk('fueraCelda', { r: 0.4 });
          for (const a of [o, b]) a.face(g.player.pos); g.release(); await g.say('salida');
        });
        g.actor('ortiz').walkTo(g.pt('puertaEnt'), { speed: 2.2, wait: false }); g.actor('benitez').walkTo(g.pt('benitezE'), { speed: 3, wait: false });
        g.objective('Pasa al cuarto de interrogatorios', 'puertaEnt'); await g.reach('puertaEnt', { r: 2.2 });
      } },

    // 3. A good officer, a bad officer, and who is behind the lattice
    { id: 'interrogatorio', at: 'puertaEnt',
      setup(g) { cellOpen(g); gone(g, 'rosario'); off(g, 'shop'); ortiz(g, 'ortizE'); benitez(g, 'benitezE'); },
      async run(g) {
        const H = g.world.handles;
        await g.cine(async () => {
          await g.fadeOut(0.5); g.door('entrevista').close(true); g.place('sillaEspe', Math.PI); g.player.setPose('sit');
          for (const [id, p] of [['ortiz', 'ortizE'], ['benitez', 'benitezE']]) { const a = g.actor(id); a.teleport(g.pt(p), 0); a.face(g.player.pos); }
          cue(g, 'ch8_flexo', async () => { snuff(g, H.flexo); await g.wait(0.6); H.puntos.visible = true; g.music('juicio'); g.shot('camCelosia', 'celosia', { fov: 38, move: [0.04, 0, 0] }); });
          g.shot('camEnt', [-25.6, 1.1, 16.5], { fov: 52, move: [0.06, 0, 0] }); await g.fadeIn(1); await g.wait(1.8); g.release();
          await g.say('entrevista'); g.player.setPose(null);
        });
      } },

    // 4. The trial
    { id: 'juicio', at: 'puertaSala',
      setup(g) {
        g.flag('ch8_flexo', 0); ortiz(g, 'ortizSala', { move: true }); benitez(g, 'escribiente', { move: true }); g.spawn('lucero', 'inquisidor', 'lucero', { name: 'Fray Lucero' });
        g.spawn('guardia1', 'familiar', 'guardia1', { seed: 14 }); g.spawn('guardia2', 'familiar', 'guardia2', { seed: 21 });
        g.spawn('amolao', 'amolao', 'amolaoSala', { hidden: true }); g.spawn('chiflo', 'chiflo', 'chifloSala', { hidden: true });
      },
      async run(g) {
        const L = g.actor('lucero'), H = g.world.handles; g.music('inquisicion');
        await g.cine(async () => {
          await g.fadeOut(0.8); g.place('dock', Math.PI); g.shot('camSala', 'lucero', { fov: 46, move: [-0.09, -0.02, -0.12] }); g.door('tribunal').close(true); await g.fadeIn(1.4); await g.wait(2.6); g.release();
          // the two warm candles on the table: he sees them, and that is that
          cue(g, 'ch8_vela', async () => { await L.walkTo(g.pt('lucVela1'), { speed: 1.1 }); snuff(g, H.velas[0]); await g.wait(1); await L.walkTo(g.pt('lucVela2'), { speed: 1.1 }); snuff(g, H.velas[1]); await g.wait(0.6); await L.walkTo(g.pt('lucero'), { speed: 1.1 }); L.face(g.player.pos); });
          await g.say('juicio1'); g.codex('tenebrero'); await g.wait(0.6); await g.say('juicio2');
          g.shot('camVela', '@lucero', { fov: 40, move: [0, 0, 0.12] }); await g.wait(0.8); g.release();
          await g.say('juicio3'); L.face(g.player.pos);
          g.shot('camEspe', '@player', { fov: 30, move: [0.02, 0, 0.01] }); await g.wait(1.6); g.release();
          g.music('silence', { sec: 0 }); await g.say('oferta'); await g.fadeOut(1.4);
        });
      } },

    // 5. The Reflection Room: they checked the door, the window and the ceiling
    { id: 'reflexion', at: 'reflexion',
      setup(g) { gone(g, 'lucero', 'guardia1', 'guardia2', 'amolao', 'chiflo', 'benitez'); g.door('tribunal').close(true); g.door('entrevista').close(true); for (const l of [...g.world.handles.velas, g.world.handles.flexo]) { l.intensity = 0; relight(g, l); } ortiz(g, 'ortizRef', { move: true }); },
      async run(g) {
        const o = g.actor('ortiz');
        await g.cine(async () => {
          g.door('reflexion').open(true); g.place('reflexion', Math.PI); o.teleport(g.pt('ortizRef'), 0); g.shot('camRef', '@player', { fov: 52 }); await g.fadeIn(1.2); await g.wait(0.8); g.release();
          await g.say('reflexion'); g.door('reflexion').close(); o.walkTo(g.pt('gal2'), { speed: 1.4, wait: false }); await g.wait(1);
        });
        g.thing('puertaRef', [-26.5, 0, 24.2], 'Mirar la puerta', () => g.line('Espe', 'Las bisagras, por fuera. Han aprendío. Qué coraje da la gente que aprende.'), { r: 1.4, once: true });
        g.objective('Aquí hay algo que no viene en el formulario', null);
        await g.use('reja', { at: 'reja', label: 'Mirar el suelo', r: 1.8, marker: false }); await g.say('reja');
        for (let k = 0; k < 4; k++) {
          g.objective(`Quita los tornillos con la cuchara (${k} de 4)`, null);
          await g.use('tornillo', { at: [-27.4 + (k % 2 ? 0.45 : -0.45), 0, 26.9 + (k > 1 ? 0.4 : -0.4)], label: 'Destornillar', r: 1.3 });
          g.player.setPose('kneel'); for (let i = 0; i < 3; i++) { g.sfx('lock_slip', 'reja', { vol: 0.5 }); await g.wait(0.4); } g.sfx('coin', 'reja'); g.player.setPose(null);
        }
        const r = g.world.handles.rejilla; g.sfx('stone_move', 'reja');
        await g.cine(async () => { g.shot('camRef', 'reja', { fov: 40 }); await tween(g, 1, q => { r.rotation.y = q * 0.7; r.position.y = 0.03 + 0.25 * Math.sin(q * 1.57); }); await g.fadeOut(0.7); drain(g); g.sfx('splash'); g.place('desague', Math.PI / 2); await g.wait(0.5); await g.fadeIn(0.9); });
      } },

    // 6. Seized goods: Rosario's other shop, the ring of picks, and the first lock she can pick
    { id: 'decomisos', at: 'desague',
      setup(g) { drain(g); gone(g, 'ortiz'); off(g, 'puertaRef'); g.spawn('rosario', 'folk', 'rosario2', { seed: 226, sex: 'f', name: 'Rosario' }); shop(g, 'rosario2', 2); estatua(g); },
      async run(g) {
        g.music('bed'); g.actor('rosario').face(g.player.pos);
        g.objective('Sigue la tubería', 'rosario2'); await g.reach('rosario2', { r: 2.2 }); await g.say('rosario2'); g.flag('ch8_rosario', true);
        g.objective('Busca tus ganzúas en Decomisos', 'mesaGanzuas');
        await g.use('mesa', { at: 'mesaGanzuas', label: 'Coger la bolsa de pruebas', r: 1.7 });
        vanish(g.world.handles.llavero); g.give('ganzuas', 1, { name: 'Tus ganzúas y el candil' }); g.flag('candil', true); await g.say('ganzuas');
        g.toast('Con el candil encendío (Q) ves mejor. Y ellos a ti también.', { sec: 6 });
        g.objective('Abre la puerta de Decomisos', 'decomisos'); await g.through('decomisos');
      } },

    // 7. The lower passage, the deep cells, and Mateo if she has the time
    { id: 'honda', at: 'trasDecomisos',
      setup(g) { armed(g); below(g); olavide(g); },
      async run(g) {
        g.music('sigilo'); g.objective('Sube a la galería sin que te vean', 'escAbajo');
        g.toast('Al fondo del pasillo hay más celdas. Y alguien quejándose de las rodillas.', { sec: 7 });
        const m = g.actor('mateo'); let talked = false;
        const chain = async () => {
          if (g.flag('freed_mateo') && m.hidden) return;
          await truce(g, async () => { if (!talked) { talked = true; await g.say('mateo'); g.codex('hombre_piedra'); } });
          g.noise('honda', 26); g.sfx('key_jingle', 'cadena');                      // the chain is loud: they come and look
          g.player.setPose('kneel'); let ok = false; try { ok = await g.lockpick({ pins: 4, kind: 'plata', title: 'La cadena de Mateo', id: 'ch08/mateo' }); } finally { g.player.setPose(null); } if (!ok) return;
          it.enabled = false;
          await truce(g, () => g.cine(async () => { g.shot('camMateo', '@mateo', { fov: 40 }); await g.say('mateo_libre'); g.music('st_key'); await g.fadeOut(0.6); m.hide(true); await g.fadeIn(0.8); }));
          g.flag('freed_mateo', true); g.toast('Mateo va camino del agua. A su paso.', { sec: 4 });
        };
        const it = g.thing('cadena', 'cadena', 'Hablar con el hombre de piedra', chain, { r: 1.9 });
        if (g.bot) { await g.reach('anteMateo', { r: 1.5 }); await chain(); }                 // the test player does not skip Mateo
        await g.reach('escAbajo', { r: 1.8 }); g.objective('Sube a la galería sin que te vean', 'escArriba'); await g.reach('escArriba', { r: 1.6 });
      } },

    // 8. The King: a petition is a lock too
    { id: 'rey', at: 'escArriba',
      setup(g) { gone(g, 'farol7', 'farol8', 'estatua', 'olavide'); off(g, 'estatua'); off(g, 'olavide'); off(g, 'cadena'); if (g.flag('freed_mateo')) g.actor('mateo')?.hide(true); above(g); },
      async run(g) {
        g.music('sigilo'); g.objective('Coge número: a la cola no la mira nadie', 'fd_number');
        await g.use('turno', { at: 'fd_number', label: 'Coger número', r: 1.7 }); g.flag('ch8_turno', true); await truce(g, () => g.say('turno'));
        g.toast('Quieta en la cola no te ven. Cuando pasen de largo, tira.', { sec: 6 });
        g.objective('Por el pasillo de enfrente se ve luz de vela', 'capilla'); await g.reach('capilla', { r: 2 });
        await truce(g, async () => {
          gone(g, 'farol1', 'farol2'); g.music('cabeza'); g.objective('Acércate a la reja', 'anteRey'); await g.reach('anteRey', { r: 1.3 });
          await g.cine(async () => {
            g.player.faceTo = -Math.PI / 2; g.shot('camRey', g.pt('rey').clone().add({ x: 0, y: 0.45, z: 0 }), { fov: 36, move: [-0.12, -0.02, -0.03] }); await g.wait(2); g.release();
            await g.say('rey'); g.give('sentencia', 1, { name: 'Una sentencia del Rey, a la letra' }); g.codex('rey_don_pedro');
            await g.say('rey_puerta'); g.codex('dios_abrira');
          });
        });
      } },

    // 9. The yard, the barrier, and a sentence carried out to the letter
    { id: 'patio', at: 'capilla',
      setup(g) { gone(g, 'farol1', 'farol2'); if (!g.has('sentencia')) g.give('sentencia', 1, { quiet: true }); yard(g); benitez(g, 'benitezB'); },
      async run(g) {
        g.music('sigilo'); g.objective('Sal al patio', 'patio'); await g.reach('patio', { r: 2 });
        g.toast('Los fardos de expedientes tapan. Los faroles no perdonan.', { sec: 5 });
        g.objective('Enséñale la sentencia a Benítez', 'barrera'); await g.reach('barrera', { r: 2.2 });
        await truce(g, async () => {
          g.actor('benitez').face(g.player.pos); await g.say('barrera'); g.actor('benitez').setPose(null); g.sfx('crate', 'barrera'); await tween(g, 1.1, q => barrier(g, q));
          g.objective('Entra en el Registro', 'registro'); await g.reach('registro', { r: 1.8 });
        });
      } },

    // 10. The ring, and the book
    { id: 'registro', at: 'registro',
      setup(g) { gone(g, 'farol3', 'farol4'); barrier(g); g.door('registro').open(); },
      async run(g) {
        g.music('piedra'); g.objective('Coge el llavero de Madeja', 'llavesR');
        await g.use('llavesR', { at: 'llavesR', label: 'Coger el llavero', r: 1.7 }); vanish(g.world.handles.anillo); g.sfx('key_jingle');
        g.flag('keys', 9); g.flag('keys_taken', false); g.give('duende', 0, { quiet: true }); await g.say('llaves'); g.toast('Nueve llaves de trece', { sec: 4 });
        g.objective('Mira el libro', 'libro'); await g.use('libro', { at: 'libro', label: 'Leer el libro', r: 1.6 });
        await g.cine(async () => {
          g.player.faceTo = Math.PI; g.shot('camLibro', 'libroMira', { fov: 44, move: [-0.05, -0.05, -0.08] }); await g.wait(2.4); g.shot('camLibro2', 'libroMira', { fov: 38 }); g.music('silence', { sec: 0 }); await g.say('libro', { cam: 'keep' });
        });
        g.sfx('alert'); g.music('sigilo'); aside(g, 'alarma'); g.objective('Busca a Madeja', 'anteRegistro'); await g.reach('anteRegistro', { r: 1.8 });
      } },

    // 11. The room they took the door from
    { id: 'madeja', at: 'anteRegistro',
      setup(g) {
        gone(g, 'benitez'); vanish(g.world.handles.anillo); g.spawn('madeja', 'madeja', 'madeja', {}); yardAlarm(g);
        if (g.flag('mercy_ortiz')) ortiz(g, 'ortizM'); else g.enemy('ortiz', 'familiar', 'ortizM', { ...EYES, sight: 12, seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' }, sweep: 0.35 });
        if (g.flag('registro') === 'written') benitez(g, 'benitezB');
      },
      async run(g) {
        g.music('sigilo'); const o = g.actor('ortiz'), mercy = !!g.flag('mercy_ortiz');
        if (g.flag('registro') === 'written') { g.actor('benitez').face(g.player.pos); g.bark('@benitez', '¡Cédula en regla! ¡Que usté lo pase bien, señora Bravo!', 3.4); }
        g.objective('A Madeja la tienen al otro lao del patio', 'hueco');
        if (mercy) { await g.reach('ortizM', { r: 4.2, marker: false }); await truce(g, async () => { await g.say('ortiz_mira'); o.walkTo(g.pt('ortizPared'), { speed: 1.2, wait: false }); }); }
        else g.toast('Ortiz está en el hueco. Una naranja, o por detrás, pegá a la paré.', { sec: 6 });
        await g.reach('anteMadeja', { r: 1.8 });
        await truce(g, async () => { gone(g, 'ortiz'); g.actor('madeja').face(g.player.pos);
          await g.cine(async () => { g.shot('camMadeja', '@madeja', { fov: 44, move: [0.06, 0, 0.02] }); await g.wait(1.8); g.release(); g.music('hilo'); await g.say('madeja1'); g.shot('camMadeja2', '@madeja', { fov: 34 }); await g.wait(0.8); g.release(); await g.say('madeja2'); }); });
      } },

    // 12. Run
    { id: 'bajada', at: 'anteMadeja',
      setup(g) { g.door('callejon').open(); gone(g, 'ortiz', 'benitez', 'farol3', 'farol4', 'farol5'); madeja(g, 'madeja'); g.enemy('amolao', 'amolao', 'pat6', { route: ['hueco', 'pat7', 'pat4'], sight: 13, run: 5.2, speed: 2, wait: 1.2 }); man(g, 'farol5', 'pat3', { route: ['pat4', 'pat7', 'pat3'], wait: 1.4 }); },
      async run(g) {
        g.music('afiladores'); g.loop('grind', true, '@amolao'); g.objective('Baja al río', 'bocaPostigo'); aside(g, 'bajada');
        await g.reach('bocaPostigo', { r: 2 }); g.objective('Baja al río', 'pieEsc'); await g.reach('escPost', { r: 1.8, marker: false }); await g.reach('pieEsc', { r: 2 }); g.loop('grind', false);
      } },

    // 13. The drowned postern
    { id: 'postigo', at: 'pieEsc',
      setup(g) {
        gone(g, 'amolao', 'farol5'); madeja(g, 'salaPost'); g.loop('grind', false); g.loop('river', true, 'agua');
        if (g.flag('freed_mateo')) { g.actor('mateo')?.teleport(g.pt('mateoP'), Math.PI); g.actor('mateo')?.hide(false); g.spawn('amolao', 'amolao', 'amolaoP', {}); }
        else g.enemy('amolao', 'amolao', 'amolaoP', { route: ['pieEsc', 'postA', 'salaPost', 'postB', 'pieEsc'], sight: 11, run: 4.9, speed: 1.4, wait: 3 });
      },
      async run(g) {
        const w = g.world, H = w.handles, d = w.doors.postigo, free = !!g.flag('freed_mateo'), m = g.actor('madeja'), N = 5;
        g.music(free ? 'piedra' : 'afiladores');
        if (free) { await g.reach('salaPost', { r: 3, marker: false }); await g.cine(async () => { g.shot('camEsc', '@mateo', { fov: 44 }); g.shake(0.3); await g.say('mateo_aguanta'); }); }
        else { await truce(g, () => g.cine(() => g.say('solas'))); g.toast('La rueda chirría. Dale una vuelta y quítate de en medio.', { sec: 6 }); }
        for (let k = 0; k < N; k++) {
          g.objective(`Levanta la compuerta (${k} de ${N} vueltas)`, 'rueda');
          await g.use('rueda', { at: 'rueda', label: 'Girar la rueda', r: 1.8 });
          g.player.faceTo = Math.atan2(g.pt('ruedaMano').x - g.player.pos.x, g.pt('ruedaMano').z - g.player.pos.z); g.player.control = false; g.sfx('gate_slam', 'rueda', { vol: 0.5 }); g.shake(0.12);
          const r0 = H.rueda?.rotation.z ?? 0; d.target = (k + 1) / N; await tween(g, 1.7, q => { if (H.rueda) H.rueda.rotation.z = r0 + q * 2.1; }); g.player.control = true; g.player.faceTo = null;
          if (!free) g.noise('rueda', 24);
        }
        g.door('postigo').open(false); g.sfx('rush', 'rueda'); g.objective('¡Al agua!', 'fueraPost'); m.follow(g.player, FOLLOW); await g.reach('fueraPost', { r: 1.8 });
        await truce(g, async () => {
          gone(g, 'amolao'); g.spawn('lucero', 'inquisidor', 'luceroP', { name: 'Fray Lucero' }); g.music('inquisicion');
          await g.cine(async () => { m.teleport(g.pt('fueraPost').clone().add({ x: 1.3, y: 0, z: 0.6 })); m.face(Math.PI); g.player.faceTo = Math.PI; g.shot('camPuerta', '@player', { fov: 46 }); await g.wait(1); g.release(); await g.say('postigo'); await g.wait(1); });
        });
      } },

    // 14. The river
    { id: 'rio', at: 'fueraPost',
      setup(g) { gone(g, 'lucero', 'amolao', 'mateo'); g.door('postigo').close(true); madeja(g, g.pt('fueraPost').clone().add({ x: 1.3, y: 0, z: 0.8 })); g.loop('river', true, 'rio'); },
      async run(g) {
        g.music('hilo'); g.objective('Río abajo', 'rio'); const talk = aside(g, 'rio'); await g.reach('rio', { r: 2 }); await talk;
        await g.cine(async () => { g.shot('camRio', '@player', { fov: 40, move: [0.05, 0.06, 0] }); await g.wait(2.2); await g.fadeOut(1.8); g.loop('river', false); });
      } },
  ],
};
