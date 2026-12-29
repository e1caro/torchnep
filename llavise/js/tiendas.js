// The shops and taverns: they stand themselves on the real street fronts of a district (plan, called by districts/real.js), are peopled when the player comes near,
// sell, feed, and keep what was bought in state.tiendas. Everything is hung on the running game from outside: main.js calls install(eng), and nothing else knows of it.
import * as THREE from 'three';
import { Q, isTouch } from './core.js';
import { COMIDA, COSAS, EFECTOS } from './tiendas/catalogo.js';
import { SITIOS } from './tiendas/lugares.js';
import { carga, foto } from './tiendas/modelos.js';
import { Comensal } from './tiendas/comer.js';
import { Talega } from './tiendas/talega.js';
import { futbolin } from './tiendas/juegos.js';
import { Monedero, cuantas } from './tiendas/perras.js';
import { loadMap } from './mapa.js';

const RAD = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, put = (p, ...k) => { p.append(...k.filter(Boolean)); return p; };
/** The coin of the counters, for a price or a purse. */
const perra = () => el('span', 'ic az perra');
/** Two stretches of front, each with what it has behind: do they get in each other's way? Fronts: [x, z, width, yaw], and how far each goes back. */
const choca = (a, da, b, db) => { const Q4 = ([x, z, w, y], d) => { const s = Math.sin(y * RAD), c = Math.cos(y * RAD); return [[-1, 0.2], [1, 0.2], [1, -d], [-1, -d]].map(([k, v]) => [x + c * k * w / 2 + s * v, z - s * k * w / 2 + c * v]); }, A = Q4(a, da), B = Q4(b, db); for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], pa = A.map(p => p[0] * nx + p[1] * nz), pb = B.map(p => p[0] * nx + p[1] * nz); if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; } return true; };

const dentroDe = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
/** The upper part of a block of houses: its sides from y0 to y1, and its roof. */
const masa = (p, y0, y1, M) => { let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; }); const R = A > 0 ? p : [...p].reverse(), G = new THREE.Group(), P = [], N = [], U = []; let u = 0; R.forEach((a, i) => { const b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) return; for (const [k, y, v] of [[a, y0, u], [a, y1, u], [b, y1, u + L], [a, y0, u], [b, y1, u + L], [b, y0, u + L]]) { P.push(k[0], y, k[1]); N.push((b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L); U.push(v, y); } u += L; });
  const hace = (P, N, U, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.add(new THREE.Mesh(g, m)); }; hace(P, N, U, M.cal);
  const V2 = R.map(q => new THREE.Vector2(q[0], q[1])), Q = [], n = [], t = []; for (const f of THREE.ShapeUtils.triangulateShape(V2, [])) { let [a, b, c] = f.map(i => V2[i]); if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) [b, c] = [c, b]; for (const q of [a, b, c]) { Q.push(q.x, y1 - 0.5, q.y); n.push(0, 1, 0); t.push(q.x, q.y); } } hace(Q, n, t, M.barro); return G; };

export class Tiendas extends Monedero(Object) {
  constructor(eng) { super(); this.eng = eng; this.aqui = []; this.comensal = new Comensal(eng); this.talega = new Talega(this); this.boton = null; this.pulsao = false; this.voz = null; this.auto = null; this.n = 0; this.luces = []; }
  get st() { return this.eng.game.state.tiendas ??= { bag: {}, ef: {}, comido: {} }; }
  /** The places of a district; en: the chapters in which one is there, when not in all. */
  de(dist) { return Object.entries(SITIOS).filter(([, s]) => s.dist === dist && (!s.en || s.en.includes(this.cap))); }

