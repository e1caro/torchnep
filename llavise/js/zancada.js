// The sun and its shadow follow the player in strides of about two metres instead of at every step, so that the shadow of what stands still can be kept from one picture to the next (Lote.sunlit in js/lote.js).
// The strides are a whole number of points of the shadow map, counted along the map itself: from one to the next every shadow falls on the same points as before and nothing swims.
import * as THREE from 'three';
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LONG = +(new URLSearchParams(location.search).get('zancada') ?? 2);
/** Puts in t where the light looks at. focus: the player; dir: where the light comes from; shadow: that of the light. */
export function stride(t, focus, dir, shadow) {
  const c = shadow.camera, texel = (c.right - c.left) / shadow.mapSize.x, s = Math.max(1, Math.round(LONG / texel)) * texel; _z.copy(dir).normalize(); _x.crossVectors(UP, _z); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x);
  const go = v => Math.round(focus.dot(v) / s) * s; return t.set(0, 0, 0).addScaledVector(_x, go(_x)).addScaledVector(_y, go(_y)).addScaledVector(_z, go(_z));
}
