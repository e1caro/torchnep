// The number of a chapter on its photographed plaque (assets/placas, made by tools/pared). The course of small tiles above the name is fired blank, and the
// page paints «CAPÍTULO V» on it with the same capitals: a chapter put in the middle of the story then changes no picture, only the numbers.
import { LETRAS } from './letras.js';

// Where that course fell in each picture, wide (h) and tall (v): width and height of the picture, how many half tiles the course has, and its four corners as
// fractions of the picture (upper left, upper right, lower right, lower left). tools/pared/bandas.py writes these lines.
const BANDAS = {
// <bandas>
// </bandas>
};
const R = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** The plane of the wall as the lens saw it: takes (u, v), each from 0 to 1 over the course, to a point of the picture. */
function plane([x0, y0, x1, y1, x2, y2, x3, y3], W, H) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3; return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w * W, (d * u + e * v + y0) / w * H]; };
}
/** The words painted on the blank course of a plaque, as two drawings the size of the two pictures. '' when the chapter has none (the epilogue says its own). */
export function numero(id, text) {
  const B = BANDAS[id]; if (!B || !text) return ''; const s = text.toUpperCase();
  return Object.entries(B).map(([k, [W, H, cells, ...q]]) => {
    const at = plane(q, W, H), rnd = R(cells * 131 + s.length), i0 = Math.floor((cells - s.length) / 2), j = a => (rnd() - 0.5) * a; if (i0 < 0) return '';
    const letters = [...s].map((ch, i) => {      // each on its own tile: 50 units a side, the letter 30 tall on a baseline at 40, as azulejo.js paints them
      const g = LETRAS[ch]; if (!g) return ''; const [w, top, , d] = g, t = 0.3, sy = -top > 112 ? t * 124 / -top : t, sx = Math.min(t * 0.95, 41 / w), u = (i0 + i + 0.5) / cells, e = 1e-3, o = at(u, 0.5), px = at(u + e, 0.5), py = at(u, 0.5 + e);
      const m = [(px[0] - o[0]) / e / (cells * 50), (px[1] - o[1]) / e / (cells * 50), (py[0] - o[0]) / e / 50, (py[1] - o[1]) / e / 50, o[0], o[1]].map(v => +v.toFixed(4));
      return `<path d="${d}" transform="matrix(${m}) translate(${(j(2) - w * sx / 2).toFixed(2)} ${(15 + j(1.6)).toFixed(2)}) rotate(${j(2).toFixed(2)}) scale(${sx.toFixed(3)} ${(sy * (1 + j(0.05))).toFixed(3)})"/>`; }).join('');
    return `<svg class="ld-num ${k}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="s">${letters}</g><g class="t">${letters}</g></svg>`; }).join('');
}
