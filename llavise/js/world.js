// A district is described by placing parts (houses, arches, stalls, trees...). This file turns that description into
// a world: static meshes merged per material, one physics body for the solid parts, a nav mesh, lamps, doors,
// loose things, pickups and named places.
import { Lote } from './lote.js';
import { Llano } from './llano.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q, clamp, damp, rng } from './core.js';

const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);
import { Tacto, touchables } from './solido.js';
import { plainOf, moved } from './fino.js';
import { aligera, gastada } from './objetos.js';
import { gasta } from './cantos.js';
import { colours, oneSided } from './juntos.js';
import { cierra, remata } from './districts/bordes.js';
const LIVE = typeof location !== 'undefined' && /[?&]solid=live/.test(location.search);   // tools/solid.mjs asks for the boxes to be worked out again
const CELL = 36, NEAR = /[?&]near=(\d+)/.exec(location.search)?.[1], DARK = /[?&]dark=(\d+)/.exec(location.search)?.[1];   // near=0: only the plain shapes, near=999: only the fine ones (tests)
const RAYS = /[?&]rays=1/.test(location.search);   // the merged meshes stay in memory, for a test that casts rays on them
/** With rays=1 the checks can say which line of a district laid a thing down. */
const whence = () => { if (!RAYS) return undefined; Error.stackTraceLimit = 40; return (new Error().stack.match(/(?:districts|chapters)\/[\w.]+:\d+/g) ?? []).find(l => !/lib\.js|real\.js/.test(l)) ?? ''; };

export class World {
  constructor(eng) {
    Object.assign(this, { eng, gfx: eng.gfx, phys: eng.phys, nav: eng.nav, fx: eng.fx, M: eng.M, K: eng.K, U: eng.U, P: eng.P });
    this.buckets = new Map(); this.cut = []; this.boxes = []; this.navBoxes = []; this.tacto = LIVE ? new Tacto() : null; this.nParts = 0; this.who = []; this.lamps = []; this.copas = []; this.topes = []; this.shafts = []; this.points = {}; this.zones = {}; this.doors = {}; this.loose = []; this.pickups = []; this.interactables = [];
    this.steps = []; this.swingers = []; this.spinners = []; this.folkAreas = []; this.waters = []; this.bordes = []; this.rand = rng(11); this.t = 0; this.bounds = new THREE.Box3(); this.done = false; this.pendingY = [];
    this.root = new THREE.Group(); this.gfx.world.add(this.root);
  }

  // ---------- building ----------
  mood(name, over) { this.gfx.setMood(name, over); this.moodName = name; this.daylight(); }
  /** By day the lamps are out (their glass is glass, no halo hangs round them) and the sun comes through the leaves, which at night it cannot. */
  daylight() {
    const day = this.gfx.mood.keyI > 2, g = this.M.vidrio; if (!g) return;
    const was = g.userData.lit ??= { color: g.color.getHex(), k: g.emissiveIntensity }; g.color.setHex(day ? 0x9fa8a4 : was.color); g.emissiveIntensity = day ? 0 : was.k;
    if (this.gfx.glow) this.gfx.glow.visible = !day; if (this.gfx.pools) this.gfx.pools.visible = !day;
    for (const m of this.leaves ?? []) { if (day && !m.emissiveMap) { m.emissiveMap = m.map; m.needsUpdate = true; } m.emissive.setHex(day ? 0x8f9a44 : 0); }
  }

