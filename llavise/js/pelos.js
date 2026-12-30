// What sits on the heads of the cast: moustaches, beards, sideburns, hats, headcloths. All of it is made in Blender by tools/pelos and comes in one file, assets/people/pelos.glb (hi/pelos.glb for computers); people.js says who wears what.
// Hair is ribbons with a picture of real strands on them, born on the skin of that very face and moved by its expressions; under it the skin itself is painted: shaven hairs, and the shade of what is worn over them.
import * as THREE from 'three';
const STEP = 0.5 / 32767, HEAD = { f: [0, 1.615, 0.012], m: [0, 1.685, 0.035] };

// ------------------------------------------------------------------ how hair answers light (people.js surface(), kind 'pelo')
/** Instead of the picture's colour: the strands are grey, and the colour is each lock's own. */
export const STRANDS = `vec4 tx = texture2D( map, vMapUv );
 #ifdef HACES
 strand0 = clamp( ( tx.g - 0.19 ) / 0.62, 0.0, 1.0 ); haz = vec2( tx.r - tx.g, tx.b - tx.g ) / 0.19;
 #else
 strand0 = tx.r;
 #endif
 diffuseColor.a *= clamp( tx.a * 1.45 - 0.04, 0.0, 1.0 );
 { float rz = vColor.a, h = 0.75 * vn( vec3( vMapUv.x * 520.0, 3.0, 1.0 ) ); diffuseColor.a *= smoothstep( h, h + 0.25, rz ) / max( rz, 0.02 ); }`;
