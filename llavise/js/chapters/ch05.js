// Chapter 5 — Los Baños. Water carries sound: wading is loud, the dry walks are quiet, and two grinders hunt by ear.
// The witness at her window, the candil that shows what is hidden, and a long way out while the vaults fill.
import * as THREE from 'three';
import { encuentro, inHand, onBody } from './encuentro.js';

const FOLLOW = { dist: 1.6, speed: 4.4 };
const _v = new THREE.Vector3();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const tick = (g, label, fn) => { g.until(() => { fn(); return false; }, { timeout: 1e9, label }).catch(() => {}); };
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const vieja = g => g.spawn('vieja', 'vieja', 'vieja', { name: 'La Vieja del Candil', fixed: true });

// ---------- the rules of this place ----------
/** Wading is heard however slowly it is done; a jar knocked over breaks and calls them. */
function water(g) {
  const w = g.world, pl = g.player, phys = g.eng.phys, t0 = g.time; w.wet = 0;
  tick(g, 'wading', () => { if (pl.speed > 0.4 && w.waterAt(pl.pos)) { pl.noise = Math.max(pl.noise, 5 + 2.5 * pl.speed); w.wet += 1 / 60; } });
  tick(g, 'jars', () => {
    if (g.time - t0 < 3) return;
    for (const h of [...phys.bodies]) { if (h.kind !== 'jar' || !h.alive) continue; const p = h.mesh.position; if (flat(p, pl.pos) > 14 || phys.velocityOf(h, _v).length() < 1.5) continue;
      const at = p.clone(); g.sfx('pot_smash', at); g.burst([at.x, at.y + 0.25, at.z], { n: 22, color: 0xa8623c, speed: 2.6, life: 0.7 }); w.root.remove(h.mesh); phys.remove(h); g.noise(at, 14); }
  });
}
/** What the candil shows: marks fade in while it burns near them. The hidden azulejo cannot be picked up in the dark. */
function hidden(g) {
  const w = g.world, pl = g.player, G = g.eng.game, tile = w.pickups.find(p => p.id === 'tile:candil'), ty = tile?.pos.y ?? 0, tl = tile && w.lamps.find(l => l.intensity === 0.35 && flat(l.pos, tile.pos) < 0.2);
  if (tl) { tl.intensity = 0; g.eng.gfx.setLamps(w.lamps); }
  tick(g, 'secrets', () => {
    for (const s of w.secrets) { const on = G.candilOn && Math.abs(s.pos.y - pl.pos.y) < 4 && flat(s.pos, pl.pos) < s.r; s.k += ((on ? 1 : 0) - s.k) * 0.06; s.mesh.visible = !s.gone && s.k > 0.01; s.mesh.material.opacity = s.k * (0.82 + 0.18 * Math.sin(g.time * 3 + s.pos.x)); }
    if (tile && !tile.taken) { const on = G.candilOn && flat(tile.pos, pl.pos) < 6; tile.mesh.visible = on; tile.pos.y = on ? ty : -99; }
  });
}
/** The rising water. One level for the cells, the long hall and the last hall; another under the Vieja's window. */
function flooding(g) {
  const w = g.world, F = w.handles.floods, pl = g.player, L = w.flood = { low: { y: -30, rate: 0, max: 2.2, of: [F.covachas, F.larga, F.ultima] }, sala: { y: -30, rate: 0, max: 2.7, of: [F.sala] } }; let last = g.time, failed = false;
  tick(g, 'flood', () => {
    const dt = g.time - last; last = g.time; if (g.eng.ui.modal === 'pause') return;
    for (const k in L) { const l = L[k]; if (l.y < -20) continue; l.y = Math.min(l.max, l.y + l.rate * dt); for (const s of l.of) { s.mesh.visible = l.y > -0.21; s.mesh.position.y = l.y; s.e.y = l.y; } }
    const R = g.eng.gfx.reflect; if (R && L.low.y > -0.21 && pl.pos.x > -4.2 && pl.pos.y < 3) R.y = L.low.y; else if (R) R.y = -0.22;
    if (!g.bot && !failed && L.low.y > -20 && pl.pos.x > -4 && L.low.y - pl.pos.y > 1.42 && pl.grounded) { failed = true; g.fail('El agua llega al techo antes que tú a la puerta.'); }
  });
}
const flood = (g, k, y, rate) => { const l = g.world.flood[k]; if (g.resuming || l.y < -20) l.y = y; l.rate = rate; };
const unveil = g => { const w = g.world; const k = w.handles.skin; k.visible = false; if (k.userData.solid) { w.phys.removeKinematic(k.userData.solid); k.userData.solid = null; } const s = w.secrets.find(x => x.id === 'puerta'); s.gone = true; };
const gone = (g, ...ids) => g.despawn(...ids);

