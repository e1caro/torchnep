const T = g => { let t = g.time; g.until(() => { const n = g.time; g.world.handles.tick(Math.min(0.1, n - t)); t = n; return false; }, { timeout: 1e9 }).catch(() => {}); };
const B = (id, at, w = 'patio') => ({ id, at, setup(g) { g.world.handles.espejo(w); }, async run(g) { await g.until(() => false, { timeout: 9999 }); } });
export default { title: 'El patio de Monipodio', sub: 'x', district: 'monipodio', variant: 'below', music: 'mendigos', start: 'start',
  setup(g) { T(g); }, beats: [B('calle', 'start', 'rio'), B('patio', 'orilla'), B('pozo', 'fondo')] };
