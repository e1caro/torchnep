// The interface: loading screen, title menu, HUD, dialogue, lock picking, pause, settings, codex, shop and the cards.
// Everything is DOM over the game canvas, built here inside #ui. Keyboard, mouse, gamepad and touch drive all of it.
// Every word the player reads is andaluz as spoken in Seville, in the lighter form of STORY.md (pa, na, to, -ao, -á, -ío, verdá): clear first.
import * as THREE from 'three';
import { clamp, damp, lerp, ev, opts, saveOpts, isTouch, rng } from './core.js';

// ------------------------------------------------------------------ small helpers
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null && text !== '') e.textContent = text; return e; };
const put = (parent, ...kids) => { for (const k of kids) if (k != null) parent.append(k); return parent; };
const byId = (id) => document.getElementById(id);
const ICON = {   // fixed drawings, 24 x 24, stroked in the current colour
  orange: '<circle cx="12" cy="13.5" r="7" fill="currentColor" fill-opacity=".85"/><path d="M12 6.5C12 4.4 13.6 3 16 3c-.2 2.2-1.6 3.5-4 3.5z" stroke="#7fc98f" fill="#1f7a5a"/>',
  duende: '<path d="M12 2.5l2.2 7.3 7.3 2.2-7.3 2.2-2.2 7.3-2.2-7.3L2.5 12l7.3-2.2z" fill="currentColor" stroke="none"/>',
  tile: '<rect x="4" y="4" width="16" height="16"/><path d="M12 4l8 8-8 8-8-8z"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  key: '<circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21m-3 0v3.5M15 12v2.5"/>',
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-2.6 0-4-1-5.4-3.2L4 15.3a1.6 1.6 0 0 1 2.6-1.8L8 15"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const icon = (name) => { const s = el('span', 'ic'); s.innerHTML = `<svg viewBox="0 0 24 24">${ICON[name] ?? ''}</svg>`; return s; };   // only the fixed table above, never data
const paras = (parent, text) => { for (const t of String(text ?? '').split(/\n+/)) if (t.trim()) parent.append(el('p', '', t.trim())); return parent; };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) || 1; };
const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

// who is speaking: plate name, plate colour, voice for the blips
const CAST = {
  espe: ['Espe', '#f3a546'], madeja: ['Madeja', '#86a8f2'], lagarto: ['El Lagarto', '#58c497'], giganta: ['La Giganta', '#d2ab63'], amolao: ['Don Amolao', '#d7d2cc'], chiflo: ['El Chiflo', '#b7c7dc'],
  vieja: ['La Vieja del Candil', '#ffb45e'], mateo: ['Mateo', '#c2beb3'], cabeza: ['La Cabeza del Rey', '#e0604a'], susona: ['Susona', '#9db8ff'], sierpe: ['La Sierpe', '#3fd6c2'], paqui: ['Paqui', '#e9a6bb'],
  maese: ['Maese Pérez', '#ead48e'], inquisidor: ['El Inquisidor', '#e2523f'], familiar: ['El Familiar', '#cf9186'], mendigo: ['El Mendigo', '#c4b08c'], tieso: ['El Tieso', '#b7bca8'], cuelebre: ['El Cuélebre', '#3fd6c2'],
};
function who(speaker) {
  const k = plain(speaker); if (!k || k === 'narrador' || k === 'narrator' || k === '-') return { name: '', color: '#efe7d6', voice: null };
  let id = CAST[k] ? k : Object.keys(CAST).find(c => plain(CAST[c][0]) === k) ?? Object.keys(CAST).find(c => k.split(/\s+/).includes(c));
  return id ? { name: CAST[id][0], color: CAST[id][1], voice: id } : { name: String(speaker).trim(), color: '#efe7d6', voice: 'folk' };
}

const LOCKS = {
  hierro: { name: 'Cerradura de hierro', zone: 0.27, speed: 0.72, drift: 0, body: ['#474a55', '#1c1d24'], plug: ['#8b8f9b', '#4b4e58'], glow: '255,180,94' },
  bronce: { name: 'Cerradura de bronce', zone: 0.21, speed: 0.9, drift: 0, body: ['#94703c', '#45321a'], plug: ['#c79e55', '#7b5f31'], glow: '255,180,94' },
  plata: { name: 'Cerradura de plata', zone: 0.165, speed: 1.08, drift: 0, body: ['#aab3c0', '#4f5662'], plug: ['#e3e8ee', '#939ba7'], glow: '255,200,120' },
  abajo: { name: 'Cerradura de Abajo', zone: 0.15, speed: 1.18, drift: 0.07, body: ['#2f7566', '#0f2b27'], plug: ['#5aa48c', '#22503f'], glow: '63,214,194' },
};
const CREDITS = ['Llavisé', '# Una historia de la Sevilla de Abajo', '', '# Hecho con', 'three.js', 'Jolt Physics', 'Recast Navigation', 'Effekseer', 'postprocessing', 'N8AO', 'Tone.js', 'Yuka', 'inkjs', 'nipplejs', 'tween.js', '',
  '# Tipografías', ['Sevillana', 'Brownfox'], ['Alegreya Sans', 'Huerta Tipográfica'], '', '# Gracias a', 'to el que alguna vez contó una leyenda de Sevilla como si fuera verdá', '', '', 'Ya avisé.'];

const SCALE = [2, 4, 5, 7, 9, 11, 12, 14].map(st => Math.pow(2, st / 12));   // D dorian up from C4, as frequency ratios: what a lock sings with notes: true
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

export class UI {
  constructor(eng) {
    this.eng = eng; this.root = byId('ui') ?? put(document.body, Object.assign(el('div'), { id: 'ui' })).lastChild;
    this.touch = eng.input?.touch ?? isTouch; document.body.classList.toggle('touch', this.touch);
    this.stack = []; this.inGame = null; this.marks = new Map(); this.awares = []; this.hudOn = false; this._paused = false; this._line = null; this._choice = null; this._lp = null; this._idle = 0; this._advAt = 0;
    this._last = performance.now(); this._dev = null; this._view = new THREE.Matrix4(); this._selfUnlock = 0; this._objective = null; this._counts = {}; this.cx = { entries: [], got: new Set() };
    this._st = { on: false, light: 0, alert: 0, tl: 0, ta: 0 }; this._gestured = false; this._moveAt = 0;
    this.build(); this.applyOpts();
    addEventListener('keydown', e => this._key(e), true); addEventListener('keyup', e => this._keyup(e), true);
    addEventListener('pointerdown', () => this._gesture(), true);
    addEventListener('blur', () => { if (this._lp) this._lp.pointer = this._lp.key = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.openPause(); });
    ev.on('lock', locked => { if (!locked && this.playing && !this.touch && performance.now() - this._selfUnlock > 600) this.openPause(); });
    ev.on('opts', () => this.applyOpts());
  }
  get modal() { return this.stack.length > 0 || !!this._choice; }
  get paused() { return this._paused; }
  // inGame: set true or false to say whether pausing and mouse capture apply; left null they follow the HUD (set it true for cutscenes that hide the HUD)
  get playing() { return (this.inGame ?? this.hudOn) && !this.modal && !this.eng.fast; }

