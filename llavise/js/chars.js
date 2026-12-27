// Characters of Llavisé: people, statues and one serpent, all built from code (no model or texture files).
// Bodies and heads are sculpted as distance fields and skinned with smooth weights; one shader draws skin, eyes, cloth,
// leather, metal, stone and glaze from per-vertex material values, so a person costs 2 or 3 draw calls (body, hair, glow).
// Feet at the origin, +Z is forward, +X is the character's own left.
import * as THREE from 'three';

// ------------------------------------------------------------------ small maths
const { sin, cos, PI, abs, min, max, sqrt, hypot, atan2, exp, floor, pow, sign } = Math;
const TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (x, y, k, dt) => y + (x - y) * exp(-k * dt);
const bump = (x, c, w) => exp(-(((x - c) / w) ** 2));
const keys = (t, ...k) => { // smooth keyframes: keys(t, t0, v0, t1, v1, ...)
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) return mix(k[i - 1], k[i + 1], smooth(k[i - 2], k[i], t));
  return k[k.length - 1];
};
const curve = (t, ...k) => { // piecewise linear with rounded corners is enough for cross-sections: curve(t, t0, v0, t1, v1, ...)
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) return mix(k[i - 1], k[i + 1], (t - k[i - 2]) / (k[i] - k[i - 2]));
  return k[k.length - 1];
};
const rngOf = seed => {
  let a = (seed * 2654435761 + 1013904223) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};
const noise1 = (t, s) => sin(t * 0.73 + s * 1.7) * 0.5 + sin(t * 0.31 + s * 4.1) * 0.35 + sin(t * 1.37 + s * 2.3) * 0.15;
const _c = new THREE.Color();
const rgb = c => Array.isArray(c) ? c : (_c.setHex(c), [_c.r, _c.g, _c.b]);
const tint = (c, k, to) => { const a = rgb(c), b = to === undefined ? [0, 0, 0] : rgb(to); return a.map((v, i) => mix(v, b[i], k)); };
const scale = (c, k) => rgb(c).map(v => v * k);

// ------------------------------------------------------------------ detail textures, drawn once and shared by everyone
function noiseTile(n, cells, seed) { // smooth value noise that repeats
  const r = rngOf(seed), g = new Float32Array(cells * cells).map(() => r() * 2 - 1), o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = x / n * cells, fy = y / n * cells, ix = floor(fx), iy = floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), a = (i, j) => g[((iy + j) % cells) * cells + (ix + i) % cells];
    o[y * n + x] = mix(mix(a(0, 0), a(1, 0), sx), mix(a(0, 1), a(1, 1), sx), sy);
  }
  return o;
}
function tex(n, m, fill, wrap = THREE.RepeatWrapping) {
  const d = new Uint8Array(n * m * 4), o = [0, 0, 0, 0]; for (let i = 0; i < n * m; i++) { fill(i, o); for (let k = 0; k < 4; k++) d[i * 4 + k] = clamp(o[k]) * 255 + 0.5; }
  const t = new THREE.DataTexture(d, n, m, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const slope = (h, n, x, y, k, wrap = true) => { const w = v => wrap ? (v + n) % n : clamp(v, 0, n - 1); return [(h[y * n + w(x + 1)] - h[y * n + w(x - 1)]) * k + 0.5, (h[w(y + 1) * n + x] - h[w(y - 1) * n + x]) * k + 0.5]; };
const FN = 512, FS = 0.27; // face chart: 0.27 m across, u = angle round the head * 0.085 m, v = height
const farc = x => 0.085 * atan2(x, 0.088 * sqrt(max(0.03, 1 - (x / 0.083) ** 2)));
function makeTextures() {
  const T = {};
  { // fine: rg = slopes of a plain weave (5 cm tile), ba = slopes of grain and pores
    const n = 256, w = new Float32Array(n * n), g = new Float32Array(n * n), a = noiseTile(n, 64, 3), b = noiseTile(n, 28, 4), th = 22;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * th, v = y / n * th, k = (floor(u) + floor(v)) & 1, i = y * n + x; w[i] = k ? sin((u % 1) * PI) * (0.55 + 0.45 * sin((v % 1) * PI)) : sin((v % 1) * PI) * (0.55 + 0.45 * sin((u % 1) * PI)); w[i] += a[i] * 0.2; g[i] = -abs(a[i]) * 0.7 - abs(b[i]) * 0.6; }
    T.fine = tex(n, n, (i, o) => { const x = i % n, y = floor(i / n), s = slope(w, n, x, y, 0.45), q = slope(g, n, x, y, 0.75); o[0] = s[0]; o[1] = s[1]; o[2] = q[0]; o[3] = q[1]; });
  }
  { // creases of worn cloth (0.7 m tile): rg = slopes, b = height, a = blotches
    const n = 512, h = new Float32Array(n * n), N = [4, 7, 13, 26].map((c, i) => noiseTile(n, c, 11 + i)), W1 = noiseTile(n, 5, 21), W2 = noiseTile(n, 6, 22), at = (f, x, y) => f[((floor(y) % n + n) % n) * n + (floor(x) % n + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = W1[i] * 46, dy = W2[i] * 46, r = (f, p) => pow(1 - abs(at(f, x + dx, y + dy)), p); h[i] = r(N[0], 2.4) * 0.5 + r(N[1], 3) * 0.3 + r(N[2], 2.5) * 0.09 + N[3][i] * 0.03; }
    for (let p = 0; p < 4; p++) { const q = h.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) s += q[((y + j + n) % n) * n + (x + k + n) % n]; h[y * n + x] = s / 9; } }
    T.crease = tex(n, n, (i, o) => { const x = i % n, y = floor(i / n), s = slope(h, n, x, y, 6); o[0] = s[0]; o[1] = s[1]; o[2] = h[i]; o[3] = 0.5 + 0.3 * N[1][i] + 0.2 * N[2][i]; });
  }
  { // the face chart: wrinkles, brows, stubble; lips, dark lines, blush
    const n = FN, mk = () => new Float32Array(n * n), H = mk(), BR = mk(), LP = mk(), DK = mk(), rn = rngOf(5), X = a => (a / FS + 0.5) * n, Y = y => (y / FS + 0.5) * n;
    // a soft line through points given in metres of the head, both sides at once
    const line = (A, P, w, k, one) => { for (const s of one ? [1] : [1, -1]) for (let i = 0; i < P.length - 1; i++) { const x0 = X(s * farc(P[i][0])), y0 = Y(P[i][1]), x1 = X(s * farc(P[i + 1][0])), y1 = Y(P[i + 1][1]), r = w / FS * n, L = hypot(x1 - x0, y1 - y0), c = max(1, Math.ceil(L)); for (let j = 0; j < c; j++) { const t = j / c, cx = mix(x0, x1, t), cy = mix(y0, y1, t), tp = P[i][2] === undefined ? 1 : mix(P[i][2], P[i + 1][2], t), R = Math.ceil(r * 2.2); for (let y = max(0, floor(cy - R)); y <= min(n - 1, cy + R); y++) for (let x = max(0, floor(cx - R)); x <= min(n - 1, cx + R); x++) { const v = k * tp * exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)), q = y * n + x; A[q] = abs(v) > abs(A[q]) ? v : A[q]; } } } };
    for (let i = 0; i < 5; i++) { const y = 0.043 + i * 0.0095, d = 0.0018 * sin(i * 2.1); line(H, [[0, y - 0.002 + d, 0.8], [0.016, y, 1], [0.034, y + 0.002, 0.8], [0.05, y - 0.003, 0]], 0.0011, -1); } // forehead
    line(H, [[0.006, 0.014, 0], [0.0065, 0.026, 1], [0.008, 0.036, 0]], 0.0011, -1); // between the brows
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.33; line(H, [[0.0485, 0.001 + i * 0.0016 - 0.003, 0.2], [0.053, 0.001 + 0.007 * sin(a), 1], [0.063, 0.001 + 0.019 * sin(a), 0]], 0.0008, -0.8); } // crow's feet
    line(H, [[0.018, -0.008, 0.6], [0.028, -0.0165, 1], [0.042, -0.012, 0.5], [0.049, -0.006, 0]], 0.0013, -0.9); line(H, [[0.02, -0.0145, 0], [0.031, -0.024, 0.8], [0.043, -0.02, 0]], 0.0012, -0.6); // bags
    line(H, [[0.0165, -0.034, 0.5], [0.022, -0.045, 1], [0.0285, -0.058, 1], [0.031, -0.071, 0.2]], 0.0019, -1.5); line(H, [[0.026, -0.071, 0.4], [0.028, -0.084, 0.8], [0.026, -0.096, 0]], 0.0013, -0.8); // nose to mouth, mouth to chin
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.0042; line(H, [[x, -0.053, 0], [x * 1.03, -0.0605, 0.8], [x, -0.063, 0]], 0.0006, -0.5, true); } // above the lip
    for (let i = 0; i < 6; i++) line(H, [[0.034 + i * 0.006, -0.03 - i * 0.003, 0], [0.037 + i * 0.0058, -0.052, 0.8], [0.034 + i * 0.005, -0.075, 0]], 0.0009, -0.45); // cheeks
    const cr = noiseTile(n, 60, 31), cr2 = noiseTile(n, 90, 32); for (let i = 0; i < n * n; i++) H[i] -= 0.16 * pow(1 - abs(cr[i]), 6) + 0.1 * pow(1 - abs(cr2[i]), 6);
    for (let i = 0; i < 210; i++) { const t = rn(), x = mix(0.0105, 0.0515, t), top = 0.0205 + 0.0062 * sin(PI * pow(t, 0.75) * 0.93) + 0.001, th = mix(0.0042, 0.0016, t * t), y = top + (rn() - 0.5) * th * 2, l = mix(0.0055, 0.0075, rn()) * (1 - 0.35 * t), a = mix(1.25, -0.22, pow(t, 0.6)) + (rn() - 0.5) * 0.35; line(BR, [[x, y, 1], [x + cos(a) * l * 0.5, y + sin(a) * l * 0.5, 0.95], [x + cos(a) * l, y + sin(a) * l, 0.25]], 0.00042, 0.75 + 0.25 * rn()); }
    // lips: filled between a bowed upper edge and a full lower edge; W: half width
    const W = 0.0245; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x / n - 0.5) * FS, v = (y / n - 0.5) * FS, q = abs(a) / farc(W); if (q > 1.05) continue; const ml = -0.0665 - 0.0012 * q * q, up = ml + 0.0076 * pow(max(0, 1 - q ** 1.7), 0.8) - 0.0014 * exp(-((q / 0.13) ** 2)), lo = ml - 0.0098 * pow(max(0, 1 - q * q), 0.75), e = 0.0006, i = y * n + x; LP[i] = smooth(lo - e, lo + e * 2, v) * (1 - smooth(up - e, up + e, v)); }
    line(DK, [[0, -0.0665, 1], [0.012, -0.0668, 0.95], [0.021, -0.0675, 0.8], [0.0262, -0.0682, 0.35]], 0.0009, 1); line(DK, [[0.0045, -0.0415, 0.5], [0.0078, -0.0425, 1], [0.0108, -0.0405, 0.3]], 0.0016, 0.95); // mouth, nostrils
    const st = noiseTile(n, 250, 33);
    T.face = tex(n, n, (i, o) => { const x = i % n, y = floor(i / n), s = slope(H, n, x, y, 1.0, false), a = abs((x / n - 0.5) * FS), v = (y / n - 0.5) * FS; o[0] = s[0]; o[1] = s[1]; o[2] = BR[i];
      const jaw = smooth(-0.034, -0.066, v + 0.022 * smooth(0.055, 0.02, a) - 0.02 * smooth(0.06, 0.1, a)) * smooth(-0.128, -0.108, v) * smooth(0.12, 0.1, a), must = 0.9 * smooth(-0.043, -0.053, v) * smooth(0.036, 0.018, a) * smooth(-0.075, -0.066, v); o[3] = clamp(max(clamp(jaw), must) * (1 - LP[i]) * (1 - 0.6 * exp(-((a / 0.006) ** 2 + ((v + 0.079) / 0.004) ** 2)))) * (0.7 + 0.3 * smooth(-0.4, 0.5, st[i])); }, THREE.ClampToEdgeWrapping);
    T.face2 = tex(n, n, (i, o) => { const x = i % n, y = floor(i / n), a = abs((x / n - 0.5) * FS), v = (y / n - 0.5) * FS; o[0] = LP[i]; o[1] = DK[i]; o[2] = clamp(0.9 * exp(-((a / 0.013) ** 2) - ((v + 0.03) / 0.013) ** 2) + 0.75 * exp(-(((a - 0.047) / 0.02) ** 2) - ((v + 0.028) / 0.016) ** 2) + 0.35 * exp(-((a / 0.016) ** 2) - ((v + 0.103) / 0.012) ** 2)); o[3] = clamp(exp(-(((a - 0.037) / 0.013) ** 2) - ((v + 0.0125) / 0.007) ** 2) + 0.6 * exp(-(((a - 0.0225) / 0.006) ** 2) - ((v - 0.004) / 0.009) ** 2)); }, THREE.ClampToEdgeWrapping);
  }
  { // strands: r = cover (compared with how far along the lock it is), g = brightness, b = slope across
    const n = 256, r = rngOf(9), S = Array.from({ length: 46 }, () => [r() * n, 1.6 + r() * 3.6, 0.35 + r() * 0.65, 0.35 + 0.65 * r(), r() * 6]), C = new Float32Array(n * n), B = new Float32Array(n * n), H = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (const [x0, w, len, br, ph] of S) { const v = y / n, cx = x0 + 5 * sin(v * 5 + ph) * v, k = clamp(1.25 - v / len * 0.85, 0, 1); for (let d = -8; d <= 8; d++) { const x = floor(cx) + d, e = 1 - abs(x - cx) / w; if (e <= 0) continue; const i = y * n + ((x % n) + n) % n; if (e * k > H[i]) { H[i] = e * k; C[i] = k * smooth(0, 0.35, e); B[i] = br * (0.75 + 0.25 * e); } } }
    T.strand = tex(n, n, (i, o) => { const x = i % n, y = floor(i / n); o[0] = C[i]; o[1] = B[i] || 0.3; o[2] = clamp((H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * 0.9 + 0.5); o[3] = 1; });
  }
  return T;
}
const TX = makeTextures();

// ------------------------------------------------------------------ the shader. Per vertex: colour, aA = (roughness, metalness, light through the skin, kind), aB = kind's own values
// kind 0: cloth and hard things, aB = (weave, creases, grain, fuzz); 1: skin; 2: face, aB = (age, stubble, brows, make-up of blood in the skin); 3: eye, aB = (clouded, ., ., .); 4: hair
const fuse = (s, a, b) => { if (!s.includes(a)) console.warn('chars: shader chunk changed: ' + a); return s.replace(a, b); };
function figureMaterial(hair, ghost = { value: 0 }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }); m.name = hair ? 'figure:hair' : 'figure'; m.userData.ghost = ghost; if (hair) m.alphaToCoverage = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tFine: { value: TX.fine }, tCrease: { value: TX.crease }, tFace: { value: TX.face }, tFace2: { value: TX.face2 }, tStrand: { value: TX.strand }, uGhost: ghost });
    sh.vertexShader = fuse(fuse(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB; varying vec2 vQ;'), '#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vB = aB; vQ = uv;');
    let f = sh.fragmentShader;
    f = fuse(f, '#include <common>', `#include <common>
varying vec4 vA; varying vec4 vB; varying vec2 vQ; uniform sampler2D tFine, tCrease, tFace, tFace2, tStrand; uniform float uGhost;
vec2 dSl; float dRo; float dWrap; float dKind; float dGl;`);
    f = fuse(f, '#include <color_fragment>', hair ? `#include <color_fragment>
      vec4 st = texture2D( tStrand, vQ ); dKind = 4.; dWrap = 0.; dGl = 0.; float cut = st.r - vB.x; 
      if ( cut < 0.0 ) discard; diffuseColor.a = smoothstep( 0.0, 0.18, cut + 0.06 );
      diffuseColor.rgb *= mix( 0.45, 1.35, st.g ); dSl = vec2( ( st.b - 0.5 ) * 0.9, 0. ); dRo = ( 0.5 - st.g ) * 0.22;` : `#include <color_fragment>
      dKind = floor( vA.w * 8. + 0.5 ); dSl = vec2( 0. ); dRo = 0.; dWrap = vA.z; dGl = 0.;
      vec4 fi = texture2D( tFine, vQ * ( dKind == 2. ? 26. : 20. ) ) - 0.5, cr = texture2D( tCrease, vQ * 1.43 ), fa = texture2D( tFace, vQ / ${FS} + 0.5 ), fb = texture2D( tFace2, vQ / ${FS} + 0.5 );
      vec4 st = texture2D( tStrand, vQ * vec2( 9., 3. ) );
      if ( dKind < 0.5 ) { // cloth, leather, metal, stone
        dSl = fi.xy * vB.x * 1.5 + ( cr.xy - 0.5 ) * vB.y * 2.2 + fi.zw * vB.z * 1.6;
        diffuseColor.rgb *= 1. - 0.2 * vB.x * abs( fi.x + fi.y ) * 2. - 0.28 * vB.y * smoothstep( 0.4, 0.15, cr.b ); diffuseColor.rgb *= mix( 1., 0.72 + 0.56 * cr.a, 0.35 + 0.5 * vB.z ); dRo = ( cr.a - 0.5 ) * 0.25;
      } else if ( dKind < 1.5 ) { dSl = fi.zw * 0.35 + ( cr.xy - 0.5 ) * vB.x; diffuseColor.rgb *= 0.93 + 0.14 * cr.a; dRo = ( cr.a - 0.5 ) * 0.12; }
      else if ( dKind < 2.5 ) {
        float edge = smoothstep( 0.5, 0.42, abs( vQ.x / ${FS} ) ); fa.xy = mix( vec2( 0.5 ), fa.xy, edge );
        dSl = fi.zw * 0.34 * ( 1. - fb.r * 0.5 ) + ( fa.xy - 0.5 ) * vB.x * 2.2;
        diffuseColor.rgb *= 0.95 + 0.1 * cr.a;
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.06, 0.7, 0.66 ), fb.b * vB.w );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.72, 0.58, 0.62 ), fb.a * ( 0.25 + 0.4 * vB.x ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.86, 0.47, 0.45 ), fb.r * mix( 0.85, 0.5, vB.x ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.035, 0.03, 0.03 ) + diffuseColor.rgb * 0.18, fa.a * edge * vB.y );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.13, 0.1, 0.09 ), fa.b * vB.z );
        diffuseColor.rgb *= 1. - fb.g * vec3( 0.78, 0.86, 0.86 );
        dRo = ( cr.a - 0.5 ) * 0.1 - 0.1 * fb.r - 0.05 * fb.b + 0.2 * fa.a * vB.y;
      } else if ( dKind < 3.5 ) { // eye: vQ is the place on the ball, 1 at its rim
        float r = length( vQ ), w = max( fwidth( r ), 0.004 ), a = atan( vQ.y, vQ.x ), ir = 0.5, pu = 0.2;
        vec3 scl = vec3( 0.72, 0.68, 0.63 ) * ( 1. - 0.45 * smoothstep( 0.55, 1.05, abs( vQ.x ) ) ); scl = mix( scl, scl * vec3( 1., 0.72, 0.68 ), smoothstep( 0.6, 1., abs( vQ.x ) ) );
        float fib = 0.75 + 0.35 * sin( a * 31. + sin( a * 7. ) * 3. ) * smoothstep( 0.15, 0.4, r ); vec3 iris = diffuseColor.rgb * fib * mix( 1.5, 0.7, smoothstep( pu, ir, r ) ); iris *= 1. - 0.75 * smoothstep( ir - 0.11, ir, r );
        iris = mix( vec3( 0.006 ), iris, smoothstep( pu - w, pu + w, r ) ); vec3 mk = vec3( 0.5, 0.55, 0.58 ) * ( 0.8 + 0.2 * smoothstep( 0., ir, r ) ); iris = mix( iris, mk, vB.x );
        diffuseColor.rgb = mix( iris, scl, smoothstep( ir - w, ir + w, r ) ); diffuseColor.rgb *= 1. - 0.6 * smoothstep( 0.05, 0.62, vQ.y ); dGl = 1. - 0.6 * vB.x;
      } else { diffuseColor.rgb *= mix( 0.55, 1.25, st.g ); dSl = vec2( ( st.b - 0.5 ) * 0.8, 0. ); }`);
    f = fuse(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( vA.x + dRo, 0.04, 1. );');
    f = fuse(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = vA.y;');
    f = fuse(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vQ ), s1 = dFdy( vQ ); vec3 a = cross( q1, normal ), b = cross( normal, q0 ), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float k = inversesqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-20 ) ); normal = normalize( normal - ( T * dSl.x + B * dSl.y ) * k * faceDirection ); }`);
    f = fuse(f, '#include <lights_physical_pars_fragment>', fuse(THREE.ShaderChunk.lights_physical_pars_fragment, 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
      float nl = dot( geometryNormal, directLight.direction ); vec3 wr = vec3( 0.42, 0.17, 0.1 ) * dWrap; vec3 soft = saturate( ( nl + wr ) / ( ( 1. + wr ) * ( 1. + wr ) ) );
      reflectedLight.directDiffuse += mix( irradiance, soft * directLight.color, dWrap ) * BRDF_Lambert( material.diffuseColor );`));
    f = fuse(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float nv = saturate( dot( normal, geometryViewDir ) ), rim = pow( 1. - nv, 3. ); vec3 lit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        if ( dKind < 0.5 ) reflectedLight.directDiffuse += lit * rim * vB.w * 1.1; else if ( dKind > 3.5 ) reflectedLight.directSpecular += lit * rim * 0.5; else if ( dWrap > 0. ) reflectedLight.indirectDiffuse += lit * vec3( 0.5, 0.2, 0.12 ) * rim * dWrap;
        if ( dGl > 0. ) { vec3 h = normalize( vec3( -0.34, 0.42, 0.84 ) ); reflectedLight.directSpecular += dGl * ( dot( lit, vec3( 0.6 ) ) * 2.2 + 0.05 ) * smoothstep( 0.982, 0.994, dot( normal, h ) ); }
        totalEmissiveRadiance += diffuseColor.rgb * vA.y * 0.02 + uGhost * ( vec3( 0.16, 0.42, 0.62 ) * pow( 1. - nv, 2.4 ) * 1.5 + vec3( 0.01, 0.02, 0.03 ) ); }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'llavise-figure-' + (hair ? 'h' : 'b'); return m;
}
const MATS = { body: figureMaterial(false), hair: figureMaterial(true), glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) };
// surfaces by name: r roughness, m metalness, s light through skin, k kind, b the four values of the kind
const P0 = (r, m, b, s = 0, k = 0) => ({ r, m, s, k, b });
const SURF = {
  cloth: P0(0.88, 0, [0.5, 0.55, 0, 0.45]), wool: P0(0.95, 0, [0.9, 0.4, 0.2, 0.9]), canvas: P0(0.8, 0, [0.45, 0.8, 0.1, 0.2]), linen: P0(0.86, 0, [0.6, 0.75, 0, 0.35]), silk: P0(0.4, 0, [0.12, 0.5, 0, 0.35]), velvet: P0(0.8, 0, [0.1, 0.35, 0.15, 1]), felt: P0(0.95, 0, [0.15, 0.12, 0.5, 0.8]),
  leather: P0(0.5, 0, [0, 0.3, 0.75, 0.1]), rubber: P0(0.75, 0, [0, 0.05, 0.4, 0]), wood: P0(0.6, 0, [0, 0.12, 0.6, 0]), card: P0(0.9, 0, [0, 0.2, 0.3, 0]), metal: P0(0.32, 1, [0, 0.03, 0.12, 0]), iron: P0(0.5, 0.9, [0, 0.1, 0.5, 0]), gold: P0(0.3, 1, [0, 0.04, 0.12, 0]), braid: P0(0.42, 0.75, [0.8, 0.05, 0.2, 0]),
  bronze: P0(0.4, 0.88, [0, 0.16, 0.42, 0]), stone: P0(0.93, 0, [0, 0.4, 1, 0]), glaze: P0(0.14, 0.02, [0, 0.03, 0.1, 0]), slate: P0(0.42, 0.05, [0, 0.12, 0.6, 0]), bone: P0(0.45, 0, [0, 0.03, 0.2, 0], 0.3), hide: P0(0.5, 0, [0, 0.12, 0.9, 0.1], 0.35), wing: P0(0.5, 0, [0, 0.7, 0.8, 0.2], 0.6), wet: P0(0.12, 0, [0, 0, 0.1, 0], 0.4),
  skin: P0(0.5, 0, [0.12, 0, 0, 0], 1, 1), face: P0(0.47, 0, [0.1, 0, 1, 0.5], 1, 2), eye: P0(0.07, 0, [0, 0, 0, 0], 0.3, 3), fur: P0(0.72, 0, [0, 0, 0, 0], 0.15, 4),
  hair: P0(0.6, 0, [0.3, 0, 0, 0], 0.2, 4), glow: P0(1, 0, [0, 0, 0, 0]),
};
const surf = (base, o) => ({ ...SURF[base], ...o });

