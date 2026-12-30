// Calle Sierpes, Below: the street that is a serpent, on its real plan (assets/map/sierpes.json, laid so that Sierpes runs along z and
// north is -z). It gets colder and greener as it goes in:
//   Calle Entre Cárceles, the little square of the Royal Prison (z 139..155), and the foot of Sierpes -> the tape (z 124.6) -> Sierpes north;
//   where it narrows by the café (z 76..86) the walls breathe -> the corner of Sagasta and Jovellanos (z 61) -> Jovellanos west -> Tetuán
//   north: the chase -> Pasaje del Ateneo, two and a half metres wide: the crack -> back out in Sierpes (z -8), the stretch of the
//   doorways, south to z 49 -> a drain in its east side -> the brick sewer under the block between Sierpes and Cuna (y -3; on no plan):
//   west arm A (z 29), basin B (57, 48), long arm C (x 57, z 24..-30) with two sluices -> up into Calle Cerrajería (z -40) -> the ring of
//   coils: Cerrajería, Sierpes, Rivero and the Callejón Almirante Torralva, joined to Cerrajería by a burrow (x 36) -> through the west
//   side of Sierpes (z -66) into the hoard, a round chamber at (-29, -66) inside the block of Sierpes, Rioja and Tetuán.
// Shops of every century are pressed into the coils. What the chapter animates, and the places it reckons with, are left in w.handles.
import * as THREE from 'three';
import * as CH from '../chars.js';
import { vault, stall, clutter, alacena, tabla } from './lib.js';
import { gasta, letrerillo, lienzo, marco } from '../rotulo.js';
import { Q, rng } from '../core.js';
import { cuboid } from '../fino.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadMap, buildReal, framed } from './real.js';

const RAD = Math.PI / 180, TEAL = 0x54e0cc;
const signMats = new Map();
/** A painted (or lit) board with its own lettering, facing +Z. */
export function letrero(text, { w = 3, h = 0.6, bg = '#2a1a10', fg = '#e8c878', mano = 'romana', glow = 0, frame = true, both = false, grueso = w >= 0.6 && !both ? 0.04 : 0, ...o } = {}) {
  const key = [text, w, h, bg, fg, mano, glow, both].join('|'); let mat = signMats.get(key);
  if (!mat) {
    const CW = Math.max(64, Math.min(1024, Math.round(w * 220))), CH = Math.max(24, Math.round(CW * h / w)), c = lienzo(CW, CH, (x, W, H) => {
      x.fillStyle = bg; x.fillRect(0, 0, W, H); if (!glow) gasta(x, 'nube', 0.2, 170, rng(text.length), 'source-atop', '#4a3820'); if (frame) marco(x, H * 0.08, H * 0.08, W - H * 0.16, H * 0.84, H * 0.03, fg, { semilla: text });
      if (glow) { x.shadowColor = fg; x.shadowBlur = H * 0.16; } const m = frame ? text.includes('\n') ? 0.155 : 0.2 : 0.12, a = frame ? Math.max(W * 0.05, H * 0.17) : W * 0.04; for (let i = glow ? 2 : 1; i--;) letrerillo(x, a, H * m, W - 2 * a, H * (1 - 2 * m), text, { mano, col: fg, gasto: glow ? null : mano === 'plantilla' ? 'sello' : 'madera', k: 0.45, alto: 0.86, ...o }); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: both ? THREE.DoubleSide : THREE.FrontSide, ...(glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow } : {}) }); signMats.set(key, mat);
  }
  const g = new THREE.Group(), f = new THREE.Mesh(grueso ? tabla(w, h, grueso) : new THREE.PlaneGeometry(w, h), mat); f.position.z = 0.045; g.add(f); return g;
}

/** The fire of a forge, 0.6 x 0.45: a glowing bed with black coals over it, close at the rim and open in the middle. */
function ascuas(M) {
  const R = rng(5), low = Q.detail === 2, parts = [], g = new THREE.Group(), bed = new THREE.SphereGeometry(1, low ? 12 : 26, low ? 4 : 10, 0, Math.PI * 2, 0, Math.PI / 2), V = bed.attributes.position; for (let i = 0; i < V.count; i++) { const a = V.getX(i), b = V.getZ(i), q = 1 + 0.12 * Math.sin(a * 19 + b * 7) * Math.sin(b * 23); V.setXYZ(i, a * 0.27, V.getY(i) * 0.075 * q, b * 0.19); } bed.computeVertexNormals();
  g.add(new THREE.Mesh(bed, new THREE.MeshStandardMaterial({ name: 'ascuas', color: 0x2a0a04, emissive: 0xff2a04, emissiveIntensity: 1.7, roughness: 1 })));
  for (let i = 0, n = low ? 34 : 96; i < n; i++) { const a = R() * 6.28, r = Math.pow(R(), i % 4 ? 0.26 : 0.55), s = 0.016 + 0.02 * R(), c = new THREE.IcosahedronGeometry(s, 0), P = c.attributes.position; for (let k = 0; k < P.count; k++) { const h = Math.sin(P.getX(k) * 900 + i) * Math.sin(P.getY(k) * 700 + P.getZ(k) * 800); P.setXYZ(k, P.getX(k) * (1 + 0.2 * h), P.getY(k) * 0.75, P.getZ(k) * (1.25 - 0.2 * h)); } c.computeVertexNormals(); parts.push(c.rotateX(R() * 6).rotateY(R() * 6).translate(Math.cos(a) * r * 0.29, 0.08 * Math.sqrt(Math.max(0, 1 - r * r * 0.96)) + s * 0.25, Math.sin(a) * r * 0.21)); }
  g.add(new THREE.Mesh(mergeGeometries(parts), M.negro)); return g;
}
/** A mirror in a gilt moulding, w x h about its middle, against a wall to -Z. */
function espejo(w, h, M) {
  const g = new THREE.Group(), glass = new THREE.PlaneGeometry(w, h), U = glass.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0.3 + U.getX(i) * 0.06, 0.4 + U.getY(i) * 0.02); g.add(new THREE.Mesh(glass, M.plata)); const add = (a, c, e, x, y, z, r) => { const m = new THREE.Mesh(Q.detail === 2 ? new THREE.BoxGeometry(a, c, e) : cuboid(a, c, e, r), M.oro); m.position.set(x, y, z); g.add(m); };
  for (const s of [-1, 1]) { add(w + 0.16, 0.07, 0.05, 0, s * (h / 2 + 0.03), 0.015, 0.016); add(w + 0.04, 0.024, 0.03, 0, s * (h / 2 - 0.004), 0.012, 0.01); add(0.07, h + 0.0, 0.05, s * (w / 2 + 0.03), 0, 0.014, 0.016); add(0.024, h, 0.03, s * (w / 2 - 0.004), 0, 0.012, 0.01); add(0.095, 0.095, 0.062, s * (w / 2 + 0.03), h / 2 + 0.03, 0.016, 0.014); add(0.095, 0.095, 0.062, s * (w / 2 + 0.03), -h / 2 - 0.03, 0.016, 0.014); } return g;
}
// ---------- hats: a half outline (radius, height) turned round, longer than it is wide, with its brim rolled and its crown pinched ----------
const HORMAS = [
  { col: '#1c1c20', cinta: '#0a0a0c', p: [[0.185, 0.002], [0.19, 0.006], [0.18, 0.009], [0.1, 0.012], [0.093, 0.02], [0.089, 0.1], [0.084, 0.106], [0, 0.108]], roll: 0.0, w: 0.022 },                    // the flat one of Córdoba
  { col: '#5a4632', cinta: '#241a12', p: [[0.145, 0.016], [0.15, 0.02], [0.142, 0.021], [0.1, 0.01], [0.092, 0.018], [0.09, 0.07], [0.083, 0.118], [0.06, 0.132], [0, 0.13]], roll: 0.022, w: 0.034, pinch: 1 },   // a soft felt with its crease
  { col: '#d8bf86', cinta: '#1c3a6a', p: [[0.15, 0.0], [0.152, 0.006], [0.15, 0.009], [0.1, 0.01], [0.094, 0.016], [0.093, 0.082], [0.088, 0.088], [0, 0.088]], roll: 0, w: 0.036 },                          // a straw boater
  { col: '#141418', cinta: '#060608', p: [[0.142, 0.03], [0.146, 0.034], [0.138, 0.033], [0.1, 0.012], [0.091, 0.022], [0.086, 0.1], [0.095, 0.165], [0.091, 0.17], [0, 0.171]], roll: 0.02, w: 0.03 },          // a top hat
  { col: '#38424e', cinta: '#161c24', p: [[0.128, 0.022], [0.131, 0.027], [0.124, 0.025], [0.1, 0.01], [0.092, 0.018], [0.09, 0.05], [0.082, 0.085], [0.062, 0.112], [0.034, 0.126], [0, 0.13]], roll: 0.014, w: 0.02 },      // a bowler
  { col: '#7a2c2c', cinta: '#2a0f0f', p: [[0.15, 0.004], [0.154, 0.008], [0.146, 0.011], [0.1, 0.01], [0.092, 0.018], [0.088, 0.07], [0.08, 0.112], [0.058, 0.124], [0, 0.122]], roll: 0.012, w: 0.03, pinch: 1 }];
/** at: [x, y of the shelf, z, which, turned]. All in one mesh; each on its wooden block. */
function sombreros_(at, M) {
  const low = Q.detail === 2, N = low ? 14 : Q.level === 'med' ? 26 : 40, parts = [], g = new THREE.Group();
  for (const [x, y, z, w, ry] of at) { const o = HORMAS[w % 6], c = new THREE.Color(o.col), t = new THREE.Color(o.cinta), P = []; for (let i = 0; i < o.p.length - 1; i++) { const [a, b] = o.p[i], [d, e] = o.p[i + 1], k = low ? 1 : Math.max(1, Math.round(Math.hypot(d - a, e - b) / 0.018)); for (let j = 0; j < k; j++) P.push([a + (d - a) * j / k, b + (e - b) * j / k]); } P.push(o.p.at(-1));
    const band = P.findIndex((p, i) => i > 3 && p[0] < 0.0945 && p[1] >= 0.015), q = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), N), V = q.attributes.position, K = [], top = o.p.at(-1)[1];
    for (let i = 0; i < V.count; i++) { let X = V.getX(i), Y = V.getY(i), Z = V.getZ(i); const r = Math.hypot(X, Z), a = Math.atan2(X, Z), out = Math.max(0, (r - 0.1) / 0.05); Y += o.roll * out * out * Math.sin(a) ** 2 * 1.3 - o.roll * out * 0.45 * Math.max(0, Math.cos(a)); if (o.pinch && Y > top * 0.6) { const h = (Y / top - 0.6) / 0.4; Y -= 0.034 * h * Math.exp(-((X / 0.017) ** 2)) * (1 - 0.35 * Z / 0.09); X *= 1 - 0.3 * h * Math.max(0, Z / 0.09) ** 1.5; } V.setXYZ(i, X, Y, Z * 1.16); const u = i % P.length, tape = band > 0 && P[u][1] < 0.018 + o.w && u >= band, s = 0.9 + 0.1 * Math.sin(i * 12.9) * Math.sin(i * 3.1), k = tape ? t : c; K.push(k.r * s, k.g * s, k.b * s); }
    q.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); q.computeVertexNormals(); const n = q.attributes.normal, L = P.length; for (let i = 0; i < L; i++) { const a = new THREE.Vector3().fromBufferAttribute(n, i).add(new THREE.Vector3().fromBufferAttribute(n, N * L + i)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(N * L + i, a.x, a.y, a.z); }
    q.rotateY(ry).translate(x, y + 0.075, z); parts.push(q); const b = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.062, 0.008], [0.05, 0.016], [0.016, 0.022], [0.013, 0.06], [0.05, 0.075], [0.07, 0.1], [0.06, 0.15], [0, 0.155]].map(p => new THREE.Vector2(...p)), low ? 9 : 20), M.maderaClara); b.position.set(x, y, z); g.add(b); }
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ name: 'fieltro', vertexColors: true, roughness: 0.94, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}

