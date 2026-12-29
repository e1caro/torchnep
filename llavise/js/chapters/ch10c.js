export default {
  title: 'Plaza de Armas', sub: 'La estación de Córdoba · la víspera', district: 'estacion', music: 'estacion', start: 'start', caught: {},
  setup(g) { const w = g.world, H = w.handles; let last = g.time; g.until(() => { const dt = Math.min(0.1, Math.max(0, g.time - last)); last = g.time; H.tick(dt); return false; }, { timeout: 1e9, label: 'station' }).catch(() => {}); },
  beats: [{ id: 'anden0', at: 'start', setup() {}, async run(g) { await g.until(() => false, { timeout: 1e9, label: 'look' }); } }],
};
