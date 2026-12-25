import { S, native, h, i, api, list, setting, toast, run, today, hm, cap, threads, sheet, closeSheet, val } from './base.js';
import { VIEWS, SCREENS, ACTS, FORMS, greeting } from './views.js';
import { THEMES } from './themes.js';
import { ownWindow } from './window.js';
import { files, add, taken, back, sent, onFiles, clipped, askBox } from './files.js';
import { begin, paint, mood, wellAt, ballSize } from './water.js';

const $ = id => document.getElementById(id);
const app = $('app'), main = $('main');

// ---- the frame ----

function badge(v) {
  if (v === 'bandeja') return threads().filter(t => t.fresh && !t.bulk).length;
  if (v === 'tareas') return list('tasks', t => !t.done && t.date && t.date <= today()).length;
  if (v === 'compra') return list('buy', b => !b.done).length;
  return 0;
}
const linkTo = ([v, t]) => h`<a href="#${v}" title="${t}" class="${v === S.view && 'on'}" ${v === S.view && h`aria-current="page"`}>${i(v)}<span>${t}</span>${badge(v) > 0 && h`<b aria-label="${badge(v)}">${badge(v)}</b>`}</a>`;
// The phone has an ear of its own, which may be Android's: the person chooses the first time.
S.mic = () => !!(S.voice.ready || native && (S.voice.android || !S.voice.can));

function frame() {
  const few = innerWidth <= 760, l = few ? VIEWS.slice(0, 5) : VIEWS;
  $('dock').innerHTML = h`${l.map((v, k) => [few && k === 3 && h`<i class="slot"></i>`, linkTo(v)])}${few ? h`<a href="#mas" title="Más" data-act="more" class="${!l.some(v => v[0] === S.view) && 'on'}">${i('mas')}<span>Más</span></a>` : h`<button title="Buscar (Ctrl K)" data-act="find">${i('find')}<span>Buscar</span></button>`}`.s;
}

