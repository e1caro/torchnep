// Chapter 10c — Plaza de Armas. A station where every train is for tomorrow. Three windows and one clerk; a fourth, shut, which she opens and sits behind.
// A poet who will not walk home, a woman who asks a Frenchman why; steam to hide in, twelve levers that are a lock seen from the inside, and the first train to
// leave in a hundred years with one thing in it. The ink says what is said (story/ch10c.ink); here is what is done.
import * as THREE from 'three';
import { encuentro, inHand } from './encuentro.js';
import { ENGINES, ORDER } from '../districts/estacion.js';
import { bandera, hoja, lleva, maletin, pon, porta } from './ch10c_gente.js';

const PI = Math.PI, RAD = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), _c = new THREE.Color();
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sst = t => { t = clamp(t); return t * t * (3 - 2 * t); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const BAJA = [2.5, 0, 0.5], ALTA = [0.35, 0, 0.15];           // the green flag: down by the leg, and up
const FOLLOW = { dist: 1.7, speed: 4.6 }, FOE = { sight: 11, fov: 95, run: 4.8, speed: 1.4, wait: 2.2, leash: 26 };

// ---------- small tools ----------
/** Something that runs at every step until it says true. */
const tick = (g, label, fn) => { let last = g.time; g.until(() => { const dt = Math.min(0.1, g.time - last); last = g.time; return fn(dt) === true; }, { timeout: 1e9, label }).catch(() => {}); };
const tween = (g, sec, fn) => { const t0 = g.time; return g.until(() => { const q = Math.min(1, (g.time - t0) / sec); fn(q); return q >= 1; }, { label: 'tween' }); };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
/** A talk with things that happen on its lines: { 'words of the line': fn }. Each once, the moment that line comes up. */
async function dice(g, knot, cues = {}, o) {
  const ui = g.eng.ui, was = ui.line, left = Object.entries(cues), mine = function (who, text, q) { for (let i = left.length - 1; i >= 0; i--) if (text.includes(left[i][0])) { const [, fn] = left.splice(i, 1)[0]; try { Promise.resolve(fn()).catch(() => {}); } catch (e) { console.error('cue', knot, e); } } return was.call(this, who, text, q); };
  ui.line = mine; try { await g.say(knot, o); } finally { if (ui.line === mine) ui.line = was; }
}
/** A lamp that changes takes its glow and the pool of light under it along. */
function relight(g, l, halo = true) {
  const gfx = g.eng.gfx, i = g.world.lamps.indexOf(l), k = l.intensity, at = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!at || i < 0 || i >= at.position.count) return;
  at.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); at.size.setX(i, halo ? k : 0); _c.set(l.color ?? 0xffb45e); at.color?.setXYZ(i, _c.r, _c.g, _c.b); at.position.needsUpdate = at.size.needsUpdate = true; if (at.color) at.color.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k);
  pools?.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q.identity(), _s.set(r, 1, r))); pools?.setColorAt(i, _c.multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k)); if (pools) { pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true; }
  for (const p of gfx.pool ?? []) if (p.userData.lamp === i) { p.position.copy(l.pos); p.color.set(l.color ?? 0xffb45e); p.userData.base = k * 16; }
}
/** The few real lights go to the lamps nearest the player. When a shot shows a place far from her, they go there. */
function focus(g) {
  const gfx = g.eng.gfx, w = g.world, own = Object.getPrototypeOf(gfx).assignLights;
  gfx.assignLights = function (at, dt) { const c = g.eng.cam; if (g.eng.world === w && c.mode === 'cine' && c.tgt.distanceTo(at) > 11) at = c.tgt; return own.call(this, at, dt); };
}
/** The lanterns of the Office light the floor before them, and the steam they walk into. */
function lanterns(g) {
  const L = g.world.handles.carried; tick(g, 'lanterns', () => {
    const p = g.eng.cam.pos, men = g.actors.list.filter(a => a.kind === 'familiar' && !a.hidden).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
    L.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a ? (a.fsm && !a.passive ? 0.7 : 0.35) : 0; if (!a && !was) return; if (a) { a.farol(l.pos, 0.3, 0.38, 1.6); l.ground = a.vis.y; } relight(g, l, false); });
  });
}
/** Is this the beat that is being played? When the game loads into a beat the setups of all those before it run too; each of ours builds its whole stage, so only the last one is wanted. */
const aqui = (g, id) => !g.resuming || g.eng.game.chapter.beats[g.eng.game.beatIx]?.id === id;
const gone = (g, ...ids) => { for (const id of ids) if (g.actor(id)) g.despawn(id); };
const mad = (g, at) => { const a = g.spawn('madeja', 'madeja', at, { name: 'Madeja' }); if (g.resuming) a.teleport(g.pt(at), g.pt(at).yaw ?? null); a.follow(g.player, FOLLOW); return a; };
/** Madeja finds herself a place from where she sees both of those who talk, and stays there. */
const aparte = (g, x, z, who) => { const M = g.actor('madeja'), a = g.actor(who); if (!M) return; M.stop(); M.walkTo(V(x, 0, z), { speed: 2.2, near: 0.25 }).then(() => { M.faceTo = Math.atan2(a.pos.x - M.pos.x, a.pos.z - M.pos.z); }).catch(() => {}); };
/** She sits, and nothing moves her until what this returns is called. */
function sienta(g, at) { const p = g.pt(at), pl = g.player; let on = true; pl.faceTo = null; pl.frozen = true; g.place(at); pl.setPose('sit'); tick(g, 'seat', () => { if (!on) return true; pl.teleport(p, p.yaw); }); return () => { on = false; pl.frozen = false; pl.setPose(null); }; }
/** Several things to use, all of them, in any order. things: { key: { at, label, run } }. The test player takes them as they come. */
async function todos(g, things, label) {
  const G = g.eng.game, left = new Set(Object.keys(things)), its = {}; let busy = false;
  for (const k of left) { const t = things[k]; its[k] = g.thing(k, t.at, t.label, async () => { if (busy) return; busy = true; its[k].enabled = false; g.ui.marker('t_' + k, null); try { await t.run(); left.delete(k); } finally { busy = false; } }, { r: t.r ?? 2 }); if (t.stand) its[k].stand = g.pt(t.stand); g.ui.marker('t_' + k, () => its[k].pos.clone().setY(its[k].pos.y + 1.9), { label: t.name, kind: 'item' }); }
  try { await g.until(() => !left.size && !busy, { label, timeout: g.bot ? 300 : 0, bot: () => { const it = its[[...left][0]]; if (busy || !it) { G.hint = null; return; } if (G.hint?.it !== it) G.hint = { type: 'use', pos: it.stand ?? it.pos, it }; } }); } finally { G.hint = null; for (const k in its) { its[k].enabled = false; g.ui.marker('t_' + k, null); } }
}

