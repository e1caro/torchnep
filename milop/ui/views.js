import { S, native, h, i, api, put, list, setting, toast, run, WD, MO, iso, day, today, plus, hm, mins, cap, sayDay, ago, euros, REPEATS, eventsOn, openTasks, color, rawColor, APPS, hue, threads, open, sheet, closeSheet, val } from './base.js';
import { THEMES } from './themes.js';
import { askBox, choose, drop } from './files.js';

export const VIEWS = [['hoy', 'Hoy'], ['bandeja', 'Bandeja'], ['agenda', 'Agenda'], ['tareas', 'Tareas'], ['compra', 'Compra'], ['notas', 'Notas'], ['habitos', 'Hábitos'], ['gastos', 'Gastos'], ['equipo', 'Dispositivos'], ['ajustes', 'Ajustes']];
const top = (title, ...rest) => h`<div class="top"><h1>${title}</h1>${rest}</div>`;
const skyIcon = c => c <= 1 ? 'sun' : c <= 48 ? 'cloud' : 'rain';

// ---- pieces ----

function taskLine(t, withDay) {
  const late = t.date && t.date < today() && !t.done;
  const when = late ? sayDay(t.date) : withDay && t.date && t.date !== today() ? '' : t.time || '';
  const small = [withDay && t.date && !late && t.date !== today() ? cap(sayDay(t.date)) + (t.time ? ` a las ${t.time}` : '') : '', t.repeat ? REPEATS[t.repeat] : '', t.notes ? t.notes.split('\n')[0] : ''].filter(Boolean).join(', ');
  return h`<li class="line ${t.done && 'done'}"><time class="${late && 'late'}">${when}</time>
    <button class="tick ${t.done && 'on'}" data-act="tick" data-id="${t.id}" aria-label="${t.done ? 'Volver a pendiente' : 'Marcar como hecha'}: ${t.text}">${i('ok')}</button>
    <button class="t" data-act="task" data-id="${t.id}"><b>${t.prio && h`<span class="flag">Importante: </span>`}${t.text}</b>${small && h`<small>${small}</small>`}</button><span></span></li>`;
}
function eventLine(e) {
  const small = [e.start && e.end ? `Hasta las ${e.end}` : e.start ? '' : 'Todo el día', e.place, e.src !== 'milop' ? e.cal : ''].filter(Boolean).join(', ');
  return h`<li class="line"><time>${e.start || ''}</time><span class="dot" style="--c:${color(e.color)}"></span><button class="t" data-act="event" data-id="${e.id}"><b>${e.title}</b>${small && h`<small>${small}</small>`}</button><span></span></li>`;
}
const quick = (kind, ph, extra = '') => h`<form class="quick" data-form="quick" data-kind="${kind}" ${extra}><input type="text" id="q-${kind}" name="text" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="done"><button class="btn main" aria-label="Añadir">${i('plus')}</button></form>`;

function postLine(t, on) {
  return h`<button class="post ${t.fresh && 'new'} ${on && 'on'}" data-act="thread" data-id="${t.id}"><span class="face" style="--c:${hue(t.who)}">${cap((t.who.match(/[\p{L}\p{N}]/u) || ['?'])[0])}${i(t.app === 'mail' ? 'mail' : 'chat')}</span>
    <span style="min-width:0"><b>${t.who}</b><small>${t.text}</small></span><span style="display:grid;gap:4px"><time>${ago(t.ts)}</time>${!t.mail && t.fresh > 0 && h`<span class="count">${t.fresh}</span>`}</span></button>`;
}

// ---- today ----

function firstSteps() {
  if (setting('start').hidden) return '';
  const here = (S.devices.find(d => d.here) || {}).kind;
  const steps = [
    ['Decirme tu nombre y tu ciudad', setting('me').name && setting('place').name, 'ajustes', 'yo'],
    [here === 'movil' ? 'Conectar un ordenador' : 'Conectar el móvil y tu otro ordenador', S.devices.length > 1, 'equipo', ''],
    ['Añadir tu correo', list('accounts').length > 0, 'ajustes', 'correo'],
    ...(native ? [['Dejarme ver mensajes y calendario', native.ready && native.ready(), 'permisos', ''], ['Hablarme', S.mic(), 'ajustes', 'voz']] : [['Activar la voz', S.voice.ready, 'ajustes', 'voz'], ['Descargar la IA', S.devices.some(d => d.model) || S.model.model, 'equipo', 'ia']]),
    ['Hablar conmigo por Alexa', setting('alexa').skill, 'ajustes', 'alexa'],
  ];
  if (steps.every(s => s[1])) return '';
  return h`<ul class="steps0">${steps.map(([t, ok, v, a]) => h`<li class="${ok && 'ok'}"><button data-act="${v === 'permisos' ? 'perms' : 'go'}" data-id="${v}" data-arg="${a}"><span class="tick ${ok && 'on'}">${i('ok')}</span>${t}</button></li>`)}</ul><button class="btn bare" data-act="hide-start">No mostrar más</button>`;
}

const card = (name, title, body, to, n) => h`<section class="card c-${name}"><h2>${to ? h`<a href="#${to}">${title}</a>` : title}${n > 0 && h`<span class="n">${n}</span>`}</h2><div class="in">${body}</div></section>`;
export const inTime = m => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;

// What it says of its own accord: hello, and the next thing with an hour.
export function greeting() {
  const t = hm(), hr = +t.slice(0, 2), me = setting('me').name, hi = hr < 6 || hr >= 21 ? 'Buenas noches' : hr < 14 ? 'Buenos días' : 'Buenas tardes';
  const all = [...eventsOn(today()).filter(e => e.start).map(e => ({ a: e.start, b: e.end || '', t: e.title })), ...openTasks().filter(x => x.date === today() && x.time).map(x => ({ a: x.time, b: '', t: x.text }))].sort((x, y) => x.a.localeCompare(y.a));
  const now = all.find(x => x.a <= t && x.b > t), next = all.find(x => x.a > t);
  const rest = now ? `Ahora: ${now.t}, hasta las ${now.b}.` : next ? `Lo próximo: ${next.t}, dentro de ${inTime(mins(next.a) - mins(t))}.` : 'No te queda nada con hora.';
  return `${hi}${me ? ', ' + me : ''}. ${rest}`;
}

function hoy() {
  const d = new Date(), date = today(), t = hm(), w = S.weather, wd = w && (w.days || []).find(x => x.date === date);
  const ev = eventsOn(date), left = ev.filter(e => !e.end || e.end >= t || e.endDate), next = eventsOn(plus(date, 1)).slice(0, 4);
  const ts = openTasks().filter(x => x.date && x.date <= date), some = openTasks().filter(x => !x.date).slice(0, Math.max(0, 5 - ts.length));
  const inbox = threads().filter(x => x.fresh && !x.bulk), buy = list('buy', b => !b.done).sort((a, b) => a.added - b.added);
  const habits = list('habits').sort((a, b) => (a.created || 0) - (b.created || 0)), timers = list('timers', x => x.end > Date.now()).sort((a, b) => a.end - b.end);
  const alarms = list('alarms', x => x.repeat || x.date + x.time > date + hm()).sort((a, b) => a.time < b.time ? -1 : 1);
  const steps = firstSteps();
  return h`<div class="home">
  <header class="line0"><button class="big" data-act="go" data-id="agenda">${cap(WD[d.getDay()])} ${d.getDate()} <span>de ${MO[d.getMonth()]}</span></button>
    ${w && w.temp != null ? h`<button class="big" data-act="weather" aria-label="Ver la previsión">${i(skyIcon(w.code))}${Math.round(w.temp)}° <span>${wd ? `de ${Math.round(wd.min)} a ${Math.round(wd.max)}` : w.text}</span></button>` : ''}</header>
  <div class="side left">${steps && card('start', 'Para empezar', steps)}
    ${card('day', 'Hoy', h`${left.length ? h`<ul>${left.map(eventLine)}</ul>` : h`<p class="none">${ev.length ? 'Nada más por hoy.' : 'Nada en la agenda.'}</p>`}${next.length > 0 && h`<h3>Mañana</h3><ul>${next.map(eventLine)}</ul>`}`, 'agenda')}
    ${(!steps || inbox.length > 0) && card('post', 'Mensajes', inbox.length ? inbox.slice(0, 6).map(x => postLine(x)) : h`<p class="none">No hay nada nuevo de nadie.</p>`, 'bandeja', inbox.length)}</div>
  <div class="stage"><div class="well" data-well></div><div id="speech"></div>
    ${askBox('ask0')}
    ${timers.length + alarms.length > 0 && h`<div class="chips timers">${alarms.map(x => h`<span class="chip">${i('bell')}${x.time} <span>${[x.repeat ? { dia: 'cada día', laborables: 'de lunes a viernes', semana: `cada ${WD[day(x.date).getDay()]}`, mes: 'cada mes' }[x.repeat] : sayDay(x.date), x.label].filter(Boolean).join(', ')}</span><button data-act="del" data-col="alarms" data-id="${x.id}" aria-label="Quitar la alarma">${i('x')}</button></span>`)}${timers.map(x => h`<span class="chip">${i('clock')}${x.label || 'Temporizador'} <span data-end="${x.end}"></span><button data-act="del" data-col="timers" data-id="${x.id}" aria-label="Quitar">${i('x')}</button></span>`)}</div>`}</div>
  <div class="side right">
    ${card('todo', 'Tareas', h`${ts.length + some.length ? h`<ul>${ts.map(x => taskLine(x))}${some.map(x => taskLine(x))}</ul>` : h`<p class="none">No queda nada pendiente.</p>`}${habits.length > 0 && h`<h3>Hábitos</h3><div class="chips">${habits.map(x => { const on = did(x.id, date); return h`<button class="chip ${on && 'on'}" data-act="habit" data-id="${x.id}" data-day="${date}" aria-pressed="${on ? 'true' : 'false'}">${on && i('ok')}${x.name}</button>`; })}</div>`}`, 'tareas', ts.length)}
    ${card('buy', 'Compra', buy.length ? h`<div class="chips">${buy.slice(0, 9).map(b => h`<button class="chip" data-act="bought" data-id="${b.id}" title="Tachar">${b.text}${b.qty > 1 && ` ×${b.qty}`}</button>`)}${buy.length > 9 && h`<span class="chip">y ${buy.length - 9} más</span>`}</div>` : h`<p class="none">La lista está vacía.</p>`, 'compra', buy.length)}
    ${S.devices.length > 1 && card('gear', 'Dispositivos', S.devices.map(x => { const s = S.stats[x.id] || {}, gpu = s.gpu, v = gpu ? s.gpuUse : s.cpu != null ? s.cpu : s.battery; return h`<div class="unit"><span><span class="light ${x.online && 'on'}"></span>${x.name}</span><span class="sub">${!x.online ? x.seen ? `Visto ${ago(x.seen)}` : 'Sin conexión' : gpu ? `Gráfica ${Math.round(s.gpuUse)} %, ${Math.round(s.gpuTemp)}°` : s.cpu != null ? `Procesador ${Math.round(s.cpu)} %` : s.battery != null ? `Batería ${Math.round(s.battery)} %` : 'Conectado'}</span>${v != null && x.online && h`<i style="--p:${v}%"></i>`}</div>`; }).concat(nightButton()), 'equipo')}</div></div>`;
}

