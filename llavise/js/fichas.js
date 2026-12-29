// One order for many materials. With js/lote.js each material of a place is one order to the graphics card, and a street has a hundred of them, most of them plain ones that differ in a colour, in how rough they are, and in which picture they carry.
// Here those materials are teams. A team draws with one material of its own, that knows twelve pictures at once; every corner of a piece carries the number of its material (`ficha`), and with it the shader finds in a small table
// its colour, its glow, how rough and how metallic it is, and which of the pictures are its own. The pictures are the same and are read in the same way, so what is seen is the same; and the maps that say nothing are not read at all.
// A material that somebody changes while playing (a lamp that goes out) is looked at once a picture, and its line of the table is written again.
import * as THREE from 'three';
import { neutral, colours } from './juntos.js';
import { line, unline, warm } from './mueve.js';

const WIDE = 5, NONE = THREE.Material.prototype.onBeforeCompile, HARD = ['alphaMap', 'lightMap', 'displacementMap', 'envMap'], real = t => t && !neutral(t) ? t : null;
const MAP = 1, GLOW = 2, ROUGH = 4, METAL = 8, SHADE = 16, OWN = 32, SUN = 64, BUMP = 128;   // what the pictures of a material are for: its colour, its glow, roughness, metal, shade in the corners; OWN: it glows in the colour of its corners; SUN: shadows fall on it; BUMP: its relief is a height

/** What a material needs, or null when it cannot be in a team. */
function needs(m) {
  if (m.type !== 'MeshStandardMaterial' || m.side === THREE.BackSide || m.transparent || m.wireframe || m.flatShading || m.alphaHash || m.alphaToCoverage || m.visible === false || m.clippingPlanes || m.userData.propio) return null; for (const k of HARD) if (m[k]) return null;
  let own = 0; if (m.onBeforeCompile !== NONE) { if (!/^s => \{ s\.fragmentShader = s\.fragmentShader\.replace\('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\n\\ttotalEmissiveRadiance \*= vColor\.rgb;'\); \}$/.test(String(m.onBeforeCompile).trim())) return null; own = OWN; }
  const map = real(m.map), glow = real(m.emissiveMap), nor = real(m.normalMap), bump = real(m.bumpMap), ro = real(m.roughnessMap), me = real(m.metalnessMap), ao = real(m.aoMap), orm = ro ?? me ?? ao;
  if (map && glow && map !== glow || nor && bump || nor && m.normalMapType !== THREE.TangentSpaceNormalMap || ro && ro !== orm || me && me !== orm || ao && ao !== orm) return null; const pic = map ?? glow, rel = nor ?? bump, all = [pic, rel, orm].filter(Boolean); if (all.some(t => t.channel || t.isVideoTexture || t.isRenderTargetTexture)) return null;
  for (const t of all) if (t !== all[0] && !(t.offset.equals(all[0].offset) && t.repeat.equals(all[0].repeat) && t.rotation === all[0].rotation && t.center.equals(all[0].center))) return null;   // one way of laying the pictures for all three
  return { pic, rel, orm, all: [...new Set(all)], flags: (map ? MAP : 0) | (glow ? GLOW : 0) | (ro ? ROUGH : 0) | (me ? METAL : 0) | (ao ? SHADE : 0) | own | (bump ? BUMP : 0), lay: all[0] ?? null,
    key: [m.side, m.shadowSide, m.alphaTest, m.depthTest, m.depthWrite, m.depthFunc, m.blending, m.polygonOffset && m.polygonOffsetFactor + ',' + m.polygonOffsetUnits, m.opacity, m.fog, m.toneMapped, m.dithering, m.colorWrite, m.stencilWrite, ao ? m.aoMapIntensity : 1, m.envMapIntensity, m.forceSinglePass, JSON.stringify(m.defines)].join('|') };
}

// The sisters: materials that are one and the same but for the light of its own that each gives back, as the wood of the street and that of every shop. They have a shader of their own kind (js/mats.js), which knows how to ask
// the table of js/mueve.js for that light, so they are one order too.
let ids_ = 0; const IDS = new WeakMap(), num = x => x ? IDS.get(x) ?? (IDS.set(x, ++ids_), ids_) : 0, SIS = !/[?&]hermanas=0/.test(location.search), PICS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap'], NUMS = ['roughness', 'metalness', 'opacity', 'aoMapIntensity', 'envMapIntensity', 'bumpScale'];
const kin = (m, col, sun) => !SIS || m.type !== 'MeshStandardMaterial' || !m.onBeforeCompile._calor || m.transparent || m.visible === false || m.emissiveMap && m.emissiveMap !== m.map && !neutral(m.emissiveMap) || HARD.some(k => m[k]) ? null
  : ['h', num(m.onBeforeCompile), m.side, m.shadowSide, m.alphaTest, m.depthTest, m.depthWrite, m.depthFunc, m.blending, m.polygonOffset && m.polygonOffsetFactor + ',' + m.polygonOffsetUnits, m.fog, m.toneMapped, m.color.getHex(), m.color.r, m.color.g, m.color.b, m.normalScale.x, m.normalScale.y, ...PICS.map(k => num(m[k])), ...NUMS.map(k => m[k]), JSON.stringify(m.defines)].join('|') + '#' + (col ? 1 : 0) + (sun ? 's' : '');
