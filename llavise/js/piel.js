// How people answer light: skin, eyes, hair and cloth, for every person of js/people.js. Computers get all of it, phones and the low level a short version of the same (RICO).
// surface(material, kind) dresses a MeshStandardMaterial: kind head | hair | pelo (js/pelos.js) | body | props. The shade that a person casts on themselves comes ready made from js/sombra.js.
import * as THREE from 'three';
import { Q, isTouch, params } from './core.js';
import * as PELOS from './pelos.js';
import { huella, toma, apunta } from './astc.js';

const { sin, cos, PI, abs, min, max, floor } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rngOf = seed => { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
THREE.MeshStandardMaterial.prototype.defaultAttributeValues = { sombra: [0, 0, 0, 1] };   // until js/sombra.js has done its sums, and for copies: quite open
/** Whether this machine gets the whole of it. ?rico=0 or 1 for tests. */
export const rico = () => params.has('rico') ? params.get('rico') !== '0' : Q.level !== 'low' && !isTouch;
// ?ve=ao | bent | color | n | curva | dif | esp: one part of the sum alone, to look at
const VE = { ao: 'vec3( aoV * aoV )', bent: 'vSo.xyz * 0.5 + 0.5', color: 'diffuseColor.rgb', n: 'normal * 0.5 + 0.5', curva: 'vec3( curvK / 6.0 )', dobla: 'vec3( vDobla * 3.0, vDobla * 3.0 * smoothstep( -0.85, 0.35, vBn.z * mix( -1.0, 1.0, smoothstep( 0.66, 0.78, vBp.y ) ) ), 0.15 )', dif: 'reflectedLight.directDiffuse + reflectedLight.indirectDiffuse', esp: 'reflectedLight.directSpecular + reflectedLight.indirectSpecular', dir: 'reflectedLight.directDiffuse', ind: 'reflectedLight.indirectDiffuse' }[params.get('ve')];
/** How strongly the tape on Espe's jacket sends light back to where it came from: seen from beside a lamp it lights up, and the light that goes with the camera (gfx.hero) is always one. */
export const BANDA = { value: 1 };
// fibres that catch light: how many, how loose they lie (low: only at the very edge, high: a broad bloom), how much it shines like satin, how far light creeps round
export const TELAS = { lana: [0.62, 0.62, 0, 0.14], pano: [0.45, 0.5, 0, 0.10], lino: [0.28, 0.45, 0, 0.06], algodon: [0.34, 0.5, 0, 0.07], terciopelo: [1.5, 0.36, 0, 0.1], raso: [0.12, 0.3, 1, 0.04], punto: [0.75, 0.66, 0, 0.18], cuero: [0.04, 0.3, 0, 0], encerado: [0.14, 0.42, 0.12, 0.05] };
// how the sewn cloth of js/ropa.js looks from two metres away, where its threads are too small to see: how it creases, how uneven its yarn is, how much the ridges are worn pale, how much of the plain shine it keeps
export const GESTO = { pano: [0.35, 0.10, 0, 0.22], lana: [0.45, 0.16, 0, 0.26], espiga: [0.4, 0.22, 0, 0.24], lino: [1.25, 0.26, 0.04, 0.32], terciopelo: [0.5, 0.05, 0, 0.12], saten: [0.45, 0, 0, 1], vaquero: [0.75, 0.26, 0.16, 0.34], sarga: [0.7, 0.15, 0.08, 0.34], punto: [0.4, 0.14, 0, 0.2], canale: [0.4, 0.2, 0, 0.2], tricot: [0.22, 0.22, 0, 0.18], cuero: [0.9, 0, 0.18, 1.3], lona: [0.8, 0.18, 0.08, 0.36], brocado: [0.4, 0, 0, 1] };
// the cells of the painted atlas of js/people.js, by name
export const CELLS = 'plain wool burlap wood metal board coir hair kufic fringe scarfG scarfR coin medal clock lottery patchKey patchName patchMoto slate tortoise straw leather wax expo newspaper knit eyeEx book rust feather roses stripes tartan crack monorail tape flowers parrot fur keyFlat label wicker lace cross ermine venera stitch satin lunares turno vello gafas'.split(' '); const cell = n => CELLS.indexOf(n) + '.0', v4 = n => `vec4( ${TELAS[n].map(x => x.toFixed(3)).join(', ')} )`;

// ------------------------------------------------------------------ small detail
// Everything is keyed on the bind pose (vBp), so that weave, folds and pores travel with the person.
let DET, DET2; function detailTex(second) { // tiling heights. first: r twill, g pores, b coarse linen; second: r knit, g leather grain, b ripstop nylon
  const key = DET ? '' : huella(detailTex), ready = DET ? null : toma(key, 'detalle', 'detalle2'); if (ready) { for (const t of [DET, DET2] = ready) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } }      // a phone finds them made (js/astc.js)
  if (!DET) { const n = isTouch || Q.level === 'low' ? 256 : 512, S = n / 256, r = rngOf(77), g = 16, c = n / g; // the two nearest of k points, at every texel. A square of the grid further off than the second is not looked into
    const cells = (k, q) => { const B = Array.from({ length: g * g }, () => []); for (let i = 0; i < k; i++) { const x = r() * n, y = r() * n; B[floor(y / c) * g + floor(x / c)].push(x, y); } const o = new Float32Array(n * n), Q = B.map(L => Float64Array.from(L)), O = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]], ox = O.map(d => d[0]), oy = O.map(d => d[1]);
      for (let Y = 0; Y < g; Y++) for (let X = 0; X < g; X++) { const L = O.map(([u, v]) => Q[((Y + v + g) % g) * g + (X + u + g) % g]), sx = ox.map(u => X + u < 0 ? -n : X + u >= g ? n : 0), sy = oy.map(v => Y + v < 0 ? -n : Y + v >= g ? n : 0); for (let y = Y * c; y < Y * c + c; y++) for (let x = X * c; x < X * c + c; x++) { let a = 9801, b = 9801; const lo = x - X * c, hi = X * c + c - x, up = y - Y * c, dn = Y * c + c - y; for (let e = 0; e < 9; e++) { const ex = ox[e] < 0 ? lo : ox[e] > 0 ? hi : 0, ey = oy[e] < 0 ? up : oy[e] > 0 ? dn : 0; if (ex * ex + ey * ey > b) continue; const P = L[e], px = sx[e], py = sy[e]; for (let i = 0; i < P.length; i += 2) { const dx = x - P[i] - px, dy = y - P[i + 1] - py, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } } o[y * n + x] = q(Math.sqrt(a), Math.sqrt(b)); } } return o; };
    const pore = cells(900, a => smooth(0, 5 * S, a)), hide = cells(1500, (a, b) => smooth(0, 2.4 * S, b - a)), yarn = Float32Array.from({ length: 64 }, () => r()), A = new Uint8Array(n * n * 4), B = new Uint8Array(n * n * 4), F = (m, f) => Float64Array.from({ length: m }, (_, i) => f(i / S)), s16 = 16 * S;
    const T = F(2 * n, q => 0.5 + 0.5 * sin(q / 8 * TAU)), si = F(n, X => abs(sin(X / 8 * PI))), kX = F(n, X => abs(sin(X / 16 * TAU)) * 0.55), kD = F(n, X => abs((X / 16 % 1) - 0.5) * 1.1), kn2 = new Float64Array(s16 * n), rib = F(n, X => smooth(0.86, 1, abs(cos(X / 32 * PI)))), rip2 = F(n, X => 0.2 * abs(sin(X / 2 * PI))); for (let y = 0; y < n; y++) for (let x = 0; x < s16; x++) kn2[y * s16 + x] = 0.45 * abs(sin((y / S / 16 + kD[x]) * TAU));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, X = x / S, Y = y / S, fa = floor((X + Y) / 8), t = T[x + y], e = sin((X - Y) / 8 * TAU + fa * 2.1) * 0.2, z = (r() - 0.5) * 0.3 + yarn[fa % 32] * 0.22, fu = floor(X / 8), fv = floor(Y / 8), o = (fu + fv) % 2, l = o ? si[x] * (0.7 + 0.3 * si[y]) : si[y] * (0.7 + 0.3 * si[x]), kn = kX[x] + kn2[y * s16 + x % s16], rip = max(rib[x], rib[y]) * 0.6 + rip2[x] + rip2[y];
      A[i] = clamp(t * 0.65 + e + z + 0.05) * 255; A[i + 1] = clamp(pore[y * n + x] * 0.85 + r() * 0.15) * 255; A[i + 2] = clamp(l * (0.75 + 0.35 * yarn[(o ? fu : fv) % 32]) + r() * 0.12) * 255; B[i] = clamp(kn * 0.85 + r() * 0.2) * 255; B[i + 1] = clamp(hide[y * n + x] * 0.8 + r() * 0.12) * 255; B[i + 2] = clamp(rip) * 255; A[i + 3] = B[i + 3] = 255; }
    const mk = d => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }; DET = mk(A); DET2 = mk(B); apunta('_detalle', key, A, n, n); apunta('_detalle2', key, B, n, n); }
  return second ? DET2 : DET; }
