// Input (keyboard and mouse, gamepad, touch with a nipplejs stick), the player's movement on Jolt's virtual
// character, and the third-person camera with its spring arm and its cinematic mode.
import * as THREE from 'three';
import * as nip from 'nipplejs';
import { Breath, BREATH } from './aliento.js';
import { clamp, damp, dampAngle, spring, lerp, isTouch, opts, ev, TAU, angDiff, PASO } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TIRES = /[?&]aliento=1/.test(location.search);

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
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.edges.add(a); this.held.add(a); b.classList.add('on'); this.lastDevice = 'touch'; if (a === 'run') { this.runAt = performance.now(); if (this.latch) { this.latch = false; this.runAt = 0; } } });
      const up = () => { this.held.delete(a); if (a === 'run' && this.runAt && performance.now() - this.runAt < 280) this.latch = true; this.runAt = 0; if (!(a === 'run' && this.latch)) b.classList.remove('on'); };   // a tap keeps her running until the stick is let go, so that the thumb is free to look around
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
  unlatch() { if (!this.latch) return; this.latch = false; document.querySelector('[data-act=run]')?.classList.remove('on'); }
  down(a) { return (a === 'run' && this.latch) || this.keys.has(a) || this.held.has(a) || this.held.has('pad:' + a); }
  hit(a) { return this.edges.has(a); }
  take(a) { const h = this.edges.has(a); this.edges.delete(a); return h; }
  endFrame() { this.edges.clear(); this.look.x = this.look.y = 0; }
}

export class Player {
  constructor(eng, char) {
    this.eng = eng; this.char = char; this.body = eng.phys.addCharacter({ pos: V(0, 0.1, 0) });
    this.pos = this.body.pos; this.vis = V(); this.yaw = 0; this.vel = V(); this.wish = V(); this.speed = 0; this.grounded = true; this.airT = 0; this.coyote = 0; this.jumpBuf = 0; this.control = true;
    this.pose = null; this.poseT = 0; this.noise = 0; this.stepT = 0; this.landed = 0; this.light = 0; this.look = null; this.talk = false; this.frozen = false; this.pushT = 0; this.radius = 0.3; this.prev = this.pos.clone(); this.sx = [0, 0]; this.sz = [0, 0]; this.sy = [this.yaw, 0]; this.go = V(); this.visY = [0, 0];
    this.breath = new Breath(); eng.gfx.actors.add(char.root);
  }
  teleport(p, yaw = this.yaw) { this.eng.phys.teleportCharacter(this.body, V(p.x, p.y + 0.05, p.z)); this.vis.copy(this.body.pos); this.prev.copy(this.body.pos); this.visY = [this.vis.y, 0]; this.sx = [0, 0]; this.sz = [0, 0]; this.sy = [yaw, 0]; this.yaw = this.yawWas = yaw; this.wish.set(0, 0, 0); this.char.root.position.copy(this.vis); this.char.root.rotation.y = yaw; this.char.cut?.(); }
  setPose(p) { if (this.pose !== p) { this.pose = p; this.poseT = 0; } }
  /** Turn to a place, or to an angle; null lets go. */
  face(t) { this.faceTo = t == null ? null : typeof t === 'number' ? t : Math.atan2(t.x - this.pos.x, t.z - this.pos.z); return this; }

