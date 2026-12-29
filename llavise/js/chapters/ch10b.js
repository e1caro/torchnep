// Chapter 10b — El patio de Monipodio. A door with an eye in it, a floor nobody treads on, three locks that also have to shut, a question
// that all three answers pass, a man in the corner who once put this house in a book, the raid, the roofs, and a vote with beans at the bottom of a dry well.
// The level is js/districts/monipodio.js; what people hold is made in monipodio_util.js. The talk is story/ch10b.ink, and nothing of it is written here:
// tell(g, knot, { words: fn }) moves the stage when a line with those words comes on.
import * as THREE from 'three';
import { inHand } from './encuentro.js';
import { PATIO, WET, WELL, UP, AZ, DEEP } from '../districts/monipodio.js';
import { Q } from '../core.js';
import { PI, V, P, clamp, lerp, sst, flat, tick, tween, aside, plano, tell, mano, pie, manos, carril, sienta, candado, aplastado, guantelete, hurto, zapatos, teja, velita, gotas, haz, fregona, libroEnManos, onBody, mesh, mats } from './monipodio_util.js';

const FOLLOW = { dist: 1.5, speed: 4.8 }, H = g => g.world.handles, low = () => Q.level === 'low', { sin, cos, max, min, abs, hypot, atan2 } = Math, [WX, WZ] = WELL;
const inWet = p => p.x > WET.x0 && p.x < WET.x1 && p.z > WET.z0 && p.z < WET.z1 && p.y < 0.6;

