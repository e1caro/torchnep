// Physics with Jolt: one static compound body for a district's solid parts, rigid bodies for things that can be
// knocked about, kinematic boxes for doors and gates, a virtual character for the player, and ray casts.
import * as THREE from 'three';
import initJolt from 'jolt';

const L_STATIC = 0, L_MOVING = 1;
let Jolt = null;
export async function loadJolt() { if (!Jolt) Jolt = await initJolt(); return Jolt; }

export class Phys {
  constructor() {
    const J = Jolt, s = new J.JoltSettings();
    const pair = new J.ObjectLayerPairFilterTable(2); pair.EnableCollision(L_STATIC, L_MOVING); pair.EnableCollision(L_MOVING, L_MOVING);
    const bp = new J.BroadPhaseLayerInterfaceTable(2, 2);
    bp.MapObjectToBroadPhaseLayer(L_STATIC, new J.BroadPhaseLayer(0)); bp.MapObjectToBroadPhaseLayer(L_MOVING, new J.BroadPhaseLayer(1));
    s.mObjectLayerPairFilter = pair; s.mBroadPhaseLayerInterface = bp;
    s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(s.mBroadPhaseLayerInterface, 2, s.mObjectLayerPairFilter, 2);
    this.jolt = new J.JoltInterface(s); J.destroy(s);
    this.sys = this.jolt.GetPhysicsSystem(); this.bi = this.sys.GetBodyInterface();
    this.v3 = new J.Vec3(0, 0, 0); this.v3b = new J.Vec3(0, 0, 0); this.rv3 = new J.RVec3(0, 0, 0); this.quat = new J.Quat(0, 0, 0, 1);
    this.gravity = new J.Vec3(0, -22, 0); this.sys.SetGravity(this.gravity);
    this.ray = new J.RRayCast(); this.raySettings = new J.RayCastSettings(); this.rayHit = new J.CastRayClosestHitCollisionCollector();
    this.bpAll = new J.BroadPhaseLayerFilter(); this.olAll = new J.ObjectLayerFilter(); this.bodyAll = new J.BodyFilter(); this.shapeAll = new J.ShapeFilter();
    this.bpStatic = new J.DefaultBroadPhaseLayerFilter(this.jolt.GetObjectVsBroadPhaseLayerFilter(), L_STATIC);   // what a static-layer object would hit: moving things
    this.bpMoving = new J.DefaultBroadPhaseLayerFilter(this.jolt.GetObjectVsBroadPhaseLayerFilter(), L_MOVING);
    this.olMoving = new J.DefaultObjectLayerFilter(this.jolt.GetObjectLayerPairFilter(), L_MOVING);
    this.olStaticRay = new J.SpecifiedObjectLayerFilter(L_STATIC);
    this.bodies = []; this.statics = []; this.kin = []; this.chars = [];
    this.acc = 0;
  }

  // boxes: [{ size: [x,y,z], pos: [x,y,z], quat: THREE.Quaternion }] -> one body
  addStatic(boxes) {
    if (!boxes.length) return;
    const J = Jolt, cs = new J.StaticCompoundShapeSettings(), keep = [];
    for (const b of boxes) {
      const hx = Math.max(0.02, b.size[0] / 2), hy = Math.max(0.02, b.size[1] / 2), hz = Math.max(0.02, b.size[2] / 2);
      this.v3.Set(hx, hy, hz); const shape = new J.BoxShape(this.v3, Math.min(0.02, Math.min(hx, hy, hz) * 0.5), null); keep.push(shape);
      this.v3b.Set(b.pos[0], b.pos[1], b.pos[2]); const q = b.quat; this.quat.Set(q ? q.x : 0, q ? q.y : 0, q ? q.z : 0, q ? q.w : 1);
      cs.AddShapeShape(this.v3b, this.quat, shape, 0);
    }
    const res = cs.Create(); if (res.HasError && res.HasError()) { console.error('static compound failed'); return; }
    const shape = res.Get(); this.rv3.Set(0, 0, 0); this.quat.Set(0, 0, 0, 1);
    const bcs = new J.BodyCreationSettings(shape, this.rv3, this.quat, J.EMotionType_Static, L_STATIC); bcs.mFriction = 0.7;
    const body = this.bi.CreateBody(bcs); J.destroy(bcs); this.bi.AddBody(body.GetID(), J.EActivation_DontActivate);
    this.statics.push(body); J.destroy(cs);
  }

  shapeOf(kind, size) {
    const J = Jolt;
    if (kind === 'sphere') return new J.SphereShape(size[0]);
    if (kind === 'cyl') return new J.CylinderShape(size[1] / 2, size[0], Math.min(0.03, size[0] * 0.3), null);   // size: [radius, height]
    this.v3.Set(size[0] / 2, size[1] / 2, size[2] / 2); return new J.BoxShape(this.v3, Math.min(0.03, Math.min(size[0], size[1], size[2]) * 0.2), null);
  }

