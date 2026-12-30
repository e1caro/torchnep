// Chapter 7 — Triana. A bridge of boats with a boat missing, the Office's checkpoint, a jar found by ear among ten thousand,
// a toll, and the last door: La Giganta turns with the wind and the keys are taken. End of Act II.
import * as THREE from 'three';
import { encuentro, onBody } from './encuentro.js';
import { lienzo, rotula } from '../rotulo.js';

const COLD = 0xeaf0ff, RED = 0xff2a1c, FOLLOW = { dist: 1.6, speed: 4.4 }, UP = new THREE.Vector3(0, 1, 0), HALF = Math.PI / 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z), _v = V(0, 0, 0), qy = a => new THREE.Quaternion().setFromAxisAngle(UP, a);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const tick = (g, label, fn) => { let last = g.time; g.until(() => { const dt = Math.min(0.1, g.time - last); last = g.time; fn(dt); return false; }, { timeout: 1e9, label }).catch(() => {}); };
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const madeja = (g, at) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const giganta = (g, at, o = {}) => g.spawn('giganta', 'giganta', at, { name: 'La Giganta', ...o });
const folk = (g, id, at, seed, sex, name, o = {}) => g.spawn(id, 'folk', at, { seed, sex, name, fixed: true, ...o });
/** Something to use, safe against being asked again while it is still busy (the test player asks every step). */
const thing = (g, id, at, label, fn, o) => { let busy = false; const it = g.thing(id, at, label, async () => { if (busy || !it.enabled) return; busy = true; try { await fn(it); } finally { busy = false; } }, o); return it; };
const hint = (g, it) => { const G = g.eng.game; if (G.hint?.it !== it) G.hint = { type: 'use', pos: it.pos, it }; };
const note = (g, at, pitch, o) => g.sfx('organ_note', at, { pitch, ...o });

/** A spot written in one of the district's scene frames (triana.js, FRAMES), in the level's metres. */
const at = (g, f, x, y, z) => { const p = g.world.handles.F[f].at(x, z); return [p[0], y, p[1]]; };

// ---------- lanterns that move and change colour ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(0, 0, 0), _c = new THREE.Color();
/** The renderer lays lamps out once. After changing a lamp's place, strength or colour, tell it. */
function relight(g, l) {
  const gfx = g.eng.gfx, i = g.world.lamps.indexOf(l), k = l.intensity, glow = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!glow || i < 0 || i >= glow.position.count) return;
  glow.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); glow.size.setX(i, k); glow.position.needsUpdate = glow.size.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k), (l.reach ?? 9) * 2);
  if (pools) { pools.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q, _s.set(r, 1, r))); pools.setColorAt(i, _c.set(l.color ?? COLD).multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k)); pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true; }
  for (const p of gfx.pool ?? []) if (p.userData.lamp === i) { p.position.copy(l.pos); p.color?.set(l.color ?? COLD); p.userData.base = k * 16; }
}
/** What goes on all the time: the bridge bobs, washing leans with the wind, officers' lanterns light their way, jars break. */
function world(g) {
  const w = g.world, H = w.handles, pl = g.player, phys = g.eng.phys, t0 = g.time; H.wind = 1; H.boat ??= 9; H.lean = 1; H.alarm = false; let safe = g.pt('start').clone(), warned = false, broke = false;
  tick(g, 'triana', dt => {
    const t = g.time; H.lean += clamp(H.wind - H.lean, -dt * 0.55, dt * 0.55);
    H.segs.forEach((s, i) => { s.position.y = Math.sin(t * 0.9 + i * 0.8) * 0.02; s.rotation.x = Math.sin(t * 0.7 + i * 1.3) * 0.008; if (i === 4) s.position.z = H.boat; });
    for (const r of H.ropa) r.o.rotation.x = (r.s || 0.35) * (0.34 * H.lean + 0.07 * Math.sin(t * 1.7 + r.ph) * Math.abs(H.lean));
    const men = g.actors.list.filter(a => a.kind === 'familiar' && !a.hidden);
    H.carried.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a ? 0.8 : 0; if (!a && !was) return; if (a) { a.farol(l.pos, 0.3, 0.38, 2.0); l.ground = a.floor(l.pos.x, l.pos.z, a.vis.y - 0.3) ?? a.vis.y; l.color = (H.alarm || a.state === 'chase') && Math.sin(t * 9 + n) > 0 ? RED : COLD; } relight(g, l); });
    if (H.alarm) H.cerco.forEach((l, n) => { l.intensity = 1.1; l.color = Math.sin(t * 9 + n * 1.3) > 0 ? RED : COLD; l.ground = 0; relight(g, l); });
    if (pl.grounded && pl.pos.y > -0.5) { if (!w.inZone('rio', pl.pos) || w.inZone('puente', pl.pos)) safe.copy(pl.pos); } else if (pl.pos.y < -0.8 && w.inZone('rio', pl.pos)) { g.sfx('splash', '@player'); pl.teleport(safe); if (!warned) { warned = true; g.toast('El agua te devuelve. Ni ella te quiere.'); } }
    if (t - t0 > 3) for (const h of [...phys.bodies]) {
      if (h.kind !== 'jar' || !h.alive) continue; const p = h.mesh.position; if (flat(p, pl.pos) > 16) continue;
      for (const o of g.eng.game.thrown) { const q = o.h.mesh?.position; if (q && !o.hitJar && q.distanceTo(p) < 0.5) { o.hitJar = true; phys.impulse(h, V(q.x < p.x ? 9 : -9, 2, 0)); } }
      if (phys.velocityOf(h, _v).length() < 2.2) continue;
      shatter(g, p.clone()); w.root.remove(h.mesh); phys.remove(h); g.noise(p, 14); if (!broke && g.actor('lanas') && !g.eng.game.inCine) { broke = true; aside(g, 'roto_mal'); }
    }
  });
}
const shatter = (g, at, n = 22) => { g.sfx('pot_smash', at); g.burst([at.x, at.y + 0.3, at.z], { n, color: 0xa8623c, speed: 2.8, life: 0.7 }); };

