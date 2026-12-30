// Few shaders for many materials (low and medium). A phone makes its shaders one after another, a fifth of a second each, and a street had a hundred
// that differed in a number or in a map that was not there. Here what differs becomes a uniform, or a map of one point that changes nothing,
// and all those materials share one program. What is seen is the same. ?juntos=0 turns it off, ?juntos=1 turns it on at any level (tests).
import * as THREE from 'three';
import { Q, params } from './core.js';
import { under } from './pelos.js';

const asked = params.get('juntos');
export const juntos = () => asked != null ? asked !== '0' : Q.level === 'low' || Q.level === 'med';
/** The people share theirs at any level: forty-six bodies had twenty-five shaders that differed in seven numbers, and each of those is all the lamps told again in every picture (js/cuadrilla.js) and a shader more to make while the place loads. ?gente=0 turns it off. */
const folk = () => juntos() || asked == null && params.get('gente') !== '0';

// three writes the light of a lamp once for each lamp, seven times over, and works all of them out in every point. As a loop the shader is a fraction of the length,
// and a lamp too far to reach a point costs next to nothing there. No lamp of ours casts a shadow (the sun or the moon does), so that part is left out. ?bucle=0: as three has it.
if (params.get('bucle') !== '0') {
  const C = THREE.ShaderChunk, a = C.lights_fragment_begin, i = a.indexOf('#pragma unroll_loop_start', a.indexOf('PointLight pointLight;')), end = '#pragma unroll_loop_end', j = a.indexOf(end, i);
  if (i < 0 || j < 0) console.warn('juntos: this three.js writes its lamps in another way'); else C.lights_fragment_begin = a.slice(0, i) + `for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ]; getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}` + a.slice(j + end.length);
}

const one = (data, type) => { const t = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, type); t.needsUpdate = true; return t; };
let WHITE, FLAT; const white = () => WHITE ??= one(new Uint8Array([255, 255, 255, 255]), THREE.UnsignedByteType), flat = () => FLAT ??= one(new Uint16Array([0x3800, 0x3800, 0x3c00, 0x3c00]), THREE.HalfFloatType);   // half floats: a byte has no exact middle
const NONE = THREE.Material.prototype.onBeforeCompile, ONES = [1, 1, 1];
/** Whether a map says nothing. */
export const neutral = t => !!t && (t === WHITE || t === FLAT);
/** Whether the geometry's colours count for this material, whatever the shared program reads. */
export const colours = m => m.vertexColors && !m._plain;
/** Whether it is seen from the front only, whatever the shared program says. */
export const oneSided = m => m._cull || m.side === THREE.FrontSide && m.shadowSide == null;

// Seen from one side or from both, solid or with holes: two shaders more of each. All of them are declared with two sides and not solid, and what they are is told to the card when they are drawn.
const cull = m => { if (m.side === THREE.FrontSide && m.shadowSide == null) { m._cull = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; } }, solid = m => { if (!m.transparent && m.blending === THREE.NormalBlending && !m.alphaToCoverage) { m._solid = true; m.blending = THREE.CustomBlending; } };
const hooked = new WeakSet(); function hook(state) {
  hooked.add(state); const set = state.setMaterial; state.setMaterial = (m, cw) => { const c = m._cull === true, s = m._solid === true; if (!c && !s) return set(m, cw); if (c) m.side = THREE.FrontSide; if (s) m.blending = THREE.NormalBlending; set(m, cw); if (c) m.side = THREE.DoubleSide; if (s) m.blending = THREE.CustomBlending; };
}

/** The maps a material does not have, as maps of one point. */
function fill(m) {
  if (m.alphaMap || m.lightMap || m.displacementMap || m.wireframe || m.flatShading) return false;
  m.map ??= white(); m.roughnessMap ??= white(); m.metalnessMap ??= white(); m.aoMap ??= white(); m.emissiveMap ??= white(); if (!m.bumpMap) m.normalMap ??= flat();
  if (!m.vertexColors) { m._plain = true; m.vertexColors = true; m.defaultAttributeValues = { color: ONES }; } return true;
}

