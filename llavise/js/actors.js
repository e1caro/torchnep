// Everyone who is not the player: named characters, market folk, companions and pursuers.
// They walk on Recast's crowd; pursuers think with a Yuka state machine and see with Yuka's Vision,
// whose line of sight is tested against the Jolt world. What they can see depends on how lit the player is.
import * as THREE from 'three';
import * as YUKA from 'yuka';
import * as CH from './chars.js';
const makeCharacter = CH.makeCharacter, makeSierpe = (o) => (CH.makeCuelebre ?? CH.makeSierpe)(o);
import { clamp, damp, dampAngle, dist2, ev, rng, Q, params } from './core.js';
import { Turnos } from './turnos.js';
import { lejos } from './lejos.js';
const SHADE = { low: 13 * 13, med: 24 * 24 }, casters = root => { const L = []; root.traverse(m => { if (m.isMesh && m.castShadow) L.push(m); }); return L; };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STILL = new Set(['cabeza', 'susona']);

export class Actor {
  constructor(sys, id, kind, pos, o = {}) {
    const eng = sys.eng; Object.assign(this, { sys, eng, id, kind, o });
    this.char = (eng.makeChar ?? makeCharacter)(kind, { seed: o.seed ?? 1, above: o.above, sex: o.sex, id, ...(o.char || {}) });
    this.pos = V(pos.x, pos.y, pos.z); this.vis = this.pos.clone(); this.yaw = o.yaw ?? pos.yaw ?? 0; this.vel = V(); this.speed = 0;
    this.solid = o.solid ?? true; this.radius = o.radius ?? 0.36; this.hidden = false; this.pose = o.pose ?? null; this.poseT = 0; this.talk = false; this.look = null; this.faceTo = null;
    this.walkSpeed = o.speed ?? 1.7; this.mode = 'idle'; this.goal = null; this.t = 0; this.think = Math.random() * 0.4; this.name = o.name ?? id; this.height = this.char.height;
    this.fixed = o.fixed ?? STILL.has(kind); this.agent = null;
    eng.gfx.actors.add(this.char.root);
    if (!this.fixed) this.agent = eng.nav.addAgent(this.pos, { speed: this.walkSpeed, radius: this.radius * 0.9 });
    if (this.agent) { const p = this.agent.position(); if (Math.hypot(p.x - pos.x, p.z - pos.z) < 2 && Math.abs(p.y - pos.y) < 2) this.pos.set(p.x, p.y, p.z); else { eng.nav.removeAgent(this.agent); this.agent = null; } }   // off the nav mesh: stand where put
    if (!this.agent) { const c = eng.nav.closest(this.pos, { x: 0.45, y: 1, z: 0.45 }); if (c) this.block = eng.nav.addAgent(c, { speed: 0.01, radius: this.radius * 0.9, separation: 0, quality: 0, flags: 0 }); }   // whoever does not walk still stands in the way: the crowd goes round
    this.vis.copy(this.pos); this.was = this.pos.clone(); this.place(); this.lag = Math.random() * 0.1; this.far = 0; this.inView = true;
    // the height of the floor under a sole, so that feet meet steps and slopes
    this.floor = (x, z, y) => { const h = eng.phys.raycast({ x, y: y + 0.5, z }, { x, y: y - 0.6, z }, { staticOnly: true }); return h ? h.point.y : null; };
  }
  place() { const r = this.char.root; r.position.copy(this.vis); r.rotation.y = this.yaw; r.visible = !this.hidden; }
  /** The mesh of ways lies up to a hand above the real floor: how far down that is, so that nobody walks on air with the shadow at the ankles. Looked at again after every step; those who sit keep the height of their seat. */
  sole() {
    if (this.o.lift || /^sit/.test(this.pose ?? '')) return 0; const p = this.pos, w = this.soleAt ??= { x: 1e9, y: 0, z: 0, d: 0 };
    if ((p.x - w.x) ** 2 + (p.z - w.z) ** 2 > 0.03 || Math.abs(p.y - w.y) > 0.03) { const h = this.floor(p.x, p.z, p.y - 0.4), d = h == null ? 0 : h - p.y; w.x = p.x; w.y = p.y; w.z = p.z; w.d = d < 0.02 && d > -0.22 ? d : 0; }
    return w.d;
  }
  teleport(p, yaw = null) { this.pos.set(p.x, p.y, p.z); this.vis.copy(this.pos); this.vis.y += this.sole(); yaw ??= p.yaw ?? null; if (yaw != null) { this.yaw = yaw; if (this.faceTo != null) this.faceTo = yaw; }          /* put down looking that way: not turning back to what was looked at before */ if (this.riel) this.riel.teleport(this.pos); else if (this.agent) { const c = this.eng.nav.closest(p); if (c) this.agent.teleport(c); } if (this.block) { const c = this.eng.nav.closest(p); if (c) this.block.teleport(c); } this.was.copy(this.pos); this.stop(); this.place(); return this; }
  hide(on = true) { if (on !== this.hidden) for (const a of [this.agent, this.block]) if (a) try { a.updateParameters({ radius: on ? 0.01 : this.radius * 0.9, separationWeight: on || a === this.block ? 0 : 1.2 }); } catch (e) { /* gone */ } this.hidden = on; this.char.root.visible = !on; return this; }   // who is not there takes no room
  setPose(p) { if (this.pose !== p) { this.pose = p; this.poseT = 0; } return this; }
  face(t) { this.faceTo = t == null ? null : typeof t === 'number' ? t : Math.atan2(t.x - this.pos.x, t.z - this.pos.z); return this; }
  lookAt(v) { this.look = v; return this; }
  setTalk(on) { this.talk = on; return this; }
  stop() { this.mode = 'idle'; this.goal = null; if (this.done) { const d = this.done; this.done = null; d(false); } try { this.agent?.resetMoveTarget(); } catch (e) { /* no agent */ } return this; }
  setSpeed(s) { if (this.agent) this.agent.maxSpeed = s; }