// ---------- those who wait ----------
const ESPERAN = [[21, 'm'], [88, 'f'], [47, 'm'], [64, 'f'], [130, 'm'], [34, 'm'], [255, 'f'], [812, 'm'], [405, 'f']];
/** On their cases, as for ever. On a phone, half of them. */
function esperan(g) { const A = g.world.handles.asientos; ESPERAN.forEach(([seed, sex], i) => { if (g.world.handles.low && i % 2) return; const [x, z, r] = A[i], p = V(x, 0.14, z); p.yaw = r * RAD; g.spawn('viajero' + i, 'folk', p, { seed, sex, name: 'Viajero', fixed: true, pose: 'sit' }); }); }
/** They get to their feet: a step before the case. */
function dePie(g, on = true) { const A = g.world.handles.asientos; ESPERAN.forEach((_, i) => { const a = g.actor('viajero' + i); if (!a) return; const [x, z, r] = A[i], s = on ? 0.62 : 0; a.teleport(V(x + Math.sin(r * RAD) * s, on ? 0 : 0.14, z + Math.cos(r * RAD) * s), r * RAD); a.setPose(on ? null : 'sit'); }); }

// ---------- the windows ----------
/** His shutter comes down and he runs behind the wall to the next: a shadow on the ground glass, and boards that creak. */
async function corre(g, a, b, sec = 2.4) {
  const H = g.world.handles, z0 = g.pt('v' + a).z, z1 = g.pt('v' + b).z, L = Math.abs(z1 - z0); let step = 0; g.actor('taquillero')?.hide(true);
  await tween(g, sec, q => { const z = z0 + (z1 - z0) * q, go = L * q; H.sombra(z, go); if (go > step) { step += 0.8; g.sfx('step_wood', [-16.4, 0.2, z], { vol: 1.6 }); } }); H.sombra(null);
}
const taquilla = (g, k) => { return pon(g, 'taquillero', 'dentro' + k, { fixed: true }); };
async function abre(g, k) { const H = g.world.handles; H.shutters[k - 1].set(1); g.sfx('trinquete', 'v' + k); await g.wait(0.6); }
const cierra = (g, k) => { g.world.handles.shutters[k - 1].set(0); g.sfx('door_slam', 'v' + k, { vol: 0.6 }); };

// ---------- the crossing ----------
const RONDA = [['f1', [[-4.4, -52.5], [-5.6, -71]], 4], ['f2', [[2.6, -70], [3.4, -88.5]], 9], ['f3', [[11.4, -86], [10.2, -102.6]], 5]];
/** Where they walk. Whoever comes back to a platform already won (paso) finds the round of that one farther north, out of sight, and the next one at the far end of his. */
const LEJOS = [[[-4.4, -52], [-4.4, -40]], [[2.6, -64.5], [2.6, -52]]];
function ronda(g, paso = 0) { RONDA.forEach(([id, R, seed], i) => { const L = i < paso ? LEJOS[i] : paso && i === paso ? [R[1], R[0]] : R; g.enemy(id, 'familiar', V(L[0][0], 0, L[0][1]), { ...FOE, seed, name: 'Familiar', route: L.map(([x, z]) => V(x, 0, z)) }); }); }

