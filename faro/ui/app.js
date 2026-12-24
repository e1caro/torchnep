import { S, native, h, i, api, list, setting, toast, run, today, hm, cap, threads, sheet, closeSheet, val, eventsOn } from './base.js';
import { VIEWS, SCREENS, ACTS, FORMS } from './views.js';

const $ = id => document.getElementById(id);
const app = $('app'), main = $('main');

// ---- the frame ----

function badge(v) {
  if (v === 'bandeja') return threads().filter(t => t.fresh && !t.bulk).length;
  if (v === 'tareas') return list('tasks', t => !t.done && t.date && t.date <= today()).length;
  if (v === 'compra') return list('buy', b => !b.done).length;
  return 0;
}
const linkTo = ([v, t]) => h`<a href="#${v}" class="${v === S.view && 'on'}" ${v === S.view && h`aria-current="page"`}>${i(v)}${t}${badge(v) > 0 && h`<b>${badge(v)}</b>`}</a>`;

function frame() {
  $('rail').innerHTML = h`<div class="brand"><img src="icon.svg" alt="">Faro</div>${VIEWS.slice(0, 8).map(linkTo)}<button class="go" data-act="find">${i('find')}Buscar</button><span class="gap"></span>${VIEWS.slice(8).map(linkTo)}
    <ul class="fleet" aria-label="Tus dispositivos">${S.devices.length > 1 && S.devices.map(d => h`<li><span class="light ${d.online && 'on'}"></span><span>${d.name}</span></li>`)}</ul>`.s;
  $('tabs').innerHTML = h`${[VIEWS[0], VIEWS[1]].map(linkTo)}<button class="lamp" data-act="talk" aria-label="Hablar con Faro">${i(native ? 'mic' : 'talk')}</button>${linkTo(VIEWS[2])}<a href="#mas" data-act="more" class="${!['hoy', 'bandeja', 'agenda'].includes(S.view) && 'on'}">${i('mas')}Más</a>`.s;
}

let late = 0;
function draw() {
  late = 0;
  // Nothing half written is lost when something changes elsewhere.
  const kept = [...main.querySelectorAll('input[id],textarea[id],select[id]')].filter(e => e.dataset.dirty).map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value]);
  const act = document.activeElement, focus = act && main.contains(act) && act.id ? [act.id, act.selectionStart, act.selectionEnd] : null;
  const y = main.scrollTop, opened = [...main.querySelectorAll('details')].map(d => d.open), says = $('says'), low = !says || says.scrollTop + says.clientHeight > says.scrollHeight - 40, sy = says && says.scrollTop, wy = ($('weekbox') || {}).scrollTop;
  const same = main.dataset.view === S.view + '/' + S.arg;
  main.dataset.view = S.view + '/' + S.arg;
  main.innerHTML = h`<div class="page">${SCREENS[S.view]()}</div>`.s;
  if (same) {
    main.classList.add('same');
    const b = main.querySelector('.beam'); if (b) b.style.animation = 'none';
    main.querySelectorAll('details').forEach((d, k) => { if (opened[k] != null) d.open = opened[k]; });
    for (const [id, v] of kept) { const e = $(id); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dataset.dirty = 1; } }
    if (focus && $(focus[0])) { $(focus[0]).focus({ preventScroll: true }); try { $(focus[0]).setSelectionRange(focus[1], focus[2]); } catch { /* not a text field */ } }
    main.scrollTop = y;
  } else main.scrollTop = 0;
  if ($('says')) $('says').scrollTop = low ? 1e6 : sy;
  // The week opens a little before now.
  if ($('weekbox')) $('weekbox').scrollTop = wy ?? Math.max(0, (new Date().getHours() - 8) * 46);
  frame(); clocks();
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
  if (S.view === 'equipo') stats();
  if (S.arg && S.view === 'ajustes') { const s = $('s-' + S.arg); if (s) s.scrollIntoView(); }
  if (S.arg === 'ia') { const s = $('ia'); if (s) s.scrollIntoView(); }
}
addEventListener('hashchange', route);

