// What is in Monipodio's house. Two sheets of our own, baked by tools/monipodio:
//   ajuar.glb + ajuar*.webp   bench, broken jars, pot, practice swords, cork shields, chest, basket, basin, mop, pail, folding chair, book, peephole, mats
//   ropa.glb                  the washing and the blanket of the bench: cloth that was let fall
//   papel.webp                newspapers (cells 0-3), the print of the Virgin (4), the notice of the house (5)
// const C = await cosas(w):
//   C.put(name, x, y, z, rotDeg, { tint, lean, k, solid })   a thing in its place (merged with the level)     C.free(name, tint) a loose Mesh of it
//   C.hoja(cell, w, h)   a sheet of paper lying on y 0, C.papeles(list) many of them merged: [{ x, z, r, cell, y, wet }]
//   C.tender([ax, y, az], [bx, y, bz], sag, [[name, tint, gap] ...], from)   a line with washing on it, that moves in the air
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three-addons/utils/BufferGeometryUtils.js';
import { Q } from '../core.js';
import { tex } from './monipodio_suelo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, UP = V(0, 1, 0), { sin, cos, hypot, atan2 } = Math;
async function glb(file) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../../vendor/three-addons/loaders/GLTFLoader.js'), import('../../vendor/three-addons/libs/meshopt_decoder.module.js')]);
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const g = await l.loadAsync(new URL('../../assets/monipodio/' + file, import.meta.url).href), P = {}; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, n = q.attributes.position.count, T = q.attributes._tinta, G = new THREE.BufferGeometry(), f = (a, k) => { const out = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(out, k); };
    G.setAttribute('position', f(q.attributes.position, 3)); G.setAttribute('normal', f(q.attributes.normal, 3)); G.setAttribute('uv', f(q.attributes.uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); G.setIndex([...q.index.array]); G.applyMatrix4(o.matrixWorld); if (T) G.userData.tinta = Array.from({ length: n }, (_, i) => T.getX(i) > 0.5); P[o.name] = G; });
  return P;
}
/** Light goes through a hung sheet: the face that looks away from the lamp gets a part of it (and no shine). */
const deja = (s, k) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `float dotRaw = dot( geometryNormal, directLight.direction ), dotNL = max( saturate( dotRaw ), - dotRaw * ${k} );`).replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += step( 0.02, dotRaw ) * irradiance *')); };

