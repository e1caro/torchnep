// The plan of Seville: the real streets, and under them the city Below. Drawn on a canvas from assets/map/sevilla.json
// (made from OpenStreetMap / Overture by tools/map/build.py; whole metres, x east and y south of Plaza Nueva).
//
//   import { openPlano } from './plano.js';   await openPlano(eng);   // resolves when it is closed
//
// It brings its own style sheet (css/plano.css), which takes fonts and colours from the interface's variables. While it is open
// it keeps the keyboard to itself. It does not pause the game: js/ui.js opens it (M, the pause menu, the journal) over a screen that does.
import { toReal } from './mapa.js';
import { rotulo } from './azulejo.js';

// Every place of the story: the chapters it belongs to, whether it is Above or Below, and a line about it. (Andaluz: see STORY.md.)
const LUGARES = {
  santacruz: { ch: ['ch01', 'ch02', 'ch12b'], up: true, name: 'Barrio de Santa Cruz', note: 'Tu casa, tu moto, las tapas del nudo y el torno de las Calladas' },
  patio: { ch: ['ch01'], up: true, name: 'El patio', note: 'Aquí el plano dice que no hay na' },
  jueves: { ch: ['ch03'], name: 'El Jueves', note: 'Debajo de la calle Feria. Huele a calentitos' },
  alameda: { ch: ['ch03b'], name: 'La Alameda de Hércules', note: 'Abajo sigue siendo laguna. El agua buena, la de Salud' },
  muerte: { ch: ['ch04'], name: 'La Calle de la Muerte', note: 'Arriba le pusieron Susona. Frasquito vende altramuces' },
  banos: { ch: ['ch05'], name: 'Los Baños', note: 'Debajo de la calle Baños' },
  macarena: { ch: ['ch05b'], name: 'La Muralla', note: 'Por fuera también hay gente' },
  santaines: { ch: ['ch06'], name: 'Santa Inés', note: 'El órgano de Maese Pérez' },
  triana: { ch: ['ch07'], name: 'Triana', note: 'Al otro lao del río enterrao. Barro, en La Granada' },
  castillo: { ch: ['ch08'], name: 'El Santo Oficio', note: 'Debajo del mercao, en el castillo' },
  caridad: { ch: ['ch08b'], name: 'La Caridad', note: 'El hospital de los que no tienen quien los entierre' },
  giralda: { ch: ['ch09'], name: 'La Giralda', note: 'El Patio de los Naranjos de Abajo' },
  sierpes: { ch: ['ch10'], name: 'Sierpes', note: 'La calle que muerde, y donde mejor se come' },
  monipodio: { ch: ['ch10b'], name: 'El patio de Monipodio', note: 'Triana, calle Troya. Se entra por debajo' },
  estacion: { ch: ['ch10c'], name: 'Plaza de Armas', note: 'La estación de Córdoba. Todos los trenes salen mañana' },
  arenal: { ch: ['ch11'], name: 'La Cadena', note: 'De la Torre del Oro a la otra orilla' },
  puertareal: { ch: ['ch12'], name: 'La Puerta Real', note: 'La última puerta' },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const QUE = '¿…?';      // the font runs ¿? together into a squiggle
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let data = null, open = null, pad = null;

async function load() { return data ??= await fetch(new URL('../assets/map/sevilla.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('plano: ' + r.status); return r.json(); }); }
function sheet() { const href = new URL('../css/plano.css', import.meta.url).href; if ([...document.styleSheets].some(s => s.href === href)) return Promise.resolve(); return new Promise(res => { const l = el('link'); l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = res; document.head.append(l); }); }

/** Lines and polygons as Path2D, once: panning and zooming only change the transform. */
function paths(d) {
  if (d.P) return d.P; const flat = (p, a, close) => { p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); if (close) p.closePath(); };
  const poly = list => { const p = new Path2D(); for (const a of list) flat(p, a, true); return p; }, P = { blocks: poly(d.blocks), water: poly(d.water), green: poly(d.green.map(g => g[1])), squares: poly(d.squares.map(g => g[1])), bridges: new Path2D(), roads: {} };
  for (const [, a] of d.bridges) flat(P.bridges, a); for (const [, k, ls] of d.streets) { const p = P.roads[k] ??= new Path2D(); for (const a of ls) flat(p, a); }
  // where a name can stand: the longest straight run of each street
  P.names = d.streets.map(([n, k, ls]) => { let b = null; for (const a of ls) for (let i = 0; i + 3 < a.length; i += 2) { let j = i + 2; const x = a[i], y = a[i + 1], dir = Math.atan2(a[j + 1] - y, a[j] - x); while (j + 3 < a.length && Math.abs(Math.atan2(Math.sin(Math.atan2(a[j + 3] - a[j + 1], a[j + 2] - a[j]) - dir), Math.cos(Math.atan2(a[j + 3] - a[j + 1], a[j + 2] - a[j]) - dir))) < 0.22) j += 2; const L = Math.hypot(a[j] - x, a[j + 1] - y); if (!b || L > b.L) b = { n: n.replace(/^Calle /, ''), k, L, x: (x + a[j]) / 2, y: (y + a[j + 1]) / 2, r: Math.atan2(a[j + 1] - y, a[j] - x) }; } if (b && Math.abs(b.r) > Math.PI / 2) b.r += Math.PI; return b; }).filter(Boolean).sort((p, q) => p.k - q.k || q.L - p.L);
  P.squareNames = d.squares.map(([n, a]) => { let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; } return { n: n.replace(/^Calle /, ''), x: x / (a.length / 2), y: y / (a.length / 2) }; });
  return d.P = P;
}

/** Where the player is on the plan, in its metres, and where they look (radians clockwise from north). buildReal (districts/real.js) leaves the level's own map on the world. */
function here(eng, d) {
  const id = eng.world?.id ?? eng.game?.chapter?.district, pl = d.places.find(p => p[0] === id); if (!pl) return null;
  const q = eng.world.root?.userData.plan, p = eng.player?.pos, k = 111320 * Math.cos(d.anchor[0] * Math.PI / 180);
  const spot = (x, z) => { if (q.at) { const a = q.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = x - q.at[0], Z = z - q.at[1]; x = X * c - Z * s; z = X * s + Z * c; } const [lat, lon] = toReal(q.map, x, z); return [(lon - d.anchor[1]) * k, (d.anchor[0] - lat) * 110950]; };
  if (q && p) { const yaw = eng.player.yaw ?? 0, a = spot(p.x, p.z), b = spot(p.x + Math.sin(yaw), p.z + Math.cos(yaw)); if (Math.hypot(a[0] - pl[2], a[1] - pl[3]) < 500) return { id, x: a[0], y: a[1], dir: Math.atan2(b[0] - a[0], a[1] - b[1]) }; }
  return { id, x: pl[2], y: pl[3] };
}

/** The interface hears the keyboard before this does: it should leave keys alone while this is true. */
export const planoOpen = () => !!open;
export function openPlano(eng) { return open ??= show(eng).finally(() => { open = pad = null; }); }
/** A gamepad on the plan, once a frame. inp is the game's Input: the stick moves it, the triggers zoom, the cross goes down the list, Y changes city, B or Start closes. */
export const planoPad = (inp, dt) => { if (inp?.lastDevice === 'pad') pad?.(inp, dt); };

async function show(eng) {
  const [d] = await Promise.all([load(), sheet()]), P = paths(d), me = here(eng, d), order = Object.keys(LUGARES), st = eng.game?.state ?? { done: [] }, back = document.activeElement;
  const known = id => !!LUGARES[id]?.ch.some(c => st.done?.includes(c) || (st.chapter === c && id !== 'patio')), places = d.places.map(([id, , x, y]) => ({ id, x, y, ...LUGARES[id], seen: known(id) })).filter(p => p.name && (p.seen || !p.quiet)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const root = el('div', 'plano'), css = getComputedStyle(document.documentElement), C = (n, f) => css.getPropertyValue('--' + n).trim() || f, col = { night: C('night', '#0b1030'), deep: C('deep', '#05071a'), cal: C('cal', '#efe7d6'), albero: C('albero', '#d9a23f'), almagra: C('almagra', '#8c2f22'), cobalt: C('cobalt', '#1f4fa3'), green: C('green', '#1f7a5a'), orange: C('orange', '#f08a1c'), lantern: C('lantern', '#ffb45e'), grate: C('grate', '#9db8ff'), sierpe: C('sierpe', '#3fd6c2') };
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Plano de Sevilla');
  // --- the frame
  const head = el('header'), h = el('h2'), sub = el('p'), layers = el('div', 'plano-layers'), up = el('button', 'btn', 'Arriba'), down = el('button', 'btn', 'Abajo'), shut = el('button', 'btn', 'Cerrar'), box = el('div', 'plano-map'), cv = el('canvas'), zoom = el('div', 'plano-zoom'), list = el('ul', 'plano-list');
  h.append(rotulo('Plano de Sevilla', { cols: innerWidth < 760 || innerHeight > innerWidth ? 8 : 16 })); for (const b of [up, down, shut]) b.type = 'button'; layers.setAttribute('role', 'group'); layers.setAttribute('aria-label', 'Qué ciudá se ve'); layers.append(up, down); head.append(h, sub, layers, shut);
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Las calles de Sevilla, con los sitios de la historia. Muévelo con las flechas y acércalo con más y menos.');
  for (const [t, l, f] of [['+', 'Acercar', () => zoomAt(1.6)], ['−', 'Alejar', () => zoomAt(1 / 1.6)], ['◎', 'Ir a donde estás', () => me && go(me.x, me.y, Math.max(v.s, 1.6))]]) { const b = el('button', 'btn', t); b.type = 'button'; b.setAttribute('aria-label', l); b.title = l; b.onclick = f; if (t === '◎' && !me) b.disabled = true; zoom.append(b); }
  box.append(cv, el('p', 'plano-credit', '© OpenStreetMap contributors, Overture Maps Foundation'), zoom); root.append(head, box, list);
  for (const p of places) { const li = el('li'), b = el('button', (p.seen ? 'seen' : '') + (me?.id === p.id ? ' here' : '')); b.type = 'button'; b.append(el('i'), el('span', '', p.seen ? p.name : QUE), el('small', '', me?.id === p.id ? 'Estás aquí' : p.seen ? p.note : 'Por aquí no has pasao toavía')); b.onclick = () => { setLayer(p.up ? 0 : 1); go(p.x, p.y, 2.2); picked = p; draw(); }; li.append(b); list.append(li); }
  (document.getElementById('ui') ?? document.body).append(root);

  // --- the view: s = pixels per metre, (x, y) = the metre in the middle
  const g = cv.getContext('2d', { willReadFrequently: false }), v = { x: me?.x ?? 150, y: me?.y ?? 0, s: 1 }, still = matchMedia('(prefers-reduced-motion: reduce)').matches, south = me?.dir != null && Math.cos(me.dir) < 0.2; let W = 1, H = 1, D = 1, layer = 0, lift = 0, picked = null, raf = 0, anim = null, closed = false;
  const fit = () => Math.min(W / 1500, H / 2000), X = x => (x - v.x) * v.s + W / 2, Y = y => (y - v.y) * v.s + H / 2;
  const bound = () => { v.s = clamp(v.s, Math.min(0.24, fit()), 7); v.x = clamp(v.x, d.box[0], d.box[2]); v.y = clamp(v.y, d.box[1], d.box[3]); };
  const draw = () => { if (!raf && !closed) raf = requestAnimationFrame(paint); };
  function zoomAt(k, px = W / 2, py = H / 2) { const wx = (px - W / 2) / v.s + v.x, wy = (py - H / 2) / v.s + v.y; anim = null; v.s *= k; bound(); v.x = wx - (px - W / 2) / v.s; v.y = wy - (py - H / 2) / v.s; bound(); draw(); }
  function go(x, y, s) { if (still) { Object.assign(v, { x, y, s }); bound(); return draw(); } anim = { t: performance.now(), a: { ...v }, b: { x, y, s } }; draw(); }
  function setLayer(n) { layer = n; for (const [b, on] of [[up, !n], [down, !!n]]) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('warm', on); } sub.textContent = n ? 'Lo que hay debajo de las mismas calles.' : 'La que sale en los planos. La otra está debajo.'; if (still) lift = n; last = performance.now(); draw(); }
  let last = performance.now();
  function paint(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; let more = false;
    if (anim) { const t = clamp((now - anim.t) / 550, 0, 1), e = t * t * (3 - 2 * t); v.x = anim.a.x + (anim.b.x - anim.a.x) * e; v.y = anim.a.y + (anim.b.y - anim.a.y) * e; v.s = anim.a.s * Math.pow(anim.b.s / anim.a.s, e); if (t >= 1) anim = null; else more = true; bound(); }
    if (Math.abs(lift - layer) > 0.004) { lift += (layer - lift) * Math.min(1, dt * 7); more = true; } else lift = layer;
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.fillStyle = col.deep; g.fillRect(0, 0, W, H);
    if (lift > 0.01) city(true, 1); if (lift < 0.99) city(false, 1 - lift); if (lift > 0.01 && lift < 0.99) g.globalAlpha = 1;
    pins(); if (more) draw();
  }
  /** One of the two cities. Below has the same streets: it is lit from its lanes, not from its walls. */
  function city(below, a) {
    const set = () => g.setTransform(D * v.s, 0, 0, D * v.s, D * (W / 2 - v.x * v.s), D * (H / 2 - v.y * v.s)), px = n => n / v.s; g.save(); g.globalAlpha = a; set(); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = below ? col.night : col.cal; g.fillRect(d.box[0] - 3000, d.box[1] - 3000, 9000, 9000);
    const R = P.roads, W2 = { 1: 13, 2: 10, 3: 6, 5: 3 };
    if (below) {
      g.fillStyle = col.deep; g.fill(P.blocks); g.fillStyle = col.sierpe; g.globalAlpha = a * 0.3; g.fill(P.water); g.globalAlpha = a;
      for (const k in R) { g.strokeStyle = col.grate; g.globalAlpha = a * (k < 3 ? 0.34 : 0.2); g.lineWidth = Math.max(px(k < 3 ? 1.6 : 0.8), W2[k] * 0.5); g.stroke(R[k]); } g.globalAlpha = a;
    } else {
      g.fillStyle = col.green; g.globalAlpha = a * 0.3; g.fill(P.green); g.globalAlpha = a; g.fillStyle = col.cobalt; g.fill(P.water);
      g.strokeStyle = col.albero; g.globalAlpha = a * 0.5; for (const k of [1, 2]) if (R[k]) { g.lineWidth = Math.max(px(1.6), W2[k]); g.stroke(R[k]); }
      g.globalAlpha = a * 0.55; g.fillStyle = col.albero; g.fill(P.squares); g.globalAlpha = a; g.strokeStyle = col.cal; g.lineWidth = 15; g.stroke(P.bridges);
      g.fillStyle = col.almagra; g.globalAlpha = a * 0.34; g.fill(P.blocks); g.globalAlpha = a * 0.75; g.strokeStyle = col.almagra; g.lineWidth = px(0.7); g.stroke(P.blocks); g.globalAlpha = a;
    }
    g.setTransform(D, 0, 0, D, 0, 0); if (below ? lift > 0.5 : lift < 0.5) names(below, a); g.restore();
  }
  const taken = []; const free = (x, y, w, h) => { if (x + w / 2 < 0 || x - w / 2 > W || y + h / 2 < 0 || y - h / 2 > H) return false; for (const t of taken) if (Math.abs(t[0] - x) < (t[2] + w) / 2 && Math.abs(t[1] - y) < (t[3] + h) / 2) return false; taken.push([x, y, w, h]); return true; };
  const text = css.getPropertyValue('--text').trim() || 'serif', title = css.getPropertyValue('--title').trim() || text;
  function names(below, a) {
    taken.length = 0; for (const p of places) taken.push([X(p.x), Y(p.y), 26, 26]); if (me) taken.push([X(me.x), Y(me.y) + (south ? -24 : 24), 90, 40]);
    const ink = below ? col.grate : col.deep, halo = below ? col.deep : col.cal, put = (s, x, y, r, size, font, c) => { g.save(); g.translate(x, y); g.rotate(r); g.font = `600 ${size}px ${font}`; g.lineWidth = 3.5; g.strokeStyle = halo; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = a;
    { const s = 20, y = Y(-60), x = X(-590); g.font = `600 ${s}px ${title}`; const n = below ? 'El río enterrao' : 'Guadalquivir'; if (free(x, y, 40, 160)) put(n, x, y, -1.15, s, title, below ? col.sierpe : col.cobalt); }
    if (!below) for (const [n, x, y] of d.marks) { g.font = `600 14px ${title}`; const w = g.measureText(n).width + 10; if (v.s > 0.3 && free(X(x), Y(y), w, 20)) put(n, X(x), Y(y), 0, 14, title, col.almagra); }
    if (v.s > 1) for (const q of P.squareNames) { g.font = `600 13px ${text}`; const w = g.measureText(q.n).width + 8; if (free(X(q.x), Y(q.y), w, 18)) put(q.n, X(q.x), Y(q.y), 0, 13, text, ink); }
    const min = v.s > 1.5 ? 13 : 12; let n = 0; for (const q of P.names) { if (n > 160 || (q.k > 2 && v.s < 0.75)) break; const L = q.L * v.s; if (L < 34) continue; const x = X(q.x), y = Y(q.y); if (x < -50 || y < -50 || x > W + 50 || y > H + 50) continue; g.font = `600 ${min}px ${text}`; const w = g.measureText(q.n).width; if (w > L + 14) continue; const c = Math.abs(Math.cos(q.r)), s = Math.abs(Math.sin(q.r)); if (!free(x, y, w * c + 16 * s, w * s + 16 * c)) continue; put(q.n, x, y, q.r, min, text, ink); n++; }
  }
  function pins() {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of places) {
      const x = X(p.x), y = Y(p.y), on = !!p.up === (layer === 0), big = picked === p, r = on ? (big ? 12 : 9) : 5; if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue; g.save(); g.translate(x, y); g.globalAlpha = on ? 1 : 0.7;
      if (!p.up && lift > 0.3) { const q = g.createRadialGradient(0, 0, 2, 0, 0, 46); q.addColorStop(0, p.seen ? col.lantern : col.grate); q.addColorStop(1, 'transparent'); g.globalAlpha = 0.45 * lift; g.fillStyle = q; g.fillRect(-46, -46, 92, 92); g.globalAlpha = on ? 1 : 0.7; }
      g.save(); g.rotate(Math.PI / 4); g.lineWidth = 2.5; g.fillStyle = p.seen ? col.lantern : col.deep; g.strokeStyle = p.seen ? col.deep : col.grate; g.beginPath(); g.rect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); g.fill(); g.stroke(); g.restore();
      if (on && (v.s > 0.42 || big) && me?.id !== p.id && !(me && Math.abs(X(me.x) - x) < 90 && Math.abs(Y(me.y) + (south ? -28 : 28) - (y - r - 14)) < 24)) label(p.seen ? p.name : QUE, 0, -r - 14); g.restore();
    }
    if (me) { const x = X(me.x), y = Y(me.y); g.save(); g.translate(x, y); g.globalAlpha = 1; if (me.dir != null) { g.save(); g.rotate(me.dir); g.fillStyle = col.orange; g.strokeStyle = col.deep; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -27); g.lineTo(8, -14); g.lineTo(-8, -14); g.closePath(); g.stroke(); g.fill(); g.restore(); } g.lineWidth = 3; g.strokeStyle = col.deep; g.fillStyle = col.orange; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.stroke(); g.strokeStyle = col.orange; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); label('Estás aquí', 0, south ? -28 : 28); g.restore(); }
  }
  function label(s, x, y) { g.font = `600 14px ${text}`; const w = g.measureText(s).width + 14; g.fillStyle = col.deep; g.fillRect(x - w / 2, y - 11, w, 22); g.strokeStyle = col.albero; g.lineWidth = 1; g.strokeRect(x - w / 2 + .5, y - 10.5, w - 1, 21); g.fillStyle = col.cal; g.fillText(s, x, y + 1); }

  // --- hands on it
  const ptr = new Map(), at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let moved = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, at(e)); moved = ptr.size > 1 ? 99 : 0; anim = null; box.classList.add('drag'); });
  cv.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return; const q = at(e), other = [...ptr].find(([k]) => k !== e.pointerId)?.[1];
    if (other) { const a = Math.hypot(p[0] - other[0], p[1] - other[1]), b = Math.hypot(q[0] - other[0], q[1] - other[1]); if (a > 5) zoomAt(b / a, (q[0] + other[0]) / 2, (q[1] + other[1]) / 2); v.x -= (q[0] - p[0]) / 2 / v.s; v.y -= (q[1] - p[1]) / 2 / v.s; }
    else { v.x -= (q[0] - p[0]) / v.s; v.y -= (q[1] - p[1]) / v.s; moved += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    ptr.set(e.pointerId, q); bound(); draw();
  });
  const lost = e => { if (!ptr.delete(e.pointerId)) return; if (!ptr.size) box.classList.remove('drag'); if (e.type === 'pointerup' && moved < 6) { const [x, y] = at(e); picked = places.filter(p => !!p.up === (layer === 0)).map(p => [Math.hypot(X(p.x) - x, Y(p.y) - y), p]).filter(q => q[0] < 26).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null; draw(); } };
  cv.addEventListener('pointerup', lost); cv.addEventListener('pointercancel', lost);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), ...at(e)); }, { passive: false });
  up.onclick = () => setLayer(0); down.onclick = () => setLayer(1);
  const size = () => { const b = box.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height); D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); bound(); draw(); }, ro = new ResizeObserver(size); ro.observe(box);
  size(); v.s = me ? 1.1 : fit(); bound(); setLayer(me && !LUGARES[me.id]?.up ? 1 : 0); lift = layer; requestAnimationFrame(() => root.classList.add('on')); shut.focus({ preventScroll: true });

  return new Promise(res => {
    const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', key, true); root.remove(); back?.focus?.({ preventScroll: true }); res(); };
    const key = e => {      // keyup goes on to the game: a key held when the plan opened has to be let go of there
      e.stopPropagation(); const k = e.key, step = 90 / v.s;
      if (k === 'Escape' || k === 'm' || k === 'M') { e.preventDefault(); return close(); }
      if (k === 'Tab') { const f = [...root.querySelectorAll('button:not(:disabled), canvas')], i = f.indexOf(document.activeElement); e.preventDefault(); return f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      if (k === '+' || k === '=') return zoomAt(1.4); if (k === '-') return zoomAt(1 / 1.4);
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (m) { e.preventDefault(); anim = null; v.x += m[0] * step; v.y += m[1] * step; bound(); draw(); }
    };
    pad = (inp, dt) => {
      if (inp.take('menuBack') | inp.take('menu')) return close(); if (inp.take('lamp')) setLayer(layer ? 0 : 1);
      const z = (inp.held.has('pad:throw') ? 1 : 0) - (inp.held.has('pad:run') ? 1 : 0), { x, y } = inp.move; if (z) zoomAt(Math.exp(z * dt * 1.8)); if (x || y) { anim = null; v.x += x * dt * 620 / v.s; v.y -= y * dt * 620 / v.s; bound(); draw(); }
      const f = [...list.querySelectorAll('button')], i = f.indexOf(document.activeElement), n = (inp.take('navDown') ? 1 : 0) - (inp.take('navUp') ? 1 : 0); if (n) { const b = f[clamp(i + n, 0, f.length - 1)]; b.focus(); b.click(); } else if (inp.take('ok')) document.activeElement?.click?.();
    };
    addEventListener('keydown', key, true); shut.onclick = close;
  });
}
