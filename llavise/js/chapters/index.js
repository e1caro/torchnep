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
  arenal: () => import('../districts/arenal.js'), puertareal: () => import('../districts/puertareal.js'),
};
// Lo que compra el duende en el puesto de Paqui, en El Jueves. cost: el precio de cada nivel.
export const UPGRADES = [
  { id: 'ganzua', name: 'Una ganzúa mejor', desc: 'Limada por el Tío del Candado. El punto donde asienta el pasador es más ancho.', cost: [6, 14] },
  { id: 'bolsa', name: 'Un talego más hondo', desc: 'Llevas tres naranjas más.', cost: [4, 9] },
  { id: 'suela', name: 'Suelas de esparto', desc: 'Alpargatas. Tus pasos se oyen menos lejos.', cost: [8, 16] },
  { id: 'aceite', name: 'Aceite fino', desc: 'El candil arde más bajo y te enseña menos a los demás.', cost: [10] },
  { id: 'brazo', name: 'Buen brazo', desc: 'Las naranjas llegan más lejos y aturden más tiempo.', cost: [7, 15] },
];