  /** Walk there along the nav mesh. Resolves on arrival (or when it plainly cannot arrive, after putting them there). */
  walkTo(p, { speed = this.walkSpeed, near = 0.55, wait = true } = {}) {
    this.stop(); this.faceTo = null; if (this.pose && this.pose !== 'hold') this.setPose(null);
    if (!this.agent) { this.teleport(p); return Promise.resolve(true); }
    const tgt = this.eng.nav.closest(p) ?? p; this.goal = V(tgt.x, tgt.y, tgt.z); this.goalYaw = p.yaw ?? null; this.near = near; this.mode = 'walk'; this.setSpeed(speed); this.agent.requestMoveTarget(tgt);
    const len = this.eng.nav.pathLength(this.pos, tgt); this.deadline = this.sys.time + (isFinite(len) ? len / Math.max(0.5, speed) * 1.6 + 4 : 6); this.stuckT = 0;
    return new Promise(r => { this.done = r; if (!wait) r(true); });
  }
  follow(target, { dist = 2.2, speed = 4.6, side = 0.9 } = {}) { this.stop(); this.mode = 'follow'; this.target = target; this.followDist = dist; this.followSpeed = speed; this.followSide = side; this.faceTo = null; if (this.pose) this.setPose(null); return this; }
  wander(area, { speed = 1.2, pause = [1.5, 6] } = {}) { this.stop(); this.mode = 'wander'; this.area = area; this.wanderSpeed = speed; this.pauseR = pause; this.waitT = Math.random() * 3; return this; }

  arrive(ok) { const d = this.done; this.done = null; this.mode = 'idle'; this.goal = null; try { this.agent?.resetMoveTarget(); } catch (e) { /* gone */ } if (this.goalYaw != null) this.faceTo = this.goalYaw; d?.(ok); }

  brain(dt) {
    const eng = this.eng, nav = eng.nav;
    if (this.mode === 'walk' && this.goal) {
      const d = dist2(this.pos, this.goal); this.stuckT = this.speed < 0.15 ? this.stuckT + dt : 0;
      if (d < this.near) this.arrive(true);
      else if (this.sys.time > this.deadline || this.stuckT > 2.5) { const g = this.goal, y = this.goalYaw; if (this.sys.quejas && dist2(this.pos, g) > 1) this.sys.queja('salta', this, `${dist2(this.pos, g).toFixed(1)} m hasta ${g.x.toFixed(1)},${g.z.toFixed(1)}${this.sys.seen(this) ? ' A LA VISTA' : ''}`); this.teleport(g); this.goalYaw = y; this.arrive(true); }
    } else if (this.mode === 'follow' && this.target) {
      this.think -= dt; if (this.think <= 0) {
        this.think = 0.3; const t = this.target, d = dist2(this.pos, t.pos), ty = t.yaw ?? 0;
        if (d > 24 || Math.abs(t.pos.y - this.pos.y) > 6 && d > 8) { const c = nav.closest(V(t.pos.x - Math.sin(ty) * 2.5, t.pos.y, t.pos.z - Math.cos(ty) * 2.5)); if (c && this.agent) { this.agent.teleport(c); this.pos.set(c.x, c.y, c.z); this.vis.copy(this.pos); } }
        else if (d > this.followDist + 0.5) { const p = V(t.pos.x - Math.sin(ty) * this.followDist * 0.8 + Math.cos(ty) * this.followSide, t.pos.y, t.pos.z - Math.cos(ty) * this.followDist * 0.8 - Math.sin(ty) * this.followSide); const c = nav.closest(p); if (c && this.agent) { this.setSpeed(d > 7 ? this.followSpeed * 1.35 : d > 3.5 ? this.followSpeed : Math.max(1.6, (t.speed ?? 2) * 0.95)); this.agent.requestMoveTarget(c); } }
        else { try { this.agent?.resetMoveTarget(); } catch (e) { /* gone */ } if (this.speed < 0.2) this.look = t.head ?? null; }
      }
    } else if (this.mode === 'wander' && this.agent) {
      if (this.wgoal) { if (dist2(this.pos, this.wgoal) < 0.8 || (this.wt -= dt) < 0) { this.wgoal = null; this.waitT = this.pauseR[0] + Math.random() * (this.pauseR[1] - this.pauseR[0]); this.agent.resetMoveTarget(); } }
      else if ((this.waitT -= dt) < 0) { const a = this.area, p = a ? V(a.x0 + Math.random() * (a.x1 - a.x0), a.y ?? this.pos.y, a.z0 + Math.random() * (a.z1 - a.z0)) : null, c = p ? nav.closest(p, { x: 1.5, y: 3, z: 1.5 }) : nav.randomAround(this.pos, 8); if (c) { this.wgoal = V(c.x, c.y, c.z); this.wt = 25; this.setSpeed(this.wanderSpeed * (0.8 + Math.random() * 0.4)); this.agent.requestMoveTarget(c); } else this.waitT = 1; }
    }
  }

