// Chapter 2 — Nadie. Above, the next morning. Nobody can see Espe: she tries everything and gets nowhere, then the
// beggars tell her what she is and where the way down is. No enemies: the opponent is being ignored.
import * as THREE from 'three';
import { makeRegadera } from '../districts/santacruz_morning.js';

const { PI, sin, cos, min, max } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const ease = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
const H = g => g.world.handles;

/** Someone who cannot see Espe. (The dialogue camera makes everyone near look at whoever speaks, except folk.) */
const HOMBRES = new Set(['vecino', 'gruista', 'acompanante']);
function blind(g, id, at, seed, name, o = {}) { const a = g.spawn(id, 'folk', at, { seed, sex: HOMBRES.has(id) ? 'm' : 'f', above: true, name, ...o }); a.isFolk = true; return a; }

/** Run fn(k) with k going 0 to 1 over `sec` seconds of game time. */
async function tween(g, sec, fn) { const t0 = g.time; await g.until(() => { const k = min(1, (g.time - t0) / sec); fn(k); return k >= 1; }, { label: 'tween' }); }

/** Things to try, in any order, that all go wrong. Ends when `need` of them have. list: { id, at, label, knot, r, before } */
async function tries(g, list, need, label) {
  const G = g.eng.game, done = new Set(), its = {}, hints = {}; let busy = false, n = 0;
  for (const o of list) {
    const it = its[o.id] = g.thing(o.id, o.at, o.label, async () => { if (busy || done.has(o.id)) return; busy = true; done.add(o.id); it.enabled = false; G.hint = null; try { await o.before?.(); await g.say(o.knot); n++; } finally { busy = false; } }, { r: o.r ?? 1.6 });
    hints[o.id] = { type: 'use', pos: it.pos, it };
  }
  await g.until(() => n >= need && !busy, { label, timeout: g.bot ? 240 : 0, bot: () => { if (!busy) { const o = list.find(x => !done.has(x.id)); if (o) G.hint = hints[o.id]; } } });
  G.hint = null; G.setGoal(null); for (const k in its) its[k].enabled = false;
}

// ---------- the tow truck: it follows a road (a curve the district gives) and pushes people out of its way
function truck(g) {
  const h = H(g), T = h.truck; if (T) return T;
  const { root, moto, wheels, beacon, amber, BED } = h.grua, road = h.road, len = road.getLength(), size = [1.5, 1.9, 4.2], q = new THREE.Quaternion(), p = V(0, 0, 0), kin = g.eng.phys.addKinematic(size, { x: 0, y: -50, z: 0 }, q);
  const t = h.truck = {
    s: 0, len, v: 0, root,
    place(s) { const d = s - this.s; this.s = s; const u = min(1, max(0, s / len)); road.getPointAt(u, p); const a = road.getTangentAt(u); root.position.copy(p); root.rotation.y = Math.atan2(a.x, a.z); for (const w of wheels) w.rotation.x += d / 0.3; q.setFromAxisAngle(UP, root.rotation.y); g.eng.phys.setKinematic(kin, root.visible ? { x: p.x, y: 1, z: p.z } : { x: p.x, y: -50, z: p.z }, q); amber.emissiveIntensity = 0.6 + 2.4 * max(0, sin(g.time * 9)); beacon.rotation.y += 0.2; },
    show(on) { root.visible = on; this.place(this.s); },
    load() { moto.position.copy(BED); moto.rotation.set(0, 0, 0); h.grua.rig(V(0, 1.72, -1.1)); },
    /** a point beside the cab: side +1 is the driver's left */
    beside(z, side) { const y = root.rotation.y; return V(p.x + sin(y) * z + cos(y) * side, 0, p.z + cos(y) * z - sin(y) * side); },
    nearest(x, z) { let b = 1e9, s = 0; for (let i = 0; i <= 400; i++) { const c = road.getPointAt(i / 400), d = Math.hypot(c.x - x, c.z - z); if (d < b) { b = d; s = i / 400 * len; } } return s; },
    /** Drive to s = end. speed(distance to the player) gives the pace. */
    async drive(end, speed, bot) { let last = g.time, hum = 0; await g.until(() => { const dt = min(0.1, g.time - last); last = g.time; const d = root.position.distanceTo(g.player.pos), want = min(speed(d), 1.2 + (end - this.s) * 1.6); this.v += max(-9 * dt, min(4.5 * dt, want - this.v)); this.place(min(end, this.s + max(0.3, this.v) * dt)); if ((hum -= dt) < 0) { hum = 0.55; g.sfx('rush', p.clone(), { vol: 0.3, pitch: 0.45 }); } return this.s >= end - 0.05; }, { label: 'truck', timeout: g.bot ? 120 : 0, bot }); this.v = 0; },
  };
  t.show(true); return t;
}

