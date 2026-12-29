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
/** The Office's lantern on its pole. h: height of the foot of the light, s: half the width of the glass at the top, sg: material of the glass. */
export function farolOficio(M, sg, h, s) {
  const key = h + ':' + s; let A = FAROL.get(key);
  if (!A) {
    const f = Math.min(1.35, s / 0.14), top = s * 2.1, a = s * 0.72, L = [];
    L.push(lathe([[0.2 * f, 0], [0.205 * f, 0.022], [0.19 * f, 0.04], [0.15 * f, 0.052], [0.12 * f, 0.075], [0.075 * f, 0.1], [0.05 * f, 0.15], [0.052 * f, 0.18], [0.066 * f, 0.19], [0.066 * f, 0.215], [0.046 * f, 0.228], [0.036, 0.3], [0.033, h * 0.45], [0.036, h * 0.45 + 0.005], [0.047, h * 0.45 + 0.02], [0.047, h * 0.45 + 0.045], [0.034, h * 0.45 + 0.06], [0.028, h * 0.46 + 0.07], [0.025, h - 0.2], [0.04, h - 0.185], [0.044, h - 0.165], [0.03, h - 0.145], [0.026, h - 0.11], [0.05, h - 0.06], [0.055, h - 0.045]], seg(20)));
    L.push(cuadro([[0.05, h - 0.05], [s * 0.4, h - 0.035], [s * 0.6, h - 0.014], [s * 0.64, h - 0.012], [s * 0.64, h + 0.012], [s * 0.5, h + 0.013]]));   // the pan
    const y1 = h + top; L.push(cuadro([[a * 0.92, y1 - 0.012], [a + 0.022, y1 - 0.01], [a + 0.034, y1 + 0.004], [a + 0.034, y1 + 0.02], [a + 0.012, y1 + 0.03], [a * 0.8, y1 + s * 0.34], [a * 0.5, y1 + s * 0.78], [a * 0.34, y1 + s * 1.05], [a * 0.3, y1 + s * 1.25], [a * 0.4, y1 + s * 1.3], [a * 0.4, y1 + s * 1.4], [0.004, y1 + s * 1.52]]));   // the hood
    L.push(lathe([[0.008, y1 + s * 1.48], [0.01, y1 + s * 1.62], [s * 0.11, y1 + s * 1.72], [s * 0.13, y1 + s * 1.82], [s * 0.08, y1 + s * 1.92], [0.006, y1 + s * 2.05], [0.001, y1 + s * 2.4]], seg(12)));
    const r = Math.max(0.008, s * 0.045), lo = s * 0.56, at = (k, x, z) => { const q = lo + (a - lo) * k; return [x * q, h + 0.01 + (top - 0.01) * k, z * q]; };
    for (let i = 0; i < 4; i++) { const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], [x, z] = c[i], [X, Z] = c[(i + 1) % 4]; L.push(bar(at(0, x, z), at(1, x, z), r * 1.25, seg(8)));
      if (fine()) { L.push(bar(at(0.7, x, z), at(0.7, X, Z), r * 0.6)); L.push(bar(at(0, (x + X) / 2, (z + Z) / 2), at(0.7, (x + X) / 2, (z + Z) / 2), r * 0.6)); } }
    FAROL.set(key, A = [join(L), cuadro([[lo * 0.985, h + 0.01], [a * 0.985, h + top]])]);
  }
  const g = new THREE.Group(); g.name = 'farolOficio'; A.forEach((q, i) => { const m = new THREE.Mesh(q, i ? sg : M.hierro); m.castShadow = !i; if (i) m.userData.noShadow = true; g.add(m); }); return g;
}

const VS = /* glsl */`uniform vec2 dim; varying vec2 p; void main() { p = position.xy; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, d = cameraPosition - c; d.y = 0.0; d = normalize(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(c + vec3(d.z, 0.0, -d.x) * position.x * dim.x + vec3(0.0, position.y * dim.y, 0.0), 1.0); }`;
const FS = /* glsl */`uniform float t; varying vec2 p;
float h(vec2 q) { q = fract(q * vec2(0.1031, 0.1130)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
void main() { float x = p.x * 2.0, y = p.y; vec2 q = vec2(x * 1.9, y * 1.25 - t * 1.25);
  float w = n(q * 1.3 + 40.0) - 0.5; x += w * 0.75 * y; q.x += w * 0.8;                                      // the whole of it leans one way and the other
  float f = n(q * 2.0) * 0.55 + n(q * 4.3 + 7.0) * 0.3 + n(q * 9.1 + 3.0) * 0.15;
  float body = 1.0 - x * x * (1.5 + 3.4 * y) - y * 1.05 + (f - 0.5) * (0.5 + 2.3 * y);                        // wide at the bed, torn into tongues above
  float d = smoothstep(0.0, 0.62, body) * smoothstep(0.0, 0.07, y), e = smoothstep(0.0, 0.16, body) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.86, abs(p.x) * 2.0) * smoothstep(1.0, 0.9, y);
  vec3 c = mix(vec3(1.3, 0.16, 0.015), vec3(3.0, 0.85, 0.1), smoothstep(0.05, 0.55, d)); c = mix(c, vec3(4.6, 2.5, 0.62), smoothstep(0.5, 1.0, d * (1.12 - 0.5 * y)));
  gl_FragColor = vec4(c * e, e * 0.55); }`;
/** A fire w wide and h high that always looks at whoever looks at it; its foot is at y 0. */
export function fuego(w, h) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), t0 = dice(w * 9, h * 7, 1) * 50; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), Math.max(w, h));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'fuego', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 }, dim: { value: new THREE.Vector2(w, h) } }, vertexShader: VS, fragmentShader: FS }));
  m.material.userData.own = true; m.userData.dynamic = true; m.userData.noShadow = true; m.castShadow = false; m.onBeforeRender = () => { m.material.uniforms.t.value = t0 + performance.now() / 1000 % 3600; m.material.uniformsNeedUpdate = true; }; return m;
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
