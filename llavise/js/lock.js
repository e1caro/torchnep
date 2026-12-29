// Lock picking. Every family of lock is a small simulation (step) with its own rules and its own picture (draw); one controller gives them
// all the same two hands: the TENSION (T, 0..1, the lever) and the PICK (which part, x, and how far it is pushed, want).
//   pines     pin tumblers: find the pin that binds, lift it to the click; spools and serrated pins lie, and want the tension eased
//   guardas   warded lock: turn a smoked blank key until it scrapes a plate, feel along for the slot, let it through
//   palancas  lever lock: every lever at its own height at once, and they sag; then pull hard on the bolt
//   candao    padlock: strike it, and pull the shackle as the pins cross the line; then strike again with just the right force
//   oido      organ lock: blow, and tune each pipe until it stops beating against the note the lock asks for
//   cadena    the chain of the Torre del Oro (chapter 11): the river pulls; brace for each wave, work the bolts in between
//   trece     the thirteenth gate (chapter 12): the organ plays a phrase, answer it in time, with the breath each note asks for
// The simulations know nothing of the DOM, so tests/lock_solve.mjs can play them all in node.
// BOOK, below, sets type and difficulty of every lock in the game. All text the player reads is andaluz (STORY.md).
import { clamp, damp, lerp, rng, store } from './core.js';
import { rotulo, losa } from './azulejo.js';

const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const SCALE = [0, 2, 3, 5, 7, 9, 10, 12].map(s => s + 2);          // D dorian, in semitones above C4
const PITCH = st => Math.pow(2, Math.round(st * 2) / 24);             // to the quarter tone: the synth keeps each pitch it has made

/** Every lock in the game: <chapter>/<name> for the ones a chapter calls, <district>/<door id> for doors. d: difficulty 1..5. */
export const BOOK = {
  'ch01/encarna': { family: 'pines', d: 1, lesson: true, types: 'nn', picks: 5 },
  'ch01/postigo': { family: 'pines', d: 1, types: 'nsn', timeK: 2 },
  'santacruz/postigo': { family: 'pines', d: 1, types: 'nsn' },
  'santacruz/trastero': { family: 'pines', d: 2, types: 'nrs' },
  'ch02/casa': { family: 'pines', d: 2, types: 'nnnnn', refuse: true },
  'jueves/trastero': { family: 'candao', d: 1 },
  'jueves/corral': { family: 'candao', d: 2 },
  'ch03/arco': { family: 'guardas', d: 1, timeK: 1.8 },
  'ch03b/arca': { family: 'palancas', d: 1 },
  'jueves/muerte': { family: 'guardas', d: 1 },
  'muerte/atajoA': { family: 'guardas', d: 2 },
  'muerte/atajoB': { family: 'guardas', d: 2 },
  'muerte/atajoC': { family: 'palancas', d: 1 },
  'muerte/alacena': { family: 'palancas', d: 2 },
  'banos/aljibe': { family: 'candao', d: 2 },
  'ch05/cadena': { family: 'candao', d: 2, timeK: 1.7 },
  'banos/almacen': { family: 'palancas', d: 2 },
  'santaines/plomos': { family: 'guardas', d: 2 },
  'santaines/iglesia': { family: 'guardas', d: 3 },
  'santaines/dulces': { family: 'palancas', d: 2 },
  'ch06/secreto': { family: 'oido', d: 1 },
  'santaines/claustro': { family: 'oido', d: 2 },
  'santaines/voz': { family: 'oido', d: 2 },
  'ch06/voz_humana': { family: 'oido', d: 3 },
  'santaines/rio': { family: 'palancas', d: 3 },
  'ch07/obras': { family: 'candao', d: 3 },
  'triana/cuarto': { family: 'pines', d: 3, types: 'srs' },
  'triana/postigo': { family: 'palancas', d: 3 },
  'castillo/lacres': { family: 'palancas', d: 3 },
  'castillo/decomisos': { family: 'guardas', d: 3 },
  'ch08/mateo': { family: 'candao', d: 4 },
  'ch08b/sopa': { family: 'guardas', d: 3 },
  'ch08b/campanilla': { family: 'palancas', d: 3 },
  'ch08b/rio': { family: 'oido', d: 3 },
  'caridad/ropero': { family: 'candao', d: 3 },
  'giralda/torre': { family: 'guardas', d: 4 },
  'giralda/capilla': { family: 'oido', d: 3 },
  'giralda/reja': { family: 'pines', d: 3, types: 'nsrs', timeK: 1.7 },
  'giralda/alacena': { family: 'palancas', d: 4 },
  'sierpes/armario': { family: 'pines', d: 4, types: 'rsrs' },
  'ch10c/ventanilla': { family: 'pines', d: 3, types: 'rsns', timeK: 1.4 },
  'ch10c/baul': { family: 'guardas', d: 3 },
  'arenal/aduana': { family: 'palancas', d: 4 },
  'ch11/1': { family: 'pines', d: 4, types: 'srr', timeK: 1.5 },
  'ch11/2': { family: 'candao', d: 4, timeK: 1.6 },
  'ch11/3': { family: 'guardas', d: 5, timeK: 1.7 },
  'ch11/4': { family: 'cadena', d: 5, timeK: 2 },
  'ch12/3': { family: 'trece', d: 3 },
  'ch12/4': { family: 'trece', d: 4 },
  'ch12/5': { family: 'trece', d: 5 },
  'ch12/cerrar': { family: 'trece', d: 4 },
  'ch12b/casa': { family: 'pines', d: 2, types: 'nnn' },
};
const BY_KIND = { hierro: 'guardas', bronce: 'palancas', plata: 'palancas', abajo: 'guardas' };

const METAL = {
  hierro: { name: 'hierro', body: ['#4b4e5a', '#1a1b23'], plug: ['#9095a1', '#474a54'], glow: '255,180,94' },
  bronce: { name: 'bronce', body: ['#94703c', '#3d2b16'], plug: ['#d0a75c', '#735829'], glow: '255,180,94' },
  plata: { name: 'plata', body: ['#8f98a6', '#3b414d'], plug: ['#e3e8ee', '#868e9b'], glow: '255,200,120' },
  abajo: { name: 'Abajo', body: ['#2f7566', '#0c2622'], plug: ['#5aa48c', '#1d483d'], glow: '63,214,194' },
};

// ===================================================================== simulations
/** o: { n, d, skill, r, types, lesson, refuse, reverse, notes, ease, picks }. env: sfx(name, vol, pitch), note(semitones, vol), noise(metres), buzz(ms), shake(). */
class Lock {
  constructor(o, env) {
    this.o = o; this.env = env; this.n = o.n; this.d = o.d; this.skill = o.skill; this.r = o.r; this.t = 0; this.T = 0; this.cur = 0; this.x = 0; this.want = 0; this.down = false;
    this.stress = 0; this.picks = o.picks ?? 3 + (o.skill > 1 ? 1 : 0); this.done = false; this.lost = false; this.got = 0; this.msg = null; this.msgT = 0; this.gap = 0; this.fresh = 0;
    this.kind = 1 + 0.16 * o.skill + 0.2 * (o.ease ?? 0);          // how much the lock forgives: bought picks, and failing this same lock before
  }
  say(text, sec = 2.6) { this.msg = text; this.msgT = sec; }
  base() { return 0; }
  press() {} release() {}
  strain(k, dt) { this.stress += k * dt / (1 + 0.35 * this.o.skill); if (this.stress >= 1) this.snap(); }
  snap() {
    this.stress = 0; this.picks--; this.gap = 0.7; this.want = 0; this.env.sfx('pin_fail', 1.3, 0.6); this.env.sfx('pin_set', 0.8, 0.5); this.env.noise(12); this.env.buzz([30, 40, 60]); this.env.shake();
    if (this.picks <= 0) { this.lost = true; this.say('Era la última ganzúa.'); } else this.say(this.picks === 1 ? 'Se ha partío. Te queda una.' : `Se ha partío. Te quedan ${this.picks}.`);
    this.broke?.();
  }
  /** One step of time. in: { T, x (0..1), want (0..1 and over), down } */
  step(dt, i) {
    this.t += dt; this.T = i.T; this.x = i.x; this.down = i.down; this.want = i.want; this.msgT -= dt; if (this.msgT <= 0) this.msg = null; this.gap = Math.max(0, this.gap - dt);
    this.stress = Math.max(0, this.stress - dt * 0.3); if (this.done || this.lost) return;
    if (!(this.down && this.grips)) { const k = clamp(i.x * this.n - 0.5, 0, this.n - 1); if (Math.abs(k - this.cur) > 0.6) this.cur = Math.round(k); }
    if (this.gap > 0) this.want = 0; this.run(dt);
  }
  hint() { return this.msg ?? this.status(); }
  win() { if (this.done) return; this.done = true; this.env.buzz([20, 30, 60]); }
}

