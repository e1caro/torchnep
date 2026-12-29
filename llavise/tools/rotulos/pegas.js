// The stickers, on the yellow of her jacket.
import { pegatina } from '../../js/pegatinas.js';
import { params, setQuality } from '../../js/core.js';
setQuality(params.get('q') ?? 'high'); const S = +(params.get('s') ?? 2.4), c = document.createElement('canvas'); c.width = 256 * 4 * S; c.height = 256 * S; document.body.append(c); const g = c.getContext('2d'); g.scale(S, S); g.fillStyle = '#b98a1c'; g.fillRect(0, 0, 1024, 256); const T = [];
['placa', 'aro', 'alas', 'taller'].forEach((k, i) => { const t = performance.now(); g.save(); g.translate(i * 256, 0); pegatina(g, k, { borde: k === 'taller' ? 0 : 7 }); g.restore(); T.push([k, +(performance.now() - t).toFixed(1)]); }); window.tiempos = T; document.title = 'listo';