export async function cosas(w) {
  const low = Q.level === 'low', [A, R] = await Promise.all([glb('ajuar.glb'), glb('ropa.glb')]), r = tex('ajuar_r.webp', { repeat: false }), pap = tex('papel.webp', { srgb: true, repeat: false });
  const own = m => { m.userData.own = true; return m; }, map = tex('ajuar.webp', { srgb: true, repeat: false }), nm = tex('ajuar_n.webp', { repeat: false }); await Promise.all([r.ready, pap.ready, map.ready, nm.ready]);
  const M = own(new THREE.MeshStandardMaterial({ name: 'ajuar', map, normalMap: nm, aoMap: r, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, vertexColors: true }));
  const papel = own(new THREE.MeshStandardMaterial({ name: 'papel', map: pap, roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }));
  const C = { A, R, M, papel, time: { value: 0 } };
  const pick = n => (low && A[n + '_l']) || A[n];
  const tinted = (g, hex) => { const q = g.clone(), c = new THREE.Color(hex ?? 0xffffff), a = q.attributes.color, T = g.userData.tinta; for (let i = 0; i < a.count; i++) if (!T || T[i]) a.setXYZ(i, c.r, c.g, c.b); return q; };
  C.free = (name, tint = null, full = false) => { const g = (full ? A[name] : pick(name)) ?? R[name], m = new THREE.Mesh(tint == null ? g : tinted(g, tint), A[name] ? M : C.tela); m.castShadow = m.receiveShadow = true; return m; };
  C.put = (name, x, y, z, rot = 0, { tint = null, lean = [0, 0], k = 1, solid = null, nav = true } = {}) => { const g = new THREE.Group(), m = new THREE.Mesh(tint == null ? pick(name) : tinted(pick(name), tint), M); m.rotation.set(lean[0] * RAD, 0, lean[1] * RAD); m.scale.setScalar(k); g.add(m); if (solid) g.userData = { colliders: [{ type: 'box', size: solid, pos: [0, solid[1] / 2, 0], rotY: 0, nav }], lights: [], anchors: {} }; return w.add(g, x, z, rot, y); };
  // ---- paper
  const cell = (c, u, v) => [(c % 3 + 0.004 + u * 0.992) / 3, 1 - (Math.floor(c / 3) + 0.004 + (1 - v) * 0.992) / 2];
  C.hoja = (c, W, H, seg = 3, curl = 0.012, seed = 1, shade = 1) => { const g = new THREE.PlaneGeometry(W, H, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [s, t] = cell(c, u.getX(i), u.getY(i)), X = p.getX(i) / W * 2, Z = p.getZ(i) / H * 2, e = Math.max(Math.abs(X), Math.abs(Z)) > 0.9 ? 1 : 0; u.setXY(i, s, t); p.setY(i, 0.004 + curl * Math.abs(sin(seed * 3.7 + X * 2.1 + Z * 3.3)) * (0.35 + e) + (e && sin(seed * 11 + X * 5 + Z * 7) > 0.62 ? curl * 2.2 : 0)); a.fill(shade, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
  C.papeles = (L, wet) => { const G = L.map((s, i) => { const g = C.hoja(s.cell, s.w ?? 0.44, s.h ?? 0.61, 3, 0.011, i * 1.37 + 1); g.rotateY(s.r); g.translate(s.x, s.y ?? 0.012, s.z); const p = g.attributes.position, c = g.attributes.color; for (let k = 0; k < p.count; k++) { const dx = Math.max(wet.x0 - p.getX(k), 0, p.getX(k) - wet.x1), dz = Math.max(wet.z0 - p.getZ(k), 0, p.getZ(k) - wet.z1), d = hypot(dx, dz), q = d < 0.16 ? 0.62 : d < 0.3 ? 0.84 : 1; c.setXYZ(k, q, q * 0.985, q * 0.96); } return g; }); const m = new THREE.Mesh(mergeGeometries(G, false), papel); m.receiveShadow = true; m.name = 'papeles'; w.root.add(m); G.forEach(g => g.dispose()); return m; };
  // ---- cloth: our own weave, light passes through, and what hangs moves
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (j * S + i) * 4, a = ((i >> 1) + (j >> 1)) % 2, th = 0.5 + 0.5 * sin(i * 12.9 + Math.floor(j / 4) * 7.1) * sin(j * 0.7 + Math.floor(i / 3) * 3.3), v = 226 + a * 12 + th * 12 - (Math.random() < 0.02 ? 26 : 0); im.data[o] = v; im.data[o + 1] = v - 2; im.data[o + 2] = v - 9; im.data[o + 3] = 255; } x.putImageData(im, 0, 0);
  const lino = new THREE.CanvasTexture(cv); lino.wrapS = lino.wrapT = THREE.RepeatWrapping; lino.repeat.set(3.2, 3.2); lino.colorSpace = THREE.SRGBColorSpace; lino.anisotropy = 4;
  C.tela = own(new THREE.MeshStandardMaterial({ name: 'ropa', map: lino, roughness: 0.92, side: THREE.DoubleSide, vertexColors: true })); C.tela.onBeforeCompile = s => deja(s, 0.5); C.tela.customProgramCacheKey = () => 'ropa';
  C.tendida = own(C.tela.clone()); C.tendida.onBeforeCompile = s => { deja(s, 0.55); s.uniforms.tA = C.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cae; uniform float tA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a = cae.z * cae.z * ( 0.045 * sin( tA * 1.15 + cae.w ) + 0.02 * sin( tA * 2.3 + cae.w * 1.7 + position.y * 2.0 ) ); transformed.x += cae.x * a; transformed.z += cae.y * a; }'); }; C.tendida.customProgramCacheKey = () => 'tendida';
  C.tender = (a, b, sag, L, from = 0.5) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], len = hypot(dx, dz), ang = atan2(-dz, dx), at = s => { const t = s / len; return V(a[0] + dx * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + dz * t); }, G = []; let s = from;
    const n = 24, pts = Array.from({ length: n + 1 }, (_, i) => at(i / n * len)), cu = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 4); w.add(new THREE.Group().add(new THREE.Mesh(cu, w.M.cuerda)), 0, 0);
    L.forEach(([name, tint, gap = 0.12], i) => { const g0 = (low && R[name + '_l']) || R[name]; g0.computeBoundingBox(); const bb = g0.boundingBox, W = { sabana: 1.86, sabanab: 1.46, pano: 0.58, camisa: 0.6, calzon: 0.52, media: 0.11 }[name] ?? 0.6, c = s + W / 2, g = tinted(g0, tint), p = g.attributes.position, F = new Float32Array(p.count * 4), flip = (i * 7 + 3) % 3 === 0 ? Math.PI : 0, q = at(c), y0 = q.y - 0.012;
      for (let k = 0; k < p.count; k++) F.set([sin(ang), cos(ang), -p.getY(k), i * 1.9 + from], k * 4); g.setAttribute('cae', new THREE.BufferAttribute(F, 4)); g.applyMatrix4(new THREE.Matrix4().makeRotationY(ang + flip)); g.translate(q.x, y0, q.z);
      // the hem follows the line: each corner is moved by what the line falls there
      for (let k = 0; k < p.count; k++) { const u = (p.getX(k) - a[0]) * dx / len + (p.getZ(k) - a[2]) * dz / len; p.setY(k, p.getY(k) + (at(Math.max(0, Math.min(len, u))).y - q.y)); }
      G.push(g); for (const e of W > 1.6 ? [-0.93, -0.32, 0.32, 0.93] : W > 1.2 ? [-0.73, 0, 0.73] : [-W / 2, W / 2]) { const h = at(c + e), o = new THREE.Group(); for (const z of [-0.008, 0.008]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.075, 0.011), w.M.maderaClara); m.position.set(0, -0.012, z); m.rotation.x = z * 9; o.add(m); } w.add(o, h.x, h.z, ang / RAD, h.y); } s += W + gap; });
    const m = new THREE.Mesh(mergeGeometries(G, false), C.tendida); m.castShadow = m.receiveShadow = true; m.name = 'ropa'; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 0.3; w.root.add(m); G.forEach(g => g.dispose()); return { mesh: m, end: s, len };
  };
  return C;
}
