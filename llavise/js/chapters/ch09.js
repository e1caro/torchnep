// Chapter 9 — La Giralda. Thirty-five ramps down in the dark, past the Office's lanterns; a weather vane who cannot
// choose; and four bells that change the wind.
import * as THREE from 'three';
import { ROT } from '../districts/giralda.js';
import { encuentro, onBody, frente, lentes } from './encuentro.js';
import { lienzo, letrerillo } from '../rotulo.js';

const EYES = { sight: 14, run: 5.2, speed: 1.4 }, FOLLOW = { dist: 1.5, speed: 5.4 }, COLD = 0xeaf0ff, HALF = Math.PI;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const tick = (g, label, fn) => { let last = g.time; g.until(() => { const t = g.time, dt = t - last; last = t; return fn(dt) === true; }, { timeout: 1e9, label }).catch(() => {}); };
/** Hamete's megaphone, from an election van of 1979. */
function megaphone(a, P) { let b = null; a.char.root.traverse(o => { if (!b && /(^|[ _])L[ _]?Hand$/i.test(o.name)) b = o; }); if (!b) return; const m = new THREE.Group(), o = P.megafono(), c = o.children[0]; m.add(o); a.megaphone = m; a.char.root.add(m); const p = new THREE.Vector3(), q = a.char.root; m.onBeforeRender = null; c.onBeforeRender = () => { b.getWorldPosition(p); q.worldToLocal(p); m.position.set(p.x, p.y + 0.02, p.z + 0.1); m.rotation.set(-1.5, 0, 0.1); m.updateMatrixWorld(); }; }
const madeja = (g, at) => { let q = at; if (g.resuming) { const p = g.pt(at), y = p.yaw ?? 0, c = g.eng.nav.closest(new THREE.Vector3(p.x - Math.sin(y) + Math.cos(y) * 0.9, p.y, p.z - Math.cos(y) - Math.sin(y) * 0.9), { x: 1, y: 1, z: 1 }); if (c) q = [c.x, c.y, c.z]; } const m = g.spawn('madeja', 'madeja', q, { pose: null }); m.follow(g.player, FOLLOW); return m; };
const untape = g => { const t = g.world.handles.cinta(); if (t) t.visible = false; };
const giganta = (g, yaw) => { const a = g.spawn('giganta', 'giganta', 'pivot', { name: 'La Giganta', fixed: true, yaw }); a.face(yaw); return a; };
const pair = (g, a, b, route, k = 0) => [a, b].forEach((id, i) => g.enemy(id, 'familiar', route[(k + i) % route.length], { ...EYES, seed: 6 + i * 8 + k, name: 'Familiar', route: k ? [...route.slice(k), ...route.slice(0, k)] : route, wait: 2.4 + i * 0.3 }));

// ---------- lanterns ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
/** The renderer lays lamps out once. After changing a lamp's place or strength, tell it. */
function relight(g, l, i) {
  const gfx = g.eng.gfx, k = l.intensity, glow = gfx.glow?.geometry.attributes, pools = gfx.pools; if (!glow || i < 0 || i >= glow.position.count) return;
  glow.position.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); glow.size.setX(i, k); glow.position.needsUpdate = glow.size.needsUpdate = true;
  const h = Math.max(0.5, l.pos.y - (l.ground ?? 0)), r = Math.min(11, Math.max(2.5, h * 2.6)) * (0.8 + 0.4 * k);
  pools.setMatrixAt(i, _m.compose(_p.set(l.pos.x, (l.ground ?? 0) + 0.03, l.pos.z), _q, _s.set(r, 1, r))); pools.setColorAt(i, _c.set(l.color ?? COLD).multiplyScalar(0.55 * Math.min(1.2, Math.max(0.25, 3.5 / h)) * k));
  pools.instanceMatrix.needsUpdate = true; if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  for (const p of gfx.pool) if (p.userData.lamp === i) { p.position.copy(l.pos); p.userData.base = k * 16; }
}
/** Everyone of the Office lights the ground before them: that is how you see a patrol coming round the turn. */
function carryLanterns(g) {
  const w = g.world, L = w.handles.carried, ix = L.map(l => w.lamps.indexOf(l));
  tick(g, 'lanterns', () => {
    const men = g.actors.list.filter(a => a.kind === 'familiar' && !a.hidden);
    L.forEach((l, n) => { const a = men[n], was = l.intensity; l.intensity = a ? (a.enemy && a.state === 'stunned' ? 0.06 : 0.8) : 0; if (!a && !was) return; if (a) { a.farol(l.pos, 0.3, 0.38, 2.0); l.ground = a.floor(l.pos.x, l.pos.z, a.vis.y - 0.3) ?? a.vis.y; } relight(g, l, ix[n]); });
  });
}
/** A bell rings and every flame round the belfry cowers. */
function gutter(g, sec, forever = false) {
  const w = g.world, H = w.handles; H.low ??= w.lamps.map((l, i) => ({ l, i, k: l.intensity })).filter(o => o.l.pos.y < -19 && o.l.pos.y > -27 && Math.abs(o.l.pos.x) < 20 && o.l.color === COLD && !H.carried.includes(o.l));
  H.dimTill = forever ? 1e9 : g.time + sec; if (H.dimming) return; H.dimming = true; let was = -1;
  tick(g, 'gutter', () => { const left = H.dimTill - g.time, k = left > 1 ? 0.05 : left > 0 ? 0.05 + 0.95 * (1 - left) * (Math.sin(g.time * 40) > 0 ? 1 : 0.4) : 1; if (Math.abs(k - was) > 0.02) { was = k; for (const o of H.low) { o.l.intensity = o.k * k; relight(g, o.l, o.i); } } if (left <= 0) { H.dimming = false; return true; } });
}