  // ------------------------------------------------------------------ building the fixed parts
  build() {
    const hud = this.hudEl = el('div'); hud.id = 'hud';
    this.objEl = put(el('div', 'obj'), el('div', 'obj-k', 'Objetivo'), this.objT = el('div', 'obj-t'));
    const counts = el('div', 'counts'); this.cnt = {};
    for (const [k, ic] of [['oranges', 'orange'], ['duende', 'duende'], ['tiles', 'tile'], ['keys', 'key']]) { const c = el('div', 'cnt c-' + ic), v = el('span', '', '0'), s = el('small'); put(c, icon(ic), v, s); c.hidden = true; counts.append(c); this.cnt[k] = { el: c, v, s, val: null }; }
    this.promptEl = el('div'); this.promptEl.id = 'prompt'; put(this.promptEl, this.promptK = el('span', 'kc'), this.promptT = el('span'));
    this.stEl = el('div'); this.stEl.id = 'stealth';
    this.stEl.innerHTML = '<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" fill="rgba(6,8,28,.74)" stroke="rgba(239,231,214,.25)"/><circle class="st-ring" cx="27" cy="27" r="24" fill="none" stroke="#ffb45e" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8" transform="rotate(-90 27 27)"/><path class="st-lid" fill="rgba(6,8,28,.6)" stroke="#efe7d6" stroke-width="1.8" stroke-linejoin="round"/><circle class="st-iris" cx="27" cy="27" r="5" fill="#ffb45e"/></svg>';
    this.stRing = this.stEl.querySelector('.st-ring'); this.stLid = this.stEl.querySelector('.st-lid'); this.stIris = this.stEl.querySelector('.st-iris'); this.stEl.append(this.stL = el('div', 'st-l'));
    this.markEl = el('div'); this.markEl.id = 'markers'; this.awEl = el('div'); this.awEl.id = 'awares';
    this.toastEl = el('div'); this.toastEl.id = 'toasts'; this.toastEl.setAttribute('role', 'status');
    // top left column: the objective, the stealth meter on touch screens (the stick has the bottom corner), then notices
    this.left = el('div'); this.left.id = 'left'; put(this.left, this.objEl, this.touch ? this.stEl : null, this.toastEl);
    put(hud, this.awEl, this.markEl, counts, this.touch ? null : this.stEl, this.promptEl);
    this.tcard = el('div'); this.tcard.id = 'tcard'; put(this.tcard, put(el('div', 'tc'), this.tcSub = el('div', 'tc-sub'), this.tcT = el('div', 'tc-t'), el('div', 'azu')));
    // dialogue
    this.dlg = el('div'); this.dlg.id = 'dlg'; const box = el('div', 'dl-box');
    this.dlName = el('div', 'dl-name'); this.dlText = el('div', 'dl-text'); put(this.dlText, this.dlShown = el('span'), this.dlRest = el('span', 'rest')); this.dlMore = el('div', 'dl-more'); this.chEl = el('div', 'dl-choices');
    put(this.dlg, put(box, this.dlName, this.dlText, this.dlMore, this.chEl));
    box.addEventListener('click', e => { if (!e.target.closest('button')) this._advance(); });
    this.chEl.addEventListener('pointerover', e => this._hover(e));
    // menus
    this.modals = el('div'); this.modals.id = 'modals'; this.modals.append(this.scrim = el('div', 'scrim'));
    this.modals.addEventListener('pointerover', e => this._hover(e));
    for (const n of [this.modals, this.dlg]) n.addEventListener('contextmenu', e => e.preventDefault());
    this.barkEl = el('div'); this.barkEl.id = 'barks'; this.barks = [];
    this.loadEl = el('div'); this.loadEl.id = 'loading'; this.loadEl.setAttribute('role', 'status');
    put(this.loadEl, put(el('div', 'ld'), this.loadT = el('div', 'ld-t'), el('div', 'ld-k', 'Un momentito…'), put(el('div', 'ld-d'), el('i'), el('i'), el('i'))));
    put(this.root, hud, this.barkEl, this.left, this.tcard, this.dlg, this.modals, this.loadEl);
    this.bootEl = byId('boot'); this.bootFill = byId('boot-fill'); this.bootLabel = byId('boot-label');
  }
  applyOpts() { this.root.style.setProperty('--ts', String(clamp(+opts.textSize || 1, 0.7, 1.6))); }
  _sfx(name, o) { try { this.eng.audio?.sfx?.(name, o); } catch (e) { /* no sound yet */ } }
  _gesture() { if (this._gestured || !this.eng.onGesture) return; this._gestured = true; try { this.eng.onGesture(); } catch (e) { console.warn('gesture', e); } }
  _hover(e) { if (e.pointerType && e.pointerType !== 'mouse') return; const t = e.target.closest?.('button, input'); if (t && !t.disabled && t !== document.activeElement) this._focus(t); }

  // ------------------------------------------------------------------ loading
  /** The small card between chapters. */
  loading(on, title) { if (on) { this.loadT.textContent = title ?? ''; this.loadT.style.display = title ? '' : 'none'; } this.loadEl.classList.toggle('on', !!on); }
  boot(p, label) { if (this.bootFill) this.bootFill.style.width = (clamp(p) * 100).toFixed(1) + '%'; if (label != null && this.bootLabel) this.bootLabel.textContent = label; }
  bootDone() { this.boot(1); this.bootEl?.classList.add('gone'); }

  // ------------------------------------------------------------------ the stack of menu screens
  _push(node, { pause = false, back = null, scrim = '', cls = '', anyKey = null } = {}) {
    const scr = el('div', 'screen ' + cls); scr.append(node); scr.setAttribute('role', 'dialog'); scr.setAttribute('aria-modal', 'true'); const s = { el: scr, pause, back, scrim, anyKey, last: null };
    const top = this.stack.at(-1); if (top) { top.last = top.el.contains(document.activeElement) ? document.activeElement : null; top.el.classList.add('under'); }
    this.stack.push(s); this.modals.append(scr); this._sync(); const f = this._items(scr); this._focus(f.find(e => e.dataset.def) ?? f[0], false); return s;
  }
  _pop(s) {
    const i = this.stack.indexOf(s); if (i < 0) return; for (const x of this.stack.splice(i)) x.el.remove();
    const top = this.stack.at(-1); if (top) { top.el.classList.remove('under'); this._focus(top.last?.isConnected ? top.last : this._items(top.el)[0], false); } else document.activeElement?.blur?.();
    this._sync(); if (!this.modal) this._relock();
  }
  closeAll() { if (this._lp) { const L = this._lp; this._lp = null; L.res(false); } for (const s of this.stack.splice(0)) s.el.remove(); this._sync(); }
  _sync() {
    const top = this.stack.at(-1), paused = this.stack.some(s => s.pause), inp = this.eng.input;
    this.modals.classList.toggle('on', !!top); this.scrim.className = 'scrim ' + (top?.scrim ?? '');
    document.body.classList.toggle('playing', this.hudOn && !top);
    if (inp) { inp.wantLock = (this.inGame ?? this.hudOn) && !this.modal && !this.touch; if (this.modal && inp.locked) { this._selfUnlock = performance.now(); inp.unlock?.(); } }
    if (paused !== this._paused) { this._paused = paused; ev.emit('pause', paused); }
  }
  _relock() { const inp = this.eng.input; if (inp && (this.inGame ?? this.hudOn) && !this.touch && !this.eng.fast && !inp.locked && !inp.dragLook) inp.lock?.(); }
  _scope() { return this.stack.at(-1)?.el ?? (this._choice ? this.chEl : null); }
  _items(scope) { return [...scope.querySelectorAll('button, input')].filter(e => !e.disabled && e.offsetParent !== null); }
  _focus(e, sound = true) {
    if (!e || e === document.activeElement) return; e.focus({ preventScroll: true }); e.scrollIntoView?.({ block: 'nearest' });
    if (sound) { const now = performance.now(); if (now - this._moveAt > 50) { this._moveAt = now; this._sfx('ui_move'); } }
  }
  _nav(dx, dy) {
    const scope = this._scope(); if (!scope) return; const items = this._items(scope); if (!items.length) return;
    const cur = document.activeElement; if (!items.includes(cur)) return this._focus(items.find(e => e.dataset.def) ?? items[0]);
    if (dx && cur.type === 'range') { dx > 0 ? cur.stepUp() : cur.stepDown(); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    // up and down go to the nearest row and take what is closest sideways in it; left and right stay in the row
    const a = cur.getBoundingClientRect(), C = []; let best = null, bs = Infinity, near = Infinity;
    for (const e of items) {
      if (e === cur) continue; const b = e.getBoundingClientRect();
      const p = dx ? ((b.left + b.right) - (a.left + a.right)) / 2 * dx : ((b.top + b.bottom) - (a.top + a.bottom)) / 2 * dy; if (p < 2) continue;
      const o = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right); if (dx && o > 0) continue;
      C.push({ e, p, o }); near = Math.min(near, p);
    }
    for (const c of C) { const sc = dx ? c.p : c.p > near + 14 ? Infinity : c.o + c.p * 0.01; if (sc < bs) { bs = sc; best = c.e; } }
    if (!best && dy) best = dy > 0 ? items[0] : items.at(-1);
    this._focus(best);
  }
  _activate() { const scope = this._scope(), a = document.activeElement; if (scope?.contains(a) && a.tagName === 'BUTTON') a.click(); }
  _back() { const top = this.stack.at(-1); if (top?.anyKey) return top.anyKey(); if (top?.back) { this._sfx('ui_back'); top.back(); } }
  _btn(cls, label, fn, { sfx = 'ui_ok', def = false } = {}) {
    const b = el('button', cls, label); b.type = 'button'; if (def) b.dataset.def = '1';
    b.addEventListener('click', e => { const now = performance.now(); if (now - (b._at ?? 0) < 240) return; b._at = now; if (sfx) this._sfx(sfx); fn(e, b); });
    return b;
  }
  _key(e) {
    this._gesture();
    const L = this._lp, c = e.code;
    if (L) { e.stopPropagation(); if (c === 'Space' || c === 'Enter' || c === 'KeyE') { L.key = true; e.preventDefault(); } else if (c === 'Escape') L.finish(false); return; }
    const scope = this._scope();
    if (!scope) { if (this._line && !this._line.auto && (c === 'Enter' || c === 'Space') && !e.repeat) this._advance(); return; }
    e.stopPropagation(); const top = this.stack.at(-1);
    if (top?.anyKey && c !== 'Tab') { e.preventDefault(); return top.anyKey(); }
    const range = document.activeElement?.type === 'range';
    if (c === 'ArrowUp' || c === 'KeyW') { e.preventDefault(); this._nav(0, -1); }
    else if (c === 'ArrowDown' || c === 'KeyS') { e.preventDefault(); this._nav(0, 1); }
    else if (c === 'ArrowLeft' || c === 'KeyA') { if (!range || c === 'KeyA') { e.preventDefault(); this._nav(-1, 0); } }
    else if (c === 'ArrowRight' || c === 'KeyD') { if (!range || c === 'KeyD') { e.preventDefault(); this._nav(1, 0); } }
    else if (c === 'Enter' || c === 'Space') { e.preventDefault(); if (!e.repeat) this._activate(); }
    else if (c === 'Escape' || c === 'Backspace') { e.preventDefault(); if (!e.repeat) this._back(); }
    else if (this._choice && !this.stack.length && /^(Digit|Numpad)[1-9]$/.test(c)) { const i = +c.slice(-1) - 1; if (i < this._choice.n) this._choice.done(i); }
  }
  _keyup(e) {
    const c = e.code; if (this._lp && (c === 'Space' || c === 'Enter' || c === 'KeyE')) this._lp.key = false;
    if (this._scope() && c === 'Space') e.preventDefault();
  }
  _panel(title, sub, cls = '') { const p = el('div', 'panel ' + cls); if (title) p.append(el('h2', 'p-title', title)); if (sub) p.append(el('div', 'p-sub', sub)); if (title) p.append(el('div', 'azu p-azu')); return p; }
  _confirm(title, text, yes = 'Sí', no = 'No') {
    return new Promise(res => {
      const p = this._panel(title), done = v => { this._pop(s); res(v); }; if (text) p.append(el('p', 'p-text', text));
      p.append(put(el('div', 'p-foot'), this._btn('btn', no, () => done(false), { sfx: 'ui_back', def: true }), this._btn('btn warm', yes, () => done(true))));
      const s = this._push(p, { pause: this._paused, back: () => done(false) });
    });
  }

