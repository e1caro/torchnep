// The people down the street, all in one order. Somebody twenty-five metres away is as tall as a fingernail, and still was four or five orders to the graphics card (head, body, what they carry, hair, hat), each with
// its own pictures and its own shader: in a square full of people that was more than half of all that the processor had to say.
// Seen from there a picture is not needed: a triangle is about as big as a point of the screen, so a colour in each of its corners says the same. Here every piece of clothing is "cooked" once, while it is being drawn as always:
// its own shader, with its own pictures, paints the mean of each triangle into a little sheet (its colour, how rough, how much skin, cloth or hair, how open), and that is brought back and written into the corners.
// From then on whoever is far away is a piece of one mesh, with one shader (the light on people of js/piel.js, js/pliego.js for the bones), and all of them are one order that carries a list (WEBGL_multi_draw). Their shadows are another.
// Whoever comes near, or speaks, is drawn as before. ?gentio=0 turns it off.
import * as THREE from 'three';
import * as PLIEGO from './pliego.js';
import { surface } from './piel.js';
import { isTouch } from './core.js';
import { lista, teach } from './lote.js';
import { quieta } from './lejos.js';
import { espera, listas, trazo } from './pocos.js';

// Height in the picture (1: from edge to edge) under which one goes with the rest, and over which (GAP more) one leaves them. What a colour in each corner can tell depends on how many points of the picture somebody is tall, TALL at the most:
// a phone on low paints half the lines of a screen, and there one can come twice as near before anything is missed. ?lejania=0.085: that height, whatever the lines.
const params = new URLSearchParams(location.search), TALL = 92, FIXED = +(params.get('lejania') ?? 0), GAP = 1.12, near = H => FIXED || Math.min(0.18, Math.max(0.085, TALL / H)), ROWS = 256, W = 240, SLACK = 0.6, OFF = params.get('gentio') === '0';

// ------------------------------------------------------------------ the kiln: every shader of people can also paint its triangles flat into the sheet. uHorno.x: 0 as always; 1 colour, 2 kinds, 3 the rest. No program is added for it
{ const C = THREE.ShaderChunk, V = '#if defined( USE_SKINNING ) && defined( STANDARD )', add = (k, s) => { C[k] += '\n' + s + '\n'; };
  add('skinning_pars_vertex', `${V}\nattribute vec3 horno; uniform vec4 uHorno;\nvec2 esquina( int i ) { float a = 2.0943951 * float( i ) + 1.5707963; return vec2( cos( a ), sin( a ) ); }\n#endif`);
  // one triangle to each point of the sheet, a little smaller than the point's own surroundings, so that the pictures are read as wide as the triangle is; three times over, each time nearer to another of its corners
  add('project_vertex', `${V}\n if ( uHorno.x > 0.5 ) gl_Position = vec4( ( horno.xy + vec2( float( gl_InstanceID ), 0.0 ) + 0.7 * ( esquina( int( horno.z ) ) - 0.4 * esquina( gl_InstanceID ) ) ) * uHorno.yz - 1.0, 0.0, 1.0 );\n#endif`);
  add('clipping_planes_pars_fragment', '#ifdef HAIRSHINE\nuniform vec4 uHorno;\n#endif');
  add('dithering_fragment', `#ifdef HAIRSHINE
 if ( uHorno.x > 0.5 ) { vec3 dc = clamp( diffuseColor.rgb, 0.0, 1.0 ); float pelo = step( 0.01, hairK ); gl_FragColor = uHorno.x < 1.5 ? vec4( sqrt( dc ), roughnessFactor ) : uHorno.x < 2.5 ? vec4( skinK, mix( fuzzK, hairL.g, pelo ), hairK, aoV )
   : vec4( metalnessFactor, mix( telaK.x / 1.6, strand, pelo ), sqrt( sqrt( clamp( dot( totalEmissiveRadiance, vec3( 1.0 ) ) / 24.0, 0.0, 1.0 ) ) ), 1.0 ); }
#endif`); }

const S = { r: null, mesh: null, mats: [], table: { bones: new Array(ROWS), boneMatrices: null, boneTexture: null, at: 0 }, rows: [], off: [], cooked: new WeakMap(), wait: [], going: [], season: [], plates: [], id: 0, fbo: null, vao: 0, h: 0, turn: 0, list: null, dark: 0, one: new THREE.Matrix4().elements, uPliego: { value: null }, uMesa: { value: 0 }, uMesaS: { value: 0 }, solo: 0, still: [], shadows: null };
/** For tests: on = false leaves everybody as they were. */
export const mando = { on: true, solo: true, count: { cooked: 0, failed: 0, ms: 0, vertices: 0, triangles: 0 } };

