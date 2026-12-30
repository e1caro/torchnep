// The game itself: loads a chapter's district, runs its beats in order, keeps the save, and gives chapter
// scripts their small language (g). Also everything the player does between script lines: using things,
// picking things up, throwing oranges, carrying the candil, being caught.
import * as THREE from 'three';
import { clamp, damp, dist2, ev, store, opts, Q, params } from './core.js';
import { World } from './world.js';
import { CHAPTERS, DISTRICTS, UPGRADES } from './chapters/index.js';
import { CODEX } from './codex.js';

const CANCEL = Symbol('cancel');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FRESH = () => ({ chapter: null, beat: null, flags: {}, inv: { orange: 0, duende: 0, perras: 0, key: 0 }, items: [], up: {}, codex: [], tiles: [], taken: {}, done: [], time: 0, caught: 0 });

export class Game {
  constructor(eng) {
    this.eng = eng; this.state = Object.assign(FRESH(), store.get('save', null) ?? {}); this.state.inv.perras ??= 0;   // a save from before there was money
    this.token = 0; this.sleepers = []; this.polls = []; this.time = 0; this.hint = null; this.inShot = false; this.inCine = 0;
    this.thrown = []; this.failing = false; this.botLog = []; this.botWarps = 0; this.chapter = null; this.beatIx = 0; this.resuming = false; this.candilOn = false; this.goal = null;
    this.candil = new THREE.PointLight(0xffb45e, 0, 11, 1.8); eng.gfx.scene.add(this.candil);
    ev.on('caught', d => this.caught(d)); ev.on('fell', () => this.caught({ by: 'fall' }));
    ev.on('restart', () => this.restart()); ev.on('quit', () => this.quit());
    eng.ui.setCodex?.(CODEX, this.state.codex);
  }
  get hasSave() { return !!this.state.chapter; }
  save() { this.state.time = Math.round(this.state.time); store.set('save', this.state); }
  newGame() { this.state = FRESH(); this.save(); this.eng.ui.setCodex?.(CODEX, this.state.codex); }
  chapterList() { return CHAPTERS.filter(c => !c.hidden).map((c, i) => ({ id: c.id, n: i + 1, title: c.title, unlocked: i === 0 || this.state.done.includes(CHAPTERS[i - 1].id) || this.state.done.includes(c.id) || this.state.chapter === c.id || !!this.eng.unlockAll })); }

  // ---------- time, waiting ----------
  sleep(sec, tok = this.token) { return new Promise((res, rej) => this.sleepers.push({ at: this.time + sec, res, rej, tok })); }
  poll(fn, { timeout = 0, bot = null, label = '', help = null, after = 45 } = {}, tok = this.token) { return new Promise((res, rej) => this.polls.push({ fn, res, rej, tok, t0: this.time, timeout, bot, label, help, after })); }
  pump() {
    for (let i = this.sleepers.length - 1; i >= 0; i--) { const s = this.sleepers[i]; if (s.tok !== this.token) { this.sleepers.splice(i, 1); s.rej(CANCEL); } else if (this.time >= s.at) { this.sleepers.splice(i, 1); s.res(); } }
    for (let i = this.polls.length - 1; i >= 0; i--) {
      const p = this.polls[i]; if (p.tok !== this.token) { this.polls.splice(i, 1); p.rej(CANCEL); continue; }
      let v = false; try { v = p.fn(); } catch (e) { console.error('until', p.label, e); v = true; }
      if (!v && this.eng.bot) { try { p.bot?.(); } catch (e) { console.error('bot', e); } if (this.time - p.t0 > (p.timeout || 60)) { this.note(`BOT TIMEOUT in until(${p.label})`); v = 'timeout'; } }
      else if (!v && p.timeout && this.time - p.t0 > p.timeout) v = 'timeout';
      if (v) { this.polls.splice(i, 1); p.res(v); }
    }
  }
  note(msg) { const m = `[${this.chapter?.id ?? '-'}/${this.chapter?.beats?.[this.beatIx]?.id ?? '-'}] ${msg}`; this.botLog.push(m); console.warn(m); }

  // ---------- places ----------
  /** A place: 'name' of a district point, '@actor' or '@player' (their head), [x, y, z], a Vector3, or a function returning one. */
  /** Nobody is put where somebody already stands (several share a place when a scene is loaded from the save): the free spot nearest to it, beside, behind or before. */
  sitio(p, id) {
    const pl = this.eng.player, nav = this.eng.nav, L = this.eng.actors.list.filter(a => a.id !== id && !a.hidden).map(a => a.pos); L.push(this.resuming ? this.pt(this.chapter.beats[this.beatIx].at ?? this.chapter.start ?? 'start') : pl.pos); const free = q => !L.some(b => Math.abs(b.y - q.y) < 1.5 && (b.x - q.x) ** 2 + (b.z - q.z) ** 2 < 0.55); if (free(p)) return p;
    const y = p.yaw ?? 0, s = Math.sin(y), c = Math.cos(y); for (const [r, f] of [[0.95, -0.35], [-0.95, -0.35], [0, -1.2], [0.7, -1.4], [-0.7, -1.4], [1.7, -0.6], [-1.7, -0.6], [0, 1.2]]) { const w = new THREE.Vector3(p.x + c * r + s * f, p.y, p.z - s * r + c * f), k = nav?.closest(w, { x: 0.4, y: 1, z: 0.4 }); if (!k || (k.x - w.x) ** 2 + (k.z - w.z) ** 2 > 0.09) continue; const q = new THREE.Vector3(k.x, k.y, k.z); q.yaw = p.yaw; if (free(q)) return q; }
    return p;
  }
  pt(x, head = false) {
    const eng = this.eng;
    if (x == null) return null; if (typeof x === 'function') return x(); if (x.isVector3) return x; if (Array.isArray(x)) return V(x[0], x[1], x[2]);
    if (typeof x === 'object' && 'x' in x) return V(x.x, x.y, x.z);
    if (x[0] === '@') { const a = x === '@player' || x === '@espe' ? eng.player : eng.actors.get(x.slice(1)); if (!a) { console.warn('no actor', x); return eng.player.pos.clone(); } return head ? a.head : a.pos.clone(); }
    const p = eng.world.points[x] ?? eng.world.doors[x]?.lock; if (!p) { console.warn('no point', x); return eng.player.pos.clone(); } return p;
  }
  live(x) { return typeof x === 'string' && x[0] === '@' ? () => this.pt(x, true) : this.pt(x); }

