// Every word that somebody of this city painted, chalked, stencilled or wrote: no computer's typeface anywhere on a wall. The strokes are in js/trazos.js and
// js/letras.js; here a brush, a chalk, a cut stencil or a pen goes over them. Two equal letters are never quite equal, the gaps are judged by eye (by the
// white between two letters, not by a fixed step), paint is thin where the brush lands and heavy where it leaves, and it wears as its wall wears.
//   escribe(ctx, 'Yemas', x, y, h, { mano, col, al, max, ... })   one line: y its baseline, h the height of a capital in pixels. Gives its width.
//   rotula(ctx, x, y, w, h, [{ t, k, mano, col }, ...], o)        lines fitted into a box, k their relative heights
//   mide('Yemas', h, { mano })                                     its width
//   lienzo(w, h, draw)                                             a canvas of that size, of twice the pixels on the high qualities; draw(ctx, w, h) sees the small one
// Hands: romana (thick and thin, with serifs: shop fronts), bodega (heavy, with wedge ends), brocha (one stroke of a flat brush, small letters too), palo (plain
// block, for tape and plates), tiza (chalk), ligada (joined brush script), pluma (joined pen), bastarda (slanted broad pen), gotica (the Office's book hand,
// with red initials), plantilla (stencil).
import { LETRAS } from './letras.js';
import { PALO, PALO_MIN, SIGNOS, TILDES, LLEVA, LIGADA, LIGADA_MAY, GOTICA, LOMBARDA } from './trazos.js';
import { Q, rng } from './core.js';

const { PI, sin, cos, min, max, abs, hypot, round, floor, ceil, sqrt, exp } = Math, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t, sua = t => (t = min(1, max(0, t)), t * t * (3 - 2 * t));
export const semilla = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const fino = () => Q.level === 'high' || Q.level === 'ultra';
/** How many canvas pixels stand for one, so that the big qualities have twice the letters' sharpness and the phone's textures stay as they were. */
export const nitidez = (w = 1, h = 1, tope = 4096) => fino() ? min(2, max(1, tope / max(w, h))) : 1;
export function lienzo(w, h, draw, tope) { const k = nitidez(w, h, tope), c = document.createElement('canvas'); c.width = round(w * k); c.height = round(h * k); const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); draw(g, w, h); return c; }

// ---------------------------------------------------------------- the hands. w: width of the stroke; h: how much of it is left on a level stroke; a: how much paint at the start and the end;
// f: flare of the ends; cap: 0 cut square, 1 round; cz: slant of the cut; t: tremble; el: lean; an: narrowing; sp: white between letters; esp: a blank between words
const MANOS = {
  brocha: { may: PALO, min: PALO_MIN, w: 21, h: 0.46, ch: 0.42, a: [0.84, 1.12], cap: 0.4, cz: 0.3, t: 2.2, el: 0.15, an: 0.94, sp: 14, esp: 40, bote: 2.6, gira: 1.5 },
  bodega: { may: PALO, w: 20, h: 0.5, ch: 0.06, a: [1, 1.02], f: 0.62, cap: 0.1, cz: 0, t: 1.1, el: 0, an: 0.86, sp: 15, esp: 40, bote: 1, gira: 0.7 },
  palo: { may: PALO, min: PALO_MIN, w: 18, h: 0.86, a: [0.97, 1.03], cap: 0.12, cz: 0.02, t: 0.9, el: 0, an: 0.8, sp: 14, esp: 36, bote: 0.8, gira: 0.5 },
  tiza: { may: PALO, min: PALO_MIN, w: 10.5, h: 0.95, a: [0.8, 1.08], cap: 0.8, cz: 0.1, t: 4, el: 0.05, an: 0.9, sp: 17, esp: 42, bote: 5, gira: 2.6 },
  bastarda: { may: PALO, min: PALO_MIN, nib: 14.5, ang: 0.72, canto: 1.7, t: 1.5, el: 0.2, an: 0.8, sp: 13, esp: 34, bote: 1.4, gira: 0.7 },
  gotica: { may: LOMBARDA, min: GOTICA, nib: 15.5, ang: 0.74, canto: 1.5, t: 0.9, el: 0, an: 0.94, sp: 9.5, esp: 32, bote: 0.7, gira: 0.4, may_: { nib: 0, w: 17, h: 0.9, bulto: 1, a: [1, 1], cap: 0.5, cz: 0, t: 1.6, an: 0.86, sp: 11 } },
  ligada: { liga: 1, w: 15, fino: 5.2, a: [0.95, 1.08], cap: 0.9, t: 1.5, el: 0.36, an: 0.96, sp: 8, esp: 36, bote: 0.8 },
  pluma: { liga: 1, w: 6.4, fino: 2.8, a: [0.9, 1.1], cap: 1, t: 3, el: 0.42, an: 1.02, sp: 9, esp: 40, bote: 2.4 },
  romana: { sol: 1, may: LETRAS, w: 19, h: 0.6, a: [1, 1], f: 0.4, cap: 0.1, t: 1.05, el: 0, an: 0.94, sp: 15, esp: 36, bote: 0.9, gira: 0.7 },
  plantilla: { sol: 1, may: LETRAS, corta: 1, w: 19, h: 0.6, a: [1, 1], cap: 0.1, t: 0.5, el: 0, an: 0.94, sp: 15, esp: 40, bote: 1.2, gira: 0.5 },
};
/** A hand with something of its own changed: mano('bodega', { w: 24 }). */
export function mano(base, o) { const k = base + JSON.stringify(o); if (!MANOS[k]) MANOS[k] = { ...MANOS[base], ...o }; return k; }

