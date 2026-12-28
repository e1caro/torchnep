// What sits on the heads of the cast: moustaches, beards, sideburns, hats, headcloths. All of it is made in Blender by tools/pelos and comes in one file, assets/people/pelos.glb (hi/pelos.glb for computers); people.js says who wears what.
// Hair is ribbons with a picture of real strands on them, born on the skin of that very face and moved by its expressions; under it the skin itself is painted: shaven hairs, and the shade of what is worn over them.
import * as THREE from 'three';
const STEP = 0.5 / 32767, HEAD = { f: [0, 1.615, 0.012], m: [0, 1.685, 0.035] };

// ------------------------------------------------------------------ how hair answers light (people.js surface(), kind 'pelo')
/** Instead of the picture's colour: the strands are grey, and the colour is each lock's own. */
export const STRANDS = `vec4 tx = texture2D( map, vMapUv ); strand0 = tx.r; diffuseColor.a *= clamp( tx.a * 1.45 - 0.04, 0.0, 1.0 );
 { float rz = vColor.a, h = 0.75 * vn( vec3( vMapUv.x * 520.0, 3.0, 1.0 ) ); diffuseColor.a *= smoothstep( h, h + 0.25, rz ) / max( rz, 0.02 ); }`;
export const HAIR = `hairK = 1.0; { float tl = length( vHd ); if ( tl > 1e-6 ) hairT = vHd / tl; } strand = clamp( strand0 * 1.25, 0.0, 1.0 ); smoothN = normalize( vNormal ); normal = smoothN; { float pale = smoothstep( 0.06, 0.42, dot( diffuseColor.rgb, vec3( 0.333 ) ) ), ct = mix( 1.45, 0.62, pale ); hairK = 0.75 - 0.3 * pale; roughnessFactor = 0.72 + 0.2 * pale; diffuseColor.rgb *= 1.03 - 0.5 * ct + ct * strand0;
 vec2 fq = vMapUv * vec2( 520.0, 5.0 ); float fw = 1.0 - smoothstep( 0.35, 1.1, fwidth( fq.x ) ), fn = vn( vec3( fq, 2.0 ) ) - 0.5; diffuseColor.rgb *= 1.0 + ( 0.75 + 0.35 * pale ) * fw * fn; strand = clamp( strand + 0.5 * fw * fn, 0.0, 1.0 ); normal = bumpN( normal, clamp( vec2( dFdx( fn ), dFdy( fn ) ) * 0.00012 * fw, -0.0002, 0.0002 ), faceDirection ); }`;
/** The skin under it. bm: how thick the shaven hairs are, how much light is left. */
const SKIN = `#ifdef PIEL
 { vec2 bq = ( vMapUv - uCaja.xy ) / ( uCaja.zw - uCaja.xy ); if ( bq.x > 0.0 && bq.x < 1.0 && bq.y > 0.0 && bq.y < 1.0 && eyeK < 0.5 ) { vec3 bm = texture2D( uPiel, bq ).rgb; vec2 vl = texture2D( uVello, vMapUv * 30.0 ).rg; float c = bm.r * skinK, h = smoothstep( 1.0 - c, 1.4 - c, vl.r ) * smoothstep( 0.0, 0.3, c );
   { float ro = bm.b * ( 0.75 + 0.35 * vl.g ); diffuseColor.rgb = mix( diffuseColor.rgb, uCuero, ro ); hairK *= 1.0 - ro; roughnessFactor = mix( roughnessFactor, 0.55, ro ); }
   diffuseColor.rgb = mix( diffuseColor.rgb, uPelo * ( 0.6 + 0.8 * vl.g ), max( h * 0.75, c * c * 0.68 ) ); roughnessFactor = mix( roughnessFactor, 0.8, c ); oilK *= 1.0 - c; diffuseColor.rgb *= pow( vec3( max( bm.g, 0.02 ) ), vec3( 0.85, 1.05, 1.12 ) ); } }
#endif
`;
let VELLO; function vello() { // shaven hairs, a tile of some 25 mm: r where one is and how soon it shows, g its tone
  if (VELLO) return VELLO; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let a = 7; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) { const x = r() * n, y = r() * n, l = 7 + 13 * r(), t = (r() - 0.5) * 1.1, k = Math.floor(60 + 195 * i / 2600), q = Math.floor(255 * r()); g.strokeStyle = `rgb(${k},${q},0)`; g.lineWidth = 0.7 + 0.8 * r(); for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx < -30 || x + dx > n + 30 || y + dy < -30 || y + dy > n + 30) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + t * l * 0.3, y + dy + l * 0.5, x + dx + t * l, y + dy + l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return VELLO = t; }

