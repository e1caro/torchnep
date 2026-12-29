// El códice: lo que hay de verdad en la Sevilla que está detrás del cuento. Cada capítulo guarda sus entradas en
// js/codex/chNN.js; las que tienen `tile: true` se encuentran como azulejos perdidos. real = la nota corta sobre lo que
// es historia o leyenda antigua Arriba (solo lo que se sabe cierto).
import base from './codex/base.js';
import c02 from './codex/ch02.js';
import c03 from './codex/ch03.js';
import c03b from './codex/ch03b.js';
import c04 from './codex/ch04.js';
import c05 from './codex/ch05.js';
import c05b from './codex/ch05b.js';
import c06 from './codex/ch06.js';
import c07 from './codex/ch07.js';
import c08 from './codex/ch08.js';
import c08b from './codex/ch08b.js';
import c09 from './codex/ch09.js';
import c10 from './codex/ch10.js';
import c10b from './codex/ch10b.js';
import c10c from './codex/ch10c.js';
import c11 from './codex/ch11.js';
import c12 from './codex/ch12.js';
import ct from './codex/tiendas.js';
const seen = new Set();
export const CODEX = [base, c02, c03, c03b, c04, c05, c05b, c06, c07, c08, c08b, c09, c10, c10b, c10c, c11, c12, ct].flat().filter(e => e && e.id && !seen.has(e.id) && seen.add(e.id));