// ---------------------------------------------------------------- strokes into ink
const TRAZO = new Map();   // text of a stroke -> its points
const lee = s => TRAZO.get(s) ?? TRAZO.set(s, s.trim().split(' ').map(p => { const e = p.endsWith('!'), [x, y] = (e ? p.slice(0, -1) : p).split(','); return [+x, +y, e]; })).get(s);
/** A soft line through the points: [[x, y, corner?], ...] sampled about every step. */
function suave(P, step = 5) {
  const n = P.length, o = [[P[0][0], P[0][1]]]; if (n === 2) { const L = hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), k = max(1, ceil(L / 9)); for (let i = 1; i <= k; i++) o.push([mix(P[0][0], P[1][0], i / k), mix(P[0][1], P[1][1], i / k)]); return o; }
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push(max(1e-3, sqrt(hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]))));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? null : [0, 1].map(k => ((P[i][k] - P[i - 1][k]) / d[i - 1] * d[i] + (P[i + 1][k] - P[i][k]) / d[i] * d[i - 1]) / (d[i - 1] + d[i])));
  m[0] = [0, 1].map(k => 1.5 * (P[1][k] - P[0][k]) / d[0] - 0.5 * m[1][k]); m[n - 1] = [0, 1].map(k => 1.5 * (P[n - 1][k] - P[n - 2][k]) / d[n - 2] - 0.5 * m[n - 2][k]);
  for (let i = 0; i < n - 1; i++) { const k = max(2, ceil(d[i] * d[i] / step)), h = d[i]; for (let j = 1; j <= k; j++) { const t = j / k, a = t * t, b = a * t, A = 2 * b - 3 * a + 1, B = b - 2 * a + t, C = 3 * a - 2 * b, D = b - a; o.push([0, 1].map(q => A * P[i][q] + B * h * m[i][q] + C * P[i + 1][q] + D * h * m[i + 1][q])); } } return o;
}
/** The same, broken at its corners. */
function tramos(P) { const o = []; let a = 0; for (let i = 1; i < P.length; i++) if (i === P.length - 1 || P[i][2]) { o.push(suave(P.slice(a, i + 1))); a = i; } return o; }

/** One stroke of tool H over the points: closed outlines, all turning the same way, added to out. ends: the parts of the stroke, for the hairs of the brush. */
function pincelada(P, H, r, out, pelo) {
  if (P.length === 2 && hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) < 6) { const [x, y] = P[0], q = H.nib ? H.nib * 0.62 : max(4.4, H.w * 0.56), n = H.nib ? 4 : 9, a = H.nib ? H.ang : r() * 7; out.push(Array.from({ length: n }, (_, i) => { const t = a + i / n * PI * 2, k = q * (0.92 + r() * 0.16); return [x + cos(t) * k, y + sin(t) * k]; })); return; }   // a dot
  const T = tramos(P), len = T.map(s => { let l = 0; for (let i = 1; i < s.length; i++) l += hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return l; }), S = max(1, len.reduce((a, b) => a + b, 0)), f1 = r() * 7, f2 = r() * 7, el = H.el || 0, baja = hypot(el, 1); let at = 0;
  if (H.nib) {   // a broad nib: a flat bar that never turns
    const a = H.ang + (r() - 0.5) * 0.05, u = [cos(a) * H.nib / 2, -sin(a) * H.nib / 2], v = [sin(a) * H.canto / 2, cos(a) * H.canto / 2], C = [[u[0] + v[0], u[1] + v[1]], [u[0] - v[0], u[1] - v[1]], [-u[0] - v[0], -u[1] - v[1]], [-u[0] + v[0], -u[1] + v[1]]], bar = p => { const q = C.map(c => [p[0] + c[0], p[1] + c[1]]); out.push(area(q) > 0 ? q : q.reverse()); };
    for (const s of T) { const L = [], R = []; for (let i = 0; i < s.length; i++) { const p = s[max(0, i - 1)], q = s[min(s.length - 1, i + 1)], nx = q[1] - p[1], ny = p[0] - q[0]; let b = -1e9, w = 1e9, B, W; for (const c of C) { const z = c[0] * nx + c[1] * ny; if (z > b) { b = z; B = c; } if (z < w) { w = z; W = c; } } L.push([s[i][0] + B[0], s[i][1] + B[1]]); R.push([s[i][0] + W[0], s[i][1] + W[1]]); } bar(s[0]); bar(s.at(-1)); out.push([...L, ...R.reverse()]); } return;
  }
  T.forEach((s, k) => {
    const n = s.length, t = [], w = []; let d = at; at += len[k];
    for (let i = 0; i < n; i++) { const p = s[max(0, i - 1)], q = s[min(n - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1; t.push([dx / l, dy / l]); if (i) d += hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const e = d / S, tx = H.ch == null ? abs(dx / l) : abs(dx / l * cos(H.ch) - dy / l * sin(H.ch));
      let W = H.fino ? mix(H.fino, H.w, sua(((dy - dx * el) / l / baja + 0.12) / 0.95)) : H.w * mix(1, H.h, tx ** 1.6);
      W *= mix(H.a[0], H.a[1], sua(e)) * (1 + 0.035 * sin(d * 0.11 + f1) + 0.025 * sin(d * 0.27 + f2)); if (H.f) W *= 1 + H.f * (exp(-((d / 11) ** 2)) + exp(-(((S - d) / 11) ** 2))) * (S > 34 ? 1 : 0.35); if (H.bulto) W *= S > 60 ? mix(0.3, 1.18, sin(PI * min(1, max(0, e))) ** 0.8) : 0.42; w.push(W); }
    for (let q = 0; q < (H.fino ? 2 : 1) && n > 4; q++) { let a = w[0]; for (let i = 1; i < n - 1; i++) { const b = w[i]; w[i] = (a + 2 * b + w[i + 1]) / 4; a = b; } }
    const L = [], R = [], tapa = (i, dir, first) => { const e = H.cap * (first ? 1 : 0.85), c = (H.cz || 0) * (0.6 + r() * 0.8) * (first ? 1 : -0.6), hw = w[i] / 2, [x, y] = s[i], [a, b] = t[i], o = []; for (let j = -3; j <= 3; j++) { const g = j / 3 * PI / 2 * dir, U = hw * sin(g), V = (dir * e * sqrt(max(0, cos(g))) + c * sin(g)) * hw * (1 + (r() - 0.5) * 0.12); o.push([x + a * V + b * -U, y + b * V + a * U]); } return o; };
    for (let i = 0; i < n; i++) { const [a, b] = t[i], h = w[i] / 2; L.push([s[i][0] + b * h, s[i][1] - a * h]); R.push([s[i][0] - b * h, s[i][1] + a * h]); }
    out.push([...L.slice(1, -1), ...tapa(n - 1, 1, false), ...R.slice(1, -1).reverse(), ...tapa(0, -1, true)]);
    if (pelo && n > 3 && H.w > 8) for (let j = 0; j < 4; j++) { const q = (r() - 0.5) * 0.72, a = floor(r() * n * 0.55), b = min(n - 1, a + 2 + floor(r() * n * 0.7)), l = []; for (let i = a; i <= b; i++) l.push([s[i][0] + t[i][1] * w[i] * q, s[i][1] - t[i][0] * w[i] * q]); if (l.length > 1) pelo.push(l); }
  });
}
const area = q => { let a = 0; for (let i = 0; i < q.length; i++) { const p = q[i], n = q[(i + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; } return a; };
const blando = L => { const p = new Path2D(); for (const q of L) { const n = q.length; if (n < 6) { p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < n; i++) p.lineTo(q[i][0], q[i][1]); p.closePath(); continue; } p.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2); for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } p.closePath(); } return p; };   // the soft edge of wet paint
const camino = L => { const p = new Path2D(); for (const q of L) { p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]); p.closePath(); } return p; }, raya = L => { const p = new Path2D(); for (const q of L) { p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]); } return p; };