const EASE = 0.38, FIRM = 0.7;
class Pines extends Lock {
  static zones = [[0, 0.14, 'off', 'Suelta'], [0.14, EASE, 'soft', 'Floja'], [EASE, FIRM, 'ok', 'Firme'], [FIRM, 1, 'hot', 'Bruta']];
  static how = ['La **tensión** gira la cerradura. El **pasador** que agarra es el único que se deja poner: tantea hasta dar con él.', 'Súbelo despacito hasta el **clic** y para. Si te pasas, afloja y vuelve a empezar con ese.', 'Si la cerradura gira un pelo y el pasador se atranca, es un **carrete**: te está mintiendo. Afloja una mijita, sin soltar, y sigue subiendo.'];
  constructor(o, env) {
    super(o, env); const r = o.r, n = o.n, ty = (o.types || '').padEnd(n, 'n'); this.grips = true; this.refused = 0; this.dropT = 0.14 + 0.012 * (o.d - 1); this.sagT = 0;
    this.P = Array.from({ length: n }, (_, i) => { const type = ty[i], need = r.range(type === 'n' ? 0.36 : 0.56, 0.82); return { type, need, y: 0, set: false, over: false, fake: type === 's' ? need - 0.23 : 0, stuck: false, past: type !== 's', cuts: type === 'r' ? [need - 0.33, need - 0.2, need - 0.1] : [], cut: 0, felt: 0, flash: 0, bad: 0 }; });
    this.order = P_shuffle(n, r); if (o.lesson && n > 1) this.order = [1, 0, ...this.order.filter(i => i > 1)];
    this.slack = (o.lesson ? 0.24 : 0.15 - 0.012 * o.d) * this.kind; this.turn = 0; this.hold = 0;
  }
  base() { const p = this.P[this.cur]; return p.set ? 0 : p.y; }
  get bind() { return this.order.find(i => !this.P[i].set) ?? -1; }
  drop(p, why) { p.set = false; p.stuck = false; p.past = p.type !== 's'; p.cut = 0; p.over = false; p.bad = 0.8; this.got = this.P.filter(q => q.set).length; this.env.sfx('pin_fail', 0.45, 1.2); if (why) this.say(why); }
  run(dt) {
    const T = this.T, P = this.P, b = this.bind, e = this.env, jam = P.some(p => p.over);
    for (const p of P) { p.flash = Math.max(0, p.flash - dt * 3); p.bad = Math.max(0, p.bad - dt * 2); }
    if (T < this.dropT) { this.sagT += dt; if (this.sagT > 0.16) { this.sagT = 0; const p = P[[...this.order].reverse().find(i => P[i].set || P[i].stuck || P[i].cut)] ; if (p) { this.drop(p, this.got ? 'Sin tensión se caen. Déjala por lo menos floja.' : null); e.noise(3); } } } else this.sagT = 0;
    P.forEach((p, i) => {
      if (p.over && T < 0.3) { this.drop(p, 'Ya ha caío. Otra vez, más despacito.'); }
      if (i === this.cur && this.want > 0.02) return;
      const rest = p.set || p.over ? p.y : T < this.dropT ? 0 : p.stuck ? p.fake : p.cut ? p.cuts[p.cut - 1] : 0; p.y = damp(p.y, rest, 20, dt); if (p.y < 0.02) p.felt = 0;
    });
    const p = P[this.cur]; this.hold = Math.max(0, this.hold - dt);
    if (this.want > 0.02 && !p.over) {
      if (p.set) { if (this.want > 0.3) this.strain(0.25 * T, dt); }
      else if (this.cur !== b || T < this.dropT || jam) {                                // springy: it is not this one
        p.y += clamp(Math.min(this.want, 0.9) - p.y, -5 * dt, 3.4 * dt);
        if (!p.felt && p.y > 0.05) { p.felt = 1; this.fresh = 1; e.sfx('pin_tick', 0.5, 1.5); if (this.o.notes) e.note(SCALE[this.cur % 8] + 0.5, 0.3); if (jam) this.say('Hay uno pasao que lo traba to. Afloja.'); else if (T < this.dropT) this.say('Sin tensión bailan tos. Tira primero de la palanca.'); else this.say(this.o.skill ? `Baila. La ganzúa se va pa ${b < this.cur ? 'la izquierda' : 'la derecha'}.` : 'Ese baila: no es el que agarra.'); }
      } else {                                                                            // it binds: stiff, and it can be set
        if (p.felt !== 2) { p.felt = 2; e.sfx('pin_tick', 0.9, 0.7); e.buzz(10); if (this.o.notes) e.note(SCALE[this.got % 8], 0.5); this.say('Ese agarra. Súbelo despacito.'); }
        const force = Math.max(0, this.want - p.y - 0.22), v = lerp(1.05, 0.4, T);
        if (this.hold <= 0) {
          let top = 2; if (!p.past) top = p.fake; 
          const was = p.y; p.y = p.y > this.want ? Math.max(this.want, p.y - 4 * dt) : Math.min(this.want, p.y + v * dt, top);
          if (T > FIRM && p.y > was) this.strain((T - FIRM) * 6, dt); if (force > 0) this.strain(force * (0.3 + T) * 1.5, dt);
          if (p.cut < p.cuts.length && p.y >= p.cuts[p.cut]) { p.cut++; this.hold = 0.1; e.sfx('pin_set', 0.4, 1.7); e.buzz(6); this.say('Clic chico y no ha girao na: es un dentao. Sigue.'); }
          if (!p.past && p.y >= p.fake - 0.004) {
            if (!p.stuck) { p.stuck = true; p.flash = 0.5; e.sfx('pin_set', 0.9, 0.72); e.buzz(16); e.noise(3); this.hold = 0.12; this.say('Ha girao un pelo y se ha atrancao: un carrete. Afloja una mijita.', 4); }
            else if (T <= EASE) { p.past = true; p.stuck = false; e.sfx('pin_tick', 1, 0.55); this.say('Ya pasa. Sigue, sigue...'); if (this.d >= 3 && T < this.dropT + 0.05) { const q = this.order.map(i => P[i]).filter(x => x.set).pop(); if (q) this.drop(q, 'Has aflojao de más y se ha caío otro.'); } }
            else this.strain((0.18 + T) * 0.8, dt);
          }
          if (this.o.refuse && this.got >= 1 && p.need - p.y < 0.16) { p.y = 0; p.bad = 1; this.refused++; this.want = 0; this.gap = 0.45; p.need = clamp(p.need + (this.refused % 2 ? 0.1 : -0.14), 0.4, 0.9); this.order.push(this.order.splice(this.order.indexOf(this.cur), 1)[0]); e.sfx('pin_fail', 0.9, 1.1); e.buzz(30); this.say(['Se ha apartao. El pasador se ha apartao.', 'Otra vez. Le das y se quita.', 'No quiere. Esta cerradura no te quiere.', 'Pero si es tu puerta...'][Math.min(3, this.refused - 1)], 4); if (this.refused >= 5) this.lost = true; return; }
          if (p.past && p.y >= p.need) { p.set = true; p.y = p.need; p.flash = 1; this.hold = 0.24; this.got++; e.sfx('pin_set', 1, 1); if (this.o.notes) e.note(SCALE[(this.got - 1) % 8], 0.7); e.buzz(18); if (T > 0.6) e.noise(3); this.say(this.got >= this.n ? '' : ['Clic. Suelta y busca el siguiente.', 'Otro. Ahora agarra uno distinto.', 'Ea. Sigue tanteando.'][(this.got - 1) % 3]); if (this.got >= this.n) return this.win(); }
        }
      }
      // pushed on past the click
      if (p.set && this.hold <= 0 && this.want > p.need + this.slack) { p.set = false; p.over = true; p.y = Math.min(1, p.need + 0.16); p.bad = 1; this.got--; e.sfx('pin_fail', 1, 0.9); e.noise(7); e.buzz(40); e.shake(); this.say('Te has pasao. Afloja hasta que caiga.', 4); }
    }
    this.turn = damp(this.turn, this.got * 0.05 + (P.some(q => q.stuck) ? 0.16 : 0) - (P[this.cur].stuck && this.want > P[this.cur].fake + 0.05 ? 0.05 : 0) + T * 0.02, 14, dt);
  }
  broke() { const p = this.P[this.cur]; if (!p.set) { p.y = 0; p.stuck = false; p.past = p.type !== 's'; p.cut = 0; } }
  status() {
    const T = this.T, P = this.P; if (P.some(p => p.over)) return 'Uno se ha pasao. Afloja la tensión hasta que caiga.'; if (P.some(p => p.stuck)) return 'Hay un carrete atrancao: tensión floja, sin soltar, y pa arriba.';
    if (T < this.dropT) return this.o.lesson ? '**Uno.** Dale tensión con la palanca, hasta «firme».' : 'Dale tensión.'; if (T > FIRM) return 'Mucha fuerza es esa. Así se parten.';
    if (this.o.lesson && !this.got) return this.fresh ? '**Tres.** Prueba el otro. El que agarra va duro: súbelo hasta el clic.' : '**Dos.** Ve a un pasador y empújalo. Uno baila y el otro agarra.';
    if (this.o.lesson) return '**Cuatro.** Suelta y busca el que agarra ahora. Quieta en el clic.'; return this.o.refuse && this.got ? 'Tantea...' : 'Tantea: ¿cuál agarra?';
  }
}
function P_shuffle(n, r) { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } if (n > 2 && a.every((v, i) => v === i)) a.reverse(); return a; }

class Guardas extends Lock {
  static zones = [[0, 0.12, 'off', 'Vuelve'], [0.12, 0.45, 'ok', 'Suave'], [0.45, FIRM, 'soft', 'Fuerte'], [FIRM, 1, 'hot', 'Bruta']];
  static how = ['Cerradura vieja, de **guardas**: chapas fijas, cada una con su hueco. La **llave ahumá** se mancha donde roza, y así las ves.', 'Gira **suave** con la palanca hasta que roce. Luego mueve la llave a los laos y escucha: el roce se afina cerca del hueco.', 'Si topas con un **diente**, afloja un momento pa saltarlo. Si sueltas mucho, la llave se vuelve.'];
  constructor(o, env) {
    super(o, env); const r = o.r, n = o.n; this.dep = 0.5; this.a = 0; this.hit = -1; this.was = -1; this.pass = 0; this.scr = 0; this.w = (0.125 - 0.009 * o.d) * this.kind; this.soot = []; this.pocket = false; let last = 0.5;
    this.G = Array.from({ length: n }, (_, i) => {
      let g; do g = r.range(0.08, 0.92); while (Math.abs(g - last) < 0.24); const teeth = []; const k = o.d <= 1 ? (i ? 1 : 0) : Math.min(2, 1 + (o.d > 2)); for (let j = 0; j < k; j++) { const s = lerp(last, g, k === 1 ? 0.5 : j ? 0.72 : 0.3); teeth.push(s); }
      let blind = null; if (o.d >= 2 && i > 0) { for (let q = 0; q < 20 && blind == null; q++) { const b = r.range(0.06, 0.94); if (Math.abs(b - g) > 0.2 && teeth.every(s => Math.abs(b - s) > 0.07)) blind = b; } }
      const G = { g, teeth, blind, seen: false, seenB: false, drift: o.d >= 4 && i % 2 ? 0.05 : 0, ph: r() * 6 }; last = g; return G; });
  }
  gx(i) { const G = this.G[i]; return clamp(G.g + (G.drift ? Math.sin(this.t * 0.9 + G.ph) * G.drift : 0), 0.05, 0.95); }
  run(dt) {
    const T = this.T, e = this.env, n = this.n, i = this.pass, G = this.G[i], touch = this.hit >= 0; let to = clamp(this.x) - this.dep, moved = 0;
    if (Math.abs(to) > 0.004) {
      const v = touch ? lerp(0.75, 0.06, T) : this.a % 1 > 0.08 || this.pocket ? 0.9 : 1.1; let d = clamp(to, -v * dt, v * dt), nx = this.dep + d;
      if (touch || this.a - i > 0.82) for (const s of G?.teeth ?? []) if ((this.dep - s) * (nx - s) < 0 || Math.abs(nx - s) < 0.012) { if (this.a - i > 0.82) { nx = s + Math.sign(this.dep - s) * 0.013; if (Math.abs(this.dep - nx) > 0.002 || !G['t' + s]) { if (!G['t' + s]) { G['t' + s] = 1; e.sfx('pin_tick', 1, 0.6); e.buzz(12); this.say('Un diente. Afloja pa saltarlo.'); } } this.strain(0.25 * T, dt); } }
      if (this.pocket) nx = clamp(nx, G.blind - this.w * 0.4, G.blind + this.w * 0.4);
      if (this.pass > 0 && this.a - i < 0.06 && !this.pocket) nx = clamp(nx, this.gx(i - 1) - this.w * 0.4, this.gx(i - 1) + this.w * 0.4);
      moved = Math.abs(nx - this.dep); this.dep = clamp(nx);
    }
    if (touch && moved > 0) {                                                           // scraping along a plate
      this.scr += moved; this.strain(T * T * moved / dt * 1.1, dt); if (this.scr > 0.028) { this.scr = 0; const near = clamp(1 - Math.abs(this.dep - this.gx(i)) / 0.5); this.mark(i, this.dep); if (this.o.notes) e.note(2 + 12 * near * near, 0.22 + 0.2 * near); else e.sfx('pin_tick', 0.35 + 0.4 * near, 0.6 + 1.3 * near * near); if (T > 0.5) e.noise(4 + 6 * T); }
    }
    const lim = this.pocket ? i + 1.3 : i + 0.97; this.hit = -1;
    if (T > 0.12) {
      const v = (T - 0.08) * 1.5; this.a += v * dt;
      if (this.a >= lim) {
        this.a = lim;
        if (this.pocket) { if (!this.deaf) { this.deaf = true; e.sfx('pin_tick', 1, 0.5); e.noise(3); this.say('Bolsillo ciego. Suelta y vuelve pa atrás.', 3.5); } if (T > FIRM) this.strain((T - 0.5) * 1.4, dt); return; }
        this.hit = i; if (this.was !== i) { this.was = i; this.mark(i, this.dep); e.sfx('pin_tick', 0.6 + T, 0.8); e.buzz(8 + T * 24); if (v > 0.75) { e.noise(10); e.sfx('pin_fail', 0.8, 0.8); this.stress += 0.16; e.shake(); this.say('Más suave, que eso lo oye medio barrio.'); } }
        if (Math.abs(this.dep - this.gx(i)) < this.w / 2) { G.seen = true; this.pass++; this.got = this.pass; this.was = -1; this.hit = -1; e.sfx('pin_set', 1, 0.85); e.buzz(18); if (this.o.notes) e.note(SCALE[(this.pass - 1) % 8], 0.6); if (this.pass >= n) { this.a = n + 0.3; return this.win(); } this.say(['Por ahí. Una chapa menos.', 'Ea, dentro.', 'Otra. Sigue suave.'][this.pass % 3]); }
        else if (G.blind != null && Math.abs(this.dep - G.blind) < this.w * 0.4) { this.pocket = true; this.deaf = false; G.seenB = true; e.sfx('pin_set', 0.6, 1.25); }
        else if (T > FIRM) this.strain((T - 0.55) * 1.5, dt);
      }
    } else {
      this.was = -1; this.a -= (0.35 + (0.12 - T) * 6) * dt;
      if (this.pocket && this.a < i + 0.8) { this.pocket = false; this.say('Ya está fuera. Por ese lao no era.'); }
      const stop = i; if (this.a < stop - 0.02) { if (i > 0) { this.pass--; this.got = this.pass; this.a = i - 0.2; e.sfx('pin_fail', 0.5, 1); this.say('Has soltao mucho y se ha vuelto una chapa.'); } else this.a = 0; }
    }
  }
  mark(i, d) { if (!this.soot.some(s => s.i === i && Math.abs(s.d - d) < 0.02)) this.soot.push({ i, d }); if (Math.abs(d - this.gx(i)) < this.w * 1.2 + 0.05 * this.o.skill) this.G[i].seen = true; }
  status() { if (this.pocket) return 'Bolsillo ciego: suelta y vuelve pa atrás.'; if (this.T < 0.12) return this.a > 0.1 ? 'La llave se está volviendo.' : 'Gira suave con la palanca.'; if (this.T > FIRM) return 'Así la doblas. Más suave.'; return this.hit >= 0 ? 'Roza. Muévela a los laos: el roce se afina cerca del hueco.' : 'Girando...'; }
}