function clocks() {
  for (const e of document.querySelectorAll('[data-end]')) {
    const s = Math.max(0, Math.round((e.dataset.end - Date.now()) / 1000));
    e.textContent = `Quedan ${s >= 3600 ? Math.floor(s / 3600) + ' h ' : ''}${Math.floor(s / 60) % 60}:${String(s % 60).padStart(2, '0')}`;
  }
}
setInterval(clocks, 1000);
let minute = '';
setInterval(() => { if (minute !== hm()) { minute = hm(); if (S.view === 'hoy' && !document.hidden) soon(); } }, 2000);
addEventListener('resize', () => { if (S.view === 'hoy') soon(); });

async function stats() {
  if (S.view !== 'equipo' || document.hidden) return;
  const l = await api('status').catch(() => null);
  if (l) { S.stats = {}; l.forEach(d => { S.stats[d.id] = d; }); if (S.view === 'equipo') soon(); }
}
setInterval(stats, 5000);

// ---- talking to Faro ----

let waiting = null, voice = false;
const HINTS = ['¿Qué tengo mañana?', 'Añade leche y pan a la compra', 'Recuérdame a las 8 sacar la basura', '¿Tengo mensajes?'];

function propCard(id) {
  const p = (S.cols.props || {})[id]; if (!p) return '';
  const pay = p.payload || {}, end = { hecho: p.result || 'Hecho.', cancelado: 'Cancelado.', caducado: 'Ha caducado. Pídelo otra vez.', error: p.result, haciendo: 'Un momento…' }[p.state];
  if (end) return h`<div class="prop"><b>${p.title}</b><p>${cap(end)}</p></div>`;
  if (p.kind === 'cart') return h`<div class="prop"><b>${p.title}</b>${(pay.links || []).map(l => h`<button class="btn main" style="white-space:normal;height:auto;padding:9px 14px" data-act="open" data-id="${l.url}">${l.label}</button>`)}</div>`;
  const text = p.kind === 'mail' || p.kind === 'message';
  return h`<div class="prop"><b>${p.title}</b>${p.kind === 'mail' && h`<p>${pay.subject}</p>`}${text ? h`<textarea id="prop-${p.id}" rows="${p.kind === 'mail' ? 7 : 2}" aria-label="Texto">${pay.text}</textarea>` : h`<p>${p.detail}</p>`}<div class="row"><button class="btn main" data-act="yes" data-id="${p.id}">${text ? 'Enviar' : 'Sí, adelante'}</button><button class="btn" data-act="no" data-id="${p.id}">No</button></div></div>`;
}

function drawTalk() {
  const box = $('talk'), chat = list('chat').sort((a, b) => a.ts - b.ts).slice(-60);
  const smart = S.model.model || (S.devices.find(d => d.online && d.model) || {}).model;
  if (!$('said')) {
    box.innerHTML = h`<header><h2>Faro<small id="brain"></small></h2><button class="icon" data-act="forget" title="Borrar la conversación" aria-label="Borrar la conversación">${i('trash')}</button><button class="icon" data-act="talk-hide" aria-label="Cerrar">${i('x')}</button></header><div id="said"></div>
      <form class="ask" data-form="ask"><textarea id="ask" name="text" rows="1" placeholder="Pídeme algo" aria-label="Pídeme algo" enterkeyhint="send"></textarea>${native && h`<button type="button" class="send" data-act="listen" aria-label="Hablar">${i('mic')}</button>`}<button class="send" aria-label="Enviar">${i('send')}</button></form>`.s;
  }
  $('brain').textContent = smart ? 'Con IA local' : 'Órdenes básicas, sin IA local';
  const edits = [...box.querySelectorAll('.prop textarea')].map(t => [t.id, t.value]), said = $('said');
  said.innerHTML = h`${!chat.length && !waiting && h`<p class="hint">${setting('me').name ? `Hola, ${setting('me').name}.` : 'Hola.'} Dime qué necesitas. Por ejemplo:</p><div class="try">${HINTS.map(t => h`<button data-act="try">${t}</button>`)}</div>`}
    ${chat.map(c => c.role === 'user' ? h`<div class="q">${c.text}</div>` : h`<div class="a">${c.text}</div>${(c.props || []).map(propCard)}`)}
    ${waiting && h`<div class="a">${waiting.text || h`<div class="think" role="status" aria-label="Pensando"><i></i><i></i><i></i></div>`}</div>`}`.s;
  for (const [id, v] of edits) if ($(id)) $(id).value = v;
  said.scrollTop = said.scrollHeight;
}