// ------------------------------------------------------------------ rig and mesh builder
// Surfaces are laid as grids of shared vertex objects; normals are averaged over neighbours that meet at less than the crease angle,
// so skin and cloth are smooth while belts, brims and blades keep their edges.
let PATCH = 0;
const lerpW = (a, b, t) => { // blend of two weight lists
  if (t <= 0 || a === b) return a; if (t >= 1) return b; const m = new Map(); for (const [i, w] of a) m.set(i, w * (1 - t)); for (const [i, w] of b) m.set(i, (m.get(i) || 0) + w * t);
  let r = [...m].filter(e => e[1] > 0.004); if (r.length > 4) r = r.sort((x, y) => y[1] - x[1]).slice(0, 4); let s = 0; for (const e of r) s += e[1]; for (const e of r) e[1] /= s; return r;
};
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
class Rig {
  constructor(seed = 1) { this.root = new THREE.Group(); this.bones = []; this.id = {}; this.at = {}; this.b = {}; this.F = []; this.rnd = rngOf(seed); this.local = {}; this.lod = 1; this.nl = 0; }
  bone(name, parent, x, y, z) {
    const b = new THREE.Bone(), p = parent ? this.at[parent] : [0, 0, 0];
    b.name = name; b.position.set(x - p[0], y - p[1], z - p[2]);
    (parent ? this.b[parent] : this.root).add(b);
    this.id[name] = this.bones.length; this.bones.push(b); this.at[name] = [x, y, z]; this.b[name] = b; return b;
  }
  surf(base, o) { const n = base + '#' + this.nl++; this.local[n] = surf(base, o); return n; } // a surface of this figure's own
  w(spec) { // 'hips' | { hips: .5, spine: .5 } -> [[index, weight], ...]
    if (Array.isArray(spec)) return spec;
    if (typeof spec === 'string') { const i = this.id[spec]; if (i === undefined) throw new Error('chars: no bone ' + spec); return [[i, 1]]; }
    let s = 0; const r = []; for (const k in spec) if (spec[k] > 0.001) { r.push([this.id[k], spec[k]]); s += spec[k]; }
    for (const e of r) e[1] /= s; return r;
  }
  v(x, y, z, w) { return { x, y, z, w: this.w(w), u: 0, v: 0 }; }
  face(slot, a, b, c, col, patch, crease) { this.F.push({ s: slot, a, b, c, col, p: patch, k: crease }); }
  // one triangle, turned to face away from the point `ref`
  tri(slot, a, b, c, col, ref, patch = -1, crease = 0.6) {
    if (ref) { const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); if (nx * ((a.x + b.x + c.x) / 3 - ref[0]) + ny * ((a.y + b.y + c.y) / 3 - ref[1]) + nz * ((a.z + b.z + c.z) / 3 - ref[2]) < 0) { const t = b; b = c; c = t; } }
    if (patch < 0) for (const v of [a, b, c]) if (!v.u && !v.v) { v.u = v.x + v.z * 0.5; v.v = v.y + v.z * 0.5; }
    this.face(slot, a, b, c, col, patch, crease);
  }
  quad(slot, a, b, c, d, col, ref) { const p = PATCH++; for (const v of [a, b, c, d]) if (!v.u && !v.v) { v.u = v.x + v.z * 0.5; v.v = v.y + v.z * 0.5; } this.tri(slot, a, b, c, col, ref, p); this.tri(slot, a, c, d, col, ref, p); }
  // finer rings by Catmull-Rom splines: sub = steps between rings, subc = steps round a ring; hard = indices of rings that stay sharp
  refine(R, I, { sub = 1, subc = 1, closed = true, hard = null }) {
    if (subc > 1) R = R.map(r => { const n = r.length, o = [], m = closed ? n : n - 1, g = j => closed ? r[(j + n) % n] : r[clamp(j, 0, n - 1)]; for (let j = 0; j < m; j++) { const a = g(j - 1), b = g(j), c = g(j + 1), d = g(j + 2); o.push(b); for (let k = 1; k < subc; k++) { const t = k / subc; o.push({ x: cat(a.x, b.x, c.x, d.x, t), y: cat(a.y, b.y, c.y, d.y, t), z: cat(a.z, b.z, c.z, d.z, t), w: lerpW(b.w, c.w, t), u: 0, v: 0 }); } } if (!closed) o.push(r[n - 1]); return o; });
    if (sub > 1) {
      const O = [], J = [], H = i => hard && hard.includes(i), g = i => R[clamp(i, 0, R.length - 1)];
      for (let i = 0; i < R.length - 1; i++) { const A = H(i) ? R[i] : g(i - 1), D = H(i + 1) ? R[i + 1] : g(i + 2), B = R[i], C = R[i + 1]; for (let k = 0; k < sub; k++) { const t = k / sub; O.push(k ? B.map((b, j) => { const a = A[j], c = C[j], d = D[j]; return { x: cat(a.x, b.x, c.x, d.x, t), y: cat(a.y, b.y, c.y, d.y, t), z: cat(a.z, b.z, c.z, d.z, t), w: lerpW(b.w, c.w, t), u: 0, v: 0 }; }) : B); J.push({ ...I[i], i, t }); } }
      O.push(R[R.length - 1]); J.push({ ...I[R.length - 1], i: R.length - 1, t: 0 }); R = O; I = J;
    }
    return [R, I];
  }
  // skin a list of rings of vertices. info[i] = { c, slot } describes the strip from ring i to i + 1; c may be f(j, m, i)
  skin(slot, R, info, o = {}) {
    const { closed = true, capA = false, capB = false } = o, sc = o.subc || 1; let I = info; if (o.sub > 1 || sc > 1) [R, I] = this.refine(R, I, o);
    const n = R[0].length, m = closed ? n : n - 1, P = PATCH++, crease = o.crease ?? 0.62;
    if (o.disp) R.forEach((r, i) => { let cx = 0, cy = 0, cz = 0; for (const v of r) { cx += v.x / n; cy += v.y / n; cz += v.z / n; } r.forEach((v, j) => { const dx = v.x - cx, dy = v.y - cy, dz = v.z - cz, l = hypot(dx, dy, dz) || 1, d = o.disp(v, j / m, i / (R.length - 1), i, j); v.x += dx / l * d; v.y += dy / l * d; v.z += dz / l * d; }); });
    // chart: metres round and along
    let per = 0; if (!o.uv) { for (const r of R) for (let j = 0; j < m; j++) { const a = r[j], b = r[(j + 1) % n]; per += hypot(a.x - b.x, a.y - b.y, a.z - b.z); } per /= R.length; let L = 0; const u0 = o.u0 ?? (P * 0.37) % 1; R.forEach((r, i) => { if (i) { const q = R[i - 1]; let s = 0; for (let j = 0; j < n; j += max(1, n >> 2)) s += hypot(r[j].x - q[j].x, r[j].y - q[j].y, r[j].z - q[j].z); L += s / Math.ceil(n / max(1, n >> 2)); } r.forEach((v, j) => { if (v.fix) return; v.u = u0 + j / m * per; v.v = u0 - L; }); }); }
    const twin = closed ? R.map(r => ({ ...r[0], u: r[0].u + (o.uv ? 0 : per), t: r[0] })) : null, G = (i, j) => closed && j === n ? twin[i] : R[i][j];
    // one winding for the whole patch, by vote
    let vote = 0; { const C = R.map(r => { let x = 0, y = 0, z = 0; for (const v of r) { x += v.x; y += v.y; z += v.z; } return [x / n, y / n, z / n]; }), ref = o.ref; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const a = G(i, j), b = G(i, j + 1), c = G(i + 1, j), q = ref || C[i], q2 = ref || C[i + 1]; const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z; vote += (uy * vz - uz * vy) * (a.x - (q[0] + q2[0]) / 2) + (uz * vx - ux * vz) * (a.y - (q[1] + q2[1]) / 2) + (ux * vy - uy * vx) * (a.z - (q[2] + q2[2]) / 2); } }
    const flip = vote < 0 !== !!o.flip, put = (s, a, b, c, col) => this.face(s, a, flip ? c : b, flip ? b : c, col, P, crease);
    const look = (e, i, j) => { let c = typeof e.c === 'function' ? e.c(sc > 1 ? floor(j / sc) : j, sc > 1 ? m / sc : m, i, e) : e.c, sl = e.slot || slot; if (c && c.slot) { sl = c.slot; c = c.c; } return [sl, c]; };
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const [sl, c] = look(I[i], i, j); if (c === null) continue; const a = G(i, j), b = G(i, j + 1), d = G(i + 1, j), e = G(i + 1, j + 1); if ((a.x - e.x) ** 2 + (a.y - e.y) ** 2 + (a.z - e.z) ** 2 < (b.x - d.x) ** 2 + (b.y - d.y) ** 2 + (b.z - d.z) ** 2) { put(sl, a, b, e, c); put(sl, a, e, d, c); } else { put(sl, a, b, d, c); put(sl, b, e, d, c); } }
    const cap = (r, i, f) => { const [sl, c] = look(I[min(i, I.length - 1)], i, 0); let x = 0, y = 0, z = 0; for (const v of r) { x += v.x; y += v.y; z += v.z; } const q = { x: x / n, y: y / n, z: z / n, w: r[0].w, u: r[0].u + 0.02, v: r[0].v + 0.02 }; for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n]; if (f) put(sl, a, b, q, c); else put(sl, b, a, q, c); } };
    if (capA) cap(R[0], 0, false); if (capB) cap(R[R.length - 1], I.length - 1, true); return R;
  }
  // upright tube: rings { y, w (half width), f (front depth), b (back depth), x, z, bw, c, slot, m(theta) radius factor, dy(theta), e squareness, hard }
  tube(slot, rings, n, o = {}) {
    const gap = o.gap || 0, closed = !gap, cols = closed ? n : n + 1;
    const R = rings.map(r => { const out = []; for (let j = 0; j < cols; j++) {
      const th = closed ? TAU * (j + (o.ph ?? 0.5)) / n : gap + (TAU - 2 * gap) * j / n; let s = sin(th), c = cos(th); const k0 = r.m ? r.m(th, j) : 1; if (r.e) { const q = pow(pow(abs(s), r.e) + pow(abs(c), r.e), -1 / r.e); s *= q; c *= q; }
      const bw = typeof r.bw === 'function' ? r.bw(th) : r.bw; out.push(this.v((r.x || 0) + s * r.w * k0, r.y + (r.dy ? r.dy(th, j) : 0), (r.z || 0) + c * (c > 0 ? r.f : r.b ?? r.f) * k0, bw)); } return out; });
    return this.skin(slot, R, rings, { ...o, closed, hard: o.hard ?? rings.map((r, i) => r.hard ? i : -1).filter(i => i >= 0) });
  }
  // tube along a path: stations { p: [x, y, z], r (half width across), h (half height), c, bw, tw twist }. side: the 'across' reference direction
  sweep(slot, st, n, o = {}) {
    const X = new THREE.Vector3(...(o.side || [1, 0, 0])), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
    const R = st.map((s, i) => {
      const p0 = st[max(0, i - 1)].p, p1 = st[min(st.length - 1, i + 1)].p; T.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize(); B.crossVectors(T, X).normalize(); A.crossVectors(B, T).normalize(); const out = [];
      for (let j = 0; j < n; j++) { const th = TAU * (j + (o.ph ?? 0.5)) / n + (s.tw || 0), a = sin(th) * s.r, b = cos(th) * (s.h ?? s.r); out.push(this.v(s.p[0] + A.x * a + B.x * b, s.p[1] + A.y * a + B.y * b, s.p[2] + A.z * a + B.z * b, s.bw ?? o.bw)); } return out;
    });
    return this.skin(slot, R, st.map(s => ({ c: s.c ?? o.c, slot: s.slot })), { ...o, capA: o.capA ?? true, capB: o.capB ?? true });
  }
  // a flat strip with a given across direction and width: stations { p, a: [x, y, z] half width vector, bw }
  ribbon(slot, st, o = {}) { const nx = o.nx || 1, R = st.map((s, i) => Array.from({ length: nx + 1 }, (_, j) => { const k = j / nx * 2 - 1, b = (1 - k * k) * (s.bow || 0), v = this.v(s.p[0] + s.a[0] * k + (s.nn ? s.nn[0] * b : 0), s.p[1] + s.a[1] * k + (s.nn ? s.nn[1] * b : 0), s.p[2] + s.a[2] * k + (s.nn ? s.nn[2] * b : 0), s.bw ?? o.bw); if (o.uvs) { v.u = o.uvs[0] + (k * 0.5 + 0.5) * o.uvs[1]; v.v = o.uvs[2] + i / (st.length - 1) * o.uvs[3]; } if (s.nn) v.n = s.nn; return v; })); return this.skin(slot, R, st.map(s => ({ c: s.c ?? o.c })), { closed: false, uv: !!o.uvs, ref: o.ref }); }
  // any THREE geometry, placed; `at` is [x, y, z], `rot` Euler angles
  geo(slot, g, at, rot, col, bw, scl = [1, 1, 1]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...scl)), P = g.attributes.position, U = g.attributes.uv, v = new THREE.Vector3(), w = this.w(bw), V = [], key = new Map(), p = PATCH++; g.computeBoundingSphere(); const uk = g.boundingSphere.radius * 2;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const k = `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`, q = { x: v.x, y: v.y, z: v.z, w, u: U ? U.getX(i) * uk : v.x, v: U ? U.getY(i) * uk : v.y }; if (key.has(k)) q.t = key.get(k); else key.set(k, q); V.push(q); }
    const N = g.index ? g.index.count : P.count, ix = i => g.index ? g.index.getX(i) : i; for (let i = 0; i < N; i += 3) { const t = [V[ix(i)], V[ix(i + 1)], V[ix(i + 2)]]; this.face(slot, t[0], t[1], t[2], typeof col === 'function' ? col(t) : col, p, 0.75); } g.dispose();
  }
  box(slot, at, size, rot, col, bw) { this.geo(slot, new THREE.BoxGeometry(...size), at, rot, col, bw); }
  // twisted yarn hanging under an edge
  fringe(slot, ring, len, col, closed = true, per = 2) {
    const n = ring.length; for (let j = 0; j < (closed ? n : n - 1); j++) { const a = ring[j], b = ring[(j + 1) % n]; for (let k = 0; k < per; k++) { const f = i => { const t = (k + i) / per; return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), w: t < 0.5 ? a.w : b.w, u: j + t, v: 0 }; }, p = f(0.2), q = f(0.7), m = f(0.45); m.y -= len * (0.8 + this.rnd() * 0.35); m.x *= 1.02; m.z *= 1.02; m.v = 0.3; this.tri(slot, p, q, m, col, null, PATCH++); } }
  }
  build(H, name, mats = MATS) {
    this.root.updateMatrixWorld(true); const sk = this.skeleton = new THREE.Skeleton(this.bones), S = {}; this.meshes = {};
    // face normals, gathered at every shared corner
    for (const f of this.F) { const { a, b, c } = f, ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hypot(x, y, z); if (l < 1e-12) { f.dead = true; continue; } f.n = [x / l, y / l, z / l]; f.l = l; for (const v of [a, b, c]) { const k = v.t || v; if (k.n) continue; (k.g ||= []).push(f); } }
    for (const f of this.F) {
      if (f.dead) continue; const sl = f.s === 'glow' ? 'glow' : f.s.startsWith('hair') ? 'hair' : 'body', M = this.local[f.s] || SURF[f.s]; if (!M) throw new Error('chars: no surface ' + f.s); const O = S[sl] ||= { p: [], n: [], c: [], i: [], w: [], a: [], b: [], u: [], x: [], N: 0 }, col = rgb(f.col), cos0 = cos(f.k * PI / 2 * 1.1);
      for (const v of [f.a, f.b, f.c]) {
        const k = v.t || v; let N = k.n || v.n; if (!N) { let x = 0, y = 0, z = 0; for (const g of k.g) if (g.p === f.p && g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2] > cos0) { x += g.n[0] * g.l; y += g.n[1] * g.l; z += g.n[2] * g.l; } const l = hypot(x, y, z) || 1; N = [x / l, y / l, z / l]; }
        const C = v.c ? [col[0] * v.c[0], col[1] * v.c[1], col[2] * v.c[2]] : col, E = v.o ||= []; let q = -1; for (const e of E) if (e.s === f.s && abs(e.n[0] - N[0]) + abs(e.n[1] - N[1]) + abs(e.n[2] - N[2]) < 0.02 && abs(e.c[0] - C[0]) + abs(e.c[1] - C[1]) + abs(e.c[2] - C[2]) < 1e-4) { q = e.q; break; }
        if (q < 0) { q = O.N++; E.push({ s: f.s, n: N, c: C, q }); O.p.push(v.x, v.y, v.z); O.n.push(N[0], N[1], N[2]); O.c.push(C[0], C[1], C[2]); O.u.push(v.u, v.v); const b = v.b || M.b; O.a.push(M.r * 255, M.m * 255, M.s * 255, M.k / 8 * 255); O.b.push(b[0] * 255, b[1] * 255, b[2] * 255, b[3] * 255); for (let e = 0; e < 4; e++) { O.i.push(v.w[e] ? v.w[e][0] : 0); O.w.push(v.w[e] ? v.w[e][1] : 0); } }
        O.x.push(q);
      }
    }
    for (const s in S) {
      const O = S[s], g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(O.p, 3)); g.setAttribute('normal', new F(O.n, 3)); g.setAttribute('color', new F(O.c, 3)); g.setAttribute('uv', new F(O.u, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(O.i, 4)); g.setAttribute('skinWeight', new F(O.w, 4));
      if (s !== 'glow') { g.setAttribute('aA', new THREE.Uint8BufferAttribute(O.a.map(v => clamp(v, 0, 255)), 4, true)); g.setAttribute('aB', new THREE.Uint8BufferAttribute(O.b.map(v => clamp(v, 0, 255)), 4, true)); } g.setIndex(O.N > 65535 ? new THREE.Uint32BufferAttribute(O.x, 1) : new THREE.Uint16BufferAttribute(O.x, 1));
      const m = new THREE.SkinnedMesh(g, mats[s] || MATS[s]); m.name = `${name}:${s}`; m.castShadow = s !== 'glow'; m.receiveShadow = s !== 'glow'; m.bind(sk, new THREE.Matrix4());
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H * 0.5, 0), H * 0.95); m.boundingBox = new THREE.Box3(new THREE.Vector3(-H, 0, -H), new THREE.Vector3(H, H * 1.2, H)); this.root.add(m); this.meshes[s] = m;
    }
    this.F = null;
  }
  dispose() { for (const s in this.meshes) this.meshes[s].geometry.dispose(); this.skeleton.dispose(); }
}

