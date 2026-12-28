// Chapter 3 — El Jueves. The market of Below: its rules, its lost property, a debt, a paper she does not have, and the raid.
import * as THREE from 'three';
import { BLOWN_OUT } from '../districts/jueves.js';
import { escribe, lienzo } from '../rotulo.js';

const KEEPERS = [ // id, place, seed, sex, name
  ['rocio', 'k_rocio', 12, 'f', 'Rocío'], ['angustias', 'k_angustias', 25, 'f', 'Angustias'], ['tiodelcandao', 'k_candao', 38, 'm', 'Tío del Candao'], ['custodio', 'k_custodio', 44, 'm', 'Custodio'], ['ninadelospeines', 'k_peines', 53, 'f', 'La de los Peines'],
  ['astronomo', 'k_astronomo', 61, 'm', 'Astrónomo'], ['quinto', 'k_quinto', 66, 'm', 'Quinto'], ['macarena', 'k_macarena', 69, 'f', 'Macarena'], ['juanma', 'k_juanma', 74, 'm', 'Juanma'], ['pto6', 'k6', 66, 'f', ''], ['pto12', 'k12', 72, 'f', ''], ['pto13', 'k13', 77, 'm', ''], ['pto18', 'k18', 83, 'f', ''], ['pto20', 'k20', 89, 'm', ''],
];
const HUDDLES = [[4.73, 12.82], [0.51, 15.84], [3.1, 1.1], [-10.2, -27.6], [-0.4, -17.2]];      // where people crouch together during the raid
const WARM = l => !l.shaft && ![0xfff1d0, 0x9db8ff, 0x3fd6c2].includes(l.color);

// ---------- the raid's light: lanterns that go with whoever carries them, and lanterns an orange can put out
function lanterns(g) {
  const w = g.world, L = w.lights, H = w.handles; if (w._watch) return w._watch; const st = w._watch = { carry: {}, onOut: null }; L.dedupe();
  (async () => {
    try {
      for (;;) {
        await g.frame();
        let i = 0; for (const id in st.carry) { const a = g.actor(id), l = H.carried[i++]; if (!l) break; if (!a || a.hidden || a.state === 'stunned') { if (l.pos.y > -900) L.move(l, 0, -1000, 0, -1000); } else L.move(l, a.vis.x + Math.sin(a.yaw) * 0.6, a.vis.y + 1.2, a.vis.z + Math.cos(a.yaw) * 0.6, a.vis.y); }
        for (; i < H.carried.length; i++) if (H.carried[i].pos.y > -900 && !H.carried[i].held) L.move(H.carried[i], 0, -1000, 0, -1000);
        for (const t of g.eng.game.thrown) { const p = t.h.mesh?.position; if (!p) continue; for (const e of [...H.eyes, ...H.posts]) if (!e.out && (e.up ?? true) && p.distanceTo(e.pos) < 0.62) out(g, e); }
      }
    } catch (e) { /* the chapter was left */ } finally { if (g.eng.world?.id !== 'jueves') for (const f of [w.M.llama, w.M.vidrio]) if (f.userData.ei0) f.emissiveIntensity = f.userData.ei0; }
  })();
  return st;
}
function out(g, e) { g.world.lights.douse(e); g.sfx('splat', e.pos); g.sfx('pot_smash', e.pos, { vol: 0.5 }); g.burst(e.pos, { n: 16, color: 0xfff1d0, speed: 2.5, life: 0.5 }); g.world._watch?.onOut?.(e); }

// ---------- several things to do in any order. list: [{ id, at, label, fn, done }]
async function several(g, list) {
  const left = new Set(list), hint = () => { const G = g.eng.game, t = [...left][0]; if (!t || G.hint?.it === t.it) return; G.hint = { type: 'use', pos: t.it.pos, it: t.it }; };
  for (const t of list) { const p = g.pt(t.at); g.ui.marker('ch03_' + t.id, () => new THREE.Vector3(p.x, p.y + 1.6, p.z), { label: t.label, kind: 'item' }); t.it = g.thing(t.id, t.at, t.label, async () => { g.ui.marker('ch03_' + t.id, null); await t.fn(g); left.delete(t); t.done?.(); }, { once: true, r: t.r ?? 1.9 }); }
  await g.until(() => !left.size, { label: 'several ' + list[0].id, bot: hint }); g.eng.game.hint = null;
}