  update(dt, cam, k = 1) {
    this.t += dt; if (this.hidden) return;
    if (this.agent) { const p = this.agent.position(), v = this.agent.velocity(); this.pos.set(p.x, p.y, p.z); this.vel.set(v.x, 0, v.z); this.speed = Math.hypot(v.x, v.z); } else this.speed = 0;
    if (this.agent && dt > 0) this.squeeze(dt);
    this.brain(dt); const y0 = this.yaw;
    if (this.speed > 0.3) this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 7, dt); else if (this.faceTo != null) this.yaw = dampAngle(this.yaw, this.faceTo, 6, dt);
    if (dt > 0) { const w = Math.abs(Math.atan2(Math.sin(this.yaw - y0), Math.cos(this.yaw - y0))) / dt; this.turning = damp(this.turning ?? 0, w > 0.5 ? w : 0, 12, dt); }   // whoever turns on the spot moves the feet to do it
    const wx = this.agent ? this.was.x + (this.pos.x - this.was.x) * k : this.pos.x, wz = this.agent ? this.was.z + (this.pos.z - this.was.z) * k : this.pos.z; this.vis.x = damp(this.vis.x, wx, 20, dt); this.vis.z = damp(this.vis.z, wz, 20, dt); this.vis.y = damp(this.vis.y, this.pos.y + this.sole() + (this.o.lift ?? 0), 10, dt);
    this.place(); if (this.pose) this.poseT += dt;
    const far = cam ? cam.distanceToSquared(this.vis) : 0; this.char.root.visible = far < 85 * 85 && !this.lens(far, cam);
    const near = far < SHADE[Q.level] || !SHADE[Q.level];   // on the lighter settings only the people close to the lens cast a shadow: in a market they are most of the triangles
    if (near !== this.shady) { this.shady = near; for (const m of (this.casters ??= casters(this.char.root))) m.castShadow = near; }
    this.lag += dt; this.far = far; if (this.char.root.visible && this.sys.turns.due(this, far)) this.move();   // near people at every picture, far ones now and then, those nobody sees not at all (js/turnos.js)
  }
  /** Whoever stands right before the lens while she walks fills the picture and hides her: not drawn for that moment. The closer the camera is to her, the less it reaches, so that nobody beside her goes; and those who hunt her, only when the lens is inside them. */
  lens(far, cam) {
    const R = this.eng.cam, L = this.eng.story?.plano?.last; if (cam && far < 9 && R?.mode === 'cine' && L && R.cine === L.cine && L.who !== this && L.mate !== this) { const b = Math.max(1, (this.height ?? 1.7) / 1.8); return this.onLens = Math.abs(cam.y - this.vis.y - 1.2 * b) < 1.4 * b && Math.hypot(cam.x - this.vis.x, cam.z - this.vis.z) < 0.5 * b * b + (this.onLens ? 0.2 : 0); }   // in a talk: a bystander who has walked up to the lens
    if (!cam || far > 14 || R?.mode !== 'follow' || this.eng.game?.inShot || cam.y < this.vis.y - 0.3 || cam.y > this.vis.y + 3) return this.onLens = false;
    const r = this.fsm ? 0.5 : Math.min(1.9, R.cur * 0.42); return this.onLens = Math.hypot(cam.x - this.vis.x, cam.z - this.vis.z) < r + (this.onLens ? 0.25 : 0);
  }
  /** Two people who reach a narrow door at once each wait for the other, for ever. Whoever has wanted to walk and stood still for a moment goes through first, minding nobody; the others wait their turn. */
  squeeze(dt) {
    const a = this.agent, w = a.desiredVelocity?.(), wants = w && Math.hypot(w.x, w.z) > 0.3;
    if (this.thin > 0) { if ((this.thin -= dt) <= 0 || !wants || dist2(this.pos, this.thinAt) > 2.2) { this.thin = 0; try { a.updateParameters({ collisionQueryRange: this.radius * 7.2, separationWeight: 1.2, updateFlags: 7 }); } catch (e) { /* gone */ } } return; }
    this.wedged = wants && this.speed < 0.15 ? (this.wedged ?? 0) + dt : 0; if (this.sys.quejas) { this.jam = wants && this.speed < 0.15 ? (this.jam ?? 0) + dt : this.speed > 0.4 ? 0 : this.jam; if (this.jam > 4) { this.jam = -60; this.sys.queja('atascao', this); } }
    if (this.wedged > 0.7 && !this.sys.list.some(o => o !== this && o.thin > 0 && dist2(o.pos, this.pos) < 2)) { this.wedged = 0; this.thin = 3; this.thinAt = this.pos.clone(); try { a.updateParameters({ collisionQueryRange: 0.01, separationWeight: 0, updateFlags: 1 }); } catch (e) { /* gone */ } }
  }
  /** The body takes its pose. Whoever was out of view for a while goes through what they missed, in a few strides. */
  move() {
    if (this.lag <= 0) return; const far = this.far, few = this.sys.turns.few, big = few ? 0.26 : 0.1, n = this.eng.fast ? 1 : Math.min(few ? 2 : 6, Math.max(1, Math.ceil(this.lag / big - 0.01))), step = Math.min(big, this.lag / n); this.lag = 0;
    for (let i = 0; i < n; i++) this.char.update(step, { speed: this.speed < 0.2 && !this.pose && !this.fixed ? Math.min(0.5, this.turning * 0.22) : this.speed, grounded: true, vy: 0, pose: this.pose, silla: !!this.o.silla, poseT: this.poseT, talk: this.talk, look: typeof this.look === 'function' ? this.look() : this.look, wind: this.o.wind ?? 0.2, vane: this.vane ?? 0, dist: Math.sqrt(far), ground: far < 11 * 11 && !this.fixed ? this.floor : null, stance: this.stance ?? null });
  }
  get head() { const p = this.pose, s = p && p !== 'hold' && p !== 'listen' && p !== 'point' ? this.skull() : null; return s ? V(this.vis.x + s.x, this.vis.y + s.y, this.vis.z + s.z) : V(this.vis.x, this.vis.y + this.height * 0.9, this.vis.z); }
  /** Whoever sits, kneels or lies has the head somewhere else: where the bone is, measured from the feet, ten times a second. */
  skull() {
    const S = this._sk ??= { t: -9, bone: undefined, d: V() }, r = this.char?.root; if (!r) return null; if (S.bone === undefined) { S.bone = null; r.traverse(o => { if (!S.bone && o.isBone && /head$/i.test(o.name)) S.bone = o; }); } if (!S.bone) return null;
    const now = this.sys?.time ?? 0; if (Math.abs(now - S.t) > 0.1) { S.t = now; S.bone.updateWorldMatrix(true, false); const m = S.bone.matrixWorld.elements, w = r.matrixWorld.elements; S.d.set(m[12] - w[12], m[13] - w[13] + 0.05, m[14] - w[14]); }
    return S.d.y > 0.1 && S.d.y < this.height * 1.1 && Math.hypot(S.d.x, S.d.z) < this.height ? S.d : null;
  }
  dispose() { this.stop(); this.eng.gfx.actors.remove(this.char.root); this.char.dispose?.(); if (this.agent) this.eng.nav.removeAgent(this.agent); if (this.block) this.eng.nav.removeAgent(this.block); this.agent = this.block = null; }
  /** Puts the light p in the lantern that they hold; whoever holds none, f metres before them, k to a side and y above the floor. */
  farol(p, f, k, y) { if (this.char?.lampAt?.(p) && p.distanceToSquared(this.vis) < 9 && p.y > this.vis.y + 0.4) return p; const S = Math.sin(this.yaw), C = Math.cos(this.yaw); return p.set(this.vis.x + S * f + C * k, this.vis.y + y, this.vis.z + C * f - S * k); }
}