/** The drawn capitals of js/letras.js, flattened, each version a little out of true. */
function contorno(d, r, k) {
  const N = d.match(/[MLQZ]|-?[\d.]+/g), out = []; let i = 0, x = 0, y = 0, c = '', cur = null; const num = () => +N[i++], put = (a, b) => cur.push([a, b]);
  while (i < N.length) { if (/[MLQZ]/.test(N[i])) c = N[i++]; if (c === 'Z') { continue; } if (c === 'M') { x = num(); y = num(); cur = [[x, y]]; out.push(cur); c = 'L'; } else if (c === 'L') { const a = num(), b = num(), n = max(1, floor(hypot(a - x, b - y) / 16)); for (let j = 1; j <= n; j++) put(mix(x, a, j / n), mix(y, b, j / n)); x = a; y = b; } else { const a = num(), b = num(), e = num(), f = num(), n = max(2, ceil(hypot(e - x, f - y) / 5)); for (let j = 1; j <= n; j++) { const t = j / n, u = 1 - t; put(u * u * x + 2 * u * t * a + t * t * e, u * u * y + 2 * u * t * b + t * t * f); } x = e; y = f; } }
  const p = [r() * 7, r() * 7, r() * 7, r() * 7]; for (const q of out) for (const v of q) { const [X, Y] = v; v[0] = X + k * (sin(Y * 0.061 + p[0]) + 0.6 * sin(X * 0.09 + Y * 0.13 + p[1])); v[1] = Y + k * (sin(X * 0.055 + p[2]) + 0.5 * sin(Y * 0.1 - X * 0.12 + p[3])); } return out;
}
// where a stencil is held together
const PUENTES = { A: [[36, -100, 8, 72]], B: [[27, -110, 6, 120]], C: [[42, -112, 7, 124]], D: [[30, -110, 6, 120]], E: [[28, -110, 6, 120]], F: [[28, -110, 6, 120]], G: [[42, -112, 7, 124]], H: [[44, -70, 7, 40]], L: [[27, -14, 6, 20]], O: [[40, -112, 7, 124]], P: [[27, -110, 6, 80]], Q: [[40, -112, 7, 124]], R: [[27, -110, 6, 80]], S: [[29, -112, 7, 124]], U: [[42, -20, 7, 30]], K: [[27, -70, 6, 40]], T: [[8, -110, 0, 0]], 0: [[29, -112, 7, 124]], 2: [[28, -112, 6, 40]], 3: [[26, -112, 7, 124]], 6: [[29, -112, 7, 124]], 8: [[29, -112, 7, 124]], 9: [[29, -112, 7, 124]], 4: [[14, -80, 6, 60]] };
PUENTES['Á'] = PUENTES.A; PUENTES['É'] = PUENTES.E; PUENTES['Ó'] = PUENTES.O; PUENTES['Ú'] = PUENTES.U;

const FRANJAS = 15, Y0 = -112, DY = 10;       // the white between letters is judged at fifteen heights
const perfil = L => { const a = new Float32Array(FRANJAS).fill(1e6), b = new Float32Array(FRANJAS).fill(-1e6); let x0 = 1e6, x1 = -1e6; const pon = (x, y) => { const i = floor((y - Y0) / DY); if (i >= 0 && i < FRANJAS) { if (x < a[i]) a[i] = x; if (x > b[i]) b[i] = x; } }; for (const q of L) for (let i = 0; i < q.length; i++) { const p = q[i], n = q[(i + 1) % q.length], k = max(1, ceil(abs(n[1] - p[1]) / 6)); for (let j = 0; j < k; j++) pon(mix(p[0], n[0], j / k), mix(p[1], n[1], j / k)); if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; } let xi = 1e6, xd = -1e6; for (let i = 0; i < 12; i++) { if (a[i] < xi) xi = a[i]; if (b[i] > xd) xd = b[i]; } return { a, b, x0, x1, xi: xi > 1e5 ? x0 : xi, xd: xd < -1e5 ? x1 : xd }; };

