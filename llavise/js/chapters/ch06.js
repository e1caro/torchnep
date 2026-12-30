// Chapter 6 — Maese Pérez. A church sealed by the police of Below. Four stops of an organ, four wax seals, four kinds of
// work to get them back: push weights, pump a bellows and run, cross the dark between watching lanterns, pass a patrol.
import * as THREE from 'three';
import { JUSTO } from '../districts/santaines.js';
import { encuentro, inHand, onBody } from './encuentro.js';

const FOLLOW = { dist: 1.7, speed: 4.6 }, SEMI = [2, 4, 5, 7, 9, 11, 12, 14], tone = i => Math.pow(2, SEMI[i] / 12), BUENO = 1;   // the niche with the key
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const tick = (g, label, fn) => { g.until(() => fn() === true, { timeout: 1e9, label }).catch(() => {}); };
const madeja = (g, at, follow = true) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); if (follow) m.follow(g.player, FOLLOW); return m; };
const put = (g, id, at) => { const p = g.pt(at), a = g.actor(id); a.stop(); a.setPose(null); a.teleport(p, p.yaw ?? null); return a; };
const maese = g => g.spawn('maese', 'maese', 'maese', { name: 'Maese Pérez', pose: 'play', fixed: true });
/** Work a lock that belongs to the story: the player uses it, picks it, and may leave it and come back. */
async function pick(g, id, o = {}) {
  const d = g.world.doors[id], pl = g.player;
  for (;;) { await g.use('cerradura_' + id, { at: d.lock, label: 'Forzar la cerradura' }); pl.faceTo = Math.atan2(d.lock.x - pl.pos.x, d.lock.z - pl.pos.z); pl.setPose('kneel'); const ok = await g.lockpick({ pins: d.opts.pins ?? 3, kind: d.opts.kind ?? 'hierro', title: d.opts.title, id: g.world.id + '/' + id, ...o }); pl.setPose(null); pl.faceTo = null; if (ok) break; }
  g.door(id).open();
}
const cinta = (g, id) => { const c = g.world.handles.cintas[id]; if (c.visible) { c.visible = false; if (!g.resuming) { g.sfx('page', c.position); g.burst([c.position.x, c.position.y, c.position.z], { n: 12, color: 0xf1efe6, speed: 1.4, life: 0.8 }); } } };
/** The wax gives, and a stop of the organ is the city's again. */
function lacre(g, n) { const s = g.world.handles.seals[n - 1]; if (!g.resuming && s.visible) { const p = s.getWorldPosition(new THREE.Vector3()); g.fx('seal', p); g.burst(p, { n: 26, color: 0xb01818, speed: 2.4, life: 0.8 }); g.sfx('spark', p); g.sfx('organ_chord'); g.shake(0.25); } s.visible = false; g.flag('organ_stops', n); }
const roto = (g, n) => { for (let i = 0; i < n; i++) g.world.handles.seals[i].visible = false; };

// ---------- the crypt slab ----------
function losa(g) { const H = g.world.handles; H.x0 = H.slab.position.x; H.tapa = g.eng.phys.addKinematic([1.66, 0.2, 1.14], _v.set(0, -0.07, 6), _q); }
function abrirLosa(g, k = 1) { const H = g.world.handles; H.slab.position.x = H.x0 - 1.72 * k; if (k >= 1) g.eng.phys.setKinematic(H.tapa, _v.set(0, -90, 6), _q); }

// ---------- the lanterns of the sala de los tubos: three beats of dark, three of light ----------
function ojos(g) {
  const O = g.world.handles.ojos, G = g.eng.game, pl = g.player; let seen = 0, last = g.time, done = false; g.world.ojosOn = true;
  tick(g, 'lanterns', () => {
    const dt = Math.min(0.1, g.time - last); last = g.time; const on = g.world.ojosOn; let hit = false;
    O.forEach((o, i) => { const u = on ? ((g.time + i * 2.1) % 6.4) / 6.4 : 0, k = u < 0.5 ? 0 : Math.min(1, (u - 0.5) * 12, (1 - u) * 12 + 0.2), was = o.on; o.on = k > 0.5; o.g.visible = k > 0.03; for (const m of o.g.children) m.material.opacity = k * (m === o.g.children[0] ? 0.1 : 0.32); o.head.material.emissiveIntensity = k * 2.4; o.lamp.intensity = k * 0.9;
      if (o.on !== was && flat(o.pos, pl.pos) < 9) g.sfx(o.on ? 'candil_on' : 'candil_off', o.pos, { vol: 0.5 });
      if (o.on && Math.abs(pl.pos.x - o.pos.x) < 0.95 && Math.abs(pl.pos.z - o.pos.z) < o.half - 0.15) hit = true; });
    if (on && G.candilOn && O.some(o => Math.abs(pl.pos.x - o.pos.x) < 1.2)) hit = true;
    seen = hit ? seen + dt : Math.max(0, seen - dt * 2); if (!g.bot && !done && seen > 0.4) { done = true; g.fail('El farol te ha visto. Y lo que ve un farol va al expediente.'); }
    return false;
  });
}
const gente = g => { const c = [['sisebuta', 'gente1', 41, 'f', 'Sisebuta'], ['toni', 'gente4', 52, 'f', 'Toñi'], ['eulogio', 'gente2', 63, 'm', 'Eulogio'], ['remigio', 'gente3', 74, 'm', 'Remigio']]; for (const [id, at, seed, sex, name] of c) g.spawn(id, 'folk', at, { seed, sex, name, fixed: true }); };