  // ---------- running a chapter ----------
  async play(id, beatId = null) {
    const eng = this.eng, ui = eng.ui, tok = ++this.token; this.failing = false; this.graceTo = Infinity; eng.actors.safe = true;   // nobody is caught behind the black screen: not by the guards of the scene that goes, nor by the new ones, who already walk while the pictures load
    const meta = CHAPTERS.find(c => c.id === id) ?? CHAPTERS[0];
    try {
      await eng.gfx.fadeOut(eng.fast ? 0.05 : 0.5); ui.hud(false); ui.objective(null); ui.prompt(null); this.clearMarkers(); eng.cam.release(); this.inShot = false; this.inCine = 0; eng.gfx.setBars(false);
      const ch = (await meta.load()).default; if (tok !== this.token) return; this.chapter = ch; ch.id = meta.id; ch.title = ch.title ?? meta.title;
      const dist = (await DISTRICTS[ch.district]()).default; if (tok !== this.token) return;
      ui.loading?.(true, ch.title, ch.id, ch.sub);
      if (!eng.fast) { await ui.plateReady; if (tok !== this.token) return; }
      if (eng.cast) { eng.actors.clear(); try { await eng.cast(ch.id); } catch (e) { console.warn('people: cast of', ch.id, e?.message ?? e); } if (tok !== this.token) return; }   // phones: who this chapter needs
      try { await eng.fieras?.trae(ch.id); } catch (e) { console.warn('creatures of', ch.id, e?.message ?? e); } if (tok !== this.token) return;
      await this.build(dist, ch); if (tok !== this.token) return; eng.fieras?.deja(ch.id);
      try { await eng.story.load(ch.ink ?? ch.id); } catch (e) { console.warn('story', e.message); }
      const g = this.api(tok); this.g = g;
      let ix = Math.max(0, ch.beats.findIndex(b => b.id === beatId)); this.beatIx = ix; const first = ix;
      this.resuming = true; await ch.setup?.(g); for (let i = 0; i <= ix; i++) await ch.beats[i].setup?.(g); this.resuming = false;
      const at = ch.beats[ix].at ?? ch.start ?? 'start', sp = this.pt(at); eng.player.teleport(sp, sp.yaw ?? 0); eng.cam.snap(sp.yaw ?? 0); eng.player.control = true; eng.player.frozen = false; eng.player.setPose(null);
      eng.audio?.music(ch.music ?? dist.music ?? 'abajo'); eng.audio?.room?.(dist.room ?? 0.4);
      await eng.people?.peopleReady?.(6000);   // the cast's images are decoded when someone first wears them: wait for those of this scene, so nobody appears late
      if (tok !== this.token) return;
      await eng.gfx.warm(); if (tok !== this.token) return;
      if (ix === 0 && !eng.fast) { await ui.plateHold?.(); if (tok !== this.token) return; }
      this.state.chapter = ch.id; ui.loading?.(false); ui.inGame = true; ui.hud(true); this.hudCounts();
      for (let k = 0; k < 3; k++) await this.sleep(0, tok);
      this.graceTo = this.time + 4; eng.gfx.fadeIn(eng.fast ? 0.05 : 1.2);
      if (ix === 0 && !eng.fast && !ui.plateOn) ui.title(ch.title, ch.sub ?? '', null, ch.id);
      for (; ix < ch.beats.length; ix++) {
        const b = ch.beats[ix]; this.beatIx = ix; this.state.beat = b.id; this.save(); eng.snapshot?.();
        if (ix !== first) await b.setup?.(g);
        try { await b.run(g); } catch (e) { if (e === CANCEL) throw e; console.error(`beat ${ch.id}/${b.id} broke`, e); this.note('ERROR ' + (e?.message ?? e)); ui.toast('Esta escena ha tropezao; seguimos.'); this.endCine(); }
        if (tok !== this.token) return; this.hint = null;
      }
      if (!this.state.done.includes(ch.id)) this.state.done.push(ch.id);
      ev.emit('chapterDone', ch.id); if (eng.botOnly) return;
      const next = ch.next === null ? null : (ch.next ?? CHAPTERS[CHAPTERS.indexOf(meta) + 1]?.id);
      if (next) { this.state.chapter = next; this.state.beat = null; this.save(); return this.play(next); }
      this.state.chapter = CHAPTERS[0].id; this.state.beat = null; this.state.finished = true; this.save(); ev.emit('finished');
    } catch (e) { if (e !== CANCEL) { eng.gfx.hold = 0; console.error('chapter failed', e); this.note('FATAL ' + (e?.message ?? e)); ui.loading?.(false); ui.toast('No se ha podío cargar este capítulo.'); eng.gfx.fadeIn(0.3); ev.emit('broken', e); } }
  }

