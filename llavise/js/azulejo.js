// Lettering on glazed tiles, after the ceramic nameplates of Seville's streets: one hand-painted capital to a tile, a blank tile between
// words, grout, a painted border. The capitals are drawings (js/letras.js), so no font has to load and a canvas can use them too.
//   rotulo('Los Baños', { top: 'Capítulo V', cols: 8 })   a plaque of square tiles; breaks into rows of at most cols tiles
//   losa('El Santo Oficio', { cols: 9 })                  one glazed slab with the whole name on it, for small sizes
// Both return a <span class="rotulo"> with the plain text as its label. Its height follows --t (the side of a tile; for a slab, the height of a line).
// On screen they are photographs: once assets/ui/atlas.webp (every tile, lit and fired) and losa.webp + tinta.webp (a slab, and the bare letters) are here,
// each plaque is put together from them on a small canvas the size it is shown at. The drawing underneath gives the size and stands in until then.
//   paintLetter(ctx, 'Ñ', x, y, h, { ink })               the same letter on a 2D canvas: x its centre, y its baseline, h its height
import { LETRAS } from './letras.js';

export const INK = { azul: '#17397f', negro: '#2b2328' };          // the cobalt of P.placa in props.js, and manganese
const GROUT = '#a59a86', OCHRE = '#cf8f2e';
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const dice = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n1 = (v) => +v.toFixed(1), caps = (s) => String(s ?? '').toUpperCase().replace(/[’']/g, "'");
const star = (x, y, r, k = 0.765) => 'M' + Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 * i, q = i % 2 ? r * k : r; return n1(x + q * Math.sin(a)) + ' ' + n1(y - q * Math.cos(a)); }).join('L') + 'z';
let uid = 0;

// Where each letter stands in the photographs of tools/horno_blender.py: a plaque that holds every tile (assets/ui/atlas.webp; _ is a blank one), and
// the bare letters on white glaze (assets/ui/tinta.webp), in units of the drawing. horno_export.html paints from these same tables.
export const ATLAS = ['ABCDEFGHIJKL', 'MNÑOPQRSTUVW', 'XYZÁÉÍÓÚÜ¿?¡', "!.,:«»'-/012", '3456789_____', 'AEIOSLNRCTDU', 'AEIOSLNRPMÉÍ'];
export const TINTA = { cols: 12, cw: 96, ch: 96, base: 82, h: 60, text: "ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ¿?¡!.,:«»'-/0123456789" };

/** Break words into rows of at most cols letters, as evenly as they go. */
export function rows(text, cols = 99) {
  const w = caps(text).trim().split(/\s+/), min = Math.max(...w.map(x => x.length)), all = w.join(' ').length; if (all <= cols) return [w.join(' ')];
  const fit = (c) => { const r = []; for (const x of w) { const l = r.at(-1); if (l != null && (l + ' ' + x).length <= c) r[r.length - 1] = l + ' ' + x; else r.push(x); } return r; };
  let c = Math.max(cols, min); const n = fit(c).length; while (c > min && fit(c - 1).length === n) c--; return fit(c);
}
const place = (ch, cx, base, h, max, R, L = LETRAS) => {   // one letter: squeezed to its tile, set down a little differently each time
  const g = L[ch]; if (!g) return ''; const [w, top, , d] = g, k = h / 100, sy = -top > 112 ? k * 124 / -top : k, sx = Math.min(k * 0.95, max / w), j = (a) => (R() - 0.5) * a;
  return `<path d="${d}" transform="translate(${n1(cx + j(3) - w * sx / 2)} ${n1(base + j(2.4))}) rotate(${n1(j(2.2))}) scale(${sx.toFixed(3)} ${(sy * (1 + j(0.05))).toFixed(3)})" opacity="${(0.9 + R() * 0.1).toFixed(2)}"/>`;
};
const glaze = (R, x, y, w, h, i, id) => { const l = Math.round((R() - 0.5) * 15), c = [243 + l, 239 + l, 226 + Math.round(l * 1.4)].map(v => Math.min(253, v)); return `<g class="az-t" style="--i:${i}"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="2.500" fill="rgb(${c})"/><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="2.500" fill="url(#${id})"/>`; };