class Palancas extends Lock {
  static zones = [[0, 0.1, 'off', 'Suelta'], [0.1, 0.45, 'soft', 'Ligera'], [0.45, 0.84, 'ok', 'Firme'], [0.84, 1, 'pull', 'Tirón']];
  static how = ['Cerradura de **palancas**: cada una tiene su altura, y hace falta que estén toas en su sitio **a la vez**.', 'Súbelas de una en una hasta notar la **muesca**. Con la tensión ligera corren pero se resbalan; con la firme aguantan pero van duras.', 'La que más resbala, la última. Cuando estén toas, **tirón** hasta arriba. Si subes una de más, salta el chivato.'];
  constructor(o, env) {
    super(o, env); const r = o.r, n = o.n; this.grips = true; this.w = (0.155 - 0.012 * o.d) * this.kind; const sag = P_shuffle(n, r); this.armed = true; this.jam = 0; this.bolt = 0;
    this.P = Array.from({ length: n }, (_, i) => ({ y: 0, g: r.range(0.34, 0.74), sag: (0.012 + 0.012 * o.d) * (0.35 + 1.3 * sag[i] / Math.max(1, n - 1)) / (1 + 0.25 * o.skill), rank: sag[i], known: false, inn: false, flash: 0, bad: 0 }));
  }
  base() { return this.P[this.cur].y; }
  ok(p) { return Math.abs(p.y - p.g) < this.w / 2; }
  run(dt) {
    const T = this.T, e = this.env, P = this.P;
    for (const p of P) { p.flash = Math.max(0, p.flash - dt * 3); p.bad = Math.max(0, p.bad - dt * 2); }
    if (this.jam) { if (T < 0.1) { this.jam -= dt; for (const p of P) p.y = damp(p.y, 0, 9, dt); if (this.jam <= 0) { this.jam = 0; e.sfx('pin_tick', 1, 0.8); this.say('Chivato quitao. Otra vez.'); } } return; }
    P.forEach((p, i) => { if (i === this.cur && this.down && this.gap <= 0) return; p.y = Math.max(0, p.y - (T < 0.1 ? 0.7 : p.sag * clamp((0.8 - T) * 2.6, 0.06, 1.6)) * dt); });
    const p = P[this.cur];
    if (this.down && this.gap <= 0) {
      const v = lerp(1.2, 0.1, clamp(T)), was = p.y, dy = clamp(this.want - p.y, -v * 1.4 * dt, v * dt); p.y = clamp(p.y + dy); if (this.want - p.y > 0.25) this.strain((this.want - p.y) * T * 1.6, dt);
      if ((was - (p.g - this.w / 2)) * (p.y - (p.g - this.w / 2)) < 0 && dy > 0) { p.known = true; p.flash = 1; e.sfx('pin_set', 0.8, 0.8 + 0.06 * this.cur); if (this.o.notes) e.note(SCALE[this.cur % 8], 0.5); e.buzz(16); this.say(this.got + 1 >= this.n ? 'Muesca. ¡Ahora el tirón!' : 'Muesca. Ahí, quieta.'); }
      if (p.y > p.g + this.w / 2 + 0.11 * this.kind) { this.jam = 0.35; p.bad = 1; e.sfx('pin_fail', 1.2, 0.7); e.noise(9); e.buzz(50); e.shake(); this.say('Ha saltao el chivato. Suelta la tensión del to.', 4); return; }
    }
    this.got = P.filter(q => this.ok(q)).length; for (const q of P) { const k = this.ok(q); if (q.inn && !k) { e.sfx('pin_tick', 0.6, 0.7); q.bad = 0.5; } q.inn = k; }
    this.bolt = damp(this.bolt, T > 0.84 ? 0.3 : T * 0.12, 16, dt); if (T < 0.7) this.armed = true;
    if (T > 0.84 && this.armed) {
      this.armed = false; if (this.got >= this.n) return this.win();
      let k = 0; for (const q of P) if (!this.ok(q)) { q.bad = 1; q.y = Math.max(0, q.y - 0.3); k++; } this.stress += 0.12; e.sfx('pin_fail', 1, 0.6); e.noise(8); e.buzz(40); e.shake(); this.say(k === 1 ? 'Tope. Una no estaba en su sitio.' : `Tope. ${k} no estaban en su sitio.`, 3);
    }
  }
  broke() { this.P[this.cur].y = 0; }
  status() { if (this.jam) return 'El chivato: suelta la tensión del to.'; if (this.T < 0.1) return 'Dale tensión, aunque sea ligera, o se caen.'; if (this.got >= this.n) return '¡Están toas! ¡Tirón!'; return this.got ? 'Otra más, y ojo, que las puestas resbalan.' : 'Sube una hasta la muesca. La que menos resbale, primero.'; }
}

const GRAV = 3.2;
class Candao extends Lock {
  static spring = true;
  static zones = [[0, 0.3, 'off', 'Suelto'], [0.3, 1, 'ok', 'Tirando']];
  static how = ['Un **candao** se abre a golpes. Mantén pa coger fuerza y **suelta pa golpear**: saltan tos los pasadores.', '**Tira del arco** justo cuando crucen la raya, y los que estén ahí se quedan. No sueltes el arco.', 'Pa los que falten, golpea otra vez **sin soltar**, con la fuerza justa pa que lleguen a la raya y no se pasen. Mu fuerte, los tira tos.'];
  constructor(o, env) {
    super(o, env); const r = o.r; this.w = (0.115 - 0.009 * o.d) * this.kind; this.P = []; const used = [];
    for (let i = 0; i < o.n; i++) { let q, k = 0; do q = r.range(0.36, 0.66); while (used.some(u => Math.abs(u - q) < 0.055) && k++ < 40); used.push(q); const need = r.range(0.42, 0.8); this.P.push({ need, k: need / q, y: 0, v: 0, set: false, fly: false, flash: 0, bad: 0, top: 0 }); }
    this.pow = 0; this.ch = 0; this.last = null; this.pull = false; this.loose = 0; this.hitT = 0;
  }
  press() { if (this.gap <= 0 && !this.done) this.ch = 0.001; }
  release() { if (this.ch > 0) { const p = this.pow; this.ch = 0; this.pow = 0; this.strike(p); } }
  strike(P0) {
    if (P0 < 0.06) return; this.last = P0; this.hitT = 1; const e = this.env; e.sfx('pin_fail', 0.5 + P0, 0.55 + P0 * 0.2); e.sfx('pin_tick', 0.6, 0.6); e.noise(4 + 11 * P0 * P0); e.buzz(10 + 30 * P0);
    if (P0 > 0.92) { this.stress += 0.36; if (this.stress >= 1) this.snap(); else this.say('Con esa fuerza se parte.'); }
    if (this.pull && P0 > 0.82) { const p = this.P.filter(q => q.set).pop(); if (p) { this.fall(p); this.say('Mu fuerte: se ha soltao uno.'); } }
    for (const p of this.P) if (!p.set) { p.fly = true; p.top = P0 * p.k * (this.pull ? 0.86 : 1); p.v = Math.sqrt(2 * GRAV * p.top); }
  }
  fall(p) { p.set = false; p.fly = true; p.v = 0; p.top = 0; p.bad = 0.7; this.got = this.P.filter(q => q.set).length; this.env.sfx('pin_fail', 0.5, 1.2); }
  grab(p) { p.set = true; p.fly = false; p.v = 0; p.y = p.need; p.flash = 1; this.got++; this.env.sfx('pin_set', 1, 0.9 + 0.06 * this.got); this.env.buzz(16); if (this.o.notes) this.env.note(SCALE[(this.got - 1) % 8], 0.5); }
  run(dt) {
    const e = this.env, on = this.T > 0.3; this.hitT = Math.max(0, this.hitT - dt * 4); for (const p of this.P) { p.flash = Math.max(0, p.flash - dt * 3); p.bad = Math.max(0, p.bad - dt * 2); }
    if (this.ch > 0) { this.ch += dt * (0.62 + 0.04 * this.d) / (1 + 0.12 * this.o.skill); const c = this.ch % 2; this.pow = c < 1 ? c : 2 - c; }
    if (on && !this.pull) { let k = 0; for (const p of this.P) if (!p.set && p.fly && Math.abs(p.y - p.need) < this.w) { this.grab(p); k++; } this.pull = true; if (!k && !this.got) { e.sfx('pin_tick', 0.8, 0.6); if (this.P.some(p => p.fly)) this.say(this.P.some(p => p.v > 0) ? 'Pronto. Espera a que crucen la raya.' : 'Tarde.'); } else if (k) this.say(k > 1 ? `¡${k} de una! No sueltes.` : 'Uno. No sueltes el arco.'); }
    if (!on && this.pull) { this.loose += dt; if (this.loose > 0.28) { this.pull = false; let k = 0; for (const p of this.P) if (p.set) { this.fall(p); k++; } if (k) this.say('Has soltao el arco y se han caío.'); } } else this.loose = 0;
    for (const p of this.P) if (p.fly) { const was = p.v; p.v -= GRAV * dt; p.y += p.v * dt; if (this.pull && was > 0 && p.v <= 0 && Math.abs(p.top - p.need) < this.w * 0.62) { this.grab(p); this.say('Justo.'); } if (p.y <= 0) { p.y = 0; p.fly = false; p.v = 0; } }
    if (this.got >= this.n) this.win();
  }
  status() { if (this.pull && this.got) return `Quedan ${this.n - this.got}. Sin soltar: el golpe justo pa que lleguen a la raya.`; if (this.pull) return 'Suelta el arco y vuelve a golpear.'; return this.P.some(p => p.fly) ? '¡Tira cuando crucen!' : 'Coge fuerza y golpea.'; }
}

const SPAN = 13;   // semitones from an idle pipe to a pin pushed right up
class Oido extends Lock {
  static zones = [[0, 0.22, 'off', 'Sin aire'], [0.22, 0.8, 'ok', 'Aire'], [0.8, 1, 'hot', 'Chilla']];
  static how = ['Esta se abre **de oído**. La palanca es el **fuelle**: sin aire no suena, con mucho chilla.', 'La cerradura canta la nota que quiere. Sube el pitón hasta que el suyo sea la misma: las dos ondas se juntan y deja de temblar.', 'Aguántalo **limpio** un momento y se queda. El aire también afina: si lo cambias, cambia la nota. Y ojo con la **quinta**, que suena bonito y no es.'];
  constructor(o, env) {
    super(o, env); const r = o.r; this.grips = true; this.air = 0; this.tol = (0.62 - 0.055 * o.d) * this.kind; this.nt = 0; this.clean = 0; this.fifth = 0; this.beat = 0; this.dry = 0; const pool = P_shuffle(6, r).map(i => SCALE[i + 1]);
    this.P = Array.from({ length: o.n }, (_, i) => ({ s: pool[i % 6], y: 0, set: false, flash: 0, bad: 0 }));
  }
  base() { return this.P[this.cur].y; }
  tone(p) { return p.y * SPAN + 1 + (this.air - 0.5) * (2 + 0.5 * this.d); }
  run(dt) {
    const e = this.env, P = this.P, p = P[this.cur], leak = 0.05 * this.got; this.air = damp(this.air, Math.max(0, this.T * (1 - leak)), 4, dt); for (const q of P) { q.flash = Math.max(0, q.flash - dt * 2); q.bad = Math.max(0, q.bad - dt * 2); if (!q.set && q !== p) q.y = damp(q.y, 0, 5, dt); }
    if (this.air > 0.8) { this.strain((this.air - 0.7) * 1.6, dt); this.nt -= dt; if (this.nt <= 0) { this.nt = 0.5; e.sfx('organ_wrong', 0.5, 1); e.noise(11); this.say('Chilla. Menos aire.'); } return; }
    if (this.air < 0.2) { this.clean = 0; if (this.got && (this.dry += dt) > 1.1) { this.dry = 0; const q = P.filter(x => x.set).pop(); q.set = false; q.y = 0; q.bad = 1; this.got--; e.sfx('pin_fail', 0.7, 1); this.say('Sin aire se apagan.'); } return; } this.dry = 0;
    if (p.set) return;
    if (this.down && this.gap <= 0) { let w = this.want; const at = (p.s - 1 - (this.air - 0.5) * (2 + 0.5 * this.d)) / SPAN; if (Math.abs(w - at) < 0.03 * this.kind) w = lerp(w, at, 0.7); p.y = clamp(p.y + clamp(w - p.y, -0.55 * dt, 0.55 * dt)); }
    else if (this.clean <= 0) p.y = Math.max(0, p.y - 0.03 * this.d * dt);
    const cents = this.tone(p) - p.s, off = Math.abs(cents), five = this.d >= 2 && (Math.abs(off - 7) < this.tol); this.beat += dt * clamp(off, 0, 4) * 5;
    this.nt -= dt; if (this.nt <= 0 && this.down) { this.turnN = !this.turnN; this.nt = this.turnN ? 0.3 : 0.52; if (this.turnN) e.note(p.s, 0.34); else e.note(this.tone(p), 0.55); }
    if (off < this.tol && this.down) { this.clean += dt; if (this.clean > 0.75) { p.set = true; p.flash = 1; this.got++; this.clean = 0; p.y = clamp(p.y); e.note(p.s, 0.9); e.sfx('pin_set', 0.7, 0.9); e.buzz(20); P.filter(q => q.set).forEach((q, i) => setTimeout(() => e.note(q.s, 0.45), 160 + i * 130)); this.say(this.got >= this.n ? '' : 'Limpia. Se te va aire por ella: dale un pelín más.'); if (this.got >= this.n) this.win(); } }
    else { this.clean = Math.max(0, this.clean - dt * 2); if (five && this.down) { this.fifth += dt; if (this.fifth > 0.7) { this.fifth = 0; this.say('Suena bonito, pero es la quinta. No es esa.', 3); } } else this.fifth = 0; }
  }
  status() { const p = this.P[this.cur]; if (this.air < 0.2) return 'Dale al fuelle.'; if (p.set) return 'Esa ya canta. Vete a otra.'; if (!this.down) return 'Empuja un pitón y escucha.'; const c = this.tone(p) - p.s; if (Math.abs(c) < this.tol) return 'Ahí... aguanta...'; if (this.o.skill > 1 || this.d < 2) return c < 0 ? 'Está baja. Sube.' : 'Está alta. Baja.'; return Math.abs(c) < 2.2 ? 'Casi. Tiembla despacito.' : 'Escucha las dos.'; }
}