// ------------------------------------------------------------------ one lamp on a person
// Three.js hands each lamp to RE_Direct; here is ours. RICO (computers from medium up): the whole of it. Without it (phones, low): the same looks with a fraction of the sums.
//   skin   light goes in and comes out somewhere else: red travels furthest. An ear lets it through, a whole head does not (bentN). Where the surface bends (nose, lids, lips, ears) that softens the edge of the shade, and the edge turns red.
//          Worked out by curvature with spherical gaussians (after M. Pettineo and S. Hill), instead of a table; two films of shine, the skin's own and a tighter one where it is oily.
//   cloth  the loose fibres catch light that only grazes them (the "Charlie" distribution of Estevez and Kulla), threads that all run one way shine across themselves (satin), and a tape sends light back to where it came from.
//   hair   two highlights along the strand, the second one coloured, and the light that comes through from behind.
//   eyes   the iris lies under the cornea and hollow: it lights up on the side away from the lamp.
// No lamp casts a shadow: how open the place is towards the lamp comes from js/sombra.js.
const TRES = THREE.ShaderChunk.lights_physical_pars_fragment, OWN = `
	float nl = dot( geometryNormal, directLight.direction ), dotNL = saturate( nl ), sNL = dot( smoothN, directLight.direction ), nv = saturate( dot( geometryNormal, geometryViewDir ) );
	vec3 Lc = directLight.color, Ld = directLight.direction; float oc = abierto( Ld );
	if ( eyeK > 0.5 ) Lc = mix( Lc, dot( Lc, vec3( 0.3, 0.59, 0.11 ) ) * vec3( 1.08, 0.98, 0.86 ), 0.40 );
	if ( max( skinK, castaK ) > 0.01 ) Lc = templa( Lc, max( skinK, castaK ) );
	vec3 dif = vec3( dotNL * oc ); float esp = 1.0;
#ifdef RICO
	vec3 hv = Ld + geometryViewDir; hv *= inversesqrt( max( dot( hv, hv ), 1e-6 ) ); float nh = saturate( dot( geometryNormal, hv ) );
	if ( skinK > 0.01 ) {
		vec3 q = mix( vec3( sNL ), vec3( nl ), vec3( 0.30, 0.68, 0.86 ) ), oq = pow( vec3( max( oc, 1e-3 ) ), vec3( 0.62, 0.95, 1.08 ) );
		dif = mix( dif, dispersa( q, curvK ) * oq, skinK );
		dif += thinK * smoothstep( -0.55, 0.20, dot( bentN, Ld ) ) * vec3( 1.0, 0.17, 0.07 ) * ( 0.70 * pow4( saturate( dot( - geometryViewDir, normalize( Ld + smoothN * 0.3 ) ) ) ) + 0.22 * saturate( - sNL ) );
		PhysicalMaterial m2 = material; m2.roughness = max( material.roughness * 0.56, 0.17 ); float cav = oc * poroK;
		reflectedLight.directSpecular += skinK * ( 0.16 + 0.62 * oilK ) * dotNL * cav * Lc * BRDF_GGX( Ld, geometryViewDir, geometryNormal, m2 ); esp *= mix( 1.0, poroK, skinK );
	}
	if ( hairK > 0.01 ) {
		float tl = dot( hairT, Ld ), sl = sqrt( max( 1.0 - tl * tl, 0.0 ) ), a = dot( normalize( hairT + smoothN * ( 0.07 + 0.10 * ( strand - 0.5 ) ) ), hv ), b = dot( normalize( hairT - smoothN * ( 0.17 - 0.12 * ( strand - 0.5 ) ) ), hv ), lit = smoothstep( -0.25, 0.35, sNL ) * oc, sp = 0.18 + 1.25 * strand * strand;
		reflectedLight.directSpecular += Lc * hairK * HAIRSHINE * lit * sp * ( 0.075 * pow( max( 1.0 - a * a, 1e-4 ), 95.0 ) + ( material.diffuseColor * 1.35 + 0.006 ) * hairL * pow( max( 1.0 - b * b, 1e-4 ), 20.0 ) );
		float back = saturate( dot( - geometryViewDir, Ld ) ); reflectedLight.directDiffuse += Lc * hairK * mix( sqrt( max( material.diffuseColor, vec3( 1e-5 ) ) ), material.diffuseColor * 2.0, castaK ) * hairL * pow( back, 7.0 ) * 0.16 * sl * smoothstep( 0.25, 0.9, aoV ) * strand;
		dif = mix( dif, vec3( mix( sl * smoothstep( -0.35, 0.5, sNL ), saturate( ( sNL + 0.3 ) / 1.3 ), 0.6 ) * oc ), 0.85 * hairK ); esp *= 1.0 - 0.85 * hairK;
	}
	if ( fuzzK > 0.01 ) {
		float wr = saturate( ( nl + telaK.w ) / ( 1.0 + telaK.w ) ); dif = mix( dif, vec3( wr * ( 0.62 + 0.38 * wr ) * oc ), fuzzK );   // steeper than a plain wall: creases stay in full light
		vec3 pelusa = fuzzK * telaK.x * pelusaC * ( 1.0 - 0.6 * dotNL * nv ); float ia = 1.0 / max( telaK.y * telaK.y, 0.02 ), D = ( 2.0 + ia ) * pow( max( 1.0 - nh * nh, 0.0078125 ), ia * 0.5 ) * 0.15915494, Vn = min( 0.25 / max( dotNL + nv - dotNL * nv, 0.05 ), 1.0 );
		reflectedLight.directSpecular += Lc * dotNL * oc * pelusa * D * Vn; dif *= 1.0 - 0.45 * fuzzK * telaK.x; esp *= brilloK < 0.0 ? 1.0 - 0.7 * fuzzK * ( 1.0 - telaK.z ) : brilloK;
		if ( telaK.z > 0.01 ) { float th = dot( hairT, hv ), s2 = max( 1.0 - th * th, 1e-4 ); reflectedLight.directSpecular += Lc * dotNL * oc * fuzzK * telaK.z * ( material.diffuseColor * 1.1 + 0.035 ) * ( pow( s2, 60.0 ) * 0.9 + pow( s2, 14.0 ) * 0.35 ) * smoothstep( 0.45, 0.95, nh ); }
	}
	if ( bandaK > 0.01 ) { float r = saturate( dot( geometryViewDir, Ld ) ); reflectedLight.directSpecular += bandaK * Lc * dotNL * ( 0.75 * pow( max( r, 1e-4 ), 5.0 ) + 0.7 * pow( max( r, 1e-4 ), 60.0 ) ); }
	if ( irisK > 0.01 ) { dif = mix( dif, vec3( ( 0.30 + 1.5 * pow2( saturate( 0.5 + 0.5 * dot( irisN, Ld ) ) ) * saturate( sNL * 1.4 + 0.25 ) ) * oc ), irisK ); }
#else
	if ( skinK > 0.01 ) { vec3 q = mix( vec3( sNL ), vec3( nl ), vec3( 0.35, 0.72, 0.85 ) ), w = vec3( 0.60, 0.40, 0.30 ), f = clamp( q + w, vec3( 0.0 ), w + w ); dif = mix( dif, ( f * f * vec3( 0.4167, 0.625, 0.8333 ) + max( q - w, 0.0 ) ) * oc, skinK ); dif += thinK * smoothstep( -0.55, 0.20, dot( bentN, Ld ) ) * vec3( 0.16, 0.035, 0.014 ) * saturate( - sNL ); }
	if ( hairK > 0.01 ) { vec3 h = normalize( Ld + geometryViewDir ); float b = dot( normalize( hairT - smoothN * 0.10 ), h ); reflectedLight.directSpecular += Lc * oc * saturate( sNL * 0.7 + 0.3 ) * hairK * ( 0.15 + 1.6 * strand * strand ) * ( material.diffuseColor * 1.5 + 0.018 ) * hairL * pow( max( 1.0 - b * b, 1e-4 ), 28.0 ); dif = mix( dif, vec3( saturate( ( sNL + 0.25 ) / 1.25 ) * oc ), 0.6 * hairK ); esp *= 1.0 - 0.8 * hairK; }
	if ( fuzzK > 0.01 ) { float g = 1.0 - nv; float wr = saturate( ( nl + telaK.w ) / ( 1.0 + telaK.w ) ); dif = mix( dif, vec3( wr * ( 0.62 + 0.38 * wr ) * oc ), fuzzK ); reflectedLight.directDiffuse += Lc * fuzzK * telaK.x * pelusaC * ( g * g * g * 0.24 * saturate( nl * 0.7 + 0.3 ) * oc ); esp *= brilloK < 0.0 ? 1.0 - 0.7 * fuzzK : brilloK; }
	if ( bandaK > 0.01 ) reflectedLight.directSpecular += bandaK * Lc * dotNL * 0.8 * pow4( saturate( dot( geometryViewDir, Ld ) ) );
#endif
	esp *= 1.0 - 0.9 * castaK;   // the plain film of shine, seen from the side, was the grey patch on dark hair
	reflectedLight.directSpecular += dotNL * oc * esp * Lc * BRDF_GGX( Ld, geometryViewDir, geometryNormal, material );
	if ( peloK > 0.01 ) dif /= 1.0 + 0.35 * peloK * dif * max( Lc.r, max( Lc.g, Lc.b ) );   // a lamp just over it does not bleach dark hair
	reflectedLight.directDiffuse += dif * Lc * BRDF_Lambert( material.diffuseColor );
`, put = (s, a, b) => { if (!s.includes(a)) console.warn('piel: this three.js has other lighting code:', a.slice(0, 60)); return s.replace(a, () => b); };
let LIT = TRES.replace(/\tfloat dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;[\s\S]*?reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);/, () => OWN);
if (!LIT.includes('abierto( Ld )')) console.warn('piel: this three.js has other lighting code; plain skin');
LIT = put(LIT, 'reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
	vec3 irr = max( skinK, castaK ) > 0.01 ? templa( suelo( irradiance ), max( skinK, castaK ) ) : irradiance;
	irr *= ambPiel( irradiance, vec3( 0.26, 0.21, 0.18 ) );
	reflectedLight.indirectDiffuse += irr * BRDF_Lambert( material.diffuseColor ) * ( 1.0 - 0.35 * fuzzK * telaK.x );
#ifdef RICO
	if ( fuzzK > 0.01 ) reflectedLight.indirectDiffuse += irr * fuzzK * telaK.x * pelusaC * IBLSheenBRDF( geometryNormal, geometryViewDir, max( telaK.y, 0.3 ) ) * 0.55;
#else
	{ float g = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ); reflectedLight.indirectDiffuse += irr * ( fuzzK * telaK.x * 0.10 * g * g * g ) * pelusaC; }