  /** Place a part built by K, U or P. Returns a handle: anchor(name) -> world Vector3, dyn(name) -> the live moving child, lights, group. */
  add(part, x = 0, z = 0, rotDeg = 0, y = 0) {
    if (!part) return null;
    const rot = rotDeg * Math.PI / 180, M4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromAxisAngle(UP, rot).clone(), _s);
    part.updateMatrixWorld(true);
    const holder = new THREE.Group(); holder.applyMatrix4(M4); const live = {};
    const dynRoots = [];
    part.traverse(o => { if (o !== part && (o.userData.dynamic || o.isInstancedMesh || o.isPoints || o.isLine || o.isSprite || o.isLight || (o.isMesh && Array.isArray(o.material)))) { let p = o.parent, inside = false; while (p && p !== part) { if (dynRoots.includes(p)) { inside = true; break; } p = p.parent; } if (!inside) dynRoots.push(o); } });
    const isUnder = (o) => { let p = o; while (p && p !== part) { if (dynRoots.includes(p)) return true; p = p.parent; } return false; };
    const cell = Math.floor(x / CELL) + ':' + Math.floor(z / CELL), touch = this.tacto?.part(part.name, M4); this.nParts++;
    /** One static mesh into the bucket of its material: step 0 drawn from near and from far, 1 only from near, 2 only from far and in the shadows. */
    const lay = (o, W, step, mid = null) => {
      const mat = o.material; if (!o.isMesh || !o.geometry?.attributes?.position || !mat || o.visible === false) return;
      const M = _m.multiplyMatrices(M4, W), q = o.geometry.attributes.normal && moved(o.geometry, M); if (touch && step < 2 && q) this.tacto.mesh(touch, o.geometry, mat, W);
      let g = q || (o.geometry.index && !o.geometry.attributes.normal ? o.geometry.toNonIndexed() : o.geometry.clone());   // shared corners are kept (less to store and to shade); a part with no normals is still faceted as before
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (colours(mat) && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
      if (!colours(mat) && g.attributes.color) g.deleteAttribute('color');
      if (g.attributes.color && g.attributes.color.itemSize !== 3) { const c = g.attributes.color, a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      g.morphAttributes = {}; g.clearGroups();
      if (!q) { if (touch && step < 2) this.tacto.mesh(touch, g, mat, W); g.applyMatrix4(_m.multiplyMatrices(M4, W)); }
      const key = mat.uuid + '|' + cell; let b = this.buckets.get(key); if (!b) this.buckets.set(key, b = { mat, geos: [[], [], []], shadow: o.userData.noShadow !== true });
      g.mid = mid; b.geos[step].push(g); if (RAYS && step < 2) this.who.push({ n: this.nParts, name: part.name || '?', mat: mat.name, g, glass: mat.transparent, line: whence() }); return g;
    };
    const twice = []; part.traverse(o => { const t = plainOf.get(o); if (t && !isUnder(o) && !twice.some(x => x.t.made.has(o))) twice.push({ o, t, mid: middle(o, M4) }); });   // parts with a fine and a plain version (js/fino.js, twofold)
    part.traverse(o => { if (o.isMesh && !isUnder(o)) { const w = twice.find(x => x.t.made.has(o)); lay(o, o.matrixWorld, w ? 1 : 0, w?.mid); } });
    const hangs = part.name === 'farol' && dynRoots.length === 1 && dynRoots[0].name === 'lantern' ? dynRoots[0] : null;   // a street lantern swings by itself only where one stands; from far it is one more thing of the block, and that is three draws less for each
    for (const { o, t, mid } of twice) { const q = t.make(); if (!q) continue; q.position.set(0, 0, 0); q.quaternion.identity(); q.scale.setScalar(1); q.updateMatrixWorld(true); const go = n => { if (n !== q && !(hangs && n.isMesh && n.parent.name === 'lantern') && !(hangs && n.name === 'lantern') && (n.userData.dynamic || n.isInstancedMesh || n.isPoints || n.isLine || n.isSprite || n.isLight || Array.isArray(n.material))) return; if (n.isMesh) { const g = lay(n, _m2.multiplyMatrices(o.matrixWorld, n.matrixWorld), 2, mid); if (g && hangs && n.parent.name === 'lantern') g.twin = hangs; } n.children.forEach(go); }; go(q); }
    for (const o of dynRoots) { const mw = o.matrixWorld.clone(); if (touch && !o.userData.moves && !/leaf|door|panel|lantern|bell|wheel|hoja|agua/i.test(o.name)) o.traverse(n => { if (n.isMesh && !n.isInstancedMesh && n.geometry?.attributes?.position && !Array.isArray(n.material)) this.tacto.mesh(touch, n.geometry, n.material, n.matrixWorld); }); o.removeFromParent();
      if (o.userData.collider && /^tape/.test(o.name)) { const c = o.userData.collider; this.addBox(c.size, _v.set(...c.pos).applyMatrix4(mw).applyMatrix4(M4).toArray(), rot + (c.rotY || 0), undefined, true); }   // police tape does stop you
      mw.decompose(o.position, o.quaternion, o.scale); holder.add(o); if (o.name) live[o.name] = o; o.traverse(n => { if (n.isMesh) { n.castShadow = !n.material?.transparent && !n.material?.emissiveIntensity; n.receiveShadow = true; } }); }
    if (hangs && (Q.detail ?? 1) <= 3) hangs.traverse(n => { n.castShadow = false; });   // its shape in the block throws the shadow
    if (holder.children.length) this.root.add(holder);
    const ud = part.userData || {};
    for (const c of ud.colliders || []) { const b = this.addBox(c.size, _v.set(...c.pos).applyMatrix4(M4).toArray(), rot + (c.rotY || 0), c.rot, c.nav !== false); b.name = part.name || '?'; b.line = whence(); if (c.only === 'nav') this.boxes.pop(); }   // only 'nav': people walk round it, though one can climb it
    const lights = [];
    for (const l of ud.lights || []) { const lamp = { pos: new THREE.Vector3(...l.pos).applyMatrix4(M4), color: l.color ?? 0xffb45e, intensity: l.intensity ?? 1, range: l.range ?? 9 }; if (l.glow) lamp.glow = new THREE.Vector3(...l.glow).applyMatrix4(M4); this.lamps.push(lamp); lights.push(lamp); }
    const anchors = {}; for (const k in ud.anchors || {}) anchors[k] = new THREE.Vector3(...ud.anchors[k]).applyMatrix4(M4);
    if (ud.copa && anchors.crown) { const c = anchors.crown, e = M4.elements, k = Math.hypot(e[0], e[1], e[2]); this.copas.push({ x: c.x, y: c.y, z: c.z, r: ud.copa[0] * k, h: ud.copa[1] * k }); }
    if (ud.pool) { const c = anchors.pool ?? new THREE.Vector3(x, y + (ud.pool.y ?? 0), z), swap = Math.abs(Math.sin(rot)) > 0.7, w = swap ? ud.pool.d : ud.pool.w, d = swap ? ud.pool.w : ud.pool.d; const wy = y + (ud.pool.y ?? c.y - y); this.water(c.x - w / 2, c.z - d / 2, c.x + w / 2, c.z + d / 2, wy, { reflect: w * d > 60, round: !!ud.pool.round }); }
    for (const k in anchors) if (/^(shaft|grate)\d*$/.test(k) && part.name !== 'furgon') this.shaft([anchors[k].x, anchors[k].y, anchors[k].z]);
    this.bounds.expandByPoint(_v.set(x, y, z));
    return { anchors, anchor: (n) => anchors[n]?.clone() ?? null, dyn: (n) => live[n] ?? null, live, lights, holder, matrix: M4, x, y, z, rot, part };
  }

  addBox(size, pos, rotY = 0, rot = null, nav = true) {
    const quat = rot ? new THREE.Quaternion().setFromEuler(_e.set(rot[0], rot[1] + rotY, rot[2], 'YXZ')) : new THREE.Quaternion().setFromAxisAngle(UP, rotY);
    const b = { size: [Math.abs(size[0]), Math.abs(size[1]), Math.abs(size[2])], pos: [...pos], quat }; this.boxes.push(b); if (nav) this.navBoxes.push(b); return b;
  }
  /** An invisible wall or floor. */
  blocker(size, pos, rotDeg = 0, { nav = true } = {}) { const b = this.addBox(size, pos, rotDeg * Math.PI / 180, null, nav); b.name = 'blocker'; b.line = whence(); b.ciego = true; return b; }

  /** A textured box with UVs in metres: quick massing for anything the kits do not have. mat is a name in M. */
  box(mat, size, pos, rotDeg = 0, { collide = true, tilt = null, nav = true, shadow = true, edge = true, rota = 0 } = {}) {
    const g = boxGeo(size[0], size[1], size[2]); const q = tilt ? new THREE.Quaternion().setFromEuler(_e.set(tilt[0], rotDeg * Math.PI / 180, tilt[1], 'YXZ')) : new THREE.Quaternion().setFromAxisAngle(UP, rotDeg * Math.PI / 180);
    g.applyMatrix4(_m.compose(new THREE.Vector3(...pos), q, _s));
    const m = typeof mat === 'string' ? this.M[mat] : mat, key = m.uuid + '|' + Math.floor(pos[0] / CELL) + ':' + Math.floor(pos[2] / CELL);
    if (!collide && this.tacto) this.tacto.mesh(this.tacto.part('box:' + m.name, new THREE.Matrix4()), g, m, null);
    let b = this.buckets.get(key); if (!b) this.buckets.set(key, b = { mat: m, geos: [[], [], []], shadow }); if (RAYS) this.who.push({ n: ++this.nParts, name: 'box:' + m.name, mat: m.name, g, glass: m.transparent, line: whence() }); const near = edge && gastada(m.name, size, pos); if (near) { near.applyMatrix4(_m); near.mid = g.mid = [pos[0], pos[2]]; b.geos[1].push(near); b.geos[2].push(g); } else b.geos[0].push(g);   // from near its edges are worn
    if (edge && !m.transparent) this.cut.push({ g, near, b, size: size.map(Math.abs), pos: [...pos], quat: q, name: m.name, rota });   // and in finalize() those within reach are cut better (js/cantos.js)
    if (collide) { const bx = { size: [...size], pos: [...pos], quat: q, name: 'box:' + m.name, line: whence() }; this.boxes.push(bx); if (nav) this.navBoxes.push(bx); }
    this.bounds.expandByPoint(_v.set(...pos));
  }
  /** Paving between two corners, top at y. */
  ground(mat, x0, z0, x1, z1, y = 0, opts = {}) { const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); this.box(mat, [w, 0.5, d], [(x0 + x1) / 2, y - 0.25, (z0 + z1) / 2], 0, { edge: false, ...opts }); }
  /** A slope the player and everyone else can walk: from (x, z) at height y rising `rise` over `len` in the direction rotDeg. */
  ramp(mat, w, len, rise, x, z, rotDeg = 0, y = 0) {
    const ang = Math.atan2(rise, len), L = Math.hypot(len, rise), r = rotDeg * Math.PI / 180;
    const cx = x - Math.sin(r) * len / 2, cz = z - Math.cos(r) * len / 2;
    this.box(mat, [w, 0.3, L], [cx, y + rise / 2 - 0.15 * Math.cos(ang), cz], rotDeg, { tilt: [ang, 0] });
  }
  /** A block that only the camera minds: beams of a low ceiling, the spring of a vault. Nobody touches it and it is not drawn. */
  tope(x0, y0, z0, x1, y1, z1) { this.topes.push([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]); }
  water(x0, z0, x1, z1, y, opts = {}) { const m = this.gfx.addWater(x0, z0, x1, z1, y, opts); this.waters.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y, mesh: m }); return m; }
  lamp(pos, { color = 0xffb45e, intensity = 1, range = 9, glow, halo = true } = {}) { const l = { pos: new THREE.Vector3(...pos), color, intensity, range }; if (glow) l.glow = new THREE.Vector3(...glow); if (!halo) l.shaft = true;   /* halo false: light that comes from no lantern in sight */   /* glow: where its glass is, when the light itself has to stand higher */ this.lamps.push(l); return l; }
  shaft(pos, { r = 1.3, h = null, color = 0x9db8ff } = {}) { this.shafts.push({ pos: new THREE.Vector3(...pos), r, h, color }); }
  /** A named place. y is found from the ground when left out. */
  point(name, x, z, y = null, yaw = 0) { const p = new THREE.Vector3(x, y ?? 0, z); p.yaw = yaw * Math.PI / 180; this.points[name] = p; if (y == null) this.pendingY.push(p); return p; }
  zone(name, x0, z0, x1, z1) { this.zones[name] = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) }; }
  inZone(name, p) { const z = this.zones[name]; return !!z && p.x >= z.x0 && p.x <= z.x1 && p.z >= z.z0 && p.z <= z.z1; }
  /** Wandering people in a rectangle. */
  folk(n, x0, z0, x1, z1, opts = {}) { this.folkAreas.push({ n: Math.max(1, Math.round(n * Q.crowd)), x0, z0, x1, z1, ...opts }); }

  /** A thing physics can knock about (a part with userData.body). */
  dyn(part, x, z, rotDeg = 0, y = null, opts = {}) { this.loose.push({ part, x, z, rot: rotDeg * Math.PI / 180, y, opts }); return part; }

  /** A door or gate with moving leaves ('leaf', or 'leafL' and 'leafR'). opts: locked, pins, kind, label, swing (radians). */
  door(id, part, x, z, rotDeg = 0, opts = {}) {
    const h = this.add(part, x, z, rotDeg, opts.y ?? 0); const leaves = ['leaf', 'leafL', 'leafR', 'panel'].map(n => h.dyn(n)).filter(Boolean);
    const d = { id, h, leaves, open: 0, target: opts.open ? 1 : 0, locked: !!opts.locked, opts, swing: opts.swing ?? 1.75, base: leaves.map(l => l.name === 'panel' ? l.position.y : l.rotation.y), kin: null, box: null, pos: new THREE.Vector3(x, opts.y ?? 0, z) };
    if (leaves.length) { const bb = new THREE.Box3(); h.holder.updateMatrixWorld(true); for (const l of leaves) bb.expandByObject(l); const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); d.box = { size: [Math.max(sz.x, 0.25), sz.y, Math.max(sz.z, 0.25)], c }; }
    d.lock = h.anchor('lock') ?? d.pos.clone().setY((opts.y ?? 0) + 1.1);
    this.doors[id] = d; return d;
  }
  /** Something to pick up by walking into it: kind 'orange' | 'duende' | 'tile' | 'key' | 'oil'. */
  pickup(kind, x, z, y = null, opts = {}) { const p = { kind, pos: new THREE.Vector3(x, y ?? 0, z), opts, taken: false, mesh: null, id: opts.id ?? `${kind}:${Math.round(x * 2)}:${Math.round(z * 2)}` }; if (y == null) this.pendingY.push(p.pos); this.pickups.push(p); return p; }
  /** Something to use with the interact key. use() may be async. */
  interact(id, pos, { label = 'Look', r = 2, use = null, enabled = true, icon = 'hand', y = 1.2 } = {}) { const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos.clone(); const it = { id, pos: p, label, r, use, enabled, icon, y }; this.interactables.push(it); return it; }
  it(id) { return this.interactables.find(i => i.id === id); }
  sign(text, x, y, z, rotDeg = 0, opts = {}) { const p = this.P.placa?.({ text, ...opts }); if (p) this.add(p, x, z, rotDeg, y); }

  // ---------- finishing ----------
  /** The boxes that the parts did not bring (js/solido.js), worked out beforehand by tools/solid.mjs: assets/solid/<district>_<variant>.json, and .fino.json for the finer models of high and ultra. */
  async solids(id, variant) {
    const flat = Q.level === 'low' && !LIVE && !RAYS && !/[?&]lote=/.test(location.search) ? Llano.load(id + (variant ? '_' + variant : '')) : null; await Promise.all([this.bodies(id, variant), this.gfx.light?.luz.trae(id, variant)]); this.llano = await flat;   // js/llano.js: what a phone draws of the place
    if (this.llano) { this.lejos = await import('./aleja.js'); await this.lejos.listo(); }
  }
  async bodies(id, variant) {
    if (LIVE || /[?&]solid=0/.test(location.search)) return; try { const r = await fetch(`assets/solid/${id}${variant ? '_' + variant : ''}${(Q.detail ?? 1) > 1 ? '.fino' : ''}.json`); if (!r.ok) return; const J = await r.json(); this.touch = J.boxes.map(([w, h, d, x, y, z, yaw, nav]) => ({ size: [w, h, d], pos: [x, y, z], quat: new THREE.Quaternion().setFromAxisAngle(UP, yaw), nav: !!nav })); this.touchFor = J.parts; this.cerrado = J.bordes ?? []; } catch (e) { console.warn('solids', e); }
  }
  finalize() {
    if (LIVE) { this.nav.build(this.navBoxes, { maxAgents: 140, ...this.navOpts }); cierra(this); } else remata(this);   // the edges of the paving with no front (js/districts/bordes.js): looked for by tools/solid.mjs, which needs the paths, and kept in the same file
    // merged static meshes. A cell's corners go into one pool on the graphics card, and each material draws its own stretch of it;
    // the solid, one-sided materials of a cell then cast their shadow in ONE draw (a stand-in that owns no memory of its own).
    const pools = new Map(); this.worn = gasta(this.cut); this.cut = [];   // js/cantos.js
    this.leaves = new Set(); for (const b of this.buckets.values()) if (/^hojas?$/.test(b.mat.name)) this.leaves.add(b.mat);
    globalThis.__saca?.(this);   // tools/llano/saca.mjs
    if (this.llano && (this.keepShapes || !this.llano.take(this))) this.llano = null;
    for (const [key, b] of this.buckets) { const pk = key.slice(key.indexOf('|') + 1) + (colours(b.mat) ? '|c' : ''); (pools.get(pk) ?? pools.set(pk, []).get(pk)).push(b); }
    for (const [k, list] of pools) if (!k.endsWith('|c')) halve([...list, ...(pools.get(k + '|c') ?? [])]); else if (!pools.has(k.slice(0, -2))) halve(list);
    this.lote = /[?&]lote=0/.test(location.search) ? null : new Lote(this.root, this.gfx.renderer); const cells = new Map(); for (const [k, list] of pools) { const c = k.replace('|c', ''); this.buildPool(list, cells.get(c) ?? cells.set(c, new Map()).get(c)); }
    this.buckets.clear();
    this.phys.addStatic(this.boxes); if (this.touch?.length) { this.phys.addStatic(this.touch); for (const b of this.touch) if (b.nav) this.navBoxes.push(b); }
    this.nav.build(this.navBoxes, { maxAgents: 140, ...this.navOpts });
    if (this.tacto) { const D = Object.values(this.doors); this.missing = touchables(this.tacto.missing(this.boxes, this.phys), this.nav).filter(b => !D.some(d => Math.abs(d.pos.y - b.pos[1]) < 2 && Math.hypot(d.pos.x - b.pos[0], d.pos.z - b.pos[2]) < 0.6));   /* a doorway stays free: the leaf brings its own box and takes it away when it opens */ this.tacto = null; }
    for (const p of this.pendingY) { const gy = this.phys.groundY(p.x, p.z, 60, -30); if (gy != null) p.y = gy; }
    // doors: a moved box follows each one
    for (const id in this.doors) { const d = this.doors[id]; if (d.box) d.kin = this.phys.addKinematic(d.box.size, d.box.c, _q.identity()); d.open = d.target; this.poseDoor(d, 1); }
    // loose things
    for (const l of this.loose) this.spawnLoose(l);
    // lamps, pools of light, shafts
    // The pool lies on the floor, not on the table or the pillar that holds the lamp, and stops where that floor stops: a flat disc of light in the air is seen from the side.
    const ring = (l, gy, d, drop = 0.1) => { const out = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, y = this.phys.groundY(l.pos.x + d * Math.sin(a), l.pos.z + d * Math.cos(a), gy + 0.4, gy - 14); if (y === null || y < gy - drop) out.push(y); } return out; }, step = (low, gy) => low.every(y => y !== null && y > gy - 0.3);      // step: the floor only goes down as a kerb or a doorstep does
    const reach = (l, gy) => { l.reach = 0.001; for (const d of [0.9, 1.5, 2.3, 3.2, 4.4, 5.8]) { const low = ring(l, gy, d); if (low.length > 1 || !step(low, gy)) break; l.reach = d; } if (l.reach === 5.8) l.reach = null; };
    for (const l of this.lamps) {
      let gy = this.phys.groundY(l.pos.x, l.pos.z, l.pos.y - 0.2, l.pos.y - 14); if (gy === null) { l.ground = l.pos.y - 3; l.reach = 0.001; continue; }
      for (let k = 0; k < 3; k++) { const low = ring(l, gy, 0.9, 0.3); if (low.length < 5) break; const y = low.filter(v => v !== null).sort((a, b) => b - a)[0]; if (y === undefined) break; gy = y; }
      // on a doorstep or a base the pool goes down to the floor round it; on stairs, where that never ends, it stays on its own step
      let y = gy, k = 0; for (; k < 3; k++) { const low = ring(l, y, 0.9); if (low.length < 2 || !step(low, y)) break; y = Math.max(...low); }
      l.ground = gy = k < 3 ? y : gy; reach(l, gy); if (k === 3) { l.reach = 0.001; for (const d of [0.9, 1.5]) { if (ring(l, gy, d, 0.3).length) break; l.reach = d; } }
      // over a strip of paving a little higher than the ground under the lamp, and no higher than that: whatever lies below the pool, soles too, is painted with its light
      l.over = 0; for (const d of [0, 0.5, 0.9, 1.5, 2.3, 3.2]) { if (l.reach !== null && d > l.reach) break; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, y = this.phys.groundY(l.pos.x + d * Math.sin(a), l.pos.z + d * Math.cos(a), gy + 0.05, gy - 0.05); if (y !== null && y - gy < 0.048) l.over = Math.max(l.over, y - gy); } }
    }
    this.gfx.setLamps(this.lamps);
    for (const s of this.shafts) { const gy = this.phys.groundY(s.pos.x, s.pos.z, s.pos.y - 0.5, s.pos.y - 60) ?? 0; s.h = s.h ?? (s.pos.y - gy); const l = { pos: new THREE.Vector3(s.pos.x, gy + 2.2, s.pos.z), color: s.color, intensity: 0.7, range: 7, ground: gy, shaft: true }; reach(l, gy); this.lamps.push(l); }
    if (this.shafts.length) { this.gfx.setShafts(this.shafts); this.gfx.setLamps(this.lamps); }
    for (const p of this.pickups) this.makePickup(p);
    this.root.traverse(o => { if (o.userData.dynamic && /lantern|bell/.test(o.name)) o.userData.rigido = true, this.swingers.push({ o, ph: this.rand() * 6, amp: 0.05 + this.rand() * 0.05, kick: 0 }); if (o.userData.dynamic && /wheel/.test(o.name)) this.spinners.push(o); });
    this.lejos?.aleja(this.gfx.world); if (this.llano && this.lote.cards) this.llano.plan(this.lote.cards); this.lote?.close(this.gfx.world); this.llano?.close(this); this.gfx.lote = this.lote;   // now that everything is in its place
    this.daylight(); this.stepDetail(true); this.gfx.inMirror = on => { for (const s of this.steps) if (s.near) this.drawStep(s, on ? 0 : s.near); }; this.done = true;
  }

  buildPool(list, all) {
    const casts = b => b.shadow && !b.mat.transparent && !(b.mat.emissiveIntensity > 1.5);
    const solid = b => casts(b) && oneSided(b.mat) && !b.mat.alphaTest && !b.mat.displacementMap && !b.mat.alphaMap && b.mat.visible !== false;
    list.sort((a, b) => solid(b) - solid(a));
    const col = !!colours(list[0].mat), ronda = this.lote && !this.lote.both && (Q.detail ?? 1) > 2 && !/[?&]corros=0/.test(location.search); if (ronda) junta(list); const r = mergePool(list.flatMap(b => [b.geos[1], b.geos[0], b.geos[2]]), col, list.map(solid));   // each material: what is seen only from near, always, only from far
    if (!r) {   // a part with odd attributes: as it always was, one mesh to a material, corners not shared
      for (const b of list) { b.geos = b.geos[0].concat(b.geos[1]); let g; try { g = mergeGeometries(b.geos.map(x => x.index ? x.toNonIndexed() : x), false); } catch (e) { g = null; }
        if (!g) { console.warn('could not merge', b.mat.name, b.geos.length); continue; }
        for (const x of b.geos) x.dispose(); b.geos.length = 0;
        const m = new THREE.Mesh(g, b.mat); m.castShadow = casts(b); m.receiveShadow = true; m.matrixAutoUpdate = false; this.root.add(m); }
      return;
    }
    const A = { position: new THREE.BufferAttribute(r.P, 3), normal: new THREE.BufferAttribute(r.N, 3), uv: new THREE.BufferAttribute(r.U, 2) }, I = new THREE.BufferAttribute(r.I, 1); if (r.C) A.color = new THREE.BufferAttribute(r.C, 3);
    const step = list.some(b => b.geos[2].length) ? { near: 3, cast: true, box: r.boxes, meshes: [], loose: new Map(list.flatMap(b => b.geos[2].filter(g => g.twin).map(g => [g.twin, g.half ?? 0]))) } : null;   // near: bit 0 one half of the cell, bit 1 the other; loose: what stands in for its own far shape
    /** Where the pieces of material k lie: for every state of near, where they begin and how many corners. */
    const piece = k => { const [v0, , i0, n1] = r.ranges[k * 3], [, , f0, b1] = r.ranges[k * 3 + 1], [, v1, , i1] = r.ranges[k * 3 + 2]; if (i1 === i0) return null; const [n0, f0b, x0, xn] = r.halves[k]; return { v0, v1, i0, b1, o: b1 - f0, at: step ? [[f0, i1 - f0], xn === -1 ? [i0, b1 - i0] : xn === -2 ? [f0, i1 - f0] : [x0, xn], [i0 + n0, b1 + f0b - i0 - n0], [i0, b1 - i0]] : [[i0, b1 - i0]] }; }, pieces = list.map((_, k) => piece(k)); if (ronda && step) corros(list, r, all).forEach((g, k) => { if (pieces[k]) pieces[k].corros = g; });
    const free = b => { for (const s of b.geos) { for (const x of s) x.dispose(); s.length = 0; } }, keep = RAYS || this.keepShapes; if (this.lote) { this.lote.take(list, r, { casts, solid, step, pieces }); if (step) this.steps.push(step); if (!keep && !this.lote.both) { list.forEach(free); return; } }
    for (const k in A) if (!keep || k !== 'position') A[k].onUpload(dropArray); if (!keep) I.onUpload(dropArray);   // once the graphics card holds them the copies in memory go. A district where a ray is cast on what is drawn says keepShapes
    const geo = (i0, i1, v0, v1) => { const g = new THREE.BufferGeometry(); g.setIndex(I); g.setDrawRange(i0, i1 - i0); bound(g, r.P, v0, v1); return g; }, meshes = [];
    list.forEach((b, k) => { free(b); const q = pieces[k]; if (!q) { meshes.push(null); return; }
      const g = geo(q.i0, q.b1, q.v0, q.v1); if (step && (!this.lote || this.lote.both)) step.meshes.push({ g, at: q.at }); for (const n in A) g.setAttribute(n, A[n]);
      const m = new THREE.Mesh(g, b.mat); m.castShadow = casts(b); m.receiveShadow = true; m.matrixAutoUpdate = false; m.raycast = keep ? leanRay : () => {};
      this.root.add(m); meshes.push(m); if (this.lote) { m.visible = false; m.userData.rays = true; this.lote.twins.push(m); } });   // with the batches of js/lote.js these are only for rays
    if (this.lote && !this.lote.both) return; if (step && !this.lote) this.steps.push(step); const n = list.filter(solid).length, v1 = n ? r.ranges[n * 3 - 1][1] : 0, [s0, sn] = r.shadow, g = n < 2 ? null : geo(s0, sn, 0, v1);
    if (!this.lote) r.P = r.N = r.U = r.C = r.I = null;   // the little functions below live as long as the place does, and would keep all this with them
    if (!g) return; g.setAttribute('position', A.position);
    const sh = new THREE.Mesh(g, SHADOW_ONLY); sh.name = 'shadow'; sh.castShadow = true; sh.matrixAutoUpdate = false; sh.raycast = () => {};
    sh.onBeforeRender = () => g.setDrawRange(0, 0); sh.onBeforeShadow = () => g.setDrawRange(s0, step?.cast ? 0 : sn);   // nothing of it in the picture, all of it in the shadow map
    for (let k = 0; k < n; k++) if (meshes[k]) meshes[k].castShadow = false; this.root.add(sh); if (this.lote) { sh.visible = false; this.lote.twins.push(sh); } if (step) step.solids = meshes.slice(0, n).filter(Boolean);
  }

  spawnLoose(l) {
    const b = l.part.userData.body || { shape: 'box', size: [0.4, 0.4, 0.4], mass: 4 };
    let size = b.size, shape = b.shape;
    if (shape === 'cyl' && size.length === 3) size = [size[0] / 2, size[1]];        // tolerate [diameter, height, diameter]
    const half = shape === 'sphere' ? size[0] : shape === 'cyl' ? size[1] / 2 : size[1] / 2;
    const y = l.y ?? (this.phys.groundY(l.x, l.z, 50, -30) ?? 0);
    const g = new THREE.Group(); g.add(aligera(l.part)); l.part.position.set(0, 0, 0); g.position.set(l.x, y, l.z); g.rotation.y = l.rot;
    g.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); this.root.add(g);
    const h = this.phys.addDynamic(g, { shape, size, mass: b.mass ?? 4, pos: g.position, quat: g.quaternion, offsetY: half, tag: l.opts.tag ?? null, friction: b.friction ?? 0.7, restitution: b.restitution ?? 0.15 });
    h.kind = l.opts.kind ?? null; h.breakable = l.opts.breakable ?? false; h.onBreak = l.opts.onBreak ?? null; l.handle = h; return h;
  }

  makePickup(p) {
    const P = this.P; let m = null;
    if (p.kind === 'orange') m = P.orange?.({});
    else if (p.kind === 'tile') m = P.azulejoPerdido?.({ n: p.opts.n ?? 0 });
    else if (p.kind === 'key') m = P.llaveGrande?.({ kind: p.opts.metal ?? 'hierro' });
    else m = this.eng.tiendas?.monton(p);   // money on the ground: js/tiendas/perras.js
    if (!m) { m = new THREE.Mesh(new THREE.OctahedronGeometry(p.kind === 'duende' ? 0.11 : 0.14, 0), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: p.kind === 'duende' ? 0xffb45e : 0x3fd6c2, emissiveIntensity: 3, roughness: 0.3 })); m.material.userData.own = true; }
    const g = new THREE.Group(); g.add(aligera(m, 6)); g.position.copy(p.pos); g.position.y += p.kind === 'orange' ? 0.08 : m.quieto ? 0 : 0.9; g.quieto = m.quieto; this.root.add(g); p.mesh = g; p.baseY = g.position.y;
    if (p.kind !== 'orange') this.lamps.length < 400 && p.kind === 'tile' && this.lamps.push({ pos: g.position.clone(), color: 0x3fd6c2, intensity: 0.35, range: 4, ground: p.pos.y });
  }

  // ---------- running ----------
  /** Cells near the camera are drawn with their fine shapes, the others with the plain ones, and nearly all the shadows too. A long lens brings a cell nearer. */
  stepDetail(all = false) {
    const c = this.gfx.camera, zoom = Math.tan(c.fov * Math.PI / 360) / 0.52, lod = Q.detail ?? 1, top = lod > 3;
    const far = this.nearAt ?? NEAR ?? (top ? 36 : lod > 2 ? 16 : Q.level === 'low' ? 8 : 12), dark = Math.min(far, DARK ?? (top ? 4 : 0));   // metres to a cell: fine shapes nearer than far; nearer than dark they throw the shadow too (seen side by side, the eye does not tell)
    this.fineAt = far; for (const s of this.steps) { let near = 0, d = 1e9; for (let h = 0; h < 2; h++) { if (s.box[h].isEmpty()) continue; const e = s.box[h].distanceToPoint(c.position) * zoom; d = Math.min(d, e); if (e < far + (s.near >> h & 1 && far ? 3 : 0)) near |= 1 << h; } const cast = near > 0 && d < dark + (s.cast && dark ? 2 : 0); if (near === s.near && cast === s.cast && !all) continue; s.near = near; s.cast = cast; s.far = far; s.set = (this.nearAt ?? NEAR) != null; this.drawStep(s, near); if (s.solids) for (const m of s.solids) m.castShadow = cast; }
  }
  drawStep(s, near) { for (const m of s.meshes) m.g.setDrawRange(...m.at[near]); for (const [o, h] of s.loose) { const by = o.userData.by ??= new Map(); by.set(s, near >> h & 1); o.visible = [...by.values()].some(Boolean); } }
  poseDoor(d, dt) {
    d.leaves.forEach((l, i) => { if (l.name === 'panel') l.position.y = d.base[i] + d.open * (d.opts.lift ?? 2.6); else l.rotation.y = d.base[i] + d.open * d.swing * (l.name === 'leafR' ? -1 : 1) * (d.opts.inward ? -1 : 1); });
    if (d.kin && d.box) { const away = d.open > 0.5; if (away !== d.away) { d.away = away; const c = d.box.c; this.phys.setKinematic(d.kin, away ? _v.set(c.x, c.y - 80, c.z) : c, _q.identity()); } }
  }
  setDoor(id, open, instant = false) { const d = this.doors[id]; if (!d) return; d.target = open ? 1 : 0; if (instant) { d.open = d.target; this.poseDoor(d, 1); } }

  update(dt, playerPos) {
    this.t += dt; if (this.steps.length) this.stepDetail();
    for (const id in this.doors) { const d = this.doors[id]; if (d.open !== d.target) { d.open = Math.abs(d.target - d.open) < 0.004 ? d.target : damp(d.open, d.target, d.opts.speed ?? 3.2, dt); this.poseDoor(d, dt); } }
    for (const s of this.swingers) { s.kick = damp(s.kick, 0, 0.8, dt); if (s.o.userData.by) { if (!s.o.visible) continue; s.full ??= s.amp; const e = s.o.parent.matrixWorld.elements, c = this.gfx.camera.position, f = this.fineAt; s.amp = s.full * clamp(2 - 2 * Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z) / f, 0, 1); }   // it hangs still where the block takes its place
       s.o.rotation.z = Math.sin(this.t * 1.3 + s.ph) * (s.amp + s.kick); s.o.rotation.x = Math.cos(this.t * 1.1 + s.ph * 1.7) * (s.amp + s.kick) * 0.6; }
    const cam = this.gfx.camera.position, away = Q.level === 'low' ? 60 : 120; for (const p of this.pickups) { if (p.taken || !p.mesh) continue; const far = Math.hypot(p.mesh.position.x - cam.x, p.mesh.position.z - cam.z) > away; if (!!p.far !== far) { p.far = far; p.mesh.visible = !far; } if (far) continue; if (p.kind !== 'orange' && !p.mesh.quieto) { p.mesh.rotation.y += dt * 1.6; p.mesh.position.y = p.baseY + Math.sin(this.t * 2 + p.pos.x) * 0.08; } }
    for (let i = this.phys.bodies.length - 1; i >= 0; i--) { const h = this.phys.bodies[i]; if (h.fell) { this.root.remove(h.mesh); this.phys.remove(h); } }
  }

  /** How lit a place is, 0 (dark) to 1 (under a lamp). */
  lightAt(p) { let s = 0; for (const l of this.lamps) { const d = l.pos.distanceTo(p), r = (l.range ?? 9) * 0.85; if (d < r) s += (l.intensity ?? 1) * (1 - d / r) ** 2; } const base = { day: 1, dawn: 0.85, night: 0.14, below: 0.08, cistern: 0.04 }[this.moodName] ?? 0.1; return clamp(base + s * 1.1); }
  waterAt(p) { for (const w of this.waters) if (p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1 && p.y < w.y + 0.25 && p.y > w.y - 2.5) return w; return null; }

  dispose() { this.gfx.clearWorld(); this.interactables.length = 0; this.P?.release?.(); }
}

