// The skirts of the lowest setting (js/tela.js, quieta): no cloth is worked out, but a skirt tied to thighs and calves stands out like a board as soon as a leg is not straight.
// So it hangs from COLS places round the hips, each with a joint at the knee and one at the hem. A column falls straight down, as wide as it was cut, unless a leg is in its way: then it lies on the leg.
// Each joint is a bone of the figure like any other, so nothing else has to know. They are worked out together with the rest of the bones (js/huesos.js, work), only for whoever has moved and is going to be drawn.
const { min, max, abs, sqrt, hypot, sin, cos, atan2, floor, round, PI } = Math, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const COLS = 8, BONES = COLS * 2, HANGS = /^(falda|cinta|colgante|capa)$/; const LEGS = ['Pelvis', 'L Thigh', 'L Calf', 'L Foot', 'R Thigh', 'R Calf', 'R Foot'];

/** The cut, once for each look. L: the garments, [{ name, clase, P, n }], body: their shares of the body bones { J, W }, names and wp: the body bones and where they are at rest, base: the number that the first of the new bones gets. Changes the shares of what hangs from the hips; gives back what hang() needs, or null when nothing reaches the knees. */
export function corta(L, body, names, wp, base) {
  const id = n => names.indexOf(n), at = n => wp[id(n)], hip = at('L Thigh').y, knee = at('L Calf').y, cz = (at('L Thigh').z + at('R Thigh').z) / 2, S = L.map((p, q) => p.clase === 'falda' ? q : -1).filter(q => q >= 0); if (!S.length) return null;
  let low = 9; for (const q of S) for (let i = 1; i < L[q].n * 3; i += 3) low = min(low, L[q].P[i]); if (low > knee + 0.12) return null; const y1 = low < knee - 0.12 ? knee : (hip + low) / 2, Y = [hip, y1, low < knee - 0.12 ? low : low - 0.02];
  // how wide the innermost cloth is, at each height and in each direction
  const R = [0, 1, 2].map(() => new Float64Array(COLS).fill(9)), arms = new Set(names.map((n, i) => /UpperArm|Forearm|Hand|Finger|Clavicle/.test(n) ? i : -1)); for (const q of S) { const { P, n } = L[q], { J, W } = body[q]; for (let i = 0; i < n; i++) { let a = 0; for (let d = 0; d < 4; d++) if (arms.has(J[i * 4 + d])) a += W[i * 4 + d]; if (a > 60) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - cz; for (let r = 0; r < 3; r++) { if (abs(y - Y[r]) > 0.07) continue; const h = hypot(x, z), k = round(atan2(x, z) / (2 * PI) * COLS + COLS) % COLS; if (h > 0.06) R[r][k] = min(R[r][k], h); } } }
  for (const [r, l] of R.entries()) { const had = l.filter(x => x < 9), m = had.length ? had.reduce((a, b) => a + b) / had.length : [0.17, 0.2, 0.23][r]; for (let k = 0; k < COLS; k++) if (l[k] === 9) l[k] = m; }   // open in front: as wide as the rest
  const put = (r, k) => { const a = k / COLS * 2 * PI; return [sin(a) * R[r][k], Y[r], cz + cos(a) * R[r][k]]; }, rest = [0, 1, 2].map(r => Array.from({ length: COLS }, (_, k) => put(r, k)));
  // the shares: above the hip those of the body, from there down more and more of the first joint, and past the knee of the second
  // a cloak over a skirt too, or the skirt would come through it
  L.forEach((p, q) => { if (!HANGS.test(p.clase)) return; const cape = p.clase === 'capa', { J, W } = body[q], { P } = p; for (let i = 0; i < p.n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - cz, o = i * 4; let f = step(Y[0] + 0.03, (Y[0] * 0.55 + Y[1] * 0.45), y); if (f <= 0) continue; let a = 0; for (let d = 0; d < 4; d++) if (arms.has(J[o + d])) a += W[o + d]; if (a > 60 && !cape) continue; if (p.brazo && (f *= 1 - step(10, 90, a)) <= 0) continue;      // what of a wide cloak lies over an arm was cut with the arm held out: it comes down with the arm
    const g = min(1, max(0, (Y[1] - y) / (Y[1] - Y[2]))), c = atan2(x, z) / (2 * PI) * COLS + COLS, k0 = floor(c), u = c - k0, M = []; for (const [k, w] of [[k0 % COLS, 1 - u], [(k0 + 1) % COLS, u]]) { M.push([base + k * 2, f * w * (1 - g)], [base + k * 2 + 1, f * w * g]); } if (f < 1) for (let d = 0; d < 4; d++) if (W[o + d]) M.push([J[o + d], (1 - f) * W[o + d] / 255]);
    M.sort((a, b) => b[1] - a[1]); M.length = min(4, M.length); const s = M.reduce((t, m) => t + m[1], 0) || 1; let left = 255; for (let d = 3; d >= 0; d--) { const w = d ? round((M[d]?.[1] ?? 0) / s * 255) : left; J[o + d] = w ? M[d][0] : 0; W[o + d] = w; left -= w; } } });
  return { rest, Y, legs: LEGS.map(id), at: LEGS.map(n => at(n).toArray()), cz, thick: legs(L, names, wp) };
}
/** How thick a leg is with its trousers on, at the thigh, the knee and the ankle. Those of the body (jeans, boots) are not measured, only sewn ones: so it starts from wide jeans. */
function legs(L, names, wp) {
  const T = [0.105, 0.095, 0.085], at = n => wp[names.indexOf(n)], C = ['L Thigh', 'L Calf', 'L Foot'].map(at); for (const p of L) { if (!/pantalon|calzon/.test(p.name)) continue; const D = [[], [], []]; for (let i = 0; i < p.n; i++) { const x = p.P[i * 3], y = p.P[i * 3 + 1], z = p.P[i * 3 + 2]; if (x * C[1].x < 0) continue; const s = y > C[1].y ? 0 : 1, t = (C[s].y - y) / (C[s].y - C[s + 1].y); if (t < 0 || t > 1) continue; const d = hypot(x - C[s].x - (C[s + 1].x - C[s].x) * t, z - C[s].z - (C[s + 1].z - C[s].z) * t); if (s ? t > 0.6 : t > 0.35 && t < 0.7) D[s ? 2 : 0].push(d); else if (s ? t < 0.2 : t > 0.8) D[1].push(d); }
    D.forEach((d, r) => { if (d.length > 8) { d.sort((a, b) => a - b); T[r] = max(T[r], min(0.15, d[floor(d.length * 0.85)] + 0.008)); } }); }
  return T;
}