  // ------------------------------------------------------------------ title menu
  menu({ canContinue = false, chapters = [], version = '', credits = null } = {}) {
    if (this.eng.fast) return Promise.resolve({ action: canContinue ? 'continue' : 'new' });
    return new Promise(res => {
      const col = el('div', 't-col'), list = el('nav', 'mlist'), done = r => { this._pop(s); res(r); };
      put(col, el('div', 'wordmark', 'Llavisé'), el('div', 't-tag', 'Sevilla tiene otra ciudá debajo. Alguien se ha dejao las puertas abiertas.'), el('div', 'azu'), list);
      if (canContinue) list.append(this._btn('mbtn', 'Seguir pa\'lante', () => done({ action: 'continue' }), { def: true }));
      list.append(this._btn('mbtn', 'Partida nueva', async () => { if (canContinue && !(await this._confirm('¿Empezar de cero?', 'Se pierde to lo guardao.'))) return; done({ action: 'new' }); }));
      const ch = this._btn('mbtn', 'Capítulos', async () => { const id = await this._chapters(chapters); if (id != null) done({ action: 'chapter', chapter: id }); }); ch.disabled = !chapters.some(c => c.unlocked); list.append(ch);
      list.append(this._btn('mbtn', 'Códice', () => this._codex()), this._btn('mbtn', 'Ajustes', () => this._settings()), this._btn('mbtn', 'Créditos', () => this.credits(credits ?? CREDITS)));
      if (window.__desktop) list.append(this._btn('mbtn', 'Salir al escritorio', () => { try { window.__desktop.quit(); } catch (e) { /* the shell is gone already */ } }));   // the PC build only
      const wrap = put(el('div', 't-wrap'), col, el('div', 't-foot', version ? String(version) : ''));
      const s = this._push(wrap, { cls: 'title-scr', scrim: 'clear' });
    });
  }
  _chapters(chapters) {
    return new Promise(res => {
      const p = this._panel('Capítulos', 'Vuelve a jugar uno desde el principio', 'wide'), grid = el('div', 'chapters'), done = v => { this._pop(s); res(v); };
      for (const c of chapters) { const b = this._btn('chap', null, () => done(c.id)); put(b, el('span', 'n', ROMAN[c.n] ?? String(c.n ?? '')), el('span', 't', c.unlocked ? c.title : 'Todavía no has llegao')); b.disabled = !c.unlocked; grid.append(b); }
      put(p, grid, put(el('div', 'p-foot'), this._btn('btn', 'Volver', () => done(null), { sfx: 'ui_back' })));
      const s = this._push(p, { pause: this._paused, back: () => done(null) });
    });
  }