// ---------- small props made for this chapter
/** A place on Paqui's counter, or before it: along the counter, height, and out towards the customer. */
function paquiBox(w, y, out = 0.48, along = -0.4) { const s = w.handles.stalls[11], a = s.rot; return [s.x + Math.sin(a) * out + Math.cos(a) * along, y, s.z + Math.cos(a) * out - Math.sin(a) * along]; }
function props(g) {
  const w = g.world; if (w._ch3) return w._ch3;
  const M = w.M, mat = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), mk = (geo, m, p = [0, 0, 0], r = [0, 0, 0]) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.rotation.set(...r); q.castShadow = true; q.receiveShadow = true; return q; }, put = (at, ry, ...ms) => { const G = new THREE.Group(); G.add(...ms); G.position.copy(at); G.rotation.y = ry; w.root.add(G); return G; };
  const c = w.handles.stalls[11].anchor('counter'), red = mat(0xa81c1c), paper = mat(0xe9dfc4), card = mat(0xb08a5c), green = mat(0x1f5a34), H = Math.PI / 2;
  const box = put(new THREE.Vector3(...paquiBox(w, c.y)), w.handles.stalls[11].rot - 0.07, mk(new THREE.BoxGeometry(0.34, 0.12, 0.2), card, [0, 0.06, 0]), mk(new THREE.BoxGeometry(0.355, 0.045, 0.215), mat(0x8a2f24), [0, 0.128, 0]), mk(new THREE.BoxGeometry(0.36, 0.153, 0.008), M.cuerda, [0, 0.077, 0]), mk(new THREE.BoxGeometry(0.008, 0.153, 0.22), M.cuerda, [0, 0.077, 0]), mk(new THREE.BoxGeometry(0.075, 0.002, 0.045), paper, [0.1, 0.156, 0.07], [0, 0.4, 0]));
  const hilo = put(g.pt('hilo'), 0.6, mk(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 14), red, [0, 0.075, 0], [H, 0, 0]), mk(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 14), M.maderaClara, [0, 0.075, 0.065], [H, 0, 0]), mk(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 14), M.maderaClara, [0, 0.075, -0.065], [H, 0, 0]), mk(new THREE.BoxGeometry(0.6, 0.007, 0.007), red, [0.33, 0.035, 0.02], [0, 0.3, 0]));
  const norte = put(g.pt('norte'), 0.3, mk(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20), M.bronce, [0, 0.03, 0]), mk(new THREE.ConeGeometry(0.03, 0.14, 4), red, [0, 0.065, -0.07], [-H, 0, 0]), mk(new THREE.ConeGeometry(0.03, 0.14, 4), M.plata, [0, 0.065, 0.07], [H, 0, 0]));
  const papeles = put(g.pt('papeles'), 0.5, mk(new THREE.BoxGeometry(0.22, 0.06, 0.31), paper, [0, 0.055, 0]), mk(new THREE.BoxGeometry(0.225, 0.064, 0.03), M.negro, [0, 0.055, 0]), mk(new THREE.BoxGeometry(0.02, 0.066, 0.09), green, [0.05, 0.055, 0.09]), mk(new THREE.BoxGeometry(0.06, 0.066, 0.02), green, [0.05, 0.055, 0.08]));
  box.visible = !!g.flag('caja_vista'); return w._ch3 = { box, hilo, norte, papeles };
}

// ---------- the Office is the police: its tape, its poster of her, its patrol car (from the second monument set when it has them)
function printed(w, m, h, draw, px = 512) { const c = lienzo(px, Math.round(px * h / w), draw), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide })); q.receiveShadow = true; return q; }
function police(g) {
  const w = g.world; if (w._police) return w._police; const U2 = g.eng.U2 ?? {}, put = (o, x, y, z, rot = 0) => { if (!o?.isObject3D) return null; o.position.set(x, y, z); o.rotation.y = rot * Math.PI / 180; w.root.add(o); return o; };
  const tape = (len, x, z, rot) => put(U2.cordon?.({ len }), x, 0, z, rot) ?? put(printed(len, 1, 0.11, (c, W, H) => { c.fillStyle = '#efece2'; c.fillRect(0, 0, W, H); for (let u = 6, i = 0; u < W; i++) u += H * 0.7 + escribe(c, 'SANTO OFICIO · NO PASAR', u, H * 0.8, H * 0.56, { mano: 'plantilla', col: '#16181c', al: 'izq', semilla: i, gasto: 'sello', k: 0.5 }); }, 2048), x, 1.05, z, rot);
  const poster = (x, y, z, rot) => put(U2.wanted?.({ stage: 1 }), x, y, z, rot) ?? put(printed(0.62, 1, 0.86, (c, W, H) => {
    c.fillStyle = '#d9cca6'; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#1b1712'; escribe(c, 'SE BUSCA', W / 2, H * 0.16, W * 0.13, { mano: 'bodega', col: '#1b1712', max: W * 0.86, gasto: 'papel' }); c.lineWidth = 5; c.lineCap = 'round';
    const l = (...p) => { c.beginPath(); c.moveTo(p[0] * W, p[1] * H); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * W, p[i + 1] * H); c.stroke(); };
    c.beginPath(); c.ellipse(W * 0.5, H * 0.4, W * 0.15, H * 0.15, 0.12, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) l(0.35 + i * 0.026, 0.3, 0.34 + i * 0.029, 0.24 + (i % 3) * 0.012); c.fillRect(W * 0.43, H * 0.37, 11, 11); c.fillRect(W * 0.55, H * 0.385, 17, 9); l(0.5, 0.39, 0.53, 0.43, 0.49, 0.43); l(0.42, 0.455, 0.49, 0.445, 0.57, 0.46); l(0.45, 0.49, 0.56, 0.485);
    c.fillStyle = '#c99a1c'; c.beginPath(); c.moveTo(W * 0.24, H * 0.72); c.lineTo(W * 0.33, H * 0.57); c.lineTo(W * 0.68, H * 0.57); c.lineTo(W * 0.78, H * 0.72); c.fill(); const L = { mano: 'bastarda', col: '#1b1712', max: W * 0.86 }; escribe(c, 'POR ABRIR', W / 2, H * 0.81, W * 0.068, { ...L, mano: 'bodega' }); escribe(c, 'Chaqueta amarilla. Reincidente.', W / 2, H * 0.875, W * 0.044, L); escribe(c, 'Se gratificará por triplicado.', W / 2, H * 0.93, W * 0.044, L);
  }), x, y, z, rot);
  const chair = put(U2.patrolChair?.(), 2.7, 0, 30, 180);
  // the cloths the stallholders drop over their stalls
  const st = w.handles.stalls.filter(s => !/afilador/.test(s.part?.name ?? '')), cloth = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 1, 0.025).translate(0, -0.5, 0), w.M.tela ?? w.M.toldo, st.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); cloth.castShadow = true; cloth.receiveShadow = true; cloth.frustumCulled = false; w.root.add(cloth);
  const drop = k => { st.forEach((s, i) => { const d = Math.max(0.001, Math.min(1, k * 2.2 - i / st.length * 1.2)); M4.compose(new THREE.Vector3(s.x + Math.sin(s.rot) * 0.86, 2.02, s.z + Math.cos(s.rot) * 0.86), Q.setFromAxisAngle(Y, s.rot), new THREE.Vector3(1, 1.95 * d, 1)); cloth.setMatrixAt(i, M4); }); cloth.instanceMatrix.needsUpdate = true; };
  const tapes = [tape(9, 2.62, 30.6, 0), tape(5, 3.6, -46.6, 0), tape(6, 20.6, -12.4, 90)], posters = [poster(23.92, 1.65, 8.12, 90), poster(-3.2, 1.7, 7.4, 91.7)];
  const all = [chair, ...tapes, ...posters, cloth].filter(Boolean); all.forEach(o => { o.visible = false; });
  return w._police = { chair, drop, show(papers = true) { all.forEach(o => { o.visible = papers || !posters.includes(o); }); } };
}

