// Navigation with Recast: a nav mesh built from the district's solid boxes, path queries, and a Detour crowd
// that moves everyone who walks (market folk, companions, pursuers) round each other and round the player.
import * as THREE from 'three';
import { init as initRecast, Crowd, NavMeshQuery } from '@recast-navigation/core';
import { generateSoloNavMesh } from '@recast-navigation/generators';

let ready = false;
export async function loadRecast() { if (!ready) { await initRecast(); ready = true; } }

export class Nav {
  constructor() { this.mesh = null; this.query = null; this.crowd = null; this.ok = false; }

  // boxes: [{ size, pos, quat }] as given to the physics. Every face is fed in; Recast keeps what can be walked on.
  build(boxes, { cs = 0.2, ch = 0.15, radius = 0.35, height = 1.8, climb = 0.4, slope = 48, maxAgents = 96 } = {}) {
    // the map is made of surfaces, so the inside of a thick wall or of a block of houses would be a room with a floor, and whoever catches up with her could land in it: shelves too low to stand between fill it
    const shelf = b => Math.min(b.size[0], b.size[2]) > 0.8 && b.size[1] > height - 0.3 && (!b.quat || Math.abs(b.quat.x) + Math.abs(b.quat.z) < 0.01) ? Math.ceil(b.size[1] / (height - 0.3)) - 1 : 0, extra = boxes.reduce((a, b) => a + shelf(b), 0);
    const n = boxes.length, positions = new Float32Array(n * 24 + extra * 12), indices = new Uint32Array(n * 36 + extra * 6), v = new THREE.Vector3(), q = new THREE.Quaternion(); let sv = n * 8, si = n * 36;
    const corner = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    const faces = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3];
    boxes.forEach((b, i) => {
      if (b.quat) q.copy(b.quat); else q.identity();
      corner.forEach((c, j) => { v.set(c[0] * b.size[0] / 2, c[1] * b.size[1] / 2, c[2] * b.size[2] / 2).applyQuaternion(q); positions.set([v.x + b.pos[0], v.y + b.pos[1], v.z + b.pos[2]], i * 24 + j * 3); });
      for (let k = 0; k < 36; k++) indices[i * 36 + k] = i * 8 + faces[k];
      for (let k = 1, m = shelf(b); k <= m; k++) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * b.size[0] / 2, b.size[1] * (k / (m + 1) - 0.5), z * b.size[2] / 2).applyQuaternion(q); positions.set([v.x + b.pos[0], v.y + b.pos[1], v.z + b.pos[2]], sv++ * 3); } for (const j of [0, 1, 2, 0, 2, 3]) indices[si++] = sv - 4 + j; }
    });
    const cfg = { cs, ch, walkableSlopeAngle: slope, walkableHeight: Math.ceil(height / ch), walkableClimb: Math.floor(climb / ch), walkableRadius: Math.ceil(radius / cs),
      maxEdgeLen: 60, maxSimplificationError: 1.2, minRegionArea: 12, mergeRegionArea: 30, maxVertsPerPoly: 6, detailSampleDist: 6, detailSampleMaxError: 1 };
    let res = generateSoloNavMesh(positions, indices, cfg);
    if (!res.success) { console.warn('nav mesh: retrying coarser,', res.error); res = generateSoloNavMesh(positions, indices, { ...cfg, cs: 0.3, walkableRadius: 2 }); }
    if (!res.success) { console.error('nav mesh failed', res.error); return false; }
    this.mesh = res.navMesh; this.query = new NavMeshQuery(this.mesh); this.query.defaultQueryHalfExtents = { x: 2, y: 3, z: 2 };
    this.crowd = new Crowd(this.mesh, { maxAgents, maxAgentRadius: 0.8 }); this.ok = true; return true;
  }

  closest(p, half) { if (!this.ok) return null; const r = this.query.findClosestPoint(p, half ? { halfExtents: half } : undefined); return r.success && r.polyRef ? r.point : null; }
  path(a, b) { if (!this.ok) return [a, b]; const r = this.query.computePath(a, b); return r.success && r.path.length ? r.path : null; }
  pathLength(a, b) { const p = this.path(a, b); if (!p) return Infinity; let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z); return d; }
  randomAround(p, r) { if (!this.ok) return null; const s = this.query.findRandomPointAroundCircle(p, r); return s.success ? s.randomPoint : null; }
  random() { if (!this.ok) return null; const s = this.query.findRandomPoint(); return s.success ? s.randomPoint : null; }

  addAgent(p, { radius = 0.32, height = 1.75, speed = 1.6, accel = 9, separation = 1.2, quality = 2, flags = null } = {}) {
    if (!this.ok) return null;
    const at = this.closest(p) ?? p;
    return this.crowd.addAgent(at, { radius, height, maxSpeed: speed, maxAcceleration: accel, collisionQueryRange: radius * 8, pathOptimizationRange: radius * 30, separationWeight: separation, obstacleAvoidanceType: quality, ...(flags == null ? {} : { updateFlags: flags }) });
  }
  removeAgent(a) { if (a && this.crowd) try { this.crowd.removeAgent(a); } catch (e) { /* already gone */ } }
  update(dt) { if (this.crowd) this.crowd.update(dt); }
  dispose() { try { this.crowd?.destroy(); this.query?.destroy?.(); this.mesh?.destroy(); } catch (e) { /* ignore */ } this.crowd = this.query = this.mesh = null; this.ok = false; }
}
