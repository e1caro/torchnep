// Llavisé: every texture in the game, painted at load time. No image files.
//
//   makeMaterials({ quality: 'high' | 'med' | 'low', anisotropy: 4 }) -> M   (shared MeshStandardMaterials by name)
//   makeDecals() -> { lightPool, grime, noise }
//
// How a material is made: a painter fills four fields of N x N pixels, one copy of the pattern:
//   C  colour, sRGB bytes; its alpha holds slow noise, which the shader reads at another scale (see `enrich`)
//   H  height in METRES, so that slopes in the normal map are the real slopes
//   R  roughness 0..1 (and metalness, for bronze)
//   ID optional piece number (tile, brick, sett): each piece is tilted a hair in the normal map
// Rows run upwards (row 0 is v = 0), and everything wraps. UVs are metres: repeat = 1 / METRES[name].
import * as THREE from 'three';
import { cargaObjetos, cargaFormas } from './objetos.js';
import { juntos } from './juntos.js';
import { Q } from './core.js';
import { calor } from './mueve.js';
import { astc, hayAstc, huella, pintados, apunta, trae } from './astc.js';

/** Metres covered by one copy of each pattern (square). */
export const METRES = {
  cal: 3, albero: 2.6, almagra: 2.6, ladrillo: 1.2, piedra: 2.4, piedraHumeda: 2.4, adoquin: 3.2, losa: 2.4, barro: 1.2, tierra: 1.5,
  azulejoA: 0.64, azulejoB: 1.08, azulejoC: 0.6, yeso: 1.6, teja: 1.2, madera: 1.12, maderaClara: 0.96, hierro: 0.4, bronce: 0.6,
  oro: 0.32, plata: 0.4, marmol: 1.6, toldo: 0.8, tela: 0.3, cuerda: 0.08, ceramica: 0.5, negro: 0.5, hoja: 0.5, tronco: 0.6, naranja: 0.08, flor: 0.2,
};

// ───────────────────────────── noise toolkit ─────────────────────────────
function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sstep = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

/** Adds one octave of tileable value noise with px by py lattice cells to `out`. */
function octave(out, N, px, py, amp, rand) {
  const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = rand() * amp;
  const ix = new Uint16Array(N), jx = new Uint16Array(N), fx = new Float32Array(N), row = new Float32Array(px);
  for (let x = 0; x < N; x++) { const u = x * px / N, i = Math.floor(u), f = u - i; ix[x] = i; jx[x] = (i + 1) % px; fx[x] = f * f * (3 - 2 * f); }
  for (let y = 0, k = 0; y < N; y++) {
    const v = y * py / N, j = Math.floor(v), g = v - j, t = g * g * (3 - 2 * g), a = j * px, b = (j + 1) % py * px;
    for (let i = 0; i < px; i++) row[i] = L[a + i] + (L[b + i] - L[a + i]) * t;
    for (let x = 0; x < N; x++, k++) { const p = row[ix[x]]; out[k] += p + (row[jx[x]] - p) * fx[x]; }
  }
}
/** Tileable fractal noise stretched to 0..1. */
function fbm(N, px, py, oct, seed, gain = 0.5) {
  const out = new Float32Array(N * N), rand = rng(seed); let amp = 1;
  for (let o = 0; o < oct && px <= N && py <= N; o++, px *= 2, py *= 2, amp *= gain) octave(out, N, px, py, amp, rand);
  let lo = 1e9, hi = -1e9; for (let i = 0; i < out.length; i += 7) { const v = out[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = 1 / (hi - lo); for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) * k;
  return out;
}
/** Shared noise fields per texture size; painters read them at different offsets. */
let FIELDS = {};
const fields = N => FIELDS[N] ??= FIELDS[N * 2] ? Object.fromEntries(Object.entries(FIELDS[N * 2]).map(([k, a]) => [k, every2nd(a, N)])) : {
  A: fbm(N, 3, 3, 6, 11),            // broad clouds
  B: fbm(N, 16, 16, 5, 23),          // medium mottling
  G: fbm(N, N / 4, N / 4, 3, 37, 0.8), // grain
  S: fbm(N, 48, 2, 4, 41, 0.62),       // streaks running along v
};
function every2nd(a, N) { const o = new Float32Array(N * N); for (let y = 0, i = 0; y < N; y++) for (let x = 0, j = y * 4 * N; x < N; x++, i++, j += 2) o[i] = a[j]; return o; }
/** Work buffers, used again by the next painter: allocating them afresh costs a tenth of the load time. */
let POOL = {};
const scratch = (N, key) => (POOL[key + N] ??= new Float32Array(N * N));
/** Wrap-around box blur, separable, radius r pixels. */
function blur(src, N, r) {
  const m = N - 1, tmp = scratch(N, 't'), out = new Float32Array(N * N), k = 1 / (2 * r + 1);
  for (let y = 0; y < N; y++) { const o = y * N; let s = 0; for (let x = -r; x <= r; x++) s += src[o + (x & m)]; for (let x = 0; x < N; x++) { tmp[o + x] = s * k; s += src[o + (x + r + 1 & m)] - src[o + (x - r & m)]; } }
  const acc = new Float32Array(N);
  for (let y = -r; y <= r; y++) { const o = (y & m) * N; for (let x = 0; x < N; x++) acc[x] += tmp[o + x]; }
  for (let y = 0; y < N; y++) { const o = y * N, a = (y + r + 1 & m) * N, b = (y - r & m) * N; for (let x = 0; x < N; x++) { out[o + x] = acc[x] * k; acc[x] += tmp[a + x] - tmp[b + x]; } }
  return out;
}
/** Height field in metres -> tangent-space normal map (wrap-around Sobel). tilt: radians-ish lean per piece. */
function normals(H, N, metres, ID, tilt = 0, scale = 1) {
  const out = new Uint8Array(N * N * 4), m = N - 1, k = scale * N / (metres * 8);
  const tx = new Float32Array(65536), ty = new Float32Array(65536);
  if (ID) { const r = rng(5); for (let i = 0; i < 65536; i++) { tx[i] = (r() - 0.5) * 2 * tilt; ty[i] = (r() - 0.5) * 2 * tilt; } }
  for (let y = 0, p = 0, i = 0; y < N; y++) {
    const d = (y - 1 & m) * N, c = y * N, u = (y + 1 & m) * N;
    let dl = H[d + m], cl = H[c + m], ul = H[u + m], dc = H[d], cc = H[c], uc = H[u];
    for (let x = 0; x < N; x++, p += 4, i++) {
      const xr = x + 1 & m, dr = H[d + xr], cr = H[c + xr], ur = H[u + xr];
      let nx = (dl + 2 * cl + ul - dr - 2 * cr - ur) * k, ny = (dl + 2 * dc + dr - ul - 2 * uc - ur) * k;
      if (ID) { const t = ID[i]; nx += tx[t]; ny += ty[t]; }
      const q = 127 / Math.sqrt(nx * nx + ny * ny + 1);
      out[p] = 128 + nx * q; out[p + 1] = 128 + ny * q; out[p + 2] = 128 + q; out[p + 3] = 255;
      dl = dc; cl = cc; ul = uc; dc = dr; cc = cr; uc = ur;
    }
  }
  return out;
}
/** Roughness (G) and metalness (B) at half size: soft by nature, and a quarter of the memory. */
function roughMetal(R, Me, N) {
  const n = N >> 1, out = new Uint8Array(n * n * 4);
  for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++, p += 4) {
    const i = 2 * y * N + 2 * x, j = i + N;
    out[p] = 255; out[p + 1] = clamp((R[i] + R[i + 1] + R[j] + R[j + 1]) * 63.75, 8, 255);
    out[p + 2] = Me ? clamp((Me[i] + Me[i + 1] + Me[j] + Me[j + 1]) * 63.75, 0, 255) : 0; out[p + 3] = 255;
  }
  return out;
}
/** The four fields a painter fills. H and R are shared scratch: every painter writes every pixel, and `put` bakes them before the next one starts. */
const sheet = (N, id) => ({ N, C: new Uint8ClampedArray(N * N * 4), H: scratch(N, 'h'), R: scratch(N, 'r'), ID: id ? new Uint16Array(N * N) : null, Me: null });

/** Courses of blocks: distance in metres to the block's edge (corners rounded by `rad`) and a block number. */
function courses(N, W, rows, cuts, rad) {
  const D = scratch(N, 'd'), ID = new Uint16Array(N * N), h = W / rows, dx = new Float32Array(N), id = new Uint16Array(N); let base = 1, last = -1;
  for (let y = 0, i = 0; y < N; y++) {
    const v = y / N * rows, r = Math.floor(v), dy = Math.min(v - r, 1 - v + r) * h;
    if (r !== last) {
      last = r; const c = cuts(r), n = c.length; // sorted starts in metres within [0, W)
      for (let x = 0; x < N; x++) { const u = x / N * W; let k = n - 1; for (let q = 0; q < n; q++) if (u < c[q]) { k = q - 1; break; }
        const lo = k < 0 ? c[n - 1] - W : c[k], hi = k < 0 ? c[0] : k === n - 1 ? c[0] + W : c[k + 1]; dx[x] = Math.min(u - lo, hi - u); id[x] = base + (k < 0 ? n - 1 : k); }
      base += n;
    }
    for (let x = 0; x < N; x++, i++) { const a = dx[x]; ID[i] = id[x];
      D[i] = a < rad && dy < rad ? rad - Math.sqrt((rad - a) * (rad - a) + (rad - dy) * (rad - dy)) : a < dy ? a : dy; }
  }
  return { D, ID, count: base };
}
const even = (n, W, off, jit, rand) => { const a = []; for (let i = 0; i < n; i++) a.push((((i + off + (rand() - 0.5) * jit) * W / n) % W + W) % W); return a.sort((p, q) => p - q); };

// ───────────────────────────── canvas helpers ─────────────────────────────
/** A square 2D canvas that is read back. */
function canvas(N) { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; return g; }
const pixels = g => g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
/** A brush stroke along a cubic: a filled shape whose width swells and tapers like a loaded brush. */
function brush(g, x0, y0, x1, y1, x2, y2, x3, y3, w, peak = 0.35, end = 0) {
  const n = 12, L = [], Rr = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
    const x = a * x0 + b * x1 + c * x2 + d * x3, y = a * y0 + b * y1 + c * y2 + d * y3;
    let tx = s * s * (x1 - x0) + 2 * s * t * (x2 - x1) + t * t * (x3 - x2), ty = s * s * (y1 - y0) + 2 * s * t * (y2 - y1) + t * t * (y3 - y2); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const e = t < peak ? Math.sin(t / peak * Math.PI / 2) : end + (1 - end) * Math.cos((t - peak) / (1 - peak) * Math.PI / 2), hw = w * 0.5 * Math.max(e, 0.12);
    L.push(x - ty * hw, y + tx * hw); Rr.push(x + ty * hw, y - tx * hw);
  }
  g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = Rr.length - 2; i >= 0; i -= 2) g.lineTo(Rr[i], Rr[i + 1]); g.closePath(); g.fill();
}

// ───────────────────────────── plaster ─────────────────────────────
function paintCal(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G, S } = fields(N), m = N - 1, f = N / 1024;
  const g = canvas(N); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); // hairline cracks
  const r = rng(7); g.lineWidth = Math.max(0.7, 1.1 * f);
  for (let k = 0; k < 4; k++) { let x = (0.2 + 0.6 * r()) * N, y = (0.2 + 0.6 * r()) * N, a = r() * 6.28; g.strokeStyle = `rgba(255,255,255,${0.25 + 0.4 * r()})`; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 16; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 9 * f; y += Math.sin(a) * 9 * f; g.lineTo(x, y); } g.stroke(); }
  const K = pixels(g), o1 = 311 * f | 0, o2 = 137 * f | 0, o3 = 640 * f | 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], a2 = A[(y + o1 & m) * N + (x + o3 & m)], a3 = A[(x + o2 & m) * N + (y + o3 & m)], b = B[i], b2 = B[(y + o3 & m) * N + (x + o2 & m)], gr = G[i];
    const wob = (a3 * 60 * f) | 0; // the brush goes up and down here, sideways there, and never quite straight
    const s1 = S[(y & m) * N + (x + wob & m)], s2 = S[(x & m) * N + (y + wob & m)], w = sstep(0.42, 0.58, a3), st = s1 + (s2 - s1) * w;
    const coat = sstep(0.55, 0.575, a2 + (b - 0.5) * 0.16), coat2 = sstep(0.6, 0.62, a + (b2 - 0.5) * 0.2), ck = K[i * 4] / 255;
    H[i] = a2 * 0.015 + b * 0.0016 + st * 0.0017 + coat * 0.0004 + coat2 * 0.0003 + gr * 0.00025 - ck * 0.0012;
    const t = 1 + (a - 0.5) * 0.07 + (st - 0.5) * 0.045 + (b - 0.5) * 0.03 + coat * 0.018 - ck * 0.16 + (gr - 0.5) * 0.02, warm = (a3 - 0.5) * 9 + coat2 * 2;
    const p = i * 4; C[p] = 230 * t + warm * 0.3; C[p + 1] = 222.5 * t - warm * 0.2; C[p + 2] = 206 * t - warm; C[p + 3] = a * 255;
    R[i] = 0.88 + (b - 0.5) * 0.12 - coat * 0.05;
  }
  return s;
}
/** Painted plaster. Returns one relief with two colourings (albero and almagra share normal and roughness maps). */
function paintPlaster(N) {
  const s = sheet(N), { C, H, R } = s, C2 = new Uint8ClampedArray(N * N * 4), F = s.F = new Uint8Array(N * N), { A, B, G, S } = fields(N), m = N - 1, f = N / 1024, o1 = 512 * f | 0, o2 = 201 * f | 0, o3 = 777 * f | 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[(y + o2 & m) * N + (x + o1 & m)], a2 = A[(x + o3 & m) * N + (y + o2 & m)], b = B[(y + o3 & m) * N + (x + o3 & m)], b2 = B[(x + o1 & m) * N + (y & m)], gr = G[i];
    const wob = (a2 * 50 * f) | 0, st = S[(y & m) * N + (x + wob & m)], s2 = S[(x + o2 & m) * N + (y + wob & m)], w = sstep(0.4, 0.6, a), str = st + (s2 - st) * w;
    const v = a2 * 0.72 + b * 0.28 + (gr - 0.5) * 0.035, fl = sstep(0.72, 0.732, v), halo = sstep(0.63, 0.725, v) * (1 - fl); // flakes: the paint film is gone and lime shows
    F[i] = sstep(0.7, 0.72, v) * 255; H[i] = a * 0.013 + b2 * 0.0022 + str * 0.0014 + gr * 0.0003 - fl * 0.0014 + halo * 0.0005;
    const wear = sstep(0.45, 0.9, a) * 0.35 + (str - 0.5) * 0.35 + (b2 - 0.5) * 0.3, t = 1 + (a2 - 0.5) * 0.14 + (str - 0.5) * 0.1 + (gr - 0.5) * 0.05, p = i * 4;
    const L = 0.93 + (b2 - 0.5) * 0.2 + (gr - 0.5) * 0.06, q = 1 - fl;
    C[p] = (211 * t + wear * 16) * q + 214 * L * fl; C[p + 1] = (154 * t + wear * 26) * q + 200 * L * fl; C[p + 2] = (62 * t + wear * 38) * q + 170 * L * fl; C[p + 3] = a2 * 255;
    C2[p] = (138 * t + wear * 34) * q + 201 * L * fl; C2[p + 1] = (50 * t + wear * 24) * q + 176 * L * fl; C2[p + 2] = (37 * t + wear * 22) * q + 152 * L * fl; C2[p + 3] = a2 * 255;
    R[i] = 0.8 + (b2 - 0.5) * 0.16 + fl * 0.12 - halo * 0.05;
  }
  s.C2 = C2; return s;
}

