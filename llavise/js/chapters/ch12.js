// Chapter 12 — Dios abrirá. The thirteenth gate, the Mass nobody finished, and a locksmith who has to choose.
//   Test helpers (only with ?bot): &end=open|shut picks the ending; &flags=wish:home,registro:written sets what earlier chapters leave.
import * as THREE from 'three';
import { params } from '../core.js';
import { lienzo, letrerillo } from '../rotulo.js';
import { pegatina } from '../pegatinas.js';
import { encuentro, onBody, frente, gafas, inHand } from './encuentro.js';

const { PI, sin, cos, min, max } = Math, UP = 1.2, TERR = 2.4;
const WARM = 0xffb45e, H = g => g.world.handles, far = (g, x, z, y = UP) => H(g).far(x, z, y), TH = 12.6 * PI / 180,   // far: a spot beyond the gate, in the street turned to Calle San Laureano's line; TH: that turn
  ease = t => t * t * (3 - 2 * t);

// ---------- what earlier chapters left, read once and made plain (any of it may be missing) ----------
export function testFlags(g) { if (!g.bot) return; for (const p of (params.get('flags') ?? '').split(',')) { const [k, v] = p.split(':'); if (k) g.flag(k, v === undefined || v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v); } }
export const testEnd = () => params.get('end') === 'shut' ? 'shut' : 'open';
export function inherit(g) {
  const f = n => g.flag(n), yes = v => v !== undefined && v !== false && v !== '' && v !== 'none' && v !== 0, wish = f('wish'), reg = f('registro');
  const o = { wish: ['home', 'madeja', 'truth'].includes(wish) ? wish : 'none', reg: ['struck', 'written'].includes(reg) ? reg : '', offer: yes(f('lucero_offer')), mercy: f('mercy_ortiz') === true, debt: yes(f('giganta_debt')), forgiven: f('giganta_forgiven') === true, mateo: f('freed_mateo') === true,
    tieso: yes(f('tieso_toll')), nino: yes(f('nino_toll')), rage: f('madeja_rage') === 'shared' || f('madeja_rage') === true, trust: +f('trust_lucero') || 0, named: f('named_lucero') === true, ear: f('by_ear') === true, encarna: f('helped_encarna') !== false };
  for (const k in o) g.flag('fin_' + k, o[k]); return o;
}

// ---------- light that changes while we watch ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
/** The renderer lays lamps out once: after changing one, tell it. */
function lamp(g, l, k, color = null) {
  const gfx = g.eng.gfx, i = g.world.lamps.indexOf(l), at = gfx.glow?.geometry.attributes; l.intensity = k; if (color != null) l.color = color; if (i < 0 || !at || i >= at.position.count) return;
  at.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); at.size.setX(i, k); _c.set(l.color ?? WARM); at.color.setXYZ(i, _c.r, _c.g, _c.b); at.position.needsUpdate = at.size.needsUpdate = at.color.needsUpdate = true;
  const gy = l.ground ?? 0, h = max(0.5, l.pos.y - gy), r = min(11, max(2.5, h * 2.6)) * (0.8 + 0.4 * k), P = gfx.pools;
  P.setMatrixAt(i, _m.compose(_p.set(l.pos.x, gy + 0.03, l.pos.z), _q, _s.set(r, 1, r))); P.setColorAt(i, _c.multiplyScalar(0.55 * min(1.2, max(0.25, 3.5 / h)) * k)); P.instanceMatrix.needsUpdate = true; if (P.instanceColor) P.instanceColor.needsUpdate = true;
  for (const p of gfx.pool) if (p.userData.lamp === i) { p.position.copy(l.pos); p.color.set(l.color ?? WARM); p.userData.base = k * 16; }
}
/** fn(k) with k from 0 to 1 over sec seconds. */
function tween(g, sec, fn) { const t0 = g.time; return g.until(() => { const k = min(1, (g.time - t0) / sec); fn(ease(k)); return k >= 1; }, { label: 'tween', timeout: 1e9 }); }
const bg = p => { p?.catch?.(() => {}); };

function brasa(g, i, on) { const b = H(g).braseros[i]; if (b.f) b.f.visible = on; lamp(g, b.l, on ? b.k : 0); b.on = on; }
/** The city's own lamps come up, the clock moves, and the Office's cold lanterns turn yellow one after another. */
function city(g, k) { const h = H(g); for (const l of h.city) lamp(g, l, (l.k ?? 0.9) * k); h.calido.emissiveIntensity = 0.06 + 3.2 * k; for (const l of h.organLamps) lamp(g, l, 0.8 * k); }
function cold(g, k) { const h = H(g); h.ranks.forEach((l, i) => { l.k0 ??= l.intensity; const q = min(1, max(0, k * h.ranks.length - i * 0.9)); lamp(g, l, l.k0 * (1 - 0.35 * sin(q * PI)), _c.set(0xeaf0ff).lerp(new THREE.Color(WARM), q).getHex()); }); h.frio.emissive.set(0xe6eeff).lerp(new THREE.Color(0xffa64a), k); h.frio.emissiveIntensity = 5 - 2.4 * k; }
function clock(g, min_) { const m = H(g).reloj?.dyn('minutera'); if (m) m.rotation.z = -min_ * PI / 30; }
/** A cloth over one of the three lamps that hold Maese Pérez. */
function cover(g, i) {
  const f = H(g).focos[i]; if (f.off) return; f.off = true; lamp(g, f.l, 0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.62, 1.5, 11, 1, true), g.world.M.tela); const p = c.geometry.attributes.position; for (let n = 0; n < p.count; n++) { const a = n * 1.7; p.setX(n, p.getX(n) * (1 + 0.12 * sin(a))); p.setY(n, p.getY(n) + (p.getY(n) < 0 ? 0.14 * cos(a * 1.3) : 0)); } c.geometry.computeVertexNormals();
  c.material = c.material.clone(); c.material.side = THREE.DoubleSide; c.position.set(f.l.pos.x, f.l.pos.y + 0.18, f.l.pos.z); g.world.root.add(c);
}
/** Fray Lucero's fifteen candles: put out all but `left`. They are vertices of his own mesh, so work on a copy. */
function candles(g, left) {
  const a = g.actor('lucero'); if (!a) return; a.char.root.traverse(o => {
    const src = o.isMesh && o.geometry.attributes.pbr; if (!src) return; if (!o.userData.velas) { const p = o.geometry.attributes.position, hot = []; for (let i = 0; i < p.count; i++) if (max(src.getX(i), src.getY(i), src.getZ(i)) >= 4 && p.getY(i) > 1.6 && Math.abs(p.getZ(i) + 0.235) < 0.05) hot.push([i, Math.round(p.getX(i) / 0.45 * 7), p.getX(i), p.getY(i)]); if (!hot.length) return; o.geometry = o.geometry.clone(); o.userData.velas = hot; }
    const P = o.geometry.attributes.position, order = [7, -7, 6, -6, 5, -5, 4, -4, 3, -3, 2, -2, 1, -1, 0], out = new Set(order.slice(0, 15 - left)); for (const [i, n] of o.userData.velas) if (out.has(n)) P.setXYZ(i, n / 7 * 0.45, 1.7, -0.235); P.needsUpdate = true;
  });
  if (H(g).halo) H(g).haloK = left / 15;
}

