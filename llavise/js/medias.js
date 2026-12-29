// The faces' expressions and what hair and hats do with them (morph targets) go to the card as half floats: half the memory, and a delta of a few centimetres is still kept to a hundredth of a millimetre.
// three.js makes that picture itself, with whole floats, and keeps its own copy for ever: here it is halved as it is sent, and then let go of. ?medias=0: as three has it (tests). The new heads (js/rostro.js) bring theirs halved.
import * as THREE from 'three';
import { params } from './core.js';

/** A Float32Array as half floats. Most of it is nothing at all: those are passed over. */
export function halves(a) {
  const o = new Uint16Array(a.length), I = new Int32Array(a.buffer, a.byteOffset, a.length);
  for (let i = 0; i < I.length; i++) { const x = I[i]; if (x === 0) continue; const s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112, m = x & 0x7fffff;
    o[i] = e >= 31 ? s | 0x7bff : e > 0 ? s | (e << 10) + (m + 0x1000 >> 13) : e < -10 ? s : s | (m | 0x800000) + (1 << 13 - e) >> 14 - e; }      // too large, plain, nothing, very small
  return o;
}
if (params.get('medias') !== '0') Object.defineProperty(THREE.DataArrayTexture.prototype, 'needsUpdate', { configurable: true, set(v) {
  if (v !== true) return; const im = this.image, a = im?.data; this.version++; if (this.type !== THREE.FloatType || this.format !== THREE.RGBAFormat || !(a instanceof Float32Array) || this.isRenderTargetTexture) return;
  this.type = THREE.HalfFloatType; let h = null; Object.defineProperty(im, 'data', { configurable: true, get: () => h ??= halves(a), set(x) { Object.defineProperty(im, 'data', { value: x, writable: true, configurable: true }); } });      // read when it is sent: only by then has three.js filled it
  const was = this.onUpdate; this.onUpdate = t => { im.data = null; this.onUpdate = was; was?.(t); };
} });