/** Talking to somebody who sits on the ground: the usual dialogue camera frames standing heads, so these talks have a low two-shot of their own. */
const SENTAOS = { remedios: [[-6.5, 0, -44.5], [-4.9, 1.35, -41.0], [-7.4, 0.72, -43.8]], tieso: [[39.0, 0, -51.5], [42.6, 1.35, -49.6], [39.7, 0.72, -52.4]] };
const sentao = (g, who, knot = who) => g.cine(async () => {
  const [at, cam, look] = SENTAOS[who], a = g.actor(who).pos; g.place(at, Math.atan2(a.x - at[0], a.z - at[2]));
  g.shot(cam, look, { fov: 47, move: [-0.015, 0, 0] }); await g.say(knot);
});

/** Her own front door: the lock game, with pins that will not have her. The first pin sets; the others slide away from the pick. */
async function refusal(g) {
  let over = false, slips = 0, hot = 0, t0 = g.time;
  const p = g.lockpick({ pins: 5, kind: 'bronce', title: 'Tu casa', pause: false }).finally(() => { over = true; });
  const w = g.until(() => {
    if (over) return true; const L = g.ui._lp; if (!L) return false; const a = L.P[L.idx], room = L.zone / 2 + 0.09;
    if (L.idx > 0 && L.lift > 0.05 && Math.abs(a.need - L.lift) < room) { a.need = a.need >= L.lift ? L.lift + room : L.lift - room; if (a.need > 0.94) a.need = max(0.2, L.lift - room - 0.12); }
    if (L.P.some(x => x.bad > 0.75)) { if (g.time > hot) { slips++; hot = g.time + 0.5; } }
    if (slips >= 5 || g.time - t0 > 45) L.finish(false);
    return false;
  }, { label: 'refusal' });
  await p; await w;
}

/** Three knocks, from Espe's boot or from underneath. */
async function knocks(g, at, below) { for (let i = 0; i < 3; i++) { g.sfx(below ? 'barrel' : 'crate', at, { pitch: below ? 0.5 : 0.8, vol: below ? 1 : 0.7 }); if (below) g.shake(0.05); await g.wait(below ? 0.45 : 0.32); } }

// what people say when Nobody walks past them
const MURMULLOS = ['¿Tú has oío algo?', 'Qué fresquito más bueno ha pasao.', 'Juraría que aquí había alguien.', '¿Eso eran pasos?', 'Se me ha puesto la carne de gallina.', 'Huele a aceite de cerradura, ¿no?', 'Hoy no hay ni un alma por aquí.', '...¿Qué estaba diciendo yo?'];
async function murmurs(g) {
  let i = 0; const heard = new Map();
  for (;;) { await g.wait(1); if (g.bot) await g.wait(5); if (g.eng.game.inCine || !g.player.control) continue; const f = g.actors.list.find(a => a.isFolk && /^folk/.test(a.id) && a.pos.distanceTo(g.player.pos) < 2.3 && !(heard.get(a.id) > g.time)); if (f) { heard.set(f.id, g.time + 90); g.bark(f.id, MURMULLOS[i++ % MURMULLOS.length]); await g.wait(9); } }
}

