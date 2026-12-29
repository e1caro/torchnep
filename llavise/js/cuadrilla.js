// The orders of the stones, one behind another, without three.js in between.
// With the batches (js/lote.js) a street is a hundred orders, one a material; for each of them three.js goes again through all that a shader is told: seven lamps, the fog, the sun, the camera, sixty things,
// and nearly all are what they were in the order before. Here the first material of each shader goes through three.js as always; those that come after it with the same shader are told only what
// tells them apart (a colour, a few numbers, their pictures), and are drawn. The order in which they are drawn, and what is seen, are the same. Whatever is not as expected goes through three.js. ?cuadrilla=0 turns it off.
// The same for everything else that has a shader somebody has used before in this picture (a jacket after another jacket), with its place and its bones: see quick().
import * as THREE from 'three';

const STD = THREE.ShaderLib.physical.uniforms, BASE = THREE.Material.prototype, _c = new THREE.Color();
/** What belongs to the place and not to the material: the first one has said it already. */
const PLACE = new Set([...Object.keys(THREE.UniformsLib.lights), ...Object.keys(THREE.UniformsLib.fog), 'envMap', 'envMapRotation', 'envMapIntensity', 'flipEnvMap', 'reflectivity', 'ior', 'refractionRatio', 'receiveShadow']);
/** What three.js takes from a material, and how. */
const FROM = { diffuse: m => m.color, emissive: m => _c.copy(m.emissive).multiplyScalar(m.emissiveIntensity), normalScale: m => m.normalScale }; for (const k of ['opacity', 'roughness', 'metalness', 'aoMapIntensity', 'alphaTest', 'bumpScale']) FROM[k] = m => m[k];
const ALWAYS = new Set([...Object.keys(FROM), 'map', 'mapTransform']), MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];
for (const k of MAPS) { FROM[k] = m => m[k]; FROM[k + 'Transform'] = m => { const t = m[k], o = t.offset, q = t.repeat; if (t.matrixAutoUpdate && (t._ox !== o.x || t._oy !== o.y || t._rx !== q.x || t._ry !== q.y || t._ro !== t.rotation)) { t._ox = o.x; t._oy = o.y; t._rx = q.x; t._ry = q.y; t._ro = t.rotation; t.updateMatrix(); } return t.matrix; }; }
const WHERE = { 35678: 3553, 35682: 3553, 36298: 3553, 36306: 3553, 35680: 34067, 35679: 32879, 36289: 35866 };   // kind of sampler: kind of texture
const alike = (a, b) => a === b || !!a && !!b && (typeof a.equals === 'function' ? a.equals(b) : typeof a.length === 'number' && a.length === b.length && Array.prototype.every.call(a, (x, i) => x === b[i]));
const copy = v => v?.isMatrix3 ? v.clone() : v;

/** What tells apart the materials of each shader. One for all the places: the materials go from one to the next. */
const TABLES = new WeakMap();

