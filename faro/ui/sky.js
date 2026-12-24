import { S, h, today, hm, mins, eventsOn, openTasks, color, day } from './base.js';

// The sky of the day. Left to right are the hours; the colours change where the sun really rises and sets.
const sunOf = () => {
  const d = (S.weather && S.weather.days || []).find(x => x.date === today());
  if (d && d.sunrise) return [mins(d.sunrise), mins(d.sunset)];
  // No forecast: near enough for the Iberian peninsula at this time of year.
  const n = Math.round((day(today()) - new Date(new Date().getFullYear(), 0, 1)) / 864e5);
  const half = 60 * (6.050 - 1.400 * Math.cos(2 * Math.PI * (n + 10) / 365)), noon = (n > 86 && n < 300 ? 14.300 : 13.300) * 60;
  return [noon - half, noon + half];
};

const LIGHTHOUSE = h`<svg class="house" viewBox="0 0 40 148" aria-hidden="true"><path d="M2 148q4-20 18-20t18 20z" fill="#2b4a5e"/><path d="M13 56h14l6 78H7z" fill="#f4f8fb"/><path d="M11.900 70h16.200l1.500 19H10.400zM9.200 105h21.600l1.500 19H7.700z" fill="#d8482f"/><rect x="8" y="51" width="24" height="6" rx="2" fill="#f4f8fb"/><rect x="13" y="34" width="14" height="17" fill="#ffc64d"/><path d="M13 34v17M20 34v17M27 34v17" stroke="#10243e" stroke-width="1.500"/><path d="M9 34 20 21l11 13z" fill="#d8482f"/><path d="M20 21v-8" stroke="#f4f8fb" stroke-width="2"/></svg>`;

export function sky(width) {
  const now = new Date(), t = mins(hm(now)), date = today();
  const items = [
    ...eventsOn(date).filter(e => e.start).map(e => ({ at: mins(e.start), end: e.end ? mins(e.end) : mins(e.start) + 60, clock: e.start, text: e.title, c: color(e.color), act: 'event', id: e.id })),
    ...openTasks().filter(x => x.date === date && x.time).map(x => ({ at: mins(x.time), end: mins(x.time), clock: x.time, text: x.text, task: true, act: 'task', id: x.id })),
  ].sort((a, b) => a.at - b.at);
  const first = Math.min(7 * 60, t - 30, ...items.map(x => x.at - 20));
  const from = Math.max(0, Math.floor(first / 60) * 60), to = 1440, px = m => (m - from) / (to - from) * width;
  const pct = m => ((m - from) / (to - from) * 100).toFixed(2) + '%';
  const [up, down] = sunOf();
  const stops = [[0, '#0e2038'], [up - 80, '#14304f'], [up - 25, '#6f6a8c'], [up + 5, '#f0a36b'], [up + 55, '#8cc3dd'], [(up + down) / 2, '#4f9fc9'], [down - 80, '#7db4cf'], [down - 20, '#f2a765'], [down + 12, '#b5596a'], [down + 55, '#2b3a62'], [1440, '#0e2038']];
  const grad = stops.map(([m, c]) => `${c} ${pct(m)}`).join(',');

  // Lanterns hang in rows so that none covers another.
  const rows = [], lanterns = [];
  const maxW = Math.min(230, width * .52);
  for (const x of items) {
    const w = Math.min(maxW, 30 + (x.text.length + 6) * 7.700), a = Math.max(8, Math.min(px(x.at), width - w - 8));
    let r = rows.findIndex(end => end <= a - 6);
    if (r < 0) { if (rows.length >= (width < 700 ? 3 : 4)) continue; r = rows.length; rows.push(0); }
    rows[r] = a + w;
    lanterns.push(h`<button class="lantern ${x.task && 'task'} ${x.end < t && 'past'}" style="left:${a.toFixed(0)}px;top:${14 + r * 39}px;width:${w.toFixed(0)}px;--c:${x.c || ''}" data-act="${x.act}" data-id="${x.id}" title="${x.clock} ${x.text}"><i>${x.clock}</i>${x.text}</button>`);
  }
  const step = width < 520 ? 4 : 2, hours = [];
  for (let m = Math.ceil(from / 60 / step) * 60 * step; m < 1440; m += 60 * step) if (Math.abs(px(m) - px(t)) > 44 && px(m) > 14) hours.push(h`<span class="hour" style="left:${pct(m)}">${m / 60}:00</span>`);
  const x = Math.max(22, Math.min(px(t), width - 26));
  const left = items.filter(e => e.end >= t).length;
  const calm = items.length ? '' : h`<p class="calm">${t < down ? 'El día está despejado: no hay nada con hora.' : 'Noche en calma: no queda nada con hora.'}</p>`;
  return h`<div class="sky" style="background:linear-gradient(90deg,${grad})" role="group" aria-label="Tu día por horas. Son las ${hm(now)} y ${left === 1 ? 'queda 1 cosa' : `quedan ${left} cosas`} con hora.">
    <div class="gone" style="width:${x}px"></div><div class="beam" style="left:${x}px"></div>${LIGHTHOUSE.s && h`<div style="position:absolute;left:${x}px;bottom:0;height:100%">${LIGHTHOUSE}</div>`}
    ${calm}${lanterns}<div class="sea"></div>${hours}<span class="now" style="left:${Math.max(30, Math.min(x, width - 32))}px">${hm(now)}</span></div>`;
}
