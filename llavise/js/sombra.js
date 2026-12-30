// The shade that people cast on themselves: under a collar, a belt, a hat and a cape, behind an arm, in the folds of a sleeve, in the eye sockets and under the chin.
// None of the lamps of the game casts a shadow, so without this everything a person wears looks cut out and stuck on. It is worked out once, when somebody is dressed:
// the whole person, in the pose in which the clothes were made, is drawn from some dozens of directions as a picture of depths, and each vertex asks in which of them it is seen.
// Things made inside out (hats turned on a lathe) are asked on their other side; and what hangs over the arms does not count them, since they never hang where the clothes were made.
// What stays is one attribute of four bytes a vertex, `sombra`: xyz the mean open direction (its length says how sure it is), w how open the place is. js/piel.js reads it. Nothing is paid per picture.
//   key = pide(key, meshes, { thin, without, arms })  asks for it;  suelta(key)  when that person goes;  cuece(renderer)  once a picture: works off what was asked
import * as THREE from 'three';

const DIR = /* glsl */`
uniform vec3 centro; uniform float radio, primera, cuantas, lado;
vec3 dir( float i ) { float y = 1.0 - ( 2.0 * i + 1.0 ) / cuantas, r = sqrt( max( 0.0, 1.0 - y * y ) ), a = i * 2.39996323; return vec3( cos( a ) * r, y, sin( a ) * r ); }
void marco( vec3 d, out vec3 t, out vec3 b ) { t = abs( d.y ) < 0.9 ? normalize( vec3( d.z, 0.0, - d.x ) ) : normalize( vec3( 0.0, - d.z, d.y ) ); b = cross( d, t ); }
float saltada( int i ) { return mod( float( i ) * 7.0 + primera, cuantas ); }
`;
let R = null; const COLA = [], LOOKS = new Map(), DE = new WeakMap(), HALF = 0.485;
export const cuenta = { looks: 0, ms: 0, points: 0 };

