// All the solid things of a place in a handful of orders, for phones (level low). It does what js/fichas.js does for the other levels, in the same words for js/lote.js: a material gets a line in a table and a team that draws it, and each corner of a piece says
// the number of that line (`ficha`). But here a surface is only its picture and its colour, lit by the grid of light (js/rejilla.js), with a light of its own if it has one: no relief, no shine, no metal. So every solid material fits, those with a shader of
// their own too (plaster, brick, setts: js/mats.js), a point costs three pictures (the wall, the light, the film), and a team holds twelve walls.
import * as THREE from 'three';
import { neutral } from './juntos.js';
import './mueve.js';
import { LUZ, VIVAS, NU } from './rejilla.js';
import { TONO } from './ligera.js';

const WIDE = 4, NONE = THREE.Material.prototype.onBeforeCompile, real = t => t && !neutral(t) ? t : null, { max, min, round } = Math;
const MAP = 1, LIT = 2;   // the picture gives the colour; the light of its own has the colours of the picture
const OWN = /totalEmissiveRadiance \*= vColor\.rgb/;

/** What a material needs, or null when it cannot be in a team. */
function needs(m) {
  if (!m.isMeshStandardMaterial || m.side === THREE.BackSide || m.transparent || m.wireframe || m.flatShading || m.alphaHash || m.alphaToCoverage || m.visible === false || m.clippingPlanes || m.alphaMap || m.displacementMap || m.lightMap) return null;
  let tint = m._glow === 1; const own = m.onBeforeCompile; if (own !== NONE && !m.userData.propio && m._glow === undefined) { if (!OWN.test(String(own))) return null; tint = true; }
  const map = real(m.map), glow = real(m.emissiveMap), pic = map ?? glow; if (map && glow && map !== glow || pic && (pic.channel || pic.isVideoTexture || pic.isRenderTargetTexture)) return null; if (pic) { if (pic.matrixAutoUpdate) pic.updateMatrix(); const a = pic.matrix.elements; if (Math.abs(a[1]) + Math.abs(a[3]) > 1e-4) return null; }
  return { pic, tint, flags: (map ? MAP : 0) | (glow || m.userData.propio && map ? LIT : 0), key: [m.side === THREE.DoubleSide && !m._cull ? 2 : 1, m.alphaTest > 0 ? 1 : 0, m.depthTest, m.depthWrite, m.depthFunc, m.polygonOffset && m.polygonOffsetFactor + ',' + m.polygonOffsetUnits, m.fog, m.toneMapped, m.colorWrite].join('|') };
}