// ---------- who else is down here ----------
const slab = (g, mat, [x, y, z]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), g.eng.M[mat]); o.castShadow = true; return o; };
/** Optional: doña María de Padilla in the pool, up to her shoulders, reading. */
function padilla(g) {
  if (g.actor('padilla')) return; g.spawn('padilla', 'folk', 'padAgua', { seed: 1280, sex: 'f', name: 'Doña María', fixed: true, pose: 'point' });
  const sheet = new THREE.Group(), leaf = slab(g, 'cal', [0.15, 0.21, 0.003]); leaf.position.y = 0.1; sheet.add(leaf); inHand(g, 'padilla', sheet, 0.04);
  encuentro(g, 'padilla', 'padilla', 'Hablar con la dama del agua', { stand: 'padEspe', face: 'padMira', from: 'padCam', to: 'padMira', fov: 38, r: 2.4, visit: 14 });
}
/** Optional, behind the locked door of the store: Itimad, treading her mud. */
function itimad(g) {
  if (g.actor('itimad')) return; g.spawn('itimad', 'folk', 'itiBarro', { seed: 1177, sex: 'f', name: 'Itimad', fixed: true });
  encuentro(g, 'itimad', 'itimad', 'Acercarse al barro', { stand: 'itiEspe', face: '@itimad', from: 'itiCam', to: 'itiMira', fov: 42, r: 2.4, visit: { r: 45, door: 'almacen', sec: 70 } });
}
/** The man who listens to the pipes: with him the chapter ends, and he says which way it goes on. */
function canero(g) {
  if (g.actor('canero')) return; g.spawn('canero', 'folk', 'canero', { seed: 15579, sex: 'm', name: 'El cañero', fixed: true, pose: 'listen' });
  const level = new THREE.Group(), glass = slab(g, 'hoja', [0.05, 0.022, 0.03]); level.add(slab(g, 'oro', [0.2, 0.045, 0.022]), glass); onBody(g, 'canero', level, [0, 1.27, 0.2]);
}
async function canos(g) {
  const m = g.actor('madeja'), c = g.actor('canero'), pl = g.player;
  g.shot('canosCam', 'canosMira', { fov: 40, move: [0.05, 0, 0.03] }); m.walkTo(g.pt('canosMad'), { wait: false }).then(() => m.face(c.pos), () => {});
  const there = g.walk('canosEspe', { r: 0.3 }).then(() => { pl.faceTo = Math.atan2(c.pos.x - pl.pos.x, c.pos.z - pl.pos.z); }); await g.say('canos'); await there; c.setPose('listen');
  g.shot('canosBCam', 'canosFin', { fov: 46 }); m.walkTo(g.pt('canosSal'), { wait: false }); await g.wait(0.5); g.walk('canosSal').catch(() => {}); await g.wait(1.6);
}

