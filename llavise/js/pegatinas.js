// The stickers of «Bravo, cerrajera»: what somebody in the neighbourhood who draws well would make for a locksmith who works alone. Cut vinyl with a white
// edge, stuck on a jacket and a motorbike for years: faded, scratched, a corner gone, a fold. Each paints itself in a square of 256.
//   pegatina(ctx, 'placa' | 'aro' | 'alas' | 'taller', { semilla, uso })
import { escribe, rotula, gasta, mide, mano, semilla } from './rotulo.js';
import { rng } from './core.js';

const { PI, sin, cos, max, hypot } = Math, TAU = PI * 2, AZUL = '#16356b', ROJO = '#b3261c', CREMA = '#f6ecd0', ORO = '#f2b92c', NEGRO = '#17151a';
const GORDA = mano('bodega', { w: 26, h: 0.42, an: 0.98, f: 0.44, sp: 13 }), FINA = mano('bodega', { w: 16, an: 0.8, sp: 17, esp: 34 }), LAZO = mano('ligada', { w: 21, fino: 7, sp: 6 });

/** A key lying along x: its bow round 0, 0, of radius R, the blade L long, the bit hanging. ojo: what is cut out of the bow; dy: how far under its middle the blade leaves. */
function llave(R, L, t, ojo = 'cerradura', dientes = 3, dy = 0) {
  const p = new Path2D(), s = Math.sign(L), a = Math.abs(L), X = v => s * v; p.arc(0, 0, R, 0, TAU); p.closePath(); const e0 = Math.sqrt(R * R - dy * dy);
  const q = new Path2D(); q.rect(Math.min(X(e0 * 0.8), X(a)), dy - t / 2, a - e0 * 0.8, t); const c = (x, w, h) => { const k = X(x), e = X(x + w); q.roundRect(Math.min(k, e), dy - h / 2, w, h, w * 0.3); }; c(e0 * 1.02, t * 0.5, t * 2.1); c(e0 * 1.02 + t * 0.85, t * 0.36, t * 1.7);
  const b = new Path2D(), w = R * 0.92, x0 = a - w - t * 0.35, h = dy + R * (dy ? 0.62 : 0.92), m = dy + (h - dy) * 0.5; b.moveTo(X(x0), dy); b.lineTo(X(x0), h); const n = dientes; for (let i = 0; i < n; i++) { const u = w / (n * 2 - 1), z = x0 + i * 2 * u, d = i === 1 ? dy + (h - dy) * 0.82 : h; b.lineTo(X(z), d); b.lineTo(X(z + u), d); if (i < n - 1) { b.lineTo(X(z + u), m); b.lineTo(X(z + 2 * u), m); } } b.lineTo(X(x0 + w), dy); b.closePath();
  const o = new Path2D(); if (ojo === 'cerradura') { const k = R * 0.3; o.arc(0, -k * 0.55, k, 0.72 * PI, 0.28 * PI + TAU * 0); o.lineTo(k * 0.95, k * 1.75); o.lineTo(-k * 0.95, k * 1.75); o.closePath(); } else if (ojo === 'corazon') { const k = R * 0.52; o.moveTo(0, k * 0.95); o.bezierCurveTo(-k * 1.5, -k * 0.1, -k * 0.75, -k * 1.15, 0, -k * 0.38); o.bezierCurveTo(k * 0.75, -k * 1.15, k * 1.5, -k * 0.1, 0, k * 0.95); o.closePath(); } else o.arc(0, 0, R * 0.52, 0, TAU);
  return { p, q, b, o, pinta(g, col, hueco, luz) { g.fillStyle = col; g.fill(this.q); g.fill(this.b); g.fill(this.p); if (luz) { g.strokeStyle = luz; g.lineCap = 'round'; g.lineWidth = t * 0.16; g.beginPath(); g.arc(0, 0, R * 0.82, PI * 1.08, PI * 1.6); g.moveTo(X(R * 1.3), dy - t * 0.24); g.lineTo(X(a - t * 0.6), dy - t * 0.24); g.stroke(); } if (hueco) { g.fillStyle = hueco; g.fill(this.o); } else { g.globalCompositeOperation = 'destination-out'; g.fill(this.o); g.globalCompositeOperation = 'source-over'; } } };
}
const DIBUJOS = {
  // the house mark: BRAVO on a band, its last letter the bow of a key that runs back under the other four
  placa(g) {
    g.save(); g.translate(128, 126); g.fillStyle = AZUL; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.fill(); g.strokeStyle = ORO; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 99, 0, TAU); g.stroke();
    g.save(); g.rotate(-0.04); escribe(g, 'CERRAJERA', 0, -75, 18.5, { mano: FINA, col: CREMA, arco: 75, max: 128, pelos: 0 }); g.restore(); g.save(); g.rotate(-0.24); escribe(g, 'SANTA CRUZ', 0, 87, 17.5, { mano: FINA, col: CREMA, arco: -87, pelos: 0 }); g.restore();
    g.rotate(-0.05); const w = 120, u = -39, v = 44, cinta = (e, a, b) => { g.beginPath(); g.moveTo(-w + e, a); g.quadraticCurveTo(0, a - 8, w - e, a); }; g.fillStyle = ROJO; cinta(0, u); g.lineTo(w - 6, (u + v) / 2); g.lineTo(w, v); g.quadraticCurveTo(0, v - 8, -w, v); g.lineTo(-w + 6, (u + v) / 2); g.closePath(); g.fill(); g.strokeStyle = CREMA; g.lineWidth = 2.4; cinta(9, u + 6); g.stroke(); cinta(9, v - 6); g.stroke();
    const S = { x: 5, y: 6, col: '#4a0c0a' }; escribe(g, 'BRAV', -101, 13, 41, { mano: GORDA, col: CREMA, al: 'izq', max: 144, sombra: S, pelos: 0 });
    g.translate(72, -5); const k = llave(29, -166, 7, 'cerradura', 3, 24); g.save(); g.translate(2, 2.6); k.pinta(g, '#4a0c0a', '#4a0c0a'); g.restore(); k.pinta(g, ORO, ROJO, '#ffeaa8'); g.restore();
    g.save(); g.translate(52, 206); g.rotate(-0.16); g.fillStyle = ORO; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 29 : 34; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fill(); escribe(g, '24', -3, 6, 25, { mano: GORDA, col: NEGRO, pelos: 0 }); escribe(g, 'horas', 1, 19, 14, { mano: LAZO, col: ROJO, pelos: 0 }); g.restore();
  },
  // small and round, for the breast of the jacket
  aro(g) {
    g.save(); g.translate(128, 128); g.rotate(-0.12); g.fillStyle = '#f0a81e'; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill(); g.fillStyle = '#1f6a62'; g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.fill(); g.strokeStyle = CREMA; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.stroke();
    escribe(g, '¿TE HAS QUEDAO', 0, -83, 21, { mano: FINA, col: NEGRO, arco: 83, pelos: 0 }); escribe(g, 'FUERA?', 0, 104, 23, { mano: FINA, col: NEGRO, arco: -104, pelos: 0 }); for (const s of [-1, 1]) { g.save(); g.rotate(s * 1.02); g.fillStyle = ROJO; g.translate(0, 94); g.rotate(PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
    g.save(); g.rotate(-0.62); g.translate(-32, -2); const k = llave(29, 96, 10, 'corazon'); g.save(); g.translate(4, 5); k.pinta(g, '#0f3a36', '#0f3a36'); g.restore(); k.pinta(g, CREMA, '#1f6a62', '#ffffff'); g.restore(); g.restore();
  },
  // for the motorbike: a wheel with two keys for wings
  alas(g) {
    g.save(); g.translate(128, 122); g.fillStyle = NEGRO; g.beginPath(); g.moveTo(-116, -34); g.quadraticCurveTo(0, -108, 116, -34); g.quadraticCurveTo(110, 40, 44, 74); g.quadraticCurveTo(0, 96, -44, 74); g.quadraticCurveTo(-110, 40, -116, -34); g.fill(); g.strokeStyle = ROJO; g.lineWidth = 4; g.beginPath(); g.moveTo(-108, -30); g.quadraticCurveTo(0, -99, 108, -30); g.quadraticCurveTo(102, 36, 41, 67); g.quadraticCurveTo(0, 87, -41, 67); g.quadraticCurveTo(-102, 36, -108, -30); g.stroke();
    escribe(g, 'ABRO', 0, -27, 42, { mano: GORDA, col: CREMA, arco: 230, sombra: { x: 5, y: 6, col: ROJO }, pelos: 0 });
    for (const s of [-1, 1]) for (const [r, L, a] of [[9, 66, -0.13], [7.5, 52, 0.24]]) { g.save(); g.scale(s, 1); g.translate(6, 10); g.rotate(a); g.translate(27, 0); llave(r, L, 5.6, 'aro', 2).pinta(g, ORO, NEGRO, '#ffe9a6'); g.restore(); }
    g.fillStyle = '#d9d4c6'; g.beginPath(); g.arc(0, 8, 21, 0, TAU); g.fill(); g.fillStyle = NEGRO; g.beginPath(); g.arc(0, 8, 16, 0, TAU); g.fill(); g.strokeStyle = '#d9d4c6'; g.lineWidth = 1.7; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; g.beginPath(); g.moveTo(cos(a) * 4, 8 + sin(a) * 4); g.lineTo(cos(a) * 17, 8 + sin(a) * 17); g.stroke(); } g.fillStyle = ROJO; g.beginPath(); g.arc(0, 8, 5, 0, TAU); g.fill();
    escribe(g, 'lo que sea', 0, 62, 34, { mano: LAZO, col: ORO, giro: -0.07, max: 118, pelos: 0 }); g.restore();
  },
  // the card she leaves: the mark without its badge, on yellow. A rectangle of 256 x 150
  taller(g) {
    g.fillStyle = '#f2c11f'; g.fillRect(0, 0, 256, 150); g.fillStyle = NEGRO; g.fillRect(0, 0, 256, 7); g.fillRect(0, 143, 256, 7); escribe(g, 'BRAV', 22, 58, 38, { mano: GORDA, col: NEGRO, al: 'izq', pelos: 0, max: 150 }); const x = 22 + Math.min(150, mide('BRAV', 38, { mano: GORDA })) + 26; g.save(); g.translate(x, 45); llave(25, -(x - 22), 6, 'cerradura', 3, 22).pinta(g, ROJO, '#f2c11f', '#e2705e'); g.restore();
    escribe(g, 'Espe Bravo · cerrajera', 234, 98, 15, { mano: LAZO, col: NEGRO, al: 'der', max: 168, pelos: 0 }); escribe(g, 'Abro y, si hace falta, cierro', 128, 116, 11, { mano: 'brocha', col: NEGRO, pelos: 0, max: 214 }); escribe(g, '24 HORAS', 22, 134, 11, { mano: FINA, col: ROJO, al: 'izq', pelos: 0 }); escribe(g, '40 € + desplazamiento', 234, 134, 10, { mano: 'brocha', col: ROJO, al: 'der', max: 140, pelos: 0 });
  },
};
/** The name of the business alone, w wide, letters standing on y: BRAV and a key that is the O and the line under it. o: col, llave, hueco (colour of the keyhole, the ground), sombra */
export function marca(g, x, y, w, o = {}) {
  const h = w * 0.19, R = w * 0.122, x0 = x - w / 2, L = { mano: GORDA, col: o.col ?? CREMA, al: 'izq', max: w * 0.735, pelos: 0, sombra: o.sombra && { x: 5, y: 6, col: o.sombra } }, b = Math.min(w * 0.735, mide('BRAV', h, L)), cx = x0 + b + R * 1.04, k = llave(R, x0 - cx, R * 0.25, 'cerradura', 3, R * 0.88);
  escribe(g, 'BRAV', x0, y, h, L); g.save(); g.translate(cx, y - h * 0.42); if (o.sombra) { g.save(); g.translate(w * 0.009, w * 0.011); k.pinta(g, o.sombra, o.hueco ?? NEGRO); g.restore(); } k.pinta(g, o.llave ?? ORO, o.hueco ?? NEGRO, o.brillo ?? 'rgba(255,240,190,.8)'); g.restore();
}
/** Paints a sticker in the square 0..256 of ctx. borde: width of the white edge; uso: how worn, 0 new to 1 */
export function pegatina(c, which, { semilla: n = 1, uso = 0.7, borde = 7 } = {}) {
  const M = c.getTransform(), k = max(0.5, hypot(M.a, M.b)), N = Math.round(256 * k), nuevo = () => { const q = document.createElement('canvas'); q.width = q.height = N; return q.getContext('2d'); }, r = rng(semilla(which) + n), d = nuevo(); d.scale(k, k); DIBUJOS[which](d);
  const g = nuevo(), b = nuevo(); if (borde) { for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; b.drawImage(d.canvas, cos(a) * borde * k, sin(a) * borde * k); } b.globalCompositeOperation = 'source-in'; b.fillStyle = '#f3f0e6'; b.fillRect(0, 0, N, N); b.globalCompositeOperation = 'source-over'; g.drawImage(b.canvas, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.35; g.shadowColor = '#000'; g.shadowBlur = 2.5 * k; g.drawImage(d.canvas, 0, 0); g.shadowBlur = 0; g.shadowColor = 'transparent'; g.globalAlpha = 1; } g.drawImage(d.canvas, 0, 0);
  const atop = f => { g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-atop'; f(); g.restore(); };
  if (uso) {   // years of rain, straps and door frames
    atop(() => { const F = g.createLinearGradient(0, 0, 256, 256); F.addColorStop(0, `rgba(255,248,226,${0.24 * uso})`); F.addColorStop(0.5, 'rgba(255,248,226,0)'); F.addColorStop(1, `rgba(40,26,10,${0.26 * uso})`); g.fillStyle = F; g.fillRect(0, 0, 256, 256); }); gasta(g, 'nube', 0.2 * uso, 150 * k, r, 'source-atop', '#4a3a24'); gasta(g, 'papel', 0.3 * uso, 130 * k, r, 'source-atop', '#efe8d6');
    atop(() => { g.lineCap = 'round'; for (let i = 0; i < 26 * uso; i++) { const x = r() * 256, y = r() * 256, a = -0.7 + (r() - 0.5) * 1.1, l = 8 + r() * r() * 70; g.strokeStyle = r() < 0.7 ? `rgba(246,240,226,${0.3 + r() * 0.5})` : `rgba(30,22,16,${0.2 + r() * 0.35})`; g.lineWidth = 0.5 + r() * 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l * 0.5 + r() * 4, y + sin(a) * l * 0.5, x + cos(a) * l, y + sin(a) * l); g.stroke(); }
      const A = r() * TAU, fx = 128 + cos(A) * 40, fy = 128 + sin(A) * 40, B = A + PI / 2 + 0.3, V = [cos(B) * 180, sin(B) * 180]; for (const [o, col, w] of [[0, 'rgba(30,20,12,.42)', 1.6], [1.8, 'rgba(255,252,240,.6)', 1.6]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(fx - V[0] + o, fy - V[1] + o); g.quadraticCurveTo(fx + o + 5, fy + o - 4, fx + V[0] + o, fy + V[1] + o); g.stroke(); } });
    g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3.4 * uso; i++) { const a = r() * TAU, R = which === 'taller' ? 170 : 112 + r() * 8; let x = 128 + cos(a) * R, y = 126 + sin(a) * R * (which === 'alas' ? 0.74 : 1); g.beginPath(); const q = 5 + r() * 10; for (let j = 0; j < 16; j++) { const t = j / 16 * TAU, z = q * (0.8 + r() * 0.25); g.lineTo(x + cos(t) * z, y + sin(t) * z); } g.closePath(); g.fill(); } g.restore();
  }
  c.drawImage(g.canvas, 0, 0, 256, 256); d.canvas.width = b.canvas.width = 1;
}