  // one fixed physics step
  step(dt, input, camYaw) {
    this.prev.copy(this.pos); this.yawWas = this.yaw; const eng = this.eng, can = this.control && !this.frozen && !this.pose;
    let mx = can ? input.move.x : 0, my = can ? input.move.y : 0;
    if (this.auto) { mx = this.auto.x; my = this.auto.y; }       // the test bot and scripted walks steer here, in world space
    const mag = Math.min(1, Math.hypot(mx, my));
    // sprinting costs breath (js/aliento.js); scripted walks and the test player do not pay for it, unless the address says &aliento=1
    const B = this.breath, free = this.auto && !(this.auto.bot && TIRES), ask = (can && input.down('run')) || this.auto?.run, run = ask && (free || B.can), walk = opts.walk !== (can && input.keys.has('walk')) ;
    const top = this.slow ? 1.5 : run ? BREATH.top : (walk || mag < 0.55) ? 1.9 : B.tired > 0 && !free ? BREATH.slow : 3.7;
    if (!free) this.breathe(dt, run && !this.slow && mag > 0.3 && this.speed > 3.9, input, mag);
    let wx, wz;
    if (this.auto) { wx = mx; wz = my; } else { const s = Math.sin(camYaw), c = Math.cos(camYaw); wx = mx * c - my * s; wz = -mx * s - my * c; }
    const tgt = V(wx, 0, wz); if (tgt.lengthSq() > 1) tgt.normalize(); tgt.multiplyScalar(top * (this.auto ? 1 : Math.max(mag, mag > 0 ? 0.35 : 0)));
    const water = eng.world?.waterAt(this.pos); if (water) tgt.multiplyScalar(0.6);
    // she gathers speed and loses it like a body with weight: a spring, not a switch
    const half = this.grounded ? (tgt.lengthSq() > 0.01 ? PASO.go : PASO.stop) : 0.3; this.wish.set(spring(this.sx, tgt.x, half, dt), 0, spring(this.sz, tgt.z, half, dt)); (this.want ??= V()).copy(tgt); const go = this.people(tgt, dt);
    this.coyote = this.grounded ? 0.12 : Math.max(0, this.coyote - dt);
    if (can && input.take('jump')) this.jumpBuf = 0.14; else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.auto?.jump) { this.jumpBuf = 0.14; this.auto.jump = false; }
    let jump = 0; if (this.jumpBuf > 0 && this.coyote > 0) { jump = 6.4; this.jumpBuf = 0; this.coyote = 0; eng.audio?.sfx('jump', { vol: 0.5 }); }
    const wasGrounded = this.grounded, vyBefore = this.body.vel.y;
    eng.phys.moveCharacter(this.body, dt, go, jump);
    this.grounded = this.body.grounded; this.vel.copy(this.body.vel);
    if (!this.grounded) this.airT += dt; else { if (!wasGrounded && this.airT > 0.25) { this.landed = 0.22; this.noise = Math.max(this.noise, 9); eng.audio?.sfx('land', { vol: clamp(-vyBefore / 12, 0.2, 1) }); eng.fx?.burst(this.pos, { n: 8, color: 0x8a8070, speed: 1.2, life: 0.4, size: 0.05, gravity: 2, up: 0.4 }); if (vyBefore < -15) eng.gfx.shake = 0.12; } this.airT = 0; }
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.4 && (tgt.lengthSq() > 0.05)) this.turnTo(Math.atan2(this.vel.x, this.vel.z), PASO.turn, dt);
    else if (this.faceTo != null) this.turnTo(this.faceTo, 0.1, dt); else this.sy[1] = 0;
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

  /** The five tiles of her breath: what this step takes from them or gives back, and what is heard of it. */
  breathe(dt, running, input, mag) {
    const B = this.breath, a = this.eng.audio; if (input.latch) { this.stickT = mag > 0.2 ? 0 : (this.stickT ?? 0) + dt; if (this.stickT > 0.35 || B.tired > 0) input.unlatch(); }
    if (running && (this.huntT = (this.huntT ?? 0) - dt) <= 0) { this.huntT = 0.3; this.hunted = !!this.eng.actors?.enemies.some(e => e.fsm?.in('chase')); }
    const e = B.step(dt, running, this.speed < 0.3, this.hunted); if (!e) { if (B.tired > 0 && (this.pantT = (this.pantT ?? 0) - dt) <= 0) { this.pantT = 0.86; a?.sfx('jadeo', { vol: 0.25 + 0.5 * B.tired / BREATH.tired }); } return; }
    if (e === 'back') a?.sfx('loseta_pone', { vol: 0.5 }); else { a?.sfx('loseta_cae', { vol: 0.75 }); if (e === 'out') this.pantT = 0.25; }
  }
  turnTo(yaw, half, dt) { const v = this.sy; if (Math.abs(angDiff(v[0], this.yaw)) > 0.001) v[0] = this.yaw; let g = (yaw - v[0]) % TAU; if (g > Math.PI) g -= TAU; else if (g < -Math.PI) g += TAU; this.yaw = spring(v, v[0] + g, half, dt); }

  /**
   * Nobody is made of air. What of her step goes into a person is taken out of it and turned along them, so she slides round; whoever already
   * overlaps is eased apart. Someone who has barred the way for over a second gives a little, and lets her by altogether if it goes on, so that no doorway is lost.
   */
  people(tgt, dt) {
    const go = this.go.copy(this.wish), eng = this.eng, L = eng.actors?.list ?? [];
    for (const a of L) {
      if (!a.solid || a.hidden) continue; const dx = this.pos.x - a.pos.x, dz = this.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d > 1.3 || Math.abs(this.pos.y - a.pos.y) > 1.6) { if (a.barT) a.barT = 0; continue; }
      const mate = a.mode === 'follow' && a.target === this, talk = this.room && !this.pose && !this.control && this.room.with.has(a), full = (a.radius ?? 0.35) + 0.3; if (talk && d < this.room.r) { const k = Math.min(1.5, (this.room.r - d) * 7) / Math.max(d, 0.01); go.x += dx * k; go.z += dz * k; }   // nobody holds a talk nose to nose
      if (mate && d < full + 0.15) this.makeWay(a, dx, dz, tgt, dt);
      const nx = d > 0.001 ? dx / d : Math.sin(this.yaw), nz = d > 0.001 ? dz / d : Math.cos(this.yaw), into = -(go.x * nx + go.z * nz); a.barT = d < full + 0.06 && into > 0.6 ? (a.barT ?? 0) + dt : Math.max(0, (a.barT ?? 0) - dt * 0.5);
      const r = full - 0.24 * clamp((a.barT - (mate ? 0.5 : 1.1)) / 0.4) - 0.34 * clamp((a.barT - (mate ? 1.2 : 2.6)) / 0.5); if (d > r) continue;   // on a narrow stair two people can shut each other in: in the end she gets by
      if (into > 0) { go.x += nx * into; go.z += nz * into; const side = Math.sign(go.x * -nz + go.z * nx) || (a.side ??= Math.random() < 0.5 ? 1 : -1), k = into * 0.65 * side; go.x += -nz * k; go.z += nx * k; }
      const out = Math.min(2.6, (r - d) * 9); go.x += nx * out; go.z += nz * out;
    }
    // and everyone who walks goes round her: she is one more in Recast's crowd, moved by hand
    const nav = eng.nav; if (nav?.crowd && this.inCrowd !== nav.crowd) { this.inCrowd = nav.crowd; this.agent = nav.addAgent(this.pos, { radius: 0.3, speed: 8, accel: 80, separation: 0, quality: 0, flags: 0 }); }
    if (this.agent) { const p = this.agent.position(), off = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); if (off > 0.15) { this.offT = (this.offT ?? 0) - dt; if (this.offT <= 0) { const c = nav.closest(this.pos, { x: 0.6, y: 1.5, z: 0.6 }); if (c) this.agent.teleport(c); this.offT = c ? 0 : 0.3; } } this.agent.requestMoveVelocity({ x: this.vel.x, y: 0, z: this.vel.z }); }
    return go;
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
  update(dt, k = 1) {   // k: how far this picture is between the last two steps of the physics
    const high = lerp(this.prev.y, this.pos.y, k); this.vis.x = lerp(this.prev.x, this.pos.x, k); this.vis.z = lerp(this.prev.z, this.pos.z, k); this.vis.y = spring(this.visY, high, this.grounded ? 0.045 : 0.012, dt); if (this.grounded && this.vis.y < high - 0.25) this.vis.y = this.visY[0] = high - 0.25; else if (this.grounded && this.vis.y > high + 0.1) this.vis.y = this.visY[0] = high + 0.1;   // running up a stair the smoothing left her feet inside the steps
    const r = this.char.root, yaw = this.yaw - angDiff(this.yawWas ?? this.yaw, this.yaw) * (1 - k); r.position.copy(this.vis); r.rotation.y = yaw;
    if (this.pose) this.poseT += dt; this.landed = Math.max(0, this.landed - dt);
    const w = dt > 0 ? Math.abs(angDiff(yaw, this.yaw0 ?? yaw)) / dt : 0; this.yaw0 = yaw; this.turning = damp(this.turning ?? 0, w > 0.5 && this.speed < 0.25 ? w : 0, 12, dt);
    const W = this.want, held = W && Math.hypot(this.vel.x, this.vel.z) < 0.4 * Math.hypot(this.sx[0], this.sz[0]) - 0.3;   // against a wall the legs do not run
    this.char.update(dt, { vel: this.vel, wish: held || !W ? this.vel : W, acc: held ? null : [this.sx[1], this.sz[1]], half: W && W.lengthSq() > 0.01 ? PASO.go : PASO.stop, face: this.faceTo, speed: this.speed < 0.25 && !this.pose ? Math.max(this.speed, Math.min(0.5, this.turning * 0.22)) : this.speed, grounded: this.grounded, vy: this.vel.y, pose: this.pose, poseT: this.poseT, talk: this.talk, look: typeof this.look === 'function' ? this.look() : this.look, wind: 0.3 + this.speed * 0.08, sneak: !!this.slow, hug: !!this.hug, ground: this.grounded ? this.floor ??= (x, z, y) => { const h = this.eng.phys.raycast({ x, y: y + 0.5, z }, { x, y: y - 0.6, z }, { staticOnly: true }); return h ? h.point.y : null; } : null });
    this.light = this.eng.world ? damp(this.light, this.eng.world.lightAt(V(this.pos.x, this.pos.y + 1, this.pos.z)), 5, dt) : 1;
  }
  get head() { return V(this.vis.x, this.vis.y + 1.55, this.vis.z); }
}

