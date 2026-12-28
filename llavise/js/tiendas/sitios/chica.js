// The small shop that all small shops of the city are: one door, one window, a counter at the back and somebody behind it. What makes each one itself is painted and
// hung by its own functions (escaparate, dentro). Local frame: x right, z into the street, inside z < 0.
import * as THREE from 'three';
import { B, lathe, pint, liso, cristal, pintura, azulejos, rotulo, pisoAlto, quad, frente, sala, mostrador, tira } from '../kit.js';
import { rng } from '../../core.js';
import { escribe } from '../../rotulo.js';

const { PI, sin, cos } = Math;
/** o: { lado: which side the door is (1 right, -1 left), D, H, mad, mad2: the two paints of the wood, mat: the wall, sala: {...}, mostrador: {...}, toldo, rotulo: text, sub, letras: { bg, fg }, tejuela: a sign of tiles instead,
 *      piso: {...}, cristal: words on the glass, luz: colour, escaparate(b, x, w, y), dentro(b, { W, D, H, s, cx, zc, y }), calle(b, ...), mas: what else the place gives back, or a function } */
export const chica = o => (w, L) => {
  const { M, K } = w, W = L.w, D = o.D ?? 4.3, H = 3.5, s = o.lado ?? 1, b = new B(M), md = pint(M, o.mad ?? 0x3a2216, 0.32), m2 = pint(M, o.mad2 ?? 0x6a4128, 0.34), gl = cristal(), R = rng(o.semilla ?? 5);
  const xa = -s * (W / 2 - 0.42), xb = s * (W / 2 - 1.86), wx = (xa + xb) / 2, ww = Math.abs(xa - xb), px = s * (W / 2 - 1.02), pw = 1.08, y0 = o.repisa ?? 0.6, y1 = 2.6, ctx = { W, D, H, s, wx, ww, px, R, M, K, P: w.P, md, m2, y0, y1 };
  frente(b, W, H, [{ x: wx, w: ww, y0, y1 }, { x: px, w: pw, y0: 0, y1: 2.5 }], { mat: o.mat ?? 'cal', dentro: o.pared ?? 'albero', zocalo: o.zocalo ?? null, alto: 0.6 });
  // the wood round the holes, and the board over them
  if (!o.desnuda) { for (const x of [xa + s * 0.0, xb - s * 0.0, px - s * (pw / 2 + 0.09), px + s * (pw / 2 + 0.09)]) { b.box(md, 0.17, y1 + 0.02, 0.1, x, 0, 0.05); b.box(m2, 0.09, y1 - 0.7, 0.025, x, 0.5, 0.108); b.box(md, 0.22, 0.14, 0.14, x, 0, 0.07); }
    b.box(md, ww, y0 - 0.03, 0.06, wx, 0, 0.03); const n = Math.max(2, Math.round(ww / 0.8)); for (let i = 0; i < n; i++) b.box(m2, ww / n - 0.16, y0 - 0.22, 0.03, wx - ww / 2 + (i + 0.5) * ww / n, 0.1, 0.066);
    b.box(md, W - 0.36, 0.72, 0.12, 0, y1, 0.06); b.box(md, W - 0.2, 0.08, 0.3, 0, y1 + 0.72, 0.1); b.box(m2, W - 0.3, 0.035, 0.2, 0, y1 - 0.02, 0.08); rotulo(b, o.rotulo, { w: Math.min(W - 0.9, 4.6), h: 0.6, bg: null, fg: '#e8c069', line: false, glow: 0.35, sub: o.sub, ...o.letras }, 0, y1 + 0.07, 0.124); }
  else azulejos(b, o.rotulo, { t: o.teja ?? 0.27, top: o.sub, glow: 0.3 }, 0, y1 + 0.14, 0.03);
  b.box(md, ww, 0.05, 0.16, wx, y0 - 0.03, 0.02); for (const x of [wx - ww / 2 + 0.03, wx + ww / 2 - 0.03]) b.box(md, 0.06, y1 - y0, 0.08, x, y0, 0); b.box(md, ww, 0.06, 0.08, wx, y1 - 0.06, 0); if (ww > 2.6) b.box(md, 0.045, y1 - y0, 0.06, wx, y0, 0);
  b.put(gl, quad(ww - 0.1, y1 - y0 - 0.1), wx, (y0 + y1) / 2, 0.01); b.col(ww, y1, 0.1, wx, 0, 0, 0, false);
  if (o.cristal) b.put(pintura('vid' + o.cristal, 720, 110, (c, w2, h2) => { c.clearRect(0, 0, w2, h2); escribe(c, o.cristal, w2 / 2, 70, 42, { mano: 'ligada', oro: 1, max: w2 - 30, sombra: { x: 3, y: 4, col: '#1c1108' }, gasto: 'oro', k: 0.6, rubrica: 1 }); }, { alpha: 1, rough: 0.2, glow: 0.5 }), quad(Math.min(ww * 0.8, 2.3), Math.min(ww * 0.8, 2.3) * 110 / 720), wx + (ww > 2.6 ? 0 : 0), y1 - 0.36, 0.025);
  pisoAlto(b, K, W, { y0: H + 0.0, y1: 7.0, mat: o.mat ?? 'cal', trim: 'albero', n: W > 6.2 ? 3 : 2, seed: 31 + W * 10 | 0, lit: [0], ...o.piso });
  // the door, open against the wall inside, with its panes
  b.dentro = 0.14; const hx = px + s * (pw / 2 - 0.02), dz = -0.34 - pw / 2; b.box(md, 0.05, 2.42, pw - 0.06, hx + s * 0.02, 0.02, dz); b.box(m2, 0.02, 0.8, pw - 0.3, hx - s * 0.012, 0.18, dz); b.box(gl, 0.02, 1.2, pw - 0.3, hx - s * 0.02, 1.1, dz); b.put('bronce', new THREE.SphereGeometry(0.03, 10, 8), hx - s * 0.05, 1.04, dz - pw / 2 + 0.12);
  // the window: a deck behind the glass, low enough to look over
  b.dentro = 0.32; b.box(md, ww - 0.06, y0 - 0.02, 0.62, wx, 0, -0.68); b.box(m2, ww - 0.06, 0.03, 0.72, wx, y0 - 0.02, -0.66); b.col(ww, y0 + 0.35, 0.64, wx, 0, -0.68); tira(b, ww - 0.2, wx, y1 - 0.08, -0.22); ctx.y = y0 + 0.012; o.escaparate?.(b, ctx);
  // the room
  b.dentro = o.brillo ?? 0.24; sala(b, W, D, H, { suelo: 'barro', pared: 'albero', techo: 'madera', vigas: 5, ...o.sala }); const cl = o.largo ?? Math.min(W - 1.9, 3.3), cx = -s * (W / 2 - 0.35 - cl / 2), zc = -D + 1.42; mostrador(b, cl, { cuerpo: md, tapa: 'marmol', panel: m2, paneles: Math.round(cl / 0.8), h: 1.0, d: 0.5, ...o.mostrador }, cx, 0, zc); Object.assign(ctx, { cl, cx, zc, yc: (o.mostrador?.h ?? 1.0) }); o.dentro?.(b, ctx);
  b.light(cx * 0.4, H - 0.75, -D * 0.52, { color: o.luz ?? 0xffb868, intensity: o.k ?? 1.15, range: 8.5 }).light(wx, y1 - 0.25, -0.62, { color: o.luz ?? 0xffc884, intensity: 0.75, range: 4.5 });
  b.dentro = 0; o.calle?.(b, ctx); L.add(b.group(o.id ?? 'chica'), 0, 0);
  const mas = typeof o.mas === 'function' ? o.mas(ctx, w, L) : o.mas ?? {};
  return { barra: [cx + s * 0.1, zc + 0.72], barman: [cx, zc - 0.58], barmanYaw: 0, voz: [cx, 1.65, zc - 0.5], puerta: [px, 0.6], ...mas };
};
/** A few wisps that rise from a point of the shop: incense, a kettle, a pan. */
let W0; export function humillo(n, p, { alto = 1.3, ancho = 0.22, col = 0xd8d4e0, op = 0.24, vel = 0.16 } = {}) {
  W0 ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const G = new THREE.Group(), l = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W0, color: col, transparent: true, depthWrite: false, opacity: 0 })); s.t = i / n; s.k = i * 2.4; G.add(s); return s; });
  return (dt, T, S) => { if (G.parent !== S.eng.world.root) S.eng.world.root.add(G); const q = T.L.at(p[0], p[2], p[1]); for (const s of l) { s.t += dt * vel; if (s.t > 1) s.t -= 1; const t = s.t; s.position.set(q.x + sin(s.k + t * 5) * ancho * t, q.y + t * alto, q.z + cos(s.k * 1.3 + t * 4) * ancho * t); s.scale.setScalar(0.13 + 0.55 * t); s.material.rotation = s.k + t * 2; s.material.opacity = op * sin(PI * Math.min(1, t * 1.02)) * (1 - t * 0.4); } };
}
/** A wax candle. */
export const cirio = (b, x, y, z, h, r, col, lit = false) => { b.put(liso(col, 0.42), lathe([[0, 0], [r, 0], [r, h - r * 0.4], [r * 0.7, h], [0, h]], 9), x, y, z); b.put(liso(0x2a2420, 0.9), lathe([[0.0025, 0], [0.0025, 0.012], [0, 0.013]], 4), x, y + h, z); if (lit) b.put('llama', lathe([[0, 0], [0.007, 0.009], [0.006, 0.02], [0, 0.036]], 7), x, y + h + 0.01, z); };
