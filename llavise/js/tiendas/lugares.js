// Where each shop and tavern stands: which district, on which stretch of its real street fronts, who keeps it and what they sell.
// at: the middle of its front; yaw: where the front looks (degrees); w: how much of the street it takes.
import { sanEligio } from '../districts/sanEligio.js';
import { confiteria } from './sitios/confiteria.js';
import { adobo } from './sitios/adobo.js';
import { pena } from './sitios/pena.js';
import { cofrade } from './sitios/cofrade.js';
import { brisa } from './sitios/brisa.js';
import { granada } from './sitios/granada.js';
import { torno } from './sitios/torno.js';
import { rueda_ } from './sitios/rueda.js';
import { aguaducho } from './sitios/aguaducho.js';
import { carrillo } from './sitios/carrillo.js';
import { CASCO, caja, cascos, cena, papelon } from './recados.js';

/** What there is to say at the bar of a club: the matter of the double six, once for each turn it takes. */
const charla = k => async (g, T, S) => {
  const F = S.eng.game.state.flags, st = S.st, v = st.derbi ??= {}, d = F.derbi ?? 0; if (S.eng.fast || (v[k] === d && !(k === 'verde' && d === 0))) return; S.puebla(T, true); await S.habla(g, k); const n = F.derbi ?? 0; v[k] = n === d ? d : n; if (n === d) return S.eng.game.save();
  const G = S.eng.game; if (n === 3 || n === 4) { S.talega.mete(n === 3 ? 'bufanda_v' : 'bufanda_r'); S.gana(3, n === 3 ? 'La bufanda de la Balompédica' : 'La bufanda del Nervión Viejo'); }
  if (n === 5) { S.talega.mete('bufanda_v'); S.talega.mete('bufanda_r'); S.gana(3, 'Las dos bufandas'); } if (n > 2) { g.codex('seis_doble'); for (const q of S.aqui) if (q.k.startsWith('pena')) q.info.derbi?.(q, S); } G.save();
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
    build: confiteria, charla: cena, come: true, pedir: 'Pedir en el mostrador', sentarse: 'Sentarte en la terraza',
    dueno: { id: 'dulcenombre', kind: 'folk', name: 'Dulcenombre', seed: 8, sex: 'f' }, gente: [[12, 'f'], [15, 'm'], [44, 'f']],
    hola: ['Buenas tardes. Aquí siempre son buenas, y siempre son tardes.', 'Dime, hija. Y no me toques el cristal, que se queda el deo.', 'Nos mudamos cuando la calle se enroscó. El horno vino andando.'], otra: ['¿Otra? No se lo digo a nadie.', '¿Te pongo una docena pa la casa?'], sin: 'Con eso te llega pa un caramelo, y chico.', adios: ['Con Dios, hija. Y sacúdete el azúcar.', 'Vuelve el jueves, que hay de crema.'], toma: ['Te lo envuelvo con su lazo.', 'Ponlo derecho, que se queja.'],
  },
  // the smell is on the pavement before the bar is in sight
  adobo: {
    dist: 'sierpes', at: [-12.1, 126], yaw: -96.2, w: 6.91, nombre: 'Cerrito Blanco', sub: 'Adobo y pescaíto. Se come de pie', carta: ['adobo', 'boquerones', 'cana'], codex: 'cerrito_blanco',
    build: adobo, charla: papelon, come: true, pedir: 'Pedir en el mostrador', dueno: { id: 'melchor', kind: 'folk', name: 'Melchor', seed: 15, sex: 'm' }, gente: [[52, 'm'], [33, 'f'], [61, 'm']],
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
  // past the tape, where the street belongs to those who serve it
  cofrade: {
    dist: 'sierpes', at: [-17.03, 121.05], yaw: 78.7, w: 6.42, nombre: 'Cera y Penitencia', sub: 'Pa la Semana Santa. Aquí dura cincuenta y dos', vende: ['nazareno', 'medalla', 'alhucema', 'caramelo', 'capirote'], build: cofrade, pedir: 'Mirar qué hay',
    dueno: { id: 'amargura', kind: 'folk', name: 'Amargura', seed: 24, sex: 'f' },
    hola: ['¿Qué talla de capirote gastas? Eso se nota en la frente.', 'Huele bien, ¿verdá? Ese es el número siete. El ocho no lo vendo: llora la gente.', 'Pasa, hija. De penitencia no, de compras.'], sin: 'Con eso te enciendo una vela. Y la apagas tú.', adios: ['Con Dios. Y despacio, que no hay prisa: es Miércoles.', 'Si te sobra cera, me la traes.'], toma: ['Que haga un buen humo.', 'Llévalo derecho. Como en la fila.'],
  },
  brisa: {
    dist: 'sierpes', at: [-11.42, 119.81], yaw: -96.2, w: 5.54, despeja: true, nombre: 'Doña Brisa', sub: 'Abanicos, mantones y peinetas. Se da aire gratis', vende: ['abanico', 'castanuelas', 'peineta', 'manton'], build: brisa, pedir: 'Mirar qué hay',
    dueno: { id: 'brisa', kind: 'folk', name: 'Doña Brisa', seed: 14, sex: 'f' },
    hola: ['Cierra, que hay corriente. La corriente la vendo.', '¿Pa la calor o pa disimular? Son abanicos distintos.', 'Tú eres de peineta. Se te ve en cómo miras las puertas.'], sin: 'Con eso te doy aire yo, desde aquí.', adios: ['Con Dios, y no lo cierres de golpe, que eso es que no.', 'Vuelve cuando refresque. Es broma: no refresca.'], toma: ['Con gracia, ¿eh? Que eso no lo vendo.', 'Te lo llevas con el seguro puesto: si te peleas, no pega.'],
  },
  // the potters of the other bank; its patrons were two sisters who sold pots
  granada: {
    dist: 'triana', at: [15.24, 7.39], yaw: 142.2, w: 5.95, nombre: 'La Granada', sub: 'Barro del río, y manos de aquí', vende: ['bucaro', 'azulejo'], build: granada, pedir: 'Mirar qué hay',
    dueno: { id: 'rufina', kind: 'folk', name: 'Rufina', seed: 15, sex: 'f' },
    hola: ['Pasa, y las manos en los bolsillos. Lo que se rompe, se llora.', 'Mi hermana Justa está con el horno. Yo atiendo, que tengo mejor carácter.', 'To lo que ves era orilla hace una semana.'], sin: 'Con eso te doy un tiesto. Roto.', adios: ['Con Dios. Y si se te cae, ni me lo cuentes.', 'Que lo disfrutes. Le he puesto mi nombre por debajo, pa que vuelva.'], toma: ['Llévalo como a un niño chico.', 'Ese suena bien. Dale con el nudillo: ¿ves? Canta.'],
  },
  // Above. On the morning when nobody sees Espe, the only one who serves her is the one who sees nobody
  torno: {
    dist: 'santacruz', at: [-33.96, -43.81], yaw: -92.6, w: 5.46, letrero: 2.12, nombre: 'El torno de las Calladas', sub: 'Se paga con lo que se tenga. No se mira', vende: ['yemas', 'mermelada', 'tortas', 'pestinos'], codex: 'dulces_torno', build: torno, pedir: 'Tocar la campanilla',
    hola: ['Ave María Purísima. ¿Quién es? No me lo digas, que da lo mismo. ¿Qué te pongo?', 'Yo no te veo, hija. Ni a ti ni a nadie: es el oficio. Por eso atiendo a to el mundo.', 'Ave María Purísima. Tienes voz de no haber desayunao.'], sin: 'Con eso te rezo una, y corta.', adios: ['Con Dios, hija. Seas quien seas.', 'Hala. Y cierra la boca al salir, que es la norma de la casa.'], toma: ['Ahí va. Dale la vuelta y no asomes la mano, que muerde. Es broma. Creo.', 'Con manteca, con almíbar y con silencio.', 'Están contaos. Los conté yo, y me comí uno.'],
  },
  // the two who sell to those that have hardly begun: water on the Alameda, sweets where the bad street starts
  aguaducho: {
    dist: 'alameda', at: [6.4, 11.4], yaw: -62, w: 2.7, libre: true, nombre: 'El aguaducho de Salud', sub: 'Agua de la fuente. Lo demás, con más graduación', carta: ['altramuces', 'manzanilla'], vende: ['bucaro', 'farolillo'], codex: 'aguaducho', build: aguaducho, charla: cascos, come: true, pedir: 'Pedir en el aguaducho',
    suelto: [CASCO([-24.1, 22.4], 0.7), CASCO([-15.9, 5.4]), CASCO([12.0, 15.9], 2.2)],
    dueno: { id: 'salud', kind: 'folk', name: 'Salud', seed: 22, sex: 'f' }, gente: [[37, 'm'], [46, 'f']],
    hola: ['¡Agua! Del grifo no, de la fuente. Aquí no ha llegao el grifo.', '¿Tienes sed o tienes conversación? De las dos despacho.', 'Siéntate en el agua, digo, en la silla. Es que esto se confunde.'], otra: ['¿Otra? El río invita, que pa eso se ha quedao con to.', '¿Te pongo más?'], sin: 'Con eso te doy agua. Que es gratis, pero la doy con cariño.', adios: ['Con Dios. Y no bebas de la laguna, que ahí se ha bañao el Oficio.', 'Hala. Si ves a alguien con sed, mándamelo.'], toma: ['Llévalo derechito, y no lo friegues con jabón: se ofende.', 'Eso te dura. A mi madre le duró dos riás.'],
  },
  carrillo: {
    dist: 'muerte', at: [101.4, -77.9], yaw: 187, w: 2.3, libre: true, nombre: 'El carrillo de Frasquito', sub: 'Tiene ruedas. No ha ido nunca a ninguna parte', carta: ['altramuces'], vende: ['caramelo', 'tortas', 'alhucema', 'romero'], codex: 'carrillo', build: carrillo, come: true, pedir: 'Comprar en el carrillo',
    dueno: { id: 'frasquito', kind: 'folk', name: 'Frasquito', seed: 45, sex: 'm' }, gente: [[31, 'f']],
    hola: ['Pasa, que muerden los otros. Yo vendo caramelos.', '¿Vas pa la calle de la Muerte? Llévate algo dulce, que ahí dan amargo.', 'Mira, pero con los ojos. Los deos, cuando pagues.'], otra: ['¿Otro puñao?', '¿Te lleno el otro bolsillo?'], sin: 'Con eso te dejo olerlo. Una vez.', adios: ['Con Dios. Y si te sigue uno de colorao, tú no me conoces.', 'Vuelve, que yo de aquí no me muevo. Mira las ruedas.'], toma: ['Eso no se muerde: se le reza.', 'Guárdatelo pa cuando te tiemblen las manos.'],
  },
  rueda: {
    dist: 'jueves', at: [0.2, -27.5], yaw: 15, w: 3.4, libre: true, nombre: 'Calentitos La Rueda', sub: 'Se cortan con tijera y se comen con prisa', carta: ['calentitos', 'altramuces'], vende: ['romero', 'farolillo', 'alhucema'], codex: 'calentitos', build: rueda_, charla: caja, come: true, pedir: 'Pedir en el kiosco',
    dueno: { id: 'trini', kind: 'folk', name: 'Trini', seed: 26, sex: 'f' }, gente: [[31, 'm'], [42, 'f']],
    hola: ['¡Calentitos! Y no los llames de la otra manera, que te oigo.', '¿Rueda entera o media? Media es de cobarde.', 'Llévate romero, guapa, que no te cobro. Te cobro, pero barato.'], otra: ['¿Otra media? Que se enfría la rueda.', '¿Te corto otro?'], sin: 'Con eso te doy el papel, que también sabe.', adios: ['Con Dios. Y límpiate, que vas brillando.', 'Mañana más. Y ayer también.'], toma: ['Que te haga buen papel.', 'Eso vale más de lo que te he dicho.'],
  },
};
