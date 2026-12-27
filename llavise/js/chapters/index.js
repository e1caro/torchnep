// The campaign: which chapters exist, in what order, and which district each is built in.
export const CHAPTERS = [
  { id: 'ch01', title: 'La calor', load: () => import('./ch01.js') },
  { id: 'ch02', title: 'Nadie', load: () => import('./ch02.js') },
  { id: 'ch03', title: 'El Jueves', load: () => import('./ch03.js') },
  { id: 'ch04', title: 'La Calle de la Muerte', load: () => import('./ch04.js') },
  { id: 'ch05', title: 'Los Baños', load: () => import('./ch05.js') },
  { id: 'ch06', title: 'Maese Pérez', load: () => import('./ch06.js') },
  { id: 'ch07', title: 'Triana', load: () => import('./ch07.js') },
  { id: 'ch08', title: 'El Santo Oficio', load: () => import('./ch08.js') },
  { id: 'ch09', title: 'La Giralda', load: () => import('./ch09.js') },
  { id: 'ch10', title: 'Sierpes', load: () => import('./ch10.js') },
  { id: 'ch11', title: 'La Cadena', load: () => import('./ch11.js') },
  { id: 'ch12', title: 'Dios abrirá', load: () => import('./ch12.js') },
];
export const DISTRICTS = {
  santacruz: () => import('../districts/santacruz.js'), jueves: () => import('../districts/jueves.js'), muerte: () => import('../districts/muerte.js'),
  banos: () => import('../districts/banos.js'), santaines: () => import('../districts/santaines.js'), triana: () => import('../districts/triana.js'),
  castillo: () => import('../districts/castillo.js'), giralda: () => import('../districts/giralda.js'), sierpes: () => import('../districts/sierpes.js'),
  arenal: () => import('../districts/arenal.js'),
};
// What duende buys at Paqui's stall in El Jueves. cost: the price of each level.
export const UPGRADES = [
  { id: 'ganzua', name: 'A better pick', desc: 'Filed by the Tío del Candado. The place where a pin sets is wider.', cost: [6, 14] },
  { id: 'bolsa', name: 'A deeper bag', desc: 'Carry three more oranges.', cost: [4, 9] },
  { id: 'suela', name: 'Esparto soles', desc: 'Rope-soled shoes. Your steps carry less far.', cost: [8, 16] },
  { id: 'aceite', name: 'Thin oil', desc: 'The candil burns lower, and shows you less to others.', cost: [10] },
  { id: 'brazo', name: 'A thrower\'s arm', desc: 'Oranges fly farther and stun for longer.', cost: [7, 15] },
];
