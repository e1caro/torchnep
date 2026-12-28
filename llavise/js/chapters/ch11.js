// Chapter 11 — La Cadena. The city is gathered in three errands (a picket, a blackout, a tune), the oldest lock in
// Seville is opened in four stages while the Office comes along the mole, the river runs, the Cuélebre goes home,
// and the two grinders are hunted in the rain with a sword that does not cut.
import * as THREE from 'three';

const FOLLOW = { dist: 1.7, speed: 4.6 }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const tick = (g, label, fn) => { g.until(() => { fn(); return false; }, { timeout: 1e9, label }).catch(() => {}); };
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const gone = (g, ...ids) => g.despawn(...ids);
const has = (g, f) => !!g.flag(f);
/** Put someone at a named or given place with a facing (degrees), also in the middle of play. */
const stand = (g, id, kind, [x, z, yaw = 0, y = 0], o = {}) => { const p = V(x, y, z); p.yaw = yaw * Math.PI / 180; return g.spawn(id, kind, p, { fixed: true, move: true, ...o }); };
const note = [12, 9, 7, 4, 0].map(s => Math.pow(2, s / 12));

// ---------- who stands where ----------
const NAMES = { tieso: 'El Tieso', remedios: 'La Remedios', nino: 'El Niño de las Monedas', seno: 'La Seño' };
const PICKET = { chairs: { remedios: [31.6, 32.3, 170], nino: [33.4, 32.9, 180], tieso: [35.4, 33.1, 180], seno: [37.6, 32.7, 190] }, posts: { remedios: [31.6, 32.3, 170], nino: [29.4, 18.7, 0, 0.05], tieso: [36, 39.6, 180], seno: [34.4, 1.2, 0] }, quay: { remedios: [13.6, 5.2, 90], nino: [12.6, 7.0, 90], tieso: [14.6, 7.4, 100], seno: [17.4, 7.6, 150] } };
const picket = (g, where) => { for (const id in NAMES) stand(g, id, id === 'tieso' ? 'tieso' : 'mendigo', PICKET[where][id], { name: NAMES[id], pose: where === 'chairs' ? 'sit' : null }); };
/** The crowd of every century, at the root of the mole. The two old debts come only if they are owed. */
function crowd(g) {
  stand(g, 'publio', 'folk', [15.4, 3.9, 60], { seed: 21, sex: 'm', name: 'Publio' }); stand(g, 'yoni', 'folk', [16.8, 3.2, 40], { seed: 88, sex: 'm', name: 'El Yoni' }); stand(g, 'colas', 'folk', [18.4, 2.4, 20], { seed: 47, sex: 'm', name: 'Colás' }); stand(g, 'anselmo', 'folk', [13.4, 3.0, 70], { seed: 64, sex: 'm', name: 'Don Anselmo' });
  stand(g, 'rocio', 'folk', [11.4, 4.4, 80], { seed: 34, sex: 'f', name: 'Rocío' }); gone(g, 'lagarto'); stand(g, 'lagarto', 'lagarto', [12, 2.4, 80], { name: 'El Lagarto' });
  if (has(g, 'c11_giganta')) stand(g, 'giganta', 'giganta', [9.6, 6.2, 90], { name: 'La Giganta' }); if (has(g, 'c11_mateo')) stand(g, 'mateo', 'mateo', [19.6, 6.4, 180], { name: 'Mateo' });
}
/** The Lagarto thinks best upside down, from a beam of the nave. */
function hang(g) {
  const a = stand(g, 'lagarto', 'lagarto', [-23.4, 30.8, -90], { name: 'El Lagarto' }), up = 3.75;
  a.o.lift = up; a.vis.y = up; a.solid = false; Object.defineProperty(a, 'head', { configurable: true, get() { return V(this.vis.x, up - this.height * 0.88, this.vis.z); } });
  tick(g, 'hang', () => { if (g.actor('lagarto') === a) a.char.root.rotation.z = Math.PI + Math.sin(g.time * 0.9) * 0.05; });
}
const benched = g => { stand(g, 'ortiz', 'familiar', [35.2, -14.7, 0, 0.0], { name: 'Alguacil Ortiz', seed: 11, char: { rank: 'alguacil' }, pose: 'sit' }); stand(g, 'benitez', 'familiar', [31, -13.6, -90], { name: 'Familiar Benítez', seed: 4 }); g.door('pantalan').close(); };
const dimJueves = g => g.world.handles.dark(/^n/);
const FOE = { sight: 10, fov: 95, run: 4.9, speed: 1.5, wait: 2, leash: 30 };

/** Play the lock until it gives. Each stage is remembered, so being caught later does not undo it. */
async function lock(g, n, o, again) {
  if (g.flag('c11_lock') >= n) return; const pl = g.player; let ok = false;
  g.objective(o.title, 'torno'); await g.reach('torno', { r: 1.5, marker: false }); g.objective(null);
  while (!ok) { pl.faceTo = -Math.PI / 2; pl.setPose('kneel'); ok = await g.lockpick({ notes: true, id: 'ch11/' + n, ...o }); pl.setPose(null); if (!ok) { g.sfx('pin_fail', 'cerrojo'); if (again) await aside(g, again); else { g.toast('Otra vez. Oye los pitones: cuando la nota queda limpia, ahí es.'); await g.wait(0.8); } } }
  pl.faceTo = null; g.flag('c11_lock', n); g.sfx('lock_open', 'cerrojo'); g.shake(0.12);
}
/** Watch it stand and wait for whichever thing the player uses. things: { key: { at, label, ok?, no? } }. pick(): the key the test player goes for. */
async function useOne(g, things, { pick = null, r = 2.2, label = 'choose' } = {}) {
  const G = g.eng.game, its = {}; let got = null;
  for (const k in things) { const t = things[k]; its[k] = g.thing('u_' + k, t.at, t.label, () => { if (t.ok && !t.ok()) { g.toast(t.no ?? 'Todavía no.', { sec: 2.2 }); return; } got = k; }, { r }); if (t.mark !== false) g.ui.marker('u_' + k, () => its[k].pos.clone().setY(its[k].pos.y + 1.2), { label: t.label, kind: 'item' }); }
  try { return await g.until(() => got, { label, timeout: g.bot ? 240 : 0, bot: () => { const k = pick ? pick() : Object.keys(things)[0]; if (k == null) { G.hint = null; return; } if (G.hint?.it !== its[k]) G.hint = { type: 'use', pos: its[k].pos, it: its[k] }; } }).then(() => got); }
  finally { G.hint = null; for (const k in its) { its[k].enabled = false; g.ui.marker('u_' + k, null); const i = g.world.interactables.indexOf(its[k]); if (i >= 0) g.world.interactables.splice(i, 1); } }
}