export default {
  title: 'Los Baños', sub: 'Debajo del Alcázar de Abajo · la víspera', district: 'banos', music: 'banos', start: 'start',
  caught: { amolao: '«Oída, vista y apuntá. Espérese usté ahí, prenda, que el farol ya viene.»', chiflo: 'Una escala mu triste. Y al final de la escala, un farol.' },

  setup(g) {
    water(g); hidden(g); flooding(g);
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); vieja(g);
    let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    // two people of different centuries, waiting for the baths to open
    const a = g.spawn('cayo', 'folk', 'cola1', { seed: 21, sex: 'm', name: 'Cayo', fixed: true }), b = g.spawn('blanca', 'folk', 'cola2', { seed: 34, sex: 'f', name: 'Doña Blanca', fixed: true }); a.face(b.pos); b.face(a.pos);
    g.thing('cola', 'cola1', 'Preguntar', () => g.say('cola'), { r: 2.6, once: true });
    if (g.world.handles.poster) g.thing('cartel', [4.2, 1.2, 30.4], 'Mirar el cartel', () => g.say('cartel'), { r: 2, once: true });
    if (g.world.handles.tape) g.thing('cinta', [-34.1, 1, -44], 'Mirar la cinta', () => g.say('cinta'), { r: 2.2, once: true });
    g.loop('drips', true, 'h1mid'); g.loop('water', true, [0, 0, -14]);
  },

  beats: [
    { id: 'llegada', at: 'start',
      setup(g) { madeja(g, [1.1, 2.52, 75.4]); },
      async run(g) {
        // down the real Calle Baños to the door, which shuts behind them
        const calle = g.door('calle'); calle.unlock(); calle.open(true); g.objective('Baja a los Baños', 'boca'); await g.reach('boca', { r: 1.8 }); g.objective(null);
        await g.cine(async () => { await g.fadeOut(0.4); const m = g.actor('madeja'); m.stop(); g.place('dentro'); m.teleport(g.pt([1.3, 0, 40.8])); calle.close(false); calle.lock(); g.fadeIn(0.5).catch(() => {}); g.shot([2.9, 1.7, 36.6], '@player', { fov: 42, move: [-0.05, 0, 0.03] }); await g.say('llegada'); g.codex('banos'); m.follow(g.player, FOLLOW); });
        g.objective('Entra en los Baños', 'h1in'); await g.reach('h1in', { r: 2.2 });
        await g.cine(async () => { await g.say('leccion'); });
        g.toast('C: andar despacito. En el agua se te oye siempre.', { sec: 7 });
        g.objective('Cruza la sala. Por lo seco, si puedes', 'h1out');
        const w = g.world, from = w.wet; let answered = false;
        const ears = g.until(() => { if (w.wet - from < 1.6) return done; answered = true; g.sfx('chiflo', 'rE'); return true; }, { timeout: 1e9, label: 'answer' }).then(() => { if (answered) return g.wait(1.6).then(() => aside(g, 'contesta')); }).catch(() => {}); let done = false;
        await g.reach('h1out', { r: 2.2 }); done = true; await ears; if (!answered) await aside(g, 'calladitas');
      } },

    { id: 'rotonda', at: 'rS',
      setup(g) { madeja(g, 'rS'); if (g.resuming) g.door('aljibe').open(true); },
      async run(g) {
        g.door('aljibe').open(true); g.music('sigilo'); g.objective(null); await g.reach('rS', { r: 2.6, marker: false });
        const a = g.spawn('amolao', 'amolao', 'qMesa', { name: 'Don Amolao', move: true }), c = g.spawn('chiflo', 'chiflo', [16, 0, -7], { name: 'El Chiflo', move: true }), m = g.actor('madeja');
        await g.cine(async () => { a.walkTo(g.pt('qIn'), { speed: 1, wait: false }); await g.say('alto'); });
        m.stop(); m.walkTo(g.pt([-8.1, 0, 0.3]), { speed: 2, wait: false });
        g.objective('Escóndete en lo oscuro y no hagas ruido', 'rHide'); g.codex('padilla');
        // they cross to the west door while they talk; anything they hear, they come for
        let over = false, heard = 0, warned = false; const pl = g.player, leg = async (who, off) => { for (const p of ['rNE', 'rNW', 'rW', 'aIn']) { const q = g.pt(p); await who.walkTo(new THREE.Vector3(q.x + off, q.y, q.z + off * 0.4), { speed: g.bot ? 2.6 : 1.25 }); } };
        const listen = g.until(() => { if (over) return true; if (g.bot) return false;
          const d = Math.min(flat(a.pos, pl.pos), flat(c.pos, pl.pos)); heard = Math.max(0, heard + (d < pl.noise * 1.5 || d < 3.4 ? 1 / 45 : -1 / 200)); g.ui.stealth(pl.light, Math.min(1, heard));
          if (heard > 0.45 && !warned) { warned = true; g.bark('@amolao', '¿Tú has oío eso, Chiflo?'); g.sfx('chiflo', '@chiflo'); }
          if (heard > 1.15) { over = true; g.fail('«Dice mi socio que por ahí va una con doscientas ganzúas encima.»'); } return false; }, { timeout: 1e9, label: 'listen' }).catch(() => {});
        const talk = aside(g, 'amolaos'); await Promise.all([leg(a, 0.4), g.wait(1.2).then(() => leg(c, -0.4)), g.bot ? g.reach('rHide', { marker: false }) : null]); over = true; await listen; await talk;
        gone(g, 'amolao', 'chiflo'); g.door('aljibe').close(false); g.door('aljibe').lock(); g.sfx('gate_slam', 'rW'); g.shake(0.15); await g.wait(1.2); m.follow(pl, FOLLOW);
        await g.say('orden');
        padilla(g); itimad(g);
        g.thing('mesa', [12.4, 0.8, -10.2], 'Mirar la mesa', () => g.say('mesa'), { once: true, r: 2.4 });
        g.music('bed'); g.objective('Pasa a la sala de poniente', 'aljibe'); await g.reach('rW', { r: 2.6 }); await g.say('candao');
        g.toast('En la galería de levante han estao los afiladores. Lo mismo se han dejao algo.', { sec: 5 });
        await g.through('aljibe');
      } },

    { id: 'aljibe', at: 'aIn',
      setup(g) {
        g.door('aljibe').open(); madeja(g, 'rW');
        g.enemy('amolao', 'amolao', 'aMid', { name: 'Don Amolao', route: ['aS', 'aMid', 'aN', 'aMid'], hear: 1.35, sight: 6, run: 5, wait: 3.2, speed: 1.3 });
        g.enemy('chiflo', 'chiflo', 'aSW', { name: 'El Chiflo', route: ['aNW', 'aW', 'aSW', 'aS', 'aSW', 'aW'], hear: 1.8, sight: 4.5, run: 5, wait: 2.6, speed: 1.25 });
      },
      async run(g) {
        g.music('sigilo'); await g.say('aljibe');
        g.objective('Cruza el aljibe sin que te oigan', 'aOut'); g.toast('F: tirar una naranja. Donde caiga, irán.', { sec: 5 });
        // he plays a phrase now and then: that is how to know where they are
        let over = false, t = g.time + 6; tick(g, 'flute', () => { if (over || g.time < t) return; t = g.time + 13; const c = g.actor('chiflo'); if (c && c.state === 'patrol') g.sfx('chiflo', '@chiflo'); });
        await g.reach('aOut', { r: 1.9 }); over = true;
      } },

    { id: 'cantaros', at: 'gIn',
      setup(g) { gone(g, 'amolao', 'chiflo'); g.enemy('chiflo', 'chiflo', 'gChiflo', { name: 'El Chiflo', hear: 1.8, sight: 5, fov: 95, run: 5, sweep: 0.5 }); madeja(g, 'gIn'); },
      async run(g) {
        g.calm(); await g.cine(async () => { await g.say('cantaros'); });
        g.objective('Pasa la puerta del fondo. No toques los cántaros', 'gEnd');
        const t0 = g.time; let hinted = false;
        tick(g, 'lure hint', () => { if (!hinted && g.time - t0 > 35 && g.player.pos.x < -37) { hinted = true; g.toast('Una naranja a la otra punta, y pasas mientras va.', { sec: 5 }); } });
        await g.reach('hIn', { r: 2 });
      } },

    { id: 'vieja', at: 'hIn',
      setup(g) { gone(g, 'chiflo'); madeja(g, 'hIn'); },
      async run(g) {
        g.music('hilo'); const m = g.actor('madeja'), V = g.actor('vieja'), G = g.eng.game; V.face(g.pt('hIn'));
        await g.cine(async () => { await g.say('ventana'); });
        g.objective('Sube a la casa de la ventana', 'hStair'); await g.reach('hStair', { r: 1.8 }); g.setGoal?.(null); g.objective('Sube a la casa de la ventana', 'vDoor'); await g.reach('vDoor', { r: 1.4 });
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('vMadeja'), { wait: false }); await g.walk('vEspe'); g.player.faceTo = Math.atan2(-1.8, 0.5); V.face(g.pt('vEspe')); m.face(V.pos); g.shot('vCam', '@vieja', { fov: 34, move: [-0.03, 0, 0.03] });
          g.sfx('candil_on'); await g.say('vieja1'); g.release(); await g.say('rey'); g.codex('candilejo');
          V.setPose('hold'); await g.say('candil'); V.setPose(null);
        });
        g.flag('candil', true); if (!g.has('candil')) g.give('candil', 1, { name: 'El candil de la Vieja' }); G.hudCounts();
        g.objective('Enciende el candil (Q) y acércate a la paré de la mesa', 'vRey');
        await g.until(() => G.candilOn && flat(g.player.pos, g.pt('vRey')) < 3, { label: 'king', bot: () => { G.candilOn = true; G.hint ??= { type: 'reach', pos: g.pt('vRey') }; } }); G.hint = null; g.objective(null);
        g.sfx('wish', 'vRey', { vol: 0.5 }); g.hold(true); g.shot([-8.0, 5.1, -37.2], [-9.6, 5.6, -33.1], { fov: 44, move: [-0.05, 0, 0.05] }); await g.wait(2.6); g.release(); await g.say('encendio'); g.music('st_reveal');
        await g.cine(async () => {
          g.music('bed'); m.walkTo(g.pt('vMadeja'), { wait: false }); await g.walk('vEspe'); g.player.faceTo = Math.atan2(-1.8, 0.5); m.face(V.pos); g.shot('vCam', '@vieja', { fov: 32, move: [-0.03, 0, 0.02] });
          await g.say('testigo'); m.setPose(null); g.music('hilo'); await g.say('mitades');
        });
      } },

    { id: 'crecida', at: 'vEspe',
      setup(g) { madeja(g, 'vMadeja'); if (g.resuming) g.flag('candil', true); },
      async run(g) {
        const w = g.world, G = g.eng.game, V = g.actor('vieja'), m = g.actor('madeja'); g.music('afiladores'); m.stop();
        const a = g.spawn('amolao', 'amolao', 'hGrind', { name: 'Don Amolao', move: true }), c = g.spawn('chiflo', 'chiflo', 'hGrind2', { name: 'El Chiflo', move: true }); a.face(g.pt('hLook')); c.face(g.pt('hLook')); V.face(g.pt('hGrind'));
        await g.cine(async () => { await g.say('vienen'); flood(g, 'sala', -0.22, 0.05); g.loop('river', true, 'hLook'); g.shot([-15.2, 5.4, -33.4], [-30, -0.4, -41], { fov: 58, move: [0, 0.02, 0] }); g.sfx('rush', 'hLook'); g.shake(0.3); await g.wait(2.8); g.release(); await g.say('salia'); });
        gone(g, 'amolao', 'chiflo'); m.follow(g.player, FOLLOW);
        g.objective('Busca la otra puerta con el candil (Q)', null);
        const door = g.pt('oculta'), t0 = g.time; let marked = false;
        await g.until(() => { if (!marked && g.time - t0 > 30) { marked = true; g.objective('Alumbra la paré de levante con el candil (Q)', 'vWall'); } return G.candilOn && flat(g.player.pos, door) < 3.4; }, { label: 'door', bot: () => { G.candilOn = true; G.hint ??= { type: 'reach', pos: g.pt('vWall') }; } }); G.hint = null; g.objective(null);
        await g.wait(1.1); await g.say('puertavista');
        g.sfx('stone_move', 'oculta'); unveil(g); for (let i = 0; i < 4; i++) g.burst([-4.8, 4 + i * 0.6, -38 + (i % 2 ? 0.6 : -0.6)], { n: 26, color: 0xe8e2d4, speed: 1.6, life: 1.2 }); g.shake(0.15); await g.wait(0.5); g.door('oculta').open(false);
        flood(g, 'low', -0.3, 0.0095);
        g.objective('Sigue la madeja. La cruz engaña'); const p = g.player.pos;
        await g.reach('c1', { r: 1.8, marker: false }); aside(g, 'marcas'); const t1 = g.time; let crossed = false, late = false;
        tick(g, 'crosses', () => { if (!crossed && (p.x > 12.4 && p.z < -34.2 && p.x < 18.6 || p.x > 4.8 && p.x < 11.6 && p.z < -43)) { crossed = true; aside(g, 'cruz'); } if (!late && g.time - t1 > 55 && p.x < 11.5) { late = true; g.toast('La flecha de la madeja dice pa dónde. Enciende el candil (Q) cerca de la paré.', { sec: 5 }); } });
        await g.reach('c2', { r: 2.4, marker: false }); aside(g, 'marcabien'); await g.reach('c3', { r: 2.2, marker: false });
      } },

    { id: 'esclusas', at: 'c3',
      setup(g) { unveil(g); g.door('oculta').open(); madeja(g, 'c3'); flood(g, 'low', 0.25, 0.0075); },
      async run(g) {
        const m = g.actor('madeja'), d2 = g.door('s2'); g.loop('river', true, 'c2'); g.objective('Pasa la compuerta y suelta la rueda', 'l1');
        await g.reach('l1', { r: 2.4 }); aside(g, 'rueda1'); await g.use('s1rueda', { at: 's1wheel', label: 'Soltar la rueda', r: 2.4 });
        m.stop(); m.face(g.pt('s1')); g.door('s1').close(false); g.sfx('stone_move', 's1'); await g.wait(1.0); g.shake(0.3); m.follow(g.player, FOLLOW); const talk = aside(g, 'golpe');
        flood(g, 'low', 0.25, 0.006); g.objective('Cruza la sala larga', 'l2'); await g.reach('l2', { r: 2.6 }); await talk; aside(g, 'firmada');
        g.objective('Sal por la otra compuerta', 's2lock'); await g.reach('s2lock', { r: 1.7 }); await g.say('candao2');
        let ok = false; while (!ok) { g.player.setPose('kneel'); ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'El candao de la cadena', time: 50, id: 'ch05/cadena' }); g.player.setPose(null); if (!ok) { g.toast('El agua sube. Otra vez.'); await g.wait(0.6); } }
        g.sfx('lock_open', 's2lock'); d2.open(false); g.sfx('stone_move', 's2lock'); await g.say('suelta2');
        g.objective('¡Pasa!', 'u1'); await g.reach('u1', { r: 2.2 });
      } },

    { id: 'carrera', at: 'u1',
      setup(g) { g.door('s1').close(); g.door('s2').open(); madeja(g, 'u1'); flood(g, 'low', 0.4, 0.007); g.spawn('giganta', 'giganta', 'gigante', { name: 'La Giganta', fixed: true, pose: 'hold' }); },
      async run(g) {
        const m = g.actor('madeja'), d = g.world.doors.s2, pl = g.player; g.music('afiladores');
        await g.cine(async () => {
          m.stop(); await Promise.race([m.walkTo(g.pt('s2wheel'), { speed: 3 }), g.wait(2.5)]); m.face(g.pt('s2lock')); g.shot([58.8, 1.9, -17.6], [56, 1.3, -22.6], { fov: 48 });
          const talk = g.say('avise'); await g.wait(0.9); d.target = 0.34; g.sfx('stone_move', 's2lock'); g.shake(0.35); await talk; g.music('st_shut');
        });
        const foe = { hear: 2, sight: 12, run: 3.3, speed: 1.6, catchR: 0.95 }, E = [g.enemy('amolao', 'amolao', [55.6, 0, -25.6], { name: 'Don Amolao', ...foe }), g.enemy('chiflo', 'chiflo', [57, 0, -26.4], { name: 'El Chiflo', ...foe, run: 3 })];
        m.follow(pl, { dist: 1.2, speed: 5 }); let over = false; const t0 = g.time;
        tick(g, 'pursuit', () => { if (over || g.time - t0 < 1.5) return; for (const e of E) { if (e.fsm.in('stunned')) continue; e.last = pl.pos.clone(); e.aware = 1; if (!e.fsm.in('chase') && !e.fsm.in('caught')) e.fsm.changeTo('chase'); } });
        g.objective('¡Corre! ¡A la escalera del fondo!', 'u2'); const talk = aside(g, 'correr');
        await g.reach('u2', { r: 2.4 }); g.objective('¡Arriba!', 'eFoot'); await g.reach('eFoot', { r: 2.6 }); over = true; g.safe(true); await talk;
      } },

    { id: 'giganta', at: 'eFoot',
      setup(g) { gone(g, 'amolao', 'chiflo'); g.door('s2').open(); madeja(g, 'eFoot'); flood(g, 'low', 0.7, 0.01); g.spawn('giganta', 'giganta', 'gigante', { name: 'La Giganta', fixed: true, pose: 'hold' }); canero(g); },
      async run(g) {
        const m = g.actor('madeja'), B = g.actor('giganta'), pl = g.player; g.safe(false);
        g.objective('Sube hasta la Giganta', 'eTop'); await g.reach('eTop', { r: 2.4 });
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt([57.6, 4.32, 15.2]), { wait: false }); pl.faceTo = Math.atan2(B.pos.x - pl.pos.x, B.pos.z - pl.pos.z); await g.say('giganta');
          g.shot([59.2, 6.2, 23.6], [56, 5.4, 16], { fov: 50 }); m.walkTo(g.pt([58, 4.32, 22.4]), { speed: 3, wait: false }); await g.walk('eIn', { run: true });
          const a = g.spawn('amolao', 'amolao', 'eFoot', { name: 'Don Amolao', move: true }), c = g.spawn('chiflo', 'chiflo', [57.4, 0, 4.4], { name: 'El Chiflo', move: true }); a.walkTo(g.pt([56.8, 4.32, 14.8]), { speed: 2.6, wait: false }); c.walkTo(g.pt([58, 4.32, 14.6]), { speed: 2.6, wait: false }); await g.wait(1.2);
          await g.say('suelta');
          B.setPose(null); await g.fadeOut(0.12); B.teleport(g.pt('gigante2')); pl.faceTo = Math.PI; m.face(Math.PI); g.shot([56.6, 5.7, 24.6], [56.2, 5.9, 18.6], { fov: 52 }); await g.fadeIn(0.12);
          g.door('giganta').close(false); g.sfx('stone_move', 'gigante'); await g.wait(0.9); g.sfx('gate_slam', 'gigante'); g.shake(0.6); g.burst([56.2, 4.5, 19.2], { n: 40, color: 0x9a9488, speed: 3, life: 0.9 });
          gone(g, 'amolao', 'chiflo'); g.world.flood.low.rate = 0; g.sfx('wind_gust', 'gigante2'); g.music('bed'); await g.wait(1.6);
          await g.walk('eEnd'); pl.faceTo = g.pt('eEnd').yaw; m.face(pl.pos); B.face(Math.PI / 2); g.release(); await g.say('despues');
          await canos(g); await g.fadeOut(1.4);
        });
      } },
  ],
};
