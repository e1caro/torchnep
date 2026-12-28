// The shops and taverns: they stand themselves on the real street fronts of a district (plan, called by districts/real.js), are peopled when the player comes near,
// sell, feed, and keep what was bought in state.tiendas. Everything is hung on the running game from outside: main.js calls install(eng), and nothing else knows of it.
import * as THREE from 'three';
import { Q, isTouch } from './core.js';
import { COMIDA, EFECTOS } from './tiendas/catalogo.js';
import { SITIOS } from './tiendas/lugares.js';
import { carga, foto } from './tiendas/modelos.js';
import { Comensal } from './tiendas/comer.js';

const RAD = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, put = (p, ...k) => { p.append(...k.filter(Boolean)); return p; };
const ICON = '<svg viewBox="0 0 24 24"></svg>';

export class Tiendas {
  constructor(eng) { this.eng = eng; this.aqui = []; this.comensal = new Comensal(eng); this.boton = null; this.pulsao = false; this.voz = null; this.auto = null; this.n = 0; this.luces = []; }
  get st() { return this.eng.game.state.tiendas ??= { bag: {}, ef: {}, comido: {} }; }
  de(dist) { return Object.entries(SITIOS).filter(([, s]) => s.dist === dist); }

  // ---------- building ----------
  /** The models a district's shops need, before it is built. */
  prepara(dist) { this.aqui = []; this.luces = []; return carga([...new Set(this.de(dist).flatMap(([, s]) => s.modelos ?? []))]); }
  /** Cut the shops' stretches out of a plan's street fronts and build them there. Gives back the plan without them. */
  plan(w, map) {
    const id = this.eng.world?.id; let F = map.fronts; if (!F?.length) return map;
    for (const [k, s] of this.de(id)) {
      if (this.aqui.some(q => q.k === k)) continue; const [x, z] = s.at, fx = Math.sin(s.yaw * RAD), fz = Math.cos(s.yaw * RAD), out = []; let hit = 0;
      for (const f of F) { const [kind, X, Z, W, yaw] = f, off = (X - x) * fx + (Z - z) * fz, u = (X - x) * fz - (Z - z) * fx, turn = Math.abs(((yaw - s.yaw + 540) % 360) - 180), a = u - W / 2, b = u + W / 2;
        if (turn > (s.giro ?? 3) || Math.abs(off) > (s.fondo ?? 0.6) || b < -s.w / 2 + 0.02 || a > s.w / 2 - 0.02) { out.push(f); continue; } hit++;
        for (const [c, d] of [[a, -s.w / 2], [s.w / 2, b]]) if (d - c > 0.06) { const m = (c + d) / 2 - u; out.push([kind === 'end' ? 'house' : kind, X + m * fz, Z - m * fx, d - c, yaw, f[5], f[6], (f[7] ?? 1) + 3]); } }
      if (!hit) continue; F = out;
      const at = (lx, lz, y = 0) => V(x + fz * lx + fx * lz, y, z - fx * lx + fz * lz), L = { x, z, yaw: s.yaw, at, add: (part, lx = 0, lz = 0, r = 0, y = 0) => { const p = at(lx, lz), h = w.add(part, p.x, p.z, s.yaw + r, y); (part.userData?.lights ?? []).forEach((l, i) => { if (l.dentro && h?.lights[i]) this.luces.push(h.lights[i]); }); return h; }, point: (n, lx, lz) => { const p = at(lx, lz); return w.point(n, p.x, p.z); } };
      try { this.aqui.push({ k, s, L, info: s.build(w, L) ?? {}, on: false }); } catch (e) { console.error('tiendas:', k, e); }
    }
    return F === map.fronts ? map : { ...map, fronts: F };
  }

