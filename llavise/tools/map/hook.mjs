import { registerHooks } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
// Lets node load the game's modules (import map, a stub of the page): see sim.mjs. Needs node 22.15 or later.
const R = new URL('../../', import.meta.url).href, im = JSON.parse(fs.readFileSync(fileURLToPath(R + 'index.html'), 'utf8').match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
registerHooks({ resolve(s, c, n) { if (im[s]) return { url: R + im[s].slice(2), shortCircuit: true, format: 'module' }; return n(s, c); }, load(u, c, n) { if (u.startsWith(R) && /\.m?js$/.test(u)) return { format: 'module', source: fs.readFileSync(new URL(u)), shortCircuit: true }; return n(u, c); } });
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : k === 'data' ? new Uint8ClampedArray(1024 * 1024 * 4) : k === 'length' ? 0 : any(), set: () => true, apply: () => any() });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => any(), addEventListener() {}, toDataURL: () => '' });
globalThis.document = { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, body: { classList: { toggle() {} } }, documentElement: { style: {} } };
globalThis.location = { search: '', href: 'http://x/' }; globalThis.matchMedia = () => ({ matches: false }); globalThis.addEventListener = () => {}; globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.Path2D ??= class { constructor() { return any(); } };
const F = globalThis.fetch; globalThis.fetch = async u => String(u).startsWith('file:') ? { ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(u))), arrayBuffer: async () => fs.readFileSync(new URL(u)).buffer } : F(u);
