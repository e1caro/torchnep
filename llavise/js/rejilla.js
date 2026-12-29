// The light of a place on the light way (level low, js/ligera.js), kept in a grid of small boxes of air: each knows how much light of the lamps reaches it, and what part of the sun or the moon.
// Everything in the place, walls and people, reads it once for each point, however many lamps hang there: no light is worked out in the picture and there is no map of shadows.
// Which lamp is seen from which box of air is worked out beforehand with rays (tools/luz.mjs, assets/luz/<district>_<variant>.bin); without that file every lamp is seen from everywhere.
// A lamp that changes (it flickers, it goes out, somebody carries it) leaves the grid: while it changes it is one of the four lights that are worked out point by point, those nearest to the player, and when it is still again it goes back in.
import * as THREE from 'three';

const { min, max, floor, ceil, sqrt, PI, round, abs, hypot } = Math, K = 512, TOP = 7, GO = 1.7, LIVE = 4; export const NU = 7 + 2 * LIVE;   // K: steps of the sums for one unit of light; TOP: the most light the picture holds
const T = { much: 1.5, far: 2.8, bend: 0.3, sky: 0.8, sun: 0.65, dawn: 1.3, day: 0.7, pool: 1, near: 9, den: -0.65 };   // measured against the medium level (llavise-tools/ligero_ajusta.mjs). much, far: a lamp of the grid falls faster than a live one, for here all of them burn at once and the street would lose its pools of light; bend: where many come together the light grows more slowly, as in an eye; sky, sun (at night the moon), dawn, day: their share; pool: the light on the floor under a lamp
const CODE = new Uint8Array(65536), code = () => { for (let i = 0; i < 65536; i++) { const x = i / K; CODE[i] = min(255, round(sqrt(x / (1 + T.bend * x) / TOP) * 255)); } }; code();
const FALL = new Float32Array(1025);   // of the light of a lamp with the square of the distance over its reach, without the distance itself
for (let i = 0; i <= 1024; i++) { const q = i / 1024; FALL[i] = (1 - q * q) ** 2; }
const tex = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); tex.format = THREE.RGBAFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.name = 'rejilla'; tex.needsUpdate = true; tex.clone = () => tex;
/** Everything the shaders need to know, sixty: 0 sky, most light; 1 ground, how many live lights; 2 sun; 3 where it is, and how much any surface shines; 4 corner of the grid; 5 one over its size; 6 the light that goes with the camera; from 7 live lights, one over the square of their reach; from 11 their colour and how fast they fall. */
const U = new Float32Array(NU * 4); U.set([1, 1, 1, TOP]);
export const LUZ = { llRejilla: { value: tex }, llU: { value: U } };
const hot = l => (l.intensity ?? 1) > 0.021, C = new THREE.Color(), V = new THREE.Vector3(), cm = v => round(+v.toFixed(2) * 10), key = (x, y, z) => `${cm(x)},${cm(y)},${cm(z)}`;