// Neighbours' seeds are picked for what they wear (people.js: the body of one century, the head of another, in the hands a third).

// ---------- things put right for whoever loads in the middle ----------
const wall = (g, key, size, pos) => { const H = g.world.handles; return H[key] ??= g.eng.phys.addKinematic(size, V(...pos), qy(0)); };
const unwall = (g, key) => { const k = g.world.handles[key]; if (k) g.eng.phys.setKinematic(k, V(0, -60, 0), qy(0)); };
const closeGap = g => { const H = g.world.handles; H.boat = 0; if (H.gapLamp) { H.gapLamp.intensity = 0.75; relight(g, H.gapLamp); } unwall(g, 'kGap'); };
const raise = g => { const b = g.world.handles.barrera; if (b) b.rotation.z = 1.25; unwall(g, 'kBar'); };
const poseCart = (g, x) => { const c = g.world.handles.carro, d = x - c.position.x; c.position.x = x; for (const r of c.userData.ruedas) r.rotation.z -= d / 0.455; };
/** Her hidden face of the cart: is the line from this man's eyes to the player cut by the load? */
const behind = (e, p, c) => { const hx = 1.35, hz = 0.95, x0 = e.x - c.x, z0 = e.z - c.z, dx = p.x - e.x, dz = p.z - e.z; let a = 0, b = 1; for (const [o, d, h] of [[x0, dx, hx], [z0, dz, hz]]) { if (Math.abs(d) < 1e-5) { if (Math.abs(o) > h) return false; continue; } let u = (-h - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); } return a <= b; };
const EYES = { sight: 13, run: 5, speed: 1.3 };
const men2 = g => {
  g.enemy('benitez', 'familiar', 'b1', { ...EYES, seed: 3, name: 'Benítez', route: ['b2', 'b3', 'b4', 'b1'], wait: 2.6 });
  g.enemy('fam1', 'familiar', 'f2', { ...EYES, seed: 6, route: ['f3', 'f4', 'f1', 'f2'], wait: 2.8 });
};
const men3 = g => {
  g.enemy('benitez', 'familiar', 'm2', { ...EYES, seed: 3, name: 'Benítez', route: ['m1', 'm2', 'm3'], wait: 3 });
  g.enemy('fam2', 'familiar', 'n1', { ...EYES, seed: 9, route: ['n2', 'n3', 'n4', 'n3', 'n2', 'n1'], wait: 2.4 });
  g.enemy('fam3', 'familiar', 'o1', { ...EYES, seed: 14, route: ['o2', 'o3', 'o2', 'o1'], wait: 3 });
};
/** The mark each potter left, for whoever carries the right candil. */
function marks(g) { const G = g.eng.game, pl = g.player; tick(g, 'marks', () => { for (const s of g.world.secrets ?? []) { const on = G.candilOn && flat(s.pos, pl.pos) < s.r; s.k += ((on ? 1 : 0) - s.k) * 0.06; s.mesh.visible = s.k > 0.01; s.mesh.material.opacity = s.k * (0.82 + 0.18 * Math.sin(g.time * 3 + s.pos.x)); } }); }
const sister = g => { const j = g.world.handles.jars.esc4; j.visible = true; g.world.handles.jars.suelta1.visible = false; };

