// Chapter 4 — La Calle de la Muerte. Stealth proper: four guarded stretches with quiet corners between them,
// Susona's door, the first gate, with its key left in mid-turn, and the Inquisitor General in person, with an offer.
import * as THREE from 'three';
import { encuentro, inHand } from './encuentro.js';

const EYES = { sight: 14, run: 5.2, speed: 1.35 };
const FOLLOW = { dist: 1.5, speed: 4.2 };
const COLD = 0xeaf0ff;

// ---------- lanterns that move, and lamps that go out ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
/** The renderer lays lamps out once. After changing a lamp's place or strength, tell it. */
function relight(g, l, i) {
  const gfx = g.eng.gfx, k = l.intensity, glow = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!glow || i >= glow.position.count) return;
  glow.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); glow.size.setX(i, k); glow.position.needsUpdate = glow.size.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k);
  pools.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q, _s.set(r, 1, r))); pools.setColorAt(i, _c.set(l.color ?? COLD).multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k));
  pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  for (const p of gfx.pool) if (p.userData.lamp === i) { p.position.copy(l.pos); p.userData.base = k * 16; }
}
/** Everyone with an Office lantern lights the ground before them, for as long as the chapter runs. */
function carryLanterns(g) {
  const w = g.world, L = w.handles.carried, ix = L.map(l => w.lamps.indexOf(l));
  g.until(() => {
    const men = g.actors.list.filter(a => (a.kind === 'familiar' || a.id === 'lucero') && !a.hidden), dim = g.world.handles.wind ? 0 : 1;
    L.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a && !(dim === 0 && a.pos.z < -30) ? 0.8 : 0; if (!a && !was) return; if (a) { const S = Math.sin(a.yaw), C = Math.cos(a.yaw), [f, k, y] = a.id === 'lucero' ? [-0.25, 0, 2.35] : [0.3, 0.38, 2.15]; l.pos.set(a.vis.x + S * f + C * k, a.vis.y + y, a.vis.z + C * f - S * k);   // where the lantern hangs: the top of the pole, the friar's candles
      l.ground = a.floor(l.pos.x, l.pos.z, a.vis.y - 0.3) ?? a.vis.y; } relight(g, l, ix[n]); });
    return false;
  }, { timeout: 1e9, label: 'lanterns' }).catch(() => {});
}
/** La Giganta turns: the lamps of the esplanade go out, and the men under them neither see nor hear. */
function wind(g, on) {
  const w = g.world, H = w.handles; if (!!H.wind === on) return; H.wind = on;
  H.square ??= w.lamps.map((l, i) => ({ l, i, k: l.intensity })).filter(o => !H.carried.includes(o.l) && o.l.pos.z < -40 && o.l.pos.x < 60 && o.l.pos.y > 0 && o.l.pos.y < 9);
  for (const o of H.square) { o.l.intensity = on ? 0.02 : o.k; relight(g, o.l, o.i); }
  for (const e of g.actors.enemies) if (e.pos.z < -30) { e.sight = on ? 4 : e.o.sight ?? 14; e.deaf = on; if (on && !e.fsm.in('chase')) e.aware *= 0.3; }
  g.sfx(on ? 'wind_gust' : 'spark', on ? 'giganta' : 'arco'); g.loop('wind', on, 'giganta');
}

/** A gloved hand, two fingers: the warm candle nearest to him goes out. */
function snuff(g, n) {
  const w = g.world, l = w.handles.velas[n].lights[0], k = l.intensity, i = w.lamps.indexOf(l), t0 = g.time; if (!k) return;
  g.until(() => { const q = Math.min(1, (g.time - t0) / 0.7); l.intensity = k * (1 - q); relight(g, l, i); if (q < 1) return false; l.intensity = 0; const f = w.handles.velas[n].dyn('llamas'); if (f) f.visible = false; g.sfx('hiss', l.pos, { vol: 0.35 }); g.burst([l.pos.x, l.pos.y + 0.1, l.pos.z], { n: 6, color: 0x8a90a0, speed: 0.4, life: 1.1, gravity: -0.6 }); return true; }, { label: 'snuff' }).catch(() => {});
}
const snuffed = (g, n) => { const w = g.world, v = w.handles.velas[n], l = v.lights[0]; l.intensity = 0; relight(g, l, w.lamps.indexOf(l)); const f = v.dyn('llamas'); if (f) f.visible = false; };