// ───────────────────────────── masonry and floors ─────────────────────────────
function paintLadrillo(N) {
  const W = METRES.ladrillo, r = rng(3), rows = 22, { D, ID, count } = courses(N, W, rows, k => even(4, W, (k & 1) * 0.5, 0.05, r), 0.006), s = sheet(N), { C, H, R } = s; s.ID = ID;
  const { A, B, G } = fields(N), m = N - 1, f = N / 1024, o = 90 * f | 0, T = Array.from({ length: count + 1 }, () => { const k = r(), d = r() < 0.12 ? 0.72 : 1; return [(176 + k * 26) * d, (104 + k * 34 + r() * 8) * d, (70 + k * 26) * d, r()]; });
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], b2 = B[(y * 2 + o & m) * N + (x + o & m)], gr = G[i], t = T[ID[i]], d = D[i] + (b - 0.5) * 0.007 + (gr - 0.5) * 0.002, k = sstep(0.0065, 0.0095, d); // lime joint about 17 mm
    const pit = sstep(0.7, 0.8, b2), e = clamp((d - 0.008) / 0.012, 0, 1), sh = (0.86 + e * 0.12 + (b2 - 0.5) * 0.3 + (gr - 0.5) * 0.18 + (a - 0.5) * 0.16) * (1 - pit * 0.22);
    const l = 0.92 + (a - 0.5) * 0.22 + (gr - 0.5) * 0.14 + (b2 - 0.5) * 0.12, dirt = sstep(0.55, 0.85, a) * 0.16, q = 1 - k, p = i * 4, lime = sstep(0.66, 0.8, b + (t[3] - 0.5) * 0.3) * 0.3; // lime smeared over some faces
    const R1 = t[0] * sh, G1 = t[1] * sh, B1 = t[2] * sh;
    C[p] = (R1 + (205 - R1) * lime) * k + 203 * (l - dirt) * q; C[p + 1] = (G1 + (188 - G1) * lime) * k + 188 * (l - dirt) * q; C[p + 2] = (B1 + (160 - B1) * lime) * k + 160 * (l - dirt) * q; C[p + 3] = a * 255;
    H[i] = k * (0.0045 + Math.sqrt(e) * 0.0015 + b2 * 0.0016 - pit * 0.0016 + (t[3] - 0.5) * 0.002) + q * (b * 0.0015) + gr * 0.0006;
    R[i] = 0.86 + (gr - 0.5) * 0.12;
  }
  return s;
}
/** Limestone ashlar, dry and wet, sharing one relief. */
function paintPiedra(N) {
  const W = METRES.piedra, r = rng(19), { D, ID, count } = courses(N, W, 6, k => { const n = 3 + (r() < 0.5 ? 1 : 0), o = r(); return even(n, W, o, 0.45, r); }, 0.02), s = sheet(N), { C, H, R } = s; s.ID = ID;
  const C2 = new Uint8ClampedArray(N * N * 4), R2 = new Float32Array(N * N), { A, B, G, S } = fields(N), m = N - 1, f = N / 1024, o1 = 401 * f | 0, o2 = 95 * f | 0;
  const T = Array.from({ length: count + 1 }, () => { const k = (r() - 0.5) * 0.2, w = (r() - 0.5) * 14; return [1 + k, w, r(), r() * N | 0]; });
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const t = T[ID[i]], sh = t[3], a = A[i], a2 = A[(y + o1 & m) * N + (x + sh & m)], b = B[(y + sh & m) * N + (x + o2 & m)], b2 = B[(x + o2 & m) * N + (y + o1 & m)], gr = G[i], bed = S[(x + (a2 * 40 | 0) & m) * N + (y * 1 + sh & m)]; // bedding planes run level through each block
    const d = D[i] + (b2 - 0.5) * 0.011 + (gr - 0.5) * 0.002, k = sstep(0.003, 0.0065, d), e = sstep(0, 0.035, d), pit = sstep(0.7, 0.8, B[(y * 4 + sh & m) * N + (x * 4 + o1 & m)]) * (0.35 + b * 0.8) + sstep(0.78, 0.86, gr) * 0.4, q = 1 - k;
    H[i] = k * (0.004 + e * 0.005 + a2 * 0.007 + bed * 0.003 + (t[2] - 0.5) * 0.004) - pit * 0.0022 * k + gr * 0.0007 + b2 * 0.001;
    const v = t[0] * (0.9 + e * 0.06 + (a2 - 0.5) * 0.24 + (bed - 0.5) * 0.16 + (gr - 0.5) * 0.1) * (1 - pit * 0.17), dirt = sstep(0.52, 0.85, a) * 0.1, p = i * 4, w = t[1] * 0.5 + (a2 - 0.5) * 12;
    C[p] = 201 * (v - dirt) * k + 158 * q; C[p + 1] = (178 * (v - dirt) - w * 0.4) * k + 142 * q; C[p + 2] = (139 * (v - dirt * 0.9) - w) * k + 118 * q; C[p + 3] = a * 255;
    R[i] = 0.84 + (gr - 0.5) * 0.12 - e * 0.05;
    // wet: water runs down in sheets, algae and black crust where it is slow
    const st = S[(y & m) * N + (x + (a * 46 * f | 0) + o1 & m)], wet = sstep(0.42, 0.62, st * 0.65 + a2 * 0.35), alg = sstep(0.46, 0.72, a * 0.6 + b2 * 0.4), blk = sstep(0.5, 0.75, st * 0.55 + b * 0.45) * 0.55, z = v * (1 - blk) * (1 - wet * 0.22) * (0.55 + 0.45 * k);
    C2[p] = (120 - alg * 56) * z; C2[p + 1] = (122 - alg * 28) * z; C2[p + 2] = (101 - alg * 45) * z; C2[p + 3] = a * 255;
    R2[i] = 0.62 - wet * 0.46 + alg * 0.1 + (gr - 0.5) * 0.12;
  }
  s.C2 = C2; s.R2 = R2; return s;
}
function paintAdoquin(N) {
  const W = METRES.adoquin, r = rng(29), { D, ID, count } = courses(N, W, 26, k => even(16, W, (k & 1) * 0.5 + r() * 0.16, 0.34, r), 0.03), s = sheet(N), { C, H, R } = s; s.ID = ID;
  const { A, B, G } = fields(N), m = N - 1, f = N / 1024, o1 = 333 * f | 0;
  const T = Array.from({ length: count + 1 }, () => { const k = 0.88 + r() * 0.26, h = r(); return h < 0.14 ? [124 * k, 111 * k, 101 * k, r()] : h < 0.42 ? [106 * k, 109 * k, 112 * k, r()] : [117 * k, 113 * k, 107 * k, r()]; });
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], b2 = B[(x + o1 & m) * N + (y + o1 & m)], gr = G[i], gg = G[(y + o1 & m) * N + (x + o1 & m)], t = T[ID[i]];
    const d = D[i] + (b - 0.5) * 0.009, k = sstep(0.005, 0.009, d), z = clamp((d - 0.005) / 0.04, 0, 1), dome = Math.sqrt(z * (2 - z)), q = 1 - k, crown = sstep(0.35, 0.85, dome + (b2 - 0.5) * 0.25);
    H[i] = k * (0.003 + dome * 0.0105 + (t[3] - 0.5) * 0.005 + (b2 - 0.5) * 0.005 + gr * 0.0011 * (1.3 - crown)) + q * (b2 * 0.002 + gr * 0.0012);
    const speck = (gr > 0.66 ? 0.14 : 0) - (gg > 0.68 ? 0.2 : 0), v = 0.66 + dome * 0.32 + (b2 - 0.5) * 0.2 + speck + (a - 0.5) * 0.16, p = i * 4, sand = 0.62 + (gr - 0.5) * 0.5 + (a - 0.5) * 0.3;
    C[p] = t[0] * v * k + 108 * sand * q; C[p + 1] = t[1] * v * k + 92 * sand * q; C[p + 2] = t[2] * v * k + 70 * sand * q; C[p + 3] = a * 255;
    R[i] = (0.8 - crown * 0.44 + (b2 - 0.5) * 0.16 + (gr - 0.5) * 0.1) * k + 0.95 * q;
  }
  return s;
}
function paintLosa(N) {
  const W = METRES.losa, r = rng(31), { D, ID, count } = courses(N, W, 4, k => even(3, W, (k & 1) * 0.5 + 0.1, 0.12, r), 0.012), s = sheet(N), { C, H, R } = s; s.ID = ID;
  const { A, B, G, S } = fields(N), m = N - 1, f = N / 1024;
  const T = Array.from({ length: count + 1 }, () => [0.9 + r() * 0.2, (r() - 0.5) * 16, r() * N | 0, r() * N | 0]);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const t = T[ID[i]], a = A[i], a2 = A[(y + t[2] & m) * N + (x + t[3] & m)], b = B[(x + t[3] & m) * N + (y + t[2] & m)], b2 = B[i], gr = G[i];
    const d = D[i] + (b2 - 0.5) * 0.007, k = sstep(0.003, 0.006, d), e = sstep(0, 0.03, d), q = 1 - k, rip = S[(x + (a2 * 90 * f | 0) & m) * N + (y + t[2] + (a2 * 140 * f | 0) & m)], worn = sstep(0.4, 0.7, a), vein = 1 - sstep(0, 0.025, Math.abs(a2 - 0.52));
    H[i] = k * (0.004 + e * 0.0032 + a2 * 0.005 + rip * 0.0026 * (1.2 - worn) + b * 0.0012 + gr * 0.0003) + q * gr * 0.001;
    const v = t[0] * (0.88 + e * 0.08 + (a2 - 0.5) * 0.18 + (rip - 0.5) * 0.12 + (b - 0.5) * 0.1 + (gr - 0.5) * 0.06 + vein * 0.05) - sstep(0.6, 0.85, b2 * 0.4 + a * 0.6) * 0.1, p = i * 4;
    C[p] = 189 * v * k + 104 * q; C[p + 1] = (174 * v - t[1] * 0.15) * k + 92 * q; C[p + 2] = (150 * v - t[1] * 0.6) * k + 74 * q; C[p + 3] = a * 255;
    R[i] = (0.74 - worn * 0.26 + (b - 0.5) * 0.2 + (gr - 0.5) * 0.08) * k + 0.95 * q;
  }
  return s;
}
function paintBarro(N) {
  const W = METRES.barro, n = 4, s = sheet(N, true), { C, H, R, ID } = s, { A, B, G } = fields(N), m = N - 1, f = N / 1024, r = rng(43), u = N / n, q0 = 0.058, px = N / W;
  const g = canvas(N); g.fillStyle = '#e4e2d8'; g.fillRect(0, 0, N, N);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { // the olambrillas: four little drawings in rotation
    g.save(); g.translate(i * u, j * u); g.scale(q0 * px / 60, q0 * px / 60); const k = (i % n + (j % n) * 2) % 4; g.strokeStyle = g.fillStyle = '#23509f'; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(0, -49); g.lineTo(49, 0); g.lineTo(0, 49); g.lineTo(-49, 0); g.closePath(); g.stroke();
    if (k === 0) { g.beginPath(); for (let a = 0; a < 16; a++) { const q = a * Math.PI / 8, d = a & 1 ? 14 : 31; g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.closePath(); g.fill(); g.fillStyle = '#d9a23f'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); }
    if (k === 1) for (let a = 0; a < 4; a++) { g.rotate(Math.PI / 2); brush(g, 3, 0, 12, -16, 28, -12, 34, 0, 9); brush(g, 3, 0, 12, 16, 28, 12, 34, 0, 9); g.beginPath(); g.arc(19, 19, 3, 0, 7); g.fill(); }
    if (k === 2) { for (let a = 0; a < 8; a++) { g.rotate(Math.PI / 4); brush(g, 6, 0, 14, 0, 22, 2, 31, 0, 11, 0.6); } g.fillStyle = '#d9a23f'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }
    if (k === 3) { g.fillRect(-4, -30, 8, 60); g.fillRect(-30, -4, 60, 8); g.beginPath(); g.moveTo(0, -17); g.lineTo(17, 0); g.lineTo(0, 17); g.lineTo(-17, 0); g.closePath(); g.fill(); g.fillStyle = '#e4e2d8'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }
    g.restore();
  }
  const K = pixels(g), T = Array.from({ length: 16 }, () => [0.84 + r() * 0.32, r(), r() * N | 0]), t0 = W / n;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const X = x / px, Y = y / px, cx = Math.floor(X / t0), cy = Math.floor(Y / t0), fx = X - cx * t0, fy = Y - cy * t0, dx = Math.min(fx, t0 - fx), dy = Math.min(fy, t0 - fy), t = T[cy * n + cx];
    const a = A[i], a2 = A[(y + t[2] & m) * N + (x + t[2] & m)], b = B[i], gr = G[i], de = (q0 - dx - dy) * 0.7071, p = i * 4, w = (b - 0.5) * 0.005;
    if (de > 0) { // olambrilla
      const e = ((N - 1 - y) * N + x) * 4, k = sstep(0.0022, 0.0036, de + w * 0.3), q = 1 - k, sh = 0.9 + (b - 0.5) * 0.16 + (a - 0.5) * 0.12, z = clamp((de - 0.002) / 0.008, 0, 1);
      C[p] = K[e] * sh * k + 150 * q; C[p + 1] = K[e + 1] * sh * k + 132 * q; C[p + 2] = K[e + 2] * sh * k + 106 * q; H[i] = k * (0.003 + Math.sqrt(z) * 0.0012) + b * 0.0003; R[i] = (0.2 + b * 0.12) * k + 0.9 * q; ID[i] = 100 + (Math.round(Y / t0) % n) * n + Math.round(X / t0) % n;
    } else {
      const d = Math.min(dx, dy, -de) + w, k = sstep(0.0025, 0.0045, d), q = 1 - k, z = clamp((d - 0.002) / 0.018, 0, 1), dome = Math.sqrt(z * (2 - z)), worn = sstep(0.4, 0.75, a), pit = sstep(0.72, 0.84, B[(y * 2 + t[2] & m) * N + (x * 2 & m)]);
      const v = t[0] * (0.84 + dome * 0.12 + (a2 - 0.5) * 0.36 + (gr - 0.5) * 0.12 + (b - 0.5) * 0.12) * (1 - pit * 0.2), c = t[1] * 12 + (a2 - 0.5) * 26;
      C[p] = (178 * v) * k + 150 * q; C[p + 1] = (90 * v + c * 0.7) * k + 132 * q; C[p + 2] = (62 * v + c * 0.5) * k + 106 * q; H[i] = k * (0.0022 + dome * 0.0022 + a2 * 0.0025 - pit * 0.001) + gr * 0.0004; R[i] = (0.66 - worn * 0.22 + (b - 0.5) * 0.2) * k + 0.92 * q; ID[i] = cy * n + cx;
    }
    C[p + 3] = a * 255;
  }
  return s;
}
function paintTierra(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1, r = rng(47), f = N / 512, P = new Float32Array(N * N);
  for (let k = 0; k < 520; k++) stamp(P, N, r() * N, r() * N, (1.2 + r() * r() * 4.5) * f, 0.35 + r() * 0.65, 1); // pebbles
  for (let i = 0; i < N * N; i++) {
    const a = A[i], b = B[i], gr = G[i], gg = G[(i * 1 + 77 * N + 31) % (N * N)], pb = P[i], v = 0.9 + (a - 0.5) * 0.3 + (b - 0.5) * 0.24 + (gr - 0.5) * 0.3 - (gg > 0.72 ? 0.12 : 0) + pb * 0.12, pale = sstep(0.5, 0.8, a) * 18 + pb * 22, p = i * 4;
    C[p] = 196 * v + pale * 0.4; C[p + 1] = 148 * v + pale * 0.8; C[p + 2] = 78 * v + pale * 1.3; C[p + 3] = a * 255;
    H[i] = a * 0.016 + b * 0.006 + gr * 0.0016 + pb * 0.004; R[i] = 0.93 + (gr - 0.5) * 0.08 - pb * 0.15;
  }
  return s;
}
/** Adds (or with sign -1 digs) a round bump, wrapped; keeps the greater value. */
function stamp(P, N, cx, cy, rad, h, sharp) {
  const m = N - 1, x0 = Math.floor(cx - rad), x1 = Math.ceil(cx + rad), y0 = Math.floor(cy - rad), y1 = Math.ceil(cy + rad), k = 1 / (rad * rad);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = 1 - ((x - cx) * (x - cx) + (y - cy) * (y - cy)) * k; if (d > 0) { const v = (sharp === 1 ? Math.sqrt(d) : d) * h, i = (y & m) * N + (x & m); if (v > P[i]) P[i] = v; } }
}

// ───────────────────────────── azulejos ─────────────────────────────
const GLAZE = { white: '#e2e1d8', cobalt: '#1d4798', honey: '#c9892a', green: '#23754f', black: '#23252b', line: '#2b2124' };
/**
 * Turns a drawing into glazed ware. art: colours. rel: R = joint (sunk, matt), G = raised dry line (cuerda seca), B = piece number.
 * The drawing is read through a small warp, so that no line is ruler straight, and the glaze pools and thins.
 */