class Cadena extends Lock {
  static zones = [[0, 0.5, 'soft', 'Trabajar'], [0.5, 0.72, 'off', ''], [0.72, 1, 'ok', 'Aguantar']];
  static how = ['La cadena tiene el río entero tirando. Viene **a golpes de agua**, y la tercera ola siempre es la gorda.', 'Entre ola y ola, afloja el torno y **empuja el perno** que tiemble. Tiene un diente a la mitá: ahí descansa.', 'Cuando se te venga la ola, **suelta la ganzúa y aguanta el torno** arriba. Si no, se te cierra un eslabón, o te quedas sin ganzúa.'];
  constructor(o, env) { super(o, env); this.grips = true; this.picks = 4 + (o.skill > 1 ? 1 : 0); this.order = P_shuffle(o.n, o.r); this.P = Array.from({ length: o.n }, () => ({ q: 0, set: false, flash: 0, bad: 0 })); this.wave = 0; this.k = 0; this.next(); this.pull = 0; this.jolt = 0; }
  next() { this.k++; this.big = this.k % 3 === 0; this.slack = Math.max(2.3, 3.7 - 0.18 * this.got) * (this.k === 1 ? 1.5 : 1) * (1 + 0.05 * this.o.skill + 0.1 * (this.o.ease ?? 0)); this.ph = 0; this.judged = false; this.rung = false; }
  base() { return 0; }
  get bind() { return this.order.find(i => !this.P[i].set) ?? -1; }
  /** 0..1: how near the wave is, then 1..2 while it lasts */
  get swell() { return this.ph < this.slack ? clamp(1 - (this.slack - this.ph) / 1.1) : 1 + (this.ph - this.slack) / (this.big ? 1.5 : 1); }
  run(dt) {
    const e = this.env, T = this.T, P = this.P, b = this.bind, p = P[this.cur]; this.ph += dt; this.jolt = Math.max(0, this.jolt - dt * 2.5); for (const q of P) { q.flash = Math.max(0, q.flash - dt * 2); q.bad = Math.max(0, q.bad - dt * 1.6); }
    const s = this.swell; if (s > 0 && !this.rung) { this.rung = true; e.sfx('pin_tick', 1, 0.5); if (this.big) { e.sfx('pin_tick', 1, 0.4); this.say('¡La gorda! ¡Arriba del to!', 1.5); } else this.say('Ola. Suelta y aguanta.', 1.3); }
    const need = this.big ? 0.86 : 0.72; this.pull = damp(this.pull, s >= 1 ? 1 : s * 0.35, 9, dt);
    if (s >= 1.12) {
      if (this.want > 0.04 && this.down) { this.stress += 1; this.snap(); this.say(this.picks > 0 ? 'La ola se ha llevao la ganzúa.' : 'La ola se ha llevao la última.'); }
      if (!this.judged) { this.judged = true; this.jolt = 1; e.buzz(this.big ? 70 : 35); e.shake();
        if (T < need && this.lost === false) { const last = this.order.filter(i => P[i].set).pop(), q = P[last] ?? null, c = b >= 0 ? P[b] : null; if (c?.q > 0) { c.q = 0; c.bad = 1; } else if (q) { q.set = false; q.q = 0.5; q.bad = 1; this.got--; } e.sfx('gate_slam', 0.6, 1.2); e.sfx('pin_fail', 1, 0.5); e.noise(12); this.say('Se te ha ido el torno. Has perdío lo último.', 2.4); }
        else { e.sfx('lock_shut', 0.7, 0.8); this.say(this.big ? 'Aguantá. Ahora, ligera.' : 'Aguantá.', 1); } }
      if (s >= 2) this.next(); return;
    }
    if (this.down && this.want > 0.04 && this.gap <= 0 && !p.set) {
      if (this.cur !== b) { if (p.bad <= 0) { p.bad = 0.4; e.sfx('pin_tick', 0.6, 1.4); this.say('Ese va suelto. Busca el que tiembla.', 1.4); } }
      else if (T > 0.5) { this.say('Con el torno apretao no corre. Afloja.', 0.6); this.strain(0.5 * T, dt); }
      else { const was = p.q; p.q += dt * (0.3 + 0.05 * this.o.skill + 0.04 * (this.o.ease ?? 0)) * (this.want > 0.3 ? 1 : 0.6); if (((was * 10) | 0) !== ((p.q * 10) | 0)) e.sfx('pin_tick', 0.6, 0.7 + p.q * 0.5); if (was < 0.5 && p.q >= 0.5) { e.sfx('pin_set', 0.7, 0.7); e.buzz(14); p.flash = 0.5; }
        if (p.q >= 1) { p.q = 1; p.set = true; p.flash = 1; this.got++; e.sfx('pin_set', 1.2, 0.6); e.note(SCALE[(this.got - 1) % 8], 0.8); e.buzz(26); this.say(this.got >= this.n ? '' : 'Un eslabón menos.'); if (this.got >= this.n) this.win(); } }
    } else if (!p.set && p.q > 0 && p.q !== 0.5) p.q = p.q > 0.5 ? Math.max(0.5, p.q - dt * 0.25) : Math.max(0, p.q - dt * 0.25);
  }
  status() { return this.T > 0.5 ? 'Ya ha pasao. Afloja el torno.' : 'Empuja el perno que tiembla.'; }
}

class Trece extends Lock {
  static zones = [[0, 0.3, 'off', 'Sin aire'], [0.3, 0.66, 'ok', 'Bajito'], [0.66, 1, 'pull', 'Fuerte']];
  static how = ['La trece no tiene ojo de cerradura. **Tiene oído.** El órgano toca una frase: escúchala.', 'Luego contéstale: toca cada pasador **en su momento**, cuando la luz llegue a la raya. Las largas, aguántalas.', 'La palanca es el **aire**: las notas doradas se tocan bajito y las rojas, **fuerte**.'];
  constructor(o, env) {
    super(o, env); const r = o.r, n = o.n; this.free = true; this.bt = 0.74 - 0.03 * (o.d - 3); this.P = Array.from({ length: n }, (_, i) => ({ y: 0, s: SCALE[i % 8], set: false, flash: 0, bad: 0 }));
    const N = n + (o.d > 3 ? 3 : 2), ph = []; let k = r.int(0, n - 1), at = 0; for (let i = 0; i < N; i++) { const dur = i === N - 1 || r() < 0.25 ? 2 : 1, half = i >= N / 2; ph.push({ k, at, dur, loud: half !== (r() < 0.12), st: 0 }); at += dur; let nk; do nk = clamp(k + r.pick([-2, -1, 1, 2]), 0, n - 1); while (nk === k); k = nk; }
    // the breath changes once or twice in a phrase, with a rest to change it in
    let shift = 0; ph.forEach((q, i) => { if (i && q.loud !== ph[i - 1].loud) shift++; q.at += shift; }); if (o.reverse) { const end = ph.at(-1).at + ph.at(-1).dur; for (const q of ph) q.at = end - q.at - q.dur; ph.reverse(); }
    this.full = ph; this.stage = 0; this.stages = 2; this.auto = !!o.reverse; this.listen(); this.win0 = 0.27 * Math.sqrt(this.kind);
  }
  listen() { const m = this.stage ? this.full.length : Math.ceil(this.full.length / 2); this.N = this.full.slice(0, m).map(q => ({ ...q, st: 0 })); this.N.at(-1).dur = 2; this.end = this.N.at(-1).at + 2; this.mode = 'oye'; this.b = -1.6; this.miss = 0; this.say(this.stage ? 'Ahora entera. Escucha.' : 'Escucha.', 2); }
  get wind() { return this.auto ? (this.N.find(q => q.at + q.dur > this.b)?.loud ? 0.8 : 0.5) : this.T; }
  press() {
    if (this.mode !== 'toca' || this.done) return; const e = this.env, i = clamp(Math.round(this.x * this.n - 0.5), 0, this.n - 1), p = this.P[i], w = this.wind; this.cur = i; p.y = 1; p.held = true;
    const q = this.N.find(q => !q.st && Math.abs(q.at - this.b) * this.bt < this.win0 + (this.b < q.at ? 0.04 : 0));
    if (w < 0.3) { e.sfx('pin_tick', 0.7, 0.7); return this.say('Sin aire no suena.', 1.4); } e.note(p.s, w > 0.66 ? 0.95 : 0.55); e.buzz(10);
    if (!q) { p.bad = 0.4; return; } if (q.k !== i) { q.st = -1; this.miss++; p.bad = 1; e.sfx('organ_wrong', 0.45, 1); return this.say('Esa no era.', 1.2); }
    if (q.loud !== w > 0.66) { q.st = -1; this.miss++; p.bad = 0.7; e.sfx('organ_wrong', 0.3, 1); return this.say(q.loud ? 'Esa pedía más aire.' : 'Esa iba bajito.', 1.4); }
    q.st = q.dur > 1 ? 2 : 1; p.flash = 1;
  }
  release() { const p = this.P[this.cur]; if (!p) return; p.held = false; const q = this.N?.find(q => q.st === 2 && q.k === this.cur); if (q) { if (this.b - q.at < q.dur * 0.55) { q.st = -1; this.miss++; p.bad = 0.8; this.say('Esa era larga. Aguántala.', 1.4); } else q.st = 1; } }
  run(dt) {
    const e = this.env; const was = this.b; this.b += dt / this.bt; for (const p of this.P) { p.flash = Math.max(0, p.flash - dt * 2.4); p.bad = Math.max(0, p.bad - dt * 2); p.y = damp(p.y, p.held ? 1 : 0, 10, dt); }
    if (Math.floor(was) !== Math.floor(this.b) && this.b < this.end) e.sfx('pin_tick', 0.35, Math.floor(this.b) % 4 ? 0.8 : 1.2);
    if (this.mode === 'oye') { for (const q of this.N) if (was < q.at && this.b >= q.at) { const p = this.P[q.k]; p.y = 1; p.flash = 1; e.note(p.s, q.loud ? 0.9 : 0.5); } if (this.b > this.end + 0.4) { this.mode = 'toca'; this.b = -3; this.say('Ahora tú.', 1.6); } return; }
    for (const q of this.N) { if (!q.st && (this.b - q.at) * this.bt > this.win0) { q.st = -1; this.miss++; this.P[q.k].bad = 0.6; } if (q.st === 2 && this.b > q.at + q.dur) q.st = 1; }
    if (this.b > this.end + 0.3) {
      const allow = Math.round((0.12 + 0.1 * (this.kind - 1)) * this.N.length + 0.35); if (this.miss <= allow) { this.stage++; this.got = this.stage; for (const p of this.P) p.flash = 1; e.sfx('pin_set', 1, 0.7); e.buzz(24); if (this.stage >= this.stages) { for (const p of this.P) p.set = true; return this.win(); } }
      else { e.noise(6); this.o.ease = (this.o.ease ?? 0) + 0.4; this.kind += 0.08; this.win0 = 0.27 * Math.sqrt(this.kind); } const m = this.miss, bad = m > allow; this.listen(); if (bad) this.say(m === 2 ? 'Se te han ido dos. Otra vez, escucha.' : `Se te han ido ${m}. Otra vez, escucha.`, 3);
    }
  }
  status() { return this.mode === 'oye' ? 'Escucha.' : this.auto ? 'Tócala tú. Madeja lleva el aire.' : 'Contéstale.'; }
}

export const FAMILY = { pines: Pines, guardas: Guardas, palancas: Palancas, candao: Candao, oido: Oido, cadena: Cadena, trece: Trece };
const NAMES = { pines: 'Pasadores', guardas: 'Guardas', palancas: 'Palancas', candao: 'Candao', oido: 'De oído', cadena: 'La cadena', trece: 'La trece' };
const LEVER = { pines: 'Tensión', guardas: 'Giro', palancas: 'Tensión', candao: 'Arco', oido: 'Fuelle', cadena: 'Torno', trece: 'Aire' };

