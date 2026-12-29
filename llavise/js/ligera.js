// The light way of drawing, for phones (level low). Measured on 29 December: with the graphics of a phone what costs is each picture that is put away and fetched again (the scene in half floats with two samples a point, five
// halvings of it for the glow, the finish, the step that made it sharp), and not only what is drawn. Here there is none of that: the scene goes straight to the canvas, which has the size it is drawn with (the page stretches it),
// and every material finishes its own colour: mist, exposure, tint, the film curve (AgX), saturation, contrast, the darker corners.
// All those sums are made beforehand, once for each place and each brightness, into a small cube of colours (32 x 32 x 32), and a point asks it once.
// The black between scenes, the bars of the conversations and the red of a blow are sheets of the page over the canvas: they are not there while they are not seen.
import * as THREE from 'three';
import { Rejilla, alumbra } from './rejilla.js';
import { Cielo } from './cielo.js';

const N = 32, A = 128, E = 10, { log2, pow, max, min, sqrt } = Math;   // the cube is asked for log2( c * A + 1 ) / E: fine where it is dark, and up to a light of 8
const cube = new THREE.Data3DTexture(new Uint8Array(N * N * N * 4), N, N, N); cube.format = THREE.RGBAFormat; cube.minFilter = cube.magFilter = THREE.LinearFilter; cube.name = 'tono'; cube.needsUpdate = true; cube.clone = () => cube;   // three.js copies the values of a shader for each material: there is one cube for all
const corner = new THREE.Vector3(1, 1, 0); corner.clone = () => corner;
export const TONO = { llTono: { value: cube }, llBorde: { value: corner } };

/** What the finish of the picture does to one colour (linear in, as the screen wants it out). The same sums as GradeEffect, the AgX of three.js and FinishEffect in js/gfx.js. */
function finish(g, r0, g0, b0, out) {
  let r = r0 * g.exposure * g.tint.r, v = g0 * g.exposure * g.tint.g, b = b0 * g.exposure * g.tint.b, l = 0.2126 * r + 0.7152 * v + 0.0722 * b, k = min(1, max(0, l / 0.7)); k = k * k * (3 - 2 * k);
  r *= g.dark.r + (g.high.r - g.dark.r) * k; v *= g.dark.g + (g.high.g - g.dark.g) * k; b *= g.dark.b + (g.high.b - g.dark.b) * k;
  let x = 0.6274 * r + 0.3293 * v + 0.0433 * b, y = 0.0691 * r + 0.9195 * v + 0.0113 * b, z = 0.0164 * r + 0.088 * v + 0.8956 * b;
  r = 0.856627153315983 * x + 0.0951212405381588 * y + 0.0482516061458583 * z; v = 0.137318972929847 * x + 0.761241990602591 * y + 0.101439036467562 * z; b = 0.11189821299995 * x + 0.0767994186031903 * y + 0.811302368396859 * z;
  const film = c => { c = min(1, max(0, (log2(max(c, 1e-10)) + 12.47393) / 16.499999)); const q = c * c, h = q * q; return 15.5 * h * q - 40.14 * h * c + 31.96 * h - 6.868 * q * c + 0.4298 * q + 0.1191 * c - 0.00232; }; r = film(r); v = film(v); b = film(b);
  x = pow(max(0, 1.1271005818144368 * r - 0.11060664309660323 * v - 0.016493938717834573 * b), 2.2); y = pow(max(0, -0.1413297634984383 * r + 1.157823702216272 * v - 0.016493938717834257 * b), 2.2); z = pow(max(0, -0.14132976349843826 * r - 0.11060664309660294 * v + 1.2519364065950405 * b), 2.2);
  const lift = c => pow(min(1, max(0, c)), g.lift); r = lift(1.6605 * x - 0.5876 * y - 0.0728 * z); v = lift(-0.1246 * x + 1.1329 * y - 0.0083 * z); b = lift(-0.0182 * x - 0.1006 * y + 1.1187 * z);
  l = 0.2126 * r + 0.7152 * v + 0.0722 * b; const end = c => { c = ((l + (c - l) * g.sat) - 0.5) * g.contrast + 0.5; c = min(1, max(0, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1 / 2.4) - 0.055; };
  out[0] = end(r); out[1] = end(v); out[2] = end(b); return out;
}

/** The materials finish their own colour from now on. Before the first shader is made. */
function teach() {
  const C = THREE.ShaderChunk; for (const k in THREE.ShaderLib) Object.assign(THREE.ShaderLib[k].uniforms, TONO);
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `uniform mediump sampler3D llTono; uniform vec3 llBorde;
vec3 CustomToneMapping( vec3 color ) {
	vec3 c = texture( llTono, log2( max( color, vec3( 0.0 ) ) * ${A}.0 + 1.0 ) * ${((N - 1) / N / E).toFixed(6)} + ${(0.5 / N).toFixed(6)} ).rgb; vec2 d = gl_FragCoord.xy * llBorde.xy - 0.5;
	return c * ( 1.0 - llBorde.z * smoothstep( 0.08, 0.62, dot( d, d ) ) );
}`);
  // the mist belongs to the light of the place, so it comes before the film
  // What adds light (halos, pools of light, sparks) used to be added to the light of the place, and now it is added to a finished colour. So it gives less where the little it adds would be seen least, and only as much as is left up to white
  // (suma(), below): lamps keep their colour instead of burning out. Mist takes light from it and gives none.
  C.tonemapping_fragment = `#ifdef TONE_MAPPING
#ifdef ADITIVO
	#ifdef USE_FOG
		#ifdef FOG_EXP2
			gl_FragColor.rgb *= exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
		#else
			gl_FragColor.rgb *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );
		#endif
	#endif
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb * gl_FragColor.a ); gl_FragColor.rgb *= mix( 0.45, 1.0, max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ) );
#else
${C.fog_fragment}
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif
#endif`; C.fog_fragment = `#ifndef TONE_MAPPING\n${C.fog_fragment}\n#endif`;
  const last = s => { if (s.includes('<tonemapping_fragment>')) return s; const fog = '#include <fog_fragment>', i = s.includes(fog) ? s.lastIndexOf(fog) : s.lastIndexOf('}'); return s.slice(0, i) + '\n#include <tonemapping_fragment>\n' + s.slice(i); };
  const P = THREE.Material.prototype; P.onBeforeRender = function (r) { if (this._suma === undefined && r.toneMapping === THREE.CustomToneMapping) suma(this); };
  THREE.ShaderMaterial.prototype.onBeforeCompile = function (s) { s.fragmentShader = last(s.fragmentShader); Object.assign(s.uniforms, TONO); };
}