/** In a shader: the lights that change, for a point whose normal, in the world, is n. */
export const VIVAS = `vec3 llVivas( highp vec3 n ) {
	vec3 e = vec3( 0.0 ); highp vec3 o = vLl.xyz / llU[ 5 ].xyz + llU[ 4 ].xyz - n * 0.42;
	for ( int i = 0; i < ${LIVE}; i ++ ) { if ( float( i ) >= llU[ 1 ].w ) break; highp vec4 a = llU[ 7 + i ], b = llU[ ${7 + LIVE} + i ]; highp vec3 l = a.xyz - o; highp float d = max( dot( l, l ), 0.01 ), k = 1.0 - d * d * a.w * a.w; if ( k > 0.0 ) e += b.rgb * ( max( 0.0, dot( n, l ) ) * inversesqrt( d ) * exp2( - 0.5 * b.w * log2( d ) ) * k * k ); }
	return e;
}`;
/** The shaders: whatever is drawn in a scene without lights of its own takes it from the grid. The locks bring their lamps and stay as they are. */
export function alumbra() {
  const S = THREE.ShaderChunk, none = '#if NUM_DIR_LIGHTS + NUM_POINT_LIGHTS + NUM_SPOT_LIGHTS + NUM_HEMI_LIGHTS == 0'; for (const k of ['standard', 'physical', 'lambert', 'phong', 'toon']) Object.assign(THREE.ShaderLib[k].uniforms, LUZ);
  S.shadowmap_pars_vertex += `\n${none}\n#define LLANO\nuniform highp vec4 llU[ ${NU} ]; varying highp vec4 vLl; varying vec4 vLuz;\n#endif`;
  // from where it is seen back to where it is: the same for what is skinned, repeated or drawn in batches. Cloth with two faces turns the one that is seen
  S.shadowmap_vertex += `\n#ifdef LLANO
	{ vec3 n = normalize( transformedNormal );
	#ifdef DOUBLE_SIDED
		vec3 v = normalize( mvPosition.xyz ); n -= v * ( 2.0 * max( 0.0, dot( n, v ) ) );
		#define LL_CARA 0.22
	#else
		#define LL_CARA 0.42
	#endif
	n = n * mat3( viewMatrix ); highp vec3 p = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );
	vLl = vec4( ( p + n * 0.42 - llU[ 4 ].xyz ) * llU[ 5 ].xyz, 0.62 + ( n.y > 0.0 ? 1.08 : 0.3 ) * n.y ); vLuz = vec4( mix( llU[ 1 ].rgb, llU[ 0 ].rgb, 0.58 + n.y * LL_CARA ), max( 0.0, dot( n, llU[ 3 ].xyz ) ) ); }
#endif`;
  S.lights_pars_begin += `\n${none}\n#define LLANO\nuniform mediump sampler3D llRejilla; uniform highp vec4 llU[ ${NU} ]; varying highp vec4 vLl; varying vec4 vLuz;
${VIVAS}
vec3 llLuz( vec3 n, vec3 v ) {
	vec4 g = texture( llRejilla, vLl.xyz ); vec3 e = g.rgb * g.rgb * ( llU[ 0 ].w * vLl.w ); e *= 1.12 / ( 1.0 + 0.35 * max( e.r, max( e.g, e.b ) ) );   // whoever carries a lantern has it in the same box of air: their red cloak went pink
	#if defined( DOUBLE_SIDED ) && defined( USE_ALPHATEST )
		e *= 0.55;   // leaves shade each other
	#endif
	 e += vLuz.rgb + llU[ 2 ].rgb * ( vLuz.w * clamp( g.a * 2.0 - 0.5, 0.0, 1.0 ) );   // the edge of a shadow narrower than a box of air
	
	float q = dot( v, v ), w = max( 0.0, 1.0 - q * 0.0123 ); e += llU[ 6 ].rgb * ( max( 0.0, dot( n, v ) ) * inversesqrt( q ) * w * w / ( 1.0 + 0.47 * q ) );
	if ( llU[ 1 ].w > 0.5 ) e += llVivas( n * mat3( viewMatrix ) );
	return e;
}\n#endif`;
  const at = 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );'; if (!S.lights_fragment_begin.includes(at)) console.warn('rejilla: another three.js');
  S.lights_fragment_begin = S.lights_fragment_begin.replace(at, `${at}
	#ifdef LLANO
		vec3 llE = llLuz( nonPerturbedNormal, vViewPosition ); irradiance += PI * llE;
	#endif`);
  S.lights_fragment_end = `#ifdef LLANO\nRE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
reflectedLight.indirectSpecular += llE * ( 0.6 * llU[ 3 ].w + clamp( 0.6 * ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ), 0.0, 0.03 ) );   // what any surface shines, leaves more\n#else\n${S.lights_fragment_end}\n#endif`;
  S.lights_physical_fragment += `\n#ifdef LLANO\nmaterial.diffuseColor = diffuseColor.rgb * ( 1.0 - 0.5 * metalnessFactor );\n#endif`;   // there is nothing for a metal to shine with: it keeps half of its own colour
}

