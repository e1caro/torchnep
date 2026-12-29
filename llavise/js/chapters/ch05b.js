// Chapter 5b — Extramuros. A customs house with three desks and one clerk, a walk along the wall between lanterns, a fence made of the doors
// of houses, a hatch, a thread thrown over it, and a turnstile that only turns one way. Nobody chases anybody here: lanterns look.
import * as THREE from 'three';
import { foco, sigue, ALTO } from '../muralla.js';
import { escribe, lienzo, marco, gasta } from '../rotulo.js';
import { BARB, CASA, TORNO } from '../districts/macarena.js';

const FOLLOW = { dist: 1.5, speed: 4.4 }, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), _r = V();
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = t => { t = clamp(t); return t * t * (3 - 2 * t); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aside = (g, knot) => g.say(knot, { free: true, cam: 'keep' }).catch(() => {});
const tick = (g, label, fn) => { let last = g.time; g.until(() => { const dt = Math.min(0.1, g.time - last); last = g.time; return fn(dt) === true; }, { timeout: 1e9, label }).catch(() => {}); };
const madeja = (g, at, follow = true) => { const m = g.spawn('madeja', 'madeja', at, { pose: null }); if (follow) m.follow(g.player, FOLLOW); return m; };
const put = (g, id, at) => { const p = g.pt(at), a = g.actor(id); a.stop(); a.setPose(null); a.teleport(p, p.yaw ?? null); return a; };
const mira = (g, p) => { const pl = g.player; pl.faceTo = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); };
const CASILLAS = ['ENTRADA', 'CONFORME', 'SALIDA'], MESA = ['uno', 'dos', 'tres'];

// ---------- what people carry ----------
const cosa = (g, n) => { const O = g.world.handles.O, m = new THREE.Mesh(O.pieza(n), O.cosas); m.castShadow = true; m.receiveShadow = true; return m; };
const lleva = (a, o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); a.char.root.add(o); return o; };
function delcanario(g, at) {
  const a = g.spawn('delcanario', 'mendigo', at, { seed: 2, name: 'El del canario', speed: 1.2 }); if (a.jaula) return a;
  const j = a.jaula = new THREE.Group(), c = a.canario = cosa(g, 'canario'); j.add(cosa(g, 'jaula'), c); c.position.set(0, 0.105, 0.02); lleva(a, j, 0.33, 0.40, 0.07); lleva(a, cosa(g, 'maleta'), -0.34, 0.30, 0.02, 0, PI / 2);
  let nt = g.time + 3; tick(g, 'canary', () => { if (g.actor('delcanario') !== a) return true; const s = g.time * 9; c.rotation.y = Math.sin(g.time * 0.7) * 0.7 + Math.sin(g.time * 2.3) * 0.3; c.position.y = 0.105 + Math.max(0, Math.sin(s)) * (nt - g.time > 6 ? 0.006 : 0.001); j.rotation.x = Math.sin(g.time * 1.6) * 0.03 * (1 + a.speed); if (g.time > nt && !a.hidden) { nt = g.time + 8 + Math.random() * 7; g.sfx('canario', a.pos, { vol: a.fuera ? 1 : 0.55 }); } return false; });
  return a;
}
function blanco(g, at = 'fuera1') {
  const a = g.spawn('blancowhite', 'blancowhite', at, { seed: 3, name: 'Blanco White', fixed: true }); if (a.paraguas) return a;
  const u = a.paraguas = new THREE.Group(); u.add(cosa(g, 'paraguas')); lleva(a, u, 0.13, 1.02, 0.35); a.k = 0; a.inclina = 0; a.cerrado = 0;
  tick(g, 'umbrella', dt => { if (g.actor('blancowhite') !== a) return true; if (a.pose === 'inclina') { a.setPose(null); a.inclina = 1.9; } a.inclina -= dt; const up = a.inclina > 0 ? 0.5 : a.sube === false ? 1 : 0; a.k += (up - a.k) * Math.min(1, dt * 2.6); u.rotation.set(lerp(-0.10, 1.12, a.k) + Math.sin(g.time * 0.9) * 0.015, 0, lerp(-0.06, 0, a.k)); u.position.set(lerp(0.13, 0.05, a.k), 1.02, lerp(0.35, 0.3, a.k)); const c = a.cerrado; u.children[0].scale.set(lerp(1, 0.16, c), 1, lerp(1, 0.16, c)); if (c > 0.5) { u.position.y = 0.05; u.rotation.x = 0.1; u.position.x = 0.36; } return false; });
  return a;
}
function fisico(g, at) {
  const a = g.spawn('fisico', 'tieso', at, { seed: 2, name: 'Físico', fixed: true, pose: null }); if (a.pizarra) return a; a.pizarra = lleva(a, cosa(g, 'pizarra'), 0.2, 1.0, 0.27, -0.35, 0.2, 0);
  // his arm, for when it comes in through the hatch: a black glove, a black sleeve, a sponge with vinegar
  const M = new THREE.MeshStandardMaterial({ color: 0x141316, roughness: 0.42 }), S = new THREE.MeshStandardMaterial({ color: 0x1d1a1c, roughness: 0.9 }), b = a.brazo = new THREE.Group(), cap = (r, l, x, y, z, rx, rz = 0, m = M) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); c.castShadow = true; b.add(c); };
  M.userData.own = S.userData.own = true; cap(0.052, 0.62, 0, 0.0, -0.46, PI / 2, 0, S); cap(0.034, 0.1, 0, 0, -0.06, PI / 2); { const c = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.009, 8, 18), M); c.position.z = -0.12; b.add(c); } const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(0.95, 0.5, 1.05), M); palm.position.z = 0.03; b.add(palm); for (let i = 0; i < 4; i++) { const x = -0.034 + i * 0.0225; cap(0.0105, 0.045, x, 0.002, 0.088, PI / 2 + 0.25); cap(0.0095, 0.035, x, -0.020, 0.128, PI / 2 + 0.95); } cap(0.012, 0.045, 0.052, -0.012, 0.05, PI / 2 + 0.35, -0.55); const e = cosa(g, 'esponja'); e.position.set(0, -0.055, 0.098); b.add(e); b.position.set(CASA + 0.45, 1.44, BARB - 0.7); b.visible = false; g.world.root.add(b); return a;
}
function vecina(g, at) { const a = g.spawn('vecina', 'folk', at, { seed: 75, sex: 'f', name: 'Vecina', fixed: true }); if (a.hilo) return a; const m = new THREE.MeshStandardMaterial({ color: 0xc77a78, roughness: 0.8 }); m.userData.own = true; const t = a.hilo = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.0045, 6, 30), m); (a.char.head ?? a.char.root).add(t); t.rotation.x = PI / 2 - 0.35; t.position.set(0, a.char.head ? 0.055 : a.height - 0.07, a.char.head ? -0.01 : 0); return a; }
function tomasa(g) { const a = g.spawn('tiatomasa', 'folk', 'torre_blanca', { seed: 28, sex: 'f', name: 'Tía Tomasa', fixed: true }); if (!a.escoba) { a.char.root.scale.setScalar(0.86); a.height *= 0.86; a.escoba = lleva(a, cosa(g, 'escoba'), -0.36, 0.02, 0.16, 0.05, 0, 0.05); a.escoba.scale.setScalar(1.12); } return a; }
function aduanero(g, at = 'mesa1') { return g.spawn('aduanero', 'familiar', at, { seed: 4, name: 'Aduanero', speed: 1.9 }); }

