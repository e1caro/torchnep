// The animation motor under js/marcha.js: it holds the recordings, reads a pose out of them and carries it over to a skeleton. This is the version in plain JavaScript; everything that walks asks for poses through
// read, hips, pose and take, so that a faster one can stand in its place.
// Plain numbers and flat arrays, no three.js: tests/marcha.test.mjs runs it in node. +Y up, +Z ahead, +X the figure's own left; quaternions x y z w; metres and seconds.
// A pose is held as turns away from the rest pose, seen in the axes of the figure and relative to the parent: the same numbers serve every skeleton, and a mirror is a change of sign.
// The quaternions are after quat.h of Daniel Holden's Motion-Matching (MIT: vendor/licencias/Motion-Matching-LICENSE.txt).
const { sin, cos, sqrt, max, atan2, hypot } = Math;
export function mul(o, k, a, i, b, j) { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
/** inverse(a) b */
export function imul(o, k, a, i, b, j) { const ax = -a[i], ay = -a[i + 1], az = -a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
/** a inverse(b) */
export function muli(o, k, a, i, b, j) { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = -b[j], by = -b[j + 1], bz = -b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
/** o += q turned v */
export function turnAdd(o, k, q, i, x, y, z) { const qx = q[i], qy = q[i + 1], qz = q[i + 2], w = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); o[k] += x + w * tx + qy * tz - qz * ty; o[k + 1] += y + w * ty + qz * tx - qx * tz; o[k + 2] += z + w * tz + qx * ty - qy * tx; }
/** The turn as an axis as long as its angle, the short way round. */
export function log(o, k, q, i) { let x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3]; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const l = sqrt(x * x + y * y + z * z), s = l < 1e-6 ? 2 : 2 * atan2(l, w) / l; o[k] = x * s; o[k + 1] = y * s; o[k + 2] = z * s; }
export function expq(o, k, v, i) { const x = v[i], y = v[i + 1], z = v[i + 2], a = sqrt(x * x + y * y + z * z), s = a < 1e-5 ? 0.5 : sin(a / 2) / a; o[k] = x * s; o[k + 1] = y * s; o[k + 2] = z * s; o[k + 3] = a < 1e-5 ? 1 : cos(a / 2); }
const T = new Float64Array(16), ONE = new Float64Array([0, 0, 0, 1]);

// The file: 'MRCH', version, length of the header, header (JSON, padded to 4), then for every frame the joints (x y z of the quaternion with w > 0, 16 bits each), the pelvis from the root, the way of the root until
// the next frame (across, ahead, turn), and one byte with the feet that carry weight (1 left, 2 right).
export class Grabado {
  constructor(buf) {
    const d = new DataView(buf); if (d.getUint32(0, true) !== 0x4843524d || d.getUint32(4, true) !== 1) throw new Error('marcha: not a walk file'); const nj = d.getUint32(8, true), h = this.h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, nj)));
    let o = 12 + nj; const N = this.n = h.n, J = this.J = h.joints.length; this.rot = new Int16Array(buf, o, N * J * 3); o += N * J * 6; this.pel = new Int16Array(buf, o, N * 3); o += N * 6; this.root = new Int16Array(buf, o, N * 3); o += N * 6; this.con = new Uint8Array(buf, o, N);
    this.fps = h.fps; this.sp = h.stepP; this.sr = h.stepR; this.up = h.parent; this.rigUp = h.rig.parent; this.off = h.rig.off; this.leg = h.rig.leg; this.id = Object.fromEntries(h.joints.map((n, i) => [n, i]));
    this.swap = Int8Array.from(h.joints, n => this.id[n[1] === ' ' ? (n[0] === 'L' ? 'R' : 'L') + n.slice(1) : n]); this.fits = new Map(); this.legs = ['L', 'R'].map(s => [this.id.Pelvis, this.id.Spine, this.id[s + ' Thigh'], this.id[s + ' Calf'], this.id[s + ' Foot']]);
  }
  /** The pose u of the way from frame f to frame g, mirrored or not. */
  read(f, g, u, mi, q) {
    const R = this.rot, J = this.J, F = f * J * 3, G = g * J * 3, sw = this.swap, v = 1 - u, I = 1 / 32767; for (let j = 0, k = 0; j < J; j++, k += 4) { const s = (mi ? sw[j] : j) * 3; let x = R[F + s] * I, y = R[F + s + 1] * I, z = R[F + s + 2] * I, w = sqrt(max(0, 1 - x * x - y * y - z * z));
      if (u > 0) { const X = R[G + s] * I, Y = R[G + s + 1] * I, Z = R[G + s + 2] * I, W = sqrt(max(0, 1 - X * X - Y * Y - Z * Z)), e = x * X + y * Y + z * Z + w * W < 0 ? -u : u; x = x * v + X * e; y = y * v + Y * e; z = z * v + Z * e; w = w * v + W * e; const l = 1 / sqrt(x * x + y * y + z * z + w * w); x *= l; y *= l; z *= l; w *= l; }
      q[k] = x; q[k + 1] = mi ? -y : y; q[k + 2] = mi ? -z : z; q[k + 3] = w; } }
  hips(f, g, u, mi, p) { const P = this.pel, a = f * 3, b = g * 3, s = this.sp, v = 1 - u; p[0] = (P[a] * v + P[b] * u) * (mi ? -s : s); p[1] = (P[a + 1] * v + P[b + 1] * u) * s; p[2] = (P[a + 2] * v + P[b + 2] * u) * s; }
  /** Pelvis and both ankles of a pose, from the root: nine numbers. */
  feet(q, p, o) { for (let s = 0; s < 2; s++) { const [pe, sp, th, ca, fo] = this.legs[s], O = this.off, k = 3 + s * 3; o[k] = p[0]; o[k + 1] = p[1]; o[k + 2] = p[2]; turnAdd(o, k, q, pe * 4, O[sp][0], O[sp][1], O[sp][2]); mul(T, 0, q, pe * 4, q, sp * 4); turnAdd(o, k, T, 0, O[th][0], O[th][1], O[th][2]); mul(T, 0, q, pe * 4, q, th * 4); turnAdd(o, k, T, 0, O[ca][0], O[ca][1], O[ca][2]); mul(T, 4, T, 0, q, ca * 4); turnAdd(o, k, T, 4, O[fo][0], O[fo][1], O[fo][2]); } o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; }

  /** The numbers that carry a pose over to a skeleton: per joint its rest pose, turned so that each limb points the way it does in the recordings. rig: { at(name) -> [x, y, z], turn(name) -> [x, y, z, w] } in the rest pose. */
  fit(key, rig) {
    const had = this.fits.get(key); if (had) return had; const N = this.h.joints, J = this.J, B = new Float64Array(J * 4), s = new Float64Array(4), wp = N.map(n => rig.at(n)), aim = { Thigh: 'Calf', Calf: 'Foot', UpperArm: 'Forearm', Forearm: 'Hand' }, unit = v => { const l = hypot(...v); return v.map(x => x / l); }, S = N.map(() => [0, 0, 0, 1]);
    N.forEach((n, i) => { const e = aim[n.slice(2)]; if (e) { const c = this.id[n.slice(0, 2) + e], a = unit(wp[c].map((x, k) => x - wp[i][k])), b = unit(this.off[c]), d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; S[i] = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d]); } else if (n.endsWith('Hand')) S[i] = S[this.id[n.slice(0, 2) + 'Forearm']]; });
    N.forEach((n, i) => { s.set(S[i]); mul(B, i * 4, s, 0, rig.turn(n), 0); const l = hypot(B[i * 4], B[i * 4 + 1], B[i * 4 + 2], B[i * 4 + 3]); for (let e = 0; e < 4; e++) B[i * 4 + e] /= l; }); const d = (a, b) => hypot(...wp[this.id[a]].map((x, k) => x - wp[this.id[b]][k])), leg = d('L Thigh', 'L Calf') + d('L Calf', 'L Foot'), k = leg / this.leg, f = { B, k, dy: wp[this.id['L Foot']][1] - k * this.h.rig.an }; this.fits.set(key, f); return f;
  }
  /** A pose as turns of the bones of the skeleton it was fitted to, four numbers a joint, in o. G: as much room again. */
  pose(q, fit, G, o) {
    const U = this.up, V = this.rigUp, F = fit.B; for (let j = 0; j < this.J; j++) { const k = j * 4, u = U[j] * 4; if (u < 0) for (let e = 0; e < 4; e++) G[k + e] = q[k + e]; else mul(G, k, G, u, q, k); }
    for (let j = 0; j < this.J; j++) { const k = j * 4, v = V[j] * 4; if (v < 0) { mul(o, k, q, k, F, k); continue; } if (V[j] === U[j]) mul(T, 0, q, k, F, k); else { imul(T, 4, G, v, G, k); mul(T, 0, T, 4, F, k); } imul(o, k, F, v, T, 0); } return o;
  }
  /** The other way: the pose of the bones, get(j, o) writes the turn of bone j in o, as the recordings would hold it, in q. */
  take(get, fit, G, q) {
    const U = this.up, V = this.rigUp, F = fit.B; for (let j = 0; j < this.J; j++) { const k = j * 4, v = V[j] * 4; get(j, T); if (v < 0) { muli(G, k, T, 0, F, k); continue; } mul(T, 4, F, v, T, 0); muli(T, 8, T, 4, F, k); mul(G, k, G, v, T, 8); }
    for (let j = 0; j < this.J; j++) { const k = j * 4, u = U[j] * 4; if (u < 0) muli(q, k, G, k, ONE, 0); else imul(q, k, G, u, G, k); }
  }
}