// ---------- places for the camera: in front of whoever they are named after, wherever that person now is ----------
function cams(g) {
  const w = g.world, pts = w.points, at = (n, x, y, z) => { pts[n] = new THREE.Vector3(x, y, z); }, see = (n, id, d = 2.1, side = 0.55, up = 0.05) => { delete pts[n]; Object.defineProperty(pts, n, { configurable: true, enumerable: true, get() { const a = id === 'espe' ? g.player : g.actor(id); if (!a) return new THREE.Vector3(0, UP + 1.7, -34); const h = a.head, y = a.yaw; return new THREE.Vector3(h.x + sin(y) * d + cos(y) * side, h.y + up, h.z + cos(y) * d - sin(y) * side); } }); };
  at('camRaja', 1.5, 2, 26); at('rajaL', 1, 25, -2); at('camMisa', -23.4, 5.2, -21.4); at('camMisaL', -33, 7.5, -29); at('camReloj', 1.6, 7.5, -36); pts.relojL = H(g).relojAt.clone(); at('camFila', 1.6, 2.7, 4); at('camFilaL', -3.4, 1.4, -14);
  at('camOrgano', -27.2, TERR + 2, -22.6); at('camOrgano2', -29.6, TERR + 1.75, -23.8); at('camTubos', -24.6, TERR + 1.7, -23); at('camTubosL', -34, TERR + 7, -28.5); at('camCae', -23.4, TERR + 1.9, -26.4);
  at('camAbre', 1.2, UP + 1.7, -33.5); at('camAbreL', 0, UP + 4.4, -48); at('camMarcha', 3.6, UP + 1.7, -45.5); pts.calleCam = far(g, -2.2, -73.4, UP + 1.75); pts.calleCam2 = far(g, 4.4, -72, UP + 1.6); pts.calleL = far(g, -3.4, -64, UP + 1); pts.cintaCam = far(g, 0.8, -80.5, UP + 1.6); pts.cintaL = far(g, 0, -75.4, UP + 0.9); at('camEscalon', 0.5, UP + 0.95, -20.6); at('escalonL', -0.95, UP + 0.45, -24.8);
  see('camRey', 'cabeza', 2, 0.35, -0.42); see('camRey2', 'cabeza', 3.6, 2.4, 0.5); Object.defineProperty(pts, 'reyL', { configurable: true, enumerable: true, get() { const a = g.actor('cabeza'); return a ? a.head.setY(a.vis.y + a.height * 0.45) : g.pt('rey'); } }); see('camTres', 'madeja'); see('camLucero', 'lucero', 2.3, 0.6, -0.1); see('camLucero2', 'lucero', 2.3, -0.6, -0.1);
  for (const [n, id] of [['camPaqui', 'paqui'], ['camPaqui2', 'paqui'], ['camOrtiz', 'ortiz'], ['camOrtiz2', 'ortiz'], ['camGente', 'rocio'], ['camGente2', 'blanca'], ['camGente3', 'gines'], ['camMateo', 'mateo'], ['camMateo2', 'mateo'], ['camTieso', 'tieso'], ['camTieso2', 'tieso'], ['camSeno', 'seno'], ['camNino', 'nino'], ['camSop', 'rocio'], ['camSop2', 'custodio'], ['camSop3', 'benitez']]) see(n, id, id === 'mateo' ? 2.8 : 2.1);
  see('camEspe', 'espe', 2.1, 0.7, 0); see('camEspe2', 'espe', 2.3, -0.9, 0); at('camOido', -2.1, UP + 1.6, -44.7);
}

// ---------- people ----------
const FOLK = [['rocio', 'f', 12, 'Rocío'], ['custodio', 'm', 44, 'Custodio'], ['blanca', 'f', 78, 'Blanca'], ['gines', 'm', 1140, 'Ginés']];
const CROWD = [[-3.6, 11.6], [-3.3, 15.4], [3.9, 13.8], [3.4, 6.4], [-8.9, 2.6], [2.6, 0.2]];
const PUT = { tieso: ['tieso'], remedios: ['mendigo'], nino: ['mendigo'], seno: ['mendigo'], paqui: ['folk', { seed: 7, name: 'Paqui' }], lagarto: ['lagarto'], giganta: ['giganta'], mateo: ['mateo'] };
const up1 = s => 'g' + s[0].toUpperCase() + s.slice(1);
function people(g, high = false, move = false) {
  const o = { move, fixed: true }, w = g.world, P = w.points; P.blanca ??= Object.assign(g.pt([-2.4, 0, 22.4]).clone(), { yaw: PI / 2 }); P.gines ??= Object.assign(g.pt([4.3, 0, 26]).clone(), { yaw: -PI / 2 }); P.gBlanca ??= Object.assign(g.pt([10.4, UP, -30.4]).clone(), { yaw: -PI / 3 }); P.gGines ??= Object.assign(g.pt([13, UP, -38.6]).clone(), { yaw: -PI / 2.4 });
  for (const id in PUT) { if (id === 'mateo' && !g.flag('fin_mateo')) continue; g.spawn(id, PUT[id][0], high ? up1(id) : id, { ...o, ...PUT[id][1] }); }
  for (const [id, sex, seed, name] of FOLK) g.spawn(id, 'folk', high ? up1(id) : id, { ...o, sex, seed, name });
  g.spawn('ortiz', 'familiar', high ? 'gOrtiz' : 'ortiz', { ...o, seed: 2 }); g.spawn('benitez', 'familiar', high ? 'gBenitez' : 'benitez', { ...o, seed: 3 });
  for (const id of ['lucero', 'ortiz', 'benitez', 'cabeza', 'maese', 'remedios', 'nino', 'seno', 'paqui', 'tieso']) { const a = g.actor(id); if (a) a.important = true; }
}
/** The parade: officers of the Office in two files, in their red, each beside a lantern. */
function ranks(g) { for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = 11.6 - (i >> 1) * 7.4; g.spawn('f' + (i + 1), 'familiar', Object.assign(new THREE.Vector3(s < 0 ? -2.8 : 2.4, 0, z), { yaw: -s * PI / 2 }), { fixed: true, seed: 20 + i, name: 'Familiar' }); } }
/** Someone extinguished: their colours stay, their head goes down. */
const dim = (g, id, on) => g.actor(id)?.setPose(on ? 'kneel' : null);

/** Several things to use in any order. list: { id, label?, fn } */
async function all(g, list, label) {
  const G = g.eng.game, left = new Set(list), hint = new Map(); let busy = false;
  for (const o of list) { const it = o.at ? g.world.interact(o.id, g.pt(o.at), { label: o.label, r: o.r ?? 2.2 }) : g.world.it(o.id); if (o.label) it.label = o.label; it.enabled = true; o.it = it; hint.set(o, { type: 'use', pos: it.pos, it });
    it.use = async () => { if (busy || !left.has(o)) return; busy = true; left.delete(o); it.enabled = false; G.hint = null; try { await o.fn(); } finally { busy = false; } }; }
  let shown = null; await g.until(() => { const o = [...left].sort((a, b) => a.it.pos.distanceToSquared(g.player.pos) - b.it.pos.distanceToSquared(g.player.pos))[0]; if (o !== shown && !busy) { shown = o; G.setGoal(o ? o.it.pos : null, o?.it.label ?? '', 'item'); } return !left.size && !busy; }, { label, timeout: g.bot ? 300 : 0, bot: () => { if (!busy) { const o = list.find(x => left.has(x)); if (o) G.hint = hint.get(o); } } });
  G.hint = null; G.setGoal(null); for (const o of list) o.it.enabled = false;
}
/** The last lock, one verse at a time, against the organ. */
async function verse(g, pins, title) {
  g.music('organo', { hold: true }); g.objective('Escucha el órgano y ponle los pasadores a la trece', 'candado'); await g.use('trece', { at: 'candadoU', label: 'Poner el oído', r: 2.2 }); g.player.setPose('kneel');
  while (!await g.lockpick({ pins, kind: 'abajo', title, notes: true, pause: false, seed: 1300 + pins, id: 'ch12/' + pins })) { g.player.setPose(null); await g.use('trece', { at: 'candadoU', label: 'Poner el oído otra vez', r: 2.2 }); g.player.setPose('kneel'); }
  g.player.setPose(null); g.sfx('organ_chord'); g.shake(0.15); g.objective(null);
}
const mass = g => { g.music('organo', { hold: true }); g.loop('organ_wind', true, 'teclas'); };
const together = g => { const m = g.actor('madeja'); if (m) { m.stop(); m.teleport(g.pt('frenteM')); m.face(g.pt('lucero')); } };

