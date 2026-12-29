// The number of a chapter on its photographed plaque (assets/placas, made by tools/pared). The course of small tiles above the name is fired blank, and the
// page paints «CAPÍTULO V» on it with the same capitals: a chapter put in the middle of the story then changes no picture, only the numbers.
import { LETRAS } from './letras.js';

// Where that course fell in each picture, wide (h) and tall (v): width and height of the picture, how many half tiles the course has, and its four corners as
// fractions of the picture (upper left, upper right, lower right, lower left). tools/pared/bandas.py writes these lines.
const BANDAS = {
// <bandas>
  ch01: { h: [1920, 1080, 16, 0.35235, 0.36884, 0.77499, 0.37976, 0.77517, 0.42627, 0.35209, 0.41697], v: [1080, 2400, 16, 0.09841, 0.49265, 0.89008, 0.49595, 0.89028, 0.51793, 0.09778, 0.51541] },
  ch02: { h: [1920, 1080, 16, 0.39104, 0.3366, 0.78892, 0.33027, 0.78913, 0.37496, 0.39084, 0.37975], v: [1080, 2400, 16, 0.11111, 0.47261, 0.90202, 0.47139, 0.90223, 0.49411, 0.11052, 0.49454] },
  ch03: { h: [1920, 1080, 18, 0.33938, 0.37439, 0.77578, 0.38584, 0.77597, 0.42843, 0.33911, 0.41866], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch03b: { h: [1920, 1080, 20, 0.32823, 0.37908, 0.77636, 0.39102, 0.77655, 0.43028, 0.32796, 0.42007], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch04: { h: [1920, 1080, 22, 0.35103, 0.35199, 0.77683, 0.36533, 0.77703, 0.39921, 0.35079, 0.38751], v: [1080, 2400, 16, 0.09966, 0.44728, 0.88967, 0.45212, 0.88987, 0.47401, 0.09903, 0.46994] },
  ch05: { h: [1920, 1080, 18, 0.33938, 0.37439, 0.77578, 0.38584, 0.77597, 0.42843, 0.33911, 0.41866], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch05b: { h: [1920, 1080, 20, 0.32823, 0.37908, 0.77636, 0.39102, 0.77655, 0.43028, 0.32796, 0.42007], v: [1080, 2400, 20, 0.09009, 0.48793, 0.89424, 0.49152, 0.89448, 0.5093, 0.08949, 0.50649] },
  ch06: { h: [1920, 1080, 22, 0.3186, 0.38309, 0.77676, 0.39548, 0.77696, 0.43189, 0.31833, 0.42127], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch07: { h: [1920, 1080, 14, 0.3678, 0.36217, 0.77392, 0.37251, 0.77408, 0.4237, 0.36754, 0.41493], v: [1080, 2400, 14, 0.10383, 0.49591, 0.88681, 0.49905, 0.88698, 0.52396, 0.10319, 0.52159] },
  ch08: { h: [1920, 1080, 16, 0.38975, 0.33154, 0.7756, 0.34316, 0.77578, 0.38567, 0.38954, 0.37553], v: [1080, 2400, 16, 0.09903, 0.46994, 0.88987, 0.47401, 0.89008, 0.49595, 0.09841, 0.49265] },
  ch08b: { h: [1920, 1080, 20, 0.32823, 0.37908, 0.77636, 0.39102, 0.77655, 0.43028, 0.32796, 0.42007], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch09: { h: [1920, 1080, 20, 0.33298, 0.38573, 0.79107, 0.38005, 0.79128, 0.42152, 0.33272, 0.42542], v: [1080, 2400, 14, 0.11447, 0.4728, 0.8967, 0.47172, 0.89688, 0.49735, 0.11386, 0.49766] },
  ch10: { h: [1920, 1080, 14, 0.3678, 0.36217, 0.77392, 0.37251, 0.77408, 0.4237, 0.36754, 0.41493], v: [1080, 2400, 14, 0.10383, 0.49591, 0.88681, 0.49905, 0.88698, 0.52396, 0.10319, 0.52159] },
  ch10b: { h: [1920, 1080, 22, 0.35103, 0.35199, 0.77683, 0.36533, 0.77703, 0.39921, 0.35079, 0.38751], v: [1080, 2400, 18, 0.09513, 0.44929, 0.89202, 0.45429, 0.89225, 0.47388, 0.09452, 0.46965] },
  ch10c: { h: [1920, 1080, 16, 0.38975, 0.33154, 0.7756, 0.34316, 0.77578, 0.38567, 0.38954, 0.37553], v: [1080, 2400, 16, 0.09903, 0.46994, 0.88987, 0.47401, 0.89008, 0.49595, 0.09841, 0.49265] },
  ch11: { h: [1920, 1080, 18, 0.33938, 0.37439, 0.77578, 0.38584, 0.77597, 0.42843, 0.33911, 0.41866], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
  ch12: { h: [1920, 1080, 22, 0.3186, 0.38309, 0.77676, 0.39548, 0.77696, 0.43189, 0.31833, 0.42127], v: [1080, 2400, 14, 0.10448, 0.47029, 0.88663, 0.4742, 0.88681, 0.49905, 0.10383, 0.49591] },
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
