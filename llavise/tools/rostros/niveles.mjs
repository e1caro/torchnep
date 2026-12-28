// niveles.mjs <folder> <node_modules' folder>: called by malla.py. Each part of the head, five times: computer 1 2 3, phone 1 2. Points are only left out, never moved, so all levels share them.
import fs from 'fs'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const [, , D, R] = process.argv, q = JSON.parse(fs.readFileSync(D + '/q.json')), rd = (f, T) => { const b = fs.readFileSync(`${D}/${f}.bin`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const { MeshoptSimplifier: S } = await import(pathToFileURL(R + '/node_modules/meshoptimizer/index.js').href); await S.ready;
const p = rd('p', Float32Array), a = rd('a', Float32Array), l = rd('l', Uint8Array), none = new Uint8Array(l.length);
for (const [k, w] of Object.entries(q.want)) { const ix = rd(k, Uint32Array), done = []; for (const i of [0, 3, 1, 2, 4]) { const from = i ? done[{ 3: 0, 1: 0, 2: 1, 4: 3 }[i]] : ix; let o = new Uint32Array(0), e = 0;
  if (w[i] && from.length) { [o, e] = S.simplifyWithAttributes(from, p, 3, a, q.na, q.w, i ? none : l, w[i] * 3, 1e3, ['ErrorAbsolute', ...(k === 'skin' || k === 'mouth' || !i ? [] : ['Prune'])]); }
  done[i] = o; fs.writeFileSync(`${D}/${k}_${i}.bin`, Buffer.from(o.buffer, o.byteOffset, o.byteLength)); console.log(k, i, ix.length / 3, '->', o.length / 3, 'error', e.toFixed(3)); } }
