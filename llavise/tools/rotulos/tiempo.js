// How long a sign takes at the size a phone paints it: ?q=low
import { escribe } from '../../js/rotulo.js';
import { params, setQuality } from '../../js/core.js';
setQuality(params.get('q') ?? 'low'); const T = {}, c = document.createElement('canvas'); c.width = 480; c.height = 96; document.body.append(c); const g = c.getContext('2d');
for (const [m, o] of [['romana', { gasto: 'madera', sombra: { x: 6, y: 6, col: '#000' } }], ['bodega', { gasto: 'madera', sombra: { x: 6, y: 6, col: '#000' } }], ['brocha', { gasto: 'cal' }], ['ligada', { oro: true }], ['pluma', {}], ['gotica', { mayus: '#a00' }], ['tiza', { gasto: 'tiza' }]]) { const t = performance.now(); escribe(g, 'Primera vez', 240, 70, 50, { mano: m, col: '#eee', max: 440, ...o }); const t1 = performance.now(); for (let i = 0; i < 20; i++) escribe(g, ['Ultramarinos', 'Cerrajería', 'Confitería Nº', 'Altramuces'][i % 4] + i, 240, 70, 50, { mano: m, col: '#eee', max: 440, ...o }); g.getImageData(0, 0, 1, 1); T[m] = [+(t1 - t).toFixed(1), +((performance.now() - t1) / 20).toFixed(2)]; }
window.tiempos = T; document.title = 'listo';