export class Rejilla {
  constructor(gfx) { this.gfx = gfx; this.recs = new Map(); this.n = null; this.file = null; this.wait = []; this.live = []; this.carry = new THREE.Vector3(); }

  /** The file of a place, asked for while it is being built. */
  async trae(id, variant) {
    this.file = null; if (/[?&]luz=0/.test(location.search) || !globalThis.DecompressionStream) return;
    try { const r = await fetch(`assets/luz/${id}${variant ? '_' + variant : ''}.bin`); if (!r.ok) return; const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true); this.file = { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), data: new Uint8Array(b, 4 + n) }; } catch (e) { console.warn('luz', e); }
  }

  /** How the air of a place is cut into boxes: about 0.7 m wide and 0.8 m high, never more than 900 000 of them. */
  static cut(lamps, ground = 0) {
    const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; let any = false; for (const l of lamps) { const p = l.pos; if (p.y < -40 || p.y > 200) continue; any = true; [p.x, p.y, p.z].forEach((v, i) => { a[i] = min(a[i], v); b[i] = max(b[i], v); }); a[1] = min(a[1], max(p.y - 9, l.ground ?? ground)); }
    if (!any) { a.fill(-1); b.fill(1); } const lo = [a[0] - 9, a[1] - 1.2, a[2] - 9], hi = [b[0] + 9, b[1] + 5, b[2] + 9]; let s = [0.7, 0.8, 0.7], n; do { n = s.map((v, i) => ceil((hi[i] - lo[i]) / v)); if (n[0] * n[1] * n[2] <= 9e5) break; s = s.map(v => v * 1.04); } while (true); return { o: lo.map(v => +v.toFixed(3)), s: s.map(v => +v.toFixed(4)), n };
  }

  /** The lamps of a place that has just been built, or a new list of them. */
  lamps(L) {
    this.L = L; if (this.n) { for (const [l] of this.recs) if (!L.includes(l)) this.quita(l); for (const l of L) if (!this.recs.has(l)) this.nuevo(l, false); return; }
    if (!L.length) return; const F = this.file, G = F ?? Rejilla.cut(L), [nx, ny, nz] = this.n = G.n, N = nx * ny * nz; this.o = G.o; this.s = G.s; this.acc = new Uint16Array(N * 3); this.px = new Uint8Array(N * 4);
    this.seen = new Map(); if (F) for (const l of F.lamps) this.seen.set(key(l[0], l[1], l[2]), l); this.solid = F?.solid != null ? F.data.subarray(F.solid, F.solid + N) : null;
    this.sol(); for (const l of L) this.nuevo(l, true); this.pinta(0, 0, 0, nx, ny, nz); tex.dispose(); tex.image = { data: this.px, width: nx, height: ny, depth: nz }; tex.needsUpdate = true;
    U.set(this.o, 16); U.set([1 / (nx * this.s[0]), 1 / (ny * this.s[1]), 1 / (nz * this.s[2])], 20);
  }
  clear() { this.recs.clear(); this.n = this.acc = this.px = this.solid = this.seen = this.file = null; this.live.length = this.wait.length = 0; this.L = []; U[7] = 0; }

  /** The part of the sun: the file has one for each place of the sun in it. */
  sol() {
    const F = this.file, P = this.px, d = this.gfx.keyDir; let S = null, best = 0.985; if (F && d) for (const s of F.suns) { const c = s.d[0] * d.x + s.d[1] * d.y + s.d[2] * d.z; if (c > best) { best = c; S = s; } }
    this.said = S; const D = S && F.data.subarray(S.at, S.at + P.length / 4); for (let i = 3, k = 0; i < P.length; i += 4, k++) P[i] = D ? D[k] * 63.75 : 255; if (D) this.rellena(P, 3);
  }
  /** Another mood: the sun may stand elsewhere. */
  sun() { if (!this.n) return; const was = this.said; this.sol(); if (this.said !== was) tex.needsUpdate = true; }

  nuevo(l, all) {
    const p = l.pos, r = { l, x: p.x, y: p.y, z: p.z, I: 0, c: -1, on: false, t: 0, R: (l.range ?? 9) * 1.5, moved: false, w: l.intensity ?? 1, hue: l.color ?? 0xffb45e }; this.recs.set(l, r);
    if (hot(l)) { if (all) this.suma(r, 1); else r.t = 9; }
  }
  quita(l) { const r = this.recs.get(l); if (r.on) { this.suma(r, -1); this.manda(r); } this.recs.delete(l); }

  /** Lamps close together would burn a white wall out: each gives less the more neighbours it has within nine metres. */
  den(p) { let n = 0; for (const q of this.L) if (q.pos.distanceToSquared(p) < T.near * T.near && hot(q)) n++; return n > 1 ? n ** T.den : 1; }

  /** Puts a lamp into the sums, or takes it out with the same numbers. */
  suma(r, sign) {
    const { o, s, acc, n } = this, [nx, ny, nz] = n; if (sign > 0) { C.set(r.l.color ?? 0xffb45e); r.den = this.den(r); const k = (r.l.intensity ?? 1) * 16 / PI * T.much * r.den * K; r.a = [C.r * k, C.g * k, C.b * k]; r.on = true;
      // the pool of light on the floor under it, as in js/gfx.js: it goes into the air just over the floor, so whoever stands there has it on their shoes
      const l = r.l, g = l.ground ?? 0, h = max(0.5, r.y - g), I = l.intensity ?? 1; r.g = g + 0.42; r.p = g < -40 ? 0 : min(min(11, max(2.5, h * 2.6)) * (0.8 + 0.4 * I), (l.reach ?? 9) * 2) / 2; const q = T.pool * min(1.2, max(0.25, 3.5 / h)) * I * K; r.b = [C.r * q, C.g * q, C.b * q]; } else r.on = false; const [cr, cg, cb] = r.a, [br, bg, bb] = r.b;
    const R = r.R, R2 = R * R, lo = [0, 1, 2].map(i => max(0, floor(([r.x, r.y, r.z][i] - R - o[i]) / s[i]))), hi = [0, 1, 2].map(i => min(n[i], ceil(([r.x, r.y, r.z][i] + R - o[i]) / s[i]))); r.box = [...lo, ...hi];
    const f = this.seen.get(key(r.x, r.y, r.z)), D = f && this.file.data, fx = f ? f[4] : 0, fy = f ? f[5] : 0, fz = f ? f[6] : 0, wx = f ? f[7] : 0, wy = f ? f[8] : 0, wz = f ? f[9] : 0, at = f ? f[3] : 0;
    for (let z = lo[2]; z < hi[2]; z++) { const dz = o[2] + (z + 0.5) * s[2] - r.z; for (let y = lo[1]; y < hi[1]; y++) { const dy = o[1] + (y + 0.5) * s[1] - r.y, q = dz * dz + dy * dy; if (q >= R2) continue; const low = r.p > 0.3 ? max(0, 1 - abs(r.y + dy - r.g) / 0.95) * sign : 0; let i = ((z * ny + y) * nx + lo[0]) * 3, dx = o[0] + (lo[0] + 0.5) * s[0] - r.x;
      const row = f && z >= fz && z < fz + wz && y >= fy && y < fy + wy ? at + ((z - fz) * wy + y - fy) * wx - fx : -1;
      for (let x = lo[0]; x < hi[0]; x++, i += 3, dx += s[0]) { const d = q + dx * dx; if (d >= R2) continue; let v = 1; if (f) { v = row < 0 || x < fx || x >= fx + wx ? 0 : D[row + x] * 0.25; if (!v) continue; }
        const k = v * FALL[d / R2 * 1024 | 0] * max(d, 0.5) ** (-T.far / 2) * sign; if (low) { const t = sqrt(dz * dz + dx * dx) / r.p; if (t < 1) { const m = v * low * (1 - t * t) ** 2; acc[i] += round(m * br); acc[i + 1] += round(m * bg); acc[i + 2] += round(m * bb); } } acc[i] += round(k * cr); acc[i + 1] += round(k * cg); acc[i + 2] += round(k * cb); } } }
  }
  /** Sums into the numbers of the picture, for a part of the grid. */
  pinta(x0, y0, z0, x1, y1, z1) {
    const { acc, px, n: [nx, ny, nz] } = this; for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) { let i = (z * ny + y) * nx + x0, a = i * 3, p = i * 4; for (let x = x0; x < x1; x++, a += 3, p += 4) { px[p] = CODE[acc[a]]; px[p + 1] = CODE[acc[a + 1]]; px[p + 2] = CODE[acc[a + 2]]; } }
    if (this.solid) for (let c = 0; c < 3; c++) this.rellena(px, c, x0, y0, z0, x1, y1, z1);
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) { const all = !z || !y || z === nz - 1 || y === ny - 1; for (let x = x0; x < x1; x++) if (all || !x || x === nx - 1) { const p = ((z * ny + y) * nx + x) * 4; px[p] = px[p + 1] = px[p + 2] = 0; px[p + 3] = 255; } }   // beyond the last boxes of air no lamp arrives, and the sun does
  }
  /** What falls inside a wall takes the light of the air next to it, or walls would show a dark edge. The file says how deep: 2 with air beside it, 3 behind those, 4 behind them; 1: deeper. */
  rellena(px, c, x0 = 0, y0 = 0, z0 = 0, x1 = this.n[0], y1 = this.n[1], z1 = this.n[2]) {
    const S = this.solid, [nx, ny, nz] = this.n, step = nx * ny; if (!S) return; for (let deep = 2; deep < 5; deep++) for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0, i = (z * ny + y) * nx + x0; x < x1; x++, i++) { if (S[i] !== deep) continue; let s = 0, w = 0;
      for (let c2 = max(0, z - 1); c2 <= min(nz - 1, z + 1); c2++) for (let b = max(0, y - 1); b <= min(ny - 1, y + 1); b++) for (let a = max(0, x - 1); a <= min(nx - 1, x + 1); a++) { const j = (c2 * ny + b) * nx + a; if (S[j] === 1 || S[j] >= deep) continue; const k = 1 / (1 + 3 * (abs(a - x) + abs(b - y) + abs(c2 - z) - 1)); s += px[j * 4 + c] * k; w += k; } px[i * 4 + c] = w ? s / w : 0; }
  }
  /** Sends the part of the grid that a lamp reaches. */
  manda(r) {
    const [nx, ny, nz] = this.n, b = r.box, x0 = max(0, b[0] - 1), y0 = max(0, b[1] - 1), z0 = max(0, b[2] - 1), x1 = min(nx, b[3] + 1), y1 = min(ny, b[4] + 1), z1 = min(nz, b[5] + 1); if (x1 <= x0 || y1 <= y0 || z1 <= z0) return; this.pinta(x0, y0, z0, x1, y1, z1); const R = this.gfx.renderer, h = R.properties.get(tex).__webglTexture, g = R.getContext(); if (!h || tex.version !== R.properties.get(tex).__version) return;
    R.state.bindTexture(g.TEXTURE_3D, h); const P = [[g.UNPACK_FLIP_Y_WEBGL, 0], [g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0], [g.UNPACK_ALIGNMENT, 4], [g.UNPACK_ROW_LENGTH, nx], [g.UNPACK_IMAGE_HEIGHT, ny], [g.UNPACK_SKIP_PIXELS, x0], [g.UNPACK_SKIP_ROWS, y0], [g.UNPACK_SKIP_IMAGES, z0]]; for (const [k, v] of P) g.pixelStorei(k, v);
    g.texSubImage3D(g.TEXTURE_3D, 0, x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, g.RGBA, g.UNSIGNED_BYTE, this.px); for (const [k] of P) g.pixelStorei(k, k === g.UNPACK_ALIGNMENT ? 4 : 0);
  }

  /** Once a picture: which lamps change, and the few lights that are worked out point by point. extra: those that are not lamps of the place ({ position, color, intensity, distance, decay }). */
  mira(dt, focus, extra) {
    const Z = this.live; Z.length = 0; for (const e of extra) if (e !== this.gfx.hero && e.intensity > 0.01) Z.push([1e9, e, e.intensity]); if (!this.n) return; let done = false;
    for (const r of this.recs.values()) {
      const l = r.l, p = l.pos, I = l.intensity ?? 1, c = l.color ?? 0xffb45e, gone = abs(p.x - r.x) + abs(p.y - r.y) + abs(p.z - r.z) > 0.02;
      if (gone || abs(I - r.w) > 0.012 || c !== r.hue) { if (r.on && !done) { this.suma(r, -1); this.manda(r); done = true; } else if (r.on) continue; if (gone) r.moved = true; r.x = p.x; r.y = p.y; r.z = p.z; r.w = I; r.hue = c; r.t = 0; r.R = (l.range ?? 9) * 1.5; }
      else if (!r.on && hot(l)) { r.t += dt; if (r.t > (r.moved ? 4 : 1.2) && !done) { this.suma(r, 1); this.manda(r); done = true; continue; } }
      if (!r.on && hot(l) && focus) { const d = p.distanceToSquared(focus); if (d < 1600) Z.push([I / (4 + d), null, I * 16, r]); }
    }
    Z.sort((a, b) => b[0] - a[0]); Z.length = min(Z.length, LIVE);
    for (const z of Z) if (z[3]) z[2] *= this.den(z[3].l.pos);
  }

  /** Other numbers, to measure them: the whole grid again. */
  ajusta(t) { Object.assign(T, t); code(); if (!this.n) return; this.acc.fill(0); for (const r of this.recs.values()) if (r.on) this.suma(r, 1); this.pinta(0, 0, 0, ...this.n); tex.needsUpdate = true; }

  /** Before each drawing of the scene: the numbers of the shaders. */
  pose() {
    const g = this.gfx, m = g.mood, k = m.lampI ?? 1; U[3] = TOP * k; U[7] = this.live.length; const put = (i, c, f) => { U[i] = c.r * f / PI; U[i + 1] = c.g * f / PI; U[i + 2] = c.b * f / PI; }, h = g.hemi, e = g.envLuz;
    put(0, h.color, h.intensity * T.sky); put(4, h.groundColor, h.intensity * T.sky); if (e) for (let i = 0; i < 3; i++) { U[i] += e.up.toArray()[i] * e.k * T.sky; U[4 + i] += e.down.toArray()[i] * e.k * T.sky; } put(8, g.key.color, g.key.intensity * (m.keyI < 1.5 ? T.sun : m.keyI < 8 ? T.dawn : T.day)); U[12] = g.keyDir.x; U[13] = g.keyDir.y; U[14] = g.keyDir.z; U[15] = m.keyI < 1.5 ? 0.017 : m.keyI < 8 ? 0.03 : 0.012; put(24, g.hero.color, g.hero.intensity * 1.09);
    this.live.forEach(([, e, I, r], i) => { V.copy(e ? e.position : r.l.pos); const R = e ? e.distance : r.R; U.set([V.x, V.y, V.z, 1 / (R * R)], 28 + i * 4); put(28 + (LIVE + i) * 4, e ? e.color : C.set(r.l.color ?? 0xffb45e), I * (e ? 1 : k)); U[31 + (LIVE + i) * 4] = e ? e.decay : GO; });
  }
}