  async build(dist, ch) {
    const eng = this.eng; eng.steps?.splice(60); eng.steps?.push([Math.round(performance.now()), 'build ' + dist.id]); eng.gfx.hold = performance.now(); eng.actors.clear(); this.wish = false; this.talks = 0; eng.fx.stopAll();   // safe mode never outlives the chapter that set it
    this.thrown.length = 0; eng.world?.dispose(); eng.phys.reset?.(); eng.nav.dispose();   // the level before goes, all of it: its pictures, its solid boxes, its paths
    for (const k of eng.audio?.loops ?? []) eng.audio.loop(k, false);
    const w = eng.world = new World(eng); w.variant = ch.variant ?? null; w.id = dist.id;
    const solids = w.solids(dist.id, ch.variant); await dist.build(w, ch.variant ?? null, this); await solids; eng.steps?.push([Math.round(performance.now()), 'finalize']); w.finalize(); eng.gfx.early?.(); eng.steps?.push([Math.round(performance.now()), 'people']);
    for (const a of w.folkAreas) eng.actors.folk(a, w.moodName === 'day' || w.moodName === 'dawn' || w.moodName === 'night');
    for (const p of w.pickups) if (p.kind !== 'orange' && this.state.taken[w.id + '/' + p.id]) { p.taken = true; if (p.mesh) p.mesh.visible = false; }   // what she took stays taken, also after a retry; oranges grow back
    for (const id in w.doors) { const d = w.doors[id]; if (d.locked && d.opts.duende && this.state.flags['open_' + w.id + '_' + id]) d.locked = false; }   // a side door she once opened needs no picking again, and pays no second time
    this.candil.intensity = 0; this.candilOn = false;
  }

  restart() { if (!this.state.chapter) return; this.play(this.state.chapter, this.state.beat); }
  quit() { this.token++; this.hint = null; this.chapter = null; this.eng.ui.inGame = false; this.eng.ui.hud(false); ev.emit('title'); }
  async caught(d) {
    if (this.failing || !this.chapter || this.eng.bot || this.immune) return; this.failing = true; const eng = this.eng, tok = ++this.token; eng.ui._lp?.finish(false);
    this.state.caught++; eng.player.control = false; eng.audio?.sfx('caught'); eng.gfx.hurt = 1;
    const text = d?.text ?? this.chapter.caught?.[d?.by ?? d?.actor?.kind] ?? (d?.by === 'fall' ? 'Lo oscuro de debajo de la ciudá no tiene suelo.' : d?.by === 'sierpe' ? 'El Cuélebre se queda con to lo que pilla.' : 'Visto, y por lo tanto juzgao.');
    const arrest = !d?.by && d?.actor?.police;   // the Holy Office is the police: they arrest
    await eng.gfx.fadeOut(0.6); await eng.ui.caught(text, arrest ? 'Detenía' : undefined, arrest ? '«Tiene usté derecho a confesar. To lo que calle podrá ser utilizao en su contra.»' : undefined); if (tok !== this.token) return; this.restart();
  }
  endCine() { const eng = this.eng; this.inCine = 0; this.inShot = false; eng.cam.release(); eng.gfx.setBars(false); eng.player.control = true; eng.player.frozen = false; eng.ui.hud(true); }