/** Options as a call site gives them -> a running simulation. Used by the interface and by the node solver. */
export function makeLock(o, env, fails = 0) {
  const b = BOOK[o.id] ?? {}, family = o.family ?? b.family ?? (o.notes ? 'oido' : BY_KIND[o.kind] ?? 'guardas'), n = clamp((o.pins ?? 4) | 0, 1, 7), d = clamp(o.d ?? b.d ?? 2, 1, 5);
  const seed = o.seed ?? hash(`${o.id}|${o.title}|${n}`), sim = new FAMILY[family]({ n, d, skill: Math.max(0, o.skill ?? 0), r: rng(seed), types: o.types ?? b.types ?? 'nsrsnsr'.slice(0, n), lesson: o.lesson ?? b.lesson, refuse: o.refuse ?? b.refuse, reverse: !!o.reverse, notes: !!o.notes, ease: Math.min(3, fails), picks: b.picks }, env);
  sim.family = family; sim.time = (o.time ?? 0) * (b.timeK ?? 1) * (1 + 0.2 * Math.min(3, fails)); return sim;
}

// ===================================================================== pictures (640 x 300, scaled to fit)
const W = 640, H = 300, X0 = 190, XW = 420, colX = (i, n) => X0 + (i + 0.5) * XW / n;
function kit(c, M) {
  const k = {
    c, M,
    g(xa, ya, xb, yb, ...st) { const g = c.createLinearGradient(xa, ya, xb, yb); for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; },
    rr(x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
    fs(fill, stroke = 'rgba(0,0,0,.6)', lw = 1.2) { if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } },
    line(pts, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); },
    glow(col, blur, fn) { c.save(); c.shadowColor = col; c.shadowBlur = blur; fn(); c.restore(); },
    halo(x, y, r, a, col = M.glow) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); },
    brass: (x, hw) => k.g(x - hw, 0, x + hw, 0, 0, '#7d5c1c', 0.35, '#f3d480', 0.6, '#c79a42', 1, '#6d4f16'), steel: (x, hw) => k.g(x - hw, 0, x + hw, 0, 0, '#5f6570', 0.35, '#e6eaf0', 0.6, '#a5abb6', 1, '#555b66'),
    plate(x, y, w, h) { k.rr(x, y, w, h, 10); k.fs(k.g(0, y, 0, y + h, 0, M.body[0], 1, M.body[1]), 'rgba(0,0,0,.7)', 2); k.rr(x + 4, y + 4, w - 8, h - 8, 7); k.fs(null, 'rgba(255,255,255,.12)', 1);
      for (const [bx, by] of [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]]) { k.star(bx, by + 1, 11, 'rgba(0,0,0,.5)'); k.star(bx, by, 10, '#d99a35'); k.star(bx, by, 6, '#f1ecdd'); k.star(bx, by, 3.4, '#17397f'); } },   // brass star bosses
    /** An eight-pointed star, the mark of the whole interface. */
    star(x, y, r, fill, a = 0) { c.beginPath(); for (let i = 0; i < 16; i++) { const t = a + i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; c.lineTo(x + q * Math.sin(t), y - q * Math.cos(t)); } c.closePath(); c.fillStyle = fill; c.fill(); },
    /** The face of the lock: a glazed plate with a cobalt star, the metal plug turning in the middle. */
    dial(a, hole = true) { const x = 95, y = 118; c.beginPath(); c.arc(x, y, 65, 0, 7); k.fs(k.g(x - 40, y - 60, x + 40, y + 60, 0, '#fffdf6', 0.5, '#f1ecdd', 1, '#cfc6ae'), '#7d725f', 2); c.beginPath(); c.arc(x, y, 60.5, 0, 7); k.fs(null, '#d99a35', 2.6); k.star(x, y, 57, '#17397f'); for (let i = 0; i < 8; i++) { const t = (i + 0.5) * Math.PI / 4; k.star(x + Math.cos(t) * 52.5, y + Math.sin(t) * 52.5, 4.2, '#23754f'); }
      c.beginPath(); c.arc(x, y, 38, 0, 7); k.fs(k.g(x - 20, y - 38, x + 20, y + 38, 0, M.plug[0], 1, M.plug[1])); c.save(); c.translate(x, y); c.rotate(a); if (hole) { k.rr(-5, -8, 10, 32, 2); c.fillStyle = '#05060f'; c.fill(); c.beginPath(); c.arc(0, -10, 9, 0, 7); c.fill(); } k.line([[0, -35], [0, -29]], `rgba(${M.glow},.95)`, 3); c.restore(); },
    /** The pick, from the handle at the lower left to its tip, bowed by how hard it is being strained. */
    pick(x, y, bend, out = 0, base = 236) { const o = out * 260, b = bend * 26, col = bend > 0.66 ? '#ff7a52' : bend > 0.33 ? '#ffc27a' : '#d5dae2'; c.save(); c.translate(-o, 0); k.line([[-10, 292], [70, 262]], '#4b2e1a', 14); k.line([[-10, 288], [68, 259]], '#8a5c37', 4); for (const [cl, lw] of [['#14161c', 6.5], [col, 3.4]]) { c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); c.moveTo(70, 262); c.quadraticCurveTo(150, base + 6 + b * 1.6, x - 14, base + b * 0.3); c.quadraticCurveTo(x, base, x, y); c.stroke(); } c.restore(); },
    flash(p, x, w, y = 32, h = 226) { if (p.flash > 0) { c.fillStyle = `rgba(255,232,180,${p.flash * 0.45})`; c.fillRect(x - w, y, w * 2, h); } if (p.bad > 0) { c.fillStyle = `rgba(255,62,40,${p.bad * 0.36})`; c.fillRect(x - w, y, w * 2, h); } },
    point(x, y) { k.glow(`rgba(${M.glow},1)`, 8, () => k.star(x, y + 6, 10.5, '#f5c468')); k.star(x, y + 6, 6, '#f1ecdd'); k.star(x, y + 6, 3.4, '#17397f'); },
    label(t, x, y, col = 'rgba(239,231,214,.6)', size = 22) { c.font = `italic 700 ${size}px ${font()}`; c.textAlign = 'center'; c.fillStyle = col; c.fillText(t, x, y); },
  };
  return k;
}
/** The lock as an object (js/lock3d.js), fetched beforehand; null where there is no page or it did not load, and then the drawings below are used. */
const SOLID = typeof document === 'undefined' ? null : import('./lock3d.js').catch(e => { console.warn('lock3d', e); return null; });
let _font; const font = () => _font ??= getComputedStyle(document.body).fontFamily || 'serif';
const DRAW = {
  pines(s, k, e) {
    const { c, M } = k, n = s.n, SY = 148, TR = 60, hw = Math.min(19, XW / n * 0.27), rev = s.o.reverse, jit = Math.sin(s.t * 70); k.plate(X0 - 8, 22, XW + 16, 242);
    c.fillStyle = k.g(0, SY, 0, SY + 98, 0, M.plug[0], 1, M.plug[1]); c.fillRect(X0 - 18, SY, XW + 14, 98); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(X0 - 18, SY, 5, 98); c.fillStyle = '#05060f'; c.fillRect(X0 - 18, 214, XW + 4, 24);
    for (let i = 0; i < n; i++) {
      const p = s.P[i], x = colX(i, n), cur = i === s.cur && !s.done, tremble = cur && s.down && p.felt === 2 && !p.set ? jit * (0.5 + s.stress * 2) : 0, soft = cur && s.down && p.felt === 1 ? jit * 1.4 : 0; c.fillStyle = '#080912'; c.fillRect(x - hw - 3, 34, hw * 2 + 6, 184);
      p.dr = damp(p.dr ?? 0, p.set ? 1 : 0, 0.35 * 60, 1 / 60); const kt = rev ? SY + (p.set ? p.need : p.y) * TR * 0.6 : SY + (p.need - (p.set ? p.y * (1 - p.dr) : p.y)) * TR + soft, len = 216 - (SY + p.need * TR), kb = rev ? 216 : kt + len, dB = rev ? kt : lerp(kt, SY - 1, p.set ? p.dr : 0), dT = dB - 42;
      const turns = 7; c.strokeStyle = p.felt === 2 && cur ? '#ffd9a0' : '#8c93a0'; c.lineWidth = 1.7; c.beginPath(); for (let q = 0; q <= turns; q++) { const yy = lerp(36, dT, q / turns), xx = x + (q % 2 ? hw - 4 : -hw + 4); q ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
      const X = x + tremble; c.beginPath();                                              // the driver: plain, a spool, or serrated
      if (p.type === 's') { const wa = hw * 0.5; c.moveTo(X - hw, dT); c.lineTo(X + hw, dT); c.lineTo(X + hw, dT + 9); c.lineTo(X + wa, dT + 15); c.lineTo(X + wa, dB - 11); c.lineTo(X + hw, dB - 6); c.lineTo(X + hw, dB); c.lineTo(X - hw, dB); c.lineTo(X - hw, dB - 6); c.lineTo(X - wa, dB - 11); c.lineTo(X - wa, dT + 15); c.lineTo(X - hw, dT + 9); }
      else if (p.type === 'r') { c.moveTo(X - hw, dT); c.lineTo(X + hw, dT); for (let q = 0; q < 5; q++) { const y = dT + 6 + q * 7.2; c.lineTo(X + hw, y); c.lineTo(X + hw - 4, y + 1.5); c.lineTo(X + hw - 4, y + 4); c.lineTo(X + hw, y + 5.4); } c.lineTo(X + hw, dB); c.lineTo(X - hw, dB); for (let q = 4; q >= 0; q--) { const y = dT + 6 + q * 7.2; c.lineTo(X - hw, y + 5.4); c.lineTo(X - hw + 4, y + 4); c.lineTo(X - hw + 4, y + 1.5); c.lineTo(X - hw, y); } }
      else c.rect(X - hw, dT, hw * 2, 42);
      c.closePath(); k.fs(k.steel(X, hw)); c.beginPath(); c.moveTo(X - hw, kt); c.lineTo(X + hw, kt); c.lineTo(X + hw, kb - 8); c.lineTo(X, kb); c.lineTo(X - hw, kb - 8); c.closePath(); k.fs(k.brass(X, hw));
      const veil = clamp((s.d - 1) * 0.17 - (p.set ? 0.3 : 0), 0, 0.62); if (veil > 0 && !cur && !s.done) { c.fillStyle = `rgba(6,7,20,${veil})`; c.fillRect(x - hw - 3, 34, hw * 2 + 6, 184); }
      if (p.set) k.glow(`rgba(${M.glow},1)`, 12, () => k.line([[x - hw - 3, SY], [x + hw + 3, SY]], `rgba(${M.glow},.95)`, 3)); k.flash(p, x, hw + 9, 30, 190);
      if (s.o.lesson && !s.done && !p.set && s.fresh && i === s.bind) k.halo(x, 190, 52, 0.35 + 0.15 * Math.sin(s.t * 5)); if (cur) k.point(x, 243);
    }
    c.setLineDash([6, 5]); k.line([[X0 - 18, SY], [X0 + XW - 4, SY]], 'rgba(239,231,214,.5)', 1.2); c.setLineDash([]);
    const p = s.P[s.cur], x = colX(s.cur, n); k.pick(x, rev ? 218 : Math.min(230, 216 + 3 - (s.down && !p.set ? p.y * TR : 0)), s.stress, e); k.line([[X0 + 26, 232], [150, 232], [142 - s.T * 8, 294]], '#0f1116', 9); k.line([[X0 + 26, 231], [150, 231], [142 - s.T * 8, 294]], s.T > FIRM ? '#ff9a6a' : '#7f8794', 4.5); k.dial((s.turn + e * 1.45) * (rev ? -1 : 1));
  },
  guardas(s, k, e) {
    const { c, M } = k, n = s.n, rh = 196 / (n + 0.55), base = 246, px = d => X0 + 16 + d * (XW - 32), tip = base - 14 - s.a * rh; k.plate(X0 - 8, 18, XW + 16, 252); k.rr(X0, 28, XW, 232, 4); k.fs('#07080f');
    const bx = px(s.dep) + (s.hit >= 0 && s.down ? Math.sin(s.t * 60) * s.stress * 2 : 0); k.halo(bx, tip, 130, 0.26);
    for (let i = 0; i < n; i++) {
      const G = s.G[i], y = base - 14 - (i + 1) * rh + 1, gw = s.w * (XW - 32), gx = px(s.gx(i)), known = i < s.pass || s.done, a = known ? 0.95 : i === s.pass ? 0.75 : 0.26, cuts = [[gx, gw, G.seen || known]]; if (G.blind != null) cuts.push([px(G.blind), s.w * 0.8 * (XW - 32), G.seenB]);
      c.globalAlpha = a; k.rr(X0 + 2, y - 5, XW - 4, 10, 2); k.fs(k.g(0, y - 5, 0, y + 5, 0, M.plug[0], 1, M.body[0])); c.globalAlpha = 1;
      for (const [x, w, on] of cuts) if (on) { c.fillStyle = '#07080f'; c.fillRect(x - w / 2, y - 6, w, 12); k.glow(`rgba(${M.glow},1)`, x === gx ? 10 : 0, () => { for (const q of [-1, 1]) k.line([[x + q * w / 2, y - 6], [x + q * w / 2, y + 6]], x === gx ? `rgba(${M.glow},.95)` : 'rgba(190,90,70,.9)', 2.4); }); if (x !== gx) k.line([[x - w / 2, y - 5], [x - w / 2, y - rh * 0.42], [x + w / 2, y - rh * 0.42], [x + w / 2, y - 5]], 'rgba(190,90,70,.8)', 3); }
      for (const t of G.teeth) if (G['t' + t] || (s.d <= 1 && i <= s.pass)) { const x = px(t); c.beginPath(); c.moveTo(x - 6, y + 5); c.lineTo(x + 6, y + 5); c.lineTo(x, y + 5 + rh * 0.2); c.closePath(); k.fs(M.plug[0]); }
      for (const q of s.soot) if (q.i === i) { c.fillStyle = 'rgba(255,214,150,.5)'; c.beginPath(); c.ellipse(px(q.d), y + 5, 5, 2.4, 0, 0, 7); c.fill(); }
    }
    for (const [col, lw] of [['#0d0f14', 15], [M.plug[0], 10], ['rgba(255,255,255,.35)', 2]]) k.line([[20, base + 2 - (lw < 4 ? 3 : 0)], [bx + 9, base + 2 - (lw < 4 ? 3 : 0)]], col, lw);   // the shaft and the bit
    k.rr(bx - 7, tip, 14, base - tip + 4, 2); k.fs(k.steel(bx, 7)); c.fillStyle = 'rgba(12,10,10,.62)'; c.fillRect(bx - 7, tip, 14, Math.min(20, base - tip)); if (s.hit >= 0) k.glow('rgba(255,190,110,1)', 14, () => k.line([[bx - 8, tip], [bx + 8, tip]], '#ffe0ae', 2.5)); if (s.stress > 0.3) { c.fillStyle = `rgba(255,90,50,${s.stress * 0.5})`; c.fillRect(bx - 7, tip, 14, base - tip); }
    c.beginPath(); c.ellipse(22, base + 2, 20, 26, 0, 0, 7); k.fs(null, '#0d0f14', 13); c.beginPath(); c.ellipse(22, base + 2, 20, 26, 0, 0, 7); k.fs(null, M.plug[0], 8); k.dial(s.a / (n + 0.3) * 2.4 + e * 0.6);
  },
  palancas(s, k, e) {
    const { c, M } = k, n = s.n, SY = 140, TR = 140, hw = Math.min(30, XW / n * 0.36), lit = i => s.P[i].known || s.d <= 1 || s.done; k.plate(X0 - 8, 18, XW + 16, 252); k.rr(X0, 28, XW, 232, 4); k.fs('#07080f'); c.save(); k.rr(X0, 28, XW, 232, 4); c.clip();
    for (let i = 0; i < n; i++) {
      const p = s.P[i], x = colX(i, n), gy = SY + (p.g - p.y) * TR, top = gy - 74, bot = 226 - p.y * TR * 0.98, gh = s.w * TR / 2 + 5, on = s.ok(p), cur = i === s.cur && !s.done; if (cur) k.halo(x, SY, 110, 0.2);
      const cl = 5; c.strokeStyle = '#98a0ac'; c.lineWidth = 1.4 + p.rank / Math.max(1, n - 1) * 2.8; c.beginPath(); for (let q = 0; q <= cl * 2; q++) { const yy = lerp(26, top, q / (cl * 2)), xx = x + (q % 2 ? 9 : -9); q ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();   // a thick spring pushes down harder
      k.rr(x - hw, top, hw * 2, bot - top, 6); k.fs(i % 2 ? k.steel(x, hw) : k.brass(x, hw)); for (let q = 0; q < 3; q++) k.line([[x - hw + 8, bot - 14 - q * 7], [x + hw - 8, bot - 14 - q * 7]], 'rgba(0,0,0,.22)', 1.5);
      if (lit(i)) { c.fillStyle = '#07080f'; c.fillRect(x - hw - 1, gy - gh, hw * 2 + 2, gh * 2); k.line([[x - hw, gy - gh], [x + hw, gy - gh]], `rgba(${M.glow},.8)`, 1.6); k.line([[x - hw, gy + gh], [x + hw, gy + gh]], `rgba(${M.glow},.8)`, 1.6); }
      if (!lit(i) || !on) { const V = cur ? 0 : clamp((s.d - 1) * 0.14, 0, 0.5); if (V) { c.fillStyle = `rgba(6,7,20,${V})`; c.fillRect(x - hw, 28, hw * 2, 232); } } k.flash(p, x, hw + 4, 28, 232);
    }
    const push = (s.bolt ?? 0) * 26 + e * 120, by = SY; for (let i = -1; i < n; i++) { const x0 = i < 0 ? X0 - 40 : colX(i, n) + hw + 3, x1 = i + 1 < n ? colX(i + 1, n) - hw - 3 : X0 + XW; c.fillStyle = k.g(0, by - 6, 0, by + 6, 0, '#eef1f5', 1, '#767d8a'); c.fillRect(x0, by - 6, x1 - x0, 12); }
    for (let i = 0; i < n; i++) if (s.ok(s.P[i]) || s.done) { const x = colX(i, n); k.glow(`rgba(${M.glow},1)`, 14, () => { c.fillStyle = `rgba(${M.glow},.95)`; c.fillRect(x - hw - 3, by - 4, hw * 2 + 6, 8); }); }
    c.restore(); k.rr(X0 + XW + 2 + push * 0.24, by - 15, 26, 30, 3); k.fs(k.g(0, by - 15, 0, by + 15, 0, '#eef1f5', 1, '#767d8a')); if (!s.done) k.point(colX(s.cur, n), 250);
    const p = s.P[s.cur]; k.pick(colX(s.cur, n), 230 - p.y * TR * 0.98, s.stress, e, 264); k.dial((s.bolt ?? 0) * 0.8 + e * 1.3); if (s.jam) { c.fillStyle = `rgba(255,60,40,${0.12 + 0.08 * Math.sin(s.t * 14)})`; c.fillRect(X0, 28, XW, 232); k.label('El chivato', X0 + XW / 2, 52, '#ff9a80', 24); }
  },
  candao(s, k, e) {
    const { c, M } = k, n = s.n, SY = 112, TR = 128, hw = Math.min(20, XW / n * 0.22), up = (s.pull ? 9 : s.T * 6) + e * 30, sh = s.hitT * Math.sin(s.t * 90) * 3, wide = XW - 34; c.save(); c.translate(sh, 0);
    for (const [col, lw] of [['#0f1116', 25], ['#aab1bd', 18], ['#eef1f5', 5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(50, 170); c.lineTo(50, 84 - up); c.arc(95, 84 - up, 45, Math.PI, 0); c.lineTo(140, 140 + (e ? -up : 0)); c.stroke(); } k.rr(22, 138, 146, 122, 14); k.fs(k.g(0, 138, 0, 260, 0, M.plug[0], 1, M.body[1]), 'rgba(0,0,0,.7)', 2); k.rr(30, 146, 130, 106, 9); k.fs(null, 'rgba(255,255,255,.18)', 1); c.fillStyle = '#05060f'; c.beginPath(); c.arc(95, 188, 11, 0, 7); c.fill(); c.fillRect(90, 190, 10, 34);
    k.plate(X0 - 8, 18, wide + 16, 252); k.rr(X0, 28, wide, 232, 4); k.fs('#07080f'); const cx = i => X0 + (i + 0.5) * wide / n; c.fillStyle = `rgba(${M.glow},${s.pull ? 0.3 : 0.14})`; c.fillRect(X0, SY - s.w * TR, wide, s.w * TR * 2);
    for (let i = 0; i < n; i++) { const p = s.P[i], x = cx(i), y = SY + (p.need - p.y) * TR; k.line([[x, 254], [x, y + 20]], 'rgba(150,158,172,.35)', 2); c.strokeStyle = '#8c93a0'; c.lineWidth = 1.7; c.beginPath(); for (let q = 0; q <= 8; q++) { const yy = lerp(256, y + 36, q / 8), xx = x + (q % 2 ? hw - 5 : -hw + 5); q ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); k.rr(x - hw, y, hw * 2, 38, 5); k.fs(p.set ? k.brass(x, hw) : k.steel(x, hw)); if (p.fly && p.v > 0.2) { c.fillStyle = 'rgba(200,210,230,.12)'; c.fillRect(x - hw, y + 38, hw * 2, p.v * 18); } if (p.set) k.glow(`rgba(${M.glow},1)`, 14, () => k.line([[x - hw - 5, SY], [x + hw + 5, SY]], `rgba(${M.glow},1)`, 4)); k.flash(p, x, hw + 8, 28, 232); }
    c.setLineDash([7, 5]); k.line([[X0, SY], [X0 + wide, SY]], 'rgba(239,231,214,.75)', 1.6); c.setLineDash([]);
    const gx = X0 + wide + 18; k.rr(gx, 30, 16, 228, 5); k.fs('#07080f', 'rgba(217,162,63,.6)', 1.4); c.fillStyle = 'rgba(255,70,40,.35)'; c.fillRect(gx + 2, 32, 12, 18); const ph = 224 * s.pow; c.fillStyle = k.g(0, 256, 0, 32, 0, '#d9a23f', 0.75, '#ffb45e', 1, '#ff5a36'); c.fillRect(gx + 2, 256 - ph, 12, ph); if (s.last != null) { const y = 256 - 224 * s.last; k.line([[gx - 6, y], [gx + 20, y]], '#efe7d6', 2.4); } c.restore();
  },
  oido(s, k, e) {
    const { c, M } = k, n = s.n, p = s.P[s.cur], hw = Math.min(24, XW / n * 0.28), cents = s.tone(p) - p.s, near = clamp(1 - Math.abs(cents) / 3), live = s.air > 0.2 && s.air < 0.8 && !p.set; k.plate(X0 - 8, 14, XW + 16, 262);
    k.rr(X0, 24, XW, 86, 5); k.fs('#05060f'); c.save(); k.rr(X0, 24, XW, 86, 5); c.clip(); if (near > 0.8 && live) k.halo(X0 + XW / 2, 67, 230, 0.3 * near); const wave = (f, ph, amp, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = 0; x <= XW; x += 5) { const y = 67 + Math.sin(x * f + ph) * amp * Math.sin(Math.PI * x / XW); x ? c.lineTo(X0 + x, y) : c.moveTo(X0 + x, y); } c.stroke(); };
    const f0 = 0.05 * Math.pow(2, p.s / 12), good = Math.abs(cents) < s.tol; if (!s.done) { wave(f0, s.t * 7, 28, p.set ? `rgba(${M.glow},.9)` : 'rgba(217,162,63,.85)', 3.4); if (live) wave(f0 * Math.pow(2, cents / 12), s.t * 7 + Math.sin(s.beat) * 0.8 * (1 - near * near), (s.down ? 28 : 14) * (0.85 + 0.15 * Math.cos(s.beat)), good ? '#eafff9' : 'rgba(120,170,255,.9)', 2.4); } c.restore();
    if (s.clean > 0) { c.fillStyle = `rgba(${M.glow},.95)`; c.fillRect(X0, 110, XW * clamp(s.clean / 0.75), 4); }
    for (let i = 0; i < n; i++) { const q = s.P[i], x = colX(i, n), top = 124 + (i / Math.max(1, n - 1)) * 26, on = q.set || (i === s.cur && live && s.down); if (on) k.halo(x, top, 60, q.set ? 0.45 : 0.2 + near * 0.4); k.rr(x - hw, top, hw * 2, 262 - top, 5); k.fs(k.steel(x, hw)); c.fillStyle = '#07080f'; c.beginPath(); c.moveTo(x - hw * 0.6, 236); c.lineTo(x + hw * 0.6, 236); c.lineTo(x, 218); c.closePath(); c.fill(); const py = lerp(210, top + 14, q.y); k.rr(x - hw + 4, top + 7, hw * 2 - 8, 204 - top, 3); k.fs('#0a0b16', null); k.rr(x - hw + 4, py - 6, hw * 2 - 8, 12, 3); k.fs(q.set ? `rgba(${M.glow},1)` : k.brass(x, hw)); k.flash(q, x, hw + 6, 118, 146); if (i === s.cur && !s.done) k.point(x, 264); }
    const a = s.air, bh = 40 + a * 74, by = 196; for (let i = 0; i < 6; i++) { const y0 = by - bh * i / 6, y1 = by - bh * (i + 1) / 6, w = i % 2 ? 46 : 60, w2 = i % 2 ? 60 : 46; c.beginPath(); c.moveTo(95 - w, y0); c.lineTo(95 + w, y0); c.lineTo(95 + w2, y1); c.lineTo(95 - w2, y1); c.closePath(); k.fs(i % 2 ? '#7a3a28' : '#a25238', 'rgba(0,0,0,.5)', 1); } for (const y of [by, by - bh - 9]) { k.rr(28, y, 134, 10, 3); k.fs('#8a5c37'); } k.line([[162, by + 5], [X0 - 6, by + 5]], '#6b717c', 9); if (a > 0.8) k.halo(95, by - bh / 2, 90, 0.5, '255,80,50'); if (e) k.halo(400, 150, 300, 0.4 * Math.sin(e * 3.14));
  },
  cadena(s, k, e) {
    const { c, M } = k, n = s.n, sw = s.swell, lift = sw >= 1 ? 1 : sw, big = s.big ? 1.35 : 1, j = s.jolt * Math.sin(s.t * 60) * 5; c.fillStyle = k.g(0, 0, 0, H, 0, '#0a1a2c', 1, '#04101a'); c.fillRect(0, 0, W, H);
    for (let q = 0; q < 3; q++) { const y0 = 268 - q * 14 - lift * (70 - q * 12) * big; c.fillStyle = ['rgba(20,62,84,.55)', 'rgba(28,92,108,.5)', 'rgba(63,214,194,.18)'][q]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 16) c.lineTo(x, y0 + Math.sin(x * 0.018 + s.t * (1.4 + q * 0.5) + q) * (6 + 7 * lift)); c.lineTo(W, H); c.fill(); }
    c.save(); c.translate(j - s.pull * 7, 0); const LY = 112, lw = XW / n; for (let i = -3; i <= n; i++) { const x = colX(i, n), p = s.P[i], tb = p && i === s.bind && sw < 0.1 && !s.done ? Math.sin(s.t * 46) * 1.8 : 0, open = p?.set ? 1 : 0; for (const [col, t] of [['#0a0c10', 19], [open ? `rgba(${M.glow},.9)` : '#6a6f79', 13], ['rgba(255,255,255,.28)', 3]]) { c.beginPath(); c.ellipse(x, LY + tb, lw * 0.56, 30, 0, open ? 0.5 : 0, open ? 5.8 : 7); c.strokeStyle = col; c.lineWidth = t; c.stroke(); }
      if (p) { const by = LY + 84 - p.q * 44 + tb; k.rr(x - 17, LY + 32, 34, 74, 4); k.fs('#1b1e26', 'rgba(255,255,255,.18)', 1.2); k.line([[x - 15, LY + 62], [x + 15, LY + 62]], 'rgba(217,162,63,.7)', 1.6); k.rr(x - 11, by - 16, 22, 36, 4); k.fs(p.set ? `rgba(${M.glow},1)` : k.brass(x, 11)); k.flash(p, x, 26, 60, 160); if (i === s.cur && !s.done) k.point(x, LY + 112); } } c.restore();
    const A = s.t * 0.05 - s.T * 0.7 + s.pull * 0.4 - e * 6, wx = 78, wy = 112; for (const [r, col, t] of [[60, '#24150b', 20], [60, '#7a5231', 13]]) { c.beginPath(); c.arc(wx, wy, r, 0, 7); c.strokeStyle = col; c.lineWidth = t; c.stroke(); } for (let q = 0; q < 6; q++) { const a = A + q * Math.PI / 3; k.line([[wx, wy], [wx + Math.cos(a) * 78, wy + Math.sin(a) * 78]], '#24150b', 11); k.line([[wx, wy], [wx + Math.cos(a) * 76, wy + Math.sin(a) * 76]], '#93653d', 6); } c.beginPath(); c.arc(wx, wy, 19, 0, 7); k.fs(k.g(0, wy - 19, 0, wy + 19, 0, '#9095a1', 1, '#33363f'));
    if (s.down && !s.done) k.pick(colX(s.cur, n), 226, s.stress, 0, 262); if (sw > 0 && sw < 2 && !s.done) k.label(s.big ? '¡La gorda!' : 'Ola', 400, 38, s.big ? '#ff9a80' : '#9fe9dd', 26); else if (!s.done) { const u = clamp(s.ph / Math.max(0.1, s.slack - 1.1)); c.fillStyle = 'rgba(63,214,194,.18)'; c.fillRect(X0, 24, XW, 5); c.fillStyle = 'rgba(63,214,194,.9)'; c.fillRect(X0, 24, XW * u, 5); }
  },
  trece(s, k, e) {
    const { c, M } = k, n = s.n, LY = 214, bp = 46, w = s.wind, hw = Math.min(26, XW / n * 0.3); c.fillStyle = k.g(0, 0, 0, H, 0, '#141a3a', 1, '#05071a'); c.fillRect(0, 0, W, H);
    const cx = 95, cy = 132, R = 74, red = '255,110,80', gold = '255,196,110', air = w > 0.66 ? red : gold; k.halo(cx, cy, 130, clamp(w < 0.3 ? w * 0.4 : w * 0.55), air); for (const [r, t] of [[R, 5], [R - 13, 2], [R - 34, 2]]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.strokeStyle = 'rgba(217,162,63,.75)'; c.lineWidth = t; c.stroke(); } for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 - 1.571 + e * 1.2; c.beginPath(); c.arc(cx + Math.cos(a) * (R - 24), cy + Math.sin(a) * (R - 24), 6, 0, 7); k.fs(i < 12 || s.done ? `rgba(${gold},.9)` : '#0b1030', 'rgba(217,162,63,.8)', 1.4); }
    k.line([[cx, cy - 24], [cx, cy + 24]], `rgba(${gold},${0.25 + e * 0.75})`, 1.5 + e * 34);                     // no keyhole: only the crack between the two leaves
    c.save(); c.beginPath(); c.rect(X0 - 6, 10, XW + 12, 284); c.clip(); for (let i = 0; i < n; i++) { const p = s.P[i], x = colX(i, n), y = LY + 12 - p.y * 12; c.fillStyle = i % 2 ? 'rgba(239,231,214,.035)' : 'rgba(239,231,214,.075)'; c.fillRect(X0 + i * XW / n, 10, XW / n, 284); if (p.y > 0.2) k.halo(x, LY, 74, p.y * 0.5, air); k.rr(x - hw, y, hw * 2, 90, 7); k.fs(k.brass(x, hw)); k.label(String(i + 1), x, y + 32, 'rgba(30,18,4,.8)', 19); k.flash(p, x, XW / n / 2 - 3, 10, 284); }
    const hide = s.mode === 'toca' ? 0.13 * (s.d - 3) : 0; for (const q of s.N) { const y = LY - (q.at - s.b) * bp, x = colX(q.k, n), col = q.loud ? red : gold; if (y < -100 || q.st === 1 || y > 330) continue; const len = q.dur > 1 ? q.dur * bp * 0.72 : 0; c.globalAlpha = q.st < 0 ? 0.18 : clamp(1 - hide * clamp((LY - 60 - y) / 90) * 2.5, 0.12, 1); if (len) { c.fillStyle = `rgba(${col},.4)`; c.fillRect(x - 7, y - len, 14, len); } k.glow(`rgba(${col},1)`, 14, () => { c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 15, y); c.lineTo(x, y + 13); c.lineTo(x - 15, y); c.closePath(); k.fs(`rgba(${col},1)`, '#fff', q.loud ? 2.4 : 0.8); }); c.globalAlpha = 1; } c.restore();
    k.line([[X0 - 6, LY], [X0 + XW + 6, LY]], 'rgba(239,231,214,.85)', 2); k.label(s.done ? '' : s.mode === 'oye' ? 'El órgano' : 'Tú', 400, 34, s.mode === 'oye' ? 'rgba(157,184,255,.95)' : 'rgba(255,196,110,1)', 24); for (let i = 0; i < s.stages; i++) { c.beginPath(); c.arc(82 + i * 26, 244, 6, 0, 7); k.fs(i < s.stage || s.done ? `rgba(${gold},1)` : '#0b1030', 'rgba(217,162,63,.9)', 1.5); }
  },
};

