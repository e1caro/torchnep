// Where each shop and tavern stands: which district, on which stretch of its real street fronts, who keeps it and what they sell.
// at: the middle of its front; yaw: where the front looks (degrees); w: how much of the street it takes.
import { sanEligio } from '../districts/sanEligio.js';

export const TABERNA = ['solomillo', 'espinacas', 'pringa', 'mantecaito'];
export const SITIOS = {
  sanEligio: {
    dist: 'sierpes', at: [6.55, 155], yaw: 180, w: 13, nombre: 'Patio San Eligio', sub: 'Siéntate donde quieras, que las mesas son los escalones', carta: TABERNA, modelos: [...TABERNA, 'jamon'],
    build: (w, L) => sanEligio(w, L, { platos: TABERNA }), come: true, pedir: 'Pedir en la barra', sentarse: 'Sentarte a comer',
    dueno: { id: 'eulogio', kind: 'folk', name: 'Eulogio', seed: 1, sex: 'm' }, gente: [[21, 'f'], [34, 'm'], [58, 'f'], [77, 'm']],
    hola: ['¡Pasa, hija, que se enfría lo que no está hecho!', 'Siéntate donde quepas. ¿Qué va a ser?', '¿Cerrajera? Pues estás en tu casa: el patrón es San Eligio.', 'Hoy no hay menú. Hay hambre, y luego está la pizarra.'],
    otra: ['¿Otra cosita, reina?', '¿Te pongo algo más, o te pongo una almohá?', '¿Y de postre?'], sin: 'Con eso te llega pa olerlo, mi arma. Oler es gratis.', adios: ['Vete con Dios, y mira por dónde pisas.', 'La cuenta está en la barra. Con tiza, como la vida.'],
  },
};