// ---------- two encounters nobody sends her to: Velázquez's water-seller, and three weavers of 1521 before a shut granary
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function saco(w) { // a sack of wheat, tied at the neck, with a card
  const G = new THREE.Group(), pr = [[0.001, 0], [0.2, 0.005], [0.27, 0.06], [0.3, 0.2], [0.292, 0.38], [0.262, 0.54], [0.19, 0.66], [0.085, 0.725], [0.07, 0.755], [0.1, 0.8], [0.15, 0.86], [0.13, 0.862], [0.001, 0.79]].map(p => new THREE.Vector2(...p)), geo = new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(40), 40), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), n = y > 0.6 ? 0.012 * Math.sin(a * 11) * Math.min(1, (y - 0.6) * 9) : 0.014 * Math.sin(a * 3 + y * 7) + 0.008 * Math.sin(a * 5 - y * 12), r = Math.hypot(x, z) || 1; P.setXYZ(i, x + x / r * n, y, z * 0.86 + z / r * n); } geo.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'); k.fillStyle = '#b49a6c'; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { k.fillStyle = `rgba(70,50,24,${0.16 + 0.12 * ((i * 7) % 5) / 5})`; k.fillRect(i, 0, 1.6, 256); k.fillStyle = `rgba(255,236,190,${0.1 + 0.1 * ((i * 3) % 7) / 7})`; k.fillRect(0, i, 256, 1.6); } const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(5, 3); map.anisotropy = 4;
  const s = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide })), t = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.012, 8, 24), w.M.cuerda); t.position.y = 0.742; t.rotation.x = Math.PI / 2; t.scale.y = 0.9; const card = printed(0.27, 1, 0.13, (q, W, H) => { q.fillStyle = '#e8dcbc'; q.fillRect(0, 0, W, H); q.strokeStyle = '#3a2c1c'; q.lineWidth = 6; q.strokeRect(8, 8, W - 16, H - 16); escribe(q, 'Reservao', W / 2, H * 0.66, H * 0.4, { mano: 'ligada', col: '#7a1c18', max: W * 0.84, giro: -0.05, gasto: 'papel', k: 0.6 }); }); card.position.set(0.02, 0.6, 0.245); card.rotation.set(-0.42, 0.05, 0.07);
  for (const m of [s, t]) { m.castShadow = m.receiveShadow = true; } G.add(s, t, card); return G;
}
function encuentros(g) {
  const w = g.world, st = w._enc = { done: new Set() }, put = (o, x, z, y = 0, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; w.root.add(o); return o; };
  g.spawn('aguador', 'aguador', [-0.55, 0, -21.3], { name: 'Aguador', fixed: true, yaw: 0.35 });
  g.spawn('tejedora', 'tejedora', [-27.7, 0, -26.75], { name: 'Tejedora', fixed: true, yaw: 1.25 }); g.spawn('tejedor', 'tejedor', [-27.9, 0, -29.75], { name: 'Tejedor', seed: 0, fixed: true, yaw: 1.75 }); g.spawn('tejedor2', 'tejedor', [-28.75, 0, -30.35], { name: 'Tejedor', seed: 1, fixed: true, yaw: 1.3 });
  if (!w._encP) { const P = w.P; w._encP = [put(P.cantaro({ kind: 'cantaro', seed: 11 }), -1.05, -21.05, 0, 0.6), put(P.cantaro({ kind: 'cantaro', seed: 14 }), -1.2, -21.5, 0, 2.2)]; w._saco = put(saco(w), -29.5, -28.62, 0.02, Math.PI / 2 + 0.12); const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.55), new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 1, envMapIntensity: 0.1 })); put(dark, -29.775, -28.6, 1.27, Math.PI / 2); w._saco.visible = false; }
  const ag = g.thing('aguador', '@aguador', 'Pedir un vaso de agua', async () => { ag.enabled = false; g.actor('aguador').face(g.player.pos); try { await g.say('aguador'); } finally { st.done.add('aguador'); g.actor('aguador')?.face(0.35); } }, { r: 2.2 });
  const open = () => { w._saco.visible = true; g.door('posito').open(true); };
  if (g.flag('pendon_hecho')) return open();
  let asked = false, busy = false; const pe = g.thing('pendon', [-27.7, 0, -28.5], 'Preguntar qué piden', async () => {
    if (busy) return; busy = true;
    try {
      if (!asked) { await g.say('pendon'); asked = true; pe.label = 'Abrirles el candao'; if (!g.flag('pendon_abre')) { await g.say('pendon_no'); st.done.add('pendon'); return; } }
      let ok = false; await g.cine(async () => {
        g.place([-28.75, 0, -28.55], -Math.PI / 2); g.player.setPose('kneel'); g.shot([-26.6, 1.7, -30.9], [-29.2, 1.0, -28.5], { fov: 44, move: [0, 0, 0.04] }); await g.wait(0.9);
        try { ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'El pósito', id: 'ch03/posito' }); } finally { g.player.setPose(null); }
        if (!ok) return; w._saco.visible = true; pe.enabled = false; g.flag('pendon_hecho', true); g.place([-28.45, 0, -27.8], -Math.PI / 2 - 0.55); g.door('posito').open(false); g.shot([-26.75, 1.85, -29.0], [-29.45, 0.78, -28.45], { fov: 47, move: [-0.07, -0.03, 0.01] }); await g.wait(1.6);
        await g.say('pendon_abierto', { cam: 'keep' });
      });
      if (ok) { g.give('duende', 3); st.done.add('pendon'); } else await g.say('pendon_no');
    } finally { busy = false; }
  }, { r: 2.3 });
}
/** The test player goes to see them too. */
async function visita(g, ids) { for (const id of ids) { const it = g.world.it(id); g.eng.game.hint = { type: 'use', pos: it.pos, it }; await g.until(() => g.world._enc.done.has(id), { label: 'encuentro ' + id, timeout: 120, bot: () => {} }); g.eng.game.hint = null; } }

