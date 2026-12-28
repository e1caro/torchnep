// Where each shop and tavern stands: which district, on which stretch of its real street fronts, who keeps it and what they sell.
// at: the middle of its front; yaw: where the front looks (degrees); w: how much of the street it takes.
import { sanEligio } from '../districts/sanEligio.js';
import { confiteria } from './sitios/confiteria.js';
import { adobo } from './sitios/adobo.js';
import { pena } from './sitios/pena.js';

/** What there is to say at the bar of a club: the matter of the double six, once for each turn it takes. */
const charla = k => async (g, T, S) => {
  const F = S.eng.game.state.flags, st = S.st, v = st.derbi ??= {}, d = F.derbi ?? 0; if (S.eng.fast || (v[k] === d && !(k === 'verde' && d === 0))) return; S.puebla(T, true); await S.habla(g, k); const n = F.derbi ?? 0; v[k] = n === d ? d : n; if (n === d) return S.eng.game.save();
  const G = S.eng.game; if (n === 3 || n === 4) { S.talega.mete(n === 3 ? 'bufanda_v' : 'bufanda_r'); G.give('duende', 3, false, n === 3 ? 'La bufanda de la Balompédica (+3 de duende)' : 'La bufanda del Nervión Viejo (+3 de duende)'); }
  if (n === 5) { S.talega.mete('bufanda_v'); S.talega.mete('bufanda_r'); G.give('duende', 3, false, 'Las dos bufandas (+3 de duende)'); } if (n > 2) { g.codex('seis_doble'); for (const q of S.aqui) if (q.k.startsWith('pena')) q.info.derbi?.(q, S); } G.save();
};