function weatherSheet() {
  const w = S.weather; if (!w || !w.days) return;
  const now = iso(new Date()) + 'T' + hm().slice(0, 2);
  const hours = (w.hours || []).filter(x => x.t >= now).slice(0, 12);
  sheet(h`<h2>${w.place}</h2><div style="display:flex;gap:4px;overflow:auto;padding-bottom:6px">${hours.map(x => h`<div style="flex:0 0 58px;display:grid;justify-items:center;gap:5px"><span class="sub">${x.t.slice(11, 16)}</span>${i(skyIcon(x.code))}<b>${Math.round(x.temp)}°</b><span class="sub">${x.rain >= 20 ? x.rain + ' %' : ''}</span></div>`)}</div>
  <ul>${w.days.map(x => h`<li class="line" style="grid-template-columns:96px 26px minmax(0,1fr) auto"><b>${cap(sayDay(x.date)).split(' de ')[0]}</b>${i(skyIcon(x.code))}<span>${cap(x.text)}${x.rain >= 20 && h` <span class="sub">${x.rain} %</span>`}</span><span>${Math.round(x.min)}° a <b>${Math.round(x.max)}°</b></span></li>`)}</ul><p class="sub">Previsión de Open-Meteo.</p>`);
}

// ---- inbox ----

let inboxFilter = 'personas';
const openThread = () => threads().find(t => t.id === S.arg);

function bandeja() {
  const all = threads(), sel = openThread(), apps = [...new Set(all.map(t => t.app))].filter(a => a !== 'mail');
  const kinds = [['personas', 'Importantes'], ['mail', 'Correo'], ...apps.map(a => [a, APPS[a] || cap(a)]), ['bulk', 'Automáticos']];
  const shown = all.filter(t => inboxFilter === 'personas' ? !t.bulk : inboxFilter === 'bulk' ? t.bulk : t.app === inboxFilter && !t.bulk);
  const none = !list('accounts').length && inboxFilter !== 'bulk' && apps.length === 0;
  return h`${top('Bandeja', h`<button class="btn" data-act="mail-fetch">${i('repeat')}Mirar ahora</button>`, list('accounts').length > 0 && h`<button class="btn main" data-act="compose">${i('edit')}Escribir</button>`)}
  ${Object.entries(S.mail).map(([id, m]) => h`<p class="trouble" style="margin-bottom:12px">${((S.cols.accounts || {})[id] || {}).addr}: ${m}</p>`)}
  <div class="chips" style="margin-bottom:16px" role="group" aria-label="Qué ver">${kinds.map(([k, t]) => h`<button class="chip ${k === inboxFilter && 'on'}" data-act="inbox-filter" data-id="${k}">${t}</button>`)}</div>
  <div class="inbox ${sel && 'open'}"><div class="card">${shown.length ? shown.slice(0, 120).map(t => postLine(t, sel && sel.id === t.id)) : none ? h`<p class="none">Añade tu correo en Ajustes. Los mensajes de WhatsApp y otras apps llegan desde el móvil con Milop instalado.</p><button class="btn main" data-act="go" data-id="ajustes" data-arg="correo">Añadir correo</button>` : h`<p class="none">Aquí no hay nada.</p>`}${inboxFilter === 'bulk' && shown.length > 0 && h`<p class="sub" style="padding:10px 12px 4px">Correos automáticos de empresas que no parecen importantes. No avisan ni salen en los widgets.</p>`}</div>
  <div class="read card">${sel ? (sel.mail ? mailPane(sel.mail) : chatPane(sel)) : h`<p class="none">Elige un correo o una conversación.</p>`}</div></div>`;
}
const WHY = { seguridad: 'un aviso de seguridad', pago: 'un pago o una factura', entrega: 'un pedido', cita: 'una cita, una reserva o un viaje', tramite: 'un trámite', plazo: 'algo con plazo', devuelto: 'un correo tuyo que no ha llegado' };
function mailPane(m) {
  return h`<div class="row"><button class="icon" data-act="thread" data-id="" aria-label="Volver">${i('back')}</button><span class="grow"></span>
    <button class="icon" data-act="mail-task" data-id="${m.id}" title="Crear una tarea" aria-label="Crear una tarea">${i('tareas')}</button><button class="icon" data-act="mail-mark" data-id="${m.id}" data-what="unread" title="Dejar sin leer" aria-label="Dejar sin leer">${i('mail')}</button><button class="icon" data-act="mail-mark" data-id="${m.id}" data-what="archive" title="Archivar" aria-label="Archivar">${i('box')}</button><button class="icon" data-act="mail-mark" data-id="${m.id}" data-what="trash" title="A la papelera" aria-label="A la papelera">${i('trash')}</button></div>
    <h2 style="margin-top:10px">${m.subject}</h2><p class="sub">${m.fromName ? h`<b>${m.fromName}</b> (${m.from})` : m.from}, ${sayDay(iso(new Date(m.ts)))} a las ${hm(new Date(m.ts))}</p>
    ${m.files && h`<p class="sub">Lleva adjunto: ${m.files.join(', ')}. Ábrelo desde tu programa de correo.</p>`}
    <p class="sub sift">${m.bulk ? (m.auto ? 'Es automático y no parece importante, así que lo he apartado.' : 'Apartado, como pediste.') : m.auto ? `Es automático. ${WHY[m.why] ? `Te lo enseño porque parece ${WHY[m.why]}.` : 'Te lo enseño, como pediste.'}` : ''} <button class="btn bare" data-act="mail-sender" data-id="${m.id}" data-what="${m.bulk ? 'show' : 'hide'}">${m.bulk ? 'Mostrar siempre los de esta dirección' : 'No mostrar más los de esta dirección'}</button></p>
    <div class="body">${m.text || 'El correo no tiene texto.'}</div>
    <form class="form" data-form="mail-reply" data-id="${m.id}"><textarea id="reply-${m.id}" name="text" placeholder="Responder, o una idea para que la redacte Milop"></textarea><div class="row"><button class="btn main">${i('send')}Enviar respuesta</button><button type="button" class="btn" data-act="draft" data-id="${m.id}">${i('bulb')}Redactar con la IA</button></div></form>`;
}
function chatPane(t) {
  const msgs = t.msgs.sort((a, b) => a.ts - b.ts).slice(-80), key = (msgs.filter(m => m.key).pop() || {}).key || '';
  return h`<div class="row"><button class="icon" data-act="thread" data-id="" aria-label="Volver">${i('back')}</button><h2 class="grow">${t.chat}</h2><span class="sub">${APPS[t.app] || t.app}</span><button class="icon" data-act="chat-drop" data-app="${t.app}" data-chat="${t.chat}" title="Borrar la conversación" aria-label="Borrar la conversación">${i('trash')}</button></div>
    <div class="says" id="says">${msgs.map(m => h`<div class="say ${m.out && 'me'}">${!m.out && m.from && m.from !== t.chat && h`<small>${m.from}</small>`}${m.text}<small>${ago(m.ts)}${iso(new Date(m.ts)) !== today() && ' ' + hm(new Date(m.ts))}</small></div>`)}</div>
    <form class="quick" data-form="chat-reply" data-app="${t.app}" data-chat="${t.chat}" data-key="${key}"><input type="text" id="reply-chat" name="text" placeholder="Mensaje" autocomplete="off"><button class="btn main" aria-label="Enviar">${i('send')}</button></form>`;
}

// ---- agenda ----

let mode = innerWidth > 760 ? 'semana' : 'mes', cursor = today();