// ---------- the three errands ----------
const ERRANDS = {
  porteros: { at: 'silletas', label: 'Los que piden', async run(g) {
    await g.cine(async () => { await g.walk('silletas'); g.player.faceTo = Math.PI; await g.say('porteros'); await g.fadeOut(0.4); picket(g, 'posts'); await g.fadeIn(0.5); g.shot([33, 1.9, 34.4], '@tieso', { fov: 42 }); g.sfx('gate_slam', 'postigo', { vol: 0.5 }); await g.wait(2); });
    g.codex('piquete'); g.codex('postigo_aceite');
  } },
  jueves: { at: 'lagarto', label: 'Los que venden', async run(g) {
    const H = g.world.handles, L = [...Array(7)].map((_, i) => H.lamps['n' + i]), G = g.eng.game, pl = g.player;
    if (!g.flag('c11_oido')) { await g.cine(async () => { await g.say('jueves'); }); g.flag('c11_oido', true); }
    for (let round = 0; ; round++) {
      for (const l of L) l.set(true); const T = 34 + round * 8, t0 = g.time, its = L.map((l, i) => { const it = g.thing('farol' + i, V(l.at.x, 1.2, l.at.z), 'Apagar', () => { l.set(false); it.enabled = false; g.sfx('candil_off', it.pos); g.burst([l.at.x, l.at.y, l.at.z], { n: 8, color: 0x8a8a90, speed: 0.8, life: 0.9, gravity: -1 }); }, { r: 2.3 }); g.ui.marker('f' + i, () => l.on ? l.at : null, { kind: 'item' }); return it; });
      const talk = aside(g, 'jueves_corre'); let shown = -1;
      const won = await g.until(() => { const left = L.filter(l => l.on).length, s = Math.max(0, Math.ceil(T - (g.time - t0))); if (s !== shown || left !== g.world.left) { shown = s; g.world.left = left; g.ui.objective(`Apaga los faroles de las Atarazanas: quedan ${left} · ${s} s`); } return !left ? 'won' : s <= 0 && !g.bot ? 'late' : false; }, { label: 'lamps', timeout: 200, bot: () => { const it = its.find((x, i) => L[i].on); if (it && G.hint?.it !== it) G.hint = { type: 'use', pos: it.pos, it }; } });
      G.hint = null; its.forEach((it, i) => { it.enabled = false; g.ui.marker('f' + i, null); }); await talk; const all = L.every(l => !l.on); if (all) break;
      g.toast('La pareja asoma y ve luz. El Lagarto la entretiene. Otra vez.', { sec: 4 }); await g.wait(2.5);
    }
    // the patrol walks through a market that is not there
    g.music('sigilo'); g.objective('Quédate en lo oscuro, quieta', 'escuro'); const lag = g.actor('lagarto'); lag?.hide(true); gone(g, 'rocio');
    const E = { ...FOE, sight: 8, route: [[-12, 0, 31], [4, 0, 29.2], [19.4, 0, 31.4]].map(p => V(...p)), wait: 1.2, speed: 1.9 };
    const o = g.enemy('ortiz', 'familiar', [-30, 0, 30.8], { ...E, name: 'Alguacil Ortiz', seed: 11, char: { rank: 'alguacil' } }), b = g.enemy('benitez', 'familiar', [-31.6, 0, 32.2], { ...E, name: 'Familiar Benítez', seed: 4 });
    const talk = aside(g, 'jueves_ronda'); if (g.bot) await g.reach('escuro', { marker: false });
    await g.until(() => o.pos.x > 17 && b.pos.x > 15 && !o.fsm.in('chase') && !b.fsm.in('chase'), { label: 'patrol passes', timeout: 90 }); gone(g, 'ortiz', 'benitez'); await talk;
    lag?.hide(false); stand(g, 'rocio', 'folk', [-20.6, 32.2, -90], { seed: 34, sex: 'f', name: 'Rocío' }); g.objective(null);
    await g.cine(async () => { await g.fadeOut(0.3); g.place([-25.4, 0, 31], Math.PI / 2); await g.fadeIn(0.4); const s = g.say('jueves_fin'); g.wait(1.4).then(() => { for (const k of ['y0', 'y1', 'y2', 'y3']) g.wait(0.5 * (+k[1])).then(() => { H.lamps[k].set(false); g.sfx('candil_off'); }); }).catch(() => {}); await s; }); g.codex('atarazanas');
  } },
  maese: { at: 'maese', label: 'El muro que suena', async run(g) {
    const H = g.world.handles, G = g.eng.game; await g.cine(async () => { await g.say('maese'); });
    for (const seq of [[0, 2, 1], [3, 1, 4, 0]]) {
      let i = 0, hits = [], miss = 0;
      const sing = async () => { g.hold(true); g.shot('camMaese', 'mirMaese', { fov: 52 }); await g.wait(0.5); for (const k of seq) { H.note(k); g.sfx('organ_note', 'tubo' + k, { pitch: note[k] }); await g.wait(0.85 + Math.min(0.5, miss * 0.15)); } g.release(); g.hold(false); };
      const its = H.pipes.map((p, k) => g.thing('grifo' + k, V(p.at[0], 0.6, p.at[1]), 'Abrir el grifo', () => { if (i > 0 && k === seq[i - 1] || hits.length) return; hits.push(k); H.note(k); H.pipes[k].turn += Math.PI / 2; g.sfx('organ_note', 'tubo' + k, { pitch: note[k] }); }, { r: 1.5 })), re = g.thing('otravez', 'maese', 'Oírlo otra vez', () => { hits.push(-1); }, { r: 1.4 });
      await sing(); g.objective('Abre los grifos en el orden de Maese Pérez');
      while (i < seq.length) {
        await g.until(() => hits.length, { label: 'pipes', timeout: g.bot ? 240 : 0, bot: () => { const it = its[seq[i]]; if (G.hint?.it !== it) G.hint = { type: 'use', pos: it.pos, it }; } }); G.hint = null; const k = hits.shift();
        if (k === seq[i]) i++; else { i = 0; if (k >= 0) { miss++; g.sfx('organ_wrong', 'tubo' + k); await aside(g, 'maese_mal'); } hits = []; await sing(); }
      }
      for (const it of [...its, re]) it.enabled = false; await g.wait(0.7); if (seq.length === 3) await aside(g, 'maese_otra');
    }
    g.objective(null); await g.cine(async () => { g.shot('camMaese', 'mirMaese', { fov: 50 }); await g.say('maese_fin'); }); g.loop('organ_wind', true, 'maese');
  } },
};