export const TABERNA = ['solomillo', 'espinacas', 'pringa', 'mantecaito', 'serranito', 'salmorejo', 'adobo', 'ensaladilla', 'tortillitas', 'torrijas'];
export const SITIOS = {
  sanEligio: {
    dist: 'sierpes', at: [6.55, 155], yaw: 180, w: 13, nombre: 'Patio San Eligio', sub: 'Siéntate donde quieras, que las mesas son los escalones', carta: [...TABERNA, 'cana', 'manzanilla'], modelos: ['jamon'], codex: 'patio_san_eligio',
    build: (w, L) => sanEligio(w, L, { platos: TABERNA }), come: true, pedir: 'Pedir en la barra', sentarse: 'Sentarte a comer',
    dueno: { id: 'eulogio', kind: 'folk', name: 'Eulogio', seed: 1, sex: 'm' }, gente: [[21, 'f'], [34, 'm'], [58, 'f'], [77, 'm']],
    hola: ['¡Pasa, hija, que se enfría lo que no está hecho!', 'Siéntate donde quepas. ¿Qué va a ser?', '¿Cerrajera? Pues estás en tu casa: el patrón es San Eligio.', 'Hoy no hay menú. Hay hambre, y luego está la pizarra.'],
    otra: ['¿Otra cosita, reina?', '¿Te pongo algo más, o te pongo una almohá?', '¿Y de postre?'], sin: 'Con eso te llega pa olerlo, mi arma. Oler es gratis.', adios: ['Vete con Dios, y mira por dónde pisas.', 'La cuenta está en la barra. Con tiza, como la vida.'],
  },
  // the head of the real street is where the serpent has shut it, so the house has moved to the other mouth, with its tables out on the square
  campanilla: {
    dist: 'sierpes', at: [16, 149.06], yaw: -90, w: 11.84, nombre: 'La Campanilla', sub: 'Confitería. Mirar engorda poquito', carta: ['milhoja', 'torrijas', 'roscon', 'cafe'], vende: ['yemas', 'caramelo', 'pestinos'], codex: 'la_campanilla',
    build: confiteria, come: true, pedir: 'Pedir en el mostrador', sentarse: 'Sentarte en la terraza',
    dueno: { id: 'dulcenombre', kind: 'folk', name: 'Dulcenombre', seed: 8, sex: 'f' }, gente: [[12, 'f'], [15, 'm'], [44, 'f']],
    hola: ['Buenas tardes. Aquí siempre son buenas, y siempre son tardes.', 'Dime, hija. Y no me toques el cristal, que se queda el deo.', 'Nos mudamos cuando la calle se enroscó. El horno vino andando.'], otra: ['¿Otra? No se lo digo a nadie.', '¿Te pongo una docena pa la casa?'], sin: 'Con eso te llega pa un caramelo, y chico.', adios: ['Con Dios, hija. Y sacúdete el azúcar.', 'Vuelve el jueves, que hay de crema.'], toma: ['Te lo envuelvo con su lazo.', 'Ponlo derecho, que se queja.'],
  },
  // the smell is on the pavement before the bar is in sight
  adobo: {
    dist: 'sierpes', at: [-12.1, 126], yaw: -96.2, w: 6.91, nombre: 'Cerrito Blanco', sub: 'Adobo y pescaíto. Se come de pie', carta: ['adobo', 'boquerones', 'cana'], codex: 'cerrito_blanco',
    build: adobo, come: true, pedir: 'Pedir en el mostrador', dueno: { id: 'melchor', kind: 'folk', name: 'Melchor', seed: 15, sex: 'm' }, gente: [[52, 'm'], [33, 'f'], [61, 'm']],
    hola: ['¿Qué te ha traío, la nariz? Pues ya sabes lo que quieres.', 'Aquí no hay sillas. El que se sienta, piensa, y el adobo se enfría.', 'Dime, que la freiduría no duerme. Yo tampoco, pero eso es otra cosa.'], otra: ['¿Otro papelón?', '¿Repetimos? Repetimos.'], sin: 'Con eso te doy el papel. El de envolver.', adios: ['Vete con Dios. El olor te lo llevas puesto, eso va de regalo.', 'Mañana vas a oler a mí. No te laves, que da suerte.'],
  },
  pena_v: {
    dist: 'sierpes', at: [-19.61, 135.79], yaw: 78.8, w: 6.59, giro: 4, nombre: 'Peña Manque Llueva', sub: 'Verde, blanca y con goteras', carta: ['cana', 'altramuces'], vende: ['bufanda_v'], codex: 'las_dos_penas',
    build: pena('verde'), charla: charla('verde'), pedir: 'Hablar con Curro', sentarse: 'Sentarte', dueno: { id: 'curro', kind: 'folk', name: 'Curro', seed: 13, sex: 'm' }, gente: [[41, 'm'], [17, 'm'], [29, 'f'], [36, 'f']],
    hola: ['Este año sí. Lo digo desde el 77, pero este año sí.', 'Pasa. Pisa con cuidao, que ahí hay un cubo.', '¿Una cañita pa celebrar que hemos perdío por poco?'], otra: ['¿Otra? Que la prórroga es larga.'], sin: 'Te lo apunto en el marcador, que ahí no mira nadie.', adios: ['Con Dios. Y si te preguntan los de enfrente, hemos ganao.'], toma: ['Llévala con orgullo. Y con paraguas.'],
  },
  pena_r: {
    dist: 'sierpes', at: [-12.85, 132.87], yaw: -96.2, w: 6.91, nombre: 'Peña Nervión Viejo', sub: 'Roja, blanca y sin prisas', carta: ['cana', 'altramuces'], vende: ['bufanda_r'], codex: 'las_dos_penas',
    build: pena('rojo'), charla: charla('rojo'), pedir: 'Hablar con Rosario', sentarse: 'Sentarte', dueno: { id: 'rosario', kind: 'folk', name: 'Rosario', seed: 17, sex: 'f' }, gente: [[63, 'm'], [22, 'm'], [48, 'f'], [19, 'm']],
    hola: ['Buenas. Aquí se viene ya ganao de casa.', 'Pasa, que hay sitio. En la vitrina no, en la vitrina ya no cabe na.', '¿Vienes de enfrente? Se te nota en la cara de pena.'], otra: ['¿Otra? Por los viejos tiempos, que son todos.'], sin: 'Con eso no te llega. Pero míralo, que mirar es de señores.', adios: ['Con Dios. Y si te preguntan los de enfrente, ni los nombres.'], toma: ['Esa no destiñe. Los de enfrente dirán que sí.'],
  },
};
