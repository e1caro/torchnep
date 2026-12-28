// Textures ready for a phone's graphics card (ASTC: 16 bytes for 4 x 4 or 6 x 6 points). They take a quarter to a ninth of the memory, there is nothing to decode, and
// their smaller sizes come made. tools/astc makes them from the WebP pictures; where the card cannot read them, or one is missing, the picture is read as always. ?astc=0 turns it off.
import * as THREE from 'three';
import LISTA from './astc_lista.js';
import { params, isTouch } from './core.js';

let can = false;
/** Asked once, when there is a renderer. A computer keeps its pictures: these are the sizes of a phone. */
export const puedeAstc = R => can = isTouch && params.get('astc') !== '0' && R.extensions.has('WEBGL_compressed_texture_astc');
const FORMAT = { 4: THREE.RGBA_ASTC_4x4_Format, 5: THREE.RGBA_ASTC_5x5_Format, 6: THREE.RGBA_ASTC_6x6_Format, 8: THREE.RGBA_ASTC_8x8_Format }, name = f => f.replace('/s/', '/');
/** Whether assets/FILE.webp has its twin for the card. */
export const hayAstc = f => can && !!LISTA[name(f)];
/** A number for the code that paints a picture: it changes when the code does, and then the baked one is not used. */
export const huella = (...f) => { let h = 0x811c9dc5; for (const s of f) { const t = String(s); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); if (c !== 13) h = Math.imul(h ^ c, 0x01000193); } } return (h >>> 0).toString(36); };
/** What the game would paint, baked (tools/astc/pintado.mjs): the textures named, all of them or null. L: [name, points, colour] each. */
export async function pintados(key, ...L) {
  if (!can || globalThis.__pinta || !L.every(([n]) => LISTA['pintado/' + n])) return null; const old = L.find(([n]) => LISTA['pintado/' + n].k !== key); if (old) { console.log(`astc: ${old[0]} is painted here, its code has changed since it was baked`); return null; }
  const T = await Promise.all(L.map(([n, size, srgb]) => astc('pintado/' + n, size, srgb))); if (T.every(Boolean)) return Object.assign(T, { metal: L.some(([n]) => LISTA['pintado/' + n].m) }); for (const t of T) t?.dispose(); return null;
}
// The same for what is asked for at once, in the middle of building: fetched with the walls (trae) and kept until somebody takes it (toma).
const LISTOS = new Map();
export const trae = async low => can && !globalThis.__pinta && Promise.all(Object.keys(LISTA).filter(n => n.startsWith('pintado/_')).map(async n => { const e = LISTA[n], t = await astc(n, low ? e.w >> e.top : e.w, !!e.s); if (t) LISTOS.set(n, t); }));
export function toma(key, ...L) { const N = L.map(n => 'pintado/_' + n); if (!N.every(n => LISTOS.has(n))) return null; const T = N.map(n => LISTOS.get(n)); for (const n of N) LISTOS.delete(n); if (N.every(n => LISTA[n].k === key)) return T; console.log(`astc: ${L[0]} is painted here, its code has changed since it was baked`); for (const t of T) t.dispose(); return null; }
/** For the baker: a picture as it has just been painted. px: the canvas, or its bytes with the first row at v = 0. */
export function apunta(n, key, px, w, h, o = {}) { globalThis.__pinta?.(n, key, px, w, h, o); }
/** That texture at no more than `size` points, or null if it cannot be had. */
export async function astc(file, size, srgb = false) {
  const e = hayAstc(file) && LISTA[name(file)]; if (!e || !!e.s !== !!srgb) return null;
  const at = `../assets/astc/${name(file).replaceAll('/', '_')}`, get = async x => { const r = await fetch(new URL(`${at}${x}.astc`, import.meta.url)); if (!r.ok) throw new Error(`${file}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
  try {
    const skip = Math.max(0, Math.round(Math.log2(e.w / size))), n = Math.floor(Math.log2(Math.max(e.w, e.h))) + 1, [big, rest] = await Promise.all([skip < e.top ? get('_g') : null, get('')]), M = []; let p = 0, q = 0;
    for (let i = 0; i < n; i++) { const width = Math.max(1, e.w >> i), height = Math.max(1, e.h >> i), by = Math.ceil(width / e.b) * Math.ceil(height / e.b) * 16, top = i < e.top, from = top ? p : q; if (top) p += by; else q += by; if (i >= skip) M.push({ width, height, data: (top ? big : rest).subarray(from, from + by) }); }
    if (q !== rest.length || (big && p !== big.length)) throw new Error(`${file}: not the size it should have`);
    const t = new THREE.CompressedTexture(M, M[0].width, M[0].height, FORMAT[e.b], THREE.UnsignedByteType); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    t.onUpdate = () => { t.onUpdate = null; t.mipmaps = []; }; return t;      // on the card now: let the copy in memory go
  } catch (x) { console.warn('astc: the picture instead,', String(x.message ?? x)); return null; }
}
