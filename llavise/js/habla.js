// The light on whoever speaks. In a conversation shot three lights work on a face, as on a film set, and each one stands for something that is really there:
//   key    comes from the side of the strongest lamp near them, with its colour; from the moon where there is none. Never from the lens: between 35 and 70 degrees to one side, so that a face has a lit and a shaded half
//   rim    from behind on the other side: the next lamp if one hangs there, else the cold of the sky
//   fill   weak, low and in the colour of the shade of the place, a fifth of the key. It is the light that travels with the camera (gfx.hero); while somebody speaks it stays 2.4 m from them, or in a close shot it would wipe out the shaded half
// By day the sun does it all: more light only flattened a face. A faint rim stays.
// The lights are always in the scene, dark while nobody speaks: their number must not change, or every material is compiled again. Nothing is drawn twice for this.
import * as THREE from 'three';

const { sin, cos, atan2, hypot, min, max, abs, PI, exp } = Math, V = () => new THREE.Vector3(), C = c => new THREE.Color(c), clamp = (x, a, b) => x < a ? a : x > b ? b : x, turn = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const MOON = C(0xa9c6ff), PALE = C(0xffffff), _p = V(), _c = C(0);
const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, even = (c, white, L) => { c.lerp(PALE, white); return c.multiplyScalar(L / max(lum(c), 0.05)); };   // lamps differ in colour, not in how much they burn

// Which lamps play key and rim for a head at h seen from azimuth ca. Azimuths are kept against the lens: 0 = beside the camera, PI = behind the speaker.
function choose(g, S, h, ca, day) {
  const sun = turn(atan2(g.keyDir.x, g.keyDir.z) - ca); S.kE = 0;
  if (day) { S.side = sun > 0 ? -1 : 1; S.az = S.side * 0.8; S.el = 0.12; S.kc.set(g.mood.hemiGround); even(S.kc, 0.55, 0.8); S.rz = -S.side * 2.4; S.rc.set(g.mood.key); even(S.rc, 0.3, 0.8); return; }
  let K = null, R = null, ke = 0, re = 0; for (const l of g.lamps) { const dx = l.pos.x - h.x, dz = l.pos.z - h.z, dy = l.pos.y - h.y, d = hypot(dx, dy, dz); if (d > (l.range ?? 9) * 1.5 || d < 0.3) continue; const E = (l.intensity ?? 1) * g.mood.lampI / max(d, 1) ** 1.5, a = turn(atan2(dx, dz) - ca), f = 0.5 + 0.5 * cos(a);
    const kk = E * (0.25 + 0.75 * f) * (a * S.side > 0 ? 1.35 : 1), rr = E * (1 - f); if (abs(a) < 2.2 && kk > ke) { ke = kk; K = { a, el: atan2(dy, hypot(dx, dz)), l }; } if (abs(a) > 1.7 && rr > re) { re = rr; R = { a, l }; } }
  if (!K || ke < 0.012) { K = { a: abs(sun) < 2.2 ? sun : S.side * 0.9, el: 0.75, l: null }; }
  S.side = K.a < 0 ? -1 : 1; S.az = S.side * clamp(abs(K.a), 0.62, 1.2); S.el = clamp(K.el, 0.3, 0.8); S.kE = min(1, ke / 0.45); S.kc.set(K.l ? K.l.color ?? 0xffb45e : g.mood.key); even(S.kc, K.l ? 0.30 : 0.2, 0.72);
  S.rz = R && re > 0.015 && R.a * S.side < 0 ? -S.side * clamp(abs(R.a), 2.1, 2.45) : -S.side * 2.25; if (R && re > 0.015 && R.a * S.side < 0) { S.rc.set(R.l.color ?? 0xffb45e); even(S.rc, 0.3, 0.7); } else S.rc.copy(MOON);
}

/** Once a picture, after the camera has moved. focus: whom the camera follows. */
export function habla(g, dt, focus) {
  const S = g.luzHabla ??= { side: 1, az: 0.9, el: 0.5, rz: -2.4, kE: 0, kc: C(0xffe4c4), rc: MOON.clone(), was: g.camera.position.clone(), who: null, t: 0, cool: g.hero.color.clone() }, c = g.camera.position, H = g.hero, day = g.moodName === 'day' || g.moodName === 'dawn';
  const sub = g.subject, h = sub?.head, near = !!h && h.distanceTo(c) < 11, cut = S.was.distanceTo(c) > 1.2; S.was.copy(c); g.pK += ((near ? 1 : 0) - g.pK) * min(1, dt * 5); if (g.pK < 0.01) g.pK = 0; const k = g.pK;
  H.position.copy(c); H.position.y += 0.5; if (focus) H.position.lerp(focus, 0.25).setY(max(c.y, focus.y + 1.6) + 0.3);
  if (focus) { _p.copy(focus).setY(focus.y + 1.5); const d = H.position.distanceTo(_p); if (d < 2.4) H.position.sub(_p).multiplyScalar(2.4 / max(d, 0.05)).add(_p); }   // a lens close to her face, nobody speaking: a hand away from it this light left it white and flat
  if (near) { const ca = atan2(c.x - h.x, c.z - h.z), big = max(1, (sub.height ?? 1.7) / 1.8), other = S.who !== sub, put = (az, el, d) => _p.set(h.x + sin(ca + az) * cos(el) * d, h.y + sin(el) * d, h.z + cos(ca + az) * cos(el) * d); S.t -= dt; if (cut || other || S.t <= 0) { choose(g, S, h, ca, day); S.t = 0.7; S.who = sub; }
    const f = cut || k < 0.2 ? 1 : 1 - exp(-dt * 5); g.pKey.position.lerp(put(S.az, S.el, 1.75 * big), f); g.pRim.position.lerp(put(S.rz, 0.5, 1.5 * big), f); g.pKey.color.lerp(S.kc, f); g.pRim.color.lerp(S.rc, f); g.pKey.distance = 7 * big; g.pRim.distance = 5 * big;
    H.position.lerp(put(-S.side * 0.7, 0.05, 2.4 * big), k); } else S.who = null;
  _c.set(g.mood.hemiSky); even(_c, 0.35, 0.55); H.color.copy(S.cool).lerp(_c, k); H.intensity = day ? 0 : 5 - 3.7 * k; g.pKey.intensity = k * (day ? 0 : 4.8 + 1.8 * S.kE); g.pRim.intensity = k * (day ? 4 : 10);
  const fill = day ? 0 : 1 - 0.65 * k; if (abs(fill - g.fillK) > 0.02 || (fill !== g.fillK && (k === 0 || k > 0.99))) { g.fillK = fill; for (const m of g.fillMats) m.emissiveIntensity = fill; }   // the glow of their own that keeps figures from going black flattens a face
}