export default {
  title: 'La Cadena', sub: 'El Arenal de Abajo · la víspera', district: 'arenal', music: 'arenal', start: 'start',
  caught: { familiar: '«Detenía por abrir. Agravante: con público.»', amolao: '«¡Parte cursao, señora! ¡Con dos testigos y un chiflo!»', chiflo: 'Una nota. Mu larga. Y luego na.', fall: 'El río estaba más frío que tú.' },

  setup(g) {
    const w = g.world, H = w.handles, F = g.eng.game.state.flags, pl = g.player; let last = g.time;
    if ((F.keys ?? 0) < 12) g.flag('keys', 12); if (!F.by_ear) g.flag('by_ear', true); if (!F.wish) g.flag('wish', 'none'); if (!F.candil) g.flag('candil', true);
    g.flag('c11_giganta', F.giganta_debt === 'owed'); g.flag('c11_mateo', !!F.freed_mateo); g.flag('c11_ortiz', !!F.mercy_ortiz); g.flag('c11_rage', F.madeja_rage === 'held'); g.eng.game.hudCounts();
    H.arm(); H.river.set(0); H.column.set(0.27); H.column.alarm = false;
    const k = g.spawn('cabeza', 'cabeza', 'real', { fixed: true, name: 'La Cabeza del rey don Pedro' }), pt = w.points; k.solid = false;
    tick(g, 'arenal', () => {
      const dt = Math.min(0.1, Math.max(0, g.time - last)); last = g.time; H.tick(dt, g.eng.gfx.camera.position);
      const h = H.column.head, y = H.column.yaw; k.pos.copy(h); k.vis.copy(h); k.yaw = y; k.char.root.position.copy(h); k.char.root.rotation.y = y;
      pt.camRey.set(h.x + 1.7 * Math.sin(y) + 3.4 * Math.cos(y), h.y + 1.1, h.z + 1.7 * Math.cos(y) + 3.4 * Math.abs(Math.sin(y))); pt.camReal2.copy(pt.camRey);
      if (w.waterAt?.(pl.pos) && pl.pos.y < -1.9 && !w.wetT) { w.wetT = true; g.sfx('splash', '@player'); g.toast('Del río te saca un ahogao mu educao.', { sec: 3 }); g.fadeOut(0.25).then(() => { const e = pl.pos.z < -6 ? 'mSur' : 'noray'; g.place(e); w.wetT = false; return g.fadeIn(0.4); }).catch(() => {}); }
    });
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    picket(g, 'chairs'); hang(g); stand(g, 'rocio', 'folk', [-20.6, 32.2, -90], { seed: 34, sex: 'f', name: 'Rocío' });
    g.loop('organ_wind', true, 'maese'); g.loop('drips', true, 'muelle');
  },

  beats: [
    { id: 'llegada', at: 'start',
      setup(g) { madeja(g, [-32.8, 0, 56.7]); },
      async run(g) {
        await g.cine(async () => { g.shot([-32.2, 1.6, 52.3], '@player', { fov: 42, move: [-0.05, 0, 0.03] }); await g.say('llegada'); g.codex('arenal'); });
        g.objective('Busca el río', 'vista'); await g.reach('vista', { r: 3 }); await g.reach([-33, 0, 4.5], { r: 3 });
        await g.cine(async () => { g.world.handles.column.go(0.36, 0.006); await g.say('vista'); });
      } },

    { id: 'ciudad', at: 'vista',
      setup(g) { madeja(g, 'vista'); g.world.handles.column.set(0.34); if (has(g, 'c11_porteros')) picket(g, 'posts'); if (has(g, 'c11_jueves')) g.world.handles.dark(/^[ny]/); },
      async run(g) {
        const G = g.eng.game, ui = g.ui, col = g.world.handles.column; g.music('mendigos');
        for (;;) {
          const left = Object.keys(ERRANDS).filter(k => !g.flag('c11_' + k)); if (!left.length) break;
          g.objective(left.length === 3 ? 'Junta a la ciudá: los que piden, los que venden y el muro que suena' : `Junta a la ciudá: ${left.map(k => ERRANDS[k].label.toLowerCase()).join(' y ')}`);
          for (const k of left) { const p = g.pt(ERRANDS[k].at); ui.marker('e_' + k, () => V(p.x, p.y + 2, p.z), { label: ERRANDS[k].label }); }
          let k = null; const h = { type: 'reach', pos: g.pt(ERRANDS[left[0]].at) };
          await g.until(() => { k = left.find(q => flat(g.player.pos, g.pt(ERRANDS[q].at)) < 3.4); return !!k; }, { label: 'errand', timeout: g.bot ? 600 : 0, bot: () => { if (G.hint !== h) G.hint = h; } }); G.hint = null;
          for (const q of left) ui.marker('e_' + q, null); g.objective(null); await ERRANDS[k].run(g); g.flag('c11_' + k, true); G.save(); g.music('mendigos');
          col.go(0.34 + 0.05 * (4 - left.length), 0.006); if (left.length === 3) aside(g, 'dos_mas'); else if (left.length === 2) aside(g, 'uno_mas');
        }
      } },

    { id: 'orilla', at: 'gente',
      setup(g) { const H = g.world.handles; H.dark(/^[ny]/); if (g.resuming) { picket(g, 'quay'); H.column.set(0.5); } madeja(g, 'gente'); },
      async run(g) {
        g.music('bed'); const debts = has(g, 'c11_giganta') || has(g, 'c11_mateo');
        g.objective('Ve al muelle de la cadena', 'gente'); await g.until(() => flat(g.player.pos, g.pt('gente')) < 9, { label: 'quay', timeout: g.bot ? 200 : 0, bot: () => { g.eng.game.hint ??= { type: 'reach', pos: g.pt('gente') }; } }); g.eng.game.hint = null; g.objective(null);
        await g.cine(async () => {
          await g.fadeOut(0.5); picket(g, 'quay'); crowd(g); for (const id of ['giganta', 'mateo']) g.actor(id)?.hide(true); g.place([19.4, 0, 4.4], -Math.PI / 2); const m = g.actor('madeja'); m.stop(); m.teleport(V(20.2, 0, 5.8), -Math.PI / 2); await g.fadeIn(0.6);
          g.music('titulo'); await g.say('gente');
          if (has(g, 'c11_giganta')) { await g.fadeOut(0.2); g.actor('giganta').hide(false); await g.fadeIn(0.3); g.shot([16.4, 2.2, 9.6], [9.8, 1.5, 6.2], { fov: 54 }); await g.say('giganta_entra'); g.release(); }
          if (has(g, 'c11_mateo')) { g.actor('mateo').hide(false); await g.say('mateo_entra'); } if (!debts) await g.say('nadie_mas');
          await g.say('reparto');
        });
        picket(g, 'posts'); g.actor('madeja').follow(g.player, FOLLOW); g.codex('cadena');
      } },

    { id: 'campana', at: 'boca0',
      setup(g) { if (g.resuming) { crowd(g); picket(g, 'posts'); } madeja(g, [21.4, 0, -0.6]); g.world.handles.column.set(0.55); },
      async run(g) {
        const w = g.world, G = g.eng.game, m = g.actor('madeja'), pl = g.player; g.objective('Métete en la casa del torno', 'puertaCasa'); await g.reach('puertaCasa', { r: 2 });
        m.stop(); m.walkTo(g.pt('casaM'), { wait: false });
        if (!g.flag('c11_lock')) await g.cine(async () => { g.objective(null); await g.walk('casa'); await g.walk('torno'); pl.faceTo = -Math.PI / 2; g.shot([25.6, 2.3, -31.6], 'cerrojo', { fov: 50, move: [-0.03, 0, 0] }); await g.say('torno'); });
        await lock(g, 1, { pins: 3, kind: 'hierro', title: 'El candao de la Exposición', time: 60 });
        const EYES = { ...FOE, sight: 9, speed: 1.35, wait: 3.5, route: ['mMedio', 'mSur'] }, o = g.enemy('ortiz', 'familiar', 'mSur', { ...EYES, name: 'Alguacil Ortiz', seed: 11, char: { rank: 'alguacil' } }), b = g.enemy('benitez', 'familiar', [23.2, 0, -2.6], { ...EYES, name: 'Familiar Benítez', seed: 4, route: [V(23.6, 0, -13.2), V(23.4, 0, -3)] });
        if (has(g, 'c11_ortiz')) o.sight = o.vision.range = 5; await g.cine(async () => { o.setPassive(true); b.setPassive(true); await g.say('campana'); }); o.setPassive(false); b.setPassive(false);
        g.music('sigilo'); m.follow(pl, FOLLOW); await g.use('cordel', { at: 'cordel', label: 'Tirar del cordel', r: 2.2 });
        for (let i = 0; i < 3; i++) g.wait(i * 0.9).then(() => g.sfx('bell', 'campana')).catch(() => {}); const talk = aside(g, 'campana_suena'); let k = 0;
        for (const [e, x, z] of [[o, 36, -14.2], [b, 34, -13.7]]) { e.route = [V(x, 0, z)]; e.ri = 0; e.waitAt = 1e9; e.walkSpeed = 2.5; e.aware = 0; e.fsm.changeTo('patrol'); k++; }
        const inside = () => [o, b].every(e => e.pos.x > 29.6 && Math.abs(e.pos.z + 14) < 2.2);
        g.objective('Espera en lo oscuro a que entren los dos', 'oscuro'); await g.until(inside, { label: 'both on the jetty', timeout: 60, bot: () => { G.hint ??= { type: 'reach', pos: g.pt('oscuro') }; } }); G.hint = null; await talk;
        g.objective('Hazle la seña a Madeja'); await useOne(g, { reja: { at: 'rueda', label: 'La seña', ok: inside, no: 'Todavía no están los dos dentro.' } }, { label: 'gate' }); g.objective(null);
        await g.cine(async () => { m.stop(); m.teleport(V(26, 0, -15.6), Math.PI / 2); g.door('pantalan').close(false); g.shot([23.2, 1.9, -14.3], [33, 1.1, -14], { fov: 50 }); await g.wait(0.8); benched(g); await g.say('campana_cierra'); });
        m.follow(pl, FOLLOW);
      } },

    { id: 'palanca', at: 'puertaCasa',
      setup(g) { benched(g); madeja(g, 'casaM'); if (g.resuming) g.world.handles.column.set(0.62); else g.world.handles.column.go(0.62, 0.01); },
      async run(g) {
        const pl = g.player, m = g.actor('madeja'); g.calm(); g.music('bed');
        if (!(g.flag('c11_lock') >= 2)) { g.objective('Vuelve a la cerradura', 'torno'); await g.reach('torno', { r: 1.7 }); await aside(g, 'espeque'); await lock(g, 2, { pins: 4, kind: 'bronce', title: 'El candao de la flota', time: 60 }); await g.cine(async () => { pl.faceTo = -Math.PI / 2; g.shot([25.6, 2.3, -31.6], 'cerrojo', { fov: 50 }); await g.say('espeque_falta'); }); }
        m.stop(); m.walkTo(g.pt('casaM'), { wait: false }); g.music('sigilo');
        g.enemy('farol1', 'familiar', 'mSur', { ...FOE, seed: 5, route: ['mSur', [19.4, 0, -9.4], 'mMedio'] }); g.enemy('farol2', 'familiar', 'mEste', { ...FOE, seed: 8, route: ['mEste', [24.6, 0, -21], [22, 0, -19.6]] }); g.enemy('farol3', 'familiar', [30, 0, 9], { ...FOE, seed: 13, sight: 8, route: [[32.8, 0, 10.4], [24.4, 0, 9.8]].map(p => V(...p)), wait: 3.4 });
        // the lad's radio: as often as wanted, and not at once
        const box = radio(g, 19.6, -14.4); let t = -99, n = 0; const it = g.thing('loro', V(19.6, 0.6, -14.4), 'Darle al play', () => { if (g.time - t < 14) return; t = g.time; g.sfx('organ_wrong', box.position); g.noise(box.position, 24); if (!n++) aside(g, 'radio'); }, { r: 2.4 });
        g.objective('Coge el espeque, al lao de la grúa', 'espeque'); g.toast('El loro del Yoni está a mitá del muelle, a la izquierda. C: despacito.', { sec: 6 });
        const bar = g.world.handles.bar ??= handspike(g); await g.use('espeque', { at: 'espeque', label: 'Coger el espeque', r: 2.2 }); bar.visible = false; g.sfx('stone_move', '@player', { vol: 0.5 }); aside(g, 'espeque_cogido');
        g.objective('Llévalo al torno', 'casa'); await g.reach('casa', { r: 2 }); it.enabled = false; gone(g, 'farol1', 'farol2', 'farol3');
        g.objective(null); await g.cine(async () => { await g.walk('torno'); pl.faceTo = -Math.PI / 2; g.shot([25.6, 2.3, -31.6], 'cerrojo', { fov: 50 }); await g.say('espeque_vuelta'); });
      } },

    { id: 'barriles', at: 'casa',
      setup(g) { gone(g, 'farol1', 'farol2', 'farol3'); madeja(g, 'casaM'); if (g.resuming) g.world.handles.column.set(0.7); else g.world.handles.column.go(0.7, 0.01); },
      async run(g) {
        const H = g.world.handles, pl = g.player, m = g.actor('madeja'), help = has(g, 'c11_giganta') ? 0.5 : 0; g.music('bed'); m.stop();
        if (!(g.flag('c11_lock') >= 3)) { await g.cine(async () => { pl.faceTo = -Math.PI / 2; g.shot([25.9, 1.7, -34.4], '@madeja', { fov: 44 }); await g.say('tercera'); }); await lock(g, 3, { pins: 5, kind: 'plata', title: 'El candao de Isbiliya', time: 70 }); }
        const wave = (i, xs) => xs.map((x, k) => g.enemy(`carga${i}${k}`, 'familiar', V(x, 0, -2 - k * 1.7), { ...FOE, seed: 3 + i * 5 + k, sight: 5, run: 3.6, speed: 2.4 - help, wait: 0, route: [V(x, 0, -24.4), V(24.8, 0, -31)] }));
        H.column.alarm = true; const A = wave(0, [20.4, 21.4]); for (const e of A) e.setPassive(true); await g.cine(async () => { await g.say('barriles'); await g.fadeOut(0.2); pl.teleport(g.pt('puertaCasa'), 0); await g.fadeIn(0.3); }); for (const e of A) e.setPassive(false);
        g.music('inquisicion'); g.objective('Suelta los barriles cuando los tengas en mitá del muelle'); const waves = [A]; const t0 = g.time; tick(g, 'second wave', () => { if (!waves[1] && g.time - t0 > 6.5) waves[1] = wave(1, has(g, 'c11_mateo') ? [24.4] : [24.2, 25.2]); for (const e of waves.flat()) if (!e.hidden && e.pos.z < -27.6 && !g.eng.actors.safe && e.state === 'patrol') { e.last = pl.pos.clone(); e.aware = 1; e.fsm.changeTo('chase'); } });
        const lane = i => (waves[i] ?? []).filter(e => !e.hidden && e.pos.z < -7 && e.pos.z > -27), left = new Set([0, 1]);
        while (left.size) {
          const T = {}; for (const i of left) T[i] = { at: 'cabo' + i, label: 'Soltar el cabo', ok: () => lane(i).length > 0, no: 'Todavía no. Que lleguen a la mitá.' };
          const i = +await useOne(g, T, { r: 2.3, label: 'barrels', pick: () => [...left].find(q => lane(q).length) ?? null }); left.delete(i); H.racks[i].release(g.eng); g.sfx('barrel', 'cabo' + i); g.shake(0.35);
          for (const e of waves[i]) { const d = Math.max(0, -27 - e.pos.z) * -1; g.wait(Math.min(1.8, d / 8.5)).then(async () => { if (e.hidden) return; e.stun(9); g.sfx('barrel', e.pos); g.fx('hit', e.pos.clone().setY(1)); await g.wait(1.1); const p = e.pos.clone(); e.hide(true); g.sfx('splash', p); g.burst([p.x < 22.5 ? 17.4 : 27.6, -0.9, p.z], { n: 40, color: 0xbfd8ea, speed: 4, life: 0.8 }); }).catch(() => {}); }
          await g.wait(0.6);
        }
        g.objective(null); await g.wait(3); for (const id of ['carga00', 'carga01', 'carga10', 'carga11']) gone(g, id); H.column.alarm = false;
        await g.cine(async () => { g.shot([22.6, 2.6, -29.2], [22, -0.2, -12], { fov: 56 }); await g.say('barriles_fin'); });
      } },

    { id: 'cadena', at: 'casa',
      setup(g) { gone(g, 'carga00', 'carga01', 'carga10', 'carga11'); const H = g.world.handles; H.column.alarm = false; for (const r of H.racks) r.hide(); if (g.resuming) H.column.set(0.78); else H.column.go(0.78, 0.01); madeja(g, 'casaM'); },
      async run(g) {
        const w = g.world, H = w.handles, pl = g.player, m = g.actor('madeja'); m.stop(); g.music('organo');
        await g.cine(async () => { pl.faceTo = -Math.PI / 2; m.walkTo(V(24.2, 0, -32.4), { wait: false }); g.shot([26.2, 2.1, -35.8], 'cerrojo', { fov: 46, move: [-0.03, 0, 0] }); await g.say('ultima'); });
        await lock(g, 4, { pins: 6, kind: 'abajo', title: 'La primera cerradura de Sevilla', time: 100 }, 'ultima_otra');
        await g.cine(async () => {
          g.shot([24.6, 1.5, -32.6], '@player', { fov: 34 }); await g.say('suelta'); g.sfx('organ_chord'); await g.wait(0.5);
          H.chain.break(); H.spin = -24; g.sfx('gate_slam', 'cerrojo'); g.shake(0.8); g.burst('cerrojo', { n: 60, color: 0xffc27a, speed: 6, life: 0.7 }); g.shot([26.4, 2.6, -31.4], [21, 0.9, -34.2], { fov: 56 }); await g.wait(1.3);
          H.river.go(1, 0.55); g.sfx('rush', 'cadenaMid'); g.loop('river', true, 'cadenaMid'); g.shake(0.6); g.shot('camRota', 'mirRota', { fov: 62, move: [0.05, 0.02, 0] }); const talk = aside(g, 'rota'); await g.wait(3.5); g.sfx('rush', 'boca'); g.shake(0.4); g.shot([-30, 2.2, 2.4], [-10, -1, -26], { fov: 58, move: [-0.1, 0, 0] }); await talk; await g.wait(1.5);
          // she comes down it
          g.music('cuelebre'); await g.fadeOut(0.3); g.place('arcoE'); m.teleport(g.pt('arcoM')); m.stop();
          const S = swimmer(g), Y = H.river; S.along([[-4.6, -47], [-3, -38], [3, -31], [9.8, -33.8]], 5.4); g.shot([13.6, 2.6, -29.4], [-3, -0.4, -41], { fov: 52, move: [0.03, 0, -0.02] }); await g.fadeIn(0.3); g.sfx('roar', 'boca'); await S.done; S.lift = 1.5; S.look = pl; g.sfx('splash', S.s.pos); g.burst([9.8, Y.y + 0.2, -33.8], { n: 40, color: 0xbfd8ea, speed: 3.4, life: 0.9 });
          g.shot('camSierpe', () => S.s.pos.clone().setY(S.s.pos.y + 0.3), { fov: 50 }); await g.wait(0.8); await g.say('cuelebre', { cam: 'keep' });
          if (g.flag('wish') === 'none') { const p = umbrella(g); g.shot([15.6, 1.3, -39.7], p.position.clone().setY(0.6), { fov: 40 }); await g.say('regalo', { cam: 'keep' }); p.visible = false; if (!g.has('paraguas')) g.give('paraguas', 1, { name: 'El paraguas del Cuélebre' }); g.flag('cuelebre_gift', true); }
          H.rain.on = true; S.lift = 0.5; S.look = null; S.along([[9.8, -33.8], [6, -36], [-4, -33], [-24, -24], [-44, -20], [-70, -20], [-112, -20]], 7); g.shot('camAdios', () => S.s.pos, { fov: 48, move: [0, 0.03, 0] }); const bye = g.say('lluvia', { cam: 'keep' }); await bye; await Promise.race([S.done, g.wait(6)]); S.s.hide(true); await g.fadeOut(0.6);
        });
        g.codex('bonifaz'); g.fadeIn(0.6).catch(() => {});
      } },

    { id: 'caza', at: 'cazaIni',
      setup(g) {
        const H = g.world.handles; H.chain.gone(); H.spin = 0; H.river.set(1); H.rain.on = true; if (g.resuming) { H.rain.k = 1; H.column.set(0.9); } else H.column.go(0.9, 0.01); g.loop('river', true, 'cadenaMid'); madeja(g, 'c5'); H.lamps.y1.set(true); H.lamps.y2.set(true);
        gone(g, 'publio', 'yoni', 'colas', 'anselmo', 'rocio', 'lagarto', 'giganta', 'mateo', 'seno');
        const foe = { sight: 9, fov: 100, hear: 1.25, run: 4.7, speed: 1.35, wait: 2.4, leash: 40 }; g.enemy('amolao', 'amolao', 'c3', { ...foe, name: 'Don Amolao', route: ['c3', 'c1', 'c8', 'c4'] }); g.enemy('chiflo', 'chiflo', 'c4', { ...foe, hear: 1.5, sight: 6, name: 'El Chiflo', route: ['c10', 'c4', 'c3', 'c2'] });
      },
      async run(g) {
        const w = g.world, H = w.handles, G = g.eng.game, pl = g.player, m = g.actor('madeja'), a = g.actor('amolao'), c = g.actor('chiflo'); g.music('afiladores'); a.setPassive(true); c.setPassive(true);
        await g.cine(async () => { g.place('cazaIni'); m.stop(); m.teleport(V(14, 0, 15.2), -Math.PI / 2); g.shot([10.6, 1.7, 14.6], [14, 1.3, 16.4], { fov: 46 }); await g.say('chiflo_oye'); }); a.setPassive(false); c.setPassive(false);
        m.walkTo(g.pt('almacenP'), { wait: false }); g.objective('Busca algo que no corte, sin que te oigan', 'espada'); g.toast('El Chiflo oye mejor que ve. La lluvia te tapa si vas despacito (C).', { sec: 6 });
        let over = false, t = g.time + 5, n = 0; const talk = tick(g, 'grinders', () => { if (over || g.time < t || a.state !== 'patrol') return; t = g.time + 19; aside(g, n++ % 2 ? 'caza2' : 'caza1'); });
        const sw = sword(g, 'espada'); await g.use('espada', { at: 'espada', label: 'Coger la espada', r: 2 }); sw.visible = false; g.safe(true); await g.say('espada'); g.safe(g.bot);
        g.objective('Tira la espada donde quieras que vayan'); const pick = await useOne(g, { bote: { at: 'noray', label: 'Tirarla al bote' }, almacen: { at: 'almacenP', label: 'Tirarla al almacén' } }, { r: 2.4, label: 'bait', pick: () => g.eng.botPick ?? 'bote' }); over = true; g.safe(true); g.calm(); g.objective(null); g.ui.stealth?.(0, 0);
        const swap = (x, z, x2, z2, yaw) => { gone(g, 'amolao', 'chiflo'); return [stand(g, 'amolao', 'amolao', [x, z, yaw], { name: 'Don Amolao', fixed: false }), stand(g, 'chiflo', 'chiflo', [x2, z2, yaw], { name: 'El Chiflo', fixed: false })]; };
        if (pick === 'bote') {
          await g.cine(async () => {
            const [A, C] = swap(-13, 8, -11.4, 9, 180); g.place([-10.4, 0, 2.4], -Math.PI / 2); g.shot([-10.2, 1.9, 4.4], [-15.4, 0, -0.8], { fov: 54 }); const s = g.say('cebo_bote', { cam: 'keep' }); A.walkTo(V(-15.6, 0, 1.6), { speed: 3, wait: false }); C.walkTo(V(-14.4, 0, 2), { speed: 2.8, wait: false }); await s; await g.fadeOut(0.3); aboard(g); await g.fadeIn(0.3); g.shot([-12.6, 1.5, 1.2], [-16, -0.5, -1.4], { fov: 48 }); await g.say('bote', { cam: 'keep' });
          });
          g.objective('Suelta el cabo'); await g.use('noray', { at: 'noray', label: 'Soltar el cabo', r: 2.6 }); g.objective(null);
          await g.cine(async () => { m.stop(); m.teleport(V(-11.6, 0, 3.2), Math.PI); H.boats[0].free = true; g.sfx('rush', 'noray'); g.shot([-10.8, 2.3, 2.6], () => g.actor('amolao').head, { fov: 46 }); g.music('silence', { sec: 0 }); await g.say('bote_suelto', { cam: 'keep' }); await g.wait(1.5); }); g.flag('grinders', 'rio'); g.codex('afiladores_rio');
        } else {
          await g.cine(async () => {
            const [A, C] = swap(-6.6, 30.6, -5, 29.6, 0); g.place([-10, 0, 35.4], Math.PI / 2); m.stop(); m.teleport(V(-3.6, 0, 36.4), Math.PI); g.shot([-9.4, 2, 33.2], [-5.8, 1.2, 37.2], { fov: 54 }); const s = g.say('cebo_almacen', { cam: 'keep' }); A.walkTo(V(-6, 0, 39.2), { speed: 2.4, wait: false }); C.walkTo(V(-7, 0, 40.2), { speed: 2.6, wait: false }); await s; gone(g, 'amolao', 'chiflo'); stand(g, 'amolao', 'amolao', [-5.6, 40, 180], { name: 'Don Amolao' }); stand(g, 'chiflo', 'chiflo', [-7.2, 40.6, 90], { name: 'El Chiflo', pose: 'sit' }); g.shot([-5.6, 1.9, 35], [-6.2, 1.1, 41.6], { fov: 50 }); await g.say('almacen', { cam: 'keep' });
          });
          g.objective('Hazle la seña a Madeja'); await g.use('sena', { at: 'almacenP', label: 'La seña', r: 2.6 }); g.objective(null);
          await g.cine(async () => { g.shot([-8.6, 1.8, 34], [-5, 1.3, 37.6], { fov: 50 }); g.door('almacen').close(false); g.sfx('door_slam', 'almacen'); g.shake(0.3); await g.wait(0.7); g.door('almacen').lock(); g.music('silence', { sec: 0 }); await g.say('almacen_cerrado'); }); gone(g, 'amolao', 'chiflo'); g.flag('grinders', 'almacen'); g.codex('afiladores_rio');
        }
        g.safe(g.bot); m.follow(pl, FOLLOW);
      } },

    { id: 'fin', at: 'cantil',
      setup(g) { const H = g.world.handles; if (g.resuming) { gone(g, 'amolao', 'chiflo'); if (g.flag('grinders') === 'almacen') g.door('almacen').close(); else H.boats[0].o.visible = false; H.column.set(0.97); } H.column.go(1, 0.02); madeja(g, [10.6, 0, 4]); },
      async run(g) {
        const H = g.world.handles, pl = g.player, m = g.actor('madeja'); g.music('adios'); g.objective('Vuelve al cantil, con los demás', 'cantil'); await g.reach('cantil', { r: 3 }); g.objective(null); gone(g, 'amolao', 'chiflo');
        await g.cine(async () => {
          await g.fadeOut(0.5); crowd(g); picket(g, 'quay'); H.dark(/^y/); H.column.set(1); g.place([9.6, 0, 2.2], Math.PI * 0.6); m.stop(); m.teleport(V(10.8, 0, 2.8), -Math.PI * 0.6); await g.fadeIn(0.6); g.wait(2).then(() => { H.rain.on = false; }).catch(() => {}); await g.say('muelle_final');
          pl.faceTo = Math.PI * 0.8; m.face(Math.PI * 0.8); g.music('inquisicion'); await g.say('puerta_real'); H.column.alarm = true; g.shot('camReal', 'real', { fov: 24, move: [0.02, 0, -0.03] }); g.sfx('matraca', 'real'); await g.wait(3); await g.fadeOut(1.4);
        });
      } },
  ],
};

