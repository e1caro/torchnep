// Works out, with rays, which lamp of a place is seen from which box of air, and where the sun or the moon arrives, for the light of phones (js/rejilla.js). Writes assets/luz/<district>_<variant>.bin.
// Run it after building or moving anything, after tools/solid.mjs (the rays stop at the solid boxes):  node tools/luz.mjs [chapters...]   needs playwright and the game served at BASE (default http://127.0.0.1:8801)
// --check only says which files are out of date. Chapters that share a place share a file: give all of them, or none.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url'; const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'luz'), args = process.argv.slice(2), check = args.includes('--check'), chs = args.filter(a => a[0] !== '-'), base = process.env.BASE ?? 'http://127.0.0.1:8801'; fs.mkdirSync(dir, { recursive: true });
const all = chs.length ? chs : ['ch01', 'ch02', 'ch03', 'ch03b', 'ch04', 'ch05', 'ch05b', 'ch06', 'ch07', 'ch08', 'ch08b', 'ch09', 'ch10', 'ch10c', 'ch11', 'ch12', 'ch12b'], b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }), places = new Map();

/** In the page. known: what earlier chapters already found in this place. */
const work = known => {
  const E = window.__llavise, w = E.world, R = E.gfx.light.luz, ph = w.phys, V = E.player.pos.constructor, a = new V(), c = new V(), key = p => p.map(v => Math.round(v * 10)).join(), had = new Set((known?.lamps ?? []).map(l => key(l))), suns = known?.suns ?? [], D = E.gfx.keyDir;
  const G = known ? { o: known.o, s: known.s, n: known.n } : R.constructor.cut(w.lamps), { o, s, n: [nx, ny, nz] } = G, N = nx * ny * nz, at = (x, y, z, v) => v.set(o[0] + (x + 0.5) * s[0], o[1] + (y + 0.5) * s[1], o[2] + (z + 0.5) * s[2]), out = [], put = u => { let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); out.push(btoa(t)); };
  const hit = (p, q) => !!ph.raycast(p, q, { staticOnly: true }), res = { ...G, parts: w.nParts, key: w.id + (w.variant ? '_' + w.variant : ''), lamps: [], suns: [], solid: false };
  // a box of air is inside a wall when a ray that starts there has already hit. 1: inside; 2: inside, with air beside it; 3 and 4: behind those
  let S = null; if (!known) { S = new Uint8Array(N); for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { at(x, y, z, a); c.copy(a); c.y += 0.02; const h = ph.raycast(a, c, { staticOnly: true }); S[i] = h && h.fraction < 1e-4 ? 1 : 0; }
    for (let deep = 2; deep < 5; deep++) for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) if (S[i] === 1) { let open = false; for (let k = -1; k < 2 && !open; k++) for (let j = -1; j < 2 && !open; j++) for (let h = -1; h < 2; h++) { const X = x + h, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const v = S[(Z * ny + Y) * nx + X]; if (!v || v > 1 && v < deep) { open = true; break; } } if (open) S[i] = deep; } put(S); res.solid = true; window.__S = S; }
  else S = null;
  const J = [[-0.22, -0.2, 0.2], [0.24, 0.16, 0.12], [-0.12, 0.22, -0.24], [0.14, -0.16, -0.1]];   // four rays from four places of the box, to four places of the lamp
  for (const l of w.lamps) {
    const p = l.pos, q = [p.x, p.y, p.z].map(v => +v.toFixed(2)); if (p.y < -40 || p.y > 200 || had.has(key(q))) continue; had.add(key(q)); const r = (l.range ?? 9) * 1.5, lo = [0, 1, 2].map(i => Math.max(0, Math.floor((q[i] - r - o[i]) / s[i]))), hi = [0, 1, 2].map(i => Math.min([nx, ny, nz][i], Math.ceil((q[i] + r - o[i]) / s[i]))), e = hi.map((v, i) => v - lo[i]); if (Math.min(...e) <= 0) continue;
    const u = new Uint8Array(e[0] * e[1] * e[2]); let i = 0;
    for (let z = lo[2]; z < hi[2]; z++) for (let y = lo[1]; y < hi[1]; y++) for (let x = lo[0]; x < hi[0]; x++, i++) { if (S?.[(z * ny + y) * nx + x]) continue; at(x, y, z, c); const d = c.distanceTo(p); if (d > r) continue; if (d < 0.75) { u[i] = 4; continue; }
      for (const j of J) { a.set(c.x + j[0] * s[0], c.y + j[1] * s[1], c.z + j[2] * s[2]); const dx = p.x + j[1] * 0.4 - a.x, dy = p.y + j[2] * 0.3 - a.y, dz = p.z + j[0] * 0.4 - a.z, t = 1 - 0.55 / Math.hypot(dx, dy, dz); if (!hit(a, { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t })) u[i]++; } }
    res.lamps.push([...q, 0, ...lo, ...e]); put(u);
  }
  const m = E.gfx.mood; if (m.keyI > 0.01 && !suns.some(q => q.d[0] * D.x + q.d[1] * D.y + q.d[2] * D.z > 0.9995)) { const u = new Uint8Array(N), t = 90; for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { if (S?.[i]) continue; at(x, y, z, c); for (const j of J) { a.set(c.x + j[0] * s[0], c.y + j[1] * s[1], c.z + j[2] * s[2]); if (!hit(a, { x: a.x + D.x * t, y: a.y + D.y * t, z: a.z + D.z * t })) u[i]++; } } res.suns.push({ d: [D.x, D.y, D.z].map(v => +v.toFixed(5)), at: 0 }); put(u); }
  return { ...res, out };
};
for (const ch of all) { const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => String(e.message ?? e).trim() && console.log(ch, String(e.stack ?? e).slice(0, 300)));
  try { const t0 = Date.now(); await p.goto(`${base}/?ch=${ch}&fast=1&q=low&luz=0`); await p.waitForFunction(c => window.__llavise?.game?.chapter?.id === c && window.__llavise.world?.done, ch, { timeout: 80000 });
    const id = await p.evaluate(() => { const w = window.__llavise.world; return [w.id + (w.variant ? '_' + w.variant : ''), w.nParts]; }), file = path.join(dir, id[0] + '.bin');
    if (check) { let was = null; try { const z = zlib.gunzipSync(fs.readFileSync(file)); was = JSON.parse(z.subarray(4, 4 + z.readUInt32LE(0))).parts; } catch { /* no file */ } console.log(ch, id[0], was === id[1] ? 'up to date' : `OUT OF DATE (${was} parts then, ${id[1]} now)`); await p.close(); continue; }
    const known = places.get(id[0]), r = await p.evaluate(work, known ? { ...known, data: undefined } : null), K = known ?? { o: r.o, s: r.s, n: r.n, parts: r.parts, lamps: [], suns: [], data: [], size: 0 }; const parts = r.out.map(x => Buffer.from(x, 'base64')); let i = 0; const push = x => { const at = K.size; K.data.push(x); K.size += x.length; return at; };
    if (r.solid) K.solid = push(parts[i++]); for (const l of r.lamps) { l[3] = push(parts[i++]); K.lamps.push(l); } for (const s of r.suns) { s.at = push(parts[i++]); K.suns.push(s); } places.set(id[0], K);
    const { data, size, ...head } = K; let h = Buffer.from(JSON.stringify(head)); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); fs.writeFileSync(file, zlib.gzipSync(Buffer.concat([n, h, ...data]), { level: 9 })); console.log(ch, id[0], K.n.join('x'), K.lamps.length, 'lamps', K.suns.length, 'suns', Math.round(fs.statSync(file).size / 1024) + ' KB', Math.round((Date.now() - t0) / 1000) + ' s');
  } catch (e) { console.log(ch, 'FAILED', String(e).slice(0, 300)); } await p.close(); }
await b.close();
