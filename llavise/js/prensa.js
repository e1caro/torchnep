// The press: pictures that no file brings ready (painted signs, dishes, people's cloth, their relief and shine, what a canvas draws) squeezed on the graphics card itself, to a quarter of the memory, on a phone.
// A shader works out the blocks (ASTC, 16 bytes for 4 x 4 points), they go from the card to the card through a buffer, and the texture that three.js made is the same one with less in it. Nothing is read back.
// First it only tries: lettering cut out in the air (gold, its shadow and nothing at all in one block) would come out with frayed edges, and a picture where that happens in more than a twentieth of what is seen is left as it was, and a relief at one in seventy.
// So is what is drawn again and again (a clock, a screen), after the second time. ?prensa=0 turns it off.
import { params } from './core.js';

const VERT = `#version 300 es
void main() { gl_Position = vec4( gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0 ); }`;
// lado.z says which of its sizes; -1 is only the trial: x, something is seen in this block, y, and it would be spoilt. recta: 1 for relief and shine, that are numbers and not colours.
// One line through the 16 colours: its direction by their spread, its ends twice corrected by least squares. Solid blocks get 8 steps along it, those with holes 4 and the alpha.
const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D foto; uniform ivec3 lado; uniform int recta; out uvec4 bloque; vec4 c[16]; float w[16];
vec3 tinta( vec3 l ) { return recta > 0 ? l * 255.0 : mix( 12.92 * l, 1.055 * pow( max( l, vec3( 1e-6 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, l ) ) * 255.0; }
float reparte( vec4 a, vec4 b, float n ) {
  vec4 d = b - a; float dd = dot( d, d ), e = 0.0; for ( int i = 0; i < 16; i ++ ) { float t = dd > 0.0 ? clamp( dot( c[ i ] - a, d ) / dd, 0.0, 1.0 ) : 0.0; w[ i ] = floor( t * n + 0.5 ); vec4 r = c[ i ] - a - d * w[ i ] / n; e += dot( r, r ); } return e;
}
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy ) * 4; vec4 m = vec4( 0.0 ); float lo = 255.0;
  for ( int i = 0; i < 16; i ++ ) { vec4 p = texelFetch( foto, min( at + ivec2( i & 3, i >> 2 ), lado.xy - 1 ), max( lado.z, 0 ) ); c[ i ] = vec4( tinta( p.rgb ), p.a * 255.0 ); lo = min( lo, c[ i ].a ); m += c[ i ]; } m /= 16.0;
  bool hole = lo < 253.5; if ( ! hole ) { for ( int i = 0; i < 16; i ++ ) c[ i ].a = 255.0; m.a = 255.0; } float n = hole ? 3.0 : 7.0;
  if ( hole && m.a > 0.5 ) { vec3 s = vec3( 0.0 ); for ( int i = 0; i < 16; i ++ ) s += c[ i ].rgb * c[ i ].a; s /= m.a * 16.0; m.rgb = vec3( 0.0 ); for ( int i = 0; i < 16; i ++ ) { c[ i ].rgb = mix( s, c[ i ].rgb, c[ i ].a / 255.0 ); m.rgb += c[ i ].rgb / 16.0; } }      // what lies behind a hole is nobody's colour
  mat4 S = mat4( 0.0 ); for ( int i = 0; i < 16; i ++ ) { vec4 d = c[ i ] - m; S += outerProduct( d, d ); }
  vec4 v = S[ 0 ]; for ( int k = 1; k < 4; k ++ ) if ( dot( S[ k ], S[ k ] ) > dot( v, v ) ) v = S[ k ]; for ( int k = 0; k < 6; k ++ ) { float l = max( max( abs( v.x ), abs( v.y ) ), max( abs( v.z ), abs( v.w ) ) ); if ( l < 1e-4 ) break; v = S * ( v / l ); } v = dot( v, v ) > 1e-8 ? normalize( v ) : vec4( 0.0 );
  float t0 = 1e9, t1 = -1e9; for ( int i = 0; i < 16; i ++ ) { float t = dot( c[ i ] - m, v ); t0 = min( t0, t ); t1 = max( t1, t ); }
  vec4 a = floor( clamp( m + v * t0, 0.0, 255.0 ) + 0.5 ), b = floor( clamp( m + v * t1, 0.0, 255.0 ) + 0.5 ); float e = reparte( a, b, n );
  for ( int k = 0; k < 2; k ++ ) {
    float aa = 0.0, ab = 0.0, bb = 0.0; vec4 xa = vec4( 0.0 ), xb = vec4( 0.0 ); for ( int i = 0; i < 16; i ++ ) { float q = w[ i ] / n, p = 1.0 - q; aa += p * p; ab += p * q; bb += q * q; xa += p * c[ i ]; xb += q * c[ i ]; } float det = aa * bb - ab * ab; if ( abs( det ) < 1e-3 ) break;
    vec4 a2 = floor( clamp( ( xa * bb - xb * ab ) / det, 0.0, 255.0 ) + 0.5 ), b2 = floor( clamp( ( xb * aa - xa * ab ) / det, 0.0, 255.0 ) + 0.5 ); float e2 = reparte( a2, b2, n ); if ( e2 < e ) { a = a2; b = b2; e = e2; } else { reparte( a, b, n ); break; }
  }
  if ( lado.z < 0 ) { bloque = uvec4( recta > 0 || m.a > 0.5 ? 1u : 0u, ( recta > 0 ? hole || e > 4096.0 : hole && e > 9216.0 ) ? 1u : 0u, 0u, 0u ); return; }      // colours: 24 of 255 from what they should be, on average; relief and shine: 16, and what they keep behind the picture (alpha) is not to be touched
  if ( dot( b.rgb, vec3( 1.0 ) ) < dot( a.rgb, vec3( 1.0 ) ) ) { vec4 x = a; a = b; b = x; for ( int i = 0; i < 16; i ++ ) w[ i ] = n - w[ i ]; }      // the brighter end goes second, or the card reads it in another way
  uvec4 A = uvec4( a ), B = uvec4( b ), o = uvec4( hole ? 0x18042u : 0x10053u, 0u, 0u, 0u ); o.x |= A.r << 17 | B.r << 25; o.y = B.r >> 7 | A.g << 1 | B.g << 9 | A.b << 17 | B.b << 25; o.z = B.b >> 7; if ( hole ) o.z |= A.a << 1 | B.a << 9;
  for ( int i = 0; i < 16; i ++ ) { uint q = uint( w[ i ] ); if ( hole ) { o.w |= ( ( q & 1u ) << 1 | q >> 1 ) << ( 30 - 2 * i ); continue; } q = ( q & 1u ) << 2 | ( q & 2u ) | q >> 2; int p = 125 - 3 * i; if ( p >= 96 ) o.w |= q << ( p - 96 ); else { o.z |= q << ( p - 64 ); if ( p > 93 ) o.w |= q >> ( 96 - p ); } }
  bloque = o;
}`;
/** For looking at: how many, how many it left as they were, megabytes before and after, and its shader's words for tests. */
export const PRENSA = { on: false, n: 0, kept: 0, before: 0, after: 0, ms: 0, FRAG, VERT };

/** Puts the press at the door of the card. can: whether it reads ASTC (js/astc.js). */
export function prensa(R, can) {
  if (!can || params.get('prensa') === '0') return; const gl = R.getContext(), T2 = gl.TEXTURE_2D, SRGB = gl.SRGB8_ALPHA8, LINE = gl.RGBA8, D = new WeakMap(), Q = [], TRIED = [], GOOD = []; let kit = null, due = 0;   // to try, waiting for the card's answer, to squeeze
  const own = n => { const f = gl[n]; return (...a) => f.apply(gl, a); }, storage = own('texStorage2D'), sub = own('texSubImage2D'), mips = own('generateMipmap'), drop = own('deleteTexture'), here = () => gl.getParameter(gl.TEXTURE_BINDING_2D);
  const plain = e => gl.texImage2D(T2, 0, e.lin ? LINE : SRGB, e.w, e.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const make = () => {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'no program');
    return { p, lado: gl.getUniformLocation(p, 'lado'), recta: gl.getUniformLocation(p, 'recta'), foto: gl.getUniformLocation(p, 'foto'), va: gl.createVertexArray(), fb: gl.createFramebuffer(), pb: gl.createBuffer(), out: null, W: 0, H: 0 };
  };
  const ready = () => { for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c); gl.colorMask(true, true, true, true); gl.useProgram(kit.p); gl.uniform1i(kit.foto, 0); gl.bindVertexArray(kit.va); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, kit.fb); };
  const room4 = (W, H) => { if (kit.W >= W && kit.H >= H) return; if (kit.out) drop(kit.out); kit.W = Math.max(kit.W, W); kit.H = Math.max(kit.H, H); kit.out = gl.createTexture(); gl.bindTexture(T2, kit.out); storage(T2, 1, gl.RGBA32UI, kit.W, kit.H); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, kit.out, 0); };
  const attempt = (tex, e) => { const W = e.w + 3 >> 2, H = e.h + 3 >> 2, buf = gl.createBuffer(); room4(W, H); gl.bindTexture(T2, tex); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 16, gl.STREAM_READ); gl.viewport(0, 0, W, H); gl.uniform3i(kit.lado, e.w, e.h, -1); gl.uniform1i(kit.recta, +!!e.lin); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, W, H, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); e.old = false; return [tex, e, buf, W * H * 4]; };
  const fine = ([, e, buf, n]) => { const u = new Uint32Array(n); gl.bindBuffer(gl.COPY_READ_BUFFER, buf); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, u); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.deleteBuffer(buf); let seen = 0, bad = 0; for (let i = 0; i < n; i += 4) { seen += u[i]; bad += u[i + 1]; } return bad <= seen * (e.lin ? 0.015 : 0.05); };
  const squeeze = (tex, e) => {
    const L = []; let by = 0; for (let i = 0; i < e.n; i++) { const w = Math.max(1, e.w >> i), h = Math.max(1, e.h >> i), W = w + 3 >> 2, H = h + 3 >> 2; L.push([w, h, W, H, by]); by += W * H * 16; }
    room4(L[0][2], L[0][3]);
    gl.bindTexture(T2, tex); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, kit.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, by, gl.STREAM_COPY);
    gl.uniform1i(kit.recta, +!!e.lin); L.forEach(([w, h, W, H, at], i) => { gl.viewport(0, 0, W, H); gl.uniform3i(kit.lado, w, h, i); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, W, H, gl.RGBA_INTEGER, gl.UNSIGNED_INT, at); });
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, kit.pb); L.forEach(([w, h, W, H, at], i) => gl.compressedTexImage2D(T2, i, e.lin ? 0x93B0 : 0x93D0, w, h, 0, W * H * 16, at)); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); e.small = true; return by;
  };
  // the first thing it does is a picture of its own, looked at afterwards: a card that does not do this as it should is left alone
  const trial = () => {
    const n = 16, px = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = i % n, y = i >> 4, k = (x & 3) * 8 + (y & 3) * 2; px.set([40 + k + (y >> 2) * 50, 200 - k, 90 + (x >> 2) * 40, y > 7 && x > 7 ? 200 - k : 255], i * 4); }
    const t = gl.createTexture(), e = { n: 5, w: n, h: n }; gl.bindTexture(T2, t); plain(e); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); sub(T2, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); mips(T2); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); squeeze(t, e);
    const s = gl.createProgram(), sh = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); gl.attachShader(s, o); }; sh(gl.VERTEX_SHADER, VERT); sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform highp sampler2D foto; out vec4 o; void main() { o = texelFetch( foto, ivec2( gl_FragCoord.xy ), 0 ); }'); gl.linkProgram(s);
    const c = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(T2, c); storage(T2, 1, gl.RGBA8, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, c, 0); gl.bindTexture(T2, t); gl.useProgram(s); gl.uniform1i(gl.getUniformLocation(s, 'foto'), 0); gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); const o = new Uint8Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, o);
    const lin = v => { v /= 255; return 255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }; let far = 0; for (let i = 0; i < o.length; i++) far = Math.max(far, Math.abs(o[i] - (i % 4 === 3 ? px[i] : lin(px[i])))); const err = gl.getError();
    drop(t); drop(c); gl.deleteFramebuffer(fb); gl.deleteProgram(s); if (err || far > 14) throw new Error(err ? 'error ' + err : 'its picture comes out ' + far.toFixed(0) + ' off');
  };
  const again = (tex, e) => { if (e.wait || !e.times || e.times > 2) return; e.wait = true; Q.push([tex, e]); due ||= setTimeout(flush, 0); };
  const flush = () => {
    due = 0; if (gl.isContextLost()) return; const t0 = performance.now(), answered = () => gl.getSyncParameter(TRIED[0].sync, gl.SYNC_STATUS) === gl.SIGNALED; let room = 5e6; if (TRIED.length && !Q.length && !GOOD.length && !answered()) { due = setTimeout(flush, 30); return; }
    try {
      if (!kit) { gl.getError(); kit = make(); ready(); trial(); } ready();
      while (TRIED.length && answered()) { const { sync, L } = TRIED.shift(); gl.deleteSync(sync); for (const q of L) { const e = q[1]; if (e.gone) { gl.deleteBuffer(q[2]); continue; } if (fine(q)) GOOD.push(q); else { e.wait = false; if (e.old) again(q[0], e); else PRENSA.kept++; } } }      // old: painted again meanwhile
      while (GOOD.length && room > 0) { const [tex, e] = GOOD.shift(); e.wait = false; if (e.gone || e.small) continue; if (e.old) { again(tex, e); continue; } const by = squeeze(tex, e), was = e.w * e.h * 16 / 3; PRENSA.n++; PRENSA.before += was / 1048576; PRENSA.after += by / 1048576; room -= e.w * e.h; }
      const L = []; while (Q.length && room > 0) { const [tex, e] = Q.shift(); if (e.gone) continue; L.push(attempt(tex, e)); room -= e.w * e.h; } if (L.length) { TRIED.push({ L, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) }); gl.flush(); }
    }
    catch (x) { PRENSA.on = false; Q.length = TRIED.length = GOOD.length = 0; console.warn('prensa: left out,', String(x.message ?? x)); }
    gl.bindTexture(T2, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); R.resetState(); PRENSA.ms += performance.now() - t0; if (PRENSA.left()) due ||= setTimeout(flush, 30);
  };
  PRENSA.on = true; PRENSA.of = t => D.get(t); PRENSA.left = () => Q.length + TRIED.length + GOOD.length;
  gl.texStorage2D = (t, n, f, w, h) => { if (!PRENSA.on || t !== T2 || (f !== SRGB && f !== LINE) || n < 2 || Math.max(w, h) < 256 || Math.min(w, h) < 16) return storage(t, n, f, w, h); const e = { n: Math.floor(n), w, h, times: 0, lin: f === LINE }; D.set(here(), e); plain(e); };      // made so that it can be made again. What the game draws into (times: 0, nobody sends it a picture) is never squeezed
  gl.texSubImage2D = (...a) => { if (a[0] === T2 && a[1] === 0 && (PRENSA.on || PRENSA.n)) { const e = D.get(here()); if (e) { e.old = true; e.times++; if (e.small) { e.small = false; plain(e); } } } return sub(...a); };
  gl.generateMipmap = t => { mips(t); if (t !== T2 || !PRENSA.on) return; const tex = here(), e = D.get(tex); if (e) again(tex, e); };
  gl.deleteTexture = t => { const e = t && D.get(t); if (e) e.gone = true; drop(t); };
}