// ---------- small things of this chapter ----------
const mat = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const box = (w, h, d, c, x = 0, y = 0, z = 0, o = []) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, ...o)); b.position.set(x, y, z); b.castShadow = true; return b; };
const rod = (r0, r1, h, c, x = 0, y = 0, z = 0, o = []) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), mat(c, ...o)); b.position.set(x, y, z); b.castShadow = true; return b; };
function radio(g, x, z) { const r = new THREE.Group(); r.add(box(0.62, 0.32, 0.16, 0x22242a, 0, 0.16, 0), box(0.5, 0.04, 0.03, 0xb8bcc4, 0, 0.42, 0, [0.3, 0.8]), box(0.18, 0.08, 0.02, 0xc33a2a, 0, 0.24, 0.085)); for (const s of [-1, 1]) { const c = rod(0.1, 0.1, 0.02, 0x9aa0aa, s * 0.19, 0.15, 0.09, [0.3, 0.7]); c.rotation.x = Math.PI / 2; r.add(c); } r.position.set(x, 0.02, z); r.rotation.y = 0.7; g.world.root.add(r); return r; }
function handspike(g) { const p = g.pt('espeque'), b = rod(0.05, 0.075, 2.1, 0x7a5232, p.x, 0.95, p.z); b.rotation.z = 0.45; g.world.root.add(b); return b; }
function sword(g, at) { const p = g.pt(at), s = new THREE.Group(); s.add(box(0.05, 0.95, 0.014, 0xb9c0c6, 0, 0.5, 0, [0.35, 0.9]), box(0.24, 0.035, 0.05, 0x9a7a3a, 0, 1.0, 0, [0.4, 0.8]), rod(0.018, 0.018, 0.16, 0x3a2618, 0, 1.1, 0), rod(0.035, 0.035, 0.05, 0x9a7a3a, 0, 1.2, 0, [0.4, 0.8])); s.position.set(p.x, 0, p.z); s.rotation.set(0.16, 0.5, 0.1); g.world.root.add(s); return s; }
function umbrella(g) { const u = new THREE.Group(), hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 16, Math.PI), mat(0x6a4526)); hook.position.set(0.05, 0.93, 0); u.add(rod(0.05, 0.012, 0.62, 0x101014, 0, 0.42, 0), rod(0.008, 0.008, 0.12, 0xb8bcc4, 0, 0.06, 0, [0.3, 0.9]), rod(0.013, 0.013, 0.22, 0x6a4526, 0, 0.83, 0), hook); u.position.set(15.9, 0, -36.9); g.world.root.add(u); return u; }
/** The two of them in the boat, wherever the boat goes. */
function aboard(g) {
  const b = g.world.handles.boats[0].o, put = [['amolao', 'amolao', 0.5, null], ['chiflo', 'chiflo', -0.7, 'sit']].map(([id, kind, dx, pose]) => { gone(g, id); const a = stand(g, id, kind, [-16, -1.4, 90], { name: id === 'amolao' ? 'Don Amolao' : 'El Chiflo', pose }); a.solid = false; return [a, dx]; }), p = V();
  tick(g, 'aboard', () => { b.getWorldPosition(p); for (const [a, dx] of put) if (g.actor(a.id) === a) { a.pos.set(p.x + dx, p.y + 0.1, p.z); a.vis.copy(a.pos); a.char.root.position.copy(a.pos); } });
}
/** The Cuélebre swimming along a curve on top of the river. lift: how high she carries her head; look: whom she looks at when she stops. */
function swimmer(g) {
  const s = g.serpent({ length: 22, speed: 5 }), Y = g.world.handles.river, S = { s, lift: 0.6, look: null, done: null, along(pts, speed) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), L = c.getLength(); let d = 0; S.go = dt => { d = Math.min(L, d + speed * dt); const u = d / L, p = c.getPointAt(u), t = c.getTangentAt(u); s.pos.x = p.x; s.pos.z = p.z; s.dir.set(t.x, 0, t.z).normalize(); if (d >= L) { S.go = null; S.fin(); } }; S.done = new Promise(r => { S.fin = r; }); } };
  s.killR = 0; s.mood = 'prowl'; s.teleport(V(-4.6, Y.y - 1, -47), V(0, 0, 1)); let last = g.time, y = Y.y;
  tick(g, 'swim', () => { const dt = Math.min(0.1, g.time - last); last = g.time; if (s.hidden) return; S.go?.(dt); y += (Y.y + S.lift + Math.sin(g.time * 1.3) * 0.12 - y) * (1 - Math.exp(-2 * dt)); s.pos.y = y; if (!S.go && S.look) { const t = Math.atan2(S.look.pos.x - s.pos.x, S.look.pos.z - s.pos.z), c = Math.atan2(s.dir.x, s.dir.z), k = Math.atan2(Math.sin(t - c), Math.cos(t - c)) * Math.min(1, dt * 1.5); s.dir.set(Math.sin(c + k), 0, Math.cos(c + k)); } });
  return S;
}
