// Sharp pictures on a phone: the scene is drawn with fewer points than the screen has, and this last step makes it as big as the screen by following the edges, instead of letting the browser blur it.
// The filter is the first half of AMD FidelityFX Super Resolution 1 (EASU, © Advanced Micro Devices, MIT), written again for WebGL 2, with a light sharpening in the same pass.
import * as THREE from 'three';
import { Pass } from 'postprocessing';

const FS = /* glsl */`
  precision highp float; precision highp int;
  uniform sampler2D map; uniform vec2 size; uniform float sharp, grain, t; varying vec2 vUv;
  vec3 at(ivec2 p) { return sqrt(clamp(texelFetch(map, clamp(p, ivec2(0), ivec2(size) - 1), 0).rgb, 0.0, 1.0)); }   // close to what the eye sees as even steps
  float lum(vec3 c) { return c.r * 0.5 + c.g + c.b * 0.5; }
  void side(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) {   // a above, b left, c here, d right, e below
    float dx = d - b, dy = e - a, lx = max(abs(d - c), abs(c - b)), ly = max(abs(e - c), abs(c - a)); dir += vec2(dx, dy) * w;
    lx = clamp(abs(dx) / max(lx, 1e-4), 0.0, 1.0); ly = clamp(abs(dy) / max(ly, 1e-4), 0.0, 1.0); len += (lx * lx + ly * ly) * w;
  }
  void tap(inout vec3 sum, inout float all, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c) {
    vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len; float d = min(dot(v, v), clp), b = 0.4 * d - 1.0, a = lob * d - 1.0; b *= b; a *= a; float w = (1.5625 * b - 0.5625) * a; sum += c * w; all += w;
  }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main() {
    vec2 p = vUv * size - 0.5, f = fract(p); ivec2 o = ivec2(floor(p));
    vec3 b = at(o + ivec2(0, -1)), c = at(o + ivec2(1, -1)), e = at(o + ivec2(-1, 0)), F = at(o), g = at(o + ivec2(1, 0)), h = at(o + ivec2(2, 0)), i = at(o + ivec2(-1, 1)), j = at(o + ivec2(0, 1)), k = at(o + ivec2(1, 1)), l = at(o + ivec2(2, 1)), n = at(o + ivec2(0, 2)), q = at(o + ivec2(1, 2));
    float Lb = lum(b), Lc = lum(c), Le = lum(e), Lf = lum(F), Lg = lum(g), Lh = lum(h), Li = lum(i), Lj = lum(j), Lk = lum(k), Ll = lum(l), Ln = lum(n), Lq = lum(q);
    vec2 dir = vec2(0.0); float len = 0.0;
    side(dir, len, (1.0 - f.x) * (1.0 - f.y), Lb, Le, Lf, Lg, Lj); side(dir, len, f.x * (1.0 - f.y), Lc, Lf, Lg, Lh, Lk); side(dir, len, (1.0 - f.x) * f.y, Lf, Li, Lj, Lk, Ln); side(dir, len, f.x * f.y, Lg, Lj, Lk, Ll, Lq);
    float r = dot(dir, dir); dir = r < 3e-5 ? vec2(1.0, 0.0) : dir * inversesqrt(r); len *= 0.5; len *= len;
    float stretch = 1.0 / max(abs(dir.x), abs(dir.y)), lob = 0.5 - 0.29 * len; vec2 L = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len); float clp = 1.0 / lob, all = 0.0; vec3 s = vec3(0.0);
    tap(s, all, vec2(0.0, -1.0) - f, dir, L, lob, clp, b); tap(s, all, vec2(1.0, -1.0) - f, dir, L, lob, clp, c); tap(s, all, vec2(-1.0, 0.0) - f, dir, L, lob, clp, e); tap(s, all, -f, dir, L, lob, clp, F);
    tap(s, all, vec2(1.0, 0.0) - f, dir, L, lob, clp, g); tap(s, all, vec2(2.0, 0.0) - f, dir, L, lob, clp, h); tap(s, all, vec2(-1.0, 1.0) - f, dir, L, lob, clp, i); tap(s, all, vec2(0.0, 1.0) - f, dir, L, lob, clp, j);
    tap(s, all, vec2(1.0) - f, dir, L, lob, clp, k); tap(s, all, vec2(2.0, 1.0) - f, dir, L, lob, clp, l); tap(s, all, vec2(0.0, 2.0) - f, dir, L, lob, clp, n); tap(s, all, vec2(1.0, 2.0) - f, dir, L, lob, clp, q);
    vec3 lo = min(min(F, g), min(j, k)), hi = max(max(F, g), max(j, k)), x = s / all, soft = (b + c + e + F + g + h + i + j + k + l + n + q) / 12.0;
    x = clamp(x + (x - soft) * sharp, lo, hi); x *= x;   // never brighter or darker than what is around: no halos
    x = mix(1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, x * 12.92, vec3(lessThan(x, vec3(0.0031308))));
    gl_FragColor = vec4(x + (hash(gl_FragCoord.xy + t * 61.0) - 0.5) * grain, 1.0);
  }`;

/** The last step of the picture (js/gfx.js): from the size the scene was drawn at to the size of the screen. */
export class Nitido extends Pass {
  constructor() {
    super('Nitido'); this.needsSwap = false;
    this.fullscreenMaterial = new THREE.ShaderMaterial({ name: 'Nitido', vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }', fragmentShader: FS, uniforms: { map: { value: null }, size: { value: new THREE.Vector2(1, 1) }, sharp: { value: 0.35 }, grain: { value: 0.02 }, t: { value: 0 } }, depthWrite: false, depthTest: false, toneMapped: false });
  }
  setSize(w, h) { this.fullscreenMaterial.uniforms.size.value.set(w, h); }
  render(renderer, input, output, dt) { const u = this.fullscreenMaterial.uniforms; u.map.value = input.texture; u.t.value = (u.t.value + (dt || 0.016)) % 100; renderer.setRenderTarget(this.renderToScreen ? null : output); renderer.render(this.scene, this.camera); }
}
