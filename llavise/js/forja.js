// Iron and fire of the Office: the white lanterns on their poles and the braziers, with turned feet, rings and glazing bars, and flames that move.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three-addons/utils/BufferGeometryUtils.js';
import { fine, half, plainOf, dice } from './fino.js';

const PI = Math.PI, v2 = p => new THREE.Vector2(p[0], p[1]), seg = n => fine() ? half() ? Math.round(n * 0.55) : n : Math.max(6, Math.round(n * 0.4));
const lathe = (p, n) => new THREE.LatheGeometry(p.map(v2), n);
// the same with four flat sides, their faces to the front and to the sides; the radius is to the middle of a side
const cuadro = p => { const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r * Math.SQRT2, y)), 4, PI / 4).toNonIndexed(); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; };
const bar = (a, b, r, n = 4) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1, true); g.translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(A.x, A.y, A.z); };
const join = L => mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));

const FAROL = new Map();
/** The iron and the glass of the Office's lantern on its pole. h: height of the foot of the light, s: half the width of the glass at the top. hand: a plain staff, to be carried; or 'cuelga', none, it hangs from a rod that goes up to y `up`. */
export function farolGeo(h, s, hand = false, up = 0) {
  const key = h + ':' + s + ':' + hand + ':' + up; let A = FAROL.get(key);
  if (!A) {
    const f = Math.min(1.35, s / 0.14), top = s * 2.1, a = s * 0.72, L = [];
    if (hand === 'cuelga') { L.push(lathe([[0.001, h - 0.11], [0.014, h - 0.1], [0.018, h - 0.085], [0.01, h - 0.07], [0.02, h - 0.055], [0.05, h - 0.045]], seg(12))); const y = h + top + s * 1.95; L.push(new THREE.TorusGeometry(0.022, 0.005, seg(8), seg(16)).translate(0, y + 0.03, 0), bar([0, y + 0.05, 0], [0, up, 0], 0.007, seg(8))); }
    else L.push(hand ? lathe([[0.001, 0], [0.014, 0.004], [0.017, 0.05], [0.017, h * 0.55], [0.022, h * 0.555], [0.022, h * 0.565], [0.016, h * 0.57], [0.016, h - 0.1], [0.03, h - 0.085], [0.034, h - 0.07], [0.02, h - 0.055], [0.05, h - 0.045]], seg(10)) : lathe([[0.2 * f, 0], [0.205 * f, 0.022], [0.19 * f, 0.04], [0.15 * f, 0.052], [0.12 * f, 0.075], [0.075 * f, 0.1], [0.05 * f, 0.15], [0.052 * f, 0.18], [0.066 * f, 0.19], [0.066 * f, 0.215], [0.046 * f, 0.228], [0.036, 0.3], [0.033, h * 0.45], [0.036, h * 0.45 + 0.005], [0.047, h * 0.45 + 0.02], [0.047, h * 0.45 + 0.045], [0.034, h * 0.45 + 0.06], [0.028, h * 0.46 + 0.07], [0.025, h - 0.2], [0.04, h - 0.185], [0.044, h - 0.165], [0.03, h - 0.145], [0.026, h - 0.11], [0.05, h - 0.06], [0.055, h - 0.045]], seg(20)));
    L.push(cuadro([[0.05, h - 0.05], [s * 0.4, h - 0.035], [s * 0.6, h - 0.014], [s * 0.64, h - 0.012], [s * 0.64, h + 0.012], [s * 0.5, h + 0.013]]));   // the pan
    const y1 = h + top; L.push(cuadro([[a * 0.92, y1 - 0.012], [a + 0.022, y1 - 0.01], [a + 0.034, y1 + 0.004], [a + 0.034, y1 + 0.02], [a + 0.012, y1 + 0.03], [a * 0.8, y1 + s * 0.34], [a * 0.5, y1 + s * 0.78], [a * 0.34, y1 + s * 1.05], [a * 0.3, y1 + s * 1.25], [a * 0.4, y1 + s * 1.3], [a * 0.4, y1 + s * 1.4], [0.004, y1 + s * 1.52]]));   // the hood
    L.push(lathe([[0.008, y1 + s * 1.48], [0.01, y1 + s * 1.62], [s * 0.11, y1 + s * 1.72], [s * 0.13, y1 + s * 1.82], [s * 0.08, y1 + s * 1.92], [0.006, y1 + s * 2.05], [0.001, y1 + s * 2.4]], seg(12)));
    const r = Math.max(0.008, s * 0.045), lo = s * 0.56, at = (k, x, z) => { const q = lo + (a - lo) * k; return [x * q, h + 0.01 + (top - 0.01) * k, z * q]; };
    for (let i = 0; i < 4; i++) { const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], [x, z] = c[i], [X, Z] = c[(i + 1) % 4]; L.push(bar(at(0, x, z), at(1, x, z), r * 1.25, seg(8)));
      if (fine()) { L.push(bar(at(0.7, x, z), at(0.7, X, Z), r * 0.6)); L.push(bar(at(0, (x + X) / 2, (z + Z) / 2), at(0.7, (x + X) / 2, (z + Z) / 2), r * 0.6)); } }
    FAROL.set(key, A = [join(L), cuadro([[lo * 0.985, h + 0.01], [a * 0.985, h + top]])]);
  }
  return A;
}
/** The same as a part. sg: material of the glass. */
export function farolOficio(M, sg, h, s) {
  const g = new THREE.Group(), A = farolGeo(h, s); g.name = 'farolOficio'; A.forEach((q, i) => { const m = new THREE.Mesh(q, i ? sg : M.hierro); m.castShadow = !i; if (i) m.userData.noShadow = true; g.add(m); }); return g;
}