let shown0 = '';
function agenda() {
  if (S.arg !== shown0) { shown0 = S.arg; if (S.arg) cursor = S.arg; } // come from a widget or a search to a given day
  const c = day(cursor), sel = S.arg || cursor;
  const monday = s => plus(s, -((day(s).getDay() + 6) % 7));
  const a = day(monday(cursor)), b = day(plus(monday(cursor), 6));
  const title = mode === 'mes' ? `${cap(MO[c.getMonth()])} ${c.getFullYear()}` : a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} de ${MO[a.getMonth()]}` : `${a.getDate()} de ${MO[a.getMonth()]} a ${b.getDate()} de ${MO[b.getMonth()]}`;
  return h`${top(title, h`<div class="row"><button class="icon" data-act="cal-move" data-n="-1" aria-label="Antes">${i('back')}</button><button class="btn" data-act="cal-today">Hoy</button><button class="icon" data-act="cal-move" data-n="1" aria-label="Después">${i('next')}</button>
    <span class="chips"><button class="chip ${mode === 'semana' && 'on'}" data-act="cal-mode" data-id="semana">Semana</button><button class="chip ${mode === 'mes' && 'on'}" data-act="cal-mode" data-id="mes">Mes</button></span></div>`)}
  <div class="agenda"><div class="card">${mode === 'mes' ? month(c, sel) : week(monday(cursor))}</div>
  <section class="card"><h2>${cap(sayDay(sel))}</h2><ul>${eventsOn(sel).map(eventLine)}${openTasks().filter(t => t.date === sel).map(t => taskLine(t))}</ul>
  ${!eventsOn(sel).length && !openTasks().some(t => t.date === sel) && h`<p class="none">Nada apuntado.</p>`}${quick('event', 'Comida a las 2 y media', h`data-date="${sel}"`)}<button class="btn bare" data-act="event-new" data-id="${sel}">Añadir con detalle</button></section></div>`;
}
function month(c, sel) {
  const first = new Date(c.getFullYear(), c.getMonth(), 1, 12), from = plus(iso(first), -((first.getDay() + 6) % 7)), cells = [];
  const weeks = Math.ceil(((first.getDay() + 6) % 7 + new Date(c.getFullYear(), c.getMonth() + 1, 0).getDate()) / 7);
  for (let k = 0; k < weeks * 7; k++) {
    const s = plus(from, k), ev = eventsOn(s), ts = openTasks().filter(t => t.date === s), n = ev.length + ts.length;
    cells.push(h`<button class="cell ${day(s).getMonth() !== c.getMonth() && 'out'} ${s === today() && 'now'} ${s === sel && 'on'}" data-act="cal-day" data-id="${s}" aria-label="${cap(sayDay(s))}, ${n} cosas"><span class="n">${day(s).getDate()}</span><span class="dots">${[...ev.map(e => h`<span class="e" style="--c:${color(e.color)}">${e.start && e.start + ' '}${e.title}</span>`), ...ts.map(t => h`<span class="e t">${t.text}</span>`)].slice(0, n > 4 ? 3 : 4)}</span>${n > 4 && h`<span class="more">${n - 3} más</span>`}</button>`);
  }
  return h`<div class="month">${[1, 2, 3, 4, 5, 6, 0].map(d => h`<span class="wd">${cap(WD[d].slice(0, 3))}</span>`)}${cells}</div>`;
}
function week(mon) {
  const days = [...Array(7)].map((_, k) => plus(mon, k)), from = 7, H = 46;
  const early = Math.min(from, ...days.flatMap(d => eventsOn(d).filter(e => e.start && !e.endDate).map(e => Math.floor(mins(e.start) / 60))));
  return h`<div class="weekbox" id="weekbox"><div class="week"><span class="d"></span>${days.map(d => h`<button class="d ${d === today() && 'now'}" data-act="cal-day" data-id="${d}">${WD[day(d).getDay()].slice(0, 3)}<b>${day(d).getDate()}</b></button>`)}
    <span></span>${days.map(d => h`<div class="all">${eventsOn(d).filter(e => !e.start || e.endDate).map(e => h`<button data-act="event" data-id="${e.id}" style="--c:${color(e.color)}">${e.title}</button>`)}</div>`)}
    <div>${[...Array(24 - early)].map((_, k) => h`<div class="h" style="height:${H}px">${k ? `${early + k}:00` : ''}</div>`)}</div>
    ${days.map(d => {
      const ev = eventsOn(d).filter(e => e.start && !e.endDate).map(e => ({ e, a: mins(e.start), b: Math.max(mins(e.start) + 30, e.end ? mins(e.end) : 0) }));
      const lanes = []; ev.forEach(x => { let l = lanes.findIndex(end => end <= x.a); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = x.b; x.l = l; });
      return h`<div class="col" style="height:${(24 - early) * H}px">${ev.map(x => h`<button class="ev" data-act="event" data-id="${x.e.id}" style="--c:${color(x.e.color)};top:${(x.a / 60 - early) * H}px;height:${(x.b - x.a) / 60 * H - 2}px;left:calc(${x.l / lanes.length * 100}% + 3px);right:calc(${(1 - (x.l + 1) / lanes.length) * 100}% + 3px)"><b>${x.e.title}</b> ${x.e.start}</button>`)}${d === today() && mins(hm()) / 60 > early && h`<div class="tide" style="top:${(mins(hm()) / 60 - early) * H}px"></div>`}</div>`;
    })}</div></div>`;
}

function eventSheet(e, date) {
  const n = !e; e = e || { title: '', date, start: '', end: '', place: '', repeat: '', src: 'milop' };
  if (e.src !== 'milop') return sheet(h`<h2>${e.title}</h2><p>${cap(sayDay(e.date))}${e.endDate && ' a ' + sayDay(e.endDate)}${e.start && `, de ${e.start} a ${e.end}`}</p>${e.place && h`<p>${e.place}</p>`}<p class="sub">Viene de ${e.cal || 'otro calendario'}. Los cambios se hacen allí.</p><footer>${e.src === 'movil' && h`<button class="btn warn left" data-act="del" data-col="events" data-id="${e.id}">Borrar del móvil</button>`}<button class="btn" data-act="close">Cerrar</button></footer>`);
  sheet(h`<h2>${n ? 'Nueva cita' : 'Cita'}</h2><form class="form" data-form="event" data-id="${e.id || ''}"><label class="f">Qué<input type="text" name="title" value="${e.title}" required ${n && h`autofocus`}></label>
    <div class="two"><label class="f">Día<input type="date" name="date" value="${e.date}" required></label><label class="f">Se repite<select name="repeat">${Object.entries(REPEATS).map(([k, t]) => h`<option value="${k}" ${k === (e.repeat || '') && h`selected`}>${t}</option>`)}</select></label></div>
    <div class="two"><label class="f">Empieza<input type="time" name="start" value="${e.start}"></label><label class="f">Acaba<input type="time" name="end" value="${e.end}"></label></div>
    <label class="f">Dónde<input type="text" name="place" value="${e.place || ''}"></label>
    <footer>${!n && h`<button type="button" class="btn warn left" data-act="del" data-col="events" data-id="${e.id}">Borrar</button>`}<button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`);
}

// ---- tasks ----

function tareas() {
  const ts = openTasks(), t = today();
  const groups = [['Se quedó atrás', ts.filter(x => x.date && x.date < t)], ['Hoy', ts.filter(x => x.date === t)], ['Más adelante', ts.filter(x => x.date > t)], ['Sin fecha', ts.filter(x => !x.date).sort((a, b) => (b.prio ? 1 : 0) - (a.prio ? 1 : 0))]];
  const done = list('tasks', x => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 25);
  return h`${top('Tareas')}<div class="slim">${quick('task', 'Llamar al dentista mañana a las 9')}</div>
    <div class="board">${groups.filter(g => g[1].length).map(([n, l]) => h`<section class="card"><h2>${n}<span class="n">${l.length}</span></h2><ul>${l.map(x => taskLine(x, true))}</ul></section>`)}</div>
    ${!ts.length && h`<p class="none">No queda nada pendiente. Escribe arriba con tus palabras: si pones un día o una hora, te aviso.</p>`}
    ${done.length > 0 && h`<details class="card slim"><summary>Hechas (${done.length})</summary><ul>${done.map(x => taskLine(x))}</ul></details>`}`;
}
function taskSheet(t) {
  sheet(h`<h2>Tarea</h2><form class="form" data-form="task" data-id="${t.id}"><label class="f">Qué<input type="text" name="text" value="${t.text}" required></label>
    <div class="two"><label class="f">Día<input type="date" name="date" value="${t.date || ''}"></label><label class="f">Hora del aviso<input type="time" name="time" value="${t.time || ''}"></label></div>
    <div class="two"><label class="f">Se repite<select name="repeat">${Object.entries(REPEATS).map(([k, n]) => h`<option value="${k}" ${k === (t.repeat || '') && h`selected`}>${n}</option>`)}</select></label><label class="f">Importancia<select name="prio"><option value="">Normal</option><option value="1" ${t.prio && h`selected`}>Importante</option></select></label></div>
    <label class="f">Notas<textarea name="notes">${t.notes || ''}</textarea></label>
    <footer><button type="button" class="btn warn left" data-act="del" data-col="tasks" data-id="${t.id}">Borrar</button><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`);
}

// ---- shopping ----

function compra() {
  const l = list('buy', b => !b.done).sort((a, b) => a.added - b.added), old = list('buy', b => b.done).sort((a, b) => (b.last || '').localeCompare(a.last || '')).slice(0, 30);
  return h`${top('Compra', l.length > 0 && h`<button class="btn main" data-act="cart">${i('compra')}Hacer la compra</button>`)}<div class="slim">${quick('buy', 'Leche, pan y huevos')}</div><div class="slim card">
    <ul>${l.map(b => h`<li class="line nt"><button class="tick" data-act="bought" data-id="${b.id}" aria-label="Comprado: ${b.text}">${i('ok')}</button><button class="t" data-act="buy" data-id="${b.id}"><b>${b.text}${b.qty > 1 && ` ×${b.qty}`}</b><small>${[b.shop, b.link ? 'con enlace' : '', b.every ? `cada ${b.every} días` : '', b.price ? `última vez ${euros(b.price)}` : ''].filter(Boolean).join(', ')}</small></button><button class="icon" data-act="cart" data-id="${b.id}" title="Comprar solo esto" aria-label="Comprar ${b.text}">${i('link')}</button></li>`)}</ul>
    ${!l.length && h`<p class="none">La lista está vacía. También puedes decir «añade leche a la compra» en el móvil o a Alexa.</p>`}
    </div>${old.length > 0 && h`<section class="card slim"><h2>Volver a comprar</h2><div class="chips">${old.map(b => h`<button class="chip" data-act="rebuy" data-id="${b.id}">${i('plus')}${b.text}</button>`)}</div></section>`}`;
}
function buySheet(b) {
  sheet(h`<h2>${b.text}</h2><form class="form" data-form="buy" data-id="${b.id}"><div class="two"><label class="f">Nombre<input type="text" name="text" value="${b.text}" required></label><label class="f">Cantidad<input type="number" name="qty" min="1" max="99" value="${b.qty || 1}"></label></div>
    <label class="f">Enlace del producto<small>Cópialo de la tienda. Con los de Amazon, Milop llena la cesta de una vez.</small><input type="text" name="link" value="${b.link || ''}" placeholder="https://"></label>
    <div class="two"><label class="f">Tienda<select name="shop"><option value="">La que sea</option>${S.shops.map(s => h`<option ${s.name === b.shop && h`selected`}>${s.name}</option>`)}</select></label><label class="f">Volver a comprar<select name="every">${[[0, 'Cuando yo lo diga'], [7, 'Cada semana'], [14, 'Cada dos semanas'], [30, 'Cada mes'], [60, 'Cada dos meses'], [90, 'Cada tres meses']].map(([v, t]) => h`<option value="${v}" ${v === (b.every || 0) && h`selected`}>${t}</option>`)}</select></label></div>
    <footer><button type="button" class="btn warn left" data-act="del" data-col="buy" data-id="${b.id}">Borrar</button><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`);
}
async function cartSheet(id) {
  const r = await run(() => api('cart', { ids: id ? [id] : [] })); if (!r) return;
  sheet(h`<h2>Hacer la compra</h2><p class="sub">Se abre cada tienda con lo tuyo, en tu navegador y con tu cuenta. El pago lo confirmas tú allí.</p><div class="form">${r.links.map(l => h`<button class="btn" style="justify-content:flex-start;white-space:normal;text-align:left;padding:10px 16px" data-act="open" data-id="${l.url}">${i('link')}${l.label}</button>`)}</div>
    <footer><button class="btn" data-act="close">Cerrar</button></footer>`);
}

// ---- notes, habits, spending ----

const PAPERS = ['#ffe3a3', '#cfe6f2', '#d4ecd9', '#f8d3ca', '#e4dcf3', '#eef2f5'];
function notas() {
  const l = list('notes').sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.created || 0) - (a.created || 0));
  return h`${top('Notas', h`<button class="btn main" data-act="note" data-id="">${i('plus')}Nota nueva</button>`)}${l.length ? h`<div class="notes">${l.map(n => h`<button class="note" style="--n:${/^#[0-9a-f]{6}$/i.test(n.color || '') ? n.color : PAPERS[0]}" data-act="note" data-id="${n.id}">${n.title && h`<b>${n.title}</b>`}${n.text}</button>`)}</div>` : h`<p class="none">Apunta aquí lo que no quieras olvidar, o di «apunta que…».</p>`}`;
}
function noteSheet(n) {
  const c = n.color || PAPERS[0];
  sheet(h`<h2>Nota</h2><form class="form" data-form="note" data-id="${n.id || ''}"><input type="text" name="title" value="${n.title || ''}" placeholder="Título (si quieres)" aria-label="Título"><textarea name="text" rows="8" aria-label="Texto" autofocus>${n.text || ''}</textarea>
    <div class="row" role="radiogroup" aria-label="Color">${PAPERS.map(p => h`<label style="display:block;width:34px;height:34px;border-radius:50%;background:${p};cursor:pointer;box-shadow:0 0 0 1px var(--line)"><input type="radio" name="color" value="${p}" ${p === c && h`checked`} style="margin:10px" aria-label="Color"></label>`)}<label class="row" style="margin-left:auto"><input type="checkbox" name="pin" ${n.pin && h`checked`}>Arriba del todo</label></div>
    <footer>${n.id && h`<button type="button" class="btn warn left" data-act="del" data-col="notes" data-id="${n.id}">Borrar</button>`}<button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`);
}
const did = (id, d) => ((S.cols.habitlog || {})[id + '~' + d] || {}).done;
function streak(id) { let n = 0, d = today(); if (!did(id, d)) d = plus(d, -1); while (did(id, d)) { n++; d = plus(d, -1); } return n; }
function habitos() {
  const l = list('habits').sort((a, b) => (a.created || 0) - (b.created || 0)), days = [...Array(7)].map((_, k) => plus(today(), k - 6));
  return h`${top('Hábitos')}<div class="habits card">${l.length > 0 && h`<div class="habit"><span></span>${days.map(d => h`<span class="hd ${d === today() && 'now'}">${WD[day(d).getDay()].slice(0, 1).toUpperCase()}<br>${day(d).getDate()}</span>`)}<span class="streak">Seguidos</span></div>`}
    ${l.map(x => h`<div class="habit"><button data-act="habit-edit" data-id="${x.id}"><b>${x.name}</b></button>${days.map(d => h`<button class="tick ${did(x.id, d) && 'on'}" data-act="habit" data-id="${x.id}" data-day="${d}" aria-label="${x.name}, ${sayDay(d)}">${i('ok')}</button>`)}<span class="streak">${streak(x.id) || 'ninguno'}${streak(x.id) === 1 ? ' día' : streak(x.id) ? ' días' : ''}</span></div>`)}
    <form class="quick" data-form="habit"><input type="text" id="q-habit" name="name" placeholder="Leer 20 minutos" aria-label="Hábito nuevo" autocomplete="off"><button class="btn main">${i('plus')}Añadir</button></form></div>`;
}
let spendMonth = today().slice(0, 7);
function gastos() {
  const l = list('money', m => (m.date || '').startsWith(spendMonth)).sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0)), by = {};
  let total = 0; l.forEach(m => { total += m.amount; by[m.cat] = (by[m.cat] || 0) + m.amount; });
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]), max = cats.length ? cats[0][1] : 1, d = day(spendMonth + '-01');
  return h`${top(`Gastos de ${MO[d.getMonth()]}`, h`<div class="row"><button class="icon" data-act="spend-move" data-n="-1" aria-label="Mes anterior">${i('back')}</button><button class="icon" data-act="spend-move" data-n="1" aria-label="Mes siguiente">${i('next')}</button></div>`)}
    <div class="spend"><section class="card"><p class="total">${euros(total)}</p>${cats.length > 0 && h`<div class="bars">${cats.map(([c, v]) => h`<div class="bar" title="${c}: ${euros(v)}, ${Math.round(v / total * 100)} % del mes"><span>${c}</span><span><span class="r" style="display:block;width:${(v / max * 100).toFixed(1)}%"></span></span><span class="v">${euros(v)}</span></div>`)}</div>`}</section>
    <section class="card">${quick('spend', '12,50 en gasolina')}<ul style="margin-top:14px">${l.map(m => h`<li class="line" style="grid-template-columns:76px minmax(0,1fr) auto auto"><span class="sub">${day(m.date).getDate()} ${MO[day(m.date).getMonth()].slice(0, 3)}</span><span class="t"><b>${m.text}</b><small>${m.cat}</small></span><b>${euros(m.amount)}</b><button class="icon" data-act="del" data-col="money" data-id="${m.id}" aria-label="Borrar">${i('trash')}</button></li>`)}</ul>${!l.length && h`<p class="none">Este mes no hay gastos apuntados.</p>`}</section></div>`;
}

// ---- devices ----

// The screens and the lights of all the computers: a button to turn them off and another to turn them on. Both are
// always there, as what is off may not have been turned off by Milop.
const pcsOn = () => S.devices.filter(d => d.kind === 'pc' && (d.online || d.here));
const nightButton = () => pcsOn().length > 0 && h`<div class="night" role="group" aria-label="Pantallas y luces de los ordenadores"><b>Pantallas y luces</b>${[['dark', 'Apagar'], ['bright', 'Encender']].map(([a, t]) => h`<button class="btn" data-act="control" data-id="*" data-do="${a}" aria-label="${t} pantallas y luces">${i(a)}${t}</button>`)}</div>`;

const gb = m => (m / 1024).toLocaleString('es-ES', { maximumFractionDigits: m < 10240 ? 1 : 0 });
const meter = (name, p, text, hot) => h`<div class="meter ${hot && 'hot'}"><div><span>${name}</span><b>${text}</b></div><i style="--p:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const size = n => n < 995e6 ? `${Math.round(n / 1e6)} MB` : `${(n / 1e9).toLocaleString('es-ES', { maximumFractionDigits: 1 })} GB`;
const lasts = s => s > 5400 ? `Quedan unas ${Math.round(s / 3600)} horas. ` : s > 90 ? `Quedan unos ${Math.round(s / 60)} minutos. ` : s > 0 ? 'Queda alrededor de un minuto. ' : '';
// How a download goes: what comes, how long it will take, what it is at once it is here, and why it waits if it does.
const coming = (p, stop) => h`<div>${p.open >= 0 ? meter(`${p.name}: ${p.doing.toLowerCase()}`, p.open, `${p.open} %`) : meter(p.name, p.total ? 100 * p.got / p.total : 0, p.total ? `${size(p.got)} de ${size(p.total)}` : '')}</div>
  ${p.doing && !(p.open >= 0) && h`<p class="trouble" role="status">${p.doing}</p>`}<p class="sub">${lasts(p.secs)}Puedes seguir usando Milop. Si se corta o lo cierras, sigue por donde iba.</p><div class="row">${stop}</div>`;
