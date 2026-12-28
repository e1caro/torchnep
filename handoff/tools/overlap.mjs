// Dry run of the real js/story.js (copied here, imports pointed at the vendored libraries) against the real compiled ink,
// with a stand-in for ui.line / ui.choice / ui.lineOff that keeps their promise behaviour. Nothing in the project is written.
import fs from 'node:fs';
const P = '/home/user/torchnep/llavise/', S = '/tmp/claude-0/s/125024575263/scratchpad/';
const src = fs.readFileSync(P + 'js/story.js', 'utf8').replace("from 'three'", `from 'file://${P}vendor/three.module.min.js'`).replace("from 'inkjs'", `from 'file://${P}vendor/inkjs/ink-full.mjs'`);
fs.writeFileSync(S + 'story_copy.mjs', src);
globalThis.fetch = async (u) => { const f = P + u; return fs.existsSync(f) ? { ok: true, text: async () => fs.readFileSync(f, 'utf8') } : { ok: false }; };
const { StoryBook } = await import('file://' + S + 'story_copy.mjs');
const THREE = await import('file://' + P + 'vendor/three.module.min.js');
class UI {
  constructor() { this._line = null; this._choice = null; }
  line(speaker, text) { this._endLine(); return new Promise(res => { this._line = { res, text: (speaker ? speaker + ': ' : '') + text }; }); }
  _endLine() { const l = this._line; if (!l) return; this._line = null; l.res(); }
  lineOff() { this._endLine(); }
  choice(labels) { this._endLine(); return new Promise(res => { const done = i => { this._choice = null; res(i); }; this._choice = { done, labels }; }); }
}
const tick = () => new Promise(r => setImmediate(r));
async function scenario(name, ch, asideKnot, mainKnot, pick = 0) {
  const ui = new UI(), eng = { ui, actors: { get: () => null, list: [] }, player: { look: null, head: new THREE.Vector3(0, 1.6, 0), vis: new THREE.Vector3(), pos: new THREE.Vector3(), height: 1.7, yaw: 0 }, gfx: { subject: null }, cam: { release() {}, shot() {} }, phys: { raycast: () => null } };
  eng.game = { state: { flags: {} }, inShot: false, tag: () => {} };
  const book = new StoryBook(eng), g = { check() {} }; await book.load(ch);
  let mainDone = false, asideDone = false; const seen = [];
  if (asideKnot) { book.run(ch, asideKnot, g, { free: true, cam: 'keep' }).then(() => { asideDone = true; }); await tick(); if (ui._line) seen.push('(aside) ' + ui._line.text.slice(0, 60)); }
  book.run(ch, mainKnot, g, {}).then(() => { mainDone = true; }, e => { mainDone = 'threw ' + e.message; });
  let idle = 0, n = 0;
  while (idle < 6 && n++ < 500) { await tick();
    if (ui._choice) { seen.push('<choice> ' + ui._choice.labels.join(' | ').slice(0, 90)); ui._choice.done(pick); idle = 0; }
    else if (ui._line) { seen.push(ui._line.text.slice(0, 70)); ui._endLine(); idle = 0; } else idle++; }
  console.log(`\n== ${name}\n   lines that were on screen for a frame: ${seen.filter(s => !s.startsWith('<') && !s.startsWith('(aside)')).length}; the scene's g.say resolved: ${mainDone}${asideKnot ? '; the aside resolved: ' + asideDone : ''}`);
  for (const v of seen.slice(0, 9)) console.log('     ' + v); if (seen.length > 9) console.log(`     … ${seen.length - 9} more`);
}
await scenario('ch03 cedula alone (control)', 'ch03', null, 'cedula');
await scenario('ch03 cedula begun while the aside "camino" is on its first line', 'ch03', 'camino', 'cedula');
await scenario('ch03 lagarto alone (control)', 'ch03', null, 'lagarto');
await scenario('ch03 lagarto begun while "condenao" is speaking', 'ch03', 'condenao', 'lagarto');
await scenario('ch12b remedios alone (control)', 'ch12b', null, 'remedios');
await scenario('ch12b remedios begun while "nino" is speaking', 'ch12b', 'nino', 'remedios');
await scenario('ch05 candao2 alone (control)', 'ch05', null, 'candao2');
await scenario('ch05 candao2 begun while "firmada" waits for a key', 'ch05', 'firmada', 'candao2');
await scenario('ch07 nino alone (control)', 'ch07', null, 'nino');
await scenario('ch07 nino begun while "huida" is speaking', 'ch07', 'huida', 'nino');
await scenario('ch09 levante alone (control)', 'ch09', null, 'levante');
await scenario('ch09 levante begun while "suena3" is speaking', 'ch09', 'suena3', 'levante');
