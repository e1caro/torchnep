import * as THREE from 'three';

// An optional encounter: a figure of the city, or a thing of it, that the player may stop for. The words are in the ink (one knot), the
// place in the district, and this puts the two together. While it plays: the bars come in, she walks to her mark, the first picture is
// held, and from the line tagged `# cam:auto` in the ink the talk frames itself. Everything is put back at the end.
//
//   encuentro(g, 'sefardi', '@viajero', 'Hablar', { from: [x, y, z], to: '@viajero', fov: 34, stand: 'sefEspe', face: '@viajero' });
//
//   from, to, fov, move   the first picture (see g.shot); from null: the talk frames itself from the start
//   stand, face           where the player walks to, and what she looks at from there; both may be left out
//   r                     2.2   how near the label shows
//   visit                 16    how far the test player goes out of its way for it ({ r, door, sec }: it is behind that door; sec: before it gives up)
//   before, after         run just before the first line and after the last, inside the scene
export function encuentro(g, knot, at, label, { from = null, to = at, fov = 36, move = [0.03, 0, 0.02], stand = null, face = at, r = 2.2, visit = 16, before = null, after = null, icon } = {}) {
  const it = g.thing(knot, at, label, () => g.cine(async () => {
    await before?.(); if (from) g.shot(from, to, { fov, move });
    const turn = () => { const q = g.pt(face), p = g.player.pos; g.player.faceTo = Math.atan2(q.x - p.x, q.z - p.z); }, there = stand ? g.walk(stand, { r: 0.3 }).then(turn) : turn();
    await g.say(knot); await there; await after?.();
  }), { r, once: true, visit, ...(icon ? { icon } : {}) });
  if (stand) it.stand = g.pt(stand);      // the test player comes to the mark, not to the person
  return it;
}

/** Put a small thing in somebody's right hand: its +Y runs along the fingers. at: how far along it the hand closes, in metres. */
export function inHand(g, id, thing, at = 0, [x, z] = [0, 0]) { const h = g.actor(id)?.char?.handR; if (!h) return thing; thing.rotation.z = Math.PI; thing.position.set(x, at, z); h.add(thing); return thing; }

/** Hang a small thing on somebody: at [x, y, z] in metres of their own (y from the feet, or from the bone itself with { own }; z forward). It moves with that bone from then on. */
export function onBody(g, id, thing, [x, y, z], bone = 'Spine2', { own = false } = {}) {
  const a = g.actor(id), root = a?.char?.root, b = root?.getObjectByName('Bip01_' + bone); if (!b) return thing; root.updateWorldMatrix(true, true);
  if (own) { const q = root.worldToLocal(b.getWorldPosition(new THREE.Vector3())); x += q.x; y += q.y; z += q.z; }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), thing.quaternion, thing.scale).premultiply(root.matrixWorld); m.premultiply(b.matrixWorld.clone().invert()).decompose(thing.position, thing.quaternion, thing.scale); b.add(thing); return thing;
}

/** How far forward somebody's clothes reach at that place of their front (metres of their own, as in onBody), so that a label can be pinned on them and not under them. */
export function frente(g, id, x, y, z = 0.2) {
  const root = g.actor(id)?.char?.root; if (!root) return z; root.updateWorldMatrix(true, true); const from = root.localToWorld(new THREE.Vector3(x, y, 1)), dir = root.localToWorld(new THREE.Vector3(x, y, 0)).sub(from).normalize();
  let best = null; root.traverse(o => { if (!o.isMesh) return; const B = o.boundingSphere;      // all the people share one sphere: it is put aside, never recomputed
    try { if (o.isSkinnedMesh) o.boundingSphere = null; const h = new THREE.Raycaster(from, dir, 0, 1).intersectObject(o, false)[0]; if (h && (best === null || h.distance < best)) best = h.distance; } catch (e) { /* a mesh that cannot be asked */ } if (o.isSkinnedMesh) o.boundingSphere = B; }); return best === null ? z : 1 - best;
}

/** Round spectacles on somebody's nose: before their own eyes, as wide as these are apart, and in front of brow and cheeks all the way round. */
export function lentes(g, id, metal) {
  const o = gafas(g.eng.M, metal), root = g.actor(id)?.char?.root, eye = ['L', 'R'].map(k => root?.getObjectByName(`Bip01_${k}Eye`)); if (!eye[0] || !eye[1]) return onBody(g, id, o, [0, 0.086, 0.118], 'Head', { own: true });
  root.updateWorldMatrix(true, true); const [A, B] = eye.map(b => root.worldToLocal(b.getWorldPosition(new THREE.Vector3()))), x = (A.x + B.x) / 2, y = (A.y + B.y) / 2 - 0.002, ze = (A.z + B.z) / 2, k = Math.abs(A.x - B.x) / 0.064; o.scale.setScalar(k);
  let z = ze + 0.02; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, f = frente(g, id, x + (s * 0.032 + Math.cos(a) * 0.0215) * k, y + Math.sin(a) * 0.0215 * k, z); if (f < ze + 0.045) z = Math.max(z, f); }
  return onBody(g, id, o, [x, y, z + 0.004], 'Head');
}

/** A pair of round spectacles, to be hung on a head: onBody(g, id, gafas(M), [0, 0.086, 0.118], 'Head', { own: true }). */
export function gafas(M, metal = M.oro) {
  const o = new THREE.Group(), cr = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.05 });
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0026, 6, 24), metal); t.position.x = s * 0.032; const v = new THREE.Mesh(new THREE.CircleGeometry(0.0205, 18), cr); v.position.x = s * 0.032; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.1, 5), metal); p.rotation.x = Math.PI / 2; p.position.set(s * 0.058, 0.003, -0.05); o.add(t, v, p); }
  o.add(new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.002, 5, 12, Math.PI), metal)); return o;
}

/** A thing round somebody's arm, half way between shoulder and elbow: its own Z runs along the arm. */
export function enBrazo(g, id, thing, side = 'L', k = 0.5) {
  const root = g.actor(id)?.char?.root, b = root?.getObjectByName(`Bip01_${side}_UpperArm`), f = root?.getObjectByName(`Bip01_${side}_Forearm`); if (!b || !f) return thing;
  thing.position.copy(f.position).multiplyScalar(k); thing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.position.clone().normalize()); b.add(thing); return thing;
}
