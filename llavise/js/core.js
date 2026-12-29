// Small shared things: maths, random numbers, events, saved settings, quality levels.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const smooth = (t) => t * t * (3 - 2 * t);
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAngle = (a, b, lambda, dt) => a + angDiff(a, b) * (1 - Math.exp(-lambda * dt));
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

// events
const listeners = new Map();
export const ev = {
  on(name, fn) { (listeners.get(name) ?? listeners.set(name, new Set()).get(name)).add(fn); return () => listeners.get(name)?.delete(fn); },
  emit(name, data) { listeners.get(name)?.forEach(fn => { try { fn(data); } catch (e) { console.error('event ' + name, e); } }); },
};

// Saved data: the browser's storage if it is there, memory if not. The desktop program and the artifact page hook in here.
const mem = {};
export const store = {
  get(key, def) { try { const v = localStorage.getItem('llavise.' + key); return v == null ? (key in mem ? mem[key] : def) : JSON.parse(v); } catch (e) { return key in mem ? mem[key] : def; } },
  set(key, val) { mem[key] = val; try { localStorage.setItem('llavise.' + key, JSON.stringify(val)); } catch (e) { /* kept in memory */ } ev.emit('stored', { key, val }); },
  all() { const o = { ...mem }; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('llavise.')) o[k.slice(8)] = JSON.parse(localStorage.getItem(k)); } } catch (e) { /* memory only */ } return o; },
  load(obj) { for (const k in obj || {}) { mem[k] = obj[k]; try { localStorage.setItem('llavise.' + k, JSON.stringify(obj[k])); } catch (e) { /* memory only */ } } },
};

/** A spring that never overshoots, exact for any length of frame: v = [value, speed]; half: seconds to get half way. After Daniel Holden's spring.h (orangeduck/Motion-Matching, MIT). */
/** Half lives in seconds with which the player gets to the pace asked for, stops, and turns to where she goes. The walking engine (js/marcha.js) looks ahead with the same numbers. */
export const PASO = { go: 0.13, stop: 0.11, turn: 0.1 };
export function spring(v, goal, half, dt) { const y = 1.3862944 / (half + 1e-5), a = v[0] - goal, b = v[1] + a * y, e = Math.exp(-y * dt); v[0] = e * (a + b * dt) + goal; v[1] = e * (v[1] - b * y * dt); return v[0]; }

export const params = new URLSearchParams(location.search);
export const isTouch = (() => { try { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } })();

// Signs, labels and sheets are painted on 2D canvases and then handed to WebGL. Left alone the browser paints them on the graphics card, starts a second renderer there for it, and stops everything to bring
// back each picture that is read. In memory all of that is saved (in the Android emulator every shader made afterwards was thirty times slower as well). What is redrawn at every frame asks for the card itself: { willReadFrequently: false }.
if (params.get('lienzo') ? params.get('lienzo') === '1' : isTouch) for (const C of [globalThis.HTMLCanvasElement, globalThis.OffscreenCanvas]) if (C) {
  const own = C.prototype.getContext; C.prototype.getContext = function (kind, o) { return own.call(this, kind, kind === '2d' ? { willReadFrequently: true, ...o } : o); };
}

// Quality levels. detail: how finely the world is modelled by js/fino.js (2: phones, fine only at hand height; 3 and 5: fine all the way up; 1: the few-sided shapes it all began with). 'auto' picks one for the device and then lets the frame time move the render scale.
const LEVELS = {
  ultra: { scale: 1, maxDpr: 2, shadow: 4096, msaa: 4, ao: true, aoHalf: false, lights: 8, crowd: 1, reflect: 1024, dof: true, far: 220, tex: 'ultra', detail: 5 },
  high: { scale: 1, maxDpr: 1.5, shadow: 2048, msaa: 4, ao: true, aoHalf: false, lights: 6, crowd: 1, reflect: 1024, dof: true, far: 180, tex: 'high', detail: 3 },
  med: { scale: 1, maxDpr: 1.5, shadow: 2048, msaa: 2, ao: true, aoHalf: true, lights: 4, crowd: 0.65, reflect: 512, dof: false, far: 150, tex: 'med', detail: 3 },
  low: { ligera: true, scale: 1, maxDpr: 1.25, shadow: 1024, msaa: 0, ao: false, aoHalf: true, lights: 3, crowd: 0.4, reflect: 0, dof: false, far: 120, tex: 'low', detail: 2 },
};
export const Q = { level: 'med', ...LEVELS.med };
/** The name the graphics card gives itself, or '' when the browser will not say. */
function gpuName() {
  try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch (e) { return ''; }
}
export function setQuality(level) {
  let l = level;
  if (l === 'auto' || !LEVELS[l]) {
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4, gpu = Q.gpu ??= gpuName();
    // a phone or tablet: always the light way of drawing. The middle level costs the graphics chip eight times as much (3.1 against 0.39 ms on an RTX 4060, ch03) and looks nearly the same on a hand-sized screen. It is there for who chooses it.
    if (isTouch) l = 'low';
    else if (/SwiftShader|llvmpipe|Basic Render/i.test(gpu)) l = 'low';                                   // drawn by the processor
    else if (/RTX|GTX 1[0-9]{3}|GTX (97|98)0|Radeon (RX|Pro)|Arc\(TM\) [AB]\d|Apple M\d/i.test(gpu)) l = 'ultra';   // a graphics card of its own
    else l = cores >= 6 ? 'high' : 'med';
  }
  Object.assign(Q, { ligera: false }, LEVELS[l], { level: l, chosen: level, screen: 0 }); if (params.get('ligera') === '0') Q.ligera = false;   // ligera: the light way of drawing (js/ligera.js); ?ligera=0: as the other levels do it
  if (isTouch && l === 'low' && !store.get('lento', 0) && (navigator.hardwareConcurrency || 4) >= 8 && /Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G(7[1-9]\d|[89]\d\d)|Immortalis|Xclipse 9\d\d|Apple/i.test(Q.gpu ??= gpuName())) Q.maxDpr = 1.75;   // a chip of the upper range has room for more points; js/soltura.js takes them back if not
  if (isTouch && l === 'low') Q.msaa = 2;   // the sharp step follows the edges: they must not be saw teeth
  if (isTouch && l === 'med') { Q.detail = 2; Q.maxDpr = 1.75; }   // a phone has the memory of a phone
  if (params.has('screen') ? +params.get('screen') : isTouch && (l === 'low' || l === 'med')) Q.screen = +params.get('screen') || (l === 'low' ? 2 : 3);   // screen: how many points of the real screen the picture is shown at (js/nitido.js), however few it is drawn with
  return Q;
}

export const opts = Object.assign({ quality: 'auto', master: 0.9, music: 0.7, sfx: 0.9, sens: 1, invertY: false, textSize: 1, fps: 60, shake: true, walk: false, bright: 1, speed: false }, store.get('opts', {}));
export function saveOpts() { store.set('opts', opts); ev.emit('opts', opts); }
