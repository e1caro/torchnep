// Her breath: five tiles on the wall that say CORRE, one hand-painted letter to a tile. While she sprints they crack and drop off one by one,
// from the last letter to the first; when she walks the pieces climb back and the tile is whole again. js/player.js keeps the count (Breath), this draws it.
import { ATLAS, foto } from './azulejo.js';

const WORD = ['C', 'O', 'R', 'R', 'E'], N = WORD.length, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - x) ** 3;
export const BREATH = { tile: 1.7, mend: 1.35, rest: 0.95, tired: 4, wait: 0.5, top: 6.4, slow: 2.6 };   // seconds of sprint in a tile, seconds to mend one walking and standing, how long she drags her feet once the last is gone
/** The count. whole: tiles on the wall; crack: how much of the next to fall is spent; mend: how much of the next to come back is there. */
export class Breath {
  constructor() { this.full(); this.k = 1; }
  full() { this.whole = N; this.crack = 0; this.mend = 0; this.tired = 0; this.lag = 0; this.used = false; }
  get can() { return this.whole > 0 && !(this.tired > 0); }
  /** One step. running: she sprints now; still: she stands; hunted: fear lends her wind. Returns 'fall', 'out' or 'back' when a tile does. */
  step(dt, running, still, hunted) {
    if (running) { this.used = true; this.lag = BREATH.wait; this.mend = Math.max(0, this.mend - dt * 2); this.crack += dt / BREATH.tile * this.k * (hunted ? 0.5 : 1); if (this.crack < 1) return null; this.crack = 0; this.whole--; if (this.whole) return 'fall'; this.tired = BREATH.tired; return 'out'; }
    this.tired = Math.max(0, this.tired - dt); if ((this.lag -= dt) > 0) return null; const v = dt / (still ? BREATH.rest : BREATH.mend);
    if (this.crack > 0) { this.crack = Math.max(0, this.crack - v * 1.4); return null; } if (this.whole >= N) return null;
    if ((this.mend += v) < 1) return null; this.mend = 0; this.whole++; return 'back';
  }
}