  // ---------- people and things ----------
  abre(g) {
    this.g = g; for (const T of this.aqui) { const { k, s, L, info: I } = T; T.on = false; T.libre = (I.asientos ?? []).map(a => ({ ...a, p: L.at(a.x, a.z, a.y), yaw: (s.yaw + (a.yaw ?? 0)) * RAD }));
      T.barra = I.barra && L.at(...I.barra); T.vozP = I.voz ? L.at(I.voz[0], I.voz[2], I.voz[1]) : null; T.centro = L.at(0, 0);
      if (T.barra) g.thing('td:' + k, T.barra, s.pedir ?? 'Mirar qué hay', () => this.atiende(g, T), { r: 1.7, icon: 'talk' });
      T.libre.forEach((a, i) => g.thing(`td:${k}:${i}`, a.p.clone().add(V(Math.sin(a.yaw), 0, Math.cos(a.yaw)).multiplyScalar(0.3)), s.sentarse ?? 'Sentarte', () => this.atiende(g, T, a), { r: 1.15 })); }
  }
  /** The people of a place are there while the player is near enough to see them. */
  puebla(T, on) {
    if (T.on === on) return; T.on = on; const A = this.eng.actors, { k, s, L, info: I } = T, ids = [s.dueno?.id, ...(I.publico ?? []).map((_, i) => `${k}_p${i}`)].filter(Boolean); if (!on) { for (const i of ids) A.remove(i); return; }
    try {
      if (s.dueno && I.barman) { const p = L.at(...I.barman); T.dueno = A.add(s.dueno.id, s.dueno.kind, p, { ...s.dueno, yaw: (s.yaw + (I.barmanYaw ?? 0)) * RAD, fixed: true }); }
      const n = Q.level === 'low' ? 1 : Q.level === 'med' ? 2 : 9; (I.publico ?? []).slice(0, n).forEach((q, i) => { const [seed, sex] = s.gente[i % s.gente.length], a = A.add(`${k}_p${i}`, 'folk', L.at(q.x, q.z, q.y), { seed, sex, yaw: (s.yaw + (q.yaw ?? 0)) * RAD, fixed: true, solid: false }); if (!q.de) a.setPose('sit'); });
    } catch (e) { console.warn('tiendas: people', k, e); }
  }
  dice(T, t, sec = 3) { if (!t) return; const l = Array.isArray(t) ? t[this.n++ % t.length] : t; this.eng.ui.bark(T.dueno ? () => T.dueno.head : T.vozP, l, sec); if (T.dueno) { T.dueno.talk = true; this.g.wait(Math.min(sec, l.length * 0.06)).then(() => { if (T.dueno) T.dueno.talk = false; }, () => {}); } }