// ---------- the men, stretch by stretch ----------
const menA = g => {
  g.enemy('benitez', 'familiar', 'a1', { ...EYES, seed: 3, name: 'Benítez', route: ['a2', 'a1'], wait: 2.6 });
  g.enemy('fam0', 'familiar', 'a1b', { ...EYES, seed: 13, name: 'Familiar', route: ['a2b', 'a1b'], wait: 2.6 });   // la pareja
  g.enemy('familiar', 'familiar', 'aGuard', { ...EYES, seed: 6, name: 'Familiar', sweep: 0.3 });
};
const menB = g => {
  g.enemy('familiar', 'familiar', 'b1', { ...EYES, seed: 6, name: 'Familiar', sweep: 0.55 });
  g.enemy('fam0', 'familiar', 'b1b', { ...EYES, seed: 13, name: 'Familiar', sweep: 0.35 });
  g.enemy('benitez', 'familiar', 'b2a', { ...EYES, seed: 3, name: 'Benítez', route: ['b2b', 'b2c', 'b2d', 'b2e', 'b2f', 'b2d', 'b2c', 'b2b', 'b2a'], wait: 2.6 });
};
const menC = g => {
  g.enemy('ortiz', 'familiar', 'ortizC', { ...EYES, sight: 15, seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' }, sweep: 0.4 });
  g.enemy('benitez', 'familiar', 'c1a', { ...EYES, seed: 3, name: 'Benítez', route: ['c1b', 'c1a'], wait: 2.4 });
  g.enemy('fam2', 'familiar', 'c2a', { ...EYES, seed: 14, route: ['c2b', 'c2c', 'c2d', 'c2e', 'c2a'], wait: 1.8 });   // round the block: walk behind him
};
const menD = g => {
  g.enemy('familiar', 'familiar', 'd1', { ...EYES, seed: 6, name: 'Familiar', sweep: 0.5 });
  g.enemy('fam3', 'familiar', 'd2', { ...EYES, seed: 17, sweep: 0.5 });
  g.enemy('fam4', 'familiar', 'd3b', { ...EYES, seed: 21, route: ['d3a', 'd3b'], wait: 2.4 });
};
const gone = (g, ...ids) => g.despawn(...ids);
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
/** Lines over play: never let two run at once. */
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' });
/** Optional: the three Roman columns, who all talk at once. */
const marmoles = g => encuentro(g, 'marmoles', 'marmoles', 'Mirar las columnas', { stand: 'marmolesEspe', from: 'marmolesACam', to: 'marmolesTop', fov: 58, r: 2.6 });
/** An old house key, 17 cm: the ring at 0, the bit at the end of +Y. */
const oldKey = M => { const k = new THREE.Group(), m = (geo, x, y) => { const o = new THREE.Mesh(geo, M.hierro); o.position.set(x, y, 0); o.castShadow = true; k.add(o); }; m(new THREE.TorusGeometry(0.02, 0.0045, 6, 16), 0, 0); m(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8), 0, 0.09); m(new THREE.BoxGeometry(0.03, 0.028, 0.006), 0.017, 0.143); m(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), 0, 0.03); return k; };
/** Optional: the man from Salonica before the door his family was put out of, with its key. Madeja turns it for him. */
function sefardi(g) {
  if (g.actor('viajero') && !g.resuming) return;
  const a = g.spawn('viajero', 'folk', 'sefardi', { seed: 7714, sex: 'm', name: 'El viajero', fixed: true, pose: 'point' }), palm = inHand(g, 'viajero', oldKey(g.eng.M)), q = g.pt('sefCerradura'), lock = new THREE.Group(), key = oldKey(g.eng.M);
  key.rotation.x = -Math.PI / 2; key.position.z = 0.1; lock.add(key); lock.position.copy(q); lock.rotation.y = q.yaw; lock.visible = false; g.world.root.add(lock);
  encuentro(g, 'sefardi', '@viajero', 'Hablar', { stand: 'sefEspe', from: 'sefACam', to: 'sefMira', fov: 36, async before() {
    const m = g.actor('madeja'); m.stop(); m.walkTo(g.pt('sefMad0'), { wait: false }).then(() => m.face(a.pos), () => {});
    const turn = async () => { await g.until(() => m.pose === 'point', { timeout: 1e9, label: 'her hand' }); await g.until(() => m.pose !== 'point', { timeout: 1e9, label: 'the key goes in' }); palm.visible = false; lock.visible = true; const t0 = g.time; await g.until(() => { const u = Math.min(1, Math.max(0, (g.time - t0 - 0.5) / 1.5)); lock.rotation.z = -2 * Math.PI * u * u * (3 - 2 * u); return u >= 1; }, { label: 'a whole turn' }); };
    turn().catch(() => {});
  }, after() { palm.visible = true; lock.visible = false; a.setPose(null); g.actor('madeja').follow(g.player, FOLLOW); } });
}
/** Optional: the tile of Calle Vida, next door to the Calle de la Muerte. */
const vida = g => { if (!g.world.it('vida') || g.resuming) encuentro(g, 'vida', 'vida', 'Leer el azulejo', { stand: 'vidaEspe', from: 'vidaCam', to: 'vidaTeja', fov: 34, r: 1.8 }); };
const keyGone = g => { const k = g.world.handles.key; if (k) k.visible = false; };