// ------------------------------------------------------------------ sculpting: distance fields of blended ellipsoids and capsules
// ell(centre, radii, k), cap(from, to, r0, r1, k); k: how softly it melts into what came before; cut(...) carves instead. x is mirrored (|x|).
const ell = (c, r, k = 0.02) => ({ t: 0, a: c, r, k, s: 1 }), cap = (a, b, r0, r1 = r0, k = 0.02) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return { t: 1, a, d, l: d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, r0, r1, k, s: 1 }; }, cut = p => ({ ...p, s: -1 });
function field(P, mirror = true) {
  const n = P.length; return (x, y, z) => {
    if (mirror && x < 0) x = -x; let D = 1e3;
    for (let i = 0; i < n; i++) {
      const p = P[i], a = p.a, dx = x - a[0], dy = y - a[1], dz = z - a[2]; let d;
      if (p.t === 0) { const r = p.r, qx = dx / r[0], qy = dy / r[1], qz = dz / r[2], k0 = sqrt(qx * qx + qy * qy + qz * qz), gx = qx / r[0], gy = qy / r[1], gz = qz / r[2]; d = k0 < 1e-5 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / sqrt(gx * gx + gy * gy + gz * gz); }
      else { const h = clamp((dx * p.d[0] + dy * p.d[1] + dz * p.d[2]) / p.l); d = sqrt((dx - p.d[0] * h) ** 2 + (dy - p.d[1] * h) ** 2 + (dz - p.d[2] * h) ** 2) - p.r0 - (p.r1 - p.r0) * h; }
      const k = p.k; if (p.s > 0) { if (d - D >= k) continue; if (D - d >= k) { D = d; continue; } const h = 0.5 + 0.5 * (D - d) / k; D = mix(D, d, h) - k * h * (1 - h); }
      else { d = -d; if (D - d >= k) continue; if (d - D >= k) { D = d; continue; } const h = 0.5 - 0.5 * (D - d) / k; D = mix(D, d, h) + k * h * (1 - h); }
    }
    return D;
  };
}
const grad = (f, x, y, z, e = 0.0012) => { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; };
// distance from o along d at which the surface (grown by `off`) is met, coming from r1 outside inwards; never less than r0
function hit(f, ox, oy, oz, dx, dy, dz, r1, off = 0, r0 = 0.004) { let t = r1; for (let i = 0; i < 26; i++) { const e = f(ox + dx * t, oy + dy * t, oz + dz * t) - off; if (e < 0.0002) break; t -= max(0.0003, e * 0.82); if (t < r0) return r0; } return t; }

// ------------------------------------------------------------------ the human skeleton
// Reference figure 1.68 m tall; T(y) maps a reference height above the hips to this figure, u scales thickness.
function humanRig(d, seed) {
  const R = new Rig(seed), H = d.H, u = H / 1.68, lk = d.leg || 1;
  const hj = 0.88 * u * lk, kn = 0.475 * u * lk, an = 0.085 * u, hipsY = hj + 0.04 * u, tk = (H - hipsY) / (1.68 - 0.92);
  const T = y => hipsY + (y - 0.92) * tk, sx = (d.sh || 0.17) * u, hx = (d.hip || 0.085) * u, ak = (d.arm || 1) * u, sy = T(1.365), hs = (d.head || 1) * u, nz = (d.neckZ || 0) * u, hc = [0, T(1.45) + 0.115 * hs, nz + 0.012 * u];
  R.bone('hips', null, 0, hipsY, 0); R.bone('spine', 'hips', 0, T(1.02), 0); R.bone('chest', 'spine', 0, T(1.17), 0); R.bone('head', 'chest', 0, T(1.45), nz);
  const lod = !!d.lod, hd = [1, 1, 1.02].map((v, i) => v * hs * (d.hk ? d.hk[i] : 1)); // canonical head to this one, per axis
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    R.bone('arm' + s, 'chest', sx * k, sy, 0); R.bone('fore' + s, 'arm' + s, sx * k, sy - 0.275 * ak, 0); R.bone('hand' + s, 'fore' + s, sx * k, sy - 0.52 * ak, 0);
    R.bone('leg' + s, 'hips', hx * k, hj, 0); R.bone('shin' + s, 'leg' + s, hx * k, kn, 0); R.bone('foot' + s, 'shin' + s, hx * k, an, 0);
    if (!lod && !d.beast) { const e = EYE.map((v, i) => hc[i] + v * hd[i] * (i ? 1 : k)); R.bone('lid' + s, 'head', ...e); R.bone('eye' + s, 'head', ...e); }
    if (!lod) { const q = u * (d.hand || 1), P = (y, z, x = 0) => [sx * k + x * k * q, sy - 0.52 * ak + y * q, z * q]; R.bone('fa' + s, 'hand' + s, ...P(-0.094, 0.018)); R.bone('ga' + s, 'fa' + s, ...P(-0.134, 0.018)); R.bone('fb' + s, 'hand' + s, ...P(-0.089, -0.02)); R.bone('gb' + s, 'fb' + s, ...P(-0.124, -0.02)); R.bone('th' + s, 'hand' + s, ...P(-0.03, 0.034, -0.004)); }
  }
  if (!lod && !d.beast) R.bone('jaw', 'head', 0, hc[1] - 0.012 * hd[1], hc[2] - 0.006 * hd[2]);
  return Object.assign(R, { H, u, T, hipsY, hj, kn, an, sx, hx, sy, ak, hs, hc, hd, d, isLod: lod, cloth: null, chains: [], human: !lod && !d.beast, hq: u * (d.hand || 1) });
}
const EYE = [0.0315, 0.002, 0.0655], ER = 0.012;
// panels of cloth hanging from the hips: n bones round the waist, one or two levels
function addCloth(R, o) {
  const c = R.cloth = { n: o.n || 6, ph: o.ph ?? 0.5, lv: o.y1 ? 2 : 1, y0: o.y0, y1: o.y1, yb: o.yb, r0: o.r0, flare: o.flare ?? 0.12, legR: (o.legR ?? 0.06) * R.u, open: !!o.open, stiff: o.stiff || 90, back: o.back || 0, P: [], light: o.light ?? 1 };
  for (let i = 0; i < c.n; i++) {
    const th = TAU * (i + c.ph) / c.n, ux = sin(th), uz = cos(th), rx = c.r0 * 0.75;
    R.bone('k' + i, 'hips', ux * rx, c.y0, uz * rx);
    if (c.lv === 2) { const r2 = rx + (c.y0 - c.y1) * Math.tan(c.flare); R.bone('j' + i, 'k' + i, ux * r2, c.y1, uz * r2); }
    c.P.push({ ux, uz, rx, a: 0, va: 0, a2: 0, v2: 0, s: 0, vs: 0, b: R.b['k' + i], b2: R.b['j' + i], ax: new THREE.Vector3(-uz, 0, ux) });
  }
  // weights for a cloth vertex at angle th; lev 0: waist, 1: first panel, 1.5: at the second hinge, 2: second panel
  c.w = lev => th => {
    if (lev <= 0) return [[R.id.hips, 1]]; const top = min(1, lev);
    let f = th / TAU * c.n - c.ph; if (c.open) f = clamp(f, 0, c.n - 1);
    const i = floor(f), t0 = f - i, t = t0 * t0 * (3 - 2 * t0), i0 = ((i % c.n) + c.n) % c.n, i1 = (i0 + 1) % c.n, out = [], l2 = c.lv === 2 ? clamp(lev - 1) : 0;
    const put = (p, w) => { if (w > 0.001) out.push([R.id[p + i0], (1 - t) * w], [R.id[p + i1], t * w]); };
    put('k', (1 - l2) * top); put('j', l2 * top); if (top < 1) out.push([R.id.hips, 1 - top]); let r = out.filter(e => e[1] > 0.001); if (r.length > 4) r = r.sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const e of r) s += e[1]; for (const e of r) e[1] /= s; return r;
  };
  return c;
}
// a hanging or trailing chain of bones with springs: hair, tail, plume, keys
function addChain(R, name, parent, pts, o) {
  const ch = { b: [], a: [], o };
  pts.forEach((p, i) => { ch.b.push(R.bone(name + i, i ? name + (i - 1) : parent, ...p)); ch.a.push({ x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0 }); });
  R.chains.push(ch); return ch;
}
const side = s => s > 0 ? 'L' : 'R';

// ------------------------------------------------------------------ the head
// Sculpted in head units (metres of a head 23.7 cm tall, origin between the ears a little above the eyes), then stretched to the person.
// o: skin, iris, jaw, chin, cheek, gaunt, nose (size), hook, bridge, wing, brow, lips, fat, fem, age, stubble, browK (how dark), blood, cloud, sleepy
function headPrims(o) {
  const jw = o.jaw ?? 1, N = o.nose ?? 1, g = o.gaunt ?? 0, fat = o.fat ?? 0, age = o.age ?? 0, br = o.brow ?? 1, fem = o.fem ? 1 : 0, lip = o.lips ?? 1, ch = o.chin ?? 1, ck = o.cheek ?? 1, wn = o.wing ?? 1, hk = o.hook ?? 0, NK = o.neck ?? (fem ? 0.041 : 0.048);
  return [
    ell([0, 0.034, -0.014], [0.0745, 0.084, 0.093]), ell([0, 0.047, 0.03], [0.058, 0.052, 0.052 + 0.002 * fem], 0.03), ell([0, -0.03, 0.018], [0.0545 + 0.005 * fat, 0.07, 0.059], 0.03),
    cap([0.052 * jw, -0.052, -0.002], [0.0145 * jw * ch, -0.099, 0.056], 0.0135, 0.0135, 0.024), cap([0.060 * mix(1, jw, 0.5), -0.008, -0.012], [0.0535 * jw, -0.054, -0.003], 0.0115, 0.0125, 0.022), ell([0, -0.101, 0.0675 + 0.004 * (ch - 1)], [0.018 * ch, 0.0135, 0.0145], 0.016),
    cap([0.030, -0.021, 0.0625], [0.0605, -0.0085, 0.018], 0.0095 * ck, 0.0065, 0.022), ell([0.034, -0.045, 0.053], [0.018 + 0.006 * fat, 0.023 + 0.004 * fat, 0.0165 + 0.004 * fat - 0.0045 * g], 0.022),
    cap([0.010, 0.0205, 0.0745], [0.047, 0.0205, 0.0545], 0.0085 * br, 0.0075 * mix(1, br, 0.5), 0.016), ell([0, -0.06, 0.058], [0.027, 0.026, 0.0265], 0.018),
    ...(g > 0 ? [cut(ell([0.052, -0.048, 0.056], [0.014, 0.022, 0.012 * g + 0.004], 0.02))] : []), ...(fat > 0.3 ? [ell([0.02, -0.1, 0.03], [0.034, 0.016 + 0.006 * fat, 0.034], 0.025), ell([0.05, -0.074, 0.03], [0.014, 0.02, 0.022], 0.022)] : []), ...(age > 0.5 ? [ell([0.036, -0.079, 0.044], [0.011, 0.013, 0.013], 0.014)] : []),
    cut(ell([0.0325, 0.0025, 0.0885], [0.0175, 0.0118, 0.0175], 0.013)), cut(ell([0.0835, 0.02, 0.043], [0.0115, 0.028, 0.025], 0.022)), ell([EYE[0], EYE[1], EYE[2]], [ER + 0.0014, ER + 0.0012, ER + 0.0012], 0.0045),
    cap([0, 0.0125, 0.0772 + 0.002 * hk], [0, -0.028, 0.0945 + 0.005 * (N - 1)], 0.0055 * mix(1, N, 0.4), 0.0068 * mix(1, N, 0.6), 0.012), ...(hk ? [ell([0, -0.008, 0.086 + 0.0035 * hk], [0.0052, 0.011, 0.0068], 0.008)] : []),
    ell([0, -0.0315 - 0.0025 * hk, 0.0975 + 0.007 * (N - 1)], [0.0084 * N, 0.0074 * N, 0.0092], 0.0075), ell([0.0112 * wn, -0.0355, 0.0888], [0.0064 * wn, 0.0066, 0.0102], 0.0055), cap([0, -0.0385, 0.096], [0, -0.0415, 0.0845], 0.0034, 0.0034, 0.005), cut(ell([0.0064, -0.0432, 0.0935], [0.0034, 0.0034, 0.0058], 0.003)),
    cap([0.003, -0.0622, 0.0842], [0.0215, -0.0661, 0.0722], 0.0042 * lip, 0.0022, 0.0055), cap([0, -0.0718, 0.0822], [0.018, -0.0692, 0.0722], 0.0054 * lip, 0.0028, 0.0055), cut(cap([0, -0.0667, 0.0905], [0.0245, -0.0677, 0.0775], 0.0013, 0.0013, 0.0035)), cut(cap([0, -0.048, 0.0897], [0, -0.0575, 0.0905], 0.0024, 0.0024, 0.0045)), cut(ell([0, -0.0835, 0.0855], [0.019, 0.0048, 0.0062], 0.009)),
    ...(age > 0.2 ? [cut(cap([0.0178, -0.037, 0.0885], [0.0295, -0.0625, 0.0755], 0.0016 + 0.0016 * age, 0.0012, 0.007))] : []),
    cap([0, -0.05, -0.022], [0, -0.215, -0.03], NK, NK * 1.1, 0.02), cap([0.054, -0.036, -0.014], [0.013, -0.19, 0.024], 0.0095, 0.0085, 0.016), cap([0.014, -0.115, -0.05], [0.062, -0.212, -0.045], 0.019, 0.026, 0.03), ...(fem ? [] : [ell([0, -0.137, 0.0265 + 0.003 * g], [0.0105, 0.0155, 0.0125], 0.012)]), ...(age > 0.6 ? [cap([0.011, -0.108, 0.035], [0.008, -0.18, 0.024], 0.0035, 0.003, 0.012)] : []),
  ];
}
function head(R, o) {
  const lod = R.isLod, f = R.hf = field(headPrims(o)), [cx, cy, cz] = R.hc, [kx, ky, kz] = R.hd, skin = rgb(o.skin), hb = R.id.head, fSlot = R.surf('face', { r: o.rough ?? 0.54, b: [o.age ?? 0.03, o.stubble ?? 0, o.browK ?? 1, o.blood ?? 0.5] }), sSlot = R.skinSlot = R.surf('skin', { r: (o.rough ?? 0.47) + 0.04, b: [0.1 + 0.5 * (o.age ?? 0), 0, 0, 0] });
  R.P = (x, y, z) => [cx + x * kx, cy + y * ky, cz + z * kz]; R.skinC = o.skin; const J = R.id.jaw;
  const W = wm => wm > 0.004 && J !== undefined ? (wm > 0.996 ? [[J, 1]] : [[hb, 1 - wm], [J, wm]]) : [[hb, 1]];
  const V = (x, y, z, w, tuck = 0) => { const n = grad(f, x, y, z), a = clamp(f(x + n[0] * 0.013, y + n[1] * 0.013, z + n[2] * 0.013) / 0.013), b = clamp(f(x + n[0] * 0.03, y + n[1] * 0.03, z + n[2] * 0.03) / 0.03), q = mix(0.5, 1, a * 0.6 + b * 0.4), p = R.P(x, y, z), nn = [n[0] / kx, n[1] / ky, n[2] / kz], l = hypot(...nn); return { x: p[0], y: p[1], z: p[2], w, u: clamp(0.085 * atan2(x, max(z, -0.2)), -0.134, 0.134), v: y, n: nn.map(v => v / l), c: [mix(q, 1, 0.25), q * mix(q, 1, 0.75), q * mix(q, 1, 0.7)], fix: 1 }; };
  const inEye = (x, y) => hypot((abs(x) - EYE[0]) / (abs(x) < EYE[0] ? 0.0168 : 0.0205), (y - EYE[1]) / 0.0152);
  // rows of rays: [origin height, origin depth, elevation]
  const top = lod ? [84, 55, 30, 12] : [86, 72, 58, 44, 32, 21, 10], ys = lod ? [0.034, 0.021, 0.009, -0.003, -0.015, -0.026, -0.035, -0.043, -0.052, -0.06] : [0.034, 0.0275, 0.021, 0.0145, 0.008, 0.001, -0.006, -0.013, -0.02, -0.0265, -0.032, -0.0365, -0.041, -0.0455, -0.05, -0.0545, -0.0585, -0.0618, -0.0645], y2 = lod ? [-0.0725, -0.082, -0.093, -0.103] : [-0.0688, -0.0718, -0.0755, -0.0795, -0.084, -0.0895, -0.0955, -0.1015, -0.107], und = lod ? [-40] : [-15, -29, -46];
  const N = lod ? 24 : 38, a0 = lod ? 0.5 : 0.52, th = Array.from({ length: N }, (_, j) => { const s = j / N * 2 - 1; return PI * (a0 * s + (1 - a0) * s * s * s); }), lipW = 0.0268;
  const ray = (oy, oz, el, t) => { const e = el * PI / 180, dx = sin(t) * cos(e), dy = sin(e), dz = cos(t) * cos(e), r0 = hit(f, 0, oy, oz, dx, dy, dz, 0.16, 0, 0.01), r = r0 > 0.159 || (el < 0 && cos(t) < 0.1) ? 0.02 : el < -45 ? r0 * 0.78 : r0; let x = dx * r, y = oy + dy * r, z = oz + dz * r; if (z > 0.02 && R.human) { const q = inEye(x, y); if (q < 1.12) { const k = 0.0015 * smooth(1.12, 1.0, q) + 0.006 * smooth(1.0, 0.75, q); x -= dx * k; z -= dz * k; } } return [x, y, z]; };
  const jawW = (x, y, z, part) => { const b = smooth(-0.026, -0.107, y) * smooth(-0.012, 0.035, z), k = smooth(0.002, lipW, abs(x)); return part ? 1 - (1 - b) * k : b * k; };
  const row = (oy, oz, el, part, back = 0) => th.map(t => { const [x, y, z] = ray(oy, oz, el, t), q = V(x, y, z, W(part === undefined ? 0 : (abs(x) < lipW && z > 0 && y > -0.1 ? jawW(x, y, z, part) : smooth(-0.026, -0.107, y) * smooth(-0.012, 0.035, z)))); if (back && abs(x) < lipW * 1.1 && z > 0.03) { const k = back * (1 - smooth(lipW * 0.8, lipW * 1.1, abs(x))); q.z -= k * kz; q.y += (part ? -0.35 : 0.35) * k * ky; q.c = [0.35, 0.16, 0.15]; } return q; });
  const up = [...top.map(e => row(0.034, -0.006, e)), ...ys.map(y => row(y, 0, 0, 0))], dn = [...y2.map(y => row(y, 0, 0, 1)), ...und.map(e => row(-0.094, 0.004, e, 1))], mk = (part, back) => row(-0.0667, 0, 0, part, back);
  if (R.human) { up.push(mk(0, 0), mk(0, 0.007)); dn.unshift(mk(1, 0.007), mk(1, 0)); } else { const m = mk(0, 0); up.push(m); dn.unshift(m); }
  const cc = () => skin, opt = { uv: true, closed: true, ref: R.P(0, 0, 0) }; R.skin(fSlot, up, up.map(() => ({ c: cc })), { ...opt, capA: true }); R.skin(fSlot, dn, dn.map(() => ({ c: cc })), opt);
  // neck, down into the collar
  { const nr = lod ? 4 : 9, nn = lod ? 9 : 20, rows = []; for (let i = 0; i <= nr; i++) { const y = mix(-0.065, -0.205, i / nr), z0 = -0.02 - 0.006 * i / nr; rows.push(Array.from({ length: nn }, (_, j) => { const t = TAU * j / nn, r = hit(f, 0, y, z0, sin(t), 0, cos(t), 0.15, -0.0006, 0.01), q = V(sin(t) * r, y, z0 + cos(t) * r, [[hb, 1 - 0.96 * smooth(-0.085, -0.19, y)], [R.id.chest, 0.04 + 0.96 * smooth(-0.085, -0.19, y)]]); q.fix = 0; return q; })); } R.skin(sSlot, rows, rows.map(() => ({ c: skin }))); }
  for (const s of [1, -1]) {
    const S = side(s);
    if (o.ears !== false) { // ear: an oval dish with a rolled rim, tilted back and out
      const x0 = hit(f, 0, -0.01, -0.012, s, 0, 0, 0.12) - 0.002, n = lod ? 8 : 13, L = lod ? [[0.75, -0.004], [1, 0.012], [0.72, 0.009], [0.1, 0.003]] : [[0.7, -0.006], [0.94, 0.004], [1.02, 0.0105], [0.99, 0.0142], [0.88, 0.0138], [0.78, 0.0098], [0.62, 0.0112], [0.47, 0.0095], [0.34, 0.003], [0.1, 0.001]], ek = o.ear ?? 0.94;
      const rows = L.map(([k, h], i) => Array.from({ length: n }, (_, j) => { const a = TAU * j / n, sa = sin(a), ca = cos(a), dy = sa * 0.0305 * k * (sa < 0 ? 0.96 : 1), dz = -ca * (0.0165 + 0.0045 * sa) * k * (i > 5 && ca < 0 ? 0.8 : 1) - 0.16 * dy, hh = h * (ca < -0.55 ? mix(1, 0.35, smooth(-0.55, -0.95, ca)) : 1), p = R.P(s * (x0 + hh * ek + 0.0065 * smooth(0.012, -0.02, dz) * k), -0.0095 + dy * ek, -0.0135 + dz * ek), q = R.v(...p, 'head'), d = [0.6, 0.85, 1, 1.04, 0.95, 0.68, 0.86, 0.66, 0.42, 0.26][lod ? i * 3 : i]; q.c = [mix(d, 1, 0.3) * 1.04, d * 0.93, d * 0.9]; return q; }));
      R.skin(sSlot, rows, rows.map(() => ({ c: skin })), { capB: true, crease: 0.95, ref: R.P(s * 0.05, -0.0095, -0.0135) });
    }
    if (!R.human) { // people of the crowd: a painted eye on the lid mound
      const e = (x, y) => { const p = [s * x, y, hitZ(f, x, y) + 0.0006]; return p; }, ring = Array.from({ length: 8 }, (_, j) => { const a = TAU * j / 8; return e(EYE[0] + 0.0128 * cos(a), EYE[1] - 0.0003 + (sin(a) > 0 ? 0.0052 : 0.0042) * sin(a)); }), c = e(EYE[0], EYE[1]), mkv = p => { const q = R.v(...R.P(...p), 'head'); q.u = (abs(p[0]) - EYE[0]) / 0.0115 * s; q.v = (p[1] - EYE[1]) / 0.0115; return q; }, vs = ring.map(mkv), cv = mkv(c), P = PATCH++; cv.v += 1e-5; for (let j = 0; j < 8; j++) R.tri('eye', vs[j], vs[(j + 1) % 8], cv, o.iris ?? 0x4a2c18, R.P(0, 0, 0), P, 1); continue;
    }
    // the ball, and lids whose edge is a clean almond; the upper lid hangs on its own bone and can close
    { const rows = [0.02, 0.25, 0.5, 0.75, 0.93, 1.0].map(k => Array.from({ length: 12 }, (_, j) => { const a = TAU * j / 12, x = cos(a) * k, y = sin(a) * k, z = sqrt(max(0, 1 - k * k)) + 0.06 * max(0, 1 - (k / 0.5) ** 2), p = R.P(s * EYE[0] + x * ER, EYE[1] + y * ER, EYE[2] + z * ER), q = R.v(...p, 'eye' + S); q.u = x; q.v = y; return q; })); R.skin(R.surf('eye', { b: [o.cloud ?? 0, 0, 0, 0] }), rows, rows.map(() => ({ c: o.iris ?? 0x4a2c18 })), { uv: true, capA: true, crease: 1, ref: R.P(s * EYE[0], EYE[1], EYE[2]) }); }
    const n = 20, sl = o.sleepy ?? 0, lid = R.id['lid' + S], K = [[0, 0], [0.02, 1], [0.22, 1], [0.42, 1], [0.74, 1], [1.16, 1]], up1 = (0.0053 - 0.0028 * sl) * (o.open ?? 1), lo1 = 0.0040 - 0.0008 * sl;
    const edge = a => { const c = cos(a), y = sin(a); return [EYE[0] + 0.0134 * c + 0.0006, EYE[1] + (y > 0 ? up1 * pow(y, 0.85) * (1 + 0.12 * -c) : -lo1 * pow(-y, 0.9)) + 0.0012 * c]; };
    const rows = K.map(([k, out], i) => Array.from({ length: n }, (_, j) => {
      const a = TAU * j / n, [ex, ey] = edge(a), bx = EYE[0] + (cos(a) < 0 ? 0.0165 : 0.0202) * cos(a), by = EYE[1] + 0.0149 * sin(a), x = mix(ex, bx, k), y = mix(ey, by, k), u = sin(a) > 0 ? 1 : 0; let z = hitZ(f, x, y); const crs = u * bump(k, 0.33, 0.12) * smooth(0.15, 0.6, sin(a)); z -= 0.0014 * crs; const ball = EYE[2] + sqrt(max(0, ER * ER - (x - EYE[0]) ** 2 - (y - EYE[1]) ** 2)); if (i < 4) z = max(z, ball + 0.0009 * (1 - k)); if (!out) z -= 0.0026;
      const wl = u * smooth(0, 0.35, sin(a)) * [1, 1, 0.92, 0.6, 0.2, 0][i], q = V(x, y, z, wl > 0.01 ? [[hb, 1 - wl], [lid, wl]] : [[hb, 1]]); if (s < 0) { q.x = 2 * cx - q.x; q.n = [-q.n[0], q.n[1], q.n[2]]; q.u = -q.u; }
      if (i < 4) { q.n = null; } const d = (i === 0 ? 0.3 : i === 1 ? (u ? 0.34 : 0.72) : 1) * (1 - 0.3 * crs); q.c = i < 2 ? [d * 1.02, d * 0.82, d * 0.8] : q.c.map(v => v * d); return q; }));
    R.skin(fSlot, rows, rows.map(() => ({ c: skin })), { uv: true, ref: R.P(s * EYE[0] * 0.9, EYE[1], EYE[2] - 0.01), crease: 1 });
    { const L = o.lash ?? (o.fem ? 1 : 0.6), A = [], B = []; for (let j = 0; j <= 9; j++) { const a = PI * (0.03 + 0.9 * j / 9), [ex, ey] = edge(a), z = max(hitZ(f, ex, ey), EYE[2] + sqrt(max(0, ER * ER - (ex - EYE[0]) ** 2 - (ey - EYE[1]) ** 2))) + 0.0008, l = 0.0062 * L * (0.55 + 0.45 * sin(a)), mk = (x, y, z) => { const q = R.v(...R.P(s * x, y, z), 'lid' + S); q.u = j * 0.04; return q; }, p = mk(ex, ey + 0.0004, z), t = mk(ex + 0.35 * l * cos(a), ey + 0.12 * l, z + l * 0.8); p.b = [0.12, 0, 0, 0]; t.b = [0.75, 0, 0, 0]; p.v = 0.1; t.v = 0.75; A.push(p); B.push(t); } R.skin('hair', [A, B], [{ c: o.lashC ?? 0x0c0808 }, {}], { closed: false, uv: true }); }
  }
  if (R.human) { // behind the lips
    const q = (y, z, b, c, d = 0.022, sl = sSlot) => { const row = (yy, zz) => Array.from({ length: 7 }, (_, j) => { const x = (j / 3 - 1) * d, v = R.v(...R.P(x, yy, zz - 13 * x * x), b); v.c = [1, 1, 1]; return v; }); R.skin(sl, [row(y[0], z), row(y[1], z - (y[2] || 0))], [{ c }, {}], { closed: false, ref: R.P(0, y[0], 0) }); };
    q([-0.053, -0.081], 0.0715, 'head', 0x1a0707, 0.0205); q([-0.0585, -0.0668, 0.0005], 0.0792, 'head', o.teeth ?? 0xcfc4ae, 0.019, 'bone'); q([-0.0762, -0.0692, 0.0005], 0.0778, 'jaw', o.teeth ?? 0xc4b89f, 0.017, 'bone');
  }
}
const hitZ = (f, x, y) => hit(f, x, y, 0, 0, 0, 1, 0.14, 0, 0.0);

