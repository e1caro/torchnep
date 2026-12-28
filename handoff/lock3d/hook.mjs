// Puts the 3D view's hook into llavise/js/lock.js, or takes it out again:   node handoff/lock3d/hook.mjs on|off      (run from the repository's root)
// Five exact replacements; each must be found exactly once or nothing is written, so later edits to that file by others are never lost.
import fs from 'node:fs';
const F = 'llavise/js/lock.js', on = process.argv[2] !== 'off'; let s = fs.readFileSync(F, 'utf8'); const crlf = s.includes('\r\n'); if (crlf) s = s.replaceAll('\r\n', '\n');
const E = [
  ["let _font; const font", "/** The lock as an object (js/lock3d.js), fetched beforehand; null where there is no page or it did not load, and then the drawings below are used. */\nconst SOLID = typeof document === 'undefined' ? null : import('./lock3d.js').catch(e => { console.warn('lock3d', e); return null; });\nlet _font; const font"],
  ["const L = { sim, panel: p, res, finish: ok =>", "let view = SOLID ? undefined : null; const bye = () => { view?.dispose(); view = null; };   // undefined: still on its way\n    const L = { sim, panel: p, res: v => { bye(); res(v); }, finish: ok =>"],
  ["ui._pop(s); res(!!ok); }, tick, onKey", "ui._pop(s); bye(); res(!!ok); }, tick, onKey"],
  ["\n    const RANGE = () =>", "\n    SOLID?.then(m => { if (ui._lp === L) L.view = view = m?.makeView(sim, { gfx: ui.eng.gfx, kind: o.kind, held: () => ui._lp === L && ui.paused }) ?? null; });\n    const RANGE = () =>"],
  ["k = kit(c, M); DRAW[sim.family](sim, k, e); if (e > 0) {", "k = kit(c, M); let solid = false; if (view === undefined) { c.fillStyle = '#050406'; c.fillRect(-9, 0, W + 18, H); } else if (view) try { view.paint(ctx, pw, ph, e, sh); solid = true; } catch (err) { console.warn('lock3d: back to the drawing', err); L.view = null; bye(); } if (view === null) DRAW[sim.family](sim, k, e); if (e > 0 && !solid) {"],
];
const has = s.includes('const SOLID ='); if (has === on) { console.log('already ' + (on ? 'on' : 'off')); process.exit(); }
for (const [a, b] of E) { const [from, to] = on ? [a, b] : [b, a]; if (s.split(from).length !== 2) { console.error('not found exactly once:', from.slice(0, 80)); process.exit(1); } s = s.replace(from, () => to); }
fs.writeFileSync(F, crlf ? s.replaceAll('\n', '\r\n') : s); console.log('hook ' + (on ? 'on' : 'off'));