function equipo() {
  const others = S.devices.length > 1;
  return h`${top('Dispositivos', h`${nightButton()}<button class="btn" data-act="join">Tengo un código</button><button class="btn main" data-act="pair">${i('plus')}Conectar otro</button>`)}
  ${!others && h`<p class="none" style="margin-bottom:18px">Instala Milop en tus otros ordenadores y en el móvil y conéctalos aquí. Lo que hagas en uno aparece en todos, sin pasar por ningún servidor.</p>`}
  <div class="ships">${[...S.devices].sort((a, b) => (b.here ? 1 : 0) - (a.here ? 1 : 0) || a.name.localeCompare(b.name)).map(d => {
    const s = S.stats[d.id] || {}, pc = d.kind === 'pc';
    return h`<section class="ship card"><header>${i(pc ? 'pc' : 'phone')}<h2 class="grow">${d.name}</h2><span class="row sub"><span class="light ${d.online && 'on'}"></span>${d.here ? 'Este dispositivo' : d.online ? 'Conectado' : d.seen ? `Visto ${ago(d.seen)}` : 'Sin conexión'}</span><button class="icon" data-act="device" data-id="${d.id}" aria-label="Cambiar ${d.name}">${i('edit')}</button></header>
      ${s.cpu != null && h`<div class="meters">${meter('Procesador', s.cpu, Math.round(s.cpu) + ' %', s.cpu > 92)}${s.memTotal > 0 && meter('Memoria', 100 * s.memUsed / s.memTotal, `${gb(s.memUsed)} de ${gb(s.memTotal)} GB`, s.memUsed / s.memTotal > .92)}${s.gpu && [meter(s.gpu.replace(/NVIDIA |GeForce /g, ''), s.gpuUse, `${Math.round(s.gpuUse)} %, ${Math.round(s.gpuTemp)} °C`, s.gpuTemp > 85), meter('Memoria gráfica', 100 * s.vramUsed / s.vramTotal, `${gb(s.vramUsed)} de ${gb(s.vramTotal)} GB`)]}${s.diskTotal > 0 && meter('Disco', 100 - 100 * s.diskFree / s.diskTotal, `${gb(s.diskFree)} GB libres`, s.diskFree / s.diskTotal < .05)}${s.battery != null && meter('Batería', s.battery, Math.round(s.battery) + ' %', s.battery < 15)}</div>`}
      <div class="chips">${pc && d.online && [['dark', 'Apagar pantallas y luces', 'dark'], ['bright', 'Encender pantallas y luces', 'bright'], ['lock', 'Bloquear', 'lock'], ['sleep', 'Suspender', 'moon'], ['voldown', 'Bajar volumen', 'vol'], ['volup', 'Subir volumen', 'vol'], ['mute', 'Silenciar', 'mute'], ['play', 'Reproducir o parar', 'play'], ['shutdown', 'Apagar', 'power']].map(([a, t, ic]) => h`<button class="chip" data-act="control" data-id="${d.id}" data-do="${a}">${i(ic)}${t}</button>`)}
      ${pc && !d.online && !d.here && h`<button class="chip" data-act="control" data-id="${d.id}" data-do="wake">${i('power')}Encender</button>`}${!pc && !d.here && d.online && h`<button class="chip" data-act="control" data-id="${d.id}" data-do="ring">${i('vol')}Hacer sonar</button>`}${!d.here && d.online && h`<button class="chip" data-act="clip" data-id="${d.id}">${i('send')}Enviar texto o enlace</button>`}</div></section>`;
  })}</div>
  <div id="ia" style="margin-top:34px">${brainPanel()}</div>`;
}

