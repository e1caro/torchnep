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
const ALIAS = { juan: 'donjuan', viejadelcandil: 'vieja', cabezadelrey: 'cabeza', rey: 'cabeza', giraldillo: 'giganta', hombredepiedra: 'mateo', maeseperez: 'maese', fraylucero: 'lucero', inquisidor: 'lucero', sierpe: 'cuelebre', delospeines: 'ninadelospeines', alguacilortiz: 'ortiz', alguacil: 'ortiz', familiarbenitez: 'benitez', juliocesar: 'cesar', serenodelaalameda: 'sereno' };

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
    let mode = G.inShot ? 'keep' : cam, lastOther = null, speaker = null, spoke = [], faced = null;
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
          // Espe turns to whoever she answers, unless the scene has her doing something else
          const turn = key === 'espe' && !free && lastOther && !eng.player.pose && (eng.player.faceTo == null || eng.player.faceTo === faced) && lastOther.pos.distanceTo(eng.player.pos) < 9;
          if (turn) eng.player.faceTo = faced = Math.atan2(lastOther.pos.x - eng.player.pos.x, lastOther.pos.z - eng.player.pos.z);
          if (mode === 'auto' && actor) this.frame(actor, key === 'espe' ? lastOther : eng.player, turn);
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
      talkOff(); end(); if (faced != null && eng.player.faceTo === faced) eng.player.faceTo = null;
      if (this.live === me) {   // still ours: put the stage back. An aside that a scene stopped leaves the scene's stage alone
        this.live = null; eng.gfx.subject = null; ui.lineOff?.(); eng.audio?.duck?.(1); eng.player.look = null; for (const a of eng.actors.list) if (!a.enemy) a.look = null;
        keep(); if (mode === 'auto' && !G.inShot) eng.cam.release();
      }
    }
  }

  /**
   * A frame of whoever speaks: over the listener's shoulder when there is room for it, and else the best of a dozen other places round the
   * speaker. A place is out when anything solid stands between it and the face. The rest cost more the farther they are from the first choice,
   * the less they see of the face, and for people standing in the way; then the best few are looked at for real (gfx.peek) and pay for
   * whatever fills the picture nearer than the speaker. The camera stays where it is while the same person goes on.
   */
  frame(speaker, listener, turning = false) {
    const own = speaker.film ?? listener?.film; if (own) return own(speaker, listener);      // someone who does not stand where people stand (the statues on their columns) brings their own framing
    const eng = this.eng, P = eng.phys, V3 = THREE.Vector3, h = speaker.height ?? 1.7, b = Math.max(1, h / 1.8), s = speaker.head.clone(); if (h < 1.2) s.y = speaker.vis.y + h * 0.6; if (speaker.kind === 'cabeza') s.y = speaker.vis.y + h * 0.4;   // a stone head: its face, not its crown
    const other = listener && listener !== speaker ? listener : null, yaw = speaker.yaw ?? 0, l = other ? other.head : null, d = l ? new V3(l.x - s.x, 0, l.z - s.z) : new V3(); let len = d.length();
    if (len < 0.5) { d.set(Math.sin(yaw), 0, Math.cos(yaw)); len = l ? 1 : 2.4; } d.normalize(); const top = Math.max(s.y, l && Math.abs(l.y - s.y) < 1 ? l.y : s.y), R = Math.min(len + 1.5, Math.max(2.6, h * 1.6)), wide = h > 3, face = turning ? d.clone() : new V3(Math.sin(yaw), 0, Math.cos(yaw));
    const L = this.last; if (L && L.who === speaker && L.other === other && eng.cam.mode === 'cine' && eng.cam.cine === L.cine && L.s.distanceTo(s) < 0.3 && L.d.dot(d) > 0.9 && L.face.dot(face) > 0.7 && !P.raycast(L.s0, eng.cam.pos)) return true;
    // a head behind a grille or in a niche: a thin solid right in front of the face does not count, the look at the picture will say what it hides
    const s0 = s.clone(), far = s.clone().addScaledVector(d, Math.min(len, 1.6)), a0 = P.raycast(s, far), b0 = a0 && P.raycast(far, s); if (b0 && b0.dist > 0.05 && Math.min(len, 1.6) - a0.dist - b0.dist < 0.5) s0.copy(far).addScaledVector(d, -b0.dist + 0.06);
    const people = [eng.player, ...eng.actors.list].filter(a => a !== speaker && !a.hidden && Math.hypot(a.vis.x - s.x, a.vis.z - s.z) < R + 2), side0 = this.side ?? 1, all = [], v = new V3(), up = new V3(0, 1, 0);
    for (const [deg, dist, lift, cost] of [[Math.atan2(0.75, R) * 57.3, R, 0.12, 0], [32, R * 0.9, 0.1, 0.08], [24, 1.75 * b, 0.06, 0.14], [50, 2.3 * b, 0.1, 0.16], [44, 1.55 * b, 0.05, 0.22], [72, 2.3 * b, 0.1, 0.25], [66, 1.5 * b, 0.05, 0.3], [20, 1.2 * b, 0.02, 0.34], [36, 2.3 * b, 0.9 * b, 0.36], [98, 2.2 * b, 0.12, 0.42], [128, 2.2 * b, 0.12, 0.5], [90, 1.2 * b, 0.05, 0.5], [160, 2.2 * b, 0.12, 0.55]]) for (const sgn of [side0, -side0]) {
      v.copy(d).applyAxisAngle(up, sgn * deg / 57.3); const p = s.clone().addScaledVector(v, dist); p.y = (deg < 40 ? top : s.y) + lift; if (P.raycast(s0, p)) continue;
      let c = cost + (sgn === side0 ? 0 : 0.09) + Math.max(0, 0.3 - v.dot(face)) * 0.7; const fx = (s.x - p.x) / dist, fz = (s.z - p.z) / dist;
      for (const a of people) { const ax = a.vis.x - p.x, az = a.vis.z - p.z, k = (ax * fx + az * fz) / dist; if (Math.abs(a.vis.y + (a.height ?? 1.7) / 2 - p.y) > 0.6 + (a.height ?? 1.7) / 2) continue; if (Math.hypot(ax, az) < 0.62) c += 0.9; else if (k > 0.05 && k < 0.95 && Math.abs(ax * fz - az * fx) < 0.3) c += 0.7; }
      all.push({ c, p, sgn, dist, fov: wide ? 50 : dist < 1.5 * b ? 44 : 36, lat: new V3(v.z, 0, -v.x) });
    }
    if (!all.length) for (let i = 0; i < 16; i++) {   // walled in: the longest free look at the face there is
      v.copy(d).applyAxisAngle(up, i * Math.PI / 8).setY(0.12).normalize(); const hit = P.raycast(s0, s0.clone().addScaledVector(v, 2.2 * b)), room = hit ? hit.dist - 0.25 : 2.2 * b; if (room > 0.55) all.push({ c: 2 - room * 0.5, p: s0.clone().addScaledVector(v, room), sgn: 1, dist: room, fov: room < 1.4 ? 55 : 44, lat: new V3(v.z, 0, -v.x) }); }
    all.sort((x, y) => x.c - y.c); let best = null; const aim = k => s.clone().addScaledVector(k.lat, -0.25 * k.sgn * Math.min(1, k.dist / 2.6));
    for (const k of all.slice(0, 7)) { if (best && best.c <= k.c) break; k.c += this.clutter(k.p, aim(k), s, k.fov, other); if (!best || k.c < best.c) best = k; }
    if (!best) { this.last = null; return false; }
    this.side = best.sgn; eng.cam.shot(best.p, aim(best), { fov: best.fov, cut: true, move: best.lat.clone().multiplyScalar(0.03 * best.sgn), dur: 10 });
    this.last = { who: speaker, other, s, s0, d: d.clone(), face, cine: eng.cam.cine }; eng.gfx.pK = 1; return true;   // the lights of a close shot are there from its first frame
  }
  /** What a picture from p loses to things nearer than the face at s: 0 for a clear view, 2 and more when the face itself is hidden. */
  clutter(p, aim, s, fov, other) {
    const g = this.eng.gfx, w = 48, h = 27, D = p.distanceTo(s); let z; try { z = g.peek(p, aim, fov, other?.char?.root ? [other.char.root] : [], w, h); } catch (e) { return 0; }
    const q = s.clone().project(g._peek.cam), cx = Math.round((q.x * 0.5 + 0.5) * w - 0.5), cy = Math.round((q.y * 0.5 + 0.5) * h - 0.5); let near = 0, mid = 0, hid = 0;
    for (let y = 3; y < h - 3; y++) for (let x = 0; x < w; x++) { const v = z[y * w + x]; if (v < D * 0.6) near++; else if (v < D * 1.15 && Math.abs(x - cx) > 6) mid++; }
    for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= w || Y >= h || z[Y * w + X] < D - 0.45 * Math.max(1, D / 3)) hid++; }
    const n = w * (h - 6); return near / n * 1.8 + mid / n * 0.6 + (hid > 5 ? 2 : hid * 0.06);
  }
}