  // ---------- ordering ----------
  async atiende(g, T, seat = null) {
    const eng = this.eng, pl = eng.player, { s } = T; this.puebla(T, true); let sat = null, first = true; this.voz = T.dueno ? () => T.dueno.head : T.vozP;
    const libre = () => seat ?? T.libre[0];
    const siéntate = async a => { if (sat) return; await g.fadeOut(0.35); sat = a; pl.vel?.set?.(0, 0, 0); pl.teleport(a.p, a.yaw); pl.faceTo = a.yaw; pl.setPose('sit'); const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)), r = V(-f.z, 0, f.x); g.shot(a.p.clone().addScaledVector(f, 2.5).addScaledVector(r, 1.0).setY(a.p.y + 1.5), a.p.clone().setY(a.p.y + 0.78), { fov: 40 }); await g.fadeIn(0.35); };
    try {
      if (seat) await siéntate(seat); else { pl.faceTo = T.dueno ? Math.atan2(T.dueno.pos.x - pl.pos.x, T.dueno.pos.z - pl.pos.z) : pl.yaw; } this.dice(T, s.hola, 3.4); await g.wait(eng.fast ? 0.1 : 0.9);
      for (;;) {
        const id = await this.carta(T, first ? s.sub : null); first = false; if (!id) break; const D = COMIDA[id]; if (!this.paga(D.cost)) { this.dice(T, s.sin); continue; }
        if (!sat) await siéntate(libre()); await this.comensal.come(g, id, sat, this); const f = V(Math.sin(sat.yaw), 0, Math.cos(sat.yaw)), r = V(-f.z, 0, f.x); g.shot(sat.p.clone().addScaledVector(f, 2.3).addScaledVector(r, -0.9).setY(sat.p.y + 1.4), sat.p.clone().setY(sat.p.y + 0.8), { fov: 40 });
        this.st.comido[id] = (this.st.comido[id] ?? 0) + 1; this.efecto(D.ef, id); g.codex('patio_san_eligio'); eng.game.save(); if (eng.fast) break; await g.wait(1.3); this.dice(T, s.otra); await g.wait(0.8);
      }
      this.dice(T, s.adios); if (sat) { await g.fadeOut(0.3); pl.setPose(null); const f = V(Math.sin(sat.yaw), 0, Math.cos(sat.yaw)); pl.teleport(sat.k ? sat.p : sat.p.clone().addScaledVector(f, 0.5), sat.yaw); sat = null; g.release(); eng.cam.snap(pl.yaw); await g.fadeIn(0.35); }
    } finally { pl.faceTo = null; if (pl.pose === 'sit') pl.setPose(null); if (sat) { g.release(); eng.gfx.fadeIn(0.1); } this.boton = null; this.cartel(null); }
  }
  paga(n) { const s = this.eng.game.state; if (s.inv.duende < n) return false; s.inv.duende -= n; this.eng.game.hudCounts(); return true; }
  /** The menu: one line for each thing, with its picture. Gives back what was chosen, or null. */
  async carta(T, sub) {
    const ui = this.eng.ui, { s } = T; if (this.auto) { const a = this.auto; this.auto = null; return a; } if (this.eng.fast) return null; const purse = this.eng.game.state.inv.duende;
    return ui._card(done => {
      const p = ui._panel(s.nombre, sub, 'td'), ic = el('span', 'ic'), list = el('div', 'shop-list'), d = () => { const q = el('span', 'ic'); q.innerHTML = document.querySelector('.counts .ic')?.parentElement ? this.icono() : ICON; return q; }; ic.innerHTML = this.icono(); p.append(put(el('div', 'shop-purse'), ic, el('span', '', String(purse)), el('span', '', 'de duende')), list);
      for (const id of s.carta) { const D = COMIDA[id], b = ui._btn('item' + (purse < D.cost ? ' poor' : ''), null, () => { if (purse < D.cost) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return ui._sfx('lock_slip'); } ui._sfx('coin'); done(id); }, { sfx: null }), im = el('img', 'foto'), c = el('span', 'cost'); im.src = foto(id); im.alt = ''; put(c, el('small', '', D.verbo ?? 'Pedir'), d(), document.createTextNode(String(D.cost))); put(b, im, el('span', 'nm', D.n), c, el('span', 'ds', D.d), el('span', 'no', 'No te llega el duende')); list.append(b); }
      p.append(put(el('div', 'p-foot'), ui._btn('btn', s.come ? 'Ya está' : 'Listo', () => done(null), { sfx: 'ui_back' }))); p._back = () => done(null); return p;
    });
  }
  icono() { return this._ic ??= (() => { const e = [...document.querySelectorAll('.cnt')].map(q => q.querySelector('.ic')).filter(Boolean); return (e[1] ?? e[0])?.innerHTML ?? ICON; })(); }

  // ---------- what it does to you ----------
  efecto(k, de) { const E = EFECTOS[k]; if (!E) return; this.st.ef[k] = { t: E.t ?? 0, uses: E.uses ?? 0, de }; this.eng.ui.toast(`${E.n}: ${E.d}`, { sec: 4.5, sfx: 'tile_get' }); this.pinta(); }
  tiene(k) { return !!this.eng.game.state?.tiendas?.ef?.[k]; }
  gasta(k) { const e = this.st.ef[k]; if (e && e.uses && --e.uses <= 0) { delete this.st.ef[k]; this.pinta(); } }
  pinta() {
    const H = this.eng.ui.hudEl; if (!H) return; this.efEl ??= H.appendChild(el('div', 'td-ef')); const E = this.eng.game.state?.tiendas?.ef ?? {}, ks = Object.keys(E), key = ks.map(k => k + E[k].de).join();
    if (this.efKey !== key) { this.efKey = key; this.efEl.replaceChildren(...ks.map(k => { const s = el('span'), i = el('img'); i.src = foto(E[k].de); i.alt = EFECTOS[k].n; s.append(i); return s; })); } ks.forEach((k, i) => this.efEl.children[i]?.style.setProperty('--p', EFECTOS[k].t ? (E[k].t / EFECTOS[k].t).toFixed(3) : 1));
  }
  cartel(n, d) { const R = this.eng.ui.root ?? document.body; this.cEl ??= R.appendChild(put(el('div', 'td-cartel'), el('b'), el('i'))); if (n) { this.cEl.children[0].textContent = n; this.cEl.children[1].textContent = d ?? ''; } this.cEl.classList.toggle('on', !!n); }

  /** After the game's own update. */
  paso(dt) {
    const eng = this.eng, pl = eng.player, ui = eng.ui; if (!eng.world?.done || !eng.game.chapter) return;
    if ((this.tt = (this.tt ?? 0) - dt) < 0) { this.tt = 0.5; if (!eng.fast || this.auto) for (const T of this.aqui) if (T.centro) { const d = Math.hypot(T.centro.x - pl.pos.x, T.centro.z - pl.pos.z); if (d < 27) this.puebla(T, true); else if (d > 40) this.puebla(T, false); } this.pinta(); }
    const E = eng.game.state.tiendas?.ef; if (E && pl.control && !ui.modal) for (const k in E) if (EFECTOS[k]?.t) { E[k].t -= dt; if (E[k].t <= 0) { delete E[k]; ui.toast(`Se te ha pasao: ${EFECTOS[k].n}`); } }
    if (this.boton) { ui.prompt(this.boton); if (eng.input.take('use') || eng.input.take('jump')) this.pulsao = true; }
    if (this.tiene('callao')) pl.noiseK *= 0.75;
  }
}