const TAPAS = [['tapaA', 'donde la moto'], ['tapaD', 'donde tu casa'], ['tapaC', 'donde el muro']];

export default {
  title: 'Nadie', sub: 'Barrio de Santa Cruz · las nueve y pico de la mañana', district: 'santacruz', variant: 'morning', music: 'nadie', start: 'despertar',

  setup(g) {
    g.spawn('tieso', 'tieso', 'tieso', { pose: 'sit' });
    g.loop('cicadas', true); g.loop('fountain', true, 'plazaB'); g.loop('crowd', true, 'plazaE');
    H(g).truck = null; truck(g).show(false);
    g.thing('tieso_pronto', '@tieso', 'Hablar', () => g.say('tieso_pronto'));
    blind(g, 'vecina', 'vecina', 16, 'Vecina'); blind(g, 'vecino', 'vecino', 24, 'Vecino');
    let told = false; g.thing('corral', [17.5, 0, -2.3], 'Escuchar a los vecinos', async () => { await g.say(told ? 'corral_b' : 'corral_a'); if (!told) g.codex('corral'); told = true; }, { r: 2.4 });
    murmurs(g).catch(() => {});
  },

  beats: [
    { id: 'muro', at: 'despertar',
      async run(g) {
        await g.cine(async () => {
          g.player.setPose('sit'); g.shot([-41.8, 1.25, -50.6], '@player', { fov: 38, move: [-0.05, 0, -0.03] });
          await g.wait(1.8); await g.say('despertar'); g.player.setPose(null);
        });
        g.objective('Busca la cerradura de anoche', 'muroV');
        await g.use('muroV', { label: 'Pasar la mano por el muro', r: 2.2 });
        g.player.faceTo = PI; await g.say('muro'); g.player.faceTo = null; g.codex('callejon_agua');
      } },

    { id: 'grua', at: 'plazaC',
      setup(g) {
        const T = truck(g); T.place(0); T.show(true); const { moto, rig } = H(g).grua;
        moto.position.set(-1.55, 0, -1.5); moto.rotation.set(0, -0.25, 0); rig(V(-1.5, 0.98, -1.75));     // on the ground beside the truck, already on the hook
        blind(g, 'gruista', [3.7, 0, 1.3], 24, 'Gruista').face(-PI / 2);
      },
      async run(g) {
        const T = truck(g), { moto, rig, BED } = H(g).grua, a = g.actor('gruista');
        g.objective('Vete pa la moto, donde la dejaste anoche', 'moto');
        await g.reach('moto', { r: 7.5, marker: false });
        await g.cine(async () => {
          g.place([5.6, 0, 3.6], -PI / 2); g.shot([6.9, 1.75, 5.3], [1.9, 1.15, 1.6], { fov: 50, move: [-0.04, 0.01, -0.03] });
          const from = moto.position.clone(), yaw = moto.rotation.y;
          const lift = tween(g, 9, k => { const up = ease(k / 0.35), over = ease((k - 0.35) / 0.35), dn = ease((k - 0.72) / 0.28); moto.position.set(from.x + (BED.x - from.x) * over, from.y + 1.15 * up - (1.15 - BED.y) * dn, from.z + (BED.z - from.z) * over); moto.rotation.set(0, yaw * (1 - over), sin(k * 22) * 0.05 * (1 - dn) * up); rig(V(moto.position.x, moto.position.y + 1, moto.position.z - 0.25)); });
          lift.catch(() => {}); await g.wait(1.2); await g.say('grua'); await lift; T.load(); g.sfx('crate', T.root.position.clone(), { pitch: 0.7 });
        });
        g.objective('Haz que te mire', '@gruista');
        await tries(g, [
          { id: 'habla', at: '@gruista', label: 'Hablarle', knot: 'g_habla', r: 1.8 },
          { id: 'claxon', at: [2.6, 0, -0.6], label: 'Tocar el claxon', knot: 'g_claxon', r: 1.5, before: async () => { g.sfx('organ_wrong', [1, 1, 0], { pitch: 1.5 }); g.shake(0.08); a.face(T.root.position.clone().setZ(-0.5)); await g.wait(0.9); } },
          { id: 'delante', at: [0.9, 0, -2.2], label: 'Ponerte delante', knot: 'g_delante', r: 1.7, before: () => { g.player.faceTo = 0; } },
          { id: 'cajon', at: [1.0, 0, 4.5], label: 'Abrir el cajón de la moto', knot: 'g_cajon', r: 1.8, before: async () => { g.sfx('door_creak', [1, 1, 3.5], { pitch: 1.6 }); await g.wait(0.5); } },
        ], 2, 'gruista');
        g.player.faceTo = null; a.face(-PI / 2);
        await g.say('g_arranca'); g.despawn('gruista');
      } },

    { id: 'carrera', at: 'moto',
      setup(g) { g.despawn('gruista'); const T = truck(g); T.load(); T.place(0); T.show(true); },
      async run(g) {
        const T = truck(g), G = g.eng.game, V1 = () => T.root.position.clone(), stop = T.nearest(-4.3, -39.9);
        g.sfx('door_slam', V1()); g.music('sigilo');
        g.objective('¡Que se llevan la moto! Corre detrás de la grúa');
        g.ui.marker('goal', () => V1().setY(2.7), { label: '', kind: 'goal' });
        // it keeps just ahead: near it hurries, far away it dawdles. It stops when a lady crosses by the fountain
        const s = blind(g, 'senora', 'senora', 35, 'Señora', { speed: 0.8 }), chase = { type: 'reach', pos: () => T.beside(-3.4, 0) };
        await T.drive(stop, d => d < 7 ? 6.9 : d < 13 ? 5.4 : d < 22 ? 3.6 : 1.8, () => { G.hint = chase; });
        G.hint = null; s.walkTo(g.pt('senora2'), { speed: 0.55, wait: false }).catch?.(() => {});
        g.ui.bark(() => V1().setY(2.2), '¡Señora, que se me enfría la tostá!', 3); g.wait(1.6).then(() => g.bark('senora', 'Espérate, hijo, que yo no tengo ruedas. ¡Qué bulla!', 3.4)).catch(() => {});
        g.objective('¡Ahora, que está pará! Dale en la ventanilla');
        await g.use('ventanilla', { at: T.beside(1.15, 1.35), label: 'Golpear la ventanilla', r: 2.2 });
        await g.cine(async () => { const c = T.beside(1.1, 0); g.player.faceTo = Math.atan2(c.x - g.player.pos.x, c.z - g.player.pos.z); g.shot(T.beside(2.9, 3.2).setY(1.75), T.beside(0.9, 0.6).setY(1.35), { fov: 46, move: [0.03, 0, 0.03] }); await g.wait(0.5); await g.say('ventanilla'); });
        // off again, and round the corner somebody is coming the other way
        blind(g, 'turista', 'turista', 28, 'Turista'); blind(g, 'acompanante', 'acomp', 30, 'Acompañante');
        g.objective('¡Que no se te escape!'); g.ui.marker('goal', () => V1().setY(2.7), { label: '', kind: 'goal' });
        const away = T.drive(T.len, () => 6.3); away.then(() => T.show(false), () => {});
        await g.reach('choque', { r: 2.2, marker: false }); g.ui.marker('goal', null);
        await g.cine(async () => {
          const t = g.actor('turista'), c = g.actor('acompanante'); g.place('choque', -PI / 2); g.shot([-7.6, 1.65, -44.1], [-11, 1.4, -46.1], { fov: 44, move: [-0.03, 0, 0] });
          c.walkTo(V(-12.9, 0, -45.3), { speed: 1.6, wait: false }); await t.walkTo(V(-11.05, 0, -46), { speed: 2 });
          g.sfx('crate', '@player', { vol: 0.5 }); g.shake(0.25); g.player.setPose('hurt'); g.music('nadie'); await g.wait(0.9); g.player.setPose(null);
          await g.say('turista');
          c.walkTo(V(-5, 0, -50.4), { speed: 1.5, wait: false }); await g.wait(0.6);
        });
        const area = { x0: -9, z0: -55, x1: -2.5, z1: -49 }; for (const id of ['turista', 'acompanante']) g.actor(id).wander(area); g.actor('senora')?.wander({ x0: 2, z0: -55, x1: 9, z1: -39 }, { speed: 0.7 });
        await away; T.show(false);
      } },

    { id: 'casa', at: 'choque',
      setup(g) { truck(g).show(false); },
      async run(g) {
        const G = g.eng.game, home = g.pt('home');
        await g.wait(0.8); g.player.setPose('hold'); await g.say('movil'); g.player.setPose(null);
        g.objective('Vete pa tu casa', 'home');
        await g.reach('home', { r: 3.4, marker: false });
        await g.use('llave', { at: 'home', label: 'Meter la llave', r: 1.6 }); g.sfx('pin_fail', 'home');
        g.player.faceTo = -PI / 2; await g.say('llave'); g.player.faceTo = null;
        g.objective('Es tu casa. Compruébalo', 'home');
        await tries(g, [
          { id: 'buzon', at: V(home.x, 0, home.z + 2.3), label: 'Leer el buzón', knot: 'buzon', r: 1.3 },
          { id: 'timbre', at: V(home.x, 0, home.z + 0.4), label: 'Llamar al timbre', knot: 'timbre', r: 1.2 },
          { id: 'persiana', at: V(home.x, 0, home.z - 2.6), label: 'Mirar tu ventana', knot: 'persiana', r: 1.5 },
        ], 2, 'casa');
        g.objective('Abre tu puerta', 'home');
        await g.use('cerradura', { at: 'home', label: 'Forzar tu propia cerradura', r: 1.7 });
        await g.say('cerradura'); g.music('sigilo');
        g.player.faceTo = -PI / 2; g.player.setPose('kneel'); await refusal(g);
        await g.cine(async () => {
          g.sfx('lock_shut', 'home', { pitch: 0.7 }); g.shot([home.x + 2.6, 0.95, home.z + 1.9], '@player', { fov: 36, move: [0.03, 0.01, 0.02] });
          await g.wait(1.4); g.music('nadie'); await g.say('cerradura_no'); g.player.setPose(null);
        });
        g.player.faceTo = null; g.codex('nadie');
      } },

    { id: 'encarna', at: 'plazaD',
      setup(g) {
        const had = g.actor('encarna'), e = blind(g, 'encarna', [8.55, 0, -50], 41, 'Encarna'); e.face(PI / 2);
        if (!had) { const r = makeRegadera(); e.char.handR?.add(r); }
      },
      async run(g) {
        const e = g.actor('encarna');
        g.objective('Busca a la Encarna. Esa te conoce', '@encarna');
        await g.reach('@encarna', { r: 3.4, marker: false }); g.bark('encarna', '¡Puri! ¡Bebe, reina, que estás seca!');
        g.objective('Haz que la Encarna te vea', '@encarna');
        await tries(g, [
          { id: 'e_saluda', at: [7.7, 0, -50.1], label: 'Saludarla', knot: 'e_saluda', r: 1.4 },
          { id: 'e_agua', at: [8.7, 0, -48.6], label: 'Ponerte delante de la maceta', knot: 'e_agua', r: 1.2 },
          { id: 'e_gato', at: [8.7, 0, -52.7], label: 'Hablarle al gato de la ventana', knot: 'e_gato', r: 1.4 },
        ], 2, 'encarna');
        g.spawn('remedios', 'mendigo', 'remedios', { seed: 3, pose: 'sit', name: 'La Remedios' });
        await g.cine(async () => {
          g.place([7.35, 0, -48.9], 0.9); g.shot([5.9, 1.65, -45.3], [9, 1.25, -47.7], { fov: 42, move: [0.03, 0, -0.02] });
          await e.walkTo(V(8.6, 0, -47.5), { speed: 1.3 }); e.face(PI / 2); g.player.faceTo = 0.75; await g.wait(0.7);
          await g.say('tortilla'); H(g).plate.visible = false; await e.walkTo(V(8.9, 0, -50.6), { speed: 1 }); g.sfx('door_slam', '@encarna', { vol: 0.6 });
        });
        g.despawn('encarna'); g.player.faceTo = null;
      } },

    { id: 'remedios', at: [6.6, 0, -48.6],
      setup(g) { g.despawn('encarna'); H(g).plate.visible = false; g.spawn('remedios', 'mendigo', 'remedios', { seed: 3, pose: 'sit', name: 'La Remedios' }); },
      async run(g) {
        await g.wait(1.4); g.bark('remedios', '¡Cerrajera! ¡Que se te va a quedar cara de pared!', 4.5); g.sfx('coin', '@remedios');
        g.objective('¿Quién te ha llamao?', '@remedios');
        await g.reach('@remedios', { r: 3, marker: false });
        g.music('mendigos'); await sentao(g, 'remedios'); g.codex('porteros'); g.codex('remedios');
      } },

    { id: 'tapas', at: 'plazaB',
      setup(g) { g.thing('remedios', '@remedios', 'Preguntarle otra vez', () => sentao(g, 'remedios', 'remedios_otra')); },
      async run(g) {
        const G = g.eng.game, left = new Map(TAPAS), its = {}, hints = {}; let n = 0, busy = false, last = null, t0 = g.time, marked = false;
        const say = () => g.objective(`Da tres golpes en cada tapa del nudo: ${[...left.values()].join(', ')}`);
        const ring = async id => { if (busy || !left.has(id)) return; busy = true; its[id].enabled = false; G.hint = null; try { await knocks(g, id, false); await g.wait(n ? 0.2 : 1.3); await knocks(g, id, true); left.delete(id); n++; if (left.size) say(); if (left.size === 1) last = [...left.keys()][0]; g.say('tapa' + n, { free: true, cam: 'keep' }).catch(() => {}); t0 = g.time; marked = false; g.ui.marker('goal', null); } finally { busy = false; } };
        for (const [id] of TAPAS) { its[id] = g.thing(id, id, 'Dar tres golpes con el pie', () => ring(id), { r: 1.4 }); hints[id] = { type: 'use', pos: its[id].pos, it: its[id] }; }
        say();
        await g.until(() => {
          if (!marked && !busy && left.size && g.time - t0 > 70) { marked = true; const p = g.pt([...left.keys()].sort((a, b) => g.pt(a).distanceTo(g.player.pos) - g.pt(b).distanceTo(g.player.pos))[0]); g.ui.marker('goal', () => V(p.x, p.y + 1.2, p.z), { label: '', kind: 'item' }); }
          return last && !busy && g.pt(last).distanceTo(g.player.pos) < 4.2;                      // the third one does not wait for her
        }, { label: 'tapas', timeout: g.bot ? 300 : 0, bot: () => { if (!busy) G.hint = hints[[...left.keys()][0]]; } });
        G.hint = null; its[last].enabled = false; g.ui.marker('goal', null); g.music('sigilo');
        await knocks(g, last, true); await g.say('tapa3', { free: true, cam: 'keep' });
      } },

    { id: 'tieso', at: 'plazaC',
      setup(g) { const it = g.world.it('tieso_pronto'); if (it) it.enabled = false; const r = g.world.it('remedios'); if (r) r.enabled = false; },
      async run(g) {
        g.objective('Ve a la Puerta del Perdón, debajo de la Giralda', '@tieso');
        await g.reach('@tieso', { r: 3, marker: false });
        g.music('mendigos'); await sentao(g, 'tieso'); g.flag('tieso_toll', 'keys'); g.codex('tieso'); g.codex('puerta_perdon');
        const how = g.flag('tieso_pago'), what = how === 'anilla' ? 'Las llaves de una casa. La anilla, no: la interesada se queda con el hueco.' : how === 'nombradas' ? 'Cuatro llaves: portal, casa, buzón y una que no se sabe. La que no se sabe, con mucho sentimiento.' : 'Las llaves de una casa, sin contar, a petición de la interesada.';
        await g.letter('Recibo', `RECIBÍO de NADIE, vecina de Santa Cruz:\n\n${what}\n\nEn concepto de peaje. No se admiten devoluciones ni lágrimas.\n\nFirmao: El Tieso. (Hay una huella de gorrión.)`);
        await g.say('recibo');
      } },

    { id: 'bajada', at: 'plazaE',
      async run(g) {
        const pl = g.player, { hole, lid } = H(g).hole, mat = H(g).felpudo, t = g.actor('tieso');
        g.objective('Levanta al Tieso. No se dobla', '@tieso');
        await g.use('palanca', { at: '@tieso', label: 'Hacer palanca con el Tieso', r: 2.2 });
        await sentao(g, 'tieso', 'palanca'); g.shake(0.12); t.setPose(null);
        t.walkTo(V(42.05, 0, -50.9), { speed: 1.3, wait: false });
        g.objective('Baja por la puerta chica', 'cover');
        await g.use('tapa', { at: 'cover', label: 'Mirar la tapa', r: 1.9 });
        await g.cine(async () => {
          g.place([43.3, 0, -48.9], PI); g.shot([46.3, 1.7, -47.1], [42.9, 1.0, -50.3], { fov: 42, move: [-0.04, 0, -0.01] });
          await t.walkTo(V(42.05, 0, -50.9), { speed: 1.5 }); t.face(V(43.1, 0, -49.5)); mat.visible = true; await g.wait(0.6); await g.say('bajada');
          g.shot([44.7, 1.5, -48.7], [42.8, 0.35, -50.3], { fov: 40, move: [0.02, 0.01, 0.02] }); await g.wait(0.5);
          hole.visible = true; g.sfx('stone_move', 'cover');
          await tween(g, 1.8, k => { const e = ease(k); lid.position.set(-0.98 * e, 0.022 + 0.07 * sin(PI * min(1, e * 1.4)), 0.14 * e); lid.rotation.z = 0.1 * sin(PI * e); lid.rotation.y = 0.5 * e; });
          g.shot([46.1, 1.75, -48.2], [42.7, 1.1, -50.2], { fov: 42, move: [-0.03, 0, -0.02] }); await g.wait(0.4); await g.say('abierta');
          // down she goes: the disc of dark hides whatever is under it
          g.shot([44.5, 2.7, -48.2], [43, 0.25, -50.2], { fov: 40, move: [-0.05, 0.03, -0.05] });
          await g.walk('cover', { r: 0.12 }); let sink = 0; const up = pl.update; pl.update = function (dt) { up.call(this, dt); this.char.root.position.y -= sink; };
          try {
            g.sfx('step_stone', 'cover'); await tween(g, 3.6, k => { const s = k * 5, i = Math.floor(s); sink = 1.95 * (i + ease((s - i) * 1.6)) / 5; });
            g.music('abajo'); await g.fadeOut(1.4); await g.say('oscuro', { cam: 'keep' }); g.sfx('stone_move', 'cover'); await g.wait(1.1); g.sfx('gate_slam', 'cover'); await g.wait(2.2);
          } finally { pl.update = up; delete pl.update; }
        });
      } },
  ],
};
