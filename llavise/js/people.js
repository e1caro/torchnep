// Realistic people of Llavisé: scanned-look humans from the Microsoft Rocketbox library (MIT, see assets/people/LICENSES.md),
// recut into heads, bodies and garments that share one skeleton per sex, moved by motion capture plus inverse kinematics.
//   await loadPeople(onProgress, { only: ['espe', ...], maxTex: 512 })   then   makePerson(kind, opts)
// Feet at the origin, +Z is forward, +X is the person's own left. Metres.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three-addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three-addons/libs/meshopt_decoder.module.js';

const { sin, cos, PI, abs, min, max, sqrt, hypot, atan2, exp, floor, acos } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (x, y, k, dt) => y + (x - y) * exp(-k * dt);
const keys = (t, ...k) => { if (t <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (t < k[i]) return mix(k[i - 1], k[i + 1], smooth(k[i - 2], k[i], t)); return k[k.length - 1]; };
const rngOf = seed => { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), san = n => n.replace(/\s/g, '_');

// ------------------------------------------------------------------ who is made of what. h: height (m), w: width and depth against a natural figure
const NF = 10, NM = 11; // people in the crowd set
const CAST = {
  espe: () => ({ s: 'f', head: 'espe', body: 'jacket', h: 1.68 }),
  madeja: () => ({ s: 'f', head: 'madeja', body: 'coatf', h: 1.66 }),
  maese: () => ({ s: 'm', head: 'maese', body: 'coatm', h: 1.73, stoop: 0.16, blind: true, slow: 0.8 }),
  inquisidor: () => ({ s: 'm', head: 'inq', body: 'habit', extra: [['mantle', 0x1c1b1e]], h: 1.93, w: 0.95, stern: 0.55, cross: true }),
  familiar: o => ({ s: 'm', head: ['fam1', 'fam2', 'bald'][(o.seed ?? 0) % 3], body: 'coatm', h: 1.76 + ((o.seed ?? 0) * 0.37 % 1) * 0.1, hat: 'teja', stern: 0.4 }),
  mendigo: o => [{ s: 'm', head: 'beanie', body: 'flannel', h: 1.74, stoop: 0.12, ground: true }, { s: 'm', head: 'wood', body: 'hoody', h: 1.7, stoop: 0.14, ground: true }, { s: 'm', head: 'grey', body: 'vest', h: 1.72, stoop: 0.16, ground: true }, { s: 'f', head: 'vieja', body: 'rags', h: 1.56, stoop: 0.2, ground: true }][(o.seed ?? 0) % 4],
  tieso: o => ({ s: 'm', head: 'grey', body: 'kurta', extra: [['mantle', 0x8a6f52]], h: 1.76, stoop: 0.1, ground: true }),
  vieja: () => ({ s: 'f', head: 'vieja', body: 'chador', h: 1.5, stoop: 0.3, slow: 0.75 }),
  amolao: () => ({ s: 'm', head: 'bald', body: 'coatm', h: 2.12, w: 0.9, hat: 'ancha', stoop: 0.08 }),
  chiflo: () => ({ s: 'm', head: 'chiflo', body: 'round', h: 1.56, w: 1.17, cheer: 0.35 }),
  folk: o => { const r = rngOf((o.seed ?? 1) + 44), s = o.sex ?? (r() < 0.5 ? 'f' : 'm'), n = s === 'f' ? NF : NM, a = floor(r() * n); let b = floor(r() * n); if (s === 'm' && (a === 4 || b === 4)) b = a; return { s, head: s + a, body: s + b, h: (s === 'f' ? 1.6 : 1.72) + r() * 0.12, cheer: r() * 0.2, crowd: true }; },
};
export const PEOPLE = Object.keys(CAST);
const RIG_H = { f: 1.735, m: 1.795 }, WALK_V = { f: 1.214, m: 1.012 };

// ------------------------------------------------------------------ loading
const D = { ready: false, parts: new Map(), clips: {}, rig: {}, mats: new Map() };
const BASE = new URL('../assets/people/', import.meta.url);
function partsOf(kinds) {
  const P = new Set(), add = d => { P.add('h_' + d.head); P.add('b_' + d.body); for (const [e] of d.extra || []) P.add('a_' + e); };
  for (const k of kinds) if (k === 'folk') { for (let i = 0; i < NF; i++) P.add('h_f' + i).add('b_f' + i); for (let i = 0; i < NM; i++) P.add('h_m' + i).add('b_m' + i); } else for (let s = 0; s < 4; s++) add(CAST[k]({ seed: s }));
  return [...P];
}
/** Loads the cast. onProgress(0..1). o.only: kinds to load (default all); call again for more. o.maxTex: shrink textures (512 for phones). */
export async function loadPeople(onProgress, o = {}) {
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const url = f => new URL(f, BASE).href;
  const want = partsOf((o.only ?? PEOPLE).filter(k => CAST[k])).filter(p => !D.parts.has(p)); let done = 0; const n = want.length + (D.ready ? 0 : 3), tick = () => onProgress?.(++done / n);
  if (!D.ready) {
    const [rigs, f, m] = await Promise.all([fetch(url('rigs.json')).then(r => r.json()), gl.loadAsync(url('anims_f.glb')), gl.loadAsync(url('anims_m.glb'))].map(p => p.then(v => (tick(), v))));
    D.heads = rigs.heads; for (const [s, g] of [['f', f], ['m', m]]) { D.rig[s] = makeRig(rigs[s]); D.clips[s] = prepareClips(g.animations, s); }
    D.ready = true;
  }
  let i = 0; const worker = async () => { while (i < want.length) { const p = want[i++], g = await gl.loadAsync(url(p + '.glb')), L = []; g.scene.traverse(x => { if (x.isMesh) L.push(x); }); for (const x of L) { if (o.maxTex) for (const k of ['map', 'normalMap', 'roughnessMap']) shrink(x.material[k], o.maxTex); x.material = finish(x.material, x.name || x.material.name, p); if (x.material.metalnessMap) x.material.metalnessMap = null; } D.parts.set(p, L.map(x => ({ geo: x.geometry, mat: x.material, name: x.material.name, dict: x.morphTargetDictionary }))); tick(); } };
  await Promise.all(Array.from({ length: 6 }, worker));
}
function shrink(t, n) { const im = t?.image; if (!im || im.width <= n) return; const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(im, 0, 0, n, n); im.close?.(); t.image = c; t.needsUpdate = true; }

// skin lets a little light through, eyes are wet and can glow
function finish(m, name, part) {
  m.name = name; m.envMapIntensity = 1; m.metalness = 0;
  if (name === 'hair') { m.transparent = true; m.alphaTest = 0.22; m.depthWrite = true; m.side = THREE.DoubleSide; m.forceSinglePass = true; }
  if (name === 'head') headMaterial(m); for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 4; if (m.normalMap && name !== 'head') m.normalScale.setScalar(1.15); return m;
}
const wrapLight = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'vec3 sw = vec3( 0.30, 0.10, 0.06 ) * skinK; reflectedLight.directDiffuse += saturate( ( vec3( dot( geometryNormal, directLight.direction ) ) + sw ) / ( 1.0 + sw ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
function headMaterial(m) {
  const glow = m.userData.glow = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = glow;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow; float skinK = 1.0;')
      .replace('#include <lights_physical_pars_fragment>', wrapLight)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float eyeK = step( 0.205, vMapUv.x ) * step( vMapUv.x, 0.33 ) * step( 0.86, vMapUv.y ); roughnessFactor = mix( clamp( roughnessFactor, 0.34, 1.0 ), 0.07, eyeK ); skinK = 1.0 - eyeK;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float d = distance( vMapUv, vec2( 0.265, 0.93 ) ); totalEmissiveRadiance += uGlow * vec3( 1.0, 0.42, 0.08 ) * 3.0 * eyeK * smoothstep( 0.03, 0.006, d ); }');
  };
  m.customProgramCacheKey = () => 'llavise-head';
}