#endif
	if ( eyeK > 0.5 ) { vec3 R = reflect( - geometryViewDir, geometryNormal ); reflectedLight.indirectSpecular += irradiance * ( 1.6 * smoothstep( 0.955, 0.985, dot( R, normalize( vec3( -0.38, 0.50, 0.78 ) ) ) ) ); }`);
LIT = put(LIT, 'vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;', `vec3 cosineWeightedIrradiance = suelo( irradiance ) * RECIPROCAL_PI * ambPiel( irradiance, vec3( 0.24, 0.14, 0.09 ) );
	if ( hairK > 0.01 ) { vec3 up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz * 0.35 + geometryViewDir ); float ha = dot( normalize( hairT + smoothN * 0.12 ), up ), hb = dot( normalize( hairT - smoothN * 0.35 ), up ); reflectedLight.indirectSpecular += irradiance * hairK * HAIRSHINE * RECIPROCAL_PI * ( 0.25 + 1.5 * strand * strand ) * ( mix( vec3( 0.08, 0.070, 0.062 ), material.diffuseColor * 2.0 + 0.012, castaK ) * pow( max( 1.0 - ha * ha, 1e-4 ), 12.0 ) + material.diffuseColor * 2.6 * hairL * pow( max( 1.0 - hb * hb, 1e-4 ), 5.0 ) ); }
`);
// what all of that needs: before it in the shader
const LUZ = `
varying vec4 vSo; varying float vDobla; uniform vec4 uTela; uniform float uBanda;
float castaK = 0.0 /* painted hair and the haircuts of the street: brown and black stay so under a blue sky */, skinK = 0.0, fuzzK = 0.0, eyeK = 0.0, hairK = 0.0, peloK = 0.0, oilK = 0.0, thinK = 0.0, inK = 0.0, strand = 0.5; vec3 smoothN = vec3( 0.0, 0.0, 1.0 ), hairT = vec3( 0.0, 1.0, 0.0 ), hairL = vec3( 1.0 );
float aoV = 1.0, curvK = 1.0, poroK = 1.0, bandaK = 0.0, irisK = 0.0, brilloK = -1.0; vec3 bentN = vec3( 0.0, 0.0, 1.0 ), pelusaC = vec3( 0.0 ), irisN = vec3( 0.0, 0.0, 1.0 ); vec4 telaK = vec4( 0.6, 0.55, 0.0, 0.15 );
// how much of a lamp in direction L gets here: the open part of the sky seen from this point is taken for a cone around bentN
float abierto( vec3 L ) { float ca = sqrt( max( 1.0 - aoV, 0.0 ) ), c = dot( bentN, L ); return mix( 1.0, 0.16 + 0.84 * smoothstep( ca - 0.70, ca + 0.05, c ), smoothstep( 1.0, 0.86, aoV ) ); }
// skin under blue light: the eye takes the colour of the place for white, a camera does not
vec3 templa( vec3 c, float k ) { float l = dot( c, vec3( 0.3, 0.59, 0.11 ) ); return mix( c, l * vec3( 1.22, 0.97, 0.79 ), k * max( clamp( 0.20 + 0.95 * ( 1.0 - c.r / max( c.b, 1e-4 ) ), 0.0, 0.86 ), clamp( 0.60 * ( 1.0 - c.b / max( c.r, 1e-4 ) ), 0.0, 0.40 ) * smoothstep( 4.0, 9.0, c.r ) ) ); }   // neither blue under the moon nor orange in the sun; the warmth of a lamp stays
vec3 moreno( vec3 c ) { float l = dot( c, vec3( 0.3, 0.59, 0.11 ) ), d = smoothstep( 0.20, 0.05, l ); castaK = peloK = d; return mix( c, 0.45 * c * c / max( l, 1e-4 ), d ); }   // dark hair swallows light: what does come back is deeper and browner than the picture, and no blue lamp or sky turns it grey. White hair takes the colour of the night
float abajoK = 0.0; vec3 suelo( vec3 c ) { return mix( c, vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), abajoK ); }   // what the ground of a sunny street throws back is ochre: on skin that looks down (lids, under the brow and the jaw) it read as orange paint
vec3 ambPiel( vec3 c, vec3 up ) { return mix( vec3( 1.0 ), mix( vec3( 0.72 ), 1.0 + up, smoothstep( 1.3, 0.4, max( c.r, max( c.g, c.b ) ) ) ), skinK ); }   // light from everywhere: in the dark it helps a face, by day it only flattens it
vec3 tinte( float s ) { return skinK > 0.01 ? mix( vec3( s ), pow( vec3( max( s, 1e-4 ) ), vec3( 0.55, 0.95, 1.05 ) ), skinK ) : vec3( s ); }   // the edge of a shadow on skin is red
#ifdef RICO
vec3 dispersa( vec3 c, float k ) { // the light of one lamp spread over a curved, translucent surface, for red, green and blue: S. Hill's fit of a gaussian lobe
	vec3 lam = 1.0 / max( vec3( 0.150, 0.046, 0.026 ) * k, vec3( 0.004 ) ), e1 = exp( - lam ), e2 = e1 * e1, r = 1.0 / lam, sc = 1.0 + 2.0 * e2 - r, bi = ( e1 - e2 ) * r - e2, x = sqrt( max( 1.0 - sc, vec3( 1e-5 ) ) ), x0 = 0.36 * c, x1 = 0.69444444 * x, n = x0 + x1;
	return max( sc * mix( saturate( c ), n * n / x, vec3( lessThanEqual( abs( x0 ), x1 ) ) ) + bi, 0.0 ); }
