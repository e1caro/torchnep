// How a phone keeps moving smoothly. Every second it is asked how long the pictures took and how much of that was the game's own work, and something is given up or given back:
// first points of the picture (when it is the graphics chip that is late), then thirty pictures a second instead of sixty, then points again. An even thirty looks smoother than forty that come and go.
// It works at every level of graphics, also when the player has chosen one: choosing the lowest must never make the game slower.
const LOOK = 0.8;   // seconds of each look

export class Soltura {
  constructor() { this.scale = 1; this.cap = 1; this.want = 60; this.half = false; this.reset(); this.good = 0; this.top = 1; this.topT = 0; this.halfT = 0; this.again = 20; this.stuck = 0; this.cut = null; this.notChip = 0; }
  /** After a change of place, of size or of level: what comes next is not the usual pace. */
  reset(wait = 1.2) { this.gaps = []; this.js = 0; this.t = -wait; }
  /** The most pictures a second. */
  get limit() { return this.half ? 30 : this.want; }
  /** gap: seconds since the last picture; js: milliseconds of work in it; rate: pictures a second that the screen would give now. True when scale, half or stuck changed. */
  tick(gap, js, rate) {
    this.t += gap; if (this.topT > 0 && (this.topT -= gap) <= 0) this.top = 1; if (this.t < 0) return false;
    this.gaps.push(gap * 1000); this.js += js; if (this.t < LOOK || this.gaps.length < 6) return false;
    const L = this.gaps.sort((a, b) => a - b), n = Math.ceil(L.length * 0.85), g = L.slice(0, n).reduce((s, x) => s + x, 0) / n, work = this.js / L.length, T = 1000 / rate, max = Math.min(this.cap, this.top); this.reset(0);
    if (this.notChip > 0) this.notChip -= LOOK; const cut = this.cut; this.cut = null;
    if (this.scale > max + 0.001) { this.scale = max; this.reset(0.3); return true; }   // the phone is getting hot
    if (g > T * 1.12) {   // late
      this.good = 0; if (cut && g > cut.g * 0.9) { this.scale = Math.min(this.cap, cut.scale); this.top = 1; this.notChip = 45; this.reset(0.3); return true; }   // fewer points did not help: the chip is not what is late, they are given back
      const chip = work < g * 0.62 && this.notChip <= 0, floor = this.half || this.want <= 30 ? 0.5 : 0.72;
      if (chip && this.scale > floor + 0.01) { this.cut = { g, scale: this.scale }; this.scale = Math.max(floor, this.scale * Math.max(0.7, Math.min(0.94, Math.sqrt(T * 0.92 / g)))); this.top = Math.min(this.top, Math.max(this.scale + 0.06, 0.5)); this.topT = 45; this.reset(0.3); return true; }
      if (!this.half && this.want > 30) { this.half = true; this.halfT = 0; this.scale = Math.min(this.cap, 1); this.top = 1; this.reset(0.5); return true; }
      if (++this.stuck === 4) return true;   // nothing left to give here: the level has to come down
      return false;
    }
    this.stuck = 0; if (g > T * 1.05) return false; this.good++;
    if (this.half) { this.halfT += LOOK; if (work < 9 && this.scale > 0.93 && this.halfT > this.again) { this.half = false; this.again = Math.min(600, this.again * 3); this.good = 0; this.reset(0.5); return true; } }   // there may be time for sixty after all
    if (this.good >= 12 && this.scale < max - 0.05) { this.good = 0; this.scale = Math.min(max, this.scale + 0.06); this.reset(0.3); return true; }
    return false;
  }
}