function taller(renderer) {
  if (R) return R; const gl = renderer.getContext(), ok = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), small = renderer.capabilities.maxTextureSize < 8192 || matchMedia?.('(pointer: coarse)').matches;
  R = { ok: !!ok, side: 4, turns: small ? 3 : 6, px: small ? 1024 : 2048, cap: small ? 4e5 : 14e5 /* triangles into the depth map in one picture */ }; if (!ok) return R; const n = R.side * R.side * R.turns, U = () => ({ centro: { value: new THREE.Vector3() }, radio: { value: 1 }, primera: { value: 0 }, cuantas: { value: n }, lado: { value: R.side } });
  const depth = new THREE.DepthTexture(R.px, R.px, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter; R.depthRT = null; R.mkDepth = () => R.depthRT ??= new THREE.WebGLRenderTarget(R.px, R.px, { depthTexture: depth, generateMipmaps: false });
  R.hondo = new THREE.ShaderMaterial({ name: 'sombra-hondo', side: THREE.DoubleSide, colorWrite: false, uniforms: { ...U(), salto: { value: 0 }, ralo: { value: 0 }, brazos: { value: new THREE.Vector4(-1, -1, -1, -1) }, fuera: { value: new Float32Array(8).fill(-1) } }, vertexShader: DIR + `attribute vec4 skinIndex; uniform int salto; uniform float ralo, fuera[ 8 ]; uniform vec4 brazos; varying vec2 vQ;
    void main() { int i = gl_InstanceID + salto; vec3 d = dir( saltada( i ) ), t, b; marco( d, t, b ); vec3 p = ( position - centro ) / radio; vQ = vec2( dot( p, t ), dot( p, b ) ); vec2 c = vec2( float( i % ${R.side} ), float( i / ${R.side} ) ); gl_Position = vec4( ( c + 0.5 + ${HALF} * vQ ) / lado * 2.0 - 1.0, - dot( p, d ) * 0.98, 1.0 );
      bool no = ralo > 0.5 && ( i & 1 ) == 1; for ( int k = 0; k < 8; k ++ ) if ( abs( fuera[ k ] - skinIndex.x ) < 0.5 ) no = true; if ( ( skinIndex.x > brazos.x && skinIndex.x < brazos.y ) || ( skinIndex.x > brazos.z && skinIndex.x < brazos.w ) ) no = true; if ( no ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`, fragmentShader: 'varying vec2 vQ; void main() { if ( max( abs( vQ.x ), abs( vQ.y ) ) > 1.02 ) discard; gl_FragColor = vec4( 1.0 ); }' });
  R.suma = new THREE.ShaderMaterial({ name: 'sombra-suma', depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...U(), fuera: { value: new Float32Array(8).fill(-1) }, hondo: { value: depth }, desde: { value: 0 }, talla: { value: new THREE.Vector2(1, 1) }, vueltas: { value: R.turns } }, vertexShader: DIR + `precision highp sampler2D; uniform sampler2D hondo; uniform vec2 talla; uniform float desde, vueltas, fuera[ 8 ]; attribute vec4 skinIndex; varying vec4 vO;
    float ve( vec2 uv, float z ) { return step( z, texture2D( hondo, uv ).r ); }
    void main() { float id = float( gl_VertexID ) + desde, fila = floor( id / talla.x ); gl_Position = vec4( ( vec2( id - fila * talla.x, fila ) + 0.5 ) / talla * 2.0 - 1.0, 0.0, 1.0 ); gl_PointSize = 1.0;
      float ln = length( normal ); vec3 N = ln > 1e-4 ? normal / ln : vec3( 0.0, 1.0, 0.0 ), P0 = ( position - centro ) / radio, m = vec3( 0.0 ), m2 = m; vec4 A = vec4( 1e-4, 0.0, 1e-4, 0.0 ); float q = 0.5 / ( lado * ${(R.px / R.side).toFixed(1)} );
      for ( int i = 0; i < ${R.side * R.side}; i ++ ) { vec3 d = dir( saltada( i ) ); float c = dot( N, d ), e = abs( c ); if ( e < 0.02 ) continue; vec3 P = P0 + N * sign( c ) * 0.0045 / radio, t, b; marco( d, t, b ); vec2 cell = vec2( float( i % ${R.side} ), float( i / ${R.side} ) ), uv = ( cell + 0.5 + ${HALF} * vec2( dot( P, t ), dot( P, b ) ) ) / lado; float z = ( - dot( P, d ) * 0.98 ) * 0.5 + 0.5 - 0.0016 / radio * ( 1.0 + 1.5 * ( 1.0 - e ) );
        float w = e * ( 0.72 + 0.28 * smoothstep( -0.5, 0.3, d.y ) ), v = 0.25 * ( ve( uv + vec2( q, q ), z ) + ve( uv + vec2( - q, q ), z ) + ve( uv + vec2( q, - q ), z ) + ve( uv + vec2( - q, - q ), z ) ); if ( c > 0.0 ) { A.x += w; A.y += w * v; m += w * v * d; } else { A.z += w; A.w += w * v; m2 += w * v * d; } }
      float o1 = A.y / A.x, o2 = A.w / A.z; vO = ( o1 < 0.03 && o2 > 0.09 ? vec4( m2, A.w ) / A.z : vec4( m, A.y ) / A.x ) / vueltas; for ( int k = 0; k < 8; k ++ ) if ( abs( fuera[ k ] - skinIndex.x ) < 0.5 ) vO = vec4( N, 1.0 ) * 0.9 / vueltas; }`, fragmentShader: 'varying vec4 vO; void main() { gl_FragColor = vO; }' });
  R.cierra = new THREE.ShaderMaterial({ name: 'sombra-cierra', depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D t; void main() { vec4 c = texelFetch( t, ivec2( gl_FragCoord.xy ), 0 ); gl_FragColor = vec4( clamp( c.xyz * 0.5 + 0.5, 0.0, 1.0 ), clamp( c.w, 0.0, 1.0 ) ); }' });
  R.S = new THREE.Scene(); R.S.matrixWorldAutoUpdate = false; R.C = new THREE.Camera(); R.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), R.cierra); R.quad.frustumCulled = false; return R;
}
const BOLA = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
// Another geometry over the same buffers. It must never be disposed of as it is: three would take the buffers with it.
const prestada = (g, G, idx) => { const o = new G(); for (const k of ['position', 'normal', 'skinIndex']) if (g.attributes[k]) o.attributes[k] = g.attributes[k]; if (idx) o.index = g.index; o.boundingSphere = BOLA; return o; }, devuelve = o => { o.attributes = {}; o.index = null; o.morphAttributes = {}; o.dispose(); };