// ------------------------------------------------------------------ the pool: all the corners of all that is cooked
const pool = { V: 0, I: 0, v: [], i: [] }, room = (L, n) => { for (const f of L) if (f[1] >= n) { const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) L.splice(L.indexOf(f), 1); return at; } return -1; };
function give(L, at, n) { if (!n) return; L.push([at, n]); L.sort((a, b) => a[0] - b[0]); for (let i = 1; i < L.length;) { const p = L[i - 1], q = L[i]; if (p[0] + p[1] === q[0]) { p[1] += q[1]; L.splice(i, 1); } else i++; } }
const PARTS = { position: ['FLOAT', 3, 4, false], normal: ['BYTE', 4, 1, true], sombra: ['BYTE', 4, 1, true], gC: ['UNSIGNED_BYTE', 4, 1, true], gK: ['UNSIGNED_BYTE', 4, 1, true], gJ: ['UNSIGNED_BYTE', 4, 1, false], gW: ['UNSIGNED_BYTE', 4, 1, true], gT: ['UNSIGNED_BYTE', 4, 1, true] };
/** More room. It is in the card only: what is there goes from the old memory to the new one inside the card, and the phone keeps no copy. */
function widen(nv, ni) {
  const gl = S.r.getContext(), V = Math.max(pool.V, 40000, pool.V + nv, nv ? pool.V * 1.5 | 0 : 0), I = Math.max(pool.I, 90000, pool.I + ni, ni ? pool.I * 1.5 | 0 : 0), old = S.bufs, B = S.bufs = {}, g = new THREE.BufferGeometry(), vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null);
  const grow = (k, target, size, had) => { if (old && size === had) return B[k] = old[k]; const b = B[k] = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, size, gl.DYNAMIC_DRAW); gl.bindBuffer(target, null); if (old) { gl.bindBuffer(gl.COPY_READ_BUFFER, old[k]); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, had); gl.deleteBuffer(old[k]); } return b; };
  for (const [k, [T, n, by, norm]] of Object.entries(PARTS)) g.setAttribute(k, new THREE.GLBufferAttribute(grow(k, gl.ARRAY_BUFFER, V * n * by, pool.V * n * by), gl[T], n, by, V, norm)); g.setIndex(new THREE.GLBufferAttribute(grow('index', gl.ELEMENT_ARRAY_BUFFER, I * 4, pool.I * 4), gl.UNSIGNED_INT, 1, 4, I));
  for (const t of [gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER]) gl.bindBuffer(t, null); gl.bindVertexArray(vao); g.setDrawRange(0, 3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); give(pool.v, pool.V, V - pool.V); give(pool.i, pool.I, I - pool.I); pool.V = V; pool.I = I; const was = S.mesh.geometry; S.mesh.geometry = g; if (old) { was.attributes = {}; was.index = null; } was.dispose();
}
function place(nv, ni) { let v = room(pool.v, nv); if (v < 0) { widen(nv, 0); v = room(pool.v, nv); } let i = room(pool.i, ni); if (i < 0) { widen(0, ni); i = room(pool.i, ni); } return [v, i]; }

// ------------------------------------------------------------------ what everybody far away is made of
const VERT = `
uniform highp sampler2D uPliego; uniform int uMesa; attribute vec4 gC, gK, gJ, gW, gT; centroid varying vec4 vGc, vGk; centroid varying vec2 vGt;
mat4 hueso( int i ) { int w = textureSize( uPliego, 0 ).x; ivec2 p = ivec2( i % w, i / w ); return mat4( texelFetch( uPliego, p, 0 ), texelFetch( uPliego, p + ivec2( 1, 0 ), 0 ), texelFetch( uPliego, p + ivec2( 2, 0 ), 0 ), texelFetch( uPliego, p + ivec2( 3, 0 ), 0 ) ); }
varying float vLado;
mat4 figura() { mat4 F = hueso( uMesa + gl_DrawID * 4 ); int at = int( F[ 0 ][ 3 ] + 0.5 ); vLado = F[ 1 ][ 3 ]; F[ 0 ][ 3 ] = F[ 1 ][ 3 ] = 0.0; float w = max( 0.0, 1.0 - gW.x - gW.y - gW.z ); mat4 M = gW.x * hueso( at + int( gJ.x + 0.5 ) * 4 ); if ( gW.y > 0.0 ) M += gW.y * hueso( at + int( gJ.y + 0.5 ) * 4 ); if ( gW.z > 0.0 ) M += gW.z * hueso( at + int( gJ.z + 0.5 ) * 4 ); if ( w > 0.003 ) M += w * hueso( at + int( gJ.w + 0.5 ) * 4 ); return F * M; }
`, CODE = ` diffuseColor.rgb = vGc.rgb * vGc.rgb; roughnessFactor = vGc.a; metalnessFactor = clamp( vSo.w, 0.0, 1.0 ); skinK = vGk.x; hairK = vGk.z; aoV = max( vGk.w, 0.1 ); float pelo = smoothstep( 0.02, 0.2, hairK ); fuzzK = vGk.y * ( 1.0 - pelo ); hairL = vec3( mix( 1.0, vGk.y, pelo ) ); strand = mix( 0.5, vGt.x, pelo );
 telaK = vec4( vGt.x * 1.6 * ( 1.0 - pelo ), 0.5, 0.0, 0.25 * vGt.x ); pelusaC = sqrt( max( diffuseColor.rgb, vec3( 0.0004 ) ) ); oilK = 0.1 * skinK; totalEmissiveRadiance += diffuseColor.rgb / max( dot( diffuseColor.rgb, vec3( 1.0 ) ), 0.001 ) * pow4( vGt.y ) * 24.0 / ( 0.12 + 0.88 * aoV );
 hairT = normalize( ( viewMatrix * vec4( normalize( vec3( vBp.x * 2.0, -1.0, ( vBp.z - 0.02 ) * 2.0 ) ), 0.0 ) ).xyz ); hairT = normalize( hairT - smoothN * dot( hairT, smoothN ) );`;
