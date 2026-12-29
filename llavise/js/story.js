// Dialogue, written in ink and played by inkjs. Each chapter has its own script (story/<id>.ink, compiled to
// story/<id>.json by tools/build_story.mjs; if the compiled file is missing the ink is compiled here).
// A line is "Speaker: text"; a line with no speaker is narration. Tags on a line direct the scene:
//   # sfx:door   # music:abajo   # pose:madeja:kneel   # pose:madeja   # face:madeja:espe   # look:lagarto:@espe
//   # shot:camA:@madeja:40   # cam:auto   # cam:free   # wait:1.2   # shake:0.4   # fx:seal:gate   # auto:2.5
//   # flag:name   # codex:id   # give:orange:2   # walk:madeja:door   # hide:chiflo   # show:chiflo   # door:gate:open
import { Story, Compiler } from 'inkjs';
import { Plano } from './encuadre.js';

export const CAST = {
  espe: 'Espe', madeja: 'Madeja', lagarto: 'El Lagarto', giganta: 'La Giganta', amolao: 'Don Amolao', chiflo: 'El Chiflo', vieja: 'La Vieja del Candil',
  mateo: 'Mateo', cabeza: 'La Cabeza del Rey', susona: 'Susona', cuelebre: 'El Cuélebre', paqui: 'Paqui', folk: '',
  maese: 'Maese Pérez', lucero: 'Fray Lucero', tieso: 'El Tieso', remedios: 'La Remedios', ortiz: 'Alguacil Ortiz', benitez: 'Familiar Benítez',
  hercules: 'Hércules', cesar: 'Julio César', sereno: 'El Sereno', leonuno: 'León Uno', leondos: 'León Dos',
};
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(el|la|don|dona|fray) (?=\S)/, m => m === 'fray ' ? 'fray' : '').replace(/[^a-z0-9]/g, '');
const ALIAS = { juan: 'donjuan', viejadelcandil: 'vieja', cabezadelrey: 'cabeza', rey: 'cabeza', giraldillo: 'giganta', hombredepiedra: 'mateo', maeseperez: 'maese', fraylucero: 'lucero', inquisidor: 'lucero', sierpe: 'cuelebre', delospeines: 'ninadelospeines', alguacilortiz: 'ortiz', alguacil: 'ortiz', familiarbenitez: 'benitez', juliocesar: 'cesar', serenodelaalameda: 'sereno' };

