// The kiln: turns the drawings of js/azulejo.js and js/emblems.js into photographs of real ceramic. A drawing gives the layout (where each
// tile sits) and the ink; this file works up a relief in pixels (bevels, tilt, chips, crackle, grout), the colours and the finish, and the
// game's own renderer lights it once with a clearcoat material, a warm lantern at the upper left and a cool night all round.
//   await fire(renderer, { svg, w, h, rects, px, kind })  -> { canvas, free() }     a bitmap with its shadow on a clear ground
//   sheetFor(...)  -> the raw maps, for a plaque that hangs in the 3D world (js/fachada.js)
import * as THREE from 'three';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---------------------------------------------------------------- noise: tileable fields of 256 x 256, made once
const N = 256, M = N - 1; let F = null;
function field(p, oct, seed, gain = 0.5, sx = 1) { const o = new Float32Array(N * N), r = dice(seed); let amp = 1, tot = 0;
  for (let k = 0; k < oct && p <= N; k++, p *= 2, amp *= gain) { const px = Math.max(1, Math.round(p / sx)), L = new Float32Array(px * p); for (let i = 0; i < L.length; i++) L[i] = r(); tot += amp;
    for (let y = 0; y < N; y++) { const v = y * p / N, j = v | 0, g = v - j, t = g * g * (3 - 2 * g), a = j * px, b = (j + 1) % p * px; for (let x = 0; x < N; x++) { const u = x * px / N, i = u | 0, f = u - i, s = f * f * (3 - 2 * f), i1 = (i + 1) % px, q = L[a + i] + (L[a + i1] - L[a + i]) * s, w = L[b + i] + (L[b + i1] - L[b + i]) * s; o[y * N + x] += (q + (w - q) * t) * amp; } } }
  for (let i = 0; i < o.length; i++) o[i] /= tot; return o; }
export const noise = () => F ??= { a: field(4, 6, 3), b: field(4, 6, 17), g: field(64, 3, 29, 0.8), s: field(32, 4, 41, 0.6, 16) };
/** Bilinear, wrapping. */
export const at = (f, x, y) => { x += 65536; y += 65536; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = (j & M) * N, b = (j + 1 & M) * N, k = i & M, l = i + 1 & M, p = f[a + k], q = f[b + k]; return (p + (f[a + l] - p) * u) * (1 - v) + (q + (f[b + l] - q) * u) * v; };