function dress() {
  const ext = { multiDraw: true, clipCullDistance: false }, U = { uPliego: S.uPliego, uMesa: S.uMesa }, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.name = 'gentio'; m.shadowSide = THREE.DoubleSide; m.extensions = ext;
  const extra = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <beginnormal_vertex>', 'mat4 gM = figura(); vGc = gC; vGk = gK; vGt = gT.xy;\n vec3 objectNormal = mat3( gM ) * normal;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = ( gM * vec4( position, 1.0 ) ).xyz;'); }; extra.code = CODE; extra.decl = 'centroid varying vec4 vGc, vGk; centroid varying vec2 vGt;     // centroid: in a triangle smaller than a point the middle of the point lies outside, and colours read there run wild\n';
  surface(m, 'gente', extra); const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace('vec4 so = vec4( sombra.xyz, 0.0 );', 'vec4 so = vec4( mat3( gM ) * sombra.xyz, 0.0 );'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.name = 'gentio-sombra'; d.extensions = ext; d.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uMesa: S.uMesaS }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLado;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if ( vLado > 0.5 && gl_FrontFacing ) discard;   // clothes with one side throw the shadow of their back, as three.js has it'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = ( figura() * vec4( position, 1.0 ) ).xyz;'); }; d.customProgramCacheKey = () => 'llavise-gentio-sombra';
  return [m, d];
}
class Orden { constructor(n) { this.count = new Int32Array(n); this.at = new Int32Array(n); this.n = this.sum = 0; } }

/** Makes ready: the mesh goes into the scene empty, so that its shader is made with all the others behind the loading screen. */
export function gentio(r, scene) {
  if (OFF || S.mesh || !r.getContext().getExtension('WEBGL_multi_draw')) return; PLIEGO.seat(S.table); if (!S.table.boneMatrices) return; S.r = r; teach(r); const [m, d] = dress(), g = new THREE.BufferGeometry(), M = S.mesh = new THREE.Mesh(g, m); S.list = new Orden(ROWS); S.shadows = new Orden(ROWS); widen(0, 0); M.name = 'gentio'; M.raycast = () => {}; M.customDepthMaterial = d; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.matrixAutoUpdate = false; M.visible = false;
  M.onBeforeRender = () => { S.list.n = S.rows.length - S.solo; S.list.sum = S.sum; lista(S.list); }; M.onBeforeShadow = () => { S.shadows.n = S.dark; S.shadows.sum = S.sumDark; lista(S.shadows); }; M.onAfterRender = M.onAfterShadow = () => lista(null); scene.add(M); PLIEGO.luego.push(fill);
}