const VS = /* glsl */`attribute vec3 pie, dim; varying vec2 p; varying float d0; void main() { p = position.xy; d0 = dim.z; vec3 c = (modelMatrix * vec4(pie, 1.0)).xyz, d = cameraPosition - c; d.y = 0.0; d = normalize(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(c + vec3(d.z, 0.0, -d.x) * position.x * dim.x + vec3(0.0, position.y * dim.y, 0.0), 1.0); }`;
const FS = /* glsl */`uniform float t; varying vec2 p; varying float d0;
float h(vec2 q) { q = fract(q * vec2(0.1031, 0.1130)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
void main() { float x = p.x * 2.0, y = p.y; vec2 q = vec2(x * 1.9, y * 1.25 - (t + d0) * 1.25);
  float w = n(q * 1.3 + 40.0) - 0.5; x += w * 0.75 * y; q.x += w * 0.8;                                      // the whole of it leans one way and the other
  float f = n(q * 2.0) * 0.55 + n(q * 4.3 + 7.0) * 0.3 + n(q * 9.1 + 3.0) * 0.15;
  float body = 1.0 - x * x * (1.5 + 3.4 * y) - y * 1.05 + (f - 0.5) * (0.5 + 2.3 * y);                        // wide at the bed, torn into tongues above
  float d = smoothstep(0.0, 0.62, body) * smoothstep(0.0, 0.07, y), e = smoothstep(0.0, 0.16, body) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.86, abs(p.x) * 2.0) * smoothstep(1.0, 0.9, y);
  vec3 c = mix(vec3(1.3, 0.16, 0.015), vec3(3.0, 0.85, 0.1), smoothstep(0.05, 0.55, d)); c = mix(c, vec3(4.6, 2.5, 0.62), smoothstep(0.5, 1.0, d * (1.12 - 0.5 * y)));
  gl_FragColor = vec4(c * e, e * 0.55); }`;
