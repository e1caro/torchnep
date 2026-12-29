// What moves without leaving its order. The things of a place lie in the card's memory where they stood when they came to rest (js/lote.js); a street lantern that swings, a tile that turns, a door that opens had to be taken out
// and drawn by itself, and in a market with ten lanterns that was thirty orders. Here it stays: every corner of it carries, in the same number that says its material (`ficha`), a lane from 1 to 127, and the shader finds in a small table
// how to go from where it was laid to where it is now. Everything that does not move carries lane 0 and looks at nothing.
// It is written once into the shader that all solid materials of three.js share, so it adds no programs.
import * as THREE from 'three';

export const LANE = 512, LANES = 128, OFF = /[?&]mueve=0/.test(location.search);
const data = new Float32Array(16 * LANES), table = new THREE.DataTexture(data, 4, LANES, THREE.RGBAFormat, THREE.FloatType), free = Array.from({ length: LANES - 1 }, (_, i) => LANES - 1 - i), _m = new THREE.Matrix4();
table.name = 'mueve'; table.needsUpdate = true; table.isTexture = false;   // so that every material has this same table, and not a copy of it (three.js copies the pictures it finds among the values of a shader)
for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.uMueve = { value: table };
{ const C = THREE.ShaderChunk, V = '#if defined( STANDARD ) && ! defined( USE_SKINNING ) && ! defined( USE_INSTANCING )', add = (k, s) => { C[k] += `\n${V}\n${s}\n#endif\n`; };
  add('batching_pars_vertex', 'attribute float ficha; uniform highp sampler2D uMueve; mat4 mueve() { int k = int( ficha + 0.5 ) / 512; return mat4( texelFetch( uMueve, ivec2( 0, k ), 0 ), texelFetch( uMueve, ivec2( 1, k ), 0 ), texelFetch( uMueve, ivec2( 2, k ), 0 ), texelFetch( uMueve, ivec2( 3, k ), 0 ) ); }');
  add('beginnormal_vertex', 'if ( ficha > 511.5 ) objectNormal = mat3( mueve() ) * objectNormal;'); add('begin_vertex', 'if ( ficha > 511.5 ) transformed = ( mueve() * vec4( transformed, 1.0 ) ).xyz;'); }

/** A lane for somebody who has begun to move, or 0 when all are taken. */
export const lane = () => free.pop() ?? 0;
export const back = k => { if (k) free.push(k); };
/** Where the one in this lane is now: `now` its matrix, `inv` the inverse of the one it was laid with. */
export function put(k, now, inv) { _m.multiplyMatrices(now, inv).toArray(data, k * 16); table.needsUpdate = true; return _m; }