  // ---------- building ----------
  /** The models a district's shops need, before it is built. */
  async prepara(dist) {
    // Sierpes: the coils of the serpent stand on fronts of the plan and are thicker than a wall. Those that would come through a shop stay a house, which is one wall thick.
    if (dist === 'sierpes') for (const f of (await loadMap(dist))?.fronts ?? []) for (const [, s] of this.de(dist)) if (Math.hypot(f[1] - s.at[0], f[2] - s.at[1]) < 18 && f[3] > 1.9 && choca([...s.at, s.w - 0.3, s.yaw], s.hondo ?? 6, [f[1], f[2], f[3] + 0.7, f[4]], 4.4)) { const own = Math.abs(((f[4] - s.yaw + 540) % 360) - 180) < 4; f[0] = 'house'; f[5] = Math.min(f[5], own ? 3.4 : 0.5); }
    for (const T of this.aqui) if (T.suena) for (const [n] of T.info.sonido) this.eng.audio?.loop(n, false); this.aqui = []; this.frentes = []; this.luces = []; return carga(['perra', ...new Set(this.de(dist).flatMap(([, s]) => [...(s.carta ?? []).filter(k => !COMIDA[k].vaso).map(k => COMIDA[k].model ?? k), ...(s.vende ?? []), ...(s.modelos ?? [])]))]);
  }
  /** Cut the shops' stretches out of a plan's street fronts and build them there. Gives back the plan without them. */
  plan(w, map) {
    const id = this.eng.world?.id; let F = map.fronts; if (!F?.length) return map; this.frentes = [...(this.frentes ?? []), ...F];
    for (const [k, s] of this.de(id)) {
      if (this.aqui.some(q => q.k === k)) continue; const [x, z] = s.at, fx = Math.sin(s.yaw * RAD), fz = Math.cos(s.yaw * RAD), out = []; let hit = 0;
      if (!s.libre) for (const f of F) { const [kind, X, Z, W, yaw] = f, off = (X - x) * fx + (Z - z) * fz, u = (X - x) * fz - (Z - z) * fx, turn = Math.abs(((yaw - s.yaw + 540) % 360) - 180), a = u - W / 2, b = u + W / 2;
        if (turn > (s.giro ?? 3) || Math.abs(off) > (s.fondo ?? 0.6) || b < -s.w / 2 + 0.02 || a > s.w / 2 - 0.02) { out.push(f); continue; } hit++;
        for (const [c, d] of [[a, -s.w / 2], [s.w / 2, b]]) if (d - c > 0.06) { const m = (c + d) / 2 - u; out.push([kind === 'end' ? 'house' : kind, X + m * fz, Z - m * fx, d - c, yaw, f[5], f[6], (f[7] ?? 1) + 3]); } }
      if (!hit && !s.libre) continue; F = s.libre ? F : out.map(f => f[5] > 0.6 && Math.hypot(f[1] - x, f[2] - z) < 16 && choca([x, z, s.w - 0.3, s.yaw], s.hondo ?? 6, [f[1], f[2], f[3], f[4]], f[5]) ? Object.assign([...f], { 5: 0.5 }) : f);   // no neighbour's back room inside the shop
      const at = (lx, lz, y = 0) => V(x + fz * lx + fx * lz, y, z - fx * lx + fz * lz), L = { x, z, yaw: s.yaw, w: s.w, at, add: (part, lx = 0, lz = 0, r = 0, y = 0) => { const p = at(lx, lz), h = w.add(part, p.x, p.z, s.yaw + r, y); (part.userData?.lights ?? []).forEach((l, i) => { if (l.dentro && h?.lights[i]) this.luces.push(h.lights[i]); }); return h; }, point: (n, lx, lz) => { const p = at(lx, lz); return w.point(n, p.x, p.z); } };
      try { this.aqui.push({ k, s, L, info: s.build(w, L) ?? {}, on: false }); } catch (e) { console.error('tiendas:', k, e); }
    }
    // the name of the street moves along the wall when it would hang in the doorway
    const letras = (map.signs ?? []).map(q => { const T = this.aqui.find(T => T.s.letrero != null && Math.hypot(q[1] - T.s.at[0], q[2] - T.s.at[1]) < T.s.w / 2); if (!T) return q; const p = T.L.at(T.s.letrero, 0.04); return [q[0], p.x, p.z, q[3]]; });
    // what other hands leave lying about on that pavement goes a door further on
    const D = this.aqui.filter(T => T.s.despeja); if (D.length && !w._despejao) { w._despejao = true; const estorba = (X, Z) => D.some(({ s }) => { const dx = X - s.at[0], dz = Z - s.at[1], a = s.yaw * RAD, off = dx * Math.sin(a) + dz * Math.cos(a), u = dx * Math.cos(a) - dz * Math.sin(a); return off > 0 && off < 1.8 && Math.abs(u) < s.w / 2 + 0.2; }), dyn = w.dyn.bind(w); w.loose = w.loose.filter(l => !estorba(l.x, l.z)); w.dyn = (part, X, Z, ...r) => estorba(X, Z) ? part : dyn(part, X, Z, ...r); }
    // the mass of the block that stands behind the fronts begins over the ceiling where a shop goes back into it
    const mias = this.aqui.filter(T => !T.s.libre && !T.masa), B = (map.buildings ?? []).filter(b => { const T = mias.find(T => [-0.35, 0, 0.35].some(u => [0.7, 1.6, 2.6].some(v => { const p = T.L.at(u * T.s.w, -v); return dentroDe(b.p, p.x, p.z); }))); if (!T) return true; w.add(masa(b.p, 3.62, b.f * 3.2 + 0.3, w.M), 0, 0); return false; }); for (const T of mias) T.masa = true;
    return F === map.fronts && B.length === (map.buildings ?? []).length ? map : { ...map, fronts: F, buildings: B, signs: letras };
  }

