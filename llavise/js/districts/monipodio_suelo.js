// The floor of Monipodio's courtyard: scrubbed brick with water on it. The only floor in the game that shines.
// A standard material (so the lamps light it as they light everything) with three things of its own:
//   how wet each spot is     assets/monipodio/suelo_m.webp, the whole floor once: puddles, what the mop left, a drawn edge before the newspapers
//   where the water stays    the height of the bricks: the joints fill first and are flat; the tops keep a skin of water that follows the clay
//   what it reflects         the mirror picture of gfx (medium and up), blurred downwards as wet stone does it; on the low setting a cube picture
//                            of the courtyard (cubo.webp), bent to the size of the room. That one has the lamps and the walls, and no people.
// The pictures are drawn by tools/monipodio/suelo.py, the cube by tools/monipodio/cubo.mjs (again whenever the lamps or the walls of the courtyard change).
//   const S = await makeSuelo(w, { rect, wet, y, room: [x0, y0, z0, x1, y1, z1] });   rect: all of the brick, wet: the part that is scrubbed
//   S.mesh, S.mat        S.on(true | false)   mirror on (only one sheet of the level has it: the caller gives it back to the river)
//   S.mirror             what gfx.reflect has to be while the courtyard is the one that shines (null on the low setting)
//   S.step(x, z, yaw)    a sandy footprint on the clean floor. S.mop(x, z, r) wipes those within r. S.tick(dt)
import * as THREE from 'three';
import { Q } from '../core.js';
import { Asoma } from '../asoma.js';

const BASE = new URL('../../assets/monipodio/', import.meta.url), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TEX = new Map();
export function tex(file, { srgb = false, repeat = true, small = Q.level === 'low' } = {}) {
  const key = file + srgb + repeat; let t = TEX.get(key); if (t) return t;
  t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.level === 'low' ? 4 : 12; t.name = 'monipodio:' + file;
  t.ready = fetch(new URL(file, BASE)).then(r => r.blob()).then(async b => {
    let im = await createImageBitmap(b, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); if (small && im.width > 1024) { const s = 1024 / im.width, q = await createImageBitmap(im, { resizeWidth: 1024, resizeHeight: Math.round(im.height * s), resizeQuality: 'high' }); im.close(); im = q; }
    t.image = im; t.flipY = false; t.needsUpdate = true; return t; }).catch(e => { console.warn('monipodio: no picture', file, e); return t; });
  TEX.set(key, t); return t;
}
/** Free the pictures: when the level goes. */
export function dropTex() { for (const t of TEX.values()) { t.image?.close?.(); t.dispose(); } TEX.clear(); }