export default {
  title: 'Dios abrirá', sub: 'La Puerta Real · las doce menos uno', district: 'puertareal', music: 'final', start: 'start',
  caught: { familiar: 'Una mano enguantá en el hombro. «Señorita, el organista no se toca.»' },

  setup(g) {
    testFlags(g); inherit(g); const w = g.world, h = H(g); cams(g); w.points.candadoU = new THREE.Vector3(0, UP + 0.9, -46.5);
    g.spawn('madeja', 'madeja', 'madejaStart', { follow: true }); people(g); ranks(g); goles(g); duenas(g);
    g.spawn('lucero', 'inquisidor', 'lucero', { important: true, fixed: false }); g.spawn('cabeza', 'cabeza', 'rey', { solid: false }); g.spawn('maese', 'maese', 'maese', { pose: 'sit', fixed: true, name: 'Maese Pérez' });
    CROWD.forEach(([x, z], i) => { const a = g.spawn('c' + i, 'folk', Object.assign(new THREE.Vector3(x, 0, z), { yaw: x < 0 ? PI / 2 : -PI / 2 }), { fixed: true, seed: 60 + i * 5 }); a.isFolk = true; });
    // Lucero's own light goes where he goes
    h.haloK = 1; h.halo = w.lamps.find(l => l.halo) ?? null; if (h.halo) bg(g.until(() => { const a = g.actor('lucero'), l = h.halo; if (a && !a.hidden) { l.pos.set(a.vis.x - sin(a.yaw) * 0.2, a.vis.y + 2.1, a.vis.z - cos(a.yaw) * 0.2); l.ground = a.floor(l.pos.x, l.pos.z, a.vis.y - 0.3) ?? a.vis.y; lamp(g, l, 0.8 * h.haloK); } else if (l.intensity) lamp(g, l, 0); return false; }, { timeout: 1e9, label: 'halo' }));
  },

  beats: [
    { id: 'vispera', at: 'start',
      async run(g) {
        await g.cine(async () => { g.shot('camVia', [0, 9, -48], { fov: 52, move: [0, 0.12, -0.5] }); await g.wait(2.5); await g.say('vispera'); }); g.codex('puerta_real');
        const talk = [['tieso', 'Hablar con el Tieso'], ['remedios', 'Hablar con la Remedios'], ['nino', 'Hablar con el Niño'], ['seno', 'Que te tome la lección'], ['paqui', 'Hablar con Paqui'], ['lagarto', 'Hablar con el Lagarto'], ['giganta', 'Hablar con la Giganta'], ['mateo', 'Hablar con Mateo']].filter(t => g.actor(t[0]));
        const its = talk.map(([id, label]) => g.thing('t_' + id, '@' + id, label, () => g.say('v_' + id), { once: true, r: id === 'giganta' ? 3 : 2.1 }));
        await g.say('espera'); g.objective('Acércate a la puerta. La gente te está mirando', 'cabecera');
        if (g.bot) for (const [id] of talk) await g.say('v_' + id);
        await g.reach('cabecera', { r: 2.6 }); for (const it of [...its, g.world.it('goles'), g.world.it('duenas')]) if (it) it.enabled = false; g.objective(null);
      } },

    { id: 'filas', at: 'cabecera',
      setup(g) { for (const id of ['goles', 'duenas']) { const it = g.world.it(id); if (it) it.enabled = false; } },
      async run(g) {
        const o = g.actor('ortiz'), b = g.actor('benitez'); o.face(g.player.pos); b.face(g.player.pos);
        await g.say('cedula'); g.sfx('staff', 'ortiz'); o.face(-PI / 2); g.objective('Pasa entre las filas', 'gradas'); bg(g.say('filas', { free: true, cam: 'keep' }));
        const lines = [['f1', 'Haga usté el favor de pasar por en medio.'], ['c1', '¡Es la de la chaqueta amarilla! ¡La que abre!'], ['f4', 'La vista al frente, compañero.'], ['c2', '¡Quilla, no les abras!'], ['f5', '¿Esa es? Me la hacía más alta.'], ['c5', '¡O ábreles, que se vayan!'], ['f8', 'Bajo techo no se corre, señorita.']];
        bg((async () => { for (const [id, t] of lines) { await g.until(() => g.player.pos.z < -19 || g.player.pos.distanceTo(g.actor(id)?.pos ?? g.player.pos) < 6.5, { timeout: 1e9, label: 'fila' }); if (g.player.pos.z < -19) return; g.bark('@' + id, t, 3); await g.wait(1.4); } })());
        await g.reach('gradas', { r: 2.6 }); g.objective('Sube los escalones', 'alto'); await g.reach('alto', { r: 2.4 }); g.objective(null);
      } },

    { id: 'oferta', at: 'alto',
      async run(g) {
        const l = g.actor('lucero');
        await g.cine(async () => {
          g.player.setPose(null); await g.fadeOut(0.3); g.place('frente'); together(g); g.shot([3.4, UP + 1.6, -31.6], [0, UP + 2.4, -41], { fov: 48, move: [-0.12, 0, -0.15] }); await g.fadeIn(0.4); await g.wait(1.2);
          g.music('juicio'); await g.say('lucero'); g.release(); bg(g.until(() => { if (!g.flag('fin_snuff')) return false; brasa(g, 1, false); return true; }, { timeout: 1e9, label: 'snuff' })); await g.say('razones'); brasa(g, 1, false); g.codex('dios_abrira'); g.codex('abolicion');
        });
        bg(l.walkTo(g.pt('luceroB'))); g.objective('Mira la cerradura', 'candado'); g.actor('madeja')?.follow(g.player);
        await g.use('trece', { at: 'candadoU', label: 'Mirar la cerradura', r: 2.2 }); g.objective(null); g.player.setPose('kneel'); await g.wait(0.8); await g.say('primera'); g.player.setPose(null);
      } },

    { id: 'faroles', at: 'orgPie',
      setup(g) { if (g.resuming) brasa(g, 1, false); g.spawn('lucero', 'inquisidor', 'luceroB'); const m = g.spawn('madeja', 'madeja', 'candadoM'); m.stop(); m.face(g.actor('lucero').pos); for (let i = 0; i < 3; i++) g.world.it('foco' + i).enabled = false; },
      async run(g) {
        const o = { sight: 11, fov: 85, run: 4.9, wait: 2.8 }; for (const [i, k] of ['p1', 'p2', 'p3'].entries()) g.enemy('e' + i, 'familiar', k + 'a', { ...o, seed: 31 + i, route: [k + 'b', k + 'a'] });
        g.objective('Tapa los tres faroles que alumbran al organista. Que no te vean'); let n = 0; const knots = ['oscuro1'];
        await all(g, [0, 1, 2].map(i => ({ id: 'foco' + i, label: 'Tapar el farol', fn: async () => { g.player.setPose('throw'); g.sfx('throw'); await g.wait(0.45); cover(g, i); g.sfx('hiss', 'foco' + i); g.player.setPose(null); const k = knots[n++]; if (k) bg(g.say(k, { free: true, cam: 'keep' })); } })), 'faroles');
        for (let i = 0; i < 3; i++) g.actor('e' + i)?.setPassive(true); g.calm(); g.objective('Sube donde el órgano', 'teclado'); await g.reach('teclado', { r: 2.6 }); g.despawn('e0', 'e1', 'e2'); g.objective(null);
      } },

    { id: 'misa', at: 'teclado',
      setup(g) { if (g.resuming) for (let i = 0; i < 3; i++) cover(g, i); g.despawn('e0', 'e1', 'e2', 'senor'); people(g, true, true); },
      async run(g) {
        await g.say('maese'); await g.cine(async () => {
          g.shot('camOrgano', 'teclas', { fov: 40 }); await g.wait(1.2); g.sfx('organ_note'); await g.wait(1.4); mass(g); g.sfx('organ_chord');
          bg(tween(g, 7, k => city(g, k)).then(() => { clock(g, 0); })); bg((async () => { await g.wait(9); clock(g, 0); await g.wait(8); clock(g, 1); })());
          g.flag('fin_temblor', false); bg((async () => { await g.until(() => g.flag('fin_temblor'), { timeout: 1e9, label: 'temblor' }); if (H(g).tibio) return; H(g).tibio = true; await tween(g, 5, k => cold(g, k)); })());
          g.actor('madeja')?.teleport(g.pt('orgLink')); const was = g.player.pos.clone(); g.place('gradas'); g.player.teleport(g.pt('frente'), 0); g.actor('madeja')?.teleport(g.pt('frenteM'), 0); await g.say('misa'); void was; });
        g.flag('fin_temblor', true); clock(g, 1); g.sfx('bell_toll'); g.codex('misa_gallo');
      } },

    { id: 'candado1', at: 'frente',
      setup(g) { g.actor('maese')?.setPose('play'); if (g.resuming) { mass(g); city(g, 1); cold(g, 1); clock(g, 1); } g.spawn('madeja', 'madeja', 'candadoM'); for (let i = 0; i < 4; i++) g.world.it('brasa' + i).enabled = false; },
      async run(g) {
        bg(g.say('bajando', { free: true, cam: 'keep' })); await verse(g, 3, 'La trece · primera estrofa');
        const l = g.actor('lucero'); await g.cine(async () => { bg((async () => { for (const i of [0, 2, 3]) { await g.wait(2.2); brasa(g, i, false); g.sfx('hiss', 'brasa' + i, { vol: 0.5 }); } })()); await g.say('uno_hecho'); }); for (let i = 0; i < 4; i++) brasa(g, i, false);
        bg(l.walkTo(g.pt([-3, UP, -37]))); g.objective('Enciende otra vez los cuatro braseros'); bg((async () => { await g.wait(1.5); await g.say('aliados1', { free: true, cam: 'keep' }); })()); bg((async () => { await g.wait(4); candles(g, 14); })());
        await all(g, [0, 1, 2, 3].map(i => ({ id: 'brasa' + i, fn: async () => { g.player.setPose('kneel'); g.sfx('spark', 'brasa' + i); await g.wait(0.9); brasa(g, i, true); g.burst([H(g).braseros[i].l.pos.x, UP + 1.3, H(g).braseros[i].l.pos.z], { n: 16, color: 0xff9a4a, speed: 1.6, life: 0.8, gravity: -1.4 }); g.player.setPose(null); } })), 'braseros');
        g.sfx('organ_chord'); g.objective(null);
      } },

    { id: 'candado2', at: 'frente',
      setup(g) { if (g.resuming) { for (let i = 0; i < 4; i++) brasa(g, i, true); clock(g, 5); } candles(g, 14); g.spawn('lucero', 'inquisidor', [-3, UP, -37]); },
      async run(g) {
        clock(g, 5); await verse(g, 4, 'La trece · segunda estrofa');
        await g.cine(async () => { const l = g.actor('lucero'); l.teleport(g.pt([-10.6, UP, -36.2])); l.face(g.pt('gRocio')); bg((async () => { for (const [i, id] of ['rocio', 'custodio', 'benitez'].entries()) { await g.wait(i ? 5 : 8); dim(g, id, true); } })()); await g.say('dos_hecho'); });
        for (const id of ['rocio', 'custodio', 'benitez']) dim(g, id, true); g.objective('Llámalos por su nombre'); let n = 0;
        await all(g, ['rocio', 'custodio', 'benitez'].map(id => ({ id: 'n_' + id, at: '@' + id, label: 'Decirle su nombre', r: 2.2, fn: async () => { await g.say('nombra_' + id); dim(g, id, false); g.burst(g.pt('@' + id, true), { n: 20, color: 0xffc46a, speed: 1.2, life: 1, gravity: -0.8 }); n++; } })), 'nombres'); g.objective(null);
      } },

    { id: 'candado3', at: 'frente',
      setup(g) { if (g.resuming) clock(g, 15); g.spawn('lucero', 'inquisidor', 'luceroB', { move: true }); },
      async run(g) {
        clock(g, 15); await g.cine(async () => { g.actor('lucero').face(g.pt('alto')); await g.say('edicto'); g.actor('ortiz')?.setPose(null); await g.say('flojea'); });
        await verse(g, 5, 'La trece · última estrofa'); await g.cine(async () => { g.player.setPose(null); g.player.teleport(g.pt('candado'), PI * 0.9); g.actor('madeja').teleport(g.pt('candadoM')); g.sfx('lock_open'); g.actor('lucero').face(g.player.pos); await g.wait(0.6); g.player.teleport(g.pt([0, UP, -44.6]), 0); g.actor('madeja').teleport(g.pt([1.5, UP, -44.4]), 0); g.music('silence', { sec: 0 }); await g.say('suelta'); });
      } },

    { id: 'eleccion', at: 'candado',
      async run(g) {
        g.objective('La puerta está quitá de llave. Tú dirás', 'candado'); await g.use('trece', { at: 'candadoU', label: 'Poner la mano en la puerta', r: 2.4 }); g.objective(null);
        const i = g.bot ? (testEnd() === 'shut' ? 1 : 0) : await g.choice(['Abrir', 'Echarle la llave']); const end = i ? 'shut' : 'open'; g.flag('ending', end); const mad = g.actor('madeja'), luc = g.actor('lucero');
        if (end === 'shut') { g.music('piedra'); await g.say('cerrar'); return; }
        await g.cine(async () => {
          g.music('inquisicion'); await g.say('abrir'); await g.fadeOut(0.3); g.place([-1.6, UP, -36.5], PI); mad.stop(); mad.teleport(g.pt([-3, UP, -36]), PI); luc.teleport(g.pt([1.6, UP, -41.5]), PI); g.shot('camAbre', 'camAbreL', { fov: 50 }); await g.fadeIn(0.3); g.door('real').open(false); g.shake(0.3); g.sfx('stone_move', 'real'); g.loop('cicadas', true, 'umbral'); await g.wait(3); await g.say('abre_ya');
          g.actor('giganta')?.teleport(g.pt([9.6, UP, -37.6]), -2.2); await g.say('nariz');
          // the march: the red files walk up into tonight
          const men = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].map((id, k) => { g.despawn(id); return g.spawn(id, 'familiar', Object.assign(new THREE.Vector3((k % 2 ? 1 : -1) * 1.2, UP, -43 + (k >> 1) * 1.9), { yaw: PI }), { seed: 20 + k, name: 'Familiar' }); });
          g.shot([4.6, UP + 1.5, -38], [0, UP + 1.6, -49], { fov: 50, move: [-0.2, 0.05, -0.2] }); g.sfx('staff'); bg(luc.walkTo(far(g, 0, -64), { speed: 1.5 })); men.forEach((m, k) => bg(m.walkTo(far(g, (k % 2 ? 1 : -1) * 1.2, -61 + (k >> 1) * 2), { speed: 1.4 }))); await g.wait(6);
          // the far side
          await g.fadeOut(0.5); luc.stop(); luc.teleport(far(g, 0.3, -69.5), PI + TH); men.forEach((m, k) => { m.stop(); m.teleport(far(g, (k % 2 ? 1 : -1) * (1.7 + (k % 3) * 0.4), -67.4 + (k >> 1) * 2.1), PI + TH); }); men[0].teleport(far(g, -3.2, -65.6), PI + TH); men[1].teleport(far(g, 3, -76.6), PI * 0.7 + TH);
          const co = g.eng.U2?.cordon?.({ len: 7.4 }); if (co) { const q = far(g, 0, -75.4); g.world.add(co, q.x, q.z, 12.6, UP); } const pair = [['chica', 'f', 21, -0.5], ['chico', 'm', 33, 0.6]].map(([id, sex, seed, x]) => { const a = g.spawn(id, 'folk', Object.assign(far(g, x, -79.5), { yaw: TH }), { above: true, sex, seed, solid: false, name: id === 'chica' ? 'Chica' : 'Chico' }); a.isFolk = true; return a; });
          for (const m of [...men, luc]) { m.solid = false; if (m.agent) { g.eng.nav.removeAgent(m.agent); m.agent = null; } }                                                    // nobody steps round them: they are walked through
          pair.forEach((a, k) => bg((async () => { await g.wait(3); await a.walkTo(far(g, k - 0.5, -56), { speed: 1.15 }); })())); const mo = scooter(g); if (mo) bg((async () => { await g.wait(13); g.sfx('rush', far(g, -3, -66)); await tween(g, 2.6, k => { mo.position.copy(far(g, -3.1, -90 + 38 * k)); }); mo.visible = false; })());
          g.shot('calleCam', '@lucero', { fov: 46 }); await g.fadeIn(0.5); bg((async () => { await g.wait(17); for (let k = 14; k >= 0; k--) { candles(g, k); await g.wait(k > 4 ? 0.9 : 1.6); } })()); g.music('silence', { sec: 0 }); await g.say('lejos'); candles(g, 0); g.sfx('hiss'); g.shot(far(g, -0.6, -74, UP + 2), far(g, 0.4, -60, UP + 1.6), { fov: 42 }); await g.wait(0.6);
          await g.fadeOut(1.2); g.despawn('lucero', 'chica', 'chico', ...men.map(m => m.id)); if (mo) mo.removeFromParent(); g.shot(far(g, -0.6, -74, UP + 2), far(g, 0.4, -60, UP + 1.6), { fov: 42 }); await g.fadeIn(0.8); await g.wait(2.2);
        });
      } },

    { id: 'cruce', at: 'frente',
      setup(g) {
        const e = g.flag('ending') ?? (g.bot ? testEnd() : 'open'); g.flag('ending', e); if (e === 'open') { g.door('real').open(true); g.despawn('lucero', 'chica', 'chico', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6'); } else if (g.resuming) g.spawn('lucero', 'inquisidor', 'luceroB'); g.spawn('madeja', 'madeja', 'frenteM');
      },
      async run(g) { if (g.flag('ending') === 'open') await openEnd(g); else await shutEnd(g); await finish(g); } },
  ],
};

/** A passing scooter for the far side of the gate, with somebody's legs on it. */
function scooter(g) { const m = g.eng.P.moto?.({}); if (!m) return null; m.position.copy(far(g, -3.1, -90)); m.rotation.y = TH; m.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.world.root.add(m); const a = g.spawn('motorista', 'folk', far(g, -3.1, -90), { above: true, seed: 47, pose: 'sit', solid: false, fixed: true }); a.isFolk = true; bg(g.until(() => { if (!m.parent) { g.despawn('motorista'); return true; } a.hide(!m.visible); a.pos.set(m.position.x, UP + 0.32, m.position.z - 0.1); a.vis.copy(a.pos); return false; }, { timeout: 1e9, label: 'moto' })); return m; }

async function maeseFalls(g) {
  await g.cine(async () => { g.shot('camOrgano2', '@maese', { fov: 34 }); await g.wait(1); g.music('silence', { sec: 0 }); await g.say('cae'); g.actor('maese')?.setPose('rinde'); await g.wait(2.2); });
}
async function openEnd(g) {
  const mad = g.actor('madeja'); mad.stop(); await maeseFalls(g); await g.cine(async () => { g.player.teleport(g.pt('frente'), PI * 0.6); mad.teleport(g.pt('frenteM'), -PI * 0.3); g.shot('camTubos', 'camTubosL', { fov: 50, move: [0, 0.15, 0] }); await g.wait(1); g.actor('maese')?.hide(true); g.music('organo'); await g.say('sigue'); });
  await g.fadeOut(0.4); g.player.teleport(g.pt([-0.8, UP, -41.4]), PI / 2); mad.teleport(g.pt([0.6, UP, -41.4]), -PI / 2); g.eng.cam.snap(PI); await g.fadeIn(0.4); g.player.control = false; g.music('adios'); await g.say('adios_madeja');
  g.objective('Pasa', 'calle'); mad.stop(); mad.face(g.pt('umbral')); await g.reach('calle', { r: 2.6 }); g.objective(null);
  await g.cine(async () => { mad.teleport(g.pt([0, UP, -49.4]), PI); g.player.teleport(far(g, 0, -57.6), TH); g.shot(far(g, 1.5, -61.6, UP + 1.6), [0, UP + 1.8, -48], { fov: 44 }); await g.wait(1.4); g.door('real').close(false); g.sfx('stone_move', 'umbral'); await g.wait(4.2); mad.hide(true); g.shake(0.4); g.loop('organ_wind', false); g.music('silence', { sec: 0 }); await g.say('detras', { free: true, cam: 'keep' }); await g.wait(1.6); });
}
async function shutEnd(g) {
  const mad = g.actor('madeja'), luc = g.actor('lucero'); mad.stop(); g.player.teleport(g.pt([0, UP, -46.2]), PI); mad.teleport(g.pt([0.9, UP, -45.6]), PI); luc.stop(); luc.teleport(g.pt([-2.6, UP, -42.6]), PI * 0.85);
  await g.cine(async () => { g.shot('camOido', '@espe', { fov: 28 }); await g.wait(1); g.music('hilo'); await g.say('adios_arriba'); });
  g.player.setPose('kneel'); mad.setPose('hold'); while (!await g.lockpick({ pins: 5, kind: 'abajo', title: 'Con la mano de las dos', reverse: true, notes: true, pause: false, seed: 1313, id: 'ch12/cerrar' })) await g.wait(0.3); g.player.setPose(null); mad.setPose(null);
  await g.cine(async () => {
    g.player.teleport(g.pt([-0.4, UP, -44.8]), 0); mad.teleport(g.pt([0.7, UP, -44.8]), 0); luc.teleport(g.pt([-1.6, UP, -39.6]), PI); g.spawn('remedios', 'mendigo', [-3, UP, -36.4]); g.shot([1, UP + 1.6, -41.4], [0, UP + 1.9, -46], { fov: 46, move: [0, 0, 0.12] }); await g.wait(0.6);
    // he sits on the step, and there is somebody there already with a folding chair
    const re = g.actor('remedios'); bg((async () => { await g.until(() => luc.pose === 'sit', { timeout: 1e9, label: 'sit' }); luc.setPose(null); if (luc.agent) { g.eng.nav.removeAgent(luc.agent); luc.agent = null; } luc.teleport(new THREE.Vector3(-0.4, 0.8, -24.45), 0); luc.setPose('sit'); re.teleport(g.pt([-1.6, UP, -25.2]), 0.35); re.setPose('sit'); candles(g, 3); g.shot('camEscalon', 'escalonL', { fov: 46 }); })());
    await g.say('avise'); g.music('st_shut'); const U2 = g.eng.U2, w = U2?.wanted?.({ stage: 4 }); let card = null; const at = new THREE.Vector3(7.2, UP + 1.55, -46.9); g.world.root.updateMatrixWorld(true); const ray = new THREE.Raycaster(new THREE.Vector3(at.x, at.y, -41), new THREE.Vector3(0, 0, -1), 0, 9); ray.camera = g.eng.gfx.camera; ray.layers.enableAll(); const hit = ray.intersectObject(g.world.root, true).find(h => h.object.isMesh && (h.object.visible || h.object.userData.rays) && h.distance > 2.5); if (hit) at.z = hit.point.z + 0.025; g.world.points.camCartel = new THREE.Vector3(at.x + 0.5, at.y + 0.05, at.z + 1.9); g.world.points.cartelL = at.clone();
    if (w) { w.position.copy(at); g.world.root.add(w); } g.actor('paqui')?.teleport(g.pt([at.x - 0.75, UP, at.z + 0.75]), PI * 0.8); g.shot('camCartel', 'cartelL', { fov: 32 }); await g.wait(1.4); if (w) { bg(tween(g, 0.9, k => { w.position.y = at.y - 1.6 * k; w.rotation.z = k * 1.2; }).then(() => { w.visible = false; })); g.sfx('edict'); } card = tarjeta(g); card.position.copy(at).add(new THREE.Vector3(0, 0, 0.03)); g.world.root.add(card); await g.say('cartel');
  });
  await maeseFalls(g); await g.cine(async () => { g.shot('camTubos', 'camTubosL', { fov: 50, move: [0, 0.15, 0] }); await g.wait(1); g.player.teleport(g.pt([-0.6, UP, -43]), 0.5); mad.teleport(g.pt([0.7, UP, -43]), -0.4); g.music('organo'); familia(g); g.actor('maese')?.hide(true); await g.say('sigue'); g.music('adios'); await g.say('oficio'); g.shot([0.4, UP + 1.5, -39.4], [0, UP + 2.2, -46], { fov: 50, move: [0, 0.5, 1.1] }); await g.wait(3.4); });
}
/** A locksmith's card, on the nail where the edict was. */
function tarjeta(g) {
  const c = lienzo(512, 300, x => { x.scale(2, 2); pegatina(x, 'taller', { borde: 0, uso: 0.35 }); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.305), new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 })); return m;
}
async function finish(g) {
  const open = g.flag('ending') === 'open'; await g.fadeOut(1.4);
  await g.ending(open ? 'Dios abrirá' : '¡Ya avisé!', open ? 'La puerta se abrió, y el Santo Oficio subió a Sevilla con tos sus papeles en regla. Un vecino les chistó desde un balcón. Nadie les dijo na más.\n\nAbajo se hizo de día, y las otras doce se abrieron solas. La trece la cerró Madeja, que Arriba todavía era de noche. Espe se quedó por fuera, con dos hilos coloraos en la muñeca y sesenta y dos con cincuenta por cobrar.' : 'La puerta se cerró desde abajo, con dos manos. Y como ya era por la mañana, las otras doce se abrieron solas.\n\nEl Santo Oficio sigue en Triana. Ahora es una ventanilla, y la cola se mueve. Las Llavisé vuelven a ser ocho. Nueve, con la que abre.');
  const s = g.state; if (!s.done.includes('ch12')) s.done.push('ch12'); g.eng.game.save(); await g.goto('ch12b');
}