/** A fire w wide and h high that always looks at whoever looks at it; its foot is at y 0. */
export function fuego(w, h) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), t0 = dice(w * 9, h * 7, 1) * 50; g.setAttribute('pie', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('dim', new THREE.BufferAttribute(new Float32Array([w, h, t0, w, h, t0, w, h, t0, w, h, t0]), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), Math.max(w, h));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'fuego', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 } }, vertexShader: VS, fragmentShader: FS }));
  m.material.userData.own = true; m.userData.dynamic = true; m.userData.noShadow = true; m.castShadow = false; m.onBeforeRender = () => { m.material.uniforms.t.value = performance.now() / 1000 % 3600; m.material.uniformsNeedUpdate = true; }; return m;
}
/** Fires that stay where they are and that nobody puts out, as one: one order for all of them. They leave the place where they hung; the one that comes back goes into root. */
export function hoguera(fires, root) {
  const at = fires.map(f => { f.updateWorldMatrix(true, false); return root.worldToLocal(f.getWorldPosition(new THREE.Vector3())); }), mid = at.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(at.length), m = fires[0], n = fires.length, P = [], N = [], U = [], F = [], D = [], I = []; let r = 0;
  fires.forEach((f, i) => { const A = f.geometry.attributes, k = f.getWorldScale(new THREE.Vector3()).x, c = at[i].clone().sub(mid); r = Math.max(r, c.length() + 1.5 * k * Math.max(A.dim.getX(0), A.dim.getY(0))); P.push(...A.position.array); N.push(...A.normal.array); U.push(...A.uv.array); for (let j = 0; j < 4; j++) { F.push(c.x, c.y, c.z); D.push(A.dim.getX(j), A.dim.getY(j), A.dim.getZ(j) + i * 7.3); } I.push(...[...f.geometry.index.array].map(v => v + i * 4)); f.removeFromParent(); });
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['pie', F, 3], ['dim', D, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r); m.geometry = g; m.position.copy(mid); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.name = 'llamas'; root.add(m); return m;
}

/** The iron of a brazier: a bowl with a rolled rim, a ring that ties the three legs, and curled feet. */
export function trebede(M) {
  const L = [lathe([[0.001, 0.75], [0.1, 0.752], [0.24, 0.785], [0.36, 0.86], [0.45, 0.965], [0.49, 1.03], [0.515, 1.036], [0.53, 1.052], [0.525, 1.07], [0.505, 1.078], [0.485, 1.068], [0.47, 1.04], [0.43, 0.975], [0.35, 0.925], [0.001, 0.9]], seg(40)), new THREE.TorusGeometry(0.262, 0.014, seg(8), seg(36)).rotateX(PI / 2).translate(0, 0.36, 0)];
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3, P = [[0.4, 1.0], [0.415, 0.86], [0.33, 0.66], [0.262, 0.42], [0.29, 0.2], [0.38, 0.06], [0.45, 0.022], [0.5, 0.05], [0.49, 0.1], [0.45, 0.095]].map(([r, y]) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); L.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), seg(36), 0.021, seg(9))); }
  const m = new THREE.Mesh(join(L), M.hierro); m.castShadow = m.receiveShadow = true; return m;
}
/** The bed of coals, r wide: some black, some alight. */
export function ascuas(r, y) {
  const L = [], C = []; for (let i = 0, n = fine() ? 46 : 22; i < n; i++) { const q = r * Math.sqrt((i + 0.5) / n), a = i * 2.4, s = 0.035 + dice(i, 1, 2) * 0.035, g = new THREE.IcosahedronGeometry(s, 0); g.scale(1.3, 0.8, 1).rotateY(a * 3).rotateX(dice(i, 3, 1)).translate(Math.sin(a) * q, y + (1 - q / r) * 0.06 + dice(i, 2, 5) * 0.02, Math.cos(a) * q); L.push(g); const k = dice(i, 7, 7), c = k < 0.3 ? [0.03, 0.02, 0.02] : k < 0.7 ? [1.5, 0.2, 0.02] : [3.2, 0.75, 0.09]; for (let j = 0; j < g.attributes.position.count; j++) C.push(...c.map(e => e * (0.7 + 0.6 * dice(i, j, 4)))); }
  const g = join(L); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'ascuas', vertexColors: true, fog: false })); m.material.userData.own = true; m.userData.dynamic = true; m.castShadow = false; return m;
}
/** The three of them, k times the size of the one before the gate. `llamas` is a child that can be hidden. */
export function brasero(M, k = 1) {
  const g = new THREE.Group(), b = new THREE.Group(), fl = new THREE.Group(), f = fuego(1.05 * k, 1.15 * k); fl.name = 'llamas'; fl.userData.dynamic = true; f.position.y = 0.95; fl.add(ascuas(0.42, 0.97)); b.add(trebede(M)); b.scale.setScalar(k); fl.scale.setScalar(k); fl.add(f); g.add(b, fl); g.name = 'brasero'; return g;
}