/** The plaque as an SVG string. */
export function rotuloSVG(text, { cols = 99, top = '', ink = 'azul', border = true, seed = null, id = null, letras = LETRAS } = {}) {
  const T = 100, G = 3, lines = rows(text, cols), up = caps(top).trim(), R = dice(seed ?? hash(text + top)), C = INK[ink] ?? ink; id ??= 'az' + (++uid);
  let nc = Math.max(...lines.map(l => l.length)); if (up) nc = Math.max(nc, Math.ceil(up.length / 2)); const B = border ? 34 : 0, tH = up ? T / 2 : 0, W = nc * T + 2 * B, H = lines.length * T + tH + 2 * B, rects = [], cells = []; let s = '', i = 0;
  const run = (str, y, m, h, base, max, line) => {   // one course; a course that does not fill the width starts and ends on cut tiles, as tilers do
    const fill = nc * T / m - str.length, pad = fill / 2, x0 = B + pad * m; const cell = (x, w, ch) => { cells.push(['t', x, y, w, m, ch]);
      rects.push([x + G / 2, y + G / 2, w - G, m - G]); s += glaze(R, x + G / 2, y + G / 2, w - G, m - G, i++, id); if (line && w > m * 0.8) s += `<rect x="${n1(x + 7)}" y="${n1(y + 7)}" width="${n1(w - 14)}" height="${n1(m - 14)}" rx="1.500" fill="none" stroke="${C}" stroke-width="1.300" opacity=".34"/>`;
      if (ch && ch !== ' ') s += `<g class="az-l" fill="${C}" stroke="${C}" stroke-width="2.200" stroke-linejoin="round">${place(ch, x + w / 2, y + base, h, max, R, letras)}</g>`; s += '</g>'; };
    for (let x = x0; x > B + 0.5; x -= m) { const w = Math.min(m, x - B); cell(x - w, w, ''); }
    [...str].forEach((ch, k) => cell(x0 + k * m, m, ch)); for (let x = x0 + str.length * m; x < W - B - 0.5; x += m) cell(x, Math.min(m, W - B - x), '');
  };
  if (up) run(up, B, T / 2, 30, 40, 41, false);
  lines.forEach((l, k) => run(l, B + tH + k * T, T, 64, 83, 80, true));
  if (B) {   // the border course: cobalt line, ochre band, a star at each corner
    const piece = (tf, w, r, c) => { rects.push(r); cells.push(c); s += `<g transform="${tf}">${glaze(R, G / 2, G / 2, w - G, B - G, i++, id)}<path d="M${G / 2} 9H${w - G / 2}" stroke="${C}" stroke-width="7" opacity="${(0.88 + R() * 0.12).toFixed(2)}"/><path d="M${G / 2} 20H${w - G / 2}" stroke="${OCHRE}" stroke-width="7" opacity="${(0.85 + R() * 0.15).toFixed(2)}"/><path d="M${G / 2} 27.500H${w - G / 2}" stroke="${C}" stroke-width="1.800"/></g></g>`; };
    for (let k = 0; k < nc; k++) { piece(`translate(${B + k * T} 0)`, T, [B + k * T + 1.5, 1.5, T - G, B - G], ['n', B + k * T, 0, T, B, k]); piece(`translate(${B + (k + 1) * T} ${H}) rotate(180)`, T, [B + k * T + 1.5, H - B + 1.5, T - G, B - G], ['s', B + k * T, H - B, T, B, k]); }
    const side = H - 2 * B, nr = Math.round(side / T), th = side / nr; for (let k = 0; k < nr; k++) { piece(`translate(0 ${n1(B + (k + 1) * th)}) rotate(-90)`, th, [1.5, B + k * th + 1.5, B - G, th - G], ['w', 0, B + k * th, B, th, k]); piece(`translate(${W} ${n1(B + k * th)}) rotate(90)`, th, [W - B + 1.5, B + k * th + 1.5, B - G, th - G], ['e', W - B, B + k * th, B, th, k]); }
    for (const [x, y] of [[0, 0], [W - B, 0], [0, H - B], [W - B, H - B]]) { rects.push([x + G / 2, y + G / 2, B - G, B - G]); cells.push(['c', x, y, B, B, (x ? 1 : 0) + (y ? 2 : 0)]); s += glaze(R, x + G / 2, y + G / 2, B - G, B - G, i++, id) + `<path d="${star(x + B / 2, y + B / 2, 13.500)}" fill="${C}"/><path d="${star(x + B / 2, y + B / 2, 5.500)}" fill="${OCHRE}"/></g>`; }
  }
  const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#8a7a55" stop-opacity=".3"/></radialGradient></defs><rect width="${W}" height="${H}" rx="3" fill="${GROUT}"/>${s}</svg>`;
  return { svg, w: W / T, h: H / T, tiles: i, W, H, rects, cells };
}
/** One slab with the whole name painted across it. band: the colour of its border. ancho: at least this wide, in units of the drawing. */
export function losaSVG(text, { cols = 99, ancho = 0, ink = 'azul', band = OCHRE, seed = null, id = null, letras = LETRAS } = {}) {
  const lines = rows(text, cols), R = dice(seed ?? hash(text)), C = INK[ink] ?? ink, h = 66, LH = 92, sp = 9, P = 30; id ??= 'az' + (++uid);
  const wid = (ch) => ch === ' ' ? 30 : (letras[ch]?.[0] ?? 0) * h / 100 * 0.95 + sp, ws = lines.map(l => [...l].reduce((a, c) => a + wid(c), -sp)), W = Math.max(ancho, Math.max(...ws) + 2 * P + 14), H = lines.length * LH + 2 * P - 16;
  const glyphs = []; let s = ''; lines.forEach((l, k) => { let x = (W - ws[k]) / 2; for (const ch of l) { const w = wid(ch); if (ch !== ' ') { s += place(ch, x + (w - sp) / 2, P + k * LH + 74, h, 999, R, letras); glyphs.push([ch, x + (w - sp) / 2, P + k * LH + 74, h, w - sp]); } x += w; } });
  const c = Math.round((R() - 0.5) * 10), svg = `<svg viewBox="0 0 ${n1(W)} ${H}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".65"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#8a7a55" stop-opacity=".28"/></linearGradient></defs><rect width="${n1(W)}" height="${H}" rx="4" fill="rgb(${243 + c},${239 + c},${226 + c})"/><rect width="${n1(W)}" height="${H}" rx="4" fill="url(#${id})"/><rect x="7" y="7" width="${n1(W - 14)}" height="${H - 14}" rx="2" fill="none" stroke="${band}" stroke-width="9"/><rect x="16" y="16" width="${n1(W - 32)}" height="${H - 32}" fill="none" stroke="${C}" stroke-width="2.500"/><g fill="${C}" stroke="${C}" stroke-width="2.600" stroke-linejoin="round">${s}</g></svg>`;
  return { svg, w: W / LH, h: H / LH, tiles: 1, W, H, rects: [[0, 0, W, H]], glyphs, band };
}
const wrap = (cls, text, r) => { const e = document.createElement('span'); e.className = cls; e.setAttribute('role', 'img'); e.setAttribute('aria-label', text); e.style.setProperty('--w', r.w.toFixed(3)); e.style.setProperty('--h', r.h.toFixed(3)); e.innerHTML = r.svg; return e; };   // the drawing holds outlines only, never the text itself
export const rotulo = (text, o = {}) => { const r = rotuloSVG(text, o); return fotografia(wrap('rotulo' + (o.cls ? ' ' + o.cls : ''), (o.top ? o.top + ': ' : '') + text, r), ['atlas'], (g, W, H, [a]) => paintTiles(g, r, W, H, a, o.ink, hash(text))); };
export const losa = (text, o = {}) => { const r = losaSVG(text, o); return fotografia(wrap('rotulo losa' + (o.cls ? ' ' + o.cls : ''), text, r), ['losa', 'tinta'], (g, W, H, [a, t]) => paintSlab(g, r, W, H, a, t, o.band)); };