export const HAIR = `hairK = 1.0; { float tl = length( vHd ); if ( tl > 1e-6 ) hairT = vHd / tl; }
#ifdef HACES
 smoothN = normalize( vNormal ); normal = smoothN; 
 #ifdef RIZOS
 hairT = normalize( hairT + cross( hairT, smoothN ) * haz.x * 2.4 );
 #else
 hairT = normalize( hairT + cross( smoothN, hairT ) * haz.x * 0.16 );
 #endif
 strand = clamp( 0.16 + 0.78 * strand0 + 0.08 * haz.y, 0.0, 1.0 ); roughnessFactor = 0.74;
 if ( vCana > 0.004 ) { float x = vMapUv.x * 760.0, n = 0.62 * vn( vec3( x, vMapUv.y * 9.0, 7.0 ) ) + 0.38 * strand0, w = 1.0 - vCana, q = smoothstep( w * 0.62 + 0.14, w * 0.62 + 0.24, n ); diffuseColor.rgb *= 1.0 + 5.0 * mix( q, vCana, smoothstep( 0.7, 2.2, fwidth( x ) ) ); }
 { float pale = smoothstep( 0.06, 0.42, dot( diffuseColor.rgb, vec3( 0.333 ) ) ); hairK = 0.85 - 0.25 * pale; hairL = mix( vec3( 0.26, 0.29, 0.33 ), vec3( 0.8 ), pale ); { float azul = smoothstep( 1.08, 1.3, diffuseColor.b / max( diffuseColor.g, 1e-4 ) ); hairL = mix( hairL, vec3( 0.34, 0.30, 0.28 ) * ( 0.25 + 1.5 * strand0 * strand0 ), azul ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.05, 1.0, 0.80 ) * ( 0.55 + 1.3 * strand0 ), azul ); castaK = max( castaK, 0.8 * azul ); } aoV = mix( aoV, 1.0, 0.6 * smoothstep( 0.03, 0.14, dot( diffuseColor.rgb, vec3( 0.333 ) ) ) ); diffuseColor.rgb *= ( mix( 0.56, 0.70, pale ) + mix( 0.86, 0.58, pale ) * strand0 ) * ( 1.0 + 0.11 * haz.y ) * mix( vec3( 1.0 ), vec3( 1.10, 0.98, 0.86 ), 0.5 + 0.5 * haz.y ); }
#else
 strand = clamp( strand0 * 1.25, 0.0, 1.0 ); smoothN = normalize( vNormal ); normal = smoothN; { float pale = smoothstep( 0.06, 0.42, dot( diffuseColor.rgb, vec3( 0.333 ) ) ), ct = mix( 1.45, 0.62, pale ); hairK = 0.75 - 0.3 * pale; roughnessFactor = 0.72 + 0.2 * pale; diffuseColor.rgb *= 1.03 - 0.5 * ct + ct * strand0;
 vec2 fq = vMapUv * vec2( 520.0, 5.0 ); float fw = 1.0 - smoothstep( 0.35, 1.1, fwidth( fq.x ) ), fn = vn( vec3( fq, 2.0 ) ) - 0.5; diffuseColor.rgb *= 1.0 + ( 0.75 + 0.35 * pale ) * fw * fn; strand = clamp( strand + 0.5 * fw * fn, 0.0, 1.0 ); normal = bumpN( normal, clamp( vec2( dFdx( fn ), dFdy( fn ) ) * 0.00012 * fw, -0.0002, 0.0002 ), faceDirection ); }
#endif
`;
/** What hats are made of. The third picture: how much light gets there, roughness, and which stuff: 0 leather, .25 ribbon, .5 plush, .75 felt, 1 woven cloth. */
export const CLOTH = `{ float kd = texelRoughness.b, wo = smoothstep( 0.86, 0.95, kd ), fe = smoothstep( 0.62, 0.70, kd ) * ( 1.0 - wo ), ri = smoothstep( 0.10, 0.18, kd ) * smoothstep( 0.40, 0.32, kd ), pl = smoothstep( 0.40, 0.47, kd ) * smoothstep( 0.68, 0.58, kd ), le = smoothstep( 0.18, 0.10, kd ), ro = roughnessFactor; vec3 q = vBp;
 fuzzK = 0.85 * wo + fe + 0.6 * pl;
 if ( wo > 0.05 ) { cloth( normal, diffuseColor.rgb, 0.6 * wo, 0.0, faceDirection, vec4( 0.8, 0.0, 0.2, 0.0 ), 40.0, 0.00017 * wo ); roughnessFactor = clamp( ro + 0.2 * ( 0.5 - gH ), 0.2, 1.0 ); }
 if ( fe + pl > 0.05 ) { vec3 e = q * mix( 1500.0, 2100.0, pl ); float fw = 1.0 - smoothstep( 0.4, 1.3, length( fwidth( e ) ) ), n = ( vn( e ) + 0.6 * vn( e * 0.43 + 5.0 ) - 0.8 ) * fw; normal = bumpN( normal, clamp( vec2( dFdx( n ), dFdy( n ) ) * 0.00009, -0.0002, 0.0002 ), faceDirection ); diffuseColor.rgb *= 1.0 + 0.30 * n * ( fe + pl ); }
 if ( ri > 0.05 ) { float x = vMapUv.x * 620.0, fw = ( 1.0 - smoothstep( 0.25, 0.6, fwidth( x ) ) ) * ri, h = 0.5 + 0.5 * cos( x * 6.2832 ); normal = bumpN( normal, clamp( vec2( dFdx( h ), dFdy( h ) ) * 0.00010, -0.00025, 0.00025 ) * fw, faceDirection ); diffuseColor.rgb *= 1.0 - 0.30 * ( 1.0 - h ) * fw; }
 if ( le > 0.05 ) { normal = bumpN( normal, detP( q, 30.0, vec4( 0.0, 1.0, 0.0, 1.0 ) ) * 0.00006 * le, faceDirection ); }
 if ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.4; }`;
