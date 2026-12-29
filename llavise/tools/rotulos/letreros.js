// The printed things of the game, flat: the Office's sheets, the shop boards, the goods' labels. ?s= scale
import * as THREE from 'three';
import { params, setQuality } from '../../js/core.js';
setQuality(params.get('q') ?? 'high'); const C = [], T = []; globalThis.__dice = c => { if (!C.includes(c)) C.push(c); };
const M = new Proxy({}, { get: (t, k) => k === 'piezas' ? undefined : typeof k === 'string' ? t[k] ??= new THREE.MeshStandardMaterial({ name: k }) : undefined, has: () => true });
const t0 = performance.now(), n = async (k, f) => { const t = performance.now(); try { await f(); } catch (e) { console.log(k, e.message); } T.push([k, Math.round(performance.now() - t)]); };
await n('kit', async () => (await import('../../js/kit.js')).makeKit({ }));
await n('monu2', async () => (await import('../../js/monu2.js')).makeMonu2(M)); const U2 = (await import('../../js/monu2.js')).makeMonu2(M);
await n('edictos', () => { for (const s of [1, 2, 3, 4]) U2.wanted({ stage: s }); });
for (const k of ['frontDesk', 'badgeSign', 'patrolChair', 'furgon', 'buzon', 'cordon']) await n(k, () => U2[k]?.({}));
const P = (await import('../../js/props.js')).makeProps(M); await n('goods', () => { P.puesto({ kind: 'llaves' }); }); await n('placa', () => { P.placa({ text: 'Callejón del Agua' }); P.placa({ text: 'Plaza de Doña Elvira', style: 'azulejo' }); }); await n('tapa', () => P.tapaNo8do());
document.body.style.cssText = 'margin:0;background:#555'; const w = +(params.get('w') ?? 420); for (const c of C) { const d = document.createElement('canvas'), k = Math.min(w / c.width, 1), z = c.width / c.height > 4 ? 2 : c.width >= 2048 && c.height >= 2048 ? 3 : 1; d.width = c.width * k * z; d.height = c.height * k * z; d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); d.style.cssText = 'margin:4px;vertical-align:top'; document.body.append(d); }
window.tiempos = [...T, ['all', Math.round(performance.now() - t0)]]; document.title = 'listo';