// ------------------------------------------------------------------ cooking
const key = mat => mat.userData.base ?? mat, glows = m => (m.userData.glow?.value ?? 0) > 0 || (m.userData.uni?.uGlow.value ?? 0) > 0;
const solid = m => Array.isArray(m.material) ? m.material.find(x => !x.transparent) : m.material.transparent ? null : m.material;
// js/people.js lets go of the numbers of what people carry as soon as the card has them. They are kept until they have been cooked
const HELD = new Map(), of = g => g.index ? [...Object.values(g.attributes), g.index] : Object.values(g.attributes);
/** Called when a figure is put together (js/huesos.js), before it has ever been drawn. */
export function guarda(skins) { if (OFF) return; for (const s of skins) { const g = s.geometry; if (HELD.has(g)) continue; const L = of(g).filter(a => Object.hasOwn(a, 'onUploadCallback') && a.array?.length); if (!L.length) continue; HELD.set(g, performance.now()); g.addEventListener('dispose', () => HELD.delete(g)); for (const a of L) { const f = a.onUploadCallback; a.onUploadCallback = function () { a._subido = true; }; a._suelta = () => { delete a._suelta; if (a._subido) f.call(a); else a.onUploadCallback = f; }; } } }
function olvida(g) { if (HELD.delete(g)) for (const a of of(g)) a._suelta?.(); }
/** What is known of this skin: undefined when nobody has asked for it yet, false when it cannot be. */
const known = (m, mat) => S.cooked.get(m.geometry)?.get(key(mat));
function levels(m) {
  const g = m.geometry, ix = g.index, far = ix.lejos, few = listas(g); if (few) return few; if (Array.isArray(m.material)) { const k = m.material.findIndex(x => !x.transparent), q = g.groups.find(o => o.materialIndex === k); return q ? [[q.start, q.count, 0]] : []; }
  return [...(g.userData.lods ?? [[0, far ? far[0][0] : ix.count, 0]]), ...(far ?? [])];
}
function ask(m, mat, soon) {
  const g = m.geometry, map = S.cooked.get(g) ?? new Map(); if (!g.index || !g.attributes.normal || !Array.isArray(m.material) && !quieta(g)) return; if (!S.cooked.has(g)) { S.cooked.set(g, map); g.addEventListener('dispose', () => { S.cooked.delete(g); for (const e of map.values()) free(e); }); }
  const e = { m, g, mat, id: ++S.id, ready: false, gone: false, since: performance.now(), hooked: false }; map.set(key(mat), e); if (!mat.defines?.HANDX) return spoil(e, 'other light');   // giants, big heads and the Lagarto have a light of their own (js/chars.js), which cannot be cooked: they are always drawn on their own
  soon ? S.wait.unshift(e) : S.wait.push(e);
}
function free(e) { if (!e) return; e.gone = true; if (e.ready) { give(pool.v, e.v, e.nv); give(pool.i, e.i, e.ni); mando.count.vertices -= e.nv; } else hand({ id: e.id, drop: true }); e.ready = false; }
function spoil(e, why) { e.bad = true; e.why = why; mando.count.failed++; olvida(e.g); const k = S.wait.indexOf(e); if (k >= 0) S.wait.splice(k, 1); }