// The people (js/people.js) carry their numbers as defines: where the hand begins, how the cloth is woven, which part of the picture is shoe.
const SIZE = { HANDX: 1, FUZZ: 1, FOLD: 1, TINT: 3, ROUGH: 1, IRIS: 1, IRIS_R: 1, LOCKS: 1, SHOE_G: 1, SHOE_K: 1, SHOE_L: 4, SHOE_R: 4, SHOE_W: 4, SHOE_T: 4, HAND_L: 4, HAND_R: 4 }, KIND = [, 'float', 'vec2', 'vec3', 'vec4'];
const numbers = s => (String(s).replace(/vec\d/g, '').match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number), literal = s => !/[a-z]/i.test(String(s).replace(/vec\d/g, '').replace(/\de-?\d/gi, ''));
// A body with the place of its hands on the picture and one without, a head with a painted beard and one without, close-up or not: what was asked with #ifdef is asked with a number.
const OUT = [2, 2, 3, 3], HANDS = /#ifdef HAND_L\s+float hand = ([^;]+);\s+#else\s+float hand = ([^;]+);\s+#endif/, SHOES = /#ifdef SHOE_L\s+float sole = (max\([^;]+\)), shoe = ([^;]+);\s+#else\s+float sole = 0\.0, shoe = ([^;]+);\s+#endif/, FOREHEAD = /#ifndef DENSE\s+if \( ([^;{]+?) \) normal = ([^;]+);\s+#endif/;
const SAME = {
  'llavise-body': { key: 'llavise-body', fits: f => HANDS.test(f) && SHOES.test(f), quad: ['HAND_L', 'HAND_R', 'SHOE_L', 'SHOE_R', 'SHOE_W', 'SHOE_T'], always: ['DENSE'], sides: true, lacks: D => ({ HANDS: +('HAND_L' in D), SHOES: +('SHOE_L' in D) }),
    text: s => s.fragmentShader.replace(HANDS, 'float hand = HANDS_ > 0.5 ? $1 : $2;').replace(SHOES, 'float sole = $1, shoe = SHOES_ > 0.5 ? $2 : $3;') },
  'llavise-head': { key: 'llavise-head-piel', fits: f => FOREHEAD.test(f), quad: [], always: ['PIEL'], drop: 'DENSE', lacks: D => ({ DENSE: +('DENSE' in D) }), text: (s, k) => { if (k === 'llavise-head') under(s); return s.fragmentShader.replace(FOREHEAD, 'if ( DENSE_ < 0.5 && $1 ) normal = $2;'); } } };
SAME['llavise-head-piel'] = SAME['llavise-head']; SAME['llavise-body-manos'] = { ...SAME['llavise-body'], key: 'llavise-body-manos' };   // the bodies that wear hands of their own (js/manos.js)
/** How a material of the people becomes the same as the others of its kind; nothing if js/people.js no longer writes it as this file expects: then each has its own shader, as before. */
function same(m, own, key) {
  const k = SAME[key]; if (!k) return null; if (k.ok === undefined) { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; own.call(m, s); if (!(k.ok = k.fits(s.fragmentShader))) console.warn('juntos: ' + key + ' is written in another way, its shaders are not shared'); } return k.ok ? k : null;
}
export function people(m) {   // m may be a copy of one that is done already: then its numbers have names, and only its sides are missing
  const D = m.defines, U = {}, dec = [], put = (name, v) => { const n = v.length; U['j' + name] = { value: n === 1 ? v[0] : new THREE['Vector' + n](...v) }; dec.push(`uniform ${KIND[n]} j${name};`); return 'j' + name; };
  for (const k in SIZE) if (k in D && literal(D[k])) { let v = numbers(D[k]); if (v.length === 1 && SIZE[k] > 1) v = Array(SIZE[k]).fill(v[0]); if (v.length === SIZE[k]) D[k] = put(k, v); }
  if (literal(D.FAB)) { const v = numbers(D.FAB); if (v.length === 6) D.FAB = `${put('FABC', v.slice(0, 4))}, ${put('FABS', v.slice(4))}.x, jFABS.y`; }
  const own = m.onBeforeCompile, k0 = m.customProgramCacheKey().replace(/\|j$/, ''), kind = same(m, own, k0), key = kind ? kind.key : k0; if (kind) { for (const [k, v] of Object.entries(kind.lacks(D))) if (!(k + '_' in D)) D[k + '_'] = put(k, [v]); for (const k of kind.quad) if (!(k in D)) D[k] = put(k, OUT); if (!('SHOE_K' in D) && kind.quad.length) D.SHOE_K = put('SHOE_K', [0]); if (!('ESPE' in D)) for (const k of kind.always) D[k] = ''; delete D[kind.drop]; m.emissiveMap ??= white(); if (kind.sides) cull(m); }
  if (/hair|pelo/.test(key)) solid(m); m.defines = Object.fromEntries(Object.entries(D).sort(([a], [b]) => a < b ? -1 : 1)); dec.sort();   // in one order, or the same text would be two shaders
  m.onBeforeCompile = (s, r) => { own.call(m, s, r); if (kind) s.fragmentShader = kind.text(s, k0); Object.assign(s.uniforms, U); s.fragmentShader = dec.filter(d => !s.fragmentShader.includes(d)).join('\n') + '\n' + s.fragmentShader; }; m.customProgramCacheKey = () => key + '|j';
}