const PRIVATE = h`<details class="sub"><summary>¿No se encuentran?</summary><p>Windows cierra el paso en las redes que tiene por públicas. En cada ordenador: Configuración, «Red e Internet», las propiedades de tu wifi (o «Ethernet», si va por cable), y elige «Red privada». Hazlo solo en la de tu casa. Si Windows pregunta por Milop, permítelo en redes privadas.</p></details>`;
const MODELS = [['qwen3.5:2b', 'Ligera', 'Para ordenadores sin tarjeta gráfica. Entiende órdenes, se equivoca más.', 1.900, 0], ['qwen3.5:4b', 'Media', 'Buena con 6 GB de memoria gráfica.', 3.400, 5], ['qwen3.5:9b', 'Buena', 'La recomendada con 8 a 12 GB de memoria gráfica.', 6.600, 8], ['qwen3.5:27b', 'Grande', 'Con 24 GB de memoria gráfica.', 17, 22]];
let eyesToo = true, choosing = false;
document.addEventListener('change', e => { if ('iaEyes' in e.target.dataset) { eyesToo = e.target.checked; S.redraw(); } });
// The model Milop brings itself: which one suits this device, how the download goes, and that it can be taken away.
function brainPanel() {
  const m = S.model, e = m.engine || {}, phone = S.kind === 'movil', here = phone ? 'este móvil' : 'este ordenador', p = e.pull;
  if (!e.can) return m.ollama || !phone ? ollamaPanel() : '';
  const mine = (e.kinds || []).find(k => k.id === e.kind), on = e.on && m.model, other = (S.devices.find(d => d.online && d.model && !d.here) || {}).name;
  const kinds = () => h`<ul>${[...e.kinds].sort((a, b) => !!b.best - !!a.best).map(k => h`<li class="line" style="grid-template-columns:minmax(0,1fr) auto"><span class="t"><b>${{ grande: 'Grande', media: 'Media', ligera: 'Ligera' }[k.id]}${k.best && h` <span class="sub">(la mejor para ${here})</span>`}</b><small>${k.why}${k.slow && !k.best && ` En ${here} irá despacio.`} ${k.name}</small></span>${on && k.id === e.kind && (k.eyes === 0 || !eyesToo) ? h`<span class="sub">En uso</span>` : h`<button class="btn ${k.best && !on && 'main'}" data-act="ia-get" data-id="${k.id}">${k.left + (eyesToo ? k.eyes : 0) > 0 ? `${k.begun ? 'Seguir, faltan' : 'Descargar'} ${size(k.left + (eyesToo ? k.eyes : 0))}` : 'Usar'}</button>`}</li>`)}</ul>
    <label class="row sw0"><input type="checkbox" data-ia-eyes ${eyesToo && h`checked`}><span class="grow"><b>Que también entienda fotos</b><small>Para preguntarle por una foto, un ticket o un documento.</small></span></label>`;
  return h`<section class="ship card"><header>${i('bulb')}<h2 class="grow">IA de ${here}</h2><span class="row sub"><span class="light ${on && 'on'}"></span>${on ? `${m.model}${e.state === 'arrancando' ? ', arrancando' : ''}` : p && !p.error ? 'Descargando' : 'Sin descargar'}</span></header>
    ${e.error && h`<p class="trouble">${e.error}</p>`}${e.fix && h`<div class="row"><button class="btn main" data-act="ia" data-do="fix">Instalar lo que falta</button></div>`}
    ${p && (p.error ? h`<p class="trouble">No se ha descargado. ${cap(p.error)}.</p>` : coming(p, h`${/datos móviles/.test(p.doing) && h`<button class="btn main" data-act="ia" data-do="paid">Bajarla con datos</button>`}<button class="btn" data-act="ia" data-do="halt">Parar</button>`))}
    ${!(p && !p.error) && (on ? h`<p>${mine && mine.name === m.model ? `Funciona dentro de ${here}, sin internet y sin mandar nada fuera.` : 'La mueve Ollama.'}${e.sees && ' Entiende fotos.'} Se apaga sola cuando no la usas, para dejar libre la memoria.${phone && other && ` Con ${other} encendido contesta él, que es más rápido.`}</p>${choosing && kinds()}<div class="row"><button class="btn" data-act="ia-choose">${choosing ? 'Cerrar' : 'Cambiar de tamaño'}</button><button class="btn warn" data-act="ia-drop">Quitar la IA</button></div>`
      : h`<p>Con ella puedes preguntarle lo que quieras con tus palabras, pedirle que redacte y hacer encargos en la web. ${phone ? `Entiende aunque tus ordenadores estén apagados. Gasta batería mientras contesta${other ? `, y con ${other} encendido contesta él` : ''}.` : 'Funciona aquí mismo, es gratis y no manda nada fuera.'} Se descarga una sola vez.</p>${!e.best && h`<p class="trouble">${phone ? 'Este móvil tiene poca memoria para llevarla dentro. Usa la de un ordenador: con él encendido, el móvil la aprovecha.' : 'Este ordenador tiene poca memoria: irá despacio.'}</p>`}${(e.best || !phone) && kinds()}`)}</section>
    ${m.ollama && h`<div style="margin-top:14px">${ollamaPanel()}</div>`}`;
}
function ollamaPanel() {
  const m = S.model, v = (S.modelInfo || {}).vram / 2 ** 30 || 0, best = MODELS.filter(x => x[4] <= v + .5).pop() || MODELS[0], p = m.pull;
  return h`<section class="ship card"><header>${i('bulb')}<h2 class="grow">Ollama</h2><span class="row sub"><span class="light ${m.model && 'on'}"></span>${m.model ? `Usando ${m.model}` : m.ollama ? 'Falta elegir un modelo' : 'Sin instalar'}</span></header>
    ${!m.ollama ? h`<p>Con ella puedes preguntar lo que quieras con tus palabras y pedirle que redacte. Funciona en este ordenador, es gratis y no manda nada fuera. La mueve Ollama, un programa libre.</p><div class="row">${S.os === 'windows' && h`<button class="btn main" data-act="ollama">Instalar Ollama</button>`}<button class="btn" data-act="open" data-id="https://ollama.com/download">Ver su página</button><button class="btn bare" data-act="model-look">Ya está instalado</button></div>`
    : h`${p && !p.done && (p.error ? h`<p class="trouble">No se ha descargado ${p.name}: ${p.error}.</p>` : h`<div>${meter(`Descargando ${p.name}`, p.total ? 100 * p.completed / p.total : 0, p.total ? `${(p.completed / 1e9).toFixed(1)} de ${(p.total / 1e9).toFixed(1)} GB` : 'empezando')}</div>`)}
      <ul>${MODELS.map(([n, t, about, size, need]) => { const has = (m.models || []).some(x => x.name === n), on = m.model === n; return h`<li class="line" style="grid-template-columns:minmax(0,1fr) auto"><span class="t"><b>${t}${n === best[0] && v > 0 && h` <span class="sub">(la mejor para tu gráfica de ${Math.round(v)} GB)</span>`}</b><small>${about} ${size.toLocaleString('es-ES')} GB. ${n}</small></span>${on ? h`<span class="sub">En uso</span>` : has ? h`<button class="btn" data-act="model-use" data-id="${n}">Usar</button>` : h`<button class="btn ${n === best[0] && !m.model && 'main'}" data-act="model-pull" data-id="${n}" ${p && !p.done && !p.error && h`disabled`}>Descargar</button>`}</li>`; })}
      ${(m.models || []).filter(x => !MODELS.some(y => y[0] === x.name)).map(x => h`<li class="line" style="grid-template-columns:minmax(0,1fr) auto"><span class="t"><b>${x.name}</b><small>Instalado por ti</small></span>${m.model === x.name ? h`<span class="sub">En uso</span>` : h`<button class="btn" data-act="model-use" data-id="${x.name}">Usar</button>`}</li>`)}</ul>`}</section>`;
}

// ---- settings ----

