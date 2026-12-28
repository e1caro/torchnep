// Effects. Effekseer plays the authored ones (seals, impacts, water, light) inside the scene's own render pass,
// so they are hidden by walls and pick up bloom. A small particle pool of our own does dust, sparks and splashes.
import * as THREE from 'three';
import { clamp } from './core.js';

const FILES = { seal: 'Cure1', hit: 'Blow1', impact: 'ToonHit', light: 'Light', water: 'ToonWater', arrow: 'Arrow1' };
const BASE = new URL('../vendor/effekseer/', import.meta.url).href;

export class Fx {
  constructor(gfx) {
    this.gfx = gfx; this.ctx = null; this.effects = {}; this.live = [];
    // our own particles: one Points object, a ring buffer of 600
    const N = this.N = 600, g = new THREE.BufferGeometry();
    this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N);
    this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N); this.grav = new Float32Array(N); this.col = new Float32Array(N * 3); this.size0 = new Float32Array(N); this.next = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { px: { value: 600 } },
      vertexShader: `attribute float size; attribute vec4 color; varying vec4 vC; uniform float px; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*px/max(-mv.z,0.3),1.0,90.0); }`,
      fragmentShader: `varying vec4 vC; void main(){ vec2 d=gl_PointCoord-0.5; float a=smoothstep(0.5,0.05,length(d)); gl_FragColor=vec4(vC.rgb*a*vC.a,1.0); }` }));
    this.points.frustumCulled = false; this.points.renderOrder = 6; gfx.scene.add(this.points);
    // Effekseer draws when this invisible object comes up in the render list: last, with the scene's depth still bound.
    const hook = this.hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
    hook.frustumCulled = false; hook.renderOrder = 999;
    hook.onBeforeRender = (renderer, scene, camera) => {
      if (!this.ctx || gfx.inReflection || !this.live.length) return;
      this.ctx.setProjectionMatrix(camera.projectionMatrix.elements); this.ctx.setCameraMatrix(camera.matrixWorldInverse.elements);
      // Effekseer leaves GL in its own state; three is told to forget what it cached, and is given its render target back
      const rt = renderer.getRenderTarget();
      this.ctx.draw(); renderer.resetState(); renderer.setRenderTarget(rt);
    };
    gfx.scene.add(hook);
  }

  async init(onProgress) {
    const eff = globalThis.effekseer; if (!eff) return false; this.busy = true;   // it may be called with the game already on screen: see update()
    try {
      await new Promise((ok, no) => eff.initRuntime(BASE + 'effekseer.wasm', ok, () => no(new Error('effekseer runtime'))));
      const ctx = eff.createContext(); ctx.init(this.gfx.renderer.getContext(), { instanceMaxCount: 2000, squareMaxCount: 6000 });
      ctx.setRestorationOfStatesFlag(false);
      const names = Object.keys(FILES); let done = 0;
      // an effect that neither loads nor fails (a host that answers with an error page) must not hold the game up
      await Promise.all(names.map(n => new Promise((ok) => { const late = setTimeout(() => { console.warn('effect not loaded in time:', n); ok(); }, 12000); const e = ctx.loadEffect(BASE + 'fx/' + FILES[n] + '.efkefc', 1, () => { clearTimeout(late); this.effects[n] = e; onProgress?.(++done / names.length); ok(); }, () => { clearTimeout(late); console.warn('effect not loaded:', n); ok(); }); })));
      this.ctx = ctx; return true;
    } catch (e) { console.warn('Effekseer off:', e.message); return false; } finally { this.busy = false; this.gfx.renderer.resetState(); }
  }

  // name: seal | hit | impact | light | water | arrow. Falls back to our own sparks if Effekseer is not there.
  play(name, pos, { scale = 1, color = null, rotY = 0, speed = 1 } = {}) {
    const e = this.effects[name];
    if (!this.ctx || !e) { this.burst(pos, { n: 24, color: color ?? 0xffc477, speed: 3 * scale, life: 0.7 }); return null; }
    const h = this.ctx.play(e, pos.x, pos.y, pos.z); h.setScale(scale, scale, scale); if (rotY) h.setRotation(0, rotY, 0); if (speed !== 1) h.setSpeed(speed);
    if (color != null) { const c = new THREE.Color(color); h.setAllColor(Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255); }
    this.live.push({ h, t: 0 }); return h;
  }

  burst(pos, { n = 16, color = 0xffc477, speed = 2.5, life = 0.6, size = 0.06, gravity = 6, up = 1, spread = 1 } = {}) {
    const c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = this.next = (this.next + 1) % this.N, a = Math.random() * 6.283, e = Math.random();
      this.p.set([pos.x, pos.y, pos.z], i * 3);
      const s = speed * (0.4 + 0.6 * Math.random());
      this.vel.set([Math.cos(a) * s * spread * (1 - e * 0.5), (0.2 + e) * s * up, Math.sin(a) * s * spread * (1 - e * 0.5)], i * 3);
      this.life[i] = this.max[i] = life * (0.5 + 0.5 * Math.random()); this.grav[i] = gravity; this.col.set([c.r, c.g, c.b], i * 3); this.size0[i] = size * (0.6 + 0.8 * Math.random());
    }
  }
  // drifting motes for the air of a place: call once per frame with a centre, keeps a few alive
  motes(centre, color = 0x9db8ff, rate = 0.25) {
    if (Math.random() > rate) return;
    const i = this.next = (this.next + 1) % this.N;
    this.p.set([centre.x + (Math.random() - 0.5) * 16, centre.y + Math.random() * 4.5, centre.z + (Math.random() - 0.5) * 16], i * 3);
    this.vel.set([(Math.random() - 0.5) * 0.12, 0.03 + Math.random() * 0.06, (Math.random() - 0.5) * 0.12], i * 3);
    this.life[i] = this.max[i] = 5 + Math.random() * 4; this.grav[i] = 0; const c = new THREE.Color(color); this.col.set([c.r, c.g, c.b], i * 3); this.size0[i] = 0.018 + Math.random() * 0.02;
  }

  update(dt) {
    if (this.busy) this.gfx.renderer.resetState();   // its pictures arrive between two of ours and leave GL in their own state
    if (this.ctx) { this.ctx.update(dt * 60); for (let i = this.live.length - 1; i >= 0; i--) { const l = this.live[i]; l.t += dt; if (!l.h.exists || l.t > 12) { if (l.h.exists) l.h.stop(); this.live.splice(i, 1); } } }
    const { p, c, s, vel, life, max, grav, col, size0, N } = this;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { if (c[i * 4 + 3] !== 0) { c[i * 4 + 3] = 0; s[i] = 0; } continue; }
      life[i] -= dt; const j = i * 3; vel[j + 1] -= grav[i] * dt;
      p[j] += vel[j] * dt; p[j + 1] += vel[j + 1] * dt; p[j + 2] += vel[j + 2] * dt;
      const k = clamp(life[i] / max[i]), a = Math.min(1, k * 3) * Math.min(1, (1 - k) * 8 + 0.2);
      c[i * 4] = col[j]; c[i * 4 + 1] = col[j + 1]; c[i * 4 + 2] = col[j + 2]; c[i * 4 + 3] = a * 1.6; s[i] = size0[i];
    }
    const g = this.points.geometry; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
    this.points.material.uniforms.px.value = this.gfx.h * this.gfx.dpr;
  }
  stopAll() { this.ctx?.stopAll(); this.live.length = 0; this.life.fill(0); }
}