/** Makes a material ready to share its program. Once for each. */
export function junta(m) {
  if (m._junto) return; m._junto = true; if (!juntos()) { if (m.type === 'MeshStandardMaterial' && m.defines?.FAB && m.onBeforeCompile !== NONE && folk()) { people(m); m.needsUpdate = true; } return; } if (m.type !== 'MeshStandardMaterial' && m.type !== 'MeshBasicMaterial') return;
  if (m.type === 'MeshBasicMaterial') { if (!m.map) { m.map = white(); m.needsUpdate = true; } return; }   // for its shadow: those with a map and those without are two shaders more
  const own = m.onBeforeCompile !== NONE && m.onBeforeCompile !== comun && !m.name.startsWith('comun'); if (own && m.defines?.FAB) people(m);
  else if (m.userData.propio) { if (m.emissiveMap && m.emissiveMap === m.map) m.emissiveMap = null; }   // js/mats.js: its shader lights with its own colour
  else if (!own) { if (fill(m)) { m._glow = +m.name.startsWith('comun'); m.onBeforeCompile = comun; m.customProgramCacheKey = () => 'comun-dentro'; cull(m); solid(m); } } else m.map ??= white();   // _glow: the flat colours of a lit room shine in their own colour
  if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; m.needsUpdate = true;
}
/** The flat colours of the shops (js/tiendas/kit.js) give back their own colour; how much, the red of their little palette says. _glow: 1 for those, 0 for whoever only shares their shader. */
export function comun(s) { s.uniforms.jGlow = { value: this?._glow ?? 1 }; s.fragmentShader = 'uniform float jGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	#ifdef USE_ROUGHNESSMAP
	totalEmissiveRadiance *= mix( vec3( 1.0 ), vColor.rgb * texelRoughness.r, jGlow );
	#else
	totalEmissiveRadiance *= mix( vec3( 1.0 ), vColor.rgb, jGlow );
	#endif`); }
/** All the materials under an object. */
export function juntaTodo(o) { if (!folk()) return; o.traverse(x => { const m = x.material; if (m) for (const q of Array.isArray(m) ? m : [m]) if (!q._junto) junta(q); }); }
// whatever comes on stage later passes through here before it is drawn for the first time
const P = THREE.MeshStandardMaterial.prototype, copy = P.copy; P.copy = function (s) { copy.call(this, s); if (s._plain) this.vertexColors = false; if (s._cull) { this.side = THREE.FrontSide; this.shadowSide = null; } if (s._solid) this.blending = THREE.NormalBlending; return this; };
P.onBeforeRender = function (r) { if (!this._junto) junta(this); if (!hooked.has(r.state)) hook(r.state); };