// ===================================================================== the panel and the two hands
const fails = new Map(), RATE = { pines: 0.7, palancas: 0.5, oido: 0.17, cadena: 9 };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const rich = (node, text) => { if (node._t === text) return; node._t = text; node.replaceChildren(...String(text).split('**').map((t, i) => i % 2 ? el('b', '', t) : document.createTextNode(t))); };
const STATE = { chase: '¡Te han visto!', suspect: 'Alguien mira pacá', search: 'Te están buscando', lured: 'Han oío algo', near: 'Hay ronda cerca' };

/**
 * Open a lock over the game. Resolves true when it opens, false when the player leaves it, runs out of picks or of time.
 * o: pins, kind, title, reverse, skill, time, seed, pause, notes (as always) and id (a key of BOOK), family, d, types, lesson, refuse;
 * onNoise(metres) is told of every noise, watch() -> 'chase' | 'suspect' | 'search' | 'lured' | 'near' | null says what the guards are at.
 */
export function openLock(ui, o = {}) {
  if (ui.eng.fast || ui.eng.bot) return new Promise(r => setTimeout(() => r(true), 20));
  if (ui._lp) ui._lp.finish(false);
  return new Promise(res => {
    const id = o.id ?? o.title ?? 'x', sfx = (n, vol = 1, pitch = 1) => ui._sfx(n, { vol, pitch }), M = METAL[o.kind] ?? METAL.hierro, touch = !!ui.touch; let hush = 1, loud = 0, shook = 0;
    const env = { sfx, note: (st, vol) => sfx('organ_note', vol, PITCH(st)), buzz: ms => { try { navigator.vibrate?.(ms); } catch (e) { /* not allowed */ } }, shake: () => { shook = 1; }, noise: m => { m *= hush; loud = Math.max(loud, m); o.onNoise?.(m); } };
    const sim = makeLock({ ...o, id }, env, fails.get(id) ?? 0), F = sim.constructor, cv = el('canvas', 'lk-cv'), ctx = cv.getContext('2d', { willReadFrequently: false }), K = new Set(); hush = 1 - 0.13 * Math.min(4, sim.skill);
    const p = el('div', 'panel nogal lk lk-' + sim.family + (sim.o.lesson ? ' lesson' : '')), head = el('div', 'lk-head'), name = o.title ?? (o.reverse ? 'Echa la llave' : 'Abre la cerradura'), title = el('div', 'lk-title'), kind = el('div', 'lk-kind', NAMES[sim.family]), watch = el('div', 'lk-watch'), picks = el('div', 'lk-picks'), bar = el('div', 'lk-time'), fill = el('i'), hint = el('div', 'lk-hint'), ear = el('div', 'lk-ear'), earB = el('b'), earI = el('i'), foot = el('div', 'lk-foot');
    const lev = el('div', 'lk-lev'), track = el('div', 'lk-track'), knob = el('div', 'lk-knob'), lname = el('div', 'lk-lname', LEVER[sim.family]), pad = el('div', 'lk-pad', touch ? { guardas: 'Mueve la llave por aquí', candao: 'Mantén y suelta', trece: 'Toca los pasadores' }[sim.family] ?? 'Arrastra pa arriba' : '');
    lev.setAttribute('role', 'slider'); lev.setAttribute('aria-label', LEVER[sim.family]); lev.setAttribute('aria-valuemin', '0'); lev.setAttribute('aria-valuemax', '100'); hint.setAttribute('aria-live', 'polite'); picks.setAttribute('aria-label', 'Ganzúas');
    for (const [a, b, c, name] of F.zones) { const z = el('div', 'lk-zone ' + c); z.style.bottom = a * 100 + '%'; z.style.height = (b - a) * 100 + '%'; if (name) z.append(el('span', '', name)); track.append(z); } track.append(knob); lev.append(lname, track); if (sim.auto) lev.classList.add('auto');
    earB.append(earI); ear.append(el('span', '', 'Ruido'), earB); bar.append(fill); bar.hidden = !(sim.time > 0);
    const help = ui._btn('btn lk-q', '?', () => intro(true)), quit = ui._btn('btn', 'Dejarlo', () => L.finish(false), { sfx: 'ui_back' }); help.setAttribute('aria-label', 'Cómo va'); for (const b of [help, quit]) b.tabIndex = -1;
    const names = el('div', 'lk-names'); title.append(name.length > 18 || innerHeight < 480 ? losa(name, { cols: innerWidth < 700 ? 22 : 99 }) : rotulo(name, { cols: innerWidth < 700 ? 12 : 99 })); names.append(title, kind); head.append(names, watch, picks, help, quit); p.append(head, bar, lev, cv, el('div', 'lk-marco'), pad, hint, ear); if (sim.o.lesson) { for (const t of touch ? ['**Pulgar izquierdo:** la palanca, hasta lo verde.', '**Derecho:** el deo debajo de un pasador y arrastra pa arriba.'] : ['**W / S** o **la rueda:** la tensión.', '**Ratón:** apunta a un pasador, pulsa y arrastra pa arriba.', '**Sin ratón:** A / D pa elegir y Espacio pa empujar.']) { const n = el('span'); rich(n, t); foot.append(n); } p.append(foot); }
    let T = 0, want = 0, x = sim.grips ? (Math.floor((sim.n - 1) / 2) + 0.5) / sim.n : 0.5, down = false, lastX = 0.5, dragY = null, base = 0, padId = null, levId = null, spring = false, card = null, left = sim.time, over = 0, wt = 0, last = [];
    let view = SOLID ? undefined : null; const bye = () => { view?.dispose(); view = null; };   // undefined: still on its way
    const L = { sim, panel: p, res: v => { bye(); res(v); }, finish: ok => { if (ui._lp !== L) return; ui._lp = null; ok ||= sim.done; if (!ok && (sim.lost || left < 0 || sim.t > 40)) fails.set(id, (fails.get(id) ?? 0) + 1); if (ok) fails.delete(id); ui._pop(s); bye(); res(!!ok); }, tick, onKey, blur: () => { K.clear(); lift(); spring = false; padId = levId = null; }, setT: v => { T = clamp(v); } };
    ui._lp = L; const s = ui._push(p, { pause: o.pause ?? true, cls: 'lk-scr', back: () => L.finish(false) }); document.activeElement?.blur?.();

    SOLID?.then(m => { if (ui._lp === L) L.view = view = m?.makeView(sim, { gfx: ui.eng.gfx, kind: o.kind, held: () => ui._lp === L && ui.paused }) ?? null; });
    const RANGE = () => Math.max(250, cv.getBoundingClientRect().height) * (sim.family === 'oido' ? 0.95 : 0.62), toX = cx => { const r = cv.getBoundingClientRect(); return clamp(((cx - r.left) / r.width * W - X0) / XW); };
    function grip() { if (down || sim.done || sim.lost) return; if (sim.grips) sim.cur = clamp(Math.round(x * sim.n - 0.5), 0, sim.n - 1); down = true; base = sim.base(); want = sim.family === 'pines' ? Math.max(0.09, base) : base; sim.x = x; sim.press(); }
    function lift() { if (!down) return; down = false; dragY = null; want = 0; sim.release(); }
    function hold(on) { s.pause = on || (o.pause ?? true); ui._sync(); }                 // nobody walks up on you while you read
    function closeCard() { if (!card) return; card.remove(); card = null; hold(false); seen(); }
    function seen() { const S = store.get('locks', {}); if (!S[sim.family]) store.set('locks', { ...S, [sim.family]: 1 }); }
    function intro(force = false) {
      if (card) return closeCard(); if (!force && (sim.o.lesson || store.get('locks', {})[sim.family])) return seen(); lift();
      card = el('div', 'lk-card'); const list = el('ol'); for (const t of F.how) { const li = el('li'); rich(li, t); list.append(li); } const G = sim.family === 'guardas', C = !!F.spring, keys = el('p', 'lk-keys');
      rich(keys, touch ? (sim.family === 'trece' ? '**Un pulgar** en la palanca del aire y **el otro** en los pasadores.' : C ? '**Pulgar izquierdo:** mantén la palanca pa tirar del arco. **Derecho:** mantén y suelta pa golpear.' : `**Pulgar izquierdo:** la palanca. **Derecho:** ${G ? 'mueve la llave a los laos.' : 'pon el deo debajo de uno y arrastra pa arriba.'}`)
        : C ? '**W** o **botón derecho:** tirar del arco. **Espacio** o **ratón:** mantén y suelta pa golpear.' : `**W / S** o **la rueda:** ${LEVER[sim.family].toLowerCase()}. ${G ? '**A / D** o **mover el ratón:** la llave.' : sim.family === 'trece' ? `**1 a ${sim.n}** o **clic:** cada pasador.` : '**Ratón:** apunta, pulsa y arrastra pa arriba. **A / D y Espacio:** lo mismo, con teclas.'}`);
      const h3 = el('h3'); h3.append(rotulo(NAMES[sim.family])); card.append(h3, list, keys, ui._btn('btn warm', 'Enga', closeCard)); p.append(card); hold(true);
    }
    // Fingers come as pointer events. The mouse comes as mouse events, because a second button pressed while the first is held gives no pointerdown.
    const pid = e => e.pointerType && e.pointerType !== 'mouse' ? e.pointerId : 'mouse', mouse = e => pid(e) === 'mouse';
    function press(e) {
      if (e.target.closest?.('button') || card) return; e.preventDefault(); if (sim.done || sim.lost) return; const k = pid(e), hold = n => { if (k !== 'mouse') try { n.setPointerCapture(k); } catch (err) { /* a synthetic pointer */ } };
      if (e.button === 2) { spring = true; return; } if (e.button) return; if (lev.contains(e.target)) { levId = k; hold(lev); return setLev(e); }
      if (padId != null) { if (!sim.free) return; lift(); } padId = k; hold(s.el); x = toX(e.clientX); grip(); dragY = e.clientY;
    }
    s.el.addEventListener('pointerdown', e => { if (!mouse(e)) press(e); }); s.el.addEventListener('mousedown', press);
    const setLev = e => { if (sim.auto) return; if (F.spring) { spring = true; return; } const r = track.getBoundingClientRect(); T = clamp((r.bottom - e.clientY) / r.height); };
    s.el.addEventListener('pointermove', e => { const k = pid(e); if (k === levId) return setLev(e); if (card) return; if (k === padId) { if (!sim.grips && !sim.free) x = toX(e.clientX); if (dragY != null && down) want = clamp(Math.max(sim.family === 'pines' ? 0.09 : 0, base + (dragY - e.clientY) / RANGE()), 0, 1.1); } else if (e.pointerType === 'mouse' && !down) x = toX(e.clientX); });
    // a finger is captured by whatever it landed on, and loses that capture when the panel takes it: that is not a finger lifted
    const up = e => { if (e.type === 'lostpointercapture' && e.target !== s.el && e.target !== lev) return; const k = pid(e); if (e.button === 2) { spring = false; return; } if (k === levId) { levId = null; spring = false; } if (k === padId) { padId = null; lift(); } };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.el.addEventListener(t, e => { if (!mouse(e)) up(e); });
    const mup = e => { if (ui._lp !== L) return removeEventListener('mouseup', mup, true); up(e); }; addEventListener('mouseup', mup, true); s.el.addEventListener('contextmenu', e => e.preventDefault()); s.el.addEventListener('wheel', e => { e.preventDefault(); if (!F.spring && !sim.auto) T = clamp(T - Math.sign(e.deltaY) * 0.06); }, { passive: false });

    const PUSH = ['Space', 'Enter', 'KeyE', 'ArrowUp'];
    function onKey(e, on) {
      const c = e.code; if (!on) { K.delete(c); if (PUSH.includes(c) && padId == null && !PUSH.some(q => K.has(q))) lift(); if (sim.free && c === L.dk) { L.dk = null; lift(); } return; }
      if (c === 'Tab' || c.startsWith('Arrow') || c === 'Space') e.preventDefault(); if (e.repeat) return; if (c === 'Escape') return card ? closeCard() : L.finish(false); if (card) { if (c === 'Enter' || c === 'Space') { e.preventDefault(); closeCard(); } return; }
      K.add(c); if (sim.free && /^(Digit|Numpad)[1-7]$/.test(c)) { const i = +c.slice(-1) - 1; if (i < sim.n) { lift(); x = (i + 0.5) / sim.n; grip(); L.dk = c; } return; }
      if (PUSH.includes(c)) { e.preventDefault(); grip(); } else if (!down || !sim.grips) step(c === 'KeyD' || c === 'ArrowRight' ? 1 : c === 'KeyA' || c === 'ArrowLeft' ? -1 : 0);
    }
    function step(d) { if (d && sim.family !== 'guardas') { const i = clamp(Math.round(x * sim.n - 0.5) + d, 0, sim.n - 1); x = (i + 0.5) / sim.n; } }
    function tick(dt, inp) {
      if (ui.stack.at(-1) !== s) return paint();
      const P = a => !!inp?.held?.has?.('pad:' + a), take = a => !!inp?.take?.(a); if (take('menuBack')) return card ? closeCard() : L.finish(false); const ok = take('ok'); if (card) { if (ok) closeCard(); return paint(); }
      if (take('navLeft')) step(-1); if (take('navRight')) step(1); if (P('jump') && !L.pd) { L.pd = true; grip(); } else if (!P('jump') && L.pd) { L.pd = false; lift(); }
      const key = down && dragY == null, side = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) + (sim.family === 'guardas' ? inp?.look && inp.lastDevice === 'pad' ? inp.move.x : 0 : 0);
      if (sim.family === 'guardas' && side) x = clamp(clamp(x, sim.dep - 0.06, sim.dep + 0.06) + side * 0.5 * dt); if (key) want = Math.min(1.1, want + (RATE[sim.family] ?? 1) * (sim.clean > 0 ? 0.25 : 1) * dt); if (K.has('ArrowDown') || K.has('KeyX')) { if (!down && (sim.family === 'oido' || sim.family === 'palancas')) { grip(); L.low = true; } if (L.low) want = Math.max(0, want - ((RATE[sim.family] ?? 1) * (key ? sim.clean > 0 ? 0.5 : 2 : 1)) * dt); } else if (L.low) { L.low = false; lift(); }
      if (F.spring) { const on = spring || K.has('KeyW') || K.has('ShiftLeft') || K.has('ShiftRight') || P('throw'); T = clamp(T + (on ? 12 : -9) * dt); } else if (!sim.auto) { const d = (K.has('KeyW') || P('throw') ? 1 : 0) - (K.has('KeyS') || P('run') ? 1 : 0); T = clamp(T + d * (sim.family === 'cadena' || sim.family === 'trece' ? 1.8 : 0.85) * dt); } else T = sim.wind;
      for (let q = Math.min(dt, 0.1); q > 1e-4; q -= 1 / 60) { sim.step(Math.min(q, 1 / 60), { T, x, want, down }); if (sim.gap > 0 && down) { if (dragY != null) { base = 0; want = 0; } else want = 0; if (!sim.o.refuse) lift(); } }
      if (sim.time > 0 && !sim.done && !sim.lost) { left -= dt; bar.style.setProperty('--v', clamp(left / sim.time).toFixed(3)); bar.classList.toggle('hot', left < 12); if (left <= 0) { sfx('pin_fail', 1, 0.7); return L.finish(false); } }
      if (sim.done || sim.lost) { if (!over) { lift(); if (sim.done) setTimeout(() => sfx(o.reverse ? 'lock_shut' : 'lock_open'), 170); } over += dt; if (over > (sim.done ? 1.15 : 1.7)) return L.finish(sim.done); }
      loud = Math.max(0, loud - dt * 9); shook = Math.max(0, shook - dt * 4); wt -= dt; if (o.watch && wt <= 0) { wt = 0.25; const w = o.watch(); watch.textContent = w ? STATE[w] ?? '' : 'Nadie cerca'; watch.className = 'lk-watch on ' + (w ?? ''); } paint();
    }
    function paint() {
      const cw = cv.clientWidth || 600, dpr = Math.min(2, devicePixelRatio || 1), pw = Math.round(cw * dpr), ph = Math.round(cw * H / W * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
      const c = ctx, sh = opts_shake() ? shook * Math.sin(sim.t * 80) * 4 : 0; c.setTransform(pw / W, 0, 0, pw / W, sh, 0); c.clearRect(-9, 0, W + 18, H); c.lineCap = 'round'; c.lineJoin = 'round'; const g = c.createRadialGradient(330, 130, 20, 330, 150, 420); g.addColorStop(0, 'rgba(22,28,66,.9)'); g.addColorStop(1, 'rgba(8,10,34,.8)'); c.fillStyle = g; c.fillRect(-9, 0, W + 18, H);
      const u = sim.done ? clamp(over / 0.7) : 0, e = u * u * (3 - 2 * u), k = kit(c, M); let solid = false; if (view === undefined) { c.fillStyle = '#050406'; c.fillRect(-9, 0, W + 18, H); } else if (view) try { view.paint(ctx, pw, ph, e, sh); solid = true; } catch (err) { console.warn('lock3d: back to the drawing', err); L.view = null; bye(); } if (view === null) DRAW[sim.family](sim, k, e); if (e > 0 && !solid) { c.fillStyle = `rgba(${M.glow},${(0.22 * Math.sin(e * Math.PI)).toFixed(3)})`; c.fillRect(-9, 0, W + 18, H); }
      knob.style.bottom = (T * 100).toFixed(1) + '%'; const Z = F.zones.find(z => T <= z[1]) ?? F.zones.at(-1); if (last[0] !== Z[2]) { last[0] = Z[2]; knob.className = 'lk-knob ' + Z[2]; knob.textContent = Z[3]; F.zones.forEach((z, i) => track.children[i].classList.toggle('here', z === Z)); } const v = Math.round(T * 100); if (last[1] !== v) { last[1] = v; lev.setAttribute('aria-valuenow', v); lev.setAttribute('aria-valuetext', Z[3]); }
      const NP = Math.max(0, sim.picks); if (last[2] !== NP) { last[2] = NP; picks.replaceChildren(...Array.from({ length: NP }, () => el('i'))); picks.hidden = sim.family === 'trece' || sim.family === 'candao'; } picks.style.setProperty('--bend', sim.stress.toFixed(2)); earB.style.setProperty('--v', clamp(loud / 14).toFixed(3)); earI.className = loud > 8 ? 'hot' : '';
      if (sim.o.lesson) { const low = T < (sim.dropT ?? 0); [...foot.children].forEach((n, i) => n.classList.toggle('off', low ? i > 0 : i === 0)); }
      rich(hint, sim.done ? (o.reverse ? 'Cerrá.' : 'Abierta.') : sim.hint());
    }
    intro(); paint();
  });
}
const opts_shake = () => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
