// Rendering: scene, lights, sky, lamp light, water with reflections, light shafts, and the post-processing chain
// (pmndrs postprocessing: bloom, tone mapping; n8ao: ambient occlusion; our own grade and finish effects).
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, Effect, BlendFunction, DepthOfFieldEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { Q, clamp, damp, lerp, opts } from './core.js';
import { Nitido } from './nitido.js';
import { puedeAstc } from './astc.js';
import { prensa } from './prensa.js';
import { juntaTodo, neutral, colours, juntos } from './juntos.js';
import { quieto } from './quieto.js';
import { Asoma } from './asoma.js';
import * as PLIEGO from './pliego.js';
import { gentio, mando } from './gentio.js';
import { stride } from './zancada.js';
import { ahorra } from './pases.js';
import { cuece, prepara } from './sombra.js';
import { habla } from './habla.js';
import { Ligera, HALO_VS, HALO_FS } from './ligera.js';

// Where a triangle is a sliver, a sum over nothing can give a value that is not a number, and on the graphics of a phone the glow spread each such point into a black square. Nothing that is not a number leaves a material now.
/** Between two hairs, or on one alone, there is a single point whose neighbours lie at another depth: n8ao finds no surface there and calls it a hole, wholly dark. Those were the black specks on white and fair hair. A point far darker than both its neighbours, left and right or above and below, takes the darker of the two; a real crease is wider and stays. */
function sinMotas(ao) {
  const was = ao.configureEffectCompositer, A = 'float finalAo = pow(texel.r, intensity);', fix = m => { if (!m || m.userData.motas) return; m.userData.motas = true; if (!m.fragmentShader.includes(A)) return void console.warn('gfx: another n8ao: specks in the hair');
    m.fragmentShader = m.fragmentShader.replace(A, `{ vec2 px = 2.0 / resolution; float mo = max( min( texture2D( tDiffuse, vUv - vec2( px.x, 0.0 ) ).r, texture2D( tDiffuse, vUv + vec2( px.x, 0.0 ) ).r ), min( texture2D( tDiffuse, vUv - vec2( 0.0, px.y ) ).r, texture2D( tDiffuse, vUv + vec2( 0.0, px.y ) ).r ) ); texel.r = mix( texel.r, max( texel.r, mo ), smoothstep( 0.12, 0.30, mo - texel.r ) ); }\n` + A); m.needsUpdate = true; };
  ao.configureEffectCompositer = function (...a) { was.apply(this, a); fix(this.standardCompositerMaterial); fix(this.neuralCompositerMaterial); }; fix(ao.standardCompositerMaterial); fix(ao.neuralCompositerMaterial);
}
THREE.ShaderChunk.opaque_fragment += '\nif ( any( isnan( gl_FragColor ) ) || any( isinf( gl_FragColor ) ) ) gl_FragColor = vec4( min( diffuseColor.rgb, vec3( 1.0 ) ) * 0.1, 1.0 );\n';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (hex) => new THREE.Color(hex);

// The look of a place. A district names one of these and may override fields.
export const MOODS = {
  below: { sky: 'below', top: 0x05081c, horizon: 0x141a3a, ground: 0x05060c, fog: 0x10163a, fogDensity: 0.022, hemiSky: 0x2a3a7a, hemiGround: 0x1a1208, hemi: 0.55, key: 0x9db8ff, keyI: 0.55, keyDir: [-0.35, 1, 0.25],
    exposure: 1.25, bloom: 1.0, bloomThreshold: 0.9, tint: 0xffffff, sat: 1.08, contrast: 1.06, shadowTint: 0xb9c6ff, highTint: 0xfff0dc, vignette: 0.42, env: [0x1a2248, 0x2a1c12, 0xffb45e], envI: 0.45, lampI: 1 },
  night: { sky: 'night', top: 0x070b24, horizon: 0x2a2140, ground: 0x0a0806, fog: 0x1a1830, fogDensity: 0.012, hemiSky: 0x3a4a8a, hemiGround: 0x241608, hemi: 0.5, key: 0xa9c0ff, keyI: 0.8, keyDir: [-0.5, 1, 0.35],
    exposure: 1.2, bloom: 0.95, bloomThreshold: 0.9, tint: 0xffffff, sat: 1.05, contrast: 1.05, shadowTint: 0xbcc8ff, highTint: 0xffeed6, vignette: 0.4, env: [0x1c2450, 0x2a1c12, 0xffb45e], envI: 0.5, lampI: 1 },
  dawn: { sky: 'day', top: 0x6f93c8, horizon: 0xf2c9a0, ground: 0x7a6a55, fog: 0xe6c8a8, fogDensity: 0.006, hemiSky: 0xb9cdf0, hemiGround: 0x9a7a4a, hemi: 0.9, key: 0xffd9a8, keyI: 2.4, keyDir: [0.8, 0.45, 0.3],
    exposure: 0.95, bloom: 0.5, bloomThreshold: 1.0, tint: 0xfff4e6, sat: 0.92, contrast: 1.0, shadowTint: 0xcfd8ff, highTint: 0xfff2dc, vignette: 0.3, env: [0xa9c4ee, 0xc9a060, 0xffffff], envI: 0.8, lampI: 0.15, lift: 0.85 },   // lift: under 1 it opens the shade; without it dark cloth was one black hole
  // ten in the morning in August: a white sun that burns the lime, shade that is still full of light, warm where the walls throw it back
  day: { sky: 'day', top: 0x0f4cb4, horizon: 0xa9cbea, ground: 0xb89a6a, fog: 0xf0e8da, fogDensity: 0.0032, hemiSky: 0xe2e6ee, hemiGround: 0xf0b468, hemi: 1.6, key: 0xffeacb, keyI: 16, keyDir: [0.55, 1, 0.38],
    exposure: 1.25, bloom: 0.5, bloomThreshold: 1.05, tint: 0xffffff, sat: 1.18, contrast: 1.12, shadowTint: 0xf2eefc, highTint: 0xfff8ea, vignette: 0.16, env: [0xd2dcea, 0xeab060, 0xffffff], envI: 0.85, lampI: 0, lift: 0.88 },
  cistern: { sky: 'none', top: 0x020308, horizon: 0x04060c, ground: 0x020308, fog: 0x061018, fogDensity: 0.03, hemiSky: 0x1c3040, hemiGround: 0x0a0c08, hemi: 0.4, key: 0x8fc8d8, keyI: 0.35, keyDir: [-0.2, 1, 0.1],
    exposure: 1.35, bloom: 1.1, bloomThreshold: 0.85, tint: 0xf2fbff, sat: 1.0, contrast: 1.08, shadowTint: 0xa8d0e0, highTint: 0xfff0d8, vignette: 0.5, env: [0x0c1820, 0x0a0c08, 0xffb45e], envI: 0.35, lampI: 1 },
};