function glaze(N, metres, art, rel, o) {
  const s = sheet(N, true), { C, H, R, ID } = s, K = pixels(art), Q = pixels(rel), { A, B, G } = fields(N), m = N - 1, M0 = scratch(N, 'm'), J = scratch(N, 'j'), f = N / 1024, src = new Uint32Array(N * N), amp = o.warp * N / metres, half = amp / 2, o1 = 300 * f | 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const wx = Math.round(B[i] * amp - half), wy = Math.round(B[(y + o1 & m) * N + (x + o1 & m)] * amp - half), e = ((N - 1 - (y + wy & m)) * N + (x + wx & m)) * 4;
    src[i] = e; const e2 = ((N - 1 - y) * N + x) * 4, j = Math.max(Q[e2], o.jointWarp ? Q[e] : 0) / 255; J[i] = j; M0[i] = Math.max(j, Q[e + 1] / 255); ID[i] = Q[e2 + 2];
  }
  const Bl = blur(M0, N, Math.max(1, Math.round(o.dome * N / metres))), T = new Float32Array(256), T2 = new Float32Array(256), r = rng(o.seed); for (let i = 0; i < 256; i++) { T[i] = (r() - 0.5) * o.vary; T2[i] = (r() - 0.5) * o.vary; }
  for (let i = 0; i < N * N; i++) {
    const e = src[i], id = ID[i], j = sstep(0.25, 0.75, J[i]), ln = Q[e + 1] / 255 * (1 - j), a = A[i], b = B[i], gr = G[i], pool = Bl[i], p = i * 4, g0 = 1 - j;
    let cr = K[e], cg = K[e + 1], cb = K[e + 2]; const lum = (cr + cg + cb) / 765, sat = 1 - lum; // coloured glaze is translucent: it varies much more than the white
    const v = 1 + T[id] * (0.5 + sat) + (b - 0.5) * (0.07 + sat * 0.42) + (a - 0.5) * (0.06 + sat * 0.22) - pool * (0.05 + 0.16 * sat) + (gr > 0.74 ? -0.06 : 0), lift = clamp((b - 0.55) * sat * 46 * (1 - ln), 0, 24); // thin glaze lets the white slip through
    const chip = o.chips * sstep(0.79, 0.82, b * 0.5 + pool * 0.5) * g0; // small losses down to the biscuit along the edges
    cr = cr * v + lift + T2[id] * 26; cg = cg * v + lift; cb = cb * v + lift * 0.8 - T2[id] * 22;
    const l = 0.93 + (gr - 0.5) * 0.18 + (a - 0.5) * 0.25;
    C[p] = (cr * (1 - chip) + 172 * chip) * g0 + 190 * l * j; C[p + 1] = (cg * (1 - chip) + 118 * chip) * g0 + 180 * l * j; C[p + 2] = (cb * (1 - chip) + 84 * chip) * g0 + 160 * l * j; C[p + 3] = a * 255;
    H[i] = g0 * (o.joint + (1 - pool) * o.belly + ln * o.line + (b - 0.5) * 0.00035 + (a - 0.5) * 0.0012 - chip * 0.0004) + j * gr * 0.0003;
    R[i] = (0.17 + (b - 0.5) * 0.1 + (gr > 0.7 ? 0.05 : 0) + ln * 0.4 + chip * 0.5) * g0 + 0.9 * j;
  }
  return s;
}
/** Square tile joints and tile numbers for n x n tiles. */
function tileGrid(N, n, joint) {
  const g = canvas(N), u = N / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = `rgb(0,0,${j * n + i + 1})`; g.fillRect(i * u, j * u, u, u); }
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff0000'; const w = Math.max(1, joint); for (let i = 0; i <= n; i++) { g.fillRect(i * u - w / 2, 0, w, N); g.fillRect(0, i * u - w / 2, N, w); }
  return g;
}
/** Lacería: an eight-fold star on every tile, straps woven over and under, colours in cuerda seca. */
function paintAzulejoA(N) {
  const n = 4, u = N / n, ap = 0.5, ang = i => i * Math.PI / 4, P = i => [Math.cos(ang(i)) * ap, Math.sin(ang(i)) * ap]; // octagon edge midpoints
  const cross = (a, b, c, d) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = d[0] - c[0], y2 = d[1] - c[1], t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / (x1 * y2 - y1 * x2); return [a[0] + x1 * t, a[1] + y1 * t, t]; };
  const chords = Array.from({ length: 8 }, (_, i) => [P(i), P(i + 3)]), hits = chords.map((c, i) => chords.map((d, j) => j === i ? null : cross(c[0], c[1], d[0], d[1])).filter(h => h && h[2] > 0.001 && h[2] < 0.999).sort((p, q) => p[2] - q[2]));
  // the square between four octagons, around a tile corner: straps leave each edge midpoint and bend once
  const s = 2 * ap * Math.tan(Math.PI / 8), sq = Array.from({ length: 4 }, (_, k) => { const t = -Math.PI / 4 + k * Math.PI / 2, q = t + Math.PI / 4, q2 = t + Math.PI / 2, e = 0.1464 * s * Math.SQRT2; return [[Math.cos(t) * s / 2, Math.sin(t) * s / 2], [Math.cos(q) * e, Math.sin(q) * e], [Math.cos(q2) * s / 2, Math.sin(q2) * s / 2]]; });
  const unit = (rel) => { // one tile drawn at u pixels
    const g = canvas(Math.round(u)), W = 0.052, E = 0.017, poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
    const L = rel ? '#00ff00' : GLAZE.line, WH = rel ? '#000' : GLAZE.white; g.scale(u, u); g.translate(0.5, 0.5); g.lineJoin = 'miter';
    if (rel) { g.fillStyle = '#000'; g.fillRect(-1, -1, 2, 2); } else {
      g.fillStyle = GLAZE.cobalt; g.fillRect(-1, -1, 2, 2);
      for (let k = 0; k < 4; k++) { g.save(); g.translate((k & 1) - 0.5, (k >> 1) - 0.5); poly([...Array(8)].map((_, i) => i & 1 ? sq[i >> 1][1] : sq[i >> 1][0]), GLAZE.honey); g.restore(); }
      const ring = [0, 1, 2, 3].map(k => hits.map(h => h[k]));
      const byAngle = pts => pts.slice().sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
      const outer = byAngle(ring[0]), inner = byAngle(ring[1]), r0 = Math.hypot(outer[0][0], outer[0][1]); // cobalt ground, green points, honey in the middle
      poly([...Array(16)].map((_, i) => { const a = i * Math.PI / 8, d = i & 1 ? r0 : ap; return [Math.cos(a) * d, Math.sin(a) * d]; }), GLAZE.green);
      const ri = Math.hypot(inner[0][0], inner[0][1]), ai = Math.atan2(inner[0][1], inner[0][0]); poly([...Array(16)].map((_, i) => { const a = ai + i * Math.PI / 8, d = i & 1 ? ri * 0.76 : r0; return [Math.cos(a) * d, Math.sin(a) * d]; }), GLAZE.honey);
    }
    const strap = (pts, cap) => { g.lineCap = cap; const go = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }; g.strokeStyle = L; g.lineWidth = W + 2 * E; go(); g.strokeStyle = WH; g.lineWidth = W; go(); };
    const over = (c, t, l) => { const [a, b] = c, d = [b[0] - a[0], b[1] - a[1]], q = l / Math.hypot(d[0], d[1]); const f = v => [a[0] + d[0] * v, a[1] + d[1] * v], go = () => { g.beginPath(); g.moveTo(...f(t - q)); g.lineTo(...f(t + q)); g.stroke(); }; g.lineCap = 'butt'; g.strokeStyle = L; g.lineWidth = W + 2 * E; go(); g.strokeStyle = WH; g.lineWidth = W; g.beginPath(); g.moveTo(...f(t - q * 1.12)); g.lineTo(...f(t + q * 1.12)); g.stroke(); };
    for (let k = 0; k < 4; k++) { g.save(); g.translate((k & 1) - 0.5, (k >> 1) - 0.5); sq.forEach(p => strap(p, 'butt')); g.restore(); }
    chords.forEach(c => { g.lineCap = 'butt'; g.strokeStyle = L; g.lineWidth = W + 2 * E; g.beginPath(); g.moveTo(...c[0]); g.lineTo(...c[1]); g.stroke(); });
    chords.forEach(c => { g.strokeStyle = WH; g.lineWidth = W; g.beginPath(); g.moveTo(...c[0]); g.lineTo(...c[1]); g.stroke(); });
    chords.forEach((c, i) => { over(c, 0, 0.055); hits[i].forEach((h, k) => { if (k & 1) over(c, h[2], 0.052); }); });
    // the eye of the star
    const e8 = (d, c) => poly([...Array(16)].map((_, i) => { const a = i * Math.PI / 8, z = i & 1 ? d * 0.72 : d; return [Math.cos(a) * z, Math.sin(a) * z]; }), c);
    e8(0.115, L); e8(0.09, rel ? '#000' : GLAZE.white); e8(0.052, L); e8(0.034, rel ? '#000' : GLAZE.cobalt);
    return g.canvas;
  };
  const art = canvas(N), rel = tileGrid(N, n, N * 0.0026 / METRES.azulejoA), a = unit(false), b = unit(true), r = rng(2);
  const lay = canvas(N); rel.globalCompositeOperation = 'lighter';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (r() - 0.5) * u * 0.012, dy = (r() - 0.5) * u * 0.012, k = r() * 4 | 0; for (const [g, c] of [[art, a], [lay, b]]) { g.save(); g.beginPath(); g.rect(i * u, j * u, u, u); g.clip(); g.translate((i + 0.5) * u, (j + 0.5) * u); g.rotate(k * Math.PI / 2 + (dx - dy) / u * 0.3); g.drawImage(c, -u / 2 - 1.5 + dx, -u / 2 - 1.5 + dy, u + 3, u + 3); g.restore(); } }
  rel.drawImage(lay.canvas, 0, 0);
  return glaze(N, METRES.azulejoA, art, rel, { warp: 0.0022, dome: 0.0035, belly: 0.0011, line: 0.0005, joint: 0.0013, vary: 0.2, chips: 0.7, seed: 8 });
}
/** Alicatado: thousands of cut pieces. Curved three-armed "birds" in green, black and honey, white between, a star in each. */
function paintAzulejoB(N) {
  const nx = 9, ny = 10, a = N / nx, h = N / ny, art = canvas(N), rel = canvas(N), r = rng(6); art.fillStyle = GLAZE.white; art.fillRect(0, 0, N, N); rel.fillStyle = '#ff0000'; rel.fillRect(0, 0, N, N);
  const jw = N * 0.0021 / METRES.azulejoB, zig = [0, 1, 2, 0, 1, 2, 1, 0, 2, 1], cols = [GLAZE.green, GLAZE.black, GLAZE.honey]; let id = 1;
  const bird = (g, A, B, C) => { g.beginPath(); g.moveTo(...A); for (const [p, q] of [[A, B], [B, C], [C, A]]) { const dx = q[0] - p[0], dy = q[1] - p[1], nX = -dy * 0.36, nY = dx * 0.36; // every edge bulges out, then in: neighbours fit
    g.bezierCurveTo(p[0] + dx * 0.12 + nX, p[1] + dy * 0.12 + nY, p[0] + dx * 0.4 + nX, p[1] + dy * 0.4 + nY, p[0] + dx * 0.5, p[1] + dy * 0.5); g.bezierCurveTo(p[0] + dx * 0.6 - nX, p[1] + dy * 0.6 - nY, p[0] + dx * 0.88 - nX, p[1] + dy * 0.88 - nY, q[0], q[1]); } g.closePath(); };
  const star = (g, x, y, R0, k) => { g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6 + 0.26, d = i & 1 ? R0 * k : R0; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let up = 0; up < 2; up++) {
    const o = (j & 1) * a / 2, x = i * a + o, y = j * h, T = up ? [[x, y + h], [x + a, y + h], [x + a / 2, y]] : [[x + a / 2, y], [x + a, y + h], [x + a * 1.5, y]].map(p => p); if (!up) { T[0] = [x + a / 2, y]; T[1] = [x + a * 1.5, y]; T[2] = [x + a, y + h]; }
    const cen = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3], col = up ? cols[(i + zig[j]) % 3] : GLAZE.white, k1 = id = id % 250 + 1, k2 = id = id % 250 + 1, inner = up ? GLAZE.white : cols[(i + zig[j] + 2) % 3], hole = up || (i + j) % 2 === 0;
    for (const ox of [0, -N]) for (const oy of [0, -N, N]) { if (ox && x + a * 1.8 < N || oy < 0 && j < ny - 1 || oy > 0 && j > 0) continue; const t = T.map(p => [p[0] + ox, p[1] + oy]);
      bird(art, ...t); art.fillStyle = col; art.fill(); rel.fillStyle = `rgb(0,0,${k1})`; rel.strokeStyle = '#ff0000'; rel.lineWidth = jw; bird(rel, ...t); rel.fill(); rel.stroke();
      if (hole) { const R0 = a * (up ? 0.17 : 0.14), cx = cen[0] + ox, cy = cen[1] + oy; star(art, cx, cy, R0, 0.6); art.fillStyle = inner; art.fill(); star(rel, cx, cy, R0, 0.6); rel.fillStyle = `rgb(0,0,${k2})`; rel.fill(); rel.lineWidth = jw * 0.8; rel.stroke(); } }
  }
  return glaze(N, METRES.azulejoB, art, rel, { warp: 0.001, jointWarp: true, dome: 0.0022, belly: 0.0009, line: 0, joint: 0.0011, vary: 0.2, chips: 0.5, seed: 12 });
}
/** Triana painted tile: panels of 2 x 2 tiles, cobalt brushwork on tin white, a yellow line round each panel. */
function paintAzulejoC(N) {
  const n = 4, u = N / n, art = canvas(N), r = rng(9), D = [29, 62, 140], M1 = [47, 96, 178]; art.fillStyle = '#e3e5e0'; art.fillRect(0, 0, N, N);
  const g = art, ink = (c, a) => { g.fillStyle = g.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`; }, dk = () => ink(D, 0.78 + r() * 0.2), wash = (a = 0.4) => ink(M1, a + r() * 0.12), yl = () => { g.fillStyle = g.strokeStyle = '#d99a26'; };
  const j = k => (r() - 0.5) * k, dot = (x, y, d) => { g.beginPath(); g.arc(x + j(0.01), y + j(0.01), d, 0, 7); g.fill(); };
  // a leaf: pale wash, dark contour on the shaded side, centre rib
  const leaf = (x, y, a, l, w, bend) => { g.save(); g.translate(x, y); g.rotate(a + j(0.1)); wash(0.42); brush(g, 0, 0, l * 0.3, bend * 0.5, l * 0.7, bend, l, bend * 0.4, w, 0.42); dk(); brush(g, 0, w * 0.1, l * 0.3, bend * 0.5 + w * 0.62, l * 0.7, bend + w * 0.5, l, bend * 0.4, w * 0.3, 0.5); brush(g, 0, 0, l * 0.3, bend * 0.5, l * 0.6, bend * 0.9, l * 0.85, bend * 0.55, w * 0.13); g.restore(); };
  const spiral = (x, y, a, sz, dir) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, dir); dk(); brush(g, 0, 0, sz * 0.5, -sz * 0.1, sz * 1.05, sz * 0.12, sz * 0.98, sz * 0.6, 0.04, 0.4, 0.5); brush(g, sz * 0.98, sz * 0.58, sz * 0.92, sz * 0.98, sz * 0.38, sz * 0.96, sz * 0.42, sz * 0.58, 0.032, 0.1, 0.4); brush(g, sz * 0.42, sz * 0.6, sz * 0.46, sz * 0.36, sz * 0.74, sz * 0.4, sz * 0.7, sz * 0.62, 0.026, 0.1); dot(sz * 0.66, sz * 0.64, 0.024); g.restore(); };
  const petals = (k, r0, l, w, a0 = 0) => { for (let i = 0; i < k; i++) { g.save(); g.rotate(a0 + i * 6.2832 / k + j(0.05)); wash(0.45); brush(g, r0, 0, r0 + l * 0.4, -w * 0.12, r0 + l * 0.8, w * 0.1, r0 + l, 0, w, 0.62, 0.3); dk(); brush(g, r0, 0, r0 + l * 0.3, -w * 0.62, r0 + l * 0.8, -w * 0.66, r0 + l, 0, w * 0.17, 0.6, 0.4); brush(g, r0, 0, r0 + l * 0.3, w * 0.62, r0 + l * 0.8, w * 0.66, r0 + l, 0, w * 0.24, 0.6, 0.4); brush(g, r0, 0, r0 + l * 0.2, 0, r0 + l * 0.5, 0, r0 + l * 0.66, 0, w * 0.16); g.restore(); } };
  const carnation = (x, y, a, z) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * 0.36); wash(0.5); brush(g, 0.02, 0, 0.1, 0, 0.2, 0, 0.3 - Math.abs(i) * 0.02, 0, 0.125, 0.8, 0.5); dk(); for (let k = -1; k < 2; k++) brush(g, 0.3 - Math.abs(i) * 0.02, k * 0.036, 0.26, k * 0.034, 0.2, k * 0.024, 0.1, k * 0.008, 0.026, 0.12); g.restore(); } dk(); brush(g, -0.1, 0, -0.03, -0.07, 0.03, -0.05, 0.1, -0.02, 0.05); brush(g, -0.1, 0, -0.03, 0.07, 0.03, 0.05, 0.1, 0.02, 0.05); g.restore(); };
  const frame = () => { for (const [d, w, c] of [[0.9, 0.046, 1], [0.86, 0.011, 0], [0.94, 0.012, 0]]) { c ? yl() : dk(); g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 32; k++) { const e = k / 8, s = Math.floor(e) % 4, f = (e % 1) * 2 - 1, p = [[f, -1], [1, f], [-f, 1], [-1, -f]][s]; g.lineTo(p[0] * d + j(0.006), p[1] * d + j(0.006)); } g.closePath(); g.stroke(); } };
  const A = () => { // rosette, scrolls to the corners, a carnation on each axis
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2);
      dk(); brush(g, 0.3, 0, 0.4, 0.02, 0.48, -0.02, 0.56, 0, 0.034, 0.5, 0.6); carnation(0.6, 0, 0, 0.72); leaf(0.42, 0.01, 0.9, 0.2, 0.075, 0.03); leaf(0.42, -0.01, -0.9, 0.2, 0.075, -0.03);
      g.rotate(Math.PI / 4); dk(); brush(g, 0.32, 0, 0.5, 0.03, 0.62, -0.03, 0.8, 0, 0.034, 0.5, 0.6); spiral(0.56, 0.0, 0.62, 0.27, 1); spiral(0.56, 0.0, -0.62, 0.27, -1); leaf(0.78, 0, 0, 0.32, 0.13, 0.0); leaf(0.8, 0.02, 0.62, 0.22, 0.085, 0.04); leaf(0.8, -0.02, -0.62, 0.22, 0.085, -0.04); g.restore(); }
    petals(8, 0.12, 0.23, 0.17); petals(8, 0.1, 0.12, 0.075, Math.PI / 8); yl(); dot(0, 0, 0.1); dk(); g.lineWidth = 0.018; g.beginPath(); g.arc(0, 0, 0.105, 0, 7); g.stroke(); for (let k = 0; k < 6; k++) dot(Math.cos(k * 1.047) * 0.055, Math.sin(k * 1.047) * 0.055, 0.013); };
  const B = () => { // a four-lobed yellow ring, tulips inside, scrolls outside
    g.lineWidth = 0.036; yl(); g.beginPath(); for (let k = 0; k < 4; k++) g.arc(Math.cos(k * 1.5708) * 0.27, Math.sin(k * 1.5708) * 0.27, 0.285, k * 1.5708 - 1.62, k * 1.5708 + 1.62); g.closePath(); g.stroke(); dk(); g.lineWidth = 0.011; g.stroke();
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); carnation(0.2, 0, 0, 0.82); dk(); brush(g, 0.6, 0, 0.66, 0.02, 0.72, -0.02, 0.78, 0, 0.03, 0.5, 0.6); leaf(0.6, 0, 0, 0.22, 0.12, 0); spiral(0.6, 0.03, 0.95, 0.24, 1); spiral(0.6, -0.03, -0.95, 0.24, -1); dot(0.8, 0.13, 0.022); dot(0.8, -0.13, 0.022);
      g.rotate(Math.PI / 4); leaf(0.47, 0, 0, 0.42, 0.17, 0.0); leaf(0.5, 0.02, 0.55, 0.3, 0.1, 0.05); leaf(0.5, -0.02, -0.55, 0.3, 0.1, -0.05); dk(); dot(1.0, 0, 0.034); dot(1.06, 0.07, 0.018); dot(1.06, -0.07, 0.018); g.restore(); }
    petals(4, 0.03, 0.13, 0.1, Math.PI / 4); yl(); dot(0, 0, 0.05); };
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.save(); g.beginPath(); g.rect(x * 2 * u, y * 2 * u, 2 * u, 2 * u); g.clip(); g.translate((2 * x + 1) * u, (2 * y + 1) * u); g.scale(u, u); (x + y) & 1 ? B() : A(); frame(); g.restore(); }
  return glaze(N, METRES.azulejoC, art, tileGrid(N, n, N * 0.0026 / METRES.azulejoC), { warp: 0.0016, dome: 0.004, belly: 0.0011, line: 0, joint: 0.0013, vary: 0.13, chips: 0.8, seed: 21 });
}

// ───────────────────────────── carved stucco and roof ─────────────────────────────
/** Sebka: an ogee lattice of double bands with cusps, ataurique leaves cut deep in every cell. Drawn as heights. */
function paintYeso(N) {
  const g = canvas(N), nx = 4, ny = 3, w = N / nx, h = N / ny; g.fillStyle = '#141414'; g.fillRect(0, 0, N, N);
  const gray = v => { const k = Math.round(v * 255); g.fillStyle = g.strokeStyle = `rgb(${k},${k},${k})`; };
  const ogee = [[0, 0, 0, 0.2, 0.5, 0.3, 0.5, 0.5], [0, 0, 0, 0.2, -0.5, 0.3, -0.5, 0.5], [0.5, 0.5, 0.5, 0.7, 0, 0.8, 0, 1], [-0.5, 0.5, -0.5, 0.7, 0, 0.8, 0, 1]];
  const lf = (x, y, a, l, wd, bend) => { g.save(); g.translate(x, y); g.rotate(a); for (const [k, v] of [[1, 0.36], [0.78, 0.5], [0.52, 0.6]]) { gray(v); brush(g, 0, 0, l * 0.3, bend * 0.2, l * 0.8, bend * 0.6, l * (0.86 + 0.14 * k), bend, wd * k, 0.42, 0.25); } gray(0.27); brush(g, l * 0.05, 0, l * 0.3, bend * 0.2, l * 0.7, bend * 0.5, l * 0.86, bend * 0.75, wd * 0.16); g.restore(); };
  const cell = v => { // x in -0.5..0.5, y from 0 (bottom tip) to 1, in units of w across and h up
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); gray(0.42); brush(g, 0, 0.2, 0.05, 0.34, 0.3, 0.36, 0.3, 0.5, 0.05, 0.3, 0.7); brush(g, 0.3, 0.5, 0.3, 0.64, 0.12, 0.62, 0.13, 0.52, 0.042, 0.1, 0.5);
      lf(0.3, 0.47, -0.55, 0.15, 0.09, 0.03); lf(0.27, 0.6, 1.75, 0.17, 0.1, -0.04); lf(0.05, 0.3, -0.12, 0.22, 0.09, 0.05); lf(0.02, 0.22, -0.3 + 0.9, 0.16, 0.075, 0.03);
      if (v) { lf(0.03, 0.68, 0.62, 0.22, 0.1, 0.05); lf(0.02, 0.7, 1.15, 0.2, 0.085, 0.02); } else { lf(0.02, 0.64, 0.95, 0.2, 0.09, -0.05); lf(0.02, 0.76, 0.7, 0.14, 0.07, 0.03); }
      gray(0.58); g.beginPath(); g.arc(0.155, 0.545, 0.034, 0, 7); g.fill(); gray(0.3); g.beginPath(); g.arc(0.155, 0.545, 0.013, 0, 7); g.fill(); g.restore();
    }
    if (v) { for (let k = -3; k <= 3; k++) lf(0, 0.42, 1.5708 + k * 0.36, 0.19 - Math.abs(k) * 0.012, 0.075, 0); gray(0.62); g.beginPath(); g.arc(0, 0.42, 0.045, 0, 7); g.fill(); } // scallop shell
    else { lf(0, 0.36, 1.5708, 0.3, 0.13, 0); lf(0, 0.42, 1.0, 0.17, 0.08, -0.02); lf(0, 0.42, 2.14, 0.17, 0.08, 0.02); }
    lf(0, 0.13, 1.5708, 0.18, 0.1, 0); lf(0, 0.72, 1.5708, 0.19, 0.09, 0);
  };
  for (let j = -1; j <= ny; j++) for (let i = 0; i <= nx; i++) for (let k = 0; k < 2; k++) { g.save(); g.translate((i + k * 0.5) * w, (j + 1 + k * 0.5) * h); g.scale(w, -h); cell(((i % nx) + k) & 1); g.restore(); }
  const bands = (list) => { for (const [lw, v] of list) { gray(v); g.lineWidth = lw * w; g.beginPath(); for (let j = -1; j <= ny; j++) for (let i = 0; i <= nx; i++) for (const c of ogee) { const X = q => (i + q) * w, Y = q => (j + 1 - q) * h; g.moveTo(X(c[0]), Y(c[1])); g.bezierCurveTo(X(c[2]), Y(c[3]), X(c[4]), Y(c[5]), X(c[6]), Y(c[7])); } g.stroke(); } };
  bands([[0.15, 0.2], [0.125, 0.5], [0.115, 0.72], [0.1, 0.84], [0.05, 0.56], [0.032, 0.4], [0.018, 0.36]]);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) for (let k = 0; k < 2; k++) for (const [d, v] of [[0.085, 0.72], [0.07, 0.95], [0.04, 0.6], [0.026, 0.98]]) { gray(v); g.beginPath(); g.arc((i + k * 0.5) * w, (j + k * 0.5) * h, d * w, 0, 7); g.fill(); } // bosses on the crossings
  const K = pixels(g), s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1, f = N / 1024, Z = new Float32Array(N * N), amp = 5 * f;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const wx = Math.round((B[i] - 0.5) * amp), wy = Math.round((B[(x & m) * N + y] - 0.5) * amp); Z[i] = K[((N - 1 - (y + wy & m)) * N + (x + wx & m)) * 4] / 255; }
  const Z1 = N > 300 ? blur(Z, N, Math.max(1, Math.round(1.4 * f))) : Z, wide = blur(Z1, N, Math.max(2, Math.round(13 * f)));
  for (let i = 0; i < N * N; i++) {
    const z = Z1[i], a = A[i], b = B[i], gr = G[i], cav = clamp((wide[i] - z) * 1.7 + 0.1, 0, 0.62), deep = 1 - sstep(0.1, 0.28, z), p = i * 4, blue = deep * sstep(0.5, 0.72, a) * 0.34, red = deep * (1 - sstep(0.26, 0.44, a)) * 0.26; // what is left of the old blue and red in the ground
    const v = (1 - cav) * (0.98 + (a - 0.5) * 0.12 + (b - 0.5) * 0.08 + (gr - 0.5) * 0.05), worn = sstep(0.7, 0.95, z) * 4;
    let cr = 226 * v + worn, cg = 212 * v + worn, cb = 184 * v + worn; cr += (62 - cr) * blue; cg += (86 - cg) * blue; cb += (128 - cb) * blue; cr += (132 - cr) * red; cg += (62 - cg) * red; cb += (44 - cb) * red;
    C[p] = cr; C[p + 1] = cg; C[p + 2] = cb; C[p + 3] = a * 255; H[i] = z * 0.0125 + b * 0.0007 + gr * 0.0003; R[i] = 0.82 + (b - 0.5) * 0.14 - worn * 0.02;
  }
  return s;
}
/** Arabic tiles: covers (cobijas) over channels (canales). The slope runs down towards v = 0, so v must grow towards the ridge. */
function paintTeja(N) {
  const W = METRES.teja, nc = 6, nr = 4, cw = W / nc, L = W / nr, s = sheet(N, true), { C, H, R, ID } = s, { A, B, G, S } = fields(N), m = N - 1, f = N / 1024, r = rng(17), o1 = 251 * f | 0;
  const T = Array.from({ length: 2 * nc * nr }, () => { const k = r(), d = 0.82 + r() * 0.3; return { c: [(166 + k * 28) * d, (92 + k * 48) * d, (64 + k * 44) * d], dx: (r() - 0.5) * 0.012, sk: (r() - 0.5) * 0.014, lip: 0.009 + r() * 0.008, li: r() }; });
  const offs = Array.from({ length: nc * 2 }, (_, i) => (i & 1 ? 0.5 : 0) + (r() - 0.5) * 0.12);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], b2 = B[(x + o1 & m) * N + (y + o1 & m)], gr = G[i], X = x / N * W, Y = y / N * nr + (b - 0.5) * 0.03, c = Math.floor(X / cw);
    let v = Y - offs[c * 2], ro = Math.floor(v), fv = v - ro, id = ((ro % nr + nr) % nr) * nc + c, t = T[id]; const ux = X - (c + 0.5) * cw - t.dx - t.sk * (fv - 0.5), hw = 0.074 - 0.013 * fv, q = Math.abs(ux) / hw;
    let z, shade, nid;
    if (q < 1) { z = 0.024 + Math.sqrt(1 - q * q) * 0.05 + (1 - fv) * t.lip; shade = 0.8 + 0.2 * Math.sqrt(1 - q * q) - sstep(0.86, 1, fv) * 0.42; nid = id; }
    else { // channel, shared with the neighbour column
      const c2 = X / cw - c < 0.5 ? c - 1 : c, cc = (c2 + nc) % nc; v = Y - offs[cc * 2 + 1]; ro = Math.floor(v); fv = v - ro; id = nc * nr + ((ro % nr + nr) % nr) * nc + cc; t = T[id]; const uc = (X - (c2 + 1) * cw) / 0.06; z = Math.min(uc * uc, 1.4) * 0.016 + (1 - fv) * t.lip * 0.9; shade = 0.5 - Math.min(uc * uc, 1) * 0.2 - sstep(0.84, 1, fv) * 0.15; nid = id; }
    const edge = 1 - sstep(0, 0.035, fv), b3 = B[(y * 3 + o1 & m) * N + (x * 3 & m)], li = sstep(0.62, 0.7, b3 * 0.6 + a * 0.4 + (t.li - 0.5) * 0.14 + (gr - 0.5) * 0.12), li2 = sstep(0.64, 0.7, B[(x * 3 & m) * N + (y * 3 + o1 & m)] * 0.62 + b2 * 0.38 + (gr - 0.5) * 0.12), soot = sstep(0.45, 0.8, S[(y & m) * N + (x + (a * 30 | 0) & m)]) * 0.28, p = i * 4;
    const k = shade * (0.98 + (b2 - 0.5) * 0.24 + (gr - 0.5) * 0.16 - soot + edge * 0.1); let cr = t.c[0] * k, cg = t.c[1] * k, cb = t.c[2] * k; const l1 = li * 0.5, l2 = li2 * 0.5 * (1 - li);
    cr += (176 * shade - cr) * l1; cg += (166 * shade - cg) * l1; cb += (124 * shade - cb) * l1; cr += (178 * shade - cr) * l2; cg += (132 * shade - cg) * l2; cb += (52 * shade - cb) * l2;
    C[p] = cr; C[p + 1] = cg; C[p + 2] = cb; C[p + 3] = a * 255; H[i] = z * 0.72 + b2 * 0.0014 + gr * 0.0006 + (li + li2) * 0.0008; R[i] = 0.84 + (gr - 0.5) * 0.12 + li * 0.08; ID[i] = nid;
  }
  return s;
}

// ───────────────────────────── wood ─────────────────────────────
function paintMadera(N, W, np, seed, base, o) {
  const s = sheet(N, true), { C, H, R, ID } = s, { A, B, G, S } = fields(N), m = N - 1, r = rng(seed), pw = W / np, T = Array.from({ length: np }, () => ({ v: 1 + (r() - 0.5) * o.vary, o: r() * N | 0, y: r() * N | 0, kx: (0.3 + r() * 0.4) * pw, ky: r() * W, ks: r() < o.knots ? 0.012 + r() * 0.012 : 0 }));
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const X = x / N * W, c = Math.floor(X / pw), fx = X - c * pw, t = T[c], a = A[(y + t.y & m) * N + (x + t.o & m)], b = B[i], gr = G[i]; let dy = Math.abs(y / N * W - t.ky); dy = Math.min(dy, W - dy);
    let bend = 0, kn = 0; if (t.ks) { const dx = fx - t.kx, d2 = (dx * dx) / (t.ks * t.ks) + dy * dy / (t.ks * t.ks * 5); bend = Math.exp(-d2 * 0.35) * (dx > 0 ? 1 : -1) * t.ks * 1.3; kn = Math.exp(-d2 * d2 * 0.9); } // grain flows round the knot
    const gx = Math.round((fx - bend) / W * N * 1.0 + a * o.wave) + t.o, g1 = S[(y + t.y & m) * N + (gx & m)], g2 = S[(y * 2 + t.o & m) * N + (gx * 3 & m)], ringv = Math.sin(((fx - bend) / pw + a * 0.9) * o.rings) * 0.5 + 0.5, d = Math.min(fx, pw - fx), k = sstep(0.0012, 0.0032, d + (b - 0.5) * 0.0012), e = sstep(0.001, 0.009, d), crack = sstep(0.8, 0.88, g1) * o.crack;
    const v = t.v * (0.72 + g1 * 0.34 + g2 * 0.2 + ringv * o.ring + (a - 0.5) * 0.24 + (gr - 0.5) * 0.08) * (1 - kn * 0.55) * (1 - crack * 0.55) * (0.3 + 0.7 * k) * (0.88 + e * 0.12), p = i * 4, w = (a - 0.5) * 12;
    C[p] = base[0] * v + w; C[p + 1] = base[1] * v; C[p + 2] = base[2] * v - w * 0.5; C[p + 3] = A[i] * 255;
    H[i] = k * 0.003 + e * 0.0014 + (g1 * 0.0011 + g2 * 0.0007) * o.relief - crack * 0.0016 - kn * 0.0006 + a * 0.0016; R[i] = o.rough + (g2 - 0.5) * 0.18 + crack * 0.2 + (b - 0.5) * 0.12; ID[i] = c;
  }
  return s;
}
/** The bark of an orange tree: grey and nearly smooth, drawn tight, with thin cracks that open along the trunk, corky warts, and lichen in pale round spots. (Twice as long as wide would be its grain: x goes round the trunk, y up.) */
function paintTronco(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1, at = (F, x, y) => F[(y & m) * N + (x & m)], q = N / 1024;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], gr = G[i], w = (b - 0.5) * 46 * q | 0, l = at(B, (x + w) * 3, y >> 1), l2 = at(B, (x + w) * 5 + 311, y), long = 1 - Math.abs(l * 2 - 1), crack = sstep(0.93, 0.995, long) * sstep(0.35, 0.6, a), fine = sstep(0.9, 1, 1 - Math.abs(l2 * 2 - 1)) * 0.4, wart = sstep(0.8, 0.9, at(B, x * 4 + 97, y * 4 + 31)) * 0.7,
      li = sstep(0.67, 0.78, at(B, x * 3 + 401, y * 2 + 173) * 0.7 + at(B, x * 7, y * 7) * 0.3) * sstep(0.45, 0.7, a) * (0.35 + 0.5 * gr), v = 0.84 + (a - 0.5) * 0.34 + (b - 0.5) * 0.24 + (gr - 0.5) * 0.16 + (l - 0.5) * 0.14 - crack * 0.42 - fine * 0.2 + wart * 0.14, p = i * 4;
    C[p] = 110 * v + (146 - 110 * v) * li; C[p + 1] = 96 * v + (148 - 96 * v) * li; C[p + 2] = 78 * v + (122 - 78 * v) * li; C[p + 3] = 255; H[i] = b * 0.003 + l * 0.002 + wart * 0.0025 + li * 0.0012 - crack * 0.004 - fine * 0.0012 + gr * 0.0006; R[i] = 0.86 + (gr - 0.5) * 0.12 + li * 0.06;
  }
  return s;
}

// ───────────────────────────── metals and marble ─────────────────────────────
/** Hammer marks: shallow round facets that cut into each other. */
function hammered(N, count, rad, seed) { const P = new Float32Array(N * N), r = rng(seed); for (let k = 0; k < count; k++) stamp(P, N, r() * N, r() * N, rad * (0.75 + r() * 0.5) * N, 0.7 + r() * 0.3, 2); return P; }
function paintHierro(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), P = hammered(N, 330, 0.052, 3);
  for (let i = 0; i < N * N; i++) { const a = A[i], b = B[i], gr = G[i], h = P[i], rust = sstep(0.62, 0.85, a * 0.25 + b * 0.75) * 0.4, v = 0.9 + (b - 0.5) * 0.35 + (h - 0.5) * 0.3 + (gr - 0.5) * 0.15, p = i * 4;
    C[p] = 76 * v + rust * 40; C[p + 1] = 75 * v + rust * 6; C[p + 2] = 80 * v - rust * 22; C[p + 3] = 255; H[i] = -h * 0.0014 + b * 0.0003 + gr * 0.00012; R[i] = 0.46 + (b - 0.5) * 0.2 + rust * 0.5 + (0.6 - h) * 0.12; }
  return s;
}
function paintBronce(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G, S } = fields(N), m = N - 1, Me = s.Me = new Float32Array(N * N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], gr = G[i], st = S[(y & m) * N + (x + (a * 24 | 0) & m)], n = a * 0.42 + b * 0.26 + st * 0.32 + (gr - 0.5) * 0.07, ver = sstep(0.555, 0.65, n), dark = sstep(0.4, 0.555, n) * 0.8 * (1 - ver), v = 1 + (b - 0.5) * 0.3 + (gr - 0.5) * 0.1, p = i * 4, q = 1 - ver, vv = 0.86 + (b - 0.5) * 0.5 + (gr - 0.5) * 0.24 + (st - 0.5) * 0.3;
    const br = v * (1 - dark * 0.5); C[p] = 164 * br * q + 88 * vv * ver; C[p + 1] = 121 * br * q + 148 * vv * ver; C[p + 2] = 66 * br * q + 126 * vv * ver; C[p + 3] = a * 255;
    Me[i] = 1 - ver * 0.92 - dark * 0.15; R[i] = 0.33 + (b - 0.5) * 0.14 + dark * 0.2 + ver * 0.45; H[i] = a * 0.0025 + b * 0.0006 + ver * (0.00035 + gr * 0.0004);
  }
  return s;
}
function paintOro(N) {
  const W = METRES.oro, r = rng(61), { D, ID, count } = courses(N, W, 4, k => even(4, W, r(), 0.12, r), 0.001), s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), T = Array.from({ length: count + 1 }, () => 0.93 + r() * 0.14); s.ID = ID;
  for (let i = 0; i < N * N; i++) { const a = A[i], b = B[i], gr = G[i], lap = 1 - sstep(0.0004, 0.0022, D[i] + (b - 0.5) * 0.002), bole = sstep(0.7, 0.82, b * 0.8 + a * 0.2 + lap * 0.07) * 0.8, v = T[ID[i]] * (1 + (b - 0.5) * 0.12 + lap * 0.05), p = i * 4, wr = Math.abs(b - 0.5) < 0.02 ? 1 : 0; // red bole shows where the leaf is rubbed
    C[p] = 232 * v + (150 - 232 * v) * bole; C[p + 1] = 176 * v + (66 - 176 * v) * bole; C[p + 2] = 84 * v + (38 - 84 * v) * bole; C[p + 3] = 255; H[i] = a * 0.001 + b * 0.0003 + lap * 0.00018 + wr * 0.0001 + gr * 0.00004; R[i] = 0.27 + (b - 0.5) * 0.16 + bole * 0.3 + (a - 0.5) * 0.1; }
  return s;
}
function paintPlata(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G, S } = fields(N), P = hammered(N, 420, 0.045, 71), m = N - 1;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = A[i], b = B[i], tar = sstep(0.4, 0.8, a * 0.25 + b * 0.75) * 0.75, scr = S[(x + y & m) * N + (y * 3 + x & m)], v = 1 + (b - 0.5) * 0.08, p = i * 4;
    C[p] = (208 - tar * 92) * v; C[p + 1] = (206 - tar * 100) * v; C[p + 2] = (200 - tar * 110) * v; C[p + 3] = 255; H[i] = -P[i] * 0.0005 + b * 0.00025; R[i] = 0.24 + tar * 0.3 + (scr - 0.5) * 0.14; }
  return s;
}
function paintMarmol(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1, o = N * 0.37 | 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const a = A[i], b = B[i], gr = G[i], w1 = (b * 14 + a * 60) * N / 512 | 0, n1 = A[(y + w1 + o & m) * N + (x + w1 & m)], n2 = A[(x + (w1 >> 1) & m) * N + (y + x + o & m)], v1 = 1 - sstep(0, 0.03, Math.abs(n1 - 0.5)), v2 = 1 - sstep(0, 0.012, Math.abs(n2 - 0.46)), hal = 1 - sstep(0, 0.16, Math.abs(n1 - 0.5)), k = v1 * 0.24 * (0.4 + b) + v2 * 0.2 * a + hal * 0.09 + (a - 0.5) * 0.08, p = i * 4;
    C[p] = 226 * (1 - k); C[p + 1] = 222 * (1 - k * 0.95); C[p + 2] = 212 * (1 - k * 0.8); C[p + 3] = a * 255; H[i] = a * 0.0008 + v1 * 0.00006; R[i] = 0.17 + (b - 0.5) * 0.1 + v1 * 0.08 + (gr - 0.5) * 0.04;
  }
  return s;
}

// ───────────────────────────── cloth, rope, glaze, plants ─────────────────────────────
function paintToldo(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G, S } = fields(N), m = N - 1, tp = Math.PI * 2 * (N >> 2) / N;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { // two pairs of stripes 0.2 m wide, running along v
    const a = A[i], b = B[i], gr = G[i], t1 = S[(y & m) * N + (x * 3 & m)], t2 = S[(x & m) * N + (y * 3 & m)], u = x / N * 4 + (b - 0.5) * 0.012, c = Math.floor(u) & 1, fr = u % 1, seam = Math.min(fr, 1 - fr) < 0.012 ? 0.1 : 0, wv = Math.sin(x * tp) * Math.sin(y * tp), stain = sstep(0.55, 0.85, a) * 0.07, v = 0.92 + (t1 - 0.5) * 0.15 + (t2 - 0.5) * 0.15 + wv * 0.035 + (gr - 0.5) * 0.06 - stain - seam, p = i * 4;
    C[p] = (c ? 206 : 224) * v; C[p + 1] = (c ? 146 : 214) * v; C[p + 2] = (c ? 58 : 190) * v; C[p + 3] = a * 255; H[i] = (t1 + t2) * 0.0007 + wv * 0.0003 + a * 0.012 - seam * 0.004; R[i] = 0.9 + (gr - 0.5) * 0.08;
  }
  return s;
}
function paintTela(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G, S } = fields(N), m = N - 1, P = 6 * N / 512, per = N / Math.round(N / P);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const cx = Math.floor(x / per), cy = Math.floor(y / per), fx = x / per - cx, fy = y / per - cy, up = (cx + cy) & 1, th = up ? Math.sin(fx * 3.1416) * (0.62 + 0.38 * Math.sin(fy * 3.1416)) : Math.sin(fy * 3.1416) * (0.62 + 0.38 * Math.sin(fx * 3.1416)), a = A[i], sl = up ? S[(y & m) * N + (cx * 11 & m)] : S[(x & m) * N + (cy * 11 & m)], v = 0.62 + th * 0.4 + (sl - 0.5) * 0.28 + (a - 0.5) * 0.07 + (up ? 0.03 : -0.02), p = i * 4;
    C[p] = 150 * v; C[p + 1] = 42 * v; C[p + 2] = 34 * v; C[p + 3] = a * 255; H[i] = th * 0.0007 + sl * 0.0003 + a * 0.0012; R[i] = 0.86 - th * 0.1;
  }
  return s;
}
function paintCuerda(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { // four strands on the diagonal: right whichever way the rope is unwrapped
    const d = (x + y) / N * 4 + (B[i] - 0.5) * 0.12, f = d - Math.floor(d), z = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), k = ((x * 5 - y * 3) & m), fib = B[(k >> 2) * N + ((x + y) * 4 & m)], v = 0.42 + z * 0.55 + (fib - 0.5) * 0.5 + (G[i] - 0.5) * 0.12, p = i * 4;
    C[p] = 176 * v; C[p + 1] = 148 * v; C[p + 2] = 100 * v; C[p + 3] = 255; H[i] = z * 0.0042 + fib * 0.0007; R[i] = 0.92;
  }
  return s;
}
function paintCeramica(N) {
  const s = sheet(N), { C, H, R } = s, { A, B, G } = fields(N), m = N - 1;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = A[i], b = B[i], n = B[(x + 40 & m) * N + (y + 90 & m)], cr = (1 - sstep(0, 0.012, Math.abs(n - 0.5))) * 0.05, pin = G[i] > 0.8 ? 0.1 : 0, v = 1 + (a - 0.5) * 0.04 + (b - 0.5) * 0.04 - cr - pin, p = i * 4;
    C[p] = 226 * v; C[p + 1] = 223 * v; C[p + 2] = (212 + (a - 0.5) * 10) * v; C[p + 3] = 255; H[i] = a * 0.003 + b * 0.0005 - pin * 0.001; R[i] = 0.2 + (b - 0.5) * 0.1 + pin; }
  return s;
}
function paintNegro(N) {
  const s = sheet(N), { C, H, R } = s, { A, B } = fields(N);
  for (let i = 0; i < N * N; i++) { const a = A[i], b = B[i], p = i * 4; C[p] = 20 + b * 6; C[p + 1] = 21 + b * 6; C[p + 2] = 26 + a * 8; C[p + 3] = 255; H[i] = a * 0.003 + b * 0.0003; R[i] = 0.08 + sstep(0.55, 0.8, a) * 0.16; }
  return s;
}
/** Foliage: overlapping leaves about 9 cm long, so that a leaf card, a clump or a whole crown all read as orange tree. */
function paintHoja(N) {
  const g = canvas(N), hg = canvas(N), r = rng(83), W = METRES.hoja, k = N / W; g.fillStyle = '#12301b'; g.fillRect(0, 0, N, N); hg.fillStyle = '#000'; hg.fillRect(0, 0, N, N);
  const cnt = 190; for (let q = 0; q < cnt; q++) { const x = r() * N, y = r() * N, a = r() * 6.283, l = (0.075 + r() * 0.035) * k, w = l * (0.42 + r() * 0.1), z = 0.35 + 0.65 * q / cnt, t = r(), c = [30 + t * 26 + (t > 0.9 ? 30 : 0), 74 + t * 34, 40 + t * 8].map(v => v * (0.6 + z * 0.45) | 0), e = Math.round(z * 170);
    for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) { const X = x + ox * N, Y = y + oy * N; if (X < -l || X > N + l || Y < -l || Y > N + l) continue;
      for (const [c2, h] of [[g, 0], [hg, 1]]) { c2.save(); c2.translate(X, Y); c2.rotate(a); const sh = () => { c2.beginPath(); c2.moveTo(-l / 2, 0); c2.bezierCurveTo(-l * 0.25, -w * 0.72, l * 0.2, -w * 0.62, l / 2, 0); c2.bezierCurveTo(l * 0.2, w * 0.62, -l * 0.25, w * 0.72, -l / 2, 0); };
        if (h) { const G2 = c2.createLinearGradient(0, -w / 2, 0, w / 2); G2.addColorStop(0, `rgb(${e},0,0)`); G2.addColorStop(0.46, `rgb(${e + 75},0,0)`); G2.addColorStop(0.5, `rgb(${e + 38},0,0)`); G2.addColorStop(0.54, `rgb(${e + 75},0,0)`); G2.addColorStop(1, `rgb(${e},0,0)`); c2.fillStyle = G2; sh(); c2.fill(); }
        else { c2.fillStyle = `rgb(${c})`; sh(); c2.fill(); c2.strokeStyle = 'rgba(8,24,12,.55)'; c2.lineWidth = Math.max(0.6, l * 0.02); c2.stroke(); c2.strokeStyle = `rgba(${c[0] + 60},${c[1] + 62},${c[2] + 36},.75)`; c2.lineWidth = Math.max(0.5, l * 0.022); c2.beginPath(); c2.moveTo(-l / 2, 0); c2.lineTo(l * 0.46, 0); c2.stroke(); c2.lineWidth *= 0.45; c2.beginPath(); for (let v = -3; v < 4; v++) { c2.moveTo(v * l * 0.11, 0); c2.lineTo(v * l * 0.11 + l * 0.1, -w * 0.33); c2.moveTo(v * l * 0.11, 0); c2.lineTo(v * l * 0.11 + l * 0.1, w * 0.33); } c2.stroke(); }
        c2.restore(); } } }
  const K = pixels(g), Q = pixels(hg), s = sheet(N), { C, H, R } = s, { A, B } = fields(N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const e = ((N - 1 - y) * N + x) * 4, v = 0.94 + (A[i] - 0.5) * 0.25 + (B[i] - 0.5) * 0.22, p = i * 4; C[p] = K[e] * v; C[p + 1] = K[e + 1] * v; C[p + 2] = K[e + 2] * v; C[p + 3] = A[i] * 255; H[i] = Q[e] / 255 * 0.011 + B[i] * 0.0008; R[i] = 0.36 + (B[i] - 0.5) * 0.18; }
  return s;
}
function paintNaranja(N) {
  const s = sheet(N), { C, H, R } = s, { A, B } = fields(N), P = new Float32Array(N * N), r = rng(91), n = 34, c = N / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) stamp(P, N, (i + 0.5 + (r() - 0.5) * 0.8) * c, (j + 0.5 + (r() - 0.5) * 0.8) * c, c * (0.36 + r() * 0.26), 0.5 + r() * 0.5, 2); // oil glands
  for (let i = 0; i < N * N; i++) { const a = A[i], v = 1 + (a - 0.5) * 0.10 - P[i] * 0.10, p = i * 4; C[p] = 232 * v; C[p + 1] = (106 + (a - 0.5) * 26) * v; C[p + 2] = 12 * v; C[p + 3] = 255; H[i] = -P[i] * 0.0005; R[i] = 0.42 + P[i] * 0.16 + (B[i] - 0.5) * 0.1; }
  return s;
}
function paintFlor(N) {
  const g = canvas(N), r = rng(97), s = sheet(N), { C, H, R } = s, { A, B } = fields(N); g.fillStyle = '#6e1030'; g.fillRect(0, 0, N, N);
  for (let q = 0; q < 90; q++) { const x = r() * N, y = r() * N, a = r() * 6.28, z = (0.055 + r() * 0.035) * N, t = r(), c = t < 0.5 ? [196, 30, 56] : [190, 34, 104], k = 0.7 + 0.4 * q / 90; for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) { g.save(); g.translate(x + ox * N, y + oy * N); g.rotate(a); for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.fillStyle = `rgb(${c.map(v => v * (k + i * 0.025) | 0)})`; g.beginPath(); g.ellipse(z * 0.62, 0, z * 0.56, z * 0.4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,6,36,.4)'; g.lineWidth = N / 380; g.stroke(); } g.fillStyle = '#e9c27a'; g.beginPath(); g.arc(0, 0, z * 0.12, 0, 7); g.fill(); g.restore(); } }
  const K = pixels(g); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const e = ((N - 1 - y) * N + x) * 4, v = 0.96 + (B[i] - 0.5) * 0.25, p = i * 4; C[p] = K[e] * v; C[p + 1] = K[e + 1] * v; C[p + 2] = K[e + 2] * v; C[p + 3] = 255; H[i] = K[e] / 255 * 0.004 + B[i] * 0.0006; R[i] = 0.62; }
  return s;
}

// ───────────────────────────── shader enrichment ─────────────────────────────
/**
 * Breaks up repetition without more textures. Reads the maps that are already bound a second time:
 *   macro  the slow noise in the colour map's alpha, turned and at another scale, shifts tone and roughness across the wall
 *   detail the normal map again, smaller and turned, so that plaster keeps grain when the camera is close
 *   heal   a paint colour: most flakes (mask in the normal map's alpha) are painted over again, others not, so they do not repeat
 *   tiles  n: every tile on the wall (not just in the copy) gets its own lean and tone, so highlights break up without a rhythm
 * Works in uv space, so merged geometry is fine. If another system needs onBeforeCompile, call the previous one from it.
 */
/** A small sheet of fine grain that every surface shares: xy a normal, z a tone, w a roughness. It is what a wall or a sett has
 *  left to show when the camera is a hand away from it, where its own texture has run out of pixels. */
function grainTex(aniso) {
  const N = 256, m = N - 1, a = fbm(N, 32, 32, 3, 911, 0.62), b = fbm(N, 64, 64, 2, 913, 0.6), d = new Uint8Array(N * N * 4);
  const h = (x, y) => { const k = (y & m) * N + (x & m); return a[k] * 0.7 + b[k] * 0.3; };
  for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p += 4) {
    const nx = (h(x - 1, y) - h(x + 1, y)) * 2.4, ny = (h(x, y - 1) - h(x, y + 1)) * 2.4, q = 127 / Math.sqrt(nx * nx + ny * ny + 1);
    d[p] = 128 + nx * q; d[p + 1] = 128 + ny * q; d[p + 2] = h(x, y) * 255; d[p + 3] = b[y * N + x] * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

/** What the plain material lacks: slow changes of tone across a wall, tiles that each lean a hair, fine grain up close, and real
 *  relief (the joints between setts and bricks hide behind the stones when seen along the street).
 *  grain: strength of the shared grain sheet, gscale: its copies per copy of the pattern; relief: depth of the height map as a
 *  fraction of the pattern's width (the height is in the alpha of the normal map). */
/** The numbers of a shared program, declared and handed over. */
function uniforms(sh, U) { Object.assign(sh.uniforms, U); sh.fragmentShader = `uniform float ${Object.keys(U).join(', ')};\n` + sh.fragmentShader; }
function enrich(mat, { macro = 0, mscale = 0.31, rough = 0, detail = 0, dscale = 5.3, tiles = 0, lean = 0.02, tone = 0.1, heal = null, grain = 0, gscale = 6, grainTex: GT = null, relief = 0 }) {
  const f = x => Number(x).toFixed(4), key = `llavise|${macro}|${mscale}|${rough}|${detail}|${dscale}|${tiles}|${lean}|${tone}|${heal}|${grain}|${gscale}|${relief}`, paint = heal !== null && new THREE.Color(heal);
  if (!GT) grain = 0;
  // low and medium: the numbers go as uniforms and the surfaces of a kind share one program (js/juntos.js); there without the grain an amount is 0
  const J = juntos() && !relief, U = {}, n = J ? (k, x) => { U['ju' + k] = { value: Number(x) }; return 'ju' + k; } : (k, x) => f(x), has = { grain: J ? !tiles : grain };
  // with relief, every map is read a little to one side of where the surface says
  const uv = n => relief ? `( v${n}Uv + lvOff )` : `v${n}Uv`, shift = c => relief ? c.replace(/\bv(Map|NormalMap|RoughnessMap|MetalnessMap|EmissiveMap)Uv\b/g, '( v$1Uv + lvOff )') : c, CH = THREE.ShaderChunk;
  mat.onBeforeCompile = sh => {
    if (has.grain) sh.uniforms.lvGrain = { value: GT };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${has.grain ? 'uniform sampler2D lvGrain;' : ''}
      void main() {`).replace('#include <map_fragment>', `${relief ? `
      vec2 lvOff = vec2( 0.0 );
      {
        // steep parallax: walk the view ray down through the height field (alpha of the normal map) and read every map where it lands
        mat3 lvB = getTangentFrame( - vViewPosition, normalize( vNormal ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), vNormalMapUv );
        vec2 lvDx = dFdx( vNormalMapUv ), lvDy = dFdy( vNormalMapUv );
        vec3 lvV = normalize( vViewPosition ) * lvB;
        float lvK = 1.0 - smoothstep( 5.0, 13.0, length( vViewPosition ) );
        if ( lvK > 0.0 && lvV.z > 0.03 ) {
          float lvN = floor( mix( 14.0, 5.0, lvV.z ) ), lvL = 1.0 / lvN, lvD = 0.0;
          vec2 lvS = - lvV.xy / max( lvV.z, 0.3 ) * ( ${f(relief)} * lvK * lvL ), lvP = vec2( 0.0 );
          float lvH = 1.0 - textureGrad( normalMap, vNormalMapUv, lvDx, lvDy ).a, lvH0 = lvH, lvD0 = 0.0;
          for ( int i = 0; i < 14; i ++ ) { if ( lvD >= lvH ) break; lvH0 = lvH; lvD0 = lvD; lvP += lvS; lvD += lvL; lvH = 1.0 - textureGrad( normalMap, vNormalMapUv + lvP, lvDx, lvDy ).a; }
          float lvA = lvH - lvD, lvA0 = lvH0 - lvD0;
          lvOff = lvP - lvS * clamp( lvA / ( lvA - lvA0 - 0.00001 ), 0.0, 1.0 );
        }
      }` : ''}
      ${shift(CH.map_fragment)}
      diffuseColor.a = opacity;
      float lvM = texture2D( map, mat2( 0.8, 0.6, -0.6, 0.8 ) * vMapUv * ${n('Ms', mscale)} + 0.37 ).a - 0.5;
      ${paint ? `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${n('Pr', paint.r)}, ${n('Pg', paint.g)}, ${n('Pb', paint.b)} ), texture2D( normalMap, vNormalMapUv ).a * smoothstep( 0.1, 0.0, lvM ) );` : ''}
      diffuseColor.rgb *= 1.0 + lvM * ${n('Ma', macro * 2)};
      ${tiles ? `vec2 lvT = vMapUv * ${n('Ti', tiles)}; vec2 lvC = mod( floor( lvT ), 1021.0 );
      vec3 lvH = fract( sin( vec3( dot( lvC, vec2( 12.9898, 78.233 ) ), dot( lvC, vec2( 39.346, 11.135 ) ), dot( lvC, vec2( 73.156, 52.235 ) ) ) ) * 43758.5453 ) - 0.5;
      vec2 lvW = fwidth( lvT ); lvH *= 1.0 - smoothstep( 0.2, 0.8, max( lvW.x, lvW.y ) );
      diffuseColor.rgb *= 1.0 + lvH.z * ${n('To', tone * 2)};` : ''}
      ${has.grain ? `vec2 lvGw = fwidth( vMapUv * ${n('Gs', gscale)} ); float lvGf = ${n('Gr', grain)} * ( 1.0 - smoothstep( 0.1, 0.45, max( lvGw.x, lvGw.y ) ) );
      vec4 lvG = texture2D( lvGrain, mat2( 0.96, 0.28, -0.28, 0.96 ) * ${uv('Map')} * ${n('Gs', gscale)} );
      diffuseColor.rgb *= 1.0 + ( lvG.z - 0.5 ) * 0.3 * lvGf;` : ''}`)
      .replace('#include <roughnessmap_fragment>', `${shift(CH.roughnessmap_fragment)}
      roughnessFactor = clamp( roughnessFactor + lvM * ${n('Ro', rough * 2)}${has.grain ? ' + ( lvG.w - 0.5 ) * 0.22 * lvGf' : ''}, 0.05, 1.0 );`)
      .replace('#include <metalnessmap_fragment>', shift(CH.metalnessmap_fragment))
      .replace('#include <emissivemap_fragment>', J ? 'totalEmissiveRadiance *= sampledDiffuseColor.rgb;' : shift(CH.emissivemap_fragment))
      .replace('#include <normal_fragment_maps>', shift(CH.normal_fragment_maps).replace('mapN.xy *= normalScale;', `
      ${detail ? `vec2 lvN = texture2D( normalMap, vec2( -vNormalMapUv.y, vNormalMapUv.x ) * ${n('Ds', dscale)} + 0.21 ).xy * 2.0 - 1.0; mapN.xy += vec2( lvN.y, -lvN.x ) * ${n('De', detail)};` : ''}
      ${tiles ? `mapN.xy += lvH.xy * ${n('Le', lean * 2)};` : ''}
      ${has.grain ? `mapN.xy += ( lvG.xy * 2.0 - 1.0 ) * 0.55 * lvGf;` : ''}
      mapN.xy *= normalScale;`));
    if (J) { uniforms(sh, U); calor(sh); }
  };
  if (J) { mat.onBeforeCompile._calor = true; mat.userData.propio = true; mat.customProgramCacheKey = () => `llavise|j|${tiles ? 1 : 0}|${detail ? 1 : 0}|${paint ? 1 : 0}`; } else mat.customProgramCacheKey = () => key;
}