/** For a shader that finishes a colour by itself, wherever it paints. */
const ACABA = `uniform mediump sampler3D llTono; vec3 acaba( vec3 c ) { return texture( llTono, log2( max( c, vec3( 0.0 ) ) * ${A}.0 + 1.0 ) * ${((N - 1) / N / E).toFixed(6)} + ${(0.5 / N).toFixed(6)} ).rgb; }\n`;

/** What adds light adds it to a finished colour. Once for each material, before its shader is made. */
export function suma(m) {
  if (m._suma !== undefined) return; m._suma = m.blending === THREE.AdditiveBlending || m.blending === THREE.CustomBlending && m.blendSrc === THREE.OneFactor && m.blendDst === THREE.OneFactor; if (!m._suma) return;
  m.defines = { ...m.defines, ADITIVO: '' }; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneMinusDstColorFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.needsUpdate = true;
}
/** All the materials under an object. */
const todos = o => o.traverse(x => { const m = x.material; if (m) for (const q of Array.isArray(m) ? m : [m]) suma(q); });

// The halo of a lamp. There is no other glow here than this one, so it is wide, it dies out slowly, it keeps the colour of the lamp, and it stands half a metre before it: the light falls over the irons of its lantern too.
export const HALO_VS = `attribute float size; attribute vec3 color; varying vec3 vC; uniform float px; void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); float d = - mv.z; vC = mix( color, color * color, 0.6 ) * ( 0.5 + 0.5 * smoothstep( 1.0, 5.0, d ) ) * ( 1.0 - 0.8 * smoothstep( 50.0, 130.0, d ) );
	mv.xyz *= 1.0 - min( 0.5, 0.4 * d ) / max( length( mv.xyz ), 0.5 ); gl_Position = projectionMatrix * mv; gl_PointSize = clamp( size * px * 3.4 / max( d, 0.5 ), 2.0, min( 420.0, px * 1.1 ) ); }`;
export const HALO_FS = `uniform sampler2D map; uniform float k; varying vec3 vC; void main() { float a = texture2D( map, gl_PointCoord ).a; gl_FragColor = vec4( vC * a * sqrt( a ) * k * 2.0, 1.0 ); }`;