// ---------- who else is in the house ----------
/** Optional: the nuns' errand woman, who knows who comes to the Mass and what for; and three of those who come. */
function demandadera(g) {
  g.spawn('demandadera', 'folk', 'demandadera', { seed: 5517, sex: 'f', name: 'La demandadera', fixed: true }); g.spawn('marques', 'folk', 'marques', { seed: 577, sex: 'm', name: 'Un marqués', fixed: true }); g.spawn('abrigo', 'folk', 'abrigo', { seed: 1942, sex: 'f', name: 'Una del abrigo', fixed: true });
  g.spawn('cruces', 'folk', 'cruces', { seed: 1305, sex: 'm', name: 'Un caballero', fixed: true }); const c = new THREE.Group(); for (const [x, y, s] of [[-0.07, 0.06, 1], [0.05, 0.05, 0.8], [-0.02, -0.05, 0.9], [0.08, -0.06, 0.7], [-0.1, -0.06, 0.7]]) { const q = g.eng.P.crucecita({ h: 0.08 * s }); q.position.set(x, y, 0); q.rotation.z = x * 1.6; c.add(q); } onBody(g, 'cruces', c, [0, 1.27, 0.17]);
}
const oidDemandadera = g => encuentro(g, 'demandadera', '@demandadera', 'Escuchar', { stand: 'demEspe', from: 'demCam', to: 'demMira', fov: 44, visit: 9 });
/** Optional, up by the bellows: the daughter of Maese Pérez, whom he does not know to be there. Nothing plays but the wind of the organ. */
function hija(g) {
  if (g.actor('novicia')) return; g.spawn('novicia', 'folk', 'novicia', { seed: 2463, sex: 'f', name: 'La novicia', fixed: true, pose: 'point' }); const p = new THREE.Group(), n = g.eng.P.hojaEscrita({ w: 0.12, h: 0.13, que: 'nota' }); n.position.set(0, 0.035, 0.02); p.add(n); inHand(g, 'novicia', p, 0.03);
  encuentro(g, 'hija', '@novicia', 'Hablar bajito', { stand: 'novEspe', from: 'novCam', to: 'novMira', fov: 46, visit: 16, before() { g.music('silence', { sec: 40 }); }, after() { g.actor('novicia').setPose('point'); g.music('bed'); } });
}
/** A wool rug over the knees of somebody who sits: from the lap over the knees down to the instep, its sides hanging. Cut once to where the legs are, when the pose has settled. */
function manta(g, id, color) {
  const a = g.actor(id), root = a?.char?.root, B = n => root.getObjectByName('Bip01_' + n), J = root && [B('L_Calf'), B('R_Calf'), B('L_Foot'), B('R_Foot')]; if (!J || J.some(b => !b)) return; let t0 = null;
  tick(g, 'the rug on her knees', () => {
    if (g.actor(id) !== a) return true; t0 ??= g.time; if (g.time - t0 < 0.8) return false; root.updateWorldMatrix(true, true); const [kl, kr, fl, fr] = J.map(b => root.worldToLocal(b.getWorldPosition(new THREE.Vector3()))), ky = Math.max(kl.y, kr.y), kz = Math.max(kl.z, kr.z), fy = Math.min(fl.y, fr.y), fz = Math.max(fl.z, fr.z), cx = (kl.x + kr.x) / 2, w = Math.abs(kl.x - kr.x) / 2 + 0.15;
    const L = new THREE.CatmullRomCurve3([[ky + 0.19, 0.14], [ky + 0.168, kz * 0.5], [ky + 0.13, kz - 0.01], [ky + 0.03, kz + 0.1], [ky - 0.14, Math.max(kz, fz) + 0.12], [fy + 0.03, Math.max(kz, fz) + 0.15]].map(([y, z]) => new THREE.Vector3(0, y, z))), geo = new THREE.PlaneGeometry(2, 1, 36, 30), v = geo.attributes.position, p = new THREE.Vector3();
    for (let i = 0; i < v.count; i++) { const u = v.getX(i), t = 0.5 - v.getY(i), e = Math.max(0, Math.abs(u) - 0.68) / 0.32, low = Math.max(0, t - 0.5) * 2; L.getPointAt(t, p); const fold = Math.sin(u * 13 + t * 2) * 0.012 * (0.35 + low); v.setXYZ(i, cx + u * w * (1 - e * 0.1 + low * 0.08), p.y - (1 - low) * e * e * 0.16 + fold * (1 - low), p.z - low * e * e * 0.12 + fold * low); }
    geo.computeVertexNormals(); const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, envMapIntensity: 0.4, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; root.add(o); return true; });
}
/** Optional, in the corner of the cloister once the patrol has gone: doña María Coronel, veiled to the chin, by the door she had made. */
function coronel(g) {
  if (g.actor('coronel')) return; g.spawn('coronel', 'coronel', 'coronel', { name: 'Doña María Coronel', fixed: true, pose: 'sit' });
  // her clothes are sewn; if the file of the veil is missing, a rug on her knees and a plain veil: black wool over the head and the face, down to the chin, in folds that open downwards
  let sewn = false; g.actor('coronel').char?.root?.traverse(m => { if (m.userData.prenda === 'coronel_velo') sewn = true; });
  if (!sewn) {
    const P = [[0.001, 0.175], [0.05, 0.172], [0.095, 0.15], [0.125, 0.105], [0.137, 0.05], [0.142, -0.01], [0.15, -0.07], [0.165, -0.125], [0.185, -0.17]].map(p => new THREE.Vector2(...p)), geo = new THREE.LatheGeometry(P, 48), v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), k = Math.max(0, 0.12 - y) / 0.29, q = Math.atan2(x, z), r = 1 + k * (0.07 * Math.sin(q * 9) + 0.05 * Math.sin(q * 5 + 1.3)); v.setXYZ(i, x * r, y - (z > 0 ? 0 : k * 0.05), z * r * 1.14); } geo.computeVertexNormals();
    const veil = new THREE.Group(), o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x17141a, roughness: 1, metalness: 0, envMapIntensity: 0.3, side: THREE.DoubleSide })); o.castShadow = true; veil.add(o); onBody(g, 'coronel', veil, [0, 0.07, 0.02], 'Head', { own: true });
    manta(g, 'coronel', 0x2b211c);
  }
  encuentro(g, 'coronel', '@coronel', 'Acercarse', { stand: 'coroEspe', from: 'coroCam', to: 'coroMira', fov: 42, visit: 24, before() { g.music('silence', { sec: 60 }); }, after() { g.music('organo'); } });
}