// ---------- how the market stands once the raid has begun
function raided(g, posts, staged = false) {
  const w = g.world, L = w.lights; L.dark(); g.mood('below', BLOWN_OUT); for (const i of posts) L.plant(w.handles.posts[i]);
  for (const a of g.actors.list) if (a.isFolk) a.hide();
  for (const [id] of KEEPERS) g.actor(id)?.hide(); g.despawn('paqui', 'lagarto', 'portero', 'aguador', 'tejedora', 'tejedor', 'tejedor2');
  for (const id of ['afilador', 'angustias', 'peines', 'loteria', 'cintas', 'moderno', 'shop', 'cesto', 'portero', 'aguador', 'pendon']) { const it = w.it(id); if (it) it.enabled = false; }
  HUDDLES.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; g.spawn(`corro${i}_${k}`, 'folk', [x + Math.sin(a) * 0.55, 0, z + Math.cos(a) * 0.55], { seed: 200 + i * 7 + k, pose: 'kneel', fixed: true, solid: false, yaw: a + Math.PI, name: '' }); } });
  g.player.hiddenFrom = (e) => g.eng.world === w && !e.fsm.in('chase') && g.player.speed < 2.4 && HUDDLES.some(([x, z]) => Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < 1.35);
  const P = police(g); P.show(!staged); if (!staged) { P.drop(1); P.chair?.position.set(2.6, 0, 23.2); }
  g.music('sigilo'); g.loop('crowd', false);
}
const follow = (g, at, sp = 4.8) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); m.follow(g.player, { dist: 1.7, speed: sp }); return m; };
const open = (g, ...ids) => ids.forEach(id => g.door(id).open());
const free = (g, knot) => { g.say(knot, { free: true, cam: 'keep' }).catch(() => {}); };
const basket = g => g.thing('cesto', 'cesto', 'Coger naranjas', () => g.give('orange', 3, { name: 'Tres naranjas más' }), { r: 1.7 });
const ORTIZ = { seed: 2, char: { rank: 'alguacil' }, name: 'Alguacil Ortiz' }, BENITEZ = { seed: 5, name: 'Familiar Benítez' };