const VS = /* glsl */`
attribute float ficha; uniform highp sampler2D fTabla, uMueve; uniform highp vec4 llU[ ${NU} ]; varying highp vec4 vLl; varying highp vec4 vFu; varying vec4 vAmb; varying vec3 vTono; flat varying vec4 vGlow;
void main() {
	int f = int( ficha + 0.5 ), r = f & 511, k = f >> 9; vec4 a = texelFetch( fTabla, ivec2( 0, r ), 0 ), b = texelFetch( fTabla, ivec2( 1, r ), 0 ), c = texelFetch( fTabla, ivec2( 2, r ), 0 ); vec3 p = position, n = normal;
	if ( k > 0 ) { mat4 m = mat4( texelFetch( uMueve, ivec2( 0, k ), 0 ), texelFetch( uMueve, ivec2( 1, k ), 0 ), texelFetch( uMueve, ivec2( 2, k ), 0 ), texelFetch( uMueve, ivec2( 3, k ), 0 ) ); p = ( m * vec4( p, 1.0 ) ).xyz; n = mat3( m ) * n; }
	p = ( modelMatrix * vec4( p, 1.0 ) ).xyz; n = normalize( mat3( modelMatrix ) * n ); vec4 v = viewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * v; vec3 e = normalize( cameraPosition - p );
	#ifdef DOBLE
		n += e * ( 2.0 * max( 0.0, - dot( n, e ) ) );
	#endif
	vLl = vec4( ( p + n * 0.42 - llU[ 4 ].xyz ) * llU[ 5 ].xyz, 0.62 + ( n.y > 0.0 ? 1.08 : 0.3 ) * n.y );
	vAmb = vec4( mix( llU[ 1 ].rgb, llU[ 0 ].rgb, 0.58 + n.y * CARA ) * ( 1.0 - 0.28 * max( 0.0, n.y ) ), max( 0.0, dot( n, e ) ) ); vFu = vec4( uv * c.xy + c.zw, - v.z, max( 0.0, dot( n, llU[ 3 ].xyz ) ) );
	vTono = a.rgb * color; vGlow = vec4( b.w > 0.5 ? b.rgb * color : b.rgb, a.w );
}`;
const pick = (a, b) => b - a === 1 ? `return texture2D( fT[ ${a} ], u );` : `if ( i < ${a + b >> 1} ) { ${pick(a, a + b >> 1)} } else { ${pick(a + b >> 1, b)} }`;
const FS = many => /* glsl */`
precision mediump float; precision mediump sampler2D; precision mediump sampler3D;
uniform sampler2D fT[ ${many} ]; uniform sampler3D llRejilla; uniform highp vec4 llU[ ${NU} ]; uniform vec3 fogColor; uniform float fogDensity, fogNear, fogFar; varying highp vec4 vLl; varying highp vec4 vFu; varying vec4 vAmb; varying vec3 vTono; flat varying vec4 vGlow;
#define vFogDepth vFu.z
${VIVAS}
vec4 lee( int i, highp vec2 u ) { ${pick(0, many)} }
void main() {
	int f = int( vGlow.w + 0.5 ), i = f >> 2; vec4 t = vec4( 1.0 ); if ( f > 0 ) t = lee( i, vFu.xy );
	#ifdef HUECOS
		if ( t.a < 0.5 ) discard;
	#endif
	vec3 c = ( f & ${MAP} ) != 0 ? t.rgb * vTono : vTono; vec4 g = texture( llRejilla, vLl.xyz ); vec3 l = g.rgb * g.rgb * ( llU[ 0 ].w * vLl.w ), e = l + vAmb.rgb + llU[ 2 ].rgb * ( vFu.w * clamp( g.a * 2.0 - 0.5, 0.0, 1.0 ) );
	float q = vFu.z * vFu.z, w = max( 0.0, 1.0 - q * 0.0123 ); e += llU[ 6 ].rgb * ( vAmb.w * w * w / ( 1.0 + 0.47 * q ) );
	if ( llU[ 1 ].w > 0.5 ) { highp vec3 o = vLl.xyz / llU[ 5 ].xyz + llU[ 4 ].xyz, n = normalize( cross( dFdx( o ), dFdy( o ) ) ); e += llVivas( dot( n, cameraPosition - o ) < 0.0 ? - n : n ); }
	c = c * e + e * ( llU[ 3 ].w + clamp( 0.6 * ( c.g - max( c.r, c.b ) ), 0.0, 0.03 ) ) + l * ( 0.2 * max( 0.0, vLl.w - 1.1 ) ) + ( ( f & ${LIT} ) != 0 ? vGlow.rgb * t.rgb : vGlow.rgb );
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
}`;

let B_; const BLANK = () => { if (!B_) { B_ = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); B_.needsUpdate = true; } return B_; }, UM = THREE.ShaderLib.standard.uniforms.uMueve;
/** Places near each other get numbers near each other. */
function curve(x, z) { let a = max(0, min(1023, round((x + 512) / 6))), b = max(0, min(1023, round((z + 512) / 6))), n = 0; for (let i = 9; i >= 0; i--) { const p = a >> i & 1, q = b >> i & 1; n = n * 4 + (3 * p ^ q); if (!q) { if (p) { a = 1023 - a; b = 1023 - b; } [a, b] = [b, a]; } } return n; }