/** The skin under it. bm: how thick the shaven hairs are, how much light is left. */
const SKIN = `#ifdef PIEL
 { vec2 bq = ( vMapUv - uCaja.xy ) / ( uCaja.zw - uCaja.xy ); if ( bq.x > 0.0 && bq.x < 1.0 && bq.y > 0.0 && bq.y < 1.0 && eyeK < 0.5 ) { vec3 bm = texture2D( uPiel, bq ).rgb; vec2 vl = texture2D( uVello, vMapUv * 30.0 ).rg; float c = bm.r * skinK, h = smoothstep( 1.0 - c, 1.4 - c, vl.r ) * smoothstep( 0.0, 0.3, c );
   diffuseColor.rgb = mix( diffuseColor.rgb, uPelo * ( 0.6 + 0.8 * vl.g ), max( h * max( 0.75, uLleno ), c * c * uLleno ) ); roughnessFactor = mix( roughnessFactor, 0.8, c ); oilK *= 1.0 - c; diffuseColor.rgb *= pow( vec3( max( bm.g, 0.02 ) ), vec3( 0.85, 1.05, 1.12 ) );
   { float ro = bm.b * ( 0.75 + 0.35 * vl.g ), fu = c * c * smoothstep( 0.7, 0.95, uLleno ); diffuseColor.rgb = mix( diffuseColor.rgb, uCuero, ro ); hairK *= 1.0 - ro; roughnessFactor = mix( roughnessFactor, mix( 0.55, 0.9, fu ), ro ); skinK *= 1.0 - 0.9 * fu; }
#ifdef RAICES
   if ( vMapUv.x < 0.725 && vMapUv.y < 0.16 ) { vec2 f = vMapUv - vec2( 0.3625, 0.31 ); float th = atan( f.x, - f.y ), mm = max( 0.0, 26.0 - 26.0 * smoothstep( 0.0, 0.5, textureLod( uPiel, bq, 4.4 ).r ) - uAsoma );      // the locks end some way out on the brow: the short hairs go on from there (js/rostro.js)
    if ( mm < 25.0 - uAsoma ) { float k = cabellos( th, mm, 0.55 + 0.9 * vn( vec3( th * 30.0, 0.5, 3.0 ) ) ) * skinK; diffuseColor.rgb = mix( diffuseColor.rgb, uPelo * ( 0.7 + 0.6 * vl.g ), k ); roughnessFactor = mix( roughnessFactor, 0.9, k ); oilK *= 1.0 - k; skinK *= 1.0 - k; castaK = max( castaK, k ); velloK = max( velloK, k ); } }
   { float k = smoothstep( 0.22, 0.5, textureLod( uPiel, bq, 2.0 ).r ) * ( 1.0 - bm.b ) * 0.94 * smoothstep( 0.0, 0.2, max( skinK, castaK ) ); diffuseColor.rgb = mix( diffuseColor.rgb, uPelo * ( 0.45 + 1.1 * vl.g ), k ); roughnessFactor = mix( roughnessFactor, 0.9, k ); oilK *= 1.0 - k; skinK *= 1.0 - k; castaK = max( castaK, k ); velloK = max( velloK, k ); }      // no skin between the first locks and the roots
#endif
 } }
#endif
`;
/** Under a full head of hair the skull goes in 4 mm: the straight pieces of a ribbon cut through a round head, the more so from afar, where they are longer. */
const SUNK = `#include <begin_vertex>
 if ( uHondo > 0.0 ) transformed -= normalize( normal ) * uHondo * smoothstep( 0.8, 0.97, textureLod( uPiel, ( uv - uCaja.xy ) / ( uCaja.zw - uCaja.xy ), 1.5 ).r );`;
let VELLO; function vello() { // shaven hairs, a tile of some 25 mm: r where one is and how soon it shows, g its tone
  if (VELLO) return VELLO; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let a = 7; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) { const x = r() * n, y = r() * n, l = 7 + 13 * r(), t = (r() - 0.5) * 1.1, k = Math.floor(60 + 195 * i / 2600), q = Math.floor(255 * r()); g.strokeStyle = `rgb(${k},${q},0)`; g.lineWidth = 0.7 + 0.8 * r(); for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx < -30 || x + dx > n + 30 || y + dy < -30 || y + dy > n + 30) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + t * l * 0.3, y + dy + l * 0.5, x + dx + t * l, y + dy + l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return VELLO = t; }

