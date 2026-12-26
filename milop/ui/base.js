// State, server calls and the small pieces every screen uses.

export const S = { cols: {}, devices: [], model: {}, mail: {}, shops: [], me: '', kind: 'pc', view: 'hoy', arg: '', weather: null, stats: {}, light: false, voice: {} };
export const native = window.MilopNative || null;

// h`...` builds markup. Whatever is put in is escaped, since much of it was written by strangers (mail, messages);
// only pieces made by h itself go in as they are.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('') : esc(v);
export const h = (t, ...v) => new Raw(t.reduce((a, s, i) => a + s + (i < v.length ? part(v[i]) : ''), ''));

const ICONS = {
  hoy: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', bandeja: 'M4 5h16v11H9l-5 4z',
  agenda: 'M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7', tareas: 'M5 12.500l4.500 4.500L19 7.500',
  compra: 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0', notas: 'M5 3.500h9l5 5v12H5zM14 3.500v5h5M8.500 13h7M8.500 16.500h5',
  habitos: 'M20 12a8 8 0 1 1-2.500-5.800M20 3.500v4h-4M8.500 12l2.500 2.500L15.500 10', gastos: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15 9.500c-1-1.500-5-1.300-5 2.500s4 4 5 2.500M8.500 11h4M8.500 13h4', equipo: 'M3 5h18v11H3zM9 20h6',
  ajustes: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800', mas: 'M5 12h.01M12 12h.01M19 12h.01', plus: 'M12 5v14M5 12h14', ok: 'M5 12.500 10 17l9-10', x: 'M6 6l12 12M18 6 6 18',
  clip: 'M8.500 12.500l6-6a2.800 2.800 0 0 1 4 4l-8 8a4.700 4.700 0 0 1-6.700-6.700l7.700-7.700',
  send: 'M5 12h13M12.500 6l6 6-6 6', mic: 'M12 4a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-5 0v-5A2.500 2.500 0 0 1 12 4zM6 11.500a6 6 0 0 0 12 0M12 17.500V21', find: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 20 20',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13', box: 'M4 5h16v4H4zM5.500 9v10h13V9M10 13h4', link: 'M10 14a4 4 0 0 0 6 .5l2.500-2.500a4 4 0 0 0-5.700-5.700L11.500 7.500M14 10a4 4 0 0 0-6-.5L5.500 12a4 4 0 0 0 5.700 5.700l1.300-1.200',
  talk: 'M4 5h16v11H10l-4.500 4V16H4z', clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.500l3 1.500', repeat: 'M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19M16 4l3 3-3 3M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5M8 20l-3-3 3-3',
  call: 'M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2 2A15.500 15.500 0 0 1 4.500 6a2 2 0 0 1 2-2z', way: 'M20.500 3.500 3.500 11l7 2.500 2.500 7z', web: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16', bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20h4',
  dark: 'M3 5h18v11H3zM8 20h8M12 16v4M9 13.500l6-6', bright: 'M3 5h18v11H3zM8 20h8M12 16v4M12 7.300v1.700M12 12v1.700M8.800 10.500h1.700M13.500 10.500h1.700', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', moon: 'M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z', power: 'M12 4v8M7.500 7a7 7 0 1 0 9 0', vol: 'M4 10v4h3.500L12 18V6L7.500 10zM15.500 9.500a4 4 0 0 1 0 5M18 7a7.500 7.500 0 0 1 0 10', mute: 'M4 10v4h3.500L12 18V6L7.500 10zM16 10l5 5M21 10l-5 5',
  play: 'M7 5l11 7-11 7z', phone: 'M7 3h10v18H7zM11 18h2', pc: 'M3 5h18v11H3zM8 20h8M12 16v4', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', chat: 'M12 4a8 7.500 0 1 1-4 14l-4 1.500L5.500 16A7.500 7.500 0 0 1 12 4z', sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400',
  cloud: 'M7 18a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 0 4 4 0 0 1 .5 8z', rain: 'M7 14.500a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 0 4 4 0 0 1 .5 8zM8.500 18l-1 2.500M12.500 18l-1 2.500M16.500 18l-1 2.500', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', edit: 'M5 19l1-4L16 5l3 3L9 18z', stop: 'M7 7h10v10H7z', bulb: 'M9 17h6M10 20h4M8.500 14a5.500 5.500 0 1 1 7 0L15 17H9z',
};
export const i = n => h`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ICONS.mas}"/></svg>`;

