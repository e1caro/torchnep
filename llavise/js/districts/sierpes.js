// Calle Sierpes, Below: the street that is a serpent. It winds inwards, and gets colder and greener as it goes:
//   plaza (0, 66), taped off by the Holy Office -> the street north (x 0, z 58..0), pinched at z 20..30 where the walls
//   breathe -> west (z 5) -> north (x -41) -> back east (z -19): the chase -> a crack -> the long street of doorways
//   (x 19, z -24..34) -> down to the brick sewer (y -3): west arm A (z 29), basin B (57, 48), long arm C (x 57,
//   z 24..-30) with two sluices -> up to the ring of coils round (24, -53) -> the hoard, a round chamber at (-22, -53).
// Shops of every century are pressed into the coils. What the chapter animates is left in w.handles.
import * as THREE from 'three';
import { vault, stall, clutter } from './lib.js';

const RAD = Math.PI / 180, TEAL = 0x54e0cc;
const signMats = new Map();
/** A painted (or lit) board with its own lettering, facing +Z. */
export function letrero(text, { w = 3, h = 0.6, bg = '#2a1a10', fg = '#e8c878', font = 'Georgia, serif', glow = 0, weight = 'bold', frame = true, both = false } = {}) {
  const key = [text, w, h, bg, fg, font, glow, both].join('|'); let mat = signMats.get(key);
  if (!mat) {
    const c = document.createElement('canvas'); c.width = Math.max(64, Math.min(1024, Math.round(w * 220))); c.height = Math.max(24, Math.round(c.width * h / w)); const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); if (frame) { x.strokeStyle = fg; x.lineWidth = c.height * 0.035; x.strokeRect(c.height * 0.07, c.height * 0.07, c.width - c.height * 0.14, c.height * 0.86); }
    const L = text.split('\n'); let s = c.height * 0.72 / L.length; x.font = `${weight} ${s}px ${font}`; const m = Math.max(...L.map(l => x.measureText(l).width)); s *= Math.min(1, c.width * 0.88 / m); x.font = `${weight} ${s}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg;
    if (glow) { x.shadowColor = fg; x.shadowBlur = s * 0.35; } L.forEach((l, i) => x.fillText(l, c.width / 2, c.height * 0.52 + (i - (L.length - 1) / 2) * s * 1.05));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: both ? THREE.DoubleSide : THREE.FrontSide, ...(glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow } : {}) }); signMats.set(key, mat);
  }
  const g = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); f.position.z = 0.045; g.add(f); return g;
}

export default {
  id: 'sierpes', name: 'Calle Sierpes', music: 'abajo', room: 0.5,
  build(w) {
    const { K, U, P, M } = w, U2 = w.eng.U2; let seed = 40; const H = w.handles = { breath: [], folds: [], pinch: [] };
    w.mood('below'); w.surface = 'step_stone';
    const G = () => new THREE.Group();
    /** A frame of reference in front of a wall: lx to its right, lz out of the wall. */
    const local = (cx, cz, f) => { const s = Math.sin(f * RAD), c = Math.cos(f * RAD); return { f, at: (lx, lz) => [cx + c * lx + s * lz, cz - s * lx + c * lz], add(part, lx, lz, rot = 0, y = 0) { const [x, z] = this.at(lx, lz); return w.add(part, x, z, f + rot, y); }, box(mat, size, lx, y, lz, o) { const [x, z] = this.at(lx, lz); w.box(mat, size, [x, y, z], f, o); }, block(size, lx, y, lz) { const [x, z] = this.at(lx, lz); w.blocker(size, [x, y, z], f); }, lamp(lx, y, lz, o) { const [x, z] = this.at(lx, lz); return w.lamp([x, y, z], o); }, point(n, lx, lz, yaw = 0, y = null) { const [x, z] = this.at(lx, lz); return w.point(n, x, z, y, f + yaw); } }; };

    // ---------- the serpent as a wall ----------
    /** A length of coil whose scaled face stands about on the line, looking the way f says. k: how much bigger than the part. live: it can move. */
    const coil = (cx, cz, f, len, { k = 1.6, live = false, back = 1.5, collide = true, y = 0 } = {}) => {
      const L = local(cx, cz, f), q = U2.coilWall({ len: len / k, h: 5, seed: ++seed }); q.userData = live ? { dynamic: true } : {}; q.scale.setScalar(k); q.name = 'coil' + seed;
      const part = G(); part.add(q); const h = L.add(part, 0, -back, 0, y); if (collide) L.block([len, 5 * k, 2 * k], 0, 2.5 * k + y, -back - 0.1);
      if (!live) return h; const o = h.dyn(q.name); return { o, k, x: o.position.x, y: o.position.y, z: o.position.z, h };
    };
    const breathe = (cx, cz, f, len, o = {}) => { const b = coil(cx, cz, f, len, { ...o, live: true }); H.breath.push(b); return b; };

    /** Fill a side of a street from a to b with fronts looking the way f says. Items: ['h', width, floors] house, ['c', width] coil, ['C', width] a coil that breathes, ['s', width, shop], ['n', width, name] a doorway to hide in, ['f', width, id, hinge] a front that folds. */
    const side = (ax, az, bx, bz, f, list) => {
      const Ltot = Math.hypot(bx - ax, bz - az), sc = Ltot / list.reduce((s, i) => s + i[1], 0), ux = (bx - ax) / Ltot, uz = (bz - az) / Ltot; let t = 0;
      for (const [kind, w0, arg, arg2] of list) {
        const wd = w0 * sc, cx = ax + ux * (t + wd / 2), cz = az + uz * (t + wd / 2); t += wd; const L = local(cx, cz, f);
        if (kind === 'h') L.add(K.house({ w: wd, d: 4, floors: arg ?? 2, style: 'feria', seed: ++seed, lit: 0.22, lantern: arg2 ?? seed % 2 === 0 }), 0, -2);
        else if (kind === 'c') coil(cx, cz, f, wd); else if (kind === 'C') breathe(cx, cz, f, wd);
        else if (kind === 's') shop(L, wd, arg); else if (kind === 'n') doorway(L, wd, arg); else if (kind === 'f') fold(L, wd, arg, arg2);
      }
    };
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
      L.box('piedraHumeda', [wd, 8, 0.6], 0, 4, -1.9); const piv = G(), hs = K.house({ w: wd - 0.1, d: 1.2, floors: 2, style: 'feria', seed: ++seed, lit: 0.6, lantern: false }); hs.position.set(-dir * wd / 2, 0, -0.65); piv.add(hs); piv.name = 'fold' + id; piv.userData.dynamic = true;
      const part = G(); part.add(piv); const h = L.add(part, dir * wd / 2, 0), o = h.dyn('fold' + id), [hx, hz] = L.at(dir * wd / 2, 0), [ex, ez] = L.at(dir * wd / 2, wd / 2);
      H.folds.push({ id, o, base: o.rotation.y, to: dir * Math.PI / 2, k: 0, state: 0, x: hx, z: hz, cx: ex, cz: ez, size: [1.3, 7, wd - 0.2], rot: L.f, wd });
    };
    const street = (x0, z0, x1, z1, mat = 'adoquin') => w.ground(mat, x0 - 0.4, z0 - 0.4, x1 + 0.4, z1 + 0.4);
    const toldo = (x, z, len, width, along = 'z', y = 6.3) => w.add(P.toldoCalle({ len, width, y, seed: ++seed }), x, z, along === 'z' ? 0 : 90);
    const sign = (L, text, lx, y, o, lz = 0.05) => L.add(letrero(text, o), lx, lz, 0, y);
    const wallLamp = (x, z, f, y = 3.1, o = {}) => { const p = P.farol({ kind: 'wall' }); for (const l of p.userData.lights ?? []) Object.assign(l, { range: 8 }, o); w.add(p, x, z, f, y); };

    // ================= the shops, a century each =================
    const cambista = { mat: 'piedra', floor: 'marmol', lintel: 'marmol', trim: 'marmol', h: 3.6, fit(L, wd) {      // Hispalis, about the year 200
      for (const s of [-1, 1]) L.add(U.column({ h: 3.55, kind: 'roman', r: 0.2 }), s * (wd / 2 - 0.75), 0.35);
      L.box('piedra', [2.6, 0.95, 0.8], 0, 0.47, -1.5); L.box('marmol', [2.8, 0.08, 0.95], 0, 0.99, -1.5, { collide: false }); for (let i = 0; i < 7; i++) L.box(i % 3 ? 'bronce' : 'plata', [0.13, 0.05 + 0.04 * (i % 4), 0.13], -1.1 + i * 0.34, 1.06, -1.35 - 0.2 * (i % 2), { collide: false });
      sign(L, 'ARGENTARIVS', 0, 4.35, { w: 3.6, h: 0.62, bg: '#d9d0bc', fg: '#7a2318', font: 'Trajan Pro, Times New Roman, serif' }); sign(L, 'NO HAY SUELTO', 0, 0.55, { w: 1.5, h: 0.3, bg: '#e9e2cc', fg: '#222', font: 'Courier New, monospace' }, -1.09);
      L.add(P.cantaro({ kind: 'tinaja' }), -2, -3); L.point('quinto', 0, -2.4); L.point('quintoF', 0, 1.2, 180); } };
    const imprenta = { mat: 'cal', floor: 'barro', lintel: 'madera', trim: 'madera', fit(L, wd, h) {                 // 1605
      for (const s of [-1, 1]) L.box('madera', [0.22, 2.3, 0.3], -1 + s * 0.65, 1.15, -2.6); L.box('madera', [1.7, 0.26, 0.36], -1, 2.3, -2.6, { collide: false }); L.box('madera', [1.5, 0.2, 1.7], -1, 0.8, -2.2); L.box('hierro', [0.09, 0.9, 0.09], -1, 1.75, -2.6, { collide: false }); L.box('madera', [0.9, 0.12, 0.7], -1, 1.27, -2.6, { collide: false }); L.box('madera', [1.3, 0.07, 0.07], -0.55, 1.75, -2.45, { collide: false });
      const paper = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, side: THREE.DoubleSide }), g = G(); for (let j = 0; j < 2; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, wd - 1, 4).rotateZ(Math.PI / 2), M.cuerda); c.position.set(0, 0, -j * 1.1); g.add(c); for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), paper); p.position.set(-wd / 2 + 1 + i * (wd - 2) / 6, -0.26, -j * 1.1); p.rotation.y = 0.2 * Math.sin(i * 7 + j); g.add(p); } } L.add(g, 0, -1.1, 0, h - 0.5);
      L.box('madera', [1.3, 1.0, 0.7], 1.7, 0.5, -1.2); for (let i = 0; i < 5; i++) L.box('plata', [0.18, 0.05, 0.5], 1.2 + i * 0.24, 1.02, -1.2, { collide: false });
      sign(L, 'BALTASAR · IMPRESSOR\nnuevas de mañana', 0, 4.3, { w: 4, h: 0.95, bg: '#e6d8b4', fg: '#3a1c10' }); L.point('baltasar', 0.5, -2.1); L.point('baltasarF', 0.4, 1.3, 180); } };
    const cafe = { mat: 'almagra', floor: 'azulejoB', lintel: 'madera', trim: 'oro', h: 3.7, light: { intensity: 1.1, range: 8 }, fit(L, wd) {   // 1900
      for (const [x, z] of [[-1.7, -1.9], [1.5, -2.2]]) L.add(P.mesa({}), x, z);
      L.box('madera', [wd - 1, 1.1, 0.5], 0, 0.55, -3.45); L.box('vidrio', [wd - 1.4, 1.1, 0.05], 0, 2.3, -3.7, { collide: false }); for (let i = 0; i < 8; i++) L.box(i % 3 ? 'ceramica' : 'hoja', [0.1, 0.3, 0.1], -1.9 + i * 0.55, 1.27, -3.5, { collide: false });
      sign(L, 'CAFÉ DE LA VÍSPERA', 0, 4.5, { w: 4.4, h: 0.72, bg: '#143026', fg: '#e8c878' }); L.point('cosme', -2.45, -1.75, 90); L.point('ildefonso', -0.95, -2.05, -90); L.point('cafeF', -0.4, 1.2, 180); } };
    const video = { mat: 'azulejoC', floor: 'losa', lintel: 'cal', trim: 'hierro', h: 3.2, light: { color: 0xff5fa8, intensity: 1.0, range: 7 }, fit(L, wd) {   // 1986
      const cols = ['#c23a2a', '#e0b030', '#2a6ac0', '#1a1a22', '#e8e0d0', '#2a8a5a', '#8a3aa0'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })), tapes = G(), ys = [0.5, 0.95, 1.4, 1.85]; let n = 0;
      for (const row of ys) for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.2), cols[(n = (n * 5 + 3 + i) % 7)]); m.position.set(-wd / 2 + 0.8 + i * (wd - 1.6) / 25, row + 0.18, 0); tapes.add(m); } L.add(tapes, 0, -3.5); for (const y of [...ys, 2.3]) L.box('maderaClara', [wd - 1.2, 0.04, 0.35], 0, y, -3.5, { collide: false }); L.block([wd - 1, 2.4, 0.5], 0, 1.2, -3.5);
      L.box('madera', [1.9, 1.0, 0.7], -1.1, 0.5, -1.3); L.box('negro', [0.72, 0.56, 0.5], -1.5, 1.29, -1.4, { collide: false }); L.add(letrero(' ▶ PLAY ', { w: 0.6, h: 0.45, bg: '#0a1a2a', fg: '#7ad0ff', font: 'Courier New, monospace', glow: 1.4 }), -1.5, -1.17, 0, 1.3);
      sign(L, 'VÍDEO SIERPES', 0, 3.95, { w: 3.8, h: 0.75, bg: '#140a24', fg: '#ff6ab8', font: 'Arial Black, Impact, sans-serif', glow: 1.5 }); sign(L, 'REBOBINE, POR SU MADRE', 1.2, 2.72, { w: 1.9, h: 0.4, bg: '#f2e21a', fg: '#111', font: 'Arial, sans-serif' }, -3.3); L.point('josele', -0.9, -2.2); L.point('joseleF', 0, 1.3, 180); } };
    const sombreros = { mat: 'albero', floor: 'maderaClara', lintel: 'cal', trim: 'azulejoA', light: { intensity: 0.5 }, fit(L, wd) {   // 1929, shut in a hurry: and a cupboard with a good lock
      const felt = ['#1a1a1c', '#5a4632', '#c8b48a', '#38424e'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })), g = G(); for (let i = 0; i < 8; i++) { const m = felt[i % 4], x = -wd / 2 + 0.9 + (i % 4) * 0.8, y = i < 4 ? 1.35 : 2.05; for (const [r, h2, dy] of [[0.24, 0.02, 0], [0.13, 0.17, 0.09]]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h2, 14), m); q.position.set(x, y + dy, 0); g.add(q); } } L.add(g, 0, -3.4);
      for (const y of [1.3, 2.0]) L.box('madera', [3.4, 0.05, 0.5], -wd / 2 + 2.1, y, -3.4, { collide: false }); L.box('madera', [2.6, 1.0, 0.6], -1.2, 0.5, -2.2); sign(L, 'SOMBREROS\npa quien haya perdío la cabeza', 0, 4.25, { w: 4.2, h: 0.95, bg: '#f0e6cc', fg: '#1c3a5a', font: 'Futura, Century Gothic, sans-serif' });
      const [x, z] = L.at(1.7, -3.4); w.door('armario', K.door({ w: 1.1, h: 2.2, kind: 'plank', frame: 'madera' }), x, z, L.f, { locked: true, pins: 4, kind: 'bronce', title: 'El armario del sombrerero', duende: 6, swing: -1.5 }); } };

    // ================= the plaza: the mouth of the street, taped off =================
    street(-10, 58, 10, 74);
    side(-10, 74, 10, 74, 180, [['h', 7], ['c', 6], ['h', 7]]); side(-10, 58, -10, 74, 90, [['s', 7, cambista], ['h', 9, 2, true]]); side(10, 74, 10, 58, -90, [['h', 6, 2, false], ['C', 10]]);
    side(-10, 58, -5, 58, 0, [['h', 5]]); side(5, 58, 10, 58, 0, [['h', 5]]);
    stall(w, 'perdidos', 7, 67, -90, 4); w.point('paqui', 7.9, 67, null, -90); w.point('paquiF', 4.6, 67, null, 90);
    w.sign('Calle Sierpes', -6.6, 3.3, 58.06, 0, { w: 1.1, h: 0.46 }); w.add(P.farol({ kind: 'post2' }), -5.4, 65.5, 0); w.add(P.farol({ kind: 'post' }), 4.6, 72.4, 0);
    clutter(w, -7.4, 71.5, { n: 4, kinds: ['caja', 'cesta'], seed: 6 }); w.add(P.silla({ seed: 2 }), 7.6, 63.4, -70); w.folk(2, -6, 62, 3, 72, { speed: 0.9 });
    // the tape, layer on layer; somebody has left a way round at the right-hand end
    const cinta = (x0, y0, x1, y1, z, sag) => { const L = Math.hypot(x1 - x0, y1 - y0), m = letrero('SANTO OFICIO · NO PASAR · SANTO OFICIO · NO PASAR', { w: L, h: 0.13, bg: '#d8d6c8', fg: '#1a3a2a', font: 'Arial Narrow, Arial, sans-serif', frame: false, both: true }).children[0], g = new THREE.PlaneGeometry(L, 0.13, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / L * 2; p.setY(i, p.getY(i) - sag * (1 - u * u)); p.setZ(i, 0.05 * Math.sin(u * 5)); } g.computeVertexNormals(); const q = new THREE.Mesh(g, m.material), o = G(); q.rotation.z = Math.atan2(y1 - y0, x1 - x0); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.add(q); w.add(o, 0, z); };
    for (const x of [-4.6, -1.3, 1.9]) { w.box('madera', [0.13, 1.35, 0.13], [x, 0.67, 57.2]); w.box('madera', [0.5, 0.08, 0.5], [x, 0.04, 57.2], 0, { collide: false }); }
    for (const [a, b, c, d, z, s] of [[-4.9, 1.2, 1.9, 1.15, 57.3, 0.1], [-4.8, 0.95, 1.9, 1.05, 57.12, 0.16], [-4.6, 1.3, -1.3, 0.6, 57.27, 0.05], [-1.3, 1.25, 1.9, 0.75, 57.32, 0.12], [-4.6, 0.6, 1.9, 0.8, 57.24, 0.2], [1.9, 1.0, 3.6, 0.07, 57.2, 0.05]]) cinta(a, b, c, d, z, s);
    w.blocker([6.9, 2, 0.4], [-1.45, 1, 57.2]);
    { const c = U2.cordon?.({ len: 4 }); if (c) w.add(c, -7.4, 60.2, 0); }
    w.add(letrero('EDICTO\nCalle cerrá por obra\nhasta mañana', { w: 0.8, h: 0.62, bg: '#cfc7a8', fg: '#3a3a30' }), -1.3, 57.3, 0, 1.75); w.box('madera', [0.06, 0.8, 0.06], [-1.3, 1.5, 57.2], 0, { collide: false });
    { const c = U2.wanted?.({ stage: 4 }); if (c) w.add(c, -8.4, 58.1, 0, 1.5); }
    { let c = U2.patrolChair?.(); if (!c) { c = G(); const add = (m, s, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...s), M[m]); b.position.set(x, y, z); c.add(b); }; add('negro', [1.0, 1.7, 1.2], 0, 1.1, 0); add('madera', [1.1, 0.1, 1.3], 0, 1.98, 0); add('vidrio', [0.6, 0.5, 0.03], 0, 1.5, 0.61); for (const s of [-1, 1]) add('madera', [0.07, 0.07, 4], s * 0.56, 0.85, 0); add('hierro', [0.22, 0.05, 0.22], 0, 2.05, 0); const t = letrero('SANTO OFICIO', { w: 0.8, h: 0.16, bg: '#0a0c10', fg: '#e8e8e0', frame: false }); t.position.set(0, 0.95, 0.57); c.add(t); c.userData.colliders = [{ size: [1.2, 2, 2.6], pos: [0, 1, 0] }]; } w.add(c, -3.2, 60.4, 68); }
    { const g = G(), m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a5aff, emissive: 0x2a6aff, emissiveIntensity: 4 })); m.position.y = 2.2; const q = G(); q.name = 'azul'; q.userData.dynamic = true; q.add(m); g.add(q); H.azul = w.add(g, -3.2, 60.4).dyn('azul'); H.azulL = w.lamp([-3.2, 2.7, 60.4], { color: 0x4a7aff, intensity: 0.8, range: 8 }); }
    w.point('silla', -2.4, 61.4); w.point('cinta', 3.5, 57.4, null, 180);

    // ================= the street north =================
    street(-5, 0, 5, 58);
    side(5, 58, 5, 0, -90, [['h', 6], ['C', 8], ['s', 7, imprenta], ['h', 5, 3], ['c', 11], ['s', 7, video], ['h', 5], ['c', 9]]);
    side(-5, 10, -5, 58, 90, [['h', 6], ['h', 5, 3], ['c', 13], ['s', 7.4, cafe], ['C', 9], ['h', 6]]);
    for (const [z, l] of [[50, 9], [40, 9], [9, 9]]) toldo(0, z, l, 9.4);
    for (const [x, z, f] of [[-4.95, 54, 90], [4.95, 36, -90], [-4.95, 28.6, 90], [4.95, 6.4, -90], [-4.95, 12, 90]]) wallLamp(x, z, f);
    // the pinch: two coils lean in from the sides and breathe
    for (const s of [-1, 1]) { const f = s < 0 ? 90 : -90, b = coil(s * 1.55, 25, f, 10, { live: true, back: 1.9, collide: false }); H.pinch.push({ ...b, s }); w.blocker([3.3, 8, 10], [s * 3.45, 4, 25]); for (const z of [19.7, 30.3]) { w.box('ladrillo', [3.5, 5.2, 0.9], [s * 3.5, 2.6, z]); w.box('piedra', [3.6, 0.3, 1.1], [s * 3.5, 5.3, z], 0, { collide: false }); } }
    w.zone('pinch', -1.9, 20.6, 1.9, 29.4); w.point('pinchS', 0, 32.4, null, 180); w.point('pinchN', 0, 17, null, 180); w.lamp([0, 4.6, 31.8], { intensity: 0.7, range: 7 }); w.lamp([0, 4.6, 18], { color: TEAL, intensity: 0.5, range: 7 });
    clutter(w, 3.6, 49.8, { n: 3, kinds: ['caja', 'barril'], seed: 11 }); clutter(w, -3.6, 15, { n: 2, kinds: ['caja', 'cantaro'], seed: 14 }); w.add(P.rejilla({}), 0.5, 37, 0, 0.01);
    w.point('patrolA', -0.7, 35.6, null, 180); w.point('patrolB', 0.8, 36.4, null, 180); w.point('patrolEnd', 0, 12, null, 180); w.point('resto', 0.6, 14.4); w.point('sale', 0, 52, null, 180);

    // ================= the chase: west, north, east =================
    street(-46, 0, 5, 10); street(-46, -24, -36, 0); street(-46, -24, 5, -14);
    side(-36, 0, 5, 0, 0, [['c', 9], ['f', 5.6, 'a', 1], ['h', 6], ['c', 8.4], ['f', 5.6, 'b', 1], ['h', 6.4]]);
    side(-5, 10, -46, 10, 180, [['h', 6], ['c', 7], ['f', 5.6, 'c', -1], ['h', 5.4], ['c', 11], ['h', 6]]);
    side(-46, 10, -46, -24, 90, [['c', 12], ['h', 6, 3], ['C', 10], ['h', 6]]);
    side(-36, 0, -36, -14, -90, [['h', 6], ['c', 8]]);
    side(5, -14, -36, -14, 180, [['h', 6], ['c', 9], ['f', 5.6, 'e', 1], ['h', 6], ['c', 14.4]]);
    side(-46, -24, 5, -24, 0, [['h', 6], ['c', 12], ['f', 5.6, 'd', -1], ['h', 6], ['c', 8], ['f', 5.6, 'g', -1], ['h', 7.8]]);
    side(5, -14, 5, -18, -90, [['h', 4]]); side(5, -20, 5, -24, -90, [['h', 4]]); w.box('ladrillo', [4, 5, 2.4], [7, 5.5, -19], 0, { nav: false });
    for (const [x, z, l] of [[-12, 5, 9], [-30, 5, 8], [-24, -19, 9], [-4, -19, 8]]) toldo(x, z, l, 9.4, 'x');
    for (const [x, z, f] of [[-3, 0.05, 0], [-20.5, 0.05, 0], [-29, 9.95, 180], [-45.9, 2, 90], [-45.9, -12, 90], [-20, -23.9, 0], [-4, -14.1, 180], [-37.5, -14.1, 180]]) wallLamp(x, z, f, 3.1, { intensity: 0.85 });
    w.point('k1', 0, 4.5, null, 180); w.point('wake', 0, 13, null, 180);
    clutter(w, -26, 8.6, { n: 3, kinds: ['caja', 'barril', 'cesta'], seed: 21 }); clutter(w, -43.6, -7, { n: 3, kinds: ['caja', 'cesta'], seed: 22 }); clutter(w, -31, -15.6, { n: 3, kinds: ['barril', 'caja'], seed: 23 });
    // the crack
    { const x0 = 4.8, x1 = 14.2, z = -19, wd = 1.7, h = 3; w.ground('ladrillo', x0, z - wd / 2 - 0.3, x1, z + wd / 2 + 0.3, 0.01); for (const s of [-1, 1]) w.box('ladrillo', [x1 - x0, h + 0.4, 0.5], [(x0 + x1) / 2, h / 2, z + s * (wd / 2 + 0.25)]); w.box('ladrillo', [x1 - x0, 0.5, wd + 1], [(x0 + x1) / 2, h + 0.25, z], 0, { nav: false }); }
    w.point('crackW', 3.4, -19, null, 90); w.point('crack', 9.5, -19, null, 90); w.point('crackE', 12.6, -19, null, 90); w.lamp([9.5, 2.5, -19], { intensity: 0.35, range: 5 });

    // ================= the long street of doorways =================
    street(14, -34, 24, 44);
    side(14, -14, 14, 34, 90, [['h', 6], ['c', 9], ['n', 5, 'd2'], ['c', 8], ['h', 6, 3], ['C', 14]]); side(14, -24, 14, -20, 90, [['h', 4]]); side(14, -18, 14, -14, 90, [['h', 4]]); w.box('ladrillo', [2.6, 5, 2.4], [12.6, 5.5, -19], 0, { nav: false });
    side(24, 27.8, 24, -24, -90, [['n', 5, 'd3'], ['h', 6], ['c', 8], ['s', 7, sombreros], ['n', 5, 'd1'], ['h', 6], ['c', 14.8]]); side(24, 34, 24, 30.2, -90, [['h', 3.8]]); w.box('ladrillo', [3.4, 4.6, 3.4], [25.7, 5.3, 29], 0, { nav: false });
    for (const [z, l] of [[-8, 9], [10, 9], [24, 8]]) toldo(19, z, l, 9.4, 'z', 6.8);
    for (const [x, z, f, k] of [[14.05, -11, 90, 0.8], [23.95, 1.6, -90, 0.8], [14.05, 17, 90, 0.8], [23.95, 32, -90, 0.7]]) wallLamp(x, z, f, 3.1, { intensity: k, color: 0xe8d090 });
    // its burrows, at both ends
    for (const [z, f] of [[-24, 0], [34, 180]]) { const L = local(19, z, f); L.add(U.arch({ span: 8.2, h: 6.6, depth: 1.2, kind: 'round', mat: 'ladrillo', columns: false, alfiz: false }), 0, -0.3); for (const s of [-1, 1]) L.box('ladrillo', [1, 9, 10], s * 5.1, 4.5, -5.4); L.box('ladrillo', [11, 1.4, 10], 0, 7.8, -5.4, { nav: false }); L.box('negro', [10, 8, 0.4], 0, 4, -10.2); }
    w.point('s5N', 19, -31); w.point('s5S', 19, 41); w.zone('s5', 14.1, -34, 23.9, 44); w.point('exit5', 25.4, 29, null, 90);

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
    w.ground(brick, 23.8, 27.6, 27, 30.4, 0.01); w.ramp(brick, 2.4, 11, 3, 37, 29, 90, Y); w.ground(brick, 36.6, 27.6, 38, 30.4, Y); for (const s of [-1, 1]) w.box(brick, [13.4, 7.2, 0.6], [31, 0.1, 29 + s * 1.5]); w.box(brick, [13.4, 0.5, 3.6], [31, 3.1, 29], 0, { nav: false });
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
    w.ground(brick, 35.8, -36.4, 39.4, -26.4); w.box(brick, [0.6, 4.4, 13.6], [35.6, 1.8, -29.8]); w.box(brick, [0.6, 4.4, 9.4], [39.4, 1.8, -31.6]); w.box(brick, [4.4, 0.5, 10], [37.5, 3.4, -31.4], 0, { nav: false }); w.lamp([44, 1.9, -25], { color: TEAL, intensity: 0.7, range: 8 }); w.lamp([37.5, 2.6, -33], { color: TEAL, intensity: 0.5, range: 6 });
    for (const [x, z, f, k] of [[45.5, 24.55, 0, 0.9], [61.45, 14, -90, 0.9], [52.55, 5, 90, 0.9], [61.45, -9, -90, 0.8], [52.55, -19, 90, 0.8]]) wallLamp(x, z, f, Y + 2.4, { intensity: k, range: 9 });
    w.lamp([57, Y + 4.8, 48], { color: TEAL, intensity: 1.1, range: 14 }); w.lamp([57, Y + 5.6, 29], { color: 0x9db8ff, intensity: 0.9, range: 12 });
    for (const [n, x, z, yaw] of [['j', 57, 29, 0], ['b0', 57, 48, 0], ['cN', 57, -26, 180], ['cMid', 57, 11, 180], ['aW', 45, 29, 90], ['dN', 57, -5.6, 0], ['dIn', 57, -4.4, 180], ['cExit', 53.4, -25, -90], ['ramp2', 44, -25, -90]]) w.point(n, x, z, n === 'ramp2' ? null : Y, yaw);
    w.point('ringIn', 37.5, -34.5, null, 180);

    // ================= the ring =================
    street(6, -70, 42, -36, 'piedraHumeda'); const k2 = { k: 1.9, back: 1.8 };
    const long = (ax, az, bx, bz, f, n, live = []) => { const L = Math.hypot(bx - ax, bz - az) / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; (live.includes(i) ? breathe : coil)(ax + (bx - ax) * t, az + (bz - az) * t, f, L + 0.2, k2); } };
    long(6, -70, 42, -70, 0, 3, [1]); long(42, -70, 42, -36, -90, 3, [1]); long(35.4, -36, 6, -36, 180, 3, [0]); w.box(brick, [3.2, 9, 2], [40.9, 4.5, -35.4]); w.box(brick, [4.4, 6, 1.4], [37.5, 6.4, -35.4], 0, { nav: false }); w.box(brick, [1.2, 9, 2], [35.2, 4.5, -35.4]);
    coil(6, -63, 90, 13.5, k2); coil(6, -43, 90, 13.8, k2);
    side(16, -46, 32, -46, 0, [['h', 6], ['h', 5, 3], ['h', 5]]); side(32, -46, 32, -60, 90, [['h', 7], ['h', 7]]); side(32, -60, 16, -60, 180, [['h', 5], ['h', 6, 3], ['h', 5]]); side(16, -60, 16, -46, -90, [['h', 7, 3], ['h', 7]]); w.box('piedraHumeda', [8, 7, 6], [24, 3.5, -53]);
    { const T = coil(5.4, -53, 90, 7.4, { ...k2, live: true, back: 1.4, collide: false }); H.tail = { ...T, open: 0, size: [3.4, 9, 7], pos: [4.2, 4.5, -53] }; } w.zone('ringW', 6, -62, 16, -43);
    const hook = (x, z, rot, name) => { const L = local(x, z, rot); L.box('hierro', [0.12, 2.7, 0.12], 0, 1.35, 0); L.box('hierro', [0.09, 0.09, 0.8], 0, 2.6, 0.35, { collide: false }); L.box('piedra', [0.7, 0.25, 0.7], 0, 0.12, 0); const [hx, hz] = L.at(0, 0.7); w.point(name, hx, hz, 0); };
    hook(40.2, -67.6, -45, 'hookN'); hook(39.8, -44, -90, 'hookS'); w.lamp([12, 5, -53], { color: TEAL, intensity: 0.8, range: 12 }); w.lamp([24, 5.4, -40.6], { color: TEAL, intensity: 0.45, range: 9 }); w.lamp([24, 5.4, -65.4], { color: TEAL, intensity: 0.45, range: 9 }); wallLamp(32.05, -49, 90, 3.1, { intensity: 0.6 }); wallLamp(20.5, -45.9, 0, 3.1, { intensity: 0.6 });
    for (const [n, x, z] of [['nest', 11, -53], ['ringS', 24, -41], ['ringE', 37, -53], ['ringNE', 37, -65], ['ringN', 24, -65], ['ringNW', 11, -65], ['ringSW', 11, -41], ['tailDoor', 7.4, -53]]) w.point(n, x, z);

    // ================= the hoard =================
    const C = { x: -22, z: -53, R: 19.6 }; H.hoard = C; const pol = (deg, r) => [C.x + Math.cos(deg * RAD) * r, C.z + Math.sin(deg * RAD) * r], inward = a => -90 - a;
    w.ground('piedraHumeda', C.x - 21, C.z - 21, C.x + 21, C.z + 21); w.ground('piedraHumeda', -2, -56, 7, -50); for (const s of [-1, 1]) w.box('piedraHumeda', [8.4, 8, 1], [2.6, 4, -53 + s * 3.4]);
    const nC = 13; for (let i = 0; i < nC; i++) { const a = 12 + (i + 0.5) * 336 / nC, [x, z] = pol(a, C.R + 0.4); (i % 4 === 1 ? breathe : coil)(x, z, inward(a), 2 * Math.PI * (C.R + 1.2) * (336 / 360) / nC + 0.7, { k: 2.1, back: 1.4 }); }
    for (const s of [-1, 1]) w.box(brick, [1.6, 11, 2.2], [-2.4, 5.5, -53 + s * 3.9]); w.box(brick, [1.6, 3, 9.8], [-2.4, 9.6, -53], 0, { nav: false });
    // three heaps, and between them shelves by date, clockwise from the door
    for (const [i, a] of [[0, 62], [1, 180], [2, 290]]) { const [x, z] = pol(a, 14.4), h = w.add(U2.hoard({ r: 3.4, seed: 3 + i * 5 }), x, z, inward(a)); if (!i) H.heap = h; }
    const shelf = (a, title, fill, r = 17.4) => { const [x, z] = pol(a, r), L = local(x, z, inward(a)); for (const s of [-1, 1]) L.box('madera', [0.12, 2.6, 0.7], s * 1.6, 1.3, 0); for (const y of [0.4, 1.15, 1.9]) L.box('madera', [3.2, 0.07, 0.7], 0, y, 0, { collide: false }); L.block([3.3, 2.6, 0.75], 0, 1.3, 0); L.add(letrero(title, { w: Math.min(2.9, 0.5 + title.length * 0.18), h: 0.42, bg: '#e9e2cc', fg: '#1c2a24' }), 0, 0.33, 0, 2.55); fill(L); };
    const kinds = [['cantaro', { kind: 'cantaro' }], ['cantaro', { kind: 'botijo' }], ['caja', {}], ['cesta', {}], ['barril', {}], ['vela', { n: 3 }], ['cantaro', { kind: 'lebrillo' }]];
    [['ANTES', 24], ['206', 40], ['712', 84], ['1248', 100], ['1356', 118], ['1503', 136], ['1649', 154], ['1755', 206], ['1868', 224], ['1929', 242], ['1961', 260], ['1992', 318]].forEach(([t, a], i) => shelf(a, t, L => { let r = i * 7 + 3; for (const y of [0.44, 1.19, 1.94]) for (let j = 0; j < 4; j++) { r = (r * 31 + 11) % 97; const [kn, o] = kinds[(r + (i < 4 ? 0 : 2)) % (y > 1.8 ? 2 : 7)]; if (kn === 'barril' && y > 1) continue; const q = P[kn]({ ...o, seed: r }); q.userData = {}; q.scale.setScalar(kn === 'barril' ? 0.6 : 0.75); const g = G(); g.add(q); L.add(g, -1.2 + j * 0.8, 0, r * 4, y); } }));
    // the police have a shelf to themselves: hoods, lanterns, badges, whistles
    const capirote = () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.75, 14, 1), M.negro); m.position.y = 0.375; const n = letrero(String(100 + (seed = (seed * 7 + 5) % 899)), { w: 0.14, h: 0.09, bg: '#0a0a0c', fg: '#e8e8e0', frame: false }); n.position.set(0, 0.2, 0.09); const g = G(); g.add(m, n); return g; };
    shelf(336, 'SANTO OFICIO', L => { const cold = new THREE.MeshStandardMaterial({ color: 0xdfe9ff, emissive: 0x9fb8ff, emissiveIntensity: 0.9 }); for (let i = 0; i < 6; i++) L.add(capirote(), -1.3 + i * 0.52, 0, i * 9 - 20, 1.94); for (let i = 0; i < 6; i++) { const g = G(), a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), cold), b = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 4).rotateY(Math.PI / 4), M.hierro); a.position.y = 0.16; b.position.y = 0.38; g.add(a, b); L.add(g, -1.3 + i * 0.52, 0, i * 20, 1.19); } for (let i = 0; i < 22; i++) L.box(i % 2 ? 'plata' : 'bronce', [0.08, 0.1, 0.05], -1.4 + i * 0.133, 0.49, 0.15 * (i % 3 - 1), { collide: false }); L.lamp(0, 2.2, 1, { color: 0xbcd0ff, intensity: 0.5, range: 5 }); });
    H.restos = (() => { const g = G(), c = capirote(); c.rotation.z = 1.4; c.position.y = 0.17; const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.3), M.almagra); b.position.set(0.7, 0.03, 0.3); b.rotation.y = 0.5; g.add(c, b); const q = G(); q.name = 'restos'; q.userData.dynamic = true; q.add(g); const o = G(); o.add(q); return w.add(o, 0.3, 14.6, 20).dyn('restos'); })(); H.restos.visible = false;
    // plinths for what the player will look at
    const plinth = (name, a, r, part, y = 0.9, s = 1) => { const [x, z] = pol(a, r), L = local(x, z, inward(a)); L.box('marmol', [0.7, y, 0.7], 0, y / 2, 0); part.userData = {}; part.scale.setScalar(s); const g = G(); g.add(part); L.add(g, 0, 0, 0, y); w.lamp([x, y + 1.6, z], { intensity: 0.4, range: 4 }); w.point(name, x, z, y + 0.3); };
    { const g = G(); let y = 0; for (const r of [0.34, 0.27, 0.2, 0.13]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M.oro); y += r; m.position.y = y; y += r + 0.03; g.add(m); } plinth('xBolas', 118, 14.6, g, 0.7); }
    { const g = G(), b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.2), M.maderaClara), l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.22), M.almagra), t = letrero('BRAVO, E.', { w: 0.2, h: 0.09, bg: '#fffbe8', fg: '#a02020', frame: false }); b.position.y = 0.08; l.position.y = 0.18; t.position.set(0, 0.085, 0.07); g.add(b, l, t); plinth('xCaja', 348, 13.2, g, 1.0, 1.6); }
    plinth('xLlaves', 354.5, 15.4, (() => { const g = G(), k = P.llavero({ n: 4 }); k.userData = {}; k.position.y = 0.5; g.add(k); return g; })(), 1.0);
    { const g = G(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 14), M.vidrio); m.position.y = 0.17; g.add(m); plinth('xNino', 326, 14.2, g, 1.0); }
    { const g = G(), m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.05), M.negro), t = letrero('SIN REBOBINAR\n1987', { w: 0.26, h: 0.13, bg: '#f2e21a', fg: '#111', font: 'Arial', frame: false }); m.position.y = 0.1; t.position.set(0, 0.1, -0.015); g.add(m, t); plinth('xCinta', 268, 14.4, g, 1.0, 1.6); }
    { const g = G(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.24, 12), M.hoja), n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.04, 0.12, 10), M.hoja), v = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.13, 12), M.vidrio); m.position.y = 0.12; n.position.y = 0.29; v.position.set(0.18, 0.065, 0); g.add(m, n, v); plinth('xSidra', 24, 13, g, 0.95, 1.5); }
    { const [x, z] = pol(306, 16.6), L = local(x, z, inward(306)); L.box('madera', [2.6, 0.45, 0.5], 0, 0.22, 0); L.add(letrero('HOY · dos, extraviaos', { w: 1.8, h: 0.3, bg: '#e9e2cc', fg: '#1c2a24' }), 0, 0.26, 0, 0.24); L.point('fam1', -0.6, 0.55); L.point('fam2', 0.6, 0.55); }
    // the ice, the size of a chapel; its body lies round it
    H.ice = ice(w, C.x, C.z); w.blocker([7, 9, 8.6], [C.x, 4.5, C.z]); for (const [dx, y, dz, k, c] of [[5.2, 4.4, 3, 1.3, 0x8ff0e8], [-5, 4, -3, 1.2, TEAL], [0, 5, 8.8, 0.8, TEAL], [0, 5, -8.8, 0.8, TEAL]]) w.lamp([C.x + dx, y, C.z + dz], { color: c, intensity: k, range: 14 });
    for (let i = 0; i < 16; i++) { const [x, z] = pol(i * 22.5, 7.9); w.blocker([3.3, 3, 2.2], [x, 1.5, z], 90 - i * 22.5); }
    H.fan = sail(w, C.x + 5.4, C.z - 10.2);
    w.point('umbral', 1.5, -53, null, -90); w.point('hoardIn', -4.6, -53, null, -90); w.point('ask', -8.2, -53, null, -90); w.point('madAsk', -7.2, -55, null, -80); w.point('head', C.x + 9.8, C.z, null, 90); w.zone('hoard', C.x - 20, C.z - 20, C.x + 20, C.z + 20); w.point('camHoard', -5.6, -49.8, 2.3); w.point('camWide', -5.4, -46.4, 6.2);

    // ================= vault, extras =================
    vault(w, -52, -78, 74, 80, { y: 23, seed: 12, grates: 8 });
    for (const [x, z, y] of [[0, 64, 20], [-41, 5, 20], [19, 5, 20], [24, -41, 20], [-22, -40, 21], [-33, -60, 21]]) w.shaft([x, y, z]);
    w.pickup('tile', -44.4, 8.4, null, { codex: 'tile_toldos', n: 1 }); w.pickup('tile', ...pol(180, 10.4), null, { codex: 'tile_yamur', n: 2 });
    for (const [x, z] of [[-8.4, 72.4], [8.2, 60.4], [3.6, 16], [-44.4, -22.4], [12.2, 8.4], [40.6, -38], [8, -68.6], pol(108, 13.4), pol(250, 14)]) w.pickup('duende', x, z);
    w.pickup('duende', 53.5, 18, Y); for (const [x, z] of [[-3.6, 60], [3.8, 41], [-3.7, 13]]) w.pickup('orange', x, z);
    w.point('start', 0.6, 71.5, null, 180); w.point('camStart', 3.6, 73, 1.9);
  },
};

/** The block of ice: rough, with a pitched top like a chapel's, and things caught in it. */
function ice(w, x, z) {
  const g = new THREE.BoxGeometry(7, 7.4, 8.6, 9, 9, 11), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const top = v.y > 3.6, k = Math.max(0, v.y / 3.7); if (top) v.y += 2.6 * (1 - Math.abs(v.x) / 3.5); const n = Math.sin(v.x * 2.3 + v.z * 1.7) * Math.cos(v.y * 1.9 + v.z) * 0.22 + Math.sin(v.y * 5 + v.x * 4) * 0.06; v.x *= 1 - 0.09 * k + n * 0.14; v.z *= 1 - 0.07 * k - n * 0.1; p.setXYZ(i, v.x, v.y, v.z); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x9fe0e2, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.74, emissive: 0x0d4a50, emissiveIntensity: 0.85, clearcoat: 1, clearcoatRoughness: 0.2 }); mat.name = 'hielo';
  const part = new THREE.Group(), m = new THREE.Mesh(flat, mat); m.position.y = 3.7; m.name = 'hielo'; m.userData.dynamic = true; part.add(m); w.add(part, x, z);
  for (const [q, dx, dy, dz, r] of [['barril', 1.9, 1.4, 2.6, 40], ['silla', 1.9, 3.2, 0.6, 70], ['campana', 1.4, 4.0, -1.8, 20], ['caja', 2.3, 2.4, -0.8, 10]]) { const o = w.P[q]({ seed: 3 }); o.userData = {}; o.rotation.z = 0.5; const G = new THREE.Group(); G.add(o); w.add(G, x + dx, z + dz, r, dy); }
  return m;
}
/** Its paipái: a galleon's sail on a stump of mast, that it rocks with the end of its tail. */
function sail(w, x, z) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#cdbf9c'; q.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) { q.fillStyle = i % 2 ? 'rgba(90,70,40,.13)' : 'rgba(255,250,230,.12)'; q.fillRect(i * 57, 0, 57, 512); } q.fillStyle = 'rgba(130,40,30,.75)'; q.fillRect(226, 90, 60, 330); q.fillRect(106, 200, 300, 60); q.fillStyle = 'rgba(80,60,40,.5)'; q.fillRect(330, 330, 90, 80); q.fillRect(70, 60, 60, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(6, 5.4, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 3, v = p.getY(i) / 2.7; p.setXYZ(i, p.getX(i) * (0.72 + 0.28 * (v * 0.5 + 0.5)), p.getY(i) - 0.5 * u * u, 0.7 * (1 - u * u) * (1 - v * v)); } g.computeVertexNormals();
  const piv = new THREE.Group(); piv.name = 'paipai'; piv.userData.dynamic = true; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); m.position.y = 4.6; const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 7.6, 10), w.M.madera); mast.position.y = 3.8; const y1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.4, 8).rotateZ(Math.PI / 2), w.M.madera); y1.position.y = 6.9; piv.add(m, mast, y1);
  const part = new THREE.Group(); part.add(piv); return w.add(part, x, z, 60).dyn('paipai');
}