/** meshes: what this person is made of, in the rest pose. thin: names that let half of the light through (hair). without: bones whose things are not where the body is (what the hands carry). arms: the bones of the body between which its arms lie, two pairs. */
// Returns the key to give back to suelta(). What was worked out stays in memory for the next time the same look comes in; geometries are only lent and are let go with the last one who wears them.
export function pide(key, meshes, { thin = [], without = [], arms = [-1, -1, -1, -1] } = {}) {
  let L; while ((L = LOOKS.get(key)) && !meshes.every((m, i) => m.geometry === L.src[i] || m.geometry === L.geos.get(L.src[i]))) key += '+';
  if (!L) { LOOKS.set(key, L = { key, users: 0, geos: new Map(), src: meshes.map(m => m.geometry), names: meshes.map(m => m.name), thin, without, arms, wait: [] }); const k = key.replace(/\++$/, ''), d = HECHO.get(k); if (d && d.length === new Set(L.src).size && [...new Set(L.src)].every((g, i) => g.attributes.position?.count * 4 === d[i].length)) { HECHO.delete(k); HECHO.set(k, d); reparte(L, d); } }
  L.users++; if (L.done) meshes.forEach((m, i) => pone(L, m, L.src[i])); else { L.wait.push(meshes); if (!COLA.includes(L) && !L.busy) COLA.push(L); } return key;
}
export function suelta(key) { const L = LOOKS.get(key); if (!L || --L.users > 0) return; LOOKS.delete(key); L.gone = true; const i = COLA.indexOf(L); if (i >= 0) COLA.splice(i, 1); for (const g of L.geos.values()) if (!L.src.includes(g)) { const s = g.attributes.sombra; g.attributes = s ? { sombra: s } : {}; g.index = null; g.morphAttributes = {}; g.dispose(); } for (const g of L.src) if (DE.get(g) === L) DE.delete(g); L.geos.clear(); L.wait.length = 0; }
const HECHO = new Map(), reparte = (L, D) => { [...new Set(L.src)].forEach((g, i) => guarda(L, g, D[i])); L.done = true; for (const M of L.wait) M.forEach((m, i) => pone(L, m, L.src[i])); L.wait.length = 0; };

function pone(L, m, src) { const g = L.geos.get(src); if (g && m.geometry !== g) m.geometry = g; }
// The first look that wears a geometry writes on it; a second one that wears the same gets a copy that shares all its buffers but this one.
function guarda(L, src, data) {
  const own = DE.get(src); let g = src; if (own && own !== L && own.users > 0) { g = new THREE.BufferGeometry(); g.name = src.name; g.index = src.index; for (const k in src.attributes) if (k !== 'sombra') g.attributes[k] = src.attributes[k]; g.morphAttributes = src.morphAttributes; g.morphTargetsRelative = src.morphTargetsRelative; g.userData = src.userData; g.groups = src.groups; g.boundingBox = src.boundingBox; g.boundingSphere = src.boundingSphere; } else DE.set(src, L);
  const had = g.attributes.sombra; if (had && had.array.length === data.length) { had.array.set(data); had.needsUpdate = true; } else g.setAttribute('sombra', new THREE.BufferAttribute(data.slice(), 4, true)); L.geos.set(src, g);
}