// ---------- the tapes of the video shop, all in one mesh and one sheet: sixteen films nobody has seen ----------
const PELIS = [['LA COSA\nDEL POZO', '#0c2a22', '#8affc0', 'ojo'], ['CUÑADOS 2', '#d8b020', '#a01818', 'sol'], ['MUERTE EN\nLA SIESTA', '#c8501e', '#fff0c8', 'sol'], ['KARATE\nEN CAMAS', '#a81c1c', '#ffe36a', 'sol'], ['EL ÚLTIMO\nTAXI', '#141a38', '#ffd23a', 'luna'], ['AMOR EN\nTRIANA', '#c8709a', '#fff4f4', 'puente'], ['LA NOCHE\nDEL LAGARTO', '#0a1a0c', '#b8e02a', 'ojo'], ['CUÑADOS 3', '#2a6ac0', '#ffe23a', 'sol'],
  ['¿QUIÉN HA\nSIDO?', '#e8e0d0', '#1a1a1a', 'mano'], ['SE LLEVÓ\nLAS LLAVES', '#1c1230', '#ff8ac8', 'llave'], ['TERROR EN\nEL TERCERO B', '#050508', '#ff3a2a', 'casa'], ['EL HOMBRE\nDEL HIELO', '#9ac8dc', '#123048', 'luna'], ['MANOLO\nEN MARTE', '#7a2410', '#ffd8a0', 'luna'], ['VERANO\nDEL OCHENTA', '#38a8b8', '#fff6d0', 'puente'], ['LA PUERTA', '#20140c', '#e8b860', 'casa'], ['VUELVE\nEL COCO', '#3a0c3a', '#e8ff5a', 'mano']];