// ───────────────────────────── surfaces carved and lit in Blender ─────────────────────────────
// assets/mat/NAME.webp colour, NAME_n.webp normal, NAME_r.webp: red the height (or, where the paint flakes, the mask of the flakes), green
// the roughness, blue the light of the sky that reaches the point (or the metal, where there is metal). See tools/materiales/LEEME.md.
//   big      gets the full 2048 px on high and ultra; the rest stay at 1024
//   n, r     another surface lends its normal, its height and roughness
//   relief   metres of depth for the parallax     metal: blue is metal     fixed: may move, so its stains go with it and not with the street
//   ground   how old the street makes it: macro (slow tone), dirt (splashes at the foot of a wall), drip (streaks), rot (plaster gone, to the brick)
const CARVED = {
  cal: { big: 1, paint: 0xeae2d3, macro: 0.10, dirt: 0.62, drip: 0.34, rot: 0.42, grain: 0.35 },
  albero: { big: 1, paint: 0xd6a04c, macro: 0.16, dirt: 0.62, drip: 0.36, rot: 0.6, grain: 0.4 },
  almagra: { big: 1, n: 'albero', r: 'albero', paint: 0x923c2c, macro: 0.18, dirt: 0.55, drip: 0.3, rot: 0.7, grain: 0.4 },
  yeso: { macro: 0.12, dirt: 0.3, drip: 0.3, rot: 0.25, grain: 0.3 },
  ladrillo: { relief: 0.018, macro: 0.2, dirt: 0.5, drip: 0.25, grain: 0.5 },
  piedra: { big: 1, relief: 0.022, macro: 0.18, dirt: 0.5, drip: 0.34, grain: 0.5 },
  piedraHumeda: { n: 'piedra', big: 1, relief: 0.022, macro: 0.2, dirt: 0, drip: 0.2, grain: 0.5 },
  adoquin: { big: 1, relief: 0.026, macro: 0.2, floor: 1, grain: 0.55, params: { color: 0xfff1e0 } },
  losa: { big: 1, relief: 0.012, macro: 0.16, floor: 1, grain: 0.45, params: { color: 0xfff4e6 } },
  tierra: { macro: 0.16, floor: 1, grain: 0.55 },
  chino: { relief: 0.018, macro: 0.2, floor: 1, grain: 0.4, spare: true },   // no district lays it yet: take `spare` off to have M.chino
  teja: { macro: 0.24, relief: 0.05, grain: 0.4 },
  madera: { fixed: 1, macro: 0.18, dirt: 0.5, grain: 0.25, params: { color: new THREE.Color(1.3, 1.24, 1.18) } }, maderaClara: { fixed: 1, macro: 0.16, dirt: 0.3, grain: 0.25 },
  hierro: { half: 1, fixed: 1, macro: 0.1, params: { color: 0xfff0e2, envMapIntensity: 0.7 } }, bronce: { half: 1, fixed: 1, metal: 1, macro: 0.12 }, marmol: { fixed: 1, macro: 0.06, dirt: 0.25 },
};