export class Cuadrilla {
  /** draw(list): sends the pieces of a list; order(list): from now on what three.js draws is this list (js/lote.js). */
  constructor(r, draw, order) {
    Object.assign(this, { r, P: r.properties, draw, order, on: !/[?&]cuadrilla=0/.test(location.search), led: new Map(), seen: new Set(), fast: 0, slow: 0, dirty: false, va: null, last: null, at: null }); const gl = this.gl = r.getContext(), me = this; this.units = gl.TEXTURE0;
    if (!gl.__va) { const f = gl.bindVertexArray; gl.__va = [null, 0]; gl.bindVertexArray = function (v) { gl.__va[0] = v; f.call(gl, v); }; }
    const was = r.renderBufferDirect.__three ?? r.renderBufferDirect; this.three = was; r.renderBufferDirect = function (cam, scene, geo, mat, o, group) { if (!me.on || !me.quick(cam, geo, mat, o, group)) me.long(cam, scene, geo, mat, o, group); }; r.renderBufferDirect.__three = was;
  }
  /** Through three.js, which has to find things as it left them; and what there is to know for those that come behind is written down. */
  long(cam, scene, geo, mat, o, group) {
    const { r, gl, P } = this; if (this.dirty) { this.dirty = false; if (gl.__va[0] !== this.va) gl.bindVertexArray(this.va); if (mat === this.last) r.state.useProgram(null); }
    const put = geo.morphAttributes.position && !geo._mt ? peek(geo, P.get(mat).currentProgram) : null; this.three.call(r, cam, scene, geo, mat, o, group); put?.(); this.va = gl.__va[0]; this.last = mat; this.slow++; this.at = null; if (!this.on || mat.isMeshStandardMaterial !== true) return;
    const p = P.get(mat), g = p.currentProgram; if (!g) return; if (!this.know(mat._cuad ??= new Ficha(mat, false), p, g)) { this.led.delete(g.id); return; }   /* it has said things to the shader that the others would not take back */ this.at = g; const e = this.led.get(g.id); if (e) { e.f = r.info.render.frame; e.cam = cam; e.p = p; } else this.led.set(g.id, { f: r.info.render.frame, cam, p });
    if (!geo.index) return; let V = geo._va; if (!V) { V = geo._va = { by: new Map(), at: null, keys: null, index: null }; geo.addEventListener('dispose', () => { V.by.clear(); V.at = null; geo._mt = undefined; }); } if (!kept(V, geo)) { V.by.clear(); V.at = geo.attributes; V.keys = Object.keys(V.at); V.has = V.keys.map(k => V.at[k]); V.index = geo.index; V.iv = geo.index.version; V.alphas = V.at.color?.itemSize === 4; V.no = !!V.at.tangent || !!geo.morphAttributes.normal || !!geo.morphAttributes.color; V.nm = geo.morphAttributes.position?.length ?? 0; } V.by.set(g.id, this.va); V.type = gl.__tipo; V.bytes = V.type === gl.UNSIGNED_INT ? 4 : V.type === gl.UNSIGNED_SHORT ? 2 : 1;
  }
  /** Whether everything that this needs has been said in this picture, but for what is its own. Then it is said, and drawn. L: a list in place of what the shape says. */
  quick(cam, geo, mat, o, group, L = null) {
    const k = mat._cuad, V = geo._va; if (k === undefined || V === undefined || V.no || o.isInstancedMesh || o.isBatchedMesh) return false; const { r, P, gl } = this, p = P.get(mat), g = p.currentProgram; if (!g || mat.version !== p.__version) return false; const e = this.led.get(g.id); if (e === undefined || e.f !== r.info.render.frame || e.cam !== cam || (o.isSkinnedMesh === true) !== (p.skinning === true) || p.morphTargetsCount !== V.nm || (mat.vertexColors === true && V.alphas) !== p.vertexAlphas) return false;
    const va = V.by.get(g.id); if (va === undefined || !kept(V, geo) || !same(p, e.p) || !this.know(k, p, g) || !this.ready(k) || this.at !== g && !this.hang(k, false)) return false; const all = k.T.all, bones = o.isSkinnedMesh ? o.skeleton.boneTexture : null; let bt = null; if (bones) { const b = P.get(bones), s = all.get('boneTexture'); if (b.__webglTexture === undefined || bones.version > 0 && b.__version !== bones.version || !s || s.cache[0] === undefined) return false; bt = b.__webglTexture; }
    let mt = null; if (V.nm) { const M = geo._mt, F = o.morphTargetInfluences, s = all.get('morphTargetsTexture'); if (!M || !F || F.length !== V.nm || o.morphTexture || !s || s.cache[0] === undefined || (mt = P.get(M.tex).__webglTexture) === undefined) return false; }
    this.dirty = true; if (this.at !== g) { r.state.useProgram(g.program); this.hang(k, true); this.at = g; } if (gl.__va[0] !== va) gl.bindVertexArray(va); r.state.setMaterial(mat, o.matrixWorld.determinant() < 0); this.tell(k, o);
    put(gl, all, 'modelViewMatrix', o.modelViewMatrix); put(gl, all, 'normalMatrix', o.normalMatrix); put(gl, all, 'modelMatrix', o.matrixWorld); if (bt) { put(gl, all, 'bindMatrix', o.bindMatrix); put(gl, all, 'bindMatrixInverse', o.bindMatrixInverse); r.state.bindTexture(gl.TEXTURE_2D, bt, this.units + all.get('boneTexture').cache[0]); }
    if (mt) { const F = o.morphTargetInfluences; let sum = 0; for (let i = 0; i < F.length; i++) sum += F[i]; put(gl, all, 'morphTargetBaseInfluence', geo.morphTargetsRelative ? 1 : 1 - sum); put(gl, all, 'morphTargetInfluences', F); put(gl, all, 'morphTargetsTextureSize', geo._mt.size); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, mt, this.units + all.get('morphTargetsTexture').cache[0]); }
    this.fast++; if (L) { this.draw(L); return true; } const d = geo.drawRange; let a = d.start, b = d.start + d.count; if (group) { a = Math.max(a, group.start); b = Math.min(b, group.start + group.count); } a = Math.max(a, 0); b = Math.min(b, geo.index.count); if (b < a || b === Infinity) return true; const i = r.info.render; i.calls++; i.triangles += (b - a) / 3; gl.drawElements(gl.TRIANGLES, b - a, V.type, a * V.bytes); return true;
  }

  /** Before the picture: L are the orders of the stones, as three.js will draw them. Those that can go behind another are hidden from it. */
  arrange(L) {
    const { P, seen } = this; seen.clear(); let boss = null;
    for (const m of L) { m.tail = null; m.mesh.visible = true; if (!this.on) continue; const p = P.get(m.mat), g = p.currentProgram, k = g && g.id * 2 + m.col; if (boss && g && seen.has(k) && m.mat.onBeforeRender === BASE.onBeforeRender) { (boss.tail ??= []).push(m); m.mesh.visible = false; continue; } if (g) seen.add(k); boss = m; }
  }
  /** three.js has just drawn the order m, with its material or with another put in its place; now those that go behind it. */
  after(m, scene, cam, mat) {
    const L = m.tail; if (!L) return; const a = m.mesh; for (const f of L) { const o = f.mesh, M = mat === m.mat ? f.mat : mat; o.modelViewMatrix.copy(a.modelViewMatrix); o.normalMatrix.copy(a.normalMatrix); if (this.quick(cam, o.geometry, M, o, null, f.list)) continue; M.onBeforeRender(this.r, scene, cam, o.geometry, o, null); this.order(f.list); this.long(cam, scene, o.geometry, M, o, null); this.order(null); }
  }

  /** Whether it is known what tells this one apart from the others of its shader. */
  know(k, p, g) {
    const t = k.mat; if (!k.plain) return false; if (k.prog !== g || k.unis !== p.uniforms) this.learn(k, p, g); if (!k.ok) return false;
    const T = k.T, S = k.slots; for (let i = 0; i < MAPS.length; i++) if (t[MAPS[i]] !== S[i]) { S[i] = t[MAPS[i]]; if (!S[i]) return k.ok = false; for (const id of [MAPS[i], MAPS[i] + 'Transform']) if (T.all.has(id) && !T.ids.has(id)) { T.ids.add(id); T.ver++; } }
    if (k.ver !== T.ver) { k.ver = T.ver; if (T.made !== T.ver) { T.made = T.ver; T.list = [...T.ids].map(id => { const s = T.all.get(id); return { s, id, f: id in STD ? FROM[id] : null, tex: s.size === undefined ? WHERE[s.type] ?? 0 : 0 }; }); T.rest = [...T.all.values()].filter(s => WHERE[s.type] && !T.ids.has(s.id) && s.id !== 'boneTexture' && s.id !== 'morphTargetsTexture'); } k.src = T.list.map(q => q.f ? null : k.unis[q.id]); } return true;
  }
  learn(k, p, g) {
    const t = k.mat, U = p.uniforms; k.prog = g; k.unis = U; k.ok = true; k.ver = -1; k.slots = MAPS.map(m => t[m]); let T = TABLES.get(g); if (!T) { T = { ids: new Set(), all: new Map(g.getUniforms().seq.map(s => [s.id, s])), U, base: {}, ver: 0, made: -1, list: [] }; TABLES.set(g, T); } k.T = T;
    for (const [id, s] of T.all) { if (PLACE.has(id)) continue; const u = U[id]; if (u === undefined) continue; const add = () => { if (!T.ids.has(id)) { T.ids.add(id); T.ver++; } };
      if (id in STD) { const f = FROM[id]; if (!f) { if (!alike(u.value, T.U[id]?.value)) return this.no(k, id); continue; } const m = id.replace('Transform', ''); if (MAPS.includes(m) && !t[m]) return this.no(k, id); const v = f(t); if (!(id in T.base)) T.base[id] = copy(v); if (ALWAYS.has(id) || !alike(v, T.base[id])) add(); continue; }
      if (k.stone && u === T.U[id]) continue; if (s.size !== undefined && WHERE[s.type] || s.seq) { if (u === T.U[id]) continue; return this.no(k, id); } add(); }   // the stones have nobody who changes what they share from one to the next; a face has (js/rostro.js)
  }
  no(k, id) { k.why = id; return k.ok = false; }
  /** Its pictures are in the card. */
  ready(k) { const L = k.T.list; for (let i = 0; i < L.length; i++) { const q = L[i]; if (!q.tex) continue; const t = q.f ? q.f(k.mat) : k.src[i].value; if (q.s.cache[0] === undefined || !here(this.P, t)) return false; } return true; }
  /** The pictures that all of them share hang from the card's hooks, not from the shader: another shader in between has hung its own there. do: hang them; otherwise only whether it can be done. */
  hang(k, now) {
    const { r, P } = this, U = k.unis; for (const s of k.T.rest) { const v = U[s.id]?.value; if (v === undefined) return false; const n = s.size === undefined ? 1 : v?.length ?? 0; for (let i = 0; i < n; i++) { const t = s.size === undefined ? v : v[i], unit = s.cache[i]; if (now) { r.state.bindTexture(WHERE[s.type], P.get(t).__webglTexture, this.units + unit); continue; } if (unit === undefined || !here(P, t)) return false; } } return true;
  }
  tell(k, o) { const { gl, r, P } = this, L = k.T.list, S = k.src, st = r.state, t = k.mat; for (let i = 0; i < L.length; i++) { const q = L[i], v = q.f ? q.f(t) : S[i].value; if (q.tex) st.bindTexture(q.tex, P.get(v).__webglTexture, this.units + q.s.cache[0]); else q.s.setValue(gl, v); } const s = k.T.all.get('receiveShadow'); if (s) s.setValue(gl, o.receiveShadow); }
}
/** What is known of a material. stone: it belongs to js/lote.js. */
export class Ficha { constructor(t, stone) { Object.assign(this, { mat: t, stone, prog: null, unis: null, T: null, ok: false, ver: -1, slots: null, src: null }); this.plain = t.isMeshStandardMaterial === true && !t.transparent && t.side !== THREE.BackSide && !t.wireframe && !t.envMap && !t.lightMap && !t.displacementMap && !t.clippingPlanes; } }
/** The sheet with the expressions of a head: three.js keeps it to itself, so it is taken down as it goes by. */
function peek(geo, g) { const m = g?.getUniforms().map, t = m?.morphTargetsTexture, z = m?.morphTargetsTextureSize; if (!t || !z) return null; const a = t.setValue, b = z.setValue, M = {}; t.setValue = function (gl, v, x) { M.tex = v; a.call(this, gl, v, x); }; z.setValue = function (gl, v) { M.size = v; b.call(this, gl, v); }; return () => { t.setValue = a; z.setValue = b; if (M.tex) geo._mt = M; }; }
/** A picture that is in the card, as it is now. */
const here = (P, t) => { if (!t || t.isVideoTexture || t.isExternalTexture) return false; const w = P.get(t); return w.__webglTexture !== undefined && !(t.version > 0 && t.isRenderTargetTexture === false && w.__version !== t.version); };
const put = (gl, all, id, v) => { const s = all.get(id); if (s !== undefined) s.setValue(gl, v); };
/** The shape is made of the same pieces of memory as when its list of them was written down. */
const kept = (V, geo) => { const A = geo.attributes; if (V.at === null || V.index !== geo.index || V.iv !== geo.index.version) return false; const K = V.keys, H = V.has; for (let i = 0; i < K.length; i++) if (A[K[i]] !== H[i]) return false; return true; };
const same = (a, b) => a === b || a.lightsStateVersion === b.lightsStateVersion && a.outputColorSpace === b.outputColorSpace && a.envMap === b.envMap && a.fog === b.fog && a.toneMapping === b.toneMapping && a.numClippingPlanes === b.numClippingPlanes;