  // ---------- the script language ----------
  api(tok) {
    const G = this, eng = this.eng, ui = eng.ui, w = eng.world, pl = eng.player, A = eng.actors;
    const check = () => { if (tok !== G.token) throw CANCEL; };
    const wrap = async (p) => { const r = await p; check(); return r; };
    const g = {
      eng, world: w, ui, player: pl, actors: A, audio: eng.audio, state: G.state, flags: G.state.flags, check,
      get bot() { return !!eng.bot; }, get resuming() { return G.resuming; }, get time() { return G.time; },
      pt: (x, head) => G.pt(x, head),
      wait: (s) => G.sleep(eng.fast && !params.has('espera') ? Math.min(s, 0.3) : s, tok),   // espera: the test player waits what a person would
      frame: () => G.sleep(0, tok),
      until: (fn, o) => G.poll(fn, o, tok),

      // --- telling the player what to do
      objective(text, at = null) { G.objText = text; ui.objective(text); G.setGoal(at); },
      /** Wait for the player to get to a place. */
      async reach(at, { r = 2.4, marker = true, label = '' } = {}) { const p = G.live(at); if (marker) G.setGoal(at, label); G.hint = { type: 'reach', pos: p, own: true }; await G.poll(() => { const q = typeof p === 'function' ? p() : p; return dist2(pl.pos, q) < r && Math.abs(pl.pos.y - q.y) < 3; }, { label: 'reach ' + at }, tok); G.hint = null; if (marker) G.setGoal(null); },
      /** Wait for the player to use something. Give `at` to make a new thing to use; otherwise id names a door or a thing the district made. */
      async use(id, { at = null, label = null, r = 2.1, marker = true, icon = 'hand', when = null, from = null } = {}) {   // when: it can only be used while this holds (standing on the right side of a gate); from: where to stand for it
        let it = w.it(id); const made = !it; if (!it) it = w.interact(id, G.pt(at ?? id), { label: label ?? 'Mirar', r, icon }); else { it.label = label ?? it.label; if (at) it.pos.copy(G.pt(at)); }
        it.enabled = true; let used = false; const old = it.use; it.use = () => { used = true; };
        if (marker) G.setGoal(it.pos, it.label, 'item'); G.hint = { type: 'use', pos: from ? G.pt(from) : it.pos, it, own: true };
        try { await G.poll(() => { if (when) it.enabled = !!when(); return used; }, { label: 'use ' + id }, tok); } finally { it.use = old; it.enabled = false; G.hint = null; if (marker) G.setGoal(null); if (made) { const i = w.interactables.indexOf(it); if (i >= 0) w.interactables.splice(i, 1); } }
      },
      /** A thing the player may use at any time while it exists; fn may be async and runs with the player held. Returns the thing (set .enabled = false to switch it off).
       *  visit: the test player leaves its way to use it once when it comes within that many metres (optional scenes; { r, door }: through that door). */
      thing(id, at, label, fn, { r = 2.1, once = false, icon = 'hand', visit = 0 } = {}) { const old = w.it(id); if (old) { const i = w.interactables.indexOf(old); if (i >= 0) w.interactables.splice(i, 1); } const it = w.interact(id, G.pt(at), { label, r, icon }); it.visit = visit; it.use = async () => { if (once) it.enabled = false; try { await fn(g); } catch (e) { if (e !== CANCEL) console.error(e); } }; return it; },

      // --- talk
      say: (knot, o) => G.sayKnot(g, knot, o, tok),
      line: async (who, text, o = {}) => { await wrap(ui.line(who, text, o)); if (!o.keep) ui.lineOff?.(); },
      choice: (labels) => wrap(ui.choice(labels)),
      bark(id, text, sec = 2.6) { const a = A.get(id.replace('@', '')); ui.bark?.(a ? () => a.head : G.pt(id, true), text, sec); },

      // --- people
      /** Make sure this person exists. If they already do they stay where they are, unless the game is loading into this beat. */
      spawn(id, kind, at, o = {}) { let a = A.get(id), p = G.pt(at); if (!o.fixed && !o.enemy && !o.pose && !o.hidden) p = G.sitio(p, id); if (!a || a.kind !== kind || !!a.enemy !== !!o.enemy) a = A.add(id, kind, p, { yaw: p.yaw ?? 0, ...o }); else if (G.resuming || o.move) a.teleport(p, p.yaw ?? null); if (o.pose !== undefined) a.setPose(o.pose); if (o.hidden !== undefined) a.hide(o.hidden); if (o.follow) a.follow(pl, typeof o.follow === 'object' ? o.follow : {}); return a; },
      enemy(id, kind, at, o = {}) { const route = (o.route ?? []).map(x => G.pt(x)); return g.spawn(id, kind, at, { ...o, route, enemy: true }); },
      actor: (id) => A.get(id),
      despawn(...ids) { for (const id of ids) A.remove(id); },
      serpent: (o) => A.serpent(o),
      calm() { for (const e of A.enemies) e.calm(); },

      // --- camera and staging
      /** Hold a shot. from and to are places (see pt). o: { fov, move: [x, y, z] metres a second, dur, cut } */
      shot(from, to, o = {}) { G.inShot = true; eng.cam.shot(G.pt(from, true), typeof to === 'string' && to[0] === '@' ? () => G.pt(to, true) : G.pt(to, true), { ...o, move: o.move ? V(...o.move) : null }); },
      release() { G.inShot = false; eng.cam.release(); },
      /** A scene the player watches: bars on, control off, HUD away. Everything is put back afterwards, also if the scene is cut short. */
      async cine(fn) { G.inCine++; pl.control = false; eng.gfx.setBars(true); ui.hud(false); ui.prompt(null); try { await fn(g); check(); } finally { G.inCine = Math.max(0, G.inCine - 1); if (!G.inCine && tok === G.token) { G.inShot = false; eng.cam.release(); eng.gfx.setBars(false); pl.control = true; pl.faceTo = null; ui.hud(true); } } },
      hold(on = true) { pl.control = !on; },
      fadeOut: (s = 0.6) => wrap(eng.gfx.fadeOut(eng.fast ? 0.05 : s)), fadeIn: (s = 0.8) => wrap(eng.gfx.fadeIn(eng.fast ? 0.05 : s)),
      title: (t, sub, sec) => wrap(ui.title(t, sub, sec)), toast: (t, o) => ui.toast(t, o), letter: (t, b) => wrap(ui.letter(t, b)),
      /** Put the player somewhere at once (use inside a fade). */
      place(at, yaw = null) { const p = G.pt(at); pl.teleport(p, yaw ?? p.yaw ?? pl.yaw); eng.cam.snap(pl.yaw); },
      async walk(at, { run = false, r = 0.5 } = {}) { const p = G.pt(at); pl.auto = { x: 0, y: 0, run }; const t0 = G.time; try { await G.poll(() => { const dx = p.x - pl.pos.x, dz = p.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < r || G.time - t0 > 12) return true; pl.auto.x = dx / d * (run ? 1 : 0.5); pl.auto.y = dz / d * (run ? 1 : 0.5); return false; }, { label: 'walk' }, tok); } finally { pl.auto = null; } },
      mood(name, over) { w.mood(name, over); },

      // --- things
      give(kind, n = 1, { quiet = false, name = null } = {}) { G.give(kind, n, quiet, name); },
      has: (kind, n = 1) => (G.state.inv[kind] ?? 0) >= n || G.state.items.includes(kind),
      take(kind, n = 1) { if (kind in G.state.inv) G.state.inv[kind] = Math.max(0, G.state.inv[kind] - n); else { const i = G.state.items.indexOf(kind); if (i >= 0) G.state.items.splice(i, 1); } G.hudCounts(); },
      flag(name, val) { const F = G.state.flags; if (val === undefined) return F[name]; F[name] = name === 'keys' ? Math.max(F.keys ?? 0, val) : val; return F[name]; },   // keys are never taken back, also not by playing an early chapter again
      codex(id) { G.codex(id); },
      /** The lock game. o: { pins, kind: 'hierro' | 'bronce' | 'plata' | 'abajo', title, reverse, time, id }. id: its line in BOOK (js/lock.js), which sets the type of lock and the difficulty. Resolves true when it opens. */
      async lockpick(o = {}) {
        pl.control = false; ui.prompt(null); eng.audio?.duck?.(0.5);
        // with a pursuer about, the world does not stop for the lock: they walk, they hear it, and they may come
        const near = () => A.enemies.filter(e => !e.passive && !e.deaf && e.pos.distanceTo(pl.pos) < 28), live = !A.safe && near().length > 0;
        if (live) o = { ...o, pause: false, onNoise: r => { if (!A.safe) A.noise(pl.pos, r); }, watch: () => { const S = near().map(e => e.state); return ['chase', 'suspect', 'search', 'lured'].find(s => S.includes(s)) ?? (near().some(e => e.pos.distanceTo(pl.pos) < 14) ? 'near' : null); } };
        try { return await wrap(ui.lockpick({ skill: (G.state.up.ganzua ?? 0) + (G.state.flags.by_ear ? 1 : 0), notes: !!G.state.flags.by_ear, ...o })); } finally { eng.audio?.duck?.(1); if (!G.inCine && tok === G.token) pl.control = true; } },
      door(id) { const d = w.doors[id]; if (!d) console.warn('no door', id); return { open: (instant = G.resuming) => { if (d) { if (!d.target && !instant) eng.audio?.sfx(d.opts.sfx ?? 'door_open', { pos: d.pos }); d.locked = false; w.setDoor(id, true, instant); } }, close: (instant = G.resuming) => { if (d) { if (d.target && !instant) eng.audio?.sfx('door_close', { pos: d.pos }); w.setDoor(id, false, instant); } }, lock: () => { if (d) d.locked = true; }, unlock: () => { if (d) d.locked = false; }, get isOpen() { return !!d?.target; }, get pos() { return d?.lock; } }; },
      /** Wait until the player has got that door open (picking it if it is locked). */
      async through(id, { marker = true } = {}) { const d = w.doors[id]; if (!d) return; if (marker) G.setGoal(d.lock, '', 'door'); G.hint = { type: 'door', pos: d.lock, door: d, id }; await G.poll(() => !!d.target, { label: 'door ' + id }, tok); G.hint = null; if (marker) G.setGoal(null); },
      fx: (name, at, o) => eng.fx.play(name, G.pt(at), o), burst: (at, o) => eng.fx.burst(G.pt(at), o),
      sfx: (name, at = null, o = {}) => eng.audio?.sfx(name, { ...(at ? { pos: G.pt(at) } : {}), ...o }), music: (id, o) => eng.audio?.music(id, o), loop: (name, on, at) => eng.audio?.loop(name, on, at ? { pos: G.pt(at) } : {}),
      shake(k = 0.3) { if (opts.shake) eng.gfx.shake = k; },
      noise(at, r = 12) { A.noise(G.pt(at), r); },
      /** Enemies cannot catch the player while this is on (scripted chases that must not fail, safe rooms). */
      safe(on = true) { if (G.wish && !on) G.graceTo = Math.max(G.graceTo, G.time + 2.5); G.wish = !!on; G.guard(); },
      fail(text) { G.caught({ text }); return new Promise(() => {}); },
      shop: () => G.shop(tok),
      ending: (t, b) => wrap(ui.ending(t, b)), credits: (l) => wrap(ui.credits(l)),
      goto(id, beat = null) { G.play(id, beat); return new Promise(() => {}); },
    };
    return g;
  }

  async sayKnot(g, knot, o = {}, tok) {
    const eng = this.eng, pl = eng.player, free = o.free === true;
    if (!free) { this.talks++; this.guard(); pl.control = false; if (!this.inCine) { eng.gfx.setBars(true); eng.ui.hud(false); } eng.ui.prompt(null); }
    try { await eng.story.run(this.chapter.ink ?? this.chapter.id, knot, g, o); g.check(); }
    finally { if (!free && tok === this.token) { this.talks = Math.max(0, this.talks - 1); if (!this.inCine && !this.talks) { eng.gfx.setBars(false); eng.ui.hud(true); pl.control = true; } } }
  }
  /**
   * Nobody is caught while the script asks for it, while a scene has the controls, nor in the first moments after a talk or a new start:
   * and if a pursuer happens to stand on top of her just then, not until they have walked on (or six seconds more).
   */
  guard() {
    const A = this.eng.actors, p = this.eng.player.pos; if (this.talks > 0) this.graceTo = Math.max(this.graceTo, this.time + 2.5); let on = this.wish || this.time < this.graceTo;
    if (!on && A.safe && this.time < this.graceTo + 6) on = A.enemies.some(e => !e.passive && !e.hidden && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 4 && Math.abs(e.pos.y - p.y) < 2);
    A.safe = on;
  }
  // a tag on an ink line
  tag(g, k, a, b, c) {
    const eng = this.eng, A = eng.actors, who = (n) => n === 'espe' ? eng.player : A.get(n);
    switch (k) {
      case 'sfx': return void g.sfx(a, b || null);
      case 'music': return void g.music(a);
      case 'pose': return void who(a)?.setPose(b || null);
      case 'face': return void who(a)?.face?.(b ? this.pt(b[0] === '@' || eng.world.points[b] ? b : '@' + b) : null);
      case 'look': { const t = who(a); if (t) t.look = b ? this.pt(b[0] === '@' ? b : '@' + b, true) : null; return; }
      case 'shot': return void g.shot(eng.world.points[a + 'Cam'] ? a + 'Cam' : a, b, c ? { fov: +c } : {});
      case 'wait': return g.wait(+a || 1);
      case 'shake': return void g.shake(+a || 0.3);
      case 'fx': return void g.fx(a, b ?? '@player');
      case 'flag': return void (this.state.flags[a] = b === undefined ? true : isNaN(+b) ? b : +b);
      case 'codex': return void this.codex(a);
      case 'give': return void this.give(a, +b || 1);
      case 'walk': return void who(a)?.walkTo?.(this.pt(b), { wait: false });
      case 'hide': return void who(a)?.hide?.(true);
      case 'show': return void who(a)?.hide?.(false);
      case 'door': return void (b === 'close' ? g.door(a).close() : g.door(a).open());
      case 'glow': return void who(a)?.char?.setGlow?.(b === undefined ? 1 : +b);
      case 'fade': return a === 'out' ? g.fadeOut(+b || 0.6) : g.fadeIn(+b || 0.8);
      default: console.warn('ink: unknown tag', k);
    }
  }

  setGoal(at, label = '', kind = 'goal') { const ui = this.eng.ui; if (at == null) { ui.marker('goal', null); this.goal = null; return; } const p = this.live(at); this.goal = p; ui.marker('goal', typeof p === 'function' ? p : () => V(p.x, p.y + 1.6, p.z), { label, kind }); }
  clearMarkers() { this.eng.ui.marker('goal', null); this.goal = null; }
  /**
   * Nobody is left without knowing where to go. An objective with no mark on the screen gets one by itself after a while: where until(..., { help, after })
   * says, or else the place or the thing the chapter is waiting for (reach and use with marker: false). It goes when the objective changes.
   */
  helpStep(dt) {
    const ui = this.eng.ui, H = this.helpS ??= { t: 0, key: null, on: false }, p = this.polls.findLast(q => q.tok === this.token && q.help), h = p ?? (this.hint?.own ? this.hint : null);
    if (H.on && this.goal !== H.on) { H.on = false; H.t = 0; }   // the chapter has put its own arrow since
    if (H.key !== h || H.text !== this.objText) { H.key = h; H.text = this.objText; H.t = 0; if (H.on) { this.setGoal(null); H.on = false; } return; }
    if (H.on || !h || !this.objText || this.goal || ui.marks.size || ui.modal || !this.eng.player.control) return;
    if ((H.t += dt) < (this.guia ? 2 : p ? p.after : 45)) return;
    const at = p ? p.help() : h.pos; if (at) { this.setGoal(at); H.on = this.goal; }
  }
  hudCounts() { const s = this.state; this.eng.ui.counts({ oranges: s.inv.orange, duende: s.inv.duende, perras: s.inv.perras, tiles: s.tiles.length, tilesTotal: CODEX.filter(c => c.tile).length, keys: s.flags.keys ?? 0, candil: !!s.flags.candil, candilOn: this.candilOn }); }
  give(kind, n = 1, quiet = false, name = null) {
    const s = this.state, eng = this.eng;
    if (kind in s.inv) { const cap = kind === 'orange' ? 5 + 3 * (s.up.bolsa ?? 0) : 9999; s.inv[kind] = Math.min(cap, s.inv[kind] + n); }
    else if (!s.items.includes(kind)) s.items.push(kind);
    if (!quiet) { eng.audio?.sfx(kind === 'key' ? 'key' : 'pickup'); if (name) eng.ui.toast(name); }
    this.hudCounts();
  }
  codex(id) { const s = this.state; if (s.codex.includes(id)) return; const e = CODEX.find(c => c.id === id); if (!e) return; s.codex.push(id); this.eng.ui.setCodex?.(CODEX, s.codex); this.eng.ui.codexUnlock?.(id); }
  async shop(tok) {
    const s = this.state, eng = this.eng, pl = eng.player; pl.control = false;
    try { const items = UPGRADES.map(u => ({ id: u.id, name: u.name, desc: u.desc, cost: u.cost[(s.up[u.id] ?? 0)] ?? 0, owned: (s.up[u.id] ?? 0) >= u.cost.length }));
      const bought = await eng.ui.shop({ items, duende: s.inv.duende }); if (tok !== this.token) throw CANCEL;
      for (const id of bought ?? []) { const u = UPGRADES.find(x => x.id === id), lv = s.up[id] ?? 0, cost = u?.cost[lv]; if (u && cost != null && s.inv.duende >= cost) { s.inv.duende -= cost; s.up[id] = lv + 1; } }
      this.hudCounts(); this.save(); } finally { if (tok === this.token && !this.inCine) pl.control = true; }
  }

  // ---------- every frame ----------
  /** Fixed step: the player's body, thrown things. */
  step(dt) {
    const eng = this.eng, pl = eng.player; if (!eng.world?.done) return;
    this.time += dt; this.state.time += dt; this.guard(); this.pump();
    this.helpStep(dt); if (eng.bot) this.botStep(dt);
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const t = this.thrown[i]; t.t += dt; if (!t.h.alive) { this.thrown.splice(i, 1); continue; }
      const p = t.h.mesh.position, v = eng.phys.velocityOf(t.h, t.v);
      if (!t.landed) {
        for (const e of eng.actors.list) if (e.enemy && !e.hidden && Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < 0.55 && p.y > e.pos.y + 0.2 && p.y < e.pos.y + e.height + 0.2) { e.stun(2.6 + (this.state.up.brazo ?? 0), pl.pos); t.landed = true; eng.fx.play('hit', p, { scale: 0.5 }); eng.audio?.sfx('orange_hit', { pos: p }); eng.fx.burst(p, { n: 14, color: 0xf08a1c, speed: 3, life: 0.5 }); break; }
        if (!t.landed && t.t > 0.12 && (v.y > t.vy + 2.5 || v.length() < 1.2)) { t.landed = true; eng.actors.noise(p, 13); eng.audio?.sfx('orange_hit', { pos: p }); eng.fx.burst(p, { n: 10, color: 0xf08a1c, speed: 2, life: 0.45 }); }
        t.vy = v.y;
      }
      if (t.t > 25) { eng.world.root.remove(t.h.mesh); eng.phys.remove(t.h); this.thrown.splice(i, 1); }
    }
  }

  /** Once a rendered frame: what the player can use, pickups, the lamp, the HUD. */
  update(dt) {
    const eng = this.eng, pl = eng.player, w = eng.world, ui = eng.ui, inp = eng.input; if (!w?.done || !this.chapter) return;
    const free = pl.control && !ui.modal && !this.failing;
    // things to use
    let best = null, bd = 1e9;
    if (free) for (const it of w.interactables) { if (!it.enabled) continue; const d = Math.hypot(it.pos.x - pl.pos.x, it.pos.z - pl.pos.z); if (d < it.r && Math.abs(it.pos.y - pl.pos.y) < 2.6 && d < bd) { bd = d; best = it; } }
    if (free) for (const id in w.doors) { const d = w.doors[id]; if (d.opts.script || d.target) continue; const dd = Math.hypot(d.lock.x - pl.pos.x, d.lock.z - pl.pos.z); if (dd < 1.9 && Math.abs(d.lock.y - 1.1 - pl.pos.y) < 2 && dd < bd) { bd = dd; best = { door: d, id, label: d.locked ? (d.opts.label ?? 'Forzar la cerradura') : 'Abrir', pos: d.lock }; } }
    this.near = best; ui.prompt(best ? best.label : null);
    if (best && inp.take('use')) this.useThing(best);
    // pickups
    for (const p of w.pickups) { if (p.taken || !p.mesh) continue; if (Math.hypot(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z) < 1.15 && Math.abs(p.pos.y - pl.pos.y) < 2) this.pick(p); }
    // oranges
    pl.aiming = free && this.state.inv.orange > 0 && inp.down('throw'); if (free && this.wasAim && !inp.down('throw')) this.throwOrange(); this.wasAim = pl.aiming;
    // the candil: light to see by, and to be seen by
    if (free && this.state.flags.candil && inp.take('lamp')) { this.candilOn = !this.candilOn; eng.audio?.sfx(this.candilOn ? 'candil_on' : 'candil_off'); this.hudCounts(); }
    this.candilK = damp(this.candilK ?? 0, this.candilOn ? 1 : 0, 8, dt); this.candil.intensity = this.candilK * (26 - 22 * (eng.gfx.pK ?? 0));   // in a close shot it would burn out the face it lights
    this.candil.position.set(pl.vis.x + Math.sin(pl.yaw) * 0.45, pl.vis.y + 1.25, pl.vis.z + Math.cos(pl.yaw) * 0.45);
    if (this.candilOn) pl.light = Math.max(pl.light, 0.72 - 0.12 * (this.state.up.aceite ?? 0));
    pl.noiseK = 1 - 0.3 * (this.state.up.suela ?? 0);
    // HUD
    const foes = eng.actors.enemies; ui.stealth(foes.length ? pl.light : null, foes.length ? clamp(eng.actors.alarm() / 1) : 0);
    ui.aware(foes.filter(e => e.aware > 0.05 || e.markT > 0 || e.fsm.in('chase')).map(e => ({ pos: e.head.setY(e.vis.y + e.height + 0.3), level: e.aware, state: e.state })));
    eng.audio?.intensity?.(clamp(eng.actors.alarm() / 2 + (this.tension ?? 0)));
  }

  async useThing(t) {
    const eng = this.eng, g = this.g, pl = eng.player;
    if (t.door) {
      const d = t.door; pl.faceTo = Math.atan2(d.lock.x - pl.pos.x, d.lock.z - pl.pos.z);
      try { if (d.locked) { if (d.opts.needs && !g.has(d.opts.needs)) { eng.ui.toast(d.opts.needsText ?? 'Así no se abre.'); eng.audio?.sfx('lock_slip'); return; } pl.setPose('kneel'); const ok = await g.lockpick({ pins: d.opts.pins ?? 3, kind: d.opts.kind ?? 'hierro', title: d.opts.title, id: eng.world.id + '/' + t.id }); pl.setPose(null); if (!ok) return; d.locked = false; this.state.flags['open_' + eng.world.id + '_' + t.id] = true; if (d.opts.duende) this.give('duende', d.opts.duende, false, `+${d.opts.duende} duende`); }
        g.door(t.id).open(false); d.opts.onOpen?.(g); } catch (e) { if (e !== CANCEL) console.error(e); } finally { pl.faceTo = null; if (pl.pose === 'kneel') pl.setPose(null); }
    } else { eng.audio?.sfx('ui_ok'); const r = t.use?.(); if (r?.then) { pl.control = false; try { await r; } catch (e) { if (e !== CANCEL) console.error(e); } if (!this.inCine) pl.control = true; } }
  }
  pick(p) {
    const s = this.state, eng = this.eng;
    if (p.kind === 'orange') { if (s.inv.orange >= 5 + 3 * (s.up.bolsa ?? 0)) return; this.give('orange', 1, true); eng.audio?.sfx('pickup', { vol: 0.6 }); }
    else if (p.kind === 'duende') { this.give('duende', p.opts.n ?? 1, true); eng.audio?.sfx('duende'); }
    else if (p.kind === 'perras' || p.kind === 'casco') eng.tiendas?.coge(p);
    else if (p.kind === 'tile') { const id = p.opts.codex ?? p.id; if (!s.tiles.includes(id)) s.tiles.push(id); if (p.opts.codex) this.codex(p.opts.codex); eng.audio?.sfx('tile'); eng.ui.toast(`Azulejo perdío ${s.tiles.length} de ${CODEX.filter(c => c.tile).length}`); this.hudCounts(); }
    else if (p.kind === 'key') { this.give('key', 1, false, p.opts.name ?? 'Una llave'); }
    else this.give(p.kind, 1, false, p.opts.name);
    p.taken = true; if (p.mesh) p.mesh.visible = false; if (p.kind !== 'orange') s.taken[eng.world.id + '/' + p.id] = 1; eng.fx.burst(p.pos.clone().setY(p.pos.y + 0.8), { n: 10, color: p.kind === 'orange' ? 0xf08a1c : p.kind === 'perras' ? 0xc8743c : 0x3fd6c2, speed: 1.6, life: 0.5, gravity: -1 });
    p.opts.onTake?.(this.g);
  }
  throwOrange() {
    const eng = this.eng, pl = eng.player, s = this.state; if (s.inv.orange <= 0) return; s.inv.orange--; this.hudCounts();
    const m = eng.P.orange?.({}) ?? new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf08a1c }));
    const f = eng.cam.forward ?? V(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)), from = pl.head.addScaledVector(f, 0.5).add(V(0, 0.15, 0)), sp = 13 + 3 * (s.up.brazo ?? 0), v = V(f.x, f.y + 0.28, f.z).normalize().multiplyScalar(sp);
    const grp = new THREE.Group(); grp.add(m); grp.position.copy(from); grp.traverse(n => { if (n.isMesh) n.castShadow = true; }); eng.world.root.add(grp);
    const h = eng.phys.addDynamic(grp, { shape: 'sphere', size: [0.05], mass: 0.2, pos: from, sleeping: false, restitution: 0.35, ccd: true }); eng.phys.setVelocity(h, v, V(6, 0, 3));
    this.thrown.push({ h, t: 0, v: V(), vy: v.y, landed: false }); pl.yaw = Math.atan2(f.x, f.z); pl.setPose('throw'); const tok = this.token; this.sleep(0.45).then(() => { if (tok === this.token && pl.pose === 'throw') pl.setPose(null); }, () => {}); eng.audio?.sfx('throw');
  }

  // ---------- the test player ----------
  /** The optional scene near by that nobody has played yet (thing(..., { visit })), as a hint: the door in front of it first. */
  detour() {
    const w = this.eng.world, p = this.eng.player.pos, D = this.aside ??= { it: null, till: 0, off: new Set() }; if (D.it && (!D.it.enabled || this.time > D.till || !w.interactables.includes(D.it))) { D.off.add(D.it); D.it = null; }   // once she has set out for it she does not think twice; 25 s (or visit.sec), and it is given up
    const it = D.it ?? w.interactables.find(t => t.visit && t.enabled && !D.off.has(t) && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < (t.visit.r ?? t.visit) && Math.abs(t.pos.y - p.y) < 3); if (!it) return null; if (D.it !== it) { D.it = it; D.till = this.time + (it.visit.sec ?? 25); }
    const id = it.visit.door, door = w.doors[id]; return door && !door.target ? it.first ??= { type: 'door', pos: door.lock, door, id } : it.hint ??= { type: 'use', pos: it.stand ?? it.pos, it };
  }
  botStep(dt) {
    const eng = this.eng, pl = eng.player, h = this.hint && this.hint.type !== 'door' && this.detour() || this.hint, nav = eng.nav; if (!pl.control || eng.ui.modal) { if (pl.auto?.bot) pl.auto = null; return; }
    if (!h) { if (pl.auto?.bot) pl.auto = null; return; }
    let tgt = typeof h.pos === 'function' ? h.pos() : h.pos; const b = this.botS ??= { t: 0, path: null, i: 0, ref: V(), still: 0, key: null };
    if (b.key !== h) { b.key = h; b.path = null; b.t = 0; b.still = 0; b.ref.copy(pl.pos); b.lost = 0; }
    // &guia=1: she walks where the arrow on the screen says and not where the game is waiting for her, as a person does. Standing there with nothing happening is a fault of the chapter.
    if ((this.guia ??= /[?&]guia=1/.test(location.search)) && !h.it?.visit && b.lost < 5) {
      const g = typeof this.goal === 'function' ? this.goal() : this.goal, say = why => { b.lost = 9; b.path = null; b.t = 0; this.note(`BOT LOST ${why}: the game waits for a ${h.type}${h.it ? ' ' + h.it.id : ''} at ${[tgt.x, tgt.y, tgt.z].map(v => v.toFixed(1))}, ${Math.hypot(tgt.x - pl.pos.x, tgt.z - pl.pos.z).toFixed(1)} m from her, objective «${this.objText ?? ''}»`); };
      if (!g && [...eng.ui.marks.values()].some(m => { const q = typeof m.pos === 'function' ? m.pos() : m.pos; return q && Math.hypot(q.x - tgt.x, q.z - tgt.z) < 3; })) b.lost = 0;   // a mark of the chapter's own
      else if (!g) { if ((b.lost += dt) >= 3) say('no arrow'); }
      else { if (Math.hypot(g.x - pl.pos.x, g.z - pl.pos.z) < 1.3 && Math.hypot(g.x - tgt.x, g.z - tgt.z) > 1) { b.lost += dt; if (b.lost >= 3) say('at the end of the arrow'); } if (b.lost < 5) tgt = g; }
    }
    b.t -= dt; if (b.t <= 0 || !b.path) { b.t = 0.5; const a = nav.closest(pl.pos), c = nav.closest(tgt); b.path = a && c ? nav.path(a, c) : null; b.i = 1;
      // a path that stops short (a door the nav mesh does not know is open): finish in a straight line
      if (b.path?.length) { const e = b.path[b.path.length - 1]; if (Math.hypot(e.x - tgt.x, e.z - tgt.z) > 1.2) b.path.push(tgt); } }
    let aim = tgt; if (b.path && b.path.length > 1) { while (b.i < b.path.length - 1 && Math.hypot(b.path[b.i].x - pl.pos.x, b.path[b.i].z - pl.pos.z) < 0.7) b.i++; aim = b.path[Math.min(b.i, b.path.length - 1)]; }
    const dx = aim.x - pl.pos.x, dz = aim.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; pl.auto = { x: dx / d, y: dz / d, run: true, bot: true };
    const cam = eng.cam; if (cam.mode === 'follow' && d > 0.5) { const t = Math.atan2(dx, dz) + Math.PI - cam.yaw, w = Math.atan2(Math.sin(t), Math.cos(t)); cam.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, w)); }   // and she looks where she goes, as a person does with the mouse
    if (pl.pos.distanceTo(b.ref) > 0.6) { b.ref.copy(pl.pos); b.still = 0; } else b.still += dt;
    if (b.still > 1.2 && b.still < 1.3) pl.auto.jump = true;
    // no nearer after a long while (walking in circles) counts as stuck too
    const far = Math.hypot(tgt.x - pl.pos.x, tgt.z - pl.pos.z); if (b.bestKey !== h || far < b.best - 0.5) { b.bestKey = h; b.best = far; b.stall = 0; } else b.stall += dt;
    if (b.stall > 14 && typeof h.pos !== 'function') { b.still = 7; b.stall = 0; b.best = 1e9; }
    if (b.still > 6) { this.note(`BOT WARP ${pl.pos.toArray().map(v => v.toFixed(1))} -> ${[tgt.x, tgt.y, tgt.z].map(v => v.toFixed(1))} (no way on foot?)`); this.botWarps++; pl.teleport(V(tgt.x, tgt.y + 0.3, tgt.z)); b.still = 0; b.path = null; }
    const near = Math.hypot(tgt.x - pl.pos.x, tgt.z - pl.pos.z);
    if (h.type === 'use' && h.it.enabled !== false && near < Math.max(1, h.it.r * 0.8)) { if (h.it.visit) (this.botSeen ??= []).push(h.it.id); h.it.use?.(); }
    if (h.type === 'door' && near < 1.7 && !h.busy) { h.busy = true; this.useThing({ door: h.door, id: h.id }).then(() => { h.busy = false; }); }
  }
}