export default {
  title: 'El Jueves', sub: 'Sevilla de Abajo · la víspera', district: 'jueves', music: 'jueves', start: 'start',
  caught: { familiar: '«Haga usté el favor de no moverse, que ya está usté vista.» Y te ponen un sello.' },

  setup(g) {
    g.player.hiddenFrom = null; for (const id of ['dia', 'hora', 'hilo', 'norte', 'papeles']) g.ui.marker('ch03_' + id, null);
    for (const [id, at, seed, sex, name] of KEEPERS) g.spawn(id, 'folk', at, { seed, sex, name, fixed: true });
    g.spawn('paqui', 'folk', 'k_paqui', { seed: 7, name: 'Paqui', sex: 'f', fixed: true });
    g.spawn('portero', 'mendigo', 'portero', { seed: 5, pose: 'sit', name: 'Portero' });
    g.spawn('lagarto', 'lagarto', 'lagarto', { fixed: true }); g.spawn('giganta', 'giganta', 'giganta');
    g.spawn('ortiz', 'familiar', 'ortiz', ORTIZ); g.spawn('benitez', 'familiar', 'benitez', BENITEZ);
    g.loop('crowd', true, 'calle'); g.loop('fountain', true, 'fuente'); props(g); lanterns(g); encuentros(g);
    g.thing('portero', '@portero', 'Hablar', () => g.say('portero'), { once: true });
    for (const [id, label] of [['angustias', 'Mirar los vestíos'], ['peines', 'Mirar los peines'], ['afilador', 'Mirar el puesto'], ['cintas', 'Mirar las cintas'], ['moderno', 'Mediar en la discusión']]) g.thing(id, id === 'cintas' ? 'f_juanma' : id === 'moderno' ? 'f_quinto' : 'f_' + id, label, () => g.say(id), { once: true, r: 1.7 });
    g.thing('buzon', 'buzon', 'Mirar el buzón', () => g.say('buzon', { cam: 'keep' }), { once: true, r: 1.6 });
    g.thing('loteria', 'f_astronomo', 'Mirar los décimos', () => g.say('loteria'), { once: true, r: 1.7 });
  },

  beats: [
    { id: 'llegada', at: 'start',
      async run(g) {
        await g.cine(async () => {
          g.shot([5.4, 10.3, 53.4], [3, 11.6, 58.2], { fov: 46, move: [-0.08, 0.1, 0] }); g.music('silence', { sec: 0 }); g.sfx('stone_move'); await g.wait(2.4);
          g.walk('mirador').catch(() => {});
          g.shot([4.1, 12.3, 57.4], [2.2, 3.4, 20], { fov: 52, move: [-0.12, 0.12, -0.42] }); await g.wait(4.2); g.music('titulo', { now: true }); g.sfx('bell_small');
          g.shot([4.4, 9.9, 48.6], [1.8, 1.6, 12], { fov: 50, move: [-0.1, -0.03, -0.35] });
          await g.say('reveal');
          g.shot([4.6, 6.6, 31], [1, 1.8, -6], { fov: 52, move: [-0.3, -0.14, -1.5] }); await g.wait(4.2);
        });
        g.codex('el_jueves'); g.objective('Baja al mercao', 'pie'); await g.reach('pie', { r: 3.5 });
      } },

    { id: 'reglas', at: 'pie',
      async run(g) {
        g.objective('Entérate de dónde estás: pregunta el día y la hora', null);
        await several(g, [
          { id: 'dia', at: 'f_rocio', label: 'Preguntar el día', fn: () => g.say('dia') },
          { id: 'hora', at: 'f_custodio', label: 'Preguntar la hora', fn: () => g.say('hora') },
        ]);
        g.toast('Las naranjas se tiran con F o con el botón derecho. Donde caen, hacen ruido.', { sec: 6 });
      } },

    { id: 'paqui', at: 'calle',
      async run(g) {
        g.objective('Busca el puesto de los objetos perdíos, en la plaza', 'f_paqui');
        await g.use('paqui', { at: 'f_paqui', label: 'Hablar con la Paqui', r: 2 });
        const p = props(g); g.until(() => g.flag('caja_vista'), { timeout: 900 }).then(() => { p.box.visible = true; }).catch(() => {});
        await g.say('paqui'); g.flag('caja_vista', 1); p.box.visible = true;
        await g.cine(async () => { g.shot(paquiBox(g.world, p.box.position.y + 0.55, 1.45, -0.75), paquiBox(g.world, p.box.position.y + 0.08), { fov: 34, move: [-0.05, -0.01, 0] }); g.music('st_loss'); await g.wait(2.2); });
        await g.letter('La etiqueta', 'EFECTOS DE LA DIFUNTA.\nEsperanza Bravo, cerrajera. Santa Cruz. Dá por muerta la madrugá de la calor.\n\nContiene: un cepillo de dientes, media caja de ibuprofeno, tres tazas, un calcetín de cada, una foto de su madre en el monorraíl y un taladro que es del vecino.\nLa chaqueta la trae puesta la interesá.\n\nNo se entrega sin resguardo.');
        await g.say('paqui_caja'); await g.say('tienda'); await g.shop();
      } },

    { id: 'encargo', at: 'f_paqui',
      setup(g) { props(g).box.visible = true; g.thing('shop', 'f_paqui', 'Comprar', () => g.shop(), { r: 1.8 }); },
      async run(g) {
        if (g.bot) await visita(g, ['aguador', 'pendon']);
        const p = props(g); let n = 0; g.objective('Encuentra el hilo, el norte y los papeles (0 de 3)', null);
        const got = o => () => { o.visible = false; n++; g.objective(n < 3 ? `Encuentra el hilo, el norte y los papeles (${n} de 3)` : 'Llévaselo to a la Paqui', n < 3 ? null : 'f_paqui'); };
        await several(g, [
          { id: 'hilo', at: 'hilo', label: 'El hilo', fn: () => g.say('hilo', { cam: 'keep' }), done: got(p.hilo) },
          { id: 'norte', at: 'norte', label: 'El norte', fn: () => g.say('norte', { cam: 'keep' }), done: got(p.norte) },
          { id: 'papeles', at: 'papeles', label: 'Los papeles', fn: () => g.say('papeles', { cam: 'keep' }), done: got(p.papeles) },
        ]);
        g.world.it('shop').enabled = false;
        await g.use('paqui', { at: 'f_paqui', label: 'Darle a la Paqui lo suyo', r: 2 });
        g.music('bed'); await g.say('paqui_vuelta'); g.world.it('shop').enabled = true;
        g.toast('El puesto de la Paqui sigue abierto: vuelve cuando tengas duende.', { sec: 5 });
      } },

    { id: 'candao', at: 'plaza',
      setup(g) { const p = props(g); p.hilo.visible = p.norte.visible = p.papeles.visible = false; g.spawn('madeja', 'madeja', 'madeja'); },
      async run(g) {
        g.objective('Habla con el Tío del Candao, en la calle', 'f_candao');
        await g.use('candao', { at: 'f_candao', label: 'Hablar con el Tío del Candao', r: 2 }); await g.say('candao');
        g.world.doors.corral.opts.script = false; g.objective('Abre la puerta que nadie abre', 'corral');
        await g.through('corral'); g.bark('@tiodelcandao', '¡La ha abierto! ¡Que la ha abierto! ¡Mi barba!', 4); g.sfx('lock_open');
        g.objective('Busca a Madeja', '@madeja'); await g.until(() => [g.pt('corral'), g.actor('madeja').pos].some((q, i) => Math.hypot(q.x - g.player.pos.x, q.z - g.player.pos.z) < (i ? 3.2 : 2.2)), { label: 'madeja', bot: () => { g.eng.game.hint ??= { type: 'reach', pos: g.actor('madeja').pos }; } }); g.eng.game.hint = null;
        const m = g.actor('madeja'); m.face(g.player.pos); g.music('hilo'); await g.say('madeja');
        g.sfx('lock_open', 'atajo'); open(g, 'atajo'); follow(g, '@madeja');
      } },

    { id: 'lagarto', at: 'corral',
      setup(g) { open(g, 'corral', 'atajo'); g.world.doors.corral.opts.script = false; follow(g, 'madeja'); },
      async run(g) {
        const eyes = g.world.handles.eyes, m = g.actor('madeja'), aside = () => { m.stop(); m.walkTo(g.pt('lagartoM'), { wait: false }); };
        g.objective('Vuelve a la plaza por la calle Guadiana', 'arcoPlaza'); await g.reach('arcoPlaza', { r: 4 }); free(g, 'condenao');
        g.objective('Sube a las Gradas', 'gradas'); await g.reach('trato', { r: 2.2 });
        aside(); g.actor('lagarto').face(g.player.pos); await g.say('lagarto'); m.follow(g.player, { dist: 2.4, speed: 4 });
        basket(g); g.give('orange', 3, { quiet: true });
        const left = () => eyes.filter(e => !e.out), say = () => { const k = left().length; g.objective(k ? `Apaga los faroles blancos de un naranjazo (${3 - k} de 3)` : 'Vuelve con el Lagarto', k ? left()[0].pos.clone().setY(left()[0].pos.y - 1.2) : 'trato'); };
        lanterns(g).onOut = say; say(); g.toast('Mantén F o el botón derecho pa apuntar, y suelta pa tirar.', { sec: 6 });
        await g.until(() => !left().length, { label: 'white lanterns', timeout: g.bot ? 120 : 0, bot: () => { const e = left()[0], G = g.eng.game; if (!e) return; const p = new THREE.Vector3(e.pos.x - 1.6, 1.5, e.pos.z); if (Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z) < 2) out(g, e); else if (G.hint?.e !== e) G.hint = { type: 'reach', pos: p, e }; } });
        g.eng.game.hint = null; lanterns(g).onOut = null; await g.reach('trato', { r: 2.2 });
        aside(); g.music('st_joke'); await g.say('lagarto_trato'); m.follow(g.player, { dist: 1.7, speed: 4.8 });
      } },

    { id: 'cedula', at: 'gradas',
      setup(g) { if (g.resuming) { for (const e of g.world.handles.eyes) g.world.lights.douse(e); follow(g, 'trato'); } g.spawn('giganta', 'giganta', 'gigantaB').follow(g.player, { dist: 3, speed: 4.6, side: -1.4 }); basket(g); },
      async run(g) {
        g.objective('Ve al control, al fondo de la plaza', 'control'); free(g, 'camino'); await g.reach('control', { r: 2.4 });
        const m = g.actor('madeja'), G = g.actor('giganta'); m.walkTo(g.pt('controlM'), { wait: false }); G.walkTo(g.pt('controlG'), { wait: false }); g.actor('ortiz').face(g.player.pos);
        g.music('inquisicion'); await g.say('cedula');
      } },

    { id: 'redada', at: 'control',
      setup(g) { if (g.resuming) for (const [id, at] of [['madeja', 'controlM'], ['giganta', 'controlG']]) g.actor(id).stop().teleport(g.pt(at)); },
      async run(g) {
        const w = g.world, L = w.lights, W = lanterns(g), H = w.handles, m = g.actor('madeja'), G = g.actor('giganta'), t = s => g.eng.fast ? s * 0.1 : s, P = police(g); P.show(false); P.drop(0);
        await g.cine(async () => {
          g.shot([3.6, 8.4, -43], [1.4, 0.5, -14], { fov: 58, move: [0.25, 0.1, 0.5] }); g.sfx('bell_toll'); g.shake(0.25);
          for (const a of g.actors.list) if (a.isFolk) a.walkTo(g.pt(a.pos.x < 0 ? 'q5' : 'gradas'), { speed: 4.6, wait: false });
          const lines = g.say('redada', { cam: 'keep' }); lines.catch(() => {});
          const lit = w.lamps.filter(WARM).sort((a, b) => b.pos.z - a.pos.z), step = Math.ceil(lit.length / 14);
          for (let i = 0; i < lit.length; i += step) { for (const l of lit.slice(i, i + step)) L.off(l); g.sfx('ui_back', null, { vol: 0.3 }); P.drop(i / lit.length); await g.wait(0.13); }
          P.drop(1);
          raided(g, [], true);
          // lanterns coming down the stair she came by
          g.shot([0.2, 2.5, 16.5], [3, 5, 44], { fov: 50, move: [0.05, 0.02, 0.25] });
          const six = [0, 1, 2, 3, 4, 5].map(i => g.spawn('esc' + i, 'familiar', [i % 2 ? 4 : 2, 0, 41 + i * 1.7], { seed: 20 + i, fixed: true }));
          const yOf = z => z < 41.04 ? Math.max(0, Math.ceil((z - 32.4) / 0.36) * 0.2) : z < 44.24 ? 4.8 : Math.min(9.6, 4.8 + Math.ceil((z - 44.24) / 0.36) * 0.2), t0 = g.time;
          await g.until(() => { const s = g.time - t0; if (P.chair) { const k = Math.min(1, s / t(3.4)); P.chair.position.set(2.6, Math.abs(Math.sin(s * 9)) * 0.05 * (1 - k), 31 - 7.8 * (1 - (1 - k) ** 2)); } six.forEach((a, i) => { const z = 41 + i * 1.7 - s * 1.5; a.pos.set(i % 2 ? 4 : 2, yOf(z), z); a.yaw = a.faceTo = Math.PI; H.carried[6 + i].held = true; L.move(H.carried[6 + i], a.pos.x, a.pos.y + 1.3, z - 0.6, a.pos.y); }); return s > t(4); }, { label: 'stair' });
          six.forEach((a, i) => { H.carried[6 + i].held = false; g.despawn(a.id); }); await lines;
        });
        for (const i of [0, 1, 2, 3, 4, 6, 7]) L.plant(H.posts[i]);
        G.stop().teleport(g.pt('controlG')); m.follow(g.player, { dist: 1.7, speed: 6.4 });
        // two of them come after her; the others stay with La Giganta
        const b = g.enemy('benitez', 'familiar', [6.9, 0, -41.4], { ...BENITEZ, run: 5.1, sight: 20, route: ['q3', 'q4'] }), f = g.enemy('fam1', 'familiar', [0.9, 0, -42], { seed: 11, run: 4.9, sight: 20, route: ['q2', 'q1'] });
        W.carry = { benitez: 1, fam1: 1, ortiz: 1 }; for (const e of [b, f]) { e.setPassive(true); g.wait(1.6).then(() => { e.setPassive(false); e.aware = 1; e.last = g.player.pos.clone(); e.fsm.changeTo('chase'); }).catch(() => {}); }
        g.music('persecucion'); g.objective('¡Corre! Al corral de los relojes, en la calle Feria', 'x2'); g.toast(g.ui.touch ? 'Toca las flechas pa correr.' : 'Mantén Mayús pa correr.', { sec: 3 });
        const off = () => { w.it('vuelcoA').enabled = w.it('vuelcoB').enabled = false; };
        for (const [id, x] of [['vuelcoA', -0.95], ['vuelcoB', 3.85]]) g.thing(id, [x, 0, -12.4], 'Volcar los barriles', () => {
          for (const l of H.barrels) { const h = l.handle; if (h?.alive && Math.abs(h.mesh.position.x - x) < 2) g.eng.phys.setVelocity(h, { x: (Math.random() - 0.5) * 2, y: 2, z: -4.5 }, { x: -9, y: 0, z: 1 }); }
          const p = new THREE.Vector3(x, 0.2, -12.6); g.sfx('barrel', p); g.sfx('crate', p); g.shake(0.2); for (const e of g.actors.enemies) if (e.pos.distanceTo(g.player.pos) < 13) e.stun(4.5, g.player.pos); off();
        }, { once: true, r: 2.3 });
        await g.reach('x2', { r: 3 }); g.objective('Escóndete al fondo, en lo oscuro', 'relojes'); await g.reach('x1', { r: 3.5, marker: false }); off();
        // she is out of their sight: they look in, politely, and miss her
        g.music('sigilo'); g.despawn('fam1', 'benitez', 'ortiz');
        const s = g.enemy('benitez', 'familiar', 'x2', { ...BENITEZ, mute: true, route: ['x1', 'x3', 'x1', 'x2'], sight: 12, wait: 2.6, hear: 0.6, run: 5 }), o = g.spawn('ortiz', 'familiar', 'cruce', ORTIZ); o.walkTo(g.pt('x1'), { speed: 1.1, wait: false });
        await g.until(() => w.inZone('relojesOscuro', g.player.pos) && g.player.light < 0.34, { label: 'hidden', bot: () => { if (!g.eng.game.hint) g.eng.game.hint = { type: 'reach', pos: g.pt('relojes') }; } });
        g.eng.game.hint = null; g.objective('Quédate quieta y a oscuras', null); free(g, 'buscan');
        await g.wait(20); await g.until(() => !g.actors.enemies.some(e => e.fsm.in('chase') || e.fsm.in('suspect')), { label: 'lost her', bot: () => g.calm() });
        o.walkTo(g.pt('cruce'), { speed: 1.6, wait: false }); s.route = [g.pt('x2').clone()]; s.ri = 0; s.calm(); police(g).show(); await g.wait(6);
      } },

    { id: 'sombra', at: 'relojes',
      setup(g) {
        const W = lanterns(g), L = g.world.lights, posts = [0, 1, 2, 3, 4, 6, 7]; if (g.resuming) raided(g, posts); else for (const i of posts) L.plant(g.world.handles.posts[i]);
        g.despawn('giganta', 'ortiz', 'fam1', 'benitez'); open(g, 'corral', 'atajo'); follow(g, 'relojes2');
        W.carry = { benitez: 1, fam1: 1, fam2: 1, fam3: 1, fam4: 1 }; const o = { sight: 13, run: 5.2 };
        g.enemy('benitez', 'familiar', 'guardia', { ...BENITEZ, ...o, sweep: 0.9 });
        g.enemy('fam1', 'familiar', 'p2', { ...o, seed: 11, route: ['p2', 'p1', 'p2', 'p3', 'p4', 'p3'], wait: 2.4 });
        g.enemy('fam2', 'familiar', 'q1', { ...o, seed: 12, route: ['q1', 'q4', 'q3', 'q2'], wait: 2.2 });
        // they go in pairs: the second of each keeps a step behind and to the side
        const beside = l => l.map(id => { const p = g.pt(id); return new THREE.Vector3(p.x + 0.95, p.y, p.z + 1.1); });
        g.enemy('fam4', 'familiar', beside(['p2'])[0], { ...o, seed: 14, route: beside(['p2', 'p1', 'p2', 'p3', 'p4', 'p3']), wait: 2.4, mute: true });
        g.enemy('fam3', 'familiar', beside(['q1'])[0], { ...o, seed: 13, route: beside(['q1', 'q4', 'q3', 'q2']), wait: 2.2, mute: true });
      },
      async run(g) {
        if ((g.state.inv.orange ?? 0) < 2) g.give('orange', 2, { name: 'Dos naranjas del fondo del talego' });
        g.music('sigilo'); g.objective('Mira qué han pegao en la paré', 'cartel'); await g.reach('cartel', { r: 1.8 }); await g.say('cartel'); await g.say('plan'); g.objective('Cruza la calle y llega al corral sin que te vean', 'corral');
        g.toast('Métete entre la gente agachá y ve despacio (C): ahí no te distinguen. Un naranjazo apaga un farol blanco.', { sec: 8 });
        await g.until(() => g.world.inZone('candao', g.player.pos), { label: 'reach the corral', bot: () => { if (!g.eng.game.hint) g.eng.game.hint = { type: 'reach', pos: g.pt('corral') }; } });
        g.eng.game.hint = null;
      } },

    { id: 'arco', at: 'corral',
      setup(g) {
        const w = g.world, W = lanterns(g); g.despawn('benitez', 'fam1', 'fam2', 'fam3', 'fam4', 'ortiz'); if (g.resuming) follow(g, 'madeja'); W.carry = { ortiz: 1, benitez: 1, fam1: 1 }; g.player.hiddenFrom = null;
        w.lights.plant(w.handles.posts[5]); const t = g.actor('tiodelcandao'); if (t) { t.teleport(new THREE.Vector3(-9.5, 0, 6.4)); t.hide(false); t.face(-Math.PI / 2); }
        if (g.flag('ortiz_lied')) g.enemy('ortiz', 'familiar', 'r1', { ...ORTIZ, route: ['r1', 'r2', 'r3'], sight: 11, wait: 3, run: 4.9 }); else g.spawn('ortiz', 'familiar', 'pared', ORTIZ);
      },
      async run(g) {
        const w = g.world, m = g.actor('madeja'), o = g.actor('ortiz');
        g.objective('Vuelve al arco condenao', 'arco'); free(g, 'resuello');
        const a2 = g.pt('a2'), by = ['a2', 'arcoIn', 'arcoPlaza'].map(n => g.pt(n)), at = g.player.pos;   // down the alley from the corral, or round by the square
        await g.until(() => by.some(q => Math.hypot(at.x - q.x, at.z - q.z) < 3), { label: 'a2', bot: () => { g.eng.game.hint ??= { type: 'reach', pos: a2 }; } }); g.eng.game.hint = null;
        if (g.flag('ortiz_lied')) { free(g, 'ortiz_busca'); await g.reach('arco', { r: 2.4 }); o.setPassive(true); o.walkTo(g.pt('arcoMouth'), { speed: 3, wait: false }); }
        else { await g.reach('arcoIn', { r: 2.6, marker: false }); await g.say('ortiz_claro'); o.face(Math.PI / 2); g.objective('Abre el arco mientras cuenta', 'arco'); await g.reach('arco', { r: 2.4 }); }
        await g.say('arco');
        const b = g.spawn('benitez', 'familiar', 'q5', { ...BENITEZ, move: true }), f = g.spawn('fam1', 'familiar', 'q2', { seed: 11, move: true });
        free(g, 'prisa'); g.music('afiladores'); g.objective('Abre el arco antes de que lleguen', 'muerte'); await g.wait(2.5);
        b.walkTo(g.pt('arcoPlaza'), { speed: 0.55, wait: false }); f.walkTo(g.pt('arcoMouth'), { speed: 0.6, wait: false });
        for (;;) {
          await g.reach('arco', { r: 2.2, marker: false }); g.player.faceTo = Math.PI; g.player.setPose('kneel');
          let ok; try { ok = await g.lockpick({ pins: 4, kind: 'abajo', title: 'Un arco condenao', time: 55, id: 'ch03/arco' }); } finally { g.player.setPose(null); g.player.faceTo = null; }
          if (ok) break; if (b.pos.distanceTo(g.player.pos) < 7) await g.fail('La luz blanca te da en la espalda. En la chaqueta, pa ser exactos.');
        }
        g.door('muerte').open(); g.music('st_key'); g.sfx('lock_open'); g.objective('¡Pa dentro!', 'dentro'); m.follow(g.player, { dist: 1.1, speed: 6 }); g.spawn('giganta', 'giganta', 'dentroG');
        await g.reach('dentro', { r: 1.8 });
        await g.cine(async () => {
          lanterns(g).carry = {}; g.despawn('fam1', 'ortiz', 'benitez'); m.stop().teleport(g.pt('dentroM')); m.face(0); g.place('dentro', 0); g.actor('giganta').face(0);
          g.shot([-37.1, 1.55, -56.5], [-35.7, 1.5, -51.5], { fov: 48, move: [0.02, 0, -0.06] }); await g.wait(0.9);
          g.music('silence', { sec: 0 }); await g.say('cierre'); g.music('st_shut'); g.shot([-36.2, 1.9, -58.3], [-36.2, 2.75, -66.9], { fov: 38, move: [0, 0.03, -0.7] }); await g.wait(3.2); await g.fadeOut(2);
        });
        g.player.hiddenFrom = null;
      } },
  ],
};
