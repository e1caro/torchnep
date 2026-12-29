// What moves without leaving its order. The things of a place lie in the card's memory where they stood when they came to rest (js/lote.js); a street lantern that swings, a tile that turns, a door that opens had to be taken out
// and drawn by itself, and in a market with ten lanterns that was thirty orders. Here it stays: every corner of it carries, in the same number that says its material (`ficha`), a lane from 1 to 127, and the shader finds in a small table
// how to go from where it was laid to where it is now. Everything that does not move carries lane 0 and looks at nothing.
// It is written once into the shader that all solid materials of three.js share, so it adds no programs.
// The same table has a second half: how much light of their own the insides of the shops give back (tiendas/kit.js, calida). The wood of the street and the wood of four shops were five orders for that alone; with
// a line of the table in every corner (`ficha`, 2 to 511; whoever is not in the batches has no such number, and there the card gives what was left behind by somebody else, a 0 or a 1) they are one (js/fichas.js, the sisters). Low and medium only, where the surfaces of a kind share their shader (js/mats.js).
import * as THREE from 'three';

export const LANE = 512, LANES = 128, WARM = 512, OFF = /[?&]mueve=0/.test(location.search);
const data = new Float32Array(16 * LANES + 4 * WARM), table = new THREE.DataTexture(data, 4, LANES + WARM / 4, THREE.RGBAFormat, THREE.FloatType), free = Array.from({ length: LANES - 1 }, (_, i) => LANES - 1 - i), rows = Array.from({ length: WARM - 2 }, (_, i) => WARM - 1 - i), _m = new THREE.Matrix4();
table.name = 'mueve'; table.needsUpdate = true; table.isTexture = false;   // so that every material has this same table, and not a copy of it (three.js copies the pictures it finds among the values of a shader)
for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.uMueve = { value: table };
{ const C = THREE.ShaderChunk, V = '#if defined( STANDARD ) && ! defined( USE_SKINNING ) && ! defined( USE_INSTANCING )', add = (k, s) => { C[k] += `\n${V}\n${s}\n#endif\n`; };
  add('batching_pars_vertex', 'attribute float ficha; uniform highp sampler2D uMueve; mat4 mueve() { int k = int( ficha + 0.5 ) / 512; return mat4( texelFetch( uMueve, ivec2( 0, k ), 0 ), texelFetch( uMueve, ivec2( 1, k ), 0 ), texelFetch( uMueve, ivec2( 2, k ), 0 ), texelFetch( uMueve, ivec2( 3, k ), 0 ) ); }');
  add('beginnormal_vertex', 'if ( ficha > 511.5 ) objectNormal = mat3( mueve() ) * objectNormal;'); add('begin_vertex', 'if ( ficha > 511.5 ) transformed = ( mueve() * vec4( transformed, 1.0 ) ).xyz;'); }

/** Written into the shader of the stones: the light of its own that a corner asks for, in place of that of the material. */
export function calor(s) {
  s.vertexShader = s.vertexShader.replace('void main() {', 'flat varying vec3 vCalor;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
	vCalor = vec3( - 1.0 );
	#if ! defined( USE_SKINNING ) && ! defined( USE_INSTANCING )
	{ int r = int( ficha + 0.5 ) & 511; if ( r > 1 ) vCalor = texelFetch( uMueve, ivec2( r & 3, ${LANES} + ( r >> 2 ) ), 0 ).rgb; }
	#endif`);
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'flat varying vec3 vCalor;\nvoid main() {').replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = vCalor.x < 0.0 ? emissive : vCalor;');
}
/** A line of the second half, or 0; and what it says. */
export const line = () => rows.pop() ?? 0;
export const unline = k => { if (k) rows.push(k); };
export function warm(k, r, g, b) { const o = 16 * LANES + k * 4; if (data[o] === Math.fround(r) && data[o + 1] === Math.fround(g) && data[o + 2] === Math.fround(b)) return; data[o] = r; data[o + 1] = g; data[o + 2] = b; table.needsUpdate = true; }

/** A lane for somebody who has begun to move, or 0 when all are taken. */
export const lane = () => free.pop() ?? 0;
export const back = k => { if (k) free.push(k); };
/** Where the one in this lane is now: `now` its matrix, `inv` the inverse of the one it was laid with. */
export function put(k, now, inv) { _m.multiplyMatrices(now, inv).toArray(data, k * 16); table.needsUpdate = true; return _m; }