// ---------- the place ----------
/** The fence is not to be seen before its time: from the walk it is only the lights that are seen. */
const vallado = (g, on) => { const H = g.world.handles; for (const o of H.valla) o.visible = on; H.tablas.visible = !on; for (const o of H.bajas) o.visible = on; };
const ventanillo = (g, on) => { const H = g.world.handles; H.tapaA = on ? 1 : 0; if (g.resuming) H.tapaK = H.tapaA; };
function lugar(g) {
  const w = g.world, H = w.handles, cam = g.eng.gfx.camera, pl = g.player; H.tapaK = 0; H.tapaA = 0; H.gozne = 0; let ruido = g.time + 6;
  tick(g, 'place', dt => {
    H.luces.late(g.time, innerHeight * Math.min(devicePixelRatio, 2)); H.fuego.t.value = g.time; H.tapaK += (H.tapaA - H.tapaK) * Math.min(1, dt * 3.4); H.tapa.rotation.x = -2.25 * H.tapaK;
    // a camera that stands where somebody's eyes are does not see that body; and the glove that came in is not to be seen from behind
    { const C = g.eng.cam, ojos = a => a && C.mode === 'cine' && C.pos.distanceTo(a.head) < 0.62; for (const a of [pl, g.actor('madeja')]) { if (!a) continue; const no = ojos(a); if (no || a.tapado) { if (a === pl) a.char.root.visible = !no; else for (const c of a.char.root.children) c.visible = !no; } a.tapado = no; } const b = g.actor('fisico')?.brazo; if (b) b.position.y = C.mode === 'cine' && C.pos.z < BARB ? -5 : 1.43 + 0.008 * Math.sin(g.time * 2); }
    H.velas.forEach((l, i) => { l.intensity = 0.85 * (0.86 + 0.1 * Math.sin(g.time * (5 + i)) + 0.06 * Math.sin(g.time * 13 + i * 2)); });
    // who is outside: a cough, a card on a sheet, the lid of a pot
    if (g.time > ruido) { ruido = g.time + 5 + Math.random() * 8; const near = pl.pos.z < 3 || pl.pos.y > 4; if (near) { const s = ['tos', 'tos', 'naipes', 'tapadera'][Math.floor(Math.random() * 4)]; _p.set(clamp(pl.pos.x + (Math.random() - 0.5) * 16, -10, 90), 0.4, Math.min(pl.pos.z, 0) - 14 - Math.random() * 6); g.sfx(s, _p.clone(), { vol: 0.75 }); } }
    return false;
  });
}

/** Whoever talks through the hatch. The one who stands at it is seen from outside, in the frame of the hatch; those outside, from where that one's eyes are. quien: the player or Madeja; null ends it. */
function ventana(g, quien) {
  const cam = g.eng.cam, pl = g.player, m = g.actor('madeja'), P = g.eng.story.plano, X = CASA + 0.45, L = V(), S = { k: null, cine: null }; pl.film = null; if (m) m.film = null; if (!quien) return; let film = null;
  const pon = (k, p, to, fov, o) => { if (S.k === k && cam.mode === 'cine' && cam.cine === S.cine) return true; cam.shot(p, to, { fov, ...o }); S.k = k; S.cine = cam.cine; return true; };
  film = (who, to) => {
    if (who === quien) return pon('dentro', V(X + 0.45, 1.60, BARB - 1.95), () => L.set(quien.head.x + 0.02, 1.43, quien.head.z), 27);
    if (who.pos.z < BARB) return pon(who.id, V(X, 1.54, BARB + 0.66), () => L.set(lerp(X, who.head.x, 0.7), who.head.y - 0.16, who.head.z), 44, { move: V(0, 0, -0.012) });
    pl.film = m.film = null; S.k = null; try { return P.frame(who, quien); } finally { pl.film = m.film = film; }      // the other one, who is inside too: as in any talk
  }; pl.film = film; if (m) m.film = film;
}

// ---------- the lanterns of the towers ----------
function faroles(g) {
  const w = g.world, H = w.handles, T = H.T, F = H.F = {}; let seen = 0; w.tramo = null; w.ultima = 't7';
  for (const [k, a] of [['t7', 1.3], ['t6', 1.3], ['t5', -1.3]]) { const f = T[k], p = f.p(a, f.techo, 0.55); const n = w.lamps.length; F[k] = foco(w, H.O, p[0], p[1], p[2]); F[k].f = f; void n; const q = f.p(a - Math.sign(a) * 0.8, f.techo, -0.2), e = g.spawn('guarda_' + k, 'familiar', [q[0], q[1], q[2]], { seed: 5 + k.charCodeAt(1), fixed: true, name: 'Familiar' }); e.yaw = f.yaw + (a > 0 ? PI / 2 : -PI / 2); e.faceTo = e.yaw; }
  // where each one looks: along the walk and back (barre), out over the field (campo), or where a scene says (H.F.t7.a)
  const L = { t7: [H.lB, 2.6, 13.2, 1], t6: [H.lC, 0.6, 7.6, 1], t5: [H.lD, 0, 0, -1] }; L.t5 = [H.lD, 10.2, 3.4, 1];
  tick(g, 'lanterns', dt => {
    for (const k in F) { const f = F[k]; if (f.a) { f.meta = f.a; } else {
      const [l, a0, a1] = L[k], C = 9.4, u = ((g.time + { t7: 0, t6: 3.1, t5: 5.4 }[k]) % C) / C; f.pasa = u < 0.5;                                       // a little under five seconds on the walk, a little under five away
      const s = u < 0.06 ? 0 : u < 0.44 ? sst((u - 0.06) / 0.38) : 1; if (u < 0.5) { const p = l.p(lerp(a0, a1, s), ALTO, 0.1); f.meta = _p.set(p[0], ALTO, p[2]).clone(); } else { const v = (u - 0.5) / 0.5, p = l.p(lerp(a1, a0, v), 0, lerp(-13, -19, Math.sin(v * PI))); f.meta = V(p[0], 0, p[2]); } }
      f.q ??= f.meta.clone(); f.q.lerp(f.meta, Math.min(1, dt * (f.vel ?? 5.5))); f.apunta(f.q, f.q.y); }
    sigue(w, Object.values(F).map(f => f.lamp));
    if (!w.tramo || g.bot || w.pillada || g.eng.game.failing) { seen = 0; return false; }
    const pl = g.player, dentro = ['t7', 't6', 't5'].some(k => flat(pl.pos, _r.set(T[k].x, 0, T[k].z)) < 2.35); let hit = false; if (!dentro && pl.pos.y > ALTO - 1 && pl.control) for (const k in F) { const f = F[k]; if (f.on && Math.abs(f.q.y - ALTO) < 1.5 && flat(f.q, pl.pos) < f.r * 1.05) hit = true; }
    if (hit && !seen) { g.sfx('alert', pl.pos); g.bark('@player', '...!', 0.8); } seen = hit ? seen + dt : Math.max(0, seen - dt * 1.5); g.eng.game.tension = clamp(seen * 2); if (seen > 0.44) { seen = 0; pillada(g).catch(() => {}); } return false;
  });
}
/** Seen on the walk: they send her back to the last tower she was in. Nobody is arrested for being on a wall. */
async function pillada(g) {
  const w = g.world, pl = g.player; w.pillada = true; g.hold(true); g.sfx('whistle', pl.pos); g.shake(0.2); g.eng.game.tension = 0;
  try { await g.wait(0.35); await g.fadeOut(0.45); const p = g.pt(w.ultima); g.place(p, w.haciaE); const m = g.actor('madeja'); m?.teleport(g.pt(w.ultima)); m?.follow(pl, FOLLOW); g.toast('«Sin pase de ida y vuelta no se está. Haga usté el favor de no estar.»', { sec: 4.5 }); await g.fadeIn(0.6); } finally { w.pillada = false; g.hold(false); }
}
/** A lock on the wall: she works it with the lantern coming back. */
async function cerradura(g, id, knot, o) {
  const d = g.world.doors[id], pl = g.player; let dicho = null;
  for (;;) { await g.use('cerradura_' + id, { at: d.lock, label: 'Forzar la cerradura', r: 1.7, from: 'ante_' + id, marker: false, when: () => !g.world.pillada }); mira(g, d.lock); pl.setPose('kneel'); if (!dicho) dicho = aside(g, knot); let ok = false; try { ok = await g.lockpick(o); } finally { pl.setPose(null); pl.faceTo = null; } if (ok) break; g.toast('El farol vuelve.', { sec: 2 }); }
  g.door(id).open();
}