export default {
  title: 'Maese Pérez', sub: 'Santa Inés de Abajo · la víspera', district: 'santaines', music: 'claustro', start: 'start',
  caught: { familiar: '«Queda usté detenía por alteración del orden y por ruido de llaves.»' },

  setup(g) {
    losa(g); ojos(g); maese(g); gente(g); const H = g.world.handles;
    g.spawn('giganta', 'giganta', 'gig0', { name: 'La Giganta' });
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    g.thing('cartel', 'cartelP', 'Mirar el cartel', () => g.say('cartel'), { r: 2.3, once: true });
    g.thing('mesa', [-7.7, 1, 20.3], 'Leer el cartelito', () => g.say('mesa'), { r: 2.2, once: true });
    g.thing('gente', '@sisebuta', 'Preguntar', () => g.say('gente'), { r: 2.2, once: true }); g.thing('cosme', '@eulogio', 'Hablar con el sacristán', () => g.say('cosme'), { r: 2.2, once: true });
    g.loop('organ_wind', true, 'maese'); g.flag('organ_stops', g.flag('organ_stops') ?? 0);
    tick(g, 'bellows', () => { const s = 0.9 + 0.1 * Math.sin(g.time * 1.7); H.fuelleR.scale.y = s; if (!H.busyV) H.fuelleV.scale.y = s; return false; });
  },

  beats: [
    { id: 'llegada', at: 'start',
      setup(g) { madeja(g, 'sMadeja'); demandadera(g); },
      async run(g) {
        const gi = g.actor('giganta'), m = g.actor('madeja');
        await g.cine(async () => { m.stop(); gi.face(g.player.pos); g.shot('calleCam', '@player', { fov: 48, move: [0.03, 0, 0.05] }); await g.wait(1.5); await g.say('llegada'); }); m.follow(g.player, FOLLOW);
        gi.walkTo(g.pt('gig1'), { speed: 2.2, wait: false });
        g.objective('Sube la calle hasta la iglesia', 'plaza'); await g.reach('plaza', { r: 3 });
        await g.cine(async () => { g.shot('plaCam', 'plaLook', { fov: 58, move: [-0.08, 0, -0.1] }); await g.say('plaza', { cam: 'keep' }); }); g.codex('santaines'); oidDemandadera(g);
        g.objective('Llama al torno de las monjas', 'torno'); await g.use('torno', { at: 'tornoP', label: 'Llamar al torno', r: 2.3 });
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('madTorno'), { wait: false }); await g.walk('torno'); g.player.faceTo = Math.PI; g.shot('torCam', 'tornoP', { fov: 46, move: [0.03, 0, -0.03] });
          const T = g.world.handles.torno, t0 = g.time; tick(g, 'turn', () => { T.rotation.y = Math.min(Math.PI, Math.max(0, (g.time - t0 - 14) * 0.8)); return T.rotation.y >= Math.PI; }); await g.say('torno', { cam: 'keep' });
        });
        m.follow(g.player, FOLLOW); g.give('bollitos', 1, { name: 'Bollitos de Santa Inés, pal ciego' });
        g.objective('Entra en la iglesia. El pestillo baila', 'iglesia'); const talk = aside(g, 'porton'); await pick(g, 'iglesia'); await talk;
        await g.reach('dentro', { r: 2 }); g.world.it('demandadera').enabled = false; g.despawn('demandadera', 'marques', 'cruces', 'abrigo');
      } },

    { id: 'maese', at: 'dentro',
      setup(g) { g.door('iglesia').open(); madeja(g, 'puerta'); g.spawn('giganta', 'giganta', 'gig1'); },
      async run(g) {
        const m = g.actor('madeja'), M = g.actor('maese');
        await g.cine(async () => { g.sfx('organ_note', 'maese'); g.shot('nCam', 'nLook', { fov: 58, move: [-0.1, 0.02, -0.22] }); await g.say('dentro', { cam: 'keep' }); });
        g.objective('Sube al coro. La escalera está al fondo', 'pie'); await g.reach('pie', { r: 1.8 }); g.objective('Sube al coro', 'lTop'); await g.reach('lTop', { r: 1.8 });
        await g.cine(async () => {
          put(g, 'madeja', 'lTop'); m.walkTo(g.pt('lMad'), { wait: false }); await g.walk('lEspe'); m.face(M.pos); g.player.faceTo = Math.atan2(M.pos.x - g.player.pos.x, M.pos.z - g.player.pos.z);
          g.shot('lCam', '@maese', { fov: 44, move: [0.05, 0, -0.03] }); await g.wait(1.4); g.release(); await g.say('maese1');
        });
        M.setPose('play'); g.take('bollitos'); g.codex('maese');
        for (;;) { g.objective('Abre el secreto del órgano, de oído', 'secretoLock'); await g.use('secreto', { at: 'secretoLock', label: 'Escuchar la cerradura', r: 2.2 }); if (!g.lesson) { g.lesson = true; await g.say('leccion'); } g.player.setPose('kneel'); const ok = await g.lockpick({ pins: 4, kind: 'bronce', title: 'El secreto', notes: true, id: 'ch06/secreto' }); g.player.setPose(null); if (ok) break; }
        g.flag('by_ear', true); await g.say('leccion2'); m.follow(g.player, FOLLOW); g.toast('Ahora los pitones suenan. Cuando la nota queda limpia, está en su sitio.', { sec: 6 });
      } },

    { id: 'flautado', at: 'altar',
      setup(g) { g.flag('by_ear', true); madeja(g, g.resuming ? 'altar' : 'lMad'); },
      async run(g) {
        const w = g.world, H = w.handles, phys = g.eng.phys, G = g.eng.game;
        g.objective('El flautao: rompe el precinto de la sala de los plomos', 'plomos'); await pick(g, 'plomos'); cinta(g, 'plomos');
        await g.reach('pIn', { r: 1.8 }); await g.cine(async () => { g.shot('pCam', [H.plate.x, 0.6, H.plate.z], { fov: 62, move: [0, 0, 0.05] }); await g.say('plomos', { cam: 'keep' }); });
        const reset = () => { for (const p of H.pesas) phys.setKinematic(p.l.handle, p.home, _q.identity()); g.sfx('gate_slam', 'pPalanca'); };
        const lever = g.thing('palancaP', 'pPalanca', 'Recolocar los plomos', async () => { reset(); }, { r: 1.7 });
        const peso = () => H.pesas.reduce((s, p) => { const q = p.l.handle.mesh.position; return s + (Math.abs(q.x - H.plate.x) < 1.0 && Math.abs(q.z - H.plate.z) < 1.0 ? p.n : 0); }, 0);
        g.toast('Empuja los plomos con el cuerpo hasta el plato del centro.', { sec: 6 }); let shown = -1, still = 0, last = g.time, wrong = false; g.eng.game.setGoal(H.plate);
        await g.until(() => {
          const n = peso(), dt = g.time - last; last = g.time; if (n !== shown) { shown = n; still = 0; g.ui.objective(`Pon trece arrobas justas en el plato (ahora hay ${n})`); g.sfx('organ_note', H.plate, { pitch: 0.5 + n / 26 }); if (n > JUSTO && !wrong) { wrong = true; aside(g, 'plomos_mal'); } } else still += dt;
          H.fuelleP.scale.y += (0.55 + 0.45 * Math.min(1.2, n / JUSTO) - H.fuelleP.scale.y) * 0.05; return n === JUSTO && still > 1;
        }, { label: 'weights', bot: () => { if (peso() !== JUSTO) { for (const [i, dx] of [[2, -0.45], [3, 0.45]]) phys.setKinematic(H.pesas[i].l.handle, _v.set(H.plate.x + dx, H.pesas[i].home.y + 0.03, H.plate.z - 0.85), _q.identity()); } } });
        lever.enabled = false; g.eng.game.setGoal(null); g.sfx('organ_wind', H.plate); await aside(g, 'plomos_bien'); g.objective('Gira la rueda de la válvula', 'pRueda'); await g.use('ruedaP', { at: H.ruedaP.clone().setY(1.2), label: 'Girar la rueda', r: 2.4 });
        g.sfx('grind', H.ruedaP); await g.wait(0.7); lacre(g, 1); await aside(g, 'lacre1');
      } },

    { id: 'trompeteria', at: 'capE1',
      setup(g) { g.door('plomos').open(); cinta(g, 'plomos'); roto(g, 1); madeja(g, 'capE1'); },
      async run(g) {
        const w = g.world, H = w.handles, G = g.eng.game, m = g.actor('madeja');
        g.objective('La trompetería: quita la cinta de la puerta de al lao', 'fuelle'); await g.use('cintaF', { at: 'fuelle', label: 'Quitar la cinta' }); cinta(g, 'fuelle'); g.door('fuelle').open();
        g.objective('Sube a la sala del fuelle', 'vIn'); await g.reach('vIn', { r: 1.9 }); await g.cine(async () => { g.walk('vIn').catch(() => {}); g.shot('vCam', '@player', { fov: 60, move: [0, 0, 0.04] }); await g.say('fuelle', { cam: 'keep' }); });
        m.stop(); m.walkTo(g.pt('vMad'), { wait: false }); H.busyV = true; const lx = H.palanca.rotation.x;
        for (let won = false; !won;) {
          let aire = 0, pull = -9, low = false; const P = 1.9, alto = () => 0.5 + 0.5 * Math.cos(g.time * Math.PI * 2 / P), bars = () => '●'.repeat(Math.round(aire * 5)) + '○'.repeat(5 - Math.round(aire * 5));
          let live = true; tick(g, 'pump', () => { if (!live) return true; const h = alto(); H.fuelleV.scale.y = 0.45 + 0.55 * Math.max(h * 0.8, aire * 0.6); H.palanca.rotation.x = lx + Math.max(0, 0.7 - (g.time - pull) * 1.6); if (h < 0.2 && !low) { low = true; g.sfx('organ_note', 'vPalanca', { pitch: tone(Math.round(aire * 5)), vol: 0.6 }); } else if (h > 0.5) low = false; return false; });
          g.toast('Tira de la palanca cuando el fuelle esté abajo y suene la nota.', { sec: 6 });
          while (aire < 0.99) { g.objective(`Dale aire al fuelle, a compás  ${bars()}`); await g.use('palanca', { at: g.pt('vPalanca'), label: 'Tirar', r: 1.9 }); if (g.time - pull < 0.5) continue; pull = g.time; if (alto() < 0.42 || g.bot) { aire += 0.2; g.sfx('stone_move', 'vPalanca', { vol: 0.5 }); } else { aire = Math.max(0, aire - 0.2); g.sfx('organ_wrong', 'vPalanca'); } if (g.bot) await g.wait(0.6); }
          live = false; aside(g, 'fuelle_lleno'); let turned = false; const t0 = g.time, T = 10, it = g.thing('llave2', 'llave', 'Girar la llave', async () => { turned = true; }, { r: 2.2 }); g.objective('¡Corre abajo y gira la llave!', 'llave'); let s = -1;
          await g.until(() => { const k = (g.time - t0) / T; H.fuelleV.scale.y = 1 - 0.55 * Math.min(1, k); const q = Math.floor(k * 8); if (q !== s && q < 8) { s = q; g.sfx('organ_note', '@player', { pitch: tone(7 - q), vol: 0.7 }); } return turned || (k > 1 && !g.bot); }, { label: 'run', bot: () => { if (!G.hint) G.hint = { type: 'use', pos: it.pos, it }; } });
          G.hint = null; it.enabled = false; won = turned; if (!won) { await aside(g, 'fuelle_vacio'); g.objective('Vuelve al fuelle', 'vPalanca'); await g.reach('vPalanca', { r: 2.4 }); }
        }
        H.busyV = false; g.sfx('grind', 'llave'); m.follow(g.player, FOLLOW); await g.wait(0.5); lacre(g, 2); await aside(g, 'lacre2');
      } },

    { id: 'nasardos', at: 'capE2',
      setup(g) { g.door('fuelle').open(); cinta(g, 'fuelle'); roto(g, 2); madeja(g, 'capE2'); hija(g); },
      async run(g) {
        const m = g.actor('madeja'), G = g.eng.game; g.objective('Los nasardos: la puerta de enfrente', g.world.doors.tubos.lock); await g.use('cintaT', { at: g.world.doors.tubos.lock, label: 'Quitar la cinta' }); cinta(g, 'tubos'); g.door('tubos').open();
        g.objective('Entra en la sala de los tubos', 'tIn'); await g.reach('tIn', { r: 1.6 }); g.music('sigilo');
        await g.cine(async () => { g.shot('tCam', 'tLook', { fov: 62 }); await g.say('tubos', { cam: 'keep' }); }); m.stop(); if (G.candilOn) { G.candilOn = false; G.hudCounts(); }
        g.toast('Pasa cuando el farol se cierre. Los huecos entre tubos son oscuros. El candil, apagao.', { sec: 7 }); g.objective('Cruza la sala sin que te vea un farol', 'tValvula');
        for (const p of ['t0', 't0b', 't1', 't1b', 't2', 't2b']) if (g.bot) await g.reach(p, { r: 1.1, marker: false });
        await g.use('valvulaT', { at: g.pt('tValvula').clone().setY(1.0), label: 'Girar la válvula', r: 1.9 }); g.world.ojosOn = false; g.sfx('grind', 'tValvula'); await g.wait(0.5); lacre(g, 3); g.music('organo'); await aside(g, 'lacre3');
      } },

    { id: 'claustro', at: 'capW1',
      setup(g) {
        g.door('tubos').open(); cinta(g, 'tubos'); g.world.ojosOn = false; roto(g, 3); madeja(g, 'capW1');
        const R = ['cS', 'cSW', 'cW', 'cNW', 'cW', 'cSW']; g.enemy('ortiz', 'familiar', 'cS', { name: 'Alguacil Ortiz', seed: 3, route: R, sight: 12, wait: 2.6, speed: 1.35 }); g.enemy('benitez', 'familiar', [-21.3, 0, -3.9], { name: 'Familiar Benítez', seed: 5, route: R, sight: 13, wait: 2.6, speed: 1.35 });
        g.enemy('farol', 'familiar', 'cE', { name: 'Un familiar', seed: 9, route: ['cE', 'cNE', 'cN', 'cNE'], sight: 11, wait: 3, speed: 1.3 }); for (const id of ['ortiz', 'benitez', 'farol']) g.actor(id).setPassive(true);
      },
      async run(g) {
        const m = g.actor('madeja'), o = g.actor('ortiz'), b = g.actor('benitez'); g.objective('La voz humana: por la puerta del claustro', 'claustro'); await pick(g, 'claustro'); cinta(g, 'claustro');
        g.objective('Asómate al claustro', 'cIn'); await g.reach('cIn', { r: 1.6 }); g.music('sigilo');
        await g.cine(async () => { o.face(b.pos); b.face(o.pos); g.shot('cCam', '@ortiz', { fov: 34, move: [-0.03, 0, 0] }); await g.say('pareja', { cam: 'keep' }); });
        for (const id of ['ortiz', 'benitez', 'farol']) g.actor(id).setPassive(false); g.toast('Por el jardín no miran. Una naranja los entretiene (F).', { sec: 6 });
        g.objective('Cruza el claustro hasta la sala de la voz', 'voz'); await pick(g, 'voz'); g.despawn('ortiz', 'benitez', 'farol'); await g.reach('sIn', { r: 1.7 });
      } },

    { id: 'vozhumana', at: 'sIn',
      setup(g) { g.door('claustro').open(); cinta(g, 'claustro'); g.despawn('ortiz', 'benitez', 'farol'); g.door('voz').open(); madeja(g, 'sIn'); },
      async run(g) {
        const m = g.actor('madeja'); g.door('voz').close(); g.music('hilo'); await g.cine(async () => { g.shot('sCam1', 'sSello', { fov: 52, move: [-0.05, 0, -0.05] }); await g.say('voz', { cam: 'keep' }); });
        for (;;) { g.objective('Abre el lacre de la voz humana, de oído', 'sSello'); await g.use('lacreV', { at: g.pt('sTask').clone().setY(1.2), label: 'Escuchar el lacre', r: 2.2 }); g.player.setPose('hold'); const ok = await g.lockpick({ pins: 5, kind: 'abajo', title: 'La voz humana', notes: true, id: 'ch06/voz_humana' }); g.player.setPose(null); if (ok) break; }
        await g.cine(async () => {
          g.shot('sCam1', 'sSello', { fov: 52 }); lacre(g, 4); await g.wait(1.1);   /* first the seal that breaks, from where it can be seen: its sparks filled the next picture */ put(g, 'madeja', 'sMad'); m.face(g.pt('sSello')); g.shot('sCam2', '@madeja', { fov: 34, move: [0.02, 0, 0.02] }); await g.say('voces', { cam: 'keep' }); await g.wait(2); g.codex('vozhumana');
          g.door('voz').open(false); const o = g.spawn('ortiz', 'familiar', 'sOrt', { name: 'Alguacil Ortiz', seed: 3 }); g.player.faceTo = 0; m.face(o.pos); o.face(g.player.pos); g.release(); await g.say('ortiz'); await g.fadeOut(0.5); g.despawn('ortiz'); await g.fadeIn(0.6);
        }); m.follow(g.player, FOLLOW);
      } },

    { id: 'cripta', at: 'capW2',
      setup(g) { roto(g, 4); g.flag('organ_stops', 4); g.despawn('ortiz'); g.door('voz').open(); g.door('claustro').open(); cinta(g, 'claustro'); madeja(g, 'capW2'); coronel(g); },
      async run(g) {
        const m = g.actor('madeja'), M = g.actor('maese'), w = g.world, H = w.handles, G = g.eng.game;
        g.music('organo'); g.objective('Vuelve con Maese Pérez', 'lTop'); await g.reach('pie', { r: g.eng.bot ? 0.8 : 2, marker: false }); await g.reach('lTop', { r: 1.9 });   // the test player must step onto the stair, not walk beside it
        await g.cine(async () => {
          put(g, 'madeja', 'lMad'); m.face(M.pos); await g.walk('lEspe'); g.player.faceTo = Math.atan2(M.pos.x - g.player.pos.x, M.pos.z - g.player.pos.z); await g.say('vuelta'); M.setPose('play'); g.sfx('organ_chord'); g.shake(0.4);
          g.shot([2.6, 1.9, 9.4], [-0.4, 0.2, 6], { fov: 50, move: [-0.04, 0.05, 0] }); const t0 = g.time; tick(g, 'slab', () => { const k = Math.min(1, Math.max(0, (g.time - t0 - 2.5) / 4)); abrirLosa(g, k * k * (3 - 2 * k)); return k >= 1; }); await g.say('toca', { cam: 'keep' }); await g.until(() => H.slab.position.x < H.x0 - 1.7, { label: 'slab' }); abrirLosa(g);
        }); m.follow(g.player, FOLLOW);
        g.objective('Baja a la cripta de los Llavisés', 'cripta'); await g.use('bajar', { at: g.pt('cripta').clone().setY(0.6), label: 'Bajar', r: 2.2 }); await g.fadeOut(0.7); g.place('crIn'); put(g, 'madeja', 'crMad'); m.follow(g.player, FOLLOW); g.music('piedra'); await g.fadeIn(0.8);
        await g.cine(async () => { g.shot('crCam', 'crLook', { fov: 60, move: [-0.06, 0, -0.1] }); await g.say('cripta', { cam: 'keep' }); });
        let found = false, fails = 0, busy = false, nt = g.time + 1; tick(g, 'horn', () => { if (found) return true; if (g.time > nt && !busy) { nt = g.time + 4.2; g.sfx('organ_note', 'bocinaP', { pitch: tone(4), vol: 0.8 }); } return false; });
        const its = H.nichos.map((n, i) => g.thing('nicho' + i, n.pos, `Escuchar la caja: ${n.n}`, async () => { busy = true; g.sfx('organ_note', n.pos, { pitch: i === BUENO ? tone(4) : tone([0, 2, 6, 1, 7, 3][i % 6]) * 0.75, vol: i === BUENO ? 0.9 : 0.45 }); await g.wait(1); busy = false; nt = g.time + 1.2; if (i === BUENO) found = true; else if (++fails === 1) await g.say('nicho_mal'); else if (fails === 4) { g.toast('Fíjate en las primeras cajas, a la derecha.', { sec: 5 }); g.objective('Busca la caja que suena como la bocina', H.nichos[3].pos); } }, { r: 1.7 }));
        g.objective('Busca la caja que suena igual que la bocina'); await g.until(() => found, { label: 'niche', bot: () => { if (!G.hint) G.hint = { type: 'use', pos: its[BUENO].pos, it: its[BUENO] }; } }); G.hint = null; for (const i of its) i.enabled = false;
        await g.cine(async () => { m.stop(); g.release(); await g.say('nicho_bien'); g.music('st_key'); }); g.flag('keys', 3); g.give('key', 1, { name: 'La tercera llave: la Puerta Osario' }); G.hudCounts(); m.follow(g.player, FOLLOW);
        g.objective('Vuelve arriba con Maese Pérez', 'crUp'); await g.use('subir', { at: g.pt('crUp').clone().setY(-11.2), label: 'Subir a la iglesia', r: 2.2 }); await g.fadeOut(0.7);
      } },

    { id: 'lavoz', at: 'lTop',
      setup(g) { abrirLosa(g); g.flag('keys', 3); madeja(g, 'lMad', false); },
      async run(g) {
        const m = g.actor('madeja'), M = g.actor('maese'), w = g.world, H = w.handles, pl = g.player; g.objective(null);
        await g.cine(async () => {
          await g.fadeOut(0.1); g.place('lEspe'); put(g, 'madeja', 'lMad'); m.face(M.pos); pl.faceTo = Math.atan2(M.pos.x - pl.pos.x, M.pos.z - pl.pos.z); M.setPose('listen'); await g.fadeIn(0.8); await g.say('arriba');
          M.setPose('play'); g.music('silence', { sec: 0 }); g.shot('lCam3', 'tubos', { fov: 46, move: [0, 0.03, 0.02] }); await g.wait(2); await g.say('lavoz', { cam: 'keep' }); m.setPose('kneel'); g.shot('lCam2', '@madeja', { fov: 32, move: [-0.02, 0, -0.02] }); await g.wait(3.5); m.setPose(null); g.release();
          g.music('hilo'); await g.say('rabia'); if (g.flag('madeja_rage') === 'held') pl.setPose(null); await g.wait(1); await g.say('llaves');
        });
      } },

    { id: 'huida', at: 'lTop',
      setup(g) { madeja(g, 'lMad', false); if (!g.flag('madeja_rage')) g.flag('madeja_rage', 'held'); if (g.resuming) g.door('iglesia').close(); g.door('iglesia').lock(); },
      async run(g) {
        const m = g.actor('madeja'), M = g.actor('maese'), H = g.world.handles, G = g.eng.game; g.door('iglesia').close(); g.music('inquisicion');
        let alarm = true, mt = g.time + 1; tick(g, 'alarm', () => { const f = Math.sin(g.time * 7); H.alarma.forEach((l, i) => { l.intensity = !alarm ? 0 : Math.max(0, i % 2 ? -f : f) * (i > 1 ? 1.0 : 1.8); }); if (alarm && g.time > mt) { mt = g.time + 5; g.sfx('matraca', 'puerta', { vol: 0.8 }); } return !alarm; });
        g.spawn('benitez', 'familiar', 'fuera', { name: 'Familiar Benítez', seed: 5 });
        await g.cine(async () => { put(g, 'madeja', 'lMad'); m.face(M.pos); g.shot([1.5, 2.2, 4.5], [0, 3, 15], { fov: 56, move: [0, 0, 0.12] }); await g.wait(1.6); g.release(); await g.say('llaman'); m.walkTo(new THREE.Vector3(M.pos.x - 0.75, M.pos.y, M.pos.z + 0.35), { wait: false }); await g.wait(1.2); m.face(M.pos); g.shot('lCam', '@maese', { fov: 32, move: [0.03, 0, -0.02] }); await g.say('hilo', { cam: 'keep' }); M.setPose('play'); });
        m.follow(g.player, { dist: 1.7, speed: 5.4 }); g.objective('¡A la cripta, ligero!', 'cripta'); await g.reach('pie', { r: 2.2, marker: false }); await g.use('bajar', { at: g.pt('cripta').clone().setY(0.6), label: 'Bajar', r: 2.2 });
        await g.fadeOut(0.5); alarm = false; g.despawn('benitez'); g.place('crIn'); put(g, 'madeja', 'crMad'); m.follow(g.player, FOLLOW); g.sfx('door_slam', 'crIn', { vol: 0.6 }); await g.fadeIn(0.5);
        g.objective('Abre la puerta del río', g.world.doors.rio.lock); const talk = aside(g, 'rio1'); await g.reach('rioP', { r: 2, marker: false }); await pick(g, 'rio'); await talk;
        g.objective('Baja al río', g.world.points.rio); await g.reach(g.world.points.rio, { r: 2 });
        await g.cine(async () => {
          put(g, 'madeja', [-2.9, -12, -3.2]); m.face(g.pt([-2.9, -12, -4.2])); g.shot([-1.2, -10.1, -1.2], '@madeja', { fov: 40 }); g.door('rio').close(false); await g.say('rio2', { cam: 'keep' }); await g.fadeOut(0.5);
          g.music('organo'); g.place(g.world.points.rio); put(g, 'madeja', 'rioMad'); m.face(g.player.pos); g.player.faceTo = Math.PI; g.shot('rioCam2', 'rioCam', { fov: 58, move: [-0.1, 0, 0] }); await g.fadeIn(0.8); await g.wait(2.5); g.release(); await g.say('final');
          m.walkTo(g.pt('rioFin'), { speed: 1.5, wait: false }); g.shot('rioCam2', 'rioFin', { fov: 44, move: [0, 0.06, 0] }); await g.walk('rioFin'); await g.fadeOut(1.2);
        });
      } },
  ],
};
