(async () => { const e = window.__llavise, T = Date.now(); while (!(e.world?.done && e.game.chapter && e.game.state.beat) && Date.now() - T < 300000) await new Promise(r => setTimeout(r, 500));
  await new Promise(r => setTimeout(r, 5000)); const o = { skin: [0, 0, 0], inst: [0, 0, 0], mesh: [0, 0, 0] };
  e.gfx.scene.traverse(m => { if (!m.isMesh || !m.geometry) return; let v = true; for (let p = m; p; p = p.parent) if (!p.visible) { v = false; break; } if (!v) return;
    const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * (m.isInstancedMesh ? m.count : 1), k = m.isSkinnedMesh ? 'skin' : m.isInstancedMesh ? 'inst' : 'mesh'; o[k][0]++; o[k][1] += Math.round(t); if (m.castShadow) o[k][2] += Math.round(t); });
  const r = e.gfx.renderer.info.render; return { ...o, drawn: r.triangles, calls: r.calls, actors: e.actors.list?.length ?? null, beat: e.game.state.beat }; })()