// ---------------------------------------------------------------- the drawing
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** A square broken as a plate breaks: around a few points, each piece what lies nearest to its own. In units of the side. */
function shards(seed) {
  const R = dice(seed), P = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * 6.283 + R() * 0.7, r = i === 6 ? 0.06 : 0.24 + R() * 0.2; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]; });
  return P.map((p, i) => { let g = [[0, 0], [1, 0], [1, 1], [0, 1]];
    P.forEach((q, j) => { if (j === i) return; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], side = v => (v[0] - mx) * dx + (v[1] - my) * dy, o = [];
      g.forEach((a, k) => { const b = g[(k + 1) % g.length], u = side(a), v = side(b); if (u <= 0) o.push(a); if (u * v < 0) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); g = o; });
    const c = g.reduce((s, v) => [s[0] + v[0] / g.length, s[1] + v[1] / g.length], [0, 0]); return { g, c, a: R() * 6.283, vx: (c[0] - 0.5) * 3 + (R() - 0.5) * 1.2, vy: -1.4 - R() * 1.8, w: (R() - 0.5) * 9, t0: R() * 0.35 }; });
}
export class Azulejos {
  constructor() {
    const e = this.el = document.createElement('div'); e.id = 'aliento'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Aliento'); this.cv = document.createElement('canvas'); e.append(this.cv); this.g = this.cv.getContext('2d');
    this.T = WORD.map((ch, i) => ({ ch, i, on: 1, fall: null, back: 0, S: shards(31 + i * 17), pic: null })); this.t = 0; this.quiet = 9; this.shown = false; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /** The tiles, cut out of the photograph of the whole alphabet at the size they are shown at. */
  develop(px) {
    const f = foto('atlas'); if (!f.img) { f.ready.then(() => { this.px = 0; }); return false; } const s = f.img.naturalWidth / 1268, seen = {};
    for (const t of this.T) { const spots = []; ATLAS.forEach((row, y) => [...row].forEach((c, x) => { if (c === t.ch) spots.push([x, y]); })); const [x, y] = spots[(seen[t.ch] = (seen[t.ch] ?? -1) + 1) % spots.length], c = t.pic ??= document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(f.img, (34 + x * 100) * s, (34 + y * 100) * s, 100 * s, 100 * s, 0, 0, px, px); }
    return true;
  }
  drop(i) { const t = this.T[i]; t.on = 0; t.back = 0; t.fall = { t: 0, S: t.S.map(s => ({ ...s, vx: s.vx + (Math.random() - 0.5), w: s.w * (0.7 + Math.random() * 0.6) })) }; }
  /** Every frame. b: the Breath. */
  tick(dt, b) {
    this.t += dt; let busy = false;
    for (const t of this.T) {
      if (t.i < b.whole) { if (!t.on) { t.on = 1; t.set = 0.35; } } else if (t.on) this.drop(t.i);
      if (t.fall && (t.fall.t += dt) > 1) t.fall = null; t.back = t.i === b.whole ? b.mend : 0; t.set = Math.max(0, (t.set ?? 0) - dt); t.crack = t.i === b.whole - 1 ? b.crack : 0; busy ||= !!t.fall || t.back > 0 || t.set > 0 || t.crack > 0;
    }
    if (busy || b.whole < N) this.quiet = 0; else this.quiet += dt; const show = this.quiet < 1.3; if (show !== this.shown) { this.shown = show; this.el.classList.toggle('on', show); } this.el.classList.toggle('out', b.tired > 0);
    if (!show && this.quiet > 2) return; const w = this.el.clientWidth; if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1), px = Math.round(w / 5.7 * dpr); if (px !== this.px) { this.cv.width = Math.round(px * 5.7); this.cv.height = Math.round(px * 3.1); if (this.develop(px)) this.px = px; }
    if (this.px) this.paint(px, b);
  }
  paint(s, b) {
    const g = this.g, W = this.cv.width, m = s * 0.35, y0 = s * 0.35; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, this.cv.height); g.lineJoin = g.lineCap = 'round';
    // the bed of mortar the tiles sit in
    g.fillStyle = 'rgba(8,9,20,.45)'; g.fillRect(m - s * 0.1, y0 - s * 0.05, 5 * s + s * 0.2, s * 1.2); g.fillStyle = '#6f6555'; g.fillRect(m - s * 0.09, y0 - s * 0.09, 5 * s + s * 0.18, s * 1.18); const R = dice(5);
    for (let i = 0; i < 5; i++) { const x = m + i * s; g.fillStyle = '#857a66'; g.fillRect(x + s * 0.05, y0 + s * 0.05, s * 0.9, s * 0.9); g.strokeStyle = 'rgba(50,42,32,.38)'; g.lineWidth = s * 0.035; g.beginPath(); for (let k = 0; k < 6; k++) { const yy = y0 + s * (0.14 + k * 0.145), a = R() * 0.03; g.moveTo(x + s * 0.1, yy + a * s); g.quadraticCurveTo(x + s * 0.5, yy - s * 0.05, x + s * 0.9, yy + a * s); } g.stroke(); }
    const poly = (S) => { g.beginPath(); S.g.forEach((v, k) => (k ? g.lineTo : g.moveTo).call(g, (v[0] - S.c[0]) * s, (v[1] - S.c[1]) * s)); g.closePath(); };
    const shard = (t, S, x, y, a, al, sc = 1) => { g.save(); g.globalAlpha = al; g.translate(m + t.i * s + x * s, y0 + y * s); g.rotate(a); g.scale(sc, sc); poly(S); g.save(); g.clip(); g.drawImage(t.pic, -S.c[0] * s, -S.c[1] * s); g.restore(); g.strokeStyle = 'rgba(178,96,58,.85)'; g.lineWidth = Math.max(1, s * 0.025); g.stroke(); g.restore(); };
    for (const t of this.T) {
      const x = m + t.i * s, last = t.i === b.whole - 1 && b.crack > 0.55 && !this.calm, q = last ? (b.crack - 0.55) / 0.45 : 0;
      if (t.on) {   // on the wall; about to fall it trembles and comes away at the top
        const k = t.set > 0 && !this.calm ? 1 + 0.12 * Math.sin(t.set / 0.35 * Math.PI) : 1; g.save(); g.translate(x + s / 2 + Math.sin(this.t * 47) * q * s * 0.02, y0 + s / 2 + q * s * 0.03); g.rotate(q * (0.05 + 0.03 * Math.sin(this.t * 31))); g.scale(k, k); if (q) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = s * 0.16 * q; g.shadowOffsetY = s * 0.08 * q; } g.drawImage(t.pic, -s / 2, -s / 2); g.shadowColor = 'transparent';
        if (t.crack > 0.04) { g.beginPath(); g.rect(-s * 0.48, -s * 0.48, s * 0.96, s * 0.96); g.clip(); g.strokeStyle = 'rgba(58,36,26,.9)'; g.lineWidth = Math.max(1, s * 0.022); t.S.forEach((S, i) => { if (t.crack * 7.5 < i) return; const f = clamp(t.crack * 7.5 - i); g.beginPath(); const L = S.g.length, n = L * f; for (let j = 0; j <= Math.ceil(n); j++) { const a = S.g[j % L], c = S.g[(j + 1) % L], u = j + 1 > n ? n - Math.floor(n) : 1; if (!j) g.moveTo((a[0] - 0.5) * s, (a[1] - 0.5) * s); if (j < n) g.lineTo((a[0] + (c[0] - a[0]) * u - 0.5) * s, (a[1] + (c[1] - a[1]) * u - 0.5) * s); } g.stroke(); }); }
        if (t.set > 0) { g.globalAlpha = t.set / 0.35 * 0.6; g.fillStyle = '#fff6df'; g.fillRect(-s * 0.48, -s * 0.48, s * 0.96, s * 0.96); } g.restore();
      }
      if (t.fall) { const u = t.fall.t; if (this.calm) { g.save(); g.globalAlpha = Math.max(0, 1 - u * 2); g.drawImage(t.pic, x, y0); g.restore(); } else for (const S of t.fall.S) { const v = u * 1.05; shard(t, S, S.c[0] + S.vx * v * 0.55, S.c[1] + S.vy * v * 0.35 + 4.6 * v * v, S.w * v, clamp(2.6 - v * 2.7)); } }
      if (t.back > 0) { if (this.calm) { g.save(); g.globalAlpha = t.back * 0.8; g.drawImage(t.pic, x, y0); g.restore(); } else for (const S of t.S) { const u = ease(clamp((t.back - S.t0) / (0.98 - S.t0))); if (u > 0.01) shard(t, S, S.c[0] + Math.sin(S.a) * 0.5 * (1 - u), S.c[1] + 1.5 * (1 - u), S.w * 0.35 * (1 - u), clamp(u * 2.2)); } }
    }
  }
}
