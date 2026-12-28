// What is sold, and what it does. Every effect hangs on something the game already has (the feel of a lock, steps, light, the throw, the run),
// is small, and runs out: nobody needs any of it.
//   ef: what it leaves you with (see efectos.js)   bites: how it is eaten: f fork, h hand to the roll, p a chip with the fingers, s sip
export const COMIDA = {
  solomillo: { n: 'Solomillo al whisky', d: 'Con sus ajos y sus papas. Pulso firme: la próxima cerradura perdona más.', cost: 4, ef: 'pulso', bites: 'ffff', col: 0x9a5a24, grito: '¡Marchando un solomillo pa la cerrajera!', hot: 1 },
  espinacas: { n: 'Espinacas con garbanzos', d: 'Hierro y comino. Un buen rato tiras las naranjas más lejos.', cost: 3, ef: 'hierro', bites: 'ffff', col: 0x2f4a1c, grito: '¡Espinacas, que está la muchacha criando!', hot: 1 },
  pringa: { n: 'Montaíto de pringá', d: 'Lo del puchero, en pan. Con las suelas pringosas se pisa más callao un rato.', cost: 3, ef: 'callao', bites: 'hhph', col: 0x7a2f16, grito: '¡Un montaíto de pringá! ¡Y servilletas, que hacen falta!', hot: 1 },
  mantecaito: { n: 'Mantecaíto', d: 'Solomillo, jamón y papas en pan tostao. Cuerda pa rato: corres una mijita más.', cost: 3, ef: 'cuerda', bites: 'hhph', col: 0x9a5a24, grito: '¡Mantecaíto! ¡Que no se diga que aquí se pasa hambre!', hot: 1 },
};
export const EFECTOS = {
  pulso: { n: 'Pulso firme', d: 'la próxima cerradura perdona más', uses: 1 },
  hierro: { n: 'Hierro', d: 'las naranjas llegan más lejos', t: 480 },
  callao: { n: 'Pisar callao', d: 'tus pasos se oyen menos', t: 420 },
  cuerda: { n: 'Cuerda pa rato', d: 'corres una mijita más', t: 360 },
};
