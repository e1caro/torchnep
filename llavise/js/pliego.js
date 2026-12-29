// One sheet for the bones of everybody. three.js keeps a little picture of numbers for each skeleton, and a dressed person has from three to six of them (body, garment, what they carry, each piece of hair):
// in a square with twenty people a hundred pictures were sent to the graphics card at every frame, and changed again before every order to draw.
// Here they are stretches of one sheet, worked out together before the first thing is drawn, sent in one go, and never changed over while the frame lasts. Where the stretch of a figure begins travels in a place of
// bindMatrixInverse that is always nought and that no shader looks at (the fourth number of the first column).
import * as THREE from 'three';

const PLACE = 'bindMatrixInverse[ 0 ][ 3 ]';
{ const C = THREE.ShaderChunk, sub = (k, a, b) => { if (C[k].includes(a)) C[k] = C[k].replace(a, b); }; sub('skinning_pars_vertex', 'int j = int( i ) * 4;', `int j = int( i ) * 4 + int( ${PLACE} + 0.5 );`);
  sub('skinning_pars_vertex', 'mat4 getBoneMatrix(', 'mat4 unbind() { mat4 m = bindMatrixInverse; m[ 0 ][ 3 ] = 0.0; return m; }\n\tmat4 getBoneMatrix('); sub('skinnormal_vertex', 'skinMatrix = bindMatrixInverse *', 'skinMatrix = unbind() *'); sub('skinning_vertex', '( bindMatrixInverse *', '( unbind() *'); }   // the shine of hair does look at the whole matrix
const OFF = /[?&]pliego=0/.test(location.search) || !(THREE.ShaderChunk.skinning_pars_vertex.includes(PLACE) && THREE.ShaderChunk.skinnormal_vertex.includes('unbind()') && THREE.ShaderChunk.skinning_vertex.includes('unbind()')), W = 256, MOST = 2048;   // points across: 64 bones to a line; lines at most

const S = { tex: null, data: null, lines: 0, free: [], on: new Set(), turn: 0, open: false, lo: Infinity, hi: -1, list: [], short: [], sent: 0 };
const sheet = (data, lines) => { const t = new THREE.DataTexture(data, W, lines, THREE.RGBAFormat, THREE.FloatType); t.name = 'pliego'; t.needsUpdate = true; return t; };
function room(n) { for (const f of S.free) if (f[1] >= n) { const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) S.free.splice(S.free.indexOf(f), 1); return at; } return -1; }
function give(at, n) { S.free.push([at, n]); S.free.sort((a, b) => a[0] - b[0]); for (let i = 1; i < S.free.length;) { const p = S.free[i - 1], q = S.free[i]; if (p[0] + p[1] === q[0]) { p[1] += q[1]; S.free.splice(i, 1); } else i++; } }
function grow(n) {
  const old = S.lines, lines = Math.min(MOST, Math.max(old * 2, 32, old + Math.ceil(n * 4 / W) + 1)); if (lines === old) return false; const data = new Float32Array(W * lines * 4); if (S.data) data.set(S.data); S.data = data; S.lines = lines; give(old * W / 4, (lines - old) * W / 4);
  S.tex?.dispose(); S.tex = sheet(data, lines); for (const sk of S.on) { sk.boneMatrices = data.subarray(sk.at * 4, sk.at * 4 + sk.bones.length * 16); sk.boneTexture = S.tex; } return true;
}

/** The skeleton gets a stretch of the sheet. sk.at: where it begins, in points. */
export function seat(sk) {
  if (OFF || S.on.has(sk)) return; const n = sk.bones.length; let at = room(n); while (at < 0) { if (!grow(n)) return; at = room(n); } const was = sk.boneMatrices, M = S.data.subarray(at * 16, (at + n) * 16); if (was) M.set(was.subarray(0, n * 16)); sk.boneTexture?.dispose(); sk.boneMatrices = M; sk.boneTexture = S.tex; sk.at = at * 4; S.on.add(sk); moved(sk);
  sk.dispose = function () { if (!S.on.delete(sk)) { this.boneTexture?.dispose(); this.boneTexture = null; return; } sk.boneMatrices = sk.boneMatrices.slice(); sk.boneTexture = null; sk.at = 0; give(at, n); };   // drawn once more after that, it gets a picture of its own from three.js
}
/** The matrices of this skeleton are new. */
export function moved(sk) { if (!S.on.has(sk)) { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; return; } if (!S.open) { S.tex.needsUpdate = true; return; } const a = sk.at / W | 0, b = (sk.at + sk.bones.length * 4 - 1) / W | 0; if (a < S.lo) S.lo = a; if (b > S.hi) S.hi = b; }
/** A figure that will be drawn (js/huesos.js tells it when three.js visits the place). */
export function visit(h) { if (!h.listed) { h.listed = true; S.list.push(h); } }
/** Has this one been worked out for the present frame? */
export const done = k => S.open && k.turn === S.turn;

/** What else has something to write on the sheet, once all the bones are known (js/gentio.js). */
export const luego = [];
/** Before a frame, with everything in its place: the bones of all who are there, in one go. */
export function send(r) {
  if (!(S.turn % 40)) turn++; S.turn++; S.open = true; S.lo = Infinity; S.hi = -1; for (const h of S.list) { h.listed = false; for (const k of h.sks) { k.sk.update(); k.turn = S.turn; } h.brief(); } [S.list, S.short] = [S.short, S.list]; S.list.length = 0; for (const f of luego) f(); if (S.hi < 0 || !S.tex) return;
  const p = r.properties.get(S.tex), T = S.tex; if (!p.__webglTexture || p.__version !== T.version) { T.needsUpdate = true; return; }   // the first time three.js makes it
  const gl = r.getContext(), n = S.hi - S.lo + 1; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, S.lo, W, n, gl.RGBA, gl.FLOAT, S.data, S.lo * W * 4); S.sent = n;
}
/** The frame is over: whoever is drawn outside one is worked out when three.js asks. */
export const close = () => { S.open = false; for (const h of S.short) h.full(); S.short.length = 0; };
export const prueba = S;   // for tests
export const estado = () => ({ lines: S.lines, skeletons: S.on.size, sent: S.sent, free: S.free.reduce((a, f) => a + f[1], 0) });

// ------------------------------------------------------------------ the order in which people are drawn
let turn = 0;
/** three.js goes by the number of the material, and with forty materials of ten shaders it changed shader at nearly every order, with all the lights to send again. People go first (what is behind them is then not coloured), and by shader; the rest stays as it was, because where two stones lie in one plane the order says which is seen (all = true: tests). */
export function orden(r, all = false) {
  const P = r.properties, of = m => { if (m._vez !== turn) { m._vez = turn; m._prog = P.get(m).currentProgram?.id ?? 0; } return m._prog; };
  return (a, b) => { if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder; const s = a.object.isSkinnedMesh === true, t = b.object.isSkinnedMesh === true; if (s !== t) return s ? -1 : 1;
    if (s || all) { const p = of(a.material) - of(b.material); if (p) return p; } return a.material.id - b.material.id || a.z - b.z || a.id - b.id; };
}