// ------------------------------------------------------------------ loading
const flat = a => { const s = a.itemSize, w = a.data?.stride ?? s, d = a.offset ?? 0, A = a.data?.array ?? a.array; if (w === s && !d && A.length === a.count * s) return A; const o = new A.constructor(a.count * s); for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) o[i * s + c] = A[i * w + d + c]; return o; };
/** Another tone for a head of hair than the one its file was painted with (linear, times): Espe's chestnut, measured on the improved pictures of her. */
const TONO = { 'espe.pelo': [1.2, 1.06, 0.96] };
/** people: { surface, stock, imageOf } of people.js. fine: the dense set. */
export async function load(gl, url, people, fine) {
  const g = await gl.loadAsync(url), P = new Map(), J = g.parser.json, mats = new Map(), L = [], locks = {};
  g.scene.traverse(x => { if (!x.isMesh) return; const e = x.userData, m = x.material, b = x.geometry, A = b.attributes, name = x.userData.name ?? x.name, q = flat(A.position), n = A.position.count, pos = new Float32Array(n * 3), fem = /^(espe|madeja|remedios|paqui|encarna|seno|vieja|tejedora)/.test(name), c = HEAD[fem ? 'f' : 'm']; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 3 + k] * STEP * (e.k ?? 1) + c[k];
    const o = new THREE.BufferGeometry().setIndex(b.index).setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const [k, v] of Object.entries(A)) if (!/position|_bone|_peso/.test(k)) o.setAttribute(k === '_hdir' ? 'hdir' : k, k === 'normal' ? new THREE.BufferAttribute(three(flat(v)), 3, true) : v); const J4 = new Uint8Array(n * 4), W4 = new Uint8Array(n * 4); if (A._bone) { J4.set(flat(A._bone)); W4.set(flat(A._peso)); } else for (let i = 0; i < n; i++) W4[i * 4] = 255; o.setAttribute('skinIndex', new THREE.BufferAttribute(J4, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(W4, 4, true));
    if (TONO[name] && o.attributes.color) { const v = o.attributes.color, k = v.itemSize, c = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let d = 0; d < k; d++) c[i * k + d] = Math.min(1, v.getComponent(i, d) * (TONO[name][d] ?? 1)); o.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(c, x => Math.round(x * 65535)), k, true)); }
    if (b.morphAttributes.position) { o.morphAttributes.position = b.morphAttributes.position; o.morphTargetsRelative = true; } if (e.lods) o.userData.lods = e.lods; let mat; const lock = /^(mechones|cabello|rizos)$/.test(m.name); if (lock) mat = locks[m.name] ??= strands(m, people, L); else mat = mats.get(m) ?? mats.set(m, cloth(m, people)).get(m);
    if (Array.isArray(mat)) { o.addGroup(0, b.index.count, 0); o.addGroup(0, b.index.count, 1); } P.set(name, { name, fem, geo: o, mat, dict: x.morphTargetDictionary, hair: lock, rostro: e.rostro, swing: e.swing, ring: e.ring, hunde: e.hunde, clip: e.clip, hood: e.hood, spots: e.spots, stock: mat.userData?.stock, piel: e.piel && { ...e.piel, blob: people.imageOf(g.parser, J.images.find(i => i.name === name + '_piel')) } }); });
  const S = people.stock(L, 'pelos'); S.geos = []; for (const p of P.values()) p.stock ??= S; return { P, stock: S, fine }; }
