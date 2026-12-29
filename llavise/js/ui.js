// The interface: loading screen, title menu, HUD, dialogue, lock picking, pause, settings, codex, shop and the cards.
// Everything is DOM over the game canvas, built here inside #ui. Keyboard, mouse, gamepad and touch drive all of it.
// Every word the player reads is andaluz as spoken in Seville, in the lighter form of STORY.md (pa, na, to, -ao, -á, -ío, verdá): clear first.
import * as THREE from 'three';
import { clamp, damp, lerp, ev, opts, saveOpts, isTouch, rng } from './core.js';
import { openLock } from './lock.js';
import { hasTile, chapterInfo, ACTS, KNOT } from './emblems.js';
import { rotulo, losa, losaSVG, foto, FOTOS } from './azulejo.js';
import { openPlano, planoOpen, planoPad } from './plano.js';
import { numero } from './placas.js';
import { Azulejos } from './aliento.js';
import { division } from './ritmo.js';

// ------------------------------------------------------------------ small helpers
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null && text !== '') e.textContent = text; return e; };
const put = (parent, ...kids) => { for (const k of kids) if (k != null) parent.append(k); return parent; };
const byId = (id) => document.getElementById(id);
const ICON = {   // fixed drawings, 24 x 24, stroked in the current colour
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-2.6 0-4-1-5.4-3.2L4 15.3a1.6 1.6 0 0 1 2.6-1.8L8 15"/>',
};
const icon = (name) => { const s = el('span', 'ic'); s.innerHTML = `<svg viewBox="0 0 24 24">${ICON[name] ?? ''}</svg>`; return s; };   // only the fixed table above, never data
const art = (cls, svg) => { const e = el('div', cls); e.innerHTML = svg; return e; };   // only drawings from emblems.js, never data
const TESELA = { orange: 0, duende: 1, tile: 2, key: 3 }, tesela = (name) => { const s = el('span', 'ic az' + (name === 'perra' ? ' perra' : '')); s.style.setProperty('--k', TESELA[name] ?? 0); return s; };   // the same four as fired tiles, and the coin, which came later
/** The photograph of a chapter's tile; raw: as it stands before its glaze, for a chapter not reached. */
const SITIO = { ch12b: 12, ch03b: 13, ch05b: 14, ch08b: 15, ch10b: 16, ch10c: 17 };   // the place of the later ones in assets/ui/emblemas.webp (five across, four down)
export function emblema(id, raw = false) { const i = hasTile(id) ? SITIO[id] ?? +id.slice(2) - 1 : -1; if (!(i >= 0)) return null; const e = el('span', 'emb' + (raw ? ' biz' : '')); e.style.setProperty('--x', i % 5); e.style.setProperty('--y', Math.floor(i / 5)); return e; }
/** The wall behind the title, one photograph for each shape of screen (index.html shows the same one while the game loads): its size, then the middle and
 *  the width of the street sign in parts of it, and the part of what does not fit that is cut off on the left and above (object-position in ui.css). */
const MUROS = { muro: [1920, 1080, 0.325, 0.215, 0.40, 0.2, 0.1], muro_v: [1080, 2280, 0.5, 0.15, 0.86, 0.5, 0], muro_l: [2000, 900, 0.275, 0.30, 0.42, 0, 0.3] }, V_TALL = '(orientation: portrait)', V_LOW = '(orientation: landscape) and (max-height: 480px)';
const narrow = () => innerWidth < 700;
const plaque = (cls, text, o = {}) => put(el('h2', cls), rotulo(text, { cols: narrow() ? 9 : 14, ...o }));   // a heading in tiles
const paras = (parent, text) => { for (const t of String(text ?? '').split(/\n+/)) if (t.trim()) parent.append(el('p', '', t.trim())); return parent; };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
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

const CREDITS = ['Llavisé', '# Una historia de la Sevilla de Abajo', '', '# Hecho con', 'three.js', 'Jolt Physics', 'Recast Navigation', 'Effekseer', 'postprocessing', 'N8AO', 'Tone.js', 'Yuka', 'inkjs', 'nipplejs', 'tween.js', '',
  '# El plano', ['Las calles y las casas de Sevilla', '© OpenStreetMap contributors, Overture Maps Foundation · ODbL'], '',
  '# Tipografías', ['Ibarra Real Nova', 'José María Ribagorda'], ['Vidaloka, en los azulejos', 'Cyreal'], '', '# Gracias a', 'to el que alguna vez contó una leyenda de Sevilla como si fuera verdá', '', '', 'Ya avisé.'];

const _v = new THREE.Vector3(), _w = new THREE.Vector3();

