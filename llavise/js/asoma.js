// Is any of that water seen? What the water shows is the whole street drawn once more, as many orders as the picture itself; and it was drawn whenever the water lay ahead, although it were at the bottom of a pit behind twelve houses.
// The graphics card knows: while the sheet of water is drawn it is asked whether one single point of it passed in front of what is already there (an occlusion query). The answer comes one or two pictures later, without waiting for it.
// While nothing of it is seen the reflection is not drawn. When the camera jumps, or the water has been outside the picture, it is drawn again until the card says otherwise, so that nobody ever sees an old reflection.
// And of what stands round the water little is ever reflected in it: from under the ground, where the mirrored eye is, the sheet is a window, and only what can be seen through that window is drawn (falls()).
// From the postern of the quay, thirty metres from the river, that leaves out all that stands on the land between.
import * as THREE from 'three';
import { casa } from './lumbres.js';
const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), WHOLE = /[?&]ventana=0/.test(location.search);

export class Asoma {
  constructor(renderer) { const gl = renderer.getContext(); this.gl = gl.beginQuery && !/[?&]asoma=0/.test(location.search) ? gl : null; this.list = []; this.may = false; this.p = new THREE.Vector3(1e9, 0, 0); this.d = new THREE.Vector3(); }
  /** One more sheet that shows the reflection. */
  add(mesh) {
    const s = { mesh, seen: true, turn: 0, asked: -1, q: null, open: false }, gl = this.gl; this.list.push(s); if (!gl) return;
    mesh.onBeforeRender = () => { if (!this.may || s.asked >= 0) return; gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, s.q ??= gl.createQuery()); s.open = true; };
    mesh.onAfterRender = () => { if (!s.open) return; s.open = false; gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); s.asked = s.turn; };
  }
  /** After the picture: nobody else who draws the water (the warm-up, a look from another place) is to be asked. */
  close() { this.may = false; }
  /** Before the picture: whether the reflection has to be drawn for this camera. */
  any(cam) {
    const gl = this.gl; _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _p.setFromMatrixPosition(cam.matrixWorld); _d.setFromMatrixColumn(cam.matrixWorld, 2);
    const jump = _p.distanceToSquared(this.p) > 0.25 || _d.dot(this.d) < 0.966; this.p.copy(_p); this.d.copy(_d); let any = false;
    for (const s of this.list) {
      if (gl && s.asked >= 0 && gl.getQueryParameter(s.q, gl.QUERY_RESULT_AVAILABLE)) { if (s.asked === s.turn) s.seen = !!gl.getQueryParameter(s.q, gl.QUERY_RESULT); s.asked = -1; }
      const ahead = s.ahead = s.mesh.visible && _f.intersectsObject(s.mesh); if (jump || !ahead) { s.seen = true; s.turn++; } if (ahead && s.seen) any = true;
    }
    this.may = !!gl; return any;
  }
  /** Before the reflection is drawn. eye: the mirrored camera; y: the height of the water; P: how it projects. A window for each sheet that lies ahead: four planes through the eye and the edges of the sheet. */
  window(eye, y, P) {
    const W = this.windows ??= []; W.length = 0; this.eye = eye; if (WHOLE || this.whole) return; const wide = Math.max(1 / P.elements[0], 1 / P.elements[5]);
    for (const { mesh: m, ahead } of this.list) {
      if (!ahead) continue; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, x0 = m.position.x + b.min.x, x1 = m.position.x + b.max.x, z0 = m.position.z + b.min.z, z1 = m.position.z + b.max.z, C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], w = { n: [], k: 0.035 * 1.7 * 2 * (m.material.uniforms.ripple?.value ?? 1) * wide + 0.01 };   // k: how far the ripples carry a reflection, for each metre of distance (WATER_FS in js/gfx.js), and a little more
      for (let i = 0; i < 4; i++) { const [ax, az] = C[i], [bx, bz] = C[(i + 1) % 4]; _a.set(ax - eye.x, y - eye.y, az - eye.z); _b.set(bx - eye.x, y - eye.y, bz - eye.z); const n = new THREE.Vector3().crossVectors(_a, _b).normalize(); _a.set((x0 + x1) / 2 - eye.x, y - eye.y, (z0 + z1) / 2 - eye.z); if (n.dot(_a) < 0) n.negate(); w.n.push(n); } W.push(w);
    }
  }
  /** Whether the reflection of a ball can fall on the water. */
  falls(x, y, z, r) {
    const W = this.windows; if (!W?.length) return true; const e = this.eye; x -= e.x; y -= e.y; z -= e.z; const d = Math.sqrt(x * x + y * y + z * z);
    for (const w of W) { const m = -(r + w.k * d); let all = true; for (const n of w.n) if (n.x * x + n.y * y + n.z * z < m) { all = false; break; } if (all) return true; } return false;
  }
  /** The people whose reflection does not fall on it are put aside; what is hidden goes in off. Whoever carries a light stays: without it the rest would be lit in another way. */
  aside(off) {
    const E = casa.eng; if (!E || !this.windows?.length) return; const go = (a, root, p, h) => { if (!root?.visible) return; if (a.lampara === undefined) { a.lampara = false; root.traverse(o => { if (o.isLight) a.lampara = true; }); } if (a.lampara || this.falls(p.x, p.y + h / 2, p.z, h * 0.62 + (a.wide ?? 1.3))) return; root.visible = false; off.push(root); };
    for (const a of E.actors.list) if (!a.hidden) go(a, a.char?.root, a.vis, a.height); const p = E.player; if (p?.char) go(p, p.char.root, p.vis, 1.75);
  }
  dispose() { for (const s of this.list) if (s.q) this.gl.deleteQuery(s.q); this.list.length = 0; }
}