// The drop is one and the same everywhere: it goes from the middle of the first screen to a corner of the others, or
// to the head of the conversation.
let at = '', z = 1;
// What is drawn for a window of 1500 by 900 fills a larger one by growing. Zooming by hand (Ctrl and +) comes on top.
function fit() {
  const w = innerWidth, k = outerWidth / w, by = k > .2 && k < 6 ? k : 1;
  z = w < 1101 ? 1 : Math.round(100 * Math.max(1, Math.min(w * by / 1500, innerHeight * by / 900, 2.5, w / 1101))) / 100;
  document.documentElement.style.setProperty('--z', z);
}
function place(slow = true) {
  const orb = $('orb'), few = innerWidth <= 760, talking = app.classList.contains('talking');
  const well = (talking ? $('talk') : main).querySelector('[data-well]'), q = well && well.getBoundingClientRect();
  let x, y, d, up = false, where = 'corner';
  if (q && q.width && q.bottom > 40) { d = q.width; x = q.left + d / 2; y = q.top + d / 2; where = talking ? 'talk' : 'home'; }
  else if (few) { const g = $('dock').getBoundingClientRect(); d = 66; x = innerWidth / 2; y = g.top + g.height / 2 - 9; } // the middle of the bar, which makes room for it
  else { const g = $('dock').getBoundingClientRect(); d = 74 * z; x = innerWidth - 66 * z; up = innerWidth <= g.right + 120 * z && g.top > innerHeight / 2; y = up ? (document.body.classList.contains('own') ? 30 + 46 * z : 56 * z) : innerHeight - 66 * z; }
  $('dock').classList.toggle('open', where === 'corner'); document.body.classList.toggle('up', up); // at the top, the heading makes room for it
  orb.classList.toggle('now', !slow || (at === where && where !== 'corner'));
  at = where; orb.dataset.at = where;
  orb.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(d / 200).toFixed(4)})`;
  ballSize(Math.max(140, d * 2.35)); if (where === 'home') wellAt(x / innerWidth, y / innerHeight);
}
main.addEventListener('scroll', () => place(at !== 'home'), { passive: true });

let late = 0, asked = '';
// On the phone the keyboard goes away once something is sent: the answer needs the room, and a box with the focus pulls the screen towards itself.
const aside = () => { const e = document.activeElement; if (innerWidth <= 760 && e && e.id === 'ask0') e.blur(); };
function draw() {
  late = 0;
  // Nothing half written is lost when something changes elsewhere.
  const kept = [...main.querySelectorAll('input[id],textarea[id],select[id]')].filter(e => e.dataset.dirty).map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value]);
  const act = document.activeElement, focus = act && main.contains(act) && act.id ? [act.id, act.selectionStart, act.selectionEnd] : null;
  const y = main.scrollTop, opened = [...main.querySelectorAll('details')].map(d => d.open), ins = [...main.querySelectorAll('.card .in')].map(d => d.scrollTop), says = $('says'), low = !says || says.scrollTop + says.clientHeight > says.scrollHeight - 40, sy = says && says.scrollTop, wy = ($('weekbox') || {}).scrollTop;
  const same = main.dataset.view === S.view + '/' + S.arg;
  main.dataset.view = S.view + '/' + S.arg;
  main.innerHTML = h`<div class="page p-${S.view}">${SCREENS[S.view]()}</div>`.s; document.body.dataset.view = S.view;
  if (same) {
    main.classList.add('same');
    main.querySelectorAll('details').forEach((d, k) => { if (opened[k] != null) d.open = opened[k]; });
    for (const [id, v] of kept) { const e = $(id); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dataset.dirty = 1; } }
    if (focus && $(focus[0])) { $(focus[0]).focus({ preventScroll: true }); try { $(focus[0]).setSelectionRange(focus[1], focus[2]); } catch { /* not a text field */ } }
    main.scrollTop = y; main.querySelectorAll('.card .in').forEach((d, k) => { d.scrollTop = ins[k] || 0; });
  } else main.scrollTop = 0;
  // On the phone a question goes to the top of the first screen: that is where it has to be seen.
  const now = Object.values(S.cols.props || {}).filter(p => ['pregunta', 'tuya', 'pendiente'].includes(p.state)).map(p => p.id + p.state + (p.ask || '')).sort().join();
  if (now !== asked && now && S.view === 'hoy' && innerWidth <= 760) { if (!val('ask0')) aside(); main.scrollTop = 0; }
  asked = now;
  if ($('says')) $('says').scrollTop = low ? 1e6 : sy;
  // The week opens a little before now.
  if ($('weekbox')) $('weekbox').scrollTop = wy ?? Math.max(0, (new Date().getHours() - 8) * 46);
  frame(); clocks(); say(); place();
}
const soon = () => { if (!late) late = requestAnimationFrame(draw); };
S.redraw = soon;

S.go = (v, arg = '') => { const to = '#' + v + (arg ? '/' + encodeURIComponent(arg) : ''); if (location.hash === to) soon(); else location.hash = to; };
function route() {
  const [v, a = ''] = location.hash.slice(1).split('/');
  if (v === 'hablar') { history.replaceState(null, '', '#' + S.view); return talk(true); }
  if (v === 'conectar') { const [code, addr] = decodeURIComponent(a).split(','); history.replaceState(null, '', '#equipo'); S.view = 'equipo'; S.arg = ''; draw(); return ACTS.join({ dataset: { code, addr } }); }
  S.view = SCREENS[v] ? v : 'hoy'; S.arg = decodeURIComponent(a);
  if ($('sheet').open) closeSheet();
  draw();
  if (S.view === 'equipo' || S.view === 'hoy') stats();
  if (S.arg && S.view === 'ajustes') { const s = $('s-' + S.arg); if (s) s.scrollIntoView(); }
  if (S.arg === 'ia') { const s = $('ia'); if (s) s.scrollIntoView(); }
}

function clocks() {
  for (const e of document.querySelectorAll('[data-end]')) {
    const s = Math.max(0, Math.round((e.dataset.end - Date.now()) / 1000));
    e.textContent = `Quedan ${s >= 3600 ? Math.floor(s / 3600) + ' h ' : ''}${Math.floor(s / 60) % 60}:${String(s % 60).padStart(2, '0')}`;
  }
}
setInterval(clocks, 1000);
let minute = '';
setInterval(() => { if (minute !== hm()) { minute = hm(); if (S.view === 'hoy' && !document.hidden) soon(); } }, 2000);
addEventListener('resize', () => { fit(); soon(); });

async function stats() {
  if (!['equipo', 'hoy'].includes(S.view) || document.hidden || S.devices.length < 2 && S.view === 'hoy') return;
  const l = await api('status').catch(() => null);
  if (l) { S.stats = {}; l.forEach(d => { S.stats[d.id] = d; }); if (['equipo', 'hoy'].includes(S.view)) soon(); }
}
setInterval(stats, 5000);

// ---- talking to Milop ----

let lastFault = '', waiting = null, voice = false, hushed = '', heard = null, doing = 'ready';
const HINTS = ['¿Qué tengo mañana?', 'Recuérdame a las 8 sacar la basura', 'Reserva mesa para 4 el sábado a las 9', '¿Dónde hay una farmacia abierta?', 'Despiértame mañana a las 7'];

const errandOn = p => p.kind === 'web' && ['haciendo', 'pregunta', 'tuya', 'pendiente'].includes(p.state);

// An errand on the web: what it is at, what it asks, and before anything is paid or sent, what, where and how much.
function errandCard(p) {
  const here = p.device === S.me, where = here ? '' : (S.devices.find(d => d.id === p.device) || {}).name || 'otro dispositivo';
  const see = here && h`<button class="btn" data-act="errand" data-do="show" data-id="${p.id}">Ver la ventana</button>`, stop = h`<button class="btn bare" data-act="errand" data-do="stop" data-id="${p.id}">Dejarlo</button>`;
  const top = h`<header><b>${p.title}</b>${(p.site || where) && h`<small>${p.site}${p.site && where && ', '}${where && `en ${where}`}</small>`}</header>`;
  if (p.state === 'haciendo') return h`<div class="prop errand">${top}<p class="now" role="status">${p.detail}</p><div class="row">${see}${stop}</div></div>`;
  if (p.state === 'pregunta') return h`<div class="prop errand">${top}<p class="asks">${p.ask}</p><form class="ask" data-form="errand" data-id="${p.id}"><textarea id="prop-${p.id}" name="text" rows="1" placeholder="Tu respuesta" aria-label="Tu respuesta" enterkeyhint="send"></textarea><button class="send go" aria-label="Enviar">${i('send')}</button></form><div class="row">${see}${stop}</div></div>`;
  if (p.state === 'tuya') return h`<div class="prop errand">${top}<p class="asks">${p.ask}</p><p>${here ? 'Milop no ve ni guarda tus contraseñas ni tu tarjeta. Cuando termines, sigue él.' : p.detail}</p><div class="row">${here && h`<button class="btn main" data-act="errand" data-do="show" data-id="${p.id}">Abrir la ventana</button>`}<button class="btn" data-act="errand" data-do="yes" data-id="${p.id}">Ya está</button>${stop}</div></div>`;
  if (p.state === 'pendiente') return h`<div class="prop errand">${top}${p.warn && h`<p class="warn">${p.warn}</p>`}<p class="asks">${p.ask}</p>${p.summary && h`<p>${p.summary}</p>`}${(p.form || []).length > 0 && h`<dl class="form">${p.form.map(f => h`<div><dt>${f.name}</dt><dd>${f.value}</dd></div>`)}</dl>`}${p.shot && h`<img src="${p.shot}" alt="La página tal como está ahora">`}<div class="row"><button class="btn main" data-act="yes" data-id="${p.id}">${/^¿Pago/.test(p.ask) ? `Sí, pagar ${p.total}` : /reserva/.test(p.ask) ? 'Sí, reservar' : 'Sí, adelante'}</button><button class="btn" data-act="no" data-id="${p.id}">No</button>${see}</div></div>`;
  return h`<div class="prop errand ${p.state}">${top}<p>${cap(p.result || 'Hecho.')}</p></div>`;
}

function propCard(id) {
  const p = (S.cols.props || {})[id]; if (!p) return '';
  if (p.kind === 'web') return errandCard(p);
  const pay = p.payload || {}, end = { hecho: p.result || 'Hecho.', cancelado: 'Cancelado.', caducado: 'Ha caducado. Pídelo otra vez.', error: p.result, haciendo: 'Un momento…' }[p.state];
  if (end) return h`<div class="prop"><b>${p.title}</b><p>${cap(end)}</p></div>`;
  if (p.kind === 'cart') return h`<div class="prop"><b>${p.title}</b>${(pay.links || []).map(l => h`<button class="btn main" style="white-space:normal;height:auto;padding:9px 14px" data-act="open" data-id="${l.url}">${l.label}</button>`)}</div>`;
  const text = p.kind === 'mail' || p.kind === 'message';
  return h`<div class="prop"><b>${p.title}</b>${p.kind === 'mail' && h`<p>${pay.subject}</p>`}${text ? h`<textarea id="prop-${p.id}" rows="${p.kind === 'mail' ? 7 : 2}" aria-label="Texto">${pay.text}</textarea>` : h`<p>${p.detail}</p>`}<div class="row"><button class="btn main" data-act="yes" data-id="${p.id}">${text ? 'Enviar' : 'Sí, adelante'}</button><button class="btn" data-act="no" data-id="${p.id}">No</button></div></div>`;
}

// What was found: places with what one does with them, and pages to open.
function cards(l) {
  if (!l || !l.length) return '';
  const phone = S.kind === 'movil';
  return h`<ul class="found">${l.slice(0, 5).map(c => c.kind === 'site' ? h`<li><b>${c.title}</b><small>${[c.address, c.far != null && c.far < 1e5 && (c.far < 950 ? `${Math.max(10, Math.round(c.far / 10) * 10)} m` : `${(c.far / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`)].filter(Boolean).join(', ')}</small>${c.now && h`<small class="${c.open ? 'yes' : 'late'}" title="${cap(c.hours)}">${cap(c.now)}</small>`}<div class="row">${c.tel && h`<button class="btn" data-act="tell" data-id="llama al ${c.tel}" title="${c.tel}">${i('call')}${phone ? 'Llamar' : c.tel}</button>`}<button class="btn" data-act="open" data-id="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(`${c.title}, ${c.address}`)}">${i('way')}Ir</button>${c.url && h`<button class="btn" data-act="open" data-id="${c.url}">${i('web')}Web</button>`}</div></li>`
    : h`<li><button class="leaf" data-act="open" data-id="${c.url}"><b>${c.title || c.site}</b><small>${c.site}</small></button></li>`)}</ul>`;
}

// With the places on their cards, the text does not list them again.
const worded = c => (c.cards || []).some(x => x.kind !== 'page') ? c.text.split('\n- ')[0] : c.text;

const feel = (s, l) => { doing = $('orb').dataset.doing = s; mood(s === 'ready' && waiting ? 'thinking' : s, l); };

// Under the drop, on the first screen: what is being said now, or else hello and the next thing of the day.
let speechFor = '';
function say() {
  const box = $('speech'); if (!box) { speechFor = ''; return; }
  const l = list('chat', c => c.device === S.me).sort((a, b) => a.ts - b.ts).slice(-6), a = l.filter(c => c.role !== 'user').pop(), q = a && l.filter(c => c.role === 'user' && c.ts < a.ts).pop();
  const live = a && (a.props || []).some(id => { const p = (S.cols.props || {})[id] || {}; return p.state === 'pendiente' || errandOn(p); }), fresh = a && a.id !== hushed && (Date.now() - a.ts < 150e3 || (live && Date.now() - a.ts < 15 * 60e3));
  const kept = [...box.querySelectorAll('.prop textarea')].map(t => [t.id, t.value]), focus = document.activeElement && box.contains(document.activeElement) && document.activeElement.id;
  let html;
  if (heard !== null) html = h`<p class="words">${heard || 'Te escucho…'}</p>`;
  else if (waiting) html = h`${clipped(waiting.files)}<p class="asked">${waiting.q}</p><p class="words ${waiting.text.length > 90 && 'long'}">${waiting.text || h`<span class="think" role="status" aria-label="Pensando"><i></i><i></i><i></i></span>`}</p>`;
  else if (fresh) html = h`${q && !(a.props || []).some(id => ((S.cols.props || {})[id] || {}).kind === 'web') && h`${clipped(q.files)}<p class="asked">${q.text}</p>`}<div class="words ${worded(a).length > 90 && 'long'}">${worded(a)}</div>${cards(a.cards)}${(a.props || []).map(propCard)}<div class="row"><button class="btn bare" data-act="talk-all">Ver la conversación</button><button class="btn bare" data-act="hush" data-id="${a.id}">Quitar</button></div>`;
  else html = h`<p class="words">${greeting()}</p>${(native || S.mic()) && h`<p class="tip">Toca la gota para hablarme${S.voice.wake && ' o di «Milop»'}</p>`}`;
  // An errand or what was found needs the room: the drop makes itself small meanwhile, and what the card says is not said twice.
  const card = !waiting && heard === null && fresh && ((a.cards || []).length > 0 || (a.props || []).map(id => (S.cols.props || {})[id]).find(p => p && p.kind === 'web')), stage = box.parentElement;
  if (stage.classList.contains('busy') !== !!card) { stage.classList.toggle('busy', !!card); at = 'moving'; place(); }
  if (html.s === speechFor && box.childElementCount) return;
  box.innerHTML = speechFor = html.s;
  for (const [id, v] of kept) if ($(id)) $(id).value = v;
  if (focus && $(focus)) $(focus).focus();
}

function drawTalk() {
  say(); if (!app.classList.contains('talking')) return;
  const box = $('talk'), chat = list('chat').sort((a, b) => a.ts - b.ts).slice(-60);
  const smart = S.model.model || (S.devices.find(d => d.online && d.model) || {}).model;
  if (!$('said')) {
    box.innerHTML = h`<header><div class="well" data-well></div><div class="grow"><h2>Milop</h2><small id="brain"></small></div><button class="icon" data-act="forget" title="Borrar la conversación" aria-label="Borrar la conversación">${i('trash')}</button><button class="icon" data-act="talk-hide" title="Cerrar" aria-label="Cerrar">${i('x')}</button></header><div id="said"></div>
      <div id="askhere">${askBox('ask')}</div>`.s;
  }
  $('brain').textContent = heard !== null ? 'Te escucho' : smart ? 'Con IA local' : 'Órdenes básicas, sin IA local';
  const edits = [...box.querySelectorAll('.prop textarea')].map(t => [t.id, t.value]), said = $('said');
  said.innerHTML = h`${!chat.length && !waiting && h`<p class="hint">${setting('me').name ? `Hola, ${setting('me').name}.` : 'Hola.'} Dime qué necesitas. Por ejemplo:</p><div class="try">${HINTS.map(t => h`<button data-act="try">${t}</button>`)}</div>`}
    ${chat.map((c, k) => c.role === 'user' ? h`${(c.files || []).length > 0 && h`<div class="q bare">${clipped(c.files)}</div>`}<div class="q">${c.text}</div>` : h`<div class="a">${worded(c)}</div>${cards(c.cards)}${(c.props || []).filter(id => !chat.slice(k + 1).some(x => (x.props || []).includes(id))).map(propCard)}`)}
    ${heard ? h`<div class="q live">${heard}</div>` : waiting && h`<div class="a">${waiting.text || h`<div class="think" role="status" aria-label="Pensando"><i></i><i></i><i></i></div>`}</div>`}`.s;
  for (const [id, v] of edits) if ($(id)) $(id).value = v;
  said.scrollTop = said.scrollHeight;
}

// The drop is the microphone: touched, it listens; touched again, it stops. On the first screen one talks to it there; anywhere else the conversation opens beside.
function talk(show) {
  if (show && S.view === 'hoy' && show !== 'all') { main.scrollTop = 0; say(); if (innerWidth > 760 && $('ask0')) $('ask0').focus(); return; }
  app.classList.toggle('talking', !!show); document.body.classList.toggle('talking', !!show);
  if (show) { warm(); drawTalk(); if (innerWidth > 760) $('ask').focus(); }
  if (S.view === 'hoy') soon(); place();
}
// The model of this device wakes up while the question is being thought, so that the answer does not wait for it.
let warmed = 0;
const warm = () => { if (S.model.own && Date.now() - warmed > 60e3) { warmed = Date.now(); api('warm', {}).catch(() => {}); } };
document.addEventListener('focusin', e => { if (['ask', 'ask0'].includes(e.target.id)) warm(); });
const listen = () => native ? S.mic() || S.voice.pull && !S.voice.pull.error ? (warm(), native.listen()) : noVoice() : S.voice.ready ? run(() => api('voice', { do: doing === 'ready' ? 'listen' : 'stop' })) : S.voice.can ? noVoice() : null;
function noVoice(why) {
  const v = S.voice, n = Math.round((v.sizes || {})[v.kind] / 1e6), begun = (v.begun || {})[v.kind]; if (v.pull && !v.pull.error) return S.go('ajustes', 'voz');
  if (native) return sheet(h`<h2>Para que te oiga</h2>${why && h`<p>${why}</p>`}<p>Milop puede entenderte dentro del móvil, sin internet y sin que nada salga de él. ${begun ? `Quedan por descargar ${n} MB.` : `Hay que descargarlo una sola vez, ${n} MB.`}</p>${!why && h`<p class="sub">También puede usar el reconocimiento de voz de Android, que según el móvil pasa por Google.</p>`}<footer>${why ? h`<button class="btn" data-act="close">Ahora no</button>` : h`<button class="btn" data-act="voice-android">Usar el de Android</button>`}<button class="btn main" data-act="voice-first" data-id="${v.kind}" autofocus>${begun ? 'Seguir la descarga' : 'Descargar'}</button></footer>`);
  sheet(h`<h2>Para que te oiga</h2><p>${begun ? `Quedan por descargar ${n} MB de la voz.` : `Hay que descargar la voz una sola vez, ${n} MB.`} Después funciona sin internet, y lo que dices no sale de este ordenador.</p><footer><button class="btn" data-act="close">Ahora no</button><button class="btn main" data-act="voice-first" data-id="${v.kind}" autofocus>${begun ? 'Seguir la descarga' : 'Activar la voz'}</button></footer>`);
}

// What is clipped to the question shows in both boxes, with what was half written kept.
onFiles(() => {
  const box = $('askhere'), had = val('ask'); if (box) { box.innerHTML = askBox('ask').s; $('ask').value = had; }
  if ($('ask0')) { const f = $('ask0').form, t = $('ask0').value, on = document.activeElement === $('ask0'); f.outerHTML = askBox('ask0').s; $('ask0').value = t; if (on) $('ask0').focus(); if (files.length) $('ask0').form.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
});
document.addEventListener('paste', e => { const l = [...(e.clipboardData || {}).files || []]; if (l.length && !document.querySelector('dialog[open]')) { e.preventDefault(); add(l); if (S.view !== 'hoy' && !app.classList.contains('talking')) talk(true); } });
document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.body.classList.add('dropping'); } });
for (const k of ['dragleave', 'drop']) document.addEventListener(k, e => { if (k === 'drop' || !e.relatedTarget) document.body.classList.remove('dropping'); });
document.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); add(e.dataTransfer.files); if (S.view !== 'hoy' && !app.classList.contains('talking')) talk(true); });
// From another app of the phone, by its button to share.
window.milopFile = (name, type, data) => { const raw = atob(data), b = new Uint8Array(raw.length); for (let k = 0; k < raw.length; k++) b[k] = raw.charCodeAt(k); add([new File([b], name, { type })]); if (S.view !== 'hoy' && !app.classList.contains('talking')) talk(true); };

S.ask = async (text, silent) => {
  text = text.trim(); if ((!text && !files.length) || waiting) return;
  const id = 'w' + Date.now(), l = files.slice();
  waiting = { id, text: '', q: text, files: l }; hushed = ''; if (!silent) feel(doing);
  if (silent) waiting.q = ''; drawTalk(); aside(); if (S.view === 'hoy') main.scrollTop = 0;
  const ready = await taken(), r = !text && !ready.length ? null : await run(() => api('ask', { text, stream: id, voice, files: ready.length ? sent(ready) : undefined }));
  if (!r && ready.length) { back(ready); $('ask') && ($('ask').value ||= text); $('ask0') && ($('ask0').value ||= text); }
  waiting = null; if (doing === 'ready' || doing === 'thinking') feel('ready'); drawTalk();
  if (r) {
    if (voice && native) native.say(r.text);
    if (silent && r.props && r.props.length) talk(true);
  }
  voice = false;
  return r;
};
FORMS.ask = async (f, d) => { S.ask(d.text); };
FORMS.errand = (f, d) => { if (d.text.trim()) run(() => api('errand', { id: f.dataset.id, do: 'answer', text: d.text })); };
// The phone calls this with what it has heard.
window.milopHeard = text => { voice = true; talk(true); S.ask(text); };
// …with what it is hearing (null when it stops), when its back button is pressed and when it comes back to the front.
window.milopHearing = text => { heard = text; feel(text === null ? 'ready' : 'listening'); drawTalk(); };
// …when nothing in the phone can hear, and why,
window.milopDeaf = why => { if (S.voice.can && !S.voice.ready) noVoice(why); else toast(why, true); };
// …with how loud it is, while it hears or speaks,
window.milopMood = (s, l) => feel(s, l);
window.milopBack = () => { if ($('sheet').open) return closeSheet(), true; if (app.classList.contains('talking')) return talk(false), true; return false; };
window.milopSeen = () => { if (document.body.dataset.ready) S.reload().catch(() => {}); };

Object.assign(ACTS, {
  go: b => S.go(b.dataset.id, b.dataset.arg),
  talk: () => { if (!S.mic() && S.voice.can && !(native && S.voice.pull && !S.voice.pull.error)) return noVoice(); talk(true); listen(); },
  'voice-android': () => { closeSheet(); S.voice.android = true; run(() => api('voice', { do: 'android' })); talk(true); listen(); },
  'talk-all': () => talk('all'),
  hush: b => { hushed = b.dataset.id; say(); },
  'talk-hide': () => talk(false),
  listen: () => { listen(); },
  try: b => S.ask(b.textContent),
  tell: b => S.ask(b.dataset.id),
  forget: () => run(() => api('forget', {})),
  more: (b, e) => { e.preventDefault(); sheet(h`<h2>Más</h2><nav class="menu">${VIEWS.slice(3).map(v => h`<a class="go" href="#${v[0]}">${i(v[0])}${v[1]}</a>`)}<button class="go" data-act="find" style="padding:14px;font-size:17px">${i('find')}Buscar</button></nav>`); },
  yes: b => { const t = $('prop-' + b.dataset.id); run(() => api('confirm', { id: b.dataset.id, yes: true, changes: t ? { text: t.value } : {} })).then(r => r && (S.cols.props[b.dataset.id] || {}).kind !== 'web' && toast(r.text)); if (S.view === 'hoy' && innerWidth <= 760) main.scrollTop = 0; },
  no: b => run(() => api('confirm', { id: b.dataset.id, yes: false })),
  errand: b => run(() => api('errand', { id: b.dataset.id, do: b.dataset.do })),
  find: () => finder(),
  found: b => { closeSheet(); const { col, id } = b.dataset; if (col === 'ask') { talk(true); return S.ask(id); } if (col === 'go') return S.go(id); if (col === 'msgs') { const m = S.cols.msgs[id]; return S.go('bandeja', m.kind === 'mail' ? id : m.app + '|' + m.chat); } S.go({ events: 'agenda', tasks: 'tareas', notes: 'notas', buy: 'compra', money: 'gastos' }[col]); const act = { events: 'event', tasks: 'task', notes: 'note', buy: 'buy' }[col]; if (act) setTimeout(() => ACTS[act]({ dataset: { id } }), 60); },
});

function finder() {
  sheet(h`<input type="search" id="finder" placeholder="Busca algo o pídeselo a Milop" aria-label="Buscar" autocomplete="off" autofocus><div class="find" id="finds"></div>`, d => {
    let n = 0;
    const show = async () => {
      const q = val('finder').trim(), k = ++n;
      const l = q.length > 1 ? await api('search?q=' + encodeURIComponent(q)).catch(() => []) : [];
      if (k !== n || !$('finds')) return;
      const go = VIEWS.filter(v => q && v[1].toLowerCase().startsWith(q.toLowerCase()));
      const row = (col, id, a, b, ic) => h`<button class="line nt" data-act="found" data-col="${col}" data-id="${id}">${i(ic)}<span class="t"><b>${a}</b>${b && h`<small>${b}</small>`}</span><span></span></button>`;
      $('finds').innerHTML = h`${go.map(v => row('go', v[0], v[1], 'Abrir', v[0]))}${q && row('ask', q, `Pedir a Milop: ${q}`, '', 'talk')}${l.slice(0, 14).map(x => row(x.col, x.id, x.title || x.subject || x.text, x.col === 'msgs' ? x.fromName || x.chat || x.from : x.date || '', { events: 'agenda', tasks: 'tareas', notes: 'notas', buy: 'compra', money: 'gastos', msgs: x.kind === 'mail' ? 'mail' : 'chat' }[x.col]))}`.s;
    };
    $('finder').oninput = show;
    $('finder').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('finds').querySelector('button'); if (b) b.click(); } };
    show();
  });
}

// ---- one place for every press and every form ----

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && ACTS[b.dataset.act]) { if (b.type !== 'submit') e.preventDefault(); ACTS[b.dataset.act](b, e); return; }
  if (e.target === $('sheet')) closeSheet();
  const a = e.target.closest('a[href^="#"]'); if (a && $('sheet').open) closeSheet();
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, fn = FORMS[f.dataset.form]; if (!fn) return;
  const d = Object.fromEntries(new FormData(f)), wasSheet = f.closest('dialog');
  const clear = ['quick', 'ask', 'habit', 'chat-reply', 'mail-reply', 'calendar', 'mail', 'fact'].includes(f.dataset.form) && !wasSheet;
  f.querySelectorAll('[data-dirty]').forEach(x => delete x.dataset.dirty);
  if (f.dataset.form === 'ask') { f.reset(); f.elements.text.style.height = ''; }
  const r = await fn(f, d);
  // Emptied only once it went through; what failed stays to be tried again.
  if (clear && r !== false && f.dataset.form !== 'ask' && (r !== undefined || f.dataset.kind === 'any')) for (const x of f.elements) if (x.id && $(x.id) && x.name) { const y = $(x.id); if (y.type !== 'color') y.value = ''; delete y.dataset.dirty; }
});
document.addEventListener('change', e => { const k = e.target.dataset.voice; if (k) run(() => api('voice', { do: 'set', [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); });
document.addEventListener('input', e => { if (e.target.id) e.target.dataset.dirty = 1; if (['ask', 'ask0'].includes(e.target.id)) { e.target.style.height = 'auto'; e.target.style.height = Math.min(150, e.target.scrollHeight + 2) + 'px'; } });
document.addEventListener('keydown', e => {
  if ((['ask', 'ask0'].includes(e.target.id) || e.target.closest && e.target.closest('.errand .ask')) && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); finder(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'j') { e.preventDefault(); talk(app.classList.contains('talking') ? false : 'all'); }
});

// ---- keeping up with the device ----

let lookNow = '';
function look() {
  const m = setting('look').mode, k = THEMES[m] ? m : 'laguna'; if (k === lookNow) return;
  lookNow = k; S.light = !!THEMES[k].light; document.documentElement.dataset.look = k; paint(k);
  try { localStorage.setItem('look', k); } catch { /* private window */ }
  if (native && native.look) native.look(k, !S.light);
}

let sky = 0;
S.loadWeather = async (wait = 10e3) => {
  clearTimeout(sky);
  const w = await api('weather').catch(() => null);
  if (w && w.days) { S.weather = w; if (S.view === 'hoy') soon(); }
  if (!w && wait < 20 * 60e3) sky = setTimeout(S.loadWeather, wait, wait * 2); // without a connection, or its service busy
};
S.reload = async () => {
  const d = await api('all');
  Object.assign(S, d); look();
  api('model').then(m => { S.modelInfo = m; S.model = m; if (S.view === 'equipo') soon(); }).catch(() => {});
  api('voice').then(v => { S.voice = v; soon(); }).catch(() => {});
  soon(); drawTalk();
};

function follow() {
  const es = new EventSource('/api/events');
  const on = (k, fn) => es.addEventListener(k, e => fn(JSON.parse(e.data)));
  let first = true;
  on('hello', () => { if (!first) S.reload().catch(() => {}); first = false; });
  on('changes', l => {
    let talkToo = false;
    for (const { col, id, doc } of l) {
      if (col === 'devices') { api('devices').then(x => { S.devices = x; soon(); }).catch(() => {}); continue; }
      const c = S.cols[col] = S.cols[col] || {};
      if (doc) c[id] = { ...doc, id }; else delete c[id];
      if (col === 'chat' || col === 'props') talkToo = true;
      if (col === 'settings') { look(); if (id === 'place') S.loadWeather(); }
    }
    soon(); if (talkToo) drawTalk();
  });
  on('devices', l => { S.devices = l; soon(); });
  on('model', m => { S.model = m; if (S.view === 'equipo') soon(); });
  on('voice', v => {
    const was = S.mic(), came = (S.voice.pull || {}).total; S.voice = { ...S.voice, ...v };
    if (came && v.pull === null && v.ready) toast('Ya puedes hablarle: toca la gota.');
    if (came && v.pull && v.pull.error && S.view !== 'ajustes') toast(`La voz no se ha descargado. ${cap(v.pull.error)}.`, true);
    if (v.state) {
      heard = v.state === 'listening' ? v.text || '' : null;
      if (v.state === 'thinking' && v.text) waiting = { id: 'voz', text: '', q: v.text }; else if (waiting && waiting.id === 'voz') waiting = null;
      if (v.state === 'listening') { hushed = ''; if (S.view !== 'hoy' && v.by && !('can' in v) && !app.classList.contains('talking')) talk('all'); }
      feel(v.state); drawTalk();
    }
    if (was !== S.mic() || S.view === 'ajustes' && 'can' in v) soon();
    if (v.error && v.error !== lastFault && S.view !== 'ajustes') toast(v.error, true); if ('error' in v) lastFault = v.error;
  });
  on('level', l => mood(doing, l));
  on('mail', m => { S.mail = m; if (S.view === 'bandeja' || S.view === 'ajustes') soon(); });
  on('paired', d => { if ($('sheet').open) closeSheet(); toast(`${d.name} ya está conectado`); });
  on('notice', n => { if (S.kind === 'pc' && !(n.id.startsWith('web') && !document.hidden && (S.view === 'hoy' || app.classList.contains('talking')))) toast(`${n.title}. ${n.body.split('\n')[0]}`); });
  on('aloud', a => native && native.say(a.text));
  on('piece', p => { if (waiting && waiting.id === p.stream) { waiting.text = p.reset ? '' : waiting.text + p.text; drawTalk(); } });
  on('show', d => S.go(d.view, d.arg || ''));
}

document.fonts.addEventListener('loadingdone', () => { if (document.body.dataset.ready) soon(); });
(async () => {
  fit(); ownWindow();
  begin($('back'), $('drop'));
  await document.fonts.ready;
  try { await S.reload(); } catch (e) { main.innerHTML = h`<div class="page"><h1>Milop no responde</h1><p class="none">${e.message}. Ciérralo y ábrelo otra vez.</p></div>`.s; return; }
  addEventListener('hashchange', route); route(); follow(); // not before: a link can come while there is nothing to draw yet
   S.loadWeather(); setInterval(() => S.loadWeather(), 30 * 60e3);
  document.body.dataset.ready = '1';
})();