#endif
`;
// the places where three asks for the lamps: the shadow of the sun gets its red edge, and the sky is asked from where this point can see it
const LAMPS = () => { let s = THREE.ShaderChunk.lights_fragment_begin; s = s.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, 'directLight.color *= tinte( $1 );'); if (!s.includes('tinte(')) console.warn('piel: no red edge in the shadows'); return s.replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )', 'getHemisphereLightIrradiance( hemisphereLights[ i ], cieloN )'); };
// what the ground throws back up: without it the underside of a hat, a chin and the inside of a cape go black by day
const SUELO = `
#if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
	irradiance += directionalLights[ 0 ].color * vec3( 0.15, 0.125, 0.095 ) * ( saturate( dot( directionalLights[ 0 ].direction, hemisphereLights[ 0 ].direction ) ) * ( 0.5 - 0.5 * dot( cieloN, hemisphereLights[ 0 ].direction ) ) );
	abajoK = 0.6 * skinK * smoothstep( 0.15, 0.70, 0.5 - 0.5 * dot( cieloN, hemisphereLights[ 0 ].direction ) );
#endif
`;
// after everything: what little light the place itself has does not get into the hollows; what does is coloured by what it bounced off
const OJO = `
      if ( eyeK > 0.5 ) diffuseColor.rgb *= mix( vec3( 0.86, 0.82, 0.79 ), vec3( 0.58 ), irisK );   // a painted iris is as bright as it looks in a photograph with a flash; the white of an eye is not white
`, AFTER = `if ( skinK > 0.01 ) { vec3 sp = reflectedLight.directSpecular; reflectedLight.directSpecular = sp / ( 1.0 + 0.9 * skinK * max( sp.r, max( sp.g, sp.b ) ) ); vec3 dd = reflectedLight.directDiffuse; reflectedLight.directDiffuse = dd / ( 1.0 + 0.55 * skinK * max( max( dd.r, max( dd.g, dd.b ) ) - 0.35, 0.0 ) ); }   // a small lamp close by never burns a hole in a forehead, and a face in full sun keeps its shape
{ float av = 0.12 + 0.88 * aoV;
#ifdef RICO
	vec3 al = material.diffuseColor, a = 2.0404 * al - 0.3324, b = - 4.7951 * al + 0.6417, c = 2.7552 * al + 0.6903, ao3 = max( vec3( av ), ( ( av * a + b ) * av + c ) * av ); if ( skinK > 0.01 ) ao3 = mix( ao3, pow( max( ao3, vec3( 1e-4 ) ), vec3( 0.92, 1.0, 1.02 ) ), skinK ); float nvo = saturate( dot( normal, geometryViewDir ) ), so = saturate( pow( max( nvo + av, 1e-4 ), exp2( - 16.0 * material.roughness - 1.0 ) ) - 1.0 + av );
#else
	vec3 ao3 = av + ( av - av * av ) * 0.6 * material.diffuseColor; float so = av;
#endif
	reflectedLight.indirectDiffuse *= ao3; totalEmissiveRadiance *= mix( vec3( 1.0 ), ao3, apagaK ); reflectedLight.indirectSpecular *= poroK * so;
	if ( castaK > 0.01 ) reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, 0.4 * templa( reflectedLight.indirectSpecular, 1.0 ), castaK );   // the sky on a head of dark hair made it grey
}
`;

// before each kind has its say: how open this point is, and how much the surface bends (1: a cheek, 6: the edge of a nostril)
const ANTES = `aoV = vSo.w; { float bl = dot( vSo.xyz, vSo.xyz ); bentN = bl > 1e-4 ? vSo.xyz * inversesqrt( bl ) : smoothN; if ( faceDirection < 0.0 && dot( bentN, smoothN ) < 0.0 ) { bentN = smoothN; aoV *= 0.75; } aoV = max( aoV, 0.1 ); } telaK = uTela;
#ifdef RICO
 curvK = 1.3;   // how much the skin bends, 1 = a ball of 7 cm: a cheek. Never from the change of the normal on the screen: that is the same all over a triangle, and a face showed them all like cracks