// ------------------------------------------------------------------ hair: an opaque underlayer close to the scalp, then combed locks with soft ends
// bot(th): hairline as a height in head units; lift(th, v): distance off the scalp
function scalp(R, c, bot, lift, o = {}) {
  const n = o.n || (R.isLod ? 14 : 30), K = o.k || (R.isLod ? 4 : 8), rows = []; for (let i = 0; i <= K + 1; i++) rows.push(Array.from({ length: n }, (_, j) => { const t = TAU * j / n, v = min(1, i / K), b = bot(t), e = mix(PI / 2 - 0.02, 0, v), y0 = 0.03, yy = b < y0 ? mix(y0, b, smooth(0.35, 1, v)) : y0 + (b - y0) * smooth(0.6, 1, v), el = b > y0 ? e * 0.75 + 0.05 : e, r = hit(R.hf, 0, yy, -0.01, sin(t) * cos(el), sin(el), cos(t) * cos(el), 0.16, i > K ? -0.002 : lift(t, v), 0.01), q = R.v(...R.P(sin(t) * cos(el) * r, yy + sin(el) * r, -0.01 + cos(t) * cos(el) * r), o.bw || 'head'); q.u = j / n * 0.5; q.v = v * 0.4; return q; }));
  R.skin(o.slot || 'fur', rows, rows.map(() => ({ c })), { capA: true, crease: 1, uv: !o.slot || o.slot === 'fur' }); return rows;
}
// a hairline that leaves the ears free: heights over the forehead, temples (sideburns), and nape
const hairline = (front, temple, nape, o = {}) => th => { const a = abs(atan2(sin(th), cos(th))) * 180 / PI, w = o.wide ?? 42; return a < w ? front - (o.peak ?? 0.004) * bump(a, 0, 10) + (o.recede ?? 0.006) * bump(a, 30, 12) : a < 76 ? mix(front, temple, smooth(w, 66, a)) : a < 86 ? mix(temple, 0.02, smooth(76, 85, a)) : a < 112 ? 0.02 : mix(0.02, nape, smooth(112, 132, a)); };
// one lock of hair through world points; w: half width; cut from root to tip
function lock(R, pts, w, c, o = {}) {
  const n = pts.length, C = o.cen || R.P(0, 0.02, -0.01), rnd = R.rnd(), st = pts.map((p, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    let nx = p[0] - C[0], ny = p[1] - C[1], nz = p[2] - C[2]; if (o.nn) [nx, ny, nz] = o.nn(p, i); const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const ax = ty * nz - tz * ny, ay = tz * nx - tx * nz, az = tx * ny - ty * nx, t = i / (n - 1), k = w * (o.wf ? o.wf(t) : mix(0.75, 1, sin(PI * min(1, t * 1.3))) * (1 - 0.35 * t));
    return { p, a: [ax * k, ay * k, az * k], nn: [nx, ny, nz], bow: (o.bow ?? 0.35) * k, bw: o.bw ? (typeof o.bw === 'function' ? o.bw(t, p) : o.bw) : 'head' }; });
  const nx = o.nx ?? 1, rr = R.ribbon('hair', st, { nx, c, uvs: [rnd, w * 14, 0.02, 0.96], ref: C }); rr.forEach((r, i) => { const t = i / (n - 1), q = mix(o.c0 ?? 0.03, o.c1 ?? 0.72, pow(t, o.cp ?? 2)); for (const v of r) { v.b = [q, 0, 0, 0]; v.c = [1, 1, 1].map(() => mix(0.55, 1.05, smooth(0, 0.4, t)) * (o.sh ?? 1)); v.n = null; } });
}
// combs a lock over the head: starts at angle th and elevation el (degrees from the skull's centre), follows flow(p, t) -> [x, y, z], hugging the scalp with lift(t)
function comb(R, th, el, len, segs, flow, lift, w, c, o = {}) {
  const e = el * PI / 180, O = [0, 0.03, -0.01], proj = (d, l) => { const r = hit(R.hf, ...O, ...d, 0.17, l, 0.01); return [O[0] + d[0] * r, O[1] + d[1] * r, O[2] + d[2] * r]; }; let d = [sin(th) * cos(e), sin(e), cos(th) * cos(e)], p = proj(d, lift(0)), pts = [p]; const st = len / segs; let free = false, v = null;
  for (let i = 1; i <= segs; i++) { const t = i / segs, g = flow(p, t), l = hypot(...g) || 1; let q = [p[0] + g[0] / l * st, p[1] + g[1] / l * st, p[2] + g[2] / l * st]; if (!free && (o.free === undefined || q[1] > o.free)) { const dd = [q[0] - O[0], q[1] - O[1], q[2] - O[2]], m = hypot(...dd); const r = proj(dd.map(x => x / m), lift(t)); q = o.loose ? [mix(r[0], q[0], o.loose), mix(r[1], q[1], o.loose), mix(r[2], q[2], o.loose)] : r; } else free = true; pts.push(q); p = q; }
  lock(R, pts.map(q => R.P(...q)), w, c, o);
}
const hairTone = (R, c, k = 0.25) => tint(scale(c, 1 + (R.rnd() - 0.5) * k * 2), 0.0);
// a beard: locks that grow down and out from the jaw; den: how many, L: length in metres
function beard(R, c, L, o = {}) {
  const f = R.hf, J = R.id.jaw === undefined ? 'head' : 'jaw', n = o.n || 46; for (let i = 0; i < n; i++) {
    const row = i % 4, a = ((i + 0.5) / n * 2 - 1) * (o.wide ?? 1.25), y = [-0.079, -0.09, -0.101, -0.108][row] + smooth(0.45, 1.2, abs(a)) * (o.side ?? 0.045) + R.rnd() * 0.005, r = hit(f, 0, y, 0, sin(a), 0, cos(a), 0.15, -0.001), p0 = [sin(a) * r, y, cos(a) * r], l = L * (0.8 + R.rnd() * 0.4) * (1 - 0.45 * smooth(0.4, 1.3, abs(a))) * (o.lf ? o.lf(a, row) : 1), nn = [sin(a) * 0.6, -0.8, cos(a) * 0.75], pts = [0, 0.4, 0.75, 1].map(t => [p0[0] * (1 - (o.pt ?? 0.35) * t * l / 0.05) + nn[0] * l * 0.45 * sin(t * 1.9), p0[1] - l * t * (0.75 + 0.25 * t), p0[2] + nn[2] * l * 0.4 * sin(t * 2)]); lock(R, pts.map(q => R.P(...q)), (o.w ?? 0.011) * R.hs, hairTone(R, c), { bw: a > 1 || a < -1 ? { head: 0.6, [J]: 0.4 } : J, c1: 0.7, cp: 1.6, cen: R.P(0, y, 0), nx: 1 }); }
  if (o.must !== 0) for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const x0 = 0.002 + i * 0.0032, y0 = -0.0515 - i * 0.0004 - R.rnd() * 0.002, l = (o.must ?? 0.022) * (0.9 + R.rnd() * 0.3), P = t => { const x = x0 + l * t * (0.45 + 0.09 * i), y = y0 - 0.011 * t - l * 0.55 * t * t * (0.6 + 0.08 * i), z = hitZ(f, min(x, 0.05), max(y, -0.062)); return R.P(s * x, y, z + 0.003 + 0.002 * sin(t * 3)); }; lock(R, [0, 0.35, 0.7, 1].map(P), 0.0058 * R.hs, hairTone(R, c), { bw: 'head', c1: 0.7, cen: R.P(0, -0.055, 0.02), nx: 1 }); }
}

// ------------------------------------------------------------------ hands
// Local frame: fingers down -Y, thumb to +Z, the palm faces the body. curl: bends the fingers in the model itself (crowd figures have no finger bones)
const FING = [[0.0305, -0.091, 0.071, 0.0086, 'a'], [0.0095, -0.097, 0.079, 0.0089, 'a'], [-0.0115, -0.093, 0.073, 0.0084, 'b'], [-0.0305, -0.0845, 0.057, 0.0073, 'b']];
function hand(R, s, o = {}) {
  const S = side(s), lod = R.isLod, [hx, hy, hz] = R.at['hand' + S], q = R.hq, thin = o.thin ?? 1, c = o.c ?? R.skinC, sl = o.slot || R.skinSlot, long = o.long ?? 1, H = 'hand' + S, curl = o.curl ?? 0.3, knob = o.knob ?? 0;
  const pr = [ell([0, 0.01, 0], [0.0185, 0.04, 0.0265]), ell([0.001, -0.05, 0.0005], [0.0135 * thin, 0.05, 0.0405], 0.018), ell([-0.009, -0.038, 0.027], [0.0125, 0.03, 0.0155], 0.014), ell([-0.008, -0.05, -0.027], [0.0105, 0.034, 0.013], 0.014), cap([-0.004, -0.02, 0.03], [-0.011, -0.055, 0.052], 0.0125, 0.0105, 0.012), ...FING.map(([z, y, , r]) => cap([0.004, -0.03, z * 0.6], [0.0015, y - 0.012, z], r * 0.8, r * 1.02 * thin, 0.009)), ...FING.map(([z, y, , r]) => ell([0.006, y + 0.004, z], [r * (0.75 + 0.25 * knob), r * 0.95, r * 0.72], 0.007))], f = field(pr, false);
  const L = (x, y, z) => [hx + s * x * q, hy + y * q, hz + z * q];
  const V = (x, y, z, w) => { const n = grad(f, x, y, z), a = mix(0.62, 1, clamp(f(x + n[0] * 0.01, y + n[1] * 0.01, z + n[2] * 0.01) / 0.01)), v = R.v(...L(x, y, z), w); v.n = [n[0] * s, n[1], n[2]]; v.c = [mix(a, 1, 0.3), a, a]; return v; };
  { const ys = lod ? [0.02, -0.02, -0.06, -0.096] : [0.03, 0.01, -0.008, -0.027, -0.048, -0.069, -0.085, -0.1], n = lod ? 7 : 14, rows = ys.map((y, i) => Array.from({ length: n }, (_, j) => { const t = TAU * (j + 0.5) / n, dx = cos(t) * 0.55, dz = sin(t), l = hypot(dx, dz), zc = 0.0, r = hit(f, 0, y, zc, dx / l, 0, dz / l, 0.085, 0, 0.004), w = y > 0.012 ? { ['fore' + S]: 0.65, [H]: 0.35 } : y > -0.004 ? { ['fore' + S]: 0.25, [H]: 0.75 } : H; return V(dx / l * r, y, zc + dz / l * r, w); })); R.skin(sl, rows, rows.map(() => ({ c })), { capB: true }); }
  const finger = (base, dir, len, r, b1, b2, cu, side2, thumb) => { // base in local units; bends about Z when there are no bones for it
    const st = lod ? [-0.08, 0.45, 0.88, 1] : [-0.12, 0.12, 0.38, 0.49, 0.6, 0.78, 0.93, 1.0], n = lod ? 4 : 6, rows = st.map(t => { const jb = 1 + (0.1 + 0.16 * knob) * bump(t, thumb ? 0.5 : 0.47, 0.07) + (0.05 + 0.1 * knob) * bump(t, 0.76, 0.05), rr = r * mix(1.06, 0.82, clamp(t)) * jb * thin * (t > 0.93 ? (t > 0.99 ? 0.38 : 0.8) : 1) * (t > 0.86 && t < 0.93 ? 0.97 : 1); let x = base[0] + dir[0] * len * t, y = base[1] + dir[1] * len * t, z = base[2] + dir[2] * len * t, an = 0;
      if (lod && t > 0) { const a = cu * (t > 0.45 ? 1.6 : 0.8); x = base[0] - sin(a) * len * t * 0.9; y = base[1] - cos(a) * len * t; an = a; }
      const wt = b2 ? (t < 0.0 ? { [H]: 0.7, [b1]: 0.3 } : t < 0.1 ? { [H]: 0.35, [b1]: 0.65 } : t < 0.42 ? b1 : t < 0.48 ? { [b1]: 0.6, [b2]: 0.4 } : t < 0.55 ? { [b1]: 0.35, [b2]: 0.65 } : b2) : b1 && t > 0 ? (t < 0.12 ? { [H]: 0.5, [b1]: 0.5 } : b1) : H;
      return Array.from({ length: n }, (_, j) => { const a = TAU * (j + 0.5) / n, cx = cos(a) * rr * (cos(a) < 0 ? 1.04 : 0.94), cz = sin(a) * rr, v = R.v(...L(x + cx * cos(an), y - cx * sin(an) * 0.6 + (thumb ? cz * 0.5 : 0), z + cz * (thumb ? 0.85 : 1)), wt), d = mix(1, 0.72, bump(t, 0.02, 0.1)) * (1 - 0.12 * knob * bump(t, 0.47, 0.06)); v.c = [mix(d, 1, 0.4) * (1 + 0.05 * bump(t, 1, 0.2)), d * (1 - 0.06 * bump(t, 1, 0.2)), d * (1 - 0.05 * bump(t, 1, 0.2))]; return v; }); });
    R.skin(sl, rows, rows.map(() => ({ c })), { capB: true, crease: 1 });
    if (!lod) { const w = thumb ? r * 0.62 : r * 0.6, na = tint(c, 0.35, 0xe8c8b8), P = (t, k) => { const v = R.v(...L(base[0] + dir[0] * len * t + r * 0.83 * thin * (1 - 0.3 * k * k) * (t > 0.96 ? 0.8 : 0.93), base[1] + dir[1] * len * t + (thumb ? k * w * 0.5 : 0), base[2] + dir[2] * len * t + k * w), b2 || b1); return v; }; R.skin(R.nail ||= R.surf('skin', { r: 0.28 }), [0.8, 0.87, 0.95, 1.01].map(t => [-1, 0, 1].map(k => P(t, k * (t < 0.82 || t > 1 ? 0.7 : 1)))), [{ c: na }, { c: na }, { c: tint(na, 0.4, 0xf0e4d8) }, {}], { closed: false, ref: L(base[0], base[1] + dir[1] * len * 0.9, base[2]) }); }
  };
  FING.forEach(([z, y, l, r, g], i) => finger([0.001, y, z], [0, -0.998, z * 0.9], l * long, r * mix(1, 0.93, long - 1), lod ? null : 'f' + g + S, lod ? null : 'g' + g + S, curl * (1 + i * 0.12), i));
  { const d = [-0.12, -0.86, 0.5], l = hypot(...d); finger([-0.0105, -0.052, 0.0495], d.map(v => v / l), 0.052 * mix(1, long, 0.6), 0.0099, lod ? null : 'th' + S, null, 0, 9, true); }
}