// ---------- pursuers ----------
// The Holy Office has the role of the police of Below (STORY.md), in its classic scarlet and with steel at the belt.
// What an officer says aloud as their state changes; {n} is the number of their lantern. They have no radios: like the
// old night watch, they call their news down the street.
const POLICE = {
  suspect: ['¿Quién anda ahí?', 'Póngase en la luz, haga usté el favor.', '¡Farol {n}! Ruido por aquí. Voy a mirar.', '¿Hay alguien? Documentación.'],
  lured: ['¿Eso qué ha sío?', 'Ruido sin licencia. Voy a mirar.', 'Como sea otra vez el gato, lo multo.'],
  chase: ['¡Alto! ¡Santo Oficio!', '¡Alto ahí! ¡Documentación!', '¡Quieta! ¡Tiene usté derecho a confesar!', '¡Farol {n}! ¡La tengo a la vista!', '¡Téngase al Santo Oficio!'],
  search: ['¡Farol {n}! ¡La he perdío!', 'No puede andar mu lejos.', 'Circulen. Aquí no hay na que ver.'],
  calm: ['¡Farol {n}, y sin novedá!', 'Habrá sío un gato.', 'Falsa alarma. Al parte va igual, por triplicao.'],
  stunned: ['¡Ay! ¡Atentao a la autoridá!', '¡Mi teja!'],
  caught: ['Queda usté detenía. Tiene derecho a confesar.', 'Ea. Detenía. Y ahora, el papeleo.', 'Dese presa al Santo Oficio.'],
  idle: ['¡Las doce, y sin novedá!', 'Circulen, circulen.', '...y me dice que la ventana se abrió sola.', 'Tres multas llevo hoy. Las tres por paraguas.', 'A ver si se acaba ya la ronda.', 'Esta ropera pesa más ca año.', 'Se busca cerrajera. Metro sesenta y tantos. Chaqueta amarilla.'],
};
const POLICE_OWN = {
  ortiz: ['Mañana me jubilo. Mañana.', 'Ojú, los pies.', 'Pipas. Lo único que no necesita sello.', 'Doscientos años de ronda y ni un trienio.', 'Esta espada no sale de la vaina desde mil setecientos noventa.'],
  benitez: ['¡Sin novedá, mi alguacil!', 'Buenas noches, puerta.', 'Artículo primero: lo cerrao, cerrao está.', 'Tiene usté derecho a confesar. Usté también, gato.', 'Se me ha vuelto a enganchar la espada en la sotana.'],
};

// ---------- pursuers (states) ----------
class St extends YUKA.State { constructor(f) { super(); this.f = f; } enter(o) { o.stT = 0; this.f.enter?.(o); } execute(o) { this.f.run?.(o); } exit(o) { this.f.exit?.(o); } }