  // ---------- people and things ----------
  abre(g) {
    this.g = this.talega.g = g; for (const T of this.aqui) { const { k, s, L, info: I } = T; T.on = false; T.libre = (I.asientos ?? []).map(a => ({ ...a, p: L.at(a.x, a.z, a.y), m: a.mesa && L.at(a.mesa[0], a.mesa[2], a.mesa[1]), yaw: (s.yaw + (a.yaw ?? 0)) * RAD }));
      T.barra = I.barra && L.at(...I.barra); T.vozP = I.voz ? L.at(I.voz[0], I.voz[2], I.voz[1]) : null; T.centro = L.at(0, 0);
      if (T.barra) g.thing('td:' + k, T.barra, s.pedir ?? 'Mirar qué hay', () => this.atiende(g, T), { r: 1.7, icon: 'talk' });
      T.libre.forEach((a, i) => a.pie || g.thing(`td:${k}:${i}`, a.p.clone().add(V(Math.sin(a.yaw), 0, Math.cos(a.yaw)).multiplyScalar(0.3)), s.sentarse ?? 'Sentarte', () => this.atiende(g, T, a), { r: 1.15 })); I.abre?.(g, T, this); }
  }
  /** The people of a place are there while the player is near enough to see them. */
  puebla(T, on) {
    if (T.on === on) return; T.on = on; const A = this.eng.actors, { k, s, L, info: I } = T, ids = [s.dueno?.id, ...(I.publico ?? []).map((_, i) => `${k}_p${i}`)].filter(Boolean); if (!on) { for (const i of ids) A.remove(i); return; }
    try {
      if (s.dueno && I.barman) { const p = L.at(...I.barman); T.dueno = A.add(s.dueno.id, s.dueno.kind, p, { ...s.dueno, yaw: (s.yaw + (I.barmanYaw ?? 0)) * RAD, fixed: true }); if (I.barmanPose) T.dueno.setPose(I.barmanPose); }
      const n = Q.level === 'low' ? 1 : Q.level === 'med' ? 2 : 9; (I.publico ?? []).slice(0, n).forEach((q, i) => { const [seed, sex] = s.gente[i % s.gente.length], a = A.add(`${k}_p${i}`, 'folk', L.at(q.x, q.z, q.y), { seed, sex, yaw: (s.yaw + (q.yaw ?? 0)) * RAD, fixed: true, solid: false }); if (!q.de) a.setPose('sit'); }); I.puebla?.(T, this);
    } catch (e) { console.warn('tiendas: people', k, e); }
  }
  dice(T, t, sec = 3) { if (!t) return; const l = Array.isArray(t) ? t[this.n++ % t.length] : t; this.eng.ui.bark(T.dueno ? () => T.dueno.head : T.vozP, l, sec); if (T.dueno) { T.dueno.talk = true; this.g.wait(Math.min(sec, l.length * 0.06)).then(() => { if (T.dueno) T.dueno.talk = false; }, () => {}); } }