/** Slow noise in four parts, each spread evenly over 0..1: clouds, blotches, drips (long downwards) and a finer mottle. */
function groundTex(aniso) {
  const N = 256, d = new Uint8Array(N * N * 4), F = [fbm(N, 3, 3, 5, 211, 0.55), fbm(N, 7, 7, 5, 223, 0.62), fbm(N, 64, 4, 3, 227, 0.7), fbm(N, 16, 16, 4, 229, 0.6)];
  F.forEach((f, c) => { const h = new Uint32Array(1024); for (let i = 0; i < f.length; i++) h[Math.min(1023, f[i] * 1023 | 0)]++; let s = 0; for (let i = 0; i < 1024; i++) { s += h[i]; h[i] = s / f.length * 255; } for (let i = 0; i < f.length; i++) d[i * 4 + c] = h[Math.min(1023, f[i] * 1023 | 0)]; });
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, aniso); t.needsUpdate = true; return t;
}

/** The street on a carved surface: tone that changes over metres, splashed feet, drips, and plaster that has come away to the brick
 *  (more of it low down, where the damp climbs). Everything is read in world space, so two houses never wear the same stain. */
function weather(mat, o, { metres, grainTex: GT, ground: ND, brick = null, relief = 0, fine = true }) {
  const f = x => Number(x).toFixed(4), { macro = 0, dirt = 0, drip = 0, rot = 0, floor = 0, fixed = 0, metal = 0, paint = null, grain = 0 } = o, P = paint !== null && new THREE.Color(paint), CH = THREE.ShaderChunk, bite = rot && brick;
  const J = juntos() && !relief, U = {}, n = J ? (k, x) => { U['ju' + k] = { value: Number(x) }; return 'ju' + k; } : (k, x) => f(x), kind = floor ? 'suelo' : bite ? 'muro' : fixed ? 'mueble' : 'fabrica';   // as in enrich: one program for each kind of surface
  const has = J ? { paint: kind === 'muro', dirt: kind !== 'suelo', drip: kind === 'muro' || kind === 'fabrica', grain: true, metal: kind === 'mueble' } : { paint: P, dirt, drip, grain, metal }, Q3 = P || new THREE.Color(0); if (J) mat.metalnessMap = null;
  const key = `carved|${metres}|${macro}|${dirt}|${drip}|${bite ? rot : 0}|${floor}|${fixed}|${metal}|${paint}|${grain}|${relief}|${fine}`;
  const uv = n => relief ? `( v${n}Uv + lvOff )` : `v${n}Uv`, shift = c => relief ? c.replace(/\bv(Map|NormalMap|RoughnessMap|MetalnessMap)Uv\b/g, '( v$1Uv + lvOff )') : c;
  mat.onBeforeCompile = sh => {
    sh.uniforms.lvNoise = { value: ND }; if (has.grain) sh.uniforms.lvGrain = { value: GT }; if (bite) { sh.uniforms.lvBrick = { value: brick.map }; if (fine) sh.uniforms.lvBrickN = { value: brick.normalMap }; }
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 lvW;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 lvP = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        lvP = instanceMatrix * lvP;
      #endif
      lvW = ( modelMatrix * lvP ).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 lvW; uniform sampler2D lvNoise; ${has.grain ? 'uniform sampler2D lvGrain;' : ''} ${bite ? `uniform sampler2D lvBrick; ${fine ? 'uniform sampler2D lvBrickN;' : ''}` : ''}
      void main() {`).replace('#include <map_fragment>', `${relief ? `
      vec2 lvOff = vec2( 0.0 );
      {
        mat3 lvB = getTangentFrame( - vViewPosition, normalize( vNormal ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), vNormalMapUv );
        vec2 lvDx = dFdx( vNormalMapUv ), lvDy = dFdy( vNormalMapUv );
        vec3 lvV = normalize( vViewPosition ) * lvB;
        float lvK = 1.0 - smoothstep( 5.0, 13.0, length( vViewPosition ) );
        if ( lvK > 0.0 && lvV.z > 0.03 ) {
          float lvN = floor( mix( 14.0, 5.0, lvV.z ) ), lvL = 1.0 / lvN, lvD = 0.0;
          vec2 lvS = - lvV.xy / max( lvV.z, 0.3 ) * ( ${f(relief / metres)} * lvK * lvL ), lvP = vec2( 0.0 );
          float lvH = 1.0 - textureGrad( roughnessMap, vNormalMapUv, lvDx, lvDy ).r, lvH0 = lvH, lvD0 = 0.0;
          for ( int i = 0; i < 14; i ++ ) { if ( lvD >= lvH ) break; lvH0 = lvH; lvD0 = lvD; lvP += lvS; lvD += lvL; lvH = 1.0 - textureGrad( roughnessMap, vNormalMapUv + lvP, lvDx, lvDy ).r; }
          float lvA = lvH - lvD, lvA0 = lvH0 - lvD0;
          lvOff = lvP - lvS * clamp( lvA / ( lvA - lvA0 - 0.00001 ), 0.0, 1.0 );
        }
      }` : ''}
      ${shift(CH.map_fragment)}
      diffuseColor.a = opacity;
      vec4 lvR = texture2D( roughnessMap, ${uv('RoughnessMap')} );
      vec3 lvNw = normalize( cross( dFdx( lvW ), dFdy( lvW ) ) ); float lvWall = 1.0 - smoothstep( 0.35, 0.7, abs( lvNw.y ) ), lvY = lvW.y;
      vec2 lvU = ${fixed ? `vMapUv * ${n('Me', metres)}` : floor ? 'lvW.xz' : 'abs( lvNw.y ) > 0.7 ? lvW.xz : vec2( abs( lvNw.x ) * 1.07 > abs( lvNw.z ) ? lvW.z : lvW.x, lvW.y )'};
      vec4 lvA1 = texture2D( lvNoise, lvU * 0.083 ), lvA2 = texture2D( lvNoise, vec2( 0.8 * lvU.x - 0.6 * lvU.y, 0.6 * lvU.x + 0.8 * lvU.y ) * 0.47 + 0.31 );
      float lvM = lvA1.r - 0.5, lvRough = 0.0, lvBite = 0.0, lvBare = 0.0, lvSky = ${J && has.metal ? `mix( lvR.b, 1.0, ${n('Mt', metal)} )` : metal ? '1.0' : 'lvR.b'};
      ${has.paint ? `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${n('Pr', Q3.r)}, ${n('Pg', Q3.g)}, ${n('Pb', Q3.b)} ), ${J ? n('Pa', P ? 1 : 0) + ' * ' : ''}lvR.r * smoothstep( 0.62, 0.50, lvA2.r ) );` : ''}
      diffuseColor.rgb *= 1.0 + lvM * ${n('M1', macro * 1.3)} + ( lvA2.r - 0.5 ) * ${n('M2', macro * 0.8)};
      ${floor ? `float lvSt = smoothstep( 0.55, 0.95, lvA1.g * 0.65 + lvA2.g * 0.35 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.74, 0.71, 0.67 ), lvSt ); lvRough += lvSt * 0.06 - 0.16 * smoothstep( 0.45, 0.85, lvA1.r * 0.6 + lvA2.a * 0.4 );` : ''}
      ${bite ? `float lvLow = lvWall * smoothstep( 1.5, 0.1, lvY ) * step( -0.3, lvY ), lvF = lvA1.g * 0.52 + lvA2.g * 0.34 + lvA2.a * 0.14, lvT = ${n('R1', 1.0 - 0.21 * rot)} - lvLow * ${n('R2', 0.13 * rot)}, lvTw = max( fwidth( lvF ), 0.006 );
      lvBare = smoothstep( lvT, lvT + lvTw, lvF ) * lvWall; lvBite = smoothstep( lvT + 0.055, lvT + 0.055 + lvTw, lvF + ( lvA2.b - 0.5 ) * 0.03 ) * lvWall;
      float lvRim = smoothstep( lvT - 0.03, lvT, lvF ) * ( 1.0 - lvBare ) * lvWall;
      if ( lvBare > 0.0 ) { vec3 lvPl = mix( vec3( 0.50, 0.425, 0.325 ), vec3( 0.36, 0.30, 0.225 ), lvA2.a ) * ( 0.75 + 0.5 * texture2D( lvNoise, lvU * 2.7 ).a ); diffuseColor.rgb = mix( diffuseColor.rgb, lvPl, lvBare ); }
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.86, 0.82, 0.75 ), lvRim );
      vec2 lvBu = vMapUv * ${n('Bu', metres / METRES.ladrillo)}; diffuseColor.rgb = mix( diffuseColor.rgb, texture2D( lvBrick, lvBu ).rgb * 0.86, lvBite ); lvRough += lvBare * 0.1; lvSky = mix( lvSky, 1.0, lvBare );` : ''}
      ${has.dirt ? `float lvFoot = step( -0.3, lvY ) * lvWall * ( smoothstep( 0.75, 0.0, lvY - 0.55 * lvA2.r - 0.45 * lvA1.r + 0.35 ) * 0.75 + 0.55 * smoothstep( 0.16, 0.0, lvY ) );
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.44, 0.36 ), min( lvFoot, 1.0 ) * ${n('Di', dirt)} ); lvRough += lvFoot * ${J ? n('Dr', dirt ? 0.06 : 0) : '0.06'};` : ''}
      ${has.drip ? `float lvDr = smoothstep( 0.55, 1.0, lvA1.b ) * lvWall * smoothstep( 0.2, 0.9, lvA2.r * 0.5 + lvA1.a * 0.5 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.70, 0.65, 0.57 ), lvDr * ${n('Dp', drip)} );
      diffuseColor.rgb *= 1.0 - ${J ? n('Dt', drip ? 0.22 : 0) : '0.22'} * ( 1.0 - lvWall ) * step( 0.3, lvY ) * lvA2.g;` : ''}
      ${has.grain ? `vec2 lvGw = fwidth( vMapUv * ${n('Gs', metres / 0.3)} ); float lvGf = ${n('Gr', grain)} * ( 1.0 - smoothstep( 0.1, 0.45, max( lvGw.x, lvGw.y ) ) );
      vec4 lvG = texture2D( lvGrain, mat2( 0.96, 0.28, -0.28, 0.96 ) * ${uv('Map')} * ${n('Gs', metres / 0.3)} );
      diffuseColor.rgb *= 1.0 + ( lvG.z - 0.5 ) * 0.3 * lvGf;` : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( roughness * lvR.g + lvM * ${n('M3', macro * 0.5)} + lvRough${has.grain ? ' + ( lvG.w - 0.5 ) * 0.22 * lvGf' : ''}, 0.05, 1.0 );`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness${J && has.metal ? ` * mix( 1.0, lvR.b, ${n('Mt', metal)} )` : metal ? ' * lvR.b' : ''};`)
      .replace('#include <normal_fragment_maps>', shift(CH.normal_fragment_maps).replace('mapN.xy *= normalScale;', `
      ${bite ? `mapN.xy *= 1.0 - lvBare; ${fine ? 'if ( lvBite > 0.0 ) mapN.xy = mix( mapN.xy, texture2D( lvBrickN, lvBu ).xy * 2.0 - 1.0, lvBite );' : ''}` : ''}
      ${has.grain ? `mapN.xy += ( lvG.xy * 2.0 - 1.0 ) * 0.55 * lvGf;` : ''}
      mapN.xy *= normalScale;`) + (bite ? `
      { // the lip of the plaster: the step in the height turns the normal
        float lvE = 1.0 - smoothstep( 5.0, 14.0, length( vViewPosition ) ); if ( lvE > 0.0 ) {
        float lvHh = - 0.006 * lvBare - 0.012 * lvBite; vec2 lvDh = clamp( vec2( dFdx( lvHh ), dFdy( lvHh ) ), -0.01, 0.01 ) * lvE; vec3 lvSx = dFdx( - vViewPosition ), lvSy = dFdy( - vViewPosition ), lvR1 = cross( lvSy, normal ), lvR2 = cross( normal, lvSx ); float lvDet = dot( lvSx, lvR1 ) * faceDirection;
        vec3 lvN1 = abs( lvDet ) * normal - sign( lvDet ) * ( lvDh.x * lvR1 + lvDh.y * lvR2 ); float lvNl = dot( lvN1, lvN1 ); if ( lvNl > 0.0 ) normal = lvN1 * inversesqrt( lvNl ); } }` : ''))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= lvSky; reflectedLight.indirectSpecular *= mix( 1.0, lvSky, 0.7 ); reflectedLight.directSpecular *= 0.4 + 0.6 * lvSky;`);
    if (J) { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= sampledDiffuseColor.rgb;'); uniforms(sh, U); calor(sh); }   // the inside of a shop (tiendas/kit.js, calida) gives back its own colour
  };
  if (J) { mat.onBeforeCompile._calor = true; mat.userData.propio = true; mat.customProgramCacheKey = () => `carved|j|${kind}|${fine}`; } else mat.customProgramCacheKey = () => key;
}

/** Fills the carved materials of M with their pictures. A surface whose files do not come is left to the painter. */
/** Pixels on the low level, where memory is short: what is small or plain keeps half. */
const LOW_MAP = { hierro: 256, bronce: 256, marmol: 256, yeso: 256, maderaClara: 256, tierra: 256, piedraHumeda: 256 }, LOW_NORMAL = { ...LOW_MAP, cal: 256, albero: 256, madera: 256, piedra: 256, teja: 256, losa: 256 };
async function carve(M, names, { pic, quality, dress }) {
  const low = quality === 'low', top = quality === 'high' || quality === 'ultra', bad = [], dir = low ? 'mat/s/' : 'mat/';
  await Promise.all(names.map(async k => { const c = CARVED[k], w = METRES[k], full = low ? 512 : c.half ? (top ? 512 : 256) : top && c.big ? 2048 : top || c.big ? 1024 : 512;
    try { const [map, normalMap, roughnessMap] = await Promise.all([pic(dir + k, low ? LOW_MAP[k] ?? full : full, w, true), pic(`${dir}${c.n ?? k}_n`, low ? LOW_NORMAL[c.n ?? k] ?? full : full, w), pic(`${dir}${c.r ?? k}_r`, low ? (LOW_NORMAL[c.r ?? k] ?? full) >> 1 : full >> 1, w)]); Object.assign(M[k], { map, normalMap, roughnessMap }); if (c.metal) { M[k].metalnessMap = roughnessMap; M[k].metalness = 1; } } catch (e) { console.warn('mats: painted instead,', String(e.message ?? e)); bad.push(k); } }));
  for (const k of names) if (!bad.includes(k)) dress(k); return bad;
}
/** Reads assets/NAME.webp at no more than `size` pixels, each file once; w: metres that one copy covers (0: a sheet, not repeated). */
function pictures(aniso, texs) {
  const got = new Map(), O = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  return (file, size, w, srgb) => { const k = file + (srgb ? '|s' : ''); if (!got.has(k)) got.set(k, (async () => {
    const c = await astc(file, size, srgb); if (c) { if (w) { c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.setScalar(1 / w); } c.anisotropy = w ? aniso : Math.min(4, aniso); texs.push(c); return c; }
    const r = await fetch(new URL(`../assets/${file}.webp`, import.meta.url)); if (!r.ok) throw new Error(`${file}: ${r.status}`); const b = await r.blob(); let im = await createImageBitmap(b, O); if (im.width > size) { const a = im; im = await createImageBitmap(b, { ...O, resizeWidth: size, resizeHeight: Math.round(size * a.height / a.width), resizeQuality: 'high' }); a.close(); }
    const t = new THREE.Texture(im); t.flipY = false; if (w) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / w); } t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = w ? aniso : Math.min(4, aniso); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; texs.push(t);
    const n = im.width, h = im.height; t.onUpdate = () => { t.onUpdate = null; im.close(); t.image = { data: null, width: n, height: h }; }; return t; })()); return got.get(k); };
}
/** M.enseres and M.piezas: the things of the street baked in one sheet (assets/props/enseres; tools/materiales/enseres.py lists them).
 *  M.piezas.NAME is the light mesh, ready to be merged; where its colour is 0 (painted wood) a builder may put its own (tintPiece). */
async function pieces(M, pic, size, fine, dense = null) {   // dense: 'f' high, 'u' ultra, the same things with more triangles (tools/materiales/enseres_finas.py)
  const [{ GLTFLoader }, { MeshoptDecoder }, map, normalMap, r] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js'), pic('props/enseres', size, 0, true), pic('props/enseres_n', fine, 0), pic('props/enseres_r', fine >> 1, 0)]);
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const [g, g2] = await Promise.all([gl.loadAsync(new URL('../assets/props/enseres.glb', import.meta.url).href), dense ? gl.loadAsync(new URL('../assets/props/enseres_f.glb', import.meta.url).href).catch(() => null) : null]), P = {}; g.scene.updateMatrixWorld(true); g2?.scene.updateMatrixWorld(true);
  const take = o => { if (!o.isMesh) return; let name = o.name; if (/_[fu]$/.test(name)) { if (name.at(-1) !== dense) return; name = name.slice(0, -2); P[name + '_m'] = P[name]; } const q = o.geometry, n = q.attributes.position.count, T = q.attributes._tinta, G = new THREE.BufferGeometry(), f = (a, k, out = new Float32Array(n * k)) => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(out, k); };
    G.setAttribute('position', f(q.attributes.position, 3)); G.setAttribute('normal', f(q.attributes.normal, 3)); G.setAttribute('uv', f(q.attributes.uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld); if (T) G.userData.tinta = Array.from({ length: n }, (_, i) => T.getX(i) > 0.5); P[name] = G; }; g.scene.traverse(take); g2?.scene.traverse(take);
  M.enseres = new THREE.MeshStandardMaterial({ name: 'enseres', map, normalMap, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, vertexColors: true }); Object.defineProperty(M, 'piezas', { value: P });
}
/** M.relieve[0..7]: the leaves of the joiner's sheet as relief (tools/materiales/puertas_relieve.mjs), { f, m, l } from fine to far, each { P: x 0..1, y 0..2, z metres; I }. A phone uses the last. */
async function leaves(M) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../vendor/three-addons/loaders/GLTFLoader.js'), import('../vendor/three-addons/libs/meshopt_decoder.module.js')]), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const g = await gl.loadAsync(new URL('../assets/props/puertas.glb', import.meta.url).href), R = [], v = new THREE.Vector3(); g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (!o.isMesh) return; const [, i, k] = /^hoja(\d)_(\w)/.exec(o.name), a = o.geometry.attributes.position, P = new Float32Array(a.count * 3); for (let j = 0; j < a.count; j++) v.fromBufferAttribute(a, j).applyMatrix4(o.matrixWorld).toArray(P, j * 3); (R[i] ??= {})[k] = { P, I: o.geometry.index.array.slice() }; });
  Object.defineProperty(M, 'relieve', { value: R });
}
/** A copy of a piece with its painted wood in a colour. */
export function tintPiece(g, hex) { const c = new THREE.Color(hex), q = g.clone(), A = q.attributes.color; g.userData.tinta?.forEach((t, i) => { if (t) A.setXYZ(i, c.r, c.g, c.b); }); return q; }
/** M.hojas: everything that grows (assets/props/hojas, 4 x 4 sprigs modelled leaf by leaf; LEAF in js/props.js names the cells). */
function leafSheet(map, normalMap) {
  const m = new THREE.MeshStandardMaterial({ name: 'hojas', map, normalMap, normalScale: new THREE.Vector2(0.8, 0.8), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.6, color: 0xfff6d6 }), wind = m.userData.wind = { get value() { return performance.now() * 0.001 % 3600; }, set value(v) {} }, px = map.image.width;
  m.onBeforeCompile = s => { // both faces keep the crown's round normals; a breath of wind; far leaves keep their cover
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 q = position; transformed += 0.022 * vec3(sin(uWind * 1.3 + q.x * 1.7 + q.y * 2.3), 0.5 * sin(uWind * 1.9 + q.z * 2.1 + q.x), cos(uWind * 1.1 + q.z * 1.9 + q.y * 1.4)); }');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <alphatest_fragment>', `{ vec2 lvX = dFdx( vMapUv ) * ${px.toFixed(1)}, lvY = dFdy( vMapUv ) * ${px.toFixed(1)}; diffuseColor.a *= 1.0 + 0.24 * max( 0.0, 0.5 * log2( max( dot( lvX, lvX ), dot( lvY, lvY ) ) ) );
        vec3 lvF = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ); diffuseColor.a *= smoothstep( 0.08, 0.34, abs( dot( lvF, vViewPosition ) ) / max( 1e-12, length( lvF ) * length( vViewPosition ) ) ); } // a sprig seen on its edge would be a stripe\n#include <alphatest_fragment>`);
  };
  return m;
}
/** Behind the glass: where uv.x is past 50 a pane shows one of four rooms (assets/props/ventanas), lit above, by day below; elsewhere
 *  (lamps) the material stays as it was. Clones keep it, so that the cold glass of some districts has rooms too. */