export class Enemy extends Actor {
  constructor(sys, id, kind, pos, o = {}) {
    super(sys, id, kind, pos, { speed: 1.5, ...o }); this.enemy = true; this.important = true;
    this.route = (o.route ?? []).map(p => V(p.x, p.y, p.z)); this.ri = 0; this.sight = o.sight ?? 15; this.fov = (o.fov ?? 105) * Math.PI / 180; this.hear = o.hear ?? 1; this.runSpeed = o.run ?? 5.4; this.catchR = o.catchR ?? 1.05;
    this.police = kind === 'familiar'; this.badge = 1 + (((o.seed ?? 1) * 7 + String(id).length * 3) % 23); this.chatT = 6 + Math.random() * 14;
    this.aware = 0; this.seen = false; this.last = null; this.home = this.pos.clone(); this.homeYaw = this.yaw; this.stT = 0; this.blind = !!o.blind; this.deaf = !!o.deaf; this.passive = !!o.passive; this.leash = o.leash ?? 60; this.waitAt = o.wait ?? 2.2;
    // Yuka: an entity that carries the eyes, a vision cone, and the Jolt world as the thing that blocks it
    this.ent = new YUKA.GameEntity(); this.vision = new YUKA.Vision(this.ent); this.vision.range = this.sight; this.vision.fieldOfView = this.fov;
    const phys = this.eng.phys, R = this.sight + 2;
    this.vision.addObstacle({ lineOfSightTest: (ray, out) => { const a = ray.origin, d = ray.direction, h = phys.raycast(a, { x: a.x + d.x * R, y: a.y + d.y * R, z: a.z + d.z * R }, { staticOnly: true }); if (!h) return null; out.set(h.point.x, h.point.y, h.point.z); return out; } });
    const go = (p, s) => { if (!this.agent || !p) return; const c = this.eng.nav.closest(p); if (c) { this.setSpeed(s); this.agent.requestMoveTarget(c); } };
    const halt = () => { try { this.agent?.resetMoveTarget(); } catch (e) { /* gone */ } };
    this.fsm = new YUKA.StateMachine(this);
    this.fsm.add('patrol', new St({
      enter: e => { e.pt = 0; e.pwait = 0; if (e.route.length) go(e.route[e.ri], e.walkSpeed); else go(e.home, e.walkSpeed); },
      run: e => {
        if (e.route.length) { if (dist2(e.pos, e.route[e.ri]) < 0.9) { e.pwait += e.dt; halt(); e.faceTo = e.yaw + Math.sin(e.t * 0.9) * 0.02 + (e.route[e.ri].yaw ?? e.yaw) * 0; if (e.pwait > e.waitAt) { e.farthest = 1; e.ri = (e.ri + 1) % e.route.length; e.pwait = 0; e.faceTo = null; go(e.route[e.ri], e.walkSpeed); } } else if ((e.pt += e.dt) > 1.2) { e.pt = 0; go(e.route[e.ri], e.walkSpeed); } }
        else if (dist2(e.pos, e.home) < 0.8) { halt(); e.faceTo = e.homeYaw + Math.sin(e.t * 0.5) * (e.o.sweep ?? 0.5); } else if ((e.pt += e.dt) > 1.5) { e.pt = 0; go(e.home, e.walkSpeed); }
        if (e.aware > 0.4) e.fsm.changeTo('suspect');
      } }));
    this.fsm.add('suspect', new St({
      enter: e => { halt(); e.say('?'); e.char.act?.('startle', { w: 0.7 }); e.eng.audio?.sfx('alert_q', { pos: e.pos }); e.shout('suspect'); e.alarm(1); },
      run: e => { if (e.last) e.faceTo = Math.atan2(e.last.x - e.pos.x, e.last.z - e.pos.z); if (e.stT > 0.9 && e.last && !e.moving) { e.moving = true; e.faceTo = null; go(e.last, e.walkSpeed * 1.25); }
        if (e.aware >= 1) e.fsm.changeTo('chase'); else if (e.stT > 3 && e.aware < 0.12 && (!e.last || dist2(e.pos, e.last) < 1.5 || e.stT > 12)) e.fsm.changeTo('search'); },
      exit: e => { e.moving = false; } }));
    this.fsm.add('chase', new St({
      enter: e => { e.say('!'); e.lost = 0; e.rt = 0; e.sirenT = 0.5; e.eng.audio?.sfx('alert', { pos: e.pos }); if (e.police) { e.eng.audio?.sfx('whistle', { pos: e.pos }); e.eng.audio?.sfx('steel', { pos: e.pos }); } e.shout('chase', 2.4); e.alarm(2); ev.emit('chase', { actor: e, on: true }); },
      run: e => { const pl = e.eng.player; e.lost = e.seen ? 0 : e.lost + e.dt; if (e.police && (e.sirenT -= e.dt) <= 0) { e.sirenT = 1.7; if (performance.now() - (e.sys.sirenAt ?? 0) > 1500) { e.sys.sirenAt = performance.now(); e.eng.audio?.sfx('matraca', { pos: e.pos }); } }
        if ((e.rt -= e.dt) <= 0) { e.rt = 0.25; go(e.seen || e.lost < 1.5 ? pl.pos : e.last, e.runSpeed); }
        if (dist2(e.pos, pl.pos) < e.catchR && Math.abs(e.pos.y - pl.pos.y) < 1.8 && !e.sys.safe) { halt(); e.fsm.changeTo('caught'); return; }
        if (e.lost > 4.5 || dist2(e.pos, e.home) > e.leash) e.fsm.changeTo('search'); },
      exit: e => ev.emit('chase', { actor: e, on: false }) }));
    this.fsm.add('search', new St({
      enter: e => { e.say('…'); e.shout('search'); e.alarm(1); if (e.last) go(e.last, e.walkSpeed * 1.2); },
      run: e => { if (e.speed < 0.2) e.faceTo = e.yaw + Math.sin(e.t * 1.6) * 1.2 * e.dt * 6; if (e.aware >= 1) e.fsm.changeTo('chase'); else if (e.stT > 7) { e.aware = 0; e.faceTo = null; e.shout('calm'); e.alarm(0); e.fsm.changeTo('patrol'); } } }));
    this.fsm.add('stunned', new St({ enter: e => { halt(); e.setPose('hurt'); e.say('✶'); e.shout('stunned'); e.alarm(0); }, run: e => { if (e.stT > (e.stunFor ?? 3)) { e.setPose(null); e.aware = Math.max(e.aware, 0.6); e.fsm.changeTo('suspect'); } } }));
    this.fsm.add('lured', new St({ enter: e => { e.say('?'); e.shout('lured'); e.alarm(1); go(e.last, e.walkSpeed * 1.2); }, run: e => { if (e.aware >= 1) e.fsm.changeTo('chase'); else if ((e.last && dist2(e.pos, e.last) < 1.4 && e.stT > 2) || e.stT > 10) e.fsm.changeTo('search'); } }));
    this.fsm.add('caught', new St({ enter: e => { e.shout('caught', 3); if (e.police) e.char.act?.('lunge'); ev.emit('caught', { actor: e }); }, run: e => { if (e.stT > 3) e.fsm.changeTo('search'); } }));
    this.fsm.add('still', new St({ enter: e => halt(), run: () => {} }));
    this.fsm.changeTo(this.passive ? 'still' : 'patrol');
  }
  /** What an officer's body says while standing: a hand on the hilt when something is not right, the blade up when they have you. */
  get stance() { if (!this.police || this.speed > 0.25 || this.mode !== 'idle') return null; const f = this.fsm; return f.in('caught') || f.in('chase') ? 'garde' : f.in('suspect') || f.in('search') ? 'alert' : null; }
  say(mark) { this.mark = mark; this.markT = 2.2; }
  /** An officer says one of the lines for what they are doing (only officers talk, and only within earshot of the player). */
  shout(what, sec = 2.8) {
    if (!this.police || this.hidden || this.quiet || this.o.mute) return; const pl = this.eng.player; if (!pl || this.pos.distanceTo(pl.pos) > 24) return;
    let list = POLICE[what]; if (what === 'idle') { const own = POLICE_OWN[String(this.id).replace(/\d+$/, '')]; if (own && Math.random() < 0.7) list = own; } if (!list) return;
    const now = performance.now(); if (what === 'idle' && now - (this.sys.saidAt ?? 0) < 9000) return; this.sys.saidAt = now;
    this.eng.ui?.bark?.(() => this.head, list[(Math.random() * list.length) | 0].replace('{n}', this.badge), sec);
  }
  /** The lantern: 0 cold and steady, 1 looking, 2 the alarm (it flashes red and white, and the blade is out). The figure shows it if it knows how. */
  alarm(n) { this.alarmLevel = n; try { this.char.setAlarm?.(n); } catch (e) { /* a figure without a lantern */ } }
  get state() { const f = this.fsm; for (const n of ['chase', 'suspect', 'search', 'stunned', 'lured', 'caught', 'still', 'patrol']) if (f.in(n)) return n; return 'patrol'; }
  /** Something made a noise at p that carries r metres. */
  noise(p, r) { if (this.deaf || this.passive || this.fsm.in('chase') || this.fsm.in('stunned')) return; if (this.pos.distanceTo(p) < r * this.hear) { this.last = V(p.x, p.y, p.z); if (!this.fsm.in('lured')) this.fsm.changeTo('lured'); else if (this.agent) { const c = this.eng.nav.closest(p); if (c) this.agent.requestMoveTarget(c); } } }
  stun(sec = 3, from = null) { if (this.passive) return; this.stunFor = sec; if (from) this.last = V(from.x, from.y, from.z); this.fsm.changeTo('stunned'); }
  calm() { this.aware = 0; this.last = null; if (!this.passive) this.fsm.changeTo('patrol'); }
  setPassive(on) { this.passive = on; this.fsm.changeTo(on ? 'still' : 'patrol'); }

