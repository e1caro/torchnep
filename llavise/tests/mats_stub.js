// Flat stand-ins for js/mats.js, with the same names, so models can be looked at before the real materials exist.
import * as THREE from 'three';
const C = { cal: 0xefe7d6, albero: 0xd9a23f, almagra: 0x8c2f22, ladrillo: 0xa8623f, piedra: 0xc9b48c, piedraHumeda: 0x55604f, adoquin: 0x6f6a66, losa: 0xb9ab95, barro: 0xb5553a, tierra: 0xcf9d4a,
  azulejoA: 0x1f4fa3, azulejoB: 0x1f7a5a, azulejoC: 0xdfe6f2, yeso: 0xe9dfc8, teja: 0xb0563a, madera: 0x3b2618, maderaClara: 0x9a6f43, hierro: 0x1a1a1e, bronce: 0x8a6a3a, oro: 0xd4a73a, plata: 0xb9bcc4,
  marmol: 0xe8e4dc, toldo: 0xe3c98a, tela: 0x8c2f22, hoja: 0x1f4d2b, tronco: 0x4a3a2a, naranja: 0xf08a1c, flor: 0xc2283a, vidrio: 0xffc477, llama: 0xffd08a, cuerda: 0x9a8a6a, ceramica: 0xf2efe6, negro: 0x111114 };
export function makeMaterials() {
  const M = {};
  for (const k in C) M[k] = new THREE.MeshStandardMaterial({ color: C[k], roughness: /hierro|bronce|oro|plata/.test(k) ? 0.45 : 0.85, metalness: /hierro|bronce|oro|plata/.test(k) ? 0.9 : 0, name: k });
  M.vidrio.emissive = new THREE.Color(0xffb45e); M.vidrio.emissiveIntensity = 3;
  M.llama.emissive = new THREE.Color(0xffc06a); M.llama.emissiveIntensity = 6;
  M.hoja.side = THREE.DoubleSide; M.toldo.side = THREE.DoubleSide; M.tela.side = THREE.DoubleSide;
  return new Proxy(M, { get: (o, k) => o[k] ?? (typeof k === 'string' && k !== 'then' ? (console.warn('unknown material', k), o.cal) : undefined) });
}