// ---------- the tower's own rules ----------
function rules(g) {
  const w = g.world, H = w.handles, pl = g.player; let fell = false;
  // the planks, and the ropes along both sides of them: they hold her in, or one wrong step on the stage is seventy metres
  H.kin = STAGE.map(([size, x, y, z]) => g.eng.phys.addKinematic(size, { x, y: H.stage.position.y + y, z }));
  tick(g, 'core', () => { if (!fell && !g.bot && pl.vel.y < -9 && w.inZone('torre', pl.pos)) { fell = true; g.fail('Setenta metros de hueco. Las naranjas suenan a gloria. Tú, no tanto.'); } });
  // on a spiral, somebody a whole turn above looks near: bring Madeja down
  tick(g, 'turns', () => { const m = g.actor('madeja'); if (m?.mode === 'follow' && m.agent && Math.abs(m.pos.y - pl.pos.y) > 3.6) { const c = g.eng.nav.closest(new THREE.Vector3(pl.pos.x - Math.sin(pl.yaw) * 1.8, pl.pos.y, pl.pos.z - Math.cos(pl.yaw) * 1.8), { x: 2, y: 1.2, z: 2 }); if (c) { m.agent.teleport(c); m.pos.set(c.x, c.y, c.z); m.vis.copy(m.pos); } } });
}
const STAGE = [[[7.9, 0.2, 2.6], 0, -0.1, 0], [[7.9, 1.5, 0.12], 0, 0.75, 1.3], [[7.9, 1.5, 0.12], 0, 0.75, -1.3]];
function stageTo(g, y, dt = 0) { const H = g.world.handles, P = g.eng.phys; H.stage.position.y = y; STAGE.forEach(([, x, dy, z], i) => { const p = { x, y: y + dy, z }; if (dt) P.moveKinematic(H.kin[i], p, H.stage.quaternion, dt); else P.setKinematic(H.kin[i], p, H.stage.quaternion); }); }
const bellOf = (g, k) => g.world.handles.bel.dyn('bell' + k), wrapOf = (g, k) => bellOf(g, k)?.getObjectByName('wrap' + k), swing = (g, k) => g.world.swingers.find(s => s.o === bellOf(g, k));
/** The cloth comes off and falls. */
function unwrap(g, k) { const o = wrapOf(g, k); if (!o || !o.visible) return; if (g.resuming) { o.visible = false; return; } g.sfx('wings', 'rope' + k); let v = 0; const y0 = o.position.y; tick(g, 'cloth', dt => { v += dt * 9; o.position.y -= v * dt; o.scale.multiplyScalar(1 - 0.5 * dt); if (o.position.y < y0 - 2.6) { o.visible = false; return true; } }); }
const TURN = [0, 0.7, 1.4, 2.3, HALF];
function ring(g, n, k) {
  const at = bellOf(g, k).getWorldPosition(new THREE.Vector3()), s = swing(g, k); g.sfx('bell_toll', at, { vol: 1 }); if (s) s.kick = 0.75; g.shake(0.35); g.burst(at, { n: 30, color: 0xffd27a, speed: 4, life: 1 }); gutter(g, 6.5);
  g.wait(2.6).then(() => { g.sfx('bell_toll', at, { vol: 0.6 }); if (s) s.kick = 0.5; }).catch(() => {});
  for (const e of g.actors.enemies) if (e.pos.distanceTo(at) < 32) e.stun(6);
  g.actor('giganta')?.face(TURN[n]); g.sfx('gate_creak', 'pivot'); g.sfx('wind_gust', 'pivot');
}
const chasers = g => { pair(g, 'farol5', 'farol6', ['pie', 't1', 't6', 't5', 't4', 't3', 't2', 'terraza'].map(n => g.pt(n))); };