// ---------- the optional encounters ----------
/** A town pigeon, settled, looking at nothing. Its head is a child that turns in jerks. */
function paloma() {
  const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), o = new THREE.Group(), add = (p, geo, mat, x, y, z, rx = 0, k = [1, 1, 1]) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.x = rx; q.scale.set(...k); q.castShadow = true; p.add(q); return q; }, gris = m(0x8d939c), ala = m(0x6b727c), cuello = m(0x4d6b62), S = new THREE.SphereGeometry(0.06, 16, 12), h = new THREE.Group();
  add(o, S, gris, 0, 0.075, 0, -0.32, [0.95, 0.95, 1.65]); for (const s of [-1, 1]) { add(o, S, ala, s * 0.034, 0.083, -0.025, -0.2, [0.55, 0.72, 1.65]); add(o, new THREE.BoxGeometry(0.012, 0.05, 0.014), m(0x3a3f47), s * 0.063, 0.085, -0.05, 0.5); add(o, new THREE.CylinderGeometry(0.005, 0.005, 0.035, 5), m(0xb65a4a), s * 0.022, 0.018, 0.01); }
  add(o, new THREE.BoxGeometry(0.055, 0.01, 0.11), ala, 0, 0.062, -0.13, -0.12); add(o, S, cuello, 0, 0.12, 0.068, 0.35, [0.58, 0.85, 0.58]); h.position.set(0, 0.165, 0.082); add(h, S, gris, 0, 0.008, 0, 0, [0.5, 0.5, 0.56]); add(h, new THREE.ConeGeometry(0.0085, 0.032, 7), m(0x33302e), 0, 0.002, 0.042, 1.75); for (const s of [-1, 1]) add(h, new THREE.SphereGeometry(0.0055, 7, 6), m(0xd9722a), s * 0.025, 0.013, 0.012); o.add(h); o.userData.cabeza = h; return o;
}
/** Hercules, down from his column of the Alameda, among those who wait. He is a statue that counts as a person: he has a head to look at and a way of being filmed. */
function goles(g) {
  const st = H(g).hercules, pl = g.player, A = g.eng.actors, cam = g.eng.cam, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); if (!st?.head || A.get('hercules')) return;
  const at = g.pt('hercules'), yaw = st.group.rotation.y, rest = st.arm?.rotation.clone(), root = new THREE.Object3D(), f = V(sin(yaw), 0, cos(yaw)), r = V(f.z, 0, -f.x), pal = paloma(); root.position.copy(at);
  const a = { id: 'hercules', kind: 'estatua', name: 'Hércules', o: {}, pos: at.clone(), vis: at.clone(), yaw, height: 2.6, talk: false, look: null, solid: false, hidden: false, pose: null, char: { root, height: 2.6 }, speed: 0,
    stop() { return this; }, setPose() { return this; }, setTalk(on) { this.talk = on; return this; }, face() { return this; }, hide() { return this; }, teleport() { return this; }, update() {}, dispose() {}, get head() { return st.head.getWorldPosition(V()).add(V(0, 0.22, 0)); } };
  // over her shoulder up to him, or past his arm down to her
  let n = 0; a.film = sp => { const F = a.head, E = pl.head, d = V(E.x - at.x, 0, E.z - at.z).normalize(), q = V(d.z, 0, -d.x); if (sp === a) { if (n++ % 3 === 1) cam.shot(F.clone().addScaledVector(d, 2.0).addScaledVector(q, 0.7).add(V(0, -0.4, 0)), F.clone().add(V(0, 0.13, 0)), { fov: 37, cut: true, move: V(0, 0.02, 0) }); else cam.shot(E.clone().addScaledVector(d, 1.55).addScaledVector(q, 0.85).add(V(0, 0.05, 0)), F.clone().addScaledVector(q, 0.2).add(V(0, -0.42, 0)), { fov: 48, cut: true, move: V(0, 0.02, 0) }); return true; }
    if (sp !== pl) return false; cam.shot(E.clone().addScaledVector(d, -2.05).addScaledVector(q, 1.0).add(V(0, 0.42, 0)), E.clone().addScaledVector(q, 0.12).add(V(0, -0.2, 0)), { fov: 40, cut: true, move: V(0, 0.02, 0) }); return true; };
  A.by[a.id] = a; A.list.push(a);
  // the pigeon goes on the highest place there is
  { const b = new THREE.Box3(), p = V(), q = V(); let top = null; st.head.updateWorldMatrix(true, true); st.head.traverse(o => { if (!o.isMesh) return; const v = o.geometry.attributes.position; for (let i = 0; i < v.count; i += 2) { p.fromBufferAttribute(v, i).applyMatrix4(o.matrixWorld); if (!top || p.y > top.y) top = p.clone(); } }); void b; void q; if (top) { st.head.worldToLocal(top); const s = 1.25 / st.group.scale.x; pal.scale.setScalar(s); pal.position.copy(top); pal.position.y -= 0.012; pal.rotation.y = 0.9; st.head.add(pal); } }
  let hx = 0, hy = 0, tk = 0, last = g.time, nt = 0, py = 0; bg(g.until(() => { const t = g.time, dt = min(0.1, max(0, t - last)); last = t; if (a.pos.distanceToSquared(pl.pos) > 900) return false; const E = pl.head, near = a.pos.distanceTo(pl.pos) < 5.5, F = a.head, dy = near ? max(-0.6, min(0.6, Math.atan2(sin(Math.atan2(E.x - F.x, E.z - F.z) - yaw), cos(Math.atan2(E.x - F.x, E.z - F.z) - yaw)))) : 0, k = 1 - Math.exp(-dt * 0.9); hy += (dy - hy) * k; hx += ((near ? 0.24 : 0) - hx) * k; tk += ((a.talk ? 1 : 0) - tk) * (1 - Math.exp(-dt * 5));
    st.head.rotation.set(hx + tk * 0.035 * sin(t * 5.1) * sin(t * 1.7), hy + tk * 0.04 * sin(t * 1.3), 0, 'YXZ'); if (st.arm && rest) st.arm.rotation.set(rest.x + tk * 0.07 * sin(t * 2.1), rest.y, rest.z + tk * 0.05 * sin(t * 1.6 + 1)); if (t > nt) { nt = t + 0.4 + 1.8 * Math.random(); py = (Math.random() - 0.5) * 1.8; } pal.userData.cabeza.rotation.y += (py - pal.userData.cabeza.rotation.y) * min(1, dt * 22); return false; }, { timeout: 1e9, label: 'hercules' }));
  const P = (n2, q) => { g.world.points[n2] = q; }; P('golesCam', V(1.5, 1.7, 31.7)); P('golesMira', V(6.3, 1.55, 28.9));
  encuentro(g, 'goles', 'hercules', 'Hablar con el de piedra', { stand: 'golesEspe', from: 'golesCam', to: 'golesMira', face: 'hercules', fov: 46, r: 2.9, visit: 20 });
}
/** An old gentleman on a stone, who asks one thing. He has no name and nobody gives him one. */
function duenas(g) {
  if (g.actor('senor')) return; const a = g.spawn('senor', 'folk', 'senor', { fixed: true, seed: 187, sex: 'm', above: true, name: 'Un señor', pose: 'sit' }); if (!a) return; a.setPose('sit');
  // ash on the lapel, two buttons that are not in line, and the paper his hand is on
  const c = lienzo(64, 96, x => { x.clearRect(0, 0, 64, 96); for (let i = 0; i < 170; i++) { const u = (i * 0.618034) % 1, v = (i * 0.754878) % 1, d = Math.hypot(u - 0.5, (v - 0.45) * 0.9); if (d > 0.46) continue; x.globalAlpha = 0.75 * (1 - d * 1.9); x.fillStyle = i % 3 ? '#cfccc4' : '#a9a59c'; x.beginPath(); x.ellipse(u * 64, v * 96, 1.2 + (i % 5) * 0.8, 0.9 + (i % 3) * 0.7, i, 0, 7); x.fill(); } }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const put = (o, x, y, dz = 0.004) => { const q = new THREE.Group(); q.add(o); onBody(g, 'senor', q, [x, y, frente(g, 'senor', x, y) + dz], 'Spine2'); };
  const ash = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.09), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 })); ash.rotation.set(-0.12, 0.25, 0.2); put(ash, 0.085, 1.33, 0.008);
  const pap = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.09, 5, 4), new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.95, side: THREE.DoubleSide })); { const v = pap.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setZ(i, 0.012 * sin(i * 2.4) + 0.008 * cos(i * 5.1)); pap.geometry.computeVertexNormals(); } pap.rotation.x = -PI / 2; g.world.root.add(pap); const p = new THREE.Vector3();
  bg(g.until(() => { const b = a.char?.handR; if (g.actor('senor') !== a || !b) { pap.visible = false; return g.actor('senor') !== a; } b.getWorldPosition(p); pap.position.set(p.x + 0.01, p.y - 0.035, p.z); pap.rotation.z = a.yaw + 0.5; return false; }, { timeout: 1e9, label: 'paper' }));
  // she sits down beside him, and they are seen from in front, side by side
  let sits = false;
  const pl = g.player, cam = g.eng.cam, S = g.pt('senor'), W = (x, y, z) => new THREE.Vector3(S.x + x, y, S.z + z); a.film = sp => { if (sp === a) cam.shot(W(1.15, 1.2, -2.0), W(0.34, 0.9, 0), { fov: 48, cut: true, move: new THREE.Vector3(-0.02, 0, 0) }); else if (sp === pl) cam.shot(W(-0.1, 1.2, -2.0), W(0.74, 0.9, 0), { fov: 48, cut: true, move: new THREE.Vector3(0.02, 0, 0) }); else return false; return true; };
  const it = encuentro(g, 'duenas', '@senor', 'Sentarse un momento', { from: 'senorCam', to: 'senorMira', fov: 42, r: 2.3, visit: 20,
    async before() { await g.walk('senorEspe', { r: 0.3 }); const s = g.pt('senorAsiento'), m = g.actor('madeja'); m?.stop(); m?.teleport(g.pt('senorMadeja'), g.pt('senorMadeja').yaw); sits = true; pl.frozen = true; pl.setPose('sit'); bg(g.until(() => { if (!sits) return true; pl.teleport(s, s.yaw); return false; }, { timeout: 1e9, label: 'seat' })); },
    async after() { await g.wait(1.6); sits = false; g.actor('madeja')?.follow(pl); pl.setPose(null); pl.teleport(g.pt('senorEspe'), g.pt('senorEspe').yaw); pl.frozen = false; } }); it.stand = g.pt('senorEspe');
}
/** Those who come in by the other twelve, the morning the gate stays shut: the great-grandmother in her chair, two aunts who do not speak, Madeja's mother, the gentleman in the frock coat, and somebody small with a paper bag. */
function familia(g) {
  if (g.actor('abuela')) return; const w = g.world, M = w.M, V = (x, y, z) => new THREE.Vector3(x, y, z), P = (n, x, y, z) => { w.points[n] = V(x, y, z); }, far1 = (x, z, yaw) => Object.assign(V(x, 0, z), { yaw }), step = n => (g.flag('fin_llega') ?? 0) >= n; g.flag('fin_llega', 0); g.flag('fin_blanco', 0);
  P('camVienen', 1.35, 1.95, -16.2); P('vienenL', -0.35, 0.95, -8); P('camSilla', 2.25, 1.5, -14.2); P('camHija', 1.55, UP + 1.6, -40.3); P('camMadre', -0.15, UP + 1.62, -44.75); P('madreL', 1.75, UP + 1.15, -40.8); P('camAbuela', -2.35, UP + 1.3, -41.5); P('abuelaL', -0.15, UP + 1.14, -42.45); P('camBlanco', -1.3, UP + 1.6, -45.0); P('blancoL', -3.6, UP + 1.0, -39.0);
  // up the street: four pairs of hands' worth of family, on their own feet but one
  const calle = [['bisa', 'folk', { seed: 4686, sex: 'f', name: 'La bisabuela', pose: 'sit' }, 0, -6.6], ['mozo1', 'folk', { seed: 1140, sex: 'm', name: 'Mozo' }, 0, -7.8], ['mozo2', 'folk', { seed: 44, sex: 'm', name: 'Mozo' }, 0, -5.4], ['tia1', 'folk', { seed: 253, sex: 'f', name: 'Una tía' }, -2.1, -8.2], ['tia2', 'folk', { seed: 1969, sex: 'f', name: 'La otra tía' }, 1.9, -6.9], ['llega1', 'folk', { seed: 6, sex: 'm', name: 'Uno que vuelve' }, -1.1, -3.4], ['llega2', 'folk', { seed: 18, sex: 'f', name: 'Una que vuelve' }, 1.0, -2.6]];
  const gente = calle.map(([id, kind, o, x, z]) => { const a = g.spawn(id, kind, far1(x, z, PI), { ...o, solid: false, fixed: id === 'bisa' }); if (a) a.solid = false; return a; });
  const silla = new THREE.Group(), palo = new THREE.CylinderGeometry(0.022, 0.022, 2.7, 8).rotateX(PI / 2), s = g.eng.P.silla({ seed: 3 }); s.position.y = -0.02; s.traverse(o => { if (o.isMesh) o.castShadow = true; }); silla.add(s); for (const k of [-1, 1]) { const b = new THREE.Mesh(palo, M.madera); b.position.set(k * 0.27, 0.36, 0); b.castShadow = true; silla.add(b); } silla.visible = false; w.root.add(silla);
  for (const a of gente) a?.hide(true);
  // Madeja's mother, the gentleman, and the one with the bag
  const ma = g.flag('tren') === 'aviso' && g.spawn('madre', 'folk', Object.assign(V(5.4, UP, -37.4), { yaw: -PI * 0.75 }), { seed: 3685, sex: 'f', name: 'La madre de Madeja' }) || null, ab = g.spawn('abuela', 'folk', Object.assign(V(-0.03, UP, -41.93), { yaw: 0.5 + PI }), { seed: 205, sex: 'f', above: true, name: 'La abuela', fixed: true }), bl = g.flag('extramuros') === 'blanco' ? g.spawn('blancowhite', 'irving', Object.assign(V(-5.6, UP, -36.6), { yaw: PI * 0.8 }), { seed: 3, name: 'Blanco White' }) : null;
  for (const a of [ma, ab, bl]) a?.hide(true);
  if (ab) {      // small, a headscarf tied under the chin, glasses, and the paper bag of the convent
    ab.char.root.scale.setScalar(0.93); ab.height *= 0.93;
    const lun = new THREE.CanvasTexture(lienzo(64, 64, x => { x.fillStyle = '#26324a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e8e2d2'; for (const [a, b] of [[16, 16], [48, 48]]) { x.beginPath(); x.arc(a, b, 6.5, 0, 7); x.fill(); } })); lun.colorSpace = THREE.SRGBColorSpace; lun.wrapS = lun.wrapT = THREE.RepeatWrapping; lun.repeat.set(11, 6); const pn = new THREE.MeshStandardMaterial({ map: lun, roughness: 0.95, side: THREE.DoubleSide }), geo = new THREE.SphereGeometry(1, 28, 14, 0, PI * 2, 0.98, PI - 0.98).rotateX(PI / 2), v = geo.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), low = max(0, -y - 0.35); const a = Math.atan2(x, y), pl = 1 + 0.035 * sin(a * 11 + z * 4) * min(1, max(0, 0.55 - z)); v.setXYZ(i, x * (0.112 + low * 0.03) * pl, y * 0.138 * pl - low * 0.05, z * (z < 0 ? 0.15 : 0.13) - low * 0.03); } geo.computeVertexNormals(); const p = new THREE.Group(), k = new THREE.Mesh(geo, pn); k.castShadow = true; p.add(k); for (const e of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 8), pn); c.scale.z = 0.45; c.position.set(e * 0.024, -0.175, 0.075); c.rotation.set(-0.25, 0, e * 0.42); p.add(c); } { const t = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 14, 1, true), pn); t.scale.z = 0.3; t.rotation.x = PI + 0.22; t.position.set(0, -0.155, -0.118); t.castShadow = true; p.add(t); } onBody(g, 'abuela', p, [0, 0.085, 0.008], 'Head', { own: true });
    onBody(g, 'abuela', gafas(M, M.plata), [0, 0.086, 0.118], 'Head', { own: true });
    const kraft = new THREE.MeshStandardMaterial({ color: 0xb58a58, roughness: 0.95 }), et = new THREE.CanvasTexture(lienzo(256, 256, x => { x.fillStyle = '#b58a58'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#5a2a1c'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 88, 0, 7); x.stroke(); x.fillStyle = '#5a2a1c'; x.fillRect(122, 62, 12, 52); x.fillRect(106, 76, 44, 11); letrerillo(x, 72, 120, 112, 34, 'SANTA', { mano: 'romana', col: '#5a2a1c' }); letrerillo(x, 78, 156, 100, 34, 'INÉS', { mano: 'romana', col: '#5a2a1c' }); })); et.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Group(), c = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.08), [kraft, kraft, kraft, kraft, new THREE.MeshStandardMaterial({ map: et, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: et, roughness: 0.95 })]), d = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.045, 0.035), kraft); c.position.y = 0.17; d.position.y = 0.05; c.castShadow = true; b.add(c, d); inHand(g, 'abuela', b, 0.03); }
  const A = id => g.actor(id), D = [false, false, false, false]; let mz = 0;
  bg(g.until(() => {
    if (step(1) && !D[0]) { D[0] = true; for (const a of gente) a?.hide(false); silla.visible = true; gente.forEach((a, i) => { if (a && i) bg(a.walkTo(V(calle[i][3], 0, calle[i][4] - 4.6), { speed: 0.8, wait: false })); }); gente[0]?.setTalk?.(true); }
    if (D[0] && silla.visible) { const a = A('mozo1'), b = A('mozo2'), q = A('bisa'); if (a && b && q) { mz = (a.pos.z + b.pos.z) / 2; const x = (a.pos.x + b.pos.x) / 2, y = 0.44 + 0.012 * sin(g.time * 6); silla.position.set(x, y, mz); silla.rotation.y = PI; q.pos.set(x, y + 0.02, mz); q.vis.copy(q.pos); q.yaw = PI; q.char.root.position.copy(q.pos); q.char.root.rotation.y = PI; g.eng.gfx.subject = q; } }
    if (step(2) && !D[1]) { D[1] = true; for (const a of gente) a?.hide(true); silla.visible = false; g.eng.gfx.subject = ma; if (ma) { ma.hide(false); bg(ma.walkTo(V(1.75, UP, -41.75), { speed: 1.25, wait: false })); } }
    if (step(3) && !D[2]) { D[2] = true; for (const a of gente) a?.hide(true); silla.visible = false; if (bl) { bl.hide(false); bg((async () => { for (let i = 0; i < 3 && !g.flag('fin_blanco'); i++) { await bl.walkTo(V(-3.1, UP, -40.2), { speed: 1.9 }); if (i < 2 && !g.flag('fin_blanco')) await bl.walkTo(V(-4.4, UP, -37.8), { speed: 1.9 }); } })()); } }
    if (g.flag('fin_blanco') === 1 && bl) { g.flag('fin_blanco', 2); bl.stop(); bl.face(g.player.pos); }
    if (step(4) && !D[3]) { D[3] = true; for (const a of gente) a?.hide(true); silla.visible = false; ab?.hide(false); if (bl) bl.hide(true); return true; }
    return false; }, { timeout: 1e9, label: 'family' }));
}
