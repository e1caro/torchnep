// How far from its axis each piece of a person reaches, at every angle and height (js/people.js, envelope), worked out beforehand: assets/alcance.bin, made by tools/alcance.mjs.
// Each table is kept under a number made from the mesh it came from (its shape, its bones, the arms' pose) and from the code that works it out: a piece that has been made again finds none, and is worked out on the spot, as before.
import { huella } from './astc.js';
const N = 48 * 86, STEP = 60000, F = new Float64Array(1), I = new Int32Array(F.buffer); let FILE = null, at = null, going = null; const said = new Set();
/** Brings the file; without it nothing is lost but time. */
export const traeAlcances = () => going ??= (async () => { if (globalThis.__alcance || !globalThis.DecompressionStream) return; const r = await fetch(new URL('../assets/alcance.bin', import.meta.url)); if (!r.ok) throw new Error(r.status); let b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();      // a server may have opened it already
  const H = new Uint32Array(b, 0, 1)[0], K = new Uint32Array(b, 4, H * 2); FILE = new Uint8Array(b, 4 + H * 8); at = new Map(Array.from({ length: H }, (_, i) => [K[i * 2] + '.' + K[i * 2 + 1], i])); })().catch(e => console.log('alcance: worked out here,', String(e?.message ?? e)));
/** The number of a mesh: how much of everything, 160 of its points with their bones, and what else it depends on. */
export function marcaDe(g, D1, ...more) {
  let a = 0x811c9dc5, b = 0x1b873593; const add = x => { a = Math.imul(a ^ x, 0x01000193); b = Math.imul((b ^ x) + 0x9e3779b9 | 0, 0x5bd1e995); b ^= b >>> 15; }, num = x => { F[0] = Math.round(x * 1e5); add(I[0]); add(I[1]); };
  const { position: p, skinIndex: s, skinWeight: w } = g.attributes, n = p.count, ix = g.index, q = Math.max(1, Math.floor(D1[1] / 160)); add(n); add(D1[0]); add(D1[1]); for (let t = D1[0]; t < D1[0] + D1[1]; t += q) { const i = ix.getX(t); add(i); num(p.getX(i)); num(p.getY(i)); num(p.getZ(i)); for (const k of ['X', 'Y', 'Z', 'W']) { const v = Math.round(w['get' + k](i) * 255); add(v); if (v) add(s['get' + k](i)); } } for (const m of more) typeof m === 'number' ? num(m) : add(parseInt(huella(m), 36)); return (a >>> 0) + '.' + (b >>> 0);
}
/** The three tables of that number, or null. */
export function alcance(key, name) {
  const i = at?.get(key); if (i === undefined) { if (at && !said.has(name)) { said.add(name); console.log(`alcance: ${name} has changed since its table was made: worked out here`); } return null; }
  const R = [], o = i * N * 6; let last = null; for (let k = 0; k < 3; k++) { const lo = o + k * N * 2, hi = lo + N, M = new Int32Array(N), T = new Float32Array(N); let c = 0; for (let j = 0; j < N; j++) { c = c + (FILE[lo + j] | FILE[hi + j] << 8) & 0xffff; M[j] = last ? last[j] + c & 0xffff : c; T[j] = M[j] / STEP; } R.push(T); last = M; } return R;
}
/** For the baker. */
export function apuntaAlcance(key, name, R) { if (!globalThis.__alcance) return; const out = new Uint8Array(N * 6); let last = null; R.forEach((T, k) => { if (T.some(x => x * STEP > 65535)) throw new Error('alcance: ' + name + ' reaches too far for the table'); const M = Int32Array.from(T, x => Math.round(x * STEP) & 0xffff); let c = 0; for (let j = 0; j < N; j++) { const v = last ? M[j] - last[j] & 0xffff : M[j], d = v - c & 0xffff; c = v; out[k * N * 2 + j] = d & 255; out[k * N * 2 + N + j] = d >> 8; } last = M; }); globalThis.__alcance(key, name, out); }