// ------------------------------------------------------------------ bodies: one field for trunk and arms, one for legs
// b: chest, waist, belly, hips, bust, muscle, fat (all about 1 or 0)
function body(R, b = {}) {
  const { u, T, sx, sy, hx, hj, kn, an, ak } = R, ch = (b.chest ?? 1) * sx / u / 0.17, wa = b.waist ?? 1, be = b.belly ?? 0, hp = b.hips ?? 1, bu = b.bust ?? 0, mu = b.muscle ?? 1, L = b.limb ?? 1, X = sx / u, Y = v => T(v) / u, HX = hx / u, HJ = hj / u, KN = kn / u, AN = an / u, SY = sy / u, EL = SY - 0.275 * ak / u, WR = SY - 0.52 * ak / u, st = b.stoop ?? 0;
  const trunk = [ell([0, Y(1.25), -0.004], [0.133 * ch, 0.165, 0.098 * mix(1, ch, 0.5)]), cap([0, Y(1.355), -0.012], [X - 0.03, Y(1.352), -0.012], 0.058, 0.046 * mix(1, L, 0.5), 0.045), cap([0.008, Y(1.46), -0.02], [X - 0.03, Y(1.392), -0.016], 0.034, 0.022 * mu, 0.05), ell([0, Y(1.08), 0], [0.113 * wa, 0.13, 0.084 * mix(1, wa, 0.7)], 0.05), ell([0, Y(0.955), -0.006], [0.142 * hp, 0.1, 0.098], 0.05), ell([0.06 * hp, Y(0.892), -0.052], [0.07 * hp, 0.078, 0.064 * hp], 0.035),
    bu ? ell([0.066, Y(1.245), 0.078], [0.05 * mix(0.8, 1, bu), 0.052, 0.042 * bu], 0.03) : ell([0.06, Y(1.285), 0.058], [0.064, 0.05, 0.026 * mu], 0.045), ell([0.07 * ch, Y(1.24), -0.055], [0.06, 0.1, 0.042 * mu], 0.035), ...(be ? [ell([0, Y(1.035), 0.03 + 0.03 * be], [0.1 + 0.055 * be, 0.105 + 0.02 * be, 0.045 + 0.075 * be], 0.05)] : []), ...(st ? [ell([0, Y(1.33), -0.07 - 0.03 * st], [0.1, 0.09, 0.05], 0.05)] : [])];
  const delt = ell([X, SY - 0.022, 0], [0.043 * L, 0.06, 0.049 * L], 0.03), arm = [delt, cap([X, SY - 0.02, 0], [X, EL, 0], 0.040 * L, 0.0335 * L, 0.03), ell([X, mix(SY, EL, 0.52), 0.013], [0.034 * L, 0.078, 0.031 * L * mu], 0.02), ell([X, mix(SY, EL, 0.5), -0.017], [0.035 * L, 0.09, 0.028 * L * mu], 0.02), ell([X, EL, -0.007], [0.032 * L, 0.034, 0.034 * L], 0.02), cap([X, EL, 0], [X, WR, 0], 0.033 * L, 0.0215 * mix(1, L, 0.6), 0.02), ell([X + 0.004, EL - 0.07, 0.004], [0.037 * L, 0.082, 0.037 * L * mu], 0.02), ell([X, WR, 0], [0.0195 * mix(1, L, 0.5), 0.03, 0.0275 * mix(1, L, 0.5)], 0.02)];
  const lk = b.legs ?? L, leg = [cap([HX, HJ + 0.03, -0.004], [HX, KN, 0.004], 0.078 * lk, 0.05 * lk, 0.03), ell([HX + 0.006, mix(HJ, KN, 0.42), 0.022], [0.06 * lk, 0.15, 0.052 * lk * mu], 0.03), ell([HX - 0.004, mix(HJ, KN, 0.5), -0.026], [0.056 * lk, 0.15, 0.048 * lk], 0.03), ell([HX, KN + 0.004, 0.017], [0.043 * lk, 0.045, 0.04 * lk], 0.02), cap([HX, KN, 0], [HX, AN + 0.01, -0.008], 0.044 * lk, 0.0315 * mix(1, lk, 0.6), 0.02), ell([HX - 0.006, KN - 0.115, -0.024], [0.045 * lk, 0.095, 0.042 * lk * mu], 0.025), ell([HX + 0.01, KN - 0.1, -0.02], [0.042 * lk, 0.085, 0.038 * lk], 0.025)];
  const S = (P) => { const f = field(P); return (x, y, z) => f(x / u, y / u, z / u) * u; };
  R.fT = S([...trunk, delt, cap([X, SY - 0.03, 0], [X - 0.004, SY - 0.07, 0], 0.036, 0.02, 0.03)]); R.fA = S(arm); R.fB = S([...trunk, ...arm]); R.fL = S([...leg, ell([0.05 * hp, Y(0.9), -0.02], [0.085 * hp, 0.075, 0.09], 0.05), ell([0.06 * hp, Y(0.892), -0.052], [0.07 * hp, 0.078, 0.064 * hp], 0.035)]); R.fP = S([...trunk, ...leg]); R.b0 = b;
}
const wY = R => y => { // trunk weights by height
  const { T, id } = R, a = smooth(T(0.93), T(1.09), y), b = smooth(T(1.08), T(1.25), y); return lerpW(lerpW([[id.hips, 1]], [[id.spine, 1]], a), [[id.chest, 1]], b);
};
const seg = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
// a garment on the trunk. ys: reference heights from the hem up; off(y, th): how far it stands off the body; gap(y): half angle left open in front
function trunk(R, slot, o) {
  const { u, T } = R, n = o.n || (R.isLod ? 14 : 30), wt = wY(R), f = o.f || R.fT, ys = o.ys, gap = o.gap, I = [], rows = ys.map((y, i) => { const cz = u * (o.cz ? o.cz(y) : -0.008 - 0.012 * smooth(1.3, 1.45, y)), g = gap ? gap(y) : 0, yy = T(y); I.push({ c: o.c, y });
    return Array.from({ length: gap ? n + 1 : n }, (_, j) => { const th = gap ? g + (TAU - 2 * g) * j / n : PI + TAU * (j + 0.5) / n, s = sin(th), c = cos(th), of = u * (typeof o.off === 'function' ? o.off(y, th) : o.off ?? 0.008), r = hit(f, 0, yy, cz, s, 0, c, 0.42 * u, of, 0.03 * u), tk = o.tuck === false ? 0 : 0.016 * u * smooth(R.sx - 0.05 * u, R.sx - 0.028 * u, abs(s * r)) * smooth(T(1.19), T(1.25), yy), x = s * (r - tk), z = cz + c * (r - tk); let w = wt(yy); const k = 0.5 * smooth(R.sx - 0.075 * u, R.sx + 0.015 * u, abs(x)) * smooth(T(1.24), T(1.35), yy); if (k > 0.01) w = lerpW(w, R.w('arm' + (x > 0 ? 'L' : 'R')), k); if (o.w) w = o.w(y, th, w); return R.v(x, yy + (o.dy ? u * o.dy(y, th) : 0), z, w); }); });
  if (o.fold) rows.forEach((r, i) => r.forEach((v, j) => { const th = gap ? gap(ys[i]) + (TAU - 2 * gap(ys[i])) * j / n : PI + TAU * (j + 0.5) / n, d = u * o.fold(ys[i], th); v.x += sin(th) * d; v.z += cos(th) * d; }));
  return R.skin(slot, rows, I.map(e => ({ ...e, c: typeof o.c === 'function' ? (j, m) => o.c(e.y, gap ? gap(e.y) + (TAU - 2 * gap(e.y)) * (j + 0.5) / m : (PI + TAU * (j + 1) / m) % TAU, j, m) : o.c })), { closed: !gap, crease: o.crease ?? 0.8, capA: o.capA, flip: o.flip });
}
// waist folds and pulls of a shirt or jacket
const shirtFold = (k = 1, w = 1.0) => (y, th) => 0.0045 * k * (bump(y, w, 0.06) * sin(y * 95 + 2.2 * sin(th * 2 + 0.6)) * (0.5 + 0.5 * abs(sin(th))) + 0.7 * bump(y, 1.17, 0.1) * sin(th * 5 + y * 26) * abs(sin(th)) ** 2 + 0.5 * 0.6 * bump(y, 1.3, 0.07) * sin(th * 7 - y * 30) * smooth(0.3, 0.9, abs(sin(th))));
// arm along t: 0 at the shoulder joint, 1 at the elbow, 2 at the wrist
const armY = (R, t) => t < 1 ? R.sy - 0.275 * R.ak * t : R.sy - 0.275 * R.ak - 0.245 * R.ak * (t - 1);
const armW = (S, t) => { const f = smooth(0.8, 1.2, t); return f <= 0 ? 'arm' + S : f >= 1 ? 'fore' + S : { ['arm' + S]: 1 - f, ['fore' + S]: f }; };
function sleeve(R, s, slot, o) {
  const S = side(s), { u, sx, sy } = R, n = o.n || (R.isLod ? 8 : 14), rows = [], I = [], end = o.end ?? 1.95, off = typeof o.off === 'function' ? o.off : () => o.off ?? 0.008, cap0 = o.cap ?? !o.bare, f = R.fB, k = o.fold ?? 1;
  const ring = (cx, cy, tilt, of, w, c, rmax) => { const st = sin(tilt), ct = cos(tilt), r = []; for (let j = 0; j < n; j++) { const a = TAU * (j + 0.5) / n - PI / 2, sa = sin(a), ca = cos(a), dx = sa * ct, dy = sa * st, dz = ca, q = hit(f, cx, cy, 0, dx, dy, dz, rmax * u, of(a) * u, 0.012 * u); r.push(R.v(s * (cx + dx * q), cy + dy * q, dz * q, w)); } rows.push(r); I.push({ c }); };
  const col = t => typeof o.c === 'function' ? o.c(t) : o.c;
  if (cap0) for (const [dx, dy, a, w] of R.isLod ? [[-0.05, 0.01, 1.15, 0.35], [-0.012, 0.0, 0.7, 0.75]] : [[-0.062, 0.012, 1.3, 0.22], [-0.052, 0.012, 1.2, 0.34], [-0.036, 0.008, 1.0, 0.52], [-0.02, 0.002, 0.78, 0.7], [-0.007, -0.006, 0.5, 0.86]]) ring(sx + dx * u, sy + dy * u, a, () => off(0) + (rows.length ? 0.0012 : -0.003), { chest: 1 - w, ['arm' + S]: w }, col(0), 0.092);
  const ts = o.ts || (R.isLod ? [0.12, 0.45, 0.9, 1.1, 1.5].filter(t => t < end - 0.12) : seg(0.09, end, Math.round((end - 0.09) * 12)).slice(0, -1)); ts.push(end);
  for (const t of ts) { const y = armY(R, t), inner = R.isLod ? 0 : k * 0.0038, dn = clamp((end - t) / 0.35); ring(sx, y, 0, a => off(t) + 0.0018 + inner * (bump(t, 1.0, 0.2) * (0.35 + 0.65 * smooth(-0.6, 1, cos(a))) * sin(t * 34 + 1.4 * sin(a) + s) + 0.3 * bump(t, 0.4, 0.16) * sin(t * 22 + 2.4 * sin(a)) + 0.7 * (o.bunch ?? 1) * bump(t, end - 0.18, 0.2) * smooth(0, 0.35, dn) * sin(t * 40 + 1.1 * cos(a + s))), armW(S, t), col(t), 0.1); }
  if (o.hem !== false) { const q = rows[rows.length - 1], y = q[0].y, c = R.isLod ? 0.8 : 0.86; rows.push(q.map(v => ({ ...v, x: s * sx + (v.x - s * sx) * 0.985, y: y - 0.004 * u, z: v.z * 0.985 }))); rows.push(q.map(v => ({ ...v, x: s * sx + (v.x - s * sx) * c, y: y - 0.002 * u, z: v.z * c }))); I.push({ c: col(end) }, { c: col(end) }); }
  return R.skin(slot, rows, I, { crease: 0.8, capB: o.capB });
}
// bare arm from t0 to the wrist
function bareArm(R, s, t0, o = {}) { const S = side(s), n = R.isLod ? 7 : 14, ts = R.isLod ? [t0, 0.5, 1, 1.35, 2.02].filter((t, i) => !i || t > t0 + 0.1) : seg(t0, 2.02, Math.round((2.02 - t0) * 11)), rows = ts.map(t => { const y = armY(R, t); return Array.from({ length: n }, (_, j) => { const a = TAU * (j + 0.5) / n, r = hit(R.fA, R.sx, y, 0, sin(a), 0, cos(a), 0.1 * R.u, 0, 0.008); return R.v(s * (R.sx + sin(a) * r), y, cos(a) * r, armW(S, t)); }); }); R.skin(o.slot || R.skinSlot, rows, rows.map(() => ({ c: o.c ?? R.skinC })), { crease: 1 }); }
// a band round the forearm: cuffs. from, to in t; out: thickness
function cuff(R, s, slot, t0, t1, out, c, o = {}) { const S = side(s), n = R.isLod ? 8 : 16, P = (t, of) => { const y = armY(R, t), r = []; for (let j = 0; j < n; j++) { const a = TAU * (j + 0.5) / n, q = hit(R.fA, R.sx, y, 0, sin(a), 0, cos(a), 0.14 * R.u, of * R.u, 0.008); r.push(R.v(s * (R.sx + sin(a) * q), y, cos(a) * q, armW(S, t))); } return r; }, fl = o.flare ?? 0; R.skin(slot, [P(t0, out - 0.004), P(t0 + 0.004, out), P(mix(t0, t1, 0.5), out + fl * 0.4), P(t1 - 0.01, out + fl), P(t1, out + fl - 0.001), P(t1 - 0.01, out + fl - 0.006)], Array(6).fill({ c }), { crease: 0.5 }); }
// a trouser leg or stocking: t 0 at the crotch, 1 at the knee, 2 at the ankle
function legging(R, s, slot, o) {
  const S = side(s), { u, hx, hj, kn, an } = R, n = o.n || (R.isLod ? 8 : 15), Y = t => t < 1 ? mix(hj + 0.012 * u, kn, t) : mix(kn, an, t - 1), end = o.end ?? 1.9, off = typeof o.off === 'function' ? o.off : () => o.off ?? 0.008, K = o.fold ?? 1, t0 = o.t0 ?? -0.12, ts = R.isLod ? [t0, 0.35, 0.85, 1.1, 1.55, end].filter((t, i, a) => t <= end && (t === end || t < end - 0.08)) : seg(t0, end, Math.round((end - t0) * 12)), wt = t => { const a = smooth(-0.16, 0.14, t), b = smooth(0.84, 1.16, t); return t < 0.5 ? (a >= 1 ? 'leg' + S : { hips: 1 - a, ['leg' + S]: a }) : b <= 0 ? 'leg' + S : b >= 1 ? 'shin' + S : { ['leg' + S]: 1 - b, ['shin' + S]: b }; };
  const rows = ts.map(t => { const y = Y(t), rz = (t > 1 ? -0.006 * (t - 1) : 0.0) * u; return Array.from({ length: n }, (_, j) => { const a = TAU * (j + 0.5) / n - PI / 2, sa = sin(a), ca = cos(a); let of = off(t); if (!R.isLod) of += K * 0.0055 * (bump(t, 1.0, 0.16) * (0.3 + 0.7 * smooth(0.5, -1, ca)) * sin(t * 36 + 1.2 * sin(a) + s) + (o.stack ?? 1) * bump(t, end - 0.1, 0.22) * sin(t * 44 + 1.5 * sin(a + s)) + 0.6 * bump(t, 0.06, 0.16) * sin(5 * a + t * 20) + 0.35 * sin(t * 13 + 2 * sin(a * 2) + s)); let q = hit(R.fL, hx, y, rz, sa, 0, ca, 0.16 * u, of * u, 0.01 * u); if (sa < 0) q = min(q, (hx - 0.0015) / -sa); return R.v(s * (hx + sa * q), y, rz + ca * q, wt(t)); }); });
  const I = ts.map(t => ({ c: typeof o.c === 'function' ? o.c(t) : o.c })); if (o.hem !== false) { const q = rows[rows.length - 1]; rows.push(q.map(v => ({ ...v, x: s * hx + (v.x - s * hx) * 0.88, z: v.z * 0.88 }))); I.push(I[I.length - 1]); }
  return R.skin(slot, rows, I, { crease: 0.8 });
}
// the seat of the trousers
function seat(R, slot, o) { return trunk(R, slot, { ys: o.ys || (R.isLod ? [0.86, 0.94, 1.03] : [0.845, 0.865, 0.89, 0.92, 0.95, 0.98, 1.01, 1.04]), f: R.fP, off: o.off ?? 0.008, c: o.c, n: o.n, capA: true, fold: R.isLod ? null : (y, th) => 0.004 * bump(y, 0.88, 0.03) * sin(th * 9) }); }
// shoes: kind boot (shaft h metres high), shoe, slipper; laces, heel
function shoe(R, s, o = {}) {
  const S = side(s), { hx, an, u } = R, k = u * (o.k || 1), lod = R.isLod, F = 'foot' + S, K = 'shin' + S, up = o.c ?? 0x3a2418, so = o.sole ?? 0x141010, sl = o.slot || 'leather', x0 = s * hx, tz = o.toe ?? 1, st = o.thick ?? 0.014, h0 = an / 0.085;
  // outline of the sole: half width inside and outside at each z
  const Z = [-0.074, -0.062, -0.035, 0, 0.04, 0.085, 0.125, 0.155, 0.176, 0.186].map((z, i) => i > 6 ? 0.125 + (z - 0.125) * tz : z), WI = [0.012, 0.026, 0.032, 0.03, 0.029, 0.038, 0.041, 0.034, 0.02, 0.006], WO = [0.012, 0.027, 0.034, 0.036, 0.042, 0.049, 0.045, 0.033, 0.018, 0.005], HT = [0.055, 0.072, 0.088, 0.096, 0.084, 0.064, 0.052, 0.045, 0.036, 0.026], ix = lod ? [0, 2, 4, 6, 9] : Z.map((_, i) => i), P = (x, y, z) => R.v(x0 + s * x * k, y * h0 * u, z * k, F), c0 = o.lowcut ? 0.8 : 1;
  const rows = ix.map(i => { const w1 = WI[i], w2 = WO[i], z = Z[i], h = HT[i] * (i < 5 ? c0 : 1) + st - 0.014, n = lod ? 7 : 13, r = []; for (let j = 0; j < n; j++) { const a = PI * j / (n - 1), ca = cos(a), sa = pow(sin(a), 0.8), w = ca > 0 ? w2 : w1; r.push(P((ca > 0 ? 1 : -1) * pow(abs(ca), 0.75) * w * (1 - 0.35 * (j > 0 && j < n - 1 ? smooth(0.055, 0.1, h) * sa : 0)), st + (h - st) * sa, z - 0.004 * sa)); } return r; });
  R.skin(sl, rows, rows.map((_, i) => ({ c: i >= ix.length - 3 && o.cap ? o.cap : up })), { closed: false, crease: 0.9, ref: [x0, 0.03 * u, 0.04 * k] });
  { const e = o.welt ?? 0.0035, ring = (y, g) => { const r = []; for (const i of ix) r.push(P(WO[i] + g, y(Z[i]), Z[i] + (i === 0 ? -g : i > 8 ? g : 0))); for (const i of [...ix].reverse()) r.push(P(-WI[i] - g, y(Z[i]), Z[i] + (i === 0 ? -g : i > 8 ? g : 0))); return r; }, heel = z => o.heel && z > -0.028 && z < 0.06 ? 0.01 : 0.0005 + 0.012 * smooth(0.13, 0.19, z); R.skin('rubber', [ring(() => st + 0.001, e - 0.004), ring(() => st, e), ring(z => heel(z) + 0.001, e), ring(heel, e - 0.002)], Array(4).fill({ c: so }), { crease: 0.4, capB: true }); }
  const h = o.h || 0; if (h) { const n = lod ? 7 : 16, y0 = 0.05 * h0 * u, y1 = an + h * u, m = lod ? 2 : max(5, Math.round(h * 40)), rr = []; for (let i = 0; i <= m; i++) { const y = mix(y0, y1, i / m), t = i / m, rz = mix(-0.02, -0.01, smooth(0, 0.3, t)) * k, of = 0.006 + 0.004 * smooth(0.8, 1, t) + (lod ? 0 : 0.0022 * sin(t * m * 1.5) * bump(t, 0.28, 0.25) * (o.slouch ?? 1)); rr.push(Array.from({ length: n }, (_, j) => { const a = TAU * (j + 0.5) / n; let q = max(0.034 * k * (cos(a) > 0 ? mix(1.4, 1, smooth(0, 0.35, t)) : 1.15), hit(R.fL, hx, max(y, an * 0.95), rz, sin(a), 0, cos(a), 0.11 * u, of * u, 0.01)); const w = smooth(an - 0.02 * u, an + 0.05 * u, y); return R.v(x0 + s * sin(a) * q, y, rz + cos(a) * q, w >= 1 ? K : w <= 0 ? F : { [F]: 1 - w, [K]: w }); })); } const q = rr[rr.length - 1]; rr.push(q.map(v => ({ ...v, x: x0 + (v.x - x0) * 0.86, z: v.z * 0.86 }))); R.skin(sl, rr, rr.map((_, i) => ({ c: o.trim && i >= rr.length - 3 ? o.trim : up })), { crease: 0.7 }); }
  else if (!lod && !o.noLip) R.sweep(sl, seg(0, TAU, 14).map(a => ({ p: [x0 + sin(a) * 0.036 * k, (0.082 * c0 + st - 0.014 + 0.006 * cos(a)) * h0 * u, (-0.022 + cos(a) * 0.052) * k], r: 0.004 * k })), 5, { bw: F, c: up, capA: false, capB: false, side: [0, 1, 0] });
  if (o.lace && !lod) for (let i = 0; i < 5; i++) { const t = i / 4, z = mix(0.1, 0.028, t), y = (mix(0.0605, 0.0955, t) + st - 0.014) * h0 * u; for (const q of [1, -1]) R.sweep('cloth', [{ p: [x0 - 0.013 * q * k, y - 0.001, z * k], r: 0.0022 }, { p: [x0, y + 0.0035, (z - 0.005) * k], r: 0.0024 }, { p: [x0 + 0.013 * q * k, y - 0.001, (z - 0.01) * k], r: 0.0022 }], 4, { bw: F, c: o.lace }); }
}
// ------------------------------------------------------------------ details for clothes
const button = (R, slot, p, r, c, bw, n = [0, 0, 1]) => R.geo(slot, new THREE.SphereGeometry(r, R.isLod ? 5 : 9, R.isLod ? 2 : 4, 0, TAU, 0, PI / 2), p, [atan2(hypot(n[0], n[2]), n[1]) * 1, atan2(n[0], n[2]), 0, 'YXZ'], c, bw, [1, 0.45, 1]);
// point on a garment surface: height y (reference), angle th
const on = (R, y, th, off, f = R.fT, cz = -0.008) => { const Y = R.T(y), r = hit(f, 0, Y, cz * R.u, sin(th), 0, cos(th), 0.45 * R.u, off * R.u, 0.02); return [sin(th) * r, Y, cz * R.u + cos(th) * r]; };
// a belt or sash laid on the trunk
function belt(R, slot, y, h, off, c, o = {}) { const w = wY(R), n = R.isLod ? 14 : 34, f = o.f || R.fP, rg = (yy, of) => Array.from({ length: n }, (_, j) => { const th = TAU * (j + 0.5) / n, p = on(R, yy + (o.slant ? o.slant * sin(th) : 0) + (o.dy ? o.dy(th) : 0), th, of, f); return R.v(...p, w(p[1])); }); return R.skin(slot, [rg(y - h / 2, off - 0.004), rg(y - h / 2, off), ...(o.round ? [rg(y, off + o.round)] : []), rg(y + h / 2, off), rg(y + h / 2, off - 0.004)], Array(5).fill({ c }), { crease: o.round ? 0.8 : 0.4 }); }
// a collar: a band that leaves the neck; r: [bottom, top] half widths in head units
function collar(R, slot, c, o) { const n = R.isLod ? 10 : 26, g = o.gap ?? 0, closed = !g, P = (y, w, f, b, dy) => Array.from({ length: closed ? n : n + 1 }, (_, j) => { const th = closed ? TAU * (j + 0.5) / n : g + (TAU - 2 * g) * j / n, z0 = R.at.head[2] * 0.6; const v = R.v(sin(th) * w * R.u, R.T(y) + (dy ? dy(th) * R.u : 0), z0 + (cos(th) > 0 ? f : b) * cos(th) * R.u, lerpW([[R.id.chest, 1]], [[R.id.head, 1]], (o.follow ?? 0.15) * smooth(1.42, 1.5, y))); return v; }); const rows = o.rows.map(r => P(...r)); return R.skin(slot, rows, rows.map((_, i) => ({ c: Array.isArray(c) && Array.isArray(c[0]) ? c[i] : c })), { closed, crease: o.crease ?? 0.8, sub: R.isLod ? 1 : o.sub ?? 1, disp: o.disp }); }
const shawlW = (R, k) => th => { const s = sin(th), w = k * smooth(0.35, 0.95, abs(s)); return R.w(w > 0.01 ? { chest: 1 - w, [s > 0 ? 'armL' : 'armR']: w } : 'chest'); };
// hats, in head units
function brimHat(R, o) {
  const [kx, ky, kz] = R.hd, C = R.hc, y = o.y ?? 0.052, r = o.r ?? 0.19, ch = o.ch ?? 0.1, cw = 0.0855, n = R.isLod ? 14 : 36, T = o.tilt || 0, w = o.wave || 0, sl = o.slot || 'felt', cr = o.cr ?? 0.95, P = (rr, yy, c, slot) => ({ y: C[1] + yy * ky, w: rr * kx, f: (rr + 0.014) * kz, b: (rr + 0.017) * kz, z: C[2] - 0.004 * kz, bw: 'head', c, slot, dy: th => (-T * cos(th) * rr + w * cos(2 * th) * (rr / r) ** 2 * smooth(cw, r, rr) + (o.curl || 0) * smooth(cw, r, rr)) * ky });
  const rows = [P(cw * 0.98, y - 0.003, o.c), P(mix(cw, r, 0.5), y - 0.003, o.c), P(r - 0.002, y - 0.0025, o.c), P(r, y + 0.001, o.c), P(r - 0.002, y + 0.004, o.c), P(mix(cw, r, 0.5), y + 0.003, o.c), P(cw + 0.004, y + 0.004, o.band ?? o.c, o.bandSlot || 'silk'), P(cw + 0.004, y + 0.004 + (o.bh ?? 0.026), o.c), P(cw + 0.0015, y + 0.005 + (o.bh ?? 0.026), o.c), P(cw * mix(1, cr, 0.6), y + ch * 0.8, o.c), P(cw * cr, y + ch * 0.97, o.c), P(cw * cr * 0.93, y + ch, o.c), P(cw * 0.5, y + ch - (o.dent ?? 0.004), o.c)];
  R.tube(sl, rows, n, { capB: true, crease: 0.5 });
}
// ------------------------------------------------------------------ the cast: each builder returns { R, def }
const IRON = 0x565865, GOLD = 0xd9a23f, KINDS = {};
const BB = u => (w, f, b) => ({ w: w * u, f: f * u, b: b * u });
const reflect = { slot: 'glow', c: [0.2, 0.26, 0.31] };

