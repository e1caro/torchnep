// Input (keyboard and mouse, gamepad, touch with a nipplejs stick), the player's movement on Jolt's virtual
// character, and the third-person camera with its spring arm and its cinematic mode.
import * as THREE from 'three';
import * as nip from 'nipplejs';
import { clamp, damp, dampAngle, lerp, isTouch, opts, ev, TAU, angDiff } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.edges = new Set(); this.held = new Set();
    this.locked = false; this.enabled = true; this.touch = isTouch; this.pad = null; this.padPrev = []; this.stick = { x: 0, y: 0 }; this.lookTouch = null; this.lastDevice = isTouch ? 'touch' : 'keys';
    const map = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'use', Enter: 'use', KeyF: 'throw', KeyQ: 'lamp', Escape: 'menu', KeyP: 'menu', Tab: 'journal', KeyM: 'map', KeyC: 'walk', KeyR: 'whistle' };
    addEventListener('keydown', e => { const a = map[e.code]; if (!a) return; if (e.target?.tagName === 'INPUT' && e.code !== 'Escape') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!this.keys.has(a)) this.edges.add(a); this.keys.add(a); this.lastDevice = 'keys'; });
    addEventListener('keyup', e => { const a = map[e.code]; if (a) this.keys.delete(a); });
    addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', e => { if (!this.touch || e.pointerType !== 'touch') { if (!this.locked && this.wantLock) this.lock(); if (e.button === 0) { this.edges.add('fire'); this.keys.add('fire'); } if (e.button === 2) { this.edges.add('throw'); this.keys.add('throw'); } } });
    addEventListener('mouseup', e => { if (e.button === 0) this.keys.delete('fire'); if (e.button === 2) this.keys.delete('throw'); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (this.locked || (e.buttons & 1 && !this.touch && this.dragLook)) { this.look.x += e.movementX || 0; this.look.y += e.movementY || 0; this.lastDevice = 'keys'; } });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; ev.emit('lock', this.locked); });
    document.addEventListener('pointerlockerror', () => { this.dragLook = true; });
    this.wantLock = false; this.dragLook = false;
    if (this.touch) this.setupTouch();
  }
  // A page driven by a test never takes the pointer: Chrome would hold the real mouse of the person at that computer inside the test's window, even with no window to see.
  lock() { if (navigator.webdriver || /[?&]bot=/.test(location.search)) { this.dragLook = true; return; } try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => { this.dragLook = true; }); } catch (e) { this.dragLook = true; } }
  unlock() { try { document.exitPointerLock?.(); } catch (e) { /* not locked */ } }

  setupTouch() {
    const zone = document.getElementById('stick'); if (!zone) return;
    try {
      const lib = nip.default ?? nip, m = lib.create({ zone, mode: 'dynamic', color: '#efe7d6', size: 120, restOpacity: 0.35, fadeTime: 120 });
      m.on('move', (e, d) => { const data = d ?? e.data; const f = Math.min(1, data.force ?? 1); this.stick.x = (data.vector?.x ?? 0) * f; this.stick.y = (data.vector?.y ?? 0) * f; this.lastDevice = 'touch'; });
      m.on('end', () => { this.stick.x = this.stick.y = 0; });
    } catch (e) { console.warn('touch stick off', e.message); }
    // the right half of the screen turns the camera
    const pad = document.getElementById('lookpad');
    pad?.addEventListener('pointerdown', e => { if (this.lookTouch == null) { this.lookTouch = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; pad.setPointerCapture?.(e.pointerId); } });
    pad?.addEventListener('pointermove', e => { if (e.pointerId === this.lookTouch) { this.look.x += (e.clientX - this.lx) * 2.2; this.look.y += (e.clientY - this.ly) * 2.2; this.lx = e.clientX; this.ly = e.clientY; } });
    const end = e => { if (e.pointerId === this.lookTouch) this.lookTouch = null; };
    pad?.addEventListener('pointerup', end); pad?.addEventListener('pointercancel', end);
    for (const b of document.querySelectorAll('[data-act]')) {
      const a = b.dataset.act;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.edges.add(a); this.held.add(a); b.classList.add('on'); this.lastDevice = 'touch'; });
      const up = () => { this.held.delete(a); b.classList.remove('on'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    }
  }

  frame() {
    // gamepad
    const gp = navigator.getGamepads?.()?.find?.(g => g && g.connected && g.mapping === 'standard') ?? null; let gx = 0, gy = 0;
    if (gp) {
      const dz = v => Math.abs(v) < 0.16 ? 0 : v; gx = dz(gp.axes[0]); gy = -dz(gp.axes[1]);
      this.look.x += dz(gp.axes[2]) * 22; this.look.y += dz(gp.axes[3]) * 16;
      const names = { 0: 'jump', 1: 'menuBack', 2: 'use', 3: 'lamp', 5: 'throw', 7: 'throw', 4: 'run', 6: 'run', 9: 'menu', 8: 'journal', 10: 'run', 12: 'navUp', 13: 'navDown', 14: 'navLeft', 15: 'navRight' };
      gp.buttons.forEach((b, i) => { const a = names[i]; if (!a) return; if (b.pressed && !this.padPrev[i]) { this.edges.add(a); this.lastDevice = 'pad'; if (a === 'jump') this.edges.add('ok'); } if (b.pressed) this.held.add('pad:' + a); else this.held.delete('pad:' + a); this.padPrev[i] = b.pressed; });
      if (gx || gy) this.lastDevice = 'pad';
    }
    const k = this.keys; let x = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), y = (k.has('up') ? 1 : 0) - (k.has('down') ? 1 : 0);
    if (x && y) { x *= 0.7071; y *= 0.7071; }
    x += gx + this.stick.x; y += gy + this.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.move.x = x; this.move.y = y;
  }
  down(a) { return this.keys.has(a) || this.held.has(a) || this.held.has('pad:' + a); }
  hit(a) { return this.edges.has(a); }
  take(a) { const h = this.edges.has(a); this.edges.delete(a); return h; }
  endFrame() { this.edges.clear(); this.look.x = this.look.y = 0; }
}