#endif
`;
const SURF = LUZ + `
#ifdef SECO
#define HAIRSHINE SECO
#elif defined( LOCKS )
#define HAIRSHINE 0.45
#else
#define HAIRSHINE 1.0
#endif
varying vec3 vBp; varying vec3 vBn; uniform sampler2D uDet, uDet2;
vec3 upT( vec3 N, float h ) { vec3 a = cross( dFdy( - vViewPosition ), N ), b = cross( N, dFdx( - vViewPosition ) ), v = a * dFdx( h ) + b * dFdy( h ); float l = dot( v, v ); return l > 0.0 ? v * inversesqrt( l ) : vec3( 0.0, 1.0, 0.0 ); }   // the way h grows over the surface
float vh( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float vn( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( vh( i ), vh( i + vec3( 1, 0, 0 ) ), f.x ), mix( vh( i + vec3( 0, 1, 0 ) ), vh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( vh( i + vec3( 0, 0, 1 ) ), vh( i + vec3( 1, 0, 1 ) ), f.x ), mix( vh( i + vec3( 0, 1, 1 ) ), vh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float inR( vec2 u, vec4 r ) { return step( r.x, u.x ) * step( u.x, r.z ) * step( r.y, u.y ) * step( u.y, r.w ); }
vec3 bumpN( vec3 N, vec2 dH, float fd ) { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), a = cross( sy, N ), b = cross( N, sx ); float det = dot( sx, a ) * fd; vec3 v = abs( det ) * N - sign( det ) * ( dH.x * a + dH.y * b ); float l = dot( v, v ); return l > 0.0 ? v * inversesqrt( l ) : N; }
vec2 detH( vec2 uv, vec4 ch ) { vec2 dx = dFdx( uv ), dy = dFdy( uv ); float h = dot( textureGrad( uDet, uv, dx, dy ), ch ); return vec2( dot( textureGrad( uDet, uv + dx, dx, dy ), ch ) - h, dot( textureGrad( uDet, uv + dy, dx, dy ), ch ) - h ); }
float tap( vec2 u, vec2 a, vec2 b, vec4 ch ) { return ch.w > 0.5 ? dot( textureGrad( uDet2, u, a, b ).rgb, ch.rgb ) : dot( textureGrad( uDet, u, a, b ).rgb, ch.rgb ); }
float gH; vec2 detP( vec3 p, float k, vec4 ch ) { vec3 dx = dFdx( p ) * k, dy = dFdy( p ) * k; p *= k; vec3 m = abs( vBn ); bool Y = m.y > max( m.x, m.z ) * 1.15, X = m.x > m.z; vec2 u = Y ? p.xz : X ? p.zy : p.xy, a = Y ? dx.xz : X ? dx.zy : dx.xy, b = Y ? dy.xz : X ? dy.zy : dy.xy; gH = tap( u, a, b, ch ); return vec2( tap( u + a, a, b, ch ) - gH, tap( u + b, a, b, ch ) - gH ); }
// a joint that bends pushes the cloth together on its inner side: folds across the limb, deeper the more it bends. vDobla: two bones blended half and half make a smaller matrix than either, by 1/3 at a right angle, whatever way the cloth faces.
// k: how readily this cloth folds (0: none). Inner side: in front for elbows, hips and waist, behind for knees
void pliega( inout vec3 N, float k, float fd ) {
	float d = k * smoothstep( 0.012, 0.17, vDobla ), in1 = smoothstep( -0.85, 0.35, vBn.z * mix( -1.0, 1.0, smoothstep( 0.66, 0.78, vBp.y ) ) ), f = d * ( 0.12 + 0.88 * in1 );
#ifdef RICO
	float px = length( fwidth( vBp ) ), h = 0.0, r = 0.0;
	if ( f > 0.002 ) { float s = ( vBp.y - max( abs( vBp.x ) - 0.17, 0.0 ) ) * 21.0, t = fract( s + 3.6 * vn( vBp * 9.0 ) + 0.7 * vn( vBp * 26.0 ) ) * 2.0 - 1.0; r = t * t; h = f * 0.0105 * smoothstep( 0.22, 0.80, vn( vBp * 14.0 + 5.0 ) ) * mix( 1.0 - r, 0.5 + 0.5 * cos( 3.14159265 * t ), 0.65 ) * smoothstep( 0.012, 0.004, px ); }
	N = bumpN( N, clamp( vec2( dFdx( h ), dFdy( h ) ), -0.004, 0.004 ), fd ); aoV *= 1.0 - f * ( 0.18 + 0.34 * r * r );
#else
	aoV *= 1.0 - 0.3 * f;
#endif
}
// heavy cloth: long soft folds, weave, colour that wanders, dust at the hem
void cloth( inout vec3 N, inout vec3 c, float k, float fold, float fd, vec4 ch, float sc, float amp ) { vec3 q = vBp; float a = vn( q * vec3( 17.0, 2.6, 17.0 ) + vn( q * 6.0 ) * 1.4 ), b = vn( q * vec3( 43.0, 8.0, 43.0 ) + 9.0 ), h = a * a * 0.0075 * fold + b * 0.0017 * fold; vec2 g = clamp( vec2( dFdx( h ), dFdy( h ) ), -0.004, 0.004 ); g += detP( q, sc, ch ) * amp; N = bumpN( N, g, fd ); c *= mix( 1.0, 0.72 + 0.5 * gH, clamp( amp * 5000.0, 0.0, 1.0 ) );
	float wide = vn( q * 4.3 + 3.0 ), l = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c *= mix( 1.0, ( 0.66 + 0.5 * a ) * ( 0.9 + 0.2 * b ), 0.85 * min( fold, 1.0 ) ); c = mix( c, vec3( l ) * vec3( 1.05, 0.98, 0.9 ), k * ( 0.05 + 0.13 * wide * wide ) ); c *= mix( 1.0, 0.86 + 0.26 * wide, k ); float dust = k * 0.42 * smoothstep( 0.34, 0.04, q.y + 0.12 * vn( q * 11.0 ) ); c = mix( c, vec3( 0.105, 0.082, 0.058 ), dust ); pelusaC = sqrt( max( c, vec3( 0.0004 ) ) ) * ( 0.75 + 0.5 * gH ); }
`;
// ------------------------------------------------------------------ lashes, wet line and shade of the lids: one see-through mesh on the new heads (handoff/personajes/CABEZAS.md)
// u 0..1 lashes (whole part of v: the row, 0 and 1 above, 2 below; the rest: 0 root, 1 tip), 1..2 the wet line, 2..3 the shade of the lids on the ball. uPest: length above, 0 woman .. 1 man, thickness.
// Every hair darkens a pixel by as much of it as it covers, never more: from afar the row melts into a soft line and nothing glitters. Lashes do not shine; the wet line does nothing else.
const PESTANA = `float clase = floor( vPu.x ), raiz = 0.0;
	if ( clase < 0.5 ) { float row = floor( vPu.y ), low = step( 1.5, row ), v = clamp( ( vPu.y - row - 0.02 ) / 0.96, 0.0, 1.0 ), x = vPu.x * mix( mix( 46.0, 41.0, row ), 30.0, low ), aa = max( fwidth( x ), 1e-3 ), al = 0.0, top = mix( uPest.x, 0.72, low ), fat = mix( 0.120, 0.040, low ) * mix( uPest.z, 1.0, 0.4 * low ), c0 = floor( x );
		for ( float i = -3.0; i <= 3.0; i ++ ) { float c = c0 + i, tuft = floor( ( c + row ) / 2.6 ), h = hs( c + 91.0 * row ), h2 = hs( c * 1.7 + 11.0 + row ), h3 = hs( tuft * 3.1 + row * 7.0 ), L = max( top * mix( 0.60, 1.0, h ), 0.05 ), px = mix( c + 0.5 + ( h2 - 0.5 ) * 0.8, ( tuft + 0.5 ) * 2.6 - row + ( h3 - 0.5 ) * 0.8, 0.55 * v ) + ( h - 0.5 ) * 1.1 * v * v, w = fat * max( 1.0 - v / L, 0.0 ) * step( low * 0.22, hs( tuft * 5.3 + 2.0 ) ); al += max( min( x + 0.5 * aa, px + w ) - max( x - 0.5 * aa, px - w ), 0.0 ) / aa; }
		al = mix( al, 2.0 * fat * max( 1.0 - v / ( 0.8 * top ), 0.0 ), smoothstep( 2.0, 4.0, aa ) );   // more hairs in a pixel than are counted: their mean
		diffuseColor = vec4( mix( vec3( 0.011, 0.0072, 0.0055 ), vec3( 0.070, 0.040, 0.025 ), smoothstep( 0.0, 0.8, v ) * mix( 0.22, 1.0, low ) ), min( al * ( 1.0 + mix( 1.1, 0.6, low ) * ( 1.0 - v ) ), 1.0 ) * smoothstep( 0.0, 0.10, vPu.x ) * smoothstep( 1.0, 0.93, vPu.x ) * mix( 1.0, mix( 0.45, 0.20, uPest.y ), low ) ); }
	else if ( clase < 1.5 ) { float m = ( vPu.y - 0.5 ) / 0.26; diffuseColor = vec4( vec3( 0.30, 0.17, 0.14 ), 0.07 * exp( - m * m ) ); raiz = exp( - m * m ); }
	else { float v = clamp( vPu.y, 0.0, 1.0 ), u = 3.0 - vPu.x, lagr = smoothstep( 0.26, 0.13, u ), fuera = smoothstep( 0.90, 1.0, u ); diffuseColor = vec4( 0.034, 0.013, 0.010, 0.06 + 0.42 * exp( - v * v * 60.0 ) + 0.34 * smoothstep( 0.62, 0.0, v ) + 0.24 * smoothstep( 0.78, 1.0, v ) + 0.40 * fuera ); diffuseColor = mix( diffuseColor, vec4( 0.250, 0.085, 0.066, 0.86 ), lagr * ( 1.0 - 0.5 * diffuseColor.a ) ); }      // under the upper lid the ball lies in shade; in the inner corner it goes over into flesh, not along a cut
	if ( diffuseColor.a < 0.004 ) discard;`;
function pestana(m) {
  Object.assign(m, { transparent: true, depthWrite: false, metalness: 0, roughness: 0.08, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.uniforms.uPest ??= { value: new THREE.Vector3(1, 0, 1) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPu = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPu; uniform vec3 uPest; float hs( float x ) { return fract( sin( x * 127.1 + 3.7 ) * 43758.5453 ); }').replace('#include <map_fragment>', PESTANA).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clase > 0.5 && clase < 1.5 ? 0.08 : 1.0;')
      .replace('#include <opaque_fragment>', 'if ( raiz > 0.0 ) { vec3 br = min( totalSpecular * raiz, vec3( 1.5 ) ); float a1 = clamp( diffuseColor.a + dot( br, vec3( 0.333 ) ), 0.004, 1.0 ); outgoingLight = ( totalDiffuse * diffuseColor.a + br ) / a1; diffuseColor.a = a1; } else outgoingLight = totalDiffuse;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'llavise-pestana'; return m;
}
/** Phones: the first heads lose their lower lashes, thinner there than a point of the screen: they came out as loose dots. They are a loose piece of the hair, in the same place on every one of them. */
export function sinBajas(g) {
  const I = g.index, P = g.attributes.position, f = Int32Array.from({ length: P.count }, (_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, C = new Map(); for (let i = 0; i < I.count; i += 3) { const a = r(I.getX(i)); f[r(I.getX(i + 1))] = a; f[r(I.getX(i + 2))] = a; }
  for (let i = 0; i < I.count; i++) { const v = I.getX(i), k = r(v), c = C.get(k) ?? C.set(k, [9, -9, 9, -9, -9]).get(k), x = P.getX(v), y = P.getY(v), z = P.getZ(v); if (x < c[0]) c[0] = x; if (x > c[1]) c[1] = x; if (y < c[2]) c[2] = y; if (y > c[3]) c[3] = y; if (z > c[4]) c[4] = z; }
  const low = new Set(); for (const [k, [x0, x1, y0, y1, z]] of C) { const x = Math.abs(x0 + x1) / 2, y = (y0 + y1) / 2, w = x1 - x0; if (x > 0.027 && x < 0.037 && w > 0.022 && w < 0.033 && y > 1.602 && y < 1.6105 && y1 - y0 < 0.012 && z > 0.044 && z < 0.053) low.add(k); }
  if (low.size) for (let i = 0; i < I.count; i += 3) if (low.has(r(I.getX(i)))) { I.setX(i + 1, I.getX(i)); I.setX(i + 2, I.getX(i)); } return low.size;
}
export function surface(m, kind, extra) { // kind: head | rostro (js/rostro.js) | pestana | hair | pelo | gorro (js/pelos.js) | body | props
  if (kind === 'pestana') return pestana(m);
  const tela = m.userData.tela ??= new THREE.Vector4(...TELAS.pano), full = rico();
  const strands = kind === 'hair' || kind === 'pelo', code = {
    pelo: PELOS.HAIR, gorro: PELOS.CLOTH,
    head: `skinK = 1.0; vec2 fu = vMapUv; eyeK = step( 0.205, fu.x ) * step( fu.x, 0.345 ) * step( 0.845, fu.y ); float mouthK = ( 1.0 - eyeK ) * step( fu.x, 0.23 ) * step( 0.605 + 0.75 * max( 0.0, fu.x - 0.13 ), fu.y );
      #ifdef USE_ROUGHNESSMAP
      hairK = texelRoughness.r * ( 1.0 - eyeK ) * ( 1.0 - mouthK );
      #endif
      skinK = ( 1.0 - eyeK ) * ( 1.0 - mouthK ) * ( 1.0 - hairK ); roughnessFactor = mix( roughnessFactor, 0.75, hairK ); if ( hairK > 0.05 ) { float st = vn( vec3( fu.x * 520.0, fu.y * 26.0, 4.0 ) ) , lk = vn( vec3( fu.x * 90.0, fu.y * 7.0, 8.0 ) ); strand = st * 0.55 + lk * 0.45; diffuseColor.rgb *= mix( 1.0, 0.62 + 0.75 * strand, hairK ); castaK = hairK * smoothstep( 0.20, 0.05, dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) ); normal = bumpN( normal, clamp( vec2( dFdx( st ), dFdy( st ) ) * 0.0003, -0.0005, 0.0005 ) * hairK, faceDirection ); }
      if ( skinK > 0.0 ) { vec2 g = vec2( ( fu.x - 0.49 ) / 0.05, 0.0 ); float mid = exp( - g.x * g.x ), cheek = exp( - pow( ( abs( fu.x - 0.49 ) - 0.085 ) / 0.04, 2.0 ) - pow( ( fu.y - 0.325 ) / 0.03, 2.0 ) ); oilK = max( mid * smoothstep( 0.13, 0.19, fu.y ) * smoothstep( 0.375, 0.35, fu.y ), 0.08 * cheek ); float under = exp( - pow( ( abs( fu.x - 0.49 ) - 0.085 ) / 0.05, 2.0 ) - pow( ( fu.y - 0.305 ) / 0.022, 2.0 ) ); roughnessFactor = mix( roughnessFactor, max( roughnessFactor, 0.72 ), under ); float lip = smoothstep( 1.0, 0.75, length( ( fu - vec2( 0.49, 0.405 ) ) / vec2( 0.045, 0.021 ) ) );
        roughnessFactor = clamp( roughnessFactor, 0.36, 0.62 ) * ( 1.0 - 0.2 * oilK ) * ( 1.0 - 0.3 * lip ) + 0.05; thinK = smoothstep( 0.068, 0.082, abs( vBp.x ) ) * smoothstep( 0.02, 0.0, abs( vBp.z ) - 0.05 ) * step( 1.5, vBp.y ) + 0.35 * smoothstep( 0.022, 0.012, length( fu - vec2( 0.49, 0.345 ) ) ); curvK += 3.6 * min( thinK * 1.6, 1.0 ) + 1.6 * lip;
        poroK = mix( 0.52 + 0.56 * texture2D( uDet, fu * 30.0 ).g, 1.0, 0.8 * lip ); normal = bumpN( normal, detH( fu * 30.0, vec4( 0.0, 1.0, 0.0, 0.0 ) ) * 0.00013 * ( 1.0 - lip ), faceDirection ); float bl = vn( vBp * 60.0 ) - 0.5, br = vn( vBp * 21.0 ) - 0.5; float sl = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( sl ) * vec3( 1.06, 0.99, 0.95 ), 0.10 ); diffuseColor.gb = mix( diffuseColor.gb, max( diffuseColor.gb, diffuseColor.r * vec2( 0.47, 0.28 ) ), 0.8 * ( 1.0 - lip ) ); diffuseColor.rgb *= 1.0 + vec3( 0.03, 0.06, 0.07 ) * bl + vec3( 0.02, 0.05, 0.06 ) * br; }
      if ( eyeK > 0.5 ) { vec2 e = ( fu - vec2( 0.265, 0.93 ) ) / 0.0205; float r = length( e ); // the iris of the picture fills the eye like a doll's: drawn smaller
        { float z = min( IRIS_R, 3.1 / max( r, 0.01 ) ); if ( z > 1.0 ) { diffuseColor.rgb = texture2D( map, vec2( 0.265, 0.93 ) + e * z * 0.0205 ).rgb * diffuse; e *= z; r *= z; } }
        roughnessFactor = 0.045; diffuseColor.rgb *= 1.0 + 1.1 * smoothstep( 1.0, 0.8, r ) * smoothstep( 0.30, 0.45, r ) * smoothstep( -0.5, 0.9, e.y ); diffuseColor.rgb *= mix( vec3( 1.12 ), vec3( 0.88, 0.82, 0.79 ) * mix( 1.0, 0.3, smoothstep( 1.7, 4.0, r ) ), smoothstep( 0.92, 1.08, r ) ) * ( 1.0 - 0.5 * exp( - pow( ( r - 1.0 ) / 0.17, 2.0 ) ) ) * mix( 0.55, 1.0, smoothstep( -2.2, -0.35, e.y ) ); float h = 0.0017 * exp( -0.55 * r * r ); normal = bumpN( smoothN, clamp( vec2( dFdx( h ), dFdy( h ) ), -0.0006, 0.0006 ), faceDirection ); { float il = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, il * vec3( 1.62, 0.90, 0.42 ), IRIS * smoothstep( 1.05, 0.9, r ) ); } totalEmissiveRadiance += uGlow * vec3( 1.0, 0.42, 0.08 ) * 3.0 * smoothstep( 1.4, 0.3, r ); }
      if ( mouthK > 0.5 ) { inK = 1.0; roughnessFactor = 0.42; diffuseColor.rgb *= vec3( 2.1, 1.7, 1.5 ); }`,
    hair: `hairK = 1.0; roughnessFactor = 0.7;
      #ifdef LOCKS
      { float tl = length( vHd ); if ( tl > 1e-6 ) hairT = vHd / tl; } strand = clamp( dot( diffuseColor.rgb, vec3( 0.333 ) ) / LOCKS, 0.0, 1.0 ); diffuseColor.rgb *= vec3( 0.62, 0.55, 0.50 ); normal = normalize( mix( smoothN, normal, 0.25 ) );
      #else
      float st = vn( vec3( ( vBp.x + vBp.y * 0.12 ) * 1500.0, vBp.y * 22.0, vBp.z * 1500.0 ) ), lk = vn( vBp * vec3( 70.0, 8.0, 70.0 ) ); strand = st * 0.6 + lk * 0.4; diffuseColor.rgb = diffuseColor.rgb * ( 0.45 + 0.8 * st + 0.35 * lk ) + vec3( 0.0065, 0.0045, 0.0035 ) * st; normal = bumpN( normal, clamp( vec2( dFdx( st ), dFdy( st ) ) * 0.0004, -0.0006, 0.0006 ), faceDirection );
      #endif
      { vec3 c0 = diffuseColor.rgb; diffuseColor.rgb = moreno( c0 );
      #ifdef LOCKS
      float claro = smoothstep( 0.16, 0.42, LOCKS ); diffuseColor.rgb = mix( diffuseColor.rgb, c0, claro ); castaK *= 1.0 - claro; peloK *= 1.0 - claro;      // the shade between the locks of a white head is no black hair: it came out as bald patches
      #endif
      }
