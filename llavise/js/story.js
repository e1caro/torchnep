// Dialogue, written in ink and played by inkjs. Each chapter has its own script (story/<id>.ink, compiled to
// story/<id>.json by tools/build_story.mjs; if the compiled file is missing the ink is compiled here).
// A line is "Speaker: text"; a line with no speaker is narration. Tags on a line direct the scene:
//   # sfx:door   # music:abajo   # pose:madeja:kneel   # pose:madeja   # face:madeja:espe   # look:lagarto:@espe
//   # shot:camA:@madeja:40   # cam:auto   # cam:free   # wait:1.2   # shake:0.4   # fx:seal:gate   # auto:2.5
//   # flag:name   # codex:id   # give:orange:2   # walk:madeja:door   # hide:chiflo   # show:chiflo   # door:gate:open
import * as THREE from 'three';
import { Story, Compiler } from 'inkjs';

export const CAST = {
  espe: 'Espe', madeja: 'Madeja', lagarto: 'El Lagarto', giganta: 'La Giganta', amolao: 'Don Amolao', chiflo: 'El Chiflo', vieja: 'La Vieja del Candil',
  mateo: 'Mateo', cabeza: 'La Cabeza del Rey', susona: 'Susona', cuelebre: 'El Cuélebre', paqui: 'Paqui', folk: '',
  maese: 'Maese Pérez', lucero: 'Fray Lucero', tieso: 'El Tieso', remedios: 'La Remedios', ortiz: 'Alguacil Ortiz', benitez: 'Familiar Benítez',
  hercules: 'Hércules', cesar: 'Julio César', sereno: 'El Sereno', leonuno: 'León Uno', leondos: 'León Dos',
};
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(el|la|don|dona|fray) (?=\S)/, m => m === 'fray ' ? 'fray' : '').replace(/[^a-z0-9]/g, '');
const ALIAS = { viejadelcandil: 'vieja', cabezadelrey: 'cabeza', rey: 'cabeza', giraldillo: 'giganta', hombredepiedra: 'mateo', maeseperez: 'maese', fraylucero: 'lucero', inquisidor: 'lucero', sierpe: 'cuelebre', delospeines: 'ninadelospeines', alguacilortiz: 'ortiz', alguacil: 'ortiz', familiarbenitez: 'benitez', juliocesar: 'cesar', serenodelaalameda: 'sereno' };

export class StoryBook {
  constructor(eng) { this.eng = eng; this.books = {}; }

  async load(id) {
    if (this.books[id]) return this.books[id];
    let story = null;
    try { const r = await fetch(`story/${id}.json`); if (r.ok) story = new Story(await r.text()); } catch (e) { /* fall through to the ink source */ }
    if (!story) { const r = await fetch(`story/${id}.ink`); if (!r.ok) throw new Error('no story ' + id); story = new Compiler(await r.text()).Compile(); }
    story.onError = (m) => console.warn('ink:', m);
    return this.books[id] = story;
  }
  has(id, knot) { try { return !!this.books[id]?.KnotContainerWithName(knot.split('.')[0]); } catch (e) { return false; } }