KINDS.espe = () => {
  const R = humanRig({ H: 1.68, sh: 0.158, hip: 0.083, leg: 1.04, head: 0.95, hk: [0.96, 0.97, 0.97] }, 3), { T, u } = R, Y = 0xc98f2c, Yd = 0x8f6420, D = 0x23262f, K = 0x17161b;
  R.bone('toolL', 'handL', ...R.at.handL); R.bone('toolR', 'handR', ...R.at.handR);
  head(R, { skin: 0xc99673, iris: 0x4a2a14, fem: 1, jaw: 0.84, chin: 0.84, nose: 0.8, wing: 0.86, brow: 0.7, lips: 1.28, browK: 0.9, blood: 0.8, lash: 1, cheek: 1.12, open: 1.16 }); body(R, { waist: 0.88, bust: 0.75, hips: 1.02, muscle: 0.85, limb: 0.88, legs: 0.95 });
  const strip = (a, b) => t => t > a && t < b ? reflect : Y;
  legging(R, 1, 'canvas', { c: D, off: t => 0.009 + 0.006 * smooth(1, 1.8, t), end: 1.8, stack: 0.8 }); legging(R, -1, 'canvas', { c: D, off: t => 0.009 + 0.006 * smooth(1, 1.8, t), end: 1.8, stack: 0.8 }); seat(R, 'canvas', { c: D, off: 0.009 });
  for (const s of [1, -1]) {
    const S = side(s); shoe(R, s, { c: 0x4a2d1c, sole: 0x1a1512, h: 0.12, lace: 0xb89a5a, heel: 1, thick: 0.02, k: 0.98 }); hand(R, s, { thin: 0.88 });
    sleeve(R, s, 'canvas', { c: strip(0.5, 0.64), off: t => 0.0125 + 0.003 * bump(t, 1.6, 0.4), end: 1.9, fold: 1.25 }); cuff(R, s, 'wool', 1.84, 1.98, 0.013, K);
    { const x = s * (R.hx + 0.071), y = mix(R.hj, R.kn, 0.52); R.geo('canvas', new THREE.BoxGeometry(0.022, 0.15, 0.1, 1, 3, 3), [x, y, 0.004], [0, s * 0.05, s * -0.09], 0x1e2129, 'leg' + S); R.geo('canvas', new THREE.BoxGeometry(0.026, 0.04, 0.106, 1, 1, 3), [x + s * 0.004, y + 0.062, 0.004], [0, s * 0.05, s * -0.09], 0x282c36, 'leg' + S); button(R, 'metal', [x + s * 0.018, y + 0.056, 0.004], 0.006, 0x8a8c94, 'leg' + S, [s, 0, 0]); } // cargo pocket
  }
  // work jacket: reflective tape round the ribs and over both shoulders, a zip, chest pockets
  const col = (y, th) => { const x = abs(sin(th)), f = cos(th) > 0; if (y > 1.075 && y < 1.115) return reflect; if (y > 1.115 && y < 1.41 && x > (f ? 0.55 : 0.5) && x < (f ? 0.76 : 0.7)) return reflect; if (y < 0.945) return { slot: 'wool', c: K }; return y > 1.325 && !f && y < 1.345 ? Yd : Y; }, ys = [0.9, 0.915, 0.93, 0.945, 0.947, ...seg(0.965, 1.065, 5), 1.075, 1.095, 1.115, ...seg(1.135, 1.425, 14)];
  trunk(R, 'canvas', { ys, c: col, n: 40, off: (y, th) => (y < 0.946 ? 0.014 + 0.003 * sin(th * 44) * 0 : 0.0165 + 0.008 * bump(y, 0.99, 0.045)) + 0.004 * bump(y, 1.15, 0.1), fold: (y, th) => shirtFold(1.3)(y, th) + 0.0035 * bump(y, 0.985, 0.03) * sin(th * 11) });
  { const zip = seg(0.915, 1.405, 12).map(y => { const p = on(R, y, 0, 0.0195 + 0.008 * bump(y, 0.99, 0.045)); return { p, r: 0.009, h: 0.003, bw: wY(R)(p[1]) }; }); R.sweep('canvas', zip, 4, { c: Yd, side: [1, 0, 0] }); R.sweep('metal', zip.map(z => ({ ...z, p: [z.p[0], z.p[1], z.p[2] + 0.003], r: 0.0028, h: 0.002 })), 4, { c: 0x9a9caa }); }
  for (const s of [1, -1]) { const g = (y, x, o) => { const p = on(R, y, s * x, o); return R.v(...p, wY(R)(p[1])); }, pk = [[1.305, 0.022], [1.302, 0.0245], [1.265, 0.0245], [1.264, 0.021], [1.2, 0.021], [1.198, 0.017]].map(([y, o]) => [0.3, 0.31, 0.45, 0.6, 0.61].map((x, j) => g(y, x, (j === 0 || j === 4) ? 0.0165 : o))); R.skin('canvas', pk, pk.map((_, i) => ({ c: i < 3 ? 0xb98328 : Y })), { closed: false, crease: 0.4, ref: [0, T(1.25), 0] }); }
  collar(R, 'canvas', Y, { gap: 0.5, rows: [[1.395, 0.108, 0.076, 0.102], [1.412, 0.09, 0.077, 0.09], [1.44, 0.08, 0.079, 0.083, t => -0.006 * (1 + cos(t))], [1.478, 0.083, 0.083, 0.087, t => -0.012 * (1 + cos(t))], [1.479, 0.079, 0.079, 0.083, t => -0.012 * (1 + cos(t))], [1.42, 0.07, 0.066, 0.074]], crease: 0.5 });
  trunk(R, 'cloth', { ys: seg(1.33, 1.458, 6), c: 0x7a261c, off: 0.006, n: 22 }); // shirt at the throat
  belt(R, 'leather', 0.9, 0.034, 0.0185, 0x3b2417); R.box('metal', on(R, 0.9, 0, 0.0225, R.fP), [0.042, 0.036, 0.006], null, 0x9a9caa, 'hips');
  // short dark hair: close at the sides, longer on top and swept to her left
  const HC = 0x2a1b14, hl = hairline(0.066, -0.018, -0.062, { recede: 0.003 }); scalp(R, 0x140d0b, th => hl(th) + 0.002, (t, v) => 0.0035 + 0.006 * (1 - v)); shortHair(R, HC, hl, { side: 1, top: 0.085, sides: 0.034, lift: 0.019, n: 90 });
  // the roll of picks across the back of the hip
  const [tx, ty, tz] = [-0.02, T(0.862), -0.172 * u], LE = 0x6b3f24, STR = 0xb89a68;
  R.sweep('leather', [[-0.13, -0.012, 0.02, 0.034, LE], [-0.125, -0.012, 0.02, 0.042, LE], [-0.056, 0, 0, 0.048, LE], [-0.05, 0, 0, 0.051, STR], [-0.03, 0, 0, 0.051, STR], [-0.024, 0, 0, 0.048, LE], [0.045, 0, 0, 0.048, LE], [0.05, 0, 0, 0.051, STR], [0.07, 0, 0, 0.051, STR], [0.076, 0, 0, 0.048, LE], [0.14, -0.006, 0.02, 0.043, LE], [0.146, -0.006, 0.02, 0.034, LE]].map(([x, y, z, r, c]) => ({ p: [tx + x, ty + y, tz + z], r, c })), 14, { side: [0, 1, 0], bw: 'hips', crease: 0.5 });
  [[0.0, 0.012, 0.07], [0.02, -0.014, 0.055], [-0.018, -0.008, 0.062], [0.012, 0.0, 0.045]].forEach(([y, z, l], i) => { const x = tx + 0.13; R.sweep(i === 2 ? 'metal' : 'rubber', [{ p: [x, ty + y, tz + 0.02 + z], r: 0.008 }, { p: [x + l * 0.4, ty + y * 1.2, tz + 0.024 + z], r: 0.0075 }, { p: [x + l, ty + y * 1.4, tz + 0.03 + z], r: 0.0095 }], 7, { side: [0, 1, 0], bw: 'hips', c: [0x9c3a22, 0x1f4fa3, 0xa0a4b0, 0x2a2a2e][i] }); });
  { const p = on(R, 1.25, 0.42, 0.03); R.sweep('rubber', [[-0.035, 0.0085], [0.022, 0.0085], [0.024, 0.011], [0.036, 0.0115]].map(([y, r]) => ({ p: [p[0], p[1] + y, p[2]], r })), 9, { bw: 'chest', c: K, crease: 0.5 }); } // torch clipped to the pocket
  for (const s of [1, -1]) { const S = side(s), a = R.at['hand' + S]; R.sweep('metal', [{ p: [a[0] - s * 0.024, a[1] - 0.05, a[2] - 0.01], r: 0.0045 }, { p: [a[0] - s * 0.026, a[1] - 0.14, a[2] + 0.02], r: 0.003 }, { p: [a[0] - s * 0.026, a[1] - 0.225, a[2] + 0.035], r: 0.002 }, { p: [a[0] - s * 0.026, a[1] - 0.24, a[2] + 0.035 + (s > 0 ? 0.02 : 0.006)], r: 0.0015 }], 6, { bw: 'tool' + S, c: 0xb8bcc8 }); } // shown only when she picks
  return { R, def: { gait: { arm: 1.05 }, idle(c) { c.aLz += 0.05; c.aRz += 0.05; } } };
};
// a short modern cut: locks combed back and to one side on top, cropped at the sides and nape
function shortHair(R, c, hl, o) {
  const N = o.n ?? 70, sd = o.side ?? 0, r = R.rnd; for (let i = 0; i < N; i++) {
    const k = i / N, rim = i % 3 === 0; let th = (i * 2.39996) % TAU; th = atan2(sin(th), cos(th)); const a = abs(th) * 180 / PI, b = hl(th), el0 = atan2(b - 0.03, 0.09) * 180 / PI, el = rim ? el0 + 3 + r() * 5 : mix(el0 + 6, 84, pow(r(), 0.8)), hi = smooth(5, 45, el), L = mix(o.sides, o.top, hi) * (0.75 + r() * 0.5), w = mix(0.012, 0.019, hi);
    comb(R, th, el, L, hi > 0.5 ? 6 : 4, (p) => [sd * 0.55 * hi + p[0] * 2 * (1 - hi), hi > 0.4 ? 0 : -1, (a > 95 ? 0.1 : -0.75) + (el > 50 ? -0.4 : 0)], t => 0.004 + (o.lift * hi + 0.004) * sin(PI * min(1, 0.25 + t * 0.62)) * (0.7 + r() * 0.35), w * R.hs, hairTone(R, c), { c1: 0.68, cp: 1.8 });
  }
  if (o.fringe !== 0) for (let i = 0; i < 12; i++) { const x = (i / 11 * 2 - 1) * 0.62, L = o.top * (0.8 + r() * 0.4); comb(R, x, atan2(hl(x) - 0.03, 0.08) * 180 / PI + 2 + r() * 5, L, 6, (p, t) => [sd * mix(0.35, 0.8, t), mix(1.3, 0.1, t), mix(0.5, -1, t)], t => 0.004 + (o.lift * 1.25) * sin(PI * min(1, 0.1 + t * 0.7)), 0.016 * R.hs, hairTone(R, c), { c1: 0.7, cp: 2 }); }
}

// ------------------------------------------------------------------ animation of the human skeleton
// A pose is a flat set of channels: hips h, spine s, chest c, head n (rx, ry, rz); arms aL, aR (x swing, y twist inward, z out), elbows eL, eR;
// feet fL, fR (ankle x, y, z, pitch p, yaw w), knees out kL, kR; hand targets iL, iR with weights ikL, ikR; upR keeps a held staff upright (tilt tRx, tRz).
const CH = ['hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'srx', 'sry', 'srz', 'crx', 'cry', 'crz', 'nrx', 'nry', 'nrz', 'aLx', 'aLy', 'aLz', 'eL', 'aRx', 'aRy', 'aRz', 'eR', 'fLx', 'fLy', 'fLz', 'fLp', 'fLw', 'kL', 'fRx', 'fRy', 'fRz', 'fRp', 'fRw', 'kR', 'ikL', 'iLx', 'iLy', 'iLz', 'ikR', 'iRx', 'iRy', 'iRz', 'upR', 'tRx', 'tRz', 'wL', 'wR', 'elb', 'gL', 'gR', 'twL', 'twR', 'bls', 'ply', 'lid', 'jw', 'gz'];
const blank = () => { const c = {}; for (const k of CH) c[k] = 0; return c; };
const E = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), QUP = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0)), tmpP = blank();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), tmpJ = new THREE.Vector3(), tmpK = new THREE.Vector3(), fp = new THREE.Vector3();
const qe = (q, x, y, z, o = 'YXZ') => q.setFromEuler(E.set(x, y, z, o));

