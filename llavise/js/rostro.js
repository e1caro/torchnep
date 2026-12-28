// The heads of tools/rostros: one common mesh for everybody (ICT-FaceKit, MIT). A person's file brings only its form and its pictures; places on the picture, triangles, bones and expressions
// are the same for all and come once, in assets/people/cara.bin (phones, low level) or hi/cara.bin (computers). See handoff/personajes/CABEZAS.md.
// Expressions: what each one moves lies in a single picture for the whole cast (uGestos), and the vertex shader adds the few that are at work: a face at rest costs nothing, and no head carries its own copy.
// The lids are kept off the ball in the shader too, so they slide over the cornea as it turns, however far they are closed.
import * as THREE from 'three'; import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';
const NG = 14, TW = 2048, { min, max, abs } = Math, SETS = new Map();

/** What all heads share. small: the set for phones. */
export function shared(base, small) { return SETS.get(small) ?? SETS.set(small, load(new URL(small ? 'cara.bin' : 'hi/cara.bin', base).href, small).catch(e => { SETS.delete(small); throw e; })).get(small); }
async function load(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(); await MeshoptDecoder.ready; const v = new DataView(b), jl = v.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, jl))), at = 8 + jl;
  const get = (k, T) => { const [o, l, n, s, mode] = H.blobs[k], out = new Uint8Array(n * s); MeshoptDecoder.decodeGltfBuffer(out, n, s, new Uint8Array(b, at + o, l), mode, 'NONE'); return new T(out.buffer); };
  const S = { n: H.n, names: H.names, lods: H.lods, con: H.con, eye: H.eye, dict: Object.fromEntries(H.names.map((k, i) => [k, i])), uv: new THREE.BufferAttribute(get('uv', Uint16Array), 2, true), ras: get('ras', Uint8Array), index: new THREE.BufferAttribute(get('i', H.blobs.i[3] === 2 ? Uint16Array : Uint32Array), 1), bones: {} };
  for (const s of 'fm') S.bones[s] = { j: new THREE.BufferAttribute(get('j' + s, Uint8Array), 4), w: new THREE.BufferAttribute(get('w' + s, Uint8Array), 4, true) };
  S.moves = picture(get('d', Int16Array), get('dn', Int8Array), H.step / 1000); S.moves.count = H.n; if (H.lash) { const n = H.lash.n; S.lash = { n, index: new THREE.BufferAttribute(get('pi', Uint16Array), 1), uv: new THREE.BufferAttribute(Float32Array.from(get('puv', Uint16Array), x => x / 65535 * 3), 2), moves: picture(get('pd', Int16Array), null, H.lash.step / 1000) }; S.lash.moves.count = n; }
  return S;
}
// two points of the picture for each vertex of each expression: how far it goes (metres), how its normal turns
function picture(d, n, step) { const N = d.length / 4, h = Math.ceil(N * 2 / TW), a = new Uint16Array(TW * h * 4), F = THREE.DataUtils.toHalfFloat; for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { a[i * 8 + c] = d[i * 4 + c] ? F(d[i * 4 + c] * step) : 0; if (n && n[i * 4 + c]) a[i * 8 + 4 + c] = F(n[i * 4 + c] / 127); }
  const t = new THREE.DataTexture(a, TW, h, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; t.name = 'gestos'; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.image.data = a; return t; }

/** Meshes just loaded from h_<name>.glb: those of the new heads get what is shared, and hair, beard and the rest of the same file are moved from the old skull to the new one. */
export async function arrive(L, base) {
  const heads = L.filter(x => x.userData.rostro); if (!heads.length) return L; const I = heads[0].userData, small = !L.some(x => x.name === 'pestana'), S = await shared(base, small);
  for (const x of heads) { const g = x.geometry, lash = x.name === 'pestana', Q = lash ? S.lash : S, sk = S.bones[I.sex], own = a => new THREE.BufferAttribute(a.array, a.itemSize, a.normalized); g.setIndex(own(Q.index)).setAttribute('uv', own(Q.uv));      // the numbers are shared, the buffers of the card are not: a head that leaves must not take them away from the others
    if (lash) { const n = Q.n, j = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { j[i * 4] = 13; w[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.userData.lods = [[0, Q.index.count, 0], [0, 0, 0.0053]]; }
    else { const r = S.ras.slice(), c = g.attributes._curva; for (let i = 0; i < S.n; i++) r[i * 4 + 1] = c.getX(i) * 255; g.deleteAttribute('_curva'); g.setAttribute('_rasgo', new THREE.BufferAttribute(r, 4, true)).setAttribute('skinIndex', own(sk.j)).setAttribute('skinWeight', own(sk.w)); g.userData.lods = S.lods; g.userData.conBusto = S.con; }
    g.userData.rostro = I; x.morphTargetDictionary = S.dict; x.material.userData.gestos = Q.moves; x.material.userData.info = I; g.computeBoundingBox(); g.computeBoundingSphere(); }
  for (const x of L) if (!heads.includes(x)) { move(x.geometry, I); x.geometry.userData.mudado = true; }
  return L;
}

/** From the old skull to the new: every point goes as the skin nearest to it went. For whatever was made on a head of before (hair, beards, hats). */
export function move(g, I, m) {
  const C = I.cambio, p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); let a = 0, b = 0, c = 0, s = 0; for (const q of C) { const d = (v.x - q[0]) ** 2 + (v.y - q[1]) ** 2 + (v.z - q[2]) ** 2, w = 1 / (d * d + 1.6e-7) ; a += q[3] * w; b += q[4] * w; c += q[5] * w; s += w; } v.x += a / s; v.y += b / s; v.z += c / s; v.toArray(P, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); return g;
}

// ------------------------------------------------------------------ what the vertex shader does more
const DECL = lash => `
#define NG ${NG}
uniform highp sampler2D uGestos; uniform vec2 uG[ NG ]; uniform int uGn, uGv; uniform vec4 uOjo[ 2 ]; uniform vec3 uMira[ 2 ]; uniform float uEsc;
vec3 gP = vec3( 0.0 ), gN = vec3( 0.0 );
void gesto() { for ( int i = 0; i < NG; i ++ ) { if ( i >= uGn ) break; int k = ( int( uG[ i ].x ) * uGv + gl_VertexID ) * 2; ivec2 t = ivec2( k & ${TW - 1}, k >> 11 ); gP += uG[ i ].y * texelFetch( uGestos, t, 0 ).xyz;${lash ? '' : ' gN += uG[ i ].y * texelFetch( uGestos, t + ivec2( 1, 0 ), 0 ).xyz;'} } }
void parpado( inout vec3 p, float m ) { int e = p.x > 0.0 ? 0 : 1; vec3 d = p - uOjo[ e ].xyz; float l = length( d ), k = uOjo[ e ].w; if ( l > 0.022 * k || d.z < 0.003 ) return; float a = degrees( acos( clamp( dot( d, uMira[ e ] ) / l, -1.0, 1.0 ) ) ), R = k * ( 0.01498 + 0.00172 * ( 1.0 - smoothstep( 2.0, 31.0, a ) ) ) + m; if ( l < R ) p = uOjo[ e ].xyz + d * ( R / l ); }
`;
/** Adds expressions and lids to a material that is already dressed (surface of js/piel.js, or the plain one here below). */
function moving(m, lash) {
  const was = m.onBeforeCompile, u = m.userData.uni = { uGestos: { value: m.userData.gestos }, uG: { value: Array.from({ length: NG }, () => new THREE.Vector2()) }, uGn: { value: 0 }, uGv: { value: m.userData.gestos.count }, uOjo: { value: m.userData.info.ojos.map((o, i) => new THREE.Vector4(...o, m.userData.info.bola[i])) }, uMira: { value: [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 1)] }, uEsc: { value: m.userData.info.s }, uGlow: { value: 0 } }, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + DECL(lash)).replace('#include <beginnormal_vertex>', 'gesto();\n#include <beginnormal_vertex>\n' + (lash ? '' : 'objectNormal = normalize( objectNormal + gN );')).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += gP * uEsc;\n' + (lash ? 'parpado( transformed, uv.x > 2.0 ? 0.00006 : uv.x > 1.0 ? 0.00012 : 0.0002 );' : 'if ( uv.x < 0.72 || uv.y > 0.465 || uv.y < 0.28 ) parpado( transformed, 0.0002 );')); };
  m.customProgramCacheKey = () => key + (lash ? 'pestana' : 'rostro'); return m;
}
const twin = m => { const all = m.userData; m.userData = {}; const c = m.clone(); m.userData = all; c.defines = { ...m.defines }; c.onBeforeCompile = m.userData.base; c.customProgramCacheKey = m.userData.baseKey; c.userData = { ...m.userData }; return moving(c, m.name === 'pestana'); };