  // ---------- ordering ----------
  /** One at a time: whoever presses again while they are talking to her does not order twice. */
  async atiende(g, T, seat = null) { if (this.atiendo) return; this.atiendo = true; try { await this.sirve(g, T, seat); } finally { this.atiendo = false; } }
  async sirve(g, T, seat) {
    const eng = this.eng, pl = eng.player, { s } = T; this.puebla(T, true); let sat = null, first = true; this.voz = T.dueno ? () => T.dueno.head : T.vozP;
    const libre = () => seat ?? T.libre[0];
    const siéntate = async a => { if (sat) return; const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)), r = V(-f.z, 0, f.x), h = a.pie ? 1.5 : 1.5; await g.fadeOut(0.35); sat = a; pl.vel?.set?.(0, 0, 0); pl.teleport(a.p, a.yaw); pl.faceTo = a.yaw; if (!a.pie) pl.setPose('sit'); g.shot(a.p.clone().addScaledVector(f, a.pie ? -1.5 : 2.5).addScaledVector(r, a.pie ? 1.7 : 1.0).setY(a.p.y + h), a.p.clone().setY(a.p.y + (a.pie ? 1.15 : 0.78)), { fov: 40 }); await g.fadeIn(0.35); };
    if (!seat && s.charla) { await s.charla(g, T, this); if (eng.fast) return; pl.control = false; }
    try {
      if (seat) await siéntate(seat); else { pl.faceTo = T.dueno ? Math.atan2(T.dueno.pos.x - pl.pos.x, T.dueno.pos.z - pl.pos.z) : pl.yaw; } this.dice(T, s.hola, 3.4); await g.wait(eng.fast ? 0.1 : 0.9);
      for (;;) {
        const id = await this.carta(T, first ? s.sub : null); first = false; if (!id) break; const D = COMIDA[id], C = COSAS[id]; if (!this.paga(this.precio((D ?? C).cost))) { this.dice(T, s.sin); continue; }
        if (this.tiene('labia')) this.gasta('labia'); if (C) { T.info.vende?.(T, this, id); this.talega.mete(id); this.dice(T, C.dice ?? s.toma ?? ['Que lo disfrutes, mi arma.', 'Eso está hecho. Cuídamelo.', 'Buena elección. Se nota el gusto.']); eng.ui.toast(`${C.n}: en la talega`, { sec: 2.6, sfx: 'pickup' }); eng.game.save(); if (eng.fast) break; await g.wait(0.7); continue; }
        if (!sat) await siéntate(libre()); await this.comensal.come(g, id, sat, this); const f = V(Math.sin(sat.yaw), 0, Math.cos(sat.yaw)), r = V(-f.z, 0, f.x); g.shot(sat.p.clone().addScaledVector(f, sat.pie ? -1.5 : 2.3).addScaledVector(r, sat.pie ? 1.6 : -0.9).setY(sat.p.y + 1.45), sat.p.clone().setY(sat.p.y + (sat.pie ? 1.15 : 0.8)), { fov: 40 });
        this.st.comido[id] = (this.st.comido[id] ?? 0) + 1; this.efecto(D.ef, id, D.t); if (s.codex) g.codex(s.codex); g.codex(id); s.trasComer?.(g, T, this, id); eng.game.save(); if (eng.fast) break; await g.wait(1.3); this.dice(T, s.otra); await g.wait(0.8);
      }
      this.dice(T, s.adios); if (s.codex && !eng.fast) g.codex(s.codex); if (sat) { await g.fadeOut(0.3); pl.setPose(null); const f = V(Math.sin(sat.yaw), 0, Math.cos(sat.yaw)); pl.teleport(sat.k || sat.pie ? sat.p : sat.sal ? T.L.at(sat.sal[0], sat.sal[1], sat.y) : sat.p.clone().addScaledVector(f, 0.5), sat.yaw); sat = null; g.release(); eng.cam.snap(pl.yaw); await g.fadeIn(0.35); }
    } finally { pl.faceTo = null; if (pl.pose === 'sit') pl.setPose(null); if (sat) { g.release(); eng.gfx.fadeIn(0.1); } this.boton = null; this.cartel(null); }
  }
  /** A knot of story/tiendas.ink, with the bars and the camera of any other talk. */
  async habla(g, knot) { const eng = this.eng, pl = eng.player; pl.control = false; eng.gfx.setBars(true); eng.ui.prompt(null); try { await eng.story.run('tiendas', knot, g, {}); g.check(); } finally { if (!eng.game.inCine) { eng.gfx.setBars(false); pl.control = true; } } return eng.game.state.flags; }
  futbolin(g, T) { return futbolin(this, g, T); }
  precio(c) { return Math.max(c > 0 ? 1 : 0, c - (this.tiene('labia') ? 1 : 0)); }
  /** The menu: one line for each thing, with its picture. Gives back what was chosen, or null. */
  async carta(T, sub) {
    const ui = this.eng.ui, { s } = T; if (this.auto) { const a = this.auto; this.auto = null; return a; } if (this.eng.fast) return null; const purse = this.perras;
    return ui._card(done => {
      const p = ui._panel(s.nombre, sub, 'td'), list = el('div', 'shop-list'); p.append(put(el('div', 'shop-purse'), perra(), el('span', '', cuantas(purse))), list);
      for (const id of [...(s.carta ?? []), ...(s.vende ?? [])]) {
        const D = COMIDA[id] ?? COSAS[id], cosa = !COMIDA[id], own = cosa && (this.st.bag[id] ?? 0) >= D.max, cost = this.precio(D.cost), poor = !own && purse < cost;
        const b = ui._btn('item' + (own ? ' owned' : poor ? ' poor' : ''), null, () => { if (own) return ui._sfx('ui_back'); if (poor) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return ui._sfx('lock_slip'); } ui._sfx('coin'); done(id); }, { sfx: null }), im = el('img', 'foto'), c = el('span', 'cost');
        im.src = foto(D.vaso ?? D.model ?? id); im.alt = ''; if (own) c.append(document.createTextNode('Ya lo llevas')); else put(c, el('small', '', D.verbo ?? (cosa ? 'Comprar' : 'Pedir')), perra(), document.createTextNode(String(cost))); const nm = el('span', 'nm', D.n); if (cosa && this.st.bag[id] > 0 && D.max > 1) nm.append(el('i', 'td-n', 'llevas ' + this.st.bag[id])); put(b, im, nm, c, el('span', 'ds', D.d), el('span', 'no', 'No te llegan las perras')); list.append(b); }
      p.append(put(el('div', 'p-foot'), ui._btn('btn', s.come ? 'Ya está' : 'Listo', () => done(null), { sfx: 'ui_back' }))); p._back = () => done(null); return p;
    });
  }

  // ---------- what it does to you ----------
  efecto(k, de, t = null) {
    const ui = this.eng.ui; if (k === 'naranjas') { this.eng.game.give('orange', 2, false, 'Dos naranjas de la casa'); return; }
    if (k === 'sorpresa') { if (Math.random() < 0.28 || (this.st.comido.roscon ?? 0) % 5 === 4) { this.talega.mete('rey'); this.gana(6, '¡El rey! La corona es tuya'); } else ui.toast('El haba. Pagas tú, que es lo que ya habías hecho.', { sec: 4, sfx: 'pin_tick' }); return; }
    const E = EFECTOS[k]; if (!E) return; const old = this.st.ef[k]?.t ?? 0; this.st.ef[k] = { t: E.t ? Math.max(old, t ?? E.t) : 0, uses: E.uses ?? 0, de }; ui.toast(`${E.n}: ${E.d}`, { sec: 4.5, sfx: 'tile_get' }); this.pinta();
  }
  tiene(k) { return !!this.eng.game.state?.tiendas?.ef?.[k]; }
  gasta(k) { const e = this.st.ef[k]; if (e && e.uses && --e.uses <= 0) { delete this.st.ef[k]; this.pinta(); } }
  pinta() {
    const H = this.eng.ui.hudEl; if (!H) return; this.efEl ??= H.appendChild(el('div', 'td-ef')); const E = this.eng.game.state?.tiendas?.ef ?? {}, ks = Object.keys(E), key = ks.map(k => k + E[k].de).join();
    if (this.efKey !== key) { this.efKey = key; this.efEl.replaceChildren(...ks.map(k => { const s = el('span'), i = el('img'); i.src = foto(COMIDA[E[k].de]?.vaso ?? E[k].de); i.alt = EFECTOS[k].n; s.append(i); return s; })); } ks.forEach((k, i) => this.efEl.children[i]?.style.setProperty('--p', EFECTOS[k].t ? (E[k].t / EFECTOS[k].t).toFixed(3) : 1));
  }
  cartel(n, d) { const R = this.eng.ui.root ?? document.body; this.cEl ??= R.appendChild(put(el('div', 'td-cartel'), el('b'), el('i'))); if (n) { this.cEl.children[0].textContent = n; this.cEl.children[1].textContent = d ?? ''; } this.cEl.classList.toggle('on', !!n); }

  /** After the game's own update. */
  paso(dt) {
    const eng = this.eng, pl = eng.player, ui = eng.ui; if (!eng.world?.done || !eng.game.chapter) return;
    if ((this.tt = (this.tt ?? 0) - dt) < 0) { this.tt = 0.5; if (!eng.fast || this.auto) for (const T of this.aqui) if (T.centro) { const d = Math.hypot(T.centro.x - pl.pos.x, T.centro.z - pl.pos.z); if (d < 27) this.puebla(T, true); else if (d > 40) this.puebla(T, false); for (const [n, p, v] of T.info.sonido ?? []) { const on = d < 19; if (on !== !!T.suena) eng.audio?.loop(n, on, { pos: T.L.at(p[0], p[2], p[1]), vol: v }); } if (T.info.sonido) T.suena = d < 19; } this.pinta(); }
    const E = eng.game.state.tiendas?.ef; if (E && pl.control && !ui.modal) for (const k in E) if (EFECTOS[k]?.t) { E[k].t -= dt; if (E[k].t <= 0) { delete E[k]; ui.toast(`Se te ha pasao: ${EFECTOS[k].n}`); } }
    if (this.boton) { ui.prompt(this.boton); if (eng.input.take('use') || eng.input.take('jump')) this.pulsao = true; }
    if (this.tiene('callao')) pl.noiseK *= 0.75; this.talega.paso(dt); for (const T of this.aqui) if (T.on) T.info.paso?.(dt, T, this);
    if (this.quiereTalega) { this.quiereTalega = false; if (ui.playing && !ui.modal) this.talega.abre(); }
  }
}