const GLIFOS = new Map(), GEMELAS = 3;
/** A letter of a hand, one of its three versions: outline, hairs, and how it stands against its neighbours. */
function glifo(ch, H, id, v) {
  const key = id + ch + v; let g = GLIFOS.get(key); if (g) return g; const r = rng(semilla(key) | 1); let L = [], pelo = [], corta = null; const up = ch.toUpperCase(), sol = H.sol && LETRAS[H.min?.[ch] ? ch : up];
  if (sol) { L = contorno(sol[3], r, H.t); if (H.corta) corta = PUENTES[up]; const e = H.an; for (const q of L) for (const p of q) p[0] = p[0] * e - p[1] * (H.el || 0); }
  else {
    let base = ch, tilde = null; if (LLEVA[ch]) [base, tilde] = LLEVA[ch]; if (!H.min && base !== 'ı') base = base.toUpperCase(); if (base === 'ı' && !(H.min?.ı)) base = H.min ? 'i' : 'I';
    const mayor = !!H.may?.[base] && !/[a-z]/.test(base), G = H.min?.[base] ?? H.may?.[base] ?? SIGNOS[base] ?? SIGNOS['·'], K = mayor && H.may_ ? { ...H, ...H.may_ } : H, sg = !H.min?.[base] && !H.may?.[base]; let S = G.split('|').map(lee); if (base === 'i' && tilde) S = S.slice(0, 1);
    let w = 0; for (const s of S) for (const p of s) w = max(w, p[0]); if (tilde) { const gordo = max(0, (K.nib ? 0 : K.w) - 12), lift = (mayor ? -40 : /[ld]/.test(base) ? -30 : 0) - gordo * 0.55, z = tilde === "'" ? 1 + gordo * 0.05 : 1; S = [...S, ...TILDES[tilde].split('|').map(s => lee(s).map(([x, y]) => [x * z + w / 2, (y + 74) * z - 74 + lift, false]))]; }
    const j = K.t, Kd = sg && K.bulto ? { ...K, bulto: 0, w: 13 } : K; for (const s of S) { const punto = s.length === 2 && hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) < 6; const P = s.map(([x, y, e]) => { const X = x + (r() - 0.5) * j * 2, Y = y + (r() - 0.5) * j * 2; return [X * K.an - Y * (K.el || 0), Y, e]; }); pincelada(P, punto && !K.nib ? { ...Kd, f: 0, h: 1, bulto: 0, cap: 0.95, cz: 0, w: max(9, K.w * 1.05) } : Kd, r, L, pelo); }
  }
  g = { p: (sol || H.nib ? camino : blando)(L), pelo: pelo.length ? raya(pelo) : null, corta, ...perfil(L), pr: L }; GLIFOS.set(key, g); return g;
}
const PARES = new Map();
/** How far the second letter stands from the first, so that the white between them looks the same as between any other two. */
function hueco(A, B, H, key) {
  let d = PARES.get(key); if (d != null) return d; const T = H.sp, G = T * 2.3, m = 3.2, blanco = d => { let s = 0, n = 0, z = 1e6; for (let i = 1; i < 12; i++) { const a = A.b[i], b = B.a[i], g = a < -1e5 && b > 1e5 ? null : (b > 1e5 ? B.x1 : b) + d - (a < -1e5 ? A.x0 : a); if (g == null) continue; const near = min(g, b > 1e5 || a < -1e5 ? G : g); z = min(z, near); s += min(near, G); n++; } return n ? [s / n, z] : [G, G]; };
  let lo = A.x0 - B.x1 - 40, hi = A.x1 - B.x0 + 60; for (let i = 0; i < 13; i++) { const q = (lo + hi) / 2, [s, z] = blanco(q); if (s < T || z < m) lo = q; else hi = q; } PARES.set(key, d = hi); return d;
}

