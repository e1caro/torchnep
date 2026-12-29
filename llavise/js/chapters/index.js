// The campaign: which chapters exist, in what order, and which district each is built in.
export const CHAPTERS = [
  { id: 'ch01', title: 'La calor', load: () => import('./ch01.js') },
  { id: 'ch02', title: 'No somos nadie', load: () => import('./ch02.js') },
  { id: 'ch03', title: 'El Jueves', load: () => import('./ch03.js') },
  { id: 'ch03b', title: 'La Alameda', load: () => import('./ch03b.js') },   // the number a chapter shows is its place in this list, not its id
  { id: 'ch04', title: 'La Calle de la Muerte', load: () => import('./ch04.js') },
  { id: 'ch05', title: 'Los Baños', load: () => import('./ch05.js') },
  { id: 'ch05b', title: 'Extramuros', load: () => import('./ch05b.js') },
  { id: 'ch06', title: 'Maese Pérez', load: () => import('./ch06.js') },
  { id: 'ch07', title: 'Triana', load: () => import('./ch07.js') },
  { id: 'ch08', title: 'El Santo Oficio', load: () => import('./ch08.js') },
  { id: 'ch08b', title: 'La Caridad', load: () => import('./ch08b.js') },
  { id: 'ch09', title: 'La Giralda', load: () => import('./ch09.js') },
  { id: 'ch10', title: 'Sierpes', load: () => import('./ch10.js') },
  { id: 'ch10b', title: 'El patio de Monipodio', load: () => import('./ch10b.js') },
  { id: 'ch10c', title: 'Plaza de Armas', load: () => import('./ch10c.js') },
  { id: 'ch11', title: 'La Cadena', load: () => import('./ch11.js') },
  { id: 'ch12', title: 'Dios abrirá', load: () => import('./ch12.js') },
  { id: 'ch12b', n: 'Epílogo', title: 'Agosto', hidden: true, load: () => import('./ch12b.js') },   // played after ch12; not listed in the menu
];
export const DISTRICTS = {
  santacruz: () => import('../districts/santacruz.js'), jueves: () => import('../districts/jueves.js'), muerte: () => import('../districts/muerte.js'),
  banos: () => import('../districts/banos.js'), santaines: () => import('../districts/santaines.js'), triana: () => import('../districts/triana.js'),
  castillo: () => import('../districts/castillo.js'), caridad: () => import('../districts/caridad.js'), giralda: () => import('../districts/giralda.js'), sierpes: () => import('../districts/sierpes.js'),
  arenal: () => import('../districts/arenal.js'), puertareal: () => import('../districts/puertareal.js'),
  alameda: () => import('../districts/alameda.js'),
  estacion: () => import('../districts/estacion.js'),
  macarena: () => import('../districts/macarena.js'),
  monipodio: () => import('../districts/monipodio.js'),
};
// Lo que compra el duende en el puesto de Paqui. cost: lo que vale cada nivel.
export const UPGRADES = [
  { id: 'ganzua', name: 'Una ganzúa mejor', desc: 'Limá por el Tío del Candao. Perdona más, aguanta más, suena menos y te dice pa qué lao está el pasador que agarra.', cost: [6, 14] },
  { id: 'bolsa', name: 'Un talego más hondo', desc: 'Te caben tres naranjas más.', cost: [4, 9] },
  { id: 'suela', name: 'Suelas de esparto', desc: 'Alpargatas. Tus pasos se oyen desde menos lejos.', cost: [8, 16] },
  { id: 'aceite', name: 'Aceite fino', desc: 'El candil arde más bajito y te enseña menos a los demás.', cost: [10] },
  { id: 'brazo', name: 'Buen brazo', desc: 'Las naranjas llegan más lejos y dejan a uno tonto más rato.', cost: [7, 15] },
];