export class StoryBook {
  constructor(eng) { this.eng = eng; this.books = {}; this.plano = new Plano(eng); }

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
    // mode: 'auto' frames whoever speaks; 'keep' leaves the scene's own shot for as long as it shows the one who speaks (a shot of a thing gets one line), and frames them after that
    const held0 = !!G.inShot; let mode = G.inShot ? 'keep' : cam, spoke = [], prev = null, fresh = true, took = null, count = 0; const PL = eng.player, plano = this.plano, NEAR = 9, held = new Set(), near = a => a && !a.hidden && a.pos.distanceTo(PL.pos) < NEAR && Math.abs(a.pos.y - PL.pos.y) < 4;
    // whoever is far but talks with somebody there, or stands in her sight, is seen too, as in two pictures of a telephone call; a voice from behind a wall is not
    const afar = a => a && !a.hidden && a.pos.distanceTo(PL.pos) < 45 && ((prev && prev !== PL && prev !== a && prev.pos.distanceTo(a.pos) < NEAR) || crowd.some(b => b !== a && b.pos.distanceTo(a.pos) < 6) || !eng.phys.raycast(PL.head, a.head, { staticOnly: true }));
    const crowd = free ? [] : this.cast(story, knot).map(k => k === 'espe' ? null : eng.actors.get(k)).filter(a => a && !a.hidden && !near(a));
    const here = free ? [] : this.cast(story, knot).map(k => k === 'espe' ? PL : eng.actors.get(k)).filter(a => a === PL || near(a)), others = here.filter(a => a !== PL);
    if (!free) { plano.strike(); PL.room = others.length ? { with: new Set(others), r: 1.15 } : null; }
    // the picture for this line. voice: whoever speaks is not here (a telephone, a tube): then it is she who is seen, listening
    const picture = (a, b, open) => { if (free || eng.fast === 'blind') return; const own = mode === 'keep'; if (own && !took && (plano.seen(a) || (G.inShot && (fresh === 'tag' || (fresh && (eng.cam.cine?.t ?? 9) < 1))))) return; const was = own && !took && G.inShot && eng.cam.mode === 'cine' ? eng.cam.cine : null; if (plano.frame(a, b, { open }) && own) took ??= { was }; };
    const talkOff = () => { for (const a of spoke) a.setTalk?.(false), a.talk = false; spoke = []; };
    me.quiet = talkOff;
    try {
      for (;;) {
        while (story.canContinue) {
          const raw = story.Continue().trim(), tags = story.currentTags ?? []; let auto = 0;
          for (const t of tags) { const [k, a, b, c] = t.split(':').map(s => s.trim()); if (k === 'auto') auto = +a || 2.5; else if (k === 'cam') { mode = a === 'free' ? 'keep' : a; took = null; } else { const r = G.tag(g, k, a, b, c); if (k === 'shot') { mode = 'keep'; fresh = 'tag'; took = null; plano.reset(); } if (k === 'face' || k === 'look') held.add((a === 'espe' ? PL : eng.actors.get(a))); if (r?.then) { await r; g.check(); if (me.stop) return; } } }
          if (!raw) continue;
          const m = /^([^:]{1,28}):\s+(.*)$/s.exec(raw); let who = '', text = raw, key = null;
          if (m && !/^(https?|\d+)$/.test(m[1])) { who = m[1].trim(); text = m[2]; key = ALIAS[norm(who)] ?? norm(who); }
          talkOff();
          const actor = key === 'espe' ? eng.player : (key ? eng.actors.get(key) : null);
          if (actor) { actor.talk = true; spoke.push(actor); eng.gfx.subject = actor; }
          // They talk to somebody: to whoever spoke before, and else to her; she, to whoever is to speak next.
          let to = null; if (actor && !free) { to = prev && prev !== actor && near(prev) && prev.pos.distanceTo(actor.pos) < NEAR ? prev : actor === PL ? others[0] ?? null : near(actor) ? PL : crowd.find(b => b !== actor && b.pos.distanceTo(actor.pos) < 6) ?? null; this.pair = { who: actor, other: to }; }
          if (to) {
            if (!held.has(actor)) plano.turn(actor, to); if (!held.has(to)) plano.turn(to, actor); for (const a of here) if (a !== actor && a !== to && !held.has(a)) plano.turn(a, actor, 0.9);
          }
          if (key && (!actor || (actor !== PL && !near(actor) && !actor.film && !afar(actor)))) { if (!free && key !== 'espe') picture(PL, null, false); } else if (actor) picture(actor, to, count === 0); else if (!count && others.length && mode === 'auto') picture(others[0], PL, true);
          count++; fresh = false; held.clear();
          // and eyes follow whoever speaks, wherever they go
          if (actor) { const at = () => actor.head; for (const a of eng.actors.list) if (!a.isFolk && a !== actor && a.pos.distanceTo(actor.pos) < NEAR) a.look = at; if (actor !== PL) { if (near(actor)) PL.look = at; } actor.look = to ? () => to.head : actor.look; prev = actor; }
          eng.audio?.duck?.(0.6);
          await ui.line(key && CAST[key] !== undefined ? CAST[key] : who, text, { who: key, auto: auto || (free ? Math.min(5, 0.9 + text.length * 0.032) : undefined), narration: !who, suelta: free });   // what is said while she walks goes by itself: it never waits for a key, nor takes one from the game
          g.check(); if (me.stop) return;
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
        keep(); if (!free) { const mine = plano.last?.cine; plano.strike(); if (mine && eng.cam.cine === mine) { if (took?.was && G.inShot) { eng.cam.cine = took.was; eng.cam.mode = 'cine'; eng.cam.fresh = true; } else if (!G.inShot) eng.cam.release(); } if (!held0 && G.inShot && !G.inCine) { G.inShot = false; eng.cam.release(); } }   // a picture that the talk itself asked for ends with it: nobody else would let go of the camera, and she would walk off out of sight
      }
    }
  }

  /** Who speaks in this knot, in order: [names]. */
  cast(story, knot) {
    const out = [], walk = (c, d) => { if (!c || d > 14) return; if (typeof c.value === 'string') { const m = /^([^:]{1,28}):\s/.exec(c.value); if (m) { const k = ALIAS[norm(m[1])] ?? norm(m[1]); if (!out.includes(k)) out.push(k); } } for (const x of c.content ?? []) walk(x, d + 1); for (const x of c.namedContent?.values?.() ?? []) if (!(c.content ?? []).includes(x)) walk(x, d + 1); };
    try { walk(story.KnotContainerWithName(knot.split('.')[0]), 0); } catch (e) { /* an odd knot: nobody is staged beforehand */ } return out;
  }
}