// ------------------------------------------------------------------ loading
const flat = a => { const s = a.itemSize, w = a.data?.stride ?? s, d = a.offset ?? 0, A = a.data?.array ?? a.array; if (w === s && !d && A.length === a.count * s) return A; const o = new A.constructor(a.count * s); for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) o[i * s + c] = A[i * w + d + c]; return o; };
/** people: { surface, stock, imageOf } of people.js. fine: the dense set. */
export async function load(gl, url, people, fine) {
  const g = await gl.loadAsync(url), P = new Map(), J = g.parser.json, mats = new Map(), L = []; let hair = null;
  g.scene.traverse(x => { if (!x.isMesh) return; const e = x.userData, m = x.material, b = x.geometry, A = b.attributes, name = x.userData.name ?? x.name, q = flat(A.position), n = A.position.count, pos = new Float32Array(n * 3), fem = /^(espe|madeja|remedios|paqui|encarna|seno|vieja|tejedora)/.test(name), c = HEAD[fem ? 'f' : 'm']; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 3 + k] * STEP + c[k];
    const o = new THREE.BufferGeometry().setIndex(b.index).setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const [k, v] of Object.entries(A)) if (!/position|_bone|_peso/.test(k)) o.setAttribute(k === '_hdir' ? 'hdir' : k, k === 'normal' ? new THREE.BufferAttribute(three(flat(v)), 3, true) : v); const J4 = new Uint8Array(n * 4), W4 = new Uint8Array(n * 4); if (A._bone) { J4.set(flat(A._bone)); W4.set(flat(A._peso)); } else for (let i = 0; i < n; i++) W4[i * 4] = 255; o.setAttribute('skinIndex', new THREE.BufferAttribute(J4, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(W4, 4, true));
    if (b.morphAttributes.position) { o.morphAttributes.position = b.morphAttributes.position; o.morphTargetsRelative = true; } if (e.lods) o.userData.lods = e.lods; let mat; if (m.name === 'mechones') mat = hair ??= strands(m, people, L); else mat = mats.get(m) ?? mats.set(m, cloth(m, people, L)).get(m);
    if (hair === mat && Array.isArray(mat)) { o.addGroup(0, b.index.count, 0); o.addGroup(0, b.index.count, 1); } P.set(name, { name, geo: o, mat, dict: x.morphTargetDictionary, hair: m.name === 'mechones', swing: e.swing, ring: e.ring, hunde: e.hunde, piel: e.piel && { ...e.piel, blob: people.imageOf(g.parser, J.images.find(i => i.name === name + '_piel')) } }); });
  const S = people.stock(L, 'pelos'); S.geos = []; return { P, stock: S, fine }; }
const three = a => { const n = a.length / 4, o = new a.constructor(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = a[i * 4]; o[i * 3 + 1] = a[i * 4 + 1]; o[i * 3 + 2] = a[i * 4 + 2]; } return o; };
// Hair is drawn twice: first what is solid, which hides what is behind it, then all of it once more, softly, for the loose ends.
function strands(m, { surface }, L) {
  const mk = o => { const k = new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0, ...o }); k.name = 'hair'; k.map.colorSpace = THREE.NoColorSpace; k.map.anisotropy = 4; surface(k, 'pelo'); return k; }, soft = mk({ transparent: true, depthWrite: false, alphaTest: 0.02 }); L.push({ name: 'pelo', material: soft, geometry: null });
  return [mk({ alphaTest: 0.62 }), soft]; }