// ---------- the people of the house ----------
// They wear what the common kinds have; whoever gets a body of their own (js/people.js, by the id) needs only a line here. k: their size.
const QUIEN = {
  monipodio: ['monipodio', { name: 'Monipodio', speed: 1.5 }],
  rinconete: ['folk', { seed: 7537, sex: 'm', name: 'Rinconete', k: 0.93 }], cortadillo: ['folk', { seed: 3764, sex: 'm', name: 'Cortadillo', k: 0.9 }], tagarete: ['folk', { seed: 2048, sex: 'm', name: 'Tagarete', k: 0.82 }],
  pipota: ['folk', { seed: 435, sex: 'f', name: 'Pipota', k: 0.93, speed: 1.2 }], chiquiznaque: ['folk', { seed: 381, sex: 'm', name: 'Chiquiznaque', k: 1.03 }], maniferro: ['folk', { seed: 11545, sex: 'm', name: 'Maniferro', k: 1.05 }], cervantes: ['folk', { seed: 10600, sex: 'm', name: 'Cervantes' }],
  ortiz: ['familiar', { seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' } }], benitez: ['familiar', { seed: 3, name: 'Benítez' }],
};
/** Somebody of the house goes to p, a place with a yaw. When the game loads into a beat, or with ya, they are there at once. o: pose there, sit, speed. */
function va(g, id, p, o = {}) {
  const [kind, { k = 1, speed, ...q }] = QUIEN[id]; let a = g.actor(id); if (a?.riel && !o.sit) { g.despawn(id); a = null; } const nuevo = !a;
  if (!a) { a = g.spawn(id, kind, p, { ...q, ...(speed ? { speed } : {}), pose: null }); if (k !== 1) { a.char.root.scale.setScalar(k); a.height *= k; } }
  viste(g, id, a); a.hide(false); a.look = null;
  if (o.sit) { sienta(g, id, p); if (o.pose) a.setPose(o.pose); return a; }
  if (nuevo || g.resuming || o.ya) { a.stop(); a.teleport(p, p.yaw ?? null); a.faceTo = p.yaw ?? null; a.setPose(o.pose ?? null); return a; }
  if (flat(a.pos, p) > 0.35 || abs(a.pos.y - p.y) > 1) a.walkTo(p, { near: 0.3, ...(o.speed ? { speed: o.speed } : {}) }).then(ok => { if (ok && g.actor(id) === a) a.setPose(o.pose ?? null); }); else { a.stop(); a.faceTo = p.yaw ?? null; a.setPose(o.pose ?? null); } return a;
}
const pon = (g, id, p, o = {}) => va(g, id, p, { ...o, ya: true });
const espe = (g, p, pose = null) => { const pl = g.player; pl.setPose(null); pl.faceTo = null; g.place(p); if (p.yaw != null) pl.faceTo = p.yaw; pl.setPose(pose); };
const madeja = (g, p, follow = true) => { let m = g.actor('madeja'); if (m?.riel) { g.despawn('madeja'); m = null; } m = g.spawn('madeja', 'madeja', p, { pose: null }); m.setPose(null); if (follow) m.follow(g.player, FOLLOW); return m; };
const quieta = (g, p) => { const m = madeja(g, p, false); m.stop(); m.teleport(p, p.yaw ?? null); m.faceTo = p.yaw ?? null; return m; };

/** What each one never puts down. Once for each body. */
function viste(g, id, a) {
  if (a.puesto) return; a.puesto = true; const C = H(g).cosas, M = mats();
  if (id === 'monipodio') fregona(g, a);
  if (id === 'maniferro') { const G = guantelete(); a.hierro = inHand(g, id, G, 0); }
  if (id === 'chiquiznaque') { const e = C.free('espada'); e.position.set(-0.34, 1.02, 0.2); e.scale.setScalar(1.12); a.char.root.add(e); manos(a, R => { if (a.pose) return; mano(R, 'R', [-0.33, 1.05, 0.2], [-0.9, -0.4, -0.4], 0.7); }); }      // leaning on it, the point on the ground
  if (id === 'pipota') { const v = a.vela = velita(); v.position.set(-0.13, 1.0, 0.36); a.char.root.add(v); a.pide = 0; manos(a, R => { const s = a.pose === 'sit', y = s ? 0.86 : 1.0; v.position.y = y; mano(R, 'R', [-0.16, y - 0.01, 0.33], [-0.8, -0.8, -0.2], 0.4); if (a.pide) mano(R, 'L', [0.12, s ? 0.84 : 1.02, 0.44], [0.8, -0.8, -0.2], 0.1); }); }
  if (id === 'cervantes') { const o = new THREE.Group(), pl = [0, 1, 2].map(i => { const m = mesh(C.hoja(3, 0.21, 0.29, 3, 0.006, i, 1), C.papel); m.rotation.y = -0.12 + i * 0.13; m.position.set(i * 0.012, i * 0.004, i * 0.008); return m; }); o.add(...pl); o.position.set(0.02, 0.64, 0.33); o.rotation.x = 0.12; a.char.root.add(o); const pluma = new THREE.Group(); pluma.add(mesh(new THREE.CylinderGeometry(0.0014, 0.0022, 0.2, 5).translate(0, 0.1, 0), M.cera), mesh(new THREE.PlaneGeometry(0.026, 0.14).translate(0.004, 0.14, 0), M.papel)); a.char.root.add(pluma); let t = 0; a.escribe = true;
    manos(a, (R, dt) => { t += dt; const w = a.escribe && !a.talk ? 1 : 0, x = -0.07 + w * (0.03 * sin(t * 7) + 0.05 * ((t * 0.22) % 1)), z = 0.36 + w * 0.006 * cos(t * 11); mano(R, 'L', [0.13, 0.665, 0.33], [0.9, -0.6, -0.3], 0.12); mano(R, 'R', [x - 0.02, 0.715, z - 0.03], [-0.9, -0.5, -0.3], 0.7); pluma.position.set(x, 0.665, z + 0.02); pluma.rotation.set(-0.5, 0, -0.35 + w * 0.05 * sin(t * 7)); }); }      // the left hand never moves
  if (id === 'rinconete') { const naipes = mesh(new THREE.BoxGeometry(0.062, 0.088, 0.022), M.rojo); naipes.rotation.z = 0.1; onBody(g, id, naipes, [0.12, 0.96, 0.175], 'Pelvis'); }
}
/** Where everybody is while nothing happens. The places change with the beat. */
const SITIOS = {
  patio: { tagarete: P(11.7, 24.72, -90), cortadillo: P(13.0, 25.12, 165), rinconete: P(13.0, 22.55, 20), maniferro: P(13.3, 26.5, 180), pipota: P(17.45, 19.55, 180), chiquiznaque: P(23.35, 26.5, -90), monipodio: P(17.9, 28.8, 180) },
  examen: { tagarete: P(12.9, 24.6, 60), cortadillo: P(16.4, 19.95, 90), rinconete: P(17.7, 19.5, 90), maniferro: P(20.05, 19.55, -80), pipota: P(17.0, 19.35, 130), chiquiznaque: P(21.75, 19.45, -90), monipodio: P(20.95, 20.0, -92) },
  libro: { tagarete: P(13.2, 22.05, 60), cortadillo: P(22.95, 21.4, 20), rinconete: P(23.45, 22.75, 20), maniferro: P(21.2, 19.5, 100), pipota: P(17.45, 19.55, 180), chiquiznaque: P(23.15, 26.35, 180), monipodio: P(23.05, 23.3, 12) },
};
function casa(g, plan, but = []) { const S = SITIOS[plan]; for (const id in S) if (!but.includes(id)) va(g, id, S[id]); cervantes(g); }
function cervantes(g) { const a = g.actor('cervantes'); if (a) { a.escribe = true; return a; } return va(g, 'cervantes', P(23.55, 28.93, -135), { sit: true }); }

// ---------- the floor, and who looks after it ----------
/** Whoever treads on the wet brick leaves sand on it, and hears about it: two seconds of shouting and no more. He comes along the edge and wipes it off. */
function vigila(g) {
  const h = H(g), S = h.suelo, pl = g.player, last = V(), R = h.ronda = { on: false, calla: 0, i: 0, n: 0 }; let far = 0, side = 1, busy = 0, since = 0;
  const DICE = ['¡POR LA ORILLA!', '¡QUE ESTÁ FREGAO!', '¡Pisando los papeles!'], K = { x0: WET.x0 - 0.5, x1: WET.x1 + 0.5, z0: WET.z0 - 0.5, z1: WET.z1 + 0.5 };
  const borde = p => { const d = [[p.x - K.x0, K.x0, p.z], [K.x1 - p.x, K.x1, p.z], [p.z - K.z0, p.x, K.z0], [K.z1 - p.z, p.x, K.z1]].sort((a, b) => a[0] - b[0])[0]; return V(clamp(d[1], K.x0, K.x1), 0, clamp(d[2], K.z0, K.z1)); };
  tick(g, 'floor', dt => {
    R.calla -= dt; if (!R.on) { last.copy(pl.pos); return; } far += flat(pl.pos, last); last.copy(pl.pos);
    if (inWet(pl.pos) && pl.control && !g.eng.game.inCine) { since = 0; if (far > 0.58) { far = 0; side = -side; const s = sin(pl.yaw), c = cos(pl.yaw); S.step(pl.pos.x + c * 0.09 * side, pl.pos.z - s * 0.09 * side, pl.yaw); } const m = g.actor('monipodio'); if (m && R.calla < 0) { R.calla = 4.2; R.n++; g.bark('monipodio', DICE[R.i++ % DICE.length], 2); g.sfx('step_water', pl.pos, { vol: 0.6 }); m.face(pl.pos); m.char.act?.('chop'); } } else since += dt;
    const m = g.actor('monipodio'), feet = S.feet(); if (!m || m.riel || !feet.length || g.eng.story.live && !g.eng.story.live.free || g.eng.game.inCine) return; busy -= dt;
    if (busy < 0 && since > 0.6) { busy = 1.6; const f = feet[0], b = borde(f); if (flat(m.pos, b) > 0.7) m.walkTo(b, { speed: 2.4, near: 0.4, wait: false }); else { m.stop(); m.face(V(f.x, 0, f.z)); for (const q of feet) if (hypot(q.x - m.pos.x, q.z - m.pos.z) < 4.6) S.mop(q.x, q.z, 0.05); } }
  });
}
/** The lights that go with a face (js/habla.js) must not stand against a white wall in rooms this narrow: they would burn a hole of light in it. */
function paredes(g) {
  const w = g.world, a = 0.95, q = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi), lejos = p => { if (g.eng.world !== w || p.y > 3.3 || p.y < -1) return; const { x, z } = p;
    if (x > 12.2 && x < 24.9 && z > 18.4 && z < 31.4) { p.x = q(x, PATIO.x0 + a, PATIO.x1 - a); p.z = q(z, PATIO.z0 + a, 31.2 - a); } else if (x > 2 && x <= 12.2 && z > 23 && z < 25.6) p.z = 24.3; else if (x > 22 && x < 25 && z > 6.8 && z <= 18.4) p.x = 23.55; else if (x > 0.9 && x <= 2.4 && z > 14) p.x = 0.9; };
  for (const l of [g.eng.gfx.pKey, g.eng.gfx.pRim, g.eng.gfx.hero]) { if (!l) continue; if (!l.suyo) { l.suyo = l.updateMatrix; l.updateMatrix = function () { l.lejos?.(this.position); l.suyo.call(this); }; } l.lejos = lejos; }
}
/** The one mirror of the graphics card goes to what the lens can see: the floor of the courtyard, or the river. */
function espejos(g) { const h = H(g); tick(g, 'mirror', () => { const c = g.eng.gfx.camera.position, z = c.z, W = c.y < -2 ? 'no' : c.z < 14 && c.y < 9 ? 'rio' : c.x > 2.2 && z > 17 && z < 31.5 || abs(z - 24.3) < 3.5 && c.x > -2 && h.casaAbierta ? 'patio' : c.y > 3 ? 'patio' : 'no'; if (h.where !== W) h.espejo(W);
  const cine = g.eng.game.inCine > 0; if (h.brillo !== cine) { h.brillo = cine; for (const p of g.world.pickups) if (p.mesh && !p.taken) p.mesh.visible = !cine; } }); }      // and what glints on the ground keeps out of the scenes

// ---------- the three locks ----------
const CERRADURAS = [{ pins: 3, kind: 'hierro', family: 'candao', d: 3, title: 'La primera de Maniferro', id: 'ch10b/1' }, { pins: 4, kind: 'bronce', family: 'palancas', d: 3, title: 'La segunda de Maniferro', id: 'ch10b/2' }, { pins: 4, kind: 'hierro', family: 'oido', d: 3, notes: true, title: 'La tercera de Maniferro', id: 'ch10b/3' }];
/** The three on the lid of the barrel, and the one that was. */
function candados(g) {
  const h = H(g); if (h.candados) return h.candados; const [x, y, z] = h.mesa, L = h.candados = [0, 1, 2].map(i => { const c = candado(i); c.position.set(x + [-0.19, 0.0, 0.19][i], y + 0.045, z + [0.03, 0.12, 0.03][i]); c.rotation.y = [0.25, -0.1, -0.3][i]; c.scale.setScalar(1.12); g.world.root.add(c); c.k = 0; c.to = 0; return c; });
  tick(g, 'locks', dt => { for (const c of L) if (c.k !== c.to) { c.k += clamp(c.to - c.k, -dt * 3.2, dt * 3.2); c.abre(c.k); } }); return L;
}
async function examen(g, i) {
  const pl = g.player, L = candados(g), h = H(g), o = CERRADURAS[i], at = V(h.mesa[0], h.mesa[1] + 0.12, h.mesa[2]); g.objective('Abre tres. Y ciérralas', g.pt('mesaExamen'));
  for (;;) {
    await g.use('examen' + i, { at, label: ['Abrir la primera', 'Abrir la segunda', 'Abrir la tercera'][i], r: 1.7, from: 'mesaExamen' });
    pl.faceTo = atan2(at.x - pl.pos.x, at.z - pl.pos.z); pl.setPose('hold'); let ok = false; try { ok = await g.lockpick(o); } finally { pl.setPose(null); pl.faceTo = null; }
    if (ok) break; g.sfx('pin_fail', at); aside(g, 'examen_mal');
  }
  L[i].to = 1; if (i === 2) return; const dicho = tell(g, 'examen_' + (i + 1), i ? {} : { 'Cierra. Señor Monipodio': () => { L[0].to = 0; } }, { free: true, cam: 'keep' }).catch(() => {}); if (i) g.wait(3.4).then(() => { L[1].to = 0; g.sfx('lock_shut', at); }).catch(() => {}); void dicho;
}

// ---------- the bench of those who beg ----------
/** The blanket over a head: 0 folded on the knees, 1 over everything but a hand. */
function manta(g, a, tint) { const o = H(g).cosas.free(low() ? 'manta_l' : 'manta', tint), S = { k: 0, o, pon(k) { S.k = k; o.visible = k > 0.03; const e = sst(k); o.scale.set(1, 0.5 + 0.5 * e, lerp(1.25, 1, e)); o.position.y = 0.1 * (1 - e); } }; const s = (a.height ?? 1.68) / 1.68; o.userData.s = s; a.char.root.add(o); S.pon(0); return S; }
/** She on the bench, with her hand out. */
function pide(g) { const h = H(g), pl = g.player; if (h.pide) return h.pide; const m = manta(g, pl, 0x6d5a44), suelta = sienta(g, 'espe', P(23.72, 24.3, -90)); manos(pl, R => { const k = sst(m.k); if (k > 0.02) mano(R, 'R', [-0.12, lerp(0.62, 0.88, k), lerp(0.3, 0.5, k)], [-0.8, -0.8, -0.1], 0.08); }); const c = h.pide = { m, fuera() { suelta(); manos(pl, null); m.o.removeFromParent(); h.pide = null; } }; return c; }

// ---------- the roofs ----------
/** A constable on the flat roof across the street swings a lantern over the tiles. It has to rest on her for a while before he believes it. */
function linterna(g) {
  const h = H(g), pl = g.player, B = haz(g.world, 1.25), src = h.farolero ?? V(-3.4, 8.2, 31), to = V(), at = V(9, AZ, 25), hit = V(), S = h.haz = { B, on: true, visto: 0, busca: 0, sobre: 0, foco: null }; let t = 1.7; B.ver(true);
  const cae = (x, z) => { const p = g.eng.phys.raycast(V(x, AZ + 2.2, z), V(x, AZ - 1, z), { staticOnly: true }); return p ? p.point.y : AZ; };
  tick(g, 'beam', dt => {
    if (h.haz !== S || !S.on) { B.ver(false); return true; } t += dt; S.busca -= dt;
    if (S.foco) { to.copy(S.foco); if (S.busca < 0) S.foco = null; } else { const a = t * 0.5; to.set(9.25 + 1.35 * sin(a), 0, 32.6 + 7.4 * cos(a)); }      // up one side of the roofs and back by the other
    at.lerp(to, 1 - Math.exp(-dt * (S.foco ? 3.2 : 2.2))); const y = cae(at.x, at.z); hit.set(at.x, y, at.z); const n = abs(at.z - 33) < 3.1 && y > AZ + 0.06 ? V(0, 1, (at.z > 33 ? 1 : -1) * 0.32).normalize() : undefined; B.pon(src, hit, n); if (h.farolActor) h.farolActor.faceTo = atan2(at.x - src.x, at.z - src.z);
    const d = hypot(pl.pos.x - at.x, pl.pos.z - at.z), dentro = d < 1.15 && pl.pos.y > AZ - 0.8 && pl.control, tapa = dentro && g.eng.phys.raycast(src, V(pl.pos.x, pl.pos.y + 0.9, pl.pos.z), { staticOnly: true }); S.sobre = dentro && !tapa ? S.sobre + dt : max(0, S.sobre - dt * 1.4); g.eng.game.tension = clamp(S.sobre * 0.9);
    if (S.sobre > 0.9 && S.visto === 0) { S.visto = 1; S.foco = pl.pos.clone(); S.busca = 2.4; g.sfx('whistle', src); aside(g, 'tejados_visto'); }
    if (S.visto && S.foco) S.foco.lerp(pl.pos, 1 - Math.exp(-dt * 1.1));      // it goes after her, slower than she runs
    if (S.sobre > 2.6 && !g.bot) { S.on = false; g.fail('La luz se te queda puesta en la espalda. En los tejaos, el amarillo no es un color: es una dirección.'); }
    if (S.visto && S.sobre === 0 && S.busca < 0) S.visto = 0;
  });
  return S;
}

// ---------- the council under the well ----------
const CH = (dx, dz, yaw = null) => P(WX + dx, WZ + dz, yaw, DEEP);
/** Every beggar of the city that fits, on folding chairs. */
function cabildo(g) {
  const L = H(g).sillas, n = low() ? 12 : 21, Y = DEEP; let k = 0; const at = i => { const s = L[i]; return P(s.x, s.z, s.yaw, Y); }, sit = (id, kind, i, o) => { const a = g.actor(id) ?? g.spawn(id, kind, at(i), { fixed: true, pose: 'sit', ...o }); a.o.silla = true; a.solid = false; carril(g, a).teleport(at(i)); a.teleport(at(i), at(i).yaw); a.faceTo = at(i).yaw; a.setPose('sit'); return a; };
  sit('nino', 'nino', 2, { name: 'El Niño' }); sit('remedios', 'remedios', 14, { name: 'La Remedios' }); sit('seno', 'seno', 13, { name: 'La Seño' }); k = 3;
  const SEM = [103, 5, 16, 27, 60, 71, 125, 37, 49, 82, 93, 115, 136, 148, 159, 170, 181, 193, 204, 214, 226], order = [0, 1, 12, 3, 15, 4, 16, 5, 17, 6, 18, 7, 19, 8, 20, 9, 21, 10, 22, 11, 23];
  for (let i = 0; i < order.length && k < n; i++, k++) { const m = i % 3 === 2, id = 'pobre' + i; sit(id, m ? 'mendigo' : 'folk', order[i], m ? { seed: i, name: 'Uno que pide' } : { seed: SEM[i], name: 'Uno que pide' }); }
  const t = g.actor('tieso') ?? g.spawn('tieso', 'tieso', CH(0, 4.35, 180), { fixed: true, pose: null, name: 'El Tieso' }); t.teleport(CH(0, 4.0, 180), PI); t.faceTo = PI; t.setPose(null);
  pon(g, 'monipodio', CH(-1.75, -2.35, 25)); pon(g, 'rinconete', CH(-1.02, 0.55, 90)); pon(g, 'chiquiznaque', CH(-3.1, -4.3, 35)); pon(g, 'maniferro', CH(3.1, -4.2, -35)); pon(g, 'cortadillo', CH(-2.35, -3.3, 30)); pon(g, 'pipota', CH(2.3, -2.9, -30)); const f = g.actor('monipodio').fregona; f.friega = false; f.modo = 'planta';
}
/** They get up one by one and go past the jar: the hand over its mouth, the bean, the sound. */
function votan(g) {
  const Y = DEEP, jar = V(WX, Y + 0.86, WZ), N = low() ? 4 : 6, S = { cae: 0 }, bola = mesh(new THREE.SphereGeometry(0.014, 10, 7), mats().haba); bola.scale.set(1.3, 0.8, 0.9); bola.visible = false; g.world.root.add(bola);
  const cola = Array.from({ length: N }, (_, i) => { const p = CH(0.62 + i * 0.5, -1.9 - i * 0.42, -60), a = g.spawn('vota' + i, i % 2 ? 'mendigo' : 'folk', p, { seed: [238, 1, 247, 2, 258, 3][i], name: 'Uno que pide', speed: 1.15 }); a.teleport(p, p.yaw); return a; });
  const pasa = async a => { await a.walkTo(CH(0.05 - 0.06, -1.02, 0), { near: 0.22, speed: 1.2 }); a.face(jar); a.brazo = 0; manos(a, (R, dt) => { a.brazo = min(1, (a.brazo ?? 0) + dt * 2.6); mano(R, 'R', [-0.05, lerp(0.85, 1.12, sst(a.brazo)), lerp(0.25, 0.86, sst(a.brazo))], [-0.8, -0.3, -0.3], 0.5); }); await g.wait(0.55); bola.visible = true; const t0 = g.time; await g.until(() => { const q = (g.time - t0) / 0.24; bola.position.set(jar.x, lerp(jar.y + 0.32, jar.y - 0.12, q * q), jar.z - 0.05); return q >= 1; }, { label: 'bean' }); bola.visible = false; S.cae++; g.sfx('pin_tick', jar); manos(a, null); a.walkTo(CH(-3.4, -1.4 - (S.cae % 3) * 0.6, 60), { near: 0.4, speed: 1.2, wait: false }); };
  S.fin = (async () => { for (const a of cola) await pasa(a); })().catch(() => {}); S.cola = cola; return S;
}

// ---------- the chapter ----------
const Z = 24.3;
export default {
  title: 'El patio de Monipodio', sub: 'Triana, calle Troya · la víspera, de noche', district: 'monipodio', variant: 'below', music: 'monipodio', start: 'start',
  caught: { familiar: 'Detenía por ir por lo alto. Agravante: el tejao no era suyo.' },
  setup(g) {
    const h = H(g); tick(g, 'house', dt => h.tick(dt)); espejos(g); vigila(g); const G = gotas(g); h.gota = G; paredes(g); tick(g, 'drop', dt => { if (h.where === 'patio' || low()) G.tick(dt); }); g.loop('drips', true, V(18.5, 0.2, 24.3));
    g.thing('puesto', 'paqui', 'Comprar', () => g.shop(), { r: 2.4 });
  },
  beats: [
    { id: 'calle', at: 'start',
      setup(g) { g.spawn('paqui', 'paqui', 'paqui', { name: 'Paqui la de los Perdíos', fixed: true }); madeja(g, 'madejaStart'); va(g, 'tagarete', P(3.25, Z, -90)).hide(true); H(g).ojo.abre = 0; },
      async run(g) {
        g.music('monipodio'); await g.cine(async () => {
          espe(g, P(0.72, 45.6, 195)); quieta(g, P(-0.28, 45.05, 160)); g.shot([-0.95, 0.5, 48.4], [0.55, 1.35, 34], { fov: 50, move: [0.05, 0.16, -0.1] }); await g.wait(1.6);
          await tell(g, 'llegada', { 'Las puertas grandes': () => g.shot([0.2, 2.5, 36.5], [1.7, 1.2, Z], { fov: 38, move: [0, -0.03, -0.12] }) });
        });
        madeja(g, 'madejaStart'); g.objective('Llama donde hay luz', 'puerta_m'); await g.reach('puerta_m', { r: 1.5 });
      } },

    { id: 'santo_sena', at: 'puerta_m',
      setup(g) { madeja(g, P(-0.2, 25.2)); const t = va(g, 'tagarete', P(3.25, Z, -90), { ya: true }); t.hide(true); H(g).ojo.abre = 0; g.door('monipodio').close(true); },
      async run(g) {
        const h = H(g), O = h.ojo, t = g.actor('tagarete'), pl = g.player; let abre = 0, mojao = 0; tick(g, 'eye', dt => { if (h.casaAbierta) return true; O.abre += (abre - O.abre) * min(1, dt * 7); O.llora += clamp(mojao - O.llora, -dt, dt * 0.55); O.tick(dt, g.eng.gfx.camera.position); });
        g.objective('Di el santo y seña', 'mirilla'); await g.use('llamar', { at: 'mirilla', label: 'Llamar', r: 1.9, from: 'puerta_m' });
        const ojo = (cerca = 0) => plano(g, V(1.36 + cerca * 0.16, 1.19, Z + 0.07), V(1.99, 1.168, Z), { fov: 19, move: [0.006, 0, -0.002] }), P0 = g.eng.story.plano;
        // he is only an eye until the door opens: his lines are the eye, everybody else's are seen from the door
        const film = (sp, li) => { if (h.casaAbierta) { t.film = null; try { return P0.frame(sp, li); } finally { t.film = null; } } if (sp === t) { ojo(); return true; } const m = sp !== pl, a = sp.head; plano(g, m ? V(1.62, 1.52, 23.85) : V(1.72, 1.36, 24.62), V(a.x, a.y - 0.05, a.z), { fov: m ? 40 : 36, move: [-0.012, 0, 0] }); return true; };
        await g.cine(async () => {
          await g.walk('puerta_m', { r: 0.25 }); pl.faceTo = PI / 2; quieta(g, P(0.0, 23.35, 62)); t.film = film; g.shot([-0.75, 1.5, 25.7], [2.1, 1.25, 24.2], { fov: 40, move: [0.06, -0.03, -0.05] }); pl.setPose('point'); await g.wait(0.35); g.sfx('step_wood', 'mirilla'); await g.wait(0.22); g.sfx('step_wood', 'mirilla'); await g.wait(0.6); pl.setPose(null);
          await tell(g, 'santo_sena', {
            'Una puerta baja': () => { ojo(); g.wait(0.7).then(() => { abre = 1; }).catch(() => {}); }, '?': () => { if (!h.casaAbierta) ojo(); },
            'El ojo se queda quieto': () => { ojo(1); mojao = 1; },
            '...Es esa': () => { h.casaAbierta = true; t.hide(false); t.film = null; plano(g, V(-0.95, 1.62, 25.35), V(3.4, 1.05, 24.25), { fov: 40, move: [0.09, -0.02, -0.03] }); },
          });
        });
        madeja(g, P(0.05, 25.05)); g.objective('Entra', 'entra');
      } },

    { id: 'patio', at: 'puerta_m',
      setup(g) { H(g).casaAbierta = true; g.door('monipodio').open(true); madeja(g, P(-0.2, 25.2)); casa(g, 'patio', ['tagarete']); const t = va(g, 'tagarete', P(9.4, 24.75, -90)); t.film = null; g.actor('monipodio').fregona.friega = true; if (g.resuming) espe(g, P(3.2, Z, 90)); },
      async run(g) {
        const h = H(g), pl = g.player; g.objective('Entra', 'entra'); await g.reach('entra', { r: 1.3 }); g.music('monipodio');
        await g.cine(async () => {
          espe(g, P(13.68, Z, 90)); quieta(g, P(12.95, 23.45, 90)); for (const id in SITIOS.patio) if (id !== 'tagarete') pon(g, id, SITIOS.patio[id]); pon(g, 'tagarete', P(12.3, 24.95, 80)); const mo = g.actor('monipodio'), co = g.actor('cortadillo'), ma = g.actor('maniferro'), pi = g.actor('pipota'); let paso = 0, k = 0, hurta = null;
          tick(g, 'foot', dt => { if (paso === null) return true; k += clamp(paso - k, -dt * 2.4, dt * 2.4); });
          manos(pl, R => { const e = sst(k); if (e > 0.01) pie(R, 'R', [-0.08, 0.09 + 0.2 * e, 0.1 + 0.42 * e], [-0.1, 0.4, 1]); });
          plano(g, V(13.05, 1.62, 24.5), V(20.4, 0.75, 24.1), { fov: 56, move: [0.11, 0.02, 0] });
          await tell(g, 'patio', {
            'Un patio chico': () => plano(g, V(13.6, 2.42, 24.75), V(19.4, 0.3, 24.0), { fov: 62, move: [0.1, -0.09, -0.02] }),
            'Espe adelanta un pie': () => { paso = 1; plano(g, V(15.35, 0.26, 23.72), V(14.12, 0.3, 24.28), { fov: 34, move: [-0.02, 0, 0.01] }); },
            '¡QUIETA AHÍ!': () => { mo.stop(); mo.face(pl.pos); mo.fregona.modo = 'alto'; plano(g, V(17.35, 0.3, 26.3), () => V(mo.pos.x, 1.35, mo.pos.z), { fov: 46, move: [0, 0.03, 0.03] }); g.shake(0.25); },
            'con el pie en el aire': () => plano(g, V(17.4, 0.42, 23.7), V(13.8, 0.98, 24.25), { fov: 33, move: [-0.05, 0.01, 0.02] }),
            'Monipodio es altísimo': () => { mo.fregona.modo = 'planta'; const t0 = g.time; plano(g, V(mo.pos.x - 0.35, 0.42, mo.pos.z - 2.15), () => V(mo.pos.x, lerp(0.16, 1.78, sst((g.time - t0 - 0.5) / 3.6)), mo.pos.z), { fov: 40, move: [0.03, 0.12, 0] }); },
            'Por la orilla. Pisando': () => { mo.fregona.modo = null; paso = 0; va(g, 'monipodio', P(13.55, 27.1, 180), { speed: 1.7 }); plano(g, V(15.35, 1.52, 25.35), () => V(mo.vis.x, 1.42, mo.vis.z), { fov: 46, move: [0.01, 0, 0.01], luz: mo }); },
            'Esto es de vuesa merced': () => { co.face(pl.pos); hurta = hurto(); hurta.position.set(-0.1, 1.09, 0.5); hurta.metro.visible = hurta.caramelo.visible = false; co.char.root.add(hurta); manos(co, R => mano(R, 'R', [-0.12, 1.06, 0.43], [-0.8, -0.8, -0.1], 0.05)); },
            'Y esto. Y el metro': () => { hurta.metro.visible = hurta.caramelo.visible = true; co.char.root.updateWorldMatrix(true, true); const c = hurta.getWorldPosition(V()); plano(g, c.clone().add(V(0.36, 0.42, 0.14)), c, { fov: 32, move: [-0.01, -0.01, 0] }); va(g, 'pipota', P(13.75, 23.25, 12), { speed: 1.5 }); },
            '¿Tienes suelto': () => { hurta?.removeFromParent(); manos(co, null); va(g, 'cortadillo', P(12.95, 25.75, 150)); pon(g, 'pipota', P(13.75, 23.25, 12)); pi.pide = 1; plano(g, V(14.75, 1.5, 24.75), () => V(pi.vis.x + 0.05, 1.32, pi.vis.z), { fov: 36, move: [-0.02, 0, 0], luz: pi }); },
            'Choca.': () => { va(g, 'maniferro', P(13.62, 25.32, 180), { ya: true }); plano(g, V(13.05, 1.5, 23.75), V(13.6, 1.6, 25.32), { fov: 38, move: [0.01, 0, 0.02], luz: ma }); },
            'Espe le da la mano': () => { pi.pide = 0; pl.faceTo = 0; pl.look = null; ma.face(pl.pos); const c = () => V((pl.vis.x + ma.vis.x) / 2 + 0.02, 1.06, (pl.vis.z + ma.vis.z) / 2), en = (a, R) => { const q = R.worldToLocal(c()); mano(R, 'R', [q.x, q.y + 0.012 * sin(g.time * 9), q.z - 0.075], [-0.7, -0.8, -0.2], 0.35); }; manos(pl, R => en(pl, R)); manos(ma, R => en(ma, R)); plano(g, V(14.75, 1.3, 24.62), c, { fov: 30, move: [-0.03, 0, 0] }); g.wait(0.9).then(() => pl.char.act?.('startle')).catch(() => {}); },
            'Sean ustedes bienvenidas': () => { manos(pl, null); manos(ma, null); pon(g, 'maniferro', P(15.0, 28.85, 160)); pon(g, 'monipodio', P(13.6, 25.8, 180)); plano(g, V(13.35, 1.35, 23.6), V(13.6, 1.62, 25.8), { fov: 40, move: [0.01, 0.01, 0.02], luz: mo }); },
          });
          paso = null; manos(pl, null); manos(co, null); manos(ma, null); hurta?.removeFromParent();
        });
        for (const id of ['monipodio']) g.actor(id).fregona.modo = null; h.ronda.on = true; va(g, 'cortadillo', SITIOS.examen.cortadillo); for (const id of ['rinconete', 'maniferro', 'pipota', 'chiquiznaque', 'monipodio', 'tagarete']) va(g, id, SITIOS.examen[id]); madeja(g, P(12.95, 23.45)); candados(g);
        g.objective('Entra por la orilla', 'mesaExamen'); await g.reach('mesaExamen', { r: 1.25 });
      } },

    { id: 'examen1', at: 'mesaExamen',
      setup(g) { dentro(g); casa(g, 'examen'); madeja(g, P(18.2, 20.2, 120)); candados(g); },
      async run(g) {
        const h = H(g), L = candados(g), ma = g.actor('maniferro'), [bx, by, bz] = h.mesa; let roto = null;
        await g.cine(async () => {
          escena(g, 'examen'); espe(g, P(bx, 19.98, 180)); quieta(g, P(18.05, 20.22, 140)); plano(g, V(20.3, 1.75, 22.6), V(19.1, 1.05, 19.3), { fov: 44, move: [-0.08, 0, -0.03] });
          await tell(g, 'examen_ini', {
            'Maniferro coge la primera': () => { roto = aplastado(); roto.visible = false; de(ma, SITIOS.examen.maniferro); const c = L[0], from = c.position.clone(), c0 = c.rotation.clone(), en = V(), t0 = g.time; let crac = false; plano(g, V(18.42, 1.3, 19.02), V(19.75, 1.36, 19.55), { fov: 44, move: [0.03, 0, 0.01], luz: ma }); g.world.root.add(roto);
              manos(ma, R => { const t = g.time - t0, k = sst(t / 0.7) - sst((t - 3.4) / 0.6), q = R.worldToLocal(V(lerp(from.x, bx + 0.42, sst((t - 0.7) / 0.6)), lerp(by + 0.12, 1.2, sst((t - 0.7) / 0.6)), lerp(from.z, bz + 0.28, sst((t - 0.7) / 0.6)))); if (k > 0.01) mano(R, 'R', [lerp(-0.25, q.x, k), lerp(0.85, q.y, k), lerp(0.1, q.z, k)], [-0.8, -0.7, -0.2], 0.15 + 0.7 * sst((t - 1.2) / 0.5)); if (t > 0.7) { const m = crac ? roto : c; ma.hierro.getWorldPosition(en); m.position.copy(en).add(V(0, -0.03, 0.02)); m.rotation.set(0.9, 0.5, 0); } if (t > 1.75 && !crac) { crac = true; c.visible = false; roto.visible = true; g.sfx('steel', en); g.shake(0.15); g.burst(en.clone(), { n: 12, color: 0xffd8a0, speed: 1.6, life: 0.4 }); } if (t > 4 && crac && !roto.fijo) { roto.fijo = true; } if (roto.fijo) { roto.position.set(bx + 0.27, by + 0.03, bz - 0.12); roto.rotation.set(0, 1.1, 0); c.visible = true; c.position.copy(from); c.rotation.copy(c0); manos(ma, null); } }); },
            '¿Usté lo hace en menos?': () => { ma.face(g.player.pos); },
          });
          manos(ma, null); L[0].visible = true; L[0].position.set(bx - 0.19, by + 0.045, bz + 0.03); L[0].rotation.set(0, 0.25, 0); if (roto) { roto.visible = true; roto.position.set(bx + 0.27, by + 0.03, bz - 0.12); roto.rotation.set(0, 1.1, 0); }
        });
        madeja(g, P(18.05, 20.22, 140), false).face(V(bx, 0, bz)); await examen(g, 0);
      } },

    { id: 'examen2', at: 'mesaExamen', setup(g) { dentro(g); casa(g, 'examen'); if (g.resuming) quieta(g, P(18.05, 20.22, 140)); candados(g); }, async run(g) { await examen(g, 1); } },

    { id: 'examen3', at: 'mesaExamen', setup(g) { dentro(g); casa(g, 'examen'); if (g.resuming) quieta(g, P(18.05, 20.22, 140)); candados(g); },
      async run(g) {
        await examen(g, 2); const ma = g.actor('maniferro'), L = candados(g), [bx, by, bz] = H(g).mesa, c = L[2], p0 = c.position.clone(), r0 = c.rotation.clone(), en = V();
        await g.cine(async () => {
          escena(g, 'examen'); espe(g, P(bx, 19.98, 180)); quieta(g, P(18.05, 20.22, 140)); const t0 = g.time; let was = 0;
          manos(ma, R => { const t = g.time - t0, k = sst(t / 0.8), q = R.worldToLocal(V(bx + 0.5, 1.2, bz + 0.34)); mano(R, 'L', [lerp(0.25, q.x, k), lerp(0.85, q.y, k), lerp(0.1, q.z, k)], [0.8, -0.7, -0.2], 0.5); mano(R, 'R', [lerp(-0.25, q.x - 0.12, k), lerp(0.85, q.y - 0.02, k), lerp(0.1, q.z - 0.02, k)], [-0.8, -0.7, -0.2], 0.3); if (t > 0.5) { const h = R.getObjectByName('Bip01_L_Hand'); h.getWorldPosition(en); c.position.copy(en).add(V(-0.06, 0.03, 0.03)); c.rotation.set(1.0, 0.4, 0); } const f = t > 1.2 ? Math.floor((t - 1.2) / 0.85) % 2 : 1; c.to = f ? 1 : 0; if (f !== was && t > 1.2) { was = f; g.sfx(f ? 'lock_open' : 'lock_shut', c.position, { vol: 0.7 }); } });
          await tell(g, 'examen_fin', { 'Maniferro coge la tercera': () => { de(ma, SITIOS.examen.maniferro); plano(g, V(18.5, 1.34, 19.02), V(19.8, 1.4, 19.58), { fov: 42, move: [0.03, 0, 0.01], luz: ma }); } });
          manos(ma, null); c.position.copy(p0); c.rotation.copy(r0); c.to = 0;
        });
      } },

    { id: 'pregunta', at: 'mesaExamen',
      setup(g) { dentro(g); casa(g, 'examen'); if (g.resuming) quieta(g, P(18.05, 20.22, 140)); candados(g); },
      async run(g) {
        const mo = g.actor('monipodio'), f = mo.fregona, h = H(g), m = f.m, w = g.world; g.objective('Contesta'); g.music('silence', { sec: 0 });
        await g.cine(async () => {
          escena(g, 'examen'); espe(g, P(18.95, 20.0, 90)); quieta(g, P(18.05, 20.0, 90)); pon(g, 'rinconete', P(17.75, 19.45, 90)); pon(g, 'monipodio', P(20.75, 20.1, -90)); f.modo = 'planta'; await g.wait(0.3);
          await tell(g, 'pregunta', {
            'Monipodio suelta la fregona': () => { f.modo = 'suelta'; w.root.attach(m); const a = m.position.clone(), q0 = m.quaternion.clone(), b = V(20.55, 0.06, 21.72), q1 = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-0.12, 0.03, -1).normalize()); plano(g, V(18.35, 0.24, 22.7), V(20.45, 0.62, 20.75), { fov: 48, move: [0.04, 0.01, -0.03] }); const pie0 = V(0, -1.165, 0).applyQuaternion(q0).add(a), pie1 = V(0, -1.165, 0).applyQuaternion(q1).add(b); g.wait(0.55).then(() => { const t0 = g.time; let son = false; return g.until(() => { const t = clamp((g.time - t0) / 0.62), e = t * t, q = q0.clone().slerp(q1, e), pp = pie0.clone().lerp(pie1, sst(t)); m.quaternion.copy(q); m.position.copy(pp).add(V(0, 1.165, 0).applyQuaternion(q)); if (t >= 1 && !son) { son = true; g.sfx('crate', b, { vol: 0.8 }); g.sfx('splash', b, { vol: 0.35 }); } return t >= 1; }, { label: 'mop falls' }); }).catch(() => {}); },
            'No se oye na': () => { h.gota.cae(16.9, 22.0); plano(g, V(16.2, 0.2, 21.35), V(17.5, 0.02, 23.0), { fov: 40, move: [0.01, 0.005, 0.01] }); },
            'Queda usté aprobá': () => { g.music('monipodio'); },
          });
          g.wait(0.1);
        });
        f.modo = null; mo.char.root.attach(m); for (const id of ['monipodio', 'rinconete', 'cortadillo', 'chiquiznaque']) va(g, id, SITIOS.libro[id]);
      } },

    { id: 'memoria', at: P(20.6, 20.0, 90),
      setup(g) { dentro(g); casa(g, 'libro'); madeja(g, P(20.0, 20.0, 90)); rincon(g); },
      async run(g) {
        const h = H(g), pl = g.player; g.objective('Mira el libro', V(23.6, 0.6, 23.88)); await g.use('libro', { at: V(23.65, 0.6, 23.9), label: 'Mirar el libro', r: 1.7, from: V(23.1, 0, 24.7) });
        await g.cine(async () => {
          const mo = pon(g, 'monipodio', P(23.1, 23.45, 8)), ri = pon(g, 'rinconete', P(23.35, 22.55, 5)), ch = pon(g, 'chiquiznaque', P(23.05, 26.6, 180)); void ch; pon(g, 'cortadillo', P(22.95, 21.6, 10)); espe(g, P(23.2, 24.85, 185)); quieta(g, P(23.05, 25.65, 180)); const casaLibro = h.libro.parent, p0 = h.libro.position.clone(), r0 = h.libro.rotation.clone(); mo.fregona.modo = 'suelta'; mo.fregona.m.visible = false;
          let en = null, suelta = null; const coge = (a, rev) => { if (en) { en.removeFromParent(); } en = libroEnManos(g, a, h.libro, rev); paginas(g, h.libro); }; coge(mo, true); ri.setPose(null);
          await tell(g, 'memoria', {
            'Rinconete abre un libro': () => { mo.look = V(23.1, 1.0, 23.9); const s = mo.vis; plano(g, V(s.x + 0.34, 2.06, s.z - 0.42), V(s.x + 0.0, 1.1, s.z + 0.5), { fov: 40, move: [-0.02, 0.01, 0.01] }); },
            'Memoria de los trabajos': () => { const M = mo.fregona; coge(ri, false); M.modo = null; M.m.visible = true; manos(mo, M.fn); },
            'Espe se tiene que sentar': () => { suelta = sienta(g, 'espe', P(23.7, 24.45, -90)); plano(g, V(21.5, 1.15, 25.1), V(23.7, 0.95, 24.4), { fov: 36, move: [0.03, 0, -0.01] }); },
            'Madeja no dice na': () => { const m = g.actor('madeja'); m.stop(); m.teleport(P(23.1, 23.35, 190), P(23.1, 23.35, 190).yaw); m.faceTo = PI + 0.1; pon(g, 'monipodio', P(22.95, 25.6, 180)); ri.teleport(P(23.2, 22.45, 0), 0); ri.faceTo = 0; m.look = V(23.2, 1.05, 22.9); plano(g, V(23.95, 1.62, 23.22), V(23.2, 1.12, 22.98), { fov: 44, move: [-0.02, -0.01, 0], luz: m }); manos(m, R => { const b = R.worldToLocal(h.libro.getWorldPosition(V())); mano(R, 'R', [b.x - 0.02 + 0.05 * sin(g.time * 0.9), b.y + 0.05, b.z - 0.05], [-0.8, -0.5, -0.4], 0.25); }); },
            '¿Y lo mío, en cuánto': () => manos(g.actor('madeja'), null),
          });
          manos(g.actor('madeja'), null); suelta?.(); en?.removeFromParent(); casaLibro.add(h.libro); h.libro.position.copy(p0); h.libro.rotation.copy(r0); manos(ri, null); espe(g, P(23.1, 24.9, 180));
        });
        madeja(g, P(23.05, 25.65)); g.flag('m_libro', true);
      } },

    { id: 'rincon_c', at: P(23.1, 25.2, 0),
      setup(g) { dentro(g); casa(g, 'libro'); madeja(g, P(23.0, 25.9, 0)); rincon(g); },
      async run(g) { if (g.flag('m_rincon')) return; const it = g.world.it('rincon'); if (it) it.enabled = false; g.objective('Habla con el del rincón', 'rincon_c'); await g.use('rincon2', { at: V(23.4, 0.9, 28.7), label: 'Hablar', r: 2, icon: 'talk', from: P(22.75, 28.0) }); await escenaRincon(g); } },

    { id: 'ortiz_cobra', at: P(23.0, 26.9, 180),
      setup(g) { dentro(g); casa(g, 'libro'); madeja(g, P(22.9, 27.2, 180)); const it = g.world.it('rincon'); if (it) it.enabled = false; },
      async run(g) {
        const h = H(g), pl = g.player, G = g.eng.game; g.music('sigilo'); await g.wait(0.6); va(g, 'tagarete', P(13.2, 22.05, 60), { ya: !g.actor('tagarete') }); h.ronda.on = false;
        g.shake(0.1); aside(g, 'ortiz_cobra'); const t0 = g.time; g.objective('Siéntate en el banco', V(23.6, 0.6, 24.3)); va(g, 'pipota', P(23.1, 23.6, -90), { speed: 3 }); va(g, 'monipodio', P(16.4, 28.8, 180), { speed: 2.4 }); va(g, 'rinconete', P(20.4, 28.95, 180), { speed: 2.4 }); va(g, 'maniferro', P(21.6, 28.95, 200), { speed: 2.4 }); va(g, 'chiquiznaque', P(18.4, 28.95, 170), { speed: 2.4 }); va(g, 'cortadillo', P(23.1, 22.2, -90), { speed: 2.2 });
        let sentada = false; const usa = g.use('sentarse', { at: V(23.6, 0.6, 24.3), label: 'Sentarte', r: 1.8, from: V(23.1, 0, 24.3) }).then(() => { sentada = true; }).catch(() => {}); void usa;
        await g.until(() => sentada || g.time - t0 > 15, { label: 'bench' }); const tarde = !sentada; if (tarde) { const it = g.world.it('sentarse'); it?.use?.(); }
        const B = pide(g), m = quieta(g, P(23.1, 25.6, -90)); sienta(g, 'madeja', P(23.72, 24.92, -90)); sienta(g, 'pipota', P(23.72, 23.66, -90)); g.actor('pipota').setPose('sit'); g.actor('pipota').pide = 1; const mm = manta(g, g.actor('madeja'), 0x4f5a5c); manos(g.actor('madeja'), R => mano(R, 'R', [-0.12, 0.86, 0.48], [-0.8, -0.8, -0.1], 0.08)); void m; h.mantaM = mm; for (const [id, q] of [['monipodio', P(16.4, 28.8, 180)], ['rinconete', P(20.4, 28.95, 180)], ['maniferro', P(21.6, 28.95, 200)], ['chiquiznaque', P(18.4, 28.95, 170)], ['cortadillo', P(23.1, 22.2, -90)]]) pon(g, id, q);
        if (tarde) { await tween(g, 0.9, q => { B.m.pon(q); mm.pon(q); }); }
        else { g.ui.prompt('Mantener: la manta por la cabeza'); g.objective('Tápate con la manta'); plano(g, V(20.75, 1.5, 25.35), V(23.6, 0.98, 24.42), { fov: 42, move: [0.02, 0, 0], luz: pl }); let k = 0, ta = g.time; await g.until(() => { const dt = min(0.1, g.time - ta); ta = g.time; k = clamp(k + (g.bot || g.eng.input.down('use') || g.eng.input.down('ok') ? dt * 1.25 : -dt * 0.7)); B.m.pon(k); mm.pon(min(1, (g.time - t0) * 0.5)); if (g.time - t0 > 24) k = 1; g.ui.prompt(k < 1 ? 'Mantener: la manta por la cabeza' : null); return k >= 1; }, { label: 'blanket' }); mm.pon(1); g.ui.prompt(null); }
        B.m.pon(1); if (G.candilOn) { G.candilOn = false; g.sfx('candil_off'); G.hudCounts(); }
      } },

    { id: 'ortiz_dentro', at: P(23.0, 24.3, -90),
      setup(g) { dentro(g); if (g.resuming) { casa(g, 'libro'); va(g, 'monipodio', P(16.4, 28.8, 180)); va(g, 'rinconete', P(20.4, 28.95, 180)); va(g, 'maniferro', P(21.6, 28.95, 200)); va(g, 'chiquiznaque', P(18.4, 28.95, 170)); va(g, 'cortadillo', P(23.1, 22.2, -90)); banco(g); } va(g, 'ortiz', P(5.2, Z, 90), { ya: true }); },
      async run(g) {
        const h = H(g), or = g.actor('ortiz'), pl = g.player, co = g.actor('cortadillo'), pi = g.actor('pipota'); g.music('sigilo'); if (!h.pide) banco(g);
        await g.cine(async () => {
          const cara = () => plano(g, V(24.05, 1.42, 22.2), V(22.9, 1.5, 23.15), { fov: 40, move: [-0.01, 0.01, 0], luz: or }); carril(g, co).teleport(P(23.55, 22.45, -90)); co.teleport(P(23.55, 22.45, -90), -PI / 2); co.faceTo = -PI / 2; co.setPose('ground'); const Zs = h.zapatos ??= zapatos(); Zs.position.set(13.15, 0.02, 23.58); Zs.rotation.y = -1.1; Zs.visible = false; g.world.root.add(Zs);
          const sombrero = teja(); or.teleport(P(9.2, Z, 90), PI / 2); or.walkTo(P(12.75, 24.05, 90), { speed: 1.7, near: 0.2 }); plano(g, V(14.05, 0.62, 22.75), V(12.98, 0.22, 23.75), { fov: 50, move: [0, 0.01, 0], luz: or }); await g.wait(2.3); Zs.visible = true; g.sfx('step_wood', Zs.position); await g.wait(0.5); or.teleport(P(17.4, 19.75, 90), PI / 2); or.walkTo(P(22.95, 20.6, 0), { speed: 1.35, near: 0.3, wait: false });
          await tell(g, 'ortiz_dentro', {
            'Buenas noches. Vengo': () => { or.stop(); or.teleport(P(22.85, 23.1, 60), PI / 3); or.faceTo = PI / 3; cara(); },
            '¿Con sal o sin sal?': () => plano(g, V(22.3, 1.55, 24.35), V(23.72, 1.0, 23.62), { fov: 34, move: [0.01, 0, 0], luz: pi }),
            'Con. Que hoy': () => cara(),
            'La Pipota le llena de pipas': () => { sombrero.position.set(0.12, 1.02, 0.42); or.char.root.add(sombrero); sombrero.pipas.visible = true; manos(or, R => { mano(R, 'L', [0.2, 0.98, 0.36], [0.8, -0.8, -0.2], 0.4); mano(R, 'R', [-0.06, 0.96 + 0.05 * abs(sin(g.time * 2.2)), 0.5], [-0.8, -0.6, -0.2], 0.4); }); plano(g, V(22.3, 1.72, 24.3), V(23.45, 0.98, 23.45), { fov: 44, move: [0.01, 0, 0.05] }); (async () => { await g.wait(1.5); for (let i = 0; i < 3; i++) { g.sfx('coin', V(23.2, 0.9, 23.4 + i * 0.4), { vol: 0.8 }); await g.wait(0.75); if (i === 1) { or.stop(); or.walkTo(P(22.72, 24.28, 90), { speed: 0.9, near: 0.15, wait: false }); } } })().catch(() => {}); },
            'Tenga, buena mujer': () => { or.stop(); or.teleport(P(22.72, 24.22, 88), 1.53); or.faceTo = 1.53; g.sfx('coin', V(23.2, 0.9, 24.3)); plano(g, V(22.98, 1.5, 25.5), V(23.2, 1.12, 24.25), { fov: 46, move: [0.01, 0, -0.02], luz: or }); },
            'Es que acabo de empezar': () => plano(g, V(23.0, 1.36, 25.42), V(23.22, 1.0, 24.2), { fov: 38, move: [0.01, -0.01, -0.03], luz: or }),
          });
          manos(or, R => mano(R, 'L', [0.2, 0.98, 0.36], [0.8, -0.8, -0.2], 0.4));
        });
      } },

    { id: 'redada', at: P(23.0, 24.3, -90),
      setup(g) { dentro(g); if (g.resuming) { casa(g, 'libro'); va(g, 'monipodio', P(16.4, 28.8, 180)); va(g, 'rinconete', P(20.4, 28.95, 180)); va(g, 'maniferro', P(21.6, 28.95, 200)); va(g, 'chiquiznaque', P(18.4, 28.95, 170)); va(g, 'cortadillo', P(23.1, 22.2, -90)); } if (g.actor('ortiz')) va(g, 'ortiz', P(22.9, 26.9, -120)); else va(g, 'ortiz', P(22.9, 26.9, -120), { ya: true }); va(g, 'benitez', P(3.4, Z, 90), { ya: true }); },
      async run(g) {
        const h = H(g), be = g.actor('benitez'), pl = g.player, mo = g.actor('monipodio'); g.music('sigilo');
        await g.cine(async () => {
          if (!h.pide) banco(g); pon(g, 'monipodio', P(18.4, 28.7, 180)); pon(g, 'pipota', P(16.95, 19.5, 95)); let fase = 0, t0 = 0; const K = carril(g, be); K.teleport(P(4.2, Z)); be.teleport(P(4.2, Z), PI / 2);
          await tell(g, 'redada', {
            '¡Alto al Santo Oficio!': () => { t0 = g.time; fase = 1; plano(g, V(17.75, 0.36, 25.75), () => V(lerp(13.2, 15.6, sst((g.time - t0 - 1.7) / 1.4)), lerp(1.05, 0.7, sst((g.time - t0 - 1.7) / 1.4)), 24.35), { fov: 46, move: [0.02, 0.01, 0] });
              tick(g, 'slip', dt => { if (g.actor('benitez') !== be || fase === 2) return true; const t = g.time - t0; if (t < 1.75) { K.go(lerp(4.2, 14.1, t / 1.75), Z, PI / 2, dt); return; } const u = clamp((t - 1.75) / 1.5), e = 1 - (1 - u) ** 2.2, x = lerp(14.1, 16.1, e); if (be.pose !== 'hurt' && u < 0.32) { be.setPose('hurt'); g.sfx('splash', be.pos, { vol: 0.6 }); g.bark('benitez', '¡Uy!', 1.2); } if (u > 0.3 && be.pose !== 'ground') { be.setPose('ground'); g.sfx('crate', be.pos); g.shake(0.35); } K.go(x, Z + 0.35 * sin(u * 2.6), PI / 2 + 0.7 * e, 0); if (Math.floor(e * 9) !== K.n) { K.n = Math.floor(e * 9); h.suelo.step(x - 0.6, Z + 0.35 * sin(u * 2.6), PI / 2); } if (u >= 1) return true; }); },
            '¡POR LA ORILLA! ¡QUE': () => { mo.face(be.pos); mo.char.act?.('chop'); plano(g, V(17.95, 1.25, 26.35), () => V(mo.vis.x, 1.62, mo.vis.z), { fov: 40, move: [0.01, 0, 0.03], luz: mo }); },
            '¿Por dónde?': () => { be.setPose('ground'); },
            'Ven pa acá': () => { fase = 2; g.despawn('benitez'); const b = va(g, 'benitez', P(17.75, 20.0, 215), { ya: true }); plano(g, V(18.72, 1.52, 19.2), V(17.2, 1.42, 19.66), { fov: 46, move: [-0.02, 0, 0], luz: g.actor('pipota') }); void b; },
            'Primer misterio': () => { const b = g.actor('benitez'); b.stop(); b.teleport(P(17.6, 19.85, 180), PI); b.faceTo = PI; b.setPose('kneel'); const p = g.actor('pipota'); p.faceTo = 1.4; p.pide = 1; plano(g, V(18.75, 1.3, 21.35), V(17.35, 0.98, 19.6), { fov: 40, move: [-0.02, 0, -0.01], luz: p }); },
            'Espe. Ahora. La escalera': () => plano(g, V(22.35, 1.42, 24.72), V(23.72, 1.12, 24.62), { fov: 44, move: [0.02, 0, 0], luz: g.actor('madeja') }),
          });
          fase = 2; libre(g); espe(g, P(22.95, 24.6, 0));
        });
        madeja(g, P(22.95, 25.5)); reza(g); va(g, 'cortadillo', P(15.2, 30.4, 90), { ya: true }); const co = g.actor('cortadillo'); co.walkTo(P(20.7, 28.9, 180, UP), { speed: 3.4, near: 0.5, wait: false });
        g.objective('Por los tejados', 'arribaM'); await g.reach('escaleraM', { r: 0.8, marker: false }); await g.reach(V(20.7, UP + 0.9, 28.9), { r: 1.8 });      // higher than it is: whoever walks under the gallery has not got there
      } },

    { id: 'tejados', at: P(17.0, 29.0, -90, UP + 0.2),
      setup(g) {
        const h = H(g); libre(g); dentro(g); casa(g, 'libro', ['cortadillo', 'monipodio']); va(g, 'monipodio', P(18.4, 28.7, 180)); va(g, 'ortiz', P(22.9, 26.9, -120)); reza(g); madeja(g, P(19.6, 29.0, -90, UP)); va(g, 'cortadillo', P(15.8, 29.0, -90, UP), { ya: g.resuming });
        const top = g.eng.phys.raycast(V(-3.6, 16, 31), V(-3.6, 0, 31), { staticOnly: true }), y = top ? top.point.y : 7.4; h.farolero = V(-3.1, y + 1.75, 31.2); if (h.farolActor) g.despawn('azotea'); h.farolActor = g.spawn('azotea', 'familiar', V(-3.6, y, 31), { seed: 7, name: 'Familiar', fixed: true, pose: null }); h.farolActor.faceTo = PI / 2; h.farolActor.yaw = PI / 2;
        g.enemy('familiar', 'familiar', P(0.4, 20.5, 0), { name: 'Familiar', seed: 5, route: [P(0.4, 20.5), P(0.2, 41)], sight: 11, wait: 2.6 }); g.enemy('familiar2', 'familiar', P(0.2, 40, 180), { seed: 9, name: 'Familiar', route: [P(0.0, 44), P(0.6, 27)], sight: 11, wait: 3 });
      },
      async run(g) {
        const h = H(g), pl = g.player, co = g.actor('cortadillo'), S = linterna(g); g.music('sigilo'); let canta = false, delante = true;
        const guia = async L => { for (const p of L) { if (!delante) return; await co.walkTo(p, { speed: 3.6, near: 0.5 }); await g.until(() => g.actor('cortadillo') !== co || flat(pl.pos, co.pos) < 5.2, { timeout: 1e9, label: 'guide' }); } };
        guia([P(12.0, 28.6, -90, AZ), P(9.0, 28.7, 0, AZ), P(8.5, 32.95, 0, AZ + 1), P(9.4, 37.2, 0, AZ), P(12.9, 38.9, 90, AZ), P(13.6, 46.4, 0), P(9.7, 45.1, -120)]).catch(() => {});
        // the third ridge tile sings
        const T = h.tejas[4]; tick(g, 'tile', () => { if (h.haz !== S || !S.on) return true; const on = T && hypot(pl.pos.x - T.position.x, pl.pos.z - 33) < 0.5 && pl.pos.y > AZ + 0.4 && pl.grounded; if (on && !canta) { canta = true; T.rotation.z = 0.22; T.position.y -= 0.03; g.sfx('loseta_cae', T.position); g.sfx('steel', T.position, { vol: 0.35 }); if (!g.bot) { S.foco = T.position.clone(); S.busca = 3; } g.noise(V(0.6, 0, 33), 14); } else if (!on && canta && hypot(pl.pos.x - T.position.x, pl.pos.z - 33) > 1.4) { canta = false; T.rotation.z = 0; T.position.y += 0.03; } });
        g.objective('Por los tejados', 'tejado1'); await g.wait(0.4); aside(g, 'tejados'); await g.reach('tejado1', { r: 1.7 }); g.objective('Por los tejados', 'tejado2'); g.wait(2).then(() => aside(g, 'tejados')).catch(() => {}); await g.reach('tejado2', { r: 1.7 }); g.objective('Por los tejados', 'tejado3'); aside(g, 'tejados'); await g.reach('tejado3', { r: 1.6 });
        g.objective('Baja al pozo', 'pozo'); await g.reach('bajadaP', { r: 1.8, marker: false }); S.on = false; g.eng.game.tension = 0; await g.use('pozo', { at: V(WX + 0.7, 0.9, WZ - 0.3), label: 'Bajar', r: 2.0, from: 'pozo' });
        g.calm(); g.safe(true); try { delante = false; await g.cine(async () => { pon(g, 'cortadillo', P(WX + 1.5, WZ + 0.75, -110)); espe(g, P(WX + 1.65, WZ - 0.55, -75)); quieta(g, P(WX + 2.4, WZ - 0.1, -90)); await tell(g, 'pozo', {}); plano(g, V(WX - 1.4, 2.7, WZ + 1.7), V(WX + 0.1, 0.1, WZ), { fov: 46, move: [0.05, -0.12, -0.05] }); g.loop('drips', true, V(WX, DEEP + 1, WZ)); await g.wait(1.3); await g.fadeOut(0.9); }); } finally { g.safe(!!g.bot); }
      } },

    { id: 'cabildo', at: 'fondo',
      setup(g) { const h = H(g); libre(g); h.haz = null; h.ronda.on = false; g.despawn('familiar', 'familiar2', 'azotea', 'ortiz', 'benitez', 'cervantes', 'tagarete'); cabildo(g); quieta(g, CH(0.75, -2.75, -8)); if (g.resuming) espe(g, CH(-0.05, -2.45, 0)); },
      async run(g) {
        const pl = g.player, h = H(g), Y = DEEP; g.music('hilo'); let S = null; const ma = g.actor('maniferro');
        await g.cine(async () => {
          espe(g, CH(-0.05, -2.45, 0)); quieta(g, CH(0.75, -2.75, -8)); g.shot('camCabildo', 'cantaro', { fov: 54, move: [-0.02, -0.03, 0.05] }); await g.fadeIn(1.1); g.world.it('puesto');
          await tell(g, 'votar', {
            'Se miran los unos': () => { let i = 0; for (const a of g.actors.list) if (/^pobre|^nino|^remedios|^seno/.test(a.id)) { const k = i++; a.look = V(WX + (k % 2 ? 3 : -3), Y + 1.2, WZ + (k % 3 - 1) * 2.4); } plano(g, V(WX - 0.7, Y + 1.7, WZ - 1.6), V(WX + 1.2, Y + 1.05, WZ + 3.4), { fov: 56, move: [0.1, 0, 0] }); },
            'Van pasando de uno en uno': () => { S = votan(g); plano(g, V(WX - 1.15, Y + 1.42, WZ - 0.75), V(WX + 0.12, Y + 0.96, WZ - 0.12), { fov: 48, move: [0.02, -0.01, 0] }); },
            'Maniferro mira pal suelo': () => { const c = candado(0), en = V(); g.world.root.add(c); let was = 0; const t0 = g.time; manos(ma, R => { mano(R, 'L', [0.06, 1.05, 0.34], [0.8, -0.7, -0.2], 0.5); mano(R, 'R', [-0.07, 1.04, 0.34], [-0.8, -0.7, -0.2], 0.3); R.getObjectByName('Bip01_L_Hand').getWorldPosition(en); c.position.copy(en).add(V(-0.04, 0.03, 0.03)); c.rotation.set(1.0, ma.yaw, 0); const f = Math.floor((g.time - t0) / 0.9) % 2; c.k = clamp(c.k + (f ? 1 : -1) * 0.06 || 0); c.abre(c.k); if (f !== was) { was = f; g.sfx(f ? 'lock_open' : 'lock_shut', c.position, { vol: 0.6 }); } }); c.k = 0; ma.look = V(ma.pos.x, Y + 0.3, ma.pos.z + 0.8); const s = ma.vis; plano(g, V(s.x - 1.25, Y + 1.5, s.z + 0.95), V(s.x, Y + 1.32, s.z), { fov: 36, move: [0.01, 0, 0], luz: ma }); },
          });
          await g.wait(0.6); void S; void h;
        });
        for (const a of S?.cola ?? []) manos(a, null); madeja(g, CH(0.95, -2.95, 180)); g.objective('Vuelve arriba', 'salida'); await g.reach('salida', { r: 1.5 }); await g.fadeOut(0.9);      // a moment to walk among them: the tile of the Tagarete is down here
      } },

    { id: 'postigo_m', at: P(13.4, 19.75, 90),
      setup(g) {
        const h = H(g); libre(g); for (const a of [...g.actors.list]) if (/^(pobre|vota|nino$|remedios$|seno$|tieso$)/.test(a.id)) g.despawn(a.id); dentro(g); h.ronda.on = true; g.loop('drips', true, V(18.5, 0.2, 24.3)); const j = !g.resuming, ya = { ya: true };
        for (const [id, p] of [['tagarete', P(12.9, 24.8, 60)], ['chiquiznaque', P(16.3, 28.85, 180)], ['maniferro', P(18.2, 28.9, 180)], ['rinconete', P(22.9, 21.2, 160)], ['cortadillo', P(24.0, 20.7, 190)], ['monipodio', P(22.95, 20.35, 150)]]) va(g, id, p, ya); g.actor('monipodio').fregona.modo = null; g.actor('monipodio').fregona.friega = true; cervantes(g); reza(g); va(g, 'ortiz', P(23.1, 26.8, -120), ya); manos(g.actor('maniferro'), null); void j; madeja(g, P(12.95, 20.6, 90)); if (!g.resuming) espe(g, P(13.4, 19.75, 90)); g.door('postigo').close(true);
      },
      async run(g) {
        const pl = g.player, h = H(g); g.music('monipodio'); await g.fadeIn(1); g.objective('Al postigo, por la orilla', 'postigo_m'); await g.reach('postigo_m', { r: 1.5 }); h.ronda.on = false;
        await g.cine(async () => {
          espe(g, P(23.5, 19.55, 190)); quieta(g, P(24.0, 19.5, 200)); pon(g, 'monipodio', P(22.95, 20.45, 150)); pon(g, 'cortadillo', P(23.95, 20.75, 190)); pon(g, 'rinconete', P(22.9, 21.7, 160)); g.actor('monipodio').fregona.modo = 'planta'; let sale = null;
          await tell(g, 'postigo_m', {
            'Monipodio las acompaña': () => { g.door('postigo').open(); plano(g, V(23.05, 1.62, 22.9), V(23.7, 1.15, 18.4), { fov: 48, move: [0.02, 0, -0.06] }); },
            'Madeja se pone como la grana': () => { const m = g.actor('madeja'); plano(g, V(23.5, 1.52, 18.45), () => V(m.vis.x, m.head.y - 0.16, m.vis.z), { fov: 46, move: [0.01, 0, 0.02], luz: m }); m.char.act?.('bow'); },
            'Y antes de que se cierre': () => { espe(g, P(23.5, 15.6, 180)); quieta(g, P(23.9, 16.2, 185)); pl.faceTo = PI; sale = g.walk(P(23.55, 12.4), { r: 0.4 }).catch(() => {}); g.actor('madeja').walkTo(P(23.9, 13.2, 180), { speed: 1.5, wait: false }); pon(g, 'monipodio', P(23.45, 20.3, 180)); pon(g, 'rinconete', P(23.0, 20.9, 60)); plano(g, V(23.5, 1.5, 9.6), V(23.55, 1.2, 18.6), { fov: 34, move: [0, 0, -0.05] }); g.wait(2.6).then(() => g.door('postigo').close()).catch(() => {}); },
          });
          await sale; await g.wait(0.6);
        });
        madeja(g, P(23.9, 13.2)); g.loop('drips', false); g.loop('river', true, V(23.6, -1, -11)); g.objective('A la barca', 'barca'); await g.reach('barca', { r: 1.6 });
      } },

    { id: 'barca', at: 'barca',
      setup(g) { libre(g); madeja(g, P(24.2, -7.2, 180)); dentro(g); g.door('postigo').close(true); },
      async run(g) {
        const h = H(g), b = h.barca, pl = g.player; await g.fadeOut(0.6); g.loop('river', true, V(18, -1, -20));
        await g.cine(async () => {
          const at = V(23.6, 0, -13), dir = V(-0.62, 0, -0.78).normalize(), yaw = atan2(dir.x, dir.z), Q0 = new THREE.Quaternion(), suelo = g.eng.phys.addKinematic([1.2, 0.2, 1.2], V(0, -60, 0), Q0); let s = 0;      // she sits on a floor that only the boat moves
          const primo = g.spawn('primo', 'mendigo', P(at.x, at.z, null, -1), { seed: 2, name: 'Un primo', fixed: true, pose: null }), m = quieta(g, P(23.6, -7.2)); carril(g, m); g.player.frozen = true; pl.setPose('sit'); m.setPose('sit'); const rel = (f, l, y) => V(b.position.x + dir.x * f - dir.z * l, b.position.y + y, b.position.z + dir.z * f + dir.x * l);
          for (const x of [0.05, -0.95]) { const t = mesh(new THREE.BoxGeometry(0.27, 0.045, 1.16), g.eng.M.maderaClara ?? g.eng.M.madera); t.position.set(x, 0.545, 0); b.add(t); }
          const vara = g.world.P.pertiga?.({ L: 3.6, seed: 3 }) ?? mesh(new THREE.CylinderGeometry(0.02, 0.024, 3.6, 8), mats().suela); primo.char.root.add(vara); manos(primo, R => { const k = 0.5 + 0.5 * sin(g.time * 1.1), z = 0.26 + 0.1 * k, y = 0.9 - 0.12 * k; vara.position.set(-0.2, y, z); vara.rotation.set(-0.16 - 0.14 * k, 0, 0.05); mano(R, 'R', [-0.2, 1.32 - 0.08 * k, z + 0.0], [-0.9, -0.6, -0.3], 0.8); mano(R, 'L', [-0.12, 1.02 - 0.08 * k, z + 0.06], [0.9, -0.6, -0.2], 0.8); });
          tick(g, 'boat', dt => { if (h.fin) { g.eng.phys.removeKinematic(suelo); return true; } s += dt * 0.95; b.position.x = at.x + dir.x * s; b.position.z = at.z + dir.z * s; b.rotation.y = yaw + PI / 2; const e = rel(-0.05, 0.02, 0.12), q = rel(0.95, 0, 0.12), p = rel(-1.55, 0, 0.16); g.eng.phys.setKinematic(suelo, V(e.x, e.y - 0.1, e.z), Q0); pl.teleport(e, yaw); if (pl.pose !== 'sit') pl.setPose('sit'); m.riel.teleport(q); m.teleport(q, yaw + PI); m.faceTo = yaw + PI; primo.teleport(p, yaw); });
          plano(g, () => rel(1.2 - 0.05 * s, 3.4, 1.1), () => rel(-0.1, 0, 0.85), { fov: 40 }); await g.fadeIn(1.1); await g.wait(1.6);
          await tell(g, 'via', { 'Es que acabo': () => plano(g, () => rel(-0.95, 0.62, 1.42), () => rel(1.0, -0.05, 1.12), { fov: 40, luz: m }), 'Con lo que saqu': () => plano(g, () => rel(2.1, 0.66, 1.3), () => rel(-0.1, 0, 1.08), { fov: 38, luz: pl }) }, { cam: 'keep' });
          plano(g, () => rel(-6 - 0.2 * s, 1.2, 1.7), () => rel(1.5, 0, 0.8), { fov: 40 }); await g.wait(1.8); await g.fadeOut(1.4); h.fin = true;
        });
        pl.frozen = false; pl.setPose(null);
      } },
  ],
};