function roomGlass(m, rooms, lit) {
  const plain = m.clone; m.onBeforeCompile = s => {
    s.uniforms.lvRooms = { value: rooms }; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 lvRu;\nvoid main() { lvRu = uv;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 lvRu; uniform sampler2D lvRooms;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat lvIn = step( 50.0, lvRu.x ); vec3 lvRm = texture2D( lvRooms, vec2( lvRu.x - 100.0, lvRu.y * 0.5${lit ? ' + 0.5' : ''} ) ).rgb; ${lit ? 'diffuseColor.rgb = mix( diffuseColor.rgb, lvRm * 0.25, lvIn );' : 'diffuseColor.rgb = mix( diffuseColor.rgb, lvRm * 0.8, lvIn );'}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.12, lvIn );')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${lit ? 'totalEmissiveRadiance *= mix( vec3( 1.0 ), mix( vec3( dot( lvRm, vec3( 0.3, 0.6, 0.1 ) ) ), lvRm, 0.55 ) * 1.5, lvIn );' : ''}`);
  };
  m.customProgramCacheKey = () => 'sala' + lit; m.clone = function () { const c = plain.call(this); roomGlass(c, rooms, lit); return c; }; m.needsUpdate = true;
}

// ───────────────────────────── the export ─────────────────────────────
const TOOLS = [octave, fbm, fields, blur, normals, roughMetal, courses, brush, stamp, glaze, tileGrid, METRES && JSON.stringify(METRES)];   // what the painters share: if it changes, what was baked is out of date
export function makeMaterials(opts = {}) {
  // sizes in pixels of one copy of a pattern. wide: the patterns that cover 2.4 m or more (whitewash, plaster, stone, flags), which
  // would otherwise have the fewest pixels to the metre; big: the other main surfaces; half and small: the rest
  const SZ = { ultra: [2048, 2048, 1024], high: [2048, 1024, 512], med: [1024, 512, 512], low: [512, 512, 256] }[opts.quality ?? 'high'] ?? [2048, 1024, 512];   // med: the 1024 px sheets were 220 MB on the graphics card; brick, setts, tiles and wood at 512 still have 320 to 850 px to the metre
  const t0 = performance.now(), [wide, big, half] = SZ, small = Math.max(128, half >> 1), aniso = opts.anisotropy ?? 4, M = {}, texs = [], times = {}, deep = opts.relief ?? (opts.quality === 'ultra' || (opts.quality ?? 'high') === 'high');
  const flat = (opts.flat ?? Q.ligera) && !globalThis.__pinta, GT = flat ? null : grainTex(aniso); if (GT) texs.push(GT); const later = [];   // flat: the light way (js/llanas.js) shows neither relief nor shine, so their pictures are not even fetched, and no wall has a shader of its own
  const tex = (data, n, metres, srgb) => { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / metres); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; texs.push(t);
    t.onUpdate = () => { t.onUpdate = null; t.image = { data: null, width: n, height: n }; };   // on the graphics card now: let the copy in memory go
    return t; };
  const put = (name, s, p = {}, rich = null) => {
    const w = METRES[name]; let own = null;
    if (Array.isArray(s)) {   // [painter, points]: a phone finds it painted (js/astc.js)
      const [paint, N] = s, key = huella(paint, ...TOOLS); if (hayAstc('pintado/' + name)) { const mat = M[name] ??= new THREE.MeshStandardMaterial({ name });
        later.push(pintados(key, [name, N, true], ...flat ? [] : [[name + '_n', N], [name + '_r', N >> 1]]).then(T => { if (!T) { put(name, paint(N), p, rich); return; } for (const t of T) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / w); t.anisotropy = aniso; texs.push(t); } wear(mat, T[0], T[1] ?? null, T[2] ?? null, T.metal, p, rich, w); })); return mat; }
      s = paint(N); own = key; }
    const N = s.N, { tilt = 0, bump = 1 } = p; if (flat) return wear(M[name] ?? new THREE.MeshStandardMaterial({ name }), tex(s.C, N, w, true), null, null, !!s.Me, p, rich, w);
    if (!s.nt) { const d = normals(s.H, N, w, s.ID, tilt, bump); if (s.F) for (let i = 0; i < s.F.length; i++) d[i * 4 + 3] = s.F[i];
      else { let lo = Infinity, hi = -Infinity; const H = s.H; for (let i = 0; i < H.length; i++) { const h = H[i]; if (h < lo) lo = h; if (h > hi) hi = h; } const k = 255 / (hi - lo || 1); for (let i = 0; i < H.length; i++) d[i * 4 + 3] = (H[i] - lo) * k; s.depth = Math.min(0.05, hi - lo); }   // height, for relief
      s.nt = tex(d, N, w); }
    if (!s.rt) s.rt = tex(roughMetal(s.R, s.Me, N), N >> 1, w); if (own) { apunta(name, own, s.C, N, N, { s: 1 }); apunta(name + '_n', own, s.nt.image.data, N, N, { solid: 1 }); apunta(name + '_r', own, s.rt.image.data, N >> 1, N >> 1, s.Me ? { m: 1 } : {}); }
    return wear(M[name] ?? new THREE.MeshStandardMaterial({ name }), tex(s.C, N, w, true), s.nt, s.rt, !!s.Me, p, rich, w, s.depth);
  };
  const wear = (mat, map, normalMap, roughnessMap, metal, { tilt, bump, ...rest }, rich, w, depth = 0) => {
    Object.assign(mat, { roughness: 1, metalness: 0, map, normalMap, roughnessMap, needsUpdate: true }); mat.setValues(rest);
    if (metal) { mat.metalness = 1; mat.metalnessMap = mat.roughnessMap; }
    if (rich && !flat) enrich(mat, { ...rich, grainTex: GT, gscale: w / 0.3, relief: deep && rich.relief && depth ? rich.relief * depth / w : 0 });
    return M[mat.name] = mat;
  };
  let last = performance.now(); const lap = n => { const t = performance.now(); times[n] = +(t - last).toFixed(1); last = t; }, D = THREE.DoubleSide;
  // the main surfaces come carved from files (assets/mat); the painter does the rest, and those too if the files are not there
  const carved = opts.carved === false ? [] : Object.keys(CARVED).filter(k => !CARVED[k].spare), late = new Set(carved); let only = null; const want = n => only ? only.has(n) : !late.has(n);
  for (const k of carved) M[k] = new THREE.MeshStandardMaterial({ name: k, roughness: 1, metalness: 0, ...CARVED[k].params });
  const paint = () => {

    want('cal') && put('cal', paintCal(wide), {}, { macro: 0.07, mscale: 0.29, rough: 0.05, detail: 0.45, dscale: 5.3, grain: 0.35 }); lap('cal');
    if (want('albero') || want('almagra')) { const s = paintPlaster(wide), rich = { macro: 0.12, mscale: 0.27, rough: 0.05, detail: 0.4, dscale: 4.7, grain: 0.4 }; want('albero') && put('albero', s, {}, { ...rich, heal: 0xd69f46 }); s.C = s.C2; want('almagra') && put('almagra', s, {}, { ...rich, heal: 0x8d3427 }); } lap('albero+almagra');
    want('ladrillo') && put('ladrillo', paintLadrillo(big), { tilt: 0.03 }, { macro: 0.16, mscale: 0.23, rough: 0.04, grain: 0.55, relief: 1 }); lap('ladrillo');
    if (want('piedra') || want('piedraHumeda')) { const s = paintPiedra(wide), rich = { macro: 0.24, mscale: 0.27, rough: 0.05, grain: 0.6, relief: 1 }; want('piedra') && put('piedra', s, { tilt: 0.02 }, rich); s.C = s.C2; s.R = s.R2; s.rt = null; want('piedraHumeda') && put('piedraHumeda', s, {}, { ...rich, macro: 0.25, rough: 0.16 }); } lap('piedra+humeda');
    want('adoquin') && put('adoquin', paintAdoquin(big), { tilt: 0.06 }, { macro: 0.18, mscale: 0.21, rough: 0.14, grain: 0.6, relief: 1.2 }); lap('adoquin');
    want('losa') && put('losa', paintLosa(wide), { tilt: 0.012 }, { macro: 0.12, mscale: 0.29, rough: 0.12, grain: 0.5, relief: 1 }); lap('losa');
    want('barro') && put('barro', [paintBarro, big], { tilt: 0.02 }, { macro: 0.14, mscale: 0.23, rough: 0.12, grain: 0.45, relief: 1 }); lap('barro');
    want('azulejoA') && put('azulejoA', [paintAzulejoA, big], { tilt: 0.012 }, { macro: 0.07, mscale: 0.17, rough: 0.05, tiles: 4, lean: 0.028, tone: 0.07 }); lap('azulejoA');
    want('azulejoB') && put('azulejoB', [paintAzulejoB, big], { tilt: 0.04 }, { macro: 0.08, mscale: 0.19, rough: 0.05 }); lap('azulejoB');
    want('azulejoC') && put('azulejoC', [paintAzulejoC, big], { tilt: 0.012 }, { macro: 0.06, mscale: 0.17, rough: 0.05, tiles: 4, lean: 0.028, tone: 0.05 }); lap('azulejoC');
    want('yeso') && put('yeso', paintYeso(big), {}, { macro: 0.1, mscale: 0.19, rough: 0.05, grain: 0.25 }); lap('yeso');
    want('teja') && put('teja', paintTeja(big), { tilt: 0.04 }, { macro: 0.18, mscale: 0.23, rough: 0.04, grain: 0.45, relief: 1 }); lap('teja');

    want('tierra') && put('tierra', paintTierra(big), {}, { macro: 0.12, mscale: 0.23, detail: 0.5, dscale: 3.7, grain: 0.6 });
    want('madera') && put('madera', paintMadera(big, METRES.madera, 8, 51, [80, 51, 33], { vary: 0.34, knots: 0.6, wave: 30, rings: 9, ring: 0.14, crack: 0.8, relief: 1, rough: 0.62 }), { tilt: 0.02 }, { macro: 0.14, mscale: 0.27, rough: 0.08, grain: 0.3 });
    want('maderaClara') && put('maderaClara', paintMadera(big, METRES.maderaClara, 8, 57, [176, 134, 88], { vary: 0.22, knots: 0.7, wave: 24, rings: 11, ring: 0.12, crack: 0.45, relief: 0.8, rough: 0.76 }), { tilt: 0.02 }, { macro: 0.12, mscale: 0.27, rough: 0.05, grain: 0.3 });
    want('tronco') && put('tronco', [paintTronco, half]); lap('tierra+wood');
    want('hierro') && put('hierro', paintHierro(half), { metalness: 0.85 }); want('bronce') && put('bronce', paintBronce(half), {}, { macro: 0.16, mscale: 0.29, rough: 0.08 }); want('oro') && put('oro', [paintOro, half], { metalness: 1, tilt: 0.03 }); want('plata') && put('plata', [paintPlata, half], { metalness: 1 }); want('marmol') && put('marmol', paintMarmol(half), {}, { macro: 0.05, mscale: 0.31, rough: 0.03 }); lap('metals+marble');
    want('toldo') && put('toldo', [paintToldo, half], { side: D }, { macro: 0.1, mscale: 0.27 }); want('tela') && put('tela', [paintTela, half], { side: D }, { macro: 0.12, mscale: 0.21 }); want('hoja') && put('hoja', [paintHoja, half], { side: D }, { macro: 0.2, mscale: 0.31 }); lap('cloth+leaf');
    want('cuerda') && put('cuerda', [paintCuerda, small]); want('ceramica') && put('ceramica', [paintCeramica, small]); want('negro') && put('negro', [paintNegro, small]); want('naranja') && put('naranja', [paintNaranja, small], { emissive: 0xf08a1c, emissiveIntensity: 0.06 }); want('flor') && put('flor', [paintFlor, small], { side: D });
    FIELDS = {}; POOL = {}; // the noise and the work buffers are not needed any more
  };
  paint();
  M.vidrio = new THREE.MeshStandardMaterial({ name: 'vidrio', color: 0xffd9a0, roughness: 0.18, metalness: 0, emissive: 0xffb45e, emissiveIntensity: 4 });
  M.llama = new THREE.MeshStandardMaterial({ name: 'llama', color: 0xffd08a, roughness: 1, metalness: 0, emissive: 0xffc06a, emissiveIntensity: 8 }); lap('small');

  const ms = performance.now() - t0; console.log(`mats: ${Object.keys(M).length} materials at ${wide}/${big}/${half}px${deep ? ', with relief' : ''} in ${ms.toFixed(0)} ms`);
  // not enumerable, so that a loop over M sees materials only
  Object.defineProperty(M, 'dispose', { value() { for (const k in M) M[k].dispose(); for (const t of texs) t.dispose(); } });
  let ready = Promise.resolve();
  if (carved.length) { const ND = flat ? null : groundTex(aniso), all = pictures(aniso, texs), pic = flat ? (f, ...a) => /_[nr]$/.test(f) ? Promise.resolve(null) : all(f, ...a) : all, sheet = opts.quality === 'low' ? 1024 : 2048, top = opts.quality !== 'low' && opts.quality !== 'med', fino = top || !!opts.fine; if (ND) texs.push(ND);
    const rest = [Promise.all([pic('props/hojas', sheet, 0, true), pic('props/hojas_n', opts.quality === 'low' ? 256 : sheet >> 1, 0)]).then(([c, n]) => { M.hojas = leafSheet(c, n); }), Promise.all([pic('mat/' + (opts.quality === 'low' ? 's/' : '') + 'puertas', opts.quality === 'low' || opts.quality === 'med' ? 1024 : 2048, 0, true), pic('mat/' + (opts.quality === 'low' ? 's/' : '') + 'puertas_n', { low: 512, med: 1024 }[opts.quality] ?? 2048, 0), pic('mat/' + (opts.quality === 'low' ? 's/' : '') + 'puertas_r', opts.quality === 'low' ? 256 : 1024, 0)]).then(([map, normalMap, r]) => { M.puertas = new THREE.MeshStandardMaterial({ name: 'puertas', map, normalMap, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, color: new THREE.Color(1.45, 1.38, 1.3) }); }),
      pieces(M, pic, top ? 2048 : 1024, top ? 2048 : opts.quality === 'low' ? 512 : 1024, opts.quality === 'ultra' ? 'u' : fino ? 'f' : null), ...['enseres2', 'enseres3', 'enseres4', 'enseres5'].map(n => cargaObjetos(M, pic, n, !fino ? 1024 : top ? 4096 : 2048, !fino)), cargaFormas(M, !fino), pic('props/ventanas', opts.quality === 'low' ? 512 : top ? 2048 : 1024, 0, true).then(t => { roomGlass(M.vidrio, t, true); roomGlass(M.negro, t, false); }), leaves(M), trae(opts.quality === 'low'), ...later].map(p => p.catch(e => console.warn('mats:', String(e.message ?? e))));
    ready = carve(M, carved, { pic, quality: opts.quality ?? 'high', dress: k => { const c = CARVED[k]; if (!flat) weather(M[k], c, { metres: METRES[k], grainTex: GT, ground: ND, brick: M.ladrillo, relief: deep ? c.relief ?? 0 : 0, fine: opts.quality !== 'low' }); M[k].needsUpdate = true; } })
      .then(async bad => { await Promise.all(rest); if (bad.length) { only = new Set(bad); paint(); } if (flat) for (const k in M) if (M[k].metalness > 0.5) { const metal = /^(hierro|bronce|oro|plata)$/.test(k); if (!metal) M[k].metalness = 0; M[k].roughness = metal ? 0.5 : 0.8; } M.info.carved = +(performance.now() - t0).toFixed(0); }); }
  Object.defineProperty(M, 'ready', { value: ready });
  Object.defineProperty(M, 'info', { value: { ms, times, size: big, wide, relief: deep } });
  return M;
}