const three = a => { const n = a.length / 4, o = new a.constructor(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = a[i * 4]; o[i * 3 + 1] = a[i * 4 + 1]; o[i * 3 + 2] = a[i * 4 + 2]; } return o; };
// Hair is drawn twice: first what is solid, which hides what is behind it, then all of it once more, softly, for the loose ends.
// hdir.w says how many of the hairs are white: each strand is white or dark, not the whole lock.
function strands(m, { surface }, L) {
  const mk = o => { const k = new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0, ...o }); k.name = 'hair'; k.map.colorSpace = THREE.NoColorSpace; k.map.anisotropy = 4; if (m.name !== 'mechones') k.defines.HACES = ''; if (m.name === 'rizos') k.defines.RIZOS = ''; surface(k, 'pelo'); if (k.defines.HACES !== undefined) { const was = k.onBeforeCompile; k.onBeforeCompile = (s, r) => { was.call(k, s, r); s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vCana;\nvoid main() {\n vCana = hdir.w;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vCana;\nvoid main() {'); }; } return k; }, soft = mk({ transparent: true, depthWrite: false, alphaTest: 0.02 }); L.push({ name: 'pelo', material: soft, geometry: null });
  return [mk({ alphaTest: 0.62 }), soft]; }
// A hat has its own pictures, and they are only opened while somebody wears it.
function cloth(m, { surface, stock }) {
  const k = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, aoMap: m.roughnessMap, roughness: 1, metalness: 0, side: THREE.DoubleSide }); k.name = 'gorro'; k.map.colorSpace = THREE.SRGBColorSpace; k.map.anisotropy = k.normalMap.anisotropy = 4; for (const t of [k.normalMap, k.roughnessMap]) t.colorSpace = THREE.NoColorSpace; surface(k, 'gorro'); k.shadowSide = THREE.BackSide; const S = stock([{ name: 'gorro', material: k, geometry: null }], 'gorro ' + m.name); S.geos = []; k.userData.stock = S; return k; }

// ------------------------------------------------------------------ wearing
/** The skin of a head as it is under piece p: a copy of its material that also reads the painted hair and shade. (clone() would write every picture in userData out as text: it is set aside meanwhile.) */
const paint = s => { if (!s.fragmentShader.includes('uVello')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPiel, uVello; uniform vec4 uCaja; uniform vec3 uPelo, uCuero; uniform float uLleno, uAsoma;').replace('#include <lights_physical_fragment>', SKIN + '#include <lights_physical_fragment>'); if (!s.vertexShader.includes('uHondo')) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPiel; uniform vec4 uCaja; uniform float uHondo;').replace('#include <begin_vertex>', SUNK); };
/** A head with nothing painted, in the same shader (js/juntos.js). */
export const under = s => { Object.assign(s.uniforms, { uPiel: { value: vello() }, uVello: { value: vello() }, uCaja: { value: new THREE.Vector4(2, 2, 3, 3) }, uPelo: { value: new THREE.Color() }, uCuero: { value: new THREE.Color() }, uLleno: { value: 0.68 }, uHondo: { value: 0 } }); paint(s); };
const RAICES = /^(madeja|paqui)\.pelo/;      // whose locks end bare on the brow (Espe's stay as they are)
const SKINS = new Map(); export function skinUnder(mat, p) {
  const key = mat.uuid + p.name; if (SKINS.has(key)) return SKINS.get(key); const all = mat.userData; mat.userData = {}; const c = mat.clone(), t = new THREE.Texture(); mat.userData = all; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const u = { uPiel: { value: t }, uVello: { value: vello() }, uCaja: { value: new THREE.Vector4(...p.piel.box) }, uPelo: { value: new THREE.Color(...p.piel.col) }, uCuero: { value: new THREE.Color(...(p.name === 'madeja.pelo' ? [0.13, 0.075, 0.05] : p.piel.bare ?? [0.35, 0.2, 0.13])) }, uLleno: { value: p.piel.full ?? 0.68 }, uHondo: { value: p.piel.full > 0.9 ? 0.004 : 0 }, uAsoma: { value: 5 } };
  createImageBitmap(p.piel.blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(b => { t.image = b; t.needsUpdate = true; }, () => 0); c.name = mat.name; c.userData = p.rostro ? { ...mat.userData } : { glow: mat.userData.glow }; c.emissiveMap = null; c.emissive.setHex(0); c.emissiveIntensity = 1; c.defines = { ...mat.defines, PIEL: '', ...(p.rostro && RAICES.test(p.name) ? { RAICES: '' } : {}) };
  const was = mat.onBeforeCompile; c.onBeforeCompile = (s, r) => { was.call(mat, s, r); Object.assign(s.uniforms, u); paint(s); }; const own = mat.customProgramCacheKey(); c.customProgramCacheKey = () => p.rostro ? own + '-piel' : 'llavise-head-piel'; if (p.rostro) { c.userData.base = c.onBeforeCompile; c.userData.baseKey = c.customProgramCacheKey; } SKINS.set(key, c); return c; }
/** The heads carry their hair as a shell in their own skin: it goes in, once for each mesh, by what the piece says, and the locks are combed over it. */
export function sink(geo, p) {
  if (!p.hunde || geo.userData.sunk) return; geo.userData.sunk = p.name; const { n, k, b } = p.hunde, H = Uint8Array.from(atob(b), c => c.charCodeAt(0)), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.36 && v > 0.6 + 0.75 * Math.max(0, u - 0.13) || u > 0.2 && u < 0.352 && v > 0.843) continue; const x = Math.min(n - 1.001, Math.max(0, u * n - 0.5)), y = Math.min(n - 1.001, Math.max(0, v * n - 0.5)), j = x | 0, r = y | 0, f = x - j, g = y - r, o = r * n + j, d = ((H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + n] * (1 - f) + H[o + n + 1] * f) * g) * k / 255000; if (d) P.setXYZ(i, P.getX(i) - N.getX(i) * d, P.getY(i) - N.getY(i) * d, P.getZ(i) - N.getZ(i) * d); }
  P.needsUpdate = true; }
/** A hat on this head: what would come through it goes in. A copy of the shape that shares all but the places; one for each head and hat. */
const FIT = new Map(); export function fit(geo, p, S, skin) {
  if (!p.clip) return geo; const key = geo.uuid + p.name; if (FIT.has(key)) return FIT.get(key); const { R, o, na, y0, dy, ny, r, top = 1 } = p.clip, T = Uint8Array.from(atob(r), c => c.charCodeAt(0)), fem = p.fem, c = HEAD[fem ? 'f' : 'm'], P = geo.attributes.position, U = geo.attributes.uv, g = new THREE.BufferGeometry(); g.setIndex(geo.index); for (const [k, v] of Object.entries(geo.attributes)) if (k !== 'position') g.setAttribute(k, v); g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = geo.morphTargetsRelative; g.userData = geo.userData; g.name = geo.name; g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere; for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex);
  const N = P.count, Q = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const u = U.getX(i), v = U.getY(i), inner = skin && (geo.userData.rostro ? u > 0.722 && v > 0.277 : u < 0.36 && v > 0.6 + 0.75 * Math.max(0, u - 0.13) || u > 0.2 && u < 0.352 && v > 0.843), a = (x - c[0]) * 1000 - o[0], b = (y - c[1]) * 1000 - o[1], d = (z - c[2]) * 1000 - o[2], X = R[0] * a + R[3] * b + R[6] * d, Y1 = R[1] * a + R[4] * b + R[7] * d, Z = R[2] * a + R[5] * b + R[8] * d, l = Math.hypot(X, Z), Y = Y1 > 10 && !inner ? 10 + (Y1 - 10) * top : Y1;
    if (!inner && Y > (skin ? -14 : y0) && (l > 20 || Y !== Y1)) { const h = Math.min(ny - 1.001, (Y - y0) / dy), t = ((Math.atan2(X, Z) / Math.PI + 1) / 2 * na + na) % na, i0 = h | 0, j0 = (t | 0) % na, j1 = (j0 + 1) % na, f = h - i0, e = t - (t | 0); let m = ((T[i0 * na + j0] * (1 - e) + T[i0 * na + j1] * e) * (1 - f) + (T[(i0 + 1) * na + j0] * (1 - e) + T[(i0 + 1) * na + j1] * e) * f) / 2; if (skin && Y < 0) m += 13 * Math.min(1, -Y / 14); if (l > m || Y !== Y1) { const k = Math.min(1, m / l), A = X * k, C = Z * k; x = (R[0] * A + R[1] * Y + R[2] * C + o[0]) / 1000 + c[0]; y = (R[3] * A + R[4] * Y + R[5] * C + o[1]) / 1000 + c[1]; z = (R[6] * A + R[7] * Y + R[8] * C + o[2]) / 1000 + c[2]; } }
    Q[i * 3] = x; Q[i * 3 + 1] = y; Q[i * 3 + 2] = z; }
  g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); S?.geos.push(g); FIT.set(key, g); return g; }
