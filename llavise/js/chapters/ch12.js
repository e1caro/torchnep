// Chapter 12 — Dios abrirá. The thirteenth gate, the Mass nobody finished, and a locksmith who has to choose.
//   Test helpers (only with ?bot): &end=open|shut picks the ending; &flags=wish:home,registro:written sets what earlier chapters leave.
import * as THREE from 'three';
import { params } from '../core.js';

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
    g.spawn('madeja', 'madeja', 'madejaStart', { follow: true }); people(g); ranks(g);
    g.spawn('lucero', 'inquisidor', 'lucero', { important: true, fixed: false }); g.spawn('cabeza', 'cabeza', 'rey', { solid: false }); g.spawn('maese', 'maese', 'maese', { pose: 'sit', fixed: true, name: 'Maese Pérez' });
    CROWD.forEach(([x, z], i) => { const a = g.spawn('c' + i, 'folk', Object.assign(new THREE.Vector3(x, 0, z), { yaw: x < 0 ? PI / 2 : -PI / 2 }), { fixed: true, seed: 60 + i * 5 }); a.isFolk = true; });
    // Lucero's own light goes where he goes
    h.haloK = 1; h.halo = w.lamps.find(l => l.halo) ?? null; if (h.halo) bg(g.until(() => { const a = g.actor('lucero'), l = h.halo; if (a && !a.hidden) { l.pos.set(a.vis.x - sin(a.yaw) * 0.2, a.vis.y + 2.1, a.vis.z - cos(a.yaw) * 0.2); l.ground = a.vis.y; lamp(g, l, 0.8 * h.haloK); } else if (l.intensity) lamp(g, l, 0); return false; }, { timeout: 1e9, label: 'halo' }));
  },

  beats: [
    { id: 'vispera', at: 'start',
      async run(g) {
        await g.cine(async () => { g.shot('camVia', [0, 9, -48], { fov: 52, move: [0, 0.12, -0.5] }); await g.wait(2.5); await g.say('vispera'); }); g.codex('puerta_real');
        const talk = [['tieso', 'Hablar con el Tieso'], ['remedios', 'Hablar con la Remedios'], ['nino', 'Hablar con el Niño'], ['seno', 'Que te tome la lección'], ['paqui', 'Hablar con Paqui'], ['lagarto', 'Hablar con el Lagarto'], ['giganta', 'Hablar con la Giganta'], ['mateo', 'Hablar con Mateo']].filter(t => g.actor(t[0]));
        const its = talk.map(([id, label]) => g.thing('t_' + id, '@' + id, label, () => g.say('v_' + id), { once: true, r: id === 'giganta' ? 3 : 2.1 }));
        await g.say('espera'); g.objective('Acércate a la puerta. La gente te está mirando', 'cabecera');
        if (g.bot) for (const [id] of talk) await g.say('v_' + id);
        await g.reach('cabecera', { r: 2.6 }); for (const it of its) it.enabled = false; g.objective(null);
      } },

    { id: 'filas', at: 'cabecera',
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
      setup(g) { if (g.resuming) for (let i = 0; i < 3; i++) cover(g, i); g.despawn('e0', 'e1', 'e2'); people(g, true, true); },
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
  await g.cine(async () => { g.shot('camOrgano2', '@maese', { fov: 34 }); await g.wait(1); g.music('silence', { sec: 0 }); await g.say('cae'); g.actor('maese')?.setPose('down'); await g.wait(2.2); });
}
async function openEnd(g) {
  const mad = g.actor('madeja'); mad.stop(); await maeseFalls(g); await g.cine(async () => { g.player.teleport(g.pt('frente'), PI * 0.6); mad.teleport(g.pt('frenteM'), -PI * 0.3); g.shot('camTubos', 'camTubosL', { fov: 50, move: [0, 0.15, 0] }); await g.wait(1); g.music('organo'); await g.say('sigue'); });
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
    await g.say('avise'); g.music('st_shut'); const U2 = g.eng.U2, w = U2?.wanted?.({ stage: 4 }); let card = null; const at = new THREE.Vector3(7.2, UP + 1.55, -46.9); g.world.root.updateMatrixWorld(true); const hit = new THREE.Raycaster(new THREE.Vector3(at.x, at.y, -41), new THREE.Vector3(0, 0, -1), 0, 9).intersectObject(g.world.root, true).find(h => h.object.isMesh && h.object.visible && h.distance > 2.5); if (hit) at.z = hit.point.z + 0.025; g.world.points.camCartel = new THREE.Vector3(at.x + 0.5, at.y + 0.05, at.z + 1.9); g.world.points.cartelL = at.clone();
    if (w) { w.position.copy(at); g.world.root.add(w); } g.actor('paqui')?.teleport(g.pt([at.x - 0.75, UP, at.z + 0.75]), PI * 0.8); g.shot('camCartel', 'cartelL', { fov: 32 }); await g.wait(1.4); if (w) { bg(tween(g, 0.9, k => { w.position.y = at.y - 1.6 * k; w.rotation.z = k * 1.2; }).then(() => { w.visible = false; })); g.sfx('edict'); } card = tarjeta(g); card.position.copy(at).add(new THREE.Vector3(0, 0, 0.03)); g.world.root.add(card); await g.say('cartel');
  });
  await maeseFalls(g); await g.cine(async () => { g.shot('camTubos', 'camTubosL', { fov: 50, move: [0, 0.15, 0] }); await g.wait(1); g.player.teleport(g.pt([-0.6, UP, -43]), 0.5); mad.teleport(g.pt([0.7, UP, -43]), -0.4); g.music('organo'); await g.say('sigue'); g.music('adios'); await g.say('oficio'); g.shot([0.4, UP + 1.5, -39.4], [0, UP + 2.2, -46], { fov: 50, move: [0, 0.5, 1.1] }); await g.wait(3.4); });
}
/** A locksmith's card, on the nail where the edict was. */
function tarjeta(g) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#f2c722'; x.fillRect(0, 0, 512, 300); x.fillStyle = '#17181c'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 286, 512, 14); x.textAlign = 'center'; x.font = 'bold 56px sans-serif'; x.fillText('CERRAJERA', 256, 86); x.font = '34px sans-serif'; x.fillText('Espe Bravo · 24 horas', 256, 142); x.fillText('Abro y, si hace falta, cierro', 256, 190); x.font = 'bold 32px sans-serif'; x.fillText('40 € + desplazamiento', 256, 246);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.305), new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 })); return m;
}
async function finish(g) {
  const open = g.flag('ending') === 'open'; await g.fadeOut(1.4);
  await g.ending(open ? 'Dios abrirá' : '¡Ya avisé!', open ? 'La puerta se abrió, y el Santo Oficio subió a Sevilla con tos sus papeles en regla. Un vecino les chistó desde un balcón. Nadie les dijo na más.\n\nAbajo se hizo de día, y las otras doce se abrieron solas. La trece la cerró Madeja, que Arriba todavía era de noche. Espe se quedó por fuera, con dos hilos coloraos en la muñeca y sesenta y dos con cincuenta por cobrar.' : 'La puerta se cerró desde abajo, con dos manos. Y como ya era por la mañana, las otras doce se abrieron solas.\n\nEl Santo Oficio sigue en Triana. Ahora es una ventanilla, y la cola se mueve. Las Llavisé vuelven a ser ocho. Nueve, con la que abre.');
  const s = g.state; if (!s.done.includes('ch12')) s.done.push('ch12'); g.eng.game.save(); await g.goto('ch12b');
}
