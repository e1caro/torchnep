// A walk round the Alameda de Hércules, to try the level: ?ch=alameda. It is not in the menu, nothing leads to it and nothing follows it.
// No story here on purpose: the people of the Alameda wait for theirs (handoff/story/STATUS.md, 6.1). What it proves: the way in and the view,
// the walks of planks, both ends, a patrol, the two statues that turn the head and move an arm, and that the test player gets everywhere.
import * as THREE from 'three';

const A = (g) => g.world.handles;
/** Calls fn every frame for as long as the chapter lasts. */
const every = (g, fn) => { (async () => { for (;;) { fn(); await g.frame(); } })().catch(() => {}); };

/** A statue looks at the player, moves its arm and goes back to its pose. */
async function greet(g, k, turn, text) {
  const s = A(g).statues[k]; if (!s) { g.toast(text); return; } const a = s.arm, from = a?.rotation.clone(), base = g.pt('col_' + k[0]);
  s.busy = true; const t0 = g.time, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  try {
    await g.cine(async () => {
      g.shot([base.x + (k === 'cesar' ? -3.4 : 3.4), 3.1, base.z - 9.5], [s.group.position.x, s.group.position.y + 1.7, s.group.position.z], { fov: 30, move: [0, 0.12, 0.1] }); g.sfx('stone_move', '@player');
      await g.until(() => { const t = g.time - t0, k1 = ease(t / 2.4) * (1 - ease((t - 4.6) / 1.6)); s.look(new THREE.Vector3(base.x + (k === 'cesar' ? -5 : 5), 1.5, base.z - 12), 0.03); if (a) a.rotation.set(from.x + turn[0] * k1, from.y + turn[1] * k1, from.z + turn[2] * k1); return t > (g.eng.fast ? 0.6 : 6.4); }, { bot: () => true });
    });
  } finally { if (a) a.rotation.copy(from); s.busy = false; }
  g.toast(text);
}

export default {
  title: 'La Alameda de Hércules', sub: 'De Abajo · la laguna · prueba del sitio', district: 'alameda', music: 'alameda', start: 'start', next: null,
  caught: { familiar: '«Circulen. La orilla es del Oficio.»', fall: 'El agua de la laguna no tiene fondo, dicen. Sí que lo tiene.' },
  setup(g) {
    let last = g.time; every(g, () => { const dt = Math.min(0.1, Math.max(0, g.time - last)); last = g.time; A(g).tick(dt, g.eng.gfx.camera.position); });
    g.loop('water', true, 'mole'); g.loop('crowd', true, 'puesto1');
    g.thing('hercules', 'col_h', 'Mirar a Hércules', () => greet(g, 'hercules', [-0.35, 0.3, 0], 'Hércules, el de la maza. Lleva ahí arriba más que nadie.'), { r: 2.2 });
    g.thing('cesar', 'col_c', 'Mirar a Julio César', () => greet(g, 'cesar', [0.2, 0, 0.32], 'Julio César, el de las murallas.'), { r: 2.2 });
    g.thing('garita', 'garita', 'Llamar a la garita', async () => { g.sfx('door_creak', '@player'); g.toast('No contesta nadie. El sereno anda de ronda.'); }, { r: 1.8 });
    g.thing('aguaducho', 'quiosco', 'Beber agua', async () => { g.sfx('water', '@player'); g.toast('Agua fresquita, con una mijita de anís.'); }, { r: 1.8 });
  },
  beats: [
    { id: 'orilla', setup(g) {
        g.enemy('fam1', 'familiar', 'ronda1', { seed: 5, route: ['ronda1', 'ronda2', 'ronda3', 'ronda2'], sight: 14, wait: 3 });
        g.enemy('fam2', 'familiar', 'arias', { seed: 9, route: ['arias', 'urraca', 'cruce3', 'urraca'], sight: 14, wait: 2.6 });
      },
      async run(g) {
        g.objective('Asomarse a la orilla', 'orilla'); await g.reach('orilla');
        g.objective('Ir por las tablas hasta las columnas', 'mole'); await g.reach('mirador', { marker: false, r: 3 }); await g.reach('mole', { r: 3 });
      } },
    { id: 'columnas', at: 'mole', async run(g) {
        g.objective('Mirar a los dos de arriba'); await g.use('ver_h', { at: 'col_h', label: 'Mirar a Hércules' }); await greet(g, 'hercules', [-0.35, 0.3, 0], 'Hércules, el de la maza.');
        await g.use('ver_c', { at: 'col_c', label: 'Mirar a Julio César' }); await greet(g, 'cesar', [0.2, 0, 0.32], 'Julio César, el de las murallas.');
      } },
    { id: 'garita', at: 'mirador', async run(g) { g.objective('Seguir las tablas hacia el norte, hasta la garita del sereno', 'garita'); await g.reach('garita'); } },
    { id: 'leones', at: 'garita', async run(g) {
        g.objective('Llegar a las columnas de los leones', 'leones'); await g.reach('leones', { r: 4 }); g.objective(null); g.toast('Hasta aquí llega la Alameda.');
        if (!g.bot) await g.until(() => false);      // the visit goes on for as long as the player likes
      } },
  ],
};