// ---------------------------------------------------------------- the photographs
export const FOTOS = new URL('../assets/ui/', import.meta.url).href; const pics = new Map();
/** One of the pictures of assets/ui, kept for half a minute after its last use so that a phone gets the memory back. Null if it cannot be had. */
export function foto(name) {
  let p = pics.get(name); if (!p) { p = { img: null }; p.ready = new Promise(done => { const i = new Image(); i.onload = () => { p.img = i; done(i); }; i.onerror = () => done(null); i.src = FOTOS + name + '.webp'; }); pics.set(name, p); }
  clearTimeout(p.t); p.t = setTimeout(() => pics.delete(name), 30000); return p;
}
const jobs = new WeakMap(), watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(es => { for (const e of es) develop(e.target); });
function fotografia(span, names, paint) { if (watch) { jobs.set(span, { names, paint, cv: null }); for (const n of names) foto(n); watch.observe(span); } return span; }
function develop(span) {   // at the size it is shown; a plaque that is out of sight gives its canvas back
  const j = jobs.get(span); if (!j) return; const w = span.isConnected ? span.clientWidth : 0;
  if (!w) { if (j.cv) { j.cv.width = j.cv.height = 0; j.cv.remove(); j.cv = null; span.classList.remove('foto'); } return; }
  const ps = j.names.map(foto); if (ps.some(p => !p.img)) return void Promise.all(ps.map(p => p.ready)).then(im => { if (im.every(Boolean)) develop(span); });
  const r = +span.style.getPropertyValue('--h') / +span.style.getPropertyValue('--w'), W = Math.min(2400, Math.round(w * Math.min(2, devicePixelRatio || 1))), H = Math.round(W * r); if (j.cv?.width === W) return;
  const cv = j.cv ??= document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; j.paint(g, W, H, ps.map(p => p.img)); if (!cv.isConnected) span.append(cv); span.classList.add('foto');
}
const SPOTS = new Map(); ATLAS.forEach((row, y) => [...row].forEach((ch, x) => { if (!SPOTS.has(ch)) SPOTS.set(ch, []); SPOTS.get(ch).push([x, y]); }));   // a common letter has been painted more than once
function paintTiles(g, r, W, H, a, ink, seed) {
  const k = W / r.W, s = a.naturalWidth / 1268, R = dice(seed), cut = (sx, sy, sw, sh, x, y, w, h) => g.drawImage(a, sx * s, sy * s, sw * s, sh * s, x * k, y * k, w * k, h * k); g.fillStyle = '#8f8573'; g.fillRect(0, 0, W, H);
  for (const [t, x, y, w, h, c] of r.cells) {
    if (t === 't') { const o = SPOTS.get(c && c !== ' ' ? c : '_') ?? SPOTS.get('_'), [tx, ty] = o[Math.floor(R() * o.length)], sx = 34 + tx * 100, sy = 34 + ty * 100; if (w > h * 0.99) cut(sx, sy, 100, 100, x, y, w, h); else { const q = w / h * 50; cut(sx, sy, q, 100, x, y, w / 2, h); cut(sx + 100 - q, sy, q, 100, x + w / 2, y, w / 2, h); } }   // a cut tile: both its edges, without the middle
    else if (t === 'c') cut(c & 1 ? 1234 : 0, c & 2 ? 734 : 0, 34, 34, x, y, w, h);
    else { const i = Math.floor(R() * (t === 'n' || t === 's' ? 12 : 7)); if (t === 'n' || t === 's') cut(34 + i * 100, t === 'n' ? 0 : 734, 100, 34, x, y, w, h); else cut(t === 'w' ? 0 : 1234, 34 + i * 100, 34, 100, x, y, w, h); }
  }
  if (ink && ink !== 'azul') {   // another ink on the same tiles: what is cobalt turns into it, the glaze stays
    const n = parseInt((INK[ink] ?? ink).slice(1), 16), C = [n >> 16, n >> 8 & 255, n & 255], b = Math.round(34 * k), D = g.getImageData(b, b, W - 2 * b, H - 2 * b), d = D.data;
    for (let i = 0; i < d.length; i += 4) { const t = Math.max(0, Math.min(1, (d[i + 2] - d[i] + 4) / 32)); if (!t) continue; const l = (d[i] + d[i + 1] + d[i + 2]) / 300; for (let q = 0; q < 3; q++) d[i + q] += (Math.min(255, C[q] * l * 0.92) - d[i + q]) * t; } g.putImageData(D, b, b);
  }
}
/** A slab out of losa.webp: its corners as they are, its middle stretched. band: a coloured glaze between the edge and the painted line. */
export function paintSlab(g, r, W, H, a, t, band = null) {
  const k = W / r.W, s = a.naturalWidth / 340, m = 28, ax = (n, full) => [[0, m, 0, m], [m, full - 2 * m, m, n - 2 * m], [full - m, m, n - m, m]];
  for (const [sx, sw, dx, dw] of ax(r.W, 300)) for (const [sy, sh, dy, dh] of ax(r.H, 136)) g.drawImage(a, (20 + sx) * s, (20 + sy) * s, sw * s, sh * s, dx * k - .3, dy * k - .3, dw * k + .6, dh * k + .6);
  g.globalCompositeOperation = 'multiply';
  if (band) { g.fillStyle = band; g.beginPath(); g.rect(0, 0, W, H); g.rect(15.5 * k, 15.5 * k, W - 31 * k, H - 31 * k); g.fill('evenodd'); }
  const u = t.naturalWidth / (TINTA.cols * TINTA.cw);
  for (const [ch, x, y, h, w] of r.glyphs ?? []) {
    const i = TINTA.text.indexOf(ch); if (i < 0) continue; const q = h / TINTA.h, cw = Math.min(TINTA.cw, w / q + 14), sx = (i % TINTA.cols + .5) * TINTA.cw - cw / 2, sy = Math.floor(i / TINTA.cols) * TINTA.ch;
    g.drawImage(t, sx * u, sy * u, cw * u, TINTA.ch * u, (x - cw * q / 2) * k, (y - TINTA.base * q) * k, cw * q * k, TINTA.ch * q * k);
  }
  g.globalCompositeOperation = 'source-over';
}
export function paintLetter(ctx, ch, x, y, h, { ink = INK.azul, max = Infinity } = {}) {
  const g = LETRAS[caps(ch)]; if (!g) return; const [w, top, , d] = g, k = h / 100, sy = -top > 112 ? k * 124 / -top : k, sx = Math.min(k * 0.95, max / w);
  ctx.save(); ctx.translate(x - w * sx / 2, y); ctx.scale(sx, sy); ctx.fillStyle = ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; const p = new Path2D(d); ctx.fill(p); ctx.stroke(p); ctx.restore();
}
/** The game's name: seven tiles with a key behind the plaque. The key's shank leaves the bottom edge at 21.95 % of the width and is 4.01 % wide, so that the
 *  page can carry it on down (.t-run). bisque: draws every tile unglazed underneath; the glaze (.az-t, --i of --n) then fades in over it.
 *  index.html holds a copy of this drawing for the loading screen: node tools/build_logo.mjs writes it. */
