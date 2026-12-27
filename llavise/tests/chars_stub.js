// Stand-in figures for testing the game while the real characters are being modelled: same API as js/chars.js.
import * as THREE from 'three';
const COL = { espe: 0xd9a23f, madeja: 0x2a2f7a, lagarto: 0x1f7a5a, giganta: 0x8a6a3a, amolao: 0x111114, chiflo: 0x6a3a2a, vieja: 0x333338, mateo: 0x888888, cabeza: 0x999999, susona: 0xefe7d6, folk: 0x7a6a5a, maese: 0x22222a, inquisidor: 0xeeeeee, familiar: 0x101812, mendigo: 0x5a5040, tieso: 0x40404a };
const H = { giganta: 2.6, lagarto: 1.95, amolao: 1.95, chiflo: 1.5, vieja: 1.35, cabeza: 1.2, susona: 0.5, inquisidor: 1.9 };
export function makeCharacter(kind, opts = {}) {
  const h = H[kind] ?? 1.7, root = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: COL[kind] ?? 0x777777, roughness: 0.8 }); m.userData.own = true;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, Math.max(0.1, h - 0.7), 4, 10), m); body.position.y = (h - 0.25) / 2; body.castShadow = true; root.add(body);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd8a888 })); hd.position.y = h - 0.13; hd.castShadow = true; root.add(hd);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.1), m); nose.position.set(0, h - 0.13, 0.15); root.add(nose);
  const head = new THREE.Object3D(); head.position.y = h - 0.13; root.add(head); const handR = new THREE.Object3D(); handR.position.set(-0.3, h * 0.5, 0); root.add(handR);
  let t = 0; return { root, height: h, head, handR, kind, flame: null, setGlow() {}, dispose() {}, update(dt, s = {}) { t += dt; body.rotation.x = (s.speed || 0) * 0.03; body.position.y = (h - 0.25) / 2 + Math.abs(Math.sin(t * 6)) * 0.04 * Math.min(1, (s.speed || 0)) - (s.pose === 'kneel' || s.pose === 'sit' ? 0.4 : s.pose === 'down' ? 0.6 : 0); } };
}
export function makeSierpe(o = {}) {
  const N = 30, root = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x1f7a5a, roughness: 0.3 }), parts = [], trail = [];
  for (let i = 0; i < N; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.75 * (1 - i / N * 0.7), 10, 8), mat); root.add(s); parts.push(s); }
  return { root, head: parts[0], points: parts.map(p => p.position), radius: 0.78, dispose() {}, update(dt, p, d) { trail.unshift(p.clone()); if (trail.length > N * 6) trail.pop(); parts.forEach((s, i) => s.position.copy(trail[Math.min(trail.length - 1, i * 5)])); } };
}
export const makeCuelebre = makeSierpe;
export function demo() { return new THREE.Group(); }