const F = new Float64Array(7 * 12), H = new Float64Array(3), A = new Float64Array(3), B = new Float64Array(3), G = new Float64Array(18), flat = [0, 0];
/** The bones for one person: make(place) gives a bone that stands there and the inverse of that. Gives them back, and what works them out. */
export function cuelga(c, make) {
  const bones = [], inv = []; for (let k = 0; k < COLS; k++) for (let r = 1; r < 3; r++) { const [b, i] = make(c.rest[r][k]); bones.push(b); inv.push(i); }
  // where a place of the cloth is when it lies on a leg: no farther from the middle of it than the leg is thick
  const { rest, legs, at, thick } = c, seg = [], lay = (P, b) => { const s = P[1] > at[b + 1][1] - 0.02 ? 0 : 1, U = at[b + s], V = at[b + s + 1], t = min(1, max(0, (U[1] - P[1]) / (U[1] - V[1]))), x = U[0] + (V[0] - U[0]) * t, z = U[2] + (V[2] - U[2]) * t, d = hypot(P[0] - x, P[2] - z) || 1, q = min(1, (thick[s] + (thick[s + 1] - thick[s]) * t + 0.03) / d); return [x + (P[0] - x) * q, P[1], z + (P[2] - z) * q, t, (P[0] - x) * q, (P[2] - z) * q]; }; for (let k = 0; k < COLS; k++) { const a = k / COLS * 2 * PI, s = sin(a), z = cos(a); for (let r = 1; r < 3; r++) { const P = rest[r][k], Q = rest[r - 1][k], dh = (P[0] - Q[0]) * s + (P[2] - Q[2]) * z, dy = Q[1] - P[1], l = hypot(dh, dy); seg.push({ s, z, dh, l, ang: atan2(dh, dy), left: step(-0.09, 0.09, P[0]), calf: r === 1 ? 0.45 : 0.85, P, Q, on: [1, 4].map(b => lay(P, b)), w: [0, 0] }); } }
  /** L: every bone in the space of the figure, twelve numbers each (js/huesos.js); row: the place in it of each body bone; I: the inverses of their rest; first: the place of the first of ours. */
  const PAST = 1.13;          // over the knee and a little past it
  const hang = (L, row, I, first) => {
    // the seven bones that count, as they move what is at rest: turned and put
    for (let b = 0; b < 7; b++) { const a = row[legs[b]] * 12, e = I[legs[b]].elements, o = b * 12; for (let q = 0; q < 4; q++) { const x = e[q * 4], y = e[q * 4 + 1], z = e[q * 4 + 2]; for (let d = 0; d < 3; d++) F[o + q * 3 + d] = L[a + d] * x + L[a + 3 + d] * y + L[a + 6 + d] * z + (q === 3 ? L[a + 9 + d] : 0); } }
    const go = (b, p, t) => { const o = b * 12; for (let d = 0; d < 3; d++) t[d] = F[o + d] * p[0] + F[o + 3 + d] * p[1] + F[o + 6 + d] * p[2] + F[o + 9 + d]; }, J = (n, d) => L[row[legs[n]] * 12 + 9 + d];
    // which way the hips look, on the level, and whether they lie
    let fx = F[6], fz = F[8], n = hypot(fx, fz); const up = F[4], lie = step(0.75, 0.45, up); if (n < 1e-4) { fx = 0; fz = 1; n = 1; } fx /= n; fz /= n; const cx = (J(1, 0) + J(4, 0)) / 2, czz = (J(1, 2) + J(4, 2)) / 2;
    // each thigh: whether it is level; its own way along, across and up. Not as its bone is turned: who sits cross-legged has the front of it to the side
    for (let i = 0; i < 2; i++) { const a = 1 + i * 3, x = J(a + 1, 0) - J(a, 0), y = J(a + 1, 1) - J(a, 1), z = J(a + 1, 2) - J(a, 2), l = hypot(x, y, z) || 1, h = hypot(x, z) || 1, o = i * 9; flat[i] = step(0.3, 0.72, 1 + y / l); G[o] = x * PAST; G[o + 1] = y * PAST; G[o + 2] = z * PAST; G[o + 3] = z / h; G[o + 4] = 0; G[o + 5] = -x / h; G[o + 6] = -x / h * y / l; G[o + 7] = h / l; G[o + 8] = -z / h * y / l; }
    for (let k = 0; k < COLS; k++) {
      for (let r = 0; r < 2; r++) { const g = seg[k * 2 + r], ux = g.s * fz + g.z * fx, uz = g.z * fz - g.s * fx; if (!r) go(0, g.Q, A); else { A[0] = B[0]; A[1] = B[1]; A[2] = B[2]; }
        // straight down, as wide as it was cut
        let h = g.dh, y = A[1] - sqrt(max(0, g.l * g.l - h * h)), a = (A[0] - cx) * ux + (A[2] - czz) * uz, far = a + h;
        // a leg in the way: how far it reaches in this direction at that height
        for (let e = 0; e < 2; e++) for (let s = 0; s < 2; s++) { const p = 1 + e * 3 + s, y0 = J(p, 1), y2 = J(p + 1, 1); let t = (y0 - y) / (y0 - y2 || 1e-6); if (y0 <= y2 + 0.02 || t < -0.05 || t > (s ? 1.2 : 1.05)) continue; t = min(1, max(0, t)); const x = J(p, 0) + (J(p + 1, 0) - J(p, 0)) * t - cx, z = J(p, 2) + (J(p + 1, 2) - J(p, 2)) * t - czz, wide = thick[s] + (thick[s + 1] - thick[s]) * t, reach = x * ux + z * uz + wide - flat[e] * min(0.03, 0.3 * wide); /* of who sits, the cloth hangs from the knee, not from the width of the trousers */ if (reach > far) far = reach; }
        h = min(far - a, g.l * 0.985); y = A[1] - sqrt(max(0, g.l * g.l - h * h)); B[0] = A[0] + ux * h; B[1] = y; B[2] = A[2] + uz * h;
        // who sits: the thigh is under the cloth, which lies on it down to the knee and falls from there; of who lies, all of it
        if (!r) for (let i = 0; i < 2; i++) { const w = (i ? 1 - g.left : g.left) * flat[i]; g.w[i] = w; } const w0 = r ? 0 : g.w[0] + g.w[1]; if (w0 > 0.001) { let x = 0, yy = 0, z = 0; for (let i = 0; i < 2; i++) { const q = g.w[i] / w0, p = g.on[i], a = 1 + i * 3, o = i * 9; if (!q) continue; x += q * (J(a, 0) + G[o] * p[3] + G[o + 3] * p[4] + G[o + 6] * p[5]); yy += q * (J(a, 1) + G[o + 1] * p[3] + G[o + 7] * p[5]); z += q * (J(a, 2) + G[o + 2] * p[3] + G[o + 5] * p[4] + G[o + 8] * p[5]); } B[0] += (x - B[0]) * w0; B[1] += (yy - B[1]) * w0; B[2] += (z - B[2]) * w0; }
        const w = lie; if (w > 0.001) { let x = 0, yy = 0, z = 0; for (const [b, q] of [[1, g.left * (1 - g.calf)], [2, g.left * g.calf], [4, (1 - g.left) * (1 - g.calf)], [5, (1 - g.left) * g.calf]]) { if (q < 1e-3) continue; go(b, g.on[b < 3 ? 0 : 1], H); x += H[0] * q; yy += H[1] * q; z += H[2] * q; } B[0] += (x - B[0]) * w; B[1] += (yy - B[1]) * w; B[2] += (z - B[2]) * w; }
        if (B[1] < 0.015 && !lie) { const v = sqrt(max(0, g.l * g.l - (A[1] - 0.015) ** 2)); B[0] = A[0] + ux * v; B[1] = 0.015; B[2] = A[2] + uz * v; }   // what reaches the ground lies on it, outwards
        // it turns as its column does: from how it hung at rest (g.ang out from straight down) to how it hangs now
        const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], m = hypot(dx, dy, dz) || 1, ex = dx / m, ey = dy / m, ez = dz / m; let tx = uz, tz = -ux, ty = 0; { const q = tx * ex + tz * ez; tx -= ex * q; ty -= ey * q; tz -= ez * q; const v = hypot(tx, ty, tz) || 1; tx /= v; ty /= v; tz /= v; } const nx = ty * ez - tz * ey, ny = tz * ex - tx * ez, nz = tx * ey - ty * ex;
        const Ex = sin(g.ang) * g.s, Ey = -cos(g.ang), Ez = sin(g.ang) * g.z, Tx = g.z, Tz = -g.s, Nx = -Tz * Ey, Ny = Tz * Ex - Tx * Ez, Nz = Tx * Ey, o = (first + k * 2 + r) * 12;
        L[o] = tx * Tx + ex * Ex + nx * Nx; L[o + 1] = ty * Tx + ey * Ex + ny * Nx; L[o + 2] = tz * Tx + ez * Ex + nz * Nx; L[o + 3] = ex * Ey + nx * Ny; L[o + 4] = ey * Ey + ny * Ny; L[o + 5] = ez * Ey + nz * Ny; L[o + 6] = tx * Tz + ex * Ez + nx * Nz; L[o + 7] = ty * Tz + ey * Ez + ny * Nz; L[o + 8] = tz * Tz + ez * Ez + nz * Nz; L[o + 9] = B[0]; L[o + 10] = B[1]; L[o + 11] = B[2]; } }
  };
  return { bones, inv, hang };
}
