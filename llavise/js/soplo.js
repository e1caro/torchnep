// Smoke, steam and incense in a few orders. A THREE.Sprite is an order of its own for every puff: the frying of the fish stall and the pan of the next shop were 48 of them at the start of Sierpes, more than all its people.
// Here the puffs of a cloud are drawn together, from the farthest to the nearest, with three.js's own shader for sprites and a place, a size, a turn and a strength for each.
// Hair is painted among the see-through things: whoever stands in the smoke has puffs behind and puffs in front. So the cloud is cut at each person that one of its puffs covers in the picture, and three.js puts the hair between the two parts.
import * as THREE from 'three';
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), HEADS = [];
function puffs(p) {
  const m = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, ...p }); m.customProgramCacheKey = () => 'soplo';
  m.onBeforeCompile = s => {
    const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('soplo: three.js has changed its sprite: ' + a); s[k] = s[k].replace(a, b); };
    put('vertexShader', 'uniform float rotation;', 'attribute vec3 iP; attribute vec4 iA; varying float vOp;\n#define rotation iA.z'); put('vertexShader', 'vec4 mvPosition = modelViewMatrix[ 3 ];', 'vOp = iA.w; vec4 mvPosition = modelViewMatrix * vec4( iP, 1.0 );'); put('vertexShader', 'vec2 alignedPosition =', 'scale *= iA.xy; vec2 alignedPosition =');
    put('fragmentShader', 'uniform float opacity;', 'varying float vOp;\n#define opacity vOp');
  }; return m;
}
/** One part of a cloud: up to n puffs. */
function part(n, mat) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  for (const [k, w] of [['iP', 3], ['iA', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); const m = new THREE.Mesh(g, mat); m.name = 'soplo'; m.center = new THREE.Vector2(0.5, 0.5); m.visible = false; return m;
}
export class Soplo extends THREE.Group {
  /** n puffs of one picture and colour (p: what a SpriteMaterial takes). this.l: one thing for each, with position, scale, rotation and opacity, to be moved as a sprite is; then pon(), once a picture. */
  constructor(n, p) { super(); this.name = 'nube'; this.mat = puffs(p); this.l = Array.from({ length: n }, () => ({ position: new THREE.Vector3(), scale: new THREE.Vector3(1, 1, 1), rotation: 0, opacity: 0, z: 0, x: 0, y: 0, w: 0, r: 0 })); this.order = [...this.l]; this.parts = []; }
  /** Where they are now, in order for the camera of the game, and cut at whoever is among them, and at each [place, radius] of cuts. */
  pon(eng, cuts = null) {
    const cam = eng.gfx.camera; this.updateWorldMatrix(true, false); const M = this.matrixWorld, C = _v.setFromMatrixPosition(cam.matrixWorld), cx = C.x, cy = C.y, cz = C.z, big = M.getMaxScaleOnAxis(); cam.getWorldDirection(_d); let n = 0;
    // each as the camera sees it: how deep (z), where on the glass (x, y, w: its direction at one metre) and how large there (r)
    for (const s of this.l) { if (!(s.opacity > 0.0005)) { s.z = -Infinity; continue; } _v.copy(s.position).applyMatrix4(M); _v.x -= cx; _v.y -= cy; _v.z -= cz; s.z = _v.dot(_d); const k = 1 / Math.max(0.05, s.z); s.x = _v.x * k; s.y = _v.y * k; s.w = _v.z * k; s.r = 0.71 * big * Math.max(s.scale.x, s.scale.y) * k; n++; }
    this.order.sort((a, b) => b.z - a.z); HEADS.length = 0; const L = this.order, who = p => { const x = p.x - cx, y = p.y + 1 - cy, z = p.z - cz, d = x * _d.x + y * _d.y + z * _d.z; if (d < 0.2 || !n || d < L[n - 1].z || d > L[0].z) return; const k = 1 / d; for (let i = 0; i < n; i++) { const s = L[i]; if (Math.hypot(s.x - x * k, s.y - y * k, s.w - z * k) < s.r + 1.1 * k) { HEADS.push(d); return; } } };
    const veil = (p, r) => { const x = p.x - cx, y = p.y - cy, z = p.z - cz, d = x * _d.x + y * _d.y + z * _d.z; if (d < L[n - 1].z || d > L[0].z) return; const k = 1 / Math.max(0.05, d); for (let i = 0; i < n; i++) { const s = L[i]; if (d < r * 1.5 || Math.hypot(s.x - x * k, s.y - y * k, s.w - z * k) < s.r + 1.2 * r * k) { HEADS.push(d); return; } } };
    if (n) { who(eng.player.vis ?? eng.player.pos); for (const a of eng.actors.list) if (!a.hidden) who(a.pos); if (cuts) for (const c of cuts) veil(c[0], c[1]); HEADS.sort((a, b) => b - a); }
    let i = 0, j = 0, h = 0; while (i < n) { while (h < HEADS.length && L[i].z <= HEADS[h]) h++; const to = h < HEADS.length ? HEADS[h] : -Infinity; let e = i; while (e < n && L[e].z > to) e++; this.lay(j++, i, e); i = e; } for (; j < this.parts.length; j++) this.parts[j].visible = false;
  }
  lay(j, a, b) {
    let o = this.parts[j]; if (!o) this.add(o = this.parts[j] = part(this.l.length, this.mat)); const g = o.geometry, P = g.attributes.iP, A = g.attributes.iA, S = g.boundingSphere, n = b - a; o.visible = true; g.instanceCount = n; S.center.set(0, 0, 0); let far = 0;
    for (let i = 0; i < n; i++) { const s = this.order[a + i], p = s.position; S.center.add(p); P.array[i * 3] = p.x; P.array[i * 3 + 1] = p.y; P.array[i * 3 + 2] = p.z; A.array[i * 4] = s.scale.x; A.array[i * 4 + 1] = s.scale.y; A.array[i * 4 + 2] = s.rotation; A.array[i * 4 + 3] = s.opacity; }
    S.center.divideScalar(n); for (let i = a; i < b; i++) { const s = this.order[i]; far = Math.max(far, s.position.distanceTo(S.center) + 0.71 * Math.max(s.scale.x, s.scale.y)); } S.radius = far; P.needsUpdate = A.needsUpdate = true;
  }
  quita() { this.removeFromParent(); for (const o of this.parts) o.geometry.dispose(); this.mat.dispose(); }
}
