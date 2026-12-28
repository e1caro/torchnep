// The mouth of the Callejon de la Inquisicion and the small door of the castle in it: one place, seen in chapter 7 (Espe opens the door and is
// taken in by it) and in chapter 8 (she leaves by it). Both districts build it with this, each in its own frame, so they cannot disagree.
// Local metres: the castle's wall is on the east (x -3), the Callejon goes on north under the arch at (-10.2, -61), Calle Castilla is south and west.
import { houseRow } from './lib.js';

export const CASTLE_H = 15;
/** id, door: the postigo's id and options. shut: something black behind the door (nothing is built inside). north: how far the castle's wall follows the Callejon. turn: its corner over Calle Castilla. */
export function callejon(w, { id = 'postigo', door = {}, shut = true, north = 39, turn = true, seed = 341 } = {}) {
  const { K, U, P, M } = w, U2 = w.eng.U2, CH = CASTLE_H, put = (mat, size, pos, rot = 0, o = {}) => w.box(mat, size, pos, rot, { collide: false, ...o });
  w.ground('adoquin', -14.2, -60.8, -2.4, -47.2, 0.002); w.ground('losa', -2.4, -53.2, 1.8, -50.8, 0.004); put('losa', [10, 0.03, 1.2], [-8, 0.006, -52]);
  // the castle: its wall along the Callejon, a bay with the door, the turn over the houses of Calle Castilla
  w.add(U.cityWall({ len: north, h: CH, towers: north > 20 ? 1 : 0 }), -1.9, -56 - north / 2, -90); w.add(U.cityWall({ len: 2.6, h: CH, towers: 0 }), -1.9, -46.7, -90); if (turn) w.add(U.cityWall({ len: 12, h: CH, towers: 0 }), 3.2, -45.9, 0);
  const h = w.door(id, U.gate({ kind: 'postigo', opening: 1.7 }), -2.1, -52, -90, door);
  w.box('albero', [2.2, CH - 6.2, 8.1], [-1.9, 5.1 + (CH - 6.2) / 2, -52], 0, { nav: false }); for (let y = 6.2; y < CH - 1.6; y += 0.95) put('barro', [2.24, 0.035, 8.1], [-1.9, y, -52]); for (let i = 0; i < 7; i++) put('albero', [0.5, 0.75, 0.6], [-2.6, CH - 0.75, -55.4 + i * 1.12]);
  if (shut) put('negro', [0.1, 4, 3], [1.6, 2, -52]);
  w.box('piedraHumeda', [3, 4.4, 0.3], [0.2, 2.2, -50.6]); w.box('piedraHumeda', [3, 4.4, 0.3], [0.2, 2.2, -53.4]); put('piedraHumeda', [3, 0.3, 3], [0.2, 4.3, -52]);
  if (U2?.banner) for (const z of [-48.8, -55.2]) w.add(U2.banner({ h: 4 }), -3.75, z, -90);
  put('ladrillo', [1.2, 0.9, 0.05], [-3.07, 3.9, -52], -90); put('azulejoB', [1, 0.7, 0.05], [-3.09, 3.9, -52], -90);
  // the houses round it, and the arch where the Callejon narrows
  const row = (ax, az, bx, bz, f, o) => houseRow(w, ax, az, bx, bz, f, { each: 5.8, lantern: false, floors: 2, style: 'triana', ...o });
  row(-14, -51.3, -14, -60.5, 90, { depth: 4.5, lit: 0.2, each: 4.6, seed }); w.box('cal', [2.2, 6, 0.4], [-12.9, 3, -60.6]); row(-8.6, -60.4, -3.2, -60.4, 0, { depth: 4, lit: 0.12, seed: seed + 1 });
  w.add(K.wall({ w: 7.4, h: 6, t: 0.4, mat: 'cal', zocalo: 'almagra', coping: 'teja' }), -6.5, -47.4, 0);
  w.add(K.arquillo({ span: 3.1, h: 3.5, depth: 1, seed: 8, lit: false }), -10.2, -61, 0); w.sign('Callejón de la Inquisición', -13.93, 2.9, -56, 90, { w: 1.1, h: 0.4 });
  w.add(P.farol({ kind: 'post' }), -12.8, -52.6, 0);
  return h;
}
