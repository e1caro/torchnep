// The sheet of samples: one band for each hand.
import { escribe, rotula, mide } from '../../js/rotulo.js';
import { params, setQuality } from '../../js/core.js';
setQuality(params.get('q') ?? 'high'); const S = +(params.get('s') ?? 1), W = 1600, B = [
  ['romana', '#1f3a2c', '#ecd9a4', ['ULTRAMARINOS FINOS', 'JABÓN Y PIÑÓN · 1928'], { gasto: 'madera', sombra: { x: 6, y: 6, col: '#0b140f' } }],
  ['bodega', '#7a2119', '#f1dfb2', ['VINOS Y AGUARDIENTES', 'ESPUMOSOS · Nº 37 ¿QUÉ?'], { gasto: 'madera', sombra: { x: 7, y: 5, col: '#2a0b08' } }],
  ['brocha', '#e9dfc6', '#8c2a1e', ['Pescaíto frito de hoy', 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'], { gasto: 'cal' }],
  ['brocha', '#e9dfc6', '#1f3a5f', ['abcdefghijklmnñopqrstuvwxyz', 'Caña 1,50 € ½ «ración» ¡Olé! 0123456789'], {}],
  ['palo', '#e8e4d6', '#17161a', ['SANTO OFICIO · NO PASAR', '0123456789 Abcdefg'], { gasto: 'papel' }],
  ['tiza', '#222826', '#f2efe4', ['Espinacas con garbanzos', 'SOLOMILLO AL WHISKY 4 €'], { gasto: 'tiza', k: 1 }],
  ['ligada', '#120d0c', '#e8c069', ['La Campanilla', 'Yemas y Torrijas, Milhojas y Roscón'], { oro: true }],
  ['ligada', '#20514a', '#f4e6c0', ['Calentitos La Rueda', 'abcdefghijklmnñopqrstuvwxyz'], { sombra: { x: 5, y: 5, col: '#0a221e' } }],
  ['ligada', '#20514a', '#f4e6c0', ['ABCDEFGHI JKLMNOP', 'QRSTUVWXYZ Ñáéíóú 1234567890'], {}],
  ['pluma', '#efe6cd', '#22315e', ['Fr. Lucero, Inquisidor General', 'Vuelvo en diez minutos. ¿De quién es la llave?'], {}],
  ['bastarda', '#e0d2a8', '#2a1d14', ['Mujer joven, morena, pelo corto. Chaqueta', 'amarilla de faena. abcdefghijklmnñopqrstuvwxyz'], { gasto: 'papel' }],
  ['gotica', '#d9c898', '#1c1410', ['Se busca Cerrajera por Abrir', 'abcdefghijklmnñopqrstuvwxyz'], { mayus: '#a3221a', gasto: 'papel', k: 0.6 }],
  ['gotica', '#d9c898', '#1c1410', ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ'], { mayus: '#a3221a', gasto: 'papel', k: 0.6 }],
  ['plantilla', '#c29a68', '#2a1c12', ['TRIGO DEL POSITO 40 KG', 'FRÁGIL · CÁDIZ · 0123456789'], { gasto: 'sello' }],
], uno = params.get('m'), L = uno ? B.filter(b => b[0] === uno) : B, h = 190, c = document.createElement('canvas'); c.width = W * S; c.height = L.length * h * S; document.body.append(c); const g = c.getContext('2d'); g.scale(S, S); const T = [];
L.forEach(([m, bg, col, tx, o], i) => { g.fillStyle = bg; g.fillRect(0, i * h, W, h); tx.forEach((t, j) => { const t0 = performance.now(); escribe(g, t, 24, i * h + (j ? 164 : 84), j ? 44 : 62, { mano: m, col, al: 'izq', max: W - 48, ...o }); T.push([m, +(performance.now() - t0).toFixed(1)]); }); });
window.tiempos = T; document.title = 'listo';