export function logoSVG({ bisque = false, id = null } = {}) {
  const r = rotuloSVG('Llavisé', { seed: 8, id }), K = 134, X = 184, W = r.w * 100, H = r.h * 100, inner = r.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const petals = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 4 * i; return `<circle cx="${n1(X + 31 * Math.sin(a))}" cy="${n1(54 - 31 * Math.cos(a))}" r="15"/>`; }).join('');
  const key = `<g fill="#d99a35">${petals}<circle cx="${X}" cy="54" r="33"/><path d="M${X - 15.4} 84h30.800v${K + H - 84}h-30.800zM${X - 25} 100h50v9h-50zM${X - 21} 114h42v7h-42z"/></g><path d="${star(X, 54, 21)}" fill="#17397f"/><path d="M${X - 11} 122h5v${K - 122}h-5z" fill="#ffe0a0" opacity=".55"/>`;
  let raw = ''; if (bisque) { let k = 0; raw = inner.replace(/<defs>.*?<\/defs>/, '').replace(/fill="url[^"]*"/g, 'fill="none"').replace(/fill="rgb[^"]*"/g, () => `fill="${['#a65c43', '#ad6249', '#9f573f'][k++ % 3]}"`).replace(/#17397f|#cf8f2e/g, '#6d3120').replace(/ class="[^"]*"| style="[^"]*"/g, ''); }
  return { n: r.tiles, svg: `<svg class="logo" viewBox="0 0 ${W} ${K + H}" role="img" aria-label="Llavisé" style="--n:${r.tiles}">${key}<g transform="translate(0 ${K})">${raw}${bisque ? inner.replace(/<rect[^>]*fill="#a59a86"\/>/, '') : inner}</g></svg>` };
}