// ---------- the three stamps ----------
function papel(g) {      // the form, on the table of the screen: three boxes, and what falls on them
  const r = document.createElement('div'); r.className = 'aduana-papel'; r.style.cssText = 'position:absolute;' + (g.ui.touch ? 'left:max(14px,env(safe-area-inset-left));top:132px;width:min(150px,17vw);' /* on the right it lay over the buttons */ : 'right:max(18px,env(safe-area-inset-right));top:74px;width:min(190px,28vw);') + 'box-shadow:0 6px 22px #0009;transform:rotate(1.6deg);pointer-events:none;z-index:4;transition:opacity .4s'; const AZ = '#23304f', RO = '#a51f1c';
  const hoja = lienzo(380, 372, (x, W, H) => {
    x.fillStyle = '#ece5d2'; x.fillRect(0, 0, W, H); const G = x.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 290); G.addColorStop(0, 'rgba(181,155,96,0)'); G.addColorStop(1, 'rgba(160,130,74,.42)'); x.fillStyle = G; x.fillRect(0, 0, W, H);
    escribe(x, 'PASE DE ADARVE', W / 2, 46, 24, { mano: 'romana', col: AZ, max: W - 40 }); escribe(x, 'Para subir. Bajar es otro papel.', W / 2, 78, 14, { mano: 'bastarda', col: AZ, max: W - 40 });
    CASILLAS.forEach((c, i) => { const y = 98 + i * 88; marco(x, 22, y, 158, 72, 3, AZ, { semilla: i }); escribe(x, c, 200, y + 45, 19, { mano: 'palo', col: AZ, al: 'izq', max: 160 }); });
  }); hoja.style.cssText = 'display:block;width:100%'; r.append(hoja);
  const B = CASILLAS.map((c, i) => { const e = lienzo(190, 84, (x, W, H) => { marco(x, 7, 7, W - 14, H - 14, 6, RO, { esquina: 'curva', semilla: i }); escribe(x, c, W / 2, H / 2 + 14, 28, { mano: 'plantilla', col: RO, max: W - 34 }); gasta(x, 'sello', 0.85, 120); }); e.style.cssText = `position:absolute;left:1.6%;top:${(98 + i * 88 - 6) / 372 * 100}%;width:50%;opacity:0;mix-blend-mode:multiply`; r.append(e); return e; });
  g.ui.root.append(r); r.pon = i => { const e = B[i], t = `rotate(${[-9, 6, -4][i]}deg)`; e.style.transition = 'none'; e.style.transform = `${t} scale(2.1)`; e.style.opacity = 0; void e.offsetWidth; e.style.transition = 'transform .13s cubic-bezier(.6,0,1,.6),opacity .1s'; e.style.transform = t; e.style.opacity = 0.9; }; r.quita = i => { B[i].style.opacity = 0; }; g.world.papel = r; return r;
}
const sinPapel = g => { document.querySelectorAll('.aduana-papel').forEach(e => e.remove()); g.world.papel = null; };
/** One man at three desks. He reads at one with his back to the others; the bird tells when he is about to get up. */
function negociado(g) {
  const H = g.world.handles, A = g.actor('aduanero'), pl = g.player, S = g.world.negociado = { i: 0, st: 'lee', left: 7, dir: 1, vivo: true, coge: null, n: 0 }, RUTA = [0, 1, 2, 1]; let paso = 0, aviso = false;
  const luz = () => H.mesas.forEach((m, i) => { m.gl.material.emissiveIntensity = i === S.i && S.st === 'lee' ? 4.2 : 0.3; }); luz(); A.stop(); put(g, 'aduanero', 'mesa1'); A.face(H.mesas[0].mira);
  tick(g, 'clerk', dt => {
    if (!S.vivo) return true; if (S.quieto) return false; S.left -= dt;
    if (S.st === 'lee') { if (!aviso && S.left < 1.7) { aviso = true; const c = g.actor('delcanario'); g.sfx('canario_aviso', c?.pos ?? A.pos); if (c) g.bark('delcanario', '¡Pío, pío!', 1.5); }
      if (S.left <= 0) { paso = (paso + 1) % 4; S.i = RUTA[paso]; S.st = 'va'; aviso = false; g.sfx('step_stone', A.pos); A.walkTo(g.pt('mesa' + (S.i + 1)), { speed: 1.75, wait: false }); S.left = 9; } }
    else if (S.st === 'va') { if (A.mode !== 'walk' || S.left <= 0) { S.st = 'lee'; A.face(H.mesas[S.i].mira); S.left = 8.4; luz(); g.sfx('page', A.pos, { vol: 0.6 }); }
      // who stands at a desk that is before his eyes is at a desk that is his
      if (!g.bot && !S.mal) { const near = H.mesas.some(m => Math.abs(pl.pos.x - m.x) < 1.35 && Math.abs(pl.pos.z - m.z) < 1.5), dx = pl.pos.x - A.pos.x, dz = pl.pos.z - A.pos.z, d = Math.hypot(dx, dz) || 1; if (near && (dx * Math.sin(A.yaw) + dz * Math.cos(A.yaw)) / d > 0.35) { S.mal = true; mal(g, S).catch(() => {}); } } }
    luz(); return false;
  });
  return S;
}
async function mal(g, S) {
  const A = g.actor('aduanero'), pl = g.player; S.quieto = true; A.stop(); A.face(pl.pos); A.setPose('point'); g.sfx('alert', A.pos); g.shake(0.12); if (S.n > 0 && S.fresco) { S.n--; g.world.papel?.quita(S.n); S.otra = true; }
  await aside(g, 'sello_mal'); A.setPose(null); S.quieto = false; S.st = 'va'; S.left = 9; A.walkTo(g.pt('mesa' + (S.i + 1)), { speed: 1.75, wait: false }); await g.wait(1.5); S.mal = false;
}

