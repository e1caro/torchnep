// Few shaders for many materials (low and medium). A phone makes its shaders one after another, a fifth of a second each, and a street had a hundred
// that differed in a number or in a map that was not there. Here what differs becomes a uniform, or a map of one point that changes nothing,
// and all those materials share one program. What is seen is the same. ?juntos=0 turns it off, ?juntos=1 turns it on at any level (tests).
import * as THREE from 'three';
import { Q, params } from './core.js';

const asked = params.get('juntos');
export const juntos = () => asked != null ? asked !== '0' : Q.level === 'low' || Q.level === 'med';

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

/** The maps a material does not have, as maps of one point. */
function fill(m) {
  if (m.alphaMap || m.lightMap || m.displacementMap || m.wireframe || m.flatShading) return false;
  m.map ??= white(); m.roughnessMap ??= white(); m.metalnessMap ??= white(); m.aoMap ??= white(); m.emissiveMap ??= white(); if (!m.bumpMap) m.normalMap ??= flat();
  if (!m.vertexColors) { m._plain = true; m.vertexColors = true; m.defaultAttributeValues = { color: ONES }; } return true;
}

// The people (js/people.js) carry their numbers as defines: where the hand begins, how the cloth is woven, which part of the picture is shoe.
const SIZE = { HANDX: 1, FUZZ: 1, FOLD: 1, TINT: 3, ROUGH: 1, IRIS: 1, IRIS_R: 1, LOCKS: 1, SHOE_G: 1, SHOE_K: 1, SHOE_L: 4, SHOE_R: 4, SHOE_W: 4, SHOE_T: 4, HAND_L: 4, HAND_R: 4 }, KIND = [, 'float', 'vec2', 'vec3', 'vec4'];
const numbers = s => (String(s).replace(/vec\d/g, '').match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number), literal = s => !/[a-z]/i.test(String(s).replace(/vec\d/g, '').replace(/\de-?\d/gi, ''));
function people(m) {
  const D = m.defines, U = {}, dec = [], put = (name, v) => { const n = v.length; U['j' + name] = { value: n === 1 ? v[0] : new THREE['Vector' + n](...v) }; dec.push(`uniform ${KIND[n]} j${name};`); return 'j' + name; };
  for (const k in SIZE) if (k in D && literal(D[k])) { let v = numbers(D[k]); if (v.length === 1 && SIZE[k] > 1) v = Array(SIZE[k]).fill(v[0]); if (v.length === SIZE[k]) D[k] = put(k, v); }
  if (literal(D.FAB)) { const v = numbers(D.FAB); if (v.length === 6) D.FAB = `${put('FABC', v.slice(0, 4))}, ${put('FABS', v.slice(4))}.x, jFABS.y`; }
  const own = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = s => { own.call(m, s); Object.assign(s.uniforms, U); s.fragmentShader = dec.filter(d => !s.fragmentShader.includes(d)).join('\n') + '\n' + s.fragmentShader; }; m.customProgramCacheKey = () => key + '|j';
}

/** Makes a material ready to share its program. Once for each. */
export function junta(m) {
  if (m._junto) return; m._junto = true; if (!juntos() || (m.type !== 'MeshStandardMaterial' && m.type !== 'MeshBasicMaterial')) return;
  if (m.type === 'MeshBasicMaterial') { if (!m.map) { m.map = white(); m.needsUpdate = true; } return; }   // for its shadow: those with a map and those without are two shaders more
  const own = m.onBeforeCompile !== NONE; if (own && m.defines?.FAB) people(m);
  else if (m.name.startsWith('comun')) { if (!own) { m.onBeforeCompile = comun; m.customProgramCacheKey = () => 'comun-dentro'; } fill(m); }   // flat colours: with and without the glow of a lit room
  else if (m.userData.propio) { if (m.emissiveMap && m.emissiveMap === m.map) m.emissiveMap = null; }   // js/mats.js: its shader lights with its own colour
  else if (!own) fill(m); else m.map ??= white();
  if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; m.needsUpdate = true;
}
/** The flat colours of the shops (js/tiendas/kit.js) give back their own colour; how much, the red of their little palette says. */
export const comun = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	totalEmissiveRadiance *= vColor.rgb;
	#ifdef USE_ROUGHNESSMAP
	totalEmissiveRadiance *= texelRoughness.r;
	#endif`); };
/** All the materials under an object. */
export function juntaTodo(o) { if (!juntos()) return; o.traverse(x => { const m = x.material; if (m) for (const q of Array.isArray(m) ? m : [m]) if (!q._junto) junta(q); }); }
// whatever comes on stage later passes through here before it is drawn for the first time
const P = THREE.MeshStandardMaterial.prototype, copy = P.copy; P.copy = function (s) { copy.call(this, s); if (s._plain) this.vertexColors = false; return this; };
P.onBeforeRender = function () { if (!this._junto) junta(this); };
