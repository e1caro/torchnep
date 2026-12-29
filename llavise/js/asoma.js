// Is any of that water seen? What the water shows is the whole street drawn once more, as many orders as the picture itself; and it was drawn whenever the water lay ahead, although it were at the bottom of a pit behind twelve houses.
// The graphics card knows: while the sheet of water is drawn it is asked whether one single point of it passed in front of what is already there (an occlusion query). The answer comes one or two pictures later, without waiting for it.
// While nothing of it is seen the reflection is not drawn. When the camera jumps, or the water has been outside the picture, it is drawn again until the card says otherwise, so that nobody ever sees an old reflection.
import * as THREE from 'three';
const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _p = new THREE.Vector3(), _d = new THREE.Vector3();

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
      const ahead = s.mesh.visible && _f.intersectsObject(s.mesh); if (jump || !ahead) { s.seen = true; s.turn++; } if (ahead && s.seen) any = true;
    }
    this.may = !!gl; return any;
  }
  dispose() { for (const s of this.list) if (s.q) this.gl.deleteQuery(s.q); this.list.length = 0; }
}