// ------------------------------------------------------------------ skeletons
function makeRig(r) {
  const n = r.joints.length, id = Object.fromEntries(r.joints.map((k, i) => [k.replace('Bip01 ', ''), i])), wq = [], wp = [], kids = r.joints.map(() => []); r.parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
  const order = []; (function go(i) { order.push(i); kids[i].forEach(go); })(id.Pelvis);
  for (const i of order) { const q = Q().fromArray(r.q[i]), t = V().fromArray(r.t[i]), p = r.parent[i]; if (p >= 0) { t.applyQuaternion(wq[p]).add(wp[p]); q.premultiply(wq[p]); } wq[i] = q; wp[i] = t; }
  const R = { ...r, n, id, order, wq, wp, limb: {} };
  for (const s of ['L', 'R']) for (const [k, a, b, c] of [['leg', 'Thigh', 'Calf', 'Foot'], ['arm', 'UpperArm', 'Forearm', 'Hand']]) {
    const A = id[`${s} ${a}`], B = id[`${s} ${b}`], C = id[`${s} ${c}`], ax = wp[C].clone().sub(wp[A]).normalize(), pole = k === 'leg' ? V(0, 0, 1) : wp[B].clone().sub(wp[A]); pole.addScaledVector(ax, -pole.dot(ax)).normalize();
    const N = V().crossVectors(ax, pole), L = {}; for (const [q, i] of [['a', A], ['b', B]]) { const h = N.clone().applyQuaternion(wq[i].clone().invert()); h.x = 0; h.normalize(); L[q] = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), h, V().crossVectors(V(1, 0, 0), h))).invert(); }
    R.limb[k + s] = { A, B, C, la: wp[A].distanceTo(wp[B]), lb: wp[B].distanceTo(wp[C]), ...L };
  }
  return R;
}
function prepareClips(list, s) { // walk in place, and find where in the cycle the left foot lands
  const C = {}; for (const c of list) { const p = c.tracks.find(t => t.name === 'Bip01_Pelvis.position'); if (p) { const v = p.values, n = v.length / 3; for (const k of [0, 2]) { const a = v[k], b = v[(n - 1) * 3 + k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= c.name === 'walk' || c.name === 'stroll' ? a + (b - a) * i / (n - 1) : 0; } } c.tracks = c.tracks.filter(t => /quaternion$|Pelvis\.position$/.test(t.name)); C[c.name] = c; }
  const th = C.walk.tracks.find(t => t.name === 'Bip01_L_Thigh.quaternion'), rest = Q().fromArray(D.rig[s].q[D.rig[s].id['L Thigh']]), q = Q(), v = V(), N = 24; let best = -9; const ip = th.createInterpolant();
  const wp = Q(), pr = C.walk.tracks.find(t => t.name === 'Bip01_Pelvis.quaternion').createInterpolant(), sp = C.walk.tracks.find(t => t.name === 'Bip01_Spine.quaternion')?.createInterpolant();
  for (let i = 0; i < N; i++) { const t = i / N * C.walk.duration; wp.fromArray(pr.evaluate(t)); if (sp) wp.multiply(q.fromArray(sp.evaluate(t))); v.set(1, 0, 0).applyQuaternion(wp.multiply(q.fromArray(ip.evaluate(t)))); if (v.z > best) { best = v.z; C.landL = i / N; } } return C;
}

// ------------------------------------------------------------------ hats, made here
let HATS; function hats() {
  if (HATS) return HATS; const felt = new THREE.MeshStandardMaterial({ color: 0x141314, roughness: 0.93, side: THREE.DoubleSide }), band = new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 0.45 });
  const make = (br, ch, droop, top) => { const pts = [[0.001, ch - 0.004], [top * 0.75, ch], [top * 0.94, ch - 0.004], [top, ch - 0.014], [1, 0.012], [1.035, 0.003], [mix(1, br, 0.5), droop * 0.3], [br - 0.03, droop + 0.004], [br, droop], [br, droop - 0.006], [mix(1, br, 0.5), droop * 0.3 - 0.007], [1.02, -0.008]].map(([r, y]) => new THREE.Vector2(r * 0.1, y)), g = new THREE.LatheGeometry(pts, 48), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = hypot(x, z) / 0.1, k = r > 1.05 ? 1 + (0.16 * (1 - (r - 1) / (br - 1))) : 1.24; a.setXYZ(i, x * (r > 1.05 ? 1 : 1.02), a.getY(i) + (r > 1.1 ? 0.012 * (r - 1) * (x * x - z * z) / (r * r * 0.01) + 0.0025 * sin(atan2(x, z) * 5 + r * 3) : 0), z * k); } g.computeVertexNormals(); const G = new THREE.Group(), h = new THREE.Mesh(g, felt), b = new THREE.Mesh(new THREE.CylinderGeometry(0.1035, 0.1045, 0.026, 40, 1, true), band); b.scale.set(1.02, 1, 1.245); b.position.y = 0.017; G.add(h, b); return G; };
  return HATS = { teja: make(1.95, 0.088, -0.004, 0.96), ancha: make(2.5, 0.125, -0.022, 0.9) };
}
let CROSS; const cross = () => { if (CROSS) return CROSS.clone(); const m = new THREE.MeshStandardMaterial({ color: 0xb08a3e, metalness: 1, roughness: 0.38 }), g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.006), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.006), m); b.position.y = 0.017; g.add(a, b); const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.05, 0), V(0.045, 0.14, -0.012), V(0.075, 0.23, -0.05), V(0.06, 0.28, -0.11), V(-0.06, 0.28, -0.11), V(-0.075, 0.23, -0.05), V(-0.045, 0.14, -0.012)], true), 40, 0.0022, 5), m); g.add(c); return (CROSS = g).clone(); };