function humanAnimator(R, def, C) {
  const B = R.b, u = R.u, Lg = R.hj - R.an, l1 = R.hj - R.kn, l2 = R.kn - R.an, a1 = 0.275 * R.ak, a2 = 0.245 * R.ak, G = { stride: 1, bob: 1, lift: 1, arm: 1, sway: 1, width: 1, roll: 1, lean: 1, toe: 0.12, heavy: 0, stiff: 0, ...def.gait }, vs = Lg / 0.795, slow = def.slow || 1, hipsY = R.hipsY, an = R.an;
  const c = blank(), seed = def.seed ?? R.H * 10, S = { f: 0, t: seed * 3.7 % 50, p: (seed * 0.37) % 1, v: 0, acc: 0, turn: 0, g: 0, r: 0, air: 0, vy: 0, sq: 0, sqv: 0, wasAir: false, airVy: 0, talk: 0, ly: 0, lp: 0, lw: 0, wind: 0, vane: 0, pt: {}, pr: {}, bl: 0, bn: 1 + (seed * 1.7) % 3, ey: 0, ep: 0, eyT: 0, epT: 0, en: 0, lx: 0, lpv: 0 }, P = {}, rb = rngOf(floor(seed * 13) + 3);
  const rest = {}; for (const k of ['spine', 'chest', 'head', 'armL', 'armR', 'legL', 'legR']) rest[k] = B[k].position.clone();
  const kneeL = new THREE.Vector3(), kneeR = new THREE.Vector3(), ankL = new THREE.Vector3(), ankR = new THREE.Vector3(), qH = new THREE.Quaternion(), qS = new THREE.Quaternion(), qC = new THREE.Quaternion(), pH = new THREE.Vector3(), pS = new THREE.Vector3(), pC = new THREE.Vector3(), fo = { z: 0, y: 0, pitch: 0 };
  const ball = 0.11 * u, heel = 0.055 * u; let stance = 0.6, stride = 1, lift = 0.1;

  // foot path for leg phase p: planted at ground speed in stance (rolling heel to toe), an arc in swing
  function foot(p) {
    const r = S.r, half = stride * stance / 2, toeOff = mix(0.62, 0.95, r) * (1 - G.stiff * 0.35), strike = mix(-0.3, -0.08, r) * min(1, G.lift); let z, pit, y = 0;
    if (p < stance) { const q = p / stance; z = half - q * 2 * half; pit = q < 0.18 ? strike * (1 - smooth(0, 0.18, q)) : smooth(mix(0.55, 0.42, r), 1.02, q) * toeOff; }
    else {
      const q = (p - stance) / (1 - stance), m = -stride * (1 - stance) * 0.7, q2 = q * q, q3 = q2 * q; // Hermite: leaves and meets the ground with its speed
      z = (2 * q3 - 3 * q2 + 1) * -half + (q3 - 2 * q2 + q) * m + (-2 * q3 + 3 * q2) * half + (q3 - q2) * m;
      y = lift * sin(PI * Math.pow(q, mix(0.8, 0.72, r))) * (1 - 0.25 * q); pit = q < 0.35 ? mix(toeOff, toeOff + 0.35 * r, smooth(0, 0.35, q)) : mix(toeOff + 0.35 * r, strike, smooth(0.35, 0.92, q));
    }
    const s = sin(pit), k = cos(pit);
    if (pit > 0) { fo.y = y + an * k + ball * s; fo.z = z + ball + an * s - ball * k; } else { fo.y = y + an * k - heel * s; fo.z = z - heel + an * s + heel * k; }
    fo.z -= mix(0.03, 0.085, r) * u; fo.pitch = pit; return fo;
  }
  // blend of a swung (FK) and an aimed (IK) rotation that keeps to one side of the turn for as long as the blend lasts, so an arm never flips
  function blend(b, q, w) {
    const u = b.userData, a = b.quaternion; if (!u.a || u.f !== S.f - 1) { u.a = a.clone(); u.q = q.clone(); if (a.dot(q) < 0) u.q.set(-q.x, -q.y, -q.z, -q.w); }
    const s1 = u.a.dot(a) < 0 ? -1 : 1, s2 = u.q.dot(q) < 0 ? -1 : 1; u.a.set(a.x * s1, a.y * s1, a.z * s1, a.w * s1); u.q.set(q.x * s2, q.y * s2, q.z * s2, q.w * s2); u.f = S.f;
    a.set(mix(u.a.x, u.q.x, w), mix(u.a.y, u.q.y, w), mix(u.a.z, u.q.z, w), mix(u.a.w, u.q.w, w)).normalize();
  }
  // two-bone IK in root space. Writes local rotations of the two bones; (px, py, pz): where the joint points; returns the lower bone's rotation in root space
  function ik(pj, tx, ty, tz, L1, L2, px, py, pz, sgn, qPar, b1, b2, w, mid) {
    V1.set(tx - pj.x, ty - pj.y, tz - pj.z); let d = V1.length() || 1e-4; V1.divideScalar(d); { const L = L1 + L2, da = L * 0.97; if (d > da) d = da + (L - da) * 0.97 * (1 - exp((da - d) / (L - da))); d = max(d, abs(L1 - L2) + 0.02); } // eases into full stretch, so knees and elbows never snap
    const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = sqrt(1 - ca * ca); V2.set(px, py, pz); V2.addScaledVector(V1, -V1.dot(V2)).normalize();
    mid.copy(V1).multiplyScalar(ca * L1).addScaledVector(V2, sa * L1);
    V3.copy(mid).divideScalar(-L1); V4.crossVectors(V3, V2).multiplyScalar(sgn).normalize(); V2.crossVectors(V4, V3); Q1.setFromRotationMatrix(M4.makeBasis(V4, V3, V2)); // upper
    V2.copy(V1).multiplyScalar(-d).add(mid).normalize(); V3.crossVectors(V4, V2); Q2.setFromRotationMatrix(M4.makeBasis(V4, V2, V3)); // lower
    Q3.copy(qPar).invert().multiply(Q1); Q4.copy(Q1).invert().multiply(Q2);
    if (w >= 0.999) { b1.quaternion.copy(Q3); b2.quaternion.copy(Q4); } else { blend(b1, Q3, w); blend(b2, Q4, w); }
    mid.add(pj); return Q2;
  }

  // ---- poses: each writes the channels it owns
  const kneelLegs = c => { c.hx = 0; c.hz = -0.05 * u; c.hy = an * 0.6 + l1 * 0.98 + 0.035 * u; c.fLx = 0.1 * u; c.fLy = an; c.fLz = 0.36 * vs; c.fLp = 0; c.kL = 0.25; c.fRx = -0.1 * u; c.fRz = -0.05 * u - l2 * 0.93; c.fRy = an * 1.35; c.fRp = 1.15; c.kR = -0.1; c.hrx = 0.05; c.hry = 0; c.hrz = 0; };
  const POSES = {
    kneel(c) { kneelLegs(c); c.srx = 0.12; c.crx = 0.14; c.nrx = 0.12; c.ikL = 0; c.aLx = -0.75; c.eL = 0.75; c.aLz = 0.1; c.aLy = 0.1; c.ikR = 0; c.aRx = -0.25; c.eR = 0.5; c.aRz = 0.12; },
    pick(c) { kneelLegs(c); const y = hipsY * 0.92, j = sin(S.t * 9) * smooth(-0.2, 0.6, sin(S.t * 1.3)); c.srx = 0.2; c.crx = 0.22; c.nrx = 0.12; c.nrz = 0.12 + 0.03 * sin(S.t * 0.7); c.cry = 0.05 * sin(S.t * 0.9); c.ikL = c.ikR = 1; c.iLx = 0.055 * u; c.iLy = y - 0.02 * u; c.iLz = 0.42 * u; c.iRx = -0.05 * u + 0.005 * u * j; c.iRy = y + 0.015 * u + 0.006 * u * j; c.iRz = 0.4 * u + 0.012 * u * sin(S.t * 2.6); c.elb = 0.6; c.wR = -0.75 + 0.12 * j; c.wL = -0.7; c.upR = 0; },
    throw(c, t) {
      c.ikR = 0; c.upR = 0; c.ikL *= 0.3; c.hry = keys(t, 0, 0, 0.16, -0.45, 0.3, 0.35, 0.5, 0.2); c.sry = keys(t, 0, 0, 0.16, -0.35, 0.29, 0.4, 0.5, 0.15); c.cry = keys(t, 0, 0, 0.17, -0.45, 0.28, 0.45, 0.5, 0.15); c.srx = keys(t, 0, 0, 0.16, -0.15, 0.32, 0.25, 0.5, 0.1); c.crx = keys(t, 0, 0, 0.16, -0.12, 0.32, 0.25, 0.5, 0.1); c.nry = -(c.hry + c.sry + c.cry) * 0.8;
      c.aRx = keys(t, 0, 0, 0.15, -2.1, 0.24, -2.5, 0.33, -1.0, 0.5, -0.1); c.aRz = keys(t, 0, 0.1, 0.15, 0.75, 0.28, 0.35, 0.36, -0.1, 0.5, 0.1); c.eR = keys(t, 0, 0.3, 0.15, 1.9, 0.22, 1.7, 0.3, 0.15, 0.5, 0.35); c.aRy = 0; c.aLx = keys(t, 0, 0, 0.16, -1.25, 0.32, 0.4, 0.5, 0.2); c.aLz = 0.3; c.eL = keys(t, 0, 0.3, 0.16, 0.25, 0.32, 1.2, 0.5, 0.4); c.hz = keys(t, 0, 0, 0.16, -0.06, 0.32, 0.12, 0.5, 0.05) * u; c.hy = hipsY - 0.06 * u; c.fLx = 0.1 * u; c.fRx = -0.1 * u; c.fLy = c.fRy = an; c.fLz = keys(t, 0, 0.1, 0.14, 0.12, 0.24, 0.3) * u; c.fLy += 0.08 * u * max(0, sin(clamp((t - 0.1) / 0.14) * PI)); c.fRz = -0.24 * u; c.fLp = 0; c.fRp = keys(t, 0.2, 0, 0.36, 0.5); c.fRy += keys(t, 0.2, 0, 0.36, 0.045) * u;
    },
    sit(c) { c.hx = 0; c.hz = 0; c.hy = 0.45 + 0.09 * u; c.hrx = -0.05; c.hry = c.hrz = 0; c.fLx = 0.12 * u; c.fRx = -0.11 * u; c.fLy = c.fRy = an; c.fLz = l1 * 0.98; c.fRz = l1 * 0.86; c.fLp = c.fRp = 0; c.kL = c.kR = 0.15; c.srx = 0.1; c.crx = 0.08 + 0.012 * sin(S.t * 1.5); c.ikL *= 0.3; c.aLx = -0.7; c.eL = 0.85; c.aLz = 0.12; c.aLy = 0.25; const k = 1 - clamp(c.ikR); c.aRx = mix(c.aRx, -0.65, k); c.eR = mix(c.eR, 0.9, k); c.aRz = mix(c.aRz, 0.12, k); c.aRy = mix(c.aRy, 0.3, k); },
    hurt(c, t) { const k = keys(t, 0, 0, 0.1, 1, 0.35, 0.85, 0.8, 0.45); c.ikL *= 0.2; c.ikR *= 0.2; c.hz = -0.16 * k * u; c.hy = hipsY - 0.09 * k * u; c.hrx = -0.12 * k; c.srx = -0.22 * k + 0.1; c.crx = 0.45 * k; c.nrx = 0.35 * k; c.nrz = 0.2 * k; c.cry = 0.35 * k; c.aLx = -0.7 * k; c.eL = 1.5 * k; c.aLy = 0.9 * k; c.aLz = 0.15; c.aRx = 0.35 * k; c.aRz = 0.75 * k; c.eR = 0.6 * k; c.fLz = 0.16 * u; c.fRz = keys(t, 0, 0.05, 0.12, -0.15, 0.25, -0.36) * u; c.fRy = an + 0.1 * u * max(0, sin(clamp(t / 0.25) * PI)); c.fRp = 0.2; c.fLx = 0.12 * u; c.fRx = -0.13 * u; },
    down(c) { const b = sin(S.t * 2.1); c.ikL = c.ikR = 0; c.upR = 0; c.hx = 0; c.hz = 0; c.hy = 0.105 * u; c.hrx = -0.28; c.hry = 0; c.hrz = 0.04; c.srx = 0.06; c.srz = -0.08; c.crx = 0.2 + 0.025 * b; c.crz = -0.1; c.nrx = 0.42 + 0.03 * b; c.nrz = -0.28; c.nry = 0.2; c.fLx = 0.16 * u; c.fLy = an * 0.75; c.fLz = Lg * 0.985; c.fLp = -0.95; c.fLw = 0.4; c.kL = 0.4; c.fRx = -0.12 * u; c.fRy = an; c.fRz = Lg * 0.52; c.fRp = 0; c.kR = 0.2; c.aLx = -0.42; c.eL = 1.35; c.aLy = 1.15; c.aLz = 0.12; c.aRx = 0.12; c.aRz = 0.42; c.eR = 0.35; c.aRy = 0; },
    hold(c) { const q = sin(S.t * 17) * 0.012 + sin(S.t * 23) * 0.008; c.ikL = c.ikR = 0; c.upR = 0; c.hx = q * 0.3; c.hz = -0.06 * u; c.hy = hipsY - 0.13 * u; c.hrx = 0.22; c.hry = c.hrz = 0; c.srx = -0.06; c.crx = -0.1 + q; c.nrx = 0.1; c.fLx = 0.27 * u; c.fRx = -0.27 * u; c.fLy = c.fRy = an; c.fLz = 0.12 * u; c.fRz = -0.22 * u; c.fLp = c.fRp = 0; c.fLw = c.fRw = 0.35; c.kL = c.kR = 0.35; c.aLx = -0.25 + q; c.aLz = 1.55; c.eL = 0.35; c.aRx = -0.25 - q; c.aRz = 1.55; c.eR = 0.35; c.aLy = c.aRy = -0.6; c.wL = c.wR = 0.7; },
    point(c) { const y = S.lw * S.ly; c.ikR = 0; c.upR = 0; c.aRx = -1.48 + S.lw * S.lp * 0.8 + 0.02 * sin(S.t * 1.9); c.aRz = 0.06; c.eR = 0.08; c.cry = clamp(y, -0.9, 0.9) * 0.5 + 0.2; c.sry = clamp(y, -0.9, 0.9) * 0.3; c.aRy = 0; c.wR = -0.1; c.srx = 0.04; },
  };
  Object.assign(POSES, {
    // on the ground, back against a wall, knees up, forearms on the knees; the right hand holds something out
    ground(c) { const b = sin(S.t * 1.2); c.ikL = 0; c.upR = 0; c.hx = 0; c.hz = -0.06 * u; c.hy = 0.115 * u; c.hrx = -0.3; c.hry = 0; c.hrz = 0; c.srx = 0.16; c.crx = 0.3 + 0.015 * b; c.nrx = c.nrx * 0.6 + 0.06; c.fLx = 0.14 * u; c.fRx = -0.13 * u; c.fLy = c.fRy = an; c.fLz = Lg * 0.53; c.fRz = Lg * 0.47; c.fLp = c.fRp = 0; c.fLw = 0.3; c.fRw = 0.2; c.kL = 0.22; c.kR = 0.12; c.ikL = 1; c.iLx = 0.1 * u; c.iLy = l1 * 0.98 + 0.04 * u; c.iLz = 0.5 * u; c.elb = 0.5; c.wL = -0.35; c.gL = 0.25; c.ikR = 1; c.iRx = -0.17 * u; c.iRy = l1 * 0.95 + 0.075 * u + 0.006 * b; c.iRz = 0.5 * u; c.wR = 0; },
    // seated at a keyboard
    play(c) { POSES.sit(c); const q = S.t * 2.1, a = sin(q * 0.37 + 1), b = sin(q * 0.29); c.hy = 0.47 + 0.09 * u; c.srx = 0.1 + 0.05 * sin(q * 0.5); c.crx = 0.14 + 0.05 * sin(q * 0.5 + 0.6); c.srz = 0.05 * sin(q * 0.25); c.crz = 0.05 * sin(q * 0.25 - 0.4); c.cry = 0.08 * a; c.nrx = 0.1 + 0.09 * sin(q * 0.5 + 1.2); c.nrz = 0.1 * sin(q * 0.25 + 0.8); c.nry = 0.14 * sin(q * 0.21); c.ikL = c.ikR = 1; c.elb = 0.35; c.iLx = (0.17 + 0.07 * a) * u; c.iRx = (-0.17 + 0.08 * b) * u; c.iLy = 0.79 + 0.02 * max(0, sin(q * 2)); c.iRy = 0.79 + 0.02 * max(0, sin(q * 2 + 2)); c.iLz = c.iRz = 0.46 * u; c.wL = -0.12 - 0.1 * sin(q * 2); c.wR = -0.12 - 0.1 * sin(q * 2 + 2); c.twL = -1.35; c.twR = -1.35; c.ply = 1; c.gL = c.gR = 0.12; c.upR = 0; c.fLz += 0.06 * sin(q * 0.5) * u; c.fRz += 0.05 * sin(q * 0.43) * u; },
    listen(c) { const k = sin(S.t * 0.8); c.upR = 0; c.ikR = 1; c.elb = 0.75; c.iRx = -0.2 * u; c.iRy = R.T(1.41); c.iRz = 0.2 * u; c.wR = 0.12; c.twR = 0.5; c.gR = 0.06; c.nrz = 0.26 + 0.02 * k; c.nry = 0.3; c.nrx = 0.1; c.crz = 0.05; c.srz = 0.03; c.srx = 0.05; },
    bless(c) { const k = sin(S.t * 1.1); c.upR = 0; c.ikR = 1; c.elb = 0.35; c.iRx = -0.235 * u; c.iRy = R.T(1.4) + 0.008 * k; c.iRz = 0.3 * u; c.wR = 0.05; c.twR = 1.35; c.bls = 1; c.gR = 0; c.nrx += 0.04; },
  });
  const env = { t: 0, g: 0, p: 0, r: 0, talk: 0, look: 0, foot, v: 0 };

  return function update(dt, s = {}) {
    dt = min(dt || 0, 0.1); const grounded = s.grounded !== false; S.t += dt; S.f++; const t = S.t, ts = t * slow, v0 = S.v;
    S.v = damp(S.v, max(0, s.speed || 0), 16, dt); if (S.v < 0.01) S.v = 0; S.acc = damp(S.acc, dt > 0 ? clamp((S.v - v0) / dt, -14, 14) : 0, 7, dt); S.turn = damp(S.turn, clamp(s.turn || 0, -6, 6), 7, dt); S.wind = damp(S.wind, s.wind || 0, 2, dt); S.vane = damp(S.vane, s.vane || 0, 5, dt);
    const vn = S.v / vs, run = smooth(2.1, 3.6, vn); S.g = damp(S.g, smooth(0.05, 0.55, vn), 12, dt); S.r = damp(S.r, run, 7, dt); const g = S.g, r = S.r;
    stride = Lg * (0.95 + 0.37 * vn + 0.8 * run) * mix(G.stride, sqrt(G.stride), r); stance = mix(0.6, 0.3, r) + (1 - r) * 0.04 * G.heavy; lift = Lg * mix(0.105, 0.36, r) * G.lift * (0.5 + 0.5 * smooth(0.2, 1.4, vn));
    if (S.v > 0) S.p = (S.p + S.v / stride * dt) % 1; const p = S.p, w2 = TAU * p; S.air = damp(S.air, grounded ? 0 : 1, grounded ? 14 : 9, dt); S.vy = damp(S.vy, s.vy || 0, 12, dt);
    if (!grounded) { S.wasAir = true; S.airVy = min(S.airVy, s.vy || 0); } else if (S.wasAir) { S.wasAir = false; S.sqv -= clamp(-S.airVy * 0.16 + 0.35, 0.3, 1.9); S.airVy = 0; }
    { const n = Math.ceil(dt / 0.012); for (let i = 0; i < n; i++) { const h = dt / n; S.sqv += (-150 * S.sq - 17 * S.sqv) * h; S.sq += S.sqv * h; } S.sq = max(S.sq, -0.24); }
    S.talk = damp(S.talk, s.talk ? 1 : 0, 6, dt);
    let wantL = 0; // where to look, in root space
    if (s.look) { R.root.updateWorldMatrix(true, false); V1.copy(s.look).applyMatrix4(M4.copy(R.root.matrixWorld).invert()); const yaw = atan2(V1.x, V1.z); wantL = abs(yaw) > 2.5 ? 0 : 1; S.ly = damp(S.ly, clamp(yaw, -1.22, 1.22), 6, dt); S.lp = damp(S.lp, clamp(-atan2(V1.y - C.height * 0.92, hypot(V1.x, V1.z)), -0.7, 0.6), 6, dt); } S.lw = damp(S.lw, wantL, 5, dt);

    for (const k of CH) c[k] = 0; env.t = ts; env.g = g; env.p = p; env.r = r; env.talk = S.talk; env.look = S.lw; env.v = vn;
    // ---- idle
    const br = sin(ts * 1.55), calm = 1 - g, sh = noise1(ts * 0.8, seed) * calm, wd = 0.1 * G.width * u;
    c.hy = hipsY - 0.018 * u; c.hx = sh * 0.045 * u; c.hrz = sh * 0.07; c.hry = noise1(ts * 0.3, seed + 5) * 0.05 * calm; c.srz = -sh * 0.05; c.crz = -sh * 0.045; c.crx = 0.018 * br * calm + 0.015; c.srx = 0.01 * br * calm; c.cry = noise1(ts * 0.45, seed + 9) * 0.08 * calm; c.nry = noise1(ts * 0.55, seed + 2) * 0.32 * calm * (1 - S.lw); c.nrx = noise1(ts * 0.7, seed + 7) * 0.07 * calm - 0.01 * br; c.nrz = noise1(ts * 0.4, seed + 3) * 0.05;
    c.aLx = 0.03 + 0.012 * br; c.aRx = -0.02 + 0.012 * br; c.aLz = c.aRz = 0.085 + 0.012 * br; c.eL = 0.2; c.eR = 0.24; c.gL = 0.1; c.gR = 0.12;
    c.fLx = wd; c.fRx = -wd; c.fLy = c.fRy = an; c.fLz = 0.045 * u; c.fRz = -0.045 * u; c.fLw = G.toe + 0.1; c.fRw = G.toe + 0.16; c.kL = 0.12; c.kR = 0.15; if (def.idle) { for (const k of CH) tmpP[k] = c[k]; def.idle(tmpP, env); for (const k of CH) c[k] = mix(c[k], tmpP[k], calm); }
    // ---- gait
    if (g > 0.001) {
      const mv = cos(w2 - PI * stance), step2 = cos(2 * w2 - TAU * stance), wx = mix(0.062, 0.035, r) * G.width * u, tr = 4 * g * calm * 0.03 * u, fw = G.toe * 0.6; let f = foot(p);
      c.fLx = mix(c.fLx, wx, g); c.fLy = mix(an, f.y, g) + tr * max(0, sin(w2)); c.fLz = mix(c.fLz, f.z, g); c.fLp = f.pitch * g; c.fLw = mix(c.fLw, fw, g); c.kL = mix(c.kL, 0.05, g); f = foot((p + 0.5) % 1);
      c.fRx = mix(c.fRx, -wx, g); c.fRy = mix(an, f.y, g) + tr * max(0, -sin(w2)); c.fRz = mix(c.fRz, f.z, g); c.fRp = f.pitch * g; c.fRw = mix(c.fRw, fw, g); c.kR = mix(c.kR, 0.05, g);
      const hv = G.heavy * (1 - r) * exp(-((p % 0.5) * 2) * 9) * 0.03, A = mix(0.27 + 0.08 * min(vn, 2), 0.95, r) * G.arm, cp = cos(w2 - 0.25), ap = cos(w2 - 0.1);
      c.hy -= g * u * (mix(0.02, 0.078, r) + hv - mix(0.022, -0.042, r) * G.bob * step2); c.hx += g * mix(0.024, 0.012, r) * G.sway * mv * u; c.hrz += g * 0.045 * G.roll * mv; c.hry += -g * mix(0.13, 0.24, r) * cp * min(1, G.stride); c.hrx += g * (mix(0.03, 0.15, r) * G.lean + 0.012 * step2);
      c.srz -= g * 0.04 * G.roll * mv; c.crz -= g * 0.035 * G.roll * mv; c.sry += g * mix(0.1, 0.2, r) * cp; c.cry += g * mix(0.12, 0.3, r) * cp * (0.5 + 0.5 * G.arm); c.srx += g * 0.06 * r; c.crx += g * (0.08 * r + 0.015 * step2); c.nry -= g * mix(0.08, 0.24, r) * cp * 0.9; c.nrx -= g * (0.2 * r * G.lean + 0.015 * step2); c.nrz += g * 0.03 * G.roll * mv;
      c.aLx = mix(c.aLx, A * ap - 0.06 + 0.12 * r, g); c.aRx = mix(c.aRx, -A * ap - 0.06 + 0.12 * r, g); c.eL = mix(c.eL, mix(0.28 - 0.2 * ap * G.arm, 1.5 - 0.28 * ap, r), g); c.eR = mix(c.eR, mix(0.28 + 0.2 * ap * G.arm, 1.5 + 0.28 * ap, r), g); c.aLz = mix(c.aLz, mix(0.08, 0.17, r), g); c.aRz = mix(c.aRz, mix(0.08, 0.17, r), g); c.aLy = mix(c.aLy, 0.35 * r + max(0, -ap) * 0.2, g); c.aRy = mix(c.aRy, 0.35 * r + max(0, ap) * 0.2, g);
    }
    if (def.any) def.any(c, env);
    // ---- in the air
    if (S.air > 0.002) { const up = smooth(-3, 3, S.vy), ar = 0.5 + 0.5 * G.arm, M = (k, a, b) => { c[k] = mix(c[k], mix(a, b, up), S.air); }; M('fLy', an + 0.1 * Lg, an + 0.36 * Lg); M('fLz', 0.12 * Lg, 0.26 * Lg); M('fLp', 0.1, 0.35); M('fRy', an + 0.05 * Lg, an + 0.2 * Lg); M('fRz', -0.12 * Lg, -0.36 * Lg); M('fRp', 0.4, 0.95); M('hy', hipsY + 0.01 * u, hipsY + 0.01 * u); M('srx', 0.1, 0.05); M('crx', 0.16, 0.0); M('hrx', 0.06, 0.12); M('hry', 0.1, 0.1); M('cry', -0.15, -0.15); M('aLx', -0.5, 0.5); M('aLz', 1.25 * ar, 0.5 * ar); M('eL', 0.5, 1.0); M('aRx', -0.35, -1.1); M('aRz', 1.2 * ar, 0.35 * ar); M('eR', 0.55, 1.1); }
    // ---- poses
    let now = s.pose && POSES[s.pose] ? s.pose : null; if (def.ground && (now === 'sit' || (!now && def.ground > 1 && S.v < 0.2))) now = 'ground'; if (now && P[now] === undefined) P[now] = 0;
    for (const k in P) { const on = k === now, fast = k === 'throw' || k === 'hurt'; S.pr[k] = clamp((S.pr[k] || 0) + (on ? 1 : -1) * dt / (fast ? (on ? 0.13 : 0.3) : 0.42)); P[k] = smooth(0, 1, S.pr[k]); if (!on && S.pr[k] <= 0) { delete P[k]; continue; } S.pt[k] = on ? s.poseT || 0 : (S.pt[k] || 0) + dt; for (const q of CH) tmpP[q] = c[q]; POSES[k](tmpP, S.pt[k]); for (const q of CH) c[q] = mix(c[q], tmpP[q], P[k]); }
    const seated = max(P.down || 0, P.sit || 0, P.kneel || 0, P.pick || 0, P.ground || 0, P.play || 0);
    // ---- layers on top: lean, landing, vane, talk, look
    const ln = clamp(S.acc * 0.014, -0.16, 0.16) * G.lean * (1 - seated), tl = clamp(-S.turn * (0.012 + 0.012 * min(S.v, 6)), -0.3, 0.3) * (1 - seated); c.hrx += ln * 0.6; c.srx += ln * 0.5; c.nrx -= ln * 0.5; c.hrz += tl * 0.7; c.srz += tl * 0.3; c.nrz -= tl * 0.5; c.nry += clamp(S.turn * 0.07, -0.35, 0.35) * (1 - S.lw); c.cry += clamp(S.turn * 0.03, -0.15, 0.15);
    c.hy += S.sq * u; c.srx -= S.sq * 0.9; c.crx -= S.sq * 0.8; c.aLz -= S.sq * 0.9; c.aRz -= S.sq * 0.9; c.nrx += S.sq * 0.6; c.sry += S.vane * 0.75; c.cry += S.vane * 0.25; c.nry -= S.vane * 0.25;
    if (S.talk > 0.002) {
      const k = S.talk, n1 = sin(t * 5.3) * 0.5 + sin(t * 3.1 + 1) * 0.5, q = k * smooth(-0.35, 0.35, sin(t * 0.83 + seed)) * (1 - max(P.pick || 0, P.throw || 0, P.hold || 0, P.point || 0, P.bless || 0, P.listen || 0, P.play || 0, (P.down || 0) * 0.7)) * (1 - min(1, c.ikR)) * (1 - g * 0.6); c.nrx += k * (0.055 * n1 + 0.02); c.nrz += k * 0.04 * sin(t * 2.3); c.crx += k * 0.02 * sin(t * 2.9);
      if (def.jawTalk) { c.eL = mix(c.eL, 1.35 + 0.3 * sin(t * 3.7), k * 0.8); c.aLx = mix(c.aLx, -0.55 + 0.2 * sin(t * 2.6), k * 0.8); c.aLy = mix(c.aLy, -0.1 + 0.3 * sin(t * 1.9), k * 0.8); } // his free hand is the left
      else { const f = q * (1 - c.upR * 0.8); c.aRx = mix(c.aRx, -0.62 + 0.16 * sin(t * 3.4), f); c.eR = mix(c.eR, 1.25 + 0.28 * sin(t * 4.1 + 1), f); c.aRy = mix(c.aRy, -0.12 + 0.3 * sin(t * 2.2), f); c.aRz = mix(c.aRz, 0.2, f); c.wR = mix(c.wR, 0.25 * sin(t * 4.1), f); c.gR = mix(c.gR, 0.05, f); c.twR = mix(c.twR, 0.5 + 0.4 * sin(t * 1.7), f); }
    }
    if (S.lw > 0.002) { const y = S.ly - (c.hry + c.sry + c.cry) * 0.85, k = S.lw; c.nry = mix(c.nry, clamp(y, -1.22, 1.22) * 0.8, k); c.cry += clamp(y, -1.2, 1.2) * 0.18 * k; c.nrx = mix(c.nrx, S.lp - (c.hrx + c.srx + c.crx) * 0.85 + c.nrx * 0.2, k); }

    // ---- apply: spine, legs, arms
    pH.set(c.hx, c.hy, c.hz); qe(qH, c.hrx, c.hry, c.hrz); B.hips.position.copy(pH); B.hips.quaternion.copy(qH);
    qe(B.spine.quaternion, c.srx, c.sry, c.srz); qS.copy(qH).multiply(B.spine.quaternion); pS.copy(rest.spine).applyQuaternion(qH).add(pH);
    qe(B.chest.quaternion, c.crx, c.cry, c.crz); qC.copy(qS).multiply(B.chest.quaternion); pC.copy(rest.chest).applyQuaternion(qS).add(pS);
    qe(B.head.quaternion, c.nrx, c.nry, c.nrz); B.armL.position.y = rest.armL.y + 0.0035 * br * u; B.armR.position.y = rest.armR.y + 0.0035 * br * u;
    for (let i = 0; i < 2; i++) {
      const L = i === 0, sg = L ? 1 : -1, S1 = L ? 'L' : 'R', fw = (L ? c.fLw : c.fRw) * sg, kk = (L ? c.kL : c.kR) * sg, ak = L ? ankL : ankR; ak.set(L ? c.fLx : c.fRx, L ? c.fLy : c.fRy, L ? c.fLz : c.fRz); tmpJ.copy(rest['leg' + S1]).applyQuaternion(qH).add(pH);
      const qk = ik(tmpJ, ak.x, ak.y, ak.z, l1, l2, kk + fw * 0.3, 0.02 + (P.down || 0) * 0.8, 1, 1, qH, B['leg' + S1], B['shin' + S1], 1, L ? kneeL : kneeR); B['foot' + S1].quaternion.copy(qk).invert().multiply(qe(Q3, L ? c.fLp : c.fRp, fw, 0));
    }
    if (R.flute) { const k = 1 - S.talk, h = R.at.head, ch = R.at.chest, f = R.fl0; V1.set(f[0] - h[0], f[1] - h[1], f[2] - h[2]).applyQuaternion(B.head.quaternion); V1.x += h[0] - ch[0]; V1.y += h[1] - ch[1]; V1.z += h[2] - ch[2]; R.flute.position.set(f[0] - ch[0], f[1] - ch[1] - 0.17 * u, f[2] - ch[2] + 0.03 * u).lerp(V1, k); R.flute.quaternion.identity().slerp(B.head.quaternion, k); fp.copy(R.flute.position).applyQuaternion(qC).add(pC); }
    for (let i = 0; i < 2; i++) {
      const L = i === 0, sg = L ? 1 : -1, S1 = L ? 'L' : 'R', A = B['arm' + S1], F = B['fore' + S1], Hn = B['hand' + S1], w = clamp(L ? c.ikL : c.ikR), wr = L ? c.wL : c.wR, up = L ? 0 : clamp(c.upR); qe(A.quaternion, L ? c.aLx : c.aRx, L ? -c.aLy : c.aRy, L ? c.aLz : -c.aRz, 'XYZ'); F.quaternion.setFromAxisAngle(AX, -(L ? c.eL : c.eR)); const tw = (L ? -c.twL : c.twR);
      if (w > 0.002) { let x = L ? c.iLx : c.iRx, y = L ? c.iLy : c.iRy, z = L ? c.iLz : c.iRz; if (R.flute) { const k = P.pick || 0; V1.set(sg * 0.125 * u, -0.055 * u, -0.028 * u).applyQuaternion(qC).add(fp); x = mix(V1.x, x, k); y = mix(V1.y, y, k); z = mix(V1.z, z, k); } tmpJ.copy(A.position).applyQuaternion(qC).add(pC); ik(tmpJ, x, y, z, a1, a2, sg * (0.35 + c.elb), -1, -0.55 + 0.5 * c.elb, -1, qC, A, F, w, tmpK); }
      if (abs(tw) > 0.001) F.quaternion.multiply(Q1.setFromAxisAngle(AY, tw * 0.55)); Hn.quaternion.setFromAxisAngle(AX, -wr - (R.flute ? 0.5 * w : 0)); if (abs(tw) > 0.001) Hn.quaternion.premultiply(Q1.setFromAxisAngle(AY, tw * 0.45)); if (up > 0.002) { Q1.copy(qC).multiply(A.quaternion).multiply(F.quaternion).invert(); Q1.multiply(qe(Q2, c.tRx, 0, c.tRz, 'XYZ')).multiply(QUP); Hn.quaternion.slerp(Q1, up); }
      if (B['fa' + S1]) { // fingers: g closes the fist, bls folds the last two for a blessing, ply works them on the keys
        const g = L ? c.gL : c.gR, bl = L ? 0 : c.bls, y = c.ply, k = i => 0.03 * sin(t * 0.9 + i * 2 + seed) + y * 0.26 * max(0, sin(t * 7.3 + i * 2.1 + (L ? 1.3 : 0))), a = mix(0.16 + 1.3 * g, 0.02, bl) + k(0), b = mix(0.24 + 1.45 * g, 0.06, bl) + k(1), a2 = mix(0.2 + 1.32 * g, 1.35, bl) + k(2), b2 = mix(0.28 + 1.45 * g, 1.5, bl) + k(3);
        B['fa' + S1].rotation.z = -sg * a; B['ga' + S1].rotation.z = -sg * b; B['fb' + S1].rotation.z = -sg * a2; B['gb' + S1].rotation.z = -sg * b2; B['th' + S1].rotation.set(0.35 * max(g, bl), sg * 0.5 * max(g, bl * 1.2), -sg * (0.1 + 0.55 * g + 0.5 * bl));
      }
    }
    if (R.human) { // eyes: they lead the head, wander a little, and blink
      if ((S.en -= dt) < 0) { S.en = 0.5 + rb() * 2.4; const k = def.gaze ?? 1; S.eyT = (rb() - 0.5) * 0.3 * k; S.epT = (rb() - 0.5) * 0.14 * k; } if ((S.bn -= dt) < 0) { S.bn = (rb() < 0.15 ? 0.25 : 2 + rb() * 4) * (def.blink ?? 1); S.bl = 1; }
      S.bl = max(0, S.bl - dt / 0.17); const k = S.lw, ry = clamp(S.ly - (c.hry + c.sry + c.cry + c.nry), -0.55, 0.55) * k, rp = clamp(S.lp - (c.hrx + c.srx + c.crx + c.nrx), -0.35, 0.35) * k; S.ey = damp(S.ey, ry + S.eyT * (1 - 0.7 * k), 28, dt); S.ep = damp(S.ep, rp + S.epT * (1 - 0.7 * k), 28, dt);
      const bl = sin(PI * clamp(S.bl)), cl = clamp(max(bl, def.lid || 0, c.lid, 0.9 * (P.hurt || 0) * (S.pt.hurt < 0.4 ? 1 : 0.2), 0.75 * (P.down || 0))); for (const q of ['L', 'R']) { B['eye' + q].rotation.set(S.ep, S.ey, 0); B['lid' + q].rotation.x = mix(clamp(S.ep * 0.6, -0.1, 0.3), 0.84, cl); }
      B.jaw.rotation.x = 0.13 * S.talk * clamp(sin(t * 11.3) * 0.5 + sin(t * 7.1) * 0.45 + 0.28) + 0.1 * (P.hurt || 0) + c.jw;
    }
    if (B.toolL) { const k = max(0.001, P.pick || 0); B.toolL.scale.setScalar(k); B.toolR.scale.setScalar(k); }
    if (R.bag) { R.bag.position.set(-0.3 * u, 0.03 * g, -0.42); R.bag.rotation.set(-0.32 * g, 0, 0.03 * sin(w2) * g); }
    if (R.wheel) R.wheel.rotation.z -= (0.15 + S.v * 1.6) * dt; if (R.jaw && !R.human) R.jaw.rotation.x = 0.03 + (def.jawTalk || 0) * S.talk * max(0, sin(t * 11) * 0.5 + sin(t * 7.3) * 0.5 + 0.25) + (P.hurt || 0) * 0.4 + 0.02 * max(0, br);
    if (dt > 0) secondary(dt, w2, seated);
  };

  // ---- cloth, hair, tail
  function secondary(dt, w2, seated) {
    const K = R.cloth, t = S.t, W = S.wind, n = max(1, Math.ceil(dt / 0.02)), h = dt / n;
    if (K) {
      Q1.copy(qH).invert(); const L = [kneeL, kneeR, ankL, ankR].map(v => v.clone().sub(pH).applyQuaternion(Q1)), off = K.y0 - hipsY, len = K.y0 - K.yb, wy = pH.y + off;
      // angle a panel must open so that a point of a leg stays behind it
      const full = K.open ? 1 : 1.12, need = (v, q, rad) => { const d = (v.x * q.ux + v.z * q.uz) * full, l = abs(v.x * q.uz - v.z * q.ux), dep = off - v.y; if (dep < 0.04) return d > 0 ? 1.3 * (1 - smooth(0.14, 0.42, l)) : -1; return (atan2(d + rad - q.rx, dep) - K.flare) * (1 - smooth(0.1, 0.36, l / u)); };
      const long = K.lv === 1 && K.yb < R.kn * 0.9, gmin = wy < len ? Math.acos(clamp((wy - 0.02) / (len * 1.02))) - K.flare : -1, air = S.air * clamp(-S.vy * 0.07 + 0.12, 0, 0.55);
      for (let i = 0; i < K.n; i++) {
        const q = K.P[i]; let nd = max(need(L[0], q, K.legR), need(L[1], q, K.legR)); if (!K.open) nd += 0.16 * (P.hold || 0) * (q.uz > -0.1 ? 1 : 0); const low = gmin * (0.45 + 0.55 * abs(q.uz)); const front = K.open && (i === 0 || i === K.n - 1) ? 1 : 0, part = front * clamp(nd, 0, mix(1, 0.4, seated)); nd = max(front ? nd * mix(0.45, 0.6, seated) : nd, low); if (long) nd = max(nd, need(L[2], q, K.legR * 0.7) * 0.92, need(L[3], q, K.legR * 0.7) * 0.92);
        const gust = W * K.light * (0.1 + 0.13 * sin(t * 2.3 + i * 1.1) + 0.08 * sin(t * 4.7 + i * 2.3)), drag = -q.uz * min(0.42, S.v * 0.055) * K.light, target = max(-0.06 + gust * (0.6 - 0.6 * q.uz) + drag + air + K.back * max(0, -q.uz) * (1 - seated) + 0.012 * sin(t * 1.3 + i * 2), nd), ts = clamp(S.turn * 0.05, -0.25, 0.25) - c.hry * 0.35 + W * 0.05 * sin(t * 1.9 + i) - (i === 0 ? 1 : -1) * part * 3.4;
        for (let j = 0; j < n; j++) { q.va += (K.stiff * (target - q.a) - 11 * q.va) * h; q.a += q.va * h; q.vs += (60 * (ts - q.s) - 9 * q.vs) * h; q.s += q.vs * h; } if (q.a < nd) { q.a = damp(q.a, nd, 40, dt); if (q.va < 0) q.va = 0; } q.a = clamp(q.a, -0.35, 1.7);
        q.b.quaternion.setFromAxisAngle(q.ax, q.a).premultiply(Q2.setFromAxisAngle(AY, -q.s * 0.35));
        if (K.lv === 2) {
          const f = K.flare + q.a, d1 = K.y0 - K.y1, y1 = off - d1 * cos(f), rx = q.rx + d1 * sin(f), nn = v => { const d = v.x * q.ux + v.z * q.uz, l = abs(v.x * q.uz - v.z * q.ux), dep = y1 - v.y; return dep < 0.03 ? -1 : (atan2(d + K.legR * 0.75 - rx, dep) - f) * (1 - smooth(0.12, 0.38, l / u)); };
          let t2 = max(clamp(-q.va * 0.07 - q.a * 0.35 + gust * 0.8 + drag * 0.9 + air * 0.5, -0.9, 0.8), min(max(nn(L[2]), nn(L[3]), front ? -1 : max(nn(L[0]), nn(L[1]))), 0.7)); if (seated > 0.01) t2 = mix(t2, clamp(1.35 - f, -0.6, 1.2) * smooth(0.5, 0.05, (wy - d1 * cos(f)) / u), seated);
          for (let j = 0; j < n; j++) { q.v2 += (K.stiff * 0.9 * (t2 - q.a2) - 9 * q.v2) * h; q.a2 += q.v2 * h; } q.a2 = clamp(q.a2, -1.1, 1.3); q.b2.quaternion.setFromAxisAngle(q.ax, q.a2);
        }
      }
    }
    const step2 = cos(2 * w2 + 0.6) * S.g, g = S.g;
    for (const ch of R.chains) for (let i = 0, o = ch.o; i < ch.b.length; i++) {
      const a = ch.a[i], b = ch.b[i]; let tx, ty = 0, tz = 0, k = o.k, d = o.d;
      if (o.tail) {
        const am = 0.09 + 0.05 * min(S.v, 3), dn = P.down || 0, sit = max(P.sit || 0, P.kneel || 0, P.pick || 0, P.ground || 0); k = 55; d = 11;
        ty = am * (sin(t * mix(1.1, 0.6, g) - i * 0.75) * (1 - g) * 1.3 + sin(w2 - i * 0.8) * g * 1.2) - clamp(S.turn * 0.12, -0.3, 0.3); tx = -0.015 * step2 + (i === 0 ? 0.1 * S.r - 0.55 * dn - 0.4 * sit - c.hrx * 0.8 : i === 1 ? 0.04 * S.r - 0.28 * dn : 0.02 * sin(t * 0.9 + i)) + S.air * 0.05 * (i - 1.5);
      } else {
        const sw = o.sway || 0; tx = (o.lift || 0) * min(S.v, 6) * (i === 0 ? 1.2 : 0.7) + (o.bounce || 0.12) * step2 * (0.4 + 0.2 * S.v) + W * sw * (1.5 + sin(t * 2.7 - i)) + sw * 0.35 * sin(t * 1.4 - i * 0.8) + S.air * clamp(-S.vy * 0.06, -0.3, 0.5); // positive x swings a hanging thing backwards
        tz = clamp(S.turn * 0.06, -0.3, 0.3) + W * sw * sin(t * 1.9 - i * 0.9) + (o.bounce ? 0.06 : 0.036) * sin(w2) * g; if (o.sag) { if (i === 0) tx -= (c.nrx + c.crx * 0.5 + c.srx * 0.5) * 0.8; tx = max(tx, -0.35); } if (o.apron) tx = min(tx, 0) - max(0, max(kneeL.z, kneeR.z) - pH.z - 0.24 * u) * 1.9 - 0.05;
      }
      for (let j = 0; j < n; j++) { a.vx += (k * (tx - a.x) - d * a.vx) * h; a.x += a.vx * h; a.vy += (k * (ty - a.y) - d * a.vy) * h; a.y += a.vy * h; a.vz += (k * (tz - a.z) - d * a.vz) * h; a.z += a.vz * h; }
      if (o.hang && i === 0) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(Q1).invert(); R.root.getWorldQuaternion(Q2); b.quaternion.copy(Q1).multiply(Q2).multiply(qe(Q3, a.x, 0, a.z)); } else b.rotation.set(a.x, a.y, a.z);
    }
  }
}

