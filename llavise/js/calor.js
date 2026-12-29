// The heat of a phone. A phone that gets too hot slows itself down to half, all at once, and the game stumbles for minutes. Here it is asked how hot it is about to be (the app for Android knows: MainActivity.java, calor),
// and the game does a little less before that happens: first fewer points, then thirty pictures a second; and gives it back slowly when the phone has cooled. With the battery saver on it is thirty from the start.
// In a browser, or in an app older than this, nobody answers and nothing changes.
const EVERY = 10;   // seconds between questions: Android wants no more

export class Calor {
  constructor(ask = globalThis.LlaviseFono?.calor ? () => globalThis.LlaviseFono.calor() : null) { this.ask = ask; this.t = EVERY - 3; this.step = 0; this.cool = 0; this.saver = false; }
  /** The largest share of the points that may be drawn. */
  get cap() { return [1, 0.85, 0.72, 0.72][this.step]; }
  /** The most pictures a second, given what the player wants (0: no limit). */
  limit(want) { return this.saver || this.step > 2 ? want ? Math.min(want, 30) : 30 : want; }
  /** True when something has changed. */
  tick(dt) {
    if (!this.ask || (this.t += dt) < EVERY) return false; this.t = 0; let h, now, save; try { [h, now, save] = String(this.ask()).split(',').map(Number); } catch (e) { this.ask = null; return false; } if (!(now >= 0)) return false;
    const was = this.step + (this.saver ? 10 : 0); this.saver = save === 1;
    // h is 1 where the phone starts to slow down. now: 1 a little hot, 2 it is already slowing down, 3 and more in earnest
    const hot = now >= 3 || h >= 1 ? 3 : now === 2 || h >= 0.93 ? 2 : h >= 0.85 ? 1 : 0;
    if (hot > this.step) { this.step = Math.min(hot, this.step + (hot === 3 ? 2 : 1)); this.cool = 0; } else if (hot < this.step && (h < 0 ? now === 0 : h < 0.8)) { if (++this.cool >= 6) { this.step--; this.cool = 0; } } else this.cool = 0;   // a minute cool for each step back, or it would go up and down for ever
    return was !== this.step + (this.saver ? 10 : 0);
  }
}