export async function api(path, body) {
  let r;
  try {
    r = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'X-Milop': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('Milop no responde en este dispositivo'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'No se ha podido hacer');
  return d;
}
export const put = (col, id, fields) => api('put', { col, id, fields });
export const list = (col, keep) => Object.values(S.cols[col] || {}).filter(keep || (() => true));
export const setting = id => (S.cols.settings || {})[id] || {};

export function toast(text, bad) {
  const box = document.getElementById('toasts'), t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = text;
  box.append(t);
  setTimeout(() => t.remove(), bad ? 7000 : 3200);
}
// run does something and says so when it goes wrong.
export async function run(fn, done) {
  try { const r = await fn(); if (done) toast(done); return r; } catch (e) { toast(cap(e.message), true); }
}

// Dates: always "2026-12-24", in the person's own day.
export const WD = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const two = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => iso(new Date());
export const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const hm = (d = new Date()) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export const mins = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
export function sayDay(s) {
  const n = Math.round((day(s) - day(today())) / 864e5);
  if (n === 0) return 'hoy'; if (n === 1) return 'mañana'; if (n === -1) return 'ayer';
  const d = day(s);
  if (n > 1 && n < 7) return WD[d.getDay()];
  return `${d.getDate()} de ${MO[d.getMonth()]}` + (d.getFullYear() !== new Date().getFullYear() ? ` de ${d.getFullYear()}` : '');
}
export function ago(ms) {
  const d = new Date(ms), s = iso(d);
  if (s === today()) return hm(d);
  if (s === plus(today(), -1)) return 'ayer';
  return Date.now() - ms < 6 * 864e5 ? WD[d.getDay()].slice(0, 3) : `${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`;
}
export const euros = x => x.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
export const REPEATS = { '': 'No se repite', dia: 'Cada día', laborables: 'De lunes a viernes', semana: 'Cada semana', mes: 'Cada mes', ano: 'Cada año' };

export function happens(e, date) {
  const to = e.endDate || e.date;
  if (date >= e.date && date <= to) return true;
  if (!e.repeat || date < e.date) return false;
  const a = day(e.date), b = day(date);
  switch (e.repeat) {
    case 'dia': return true;
    case 'laborables': return b.getDay() % 6 !== 0;
    case 'semana': return a.getDay() === b.getDay();
    case 'mes': return b.getDate() === Math.min(a.getDate(), new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate());
    case 'ano': return a.getDate() === b.getDate() && a.getMonth() === b.getMonth();
  }
  return false;
}
export const eventsOn = date => list('events', e => happens(e, date)).sort((a, b) => (a.start || '').localeCompare(b.start || '') || a.title.localeCompare(b.title));
export const taskKey = t => (t.date || '9999') + (t.time || '99') + (t.prio ? '0' : '1');
export const openTasks = () => list('tasks', t => !t.done).sort((a, b) => taskKey(a).localeCompare(taskKey(b)) || (a.created || 0) - (b.created || 0));
// Colours are kept as chosen, and shown lighter or darker so that they can be seen on the look in use.
function tone(hex, light, dark) {
  const [r, g, b] = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const hu = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `hsl(${Math.round(hu * 60)} ${Math.round(d ? Math.max(.55, Math.min(.9, sat)) * 100 : 0)}% ${S.light ? light : dark}%)`;
}
const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#2f8fb0';
export const rawColor = hex;
export const color = c => tone(hex(c), 42, 74);

export const APPS = { whatsapp: 'WhatsApp', telegram: 'Telegram', sms: 'SMS', instagram: 'Instagram', messenger: 'Messenger', signal: 'Signal', discord: 'Discord', slack: 'Slack', teams: 'Teams', mail: 'Correo' };
export function hue(s) { // a steady colour for each person
  const set = [168, 40, 14, 216, 268, 194, 338, 84];
  let n = 0; for (const c of s || '?') n = (n * 31 + c.codePointAt(0)) >>> 0;
  return `hsl(${set[n % set.length]} 78% ${S.light ? 82 : 77}%)`;
}

// Conversations and mail in one list, latest first.
export function threads() {
  const by = new Map(), out = [];
  for (const m of list('msgs')) {
    if (m.kind === 'mail') { out.push({ id: m.id, mail: m, who: m.fromName || m.from || '', text: m.subject, ts: m.ts, fresh: m.read ? 0 : 1, app: 'mail', bulk: m.bulk }); continue; }
    const k = m.app + '|' + m.chat;
    if (!by.has(k)) by.set(k, { id: k, app: m.app, chat: m.chat, who: m.chat, msgs: [], fresh: 0, ts: 0 });
    const t = by.get(k); t.msgs.push(m); if (!m.read && !m.out) t.fresh++;
    if (m.ts >= t.ts) { t.ts = m.ts; t.text = (m.out ? 'Tú: ' : m.from && m.from !== m.chat ? m.from + ': ' : '') + m.text; }
  }
  return [...out, ...by.values()].sort((a, b) => b.ts - a.ts);
}

export const open = url => native ? native.open(url) : run(() => api('control', { device: S.me, action: 'open', url }));

export function sheet(html, after) {
  const d = document.getElementById('sheet');
  d.innerHTML = h`<div class="sheet">${html}</div>`.s;
  if (!d.open) d.showModal();
  const f = d.querySelector('[autofocus]'); if (f) f.focus();
  if (after) after(d);
  return d;
}
export const closeSheet = () => document.getElementById('sheet').close();
export const val = id => (document.getElementById(id) || {}).value || '';