  /** Play a knot to its end. g is the chapter's script API. */
  async run(id, knot, g, { cam = 'auto', free = false } = {}) {
    const eng = this.eng, ui = eng.ui, G = eng.game, story = await this.load(id); g.check();
    // the game's flags are the ink variables of the same name
    const vars = story.variablesState, names = [...(vars._globalVariables?.keys?.() ?? [])];
    const keep = () => { for (const n of names) { try { const v = vars[n]; if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') G.state.flags[n] = v; } catch (e) { /* skip lists */ } } };
    // One conversation at a time: ink keeps one place in the story and the screen one line. An aside (free) never interrupts a scene:
    // it is dropped. A scene takes the floor from an aside, which stops where it is. A scene that finds another scene waits for it.
    while (this.live && !this.live.free && !this.live.stop) { if (free) return; await this.live.done.catch(() => {}); g.check(); }
    if (this.live && !this.live.stop) { this.live.stop = true; this.live.quiet(); keep(); ui._endLine?.(); }
    let end; const me = this.live = { free, stop: false, done: new Promise(r => { end = r; }), quiet: () => {} };
    for (const n of names) if (n in G.state.flags) { try { vars[n] = G.state.flags[n]; } catch (e) { /* type changed */ } }
    try { story.ChoosePathString(knot); } catch (e) { console.warn('ink: no knot', id, knot); return; }
    let mode = G.inShot ? 'keep' : cam, lastOther = null, speaker = null, spoke = [];
    const talkOff = () => { for (const a of spoke) a.setTalk?.(false), a.talk = false; spoke = []; };
    me.quiet = talkOff;
    try {
      for (;;) {
        while (story.canContinue) {
          const raw = story.Continue().trim(), tags = story.currentTags ?? []; let auto = 0;
          for (const t of tags) { const [k, a, b, c] = t.split(':').map(s => s.trim()); if (k === 'auto') auto = +a || 2.5; else if (k === 'cam') mode = a === 'free' ? 'keep' : a; else { const r = G.tag(g, k, a, b, c); if (k === 'shot') mode = 'keep'; if (r?.then) { await r; g.check(); if (me.stop) return; } } }
          if (!raw) continue;
          const m = /^([^:]{1,28}):\s+(.*)$/s.exec(raw); let who = '', text = raw, key = null;
          if (m && !/^(https?|\d+)$/.test(m[1])) { who = m[1].trim(); text = m[2]; key = ALIAS[norm(who)] ?? norm(who); }
          talkOff();
          const actor = key === 'espe' ? eng.player : (key ? eng.actors.get(key) : null);
          if (actor) { actor.talk = true; spoke.push(actor); speaker = actor; if (key !== 'espe') lastOther = actor; } eng.gfx.subject = actor ?? eng.gfx.subject;
          if (mode === 'auto' && actor) this.frame(actor, key === 'espe' ? lastOther : eng.player);
          // the others look at whoever is speaking
          if (actor) { for (const a of eng.actors.list) if (!a.isFolk && a !== actor && a.pos.distanceTo(actor.pos) < 9) a.look = actor.head; if (actor !== eng.player) { eng.player.look = actor.head; } else if (lastOther) eng.player.look = lastOther.head; }
          eng.audio?.duck?.(0.6);
          await ui.line(key && CAST[key] !== undefined ? CAST[key] : who, text, { who: key, auto: auto || undefined, narration: !who }); g.check(); if (me.stop) return;
        }
        talkOff();
        const ch = story.currentChoices; if (!ch.length) break;
        const i = ch.length === 1 && ch[0].text === '' ? 0 : await ui.choice(ch.map(c => c.text)); g.check(); if (me.stop) return;
        story.ChooseChoiceIndex(Math.max(0, Math.min(ch.length - 1, i)));
      }
    } finally {
      talkOff(); end();
      if (this.live === me) {   // still ours: put the stage back. An aside that a scene stopped leaves the scene's stage alone
        this.live = null; eng.gfx.subject = null; ui.lineOff?.(); eng.audio?.duck?.(1); eng.player.look = null; for (const a of eng.actors.list) if (!a.enemy) a.look = null;
        keep(); if (mode === 'auto' && !G.inShot) eng.cam.release();
      }
    }
  }

  // An over-the-shoulder frame of whoever speaks, past the one who listens.
  frame(speaker, listener) {
    const own = speaker.film ?? listener?.film; if (own) return own(speaker, listener);      // someone who does not stand where people stand (the statues on their columns) brings their own framing
    const eng = this.eng, s = speaker.head.clone(); if (speaker.height < 1.2) s.y = speaker.vis.y + speaker.height * 0.6;
    const l = listener && listener !== speaker ? listener.head.clone() : s.clone().add(new THREE.Vector3(Math.sin(speaker.yaw ?? 0), 0, Math.cos(speaker.yaw ?? 0)).multiplyScalar(2.4));
    const d = l.clone().sub(s); d.y = 0; let len = d.length(); if (len < 0.5) { d.set(Math.sin(speaker.yaw ?? 0), 0, Math.cos(speaker.yaw ?? 0)); len = 1; } d.normalize();
    const side = new THREE.Vector3(d.z, 0, -d.x), dist = Math.min(len + 1.5, Math.max(2.6, speaker.height * 1.6));
    for (const sgn of [this.side ?? 1, -(this.side ?? 1)]) {
      const p = s.clone().addScaledVector(d, dist).addScaledVector(side, 0.75 * sgn); p.y = Math.max(s.y, l.y) + 0.12;
      if (!eng.phys.raycast(s, p, { staticOnly: true })) { this.side = sgn; eng.cam.shot(p, s.clone().addScaledVector(side, -0.25 * sgn), { fov: speaker.height > 3 ? 50 : 36, cut: true, move: side.clone().multiplyScalar(0.03 * sgn) }); return true; }
    }
    return false;
  }
}
