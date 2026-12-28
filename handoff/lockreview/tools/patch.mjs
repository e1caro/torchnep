import fs from 'node:fs';
const F = '/home/user/torchnep/llavise/js/lock.js';
const R = [
  ["'santacruz_morning/trastero':", "'santacruz/trastero':"],
  ["* (1 + 0.05 * this.o.skill); this.ph = 0;", "* (1 + 0.05 * this.o.skill + 0.1 * (this.o.ease ?? 0)); this.ph = 0;"],
  ["p.q += dt * (0.3 + 0.05 * this.o.skill) *", "p.q += dt * (0.3 + 0.05 * this.o.skill + 0.04 * (this.o.ease ?? 0)) *"],
  ["sim.time = (o.time ?? 0) * (b.timeK ?? 1); return sim;", "sim.time = (o.time ?? 0) * (b.timeK ?? 1) * (1 + 0.2 * Math.min(3, fails)); return sim;"],
  ["let T = 0, want = 0, x = 0.5, down = false,", "let T = 0, want = 0, x = sim.grips ? (Math.floor((sim.n - 1) / 2) + 0.5) / sim.n : 0.5, down = false,"],
  ["finish: ok => { if (ui._lp !== L) return; ui._lp = null; if (!ok &&", "finish: ok => { if (ui._lp !== L) return; ui._lp = null; ok ||= sim.done; if (!ok &&"],
  ["const RANGE = () => cv.getBoundingClientRect().height * (", "const RANGE = () => Math.max(250, cv.getBoundingClientRect().height) * ("],
  ["if (padId != null) return; padId = k;", "if (padId != null) { if (!sim.free) return; lift(); } padId = k;"],
  ["if (/^(Digit|Numpad)[1-7]$/.test(c) && sim.free) lift(); return; }", "if (sim.free && c === L.dk) { L.dk = null; lift(); } return; }"],
  ["if (i < sim.n) { lift(); x = (i + 0.5) / sim.n; grip(); } return; }", "if (i < sim.n) { lift(); x = (i + 0.5) / sim.n; grip(); L.dk = c; } return; }"],
  ["if (card) { if (c === 'Enter' || c === 'Space') closeCard(); return; }", "if (card) { if (c === 'Enter' || c === 'Space') { e.preventDefault(); closeCard(); } return; }"],
  ["if (key) want = Math.min(1.1, want + (RATE[sim.family] ?? 1) * dt);", "if (key) want = Math.min(1.1, want + (RATE[sim.family] ?? 1) * (sim.clean > 0 ? 0.25 : 1) * dt);"],
  ["* (key ? 2 : 1)) * dt); }", "* (key ? sim.clean > 0 ? 0.5 : 2 : 1)) * dt); }"],
];
let s = fs.readFileSync(F, 'utf8'); const miss = R.filter(([a]) => s.split(a).length !== 2); if (miss.length) { console.log('NOT APPLIED, these are not unique or not found:'); for (const [a] of miss) console.log('  ', s.split(a).length - 1, a); process.exit(1); }
for (const [a, b] of R) s = s.replace(a, () => b); fs.writeFileSync(F, s); console.log('applied', R.length, 'replacements');