// ---------- who else is about (optional) ----------
/** The Admiral on his suitcase, with his five journeys since he died, and the four bronze heralds who carry him. */
function colon(g) {
  const M = g.eng.M, tapa = g.world.handles.tapa; g.spawn('colon', 'folk', 'colon', { seed: 12901, sex: 'm', name: 'El de la maleta', fixed: true, pose: 'sit' });
  [['VALLADOLID\n1506', 'pluma', '#7a1f16', -0.15, 1.33, -0.2], ['SEVILLA\n1509', 'bastarda', '#1f3f7a', 0.13, 1.35, 0.16], ['STO. DOMINGO\n1544', 'plantilla', '#1d1510', -0.01, 1.27, 0.08], ['LA HABANA\n1796', 'brocha', '#0f5a4a', 0.16, 1.21, -0.14], ['SEVILLA\n1899', 'romana', '#1f3f7a', -0.14, 1.19, 0.2]].forEach(([t, mano, col, x, y, r], i) => {
    const c = lienzo(160, 96, k => { k.fillStyle = ['#e6d5a8', '#d8c8a0', '#e2cf9a', '#efe3c4', '#e6dcc0'][i]; k.fillRect(0, 0, 160, 96); k.strokeStyle = col; k.lineWidth = 4; k.strokeRect(5, 5, 150, 86); letrerillo(k, 14, 12, 132, 72, t, { mano, col }); }), q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Group(), e = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.07), new THREE.MeshStandardMaterial({ map: q, roughness: 0.9, side: THREE.DoubleSide })), h = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 4), M.cuerda); h.position.set(0, 0.065, -0.006); o.add(e, h); o.rotation.set(-0.15, x * 1.4, r); onBody(g, 'colon', o, [x, y, frente(g, 'colon', x, y) + 0.014]);
  });
  const poco = !!g.eng.gfx.light, bronce = poco ? new THREE.MeshStandardMaterial({ name: 'heraldo', color: 0x80521f, roughness: 0.42, metalness: 0.25 }) : M.bronce.clone(); if (!poco) bronce.color?.multiplyScalar(0.8); else bronce.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <opaque_fragment>', 'vec3 rr = reflect( - normalize( vViewPosition ), normal ); float br = 0.5 + 0.5 * sin( rr.y * 6.0 + rr.x * 3.4 + 0.6 ); outgoingLight *= mix( 0.3, 3.2, br * br * br );\n#include <opaque_fragment>'); }; /* with few means there is nothing round about for the metal to show, and they looked like friars in cloth */ [7753, 6037, 9469, 21481].forEach((seed, i) => { const id = 'heraldo' + i, a = g.spawn(id, 'folk', id, { seed, sex: 'm', name: 'Un heraldo', fixed: true, pose: i % 2 ? 'listen' : null }); a.char?.root.traverse(o => { if (o.isMesh) o.material = bronce; }); });
  let open = 0; tick(g, 'tapa', dt => { const to = g.flag('c9_caja') ? 1 : 0; if (open !== to) { open = Math.max(0, Math.min(1, open + Math.sign(to - open) * dt * 2.2)); tapa.rotation.x = -open * 1.9; } if (g.flag('c9_heraldos')) { g.flag('c9_heraldos', 0); [1, 0, 3, 2].forEach((j, i) => { const a = g.actor('heraldo' + i); a?.setPose(null); a?.face(g.pt('heraldo' + j)); }); } });
  encuentro(g, 'colon', '@colon', 'Abrir la caja', { stand: 'colEspe', from: 'colCam', to: 'colMira', fov: 46, r: 2.6, visit: 18 });
}
/** His son Hernando, who stayed at home and bought every book there was: one is missing. */
function hernando(g) {
  const M = g.eng.M; g.spawn('hernando', 'folk', 'hernando', { seed: 17893, sex: 'm', name: 'El de los libros', fixed: true, pose: 'point' });
  lentes(g, 'hernando');
  const plumon = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), canon = new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 0.5 });      // a goose quill behind each ear: the bare barrel forward, the vane behind, longer on one side and split here and there
  for (const s of [-1, 1]) {
    const f = new THREE.Group(), G = new THREE.BufferGeometry(), V = [], C = [], I = [], n = 44, L = 0.2, arc = y => -0.03 * y * y; for (let i = 0; i <= n; i++) { const y = i / n, full = Math.min(1, y / 0.12) ** 0.6 * Math.min(1, (1 - y) / 0.22) ** 0.75, cut = k => (Math.sin(i * k + s) > 0.93 ? 0.55 : 1) * (0.94 + 0.06 * Math.sin(i * 2.7 + k)), up = y * L + 0.035, z = arc(y); V.push(-0.0062 * full * cut(1.7), up + 0.008 * full, z - 0.0016, 0, up, z, 0.0105 * full * cut(2.3), up + 0.012 * full, z - 0.0022); const g = 0.8 - 0.22 * y; C.push(g, g * 0.97, g * 0.9, g * 0.72, g * 0.68, g * 0.6, g, g * 0.97, g * 0.9); }
    for (let i = 0; i < n; i++) for (const q of [0, 1]) { const a = i * 3 + q; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals();
    const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.06, 0], [0, 0.035, 0], [0, 0.035 + L * 0.5, arc(0.5)], [0, 0.03 + L, arc(1)]].map(q => new THREE.Vector3(...q))), 14, 0.0013, 5), canon); f.add(new THREE.Mesh(G, plumon), c); f.rotation.set(-1.02, s * 0.3, -s * 0.2); onBody(g, 'hernando', f, [s * 0.082, 0.078, 0.0], 'Head', { own: true });
  }
  encuentro(g, 'hernando', '@hernando', 'Hablar con el de los libros', { stand: 'herEspe', from: 'herCam', to: 'herMira', fov: 44, r: 2.6, visit: 18, after() { g.actor('hernando').setPose('point').face(Math.PI); } });
}
/** The three things that hang from the nave's ceiling, and the place their friend left. They swing; they stop when they hear of him. */
function colgaos(g) {
  const C = g.world.handles.colg, S = {}; for (const k in C) S[k] = g.world.swingers.find(s => s.o === C[k]);
  tick(g, 'colgaos', dt => { const f = g.flag('c9_colg') ?? 0; for (const k in S) { const s = S[k]; if (!s) continue; const to = k === 'hueco' ? (f === 2 ? 0.05 : 0.008) : f === 1 ? 0.001 : f === 2 ? 0.012 : 0.03; s.amp += (to - s.amp) * Math.min(1, dt * 1.6); } });
  encuentro(g, 'colgaos', 'techo', 'Mirar pal techo', { stand: 'colgEspe', face: 'colgMira', from: 'colgCam', to: 'colgMira', fov: 62, r: 2.4, visit: 14, after() { g.flag('c9_colg', 0); } });
}
/** Justa and Rufina with their hands on the tower, while the bells shake it. The same two of chapter 7. */
const sostienen = g => { if (g.actor('justa')) return; g.spawn('justa', 'folk', 'justa', { seed: 2943, sex: 'f', name: 'Justa', fixed: true, pose: 'point' }); g.spawn('rufina', 'folk', 'rufina', { seed: 18387, sex: 'f', name: 'Rufina', fixed: true, pose: 'point' }); };
const QUIEN = ['colon', 'hernando', 'heraldo0', 'heraldo1', 'heraldo2', 'heraldo3'];

