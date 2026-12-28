// The dense set of the cast (assets/people/hi) holds only what today's light files do not: where each new point lies on the light mesh, how far the relief lifts it, its normal, the triangles and the relief picture.
// Everything else comes out of the light mesh here: the curved patch under the relief, the place on the picture, the shares of the bones and the faces' expressions. The packer (tools/cuerpos/empaca.mjs) runs this same code, so both agree to the last bit.
export const STEP = 5e-5;                                                                      // the relief is kept in steps of 0.05 mm, the same for heads and bodies: necks meet
const soft = x => { const t = Math.min(1, Math.max(0, (x - 0.72) / 0.21)); return t * t * (3 - 2 * t); };
/** The light mesh made ready. l: { pos, nrm, uv: Float32Array; J, W: bones and shares (0..255); idx }. at: triangle and place (steps << 4 | steps) of each new point; k: steps to a side. */
export function base(l, at, k) {
  const { pos, nrm, idx } = l, n = pos.length / 3, w = new Uint32Array(n), first = [], S = [], seen = new Map(), r = x => Math.round(x / 2e-5) + 524288;
  for (let i = 0; i < n; i++) { const x = r(pos[i * 3]), key = (x * 1048576 + r(pos[i * 3 + 1])) * 2 + (r(pos[i * 3 + 2]) & 1), z = r(pos[i * 3 + 2]); let q = -1; const c = seen.get(key); if (c) { for (const [cz, cq] of c) if (cz === z) { q = cq; break; } } if (q < 0) { q = first.length; first.push(i); S.push(0, 0, 0, 0); c ? c.push([z, q]) : seen.set(key, [[z, q]]); }      // points in one place are one point: the splits of the picture's seams do not count
    w[i] = q; const a = nrm[i * 3], b = nrm[i * 3 + 1], d = nrm[i * 3 + 2], m = Math.sqrt(a * a + b * b + d * d) || 1; S[q * 4] += a / m; S[q * 4 + 1] += b / m; S[q * 4 + 2] += d / m; S[q * 4 + 3]++; }
  const N = new Float64Array(first.length * 4); for (let q = 0; q < first.length; q++) { const a = S[q * 4], b = S[q * 4 + 1], d = S[q * 4 + 2], m = Math.sqrt(a * a + b * b + d * d), s = 1 / (m + 1e-12); N[q * 4] = a * s; N[q * 4 + 1] = b * s; N[q * 4 + 2] = d * s; N[q * 4 + 3] = soft(m / S[q * 4 + 3]) / 3; } // hard edges stay hard
  // the triangles in use, their three points, and how much of each term every place takes
  const slot = new Int32Array(idx.length / 3).fill(-1), T = [], np = at.length / 2, of = new Int32Array(np); for (let p = 0; p < np; p++) { const t = at[p * 2]; if (slot[t] < 0) { slot[t] = T.length / 3; T.push(w[idx[t * 3]], w[idx[t * 3 + 1]], w[idx[t * 3 + 2]]); } of[p] = slot[t]; }
  const m = T.length / 3, from = new Uint32Array(m + 1), list = new Uint32Array(np); for (let p = 0; p < np; p++) from[of[p] + 1]++; for (let t = 0; t < m; t++) from[t + 1] += from[t]; { const go = from.slice(); for (let p = 0; p < np; p++) list[go[of[p]]++] = p; }       // the places of each triangle, together
  const B = new Float64Array(256 * 10); for (let h = 0; h < 256; h++) { const v = (h >> 4) / k, u = (h & 15) / k, r = 1 - u - v; B.set([r, v, u, 3 * r * r * v, 3 * r * r * u, 3 * v * v * r, 3 * v * v * u, 3 * u * u * r, 3 * u * u * v, 6 * r * v * u], h * 10); }
  return { ...l, at, k, first, N, T, of, B, from, list };
}
// a field X of the light points (three numbers each) on the curved patch, at every new point, times `by` (out: whole numbers are rounded)
const PAIR = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]], C = new Float64Array(30);
function curve(b, X, out, by = 1, half = 0) {
  const { first, N, T, B, at, from, list } = b, m = T.length / 3; let any = false;
  for (let t = 0; t < m; t++) { const a = first[T[t * 3]] * 3, c = first[T[t * 3 + 1]] * 3, e = first[T[t * 3 + 2]] * 3; if (!X[a] && !X[a + 1] && !X[a + 2] && !X[c] && !X[c + 1] && !X[c + 2] && !X[e] && !X[e + 1] && !X[e + 2]) continue; any = true;
    C.fill(0); for (let d = 0; d < 3; d++) { C[d] = X[a + d]; C[3 + d] = X[c + d]; C[6 + d] = X[e + d]; }
    for (let g = 0; g < 6; g++) { const i = PAIR[g][0], j = PAIR[g][1], n = T[t * 3 + i] * 4, s = -((C[j * 3] - C[i * 3]) * N[n] + (C[j * 3 + 1] - C[i * 3 + 1]) * N[n + 1] + (C[j * 3 + 2] - C[i * 3 + 2]) * N[n + 2]) * N[n + 3]; for (let d = 0; d < 3; d++) { const y = s * N[n + d]; C[9 + g * 3 + d] = y; C[27 + d] += y / 4; } } // how far the patch leaves the flat triangle beside each corner, by the normals
    for (let q = from[t]; q < from[t + 1]; q++) { const p = list[q], h = at[p * 2 + 1] * 10; for (let d = 0; d < 3; d++) { const s = (B[h] * C[d] + B[h + 1] * C[3 + d] + B[h + 2] * C[6 + d] + B[h + 3] * C[9 + d] + B[h + 4] * C[12 + d] + B[h + 5] * C[15 + d] + B[h + 6] * C[18 + d] + B[h + 7] * C[21 + d] + B[h + 8] * C[24 + d] + B[h + 9] * C[27 + d]) * by; out[p * 3 + d] = half ? Math.floor(s + half) : s; } } }
  return any ? out : null; }