// ---------------------------------------------------------------- lines of writing. Everything here is in units of a capital 100 high
/** Lays a line: { it: [{ p, pelo, corta, m: [x, y, turn, sx, sy], ch }], w, x0 } */
const sabe = ch => PALO[ch] || PALO_MIN[ch] || SIGNOS[ch] || LLEVA[ch] || LETRAS[ch];
function compone(text, id, o = {}) {
  const H = MANOS[id]; if (H.liga) return enlaza(text, H, o); const r = rng(semilla(text + id + (o.semilla ?? '')) | 1), it = [], used = {}, C = [...text], sp = o.esp ?? 0; let x = 0, prev = null, pk = '', gap = 0;
  for (const ch0 of C) { if (ch0 === ' ') { gap += H.esp * (o.blanco ?? 1); continue; } const ch = ch0; if (!sabe(ch)) console.warn('rotulo: no letter for', ch, 'in', text); const v = used[ch] = used[ch] == null ? floor(r() * GEMELAS) : (used[ch] + 1) % GEMELAS, g = glifo(ch, H, id, v), k = id + ch + v;
    if (prev) { x += gap ? prev.xd + gap - g.xi : hueco(prev, g, H, pk + '|' + k); x += gap ? sp * 1.6 : sp; } else x = -g.x0; const b = H.bote, e = 1 + (r() - 0.5) * 0.045 * (b > 2 ? 1.6 : 1); it.push({ ...g, m: [x + (r() - 0.5) * 1.2, (r() - 0.5) * b, (r() - 0.5) * (H.gira ?? 0) * 2 * PI / 180, e, e], ch }); prev = g; pk = k; gap = 0; }
  const z = it.at(-1); return { it, w: z ? z.m[0] + z.x1 : 0 };
}
/** The joined hand: a word is one long line. */
function enlaza(text, H, o) {
  const r = rng(semilla(text + H.w + (o.semilla ?? '')) | 1), L = [], pelo = [], bend = o.arco ? (x, y) => { const a = x / o.arco; return [(o.arco - y) * sin(a), o.arco - (o.arco - y) * cos(a)]; } : null, W = []; let X = 0, out = null, end = 0, trasMay = false; const el = H.el, tr = H.t;
  const traza = P => { const Q2 = P.map(([x, y, e]) => { const s = x * H.an - y * el; return [s, y, e]; }); W.push(Q2); }, C = [...text];
  for (let c = 0; c < C.length; c++) {
    let ch = C[c]; if (ch === ' ') { X = end + H.esp * (o.blanco ?? 1); out = null; continue; } let tilde = null; if (LLEVA[ch]) [ch, tilde] = LLEVA[ch];
    let G = LIGADA[ch] ?? LIGADA_MAY[ch], suelta = false; const mayor = !!LIGADA_MAY[ch]; if (!G) { const src = PALO[ch] ?? SIGNOS[ch] ?? SIGNOS['·'], K = 0.82; const S = src.split('|').map(lee), dx = (out ? end + H.sp * 1.4 : X), y0 = (r() - 0.5) * H.bote; let mx = 0; for (const s of S) { traza(s.map(([x, y, e]) => (mx = max(mx, x), [dx + x * K * 0.9, y * (PALO[ch] ? K : 0.9) + y0, e]))); } end = dx + mx * K * 0.9; X = end + H.sp * 1.4; out = null; continue; }
    if (G[0] === '.') { suelta = true; G = G.slice(1); } let entra = null; if (G[0] === '@') { const i = G.indexOf(' '); entra = G.slice(1, i).split(',').map(Number); G = G.slice(i + 1); }
    const [cuerpo, tras] = G.split(';'), jit = () => (r() - 0.5) * tr * 2, est = 1 + (r() - 0.5) * 0.09, S = cuerpo.split('|').map(s => lee(s).map(([x, y, e]) => [x * est + jit(), y + jit() * 0.8, e])), Z = tras ? tras.split('|').map(s => lee(s).map(([x, y, e]) => [x * est + jit(), y + jit(), e])) : [];
    if (out && out[1] < -28 && !entra && S[0].length > 2 && S[0][0][1] > -28) { if (ch === 'e') S[0][0] = [9, -31, false]; else S[0].shift(); } const first = S[0], In = entra ?? [first[0][0], first[0][1]]; if (entra && out && out[1] < -28) { In[0] = 21; In[1] = -47; } let dx; const lado = S.flat(), izq = min(...lado.map(p => p[0]));
    if (out) dx = out[0] - In[0] + H.sp * 0.62 + 0.24 * abs(out[1] - In[1]) + (out[1] < -28 && 'hlbk'.includes(ch) ? 15 : 0); else dx = X - izq + (c && C[c - 1] !== ' ' ? H.sp : 0);
    for (const s of [...S, ...Z]) for (const p of s) p[0] += dx; const I = [In[0] + dx, In[1]];
    if (out) { const d = hypot(I[0] - out[0], I[1] - out[1]), t2 = entra ? (out[1] < -28 ? [0.95, -0.25] : [0.25, -1]) : (() => { const a = first[0], b = first[1]; const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return b[1] > a[1] ? [0.55, -0.9] : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })(), j = [[out[0], out[1], false]]; for (let i = 1; i < 6; i++) { const t = i / 6, a = t * t, b = a * t; j.push([0, 1].map(q => (2 * b - 3 * a + 1) * out[q] + (b - 2 * a + t) * d * out[2 + q] + (3 * a - 2 * b) * I[q] + (b - a) * d * t2[q])); } j.push([I[0], I[1], false]); traza(j); }
    else if (!mayor && !entra && !trasMay && first[1][1] > first[0][1]) traza([[I[0] - 13, I[1] + 17], [I[0] - 5, I[1] + 5], I]);
    trasMay = false; for (const s of S) traza(s); for (const s of Z) traza(s); if (tilde) { const w = max(...S[0].map(p => p[0])) + (S.length > 1 ? 0 : -2), l = mayor ? -36 : 0, cx = (izq + dx + w) / 2 + 3; for (const s of TILDES[tilde].split('|')) traza(lee(s).map(([x, y]) => [x + cx, y + l + 8, false])); }
    const q = S.at(-1), a = q.at(-2), b = q.at(-1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; end = max(...lado.map(p => p[0])); out = suelta ? null : [b[0], b[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (suelta) { const low = lado.filter(p => p[1] > -64).map(p => p[0]); X = max(...low) + H.sp * 0.9; trasMay = true; } else X = end + H.sp;
  }
  if (o.rubrica) { const w = end, k = o.rubrica === true ? 1 : o.rubrica; W.push([[w * H.an - 8, 16], [w * H.an * 0.55, 23], [w * H.an * 0.06, 27], [w * H.an * 0.12, 34], [w * H.an * 0.62, 32 + 3 * k]]); }
  const y0 = r() * 7; for (const P of W) { for (const p of P) { p[1] += sin(p[0] * 0.013 + y0) * H.bote; if (bend) [p[0], p[1]] = bend(p[0] - (o.medio ?? 0), p[1]); } pincelada(P, H, r, L, pelo); } const pf = perfil(L), x0 = bend ? 0 : pf.x0; return { it: [{ p: blando(L), pelo: pelo.length ? raya(pelo) : null, m: [-x0, 0, 0, 1, 1], ch: '', x0: pf.x0, x1: pf.x1, pr: L }], w: bend ? end : pf.x1 - pf.x0 };
}
/** Bends a line of letters round a circle of radius R (in units): R > 0 over the top, R < 0 under, reading left to right. */
function curva(l, R) { const c = l.w / 2; for (const g of l.it) { const mid = g.m[0] + (g.x0 + g.x1) / 2, a = (mid - c) / R, off = (g.x0 + g.x1) / 2, y = g.m[1]; g.m = [R * sin(a) - off * cos(a), R - R * cos(a) - off * sin(a) + y, a + g.m[2], g.m[3], g.m[4]]; } return l; }

// ---------------------------------------------------------------- how paint wears: small sheets of holes, made once
const HOJAS = new Map();
function hoja(kind) {
  if (HOJAS.has(kind)) return HOJAS.get(kind); const N = fino() ? 256 : 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), D = g.createImageData(N, N), r = rng(semilla(kind)), oct = (fx, fy) => { const A = new Float32Array(fx * fy).map(() => r()); return (x, y) => { const u = x / N * fx, v = y / N * fy, i = floor(u), j = floor(v), a = sua(u - i), b = sua(v - j), i1 = (i + 1) % fx, j1 = (j + 1) % fy; return mix(mix(A[j * fx + i], A[j * fx + i1], a), mix(A[j1 * fx + i], A[j1 * fx + i1], a), b); }; };
  const K = { madera: [[5, 40, 0.5], [16, 110, 0.35], [60, 128, 0.15], 0.66, 0.71], cal: [[7, 7, 0.45], [19, 19, 0.35], [64, 64, 0.2], 0.665, 0.7], papel: [[9, 9, 0.2], [70, 70, 0.4], [128, 128, 0.4], 0.6, 0.86], tiza: [[12, 12, 0.12], [90, 90, 0.38], [128, 128, 0.5], 0.44, 0.78], chapa: [[9, 9, 0.5], [30, 30, 0.35], [90, 90, 0.15], 0.72, 0.745], oro: [[22, 22, 0.45], [60, 60, 0.3], [128, 128, 0.25], 0.71, 0.76], tela: [[8, 8, 0.4], [128, 60, 0.3], [60, 128, 0.3], 0.56, 0.8], sello: [[6, 6, 0.42], [40, 40, 0.38], [120, 120, 0.2], 0.53, 0.68], nube: [[4, 4, 0.5], [9, 9, 0.3], [22, 22, 0.2], 0.3, 0.8] }[kind], [a, b, d, lo, hi] = K, f = [a, b, d].map(q => oct(q[0], q[1]));
  for (let y = 0, i = 3; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const n = f[0](x, y) * a[2] + f[1](x, y) * b[2] + f[2](x, y) * d[2]; D.data[i] = 255 * sua((n - lo) / (hi - lo)); } g.putImageData(D, 0, 0); HOJAS.set(kind, c); return c;
}
/** Takes paint away from the whole of ctx, as that wall would. k: how much, 0 to 1; size: pixels a sheet of holes covers. */
export function gasta(g, kind, k, size, r = Math.random, op = 'destination-out', col = null) {
  const h = hoja(kind); let s = h; if (col) { s = document.createElement('canvas'); s.width = s.height = h.width; const q = s.getContext('2d'); q.drawImage(h, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, h.width, h.width); }
  const p = g.createPattern(s, 'repeat'), z = size / h.width; g.save(); g.globalCompositeOperation = op; g.globalAlpha = k; g.translate(-r() * size, -r() * size); g.scale(z, z); g.fillStyle = p; g.fillRect(0, 0, g.canvas.width / z + 512, g.canvas.height / z + 512); g.restore();
}

// ---------------------------------------------------------------- paint
let CAPA = null, suelta = 0; const capa = (w, h) => { const c = CAPA ??= document.createElement('canvas'); if (c.width < w || c.height < h) { c.width = max(c.width, w); c.height = max(c.height, h); } clearTimeout(suelta); suelta = setTimeout(() => { if (CAPA) CAPA.width = CAPA.height = 1; CAPA = null; }, 4000); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); return g; };
const claro = (c, k) => { const m = /^#(..)(..)(..)$/.exec(c.length === 4 ? '#' + [...c.slice(1)].map(q => q + q).join('') : c); if (!m) return c; return `rgb(${m.slice(1).map(v => { const n = parseInt(v, 16); return round(k > 0 ? n + (255 - n) * k : n * (1 + k)); })})`; };
export const mide = (text, h, o = {}) => compone(text, o.mano ?? 'romana', o).w * h / 100;
/**
 * One line of lettering. mano, col, al: 'centro' | 'izq' | 'der', max: the width it may take (narrowed a little first, then made smaller),
 * esp: more or less white between letters, arco: radius in pixels of the circle it goes round (over: +, under: -), giro: turn, semilla,
 * sombra: { x, y, col } a shade the painter gives it, in hundredths of h; filete: { w, col } a line round it; oro: true, gold leaf; canto: a light on the upper edge,
 * tallado: cut into stone; mayus: colour of its capitals (red initials); gasto: 'madera' | 'cal' | 'papel' | 'tiza' | 'chapa' | 'oro' | 'tela' | 'sello', and k: how worn;
 * pelos: how much the hairs of the brush show; corre: how much the paint has run; rubrica: a flourish under a joined word; op: opacity.
 */
export function escribe(c, text, x, y, h, o = {}) {
  text = String(text); const id = o.mano ?? 'romana', H = MANOS[id], r = rng(semilla(text + id + (o.semilla ?? '')) | 1); let u = h / 100, l = compone(text, id, o), sx = 1; if (!l.it.length) return 0;
  if (o.max && l.w * u > o.max) { const q = o.max / (l.w * u); sx = max(q, H.liga ? 0.9 : 0.82); u *= q / sx; } const w = l.w * u * sx, arc = o.arco ? o.arco / u : 0; if (arc) { if (H.liga) l = compone(text, id, { ...o, arco: arc, medio: l.w / 2 }); else curva(l, arc); }
  const al = arc ? 0 : o.al === 'izq' ? 0 : o.al === 'der' ? -w : -w / 2, M = c.getTransform().translate(x, y); if (o.giro) M.rotateSelf(o.giro * 180 / PI); M.translateSelf(al, 0).scaleSelf(u * sx, u); const S = o.sombra, e = max(S ? max(abs(S.x), abs(S.y)) : 0, o.filete ? o.filete.w : 0) + 12;
  let a = 1e9, b = 1e9, d = -1e9, f = -1e9; const ext = (X, Y) => { const p = M.transformPoint({ x: X, y: Y }); a = min(a, p.x); b = min(b, p.y); d = max(d, p.x); f = max(f, p.y); }; for (const g of l.it) { const [mx, my, t] = g.m, C = cos(t), Z = sin(t), y1 = 45 + (o.corre ? 120 : 0); for (const X of [g.x0 - e, g.x1 + e]) for (const Y of H.liga && arc ? [min(...g.pr.flat().map(p => p[1])) - e, max(...g.pr.flat().map(p => p[1])) + e] : [-135 - e, y1 + e]) ext(mx + X * C - Y * Z, my + X * Z + Y * C); }
  a = max(0, floor(a)); b = max(0, floor(b)); d = min(c.canvas.width, ceil(d)); f = min(c.canvas.height, ceil(f)); const cw = d - a, chh = f - b; if (cw < 1 || chh < 1) return w;
  const g = capa(cw, chh), px = hypot(M.a, M.b) * 100, en = (dx, dy, F) => { for (const q of l.it) { g.setTransform(M.a, M.b, M.c, M.d, M.e - a, M.f - b); g.translate(dx, dy); g.translate(q.m[0], q.m[1]); if (q.m[2]) g.rotate(q.m[2]); if (q.m[3] !== 1) g.scale(q.m[3], q.m[4]); F(q); } }, solid = o.oro ? '#d9a93f' : o.col ?? '#1c1712';
  if (o.tallado) { const T = o.tallado; g.fillStyle = T.luz ?? 'rgba(255,250,236,.8)'; en(1.4, 3, q => g.fill(q.p)); g.fillStyle = solid; en(0, 0, q => g.fill(q.p)); g.globalCompositeOperation = 'source-atop'; g.fillStyle = T.hondo ?? 'rgba(0,0,0,.4)'; const n = 3; for (let i = 1; i <= n; i++) { g.globalAlpha = 0.5; en(0, 0, q => { g.save(); g.lineWidth = 5; g.strokeStyle = T.hondo ?? 'rgba(0,0,0,.45)'; g.translate(1.6 * i / n, 2.6 * i / n - 2.4); g.stroke(q.p); g.restore(); }); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  else {
    if (S) { const n = max(1, min(14, ceil(max(abs(S.x), abs(S.y)) * px / 100 / 1.3))); g.fillStyle = S.col; g.globalAlpha = S.op ?? 1; if (S.suelta) en(S.x, S.y, q => g.fill(q.p)); else for (let i = n; i > 0; i--) en(S.x * i / n, S.y * i / n, q => g.fill(q.p)); g.globalAlpha = 1; }
    if (o.filete) { g.strokeStyle = o.filete.col; g.lineWidth = o.filete.w * 2; g.lineJoin = 'round'; en(0, 0, q => g.stroke(q.p)); if (o.filete.hueco) { g.globalCompositeOperation = 'destination-out'; en(0, 0, q => g.fill(q.p)); g.globalCompositeOperation = 'source-over'; } }
    if (!o.filete?.hueco) { let F = solid; if (o.oro) { const pts = [[0, '#8a5a1c'], [0.12, '#d9a640'], [0.36, '#fff2c0'], [0.5, '#e2b34e'], [0.56, '#a8741f'], [0.7, '#e6bb58'], [0.9, '#fbe6a4'], [1, '#c08a30']]; F = g.createLinearGradient(0, -102, 0, 2); for (const [t, k] of pts) F.addColorStop(t, k); }
      const gordo = min(5, (1.6 - (H.fino ? mix(H.fino, H.w, 0.35) : H.nib ? H.nib * 0.6 : H.w * 0.7) * px / 100) * 100 / px);   // small writing is done with a heavier hand, or it is lost
      if (gordo > 0.25) { g.lineWidth = gordo; g.lineJoin = 'round'; } en(0, 0, q => { g.fillStyle = o.mayus && /[A-ZÁÉÍÓÚÑ]/.test(q.ch) ? o.mayus : F; g.fill(q.p); if (gordo > 0.25) { g.strokeStyle = g.fillStyle; g.stroke(q.p); } }); }
    g.globalCompositeOperation = 'source-atop';
    if (!o.oro && px > 20 && fino() && !o.filete?.hueco) { const k = o.pelos ?? 0.5; if (k) { g.lineCap = 'round'; en(0, 0, q => { if (!q.pelo) return; g.globalAlpha = 0.22 * k; g.lineWidth = 1.5; g.strokeStyle = claro(solid, 0.55); g.stroke(q.pelo); g.translate(1.3, 1.1); g.strokeStyle = claro(solid, -0.55); g.stroke(q.pelo); }); g.globalAlpha = 1; } }
    if (o.canto) { g.strokeStyle = o.canto; g.lineWidth = 2.2; en(1.6, 2, q => { g.globalAlpha = 0.6; g.stroke(q.p); }); g.globalAlpha = 1; }
    if (o.oro) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.16; g.fillStyle = '#5a3408'; const q = px * 0.86; for (let X = r() * -q; X < cw; X += q * (0.9 + r() * 0.2)) g.fillRect(X, 0, max(1, px * 0.012), chh); g.globalAlpha = 1; if (fino()) gasta(g, 'nube', 0.3, px * 3, r, 'source-atop', '#7a4a10'); }
    else if (o.nube !== 0 && fino()) gasta(g, 'nube', o.nube ?? 0.16, px * 4 + 40, r, 'source-atop', claro(solid, -0.6)); g.globalCompositeOperation = 'source-over';
    if (H.corta) { g.globalCompositeOperation = 'destination-out'; en(0, 0, q => { for (const z of q.corta ?? []) g.fillRect(z[0] * H.an, z[1], z[2], z[3]); }); g.globalCompositeOperation = 'source-over'; }
    if (o.corre) { g.fillStyle = solid; en(0, 0, q => { if (r() > o.corre) return; const X = mix(q.x0 + 6, q.x1 - 6, r()), z = 20 + r() * r() * 110, s = 1.3 + r() * 1.7; let y0 = null; for (const pol of q.pr) for (const p of pol) if (abs(p[0] - X) < 5 && (y0 == null || p[1] > y0)) y0 = p[1]; if (y0 == null) return; g.beginPath(); g.moveTo(X - s * 1.8, y0 - 3); g.quadraticCurveTo(X - s, y0 + 5, X - s * 0.8, y0 + z); g.arc(X, y0 + z, s * 1.25, PI, 0, true); g.quadraticCurveTo(X + s, y0 + 5, X + s * 1.8, y0 - 3); g.fill(); }); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); if (o.gasto) { const G = o.gasto, k = o.k ?? 0.8; gasta(g, G, k, G === 'tiza' || G === 'papel' ? max(110, min(256, px * 2.2)) : max(150, px * 3.4), r); if (G === 'tiza') gasta(g, 'nube', 0.42, max(60, px * 1.3), r); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = c.globalAlpha * (o.op ?? 1); c.drawImage(g.canvas, 0, 0, cw, chh, a, b, cw, chh); c.restore(); c.canvas.rotulos = (c.canvas.rotulos ?? 0) + 1; globalThis.__dice?.(c.canvas, text); /* for the tool that photographs every sign */ return w;
}
/** Lines fitted into a box: L = ['text' | { t, k: relative height, aire: white under it, ...what escribe takes }]. o: common to all; alto: the largest height of a capital, as a part of h. */
export function rotula(c, x, y, w, h, L, o = {}) {
  L = L.map(l => typeof l === 'string' ? { t: l } : l).map(l => ({ k: 1, ...o, ...l })); const aire = l => l.aire ?? (/[a-z]/.test(l.t) && (MANOS[l.mano ?? 'romana'].min || MANOS[l.mano ?? 'romana'].liga) ? 0.62 : 0.4); let sum = 0; L.forEach((l, i) => { sum += l.k * (1 + (i < L.length - 1 ? aire(l) : 0)); });
  let u = min(h / sum, h * (o.alto ?? 1) / max(...L.map(l => l.k))); const real = L.map(l => { const W = mide(l.t, u * l.k, l), q = w / W; return q < 0.82 ? q / 0.82 : 1; }), tot = L.reduce((s, l, i) => s + l.k * u * real[i] + (i < L.length - 1 ? l.k * u * aire(l) * (0.4 + 0.6 * real[i]) : 0), 0); let yy = y + (h - tot) / 2;
  L.forEach((l, i) => { const s = u * l.k * real[i]; yy += s; escribe(c, l.t, l.al === 'izq' ? x : l.al === 'der' ? x + w : x + w / 2, yy, s, { max: w, ...l }); yy += u * l.k * aire(l) * (0.4 + 0.6 * real[i]); }); return u;
}
/** A plate or a card with its lines (split by \n) in the hand o.mano. Under lines of capitals, the ones with small letters are written, not lettered: o.debajo. */
export function letrerillo(c, x, y, w, h, text, o = {}) {
  const L = String(text).split('\n'), alta = L.some(t => !/[a-zñáéíóú]/.test(t)); rotula(c, x, y, w, h, L.map(t => alta && /[a-zñáéíóú]/.test(t) ? { t, k: 0.62, mano: o.debajo ?? 'bastarda', esp: 0, oro: 0 } : { t }), o);
}
/** A line painted round a board by hand. o: { esquina: 'recta' | 'muesca' (bitten corners) | 'curva', semilla } */
export function marco(g, x, y, w, h, lw, col, o = {}) {
  const r = rng(semilla(`${w | 0}${h | 0}${o.semilla ?? ''}`) | 1), e = o.esquina === 'muesca' || o.esquina === 'curva' ? min(w, h) * 0.12 : 0, P = [], lado = (a, b, c, d) => { const n = max(3, round(hypot(c - a, d - b) / max(24, lw * 9))), t = lw * 0.22; for (let i = 0; i < n; i++) P.push([mix(a, c, i / n) + (i ? (r() - 0.5) * t : 0), mix(b, d, i / n) + (i ? (r() - 0.5) * t : 0)]); }, giro = (cx, cy, a0) => { if (!e) return; const s = o.esquina === 'muesca' ? -1 : 1; for (let i = 1; i < 6; i++) { const a = a0 + s * i / 6 * PI / 2; P.push([cx + cos(a) * e, cy + sin(a) * e]); } }, k = o.esquina === 'muesca';
  lado(x + e, y, x + w - e, y); giro(k ? x + w : x + w - e, k ? y : y + e, k ? PI : -PI / 2); lado(x + w, y + e, x + w, y + h - e); giro(k ? x + w : x + w - e, k ? y + h : y + h - e, k ? -PI / 2 : 0); lado(x + w - e, y + h, x + e, y + h); giro(k ? x : x + e, k ? y + h : y + h - e, k ? 0 : PI / 2); lado(x, y + h - e, x, y + e); giro(k ? x : x + e, k ? y : y + e, k ? PI / 2 : PI);
  g.save(); g.strokeStyle = col; g.lineJoin = g.lineCap = 'round'; g.lineWidth = lw; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.restore();
}
/** The numbers of the houses, 1 to 48, eight to a row: some fired on a tile, some on enamelled iron, some painted on a board of plaster. A canvas of 8 x 6 cells. */
export function numerosDeCasa() {
  return lienzo(512, 384, g => { for (let n = 1; n <= 48; n++) { const r = rng(n * 77), i = (n - 1) % 8, j = (n - 1) >> 3, k = [0, 1, 0, 2, 0, 3][floor(r() * 6)]; g.save(); g.translate(i * 64, j * 64); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); const t = String(n), S = { max: 40, semilla: n, pelos: 0.3 };
    if (k === 0) { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, 64, 64); const G = g.createLinearGradient(0, 0, 40, 64); G.addColorStop(0, 'rgba(255,255,255,.5)'); G.addColorStop(0.5, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(120,100,60,.2)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); const c = n % 5 ? '#1c4391' : '#1f6a4a'; marco(g, 4, 4, 56, 56, 3, c, { semilla: n }); marco(g, 8.5, 8.5, 47, 47, 1.1, '#d3972c', { semilla: n + 1 }); g.fillStyle = c; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.save(); g.translate(a * 64, b * 64); g.scale(a ? -1 : 1, b ? -1 : 1); g.beginPath(); g.moveTo(9, 9); g.quadraticCurveTo(19, 9, 18, 13); g.quadraticCurveTo(13, 12, 13, 18); g.quadraticCurveTo(9, 19, 9, 9); g.fill(); g.restore(); } escribe(g, t, 32, 45, 27, { mano: 'romana', col: '#17397f', ...S }); }
    else if (k === 1) { g.fillStyle = '#173a78'; g.fillRect(0, 0, 64, 64); marco(g, 5, 5, 54, 54, 2.4, '#f1ecdc', { esquina: 'curva', semilla: n }); escribe(g, t, 32, 45, 27, { mano: 'palo', col: '#f4efe0', ...S }); g.fillStyle = '#4a2413'; for (let q = 0; q < 5; q++) { const a = r() * 4 | 0, u = r() * 64; g.beginPath(); g.arc(a < 2 ? u : (a - 2) * 64, a < 2 ? a * 64 : u, 1 + r() * 4, 0, 7); g.fill(); } g.beginPath(); g.arc(32, 6, 1.8, 0, 7); g.arc(32, 58, 1.8, 0, 7); g.fill(); }
    else if (k === 2) { const M = n % 2 ? ['#5a3d24', '#e8dfc6', '#231d1a'] : ['#3a2718', '#2e5a49', '#efe4c4']; g.fillStyle = M[0]; g.fillRect(0, 0, 64, 64); g.fillStyle = M[1]; g.beginPath(); for (let q = 0; q < 28; q++) { const a = q / 28 * 4, d = a % 1, z = 5 + r() * (r() < 0.2 ? 6 : 2.2), [u, v] = [[d * 56 + 4, z], [64 - z, d * 56 + 4], [60 - d * 56, 64 - z], [z, 60 - d * 56]][a | 0]; q ? g.lineTo(u, v) : g.moveTo(u, v); } g.closePath(); g.fill(); gasta(g, 'madera', 0.35, 90, r, 'source-over', M[0]); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(2, 2, 60, 60); g.fillStyle = '#1c1410'; for (const y of [6, 58]) { g.beginPath(); g.arc(32, y, 1.7, 0, 7); g.fill(); } escribe(g, t, 32, 46, 31, { mano: 'brocha', col: M[2], gasto: 'cal', k: 0.5, ...S, max: 44 }); }
    else { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(90,90,100,.16)'; for (let q = 0; q < 6; q++) { g.lineWidth = 0.5 + r() * 2; g.beginPath(); g.moveTo(-4, r() * 64); g.bezierCurveTo(20, r() * 64, 44, r() * 64, 68, r() * 64); g.stroke(); } for (const [c, a, d] of [['rgba(255,255,255,.95)', 3, 0], ['rgba(70,60,60,.55)', 61, 1]]) { g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(d ? 61 : 3, d ? 3 : 61); g.lineTo(a, a); g.lineTo(d ? 3 : 61, d ? 61 : 3); g.stroke(); } marco(g, 8, 8, 48, 48, 0.9, 'rgba(50,44,44,.6)', { semilla: n }); escribe(g, t, 32, 45, 27, { mano: 'romana', col: '#26221f', tallado: { luz: 'rgba(255,255,255,.9)', hondo: 'rgba(0,0,0,.6)' }, ...S }); }
    g.restore(); } });
}
