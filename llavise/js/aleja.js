// Loose things on a phone (doors, crates, lanterns, pots): each lies as fine as it is at hand, and from 8 m on in a plainer shape made of the same corners, so that a gate of four thousand triangles at the end of the street is some hundreds.
// What is wide (over 4 m: a gate, a wall that rolls up) changes at 18 m, for a much plainer one.
// And what is made of very many triangles (a cart full of pots) is a little plainer at hand too.
// A thing that already has two shapes (js/objetos.js, aligera) keeps its own. js/lote.js picks one or the other by its place (`doble`).
import * as THREE from 'three';
import { MeshoptSimplifier as S } from '../vendor/meshoptimizer/meshopt_simplifier.js';

const FAR = 8, STRAY = 0.018, WIDE = 2, MANY = 400, OWN = THREE.Object3D.prototype, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export const listo = () => S.ready;
const surface = (I, P) => { let s = 0; for (let i = 0; i < I.length; i += 3) { _a.fromArray(P, I[i] * 3); _b.fromArray(P, I[i + 1] * 3).sub(_a); _c.fromArray(P, I[i + 2] * 3).sub(_a); s += _b.cross(_c).length(); } return s; };

const list = g => g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i), many = g => g.index?.count ?? g.attributes.position?.count ?? 0;

/** The plain shape of a geometry, or null if it is not worth it. Bars and slats must stay: if too much of the surface goes, again with half the freedom. */
function plain(g, most) {
  const { position: p, normal: n, uv: u, color: c } = g.attributes, N = p.count, A = new Float32Array(N * 8).fill(1), I = list(g), all = surface(I, p.array); for (let i = 0; i < N; i++) { A.set([n.getX(i), n.getY(i), n.getZ(i), u?.getX(i) ?? 0, u?.getY(i) ?? 0], i * 8); if (c) A.set([c.getX(i), c.getY(i), c.getZ(i)], i * 8 + 5); }
  for (let e = most; e > 0.004; e /= 2) { const [L] = S.simplifyWithAttributes(I, p.array, 3, A, 8, [e * 0.8, e * 0.8, e * 0.8, 0.5, 0.5, e * 4, e * 4, e * 4], null, 0, e, ['ErrorAbsolute', 'Permissive']); if (L.length && surface(L, p.array) > 0.75 * all) return L.length < I.length * 0.75 ? L : null; } return null;
}

/** Gives a far shape to all that is loose under root. Call it once, when everything is in its place. */
export function aleja(root) {
  const made = new Map(); let n = 0; root.traverse(o => {
    const g = o.geometry, m = o.material; if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || o.doble || !g || many(g) < MANY * 3 || Array.isArray(m) || m.transparent || o.onBeforeRender !== OWN.onBeforeRender || g.morphAttributes.position || !g.attributes.position.array?.length || g.attributes.position.isInterleavedBufferAttribute || !g.attributes.normal || g.drawRange.start || g.drawRange.count < many(g)) return;
    let q = made.get(g); if (q === undefined) { if (!g.boundingSphere) g.computeBoundingSphere(); const F = (many(g) > 9000 ? plain(g, 0.006) : null) ?? list(g), a = F.length, big = g.boundingSphere.radius > WIDE, L = plain(g, big ? 0.045 : STRAY); if (L) { const X = g.clone(), T = g.attributes.position.count > 65535 ? Uint32Array : Uint16Array, all = new T(a + L.length); all.set(F); all.set(L, a); X.setIndex(new THREE.BufferAttribute(all, 1)); X.setDrawRange(0, a); q = { X, a, b: L.length, D: big ? 18 : FAR }; } else q = null; made.set(g, q); } if (!q) return; const { a, b, D } = q; n++;
    o.geometry = q.X; o.doble = { D, a, b, dark: 0 }; o.onBeforeRender = (R, W, C) => { const e = o.matrixWorld.elements, c = C.matrixWorld.elements, on = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) * (C.fov ?? 55) / 55 < D; q.X.setDrawRange(on ? 0 : a, on ? a : b); };
  }); return n;
}