/** Dresses the material of a new head. surface: that of js/piel.js once it knows the kinds 'rostro' and 'pestana' (surface.sabe), else a plain one from here. */
export function finish(m, name, surface, dense) {
  const lash = name === 'pestana'; m.name = name; m.metalness = 0; m.envMapIntensity = 1; for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 8; if (lash) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; m.side = THREE.DoubleSide; m.forceSinglePass = true; } else { m.normalScale.set(1, -1); if (dense) m.defines.DENSE = ''; }
  if (surface?.sabe?.(lash ? 'pestana' : 'rostro')) surface(m, lash ? 'pestana' : 'rostro'); else plain(m, lash); m.userData.base = m.onBeforeCompile; m.userData.baseKey = m.customProgramCacheKey; return m;
}

/** A mesh of somebody on stage: its own small set of numbers for the shader, filled just before it is drawn. bones: how the eyes stand. */
const _g = new THREE.Vector3(), _q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
export function wear(m, bones, rig) {
  if (!m.geometry.userData.rostro) return m; const I = m.geometry.userData.rostro, mat = m.material = twin(m.material), u = mat.userData.uni, D = m.morphTargetDictionary, F = m.morphTargetInfluences, id = rig.id, was = m.onBeforeRender, lash = m.name === 'pestana'; if (lash) { m.castShadow = false; m.renderOrder = 2; }
  const eyes = ['LEye', 'REye'].map(k => { const i = id[k], p = rig.parent[i]; return { b: bones[i], rest: new THREE.Quaternion().fromArray(rig.q[i]).invert(), up: rig.wq[p], down: rig.wq[p].clone().invert() }; });
  m.onBeforeRender = (r, sc, cam, g, mt, gr) => { was.call(m, r, sc, cam, g, mt, gr); let gx = 0, gy = 0; eyes.forEach((e, i) => { _q.copy(e.up).multiply(e.b.quaternion).multiply(e.rest).multiply(e.down); _g.copy(Z).applyQuaternion(_q); u.uMira.value[i].copy(_g); gx += _g.x / 2; gy += _g.y / 2; });
    let n = 0; const put = (i, w) => { if (i !== undefined && w > 0.004 && n < NG) u.uG.value[n++].set(i, w); }, down = min(1, max(0, -gy) / 0.42), up = min(1, max(0, gy) / 0.42); put(D.lookDown, down); put(D.lookUp, up); put(D.lookL, min(1, max(0, gx) / 0.5)); put(D.lookR, min(1, max(0, -gx) / 0.5));
    for (let i = 0; i < F.length; i++) { let w = F[i]; if (!w) continue; if (i === D.blinkL || i === D.blinkR) w = max(0, (w - 0.08) / 0.92) * I.cierre[i === D.blinkL ? 0 : 1] * (1 - 0.55 * down); put(i, w); } u.uGn.value = n; };
  return m;
}

