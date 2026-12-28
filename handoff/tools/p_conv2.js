(async () => { const e = window.__llavise, T = Date.now(); while (!(e.world?.done && e.game.chapter && e.game.state.beat) && Date.now() - T < 300000) await new Promise(r => setTimeout(r, 500));
  await new Promise(r => setTimeout(r, 4000)); e.gfx.fade = e.gfx.fadeTo = 0; e.ui.hud?.(false);
  const sys = e.actors, pl = e.player, out = {}; const yaw = pl.yaw ?? 0, p = pl.pos.clone(); p.x += Math.sin(yaw) * 1.9; p.z += Math.cos(yaw) * 1.9;
  const a = sys.add('pp', '__KIND__', p, { yaw: yaw + Math.PI, seed: 5 }); a.teleport?.(p, yaw + Math.PI);
  await new Promise(r => setTimeout(r, 1500)); pl.control = false; e.game.inShot = true; out.framed = e.story.frame(a, pl); e.gfx.subject = a; const t0 = Date.now();
  await e.people?.peopleReady?.(60000); out.readyMs = Date.now() - t0; await new Promise(r => setTimeout(r, __HOLD__)); e.gfx.fade = e.gfx.fadeTo = 0; await new Promise(r => setTimeout(r, 600));
  const m = e.people?.memory?.(); out.mem = m ? JSON.stringify(m).slice(0, 260) : null; out.beat = e.game.state.beat; return out; })()