  brain(dt) {
    if (this.mode !== 'idle') { super.brain(dt); return; }                // a script is walking them somewhere
    this.dt = dt; this.stT += dt; const pl = this.eng.player; if (!pl) return;
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.12; const step = 0.12;
      // eyes
      this.ent.position.set(this.pos.x, this.pos.y + this.height * 0.9, this.pos.z); this.ent.rotation.fromEuler(0, this.yaw, 0);
      const light = pl.light ?? 1, d = this.pos.distanceTo(pl.pos), reach = this.sight * (0.22 + 0.78 * clamp(light * 1.25));
      this.vision.range = reach;
      const chasing = this.fsm.in('chase'); this.vision.fieldOfView = chasing ? Math.PI * 1.5 : this.fov;
      const hidden = this.sys.safe || pl.hiddenFrom?.(this) || this.blind || this.passive;
      this.seen = !hidden && (this.vision.visible({ x: pl.pos.x, y: pl.pos.y + 1.4, z: pl.pos.z }) || this.vision.visible({ x: pl.pos.x, y: pl.pos.y + 0.5, z: pl.pos.z }) || (d < 1.6 && Math.abs(pl.pos.y - this.pos.y) < 1.5));
      // ears: running feet carry, creeping does not
      const heard = !hidden && !this.deaf && d < (pl.noise ?? 0) * this.hear;
      if (this.seen) { const k = (0.5 + 1.7 * light) * (1.25 - 0.8 * clamp(d / Math.max(1, reach))) * (chasing ? 3 : 1) * (pl.speed > 5 ? 1.4 : 1); this.aware = clamp(this.aware + k * step * (this.o.keen ?? 1)); this.last = pl.pos.clone(); }
      else if (heard) { this.aware = clamp(this.aware + 0.55 * step, 0, chasing ? 1 : 0.8); this.last = pl.pos.clone(); }
      else this.aware = clamp(this.aware - step * (chasing ? 0.12 : 0.22));
    }
    this.fsm.update();
    if (this.police && this.fsm.in('patrol') && (this.chatT -= dt) < 0) { this.chatT = 16 + Math.random() * 26; if (this.aware < 0.05) this.shout('idle', 3.2); }
    if (this.markT > 0) this.markT -= dt;
  }
}