export class Player {
  constructor(eng, char) {
    this.eng = eng; this.char = char; this.body = eng.phys.addCharacter({ pos: V(0, 0.1, 0) });
    this.pos = this.body.pos; this.vis = V(); this.yaw = 0; this.vel = V(); this.wish = V(); this.speed = 0; this.grounded = true; this.airT = 0; this.coyote = 0; this.jumpBuf = 0; this.control = true;
    this.pose = null; this.poseT = 0; this.noise = 0; this.stepT = 0; this.landed = 0; this.light = 0; this.look = null; this.talk = false; this.frozen = false; this.pushT = 0;
    eng.gfx.actors.add(char.root);
  }
  teleport(p, yaw = this.yaw) { this.eng.phys.teleportCharacter(this.body, V(p.x, p.y + 0.05, p.z)); this.vis.copy(this.body.pos); this.yaw = yaw; this.wish.set(0, 0, 0); this.char.root.position.copy(this.vis); this.char.root.rotation.y = yaw; }
  setPose(p) { if (this.pose !== p) { this.pose = p; this.poseT = 0; } }

  // one fixed physics step
  step(dt, input, camYaw) {
    const eng = this.eng, can = this.control && !this.frozen && !this.pose;
    let mx = can ? input.move.x : 0, my = can ? input.move.y : 0;
    if (this.auto) { mx = this.auto.x; my = this.auto.y; }       // the test bot and scripted walks steer here, in world space
    const mag = Math.min(1, Math.hypot(mx, my));
    const run = (can && input.down('run')) || this.auto?.run, walk = opts.walk !== (can && input.keys.has('walk')) ;
    const top = this.slow ? 1.5 : run ? 6.6 : (walk || mag < 0.55) ? 2.0 : 4.3;
    let wx, wz;
    if (this.auto) { wx = mx; wz = my; } else { const s = Math.sin(camYaw), c = Math.cos(camYaw); wx = mx * c - my * s; wz = -mx * s - my * c; }
    const tgt = V(wx, 0, wz); if (tgt.lengthSq() > 1) tgt.normalize(); tgt.multiplyScalar(top * (this.auto ? 1 : Math.max(mag, mag > 0 ? 0.35 : 0)));
    const water = eng.world?.waterAt(this.pos); if (water) tgt.multiplyScalar(0.6);
    const accel = this.grounded ? (tgt.lengthSq() > 0.01 ? 14 : 18) : 3.5;
    this.wish.x = damp(this.wish.x, tgt.x, accel, dt); this.wish.z = damp(this.wish.z, tgt.z, accel, dt);
    // soft push away from people, so the player cannot walk through them
    for (const a of eng.actors?.list ?? []) { if (!a.solid || a.hidden) continue; const dx = this.pos.x - a.pos.x, dz = this.pos.z - a.pos.z, d = Math.hypot(dx, dz), r = (a.radius ?? 0.35) + 0.33; if (a.mode === 'follow' && a.target === this) { if (d < r + 0.12 && Math.abs(this.pos.y - a.pos.y) < 1.6) this.makeWay(a, dx, dz, tgt, dt); }   // a companion never bars a doorway: she steps aside, and leans on nobody
      else if (d < r && d > 0.001 && Math.abs(this.pos.y - a.pos.y) < 1.6) { const k = (r - d) / r * 5; this.wish.x += dx / d * k; this.wish.z += dz / d * k; } }
    this.coyote = this.grounded ? 0.12 : Math.max(0, this.coyote - dt);
    if (can && input.take('jump')) this.jumpBuf = 0.14; else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.auto?.jump) { this.jumpBuf = 0.14; this.auto.jump = false; }
    let jump = 0; if (this.jumpBuf > 0 && this.coyote > 0) { jump = 6.4; this.jumpBuf = 0; this.coyote = 0; eng.audio?.sfx('jump', { vol: 0.5 }); }
    const wasGrounded = this.grounded, vyBefore = this.body.vel.y;
    eng.phys.moveCharacter(this.body, dt, this.wish, jump);
    this.grounded = this.body.grounded; this.vel.copy(this.body.vel);
    if (!this.grounded) this.airT += dt; else { if (!wasGrounded && this.airT > 0.25) { this.landed = 0.22; this.noise = Math.max(this.noise, 9); eng.audio?.sfx('land', { vol: clamp(-vyBefore / 12, 0.2, 1) }); eng.fx?.burst(this.pos, { n: 8, color: 0x8a8070, speed: 1.2, life: 0.4, size: 0.05, gravity: 2, up: 0.4 }); if (vyBefore < -15) eng.gfx.shake = 0.12; } this.airT = 0; }
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.4 && (tgt.lengthSq() > 0.05)) this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 13, dt);
    if (this.faceTo != null) this.yaw = dampAngle(this.yaw, this.faceTo, 10, dt);
    // footsteps and the noise they make
    if (this.grounded && this.speed > 0.5) { this.stepT -= dt * this.speed; if (this.stepT <= 0) { this.stepT = this.speed > 5 ? 2.5 : 1.75; const surf = water ? 'step_water' : (eng.world?.surface ?? 'step_stone'); eng.audio?.sfx(surf, { vol: clamp(this.speed / 6, 0.25, 0.9) }); if (water) eng.fx?.burst(V(this.pos.x, water.y, this.pos.z), { n: 6, color: 0x9fd8e8, speed: 1.6, life: 0.4, size: 0.04, gravity: 7 }); } }
    this.noise = Math.max(damp(this.noise, 0, 4, dt), (this.grounded ? (this.speed > 5 ? 11 : this.speed > 2.6 ? 6 : this.speed > 0.4 ? 1.8 : 0) : 0) * (this.noiseK ?? 1));
    // The last place she stood. Dropping out of the bottom of the world is a hole in a level, which is our mistake and
    // not hers: put her back there, once; only if that fails too is it a fall.
    if (this.grounded && this.pos.y > -29) { this.rescued = 0; this.safeT = (this.safeT ?? 0) + dt; if (this.safeT > 0.4 || this.safeIn !== eng.world) { this.safeT = 0; this.safeIn = eng.world; (this.safe ??= this.pos.clone()).copy(this.pos); } }
    if (this.pos.y < -30) {
      if (this.safe && this.safeIn === eng.world && !(this.rescued > 0)) { this.rescued = 1; console.warn('fell out of the world at', this.pos.x.toFixed(1), this.pos.z.toFixed(1), 'put back at', this.safe.x.toFixed(1), this.safe.y.toFixed(1), this.safe.z.toFixed(1)); this.teleport(this.safe); this.vel.set(0, 0, 0); }
      else ev.emit('fell');
    }
  }

  /** Walking into a companion: she slips past to the side she is nearer to, and behind the player if there is no room beside. */
  makeWay(a, dx, dz, tgt, dt) {
    const sp = Math.hypot(tgt.x, tgt.z); a.wayT = (a.wayT ?? 0) - dt; if (sp < 0.3 || a.wayT > 0 || !a.agent || (dx * tgt.x + dz * tgt.z) > 0) return;   // only when heading at her
    const ux = tgt.x / sp, uz = tgt.z / sp, s = -dx * uz + dz * ux > 0 ? 1 : -1, nav = this.eng.nav;
    for (const [f, k] of [[0.5, s * 1.0], [0.5, -s * 1.0], [-1.1, s * 0.5], [-1.1, -s * 0.5], [-1.4, 0]]) {
      const x = this.pos.x + ux * f + uz * k, z = this.pos.z + uz * f - ux * k, c = nav.closest(V(x, this.pos.y, z), { x: 0.35, y: 1, z: 0.35 });
      if (c && Math.hypot(c.x - x, c.z - z) < 0.3) { a.setSpeed(3.2); a.agent.requestMoveTarget(c); a.think = 0.7; a.wayT = 0.35; return; } }
  }

  // every rendered frame
  update(dt) {
    this.vis.x = damp(this.vis.x, this.pos.x, 30, dt); this.vis.z = damp(this.vis.z, this.pos.z, 30, dt); this.vis.y = damp(this.vis.y, this.pos.y, this.grounded ? 18 : 40, dt);
    const r = this.char.root; r.position.copy(this.vis); r.rotation.y = this.yaw;
    if (this.pose) this.poseT += dt; this.landed = Math.max(0, this.landed - dt);
    this.char.update(dt, { speed: this.speed, grounded: this.grounded, vy: this.vel.y, pose: this.pose, poseT: this.poseT, talk: this.talk, look: this.look, wind: 0.3 + this.speed * 0.08, sneak: !!this.slow, ground: this.grounded ? this.floor ??= (x, z, y) => { const h = this.eng.phys.raycast({ x, y: y + 0.5, z }, { x, y: y - 0.6, z }, { staticOnly: true }); return h ? h.point.y : null; } : null });
    this.light = this.eng.world ? damp(this.light, this.eng.world.lightAt(V(this.pos.x, this.pos.y + 1, this.pos.z)), 5, dt) : 1;
  }
  get head() { return V(this.vis.x, this.vis.y + 1.55, this.vis.z); }
}