/** How far from the middle of the head (c) the hat of the props reaches, by azimuth and height: the nearest of its triangles ix[a..b]. Where there is none, hair may stand out again little by little. */
const NA = 64, NE = 48, EL = -1.2, DE = (Math.PI / 2 - EL) / (NE - 1); export function casco(pos, ix, a, b, c) {
  const D = new Float32Array(NA * NE).fill(9), P = [0, 0, 0], v = (i, k) => pos[ix[i] * 3 + k]; for (let i = a; i < b; i += 3) {
    let L = 0; for (let k = 0; k < 3; k++) { const q = i + (k + 1) % 3; L = Math.max(L, Math.hypot(v(i + k, 0) - v(q, 0), v(i + k, 1) - v(q, 1), v(i + k, 2) - v(q, 2))); } const n = Math.min(24, Math.ceil(L / 0.004)) || 1;
    for (let s = 0; s <= n; s++) for (let t = 0; t <= n - s; t++) { for (let k = 0; k < 3; k++) P[k] = v(i, k) + (v(i + 1, k) - v(i, k)) * s / n + (v(i + 2, k) - v(i, k)) * t / n; const x = P[0] - c.x, y = P[1] - c.y, z = P[2] - c.z + 0.012, r = Math.hypot(x, y, z), e = Math.round((Math.asin(y / r) - EL) / DE), j = Math.round((Math.atan2(x, z) / Math.PI + 1) / 2 * NA) % NA; if (e >= 0 && e < NE) D[e * NA + j] = Math.min(D[e * NA + j], r); } }
  const up = 0.11 * DE; for (let w = 0; w < 2; w++) for (const d of [1, -1]) for (let q = 0; q < NE; q++) { const e = d > 0 ? q : NE - 1 - q, side = 0.11 * Math.max(0.05, Math.cos(EL + e * DE)) * Math.PI * 2 / NA; if (e - d >= 0 && e - d < NE) for (let j = 0; j < NA; j++) D[e * NA + j] = Math.min(D[e * NA + j], D[(e - d) * NA + j] + up); for (const h of [1, -1]) for (let g = 0; g < NA * 2; g++) { const j = (g * h + NA * 2) % NA, o = (j - h + NA) % NA; D[e * NA + j] = Math.min(D[e * NA + j], D[e * NA + o] + side); } }
  return { D, c, key: [c.x, c.y, c.z, ...[7, 19, 28, 36, 44].flatMap(e => [0, 13, 31, 50].map(j => D[e * NA + j]))].map(x => Math.round(x * 1e4)).join() }; }