// The heavy loops are the worker's: laying every triangle out on its own, and making corners of what comes back. Neither sees anything outside itself
/** Each corner of each triangle on its own, for the kiln. job: A the attributes, I the triangles, across: how many to a line of the sheet. */
function peel({ A, I, across }) {
  const N = I.length, T = N / 3, out = {}; for (const k in A) { if (k === 'skinIndex' || k === 'skinWeight') continue; const { a, n, st, of } = A[k], o = new a.constructor(N * n); if (n === 3) for (let i = 0, w = 0; i < N; i++) { const v = I[i] * st + of; o[w++] = a[v]; o[w++] = a[v + 1]; o[w++] = a[v + 2]; } else for (let i = 0, w = 0; i < N; i++) { const v = I[i] * st + of; for (let c = 0; c < n; c++) o[w++] = a[v + c]; } out[k] = o; }
  const h = new Float32Array(N * 3); for (let t = 0, i = 0; t < T; t++) { const x = (t % across) * 3 + 0.5, y = (t / across | 0) + 0.5; for (let c = 0; c < 3; c++) { h[i++] = x; h[i++] = y; h[i++] = c; } } out.horno = h; return out;
}
/** What the kiln painted (px), brought to the corners: each takes the mean of the triangles round it, by their size. more: the simpler lists of triangles over the same corners. */
function season({ A, I, across, more }, px) {
  const W = across * 3, T = I.length / 3, rows = Math.ceil(T / across), page = W * rows * 4, to = new Map(), used = [], keep = [], R = [], get = (k, v, c) => { const { a, st, of, by } = A[k]; return a[v * st + of + c] * by; }, at = v => { let k = to.get(v); if (k === undefined) { to.set(v, k = used.length); used.push(v); for (let c = 0; c < 12; c++) R.push(0); } return k; };
  for (let t = 0; t < T; t++) { const q = ((t / across | 0) * W + (t % across) * 3) * 4, a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; let miss = 0; for (let k = 0; k < 3; k++) if (!px[2 * page + q + k * 4 + 3]) miss++; if (miss > 1) continue;   // see-through: mostly air
    const x = get('position', a, 0), y = get('position', a, 1), z = get('position', a, 2), ux = get('position', b, 0) - x, uy = get('position', b, 1) - y, uz = get('position', b, 2) - z, vx = get('position', c, 0) - x, vy = get('position', c, 1) - y, vz = get('position', c, 2) - z, w = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) + 1e-9;
    for (let k = 0; k < 3; k++) { const o = at(I[t * 3 + k]) * 12; keep.push(o / 12); let s = q + k * 4; if (!px[2 * page + s + 3]) s = q + ((k + 1) % 3) * 4; if (!px[2 * page + s + 3]) s = q + ((k + 2) % 3) * 4; for (let j = 0; j < 3; j++) R[o + j] += w * (px[s + j] / 255) ** 2; R[o + 3] += w * px[s + 3] / 255; for (let j = 0; j < 4; j++) R[o + 4 + j] += w * px[page + s + j] / 255; for (let j = 0; j < 3; j++) R[o + 8 + j] += w * px[2 * page + s + j] / 255; R[o + 11] += w; } }
  if (!keep.length) return null; const lists = [keep], errs = [0]; for (const [L, err] of more) { const l = []; for (const v of L) { const k = to.get(v); if (k === undefined) break; l.push(k); } if (l.length === L.length) { lists.push(l); errs.push(err); } }
  const n = used.length, byte = x => x < 0 ? 0 : x > 1 ? 255 : Math.round(x * 255), sbyte = x => Math.round(Math.max(-1, Math.min(1, x)) * 127), O = { position: new Float32Array(n * 3), normal: new Int8Array(n * 4), sombra: new Int8Array(n * 4), gC: new Uint8Array(n * 4), gK: new Uint8Array(n * 4), gJ: new Uint8Array(n * 4), gW: new Uint8Array(n * 4), gT: new Uint8Array(n * 4) };
  for (let i = 0; i < n; i++) { const o = used[i], a = i * 12, p = i * 4, w = 1 / R[a + 11]; for (let c = 0; c < 3; c++) { O.position[i * 3 + c] = get('position', o, c); O.normal[p + c] = sbyte(get('normal', o, c)); if (A.sombra) O.sombra[p + c] = sbyte(get('sombra', o, c)); O.gC[p + c] = byte(Math.sqrt(R[a + c] * w)); } O.sombra[p + 3] = sbyte(R[a + 8] * w); O.gC[p + 3] = byte(R[a + 3] * w); for (let c = 0; c < 4; c++) O.gK[p + c] = byte(R[a + 4 + c] * w); O.gT[p] = byte(R[a + 9] * w); O.gT[p + 1] = byte(R[a + 10] * w);
    // the heaviest of the four bones takes the last place, whose weight is what the others leave
    const j = [0, 0, 0, 0], q = [0, 0, 0, 0]; let h = 0, s = 0; for (let c = 0; c < 4; c++) { j[c] = get('skinIndex', o, c); s += q[c] = get('skinWeight', o, c); if (q[c] > q[h]) h = c; } const jh = j[h], qh = q[h]; j[h] = j[3]; q[h] = q[3]; j[3] = jh; q[3] = qh; s = s || 1; for (let c = 0; c < 4; c++) O.gJ[p + c] = j[c]; for (let c = 0; c < 3; c++) O.gW[p + c] = byte(q[c] / s); }
  return { n, O, lists: lists.map(l => Uint32Array.from(l)), errs };
}
const JOBS = new Map(); let work;
/** One message: { id, job } to peel, { id, px } to season, { id, drop }. */
function answer(d, say) { const { id, job, px } = d; if (d.drop) { JOBS.delete(id); return; } if (job) { JOBS.set(id, job); return say({ id, peeled: peel(job) }); } const j = JOBS.get(id); JOBS.delete(id); if (j) say({ id, done: season(j, px) }); }
function hand(d, move) {
  if (work === undefined) try { work = new Worker(URL.createObjectURL(new Blob([`const JOBS = new Map(); ${peel}\n${season}\n${answer}\nonmessage = e => answer(e.data, r => { const L = []; for (const v of Object.values(r.peeled ?? r.done?.O ?? {})) L.push(v.buffer); postMessage(r, L); });`], { type: 'text/javascript' }))); work.onmessage = e => back(e.data); work.onerror = () => { work = null; for (const e of S.wait) if (e.sent && !e.peeled) e.sent = false; }; } catch (e) { work = null; }
  work ? work.postMessage(d, move ?? []) : (window.requestIdleCallback ?? (f => setTimeout(f, 30)))(() => answer(d, back));
}
function back({ id, peeled, done }) {
  if (peeled) { const e = S.wait.find(x => x.id === id); if (e) e.peeled = peeled; return; } const k = S.season.findIndex(x => x.id === id); if (k < 0) return; const e = S.season.splice(k, 1)[0]; if (e.gone) return; if (!done) return spoil(e, 'air'); S.plates.push([e, done]);
}
/** The numbers of a shape, as the worker wants them; null when they are not there. */
function numbers(g) { const A = {}, by = a => !a.normalized ? 1 : { Int8Array: 1 / 127, Uint8Array: 1 / 255, Int16Array: 1 / 32767, Uint16Array: 1 / 65535 }[a.array.constructor.name] ?? 1; for (const k in g.attributes) { const a = g.attributes[k], il = a.isInterleavedBufferAttribute, src = il ? a.data.array : a.array; if (!src?.length || a.isFloat16BufferAttribute) return null; A[k] = { a: src.slice(), n: a.itemSize, st: il ? a.data.stride : a.itemSize, of: il ? a.offset : 0, by: by(il ? { normalized: a.normalized, array: src } : a) }; } return A; }