// ---------- who else is about ----------
/** Rodrigo de Triana on his bollard, looking for land across the river, with what he is owed hung round his neck. */
function rodrigo(g) {
  if (g.actor('rodrigo')) return; folk(g, 'rodrigo', 'rodrigo', 1513, 'm', 'Rodrigo', { pose: 'listen' });
  const c = lienzo(160, 100, x => { x.fillStyle = '#b08a58'; x.fillRect(0, 0, 160, 100); x.strokeStyle = 'rgba(80,52,24,.35)'; for (let i = 0; i < 22; i++) { x.beginPath(); x.moveTo(0, i * 4.7); x.lineTo(160, i * 4.7 + 1); x.stroke(); } rotula(x, 10, 8, 140, 84, [{ t: 'SE ME', mano: 'brocha', col: '#241307' }, { t: 'DEBE', k: 1.25, mano: 'brocha', col: '#241307' }], {}); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Group(), back = g.eng.M.cuerda, face = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.008), [back, back, back, back, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), back]); card.add(face); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 5), back); q.position.set(s * 0.115, 0.22, -0.035); q.rotation.set(-0.25, 0, s * 0.24); card.add(q); } onBody(g, 'rodrigo', card, [-0.02, 1.15, 0.235]);
}
const deudaRodrigo = g => { rodrigo(g); encuentro(g, 'rodrigo', 'rodPie', 'Preguntarle qué ve', { stand: 'rodEspe', face: '@rodrigo', from: 'rodCam', to: 'rodMira', fov: 46, r: 2.8, visit: 18, after() { const a = g.actor('rodrigo'); a.faceTo = g.pt('rodrigo').yaw; a.setPose('listen'); } }); };
/** Justa and Rufina, who hold up the tower when it shakes and sell jugs when it does not. They are in chapter 9 again: the same seeds. */
function hermanas(g) {
  folk(g, 'justa', 'justa', 2943, 'f', 'Justa'); folk(g, 'rufina', 'rufina', 18387, 'f', 'Rufina');
  encuentro(g, 'justa_rufina', '@justa', 'Echar una mano', { stand: 'sanEspe', face: '@justa', from: 'sanCam', to: 'sanMira', fov: 48, r: 2.4, visit: 14, after() { g.give('botijo', 1, { name: 'Un botijo de las dos hermanas' }); } });
}