export async function makeSuelo(w, { rect, wet, y = 0.012, room }) {
  const { x0, z0, x1, z1 } = wet, gfx = w.gfx, W = x1 - x0, D = z1 - z0, c = tex('suelo_c.webp', { srgb: true }), h = tex('suelo_h.webp'), m = tex('suelo_m.webp', { repeat: false }); await Promise.all([c.ready, h.ready, m.ready]);
  const U = { reflMatrix: { value: new THREE.Matrix4() }, tRefl: { value: null }, useRefl: { value: 0 }, time: { value: 0 }, camPos: { value: V() }, skyCol: { value: new THREE.Color() },
    tH: { value: h }, tM: { value: m }, tCube: { value: null }, area: { value: new THREE.Vector4(x0, z0, 1 / W, 1 / D) }, r0: { value: V(room[0], room[1], room[2]) }, r1: { value: V(room[3], room[4], room[5]) }, eye: { value: V((room[0] + room[3]) / 2, 1.5, (room[2] + room[5]) / 2) }, texel: { value: new THREE.Vector2(1 / 1024, 1 / 614) } };
  const mat = new THREE.MeshStandardMaterial({ name: 'suelo', map: c, roughness: 0.8, metalness: 0, envMapIntensity: 0.35 }); mat.userData.own = true; mat.uniforms = U;      // gfx writes the mirror's matrix in mat.uniforms
  mat.defines = { ...(mat.defines ?? {}), TAPS: Q.level === 'med' ? 6 : 12 };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec4 vRP; uniform mat4 reflMatrix;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vRP = reflMatrix * vec4( vWP, 1.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec4 vRP; uniform sampler2D tH, tM, tRefl; uniform samplerCube tCube; uniform vec4 area; uniform vec3 r0, r1, eye; uniform float useRefl, time; uniform vec2 texel;
      float gWet, gFlat, gMop; vec3 gN;`)
      .replace('#include <map_fragment>', `
      vec2 mUv = ( vWP.xz - area.xy ) * area.zw; mUv.y = 1.0 - mUv.y; vec3 M = texture2D( tM, mUv ).rgb; vec4 B = texture2D( map, vMapUv ), H = texture2D( tH, vMapUv );
      vec2 far2 = vMapUv * 0.173 + 0.31; float big = texture2D( tH, far2 ).b;                                   // the same picture, large: breaks the repeat
      float level = mix( -0.12, 0.34, smoothstep( 0.35, 0.8, M.r ) ) + 0.55 * smoothstep( 0.8, 1.0, M.r );       // how high the water stands on the bricks
      gFlat = smoothstep( -0.10, 0.12, level - H.b + 0.16 ); gWet = clamp( M.r * 1.5, 0.0, 1.0 ); gWet = max( gWet * mix( 0.78, 1.0, M.g ), gFlat * step( 0.02, M.r ) ); gMop = M.g;
      vec3 brick = B.rgb * mix( 0.84, 1.12, M.b ) * mix( 0.93, 1.06, big ); float dark = mix( 1.0, 0.50, gWet ); vec3 soak = pow( brick, vec3( 1.0 + 0.45 * gWet ) ) * mix( 1.0, 0.86, gWet );
      diffuseColor.rgb = mix( soak, soak * vec3( 0.62, 0.56, 0.56 ), gFlat * 0.7 );`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix( 0.82, mix( 0.30 - 0.10 * ( gMop - 0.5 ), 0.055, gFlat ), gWet );`)
      .replace('#include <normal_fragment_maps>', `
      vec2 nx = H.rg * 2.0 - 1.0; float rip = 0.0; vec2 wv = vec2( sin( vWP.x * 9.0 + time * 0.9 + sin( vWP.z * 7.0 ) ), cos( vWP.z * 8.0 - time * 0.8 + sin( vWP.x * 6.0 ) ) ) * 0.0022;
      vec2 mp = vec2( dFdx( gMop ), dFdy( gMop ) ); nx *= mix( 1.0, 0.52, gWet ); nx = mix( nx, wv, gFlat ); nx += ( gMop - 0.5 ) * vec2( 0.012, 0.02 ) * gWet;
      gN = normalize( vec3( nx.x, 1.0, - nx.y ) ); normal = normalize( ( viewMatrix * vec4( gN, 0.0 ) ).xyz );`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular = min( reflectedLight.directSpecular * mix( 0.8, 0.3, useRefl ), vec3( 0.34 ) );      // the lamps themselves are in the mirror; without this the night sky left a white hole in the floor`)
      .replace('#include <opaque_fragment>', `
      { vec3 V3 = normalize( cameraPosition - vWP ); float ct = clamp( dot( V3, gN ), 0.0, 1.0 ), cg = clamp( V3.y, 0.02, 1.0 ); float F = 0.035 + 0.965 * pow( 1.0 - mix( cg, ct, 0.5 ), 4.2 ); vec3 R = vec3( 0.0 );
        float dist = length( cameraPosition - vWP ), blur = mix( 0.022, 0.0035, gFlat ) + 0.010 * abs( gMop - 0.5 ) * ( 1.0 - gFlat );
        if ( useRefl > 0.5 ) {
          vec2 uv0 = vRP.xy / vRP.w, tilt = gN.xz * mix( 0.42, 0.30, gFlat ); vec2 vs = vec2( dot( tilt, normalize( vec2( - V3.z, V3.x ) + 1e-5 ) ), dot( tilt, normalize( V3.xz + 1e-5 ) ) ) / max( 1.0, dist * 0.45 );
          uv0 += vec2( vs.x, vs.y * 1.6 ); float a0 = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), sum = 0.0;
          for ( int i = 0; i < TAPS; i ++ ) { float t = ( float( i ) + a0 ) / float( TAPS ), q = t * 2.0 - 1.0, wg = exp( - q * q * 2.0 ); vec2 o = vec2( sin( ( float( i ) + a0 ) * 2.4 ) * 0.22, q ) * blur * ( 0.6 + 2.2 / ( 1.0 + dist * 0.25 ) ); vec3 k = textureLod( tRefl, clamp( uv0 + o, 0.002, 0.998 ), 0.0 ).rgb; R += min( k, vec3( 6.0 ) ) * wg; sum += wg; } R /= sum;
        }
        #ifdef CUBO
        else { vec3 r = reflect( - V3, normalize( mix( vec3( 0.0, 1.0, 0.0 ), gN, 0.55 ) ) ); vec3 a = ( r1 - vWP ) / r, b = ( r0 - vWP ) / r, t3 = max( a, b ); float t = min( min( t3.x, t3.y ), t3.z ); vec3 q = vWP + r * t - eye; q.x = - q.x; R = textureLod( tCube, q, mix( 2.4, 0.6, gFlat ) ).rgb; R *= R * 8.0; }
        #endif
        float k = F * smoothstep( 0.05, 0.6, gWet ); outgoingLight = outgoingLight * ( 1.0 - k * 0.85 ) + R * k * 1.15; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'suelo' + Q.level; mat.addEventListener('dispose', dropTex);      // the level goes: its pictures go too
  const RW = rect.x1 - rect.x0, RD = rect.z1 - rect.z0, g = new THREE.PlaneGeometry(RW, RD, 1, 1).rotateX(-Math.PI / 2), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) { const X = p.getX(i), Z = p.getZ(i); uv.setXY(i, X / 2.24, -Z / 2.24); }
  const mesh = new THREE.Mesh(g, mat); mesh.position.set((rect.x0 + rect.x1) / 2, y, (rect.z0 + rect.z1) / 2); mesh.receiveShadow = true; mesh.name = 'suelo'; gfx.world.add(mesh); gfx.waters.push(mesh);
  const S = { mesh, mat, U, on(v) { U.useRefl.value = v && gfx.reflect ? 1 : 0; if (gfx.reflect) { U.tRefl.value = gfx.reflect.rt.texture; U.texel.value.set(1 / gfx.reflect.rt.width, 1 / gfx.reflect.rt.height); } } };
  // ---- the cube picture, for the low setting: six faces side by side, each value the root of the light over eight
  if (!Q.reflect) {
    const t = new THREE.CubeTexture(); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.name = 'monipodio:cubo'; mat.defines.CUBO = 1; mat.customProgramCacheKey = () => 'suelo-cubo'; mat.addEventListener('dispose', () => t.dispose());
    try { const b = await (await fetch(new URL('cubo.webp', BASE))).blob(), o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }; t.images = await Promise.all([0, 1, 2, 3, 4, 5].map(i => createImageBitmap(b, i * 128, 0, 128, 128, o))); t.needsUpdate = true; U.tCube.value = t; } catch (e) { console.warn('monipodio: no cube picture', e); }
  }
  if (gfx.reflect) { S.mirror = { ...gfx.reflect, mesh, y, asoma: new Asoma(gfx.renderer) }; S.mirror.asoma.add(mesh); mat.addEventListener('dispose', () => S.mirror.asoma.dispose()); } else S.mirror = null;
  // ---- footprints: sand on the clean brick
  const n = 24, cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'), rn = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 900; i++) { const v = rn(), u = rn() * 2 - 1, sole = v < 0.62, hw = sole ? 23 * Math.sin(Math.PI * Math.min(1, v / 0.62 * 0.86 + 0.12)) ** 0.6 : 16 * Math.sin(Math.PI * Math.min(1, (v - 0.70) / 0.30)) ** 0.5; if (!(hw > 0)) continue; x.fillStyle = `rgba(${190 + rn() * 40 | 0},${165 + rn() * 35 | 0},${120 + rn() * 30 | 0},${0.12 + rn() * 0.4})`; x.beginPath(); x.arc(32 + u * hw, 6 + v * 116, 0.7 + rn() * 2, 0, 7); x.fill(); }
  const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; const fm = new THREE.MeshStandardMaterial({ map: ft, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); fm.userData.own = true;
  const feet = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.115, 0.27).rotateX(-Math.PI / 2), fm, n), P = Array.from({ length: n }, () => ({ k: 0, x: 0, z: 0, a: 0, off: 0 })), M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = V(0, 1, 0), s3 = V(), p3 = V(); let at = 0; feet.frustumCulled = false; feet.receiveShadow = true; w.root.add(feet);
  const put = i => { const f = P[i]; feet.setMatrixAt(i, M4.compose(p3.set(f.x, y + 0.004, f.z), q4.setFromAxisAngle(up, f.a), s3.setScalar(Math.max(1e-4, f.k)))); feet.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) put(i);
  S.step = (X, Z, a) => { if (X < x0 || X > x1 || Z < z0 || Z > z1) return; const f = P[at]; f.x = X; f.z = Z; f.a = a + Math.PI; f.k = 1; f.off = 0; put(at); at = (at + 1) % n; };
  S.mop = (X, Z, r = 0.8) => { let c = 0; P.forEach((f, i) => { if (f.k > 0 && !f.off && Math.hypot(f.x - X, f.z - Z) < r) { f.off = 1; c++; } }); return c; };
  S.feet = () => P.filter(f => f.k > 0 && !f.off);
  S.tick = dt => { P.forEach((f, i) => { if (f.off && f.k > 0) { f.k = Math.max(0, f.k - dt * 2.5); put(i); } }); };
  return S;
}