// ---------- the thread ----------
const ROJO = 0xc3202c;
function hilo(g) {
  const w = g.world, H = w.handles, N = 60; if (H.hilo) return H.hilo; const m = new THREE.MeshStandardMaterial({ color: ROJO, roughness: 0.7, emissive: 0x7a0f16, emissiveIntensity: 0.55 }); m.userData.own = true;
  const geo = new THREE.BufferGeometry(), R = 5, P = new Float32Array((N + 1) * R * 3), Nn = new Float32Array(P.length), I = []; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; I.push(a, b, a + R, b, b + R, a + R); } geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.visible = false; w.root.add(mesh); const ov = cosa(g, 'ovillo'); ov.visible = false; w.root.add(ov); const T = H.hilo = { mesh, ov, pts: [V(), V()], tira: 0, nudo: null };
  const nm = new THREE.Mesh(new THREE.TorusKnotGeometry(0.02, 0.0062, 60, 6, 2, 3), m); nm.visible = false; w.root.add(nm); T.nudo = nm; const a = V(), b = V(), t = V(), n = V(), q = V(), up = V(0, 1, 0);
  T.dibuja = pts => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), eye = g.eng.gfx.camera.position; for (let i = 0; i <= N; i++) { c.getPoint(i / N, a); const gr = Math.max(0.0016, 0.0019 * a.distanceTo(eye)); c.getPoint(Math.min(1, i / N + 0.004), b); t.subVectors(b, a); if (t.lengthSq() < 1e-10) t.set(0, 0, 1); t.normalize(); n.crossVectors(t, up).normalize(); q.crossVectors(n, t); for (let j = 0; j < R; j++) { const s = j / R * 2 * PI, x = Math.cos(s), y = Math.sin(s), k = (i * R + j) * 3; for (const [d, v] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const o = n[v] * x + q[v] * y; Nn[k + d] = o; P[k + d] = a[v] + o * gr; } } } geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
  return T;
}
/** The thread as it hangs: from a hand, over the top of the fence, down among those outside. */
function tendido(g, mano, { tension = 0, fuera = V(CASA + 0.2, 0.25, BARB - 5) } = {}) {
  const T = hilo(g), top = V(CASA + 0.15, 4.06, BARB), m = mano, s = 1 - tension; T.mesh.visible = true; T.dibuja([m, V(lerp(m.x, top.x, 0.33), lerp(m.y, top.y, 0.33) - 0.55 * s, lerp(m.z, top.z, 0.33)), V(lerp(m.x, top.x, 0.75), lerp(m.y, top.y, 0.75) - 0.35 * s, lerp(m.z, top.z, 0.75)), V(top.x, top.y + 0.02, top.z + 0.05), V(top.x, top.y - 0.02, top.z - 0.08), V(lerp(top.x, fuera.x, 0.4), lerp(top.y, fuera.y, 0.5) - 0.5 * s, lerp(top.z, fuera.z, 0.4)), fuera]);
}
const mano = (g, a, o = V()) => { const h = a.char.handR; if (h) { a.char.root.updateMatrixWorld(true); return h.getWorldPosition(o); } return o.set(a.pos.x, a.pos.y + 1.1, a.pos.z); };
/** The skein she wears is part of the figure: it is found by its place and its colour, and hidden while it is in the air. */
function sinMadeja(g, off) { const a = g.actor('madeja'); if (!a) return; a.char.root.traverse(o => { if (/skein|madeja_ovillo/i.test(o.name)) o.visible = !off; }); }
function chiflotijera(g) { const a = g.actor('chiflo'); if (!a || a.tijera) return a; const t = a.tijera = new THREE.Group(), x = cosa(g, 'tijera'), y = cosa(g, 'tijera'); y.rotation.y = PI; t.add(x, y); t.x = x; t.y2 = y; t.scale.setScalar(1.15); const h = a.char.handR; if (h) { h.add(t); t.position.set(0, 0.02, 0.05); t.rotation.set(0.4, 0, 0); } else lleva(a, t, -0.3, 1.0, 0.35); a.abre = 1; tick(g, 'scissors', dt => { if (g.actor('chiflo') !== a) return true; a.abreK = (a.abreK ?? 1) + ((a.pose === 'point' ? 0.05 : 0.8 + 0.2 * Math.sin(g.time * 3)) - (a.abreK ?? 1)) * Math.min(1, dt * 5); x.rotation.z = 0.36 * a.abreK; y.rotation.z = 0.36 * a.abreK; return false; }); return a; }