// ---------- the Sierpe: a head that hunts along the passages, with the long body trailing ----------
export class Serpent {
  constructor(sys, o = {}) { this.sys = sys; this.eng = sys.eng; this.s = makeSierpe(o); this.eng.gfx.actors.add(this.s.root); this.pos = V(); this.dir = V(0, 0, 1); this.speed = 0; this.max = o.speed ?? 5; this.mood = 'sleep'; this.target = null; this.y = o.y ?? 1.25; this.path = null; this.pi = 0; this.rt = 0; this.killR = o.killR ?? 1.5; this.hidden = false; this.stunT = 0; }
  teleport(p, dir) { this.pos.set(p.x, p.y + this.y, p.z); if (dir) this.dir.copy(dir).setY(0).normalize(); this.path = null; }
  hunt(target, speed = this.max) { this.target = target; this.max = speed; this.mood = 'prowl'; }
  charge(target, speed = 9) { this.target = target; this.max = speed; this.mood = 'charge'; }
  sleep() { this.mood = 'sleep'; this.target = null; this.path = null; }
  stun(sec = 4) { this.stunT = sec; this.mood = 'stunned'; this.path = null; }
  hide(on = true) { this.hidden = on; this.s.root.visible = !on; }
  update(dt) {
    if (this.hidden) return; const nav = this.eng.nav, pl = this.eng.player;
    if (this.stunT > 0) { this.stunT -= dt; if (this.stunT <= 0) this.mood = this.target ? 'prowl' : 'sleep'; }
    let want = 0;
    if (this.target && this.stunT <= 0) {
      const t = this.target.pos ?? this.target; this.rt -= dt;
      if (this.rt <= 0) { this.rt = 0.5; const a = nav.closest(V(this.pos.x, this.pos.y - this.y, this.pos.z)), b = nav.closest(t); this.path = a && b ? nav.path(a, b) : null; this.pi = 1; }
      let aim = t; if (this.path && this.path.length > 1) { while (this.pi < this.path.length - 1 && Math.hypot(this.path[this.pi].x - this.pos.x, this.path[this.pi].z - this.pos.z) < 1.6) this.pi++; aim = this.path[Math.min(this.pi, this.path.length - 1)]; }
      const dx = aim.x - this.pos.x, dz = aim.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.3) { const yaw = dampAngle(Math.atan2(this.dir.x, this.dir.z), Math.atan2(dx, dz), this.mood === 'charge' ? 2.4 : 3.5, dt); this.dir.set(Math.sin(yaw), 0, Math.cos(yaw)); want = this.max; }
      const ty = (aim.y ?? t.y) + this.y; this.pos.y = damp(this.pos.y, ty, 3, dt);
    }
    this.speed = damp(this.speed, want, 2.5, dt); this.pos.addScaledVector(this.dir, this.speed * dt);
    this.s.update(dt, this.pos, this.dir, this.mood, this.target?.head ?? (pl && !pl.hidden && Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 26 ? pl.head : null));
    if (pl && this.mood !== 'sleep' && this.stunT <= 0 && !this.sys.safe && Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < this.killR && Math.abs(pl.pos.y + 1 - this.pos.y) < 2.2) ev.emit('caught', { actor: this, by: 'sierpe' });
  }
  dispose() { this.eng.gfx.actors.remove(this.s.root); this.s.dispose(); }
}

