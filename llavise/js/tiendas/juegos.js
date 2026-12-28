// Table football in the clubs: the ball crosses under your bar and you turn the wrist when it is in front of the goal. First to three. It pays a little the first time each night.
const wait = (g, s) => g.wait(s), el = (t, c) => { const e = document.createElement(t); e.className = c; return e; };
const GRITO = { verde: { gol: ['¡Gol! ¡Y sin merecerlo, que es como sabe!', '¡Ea! ¡Gol, gol, gol!'], no: ['Uy. Al palo. Como siempre.', 'Na, na, que hoy la bola es cuadrá.'] }, rojo: { gol: ['Gol. ¿Y qué esperabas?', '¡Gol! Apunta, que luego dicen.'], no: ['Uy. Eso ha sío el viento.', 'La mesa está torcía. La trajeron de enfrente.'] } };
export async function futbolin(S, g, T) {
  const eng = S.eng, pl = eng.player, ui = eng.ui, k = T.k === 'pena_v' ? 'verde' : 'rojo', L = T.L, f = T.info.futbolin; if (eng.fast) return;
  const c = L.at(f[0], f[2], f[1]), p = L.at(f[0], f[2] + 0.78), away = L.at(T.info.camGol[0], T.info.camGol[2], T.info.camGol[1]), root = ui.root ?? document.body, bar = el('div', 'td-gol'), hueco = el('i', 'h'), bola = el('i', 'b'), m = el('b', 'm'); bar.append(hueco, bola, m); let mio = 0, suyo = 0, n = 0; const marca = () => { m.textContent = `${mio} – ${suyo}`; };
  S.voz = T.dueno ? () => T.dueno.head : T.vozP; await g.fadeOut(0.25); pl.vel?.set?.(0, 0, 0); pl.teleport(p, Math.atan2(c.x - p.x, c.z - p.z)); pl.faceTo = pl.yaw; g.shot(away, c.clone().setY(c.y + 0.12), { fov: 54 }); root.append(bar); marca(); await g.fadeIn(0.25);
  try {
    while (mio < 3 && suyo < 3) {
      n++; const w = Math.max(0.13, 0.24 - n * 0.018), h = 0.2 + Math.random() * (0.6 - w), v = 0.62 + n * 0.07; hueco.style.left = h * 100 + '%'; hueco.style.width = w * 100 + '%'; bar.classList.add('on'); S.pulsao = false; S.boton = 'Tirar'; let u = 0, dir = 1, hit = null, last = performance.now(), t = 0;
      while (hit === null) { await wait(g, 0.001); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; u += dir * v * dt; if (u > 1) { u = 2 - u; dir = -1; } else if (u < 0) { u = -u; dir = 1; } bola.style.left = u * 100 + '%'; if (S.pulsao) hit = u > h && u < h + w; else if (t > 7) hit = false; }
      S.boton = null; S.pulsao = false; T.tira?.(hit ? 26 : 15); eng.audio?.sfx('crate', { pos: c, vol: 0.5, pitch: 1.7 }); await wait(g, 0.35); if (hit) { mio++; eng.audio?.sfx('lock_open', { pos: c }); } else suyo++; marca(); S.dice(T, GRITO[k][hit ? 'gol' : 'no'], 2.2); await wait(g, 1.25);
    }
    const G = eng.game, gana = mio > suyo, st = S.st, hoy = eng.game.chapter?.id; if (gana && st.gol !== hoy) { st.gol = hoy; G.give('duende', 2, false, `Ganas ${mio} a ${suyo} (+2 de duende)`); } else ui.toast(gana ? `Ganas ${mio} a ${suyo}. La honra, que también se come.` : `Pierdes ${suyo} a ${mio}. Aquí eso lo entienden.`, { sec: 3.5, sfx: gana ? 'tile_get' : 'lock_slip' }); G.save(); await wait(g, 0.5);
  } finally { S.boton = null; bar.remove(); pl.faceTo = null; g.release(); eng.cam.snap?.(pl.yaw); }
}