function talk(show) {
  app.classList.toggle('quiet', !show);
  if (show) { drawTalk(); if (innerWidth > 760) $('ask').focus(); }
  if (innerWidth > 1240) localStorage.setItem('talk', show ? '1' : '0');
}

S.ask = async (text, silent) => {
  text = text.trim(); if (!text || waiting) return;
  const id = 'w' + Date.now();
  waiting = { id, text: '' };
  if (!silent || app.classList.contains('quiet') === false) drawTalk();
  const r = await run(() => api('ask', { text, stream: id, voice }));
  waiting = null; drawTalk();
  if (r) {
    if (voice && native) native.say(r.text);
    if (silent && r.props && r.props.length) talk(true);
  }
  voice = false;
  return r;
};
FORMS.ask = async (f, d) => { S.ask(d.text); };
// The phone calls this with what it has heard.
window.faroHeard = text => { voice = true; talk(true); S.ask(text); };
// …with what it is hearing (null when it stops), when its back button is pressed and when it comes back to the front.
window.faroHearing = text => { const a = $('ask'); a.classList.toggle('hearing', text !== null); a.placeholder = text === null ? 'Pídeme algo' : text || 'Te escucho…'; };
window.faroBack = () => { if ($('sheet').open) return closeSheet(), true; if (innerWidth <= 1240 && !app.classList.contains('quiet')) return talk(false), true; return false; };
window.faroSeen = () => { if (document.body.dataset.ready) S.reload().catch(() => {}); };

Object.assign(ACTS, {
  go: b => S.go(b.dataset.id, b.dataset.arg),
  talk: () => { talk(true); if (native) native.listen(); },
  'talk-hide': () => talk(false),
  listen: () => native.listen(),
  try: b => S.ask(b.textContent),
  forget: () => run(() => api('forget', {})),
  more: (b, e) => { e.preventDefault(); sheet(h`<h2>Más</h2><nav class="menu">${VIEWS.slice(3).map(v => h`<a class="go" href="#${v[0]}">${i(v[0])}${v[1]}</a>`)}<button class="go" data-act="find" style="padding:14px;font-size:17px">${i('find')}Buscar</button></nav>`); },
  yes: b => { const t = $('prop-' + b.dataset.id); run(() => api('confirm', { id: b.dataset.id, yes: true, changes: t ? { text: t.value } : {} })).then(r => r && toast(r.text)); },
  no: b => run(() => api('confirm', { id: b.dataset.id, yes: false })),
  find: () => finder(),
  found: b => { closeSheet(); const { col, id } = b.dataset; if (col === 'ask') { talk(true); return S.ask(id); } if (col === 'go') return S.go(id); if (col === 'msgs') { const m = S.cols.msgs[id]; return S.go('bandeja', m.kind === 'mail' ? id : m.app + '|' + m.chat); } S.go({ events: 'agenda', tasks: 'tareas', notes: 'notas', buy: 'compra', money: 'gastos' }[col]); const act = { events: 'event', tasks: 'task', notes: 'note', buy: 'buy' }[col]; if (act) setTimeout(() => ACTS[act]({ dataset: { id } }), 60); },
});