function cloth(m, { surface }, L) { return m; }

// ------------------------------------------------------------------ wearing
/** The skin of a head as it is under piece p: a copy of its material that also reads the painted hair and shade. */
const paint = s => { if (!s.fragmentShader.includes('uVello')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPiel, uVello; uniform vec4 uCaja; uniform vec3 uPelo, uCuero;').replace('#include <lights_physical_fragment>', SKIN + '#include <lights_physical_fragment>'); };
/** A head with nothing painted, in the same shader (js/juntos.js). */
export const under = s => { Object.assign(s.uniforms, { uPiel: { value: vello() }, uVello: { value: vello() }, uCaja: { value: new THREE.Vector4(2, 2, 3, 3) }, uPelo: { value: new THREE.Color() }, uCuero: { value: new THREE.Color() } }); paint(s); };
const SKINS = new Map(); export function skinUnder(mat, p) {
  const key = mat.uuid + p.name; if (SKINS.has(key)) return SKINS.get(key); const c = mat.clone(), t = new THREE.Texture(); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const u = { uPiel: { value: t }, uVello: { value: vello() }, uCaja: { value: new THREE.Vector4(...p.piel.box) }, uPelo: { value: new THREE.Color(...p.piel.col) }, uCuero: { value: new THREE.Color(...(p.piel.bare ?? [0.35, 0.2, 0.13])) } };
  createImageBitmap(p.piel.blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(b => { t.image = b; t.needsUpdate = true; }, () => 0); c.name = mat.name; c.userData = { glow: mat.userData.glow }; c.emissiveMap = null; c.emissive.setHex(0); c.emissiveIntensity = 1; c.defines = { ...mat.defines, PIEL: '' };
  c.onBeforeCompile = s => { mat.onBeforeCompile(s); Object.assign(s.uniforms, u); paint(s); }; c.customProgramCacheKey = () => 'llavise-head-piel'; SKINS.set(key, c); return c; }
/** The heads carry their hair as a shell in their own skin: it goes in, once for each mesh, by what the piece says, and the locks are combed over it. */
export function sink(geo, p) {
  if (!p.hunde || geo.userData.sunk) return; geo.userData.sunk = p.name; const { n, k, b } = p.hunde, H = Uint8Array.from(atob(b), c => c.charCodeAt(0)), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); if (u < 0.36 && v > 0.6 + 0.75 * Math.max(0, u - 0.13) || u > 0.2 && u < 0.352 && v > 0.843) continue; const x = Math.min(n - 1.001, Math.max(0, u * n - 0.5)), y = Math.min(n - 1.001, Math.max(0, v * n - 0.5)), j = x | 0, r = y | 0, f = x - j, g = y - r, o = r * n + j, d = ((H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + n] * (1 - f) + H[o + n + 1] * f) * g) * k / 255000; if (d) P.setXYZ(i, P.getX(i) - N.getX(i) * d, P.getY(i) - N.getY(i) * d, P.getZ(i) - N.getZ(i) * d); }
  P.needsUpdate = true; }
/** One mesh for piece p on this person. bones: the head, then those that swing. */
export function wear(p, bones, inverses, sphere, dense) {
  const m = new THREE.SkinnedMesh(p.geo, p.mat); m.name = p.hair ? 'hair' : 'gorro'; m.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4()); m.boundingSphere = sphere; m.castShadow = dense || !p.hair; m.receiveShadow = true; if (p.dict) { m.morphTargetInfluences = Object.keys(p.dict).map(() => 0); m.morphTargetDictionary = p.dict; } return m; }