// ---------- everyone ----------
export class Actors {
  constructor(eng) { this.eng = eng; this.list = []; this.by = {}; this.extra = []; this.time = 0; this.safe = false; this.rand = rng(7); this.turns = new Turnos(eng); this.quejas = eng.bot || params.has('quejas') ? [] : null; this.going = []; this.coming = []; }
  // What a player would find odd and the test player walks past: somebody who is there and then is not, who comes out of nothing, who stays stuck at a door, who jumps. Only noted down when testing (tools read actors.quejas).
  queja(what, a, more = '') { if (this.quejas && this.quejas.length < 400) this.quejas.push({ what, id: a.id, kind: a.kind, beat: this.eng.game?.state?.beat, t: +(this.eng.game?.time ?? 0).toFixed(1), at: a.pos.toArray().map(v => +v.toFixed(1)).join(','), shot: !!this.eng.game?.inShot, more }); }
  seen(a) {
    const E = this.eng, c = E.gfx.camera, h = a.head, d = c.position.distanceTo(h); if (a.hidden || E.gfx.fade > 0.85 || !E.ui.inGame || !E.world?.done || d > 28 || a.char?.root?.visible === false) return false; const n = h.clone().project(c); if (Math.abs(n.x) > 0.96 || Math.abs(n.y) > 0.96 || n.z > 1) return false;
    const f = d < 1 ? 0 : (d - 0.5) / d, p = c.position; return !E.phys.raycast(p, { x: p.x + (h.x - p.x) * f, y: p.y + (h.y - p.y) * f, z: p.z + (h.z - p.z) * f }, { staticOnly: true });
  }
  /** Can the player see somebody who stands there? */
  spot(p) { const a = this.probe ??= { char: null, hidden: false }; a.head = V(p.x, p.y + 1.5, p.z); return this.seen(a); }
  /** A place to go to, or to come from, that the player does not see: the nearest of a few on foot. far: how far away it may be. */
  corner(from, far = 26) {
    const N = this.eng.nav, pl = this.eng.player?.pos; let best = null, d = Infinity; for (let i = 0; i < 40; i++) { const c = N.randomAround(from, i < 20 ? far * 0.5 : far); if (!c || dist2(c, from) < 1.5 || pl && dist2(c, pl) < 3.5 || this.spot(c)) continue; const l = N.pathLength(from, c); if (l < d && l < far * 1.6) { d = l; best = c; } } return best;
  }
  get playing() { const g = this.eng.game; return !!g && !g.inShot && !g.inCine; }
  /** Nobody vanishes before the player's eyes: whoever is taken off while in view walks away, minding nobody, and is gone once out of sight. The script no longer knows them. */
  leave(a) {
    const to = this.corner(a.pos) ?? a.home ?? null; if (!to) return false; if (a.enemy) { a.setPassive(true); a.alarm(0); a.mark = null; } a.quiet = true; a.pose = a.look = null; a.talk = false; a.important = false; a.gone = 0; a.dark = 0; a.walkTo(V(to.x, to.y, to.z), { speed: Math.max(1.5, a.walkSpeed) }); this.going.push(a); return true;
  }
  /** And nobody comes out of nothing: whoever is put in view while the player plays starts from round the corner and walks to the place. */
  arrive(a) {
    if (!a.agent || a.fixed || a.hidden || a.mode !== 'idle' && a.mode !== 'walk' || this.eng.game?.inShot || !this.seen(a)) return; const near = this.eng.gfx.camera.position.distanceTo(a.pos); if (!a.enemy && near < 8) return;
    const from = this.corner(a.pos, 18); if (!from) return;
    if (a.mode === 'walk') { a.agent.teleport(from); a.pos.set(from.x, from.y, from.z); a.vis.copy(a.pos); a.was.copy(a.pos); a.agent.requestMoveTarget(a.goal); a.deadline += 12; a.place(); return; }   // the script has already sent them somewhere: they only start from farther
    const home = a.pos.clone(), yaw = a.yaw; home.yaw = yaw; a.teleport(V(from.x, from.y, from.z), Math.atan2(home.x - from.x, home.z - from.z)); if (a.enemy && a.route.length) return; if (a.enemy) { a.homeYaw = yaw; return; } a.walkTo(home, { speed: Math.max(1.6, a.walkSpeed) }); this.coming.push({ a, home });
  }
  passing(dt, cam, k) {
    for (let i = this.going.length - 1; i >= 0; i--) { const a = this.going[i]; a.update(dt, cam, k); a.gone += dt; a.dark = this.seen(a) ? 0 : a.dark + dt; if (a.dark > 0.3 || a.gone > 25) { a.dispose(); this.going.splice(i, 1); } }
    for (let i = this.coming.length - 1; i >= 0; i--) { const { a, home } = this.coming[i]; if (this.by[a.id] !== a || a.mode !== 'walk') this.coming.splice(i, 1); else if (this.eng.game.inShot) { a.teleport(home, home.yaw); this.coming.splice(i, 1); } }   // a cut hides the jump
  }
  add(id, kind, pos, o = {}) {
    const fresh = !this.by[id] && !this.gone?.has(id), a = this.put(id, kind, pos, o); if (!o.hidden) setTimeout(() => { if (this.by[id] !== a) return; this.arrive(a); if (this.quejas && fresh && !this.coming.some(x => x.a === a) && this.seen(a)) this.queja('aparece', a, Math.round(this.eng.gfx.camera.position.distanceTo(a.pos)) + ' m'); }, 0); return a;
  }
  put(id, kind, pos, o = {}) { this.remove(id, true); const a = o.enemy ? new Enemy(this, id, kind, pos, o) : new Actor(this, id, kind, pos, o); this.list.push(a); this.by[id] = a; return a; }
  enemy(id, kind, pos, o = {}) { return this.add(id, kind, pos, { ...o, enemy: true }); }
  serpent(o) { const s = new Serpent(this, o); this.extra.push(s); return s; }
  get(id) { return this.by[id] ?? null; }
  remove(id, now = false) { if (now) this.going = this.going.filter(x => x.id !== id || void x.dispose()); const a = this.by[id]; if (!a) return; if (!now && a.agent && !a.fixed && !a.riel && a.char.root.visible && this.playing && this.seen(a)) { delete this.by[id]; const i = this.list.indexOf(a); if (i >= 0) this.list.splice(i, 1); if (this.leave(a)) return; this.list.push(a); this.by[id] = a; } if (this.quejas) { (this.gone ??= new Set()).add(id); const v = this.seen(a), m = Math.round(this.eng.gfx.camera.position.distanceTo(a.pos)) + ' m'; setTimeout(() => { this.gone.delete(id); if (v && !this.by[id] && this.eng.gfx.fade < 0.85) this.queja('se esfuma', a, m); }, 0); if (a.enemy && a.route?.length > 1 && a.t > 25 && !a.farthest) this.queja('no hace su ronda', a, a.t.toFixed(0) + ' s'); }
    a.dispose(); delete this.by[id]; const i = this.list.indexOf(a); if (i >= 0) this.list.splice(i, 1); }
  get enemies() { return this.list.filter(a => a.enemy && !a.hidden); }
  /** People who drift about a rectangle of the district. */
  folk(area, above = false) {
    const out = []; for (let i = 0; i < area.n; i++) { const x = area.x0 + this.rand() * (area.x1 - area.x0), z = area.z0 + this.rand() * (area.z1 - area.z0), c = this.eng.nav.closest(V(x, area.y ?? 0, z), { x: 2, y: 4, z: 2 }); if (!c) continue; const a = this.add(`folk${this.list.length}`, 'folk', V(c.x, c.y, c.z), { seed: 3 + Math.floor(this.rand() * 9000), above: area.above ?? above, speed: 1.2, yaw: this.rand() * 6.28, radius: 0.32 }); if (a.agent) a.wander(area, { speed: area.speed ?? 1.15 }); a.isFolk = true; out.push(a); } return out;
  }
  noise(p, r) { for (const a of this.list) if (a.enemy) a.noise(p, r); }
  /** The highest alarm among pursuers: 0 calm, up to 1 seen, 2 chased. */
  alarm() { let m = 0; for (const a of this.list) if (a.enemy && !a.hidden) m = Math.max(m, a.fsm.in('chase') ? 2 : a.aware); return m; }
  /** Before each step of the crowd: where everyone was, to draw between the two. */
  mark() { for (const L of [this.list, this.going]) for (const a of L) if (a.agent) { const p = a.agent.position(); a.was.set(p.x, p.y, p.z); } }
  update(dt, k = 1) { this.time += dt; const cam = this.eng.gfx.camera.position; this.turns.look(); this.turns.choose(this.list, this.going); for (const a of this.list) a.update(dt, cam, k); this.passing(dt, cam, k); for (const s of this.extra) s.update(dt); lejos(this.list); }
  clear() { for (const a of [...this.list, ...this.going]) a.dispose(); this.going.length = this.coming.length = 0; this.list.length = 0; this.by = {}; for (const s of this.extra) s.dispose(); this.extra.length = 0; }
}