export class Llanas {
  constructor(renderer) {
    this.many = min(14, renderer.capabilities.maxTextures - 4); this.rows = new Map(); this.teams = []; this.n = 0; this.free = []; this.data = new Float32Array(WIDE * 4 * 512); this.table = new THREE.DataTexture(this.data, WIDE, 512, THREE.RGBAFormat, THREE.FloatType); this.table.needsUpdate = true; this.uTable = { value: this.table };
    const e = renderer.getContext().getExtension('WEBGL_provoking_vertex'); e?.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL);
  }
  id(m, col) { return m.uuid + (col ? '|c' : ''); }
  /** The materials of a place, all together. L: [material, whether its corners have colours, whether shadows fall on it, x, z, how far it is spread] */
  plan(L) { const A = []; for (const [m, col, , x, z, wide] of L) { const q = needs(m); if (q && !this.rows.has(this.id(m, col))) A.push({ m, col, q, at: wide > 45 ? -1 : curve(x, z) }); } A.sort((a, b) => a.at - b.at); for (const a of A) this.join(a); }
  /** The line of a material in the table and its team, or null when it goes alone. */
  of(m, col) { const r = this.rows.get(this.id(m, col)); if (r) return r; if (this.no?.has(m)) return null; const q = needs(m); return q && this.join({ m, col, q }); }
  join({ m, col, q }) {
    const id = this.id(m, col), had = this.rows.get(id); if (had) return had; if (!this.free.length && this.n === 512) return null; const key = q.key + '#' + (col ? 1 : 0); let t = null; for (const x of this.teams) if (x.key === key && (!q.pic || x.pics.includes(q.pic))) { t = x; break; } if (!t) t = this.teams.find(x => x.key === key && x.n < this.many); if (!t) t = this.team(m, key, col, q);
    if (q.pic && !t.pics.includes(q.pic)) t.pics[t.n++] = q.pic; const r = { m, q, team: t, row: this.free.pop() ?? this.n++, v: new Float64Array(12).fill(NaN), sun: true }; this.rows.set(id, r); this.write(r); return r;
  }
  team(m, key, col, q) {
    const [side, holes] = key.split('|'), pics = Array(this.many).fill(BLANK()), t = { key, col, pics, n: 0, mat: null }; this.teams.push(t);
    const M = t.mat = new THREE.ShaderMaterial({ name: 'llana', vertexShader: VS, fragmentShader: FS(this.many), vertexColors: true, fog: m.fog, toneMapped: m.toneMapped, side: side === '2' ? THREE.DoubleSide : THREE.FrontSide, depthTest: m.depthTest, depthWrite: m.depthWrite, depthFunc: m.depthFunc, colorWrite: m.colorWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
      defines: { CARA: side === '2' ? '0.22' : '0.42', ...(side === '2' ? { DOBLE: '' } : {}), ...(holes === '1' ? { HUECOS: '' } : {}) }, uniforms: { fT: { value: pics }, fTabla: this.uTable, uMueve: UM, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 2 }, ...LUZ, ...TONO } });
    M._junto = true; if (!col) M._plain = true; return t;
  }
  /** Once a picture: who has changed. Returns those that can no longer be in their team. */
  look() { let gone = null, any = false; for (const r of this.rows.values()) { const m = r.m, q = r.q; if (m.transparent || m.visible === false || (real(m.map) ?? real(m.emissiveMap)) !== q.pic) { (gone ??= []).push(r); continue; } if (this.write(r)) any = true; } if (any) this.table.needsUpdate = true; return gone; }
  leave(r) { for (const [k, x] of this.rows) if (x === r) this.rows.delete(k); this.free.push(r.row); (this.no ??= new WeakSet()).add(r.m); }
  write(r) {
    const { m, q, v } = r, c = m.color, e = m.emissive, k = m.emissiveIntensity, d = 1 - (m.metalnessMap ? 0 : 0.5 * m.metalness); let x = false, i = 0; const put = n => { if (v[i] !== n) { v[i] = n; x = true; } i++; };
    put(c.r * d); put(c.g * d); put(c.b * d); if (v[3] !== v[3]) { v[3] = q.pic ? r.team.pics.indexOf(q.pic) * 4 + q.flags : 0; x = true; } i = 4; put(e.r * k); put(e.g * k); put(e.b * k); put(q.tint ? 1 : 0); const a = q.pic?.matrix.elements; put(a ? a[0] : 1); put(a ? a[4] : 1); put(a ? a[6] : 0); put(a ? a[7] : 0);
    if (x) { this.data.set(v, r.row * WIDE * 4); this.table.needsUpdate = true; } return x;
  }
  dispose() { this.table.dispose(); for (const t of this.teams) t.mat.dispose(); this.teams.length = 0; this.rows.clear(); }
}