class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', /* glsl */`
      uniform float exposure; uniform vec3 tint; uniform vec3 shadowTint; uniform vec3 highTint; uniform float fade; uniform vec3 fadeColor;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb * exposure * tint;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c *= mix(shadowTint, highTint, smoothstep(0.0, 0.7, l));
        c = mix(c, fadeColor, fade);
        outputColor = vec4(c, inputColor.a);
      }`, { blendFunction: BlendFunction.SET, uniforms: new Map([['exposure', new THREE.Uniform(1)], ['tint', new THREE.Uniform(C(0xffffff))], ['shadowTint', new THREE.Uniform(C(0xffffff))], ['highTint', new THREE.Uniform(C(0xffffff))], ['fade', new THREE.Uniform(0)], ['fadeColor', new THREE.Uniform(C(0x000000))]]) });
  }
}
class FinishEffect extends Effect {
  constructor() {
    super('FinishEffect', /* glsl */`
      uniform float sat; uniform float contrast; uniform float vignette; uniform float grain; uniform float t; uniform float bars; uniform float hurt; uniform float lift;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = pow(max(inputColor.rgb, 0.0), vec3(lift));   // below 1 opens the shadows and leaves the lights where they are
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, sat);
        c = (c - 0.5) * contrast + 0.5;
        vec2 d = uv - 0.5; float r = dot(d, d);
        c *= 1.0 - vignette * smoothstep(0.08, 0.62, r);
        c = mix(c, vec3(0.55, 0.05, 0.03), hurt * smoothstep(0.1, 0.55, r));
        c += (hash(uv * resolution + t * 61.0) - 0.5) * grain;
        float bar = step(uv.y, bars) + step(1.0 - bars, uv.y);
        c *= 1.0 - clamp(bar, 0.0, 1.0);
        outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
      }`, { blendFunction: BlendFunction.SET, uniforms: new Map([['sat', new THREE.Uniform(1)], ['contrast', new THREE.Uniform(1)], ['vignette', new THREE.Uniform(0.4)], ['lift', new THREE.Uniform(1)], ['grain', new THREE.Uniform(0.035)], ['t', new THREE.Uniform(0)], ['bars', new THREE.Uniform(0)], ['hurt', new THREE.Uniform(0)]]) });
  }
  update(renderer, inputBuffer, dt) { this.uniforms.get('t').value = (this.uniforms.get('t').value + dt) % 100; }
}

const SKY_VS = /* glsl */`varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = /* glsl */`
  varying vec3 vDir; uniform vec3 top, horizon, ground, bodyDir, bodyCol; uniform float kind, t;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  // one star to a cell of a grid laid over the directions, drawn as a small round point somewhere inside its cell
  vec2 stars(vec3 d, float cells, float cut, float size) {
    vec3 g = floor(d * cells); float s = hash(g); if (s < cut) return vec2(0.0);
    vec3 c = (g + 0.25 + 0.5 * vec3(hash(g + 1.3), hash(g + 2.7), hash(g + 4.1))) / cells;
    float r = length(cross(d, normalize(c))), k = (s - cut) / (1.0 - cut);
    return vec2(smoothstep(size * (0.55 + k), 0.0, r) * (0.3 + 0.7 * k), s);
  }
  void main() {
    vec3 d = normalize(vDir); float h = d.y;
    vec3 col = mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.45));
    col = mix(col, ground, smoothstep(0.0, -0.25, h));
    float b = max(dot(d, normalize(bodyDir)), 0.0), up = smoothstep(0.0, 0.22, h);
    // high thin cloud, drifting: a sheet above the city seen in perspective
    vec2 cp = d.xz / (max(h, 0.0) + 0.16) * 0.9 + vec2(t * 0.004, t * 0.0015);
    float cl = fbm(cp * 1.3), cov = smoothstep(0.52, 0.8, cl + 0.12 * fbm(cp * 5.0)) * smoothstep(0.03, 0.3, h);
    if (kind < 0.5) {            // night Above: stars, the river of stars, a moon, and cloud lit from below by the city
      vec2 s1 = stars(d, 95.0, 0.9905, 0.0026), s2 = stars(d, 240.0, 0.9925, 0.0013);
      float tw = 0.75 + 0.25 * sin(t * 2.3 + (s1.y + s2.y) * 60.0);
      vec3 tint = mix(vec3(1.0, 0.86, 0.72), vec3(0.78, 0.88, 1.0), fract(s1.y * 91.0 + s2.y * 57.0));
      col += tint * (s1.x * 2.6 + s2.x * 1.5) * tw * up * (1.0 - cov);
      float band = exp(-pow(dot(d, normalize(vec3(0.42, 0.34, -0.84))) * 3.4, 2.0));
      col += vec3(0.17, 0.2, 0.3) * band * (0.35 + fbm(d.xz * 7.0 + d.y * 3.0)) * 0.3 * up * (1.0 - cov);
      vec3 m = normalize(bodyDir), mu = normalize(cross(m, vec3(0.0, 1.0, 0.0))), mv = cross(mu, m);
      vec2 mp = vec2(dot(d, mu), dot(d, mv)) / 0.036; float mr = dot(mp, mp);
      if (mr < 1.0 && b > 0.0) { float sea = smoothstep(0.42, 0.62, fbm(mp * 1.7 + 7.0)), limb = sqrt(1.0 - mr * 0.85); col = mix(col, bodyCol * (2.9 - sea * 0.9 + (fbm(mp * 6.0) - 0.5) * 0.5) * limb, smoothstep(1.0, 0.93, mr)); }
      col += bodyCol * (pow(b, 90.0) * 0.35 + pow(b, 8.0) * 0.06) * (1.0 - 0.5 * cov);
      col += vec3(0.5, 0.28, 0.12) * pow(1.0 - clamp(h, 0.0, 1.0), 7.0) * 0.35;
      col = mix(col, horizon * 1.25 + vec3(0.035, 0.03, 0.045) + bodyCol * pow(b, 6.0) * 0.12, cov * 0.55);
    } else if (kind < 1.5) {     // day: the sun, and a few high clouds with a bright edge towards it
      col += bodyCol * (smoothstep(0.9990, 0.9996, b) * 12.0 + pow(b, 200.0) * 1.2 + pow(b, 6.0) * 0.18);
      col += vec3(1.0, 0.9, 0.75) * pow(1.0 - clamp(h, 0.0, 1.0), 5.0) * 0.25;
      vec3 lit = mix(vec3(0.93, 0.94, 0.98), vec3(1.0, 0.97, 0.9) * 1.15, 0.5 + 0.5 * pow(b, 3.0)), shade = mix(horizon, vec3(0.62, 0.66, 0.74), 0.5);
      col = mix(col, mix(lit, shade, smoothstep(0.6, 0.95, cl) * 0.6), cov * 0.82);
    } else {                      // Below: the vault, with grates for stars
      vec3 g = floor(d * 26.0); float s = hash(g);
      vec3 cell = (g + 0.5) / 26.0; float near = 1.0 - smoothstep(0.0, 0.03, distance(d, normalize(cell)));
      col += vec3(0.62, 0.72, 1.0) * step(0.93, s) * near * smoothstep(0.25, 0.6, h) * 2.2;
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

const WATER_VS = /* glsl */`
  varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const WATER_FS = /* glsl */`
  varying vec3 vWorld; uniform sampler2D tNoise, tRefl; uniform float useRefl, time, ripple, flow; uniform vec3 deep, skyCol, camPos; uniform mat4 reflMatrix;
  #include <fog_pars_fragment>
  void main() {
    vec2 uv = vWorld.xz * 0.11;
    vec2 n1 = texture2D(tNoise, uv + time * vec2(0.013, 0.008) * flow).rg * 2.0 - 1.0;
    vec2 n2 = texture2D(tNoise, uv * 2.7 - time * vec2(0.010, 0.017) * flow).rg * 2.0 - 1.0;
    vec2 n = (n1 + n2 * 0.6) * ripple;
    vec3 N = normalize(vec3(n.x, 1.0, n.y));
    vec3 Vd = normalize(camPos - vWorld);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, Vd), 0.0), 4.0);
    vec3 refl = skyCol;
    if (useRefl > 0.5) { vec4 rc = reflMatrix * vec4(vWorld, 1.0); vec2 ruv = rc.xy / rc.w + n * 0.035; refl = texture2D(tRefl, clamp(ruv, 0.002, 0.998)).rgb; }
    vec3 col = mix(deep, refl, clamp(fres * 0.9 + 0.22, 0.0, 1.0));
    col += refl * pow(max(dot(N, normalize(Vd + vec3(0.0, 1.0, 0.0))), 0.0), 60.0) * 0.3;
    gl_FragColor = vec4(col, 0.94);
    #include <fog_fragment>
  }`;

