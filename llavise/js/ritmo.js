// How often a picture is made. A screen of 120 or 144 beats a second does not need the whole game worked out 144 times: the player says how many pictures a second (Ajustes),
// and here one of every so many beats of the screen is taken, always the same number, so that each picture stays up as long as the one before. Three pictures up for two beats and
// one for three is what the eye sees as a stumble, and that is what a plain limit of 60 gives on a screen of 90 or 144.
const SCREENS = [24, 30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 170, 175, 180, 200, 240, 280, 300, 360, 480, 500];

/** Every how many beats of a screen of hz a picture is made, for a limit of so many a second (0: no limit). A little over the limit is let by: 72 on a screen of 144, not 48. */
export const division = (hz, limit) => limit ? Math.max(1, Math.ceil(hz / (limit * 1.26) - 0.001)) : 1;

export class Ritmo {
  constructor() { this.limit = 60; this.gaps = []; this.n = 0; this.hz = 0; this.guess = 0; this.div = 1; this.dt = 0; this.beat = this.last = 0; }
  /** How many pictures a second there are when all goes well. */
  get rate() { return this.hz ? this.hz / this.div : 60; }
  setLimit(n) { this.limit = n; this.div = this.hz ? division(this.hz, n) : 1; }
  /** Called at every beat of the screen, with its time in milliseconds. True when a picture is due; dt is then the time since the last one, in seconds. all: every beat is taken (the test player). */
  due(now, all = false) {
    const gap = now - this.beat; this.beat = now; if (gap > 1.5 && gap < 90) { this.gaps[this.n++ % 48] = gap; if (this.n % 12 === 0) this.listen(); }
    const since = now - this.last; if (!this.hz) { this.last = now; this.dt = Math.max(0, since) / 1000; return true; }
    const one = 1000 / this.hz, k = Math.round(since / one); if (k < this.div && !all) return false;
    this.last = now; this.dt = k && Math.abs(since - k * one) < one * 0.3 ? k / this.hz : since / 1000; return true;   // whole beats: the clock of a browser trembles, the screen does not
  }
  /** The beat of the screen, from the shorter gaps: the long ones are pictures that came late. A phone changes it on its own (120 while it is touched, 60 when not), so it is always listened to. */
  listen() {
    const L = [...this.gaps].sort((a, b) => a - b), low = L[L.length >> 2], M = L.filter(g => g < low * 1.25 && g > low * 0.8), hz = 1000 * M.length / M.reduce((s, g) => s + g, 0);
    let best = Math.round(hz), d = 0.035; for (const s of SCREENS) if (Math.abs(s / hz - 1) < d) { d = Math.abs(s / hz - 1); best = s; }
    if (best !== this.guess) { this.guess = best; if (this.hz) return; } if (best !== this.hz) { this.hz = best; this.div = division(best, this.limit); }   // heard twice running before it is believed
  }
}