const swatch = x => x.light ? `linear-gradient(160deg,${x.back[5]},${x.back[3]} 45%,${x.back[1]})` : x.scene === 3 ? `linear-gradient(180deg,${x.back[0]},${x.back[3]} 48%,${x.back[2]} 62%,${x.back[1]} 78%)` : `linear-gradient(160deg,${x.back[0]},${x.back[1]} 40%,${x.back[2]} 65%,${x.back[4]})`;
function ajustes() {
  const me = setting('me'), p = setting('place'), br = setting('briefing'), re = setting('reminders'), nt = setting('notices'), look = THEMES[setting('look').mode] ? setting('look').mode : 'laguna';
  const facts = list('facts').sort((a, b) => b.created - a.created), house = setting('house');
  const acc = list('accounts'), cals = list('calendars'), skill = setting('alexa').skill || '';
  return h`${top('Ajustes')}<div class="settings">
  <section id="s-yo"><h2>Tú</h2><div><form class="form" data-form="me"><div class="two"><label class="f">Cómo te llamas<input type="text" id="me-name" name="name" value="${me.name || ''}"></label><label class="f">Tu ciudad<input type="text" id="me-city" name="city" value="${p.name || ''}"></label></div><label class="f">Lo que debe saber de ti la IA local<small>Por ejemplo, a qué te dedicas o cómo quieres que te hable.</small><textarea id="me-about" name="about">${me.about || ''}</textarea></label><div><button class="btn main">Guardar</button></div></form></div></section>
  <section id="s-memoria"><h2>Lo que recuerda</h2><div><p>Cuéntale lo que quieras que sepa: «recuerda que soy alérgico al marisco», «recuerda que el coche está en la planta 3». No sale de tus dispositivos.</p>${facts.length > 0 && h`<ul>${facts.map(x => h`<li class="line" style="grid-template-columns:minmax(0,1fr) auto"><span class="t"><b>${cap(x.text)}</b></span><button class="icon" data-act="del" data-col="facts" data-id="${x.id}" aria-label="Olvidar: ${x.text}">${i('trash')}</button></li>`)}</ul>`}
    <form class="form" data-form="fact"><div class="row"><input type="text" id="fact-new" name="text" class="grow" placeholder="Soy alérgico al marisco" aria-label="Algo que deba recordar" autocomplete="off"><button class="btn">Añadir</button></div></form></div></section>
  <section id="s-encargos"><h2>Encargos en la web</h2><div><p>Pídele que compre algo, reserve mesa, pida cita o rellene un formulario. Lo hace en una ventana del navegador, aquí mismo, y antes de pagar o confirmar te enseña qué, dónde y cuánto, y espera a que digas que sí.</p>
    <form class="form" data-form="mine"><p class="sub">Tus datos para pedidos y formularios. Milop los escribe cuando una página los pide, y no salen de tus dispositivos para nada más.</p><div class="two"><label class="f">Nombre y apellidos<input type="text" id="my-full" name="full" autocomplete="name" value="${me.full || ''}"></label><label class="f">Teléfono<input type="text" id="my-tel" name="tel" inputmode="tel" autocomplete="tel" value="${me.tel || ''}"></label><label class="f">Correo<input type="text" id="my-mail" name="mail" inputmode="email" autocomplete="email" value="${me.mail || ''}"></label><label class="f">Calle, número y piso<input type="text" id="my-street" name="street" autocomplete="street-address" value="${me.street || ''}"></label><label class="f">Código postal<input type="text" id="my-cp" name="cp" inputmode="numeric" autocomplete="postal-code" value="${me.cp || ''}"></label><label class="f">Localidad<input type="text" id="my-city" name="city" autocomplete="address-level2" value="${me.city || ''}"></label></div><div><button class="btn main">Guardar</button></div></form>
    <h3>Tus cuentas y tu tarjeta</h3><p class="sub">Entra una vez en tus tiendas en la ventana de los encargos y se queda la sesión abierta, como en cualquier navegador. Se paga con la tarjeta que ya tengas guardada en la tienda. Milop no ve ni guarda contraseñas ni tarjetas, y tu banco puede pedirte que apruebes el pago.</p>
    <div class="row"><button class="btn" data-act="shop-open">Entrar en mis tiendas</button></div></div></section>
  <section id="s-aspecto"><h2>Aspecto</h2><div><div class="looks" role="group" aria-label="Aspecto">${Object.entries(THEMES).map(([k, x]) => h`<button data-act="look" data-id="${k}" aria-pressed="${k === look ? 'true' : 'false'}" class="${k === look && 'on'}"><span class="sw" style="background:${swatch(x)}"><i style="background:radial-gradient(circle at 34% 28%,#fff 0 6%,${x.drop[1]} 22%,${x.drop[2]} 48%,${x.drop[3]} 74%,${x.drop[4]})"></i></span><b>${x.name}</b><small>${x.about}</small></button>`)}</div><p class="sub">Cambia en todos tus dispositivos, también en los widgets del móvil.</p></div></section>
  <section id="s-voz"><h2>Voz</h2><div>${voicePanel()}</div></section>
  <section id="s-correo"><h2>Correo</h2><div>${acc.map(a => h`<div class="row"><span class="grow"><b>${a.addr}</b>${S.mail[a.id] ? h`<br><span class="trouble">${S.mail[a.id]}</span>` : ''}</span><button class="btn warn" data-act="mail-remove" data-id="${a.id}">Quitar</button></div>`)}
    <details ${!acc.length && h`open`}><summary class="btn">Añadir una cuenta</summary><form class="form" data-form="mail" style="margin-top:14px"><div class="two"><label class="f">Dirección<input type="text" id="m-addr" name="addr" inputmode="email" autocomplete="off"></label><label class="f">Contraseña de aplicación<input type="password" id="m-pass" name="pass" autocomplete="off"></label></div>
      <p class="sub">Gmail no admite aquí tu contraseña normal. Activa la verificación en dos pasos y crea una <button type="button" class="btn bare" style="min-height:0;padding:0;display:inline" data-act="open" data-id="https://myaccount.google.com/apppasswords">contraseña de aplicación</button>. Se guarda cifrada en tus dispositivos y puedes anularla cuando quieras.</p>
      <details><summary class="sub">Otro proveedor</summary><div class="two" style="margin-top:10px"><label class="f">Servidor IMAP<input type="text" id="m-imap" name="imap" placeholder="imap.ejemplo.es:993"></label><label class="f">Servidor SMTP<input type="text" id="m-smtp" name="smtp" placeholder="smtp.ejemplo.es:465"></label></div></details><div><button class="btn main">Comprobar y añadir</button></div></form></details></div></section>
  <section id="s-casa"><h2>Casa</h2><div><p>Luces, calefacción, persianas y enchufes, si los llevas con Home Assistant, un programa libre que funciona en tu casa. Después dile «enciende la luz del salón» o «pon la calefacción a 21». Antes de abrir una puerta te pregunta.</p>
    ${house.url && h`<div class="row"><span class="grow"><span class="light on"></span> <b>${house.name || 'Conectada'}</b> <span class="sub">${house.url}</span></span><button class="btn warn" data-act="house-off">Quitar</button></div>`}
    <details ${false}><summary class="btn">${house.url ? 'Cambiar' : 'Conectar'}</summary><form class="form" data-form="house" style="margin-top:14px"><label class="f">Dirección<input type="text" id="house-url" name="url" inputmode="url" autocomplete="off" value="${house.url || 'http://homeassistant.local:8123'}"></label><label class="f">Código de acceso<small>En Home Assistant: tu perfil, Seguridad, «Crear token de acceso de larga duración».</small><input type="password" id="house-token" name="token" autocomplete="off"></label><div><button class="btn main">Comprobar y conectar</button></div></form></details></div></section>
  <section id="s-calendario"><h2>Calendario</h2><div><p class="sub">El calendario del móvil (Google, Samsung…) aparece solo al dar permiso a la app. Si quieres verlo también con el móvil apagado, añade su dirección secreta en formato iCal.</p>${cals.map(c => h`<div class="row"><span class="dot" style="width:14px;height:14px;border-radius:4px;background:${color(c.color)}"></span><b class="grow">${c.name}</b><button class="btn warn" data-act="del" data-col="calendars" data-id="${c.id}">Quitar</button></div>`)}
    <form class="form" data-form="calendar"><div class="two"><label class="f">Nombre<input type="text" id="c-name" name="name"></label><label class="f">Color<input type="color" id="c-color" name="color" value="#7a3b52" style="width:100%;height:42px;border:0;background:none;padding:0"></label></div><label class="f">Dirección<input type="text" id="c-url" name="url" placeholder="https://calendar.google.com/calendar/ical/…"></label><div><button class="btn">Añadir calendario</button></div></form></div></section>
  <section id="s-avisos"><h2>Avisos</h2><div><form class="form" data-form="notices"><div class="two"><label class="f">Avisar de las citas<select id="n-lead" name="lead">${[[0, 'A la hora'], [5, '5 minutos antes'], [15, '15 minutos antes'], [30, 'Media hora antes'], [60, 'Una hora antes']].map(([v, t]) => h`<option value="${v}" ${v === (re.lead ?? 15) && h`selected`}>${t}</option>`)}</select></label><label class="f">Resumen del día<input type="time" id="n-time" name="time" value="${br.on ? br.time : ''}"></label></div><label class="row"><input type="checkbox" id="n-mail" name="mail" ${nt.mail !== false && h`checked`}>Avisar de correos nuevos de personas</label><label class="row"><input type="checkbox" id="n-chat" name="chat" ${nt.chat !== false && h`checked`}>Mostrar en los ordenadores los mensajes del móvil</label><div><button class="btn main">Guardar</button></div></form>${native && h`<div><button class="btn" data-act="perms">Permisos de este móvil</button></div>`}</div></section>
  <section id="s-alexa"><h2>Alexa</h2><div>${alexaSteps(skill)}</div></section>
  <section id="s-tiendas"><h2>Tiendas</h2><div><form class="form" data-form="shops"><p class="sub">Una por línea: nombre y dirección de su buscador, con %s donde van las palabras. La primera es la que se usa si no dices otra.</p><textarea id="shops" name="text" rows="8" class="mono" style="user-select:auto">${S.shops.map(s => `${s.name} | ${s.url}`).join('\n')}</textarea><div><button class="btn">Guardar tiendas</button></div></form></div></section>

  <section><h2>Tus datos</h2><div><p class="sub">Están cifrados en cada dispositivo y viajan cifrados entre ellos. No hay cuenta ni servidor de Milop. Versión ${S.version}.</p>${!native && h`<div><a class="btn" href="/api/export" download="milop-copia.json">Descargar una copia</a></div>`}</div></section></div>`;
}
function alexaSteps(skill) {
  return h`<p>Se instala como una skill privada en tu cuenta de Amazon y funciona en todos tus altavoces. Uno de tus ordenadores tiene que estar encendido, y Alexa siempre pasa por los servidores de Amazon: es la única parte de Milop que no es local.</p>
  <details ${!skill && h`open`}><summary class="btn">Cómo se instala</summary><ol class="steps" style="margin-top:14px">
    <li><div>En el ordenador que suela estar encendido, instala <button class="btn bare" style="min-height:0;padding:0;display:inline" data-act="open" data-id="https://tailscale.com/download">Tailscale</button> y entra con tu cuenta. Es gratis para uso personal y además conecta tu móvil fuera de casa.</div></li>
    <li><div>Abre PowerShell y escribe <code>tailscale funnel --bg 47802</code>. Te dará una dirección que empieza por <code>https://</code>. Solo abre la puerta de Alexa, no el resto de Milop.</div></li>
    <li><div>Entra en la <button class="btn bare" style="min-height:0;padding:0;display:inline" data-act="open" data-id="https://developer.amazon.com/alexa/console/ask">consola de Alexa</button> con la misma cuenta de Amazon que tus altavoces y crea una skill: nombre Milop, idioma español (España), tipo «Custom» y alojamiento «Provision your own».</div></li>
    <li><div>En «JSON Editor» pega el modelo de voz, guarda y pulsa «Build skill».<br><button class="btn" style="margin-top:8px" data-act="alexa-copy">Copiar el modelo de voz</button></div></li>
    <li><div>En «Endpoint» elige HTTPS, pon tu dirección acabada en <code>/alexa</code> y marca «My development endpoint has a certificate from a trusted certificate authority».</div></li>
    <li><div>En «Test» cambia «Off» por «Development». Copia el identificador de la skill (empieza por amzn1.ask.skill) y pégalo aquí:</div></li></ol></details>
  <form class="quick" data-form="alexa"><input type="text" id="alexa-id" name="skill" value="${skill}" placeholder="amzn1.ask.skill…" aria-label="Identificador de la skill"><button class="btn main">Guardar</button></form>
  ${skill && h`<p class="sub">Di: «Alexa, abre mi milop» o «Alexa, pregunta a mi milop qué tengo mañana».</p>`}`;
}

// ---- voice of the computers ----

function voicePanel() {
  const v = S.voice, p = v.pull;
  if (native && v.can) return pocketPanel(v, p);
  if (native) return h`<p class="sub">Toca la gota, aquí o en los widgets, y habla: te contesta en voz alta. Para que te entienda sin internet, el español tiene que estar descargado en el reconocimiento de voz de Android.</p>`;
  if (!v.can) return h`<p class="none">En este ordenador no se le puede hablar todavía.</p>`;
  const mb = k => size((v.sizes || {})[k] || 0), begun = (v.begun || {})[v.kind];
  if (p && !p.error) return h`<p>Descargando lo que hace falta para hablar. Te aviso cuando esté.</p>${coming(p, h`<button class="btn" data-act="voice-halt">Parar</button>`)}`;
  if (!v.ready) return h`<p>Para hablarle hay que descargar una vez lo que entiende el español y lo que pone la voz. Después funciona sin internet, y lo que dices no sale de este ordenador.</p>
    ${p && p.error && h`<p class="trouble">No se ha podido descargar. ${cap(p.error)}.</p>`}
    <div class="row"><button class="btn main" data-act="voice-get" data-id="${v.kind}">${i('mic')}${begun ? `Seguir la descarga (faltan ${mb(v.kind)})` : `Activar la voz (${mb(v.kind)})`}</button>${v.kind === 'buena' ? h`<button class="btn bare" data-act="voice-get" data-id="ligera">Versión ligera, ${mb('ligera')}: entiende algo peor</button>` : h`<button class="btn bare" data-act="voice-get" data-id="buena">Versión completa, ${mb('buena')}: entiende mejor</button>`}</div>`;
  return h`<label class="row sw0"><input type="checkbox" data-voice="wake" ${v.wake && h`checked`}><span class="grow"><b>Contestar cuando diga «Milop»</b><small>El micrófono queda abierto y todo se entiende aquí dentro. No se guarda nada de lo que oye.</small></span></label>
    <label class="row sw0"><input type="checkbox" data-voice="speak" ${v.speak && h`checked`}><span class="grow"><b>Responder en voz alta</b><small>Solo cuando le hablas. Si escribes, contesta por escrito.</small></span></label>
    ${(v.voices || []).length > 1 && h`<label class="f">Su voz<select data-voice="voice">${v.voices.map(([k, t]) => h`<option value="${k}" ${k === v.voice && h`selected`}>${t}</option>`)}</select></label>`}
    ${(v.mics || []).length > 1 && h`<label class="f">Micrófono<select data-voice="mic">${v.mics.map(([k, t]) => h`<option value="${k}" ${k === (v.mic || '') && h`selected`}>${t}</option>`)}</select></label>`}
    ${v.lesson != null ? h`<div class="teach" role="status"><b>Di «Milop»${v.lesson ? ', otra vez' : ''}</b><span class="dots">${[0, 1, 2].map(k => h`<i class="${k < v.lesson && 'on'}"></i>`)}</span><button class="btn bare" data-act="voice-hush">Dejarlo</button></div>` : v.wake && h`<div class="row"><button class="btn" data-act="voice-learn">${i('mic')}${v.taught ? 'Enseñarle otra vez' : 'Enseñarle'} cómo digo «Milop»</button><small class="sub grow">Si a veces no se da por aludido, díselo tres veces.</small></div>`}
    ${v.error && h`<p class="trouble">${v.error}</p>`}<div class="row"><button class="btn" data-act="voice-try">${i('vol')}Escuchar su voz</button><button class="btn warn" data-act="voice-drop">Quitar la voz</button></div>
    <p class="sub">También puedes pulsar la gota${S.keys ? ` o ${S.keys} desde cualquier programa` : ''}.</p>`;
}