/** One of the Office on the march, seen from some way off: habit in folds, sleeves, and the tall hood that falls over the face to the chest. Both hands hold staffs, at x 0.36 and x -0.34. */
export function encapuchado() {
  const nu = fine() ? half() ? 24 : 54 : 12, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const tube = (V, nu, f) => { const P = [], I = [], U = []; V.forEach((v, j) => { for (let i = 0; i <= nu; i++) { P.push(...f(i / nu * PI * 2, v)); U.push(i / nu * 2, v); } if (j) for (let i = 0; i < nu; i++) { const a = (j - 1) * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < V.length; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); } return g; };
  const L = []; L.push(tube([0, 0.02, 0.2, 0.45, 0.7, 0.9, 0.98, 1.06, 1.2, 1.34, 1.43, 1.48], nu, (a, y) => { const k = 1 - sm(0.1, 1.0, y), r = 0.2 + 0.17 * Math.pow(1 - Math.min(1, y / 0.98), 1.3) + 0.012 * sm(1.0, 1.3, y) - 0.115 * sm(1.3, 1.48, y) - 0.02 * Math.exp(-(((y - 0.98) / 0.05) ** 2)), w = (0.034 * k + 0.006) * Math.sin(a * 9 + Math.sin(a * 2) * 1.2 + y * 0.6) + 0.02 * k * Math.sin(a * 4 + 1); return [Math.sin(a) * (r + w) * 1.04, y, Math.cos(a) * (r + w) * 0.84]; }));
  L.push(tube([1.2, 1.24, 1.36, 1.47, 1.56, 1.66, 1.78, 1.95, 2.15, 2.35, 2.48, 2.5], Math.max(10, nu >> 1), (a, y) => { const f = Math.cos(a), r = y < 1.47 ? 0.185 - 0.05 * sm(1.3, 1.47, y) : 0.132 - 0.012 * sm(1.6, 1.78, y) - 0.115 * sm(1.7, 2.5, y) ** 0.8, low = y < 1.45 && f < 0.35 ? (1.45 - y) * 0.75 * (0.35 - f) : 0; return [Math.sin(a) * r * (y < 1.47 ? 1.1 : 0.95), Math.max(y, y + low), f * r * 1.06 + 0.012 + (y > 1.8 ? -(y - 1.8) * 0.05 : 0)]; }));   // the mask hangs over the chest, not over the back
  for (const s of [-1, 1]) { const A = new THREE.Vector3(s * 0.17, 1.36, 0), B = new THREE.Vector3(s * 0.29, 1.08, 0.05), C = new THREE.Vector3(s > 0 ? 0.355 : -0.335, 1.2, 0.135), c = new THREE.CatmullRomCurve3([A, B, C]), p = new THREE.Vector3();
    L.push(tube([0, 0.2, 0.4, 0.6, 0.8, 0.97, 1, 1.001], nu >> 2, (a, v) => { c.getPoint(Math.min(1, v), p); const r = v > 1 ? 0.002 : 0.062 + 0.03 * v, d = Math.cos(a) < 0 ? 1 + 0.45 * v * v : 1; return [p.x + Math.sin(a) * r * 0.8, p.y + Math.cos(a) * r * d, p.z + Math.sin(a) * r * 0.5 * s]; })); L.push(new THREE.SphereGeometry(0.034, seg(10), seg(8)).translate(C.x, C.y, C.z + 0.005)); }
  return join(L);
}

const ESPADA = [];
/** A sword of the Indies fleet standing on its point, 1.2 m: [iron, bronze]. Blade of diamond section with its edge, guard with curled quillons, a ring for the knuckles, wired grip and pommel. */
function espadaGeo(few) {
  if (ESPADA[+few]) return ESPADA[+few]; const p = [], n = [], u = [], rows = [[0, 0.001], [0.05, 0.009], [0.16, 0.014], [0.55, 0.018], [0.92, 0.021]], A = new THREE.Vector3(), B = new THREE.Vector3();
  for (let i = 0; i < rows.length - 1; i++) { const [y0, w0] = rows[i], [y1, w1] = rows[i + 1], q = (y, w) => [[w, y, 0], [0, y, 0.0042 * Math.min(1, w / 0.014)], [-w, y, 0], [0, y, -0.0042 * Math.min(1, w / 0.014)]], a = q(y0, w0), b = q(y1, w1);
    for (let k = 0; k < 4; k++) { const l = (k + 1) % 4, t = [a[k], b[l], a[l], a[k], b[k], b[l]]; A.set(...b[l]).sub(B.set(...a[k])); const N = A.clone().cross(new THREE.Vector3(...a[l]).sub(B)).normalize(); if (N.x * (a[k][0] + a[l][0]) + N.z * (a[k][2] + a[l][2]) < 0) { N.negate(); [t[1], t[2], t[4], t[5]] = [t[2], t[1], t[5], t[4]]; } for (const v of t) { p.push(...v); n.push(N.x, N.y, N.z); u.push(v[0] * 4 + k * 0.3, v[1]); } } }
  const blade = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) blade.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  const wire = (P, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(...q))), few ? 6 : 12, r, few ? 3 : 5), L = [lathe([[0.001, 0.905], [0.017, 0.91], [0.021, 0.925], [0.013, 0.94], [0.0125, 0.98], [0.0155, 1.02], [0.011, 1.075], [0.012, 1.085], [0.022, 1.1], [0.026, 1.12], [0.019, 1.142], [0.007, 1.15], [0.001, 1.156]], few ? 6 : 12),
    wire([[-0.115, 0.9, 0.012], [-0.1, 0.918, 0.004], [-0.05, 0.925, 0], [0, 0.926, 0], [0.05, 0.925, 0], [0.1, 0.932, -0.004], [0.115, 0.95, -0.012]], 0.0058), wire([[0.03, 0.926, 0], [0.066, 0.96, 0.002], [0.066, 1.04, 0.002], [0.022, 1.105, 0]], 0.0042)];
  if (!few) { for (const s of [-1, 1]) L.push(new THREE.SphereGeometry(0.0095, 7, 5).translate(s * 0.115, s < 0 ? 0.9 : 0.95, s * -0.012), wire([[-0.03, 0.924, 0], [-0.022, 0.9, s * 0.032], [0.022, 0.9, s * 0.032], [0.03, 0.924, 0]], 0.0038)); for (let i = 0; i < 7; i++) L.push(new THREE.TorusGeometry(0.0143, 0.0016, 3, 8).rotateX(PI / 2).translate(0, 0.955 + i * 0.017, 0)); }
  return ESPADA[+few] = [blade, join(L)];
}
/** Swords put away badly: `n` of them in two rows, w long, leaning towards -Z (on rails at z 0.03 and 0.35, 0.78 high, that the district puts down), and a heap of `m` thrown at [x, z]. r: a random generator. */
export function espadas(M, w, n, m, [hx, hz], r) {
  const L = [], put = (x, y, z, e, few) => L.push([new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1)), few]), all = far => { const g = new THREE.Group(); for (const i of [0, 1]) { const o = new THREE.Mesh(mergeGeometries(L.map(([a, few]) => espadaGeo(far || few)[i].clone().applyMatrix4(a))), i ? M.bronce : M.plata); o.castShadow = o.receiveShadow = true; g.add(o); } g.name = 'espadas'; return g; };
  for (let i = 0; i < n; i++) { const k = i % 2, a = 0.2 + (r() - 0.5) * 0.03; put(-w / 2 + 0.15 + (i + 0.5) / n * (w - 0.3), 0.012, (k ? 0.555 : 0.235) + r() * 0.012, new THREE.Euler(-a, (r() - 0.5) * 0.7, (r() - 0.5) * 0.06, 'XZY'), half() || !fine()); }
  for (let i = 0; i < m; i++) { const q = i / m, y = 0.02 + 0.27 * q, d = 0.5 * (1 - q) * r(), a = r() * 2 * PI, yaw = r() * 2 * PI, pitch = Math.asin(Math.min(0.9, y / 0.62)) * (r() < 0.75 ? 1 : -1), c = Math.cos(pitch) * 0.6; put(hx + Math.cos(a) * d - Math.sin(yaw) * c, y - Math.sin(pitch) * 0.6, hz + Math.sin(a) * d - Math.cos(yaw) * c, new THREE.Euler(PI / 2 - pitch, yaw, r() * 0.5, 'YXZ'), true); }
  const part = all(false); if (fine()) plainOf.set(part, { made: new Set([part, ...part.children]), make: () => all(true) }); return part;
}