/** Still like the one they are drawn with. */
const akin = (m, M) => m.visible && !m.transparent && m.map === M.map && m.normalMap === M.normalMap && m.roughnessMap === M.roughnessMap && m.roughness === M.roughness && m.metalness === M.metalness && m.opacity === M.opacity && m.color.r === M.color.r && m.color.g === M.color.g && m.color.b === M.color.b;

export class Fichas {
  constructor(renderer) {
    const u = renderer.capabilities; this.many = Math.max(4, Math.min(12, u.maxTextures - 5)); this.rows = new Map(); this.teams = []; this.n = 0; this.free = []; this.size = 256; this.data = new Float32Array(WIDE * 4 * this.size); this.table = this.sheet(); this.uTable = { value: this.table };
    // all the corners of a triangle carry the same number, so any of them may speak for it; Windows is slow unless it is the first
    const e = renderer.getContext().getExtension('WEBGL_provoking_vertex'); e?.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); this.grad = /[?&]grad=1/.test(location.search);
  }
  sheet() { const t = new THREE.DataTexture(this.data, WIDE, this.size, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }

  /** The materials of a place, all together, so that those that are seen together share a team. L: [material, whether its corners have colours, whether shadows fall on it, x, z, how far it is spread] */
  plan(L) {
    const G = new Map(), H = new Map(); for (const [m, col, sun, x, z, wide] of L) { const id = this.id(m, col, sun); if (this.rows.has(id)) continue; const q = needs(m); if (!q) { const k = kin(m, col, sun); if (k) (H.get(k) ?? H.set(k, new Map()).get(k)).set(m, [m, col, sun]); continue; } const k = q.key + '#' + (col ? 1 : 0), at = wide > 45 ? -1 : curve(x, z); (G.get(k) ?? G.set(k, []).get(k)).push({ m, col, sun, q, at }); }
    for (const [k, S] of H) if (S.size > 1) for (const a of [...S.values()].sort((a, b) => a[0].id - b[0].id)) this.sister(...a, k);
    for (const [key, A] of G) { if (A.length < 2) continue; A.sort((a, b) => a.at - b.at || b.q.all.length - a.q.all.length); for (const a of A) this.join(a, key); }
  }
  id(m, col, sun) { return m.uuid + (col ? '|c' : '') + (sun ? '' : '|n'); }
  /** The line of a material in the table and its team, or null when it goes alone. */
  of(m, col, sun) {
    const id = this.id(m, col, sun), r = this.rows.get(id); if (r) return r; if (this.no?.has(m)) return null; const q = needs(m), key = q && q.key + '#' + (col ? 1 : 0); if (!q) { const k = kin(m, col, sun); return k && this.teams.some(t => t.key === k) ? this.sister(m, col, sun, k) : null; } if ( !this.teams.some(t => t.key === key)) return null; return this.join({ m, col, sun, q }, key);   // one that comes later finds a place in a team that is there, or in a new one like it
  }
  sister(m, col, sun, key) {
    const row = line(); if (!row) return null; let t = this.teams.find(t => t.key === key); if (!t) this.teams.push(t = { key, col, pics: [], n: 0, mat: m, kin: true });   // drawn with the eldest, which was made first: in the order it had, or where two walls lie in one plane the other would win
    const r = { m, q: null, team: t, row, sun }; this.rows.set(this.id(m, col, sun), r); this.write(r); return r;
  }
  join({ m, col, sun, q }, key) {
    let best = null, less = 99; for (const t of this.teams) { if (t.key !== key) continue; const more = q.all.filter(x => !t.pics.includes(x)).length; if (t.n + more <= this.many && more < less) { best = t; less = more; } }
    const t = best ?? this.team(m, key, col); for (const x of q.all) if (!t.pics.includes(x)) t.pics[t.n++] = x;
    if (!this.free.length && this.n === this.size && this.grow() === false) return null; const r = { m, q, team: t, row: this.free.pop() ?? this.n++, v: new Float64Array(20).fill(NaN), sun }; this.rows.set(this.id(m, col, sun), r); this.write(r); return r;
  }
  grow() { if (this.size >= 512) return false; const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; this.size *= 2; this.table.dispose(); this.table = this.uTable.value = this.sheet(); }
  team(m, key, col) {
    const pics = Array(this.many).fill(BLANK()), t = { key, col, pics, n: 0, mat: null }; this.teams.push(t); const M = t.mat = new THREE.MeshStandardMaterial({ name: 'ficha', side: m.side, shadowSide: m.shadowSide, alphaTest: m.alphaTest, depthTest: m.depthTest, depthWrite: m.depthWrite, depthFunc: m.depthFunc, blending: m.blending, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
      opacity: m.opacity, fog: m.fog, toneMapped: m.toneMapped, dithering: m.dithering, colorWrite: m.colorWrite, aoMapIntensity: m.aoMapIntensity, envMapIntensity: m.envMapIntensity, forceSinglePass: m.forceSinglePass, vertexColors: true });
    M.defaultAttributeValues = { color: [1, 1, 1] }; M._junto = true; if (!col) M._plain = true; const uP = { value: pics }, uA = { value: m.aoMapIntensity }, me = this, grad = this.grad; M.onBeforeCompile = s => { s.uniforms.fT = uP; s.uniforms.fTabla = me.uTable; s.uniforms.fAo = uA; shader(s, me.many, grad); }; M.customProgramCacheKey = () => 'ficha' + this.many + (grad ? 'g' : ''); return t;
  }

  /** Once a picture: who has changed. Returns those that can no longer be in their team. */
  look() {
    let gone = null, any = false; for (const r of this.rows.values()) { const m = r.m, q = r.q; if (r.team.kin) { if (akin(m, r.team.mat)) this.write(r); else (gone ??= []).push(r); continue; } if (real(m.map) !== (q.flags & MAP ? q.pic : null) || real(m.emissiveMap) !== (q.flags & GLOW ? q.pic : null) || m.transparent || m.visible === false) { (gone ??= []).push(r); continue; } if (this.write(r)) any = true; }
    if (any) this.table.needsUpdate = true; return gone;
  }
  leave(r) { for (const [k, x] of this.rows) if (x === r) this.rows.delete(k); if (r.team.kin) unline(r.row); else this.free.push(r.row); (this.no ??= new WeakSet()).add(r.m); }
  write(r) {
    if (r.team.kin) { const e = r.m.emissive, k = r.m.emissiveIntensity; warm(r.row, e.r * k, e.g * k, e.b * k); return false; }
    const { m, q, v } = r, c = m.color, e = m.emissive, k = m.emissiveIntensity, s = m.normalScale, t = q.lay; let x = false, i = 0; const put = n => { if (v[i] !== n) { v[i] = n; x = true; } i++; };
    put(c.r); put(c.g); put(c.b); put(m.roughness); put(e.r * k); put(e.g * k); put(e.b * k); put(m.metalness); if (x || v[8] !== v[8]) { const P = r.team.pics, at = p => p ? P.indexOf(p) : -1; v[8] = at(q.pic); v[9] = at(q.rel); v[10] = at(q.orm); v[11] = q.flags | (r.sun ? SUN : 0); x = true; } i = 12;
    if (q.flags & BUMP) { put(m.bumpScale); put(0); } else { put(s.x); put(s.y); } if (t) { if (t.matrixAutoUpdate) t.updateMatrix(); const a = t.matrix.elements; put(a[6]); put(a[7]); put(a[0]); put(a[1]); put(a[3]); put(a[4]); } else { put(0); put(0); put(1); put(0); put(0); put(1); }
    if (x) { this.data.set(v, r.row * WIDE * 4); this.table.needsUpdate = true; } return x;
  }
  dispose() { this.table.dispose(); for (const r of this.rows.values()) if (r.team.kin) unline(r.row); for (const t of this.teams) if (!t.kin) t.mat.dispose(); this.teams.length = 0; this.rows.clear(); }
}
let B_; const BLANK = () => { if (!B_) { B_ = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); B_.needsUpdate = true; } return B_; };
/** Places near each other get numbers near each other. */
function curve(x, z) { let a = Math.max(0, Math.min(1023, Math.round((x + 512) / 6))), b = Math.max(0, Math.min(1023, Math.round((z + 512) / 6))), n = 0; for (let i = 9; i >= 0; i--) { const p = a >> i & 1, q = b >> i & 1; n = n * 4 + (3 * p ^ q); if (!q) { if (p) { a = 1023 - a; b = 1023 - b; } [a, b] = [b, a]; } } return n; }