function finder() {
  sheet(h`<input type="search" id="finder" placeholder="Busca algo o pídeselo a Faro" aria-label="Buscar" autocomplete="off" autofocus><div class="find" id="finds"></div>`, d => {
    let n = 0;
    const show = async () => {
      const q = val('finder').trim(), k = ++n;
      const l = q.length > 1 ? await api('search?q=' + encodeURIComponent(q)).catch(() => []) : [];
      if (k !== n || !$('finds')) return;
      const go = VIEWS.filter(v => q && v[1].toLowerCase().startsWith(q.toLowerCase()));
      const row = (col, id, a, b, ic) => h`<button class="line nt" data-act="found" data-col="${col}" data-id="${id}">${i(ic)}<span class="t"><b>${a}</b>${b && h`<small>${b}</small>`}</span><span></span></button>`;
      $('finds').innerHTML = h`${go.map(v => row('go', v[0], v[1], 'Abrir', v[0]))}${q && row('ask', q, `Pedir a Faro: ${q}`, '', 'talk')}${l.slice(0, 14).map(x => row(x.col, x.id, x.title || x.subject || x.text, x.col === 'msgs' ? x.fromName || x.chat || x.from : x.date || '', { events: 'agenda', tasks: 'tareas', notes: 'notas', buy: 'compra', money: 'gastos', msgs: x.kind === 'mail' ? 'mail' : 'chat' }[x.col]))}`.s;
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
  const clear = ['quick', 'ask', 'habit', 'chat-reply', 'mail-reply', 'calendar', 'mail'].includes(f.dataset.form) && !wasSheet;
  f.querySelectorAll('[data-dirty]').forEach(x => delete x.dataset.dirty);
  if (f.dataset.form === 'ask') { f.reset(); $('ask').style.height = ''; }
  const r = await fn(f, d);
  // Emptied only once it went through; what failed stays to be tried again.
  if (clear && r !== false && f.dataset.form !== 'ask' && (r !== undefined || f.dataset.kind === 'any')) for (const x of f.elements) if (x.id && $(x.id) && x.name) { const y = $(x.id); if (y.type !== 'color') y.value = ''; delete y.dataset.dirty; }
});
document.addEventListener('input', e => { if (e.target.id) e.target.dataset.dirty = 1; if (e.target.id === 'ask') { e.target.style.height = 'auto'; e.target.style.height = Math.min(150, e.target.scrollHeight + 2) + 'px'; } });
document.addEventListener('keydown', e => {
  if (e.target.id === 'ask' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); finder(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'j') { e.preventDefault(); talk(app.classList.contains('quiet')); }
});

// ---- keeping up with the device ----

function look() {
  const m = setting('look').mode || '', dark = m ? m === 'noche' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.look = dark ? 'noche' : 'dia';
  if (native && native.look) native.look(dark);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);

S.loadWeather = async () => { const w = await api('weather').catch(() => null); if (w && w.days) { S.weather = w; if (S.view === 'hoy') soon(); } };
S.reload = async () => {
  const d = await api('all');
  Object.assign(S, d); look();
  if (d.kind === 'pc') api('model').then(m => { S.modelInfo = m; S.model = m; if (S.view === 'equipo') soon(); }).catch(() => {});
  soon(); if (!app.classList.contains('quiet')) drawTalk();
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
    soon(); if (talkToo && !app.classList.contains('quiet')) drawTalk();
  });
  on('devices', l => { S.devices = l; soon(); });
  on('model', m => { S.model = m; if (S.view === 'equipo') soon(); });
  on('mail', m => { S.mail = m; if (S.view === 'bandeja' || S.view === 'ajustes') soon(); });
  on('paired', d => { if ($('sheet').open) closeSheet(); toast(`${d.name} ya está conectado`); });
  on('notice', n => { if (S.kind === 'pc') toast(`${n.title}. ${n.body.split('\n')[0]}`); });
  on('piece', p => { if (waiting && waiting.id === p.stream) { waiting.text = p.reset ? '' : waiting.text + p.text; drawTalk(); } });
  on('show', d => S.go(d.view, d.arg || ''));
}

(async () => {
  await document.fonts.ready;
  if (innerWidth <= 1240 || localStorage.getItem('talk') === '0') app.classList.add('quiet');
  try { await S.reload(); } catch (e) { main.innerHTML = h`<div class="page"><h1>Faro no responde</h1><p class="none">${e.message}. Ciérralo y ábrelo otra vez.</p></div>`.s; return; }
  if (!app.classList.contains('quiet')) drawTalk();
  route(); follow(); S.loadWeather(); setInterval(S.loadWeather, 30 * 60e3);
  document.body.dataset.ready = '1';
})();