// One person. A turn is sixteen directions, seen twice (with the arms, without them): two and a half million triangles for the densest, so it goes in steps, and each next() does as many as fit under the cap, and never more than one turn.
function* una(r, L) {
  const T = taller(r), src = [...new Set(L.src)], names = src.map(g => L.names[L.src.indexOf(g)]), c = new THREE.Vector3(0, 0.98, 0), rad = 1.14; let n = 0; const count = src.map(g => g.attributes.position.count), at = count.map(k => { const a = n; n += k; return a; }), W = 512, H = Math.max(1, Math.ceil(n / W)), near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
  const A = new THREE.WebGLRenderTarget(W, H, { ...near, type: THREE.HalfFloatType }), B = new THREE.WebGLRenderTarget(W, H, near), S = T.S, draws = [], points = [], per = T.side * T.side; let arms = true;
  const on = (fn) => { const t0 = performance.now(), was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate, xr = r.xr.enabled, col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.autoClear = false; r.shadowMap.autoUpdate = false; r.xr.enabled = false; r.setClearColor(0x000000, 0);
    try { fn(); } finally { S.children.length = 0; r.setRenderTarget(was); r.autoClear = auto; r.shadowMap.autoUpdate = sh; r.xr.enabled = xr; r.setClearColor(col, al); cuenta.ms += performance.now() - t0; } }, draw = (L, to) => { S.children.length = 0; S.children.push(...L); r.setRenderTarget(to); r.render(S, T.C); };
  src.forEach((g, i) => { const o = prestada(g, THREE.InstancedBufferGeometry, true); o.instanceCount = per; const l = g.userData.lods?.[names[i] === 'ropa' ? 0 : Math.min(1, g.userData.lods.length - 1)]; if (l) o.setDrawRange(l[0], l[1]); else if (g.index?.lejos) o.setDrawRange(0, g.index.lejos[0][0]); const m = new THREE.Mesh(o, T.hondo), thin = L.thin.includes(names[i]); m.frustumCulled = false;
    m.onBeforeRender = () => { const U = T.hondo.uniforms, F = U.fuera.value; U.ralo.value = thin ? 1 : 0; F.fill(-1); if (names[i] === 'props') L.without.slice(0, 8).forEach((b, k) => { F[k] = b; }); if (/^(body|ropa)$/.test(names[i]) && !arms) U.brazos.value.set(...L.arms); else U.brazos.value.setScalar(-1); T.hondo.uniformsNeedUpdate = true; }; draws.push(m);
    const p = new THREE.Points(prestada(g, THREE.BufferGeometry, false), T.suma); p.frustumCulled = false; p.name = names[i]; p.onBeforeRender = () => { T.suma.uniforms.desde.value = at[i]; const F = T.suma.uniforms.fuera.value; F.fill(-1); if (names[i] === 'props') L.without.slice(0, 8).forEach((b, k) => { F[k] = b; }); T.suma.uniformsNeedUpdate = true; }; points.push(p); });
  const hang = points.filter(p => p.name === 'props'), rest = points.filter(p => p.name !== 'props');
  try {
    const corners = draws.reduce((n, m) => { const g = m.geometry; return n + Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count); }, 0) / 3; let spent = 0, seen = 0, k = 0; const pieces = Math.min(8, 2 ** Math.max(0, Math.ceil(Math.log2(corners * per / T.cap))));
    const ready = () => { for (const m of [T.hondo, T.suma]) { m.uniforms.centro.value.copy(c); m.uniforms.radio.value = rad; m.uniforms.primera.value = k * per * 7; } T.suma.uniforms.talla.value.set(W, H); };
    on(() => { r.setRenderTarget(A); r.clear(true, false, false); });
    for (; k < T.turns; k++) for (const who of [rest, hang]) { if (!who.length) continue;
      for (let q = 0; q < pieces; q++) { const cost = corners * per / pieces; if (spent && (spent + cost > T.cap || seen >= 2)) { spent = seen = 0; yield; if (L.gone) { A.dispose(); B.dispose(); return null; } } spent += cost;
        on(() => { const D = T.mkDepth(); ready(); arms = who === rest; T.hondo.uniforms.salto.value = q * per / pieces; for (const m of draws) m.geometry.instanceCount = per / pieces; if (!q) { r.setRenderTarget(D); r.clear(false, true, false); } draw(draws, D); if (q === pieces - 1) { draw(who, A); seen++; } }); } }
    on(() => { T.cierra.uniforms.t.value = A.texture; draw([T.quad], B); });
  } finally { for (const m of [...draws, ...points]) devuelve(m.geometry); }
  const px = new Uint8Array(W * H * 4); cuenta.looks++; cuenta.points += n;
  const back = r.readRenderTargetPixelsAsync(B, 0, 0, W, H, px), gl = r.getContext(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);   // three leaves it bound until the numbers are there
  return back.then(() => { const D = src.map((g, i) => { const m = count[i], o = new Int8Array(m * 4); for (let j = 0, k = at[i] * 4; j < m * 4; j += 4, k += 4) { o[j] = px[k] - 128; o[j + 1] = px[k + 1] - 128; o[j + 2] = px[k + 2] - 128; o[j + 3] = px[k + 3] >> 1; } return o; }); HECHO.set(L.key.replace(/\++$/, ''), D); while (HECHO.size > (T.turns > 3 ? 40 : 12)) HECHO.delete(HECHO.keys().next().value); if (!L.gone) reparte(L, D); }, e => console.warn('sombra:', e?.message)).finally(() => { A.dispose(); B.dispose(); });
}
let NOW = null;
/** Asks for its three shaders before anybody is dressed. The one that adds up is long, and made when the first person came it stopped the loading for a good while; asked for early, the driver makes it on the side. */
export function prepara(renderer) {
  const T = taller(renderer); if (!T.ok || T.asked || /[?&]sombra=0/.test(globalThis.location?.search ?? '')) return; T.asked = true; const was = renderer.getRenderTarget(), near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }, A = new THREE.WebGLRenderTarget(4, 4, { ...near, type: THREE.HalfFloatType }), B = new THREE.WebGLRenderTarget(4, 4, near), S = new THREE.Scene(), P = [['position', 3], ['normal', 3], ['skinIndex', 4]];
  const fill = g => { for (const [k, n] of P) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); return g; }, one = (o, to) => { S.children.length = 0; S.children.push(o); renderer.setRenderTarget(to); renderer.compile(S, T.C); };
  const a = new THREE.Mesh(fill(new THREE.InstancedBufferGeometry()), T.hondo), b = new THREE.Points(fill(new THREE.BufferGeometry()), T.suma); try { one(a, A); one(b, A); one(T.quad, B); } catch (e) { console.warn('sombra:', e?.message); } finally { S.children.length = 0; renderer.setRenderTarget(was); a.geometry.dispose(); b.geometry.dispose(); A.dispose(); B.dispose(); }
}
/** Works off what was asked: a turn of one person each picture, or as much as goes into `ms` behind a loading screen (the rest follows by turns). The numbers come back a picture or two later; returns a promise for them. */
export function cuece(renderer, ms = 0) {
  const end = performance.now() + ms;
  if (!COLA.length && !NOW) { if (R?.depthRT && !R.idle) R.idle = setTimeout(() => { R.depthRT?.dispose(); R.depthRT = null; R.idle = 0; }, 4000); return null; } if (!taller(renderer).ok || /[?&]sombra=0/.test(globalThis.location?.search ?? '')) { COLA.length = 0; return null; } clearTimeout(R.idle); R.idle = 0; const P = [];
  do { if (!NOW) { const L = COLA.shift(); if (!L) break; if (L.src.some(g => !g.attributes.position)) continue; L.busy = true; NOW = una(renderer, L); } try { const x = NOW.next(); if (x.done) { P.push(x.value); NOW = null; } } catch (e) { console.warn('sombra:', e); NOW = null; } } while (performance.now() < end); return Promise.all(P);
}