// A box whose UVs are in metres on every face.
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (nx > 0.5) uv.setXY(i, p.getZ(i), p.getY(i)); else if (ny > 0.5) uv.setXY(i, p.getX(i), p.getZ(i)); else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return g;
}

// The static parts of one cell, material after material (groups: one list of geometries to a material), merged into one pool of corners
// with their indices kept. Every part must have plain float position, normal and uv; colours are filled white where a part has none.
function mergePool(groups, col, solid) {
  let nv = 0, ni = 0; const plain = (a, n) => a && a.isBufferAttribute && !a.isInterleavedBufferAttribute && a.itemSize === n && a.array instanceof Float32Array;
  for (const geos of groups) for (const g of geos) { const a = g.attributes; if (!plain(a.position, 3) || !plain(a.normal, 3) || !plain(a.uv, 2) || (col && a.color && !plain(a.color, 3))) return null; nv += a.position.count; ni += g.index ? g.index.count : a.position.count; }
  // two halves (see halve): the lists of near and of far have the first half first, so [near 2][always][far 1] lie together; [near 1][always][far 2] needs a list of its own
  const count = (geos, h) => geos.reduce((s, g) => s + ((g.half ?? 0) === h ? g.index ? g.index.count : g.attributes.position.count : 0), 0), halves = solid.map((_, k) => { const [n, a, f] = groups.slice(k * 3, k * 3 + 3), n0 = count(n, 0), f0 = count(f, 0), n1 = count(n, 1), f1 = count(f, 1), own = (n1 || f1) && (n0 || f0); return [n0, f0, 0, own ? n0 + count(a, 0) + f1 : n1 || f1 ? -2 : -1]; }), boxes = [new THREE.Box3(), new THREE.Box3()];
  const two = groups.some((g, k) => k % 3 === 2 && g.length), mixed = halves.reduce((s, h) => s + Math.max(0, h[3]), 0); const nd = ni; if (two) groups.forEach((geos, k) => { if (solid[k / 3 | 0] && k % 3) for (const g of geos) ni += g.index ? g.index.count : g.attributes.position.count; });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = col ? new Float32Array(nv * 3).fill(1) : null, I = nv > 65535 ? new Uint32Array(ni + mixed) : new Uint16Array(ni + mixed), ranges = []; let v = 0, i = 0;
  for (const geos of groups) { const v0 = v, i0 = i;
    for (const g of geos) { const a = g.attributes, n = a.position.count; P.set(a.position.array.subarray(0, n * 3), v * 3); N.set(a.normal.array.subarray(0, n * 3), v * 3); U.set(a.uv.array.subarray(0, n * 2), v * 2); if (C && a.color) C.set(a.color.array.subarray(0, n * 3), v * 3);
      if (g.index) { const x = g.index.array, c = g.index.count; for (let k = 0; k < c; k++) I[i + k] = x[k] + v; i += c; } else { for (let k = 0; k < n; k++) I[i + k] = v + k; i += n; } if (two && ranges.length % 3 !== 1) spread(boxes[g.half ?? 0], P, v, v + n); v += n; }
    ranges.push([v0, v, i0, i]); }
  // the shadow of the solid materials: in one go, from the plain shapes; where there are two shapes that takes its own list of corners at the end
  let shadow = [0, ranges[solid.filter(Boolean).length * 3 - 1]?.[3] ?? 0]; if (two) { let e = nd; solid.forEach((s, k) => { if (!s) return; const a = ranges[k * 3 + 1][2], b = ranges[k * 3 + 2][3]; I.copyWithin(e, a, b); e += b - a; }); shadow = [nd, e - nd]; }
  let e = ni; halves.forEach((h, k) => { if (h[3] < 0) return; const [n, a, f] = ranges.slice(k * 3, k * 3 + 3).map(x => [x[2], x[3]]); h[2] = e; for (const [p, q] of [[n[0], n[0] + h[0]], a, [f[0] + h[1], f[1]]]) { I.copyWithin(e, p, q); e += q - p; } });
  return { P, N, U, C, I, ranges, shadow, halves, boxes };
}
/** Bounds of the corners v0..v1 of a pool: each mesh is culled by its own stretch, not by the whole pool. */
function bound(g, P, v0, v1) {
  const b = g.boundingBox = new THREE.Box3(), s = g.boundingSphere = new THREE.Sphere(); spread(b, P, v0, v1);
  b.getCenter(s.center); let d = 0; for (let k = v0; k < v1; k++) { const x = P[k * 3] - s.center.x, y = P[k * 3 + 1] - s.center.y, z = P[k * 3 + 2] - s.center.z; d = Math.max(d, x * x + y * y + z * z); } s.radius = Math.sqrt(d);
}
/** Box b grows to hold the corners v0 to v1. */
function spread(b, P, v0, v1) {
  let a = b.min.x, c = b.min.y, d = b.min.z, e = b.max.x, f = b.max.y, h = b.max.z; for (let k = v0 * 3, n = v1 * 3; k < n; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < a) a = x; if (x > e) e = x; if (y < c) c = y; if (y > f) f = y; if (z < d) d = z; if (z > h) h = z; }
  b.min.set(a, c, d); b.max.set(e, f, h);
}
/** About the middle of a part, on the plan. */
function middle(o, M4) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; o.traverse(m => { const p = m.isMesh && m.geometry?.attributes?.position; if (!p) return; _m.multiplyMatrices(M4, m.matrixWorld); for (let i = 0, n = Math.max(1, p.count / 40 | 0); i < p.count; i += n) { _v.fromBufferAttribute(p, i).applyMatrix4(_m); a = Math.min(a, _v.x); c = Math.max(c, _v.x); b = Math.min(b, _v.z); d = Math.max(d, _v.z); } });
  return [(a + c) / 2, (b + d) / 2];
}
/** The parts of a cell in two halves with as many fine triangles each, across its longer way: each half has its own distance to the camera, and a street is fine only where one stands. */
function halve(list) {
  const L = []; for (const b of list) for (const g of b.geos[1]) if (g.mid) L.push([g.mid, g.index ? g.index.count : g.attributes.position.count]); if (L.length < 2) return;
  const all = L.reduce((s, q) => s + q[1], 0), wide = i => { const m = L.reduce((s, q) => s + q[0][i] * q[1], 0) / all; return L.reduce((s, q) => s + (q[0][i] - m) ** 2 * q[1], 0) / all; }, i = wide(0) > wide(1) ? 0 : 1; if (wide(i) < 9) return;
  L.sort((p, q) => p[0][i] - q[0][i]); let t = 0, cut = L[0][0][i]; for (const q of L) { if (t > all / 2) break; t += q[1]; cut = q[0][i]; } if (cut >= L[L.length - 1][0][i]) cut = (L[0][0][i] + cut) / 2;
  for (const b of list) for (const s of [1, 2]) { for (const g of b.geos[s]) g.half = g.mid && g.mid[i] > cut ? 1 : 0; b.geos[s].sort((p, q) => p.half - q.half); }
}
/** With the batches of js/lote.js a piece more costs no order, so on a computer the parts of a cell that have two shapes are kept in bunches of three metres, and each bunch
 *  has its own distance: before, one stall within reach brought the fine shapes of all that lay in half a cell, three million triangles in a street of ch03. */