/** Places in whole steps, before the relief is added. */
export const places = b => curve(b, b.pos, new Int32Array(b.of.length * 3), 1 / STEP, 0.5);
/** An expression of the face: how each new point moves, in 32767ths of a metre (0.03 mm). null: nothing moves. */
export const moves = (b, X) => curve(b, X, new Int16Array(b.of.length * 3), 32767, 0.5);
/** What each light point has (s numbers of X: place on the picture, colour), shared out flat over its triangle. */
export function blend(b, X, s) { const { at, k, idx } = b, n = b.of.length, o = new Float32Array(n * s); for (let p = 0; p < n; p++) { const t = at[p * 2] * 3, h = at[p * 2 + 1], v = (h >> 4) / k, u = (h & 15) / k, r = 1 - u - v, i0 = idx[t] * s, i1 = idx[t + 1] * s, i2 = idx[t + 2] * s; for (let d = 0; d < s; d++) o[p * s + d] = X[i0 + d] * r + X[i1 + d] * v + X[i2 + d] * u; } return o; }
/** Bones and shares of the new points. Whole numbers all the way (shares in 255ths times steps), so that both sides of a seam come out alike and nothing opens. */
export function bones(b) { const { at, k, idx, J: J0, W: W0 } = b, n = b.of.length, J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), sum = new Int32Array(256), used = [];
  for (let p = 0; p < n; p++) { const t = at[p * 2] * 3, h = at[p * 2 + 1], v = h >> 4, u = h & 15; const i0 = idx[t] * 4, i1 = idx[t + 1] * 4, i2 = idx[t + 2] * 4; if (W0[i0] === 255 && W0[i1] === 255 && W0[i2] === 255 && J0[i0] === J0[i1] && J0[i0] === J0[i2]) { J[p * 4] = J0[i0]; W[p * 4] = 255; continue; }
    used.length = 0; for (let a = 0; a < 3; a++) { const s = a === 0 ? k - u - v : a === 1 ? v : u; if (!s) continue; const i = idx[t + a] * 4; for (let c = 0; c < 4; c++) if (W0[i + c]) { const j = J0[i + c]; if (!sum[j]) used.push(j); sum[j] += W0[i + c] * s; } }
    if (used.length > 1) used.sort((x, y) => sum[y] - sum[x] || x - y); const m = Math.min(4, used.length); let all = 0, left = 255; for (let c = 0; c < m; c++) all += sum[used[c]]; for (let c = 0; c < m; c++) { J[p * 4 + c] = used[c]; const q = Math.round(sum[used[c]] * 255 / all); W[p * 4 + c] = q; left -= q; } W[p * 4] += left; for (const j of used) sum[j] = 0; }
  return { J, W }; }