export function install(eng) {
  const T = eng.tiendas = new Tiendas(eng), G = eng.game, P = eng.phys, ui = eng.ui, css = document.head.appendChild(document.createElement('link')); css.rel = 'stylesheet'; css.href = new URL('../css/tiendas.css', import.meta.url).href;
  const build = G.build.bind(G); G.build = async (dist, ch) => { T.cap = ch?.id ?? null; try { await T.prepara(dist.id); } catch (e) { console.warn('tiendas', e); } await build(dist, ch); try { T.reparte(eng.world); } catch (e) { console.error('perras', e); } if (T.luces.length) { for (const l of T.luces) l.ground = -80; eng.gfx.setLamps(eng.world.lamps); } const W = eng.world, la = W?.lightAt?.bind(W); if (la) W.lightAt = p => la(p) * T.talega.luz(); };   // a lamp indoors throws no round pool of light over the steps and through the walls
  const api = G.api.bind(G); G.api = tok => { const g = api(tok), abre = g.lockpick; g.lockpick = async o => { const ok = await abre(o); if (ok) T.cerradura(o ?? {}); return ok; }; try { T.abre(g); } catch (e) { console.error('tiendas', e); } return g; };
  const update = G.update.bind(G); G.update = dt => { update(dt); T.paso(dt); };
  const char = eng.player.char, cu = char.update.bind(char); char.update = (dt, s) => { cu(dt, s); T.comensal.paso(dt); };
  const move = P.moveCharacter.bind(P), w = V(); P.moveCharacter = (c, dt, wish, j) => { let k = 1; if (c === eng.player.body) { if (T.tiene('cuerda')) k = 1.07; if (T.tiene('ligera') && wish.length() < 2.6) k *= 1.16; } return move(c, dt, k !== 1 ? w.copy(wish).multiplyScalar(k) : wish, j); };
  const naranja = G.throwOrange.bind(G); G.throwOrange = () => { const u = G.state.up, b = u.brazo; if (!T.tiene('hierro')) return naranja(); u.brazo = (b ?? 0) + 1; try { naranja(); } finally { if (b === undefined) delete u.brazo; else u.brazo = b; } };
  // the fan, the medal and a steady pulse go through the ease that the lock already has for bought picks and second tries
  const lock = ui.lockpick.bind(ui); ui.lockpick = async (o = {}) => { const B = T.talega, k = (T.tiene('pulso') ? 1.2 : 0) + (B.tiene('medalla') ? 0.3 : 0) + (T.atranque && B.tiene('abanico') ? 0.8 : 0); const ok = await lock(k ? { ...o, ease: (o.ease ?? 0) + k } : o); if (ok) { T.gasta('pulso'); T.atranque = false; } else if (ok === false) { if (B.tiene('abanico') && !T.atranque) ui.toast('Le das aire con el abanico: ya está más blanda', { sec: 3 }); T.atranque = true; } return ok; };
  const caught = G.caught.bind(G); G.caught = d => T.talega.salva(d) ? Promise.resolve() : caught(d);
  // in a list longer than its window the next line is under the buttons of the panel: up and down go by the list until it ends
  const nav = ui._nav.bind(ui); ui._nav = (dx, dy) => { const a = document.activeElement, n = dy && !dx && a?.parentElement?.matches?.('.td .shop-list') ? (dy > 0 ? a.nextElementSibling : a.previousElementSibling) : null; if (!n) return nav(dx, dy); ui._focus(n); n.scrollIntoView({ block: 'nearest' }); };
  // the bag: a button in the journal, and B
  const journal = ui._journal.bind(ui); ui._journal = () => { journal(); const S = ui.stack?.at(-1), f = S?.el?.querySelector?.('.p-foot') ?? document.querySelector('.panel .p-foot'); if (f && !f.querySelector('.td-tal')) { const n = Object.values(T.st.bag).reduce((a, b) => a + b, 0), b = ui._btn('btn td-tal', n ? `Talega  ${n}` : 'Talega', () => T.talega.abre(() => S && ui._pop(S))); f.insertBefore(b, f.lastElementChild); } };
  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && e.target?.tagName !== 'INPUT') T.quiereTalega = true; });
  return T;
}
