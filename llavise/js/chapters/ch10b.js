export default { title: 'El patio de Monipodio', sub: 'x', district: 'monipodio', variant: 'below', music: 'mendigos', start: 'start',
  setup(g) { g.eng.ticks ??= 0; },
  beats: [ { id: 'calle', at: 'start', async run(g) { await g.until(() => false, { timeout: 9999 }); } }, { id: 'patio', at: 'orilla', setup(g) { g.world.handles.espejo('patio'); }, async run(g) { await g.until(() => false, { timeout: 9999 }); } } ] };