export default {
  title: 'La Calle de la Muerte', sub: 'Sevilla de Abajo · la víspera', district: 'muerte', music: 'muerte', start: 'start',

  setup(g) {
    carryLanterns(g);
    g.spawn('susona', 'susona', 'susona', { fixed: true, solid: false });
    g.spawn('giganta', 'giganta', 'giganta', { fixed: true });
    g.spawn('penas', 'mendigo', 'penas', { seed: 9, pose: 'sit', name: 'El Penas' });
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' });
    let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    g.thing('penas', '@penas', 'Hablar', () => g.say('penas'), { r: 2.2 });
    g.thing('llamar', 'llamar', 'Llamar a la puerta', () => g.say('llamar'), { r: 1.7, once: true });
    const H = g.world.handles;
    g.thing('cartel', 'cartel', 'Mirar el cartel', async () => { await g.say('cartel'); H.poster.visible = false; g.sfx('page', '@player'); g.flag('cartel_ch04', true); }, { r: 1.5, once: true }); if (g.flag('cartel_ch04')) H.poster.visible = false;
    if (H.siren) { const i = g.world.lamps.indexOf(H.siren); g.until(() => { H.siren.intensity = 0.12 + 0.7 * Math.max(0, Math.sin(g.time * 3.6)) ** 3; relight(g, H.siren, i); if (H.beacon) H.beacon.visible = H.siren.intensity > 0.3; return false; }, { timeout: 1e9, label: 'patrol lantern' }).catch(() => {}); }
    g.loop('drips', true, 'plaza1'); g.loop('fountain', true, 'fuente');
    marmoles(g);
  },

  beats: [
    { id: 'llegada', at: 'start',
      setup(g) { madeja(g, 'madejaStart'); },
      async run(g) {
        await g.cine(async () => {
          g.actor('madeja').stop(); g.shot('camLlegada', '@player', { fov: 40, move: [0.05, 0, 0.02] });
          g.shake(0.2); await g.say('llegada'); g.codex('calle_muerte');
        });
        madeja(g, 'madejaStart');
        g.objective('Asómate a la calle', 'bocaA');
        await g.reach('bocaA', { r: 2.6 });
        const o = g.spawn('ortiz', 'familiar', 'ortizA', { seed: 11, char: { rank: 'alguacil' }, name: 'Alguacil Ortiz' }), b = g.spawn('benitez', 'familiar', 'ortizA1', { seed: 3 }), f = g.spawn('familiar', 'familiar', 'ortizA2', { seed: 6 });
        for (const a of [b, f]) a.face(o.pos); o.face(b.pos);
        await g.cine(async () => {
          await g.walk('bocaA'); g.actor('madeja').walkTo(g.pt('bocaMad'), { wait: false });
          await g.say('regla');
        });
        gone(g, 'ortiz', 'benitez', 'familiar');
      } },

    { id: 'calle1', at: 'bocaA',
      setup(g) { madeja(g, 'bocaMad'); menA(g); },
      async run(g) {
        g.music('sigilo'); g.objective('Cruza la calle sin que te vean', 'finA');
        g.toast('C: andar despacito, que no se oye. F: tirar una naranja.', { sec: 7 });
        const talk = aside(g, 'susurro1');
        await g.reach('finA', { r: 3.4 }); await talk;
        g.flag('muerte_a', true);
      } },

    { id: 'plazuela', at: 'finA',
      setup(g) { gone(g, 'benitez', 'familiar', 'fam0'); menB(g); madeja(g, 'plaza1'); },
      async run(g) {
        g.music('bed'); g.calm();
        await g.reach('plaza1', { r: 3, marker: false });
        await g.say('plazuela');
        sefardi(g); vida(g);
        g.toast('Si a alguien le queda algo que decir, está sentao a la puerta de la capilla.', { sec: 5 });
        g.objective('Sigue la calle, pa la derecha', 'bocaB');
        await g.reach('bocaB', { r: 2.4 });
      } },

    { id: 'calle2', at: 'bocaB',
      setup(g) { madeja(g, 'bocaB'); sefardi(g); vida(g); },
      async run(g) {
        g.music('sigilo'); g.objective('Pasa el puesto de control', 'finB');
        const talk = aside(g, 'susurro2');
        await g.reach('finB', { r: 3 }); await talk;
      } },

    { id: 'susona', at: 'finB',
      setup(g) { gone(g, 'benitez', 'familiar', 'fam0'); madeja(g, 'finB'); },
      async run(g) {
        g.music('bed'); g.objective('Acércate a la casa de la calavera', 'anteSusona');
        await g.reach('plaza2', { r: 4, marker: false });
        await g.cine(async () => {
          const m = g.actor('madeja'); m.stop(); m.walkTo(g.pt('madSusona'), { wait: false });
          g.shot('camS3', '@susona', { fov: 40, move: [0.04, 0, 0.03] });
          const said = g.say('llama'); await g.walk('anteSusona'); g.player.faceTo = Math.PI / 2; await said; g.codex('susona');
          g.music('hilo'); await g.say('cuenta');
        });
      } },

    { id: 'puerta_susona', at: 'anteSusona',
      setup(g) { madeja(g, 'madSusona'); },
      async run(g) {
        const d = g.world.doors.susona, m = g.actor('madeja');
        g.door('susona').open(); g.music('sigilo');
        const o = g.spawn('ortiz', 'familiar', 'ortizS0', { seed: 11, char: { rank: 'alguacil' }, name: 'Alguacil Ortiz' }), b = g.spawn('benitez', 'familiar', 'benS0', { seed: 3, name: 'Benítez' }), f = g.spawn('familiar', 'familiar', 'famS0', { seed: 6 });
        await g.say('patrulla');
        o.walkTo(g.pt('ortizS'), { speed: 0.95, wait: false }); b.walkTo(g.pt('benitezS'), { speed: 0.95, wait: false }); f.walkTo(g.pt('famS'), { speed: 0.95, wait: false });
        m.walkTo(g.pt('madDentro'), { speed: 3, wait: false });
        g.objective('¡Escóndete en casa de Susona!', 'dentro');
        const t0 = g.time; await g.until(() => g.world.inZone('casa', g.player.pos) || g.time - t0 > 15, { label: 'inside', bot: () => { g.eng.game.hint = { type: 'reach', pos: g.pt('dentro') }; } });
        g.eng.game.hint = null; g.objective(null);
        if (!g.world.inZone('casa', g.player.pos)) await g.fail('El farol del alguacil te encuentra a dos pasos de la puerta.');
        await g.cine(async () => {
          await g.fadeOut(0.35); g.place('dentro'); m.stop(); m.teleport(g.pt('madDentro')); d.target = 0.4; g.sfx('door_creak', 'umbral');
          for (const [a, p] of [[o, 'ortizS'], [b, 'benitezS'], [f, 'famS']]) { a.stop(); a.teleport(g.pt(p)); } o.face(g.pt('susona')); b.face(g.pt('susona'));
          g.shot('camCasa', '@player', { fov: 46, move: [-0.08, 0, -0.03] }); await g.fadeIn(0.5); await g.wait(1.8);
          g.sfx('heartbeat'); g.shot('camR1', '@ortiz', { fov: 34 }); await g.wait(0.8);
          g.music('silence', { sec: 0 }); await g.say('rendija');
          o.walkTo(g.pt('ortizSfuera'), { wait: false }); f.walkTo(g.pt('ortizSfuera'), { wait: false }); await g.wait(1.2); b.walkTo(g.pt('ortizSfuera'), { wait: false }); await g.wait(3.5);
        });
        gone(g, 'ortiz', 'benitez', 'familiar'); g.door('susona').open(); m.follow(g.player, FOLLOW);
        g.objective('Sal cuando quieras', 'umbral');
        await g.reach('umbral', { r: 1.6 });
        g.music('hilo'); await g.say('despues');
      } },

    { id: 'calle3', at: 'umbral',
      setup(g) { gone(g, 'ortiz', 'benitez', 'familiar'); g.door('susona').open(); madeja(g, 'umbral'); menC(g); },
      async run(g) {
        g.music('sigilo'); g.objective('Sigue la calle hacia la puerta', 'bocaC');
        await g.reach('bocaC', { r: 2.6 });
        g.objective('Llega al portalito del final de la calle', 'bolsa');
        const talk = aside(g, 'susurro3');
        // the courtyard and the lane behind it come out past the doorway: that counts too
        await g.until(() => { const p = g.player.pos, q = g.pt('bolsa'); return Math.hypot(p.x - q.x, p.z - q.z) < 2.4 || g.world.inZone('patio', p); }, { label: 'end of C', timeout: g.bot ? 60 : 0, bot: () => { g.eng.game.hint ??= { type: 'reach', pos: g.pt('bolsa') }; } });
        g.eng.game.hint = null; await talk;
      } },

    { id: 'puerta', at: 'bolsa',
      setup(g) { gone(g, 'ortiz', 'benitez', 'fam2'); menD(g); madeja(g, 'bolsaMad'); },
      async run(g) {
        await g.cine(async () => { await g.say('mirapuerta'); });
        g.objective('Llega a la Puerta de Carmona. Cuando sopla, se quedan a oscuras', 'arco');
        const t0 = g.time, PERIOD = 17, BLOW = 6.5; let over = false;
        const gusts = g.until(() => { if (over) return true; const t = (g.time - t0) % PERIOD; wind(g, t > PERIOD - BLOW); return false; }, { timeout: 1e9, label: 'gusts' }).catch(() => {});
        await g.reach('arco', { r: 2 }); over = true; await gusts; wind(g, false);
      } },

    { id: 'aviso', at: 'arco',
      setup(g) { gone(g, 'familiar', 'fam3', 'fam4'); g.spawn('madeja', 'madeja', 'llaveMad'); },
      async run(g) {
        const m = g.actor('madeja'); g.music('piedra'); g.objective(null);
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('llaveMad'), { wait: false }); await g.walk('arco'); g.player.faceTo = Math.PI;
          await g.say('aviso');
          m.setPose('point'); g.sfx('key_jingle', 'mirKey'); await g.wait(0.7);
          g.release(); g.shot([47.6, 2.1, -43.4], [47, 3.4, -53], { fov: 52, move: [0, 0.05, -0.12] });
          g.door('carmona').close(); g.sfx('stone_move', 'mirKey'); g.shake(0.25); await g.wait(1.9); g.sfx('gate_slam', 'mirKey'); g.shake(0.5);
          await g.say('avisado'); g.music('st_shut'); g.sfx('bell_toll'); g.fx('seal', 'mirKey'); keyGone(g); m.setPose(null);
          g.flag('keys', 2); g.eng.game.hudCounts(); g.sfx('key_jingle', '@madeja'); g.toast('La llave de Carmona ya está en la argolla: dos de trece'); g.codex('puerta_carmona');
          await g.wait(1.6);
          // everyone within a mile has heard that
          const a = g.spawn('familiar', 'familiar', 'd3a', { seed: 6 }), b = g.spawn('fam3', 'familiar', 'd3b', { seed: 17 });
          a.walkTo(g.pt('fam1'), { speed: 4.6, wait: false }); b.walkTo(g.pt('fam2'), { speed: 4.6, wait: false }); g.sfx('alert', 'd3a'); m.face(0); g.player.faceTo = 0;
          g.shot([47.2, 1.9, -52.4], [46.6, 1.3, -44], { fov: 54 }); await g.wait(2.4);
          await g.say('quietas');
        });
      } },

    { id: 'lucero', at: 'espeL',
      setup(g) {
        g.door('carmona').close(); keyGone(g); g.spawn('madeja', 'madeja', 'madL', { pose: null });
        if (g.resuming) { g.spawn('familiar', 'familiar', 'fam1', { seed: 6 }); g.spawn('fam3', 'familiar', 'fam2', { seed: 17 }); }
      },
      async run(g) {
        g.music('juicio');
        const L = g.spawn('lucero', 'inquisidor', 'lucero0', { name: 'Fray Lucero' }), l1 = g.spawn('luz1', 'familiar', g.pt('lucero0').clone().add({ x: -1, y: 0, z: 1.2 }), { seed: 31 }), l2 = g.spawn('luz2', 'familiar', g.pt('lucero0').clone().add({ x: 1.2, y: 0, z: 1.4 }), { seed: 32 }), m = g.actor('madeja');
        await g.cine(async () => {
          m.walkTo(g.pt('madL'), { wait: false }); await g.walk('espeL'); g.player.faceTo = 0; m.face(0);
          g.shot('camLucero', '@lucero', { fov: 40 });
          l1.walkTo(g.pt('luz1'), { speed: 1.5, wait: false }); l2.walkTo(g.pt('luz2'), { speed: 1.5, wait: false }); await L.walkTo(g.pt('lucero'), { speed: 1.4 });
          for (const a of [L, l1, l2]) a.face(g.pt('espeL')); await g.wait(0.5);
          for (const id of ['luz1', 'luz2', 'familiar', 'fam3']) { const a = g.actor(id); a?.stop(); a?.face(L.pos); a?.setPose('hold'); } g.sfx('steel', '@lucero');      // the men stiffen
          g.release(); await g.say('lucero1'); for (const id of ['luz1', 'luz2']) g.actor(id)?.setPose(null); for (const id of ['familiar', 'fam3']) { const a = g.actor(id); a?.setPose(null); a?.walkTo(g.pt('d3b'), { wait: false }); }
          const talk = g.say('lucero2'), t0 = g.time, q = g.pt('lucVela');          // the ink walks him to the candle; when he gets there, it goes out
          g.until(() => { if (Math.hypot(L.pos.x - q.x, L.pos.z - q.z) > 0.8 && g.time - t0 < 6) return false; snuff(g, 0); g.shot([47.3, 1.8, -47.6], [44.9, 1.0, -50.2], { fov: 40 }); return true; }, { label: 'at the candle' }).catch(() => {}); await talk;
          g.release(); await g.say('lucero3'); L.walkTo(g.pt('lucVela2'), { speed: 1.2 }).then(() => snuff(g, 1), () => {}); await g.wait(0.6);
        });
        g.flag('cedula', true); if (!g.has('cédula provisional')) g.give('cédula provisional', 1, { quiet: true });
        g.toast('Cédula provisional: Esperanza Bravo, difunta en tránsito', { sec: 5 });
      } },

    { id: 'banos', at: 'espeL',
      setup(g) {
        gone(g, 'familiar', 'fam3'); snuffed(g, 0); snuffed(g, 1); g.door('banos').open(); g.spawn('lucero', 'inquisidor', 'lucero', { name: 'Fray Lucero' }); g.spawn('luz1', 'familiar', 'luz1', { seed: 31 }); g.spawn('luz2', 'familiar', 'luz2', { seed: 32 });
        g.despawn('giganta'); g.spawn('giganta', 'giganta', 'giganta2'); g.spawn('madeja', 'madeja', 'madL', { pose: null });
      },
      async run(g) {
        g.music('bed'); const m = g.actor('madeja'), G = g.actor('giganta'); m.follow(g.player, FOLLOW); G.follow(g.player, { dist: 3.4, speed: 4.4 });
        g.actor('lucero')?.face(g.pt('banos'));
        g.objective('Baja a los Baños', 'banos');
        await g.reach('banos', { r: 2 });
        await g.say('vamos');
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('banosFin'), { wait: false }); g.shot([64.35, 1.9, -40.4], [69.15, 1.3, -42.6], { fov: 44 });
          await g.wait(0.8); g.sfx('splash', 'banosFin'); const step = g.walk('banosFin'); await g.wait(1.6);
          // back at the gate, a light that stands and watches
          g.shot([43.6, 1.7, -50.6], '@lucero', { fov: 34, move: [0.05, 0, 0.03] }); await g.wait(2.6); await g.fadeOut(1.6); await step;
        });
      } },
  ],
};