/** Sheets of the page between the picture and what is written over it. */
class Velos {
  constructor(canvas) {
    const put = css => { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:fixed;left:0;right:0;pointer-events:none;display:none;' + css; canvas.after(d); return { d, v: 0 }; };
    this.fade = put('top:0;bottom:0;background:#000'); this.up = put('top:0;height:12%;background:#000;transform-origin:top'); this.down = put('bottom:0;height:12%;background:#000;transform-origin:bottom');
    this.hurt = put('top:0;bottom:0;background:radial-gradient(ellipse farthest-corner,rgba(195,63,48,0) 45%,rgba(195,63,48,.3) 66%,rgba(195,63,48,.75) 86%,rgba(195,63,48,1) 100%)');
  }
  put(o, v, f) { v = v < 0.004 ? 0 : v > 0.996 ? 1 : +v.toFixed(3); if (v === o.v) return; if (!v !== !o.v) o.d.style.display = v ? 'block' : 'none'; o.v = v; f(o.d.style, v); }
  set(fade, colour, bars, hurt) { const op = (s, v) => { s.opacity = v; }, bar = (s, v) => { s.transform = `scaleY(${v})`; }; if (fade && colour !== this.colour) this.fade.d.style.background = '#' + (this.colour = colour).toString(16).padStart(6, '0'); this.put(this.fade, 1 - (1 - fade) ** 0.45, op); this.put(this.up, bars / 0.12, bar); this.put(this.down, bars / 0.12, bar); this.put(this.hurt, hurt, op); }
}

/** A soft dark patch on the floor under each person: there is no map of shadows here, and without it they float. All of them in one order. */
class Huellas {
  constructor(scene) {
    const n = 64, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('pie', this.at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'huellas', transparent: true, depthWrite: false, fog: false, toneMapped: false,   // two centimetres over the floor and no more: pulled towards the camera it was painted over their ankles
      vertexShader: 'attribute vec4 pie; varying vec3 vQ; void main() { vec4 v = viewMatrix * vec4( pie.xyz + position * pie.w + vec3( 0.0, 0.02, 0.0 ), 1.0 ); vQ = vec3( position.xz, 0.62 * ( 1.0 - smoothstep( 18.0, 28.0, - v.z ) ) ); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec3 vQ; void main() { float d = max( 0.0, 1.0 - dot( vQ.xy, vQ.xy ) ); gl_FragColor = vec4( 0.0, 0.0, 0.0, vQ.z * d * d ); }' })); m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => {}; scene.add(m);
  }
  put(list, player, cam) { const A = this.at, D = A.array; let n = 0; const one = (a, me) => { const p = a.vis, r = a.char?.root; if (n >= A.count || !p || !r?.visible || a.hidden) return; if (!me && (!a.inView || (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > 800)) return; D[n * 4] = p.x; D[n * 4 + 1] = p.y; D[n * 4 + 2] = p.z; D[n * 4 + 3] = 0.3 * (a.height ?? 1.7); n++; }; if (player) one(player, true); for (const a of list) one(a); this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; if (n) { A.clearUpdateRanges(); A.addUpdateRange(0, n * 4); A.needsUpdate = true; } }
}

/** Takes the place of the chain of passes of js/gfx.js. */
export class Ligera {
  constructor(gfx, canvas) {
    teach(); alumbra(); this.gfx = gfx; this.luz = new Rejilla(gfx); this.extra = []; this.velos = new Velos(canvas); this.said = ''; const size = this.size = { width: 1, height: 1 };
    this.composer = { passes: [], inputBuffer: size, outputBuffer: size, render: () => { this.cielo?.mira(gfx.renderer, this.said); this.with(() => gfx.renderer.render(gfx.scene, gfx.camera)); }, setSize() {}, dispose() {} };
  }
  /** The lights that anybody puts in the scene stay out of it: they are worked out point by point while they burn (js/rejilla.js). */
  takes(scene) { const add = scene.add, me = this; scene.add = function (...L) { for (const o of L) if (o.isPointLight) me.extra.push(o); else if (!o.isLight) add.call(this, o); return this; }; this.huellas = new Huellas(scene); scene.onBeforeRender = () => this.luz.pose(); }
  /** The vault is painted once and not at every point of every picture. */
  vault(sky) { this.cielo = new Cielo(sky, TONO, ACABA); }
  /** Before the shaders of a place are made. */
  ready(scene) { todos(scene); }
  /** Runs fn with the renderer as it is for the picture; the locks and whoever paints a picture of their own find it as they expect it. */
  with(fn) { const r = this.gfx.renderer, was = r.getRenderTarget(), tm = r.toneMapping, cs = r.outputColorSpace; r.setRenderTarget(null); r.toneMapping = THREE.CustomToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; try { return fn(); } finally { r.toneMapping = tm; r.outputColorSpace = cs; r.setRenderTarget(was); } }
  /** Another place or another brightness. g: exposure, tint, dark, high (colours), lift, sat, contrast, vignette */
  tone(g) {
    corner.z = g.vignette * 0.45; const say = JSON.stringify(g); if (say === this.said) return; this.said = say; this.g = g; const D = cube.image.data, o = [0, 0, 0], at = Float64Array.from({ length: N }, (_, i) => (pow(2, i / (N - 1) * E) - 1) / A);
    for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { finish(g, at[x], at[y], at[z], o); D[i] = o[0] * 255 + 0.5; D[i + 1] = o[1] * 255 + 0.5; D[i + 2] = o[2] * 255 + 0.5; D[i + 3] = 255; } cube.needsUpdate = true;
  }
  /** A colour as it is seen, for the empty background. */
  seen(c) { const o = finish(this.g, c.r, c.g, c.b, [0, 0, 0]); return new THREE.Color(...o); }
  resize(w, h, dpr) { const r = this.gfx.renderer, k = r.getSize(new THREE.Vector2()); if (r.getPixelRatio() !== dpr) r.setPixelRatio(dpr); if (k.x !== w || k.y !== h) r.setSize(w, h, false); this.size.width = r.domElement.width; this.size.height = r.domElement.height; corner.x = 1 / this.size.width; corner.y = 1 / this.size.height; }
}