  // A thing that moves under physics. mesh is positioned from the body every frame; offsetY lifts the body centre above the mesh origin.
  addDynamic(mesh, { shape = 'box', size = [0.5, 0.5, 0.5], mass = 5, pos, quat, friction = 0.6, restitution = 0.15, offsetY = 0, ccd = false, sleeping = true, tag = null }) {
    const J = Jolt, sh = this.shapeOf(shape, size);
    this.rv3.Set(pos.x, pos.y + offsetY, pos.z); this.quat.Set(quat?.x ?? 0, quat?.y ?? 0, quat?.z ?? 0, quat?.w ?? 1);
    const bcs = new J.BodyCreationSettings(sh, this.rv3, this.quat, J.EMotionType_Dynamic, L_MOVING);
    bcs.mFriction = friction; bcs.mRestitution = restitution; bcs.mLinearDamping = 0.08; bcs.mAngularDamping = 0.25;
    bcs.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; bcs.mMassPropertiesOverride.mMass = mass;
    if (ccd) bcs.mMotionQuality = J.EMotionQuality_LinearCast;
    const body = this.bi.CreateBody(bcs); J.destroy(bcs);
    this.bi.AddBody(body.GetID(), sleeping ? J.EActivation_DontActivate : J.EActivation_Activate);
    const h = { body, id: body.GetID(), mesh, offsetY, tag, alive: true, mass, size, shape };
    this.bodies.push(h); return h;
  }
  remove(h) { if (!h?.alive) return; h.alive = false; this.bi.RemoveBody(h.id); this.bi.DestroyBody(h.id); const i = this.bodies.indexOf(h); if (i >= 0) this.bodies.splice(i, 1); }
  setVelocity(h, v, w) { this.v3.Set(v.x, v.y, v.z); this.bi.SetLinearVelocity(h.id, this.v3); if (w) { this.v3.Set(w.x, w.y, w.z); this.bi.SetAngularVelocity(h.id, this.v3); } this.bi.ActivateBody(h.id); }
  impulse(h, v) { this.v3.Set(v.x, v.y, v.z); this.bi.AddImpulse(h.id, this.v3); this.bi.ActivateBody(h.id); }
  velocityOf(h, out = new THREE.Vector3()) { const v = this.bi.GetLinearVelocity(h.id); return out.set(v.GetX(), v.GetY(), v.GetZ()); }
  // Everything loose within r of a point gets a shove away from it.
  blast(p, r, power) { for (const h of this.bodies) { const d = h.mesh.position.distanceTo(p); if (d < r) { const k = power * (1 - d / r) * Math.min(h.mass, 20) ; const dir = h.mesh.position.clone().sub(p).setY(0.6).normalize(); this.impulse(h, dir.multiplyScalar(k)); } } }

  // A box moved by the game (door leaf, gate, sluice): it pushes things and blocks the player.
  addKinematic(size, pos, quat) {
    const J = Jolt; this.v3.Set(size[0] / 2, size[1] / 2, size[2] / 2); const sh = new J.BoxShape(this.v3, 0.02, null);
    this.rv3.Set(pos.x, pos.y, pos.z); this.quat.Set(quat?.x ?? 0, quat?.y ?? 0, quat?.z ?? 0, quat?.w ?? 1);
    const bcs = new J.BodyCreationSettings(sh, this.rv3, this.quat, J.EMotionType_Kinematic, L_MOVING);
    const body = this.bi.CreateBody(bcs); J.destroy(bcs); this.bi.AddBody(body.GetID(), J.EActivation_Activate);
    const k = { body, id: body.GetID(), alive: true }; this.kin.push(k); return k;
  }
  moveKinematic(k, pos, quat, dt = 1 / 60) { if (!k?.alive) return; this.rv3.Set(pos.x, pos.y, pos.z); this.quat.Set(quat.x, quat.y, quat.z, quat.w); this.bi.MoveKinematic(k.id, this.rv3, this.quat, Math.max(dt, 1 / 120)); }
  /** Put a moved box somewhere at once (doors that are open or shut, nothing in between to push). */
  setKinematic(k, pos, quat) { if (!k?.alive) return; const J = Jolt; this.rv3.Set(pos.x, pos.y, pos.z); this.quat.Set(quat.x, quat.y, quat.z, quat.w); this.bi.SetPositionAndRotation(k.id, this.rv3, this.quat, J.EActivation_Activate); this.v3.Set(0, 0, 0); this.bi.SetLinearAndAngularVelocity(k.id, this.v3, this.v3); }
  removeKinematic(k) { if (!k?.alive) return; k.alive = false; this.bi.RemoveBody(k.id); this.bi.DestroyBody(k.id); }