const BUNCH = 3, bunch = g => g.twin ? 1e9 : (Math.floor(g.mid[0] / BUNCH) + 2000) * 4000 + Math.floor(g.mid[1] / BUNCH) + 2000;
function junta(list) { for (const b of list) for (const s of [1, 2]) { for (const g of b.geos[s]) g.corro = g.mid || g.twin ? bunch(g) : 0; b.geos[s].sort((p, q) => (p.half ?? 0) - (q.half ?? 0) || p.corro - q.corro); } }
/** The bunches of a cell (ALL: those of its other pool too, with colours and without), for each material: their box and where their fine and their plain shapes lie. What a thing is made of from near and from far may be of two materials, so the distance (q.de) is one for all that is in a bunch:
 *  as far as a side of a fine triangle is some two or three points of the screen, and never nearer than a few metres. */
function corros(list, r, ALL) {
  const top = (Q.detail ?? 1) > 3, v3 = b => [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], out = list.map((b, k) => { const M = new Map(); for (const s of [1, 2]) { let [v, , i] = r.ranges[k * 3 + (s === 1 ? 0 : 2)]; for (const g of b.geos[s]) { const n = g.attributes.position.count, c = g.index ? g.index.count : n, h = g.half ?? 0, key = h + '|' + g.corro; let q = M.get(key), a = ALL.get(key); if (!a) ALL.set(key, a = { box: new THREE.Box3(), half: g.twin ? h : -1, t: 0, m: 0, D: 0, on: false, beat: 0 }); if (!q) M.set(key, q = { box: new THREE.Box3(), n: [0, 0], f: [0, 0], de: a, out: false });
      const w = s === 1 ? q.n : q.f; if (!w[1]) w[0] = i; w[1] += c; spread(q.box, r.P, v, v + n);
      if (s === 1) for (let j = i, step = c > 4800 ? 48 : c > 600 ? 12 : 3; j < i + c; j += step) { const P = r.P, a0 = r.I[j] * 3, d = r.I[j + 1] * 3, e = r.I[j + 2] * 3, x = P[d] - P[a0], y = P[d + 1] - P[a0 + 1], z = P[d + 2] - P[a0 + 2], X = P[e] - P[a0], Y = P[e + 1] - P[a0 + 1], Z = P[e + 2] - P[a0 + 2]; a.t += Math.sqrt(Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X)) * step; a.m += step; }
      v += n; i += c; } }
    for (const q of M.values()) { q.de.box.union(q.box); q.x = v3(q.box); q.box = null; } return [...M.values()]; });
  for (const a of ALL.values()) { a.x = v3(a.box); a.D = Math.max(top ? 12 : 6, a.m ? a.t / a.m * (top ? 900 : 450) : 0); } return out;
}
function dropArray() { this.array = null; }
const _meshRay = THREE.Mesh.prototype.raycast, SHADOW_ONLY = new THREE.MeshBasicMaterial({ name: 'shadowOnly', colorWrite: false, depthWrite: false, fog: false });
/** A ray cast on a mesh whose normals and uvs are no longer in memory: it answers with the point and the face alone. */
function leanRay(rc, hits) { const a = this.geometry.attributes, keep = { ...a }; for (const k in a) if (!a[k].array) delete a[k]; try { _meshRay.call(this, rc, hits); } finally { Object.assign(a, keep); } }