export default {
  title: 'Extramuros', sub: 'La muralla de la Macarena · la víspera', district: 'macarena', music: 'extramuros', start: 'start',
  caught: { familiar: '«Sin pase no se está. Haga usté el favor de no estar.»' },

  setup(g) {
    if (!g.flag('candil')) g.flag('candil', true); sinPapel(g); lugar(g); vallado(g, false); faroles(g); tomasa(g); aduanero(g); delcanario(g, 'cola'); g.loop('wind', true);
    g.spawn('paqui', 'folk', 'paqui', { seed: 7, name: 'Paqui' }); g.thing('shop', '@paqui', 'Comprar', () => g.shop(), { r: 2.9 });
  },

  beats: [
    { id: 'llegada', at: 'start',
      setup(g) { madeja(g, 'startMad'); },
      async run(g) {
        const m = g.actor('madeja');
        await g.cine(async () => {
          // the talk, then the two of them walking, seen from far; and they talk again when they have got there
          await g.say('adarve0'); const q = g.pt('mirador'), u = g.pt('start').clone().sub(q).setY(0).normalize(), y = Math.atan2(-u.x, -u.z); m.teleport(q.clone().addScaledVector(u, 6.3), y); g.player.teleport(q.clone().addScaledVector(u, 5.1), y);
          g.shot('camAdarve0', 'lookFuera', { fov: 58, move: [0, 0.02, 0] }); m.walkTo(g.pt('miradorMad'), { speed: 1.9, wait: false }); const andan = g.walk('mirador').then(() => mira(g, g.pt('lookFuera'))); andan.catch(() => {}); await g.wait(1.2); await g.say('adarve0_paseo'); await andan; { const t0 = g.time; await g.until(() => m.mode !== 'walk' || g.time - t0 > 4, { label: 'she gets there' }); } m.face(g.pt('lookFuera')); g.release(); await g.say('adarve0_luces');
        });
        m.follow(g.player, FOLLOW); g.objective('La muralla está cortada. Baja por la escalera', 'bajada'); await g.reach('bajada', { r: 1.5 }); g.objective('Baja a la calle', 'pie1'); await g.reach('pie1', { r: 1.8 });
      } },

    { id: 'aduana', at: 'pie1',
      setup(g) { madeja(g, 'pie1'); },
      async run(g) {
        const H = g.world.handles, m = g.actor('madeja'), A = g.actor('aduanero'), D = g.actor('delcanario');
        g.objective('Sigue la muralla por dentro, hasta el arco', 'plaza'); await g.reach('plaza', { r: 3.4 });
        A.face(PI / 9); await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('colaMad'), { wait: false }); g.shot('camArco', 'lookArco', { fov: 56, move: [0, 0.05, -0.32] }); await g.walk('colaEspe'); mira(g, D.pos); await g.wait(1.2); await g.say('aduana'); await g.say('sellos');
        });
        m.stop(); m.face(PI); const P = papel(g), S = negociado(g);
        while (S.n < 3) {
          const n = S.n; g.objective(`Sella «${CASILLAS[n]}» en la mesa ${MESA[n]}, cuando él esté en otra`, 'frente' + (n + 1)); S.fresco = false;
          await g.use('sello', { at: [H.mesas[n].x, 0.9, H.mesas[n].z + 0.45], label: `Sellar: ${CASILLAS[n]}`, r: 1.45, from: 'frente' + (n + 1), when: () => S.st === 'lee' && S.i !== n && S.left > 0.9 && !S.mal });
          const pl = g.player; g.hold(true); pl.faceTo = PI; pl.setPose('pick'); S.quieto = true; const t = H.mesas[n].sello, y0 = t.position.y, x0 = t.position.x; let k = 0, baja = false; tick(g, 'stamp', dt => { k += dt; t.position.y = y0 + (baja ? 0 : 0.16 * sst(k * 1.4)); t.position.x = x0 - 0.16 * sst(k * 1.4); return baja && k > 9; });
          await aside(g, 'sello' + (n + 1)); baja = true; t.position.y = y0; P.pon(n); g.sfx('stab', t.position, { vol: 0.35 }); g.shake(0.08); S.n = n + 1; S.fresco = true; S.quieto = false; S.left = Math.min(Math.max(S.left, 2.2), 2.6); pl.setPose(null); pl.faceTo = null; g.hold(false);
          if (S.n === 3 || g.bot) continue; g.objective('Apártate de la mesa, que se levanta', 'colaEspe'); await g.until(() => S.st === 'lee' && S.left < 8 && S.left > 2.7 || S.otra, { timeout: 14, label: 'the clerk moves on' }).catch(() => {}); S.otra = false;
        }
        await g.until(() => S.st === 'lee', { timeout: 12 }).catch(() => {}); S.vivo = false; A.stop(); A.face(g.player.pos);
        g.objective('Entrega el papel, ya con sus tres sellos', '@aduanero'); await g.use('entrega', { at: H.mesas[S.i] ? [H.mesas[S.i].x, 0.9, H.mesas[S.i].z + 0.4] : '@aduanero', label: 'Entregar el papel', r: 1.9, from: 'frente' + (S.i + 1) });
        await g.cine(async () => { A.face(g.player.pos); mira(g, A.pos); await g.say('pase'); }); sinPapel(g); g.give('pase', 1, { name: 'Un pase con tres sellos' }); m.follow(g.player, FOLLOW);
        g.door('adarve').open(); g.sfx('lock_open', 'pie2');
      } },

    { id: 'adarve', at: 'pie2',
      setup(g) { g.door('adarve').open(); put(g, 'aduanero', 'mesa1'); madeja(g, 'pie2'); if (g.resuming) g.world.negociado && (g.world.negociado.vivo = false); },
      async run(g) {
        const w = g.world, H = w.handles, m = g.actor('madeja'), F = H.F, T = H.T; g.music('sigilo');
        g.objective('Sube al adarve', 'subida'); await g.reach('subida', { r: 1.5 }); g.objective('Entra en la torre', 't7'); await g.reach('t7', { r: 1.3 });
        await g.cine(async () => { m.stop(); m.teleport(g.pt('t7Mad')); await g.walk('t7Espe'); mira(g, g.pt('t6')); m.face(g.pt('t6')); g.shot('camAdarve', 'lookAdarve', { fov: 52, move: [0.05, 0, 0] }); await g.wait(3.4); g.release(); await g.say('adarve'); }); m.follow(g.player, FOLLOW);
        w.tramo = 1; w.ultima = 't7'; w.haciaE = PI / 2; g.objective('Cruza a la otra torre cuando el farol mire al campo', 'ante_t6'); await cerradura(g, 't6', 'torre1', { pins: 3, kind: 'abajo', family: 'guardas', d: 3, title: 'La torre de las puertas', time: 60, id: 'ch05b/t6' });
        g.objective('Entra', 't6'); await g.reach('t6', { r: 1.4 }); w.ultima = 't6'; w.haciaE = T.t6.yaw + PI / 2;
        // the woman of the broom, for whoever stops at her window
        const to = g.thing('tomasa', 'galeria', 'Hablar con la mujer de la escoba', async () => {
          to.enabled = false; w.tramo = null; await g.cine(async () => { m.stop(); m.teleport(g.pt('galMad')); await g.walk('galeria'); mira(g, g.actor('tiatomasa').pos); m.face(g.actor('tiatomasa').pos); g.shot('camTomasa', '@tiatomasa', { fov: 46, move: [0, 0, 0] }); await g.wait(1.2); await g.say('tomasa'); await g.fadeOut(0.6); g.sfx('splash', F.t5.at); g.place('puerta5', T.t5.yaw + PI / 2); m.teleport(g.pt('puerta5Mad')); F.t5.pon(false); await g.wait(0.7); await g.fadeIn(0.7); });
          m.follow(g.player, FOLLOW); g.toast('Al farol de la torre que viene le ha caío un cubo de agua. Desde una ventana.', { sec: 5 }); w.tomasa = true; w.tramo = 1;
        }, { r: 2.2, visit: 5 });
        const tb = (async () => { await g.until(() => flat(g.player.pos, g.pt('galW')) < 2.2 || w.tomasa, { label: 'the gallery', timeout: 1e9 }); w.ultima = 'galW'; g.objective('La Torre Blanca no tiene farol. Tiene ventana', 'ante_t5'); })().catch(() => {}); void tb;
        g.objective('Sigue por el adarve', 'ante_t5'); await cerradura(g, 't5', 'torre2', { pins: 4, kind: 'abajo', family: 'guardas', d: 4, title: 'La torre del Negociado', time: 75, id: 'ch05b/t5' });
        to.enabled = false; g.objective('Entra', 't5'); await g.reach('t5', { r: 1.4 }); w.tramo = null; g.objective('Una trampilla. Por ahí se baja afuera', 'trampilla'); await g.use('trampilla', { at: g.pt('trampilla').clone().setY(ALTO + 0.4), label: 'Bajar', r: 1.9 });
        g.sfx('door_creak', 'trampilla'); await g.fadeOut(0.7);
      } },

    { id: 'puertas', at: 'barbacana',
      setup(g) { const w = g.world; w.tramo = null; vallado(g, true); g.door('t6').open(true); g.door('t5').open(true); madeja(g, 'barbMad'); put(g, 'madeja', 'barbMad'); w.handles.F.t5.a = V(80, 0, -2); if (!g.resuming) g.place('barbacana'); },
      async run(g) {
        const w = g.world, H = w.handles, m = g.actor('madeja'), G = g.eng.game, pl = g.player; m.stop(); g.music('extramuros'); g.sfx('step_sand', 'barbacana');
        await g.cine(async () => { m.face(g.pt('lookPuertas')); mira(g, g.pt('lookPuertas')); g.shot('camPuertas', 'lookPuertas', { fov: 60, move: [-0.10, 0.02, 0.0] }); await g.wait(0.3); await g.fadeIn(1.4); await g.wait(1.6); await g.say('puertas'); }); m.follow(pl, FOLLOW);
        g.objective('Enciende el candil y busca la puerta que tenga bisagras'); const P = H.vallas.flatMap(v => v.puertas).filter(p => p.y < 2), visto = new Set(); let libre = g.time + 2, n = 0, viva = true, t0 = g.time, dicho = false;
        tick(g, 'hinges', dt => {
          const cerca = G.candilOn && Math.hypot(pl.pos.x - CASA - 0.45, pl.pos.z - BARB) < 3.1; H.gozne += ((cerca ? 1 : 0) - H.gozne) * Math.min(1, dt * 2.4); for (const q of H.goznes) { q.m.emissiveIntensity = H.gozne * (1.5 + 0.7 * Math.sin(g.time * 4 + q.g.position.y)); } if (!viva) return H.gozne < 0.01 && g.time > t0 + 4;
          if (!dicho && g.time - t0 > 30) { dicho = true; g.toast(G.candilOn ? 'Lo que no está clavao brilla con el candil. Mira por donde el arco.' : 'A oscuras no se ven las bisagras. Enciende el candil.', { sec: 6 }); }
          if (G.candilOn && g.time > libre && n < 5 && !g.bot) { _r.set(pl.pos.x + Math.sin(pl.yaw) * 0.9, 1.1, pl.pos.z + Math.cos(pl.yaw) * 0.9); const p = P.find(q => !visto.has(q) && Math.abs(q.pos.x - CASA) > 2.2 && flat(q.pos, _r) < 0.95); if (p) { visto.add(p); n++; libre = g.time + 7; aside(g, 'frio'); } } return false;
        });
        if (g.bot) { await g.reach([30, 0, -5.6], { r: 2.5, marker: false }); G.candilOn = true; }
        await g.use('bisagras', { at: [CASA + 0.45, 1.1, BARB + 0.2], label: 'Mirar las bisagras', r: 1.7, marker: false, from: 'puerta_casa', when: () => H.gozne > 0.45 }); dicho = true; g.music('silence');
        await g.cine(async () => { m.stop(); g.hold(true); m.walkTo(g.pt('puertaMad'), { wait: false }); if (m.pos.distanceTo(pl.pos) > 5) { const q = g.pt('puerta_casa'); m.teleport(V(q.x + 4, 0, q.z + 1), -PI / 2); m.walkTo(g.pt('puertaMad'), { wait: false }); } await g.walk('puerta_casa', { r: 0.35 }); mira(g, V(CASA + 0.4, 0, BARB)); { const t0 = g.time; await g.until(() => m.pos.distanceTo(g.pt('puertaMad')) < 0.7 || g.time - t0 > 5, { label: 'she stands by her door' }); } await g.wait(0.3); m.face(V(CASA + 0.4, 0, BARB)); await g.say('bisagras'); }); viva = false; G.candilOn = false; g.hudCounts?.();
      } },

    { id: 'ventanillo', at: 'puerta_casa',
      setup(g) { madeja(g, 'puertaMad', false); put(g, 'madeja', 'puertaMad').face(PI); const b = blanco(g); b.sube = false; b.k = 1; const f = fisico(g, 'fuera3'), v = vecina(g, 'fuera2'); f.hide(true); v.hide(true); },
      async run(g) {
        const pl = g.player, H = g.world.handles, m = g.actor('madeja'), B = g.actor('blancowhite'), Fi = g.actor('fisico'), at = [CASA + 0.45, 1.5, BARB + 0.25]; g.music('silence');
        let dicho = false; for (;;) { g.objective('Abre el ventanillo de la puerta', 'puerta_casa'); await g.use('ventanillo', { at, label: 'Forzar el ventanillo', r: 1.7, from: 'puerta_casa' }); await g.walk('puerta_casa', { r: 0.3 }); mira(g, V(...at)); if (!dicho) { dicho = true; aside(g, 'postigo_b'); } const ok = await g.lockpick({ pins: 4, kind: 'bronce', family: 'pines', d: 3, title: 'El ventanillo', id: 'ch05b/ventanillo' }); pl.faceTo = null; if (ok) break; }
        const asoma = async (knot, antes) => { await g.cine(async () => { await g.walk('puerta_casa', { r: 0.3 }); mira(g, V(CASA + 0.45, 0, BARB)); m.stop(); if (flat(m.pos, g.pt('puertaMad')) > 0.6) m.teleport(g.pt('puertaMad')); m.face(PI - 0.6); pl.teleport(g.pt('asoma'), PI); pl.faceTo = PI; ventana(g, pl); antes?.(); await g.say(knot); ventana(g, null); g.release(); }); };
        await asoma('blanco1', () => { ventanillo(g, true); tick(g, 'umbrella up', () => { if (B.pose === 'alza') { B.setPose(null); B.sube = true; return true; } return false; }); }); B.sube = true;
        g.objective('Asómate otra vez', 'puerta_casa'); await g.use('asoma2', { at, label: 'Asomarse', r: 1.7, from: 'puerta_casa' });
        await asoma('fisico', () => { put(g, 'blancowhite', 'fuera2'); B.setPose(null); Fi.hide(false); put(g, 'fisico', 'fuera1'); const b = Fi.brazo; b.visible = true; let t = 0; g.sfx('step_sand', b.position); tick(g, 'the glove', dt => { t += dt; const k = sst(t / 1.3) * (Fi.fuera ? 0 : 1); b.position.z += (lerp(BARB - 0.75, BARB + 0.33, k) - b.position.z) * Math.min(1, dt * 5); b.rotation.z = 0.05 * Math.sin(g.time * 1.3); if (Fi.fuera && b.position.z < BARB - 0.7) { b.visible = false; return true; } return false; }); const cruz = (async () => { await g.until(() => t > (g.bot ? 0.5 : 5), { timeout: 60, label: 'glove out' }); Fi.fuera = true; })().catch(() => {}); void cruz; });
        g.objective('Mira qué hay detrás del médico', 'puerta_casa'); await g.use('asoma3', { at, label: 'Asomarse', r: 1.7, from: 'puerta_casa' });
        await asoma('difuntos', () => { Fi.fuera = true; put(g, 'fisico', 'fuera4'); B.hide(true); });
        B.hide(false);
      } },

    { id: 'hilo', at: 'puerta_casa',
      setup(g) { ventanillo(g, true); madeja(g, 'madHilo', false); put(g, 'madeja', 'madHilo'); const b = blanco(g, 'fuera2'); put(g, 'blancowhite', 'fuera2'); b.sube = true; b.k = 0; const f = fisico(g, 'fuera4'); f.hide(false); f.fuera = true; put(g, 'fisico', 'fuera4'); vecina(g, 'fuera5').hide(true); },
      async run(g) {
        const H = g.world.handles, m = g.actor('madeja'), T = hilo(g), h = V(), Ve = g.actor('vecina'); g.music('hilo'); let t = -1, tir = -1, vivo = true, k0 = V();
        tick(g, 'thread', dt => {
          if (!vivo) return true; if (m.pose === 'throw' && t < 0) { t = 0; k0.copy(mano(g, m, h)); sinMadeja(g, true); T.ov.visible = true; T.ov.scale.setScalar(1.5); } if (t < 0) { T.ov.visible = m.pose === 'bless'; if (T.ov.visible) { T.ov.position.copy(mano(g, m, h)); T.ov.position.y -= 0.075; T.ov.rotation.set(0, m.yaw, PI / 2); } return false; } if (m.pose === 'point' && tir < 0) tir = 0; t += dt; mano(g, m, h);
          const F = V(CASA + 0.2, 0.25, BARB - 5), u = clamp(t / 1.55); if (u < 1) { const p = V(lerp(k0.x, F.x, u), lerp(k0.y, F.y, u) + 5.4 * 4 * u * (1 - u) * 0.72, lerp(k0.z, F.z, u)); T.ov.position.copy(p); T.ov.rotation.set(t * 9, t * 5, 0); T.mesh.visible = true; const q = []; for (let i = 0; i <= 6; i++) { const s = u * i / 6; q.push(V(lerp(h.x, F.x, s), lerp(lerp(h.y, k0.y, s), F.y, s) + 5.4 * 4 * s * (1 - s) * 0.72 - 0.25 * Math.sin(i / 6 * PI) * u, lerp(h.z, F.z, s))); } T.dibuja(q); return false; }
          T.ov.visible = false; let ten = 0.12; if (tir >= 0) { tir += dt; const i = tir < 0.7 ? sst(tir / 0.2) : 0.72 + 0.28 * Math.max(0, Math.sin((tir - 0.7) * PI * 2 / 0.27)) * (tir < 0.7 + 13 * 0.27 ? 1 : 0); ten = i; if (Math.floor((tir - 0.7) / 0.27) !== T.pul && tir > 0.7 && tir < 4.2) { T.pul = Math.floor((tir - 0.7) / 0.27); g.sfx('pin_tick', h, { vol: 0.4 }); } } tendido(g, h, { tension: clamp(ten) });
          if (m.pose === 'bless' && t > 3) T.nudo.visible = true; if (T.nudo.visible) { T.nudo.position.copy(h); T.nudo.position.y += 0.05; T.nudo.rotation.y = g.time * 0.4; } return false;
        });
        await g.cine(async () => { await g.walk('puerta_casa', { r: 0.4 }); mira(g, m.pos); m.face(PI); await g.say('hilo'); }); T.nudo.visible = false; m.setPose(null);
        g.objective('Alguien se asoma', 'puerta_casa'); Ve.hide(false); put(g, 'vecina', 'fuera1'); await g.use('asoma4', { at: [CASA + 0.45, 1.5, BARB + 0.25], label: 'Asomarse', r: 1.7, from: 'puerta_casa' });
        await g.cine(async () => { m.teleport(g.pt('asoma')); m.face(PI); await g.walk('puertaMad', { r: 0.4 }); mira(g, V(CASA + 0.4, 0, BARB)); ventana(g, m); await g.say('vecina'); ventana(g, null); g.release(); }); vivo = false;
      } },

    { id: 'tijeras', at: 'puertaMad',
      setup(g) {
        const T = hilo(g), h = V(); ventanillo(g, true); madeja(g, 'puerta_casa', false); put(g, 'madeja', 'puerta_casa'); blanco(g, 'fuera2').sube = true; vecina(g, 'fuera5'); put(g, 'vecina', 'fuera5'); fisico(g, 'fuera4'); sinMadeja(g, true); g.world.hiloVivo = true; g.world.tirar = 0;
        tick(g, 'thread 2', () => { const m = g.actor('madeja'), C = g.actor('chiflo'); if (!g.world.hiloVivo || !m) { T.mesh.visible = false; return true; } if (C?.pose === 'point' && C.tijera) { const q = C.tijera.localToWorld(V(0, 0.2, 0)), o = mano(g, m, h), top = V(CASA + 0.15, 4.06, BARB); T.mesh.visible = true; T.dibuja([o, V(lerp(o.x, q.x, 0.5), lerp(o.y, q.y, 0.5) - 0.12, lerp(o.z, q.z, 0.5)), q, V(lerp(q.x, top.x, 0.5), lerp(q.y, top.y, 0.5) - 0.06, lerp(q.z, top.z, 0.5)), V(top.x, top.y + 0.02, top.z + 0.05), V(top.x, top.y - 0.3, top.z - 0.2)]); return false; } tendido(g, mano(g, m, h), { tension: 0.5 + 0.5 * g.world.tirar, fuera: V(CASA + 0.2, lerp(0.25, 3.6, sst(g.world.tirar)), BARB - lerp(5, 0.4, sst(g.world.tirar))) }); return false; });
      },
      async run(g) {
        const w = g.world, H = w.handles, m = g.actor('madeja'), F = H.F, A = g.spawn('amolao', 'amolao', 'amolao0', { name: 'El Amolao', move: true }), C = g.spawn('chiflo', 'chiflo', 'chiflo0', { name: 'El Chiflo', move: true }); chiflotijera(g);
        await g.cine(async () => { mira(g, g.pt('amolaoC')); m.face(PI); g.sfx('flute', 'amolao0'); g.shot('camGrind', '@amolao', { fov: 48 }); const a = A.walkTo(g.pt('amolaoC'), { speed: 2.6 }), c = C.walkTo(g.pt('chifloC'), { speed: 2.8 }); await Promise.all([a, c]); A.face(m.pos); C.face(m.pos); g.release(); await g.say('tijeras'); });
        // the lanterns: tower by tower they turn from the field to the fence, and come
        const E = [[F.t5, V(62, 0, 6)], [F.t6, V(38, 0, -4.6)], [F.t7, V(27, 0, -4.8)]]; let k = 0, meta = 0, lento = 0, vivo = true, sube = 0; w.faroles = 0; for (const f of [F.t5, F.t6, F.t7]) { f.pon(true); f.vel = 2.2; }
        const suelta = t => { F.t5.a = V(lerp(66, 46, sst(t * 1.6)), 0, lerp(10, -1.5, sst(t * 1.6))); F.t6.a = V(lerp(46, 25, sst(t * 1.3 - 0.15)), 0, -4.6); F.t7.a = V(lerp(31, 14.2, sst(t * 1.2 - 0.2)), 0, -4.7); }; void E; suelta(0); g.sfx('bell', 't7'); g.eng.game.tension = 0.7;
        tick(g, 'closing', dt => { if (!vivo) return true; lento += dt / 46; k += (Math.max(meta, lento) - k) * Math.min(1, dt * 1.1); suelta(k); w.faroles = k; if ((sube += dt) > 4.2) { sube = 0; g.sfx('bell_small', 't7', { vol: 0.8 }); } if (!g.bot && lento >= 1) { vivo = false; g.fail('Los faroles han llegao a la valla antes que tú al torno. «Sin pase no se está.»'); } return false; });
        const N = 5; for (let i = 0; i < N; i++) { g.objective(`Recoge el hilo antes de que lleguen los faroles (${i} de ${N} brazás)`, 'puertaMad'); await g.use('tirar', { at: [CASA + 0.9, 1.2, BARB + 1.1], label: 'Tirar del hilo', r: 2.2, marker: false, from: 'puertaMad' }); g.player.setPose('pick'); g.sfx('page', m.pos, { vol: 0.5 }); const a0 = w.tirar; let t = 0; await g.until(() => { t += 1 / 60; w.tirar = lerp(a0, (i + 1) / N, sst(t / 0.5)); return t > 0.55; }, { label: 'a pull', timeout: 3 }).catch(() => {}); meta = (i + 1) / N * 0.62; g.player.setPose(null); if (i === 2) A.face(g.pt('t7')); }
        w.hiloVivo = false; H.hilo.mesh.visible = false; sinMadeja(g, false); g.sfx('pickup'); C.walkTo(g.pt('amolao0'), { speed: 3, wait: false }); A.walkTo(g.pt('chiflo0'), { speed: 3, wait: false }); m.walkTo(g.pt('madTorno'), { speed: 4.2, wait: false });
        g.objective('¡Al arco! Madeja ya va', 'espeTorno'); await g.reach('espeTorno', { r: 1.9 }); vivo = false; g.eng.game.tension = 0;
      } },

    { id: 'torno', at: 'espeTorno',
      setup(g) {
        const w = g.world, H = w.handles, F = H.F; ventanillo(g, true); put(g, 'aduanero', 'mesa3'); { const A = g.actor('aduanero'); if (A) A.walkSpeed = 3.4; } madeja(g, 'madTorno', false); put(g, 'madeja', 'madTorno'); const b = blanco(g, 'fuera1'); put(g, 'blancowhite', 'fuera1'); b.sube = true; b.k = 0; vecina(g, 'fuera5'); fisico(g, 'fuera4'); g.despawn('amolao', 'chiflo'); w.hiloVivo = false; if (H.hilo) H.hilo.mesh.visible = false; H.barrera.rotation.z = 1.25;
        for (const [k, x] of [['t5', 30], ['t6', 21], ['t7', 15.2]]) { F[k].pon(true); F[k].vel = 2; F[k].a = V(x, 0, -4.7); }
        const d = delcanario(g, 'dcTorno'); put(g, 'delcanario', 'dcTorno'); d.hide(true); for (const [i, p] of [[1, 'dcF1'], [2, 'dcF2']]) g.spawn('farol' + i, 'familiar', p, { seed: 10 + i * 3, name: 'Familiar' }).hide(true);
      },
      async run(g) {
        const w = g.world, H = w.handles, F = H.F, m = g.actor('madeja'), D = g.actor('delcanario'), B = g.actor('blancowhite'), A = g.actor('aduanero'), pl = g.player, fam = [g.actor('farol1'), g.actor('farol2')]; g.flag('extramuros', ''); g.music('silence'); let vivo = true, ang = 0, giro = 0, fase = 0, tt = 0, prisa = 0, hipo = -1, entra = -1, sale = -1, bz = V();
        tick(g, 'turnstile', dt => {
          if (!vivo) return true; tt += dt; prisa = Math.min(1, prisa + dt / 55); const e = g.flag('extramuros');
          // the lanterns do not stop: what is left of the dark between them and the two doors is what is left of the time
          F.t7.a = V(lerp(15.2, 12.6, prisa), 0, -4.7); F.t6.a = V(lerp(21, 15.6, prisa), 0, -4.4); F.t5.a = V(lerp(30, 19, prisa), 0, -4.6);
          if (hipo < 0 && sale < 0) { giro = 0.10 * Math.sin(tt * 1.1) * (m.pose === 'point' ? 1 : 0.25); H.eje.rotation.y = ang + giro; }
          if (e === 'torno' && D.pose === 'point' && hipo < 0) { hipo = 0; g.burst([0.03, 1.05, TORNO[1]], { n: 16, color: 0xffd27a, speed: 2.2, life: 0.4 }); } if (hipo >= 0) { hipo += dt; H.eje.rotation.y = ang + (hipo < 0.5 ? 0.16 * Math.sin(hipo * 34) * (1 - hipo * 2) : 0) + 0.11; }
          if (e === 'blanco' && H.casa.target && !fase) { entra = -0.8; fase = 1; bz.copy(B.pos); } if (fase === 1) { entra += dt; const k = sst(entra / 2.4), q = g.pt('dentroB'); B.pos.set(lerp(bz.x, q.x, sst(k * 1.2 - 0.1)), 0, lerp(bz.z, q.z, k)); B.vis.copy(B.pos); B.speed = k > 0.02 && k < 0.98 ? 0.9 : 0; B.yaw = lerp(0, 0.35, k); B.cerrado = sst((entra - 0.3) / 1.0); B.place(); if (k >= 1) fase = 2; }
          if (e === 'blanco' && D.pose === 'point' && sale < 0) { sale = 0; g.sfx('trinquete', H.eje.position); } if (sale >= 0 && sale < 9) { sale += dt; const k = sst(sale / 1.5); H.eje.rotation.y = ang - k * PI * 2 / 3; if (!D.fuera) { D.agent && g.eng.nav.removeAgent(D.agent); D.agent = null; D.setPose(null); D.fuera = true; } { const q = sst((sale - 1.3) / 2.2); D.pos.set(lerp(-0.36, 0.95, q), 0, lerp(-6.4, -8.5, k) - 1.45 * q); D.speed = q < 0.97 ? 1.0 : 0; D.yaw = lerp(PI, PI - 0.62, sst(sale - 1.2)); } D.vis.copy(D.pos); D.place(); if (sale > 1.7 && sale - dt <= 1.7) g.sfx('canario', D.pos); }
          return false;
        });
        await g.cine(async () => {
          pl.control = false; m.setPose('point'); m.face(V(...[0.05, 0, TORNO[1]])); await g.walk('espeTorno', { r: 0.4 }); mira(g, m.pos); let fin = false;
          const escolta = (async () => { await g.until(() => fin || m.quita, { timeout: 400, label: 'they bring him' }); D.hide(false); fam.forEach(f => f.hide(false)); put(g, 'delcanario', 'dcTorno'); D.walkTo(g.pt('dcTorno2'), { speed: 1.3, wait: false }); fam[0].walkTo(g.pt('dcF3'), { speed: 1.3, wait: false }); fam[1].walkTo(g.pt('dcF4'), { speed: 1.3, wait: false }); })().catch(() => {}); tick(g, 'her finger', () => { if (fin) return true; if (m.pose !== 'point') m.quita = true; return false; });
          await g.say('torno'); fin = true; await escolta;
        });
        g.sfx('matraca', 't7'); await g.fadeOut(0.9); vivo = false;
      } },

    { id: 'vuelta', at: 'fin',
      setup(g) { const w = g.world; vallado(g, true); for (const k of ['t5', 't6', 't7']) { w.handles.F[k].a = V(20, 0, -5); } g.despawn('delcanario', 'farol1', 'farol2', 'aduanero', 'fisico', 'vecina', 'blancowhite', 'amolao', 'chiflo'); madeja(g, 'finMad', false); put(g, 'madeja', 'finMad'); if (!g.resuming) g.place('fin'); },
      async run(g) {
        const m = g.actor('madeja'), pl = g.player; g.music('extramuros'); await g.cine(async () => { m.face(pl.pos); mira(g, m.pos); g.shot('camFin', '@madeja', { fov: 40, move: [0.03, 0, 0.02] }); await g.wait(0.4); await g.fadeIn(1.4); await g.wait(1.0); g.release(); await g.say('vuelta'); await g.wait(0.6); await g.fadeOut(1.4); });
      } },
  ],
};