export function makeDecals() {
  const mk = (d, n, wrap, srgb) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const N = 256, A = fbm(N, 3, 3, 4, 101), pool = new Uint8ClampedArray(N * N * 4), noise = new Uint8ClampedArray(N * N * 4), g = [0, 1, 2, 3].map(k => fbm(N, 4 << k, 4 << k, 4, 111 + k));
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const X = (x + 0.5) / N * 2 - 1, Y = (y + 0.5) / N * 2 - 1, d = Math.hypot(X, Y), w = d * (1 + (A[i] - 0.5) * 0.35 * d), v = clamp(1 - w, 0, 1), rim = 1 - sstep(0.86, 0.99, d), p = i * 4;
    pool[p] = pool[p + 1] = pool[p + 2] = 255; pool[p + 3] = 255 * v * v * (1.6 - 0.6 * v) * rim * (0.92 + (A[i] - 0.5) * 0.16);
    for (let c = 0; c < 4; c++) noise[p + c] = g[c][i] * 255;
  }
  const n = 512, F = fbm(n, 4, 4, 6, 121), S = fbm(n, 40, 2, 4, 131, 0.62), B = fbm(n, 24, 24, 4, 141), gr = new Uint8ClampedArray(n * n * 4), m = n - 1;
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const st = S[y * n + (x + (F[i] * 26 | 0) & m)], v = 1 - sstep(0.42, 0.85, st * 0.6 + F[i] * 0.4) * 0.6 - sstep(0.55, 0.85, F[i] * 0.6 + B[i] * 0.4) * 0.45, p = i * 4; gr[p] = gr[p + 1] = gr[p + 2] = clamp(v, 0, 1) * 255; gr[p + 3] = 255; } // white is clean, black is dirty: multiply
  return { lightPool: mk(pool, N, THREE.ClampToEdgeWrapping, true), grime: mk(gr, n, THREE.RepeatWrapping), noise: mk(noise, N, THREE.RepeatWrapping) };
}