// ------------------------------------------------------------------ a plain skin, until js/piel.js has its own for these heads
function plain(m, lash) {
  if (lash) { m.roughness = 0.1; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPu = uv;').replace(/#include <common>/, '#include <common>\n#ifndef USE_UV\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu; float hs( float x ) { return fract( sin( x * 127.1 + 3.7 ) * 43758.5453 ); }').replace('#include <map_fragment>', `float kind = floor( vPu.x ), wetK = step( 0.5, kind ) * step( kind, 1.5 );
    if ( kind < 0.5 ) { float low = step( 1.5, vPu.y ), v = vPu.y - 2.0 * low, N = mix( 58.0, 44.0, low ), x = vPu.x * N, aa = max( fwidth( x ), 0.02 ), al = 0.0; for ( float i = -2.0; i <= 2.0; i ++ ) { float c = floor( x ) + i, h = hs( c + 90.0 * low ), h2 = hs( c * 1.7 + 11.0 ), L = mix( 0.62, 1.0, h ), px = c + 0.5 + ( h2 - 0.5 ) * 0.9 + ( ( vPu.x - 0.45 ) * 2.6 + ( h - 0.5 ) * 1.5 ) * v * v, w = 0.17 * sqrt( max( 1.0 - v / L, 0.0 ) ); al = max( al, clamp( ( w - abs( x - px ) ) / aa + 0.5, 0.0, 1.0 ) * step( v, L ) * min( 1.0, w / aa * 2.0 + 0.1 ) ); } float ends = smoothstep( 0.0, 0.08, vPu.x ) * smoothstep( 1.0, 0.95, vPu.x ); diffuseColor = vec4( 0.012, 0.008, 0.006, al * ends * mix( 1.0, 0.62, low ) ); }
    else if ( kind < 1.5 ) diffuseColor = vec4( 0.5, 0.42, 0.38, 0.10 ); else { float v = vPu.y; diffuseColor = vec4( 0.03, 0.012, 0.01, 0.55 * smoothstep( 0.55, 0.0, v ) + 0.10 + 0.22 * smoothstep( 0.75, 1.0, v ) ); }
    if ( diffuseColor.a < 0.01 ) discard;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kind < 0.5 ? 0.6 : wetK > 0.5 ? 0.06 : 1.0;').replace('#include <opaque_fragment>', 'if ( wetK > 0.5 ) { float sp = dot( totalSpecular, vec3( 0.333 ) ); diffuseColor.a = clamp( diffuseColor.a + sp, 0.0, 1.0 ); outgoingLight = outgoingLight + totalSpecular; } else outgoingLight -= totalSpecular * 0.9;\n#include <opaque_fragment>'); }; return; }
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _rasgo; varying vec4 vRa; varying vec3 vOx;').replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n vRa = _rasgo; { vec3 ox = vec3( position.x > 0.0 ? 1.0 : -1.0, 0.0, 0.0 );\n#ifdef USE_SKINNING\n ox = ( skinMatrix * vec4( ox, 0.0 ) ).xyz;\n#endif\n vOx = normalMatrix * ox; }');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `varying vec4 vRa; varying vec3 vOx; uniform float uGlow; float skinK = 0.0, eyeK = 0.0, oilK = 0.0, cavK = 1.0, aoK = 1.0; vec3 softN;\n` + THREE.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, `float nl = dot( geometryNormal, directLight.direction ), sl = dot( softN, directLight.direction ), dotNL = saturate( nl ); vec3 irradiance = dotNL * directLight.color;
      vec3 wide = saturate( ( mix( vec3( sl ), vec3( nl ), vec3( 0.25, 0.62, 0.8 ) ) + vec3( 0.32, 0.12, 0.06 ) * ( 0.6 + vRa.g ) ) / ( 1.0 + vec3( 0.32, 0.12, 0.06 ) * ( 0.6 + vRa.g ) ) ) + vRa.r * vec3( 0.42, 0.085, 0.035 ) * saturate( 0.35 - sl );`).replace('reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', `reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ) * mix( 1.0, cavK * aoK, skinK ); if ( skinK > 0.0 ) { PhysicalMaterial m2 = material; m2.roughness = max( 0.2, material.roughness * 0.55 ); reflectedLight.directSpecular += irradiance * 0.35 * cavK * aoK * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, m2 ); }`).replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += mix( irradiance, wide * directLight.color * mix( 1.0, aoK, 0.5 ), skinK ) * BRDF_Lambert( material.diffuseColor );'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 fu = vMapUv; eyeK = step( 0.725, fu.x ) * step( 0.28, fu.y ) * step( fu.y, 0.465 ); float gum = step( 0.725, fu.x ) * step( 0.467, fu.y ); skinK = ( 1.0 - eyeK ) * ( 1.0 - gum ); aoK = texelRoughness.r; cavK = texelRoughness.b; softN = normalize( mix( nonPerturbedNormal, normal, 0.35 ) );
        if ( eyeK > 0.5 ) { vec2 c = vec2( 0.8125, 0.3725 ), e = ( fu - c ) / 0.0875; vec3 V = normalize( vViewPosition ), N = nonPerturbedNormal, X = normalize( vOx - N * dot( vOx, N ) ), Y = cross( N, X ) * ( gl_FrontFacing ? 1.0 : 1.0 ); if ( dot( Y, cross( N, X ) ) < 0.0 ) Y = - Y; float r = length( e );
          if ( r < 0.56 ) { vec3 R = refract( - V, N, 0.745 ); vec3 up = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); float t = 2.3 * smoothstep( 0.56, 0.36, r ) / max( - dot( R, N ), 0.4 ); vec2 du = vec2( dFdx( fu.x ), dFdy( fu.x ) ), dv = vec2( dFdx( fu.y ), dFdy( fu.y ) ); vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ); vec3 T = R * t * 0.001; float a = dot( sx, sx ), b = dot( sx, sy ), d = dot( sy, sy ), det = a * d - b * b; vec2 q = vec2( dot( T, sx ), dot( T, sy ) ); if ( det > 0.0 ) { vec2 k = vec2( d * q.x - b * q.y, a * q.y - b * q.x ) / det; vec2 o = vec2( dot( k, du ), dot( k, dv ) ) / 0.0875; o *= min( 1.0, 0.24 / max( length( o ), 1e-4 ) ); e += o; diffuseColor.rgb = textureGrad( map, c + e * 0.0875, dFdx( fu ), dFdy( fu ) ).rgb * diffuse; } }
          roughnessFactor = 0.05; normal = N; totalEmissiveRadiance += uGlow * vec3( 1.0, 0.42, 0.08 ) * 3.0 * smoothstep( 0.7, 0.15, r ); }
        roughnessFactor = mix( roughnessFactor, 0.12, vRa.a * skinK ); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { vec3 ao3 = mix( vec3( aoK ), pow( vec3( max( aoK, 0.02 ) ), vec3( 0.62, 0.95, 1.05 ) ), skinK ); reflectedLight.indirectDiffuse *= ao3; reflectedLight.indirectSpecular *= aoK * mix( 1.0, cavK, skinK ); }'); };
}