// asking the window how wide it is makes the browser lay the page out, and writing in a drawing what it already says makes it paint it again: neither at every picture
let VW = innerWidth, VH = innerHeight; addEventListener('resize', () => { VW = innerWidth; VH = innerHeight; }); const put1 = (el, k, v) => { const w = el._put ??= {}; if (w[k] !== v) { w[k] = v; el.setAttribute(k, v); } };
export class UI {
  constructor(eng) {
    this.eng = eng; this.root = byId('ui') ?? put(document.body, Object.assign(el('div'), { id: 'ui' })).lastChild;
    this.touch = eng.input?.touch ?? isTouch; document.body.classList.toggle('touch', this.touch);
    this.stack = []; this.inGame = null; this.marks = new Map(); this.awares = []; this.hudOn = false; this._paused = false; this._line = null; this._choice = null; this._lp = null; this._idle = 0; this._advAt = 0;
    this._last = performance.now(); this._dev = null; this._view = new THREE.Matrix4(); this._selfUnlock = 0; this._objective = null; this._counts = {}; this.cx = { entries: [], got: new Set() };
    this._st = { on: false, light: 0, alert: 0, tl: 0, ta: 0 }; this._gestured = false; this._moveAt = 0;
    this.build(); this.applyOpts(); for (const n of ['atlas', 'losa', 'tinta']) foto(n);
    addEventListener('keydown', e => this._key(e), true); addEventListener('keyup', e => this._keyup(e), true);
    addEventListener('pointerdown', () => this._gesture(), true);
    addEventListener('blur', () => { this._lp?.blur(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.openPause(); });
    ev.on('lock', locked => { if (!locked && this.playing && !this.touch && performance.now() - this._selfUnlock > 600) this.openPause(); });
    ev.on('opts', () => this.applyOpts());
  }
  get modal() { return this.stack.length > 0 || !!this._choice; }
  get paused() { return this._paused; }
  /** The top screen hides the picture of the game altogether: nothing needs drawing behind it. */
  get covered() { const c = this.stack.at(-1)?.el.classList; return !!c && (c.contains('title-scr') || c.contains('cap-scr')); }
  // inGame: set true or false to say whether pausing and mouse capture apply; left null they follow the HUD (set it true for cutscenes that hide the HUD)
  get playing() { return (this.inGame ?? this.hudOn) && !this.modal && !this.eng.fast; }

  // ------------------------------------------------------------------ building the fixed parts
  build() {
    const hud = this.hudEl = el('div'); hud.id = 'hud';
    this.objEl = put(el('div', 'obj'), el('div', 'obj-k', 'Objetivo'), this.objT = el('div', 'obj-t'));
    const counts = el('div', 'counts'); this.cnt = {};
    for (const [k, ic] of [['oranges', 'orange'], ['duende', 'duende'], ['perras', 'perra'], ['tiles', 'tile'], ['keys', 'key']]) { const c = el('div', 'cnt c-' + ic), v = el('span', '', '0'), s = el('small'); put(c, tesela(ic), v, s); c.hidden = true; counts.append(c); this.cnt[k] = { el: c, v, s, val: null }; }
    this.promptEl = el('div'); this.promptEl.id = 'prompt'; put(this.promptEl, this.promptK = el('span', 'kc'), this.promptT = el('span'));
    this.stEl = el('div'); this.stEl.id = 'stealth';
    this.stEl.innerHTML = '<div class="st-ojo"><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="25" fill="rgba(9,10,22,.8)"/><circle class="st-ring" cx="27" cy="27" r="24" fill="none" stroke="#ffb45e" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8" transform="rotate(-90 27 27)"/><path class="st-lid" fill="rgba(6,8,28,.6)" stroke="#efe7d6" stroke-width="1.8" stroke-linejoin="round"/><circle class="st-iris" cx="27" cy="27" r="5" fill="#ffb45e"/></svg></div>';
    this.stRing = this.stEl.querySelector('.st-ring'); this.stLid = this.stEl.querySelector('.st-lid'); this.stIris = this.stEl.querySelector('.st-iris'); this.stEl.append(this.stL = el('div', 'st-l'));
    this.markEl = el('div'); this.markEl.id = 'markers'; this.awEl = el('div'); this.awEl.id = 'awares';
    this.toastEl = el('div'); this.toastEl.id = 'toasts'; this.toastEl.setAttribute('role', 'status');
    // top left column: the objective, the stealth meter on touch screens (the stick has the bottom corner), then notices
    this.left = el('div'); this.left.id = 'left'; put(this.left, this.objEl, this.touch ? this.stEl : null, this.toastEl); this.aliento = new Azulejos(); put(hud, this.aliento.el);
    put(hud, this.awEl, this.markEl, counts, this.touch ? null : this.stEl, this.promptEl);
    this.tcard = el('div'); this.tcard.id = 'tcard'; put(this.tcard, put(el('div', 'tc'), this.tcTile = el('div', 'tc-tile'), put(el('div', 'tc-w'), this.tcAct = el('div', 'tc-act'), this.tcT = el('div', 'tc-t'), this.tcSub = el('div', 'tc-sub'))));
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
    put(this.loadEl, this.loadPic = el('div', 'ld-foto'), put(this.loadInfo = el('div', 'ld-info'), this.loadAct = el('div', 'ld-act'), this.loadSub = el('div', 'ld-sub')), put(el('div', 'ld'), this.loadTile = el('div', 'ld-tile'), this.loadT = el('div', 'ld-t'), put(el('div', 'ld-d'), ...Array.from({ length: 7 }, () => el('i'))), el('div', 'ld-k', 'Un momentito…')));
    put(this.root, hud, this.barkEl, this.left, this.tcard, this.dlg, this.modals, this.loadEl);
    this.bootEl = byId('boot'); this.bootFill = byId('boot-fill'); this.bootLabel = byId('boot-label');
  }
  applyOpts() { this.root.style.setProperty('--ts', String(clamp(+opts.textSize || 1, 0.7, 1.6))); }
  _sfx(name, o) { try { this.eng.audio?.sfx?.(name, o); } catch (e) { /* no sound yet */ } }
  _gesture() { if (this._gestured || !this.eng.onGesture) return; this._gestured = true; try { this.eng.onGesture(); } catch (e) { console.warn('gesture', e); } }
  _hover(e) { if (e.pointerType && e.pointerType !== 'mouse') return; const t = e.target.closest?.('button, input'); if (t && !t.disabled && t !== document.activeElement) this._focus(t); }

  // ------------------------------------------------------------------ loading
  /** The screen between chapters. id: the chapter being opened, for its tile. */
  loading(on, title, id = null, sub = '') { if (on) { this._plate(id, title, sub); this.loadTile.replaceChildren(...[emblema(id)].filter(Boolean)); this.loadT.replaceChildren(...(title ? [rotulo(title, { cols: narrow() ? 9 : 14 })] : [])); this.loadT.style.display = title ? '' : 'none'; } this.loadEl.classList.toggle('on', !!on); }
  /** The chapter's photograph (assets/placas, made by tools/pared) behind the loading screen; without it the drawn tiles stay. */
  _plate(id, title, sub) {
    const ch = chapterInfo(id), L = this.loadEl; L.classList.remove('foto'); L.classList.toggle('espera', !!ch); L.dataset.ch = id ?? ''; this.plateOn = false; this.plateReady = null; this.loadPic.replaceChildren(); if (!ch) return;
    this.loadAct.textContent = ch.act ? `${ch.act.name}: ${ch.act.title}` : ''; this.loadSub.replaceChildren(...String(sub ?? '').split(' · ').filter(Boolean).map((t, i) => el(i ? 'i' : 'b', '', t)));
    const pic = document.createElement('picture'), v = document.createElement('source'), img = new Image(); v.media = '(orientation: portrait)'; v.srcset = `assets/placas/${id}_v.webp`; img.alt = title ?? '';
    this.plateReady = new Promise(done => { img.onload = () => { if (img.isConnected) { L.classList.add('foto'); this.plateOn = true; this._plateT = performance.now(); } setTimeout(done, 420); }; img.onerror = () => { L.classList.remove('espera'); done(); }; setTimeout(done, 2500); });   // the level is built after this: building holds the page still, and the picture would come late
    img.src = `assets/placas/${id}.webp`; pic.append(v, img); const f = el('div', 'f'); f.innerHTML = numero(id, ch.epilogue ? '' : 'Capítulo ' + (ROMAN[ch.n] ?? ch.n)); f.prepend(pic); this.loadPic.append(f);
  }
  /** Leaves the chapter's photograph up long enough to be read; any key or tap goes on. */
  plateHold(sec = 3.4) {
    const left = this.plateOn ? sec * 1000 - (performance.now() - this._plateT) : 0; if (left <= 0) return Promise.resolve();
    return new Promise(r => { const go = () => { clearTimeout(t); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); r(); }, t = setTimeout(go, left); addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); });
  }
  boot(p, label) { this.bootEl?.style.setProperty('--p', clamp(p).toFixed(3)); if (label != null && this.bootLabel) this.bootLabel.textContent = label; }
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
    this._gesture(); if (planoOpen()) return;      // the plan has the keyboard to itself
    const L = this._lp, c = e.code;
    if (L && this.stack.at(-1)?.el.contains(L.panel)) { e.stopPropagation(); return L.onKey(e, true); }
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
    const c = e.code; this._lp?.onKey(e, false);
    if (this._scope() && c === 'Space') e.preventDefault();
  }
  /** A panel of one of the materials of ui.css (nogal, laton, papel). What it holds goes in p.b, which scrolls when it does not fit; p itself holds the frame and the foot. */
  _panel(title, sub, cls = 'papel') { const p = el('div', 'panel ' + cls); p.append(p.b = el('div', 'p-b')); if (title) p.b.append(plaque('p-title', title)); if (sub) p.b.append(el('div', 'p-sub', sub)); return p; }
  _confirm(title, text, yes = 'Sí', no = 'No') {   // no = null: one button only
    return new Promise(res => {
      const p = this._panel(title), done = v => { this._pop(s); res(v); }; if (text) p.b.append(Object.assign(el('p', 'p-text', text), { style: 'margin-top:20px' }));
      p.b.append(put(el('div', 'p-foot'), ...(no ? [this._btn('btn', no, () => done(false), { sfx: 'ui_back', def: true })] : []), this._btn('btn warm', yes, () => done(true), no ? {} : { def: true })));
      const s = this._push(p, { pause: this._paused, back: () => done(false) });
    });
  }

  // ------------------------------------------------------------------ title menu
  menu({ canContinue = false, chapters = [], version = '', credits = null } = {}) {
    if (this.eng.fast) return Promise.resolve({ action: canContinue ? 'continue' : 'new' });
    return new Promise(res => {
      const col = el('div', 't-lado'), list = el('nav', 'mlist'), done = r => { removeEventListener('resize', fit); this._pop(s); res(r); };
      if (canContinue) list.append(this._btn('mbtn', 'Seguir pa\'lante', () => done({ action: 'continue' }), { def: true }));
      list.append(this._btn('mbtn', 'Partida nueva', async () => { if (canContinue && !(await this._confirm('¿Empezar de cero?', 'Se pierde to lo guardao.'))) return; done({ action: 'new' }); }));
      const demo = window.__muestra, ch = this._btn('mbtn', demo ? 'Elegir capítulo' : 'Capítulos', async () => { const id = await this._chapters(chapters); if (id != null) done({ action: 'chapter', chapter: id }); }); ch.disabled = !chapters.some(c => c.unlocked); demo ? list.prepend(ch) : list.append(ch);   // the sample (tools/pack.mjs) holds a few chapters, all of them open
      list.append(this._btn('mbtn', 'Códice', () => this._codex()), this._btn('mbtn', 'Ajustes', () => this._settings()), this._btn('mbtn', 'Créditos', () => this.credits(credits ?? CREDITS)));
      if (window.__fono) list.append(this._btn('mbtn', 'Actualizar', () => window.__fono.mira()));   // the app for Android (js/fono.js)
      if (window.__desktop) list.append(this._btn('mbtn', 'Salir al escritorio', () => { try { window.__desktop.quit(); } catch (e) { /* the shell is gone already */ } }));   // the PC build only
      this._losas(list); put(col, el('div', 't-tag', demo ? `Versión de prueba, con los ${chapters.length} primeros capítulos. Elige el que quieras.` : 'Sevilla tiene otra ciudá debajo. Y alguien ha cerrao con las llaves dentro.'), list);
      const wall = el('picture', 't-muro'), img = new Image(), src = (media, name) => { const e = document.createElement('source'); e.media = media; e.srcset = `${FOTOS}${name}.webp`; return e; }; img.alt = 'Llavisé'; put(wall, src(V_TALL, 'muro_v'), src(V_LOW, 'muro_l'), img); img.src = FOTOS + 'muro.webp';
      const wrap = put(el('div', 't-wrap'), wall, col, put(art('t-foot', KNOT), version ? el('span', '', String(version)) : null)), fit = () => this._wall(wrap, list);
      const s = this._push(wrap, { cls: 'title-scr', scrim: 'clear' }); fit(); addEventListener('resize', fit);
    });
  }
  /** Where the street sign of the photograph falls on this screen, and slabs of the size that fits under it (beside it on a phone laid down). */
  _wall(wrap, list) {
    const name = matchMedia(V_TALL).matches ? 'muro_v' : matchMedia(V_LOW).matches ? 'muro_l' : 'muro', [w, h, cx, cy, pw, ox, oy] = MUROS[name], W = innerWidth, H = innerHeight, k = Math.max(W / w, H / h), sw = pw * w * k, sh = sw * 168 / 768, x = (W - w * k) * ox + cx * w * k - sw / 2, y = (H - h * k) * oy + cy * h * k - sh / 2;
    const set = (a, v) => wrap.style.setProperty(a, v.toFixed(1) + 'px'), low = name === 'muro_l', n = list.children.length, r = +list.dataset.w; set('--px', x); set('--py', y); set('--pw', sw); set('--ph', sh);
    const tag = list.previousSibling.offsetHeight, g1 = H * 0.026, g2 = H * 0.026, room = low ? H - 26 : H * (name === 'muro_v' ? 0.9 : 0.965) - y - sh - tag - g1 - g2, each = room / n, wide = low ? W - x - sw - W * 0.05 - 34 : sw;
    const slab = Math.min(each * 0.84, H * (name === 'muro_v' ? 0.066 : low ? 0.15 : 0.072), wide / r * 136 / 92), gap = Math.min(each - slab, slab * 0.3); set('--g1', g1); set('--g2', g2); set('--st', slab * 92 / 136); set('--gap', gap);
  }
  /** Turns the entries of a menu into glazed slabs, all of one width. */
  _losas(list) { const bs = [...list.children], W = Math.max(...bs.map(b => losaSVG(b.textContent).W)) + 90; list.dataset.w = W / 92; bs.forEach((b, i) => { const t = b.textContent; b.replaceChildren(losa(t, { ancho: W })); b.setAttribute('aria-label', t); b.style.setProperty('--i', i); }); }
  /** Turns the entries of a menu into keys on their hooks, each with its paper tag. */
  _llavero(list) { list.className = 'llavero'; for (const b of list.children) { const t = b.textContent; b.className = 'llave'; b.replaceChildren(put(el('span', 'k'), el('span', 'tx', t))); } }
  _chapters(chapters) {
    return new Promise(res => {
      const p = el('div', 'cap'), body = el('div', 'p-b'), grids = new Map(), done = v => { this._pop(s); res(v); }; put(p, body); put(body, put(el('div', 'cap-h'), plaque('p-title', 'Capítulos'), el('div', 'p-sub', 'Vuelve a jugar uno desde el principio')));
      const last = chapters.filter(c => c.unlocked).at(-1);
      for (const c of chapters) {
        const act = ACTS.find(a => c.n <= a.to) ?? ACTS.at(-1); let grid = grids.get(act);
        if (!grid) { const h = el('div', 'act-h', act.name); h.append(el('small', '', act.title)); grids.set(act, grid = el('div', 'chapters')); body.append(put(el('section', 'act'), h, grid)); }
        const b = this._btn('chap', null, () => done(c.id), { def: c === last }), t = el('span', 't'), num = ROMAN[c.n] ?? String(c.n ?? ''); b.setAttribute('aria-label', `Capítulo ${num}: ${c.unlocked ? c.title : 'todavía no has llegao'}`);
        put(b, put(el('span', 'e'), emblema(hasTile(c.id) ? c.id : c.id.slice(0, 4), !c.unlocked), el('span', 'n', num)), put(t, c.unlocked ? losa(c.title, { cols: 11 }) : 'Todavía no has llegao')); b.disabled = !c.unlocked; grid.append(b);
      }
      put(p, put(el('div', 'p-foot'), this._btn('btn', 'Volver', () => done(null), { sfx: 'ui_back' })));
      const s = this._push(p, { pause: this._paused, back: () => done(null), cls: 'cap-scr', scrim: 'clear' });
    });
  }

  // ------------------------------------------------------------------ pause, journal, settings, codex
  openPause() {
    if (this.modal || this.eng.fast) return;
    const p = this._panel('Pausa', null, 'nogal pausa'), list = el('nav', 'mlist'), close = () => this._pop(s);
    list.append(this._btn('mbtn', 'Seguir', close, { def: true }), this._btn('mbtn', 'Diario', () => this._journal()), this._btn('mbtn', 'Plano', () => this._plano()), this._btn('mbtn', 'Ajustes', () => this._settings()),
      this._btn('mbtn', 'Volver al último punto', async () => { if (await this._confirm('¿Volver atrás?', 'Vuelves al último punto guardao.')) { close(); ev.emit('restart'); } }),
      this._btn('mbtn', 'Salir al menú', async () => { if (await this._confirm('¿Salir al menú?', 'La partida se queda guardá en el último punto.')) { close(); ev.emit('quit'); } }));
    this._llavero(list); p.b.append(list); const s = this._push(p, { pause: true, back: close });
  }
  /** The plan of Seville (js/plano.js) over an empty screen of the stack, which pauses the game and lets the mouse go. */
  async _plano() { if (planoOpen() || this.eng.fast) return; const s = this._push(el('div'), { pause: true }); this._sfx('page'); try { await openPlano(this.eng); } catch (e) { console.warn('plano', e); this.toast('El plano no se deja abrir ahora mismo.'); } this._pop(s); }
  _journal() {
    const p = el('div', 'panel libro diario'), a = el('div', 'lb-i'), d = el('div', 'lb-d'), close = () => this._pop(s), jc = el('div', 'j-counts'), c = this._counts, got = this.cx.got.size, all = this.cx.entries.length; put(p, a, d);
    put(a, plaque('p-title', 'Diario'), put(el('div', 'j-obj'), el('b', '', 'Ahora'), el('span', '', this._objective ?? 'Na por ahora.')));
    const row = (ic, txt) => put(jc, put(el('div', 'cnt'), tesela(ic), el('span', '', txt)));
    if (c.oranges != null) row('orange', c.oranges === 1 ? '1 naranja' : `${c.oranges} naranjas`); if (c.duende != null) row('duende', `${c.duende} de duende`); if (c.perras || this.cnt.perras.vista) row('perra', c.perras === 1 ? '1 perra' : `${c.perras} perras`);
    if (c.tilesTotal) row('tile', `${c.tiles ?? 0} de ${c.tilesTotal} azulejos perdíos`); if (c.keys) row('key', `${c.keys} de las trece llaves`);
    if (jc.children.length) put(d, el('div', 'j-k', 'Lo que llevas'), jc);
    d.append(put(Object.assign(el('div', 'p-foot'), { style: 'margin-top:auto' }), this._btn('btn', all ? `Códice  ${got} / ${all}` : 'Códice', () => this._codex(), { def: true }), this._btn('btn', 'Plano', () => this._plano()), this._btn('btn', 'Volver', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: true, back: close, cls: 'lb-scr' });
  }
  _settings() {
    const p = this._panel('Ajustes', null, 'laton set'), rows = el('div', 'rows'), pares = el('div', 'pares'), close = () => this._pop(s), save = () => { saveOpts(); try { this.eng.audio?.setVolumes?.({ master: opts.master, music: opts.music, sfx: opts.sfx }); } catch (e) { /* no sound yet */ } };
    const row = (label, hint, ctl, dest = rows) => { const l = el('label', '', label); if (hint) l.append(el('small', '', hint)); dest.append(put(el('div', 'row'), l, put(el('div', 'ctl'), ...ctl))); };
    const seg = (label, hint, key, choices, after) => { const g = el('div', 'seg'); for (const [val, name] of choices) { const b = this._btn('', name, () => { opts[key] = val; for (const x of g.children) x.classList.toggle('on', x === b); save(); after?.(); }); b.classList.toggle('on', opts[key] === val); g.append(b); } row(label, hint, [g]); };
    const slider = (label, key, min, max, step, fmt) => { const r = el('input'), v = el('span', 'val'), box = put(el('div', 'sl'), el('i'), el('i'), r); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = opts[key]; r.setAttribute('aria-label', label);
      const show = () => { v.textContent = fmt(+r.value); box.style.setProperty('--v', ((+r.value - min) / (max - min)).toFixed(3)); }; show();
      r.addEventListener('input', () => { opts[key] = +r.value; show(); save(); }); r.addEventListener('change', () => this._sfx('ui_move')); row(label, null, [box, v]); };
    const toggle = (label, hint, get, set) => { const b = this._btn('tog', null, () => { set(!get()); b.classList.toggle('on', !!get()); b.setAttribute('aria-pressed', String(!!get())); }); b.classList.toggle('on', !!get()); b.setAttribute('aria-label', label); row(label, hint, [b], pares); };
    const pct = v => Math.round(v * 100) + ' %', opt = k => [() => opts[k], v => { opts[k] = v; save(); }];
    seg('Calidad', 'Automática se adapta a tu equipo. Las texturas y las sombras cambian al volver a abrir el juego', 'quality', [['auto', 'Automática'], ['ultra', 'Ultra'], ['high', 'Alta'], ['med', 'Media'], ['low', 'Baja']], () => ev.emit('quality', opts.quality));
    const real = (n, name) => { const hz = this.eng.pace?.hz, r = hz && Math.round(hz / division(hz, n)); return r && Math.abs(r - n) > 1 ? `${name} · tu pantalla: ${r}` : name; };   // whole divisions of the screen's rate (js/ritmo.js): what it will really do
    if (isTouch) seg('Fluidez', 'Con el ahorro la batería dura más y el móvil no se calienta tanto', 'fps', [[60, real(60, '60 imágenes')], [30, real(30, 'Ahorro de batería')]]);
    else seg('Fluidez', 'Imágenes por segundo. Con sesenta va fino; pa más, el ordenador curra el doble', 'fps', [[60, real(60, '60')], [120, real(120, '120')], [0, 'Sin límite']]);
    slider('Brillo', 'bright', 0.6, 1.6, 0.05, pct);
    slider('Volumen general', 'master', 0, 1, 0.05, pct); slider('Música', 'music', 0, 1, 0.05, pct); slider('Efectos', 'sfx', 0, 1, 0.05, pct);
    slider('Sensibilidad de la cámara', 'sens', 0.3, 2.5, 0.1, v => v.toFixed(1).replace('.', ',') + '×');
    seg('Letra más grande', null, 'textSize', [[0.85, 'Chica'], [1, 'Normal'], [1.2, 'Grande'], [1.4, 'Enorme']], () => this.applyOpts());
    rows.append(pares); toggle('Invertir eje vertical', null, ...opt('invertY')); toggle('Temblor de cámara', null, ...opt('shake')); toggle('Ir siempre andando', 'Mantén correr pa ir más deprisa', ...opt('walk'));
    toggle('Ver la velocidad', 'Unos números arriba, por si va lento', ...opt('speed'));
    if (window.__desktop?.isFull) toggle('Pantalla completa', 'También con F11', () => window.__desktop.isFull(), v => window.__desktop.fullscreen(v));   // the Windows program: its own window, not the page
    else if (document.documentElement.requestFullscreen) toggle('Pantalla completa', null, () => !!document.fullscreenElement, v => { try { (v ? document.documentElement.requestFullscreen() : document.exitFullscreen())?.catch?.(() => {}); } catch (e) { /* not allowed here */ } });
    put(p.b, rows); put(p, put(el('div', 'p-foot'), this._btn('btn', 'Listo', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: this._paused, back: close });
  }
  setCodex(entries, unlockedIds) { this.cx = { entries: entries ?? [], got: new Set(unlockedIds ?? []) }; }
  codexUnlock(id) { const e = this.cx.entries.find(x => x.id === id); if (!e || this.cx.got.has(id)) return false; this.cx.got.add(id); this.toast('Entrada nueva: ' + e.title, { sec: 4, sfx: 'page' }); return true; }
  openCodex(id) { if (!this.eng.fast) this._codex(id); }
  _codex(startId = null) {
    const { entries, got } = this.cx, p = el('div', 'panel libro codex'), list = el('div', 'cx-list'), page = el('div', 'cx-page');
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
    put(p, put(el('div', 'lb-i'), plaque('p-title', 'Códice'), el('div', 'p-sub', `Llevas ${got.size} de ${entries.length}`), list), put(el('div', 'lb-d'), page), put(el('div', 'p-foot fijo'), bk, this._btn('btn', 'Cerrar', close, { sfx: 'ui_back' })));
    const s = this._push(p, { pause: this._paused, back, cls: 'lb-scr' });
    const first = entries.find(e => e.id === startId) ?? (innerWidth > 700 ? entries.find(e => got.has(e.id)) : null);
    if (first) { show(first, btns.get(first.id)); this._focus(btns.get(first.id), false); } p.classList.toggle('reading', !!first && (innerWidth > 700 || startId != null));
  }

  // ------------------------------------------------------------------ HUD
  hud(on) { this.hudOn = !!on; this.hudEl.classList.toggle('on', this.hudOn); this.root.classList.toggle('hudon', this.hudOn); this._sync(); }
  /** The hints are written for the keyboard. On a phone, or with a gamepad in the hands, they name what is there. */
  mandos(text) {
    const d = this.touch ? 'touch' : this.eng.input?.lastDevice; if (!text || d !== 'touch' && d !== 'pad') return text; const T = d === 'touch', tira = T ? 'el botón de la naranja' : 'el gatillo derecho', candil = T ? 'el botón del candil' : 'el botón de arriba', cap = s => s[0].toUpperCase() + s.slice(1);
    if (T) for (const [re, act] of [[/\bF\b/, 'throw'], [/\(Q\)|\bQ: /, 'lamp']]) if (re.test(text)) { const b = document.querySelector(`[data-act=${act}]`); b?.classList.add('llama'); setTimeout(() => b?.classList.remove('llama'), 7000); }   // and the button itself beats for a while
    return text.replace(/con F o con el botón derecho/g, `con ${tira}`).replace(/Mantén F o el botón derecho/g, `Mantén ${tira}`).replace(/F o botón derecho: apuntar y tirar/g, `${cap(tira)}: mantén pa apuntar, suelta pa tirar`).replace(/\bF: tirar una naranja/g, `${cap(tira)}: una naranja`).replace(/ \(F\)/g, ` (${tira})`)
      .replace(/candil \(Q\)/g, T ? 'candil' : `candil (${candil})`).replace(/ \(Q\)/g, ` (${candil})`).replace(/\bQ: el candil/g, `${cap(candil)}: el candil`).replace(/\bC: (andar )?despacito/g, 'La palanca a medias: despacito').replace(/ \(C\)/g, ' (la palanca a medias)').replace(/Mantén Mayús pa correr/g, 'Mantén el gatillo izquierdo pa correr');
  }
  objective(text) {
    text = this.mandos(text);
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
    const t = el('div', 'toast', this.mandos(text)); this.toastEl.append(t); if (sfx) this._sfx(sfx); while (this.toastEl.children.length > 4) this.toastEl.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, (this.eng.fast ? 0.3 : sec) * 1000);
  }
  /** A title over the picture. id: a chapter's id makes it that chapter's plate (tile, act, number); sub is 'place · time'. */
  title(text, sub, sec = null, id = null) {
    const ch = chapterInfo(id); sec ??= ch ? 4.4 : 3.2; this.tcard.classList.toggle('plate', !!ch); this.tcard.classList.toggle('plain', !ch); this.tcTile.replaceChildren(...[ch && emblema(id)].filter(Boolean));
    const top = !ch ? '' : ch.epilogue ? 'Epílogo' : 'Capítulo ' + ROMAN[ch.n]; this.tcAct.textContent = ch?.act ? `${ch.act.name}: ${ch.act.title}` : '';
    this.tcT.replaceChildren(...(text ? [rotulo(text, { top, cols: narrow() ? 8 : 12 })] : []));
    this.tcSub.replaceChildren(...String(sub ?? '').split(' · ').filter(Boolean).map((t, i) => i || !ch ? el('i', '', t) : losa(t, { cols: narrow() ? 16 : 99 })));
    if (this.eng.fast) return new Promise(r => setTimeout(r, 20));
    this.tcard.classList.add('on');
    return new Promise(r => setTimeout(() => { this.tcard.classList.remove('on'); setTimeout(r, 700); }, sec * 1000));
  }
  counts(o = {}) {
    Object.assign(this._counts, o);
    for (const k in this.cnt) {
      const c = this.cnt[k], v = this._counts[k]; if (v == null) continue; const hide = (k === 'keys' && !v) || (k === 'perras' && !v && !c.vista) || (k === 'tiles' && !this._counts.tilesTotal); c.el.hidden = hide;
      if (k === 'tiles') c.s.textContent = '/' + this._counts.tilesTotal;
      if (c.val !== v) { c.v.textContent = String(v); if (c.val != null && !hide) { c.el.classList.remove('bump'); void c.el.offsetWidth; c.el.classList.add('bump'); } c.val = v; if (v > 0) c.vista = true; }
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
    out.x = (nx * 0.5 + 0.5) * VW; out.y = (-ny * 0.5 + 0.5) * VH; out.ang = Math.atan2(-ny, nx); return on;
  }
  /** A mark on the frame's edge keeps clear of the plates and of the phone's buttons: under those above, beside those of the thumb. */
  _libre(o, w) {
    if (!this._rs || (this._rt = (this._rt ?? 0) - 1) < 0) { this._rt = 40; this._rs = [...document.querySelectorAll('#touch .tb, #hud .counts, #hud .obj.on')].map(e => e.getBoundingClientRect()).filter(r => r.width > 4); }
    for (let k = 0; k < 6; k++) { const r = this._rs.find(r => o.x + w / 2 + 6 > r.left && o.x - w / 2 - 6 < r.right && o.y + 42 > r.top && o.y - 12 < r.bottom); if (!r) return; if (r.bottom < VH * 0.4) o.y = r.bottom + 14; else o.x = r.left > VW / 2 ? r.left - w / 2 - 8 : r.right + w / 2 + 8; }
  }
  _hudTick(dt) {
    const br = this.eng.player?.breath; if (br) this.aliento.tick(this._paused ? 0 : dt, br);
    const cam = this.eng.gfx?.camera; if (!cam) return; const o = this._o ??= {}, from = this.eng.player?.pos ?? cam.position, many = this.marks.size > 1, put0 = this._ml ??= []; put0.length = 0;
    for (const m of this.marks.values()) {
      const p = typeof m.pos === 'function' ? m.pos() : m.pos; if (!p) { m.el.style.display = 'none'; continue; }
      const on = this._project(p, o), d = from.distanceTo(p); m.el.style.display = ''; m.el.classList.toggle('off', !on);
      const txt = d > 3 ? (m.t.textContent ? '  ' : '') + Math.round(d) + ' m' : ''; if (m.d.textContent !== txt) { m.d.textContent = txt; m.w = m.lw = 0; }
      if (!on) { m.w ||= m.el.offsetWidth; o.x = clamp(o.x, m.w / 2 + 8, VW - m.w / 2 - 8); this._libre(o, m.w); m.a.style.transform = `rotate(${(-o.ang).toFixed(3)}rad)`; }
      m.el.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) translate(-50%,-8px)`; m.el.style.opacity = on ? String(clamp((d - 1.2) / 1.5)) : '1';
      if (many) {   // two goals in the same direction: the second name goes under the first, not over it
        const l = m.t.parentNode; m.lw ||= l.offsetWidth; m.lh ||= l.offsetHeight; let y = o.y; for (let i = 0; i < put0.length; i++) { const q = put0[i]; if (Math.abs(q.x - o.x) < (q.w + m.lw) / 2 + 6 && Math.abs(q.y - y) < m.lh + 2) { y = q.y + m.lh + 3; i = -1; } } put0.push({ x: o.x, y, w: m.lw }); const dy = Math.round(y - o.y); if (m.dy !== dy) { m.dy = dy; l.style.transform = dy ? `translateY(${dy}px)` : ''; } } else if (m.dy) { m.dy = 0; m.t.parentNode.style.transform = ''; }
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
      put1(this.stLid, 'd', `M9 27Q27 ${(27 - h * 2).toFixed(1)} 45 27Q27 ${(27 + h * 2).toFixed(1)} 9 27Z`); put1(this.stIris, 'r', (2 + 4.2 * open).toFixed(1)); put1(this.stIris, 'fill', hot ? '#ff5a40' : s.light > 0.45 ? '#ffb45e' : '#9db8ff');
      put1(this.stIris, 'opacity', (0.45 + 0.55 * s.light).toFixed(2)); put1(this.stRing, 'stroke-dashoffset', (150.8 * (1 - s.alert)).toFixed(1)); put1(this.stRing, 'stroke', hot ? '#ff5a40' : '#ffb45e');
      const lab = s.alert > 0.98 ? 'Te han visto' : s.alert > 0.12 ? 'Te notan' : s.light < 0.3 ? 'A oscuras' : s.light < 0.6 ? 'En penumbra' : 'A la luz'; if (this.stL.textContent !== lab) { this.stL.textContent = lab; this.stL.style.color = hot ? '#ff7a62' : s.alert > 0.12 ? '#ffb45e' : s.light < 0.3 ? '#9db8ff' : '#efe7d6'; }
    }
  }

  // ------------------------------------------------------------------ dialogue
  line(speaker, text, { side = null, auto = 0, suelta = false } = {}) {
    this._endLine(); this._stale = false; const w = who(speaker); text = String(text ?? '');
    this.dlg.classList.add('on'); this.dlg.classList.toggle('right', side === 'right'); this.dlg.classList.toggle('suelta', suelta); this._name(w.name, w.color); this.dlg.style.setProperty('--who', w.color);
    this.dlText.hidden = false; this.dlText.classList.toggle('narr', !w.name); this.dlMore.classList.remove('on'); this._idle = 0; this.dlText.setAttribute('aria-label', (w.name ? w.name + ': ' : '') + text);
    if (this.eng.fast) { this.dlShown.textContent = text; this.dlRest.textContent = ''; return new Promise(r => setTimeout(r, 12)); }
    this.dlShown.textContent = ''; this.dlRest.textContent = text;
    return new Promise(res => { this._line = { text, n: 0, shown: 0, hold: 0, voice: w.voice, blip: 0, done: false, auto, wait: 0, res, t0: performance.now() }; });
  }
  _name(name, color) { if (this._named === name + color) return; this._named = name + color; this.dlName.replaceChildren(...(name ? [losa(name, { band: color })] : [])); }   // who speaks: a slab with their colour round it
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
  choice(labels) { this.dlg.classList.remove('suelta');
    labels = (labels ?? []).map(String); this._endLine(); if (this._stale) { this._stale = false; this.dlShown.textContent = ''; this.dlRest.textContent = ''; }
    if (this.eng.fast || !labels.length) return Promise.resolve(clamp(this.eng.botChoice?.(labels) ?? 0, 0, Math.max(0, labels.length - 1)));
    return new Promise(res => {
      this.dlg.classList.add('on'); this.dlMore.classList.remove('on'); this.dlText.hidden = !(this.dlShown.textContent || this.dlRest.textContent); if (this.dlText.hidden) this._name('');
      const done = i => { this.chEl.replaceChildren(); this.chEl.classList.remove('gap'); this._choice = null; this._idle = 0; this._sync(); this._relock(); res(i); };
      this.chEl.replaceChildren(...labels.map((t, i) => put(this._btn('ch', null, () => done(i)), el('b', '', String(i + 1)), el('span', '', t)))); this.chEl.classList.toggle('gap', !this.dlText.hidden);
      this._choice = { done, n: labels.length }; this._sync(); this._focus(this.chEl.firstChild, false);
    });
  }

  // ------------------------------------------------------------------ lock picking
  /** The lock game itself is js/lock.js (options there); it draws, listens and ticks through this._lp. Resolves true when it opens. */
  lockpick(o = {}) { return openLock(this, o); }

  // ------------------------------------------------------------------ cards
  _card(build, { pause = true, scrim = '', cls = '' } = {}) {
    if (this.eng.fast) return new Promise(r => setTimeout(() => r(undefined), 15));
    return new Promise(res => { const done = v => { this._pop(s); res(v); }, node = build(done), s = this._push(node, { pause, scrim, cls, back: node._back ? () => node._back() : null }); });
  }
  caught(text, title, foot) {
    return this._card(done => { const p = el('div', 'panel papel card'), c = el('div', 'p-b'); put(p, c); put(c, plaque('big', title ?? 'Te han visto, quilla', { ink: '#8c2f22', cols: narrow() ? 9 : 12 })); paras(c, text ?? 'Te han cogío.'); if (foot) paras(c, foot); c.append(put(el('div', 'p-foot'), this._btn('btn warm', 'Otra vez', () => done(), { def: true }))); return p; }, { scrim: 'red' });
  }
  letter(title, body) {
    return this._card(done => { const p = el('div', 'letter'), c = el('div', 'p-b'); put(p, c); if (title) c.append(el('h3', '', title)); paras(c, body); c.append(put(el('div', 'p-foot'), this._btn('btn', 'Guardar', () => done(), { def: true, sfx: 'page' }))); p._back = done; this._sfx('page'); return p; });
  }
  ending(title, body) {
    return this._card(done => { const p = el('div', 'panel papel card end'), c = el('div', 'p-b'); put(p, c); put(c, plaque('big', title ?? 'Fin', { cols: narrow() ? 9 : 12 })); paras(c, body); c.append(put(el('div', 'p-foot'), this._btn('btn warm', 'Seguir', () => done(), { def: true }))); return p; }, { pause: false, scrim: 'black' });
  }
  async shop({ items = [], duende = 0, title = 'El Jueves', sub = 'Lo que compra tu duende' } = {}) {
    const bought = []; if (this.eng.fast) return bought; let purse = duende;
    await this._card(done => {
      const p = this._panel(null, null, 'nogal tienda'), pv = el('span', '', String(purse)), list = el('div', 'shop-list'); put(p.b, put(el('div', 'cab'), plaque('p-title', title), el('div', 'p-sub', sub), put(el('div', 'shop-purse'), tesela('duende'), pv, el('span', '', 'de duende'))), list);
      const rows = items.map(it => {
        const b = this._btn('item', null, () => {
          if (it.owned || bought.includes(it.id)) return; if (purse < it.cost) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return this._sfx('lock_slip'); }
          purse -= it.cost; bought.push(it.id); pv.textContent = String(purse); this._sfx('pickup'); paint();
        }, { sfx: null }), cost = el('span', 'cost'); put(b, el('span', 'nm', it.name), cost, el('span', 'ds', it.desc), el('span', 'no', 'No te llega el duende')); list.append(b); return { it, b, cost };
      });
      const paint = () => { for (const { it, b, cost } of rows) { const own = it.owned || bought.includes(it.id); b.classList.toggle('owned', own); b.classList.toggle('poor', !own && purse < it.cost); cost.replaceChildren(...(own ? [document.createTextNode('Ya lo tienes')] : [el('small', '', 'Comprar'), tesela('duende'), document.createTextNode(String(it.cost))])); } }; paint();
      if (!items.length) list.append(el('p', 'p-text', 'Hoy no hay na que vender.'));
      p.b.append(put(el('div', 'p-foot'), this._btn('btn', 'Listo', () => done(), { sfx: 'ui_back', def: !items.length }))); p._back = done; return p;
    });
    return bought;
  }
  credits(lines = CREDITS) {
    if (this.eng.fast) return Promise.resolve();
    return new Promise(res => {
      const wrap = el('div'), roll = el('div', 'roll'); let over = false; const done = () => { if (over) return; over = true; this._pop(s); res(); };
      for (const l of lines) { if (Array.isArray(l)) roll.append(put(el('p', '', l[0]), el('small', '', l[1]))); else if (!l) roll.append(el('p', 'gap')); else if (l.startsWith('# ')) roll.append(el('h4', '', l.slice(2))); else roll.append(l === 'Llavisé' ? rotulo(l, { seed: 8 }) : el('p', '', l)); }
      roll.append(art('', KNOT).firstChild);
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
    if (planoOpen()) { planoPad(inp, dt); inp?.edges?.clear(); }
    if (this._lp) this._lp.tick(dt, inp);
    if (this.modal && !(this._lp && this.stack.at(-1)?.el.contains(this._lp.panel))) {
      if (inp) {
        const top = this.stack.at(-1);
        if (top?.anyKey) { if (inp.take('ok') | inp.take('menuBack') | inp.take('menu') | inp.take('use')) top.anyKey(); }
        else { if (inp.take('navUp')) this._nav(0, -1); if (inp.take('navDown')) this._nav(0, 1); if (inp.take('navLeft')) this._nav(-1, 0); if (inp.take('navRight')) this._nav(1, 0);
          if (inp.take('ok')) this._activate(); else if (inp.take('menuBack') | inp.take('menu')) this._back(); }
      }
    } else if (this.playing && inp) { if (inp.take('menu')) this.openPause(); else if (inp.take('journal')) this._journal(); else if (inp.take('map')) this._plano(); }
    this._lineTick(dt, inp);
    const cam = this.eng.gfx?.camera; if (cam && (this.hudOn || this.barks.length)) this._view.copy(cam.matrixWorld).invert();
    if (this.hudOn) this._hudTick(dt);
    if (this.barks.length) this._barkTick(dt);
    if (this.modal && inp?.edges) inp.edges.clear();
  }
}