export class CameraRig {
  constructor(eng) { this.eng = eng; this.cam = eng.gfx.camera; this.yaw = 0; this.pitch = 0.22; this.dist = 4.4; this.cur = 4.4; this.shoulder = 0.4; this.hy = [1.5, 0]; this.off = [0.4, 0]; this.arm = [4.4, 0]; this.mode = 'follow'; this.fov = 55; this.pos = V(); this.tgt = V(); this.cine = null; this.aim = 0; this.zoomTo = 4.4; }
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
    for (const q of this.eng.world?.topes ?? []) {
      let t0 = 0, t1 = 1; for (let i = 0; i < 3 && t0 <= t1; i++) { const o = i === 0 ? a.x : i === 1 ? a.y : a.z, v = (i === 0 ? b.x : i === 1 ? b.y : b.z) - o; if (Math.abs(v) < 1e-6) { if (o < q[i] || o > q[i + 3]) t0 = 2; continue; } const p = (q[i] - o) / v, r = (q[i + 3] - o) / v; t0 = Math.max(t0, Math.min(p, r)); t1 = Math.min(t1, Math.max(p, r)); }
      if (t0 > 0.001 && t0 <= t1) m = Math.min(m, t0 * L);
    }
    // the crowns of the orange trees: nobody walks into them, but a lens among the leaves sees nothing but one orange
    for (const c of this.eng.world?.copas ?? []) {
      const ox = (a.x - c.x) / c.r, oz = (a.z - c.z) / c.r; if (Math.abs(ox) > 6 || Math.abs(oz) > 6) continue; const oy = (a.y - c.y) / c.h, dx = (b.x - a.x) / c.r, dy = (b.y - a.y) / c.h, dz = (b.z - a.z) / c.r, C = ox * ox + oy * oy + oz * oz - 1; if (C <= 0) continue;
      const A = dx * dx + dy * dy + dz * dz, B = ox * dx + oy * dy + oz * dz, D = B * B - A * C; if (D <= 0 || B >= 0) continue; const t = (-B - Math.sqrt(D)) / A; if (t <= 1) m = Math.min(m, t * L);
    }
    return m;
  }
  /** How far back the camera can stand in a direction: the least of five lines, so that no corner of the lens is in the wall. */
  room(pivot, dir, right, want) {
    let m = want; for (const [x, y] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.15], [0, -0.12]]) m = Math.min(m, this.free(pivot, pivot.clone().addScaledVector(dir, want + 0.3).addScaledVector(right, x).setY(pivot.y + dir.y * (want + 0.3) + y), want) - 0.26);
    const whole = m; if (m < want - 0.3 && m > 0.5) for (const x of [0.22, -0.22]) { const d = m + 0.1, h = this.free(pivot, pivot.clone().addScaledVector(dir, d).addScaledVector(right, x), d); if (h < d) m = Math.min(m, Math.max(0.5, h - 0.2)); }   // on a short arm the lines run close together: along a wall the lens was in it
    if (m < want - 0.3) {   // a post or a column, clear on both sides of it and behind: it may cross the picture, the camera does not dive in for it
      const at = (d, x) => pivot.clone().addScaledVector(dir, d).addScaledVector(right, x), end = at(want, 0), mid = Math.min(want, whole + 0.4); let clear = this.free(end, pivot, want) > 0.55;
      for (const x of [0.6, -0.6]) if (clear) { const q = at(mid, x), e = at(want, x); clear = this.free(pivot, q, mid) > pivot.distanceTo(q) - 0.05 && (want - mid < 0.2 || this.free(q, e, want) > want - mid - 0.05); }
      if (clear) return -Math.max(0.4, whole);
    }
    return Math.max(0.4, m);
  }
  /** After a cut: the turn (radians) that gives the camera the most room for the least turning, or 0 when it is well where it is. Never used while she plays: a camera that turns by itself turns the way she walks. */
  wayOut(head, want) {
    const cy = Math.cos(this.pitch), at = o => { const y = this.yaw + o, e = V(head.x + Math.sin(y) * cy * (want + 0.3), head.y + Math.sin(this.pitch) * (want + 0.3), head.z + Math.cos(y) * cy * (want + 0.3)); return Math.min(1, (this.free(head, e, want) - 0.26) / want); };
    const now = at(0); if (now > 0.62) return 0; let best = 0, bs = now + 0.12; for (const o of [0.3, 0.6, 0.95, 1.3, 1.7]) for (const s of [1, -1]) { const k = at(o * s) - o * 0.17; if (k > bs) { bs = k; best = o * s; } } return best;
  }
  show() { if (this.hid) { this.hid = false; this.eng.player.char.root.visible = true; } }

  /** The last word on a picture while somebody talks, set by hand or chosen by js/encuadre.js: when the edge would cut the head of somebody in it, the camera looks up a little, as much as it takes. */
  crowns(c, dt) {
    const S = this.eng.story, P = S?.pair; let need = 0; if (P && this.eng.gfx.subject) { const cam = this.cam; cam.updateMatrixWorld(); for (const a of [this.eng.player, ...this.eng.actors.list]) { if (a.hidden || !a.vis || (a !== P.who && a !== P.other && (a.isFolk || a.vis.distanceTo(P.who.vis) > 4))) continue; const h = a.head.clone(); if (h.distanceTo(cam.position) > 9) continue; const f = h.clone(); f.y -= 0.42; f.project(cam); h.y += 0.16; h.project(cam); if (h.z < 1 && Math.abs(h.x) < 0.95 && f.y < 0.8 && h.y > 0.9 && h.y < 1.45) need = Math.max(need, h.y - 0.9); } }
    c.up = c.t < 0.05 ? need : damp(c.up ?? 0, need, 8, dt); if (c.up > 0.002) this.cam.rotateX(Math.atan(c.up * Math.tan(this.cam.fov * Math.PI / 360)));
  }

  update(dt, player, input) {
    const cam = this.cam, eng = this.eng;
    if (this.mode === 'cine' && this.cine) {
      const c = this.cine; c.t += dt; const get = v => typeof v === 'function' ? v() : v;
      let from = get(c.from).clone(); const to = get(c.to);
      if (c.move) from.addScaledVector(c.move, c.dur ? Math.min(c.t, c.dur) : c.t);
      if (this.fresh) { this.pos.copy(from); this.tgt.copy(to); this.fresh = false; } else { this.pos.lerp(from, 1 - Math.exp(-6 * dt)); this.tgt.lerp(to, 1 - Math.exp(-8 * dt)); }
      cam.position.copy(this.pos); cam.lookAt(this.tgt); this.fov = damp(this.fov, c.fov, 8, dt);
      if (cam.fov !== this.fov) { cam.fov = this.fov; cam.updateProjectionMatrix(); } this.crowns(c, dt); eng.gfx.setFocus?.(this.pos.distanceTo(this.tgt)); this.lift(dt); return;
    }
    eng.gfx.setFocus?.(null);
    const aim = this.aim = damp(this.aim, player.aiming ? 1 : 0, 10, dt), want = lerp(this.dist, 2.3, aim) * (1 + Math.max(0, this.pitch) * 0.25);
    // the height of her head without the steps of a stair in it
    let hg = player.vis.y + 1.5; const rise = dt > 0 && !this.fresh && this.hg0 != null ? clamp((hg - this.hg0) / dt, -4, 4) : 0; this.hg0 = hg; this.vy = this.fresh ? 0 : damp(this.vy ?? 0, player.grounded ? rise : 0, 7, dt); hg += this.vy * 0.13;   // on a ramp it goes with her: it does not trail behind her height
    this.tilt = this.fresh ? 0 : damp(this.tilt ?? 0, player.speed > 1 ? clamp(-this.vy / player.speed, -0.4, 0.4) * 0.5 : 0, 2.2, dt);   // and leans a little the way the ground does
    if (this.fresh) this.hy = [hg, 0]; else if (Math.abs(this.hy[0] - hg) > 0.9) this.hy[0] = hg + Math.sign(this.hy[0] - hg) * 0.9; const head = V(player.vis.x, spring(this.hy, hg, 0.09, dt), player.vis.z);
    if (this.fresh && eng.world?.done) this.yaw += this.wayOut(head, want);   // after a cut nobody sees it turn: start where there is room
    if (input && player.control) {
      const s = 0.0023 * opts.sens, lx = input.look.x, ly = input.look.y; this.yaw -= lx * s; this.pitch = clamp(this.pitch + ly * s * (opts.invertY ? -1 : 1), -0.9, 1.25); if (lx || ly) this.looked = input.lastDevice === 'keys';
      // Forward is forward: with the way ahead held the camera never turns by itself. With a stick or a finger, going sideways brings it round slowly; with a mouse it is the mouse's business alone.
      this.idle = lx || ly ? 0 : (this.idle ?? 0) + dt; const auto = input.lastDevice !== 'keys' || !this.looked; this.turnK = damp(this.turnK ?? 0, auto && this.idle > 0.7 && player.speed > 1 ? -input.move.x * clamp(player.speed / 4) : 0, 3, dt); this.yaw += this.turnK * 0.85 * dt;
    }
    const pitch = clamp(this.pitch + this.tilt * (1 - aim), -0.9, 1.25), cy = Math.cos(pitch), dir = V(Math.sin(this.yaw) * cy, Math.sin(pitch), Math.cos(this.yaw) * cy), right = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), near = 1 - clamp((this.cur - 0.6) / 1.2);
    // over her right shoulder, as far as there is room there: a wall on that side brings it behind her, it never jumps to the other
    const sh = this.shoulder + aim * 0.25, room = Math.min(sh, Math.max(0, this.free(head, head.clone().addScaledVector(right, sh + 0.35), 2) - 0.32)); if (this.fresh) this.off = [room, 0]; const off = Math.min(spring(this.off, room, room < this.off[0] ? 0.06 : 0.3, dt), sh);
    const pivot = head.clone().addScaledVector(right, off); pivot.y += near * 0.24 * (1 - clamp(-this.vy / 1.2));   // pressed against a wall it looks over the shoulder, not into the hair
    // the arm: in fast and without a jolt, out slowly and only once the way has been free for a moment, so that posts and jambs do not make it breathe
    let free = this.room(pivot, dir, right, want); this.thinT = free < 0 ? (this.thinT ?? 0) + dt : 0; const post = free < 0 && this.thinT < 1.6; free = post ? want : Math.abs(free);
    const T = 0.22, ahead = pivot.clone().addScaledVector(player.vel, T); let soon = free; if (player.speed > 1 && this.free(pivot, ahead, 3) > pivot.distanceTo(ahead) + 0.1) { const r = this.room(ahead, dir, right, want); soon = Math.min(free, r < 0 ? want : r); }
    // something crosses the edge of the picture and is gone again in a moment, she herself in sight: let it pass
    const pass = !post && free < this.arm[0] - 0.5 && soon >= free && (this.passT ?? 0) < 0.35 && this.free(pivot, pivot.clone().addScaledVector(dir, this.arm[0]), 6) > this.arm[0] - 0.05; this.passT = free < this.arm[0] - 0.5 ? (this.passT ?? 0) + dt : 0; const goal = pass ? this.arm[0] : Math.min(free, soon);
    if (this.fresh) { this.arm = [free, 0]; this.waitT = 0; } else if (goal < this.arm[0]) { this.waitT = 0.22; spring(this.arm, goal, free < this.arm[0] - 0.05 && !pass ? 0.05 : 0.11, dt); } else if ((this.waitT -= dt) <= 0) spring(this.arm, goal, 0.3, dt); else this.arm[1] = 0;
    if (!post && !pass) { const L = this.arm[0], f = L > 0.05 ? this.free(pivot, pivot.clone().addScaledVector(dir, L), 6) : Infinity; if (f < L) this.arm[0] = Math.max(0.3, f - 0.12, L - 30 * dt); }   // never on the far side of a wall
    this.cur = this.arm[0]; this.fresh = false; this.pos.copy(pivot).addScaledVector(dir, this.cur);
    const close = this.cur < (this.hid ? 0.72 : 0.55); if (close && !this.hid && player.char.root.visible) { this.hid = true; player.char.root.visible = false; } else if (!close) this.show();
    cam.position.copy(this.pos); cam.lookAt(pivot.clone().addScaledVector(dir, -6).setY(pivot.y - Math.sin(pitch) * 6 + 0.1));
    const f = lerp(55 + clamp((player.speed - 4) * 2, 0, 4), 46, aim) + near * 3; this.fov = damp(this.fov, f, 3.5, dt);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    this.forward = dir.clone().negate(); this.right = right; this.lift(dt);
  }

  /** On a phone laid down the box of a dialogue covers the lower third: the picture moves up a little while it is there, so that whoever talks is not behind it. */
  lift(dt) {
    const c = this.cam, W = innerWidth, H = innerHeight, on = H < 500 && W > H && document.getElementById('dlg')?.classList.contains('on'); this.up = damp(this.up ?? 0, on ? 0.12 : 0, 6, dt); if (this.up < 0.002) { if (c.view?.enabled) c.clearViewOffset(); return; }
    c.setViewOffset(W, H, 0, this.up * H, W, H);
  }
}
