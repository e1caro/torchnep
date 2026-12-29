// Builds a district without a browser: geometry, physics and nav mesh, in about 3 s. From the llavise folder:
//   node --import ./tools/map/hook.mjs tools/map/sim.mjs <district> <variant> [home point] ["x,z,X,Z;..."]
// Prints triangles, boxes and lamps; with a home point, how each named point and pickup is reached from it (metres walked, metres left:
// "<<<" cannot be reached); with the last one, what a ray from x,z to X,Z hits at a height of 1.1 m.
import * as THREE from 'three'; const R = new URL('../../js/', import.meta.url).href;
const { World } = await import(R + 'world.js'), { Phys, loadJolt } = await import(R + 'phys.js'), { Nav, loadRecast } = await import(R + 'nav.js'), kit = await import(R + 'kit.js'), monu = await import(R + 'monu.js'), props = await import(R + 'props.js'), monu2 = await import(R + 'monu2.js');
await loadJolt(); await loadRecast();
const mats = {}, M = new Proxy(mats, { get: (t, k) => k === 'piezas' ? undefined : typeof k === 'string' ? t[k] ??= Object.assign(new THREE.MeshStandardMaterial({ name: k }), {}) : undefined, has: () => true });
// every name the kits may ask for: monu2.js copies the list of materials, so they have to be there before it does
for (const f of ['mats', 'monu2', 'kit', 'monu', 'props', 'world']) for (const m of (await import('node:fs')).readFileSync(new URL(`../../js/${f}.js`, import.meta.url), 'utf8').matchAll(/['"]([a-zñ]\w{2,22})['"]/gi)) M[m[1]];
const gfx = { world: new THREE.Group(), mood: { keyI: 0, lampI: 1 }, setMood() {}, setLamps() {}, setShafts() {}, addWater: () => new THREE.Mesh(), clearWorld() {} };
const [dist, variant] = [process.argv[2] ?? 'santacruz', process.argv[3] ?? 'night'];
const mk2 = Object.keys(monu2).find(k => /^make/.test(k));
const eng = { gfx, phys: new Phys(), nav: new Nav(), fx: {}, M, K: kit.makeKit(M), U: monu.makeMonu(M), P: props.makeProps(M) }; try { eng.U2 = monu2[mk2](M); } catch (e) { console.log('U2', e.message); }
const w = new World(eng); const T = Date.now(); const D = (await import(R + `districts/${dist}.js`)).default; await D.build(w, variant); const t1 = Date.now() - T; w.finalize();
let tris = 0, n = 0; w.root.traverse(o => { if (o.isMesh && o.material?.name !== 'shadowOnly' && o.geometry?.attributes?.position) { const g = o.geometry, all = g.index?.count ?? g.attributes.position.count; tris += Math.min(all - g.drawRange.start, g.drawRange.count) / 3; n++; } });
console.log({ dist, variant, build: t1, total: Date.now() - T, tris: Math.round(tris), meshes: n, boxes: w.boxes.length, lamps: w.lamps.length });
export { w, eng, THREE };
export const reach = (from, p) => { const c = eng.nav.closest(p), a = eng.nav.closest(from); if (!c || !a) return [-1, 99]; const q = eng.nav.path(a, c), z = q?.[q.length - 1]; let L = 0; for (let i = 1; i < (q?.length ?? 0); i++) L += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z); return [Math.round(L), z ? +Math.hypot(z.x - p.x, z.z - p.z).toFixed(1) : 99]; };
if (process.argv[4] && !process.env.GRID) { const home = w.points[process.argv[4]], bad = []; for (const k in w.points) { const p = w.points[k], r = reach(home, p); console.log(k.padEnd(12), p.toArray().map(v => v.toFixed(1)).join(' ').padEnd(22), ...r, r[1] > 0.8 ? '  <<<' : ''); } for (const p of w.pickups) { const r = reach(home, p.pos); if (r[1] > 0.6 || Math.abs(p.pos.y) > 0.3) console.log('pickup', p.kind, p.pos.toArray().map(v => v.toFixed(1)).join(' '), ...r); } }
if (process.argv[5] && !process.env.GRID) for (const q of process.argv[5].split(';')) { const [x, z, X, Z] = q.split(',').map(Number); const h = eng.phys.raycast({ x, y: 1.1, z }, { x: X, y: 1.1, z: Z }, { staticOnly: true }); console.log(q, h ? h.point.toArray().map(v => v.toFixed(2)).join(' ') : 'clear'); }