// ---------- the chapter ----------
export default {
  title: 'La Giralda', sub: 'Patio de los Naranjos de Abajo · la víspera', district: 'giralda', music: 'giralda', start: 'start',
  caught: { familiar: '«Fuga, evasión, y pisar una rampa sin licencia. Por triplicao, haga usté el favor.»' },

  setup(g) {
    if ((g.flag('keys') ?? 0) < 9) { g.flag('keys', 9); g.eng.game.hudCounts(); }
    rules(g); carryLanterns(g);
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); g.spawn('quinto', 'folk', 'quinto', { seed: 818, sex: 'm', name: 'Quinto' });
    g.spawn('hamete', 'folk', 'hamete', { seed: 85, sex: 'm', name: 'Hamete' }); megaphone(g.actor('hamete'), g.eng.P);
    let met = false; g.thing('shop', '@paqui', 'Comprar', async () => { if (!met) { met = true; await g.say('paqui'); } await g.shop(); }, { r: 2.9 });
    g.loop('fountain', true, 'fuente');
    let more = false; g.thing('hamete', '@hamete', 'Hablar', async () => { if (g.world.handles.met && !more) { more = true; await g.say('hamete_mas'); } }).enabled = false;
  },

  beats: [
    // 1. The patio
    { id: 'patio', at: 'start',
      setup(g) { madeja(g, [-21, 45, 76]); colon(g); hernando(g); colgaos(g); },
      async run(g) {
        await g.cine(async () => { g.shot([-26.2, 46.6, 69.5], '@player', { fov: 42, move: [0.04, 0, 0.04] }); await g.wait(1); g.release(); await g.say('llegada'); g.codex('patio_naranjos'); });
        g.thing('edicto', 'edicto', 'Leer el edicto', () => g.say('edicto'), { once: true, r: 1.9 });
        g.objective('Busca la puerta de la torre', 'quinto'); await g.reach('quinto', { r: 3 });
        const q = g.actor('quinto'); q.face(g.player.pos); await g.cine(() => g.say('quinto'));
        g.objective('Fuerza la puerta de la torre', 'torre'); await g.reach('torreFuera', { r: 1.7 }); g.player.faceTo = HALF;
        g.player.setPose('kneel'); let ok = false; while (!ok) { ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'La puerta de la torre', id: 'giralda/torre' }); if (!ok) { g.player.setPose(null); await g.use('otravez', { at: 'torreFuera', label: 'Probar otra vez', r: 2.2 }); g.player.setPose('kneel'); } } g.player.setPose(null); g.player.faceTo = null;
        g.door('torre').open(false); untape(g); await aside(g, 'torre_abierta');
      } },

    // 2. The gallery at the head, and the first look down
    { id: 'galeria', at: 'torreFuera',
      setup(g) { g.door('torre').open(); untape(g); madeja(g, 'torreFuera'); for (const k of ['colon', 'hernando', 'colgaos']) { const it = g.world.it(k); if (it) it.enabled = false; } g.despawn(...QUIEN); },
      async run(g) {
        g.objective('Entra en la torre', 'brocal'); await g.reach('brocal', { r: 1.6 });
        await g.cine(async () => { g.shot([1.2, 47.4, 4.0], [-1.4, 20, -1.5], { fov: 62, move: [-0.12, 0, 0] }); g.sfx('wind_gust'); await g.wait(1.5); await g.say('galeria', { cam: 'keep' }); g.codex('giralda'); });
        g.objective('Baja por las rampas', 'l1'); await g.reach('l1', { r: 1.5 }); await aside(g, 'mirador1');
      } },

    // 3. The first pair
    { id: 'ronda', at: 'l1',
      setup(g) { madeja(g, 'l1'); pair(g, 'farol1', 'farol2', ['l6', 'l5', 'l4', 'l3', 'l2', 'l3', 'l4', 'l5'].map(n => g.pt(n)), 0); },
      async run(g) {
        g.music('sigilo'); g.objective('Escóndete en el cuarto de la tercera esquina', 'r3in'); aside(g, 'agua1');
        g.toast('C: andar despacito. Entre farol y farol, lo oscuro es tuyo.', { sec: 6 });
        await g.reach('r3', { r: 2.2 });
        const p1 = g.actor('farol1'), p2 = g.actor('farol2'), t0 = g.time;
        g.objective('Espera a que pasen y sigue bajando', null);
        await g.until(() => g.player.pos.y < 38 || g.time - t0 > 40 || (p1.pos.y > 39.8 && p2.pos.y > 39.8), { label: 'pass', bot: () => { if (g.time - t0 > 3) g.player.noise = 0; } , timeout: 45 });
        g.objective('Sigue bajando', 'l5'); await g.reach('l5', { r: 1.8 }); g.objective('Sigue bajando', 'l6'); await g.reach('l6', { r: 1.4 });
      } },

    // 4. Benítez and his barrier
    { id: 'control', at: 'l6',
      setup(g) { g.despawn('farol1', 'farol2'); madeja(g, 'l6'); g.enemy('benitez', 'familiar', 'puesto', { ...EYES, sight: 15, seed: 3, name: 'Familiar Benítez', sweep: 0.35 }); },
      async run(g) {
        const b = g.actor('benitez'), G = g.eng.game; g.calm();
        g.thing('cesta', 'cesta', 'Coger una naranja', () => { g.give('orange', 1); }, { r: 1.7 });
        g.objective('Asómate a la siguiente vuelta', 'l7'); await g.reach('l7', { r: 1.6 });
        g.safe(true); await g.cine(() => g.say('control')); g.safe(!!g.bot); g.calm(); if (!g.has('orange')) g.give('orange', 2, { name: 'Madeja te pasa dos naranjas' });
        // an orange down the core carries: he goes one turn down to look
        const seen = new Set(); const lure = () => { b.last = g.pt('ruido').clone(); b.fsm.changeTo('patrol'); b.fsm.changeTo('lured'); g.sfx('splat', 'ruido', { vol: 1 }); g.sfx('bell_small', 'ruido', { vol: 0.5 }); }; let lured = false, over = false;
        tick(g, 'orange', () => { if (over) return true; for (const t of G.thrown) { if (seen.has(t)) continue; const p = t.h.mesh.position; if (g.world.inZone('hueco', p) && p.y < b.pos.y + 2.6) { seen.add(t); if (!b.fsm.in('chase') && !b.fsm.in('stunned')) { lure(); lured = true; } } } });
        g.objective('Tira una naranja por el hueco', 'f7'); g.toast('F o botón derecho: apuntar y tirar. Por los arcos, al pozo.', { sec: 6 });
        await g.until(() => lured || g.player.pos.y < 26, { label: 'lure', timeout: 1e9, bot: () => { lure(); lured = true; } });
        aside(g, 'naranja_hueco'); g.objective('Baja detrás de él, hasta el cuarto', 'r10in'); await g.reach('r10', { r: 2.4 });
        const t0 = g.time; g.objective('Deja que vuelva a su sitio', null);
        await g.until(() => g.player.pos.y < 23.6 || b.pos.y > 25.4 && b.fsm.in('patrol') || g.time - t0 > 40, { label: 'back', timeout: 45, bot: () => { b.calm(); if (g.time - t0 > 4) b.teleport(g.pt('puesto')); } });
        g.objective('Sigue bajando', 'l12'); await g.reach('l12', { r: 1.6 }); over = true;
      } },

    // 5. The store of wrapped bells
    { id: 'campanas', at: 'l12',
      setup(g) { g.despawn('benitez'); madeja(g, 'l12'); },
      async run(g) {
        g.music('giralda'); g.objective('Sigue bajando', 'l14'); aside(g, 'cuenta_mitad'); await g.reach('l14', { r: 1.6 });
        g.objective('Mira en el cuarto', 'store'); await g.reach('store', { r: 1.8 });
        const h = g.actor('hamete'); h.face(g.player.pos); await g.cine(() => g.say('hamete')); g.world.handles.met = true; const it = g.world.it('hamete'); if (it) it.enabled = true; g.codex('almuedano'); g.codex('campanas');
      } },

    // 6. The fallen ramp, and the bell stage down the core
    { id: 'andamio', at: 'store',
      setup(g) { g.world.handles.met = true; madeja(g, 'store'); if (g.flag('freed_mateo')) g.spawn('mateo', 'mateo', 'mateo', { fixed: true, name: 'Mateo' }); },
      async run(g) {
        const w = g.world, H = w.handles, pl = g.player, mateo = g.flag('freed_mateo') ? g.actor('mateo') : null;
        g.objective('Baja al andamio del hueco', 'borde'); await g.reach('borde', { r: 1.2 });
        if (mateo) { await g.cine(() => g.say('mateo_peso')); H.cargas.forEach(c => { c.visible = false; }); }
        else {
          await g.cine(() => g.say('andamio_peso'));
          for (const i of [0, 1]) {
            const c = H.cargas[i]; g.objective(`Trae las campanas chicas (${i} de 2)`, 'carga' + (i + 1)); await g.use('carga' + (i + 1), { label: 'Coger la campana', r: 1.9 });
            let held = true; pl.slow = pl.hug = true; g.sfx('bell_small', '@player', { vol: 0.4 }); tick(g, 'carry', () => { if (!held) return true; c.position.set(pl.vis.x + Math.sin(pl.yaw) * 0.42, pl.vis.y + 0.75, pl.vis.z + Math.cos(pl.yaw) * 0.42); });
            g.objective('Llévala al andamio', 'borde'); try { await g.reach('l14', { r: 1.7, marker: false }); await g.use('soltar', { at: 'borde', label: 'Soltarla en el andamio', r: 1.6 }); } finally { held = false; pl.slow = pl.hug = false; }
            c.position.set(-1.4 - i * 1.1, H.stage.position.y, 0.4 - i * 0.7); g.sfx('crate', 'borde'); g.shake(0.1); if (i === 0) aside(g, 'carga_una'); else await aside(g, 'carga_dos');
          }
        }
        g.objective('Sube al andamio', 'tabla'); await g.reach('borde', { r: 1.3, marker: false }); await g.reach('tabla', { r: 1.2 });
        // down they go: everything on the planks goes with them
        const y0 = H.stage.position.y, y1 = y0 - 4, riders = []; g.despawn('madeja'); const m = g.spawn('madeja', 'madeja', 'tablaM', { fixed: true }); riders.push(m); if (mateo) riders.push(mateo);
        g.objective(null); g.hold(true); g.shot([-3.5, y0 + 3.2, -3.4], '@player', { fov: 58, move: [0.05, -0.36, 0] }); g.sfx('gate_creak', 'tabla'); g.shake(0.2); const talk = aside(g, 'bajando');
        const t0 = g.time, RIDE = g.bot ? 4 : 13; let k = 0, last = t0; await g.until(() => { const dt = Math.max(1 / 60, g.time - last); last = g.time; k = Math.min(1, (g.time - t0) / RIDE); const y = y0 + (y1 - y0) * k; stageTo(g, y, dt); for (const a of riders) { a.pos.y = y; a.vis.y = y; } if (!mateo) H.cargas.forEach(c => { c.position.y = y; }); return k >= 1; }, { timeout: 60, label: 'ride' });
        stageTo(g, y1); if (pl.pos.y < y1 - 0.3 || flat(pl.pos, { x: 0, z: 0 }) > 4.2) g.place([2.2, y1, 0]); g.sfx('crate', '@player'); g.shake(0.25); await talk; g.release(); g.hold(false);
        g.despawn('madeja'); madeja(g, 'bajo'); g.objective('Sigue bajando', 'bajo'); await g.reach([-3.4, y1, 0], { r: 1, marker: false }); await g.reach('bajo', { r: 1.2 });
        g.objective('Sigue bajando', 'l17'); await g.reach('l17', { r: 1.6 });
      } },

    // 7. The gate, with footsteps coming
    { id: 'reja', at: 'l17',
      setup(g) { if (g.resuming) stageTo(g, 12); g.despawn('mateo'); madeja(g, 'l17'); },
      async run(g) {
        const mercy = !!g.flag('mercy_ortiz'), m = g.actor('madeja'); g.objective('Sigue bajando', 'l19'); await g.reach('l19', { r: 1.6 }); g.objective('Sigue bajando', 'reja'); await g.reach('reja', { r: 2 });
        g.music('sigilo'); await g.cine(() => g.say('reja'));
        const o = g.spawn('ortiz', 'familiar', 'l17', { seed: 11, name: 'Alguacil Ortiz', char: { rank: 'alguacil' } }), b = g.spawn('benitez', 'familiar', 'f16', { seed: 3, name: 'Familiar Benítez' });
        o.walkTo(g.pt(mercy ? 'l18' : 'l19'), { speed: mercy ? 0.9 : 0.75, wait: false }); b.walkTo(g.pt('l18'), { speed: 0.8, wait: false }); if (mercy) aside(g, 'ortiz_paga');
        g.objective('Fuerza la reja antes de que lleguen', 'reja');
        for (let left = mercy ? 80 : 45; ;) {
          await g.reach('reja', { r: 1.9, marker: false }); const t0 = g.time; g.player.faceTo = ROT(20) * Math.PI / 180; g.player.setPose('kneel');
          const ok = await g.lockpick({ pins: 4, kind: 'bronce', title: 'La reja de la rampa veintiuna', id: 'giralda/reja', time: Math.max(12, Math.round(left)) }); g.player.setPose(null); g.player.faceTo = null; if (ok) break;
          left -= Math.max(8, g.time - t0); if (left <= 0) await g.fail('«Señora. La reja. Las manos. Y tiene usté derecho a confesar.»'); g.toast(`Te quedan unos ${Math.round(left)} segundos.`, { sec: 3 });
        }
        g.door('reja').open(false); g.sfx('gate_creak', 'reja'); g.objective('¡Pa dentro!', 'f20'); await g.reach('f20', { r: 1.5 });
        m.stop(); m.teleport(g.pt([g.pt('f20').x + 0.5, g.pt('f20').y, g.pt('f20').z])); g.door('reja').close(false); g.door('reja').lock(); await aside(g, 'reja_abierta');
        o.walkTo(g.pt('l17'), { speed: 1.2, wait: false }); b.walkTo(g.pt('l17'), { speed: 1.2, wait: false }); m.follow(g.player, FOLLOW);
        g.objective('Sigue bajando', 'l21'); await g.reach('l21', { r: 1.6 });
      } },

    // 8. Pairs, going up and coming down
    { id: 'pareja', at: 'l21',
      setup(g) { g.despawn('ortiz', 'benitez'); g.door('reja').close(true); madeja(g, 'l21'); pair(g, 'farol1', 'farol2', ['l25', 'l24', 'l23', 'l22', 'l23', 'l24'].map(n => g.pt(n))); },
      async run(g) {
        aside(g, 'pareja'); g.objective('Escóndete en el cuarto de la esquina', 'r22in'); await g.reach('r22', { r: 2.4 });
        g.objective('Baja sin que te vean', 'l24'); await g.reach('l24', { r: 1.8 }); g.objective('Baja sin que te vean', 'l26'); await g.reach('l26', { r: 1.4 });
      } },
    { id: 'ventana', at: 'l26',
      setup(g) { g.despawn('farol1', 'farol2'); madeja(g, 'l26'); },
      async run(g) {
        g.music('piedra'); const m = g.actor('madeja'); await g.wait(1); await g.cine(() => g.say('mirador2')); m.follow(g.player, FOLLOW);
        g.music('sigilo'); pair(g, 'farol3', 'farol4', ['l32', 'l31', 'l30', 'l29', 'l30', 'l31'].map(n => g.pt(n)));
        g.objective('Escóndete otra vez: vienen más', 'r30in'); await g.reach('l28', { r: 1.8, marker: false }); await g.reach('r30', { r: 2.4 });
        g.objective('Llega al final de la torre', 'l32'); await g.reach('l32', { r: 1.8 }); g.objective('Llega al final de la torre', 'l34'); await g.reach('l34', { r: 1.6 });
      } },

    // 9. La Giganta
    { id: 'giganta', at: 'l34',
      setup(g) { g.despawn('farol3', 'farol4'); madeja(g, 'l34'); giganta(g, 0); },
      async run(g) {
        const m = g.actor('madeja'), B = g.actor('giganta'); g.music('giralda'); g.objective('Sal a la terraza', 'abajo'); await g.reach('abajo', { r: 1.8 }); await g.say('abajo');
        g.objective('Entra en el campanario', 'frente'); await g.reach('pie', { r: 1.6, marker: false });
        await g.cine(async () => { g.shot([9, -20.5, 11], [0, -20.6, 25], { fov: 58, move: [-0.16, 0.03, 0] }); await g.wait(3.4); });
        await g.reach('frente', { r: 1.5 }); m.stop(); m.walkTo(g.pt('frenteM'), { speed: 2.4, wait: false });
        await g.cine(async () => { g.player.faceTo = 0; g.shot([0.2, -23.9, 20.2], '@giganta', { fov: 46, move: [-0.03, 0, 0] }); g.sfx('gate_creak', 'pivot'); await g.wait(1.6); g.release(); m.face(B.pos); await g.say('giganta'); g.codex('giraldillo'); });
      } },

    // 10. Two bells: one to cut, one to wind free
    { id: 'campanas1', at: 'frente',
      setup(g) { madeja(g, 'frenteM').stop(); giganta(g, 0); },
      async run(g) {
        const pl = g.player; g.actor('madeja').stop(); g.music('inquisicion'); aside(g, 'plan');
        g.objective('Campana del norte: corta la cuerda', 'rope2'); await g.use('corta', { at: 'rope2', label: 'Cortar la cuerda', r: 1.8 });
        pl.setPose('pick'); g.hold(true); g.sfx('grind', 'rope2', { vol: 0.4 }); await g.wait(1.4); g.hold(false); pl.setPose(null); unwrap(g, 2); g.objective('Tira', 'rope2'); await g.use('tira2', { at: 'rope2', label: 'Tirar de la soga', r: 1.8 }); ring(g, 1, 2);
        aside(g, 'suena1'); chasers(g);
        for (let k = 0; k < 3; k++) { g.objective(`Campana del sur: suelta el torno de fuera (${k} de 3)`, 'torno'); await g.use('torno', { at: 'torno', label: 'Girar el torno', r: 2 }); g.hold(true); pl.setPose('pick'); g.sfx('stone_move', 'torno'); g.shake(0.1); await g.wait(1.3); pl.setPose(null); g.hold(false); g.noise('torno', 13); }
        g.sfx('crate', 'rope0'); unwrap(g, 0); g.objective('¡Tira de la campana del sur!', 'rope0'); await g.use('tira0', { at: 'rope0', label: 'Tirar de la soga', r: 1.8 }); ring(g, 2, 0); await aside(g, 'suena2');
      } },

    // 11. Two more: one to climb to, one to catch on the swing
    { id: 'campanas2', at: 'rope0',
      setup(g) { unwrap(g, 2); unwrap(g, 0); madeja(g, 'frenteM').stop(); giganta(g, TURN[2]); if (g.resuming) chasers(g); sostienen(g); },
      async run(g) {
        const w = g.world, pl = g.player; g.music('inquisicion'); g.actor('madeja').stop();
        g.objective('Campana de levante: sube por el andamio de fuera', 'andamio'); await g.reach('andamioPie', { r: 2, marker: false }); await g.reach('andamio', { r: 1.3 });
        await g.use('tela', { at: 'andamio', label: 'Arrancar el paño', r: 1.8 }); unwrap(g, 1); g.sfx('pot_smash', 'andamio', { vol: 0.3 }); await g.wait(0.6); await g.use('empuja', { at: 'andamio', label: 'Empujar la campana', r: 1.8 }); pl.setPose('throw'); ring(g, 3, 1); await g.wait(0.5); pl.setPose(null); aside(g, 'suena3').then(() => g.wait(3)).then(() => aside(g, 'justa_rufina')).catch(() => {});
        // the west bell is dead weight: pull when it comes towards you, four times, and it goes over
        g.objective('Campana de poniente: tira cuando venga pa ti', 'rope3'); await g.reach('rope3', { r: 1.8 }); g.toast('Tira solo cuando la soga venga. A destiempo, pierdes el vuelo.', { sec: 5 });
        const s = swing(g, 3), side = () => Math.sin(w.t * 1.3 + (s?.ph ?? 0)) > 0.45; let n = 0, lastPull = -9; const pull = () => { if (w.t - lastPull < 1.8) return; lastPull = w.t; if (side()) { n++; g.sfx('gate_creak', 'rope3'); g.sfx('bell', 'rope3', { vol: 0.15 + n * 0.12 }); g.shake(0.06 * n); } else { n = Math.max(0, n - 1); g.sfx('pin_fail', 'rope3'); } };
        const it = g.thing('soga', 'rope3', 'Espera…', pull, { r: 2 });
        await g.until(() => { it.label = side() ? '¡TIRA!' : 'Espera…'; if (s) s.kick = Math.max(s.kick, n * 0.13); return n >= 4; }, { label: 'pull', timeout: 1e9, bot: () => { if (side()) pull(); } });
        it.enabled = false; unwrap(g, 3); ring(g, 4, 3);
      } },

    // 12. The wind turns
    { id: 'levante', at: 'frente',
      setup(g) { for (const k of [0, 1, 2, 3]) unwrap(g, k); madeja(g, 'frenteM').stop(); giganta(g, HALF); g.despawn('justa', 'rufina'); g.spawn('quinto', 'folk', 'quinto', { seed: 818, sex: 'm', name: 'Quinto' }); },
      async run(g) {
        const m = g.actor('madeja'), B = g.actor('giganta'); g.safe(true); gutter(g, 0, true); g.music('titulo', { now: true }); g.loop('wind', true, 'pivot'); for (const e of g.actors.enemies) e.stun(8);
        await g.wait(1.2); await g.fadeOut(0.5); g.despawn('farol5', 'farol6'); g.place('frente', 0); m.stop().teleport(g.pt('frenteM'), HALF); B.face(1.9);
        await g.cine(async () => {
          g.player.faceTo = 0; g.shot([-1.5, -22.6, 19.4], '@giganta', { fov: 46, move: [0.05, 0.01, 0] }); await g.fadeIn(0.8); g.wait(2.2).then(() => { B.face(HALF); g.shake(0.2); }).catch(() => {});
          for (const k of [0, 1, 2, 3]) { const s = swing(g, k); if (s) s.kick = 0.6; }
          await g.say('levante'); g.flag('keys', 10); g.flag('giganta_debt', 'owed'); g.eng.game.hudCounts(); g.sfx('key'); g.codex('levante');
        });
        g.music('giralda'); m.follow(g.player, FOLLOW); g.objective('Sal por la trampilla', 'hatch'); await g.reach('hatch', { r: 1.7 });
        await g.cine(async () => {
          const q = g.actor('quinto'); q.teleport(g.pt([-0.3, -24.95, 20.9])); q.face(g.player.pos); m.stop(); await g.say('salida'); g.music('st_end'); q.setPose(null);
          g.sfx('lock_open'); g.sfx('door_creak'); await g.fadeOut(1.6); g.loop('wind', false); g.sfx('gate_slam'); await g.wait(1.2);
        });
      } },
  ],
};