// ------------------------------------------------------------------ one person
const _q = Q(), _q2 = Q(), _p = Q(), _v = V(), _a = V(), _b = V(), _d = V(), _n = V(), _k = V(), _u = V(), _t = V(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), X = V(1, 0, 0), SPH = new THREE.Sphere(V(0, 0.95, 0), 1.7);
const eul = (x, y, z) => _q.setFromEuler(_e.set(x, y, z, 'YXZ'));
let serial = 0;
export function makePerson(kind, opts = {}) {
  if (!D.ready) throw new Error('people: call loadPeople() first'); if (!CAST[kind]) return null;
  const def = CAST[kind](opts), rig = D.rig[def.s], id = rig.id, clips = D.clips[def.s], seed = (opts.seed ?? 1) * 7.31 + ++serial * 1.7, rnd = rngOf(floor(seed * 97)), parts = [...D.parts.get('h_' + def.head) ?? [], ...D.parts.get('b_' + def.body) ?? []]; if (!parts.length) throw new Error('people: ' + kind + ' is not loaded');
  const root = new THREE.Group(), body = new THREE.Group(), hs = def.h / RIG_H[def.s], ws = hs * (def.w ?? 1); root.name = kind; body.scale.set(ws, hs, ws); root.add(body);
  // bones: the shared rest pose, with the face bones of this very head
  const face = D.heads[def.head] || {}, bones = rig.joints.map((n, i) => { const b = new THREE.Bone(); b.name = san(n); b.position.fromArray(face[n] ?? rig.t[i]); b.quaternion.fromArray(rig.q[i]); return b; }); rig.parent.forEach((p, i) => (p >= 0 ? bones[p] : body).add(bones[i]));
  const key = 'inv_' + def.head; let inv = D.mats.get(key); if (!inv) { const t = new THREE.Group(), save = body.parent; root.remove(body); body.scale.set(1, 1, 1); t.add(body); t.updateMatrixWorld(true); inv = bones.map(b => b.matrixWorld.clone().invert()); save.add(body); body.scale.set(ws, hs, ws); D.mats.set(key, inv); }
  const skel = new THREE.Skeleton(bones, inv), faces = [], own = [];
  const addMesh = (p, tint) => { let mat = p.mat; if (tint !== undefined) { const k = mat.uuid + tint; mat = D.mats.get(k) ?? D.mats.set(k, mat.clone()).get(k); mat.color.setHex(tint); } const m = new THREE.SkinnedMesh(p.geo, mat); m.name = p.name; m.bind(skel, _m.identity()); m.boundingSphere = SPH; m.castShadow = p.name !== 'hair' || !def.crowd; m.receiveShadow = true; m.frustumCulled = true; if (p.dict) { m.morphTargetInfluences = Object.keys(p.dict).map(() => 0); m.morphTargetDictionary = p.dict; faces.push(m); } body.add(m); return m; };
  const meshes = parts.map(p => addMesh(p)); for (const [e, c] of def.extra || []) for (const p of D.parts.get('a_' + e)) meshes.push(addMesh(p, c));
  const attach = (o, bone, p, rot) => { const b = bones[id[bone]]; o.quaternion.copy(rig.wq[id[bone]]).invert(); o.position.copy(p).sub(rig.wp[id[bone]]).applyQuaternion(o.quaternion); if (rot) o.quaternion.multiply(rot); b.add(o); return o; };
  const HC = def.s === 'f' ? V(0, 1.615, 0.012) : V(0, 1.685, 0.035), head = attach(new THREE.Object3D(), 'Head', HC), hw = rig.wp[id['R Hand']], hf = rig.wp[id['R Finger2']].clone().sub(hw), handR = attach(new THREE.Object3D(), 'R Hand', hw.clone().addScaledVector(hf, 0.95), Q().setFromUnitVectors(V(0, -1, 0), hf.clone().normalize())); head.name = 'headCentre'; handR.name = 'handR';
  if (def.hat) attach(hats()[def.hat].clone(), 'Head', V(0, 1.742, 0.022), Q().setFromEuler(new THREE.Euler(-0.05, 0, 0.02))).traverse(o => { o.castShadow = o.receiveShadow = true; });
  if (def.cross) attach(cross(), 'Spine2', V(0, 1.225, 0.178), Q().setFromEuler(new THREE.Euler(-0.12, 0, 0)));

  // ---- motion
  const mixer = new THREE.AnimationMixer(body), act = {}, A = n => act[n] ??= (() => { const a = mixer.clipAction(clips[n]); a.play(); a.setEffectiveWeight(0); a.time = clips[n].duration * ((seed * 0.377) % 1); return a; })();
  const S = { t: seed, v: 0, g: 0, r: 0, air: 0, vy: 0, talk: 0, lw: 0, ly: 0, lp: 0, idleN: 'idle', idleT: 4 + rnd() * 8, w: {}, P: {}, pt: {}, bn: 1 + rnd() * 3, bl: 0, en: 0, ex: 0, ey: 0, tx: 0, ty: 0, m: {}, turn: 0, sq: 0, wasAir: false };
  const moved = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LEye', 'REye', ...['L', 'R'].flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0', ...[0, 1, 2, 3, 4].flatMap(f => ['', '1', '2'].map(j => 'Finger' + f + j))].map(b => s + ' ' + b))].map(n => id[n]).filter(i => i !== undefined), keepQ = moved.map(i => bones[i].quaternion.clone()), keepP = bones[id.Pelvis].position.clone();
  const pel = bones[id.Pelvis], restY = rig.wp[id.Pelvis].y, L1 = rig.limb.legL.la, L2 = rig.limb.legL.lb, an = rig.wp[id['L Foot']].y, UA = rig.limb.armL.la;
  // everything below works in the space of the figure, before it is scaled
  const rq = (i, o) => { o.copy(bones[i].quaternion); for (let p = rig.parent[i]; p >= 0; p = rig.parent[p]) o.premultiply(bones[p].quaternion); return o; };
  const rp = (i, o) => { o.copy(bones[i].position); for (let p = rig.parent[i]; p >= 0; p = rig.parent[p]) o.applyQuaternion(bones[p].quaternion).add(bones[p].position); return o; };
  const parentQ = (i, o) => rig.parent[i] >= 0 ? rq(rig.parent[i], o) : o.identity();
  const turn = (n, x, y, z) => { const i = id[n], b = bones[i]; parentQ(i, _p); _q2.copy(_p).invert().multiply(eul(x, y, z)).multiply(_p); b.quaternion.premultiply(_q2); };
  const setRoot = (i, q, w) => { parentQ(i, _p).invert().multiply(q); bones[i].quaternion.slerp(_p, w); };
  const frame = (u, n, inv, o) => o.setFromRotationMatrix(_m.makeBasis(u, n, _k.crossVectors(u, n))).multiply(inv);
  function ik(name, x, y, z, px, py, pz, w) { // two bones to a point; p: the way the joint bends
    if (w < 0.002) return; const L = rig.limb[name]; rp(L.A, _a); _d.set(x, y, z).sub(_a); const l = clamp(_d.length(), abs(L.la - L.lb) + 0.02, (L.la + L.lb) * 0.998); _d.normalize(); _b.set(px, py, pz).addScaledVector(_d, -(px * _d.x + py * _d.y + pz * _d.z)).normalize();
    const c = clamp((L.la * L.la + l * l - L.lb * L.lb) / (2 * L.la * l), -1, 1), s = sqrt(1 - c * c); _n.crossVectors(_d, _b).normalize(); _u.copy(_d).multiplyScalar(c).addScaledVector(_b, s); _t.copy(_a).addScaledVector(_u, L.la); // the middle joint
    const e = _v.copy(_a).addScaledVector(_d, l).sub(_t).normalize().clone(); setRoot(L.A, frame(_u, _n, L.a, _q2), w); setRoot(L.B, frame(e, _n, L.b, _q2), w);
  }
  const foot = (s, x, y, z, pitch, yaw, w, kx = 0) => { const sg = s === 'L' ? 1 : -1; ik('leg' + s, sg * x, y, z, sg * (yaw * 0.9 + kx), 0.05, 1, w); const i = id[s + ' Foot']; _q2.copy(eul(pitch, sg * yaw, 0)).multiply(rig.wq[i]); setRoot(i, _q2.clone(), w); };
  const hand = (s, x, y, z, w, ex = 0.45, ey = -0.7, ez = -0.55) => { const sg = s === 'L' ? 1 : -1; ik('arm' + s, sg * x, y, z, sg * ex, ey, ez, w); };
  const wrist = (s, flex, twist, w) => { const b = bones[id[s + ' Hand']]; b.quaternion.multiply(_q2.setFromAxisAngle(X, twist * w * (s === 'L' ? 1 : -1))); b.quaternion.multiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), flex * w)); };
  const fist = (s, k, w = 1, only = 9) => { for (let f = 1; f < 5; f++) if (only === 9 || f >= only) for (const j of ['', '1', '2']) { const b = bones[id[`${s} Finger${f}${j}`]]; b.quaternion.slerp(_q2.fromArray(rig.q[id[`${s} Finger${f}${j}`]]).multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), k * (j ? 1.25 : 0.95))), w); } if (only === 9 && k > 0.5) for (const j of ['1', '2']) { const b = bones[id[`${s} Finger0${j}`]]; b.quaternion.slerp(_q2.fromArray(rig.q[id[`${s} Finger0${j}`]]).multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), k * 0.7)), w); } };
  const shift = (x, y, z, w) => pel.position.lerp(_v.set(x, y, z), w);
  const spine = (x, y, z, w) => { for (const n of ['Spine', 'Spine1', 'Spine2']) turn(n, x * w / 3, y * w / 3, z * w / 3); };
  const POSES = {
    kneel(w) { shift(0, 0.5, 0.02, w); foot('L', 0.13, an, 0.36, 0, 0.12, w); foot('R', 0.12, 0.085, -0.4, 1.25, 0.05, w); spine(0.12, 0, 0, w); hand('L', 0.13, 0.6, 0.34, w); hand('R', 0.22, 0.58, 0.16, w * 0.8); },
    pick(w) { POSES.kneel(w); const j = sin(S.t * 9) * smooth(-0.2, 0.6, sin(S.t * 1.3)); spine(0.14, 0, 0.03, w); hand('L', 0.05, 0.84, 0.44, w, 0.8, -0.6, -0.1); hand('R', 0.05, 0.87 + 0.005 * j, 0.42 + 0.01 * sin(S.t * 2.6), w, 0.8, -0.6, -0.1); fist('L', 0.75, w); fist('R', 0.8, w); turn('Head', 0.12 * w, 0, 0.1 * w); },
    throw(w, t) { const c = keys(t, 0, 0, 0.17, -0.5, 0.3, 0.55, 0.5, 0.2); shift(0, restY - 0.05, keys(t, 0, 0, 0.16, -0.06, 0.32, 0.12, 0.5, 0.05), w); foot('L', 0.1, an + 0.08 * max(0, sin(clamp((t - 0.1) / 0.14) * PI)), keys(t, 0, 0.1, 0.24, 0.32), 0, 0.1, w); foot('R', 0.11, an + keys(t, 0.2, 0, 0.36, 0.05), -0.22, keys(t, 0.2, 0, 0.36, 0.5), 0.3, w); spine(keys(t, 0, 0, 0.16, -0.25, 0.32, 0.4, 0.5, 0.15), c, 0, w); turn('Head', 0, -c * 0.8 * w, 0); hand('R', keys(t, 0, 0.25, 0.15, 0.36, 0.24, 0.24, 0.33, 0.1, 0.5, 0.2), keys(t, 0, 1.1, 0.15, 1.72, 0.24, 1.88, 0.33, 1.5, 0.5, 1.05), keys(t, 0, 0.1, 0.15, -0.24, 0.24, 0.1, 0.33, 0.58, 0.5, 0.25), w, 0.9, -0.2, -0.5); hand('L', 0.2, keys(t, 0, 1.1, 0.16, 1.45, 0.34, 1.05), keys(t, 0, 0.2, 0.16, 0.5, 0.34, 0.05), w); fist('R', keys(t, 0, 0.8, 0.26, 0.8, 0.31, 0.1), w); },
    sit() {},
    ground(w) { const b = sin(S.t * 1.2) * 0.006; shift(0, 0.115, -0.05, w); foot('L', 0.15, an, L1 * 1.02, 0, 0.25, w, 0.15); foot('R', 0.13, an, L1 * 0.9, 0, 0.15, w, 0.1); turn('Pelvis', 0, 0, 0); spine(0.34, 0, 0, w); turn('Neck', -0.05 * w, 0, 0); hand('L', 0.12, 0.47, 0.4, w, 0.7, -0.5, -0.2); hand('R', 0.17, 0.5 + b, 0.5, w, 0.7, -0.6, -0.2); wrist('R', -0.1, -1.4, w); fist('R', 0.28, w); fist('L', 0.4, w); },
    hurt(w, t) { const k = keys(t, 0, 0, 0.1, 1, 0.35, 0.85, 0.8, 0.45) * w; shift(0, restY - 0.09, -0.15, k); foot('L', 0.12, an, 0.16, 0, 0.1, k); foot('R', 0.13, an + 0.06 * max(0, sin(clamp(t / 0.25) * PI)), -0.36, 0.25, 0.3, k); spine(0.4, 0.35, 0.1, k); turn('Head', 0.25 * k, 0, 0.2 * k); hand('L', 0.02, 1.12, 0.24, k); hand('R', 0.42, 1.05, 0.05, k); },
    down(w) { const b = sin(S.t * 2.1); shift(0, 0.12, 0, w); foot('L', 0.17, an * 0.8, L1 + L2 - 0.02, -0.9, 0.35, w); foot('R', 0.12, an, L1 * 0.98, 0, 0.12, w); spine(0.16 + 0.03 * b, 0, -0.16, w); turn('Neck', 0.2 * w, 0.1 * w, -0.1 * w); turn('Head', 0.25 * w, 0.1 * w, -0.15 * w); hand('L', 0.0, 0.42, 0.24, w); hand('R', 0.36, 0.06, -0.08, w, 0.5, 0, -1); wrist('R', -1.1, 0, w); },
    hold(w) { const q = sin(S.t * 17) * 0.008 + sin(S.t * 23) * 0.005; shift(q * 0.3, restY - 0.12, -0.05, w); foot('L', 0.27, an, 0.12, 0, 0.35, w); foot('R', 0.27, an, -0.2, 0.1, 0.35, w); spine(0.08 + q, 0, 0, w); hand('L', 0.7, 1.42 + q, 0.12, w, 0.1, -1, -0.4); hand('R', 0.7, 1.42 - q, 0.12, w, 0.1, -1, -0.4); wrist('L', -0.9, 0, w); wrist('R', -0.9, 0, w); },
    point(w) { const y = clamp(S.lw * S.ly, -0.9, 0.9), p = S.lw * S.lp, sh = rp(id['R UpperArm'], V()), r = UA + rig.limb.armR.lb - 0.015, a = y * 0.9; spine(0.02, y * 0.4 + 0.15, 0, w); rp(id['R UpperArm'], sh); const h = 0.02 * sin(S.t * 1.9); ik('armR', sh.x + sin(a) * r * cos(p), sh.y - sin(p) * r + h - 0.03, sh.z + cos(a) * r * cos(p), -0.5, -1, -0.2, w); fist('R', 1.1, w, 2); const f = bones[id['R Finger1']]; f.quaternion.slerp(_q2.fromArray(rig.q[id['R Finger1']]), w); },
    play(w) { const q = S.t * 2.1, a = sin(q * 0.37 + 1), b = sin(q * 0.29); spine(0.12 + 0.07 * sin(q * 0.5), 0.05 * a, 0.05 * sin(q * 0.25), w); turn('Head', (0.05 + 0.08 * sin(q * 0.5 + 1.2)) * w, 0.12 * sin(q * 0.21) * w, 0.08 * sin(q * 0.25) * w); hand('L', 0.17 + 0.07 * a, 0.83 + 0.02 * max(0, sin(q * 2)), 0.46, w); hand('R', 0.17 + 0.08 * b, 0.83 + 0.02 * max(0, sin(q * 2 + 2)), 0.46, w); for (const s of ['L', 'R']) { fist(s, 0.3, w); for (let f = 1; f < 5; f++) bones[id[`${s} Finger${f}`]].quaternion.multiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), 0.35 * w * max(0, sin(S.t * 7.3 + f * 2.1 + (s === 'L' ? 1.3 : 0))))); } },
    listen(w) { hand('R', 0.17, 1.6, 0.12, w, 0.8, -0.7, 0.1); wrist('R', 0, 0.6, w); fist('R', 0.25, w); turn('Head', -0.04 * w, 0.28 * w, 0.2 * w); },
    bless(w) { hand('R', 0.22, 1.5 + 0.008 * sin(S.t * 1.1), 0.32, w, 0.5, -1, -0.2); wrist('R', -0.5, 1.2, w); fist('R', 1.15, w, 3); },
  };
  const RUN = (w, p, v) => { // p: 0 when the left foot lands
    const st = 0.34, reach = 0.36 + 0.03 * min(v, 6), lift = 0.2 + 0.035 * v, f = q => { q = ((q % 1) + 1) % 1; if (q < st) { const k = q / st; return [mix(reach, -reach * 1.25, k), an + 0.1 * smooth(0.6, 1, k), mix(-0.12, 0.75, smooth(0.35, 1, k))]; } const k = (q - st) / (1 - st); return [mix(-reach * 1.25, reach, smooth(0.05, 0.95, k)), an + 0.1 * (1 - k) + lift * sin(PI * min(1, k * 1.15)) * (1 - 0.35 * k), mix(0.95, -0.15, smooth(0.15, 0.85, k))]; };
    const bob = cos(2 * TAU * (p - 0.17)), tw = cos(TAU * (p - 0.05)); pel.position.lerp(_v.set(0, restY - 0.065 - 0.035 * bob, 0.02), w); turn('Pelvis', 0.06 * w, -0.16 * tw * w, 0); let q = f(p); foot('L', 0.06, q[1], q[0], q[2], 0.03, w); q = f(p + 0.5); foot('R', 0.06, q[1], q[0], q[2], 0.03, w); spine(0.17, 0.36 * tw, 0, w); turn('Head', -0.14 * w, -0.2 * tw * w, 0);
    for (const [s, k] of [['L', -tw], ['R', tw]]) { const c = 0.5 + 0.5 * k; hand(s, mix(0.3, 0.13, c), mix(1.02, 1.3, c), mix(-0.17, 0.36, c), w, 0.5, -0.5, -1); fist(s, 0.75, w); }
  };
  const setMorph = (k, v) => { for (const m of faces) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = v; } };
  const inv4 = new THREE.Matrix4(), lk = V();

  function update(dt, s = {}) {
    dt = min(dt || 0, 0.1); S.t += dt; const t = S.t, v = (s.speed || 0) / hs; S.v = damp(S.v, v, 14, dt); if (S.v < 0.02 && !v) S.v = 0; const grounded = s.grounded !== false;
    S.g = damp(S.g, smooth(0.08, 0.6, S.v), 11, dt); S.r = damp(S.r, smooth(2.1, 3.2, S.v), 9, dt); S.air = damp(S.air, grounded ? 0 : 1, grounded ? 14 : 10, dt); S.vy = damp(S.vy, s.vy || 0, 12, dt); S.talk = damp(S.talk, s.talk ? 1 : 0, 6, dt); S.turn = damp(S.turn, clamp(s.turn || 0, -5, 5), 7, dt);
    if (!grounded) S.wasAir = true; else if (S.wasAir) { S.wasAir = false; S.sq = 1; } S.sq = damp(S.sq, 0, 7, dt);
    // ---- captured motion
    let pose = s.pose && POSES[s.pose] ? s.pose : null; if (def.ground && pose === 'sit') pose = 'ground'; const seat = pose === 'sit' || pose === 'play'; S.seat = damp(S.seat || 0, seat ? 1 : 0, 6, dt); S.lis = damp(S.lis || 0, pose === 'listen' ? 1 : 0, 6, dt);
    if ((S.idleT -= dt) < 0) { const L = ['idle', 'idle_breathe', 'idle', 'idle_look_around']; S.idleN = def.crowd || !def.blind ? L[floor(rnd() * 4)] : L[floor(rnd() * 3)]; S.idleT = 6 + rnd() * 10; }
    const calm = (1 - S.g) * (1 - S.seat), W = { walk: S.g * (1 - S.seat), sit_chair_idle: S.seat, talk: calm * S.talk * (1 - S.lis) * (pose && !seat && pose !== 'listen' ? 0 : 1) }; W[S.idleN] = max(0.0001, calm - W.talk);
    for (const n in W) S.w[n] ??= 0; let sum = 0; for (const n in S.w) { S.w[n] = n === 'walk' || n === 'sit_chair_idle' ? W[n] : damp(S.w[n], W[n] || 0, 4.5, dt); if (S.w[n] < 0.002 && !W[n]) { act[n]?.setEffectiveWeight(0); delete S.w[n]; if (act[n]) act[n].enabled = false; } else sum += S.w[n]; }
    for (const n in S.w) { const a = A(n); a.enabled = true; a.setEffectiveWeight(S.w[n] / sum); a.setEffectiveTimeScale(n === 'walk' ? (S.v < 2.4 ? S.v / WALK_V[def.s] : S.v / 2.05) * 1 : def.slow ?? 1); if (n === 'walk' && S.v > 2.4) a.setEffectiveTimeScale(clips.walk.duration * S.v / mix(2.1, 2.7, smooth(2.4, 5.5, S.v))); }
    for (let i = 0; i < moved.length; i++) bones[moved[i]].quaternion.copy(keepQ[i]); pel.position.copy(keepP); mixer.update(dt); for (let i = 0; i < moved.length; i++) keepQ[i].copy(bones[moved[i]].quaternion); keepP.copy(pel.position);
    // ---- what the capture does not have
    if (S.r > 0.003) RUN(S.r, act.walk ? act.walk.time / clips.walk.duration - clips.landL : 0, S.v);
    if (S.air > 0.003) { const u = smooth(-3, 3, S.vy), k = S.air; foot('L', 0.1, an + mix(0.1, 0.32, u), mix(0.12, 0.24, u), 0.3, 0.05, k); foot('R', 0.1, an + mix(0.04, 0.16, u), mix(-0.1, -0.3, u), 0.7, 0.05, k); spine(0.12, 0, 0, k); hand('L', mix(0.55, 0.32, u), mix(1.35, 1.2, u), mix(0.1, 0.25, u), k); hand('R', mix(0.55, 0.3, u), mix(1.3, 1.35, u), mix(0.05, 0.3, u), k); }
    if (S.sq > 0.01) { const fl = rp(id['L Foot'], V()), fr = rp(id['R Foot'], V()); pel.position.y -= 0.17 * S.sq * (1 - S.r * 0.6); if (S.r < 0.5) { ik('legL', fl.x, fl.y, fl.z, 0.1, 0, 1, 1); ik('legR', fr.x, fr.y, fr.z, -0.1, 0, 1, 1); } spine(0.22 * S.sq, 0, 0, 1); }
    if (def.stoop) { const k = def.stoop * (1 - S.r * 0.5); spine(k, 0, 0, 1); turn('Neck', -k * 0.35, 0, 0); turn('Head', -k * 0.35, 0, 0); }
    if (pose && S.P[pose] === undefined) S.P[pose] = 0; for (const k in S.P) { const on = k === pose, fast = k === 'throw' || k === 'hurt'; S.P[k] = clamp(S.P[k] + (on ? 1 : -1) * dt / (fast ? (on ? 0.12 : 0.3) : 0.42)); S.pt[k] = on ? s.poseT || 0 : (S.pt[k] || 0) + dt; if (S.P[k] <= 0 && !on) { delete S.P[k]; continue; } POSES[k](smooth(0, 1, S.P[k]), S.pt[k]); }
    if (abs(S.turn) > 0.02 && S.g > 0.1) turn('Pelvis', 0, 0, -S.turn * (0.01 + 0.012 * min(S.v, 6)) * S.g);
    // ---- eyes and head
    let want = 0; if (s.look && !def.blind) { root.updateWorldMatrix(true, false); lk.copy(s.look).applyMatrix4(inv4.copy(root.matrixWorld).invert()); const yaw = atan2(lk.x, lk.z); want = abs(yaw) > 2.4 ? 0 : 1; S.ly = damp(S.ly, clamp(yaw, -1.3, 1.3), 6, dt); S.lp = damp(S.lp, clamp(-atan2(lk.y - def.h * 0.93, hypot(lk.x, lk.z)), -0.6, 0.6), 6, dt); } S.lw = damp(S.lw, want, 4, dt);
    if ((S.en -= dt) < 0) { S.en = 0.5 + rnd() * 2.6; S.tx = (rnd() - 0.5) * 0.3; S.ty = (rnd() - 0.5) * 0.12; } let ex = S.tx * (1 - 0.75 * S.lw), ey = S.ty * (1 - 0.7 * S.lw);
    if (S.lw > 0.003) { _u.set(0, 0, 1).applyQuaternion(rig.wq[id.Head].clone().invert()).applyQuaternion(rq(id.Head, _q2.clone())); const hy = atan2(_u.x, _u.z), hp = -Math.asin(clamp(_u.y, -1, 1)), dy = (S.ly - hy) * S.lw, dp = (S.lp - hp) * S.lw; turn('Neck', dp * 0.3, clamp(dy, -1.2, 1.2) * 0.35, 0); turn('Head', dp * 0.45, clamp(dy, -1.2, 1.2) * 0.45, 0); ex += clamp(dy * 0.2, -0.4, 0.4); ey += clamp(dp * 0.25, -0.25, 0.25); }
    S.ex = damp(S.ex, ex, 26, dt); S.ey = damp(S.ey, ey, 26, dt); turn('LEye', S.ey, S.ex, 0); turn('REye', S.ey, S.ex, 0);
    if (S.talk > 0.01) { const n = sin(t * 5.3) * 0.5 + sin(t * 3.1 + 1) * 0.5; turn('Head', S.talk * 0.035 * n, S.talk * 0.03 * sin(t * 1.7), S.talk * 0.025 * sin(t * 2.3)); }
    // ---- face
    if ((S.bn -= dt) < 0) { S.bn = rnd() < 0.15 ? 0.25 : 2 + rnd() * 4; S.bl = 1; } S.bl = max(0, S.bl - dt / 0.19); const hurtK = S.P.hurt || 0, dn = S.P.down || 0, bl = max(sin(PI * clamp(S.bl)), def.blind ? 0.42 : def.stern ? 0.2 : 0.08, 0.8 * dn, hurtK * 0.7, clamp(S.ey * 1.2, 0, 0.35)); setMorph('blinkL', bl); setMorph('blinkR', bl);
    const T = S.talk, sy = max(0, sin(t * 11.3) * 0.5 + sin(t * 7.1) * 0.45 + 0.25), sel = sin(t * 4.7 + seed) + sin(t * 2.9), sil = smooth(-0.75, -0.45, sin(t * 0.9 + seed)), m = T * sil; setMorph('jaw', m * sy * 0.22 + 0.25 * hurtK); setMorph('aa', m * sy * smooth(0.2, 1, sel) * 0.75); setMorph('ee', m * sy * smooth(0, -0.9, abs(sel) - 0.9) * 0.6); setMorph('oh', m * sy * smooth(-0.2, -1, sel) * 0.75); setMorph('pp', m * smooth(0.25, 0, sy) * 0.5);
    const sm = (def.cheer || 0) + 0.12 * T * max(0, sin(t * 0.7)); setMorph('smileL', sm); setMorph('smileR', sm * 0.9); const fr = (def.stern || 0) + 0.6 * hurtK + 0.3 * dn; setMorph('browL', fr); setMorph('browR', fr); setMorph('frownL', (def.stern || 0) * 0.6); setMorph('frownR', (def.stern || 0) * 0.6); setMorph('browUp', T * 0.35 * max(0, sin(t * 1.3 + seed)) + (def.blind ? 0.3 : 0));
  }
  let glowMat = null;
  const C = { root, height: def.h, head, handR, flame: null, kind, realistic: true, update,
    setGlow(k) { if (!glowMat) { if (!k) return; const h = meshes.find(m => m.name === 'head'); glowMat = h.material.clone(); glowMat.name = 'head'; headMaterial(glowMat); h.material = glowMat; } glowMat.userData.glow.value = max(0, k); },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(body); skel.dispose(); glowMat?.dispose(); root.removeFromParent(); } };
  update(1 / 60, {}); return C;
}