/** rows: how high each shelf is; wd: how long. Some stand with their cover to the street, some with their back, a few have fallen over. */
function cintas(rows, wd) {
  const low = Q.detail === 2, W = 1024, H = 512, R = rng(86), c = lienzo(W, H, x => PELIS.forEach(([t, bg, fg, d], i) => {
    const X = (i % 8) * 128, Y = (i >> 3) * 256; x.save(); x.beginPath(); x.rect(X, Y, 128, 206); x.clip(); const g = x.createLinearGradient(0, Y, 0, Y + 206); g.addColorStop(0, bg); g.addColorStop(1, new THREE.Color(bg).lerp(new THREE.Color(fg), 0.28).getStyle()); x.fillStyle = g; x.fillRect(X, Y, 128, 206); x.translate(X + 64, Y + 128); x.fillStyle = x.strokeStyle = fg; x.lineWidth = 5; x.globalAlpha = 0.9;
    const disc = (a, b, r, y = r) => { x.beginPath(); x.ellipse(a, b, r, y, 0, 0, 7); x.fill(); }, line = (...p) => { x.beginPath(); p.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
    if (d === 'sol') { x.globalAlpha = 0.35; for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; x.beginPath(); x.moveTo(0, 12); x.lineTo(140 * Math.cos(a), 12 + 140 * Math.sin(a)); x.lineTo(140 * Math.cos(a + 0.17), 12 + 140 * Math.sin(a + 0.17)); x.fill(); } x.globalAlpha = 0.95; disc(0, 12, 26); x.fillStyle = bg; disc(-9, 6, 4); disc(9, 6, 4); x.strokeStyle = bg; x.beginPath(); x.arc(0, 14, 12, 0.3, 2.8); x.stroke(); }
    if (d === 'luna') { disc(18, -14, 26); x.fillStyle = bg; disc(8, -20, 22); x.fillStyle = fg; for (let k = 0; k < 14; k++) disc(-60 + R() * 120, -50 + R() * 80, 1 + R()); x.fillRect(-34, 34, 62, 16); x.fillRect(-20, 22, 34, 14); x.fillStyle = bg; disc(-20, 51, 7); disc(14, 51, 7); }
    if (d === 'ojo') { disc(0, 8, 46, 26); x.fillStyle = bg; disc(0, 8, 23); x.fillStyle = fg; disc(0, 8, 6, 20); for (let k = -3; k < 4; k++) line([k * 13, -20 + Math.abs(k) * 4], [k * 18, -34 + Math.abs(k) * 5]); }
    if (d === 'puente') { disc(26, -26, 15); for (let k = -1; k < 2; k++) { x.beginPath(); x.arc(k * 40, 40, 19, Math.PI, 0); x.stroke(); } x.fillRect(-64, 16, 128, 6); for (let k = 0; k < 6; k++) x.fillRect(-60 + k * 21, 46 + (k % 3) * 6, 16, 2); }
    if (d === 'mano') { disc(0, 26, 24, 22); for (let k = 0; k < 4; k++) { x.lineWidth = 11; x.lineCap = 'round'; line([-16 + k * 11, 14], [-24 + k * 16, -30 - (k % 3 ? 8 : 0)]); } line([20, 30], [40, 8]); }
    if (d === 'llave') { x.lineWidth = 9; x.beginPath(); x.arc(0, -22, 17, 0, 7); x.stroke(); line([0, -5], [0, 50]); line([0, 48], [17, 48]); line([0, 34], [12, 34]); }
    if (d === 'casa') { x.fillRect(-32, -34, 64, 90); x.fillStyle = bg; for (let k = 0; k < 6; k++) x.fillRect(-22 + (k % 2) * 26, -26 + (k >> 1) * 25, 17, 17); x.fillStyle = '#ffd23a'; x.fillRect(4, -1, 17, 17); }
    x.restore(); letrerillo(x, X + 8, Y + 8, 112, t.includes('\n') ? 52 : 30, t, { mano: i % 3 ? 'palo' : 'brocha', col: fg, k: 0.4 }); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(X, Y + 192, 128, 14); x.fillStyle = '#eee'; for (let k = 0; k < 5; k++) x.fillRect(X + 8 + k * 14, Y + 197, 10, 1.5); x.fillStyle = '#d03020'; x.fillRect(X + 100, Y + 195, 20, 8);
    x.fillStyle = bg; x.fillRect(X, Y + 206, 128, 50); letrerillo(x, X + 14, Y + 209, 100, 20, t.replace('\n', ' '), { mano: 'palo', col: fg, k: 0.4 }); x.fillStyle = '#e8e4d8'; x.fillRect(X + 2, Y + 208, 8, 22); gasta(x, 'nube', 0.1, 60, R, 'source-atop', '#cfc6b0'); }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 8; const parts = [], q = new THREE.Matrix4(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(), A = 0.124, B = 0.2, D = 0.029, box = low ? new THREE.BoxGeometry(A, B, D) : cuboid(A, B, D, 0.0028);
  /** One tape: its middle, and how it is turned. */
  const pon = (x, y, z, rx, ry, rz) => { const g = box.clone(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, i = R() * 16 | 0, X = (i % 8) / 8, Y = (i >> 3) / 2; for (let k = 0; k < P.count; k++) { const px = P.getX(k) / A + 0.5, py = P.getY(k) / B + 0.5, pz = P.getZ(k) / D + 0.5, f = Math.abs(N.getZ(k)) > 0.7 ? [px, (1 - py) * 206 / 256] : N.getX(k) < -0.7 ? [1 - py, (206 + pz * 25) / 256] : [0.3 + 0.4 * py, (236 + 14 * pz) / 256]; U.setXY(k, X + (0.004 + 0.992 * f[0]) / 8, 1 - Y - (0.002 + 0.99 * f[1]) / 2); } parts.push(g.applyMatrix4(q.compose(Z.set(x, y, z), new THREE.Quaternion().setFromEuler(e.set(rx, ry, rz, 'YXZ')), one))); };
  for (const [j, y] of rows.entries()) for (let x = -wd / 2 + 0.03; x < wd / 2 - 0.09;) {
    if (R() < 0.62) { for (let k = 0, n = 2 + (R() * 3 | 0); k < n && x < wd / 2 - 0.13; k++, x += 0.136) pon(x + 0.062, y + B / 2 * 0.985, 0.1 + 0.012 * R(), -0.16, 0.05 * (R() - 0.5), 0.03 * (R() - 0.5) * (R() < 0.3 ? 4 : 1)); }
    else { const n = 4 + (R() * 7 | 0); let lean = 0; for (let k = 0; k < n && x < wd / 2 - 0.07; k++, x += 0.0305) { lean = k === n - 1 && R() < 0.6 ? 0.24 : 0; pon(x + 0.015 + (lean ? 0.022 : 0), y + B / 2 - (lean ? 0.0 : 0), 0.075 + 0.02 * R(), 0, Math.PI / 2, 0); if (lean) { const g = parts.at(-1); g.translate(-x - 0.015, -y, 0).rotateZ(lean).translate(x + 0.052, y + 0.0035, 0); x += 0.05; } } x += 0.02; }
    if (R() < 0.35 && x < wd / 2 - 0.3) { for (let k = 0; k < 3; k++) pon(x + 0.12, y + D / 2 + k * (D + 0.0004), 0.06, -Math.PI / 2, 0, Math.PI / 2 + 0.2 * (R() - 0.5)); x += 0.24; }
  }
  const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ name: 'cintas', map: t, roughness: 0.38 })); m.castShadow = !low; m.receiveShadow = true; g.add(m); return g;
}

export default {
  id: 'sierpes', name: 'Calle Sierpes', music: 'abajo', room: 0.5,
  async build(w) {
    const { K, U, P, M } = w, U2 = w.eng.U2; let seed = 40; const H = w.handles = { breath: [], folds: [], pinch: [] };
    w.mood('below'); w.surface = 'step_stone';
    const put = w.point.bind(w); w.point = (n, x, z, y = null, yaw = 0) => put(n, x, z, y ?? 0, yaw);   // roofs overhang the passages: never look for the floor from above
    const G = () => new THREE.Group();
    /** A frame of reference in front of a wall: lx to its right, lz out of the wall. */
    const local = (cx, cz, f) => { const s = Math.sin(f * RAD), c = Math.cos(f * RAD); return { f, at: (lx, lz) => [cx + c * lx + s * lz, cz - s * lx + c * lz], add(part, lx, lz, rot = 0, y = 0) { const [x, z] = this.at(lx, lz); return w.add(part, x, z, f + rot, y); }, box(mat, size, lx, y, lz, o) { const [x, z] = this.at(lx, lz); w.box(mat, size, [x, y, z], f, o); }, block(size, lx, y, lz) { const [x, z] = this.at(lx, lz); w.blocker(size, [x, y, z], f); }, lamp(lx, y, lz, o) { const [x, z] = this.at(lx, lz); return w.lamp([x, y, z], o); }, point(n, lx, lz, yaw = 0, y = null) { const [x, z] = this.at(lx, lz); return w.point(n, x, z, y, f + yaw); } }; };

    // ---------- the serpent as a wall ----------
    /** A length of coil whose scaled face stands about on the line, looking the way f says. k: how much bigger than the part. live: it can move. */
    const coil = (cx, cz, f, len, { k = 1.6, live = false, back = 1.5, collide = true, y = 0, round = 0 } = {}) => {
      const L = local(cx, cz, f), q = U2.coilWall({ len: len / k, h: 5, seed: ++seed, round }); q.userData = live ? { dynamic: true } : {}; q.scale.setScalar(k); q.name = 'coil' + seed;
      const part = G(); part.add(q); const h = L.add(part, 0, -back, 0, y); if (collide) L.block([len, 5 * k, 2 * k], 0, 2.5 * k + y, -back - 0.1);
      if (!y) L.box('adoquin', [len + 0.8, 0.02, 3], 0, -0.03, -1.2, { collide: false, edge: false, shadow: false });      // it lies on the street: its belly does not touch the edge of the paving
      if (!live) return h; const o = h.dyn(q.name); return { o, k, x: o.position.x, y: o.position.y, z: o.position.z, h };
    };
    const breathe = (cx, cz, f, len, o = {}) => { const b = coil(cx, cz, f, len, { ...o, live: true }); H.breath.push(b); return b; };

    // ---------- the real plan ----------
    const map = await loadMap('sierpes'), ring0 = map.floor; let fronts = map.fronts.map(f => [...f]);
    /** x of the west and east walls of Sierpes at z. */
    const span = z => { const X = -7.9 + (59.96 - z) * 0.1347, xs = []; for (const r of ring0) for (let i = 0; i < r.length; i++) { const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; if ((b > z) !== (d > z)) xs.push(a + (z - b) / (d - b) * (c - a)); } return [Math.max(...xs.filter(x => x < X)), Math.min(...xs.filter(x => x > X))]; };
    const mid = z => { const [a, b] = span(z); return (a + b) / 2; };
    const axes = f => [Math.cos(f[4] * RAD), -Math.sin(f[4] * RAD), Math.sin(f[4] * RAD), Math.cos(f[4] * RAD)];      // along the wall, out of it
    /** The façade nearest to (x, z): its frame, with lx 0 at the spot itself. */
    const wall = (x, z) => { let best = null, D = 1e9; for (const f of fronts) { if (f[3] < 1.7) continue; const [ux, uz, nx, nz] = axes(f), s = (x - f[1]) * ux + (z - f[2]) * uz, p = (x - f[1]) * nx + (z - f[2]) * nz, d = Math.hypot(Math.max(0, Math.abs(s) - f[3] / 2), p); if (d < D) { D = d; const c = Math.max(-f[3] / 2, Math.min(f[3] / 2, s)); best = { f, x: f[1] + ux * c, z: f[2] + uz * c }; } } best.f.keep = true; return best; };
    /** Clear wd metres of real wall round (x, z) for something of ours, moving along the wall if it has to. Returns the frame in front of it. */
    const carve = (x, z, wd) => {
      const q = wall(x, z), [ux, uz, nx, nz] = axes(q.f), on = f => f[4] === q.f[4] && Math.abs((f[1] - q.x) * nx + (f[2] - q.z) * nz) < 0.12, s = f => (f[1] - q.x) * ux + (f[2] - q.z) * uz; let lo = s(q.f) - q.f[3] / 2, hi = s(q.f) + q.f[3] / 2;
      for (let more = true; more;) { more = false; for (const f of fronts) if (on(f)) { const a = s(f) - f[3] / 2, b = s(f) + f[3] / 2; if (b > hi + 0.01 && a < hi + 0.3) { hi = b; more = true; } if (a < lo - 0.01 && b > lo - 0.3) { lo = a; more = true; } } }
      if (hi - lo < wd - 0.3) console.warn('sierpes: no room for', wd, 'at', x, z, (hi - lo).toFixed(1)); const c = Math.max(lo + wd / 2, Math.min(hi - wd / 2, 0)), a = c - wd / 2, b = c + wd / 2, next = [];
      for (const f of fronts) { if (!on(f)) { next.push(f); continue; } const f0 = s(f) - f[3] / 2, f1 = s(f) + f[3] / 2; if (f1 <= a || f0 >= b) { next.push(f); continue; } for (const [t0, t1] of [[f0, a], [b, f1]]) if (t1 - t0 > 0.12) { const g = [...f], m = (t0 + t1) / 2; g[1] = q.x + ux * m; g[2] = q.z + uz * m; g[3] = t1 - t0; g.keep = true; next.push(g); } }
      fronts = next; return local(q.x + ux * c, q.z + uz * c, q.f[4]);
    };
    const S = framed(w, -6.13, 56.2, -7.15);      // Sierpes between the prison and Sagasta: (0, 0) near the corner, the street along z
    H.S = { at: (x, z, y = 0) => { const [a, b] = S.at(x, z); return new THREE.Vector3(a, y, b); }, inv: p => { const c = Math.cos(S.turn * RAD), s = Math.sin(S.turn * RAD), dx = p.x + 6.13, dz = p.z - 56.2; return { x: dx * c - dz * s, z: dx * s + dz * c }; } };

    /** An open-fronted shop, four metres deep. o.fit(L, wd, h) puts its things in. */
    const shop = (L, wd, o) => {
      const h = o.h ?? 3.4, top = 7.2; L.box(o.floor ?? 'losa', [wd, 0.5, 4.2], 0, -0.23, -1.9); L.box(o.mat, [wd, top, 0.3], 0, top / 2, -3.9); for (const s of [-1, 1]) L.box(o.mat, [0.35, top, 4], s * (wd / 2 - 0.175), top / 2, -2);
      L.box(o.lintel ?? o.mat, [wd, top - h, 0.4], 0, (top + h) / 2, -0.2, { nav: false }); L.box('madera', [wd - 0.6, 0.14, 3.6], 0, h + 0.05, -2, { nav: false }); L.box(o.trim ?? 'piedra', [wd + 0.2, 0.22, 0.62], 0, h + 0.06, -0.14, { collide: false }); L.box(o.trim ?? 'piedra', [wd + 0.2, 0.3, 0.7], 0, top + 0.1, -0.1, { collide: false });
      L.lamp(0, h - 0.7, -1.9, { intensity: 0.9, range: 7, ...(o.light ?? {}) }); o.fit(L, wd, h);
    };
    /** A deep dark doorway, too narrow for a serpent. */
    const doorway = (L, wd, name) => {
      const op = 2.0, dp = 3.4; for (const s of [-1, 1]) L.box('ladrillo', [(wd - op) / 2, 6.8, 4], s * (op + (wd - op) / 2) / 2, 3.4, -2); L.box('madera', [op, 6.8, 0.5], 0, 3.4, -dp - 0.25); L.box('ladrillo', [op, 3.9, dp], 0, 4.85, -dp / 2, { nav: false }); L.box('losa', [op, 0.5, dp + 0.5], 0, -0.23, -dp / 2);
      L.add(U.arch({ span: op, h: 2.9, depth: 0.5, kind: 'round', mat: 'piedra', columns: false }), 0, 0.05); L.box('piedra', [wd + 0.1, 0.25, 0.5], 0, 6.9, -0.05, { collide: false }); L.point(name, 0, -2.1); L.point(name + 'Out', 0, 2.2);
    };
    /** A front on a hinge. dir -1: hinged at its left edge, 1: at its right. */
    const fold = (L, wd, id, dir = 1) => {
      L.box('piedraHumeda', [wd, 8, 0.6], 0, 4, -1.9); L.box('losa', [wd + 1.8, 0.02, 2.6], 0, -0.03, -1.2, { collide: false, edge: false, shadow: false }); const piv = G(), hs = K.house({ w: wd - 0.1, d: 1.2, floors: 2, style: 'feria', seed: ++seed, lit: 0.6, lantern: false }); hs.position.set(-dir * wd / 2, 0, -0.65); piv.add(hs); piv.name = 'fold' + id; piv.userData.dynamic = piv.userData.moves = true;
      const part = G(); part.add(piv); const h = L.add(part, dir * wd / 2, 0), o = h.dyn('fold' + id), [hx, hz] = L.at(dir * wd / 2, 0), [ex, ez] = L.at(dir * wd / 2, wd / 2);
      const [rx, rz] = L.at(0, -0.6), rest = { size: [wd - 0.2, 5, 1.1], pos: new THREE.Vector3(rx, 2.5, rz), quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), L.f * Math.PI / 180) };
      const f = {}; f.stand = on => { if (on && !f.k0) f.k0 = w.phys.addKinematic(rest.size, rest.pos, rest.quat); else if (!on && f.k0) { w.phys.removeKinematic(f.k0); f.k0 = null; } }; f.stand(true);      // solid in its place until it folds
      H.folds.push(Object.assign(f, { id, o, base: o.rotation.y, to: dir * Math.PI / 2, k: 0, state: 0, x: hx, z: hz, cx: ex, cz: ez, size: [1.3, 7, wd - 0.2], rot: L.f, wd }));
    };
    const toldo = (x, z, len, width, rot = 0, y = 6.3) => w.add(P.toldoCalle({ len, width, y, seed: ++seed }), x, z, rot);
    const sign = (L, text, lx, y, o, lz = 0.05) => { L.add(letrero(text, { grueso: lz === 0.05 ? 0.09 : 0.04, ...o }), lx, lz, 0, y); if (lz !== 0.05 && y > 2) for (const s of [-1, 1]) L.box('cuerda', [0.018, 0.9, 0.018], lx + s * o.w * 0.4, y + o.h / 2 + 0.44, lz + 0.025, { collide: false }); };      // nailed to the wall; one that is not on a wall hangs from two ropes
    const wallLamp = (x, z, f, y = 3.1, o = {}) => { const p = P.farol({ kind: 'wall' }); for (const l of p.userData.lights ?? []) Object.assign(l, { range: 8 }, o); w.add(p, x, z, f, y); };
    /** A lamp on the real wall nearest to (x, z). */
    const farol = (x, z, o) => { const q = wall(x, z), [, , nx, nz] = axes(q.f); wallLamp(q.x + nx * 0.05, q.z + nz * 0.05, q.f[4], 3.1, o); };

    /** A padlock as they made them in Cerrajería: a body, a shackle and the mouth of the key. t: size. */
    const candao = (g, x, y, z, t = 1, ry = 0, mat = 'hierro', hang = false, step = Q.level === 'med' ? 1 : 0) => { const o = P.forma('candado', { as: { bronce: mat }, step }); o.scale.setScalar(t); o.position.set(x, y, z); o.rotation.y = ry; if (!hang) { o.rotation.x = -1.25; o.position.y += 0.03 * t; } g.add(o); return o; };

    // ================= the shops, a century each =================
    const cambista = { mat: 'piedra', floor: 'marmol', lintel: 'marmol', trim: 'marmol', h: 3.6, fit(L, wd) {      // Hispalis, about the year 200
      for (const s of [-1, 1]) L.add(U.column({ h: 3.55, kind: 'roman', r: 0.2 }), s * (wd / 2 - 0.75), 0.35);
      L.box('piedra', [2.6, 0.95, 0.8], 0, 0.47, -1.5); L.box('marmol', [2.8, 0.08, 0.95], 0, 0.99, -1.5, { collide: false }); L.add(P.forma('cambista'), 0, -1.48, 0, 1.03);
      sign(L, 'ARGENTARIVS', 0, 4.35, { w: 3.6, h: 0.62, bg: '#d9d0bc', fg: '#7a2318', esp: 6, tallado: { luz: '#fff6e2', hondo: 'rgba(40,10,6,.6)' } }); sign(L, 'NO HAY SUELTO', 0, 0.55, { w: 1.5, h: 0.3, bg: '#e9e2cc', fg: '#222', mano: 'brocha' }, -1.09);
      L.add(P.cantaro({ kind: 'tinaja' }), -2, -3); L.point('vibio', 0, -2.4); L.point('vibioF', 0, 1.2, 180); } };
    const imprenta = { mat: 'cal', floor: 'barro', lintel: 'madera', trim: 'madera', fit(L, wd, h) {                 // 1605
      L.add(P.forma('prensa'), -1, -2.35, 0, 0); L.block([1.1, 2, 0.5], -1, 1, -2.35);
      const paper = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, side: THREE.DoubleSide }), g = G(); for (let j = 0; j < 2; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, wd - 1, 4).rotateZ(Math.PI / 2), M.cuerda); c.position.set(0, 0, -j * 1.1); g.add(c); for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), paper); p.position.set(-wd / 2 + 1 + i * (wd - 2) / 6, -0.26, -j * 1.1); p.rotation.y = 0.2 * Math.sin(i * 7 + j); g.add(p); } } L.add(g, 0, -1.1, 0, h - 0.5);
      L.add(P.forma('chibalete'), 1.7, -1.2); L.block([1.3, 1.0, 0.7], 1.7, 0.5, -1.2);
      sign(L, 'Baltasar · Impressor\nnuevas de mañana', 0, 4.3, { w: 3.6, h: 1.2, bg: '#e6d8b4', fg: '#2a1610', mano: 'gotica', mayus: '#9a2318' }); L.point('baltasar', 0.5, -2.1); L.point('baltasarF', 0.4, 1.3, 180); } };
    const cafe = { mat: 'almagra', floor: 'azulejoB', lintel: 'madera', trim: 'oro', h: 3.7, light: { intensity: 1.1, range: 8 }, fit(L, wd) {   // 1900
      for (const [x, z] of [[-1.7, -1.9], [1.5, -2.2]]) L.add(P.mesa({}), x, z);
      L.add(P.silla({ seed: 7 }), -2.45, -1.75, 90); L.add(P.silla({ seed: 9 }), -0.95, -2.05, -90); L.add(P.mostrador({ w: wd - 1, h: 1.1, d: 0.5, rail: true }), 0, -3.4); L.add(espejo(wd - 1.6, 1.05, M), 0, -3.72, 0, 2.3); L.add(P.forma('botellas'), 0, -3.53, 0, 1.1);
      sign(L, 'CAFÉ DE LA VÍSPERA', 0, 4.5, { w: 4.4, h: 0.72, bg: '#1d4435', fg: '#ffe09a', mano: 'bodega', sombra: { x: 5, y: 6, col: '#05100b' } }); L.point('cosme', -2.45, -1.75, 90); L.point('ildefonso', -0.95, -2.05, -90); L.point('cafeF', -0.4, 1.2, 180); } };
    const video = { mat: 'azulejoC', floor: 'losa', lintel: 'cal', trim: 'hierro', h: 3.2, light: { color: 0xff5fa8, intensity: 1.0, range: 7 }, fit(L, wd) {   // 1986
      const ys = [0, 1, 2, 3, 4, 5, 6].map(i => 0.5 + i * 0.28); L.add(cintas(ys.map(y => y + 0.02), wd - 1.3), 0, -3.5); for (const y of [...ys, 2.46]) L.box('maderaClara', [wd - 1.2, 0.03, 0.35], 0, y, -3.5, { collide: false }); for (const s of [-1, 1]) L.box('maderaClara', [0.03, 2.48, 0.36], s * (wd - 1.17) / 2, 1.24, -3.5, { collide: false }); L.box('madera', [wd - 1.2, 2.4, 0.02], 0, 1.24, -3.68, { collide: false }); L.block([wd - 1, 2.4, 0.5], 0, 1.2, -3.5);
      L.add(P.mostrador({ w: 1.9, h: 1, d: 0.7, top: 'maderaClara' }), -1.1, -1.3); L.add(P.forma('televisor'), -1.5, -1.32, 8, 1); { const o = letrero(' ▶ PLAY ', { w: 0.5, h: 0.375, bg: '#0a1a2a', fg: '#7ad0ff', mano: 'palo', glow: 1.4, frame: false }), g = o.children[0].geometry = new THREE.PlaneGeometry(0.5, 0.375, 10, 8), V = g.attributes.position; for (let i = 0; i < V.count; i++) V.setZ(i, -0.02 * ((V.getX(i) / 0.25) ** 2 + (V.getY(i) / 0.19) ** 2) * 0.6); g.computeVertexNormals(); o.children[0].position.set(-0.075, 0.355, 0.232); L.add(o, -1.5, -1.32, 8, 1); }
      sign(L, 'Vídeo Sierpes', 0, 3.95, { w: 3.8, h: 0.75, bg: '#140a24', fg: '#ff6ab8', mano: 'ligada', glow: 1.5 }); sign(L, 'REBOBINE, POR SU MADRE', 1.2, 2.72, { w: 1.9, h: 0.4, bg: '#f2e21a', fg: '#111', mano: 'brocha' }, -3.3); L.point('josele', -0.9, -2.2); L.point('joseleF', 0, 1.3, 180); } };
    const sombreros = { mat: 'albero', floor: 'maderaClara', lintel: 'cal', trim: 'azulejoA', light: { intensity: 0.5 }, fit(L, wd) {   // 1929, shut in a hurry: and a cupboard with a good lock
      { const at = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) at.push([-wd / 2 + 0.72 + i * 0.555, 1.325 + j * 0.7, -3.4 + 0.05 * Math.sin(i * 5 + j), i * 2 + j * 3, 0.5 * Math.sin(i * 7 + j * 4)]); at.push([-2.1, 1.0, -2.2, 0, 0.3], [-1.35, 1.0, -2.15, 3, -0.4], [-0.5, 1.0, -2.25, 5, 0.9]); L.add(sombreros_(at, M), 0, 0); }
      for (const y of [1.3, 2.0]) { L.box('madera', [3.4, 0.045, 0.5], -wd / 2 + 2.1, y, -3.4, { collide: false }); for (const x of [-1.5, -0.5, 0.5, 1.5]) { L.box('madera', [0.045, 0.3, 0.05], -wd / 2 + 2.1 + x, y - 0.17, -3.625, { collide: false }); L.box('madera', [0.04, 0.05, 0.4], -wd / 2 + 2.1 + x, y - 0.045, -3.44, { collide: false }); } } L.add(P.mostrador({ w: 2.6, h: 1, d: 0.6, top: 'madera' }), -1.2, -2.2); sign(L, 'SOMBREROS\npa quien haya perdío la cabeza', 0, 4.25, { w: 4.2, h: 0.95, bg: '#f0e6cc', fg: '#1c3a5a', mano: 'bodega', debajo: 'ligada', sombra: { x: 4, y: 5, col: '#c9a86a' } });
      const [x, z] = L.at(1.7, -3.4); w.door('armario', K.door({ w: 1.1, h: 2.2, kind: 'plank', frame: 'madera' }), x, z, L.f, { locked: true, pins: 4, kind: 'bronce', title: 'El armario del sombrerero', duende: 6, swing: -1.5 }); alacena(w, x, z, L.f, { kind: 'sombreros', wide: 1.05, h: 2.15, d: 0.33 }); } };

    // ================= Entre Cárceles, and the foot of Sierpes: the mouth of the street, taped off =================
    shop(carve(8.5, 141, 7), 7, cambista);
    { const q = wall(-5.1, 148.6), L = local(q.x, q.z, q.f[4]), [sx, sz] = L.at(0, 1.5); stall(w, 'perdidos', sx, sz, L.f, 4); L.point('paqui', 0, 0.55); L.point('paquiF', 0, 3.9, 180); }
    w.add(P.farol({ kind: 'post2' }), 9.5, 151.5, 0); w.add(P.farol({ kind: 'post' }), -19.3, 138.6, 0); w.add(P.farol({ kind: 'post' }), 1.2, 141.6, 0);
    w.sign('Calle Sierpes', ...(() => { const q = wall(-19.6, 136), [ux, uz, nx, nz] = axes(q.f); return [q.x + nx * 0.06, 3.3, q.z + nz * 0.06, q.f[4]]; })(), { w: 1.1, h: 0.46 });
    clutter(w, 12.8, 152, { n: 4, kinds: ['caja', 'cesta'], seed: 6 }); w.add(P.silla({ seed: 2 }), 5.6, 143.2, 10); w.folk(2, -3, 144, 13, 153, { speed: 0.9 });
    // the Royal Prison stood here; the stone is where Cervantes has his today
    w.add(P.forma('pedestal', { solid: [1.3, 1.8, 1.3] }), 2.6, 151.4, 200); w.add(letrero('CÁRCEL REAL\nAquí se engendró un libro', { w: 0.6, h: 0.42, bg: '#e6e2da', fg: '#3a2a20', frame: false }), 2.6 + 0.348 * Math.sin(200 * RAD), 151.4 + 0.348 * Math.cos(200 * RAD), 200, 1.05); 
    // what is left of its wall, with a grating at the level of the street, and an inkpot put out in the cool (chapter 10, `carcel`)
    { const L = local(-0.7, 152.5, 194), W = 2.6, op = 1.08, ph = 0.56; for (const s of [-1, 1]) L.box('piedra', [(W - op) / 2, s < 0 ? 1.55 : 1.15, 0.8], s * (op + W) / 4, s < 0 ? 0.775 : 0.575, -0.4); L.box('piedra', [op + 0.02, 0.62, 0.8], 0, ph + 0.31, -0.4, { collide: false }); L.block([W, 1.5, 0.8], 0, 0.75, -0.4);
      for (const [x, y, a, b, d, r] of [[-0.95, 1.68, 0.62, 0.3, 0.7, 4], [-0.28, 1.31, 0.66, 0.28, 0.74, -3], [0.72, 1.24, 0.5, 0.22, 0.66, 6], [-1.45, 0.17, 0.5, 0.34, 0.44, 20], [1.62, 0.13, 0.42, 0.26, 0.5, -24]]) { const [q, z] = L.at(x, -0.4); w.box('piedra', [a, b, d], [q, y, z], L.f + r, { collide: false }); }
      L.box('piedraHumeda', [op + 0.36, 0.16, 0.14], 0, ph + 0.1, 0.05, { collide: false }); { const n = new THREE.Mesh(new THREE.PlaneGeometry(op, ph), new THREE.MeshBasicMaterial({ color: 0x020203 })), o = G(); n.position.y = ph / 2; o.add(n); L.add(o, 0, -0.26); } for (const y of [0.07, 0.5]) L.box('hierro', [op, 0.025, 0.03], 0, y, -0.03, { collide: false }); for (let i = 0; i < 6; i++) L.box('hierro', [0.024, ph, 0.024], -0.475 + i * 0.19, ph / 2, -0.03, { collide: false });
      L.add(letrero('Cárcel Real\npared de abajo', { w: 0.7, h: 0.3, bg: '#8d8676', fg: '#2a2018', mano: 'romana', frame: false }), -0.86, 0, 0, 1.12);
      const g = G(), tin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.075, 16), M.ceramica), ink = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16).rotateX(-Math.PI / 2), M.negro), pg = new THREE.PlaneGeometry(0.05, 0.27, 4, 8), pp = pg.attributes.position; tin.position.y = 0.037; ink.position.y = 0.076; for (let i = 0; i < pp.count; i++) { const v = pp.getY(i) / 0.27 + 0.5; pp.setX(i, pp.getX(i) * Math.min(1, 0.12 + 2.4 * v * (1.12 - v)) + 0.05 * v * v); pp.setZ(i, 0.35 * Math.abs(pp.getX(i) - 0.05 * v * v)); } pg.computeVertexNormals(); const qu = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.9, side: THREE.DoubleSide })); qu.position.set(0.02, 0.2, 0); qu.rotation.set(0.1, 0.5, -0.32); g.add(tin, ink, qu); L.add(g, 0.3, 0.3);
      L.add(P.vela({ n: 3, seed: 4 }), -0.42, 0.26); L.lamp(-0.42, 0.42, 0.42, { intensity: 0.55, range: 4.5 });
      w.point('voz', ...L.at(0.13, -0.56), -1.2, L.f); L.point('reja', 0, 0.55, 180); L.point('rejaEspe', 0.02, 1.02, 180); L.point('rejaMadeja', -2.15, 1.5, 160); H.reja = L; const cam = (n, x, z, y) => { const [a, b] = L.at(x, z); w.point(n, a, b, y); }; cam('carcelCam', 1.9, 3.3, 1.25); cam('carcelMira', -0.05, 0, 0.5); cam('manoCam', 0.62, 1.0, 0.42); cam('mano', 0.02, 0.1, 0.26); cam('tinteroCam', 0.95, 1.15, 0.5); cam('tintero', 0.2, 0.2, 0.16); }
    // a wake without a dead man: one table, one coffee and a wreath, by the café (chapter 10, `tertulia`)
    { const q = wall(-17, 99.4), L = local(q.x, q.z, q.f[4]), cx = 0, cz = 1.75, g = G(), taza = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.055, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.25, side: THREE.DoubleSide })), caf = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16).rotateX(-Math.PI / 2), M.negro), pl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.045, 0.012, 20), taza.material); L.add(P.mesa({}), cx, cz);
      taza.position.y = 0.042; caf.position.y = 0.058; pl.position.y = 0.008; g.add(taza, caf, pl); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.11), M.plata), a = Math.PI / 4 + i * Math.PI / 2; c.position.set(0.16 * Math.sin(a), 0.004, 0.16 * Math.cos(a)); c.rotation.y = a; g.add(c); } L.add(g, cx, cz, 0, 0.747);
      const esq = letrero('D.  E.  P.\n. . . . . . . . . .\nEl interesado aún no lo sabe', { w: 0.3, h: 0.2, bg: '#efeadb', fg: '#14100e', mano: 'romana' }), t = G(); esq.children[0].position.z = 0; esq.rotation.x = -0.42; t.add(esq); L.add(t, cx - 0.17, cz + 0.17, 24, 0.84);
      ['puro', 'baston', 'lentes', 'cuarto'].forEach((n, i) => { const a = [128, 38, -38, -128][i] * RAD, x = cx + 0.86 * Math.sin(a), z = cz + 0.86 * Math.cos(a); L.add(P.silla({ seed: 3 + i }), x, z, [128, 38, -38, -128][i] + 180); L.point('t_' + n, x, z, [128, 38, -38, -128][i] + 180); });
      const co = G(), ho = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), M.hoja, 150), m = new THREE.Matrix4(), e = new THREE.Euler(), R = rng(9); for (let i = 0; i < 150; i++) { const a = R() * Math.PI * 2, r = 0.4 + (R() - 0.5) * 0.17; e.set(R() * 3, R() * 3, a); m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, (R() - 0.3) * 0.1), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(0.028, 0.062, 0.012)); ho.setMatrixAt(i, m); } const fl = new THREE.MeshStandardMaterial({ color: 0xf0e6d8, roughness: 0.9 }); for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2, f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.042, 1), i % 3 ? fl : M.tela); f.position.set(Math.cos(a) * 0.41, Math.sin(a) * 0.41, 0.08); co.add(f); } co.add(ho);
      const ci = letrero('SUS COMPAÑEROS DE MESA', { w: 1.0, h: 0.15, bg: '#2b1838', fg: '#e9c86a', mano: 'romana', frame: false }); ci.rotation.z = -0.32; ci.position.set(0, 0.02, 0.1); co.add(ci); const pie = G(); co.position.y = 0.98; co.rotation.x = -0.16; pie.add(co); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3, 6), M.madera); p.position.set(s * 0.2, 0.62, -0.1); p.rotation.set(-0.13, 0, s * 0.12); pie.add(p); } L.add(pie, 1.75, 0.45, 14);
      wallLamp(...L.at(-1.5, 0.05), L.f, 2.9, { intensity: 0.85, range: 7 }); L.point('tertEspe', 0.05, 3.45, 180); L.point('tertulia', cx, cz); const cam = (n, x, z, y) => { const [a, b] = L.at(x, z); w.point(n, a, b, y); }; cam('tertCam', -2.5, 5.0, 1.75); cam('tertMira', 0.35, 1.3, 0.92); cam('cafeCam', 0.05, 2.78, 1.5); cam('cafeMira', -0.02, 1.74, 0.76); cam('coronaCam', 1.1, 2.9, 1.25); cam('corona', 1.7, 0.4, 0.98); }
    // the tape, layer on layer; somebody has left a way round at the right-hand end
    const cinta = (x0, y0, x1, y1, z, sag) => { const L = Math.hypot(x1 - x0, y1 - y0), m = letrero('SANTO OFICIO · NO PASAR · SANTO OFICIO · NO PASAR', { w: L, h: 0.13, bg: '#d8d6c8', fg: '#1a3a2a', mano: 'plantilla', frame: false, both: true }).children[0], g = new THREE.PlaneGeometry(L, 0.13, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / L * 2; p.setY(i, p.getY(i) - sag * (1 - u * u)); p.setZ(i, 0.05 * Math.sin(u * 5)); } g.computeVertexNormals(); const q = new THREE.Mesh(g, m.material), o = G(); q.rotation.z = Math.atan2(y1 - y0, x1 - x0); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.add(q); S.add(o, 0, z); };
    for (const x of [-2.75, -1.0, 0.8]) { S.box('madera', [0.13, 1.35, 0.13], [x, 0.67, 69]); S.box('madera', [0.5, 0.08, 0.5], [x, 0.04, 69], 0, { collide: false }); }
    for (const [a, b, c, d, z, s] of [[-2.9, 1.2, 0.8, 1.15, 69.1, 0.1], [-2.8, 0.95, 0.8, 1.05, 68.92, 0.16], [-2.75, 1.3, -1, 0.6, 69.07, 0.05], [-1, 1.25, 0.8, 0.75, 69.12, 0.08], [-2.75, 0.6, 0.8, 0.8, 69.04, 0.16], [0.8, 1.0, 2.3, 0.07, 69, 0.05]]) cinta(a, b, c, d, z, s);
    S.blocker([4.4, 2, 0.4], [-1.3, 1, 69]);
    { const c = U2.cordon?.({ len: 4 }); if (c) w.add(c, 11.2, 147.2, 75); }
    S.add(letrero('EDICTO\nCalle cerrá por obra\nhasta mañana', { w: 0.8, h: 0.62, bg: '#cfc7a8', fg: '#3a3a30' }), -1, 69.1, 0, 1.75); S.box('madera', [0.06, 0.8, 0.06], [-1, 1.5, 69], 0, { collide: false });
    { const c = U2.wanted?.({ stage: 4 }), q = wall(-19.2, 134.4), [, , nx, nz] = axes(q.f); if (c) w.add(c, q.x + nx * 0.08, q.z + nz * 0.08, q.f[4], 1.5); }
    { let c = U2.patrolChair?.(); if (!c) { c = G(); const add = (m, s, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...s), M[m]); b.position.set(x, y, z); c.add(b); }; add('negro', [1.0, 1.7, 1.2], 0, 1.1, 0); add('madera', [1.1, 0.1, 1.3], 0, 1.98, 0); add('vidrio', [0.6, 0.5, 0.03], 0, 1.5, 0.61); for (const s of [-1, 1]) add('madera', [0.07, 0.07, 4], s * 0.56, 0.85, 0); add('hierro', [0.22, 0.05, 0.22], 0, 2.05, 0); const t = letrero('SANTO OFICIO', { w: 0.8, h: 0.16, bg: '#0a0c10', fg: '#e8e8e0', frame: false }); t.position.set(0, 0.95, 0.57); c.add(t); c.userData.colliders = [{ size: [1.2, 2, 2.6], pos: [0, 1, 0] }]; } w.add(c, 4.2, 147, 100); }
    H.rojo = w.lamp([4.2, 2.7, 147], { color: 0xff3a22, intensity: 0.8, range: 8 });
    w.point('silla', 4.6, 149); S.point('cinta', 1.9, 69.2, null, 180);

    // ================= Sierpes north, from the tape to Sagasta =================
    shop(carve(...S.at(3, 57.5), 7), 7, imprenta); shop(carve(...S.at(3, 40), 7), 7, video); shop(carve(-17.2, 94.6, 7.4), 7.4, cafe);
    for (const [z, l] of [[61, 8], [49, 9], [13, 7]]) { const [x, zz] = S.at(0, z); toldo(x, zz, l, 5.6, S.turn); }
    for (const [x, z] of [[-3, 65], [3, 47.5], [3, 33.4], [-3, 14], [3, 9.5]]) farol(...S.at(x, z));
    // the pinch: two coils lean in from the sides and breathe
    for (const s of [-1, 1]) { const f = s < 0 ? 90 : -90, [px, pz] = S.at(s * 1.55, 25), b = coil(px, pz, f + S.turn, 10, { live: true, back: 1.9, collide: false, round: 0.42 }); H.pinch.push({ ...b, s }); S.blocker([3.3, 8, 10], [s * 3.45, 4, 25]); for (const z of [19.7, 30.3]) { S.box('ladrillo', [3.5, 5.2, 0.9], [s * 3.5, 2.6, z]); S.box('piedra', [3.6, 0.3, 1.1], [s * 3.5, 5.3, z], 0, { collide: false }); } }
    S.point('pinchS', 0, 32.4, null, 180); S.point('pinchN', 0, 17, null, 180); S.lamp([0, 4.6, 31.8], { intensity: 0.7, range: 7 }); S.lamp([0, 4.6, 18], { color: TEAL, intensity: 0.5, range: 7 });
    clutter(w, ...S.at(1.9, 63.5), { n: 2, r: 0.5, kinds: ['caja', 'barril'], seed: 11 }); clutter(w, ...S.at(-1.9, 12.6), { n: 2, r: 0.4, kinds: ['caja', 'cantaro'], seed: 14 }); S.add(P.rejilla({}), 0.5, 37, 0, 0.01);
    S.point('patrolA', -0.7, 35.6, null, 180); S.point('patrolB', 0.8, 36.4, null, 180); S.point('patrolEnd', 0, 12, null, 180); S.point('resto', 0.6, 14.4); S.point('sale', 0, 62, null, 180);

    // ================= the chase: Jovellanos west, Tetuán north =================
    /** A front that will fold out across the way. ux, uz: which way one runs past it. The free spot past its end goes to fx, fz. */
    const front = (id, x, z, wd, dir, ux, uz) => { const L = carve(x, z, wd); fold(L, wd, id, dir); const f = H.folds.at(-1), [fx, fz] = L.at(dir * wd / 2, wd + 1.35); Object.assign(f, { ux, uz, fx, fz }); };
    front('a', -53, 58.3, 3.4, 1, -1, 0); front('b', -63.5, 64.8, 3.4, -1, -1, 0);
    front('c', -71.6, 50.5, 4.4, -1, 0, -1); front('d', -77.5, 32, 4.4, 1, 0, -1); front('e', -68.4, 14.5, 4.4, -1, 0, -1); front('g', -76.5, -2, 4.4, 1, 0, -1);
    for (const [x, z, l, r] of [[-15, 59.6, 6, 90], [-56, 61.4, 7, 90], [-74.3, 40, 9, -3.8], [-73, 12, 9, 0]]) toldo(x, z, l, r === 90 ? 5.4 : 7.4, r);
    for (const [x, z] of [[-10.5, 56.6], [-20, 57.4], [-42, 60.2], [-69.5, 58.2], [-79, 52], [-69, 30.5], [-76.6, 14], [-68.3, 2], [-76.4, -14]]) farol(x, z, { intensity: 0.85 });
    S.point('k1', 0, 4.5, null, 180); S.point('wake', 0, 13, null, 180);
    H.run = [[-7, 60.6], [-18, 58.9], [-27.5, 58.6], [-33, 63.2], [-41, 63.6], 'a', 'b', [-75.4, 61], 'c', 'd', 'e', 'g', [-72.5, -14.5]];
    clutter(w, -46, 66.8, { n: 3, kinds: ['caja', 'barril', 'cesta'], seed: 21 }); clutter(w, -26.8, 54, { n: 3, r: 0.9, kinds: ['caja', 'cesta'], seed: 22 }); clutter(w, -64.5, 24.4, { n: 3, kinds: ['barril', 'caja'], seed: 23 });
    // the crack: Pasaje del Ateneo, with a roof where it starts and where it ends
    for (const [ax, az, bx, bz] of [[-66, -18.9, -56, -18.4], [-24, -11.7, -2.6, -7.9]]) { const l = Math.hypot(bx - ax, bz - az), r = Math.atan2(-(bz - az), bx - ax) / RAD; w.box('ladrillo', [l, 0.5, 3.6], [(ax + bx) / 2, 3.3, (az + bz) / 2], r, { nav: false }); for (const x of [0, 1]) w.box('piedra', [0.4, 0.4, 3], [ax + (bx - ax) * x, 2.95, az + (bz - az) * x], r, { nav: false }); }
    w.point('crackW', -69, -18.8, null, 90); w.point('crack', -60, -18.5, null, 90); w.point('crackE', -4.2, -8.2, null, 90); for (const [x, z, k] of [[-60, -18.5, 0.35], [-44, -15.8, 0.45], [-27, -12.4, 0.4], [-7, -8.7, 0.35]]) w.lamp([x, 2.6, z], { intensity: k, range: 6 });
    H.inCrack = p => p.x > -65 && p.x < 0 && p.z < -4; H.crackStop = new THREE.Vector3(-68.6, 0, -18.8);

    // ================= Sierpes again: the stretch of the doorways =================
    doorway(carve(2.4, 9.8, 5), 5, 'd1'); doorway(carve(-6.6, 23.5, 5), 5, 'd2'); shop(carve(0.6, 24.6, 7), 7, sombreros); doorway(carve(-1.3, 35.6, 5), 5, 'd3');
    for (const [z, l] of [[-1, 8], [17, 8], [41, 7]]) toldo(mid(z), z, l, 6, -7.5, 6.8);
    for (const [x, z, k] of [[-3.6, 2, 0.8], [1.2, 18.6, 0.8], [-8.2, 33, 0.8], [-3.6, 47, 0.7]]) farol(x, z, { intensity: k, color: 0xe8d090 });
    // its burrows, at both ends, and its flank across the street behind them
    H.s5 = { n: -13.5, s: 49.5, mid, span, inside: p => { const [a, b] = span(Math.max(-13, Math.min(49, p.z))); return p.x < a - 0.02 || p.x > b + 0.02; } };
    for (const [z, f] of [[H.s5.n, 0], [H.s5.s, 180]]) { const [a, b] = span(z), wd = b - a, L = local((a + b) / 2, z, f - 6), op = Math.min(5, wd - 0.8); L.add(U.arch({ span: op, h: 5.6, depth: 1.2, kind: 'round', mat: 'ladrillo', columns: false, alfiz: false }), 0, -0.3); for (const s of [-1, 1]) L.box('ladrillo', [1.4, 9, 3.2], s * (op / 2 + 0.6), 4.5, -1.9); L.box('ladrillo', [wd + 1.5, 3.4, 3.2], 0, 7.3, -1.9, { nav: false }); L.box('negro', [wd + 1, 8, 0.4], 0, 4, -3.4); }
    coil(-7.7, 56.6, -6.5, 7.4);
    w.point('s5N', mid(-12), -12); w.point('s5S', mid(48), 48);
    // the drain: a way through the wall and along behind the houses, to the ramp
    { const L = carve(-2.4, 41.3, 3.4); w.ground('ladrillo', -2.7, 39.9, 26.9, 42.7, 0.01); w.ground('ladrillo', 24.1, 30, 26.9, 41, 0.01); for (const s of [-1, 1]) L.box('ladrillo', [0.8, 6.8, 1.2], s * 1.45, 3.4, -0.6); L.box('ladrillo', [3.6, 3.8, 1.2], 0, 4.9, -0.6, { nav: false }); L.box('piedra', [2.4, 0.3, 0.3], 0, 3.0, 0.05, { collide: false });
      w.box('ladrillo', [26, 3.4, 0.5], [11, 1.5, 39.7]); w.box('ladrillo', [29, 3.4, 0.5], [12.6, 1.5, 42.9]); w.box('ladrillo', [0.5, 3.4, 9.4], [23.9, 1.5, 35.1]); w.box('ladrillo', [0.5, 3.4, 12.8], [27.1, 1.5, 36.8]); w.box('ladrillo', [29.5, 0.5, 3.8], [12.4, 3.3, 41.3], 0, { nav: false }); w.box('ladrillo', [3.8, 0.5, 11], [25.5, 3.3, 34.6], 0, { nav: false });
      w.lamp([9, 2.6, 41.3], { intensity: 0.45, range: 7 }); w.lamp([25.5, 2.6, 40.6], { intensity: 0.5, range: 7 }); const [ex, ez] = L.at(0, -1.7), [ox, oz] = L.at(0, 1.9); w.point('exit5', ex, ez, null, 90); w.point('exit5Out', ox, oz, null, 90); }

    // ================= the brick sewer of the legend =================
    const Y = -3, brick = 'ladrillo', CH = Y - 0.28, wet = { flow: 2.4, ripple: 0.8, color: 0x0a2420 };
    /** A vaulted passage from a to b along an axis: ledges, a channel with water, brick walls, a barrel vault. gaps l and r: [[from, to]] openings in the walls, metres along it. */
    const tunnel = (ax, az, bx, bz, { gaps = {}, wd = 9 } = {}) => {
      const L = Math.hypot(bx - ax, bz - az), f = Math.atan2(bx - ax, bz - az) / RAD, T = local((ax + bx) / 2, (az + bz) / 2, f), a = wd / 2, sp = 2.4;
      for (const s of [-1, 1]) { T.box(brick, [2.0, 0.5, L], s * (a - 1), Y - 0.25, 0); T.box('piedra', [0.14, 0.09, L], s * (a - 1.98), Y - 0.02, 0, { collide: false });
        let z = -L / 2; for (const [g0, g1] of [...((s < 0 ? gaps.l : gaps.r) ?? []), [L, L]]) { const e = g0 - L / 2; if (e - z > 0.02) T.box(brick, [0.8, 6.6, e - z], s * (a + 0.4), Y + 2.8, (e + z) / 2); if (g1 > g0) T.box(brick, [0.8, 3.6, g1 - g0], s * (a + 0.4), Y + 4.3, (g0 + g1) / 2 - L / 2, { nav: false }); z = g1 - L / 2; } }
      T.box('piedraHumeda', [wd - 4, 0.5, L], 0, CH - 0.25, 0);
      const g = new THREE.CylinderGeometry(a, a, L, 20, Math.max(1, Math.round(L / 6)), true, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.scale(1, 0.95, 1); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * L, uv.getX(i) * Math.PI * a); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
      const part = G(); part.add(new THREE.Mesh(g, M[brick])); const nr = Math.max(1, Math.round(L / 5)); for (let i = 0; i <= nr; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(a - 0.02, 0.2, 5, 20, Math.PI), M.piedraHumeda); rib.position.z = -L / 2 + L * i / nr; rib.scale.y = 0.95; part.add(rib); } T.add(part, 0, 0, 0, Y + sp);
      T.box(brick, [wd, 0.5, L], 0, Y + sp + a + 0.4, 0, { nav: false }); const p = T.at(-a + 2, -L / 2), q = T.at(a - 2, L / 2); w.water(p[0], p[1], q[0], q[1], Y - 0.1, wet);
    };
    // the way down
    w.ground(brick, 23.9, 27.5, 27, 30.5, 0.01); w.box(brick, [0.6, 3.4, 4], [23.7, 1.5, 29]); w.box(brick, [3.4, 3.4, 0.6], [25.3, 1.5, 27.3]); w.box(brick, [3.8, 0.5, 3.6], [25.5, 3.3, 29], 0, { nav: false }); w.ramp(brick, 2.4, 11, 3, 37, 29, 90, Y); w.ground(brick, 36.6, 27.6, 38, 30.4, Y); w.box(brick, [13.4, 7.2, 0.6], [31, 0.1, 27.5]); w.box(brick, [10.6, 7.2, 0.6], [32.4, 0.1, 30.5]); w.box(brick, [13.4, 0.5, 3.6], [31, 3.1, 29], 0, { nav: false });
    w.lamp([31, 1.9, 29], { intensity: 0.7, range: 7 }); w.point('ramp', 26, 29, null, 90); w.point('rampB', 36.4, 29, Y, 90);
    // A, the west arm, with two niches in its south wall
    tunnel(37, 29, 52, 29, { gaps: { r: [[4.2, 6], [11.4, 13.2]], l: [[4.2, 6], [11.4, 13.2]] } });
    for (const [x, name] of [[42.1, 'n1'], [49.3, 'n2']]) for (const [s, nm] of [[1, name], [-1, name + 'b']]) { const z = 29 + s * 6.1; w.ground(brick, x - 1.1, 29 + s * 4.2, x + 1.1, 29 + s * 7.8, Y); for (const e of [-1, 1]) w.box(brick, [0.5, 4, 3.4], [x + e * 1.1, Y + 1.8, z]); w.box(brick, [2.6, 4, 0.5], [x, Y + 1.8, 29 + s * 7.8]); w.box(brick, [2.6, 0.6, 3.4], [x, Y + 2.9, z], 0, { nav: false }); w.point(nm, x, z + s * 0.2, Y, s > 0 ? 180 : 0); }
    for (const s of [-1, 1]) w.box(brick, [0.8, 7.6, 3.4], [36.6, Y + 3, 29 + s * 2.9]); w.box(brick, [0.8, 5, 2.6], [36.6, Y + 5.3, 29], 0, { nav: false });
    // J, the crossing
    const jy = Y + 7.6; w.ground('piedraHumeda', 51.6, 23.6, 62.4, 34.4, CH); for (const [x, z] of [[52.8, 25], [61.2, 25], [61.2, 33], [52.8, 33]]) w.box(brick, [2, 0.5, 2.4], [x, Y - 0.25, z]); w.water(51.9, 24, 62, 34, Y - 0.1, { ...wet, reflect: true });
    w.box(brick, [0.8, 11, 11], [62.4, Y + 5, 29]); w.box(brick, [12, 0.6, 12], [57, jy + 0.6, 29], 0, { nav: false }); for (const r of [45, -45]) w.box('piedraHumeda', [0.5, 0.5, 13.6], [57, jy + 0.1, 29], r, { collide: false });
    const mouth = (x, z, f) => { const s = new THREE.Shape(); s.moveTo(-5.2, 0); s.lineTo(-4.5, 0); s.lineTo(-4.5, 2.4); s.absellipse(0, 2.4, 4.5, 4.28, Math.PI, 0, true); s.lineTo(4.5, 0); s.lineTo(5.2, 0); s.lineTo(5.2, 8); s.lineTo(-5.2, 8); const p = G(); p.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 16 }), M[brick])); local(x, z, f).add(p, 0, -0.5, 0, Y); };
    mouth(52, 29, 90); mouth(57, 24, 0); mouth(57, 34, 180);
    // the two sluices; B, the basin behind the first
    const gate = (id, z) => { const p = U2.sluice({ w: 7.2, h: 4.8 }); p.userData.colliders = p.userData.colliders.filter(c => c.name !== 'panel'); return w.door(id, p, 57, z, 180, { script: true, lift: 4.5, y: CH, sfx: 'stone_move', speed: 1.6 }); };
    gate('gateB', 34.6); gate('gateD', -2);
    w.ground('piedraHumeda', 52, 34, 62, 38.4, CH); w.ground('piedraHumeda', 48.6, 38, 65.4, 58.4, CH); w.water(49, 38, 65, 58, Y - 0.05, { flow: 1, color: 0x0a2a26 }); w.water(52.6, 35.2, 61.4, 38, Y - 0.05, { flow: 3 });
    for (const s of [-1, 1]) { w.box(brick, [0.8, 11, 4.4], [57 + s * 5, Y + 5, 36.4]); w.box(brick, [4.4, 11, 0.8], [57 + s * 6.6, Y + 5, 38]); w.box(brick, [0.8, 11, 21], [57 + s * 8.4, Y + 5, 48]); } w.box(brick, [18, 11, 0.8], [57, Y + 5, 58.4]); w.box(brick, [18, 0.6, 25], [57, jy + 0.6, 46], 0, { nav: false }); w.box(brick, [10, 3, 0.8], [57, jy - 0.8, 36.6], 0, { nav: false });
    for (const [x, z] of [[51, 41], [63, 41], [51, 55], [63, 55]]) w.add(U.column({ h: 7.6, kind: 'pier', r: 0.4, mat: brick }), x, z, 0, CH);
    // C, the long arm, and the way up out of it
    tunnel(57, 24, 57, -30, { gaps: { r: [[47.4, 50.6]] } }); w.box(brick, [10.6, 11, 0.8], [57, Y + 5, -30.4]);
    w.ground(brick, 50.6, -26.8, 53.2, -23.2, Y); w.ramp(brick, 3.2, 12, 3, 51, -25, 90, Y); w.ground(brick, 35.6, -26.8, 39.4, -23.2); for (const s of [-1, 1]) { const x0 = s < 0 ? 39.2 : 35.6; w.box(brick, [52.2 - x0, 7.4, 0.6], [(52.2 + x0) / 2, 0.2, -25 + s * 1.9]); } w.box(brick, [17, 0.5, 4.4], [44, 3.4, -25], 0, { nav: false });
    w.ground(brick, 35.8, -40.6, 39.4, -26.4); w.box(brick, [0.6, 4.4, 17.2], [35.5, 1.8, -31.6]); w.box(brick, [0.6, 4.4, 12.6], [39.5, 1.8, -33.2]); w.box(brick, [4.6, 0.5, 13.6], [37.5, 3.4, -33.2], 0, { nav: false }); for (const s of [-1, 1]) w.box(brick, [1, 7, 1.6], [37.5 + s * 2.1, 3.5, -39.3], -6); w.box(brick, [5, 3.4, 1.6], [37.5, 5.2, -39.3], -6, { nav: false }); w.lamp([44, 1.9, -25], { color: TEAL, intensity: 0.7, range: 8 }); w.lamp([37.5, 2.6, -33], { color: TEAL, intensity: 0.5, range: 6 });
    for (const [x, z, f, k] of [[45.5, 24.55, 0, 0.9], [61.45, 14, -90, 0.9], [52.55, 5, 90, 0.9], [61.45, -9, -90, 0.8], [52.55, -19, 90, 0.8]]) wallLamp(x, z, f, Y + 2.4, { intensity: k, range: 9 });
    w.lamp([57, Y + 4.8, 48], { color: TEAL, intensity: 1.1, range: 14 }); w.lamp([57, Y + 5.6, 29], { color: 0x9db8ff, intensity: 0.9, range: 12 });
    for (const [n, x, z, yaw] of [['j', 57, 29, 0], ['b0', 57, 48, 0], ['cN', 57, -26, 180], ['cMid', 57, 11, 180], ['aW', 45, 29, 90], ['dN', 57, -5.6, 0], ['dIn', 57, -4.4, 180], ['cExit', 53.4, -25, -90], ['ramp2', 44, -25, -90]]) w.point(n, x, z, n === 'ramp2' ? null : Y, yaw);
    w.point('ringIn', 37.5, -38.2, null, 180);

    // ================= the ring: Cerrajería, Sierpes, Rivero, Almirante Torralva =================
    for (const [x0, z0, x1, z1, y] of [[-2, -84, 7.4, -40, -0.012], [7.3, -47, 42, -38, -0.015], [7.3, -82, 42, -75, -0.015], [31.4, -76, 42, -46, -0.018]]) w.box('piedraHumeda', [x1 - x0, 0.04, z1 - z0], [(x0 + x1) / 2, y, (z0 + z1) / 2], 0, { collide: false, shadow: false });
    const k2 = { k: 1.9, back: 1.8 };
    coil(2.8, -41.6, 198, 8.4, k2); coil(2.6, -83.4, 0, 10.4, k2);
    { const T = coil(-1.6, -66, 90, 7.4, { ...k2, live: true, back: 1.4, collide: false }); H.tail = { ...T, open: 0, size: [3.4, 9, 7], pos: [-2.8, 4.5, -66] }; }
    H.hookL = {};
    const hook = (x, z, rot, name) => { const L = local(x, z, rot); L.box('hierro', [0.12, 2.7, 0.12], 0, 1.35, 0); L.box('hierro', [0.09, 0.09, 0.8], 0, 2.6, 0.35, { collide: false }); L.box('piedra', [0.7, 0.25, 0.7], 0, 0.12, 0); const [hx, hz] = L.at(0, 0.7); w.point(name, hx, hz, 0); H.hookL[name] = w.lamp([hx, 2.3, hz], { intensity: 0.001, range: 13 }); const c = P.candil(); c.userData = {}; c.name = 'c' + name; c.userData.dynamic = true; const g = G(); g.add(c); H.hookL[name].mesh = w.add(g, hx, hz, 0, 2.05).dyn('c' + name); H.hookL[name].mesh.visible = false; };
    hook(40.2, -79.4, -90, 'hookN'); hook(40.4, -41, -90, 'hookS'); w.lamp([2.8, 5, -66], { color: TEAL, intensity: 0.8, range: 12 }); w.lamp([20, 5.4, -43], { color: TEAL, intensity: 0.45, range: 9 }); w.lamp([20, 5.4, -78.4], { color: TEAL, intensity: 0.45, range: 9 }); w.lamp([36, 4.6, -58], { color: TEAL, intensity: 0.4, range: 9 }); for (const [x, z] of [[14, -46.6], [33.2, -54], [24, -75.8]]) farol(x, z, { intensity: 0.6 });
    for (const [n, x, z] of [['nest', 2.8, -66], ['ringS', 20, -43], ['ringE', 36, -58], ['ringNE', 35, -78], ['ringN', 20, -78.4], ['ringNW', 2.4, -78], ['ringSW', 4.6, -45.6], ['tailDoor', 0.4, -66]]) w.point(n, x, z);
    H.lure = { N: [[2.6, 0, -77], [10, 0, -78.5], [22, 0, -78.4], [34.2, 0, -78]], S: [[3.6, 0, -49], [6.5, 0, -45.2], [20, 0, -43.2], [34.6, 0, -41.8]], E: [[36, 0, -60]], home: [2.8, 0, -66], nest: [[1.6, 1.2, -93], [1, 1.2, -80], [0.7, 1.2, -58.5], [2.6, 1.2, -54.6], [5, 1.2, -57.5], [4.9, 1.2, -71], [3.1, 1.2, -74], [2.6, 1.2, -66]] };
    // the cross of the locksmiths, that stood where Cerrajería leaves Sierpes
    { const L = local(7.9, -46.4, 40); L.box('piedra', [0.8, 0.5, 0.8], 0, 0.25, 0); L.box('piedra', [0.5, 0.7, 0.5], 0, 0.85, 0); L.add(P.forma('cruz'), 0, 0, 0, 1.18); }

    // the guild that makes them and will not open them, at the mouth of its own street (chapter 10, `cerrajeria`)
    { const side = fronts.find(f => Math.hypot(f[1] - 28.74, f[2] + 39.7) < 0.5); if (side) side[5] = 1.1;      // the house round the corner reached into the shop
      const wd = 5.2, L = carve(33.9, -40.8, wd); shop(L, wd, { mat: 'ladrillo', floor: 'losa', lintel: 'madera', trim: 'madera', h: 3.1, light: { intensity: 0.75, range: 7 }, fit(L, wd) {
        const g = G(), T = 0.93; L.add(P.forma('banco'), 0, -0.95); L.block([3.5, 1, 0.85], 0, 0.5, -0.95);
        for (let i = 0; i < 17; i++) candao(g, -1.52 + (i % 9) * 0.37 + (i > 8 ? 0.17 : 0), T, (i > 8 ? -0.16 : 0.12) + 0.05 * Math.sin(i * 5), 0.85 + 0.5 * ((i * 7) % 5) / 5, Math.sin(i * 3) * 0.7, i % 4 ? 'hierro' : 'bronce'); L.add(g, 0, -0.95);
        L.add(P.cajon({ w: 3.2, h: 1.4, d: 0.07, seed: 4 }), -0.45, -3.72, 0, 1.25); const p = G(); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) candao(p, -1.77 + i * 0.44, 0.42 - j * 0.42, 0.06, 1 + 0.9 * ((i * 5 + j * 3) % 4) / 4, 0, (i + j) % 3 ? 'hierro' : 'bronce', true); L.add(p, 0, -3.66, 0, 1.95);
        L.add(P.forma('fragua'), 1.8, -3.25); L.block([1.1, 1, 0.9], 1.8, 0.5, -3.25); L.block([0.5, 1.1, 0.4], 0.7, 0.55, -3.3); L.add(ascuas(M), 1.8, -3.25, 0, 0.83); L.lamp(1.75, 1.25, -2.7, { color: 0xff8a3a, intensity: 0.7, range: 4.5 });
        L.add(P.forma('yunque'), -1.7, -2.8, 12); L.block([0.46, 0.7, 0.46], -1.7, 0.35, -2.8);
        sign(L, 'GREMIO DE CERRAJEROS', 0, 4.0, { w: 4.3, h: 0.62, bg: '#2a1a10', fg: '#e8c878', mano: 'romana' }); sign(L, 'Se hacen.  No se abren.', 0, 2.78, { w: 2.5, h: 0.34, bg: '#e9e2cc', fg: '#3a1a10', mano: 'pluma' }, -0.35);
        const cu = new THREE.MeshStandardMaterial({ color: 0x43260f, roughness: 0.62, side: THREE.DoubleSide }), man = G(), pz = new THREE.PlaneGeometry(3.46, 0.9, 72, 12).rotateX(-Math.PI / 2), q = pz.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); { const lap = Math.abs(((x + 1.73) % 1.153) - 0.576) > 0.545 ? 0.012 : 0; q.setY(i, 0.105 + lap + 0.012 * Math.sin(x * 17 + z * 5) * Math.cos(x * 6.1 - z * 11) - (z > 0.36 ? (z - 0.36) * 2.4 : 0)); } q.setZ(i, Math.min(z, 0.42) + 0.45); } pz.computeVertexNormals(); const tapa = new THREE.Mesh(pz, cu); tapa.castShadow = true; tapa.name = 'mandiles'; tapa.userData.dynamic = true; man.add(tapa); H.mandiles = L.add(man, 0, -1.4, 0, T).dyn('mandiles'); H.mandiles.visible = false; H.cuero = cu; H.candao = (t, mat) => { const o = G(); candao(o, 0, 0, 0, t, 0, mat, true); return o; };
        L.point('conde', 0.05, -1.78); L.point('maestro1', -1.15, -1.8); L.point('maestro2', 1.2, -1.82, -6); L.point('cerEspe', -0.05, 0.62, 180); const cam = (n, x, z, y) => { const [a, b] = L.at(x, z); w.point(n, a, b, y); }; cam('cerCam', -1.7, 2.75, 1.95); cam('cerMira', 0.2, -1.3, 1.2); cam('bancoCam', 0.5, 0.75, 1.72); cam('banco', -0.35, -0.95, 0.96); cam('oidoCam', -0.35, 0.0, 1.62); cam('oido', -1.15, -1.75, 1.5); } });
      w.point('cruzCam', 4.5, -48.1, 1.05); w.point('cruz', 7.9, -46.4, 2.35); w.lamp([6.7, 2.7, -47.7], { color: 0xffc98a, intensity: 1.1, range: 5.5 }); }

    // ================= the hoard, behind the west side of Sierpes =================
    carve(-1.3, -66, 7.6);
    const C = { x: -29, z: -66, R: 19.6 }; H.hoard = C; const pol = (deg, r) => [C.x + Math.cos(deg * RAD) * r, C.z + Math.sin(deg * RAD) * r], inward = a => -90 - a;
    w.ground('piedraHumeda', C.x - 21, C.z - 21, C.x + 21, C.z + 21); w.ground('piedraHumeda', -9, -69, -0.6, -63); for (const s of [-1, 1]) w.box('piedraHumeda', [8.4, 8, 1], [-4.9, 4, -66 + s * 3.4]);
    const nC = 13; for (let i = 0; i < nC; i++) { const a = 12 + (i + 0.5) * 336 / nC, [x, z] = pol(a, C.R + 0.4); (i % 4 === 1 ? breathe : coil)(x, z, inward(a), 2 * Math.PI * (C.R + 1.2) * (336 / 360) / nC + 0.7, { k: 2.1, back: 1.4 }); }
    for (const s of [-1, 1]) w.box(brick, [1.6, 11, 2.2], [-9.4, 5.5, -66 + s * 3.9]); w.box(brick, [1.6, 3, 9.8], [-9.4, 9.6, -66], 0, { nav: false });
    // three heaps, and between them shelves by date, clockwise from the door
    for (const [i, a] of [[0, 62], [1, 180], [2, 290]]) { const [x, z] = pol(a, 14.4), h = w.add(U2.hoard({ r: 3.4, seed: 3 + i * 5 }), x, z, inward(a)); if (!i) H.heap = h; }
    const shelf = (a, title, fill, r = 17.4) => { const [x, z] = pol(a, r), L = local(x, z, inward(a)); for (const s of [-1, 1]) L.box('madera', [0.12, 2.6, 0.7], s * 1.6, 1.3, 0); for (const y of [0.4, 1.15, 1.9]) L.box('madera', [3.2, 0.07, 0.7], 0, y, 0, { collide: false }); L.block([3.3, 2.6, 0.75], 0, 1.3, 0); L.add(letrero(title, { w: Math.min(2.9, 0.5 + title.length * 0.18), h: 0.42, bg: '#e9e2cc', fg: '#1c2a24', mano: 'brocha' }), 0, 0.33, 0, 2.55); fill(L); };
    const kinds = [['cantaro', { kind: 'cantaro' }], ['cantaro', { kind: 'botijo' }], ['caja', {}], ['cesta', {}], ['barril', {}], ['vela', { n: 3 }], ['cantaro', { kind: 'lebrillo' }]];
    [['ANTES', 24], ['206', 40], ['712', 84], ['1248', 100], ['1356', 118], ['1503', 136], ['1649', 154], ['1755', 206], ['1868', 224], ['1929', 242], ['1961', 260], ['1992', 318]].forEach(([t, a], i) => shelf(a, t, L => { let r = i * 7 + 3; for (const y of [0.44, 1.19, 1.94]) for (let j = 0; j < 4; j++) { r = (r * 31 + 11) % 97; const [kn, o] = kinds[(r + (i < 4 ? 0 : 2)) % (y > 1.8 ? 2 : 7)]; if (kn === 'barril' && y > 1) continue; const q = P[kn]({ ...o, seed: r }); q.userData = {}; q.scale.setScalar(kn === 'barril' ? 0.6 : 0.75); const g = G(); g.add(q); L.add(g, -1.2 + j * 0.8, 0, r * 4, y); } }));
    // the Office has a shelf to itself: scarlet hoods, lanterns, veneras, whistles, rapiers
    const grana = new THREE.MeshStandardMaterial({ color: 0x9c1420, roughness: 0.9 });
    const capirote = () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.75, 14, 1), grana); m.position.y = 0.375; const n = letrero(String(100 + (seed = (seed * 7 + 5) % 899)), { w: 0.14, h: 0.09, bg: '#7a0f18', fg: '#f0e8d8', frame: false }); n.position.set(0, 0.2, 0.09); const g = G(); g.add(m, n); return g; };
    shelf(336, 'SANTO OFICIO', L => { const cold = new THREE.MeshStandardMaterial({ color: 0xdfe9ff, emissive: 0x9fb8ff, emissiveIntensity: 0.9 }); for (let i = 0; i < 6; i++) L.add(capirote(), -1.3 + i * 0.52, 0, i * 9 - 20, 1.94); for (let i = 0; i < 6; i++) { const g = G(), a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), cold), b = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 4).rotateY(Math.PI / 4), M.hierro); a.position.y = 0.16; b.position.y = 0.38; g.add(a, b); L.add(g, -1.3 + i * 0.52, 0, i * 20, 1.19); } for (let i = 0; i < 22; i++) L.box(i % 2 ? 'plata' : 'bronce', [0.08, 0.1, 0.05], -1.4 + i * 0.133, 0.49, 0.15 * (i % 3 - 1), { collide: false }); for (let i = 0; i < 4; i++) L.box('plata', [0.03, 1.5, 0.03], -1.2 + i * 0.8, 0.95, 0.42, { collide: false }); L.lamp(0, 2.2, 1, { color: 0xbcd0ff, intensity: 0.5, range: 5 }); });
    H.restos = (() => { const g = G(), c = capirote(); c.rotation.z = 1.4; c.position.y = 0.17; const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.3), M.almagra); b.position.set(0.7, 0.03, 0.3); b.rotation.y = 0.5; const e = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 1), M.plata), q0 = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 14), M.hierro); e.position.set(-0.5, 0.04, 0.4); e.rotation.y = 0.9; q0.position.set(-0.86, 0.07, 0.12); g.add(c, b, e, q0); const q = G(); q.name = 'restos'; q.userData.dynamic = true; q.add(g); const o = G(); o.add(q); return S.add(o, 0.3, 14.6, 20).dyn('restos'); })(); H.restos.visible = false;
    // plinths for what the player will look at
    const plinth = (name, a, r, part, y = 0.9, s = 1) => { const [x, z] = pol(a, r), L = local(x, z, inward(a)); L.box('marmol', [0.7, y, 0.7], 0, y / 2, 0); part.userData = {}; part.scale.setScalar(s); const g = G(); g.add(part); L.add(g, 0, 0, 0, y); w.lamp([x, y + 1.6, z], { intensity: 0.4, range: 4 }); w.point(name, x, z, y + 0.3); };
    { const g = G(); let y = 0; for (const r of [0.34, 0.27, 0.2, 0.13]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M.oro); y += r; m.position.y = y; y += r + 0.03; g.add(m); } plinth('xBolas', 118, 14.6, g, 0.7); }
    { const g = G(), b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.2), M.maderaClara), l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.22), M.almagra), t = letrero('BRAVO, E.', { w: 0.2, h: 0.09, bg: '#fffbe8', fg: '#a02020', mano: 'pluma', frame: false }); b.position.y = 0.08; l.position.y = 0.18; t.position.set(0, 0.085, 0.07); g.add(b, l, t); plinth('xCaja', 348, 13.2, g, 1.0, 1.6); }
    plinth('xLlaves', 354.5, 15.4, (() => { const g = G(), k = P.llavero({ n: 4 }); k.userData = {}; k.position.y = 0.5; g.add(k); return g; })(), 1.0);
    { const g = G(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 14), M.vidrio); m.position.y = 0.17; g.add(m); plinth('xNino', 326, 14.2, g, 1.0); }
    { const g = G(), m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.05), M.negro), t = letrero('SIN REBOBINAR\n1987', { w: 0.26, h: 0.13, bg: '#f2e21a', fg: '#111', mano: 'brocha', frame: false }); m.position.y = 0.1; t.position.set(0, 0.1, -0.015); g.add(m, t); plinth('xCinta', 268, 14.4, g, 1.0, 1.6); }
    { const g = G(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.24, 12), M.hoja), n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.04, 0.12, 10), M.hoja), v = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.13, 12), M.vidrio); m.position.y = 0.12; n.position.y = 0.29; v.position.set(0.18, 0.065, 0); g.add(m, n, v); plinth('xSidra', 24, 13, g, 0.95, 1.5); }
    { const [x, z] = pol(306, 16.6), L = local(x, z, inward(306)); L.box('madera', [2.6, 0.45, 0.5], 0, 0.22, 0); L.add(letrero('HOY · dos, extraviaos', { w: 1.8, h: 0.3, bg: '#e9e2cc', fg: '#1c2a24', mano: 'brocha' }), 0, 0.26, 0, 0.24); L.point('fam1', -0.6, 0.12); L.point('fam2', 0.6, 0.12); }
    // the ice, the size of a chapel; its body lies round it
    H.ice = ice(w, C.x, C.z); w.blocker([7, 9, 8.6], [C.x, 4.5, C.z]); for (const [dx, y, dz, k, c] of [[5.2, 4.4, 3, 1.3, 0x8ff0e8], [-5, 4, -3, 1.2, TEAL], [0, 5, 8.8, 0.8, TEAL], [0, 5, -8.8, 0.8, TEAL]]) w.lamp([C.x + dx, y, C.z + dz], { color: c, intensity: k, range: 14 });
    for (let i = 0; i < 16; i++) { const [x, z] = pol(i * 22.5, 7.9); w.blocker([3.3, 3, 2.2], [x, 1.5, z], 90 - i * 22.5); }
    w.point('umbral', -5.5, -66, null, -90); w.point('hoardIn', -11.6, -66, null, -90); w.point('ask', -15.2, -66, null, -90); w.point('madAsk', -14.2, -68, null, -80); w.point('head', C.x + 9.8, C.z, null, 90); w.zone('hoard', C.x - 20, C.z - 20, C.x + 20, C.z + 20); w.point('camHoard', -12.6, -62.8, 2.3); w.point('camWide', -12.4, -59.4, 6.2);

    // ================= the real houses, and between them coils =================
    const gone = f => f[2] < -17 && f[2] > -38.6 && f[1] < 7 && f[1] > -15 || f[2] < -38 && f[2] > -42 && f[1] < 2 || f[2] < -83.2 || (f[2] > 50 && f[2] < 56.4 && f[1] > -11.2 && f[1] < -2.5 && f[3] > 2);      // what no one can see
    let since = 0, metres = 0; const rest = [], near = (f, l) => l.some(([x, z, r]) => Math.hypot(f[1] - x, f[2] - z) < r), square = [[4, 147, 15]];
    for (const f of fronts) {
      const [kind, x, z, W, yaw, d] = f; if (gone(f)) continue;
      if ((kind === 'end' || kind === 'yard') && W > 1.9) {
        if (near(f, square)) { const n = Math.max(1, Math.round(W / 5.6)), [ux, uz] = axes(f); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * W - W / 2; rest.push(['house', x + ux * t, z + uz * t, W / n, yaw, 5, 2 + (i + (x | 0)) % 2, f[7] + i * 13]); } }
        else if (W > 3.3) coil(x, z, yaw, W + 0.7); else rest.push(f); continue; }
      since += W; if (kind === 'house' && !f.keep && W > 3.8 && d >= 3.5 && since > 17 && metres < 120 && !near(f, square)) { since = 0; metres += W; (H.breath.length < 14 && f[7] % 2 ? breathe : coil)(x, z, yaw, W); continue; }
      rest.push(f);
    }
    buildReal(w, { ...map, fronts: rest, buildings: [], signs: map.signs.filter(s => !(s[2] > -39 && s[2] < -20) && s[0] !== 'Calle Rioja') }, { lit: 0.22, styles: ['feria', 'feria', 'santacruz', 'triana'], hero: [[4, 147, 16], [-16, 137, 9], [-14, 94, 10], [-10, 60, 8]], detail: 520 });

    // ================= vault, extras =================
    vault(w, -92, -100, 74, 166, { y: 23, seed: 12, grates: 9 });
    for (const [x, z, y] of [[5, 148, 20], [-15, 97, 20], [-75, 60, 20], [-73, 6, 20], [-1.6, 13, 20], [5, -45, 20], [-29, -53, 21], [-40, -73, 21]]) w.shaft([x, y, z]);
    w.pickup('tile', -81.6, 41.3, null, { codex: 'tile_toldos', n: 1 }); w.pickup('tile', ...pol(180, 10.4), null, { codex: 'tile_yamur', n: 2 });
    for (const [x, z] of [[13.4, 145.2], [-23.4, 128.8], [-27.2, 53.4], [-43.6, 66.6], [8.4, 4.8], [40.6, -64.6], [29.2, -39.8], pol(108, 13.4), pol(250, 14)]) w.pickup('duende', x, z);
    w.pickup('duende', 53.5, 18, Y); for (const [x, z] of [[-1.8, 143.2], S.at(-1.8, 52), S.at(-1.6, 11)]) w.pickup('orange', x, z);
    S.point('start', 0.4, 83, null, 180); S.point('camStart', 1.6, 86.2, 2.3);
  },
};

