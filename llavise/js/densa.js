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
  const B = new Float64Array(256 * 10); for (let h = 0; h < 256; h++) { const v = (h >> 4) / k, u = (h & 15) / k, r = 1 - u - v; B.set([r, v, u, 3 * r * r * v, 3 * r * r * u, 3 * v * v * r, 3 * v * v * u, 3 * u * u * r, 3 * u * u * v, 6 * r * v * u], h * 10); }
  return { ...l, at, k, first, N, T, of, B };
}
// a field X of the light points (three numbers each) on the curved patch, at every new point
const PAIR = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];
function curve(b, X, out) {
  const { first, N, T, of, B, at } = b, m = T.length / 3, C = new Float64Array(m * 30), on = new Uint8Array(m); let any = 0;
  for (let t = 0; t < m; t++) { const a = [first[T[t * 3]] * 3, first[T[t * 3 + 1]] * 3, first[T[t * 3 + 2]] * 3]; let z = 0; for (let q = 0; q < 3; q++) for (let d = 0; d < 3; d++) { const x = X[a[q] + d]; C[t * 30 + q * 3 + d] = x; if (x) z = 1; } if (!z) continue; on[t] = any = 1;
    for (let e = 0; e < 6; e++) { const [i, j] = PAIR[e], n = T[t * 3 + i] * 4, p = a[i], q = a[j], s = -((X[q] - X[p]) * N[n] + (X[q + 1] - X[p + 1]) * N[n + 1] + (X[q + 2] - X[p + 2]) * N[n + 2]) * N[n + 3]; for (let d = 0; d < 3; d++) { const y = s * N[n + d]; C[t * 30 + 9 + e * 3 + d] = y; C[t * 30 + 27 + d] += y / 4; } } } // how far the patch leaves the flat triangle beside each corner, by the normals
  if (any) for (let p = 0, n = of.length; p < n; p++) { const t = of[p]; if (!on[t]) continue; const c = t * 30, h = at[p * 2 + 1] * 10; for (let d = 0; d < 3; d++) { let s = 0; for (let e = 0; e < 10; e++) s += B[h + e] * C[c + e * 3 + d]; out[p * 3 + d] = s; } }
  return out; }
/** Places in whole steps, before the relief is added. */
export function places(b) { const o = curve(b, b.pos, new Float64Array(b.of.length * 3)), r = new Int32Array(o.length); for (let i = 0; i < r.length; i++) r[i] = Math.round(o[i] / STEP); return r; }
/** An expression of the face: how each new point moves. */
export const moves = (b, X) => curve(b, X, new Float32Array(b.of.length * 3));
/** What each light point has (s numbers of X: place on the picture, colour), shared out flat over its triangle. */
export function blend(b, X, s) { const { at, k, idx } = b, n = b.of.length, o = new Float32Array(n * s); for (let p = 0; p < n; p++) { const t = at[p * 2] * 3, h = at[p * 2 + 1], v = (h >> 4) / k, u = (h & 15) / k, r = 1 - u - v, i0 = idx[t] * s, i1 = idx[t + 1] * s, i2 = idx[t + 2] * s; for (let d = 0; d < s; d++) o[p * s + d] = X[i0 + d] * r + X[i1 + d] * v + X[i2 + d] * u; } return o; }
/** Bones and shares of the new points. Whole numbers all the way (shares in 255ths times steps), so that both sides of a seam come out alike and nothing opens. */
export function bones(b) { const { at, k, idx, J: J0, W: W0 } = b, n = b.of.length, J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), sum = new Int32Array(256), used = [];
  for (let p = 0; p < n; p++) { const t = at[p * 2] * 3, h = at[p * 2 + 1], v = h >> 4, u = h & 15; used.length = 0; for (let a = 0; a < 3; a++) { const s = a === 0 ? k - u - v : a === 1 ? v : u; if (!s) continue; const i = idx[t + a] * 4; for (let c = 0; c < 4; c++) if (W0[i + c]) { const j = J0[i + c]; if (!sum[j]) used.push(j); sum[j] += W0[i + c] * s; } }
    if (used.length > 1) used.sort((x, y) => sum[y] - sum[x] || x - y); const m = Math.min(4, used.length); let all = 0, left = 255; for (let c = 0; c < m; c++) all += sum[used[c]]; for (let c = 0; c < m; c++) { J[p * 4 + c] = used[c]; const q = Math.round(sum[used[c]] * 255 / all); W[p * 4 + c] = q; left -= q; } W[p * 4] += left; for (const j of used) sum[j] = 0; }
  return { J, W }; }