export default {
  title: 'Triana', sub: 'Al otro lao del río enterrao · la víspera', district: 'triana', music: 'triana', start: 'start',
  caught: { familiar: '«Queda usté detenía. Y el cántaro también.»' },

  setup(g) {
    const H = g.world.handles, F = g.flags; g.player.hiddenFrom = null;
    if ((F.keys ?? 0) < 3) g.flag('keys', 3); if (!F.candil) g.flag('candil', true); if (!F.by_ear) g.flag('by_ear', true); g.flag('keys_taken', false); g.eng.game.hudCounts();
    world(g); marks(g); H.jars.esc4.visible = false; poseCart(g, -15.6);
    wall(g, 'kGap', [3.4, 2.4, 5.5], at(g, 'B', 29.45, 1.1, 0));   // all of the missing stretch, from the edge of the planks
    wall(g, 'kBar', [3, 2.4, 0.3], at(g, 'B', 3.6, 1.2, 0)); wall(g, 'kCar', [2.4, 1.9, 1.5], [-15.6, 0.95, 0]);
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    folk(g, 'grumete', 'grumete', 1668, 'm', 'Grumete'); folk(g, 'zahra', 'zahra', 1364, 'f', 'Zahra');
    g.spawn('guardia', 'familiar', 'guardiaC', { seed: 5, name: 'Familiar' }); g.spawn('guardia2', 'familiar', 'guardia2', { seed: 8, name: 'Familiar' });
    g.thing('cartel', 'cartel', 'Mirar el cartel', () => g.say('cartel'), { r: 2, once: true });
    g.loop('river', true, at(g, 'B', 27, 0, 0));
  },

  beats: [
    { id: 'puente', at: 'start',
      setup(g) { madeja(g, 'startM'); giganta(g, 'startG').follow(g.player, { dist: 3.6, speed: 4 }); },
      async run(g) {
        await g.cine(async () => { g.shot('camStart', at(g, 'B', 20, 1.5, -6), { fov: 54, move: [0, 0.03, 0.12] }); g.wait(2).then(() => {}).catch(() => {}); await g.say('llegada'); g.codex('puente_barcas'); });
        g.objective('Cruza el puente de barcas', 'hueco'); await g.reach('puente', { r: 3 }); const talk = aside(g, 'veleta');
        g.objective('Cruza el puente de barcas', 'hueco'); await g.reach('hueco', { r: 2.2 }); await talk; g.actor('grumete').face(g.player.pos); await g.say('hueco');
        g.objective('Abre el candao del torno', 'torno'); let ok = false;
        while (!ok) { await g.use('torno', { at: 'torno', label: 'Forzar el candao', r: 1.9 }); g.player.setPose('kneel'); ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'El candao de «Por obras»', id: 'ch07/obras' }); g.player.setPose(null); }
        const H = g.world.handles, drum = H.torno?.dyn('drum');
        await g.cine(async () => {
          g.sfx('lock_open', 'torno'); g.shot(at(g, 'B', 37.5, 3.4, 3.6), at(g, 'B', 29.4, -0.3, 2.5), { fov: 56 }); g.sfx('gate_creak', 'torno'); const say = g.say('barca'), t0 = g.time;
          await g.until(() => { const k = clamp((g.time - t0) / (g.bot ? 1 : 5)); H.boat = 9 * (1 - k * k * (3 - 2 * k)); if (drum) drum.rotation.y = -k * 9; return k >= 1; }, { label: 'boat', bot: () => {} });
          g.sfx('crate', at(g, 'B', 29.4, 0, 0)); g.shake(0.25); g.burst(at(g, 'B', 29.4, -0.6, 0), { n: 30, color: 0xbfd4e0, speed: 2.4, life: 0.8 }); closeGap(g); await say;
        });
        await g.letter('Licencia de pasajero a Indias', 'Sevilla, a 9 de marzo de 1587.\n\nPase el portador, DIEGO RUIZ, grumete, soltero, de quince años y de buenos pies.\nLleva consigo UN LORO, que responde.\n\nVálida hasta que embarque.');
      } },

    { id: 'control', at: 'medio',
      setup(g) { closeGap(g); madeja(g, 'medio'); giganta(g, 'medio').follow(g.player, { dist: 3.6, speed: 4 }); rodrigo(g); },
      async run(g) {
        const m = g.actor('madeja'), B = g.actor('giganta'), H = g.world.handles; g.objective('Pasa el control del Santo Oficio', 'mostrador'); await g.reach('espeC', { r: 2.2 });
        B.stop(); m.stop(); m.walkTo(g.pt('madC'), { wait: false });
        await g.say('control'); B.teleport(g.pt('gigaC')); g.sfx('gate_creak', 'mostrador'); const b0 = H.barrera?.rotation.z ?? 0, t0 = g.time;
        await g.until(() => { const k = clamp((g.time - t0) / 1.2); if (H.barrera) H.barrera.rotation.z = b0 + (1.25 - b0) * k; return k >= 1; }, { label: 'pole', bot: () => {} }); raise(g);
        m.follow(g.player, FOLLOW); B.follow(g.player, { dist: 3.4, speed: 4 }); g.objective('Entra en Triana', 'tras'); await g.reach('tras', { r: 2 });
      } },

    { id: 'altozano', at: 'tras',
      setup(g) { raise(g); madeja(g, 'tras'); giganta(g, 'plazaG'); deudaRodrigo(g); },
      async run(g) {
        g.objective('Llega a la plaza', 'altozano'); await g.reach('altozano', { r: 2.4 }); const B = g.actor('giganta'); B.stop();
        await g.cine(async () => { await g.say('castillo'); }); g.codex('castillo_sanjorge'); B.walkTo(g.pt(at(g, 'A', -2.6, 0, -5.4)), { wait: false });
        g.objective('Métete en el taller de enfrente', 'zahraIn'); g.sfx('door_slam', at(g, 'A', -10, 0, -8)); const talk = aside(g, 'agua'); await g.reach('zahraIn', { r: 1.9 }); await talk;
      } },

    { id: 'escala', at: 'zahraIn',
      setup(g) { g.despawn('giganta', 'guardia', 'guardia2', 'rodrigo'); const r = g.world.it('rodrigo'); if (r) r.enabled = false; madeja(g, 'zahraIn'); },
      async run(g) {
        const H = g.world.handles, z = g.actor('zahra'), m = g.actor('madeja');
        g.spawn('guardia', 'familiar', 'multaP', { seed: 5, name: 'Familiar' }); z.teleport(g.pt('zahraM')); z.face(g.pt('multaP')); g.actor('guardia').face(z.pos);
        await g.cine(async () => { await g.say('multa'); z.teleport(g.pt('zahra')); g.despawn('guardia'); m.stop(); m.walkTo(g.pt('madZ'), { wait: false }); await g.walk(at(g, 'Z', -5, 0, 18.6)); z.face(g.player.pos); await g.say('zahra'); }); g.codex('alfareros'); m.follow(g.player, FOLLOW);
        g.objective('Escucha a los hermanos y busca a la que falta', 'banco');
        const S = [1, 9 / 8, 5 / 4, 4 / 3]; let done = false, heard = false;
        const scale = async () => { heard = true; for (let i = 0; i < 4; i++) { note(g, 'banco', S[i]); g.burst(at(g, 'Z', -5.8 + i * 0.7, 1.3, 22.4), { n: 5, color: 0xffd9a0, speed: 0.7, life: 0.5 }); await g.wait(0.55); } };
        thing(g, 'banco', at(g, 'Z', -4.4, 0.8, 22.2), 'Tocarlos en orden', async () => { await scale(); g.toast('Cuatro escalones. El que falta es el siguiente: ni el mismo, ni mu parriba.', { sec: 5 }); g.objective('Encuentra a la hermana que falta: el escalón siguiente'); }, { r: 1.9 });
        const L = [[4 / 3, 'mal_igual', 'Suena clavao al último hermano.'], [3 / 2, null, 'Suena un escalón por encima del último.'], [2, 'mal_alto', 'Suena agudísimo, mu lejos del último.']].map(([p, bad, text], i) => thing(g, 'suelta' + i, 'suelta' + i, 'Darle un toque', async it => {
          note(g, it.pos, p); await g.wait(0.9); g.toast(text, { sec: 4 }); const c = await g.choice(['Es esta', 'Dejarla donde está']); if (c) return;
          await scale(); note(g, it.pos, p); await g.wait(0.7); if (bad) { g.sfx('organ_wrong', it.pos, { vol: 0.5 }); aside(g, bad); return; } done = true;
        }, { r: 1.7 }));
        await g.until(() => done, { label: 'scale', timeout: 1200, help: () => heard ? L[1].pos : g.world.it('banco').pos, after: 70, bot: () => hint(g, heard ? L[1] : g.world.it('banco')) }); g.eng.game.hint = null; for (const it of [...L, g.world.it('banco')]) it.enabled = false;
        sister(g); g.sfx('organ_chord', 'banco'); g.fx('light', 'banco'); z.face(g.player.pos); await g.say('familia');
      } },

    { id: 'carro', at: 'carroIn',
      setup(g) { g.despawn('guardia', 'guardia2', 'giganta'); if (g.resuming) sister(g); madeja(g, 'carroIn'); g.enemy('familiar', 'familiar', 'guardia', { seed: 6, name: 'Familiar', sight: 27, fov: 90, sweep: 0.12, run: 5.2, mute: true, passive: true }); },
      async run(g) {
        const w = g.world, H = w.handles, c = H.carro, pl = g.player, e = g.actor('familiar'), m = g.actor('madeja'); g.objective('Sigue por la calle San Jorge', 'carroIn'); await g.reach('carroIn', { r: 1.6 });
        await g.cine(async () => { await g.say('carro'); }); g.music('sigilo'); e.setPassive(false); g.toast('Ponte detrás del carro y empuja. Lo que tapa el carro no lo ve el farol.', { sec: 6 });
        pl.hiddenFrom = f => g.eng.world === w && f === e && behind(e.pos, pl.pos, c.position); m.follow(pl, { dist: 1.1, speed: 4 });
        g.objective('Empuja a Manolo hasta la puerta del patio', () => V(c.position.x + 1.4, 1.2, 0)); let said = false, snd = 0; const end = g.pt('carroFin').x, k = H.kCar; let last = g.time;
        await g.until(() => {
          const dt = Math.min(0.05, g.time - last); last = g.time; const dx = pl.pos.x - c.position.x, on = pl.control && dx > 1 && dx < 2.15 && Math.abs(pl.pos.z) < 0.95 && pl.wish.x < -0.4;
          if (on) { poseCart(g, Math.max(end, c.position.x - 1.9 * dt)); if ((snd -= dt) <= 0) { snd = 0.8; g.sfx('gate_creak', c.position, { vol: 0.25 }); } }
          g.eng.phys.moveKinematic(k, V(c.position.x, 0.95, 0), qy(0), dt || 1 / 60);
          if (!said && c.position.x < -22) { said = true; aside(g, 'carro_va'); } return c.position.x <= end + 0.05;
        }, { label: 'cart', timeout: 900, bot: () => { const G = g.eng.game; if (G.hint?.type !== 'reach') G.hint = { type: 'reach', pos: () => V(c.position.x + 0.5, 0, 0) }; } }); g.eng.game.hint = null;
        if (c.position.x > end + 0.05) { poseCart(g, end); g.eng.phys.moveKinematic(k, V(end, 0.95, 0), qy(0), 1 / 60); }   // a quarter of an hour at it: somebody has pushed it the rest of the way
        g.objective('¡Adentro, por la puerta de la izquierda!', 'puerta2'); await g.reach('lucioIn', { r: 1.7 }); pl.hiddenFrom = null;
      } },

    { id: 'cuenta', at: 'lucioIn',
      setup(g) { g.despawn('familiar', 'giganta'); g.player.hiddenFrom = null; if (g.resuming) { poseCart(g, g.pt('carroFin').x); g.eng.phys.setKinematic(g.world.handles.kCar, V(g.pt('carroFin').x, 0.95, 0), qy(0)); } madeja(g, 'lucioIn'); folk(g, 'lucio', 'lucio', 1082, 'm', 'Lucio'); men2(g); },
      async run(g) {
        const G = g.eng.game, m = g.actor('madeja'), foes = ['benitez', 'fam1'].map(g.actor), H = g.world.handles; for (const e of foes) e.setPassive(true);
        await g.cine(async () => { m.stop(); m.walkTo(g.pt('madL'), { wait: false }); await g.say('cuenta'); }); for (const e of foes) e.setPassive(false); g.music('sigilo'); m.follow(g.player, { dist: 1.3, speed: 3.6 });
        g.objective('Busca el cántaro que lleva dos orejas', null); g.toast('Q: el candil enseña la marca del alfarero. Y a ti, a ellos. C: despacito.', { sec: 7 });
        let done = false; const P = { pez: 0.75, oreja: 1.2, mano: 0.9 };
        const its = g.world.secrets.map((s, i) => thing(g, s.id, s.id, 'Darle con el nudillo', async it => { if (s.kind === 'orejas') { note(g, it.pos, 3 / 2); done = true; return; } note(g, it.pos, P[s.kind] + i * 0.02); g.noise(it.pos, 5); aside(g, 'toque_' + s.kind); await g.wait(0.6); }, { r: 1.5 })), t0 = g.time; let helped = false;
        await g.until(() => { if (!helped && g.time - t0 > 150) { helped = true; g.objective('Busca el cántaro de las dos orejas, al fondo, a poniente', 'j4'); } return done; }, { label: 'twin', timeout: 1200, bot: () => { G.candilOn = true; hint(g, its[4]); } }); G.hint = null; for (const it of its) it.enabled = false; g.setGoal?.(null);
        for (const e of foes) e.setPassive(true); note(g, at(g, 'Q', -20, 1, -40), 3 / 2, { vol: 0.6 }); await g.say('melliza'); H.jars.j4.visible = false; for (const e of foes) { e.setPassive(false); e.calm(); }
        const d = g.world.doors.corral; d.locked = false; d.opts.script = false; g.objective('Sal al corral de vecinos', 'corral'); await g.through('corral'); await g.reach('corralIn', { r: 1.8 });
      } },

    { id: 'corral', at: 'corralIn',
      setup(g) {
        const H = g.world.handles; g.despawn('benitez', 'fam1', 'lucio'); H.jars.j4.visible = false; if (g.resuming) g.door('corral').open(); madeja(g, 'corralIn'); giganta(g, 'gigantaC', { fixed: true, pose: null });
        folk(g, 'ursula', 'ursula', 1422, 'f', 'Doña Úrsula'); folk(g, 'aleman', 'aleman', 1438, 'm', 'El Alemán'); folk(g, 'lanas', 'lanasC', 793, 'm', 'El Lañas');
      },
      async run(g) {
        const m = g.actor('madeja'), B = g.actor('giganta'); g.eng.game.candilOn = false; g.music('bed'); g.objective('Habla con los vecinos', 'corralC'); await g.reach('corralC', { r: 2 }); g.door('corral').close(false); B.face(g.player.pos);
        await g.cine(async () => { m.stop(); m.walkTo(g.pt('corralM'), { wait: false }); await g.say('corral'); g.music('hilo'); await g.say('hilo'); }); thread(g); m.follow(g.player, FOLLOW);
        const L = g.actor('lanas'); L.face(g.player.pos); g.objective('Habla con el Lañas', 'lanasC'); await g.reach('lanasC', { r: 2.4 }); await g.say('lanas');
        const d = g.world.doors.horno; d.locked = false; d.opts.script = false; g.objective('Entra en los hornos', 'horno'); await g.through('horno'); await g.reach('hornoIn', { r: 1.6 });
      } },

    { id: 'horno', at: 'hornoIn',
      setup(g) { if (g.resuming) g.door('horno').open(); thread(g); g.despawn('ursula', 'aleman', 'giganta'); madeja(g, 'hornoIn'); g.spawn('lanas', 'folk', 'lanasH', { seed: 793, sex: 'm', name: 'El Lañas', fixed: true, move: true }); men3(g); },
      async run(g) {
        const w = g.world, G = g.eng.game, pl = g.player, m = g.actor('madeja'), L = g.actor('lanas'), foes = ['benitez', 'fam2', 'fam3'].map(g.actor), H = w.handles; for (const e of foes) e.setPassive(true);
        g.door('horno').close(false); await g.cine(async () => { await g.say('horno'); }); for (const e of foes) e.setPassive(false); g.music('sigilo'); m.follow(pl, { dist: 1.3, speed: 3.6 });
        g.objective('Toca la melliza y sigue a la que contesta'); g.toast('Cada toque lo oye la hermana. Y también los del farol: toca y quítate.', { sec: 7 });
        const right = [5, 6, 8][Math.floor(Math.random() * 3)], mid = at(g, 'Q', -20, 0, -38), jar = g.pt('t' + right); let found = false, cool = 0;
        const strike = thing(g, 'melliza', '@player', 'Tocar la melliza', async () => {
          if (g.time < cool) return; cool = g.time + 2.2; note(g, '@player', 3 / 2); g.noise(pl.pos, 8.5); await g.wait(0.75);
          const d = flat(pl.pos, jar); note(g, jar, 3 / 2, { vol: clamp(1.25 - d / 22, 0.25, 1) }); g.toast(d < 3 ? 'Contesta aquí mismo. Tiembla el suelo.' : d < 6 ? 'Contesta casi encima.' : d < 11 ? 'Contesta. Más cerca.' : d < 17 ? 'Contesta bajito, por allí.' : 'Contesta lejísimos.', { sec: 3 });
          if (d < 11) g.burst([jar.x, 1.5, jar.z], { n: 14, color: 0xffd9a0, speed: 0.9, life: 1.1, gravity: -0.4 });
        }, { r: 2.6 });
        tick(g, 'carried jar', () => { if (strike.enabled) strike.pos.set(pl.pos.x + 1.9, pl.pos.y + 1, pl.pos.z); });
        const T = H.tin.map((t, i) => thing(g, 't' + i, 't' + i, 'Escuchar esta tinaja', async it => { if (i === right) { found = true; return; } note(g, it.pos, 0.5 + i * 0.03); g.noise(it.pos, 5); await g.wait(0.6); g.toast(['Esta suena a vacío.', 'Esta suena a aceite.', 'Esta no quiere saber na.'][i % 3], { sec: 2.5 }); }, { r: 1.75 }));
        await g.until(() => found, { label: 'jar', timeout: 1500, help: () => T[right].pos, after: 100, bot: () => hint(g, T[right]) }); G.hint = null; strike.enabled = false; for (const t of T) t.enabled = false;
        for (const e of foes) e.setPassive(true); G.candilOn = false; g.music('bed');
        await g.cine(async () => {
          const side = Math.atan2(mid[0] - jar.x, mid[2] - jar.z), to = (a, r) => g.eng.nav.closest(V(jar.x + Math.sin(side + a) * r, 0, jar.z + Math.cos(side + a) * r)) ?? pl.pos; await g.fadeOut(0.25); pl.teleport(to(0, 1.5)); m.stop(); m.teleport(to(-0.9, 2)); L.teleport(to(0.8, 1.9)); for (const a of [m, L]) a.face(jar); pl.yaw = Math.atan2(jar.x - pl.pos.x, jar.z - pl.pos.z); await g.fadeIn(0.25);
          await g.say('esta'); g.shake(0.2); shatter(g, V(jar.x, 0.8, jar.z), 60); H.tin[right].scale.y = 0.3; g.sfx('organ_chord', jar); await g.wait(1);
          await g.say('cuatro'); g.music('st_key'); g.flag('keys', 4); g.eng.game.hudCounts();
        });
        for (const e of foes) { e.setPassive(false); e.calm(); } g.noise(jar, 40); g.music('afiladores'); aside(g, 'huida'); L.walkTo(g.pt('n3'), { speed: 2.4, wait: false }); m.follow(pl, { dist: 1.2, speed: 5.2 });
        g.objective('¡Por la puerta de atrás!', 'salida'); await g.reach('salida', { r: 1.8 }); await g.reach('castilla', { r: 2 }); g.door('salida').close(false); g.door('salida').lock();
      } },

    { id: 'nino', at: 'castilla',
      setup(g) { g.despawn('benitez', 'fam2', 'fam3', 'lanas'); g.world.handles.wind = 1; g.eng.game.hudCounts(); madeja(g, 'castilla'); g.spawn('nino', 'mendigo', 'nino', { seed: 9, name: 'El Niño de las Monedas', fixed: true }); hermanas(g); giganta(g, 'gigantaP', { fixed: true });   /* there from now on: at the next scene she came out of the air before one's eyes */ },
      async run(g) {
        const N = g.actor('nino'), m = g.actor('madeja'); g.music('mendigos'); g.objective('Sigue la calle Castilla', 'ninoIn'); await g.reach('ninoIn', { r: 1.8 }); g.codex('justa_rufina');
        await g.cine(async () => { m.stop(); m.walkTo(g.pt('ninoM'), { wait: false }); N.face(g.player.pos); await g.say('nino'); }); g.codex('nino'); m.follow(g.player, FOLLOW);
        g.objective('Ve al postigo, al final de la calle', 'callejon'); await g.reach('callejon', { r: 2 }); g.codex('callejon_inquisicion');
      } },

    { id: 'postigo', at: 'callejon',
      setup(g) { madeja(g, 'callejon'); giganta(g, 'gigantaP', { fixed: true }); thread(g); g.flag('keys', 4); g.eng.game.hudCounts(); },
      async run(g) {
        const w = g.world, H = w.handles, pl = g.player, m = g.actor('madeja'), B = g.actor('giganta'); g.music('bed');
        g.objective('Llega al postigo', 'postigo'); await g.reach('postigo', { r: 1.9 }); m.stop(); m.walkTo(g.pt('madP'), { wait: false }); await g.say('postigo');
        let ok = false; while (!ok) { pl.setPose('kneel'); ok = await g.lockpick({ pins: 5, kind: 'plata', title: 'El postigo de San Jorge', id: 'triana/postigo' }); pl.setPose(null); if (!ok) await g.use('cerradura', { at: 'postigo', label: 'Otra vez', r: 2.4 }); }
        const cast = [['ortiz', 'ortizL', { seed: 11, char: { rank: 'alguacil' }, name: 'Alguacil Ortiz' }], ['benitez', 'benitezP', { seed: 3, name: 'Benítez' }], ...['fA', 'fB', 'fC', 'fD', 'fE', 'fF'].map((p, i) => ['cia' + i, p, { seed: 20 + i * 3 }])];
        await g.cine(async () => {
          g.sfx('lock_open', 'postigo'); await g.say('clic'); g.music('inquisicion');
          H.wind = 0; g.shot('camV', at(g, 'C', -9.6, 3.6, -54.4), { fov: 54 }); g.loop('wind', false); await g.wait(2.2); H.wind = -1.3; g.sfx('wind_gust', at(g, 'C', -8, 3, -56)); await g.wait(2.6);
          for (const [id, at, o] of cast) { const a = g.spawn(id, 'familiar', at, { ...o, fixed: true }); a.face(g.pt('espeP')); a.char?.setAlarm?.(2); } H.alarm = true; g.sfx('whistle', 'fA'); g.sfx('matraca', 'fE'); g.sfx('steel', 'fB'); g.shake(0.2);
          B.face(g.pt('espeP')); m.teleport(g.pt('madP2')); pl.teleport(g.pt('espeP')); pl.yaw = -HALF; g.shot('camF', at(g, 'C', -5, 1.5, -51.6), { fov: 58, move: [0.12, 0.04, 0.1] }); await g.wait(2.6); g.sfx('matraca', 'fC'); await g.say('faroles', { cam: 'keep' });
          g.shot(at(g, 'C', -9.2, 1.4, -53.4), at(g, 'C', -6.2, 5.2, -56), { fov: 50, move: [0, 0.05, 0] }); B.look = V(...at(g, 'C', -6, 20, -56)); await g.wait(2.4); g.music('silence', { sec: 0 }); await g.say('cambio', { cam: 'keep' });
          B.look = null; B.walkTo(g.pt('gigantaA'), { speed: 1.2, wait: false }); g.sfx('gate_creak', 'gigantaP'); g.shake(0.12); await g.wait(3); B.face(-HALF); g.release(); g.actor('ortiz').teleport(g.pt('ortizP')); await g.say('aparta');
          const mercy = !!g.flag('mercy_ortiz'), O = g.actor('ortiz');
          if (!mercy) {
            H.cuna.visible = false; g.sfx('crate', 'cunaPt'); g.shot(at(g, 'C', -11.4, 1.9, -56), at(g, 'C', -7.4, 0.7, -51.4), { fov: 54 }); const c = H.carro2, t0 = g.time;
            await g.until(() => { const k = clamp((g.time - t0) / 0.9), q = k * k; c.position.z = -49.5 - 2.5 * q; c.position.y = Math.max(0, 0.52 - 0.85 * q); c.rotation.z = -0.316 * (1 - clamp((q - 0.45) * 4)); for (const r of c.userData.ruedas) r.rotation.z -= 0.09; return k >= 1; }, { label: 'cart2', bot: () => {} }); c.userData.asienta?.();
            shatter(g, V(...at(g, 'C', -7.4, 0.9, -52.8)), 90); g.sfx('barrel', 'ortizP'); g.shake(0.5); g.burst(at(g, 'C', -7.4, 0.6, -52.8), { n: 60, color: 0xc9b79a, speed: 2, life: 1.6 }); O.teleport(g.pt(at(g, 'C', -8.9, 0, -53.6))); O.face(pl.pos); O.setPose('hurt'); await g.wait(1.6); g.release(); await g.say('golpe'); O.setPose(null);
          } else await g.say('quieta');
          await g.say('detenidas'); g.flag('keys_taken', true); g.eng.game.hudCounts();
          await furgon(g);
        });
      } },
  ],
};