const SHAFT_FS = /* glsl */`
  varying vec3 vN; varying vec3 vV; varying float vH; uniform vec3 color; uniform float strength, time;
  void main() { float d = length(vV), e = dot(normalize(vN), vV / d), edge = e * e * e * e * (0.12 + 0.88 * smoothstep(1.5, 16.0, d));   // no outline, and no wall of light when it is near
    float g = smoothstep(0.0, 0.25, vH) * (0.35 + 0.65 * vH);
    gl_FragColor = vec4(color * strength * edge * g, 1.0); }`;
const SHAFT_VS = /* glsl */`varying vec3 vN; varying vec3 vV; varying float vH; attribute float h01;
  void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vH = h01; gl_Position = projectionMatrix * mv; }`;

export class Gfx {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !!Q.ligera && !/[?&]suave=0/.test(location.search), powerPreference: 'high-performance', stencil: false, depth: !!Q.ligera, alpha: false });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; prensa(r, puedeAstc(r));
    if (!/[?&]orden=0/.test(location.search)) r.setOpaqueSort(PLIEGO.orden(r)); r.shadowMap.enabled = Q.shadow > 0; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    r.debug.checkShaderErrors = /[?&]shaders=1/.test(location.search);   // asking the driver for its report on each shader stops everything for some milliseconds, a hundred times over
    this.light = Q.ligera ? new Ligera(this, canvas) : null;   // the light way, for phones: it is chosen at the start and stays
    this.scene = new THREE.Scene(); if (this.light) this.light.takes(this.scene);
    this.camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, Q.far);
    this.world = new THREE.Group(); this.world.name = 'world'; this.actors = new THREE.Group(); this.actors.name = 'actors';
    this.scene.add(this.world, this.actors, this.camera); quieto(this.world); prepara(r);
    if (this.light) mando.solo = false; gentio(r, this.scene);   // those down the street, all in one order
    this.time = 0; this.scale = 1; this.mood = { ...MOODS.below }; this.fade = 0; this.fadeTo = 0; this.fadeSpeed = 2; this.bars = 0; this.barsTo = 0; this.hurt = 0; this.shake = 0;
    this.lamps = []; this.waters = []; this.reflect = null; this.onAfterScene = null; this.hold = performance.now();   // no picture until the first place is ready (warm)

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.DirectionalLight(0xffffff, 1); key.castShadow = Q.shadow > 0 && !this.light;
    key.shadow.mapSize.set(Q.shadow || 512, Q.shadow || 512); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04;
    const sc = key.shadow.camera; sc.left = sc.bottom = -27; sc.right = sc.top = 27; sc.near = 1; sc.far = 110;
    this.scene.add(key, key.target);
    // a faint cool light that travels with the camera, so that whoever we follow is never a black cut-out in the dark
    this.hero = new THREE.PointLight(0xaebfe6, 0, 9, 1.4); this.scene.add(this.hero);
    // two lights for whoever is speaking in a conversation shot: a soft warm key from beside the camera and a cool rim from behind,
    // so that a face has shape instead of the flat look of a light on the lens. They stay in the scene, dark, when nobody speaks:
    // the number of lights must not change, or every material is compiled again.
    this.pKey = new THREE.PointLight(0xffe4c4, 0, 7, 1.6); this.pRim = new THREE.PointLight(0xa9c6ff, 0, 5, 1.6); this.scene.add(this.pKey, this.pRim); this.subject = null; this.pK = 0;
    this.fillMats = new Set(); this.fillK = 1;
    this.pool = []; for (let i = 0; i < (this.light ? 0 : Q.lights); i++) { const p = new THREE.PointLight(0xffb45e, 0, 12, 1.7); p.userData = { lamp: -1, k: 0 }; this.scene.add(p); this.pool.push(p); }
    this.scene.fog = new THREE.FogExp2(0x10163a, 0.02); this.scene.matrixWorldAutoUpdate = false;   // render() does it

    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
      uniforms: { top: { value: C(0) }, horizon: { value: C(0) }, ground: { value: C(0) }, bodyDir: { value: V(0, 1, 0) }, bodyCol: { value: C(0xffffff) }, kind: { value: 2 }, t: { value: 0 } } }));
    sky.frustumCulled = false; sky.renderOrder = -10; this.scene.add(sky); this.light?.vault(sky);
    this.pmrem = new THREE.PMREMGenerator(r);

    // lamp glow sprites and pools of light on the ground: one draw each for the whole district
    this.glowTex = radialTexture(128, Array.from({ length: 17 }, (_, i) => [i / 16, `rgba(255,255,255,${((1 - i / 16) ** 3).toFixed(4)})`]));   // it dies out slowly: with a straight fall every lamp hung in a disc
    this.poolTex = radialTexture(128, [[0, 'rgba(255,255,255,0.9)'], [0.35, 'rgba(255,255,255,0.4)'], [0.75, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']]);
    this.noiseTex = noiseTexture(128);
    this.setupPost();
    this.resize(); if (this.due) { this.light.resize(...this.due); this.due = null; }
  }

  setupPost() {
    const r = this.renderer;
    if (this.light) { this.ao = this.dof = this.up = this.bloom = null; this.grade = new GradeEffect(); this.finish = new FinishEffect(); this.composer = this.light.composer; this.composer.passes.push(this.renderPass = { enabled: true }); this.applyMood(); return; }   // grade and finish only keep the numbers there
    this.composer?.dispose();
    const composer = this.composer = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: Math.min(Q.msaa, r.capabilities.maxSamples || 0) });
    composer.addPass(this.renderPass = new RenderPass(this.scene, this.camera));
    this.ao = null;
    if (Q.ao) {
      try {
        const ao = this.ao = new N8AOPostPass(this.scene, this.camera, 4, 4); ao.autoDetectTransparency = false;   // left on, it turns transparencyAware on by itself at the first glass or glow, and draws the whole scene and its shadows twice more every frame
        Object.assign(ao.configuration, { aoRadius: 1.4, distanceFalloff: 1.0, intensity: 2.6, halfRes: Q.aoHalf, transparencyAware: false, color: new THREE.Color(0x05060f) });
        sinMotas(ao);
        ao.setQualityMode(Q.level === 'high' ? 'Medium' : 'Low');
        composer.addPass(ao);
      } catch (e) { console.warn('ambient occlusion off:', e.message); this.ao = null; }
    }
    this.dof = null;
    if (Q.dof) { this.dof = new DepthOfFieldEffect(this.camera, { focusDistance: 4, focusRange: 7, bokehScale: 2.2, resolutionScale: 0.5 }); this.dofPass = new EffectPass(this.camera, this.dof); this.dofPass.enabled = false; composer.addPass(this.dofPass); }
    this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: 1, radius: 0.72, levels: Q.level === 'low' ? 5 : 7 });
    this.grade = new GradeEffect(); this.finish = new FinishEffect();
    this.tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX ?? ToneMappingMode.ACES_FILMIC });
    composer.addPass(this.finalPass = new EffectPass(this.camera, this.bloom, this.grade, this.tone, this.finish));
    this.up = null; if (Q.screen) composer.addPass(this.up = new Nitido());   // phones: drawn small, shown sharp
    ahorra(r, composer, this.renderPass); this.applyMood(); this.warmPost();
  }

  /** The shaders of the picture's finish, asked for at the very start: the driver makes them while the rest of the game loads. */
  warmPost() {
    const r = this.renderer, was = r.getRenderTarget(), S = new THREE.Scene(), last = this.finalPass.fullscreenMaterial, seen = new Set(), geo = new THREE.PlaneGeometry(2, 2);
    const look = (o, deep) => { if (!o || typeof o !== 'object' || seen.has(o) || ArrayBuffer.isView(o)) return; seen.add(o); if (o.isMaterial) { if (o !== last && o !== this.up?.fullscreenMaterial) S.add(new THREE.Mesh(geo, o)); return; } if (o.fullscreenMaterial) look(o.fullscreenMaterial, 1); if (deep > 0 && !o.isObject3D && !o.isTexture && !o.isWebGLRenderer && !(o instanceof Node)) for (const v of o instanceof Map ? o.values() : Object.values(o)) look(v, deep - 1); };
    try { for (const p of this.composer.passes) if (p !== this.renderPass) look(p, 4); r.setRenderTarget(this.composer.inputBuffer); r.compile(S, this.camera); S.clear(); S.add(new THREE.Mesh(geo, last)); if (!this.up) r.setRenderTarget(null); r.compile(S, this.camera); if (this.up) { S.clear(); S.add(new THREE.Mesh(geo, this.up.fullscreenMaterial)); r.setRenderTarget(null); r.compile(S, this.camera); } } catch (e) { console.warn('shaders of the finish:', e.message); } finally { r.setRenderTarget(was); }
  }

  setMood(name, over = {}) { this.moodName = name; this.mood = { ...(MOODS[name] ?? MOODS.below), ...over }; this.applyMood(); }
  /** The player's brightness setting changed: only the exposure and the shadow lift follow it. */
  applyBright() { const m = this.mood, dark = m.keyI < 1.5, B = clamp(+opts.bright || 1, 0.5, 2); this.grade.uniforms.get('exposure').value = m.exposure * (dark ? 1.4 : 1) * Math.pow(B, 1.2); this.finish.uniforms.get('lift').value = (m.lift ?? (dark ? 0.8 : 1)) / Math.pow(B, 0.5); this.lightTone(); }
  /** The light way: the sums of the finish go into its cube of colours. */
  lightTone() { if (!this.light) return; const g = k => this.grade.uniforms.get(k).value, f = k => this.finish.uniforms.get(k).value; this.light.tone({ exposure: g('exposure'), tint: { ...g('tint') }, dark: { ...g('shadowTint') }, high: { ...g('highTint') }, lift: f('lift'), sat: f('sat'), contrast: f('contrast'), vignette: f('vignette') }); this.scene.background = this.light.seen(this.scene.fog.color); }
  applyMood() {
    const m = this.mood, u = this.sky.material.uniforms;
    u.top.value.set(m.top); u.horizon.value.set(m.horizon); u.ground.value.set(m.ground);
    u.kind.value = { night: 0, day: 1, below: 2, none: 3 }[m.sky] ?? 2; this.sky.visible = m.sky !== 'none';
    const dir = V(...m.keyDir).normalize(); u.bodyDir.value.copy(dir); u.bodyCol.value.set(m.key);
    // Dark places (night, Below, the cisterns, and whatever a district makes of them) are lifted so that the player can
    // always see where they are; hiding is decided by the lamps (world.lightAt), not by how black the picture is.
    const dark = m.keyI < 1.5, B = clamp(+opts.bright || 1, 0.5, 2), up = dark ? 1 : 0;
    this.keyDir = dir; this.key.color.set(m.key); this.key.intensity = m.keyI * (1 + 0.9 * up);
    this.hemi.color.set(m.hemiSky).multiplyScalar(1 + 0.5 * up); this.hemi.groundColor.set(m.hemiGround).multiplyScalar(1 + 0.8 * up); this.hemi.intensity = m.hemi * (1 + 1.2 * up);
    this.scene.fog.color.set(m.fog); this.scene.fog.density = m.fogDensity; this.scene.background = C(m.fog);
    const g = this.grade.uniforms, f = this.finish.uniforms;
    g.get('exposure').value = m.exposure * (1 + 0.4 * up) * Math.pow(B, 1.2); g.get('tint').value.set(m.tint); g.get('shadowTint').value.set(m.shadowTint); g.get('highTint').value.set(m.highTint);
    f.get('sat').value = m.sat; f.get('contrast').value = dark ? Math.min(m.contrast, 1) : m.contrast; f.get('vignette').value = m.vignette * (dark ? 0.55 : 1); f.get('lift').value = (m.lift ?? (dark ? 0.8 : 1)) / Math.pow(B, 0.5); f.get('grain').value = this.up ? 0 : dark ? 0.02 : 0.03;
    if (this.bloom) { this.bloom.intensity = m.bloom; this.bloom.luminanceMaterial.threshold = m.bloomThreshold; } this.lightTone();
    if (this.light) { this.envLuz = { up: C(m.env[0]), down: C(m.env[1]), k: m.envI * (1 + up) }; this.light.luz.sun(); for (const w of this.waters) w.material.uniforms.skyCol.value.set(m.horizon).lerp(C(m.top), 0.4); return; }
    // image-based light from a tiny painted room, so metals and glazes have something to reflect
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 8), new THREE.MeshBasicMaterial({ color: m.env[0], side: THREE.BackSide })));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: m.env[1] })); fl.rotation.x = -Math.PI / 2; fl.position.y = -3; s.add(fl);
    for (const [x, y, z, k] of [[8, 5, 5, 1.6], [-9, 3, -4, 1], [2, 4, -10, 0.8]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(k, 8, 8), new THREE.MeshBasicMaterial({ color: m.env[2] })); l.position.set(x, y, z); s.add(l); }
    this.envRT?.dispose(); this.envRT = this.pmrem.fromScene(s, 0.04); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = m.envI * (1 + 1.0 * up);
    s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    for (const w of this.waters) w.material.uniforms.skyCol.value.set(m.horizon).lerp(C(m.top), 0.4);
  }

  /** What the level no longer asks for goes, without building anything again. */
  lighter() { if (this.ao) this.ao.enabled = Q.ao; const m = this.key.shadow, n = Q.shadow || 512; if (m.mapSize.x > n) { m.mapSize.set(n, n); m.map?.dispose(); m.map = null; } }

  resize() {
    const c = this.renderer.domElement, w = Math.max(2, c.clientWidth || innerWidth), h = Math.max(2, c.clientHeight || innerHeight);
    const dpr = this.dpr = Math.min(devicePixelRatio || 1, Q.maxDpr) * Q.scale * this.scale;
    if (this.light) this.due = [w, h, dpr];   // done at the next picture: the canvas is emptied by it
    else if (this.up) {   // the canvas keeps the size of the screen; only what the scene is drawn on grows and shrinks, so nothing blinks
      const r = this.renderer, out = Math.max(dpr, Math.min(devicePixelRatio || 1, Q.screen)), p = this.composer, W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)), old = r.getSize(new THREE.Vector2());
      if (r.getPixelRatio() !== out || old.x !== w || old.y !== h) { r.setPixelRatio(out); r.setSize(w, h, false); }
      p.inputBuffer.setSize(W, H); p.outputBuffer.setSize(W, H); p.depthRenderTarget?.setSize(W, H); for (const x of p.passes) x.setSize(W, H);
    } else { this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.composer.setSize(w, h, false); }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h;
  }

  // Everything a district added to the scene goes away with this.
  clearWorld() {
    const kill = (o) => { o.traverse(n => { if (n.geometry && !n.userData.sharedGeo) n.geometry.dispose(); if (n.material?.userData?.own) { n.material.map?.dispose(); n.material.dispose(); } }); };
    for (const o of [...this.world.children]) { kill(o); this.world.remove(o); }
    this.lote?.dispose(); this.lote = null; this.light?.luz.clear(); this.lamps = []; this.waters = []; this.reflect?.rt.dispose(); this.reflect?.asoma.dispose(); this.reflect = this.mirrorSkip = this.mirrorThin = null; this.glow = this.pools = this.shaftMesh = null;
    for (const p of this.pool) { p.intensity = 0; p.userData.lamp = -1; p.userData.k = 0; }
  }

  // lamps: [{ pos: Vector3, color, intensity, range, ground }]
  /** People never go fully black at night: a figure's own colours glow a very little, as if lit by the sky. Lit parts of a figure (lanterns, candles) are left alone. */
  fillFigure(root, k = 0.06) {
    root?.traverse?.(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      if (!m.isMeshStandardMaterial || m.userData.fill || this.fillMats.has(m)) continue; if ((m.emissiveMap && !neutral(m.emissiveMap)) || (m.emissive && m.emissive.getHex() !== 0) || m.transparent && m.blending !== THREE.NormalBlending) { m.userData.fill = 'own'; continue; }
      if (!m.map || neutral(m.map) || colours(m)) { m.userData.fill = 'none'; continue; }   // figures coloured per vertex would only go flat and pale
      m.userData.fill = true; m.emissiveMap = m.map; m.emissive.setRGB(k * m.color.r, k * m.color.g, k * 1.12 * m.color.b); m.emissiveIntensity = this.fillK; m.needsUpdate = true; this.fillMats.add(m); } });
  }
  setLamps(lamps) {
    this.light?.luz.lamps(lamps); this.lamps = lamps; for (const p of this.pool ?? []) if (p.userData.lamp >= lamps.length || p.userData.next >= lamps.length) { p.userData.lamp = p.userData.next = -1; p.userData.k = 0; p.intensity = 0; }   // a pool light may hold a number past the end of the new list
    for (const o of [this.glow, this.pools]) if (o) { this.world.remove(o); o.geometry.dispose(); o.material.dispose(); } this.glow = this.pools = null;   // called again when a level adds shafts or changes a lamp: replace, never pile up
    if (!lamps.length) return;
    const n = lamps.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), c = new THREE.Color();
    lamps.forEach((l, i) => { { const q = l.glow ?? l.pos; pos.set([q.x, q.y, q.z], i * 3); } c.set(l.color ?? 0xffb45e); col.set([c.r, c.g, c.b], i * 3); size[i] = (l.intensity ?? 1) * 1.0; if (l.shaft) col.fill(0, i * 3, i * 3 + 3); });   // the light at the foot of a column has no lantern: no ball of light in the air
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const glow = this.glow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fog: false,   // adds light and leaves alpha alone: later passes read it, and every halo showed its square
      uniforms: { map: { value: this.glowTex }, k: { value: 1 }, px: { value: 1 } },
      // the halo is capped at a fifth of the picture's height whatever the resolution, and thins out when the lens is right beside the lamp, so a small screen is not whited out
      vertexShader: this.light ? HALO_VS : `attribute float size; attribute vec3 color; varying vec3 vC; uniform float px; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vC=color*(0.35+0.65*smoothstep(1.0,4.0,-mv.z)); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*px*1.5/max(-mv.z,0.5), 2.0, min(220.0, px*0.4)); }`,
      fragmentShader: this.light ? HALO_FS : `uniform sampler2D map; uniform float k; varying vec3 vC; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vC*a*k*1.6, 1.0); }` }));
    glow.frustumCulled = false; glow.renderOrder = 5; this.world.add(glow);
    const pm = new THREE.MeshBasicMaterial({ map: this.poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pools = this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V();
    lamps.forEach((l, i) => { const gy = l.ground ?? 0, hgt = Math.max(0.5, l.pos.y - gy), r = Math.min(clamp(hgt * 2.6, 2.5, 11) * (0.8 + 0.4 * (l.intensity ?? 1)), (l.reach ?? 9) * 2); s.set(r, 1, r); if (this.light) s.set(0, 0, 0);   /* the grid of the light way lights the floor itself; a lamp that somebody carries writes its own pool again */ m4.compose(V(l.pos.x, gy + 0.01 + (l.over ?? 0), l.pos.z), q, s); pools.setMatrixAt(i, m4); pools.setColorAt(i, c.set(l.color ?? 0xffb45e).multiplyScalar(0.55 * clamp(3.5 / hgt, 0.25, 1.2) * (l.intensity ?? 1))); });
    pools.frustumCulled = false; pools.renderOrder = 2; this.world.add(pools);
  }

  // Shafts of light falling from grates: [{ pos: Vector3 (top), h, r, color }]
  setShafts(list) {
    if (!list.length) return;
    const geos = [];
    for (const s of list) {
      const g = new THREE.CylinderGeometry(s.r * 0.35, s.r, s.h, 14, 1, true); const p = g.attributes.position, h01 = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) h01[i] = p.getY(i) / s.h + 0.5;
      g.setAttribute('h01', new THREE.BufferAttribute(h01, 1)); g.translate(s.pos.x, s.pos.y - s.h / 2, s.pos.z); g.deleteAttribute('uv'); geos.push(g);
    }
    const merged = mergeSimple(geos);
    const m = this.shaftMesh = new THREE.Mesh(merged, new THREE.ShaderMaterial({ vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { color: { value: C(list[0].color ?? 0x9db8ff) }, strength: { value: 0.21 }, time: { value: 0 } } }));
    m.renderOrder = 4; this.world.add(m);
  }

  // A flat sheet of water. opts.reflect asks for real mirror reflections (one sheet per district, where the quality level allows).
  addWater(x0, z0, x1, z1, y, opts = {}) {
    const g = (opts.round ? new THREE.CircleGeometry(Math.abs(x1 - x0) / 2, 40) : new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0), 1, 1)).rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { tNoise: { value: null }, tRefl: { value: null }, useRefl: { value: 0 }, time: { value: 0 }, ripple: { value: opts.ripple ?? 0.5 }, flow: { value: opts.flow ?? 1 },
        deep: { value: C(opts.color ?? 0x06141c) }, skyCol: { value: C(this.mood.horizon).lerp(C(this.mood.top), 0.4) }, camPos: { value: V() }, reflMatrix: { value: new THREE.Matrix4() } }]) });
    mat.uniforms.tNoise.value = this.noiseTex;
    const mesh = new THREE.Mesh(g, mat); mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); mesh.renderOrder = 1; mesh.userData.water = true;
    this.world.add(mesh); this.waters.push(mesh);
    if (opts.reflect && Q.reflect && !this.reflect) {
      const rt = new THREE.WebGLRenderTarget(Q.reflect, Math.round(Q.reflect * 0.6), { type: THREE.HalfFloatType, depthBuffer: true });
      this.reflect = { rt, mesh, y, cam: new THREE.PerspectiveCamera(), asoma: new Asoma(this.renderer) }; this.reflect.asoma.add(mesh); mat.uniforms.tRefl.value = rt.texture; mat.uniforms.useRefl.value = 1;
    }
    return mesh;
  }

  renderReflection() {
    const R = this.reflect, cam = this.camera; if (!R) return;
    if (!R.asoma.any(cam)) return;   // the mirror is not in the picture, or is behind something: nothing to draw (it keeps the last one)
    const camPos = V().setFromMatrixPosition(cam.matrixWorld); if (camPos.y <= R.y + 0.05) return;
    const n = V(0, 1, 0), p0 = V(camPos.x, R.y, camPos.z), rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const view = p0.clone().sub(camPos).reflect(n).negate().add(p0);
    const look = V(0, 0, -1).applyMatrix4(rot).add(camPos), target = p0.clone().sub(look).reflect(n).negate().add(p0);
    const vc = R.cam; vc.position.copy(view); vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vc.lookAt(target); vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
    const tm = R.mesh.material.uniforms.reflMatrix.value; tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); tm.multiply(vc.projectionMatrix); tm.multiply(vc.matrixWorldInverse);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p0).applyMatrix4(vc.matrixWorldInverse), cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), pe = vc.projectionMatrix.elements, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + pe[8]) / pe[0]; q.y = (Math.sign(cp.y) + pe[9]) / pe[5]; q.z = -1; q.w = (1 + pe[10]) / pe[14];
    cp.multiplyScalar(2 / cp.dot(q)); pe[2] = cp.x; pe[6] = cp.y; pe[10] = cp.z + 1 - 0.003; pe[14] = cp.w;
    const r = this.renderer, vis = this.waters.map(w => w.visible), au = r.shadowMap.autoUpdate, glow = this.glow?.visible;
    const skip = (this.mirrorSkip?.(camPos) ?? []).filter(o => o.visible); skip.forEach(o => o.visible = false);      // what a level does not want to pay for twice
    this.waters.forEach(w => w.visible = false); r.shadowMap.autoUpdate = false; this.inReflection = true;
    // The cut of the mirror takes the place of the far plane, so three keeps everything behind her too: leave out what the mist hides (nine tenths gone), and what would be a few pixels in moving water.
    const cut = Math.min(cam.far, 1.52 / Math.max(0.005, this.scene.fog?.density ?? 0.005)), off = this._off ??= [], cp0 = cam.position; off.length = 0;
    const test = o => { const b = o.geometry?.boundingSphere; if (!b || !o.visible || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return; const c = q3.copy(b.center).applyMatrix4(o.matrixWorld), d = c.distanceTo(cp0), rad = b.radius * o.matrixWorld.getMaxScaleOnAxis(); if (d - rad > cut || rad < d * 0.012 || o.name === 'shadow' || !R.asoma.falls(c.x, c.y, c.z, rad)) { o.visible = false; off.push(o); } };
    R.asoma.window(view, R.y, cam.projectionMatrix); R.asoma.aside(off); const q3 = this._q3 ??= new THREE.Vector3(), W = this.scene.getObjectByName('world'); if (W) for (const o of W.children) if (o.isMesh) test(o); else if (o.visible) o.traverse(test);
    this.inMirror?.(true); this.lote?.cull(vc, { plain: true, thin: this.mirrorThin, keep: (x, y, z, rad) => { if (!R.asoma.falls(x, y, z, rad)) return false; x -= cp0.x; y -= cp0.y; z -= cp0.z; const d = Math.sqrt(x * x + y * y + z * z); return d - rad <= cut && rad >= d * 0.012; } }); r.setRenderTarget(R.rt); r.clear(); r.render(this.scene, vc); r.setRenderTarget(null); this.inMirror?.(false); for (const o of off) o.visible = true; off.length = 0;
    this.inReflection = false; r.shadowMap.autoUpdate = au; this.waters.forEach((w, i) => w.visible = vis[i]); skip.forEach(o => o.visible = true);
  }

  /**
   * How a camera at `from` looking at `to` would see the world, as a small picture of distances in metres (w x h, the first row at the bottom):
   * for choosing a place for the camera. It sees what the eye sees, also the parts that have no solid box. hide: roots to leave out.
   */
  peek(from, to, fov, hide = [], w = 48, h = 27) {
    const r = this.renderer, K = this._peek ??= { rt: new THREE.WebGLRenderTarget(w, h, { depthBuffer: true }), cam: new THREE.PerspectiveCamera(fov, w / h, 0.08, 16), mat: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), px: new Uint8Array(w * h * 4), out: new Float32Array(w * h) }, c = K.cam;
    c.fov = fov; c.position.copy(from); c.lookAt(to); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const off = [this.sky, this.glow, this.pools, this.shaftMesh, ...this.waters, ...hide].filter(o => o?.visible), S = this.scene, bg = S.background, au = r.shadowMap.autoUpdate, col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), rt = r.getRenderTarget();
    for (const o of off) o.visible = false; this.lote?.cull(c); S.background = null; S.overrideMaterial = K.mat; r.shadowMap.autoUpdate = false; r.setClearColor(0xffffff, 1);
    try { r.setRenderTarget(K.rt); r.clear(); r.render(S, c); r.readRenderTargetPixels(K.rt, 0, 0, w, h, K.px); }
    finally { r.setRenderTarget(rt); r.setClearColor(col, al); S.overrideMaterial = null; S.background = bg; r.shadowMap.autoUpdate = au; for (const o of off) o.visible = true; }
    const { near: n, far: f } = c, P = K.px; for (let i = 0, k = 0; i < K.out.length; i++, k += 4) { const d = (P[k] + P[k + 1] / 256 + P[k + 2] / 65536) / 256; K.out[i] = n * f / (f - (f - n) * d); }
    return K.out;
  }

  fadeOut(sec = 0.6, color = 0x000000) { this.grade.uniforms.get('fadeColor').value.set(color); this.fadeTo = 1; this.fadeSpeed = 1 / Math.max(0.01, sec); return new Promise(r => { this._fadeDone = r; }); }
  fadeIn(sec = 0.8) { this.fadeTo = 0; this.fadeSpeed = 1 / Math.max(0.01, sec); return new Promise(r => { this._fadeDone = r; }); }
  setBars(on) { this.barsTo = on ? 0.105 : 0; }
  setFocus(dist) { if (!this.dof) return; this.dofPass.enabled = dist != null; if (dist != null) { const m = this.dof.cocMaterial; m.focusDistance = dist; m.focusRange = Math.max(4, dist * 1.5); } }   // both in metres

  update(dt, focus) {
    this.time += dt;
    if (this.hero) habla(this, dt, focus);
    const sp = this.fadeSpeed * dt;
    if (this.fade !== this.fadeTo) { this.fade = this.fade < this.fadeTo ? Math.min(this.fadeTo, this.fade + sp) : Math.max(this.fadeTo, this.fade - sp); } if (this.fade === this.fadeTo && this._fadeDone) { const f = this._fadeDone; this._fadeDone = null; f(); }
    this.grade.uniforms.get('fade').value = this.fade;
    this.bars = damp(this.bars, this.barsTo, 6, dt); this.finish.uniforms.get('bars').value = this.bars;
    this.hurt = Math.max(0, this.hurt - dt * 0.9); this.finish.uniforms.get('hurt').value = this.hurt; this.light?.velos.set(this.fade, this.grade.uniforms.get('fadeColor').value.getHex(), this.bars, this.hurt);
    this.sky.material.uniforms.t.value = this.time; this.sky.position.copy(this.camera.position); this.sky.scale.setScalar(this.camera.far * 0.9);
    if (this.shaftMesh) this.shaftMesh.material.uniforms.time.value = this.time;
    for (const w of this.waters) { w.material.uniforms.time.value = this.time; w.material.uniforms.camPos.value.copy(this.camera.position); }
    if (this.glow) this.glow.material.uniforms.px.value = this.h * this.dpr * 0.5;
    this.light?.luz.mira(dt, focus, this.light.extra);
    if (focus) {
      // the key light and its shadow follow the player, snapped to texels so shadows do not swim
      const t = this.key.target.position; stride(t, focus, this.keyDir, this.key.shadow);
      this.key.position.copy(t).addScaledVector(this.keyDir, 60); this.key.target.updateMatrixWorld();
      this.assignLights(focus, dt);
    }
  }

  // The few real point lights go to the lamps nearest the player, and fade as they change hands.
  assignLights(focus, dt) {
    const L = this.lamps, P = this.pool; if (!L.length) { for (const p of P) p.intensity = 0; return; }
    this._lt = (this._lt ?? 0) - dt;
    if (this._lt <= 0) {
      this._lt = 0.2;
      const best = L.map((l, i) => [i, l.pos.distanceToSquared(focus) / (0.5 + (l.intensity ?? 1))]).sort((a, b) => a[1] - b[1]).slice(0, P.length).map(a => a[0]);
      const held = new Set(P.map(p => p.userData.lamp)); const want = best.filter(i => !held.has(i));
      for (const p of P) { if (!best.includes(p.userData.lamp)) p.userData.next = want.length ? want.shift() : -1; else p.userData.next = p.userData.lamp; }
    }
    for (const p of P) {
      const u = p.userData;
      if (u.next !== u.lamp) { u.k = Math.max(0, u.k - dt * 5); if (u.k === 0) { u.lamp = u.next ?? -1; if (u.lamp >= 0 && !L[u.lamp]) u.lamp = u.next = -1; if (u.lamp >= 0) { const l = L[u.lamp]; p.position.copy(l.pos); p.color.set(l.color ?? 0xffb45e); p.distance = (l.range ?? 9) * 1.5; u.base = (l.intensity ?? 1) * 16; u.ph = Math.random() * 10; } } }
      else if (u.lamp >= 0) u.k = Math.min(1, u.k + dt * 4);
      const fl = 1 + 0.06 * Math.sin(this.time * 9 + (u.ph ?? 0)) + 0.04 * Math.sin(this.time * 23.7 + (u.ph ?? 0) * 3);
      p.intensity = u.lamp >= 0 ? (u.base ?? 12) * u.k * fl * this.mood.lampI : 0;
    }
    // lamps hung close together (a doorway with three lanterns) would burn a white wall out: each gives less the more neighbours it has within four metres
    for (const p of P) { let n = 0; if (p.intensity) for (const q of P) if (q.intensity && q.position.distanceToSquared(p.position) < 16) n++; p.userData.den = n; }
    for (const p of P) if (p.userData.den > 1) p.intensity *= Math.pow(p.userData.den, -0.6);
  }

  /** Runs fn with the renderer set as it is for the picture: a shader is made for where it draws. */
  onto(fn) { const r = this.renderer; if (this.light) { this.light.ready(this.scene); return this.light.with(fn); } r.setRenderTarget(this.composer.inputBuffer); return fn(); }
  /** The shaders of these materials, asked for before there is anything to draw with them: the driver makes them while the rest of the game loads. */
  ask(L) { if (!juntos()) return; const r = this.renderer, was = r.getRenderTarget(), S = new THREE.Scene(), geo = new THREE.PlaneGeometry(); for (const m of L) if (m?.isMaterial) S.add(new THREE.Mesh(geo, m)); if (!this.light) S.add(new THREE.PointLight(0, 0));   // stands for the lamp Espe will carry (js/game.js): a shader is made for a number of lights
    juntaTodo(S); try { this.onto(() => r.compile(S, this.camera, this.scene)); } catch (e) { console.warn('shaders of the materials:', e.message); } finally { r.setRenderTarget(was); } }
  /** The shaders of the place, asked for as soon as it stands: the driver makes them while its people are being dressed. warm() asks for the rest and waits. */
  early() { const r = this.renderer, was = r.getRenderTarget(); juntaTodo(this.scene); try { this.onto(() => r.compile(this.scene, this.camera)); } catch (e) { console.warn('shaders of the place:', e.message); } finally { r.setRenderTarget(was); } }
  /** All the shaders of the scene at once, while the loading picture is still up: the driver makes them side by side. Left for the first picture they are made one after another, and that was most of the wait. */
  async warm() {
    const r = this.renderer, was = r.getRenderTarget(), step = t => this.steps?.push([Math.round(performance.now()), t]); let p = null; step('warm'); juntaTodo(this.scene);
    try { this.onto(() => { p = r.compileAsync(this.scene, this.camera); }); } catch (e) { console.warn('shaders beforehand:', e.message); } finally { r.setRenderTarget(was); }
    await Promise.race([Promise.all([p, cuece(r, 350)]), new Promise(ok => setTimeout(ok, 15000))]); step('send'); this.send(); step('ready'); this.hold = 0; this.since = performance.now();   // the first seconds of a place are always the slowest: they say nothing about the machine
  }
  /** All that stands still goes to the graphics card now, also what is behind the camera: its copy in memory can go, and turning round does not stop to send it. */
  send() {
    const r = this.renderer, was = r.getRenderTarget(), L = []; this.world.traverse(o => { if (o.isMesh && o.frustumCulled && !o.matrixAutoUpdate && o.visible) L.push([o, { ...o.geometry.drawRange }]); });
    try { for (const [o, d] of L) { o.frustumCulled = false; o.geometry.setDrawRange(d.start, 0); } this.lote?.all(true); this.onto(() => r.render(this.scene, this.camera)); } catch (e) { console.warn('sending the place:', e.message); }
    finally { for (const [o, d] of L) { o.frustumCulled = true; o.geometry.setDrawRange(d.start, d.count); } r.setRenderTarget(was); }
  }

  render(dt) {
    if (this.hold && performance.now() - this.hold < 40000) return;   // a district is being built behind the loading picture: nothing to see yet, and a picture now would stop everything to make its shaders
    if (this.due) { this.light.resize(...this.due); this.due = null; }
    if (this.shake > 0.001) { const s = this.shake; this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s; this.camera.rotation.z += (Math.random() - 0.5) * s * 0.02; this.shake = damp(this.shake, 0, 7, dt); this.camera.updateMatrixWorld(); }
    cuece(this.renderer); this.renderer.info.reset(); this.scene.updateMatrixWorld(); PLIEGO.send(this.renderer);   // once a frame, not once for every pass that draws the scene
    this.lote?.rest(); this.renderReflection();
    this.lote?.cull(this.camera); this.lote?.brief(); try { this.composer.render(dt); } finally { this.lote?.full(); PLIEGO.close(); this.reflect?.asoma.close(); }
  }
}