/** The block of ice: rough, with a pitched top like a chapel's, and things caught in it. */
function ice(w, x, z) {
  if (CH.makeIceBlock) { const part = new THREE.Group(), b = CH.makeIceBlock({ w: 7, d: 8.6, h: 8.4 }); b.userData.dynamic = true; part.add(b); w.add(part, x, z); return b; }
  const g = new THREE.BoxGeometry(7, 7.4, 8.6, 9, 9, 11), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const top = v.y > 3.6, k = Math.max(0, v.y / 3.7); if (top) v.y += 2.6 * (1 - Math.abs(v.x) / 3.5); const n = Math.sin(v.x * 2.3 + v.z * 1.7) * Math.cos(v.y * 1.9 + v.z) * 0.22 + Math.sin(v.y * 5 + v.x * 4) * 0.06; v.x *= 1 - 0.09 * k + n * 0.14; v.z *= 1 - 0.07 * k - n * 0.1; p.setXYZ(i, v.x, v.y, v.z); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x9fe0e2, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.74, emissive: 0x0d4a50, emissiveIntensity: 0.85, clearcoat: 1, clearcoatRoughness: 0.2 }); mat.name = 'hielo';
  const part = new THREE.Group(), m = new THREE.Mesh(flat, mat); m.position.y = 3.7; m.name = 'hielo'; m.userData.dynamic = true; part.add(m); w.add(part, x, z);
  for (const [q, dx, dy, dz, r] of [['barril', 1.9, 1.4, 2.6, 40], ['silla', 1.9, 3.2, 0.6, 70], ['campana', 1.4, 4.0, -1.8, 20], ['caja', 2.3, 2.4, -0.8, 10]]) { const o = w.P[q]({ seed: 3 }); o.userData = {}; o.rotation.z = 0.5; const G = new THREE.Group(); G.add(o); w.add(G, x + dx, z + dz, r, dy); }
  return m;
}