/** Madeja's red thread on a bronze finger. It stays there. */
function thread(g) {
  const B = g.actor('giganta'); if (!B || B.hilo) return; if (g.resuming) g.flag('giganta_hilo', true); const hand = B.char.root.getObjectByName('faR') ?? B.char.root.getObjectByName('handR');
  if (!hand) return; const r = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.006, 6, 16), new THREE.MeshStandardMaterial({ color: 0xc01818, roughness: 0.8 })), s = hand.getWorldScale(V(1, 1, 1)), d = B.char.root.getObjectByName('gaR')?.position; if (d && hand.name === 'faR') { r.quaternion.setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); r.position.copy(d).multiplyScalar(0.55); } r.scale.setScalar(1 / Math.max(0.01, s.x)); hand.add(r); B.hilo = r;
}
/** Into the barred cart and through the door she opened herself; and who stays behind. */
async function furgon(g) {
  const w = g.world, H = w.handles, f = H.furgon, pl = g.player, m = g.actor('madeja'), B = g.actor('giganta'), roll = (x0, x1, sec) => { const t0 = g.time; return g.until(() => { const k = clamp((g.time - t0) / (g.bot ? 0.5 : sec)); if (f) f.position.x = x0 + (x1 - x0) * k; return k >= 1; }, { label: 'roll', bot: () => {} }); };
  await g.fadeOut(0.6); g.sfx('gate_slam', 'benitezP'); g.sfx('lock_shut', 'benitezP'); H.carro2.visible = false; H.carro2.userData.asienta?.(); pl.char.root.visible = false; m.hide(true); g.actor('ortiz').teleport(g.pt(at(g, 'C', -5.2, 0, -50.2))); g.actor('ortiz').face(HALF); g.actor('benitez').teleport(g.pt(at(g, 'C', -4.6, 0, -53.9))); g.actor('benitez').face(HALF); for (const id of ['cia0', 'cia1', 'cia2', 'cia3']) g.despawn(id);
  for (const l of H.cerco) { l.intensity = 0; relight(g, l); } H.alarm = false; H.dentro.intensity = 1.1; relight(g, H.dentro); g.door('postigo').open(false); g.music('hilo');
  if (f) { f.visible = true; f.position.set(-9.4, 0, -52); f.rotation.y = HALF; }
  try {
    const V0 = 0.32; g.shot(at(g, 'C', -9.9, 1.95, -52.1), at(g, 'C', -2, 1.9, -52), { fov: 62, move: [V0, 0, 0] }); await g.fadeIn(0.8); g.sfx('gate_creak', 'benitezP'); const r = roll(-9.4, -5.6, 3.8 / V0); await Promise.all([g.say('furgon', { cam: 'keep' }), r]);
    g.shot('camG', at(g, 'C', -6, 2.2, -54.6), { fov: 56 }); B.teleport(g.pt('gigantaA')); B.face(-HALF); await roll(-5.6, -1.2, 4); await g.fadeOut(0.3); if (f) f.visible = false; g.despawn('ortiz', 'benitez', 'cia4', 'cia5'); H.dentro.intensity = 0; relight(g, H.dentro); g.door('postigo').close(true); await g.fadeIn(0.4); g.sfx('gate_slam', 'postigo'); g.shake(0.3); await g.wait(1.6);
    g.sfx('wind_gust', 'gigantaA'); g.music('st_end'); await g.say('viento', { cam: 'keep' }); await g.wait(1); await g.fadeOut(1.6);
  } finally { pl.char.root.visible = true; }
}
