// The looks. Each one changes the background, what the drop is made of, the shape of the cards, the letters and the
// bar of sections; app.css holds the shapes under :root[data-look=…] and this holds what is drawn.
//   scene: 0 silk, 1 contour lines, 2 clouds, 3 northern lights, 4 lava lamp, 5 paper     stuff: metal, soap film, own light
export const THEMES = {
  laguna: { name: 'Laguna', about: 'Seda de agua y cristal', scene: 0, back: ['#061726', '#0b2c46', '#12546e', '#2a8a90', '#7cc7ad', '#efdca9'], drop: ['#fff6d6', '#f7d98c', '#5fd8bd', '#1690ad', '#0a3f68'], glow: '#6ee6d2', stuff: [0, 0, .12], shine: 1 },
  aurora: { name: 'Aurora', about: 'Noche violeta con luces del norte', scene: 3, back: ['#070820', '#1a1a4e', '#3fe0b4', '#6a3fe0', '#e0508f', '#9ff5d8'], drop: ['#ffe9f6', '#ff9acb', '#a45cff', '#3f49e6', '#181a66'], glow: '#b07bff', stuff: [0, .25, .1], shine: 1.1 },
  mercurio: { name: 'Mercurio', about: 'Metal líquido y líneas finas', scene: 1, fine: true, back: ['#0f1114', '#15181c', '#1b1f25', '#262c34', '#5d6875', '#aab6c4'], drop: ['#ffffff', '#dfe6ee', '#94a1b1', '#46505d', '#14181d'], glow: '#c9d8ea', stuff: [1, 0, 0], shine: .55 },
  nube: { name: 'Nube', about: 'Claro, con una pompa de jabón', scene: 2, light: true, back: ['#8fb9ea', '#a9cdf4', '#cfe3fa', '#eef4fc', '#fdeee8', '#ffd9c7'], drop: ['#ffffff', '#ffe9e2', '#d9e6ff', '#9fc0f5', '#6c97e0'], glow: '#9cc3ff', stuff: [0, .9, .1], shine: .7 },
  brasa: { name: 'Brasa', about: 'Lámpara de lava', scene: 4, back: ['#1a0b10', '#2b1016', '#5d1c22', '#c9482f', '#f58a3c', '#ffd27a'], drop: ['#fff0c0', '#ffbf4d', '#ff6f2c', '#c4242a', '#450d1f'], glow: '#ff8a4d', stuff: [0, 0, .3], shine: 1.15 },
  tinta: { name: 'Tinta', about: 'Papel blanco y una gota de tinta', scene: 5, light: true, back: ['#c9cdd6', '#d6dae1', '#e2e5ea', '#ebedf0', '#f3f4f6', '#fafafa'], drop: ['#c9d3f5', '#3a4a96', '#141b4a', '#090d28', '#03040f'], glow: '#5a6fd0', stuff: [.15, 0, 0], shine: .25 },
};