export function install(eng) {
  const T = eng.tiendas = new Tiendas(eng), G = eng.game, P = eng.phys, ui = eng.ui, css = document.head.appendChild(document.createElement('link')); css.rel = 'stylesheet'; css.href = new URL('../css/tiendas.css', import.meta.url).href;
  const build = G.build.bind(G); G.build = async (dist, ch) => { try { await T.prepara(dist.id); } catch (e) { console.warn('tiendas', e); } await build(dist, ch); if (T.luces.length) { for (const l of T.luces) l.ground = -80; eng.gfx.setLamps(eng.world.lamps); } };   // a lamp indoors throws no round pool of light over the steps and through the walls
  const api = G.api.bind(G); G.api = tok => { const g = api(tok); try { T.abre(g); } catch (e) { console.error('tiendas', e); } return g; };
  const update = G.update.bind(G); G.update = dt => { update(dt); T.paso(dt); };
  const char = eng.player.char, cu = char.update.bind(char); char.update = (dt, s) => { cu(dt, s); T.comensal.paso(dt); };
  const move = P.moveCharacter.bind(P), w = V(); P.moveCharacter = (c, dt, wish, j) => move(c, dt, c === eng.player.body && T.tiene('cuerda') ? w.copy(wish).multiplyScalar(1.07) : wish, j);
  const naranja = G.throwOrange.bind(G); G.throwOrange = () => { const u = G.state.up, b = u.brazo; if (!T.tiene('hierro')) return naranja(); u.brazo = (b ?? 0) + 1; try { naranja(); } finally { if (b === undefined) delete u.brazo; else u.brazo = b; } };
  const lock = ui.lockpick.bind(ui); ui.lockpick = async (o = {}) => { if (!T.tiene('pulso')) return lock(o); const ok = await lock({ ...o, ease: (o.ease ?? 0) + 1.2 }); if (ok) T.gasta('pulso'); return ok; };
  return T;
}