/** The door open, the house awake: what every beat inside it needs. */
function dentro(g) { const h = H(g); h.casaAbierta = true; g.door('monipodio').open(true); h.ronda.on = true; g.world.it('puesto'); }
/** Turned to where the scene wants them, whoever they were listening to. */
function de(a, p) { a.stop(); a.look = null; a.teleport(p, p.yaw); a.faceTo = p.yaw; }
/** Everybody at once where a scene wants them. */
function escena(g, plan) { for (const id in SITIOS[plan]) pon(g, id, SITIOS[plan][id]); }
/** Benítez on his knees before the print, and Pipota over him with the beads. He is still at it when they come back from the vote. */
function reza(g) { const b = va(g, 'benitez', P(17.6, 19.85, 180), { ya: true }); b.setPose('kneel'); const p = va(g, 'pipota', P(16.95, 19.5, 80), { ya: true }); p.pide = 0; }
/** Off the bench and out of the blankets. */
function libre(g) { const h = H(g), m = g.actor('madeja'); h.pide?.fuera(); h.mantaM?.o.removeFromParent(); h.mantaM = null; if (m) manos(m, null); }
/** The bench as it is when the constable comes in: three who beg, two of them under a blanket. */
function banco(g) { const h = H(g), B = pide(g); sienta(g, 'pipota', P(23.72, 23.66, -90)); g.actor('pipota').pide = 1; const m = quieta(g, P(23.1, 25.6, -90)); void m; sienta(g, 'madeja', P(23.72, 24.92, -90)); h.mantaM = manta(g, g.actor('madeja'), 0x4f5a5c); manos(g.actor('madeja'), R => mano(R, 'R', [-0.12, 0.86, 0.48], [-0.8, -0.8, -0.1], 0.08)); B.m.pon(1); h.mantaM.pon(1); }
/** The page itself, on the open book. */
let HOJA = null; function paginas(g, L) {
  if (L.hoja) return; const G = new THREE.PlaneGeometry(0.43, 0.306, 24, 1).rotateX(-PI / 2), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = min(1, abs(p.getX(i)) / 0.215); p.setY(i, 0.0132 + 0.026 * sin(clamp(u * 3.2) * PI / 2) * (1 - 0.55 * u * u)); } G.computeVertexNormals();
  if (!HOJA) { const t = new THREE.TextureLoader().load(new URL('../../assets/monipodio/libro.webp', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; HOJA = new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); HOJA.userData.own = true; } L.hoja = new THREE.Mesh(G, HOJA); L.hoja.receiveShadow = true; L.add(L.hoja);
}
/** The man in the corner may be spoken to before or after the book. */
function rincon(g) { if (g.flag('m_rincon')) return; const it = g.thing('rincon', V(23.4, 0.9, 28.7), 'Hablar', () => escenaRincon(g), { r: 2.0, visit: 4, icon: 'talk' }); it.stand = P(22.75, 28.0); }
function escenaRincon(g) {
  return g.cine(async () => {
    const mo = pon(g, 'monipodio', P(21.75, 28.75, 90)), ri = pon(g, 'rinconete', P(20.3, 28.95, 60)), co = pon(g, 'cortadillo', P(19.6, 28.9, 60)), pi = pon(g, 'pipota', P(17.45, 19.55, 180)), ce = g.actor('cervantes'), alb = g.flag('albaran'); espe(g, P(22.72, 28.0, 42)); quieta(g, P(22.95, 27.15, 25)); mo.fregona.modo = 'planta'; ce.escribe = false; void alb;
    await tell(g, 'cervantes', {
      'En el rincón hay un señor': () => { ce.escribe = true; plano(g, V(22.2, 1.22, 29.42), V(23.45, 1.0, 28.86), { fov: 50, move: [0.05, -0.01, -0.02], luz: ce }); },
      'Monipodio se queda con la fregona en alto': () => { mo.fregona.modo = 'alto'; plano(g, V(23.35, 0.95, 29.5), V(21.75, 1.62, 28.75), { fov: 52, move: [-0.01, 0.02, 0], luz: mo }); },
      '¿Eso pone?': () => { mo.fregona.modo = 'planta'; },
      'Rinconete mira pal techo': () => { ri.look = V(ri.pos.x + 0.4, 6, ri.pos.z - 0.3); co.look = V(co.pos.x + 0.3, 6, co.pos.z - 0.5); pi.char.act?.('bow'); plano(g, V(21.9, 1.35, 27.6), V(20.0, 1.5, 28.9), { fov: 44, move: [-0.02, 0.01, 0] }); },
      'Escribir. Es lo que hace': () => { ce.escribe = true; },
    });
    g.flag('m_rincon', true); mo.fregona.modo = null; const it = g.world.it('rincon'); if (it) it.enabled = false; madeja(g, P(22.95, 27.15));
  });
}
