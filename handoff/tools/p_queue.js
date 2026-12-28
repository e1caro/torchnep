(async () => { const e = window.__llavise, T = Date.now(), L = []; while (!(e.world?.done && e.game.chapter && e.game.state.beat) && Date.now() - T < 300000) { await new Promise(r => setTimeout(r, 1000)); const m = e.people?.memory?.(); if (m) L.push('L' + m.queue); }
  const t1 = Date.now(); for (let i = 0; i < 16; i++) { await new Promise(r => setTimeout(r, 2500)); const m = e.people.memory(); L.push(m.queue + '/' + m.images + '@' + (e.fps | 0)); }
  return { load: Math.round((t1 - T) / 1000), q: L.join(' '), by: JSON.stringify(e.people.memory().by) }; })()