function radialTexture(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function noiseTexture(size) {
  // tileable smooth noise in two channels: sums of wrapped sines with random phases, cheap and seamless
  const d = new Uint8Array(size * size * 4); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const waves = [...Array(14)].map(() => ({ fx: Math.round(rnd() * 6 + 1) * (rnd() < 0.5 ? -1 : 1), fy: Math.round(rnd() * 6 + 1) * (rnd() < 0.5 ? -1 : 1), p1: rnd() * 6.28, p2: rnd() * 6.28, a: 0.4 + rnd() }));
  const norm = waves.reduce((s, w) => s + w.a, 0);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = 0, b = 0; const u = x / size * 6.28318, v = y / size * 6.28318;
    for (const w of waves) { a += w.a * Math.sin(u * w.fx + v * w.fy + w.p1); b += w.a * Math.sin(u * w.fy - v * w.fx + w.p2); }
    const i = (y * size + x) * 4; d[i] = 128 + 127 * a / norm * 2.2; d[i + 1] = 128 + 127 * b / norm * 2.2; d[i + 2] = 128; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function mergeSimple(geos) {
  let n = 0; for (const g of geos) n += (g.index ? g.index.count : g.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), h = new Float32Array(n); let o = 0;
  for (const g0 of geos) { const g = g0.index ? g0.toNonIndexed() : g0, c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); h.set(g.attributes.h01.array, o); o += c; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('h01', new THREE.BufferAttribute(h, 1)); return m;
}