export default {
  title: 'Plaza de Armas', sub: 'La estación de Abajo · vía única', district: 'estacion', music: 'estacion', start: 'start',
  caught: { familiar: '«Detenía por viajar sin billete. Y por estar, que también es sin billete.»' },

  setup(g) {
    const w = g.world, H = w.handles, F = g.eng.game.state.flags, pl = g.player;
    if ((F.keys ?? 0) < 12) g.flag('keys', 12); if (!F.by_ear) g.flag('by_ear', true); if (!F.candil) g.flag('candil', true); g.eng.game.hudCounts();
    focus(g); lanterns(g); tick(g, 'estacion', dt => { H.tick(dt); });
    H.onVent = v => { const p = V(v.C.x, 0.6, v.C.z); if (p.distanceTo(pl.pos) < 45) g.sfx('rush', p, { vol: 0.8 }); };
    H.shutters.forEach((s, i) => s.set(i === 0 ? 1 : 0, true)); esperan(g); w.steam = true;
    g.spawn('paqui', 'paqui', 'paqui', { name: 'Paqui la de los Perdíos', fixed: true }); g.thing('puesto', '@paqui', 'Comprar', () => g.shop(), { r: 2.6 });
    // two that can be passed by: a barber who shaves a hat stand, and an Englishman who wants to be arrested
    pon(g, 'figaro', 'figaro', { fixed: true }); encuentro(g, 'figaro1', 'figaro', 'Saludar al barbero', { from: null, stand: 'figaroE', face: '@figaro', r: 2, visit: 9 });
    pon(g, 'borrow', 'borrow', { fixed: true }); g.spawn('familiar', 'familiar', 'farolBorrow', { seed: 7, name: 'Familiar' });
    const it = encuentro(g, 'jorgito', 'borrow', 'Escuchar al inglés', { from: null, stand: 'borrowE', face: '@borrow', r: 2.6, visit: 9, after: () => { gone(g, 'familiar'); } }), use = it.use;
    it.use = () => dice_(g, 'El familiar se va', () => g.actor('familiar')?.walkTo(V(-13.2, 0, -99), { speed: 1.9 }), use);
    // the trunk nobody came back for
    if (!F.c10c_baul) { const b = g.thing('baul', H.baul, 'Forzar el baúl', async () => { pl.setPose('kneel'); const ok = await g.lockpick({ pins: 3, title: 'Consigna. Baúl sin dueño', id: 'ch10c/baul' }); pl.setPose(null); if (!ok) return; b.enabled = false; g.flag('c10c_baul', true); g.sfx('lock_open', H.baul); g.give('duende', 3); }, { r: 1.7 }); }
  },

  beats: [
    { id: 'anden0', at: 'start',
      setup(g) { mad(g, 'madejaStart'); taquilla(g, 1); pon(g, 'larra', 'cola', { fixed: true }); cantina(g); },
      async run(g) {
        const shots = !g.bot && !g.eng.fast; if (shots) await g.cine(async () => { g.shot('camFuera0', 'frente', { fov: 46, move: [0.55, 0.05, -0.3] }); await g.wait(4.2); });
        g.objective('Pregunta si sale algún tren'); await g.reach('puerta', { r: 3 });
        await g.cine(async () => { g.shot('camNave', 'nave', { fov: 66, move: [-0.22, 0.04, -0.1] }); await g.walk('vestibulo'); await dice(g, 'llegada', { 'La estación de Córdoba': () => { g.player.look = null; } }); });
      } },

    { id: 'tablon', at: 'vestibulo',
      setup(g) { if (!aqui(g, 'tablon')) return; mad(g, 'puerta'); },
      async run(g) {
        const H = g.world.handles, T = H.tablon; await g.reach('bajoTablon', { r: 3 });
        await g.cine(async () => {
          let spin = 0; await dice(g, 'tablon', {
            'La última letra': () => { g.shot([0.5, 3.0, -5.6], [0, 5.5, -13.4], { fov: 40, move: [0, 0.03, -0.1] }); T.turn(7, H.ultima, { step: 0.07, first: 45, spin: 9 }); spin = 1; tick(g, 'letters', dt => { if (!T.busy || spin > 60) return true; spin += dt * 20; if (Math.random() < dt * 9) g.sfx('pin_tick', 'tablon', { vol: 0.5, pitch: 0.8 + Math.random() * 0.4 }); }); },
          });
        }); H.tablon.row(7, H.ultima);
      } },

    { id: 'ventanillas', at: 'bajoTablon',
      setup(g) { const H = g.world.handles; if (g.resuming) H.tablon.row(7, H.ultima); if (!aqui(g, 'ventanillas')) return; mad(g, 'bajoTablon'); taquilla(g, 1); },
      async run(g) {
        const C = { fov: 34 };
        for (const k of [1, 2, 3]) {
          g.objective(k === 1 ? 'Pregunta si sale algún tren' : 'En la otra ventanilla'); if (k > 1) { taquilla(g, k); await abre(g, k); }
          await g.use('v' + k, { at: 'v' + k, label: 'Preguntar', r: 1.6 });
          await g.cine(async () => {
            await g.walk('v' + k, { r: 0.35 }); g.player.faceTo = -PI / 2;
            await dice(g, 'ventanilla' + k, k === 3 ? {
              'Vuelva usté mañana': () => { const T = g.actor('taquillero').head; g.shot([T.x + 2.7, 1.72, T.z + 0.55], [T.x, T.y - 0.12, T.z], { fov: 30 }); },
              'En la cola de la tres': () => { const L = g.actor('larra').head; g.shot([L.x - 1.5, 1.72, L.z + 1.15], [L.x, L.y - 0.12, L.z], C); g.actor('larra').faceTo = Math.atan2(g.player.pos.x - L.x, g.player.pos.z - L.z); },
            } : {});
            if (k < 3) { cierra(g, k); await g.wait(0.35); g.shot([-7.6, 1.9, g.pt('v' + k).z - 1.4], [-15.3, 1.75, g.pt('v' + k).z - 3.6], { fov: 58 }); g.actor('madeja').look = () => V(-15, 1.6, g.pt('v' + k).z - 5); await corre(g, k, k + 1); g.actor('madeja').look = null; await g.wait(0.2); }
          });
        }
        g.objective(null);
      } },

    { id: 'cerrado', at: 'cola4',
      setup(g) { if (!aqui(g, 'cerrado')) return; const H = g.world.handles; mad(g, 'cola4'); H.shutters.forEach((s, i) => s.set(i === 2 ? 1 : 0, true)); taquilla(g, 3); },
      async run(g) {
        const H = g.world.handles, pl = g.player; pon(g, 'larra', g.resuming ? 'larra4' : 'cola'); g.actor('larra').walkTo(g.pt('larra4'), { speed: 1.5 });
        g.objective('Abre la que está cerrada'); await g.reach('v4', { r: 1.6 });
        await g.cine(async () => { await g.walk('v4', { r: 0.35 }); pl.faceTo = -PI / 2; const z = g.pt('v4').z; await dice(g, 'cerrado', { 'Al final del pasillo': () => g.shot([-10.4, 1.9, z + 2.6], [-15.3, 1.75, z - 0.1], { fov: 44, move: [-0.12, 0, -0.05] }), '¿Y esta?': () => { const h = pl.head; g.shot([h.x + 1.25, 1.7, h.z - 1.05], [h.x, h.y - 0.12, h.z], { fov: 36 }); } }); });
        for (;;) { await g.use('ventanilla4', { at: 'v4', label: 'Forzar la persiana', r: 1.8 }); pl.faceTo = -PI / 2; const ok = await g.lockpick({ pins: 4, title: 'La ventanilla cerrada', notes: true, id: 'ch10c/ventanilla' }); pl.faceTo = null; if (ok) break; g.toast('Otra vez. Oye los pitones: cuando la nota queda limpia, ahí es.'); await g.wait(0.6); }
        g.objective(null); g.sfx('lock_open', 'v4'); H.cerrado.visible = false; cierra(g, 3);
        await g.cine(async () => {
          H.shutters[3].set(1); g.sfx('trinquete', 'v4'); await g.fadeOut(0.5); H.lamp4.intensity = 0.9; relight(g, H.lamp4, false); const up = sienta(g, 'silla4'); gone(g, 'taquillero'); const L = g.actor('larra'); L.stop(); L.teleport(g.pt('larra4'), g.pt('larra4').yaw); g.actor('madeja').stop(); g.actor('madeja').teleport(V(-13.5, 0, g.pt('v4').z - 1.3), -100 * RAD); await g.fadeIn(0.5);
          const z4 = g.pt('v4').z, T = () => g.actor('taquillero'), dentro = (m = 0) => g.shot([-18.15, 1.92, z4 - 0.95], [-14.2, 1.42, z4 + 0.3], { fov: 44, move: m > 0 ? [m, 0, 0.015] : null }), fuera = () => { const h = g.player.head; g.shot([-13.75, 1.62, z4 + 0.6], [h.x, h.y - 0.17, h.z], { fov: 24 }); }, cara = id => () => { const a = g.actor(id); if (a) g.shot([-17.25, 1.66, z4 - 0.62], () => a.head.add(V(0, -0.14, 0)), { fov: 27 }); }, corriendo = () => { const a = pon(g, 'taquillero', V(-12.8, 0, g.pt('v4').z + 6.4)); a.walkTo(g.pt('fuera4'), { speed: 4.4, near: 0.2 }).catch(() => {}); };
          await dice(g, 'cerrado_abre', {
            'Dentro hay una silla': () => dentro(0.02), 'Se oye correr': () => { corriendo(); dentro(0.02); }, '...Buenas noches': cara('taquillero'), 'Buenas noches. Dígame': fuera, '¿Yo? Yo quería': cara('taquillero'), 'Concedío': fuera,
            'Quince minutos': cara('larra'), '¿Y usté qué venía': fuera, 'No lo recuerdo': cara('larra'), 'Po vuelva usté': fuera, 'Larra se quita un guante': () => { const L = g.actor('larra').head; g.shot([L.x - 1.3, 1.62, L.z - 0.75], [L.x, L.y - 0.16, L.z], { fov: 38 }); }, 'Espe arranca un billete': () => { const h = g.player.head; g.shot([h.x + 1.15, 1.75, h.z + 0.55], [h.x + 0.2, h.y - 0.3, h.z], { fov: 40 }); },
            'Se quita la visera': () => { dentro(); const a = T(); if (!a) return; if (a.visera) a.visera.visible = false; a.sellos?.forEach((s, i) => { s.removeFromParent(); s.rotation.set(0, 0, 0); s.position.set(-15.2, 1.13, g.pt('v4').z - 0.3 + i * 0.075); g.world.root.add(s); }); },
          });
          await g.fadeOut(0.5); up(); g.place('v4'); gone(g, 'taquillero'); pon(g, 'larra', 'larra4', { fixed: true }); await g.fadeIn(0.5);
        });
      } },

    { id: 'cantina', at: 'v4',
      setup(g) { const H = g.world.handles; if (g.resuming) { H.cerrado.visible = false; H.lamp4.intensity = 0.9; H.shutters.forEach((s, i) => s.set(i === 3 ? 1 : 0, true)); gone(g, 'taquillero'); } if (!aqui(g, 'cantina')) return; mad(g, 'cola4'); if (g.resuming) relight(g, H.lamp4, false); },
      async run(g) {
        g.flag('c10c_paso', 0); g.objective('Entra en la cantina'); await g.reach('cantina', { r: 3.4 }); g.objective(null);
        await todos(g, {
          becquer1: { at: 'becquer', stand: 'becquerE', label: 'Pedir una servilleta', name: 'El de la mesa del fondo', r: 2.3, run: () => g.cine(async () => {
            aparte(g, -20.3, -53.7, 'becquer'); await g.walk('becquerE', { r: 0.35 }); await g.say('becquer1'); const v = g.actor('viajante');
            await dice(g, 'golondrinas', { 'Un viajante se levanta': () => { v.setPose(null); v.teleport(g.pt('viajante'), g.pt('viajante').yaw); } });}) },
          carmen1: { at: 'carmenE', label: 'Sentarse', name: 'La del mantón', r: 2.2, run: () => g.cine(async () => { aparte(g, -16.55, -46.1, 'carmen'); await g.walk(V(-19.2, 0, -46), { r: 0.4 }); const up = sienta(g, 'carmenE'); try { await g.say('carmen1'); } finally { up(); g.place(V(-19.4, 0, -46), PI / 2); } }) },
        }, 'cantina'); g.actor('madeja')?.follow(g.player, FOLLOW);
      } },

    { id: 'vapor', at: 'vaporIni',
      setup(g) {
        const w = g.world, H = w.handles, pl = g.player; pl.hiddenFrom = null; if (!aqui(g, 'vapor')) return; if (g.resuming) mad(g, 'vaporIni'); ronda(g, (g.flag('c10c_paso') || 0) % 3);
        pl.hiddenFrom = e => g.eng.world === w && H.veil(e.pos, pl.pos) > 0.45;
      },
      async run(g) {
        const H = g.world.handles, pl = g.player, paso = (g.flag('c10c_paso') || 0) % 3; g.flag('c10c_paso', paso); g.music('sigilo'); g.objective('Cruza cuando sople la máquina');
        if (paso) { const at = paso === 1 ? 'anden2' : 'anden3'; g.place(at); mad(g, at); const q = g.pt(at); g.actor('madeja').teleport(V(q.x - 0.5, q.y, q.z + 1.2)); }
        let said = -20; tick(g, 'cloud', () => { if (g.flag('c10c_paso') === 3) return true; if (g.time - said > 16 && g.actors.enemies.some(e => (e.fsm.in('suspect') || e.fsm.in('search') || e.fsm.in('chase')) && e.pos.distanceTo(pl.pos) < 22 && H.veil(e.pos, pl.pos) > 0.45)) { said = g.time; aside(g, 'vapor_visto'); } });
        if (!paso) tick(g, 'told', () => { if (pl.pos.z > -53 || g.eng.game.talks) return false; aside(g, 'vapor'); return true; });
        if (paso < 1) { await g.reach('anden2', { r: 2.6 }); g.flag('c10c_paso', 1); } if (paso < 2) { await g.reach('anden3', { r: 2.6 }); g.flag('c10c_paso', 2); } await g.reach('anden4', { r: 3 }); g.flag('c10c_paso', 3);
        g.objective(null);
      } },

    { id: 'enclavamiento', at: 'anden4',
      setup(g) { g.player.hiddenFrom = null; gone(g, 'f3'); for (const id of ['f1', 'f2']) g.actor(id)?.setPassive?.(true); if (!aqui(g, 'enclavamiento')) return; mad(g, 'finA4'); const a = pon(g, 'jefe', V(14.55, 5.2, -109.4), { fixed: true }); a.yaw = PI; },
      async run(g) {
        const w = g.world, H = w.handles, G = g.eng.game, pl = g.player, J = g.actor('jefe') ?? pon(g, 'jefe', V(14.55, 5.2, -109.4), { fixed: true });
        g.music('estacion'); g.objective('Pon verde el correo'); await g.reach('escalera', { r: 1.6 }); await g.reach('arriba', { r: 1.6 });
        await g.cine(async () => { await g.walk('garita', { r: 0.4 }); await g.say('enclavamiento'); }); const M = g.actor('madeja'); M.stop(); M.walkTo(V(9.45, 5.2, -109.3), { near: 0.3 }).then(() => { M.faceTo = PI * 0.8; }).catch(() => {});
        // The frame is a lock seen from the inside: each lever is held by the one before it. The diagram over the window reads from left to right.
        let k = 0, busy = false, mal = 0, said = -9, view = false, blink = 0; const set = new Set(), its = H.lev.map(l => g.thing('palanca' + l.n, V(l.x, 5.2, -110.95), 'Palanca ' + l.n, async () => {
          if (busy || set.has(l.n)) return; busy = true; pl.faceTo = PI;
          if (l.n === ORDER[k]) { l.to = -0.32; g.sfx('trinquete', V(l.x, 6, -111.7)); await g.wait(0.35); g.sfx('pin_set', V(l.x, 6, -111.7)); set.add(l.n); k++; H.diagram[l.n](true); const P = H.points[l.n]; if (P) { P.set(true); relight(g, P.lamp, false); g.sfx('crate', P.lamp.pos, { vol: 0.8 }); } it(l.n).enabled = false; }
          else { l.to = 0.12; g.sfx('pin_fail', V(l.x, 6, -111.7)); g.shake(0.1); await g.wait(0.22); l.to = 0.32; mal++; if (g.time - said > 6) { said = g.time; aside(g, 'encl_mal'); } }
          pl.faceTo = null; busy = false; }, { r: 0.75 })), it = n => its[H.lev.findIndex(l => l.n === n)];
        tick(g, 'frame', dt => { if (k >= ORDER.length) return true; const near = flat(pl.pos, g.pt('palancas')) < 2.1 && Math.abs(pl.pos.y - 5.2) < 1; if (near !== view && !G.inCine && !G.talks) { view = near; if (near) g.shot([12, 7.35, -108.55], [12, 6.5, -112.6], { fov: 66 }); else g.release(); } blink += dt; if (mal > 1 && ORDER[k]) { const on = blink % 1 < 0.4; if (on !== H.lit) { H.lit = on; H.diagram[ORDER[k]](on); } } });
        await g.reach('palancas', { r: 1.5 }); g.eng.cam.snap(PI);
        await g.until(() => k >= ORDER.length && !busy, { label: 'levers', timeout: g.bot ? 240 : 0, help: () => it(ORDER[Math.min(k, ORDER.length - 1)])?.pos, after: 50, bot: () => { const q = it(ORDER[k]); if (q && G.hint?.it !== q) G.hint = { type: 'use', pos: q.pos, it: q }; } }); G.hint = null; for (const q of its) q.enabled = false; g.objective(null); for (const n of ORDER) H.diagram[n](true);
        await g.cine(async () => { await g.wait(0.3); const verde = tween(g, 1.5, () => {}).then(() => tween(g, 1.1, q => { H.signal.set(sst(q)); if (q > 0.5) relight(g, H.signal.lamp); })).catch(() => {}); await dice(g, 'encl_bien', { 'dame la bandera': () => { J.bandera ??= porta(g, J, bandera(), [0, 0, 0], BAJA); } }); await verde; H.signal.set(1); relight(g, H.signal.lamp); }); M.faceTo = null; M.follow(pl, FOLLOW);
      } },

    { id: 'correo', at: 'finA4',
      setup(g) {
        const H = g.world.handles; if (g.resuming) { for (const n of ORDER) { H.diagram[n](true); const l = H.lev.find(x => x.n === n); l.a = l.to = -0.32; if (H.points[n]) { H.points[n].set(true); if (aqui(g, 'correo')) relight(g, H.points[n].lamp, false); } } H.poseLevers(); H.signal.set(1); if (aqui(g, 'correo')) relight(g, H.signal.lamp); }
        gone(g, 'f1', 'f2', 'f3'); H.vanOpen(1); if (!aqui(g, 'correo')) return; mad(g, 'finA4'); if (g.resuming) subeAlAnden(g);
      },
      async run(g) {
        const w = g.world, H = w.handles, pl = g.player, F = g.eng.game.state.flags; g.objective('Pon verde el correo', 'correo');
        // the station-master takes the stairs as soon as she does; the rest have heard that something moves
        if (!g.actor('carmen') || flat(g.actor('carmen').pos, g.pt('correoCarmen')) > 2) subeAlAnden(g); await g.reach('correo', { r: 1.8 }); g.objective(null); g.music('adios', { hold: true });
        await g.cine(async () => {
          await g.walk('correo', { r: 0.4 }); g.actor('jefe').faceTo = Math.atan2(pl.pos.x - g.actor('jefe').pos.x, pl.pos.z - g.actor('jefe').pos.z);
          const papel = hoja(), C = () => g.actor('carmen'), enVan = V(9.0, 0, H.van.z), dentro = () => { papel.position.set(H.van.x - w.points.correo.x + pl.pos.x - 0.9, 1.35, H.van.z + 0.2); papel.rotation.set(-1.2, 0.3, 0); w.root.add(papel); };
          await dice(g, 'correo', {
            'El correo tiembla': () => g.shot([H.van.x + 5.2, 1.95, H.van.z + 3.1], [H.van.x + 0.6, 1.6, H.van.z - 0.3], { fov: 48, move: [-0.12, 0, -0.07] }),
            'Es una hoja doblá': () => inHand(g, 'jefe', papel, 0.06), 'esta vez ya está dentro': dentro, 'El jefe levanta el lápiz': () => inHand(g, 'jefe', papel, 0.06),
            'Carmen está en el andén': () => { const c = C().head; g.shot([c.x - 1.5, 1.6, c.z - 1.3], [c.x, c.y - 0.1, c.z], { fov: 36, move: [0.03, 0, 0.02] }); },
            '¡Madame!': () => { C()?.walkTo(enVan, { speed: 1.35, near: 0.3 }); }, 'Mérimée se sienta': () => { C()?.hide(true); const m = pon(g, 'merimee', 'bancoMer', { fixed: true }); m.setPose('sit'); m.teleport(g.pt('bancoMer'), g.pt('bancoMer').yaw); const p = m.head; g.shot([p.x - 1.7, 1.35, p.z - 1.2], [p.x, p.y - 0.25, p.z], { fov: 40 }); },
          });
          // the first train in a hundred years
          let go = null; const sale = () => go ??= tween(g, 17, q => { const t = q * 17, d = 0.46 * t * t; H.mailTo(Math.min(150, d)); if (t > 1 && !H.exhaust.on) H.exhaust.on = 1; }).then(() => { H.mailTo(150); H.exhaust.on = 0; }), chuf = () => { let n = 0; tick(g, 'chuffs', dt => { if (H.mail.at >= 140) return true; n -= dt; if (n <= 0) { n = clamp(1.25 - H.mail.at * 0.012, 0.24, 1.25); g.sfx('rush', V(6.7, 3, ENGINES[2][1] - H.mail.at), { vol: 0.7, pitch: 0.55 }); } }); };
          await dice(g, 'sale', {
            '¡Viajeros al tren!': () => { tween(g, 0.9, q => H.vanOpen(1 - sst(q))).then(() => g.sfx('door_slam', V(H.van.x, 1.5, H.van.z), { vol: 0.8 })).catch(() => {}); },
            'Esta vez no es pa no olvidar': () => { const j = g.actor('jefe'); j.faceTo = PI; j.setPose('point'); j.bandera?.userData.giro.set(...ALTA); g.sfx('bell', 'correo', { vol: 0.6 }); relight(g, H.mailLight, false); sale(); chuf(); g.shot([11.6, 2.0, -76.2], () => V(6.9, 2.4, Math.max(-100, ENGINES[2][1] + 3 - H.mail.at)), { fov: 58 }); },
            'Los que esperaban en las maletas': () => { dePie(g); g.shake(0.12); },
          });
          relight(g, H.mailLight, false); relight(g, H.vanLight, false); g.shot([10.4, 2.1, -92], [6.0, 3.2, -150], { fov: 52, move: [0.05, 0.05, 0] }); await go; await g.wait(1.2);
          if (F.tren === 'carmen') gone(g, 'carmen'); g.actor('jefe').setPose(null);
        });
      } },

    { id: 'archivo', at: 'finA4',
      setup(g) {
        const H = g.world.handles; if (g.resuming) { H.mailTo(150); H.vanOpen(0); } if (!aqui(g, 'archivo')) return; if (g.resuming) { relight(g, H.mailLight, false); relight(g, H.vanLight, false); subeAlAnden(g, true); } mad(g, 'finA4');
        const o = g.spawn('ortiz', 'familiar', 'letraB', { seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' }, fixed: true, pose: 'sit' }); o.teleport(g.pt('letraB'), g.pt('letraB').yaw); o.solid = false; o.hide(true);
        if (!o.zapato) { const z = o.zapato = g.eng.P?.zapato?.({}) ?? zapato(); z.position.set(19.55, 0.0, -151.35); z.rotation.y = 0.8; z.visible = false; g.world.root.add(z); }
        for (const [id, x, z, x2, z2, seed] of [['f4', 21.3, -139, 21.5, -146.4, 6], ['f5', 18.6, -157.6, 21.2, -156.2, 8]]) g.enemy(id, 'familiar', V(x, 0, z), { ...FOE, sight: 8, speed: 1.1, wait: 5, seed, name: 'Familiar', route: [V(x, 0, z), V(x2, 0, z2)] });
      },
      async run(g) {
        const pl = g.player; g.music('oficio'); g.objective('Mira qué se lleva el Oficio'); await g.reach('muelleA', { r: 2.2 }); g.objective(null);
        for (const id of ['f4', 'f5']) g.actor(id)?.setPassive(true);
        await g.cine(async () => {
          g.safe(true); g.shot('camUnica', 'archivo', { fov: 40, move: [0.05, 0, 0.12] }); await g.walk('cedulas', { r: 0.5, run: true }); pl.faceTo = PI / 2;
          await dice(g, 'archivo', { 'Espe no contesta': () => { pl.faceTo = PI / 2; const h = pl.head; g.shot([h.x - 0.35, 1.5, h.z + 1.9], [h.x + 0.2, 1.3, h.z], { fov: 40, move: [0, 0.01, -0.03] }); }, 'Hay un cajón más chico': () => { pl.setPose(null); const b = g.pt('letraB'); g.shot([b.x - 1.5, 1.25, b.z + 1.1], [b.x, 0.3, b.z], { fov: 40 }); } });
          pl.setPose(null); await g.walk('ortizE', { r: 0.4 }); const o = g.actor('ortiz'); pl.faceTo = Math.atan2(o.pos.x - pl.pos.x, o.pos.z - pl.pos.z);
          o.hide(false); if (o.zapato) o.zapato.visible = true; await dice(g, 'ortiz_anden', { 'Hay alguien sentao': () => { const h = o.head; g.shot([h.x - 2.5, 1.95, h.z + 1.7], [h.x - 0.1, 0.42, h.z], { fov: 44, move: [0.05, 0, -0.03] }); }, 'Se pone el zapato': () => { if (o.zapato) o.zapato.visible = false; o.setPose(null); o.teleport(V(19.4, 0, -152.6), 178 * RAD); o.faceTo = PI; o.setPose('point'); }, 'Los están quitando': () => {} });
          g.safe(!!g.bot);
        });
      } },

    { id: 'medianoche', at: 'muelleA',
      setup(g) {
        if (g.resuming) for (const id of ['f4', 'f5']) g.actor(id)?.setPassive?.(true); if (!aqui(g, 'medianoche')) return; if (g.resuming) mad(g, 'muelleA');
        gone(g, 'becquer'); const b = pon(g, 'becquer', 'becFin0'); porta(g, b, maletin(), [0, 0, 0], [0, PI / 2, 0], 'L'); lleva(b, false); pon(g, 'jefe', 'jefeFin', { fixed: true });
      },
      async run(g) {
        const w = g.world, H = w.handles, pl = g.player; g.objective('Sigue los raíles'); await g.reach('boca', { r: 2.4 }); g.objective(null);
        await g.cine(async () => {
          g.shot([3.2, 2.2, -118.5], 'relojN', { fov: 50, move: [0, 0.05, -0.12] }); const b = g.actor('becquer');
          await dice(g, 'medianoche', {
            'El reloj grande marca': () => { g.shot([0.6, 4.6, -20.5], [0, 11.4, -14.2], { fov: 40, move: [0, 0.06, 0.05] }); },
            'Bécquer pasa a su lao': () => { g.release(); b.walkTo(g.pt('becFin'), { speed: 1.5, near: 0.25 }); },
            '¿Eso es él?': () => { b.setPose('listen'); }, 'No me diga la calle': () => { b.setPose(null); b.faceTo = Math.atan2(H.puertaBec.x - b.pos.x, H.puertaBec.z - b.pos.z); },
            'Se le van las primeras': () => { b.setPose(null); b.walkTo(g.pt('puertaBec'), { speed: 1.35, near: 0.5 }).then(() => gone(g, 'becquer')).catch(() => {}); g.shot([1.4, 1.9, -108.6], () => { const q = g.actor('becquer'); return q ? q.head.add(V(0, -0.2, 0)) : V(-19, 1.4, -118); }, { fov: 40 }); },
          });
        });
        g.objective('Sigue los raíles'); await g.reach('railes', { r: 3.5 }); aside(g, 'via'); await g.reach('railes2', { r: 4 }); await g.reach('finRailes', { r: 2.4 }); g.objective(null);
        await g.cine(async () => { g.walk('salida').catch(() => {}); g.shot([-49.5, 2.2, -155.2], [-62, 1.6, -158.4], { fov: 48, move: [-0.1, 0.03, -0.05] }); await g.wait(1.6); await g.fadeOut(1.2); });
      } },
  ],
};

/** One use of something, with one line of its talk that sets a thing going. */
async function dice_(g, words, fn, run) { const ui = g.eng.ui, was = ui.line, mine = function (who, text, q) { if (text.includes(words)) { ui.line = was; try { fn(); } catch (e) { console.error(e); } } return was.call(this, who, text, q); }; ui.line = mine; try { await run(); } finally { if (ui.line === mine) ui.line = was; } }
/** The cantina, as it is when she comes in: a poet, a traveller with his glass, and the table where there are three cold coffees. */
function cantina(g) {
  const b = pon(g, 'becquer', 'becquer', { fixed: true, pose: 'sit' }); lleva(b, false); const s = V(-20.0, 0, -52.25); s.yaw = 208 * RAD; pon(g, 'viajante', s, { fixed: true, pose: 'sit' }); pon(g, 'carmen', 'carmen', { fixed: true, pose: 'sit' }); const m = pon(g, 'merimee', 'merimee', { fixed: true, pose: 'sit' }); for (const a of [b, m, g.actor('carmen'), g.actor('viajante')]) a.solid = false;
}
/** Platform four, when the mail is about to go: the station-master with his flag, Carmen and her author, the clerk on his day off, and Larra. */
function subeAlAnden(g, after = false) {
  gone(g, 'larra', 'taquillero'); const j = pon(g, 'jefe', 'jefeCorreo', { fixed: true }); j.bandera = porta(g, j, bandera(), [0, 0, 0], BAJA); const F = g.eng.game.state.flags, p = g.pt('correoCarmen'), at = (x, z, r) => { const v = V(x, 0, z); v.yaw = r * RAD; return v; };
  if (after && F.tren === 'carmen') gone(g, 'carmen'); else pon(g, 'carmen', 'correoCarmen'); if (after && F.tren === 'carmen') pon(g, 'merimee', 'bancoMer', { fixed: true, pose: 'sit' }); else pon(g, 'merimee', at(p.x + 1.5, p.z + 0.5, -120), { fixed: true });
  const t = pon(g, 'taquillero', at(11.9, -73.6, -80), { fixed: true }); if (t.visera) t.visera.visible = false; t.sellos?.forEach(s => { s.visible = false; }); pon(g, 'larra', at(12.7, -72.4, -95), { fixed: true });
}
const zapato = () => { const m = new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.4 }); m.userData.own = true; const o = new THREE.Group(), a = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.17, 4, 10).rotateX(PI / 2).scale(1, 0.7, 1), m), b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.07, 12), m); a.position.y = 0.035; b.position.set(0, 0.075, -0.06); a.castShadow = b.castShadow = true; o.add(a, b); return o; };