// ------------------------------------------------------------------ public: one character
export function makeCharacter(kind, opts = {}) {
  if (!KINDS[kind]) { console.warn('chars: unknown kind ' + kind); kind = 'folk'; }
  const { R, def } = KINDS[kind](opts), height = def.height || R.H, ghost = def.ghost ? { value: 1 } : null, own = ghost ? { body: figureMaterial(false, ghost), hair: figureMaterial(true, ghost) } : null; R.build(height, kind, own || MATS); R.root.name = kind;
  const headO = new THREE.Object3D(), ha = R.at.head, e = def.eye || [0, 0, 0]; headO.name = 'headCentre'; headO.position.set(R.hc[0] - ha[0] + e[0], R.hc[1] - ha[1] + e[1], R.hc[2] - ha[2] + e[2]); R.b.head.add(headO);
  const handO = new THREE.Object3D(); handO.name = 'handR'; if (R.b.handR) { handO.position.set((R.human || R.fist ? 0.026 : 0.02) * R.u, -0.09 * R.u, 0.004); R.b.handR.add(handO); } else R.root.add(handO);
  const C = { root: R.root, height, head: headO, handR: handO, flame: R.flame || null, kind, dispose: () => { R.dispose(); if (own) { own.body.dispose(); own.hair.dispose(); } } };
  const off = { cabeza: 0.012, susona: 0.01, lagarto: 0.03, vieja: 0.02, familiar: 0.02 }[kind], gm = R.meshes.glow; let gk = -1, want = kind === 'cabeza' || kind === 'susona' ? 0 : 1, ft = 0;
  if (ghost) C.setGlow = k => { ghost.value = clamp(k, 0, 2); };
  else if (off && gm) {
    const col = gm.geometry.attributes.color, base = col.array.slice(), paint = k => { if (abs(k - gk) < 0.004) return; gk = k; for (let i = 0; i < base.length; i++) col.array[i] = base[i] * k + off * (1 - k); col.needsUpdate = true; };
    C.setGlow = k => { want = clamp(k); paint(want); }; C.flicker = dt => { ft += dt; paint(want * (0.88 + 0.09 * sin(ft * 11) * sin(ft * 3.7) + 0.05 * sin(ft * 23))); }; paint(want);
  } else C.setGlow = () => {};
  const anim = def.still ? stillAnimator(R, def, C) : humanAnimator(R, def, C); C.update = (dt, s) => { anim(dt, s); if (def.flicker && want > 0 && C.flicker) C.flicker(dt); };
  C.update(1 / 60, {}); return C;
}
const makeSierpe = null, stillAnimator = null;

// ------------------------------------------------------------------ preview
const CAST = ['espe', 'madeja', 'maese', 'lagarto', 'giganta', 'inquisidor', 'familiar', 'mendigo', 'tieso', 'amolao', 'chiflo', 'vieja', 'folk', 'mateo', 'cabeza', 'susona'];
export function demo(_T, M, view, query) {
  const g = new THREE.Group(), n = (k, d) => query.has(k) ? +query.get(k) : d, ticks = [], seed = n('seed', 1), above = query.has('above'), pose = query.get('pose'), opts = { seed, above, sit: query.has('sit'), rank: query.get('rank') || undefined };
  const st = { speed: n('speed', 0), pose, poseT: 0, talk: query.has('talk'), wind: n('wind', 0.15), vane: n('vane', 0), turn: n('turn', 0), grounded: !query.has('vy'), vy: n('vy', 0), look: query.has('look') ? new THREE.Vector3(...query.get('look').split(',').map(Number)) : null };
  const add = (k, x, o = {}, z = 0) => { const c = makeCharacter(k, o); c.root.position.set(x, 0, z); g.add(c.root); if (query.has('glow')) c.setGlow(n('glow', 1)); ticks.push((dt, t) => { st.poseT = n('poseT', t); c.update(dt, st); }); return c; };
  if (view === 'sierpe' || view === 'cuelebre') {
    const S = makeSierpe({ length: n('length', 26), segments: n('segments', 44), wings: !query.has('nowings') }), p = new THREE.Vector3(), d = new THREE.Vector3(), mood = query.get('mood') || 'prowl', still = mood === 'sleep' || mood === 'stunned' || mood === 'grant', at = (t, o) => o.set(7 * sin(t * 0.33), 1.25, 5 * sin(t * 0.66)), go = (q, dt, m) => { at(q, p); at(q + 0.05, d).sub(p).normalize(); S.update(dt, p, d, m); };
    g.add(S.root); for (let k = 0; k < 16; k += 0.05) go(k, 0.05, 'prowl'); if (still) for (let k = 0; k < 8; k += 0.05) go(16, 0.05, mood); ticks.push((dt, t) => go(16 + (still ? 0 : t), dt, mood)); g.userData.S = S;
  } else if (view === 'lineup' || !view) CAST.filter(k => KINDS[k]).forEach((k, i, a) => add(k, (i - (a.length - 1) / 2) * 1.3, { seed: 2 }));
  else if (view === 'crowd') { const k = query.get('of') || 'folk'; for (let i = 0; i < n('n', 24); i++) add(k, (i % 8 - 3.5) * 1.05, { ...opts, seed: seed + i }, -floor(i / 8) * 1.3); }
  else add(view, 0, opts);
  g.userData.tick = (dt, t) => ticks.forEach(f => f(dt, t)); return g;
}