/** The next in the queue: first its triangles are laid out, then it is caught as it is drawn, because right after its own order everything it needs is still in place. */
function next(px) {
  for (let i = 0, a = 2, n = isTouch ? 1 : 3; i < S.wait.length && (a || n); i++) { const e = S.wait[i], t = e.mat.map; if (e.gone) { S.wait.splice(i--, 1); continue; }
    if (e.m.geometry !== e.g) { S.wait.splice(i--, 1); S.cooked.get(e.g)?.delete(key(e.mat)); free(e); olvida(e.g); continue; }   // they have changed clothes while they waited: the new shape is asked for when it is seen
    if (!e.sent) { if (!a || espera(e.g) || !e.g.attributes.sombra && performance.now() - e.since < 8000 || t && !(t.version > 0 && t.image)) continue; a--; const L = levels(e.m); let b = 0; while (b < L.length - 1 && L[b + 1][2] * px < SLACK) b++; const ix = e.g.index.array, T = L.length ? L[b][1] / 3 | 0 : 0; if (!T || T > (isTouch ? 24000 : 40000) || L[b][0] + T * 3 > ix.length) { spoil(e, 'triangles ' + T + ' of ' + ix.length); i--; continue; }
      const A = numbers(e.g); if (!A) { spoil(e, 'numbers'); i--; continue; } olvida(e.g); e.sent = true; e.few = !!listas(e.g); e.T = T; e.so = e.g.attributes.sombra; e.soV = e.so?.version; e.kinds = Object.fromEntries(Object.entries(e.g.attributes).map(([k, a]) => [k, a.normalized])); hand({ id: e.id, job: { A, across: W / 3, I: ix.slice(L[b][0], L[b][0] + T * 3), more: L.slice(b + 1).map(l => [ix.slice(l[0], l[0] + l[1]), l[2]]) } }); continue; }
    if (!e.peeled || e.hooked || !n) continue; n--; e.hooked = true; const m = e.m, was = m.onAfterRender; let over = false; const off = () => { over = true; if (m.onAfterRender === look) m.onAfterRender = was; };   // two materials of one mesh may wait at the same time, one hook on top of the other: each only takes away its own
    const look = m.onAfterRender = function (r, sc, cam, g, mat, gr) { was.call(this, r, sc, cam, g, mat, gr); if (over) return off(); if (mat !== e.mat || g !== e.g || !cam.isPerspectiveCamera) return; off(); if (e.gone || !e.peeled) return; const t0 = performance.now(); let ok = false; try { ok = cook(r.getContext(), e); } catch (x) { console.warn('gentio:', g.name, x); } if (ok) S.wait.splice(S.wait.indexOf(e), 1); else spoil(e, 'shader'); e.peeled = null; const d = performance.now() - t0; mando.count.ms += d; mando.count.most = Math.max(mando.count.most ?? 0, d); };
    setTimeout(() => { if (!over && S.wait.includes(e)) { off(); e.hooked = false; } }, 1500); }   // it went out of the picture before it was drawn
}
function cook(gl, e) {
  const prog = gl.getParameter(gl.CURRENT_PROGRAM), u = gl.getUniformLocation(prog, 'uHorno'), ho = gl.getAttribLocation(prog, 'horno'), T = e.T, N = T * 3, rows = Math.ceil(T / (W / 3)), H = rows * 3; if (!u || ho < 0) return false;
  const G = k => gl.getParameter(k), was = { fb: G(gl.DRAW_FRAMEBUFFER_BINDING), rd: G(gl.READ_FRAMEBUFFER_BINDING), vao: G(gl.VERTEX_ARRAY_BINDING), vp: S.r.getCurrentViewport(new THREE.Vector4()).toArray(), ab: G(gl.ARRAY_BUFFER_BINDING) }, flags = [gl.CULL_FACE, gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE].filter(k => gl.isEnabled(k));
  if (!S.fbo || S.h < H) { if (S.fbo) { gl.deleteFramebuffer(S.fbo); gl.deleteRenderbuffer(S.rb); } S.h = Math.max(H, 256); S.fbo = gl.createFramebuffer(); S.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, S.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, S.h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, S.rb); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); S.vao ||= gl.createVertexArray(); gl.bindVertexArray(S.vao); const bufs = [], on = [], TYPE = { Float32Array: gl.FLOAT, Uint8Array: gl.UNSIGNED_BYTE, Int8Array: gl.BYTE, Uint16Array: gl.UNSIGNED_SHORT, Int16Array: gl.SHORT };
  for (const [k, data] of Object.entries(e.peeled)) { const loc = k === 'horno' ? ho : gl.getAttribLocation(prog, k), type = TYPE[data.constructor.name]; if (loc < 0 || !type) continue; const q = gl.createBuffer(); bufs.push(q); on.push(loc); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, data.length / N, type, e.kinds[k] === true, 0, 0); }
  for (const k of flags) gl.disable(k); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); for (let k = 0; k < 3; k++) { gl.viewport(0, k * rows, W, rows); gl.uniform4f(u, k + 1, 2 / W, 2 / rows, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, N, 3); } gl.uniform4f(u, 0, 0, 0, 0);
  const pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 4, gl.STREAM_READ); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); S.going.push({ e, pb, size: W * H * 4, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) });
  for (const l of on) gl.disableVertexAttribArray(l); for (const q of bufs) gl.deleteBuffer(q); gl.bindVertexArray(was.vao); gl.bindBuffer(gl.ARRAY_BUFFER, was.ab); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, was.fb); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was.rd); gl.viewport(...was.vp); for (const k of flags) gl.enable(k); return true;
}
/** What has come back from the card goes to the worker, and what comes from the worker into the pool, one a picture. */
function serve() {
  const gl = S.r.getContext(), G = S.going[0]; if (G && gl.getSyncParameter(G.sync, gl.SYNC_STATUS) === gl.SIGNALED) { S.going.shift(); gl.deleteSync(G.sync); if (!G.e.gone) { const px = new Uint8Array(G.size); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, G.pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); S.season.push(G.e); hand({ id: G.e.id, px }, [px.buffer]); } gl.deleteBuffer(G.pb); }
  const P = S.plates.shift(); if (!P || P[0].gone) return; const [e, { n, O, lists, errs }] = P, ni = lists.reduce((s, l) => s + l.length, 0), [v, i] = place(n, ni), W = gl.COPY_WRITE_BUFFER, I = new Uint32Array(ni); for (const k in PARTS) { gl.bindBuffer(W, S.bufs[k]); gl.bufferSubData(W, v * PARTS[k][1] * PARTS[k][2], O[k]); }
  let k = 0; const L = lists.map((l, q) => { const at = i + k; for (let x = 0; x < l.length; x++) I[k++] = v + l[x]; return [at, l.length, errs[q]]; }); gl.bindBuffer(W, S.bufs.index); gl.bufferSubData(W, i * 4, I); gl.bindBuffer(W, null); Object.assign(e, { v, nv: n, i, ni, lists: L, ready: true }); mando.count.cooked++; mando.count.vertices += n; mando.count.triangles += ni / 3;
}