function shader(s, many, grad) {
  const pick = (a, b) => b - a === 1 ? `return ${grad ? `textureGrad( fT[ ${a} ], u, x, y )` : `texture2D( fT[ ${a} ], u )`};` : `if ( i < ${a + b >> 1} ) { ${pick(a, a + b >> 1)} } else { ${pick(a + b >> 1, b)} }`;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform highp sampler2D fTabla; varying vec2 vFu; flat varying vec4 fA; flat varying vec4 fB; flat varying vec2 fS; flat varying ivec4 fN;`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>
    { int r = int( ficha + 0.5 ) & 511; vec4 c = texelFetch( fTabla, ivec2( 2, r ), 0 ), d = texelFetch( fTabla, ivec2( 3, r ), 0 ), e = texelFetch( fTabla, ivec2( 4, r ), 0 ); fA = texelFetch( fTabla, ivec2( 0, r ), 0 ); fB = texelFetch( fTabla, ivec2( 1, r ), 0 ); fN = ivec4( c ); fS = d.xy; vFu = e.xy * uv.x + e.zw * uv.y + d.zw; }`);
  s.fragmentShader = s.fragmentShader.replace('uniform vec3 diffuse;', '').replace('uniform vec3 emissive;', '').replace('uniform float roughness;', '').replace('uniform float metalness;', '')
    .replace('#include <common>', `#include <common>
    uniform sampler2D fT[ ${many} ]; uniform float fAo; varying vec2 vFu; flat varying vec4 fA; flat varying vec4 fB; flat varying vec2 fS; flat varying ivec4 fN;
    vec4 fLee( int i, vec2 u, vec2 x, vec2 y ) { ${pick(0, many)} }`)
    .replace('vec4( diffuse, opacity )', 'vec4( fA.rgb, opacity )').replace('totalEmissiveRadiance = emissive;', 'totalEmissiveRadiance = fB.rgb;')
    .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n#define receiveShadow ( ( fN.w & 64 ) != 0 )')
    .replace('#include <normalmap_pars_fragment>', `mat3 fMarco( vec3 q0, vec3 q1, vec3 N, vec2 st0, vec2 st1 ) { vec3 a = cross( q1, N ), b = cross( N, q0 ), T = a * st0.x + b * st1.x, B = a * st0.y + b * st1.y; float det = max( dot( T, T ), dot( B, B ) ), k = ( det == 0.0 ) ? 0.0 : inversesqrt( det ); return mat3( T * k, B * k, N ); }`)
    .replace('#include <map_fragment>', `vec2 fX = dFdx( vFu ), fY = dFdy( vFu ); vec4 fCol = vec4( 1.0 ), fOrm = vec4( 1.0 ); if ( fN.x >= 0 ) fCol = fLee( fN.x, vFu, fX, fY ); if ( ( fN.w & 1 ) != 0 ) diffuseColor *= fCol; if ( fN.z >= 0 ) fOrm = fLee( fN.z, vFu, fX, fY );`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fA.w; if ( ( fN.w & 4 ) != 0 ) roughnessFactor *= fOrm.g;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fB.w; if ( ( fN.w & 8 ) != 0 ) metalnessFactor *= fOrm.b;')
    .replace('#include <normal_fragment_maps>', `{ vec3 fQ = - vViewPosition, fQx = dFdx( fQ ), fQy = dFdy( fQ ); if ( fN.y >= 0 ) { if ( ( fN.w & 128 ) == 0 ) { mat3 fM = fMarco( fQx, fQy, normal, fX, fY );
      #ifdef DOUBLE_SIDED
        fM[ 0 ] *= faceDirection; fM[ 1 ] *= faceDirection;
      #endif
      vec3 mapN = fLee( fN.y, vFu, fX, fY ).xyz * 2.0 - 1.0; mapN.xy *= fS; normal = normalize( fM * mapN ); }
      else { float h = fS.x * fLee( fN.y, vFu, fX, fY ).x; vec2 g = vec2( fS.x * fLee( fN.y, vFu + fX, fX, fY ).x - h, fS.x * fLee( fN.y, vFu + fY, fX, fY ).x - h ); vec3 a = normalize( fQx ), b = normalize( fQy ), R1 = cross( b, normal ), R2 = cross( normal, a ); float fDet = dot( a, R1 ) * faceDirection; normal = normalize( abs( fDet ) * normal - sign( fDet ) * ( g.x * R1 + g.y * R2 ) ); } } }`)
    .replace('#include <emissivemap_fragment>', 'if ( ( fN.w & 2 ) != 0 ) totalEmissiveRadiance *= fCol.rgb; if ( ( fN.w & 32 ) != 0 ) totalEmissiveRadiance *= vColor.rgb;')
    .replace('#include <aomap_fragment>', `if ( ( fN.w & 16 ) != 0 ) { float ambientOcclusion = ( fOrm.r - 1.0 ) * fAo + 1.0; reflectedLight.indirectDiffuse *= ambientOcclusion;
      #if defined( USE_ENVMAP ) && defined( STANDARD )
        reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), ambientOcclusion, material.roughness );
      #endif
    }`);
}