  // The player's body: a capsule that slides along walls, climbs steps and stands on moving things.
  addCharacter({ radius = 0.3, height = 1.7, pos }) {
    const J = Jolt, half = Math.max(0.05, height / 2 - radius);
    this.v3.Set(0, half + radius, 0);
    const shapeS = new J.RotatedTranslatedShapeSettings(this.v3, J.Quat.prototype.sIdentity(), new J.CapsuleShapeSettings(half, radius));
    const shape = shapeS.Create().Get();
    const st = new J.CharacterVirtualSettings();
    st.mMass = 70; st.mMaxSlopeAngle = 50 * Math.PI / 180; st.mMaxStrength = 120; st.mShape = shape; st.mCharacterPadding = 0.02; st.mPenetrationRecoverySpeed = 1; st.mPredictiveContactDistance = 0.1;
    st.mBackFaceMode = J.EBackFaceMode_CollideWithBackFaces; st.mSupportingVolume = new J.Plane(J.Vec3.prototype.sAxisY(), -radius);
    this.rv3.Set(pos.x, pos.y, pos.z);
    const ch = new J.CharacterVirtual(st, this.rv3, J.Quat.prototype.sIdentity(), this.sys); J.destroy(st);
    const upd = new J.ExtendedUpdateSettings();
    const c = { ch, upd, radius, height, pos: new THREE.Vector3(pos.x, pos.y, pos.z), vel: new THREE.Vector3(), grounded: false, groundY: 0, alive: true };
    this.chars.push(c); return c;
  }
  // wish: desired horizontal velocity (already smoothed by the caller). Returns nothing; read c.pos, c.vel, c.grounded.
  moveCharacter(c, dt, wish, jumpSpeed = 0) {
    const J = Jolt, ch = c.ch;
    ch.UpdateGroundVelocity();
    const lv = ch.GetLinearVelocity(); const curVy = lv.GetY();
    const gv = ch.GetGroundVelocity(); const gvx = gv.GetX(), gvy = gv.GetY(), gvz = gv.GetZ();
    const onGround = ch.GetGroundState() === J.EGroundState_OnGround;
    let vy;
    if (onGround && (curVy - gvy) < 0.1) { vy = gvy; if (jumpSpeed > 0) vy += jumpSpeed; } else vy = curVy;
    vy += this.gravity.GetY() * dt;
    this.v3.Set(wish.x + (onGround ? gvx : 0), vy, wish.z + (onGround ? gvz : 0)); ch.SetLinearVelocity(this.v3);
    ch.ExtendedUpdate(dt, this.gravity, c.upd, this.bpMoving, this.olMoving, this.bodyAll, this.shapeAll, this.jolt.GetTempAllocator());
    const p = ch.GetPosition(); c.pos.set(p.GetX(), p.GetY(), p.GetZ());
    const v = ch.GetLinearVelocity(); c.vel.set(v.GetX(), v.GetY(), v.GetZ());
    c.grounded = ch.GetGroundState() === J.EGroundState_OnGround;
  }
  teleportCharacter(c, pos) { this.rv3.Set(pos.x, pos.y, pos.z); c.ch.SetPosition(this.rv3); this.v3.Set(0, 0, 0); c.ch.SetLinearVelocity(this.v3); c.pos.copy(pos); c.vel.set(0, 0, 0); }

  // Ray from a to b. opts.staticOnly ignores loose things. Returns { fraction, point, dist } or null.
  raycast(a, b, { staticOnly = false } = {}) {
    const J = Jolt, r = this.ray;
    r.mOrigin.Set(a.x, a.y, a.z); r.mDirection.Set(b.x - a.x, b.y - a.y, b.z - a.z);
    this.rayHit.Reset();
    this.sys.GetNarrowPhaseQuery().CastRay(r, this.raySettings, this.rayHit, this.bpAll, staticOnly ? this.olStaticRay : this.olAll, this.bodyAll, this.shapeAll);
    if (!this.rayHit.HadHit()) return null;
    const f = this.rayHit.mHit.mFraction, len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    return { fraction: f, dist: f * len, point: new THREE.Vector3(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f) };
  }
  groundY(x, z, from = 40, to = -20) { const h = this.raycast({ x, y: from, z }, { x, y: to, z }, { staticOnly: true }); return h ? h.point.y : null; }
  clearLine(a, b) { return !this.raycast(a, b, { staticOnly: true }); }

  step(dt) {
    this.jolt.Step(dt, 1);
    for (const h of this.bodies) {
      if (!this.bi.IsActive(h.id)) continue;
      const p = this.bi.GetPosition(h.id), q = this.bi.GetRotation(h.id);
      h.mesh.quaternion.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW());
      h.mesh.position.set(p.GetX(), p.GetY(), p.GetZ());
      if (h.offsetY) h.mesh.position.add(_v.set(0, -h.offsetY, 0).applyQuaternion(h.mesh.quaternion));
      if (h.mesh.position.y < -40) { h.fell = true; }
    }
  }

  /** Empty the world between districts. The player's body stays. */
  reset() {
    for (const h of [...this.bodies]) this.remove(h);
    for (const k of [...this.kin]) this.removeKinematic(k); this.kin = [];
    for (const b of this.statics) { const id = b.GetID(); this.bi.RemoveBody(id); this.bi.DestroyBody(id); } this.statics = [];
  }

  dispose() {
    const J = Jolt;
    for (const c of this.chars) J.destroy(c.ch);
    this.chars = []; this.bodies = []; this.kin = []; this.statics = [];
    J.destroy(this.jolt);
  }
}
const _v = new THREE.Vector3();