/** The hair pressed under that hat. */
export function bajo(geo, h, S) {
  const key = geo.uuid + h.key; if (FIT.has(key)) return FIT.get(key); const { D, c } = h, g = new THREE.BufferGeometry(), P = geo.attributes.position, N = P.count, Q = new Float32Array(N * 3); g.setIndex(geo.index); for (const [k, v] of Object.entries(geo.attributes)) if (k !== 'position') g.setAttribute(k, v); g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = geo.morphTargetsRelative; g.userData = geo.userData; g.name = geo.name; g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere; for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex);
  for (let i = 0; i < N; i++) { const x = P.getX(i) - c.x, y = P.getY(i) - c.y, z = P.getZ(i) - c.z + 0.012, r = Math.hypot(x, y, z), e = Math.min(NE - 1.001, Math.max(0, (Math.asin(y / r) - EL) / DE)), t = (Math.atan2(x, z) / Math.PI + 1) / 2 * NA, i0 = e | 0, j0 = (t | 0) % NA, j1 = (j0 + 1) % NA, f = e - i0, u = t - (t | 0), m = (D[i0 * NA + j0] * (1 - u) + D[i0 * NA + j1] * u) * (1 - f) + (D[(i0 + 1) * NA + j0] * (1 - u) + D[(i0 + 1) * NA + j1] * u) * f - 0.004, k = Math.min(1, m / r); Q[i * 3] = x * k + c.x; Q[i * 3 + 1] = y * k + c.y; Q[i * 3 + 2] = z * k + c.z - 0.012; }
  g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); S?.geos.push(g); FIT.set(key, g); return g; }
/** One mesh for piece p on this person. bones: the head, then those that swing. */
export function wear(p, bones, inverses, sphere, dense) {
  const m = new THREE.SkinnedMesh(p.geo, p.mat); m.name = p.hair ? 'hair' : 'gorro'; m.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4()); m.boundingSphere = sphere; m.castShadow = dense || !p.hair; m.receiveShadow = true; if (p.dict) { m.morphTargetInfluences = Object.keys(p.dict).map(() => 0); m.morphTargetDictionary = p.dict; } return m; }
/** Nobody misses the shade of a hat from afar: beyond twelve metres it throws none. */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(); export function far(m, root, d = 12) { const was = m.onBeforeRender, cast = m.castShadow; if (cast) m.onBeforeRender = (r, sc, cam, g, mt, gr) => { was.call(m, r, sc, cam, g, mt, gr); if (cam.isPerspectiveCamera) m.castShadow = _a.setFromMatrixPosition(cam.matrixWorld).distanceToSquared(_b.setFromMatrixPosition(root.matrixWorld)) < d * d; }; }