function pocketPanel(v, p) {
  const n = size((v.sizes || {})[v.kind] || 0), begun = (v.begun || {})[v.kind], test = h`<button class="btn" data-act="voice-hear">${i('vol')}Escuchar su voz</button>`;
  if (p && !p.error) return h`<p>Descargando lo que entiende el español. Te aviso cuando esté.</p>${coming(p, h`${/datos móviles/.test(p.doing) && h`<button class="btn main" data-act="voice-paid">Bajarlo con datos</button>`}<button class="btn" data-act="voice-halt">Parar</button>`)}`;
  if (v.ready) return h`<p>Te entiende dentro del móvil, sin internet. Lo que dices no sale de él ni se guarda. Toca la gota, aquí o en los widgets, y habla.</p>
    <div class="row"><button class="btn main" data-act="voice-now">${i('mic')}Probar el micrófono</button>${test}<button class="btn warn" data-act="voice-drop">Quitarlo</button></div>`;
  return h`<p>${v.android ? 'Ahora usa el reconocimiento de voz de Android, que según el móvil pasa por Google.' : 'Para que te oiga, toca la gota, aquí o en los widgets, y habla.'} Milop puede entenderte él solo dentro del móvil, sin internet, si lo descargas una vez.</p>
    ${p && p.error && h`<p class="trouble">No se ha podido descargar. ${cap(p.error)}.</p>`}
    <div class="row"><button class="btn main" data-act="voice-get" data-id="${v.kind}">${i('mic')}${begun ? `Seguir la descarga (faltan ${n})` : `Que me entienda Milop (${n})`}</button>${v.android ? h`<button class="btn" data-act="voice-now">Probar el micrófono</button>` : h`<button class="btn bare" data-act="voice-android">Usar el de Android</button>`}${test}</div>`;
}

export const SCREENS = { hoy, bandeja, agenda, tareas, compra, notas, habitos, gastos, equipo, ajustes };

// ---- what the buttons do ----

export const ACTS = {
  close: closeSheet,
  open: b => open(b.dataset.id),
  weather: weatherSheet,
  tick: async b => { const t = S.cols.tasks[b.dataset.id]; if (t) await run(() => api('task', { id: t.id, done: !t.done })); },
  task: b => { const t = (S.cols.tasks || {})[b.dataset.id]; if (t) taskSheet(t); },
  event: b => { const e = (S.cols.events || {})[b.dataset.id]; if (e) eventSheet(e); },
  'event-new': b => eventSheet(null, b.dataset.id),
  buy: b => { const x = (S.cols.buy || {})[b.dataset.id]; if (x) buySheet(x); },
  note: b => noteSheet((S.cols.notes || {})[b.dataset.id] || {}),
  del: async b => { closeSheet(); await run(() => api('del', { col: b.dataset.col, id: b.dataset.id }), 'Borrado'); },
  bought: async b => {
    const x = S.cols.buy[b.dataset.id];
    sheet(h`<h2>${x.text}</h2><form class="form" data-form="bought" data-id="${x.id}"><label class="f">Cuánto ha costado<small>Si lo pones, se apunta en los gastos.</small><input type="text" inputmode="decimal" name="price" autofocus></label><footer><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Comprado</button></footer></form>`);
  },
  rebuy: b => run(() => put('buy', b.dataset.id, { done: false, added: Date.now() })),
  cart: b => cartSheet(b.dataset.id),
  habit: b => { const id = b.dataset.id + '~' + b.dataset.day; run(() => put('habitlog', id, { done: !((S.cols.habitlog || {})[id] || {}).done })); },
  'habit-edit': b => { const x = S.cols.habits[b.dataset.id]; sheet(h`<h2>Hábito</h2><form class="form" data-form="habit" data-id="${x.id}"><input type="text" name="name" value="${x.name}" aria-label="Nombre" required><footer><button type="button" class="btn warn left" data-act="del" data-col="habits" data-id="${x.id}">Borrar</button><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`); },
  'hide-start': () => run(() => put('settings', 'start', { hidden: true })),
  'inbox-filter': b => { inboxFilter = b.dataset.id; S.redraw(); },
  thread: async b => {
    S.go('bandeja', b.dataset.id);
    const t = openThread(); if (!t) return;
    if (t.mail && !t.mail.read) run(() => api('mail/mark', { id: t.mail.id, what: 'read' }));
    if (!t.mail && t.fresh) run(() => api('chat/read', { app: t.app, chat: t.chat }));
  },
  'mail-fetch': () => run(() => api('mail/fetch', {}), 'Mirando el correo'),
  'mail-sender': b => run(() => api('mail/sender', { id: b.dataset.id, what: b.dataset.what }), b.dataset.what === 'show' ? 'Te enseñaré siempre los suyos' : 'Los suyos irán a Automáticos'),
  'mail-mark': async b => { const w = b.dataset.what; if (await run(() => api('mail/mark', { id: b.dataset.id, what: w }), { archive: 'Archivado', trash: 'En la papelera', unread: 'Sin leer' }[w])) S.go('bandeja', ''); },
  'mail-task': b => { const m = S.cols.msgs[b.dataset.id]; run(() => put('tasks', '', { text: m.subject, notes: `Del correo de ${m.fromName || m.from}`, date: today(), time: '', done: false, created: Date.now() }), 'Tarea creada para hoy'); },
  'mail-remove': b => run(() => api('mail/remove', { id: b.dataset.id }), 'Cuenta quitada'),
  compose: () => sheet(h`<h2>Correo nuevo</h2><form class="form" data-form="compose"><label class="f">Para<input type="text" name="to" inputmode="email" required autofocus></label><label class="f">Asunto<input type="text" name="subject"></label><textarea name="text" rows="9" aria-label="Texto" required></textarea>${list('accounts').length > 1 && h`<label class="f">Desde<select name="acct">${list('accounts').map(a => h`<option value="${a.id}">${a.addr}</option>`)}</select></label>`}<footer><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Enviar</button></footer></form>`),
  draft: async b => { const id = 'reply-' + b.dataset.id, idea = val(id); b.disabled = true; b.lastChild.textContent = 'Redactando…'; const r = await run(() => api('mail/draft', { id: b.dataset.id, idea })); const t = document.getElementById(id); if (r && t) { t.value = r.text; t.style.height = Math.min(420, t.scrollHeight + 4) + 'px'; t.dispatchEvent(new Event('input', { bubbles: true })); } b.disabled = false; b.lastChild.textContent = 'Redactar con la IA'; },
  'cal-move': b => { const n = +b.dataset.n; if (mode === 'mes') { const d = day(cursor); cursor = iso(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)); } else cursor = plus(cursor, 7 * n); S.arg = ''; S.redraw(); },
  'cal-today': () => { cursor = today(); S.arg = ''; S.redraw(); },
  'cal-mode': b => { mode = b.dataset.id; S.redraw(); },
  'cal-day': b => { cursor = b.dataset.id; S.arg = b.dataset.id; S.redraw(); },
  'spend-move': b => { const d = day(spendMonth + '-01'); spendMonth = iso(new Date(d.getFullYear(), d.getMonth() + +b.dataset.n, 1, 12)).slice(0, 7); S.redraw(); },
  pair: async () => {
    const r = await run(() => api('pair/start', {})); if (!r) return;
    const d = sheet(h`<h2>Conectar otro dispositivo</h2><p>Instala Milop en el otro, abre Dispositivos, «Tengo un código», y escribe:</p><p class="code">${r.code}</p>${r.addrs.length > 0 && h`<p class="sub">Si te pide la dirección: <span class="mono">${r.addrs[0]}</span></p>`}${r.qr && h`<p>Con el móvil es más rápido apuntar aquí con la cámara:</p><svg class="qr" viewBox="0 0 ${r.qrSize} ${r.qrSize}" shape-rendering="crispEdges" role="img" aria-label="Código para la cámara"><path d="${r.qr}" fill="#10243e"/></svg>`}<p class="sub">Los dos tienen que estar en el mismo wifi. El código vale diez minutos y una sola vez.</p>${S.os === 'windows' && PRIVATE}<footer><button class="btn" data-act="close">Cerrar</button></footer>`);
    d.addEventListener('close', () => api('pair/stop', {}).catch(() => {}), { once: true });
  },
  join: b => sheet(h`<h2>Conectar con otro dispositivo</h2><p>En el que ya tiene Milop, abre Dispositivos y pulsa «Conectar otro».</p><form class="form" data-form="join"><label class="f">Código<input type="text" name="code" value="${(b && b.dataset && b.dataset.code) || ''}" autocapitalize="characters" autocomplete="off" required autofocus></label><label class="f">Dirección<small>Déjala vacía si estáis en el mismo wifi.</small><input type="text" name="addr" value="${(b && b.dataset && b.dataset.addr) || ''}" autocomplete="off"></label>${S.os === 'windows' && PRIVATE}<footer><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Conectar</button></footer></form>`),
  device: b => { const d = S.devices.find(x => x.id === b.dataset.id); sheet(h`<h2>${d.name}</h2><form class="form" data-form="device" data-id="${d.id}"><label class="f">Nombre<input type="text" name="name" value="${d.name}" required></label><p class="sub">${[d.os, (d.addrs || []).join(', ')].filter(Boolean).join('. ')}</p><footer>${!d.here && h`<button type="button" class="btn warn left" data-act="device-remove" data-id="${d.id}">Quitar</button>`}<button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Guardar</button></footer></form>`); },
  'device-remove': async b => { closeSheet(); const r = await run(() => api('devices/remove', { id: b.dataset.id }), 'Ya no está conectado'); if (r && r.missed && r.missed.length) toast(`${r.missed.join(' y ')} no respondía: conéctalo otra vez con un código.`, true); },
  control: async b => { const a = b.dataset.do; if (a === 'shutdown' && !b.dataset.sure) { b.dataset.sure = 1; b.lastChild.textContent = '¿Seguro? Pulsa otra vez'; return; } const r = await run(() => api('control', { device: b.dataset.id, action: a })); if (r && r.text) toast(r.text); },
  'chat-drop': b => sheet(h`<h2>¿Borrar la conversación «${b.dataset.chat}»?</h2><p>Se borra de Milop en todos tus dispositivos. En ${APPS[b.dataset.app] || b.dataset.app} no se toca nada.</p><footer><button class="btn" data-act="close">Cancelar</button><button class="btn warn" data-act="chat-dropped" data-app="${b.dataset.app}" data-chat="${b.dataset.chat}">Borrar</button></footer>`),
  'chat-dropped': async b => { closeSheet(); if (await run(() => api('chat/drop', { app: b.dataset.app, chat: b.dataset.chat }), 'Borrada')) S.go('bandeja', ''); },
  clip: b => sheet(h`<h2>Enviar a ${(S.devices.find(d => d.id === b.dataset.id) || {}).name}</h2><form class="form" data-form="clip" data-id="${b.dataset.id}"><textarea name="text" aria-label="Texto o enlace" required autofocus></textarea><p class="sub">Queda copiado allí. Si es un enlace, se abre.</p><footer><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn main">Enviar</button></footer></form>`),
  'house-off': () => run(() => api('house', { url: '' }), 'Casa desconectada'),
  'clip-on': () => choose(), unclip: b => drop(+b.dataset.id),
  ia: b => run(() => api('engine', { do: b.dataset.do })),
  'ia-get': b => run(async () => { choosing = false; await api('engine', { do: 'install', kind: b.dataset.id, eyes: eyesToo }); }),
  'ia-choose': () => { choosing = !choosing; S.redraw(); },
  'ia-drop': () => sheet(h`<h2>¿Quitar la IA?</h2><p>Se borra lo que se descargó y deja sitio libre. Podrás volver a descargarla cuando quieras.</p><footer><button class="btn" data-act="close">No</button><button class="btn warn" data-act="ia-drop-yes">Quitarla</button></footer>`),
  'ia-drop-yes': () => { closeSheet(); run(() => api('engine', { do: 'remove' }), 'IA quitada'); },
  ollama: () => run(() => api('control', { device: S.me, action: 'ollama' })).then(r => r && toast(r.text)),
  'model-look': async () => { const m = await run(() => api('model')); if (m) { S.model = m; S.modelInfo = m; if (!m.ollama) toast('Ollama no responde todavía. Ábrelo y prueba otra vez.', true); S.redraw(); } },
  'model-pull': b => run(() => api('model/pull', { name: b.dataset.id })),
  'model-use': b => run(() => api('model/use', { name: b.dataset.id }), 'Cambiada'),
  'alexa-copy': async () => { const m = await run(() => api('alexa/model')); if (m) copy(JSON.stringify(m, null, 2)); },
  look: b => run(() => put('settings', 'look', { mode: b.dataset.id })),
  'voice-get': b => run(() => api('voice', { do: 'install', kind: b.dataset.id })),
  'shop-open': () => sheet(h`<h2>¿En cuál?</h2><p class="sub">Se abre la ventana de los encargos. Entra en tu cuenta y ciérrala cuando acabes.</p><div class="looks" style="grid-template-columns:1fr">${S.shops.map(s => h`<button class="btn" data-act="shop-go" data-id="${new URL(s.url.replace('%s', '')).origin}">${s.name}</button>`)}</div><form class="quick" data-form="shop-go"><input type="text" id="shop-url" name="url" inputmode="url" placeholder="Otra dirección" aria-label="Otra dirección"><button class="btn main">Abrir</button></form><footer><button class="btn" data-act="close">Cerrar</button></footer>`),
  'shop-go': b => { closeSheet(); run(() => api('errand', { do: 'open', url: b.dataset.id })); },
  'voice-first': b => { closeSheet(); S.go('ajustes', 'voz'); run(() => api('voice', { do: 'install', kind: b.dataset.id })); },
  'voice-paid': () => run(() => api('voice', { do: 'paid' })),
  'voice-now': () => { S.go('hoy'); setTimeout(() => ACTS.talk(), 400); },
  'voice-hear': () => native.say(`${greeting()} Así sueno.`),
  'voice-halt': () => run(() => api('voice', { do: 'halt' })),
  'voice-learn': () => run(() => api('voice', { do: 'learn' })),
  'voice-hush': () => run(() => api('voice', { do: 'stop' })),
  'voice-try': () => run(() => api('voice', { do: 'say', text: `${greeting()} Así sueno.` })),
  'voice-drop': b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro? Pulsa otra vez'; return; } run(() => api('voice', { do: 'remove' }), 'Voz quitada'); },
  perms: () => native && native.perms(),
};
async function copy(text) {
  if (native) { native.copy(text); return toast('Copiado'); }
  try { await navigator.clipboard.writeText(text); toast('Copiado'); } catch { sheet(h`<h2>Cópialo de aquí</h2><textarea rows="12">${text}</textarea><footer><button class="btn" data-act="close">Cerrar</button></footer>`); }
}