// ------------------------------------------------------------------ every picture
/** Before the picture, once it is known who is in it (js/turnos.js): who goes with the rest. T: that one; r: the renderer. */
export function reune(list, T) {
  T.eng.gfx.light?.huellas.put(list, T.eng.player, T.eng.gfx.camera.position); const M = S.mesh; if (!M) return; S.turn++; S.rows.length = 0; S.dark = S.sum = S.sumDark = 0; if (S.going.length || S.plates.length) serve(); if (S.turn % 200 === 0) for (const [g, t] of HELD) if (performance.now() - t > 90000) olvida(g); const g = T.eng.gfx, cp = g.camera.matrixWorld.elements, H = g.composer.inputBuffer.height, sun = g.key.shadow.camera, st = g.key.target.position, far = sun.right * 1.5 + 3, light = [], shade = [], solo = [], IN = near(H), OUT = IN * GAP; S.solo = 0;
  if (mando.on) for (const a of list) { const h = a.char?.huesos; if (!h || a.hidden || !a.inView || !a.char.root.visible) { a.gente = false; continue; } const p = a.vis, d = Math.hypot(p.x - cp[12], p.y + a.height * 0.5 - cp[13], p.z - cp[14]), s = a.height * T.k / Math.max(d, 0.1), in2 = s < (a.gente ? OUT : IN) && !a.talk && a !== g.subject; a.gente = in2; if (!in2) { if (S.turn % 16 === 0 && S.wait.length < 24) for (const m of h.hung ? h.skins : []) { const mat = m.visible && m.skeleton.at >= 0 && solid(m); if (mat && !glows(mat) && !known(m, mat)) ask(m, mat); } if (mando.solo && Math.hypot(p.x - st.x, p.z - st.z) < far) alone(h, solo); continue; } if (light.length + shade.length > ROWS - 12) continue; const px = s * H / a.height, dark = Math.hypot(p.x - st.x, p.z - st.z) < far;
    for (const m of h.hung ? h.skins : []) { if (!m.visible || !(m.skeleton.at >= 0)) continue; if (m.name === 'pestana' && !mando.lashes) { m.visible = false; S.off.push(m); continue; }   /* eyelashes a tenth of a point wide: they are see-through, so they stayed behind, an order for each person up to seventy metres away */ const mat = solid(m); if (!mat || glows(mat)) continue; const e = known(m, mat); if (!e) { ask(m, mat, true); continue; } if (!e.ready) { if (!e.bad && !e.hooked && e.m !== m && e.g === m.geometry) { e.m = m; e.mat = mat; } continue; }   /* whoever asked first may have gone home: it is cooked on somebody who is in the picture */ if (e.g.attributes.sombra !== e.so || e.so && e.so.version !== e.soV) { free(e); S.cooked.get(m.geometry).delete(key(mat)); continue; }
      let k = 0; if (e.few && h.trazo) { const far = trazo(h, m); while (k < e.lists.length - 1 && e.lists[k + 1][2] <= far) k++; } else while (k < e.lists.length - 1 && e.lists[k + 1][2] * px < SLACK) k++; const row = { h, m, l: e.lists[k] }; (dark && m.castShadow ? shade : light).push(row); m.visible = false; S.off.push(m); } }
  if (mando.on && mando.solo) { const c = T.eng.player?.char; if (c?.huesos && c.root.visible) alone(c.huesos, solo); }
  while (solo.length + light.length + shade.length > ROWS) { const o = solo.pop(); if (!o) break; o.m.castShadow = true; }
  S.solo = solo.length; for (const L of [solo, shade, light]) for (const o of L) S.rows.push(o); S.dark = S.solo + shade.length; S.rows.forEach(({ l }, i) => { if (i < S.dark) { S.shadows.at[i] = l[0] * 4; S.shadows.count[i] = l[1]; S.sumDark += l[1]; } const k = i - S.solo; if (k >= 0) { S.list.at[k] = l[0] * 4; S.list.count[k] = l[1]; S.sum += l[1]; } }); M.visible = S.rows.length > 0; M.castShadow = S.dark > 0; if (S.wait.length) next(IN * H / 1.7);
}
/** Whoever is near is drawn on their own, but their shadow, which has no colours, can go with those of the rest: what is cooked has the same corners and the same lists as what they wear. */
function alone(h, solo) {
  for (const m of h.hung ? h.skins : []) { const mat = m.material; if (!m.visible || !m.castShadow || !(m.skeleton.at >= 0) || Array.isArray(mat) || mat.transparent || mat.alphaTest || mat.alphaMap || m.customDepthMaterial) continue; const e = known(m, mat); if (!e?.ready || e.g.attributes.sombra !== e.so || e.so && e.so.version !== e.soV) continue;
    let k = 0; const far = e.few && h.trazo ? Math.max(trazo(h, m), 0.018) : 2.5 / 200; while (k < e.lists.length - 1 && e.lists[k + 1][2] <= far) k++; solo.push({ h, m, l: e.lists[k] }); m.castShadow = false; S.still.push(m); }   // the list that js/lejos.js takes for a shadow, or js/pocos.js on the lowest setting
}
const reves = m => { const q = Array.isArray(m) ? m.find(x => !x.transparent) : m; return (q.shadowSide ?? (q.side === THREE.FrontSide ? THREE.BackSide : q.side)) === THREE.BackSide ? 1 : 0; };
/** Where each of them stands and where their bones begin, on the sheet of everybody's bones, once those are known (js/pliego.js). */
function fill() { if (!S.rows.length) return; const D = S.table.boneMatrices; S.rows.forEach(({ h, m }, i) => { const o = i * 16; D.set(m.bindMode === 'detached' ? h.body.matrixWorld.elements : S.one, o); D[o + 3] = m.skeleton.at; D[o + 7] = reves(m.material); }); PLIEGO.moved(S.table); S.uPliego.value = S.table.boneTexture; S.uMesaS.value = S.table.at; S.uMesa.value = S.table.at + S.solo * 4; }
/** The picture is done: everybody is as they were. */
export function suelta() { if (!S.mesh) return; for (const m of S.off) m.visible = true; for (const m of S.still) m.castShadow = true; S.off.length = S.still.length = 0; S.mesh.visible = false; }
export const prueba = S;   // for tests