  // ------------------------------------------------------------------ pause, journal, settings, codex
  openPause() {
    if (this.modal || this.eng.fast) return;
    const p = this._panel('Pausa'), list = el('nav', 'mlist'), close = () => this._pop(s);
    list.append(this._btn('mbtn', 'Seguir', close, { def: true }), this._btn('mbtn', 'Diario', () => this._journal()), this._btn('mbtn', 'Ajustes', () => this._settings()),
      this._btn('mbtn', 'Volver al último punto', async () => { if (await this._confirm('¿Volver atrás?', 'Vuelves al último punto guardao.')) { close(); ev.emit('restart'); } }),
      this._btn('mbtn', 'Salir al menú', async () => { if (await this._confirm('¿Salir al menú?', 'La partida se queda guardá en el último punto.')) { close(); ev.emit('quit'); } }));
    p.append(list); const s = this._push(p, { pause: true, back: close });
  }
  _journal() {
    const p = this._panel('Diario'), close = () => this._pop(s);
    if (this._objective) put(p, put(el('div', 'j-obj'), el('b', '', 'Ahora'), el('span', '', this._objective)));
    const jc = el('div', 'j-counts'), c = this._counts, got = this.cx.got.size, all = this.cx.entries.length;
    const row = (ic, txt, cls) => put(jc, put(el('div', 'cnt ' + cls), icon(ic), el('span', '', txt)));
    if (c.oranges != null) row('orange', c.oranges === 1 ? '1 naranja' : `${c.oranges} naranjas`, 'c-orange'); if (c.duende != null) row('duende', `${c.duende} de duende`, 'c-duende');
    if (c.tilesTotal) row('tile', `${c.tiles ?? 0} de ${c.tilesTotal} azulejos perdíos`, 'c-tile'); if (c.keys) row('key', `${c.keys} de las trece llaves`, 'c-key');
    if (jc.children.length) p.append(jc);
    p.append(put(el('div', 'p-foot'), this._btn('btn', all ? `Códice  ${got} / ${all}` : 'Códice', () => this._codex(), { def: true }), this._btn('btn', 'Volver', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: true, back: close });
  }
  _settings() {
    const p = this._panel('Ajustes'), rows = el('div', 'rows'), close = () => this._pop(s), save = () => { saveOpts(); try { this.eng.audio?.setVolumes?.({ master: opts.master, music: opts.music, sfx: opts.sfx }); } catch (e) { /* no sound yet */ } };
    const row = (label, hint, ctl) => { const l = el('label', '', label); if (hint) l.append(el('small', '', hint)); rows.append(put(el('div', 'row'), l, put(el('div', 'ctl'), ...ctl))); };
    const seg = (label, hint, key, choices, after) => { const g = el('div', 'seg'); for (const [val, name] of choices) { const b = this._btn('', name, () => { opts[key] = val; for (const x of g.children) x.classList.toggle('on', x === b); save(); after?.(); }); b.classList.toggle('on', opts[key] === val); g.append(b); } row(label, hint, [g]); };
    const slider = (label, key, min, max, step, fmt) => { const r = el('input'), v = el('span', 'val'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = opts[key]; r.setAttribute('aria-label', label);
      const show = () => { v.textContent = fmt(+r.value); r.style.setProperty('--v', ((+r.value - min) / (max - min) * 100).toFixed(1) + '%'); }; show();
      r.addEventListener('input', () => { opts[key] = +r.value; show(); save(); }); r.addEventListener('change', () => this._sfx('ui_move')); row(label, null, [r, v]); };
    const toggle = (label, hint, get, set) => { const b = this._btn('tog', null, () => { set(!get()); b.classList.toggle('on', !!get()); b.setAttribute('aria-pressed', String(!!get())); }); b.classList.toggle('on', !!get()); b.setAttribute('aria-label', label); row(label, hint, [b]); };
    const pct = v => Math.round(v * 100) + ' %', opt = k => [() => opts[k], v => { opts[k] = v; save(); }];
    seg('Calidad', 'Automática se adapta a tu equipo. Las texturas y las sombras cambian al volver a abrir el juego', 'quality', [['auto', 'Automática'], ['ultra', 'Ultra'], ['high', 'Alta'], ['med', 'Media'], ['low', 'Baja']], () => ev.emit('quality', opts.quality));
    slider('Brillo', 'bright', 0.6, 1.6, 0.05, pct);
    slider('Volumen general', 'master', 0, 1, 0.05, pct); slider('Música', 'music', 0, 1, 0.05, pct); slider('Efectos', 'sfx', 0, 1, 0.05, pct);
    slider('Sensibilidad de la cámara', 'sens', 0.3, 2.5, 0.1, v => v.toFixed(1).replace('.', ',') + '×');
    toggle('Invertir eje vertical', null, ...opt('invertY'));
    seg('Letra más grande', null, 'textSize', [[0.85, 'Chica'], [1, 'Normal'], [1.2, 'Grande'], [1.4, 'Enorme']], () => this.applyOpts());
    toggle('Temblor de cámara', null, ...opt('shake')); toggle('Ir siempre andando', 'Mantén correr pa ir más deprisa', ...opt('walk'));
    if (document.documentElement.requestFullscreen) toggle('Pantalla completa', null, () => !!document.fullscreenElement, v => { try { (v ? document.documentElement.requestFullscreen() : document.exitFullscreen())?.catch?.(() => {}); } catch (e) { /* not allowed here */ } });
    put(p, rows, put(el('div', 'p-foot'), this._btn('btn', 'Listo', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: this._paused, back: close });
  }
  setCodex(entries, unlockedIds) { this.cx = { entries: entries ?? [], got: new Set(unlockedIds ?? []) }; }
  codexUnlock(id) { const e = this.cx.entries.find(x => x.id === id); if (!e || this.cx.got.has(id)) return false; this.cx.got.add(id); this.toast('Entrada nueva: ' + e.title, { sec: 4, sfx: 'page' }); return true; }
  openCodex(id) { if (!this.eng.fast) this._codex(id); }
  _codex(startId = null) {
    const { entries, got } = this.cx, p = el('div', 'panel codex'), list = el('div', 'cx-list'), page = el('div', 'cx-page');
    p.append(put(el('div', 'cx-head'), el('h2', 'p-title', 'Códice'), el('div', 'p-sub', `Llevas ${got.size} de ${entries.length}`), el('div', 'azu p-azu')));
    const kinds = [['legend', 'Leyendas'], ['person', 'Gente'], ['place', 'Lugares']], btns = new Map(); let sel = null;
    const show = (e, b) => {
      sel = e; for (const x of btns.values()) x.classList.toggle('sel', x === b); page.replaceChildren(); page.scrollTop = 0;
      if (!got.has(e.id)) page.append(el('div', 'cx-empty', 'Todavía no la has encontrao. Abre bien los ojos ahí abajo.'));
      else { put(page, el('h3', '', e.title), el('div', 'kind', { legend: 'Leyenda', person: 'Personaje', place: 'Lugar' }[e.kind] ?? 'Nota')); paras(page, e.text); if (e.real) put(page, put(el('div', 'cx-real'), el('b', '', 'Lo que es verdá'), el('p', '', e.real))); }
      p.classList.add('reading'); this._sfx('page');
    };
    const groups = [...kinds, ['', 'Notas']];
    for (const [k, name] of groups) {
      const es = entries.filter(e => k ? e.kind === k : !kinds.some(x => x[0] === e.kind)); if (!es.length) continue; list.append(el('div', 'cx-k', name));
      for (const e of es) { const b = this._btn('cx-i' + (got.has(e.id) ? '' : ' locked'), got.has(e.id) ? e.title : '?', () => show(e, b), { sfx: null }); btns.set(e.id, b); list.append(b); }
    }
    if (!entries.length) list.append(el('div', 'cx-empty', 'Todavía no hay na escrito.'));
    page.append(el('div', 'cx-empty', entries.length ? 'Elige una entrada.' : ''));
    const close = () => this._pop(s), back = () => { if (p.classList.contains('reading') && innerWidth <= 700) { p.classList.remove('reading'); this._focus(btns.get(sel?.id), false); } else close(); };
    const bk = this._btn('btn cx-back', 'Entradas', back, { sfx: 'ui_back' });
    put(p, list, page, put(el('div', 'p-foot'), bk, this._btn('btn', 'Cerrar', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: this._paused, back });
    const first = entries.find(e => e.id === startId) ?? (innerWidth > 700 ? entries.find(e => got.has(e.id)) : null);
    if (first) { show(first, btns.get(first.id)); this._focus(btns.get(first.id), false); } p.classList.toggle('reading', !!first && (innerWidth > 700 || startId != null));
  }

  // ------------------------------------------------------------------ HUD
  hud(on) { this.hudOn = !!on; this.hudEl.classList.toggle('on', this.hudOn); this.root.classList.toggle('hudon', this.hudOn); this._sync(); }
  objective(text) {
    this._objective = text || null; if (!text) { this.objEl.classList.remove('on'); return; }
    if (this.objT.textContent !== text) { this.objT.textContent = text; this.objEl.classList.remove('new'); void this.objEl.offsetWidth; this.objEl.classList.add('new'); }
    this.objEl.classList.add('on');
  }
  marker(id, pos, { label = '', kind = 'goal' } = {}) {
    let m = this.marks.get(id); if (pos == null) { m?.el.remove(); this.marks.delete(id); return; }
    if (!m) { m = { el: el('div', 'mk'), a: el('div', 'mk-a'), t: el('span'), d: el('b') }; put(m.el, m.a, el('div', 'mk-d'), put(el('div', 'mk-l'), m.t, m.d)); this.markEl.append(m.el); this.marks.set(id, m); }
    m.pos = pos; m.el.className = 'mk k-' + kind; m.t.textContent = label ?? ''; m.w = 0;
  }
  prompt(text) { if (text) { this.promptT.textContent = text; this._glyph(); } this.promptEl.classList.toggle('on', !!text); }
  _glyph() {
    const d = this._dev ?? (this.touch ? 'touch' : 'keys'), k = this.promptK; k.className = 'kc' + (d === 'pad' ? ' pad' : d === 'touch' ? ' tap' : '');
    if (d === 'touch') k.replaceChildren(icon('hand')); else k.textContent = d === 'pad' ? 'X' : 'E';
  }
  toast(text, { sec = 3.2, sfx = null } = {}) {
    const t = el('div', 'toast', text); this.toastEl.append(t); if (sfx) this._sfx(sfx); while (this.toastEl.children.length > 4) this.toastEl.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, (this.eng.fast ? 0.3 : sec) * 1000);
  }
  title(text, sub, sec = 3.2) {
    this.tcT.textContent = text ?? ''; this.tcSub.textContent = sub ?? ''; this.tcSub.style.display = sub ? '' : 'none';
    if (this.eng.fast) return new Promise(r => setTimeout(r, 20));
    this.tcard.classList.add('on');
    return new Promise(r => setTimeout(() => { this.tcard.classList.remove('on'); setTimeout(r, 700); }, sec * 1000));
  }
  counts(o = {}) {
    Object.assign(this._counts, o);
    for (const k in this.cnt) {
      const c = this.cnt[k], v = this._counts[k]; if (v == null) continue; const hide = (k === 'keys' && !v) || (k === 'tiles' && !this._counts.tilesTotal); c.el.hidden = hide;
      if (k === 'tiles') c.s.textContent = '/' + this._counts.tilesTotal;
      if (c.val !== v) { c.v.textContent = String(v); if (c.val != null && !hide) { c.el.classList.remove('bump'); void c.el.offsetWidth; c.el.classList.add('bump'); } c.val = v; }
    }
  }
  stealth(light, alert = 0) { const s = this._st; s.on = light != null; this.stEl.classList.toggle('on', s.on); if (s.on) { s.tl = clamp(light); s.ta = clamp(alert); } }
  aware(list) { this._aw = list ?? []; }
  /** A short line floating over someone's head. pos is a Vector3 or a function returning one (the head). */
  bark(pos, text, sec = 3) {
    if (!pos || !text) return null; const b = { el: el('div', 'bark', String(text)), pos, t: 0, sec: this.eng.fast ? Math.min(sec, 0.4) : sec }; b.el.style.opacity = '0';
    this.barkEl.append(b.el); this.barks.push(b); while (this.barks.length > 6) this.barks.shift().el.remove(); return b;
  }
  _barkTick(dt) {
    const o = this._o ??= {}, from = this.eng.player?.pos ?? this.eng.gfx?.camera?.position;
    for (let i = this.barks.length - 1; i >= 0; i--) {
      const b = this.barks[i]; if (!this._paused) b.t += dt; if (b.t >= b.sec || !b.el.isConnected) { b.el.remove(); this.barks.splice(i, 1); continue; }
      const p = typeof b.pos === 'function' ? b.pos() : b.pos, on = !!p && !!from && this._project(_w.set(p.x, p.y + 0.28, p.z), o, 0.94, 0.86), d = on ? from.distanceTo(p) : 0;
      const a = on ? clamp(b.t / 0.18) * clamp((b.sec - b.t) / 0.4) * clamp((32 - d) / 8) : 0; b.el.style.opacity = a.toFixed(2);
      if (!on) continue; const hw = (b.w ||= b.el.offsetWidth) / 2, x = hw * 2 + 16 > innerWidth ? innerWidth / 2 : clamp(o.x, hw + 8, innerWidth - hw - 8);   // the bubble stays on the screen, its tail stays on the head
      b.el.style.transform = `translate3d(${x.toFixed(1)}px,${Math.max(o.y, 46).toFixed(1)}px,0) translate(-50%,-100%)`; b.el.style.setProperty('--cx', clamp(o.x - x, 12 - hw, hw - 12).toFixed(1) + 'px');
    }
  }
  /** How to move, said for the device in use. */
  get hintMove() { const d = this._dev ?? (this.touch ? 'touch' : 'keys'); return d === 'pad' ? 'Muévete con el stick de la izquierda' : d === 'touch' ? 'Arrastra a la izquierda pa moverte y a la derecha pa mirar' : 'Muévete con WASD y mira con el ratón'; }

  // world point -> screen. Returns false when it is not in front of the camera inside the frame; x, y are then on the frame's edge.
  _project(p, out, mx = 0.9, my = 0.84) {
    const cam = this.eng.gfx?.camera; if (!cam) return false; _v.copy(p).applyMatrix4(this._view); const vx = _v.x, vy = _v.y, front = _v.z < -0.1; let nx, ny;
    if (front) { _v.applyMatrix4(cam.projectionMatrix); nx = _v.x; ny = _v.y; } else { const l = Math.hypot(vx, vy) || 1; nx = vx / l * 3; ny = (vy / l) * 3; }
    const on = front && Math.abs(nx) <= mx && Math.abs(ny) <= my;
    if (!on) { const k = Math.min(mx / (Math.abs(nx) || 1e-6), my / (Math.abs(ny) || 1e-6), 1); nx *= k; ny *= k; }
    out.x = (nx * 0.5 + 0.5) * innerWidth; out.y = (-ny * 0.5 + 0.5) * innerHeight; out.ang = Math.atan2(-ny, nx); return on;
  }
  _hudTick(dt) {
    const cam = this.eng.gfx?.camera; if (!cam) return; const o = this._o ??= {}, from = this.eng.player?.pos ?? cam.position;
    for (const m of this.marks.values()) {
      const p = typeof m.pos === 'function' ? m.pos() : m.pos; if (!p) { m.el.style.display = 'none'; continue; }
      const on = this._project(p, o), d = from.distanceTo(p); m.el.style.display = ''; m.el.classList.toggle('off', !on);
      const txt = d > 3 ? (m.t.textContent ? '  ' : '') + Math.round(d) + ' m' : ''; if (m.d.textContent !== txt) { m.d.textContent = txt; m.w = 0; }
      if (!on) { m.w ||= m.el.offsetWidth; o.x = clamp(o.x, m.w / 2 + 8, innerWidth - m.w / 2 - 8); m.a.style.transform = `rotate(${(-o.ang).toFixed(3)}rad)`; }
      m.el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) translate(-50%,-8px)`; m.el.style.opacity = on ? String(clamp((d - 1.2) / 1.5)) : '1';
    }
    const aw = this._aw ?? []; let n = 0;
    for (const a of aw) {
      if (!a?.pos || !(a.level > 0.02 || a.state === 'chase')) continue; const on = this._project(_w.set(a.pos.x, a.pos.y + 0.3, a.pos.z), o, 0.96, 0.92); if (!on) continue;
      let e = this.awares[n]; if (!e) { e = this.awares[n] = { el: el('div', 'aw'), b: el('i', 'aw-b', '?'), f: el('i', 'aw-f', '?'), chase: null }; put(e.el, e.b, e.f); this.awEl.append(e.el); }
      const chase = a.state === 'chase'; if (e.chase !== chase) { e.chase = chase; e.el.classList.toggle('chase', chase); e.f.textContent = chase ? '!' : '?'; }
      e.el.style.display = ''; e.el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0)`; e.f.style.setProperty('--cut', ((1 - clamp(a.level)) * 100).toFixed(0) + '%'); n++;
    }
    for (let i = n; i < this.awares.length; i++) this.awares[i].el.style.display = 'none';
    const s = this._st; if (s.on) {
      s.light = damp(s.light, s.tl, 6, dt); s.alert = damp(s.alert, s.ta, 8, dt); const open = 0.16 + 0.84 * s.light, h = 13 * open, hot = s.alert > 0.66;
      this.stLid.setAttribute('d', `M9 27Q27 ${(27 - h * 2).toFixed(1)} 45 27Q27 ${(27 + h * 2).toFixed(1)} 9 27Z`); this.stIris.setAttribute('r', (2 + 4.2 * open).toFixed(1)); this.stIris.setAttribute('fill', hot ? '#ff5a40' : s.light > 0.45 ? '#ffb45e' : '#9db8ff');
      this.stIris.setAttribute('opacity', (0.45 + 0.55 * s.light).toFixed(2)); this.stRing.setAttribute('stroke-dashoffset', (150.8 * (1 - s.alert)).toFixed(1)); this.stRing.setAttribute('stroke', hot ? '#ff5a40' : '#ffb45e');
      const lab = s.alert > 0.98 ? 'Te han visto' : s.alert > 0.12 ? 'Te notan' : s.light < 0.3 ? 'A oscuras' : s.light < 0.6 ? 'En penumbra' : 'A la luz'; if (this.stL.textContent !== lab) { this.stL.textContent = lab; this.stL.style.color = hot ? '#ff7a62' : s.alert > 0.12 ? '#ffb45e' : s.light < 0.3 ? '#9db8ff' : '#efe7d6'; }
    }
  }

  // ------------------------------------------------------------------ dialogue
  line(speaker, text, { side = null, auto = 0 } = {}) {
    this._endLine(); this._stale = false; const w = who(speaker); text = String(text ?? '');
    this.dlg.classList.add('on'); this.dlg.classList.toggle('right', side === 'right'); this.dlName.textContent = w.name; this.dlg.style.setProperty('--who', w.color);
    this.dlText.hidden = false; this.dlText.classList.toggle('narr', !w.name); this.dlMore.classList.remove('on'); this._idle = 0; this.dlText.setAttribute('aria-label', (w.name ? w.name + ': ' : '') + text);
    if (this.eng.fast) { this.dlShown.textContent = text; this.dlRest.textContent = ''; return new Promise(r => setTimeout(r, 12)); }
    this.dlShown.textContent = ''; this.dlRest.textContent = text;
    return new Promise(res => { this._line = { text, n: 0, shown: 0, hold: 0, voice: w.voice, blip: 0, done: false, auto, wait: 0, res, t0: performance.now() }; });
  }
  _endLine() { const l = this._line; if (!l) return; this._line = null; this.dlMore.classList.remove('on'); this._idle = 0; l.res(); }
  _advance(force = false) {
    const l = this._line, now = performance.now(); if (!l) return; if (!force && (now - this._advAt < 140 || now - l.t0 < 160)) return; this._advAt = now;
    if (!l.done) { l.done = true; l.n = l.text.length; this.dlShown.textContent = l.text; this.dlRest.textContent = ''; this.dlMore.classList.toggle('on', !l.auto); }
    else { this._sfx('ui_move'); this._endLine(); }
  }
  lineOff() { this._endLine(); this.dlg.classList.remove('on'); this._stale = true; }   // the words stay while the box fades out; they are cleared when the box is next used
  _lineTick(dt, inp) {
    const l = this._line;
    if (l && !this._paused) {
      if (!l.done) {
        if (l.hold > 0) l.hold -= dt; else l.n = Math.min(l.text.length, l.n + (reduced ? 400 : 48) * dt);
        const k = Math.floor(l.n);
        if (k !== l.shown) {
          const c = l.text[k - 1] ?? ''; this.dlShown.textContent = l.text.slice(0, k); this.dlRest.textContent = l.text.slice(k); l.shown = k;
          if (/[.!?…]/.test(c) && k < l.text.length) l.hold = 0.2; else if (/[,;:—]/.test(c)) l.hold = 0.09;
          const now = performance.now(); if (l.voice && /[\p{L}\p{N}]/u.test(c) && now - l.blip > 62) { l.blip = now; try { this.eng.audio?.voice?.(l.voice); } catch (e) { /* no sound yet */ } }
        }
        if (k >= l.text.length) { l.done = true; this.dlMore.classList.toggle('on', !l.auto); }
      } else if (l.auto) { l.wait += dt; if (l.wait >= l.auto) this._advance(true); }
      if (inp && !l.auto && !this.modal && this._line && (inp.take('use') | inp.take('ok') | inp.take('fire') | inp.take('jump'))) this._advance();
    }
    if (!this._line && !this._choice && this.dlg.classList.contains('on')) { this._idle += dt; if (this._idle > 0.4) this.lineOff(); }
  }
  choice(labels) {
    labels = (labels ?? []).map(String); this._endLine(); if (this._stale) { this._stale = false; this.dlShown.textContent = ''; this.dlRest.textContent = ''; }
    if (this.eng.fast || !labels.length) return Promise.resolve(clamp(this.eng.botChoice?.(labels) ?? 0, 0, Math.max(0, labels.length - 1)));
    return new Promise(res => {
      this.dlg.classList.add('on'); this.dlMore.classList.remove('on'); this.dlText.hidden = !(this.dlShown.textContent || this.dlRest.textContent); if (this.dlText.hidden) this.dlName.textContent = '';
      const done = i => { this.chEl.replaceChildren(); this.chEl.classList.remove('gap'); this._choice = null; this._idle = 0; this._sync(); this._relock(); res(i); };
      this.chEl.replaceChildren(...labels.map((t, i) => put(this._btn('ch', null, () => done(i)), el('b', '', String(i + 1)), el('span', '', t)))); this.chEl.classList.toggle('gap', !this.dlText.hidden);
      this._choice = { done, n: labels.length }; this._sync(); this._focus(this.chEl.firstChild, false);
    });
  }

  // ------------------------------------------------------------------ lock picking
  lockpick({ pins = 4, kind = 'hierro', title = null, reverse = false, skill = 0, time = 0, seed = null, pause = true, notes = false } = {}) {
    if (this.eng.fast) return new Promise(r => setTimeout(() => r(true), 20));
    if (this._lp) this._lp.finish(false);
    return new Promise(res => {
      const K = LOCKS[kind] ?? LOCKS.hierro, n = clamp(pins | 0, 1, 7), r = rng(seed ?? hash(`${title}|${kind}|${n}|${reverse}`));
      const P = Array.from({ length: n }, () => ({ need: r.range(0.36, 0.8), speed: K.speed * r.range(0.84, 1.2), ph: r() * 6.28, y: 0, led: reverse ? 1 : 0, flash: 0, bad: 0 }));
      const p = el('div', 'panel lp'), cv = el('canvas'), bar = el('div', 'lp-time'), fill = el('i'), pips = el('div', 'lp-pips'), hint = el('div', 'lp-hint'); bar.append(fill); bar.hidden = !(time > 0);
      for (let i = 0; i < n; i++) pips.append(el('i'));
      const L = this._lp = { K, n, P, zone: Math.min(0.44, K.zone * (1 + 0.2 * Math.max(0, skill))), reverse, notes, cur: 0, idx: reverse ? n - 1 : 0, lift: reverse ? 1 : 0, was: false, armed: false, pointer: false, key: false, t: 0, time, left: time, done: 0, cv, ctx: cv.getContext('2d'), fill, pips, panel: p, res,
        finish: ok => { if (this._lp !== L) return; this._lp = null; this._pop(s); res(!!ok); } };
      put(p, put(el('div', 'lp-top'), el('div', 'lp-title', title ?? (reverse ? 'Echa la llave' : 'Abre la cerradura')), el('div', 'lp-kind', K.name + (reverse ? ' · cerrando' : ''))), bar, cv,
        put(el('div', 'lp-bot'), hint, pips, this._btn('btn', 'Dejarlo', () => L.finish(false), { sfx: 'ui_back' })));
      const how = this.touch ? 'Mantén pulsao' : this._dev === 'pad' ? 'Mantén A' : 'Mantén Espacio o el ratón';
      put(hint, el('b', '', how), document.createTextNode(reverse ? ' pa bajar el pasador y suelta en la marca.' : ' pa subir el pasador y suelta en la marca.'));
      const s = this._push(p, { pause, cls: 'lp-scr', back: () => L.finish(false) }); document.activeElement?.blur?.();
      s.el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; L.pointer = true; try { s.el.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } e.preventDefault(); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.el.addEventListener(t, () => { L.pointer = false; });
      this._lpDraw(L);
    });
  }
  _lpTick(dt, inp) {
    const L = this._lp, K = L.K, n = L.n, rev = L.reverse, rest = rev ? 1 : 0; L.t += dt;
    for (let i = 0; i < n; i++) { const p = L.P[i], st = this._lpState(L, i); p.flash = Math.max(0, p.flash - dt * 3.2); p.bad = Math.max(0, p.bad - dt * 3); p.led = damp(p.led, st === 'ledge' ? 1 : 0, 22, dt); if (st !== 'active') p.y = damp(p.y, 0, 18, dt); }
    if (L.done) { L.done += dt; if (L.done > 0.95) return L.finish(true); return this._lpDraw(L); }
    if (L.time > 0) { L.left -= dt; L.fill.style.transform = `scaleX(${clamp(L.left / L.time).toFixed(3)})`; if (L.left <= 0) { this._sfx(L.notes ? 'organ_wrong' : 'lock_slip'); return L.finish(false); } }
    if (inp?.take?.('menuBack')) return L.finish(false);
    const hold = L.pointer || L.key || !!inp?.down?.('use') || !!inp?.down?.('jump') || !!inp?.down?.('fire'), p = L.P[L.idx];
    const zc = p.need + (K.drift ? Math.sin(L.t * 3.6 + p.ph) * K.drift : 0); L.zc = zc;
    if (!L.armed) { if (!hold) L.armed = true; L.lift = damp(L.lift, rest, 14, dt); }
    else if (hold) { L.lift += (rev ? -1 : 1) * p.speed * dt; if (L.lift >= 1.02 || L.lift <= -0.02) { L.lift = clamp(L.lift); this._lpSlip(L); } }
    else if (L.was) { const gone = Math.abs(L.lift - rest); if (gone < 0.07) L.lift = rest; else if (Math.abs(L.lift - zc) <= L.zone / 2) this._lpSet(L); else this._lpSlip(L); }
    else L.lift = damp(L.lift, rest, 16, dt);
    L.was = hold && L.armed; if (this._lp === L) { L.P[L.idx].y = L.lift; this._lpDraw(L); }
  }
  // 'ledge': the driver pin is caught above the shear line (that pin is open). 'rest': it bridges the line (shut). Pins left of the active one are open in both modes.
  _lpState(L, i) { if (L.done) return L.reverse ? 'rest' : 'ledge'; return i === L.idx ? 'active' : i < L.idx ? 'ledge' : 'rest'; }
  _lpPips(L) { [...L.pips.children].forEach((x, i) => x.classList.toggle('on', i < L.cur)); }
  _lpSet(L) {
    const p = L.P[L.idx]; p.flash = 1; L.cur++; if (L.notes) this._sfx('organ_note', { pitch: SCALE[Math.min(L.cur, SCALE.length) - 1] }); else this._sfx('lock_set'); this._buzz(14); this._lpPips(L); L.was = false; L.armed = false;
    if (L.cur >= L.n) { L.done = 0.0001; setTimeout(() => this._sfx('lock_open'), 160); if (L.reverse) p.y = 0; return; }
    if (L.reverse) p.y = 0; L.idx += L.reverse ? -1 : 1; L.lift = L.reverse ? 1 : 0; L.P[L.idx].y = L.lift;
  }
  _lpSlip(L) {
    const p = L.P[L.idx]; p.bad = 1; this._sfx(L.notes ? 'organ_wrong' : 'lock_slip'); this._buzz(40); L.armed = false; L.was = false;
    if (!reduced) { L.panel.classList.remove('shake'); void L.panel.offsetWidth; L.panel.classList.add('shake'); }
    if (L.cur > 0) { L.cur--; L.idx += L.reverse ? 1 : -1; L.P[L.idx].bad = 0.7; this._lpPips(L); }
    L.lift = L.reverse ? 1 : 0; if (!L.reverse) p.y = Math.min(p.y, 0.5);
  }
  _buzz(ms) { try { if (this.touch) navigator.vibrate?.(ms); } catch (e) { /* not allowed */ } }
  _lpDraw(L) {
    const cv = L.cv, c = L.ctx, cw = cv.clientWidth || 600, dpr = Math.min(2, devicePixelRatio || 1), W = 600, H = 276, pw = Math.round(cw * dpr), ph = Math.round(cw * H / W * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const K = L.K, n = L.n, SY = 150, T = 50, x0 = 118, x1 = 584, span = 392, cxOf = i => 174 + (i + 0.5) * span / n, w = Math.min(30, span / n * 0.5), e = L.done ? clamp(L.done / 0.7) : 0, ee = e * e * (3 - 2 * e), glow = K.glow;
    const rr = (x, y, ww, hh, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + ww, y, x + ww, y + hh, r); c.arcTo(x + ww, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + ww, y, r); c.closePath(); };
    const grad = (xa, ya, xb, yb, ...st) => { const g = c.createLinearGradient(xa, ya, xb, yb); for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; };
    c.setTransform(pw / W, 0, 0, pw / W, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = grad(0, 0, 0, H, 0, '#0c1034', 1, '#05061a'); c.fillRect(0, 0, W, H);
    // the case
    rr(x0, 24, x1 - x0, 230, 9); c.fillStyle = grad(0, 24, 0, 254, 0, K.body[0], 1, K.body[1]); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.65)'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 9, 26.5); c.lineTo(x1 - 9, 26.5); c.stroke();
    for (const [bx, by] of [[x0 + 14, 38], [x1 - 14, 38], [x0 + 14, 242], [x1 - 14, 242]]) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(bx, by, 4.5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(bx - 1, by - 1, 2, 0, 7); c.fill(); }
    // the plug (the part that turns), its face on the left, the keyway through it
    c.fillStyle = grad(0, SY, 0, SY + 86, 0, K.plug[0], 1, K.plug[1]); c.fillRect(x0 - 9, SY, x1 - x0 - 12, 86); c.fillStyle = `rgba(${glow},${(0.3 * ee).toFixed(3)})`; c.fillRect(x0 - 9, SY, x1 - x0 - 12, 86);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x0 - 9, SY, 5, 86); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.5; c.strokeRect(x0 - 9, SY, x1 - x0 - 12, 86);
    const kh = 20 * (1 - (L.reverse ? 0 : 0.8 * ee)); c.fillStyle = '#06070f'; c.fillRect(x0 - 9, 208 - kh / 2, x1 - x0 - 40, kh);
    // pin chambers
    for (let i = 0; i < n; i++) { const x = cxOf(i); c.fillStyle = '#080912'; c.fillRect(x - w / 2 - 2.5, 36, w + 5, SY - 36); c.fillStyle = '#0b0c16'; c.fillRect(x - w / 2 - 2.5, SY, w + 5, 198 - SY + 1); }
    // shear line
    c.setLineDash([5, 5]); c.strokeStyle = 'rgba(239,231,214,.42)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 - 9, SY); c.lineTo(x1 - 21, SY); c.stroke(); c.setLineDash([]);
    // pins
    for (let i = 0; i < n; i++) {
      const p = L.P[i], x = cxOf(i), st = this._lpState(L, i), by0 = SY + p.need * T, len = 204 - by0, by = by0 - p.y * T, kTop = by, tip = kTop + len, dB = lerp(by, SY - 1.5, p.led), dT = dB - 34, hw = w / 2;
      c.strokeStyle = '#9aa1ad'; c.lineWidth = 1.6; c.beginPath(); const coils = 7; for (let k = 0; k <= coils; k++) { const yy = lerp(40, dT, k / coils), xx = x + (k % 2 ? hw - 4 : -hw + 4); k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
      rr(x - hw, dT, w, 34, 3); c.fillStyle = grad(x - hw, 0, x + hw, 0, 0, '#7b808b', 0.35, '#dfe3ea', 1, '#6b707a'); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.moveTo(x - hw, kTop); c.lineTo(x + hw, kTop); c.lineTo(x + hw, tip - 8); c.lineTo(x, tip); c.lineTo(x - hw, tip - 8); c.closePath(); c.fillStyle = grad(x - hw, 0, x + hw, 0, 0, '#8f6c22', 0.35, '#f0cf78', 1, '#7c5c1a'); c.fill(); c.stroke();
      if (st === 'ledge' && p.led > 0.5) { c.strokeStyle = `rgba(${glow},.95)`; c.lineWidth = 2.5; c.shadowColor = `rgba(${glow},1)`; c.shadowBlur = 10; c.beginPath(); c.moveTo(x - hw - 2, SY - 0.5); c.lineTo(x + hw + 2, SY - 0.5); c.stroke(); c.shadowBlur = 0; }
      if (L.reverse && st === 'rest') { c.fillStyle = 'rgba(255,120,70,.9)'; c.shadowColor = 'rgba(255,120,70,1)'; c.shadowBlur = 9; c.beginPath(); c.moveTo(x, SY - 5); c.lineTo(x + 5, SY); c.lineTo(x, SY + 5); c.lineTo(x - 5, SY); c.closePath(); c.fill(); c.shadowBlur = 0; }
      if (st === 'active' && !L.done) { c.fillStyle = '#fff'; c.shadowColor = `rgba(${glow},1)`; c.shadowBlur = 8; for (const sgn of [-1, 1]) { c.beginPath(); c.moveTo(x + sgn * (hw + 4), by); c.lineTo(x + sgn * (hw + 13), by - 5.5); c.lineTo(x + sgn * (hw + 13), by + 5.5); c.closePath(); c.fill(); } c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - hw, by); c.lineTo(x + hw, by); c.stroke(); }
      if (p.flash > 0) { c.fillStyle = `rgba(255,236,190,${(p.flash * 0.6).toFixed(3)})`; c.fillRect(x - hw - 8, 34, w + 16, 172); }
      if (p.bad > 0) { c.fillStyle = `rgba(255,60,40,${(p.bad * 0.42).toFixed(3)})`; c.fillRect(x - hw - 8, 34, w + 16, 172); }
    }
    // the light: where the notch has to be when you let go
    if (!L.done) { c.globalCompositeOperation = 'lighter'; const a = L.P[L.idx], x = cxOf(L.idx), zy = SY - ((L.zc ?? a.need) - a.need) * T, hh = L.zone / 2 * T, pulse = 0.82 + 0.18 * Math.sin(L.t * 5);
      c.fillStyle = grad(0, zy - hh - 9, 0, zy + hh + 9, 0, `rgba(${glow},0)`, 0.28, `rgba(${glow},${(0.34 * pulse).toFixed(3)})`, 0.5, `rgba(${glow},${(0.6 * pulse).toFixed(3)})`, 0.72, `rgba(${glow},${(0.34 * pulse).toFixed(3)})`, 1, `rgba(${glow},0)`);
      c.fillRect(x - w / 2 - 16, zy - hh - 9, w + 32, hh * 2 + 18); c.strokeStyle = `rgba(${glow},.95)`; c.lineWidth = 1.5; for (const yy of [zy - hh, zy + hh]) { c.beginPath(); c.moveTo(x - w / 2 - 16, yy); c.lineTo(x + w / 2 + 16, yy); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
    // the tension wrench and the pick
    const a = L.P[L.idx], ax = cxOf(L.idx), ox = ee * 190, tipY = 204 - a.y * T + 4, sh = 213 - a.y * 5;
    c.strokeStyle = '#3c4049'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0 + 40, 215); c.lineTo(x0 - 20, 215); c.lineTo(x0 - 26 - ee * 10, 272); c.stroke();
    c.strokeStyle = '#5b3a22'; c.lineWidth = 11; c.beginPath(); c.moveTo(-12 - ox, 262); c.lineTo(58 - ox, 240); c.stroke(); c.strokeStyle = '#7a5231'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10 - ox, 258); c.lineTo(56 - ox, 237); c.stroke();
    for (const [col, lw] of [['#2a2d34', 5], ['#c9ced6', 2.6]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(56 - ox, 240); c.lineTo(x0 - 12 - ox, 212); c.lineTo(ax - 11 - ox, sh); c.quadraticCurveTo(ax - ox, sh + 1, ax - ox, tipY); c.stroke(); }
    // the face of the lock, seen from the front
    const fx = 58, fy = 96; c.beginPath(); c.arc(fx, fy, 40, 0, 7); c.fillStyle = grad(fx, fy - 40, fx, fy + 40, 0, K.body[0], 1, K.body[1]); c.fill(); c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(fx, fy, 35, 0, 7); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(fx, fy, 23, 0, 7); c.fillStyle = grad(fx, fy - 23, fx, fy + 23, 0, K.plug[0], 1, K.plug[1]); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
    c.save(); c.translate(fx, fy); c.rotate((L.reverse ? 1 - ee : ee) * Math.PI / 2); c.fillStyle = '#06070f'; rr(-3.5, -15, 7, 30, 2); c.fill(); c.beginPath(); c.arc(0, -9, 6, 0, 7); c.fill(); c.restore();
    if (ee > 0) { c.fillStyle = `rgba(${glow},${(0.16 * Math.sin(ee * Math.PI)).toFixed(3)})`; c.fillRect(0, 0, W, H); }
  }

  // ------------------------------------------------------------------ cards
  _card(build, { pause = true, scrim = '', cls = '' } = {}) {
    if (this.eng.fast) return new Promise(r => setTimeout(() => r(undefined), 15));
    return new Promise(res => { const done = v => { this._pop(s); res(v); }, node = build(done), s = this._push(node, { pause, scrim, cls, back: node._back ? () => node._back() : null }); });
  }
  caught(text, title, foot) {
    return this._card(done => { const c = el('div', 'card'); put(c, el('div', 'big', title ?? 'Te han visto, quilla'), el('div', 'azu')); paras(c, text ?? 'Te han cogío.'); if (foot) paras(c, foot); c.append(put(el('div', 'p-foot'), this._btn('btn warm', 'Otra vez', () => done(), { def: true }))); return c; }, { scrim: 'red' });
  }
  letter(title, body) {
    return this._card(done => { const c = el('div', 'letter'); if (title) c.append(el('h3', '', title)); paras(c, body); c.append(put(el('div', 'p-foot'), this._btn('btn', 'Guardar', () => done(), { def: true, sfx: 'page' }))); c._back = done; this._sfx('page'); return c; });
  }
  ending(title, body) {
    return this._card(done => { const c = el('div', 'card end'); put(c, el('div', 'big', title ?? 'Fin'), el('div', 'azu')); paras(c, body); c.append(put(el('div', 'p-foot'), this._btn('btn warm', 'Seguir', () => done(), { def: true }))); return c; }, { pause: false, scrim: 'black' });
  }
  async shop({ items = [], duende = 0, title = 'El Jueves', sub = 'Lo que compra tu duende' } = {}) {
    const bought = []; if (this.eng.fast) return bought; let purse = duende;
    await this._card(done => {
      const p = this._panel(title, sub), pv = el('span', '', String(purse)), list = el('div', 'shop-list'); p.append(put(el('div', 'shop-purse'), icon('duende'), pv, el('span', '', 'de duende')), list);
      const rows = items.map(it => {
        const b = this._btn('item', null, () => {
          if (it.owned || bought.includes(it.id)) return; if (purse < it.cost) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return this._sfx('lock_slip'); }
          purse -= it.cost; bought.push(it.id); pv.textContent = String(purse); this._sfx('pickup'); paint();
        }, { sfx: null }), cost = el('span', 'cost'); put(b, el('span', 'nm', it.name), cost, el('span', 'ds', it.desc), el('span', 'no', 'No te llega el duende')); list.append(b); return { it, b, cost };
      });
      const paint = () => { for (const { it, b, cost } of rows) { const own = it.owned || bought.includes(it.id); b.classList.toggle('owned', own); b.classList.toggle('poor', !own && purse < it.cost); cost.replaceChildren(...(own ? [document.createTextNode('Ya lo tienes')] : [el('small', '', 'Comprar'), icon('duende'), document.createTextNode(String(it.cost))])); } }; paint();
      if (!items.length) list.append(el('p', 'p-text', 'Hoy no hay na que vender.'));
      p.append(put(el('div', 'p-foot'), this._btn('btn', 'Listo', () => done(), { sfx: 'ui_back', def: !items.length }))); p._back = done; return p;
    });
    return bought;
  }
  credits(lines = CREDITS) {
    if (this.eng.fast) return Promise.resolve();
    return new Promise(res => {
      const wrap = el('div'), roll = el('div', 'roll'); let over = false; const done = () => { if (over) return; over = true; this._pop(s); res(); };
      for (const l of lines) { if (Array.isArray(l)) roll.append(put(el('p', '', l[0]), el('small', '', l[1]))); else if (!l) roll.append(el('p', 'gap')); else if (l.startsWith('# ')) roll.append(el('h4', '', l.slice(2))); else roll.append(el(l === 'Llavisé' ? 'div' : 'p', l === 'Llavisé' ? 'wordmark' : '', l)); }
      roll.style.animationDuration = Math.max(16, lines.length * 1.25) + 's'; roll.addEventListener('animationend', done);
      put(wrap, roll, el('div', 'skip', this.touch ? 'Toca pa saltar' : 'Pulsa una tecla pa saltar')); wrap.style.cssText = 'position:absolute;inset:0';
      const s = this._push(wrap, { pause: this._paused, scrim: 'black', cls: 'credits-scr', anyKey: done }); s.el.addEventListener('click', done);
      if (reduced) wrap.append(put(el('div', 'p-foot'), this._btn('btn', 'Volver', done)));
    });
  }

  // ------------------------------------------------------------------ every frame
  update() {
    const now = performance.now(), dt = Math.min(0.1, (now - this._last) / 1000), inp = this.eng.input; this._last = now;
    const dev = inp?.lastDevice ?? (this.touch ? 'touch' : 'keys'); if (dev !== this._dev) { this._dev = dev; this._glyph(); }
    if (this._lp) this._lpTick(dt, inp);
    else if (this.modal) {
      if (inp) {
        const top = this.stack.at(-1);
        if (top?.anyKey) { if (inp.take('ok') | inp.take('menuBack') | inp.take('menu') | inp.take('use')) top.anyKey(); }
        else { if (inp.take('navUp')) this._nav(0, -1); if (inp.take('navDown')) this._nav(0, 1); if (inp.take('navLeft')) this._nav(-1, 0); if (inp.take('navRight')) this._nav(1, 0);
          if (inp.take('ok')) this._activate(); else if (inp.take('menuBack') | inp.take('menu')) this._back(); }
      }
    } else if (this.playing && inp) { if (inp.take('menu')) this.openPause(); else if (inp.take('journal')) this._journal(); }
    this._lineTick(dt, inp);
    const cam = this.eng.gfx?.camera; if (cam && (this.hudOn || this.barks.length)) this._view.copy(cam.matrixWorld).invert();
    if (this.hudOn) this._hudTick(dt);
    if (this.barks.length) this._barkTick(dt);
    if (this.modal && inp?.edges) inp.edges.clear();
  }
}