export class CameraRig {
  constructor(eng) { this.eng = eng; this.cam = eng.gfx.camera; this.yaw = 0; this.pitch = 0.22; this.dist = 4.4; this.cur = 4.4; this.shoulder = 0.42; this.side = 1; this.sideK = 1; this.sideT = 0; this.sw = 0; this.swing = 0; this.lookT = 0; this.mode = 'follow'; this.fov = 55; this.pos = V(); this.tgt = V(); this.cine = null; this.aim = 0; this.zoomTo = 4.4; }
  snap(yaw) { this.yaw = yaw + Math.PI; this.pitch = 0.2; this.cur = this.dist; this.fresh = true; }

  // Hold a fixed shot: from and to are Vector3 (or functions returning one, for a moving subject).
  shot(from, to, { fov = 42, cut = true, move = null, dur = 0 } = {}) { this.show(); this.mode = 'cine'; this.cine = { from, to, fov, t: 0, move, dur }; if (cut) this.fresh = true; }
  release() { if (this.mode !== 'follow') { this.mode = 'follow'; this.cine = null; this.fresh = true; } }

  /** Free length of a line from a to b, up to `far`: the level's solids, and doors that are shut (those are not part of it). */
  free(a, b, far) {
    const hit = this.eng.phys.raycast(a, b, { staticOnly: true }); let m = hit ? hit.dist : Infinity; const doors = this.eng.world?.doors, L = a.distanceTo(b);
    for (const id in doors) { const d = doors[id]; if (!d.box || !d.kin || d.open > 0.5 || Math.abs(d.box.c.x - a.x) > far + 2 || Math.abs(d.box.c.z - a.z) > far + 2) continue;
      let t0 = 0, t1 = 1; for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) { const h = d.box.size[i] / 2, v = b[k] - a[k], o = d.box.c[k] - a[k]; if (Math.abs(v) < 1e-6) { if (Math.abs(o) > h) { t0 = 2; break; } continue; } const p = (o - h) / v, q = (o + h) / v; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
      if (t0 > 0.001 && t0 <= t1) m = Math.min(m, t0 * L); }
    return m;
  }
  /** How far back the camera can stand in a direction: the least of five lines, so that no corner of the lens is in the wall. */
  room(pivot, dir, right, want) {
    let m = want; for (const [x, y] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.15], [0, -0.12]]) m = Math.min(m, this.free(pivot, pivot.clone().addScaledVector(dir, want + 0.3).addScaledVector(right, x).setY(pivot.y + dir.y * (want + 0.3) + y), want) - 0.26);
    if (m < want - 0.3) {   // a post or a column, clear on both sides of it and behind: it may cross the picture, the camera does not dive in for it
      const at = (d, x) => pivot.clone().addScaledVector(dir, d).addScaledVector(right, x), end = at(want, 0), mid = Math.min(want, m + 0.4); let clear = this.free(end, pivot, want) > 0.55;
      for (const x of [0.6, -0.6]) if (clear) { const q = at(mid, x), e = at(want, x); clear = this.free(pivot, q, mid) > pivot.distanceTo(q) - 0.05 && (want - mid < 0.2 || this.free(q, e, want) > want - mid - 0.05); }
      if (clear) return -Math.max(0.4, m);
    }
    return Math.max(0.4, m);
  }
  /** The turn (radians) that gives the camera the most room for the least turning, or 0 when it is well where it is. */
  wayOut(head, want) {
    const cy = Math.cos(this.pitch), at = o => { const y = this.yaw + o, e = V(head.x + Math.sin(y) * cy * (want + 0.3), head.y + Math.sin(this.pitch) * (want + 0.3), head.z + Math.cos(y) * cy * (want + 0.3)); return Math.min(1, (this.free(head, e, want) - 0.26) / want); };
    const pl = this.eng.player, run = pl.speed > 0.6, now = at(0); if (now > 0.62) return 0; let best = 0, bs = now + 0.12;
    for (const o of [0.3, 0.6, 0.95, 1.3, 1.7]) for (const s of [1, -1]) { const k = at(o * s) - o * 0.17 + (this.swing * s > 0 ? 0.08 : 0) + (run ? 0.3 * (Math.cos(this.yaw + o * s - pl.yaw - Math.PI) - Math.cos(this.yaw - pl.yaw - Math.PI)) : 0); if (k > bs) { bs = k; best = o * s; } } return best;
  }
  show() { if (this.hid) { this.hid = false; this.eng.player.char.root.visible = true; } }

  update(dt, player, input) {
    const cam = this.cam, eng = this.eng;
    if (this.mode === 'cine' && this.cine) {
      const c = this.cine; c.t += dt; const get = v => typeof v === 'function' ? v() : v;
      let from = get(c.from).clone(); const to = get(c.to);
      if (c.move) from.addScaledVector(c.move, c.dur ? Math.min(c.t, c.dur) : c.t);
      if (this.fresh) { this.pos.copy(from); this.tgt.copy(to); this.fresh = false; } else { this.pos.lerp(from, 1 - Math.exp(-6 * dt)); this.tgt.lerp(to, 1 - Math.exp(-8 * dt)); }
      cam.position.copy(this.pos); cam.lookAt(this.tgt); this.fov = damp(this.fov, c.fov, 8, dt);
      if (cam.fov !== this.fov) { cam.fov = this.fov; cam.updateProjectionMatrix(); } eng.gfx.setFocus?.(this.pos.distanceTo(this.tgt)); return;
    }
    eng.gfx.setFocus?.(null);
    const aim = this.aim = damp(this.aim, player.aiming ? 1 : 0, 10, dt), want = lerp(this.dist, 2.3, aim) * (1 + Math.max(0, this.pitch) * 0.25);
    const head = V(player.vis.x, player.vis.y + 1.5, player.vis.z);
    if (this.fresh && eng.world?.done) { this.swing = this.sw = 0; this.yaw += this.wayOut(head, want); this.sideK = this.side; }   // after a cut nobody sees it turn: start where there is room
    if (input && player.control) {
      const s = 0.0023 * opts.sens; this.yaw -= input.look.x * s; this.pitch = clamp(this.pitch + input.look.y * s * (opts.invertY ? -1 : 1), -0.9, 1.25);
      // when nobody is steering the camera, it drifts behind the direction of travel
      this.idle = (input.look.x || input.look.y) ? 0 : (this.idle ?? 0) + dt;
      if (this.idle > 2.2 && player.speed > 2.5) this.yaw = dampAngle(this.yaw, player.yaw + Math.PI, 0.9, dt);
    }
    // a few times a second: is there a wall behind the camera, and one at the shoulder?
    this.lookT -= dt; if (this.lookT <= 0) {
      this.lookT = 0.14; this.swing = (this.idle ?? 9) > 0.6 && aim < 0.1 ? this.wayOut(head, want) : 0;
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), to = k => this.free(head, V(head.x + rx * k, head.y, head.z + rz * k), 2), R = to(1.05), L = to(-1.05);
      if (this.side > 0) { if (R < 0.9 && L > 1.05) { this.side = -1; this.sideT = 0; } } else { this.sideT = R > 1.05 ? this.sideT + 0.14 : 0; if (this.sideT > 1.2 || L < 0.7 && R > L) this.side = 1; }
    }
    // it swings to the freer side slowly, and slower still while she walks, because the way she goes turns with it; pressed on a wall it does not wait
    this.sw = damp(this.sw, clamp(this.swing * 2.2, -1.5, 1.5) * (player.speed > 0.6 ? 0.4 : 1) * (1 + 4 * clamp((1.9 - this.cur) / 0.8)), 5, dt); if (Math.abs(this.sw) > 0.002) this.yaw += this.sw * dt;
    this.sideK = damp(this.sideK, this.side, 3.2, dt);
    const cy = Math.cos(this.pitch), dir = V(Math.sin(this.yaw) * cy, Math.sin(this.pitch), Math.cos(this.yaw) * cy);
    const right = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), near = 1 - clamp((this.cur - 0.5) / 1.1);
    const sh = (this.shoulder + aim * 0.25 + near * 0.12) * this.sideK, out = V(right.x * Math.sign(sh || 1), 0, right.z * Math.sign(sh || 1)), pivot = head.clone();
    // the shoulder offset must not push the pivot into a wall
    pivot.addScaledVector(out, Math.min(Math.abs(sh), Math.max(0, this.free(head, head.clone().addScaledVector(out, Math.abs(sh) + 0.3), 1) - 0.3))); pivot.y += near * 0.22;   // close behind her it looks over the shoulder, not into the hair
    let free = this.room(pivot, dir, right, want); this.thinT = free < 0 ? (this.thinT ?? 0) + dt : 0; const post = free < 0 && (this.thinT < 1.2 || !!this.swing); free = post ? want : Math.abs(free);
    // where she will be in a third of a second, and what is in the way there: it starts to come in before the corner does
    const hv = this.hv ??= V(); if (this.fresh || !this.lastHead || this.lastHead.distanceTo(head) > 1) { hv.set(0, 0, 0); this.yv = 0; } else if (dt > 0) { hv.lerp(head.clone().sub(this.lastHead).divideScalar(dt), 1 - Math.exp(-8 * dt)); let dy = this.yaw - this.lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yv = damp(this.yv ?? 0, clamp(dy / dt, -3, 3), 8, dt); }
    (this.lastHead ??= V()).copy(head); this.lastYaw = this.yaw; let soon = free, later = null;
    for (const T of [0.18, 0.36]) { const y2 = this.yaw + this.yv * T, piv = pivot.clone().addScaledVector(hv, T); if (hv.length() * T + Math.abs(this.yv * T) < 0.05 || this.free(pivot, piv, 3) < pivot.distanceTo(piv) + 0.1) break; const r = this.room(piv, V(Math.sin(y2) * cy, dir.y, Math.cos(y2) * cy), V(Math.cos(y2), 0, -Math.sin(y2)), want); soon = Math.min(soon, r > 0 ? r : want); later = later == null ? (r > 0 ? r : want) : Math.min(later, r > 0 ? r : want); }
    // the jamb of a door at the edge of the picture, she herself in sight: gone again before the camera could come in and go out
    const pass = !post && !this.fresh && later > free + 0.8 && free < this.cur - 0.4 && (this.passT ?? 0) < 0.3 && this.free(pivot, this.pos, 5) > pivot.distanceTo(this.pos) - 0.02; this.passT = free < this.cur - 0.4 ? (this.passT ?? 0) + dt : 0; if (pass) free = soon = Math.min(want, later);
    this.cur = free < this.cur ? damp(this.cur, free, 26, dt) : soon < this.cur ? damp(this.cur, soon, 13, dt) : damp(this.cur, soon, 3.5, dt);
    const p = pivot.clone().addScaledVector(dir, this.cur);
    if (this.fresh) { this.cur = free; this.pos.copy(pivot).addScaledVector(dir, free); this.fresh = false; } else this.pos.lerp(p, 1 - Math.exp(-24 * dt));
    if (!post && !pass) { const L = pivot.distanceTo(this.pos), f = L > 0.05 ? this.free(pivot, this.pos, 5) : Infinity; if (f < L) this.pos.lerpVectors(pivot, this.pos, Math.max(0.1, f - 0.12, L - 38 * dt) / L); }   // on the far side of a wall: in, quickly, but not in one leap
    const close = this.cur < (this.hid ? 0.72 : 0.55); if (close && !this.hid && player.char.root.visible) { this.hid = true; player.char.root.visible = false; } else if (!close) this.show();
    cam.position.copy(this.pos); cam.lookAt(pivot.clone().addScaledVector(dir, -6).setY(pivot.y - Math.sin(this.pitch) * 6 + 0.1));
    const f = lerp(55 + clamp((player.speed - 4.5) * 2.5, 0, 6), 46, aim) + near * 6; this.fov = damp(this.fov, f, 6, dt);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.forward = dir.clone().negate(); this.right = right;
  }
}