/** The maps of one object, W x H pixels. h is in pixels. */
export class Sheet {
  constructor(W, H) { this.W = W; this.H = H; const n = W * H; this.h = new Float32Array(n); this.c = new Uint8ClampedArray(n * 4); this.m = new Uint8ClampedArray(n * 4); this.coat = new Uint8ClampedArray(n); }   // m: occlusion, roughness, metal
  put(i, r, g, b, h, rough, metal = 0, coat = 0) { const j = i * 4, c = this.c, m = this.m; c[j] = r; c[j + 1] = g; c[j + 2] = b; c[j + 3] = 255; this.h[i] = h; m[j] = 255; m[j + 1] = rough * 255; m[j + 2] = metal * 255; m[j + 3] = 255; this.coat[i] = coat * 255; }
  /** Shadow of the relief on itself, from the upper left, and the dirt and dimness of the hollows. */
  shade(slope = 0.7, strength = 0.62) { const { W, H, h, m } = this, s = new Float32Array(W * H).fill(-1e4), bl = blur(h, W, H, Math.max(2, Math.round(W / 220)));
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const p = x && y ? Math.max(s[i - W - 1], h[i - W - 1]) - slope * 1.414 : -1e4; s[i] = p; const sh = clamp((p - h[i]) * 0.9, 0, 1), ao = clamp((bl[i] - h[i]) * 0.16, 0, 0.5); m[i * 4] = 255 * (1 - sh * strength) * (1 - ao); } return this; }
  normals(k = 1) { const { W, H, h } = this, o = new Uint8Array(W * H * 4); for (let y = 0, i = 0; y < H; y++) { const u = y ? -W : 0, d = y < H - 1 ? W : 0; for (let x = 0; x < W; x++, i++) { const l = x ? -1 : 0, r = x < W - 1 ? 1 : 0, nx = (h[i + l] - h[i + r]) * 0.5 * k, ny = (h[i + d] - h[i + u]) * 0.5 * k, q = 127 / Math.sqrt(nx * nx + ny * ny + 1), j = i * 4; o[j] = 128 + nx * q; o[j + 1] = 128 + ny * q; o[j + 2] = 128 + q; o[j + 3] = 255; } } return o; }
}
export function blur(a, W, H, r) { const t = new Float32Array(W * H), o = new Float32Array(W * H), k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { const w = y * W; let s = 0; for (let x = -r; x <= r; x++) s += a[w + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { t[w + x] = s * k; s += a[w + Math.min(W - 1, x + r + 1)] - a[w + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = s * k; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } } return o; }

// ---------------------------------------------------------------- the ink: the drawing without its tiles, as pixels
async function ink(svg, W, H, field) {
  const s = svg.replace(/<rect[^>]*rx="(2\.50*|3|4)"[^>]*\/>/g, '').replace(field ? '' : /<rect class="tl-g"[^>]*\/>/, '').replace(/<svg[^>]*>/, m => m.replace(/ (xmlns|width|height)=(["']).*?\2/g, '')).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `);
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; c.width = 0; return d;
}
/**
 * A panel of glazed tiles. rects: [x, y, w, h] in the units of the drawing (w x h of it). pad: clear margin in pixels for the shadow.
 * ground: colour of the glaze. mono: paint everything in cobalt, by darkness. raw: biscuit, not glazed, the drawing only scratched in.
 */
export async function tiles({ svg, w, h, rects, W, pad = 0, seed = 1, ground = [240, 235, 219], mono = null, raw = false, wear = 1, unit = 100 }) {
  const k = W / w, H = Math.round(h * k), S = new Sheet(W + 2 * pad, H + 2 * pad), I = await ink(svg, W, H, mono), { a, b, g, s } = noise(), R = dice(seed), U = unit * k, Z = S.W;   // U: a whole tile in pixels
  const cov = new Float32Array(W * H); for (let i = 0; i < cov.length; i++) { const j = i * 4; if (mono) { const l = (I[j] * 0.3 + I[j + 1] * 0.59 + I[j + 2] * 0.11) / 255, A = I[j + 3] / 255; cov[i] = clamp((mono - (l * A + mono * (1 - A))) * 1.5, 0, 1); } else cov[i] = I[j + 3] / 255; }
  const soft = blur(cov, W, H, Math.max(1, Math.round(U * 0.022))), halo = blur(cov, W, H, Math.max(1, Math.round(U * 0.05))), deep = U * 0.07, nk = 90 / Math.max(40, U);   // nk: noise cells per pixel, so that the grain keeps its size on the tile
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = at(g, x * nk * 2.3, y * nk * 2.3), l = at(a, x * nk * 0.7, y * nk * 0.7), dirt = ss(0.42, 0.66, at(b, x * nk * 0.35 + 90, y * nk * 0.35)) * 46; S.put((y + pad) * Z + x + pad, 158 + q * 40 - dirt, 148 + q * 38 - dirt, 128 + q * 34 - dirt * 0.95, -deep * 0.62 + (q - 0.5) * U * 0.02 + (l - 0.5) * U * 0.03, 0.95); }   // lime grout, dirty in places
  for (const [rx, ry, rw, rh] of rects) {
    const ox = R() * 900, oy = R() * 900, tone = (R() - 0.5) * 15, warm = (R() - 0.5) * 9, tx = (R() - 0.5) * 0.05, ty = (R() - 0.5) * 0.05, off = (R() - 0.5) * U * 0.014, turn = (R() - 0.5) * 0.012, cs = raw ? 1.3 : 1, chips = [0, 1, 2, 3].map(() => R() < 0.13 * wear * cs ? U * (0.05 + 0.1 * R()) : R() < 0.5 ? U * 0.022 : 0), nick = R() < 0.24 * wear ? [Math.floor(R() * 4), 0.15 + R() * 0.7, U * (0.02 + 0.035 * R())] : null, crz = R() < 0.6 ? 0.5 + R() * 0.5 : 0.12, up = rh > rw * 0.8, pits = 0.72 + R() * 0.1;
    const x0 = rx * k, y0 = ry * k, w0 = rw * k, h0 = rh * k, cx = x0 + w0 / 2, cy = y0 + h0 / 2, bev = U * 0.05, rad = U * 0.045;
    for (let y = Math.max(0, Math.floor(y0 - 1)); y < Math.min(H, y0 + h0 + 1); y++) for (let x = Math.max(0, Math.floor(x0 - 1)); x < Math.min(W, x0 + w0 + 1); x++) {
      const u = x - cx + (y - cy) * turn, v = y - cy - (x - cx) * turn, nx = x * nk + ox, ny = y * nk + oy, wob = (at(a, nx * 1.4, ny * 1.4) - 0.5) * U * 0.03;
      let qx = w0 / 2 - Math.abs(u), qy = h0 / 2 - Math.abs(v), d = (qx < rad && qy < rad ? rad - Math.hypot(rad - qx, rad - qy) : Math.min(qx, qy)) + wob; if (d < 0) continue;
      const gr = at(g, nx * 3, ny * 3), low = at(b, nx * 0.8, ny * 0.8), i = (y + pad) * Z + x + pad; let clay = 0;
      const ci = (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0); if (chips[ci]) { const e = Math.hypot(qx, qy) - chips[ci] - (at(a, nx * 3, ny * 3) - 0.5) * U * 0.09; if (e < 0) clay = clamp(-e / (U * 0.012), 0, 1); }
      if (nick) { const [sd, f, r] = nick, px = sd < 2 ? (f - 0.5) * w0 : (sd === 2 ? -w0 / 2 : w0 / 2), py = sd < 2 ? (sd ? h0 / 2 : -h0 / 2) : (f - 0.5) * h0, e = Math.hypot(u - px, v - py) - r - (gr - 0.5) * U * 0.03; if (e < 0) clay = Math.max(clay, clamp(-e / (U * 0.01), 0, 1)); }
      const e = clamp(d / bev, 0, 1), prof = Math.sqrt(1 - (1 - e) * (1 - e)); let z = -deep * 0.5 + deep * 0.5 * prof * 1.5 + off + u * tx + v * ty + (low - 0.5) * U * 0.022;
      const claycol = [172 + gr * 34, 92 + gr * 30, 64 + gr * 26];
      if (raw) { const cut = cov[y * W + x]; S.put(i, claycol[0] + tone - 12 + low * 22, claycol[1] + tone - 8 + low * 20, claycol[2] + tone - 6 + low * 16, z + (gr - 0.5) * U * 0.008 - cut * U * 0.014, 0.88); if (cut > 0.05) { const j = i * 4; S.c[j] *= 1 - 0.3 * cut; S.c[j + 1] *= 1 - 0.34 * cut; S.c[j + 2] *= 1 - 0.34 * cut; } continue; }
      // the hand of the painter: the line wavers, the cobalt pools at the edges of a stroke and at its end, and thins where the brush ran dry
      const fx = clamp(x + (at(a, nx * 1.1 + 40, ny * 1.1) - 0.5) * U * 0.042, 0, W - 1.01), fy = clamp(y + (at(b, nx * 1.1, ny * 1.1 + 40) - 0.5) * U * 0.042, 0, H - 1.01), wx = fx | 0, wy = fy | 0, p = fx - wx, o = fy - wy, I1 = wy * W + wx, c = (cov[I1] * (1 - p) + cov[I1 + 1] * p) * (1 - o) + (cov[I1 + W] * (1 - p) + cov[I1 + W + 1] * p) * o, I0 = I1 + (cov[I1 + 1] > cov[I1] ? 1 : 0) + (cov[I1 + W] > cov[I1] ? W : 0), j = I0 * 4;
      const dry = up ? at(s, ny * 1.1 + low * 30, nx * 1.7 + low * 9) : at(s, nx * 1.1 + low * 30, ny * 1.7 + low * 9), edge = c * clamp((1 - soft[I0]) * 1.7, 0, 1), den = clamp(c * (0.7 + 0.42 * edge + (dry - 0.5) * 0.5 + (low - 0.5) * 0.7), 0, 1.1);
      const thin = ss(0.02, 0.25, d / U), spot = gr > pits + 0.12 ? 1 : 0; let r0 = ground[0] + tone + warm + (low - 0.5) * 16, g0 = ground[1] + tone + (low - 0.5) * 15, b0 = ground[2] + tone - warm + (low - 0.5) * 13; r0 -= (1 - thin) * 16; g0 -= (1 - thin) * 26; b0 -= (1 - thin) * 36;   // the glaze runs thin at the edge and the clay shows through
      let kr = I[j], kg = I[j + 1], kb = I[j + 2]; if (mono) { kr = 23; kg = 57; kb = 127; } const blue = kb > kr, pool = clamp(den - 0.72, 0, 1) * 1.5; if (blue) { kr = kr * (1 - pool * 0.55) + (1 - den) * 46; kg = kg * (1 - pool * 0.5) + (1 - den) * 52; kb = kb * (1 - pool * 0.34) + (1 - den) * 58; }
      const mixk = Math.min(1, den * 1.12), hl = clamp(halo[I0] * 0.13, 0, 1) * (1 - mixk) * (blue || !c ? 1 : 0); r0 = r0 * (1 - mixk) + kr * mixk - hl * 120; g0 = g0 * (1 - mixk) + kg * mixk - hl * 90; b0 = b0 * (1 - mixk) + kb * mixk - hl * 30;
      // crackle: thin lines where two broad fields cross, brown with age
      const ck = Math.abs(at(a, nx * 1.9 + 7, ny * 1.9) - at(b, nx * 1.9, ny * 1.9 + 31)), ck2 = Math.abs(at(b, nx * 1.6 + 120, ny * 1.6) - at(a, nx * 1.6, ny * 1.6 + 77)), cl = crz * (ss(0.012, 0.002, ck) + ss(0.01, 0.002, ck2)) * 0.34; r0 -= cl * 90; g0 -= cl * 100; b0 -= cl * 104;
      if (spot) { r0 -= 60; g0 -= 74; b0 -= 84; z -= U * 0.006; }
      if (clay) { r0 = r0 * (1 - clay) + claycol[0] * clay; g0 = g0 * (1 - clay) + claycol[1] * clay; b0 = b0 * (1 - clay) + claycol[2] * clay; z -= clay * (U * 0.028 + (at(a, nx * 5, ny * 5)) * U * 0.03); }
      S.put(i, r0, g0, b0, z - cl * U * 0.004, clay > 0.3 ? 0.9 : 0.34, 0, clay > 0.3 ? 0 : 1 - cl * 0.5);
    }
  }
  return S.shade();
}

// ---------------------------------------------------------------- the light
let lab = null;
function studio(r) {
  if (lab?.r === r) return lab; lab = { r }; const s = new THREE.Scene(), box = (col, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 8), new THREE.MeshBasicMaterial({ color: 0x4a4b58, side: THREE.BackSide }))); box(0xffe2bc, 9, 3.4, 5, -4.6, 4.4, 8); box(0xffc684, 6, 3, 12, 11, 2, 4); box(0xffd9a8, 4, 10, 2, -9, -2, 4); box(0x9fb4e4, 2.4, 18, 7, 2, 12, -1); box(0x4a3626, 1, 30, 9, 0, -11, 4);
  const pm = new THREE.PMREMGenerator(r); lab.env = pm.fromScene(s, 0.03); pm.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  const sc = lab.scene = new THREE.Scene(); sc.environment = lab.env.texture; sc.environmentIntensity = 0.62; lab.cam = new THREE.PerspectiveCamera(2 * Math.atan(1 / 3) * 180 / Math.PI, 1, 0.1, 20); lab.cam.position.z = 3;   // near enough for the reflections to travel across the object
  const sun = new THREE.DirectionalLight(0xffe8cc, 2.35); sun.position.set(-3.2, 3.4, 3.6); const fill = new THREE.HemisphereLight(0xc4ccec, 0x6a5a48, 1.0); sc.add(sun, fill);
  const mat = lab.mat = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.16 });
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float occ = texture2D(roughnessMap, vRoughnessMapUv).r;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= occ; { vec3 x = gl_FragColor.rgb * 1.32; float l = max(dot(x, vec3(0.2126, 0.7152, 0.0722)), 1e-4); vec3 p = 1.0 - exp(-x); gl_FragColor.rgb = mix(p, min(x * (1.0 - exp(-l)) / l, 1.0), 0.45); } }').replace('#include <colorspace_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb * 12.92, 1.055 * pow(max(gl_FragColor.rgb, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, gl_FragColor.rgb));'); };
  lab.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); sc.add(lab.quad); return lab;
}
const tex = (d, W, H, srgb) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.flipY = true; t.magFilter = t.minFilter = THREE.LinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
/** The maps as textures, for a material in the world. */
export function maps(S, k = 1) { const n = S.normals(k), c = new Uint8Array(S.W * S.H * 4); for (let i = 0; i < S.coat.length; i++) { c[i * 4] = S.coat[i]; c[i * 4 + 3] = 255; } return { map: tex(new Uint8Array(S.c.buffer), S.W, S.H, true), normalMap: tex(n, S.W, S.H), orm: tex(new Uint8Array(S.m.buffer), S.W, S.H), coat: tex(c, S.W, S.H) }; }
/** Light a sheet with the renderer and bring the picture back. */
export function photograph(r, S, { relief = 1, coatRough = 0.16 } = {}) {
  const L = studio(r), { W, H } = S, T = maps(S, relief), m = L.mat; m.map = T.map; m.normalMap = m.clearcoatNormalMap = T.normalMap; m.roughnessMap = m.metalnessMap = T.orm; m.clearcoatMap = T.coat; m.clearcoatRoughness = coatRough;
  const A = W / H; L.quad.scale.set(Math.max(1, A), Math.max(1, 1 / A), 1); L.cam.aspect = A; L.cam.position.z = 3 * Math.max(1, 1 / A); L.cam.updateProjectionMatrix(); const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }), px = new Uint8Array(W * H * 4), old = r.getRenderTarget(), auto = r.autoClear, tm = r.toneMapping, sh = r.shadowMap.enabled; r.shadowMap.enabled = false; r.toneMapping = THREE.NoToneMapping; r.autoClear = true;
  r.setRenderTarget(rt); r.render(L.scene, L.cam); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(old); r.autoClear = auto; r.toneMapping = tm; r.shadowMap.enabled = sh; rt.dispose(); for (const t of Object.values(T)) t.dispose();
  const out = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) out.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < out.length; i += 4) out[i] = S.c[i]; return new ImageData(out, W, H);
}
/** Puts the object's own shadow on the clear ground round it: a tight one where it touches, a wide one from the lantern. */
export function drop(img, d, k = 0.62) { const { width: W, height: H, data } = img, a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3] / 255; const wide = blur(blur(a, W, H, Math.max(1, Math.round(d * 0.5))), W, H, Math.max(1, Math.round(d * 0.5))), near = blur(a, W, H, Math.max(1, Math.round(d * 0.18))), o = Math.round(d * 0.55), n = Math.round(d * 0.18), g = (f, x, y) => x < 0 || y < 0 ? 0 : f[y * W + x];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (a[i] < 1) { const s = 1 - (1 - k * g(wide, x - o, y - o)) * (1 - 0.7 * g(near, x - n, y - n)), A = a[i] + (1 - a[i]) * s, j = i * 4, q = A ? a[i] / A : 0; data[j] = data[j] * q + 8 * (1 - q); data[j + 1] = data[j + 1] * q + 6 * (1 - q); data[j + 2] = data[j + 2] * q + 10 * (1 - q); data[j + 3] = A * 255; } return img; }
export const canvas = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; };
/** Let the lights go (between chapters). */
export function cool() { if (!lab) return; lab.env.dispose(); lab.mat.dispose(); lab.quad.geometry.dispose(); lab = null; }