const num = s => parseFloat(String(s).replace(/\./g, m => String(s).includes(',') ? '' : m).replace(',', '.')) || 0;
export const FORMS = {
  fact: async (f, d) => { const text = d.text.trim(); if (!text) return false; return run(() => put('facts', '', { text, created: Date.now() })); },
  house: async (f, d) => { const r = await run(() => api('house', d)); if (r) toast(r.name ? `Conectado con «${r.name}»` : 'Conectado'); return r || false; },
  mine: (f, d) => run(() => put('settings', 'me', { full: d.full.trim(), tel: d.tel.trim(), mail: d.mail.trim(), street: d.street.trim(), cp: d.cp.trim(), city: d.city.trim() }), 'Guardado'),
  'shop-go': (f, d) => { const u = d.url.trim(); if (!u) return; closeSheet(); run(() => api('errand', { do: 'open', url: /^https?:/.test(u) ? u : 'https://' + u })); },
  quick: async (f, d) => {
    if (!d.text.trim()) return false;
    if (f.dataset.kind === 'any') { const r = await S.ask(d.text, true); if (r) toast(r.text); return; }
    return run(() => api('quick', { kind: f.dataset.kind, text: d.text, date: f.dataset.date || '' }));
  },
  task: (f, d) => { closeSheet(); return run(() => put('tasks', f.dataset.id, { ...d, prio: !!d.prio }), 'Guardada'); },
  event: (f, d) => { if (d.end && d.start && d.end < d.start) { toast('Acaba antes de empezar: revisa las horas.', true); return false; } closeSheet(); return run(() => put('events', f.dataset.id, { ...d, src: 'milop', created: Date.now() }), 'Guardada'); },
  buy: (f, d) => { if (d.link && !d.link.startsWith('https://')) { toast('El enlace tiene que empezar por https://', true); return false; } closeSheet(); return run(() => put('buy', f.dataset.id, { ...d, qty: +d.qty || 1, every: +d.every }), 'Guardado'); },
  bought: (f, d) => { closeSheet(); return run(() => api('bought', { id: f.dataset.id, price: num(d.price) })); },
  note: (f, d) => { if (!d.text.trim() && !d.title.trim()) return false; closeSheet(); return run(() => put('notes', f.dataset.id, { ...d, pin: !!d.pin, ...(f.dataset.id ? {} : { created: Date.now() }) }), 'Guardada'); },
  habit: (f, d) => { if (!d.name.trim()) return false; closeSheet(); return run(() => put('habits', f.dataset.id || '', { name: d.name.trim(), ...(f.dataset.id ? {} : { created: Date.now() }) })); },
  'chat-reply': async (f, d) => { if (!d.text.trim()) return false; const r = await run(() => api('message', { app: f.dataset.app, chat: f.dataset.chat, key: f.dataset.key, text: d.text })); if (r) toast(r.text); return r; },
  'mail-reply': async (f, d) => { if (!d.text.trim()) return false; const m = S.cols.msgs[f.dataset.id]; return run(() => api('mail/send', { to: m.replyTo || m.from, subject: /^re:/i.test(m.subject) ? m.subject : 'Re: ' + m.subject, text: d.text, acct: m.acct, ref: m.msgid || '', answers: m.id }), 'Enviado'); },
  compose: async (f, d) => { if (await run(() => api('mail/send', d), 'Enviado')) closeSheet(); return false; },
  me: async (f, d) => {
    await run(() => put('settings', 'me', { name: d.name.trim(), about: d.about }));
    const city = d.city.trim();
    if (city && city !== setting('place').name) {
      const l = await run(() => api('places?q=' + encodeURIComponent(city))); if (!l) return;
      if (!l.length) return toast(`No encuentro «${city}» en el mapa.`, true);
      const pick = async p => { await run(() => put('settings', 'place', { name: p.name, lat: p.lat, lon: p.lon })); closeSheet(); S.loadWeather(); toast('Guardado'); };
      if (l.length === 1) return pick(l[0]);
      sheet(h`<h2>¿Cuál es?</h2><div class="form">${l.map((p, k) => h`<button class="btn" style="justify-content:flex-start" data-k="${k}">${p.name}, ${p.region}</button>`)}</div>`, x => x.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => pick(l[b.dataset.k]); }));
    } else toast('Guardado');
  },
  mail: (f, d) => run(() => api('mail/add', d), 'Cuenta añadida. Estoy leyendo el correo.'),
  calendar: (f, d) => run(() => api('calendar/add', { ...d, name: d.name || 'Calendario' }), 'Calendario añadido'),
  notices: async (f, d) => { await run(() => put('settings', 'reminders', { lead: +d.lead })); await run(() => put('settings', 'briefing', { on: !!d.time, time: d.time })); await run(() => put('settings', 'notices', { mail: !!d.mail, chat: !!d.chat }), 'Guardado'); },
  alexa: (f, d) => run(() => api('alexa/id', d), 'Guardado'),
  shops: async (f, d) => {
    const l = d.text.split('\n').map(x => x.split('|').map(y => y.trim())).filter(x => x[0]);
    const bad = l.find(x => !(x[1] || '').startsWith('https://') || !x[1].includes('%s'));
    if (bad) { toast(`Revisa la línea de ${bad[0]}: falta la dirección o el %s.`, true); return false; }
    await run(() => put('settings', 'shops', { list: l.map(([name, url]) => ({ name, url })) }), 'Guardadas'); S.reload();
  },
  join: async (f, d) => { const b = f.querySelector('.main'); b.disabled = true; const r = await run(() => api('pair/join', d)); b.disabled = false; if (r) { if (native && native.joined) native.joined(d.code); closeSheet(); toast(`Conectado con ${r.name}`); S.reload(); } return false; },
  device: (f, d) => { closeSheet(); return run(() => put('devices', f.dataset.id, { name: d.name.trim() })); },
  clip: (f, d) => { closeSheet(); return run(() => api('control', { device: f.dataset.id, action: 'clip', text: d.text }), 'Enviado'); },
};