`,
    body: `
      #ifdef DENSE
      if ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.35; // the inside of a sleeve or a collar, seen through its opening
      #endif
      diffuseColor.rgb *= mix( vec3( 1.0 ), TINT, step( diffuseColor.g * 2.5, diffuseColor.r ) ); 
      #ifdef HAND_L
      float hand = max( inR( vMapUv, HAND_L ), inR( vMapUv, HAND_R ) );
      #else
      float hand = smoothstep( HANDX, HANDX + 0.012, abs( vBp.x ) ) * smoothstep( 1.12, 1.08, vBp.y );
      #endif
      float warm = smoothstep( 0.02, 0.10, diffuseColor.r - diffuseColor.b ) * step( diffuseColor.b * 1.02, diffuseColor.g ), mano = hand; if ( uBare > 1.5 ) hand = max( hand, warm * smoothstep( 0.2, 0.3, vBp.y ) ); skinK = hand * warm;      // uBare 1: bare arms, 2: whatever is skin
      { float arm = skinK; if ( uBare > 0.5 ) arm = warm * max( hand, smoothstep( 0.30, 0.52, abs( vBp.x ) ) ); diffuseColor.rgb *= mix( vec3( 1.0 ), uHand.rgb, arm );
        if ( uHand.w * skinK > 0.01 ) { float sp = smoothstep( 0.70, 0.80, vn( vBp * 190.0 ) ) * vn( vBp * 41.0 + 7.0 ), ve = abs( vn( vBp * vec3( 62.0, 48.0, 62.0 ) + 3.0 ) * 2.0 - 1.0 ); diffuseColor.rgb *= 1.0 - uHand.w * skinK * ( 0.55 * sp * vec3( 0.7, 1.0, 1.1 ) + 0.16 * smoothstep( 0.16, 0.0, ve ) * vec3( 1.2, 0.8, 0.5 ) ); } }
      #ifdef SHOE_L
      float sole = max( inR( vMapUv, SHOE_W ), inR( vMapUv, SHOE_T ) ), shoe = max( sole, SHOE_K * max( inR( vMapUv, SHOE_L ), inR( vMapUv, SHOE_R ) ) );
      #else
      float sole = 0.0, shoe = smoothstep( 0.13, 0.09, vBp.y ) * step( dot( diffuseColor.rgb, vec3( 0.33 ) ), 0.12 ) * step( diffuseColor.r - diffuseColor.g, 0.03 );
      #endif
      #ifdef ESPE
      // Espe wears four cloths in one picture: waxed cotton, canvas trousers, wool socks, and the tape that shines at night
      bool zLeg = vMapUv.y > 0.56 && abs( vMapUv.x - 0.505 ) > 0.2, zSock = zLeg && vMapUv.y > 0.8575, zKnit = ( vMapUv.y > 0.75 || vMapUv.y < 0.075 ) && abs( vMapUv.x - 0.5 ) < 0.14 && diffuseColor.r < 0.1; float zTape = zLeg ? 0.0 : smoothstep( 0.30, 0.42, diffuseColor.b );
      vec4 zCh = zSock || zKnit ? vec4( 1.0, 0.0, 0.0, 1.0 ) : zLeg ? vec4( 0.8, 0.0, 0.2, 0.0 ) : vec4( 0.25, 0.0, 0.75, 0.0 ); float zSc = zSock || zKnit ? 26.0 : zLeg ? 30.0 : 44.0, zAmp = ( zSock || zKnit ? 0.00036 : zLeg ? 0.0002 : 0.00012 ) * ( 1.0 - zTape ), zR = mix( zSock || zKnit ? 1.0 : zLeg ? 0.92 : 0.80, 0.42, zTape );
      #endif
      if ( uTinte.w > 0.5 ) { vec3 lu = vec3( 0.3, 0.59, 0.11 ), dy = vBp.y < uTinteB.w && abs( vBp.x ) < 0.25 ? uTinteB.rgb : uTinte.rgb; float q = ( dot( diffuseColor.rgb, lu ) + 0.008 ) / ( dot( textureLod( map, vMapUv, 5.0 ).rgb, lu ) + 0.008 ); if ( uTinte.w > 1.5 && uTinte.w < 2.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62 ) * clamp( q, 0.5, 1.2 ), step( diffuseColor.g * 2.2, diffuseColor.r ) * step( 0.03, diffuseColor.r ) * ( 1.0 - max( max( hand, shoe ), skinK ) ) );      /* the red tie of that body becomes shirt */ if ( abs( uTinte.w - 1.25 ) < 0.1 ) diffuseColor.rgb = mix( diffuseColor.rgb, uTinteB.rgb * clamp( q, 0.5, 1.6 ), shoe * ( 1.0 - max( hand, skinK ) ) );      /* and the shoes */ float si = uTinte.w > 2.5 ? ( vBp.y < uTinteB.w ? 1.0 - smoothstep( 0.020, 0.036, dot( textureLod( map, vMapUv, 4.0 ).rgb, lu ) ) : step( diffuseColor.g * 2.2, diffuseColor.r ) ) : uTinte.w > 1.5 ? 1.0 - smoothstep( 0.10, 0.22, dot( diffuseColor.rgb, lu ) ) : 1.0; if ( uTinte.w > 2.5 ) { float u = ( vBp.y < uTinteB.w ? atan( vBp.x - sign( vBp.x ) * 0.10, vBp.z ) * 0.085 : atan( vBp.x, vBp.z ) * 0.15 ) * 62.0, fu = fwidth( u ); dy *= 1.0 - vec3( 0.62, 0.52, 0.34 ) * ( 1.0 - smoothstep( 0.07, 0.07 + fu, abs( fract( u ) - 0.5 ) ) ) * clamp( 1.6 - fu * 2.5, 0.0, 1.0 ); }      /* pyjamas have stripes */ diffuseColor.rgb = mix( diffuseColor.rgb, dy * clamp( mix( 1.0, q, 0.7 ), 0.45, 1.5 ), si * ( 1.0 - max( max( hand, shoe ), skinK ) ) ); }      // a body dyed for somebody (TINTES in js/nuevos.js): the weave and the seams stay, as light and dark
      fuzzK = ( 1.0 - hand ) * ( 1.0 - shoe ) * FUZZ;
      #ifdef ESPE
      bandaK = zTape * uBanda; fuzzK *= 1.0 - zTape; diffuseColor.rgb *= 1.0 - 0.3 * zTape;
      #endif
      if ( skinK > 0.01 ) { roughnessFactor = mix( roughnessFactor, 0.5, skinK ); oilK = 0.1; curvK += 2.7 * step( 0.5, mano ); normal = bumpN( normal, detP( vBp, 46.0, vec4( 0.0, 1.0, 0.0, 0.0 ) ) * 0.00009, faceDirection ); if ( uHand.w > 0.01 ) normal = bumpN( normal, detP( vBp, 34.0, vec4( 0.0, 1.0, 0.0, 1.0 ) ) * 0.00022 * uHand.w * skinK, faceDirection ); }
      roughnessFactor = mix( roughnessFactor, mix( SHOE_G, 0.86, sole ), shoe ); pliega( normal, ( 1.0 - hand ) * ( 1.0 - shoe ) * ( 1.0 - skinK ), faceDirection ); if ( hand < 0.5 && shoe < 0.5 ) { cloth( normal, diffuseColor.rgb, FUZZ, FOLD, faceDirection, FAB ); roughnessFactor = clamp( ROUGH + 0.25 * ( 0.5 - gH ), 0.2, 1.0 ); }
      if ( shoe > 0.5 ) { normal = bumpN( normal, detP( vBp, 26.0, vec4( 0.0, 1.0, 0.0, 1.0 ) ) * 0.00012, faceDirection ); }
      if ( hand > 0.5 && warm < 0.5 ) { normal = bumpN( normal, detP( vBp, 26.0, vec4( 0.0, 1.0, 0.0, 1.0 ) ) * 0.00010, faceDirection ); roughnessFactor = 0.5; }`,
    props: `fuzzK = smoothstep( 0.62, 0.78, vPbr.x ) * ( 1.0 - step( 0.1, vPbr.y ) ) * ( 1.0 - min( vPbr.z * 4.0, 1.0 ) ); vec2 ce = floor( vMapUv * 8.0 ); float id = ( 7.0 - ce.y ) * 8.0 + ce.x; bool kn = id == KNIT, raso = id == RASO; if ( raso && vPbr.y < 0.1 ) fuzzK = 1.0; telaK = raso ? T_RASO : kn ? T_PUNTO : id == LANA ? T_LANA : id == ARPILLERA ? T_LINO : vPbr.x > 0.9 ? T_LANA : uTela; if ( fuzzK > 0.1 ) cloth( normal, diffuseColor.rgb, fuzzK, step( 0.815, vPbr.x ) * step( vPbr.x, 0.985 ), faceDirection, kn ? vec4( 1.0, 0.0, 0.0, 1.0 ) : vec4( 0.85, 0.0, 0.15, 0.0 ), kn ? 17.0 : 34.0, kn ? 0.00055 : 0.00022 ); else if ( id == HIDE ) { normal = bumpN( normal, detP( vBp, 24.0, vec4( 0.0, 1.0, 0.0, 1.0 ) ) * 0.00009, faceDirection ); diffuseColor.rgb *= 0.75 + 0.4 * gH; roughnessFactor = clamp( roughnessFactor + 0.2 * ( 0.6 - gH ), 0.2, 1.0 ); } pliega( normal, max( fuzzK, id == HIDE ? 0.7 : 0.0 ) * smoothstep( 0.80, 0.95, vBp.y ), faceDirection );`   // sleeves and trunk: what hangs lower has folds of its own
  }[kind] ?? extra.code + OJO;      // js/rostro.js brings its own words
  // bones from 80 on are knots of hanging cloth (KB in js/people.js): they turn for other reasons than a joint
  m.onBeforeCompile = s => {
    s.uniforms.uTela = { value: tela }; s.uniforms.uBanda = BANDA; s.uniforms.uDet = { value: detailTex() }; s.uniforms.uDet2 = { value: detailTex(true) }; if (kind === 'head') s.uniforms.uGlow = m.userData.glow; if (kind === 'body') { s.uniforms.uHand = { value: new THREE.Vector4(1, 1, 1, 0) }; s.uniforms.uBare = { value: 0 }; s.uniforms.uTinte = { value: new THREE.Vector4(0, 0, 0, 0) }; s.uniforms.uTinteB = { value: new THREE.Vector4() }; } extra?.(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp; varying vec3 vBn; attribute vec4 sombra; varying vec4 vSo; varying float vDobla;' + (strands ? '\n#ifdef LOCKS\nattribute vec4 hdir; varying vec3 vHd;\n#endif' : '')).replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n { vec4 so = vec4( sombra.xyz, 0.0 );\n#ifdef USE_SKINNING\n so = skinMatrix * so;\n#endif\n vSo = vec4( normalMatrix * so.xyz, sombra.w ); vDobla = 0.0;\n#ifdef USE_SKINNING\n mat3 A = mat3( skinMatrix ), B = mat3( boneMatX ); vDobla = clamp( 1.0 - ( dot( A[ 0 ], A[ 0 ] ) + dot( A[ 1 ], A[ 1 ] ) + dot( A[ 2 ], A[ 2 ] ) ) / max( dot( B[ 0 ], B[ 0 ] ) + dot( B[ 1 ], B[ 1 ] ) + dot( B[ 2 ], B[ 2 ] ), 1e-6 ), 0.0, 1.0 );' + (kind === 'body' || kind === 'ropa' ? ' if ( max( skinIndex.x, skinIndex.y ) > 79.5 ) vDobla = 0.0;' : '') + '\n#endif\n }' + (strands ? '\n#ifdef LOCKS\n { vec4 hd = vec4( hdir.xyz, 0.0 );\n#ifdef USE_SKINNING\n hd = skinMatrix * hd;\n#endif\n vHd = ( modelViewMatrix * hd ).xyz; }\n#endif' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n vBp = position; vBn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + AFTER.replace('apagaK', kind === 'props' ? '0.0' : '1.0') + (kind === 'head' ? ' if ( eyeK > 0.5 ) { vec3 ry = reflect( - geometryViewDir, normal ); float gl = smoothstep( 0.955, 0.975, dot( ry, normalize( vec3( -0.42, 0.62, 0.66 ) ) ) ) + 0.25 * smoothstep( 0.965, 0.985, dot( ry, normalize( vec3( 0.40, -0.25, 0.88 ) ) ) ); reflectedLight.directSpecular += gl * 0.5 * ( irradiance + iblIrradiance + 0.15 * reflectedLight.directDiffuse ); }\n' : '') + ' if ( inK > 0.5 ) { reflectedLight.indirectSpecular = vec3( dot( reflectedLight.indirectSpecular, vec3( 0.333 ) ) ) * vec3( 0.12, 0.085, 0.08 ); reflectedLight.directSpecular *= 0.4; }').replace('#include <lights_physical_pars_fragment>', SURF + (extra?.decl ?? '') + (kind === 'head' ? 'uniform float uGlow;\n' : kind === 'body' ? 'uniform vec4 uHand, uTinte, uTinteB; uniform float uBare;\n' : strands ? '#ifdef LOCKS\nvarying vec3 vHd;\n#endif\n' : '') + LIT)
      .replace('#include <map_fragment>', kind === 'pelo' ? PELOS.STRANDS : '#include <map_fragment>\n' + (kind === 'hair' ? '#ifndef LOCKS\n#ifdef RICO\n{ float sn = vn( vec3( vMapUv * vec2( 700.0, 500.0 ), 3.0 ) ); diffuseColor.a = clamp( diffuseColor.a * 1.3 - ( 1.0 - diffuseColor.a ) * 0.8 * sn, 0.0, 1.0 ); }\n#else\n{ vec2 tx = vec2( textureSize( map, 0 ) ), ex = dFdx( vMapUv ) * tx, ey = dFdy( vMapUv ) * tx; diffuseColor.a = min( diffuseColor.a * ( 1.0 + 0.15 * max( 0.5 * log2( max( max( dot( ex, ex ), dot( ey, ey ) ), 1e-6 ) ), 0.0 ) ), 1.0 ); }   // phones: no noise in the edge, nothing would smooth it there and lashes break into dots; a hair thinner than a texel keeps its width\n#endif\n#elif defined( SECO ) && defined( RICO )\nif ( vMapUv.y < 0.5 ) { vec4 lj = textureLod( map, vMapUv, 3.0 ); float bo = saturate( ( textureLod( map, vMapUv, 4.6 ).a - 0.5 ) / 0.42 ), he = dot( diffuseColor.rgb / max( diffuse, vec3( 1e-3 ) ), vec3( 0.333 ) ) / max( dot( lj.rgb, vec3( 0.333 ) ) / max( lj.a, 0.1 ), 1e-3 ), sn = vn( vec3( vMapUv * vec2( 900.0, 420.0 ), 3.0 ) ); diffuseColor.a *= smoothstep( -0.10, 0.10, bo - 0.85 * saturate( 0.5 - 1.7 * ( he - 1.0 ) + 0.5 * ( sn - 0.5 ) ) ); }   // the edge of the cap goes out lock by lock, over some six millimetres: cut along a line it was a cap\n#endif' : kind === 'head' ? '#ifdef RIM\n if ( vBp.z < -0.12 && vBp.y < 1.375 + 0.05 * vn( vec3( vBp.x * 260.0, 1.0, 2.0 ) ) ) discard;\n#endif' : ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n smoothN = nonPerturbedNormal;\n' + ANTES + (strands || kind === 'head' ? 'hairT = normalize( ( viewMatrix * vec4( normalize( vec3( vBp.x * 2.0, -1.0, ( vBp.z - 0.02 ) * 2.0 ) ), 0.0 ) ).xyz ); hairT = normalize( hairT - smoothN * dot( hairT, smoothN ) );' : '') + (kind === 'head' ? '\n#ifndef DENSE\n if ( vMapUv.y > 0.46 && ! ( vMapUv.x < 0.36 && vMapUv.y > 0.605 + 0.75 * max( 0.0, vMapUv.x - 0.13 ) ) ) normal = normalize( mix( normal, smoothN, smoothstep( 0.46, 0.53, vMapUv.y ) ) );\n#endif\n' : '') + '{' + code + '}' + (kind === 'props' || kind === 'body' ? ' if ( telaK.z > 0.0 ) hairT = upT( smoothN, vBp.y );' : ''));
    if (VE) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = ${VE};\n#include <opaque_fragment>`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'vec3 cieloN = normalize( normal + bentN * 0.7 );\n' + LAMPS() + SUELO);
    if (kind === 'pelo') { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat strand0 = 0.5; vec2 haz = vec2( 0.0 );'); }
  };
  if (full) m.defines = { ...m.defines, RICO: '' }; if (kind === 'pelo') m.defines = { ...m.defines, LOCKS: '1.0' }; m.defines = { ...m.defines, HANDX: '0.555', FUZZ: '1.0', FOLD: '0.35', TINT: 'vec3( 1.0 )', FAB: FABRIC.twill, ROUGH: '0.88', IRIS: '0.65', IRIS_R: '1.24', KNIT: cell('knit'), HIDE: cell('leather') }; if (kind === 'props') Object.assign(m.defines, { RASO: cell('satin'), LANA: cell('wool'), ARPILLERA: cell('burlap'), T_RASO: v4('raso'), T_PUNTO: v4('punto'), T_LANA: v4('lana'), T_LINO: v4('lino') }); m.customProgramCacheKey = () => 'llavise-' + kind; return m;
}
export const FABRIC = { twill: 'vec4( 0.85, 0.0, 0.15, 0.0 ), 34.0, 0.00022', linen: 'vec4( 0.0, 0.0, 1.0, 0.0 ), 30.0, 0.00022', knit: 'vec4( 1.0, 0.0, 0.0, 1.0 ), 17.0, 0.0005', nylon: 'vec4( 0.0, 0.0, 1.0, 1.0 ), 52.0, 0.000035' };
